import type { StepScript } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/event-handling: removeEventListener vergleicht Referenzen.
// Geprüft mit scripts/check-js.mjs: EventTarget und Event gibt es in Node.js, der Code läuft echt.
// Die Listener-Liste von `cart` steht als Eigenschaft `add` am Objekt (vereinfachte Darstellung).

const code = `const cart = new EventTarget();
const onAdd = () => console.log('Hinzugefügt');
cart.addEventListener('add', onAdd);
cart.addEventListener('add', onAdd);
cart.removeEventListener('add', () => console.log('Hinzugefügt'));
cart.dispatchEvent(new Event('add'));
cart.removeEventListener('add', onAdd);
cart.dispatchEvent(new Event('add'));
console.log('Liste leer');`;

type Entry = [string, string];

const cartObj = (list: string, mark?: 'new' | 'changed') => ({
  id: 'cart',
  label: 'EventTarget',
  props: [['add', list]] as Entry[],
  ...(mark ? { mark } : {}),
});
const fnObj = (mark?: 'new') => ({
  id: 'onAdd',
  label: 'Function',
  props: [['name', "'onAdd'"]] as Entry[],
  ...(mark ? { mark } : {}),
});
const anonObj = (state: 'new' | 'gone') => ({
  id: 'neu',
  label: 'Function',
  props: [['name', "''"]] as Entry[],
  ...(state === 'new' ? { mark: 'new' as const } : { unreachable: true, mark: 'gone' as const }),
});
const both = [
  { name: 'cart', value: '@cart' },
  { name: 'onAdd', value: '@onAdd' },
];

export const listenerReferenz: StepScript = {
  title: 'Listener richtig abmelden',
  task: 'Achte auf die Liste `add` am Objekt `cart`.',
  code,
  steps: [
    {
      line: 1,
      text: '`cart` ist ein EventTarget. Es führt pro Event-Typ eine Liste von Listenern. Noch ist sie leer.',
      memory: { bindings: [{ name: 'cart', value: '@cart', mark: 'new' }], objects: [cartObj('[]', 'new')] },
    },
    {
      line: 2,
      text: '`onAdd` zeigt auf ein Funktionsobjekt. Diese Referenz ist der Schlüssel zum Abmelden.',
      memory: { bindings: [both[0], { ...both[1], mark: 'new' }], objects: [cartObj('[]'), fnObj('new')] },
    },
    {
      line: 3,
      text: '`addEventListener` legt die **Referenz** auf `onAdd` in die Liste. Aufgerufen wird noch nichts.',
      memory: { bindings: both, objects: [cartObj('@onAdd', 'changed'), fnObj()] },
    },
    {
      line: 4,
      text: 'Dieselbe Referenz steht schon in der Liste. Sie wird nicht ein zweites Mal eingetragen.',
      memory: { bindings: both, objects: [cartObj('@onAdd'), fnObj()] },
    },
    {
      line: 5,
      text: 'Die Arrow Function erzeugt ein **neues** Funktionsobjekt. Gleicher Code, andere Referenz.',
      memory: { bindings: both, objects: [cartObj('@onAdd'), fnObj(), anonObj('new')] },
    },
    {
      line: 5,
      text: 'Die neue Funktion steht nicht in der Liste. `removeEventListener` findet nichts und tut nichts.',
      memory: { bindings: both, objects: [cartObj('@onAdd'), fnObj(), anonObj('gone')] },
    },
    {
      line: [6, 2],
      text: '`dispatchEvent` ruft jeden Listener der Liste auf. Es ist einer, also eine Ausgabe.',
      memory: { bindings: both, objects: [cartObj('@onAdd'), fnObj()] },
      log: ['Hinzugefügt'],
    },
    {
      line: 7,
      text: 'Jetzt mit `onAdd`: dieselbe Referenz wie in der Liste. Der Eintrag wird entfernt.',
      memory: { bindings: both, objects: [cartObj('[]', 'changed'), fnObj()] },
    },
    {
      line: 8,
      text: 'Die Liste ist leer. `dispatchEvent` ruft niemanden auf, keine Ausgabe.',
      memory: { bindings: both, objects: [cartObj('[]'), fnObj()] },
    },
    {
      line: 9,
      text: 'Abmelden vergleicht Referenzen wie `===`. Halte die Funktion deshalb in einer Variable.',
      memory: { bindings: both, objects: [cartObj('[]'), fnObj()] },
      log: ['Liste leer'],
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. Die Liste ist intern und nicht als Eigenschaft sichtbar. Zu jedem Eintrag gehören auch Typ, capture und weitere Optionen.',
};
