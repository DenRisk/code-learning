import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* 1. 0.1 im Binärsystem: Rest verdoppeln, Bit ablesen                                          */
/* ------------------------------------------------------------------------------------------ */

const binaryCode = `// 0.1 binär: Rest verdoppeln, Bit ablesen
let tenths = 1; // Rest 0.1, in Zehnteln
let bits = '0.';
for (let i = 0; i < 5; i++) {
  tenths = tenths * 2;
  const bit = tenths >= 10 ? 1 : 0;
  if (bit === 1) tenths = tenths - 10;
  bits = bits + bit;
}
console.log(bits);
console.log(tenths);`;

const binTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Rest verdoppeln',
  columns: ['Rechnung', 'Bit', 'neuer Rest'],
  rows,
  current,
});

const r1 = ['0.1 × 2 = 0.2', '0', '0.2'];
const r2 = ['0.2 × 2 = 0.4', '0', '0.4'];
const r3 = ['0.4 × 2 = 0.8', '0', '0.8'];
const r4 = ['0.8 × 2 = 1.6', '**1**', '0.6'];
const r5 = ['0.6 × 2 = 1.2', '**1**', '**0.2**'];

export const binaryTenth: StepScript = {
  title: '0.1 in Nullen und Einsen',
  code: binaryCode,
  note: 'Schulmethode für Binärbrüche. Der Code rechnet in Zehnteln, damit keine Rundung stört. Die Engine speichert das Ergebnis auf 53 Stellen gerundet (IEEE 754).',
  steps: [
    {
      text: 'Wie schreibt man 0.1 nur mit Nullen und Einsen? Achte darauf, ob der Rest irgendwann 0 wird.',
    },
    {
      line: [2, 3],
      text: 'Der Rest ist 0.1. Wir verdoppeln ihn immer wieder. Der Teil vor dem Komma ist das nächste Bit.',
    },
    {
      line: [5, 6, 7, 8],
      text: '0.1 × 2 = 0.2. Vor dem Komma steht 0, also ist das erste Bit 0.',
      table: binTable([r1], 0),
    },
    {
      line: [5, 6, 7, 8],
      text: '0.2 × 2 = 0.4, wieder unter 1. Bit 0.',
      table: binTable([r1, r2], 1),
    },
    {
      line: [5, 6, 7, 8],
      text: '0.4 × 2 = 0.8. Immer noch Bit 0.',
      table: binTable([r1, r2, r3], 2),
    },
    {
      line: [5, 6, 7, 8],
      text: '0.8 × 2 = 1.6. Jetzt steht eine 1 vor dem Komma: Bit 1. Die 1 wird abgezogen, Rest 0.6.',
      table: binTable([r1, r2, r3, r4], 3),
    },
    {
      line: [5, 6, 7, 8],
      text: '0.6 × 2 = 1.2: Bit 1, Rest **0.2**. Diesen Rest hatten wir schon nach der ersten Runde.',
      table: binTable([r1, r2, r3, r4, r5], 4),
    },
    {
      line: 10,
      text: 'Nach fünf Runden steht `0.00011` da. Fertig ist 0.1 damit aber nicht.',
      table: binTable([r1, r2, r3, r4, r5]),
      log: ['0.00011'],
    },
    {
      line: 11,
      text: 'Der Rest ist 2 Zehntel, also 0.2. Ab hier wiederholt sich `0011` endlos, der Rest wird nie 0.',
      table: binTable([r1, r2, r3, r4, r5], 4),
      log: ['2'],
    },
    {
      text: 'Binär ist 0.1 = `0.000110011…` ohne Ende. Number hat 53 Stellen, also wird gerundet: nie genau 0.1.',
      table: binTable([r1, r2, r3, r4, r5]),
    },
  ],
};

/* ------------------------------------------------------------------------------------------ */
/* 2. parseInt gegen Number: Zeichen für Zeichen                                                */
/* ------------------------------------------------------------------------------------------ */

const parseCode = `const raw = '42px';
console.log(parseInt(raw, 10));
console.log(Number(raw));`;

const parseTable = (rows: string[][], current?: number): StepTable => ({
  caption: `Zeichen von '42px'`,
  columns: ['Zeichen', 'parseInt', 'Number'],
  rows,
  current,
});

const c = (ch: string, p: string, n: string) => [`\`'${ch}'\``, p, n];

export const parseVsNumber: StepScript = {
  title: 'parseInt und Number lesen',
  code: parseCode,
  note: 'Modell: Number prüft den ganzen String (ohne Leerzeichen am Rand) gegen die Zahlen-Grammatik. Die Tabelle zeigt das als Lesen Zeichen für Zeichen.',
  steps: [
    {
      text: 'Beide machen aus `\'42px\'` eine Zahl, aber sie lesen den String verschieden. Achte auf das `p`.',
      table: parseTable([c('4', '–', '–'), c('2', '–', '–'), c('p', '–', '–'), c('x', '–', '–')]),
    },
    {
      line: 2,
      text: '`parseInt` liest von links. `4` ist eine Ziffer. Gelesen bisher: 4.',
      table: parseTable([c('4', 'Ziffer', '–'), c('2', '–', '–'), c('p', '–', '–'), c('x', '–', '–')], 0),
    },
    {
      line: 2,
      text: '`2` ist auch eine Ziffer. Gelesen bisher: 42.',
      table: parseTable([c('4', 'Ziffer', '–'), c('2', 'Ziffer', '–'), c('p', '–', '–'), c('x', '–', '–')], 1),
    },
    {
      line: 2,
      text: '`p` ist keine Ziffer. `parseInt` **hört auf** und ignoriert den Rest, ohne Fehler.',
      table: parseTable([c('4', 'Ziffer', '–'), c('2', 'Ziffer', '–'), c('p', '**Stopp**', '–'), c('x', 'ignoriert', '–')], 2),
    },
    {
      line: 2,
      text: '`parseInt` gibt zurück, was es bis zum Stopp gelesen hat: 42.',
      table: parseTable([c('4', 'Ziffer', '–'), c('2', 'Ziffer', '–'), c('p', '**Stopp**', '–'), c('x', 'ignoriert', '–')]),
      log: ['42'],
    },
    {
      line: 3,
      text: '`Number` verlangt, dass der **ganze** String eine Zahl ist. `4` und `2` passen.',
      table: parseTable([c('4', 'Ziffer', 'passt'), c('2', 'Ziffer', 'passt'), c('p', '**Stopp**', '–'), c('x', 'ignoriert', '–')], 1),
    },
    {
      line: 3,
      text: '`p` gehört zu keiner Zahl. Dann ist das ganze Ergebnis `NaN`, nicht 42.',
      table: parseTable([c('4', 'Ziffer', 'passt'), c('2', 'Ziffer', 'passt'), c('p', '**Stopp**', '**ungültig**'), c('x', 'ignoriert', '–')], 2),
      log: ['NaN'],
    },
    {
      text: '`parseInt` nimmt den gültigen Anfang, `Number` alles oder nichts. Für Eingaben ist `Number` meist richtig.',
      table: parseTable([c('4', 'Ziffer', 'passt'), c('2', 'Ziffer', 'passt'), c('p', '**Stopp**', '**ungültig**'), c('x', 'ignoriert', '–')]),
    },
  ],
};
