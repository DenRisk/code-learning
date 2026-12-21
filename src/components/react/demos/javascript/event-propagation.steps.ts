import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// DOM-Code, läuft nur im Browser (run: 'none'). Ablauf und Ausgabe folgen dem DOM-Standard
// (Event Dispatch: Capturing, Ziel, Bubbling) und MDN (Element.closest, Node.contains, dataset).

/* ------------------------------------------------------------------------------------------ */
/* Delegation: ein Listener am ul, Klick auf das Icon im Button                                 */
/* ------------------------------------------------------------------------------------------ */

const code = `const list = document.querySelector('#cart-list');

list.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || !list.contains(button)) return;
  const item = button.closest('li');
  console.log(button.dataset.action, item.dataset.id);
});
// Klick auf das Icon ✕ im Button von Produkt 7`;

const pathTable = (phases: [string, string, string, string], current?: number): StepTable => ({
  caption: 'Weg des Events',
  columns: ['Element', 'Phase', 'Listener'],
  rows: [
    ['`ul#cart-list`', phases[0], '`click`'],
    ['`li[data-id="7"]`', phases[1], '–'],
    ['`button`', phases[2], '–'],
    ['`span.icon`', phases[3], '–'],
  ],
  current,
});

const closestTable = (rows: string[][], current?: number): StepTable => ({
  caption: '`closest()` sucht nach oben',
  columns: ['Element', 'passt?'],
  rows,
  current,
});

const fromIcon = [
  ['`span.icon`', 'nein'],
  ['`button[data-action]`', '**ja**, Treffer'],
];

export const delegationClick: StepScript = {
  title: 'Ein Klick, ein Listener am ul',
  task: 'Wer ist target, wer currentTarget, und was findet closest()?',
  code,
  run: 'none',
  note: 'Läuft nur im Browser. Der Weg beginnt eigentlich bei `window`, `document`, `html` und `body`. Die Tabelle zeigt nur den Teil ab der Liste.',
  steps: [
    {
      text: 'Ein Listener hängt am `ul`. Geklickt wird das Icon `✕` im Button „Entfernen“ von Produkt 7.',
      table: pathTable(['–', '–', '–', '–']),
    },
    {
      line: 3,
      text: 'Ohne `capture` angemeldet: Der Listener reagiert erst in der Bubbling-Phase.',
      table: pathTable(['–', '–', '–', '–'], 0),
    },
    {
      text: 'Capturing: Das Event läuft von außen nach innen bis zum `button`. Kein Capture-Listener, nichts passiert.',
      table: pathTable(['Capturing', 'Capturing', 'Capturing', '–'], 2),
    },
    {
      text: 'Ziel: `span.icon` ist `event.target`, `eventPhase` ist 2. Dort hängt kein Listener.',
      table: pathTable(['Capturing', 'Capturing', 'Capturing', '**Ziel**'], 3),
    },
    {
      line: 3,
      text: 'Bubbling: zurück über `button` und `li` zum `ul`. Der Listener läuft. `currentTarget` ist das `ul`.',
      table: pathTable(['**Bubbling**', 'Bubbling', 'Bubbling', 'Ziel'], 0),
    },
    {
      line: 4,
      text: '`target` ist das Icon, nicht der Button. `closest()` prüft das Icon selbst, dann die Eltern.',
      table: closestTable(fromIcon, 1),
    },
    {
      line: 5,
      text: 'Treffer, und er liegt im `ul`. `contains` schützt vor Treffern außerhalb der Liste.',
      table: closestTable(fromIcon, 1),
    },
    {
      line: 6,
      text: "`button.closest('li')` findet die Zeile des Produkts mit `data-id=\"7\"`.",
      table: closestTable(
        [
          ['`button`', 'nein'],
          ['`li[data-id="7"]`', '**ja**, Treffer'],
        ],
        1,
      ),
    },
    {
      line: 7,
      text: '`dataset` liest die `data-`Attribute. Die Konsole zeigt Aktion und Produkt.',
      log: ['remove 7'],
    },
    {
      text: 'Ein Listener bedient alle Buttons der Liste, auch Buttons, die erst später dazukommen.',
    },
  ],
};
