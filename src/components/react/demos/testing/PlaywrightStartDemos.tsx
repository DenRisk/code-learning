'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-playwright-start.css';

// Zwei Demos zur Lektion „Der erste End-to-End-Test“. Ein kleiner Shop im Speicher spielt die Befehle nach,
// die Summen rechnen die echten Shop-Funktionen aus. Die Meldungen stammen wörtlich (gekürzt) aus einem Lauf mit Playwright 1.66.

const MODEL = 'Vereinfachtes Modell: Browser und Testanzeige sind nachgebaut, die Meldungen sind aus Playwright übernommen und gekürzt.';

type CartItem = { id: number; name: string; price: number; quantity: number };

const cartTotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
const shippingCost = (total: number) => (total >= 5000 ? 0 : 499);
const euro = (cents: number) => `€${(cents / 100).toFixed(2)}`;
const MUG: CartItem = { id: 1, name: 'Mug', price: 1299, quantity: 1 };

/* ---------- 1. Der Kaufweg, Befehl für Befehl ---------- */

type Fault = 'none' | 'add' | 'shipping' | 'link' | 'order';

const FAULTS: { value: Fault; label: string }[] = [
  { value: 'none', label: 'Keiner' },
  { value: 'add', label: '„Add to cart“ tut nichts' },
  { value: 'shipping', label: 'Versand fehlt in der Summe' },
  { value: 'link', label: 'Link zur Kasse vertippt' },
  { value: 'order', label: '„Place order“ tut nichts' },
];

interface Shop {
  path: string;
  cart: CartItem[];
  email: string;
}

interface Step {
  code: string;
  /** Führt den Befehl aus. Ein Text ist die Meldung, mit der er scheitert. */
  run: (shop: Shop, fault: Fault) => Shop | string;
  text: ReactNode;
}

const cartLink = (shop: Shop) => `Cart (${shop.cart.reduce((n, i) => n + i.quantity, 0)})`;
const totalText = (shop: Shop, fault: Fault) => {
  const total = cartTotal(shop.cart);
  return `Total: ${euro(fault === 'shipping' ? total : total + shippingCost(total))}`;
};
const actionTimeout = (action: string) => `locator.${action}: Test timeout of 30000ms exceeded.`;

const STEPS: Step[] = [
  {
    code: "await page.goto('/');",
    run: (s) => ({ ...s, path: '/' }),
    text: <>Der Browser öffnet die Startseite. Der Warenkorb ist leer.</>,
  },
  {
    code: "await mug.getByRole('button',\n  { name: 'Add to cart' }).click();",
    run: (s, fault) => (fault === 'add' ? s : { ...s, cart: [MUG] }),
    text: <>Der Klick ist ausgeführt. Ob er etwas bewirkt hat, weiß der Test noch nicht.</>,
  },
  {
    code: "await page.getByRole('link',\n  { name: 'Cart (1)' }).click();",
    run: (s) => (cartLink(s) === 'Cart (1)' ? { ...s, path: '/cart' } : actionTimeout('click')),
    text: <>Der Link heißt jetzt „Cart (1)“. Der Klick darauf öffnet den Warenkorb.</>,
  },
  {
    code: "await expect(page.getByText('Total:'))\n  .toHaveText('Total: €17.98');",
    run: (s, fault) =>
      totalText(s, fault) === 'Total: €17.98' ? s : `Expected: "Total: €17.98" Received: "${totalText(s, fault)}"`,
    text: <>Die erste Prüfung: 12,99 € für die Tasse und 4,99 € Versand.</>,
  },
  {
    code: "await page.getByRole('link',\n  { name: 'Checkout' }).click();",
    run: (s, fault) => ({ ...s, path: fault === 'link' ? '/chekout' : '/checkout' }),
    text: <>Der Link ist geklickt. Welche Seite kommt, prüft dieser Befehl nicht.</>,
  },
  {
    code: "await page.getByLabel('Email')\n  .fill('kim@example.com');",
    run: (s) => (s.path === '/checkout' ? { ...s, email: 'kim@example.com' } : actionTimeout('fill')),
    text: <>Das Feld wird über seine Beschriftung gefunden und ausgefüllt.</>,
  },
  {
    code: "await page.getByRole('button',\n  { name: 'Place order' }).click();",
    run: (s, fault) => (fault === 'order' ? s : { ...s, path: '/orders/1001', cart: [] }),
    text: <>Der Klick ist ausgeführt. Ob die Bestellung ankam, zeigt erst die nächste Zeile.</>,
  },
  {
    code: "await expect(page.getByRole('heading',\n  { name: 'Thank you' })).toBeVisible();",
    run: (s) => (s.path === '/orders/1001' ? s : 'expect(locator).toBeVisible() failed Error: element(s) not found'),
    text: <>Die Bestellung ist durch. Erst jetzt ist der Test grün.</>,
  },
];

const RED_TEXT: Record<Exclude<Fault, 'none'>, ReactNode> = {
  add: <>„Cart (1)“ gibt es nicht. Schuld ist der Klick davor, er hat nichts bewirkt.</>,
  shipping: <>Nur der Betrag ist falsch. „Received“ zeigt, was auf der Seite steht.</>,
  link: <>Das Feld fehlt. Schuld ist der Link davor, er führt auf die falsche Seite.</>,
  order: <>Der Dank kommt nie. Ohne diese Prüfung wäre der Test grün.</>,
};

/** Spielt die ersten n Befehle durch und hält beim ersten Fehler an */
function play(n: number, fault: Fault): { shop: Shop; at: number; message?: string } {
  let shop: Shop = { path: '/', cart: [], email: '' };
  for (let i = 0; i < n; i++) {
    const next = STEPS[i].run(shop, fault);
    if (typeof next === 'string') return { shop, at: i, message: next };
    shop = next;
  }
  return { shop, at: n - 1 };
}

function ShopPage({ shop, fault, step }: { shop: Shop; fault: Fault; step: number }) {
  let title = 'Not found';
  let body: ReactNode = null;
  if (shop.path === '/') {
    title = 'Products';
    body = ['Mug €12.99', 'Poster €19.99'].map((name) => (
      <span key={name} className="tpw-row">
        {name} <span className="tpw-btn">Add to cart</span>
      </span>
    ));
  } else if (shop.path === '/cart') {
    title = 'Cart';
    body = (
      <>
        <span className="tpw-row">1 x Mug €12.99</span>
        <span className="tpw-row">
          <span data-hit={step === 3}>{totalText(shop, fault)}</span>
          <span className="tpw-link">Checkout</span>
        </span>
      </>
    );
  } else if (shop.path === '/checkout') {
    title = 'Checkout';
    body = (
      <>
        <span className="tpw-row">
          Email <span className="tpw-input">{shop.email || ' '}</span>
        </span>
        <span className="tpw-row">
          {totalText(shop, fault)} <span className="tpw-btn">Place order</span>
        </span>
      </>
    );
  } else if (shop.path === '/orders/1001') {
    title = 'Thank you';
    body = <span className="tpw-row">Order 1001 confirmed</span>;
  }
  return (
    <div className="tpw-window">
      <div className="tpw-bar">
        <span className="sr-only">Adresse: </span>localhost:3000{shop.path}
      </div>
      <div className="tpw-page" lang="en">
        <span className="tpw-row">
          <b data-hit={step === 7 && title === 'Thank you'}>{title}</b>
          <span className="tpw-link" data-hit={step === 1 && shop.cart.length > 0}>
            {cartLink(shop)}
          </span>
        </span>
        {body}
      </div>
    </div>
  );
}

export function KaufwegDemo() {
  const [fault, setFault] = useState<Fault>('none');
  const [count, setCount] = useState(1);
  const { shop, at, message } = play(count, fault);
  const done = !message && count === STEPS.length;
  const stop = done || Boolean(message);
  const tests: TestCase[] = [{ name: 'customer can buy a mug', status: message ? 'fail' : done ? 'pass' : 'open', message }];
  return (
    <MiniPlayground
      title="Der Kaufweg"
      task="Geh ihn durch. Dann bau einen Fehler ein."
      onReset={() => {
        setFault('none');
        setCount(1);
      }}
      controls={
        <div className="tpw-inline">
          <Select
            label="Fehler"
            value={fault}
            options={FAULTS}
            onChange={(f) => {
              setFault(f);
              setCount(1);
            }}
          />
        </div>
      }
      result={message && fault !== 'none' ? RED_TEXT[fault] : STEPS[at].text}
      details={[
        { label: 'Ganzer Test', content: <MiniCode lang="text" code={BUY_CODE} label="buy.spec.ts" /> },
        { label: 'Hinweis', content: <p className="tpw-note">{MODEL}</p> },
      ]}
    >
      <pre className="tpw-code" data-red={Boolean(message)}>
        <span className="tpw-count">
          Befehl {at + 1} von {STEPS.length}
        </span>
        <code>{STEPS[at].code}</code>
      </pre>
      <ShopPage shop={shop} fault={fault} step={at} />
      <div className="tpw-steps">
        <button type="button" className="tpw-step" aria-disabled={count === 1} onClick={() => count > 1 && setCount(at)}>
          Zurück
        </button>
        <button type="button" className="tpw-step" aria-disabled={stop} onClick={() => !stop && setCount(count + 1)}>
          Nächster Befehl
        </button>
      </div>
      <div className="tpw-run">
        <TestReport tests={tests} file="buy.spec.ts" />
      </div>
    </MiniPlayground>
  );
}

const BUY_CODE = `test('customer can buy a mug', async ({ page }) => {
  const mug = page.getByRole('listitem')
    .filter({ hasText: 'Mug' });

  ${STEPS.map((s) => s.code.replaceAll('\n', '\n  ')).join('\n  ')}
});`;

/* ---------- 2. Ein Kontext pro Test oder einer für alle ---------- */

type Mode = 'own' | 'shared';
type First = 'add' | 'empty';

interface Context {
  name: string;
  cart: CartItem[];
}

interface ContextTest {
  name: string;
  /** Bedient den Shop in diesem Kontext und liefert die Meldung, wenn eine Prüfung scheitert */
  run: (context: Context) => string | undefined;
}

const ADD: ContextTest = {
  name: 'adds a mug to the cart',
  run: (context) => {
    context.cart.push(MUG);
    return context.cart.length === 1 ? undefined : 'Error: element(s) not found';
  },
};
const EMPTY: ContextTest = {
  name: 'starts with an empty cart',
  run: (context) => (context.cart.length === 0 ? undefined : 'Error: element(s) not found'),
};

function runInContexts(mode: Mode, first: First) {
  const shared: Context = { name: 'A', cart: [] };
  return (first === 'add' ? [ADD, EMPTY] : [EMPTY, ADD]).map((test, i) => {
    const context: Context = mode === 'shared' ? shared : { name: 'AB'[i], cart: [] };
    const before = context.cart.length;
    const message = test.run(context);
    return { name: test.name, context: context.name, before, after: context.cart.length, message };
  });
}

const cartText = (n: number) => (n === 0 ? 'leer' : `${n} Tasse`);

export function KontextDemo() {
  const [mode, setMode] = useState<Mode>('shared');
  const [first, setFirst] = useState<First>('add');
  const runs = runInContexts(mode, first);
  let text: ReactNode;
  if (mode === 'own') text = <>So macht es Playwright. Jeder Test beginnt mit leerem Korb, die Reihenfolge ist egal.</>;
  else if (first === 'add') text = <>Test 2 findet die Tasse von Test 1. Er ist rot, obwohl der Shop stimmt.</>;
  else text = <>Dieselben Tests, andere Reihenfolge, alles grün. Das ist Glück und kein Beweis.</>;
  return (
    <MiniPlayground
      title="Wem gehört der Korb?"
      task="Mach beide Reihenfolgen grün."
      onReset={() => {
        setMode('shared');
        setFirst('add');
      }}
      controls={
        <>
          <Segmented
            label="Browser-Kontext"
            value={mode}
            options={[
              { value: 'shared', label: 'einer für alle' },
              { value: 'own', label: 'einer pro Test' },
            ]}
            onChange={setMode}
          />
          <Segmented
            label="Zuerst läuft"
            value={first}
            options={[
              { value: 'add', label: 'adds a mug' },
              { value: 'empty', label: 'empty cart' },
            ]}
            onChange={setFirst}
          />
        </>
      }
      result={text}
      details={[{ label: 'Hinweis', content: <p className="tpw-note">{MODEL}</p> }]}
    >
      <ol className="tpw-contexts">
        {runs.map((r, i) => (
          <li key={r.name} data-context={r.context}>
            <b>
              Test {i + 1}, Kontext {r.context}
            </b>
            <span>vorher: {cartText(r.before)}</span>
            <span>nachher: {cartText(r.after)}</span>
          </li>
        ))}
      </ol>
      <TestReport tests={runs.map((r) => ({ name: r.name, status: r.message ? 'fail' : 'pass', message: r.message }))} file="cart.spec.ts" />
    </MiniPlayground>
  );
}
