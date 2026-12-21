import type { StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/garbage-collection.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Wann die Garbage Collection wirklich läuft, zeigt kein Schritt: Das entscheidet die Engine.

/* ------------------------------------------------------------------------------------------ */
/* 1. Erreichbarkeit: Ein Objekt bleibt, solange ein Weg dorthin führt                          */
/* ------------------------------------------------------------------------------------------ */

const reachCode = `let user = { name: 'Ada' };
let admin = user;
user = null;
console.log(admin.name);

admin = null;
console.log(admin);`;

export const erreichbarkeit: StepScript = {
  title: 'Wann wird ein Objekt Müll?',
  task: 'Zähle die Pfeile auf das Objekt. Wann ist es keiner mehr?',
  code: reachCode,
  steps: [
    {
      text: 'Achte rechts auf die Pfeile. Ein Objekt bleibt, solange **irgendein** Weg zu ihm führt.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: 'Das Objekt #1 entsteht. In `user` steht eine Referenz darauf, ein Pfeil.',
      memory: {
        bindings: [{ name: 'user', value: '@#1', mark: 'new' }],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]], mark: 'new' }],
      },
    },
    {
      line: 2,
      text: '`admin = user` kopiert die Referenz. Zwei Pfeile, aber nur ein Objekt.',
      memory: {
        bindings: [
          { name: 'user', value: '@#1' },
          { name: 'admin', value: '@#1', mark: 'new' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]] }],
      },
    },
    {
      line: 3,
      text: '`user` zeigt nicht mehr auf #1. Das Objekt bleibt trotzdem: `admin` führt noch hin.',
      memory: {
        bindings: [
          { name: 'user', value: 'null', mark: 'changed' },
          { name: 'admin', value: '@#1' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]] }],
      },
    },
    {
      line: 4,
      text: 'Über `admin` lesen wir `name`. Die Konsole zeigt `Ada`.',
      memory: {
        bindings: [
          { name: 'user', value: 'null' },
          { name: 'admin', value: '@#1' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]] }],
      },
      log: ['Ada'],
    },
    {
      line: 6,
      text: 'Jetzt zeigt kein Pfeil mehr auf #1. Das Objekt ist **nicht erreichbar**, niemand kann es je wieder lesen.',
      memory: {
        bindings: [
          { name: 'user', value: 'null' },
          { name: 'admin', value: 'null', mark: 'changed' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]], unreachable: true }],
      },
    },
    {
      line: 7,
      text: '`admin` ist `null`. #1 liegt noch im Speicher, aber kein Code kommt mehr an es heran.',
      memory: {
        bindings: [
          { name: 'user', value: 'null' },
          { name: 'admin', value: 'null' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]], unreachable: true }],
      },
      log: ['null'],
    },
    {
      text: 'Irgendwann später gibt die Garbage Collection #1 frei. Wann, entscheidet die Engine.',
      memory: {
        bindings: [
          { name: 'user', value: 'null' },
          { name: 'admin', value: 'null' },
        ],
        objects: [{ id: '#1', label: 'Object', props: [['name', "'Ada'"]], unreachable: true, mark: 'gone' }],
      },
    },
  ],
  note: 'Modell: vereinfacht. Wann die Garbage Collection läuft und ob sie #1 gleich beim nächsten Lauf freigibt, entscheidet die Engine; der letzte Schritt zeigt nur, dass sie es darf.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Lebensdauer: lokale Variablen enden mit dem Aufruf, Objekte nicht unbedingt               */
/* ------------------------------------------------------------------------------------------ */

const lifetimeCode = `function createOrder() {
  const draft = { status: 'draft' };
  const order = { id: 101 };
  return order;
}

const order = createOrder();
console.log(order.id);
console.log(draft);`;

const draftObj = { id: '#1', props: [['status', "'draft'"]] as [string, string][] };
const orderObj = { id: '#2', props: [['id', '101']] as [string, string][] };

export const lebensdauerAufruf: StepScript = {
  title: 'Lebensdauer eines Aufrufs',
  task: 'Was bleibt nach dem return: die Variablen oder die Objekte?',
  code: lifetimeCode,
  steps: [
    {
      text: 'Achte auf die Marke `createOrder` an den Variablen. Was wird nach `return` aus ihnen?',
      memory: { bindings: [] },
    },
    {
      line: [7, 2],
      text: '`createOrder()` läuft. Der Entwurf #1 entsteht, das lokale `draft` zeigt darauf.',
      memory: {
        bindings: [{ name: 'draft', value: '@#1', scope: 'createOrder', mark: 'new' }],
        objects: [{ ...draftObj, mark: 'new' }],
      },
    },
    {
      line: 3,
      text: 'Die Bestellung #2 entsteht. Das lokale `order` zeigt darauf.',
      memory: {
        bindings: [
          { name: 'draft', value: '@#1', scope: 'createOrder' },
          { name: 'order', value: '@#2', scope: 'createOrder', mark: 'new' },
        ],
        objects: [draftObj, { ...orderObj, mark: 'new' }],
      },
    },
    {
      line: 4,
      text: '`return order` gibt die **Referenz** auf #2 zurück, nicht die Variable.',
      memory: {
        bindings: [
          { name: 'draft', value: '@#1', scope: 'createOrder' },
          { name: 'order', value: '@#2', scope: 'createOrder' },
        ],
        objects: [draftObj, orderObj],
      },
    },
    {
      line: 7,
      text: 'Der Aufruf endet, seine Variablen auch. Das globale `order` übernimmt die Referenz.',
      memory: {
        bindings: [
          { name: 'draft', value: '@#1', scope: 'createOrder', mark: 'gone' },
          { name: 'order', value: '@#2', scope: 'createOrder', mark: 'gone' },
          { name: 'order', value: '@#2', scope: 'global', mark: 'new' },
        ],
        objects: [{ ...draftObj, unreachable: true }, orderObj],
      },
    },
    {
      line: 8,
      text: '#2 bleibt über `order` erreichbar, #1 nicht. Ausgabe `101`.',
      memory: {
        bindings: [{ name: 'order', value: '@#2', scope: 'global' }],
        objects: [{ ...draftObj, unreachable: true }, orderObj],
      },
      log: ['101'],
    },
    {
      line: 9,
      text: '`draft` gab es nur im Aufruf. Hier draußen kennt JavaScript den Namen nicht.',
      memory: {
        bindings: [{ name: 'order', value: '@#2', scope: 'global' }],
        objects: [{ ...draftObj, unreachable: true }, orderObj],
      },
      log: ['Uncaught ReferenceError: draft is not defined'],
    },
    {
      text: 'Merke: Variablen enden mit dem Aufruf, Objekte erst, wenn kein Weg mehr hinführt.',
      memory: {
        bindings: [{ name: 'order', value: '@#2', scope: 'global' }],
        objects: [{ ...draftObj, unreachable: true, mark: 'gone' }, orderObj],
      },
    },
  ],
  note: 'Modell: vereinfacht. Die Variablen eines Aufrufs gehören zu seinem Environment Record; ob eine Engine sie auf einem Stack ablegt, ist ihre Sache. Wann #1 wirklich freigegeben wird, entscheidet die Engine.',
};
