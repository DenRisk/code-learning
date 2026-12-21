import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe (NaN).
// Fachlich: 4999 * undefined ist NaN, 0 + NaN ist NaN (MDN: NaN).
// DevTools-Begriffe (Breakpoint, Step into, Step out, Scope, Call Stack, Watch) wie in
// „Chrome DevTools: JavaScript debugging reference“ (developer.chrome.com/docs/devtools/javascript/reference).
// Rahmen-Namen im Call Stack wie in Chrome: der Code auf oberster Ebene heißt dort „(anonymous)“.

const code = `const cart = [
  { price: 4999, quantity: 2 },
  { price: 999, quantity: 1 },
];
const lineTotal = (item) => item.price * item.qty;
function getTotal(items) {
  let total = 0;
  for (const item of items) total += lineTotal(item);
  return total;
}
console.log(getTotal(cart));`;

const watch = (price: string, qty: string): StepTable => ({
  caption: 'Watch',
  columns: ['Ausdruck', 'Wert'],
  rows: [
    ['item.price', price],
    ['item.qty', qty],
  ],
  current: 1,
});

const item1 = '{price: 4999, quantity: 2}';

export const nanTotal: StepScript = {
  title: 'Debugger: Summe ist NaN',
  code,
  note: 'Modell einer Debugger-Sitzung: Die DevTools zeigen im Bereich Scope mehr (z. B. this, Script, Global). Hier steht nur, was für den Fehler zählt.',
  steps: [
    {
      line: 11,
      text: '**Reproduzieren:** Die Summe ist `NaN` statt `10997`. Der Fehler kommt bei jedem Lauf.',
      log: ['NaN'],
    },
    {
      line: 8,
      text: 'Breakpoint in Zeile 8, Seite neu laden. Der Debugger **hält an**, bevor die Zeile läuft.',
      stack: [{ name: '(anonymous)' }, { name: 'getTotal' }],
      scopes: [
        { name: 'Block', vars: [['item', item1]], parent: 'Local' },
        { name: 'Local', vars: [['items', '(2) [{…}, {…}]'], ['total', '0']] },
      ],
    },
    {
      line: 5,
      text: '**Step into:** Der Debugger springt in `lineTotal`. Der Call Stack wächst um einen Eintrag.',
      stack: [{ name: '(anonymous)' }, { name: 'getTotal' }, { name: 'lineTotal' }],
      scopes: [{ name: 'Local', vars: [['item', item1]] }],
    },
    {
      line: 5,
      text: '**Watch:** zwei Ausdrücke hinzufügen. `item.qty` ist `undefined`, das Objekt hat nur `quantity`.',
      stack: [{ name: '(anonymous)' }, { name: 'getTotal' }, { name: 'lineTotal' }],
      table: watch('4999', 'undefined'),
    },
    {
      line: 8,
      text: '**Step out:** zurück in `getTotal`. `lineTotal` hat `NaN` geliefert, `total` wird `NaN`.',
      stack: [{ name: '(anonymous)' }, { name: 'getTotal' }],
      scopes: [
        { name: 'Block', vars: [['item', item1]], parent: 'Local' },
        { name: 'Local', vars: [['items', '(2) [{…}, {…}]'], ['total', 'NaN']], marks: [undefined, 'changed'] },
      ],
    },
    {
      line: 8,
      text: '**Step over** im zweiten Durchlauf: `NaN` plus eine Zahl bleibt `NaN`. Der Wert ist schon kaputt.',
      stack: [{ name: '(anonymous)' }, { name: 'getTotal' }],
      scopes: [
        { name: 'Block', vars: [['item', '{price: 999, quantity: 1}']], parent: 'Local', marks: ['changed'] },
        { name: 'Local', vars: [['items', '(2) [{…}, {…}]'], ['total', 'NaN']] },
      ],
    },
    {
      text: 'Ursache: Tippfehler `qty` in Zeile 5. Mit `item.quantity` ergibt sich `10997`.',
    },
  ],
};
