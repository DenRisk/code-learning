import type { StepFrame, StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Fachlich: Ein throw beendet die laufende Funktion. Hat sie keinen passenden try-Block, wird ihr
// Frame entfernt und der Fehler geht an den Aufrufer weiter. finally läuft auch dann, wenn ein Fehler
// durchläuft (MDN: try...catch, throw; ECMAScript: TryStatement Evaluation).

const unwindCode = `function validateQuantity(qty) {
  if (qty < 1) throw new RangeError('Menge zu klein');
}
function calcTotal(qty) {
  try { validateQuantity(qty); return 4999 * qty; }
  finally { console.log('finally in calcTotal'); }
}
function checkout(qty) {
  try { console.log(calcTotal(qty)); }
  catch (err) { console.log(err.name, err.message); }
}
checkout(0);`;

const g: StepFrame = { name: 'global' };
const co = (note?: string): StepFrame => ({ name: 'checkout()', vars: [['qty', '0']], note });
const ct = (note?: string): StepFrame => ({ name: 'calcTotal()', vars: [['qty', '0']], note });
const vq = (note?: string): StepFrame => ({ name: 'validateQuantity()', vars: [['qty', '0']], note });

export const errorUnwinding: StepScript = {
  title: 'Ein Fehler wandert nach oben',
  task: 'Achte darauf, welche Frames der Fehler verlässt.',
  code: unwindCode,
  run: 'script',
  note: 'Modell: vereinfacht. Der Stack zeigt nur die Aufrufe dieses Beispiels, nicht den kurzen Eintrag für console.log. „Fehler unterwegs“ ist eine Beschreibung, kein Feld der Engine.',
  steps: [
    {
      text: 'Drei Funktionen rufen sich gegenseitig auf. Nur `checkout` hat ein `catch`.',
      stack: [g],
    },
    {
      line: 12,
      text: '`checkout(0)` kommt auf den Stack und betritt seinen `try`-Block.',
      stack: [g, co()],
    },
    {
      line: 9,
      text: 'Um `console.log` aufzurufen, braucht `checkout` erst das Ergebnis von `calcTotal(0)`.',
      stack: [g, co('wartet'), ct()],
    },
    {
      line: 5,
      text: '`calcTotal` betritt seinen `try`-Block und ruft `validateQuantity(0)` auf.',
      stack: [g, co('wartet'), ct('wartet'), vq()],
    },
    {
      line: 2,
      text: '`0 < 1`: **throw** erzeugt einen `RangeError`. Ab hier läuft in dieser Funktion nichts mehr.',
      stack: [g, co('wartet'), ct('wartet'), vq('wirft RangeError')],
    },
    {
      line: 2,
      text: '`validateQuantity` hat kein `try`. Ihr Frame wird entfernt, der Fehler geht an den Aufrufer.',
      stack: [g, co('wartet'), ct('Fehler unterwegs')],
    },
    {
      line: 5,
      text: 'In `calcTotal` bricht der `try`-Block ab. `return 4999 * qty` läuft **nie**.',
      stack: [g, co('wartet'), ct('Fehler unterwegs')],
    },
    {
      line: 6,
      text: 'Es gibt kein `catch`, aber ein `finally`. Es läuft trotzdem, der Fehler bleibt unterwegs.',
      stack: [g, co('wartet'), ct('Fehler unterwegs')],
      log: ['finally in calcTotal'],
    },
    {
      line: 9,
      text: '`calcTotal` wird entfernt. `console.log` in `checkout` wird nie aufgerufen.',
      stack: [g, co('Fehler unterwegs')],
    },
    {
      line: 10,
      text: 'Das `catch` von `checkout` fängt den Fehler. `err` ist das Objekt aus `throw`.',
      stack: [g, co('im catch')],
      log: ['RangeError Menge zu klein'],
    },
    {
      line: 12,
      text: '`checkout` endet normal. Das Skript läuft weiter, als wäre nichts passiert.',
      stack: [g],
    },
    {
      text: 'Der Fehler hat zwei Frames verlassen, `finally` lief unterwegs. Gestoppt hat ihn das erste `catch`.',
      stack: [],
    },
  ],
};
