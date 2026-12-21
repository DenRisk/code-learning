import type { StepBinding, StepEntry, StepScript } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/klassen-oop: Was bei new mit extends und super in welcher Reihenfolge passiert.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeile entspricht der echten Ausgabe des Codes.
// Reihenfolge nach ECMA-262: Eine abgeleitete Klasse legt kein Objekt an (this bleibt bis super()
// uninitialisiert). Der Basis-Konstruktor erzeugt das Objekt, initialisiert seine Felder und führt
// dann seinen Code aus. Nach der Rückkehr von super() werden die Felder der Unterklasse angelegt.
// Höhe am Handy: 9 Codezeilen, nur das Speicher-Panel mit höchstens zwei Bindungen und einem Objekt.

const code = `class Product {
  currency = 'EUR';
  constructor(name) { this.name = name; }
}
class EBook extends Product {
  format = 'pdf';
  constructor(name) { super(name); }
}
console.log(Object.keys(new EBook('JS Guide')));`;

const currency: StepEntry = ['currency', "'EUR'"];
const name: StepEntry = ['name', "'JS Guide'"];
const format: StepEntry = ['format', "'pdf'"];

const ebookNoThis: StepBinding = { name: 'this', value: '–', scope: 'EBook', mark: 'uninitialized' };
const productThis: StepBinding = { name: 'this', value: '@obj', scope: 'Product' };
const ebookThis: StepBinding = { name: 'this', value: '@obj', scope: 'EBook' };

export const newMitSuper: StepScript = {
  title: 'new mit extends und super',
  task: 'Achte darauf, wann das Objekt entsteht und wann welche Felder kommen.',
  code,
  steps: [
    {
      line: 9,
      text: '`new EBook(…)` startet den Konstruktor von `EBook`. Es gibt noch **kein Objekt**.',
      memory: { bindings: [ebookNoThis] },
    },
    {
      line: 7,
      text: '`super(name)` ruft den Konstruktor von `Product`. Die Basisklasse legt das Objekt an.',
      memory: { bindings: [ebookNoThis] },
    },
    {
      line: 3,
      text: 'Das Objekt entsteht, noch leer. In `Product` ist `this` jetzt dieses Objekt.',
      memory: {
        bindings: [ebookNoThis, { ...productThis, mark: 'new' }],
        objects: [{ id: 'obj', label: 'EBook', mark: 'new' }],
      },
    },
    {
      line: 2,
      text: 'Zuerst die **Felder** von `Product`: `currency`, noch vor dem Konstruktor-Code.',
      memory: {
        bindings: [ebookNoThis, productThis],
        objects: [{ id: 'obj', label: 'EBook', props: [currency], mark: 'changed' }],
      },
    },
    {
      line: 3,
      text: 'Dann der Code im Konstruktor von `Product`: `this.name = name`.',
      memory: {
        bindings: [ebookNoThis, productThis],
        objects: [{ id: 'obj', label: 'EBook', props: [currency, name], mark: 'changed' }],
      },
    },
    {
      line: 7,
      text: '`super` kehrt zurück. Jetzt hat auch `EBook` ein `this`: **dasselbe** Objekt.',
      memory: {
        bindings: [{ ...ebookThis, mark: 'new' }],
        objects: [{ id: 'obj', label: 'EBook', props: [currency, name] }],
      },
    },
    {
      line: 6,
      text: 'Erst jetzt kommen die Felder von `EBook`: `format`.',
      memory: {
        bindings: [ebookThis],
        objects: [{ id: 'obj', label: 'EBook', props: [currency, name, format], mark: 'changed' }],
      },
    },
    {
      line: 9,
      text: '`new` gibt das Objekt zurück. `Object.keys` zeigt die Reihenfolge der Entstehung.',
      memory: {
        bindings: [],
        objects: [{ id: 'obj', label: 'EBook', props: [currency, name, format] }],
      },
      log: ["[ 'currency', 'name', 'format' ]"],
    },
    {
      text: 'Basis legt an, Basis-Felder, Basis-Konstruktor, dann die Felder der Unterklasse.',
      memory: {
        bindings: [],
        objects: [{ id: 'obj', label: 'EBook', props: [currency, name, format] }],
      },
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. `this` steht wie eine Variable des jeweiligen Konstruktors im Speicher. Weggelassen: der Prototyp des Objekts (`EBook.prototype`) und die Klassen selbst.',
};
