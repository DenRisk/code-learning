import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Schrittfolge für javascript/browser-apis: pushState, back() und popstate.
// Läuft nur im Browser (window, history), deshalb run: 'none'. Verhalten nach MDN
// (Window: popstate event, History.pushState(), History.back()): pushState lädt nichts und löst
// kein popstate aus, back() ist asynchron und löst popstate aus, event.state ist eine Kopie des
// state-Objekts. pushState hinter einem früheren Eintrag verwirft die Einträge danach.

const code = `window.addEventListener('popstate', (event) => {
  console.log('popstate:', event.state);
});
history.pushState({ page: 2 }, '', '?page=2');
history.pushState({ page: 3 }, '', '?page=3');
history.back();
// später, nach dem popstate:
history.pushState({ page: 9 }, '', '?page=9');`;

const E1: [string, string] = ['/products', 'null'];
const E2: [string, string] = ['?page=2', '{page: 2}'];
const E3: [string, string] = ['?page=3', '{page: 3}'];
const E9: [string, string] = ['?page=9', '{page: 9}'];

const verlauf = (rows: [string, string][], current: number): StepTable => ({
  caption: 'Verlauf des Tabs (aktiv markiert)',
  columns: ['URL', 'state'],
  rows,
  current,
});

export const historyVerlauf: StepScript = {
  title: 'pushState und popstate',
  task: 'Achte darauf, wann `popstate` in der Konsole erscheint.',
  code,
  run: 'none',
  note: 'Läuft nur im Browser, Ausgaben nach MDN. Der Verlauf ist vereinfacht als Tabelle gezeigt, die Seite heißt /products. Im Browser steht die volle Adresse in jeder Zeile.',
  steps: [
    {
      line: [1, 2, 3],
      text: 'Ein Eintrag im Verlauf: `/products`. Der Listener für `popstate` ist angemeldet.',
      table: verlauf([E1], 0),
    },
    {
      line: 4,
      text: '`pushState` legt einen neuen Eintrag an. Die Adresse ändert sich, aber es wird **nichts geladen**.',
      table: verlauf([E1, E2], 1),
    },
    {
      line: 5,
      text: 'Noch ein Eintrag. Die Konsole bleibt leer: `pushState` löst **kein** `popstate` aus.',
      table: verlauf([E1, E2, E3], 2),
    },
    {
      line: 6,
      text: '`back()` startet den Schritt zurück, wie der Pfeil im Browser. Das läuft **asynchron**.',
      table: verlauf([E1, E2, E3], 2),
    },
    {
      line: 2,
      text: 'Jetzt ist `?page=2` aktiv, und `popstate` kommt. `event.state` ist eine Kopie des state.',
      table: verlauf([E1, E2, E3], 1),
      log: ['popstate: {page: 2}'],
    },
    {
      line: 8,
      text: '`pushState` hinter dem aktiven Eintrag: `?page=3` fällt weg, Vorwärts geht nicht mehr.',
      table: verlauf([E1, E2, E9], 2),
    },
    {
      text: '`popstate` kommt nur beim Wechsel im Verlauf (zurück, vorwärts). Nach `pushState` renderst du selbst.',
      table: verlauf([E1, E2, E9], 2),
    },
  ],
};
