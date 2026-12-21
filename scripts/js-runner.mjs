// Führt einen JavaScript-Codeblock in einem eigenen Node-Prozess aus und schreibt die Ausgabe
// als JSON auf stdout. Aufgerufen von scripts/check-js.mjs (Code kommt als JSON über stdin).
//
// Jede Konsolenzeile wird mit der Quellzeile gespeichert, aus der sie kommt. Ungefangene Fehler
// erscheinen wie im Browser als „Uncaught TypeError: …“ bzw. „Uncaught (in promise) …“.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import util from 'node:util';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const FILE = 'block.js';
const out = [];
let finished = false;

const write = () => {
  if (finished) return;
  finished = true;
  fs.writeSync(1, JSON.stringify({ out }));
};

// Quellzeile des Aufrufers aus dem Stack lesen (Skript: block.js, Modul: Datei-URL)
let modUrl = '';
const callerLine = () => {
  const stack = new Error().stack ?? '';
  for (const l of stack.split('\n')) {
    const m = l.includes(FILE) ? /block\.js:(\d+):\d+/.exec(l) : modUrl && l.includes(modUrl) ? /:(\d+):\d+\)?$/.exec(l) : null;
    if (m) return Number(m[1]);
  }
  return 0;
};

const fmt = (args) => util.formatWithOptions({ colors: false, depth: 4 }, ...args);
for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
  console[level] = (...args) => {
    out.push({ line: callerLine(), text: fmt(args) });
  };
}

const errText = (e, prefix) => {
  if (e instanceof Error) return `${prefix} ${e.name}: ${e.message}`;
  return `${prefix} ${util.inspect(e)}`;
};
process.on('uncaughtException', (e) => out.push({ line: 0, text: errText(e, 'Uncaught') }));
process.on('unhandledRejection', (e) => out.push({ line: 0, text: errText(e, 'Uncaught (in promise)') }));
process.on('beforeExit', write);
process.on('exit', write);

if (input.mode === 'module') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jsblock-'));
  const file = path.join(dir, 'block.mjs');
  fs.writeFileSync(file, input.code);
  modUrl = pathToFileURL(file).href;
  import(modUrl).catch((e) => out.push({ line: 0, text: errText(e, 'Uncaught') }));
} else {
  try {
    vm.runInThisContext(input.code, { filename: FILE });
  } catch (e) {
    out.push({ line: 0, text: errText(e, 'Uncaught') });
  }
}
