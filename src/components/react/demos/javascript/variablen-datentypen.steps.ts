import type { StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/variablen-datentypen.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* 1. Primitive werden kopiert, bei Objekten wird die Referenz kopiert                          */
/* ------------------------------------------------------------------------------------------ */

const copyCode = `let price = 4999;
let salePrice = price;
salePrice = 3999;

const cart = { count: 1 };
const sameCart = cart;
sameCart.count = 2;

console.log(price);
console.log(cart.count);`;

export const kopieOderReferenz: StepScript = {
  title: 'Kopie oder Referenz?',
  task: 'Vergleiche, was bei price und bei cart in der Variable steht.',
  code: copyCode,
  steps: [
    {
      text: 'Achte rechts auf die Variablen: Steht dort der Wert selbst oder ein Pfeil auf ein Objekt?',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: '`price` bekommt `4999`. Eine Zahl ist ein **primitiver** Wert: Er steht direkt in der Variable.',
      memory: { bindings: [{ name: 'price', value: '4999', mark: 'new' }] },
    },
    {
      line: 2,
      text: '`salePrice = price` kopiert den Wert. Jetzt gibt es zweimal `4999`, unabhängig voneinander.',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '4999', mark: 'new' },
        ],
      },
    },
    {
      line: 3,
      text: '`salePrice` bekommt eine neue Zahl. `price` merkt davon nichts, es hat seine eigene Kopie.',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '3999', mark: 'changed' },
        ],
      },
    },
    {
      line: 5,
      text: 'Das Objekt entsteht für sich. In `cart` steht nur ein Verweis darauf: eine **Referenz** (→ #1).',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '3999' },
          { name: 'cart', value: '@#1', mark: 'new' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '1']], mark: 'new' }],
      },
    },
    {
      line: 6,
      text: '`sameCart = cart` kopiert auch, aber nur die Referenz. Beide Variablen zeigen auf **dasselbe** Objekt.',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '3999' },
          { name: 'cart', value: '@#1' },
          { name: 'sameCart', value: '@#1', mark: 'new' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '1']] }],
      },
    },
    {
      line: 7,
      text: '`sameCart.count = 2` ändert das Objekt selbst. Es gibt nur eins, also sieht `cart` die Änderung auch.',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '3999' },
          { name: 'cart', value: '@#1' },
          { name: 'sameCart', value: '@#1' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']], mark: 'changed' }],
      },
    },
    {
      line: 9,
      text: '`price` ist unverändert `4999`. Die Änderung an `salePrice` betraf nur die Kopie.',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '3999' },
          { name: 'cart', value: '@#1' },
          { name: 'sameCart', value: '@#1' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']] }],
      },
      log: ['4999'],
    },
    {
      line: 10,
      text: '`cart.count` ist `2`. Merke: Primitive werden kopiert, bei Objekten wird die **Referenz** kopiert.',
      memory: {
        bindings: [
          { name: 'price', value: '4999' },
          { name: 'salePrice', value: '3999' },
          { name: 'cart', value: '@#1' },
          { name: 'sameCart', value: '@#1' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']] }],
      },
      log: ['2'],
    },
  ],
  note: 'Modell: vereinfacht. Die Variablen gibt es intern schon vor Zeile 1 (noch nicht initialisiert, siehe Hoisting); hier erscheinen sie erst in ihrer Zeile. Wo eine Engine Werte und Objekte ablegt, ist ihre Sache.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. const: Objekt verändern ja, Variable neu zuweisen nein                                    */
/* ------------------------------------------------------------------------------------------ */

const constCode = `const cart = { items: [] };
cart.items.push('Keyboard');
console.log(cart.items.length);

cart = { items: [] };
console.log('nie erreicht');`;

export const constMitObjekt: StepScript = {
  title: 'const und ein Objekt',
  task: 'Welche Zeile ändert das Objekt, welche die Variable?',
  code: constCode,
  steps: [
    {
      text: 'Achte auf den Pfeil von `cart` zum Objekt. Was erlaubt `const`, was verbietet es?',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: 'Zwei Objekte entstehen: der Warenkorb (#1) und das Array darin (#2). `cart` hält die Referenz auf #1.',
      memory: {
        bindings: [{ name: 'cart', value: '@#1', mark: 'new' }],
        objects: [
          { id: '#1', label: 'Object', props: [['items', '@#2']], mark: 'new' },
          { id: '#2', label: 'Array (leer)', mark: 'new' },
        ],
      },
    },
    {
      line: 2,
      text: '`push` verändert das Array #2. Der Pfeil von `cart` bleibt, wo er war. Das erlaubt `const`.',
      memory: {
        bindings: [{ name: 'cart', value: '@#1' }],
        objects: [
          { id: '#1', label: 'Object', props: [['items', '@#2']] },
          { id: '#2', label: 'Array', props: [['0', "'Keyboard'"]], mark: 'changed' },
        ],
      },
    },
    {
      line: 3,
      text: 'Das Array hat jetzt ein Element, die Konsole zeigt `1`.',
      memory: {
        bindings: [{ name: 'cart', value: '@#1' }],
        objects: [
          { id: '#1', label: 'Object', props: [['items', '@#2']] },
          { id: '#2', label: 'Array', props: [['0', "'Keyboard'"]] },
        ],
      },
      log: ['1'],
    },
    {
      line: 5,
      text: 'Neuzuweisung: `cart` soll auf ein **neues** Objekt zeigen. Das verbietet `const`.',
      memory: {
        bindings: [{ name: 'cart', value: '@#1' }],
        objects: [
          { id: '#1', label: 'Object', props: [['items', '@#2']] },
          { id: '#2', label: 'Array', props: [['0', "'Keyboard'"]] },
        ],
      },
      log: ['Uncaught TypeError: Assignment to constant variable.'],
    },
    {
      text: 'Der Fehler bricht das Skript ab, Zeile 6 läuft nie. `const` schützt die **Variable**, nicht das Objekt.',
      memory: {
        bindings: [{ name: 'cart', value: '@#1' }],
        objects: [
          { id: '#1', label: 'Object', props: [['items', '@#2']] },
          { id: '#2', label: 'Array', props: [['0', "'Keyboard'"]] },
        ],
      },
    },
  ],
  note: 'Modell: vereinfacht. Das neue Objekt aus Zeile 5 entsteht kurz, bevor die Zuweisung scheitert; es ist nicht eingezeichnet. Die Fehlermeldung ist die von Chrome und Node.js.',
};
