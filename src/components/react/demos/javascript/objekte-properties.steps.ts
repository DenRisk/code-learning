import type { StepBinding, StepObject, StepScript, StepTable } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/objekte-properties.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Höhe: höchstens vier Variablen und zwei Objekte mit je zwei Eigenschaften, Tabelle mit vier Zeilen.

/* ------------------------------------------------------------------------------------------ */
/* 1. Destructuring: umbenennen, Default, Rest                                                  */
/* ------------------------------------------------------------------------------------------ */

const destructuringCode = `const product = { name: 'Keyboard', price: 4999 };

const {
  name: title,
  stock = 0,
  ...rest
} = product;

console.log(title, stock, rest);`;

const productObj = (mark?: 'new'): StepObject => ({
  id: '#1',
  label: 'Object',
  props: [
    ['name', "'Keyboard'"],
    ['price', '4999'],
  ],
  mark,
});

const restObj = (mark?: 'new'): StepObject => ({ id: '#2', label: 'Object', props: [['price', '4999']], mark });

const afterAll: { bindings: StepBinding[]; objects: StepObject[] } = {
  bindings: [
    { name: 'product', value: '@#1' },
    { name: 'title', value: "'Keyboard'" },
    { name: 'stock', value: '0' },
    { name: 'rest', value: '@#2' },
  ],
  objects: [productObj(), restObj()],
};

export const destructuringProduct: StepScript = {
  title: 'Destructuring Stück für Stück',
  task: 'Welche Variablen entstehen, und woher kommt ihr Wert?',
  code: destructuringCode,
  steps: [
    {
      text: 'Wir holen drei Dinge aus einem Produkt: den Namen, einen Lagerbestand und den Rest.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: 'Das Produkt entsteht als Objekt #1 mit zwei Eigenschaften.',
      memory: { bindings: [{ name: 'product', value: '@#1', mark: 'new' }], objects: [productObj('new')] },
    },
    {
      line: 4,
      text: '`name: title` liest `product.name` und legt die Variable **`title`** an. Eine Variable `name` gibt es nicht.',
      memory: {
        bindings: [
          { name: 'product', value: '@#1' },
          { name: 'title', value: "'Keyboard'", mark: 'new' },
        ],
        objects: [productObj()],
      },
    },
    {
      line: 5,
      text: '`product.stock` ist `undefined`. Nur dann greift der Default: `stock` wird `0`.',
      memory: {
        bindings: [
          { name: 'product', value: '@#1' },
          { name: 'title', value: "'Keyboard'" },
          { name: 'stock', value: '0', mark: 'new' },
        ],
        objects: [productObj()],
      },
    },
    {
      line: 6,
      text: '`...rest` baut ein **neues** Objekt #2 mit allen Eigenschaften, die noch nicht genommen wurden.',
      memory: {
        bindings: [
          { name: 'product', value: '@#1' },
          { name: 'title', value: "'Keyboard'" },
          { name: 'stock', value: '0' },
          { name: 'rest', value: '@#2', mark: 'new' },
        ],
        objects: [productObj(), restObj('new')],
      },
    },
    {
      line: 9,
      text: 'Die Konsole zeigt die drei neuen Variablen.',
      memory: afterAll,
      log: ['Keyboard 0 { price: 4999 }'],
    },
    {
      text: '`product` ist unverändert. Destructuring liest nur, es entfernt nichts aus dem Objekt.',
      memory: afterAll,
    },
  ],
  note: 'Modell: vereinfacht. Die Nummern #1 und #2 stehen für Referenzen. Die const-Bindungen existieren ab Beginn des Scopes, gezeigt werden sie erst, wenn sie ihren Wert bekommen.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Reihenfolge der Schlüssel                                                                 */
/* ------------------------------------------------------------------------------------------ */

const orderCode = `const stock = {};
stock.M = 3;
stock[42] = 5;
stock.L = 1;
stock[38] = 2;
stock[Symbol('id')] = 99;
console.log(Object.keys(stock));`;

const keyTable = (rows: string[][], current?: number): StepTable => ({
  caption: 'Object.keys(stock)',
  columns: ['Platz', 'Schlüssel', 'Art'],
  rows,
  current,
});

const rM = (n: number) => [String(n), "`'M'`", 'String'];
const rL = (n: number) => [String(n), "`'L'`", 'String'];
const r42 = (n: number) => [String(n), "`'42'`", 'ganzzahlig'];
const r38 = (n: number) => [String(n), "`'38'`", 'ganzzahlig'];
const finalRows = [r38(0), r42(1), rM(2), rL(3)];

export const schluesselReihenfolge: StepScript = {
  title: 'In welcher Reihenfolge?',
  task: 'Wo landet jeder neue Schlüssel in der Liste?',
  code: orderCode,
  steps: [
    {
      line: 1,
      text: 'Ein Lager nach Größen: Buchstaben (M, L) und Schuhgrößen (42, 38) gemischt.',
      table: keyTable([]),
    },
    {
      line: 2,
      text: '`M` ist der erste Schlüssel. Er kommt auf Platz 0.',
      table: keyTable([rM(0)], 0),
    },
    {
      line: 3,
      text: '`42` wird zum String `\'42\'`. Ganzzahlige Schlüssel stehen **vor** allen anderen.',
      table: keyTable([r42(0), rM(1)], 0),
    },
    {
      line: 4,
      text: '`L` ist ein normaler String. Er kommt hinter `M`, in der Reihenfolge des Anlegens.',
      table: keyTable([r42(0), rM(1), rL(2)], 2),
    },
    {
      line: 5,
      text: '`38` ist ganzzahlig. Diese Schlüssel werden **aufsteigend** sortiert: `38` vor `42`.',
      table: keyTable(finalRows, 0),
    },
    {
      line: 6,
      text: 'Ein Symbol-Schlüssel ist eine eigene Property, aber `Object.keys` liefert nur Strings.',
      table: keyTable(finalRows),
    },
    {
      line: 7,
      text: 'Die Konsole zeigt die Liste.',
      table: keyTable(finalRows),
      log: ["[ '38', '42', 'M', 'L' ]"],
    },
    {
      text: 'Erst ganzzahlige Schlüssel aufsteigend, dann Strings in Einfüge-Reihenfolge, Symbole nie.',
      table: keyTable(finalRows),
    },
  ],
  note: 'Die Reihenfolge ist in der Spezifikation festgelegt (OrdinaryOwnPropertyKeys). „Ganzzahlig“ heißt genau: ein gültiger Array-Index wie 0, 38 oder 42, nicht \'01\', \'-1\' oder \'1.5\'.',
};
