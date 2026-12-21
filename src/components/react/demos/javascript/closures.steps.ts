import type { StepScope, StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

const fn = 'ƒ';

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Zähler: count überlebt den Aufruf                                                     */
/* ------------------------------------------------------------------------------------------ */

const code = `function createCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}

const counter = createCounter();
console.log(counter());
console.log(counter());`;

export const counterClosure: StepScript = {
  title: 'Der Zähler im Detail',
  task: 'Achte darauf, wann der Scope mit count entsteht und wann er geht.',
  code,
  steps: [
    {
      text: 'Vor dem Start kennt JavaScript schon `createCounter`. `counter` existiert, ist aber noch nicht initialisiert.',
      stack: [{ name: 'global' }],
      scopes: [{ name: 'global', vars: [['createCounter', fn], ['counter', '–']], marks: [undefined, 'tdz'] }],
    },
    {
      line: 9,
      text: 'Zeile 9 ruft `createCounter()` auf. Der Aufruf kommt auf den Call Stack und bekommt einen eigenen Scope.',
      stack: [{ name: 'global' }, { name: 'createCounter()' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', '–']], marks: [undefined, 'tdz'] },
        { name: 'createCounter', parent: 'global', vars: [['count', '–']], marks: ['tdz'], active: true },
      ],
    },
    {
      line: 2,
      text: '`count` bekommt den Wert `0`. Die Variable gehört zu genau diesem Aufruf.',
      stack: [{ name: 'global' }, { name: 'createCounter()' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', '–']], marks: [undefined, 'tdz'] },
        { name: 'createCounter', parent: 'global', vars: [['count', '0']], marks: ['new'], active: true },
      ],
    },
    {
      line: [3, 4, 5, 6],
      text: 'Eine neue Funktion entsteht. Sie merkt sich den Scope, in dem sie entsteht, und wird zurückgegeben.',
      stack: [{ name: 'global' }, { name: 'createCounter()' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', '–']], marks: [undefined, 'tdz'] },
        { name: 'createCounter', parent: 'global', vars: [['count', '0']], active: true },
      ],
    },
    {
      line: 9,
      text: '`createCounter()` ist fertig und verlässt den Stack. Sein Scope bleibt: Die neue Funktion braucht ihn noch.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', fn]], marks: [undefined, 'new'] },
        { name: 'createCounter', parent: 'global', vars: [['count', '0']] },
      ],
    },
    {
      line: [10, 4],
      text: '`counter()` läuft. Ein eigenes `count` hat sie nicht, sie findet es im gemerkten Scope. Es wird `1`.',
      stack: [{ name: 'global' }, { name: 'counter()' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', fn]] },
        { name: 'createCounter', parent: 'global', vars: [['count', '1']], marks: ['changed'], active: true },
      ],
    },
    {
      line: [5, 10],
      text: 'Die Funktion gibt `1` zurück, `console.log` gibt die Zahl aus.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', fn]] },
        { name: 'createCounter', parent: 'global', vars: [['count', '1']] },
      ],
      log: ['1'],
    },
    {
      line: [11, 4],
      text: 'Zweiter Aufruf, **derselbe** Scope: `count` steht noch auf `1` und wird zu `2`.',
      stack: [{ name: 'global' }, { name: 'counter()' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', fn]] },
        { name: 'createCounter', parent: 'global', vars: [['count', '2']], marks: ['changed'], active: true },
      ],
    },
    {
      line: [5, 11],
      text: 'Ausgabe `2`. Der Wert überlebt zwischen den Aufrufen. Funktion plus gemerkter Scope: eine **Closure**.',
      stack: [{ name: 'global' }],
      scopes: [
        { name: 'global', vars: [['createCounter', fn], ['counter', fn]] },
        { name: 'createCounter', parent: 'global', vars: [['count', '2']] },
      ],
      log: ['2'],
    },
  ],
  note: 'Modell: vereinfacht. Die Scopes entsprechen den Environment Records der Spezifikation; wie eine Engine sie im Speicher ablegt, ist ihre Sache.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Zwei Zähler: zwei Aufrufe, zwei unabhängige Scopes                                        */
/* ------------------------------------------------------------------------------------------ */

const twoCode = `function createCounter() {
  let count = 0;
  return function () {
    count++;
    return count;
  };
}
const cart = createCounter();
const wishlist = createCounter();
console.log(cart());
console.log(cart());
console.log(wishlist());`;

const globalVars = (cart: string, wishlist: string, marks?: StepScope['marks']): StepScope => ({
  name: 'global',
  vars: [
    ['createCounter', fn],
    ['cart', cart],
    ['wishlist', wishlist],
  ],
  marks,
});

const counterScope = (nr: 1 | 2, count: string, mark?: 'new' | 'changed'): StepScope => ({
  name: `createCounter #${nr}`,
  parent: 'global',
  vars: [['count', count]],
  marks: mark ? [mark] : undefined,
  active: mark !== undefined,
});

export const twoCounters: StepScript = {
  title: 'Zwei Zähler, zwei Scopes',
  task: 'Achte darauf, welches count sich bei jedem Aufruf ändert.',
  code: twoCode,
  steps: [
    {
      text: 'Zwei Variablen sollen je einen eigenen Zähler bekommen. Noch gibt es keinen Scope mit `count`.',
      scopes: [globalVars('–', '–', [undefined, 'tdz', 'tdz'])],
    },
    {
      line: 8,
      text: 'Erster Aufruf: ein neuer Scope mit `count = 0`. Die zurückgegebene Funktion landet in `cart`.',
      scopes: [globalVars(fn, '–', [undefined, 'new', 'tdz']), counterScope(1, '0', 'new')],
    },
    {
      line: 9,
      text: 'Zweiter Aufruf: noch ein **neuer** Scope mit eigenem `count = 0`. Diese Funktion landet in `wishlist`.',
      scopes: [globalVars(fn, fn, [undefined, undefined, 'new']), counterScope(1, '0'), counterScope(2, '0', 'new')],
    },
    {
      line: [10, 4],
      text: '`cart()` sucht `count` in ihrem gemerkten Scope #1. Nur dort wird gezählt: `1`.',
      scopes: [globalVars(fn, fn), counterScope(1, '1', 'changed'), counterScope(2, '0')],
      log: ['1'],
    },
    {
      line: [11, 4],
      text: 'Wieder `cart()`, wieder Scope #1: `2`. Scope #2 bleibt unberührt.',
      scopes: [globalVars(fn, fn), counterScope(1, '2', 'changed'), counterScope(2, '0')],
      log: ['2'],
    },
    {
      line: [12, 4],
      text: '`wishlist()` hat Scope #2 gemerkt. Dort stand `count` noch auf `0`, jetzt `1`.',
      scopes: [globalVars(fn, fn), counterScope(1, '2'), counterScope(2, '1', 'changed')],
      log: ['1'],
    },
    {
      text: 'Gleicher Code, zwei Aufrufe, zwei Closures. Jede sieht nur ihr eigenes `count`.',
      scopes: [globalVars(fn, fn), counterScope(1, '2'), counterScope(2, '1')],
    },
  ],
  note: 'Modell: vereinfacht. Call Stack weggelassen; jeder Aufruf erzeugt einen eigenen Environment Record. Die Nummern #1 und #2 gibt es nur in dieser Anzeige.',
};
