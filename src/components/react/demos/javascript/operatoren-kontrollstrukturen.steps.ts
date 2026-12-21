import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* 1. Short-Circuit: &&-Kette gegen Optional Chaining                                          */
/* ------------------------------------------------------------------------------------------ */

const chainCode = `const user = { address: null };
function get(name, value) {
  console.log('get ' + name);
  return value;
}

const city = get('user', user) &&
  get('address', user.address) &&
  get('city', user.address.city);
console.log(city);
console.log(user?.address?.city);`;

const andTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Operanden von &&',
  columns: ['Operand', 'Wert', 'Ergebnis'],
  rows,
  current,
});

const rowUser = ['`user`', 'Objekt', 'truthy, weiter'];
const rowAddress = ['`user.address`', '`null`', 'falsy, **Stopp**'];
const rowCity = ['`user.address.city`', '–', 'übersprungen'];

const optTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Optional Chaining ?.',
  columns: ['Schritt', 'Wert', 'Ergebnis'],
  rows,
  current,
});

export const shortCircuitChain: StepScript = {
  title: '&& und ?. brechen früh ab',
  task: 'Welche `get`-Aufrufe erscheinen in der Konsole?',
  code: chainCode,
  steps: [
    {
      text: '`get` meldet jeden Operanden, den JavaScript wirklich auswertet. `user.address` ist `null`.',
      table: andTable([
        ['`user`', '–', '–'],
        ['`user.address`', '–', '–'],
        ['`user.address.city`', '–', '–'],
      ]),
    },
    {
      line: 7,
      text: '`&&` wertet zuerst den linken Operanden aus. `get` läuft und meldet sich.',
      table: andTable([rowUser, ['`user.address`', '–', '–'], ['`user.address.city`', '–', '–']], 0),
      log: ['get user'],
    },
    {
      line: 8,
      text: 'Ein Objekt ist truthy, also braucht `&&` den nächsten Operanden. Er ist `null`.',
      table: andTable([rowUser, rowAddress, ['`user.address.city`', '–', '–']], 1),
      log: ['get address'],
    },
    {
      line: 9,
      text: '`null` ist falsy, das Ergebnis steht fest. Zeile 9 wird **nicht** ausgewertet. `user.address.city` hätte sonst geworfen.',
      table: andTable([rowUser, rowAddress, rowCity], 2),
    },
    {
      line: 7,
      text: '`&&` gibt den Operanden zurück, an dem es gestoppt hat: `null`, nicht `false`.',
      table: andTable([rowUser, rowAddress, rowCity], 1),
    },
    {
      line: 10,
      text: 'In `city` steht `null`. Die Konsole zeigt es.',
      table: andTable([rowUser, rowAddress, rowCity]),
      log: ['null'],
    },
    {
      line: 11,
      text: '`?.` prüft nur auf `null` und `undefined`. `user` ist ein Objekt, also liest es `.address`.',
      table: optTable(
        [
          ['`user`', 'Objekt', 'nicht nullish, weiter'],
          ['`?.address`', '`null`', '–'],
          ['`?.city`', '–', '–'],
        ],
        1,
      ),
    },
    {
      line: 11,
      text: 'Links vom zweiten `?.` steht `null`. Die Kette bricht ab und liefert `undefined`.',
      table: optTable(
        [
          ['`user`', 'Objekt', 'nicht nullish, weiter'],
          ['`?.address`', '`null`', 'null, **Stopp**'],
          ['`?.city`', '–', 'übersprungen'],
        ],
        2,
      ),
      log: ['undefined'],
    },
    {
      text: 'Beide Wege vermeiden den TypeError. `&&` liefert den falsy Operanden (`null`), `?.` immer `undefined`.',
      table: optTable([
        ['`user`', 'Objekt', 'nicht nullish, weiter'],
        ['`?.address`', '`null`', 'null, **Stopp**'],
        ['`?.city`', '–', 'übersprungen'],
      ]),
    },
  ],
  note: 'Modell: vereinfacht. Die Tabelle zeigt nur die Operanden, nicht jeden Zwischenschritt der Spezifikation. `get` ist eine Hilfsfunktion, die das Auswerten sichtbar macht.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. for-Schleife mit continue und break                                                      */
/* ------------------------------------------------------------------------------------------ */

const loopCode = `const statuses = ['paid', 'open',
  'cancelled', 'open', 'open'];
let shown = 0;

for (let i = 0; i < statuses.length; i++) {
  if (statuses[i] !== 'open') continue;
  console.log('open at ' + i);
  shown++;
  if (shown === 2) break;
}
console.log('shown: ' + shown);`;

const loopTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Durchläufe',
  columns: ['i', 'statuses[i]', 'Was passiert'],
  rows,
  current,
});

const r0 = ['`0`', "`'paid'`", '`continue`'];
const r1 = ['`1`', "`'open'`", 'Ausgabe, `shown` 1'];
const r2 = ['`2`', "`'cancelled'`", '`continue`'];
const r3 = ['`3`', "`'open'`", 'Ausgabe, `shown` 2, `break`'];

export const loopContinueBreak: StepScript = {
  title: 'for mit continue und break',
  task: 'Wohin springen `continue` und `break`?',
  code: loopCode,
  steps: [
    {
      text: 'Wir suchen die ersten zwei offenen Bestellungen. Achte auf `i` und darauf, welche Zeilen übersprungen werden.',
      table: loopTable([]),
    },
    {
      line: 5,
      text: '`let i = 0` läuft genau einmal. Dann die Bedingung: `0 < 5` ist `true`, der Rumpf startet.',
      table: loopTable([['`0`', "`'paid'`", '…']], 0),
    },
    {
      line: 6,
      text: "`'paid'` ist nicht `'open'`. `continue` beendet **diesen** Durchlauf, Zeile 7 bis 9 laufen nicht.",
      table: loopTable([r0], 0),
    },
    {
      line: 5,
      text: 'Nach `continue` läuft trotzdem `i++`. `i` ist `1`, `1 < 5` ist `true`.',
      table: loopTable([r0, ['`1`', "`'open'`", '…']], 1),
    },
    {
      line: 7,
      text: "Diesmal `'open'`: kein `continue`. Die Zeile gibt den Index aus.",
      table: loopTable([r0, ['`1`', "`'open'`", 'Ausgabe']], 1),
      log: ['open at 1'],
    },
    {
      line: [8, 9],
      text: '`shown` wird `1`. `1 === 2` ist `false`, also kein `break`.',
      table: loopTable([r0, r1], 1),
    },
    {
      line: [5, 6],
      text: "`i++` macht `2`. `'cancelled'` ist nicht `'open'`: wieder `continue`.",
      table: loopTable([r0, r1, r2], 2),
    },
    {
      line: [5, 7],
      text: "`i++` macht `3`, dort steht `'open'`. Ausgabe.",
      table: loopTable([r0, r1, r2, ['`3`', "`'open'`", 'Ausgabe']], 3),
      log: ['open at 3'],
    },
    {
      line: [8, 9],
      text: '`shown` ist `2`. `break` verlässt die Schleife **sofort**, ohne `i++` und ohne neue Prüfung.',
      table: loopTable([r0, r1, r2, r3], 3),
    },
    {
      line: 11,
      text: 'Weiter geht es hinter der Schleife. Index 4 wird nie angeschaut.',
      table: loopTable([r0, r1, r2, r3]),
      log: ['shown: 2'],
    },
    {
      text: '`continue` springt zu `i++`, `break` beendet die ganze Schleife. Nur 4 von 5 Durchläufen.',
      table: loopTable([r0, r1, r2, r3]),
    },
  ],
  note: 'Modell: vereinfacht. Bei `let` im Schleifenkopf bekommt jeder Durchlauf eine eigene Bindung `i`; die Tabelle zeigt nur ihren Wert.',
};
