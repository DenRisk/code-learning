import type { StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/values-references.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* 1. Eine Zahl und ein Objekt als Argument                                                      */
/* ------------------------------------------------------------------------------------------ */

const argsCode = `function addOne(count, cart) {
  count = count + 1;
  cart.count = count;
}
let amount = 1;
const myCart = { count: 1 };
addOne(amount, myCart);
console.log(amount);
console.log(myCart.count);`;

export const zahlUndObjekt: StepScript = {
  title: 'Zahl und Objekt als Argument',
  task: 'Was bekommt die Funktion bei einer Zahl, was bei einem Objekt?',
  code: argsCode,
  steps: [
    {
      text: 'Achte auf die Variablen der Funktion: Was steht in `count`, was in `cart`?',
      memory: { bindings: [] },
    },
    {
      line: 5,
      text: '`amount` bekommt die Zahl `1`. Ein primitiver Wert steht direkt in der Variable.',
      memory: { bindings: [{ name: 'amount', value: '1', scope: 'global', mark: 'new' }] },
    },
    {
      line: 6,
      text: 'Das Objekt entsteht als #1. In `myCart` steht die Referenz darauf.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global', mark: 'new' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '1']], mark: 'new' }],
      },
    },
    {
      line: 7,
      text: 'Der Aufruf kopiert beide Werte in neue Variablen: die Zahl `1` und die Referenz auf #1.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global' },
          { name: 'count', value: '1', scope: 'addOne', mark: 'new' },
          { name: 'cart', value: '@#1', scope: 'addOne', mark: 'new' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '1']] }],
      },
    },
    {
      line: 2,
      text: '`count` bekommt `2`. Das ist die Kopie in der Funktion, `amount` bleibt `1`.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global' },
          { name: 'count', value: '2', scope: 'addOne', mark: 'changed' },
          { name: 'cart', value: '@#1', scope: 'addOne' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '1']] }],
      },
    },
    {
      line: 3,
      text: '`cart.count = …` ändert das Objekt #1. Auf genau dieses Objekt zeigt auch `myCart`.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global' },
          { name: 'count', value: '2', scope: 'addOne' },
          { name: 'cart', value: '@#1', scope: 'addOne' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']], mark: 'changed' }],
      },
    },
    {
      line: 4,
      text: 'Die Funktion endet. `count` und `cart` verschwinden, das Objekt #1 bleibt.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global' },
          { name: 'count', value: '2', scope: 'addOne', mark: 'gone' },
          { name: 'cart', value: '@#1', scope: 'addOne', mark: 'gone' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']] }],
      },
    },
    {
      line: 8,
      text: '`amount` ist unverändert `1`. Die Funktion hatte nur eine Kopie der Zahl.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']] }],
      },
      log: ['1'],
    },
    {
      line: 9,
      text: '`myCart.count` ist `2`. Kopiert wurde die Referenz, das Objekt gibt es nur einmal.',
      memory: {
        bindings: [
          { name: 'amount', value: '1', scope: 'global' },
          { name: 'myCart', value: '@#1', scope: 'global' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['count', '2']] }],
      },
      log: ['2'],
    },
  ],
  note: 'Modell: vereinfacht. Die Bindung addOne (die Funktion selbst) fehlt, und Variablen erscheinen erst in ihrer Zeile. Die Parameter gehören zum Aufruf von addOne. Wo die Engine Werte ablegt, ist ihre Sache.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Mutation und Neuzuweisung eines Parameters                                                */
/* ------------------------------------------------------------------------------------------ */

const sharingCode = `function checkout(order) {
  order.status = 'paid';
  order = { status: 'cancelled' };
  console.log(order.status);
}
const myOrder = { status: 'open' };
checkout(myOrder);
console.log(myOrder.status);`;

export const mutationUndNeuzuweisung: StepScript = {
  title: 'Mutation, dann Neuzuweisung',
  task: 'Welche der zwei Zeilen in checkout sieht der Aufrufer?',
  code: sharingCode,
  steps: [
    {
      text: 'Achte auf den Pfeil von `order`: Wann ändert sich das Objekt, wann der Pfeil?',
      memory: { bindings: [] },
    },
    {
      line: 6,
      text: 'Die Bestellung entsteht als #1. `myOrder` hält die Referenz darauf.',
      memory: {
        bindings: [{ name: 'myOrder', value: '@#1', scope: 'global', mark: 'new' }],
        objects: [{ id: '#1', label: 'Object', props: [['status', "'open'"]], mark: 'new' }],
      },
    },
    {
      line: 7,
      text: 'Der Parameter `order` bekommt eine Kopie der Referenz. Beide zeigen auf #1.',
      memory: {
        bindings: [
          { name: 'myOrder', value: '@#1', scope: 'global' },
          { name: 'order', value: '@#1', scope: 'checkout', mark: 'new' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['status', "'open'"]] }],
      },
    },
    {
      line: 2,
      text: '**Mutation:** Das Objekt #1 ändert sich. Der Aufrufer sieht das, denn `myOrder` zeigt auch auf #1.',
      memory: {
        bindings: [
          { name: 'myOrder', value: '@#1', scope: 'global' },
          { name: 'order', value: '@#1', scope: 'checkout' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['status', "'paid'"]], mark: 'changed' }],
      },
    },
    {
      line: 3,
      text: '**Neuzuweisung:** Ein neues Objekt #2 entsteht, nur der Pfeil von `order` zeigt jetzt dorthin.',
      memory: {
        bindings: [
          { name: 'myOrder', value: '@#1', scope: 'global' },
          { name: 'order', value: '@#2', scope: 'checkout', mark: 'changed' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['status', "'paid'"]] },
          { id: '#2', label: 'Object', props: [['status', "'cancelled'"]], mark: 'new' },
        ],
      },
    },
    {
      line: 4,
      text: 'In der Funktion zeigt `order` auf #2, also steht dort `cancelled`.',
      memory: {
        bindings: [
          { name: 'myOrder', value: '@#1', scope: 'global' },
          { name: 'order', value: '@#2', scope: 'checkout' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['status', "'paid'"]] },
          { id: '#2', label: 'Object', props: [['status', "'cancelled'"]] },
        ],
      },
      log: ['cancelled'],
    },
    {
      line: 5,
      text: 'Die Funktion endet, `order` verschwindet. Auf #2 zeigt nichts mehr.',
      memory: {
        bindings: [
          { name: 'myOrder', value: '@#1', scope: 'global' },
          { name: 'order', value: '@#2', scope: 'checkout', mark: 'gone' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['status', "'paid'"]] },
          { id: '#2', label: 'Object', props: [['status', "'cancelled'"]], unreachable: true },
        ],
      },
    },
    {
      line: 8,
      text: '`paid`: Die Mutation ist außen angekommen, die Neuzuweisung nicht. Das ist Call by Sharing.',
      memory: {
        bindings: [{ name: 'myOrder', value: '@#1', scope: 'global' }],
        objects: [
          { id: '#1', label: 'Object', props: [['status', "'paid'"]] },
          { id: '#2', label: 'Object', props: [['status', "'cancelled'"]], unreachable: true },
        ],
      },
      log: ['paid'],
    },
  ],
  note: 'Modell: vereinfacht. Die Bindung checkout fehlt. Ein nicht erreichbares Objekt darf die Garbage Collection irgendwann entfernen; wann, ist nicht festgelegt.',
};
