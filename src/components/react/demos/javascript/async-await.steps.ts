import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Fachlich: Der Körper einer async-Funktion läuft synchron bis zum ersten await (MDN: async function).
// await auf ein schon erfülltes Promise plant die Fortsetzung sofort als Microtask ein
// (ECMAScript: Await → PerformPromiseThen → PromiseReactionJob). Die Funktion gibt beim ersten
// await ein pending Promise zurück, das mit dem return-Wert erfüllt wird.

const code = `async function loadUser() {
  console.log('2: in loadUser');
  // Wert aus dem Cache, schon erfüllt
  const user = await Promise.resolve('Ada');
  console.log('4: weiter mit', user);
  return user;
}

console.log('1: Start');
loadUser();
console.log('3: nach dem Aufruf');`;

const micro = (...items: string[]) => ({ name: 'Microtask Queue', items });

export const awaitPause: StepScript = {
  title: 'await pausiert die Funktion',
  task: 'Achte darauf, wann loadUser den Call Stack verlässt.',
  code,
  note: 'Modell: vereinfacht. Die Fortsetzung heißt hier „Rest von loadUser“. Intern ist es ein Promise-Job, der den gespeicherten Zustand der Funktion wiederherstellt.',
  steps: [
    {
      text: 'Die Zahlen in den Ausgaben zeigen die Reihenfolge. Das Skript liegt als `global` auf dem Stack.',
      stack: [{ name: 'global' }],
      queues: [micro()],
    },
    {
      line: 9,
      text: 'Synchroner Code läuft sofort.',
      stack: [{ name: 'global' }],
      queues: [micro()],
      log: ['1: Start'],
    },
    {
      line: [10, 2],
      text: '`loadUser()` läuft **synchron** los, wie jede Funktion. `async` ändert daran nichts.',
      stack: [{ name: 'global' }, { name: 'loadUser()' }],
      queues: [micro()],
      log: ['2: in loadUser'],
    },
    {
      line: 4,
      text: '`await`: Das Promise ist erfüllt. Trotzdem pausiert die Funktion. Ihr Rest kommt als **Microtask** in die Queue.',
      stack: [{ name: 'global' }, { name: 'loadUser()', note: 'pausiert' }],
      queues: [micro('Rest von loadUser')],
    },
    {
      line: 10,
      text: '`loadUser` verlässt den Stack und gibt ein **pending** Promise zurück.',
      stack: [{ name: 'global' }],
      queues: [micro('Rest von loadUser')],
    },
    {
      line: 11,
      text: 'Der Aufrufer läuft einfach weiter. Nichts wartet hier.',
      stack: [{ name: 'global' }],
      queues: [micro('Rest von loadUser')],
      log: ['3: nach dem Aufruf'],
    },
    {
      text: 'Das Skript ist fertig, der Stack leer. Jetzt leert die Event Loop die Microtask Queue.',
      stack: [],
      queues: [micro('Rest von loadUser')],
    },
    {
      line: [4, 5],
      text: '`loadUser` kommt **zurück auf den Stack**. `user` bekommt `\'Ada\'`, es geht nach dem `await` weiter.',
      stack: [{ name: 'loadUser()', note: 'fortgesetzt' }],
      queues: [micro()],
      log: ['4: weiter mit Ada'],
    },
    {
      line: 6,
      text: '`return` erfüllt das Promise, das `loadUser` beim `await` zurückgegeben hat, mit `\'Ada\'`.',
      stack: [{ name: 'loadUser()', note: 'gibt Ada zurück' }],
      queues: [micro()],
    },
    {
      text: 'Ergebnis: `await` pausiert nur `loadUser`. Der Rest des Skripts lief weiter, die Fortsetzung kam als Microtask.',
      stack: [],
      queues: [micro()],
    },
  ],
};
