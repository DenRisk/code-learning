// Prüft jeden TypeScript-Codeblock einer Lektion mit dem echten Compiler (Twoslash, TypeScript 6.0).
// Aufruf: node scripts/check-twoslash.mjs                 (alle Lektionen des Themas typescript)
//         node scripts/check-twoslash.mjs typescript/union-types
// Geprüft werden ```ts/```tsx-Blöcke im MDX und Code in Frontmatter (interview, exercises, quiz, notes).
// Erwartete Fehler müssen als `// @errors: 2322` im Code stehen, sonst schlägt die Prüfung fehl.
// Bewusst unvollständiger Code: `// @noErrors` (prüft Syntax, ignoriert Typfehler)
// oder im MDX ```ts nocheck (gar nicht prüfen, sparsam einsetzen).
// TEST_LAB=<ordner>: Typen aus diesem Ordner nehmen (Vitest, Testing Library, MSW für den Testing-Kurs, siehe check-tests.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { createTwoslasher } from 'twoslash';
import YAML from 'yaml';
import { twoslashCompilerOptions } from '../src/lib/twoslash-config.ts';

const root = path.resolve(import.meta.dirname, '..');
const arg = process.argv[2] ?? 'typescript';
const [topic, slug] = arg.split('/');
const dir = path.join(root, 'src', 'content', 'lessons', topic);
const files = slug ? [`${slug}.mdx`] : fs.readdirSync(dir).filter((f) => f.endsWith('.mdx'));

// Eine Instanz pro Lektion: Twoslash teilt sein virtuelles Dateisystem zwischen Aufrufen, sonst stören sich
// gleichnamige Dateien (`// @filename: cart.ts`) aus verschiedenen Lektionen.
const newTwoslasher = () => createTwoslasher({ compilerOptions: twoslashCompilerOptions, ...(process.env.TEST_LAB && { vfsRoot: process.env.TEST_LAB }) });
const opts = { handbookOptions: { noStaticSemanticInfo: true } };

const dedent = (s) => {
  const lines = s.split('\n');
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(ind)).join('\n');
};

/** ```ts / ```tsx-Blöcke im MDX-Text (auch eingerückt in JSX) */
function fences(body) {
  const out = [];
  const re = /^( *)```(tsx?)([^\n]*)\n([\s\S]*?)\n\1```/gm;
  for (const m of body.matchAll(re)) {
    const line = body.slice(0, m.index).split('\n').length;
    out.push({ where: `Zeile ${line}`, lang: m[2], meta: m[3], code: dedent(m[4]) });
  }
  return out;
}

/** Code-Objekte ({ lang, code }) irgendwo im Frontmatter */
function frontmatterCode(data, trail = 'frontmatter', out = []) {
  if (Array.isArray(data)) data.forEach((v, i) => frontmatterCode(v, `${trail}[${i}]`, out));
  else if (data && typeof data === 'object') {
    if (typeof data.code === 'string' && (data.lang === 'ts' || data.lang === 'tsx')) {
      out.push({ where: trail, lang: data.lang, meta: '', code: data.code });
    }
    for (const [k, v] of Object.entries(data)) if (typeof v !== 'string') frontmatterCode(v, `${trail}.${k}`, out);
  }
  return out;
}

let failed = 0;
let checked = 0;
let skipped = 0;
for (const f of files) {
  const twoslasher = newTwoslasher();
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  const fm = src.match(/^---\n([\s\S]*?)\n---\n/);
  const blocks = [...(fm ? frontmatterCode(YAML.parse(fm[1])) : []), ...fences(fm ? src.slice(fm[0].length) : src)];
  for (const b of blocks) {
    if (/\bnocheck\b/.test(b.meta)) {
      skipped++;
      continue;
    }
    checked++;
    try {
      const code = b.code.replace(/^\s*\/\/ @(fails|norun|browser|vitest-environment)\b.*$/gm, '');
      // Code für Node (Config, Server) braucht die Typen von Node, die nur im TEST_LAB liegen
      const needsNode = process.env.TEST_LAB && /\bprocess\.|\bBuffer\b|from ['"]node:/.test(code);
      const result = twoslasher(needsNode ? `// @types: node\n${code}` : code, b.lang, opts);
      // Twoslash meldet nur unerwartete Fehler. Angekündigte, aber ausgebliebene Fehler prüfen wir selbst.
      const announced = [...b.code.matchAll(/^\s*\/\/ @errors:\s*([\d\s]+)$/gm)].flatMap((m) => m[1].trim().split(/\s+/).map(Number));
      const actual = new Set(result.errors.map((e) => Number(e.code)));
      const missing = [...new Set(announced)].filter((c) => !actual.has(c));
      if (missing.length) throw new Error(`Angekündigt, aber nicht aufgetreten: ${missing.map((c) => `TS${c}`).join(', ')} (tatsächlich: ${[...actual].map((c) => `TS${c}`).join(', ') || 'keine'})`);
    } catch (e) {
      failed++;
      console.log(`\n✗ ${topic}/${f} – ${b.where}\n${String(e.message ?? e).trim()}`);
    }
  }
}
console.log(`\n${checked} Codeblöcke geprüft, ${skipped} übersprungen (nocheck), ${failed} mit Fehlern.`);
process.exit(failed ? 1 : 0);
