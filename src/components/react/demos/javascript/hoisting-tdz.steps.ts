import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// '–' steht für eine Bindung, die existiert, aber noch nicht initialisiert ist.

const fn = 'ƒ';

const anlegenCode = `console.log(discount);
console.log(formatPrice(4999));

var discount = 10;
let currency = 'EUR';
console.log(discount, currency);

function formatPrice(cents) {
  return \`\${(cents / 100).toFixed(2)} €\`;
}`;

/** Creation Phase und Ausführung eines Skripts mit var, let und einer Function Declaration */
export const erstAnlegenDannAusfuehren: StepScript = {
  title: 'Erst anlegen, dann ausführen',
  task: 'Achte darauf, welchen Wert jede Bindung vor Zeile 1 hat.',
  code: anlegenCode,
  steps: [
    {
      text: 'Vor Zeile 1 legt JavaScript alle drei Namen an: `var` mit `undefined`, die Funktion fertig, `currency` leer.',
      stack: [{ name: 'global' }],
      scopes: [
        {
          name: 'global',
          vars: [['discount', 'undefined'], ['currency', '–'], ['formatPrice', fn]],
          marks: ['new', 'uninitialized', 'new'],
          active: true,
        },
      ],
    },
    {
      line: 1,
      text: 'Jetzt läuft der Code. `discount` existiert schon und hat `undefined`. Das wird ausgegeben, ohne Fehler.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['discount', 'undefined'], ['currency', '–'], ['formatPrice', fn]], marks: [undefined, 'tdz', undefined] },
      ],
      log: ['undefined'],
    },
    {
      line: 2,
      text: '`formatPrice` ist schon die fertige Funktion. Der Aufruf klappt und bekommt einen eigenen Scope.',
      stack: [{ name: 'global' }, { name: 'formatPrice()' }],
      scopes: [
        { name: 'global', vars: [['discount', 'undefined'], ['currency', '–'], ['formatPrice', fn]], marks: [undefined, 'tdz', undefined] },
        { name: 'formatPrice', parent: 'global', vars: [['cents', '4999']], marks: ['new'], active: true },
      ],
    },
    {
      line: [9, 2],
      text: 'Die Funktion gibt `\'49.99 €\'` zurück, `console.log` gibt den Text aus.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['discount', 'undefined'], ['currency', '–'], ['formatPrice', fn]], marks: [undefined, 'tdz', undefined] },
      ],
      log: ['49.99 €'],
    },
    {
      line: 4,
      text: 'Die Zeile mit `var` ist jetzt nur noch eine **Zuweisung**: Die Bindung gab es schon, sie bekommt `10`.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['discount', '10'], ['currency', '–'], ['formatPrice', fn]], marks: ['changed', 'tdz', undefined] },
      ],
    },
    {
      line: 5,
      text: 'Die Deklaration von `currency` läuft. Erst jetzt wird die Bindung **initialisiert**. Die TDZ ist vorbei.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['discount', '10'], ['currency', "'EUR'"], ['formatPrice', fn]], marks: [undefined, 'new', undefined] },
      ],
    },
    {
      line: 6,
      text: 'Beide Variablen haben jetzt ihren Wert. Ausgabe: `10 EUR`.',
      stack: [{ name: 'global' }],
      scopes: [{ name: 'global', vars: [['discount', '10'], ['currency', "'EUR'"], ['formatPrice', fn]] }],
      log: ['10 EUR'],
    },
    {
      line: [8, 9, 10],
      text: 'Die Function Declaration tut beim Ausführen nichts mehr. Ihre Arbeit war schon vor Zeile 1 erledigt.',
      stack: [{ name: 'global' }],
      scopes: [{ name: 'global', vars: [['discount', '10'], ['currency', "'EUR'"], ['formatPrice', fn]] }],
    },
  ],
  note: 'Modell: vereinfacht. Die Scopes stehen für die Environment Records der Spezifikation. Verschoben wird kein Code; die Bindungen entstehen beim Anlegen des Scopes, bevor die erste Zeile läuft.',
};

const zeitCode = `function printTotal() {
  console.log(total);
}

try {
  printTotal();
} catch (error) {
  console.log(error.name);
}

const total = 6298;
printTotal();`;

/** Die TDZ hängt vom Zeitpunkt ab, nicht von der Position im Code */
export const tdzIstZeitlich: StepScript = {
  title: 'Gleicher Code, zwei Ergebnisse',
  task: 'Achte darauf, wann `printTotal` aufgerufen wird.',
  code: zeitCode,
  steps: [
    {
      text: 'Vor Zeile 1: `printTotal` ist fertig angelegt. `total` existiert auch schon, ist aber nicht initialisiert.',
      stack: [{ name: 'global' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '–']], marks: ['new', 'uninitialized'], active: true }],
    },
    {
      line: 6,
      text: 'Erster Aufruf von `printTotal`. Wir sind noch vor Zeile 11, also in der TDZ von `total`.',
      stack: [{ name: 'global' }, { name: 'printTotal()' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '–']], marks: [undefined, 'tdz'] }],
    },
    {
      line: 2,
      text: '`total` steht nicht in `printTotal`. Außen findet die Suche eine Bindung ohne Wert: **ReferenceError**.',
      stack: [{ name: 'global' }, { name: 'printTotal()' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '–']], marks: [undefined, 'tdz'], active: true }],
    },
    {
      line: [7, 8],
      text: 'Der Fehler verlässt `printTotal`. `catch` fängt ihn und gibt seinen Typ aus.',
      stack: [{ name: 'global' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '–']], marks: [undefined, 'tdz'] }],
      log: ['ReferenceError'],
    },
    {
      line: 11,
      text: 'Die Deklaration läuft: `total` wird mit `6298` initialisiert. Ab hier ist die TDZ vorbei.',
      stack: [{ name: 'global' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '6298']], marks: [undefined, 'new'] }],
    },
    {
      line: 12,
      text: 'Zweiter Aufruf, **derselbe** Code in `printTotal`.',
      stack: [{ name: 'global' }, { name: 'printTotal()' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '6298']] }],
    },
    {
      line: 2,
      text: 'Jetzt hat `total` einen Wert. Ausgabe `6298`. Entscheidend ist der Zeitpunkt, nicht die Zeile.',
      stack: [{ name: 'global' }, { name: 'printTotal()' }],
      scopes: [{ name: 'global', vars: [['printTotal', fn], ['total', '6298']], active: true }],
      log: ['6298'],
    },
  ],
  note: 'Modell: vereinfacht. Ein leerer Funktions-Scope ist weggelassen. „TDZ“ markiert eine Bindung, die existiert, aber noch nicht initialisiert ist, während der Code schon läuft.',
};
