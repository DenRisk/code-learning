import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* 1. reduce summiert einen Warenkorb: eine Tabellenzeile pro Durchlauf                        */
/* ------------------------------------------------------------------------------------------ */

const reduceCode = `const cart = [
  { name: 'Keyboard', price: 4999 },
  { name: 'Mouse', price: 2499 },
  { name: 'Cable', price: 899 },
];
const total = cart.reduce(
  (sum, item) => sum + item.price,
  0,
);
console.log(total);`;

const reduceTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Durchläufe von reduce',
  columns: ['sum', 'item.price', 'Rückgabe'],
  rows,
  current,
});

const empty = ['–', '–', '–'];
const it1 = ['`0`', '`4999`', '`4999`'];
const it2 = ['`4999`', '`2499`', '`7498`'];
const it3 = ['`7498`', '`899`', '`8397`'];

export const reduceCartTotal: StepScript = {
  title: 'reduce summiert den Warenkorb',
  task: 'Woher kommt `sum` in jedem Durchlauf?',
  code: reduceCode,
  steps: [
    {
      line: [1, 2, 3, 4, 5],
      text: 'Drei Artikel. Gesucht ist **ein** Wert: die Summe aller Preise in Cent.',
      table: reduceTable([empty, empty, empty]),
    },
    {
      line: 8,
      text: '`0` ist der Initialwert. Er wird der erste Wert von `sum`, dem Akkumulator.',
      table: reduceTable([['`0`', '–', '–'], empty, empty], 0),
    },
    {
      line: 7,
      text: 'Durchlauf 1: `sum` ist `0`, `item` das Keyboard. Rückgabe: `0 + 4999`.',
      table: reduceTable([it1, empty, empty], 0),
    },
    {
      line: 7,
      text: 'Die Rückgabe wird das neue `sum`. Durchlauf 2: `4999 + 2499`.',
      table: reduceTable([it1, it2, empty], 1),
    },
    {
      line: 7,
      text: 'Durchlauf 3: `7498 + 899`. Das Cable war das letzte Element.',
      table: reduceTable([it1, it2, it3], 2),
    },
    {
      line: 6,
      text: '`reduce` gibt die **letzte** Rückgabe zurück. `total` ist `8397`.',
      table: reduceTable([it1, it2, it3]),
    },
    {
      line: 9,
      text: 'Drei Elemente, drei Aufrufe, ein Ergebnis. Jede Rückgabe war der Startwert des nächsten Aufrufs.',
      table: reduceTable([it1, it2, it3]),
      log: ['8397'],
    },
  ],
  note: 'Die Tabelle zeigt nur `sum`, den Preis und die Rückgabe. `reduce` übergibt außerdem Index und Array als dritten und vierten Parameter.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. filter → map → reduce: drei Etappen, jede bekommt das Ergebnis der vorigen               */
/* ------------------------------------------------------------------------------------------ */

const chainCode = `const orders = [
  { id: 101, status: 'paid', total: 4999 },
  { id: 102, status: 'open', total: 2499 },
  { id: 103, status: 'paid', total: 899 },
  { id: 104, status: 'cancelled', total: 1299 },
];
const revenue = orders
  .filter((order) => order.status === 'paid')
  .map((order) => order.total)
  .reduce((sum, t) => sum + t, 0);
console.log(revenue);`;

const filterTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Etappe 1: filter',
  columns: ['id', 'status', 'Rückgabe'],
  rows,
  current,
});
const f101 = ['`101`', "`'paid'`", '`true`, bleibt'];
const f102 = ['`102`', "`'open'`", '`false`'];
const f103 = ['`103`', "`'paid'`", '`true`, bleibt'];
const f104 = ['`104`', "`'cancelled'`", '`false`'];
const fEmpty = ['–', '–', '–'];

const mapTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Etappe 2: map',
  columns: ['id', 'Rückgabe'],
  rows,
  current,
});

const sumTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Etappe 3: reduce',
  columns: ['sum', 't', 'Rückgabe'],
  rows,
  current,
});

export const orderChain: StepScript = {
  title: 'filter, dann map, dann reduce',
  task: 'Was bekommt jede Methode von der vorigen?',
  code: chainCode,
  steps: [
    {
      line: [1, 2, 3, 4, 5, 6],
      text: 'Vier Bestellungen. Gesucht ist der Umsatz aller bezahlten (`paid`) Bestellungen.',
      table: filterTable([fEmpty, fEmpty, fEmpty, fEmpty]),
    },
    {
      line: 8,
      text: '`filter` ruft den Callback für 101 auf. Status `paid`, Rückgabe `true`: 101 bleibt.',
      table: filterTable([f101, fEmpty, fEmpty, fEmpty], 0),
    },
    {
      line: 8,
      text: '102 ist `open`, also `false`. 103 ist wieder `paid` und bleibt.',
      table: filterTable([f101, f102, f103, fEmpty], 2),
    },
    {
      line: 8,
      text: '104 fällt raus. `filter` liefert ein **neues** Array mit 101 und 103. `orders` bleibt gleich.',
      table: filterTable([f101, f102, f103, f104], 3),
    },
    {
      line: 9,
      text: '`map` arbeitet auf diesem neuen Array, nicht auf `orders`. Für 101 gibt es `4999` zurück.',
      table: mapTable([['`101`', '`4999`'], ['`103`', '–']], 0),
    },
    {
      line: 9,
      text: 'Für 103 kommt `899`. Ergebnis von `map`: `[4999, 899]`, so lang wie sein Eingabe-Array.',
      table: mapTable([['`101`', '`4999`'], ['`103`', '`899`']], 1),
    },
    {
      line: 10,
      text: '`reduce` bekommt `[4999, 899]` und startet mit `sum = 0`. Durchlauf 1: `0 + 4999`.',
      table: sumTable([['`0`', '`4999`', '`4999`'], ['–', '–', '–']], 0),
    },
    {
      line: 10,
      text: 'Durchlauf 2: `4999 + 899`. `reduce` gibt `5898` zurück, das landet in `revenue`.',
      table: sumTable([['`0`', '`4999`', '`4999`'], ['`4999`', '`899`', '`5898`']], 1),
    },
    {
      line: 11,
      text: 'Ausgabe `5898`. Jede Methode bekam das Ergebnis der vorigen: 4 Bestellungen, 2 Beträge, 1 Zahl.',
      table: sumTable([['`0`', '`4999`', '`4999`'], ['`4999`', '`899`', '`5898`']]),
      log: ['5898'],
    },
  ],
  note: 'Die Zwischen-Arrays von `filter` und `map` haben keinen Namen im Code. Sie existieren nur, bis die nächste Methode sie verarbeitet hat.',
};
