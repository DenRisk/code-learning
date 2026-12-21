// Prüft JavaScript-Codeblöcke einer Lektion: Syntax immer, Ausgabe bei ausführbaren Blöcken.
// Aufruf: node scripts/check-js.mjs                         (alle Lektionen des Themas javascript)
//         node scripts/check-js.mjs javascript/closures
//         node scripts/check-js.mjs --steps                 (nur die CodeStepper-Daten)
//         Mit Slug werden auch <slug>.steps.ts und <slug>-*.steps.ts geprüft.
//
// Was geprüft wird (Regeln in docs/JAVASCRIPT.md):
// - Jeder ```js-Block im MDX und jedes Code-Objekt mit lang: js im Frontmatter muss sich parsen lassen
//   (Ausnahme: ```js nocheck). Mit import/export oder Top-Level-await als Modul.
// - ```js run (klassisches Skript) bzw. ```js run module (ES-Modul), im Frontmatter `run: true`
//   bzw. `run: module`: Der Code läuft in einem eigenen Node-Prozess. Dann muss stimmen:
//   a) Kommentar hinter einer console-Zeile: `console.log(a); // 1` → diese Zeile gibt genau „1“ aus.
//      Läuft die Zeile mehrmals, stehen die Ausgaben mit „, “ getrennt: `// 0, 1, 2`.
//   b) Ein Abschnitt `// Ausgabe:` am Ende des Blocks, darunter je Zeile `// …`: die komplette Ausgabe
//      in dieser Reihenfolge (für Event-Loop-Beispiele).
//   c) Ungefangene Fehler erscheinen als „Uncaught TypeError: …“ / „Uncaught (in promise) …“ und müssen
//      im Block angekündigt sein (Kommentar, der mit „Uncaught …“ beginnt, Anfang der Meldung genügt).
//   Verglichen wird ohne Leerzeichen und mit ' statt ": `{ a: 1 }` = `{a: 1}`, `[ 'x' ]` = `["x"]`.
// - CodeStepper-Daten (src/components/react/demos/javascript/**/*.steps.ts): Die Konsolenzeilen aller
//   Schritte (`log`) müssen genau der echten Ausgabe des Codes entsprechen.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(import.meta.dirname, '..');
const runner = path.join(root, 'scripts', 'js-runner.mjs');
const argv = process.argv.slice(2);
const onlySteps = argv.includes('--steps');
const arg = argv.find((a) => !a.startsWith('--')) ?? 'javascript';
const [topic, slug] = arg.split('/');

const dedent = (s) => {
  const lines = s.split('\n');
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(ind)).join('\n');
};

/** ```js-Blöcke im MDX-Text (auch eingerückt in JSX) */
function fences(body) {
  const out = [];
  const re = /^( *)```(js|javascript)([^\n]*)\n([\s\S]*?)\n\1```/gm;
  for (const m of body.matchAll(re)) {
    const line = body.slice(0, m.index).split('\n').length;
    const meta = m[3];
    const run = /\brun\b/.test(meta) ? (/\bmodule\b/.test(meta) ? 'module' : 'script') : null;
    out.push({ where: `Zeile ${line}`, meta, run, code: dedent(m[4]) });
  }
  return out;
}

/** Code-Objekte mit lang: js irgendwo im Frontmatter */
function frontmatterCode(data, trail = 'frontmatter', out = []) {
  if (Array.isArray(data)) data.forEach((v, i) => frontmatterCode(v, `${trail}[${i}]`, out));
  else if (data && typeof data === 'object') {
    if (typeof data.code === 'string' && data.lang === 'js') {
      const run = data.run === 'module' ? 'module' : data.run === true ? 'script' : null;
      out.push({ where: trail, meta: '', run, code: data.code });
    }
    for (const [k, v] of Object.entries(data)) if (typeof v !== 'string') frontmatterCode(v, `${trail}.${k}`, out);
  }
  return out;
}

const looksLikeModule = (code) => /^\s*(import\s[\w{*'"]|import\s*\(|export\s)/m.test(code) || /^await\s/m.test(code);

/** Syntax prüfen: als Skript, bei Modul-Syntax als Modul (node --check) */
async function checkSyntax(code, mode) {
  if (mode !== 'module' && !looksLikeModule(code)) {
    try {
      new vm.Script(code, { filename: 'block.js' });
      return null;
    } catch (e) {
      if (!looksLikeModule(code)) return `Syntaxfehler: ${e.message}`;
    }
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jscheck-'));
  const file = path.join(dir, 'block.mjs');
  fs.writeFileSync(file, code);
  const res = await exec(process.execPath, ['--check', file], '');
  fs.rmSync(dir, { recursive: true, force: true });
  return res.code === 0 ? null : `Syntaxfehler (Modul): ${res.stderr.split('\n').find((l) => /Error/.test(l)) ?? res.stderr.trim()}`;
}

function exec(cmd, args, stdin, timeout = 8000) {
  return new Promise((resolve) => {
    const p = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, TZ: 'Europe/Berlin' } });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      p.kill();
      resolve({ code: -1, stdout, stderr: 'Zeitüberschreitung (läuft der Code endlos, z. B. setInterval ohne clearInterval?)' });
    }, timeout);
    p.stdout.on('data', (d) => (stdout += d));
    p.stderr.on('data', (d) => (stderr += d));
    p.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    p.stdin.end(stdin);
  });
}

async function run(code, mode) {
  const res = await exec(process.execPath, [runner], JSON.stringify({ code, mode }));
  if (res.code === -1) throw new Error(res.stderr);
  try {
    return JSON.parse(res.stdout).out;
  } catch {
    throw new Error(`Runner ohne Ergebnis: ${res.stderr.trim().slice(0, 400)}`);
  }
}

const norm = (s) => String(s).replace(/\s+/g, '').replace(/"/g, "'");

/** Ausgabe eines ausgeführten Blocks mit den Kommentaren vergleichen */
function compare(code, out) {
  const problems = [];
  const lines = code.split('\n');
  const actual = out.map((o) => o.text);

  // b) // Ausgabe: am Ende
  const idx = lines.findIndex((l) => /^\s*\/\/\s*Ausgabe:?\s*$/.test(l));
  if (idx >= 0) {
    const expected = lines.slice(idx + 1).filter((l) => l.trim()).map((l) => l.replace(/^\s*\/\/ ?/, ''));
    const a = actual.map(norm).join('\n');
    const e = expected.map(norm).join('\n');
    if (a !== e) problems.push(`„// Ausgabe:“ stimmt nicht.\n  erwartet:\n    ${expected.join('\n    ')}\n  tatsächlich:\n    ${actual.join('\n    ') || '(nichts)'}`);
  }

  // a) Kommentar hinter console-Zeilen
  lines.forEach((l, i) => {
    if (idx >= 0 && i >= idx) return;
    const m = /\bconsole\.(log|info|warn|error|debug)\(.*\)\s*;?\s*\/\/ ?(.*)$/.exec(l);
    if (!m) return;
    const expected = m[2].trim();
    const got = out.filter((o) => o.line === i + 1).map((o) => o.text);
    if (!got.length) problems.push(`Zeile ${i + 1}: erwartet „${expected}“, die Zeile gibt aber nichts aus.\n    ${l.trim()}`);
    else if (norm(got.join(', ')) !== norm(expected)) problems.push(`Zeile ${i + 1}: erwartet „${expected}“, tatsächlich „${got.join(', ')}“.\n    ${l.trim()}`);
  });

  // c) Ungefangene Fehler müssen angekündigt sein
  const comments = lines.map((l) => /\/\/\s*(Uncaught.*)$/.exec(l)?.[1]).filter(Boolean).map(norm);
  for (const o of out.filter((o) => o.text.startsWith('Uncaught'))) {
    if (idx >= 0) continue; // steht im Ausgabe-Abschnitt und wurde dort verglichen
    if (!comments.some((c) => norm(o.text).startsWith(c))) problems.push(`Ungefangener Fehler, nicht angekündigt: ${o.text}`);
  }
  return problems;
}

let failed = 0;
let checked = 0;
let ran = 0;
let skipped = 0;
const report = (where, msg) => {
  failed++;
  console.log(`\n✗ ${where}\n  ${msg.replace(/\n/g, '\n  ')}`);
};

/* ---------------------------------------------------------------- Lektionen */
if (!onlySteps) {
  const dir = path.join(root, 'src', 'content', 'lessons', topic);
  const files = !fs.existsSync(dir) ? [] : (slug ? [`${slug}.mdx`] : fs.readdirSync(dir)).filter((f) => f.endsWith('.mdx') && fs.existsSync(path.join(dir, f)));
  const tasks = [];
  for (const f of files) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n');
    const fm = src.match(/^---\n([\s\S]*?)\n---\n/);
    const blocks = [...(fm ? frontmatterCode(YAML.parse(fm[1])) : []), ...fences(fm ? src.slice(fm[0].length) : src)];
    for (const b of blocks) {
      if (/\bnocheck\b/.test(b.meta)) {
        skipped++;
        continue;
      }
      tasks.push(async () => {
        checked++;
        const where = `${topic}/${f} – ${b.where}`;
        const syntax = await checkSyntax(b.code, b.run);
        if (syntax) return report(where, syntax);
        if (!b.run) return;
        ran++;
        try {
          const problems = compare(b.code, await run(b.code, b.run));
          if (problems.length) report(where, problems.join('\n'));
        } catch (e) {
          report(where, e.message);
        }
      });
    }
  }
  await pool(tasks, Math.max(2, Math.min(8, os.cpus().length - 1)));
}

/* ---------------------------------------------------------------- CodeStepper-Daten */
const stepsDir = path.join(root, 'src', 'components', 'react', 'demos', 'javascript');
const stepFiles = [];
const walk = (d) => {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) walk(path.join(d, e.name));
    else if (e.name.endsWith('.steps.ts') && (!slug || onlySteps || e.name === `${slug}.steps.ts` || e.name.startsWith(`${slug}-`)))
      stepFiles.push(path.join(d, e.name));
  }
};
if (topic === 'javascript') walk(stepsDir);
let stepScripts = 0;
for (const file of stepFiles) {
  const mod = await import(pathToFileURL(file).href);
  for (const [name, s] of Object.entries(mod)) {
    if (!s || typeof s !== 'object' || typeof s.code !== 'string' || !Array.isArray(s.steps)) continue;
    stepScripts++;
    const where = `${path.relative(root, file)} – ${name}`;
    const lineCount = s.code.split('\n').length;
    for (const [i, st] of s.steps.entries()) {
      const ls = st.line === undefined ? [] : [].concat(st.line);
      if (ls.some((l) => l < 1 || l > lineCount)) report(where, `Schritt ${i + 1}: Zeile ${ls.join(', ')} gibt es nicht (Code hat ${lineCount} Zeilen).`);
      if (!st.text?.trim()) report(where, `Schritt ${i + 1}: Erklärung fehlt.`);
    }
    const syntax = await checkSyntax(s.code, s.run === 'module' ? 'module' : 'script');
    if (syntax) {
      report(where, syntax);
      continue;
    }
    if (s.run === 'none') continue;
    try {
      const out = await run(s.code, s.run === 'module' ? 'module' : 'script');
      const actual = out.map((o) => o.text);
      const shown = s.steps.flatMap((st) => st.log ?? []);
      if (actual.map(norm).join('\n') !== shown.map(norm).join('\n')) {
        report(where, `Konsole der Schritte stimmt nicht mit der echten Ausgabe überein.\n  Schritte:\n    ${shown.join('\n    ') || '(nichts)'}\n  tatsächlich:\n    ${actual.join('\n    ') || '(nichts)'}`);
      }
    } catch (e) {
      report(where, e.message);
    }
  }
}

async function pool(tasks, n) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < tasks.length) await tasks[i++]();
  }));
}

console.log(`\n${checked} Codeblöcke geprüft (${ran} ausgeführt), ${skipped} übersprungen (nocheck), ${stepScripts} Schrittfolgen, ${failed} Fehler.`);
process.exit(failed ? 1 : 0);
