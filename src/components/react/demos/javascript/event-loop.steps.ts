import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe
// (Start, Promise, Microtask, Timeout). Ablauf nach dem HTML-Standard (Event Loop Processing
// Model): ein Task, danach wird die Microtask Queue komplett geleert, erst dann kommt der nächste Task.

const code = `console.log('Start');
setTimeout(() => console.log('Timeout'), 0);
Promise.resolve().then(() => console.log('Promise'));
queueMicrotask(() => console.log('Microtask'));`;

const task = (...items: string[]) => ({ name: 'Task Queue', items });
const micro = (...items: string[]) => ({ name: 'Microtask Queue', items });

export const orderPuzzle: StepScript = {
  title: 'Klassiker: Wer kommt zuerst?',
  task: 'Achte darauf, wann die Microtask Queue geleert wird.',
  code,
  steps: [
    {
      text: 'Das Skript selbst ist der erste **Task**. Es liegt als `global` auf dem Call Stack. Beide Queues sind leer.',
      stack: [{ name: 'global' }],
      queues: [task(), micro()],
    },
    {
      line: 1,
      text: 'Synchroner Code läuft sofort.',
      stack: [{ name: 'global' }],
      queues: [task(), micro()],
      log: ['Start'],
    },
    {
      line: 2,
      text: '`setTimeout` übergibt den Callback dem Timer des Hosts. Nach 0 ms landet er als neuer Task in der Task Queue.',
      stack: [{ name: 'global' }],
      queues: [task('Timeout-Callback'), micro()],
    },
    {
      line: 3,
      text: 'Das Promise ist schon erfüllt. Der `then`-Callback kommt deshalb sofort in die **Microtask Queue**.',
      stack: [{ name: 'global' }],
      queues: [task('Timeout-Callback'), micro('then-Callback')],
    },
    {
      line: 4,
      text: '`queueMicrotask` stellt seinen Callback in dieselbe Microtask Queue, hinter den `then`-Callback.',
      stack: [{ name: 'global' }],
      queues: [task('Timeout-Callback'), micro('then-Callback', 'queueMicrotask-Callback')],
    },
    {
      text: 'Das Skript ist fertig, kein Callback lief bisher. Jetzt leert die Event Loop die **ganze** Microtask Queue.',
      stack: [],
      queues: [task('Timeout-Callback'), micro('then-Callback', 'queueMicrotask-Callback')],
    },
    {
      line: 3,
      text: 'Der älteste Microtask zuerst: der `then`-Callback.',
      stack: [{ name: 'then-Callback' }],
      queues: [task('Timeout-Callback'), micro('queueMicrotask-Callback')],
      log: ['Promise'],
    },
    {
      line: 4,
      text: 'Dann der nächste Microtask. Danach ist die Microtask Queue leer.',
      stack: [{ name: 'queueMicrotask-Callback' }],
      queues: [task('Timeout-Callback'), micro()],
      log: ['Microtask'],
    },
    {
      line: 2,
      text: 'Im Browser könnte jetzt gerendert werden. Danach holt die Event Loop den nächsten Task: den Timeout.',
      stack: [{ name: 'Timeout-Callback' }],
      queues: [task(), micro()],
      log: ['Timeout'],
    },
    {
      text: 'Ergebnis: erst synchron, dann alle Microtasks, dann der nächste Task. Das `0` ändert daran nichts.',
      stack: [],
      queues: [task(), micro()],
    },
  ],
  note: 'Modell: vereinfacht. Der Timer läuft im Host, der Callback steht hier gleich in der Task Queue. Browser haben mehrere Task Queues und entscheiden selbst, wann sie rendern.',
};
