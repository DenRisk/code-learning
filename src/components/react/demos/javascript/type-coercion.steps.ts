import type { StepScript } from '@/components/react/code-stepper/types';

// Schrittfolgen für javascript/type-coercion.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.

/* ------------------------------------------------------------------------------------------ */
/* 1. valueOf oder toString? Der Hint entscheidet                                              */
/* ------------------------------------------------------------------------------------------ */

const ordinaryCode = `const cart = {
  valueOf() {
    console.log('valueOf');
    return 4999;
  },
  toString() {
    console.log('toString');
    return 'Cart';
  },
};
console.log(+cart);
console.log(\`\${cart}\`);
console.log(cart + '');`;

const cartObj = '{…}';

export const ordinaryToPrimitive: StepScript = {
  title: 'valueOf oder toString?',
  task: 'Drei Ausdrücke, dasselbe Objekt. Welche Methode ruft JavaScript jeweils zuerst auf?',
  code: ordinaryCode,
  steps: [
    {
      text: 'Achte auf die Konsole. Jede Methode schreibt ihren Namen hinein, bevor sie etwas zurückgibt.',
      stack: [{ name: 'global' }],
    },
    {
      line: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      text: '`cart` ist ein normales Objekt mit eigenem `valueOf` und `toString`. Noch wird nichts umgewandelt.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }],
    },
    {
      line: [11, 3],
      text: '`+cart` braucht eine Zahl: Hint `\'number\'`. Dann fragt JavaScript **zuerst** `valueOf`.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }, { name: 'valueOf()', note: "Hint 'number'" }],
      log: ['valueOf'],
    },
    {
      line: [4, 11],
      text: '`4999` ist primitiv. Damit ist die Umwandlung fertig, `toString` wird gar nicht gefragt.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }],
      log: ['4999'],
    },
    {
      line: [12, 7],
      text: 'Ein Template Literal braucht einen String: Hint `\'string\'`. Jetzt kommt `toString` **zuerst**.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }, { name: 'toString()', note: "Hint 'string'" }],
      log: ['toString'],
    },
    {
      line: [8, 12],
      text: '`toString` liefert `\'Cart\'`, einen String. `valueOf` bleibt diesmal unberührt.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }],
      log: ['Cart'],
    },
    {
      line: [13, 3],
      text: '`+` kann addieren oder verketten, daher Hint `\'default\'`. Der wirkt bei Objekten wie `\'number\'`.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }, { name: 'valueOf()', note: "Hint 'default'" }],
      log: ['valueOf'],
    },
    {
      line: [4, 13],
      text: '`4999` plus der String `\'\'` wird verkettet: `\'4999\'`. Die Konsole zeigt Strings ohne Anführungszeichen.',
      stack: [{ name: 'global', vars: [['cart', cartObj]] }],
      log: ['4999'],
    },
    {
      text: "Ergebnis: Der Hint bestimmt die Reihenfolge. Bei `'string'` zuerst `toString`, sonst zuerst `valueOf`.",
      stack: [{ name: 'global', vars: [['cart', cartObj]] }],
    },
  ],
  note: 'Modell: vereinfacht. ToPrimitive ist eine interne Operation der Spezifikation, kein eigener Eintrag im Call Stack. Sichtbar sind nur die Methoden, die sie aufruft.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Symbol.toPrimitive bekommt den Hint als Argument                                         */
/* ------------------------------------------------------------------------------------------ */

const symbolCode = `const price = {
  [Symbol.toPrimitive](hint) {
    console.log(hint);
    if (hint === 'string') {
      return '49,99 €';
    }
    return 4999;
  },
};
console.log(+price);
console.log(\`\${price}\`);
console.log(price + 1);
console.log(price == 4999);`;

const priceObj = '{…}';
const frame = (hint: string) => ({ name: '[Symbol.toPrimitive]()', vars: [['hint', `'${hint}'`]] as [string, string][] });

export const symbolToPrimitive: StepScript = {
  title: 'Symbol.toPrimitive sieht den Hint',
  task: 'Eine Methode für alle Fälle. Welchen Hint bekommt sie bei jedem Ausdruck?',
  code: symbolCode,
  steps: [
    {
      text: 'Achte auf `hint`. Diesmal gibt es nur eine Methode, und sie bekommt den Hint als Argument.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }],
    },
    {
      line: [10, 3],
      text: '`+price` will eine Zahl. JavaScript ruft `price[Symbol.toPrimitive](\'number\')` auf.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }, frame('number')],
      log: ['number'],
    },
    {
      line: [7, 10],
      text: 'Kein `\'string\'`, also gibt die Methode `4999` zurück. Ausgabe `4999`.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }],
      log: ['4999'],
    },
    {
      line: [11, 3],
      text: 'Das Template Literal will einen String: Hint `\'string\'`.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }, frame('string')],
      log: ['string'],
    },
    {
      line: [5, 11],
      text: 'Jetzt kommt der formatierte Preis `\'49,99 €\'` zurück.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }],
      log: ['49,99 €'],
    },
    {
      line: [12, 3],
      text: '`+` weiß nicht, ob addiert oder verkettet wird: Hint `\'default\'`.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }, frame('default')],
      log: ['default'],
    },
    {
      line: [7, 12],
      text: '`4999` kommt zurück, rechts steht die Zahl `1`. Beides Zahlen, also wird addiert: `5000`.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }],
      log: ['5000'],
    },
    {
      line: [13, 3],
      text: '`==` zwischen Objekt und Zahl macht das Objekt primitiv, ebenfalls mit Hint `\'default\'`.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }, frame('default')],
      log: ['default'],
    },
    {
      line: [7, 13],
      text: '`4999 == 4999` ist `true`. Die Regeln von `==` erklärt die nächste Lektion.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }],
      log: ['true'],
    },
    {
      text: 'Ergebnis: `Symbol.toPrimitive` hat Vorrang vor `valueOf` und `toString` und sieht den Hint direkt.',
      stack: [{ name: 'global', vars: [['price', priceObj]] }],
    },
  ],
  note: 'Modell: vereinfacht. ToPrimitive selbst erscheint nicht im Call Stack. Gibt die Methode ein Objekt zurück, wirft JavaScript einen TypeError.',
};
