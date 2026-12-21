import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Die Regeln folgen IsLooselyEqual (ECMAScript, Abschnitt 7.2.13).

const code = `console.log('1' == true);
console.log([] == false);
console.log(null == 0);`;

const caption = 'IsLooselyEqual(x, y)';
const columns = ['x', 'y', 'Regel'];
const table = (rows: string[][], current = rows.length - 1): StepTable => ({ caption, columns, rows, current });

const one = [
  ["`'1'`", '`true`', 'Start: Typen verschieden'],
  ["`'1'`", '`1`', 'Boolean → Zahl'],
  ['`1`', '`1`', 'String → Zahl'],
];
const two = [
  ['`[]`', '`false`', 'Start: Typen verschieden'],
  ['`[]`', '`0`', 'Boolean → Zahl'],
  ["`''`", '`0`', 'Objekt → Primitive'],
  ['`0`', '`0`', 'String → Zahl'],
];
const three = [['`null`', '`0`', 'keine Regel passt']];

export const looseEquality: StepScript = {
  title: 'So rechnet == Schritt für Schritt',
  task: 'Beobachte, wie sich `x` und `y` ändern, bis beide denselben Typ haben.',
  code,
  steps: [
    {
      text: 'Achte auf die Tabelle: `==` wandelt so lange um, bis beide Seiten denselben Typ haben. Erst dann vergleicht es.',
    },
    {
      line: 1,
      text: '`x` ist der String `\'1\'`, `y` der Boolean `true`. Die Typen sind verschieden, also sucht `==` eine Regel.',
      table: table(one.slice(0, 1)),
    },
    {
      line: 1,
      text: 'Regel: Ist eine Seite ein Boolean, wird sie zur Zahl. `true` wird `1`, `false` würde `0`.',
      table: table(one.slice(0, 2)),
    },
    {
      line: 1,
      text: 'Jetzt String gegen Zahl: Der String wird zur Zahl. Aus `\'1\'` wird `1`.',
      table: table(one),
    },
    {
      line: 1,
      text: 'Beide sind Zahlen. Jetzt vergleicht `==` genau wie `===`: `1 === 1` ist `true`.',
      table: table(one),
      log: ['true'],
    },
    {
      line: 2,
      text: 'Ein leeres Array gegen `false`. Rate kurz: Was kommt heraus?',
      table: table(two.slice(0, 1)),
    },
    {
      line: 2,
      text: 'Zuerst wieder die Boolean-Regel: `false` wird `0`.',
      table: table(two.slice(0, 2)),
    },
    {
      line: 2,
      text: 'Objekt gegen Zahl: Das Array wird zum Primitive. `[]` ergibt über `toString()` den leeren String `\'\'`.',
      table: table(two.slice(0, 3)),
    },
    {
      line: 2,
      text: 'String gegen Zahl: Der leere String wird zur Zahl `0`.',
      table: table(two),
    },
    {
      line: 2,
      text: '`0 === 0` ist `true`. Das leere Array ist also „gleich“ `false`, obwohl es in einem `if` als wahr gilt.',
      table: table(two),
      log: ['true'],
    },
    {
      line: 3,
      text: '`null` gegen `0`. Für `null` gibt es keine Umwandlung, nur die Sonderregel `null == undefined`.',
      table: table(three),
    },
    {
      line: 3,
      text: 'Keine Regel passt, also `false`. `null` ist lose nur gleich `null` und `undefined`.',
      table: table(three),
      log: ['false'],
    },
    {
      text: '**Merke:** Boolean → Zahl, Objekt → Primitive, String → Zahl. Haben beide denselben Typ, gilt `===`.',
      table: table(two, -1),
    },
  ],
  note: 'Modell: vereinfacht. Die Tabelle zeigt nur die Regeln aus IsLooselyEqual (Spezifikation, Abschnitt 7.2.13), die hier greifen. Bei `[]` ruft `ToPrimitive` zuerst `valueOf()` auf, das liefert das Array selbst, deshalb gewinnt `toString()`.',
};
