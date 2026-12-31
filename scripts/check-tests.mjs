// Führt die Testblöcke einer Lektion mit echtem Vitest oder Playwright aus.
// Aufruf: TEST_LAB=<ordner> node scripts/check-tests.mjs testing            (alle Lektionen des Themas)
//         TEST_LAB=<ordner> node scripts/check-tests.mjs testing/matcher
//         … --show    zeigt zusätzlich die normale Ausgabe von Vitest (für Meldungen, die im Text zitiert werden)
// TEST_LAB ist ein Ordner außerhalb des Projekts, in dem Vitest, jsdom, Testing Library und MSW installiert sind
// (Versionen in docs/TESTING.md). So braucht das Projekt keine Testpakete.
//
// Geprüft wird jeder ts/tsx-Block im MDX und im Frontmatter, der aus 'vitest' importiert. Alle Tests müssen grün sein.
// Blöcke mit '@playwright/test' laufen mit Playwright gegen den kleinen Shop aus test-shop.mjs (baseURL ist gesetzt).
// Dateien mit *.setup.ts laufen vor allen anderen. Blöcke ohne test(…) oder setup(…), etwa die Config, werden nicht ausgeführt.
//   // @fails            mindestens ein Test muss scheitern
//   // @fails: Text      … und eine Meldung muss diesen Text enthalten
//   // @norun            nicht ausführen (sparsam)
//   // @browser          im echten Browser ausführen (Vitest Browser Mode mit Playwright, Chromium ohne Fenster)
//   // @filename: a.ts   mehrere Dateien in einem Block; sonst heißt die Datei block.test.ts
// Für den DOM im normalen Lauf steht // @vitest-environment jsdom im Block, ebenfalls über // ---cut---.
// TEST_BROWSER (optional) ist der Pfad zu einem Chromium, falls die Version von Playwright nicht installiert ist.
// Diese Zeilen und alles über // ---cut--- sieht der Leser nicht.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { startShop } from './test-shop.mjs';

const root = path.resolve(import.meta.dirname, '..');
const lab = process.env.TEST_LAB;
if (!lab || !fs.existsSync(path.join(lab, 'node_modules', 'vitest'))) {
  console.error('TEST_LAB fehlt oder enthält kein Vitest.');
  process.exit(2);
}
const args = process.argv.slice(2);
const show = args.includes('--show');
const [topic, slug] = (args.find((a) => !a.startsWith('--')) ?? 'testing').split('/');
const dir = path.join(root, 'src', 'content', 'lessons', topic);
const lessons = slug ? [slug] : fs.readdirSync(dir).filter((f) => f.endsWith('.mdx')).map((f) => f.slice(0, -4));

const dedent = (s) => {
  const lines = s.split('\n');
  const ind = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(ind)).join('\n');
};

const isPlaywright = (code) => /from ['"]@playwright\/test['"]/.test(code) && /\b(test|setup)(\.\w+)*\(/.test(code);

function blocksOf(src) {
  const out = [];
  const fm = src.match(/^---\n([\s\S]*?)\n---\n/);
  const walk = (data, trail) => {
    if (Array.isArray(data)) data.forEach((v, i) => walk(v, `${trail}[${i}]`));
    else if (data && typeof data === 'object') {
      if (typeof data.code === 'string' && /^tsx?$/.test(data.lang)) out.push({ where: trail, lang: data.lang, code: data.code });
      for (const [k, v] of Object.entries(data)) if (typeof v === 'object') walk(v, `${trail}.${k}`);
    }
  };
  if (fm) walk(YAML.parse(fm[1]), 'frontmatter');
  const offset = fm ? fm[0].split('\n').length - 1 : 0;
  const body = fm ? src.slice(fm[0].length) : src;
  for (const m of body.matchAll(/^( *)```(tsx?)([^\n]*)\n([\s\S]*?)\n\1```/gm)) {
    out.push({ where: `Zeile ${offset + body.slice(0, m.index).split('\n').length}`, lang: m[2], code: dedent(m[4]) });
  }
  return out.filter((b) => (/from ['"]vitest['"]/.test(b.code) || isPlaywright(b.code)) && !/^\s*\/\/ @norun\s*$/m.test(b.code));
}

const runRoot = path.join(lab, 'run', `${topic}-${slug ?? 'alle'}-${process.pid}`);
fs.mkdirSync(runRoot, { recursive: true });
const jobs = [];
for (const lesson of lessons) {
  const src = fs.readFileSync(path.join(dir, `${lesson}.mdx`), 'utf8').replace(/\r\n/g, '\n');
  blocksOf(src).forEach((b, i) => {
    const browser = /^\s*\/\/ @browser\s*$/m.test(b.code);
    const kind = isPlaywright(b.code) ? 'playwright' : browser ? 'browser' : 'node';
    const target = path.join(runRoot, kind, lesson, String(i).padStart(2, '0'));
    fs.mkdirSync(target, { recursive: true });
    const parts = b.code.split(/^\s*\/\/ @filename:\s*(\S+)\s*$/m);
    const files = [[`block.${kind === 'playwright' ? 'spec' : 'test'}.${b.lang}`, parts[0]]];
    for (let k = 1; k < parts.length; k += 2) files.push([parts[k], parts[k + 1]]);
    for (const [name, content] of files) {
      if (!content.trim()) continue;
      const file = path.join(target, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, content);
    }
    jobs.push({ ...b, kind, lesson, target, fails: b.code.match(/^\s*\/\/ @fails(?::\s*(.*?))?\s*$/m) });
  });
}
if (!jobs.length) {
  console.log('Keine Testblöcke gefunden.');
  fs.rmSync(runRoot, { recursive: true, force: true });
  process.exit(0);
}

const vitest = path.join(lab, 'node_modules', 'vitest', 'vitest.mjs');
const browserConfig = `import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
const executablePath = process.env.TEST_BROWSER || undefined;
export default defineConfig({
  test: {
    browser: {
      enabled: true,
      headless: true,
      screenshotFailures: false,
      provider: playwright({ launchOptions: { executablePath } }),
      instances: [{ browser: 'chromium' }],
    },
  },
});
`;

// Normaler Lauf, Browser-Lauf und Playwright sind getrennte Prozesse und laufen gleichzeitig.
async function runVitest(kind) {
  const dirOfRun = path.join(runRoot, kind);
  if (!fs.existsSync(dirOfRun)) return { results: [], output: '' };
  if (kind === 'browser') fs.writeFileSync(path.join(dirOfRun, 'vitest.config.ts'), browserConfig);
  const outFile = path.join(runRoot, `${kind}.json`);
  const reporters = ['--reporter=json', `--outputFile=${outFile}`, ...(show ? ['--reporter=verbose'] : [])];
  const child = spawn(process.execPath, [vitest, 'run', '--root', dirOfRun, '--no-color', ...reporters], { cwd: lab, timeout: 120_000 });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));
  await new Promise((done) => child.on('close', done));
  if (show) console.log(output);
  if (!fs.existsSync(outFile)) {
    console.error(`Vitest (${kind}) hat kein Ergebnis geschrieben.\n${output}`);
    process.exit(1);
  }
  return { results: JSON.parse(fs.readFileSync(outFile, 'utf8')).testResults, output };
}

const playwrightConfig = `import { defineConfig } from '@playwright/test';
const executablePath = process.env.TEST_BROWSER || undefined;
export default defineConfig({
  outputDir: './results',
  workers: 4,
  use: { baseURL: process.env.SHOP_URL, launchOptions: { executablePath } },
  projects: [
    { name: 'setup', testMatch: /.*\\.setup\\.ts/ },
    { name: 'chromium', testMatch: /.*\\.(spec|test)\\.ts/, dependencies: ['setup'] },
  ],
});
`;

// Playwright-Ergebnisse in dieselbe Form bringen wie die von Vitest
async function runPlaywright() {
  const dirOfRun = path.join(runRoot, 'playwright');
  if (!fs.existsSync(dirOfRun)) return { results: [], output: '' };
  fs.writeFileSync(path.join(dirOfRun, 'playwright.config.ts'), playwrightConfig);
  const outFile = path.join(runRoot, 'playwright.json');
  const cli = path.join(lab, 'node_modules', '@playwright', 'test', 'cli.js');
  const shop = await startShop();
  const env = { ...process.env, SHOP_URL: shop.url, PLAYWRIGHT_JSON_OUTPUT_FILE: outFile, FORCE_COLOR: '0' };
  const child = spawn(process.execPath, [cli, 'test', `--reporter=json${show ? ',list' : ''}`], { cwd: dirOfRun, env, timeout: 170_000 });
  let output = '';
  child.stdout.on('data', (d) => (output += d));
  child.stderr.on('data', (d) => (output += d));
  await new Promise((done) => child.on('close', done));
  shop.close();
  if (show) console.log(output);
  if (!fs.existsSync(outFile)) {
    console.error(`Playwright hat kein Ergebnis geschrieben.\n${output}`);
    process.exit(1);
  }
  const report = JSON.parse(fs.readFileSync(outFile, 'utf8'));
  const results = [];
  const walk = (suite) => {
    for (const spec of suite.specs ?? []) {
      const failureMessages = spec.tests.flatMap((t) => t.results.flatMap((x) => (x.errors ?? []).map((e) => e.message ?? '')));
      const status = spec.tests.some((t) => t.status === 'skipped') ? 'skipped' : spec.ok ? 'passed' : 'failed';
      results.push({ name: path.join(report.config.rootDir, spec.file), status, assertionResults: [{ status, failureMessages }] });
    }
    for (const inner of suite.suites ?? []) walk(inner);
  };
  report.suites.forEach(walk);
  if (report.errors?.length) console.log(`\nPlaywright meldet Fehler beim Laden:\n${report.errors.map((e) => e.message).join('\n')}`);
  return { results, output };
}
const runs = await Promise.all([runVitest('node'), runVitest('browser'), runPlaywright()]);

const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase();
const results = runs.flatMap((r) => r.results);
let failed = 0;
let tests = 0;
for (const job of jobs) {
  const own = results.filter((r) => norm(r.name).startsWith(`${norm(job.target)}/`));
  const cases = own.flatMap((r) => r.assertionResults);
  tests += cases.length;
  const messages = [...own.map((r) => r.message ?? ''), ...cases.flatMap((c) => c.failureMessages ?? [])].filter(Boolean);
  const red = cases.some((c) => c.status === 'failed') || own.some((r) => r.status === 'failed');
  let problem = '';
  if (!own.length) problem = 'keine Testdatei erkannt (Name muss auf .test.ts enden)';
  else if (job.fails && !red) problem = 'sollte scheitern, ist aber grün';
  else if (job.fails?.[1] && !messages.some((m) => m.includes(job.fails[1]))) problem = `Meldung enthält nicht „${job.fails[1]}“:\n${messages.join('\n')}`;
  else if (!job.fails && red) problem = `sollte grün sein:\n${messages.join('\n')}`;
  if (!problem) continue;
  failed++;
  console.log(`\n✗ ${topic}/${job.lesson} – ${job.where}\n${problem.split('\n').slice(0, 14).join('\n')}`);
}
// Fehler außerhalb eines Tests (z.B. ein Promise ohne await) gehören zu keinem Testfall und stehen nur in der Ausgabe.
if (!show && /Unhandled (Rejection|Error)/.test(runs.map((r) => r.output).join('\n'))) {
  console.log('\nHinweis: Vitest meldet Fehler außerhalb der Tests (Unhandled …). Mit --show ansehen, ob das im Text so gewollt ist.');
}
console.log(`\n${jobs.length} Testblöcke mit ${tests} Tests ausgeführt (${jobs.filter((j) => j.kind === 'browser').length} Blöcke im Browser, ${jobs.filter((j) => j.kind === 'playwright').length} mit Playwright), ${failed} mit Problem.`);
fs.rmSync(runRoot, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
