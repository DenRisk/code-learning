import type { StepScript } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/map-set: Schlüssel einer Map sind Werte (Strings) oder Referenzen (Objekte).
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

const keysCode = `const stock = new Map();
stock.set('7', 3);
stock.set('7', 5);
const a = { id: 7 };
const b = { id: 7 };
stock.set(a, 1);
stock.set(b, 2);
console.log(stock.size);
console.log(stock.get('7'));
console.log(stock.get(a));
console.log(stock.get({ id: 7 }));`;

const map = (entries: [string, string][], mark?: 'new' | 'changed') => ({
  id: '#1',
  label: 'Map',
  props: entries,
  ...(mark ? { mark } : {}),
});
const objA = { id: '#2', label: 'Object', props: [['id', '7']] as [string, string][] };
const objB = { id: '#3', label: 'Object', props: [['id', '7']] as [string, string][] };
const allBindings = [
  { name: 'stock', value: '@#1' },
  { name: 'a', value: '@#2' },
  { name: 'b', value: '@#3' },
];
const full = map([
  ["'7'", '5'],
  ['→ #2', '1'],
  ['→ #3', '2'],
]);
const fullMemory = { bindings: allBindings, objects: [full, objA, objB] };

export const mapKeys: StepScript = {
  title: 'Schlüssel: Wert oder Referenz',
  code: keysCode,
  note: 'Modell: Die Map zeigt ihre Einträge als Schlüssel und Wert. „→ #2“ heißt: Schlüssel ist die Referenz auf Objekt #2. Wie die Engine die Map intern ablegt, zeigt das Modell nicht.',
  steps: [
    {
      text: 'Achte darauf, wann `set` einen neuen Eintrag anlegt und wann es nur den Wert ersetzt.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: '`new Map()` legt eine leere Map an. `stock` hält die Referenz darauf.',
      memory: { bindings: [{ name: 'stock', value: '@#1', mark: 'new' }], objects: [map([], 'new')] },
    },
    {
      line: 2,
      text: "Erster Eintrag: Schlüssel ist der String `'7'`, Wert `3`.",
      memory: { bindings: [allBindings[0]], objects: [map([["'7'", '3']], 'changed')] },
    },
    {
      line: 3,
      text: "Wieder `'7'`. Gleicher String heißt gleicher Schlüssel: Der Wert wird ersetzt.",
      memory: { bindings: [allBindings[0]], objects: [map([["'7'", '5']], 'changed')] },
    },
    {
      line: 4,
      text: '`a` zeigt auf ein neues Objekt #2.',
      memory: {
        bindings: [allBindings[0], { ...allBindings[1], mark: 'new' }],
        objects: [map([["'7'", '5']]), { ...objA, mark: 'new' }],
      },
    },
    {
      line: 5,
      text: '`b` sieht genauso aus, ist aber ein eigenes Objekt #3 mit eigener Referenz.',
      memory: {
        bindings: [allBindings[0], allBindings[1], { ...allBindings[2], mark: 'new' }],
        objects: [map([["'7'", '5']]), objA, { ...objB, mark: 'new' }],
      },
    },
    {
      line: 6,
      text: 'Schlüssel ist jetzt die Referenz auf #2. Neuer Eintrag.',
      memory: {
        bindings: allBindings,
        objects: [
          map(
            [
              ["'7'", '5'],
              ['→ #2', '1'],
            ],
            'changed',
          ),
          objA,
          objB,
        ],
      },
    },
    {
      line: 7,
      text: 'Andere Referenz (#3), also anderer Schlüssel. Wieder ein neuer Eintrag.',
      memory: { bindings: allBindings, objects: [{ ...full, mark: 'changed' }, objA, objB] },
    },
    {
      line: 8,
      text: 'Drei Einträge: ein String-Schlüssel und zwei Objekt-Schlüssel.',
      memory: fullMemory,
      log: ['3'],
    },
    {
      line: 9,
      text: "`get('7')` findet den String-Schlüssel. Der Wert ist `5`, die `3` wurde ersetzt.",
      memory: fullMemory,
      log: ['5'],
    },
    {
      line: 10,
      text: '`a` enthält die Referenz auf #2. Genau dieser Schlüssel existiert: `1`.',
      memory: fullMemory,
      log: ['1'],
    },
    {
      line: 11,
      text: '`{ id: 7 }` erzeugt ein drittes, neues Objekt. Weder #2 noch #3: `undefined`.',
      memory: fullMemory,
      log: ['undefined'],
    },
    {
      text: 'Ergebnis: Strings vergleicht die Map nach Wert, Objekte nach Referenz.',
      memory: fullMemory,
    },
  ],
};
