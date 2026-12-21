import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* Flag g macht test() zustandsbehaftet: lastIndex wandert von Aufruf zu Aufruf mit             */
/* ------------------------------------------------------------------------------------------ */

const lastIndexCode = `const hasDigit = /\\d/g;
const codes = ['SAVE10', 'WINTER5', 'GIFT3'];
const valid = codes.filter((c) => hasDigit.test(c));
console.log(valid);`;

const rowSave = ['`SAVE10`', '0', '`true`'];
const rowWinter = ['`WINTER5`', '5', '`true`'];
const rowGift = ['`GIFT3`', '7', '**`false`**'];

const testTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Aufrufe von test()',
  columns: ['Code', 'Suche ab', 'Ergebnis'],
  rows,
  current,
});

const lastIndex = (value: string, mark?: 'new' | 'changed') => ({
  bindings: [{ name: 'hasDigit.lastIndex', value, ...(mark ? { mark } : {}) }],
});

export const regexLastIndex: StepScript = {
  title: 'Flag g und test()',
  task: 'Jeder Code enthält eine Ziffer. Warum fehlt einer im Ergebnis?',
  code: lastIndexCode,
  steps: [
    {
      line: 1,
      text: 'Ein RegExp mit Flag `g` merkt sich in `lastIndex`, ab welcher Stelle die **nächste** Suche beginnt.',
      memory: lastIndex('0', 'new'),
      table: testTable([]),
    },
    {
      line: 3,
      text: '`filter` ruft `test` für `SAVE10` auf. Suche ab 0, Treffer `1` an Index 4. `lastIndex` wird 5.',
      memory: lastIndex('5', 'changed'),
      table: testTable([rowSave], 0),
    },
    {
      line: 3,
      text: '`WINTER5`: Die Suche beginnt bei 5, nicht bei 0. Treffer `5` an Index 6, `lastIndex` wird 7.',
      memory: lastIndex('7', 'changed'),
      table: testTable([rowSave, rowWinter], 1),
    },
    {
      line: 3,
      text: '`GIFT3` hat nur 5 Zeichen. Ab 7 gibt es nichts zu finden: `false`. `lastIndex` springt auf 0.',
      memory: lastIndex('0', 'changed'),
      table: testTable([rowSave, rowWinter, rowGift], 2),
    },
    {
      line: 4,
      text: '`valid` enthält nur zwei Codes. `GIFT3` fehlt, obwohl es eine Ziffer hat.',
      memory: lastIndex('0'),
      table: testTable([rowSave, rowWinter, rowGift]),
      log: ["['SAVE10', 'WINTER5']"],
    },
    {
      text: 'Ursache: `g` macht `test` zustandsbehaftet. Für Ja/Nein-Prüfungen das Flag weglassen: `/\\d/`.',
      memory: lastIndex('0'),
      table: testTable([rowSave, rowWinter, rowGift]),
    },
  ],
  note: 'Die Tabelle zeigt nur, wo die Suche beginnt. Ohne Flag g (und y) ignoriert test() lastIndex und sucht immer ab Index 0.',
};
