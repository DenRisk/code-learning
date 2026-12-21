import type { StepBinding, StepMark, StepObject, StepScript } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/proxy-reflect: eine Zuweisung läuft durch die set-Trap.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Höhe: höchstens vier Variablen und zwei Objekte mit je zwei Eigenschaften.

const validationCode = `const product = { name: 'Keyboard', price: 4999 };
const safe = new Proxy(product, {
  set(target, key, value, receiver) {
    if (key === 'price' && value < 0) {
      throw new RangeError('price < 0');
    }
    return Reflect.set(target, key, value, receiver);
  },
});
safe.price = 3999;
try { safe.price = -500; } catch (err) { console.log(err.name); }
console.log(product.price);`;

const productObj = (price: string, mark?: StepMark): StepObject => ({
  id: 'product',
  label: 'Object',
  props: [
    ['name', "'Keyboard'"],
    ['price', price],
  ],
  mark,
});

const proxyObj = (mark?: StepMark): StepObject => ({
  id: 'proxy',
  label: 'Proxy',
  props: [
    ['Ziel', '@product'],
  ],
  mark,
});

const outer: StepBinding[] = [
  { name: 'product', value: '@product' },
  { name: 'safe', value: '@proxy' },
];

const trapArgs = (value: string, mark?: StepMark): StepBinding[] => [
  ...outer,
  { name: 'key', value: "'price'", scope: 'set' },
  { name: 'value', value, scope: 'set', mark },
];

export const setTrapValidation: StepScript = {
  title: 'Eine Zuweisung durch die Trap',
  task: 'Achte darauf, wer ins Ziel schreibt und wann nicht.',
  code: validationCode,
  note: 'Modell: Proxy und Ziel sind zwei Objekte. „Ziel“ steht für das interne Feld [[ProxyTarget]]. Den Handler ([[ProxyHandler]]) zeigt das Modell nicht.',
  steps: [
    {
      text: 'Jede Zuweisung an `safe` läuft erst durch die set-Trap. Nur sie entscheidet, ob das Ziel sich ändert.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: 'Das Produkt entsteht als normales Objekt. Es wird gleich das **Ziel** (target) des Proxys.',
      memory: { bindings: [{ name: 'product', value: '@product', mark: 'new' }], objects: [productObj('4999', 'new')] },
    },
    {
      line: [2, 3, 4, 5, 6, 7, 8],
      text: '`new Proxy` legt ein **zweites** Objekt an. Es speichert keine Daten, es kennt nur Ziel und Handler.',
      memory: {
        bindings: [
          { name: 'product', value: '@product' },
          { name: 'safe', value: '@proxy', mark: 'new' },
        ],
        objects: [proxyObj('new'), productObj('4999')],
      },
    },
    {
      line: 9,
      text: '`safe.price = 3999`: Der Proxy ruft `set` mit Ziel, Schlüssel und Wert auf.',
      memory: { bindings: trapArgs('3999', 'new'), objects: [proxyObj(), productObj('4999')] },
    },
    {
      line: 4,
      text: 'Die Prüfung: Ist `3999 < 0`? Nein. Der `throw` wird übersprungen.',
      memory: { bindings: trapArgs('3999'), objects: [proxyObj(), productObj('4999')] },
    },
    {
      line: 7,
      text: '`Reflect.set` schreibt 3999 ins Ziel und gibt `true` zurück.',
      memory: { bindings: trapArgs('3999'), objects: [proxyObj(), productObj('3999', 'changed')] },
    },
    {
      line: 10,
      text: 'Zweite Zuweisung: `-500`. Wieder ruft der Proxy `set` auf.',
      memory: { bindings: trapArgs('-500', 'changed'), objects: [proxyObj(), productObj('3999')] },
    },
    {
      line: [4, 5],
      text: '`-500 < 0`: RangeError. `Reflect.set` läuft nie, das Ziel bleibt bei 3999.',
      memory: { bindings: trapArgs('-500'), objects: [proxyObj(), productObj('3999')] },
    },
    {
      line: 10,
      text: 'Das `catch` fängt den Fehler und gibt den Namen aus.',
      memory: { bindings: outer, objects: [proxyObj(), productObj('3999')] },
      log: ['RangeError'],
    },
    {
      line: 11,
      text: 'Ergebnis: Nur der gültige Preis kam im Ziel an.',
      memory: { bindings: outer, objects: [proxyObj(), productObj('3999')] },
      log: ['3999'],
    },
  ],
};
