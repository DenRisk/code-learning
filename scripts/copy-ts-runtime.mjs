// Legt den TypeScript-Compiler für <TsPlayground> nach public/ts-runtime/ (steht in .gitignore).
//
// - typescript.js aus node_modules (TypeScript 6.0: die letzte Version mit JavaScript-API; TS 7 ist
//   der native Go-Compiler und läuft nicht im Browser). Mit SWC aus Next.js verkleinert, falls das klappt,
//   sonst unverändert. Der Lizenzkopf bleibt erhalten.
// - Die lib-Dateien (.d.ts) als JSON-Bündel. Grund für JSON: GitHub Pages liefert .ts-Dateien als
//   video/mp2t ohne Kompression aus, JSON dagegen gzip-komprimiert.
//     lib-core.json: Graph von lib.esnext.d.ts (es5 … esnext, decorators)
//     lib-dom.json:  was lib.esnext.full.d.ts (Standard-lib für target ESNext) zusätzlich braucht: dom, dom.iterable …
// - ts-worker.js: der Web Worker (Quelle: scripts/ts-runtime/worker.js).
// - src/components/react/ts-playground/runtime-info.generated.ts: Version und Downloadgrößen für den Button.
//
// Läuft vor `npm run dev`, `npm run build` und `npm run check`. Ist alles aktuell, endet es sofort.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(root, 'package.json'));
const tsDir = path.dirname(require.resolve('typescript/package.json'));
const tsLib = path.join(tsDir, 'lib');
const tsVersion = JSON.parse(fs.readFileSync(path.join(tsDir, 'package.json'), 'utf8')).version;
const outDir = path.join(root, 'public/ts-runtime');
const infoFile = path.join(root, 'src/components/react/ts-playground/runtime-info.generated.ts');
const workerSrc = path.join(root, 'scripts/ts-runtime/worker.js');

if (!tsVersion.startsWith('6.')) {
  console.warn(`copy-ts-runtime: TypeScript ${tsVersion} gefunden. Der Browser-Checker braucht die JavaScript-API von TypeScript 6.x.`);
}

// Der Worker ist klein: immer kopieren (so wirken Änderungen sofort im Dev-Server)
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(workerSrc, path.join(outDir, 'ts-worker.js'));

// Stempel: TS-Version + Inhalt dieses Skripts und des Workers. Passt er, ist nichts zu tun.
// Der Hash dient auch als Cache-Schlüssel (?v=…) für alle Dateien in public/ts-runtime/.
const hash = crypto.createHash('sha1').update(fs.readFileSync(import.meta.filename)).update(fs.readFileSync(workerSrc)).digest('hex').slice(0, 10);
const stamp = `${tsVersion}-${hash}`;
const stampFile = path.join(outDir, 'stamp.txt');
const done = ['typescript.js', 'lib-core.json', 'lib-dom.json'].every((f) => fs.existsSync(path.join(outDir, f)));
if (done && fs.existsSync(infoFile) && fs.existsSync(stampFile) && fs.readFileSync(stampFile, 'utf8') === stamp) {
  process.exit(0);
}

const gz = (data) => zlib.gzipSync(data, { level: 9 }).length;

/* ------------------------------------------------------------------ lib-Graph */
const libFile = (name) => path.join(tsLib, `lib.${name.toLowerCase()}.d.ts`);
function closure(rootName) {
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name)) return;
    seen.add(name);
    const text = fs.readFileSync(libFile(name), 'utf8');
    for (const m of text.matchAll(/^\/\/\/\s*<reference\s+lib="([^"]+)"\s*\/>/gm)) visit(m[1].toLowerCase());
  };
  visit(rootName);
  return seen;
}
const core = closure('esnext');
const full = closure('esnext.full');
// dom.iterable und dom.asynciterable sind seit TS 6.0 leer (Inhalt steckt in dom), werden aber noch referenziert
for (const extra of ['dom.iterable', 'dom.asynciterable']) for (const n of closure(extra)) full.add(n);
const dom = [...full].filter((n) => !core.has(n));

const bundle = (names) => {
  const files = {};
  for (const n of [...names].sort()) files[`lib.${n}.d.ts`] = fs.readFileSync(libFile(n), 'utf8');
  return JSON.stringify(files);
};
const coreJson = bundle(core);
const domJson = bundle(dom);
fs.writeFileSync(path.join(outDir, 'lib-core.json'), coreJson);
fs.writeFileSync(path.join(outDir, 'lib-dom.json'), domJson);

/* ------------------------------------------------------------------ typescript.js */
const original = fs.readFileSync(path.join(tsLib, 'typescript.js'), 'utf8');
const license = /^\/\*![\s\S]*?\*\//.exec(original)?.[0] ?? '';
const plain = original.replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n');

/** Lädt das Ergebnis in einer Sandbox und prüft, ob der Compiler noch rechnet. */
function works(code) {
  try {
    const ctx = { console };
    vm.createContext(ctx);
    vm.runInContext(code, ctx, { filename: 'typescript.js' });
    const ts = ctx.ts;
    const js = ts.transpileModule('const n: number = 1; export type T = string;', {}).outputText;
    return ts.version === tsVersion && js.includes('const n = 1') && !js.includes('type T');
  } catch {
    return false;
  }
}

let compiler = plain;
let minified = false;
try {
  // Interne API von Next.js (SWC). Fällt sie weg, bleibt typescript.js einfach unverkleinert.
  const swc = require('next/dist/build/swc');
  await swc.loadBindings();
  const result = await swc.minify(plain, { compress: false, mangle: true, module: false });
  const candidate = `${license}\n${result.code}\n`;
  if (works(candidate)) {
    compiler = candidate;
    minified = true;
  }
} catch {
  /* unverkleinert weiter */
}
if (!minified && !works(compiler)) throw new Error('copy-ts-runtime: typescript.js lässt sich nicht laden.');
fs.writeFileSync(path.join(outDir, 'typescript.js'), compiler);

/* ------------------------------------------------------------------ Größen für den Button */
const sizes = { compiler: gz(compiler), core: gz(coreJson), dom: gz(domJson) };
fs.writeFileSync(
  infoFile,
  [
    '// Automatisch erzeugt von scripts/copy-ts-runtime.mjs. Nicht von Hand bearbeiten.',
    '// Größen in Byte, gzip-komprimiert (so liefert GitHub Pages die Dateien aus).',
    `export const TS_RUNTIME = ${JSON.stringify({ version: tsVersion, cacheKey: stamp, gzipBytes: sizes }, null, 2)} as const;`,
    '',
  ].join('\n'),
);
fs.writeFileSync(stampFile, stamp);

const kb = (b) => `${Math.round(b / 1024)} KB`;
console.log(
  `copy-ts-runtime: TypeScript ${tsVersion}${minified ? ' (verkleinert)' : ''} nach public/ts-runtime/. ` +
    `gzip: Compiler ${kb(sizes.compiler)}, lib-core ${kb(sizes.core)} (${core.size} Dateien), lib-dom ${kb(sizes.dom)} (${dom.length} Dateien)`,
);
