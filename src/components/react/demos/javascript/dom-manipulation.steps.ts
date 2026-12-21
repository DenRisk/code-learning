import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// DOM-Code läuft nicht in Node.js: run: 'none', scripts/check-js.mjs prüft nur die Syntax.
// Fachlich: getElementsByClassName() gibt eine live HTMLCollection zurück, die sich bei jeder
// Änderung am DOM selbst aktualisiert (MDN: Element.getElementsByClassName, HTMLCollection).
// Ablauf von Hand nachgerechnet: 3 von 4 Einträgen haben die Klasse, Monitor bleibt übrig, length 1.

const liveCode = `// <ul id="cart">: Keyboard, Monitor, Mouse, Headset
// sold-out: Keyboard, Monitor, Headset
const list = document.querySelector('#cart');
const soldOut = list.getElementsByClassName('sold-out');

for (let i = 0; i < soldOut.length; i++) {
  soldOut[i].remove();
}
console.log(soldOut.length);`;

type Row = 'k' | 'm' | 'mo' | 'h';

/** Tabelle: die vier <li> im DOM, ihre Klasse und ihr aktueller Index in soldOut */
const domTable = (caption: string, idx: Record<Row, string>, current?: number): StepTable => ({
  caption,
  columns: ['<li>', 'Klasse', 'in soldOut'],
  rows: [
    ['Keyboard', idx.k === 'entfernt' ? '–' : 'sold-out', idx.k],
    ['Monitor', 'sold-out', idx.m],
    ['Mouse', '–', idx.mo],
    ['Headset', idx.h === 'entfernt' ? '–' : 'sold-out', idx.h],
  ],
  current,
});

const start = { k: '[0]', m: '[1]', mo: '–', h: '[2]' };
const afterFirst = { k: 'entfernt', m: '[0]', mo: '–', h: '[1]' };
const afterSecond = { k: 'entfernt', m: '[0]', mo: '–', h: 'entfernt' };

export const liveCollection: StepScript = {
  title: 'Live-Collection überspringt',
  task: 'Achte auf die Spalte „in soldOut“ nach jedem remove().',
  code: liveCode,
  run: 'none',
  note: 'Läuft nur im Browser, daher nicht automatisch geprüft. Die Tabelle zeigt den DOM-Zustand, nicht interne Strukturen. Live-Verhalten laut MDN: HTMLCollection.',
  steps: [
    {
      text: 'Ziel: alle ausverkauften Produkte entfernen. Drei von vier `<li>` haben die Klasse `sold-out`.',
      table: domTable('DOM vor dem Start', { k: '–', m: '–', mo: '–', h: '–' }),
    },
    {
      line: 4,
      text: '`getElementsByClassName` liefert eine **live** HTMLCollection mit drei Einträgen.',
      table: domTable('soldOut.length = 3', start),
    },
    {
      line: [6, 7],
      text: '`i = 0`, `0 < 3`. `soldOut[0]` ist Keyboard. Es wird entfernt.',
      table: domTable('i = 0', start, 0),
    },
    {
      line: 7,
      text: 'Die Collection aktualisiert sich **sofort**. Monitor rutscht auf `[0]`, Headset auf `[1]`.',
      table: domTable('soldOut.length = 2', afterFirst, 1),
    },
    {
      line: [6, 7],
      text: '`i = 1`, `1 < 2`. `soldOut[1]` ist jetzt **Headset**. Monitor auf `[0]` wird übersprungen.',
      table: domTable('i = 1', afterFirst, 3),
    },
    {
      line: 7,
      text: 'Headset wird entfernt. In `soldOut` steht nur noch Monitor.',
      table: domTable('soldOut.length = 1', afterSecond, 1),
    },
    {
      line: 6,
      text: '`i = 2`, `2 < 1` ist falsch. Die Schleife endet, obwohl Monitor noch ausverkauft ist.',
      table: domTable('i = 2: Schleife endet', afterSecond, 1),
    },
    {
      line: 9,
      text: 'Die Konsole zeigt `1`. Ursache: Index und Länge ändern sich, während die Schleife läuft.',
      table: domTable('soldOut.length = 1', afterSecond),
      log: ['1'],
    },
    {
      text: 'Lösung: eine **statische** Liste mit `querySelectorAll`. Sie ändert sich beim Entfernen nicht.',
      table: domTable('Ergebnis: Monitor bleibt', afterSecond),
    },
  ],
};
