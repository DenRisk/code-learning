import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Fachlich: Das storage-Event feuert in anderen Dokumenten derselben Origin, die denselben
// Speicherbereich teilen, nicht im Dokument, das geschrieben hat (MDN: Window: storage event).
// oldValue ist null bei neuen Einträgen, newValue ist null nach removeItem (MDN: StorageEvent).
// Browser-Code (zwei Tabs): wird nicht ausgeführt, nur die Syntax geprüft.

const code = `// Läuft in Tab A und in Tab B (gleiche Origin)
window.addEventListener('storage', (event) => {
  console.log(event.key, event.oldValue, event.newValue);
});

// Nur Tab A schreibt:
localStorage.setItem('cartCount', '2');
localStorage.setItem('cartCount', '3');
localStorage.removeItem('cartCount');`;

const table = (listener: string, value: string, a: string, b: string, current?: number): StepTable => ({
  caption: 'Zwei Tabs, ein localStorage',
  columns: ['Was', 'Tab A', 'Tab B'],
  rows: [
    ['Listener', listener, listener],
    ['cartCount', value, value],
    ['Event', a, b],
  ],
  current,
});

export const storageEventTabs: StepScript = {
  title: 'storage-Event in zwei Tabs',
  code,
  run: 'none',
  note: 'Modell: zwei Tabs derselben Seite nebeneinander. Die Konsole zeigt die Ausgaben von Tab B. Läuft nur im Browser.',
  steps: [
    {
      text: 'Zwei Tabs, derselbe Shop. Achte darauf, **welcher** Tab das Event bekommt.',
      table: table('–', 'null', '–', '–'),
    },
    {
      line: [2, 3, 4],
      text: 'Beide Tabs registrieren denselben Listener für `storage`.',
      table: table('ja', 'null', '–', '–', 0),
    },
    {
      line: 7,
      text: 'Tab A schreibt `2`. Beide Tabs sehen denselben Wert, denn localStorage gilt pro Origin.',
      table: table('ja', "'2'", '–', 'storage', 1),
      log: ['cartCount null 2'],
    },
    {
      line: 7,
      text: 'Tab A bekommt **kein** Event. Tab B schon: `oldValue` ist `null`, weil der Eintrag neu ist.',
      table: table('ja', "'2'", '–', 'storage', 2),
    },
    {
      line: 8,
      text: 'Tab A ändert auf `3`. Tab B bekommt alten und neuen Wert.',
      table: table('ja', "'3'", '–', 'storage', 2),
      log: ['cartCount 2 3'],
    },
    {
      line: 9,
      text: 'Nach `removeItem` ist `newValue` `null`.',
      table: table('ja', 'null', '–', 'storage', 2),
      log: ['cartCount 3 null'],
    },
    {
      text: 'Das Event erreicht nur **andere** Dokumente. Der schreibende Tab muss sich selbst aktualisieren.',
      table: table('ja', 'null', '–', 'storage'),
    },
  ],
};
