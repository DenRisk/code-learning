import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeile des letzten Schritts entspricht der echten
// Ausgabe ([ 'A', 'B' ]). B ist nach 10 ms fertig, A nach 20 ms; das Ergebnis steht trotzdem in
// Eingabe-Reihenfolge, weil jeder Handler über seinen Index i schreibt.

const code = `const wait = (ms, v) => new Promise((r) => setTimeout(r, ms, v));
const promiseAll = (promises) => new Promise((resolve, reject) => {
  const results = [];
  let done = 0;
  promises.forEach((p, i) => {
    p.then((value) => {
      results[i] = value;
      if (++done === promises.length) resolve(results);
    }, reject);
  });
});
promiseAll([wait(20, 'A'), wait(10, 'B')]).then(console.log);`;

const timers = (...items: string[]) => ({ name: 'Timer (Web APIs)', items });

export const promiseAllSteps: StepScript = {
  title: 'Promise.all selbst gebaut',
  task: 'Achte darauf, an welchen Platz B kommt.',
  code,
  note: 'Vereinfachtes Modell: Microtasks und die Promises von wait sind nicht einzeln gezeigt. Die Timer-Zeiten sind Mindestwartezeiten.',
  steps: [
    {
      line: 12,
      text: 'Beide `wait`-Aufrufe laufen zuerst. Die Timer starten, **bevor** `promiseAll` läuft.',
      queues: [timers('A nach 20 ms', 'B nach 10 ms')],
    },
    {
      line: [3, 4],
      text: 'Der Executor läuft sofort: ein leeres Array für die Ergebnisse und ein Zähler.',
      memory: {
        bindings: [
          { name: 'results', value: '@results', mark: 'new' },
          { name: 'done', value: '0', mark: 'new' },
        ],
        objects: [{ id: 'results', label: 'Array', props: [] }],
      },
    },
    {
      line: [5, 6],
      text: '`forEach` hängt an jedes Promise einen Handler. Jeder merkt sich sein `i` (Closure).',
      memory: {
        bindings: [
          { name: 'results', value: '@results' },
          { name: 'done', value: '0' },
        ],
        objects: [{ id: 'results', label: 'Array', props: [] }],
      },
    },
    {
      line: 7,
      text: 'Nach 10 ms ist **B** fertig. Sein Handler hat `i = 1` und schreibt an Platz 1.',
      memory: {
        bindings: [
          { name: 'results', value: '@results' },
          { name: 'done', value: '0' },
        ],
        objects: [{ id: 'results', label: 'Array', props: [['1', "'B'"]], mark: 'changed' }],
      },
    },
    {
      line: 8,
      text: '`done` wird 1, also noch kein `resolve`. `results.length` wäre hier schon 2!',
      memory: {
        bindings: [
          { name: 'results', value: '@results' },
          { name: 'done', value: '1', mark: 'changed' },
        ],
        objects: [{ id: 'results', label: 'Array', props: [['1', "'B'"]] }],
      },
    },
    {
      line: 7,
      text: 'Nach 20 ms ist **A** fertig. Sein Handler hat `i = 0` und füllt Platz 0.',
      memory: {
        bindings: [
          { name: 'results', value: '@results' },
          { name: 'done', value: '1' },
        ],
        objects: [{ id: 'results', label: 'Array', props: [['0', "'A'"], ['1', "'B'"]], mark: 'changed' }],
      },
    },
    {
      line: 8,
      text: '`done` wird 2, gleich der Anzahl. Jetzt erst `resolve(results)`.',
      memory: {
        bindings: [
          { name: 'results', value: '@results' },
          { name: 'done', value: '2', mark: 'changed' },
        ],
        objects: [{ id: 'results', label: 'Array', props: [['0', "'A'"], ['1', "'B'"]] }],
      },
    },
    {
      line: 12,
      text: 'Das `then` am Ende bekommt das Array und gibt es aus.',
      memory: {
        bindings: [{ name: 'results', value: '@results' }],
        objects: [{ id: 'results', label: 'Array', props: [['0', "'A'"], ['1', "'B'"]] }],
      },
      log: ["[ 'A', 'B' ]"],
    },
    {
      text: 'Ergebnis: Reihenfolge der **Eingabe**, nicht der Antworten. Dafür sorgen Index und Zähler.',
    },
  ],
};
