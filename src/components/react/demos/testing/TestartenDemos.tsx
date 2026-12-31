'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-testarten.css';

// Demos zur Lektion „Testarten und Testpyramide“. Die Shop-Funktionen laufen wirklich, mit und ohne Fehler.
// Meldungen wörtlich aus einem Lauf mit Vitest 5.1.2 und TypeScript 7.1.2.

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

type Bug = 'none' | 'typo' | 'boundary' | 'order' | 'button' | 'quantity' | 'noship';

const CART: CartItem[] = [{ id: 2, name: 'Mouse', price: 2600, quantity: 2 }];

/** Baut die Shop-Funktionen, auf Wunsch mit genau einem Fehler. */
function createShop(bug: Bug) {
  const cartTotal = (items: CartItem[]) =>
    items.reduce((sum, i) => {
      if (bug === 'typo') return sum + i.price * Number((i as unknown as { qty?: number }).qty);
      if (bug === 'quantity') return sum + i.price;
      return sum + i.price * i.quantity;
    }, 0);
  const applyDiscount = (total: number, percent: number) => Math.round((total * (100 - percent)) / 100);
  const shippingCost = (total: number): number => ((bug === 'boundary' ? total > 5000 : total >= 5000) ? 0 : 499);
  const real = { cartTotal, applyDiscount, shippingCost };
  const checkoutTotal = (items: CartItem[], percent: number, deps = real) => {
    const sum = deps.cartTotal(items);
    const total = deps.applyDiscount(sum, percent);
    if (bug === 'noship') return total;
    return total + deps.shippingCost(bug === 'order' ? sum : total);
  };
  return { ...real, checkoutTotal };
}

/** Wie expect(received).toBe(expected). Vitest schreibt eine erwartete 0 als +0. */
function toBe(name: string, received: number, expected: number): TestCase {
  if (Object.is(received, expected)) return { name, status: 'pass' };
  return { name, status: 'fail', message: `expected ${received} to be ${expected === 0 ? '+0' : expected}` };
}

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut.';

/* ---------- 1. Welche Testart findet den Fehler? ---------- */

type FindBug = 'none' | 'typo' | 'boundary' | 'order' | 'button';

const BUG_CODE: Record<FindBug, string> = {
  none: `const total = applyDiscount(sum, percent);
return total + shippingCost(total);`,
  typo: `// cartTotal: qty statt quantity
sum + i.price * i.qty`,
  boundary: `// shippingCost: > statt >=
return total > 5000 ? 0 : 499;`,
  order: `// checkoutTotal: sum statt total
return total + shippingCost(sum);`,
  button: `<!-- Dem Knopf fehlt die Klick-Funktion -->
<button type="button">Kaufen</button>`,
};

const BUG_RESULT: Record<FindBug, string> = {
  none: 'Ohne Fehler sind alle Prüfungen grün.',
  typo: 'Fast alle merken es. Die statische Prüfung ist zuerst da: schon beim Tippen im Editor.',
  boundary: 'Nur der Unit-Test prüft genau 50 €. Die anderen Tests rechnen mit 52 € oder 46,80 €.',
  order: 'Jede Funktion für sich stimmt. Erst der Integrationstest rechnet mit Gutschein und Versand zusammen.',
  button: 'Die Rechnung stimmt, aber niemand kann kaufen. Das merkt nur der Test, der den Knopf im Browser drückt.',
};

function runAll(bug: FindBug): TestCase[] {
  const shop = createShop(bug);
  // Nachgestellter Kaufweg: Summe auf der Seite lesen, dann „Kaufen“ drücken
  const shown = `${(shop.checkoutTotal(CART, 0) / 100).toFixed(2).replace('.', ',')} €`;
  const bought = shown === '52,00 €' && bug !== 'button';
  return [
    bug === 'typo'
      ? { name: 'static: no type errors', status: 'fail', message: "Property 'qty' does not exist on type 'CartItem'." }
      : { name: 'static: no type errors', status: 'pass' },
    toBe('unit: adds up price times quantity', shop.cartTotal(CART), 5200),
    toBe('unit: ships free from 50 euros', shop.shippingCost(5000), 0),
    toBe('integration: charges shipping after discount', shop.checkoutTotal(CART, 10), 5179),
    { name: 'e2e: customer can buy two mice', status: bought ? 'pass' : 'fail' },
  ];
}

export function FehlerFindenDemo() {
  const [bug, setBug] = useState<FindBug>('none');
  return (
    <MiniPlayground
      title="Wer findet den Fehler?"
      task="Baue einen Fehler ein. Überlege vorher, welche Prüfung rot wird."
      onReset={() => setBug('none')}
      controls={
        <Select
          label="Fehler im Shop"
          value={bug}
          onChange={setBug}
          options={[
            { value: 'none', label: 'Kein Fehler' },
            { value: 'typo', label: 'Tippfehler im Feldnamen' },
            { value: 'boundary', label: 'Grenze bei 50 € falsch' },
            { value: 'order', label: 'Versand vor dem Rabatt berechnet' },
            { value: 'button', label: 'Knopf „Kaufen“ tut nichts' },
          ]}
        />
      }
      result={BUG_RESULT[bug]}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={BUG_CODE[bug]} label="Die betroffene Stelle" /> },
        {
          label: 'Modell',
          content: (
            <p>
              {MODEL} Die Shop-Funktionen rechnen wirklich. Die statische Prüfung und der Klick im Browser sind nachgestellt.
            </p>
          ),
        },
      ]}
    >
      <TestReport tests={runAll(bug)} label="Alle Prüfungen" />
    </MiniPlayground>
  );
}

/* ---------- 2. Pyramide, Trophy, Honeycomb ---------- */

type Shape = 'pyramid' | 'trophy' | 'honeycomb';

interface Layer {
  name: string;
  /** Breite in Prozent, nur zur Darstellung der Form */
  width: number;
  focus?: boolean;
}

const SHAPES: Record<Shape, { layers: Layer[]; from: string; context: string; result: string }> = {
  pyramid: {
    layers: [
      { name: 'UI', width: 36 },
      { name: 'Service', width: 66 },
      { name: 'Unit', width: 100, focus: true },
    ],
    from: 'Mike Cohn, Buch von 2009',
    context: 'Software allgemein',
    result: 'Viele kleine, schnelle Tests unten, wenige große über die Oberfläche oben.',
  },
  trophy: {
    layers: [
      { name: 'End-to-End', width: 40 },
      { name: 'Integration', width: 100, focus: true },
      { name: 'Unit', width: 52 },
      { name: 'Statisch', width: 72 },
    ],
    from: 'Kent C. Dodds, 2018',
    context: 'JavaScript-Anwendungen',
    result: 'Die statische Prüfung ist das Fundament, die meiste Mühe geht in Integrationstests.',
  },
  honeycomb: {
    layers: [
      { name: 'Integrated', width: 44 },
      { name: 'Integration', width: 100, focus: true },
      { name: 'Implementation Detail', width: 56 },
    ],
    from: 'Spotify, 2018',
    context: 'Microservices',
    result: 'Geprüft wird vor allem der ganze Dienst von außen. „Integrated“ hängt von fremden Systemen ab, davon am besten keine.',
  },
};

export function FormenDemo() {
  const [shape, setShape] = useState<Shape>('pyramid');
  const s = SHAPES[shape];
  return (
    <MiniPlayground
      title="Drei Formen im Vergleich"
      task="Wechsle die Form. Wo liegt jeweils der Schwerpunkt?"
      onReset={() => setShape('pyramid')}
      controls={
        <Segmented
          label="Form"
          value={shape}
          onChange={setShape}
          options={[
            { value: 'pyramid', label: 'Pyramide' },
            { value: 'trophy', label: 'Trophy' },
            { value: 'honeycomb', label: 'Honeycomb' },
          ]}
        />
      }
      result={s.result}
    >
      <ol className="tart-shape" aria-label="Schichten von oben nach unten">
        {s.layers.map((l) => (
          <li key={l.name} className="tart-layer" data-focus={l.focus} style={{ width: `${l.width}%` }}>
            <span>
              {l.name}
              {l.focus && <small>Schwerpunkt</small>}
            </span>
          </li>
        ))}
      </ol>
      <Facts
        items={[
          { label: 'Herkunft', value: s.from },
          { label: 'Gedacht für', value: s.context },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Sociable und solitary ---------- */

type NeighbourBug = 'none' | 'quantity' | 'noship' | 'order';

const FIXED = { cartTotal: () => 5200, applyDiscount: () => 4680, shippingCost: () => 499 };

const NEIGHBOUR_RESULT: Record<NeighbourBug, string> = {
  none: 'Ohne Fehler sind alle drei Tests grün.',
  quantity: 'Der Fehler steckt in einem Nachbarn. Der sociable Test wird mit rot, der solitary Test nicht.',
  noship: 'Der Fehler steckt in checkoutTotal selbst. Beide Tests der Kasse finden ihn.',
  order: 'Der feste Wert 499 kommt bei jedem Betrag zurück. Deshalb übersieht der solitary Test den Fehler.',
};

const TEST_CODE = `// sociable: echte Nachbarn
checkoutTotal(cart, 10)

// solitary: feste Werte statt Nachbarn
checkoutTotal(cart, 10, {
  cartTotal: () => 5200,
  applyDiscount: () => 4680,
  shippingCost: () => 499,
})`;

export function NachbarnDemo() {
  const [bug, setBug] = useState<NeighbourBug>('none');
  const shop = createShop(bug);
  return (
    <MiniPlayground
      title="Sociable oder solitary?"
      task="Baue einen Fehler ein und vergleiche die beiden Tests der Kasse."
      onReset={() => setBug('none')}
      controls={
        <Select
          label="Fehler"
          value={bug}
          onChange={setBug}
          options={[
            { value: 'none', label: 'Kein Fehler' },
            { value: 'quantity', label: 'cartTotal vergisst die Menge' },
            { value: 'noship', label: 'Kasse vergisst den Versand' },
            { value: 'order', label: 'Falscher Betrag an shippingCost' },
          ]}
        />
      }
      result={NEIGHBOUR_RESULT[bug]}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={TEST_CODE} label="Die beiden Aufrufe" /> },
        { label: 'Modell', content: <p>{MODEL}</p> },
      ]}
    >
      <TestReport
        label="Tests der Kasse"
        tests={[
          toBe('cartTotal: adds up price times quantity', shop.cartTotal(CART), 5200),
          toBe('checkoutTotal, sociable', shop.checkoutTotal(CART, 10), 5179),
          toBe('checkoutTotal, solitary', shop.checkoutTotal(CART, 10, FIXED), 5179),
        ]}
      />
    </MiniPlayground>
  );
}
