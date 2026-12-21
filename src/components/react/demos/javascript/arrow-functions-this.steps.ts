import type { StepScope, StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// `this` steht wie in der Spezifikation im Scope (Function Environment Record) jedes regulären
// Aufrufs. Arrow Functions haben dort keinen Eintrag `this`.

const fn = 'ƒ';

/* ------------------------------------------------------------------------------------------ */
/* 1. Zwei Callbacks in einer Methode: reguläre Funktion und Arrow Function                     */
/* ------------------------------------------------------------------------------------------ */

const callbackCode = [
  'const cart = {',
  "  currency: 'EUR',",
  '  print() {',
  '    [4999].forEach(function (price) {',
  '      console.log(price / 100, this.currency);',
  '    });',
  '    [4999].forEach((price) => {',
  '      console.log(price / 100, this.currency);',
  '    });',
  '  },',
  '};',
  'cart.print();',
].join('\n');

const glob = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'global',
  vars: [
    ['cart', '@cart'],
    ['this', 'globalThis'],
  ],
  active,
  marks,
});

const print = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'print',
  parent: 'global',
  vars: [['this', '@cart']],
  active,
  marks,
});

const regular = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'function (price)',
  parent: 'print',
  vars: [
    ['price', '4999'],
    ['this', 'globalThis'],
  ],
  active,
  marks,
});

const arrow = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: '(price) =>',
  parent: 'print',
  vars: [['price', '4999']],
  active,
  marks,
});

export const callbackThis: StepScript = {
  title: 'Zwei Callbacks, zwei this',
  code: callbackCode,
  steps: [
    {
      line: 1,
      text: 'Achte auf `this`. `cart` entsteht. Im Global Scope eines Skripts ist `this` das globale Objekt.',
      scopes: [glob(true, ['new', undefined])],
    },
    {
      line: 12,
      text: '`cart.print()` ist ein Methodenaufruf. Der Scope des Aufrufs bekommt `this` = `cart`.',
      scopes: [glob(), print(true, ['new'])],
    },
    {
      line: 4,
      text: '`forEach` ruft die reguläre Funktion ohne `this`-Wert auf. Ohne Strict Mode wird daraus `globalThis`.',
      scopes: [glob(), print(), regular(true, ['new', 'new'])],
    },
    {
      line: 5,
      text: '`this` steht im eigenen Scope: das globale Objekt. Es hat kein `currency`, also `undefined`.',
      scopes: [glob(), print(), regular(true)],
      log: ['49.99 undefined'],
    },
    {
      line: 7,
      text: 'Jetzt die Arrow Function. Ihr Scope hat `price`, aber **kein** `this`.',
      scopes: [glob(), print(), arrow(true, ['new'])],
    },
    {
      line: 8,
      text: '`this` fehlt im eigenen Scope. Also sucht JavaScript eine Ebene weiter außen, wie bei einer Variable.',
      scopes: [glob(), print(), arrow(true)],
    },
    {
      line: 8,
      text: 'In `print` steht `this` = `cart`. Gefunden: `this.currency` ist `EUR`.',
      scopes: [glob(), print(true), arrow()],
      log: ['49.99 EUR'],
    },
    {
      text: 'Fertig. Die reguläre Funktion hat ein eigenes `this`. Die Arrow Function nimmt das von `print`.',
      scopes: [glob(true)],
    },
  ],
  note: 'Modell: vereinfacht. Klassisches Skript ohne Strict Mode. In einem Modul wäre `this` im ersten Callback `undefined`, und Zeile 5 würfe einen TypeError.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Das this einer Arrow Function bleibt, auch mit call                                       */
/* ------------------------------------------------------------------------------------------ */

const formatterCode = [
  'const cart = {',
  "  currency: 'EUR',",
  '  makeFormatter() {',
  '    return (cents) => `${cents / 100} ${this.currency}`;',
  '  },',
  '};',
  'const format = cart.makeFormatter();',
  "const other = { currency: 'USD' };",
  'console.log(format(4999));',
  'console.log(format.call(other, 4999));',
].join('\n');

const g2 = (format: string, other: string, active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'global',
  vars: [
    ['cart', '@cart'],
    ['format', format],
    ['other', other],
  ],
  active,
  marks,
});

const maker = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: 'makeFormatter',
  parent: 'global',
  vars: [['this', '@cart']],
  active,
  marks,
});

const fmt = (active?: boolean, marks?: StepScope['marks']): StepScope => ({
  name: '(cents) =>',
  parent: 'makeFormatter',
  vars: [['cents', '4999']],
  active,
  marks,
});

export const formatterThis: StepScript = {
  title: 'call ändert this nicht',
  code: formatterCode,
  steps: [
    {
      line: 1,
      text: 'Achte auf das `this` in der Arrow Function. Zuerst entsteht `cart`.',
      scopes: [g2('–', '–', true, ['new', 'tdz', 'tdz'])],
    },
    {
      line: 7,
      text: '`cart.makeFormatter()` ist ein Methodenaufruf. Sein Scope bekommt `this` = `cart`.',
      scopes: [g2('–', '–', false, [undefined, 'tdz', 'tdz']), maker(true, ['new'])],
    },
    {
      line: 4,
      text: 'Die Arrow Function entsteht. Sie merkt sich diesen Scope, auch das `this` darin.',
      scopes: [g2('–', '–', false, [undefined, 'tdz', 'tdz']), maker(true)],
    },
    {
      line: 7,
      text: '`makeFormatter` ist fertig. Ihr Scope bleibt, weil die Arrow Function ihn braucht.',
      scopes: [g2(fn, '–', true, [undefined, 'new', 'tdz']), maker()],
    },
    {
      line: 8,
      text: '`other` ist ein zweites Objekt mit einer anderen Währung.',
      scopes: [g2(fn, '@other', true, [undefined, undefined, 'new']), maker()],
    },
    {
      line: [9, 4],
      text: '`format(4999)` läuft. Ihr Scope hat `cents`, aber kein `this`.',
      scopes: [g2(fn, '@other'), maker(), fmt(true, ['new'])],
    },
    {
      line: 4,
      text: '`this` wird außen gesucht und in `makeFormatter` gefunden: `cart`.',
      scopes: [g2(fn, '@other'), maker(true), fmt()],
      log: ['49.99 EUR'],
    },
    {
      line: [10, 4],
      text: '`call(other, …)` will `this` auf `other` setzen. Die Arrow Function hat kein `this`: ignoriert.',
      scopes: [g2(fn, '@other'), maker(), fmt(true, ['new'])],
    },
    {
      line: 4,
      text: 'Die Suche läuft wie vorher bis `makeFormatter`. Wieder `cart`, wieder `EUR`.',
      scopes: [g2(fn, '@other'), maker(true), fmt()],
      log: ['49.99 EUR'],
    },
    {
      text: 'Fertig. Das `this` einer Arrow Function kommt aus ihrer Umgebung. `call` ändert daran nichts.',
      scopes: [g2(fn, '@other', true), maker()],
    },
  ],
  note: 'Modell: vereinfacht. Die Scopes entsprechen den Environment Records der Spezifikation; nur reguläre Aufrufe haben dort eine this-Bindung. Das Argument 4999 kommt bei call trotzdem an.',
};
