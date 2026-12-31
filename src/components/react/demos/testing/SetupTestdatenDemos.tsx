'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-setup-testdaten.css';

// Drei Demos zur Lektion „Aufräumen und Testdaten“. Die Tests laufen hier wirklich mit einem kleinen
// Ersatz für den Testlauf, die Meldungen stammen wörtlich (gekürzt) aus einem Lauf mit Vitest 5.1.2.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

const cartTotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);

const MUGS: CartItem = { id: 1, name: 'Mug', price: 1299, quantity: 2 };

interface DemoTest {
  name: string;
  /** Wirft bei Rot, wie ein Matcher */
  run: () => void;
}

/** Führt die Tests nacheinander aus. afterEach läuft auch nach einem roten Test. */
function runTests(tests: DemoTest[], hooks: { beforeEach?: () => void; afterEach?: () => void } = {}): TestCase[] {
  return tests.map(({ name, run }) => {
    let message: string | undefined;
    try {
      hooks.beforeEach?.();
      run();
    } catch (error) {
      message = (error as Error).message;
    }
    hooks.afterEach?.();
    return { name, status: message === undefined ? 'pass' : 'fail', message };
  });
}

/* ---------- 1. Zwei Tests, ein Warenkorb ---------- */

class Cart {
  private items: CartItem[] = [];
  add(item: CartItem) {
    this.items.push(item);
  }
  clear() {
    this.items = [];
  }
  total() {
    return cartTotal(this.items);
  }
}

const filledCart = () => {
  const cart = new Cart();
  cart.add(MUGS);
  return cart;
};

/** Vitest schreibt eine erhaltene 0 als +0 */
function expectNumber(received: number, expected: number) {
  if (!Object.is(received, expected)) throw new Error(`expected ${received === 0 ? '+0' : received} to be ${expected}`);
}

type Order = 'total' | 'clear';

function runCartTests(first: Order, fresh: boolean): TestCase[] {
  let cart = filledCart();
  const total: DemoTest = { name: 'adds up the items', run: () => expectNumber(cart.total(), 2598) };
  const clear: DemoTest = {
    name: 'empties the cart',
    run: () => {
      cart.clear();
      expectNumber(cart.total(), 0);
    },
  };
  return runTests(first === 'total' ? [total, clear] : [clear, total], {
    beforeEach: fresh
      ? () => {
          cart = filledCart();
        }
      : undefined,
  });
}

const cartCode = (first: Order, fresh: boolean) => {
  const setup = fresh
    ? `let cart: Cart;

beforeEach(() => {
  cart = new Cart();
  cart.add(mugs);
});`
    : `const cart = new Cart();
cart.add(mugs);`;
  const total = `test('adds up the items', () => {
  expect(cart.total()).toBe(2598);
});`;
  const clear = `test('empties the cart', () => {
  cart.clear();
  expect(cart.total()).toBe(0);
});`;
  return [setup, ...(first === 'total' ? [total, clear] : [clear, total])].join('\n\n');
};

export function ReihenfolgeDemo() {
  const [first, setFirst] = useState<Order>('total');
  const [fresh, setFresh] = useState(false);
  let text: ReactNode;
  if (fresh) text = <>Jeder Test bekommt einen neuen Korb mit zwei Tassen. Die Reihenfolge ist egal.</>;
  else if (first === 'total') text = <>Beide grün, aber nur zufällig: Der Test, der den Korb leert, läuft als letzter.</>;
  else text = <>Der erste Test leert den Korb. Der zweite rechnet mit demselben Korb und findet nichts mehr.</>;
  return (
    <MiniPlayground
      title="Zwei Tests, ein Warenkorb"
      task="Lass zuerst den Test laufen, der den Korb leert."
      onReset={() => {
        setFirst('total');
        setFresh(false);
      }}
      controls={
        <>
          <Segmented
            label="Zuerst läuft"
            value={first}
            options={[
              { value: 'total', label: 'adds up' },
              { value: 'clear', label: 'empties' },
            ]}
            onChange={setFirst}
          />
          <Toggle label="Neuer Korb in beforeEach" checked={fresh} onChange={setFresh} />
        </>
      }
      result={text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={cartCode(first, fresh)} label="cart.test.ts" /> },
        { label: 'Hinweis', content: <p className="tsd-note">{MODEL}</p> },
      ]}
    >
      <TestReport tests={runCartTests(first, fresh)} file="cart.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Reihenfolge der Hooks ---------- */

type HookKind = 'beforeAll' | 'beforeEach' | 'afterEach' | 'afterAll';

interface Block {
  /** Hook-Art → Zeile im Code */
  hooks: Partial<Record<HookKind, number>>;
  /** Zeilen der Tests */
  tests: number[];
  children: Block[];
}

const HOOK_LINES = [
  'beforeAll(openShop);',
  'beforeEach(createCart);',
  'afterEach(clearCart);',
  'afterAll(closeShop);',
  "test('adds up the items');",
  "describe('with a coupon', () => {",
  '  beforeEach(addCoupon);',
  '  afterEach(removeCoupon);',
  "  test('takes 10 percent off');",
  '});',
];

const FILE: Block = {
  hooks: { beforeAll: 0, beforeEach: 1, afterEach: 2, afterAll: 3 },
  tests: [4],
  children: [{ hooks: { beforeEach: 6, afterEach: 7 }, tests: [8], children: [] }],
};

const line = (n: number | undefined) => (n === undefined ? [] : [n]);

/** Reihenfolge wie in Vitest: Aufbau von außen nach innen, Abbau von innen nach außen */
function schedule(block: Block, outer: Block[] = []): number[] {
  const path = [...outer, block];
  return [
    ...line(block.hooks.beforeAll),
    ...block.tests.flatMap((t) => [
      ...path.flatMap((b) => line(b.hooks.beforeEach)),
      t,
      ...[...path].reverse().flatMap((b) => line(b.hooks.afterEach)),
    ]),
    ...block.children.flatMap((c) => schedule(c, path)),
    ...line(block.hooks.afterAll),
  ];
}

const STEPS = schedule(FILE);

const STEP_TEXT = [
  'Einmal vor allen Tests: Der Shop wird geöffnet.',
  'Der erste Test steht außen, also läuft nur der äußere beforeEach.',
  'Der erste Test läuft mit einem frischen Korb.',
  'Nach dem Test räumt der äußere afterEach auf.',
  'Auch für den Test im describe läuft zuerst der äußere beforeEach.',
  'Dann der innere: Der Gutschein kommt in den Korb.',
  'Jetzt läuft der Test im describe. Korb und Gutschein sind da.',
  'Abbau rückwärts: Zuerst räumt der innere afterEach auf.',
  'Dann der äußere. Zuletzt aufräumen darf, wer zuerst aufgebaut hat.',
  'Einmal nach allen Tests: Der Shop wird geschlossen.',
];

export function HookReihenfolgeDemo() {
  const [step, setStep] = useState(0);
  const current = step > 0 ? STEPS[step - 1] : -1;
  const last = STEPS.length;
  return (
    <MiniPlayground
      title="Welche Zeile läuft als Nächstes?"
      task="Rate vor jedem Tippen. Rechts steht, wann die Zeile lief."
      onReset={() => setStep(0)}
      controls={
        <div className="tsd-steps">
          <button type="button" className="tsd-btn" aria-disabled={step === 0} onClick={() => setStep(Math.max(0, step - 1))}>
            Zurück
          </button>
          <button type="button" className="tsd-btn" aria-disabled={step === last} onClick={() => setStep(Math.min(last, step + 1))}>
            Weiter
          </button>
        </div>
      }
      result={step === 0 ? <>Noch läuft nichts. Welche Zeile ist die erste?</> : <>{`Schritt ${step} von ${last}: ${STEP_TEXT[step - 1]}`}</>}
      details={[{ label: 'Hinweis', content: <p className="tsd-note">Vereinfachtes Modell: Der Ablauf ist nachgebaut, die Reihenfolge ist die von Vitest. Der Inhalt der Tests ist weggelassen.</p> }]}
    >
      <ol className="tsd-code" aria-label="Testdatei">
        {HOOK_LINES.map((text, i) => {
          const runs = STEPS.slice(0, step).flatMap((l, n) => (l === i ? [n + 1] : []));
          return (
            <li key={text} className="tsd-line" data-on={current === i} aria-current={current === i ? 'step' : undefined}>
              <span className="tsd-mark" aria-hidden="true">
                {current === i ? '›' : ''}
              </span>
              <span>{text}</span>
              <span className="tsd-nums">
                {runs.length > 0 && <span className="sr-only">lief als Schritt </span>}
                {runs.join(', ')}
              </span>
            </li>
          );
        })}
      </ol>
    </MiniPlayground>
  );
}

/* ---------- 3. Wo steht das Aufräumen? ---------- */

type Place = 'end' | 'hook';

function runStoreTests(place: Place, bug: boolean): TestCase[] {
  const carts = new Map<string, CartItem[]>();
  const cartStore = {
    save(user: string, items: CartItem[]) {
      carts.set(user, bug ? items.map((i) => ({ ...i, quantity: 1 })) : items);
    },
    load: (user: string) => carts.get(user) ?? [],
    clear: () => carts.clear(),
  };
  return runTests(
    [
      {
        name: 'saves the cart',
        run: () => {
          cartStore.save('ada', [MUGS]);
          expectNumber(cartTotal(cartStore.load('ada')), 2598);
          if (place === 'end') cartStore.clear();
        },
      },
      {
        name: 'returns an empty cart for new users',
        run: () => {
          if (cartStore.load('ada').length > 0) throw new Error("expected [ { id: 1, name: 'Mug', …(2) } ] to deeply equal []");
        },
      },
    ],
    { afterEach: place === 'hook' ? () => cartStore.clear() : undefined },
  );
}

const storeCode = (place: Place) => `${place === 'hook' ? `afterEach(() => {
  cartStore.clear();
});

` : ''}test('saves the cart', () => {
  cartStore.save('ada', [mugs]);
  expect(cartTotal(cartStore.load('ada')))
    .toBe(2598);${place === 'end' ? '\n  cartStore.clear();' : ''}
});

test('returns an empty cart for new users', () => {
  expect(cartStore.load('ada')).toEqual([]);
});`;

export function AufraeumenDemo() {
  const [place, setPlace] = useState<Place>('end');
  const [bug, setBug] = useState(false);
  let text: ReactNode;
  if (!bug) text = <>Alles grün. Solange nichts scheitert, sieht man keinen Unterschied.</>;
  else if (place === 'end') text = <>Ein Fehler, zwei rote Tests. Der erste bricht vor dem Aufräumen ab, der zweite findet den alten Korb.</>;
  else text = <>Ein Fehler, ein roter Test. afterEach hat trotz Rot aufgeräumt.</>;
  return (
    <MiniPlayground
      title="Wo steht das Aufräumen?"
      task="Baue den Fehler ein und verschiebe dann das Aufräumen."
      onReset={() => {
        setPlace('end');
        setBug(false);
      }}
      controls={
        <>
          <Segmented
            label="cartStore.clear() steht"
            value={place}
            options={[
              { value: 'end', label: 'am Testende' },
              { value: 'hook', label: 'in afterEach' },
            ]}
            onChange={setPlace}
          />
          <Toggle label="Fehler: save vergisst die Menge" checked={bug} onChange={setBug} />
        </>
      }
      result={text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={storeCode(place)} label="cart-store.test.ts" /> },
        { label: 'Hinweis', content: <p className="tsd-note">{MODEL}</p> },
      ]}
    >
      <TestReport tests={runStoreTests(place, bug)} file="cart-store.test.ts" />
    </MiniPlayground>
  );
}
