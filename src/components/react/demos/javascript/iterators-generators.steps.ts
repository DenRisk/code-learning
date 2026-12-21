import type { StepFrame, StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Fachlich (MDN: function*, Generator.prototype.next; ECMAScript: GeneratorStart, GeneratorResume,
// GeneratorYield): Der Aufruf einer Generator-Funktion führt den Rumpf nicht aus, sondern liefert ein
// Generator-Objekt. next() legt den Execution Context des Generators auf den Stack und setzt ihn fort.
// yield nimmt ihn wieder herunter, ohne ihn zu verwerfen. Am Ende des Rumpfs liefert next() done: true.

const pauseCode = `function* orderSteps() {
  console.log('prüfen');
  yield 'geprüft';
  console.log('bezahlen');
  yield 'bezahlt';
}
const steps = orderSteps();
console.log('erzeugt');
console.log(steps.next().value);
steps.next();`;

const g = (state: string): StepFrame => ({ name: 'global', vars: [['steps', state]] });
const gen = (note?: string): StepFrame => ({ name: 'orderSteps()', note });

export const generatorPause: StepScript = {
  title: 'Ein Generator pausiert',
  task: 'Achte darauf, wann orderSteps() auf dem Stack liegt.',
  code: pauseCode,
  run: 'script',
  note: 'Modell: vereinfacht. Der kurze Frame von next() selbst fehlt. „pausiert in Z. 3“ beschreibt den gespeicherten Zustand, kein Feld der Engine.',
  steps: [
    {
      text: 'Eine Generator-Funktion mit zwei `yield`. Noch ist nichts aufgerufen.',
      stack: [{ name: 'global' }],
    },
    {
      line: 7,
      text: 'Der Aufruf führt den Rumpf **nicht** aus. Er liefert nur ein Generator-Objekt.',
      stack: [g('Generator, nicht gestartet')],
    },
    {
      line: 8,
      text: 'Deshalb kommt `erzeugt` zuerst. `prüfen` wurde noch nicht ausgegeben.',
      stack: [g('Generator, nicht gestartet')],
      log: ['erzeugt'],
    },
    {
      line: 9,
      text: 'Das erste `next()` legt den Generator auf den Stack. Er startet in Zeile 2.',
      stack: [g('läuft'), gen('läuft')],
    },
    {
      line: 2,
      text: 'Der Rumpf läuft bis zum ersten `yield`.',
      stack: [g('läuft'), gen('läuft')],
      log: ['prüfen'],
    },
    {
      line: 3,
      text: '`yield` gibt `geprüft` heraus. Der Frame verlässt den Stack, bleibt aber gespeichert.',
      stack: [g('pausiert in Z. 3')],
      log: ['geprüft'],
    },
    {
      line: 10,
      text: 'Das zweite `next()` holt den Frame zurück. Er macht **nach** dem `yield` weiter.',
      stack: [g('läuft'), gen('läuft ab Z. 4')],
    },
    {
      line: 4,
      text: 'Zeile 4 läuft erst jetzt, nicht schon beim ersten `next()`.',
      stack: [g('läuft'), gen('läuft')],
      log: ['bezahlen'],
    },
    {
      line: 5,
      text: "Wieder `yield`: Der Frame pausiert, `next()` liefert `{ value: 'bezahlt', done: false }`.",
      stack: [g('pausiert in Z. 5')],
    },
    {
      text: 'Der Rumpf lief in Stücken. Jedes `next()` setzt ihn fort, jedes `yield` hält ihn an.',
      stack: [],
    },
  ],
};
