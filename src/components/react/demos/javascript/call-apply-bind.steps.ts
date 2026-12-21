import type { StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/call-apply-bind.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// `this` steht im Call Stack wie eine Variable des Aufrufs (wie in this-keyword.steps.ts).
// Wegen der Höhe am Handy zeigt jeder Schritt entweder den Speicher oder den Call Stack, nie beides.

const g = { name: 'global' };

/* ------------------------------------------------------------------------------------------ */
/* 1. Function Borrowing: die Methode von product mit giftCard als this aufrufen                */
/* ------------------------------------------------------------------------------------------ */

const borrowCode = `const product = {
  name: 'Keyboard',
  getLabel(badge) { return \`\${badge} \${this.name}\`; },
};
const giftCard = { name: 'Gift Card' };
console.log(product.getLabel('Neu:'));
console.log(product.getLabel.call(giftCard, 'Sale:'));
console.log('getLabel' in giftCard);`;

const productObj = (mark?: 'new') => ({
  id: 'product',
  label: 'Object',
  props: [
    ['name', "'Keyboard'"],
    ['getLabel', 'ƒ'],
  ] as [string, string][],
  ...(mark ? { mark } : {}),
});
const giftObj = { id: 'giftCard', label: 'Object', props: [['name', "'Gift Card'"]] as [string, string][], mark: 'new' as const };
const labelFrame = (self: string, badge: string) => ({
  name: 'getLabel()',
  vars: [
    ['this', self],
    ['badge', badge],
  ] as [string, string][],
});

export const methodeLeihen: StepScript = {
  title: 'Eine Methode ausleihen',
  task: 'Achte darauf, was bei jedem Aufruf in `this` steht.',
  code: borrowCode,
  steps: [
    {
      line: [1, 2, 3, 4],
      text: '`product` hat einen Namen und eine Methode `getLabel`.',
      memory: { bindings: [{ name: 'product', value: '@product', mark: 'new' }], objects: [productObj('new')] },
    },
    {
      line: 5,
      text: '`giftCard` hat einen Namen, aber **keine** Methode `getLabel`.',
      memory: {
        bindings: [
          { name: 'product', value: '@product' },
          { name: 'giftCard', value: '@giftCard', mark: 'new' },
        ],
        objects: [productObj(), giftObj],
      },
    },
    {
      line: 6,
      text: 'Methodenaufruf: Vor dem Punkt steht `product`, also `this` = `product`.',
      stack: [g, labelFrame('@product', "'Neu:'")],
    },
    {
      line: 3,
      text: '`this.name` liest `product.name`. Ausgabe: `Neu: Keyboard`.',
      stack: [g, labelFrame('@product', "'Neu:'")],
      log: ['Neu: Keyboard'],
    },
    {
      line: 7,
      text: '`call` ruft dieselbe Funktion auf, mit `giftCard` als `this`.',
      stack: [g, labelFrame('@giftCard', "'Sale:'")],
    },
    {
      line: 3,
      text: 'Jetzt liest `this.name` `giftCard.name`. Ausgabe: `Sale: Gift Card`.',
      stack: [g, labelFrame('@giftCard', "'Sale:'")],
      log: ['Sale: Gift Card'],
    },
    {
      line: 8,
      text: '`giftCard` hat die Methode nur geliehen. Nichts wurde kopiert: `false`.',
      stack: [g],
      log: ['false'],
    },
    {
      text: 'Function Borrowing: eine Methode mit fremdem `this`, ohne das Objekt zu ändern.',
    },
  ],
  run: 'script',
  note: 'Modell, vereinfacht: `this` steht hier wie eine Variable im Call Stack.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. bind: eine neue Funktion mit festem this und vorab festgelegtem Argument                  */
/* ------------------------------------------------------------------------------------------ */

const bindCode = `function getTotal(quantity, currency) {
  return \`\${this.price * quantity / 100} \${currency}\`;
}
const product = { price: 4999 };
const forProduct = getTotal.bind(product, 2);
console.log(typeof forProduct);
console.log(forProduct('EUR'));
console.log(forProduct.call({ price: 2500 }, 'EUR'));`;

const priceObj = (mark?: 'new') => ({
  id: 'product',
  label: 'Object',
  props: [['price', '4999']] as [string, string][],
  ...(mark ? { mark } : {}),
});
const boundObj = (mark?: 'new') => ({
  id: 'bound',
  label: 'bound getTotal',
  props: [
    ['this', '@product'],
    ['args', '[2]'],
  ] as [string, string][],
  ...(mark ? { mark } : {}),
});
const bothBindings = (mark?: 'new') => [
  { name: 'product', value: '@product' },
  { name: 'forProduct', value: '@bound', ...(mark ? { mark } : {}) },
];
const totalFrame = { name: 'getTotal()', vars: [['this', '@product'], ['args', "2, 'EUR'"]] as [string, string][] };

export const bindFestesThis: StepScript = {
  title: 'Was bind erzeugt',
  task: 'Achte darauf, wann `getTotal` läuft und mit welchem `this`.',
  code: bindCode,
  steps: [
    {
      line: [1, 2, 3, 4],
      text: 'Eine Funktion und ein Objekt. Noch ist nichts aufgerufen.',
      memory: { bindings: [{ name: 'product', value: '@product', mark: 'new' }], objects: [priceObj('new')] },
    },
    {
      line: 5,
      text: '`bind` ruft **nicht** auf. Es baut eine neue Funktion, die sich `product` und `2` merkt.',
      memory: { bindings: bothBindings('new'), objects: [priceObj(), boundObj('new')] },
    },
    {
      line: 6,
      text: '`forProduct` ist eine Funktion, kein Ergebnis: `function`.',
      memory: { bindings: bothBindings(), objects: [priceObj(), boundObj()] },
      log: ['function'],
    },
    {
      line: 7,
      text: 'Erst jetzt läuft `getTotal`: `this` = `product`, Argumente `2` und `\'EUR\'`.',
      stack: [g, totalFrame],
    },
    {
      line: 2,
      text: '`4999 * 2 / 100` ist `99.98`. Ausgabe: `99.98 EUR`.',
      stack: [g, totalFrame],
      log: ['99.98 EUR'],
    },
    {
      line: 8,
      text: '`call` will ein anderes `this` setzen. Die gebundene Funktion nimmt `product`.',
      stack: [g, totalFrame],
    },
    {
      line: 2,
      text: 'Wieder `99.98 EUR`, nicht `50 EUR`. Nur `\'EUR\'` aus `call` kommt an.',
      stack: [g, totalFrame],
      log: ['99.98 EUR'],
    },
    {
      text: '`bind` liefert eine neue Funktion mit festem `this`. Spätere Aufrufe ändern es nicht.',
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht, `getTotal` fehlt im Speicher. Die gebundene Funktion ist ein eigenes Objekt; „this“ und „args“ heißen in der Spezifikation [[BoundThis]] und [[BoundArguments]].',
};
