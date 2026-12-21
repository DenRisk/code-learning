import type { StepBinding, StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

const fn = 'ƒ';

/* ------------------------------------------------------------------------------------------ */
/* Observer von innen: Das Subject hält eine Liste und ruft jede Funktion auf                   */
/* ------------------------------------------------------------------------------------------ */

const code = `function createSubject() {
  const observers = [];
  return {
    subscribe(fn) { observers.push(fn); },
    notify(data) {
      for (const fn of observers) fn(data);
    },
  };
}
const cart = createSubject();
cart.subscribe((n) => console.log('Badge:', n));
cart.subscribe((n) => console.log('Tracking:', n));
cart.notify(2);`;

const bindings = (observersMark?: StepBinding['mark'], cartMark?: StepBinding['mark']): StepBinding[] => [
  { name: 'cart', value: '{…}', scope: 'global', mark: cartMark },
  { name: 'observers', value: '@list', scope: 'createSubject', mark: observersMark },
];

export const observerNotify: StepScript = {
  title: 'Ein Observer von innen',
  task: 'Achte auf die Liste observers: Nur das Subject kennt sie.',
  code,
  steps: [
    {
      text: 'Noch ist nichts passiert. Gleich baut `createSubject` ein Subject: ein Objekt, das andere benachrichtigt.',
      memory: { bindings: [{ name: 'cart', value: '–', scope: 'global', mark: 'tdz' }] },
    },
    {
      line: [9, 2],
      text: '`createSubject()` legt eine leere Liste `observers` an. Sie ist privat, nur die Methoden sehen sie.',
      memory: {
        bindings: [
          { name: 'cart', value: '–', scope: 'global', mark: 'tdz' },
          { name: 'observers', value: '@list', scope: 'createSubject', mark: 'new' },
        ],
        objects: [{ id: 'list', label: 'Array', props: [], mark: 'new' }],
      },
    },
    {
      line: [3, 9],
      text: '`cart` bekommt ein Objekt mit `subscribe` und `notify`. `observers` steht nicht darin.',
      memory: { bindings: bindings(undefined, 'new'), objects: [{ id: 'list', label: 'Array', props: [] }] },
    },
    {
      line: [10, 4],
      text: '`subscribe` legt die Badge-Funktion in die Liste. Aufgerufen wird sie noch nicht.',
      memory: { bindings: bindings(), objects: [{ id: 'list', label: 'Array', props: [['0', fn]], mark: 'changed' }] },
    },
    {
      line: [11, 4],
      text: 'Die Tracking-Funktion kommt dazu. Das Subject kennt jetzt zwei Observer.',
      memory: { bindings: bindings(), objects: [{ id: 'list', label: 'Array', props: [['0', fn], ['1', fn]], mark: 'changed' }] },
    },
    {
      line: [12, 6, 10],
      text: '`notify(2)` ruft die erste Funktion der Liste mit `2` auf.',
      memory: { bindings: bindings(), objects: [{ id: 'list', label: 'Array', props: [['0', fn], ['1', fn]] }] },
      log: ['Badge: 2'],
    },
    {
      line: [6, 11],
      text: 'Dann die zweite, synchron und in der Reihenfolge der Anmeldung.',
      memory: { bindings: bindings(), objects: [{ id: 'list', label: 'Array', props: [['0', fn], ['1', fn]] }] },
      log: ['Tracking: 2'],
    },
    {
      text: 'Das Subject hält Referenzen auf seine Observer und ruft sie direkt auf. Die Observer kennen nur `cart`.',
      memory: { bindings: bindings(), objects: [{ id: 'list', label: 'Array', props: [['0', fn], ['1', fn]] }] },
    },
  ],
};
