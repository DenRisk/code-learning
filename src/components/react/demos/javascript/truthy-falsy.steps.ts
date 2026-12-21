import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Die Tabelle zeigt pro Operand den Wert und das Ergebnis von ToBoolean ('–' = noch nicht / nie ausgewertet).

const COLUMNS = ['Operand', 'Wert', 'Boolean'];

/* ------------------------------------------------------------------ a || b || c */

const orCode = `function read(field, value) {
  console.log('prüft', field);
  return value;
}

const displayName =
  read('nickname', '') ||
  read('firstName', 'Ada') ||
  read('email', 'ada@example.com');

console.log(displayName);`;

const orTable = (rows: string[][], current?: number) => ({
  caption: 'Auswertung von links nach rechts',
  columns: COLUMNS,
  rows,
  current,
});

export const orChain: StepScript = {
  title: 'a || b || c, Operand für Operand',
  task: 'Welche Operanden wertet || wirklich aus, und was kommt am Ende heraus?',
  code: orCode,
  steps: [
    {
      text: 'Achte auf die Tabelle und die Konsole. `read` loggt jeden Operanden, den JavaScript wirklich auswertet.',
      table: orTable([
        ['nickname', '–', '–'],
        ['firstName', '–', '–'],
        ['email', '–', '–'],
      ]),
    },
    {
      line: 7,
      text: '`||` wertet zuerst den linken Operanden aus. `read` läuft, loggt und gibt `\'\'` zurück.',
      table: orTable(
        [
          ['nickname', "''", '–'],
          ['firstName', '–', '–'],
          ['email', '–', '–'],
        ],
        0,
      ),
      log: ['prüft nickname'],
    },
    {
      line: 7,
      text: 'Ein leerer String ist **falsy**. Damit steht noch kein Ergebnis fest, `||` geht nach rechts weiter.',
      table: orTable(
        [
          ['nickname', "''", 'false'],
          ['firstName', '–', '–'],
          ['email', '–', '–'],
        ],
        0,
      ),
    },
    {
      line: 8,
      text: 'Der nächste Operand wird ausgewertet. `read` loggt und gibt `\'Ada\'` zurück.',
      table: orTable(
        [
          ['nickname', "''", 'false'],
          ['firstName', "'Ada'", '–'],
          ['email', '–', '–'],
        ],
        1,
      ),
      log: ['prüft firstName'],
    },
    {
      line: 8,
      text: "`'Ada'` ist **truthy**. Jetzt steht das Ergebnis fest: `||` gibt genau diesen Wert zurück, nicht `true`.",
      table: orTable(
        [
          ['nickname', "''", 'false'],
          ['firstName', "'Ada'", 'true'],
          ['email', '–', '–'],
        ],
        1,
      ),
    },
    {
      line: 9,
      text: 'Zeile 9 läuft **nie**. `read` wird nicht aufgerufen, also fehlt „prüft email“. Das ist Short-Circuit Evaluation.',
      table: orTable(
        [
          ['nickname', "''", 'false'],
          ['firstName', "'Ada'", 'true'],
          ['email', 'nie geprüft', '–'],
        ],
        2,
      ),
    },
    {
      line: 6,
      text: "`displayName` bekommt den Wert, bei dem `||` angehalten hat: `'Ada'`.",
      table: orTable([
        ['nickname', "''", 'false'],
        ['firstName', "'Ada'", 'true'],
        ['email', 'nie geprüft', '–'],
      ]),
    },
    {
      line: 11,
      text: 'Ausgabe `Ada`. Merke: `||` liefert den ersten truthy Operanden. Sind alle falsy, liefert es den letzten.',
      table: orTable([
        ['nickname', "''", 'false'],
        ['firstName', "'Ada'", 'true'],
        ['email', 'nie geprüft', '–'],
      ]),
      log: ['Ada'],
    },
  ],
  note: 'Modell: vereinfacht. Die Spalte Boolean zeigt die interne Prüfung ToBoolean. Sie verändert den Operanden nicht, zurückgegeben wird immer der Wert selbst.',
};

/* ------------------------------------------------------------------ a && b && c */

const andCode = `function read(field, value) {
  console.log('prüft', field);
  return value;
}

const ready =
  read('loggedIn', true) &&
  read('itemCount', 0) &&
  read('address', 'Main St 1');

console.log(ready);`;

const andTable = (rows: string[][], current?: number) => ({
  caption: 'Auswertung von links nach rechts',
  columns: COLUMNS,
  rows,
  current,
});

export const andChain: StepScript = {
  title: 'a && b && c, Operand für Operand',
  task: 'Kann die Kasse öffnen? Beobachte, wo && anhält und welcher Wert in ready landet.',
  code: andCode,
  steps: [
    {
      text: '`&&` sucht das Gegenteil von `||`: den ersten **falsy** Operanden. Achte darauf, welcher Wert am Ende in `ready` steht.',
      table: andTable([
        ['loggedIn', '–', '–'],
        ['itemCount', '–', '–'],
        ['address', '–', '–'],
      ]),
    },
    {
      line: 7,
      text: 'Der linke Operand wird ausgewertet. `read` loggt und gibt `true` zurück.',
      table: andTable(
        [
          ['loggedIn', 'true', '–'],
          ['itemCount', '–', '–'],
          ['address', '–', '–'],
        ],
        0,
      ),
      log: ['prüft loggedIn'],
    },
    {
      line: 7,
      text: '`true` ist truthy. Bei `&&` heißt das: Das Ergebnis hängt vom nächsten Operanden ab, also weiter nach rechts.',
      table: andTable(
        [
          ['loggedIn', 'true', 'true'],
          ['itemCount', '–', '–'],
          ['address', '–', '–'],
        ],
        0,
      ),
    },
    {
      line: 8,
      text: 'Der Warenkorb ist leer: `read` loggt und gibt die Zahl `0` zurück.',
      table: andTable(
        [
          ['loggedIn', 'true', 'true'],
          ['itemCount', '0', '–'],
          ['address', '–', '–'],
        ],
        1,
      ),
      log: ['prüft itemCount'],
    },
    {
      line: 8,
      text: '`0` ist **falsy**. `&&` hält an und gibt genau diesen Operanden zurück, die Zahl `0`, nicht `false`.',
      table: andTable(
        [
          ['loggedIn', 'true', 'true'],
          ['itemCount', '0', 'false'],
          ['address', '–', '–'],
        ],
        1,
      ),
    },
    {
      line: 9,
      text: 'Zeile 9 läuft **nie**. Die Adresse wird nicht mehr gelesen, „prüft address“ fehlt in der Konsole.',
      table: andTable(
        [
          ['loggedIn', 'true', 'true'],
          ['itemCount', '0', 'false'],
          ['address', 'nie geprüft', '–'],
        ],
        2,
      ),
    },
    {
      line: 11,
      text: 'Ausgabe `0`: der erste falsy Operand. Sind alle truthy, kommt der letzte.',
      table: andTable([
        ['loggedIn', 'true', 'true'],
        ['itemCount', '0', 'false'],
        ['address', 'nie geprüft', '–'],
      ]),
      log: ['0'],
    },
  ],
  note: 'Modell: vereinfacht. Die Spalte Boolean zeigt die interne Prüfung ToBoolean. Sie verändert den Operanden nicht, zurückgegeben wird immer der Wert selbst.',
};
