import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Fachlich: Der Executor läuft synchron in `new Promise` (MDN: Promise() constructor),
// `then` stellt Callbacks erst nach dem Erfüllen als Microtask ein (MDN: Promise.prototype.then),
// ein Promise wechselt seinen Zustand nur einmal (MDN: Promise).

const statesCode = `function loadProduct(id) {
  return new Promise((resolve, reject) => {
    console.log('Executor läuft');
    setTimeout(() => {
      if (id === 7) resolve({ id, name: 'Keyboard' });
      else reject(new Error('Nicht gefunden'));
    }, 50);
  });
}
const p = loadProduct(7);
console.log('p ist da');
p.then((product) => console.log(product.name));`;

const timerEmpty = { name: 'Timer (Host)', items: [] as string[] };
const timerRunning = { name: 'Timer (Host)', items: ['Timer 50 ms'] };
const microEmpty = { name: 'Microtask Queue', items: [] as string[] };

const pending = (mark?: 'new') => ({
  id: 'p',
  label: 'Promise',
  props: [
    ['state', "'pending'"],
    ['result', 'undefined'],
  ] as [string, string][],
  mark,
});

export const promiseStates: StepScript = {
  title: 'Ein Promise wird erfüllt',
  task: 'Achte auf state und result des Promise.',
  code: statesCode,
  note: 'Modell: state und result sind die internen Felder [[PromiseState]] und [[PromiseResult]]. Der Weg des Timer-Callbacks über die Task Queue ist weggelassen.',
  steps: [
    {
      text: 'Ein Promise hat einen Zustand und ein Ergebnis. Beide ändern sich **genau einmal**.',
      memory: { bindings: [] },
      queues: [timerEmpty, microEmpty],
    },
    {
      line: [10, 2],
      text: '`loadProduct(7)` ruft `new Promise` auf. Das neue Promise ist **pending**.',
      memory: { bindings: [], objects: [pending('new')] },
      queues: [timerEmpty, microEmpty],
    },
    {
      line: 3,
      text: 'Der **Executor** läuft sofort und synchron, noch innerhalb von `new Promise`.',
      memory: { bindings: [], objects: [pending()] },
      queues: [timerEmpty, microEmpty],
      log: ['Executor läuft'],
    },
    {
      line: 4,
      text: '`setTimeout` startet einen Timer im Host. Der Executor ist fertig.',
      memory: { bindings: [], objects: [pending()] },
      queues: [timerRunning, microEmpty],
    },
    {
      line: 10,
      text: '`loadProduct` gibt das Promise **sofort** zurück. `p` zeigt darauf, es ist noch pending.',
      memory: { bindings: [{ name: 'p', value: '@p', mark: 'new' }], objects: [pending()] },
      queues: [timerRunning, microEmpty],
    },
    {
      line: 11,
      text: 'Der Code läuft weiter. Niemand wartet auf das Promise.',
      memory: { bindings: [{ name: 'p', value: '@p' }], objects: [pending()] },
      queues: [timerRunning, microEmpty],
      log: ['p ist da'],
    },
    {
      line: 12,
      text: '`then` ruft den Callback nicht auf. Es merkt ihn im Promise vor.',
      memory: { bindings: [{ name: 'p', value: '@p' }], objects: [pending()] },
      queues: [timerRunning, microEmpty],
    },
    {
      text: 'Das Skript ist fertig. Der Thread ist frei, der Timer läuft im Host weiter.',
      memory: { bindings: [{ name: 'p', value: '@p' }], objects: [pending()] },
      queues: [timerRunning, microEmpty],
    },
    {
      line: 5,
      text: 'Nach 50 ms läuft der Timer-Callback. `resolve` setzt das Promise auf **fulfilled**.',
      memory: {
        bindings: [{ name: 'p', value: '@p' }],
        objects: [
          {
            id: 'p',
            label: 'Promise',
            props: [
              ['state', "'fulfilled'"],
              ['result', '@product'],
            ],
            mark: 'changed',
          },
          {
            id: 'product',
            label: 'Object',
            props: [
              ['id', '7'],
              ['name', "'Keyboard'"],
            ],
            mark: 'new',
          },
        ],
      },
      queues: [timerEmpty, { name: 'Microtask Queue', items: ['then-Callback'] }],
    },
    {
      line: 12,
      text: 'Der then-Callback läuft als **Microtask** und bekommt den Wert.',
      memory: {
        bindings: [{ name: 'p', value: '@p' }],
        objects: [
          {
            id: 'p',
            label: 'Promise',
            props: [
              ['state', "'fulfilled'"],
              ['result', '@product'],
            ],
          },
          {
            id: 'product',
            label: 'Object',
            props: [
              ['id', '7'],
              ['name', "'Keyboard'"],
            ],
          },
        ],
      },
      queues: [timerEmpty, microEmpty],
      log: ['Keyboard'],
    },
    {
      text: 'Fertig. `p` bleibt für immer fulfilled. Ein späteres `reject` würde nichts mehr ändern.',
      memory: {
        bindings: [{ name: 'p', value: '@p' }],
        objects: [
          {
            id: 'p',
            label: 'Promise',
            props: [
              ['state', "'fulfilled'"],
              ['result', '@product'],
            ],
          },
          {
            id: 'product',
            label: 'Object',
            props: [
              ['id', '7'],
              ['name', "'Keyboard'"],
            ],
          },
        ],
      },
      queues: [timerEmpty, microEmpty],
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Zweiter Stepper: Wie eine then-Kette Werte weiterreicht.
// Fachlich: then gibt immer ein neues Promise zurück. Gibt der Callback ein Promise zurück,
// folgt das neue Promise diesem (MDN: Promise.prototype.then, Return value).

const chainCode = `const loadUser = (id) => Promise.resolve({ id, name: 'Ada' });
const loadOrders = (userId) => Promise.resolve([101, 102]);

loadUser(1)
  .then((user) => {
    console.log(user.name);
    return loadOrders(user.id);
  })
  .then((orderIds) => orderIds.length)
  .then((count) => console.log(count, 'Bestellungen'));`;

type Row = [string, string, string];
const user: Row = ['loadUser(1)', 'fulfilled', '{…}'];
const p1Pending: Row = ['1. then', 'pending', '–'];
const p2Pending: Row = ['2. then', 'pending', '–'];
const p3Pending: Row = ['3. then', 'pending', '–'];
const p1Done: Row = ['1. then', 'fulfilled', '[101, 102]'];
const p2Done: Row = ['2. then', 'fulfilled', '2'];
const p3Done: Row = ['3. then', 'fulfilled', 'undefined'];

const chainTable = (rows: Row[], current?: number): StepTable => ({
  caption: 'Promises der Kette',
  columns: ['Promise', 'Zustand', 'Wert'],
  rows,
  current,
});

export const thenChain: StepScript = {
  title: 'Eine then-Kette',
  task: 'Achte darauf, woher jedes Promise seinen Wert bekommt.',
  code: chainCode,
  note: 'Vereinfacht: Folgt ein Promise einem zurückgegebenen Promise, braucht die Engine intern zwei zusätzliche Microtasks. Der Stepper zeigt sie als einen Schritt.',
  steps: [
    {
      line: 4,
      text: '`loadUser(1)` gibt ein Promise zurück, das schon erfüllt ist. Sein Wert ist das User-Objekt.',
      table: chainTable([user], 0),
    },
    {
      line: [5, 9, 10],
      text: 'Die drei `then` laufen sofort. Jedes gibt ein **neues** Promise zurück, alle pending.',
      table: chainTable([user, p1Pending, p2Pending, p3Pending]),
    },
    {
      line: 6,
      text: 'Das Skript ist fertig. Der erste Callback läuft als Microtask und bekommt `user`.',
      table: chainTable([user, p1Pending, p2Pending, p3Pending], 1),
      log: ['Ada'],
    },
    {
      line: 7,
      text: 'Der Callback gibt ein **Promise** zurück. Promise 1 folgt ihm und bleibt so lange pending.',
      table: chainTable([user, p1Pending, p2Pending, p3Pending], 1),
    },
    {
      line: 7,
      text: 'Das innere Promise ist erfüllt. Promise 1 übernimmt seinen **Wert**, nicht das Promise.',
      table: chainTable([user, p1Done, p2Pending, p3Pending], 1),
    },
    {
      line: 9,
      text: '`orderIds.length` ist ein normaler Wert. Promise 2 wird sofort mit `2` erfüllt.',
      table: chainTable([user, p1Done, p2Done, p3Pending], 2),
    },
    {
      line: 10,
      text: 'Der letzte Callback gibt aus und gibt nichts zurück. Promise 3 bekommt `undefined`.',
      table: chainTable([user, p1Done, p2Done, p3Done], 3),
      log: ['2 Bestellungen'],
    },
    {
      text: 'Wert zurückgeben: Der nächste Schritt bekommt ihn. Promise zurückgeben: Die Kette wartet darauf.',
      table: chainTable([user, p1Done, p2Done, p3Done]),
    },
  ],
};
