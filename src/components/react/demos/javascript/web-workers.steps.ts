import type { StepScript } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/web-workers.
// Der Code läuft nur im Browser (zwei Dateien, new Worker): run 'none'. Die Ausgabe 'open paid'
// ist im Scratchpad mit node:worker_threads (gleicher Ablauf, Structured Clone) nachgeprüft.
// Höhe: höchstens vier Bindungen und drei Objekte mit je zwei Eigenschaften, Texte ≤ 110 Zeichen.

const code = `// main.js
const worker = new Worker('worker.js');
const order = { id: 101, status: 'open' };
worker.onmessage = (event) => {
  console.log(order.status, event.data.status);
};
worker.postMessage(order);
// worker.js
self.onmessage = (event) => {
  event.data.status = 'paid';
  self.postMessage(event.data);
};`;

type Entry = [string, string];
const props = (status: string): Entry[] => [
  ['id', '101'],
  ['status', `'${status}'`],
];

const WORKER = { name: 'worker', value: 'Worker', scope: 'Main' };
const ORDER = { name: 'order', value: '@order', scope: 'Main' };
const DATA_W = { name: 'event.data', value: '@copy', scope: 'Worker' };

const orderObj = { id: 'order', label: 'Object (Main)', props: props('open') };

export const nachrichtKopie: StepScript = {
  title: 'postMessage kopiert die Daten',
  task: 'Achte darauf, welches Objekt der Worker verändert.',
  code,
  run: 'none',
  steps: [
    {
      text: 'Zwei Threads mit getrenntem Speicher: Main Thread und Worker teilen sich keine Variablen.',
      memory: { bindings: [] },
    },
    {
      line: 2,
      text: 'Der Browser startet den Worker. Sein Skript läuft später, auf einem eigenen Thread.',
      memory: { bindings: [{ ...WORKER, mark: 'new' }] },
    },
    {
      line: 3,
      text: 'Die Bestellung entsteht im Speicher des Main Threads.',
      memory: {
        bindings: [WORKER, { ...ORDER, mark: 'new' }],
        objects: [{ ...orderObj, mark: 'new' }],
      },
    },
    {
      line: [4, 5, 6],
      text: 'Nur angemeldet: Diese Funktion läuft erst, wenn eine Antwort kommt.',
      memory: { bindings: [WORKER, ORDER], objects: [orderObj] },
    },
    {
      line: 7,
      text: '`postMessage` kopiert `order` mit Structured Clone. Die Kopie gehört dem Worker.',
      memory: {
        bindings: [WORKER, ORDER],
        objects: [orderObj, { id: 'copy', label: 'Object (Worker)', props: props('open'), mark: 'new' }],
      },
    },
    {
      line: 9,
      text: 'Der Main Thread ist fertig. Im Worker läuft jetzt das Skript und meldet `onmessage` an.',
      memory: {
        bindings: [WORKER, ORDER],
        objects: [orderObj, { id: 'copy', label: 'Object (Worker)', props: props('open') }],
      },
    },
    {
      line: 10,
      text: 'Die Nachricht kommt an. `event.data` ist die Kopie, nur sie bekommt `paid`.',
      memory: {
        bindings: [WORKER, ORDER, { ...DATA_W, mark: 'new' }],
        objects: [orderObj, { id: 'copy', label: 'Object (Worker)', props: props('paid'), mark: 'changed' }],
      },
    },
    {
      line: 11,
      text: 'Die Antwort wird wieder kopiert und geht als neue Nachricht zurück an den Main Thread.',
      memory: {
        bindings: [WORKER, ORDER, DATA_W],
        objects: [
          orderObj,
          { id: 'copy', label: 'Object (Worker)', props: props('paid') },
          { id: 'answer', label: 'Object (Main)', props: props('paid'), mark: 'new' },
        ],
      },
    },
    {
      line: 5,
      text: 'Im Main Thread läuft `onmessage`. `order` ist unverändert, die Antwort sagt `paid`.',
      memory: {
        bindings: [WORKER, ORDER, DATA_W, { name: 'event.data', value: '@answer', scope: 'Main', mark: 'new' }],
        objects: [
          orderObj,
          { id: 'copy', label: 'Object (Worker)', props: props('paid') },
          { id: 'answer', label: 'Object (Main)', props: props('paid') },
        ],
      },
      log: ['open paid'],
    },
    {
      text: 'Drei Objekte statt einem: Jede Nachricht ist eine Kopie. Kein Thread sieht die Objekte des anderen.',
      memory: {
        bindings: [WORKER, ORDER, DATA_W, { name: 'event.data', value: '@answer', scope: 'Main' }],
        objects: [
          orderObj,
          { id: 'copy', label: 'Object (Worker)', props: props('paid') },
          { id: 'answer', label: 'Object (Main)', props: props('paid') },
        ],
      },
    },
  ],
  note: 'Modell: Läuft nur im Browser. Kopieren und Auspacken einer Nachricht sind hier ein Schritt. Die Ausgabe ist in Node.js mit worker_threads nachgeprüft.',
};
