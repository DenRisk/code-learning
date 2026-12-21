import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// '@keyboard' zeigt als „→ keyboard“: Der Parameter verweist auf dasselbe Objekt.

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Callback wird von der Higher-Order Function aufgerufen                               */
/* ------------------------------------------------------------------------------------------ */

const filterCode = `const keyboard = { name: 'Keyboard', price: 4999 };
const cable = { name: 'Cable', price: 899 };
const isCheap = (item) => item.price < 1000;
function filterProducts(list, test) {
  const result = [];
  for (const item of list) if (test(item)) result.push(item.name);
  return result;
}
console.log(filterProducts([keyboard, cable], isCheap));`;

const g = { name: 'global' };
type Entry = [string, string];
// Höchstens zwei Variablen pro Kontext (Höhe am Handy): test nur beim Start, danach result und item.
const fp = (result: string, item?: string, note?: string) => ({
  name: 'filterProducts()',
  vars: [['result', result], ...(item ? [['item', item]] : [])] as Entry[],
  ...(note ? { note } : {}),
});
const cheap = (item: string, note: string) => ({ name: 'isCheap()', vars: [['item', item]] as Entry[], note });

export const callbackImStack: StepScript = {
  title: 'Wer ruft isCheap auf?',
  task: 'Achte darauf, wer `isCheap` aufruft. Unser Code tut es nicht.',
  code: filterCode,
  steps: [
    {
      line: [1, 2, 3],
      text: 'Zwei Produkte und `isCheap`. Die Funktion steht nur in einer Konstante, sie läuft noch nicht.',
      stack: [g],
    },
    {
      line: 9,
      text: '`filterProducts` startet. `isCheap` steht ohne Klammern da: `test` bekommt die Funktion selbst.',
      stack: [g, { name: 'filterProducts()', vars: [['test', 'ƒ isCheap']] }],
    },
    {
      line: [5, 6],
      text: '`result` ist leer. Die Schleife beginnt mit `keyboard`.',
      stack: [g, fp('[]', '@keyboard')],
    },
    {
      line: 6,
      text: '`test(item)` ruft `isCheap` auf. `4999 < 1000` ist `false`.',
      stack: [g, fp('[]', '@keyboard'), cheap('@keyboard', 'gibt false zurück')],
    },
    {
      line: 6,
      text: '`isCheap` geht vom Stack. Bei `false` passiert nichts. Weiter mit `cable`.',
      stack: [g, fp('[]', '@cable')],
    },
    {
      line: 6,
      text: 'Wieder ruft `filterProducts` den Callback auf. `899 < 1000` ist `true`.',
      stack: [g, fp('[]', '@cable'), cheap('@cable', 'gibt true zurück')],
    },
    {
      line: 6,
      text: '`isCheap` geht vom Stack. Wegen `true` kommt `\'Cable\'` in `result`.',
      stack: [g, fp("['Cable']", '@cable')],
    },
    {
      line: 7,
      text: 'Die Schleife ist fertig. `filterProducts` gibt sein Array zurück.',
      stack: [g, fp("['Cable']", undefined, "gibt ['Cable'] zurück")],
    },
    {
      line: 9,
      text: '`filterProducts` geht vom Stack. `console.log` gibt das Ergebnis aus.',
      stack: [g],
      log: ["['Cable']"],
    },
    {
      text: '`isCheap` lief zweimal, beide Male aufgerufen von `filterProducts`. Genau das ist ein **Callback**.',
      stack: [],
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. `→ keyboard` heißt: zeigt auf dasselbe Objekt wie `keyboard`. `test` (zeigt immer auf `isCheap`) wird nur beim Start gezeigt. Globale Variablen und der Eintrag für `console.log` sind weggelassen; `item` lebt eigentlich im Block-Scope der Schleife.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Synchroner Callback (forEach) gegen asynchronen Callback (setTimeout)                    */
/* ------------------------------------------------------------------------------------------ */

const orderCode = `const items = ['Keyboard', 'Cable'];
items.forEach((name) => console.log(name));
setTimeout(() => console.log('Timer'), 0);
console.log('Ende');`;

const timerEmpty = { name: 'Timer (Host)', items: [] as string[] };
const timerRunning = { name: 'Timer (Host)', items: ['Callback, 0 ms'] };
const queueEmpty = { name: 'Task Queue', items: [] as string[] };
const queueWaiting = { name: 'Task Queue', items: ['Callback wartet'] };

export const syncAsyncReihenfolge: StepScript = {
  title: 'Jetzt oder später?',
  task: 'Vergleiche, wann die beiden Callbacks laufen.',
  code: orderCode,
  steps: [
    {
      line: 1,
      text: 'Das Skript läuft im globalen Kontext. Beide Warteschlangen sind noch leer.',
      stack: [g],
      queues: [timerEmpty, queueEmpty],
    },
    {
      line: 2,
      text: '`forEach` ruft den Callback sofort auf, für das erste Element. Er liegt über `forEach`.',
      stack: [g, { name: 'forEach()' }, { name: 'Callback', vars: [['name', "'Keyboard'"]] }],
      queues: [timerEmpty, queueEmpty],
      log: ['Keyboard'],
    },
    {
      line: 2,
      text: 'Gleich danach das zweite Element. `forEach` wartet, bis jeder Callback fertig ist.',
      stack: [g, { name: 'forEach()' }, { name: 'Callback', vars: [['name', "'Cable'"]] }],
      queues: [timerEmpty, queueEmpty],
      log: ['Cable'],
    },
    {
      line: 2,
      text: '`forEach` kehrt zurück. Beide Callbacks sind schon gelaufen: Das ist ein **synchroner** Callback.',
      stack: [g],
      queues: [timerEmpty, queueEmpty],
    },
    {
      line: 3,
      text: '`setTimeout` gibt den Callback an den Timer des Hosts und kehrt sofort zurück. Aufgerufen wird nichts.',
      stack: [g],
      queues: [timerRunning, queueEmpty],
    },
    {
      line: 4,
      text: 'Der Timer ist abgelaufen, der Callback wartet in der Task Queue. Das Skript läuft weiter.',
      stack: [g],
      queues: [timerEmpty, queueWaiting],
      log: ['Ende'],
    },
    {
      line: 3,
      text: 'Das Skript ist fertig, der Stack leer. Erst jetzt kommt der Callback auf den Stack.',
      stack: [{ name: 'Timer-Callback' }],
      queues: [timerEmpty, queueEmpty],
      log: ['Timer'],
    },
    {
      text: 'Der `forEach`-Callback lief **während** des Aufrufs, der Timer-Callback **danach**: asynchron.',
      stack: [],
      queues: [timerEmpty, queueEmpty],
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. Timer und Task Queue gehören zum Host (Browser oder Node.js), nicht zu ECMAScript. Wann genau der Timer abläuft, ist nicht festgelegt; sicher ist nur, dass der Callback erst bei leerem Stack läuft.',
};
