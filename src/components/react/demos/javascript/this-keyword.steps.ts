import type { StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/this-keyword.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Höhe am Handy: Stepper 1 zeigt nur Call Stack und Konsole, Stepper 2 nur den Speicher.

/* ------------------------------------------------------------------------------------------ */
/* 1. Eine Methode wird herausgelöst und verliert ihr this (ES-Modul, also Strict Mode)         */
/* ------------------------------------------------------------------------------------------ */

const lostCode = `const product = {
  name: 'Keyboard',
  getName() { return this.name; },
};
console.log(product.getName());
const getName = product.getName;
try { getName(); }
catch (err) { console.log(err.name); }`;

const mod = { name: 'Modul' };
const modFn = { name: 'Modul', vars: [['getName', 'ƒ']] as [string, string][] };

export const methodeHerausgeloest: StepScript = {
  title: 'Die Methode verliert this',
  task: 'Achte im Call Stack darauf, was bei jedem Aufruf in `this` steht.',
  code: lostCode,
  steps: [
    {
      line: [1, 2, 3, 4],
      text: '`product` hat `name` und die Methode `getName`. Ein `this` gibt es noch nicht.',
      stack: [mod],
    },
    {
      line: 5,
      text: 'Vor dem Punkt steht `product`. Der Aufruf bekommt `this` = `product`.',
      stack: [mod, { name: 'getName()', vars: [['this', '@product']] }],
    },
    {
      line: 3,
      text: '`this.name` ist also `product.name`, und das ist `\'Keyboard\'`.',
      stack: [mod, { name: 'getName()', vars: [['this', '@product']] }],
    },
    {
      line: 5,
      text: 'Der Aufruf endet, sein `this` verschwindet mit ihm.',
      stack: [mod],
      log: ['Keyboard'],
    },
    {
      line: 6,
      text: '`getName` bekommt nur die Funktion. `product` wird nicht mitgespeichert.',
      stack: [modFn],
    },
    {
      line: 7,
      text: 'Kein Punkt, kein Objekt. Im Modul (strict) ist `this` jetzt `undefined`.',
      stack: [modFn, { name: 'getName()', vars: [['this', 'undefined']] }],
    },
    {
      line: 3,
      text: '`undefined.name` geht nicht: Die Funktion wirft einen `TypeError`.',
      stack: [modFn, { name: 'getName()', vars: [['this', 'undefined']] }],
    },
    {
      line: 8,
      text: '`catch` fängt den Fehler und gibt seinen Namen aus.',
      stack: [modFn],
      log: ['TypeError'],
    },
    {
      text: 'Gleiche Funktion, anderes `this`: Es zählt nur, ob beim Aufruf ein Objekt davor steht.',
      stack: [],
    },
  ],
  run: 'module',
  note: 'Modell: vereinfacht. `this` steht im Call Stack wie eine Variable des Aufrufs; in der Spezifikation ist es ein Feld im Function Environment Record. Im Modul-Eintrag fehlt `product`.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. new: this ist ein frisches Objekt                                                         */
/* ------------------------------------------------------------------------------------------ */

const newCode = `class Cart {
  constructor(owner) {
    this.owner = owner;
  }
}
const cart = new Cart('Ada');
console.log(cart.owner);`;

const owner: [string, string] = ['owner', "'Ada'"];

export const newErzeugtThis: StepScript = {
  title: 'Was new mit this macht',
  task: 'Verfolge, woher das Objekt kommt, auf das `this` zeigt.',
  code: newCode,
  steps: [
    {
      line: 6,
      text: '`new` legt zuerst ein **neues, leeres Objekt** an. `cart` hat noch keinen Wert.',
      memory: {
        bindings: [{ name: 'cart', value: '–', scope: 'global', mark: 'uninitialized' }],
        objects: [{ id: 'neu', label: 'Cart', mark: 'new' }],
      },
    },
    {
      line: 2,
      text: 'Der Konstruktor läuft. Sein `this` zeigt auf das neue Objekt.',
      memory: {
        bindings: [
          { name: 'cart', value: '–', scope: 'global', mark: 'uninitialized' },
          { name: 'this', value: '@neu', scope: 'constructor', mark: 'new' },
        ],
        objects: [{ id: 'neu', label: 'Cart' }],
      },
    },
    {
      line: 3,
      text: '`this.owner = owner` schreibt `\'Ada\'` in das neue Objekt.',
      memory: {
        bindings: [
          { name: 'cart', value: '–', scope: 'global', mark: 'uninitialized' },
          { name: 'this', value: '@neu', scope: 'constructor' },
        ],
        objects: [{ id: 'neu', label: 'Cart', props: [owner], mark: 'changed' }],
      },
    },
    {
      line: 6,
      text: '`new` gibt `this` zurück. Jetzt zeigt `cart` auf das Objekt.',
      memory: {
        bindings: [{ name: 'cart', value: '@neu', scope: 'global', mark: 'new' }],
        objects: [{ id: 'neu', label: 'Cart', props: [owner] }],
      },
    },
    {
      line: 7,
      text: '`cart.owner` liest, was der Konstruktor über `this` gesetzt hat.',
      memory: {
        bindings: [{ name: 'cart', value: '@neu', scope: 'global' }],
        objects: [{ id: 'neu', label: 'Cart', props: [owner] }],
      },
      log: ['Ada'],
    },
    {
      text: 'Bei `new` ist `this` immer ein frisches Objekt, bei jedem Aufruf ein anderes.',
      memory: {
        bindings: [{ name: 'cart', value: '@neu', scope: 'global' }],
        objects: [{ id: 'neu', label: 'Cart', props: [owner] }],
      },
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. `this` steht wie eine Variable des Konstruktor-Aufrufs im Speicher. Weggelassen sind der Prototyp des neuen Objekts (`Cart.prototype`) und die Klasse selbst.',
};
