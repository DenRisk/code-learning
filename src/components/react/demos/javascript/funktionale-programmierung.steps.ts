import type { StepObject, StepScript, StepTable } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/funktionale-programmierung.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Höhe: höchstens drei Variablen und zwei Objekte mit je einer Eigenschaft, Tabelle mit drei Zeilen,
// höchstens drei Konsolenzeilen. Jeder Schritt zeigt nur ein Panel (plus Konsole).

/* ------------------------------------------------------------------------------------------ */
/* 1. sort verändert das Array und gibt dieselbe Referenz zurück, toSorted baut ein neues        */
/* ------------------------------------------------------------------------------------------ */

const sortCode = `const prices = [10, 9, 1];
const sorted = prices.sort();
console.log(sorted === prices, prices);
const byValue = prices.toSorted((a, b) => a - b);
console.log(byValue === prices, byValue);
console.log(prices);`;

const arr1 = (value: string, mark?: 'new' | 'changed'): StepObject => ({
  id: '#1',
  label: 'Array',
  props: [['Inhalt', value]],
  ...(mark ? { mark } : {}),
});
const arr2 = (mark?: 'new'): StepObject => ({
  id: '#2',
  label: 'Array',
  props: [['Inhalt', '[1, 9, 10]']],
  ...(mark ? { mark } : {}),
});
const afterSort = {
  bindings: [
    { name: 'prices', value: '@#1' },
    { name: 'sorted', value: '@#1' },
  ],
  objects: [arr1('[1, 10, 9]')],
};
const afterToSorted = (mark?: 'new') => ({
  bindings: [
    { name: 'prices', value: '@#1' },
    { name: 'sorted', value: '@#1' },
    { name: 'byValue', value: '@#2', ...(mark ? { mark } : {}) },
  ],
  objects: [arr1('[1, 10, 9]'), arr2(mark)],
});

export const sortGegenToSorted: StepScript = {
  title: 'sort und toSorted',
  task: 'Achte darauf, wie viele Arrays es gibt.',
  code: sortCode,
  steps: [
    {
      text: 'Wir sortieren eine Liste zweimal: zuerst mit `sort`, dann mit `toSorted`.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: '`prices` zeigt auf ein Array mit drei Zahlen (#1).',
      memory: { bindings: [{ name: 'prices', value: '@#1', mark: 'new' }], objects: [arr1('[10, 9, 1]', 'new')] },
    },
    {
      line: 2,
      text: '`sort` sortiert #1 **selbst**, ohne Vergleichsfunktion als Strings: `1`, `10`, `9`.',
      memory: {
        bindings: [
          { name: 'prices', value: '@#1' },
          { name: 'sorted', value: '@#1', mark: 'new' },
        ],
        objects: [arr1('[1, 10, 9]', 'changed')],
      },
    },
    {
      line: 3,
      text: '`sort` gibt dasselbe Array zurück. `sorted` ist nur ein zweiter Name für #1.',
      memory: afterSort,
      log: ['true [1, 10, 9]'],
    },
    {
      line: 4,
      text: '`toSorted` baut ein **neues** Array (#2) und sortiert nach Zahlenwert.',
      memory: afterToSorted('new'),
    },
    {
      line: 5,
      text: '`byValue` ist ein anderes Objekt als `prices`: `false`.',
      memory: afterToSorted(),
      log: ['false [1, 9, 10]'],
    },
    {
      line: 6,
      text: '`toSorted` hat #1 nicht angefasst. Die String-Reihenfolge stammt noch von `sort`.',
      memory: afterToSorted(),
      log: ['[1, 10, 9]'],
    },
    {
      text: '`sort` ändert das Original und gibt es zurück. `toSorted` lässt es in Ruhe.',
      memory: afterToSorted(),
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. #1 und #2 stehen für Referenzen, echte Speicheradressen sieht JavaScript nicht. Der Inhalt eines Arrays steht hier in einer Zeile.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. flatMap: jede Rückgabe des Callbacks wird eine Ebene tief ausgepackt                       */
/* ------------------------------------------------------------------------------------------ */

const flatMapCode = `const orders = [
  { id: 101, items: ['Keyboard', 'Mouse'] },
  { id: 102, items: [] },
  { id: 103, items: ['Cable'] },
];
const names = orders.flatMap((order) => order.items);
console.log(names);
console.log(orders.map((order) => order.items));`;

const r101 = ['`101`', "`['Keyboard', 'Mouse']`", '+ 2 Elemente'];
const r102 = ['`102`', '`[]`', 'nichts'];
const r103 = ['`103`', "`['Cable']`", '+ 1 Element'];
const empty = ['', '', ''];

const flatTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'flatMap',
  columns: ['order.id', 'Rückgabe', 'Ergebnis'],
  rows,
  current,
});

export const flatMapAuspacken: StepScript = {
  title: 'flatMap packt aus',
  task: 'Achte auf die Spalte Ergebnis: Was landet im neuen Array?',
  code: flatMapCode,
  steps: [
    {
      line: [1, 2, 3, 4, 5],
      text: 'Drei Bestellungen, jede mit einem Array von Artikeln. Eine hat keine.',
      table: flatTable([empty, empty, empty]),
    },
    {
      line: 6,
      text: 'Bestellung 101: Der Callback gibt ein Array zurück. `flatMap` übernimmt **seine Elemente**.',
      table: flatTable([r101, empty, empty], 0),
    },
    {
      line: 6,
      text: 'Bestellung 102 liefert `[]`. Ein leeres Array fügt nichts hinzu.',
      table: flatTable([r101, r102, empty], 1),
    },
    {
      line: 6,
      text: 'Bestellung 103 liefert ein Element. `names` hat jetzt drei Strings.',
      table: flatTable([r101, r102, r103], 2),
    },
    {
      line: 7,
      text: 'Ein flaches Array mit allen Artikeln. `orders` ist unverändert.',
      table: flatTable([r101, r102, r103]),
      log: ["['Keyboard', 'Mouse', 'Cable']"],
    },
    {
      line: 8,
      text: 'Zum Vergleich `map`: Die Rückgaben bleiben Arrays, das Ergebnis ist verschachtelt.',
      table: flatTable([r101, r102, r103]),
      log: ["[['Keyboard', 'Mouse'], [], ['Cable']]"],
    },
    {
      text: '`flatMap` ist `map` und danach `flat()`: genau eine Ebene wird ausgepackt.',
      table: flatTable([r101, r102, r103]),
    },
  ],
  run: 'script',
  note: 'Die Tabelle zeigt nur das Element und die Rückgabe. Der Callback bekommt wie bei `map` auch Index und Array. Intern ruft `flatMap` den Callback einmal pro Element auf.',
};
