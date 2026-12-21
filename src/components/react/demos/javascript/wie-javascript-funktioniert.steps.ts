import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Die Reihenfolge Start, Ende, Timer ist garantiert: Der Timer-Callback kann erst laufen,
// wenn der Call Stack leer ist (Run-to-completion, MDN „JavaScript execution model“).

const code = `function busyWait(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {}
}

console.log('Start');
setTimeout(() => console.log('Timer'), 0);
busyWait(200);
console.log('Ende');`;

const timerEmpty = { name: 'Timer (Host)', items: [] as string[] };
const queueEmpty = { name: 'Task Queue', items: [] as string[] };
const timerRunning = { name: 'Timer (Host)', items: ['Callback, 0 ms'] };
const queueWaiting = { name: 'Task Queue', items: ['Callback wartet'] };

export const blockingTimer: StepScript = {
  title: 'Ein Call Stack: Der Timer muss warten',
  task: 'Achte darauf, wann der Timer-Callback auf den Call Stack darf.',
  code,
  steps: [
    {
      text: 'Achte auf den **Call Stack** und die Warteschlangen. Das Skript startet im globalen Kontext.',
      stack: [{ name: 'global' }],
      queues: [timerEmpty, queueEmpty],
    },
    {
      line: 6,
      text: 'Die erste Ausgabe. Alles läuft der Reihe nach auf einem einzigen Stack.',
      stack: [{ name: 'global' }],
      queues: [timerEmpty, queueEmpty],
      log: ['Start'],
    },
    {
      line: 7,
      text: '`setTimeout` gibt den Callback an den Host und kehrt sofort zurück. Der Timer läuft außerhalb der Engine.',
      stack: [{ name: 'global' }],
      queues: [timerRunning, queueEmpty],
    },
    {
      line: 8,
      text: '`busyWait(200)` kommt auf den Stack. Die Funktion rechnet nichts, sie hält den Thread nur 200 ms beschäftigt.',
      stack: [{ name: 'global' }, { name: 'busyWait(200)' }],
      queues: [timerRunning, queueEmpty],
    },
    {
      line: [2, 3],
      text: 'Der Timer ist längst abgelaufen. Der Host stellt den Callback in die Task Queue. Dort wartet er.',
      stack: [{ name: 'global' }, { name: 'busyWait(200)', vars: [['ms', '200']] }],
      queues: [timerEmpty, queueWaiting],
    },
    {
      line: 3,
      text: 'Die Schleife läuft weiter. Solange der Stack belegt ist, kommt nichts dazwischen: kein Timer, kein Klick.',
      stack: [{ name: 'global' }, { name: 'busyWait(200)', vars: [['ms', '200']] }],
      queues: [timerEmpty, queueWaiting],
    },
    {
      line: 8,
      text: 'Nach 200 ms ist die Bedingung falsch. `busyWait` endet und verlässt den Stack.',
      stack: [{ name: 'global' }],
      queues: [timerEmpty, queueWaiting],
    },
    {
      line: 9,
      text: 'Die zweite Ausgabe. Der Callback wartet immer noch, denn das Skript läuft noch.',
      stack: [{ name: 'global' }],
      queues: [timerEmpty, queueWaiting],
      log: ['Ende'],
    },
    {
      line: 7,
      text: 'Das Skript ist fertig, der Stack ist leer. Erst jetzt holt die Event Loop den Callback auf den Stack.',
      stack: [{ name: 'Timer-Callback' }],
      queues: [timerEmpty, queueEmpty],
      log: ['Timer'],
    },
    {
      text: 'Ausgabe: Start, Ende, Timer. `0` ms heißt nicht „sofort“, sondern: frühestens dann, wenn der Stack frei ist.',
      stack: [],
      queues: [timerEmpty, queueEmpty],
    },
  ],
  note: 'Modell: vereinfacht. „Timer (Host)“ steht für die Timer des Browsers oder von Node.js, die Event Loop hat mehr Details (Microtasks, Rendering). Die kommen in der Lektion Event Loop.',
};
