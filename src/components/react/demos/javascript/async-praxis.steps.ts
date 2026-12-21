import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Fachlich: Mehrere async-Aufrufe laufen gleichzeitig. Nach `await` geht jede Funktion weiter,
// sobald ihr Promise erfüllt ist, in der Reihenfolge der Antworten, nicht der Aufrufe
// (MDN: await, setTimeout). fakeSearch steht für fetch und liefert nur einen Text.

const fakeSearchLines = `const fakeSearch = (query, ms) =>
  new Promise((resolve) => setTimeout(() => resolve(\`Treffer für \${query}\`), ms));`;

const raceCode = `${fakeSearchLines}

async function onInput(query, ms) {
  const result = await fakeSearch(query, ms);
  console.log('Liste zeigt:', result);
}
onInput('k', 40);   // erste Eingabe, langsame Antwort
onInput('key', 10); // letzte Eingabe, schnelle Antwort`;

type Row = [string, string, string];

const requests = (rows: Row[], current?: number): StepTable => ({
  caption: 'Suchanfragen',
  columns: ['Suche', 'Antwort nach', 'Status'],
  rows,
  current,
});

export const searchRace: StepScript = {
  title: 'Die alte Antwort gewinnt',
  task: 'Achte darauf, welche Antwort zuletzt ankommt.',
  code: raceCode,
  note: 'Modell: fakeSearch ersetzt fetch und liefert nur einen Text. Timer und Microtask Queue sind weggelassen, die Tabelle zeigt nur die Anfragen.',
  steps: [
    {
      text: 'Der Nutzer tippt `k`, dann schnell weiter bis `key`. Jede Eingabe startet eine Suche.',
      table: requests([]),
    },
    {
      line: 8,
      text: '`onInput(\'k\', 40)` startet die erste Suche. `await` pausiert die Funktion.',
      table: requests([['k', '40 ms', 'läuft']], 0),
    },
    {
      line: 9,
      text: '`onInput(\'key\', 10)` startet die zweite Suche. Jetzt laufen **beide** gleichzeitig.',
      table: requests(
        [
          ['k', '40 ms', 'läuft'],
          ['key', '10 ms', 'läuft'],
        ],
        1,
      ),
    },
    {
      line: [5, 6],
      text: 'Nach 10 ms ist `key` fertig. Die Liste zeigt die richtigen Treffer.',
      table: requests(
        [
          ['k', '40 ms', 'läuft'],
          ['key', '10 ms', 'fertig'],
        ],
        1,
      ),
      log: ['Liste zeigt: Treffer für key'],
    },
    {
      line: 5,
      text: 'Nach 40 ms kommt die **alte** Antwort für `k` an. Die Funktion läuft nach `await` weiter.',
      table: requests(
        [
          ['k', '40 ms', 'fertig'],
          ['key', '10 ms', 'fertig'],
        ],
        0,
      ),
    },
    {
      line: 6,
      text: 'Sie **überschreibt** die Liste. Im Feld steht `key`, die Liste zeigt Treffer für `k`.',
      table: requests(
        [
          ['k', '40 ms', 'fertig'],
          ['key', '10 ms', 'fertig'],
        ],
        0,
      ),
      log: ['Liste zeigt: Treffer für k'],
    },
    {
      text: 'Das ist eine **Race Condition**: Das Ergebnis hängt davon ab, welche Antwort zuletzt ankommt.',
      table: requests([
        ['k', '40 ms', 'fertig'],
        ['key', '10 ms', 'fertig'],
      ]),
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// Zweiter Stepper: dieselbe Suche mit Request-ID. Nur die Antwort der letzten Anfrage zählt.

const idCode = `${fakeSearchLines}
let latestId = 0;
async function onInput(query, ms) {
  const id = ++latestId;
  const result = await fakeSearch(query, ms);
  if (id !== latestId) return; // veraltet: ignorieren
  console.log('Liste zeigt:', result);
}
onInput('k', 40);
onInput('key', 10);`;

const idTable = (rows: Row[], current?: number): StepTable => ({
  caption: 'Suchanfragen',
  columns: ['Suche', 'id', 'Status'],
  rows,
  current,
});

export const searchRequestId: StepScript = {
  title: 'Request-ID schützt die Liste',
  task: 'Vergleiche id mit latestId, wenn eine Antwort ankommt.',
  code: idCode,
  note: 'Modell: fakeSearch ersetzt fetch. Die alte Anfrage läuft weiter, nur ihr Ergebnis zählt nicht.',
  steps: [
    {
      text: 'Neu ist der Zähler `latestId`. Er merkt sich die neueste Anfrage.',
      memory: { bindings: [{ name: 'latestId', value: '0' }] },
      table: idTable([]),
    },
    {
      line: [10, 5],
      text: 'Die Suche `k` bekommt `id` 1. `latestId` ist jetzt 1.',
      memory: { bindings: [{ name: 'latestId', value: '1', mark: 'changed' }] },
      table: idTable([['k', '1', 'läuft']], 0),
    },
    {
      line: [11, 5],
      text: 'Die Suche `key` bekommt `id` 2. `latestId` ist jetzt 2.',
      memory: { bindings: [{ name: 'latestId', value: '2', mark: 'changed' }] },
      table: idTable(
        [
          ['k', '1', 'läuft'],
          ['key', '2', 'läuft'],
        ],
        1,
      ),
    },
    {
      line: [7, 8],
      text: 'Nach 10 ms kommt `key`. `2 === latestId`: aktuell, wird angezeigt.',
      memory: { bindings: [{ name: 'latestId', value: '2' }] },
      table: idTable(
        [
          ['k', '1', 'läuft'],
          ['key', '2', 'angezeigt'],
        ],
        1,
      ),
      log: ['Liste zeigt: Treffer für key'],
    },
    {
      line: 7,
      text: 'Nach 40 ms kommt `k`. `1 !== latestId`: `return`, nichts passiert.',
      memory: { bindings: [{ name: 'latestId', value: '2' }] },
      table: idTable(
        [
          ['k', '1', 'ignoriert'],
          ['key', '2', 'angezeigt'],
        ],
        0,
      ),
    },
    {
      text: 'Die Liste zeigt `key`, egal in welcher Reihenfolge die Antworten kommen.',
      memory: { bindings: [{ name: 'latestId', value: '2' }] },
      table: idTable([
        ['k', '1', 'ignoriert'],
        ['key', '2', 'angezeigt'],
      ]),
    },
  ],
};
