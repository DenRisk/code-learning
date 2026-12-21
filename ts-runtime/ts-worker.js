// Web Worker für <TsPlayground>. Wird von scripts/copy-ts-runtime.mjs nach public/ts-runtime/ kopiert.
//
// Sicherheit: Der Code der Lernenden wird nur geprüft (LanguageService) und übersetzt (transpileModule),
// aber NIE ausgeführt. Der Worker lädt nur typescript.js und die lib-Bündel aus seinem eigenen Ordner,
// greift auf keinen Speicher (localStorage, IndexedDB, Cookies) zu und schickt nichts weiter.
//
// Protokoll (postMessage):
//   Anfrage:  { id, code, libs: 'dom' | 'none', compilerOptions?: object, emitJs?: boolean }
//   Antwort:  { id, ok: true, version, diagnostics, queries, js? }  oder  { id, ok: false, error }
/* eslint-disable no-restricted-globals */
'use strict';

const query = self.location.search; // ?v=<Cache-Schlüssel> aus runtime-info.generated.ts, an alle Dateien anhängen
const asset = (name) => new URL(name + query, self.location.href).href;

const FILE = '/playground.ts';
const libFiles = new Map(); // '/lib.es5.d.ts' -> Inhalt
let loadedCore = false;
let loadedDom = false;
let registry = null;
const services = new Map(); // Optionen-Schlüssel -> { service, state }

async function loadLibs(name) {
  const res = await fetch(asset(name), { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  const files = await res.json();
  for (const [file, text] of Object.entries(files)) libFiles.set('/' + file, text);
}

async function ensureRuntime(needDom) {
  if (!self.ts) importScripts(asset('typescript.js'));
  if (!registry) registry = self.ts.createDocumentRegistry();
  if (!loadedCore) {
    await loadLibs('lib-core.json');
    loadedCore = true;
  }
  if (needDom && !loadedDom) {
    await loadLibs('lib-dom.json');
    loadedDom = true;
  }
}

/** Strenge Standards, darüber die Überschreibungen der Lektion (im tsconfig-Format, z. B. target: 'es2015'). */
function buildOptions(libs, overrides) {
  const json = {
    strict: true,
    target: 'esnext',
    module: 'esnext',
    moduleResolution: 'bundler',
    moduleDetection: 'force', // jede Datei ist ein Modul: kein Konflikt mit globalen DOM-Namen wie `name`
    lib: libs === 'none' ? ['esnext'] : ['esnext', 'dom', 'dom.iterable', 'dom.asynciterable'],
    noEmit: true,
    skipLibCheck: true,
    stableTypeOrdering: true, // wie TypeScript 7: Reihenfolge in Unions stabil
    ...overrides,
  };
  const { options, errors } = self.ts.convertCompilerOptionsFromJson(json, '/');
  return { options, errors };
}

function getService(libs, overrides) {
  const key = libs + JSON.stringify(overrides ?? {});
  let entry = services.get(key);
  if (entry) return entry;
  const ts = self.ts;
  const { options, errors } = buildOptions(libs, overrides);
  const state = { code: '', version: 0 };
  const host = {
    getCompilationSettings: () => options,
    getScriptFileNames: () => [FILE],
    getScriptVersion: (f) => (f === FILE ? String(state.version) : '1'),
    getScriptSnapshot: (f) => {
      const text = f === FILE ? state.code : libFiles.get(f);
      return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text);
    },
    getCurrentDirectory: () => '/',
    getDefaultLibFileName: (o) => '/' + ts.getDefaultLibFileName(o),
    fileExists: (f) => f === FILE || libFiles.has(f),
    readFile: (f) => (f === FILE ? state.code : libFiles.get(f)),
    directoryExists: (d) => d === '/',
    getDirectories: () => [],
    useCaseSensitiveFileNames: () => true,
  };
  entry = { service: ts.createLanguageService(host, registry), state, options, optionErrors: errors };
  services.set(key, entry);
  return entry;
}

const CATEGORY = ['warning', 'error', 'suggestion', 'message'];

function toDiagnostic(d) {
  const ts = self.ts;
  const out = {
    code: d.code,
    category: CATEGORY[d.category] ?? 'error',
    message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
  };
  if (d.file && d.start !== undefined) {
    const { line, character } = d.file.getLineAndCharacterOfPosition(d.start);
    Object.assign(out, { line: line + 1, col: character + 1, start: d.start, length: d.length ?? 0 });
  }
  return out;
}

/** Twoslash-artige Abfragen: `//    ^?` unter einem Bezeichner zeigt dessen Typ. */
function runQueries(service, code) {
  const ts = self.ts;
  const lines = code.split('\n');
  const starts = [];
  let pos = 0;
  for (const l of lines) {
    starts.push(pos);
    pos += l.length + 1;
  }
  const results = [];
  lines.forEach((line, i) => {
    const m = /^\s*\/\/\s*\^\?/.exec(line);
    if (!m || i === 0) return;
    const col = line.indexOf('^');
    const target = lines[i - 1];
    const result = { line: i + 1, targetLine: i, col: col + 1, text: null, name: null };
    if (col < target.replace(/\r$/, '').length) {
      const position = starts[i - 1] + col;
      const info = service.getQuickInfoAtPosition(FILE, position);
      if (info) {
        result.text = ts.displayPartsToString(info.displayParts);
        result.name = code.slice(info.textSpan.start, info.textSpan.start + info.textSpan.length);
      }
    }
    results.push(result);
  });
  return results;
}

function handle(req) {
  const ts = self.ts;
  const entry = getService(req.libs, req.compilerOptions);
  entry.state.code = req.code;
  entry.state.version++;
  const { service } = entry;
  const all = [
    ...entry.optionErrors,
    ...service.getCompilerOptionsDiagnostics(),
    ...service.getSyntacticDiagnostics(FILE),
    ...service.getSemanticDiagnostics(FILE),
  ];
  const result = {
    id: req.id,
    ok: true,
    version: ts.version,
    diagnostics: all.map(toDiagnostic),
    queries: runQueries(service, req.code),
  };
  if (req.emitJs) {
    // Nur übersetzen (Typen löschen), nicht ausführen
    const options = { ...entry.options, noEmit: false, declaration: false, sourceMap: false, inlineSourceMap: false };
    let js = ts.transpileModule(req.code, { compilerOptions: options, fileName: FILE, reportDiagnostics: false }).outputText;
    // `// ^?`-Zeilen gehören zur Typabfrage, nicht zum Programm
    js = js.replace(/^[ \t]*\/\/\s*\^\?.*(\r?\n|$)/gm, '');
    // moduleDetection: force hängt `export {};` an. Ohne eigene import/export im Code nur Rauschen.
    if (!/^\s*(import|export)\b/m.test(req.code)) js = js.replace(/^export \{\};\s*$/m, '');
    result.js = js;
  }
  return result;
}

// Anfragen nacheinander abarbeiten (das Laden ist asynchron)
let queue = Promise.resolve();
self.onmessage = (event) => {
  const req = event.data;
  queue = queue.then(async () => {
    try {
      const needDom = req.libs !== 'none' || JSON.stringify(req.compilerOptions?.lib ?? []).toLowerCase().includes('dom');
      await ensureRuntime(needDom);
      self.postMessage(handle(req));
    } catch (err) {
      self.postMessage({ id: req.id, ok: false, error: String(err && err.message ? err.message : err) });
    }
  });
};
