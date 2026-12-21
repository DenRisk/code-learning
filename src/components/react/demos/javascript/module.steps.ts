import type { StepScript } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/module: Live Binding zwischen zwei Modulen.
// cart.js steht als Kommentar über main.js, weil ein Codeblock nur eine Datei sein kann.
// Deshalb run: 'none' (nur Syntaxprüfung). Die Ausgabe 0, 1 und der TypeError sind mit echten
// Modulen geprüft: derselbe Ablauf steht als ```js run module-Block in module.mdx
// (zweites Modul als data:-URL) und läuft dort durch scripts/check-js.mjs.

const liveCode = `// cart.js
//   export let count = 0;
//   export function addItem() { count++; }

// main.js
import { count, addItem } from './cart.js';
console.log(count);
addItem();
console.log(count);
count = 5;`;

const fn = 'ƒ';

export const liveBinding: StepScript = {
  title: 'Live Binding: count',
  task: 'Achte auf count in main.js: Kopie oder Verbindung?',
  code: liveCode,
  run: 'none',
  note: 'Modell: Jedes Modul hat seinen eigenen Scope. Ein Import ist in der Spezifikation eine indirekte Bindung auf die Variable im exportierenden Modul. Ausgabe mit Node.js geprüft.',
  steps: [
    {
      text: 'Zwei Module, jedes mit eigenem Scope. main.js importiert `count` und `addItem` aus cart.js.',
      scopes: [
        { name: 'Modul cart.js', vars: [] },
        { name: 'Modul main.js', vars: [] },
      ],
    },
    {
      line: 6,
      text: 'Zuerst **verknüpft** JavaScript die Module. `count` in main.js wird eine Verbindung, keine Kopie.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '–'], ['addItem', fn]], marks: ['tdz', 'new'] },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: –'], ['addItem', '→ cart.js']], marks: ['new', 'new'] },
      ],
    },
    {
      line: 2,
      text: 'Dann läuft cart.js, **vor** dem Code von main.js. `count` bekommt den Wert `0`.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '0'], ['addItem', fn]], marks: ['changed', undefined], active: true },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 0'], ['addItem', '→ cart.js']], marks: ['changed', undefined] },
      ],
    },
    {
      line: 7,
      text: '`console.log(count)` liest über die Verbindung die Variable in cart.js: `0`.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '0'], ['addItem', fn]] },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 0'], ['addItem', '→ cart.js']], active: true },
      ],
      log: ['0'],
    },
    {
      line: 8,
      text: 'main.js ruft `addItem()` auf. Die Funktion gehört zu cart.js und läuft in dessen Scope.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '0'], ['addItem', fn]] },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 0'], ['addItem', '→ cart.js']], active: true },
      ],
    },
    {
      line: 3,
      text: '`count++` ändert die Variable in cart.js auf `1`. Das darf nur das Modul, das sie deklariert.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '1'], ['addItem', fn]], marks: ['changed', undefined], active: true },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 1'], ['addItem', '→ cart.js']], marks: ['changed', undefined] },
      ],
    },
    {
      line: 9,
      text: 'main.js liest jetzt `1`, ohne selbst etwas zuzuweisen. Das ist ein **Live Binding**.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '1'], ['addItem', fn]] },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 1'], ['addItem', '→ cart.js']], active: true },
      ],
      log: ['1'],
    },
    {
      line: 10,
      text: '`count = 5` wirft einen **TypeError**. Importierte Bindungen sind für main.js nur lesbar.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '1'], ['addItem', fn]] },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 1'], ['addItem', '→ cart.js']], active: true },
      ],
      log: ['Uncaught TypeError: Assignment to constant variable.'],
    },
    {
      text: 'Ergebnis: Ein Import ist keine Kopie, sondern eine **nur lesbare Verbindung** zur Variable im anderen Modul.',
      scopes: [
        { name: 'Modul cart.js', vars: [['count', '1'], ['addItem', fn]] },
        { name: 'Modul main.js', vars: [['count', '→ cart.js: 1'], ['addItem', '→ cart.js']] },
      ],
    },
  ],
};
