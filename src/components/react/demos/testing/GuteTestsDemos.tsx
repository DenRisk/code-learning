'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-gute-tests.css';

// Drei kleine Demos zur Lektion „Was einen guten Test ausmacht“.
// Grün und Rot entstehen aus den echten Funktionen. Die Meldungen stammen aus einem Lauf mit Vitest 5.1.2.

type CartItem = { id: number; name: string; price: number; quantity: number };

const cartTotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
/** Bewusst falsch: Die Menge fehlt. */
const cartTotalBroken = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price, 0);

const MOUSE: CartItem = { id: 1, name: 'Mouse', price: 2990, quantity: 2 };
const KEYBOARD: CartItem = { id: 2, name: 'Keyboard', price: 4990, quantity: 1 };

/** Vitest schreibt 0 in dieser Meldung als +0 */
const show = (n: number) => (Object.is(n, 0) ? '+0' : String(n));

function checkToBe(name: string, received: number, expected: number): TestCase {
  if (Object.is(received, expected)) return { name, status: 'pass' };
  return { name, status: 'fail', message: `expected ${show(received)} to be ${show(expected)}` };
}

const MODEL = <span className="tgt-note">Vereinfachtes Modell: Die Testanzeige ist nachgebaut.</span>;

/* ---------- 1. Umbau oder Fehler ---------- */

type Total = (items: CartItem[]) => number;

class ArrayCart {
  readonly items: CartItem[] = [];
  constructor(private readonly sum: Total) {}
  add(item: CartItem) {
    this.items.push(item);
  }
  total() {
    return this.sum(this.items);
  }
}

class MapCart {
  readonly items = new Map<number, CartItem>();
  constructor(private readonly sum: Total) {}
  add(item: CartItem) {
    const quantity = (this.items.get(item.id)?.quantity ?? 0) + item.quantity;
    this.items.set(item.id, { ...item, quantity });
  }
  total() {
    return this.sum([...this.items.values()]);
  }
}

function runCartTests(rebuilt: boolean, broken: boolean): TestCase[] {
  const sum = broken ? cartTotalBroken : cartTotal;
  const cart = rebuilt ? new MapCart(sum) : new ArrayCart(sum);
  cart.add(MOUSE);
  cart.add(KEYBOARD);
  const items: unknown = cart.items;
  const sameArray = Array.isArray(items) && items.length === 2 && items[0] === MOUSE && items[1] === KEYBOARD;
  return [
    sameArray
      ? { name: 'stores the items in an array', status: 'pass' }
      : { name: 'stores the items in an array', status: 'fail', message: 'expected Map{ 1 => { id: 1, …(3) }, …(1) } to deeply equal [ Array(2) ]' },
    checkToBe('adds up all items', cart.total(), 10970),
  ];
}

const cartCode = (rebuilt: boolean, broken: boolean) => {
  const sum = broken ? 'sum + i.price' : 'sum + i.price * i.quantity';
  return rebuilt
    ? `class Cart {
  private items = new Map<number, CartItem>();

  add(item: CartItem) {
    const old = this.items.get(item.id);
    const quantity =
      (old?.quantity ?? 0) + item.quantity;
    this.items.set(item.id, { ...item, quantity });
  }
  total() {
    return [...this.items.values()].reduce(
      (sum, i) => ${sum}, 0,
    );
  }
}`
    : `class Cart {
  private items: CartItem[] = [];

  add(item: CartItem) {
    this.items.push(item);
  }
  total() {
    return this.items.reduce(
      (sum, i) => ${sum}, 0,
    );
  }
}`;
};

const CART_TESTS = `test('stores the items in an array', () => {
  const cart = new Cart();
  cart.add(mouse);
  cart.add(keyboard);
  expect(cart['items']).toEqual([mouse, keyboard]);
});

test('adds up all items', () => {
  const cart = new Cart();
  cart.add(mouse); // 2 Stück zu 29,90 €
  cart.add(keyboard); // 1 Stück zu 49,90 €
  expect(cart.total()).toBe(10970);
});`;

export function UmbauDemo() {
  const [rebuilt, setRebuilt] = useState(false);
  const [broken, setBroken] = useState(false);
  return (
    <MiniPlayground
      title="Umbau oder Fehler?"
      task="Schalte erst nur den Umbau ein, danach nur den Fehler. Welcher Test wird rot?"
      onReset={() => {
        setRebuilt(false);
        setBroken(false);
      }}
      controls={
        <>
          <Toggle label="Umbau: Map statt Array" hint="Die Summe bleibt richtig" checked={rebuilt} onChange={setRebuilt} />
          <Toggle label="Fehler: Menge vergessen" hint="Die Summe wird falsch" checked={broken} onChange={setBroken} />
        </>
      }
      result={
        <>
          {!rebuilt && !broken && <>Alles stimmt, beide Tests sind grün.</>}
          {rebuilt && !broken && <>Fehlalarm: Der Kunde merkt vom Umbau nichts, der Test auf das Array wird trotzdem rot.</>}
          {!rebuilt && broken && <>Der Kunde sieht eine falsche Summe. Nur der Test auf das Verhalten merkt es.</>}
          {rebuilt && broken && <>Beide sind rot, aber nur der zweite Test nennt das echte Problem.</>}
          {MODEL}
        </>
      }
      details={[
        { label: 'Cart', content: <MiniCode lang="text" code={cartCode(rebuilt, broken)} label="Aktueller Warenkorb" /> },
        { label: 'Tests', content: <MiniCode lang="text" code={CART_TESTS} label="Die beiden Tests" /> },
      ]}
    >
      <TestReport file="cart.test.ts" tests={runCartTests(rebuilt, broken)} />
    </MiniPlayground>
  );
}

/* ---------- 2. Ein Test oder zwei ---------- */

type Split = 'one' | 'two';

const applyDiscount = (total: number, percent: number) => Math.round((total * (100 - percent)) / 100);
/** Bewusst falsch: zieht Cent statt Prozent ab */
const applyDiscountBroken = (total: number, percent: number) => total - percent;
const shippingCost = (total: number) => (total >= 5000 ? 0 : 499);
/** Bewusst falsch: Genau 50 € kosten Versand */
const shippingCostBroken = (total: number) => (total > 5000 ? 0 : 499);

const ONE_TEST = `test('prices work', () => {
  expect(applyDiscount(10000, 20)).toBe(8000);
  expect(shippingCost(5000)).toBe(0);
});`;

const TWO_TESTS = `test('takes 20 percent off', () => {
  expect(applyDiscount(10000, 20)).toBe(8000);
});

test('ships for free from 50 euros', () => {
  expect(shippingCost(5000)).toBe(0);
});`;

export function EinGrundDemo() {
  const [split, setSplit] = useState<Split>('one');
  const [discountBug, setDiscountBug] = useState(true);
  const [shippingBug, setShippingBug] = useState(true);

  const discount = checkToBe('takes 20 percent off', (discountBug ? applyDiscountBroken : applyDiscount)(10000, 20), 8000);
  const shipping = checkToBe('ships for free from 50 euros', (shippingBug ? shippingCostBroken : shippingCost)(5000), 0);
  // Ein gescheitertes expect wirft: Der Rest des Tests läuft nicht mehr
  const first = discount.status === 'fail' ? discount : shipping;
  const tests = split === 'one' ? [{ ...first, name: 'prices work' }] : [discount, shipping];
  const bugs = Number(discountBug) + Number(shippingBug);

  return (
    <MiniPlayground
      title="Ein Test oder zwei?"
      task="Beide Fehler sind eingebaut. Wie viele davon zeigt dir der Testlauf?"
      onReset={() => {
        setSplit('one');
        setDiscountBug(true);
        setShippingBug(true);
      }}
      controls={
        <>
          <Segmented
            label="Aufteilung"
            value={split}
            onChange={setSplit}
            options={[
              { value: 'one', label: 'Ein Test' },
              { value: 'two', label: 'Zwei Tests' },
            ]}
          />
          <Toggle label="Fehler beim Rabatt" checked={discountBug} onChange={setDiscountBug} />
          <Toggle label="Fehler beim Versand" checked={shippingBug} onChange={setShippingBug} />
        </>
      }
      result={
        <>
          {bugs === 0 && <>Ohne Fehler ist alles grün. Der Unterschied zeigt sich erst bei Rot.</>}
          {bugs === 2 && split === 'one' && <>Du siehst nur den Rabatt. Der Test bricht dort ab, der Versand wird nie geprüft.</>}
          {bugs === 1 && split === 'one' && <>Der Name „prices work“ verrät nicht, ob Rabatt oder Versand kaputt ist.</>}
          {bugs > 0 && split === 'two' && <>Jeder Fehler hat seine eigene rote Zeile, und der Name sagt, was nicht mehr stimmt.</>}
          {MODEL}
        </>
      }
      details={[{ label: 'Tests', content: <MiniCode lang="text" code={split === 'one' ? ONE_TEST : TWO_TESTS} label="Aktuelle Aufteilung" /> }]}
    >
      <TestReport file="prices.test.ts" tests={tests} />
    </MiniPlayground>
  );
}

/* ---------- 3. KI-Tests auf die Probe stellen ---------- */

type Code = 'ok' | 'border' | 'free';

const VERSIONS: Record<Code, { line: string; run: (total: number) => number }> = {
  ok: { line: 'return total >= 5000 ? 0 : 499;', run: shippingCost },
  border: { line: 'return total > 5000 ? 0 : 499;', run: shippingCostBroken },
  free: { line: 'return 0;', run: () => 0 },
};

const AI_TESTS = `test('should work correctly', () => {
  expect(shippingCost(5000)).toBeDefined();
});

test('returns the mocked cost', () => {
  const shippingCost = vi.fn(() => 0);
  expect(shippingCost()).toBe(0);
});

test('ships for free from 50 euros', () => {
  expect(shippingCost(5000)).toBe(0);
});

test('charges shipping below 50 euros', () => {
  expect(shippingCost(4999)).toBe(499);
});`;

function runAiTests(cost: (total: number) => number): TestCase[] {
  const mocked = () => 0;
  return [
    { name: 'should work correctly', status: cost(5000) !== undefined ? 'pass' : 'fail' },
    checkToBe('returns the mocked cost', mocked(), 0),
    checkToBe('ships for free from 50 euros', cost(5000), 0),
    checkToBe('charges shipping below 50 euros', cost(4999), 499),
  ];
}

export function KiTestsDemo() {
  const [code, setCode] = useState<Code>('ok');
  return (
    <MiniPlayground
      title="Welcher Test passt auf?"
      task="Baue nacheinander beide Fehler ein. Welche Tests bleiben immer grün?"
      onReset={() => setCode('ok')}
      controls={
        <Segmented
          label="Code in shippingCost"
          value={code}
          onChange={setCode}
          options={[
            { value: 'ok', label: 'Richtig' },
            { value: 'border', label: '> statt >=' },
            { value: 'free', label: 'Immer 0' },
          ]}
        />
      }
      result={
        <>
          {code === 'ok' && <>Vier grüne Tests. Welche davon etwas taugen, siehst du so noch nicht.</>}
          {code === 'border' && <>Genau 50 € kosten jetzt Versand. Nur der Test auf die Grenze merkt es.</>}
          {code === 'free' && <>Versand ist immer kostenlos. Die ersten beiden Tests merken wieder nichts.</>}
          {MODEL}
        </>
      }
      details={[{ label: 'Tests', content: <MiniCode lang="text" code={AI_TESTS} label="Die vier Tests" /> }]}
    >
      <p className="tgt-code">
        <code>{VERSIONS[code].line}</code>
      </p>
      <TestReport file="shipping.test.ts" tests={runAiTests(VERSIONS[code].run)} />
    </MiniPlayground>
  );
}
