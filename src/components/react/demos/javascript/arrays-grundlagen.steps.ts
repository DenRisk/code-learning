import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/arrays-grundlagen.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Wegen der Höhe am Handy zeigt jeder Schritt nur die Tabelle (≤ 5 Zeilen, 3 Spalten) und die Konsole.

/* ------------------------------------------------------------------------------------------ */
/* 1. push, pop, unshift und shift am Warenkorb: Wann rücken die Indizes?                       */
/* ------------------------------------------------------------------------------------------ */

const endsCode = `const cart = ['Keyboard', 'Mouse'];
const newLength = cart.push('Cable');
console.log(newLength);
const last = cart.pop();
console.log(last);
cart.unshift('Monitor');
console.log(cart[1]);
const first = cart.shift();
console.log(first, cart[0]);`;

const cartTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'cart',
  columns: ['Index', 'Wert', 'Änderung'],
  rows,
  current,
});

export const warenkorbEnden: StepScript = {
  title: 'push, pop, unshift, shift',
  task: 'Achte auf die Spalte Index: Wann rücken die Elemente?',
  code: endsCode,
  steps: [
    {
      line: 1,
      text: '`cart` hat zwei Elemente. Der Index zählt ab 0, `cart.length` ist 2.',
      table: cartTable([
        ['`0`', "`'Keyboard'`", '–'],
        ['`1`', "`'Mouse'`", '–'],
      ]),
    },
    {
      line: 2,
      text: '`push` hängt hinten an. Die alten Indizes bleiben. Rückgabe: die **neue Länge**.',
      table: cartTable(
        [
          ['`0`', "`'Keyboard'`", 'bleibt'],
          ['`1`', "`'Mouse'`", 'bleibt'],
          ['`2`', "`'Cable'`", '**neu**'],
        ],
        2,
      ),
    },
    {
      line: 3,
      text: 'In `newLength` steht die Zahl 3, nicht das Array.',
      table: cartTable([
        ['`0`', "`'Keyboard'`", '–'],
        ['`1`', "`'Mouse'`", '–'],
        ['`2`', "`'Cable'`", '–'],
      ]),
      log: ['3'],
    },
    {
      line: 4,
      text: '`pop` nimmt das letzte Element heraus und gibt es zurück. Die anderen bleiben, wo sie sind.',
      table: cartTable([
        ['`0`', "`'Keyboard'`", 'bleibt'],
        ['`1`', "`'Mouse'`", 'bleibt'],
        ['–', "`'Cable'`", '**entfernt**'],
      ]),
    },
    {
      line: 5,
      text: '`last` enthält das entfernte Element.',
      table: cartTable([
        ['`0`', "`'Keyboard'`", '–'],
        ['`1`', "`'Mouse'`", '–'],
      ]),
      log: ['Cable'],
    },
    {
      line: 6,
      text: '`unshift` fügt vorne ein. **Jedes** alte Element rückt einen Index nach hinten.',
      table: cartTable(
        [
          ['`0`', "`'Monitor'`", '**neu**'],
          ['`1`', "`'Keyboard'`", 'war 0'],
          ['`2`', "`'Mouse'`", 'war 1'],
        ],
        0,
      ),
    },
    {
      line: 7,
      text: 'Auf Index 1 steht jetzt `\'Keyboard\'`. Vorher stand dort `\'Mouse\'`.',
      table: cartTable(
        [
          ['`0`', "`'Monitor'`", '–'],
          ['`1`', "`'Keyboard'`", '–'],
          ['`2`', "`'Mouse'`", '–'],
        ],
        1,
      ),
      log: ['Keyboard'],
    },
    {
      line: 8,
      text: '`shift` nimmt das erste Element heraus. Alle anderen rücken einen Index nach vorn.',
      table: cartTable([
        ['`0`', "`'Keyboard'`", 'war 1'],
        ['`1`', "`'Mouse'`", 'war 2'],
        ['–', "`'Monitor'`", '**entfernt**'],
      ]),
    },
    {
      line: 9,
      text: '`first` ist das entfernte `\'Monitor\'`. Auf Index 0 steht wieder `\'Keyboard\'`.',
      table: cartTable(
        [
          ['`0`', "`'Keyboard'`", '–'],
          ['`1`', "`'Mouse'`", '–'],
        ],
        0,
      ),
      log: ['Monitor Keyboard'],
    },
    {
      text: 'Hinten (`push`, `pop`) bleiben die Indizes. Vorne (`unshift`, `shift`) rücken alle. Alle vier ändern `cart`.',
      table: cartTable([
        ['`0`', "`'Keyboard'`", '–'],
        ['`1`', "`'Mouse'`", '–'],
      ]),
    },
  ],
  run: 'script',
  note: 'Die Tabelle zeigt `cart` nach jeder Zeile. „war 0“ heißt: Das Element stand vorher auf Index 0. So beschreibt es die Spezifikation; Engines dürfen intern optimieren.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Typischer Fehler: splice in einer Vorwärts-Schleife überspringt ein Element               */
/* ------------------------------------------------------------------------------------------ */

const loopCode = `const items = ['Mouse', 'Cable', 'Cable', 'Monitor'];
for (let i = 0; i < items.length; i++) {
  if (items[i] === 'Cable') {
    items.splice(i, 1);
  }
}
console.log(items);`;

const itemsTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'items',
  columns: ['Index', 'Wert', 'Schleife'],
  rows,
  current,
});

export const spliceInSchleife: StepScript = {
  title: 'splice in einer Schleife',
  task: 'Werden beide Kabel entfernt?',
  code: loopCode,
  steps: [
    {
      line: 1,
      text: 'Zwei Kabel stehen direkt hintereinander, auf Index 1 und 2. Beide sollen raus.',
      table: itemsTable([
        ['`0`', "`'Mouse'`", '–'],
        ['`1`', "`'Cable'`", '–'],
        ['`2`', "`'Cable'`", '–'],
        ['`3`', "`'Monitor'`", '–'],
      ]),
    },
    {
      line: [2, 3],
      text: '`i` ist 0. `items[0]` ist `\'Mouse\'`, kein Kabel. Nichts passiert.',
      table: itemsTable(
        [
          ['`0`', "`'Mouse'`", '`i = 0`, bleibt'],
          ['`1`', "`'Cable'`", '–'],
          ['`2`', "`'Cable'`", '–'],
          ['`3`', "`'Monitor'`", '–'],
        ],
        0,
      ),
    },
    {
      line: [3, 4],
      text: '`i` ist 1. `items[1]` ist ein Kabel, `splice(1, 1)` nimmt es heraus.',
      table: itemsTable(
        [
          ['`0`', "`'Mouse'`", 'geprüft'],
          ['`1`', "`'Cable'`", '`i = 1`, **entfernt**'],
          ['`2`', "`'Cable'`", '–'],
          ['`3`', "`'Monitor'`", '–'],
        ],
        1,
      ),
    },
    {
      line: 4,
      text: 'Alles dahinter rückt nach vorn. Das zweite Kabel steht jetzt auf Index 1.',
      table: itemsTable(
        [
          ['`0`', "`'Mouse'`", 'geprüft'],
          ['`1`', "`'Cable'` (war 2)", '`i = 1`'],
          ['`2`', "`'Monitor'` (war 3)", '–'],
        ],
        1,
      ),
    },
    {
      line: 2,
      text: '`i++` macht `i` zu 2. Index 1 wurde neu belegt, wird aber **nicht** noch einmal geprüft.',
      table: itemsTable(
        [
          ['`0`', "`'Mouse'`", 'geprüft'],
          ['`1`', "`'Cable'`", '**übersprungen**'],
          ['`2`', "`'Monitor'`", '`i = 2`'],
        ],
        2,
      ),
    },
    {
      line: 3,
      text: '`items[2]` ist `\'Monitor\'`, kein Kabel.',
      table: itemsTable(
        [
          ['`0`', "`'Mouse'`", 'geprüft'],
          ['`1`', "`'Cable'`", '**übersprungen**'],
          ['`2`', "`'Monitor'`", '`i = 2`, bleibt'],
        ],
        2,
      ),
    },
    {
      line: 2,
      text: '`i` wird 3. `items.length` ist nur noch 3, also ist `3 < 3` falsch. Die Schleife endet.',
      table: itemsTable([
        ['`0`', "`'Mouse'`", 'geprüft'],
        ['`1`', "`'Cable'`", '**übersprungen**'],
        ['`2`', "`'Monitor'`", 'geprüft'],
      ]),
    },
    {
      line: 7,
      text: 'Ein Kabel ist übrig. `splice` hat die Indizes unter der laufenden Schleife verschoben.',
      table: itemsTable([
        ['`0`', "`'Mouse'`", '–'],
        ['`1`', "`'Cable'`", '–'],
        ['`2`', "`'Monitor'`", '–'],
      ]),
      log: ["[ 'Mouse', 'Cable', 'Monitor' ]"],
    },
    {
      text: 'Abhilfe: rückwärts laufen, dann rückt nur schon Geprüftes. Oder mit `filter` ein neues Array bauen.',
      table: itemsTable([
        ['`0`', "`'Mouse'`", '–'],
        ['`1`', "`'Cable'`", '–'],
        ['`2`', "`'Monitor'`", '–'],
      ]),
    },
  ],
  run: 'script',
  note: 'Die Tabelle zeigt `items` nach jedem Schritt. „war 2“ heißt: Das Element stand vorher auf Index 2. Die Spalte Schleife zeigt, wo `i` gerade steht.',
};
