import type { StepScope, StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

const fn = 'ƒ';

/* ------------------------------------------------------------------------------------------ */
/* 1. Scope Chain: Suche von innen nach außen                                                  */
/* ------------------------------------------------------------------------------------------ */

const chainCode = [
  "const currency = 'EUR';",
  '',
  'function formatCart(items) {',
  '  const count = items.length;',
  '  if (count > 0) {',
  '    const label = `${count} Artikel`;',
  '    console.log(`${label}, ${currency}`);',
  '  }',
  '}',
  '',
  "formatCart(['Keyboard', 'Mouse']);",
].join('\n');

const items = "['Keyboard', 'Mouse']";

const globalScope = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'global',
  vars: [
    ['currency', "'EUR'"],
    ['formatCart', fn],
  ],
  active,
  marks,
});

const cartScope = (count: string, active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'formatCart',
  parent: 'global',
  vars: [
    ['items', items],
    ['count', count],
  ],
  active,
  marks,
});

const blockScope = (label: string, active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'Block (if)',
  parent: 'formatCart',
  vars: [['label', label]],
  active,
  marks,
});

export const scopeChainLookup: StepScript = {
  title: 'Wo steht currency?',
  task: 'Verfolge, in welchem Scope JavaScript jeden Namen findet.',
  code: chainCode,
  steps: [
    {
      line: 1,
      text: 'Im Global Scope liegen `currency` und `formatCart`. Die Funktion gibt es schon vor Zeile 1.',
      scopes: [globalScope(true, ['new', undefined])],
    },
    {
      line: 11,
      text: 'Der Aufruf bekommt einen eigenen Scope. Sein äußerer Scope ist global, weil die Funktion dort steht.',
      scopes: [globalScope(), cartScope('–', true, ['new', 'uninitialized'])],
    },
    {
      line: 4,
      text: '`items` steht im eigenen Scope und ist sofort gefunden. `count` wird `2`.',
      scopes: [globalScope(), cartScope('2', true, [undefined, 'new'])],
    },
    {
      line: 5,
      text: '`count > 0` ist wahr. Der Block `{ … }` bekommt einen eigenen, neuen Scope.',
      scopes: [globalScope(), cartScope('2'), blockScope('–', true, ['uninitialized'])],
    },
    {
      line: 6,
      text: '`count` steht nicht im Block. JavaScript sucht eine Ebene weiter außen und findet es in `formatCart`.',
      scopes: [globalScope(), cartScope('2', true), blockScope('–', false, ['uninitialized'])],
    },
    {
      line: 6,
      text: '`label` bekommt den Text. Die Variable gehört nur zum Block.',
      scopes: [globalScope(), cartScope('2'), blockScope("'2 Artikel'", true, ['new'])],
    },
    {
      line: 7,
      text: 'Jetzt `currency`. Die Suche beginnt im innersten Scope, dem Block. Dort gibt es nur `label`.',
      scopes: [globalScope(), cartScope('2'), blockScope("'2 Artikel'", true)],
    },
    {
      line: 7,
      text: 'Nicht gefunden, also eine Ebene nach außen. `formatCart` kennt `items` und `count`, kein `currency`.',
      scopes: [globalScope(), cartScope('2', true), blockScope("'2 Artikel'")],
    },
    {
      line: 7,
      text: 'Noch eine Ebene nach außen: Im Global Scope steht `currency`. Gefunden, die Suche endet.',
      scopes: [globalScope(true), cartScope('2'), blockScope("'2 Artikel'")],
      log: ['2 Artikel, EUR'],
    },
    {
      line: 8,
      text: 'Der Block ist zu Ende. Sein Scope wird nicht mehr gebraucht, `label` ist weg.',
      scopes: [globalScope(), cartScope('2', true), blockScope("'2 Artikel'", false, ['gone'])],
    },
    {
      text: 'Fertig. Gesucht wird immer von innen nach außen bis zum Global Scope, nie nach innen.',
      scopes: [globalScope(true)],
    },
  ],
  note: 'Modell: vereinfacht. Die Scopes entsprechen den Environment Records der Spezifikation. Wie eine Engine die Suche intern beschleunigt, ist ihre Sache; das Ergebnis ist dasselbe.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Shadowing: Die Zuweisung trifft die nächstgelegene Variable                              */
/* ------------------------------------------------------------------------------------------ */

const shadowCode = [
  'let total = 0;',
  '',
  'function addToTotal(total, price) {',
  '  total = total + price;',
  '  return total;',
  '}',
  '',
  'addToTotal(total, 4999);',
  'console.log(total);',
  '',
  'total = addToTotal(total, 4999);',
  'console.log(total);',
].join('\n');

const outer = (total: string, active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'global',
  vars: [
    ['total', total],
    ['addToTotal', fn],
  ],
  active,
  marks,
});

const inner = (total: string, active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'addToTotal',
  parent: 'global',
  vars: [
    ['total', total],
    ['price', '4999'],
  ],
  active,
  marks,
});

export const shadowingAssignment: StepScript = {
  title: 'Zwei Variablen namens total',
  task: 'Welches `total` ändert Zeile 4, das globale oder den Parameter?',
  code: shadowCode,
  steps: [
    {
      line: 1,
      text: 'Achte auf `total`. Es gibt gleich zwei davon: eine globale Variable und einen Parameter.',
      scopes: [outer('0', true, ['new', undefined])],
    },
    {
      line: 8,
      text: 'Der Parameter `total` bekommt eine Kopie von `0`. Er **verdeckt** das globale `total`: Shadowing.',
      scopes: [outer('0'), inner('0', true, ['new', 'new'])],
    },
    {
      line: 4,
      text: '`total = …` sucht von innen nach außen und trifft zuerst den Parameter. Nur er wird `4999`.',
      scopes: [outer('0'), inner('4999', true, ['changed', undefined])],
    },
    {
      line: [5, 8],
      text: 'Die Funktion gibt `4999` zurück. Zeile 8 benutzt den Rückgabewert nicht, er geht verloren.',
      scopes: [outer('0'), inner('4999', false, ['gone', 'gone'])],
    },
    {
      line: 9,
      text: 'Hier gibt es nur ein `total`, das globale. Es steht immer noch auf `0`.',
      scopes: [outer('0', true)],
      log: ['0'],
    },
    {
      line: 11,
      text: 'Zweiter Aufruf, neuer Scope. Der Parameter ist wieder eine Kopie von `0`.',
      scopes: [outer('0'), inner('0', true, ['new', 'new'])],
    },
    {
      line: 4,
      text: 'Wieder ändert Zeile 4 nur den Parameter.',
      scopes: [outer('0'), inner('4999', true, ['changed', undefined])],
    },
    {
      line: 11,
      text: 'Diesmal steht die Zuweisung außerhalb der Funktion. Sie trifft das **globale** `total`.',
      scopes: [outer('4999', true, ['changed', undefined])],
    },
    {
      line: 12,
      text: 'Ausgabe `4999`. Eine Zuweisung trifft immer die nächstgelegene Variable mit diesem Namen.',
      scopes: [outer('4999', true)],
      log: ['4999'],
    },
  ],
  note: 'Modell: vereinfacht. Die Scopes entsprechen den Environment Records der Spezifikation. Dass der Parameter eine Kopie bekommt, ist die normale Übergabe eines primitiven Werts.',
};
