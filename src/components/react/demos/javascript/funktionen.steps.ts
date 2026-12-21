import type { StepFrame, StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/funktionen.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// '–' steht für eine Bindung, die schon existiert, aber noch keinen Wert hat.
// Höhe am Handy: höchstens zwei Variablen pro Frame, kurze Texte in Schritten mit drei Frames.

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Aufruf im Detail: Argumente, Default, Rest und Rückgabewert                          */
/* ------------------------------------------------------------------------------------------ */

const callCode = `function lineTotal(price, quantity = 1) {
  return price * quantity;
}
function cartTotal(shipping, ...prices) {
  let sum = 0;
  for (const p of prices) sum += lineTotal(p);
  return sum + shipping;
}
console.log(lineTotal(1299, 2), cartTotal(499, 4999, 1299));`;

const g: StepFrame = { name: 'global' };
const line = (price: string, quantity: string, note?: string): StepFrame => ({
  name: 'lineTotal()',
  vars: [
    ['price', price],
    ['quantity', quantity],
  ],
  ...(note ? { note } : {}),
});
// shipping ist immer 499 und wird nur im Text genannt (Höhe am Handy)
const cart = (sum: string, note?: string): StepFrame => ({
  name: 'cartTotal()',
  vars: [
    ['prices', '[4999, 1299]'],
    ['sum', sum],
  ],
  ...(note ? { note } : {}),
});

export const aufrufImDetail: StepScript = {
  title: 'Argument, Default, Rest',
  code: callCode,
  steps: [
    {
      text: 'Achte im Call Stack darauf, woher jeder Parameter seinen Wert bekommt: Argument, Default oder Rest.',
      stack: [g],
    },
    {
      line: 9,
      text: 'Zuerst die Argumente von `console.log`: `lineTotal(1299, 2)` startet mit zwei Argumenten.',
      stack: [g, line('1299', '2')],
    },
    {
      line: 2,
      text: '`1299 * 2` ergibt `2598`. `return` beendet den Aufruf mit diesem Wert.',
      stack: [g, line('1299', '2', 'gibt 2598 zurück')],
    },
    {
      line: 9,
      text: '`cartTotal(499, 4999, 1299)`: `499` geht an `shipping`, den Rest sammelt `...prices`.',
      stack: [g, cart('–')],
    },
    {
      line: 5,
      text: '`sum` bekommt `0`. Die Schleife läuft über das Array `prices`.',
      stack: [g, cart('0')],
    },
    {
      line: 6,
      text: '`lineTotal(4999)`: `quantity` fehlt, also greift der Default `1`.',
      stack: [g, cart('0'), line('4999', '1')],
    },
    {
      line: 6,
      text: 'Rückgabe `4999`, der Aufruf geht vom Stack. `sum` ist jetzt `4999`.',
      stack: [g, cart('4999')],
    },
    {
      line: 6,
      text: 'Zweiter Durchlauf: `lineTotal(1299)`, wieder mit Default `1`.',
      stack: [g, cart('4999'), line('1299', '1')],
    },
    {
      line: 7,
      text: '`sum` ist `6298`. Zurück kommt `sum + shipping`, also `6298 + 499`.',
      stack: [g, cart('6298', 'gibt 6797 zurück')],
    },
    {
      line: 9,
      text: 'Beide Argumente stehen fest. Erst jetzt läuft `console.log`.',
      stack: [g],
      log: ['2598 6797'],
    },
    {
      text: 'Fehlt ein Argument, greift der Default. Rest sammelt den Rest, `return` liefert das Ergebnis.',
      stack: [],
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. `cartTotal` zeigt nur `prices` und `sum`; `shipping` ist immer `499`. Weggelassen sind die Funktionen im globalen Kontext, die Schleifenvariable `p` (eigener Block-Scope) und der kurze Aufruf von `console.log`.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. First-Class: Eine Funktion ist ein Wert                                                  */
/* ------------------------------------------------------------------------------------------ */

const valueCode = `function formatEur(cents) {
  return (cents / 100).toFixed(2) + ' €';
}
const settings = { formatter: formatEur };

console.log(settings.formatter === formatEur);
console.log(typeof formatEur, formatEur.name);
console.log(settings.formatter(4999));`;

const fnObj = { id: 'fn', label: 'Function', props: [['name', "'formatEur'"]] as [string, string][] };
const settingsObj = { id: 'settings', label: 'Object', props: [['formatter', '@fn']] as [string, string][] };
const all = [
  { name: 'formatEur', value: '@fn' },
  { name: 'settings', value: '@settings' },
];
const full = { bindings: all, objects: [fnObj, settingsObj] };

export const funktionAlsWert: StepScript = {
  title: 'Eine Funktion ist ein Wert',
  code: valueCode,
  steps: [
    {
      text: 'Die Function Declaration ist vor Zeile 1 fertig: `formatEur` zeigt auf ein Funktionsobjekt.',
      memory: {
        bindings: [
          { name: 'formatEur', value: '@fn', mark: 'new' },
          { name: 'settings', value: '–', mark: 'uninitialized' },
        ],
        objects: [{ ...fnObj, mark: 'new' }],
      },
    },
    {
      line: 4,
      text: '`formatter: formatEur` ohne Klammern: kein Aufruf, nur die Referenz wird kopiert.',
      memory: {
        bindings: [all[0], { ...all[1], mark: 'new' }],
        objects: [fnObj, { ...settingsObj, mark: 'new' }],
      },
    },
    {
      line: 6,
      text: 'Zwei Wege, ein Funktionsobjekt. `===` vergleicht Referenzen: `true`.',
      memory: full,
      log: ['true'],
    },
    {
      line: 7,
      text: 'Funktionen sind Objekte, die man aufrufen kann, mit Eigenschaften wie `name`.',
      memory: full,
      log: ['function formatEur'],
    },
    {
      line: 8,
      text: 'Erst `()` ruft auf: Der Rumpf läuft und gibt einen String zurück.',
      memory: full,
      log: ['49.99 €'],
    },
    {
      text: 'Funktionen sind Werte: speichern, vergleichen, weitergeben. Ausgeführt erst mit `()`.',
      memory: full,
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. Das Funktionsobjekt zeigt nur `name`; es hat weitere Eigenschaften (z. B. `length`, `prototype`) und intern den Code und seine Umgebung.',
};
