import type { StepChain, StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/prototypen-vererbung.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Beide zeigen nur das Panel „Prototype Chain“ (plus Konsole), damit jeder Schritt am Handy kurz bleibt.
// Object.prototype hat zwölf eigene Eigenschaften (Node.js 24); gezeigt werden nur die, um die es geht.

type Props = [string, string][];

/* ------------------------------------------------------------------------------------------ */
/* 1. Property Lookup: eigene Eigenschaft, Prototyp, Object.prototype, nirgends                 */
/* ------------------------------------------------------------------------------------------ */

const lookupCode = `const productBase = { currency: 'EUR' };
const keyboard = Object.create(productBase);
keyboard.name = 'Keyboard';
console.log(keyboard.name, keyboard.currency);
console.log(typeof keyboard.toString);
console.log(keyboard.color);`;

const baseProps: Props = [['currency', "'EUR'"]];
const objectProtoProps: Props = [['toString', 'ƒ']];

/** Kette keyboard → productBase → Object.prototype → null; active = Index des hervorgehobenen Glieds */
const lookupChain = (ownProps: Props, active?: number): StepChain => ({
  caption: 'Prototype Chain von keyboard',
  items: [
    { label: 'keyboard', props: ownProps, active: active === 0 },
    { label: 'productBase', props: baseProps, active: active === 1 },
    { label: 'Object.prototype', props: objectProtoProps, active: active === 2 },
  ],
  end: 'null',
});
const withName: Props = [['name', "'Keyboard'"]];

export const eigenschaftSuchen: StepScript = {
  title: 'Eine Eigenschaft suchen',
  task: 'Achte darauf, in welchem Glied jede Suche endet.',
  code: lookupCode,
  steps: [
    {
      line: 1,
      text: 'Ein Objekt-Literal. Sein Prototyp ist automatisch `Object.prototype`.',
      chain: {
        caption: 'Prototype Chain von productBase',
        items: [
          { label: 'productBase', props: baseProps },
          { label: 'Object.prototype', props: objectProtoProps },
        ],
        end: 'null',
      },
    },
    {
      line: 2,
      text: '`Object.create` legt ein **leeres** Objekt mit Prototyp `productBase` an.',
      chain: lookupChain([]),
    },
    {
      line: 3,
      text: 'Die Zuweisung legt `name` als **eigene** Eigenschaft an.',
      chain: lookupChain(withName),
    },
    {
      line: 4,
      text: '`name` steht in `keyboard` selbst. Die Suche endet im ersten Glied.',
      chain: lookupChain(withName, 0),
    },
    {
      line: 4,
      text: '`currency` fehlt in `keyboard`. Weiter über `[[Prototype]]`: gefunden in `productBase`.',
      chain: lookupChain(withName, 1),
      log: ['Keyboard EUR'],
    },
    {
      line: 5,
      text: '`toString` steht erst in `Object.prototype`, zwei Glieder höher.',
      chain: lookupChain(withName, 2),
      log: ['function'],
    },
    {
      line: 6,
      text: '`color` steht nirgends. Bei `null` endet die Suche: `undefined`, kein Fehler.',
      chain: lookupChain(withName),
      log: ['undefined'],
    },
    {
      text: 'Lookup: erst das Objekt, dann Glied für Glied nach oben bis `null`.',
    },
  ],
  run: 'script',
  note: 'Modell: Object.prototype hat zwölf eigene Eigenschaften, gezeigt ist nur toString. Die Kette besteht aus Verweisen auf echte Objekte, nichts wird kopiert.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. Shadowing: eine eigene Eigenschaft überdeckt die geerbte                                   */
/* ------------------------------------------------------------------------------------------ */

const shadowCode = `const productBase = { currency: 'EUR' };
const keyboard = Object.create(productBase);
const mouse = Object.create(productBase);
keyboard.currency = 'USD';
console.log(keyboard.currency, mouse.currency);
console.log(Object.hasOwn(keyboard, 'currency'));
delete keyboard.currency;
console.log(keyboard.currency);`;

const shadowChain = (who: 'keyboard' | 'mouse', own: Props, active?: number): StepChain => ({
  caption: `Prototype Chain von ${who}`,
  items: [
    { label: who, props: own, active: active === 0 },
    { label: 'productBase', props: [['currency', "'EUR'"]], active: active === 1 },
  ],
  end: 'Object.prototype → null',
});
const usd: Props = [['currency', "'USD'"]];

export const eigenschaftUeberdecken: StepScript = {
  title: 'Shadowing: überdecken',
  task: 'Achte darauf, wo die Zuweisung schreibt.',
  code: shadowCode,
  steps: [
    {
      line: [1, 2, 3],
      text: '`keyboard` und `mouse` sind leer und teilen sich **einen** Prototyp.',
      chain: shadowChain('keyboard', []),
    },
    {
      line: 4,
      text: 'Die Zuweisung schreibt in `keyboard` selbst. `productBase` bleibt bei `EUR`.',
      chain: shadowChain('keyboard', usd),
    },
    {
      line: 5,
      text: 'Die Suche findet das eigene `currency` zuerst und hört auf: `USD`.',
      chain: shadowChain('keyboard', usd, 0),
    },
    {
      line: 5,
      text: '`mouse` hat kein eigenes `currency`. Die Suche endet in `productBase`: `EUR`.',
      chain: shadowChain('mouse', [], 1),
      log: ['USD EUR'],
    },
    {
      line: 6,
      text: '`Object.hasOwn` prüft nur das Objekt selbst: `true`.',
      chain: shadowChain('keyboard', usd, 0),
      log: ['true'],
    },
    {
      line: 7,
      text: '`delete` entfernt nur die eigene Eigenschaft.',
      chain: shadowChain('keyboard', []),
    },
    {
      line: 8,
      text: 'Nichts überdeckt mehr den geerbten Wert: `EUR`.',
      chain: shadowChain('keyboard', [], 1),
      log: ['EUR'],
    },
    {
      text: 'Shadowing: Die eigene Eigenschaft gewinnt, weil die Suche beim ersten Treffer stoppt.',
    },
  ],
  run: 'script',
  note: 'Modell: Object.prototype steht nur als Text am Ende der Kette. Ab Zeile 5 wechselt die Anzeige kurz zur Kette von mouse; productBase ist dasselbe Objekt.',
};
