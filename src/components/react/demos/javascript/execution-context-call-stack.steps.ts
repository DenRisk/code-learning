import type { StepScript } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// '–' steht für eine Bindung, die schon existiert, aber noch nicht initialisiert ist.
// '@keyboard' zeigt als „→ keyboard“: Der Parameter verweist auf dasselbe Objekt.

/* ------------------------------------------------------------------------------------------ */
/* 1. Verschachtelte Aufrufe: Push, Pop und Rückgabewerte                                      */
/* ------------------------------------------------------------------------------------------ */

const nestedCode = `function formatPrice(cents) {
  return (cents / 100).toFixed(2) + ' €';
}
function getTotal(item) {
  return item.price * item.quantity;
}
function renderLine(item) {
  const total = getTotal(item);
  return item.name + ': ' + formatPrice(total);
}
const keyboard = { name: 'Keyboard', price: 4999, quantity: 2 };
console.log(renderLine(keyboard));`;

const globalFrame = (keyboard: string) => ({ name: 'global', vars: [['keyboard', keyboard]] as [string, string][] });
const kb = '{…}';

export const verschachtelteAufrufe: StepScript = {
  title: 'Aufrufe kommen und gehen',
  task: 'Beobachte, wann ein Kontext auf den Stack kommt und wann er geht.',
  code: nestedCode,
  steps: [
    {
      text: 'Vor Zeile 1 entsteht der **globale Execution Context**. Die Funktionen gibt es schon, `keyboard` noch ohne Wert (–).',
      stack: [globalFrame('–')],
    },
    {
      line: 11,
      text: '`keyboard` bekommt sein Objekt. Bisher liegt nur ein Kontext auf dem Stack: der globale.',
      stack: [globalFrame(kb)],
    },
    {
      line: 12,
      text: 'Zuerst das Argument: `renderLine(keyboard)` läuft. Ein neuer Kontext kommt oben auf den Stack.',
      stack: [globalFrame(kb), { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '–']] }],
    },
    {
      line: 8,
      text: '`renderLine` pausiert in Zeile 8 und ruft `getTotal` auf. Jetzt liegt `getTotal` oben und läuft.',
      stack: [
        globalFrame(kb),
        { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '–']] },
        { name: 'getTotal()', vars: [['item', '@keyboard']] },
      ],
    },
    {
      line: 5,
      text: '`4999 * 2` ergibt `9998`. Das ist der Rückgabewert von `getTotal`.',
      stack: [
        globalFrame(kb),
        { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '–']] },
        { name: 'getTotal()', vars: [['item', '@keyboard']], note: 'gibt 9998 zurück' },
      ],
    },
    {
      line: 8,
      text: '`getTotal` ist fertig und verschwindet vom Stack. `renderLine` macht genau in Zeile 8 weiter.',
      stack: [globalFrame(kb), { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '9998']] }],
    },
    {
      line: 9,
      text: 'Der nächste Aufruf: `formatPrice(total)` kommt auf den Stack, mit `cents` gleich `9998`.',
      stack: [
        globalFrame(kb),
        { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '9998']] },
        { name: 'formatPrice()', vars: [['cents', '9998']] },
      ],
    },
    {
      line: 2,
      text: '`99.98` mit zwei Nachkommastellen plus `€`: `formatPrice` gibt einen String zurück.',
      stack: [
        globalFrame(kb),
        { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '9998']] },
        { name: 'formatPrice()', vars: [['cents', '9998']], note: "gibt '99.98 €' zurück" },
      ],
    },
    {
      line: 9,
      text: '`formatPrice` geht vom Stack. `renderLine` setzt den Text zusammen und gibt ihn zurück.',
      stack: [
        globalFrame(kb),
        { name: 'renderLine()', vars: [['item', '@keyboard'], ['total', '9998']], note: "gibt 'Keyboard: 99.98 €' zurück" },
      ],
    },
    {
      line: 12,
      text: '`renderLine` geht vom Stack. Erst jetzt wird `console.log` mit dem fertigen String aufgerufen.',
      stack: [globalFrame(kb)],
      log: ['Keyboard: 99.98 €'],
    },
    {
      text: 'Das Skript ist zu Ende, auch der globale Kontext geht. Oben lag immer genau der Aufruf, der gerade lief.',
      stack: [],
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. `→ keyboard` heißt: zeigt auf dasselbe Objekt wie `keyboard`. Im globalen Kontext sind die drei Funktionen weggelassen, ebenso der kurze Eintrag für `console.log` selbst.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Rekursion: dieselbe Funktion mehrmals auf dem Stack                                      */
/* ------------------------------------------------------------------------------------------ */

const recursionCode = `const mice = { products: 3, children: [] };
const input = { products: 2, children: [mice] };
const shop = { products: 1, children: [input] };

function countProducts(category) {
  let total = category.products;
  for (const child of category.children) {
    total += countProducts(child);
  }
  return total;
}
console.log(countProducts(shop));`;

const fnName = 'countProducts()';
// Nur total pro Kontext (Höhe am Handy). Welche Kategorie ein Kontext bearbeitet, sagt der Text;
// von unten nach oben: shop, input, mice. ref bleibt als Dokumentation im Aufruf stehen.
const frame = (_ref: string, total: string, note?: string) => ({
  name: fnName,
  vars: [['total', total]] as [string, string][],
  ...(note ? { note } : {}),
});
const g = { name: 'global' };

export const rekursionKategorien: StepScript = {
  title: 'Eine Funktion, drei Kontexte',
  task: 'Zähle, wie oft `countProducts` gleichzeitig auf dem Stack liegt.',
  code: recursionCode,
  steps: [
    {
      line: [1, 2, 3],
      text: 'Ein kleiner Kategorienbaum: `shop` enthält `input`, `input` enthält `mice`. Jede Ebene hat eigene Produkte.',
      stack: [g],
    },
    {
      line: 12,
      text: '`countProducts(shop)` startet. Der neue Kontext hat sein eigenes `total`, noch ohne Wert (–).',
      stack: [g, frame('@shop', '–')],
    },
    {
      line: 6,
      text: '`total` wird `1`, die Produkte von `shop` selbst. Dann folgt die Schleife über die Unterkategorien.',
      stack: [g, frame('@shop', '1')],
    },
    {
      line: [8, 6],
      text: 'Aufruf mit `input`: neuer Kontext, **neues** `total` mit `2`.',
      stack: [g, frame('@shop', '1'), frame('@input', '2')],
    },
    {
      line: [8, 6],
      text: 'Mit `mice`: dreimal dieselbe Funktion, jede mit eigenem `total`.',
      stack: [g, frame('@shop', '1'), frame('@input', '2'), frame('@mice', '3')],
    },
    {
      line: [7, 10],
      text: '`mice` hat keine Kinder: **Basisfall**, kein neuer Aufruf. Rückgabe `3`.',
      stack: [g, frame('@shop', '1'), frame('@input', '2'), frame('@mice', '3')],
    },
    {
      line: 8,
      text: 'Der oberste Kontext geht. Bei `input` wird `total` zu `2 + 3`, also `5`.',
      stack: [g, frame('@shop', '1'), frame('@input', '5')],
    },
    {
      line: 10,
      text: 'Keine weiteren Kinder: `input` gibt `5` zurück.',
      stack: [g, frame('@shop', '1'), frame('@input', '5', 'gibt 5 zurück')],
    },
    {
      line: 8,
      text: 'Zurück im ersten Aufruf. Sein `total` war die ganze Zeit `1` und wird jetzt `1 + 5`.',
      stack: [g, frame('@shop', '6')],
    },
    {
      line: 10,
      text: 'Auch der erste Aufruf ist fertig und gibt `6` zurück.',
      stack: [g, frame('@shop', '6', 'gibt 6 zurück')],
    },
    {
      line: 12,
      text: 'Der Stack ist wieder so flach wie am Anfang. `console.log` gibt die Summe aus.',
      stack: [g],
      log: ['6'],
    },
    {
      text: 'Ergebnis `6`. Jeder Aufruf hatte seinen eigenen Kontext. Ohne Basisfall würde der Stack immer weiter wachsen.',
      stack: [],
    },
  ],
  run: 'script',
  note: 'Modell: vereinfacht. Jeder Kontext zeigt nur sein `total`; der Parameter `category` (von unten: `shop`, `input`, `mice`) ist weggelassen. Die Schleifenvariable `child` lebt in einem eigenen Block-Scope und ist weggelassen, ebenso die Variablen im globalen Kontext.',
};
