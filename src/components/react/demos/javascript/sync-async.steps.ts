import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Die Reihenfolge ist garantiert: Synchroner Code läuft zu Ende, bevor ein Timer-Callback darf
// (Run-to-completion), und der 0-ms-Timer läuft vor dem 100-ms-Timer ab (MDN: setTimeout).

const code = `console.log('Warenkorb öffnen');
setTimeout(() => console.log('Empfehlungen'), 100);
setTimeout(() => console.log('Preise'), 0);
console.log('Seite anzeigen');`;

const apisEmpty = { name: 'Web APIs (Host)', items: [] as string[] };
const apis100 = { name: 'Web APIs (Host)', items: ['Timer 100 ms'] };
const apisBoth = { name: 'Web APIs (Host)', items: ['Timer 100 ms', 'Timer 0 ms'] };
const queueEmpty = { name: 'Task Queue', items: [] as string[] };

export const timerOrder: StepScript = {
  title: 'Zwei Timer, ein Call Stack',
  task: 'Achte darauf, wo die Callbacks warten.',
  code,
  steps: [
    {
      text: 'Drei Bereiche: der **Call Stack** der Engine, die Timer des Hosts und die **Task Queue**.',
      stack: [{ name: 'global' }],
      queues: [apisEmpty, queueEmpty],
    },
    {
      line: 1,
      text: 'Synchron: Die Ausgabe passiert sofort, dann geht es mit der nächsten Zeile weiter.',
      stack: [{ name: 'global' }],
      queues: [apisEmpty, queueEmpty],
      log: ['Warenkorb öffnen'],
    },
    {
      line: 2,
      text: '`setTimeout` gibt den Callback an den Host und kehrt sofort zurück. Der Timer läuft dort.',
      stack: [{ name: 'global' }],
      queues: [apis100, queueEmpty],
    },
    {
      line: 3,
      text: 'Ein zweiter Timer, diesmal 0 ms. Auch er läuft im Host, nicht auf dem Stack.',
      stack: [{ name: 'global' }],
      queues: [apisBoth, queueEmpty],
    },
    {
      line: 4,
      text: 'Die letzte Zeile. Das Skript läuft zu Ende, egal ob ein Timer schon abgelaufen ist.',
      stack: [{ name: 'global' }],
      queues: [apisBoth, queueEmpty],
      log: ['Seite anzeigen'],
    },
    {
      text: 'Der 0-ms-Timer ist abgelaufen. Der Host stellt seinen Callback in die Task Queue.',
      stack: [],
      queues: [apis100, { name: 'Task Queue', items: ['Callback „Preise“'] }],
    },
    {
      line: 3,
      text: 'Der Stack ist leer. Die Event Loop holt den Callback auf den Stack, er gibt `Preise` aus.',
      stack: [{ name: 'Callback „Preise“' }],
      queues: [apis100, queueEmpty],
      log: ['Preise'],
    },
    {
      text: 'Nichts zu tun. Der Thread ist frei, etwa für Klicks. Der 100-ms-Timer läuft im Host weiter.',
      stack: [],
      queues: [apis100, queueEmpty],
    },
    {
      text: 'Nach 100 ms landet auch der zweite Callback in der Task Queue.',
      stack: [],
      queues: [apisEmpty, { name: 'Task Queue', items: ['Callback „Empfehlungen“'] }],
    },
    {
      line: 2,
      text: 'Der Stack ist leer, also ist er sofort dran.',
      stack: [{ name: 'Callback „Empfehlungen“' }],
      queues: [apisEmpty, queueEmpty],
      log: ['Empfehlungen'],
    },
    {
      text: 'Erst der ganze synchrone Code, dann die Callbacks in der Reihenfolge, in der ihre Timer ablaufen.',
      stack: [],
      queues: [apisEmpty, queueEmpty],
    },
  ],
  note: 'Modell: vereinfacht. „Web APIs“ steht für die Timer des Browsers oder von Node.js. Die Event Loop hat mehr Details (Microtasks, Rendering), siehe Lektion Event Loop.',
};
