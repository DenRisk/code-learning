'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-testbarer-code.css';

// Zwei Demos zur Lektion „Testbaren Code schreiben“. Die Shop-Funktionen laufen wirklich, Server, Uhr und
// Speicher sind einfache Objekte. Die Meldungen stammen wörtlich aus einem Lauf mit Vitest 5.1.2
// (ohne den Zusatz „// Object.is equality“).

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

type CartItem = { id: number; name: string; price: number; quantity: number };

const cartTotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
const shippingCost = (total: number) => (total >= 5000 ? 0 : 499);
const applyDiscount = (total: number, percent: number) => Math.round((total * (100 - percent)) / 100);

const SALE_ENDS = Date.parse('2027-01-10T00:00:00Z');
const DURING_SALE = Date.parse('2027-01-09T12:00:00Z');
const AFTER_SALE = Date.parse('2027-01-15T12:00:00Z');
const saleDiscount = (now: number) => (now < SALE_ENDS ? 10 : 0);

const mug: CartItem = { id: 1, name: 'Mug', price: 2600, quantity: 2 };

/** Der reine Kern. `fullPrice` baut den Fehler ein: Versand vom Preis ohne Rabatt. */
function amountDue(items: CartItem[], percent: number, fullPrice = false): number {
  const total = applyDiscount(cartTotal(items), percent);
  return total + shippingCost(fullPrice ? cartTotal(items) : total);
}

/* ---------- Kleine Testumgebung ---------- */

/** Vitest schreibt die Null in Meldungen als +0 */
const num = (n: number) => (n === 0 ? '+0' : String(n));

function toBe(received: number, expected: number) {
  if (!Object.is(received, expected)) throw new Error(`expected ${num(received)} to be ${num(expected)}`);
}

interface DemoTest {
  name: string;
  skip?: boolean;
  run: () => void | Promise<void>;
}

async function runAll(tests: DemoTest[]): Promise<TestCase[]> {
  const out: TestCase[] = [];
  for (const { name, skip, run } of tests) {
    if (skip) {
      out.push({ name, status: 'skip' });
      continue;
    }
    try {
      await run();
      out.push({ name, status: 'pass' });
    } catch (error) {
      out.push({ name, status: 'fail', message: (error as Error).message });
    }
  }
  return out;
}

/** Führt die Tests zur gewählten Änderung aus. Bis zum ersten Ergebnis sind sie offen. */
function useTestRun<T extends string>(id: T, build: (id: T) => DemoTest[]) {
  const [done, setDone] = useState<{ id: T; tests: TestCase[] } | null>(null);
  useEffect(() => {
    let active = true;
    runAll(build(id)).then((tests) => {
      if (active) setDone({ id, tests });
    });
    return () => {
      active = false;
    };
  }, [id, build]);
  return done ?? { id, tests: build(id).map(({ name }): TestCase => ({ name, status: 'open' })) };
}

/* ---------- 1. Vor und nach dem Umbau ---------- */

type WorldId = 'sale' | 'late' | 'offline' | 'cart' | 'bug';

interface World {
  label: string;
  now: number;
  /** Antwort des Testservers. null: nicht erreichbar */
  cart: CartItem[] | null;
  bug?: boolean;
  text: ReactNode;
}

const WORLDS: Record<WorldId, World> = {
  sale: {
    label: 'Nichts, heute ist der 9. Januar',
    now: DURING_SALE,
    cart: [mug],
    text: <>Beide grün. Der erste Test hat aber Glück: Tag, Server und Warenkorb passen gerade.</>,
  },
  late: {
    label: 'Heute ist der 15. Januar',
    now: AFTER_SALE,
    cart: [mug],
    text: <>Falscher Alarm: Der Code stimmt, nur die Aktion ist vorbei. Der zweite Test kennt kein Heute.</>,
  },
  offline: {
    label: 'Der Testserver ist aus',
    now: DURING_SALE,
    cart: null,
    text: <>Falscher Alarm: Am Rechnen hat sich nichts geändert. Der zweite Test braucht keinen Server.</>,
  },
  cart: {
    label: 'Jemand nimmt eine Tasse heraus',
    now: DURING_SALE,
    cart: [{ ...mug, quantity: 1 }],
    text: <>Falscher Alarm: Die Summe stimmt für den neuen Warenkorb. Der zweite Test bringt seine Daten selbst mit.</>,
  },
  bug: {
    label: 'Versand falsch berechnet (Fehler)',
    now: DURING_SALE,
    cart: [mug],
    bug: true,
    text: <>Ein echter Fehler: Der Versand richtet sich nach dem Preis ohne Rabatt. Beide Tests finden ihn.</>,
  },
};

const WORLD_OPTIONS = (Object.keys(WORLDS) as WorldId[]).map((value) => ({ value, label: WORLDS[value].label }));

/** checkoutTotal vor dem Umbau. Uhr, Server und Speicher kommen hier aus der gewählten Umgebung. */
async function checkoutBefore(world: World, storage: Map<string, string>): Promise<number> {
  if (!world.cart) throw new TypeError('fetch failed');
  const items = world.cart;
  const sum = amountDue(items, saleDiscount(world.now), world.bug);
  storage.set('lastTotal', String(sum));
  return sum;
}

function worldTests(id: WorldId): DemoTest[] {
  const world = WORLDS[id];
  return [
    { name: 'before: checkoutTotal()', run: async () => toBe(await checkoutBefore(world, new Map()), 5179) },
    { name: 'after: amountDue([mug], 10)', run: () => toBe(amountDue([mug], 10, world.bug), 5179) },
  ];
}

const WORLD_CODE = `// vor dem Umbau: Uhr und Server sind echt
expect(await checkoutTotal()).toBe(5179);

// nach dem Umbau: nur das Rechnen
expect(amountDue([mug], 10)).toBe(5179);`;

export function VorherNachherDemo() {
  const [id, setId] = useState<WorldId>('sale');
  const run = useTestRun(id, worldTests);
  return (
    <MiniPlayground
      title="Wer meldet falschen Alarm?"
      task="Beide Tests erwarten 51,79 €. Rate zuerst, welcher rot wird."
      onReset={() => setId('sale')}
      controls={<Select label="Was hat sich geändert?" value={id} options={WORLD_OPTIONS} onChange={setId} />}
      result={WORLDS[run.id].text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={WORLD_CODE} label="Die beiden Prüfungen" /> },
        { label: 'Hinweis', content: <p className="tbar-note">{MODEL} Auch Datum und Server sind hier nur nachgestellt.</p> },
      ]}
    >
      <TestReport tests={run.tests} file="checkout.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Kern und Hülle ---------- */

type BugId = 'none' | 'shipping' | 'noSave' | 'noDiscount' | 'swallow';

interface Bug {
  label: string;
  code: string;
  /** Alle vier Tests laufen */
  all: ReactNode;
  /** Nur die Tests des Kerns laufen */
  coreOnly: ReactNode;
}

const UNSEEN = <>Alles grün, und der Fehler ist im Shop. Der Kern kann ihn nicht sehen, denn er steckt in der Hülle.</>;

const BUGS: Record<BugId, Bug> = {
  none: {
    label: 'Keiner',
    code: 'const items = await deps.loadCart();\nconst sum = amountDue(items, percent);\ndeps.saveTotal(sum);',
    all: <>Alle grün. Zwei Tests rechnen, zwei prüfen die Verbindung zur Außenwelt.</>,
    coreOnly: <>Alles grün. Aber was wäre, wenn das Speichern fehlt? Wähle einen Fehler.</>,
  },
  shipping: {
    label: 'Kern: Versand vom vollen Preis',
    code: '// in amountDue\nreturn total + shippingCost(cartTotal(items));',
    all: <>Der Kern-Test zeigt die Stelle. Die Hülle rechnet damit weiter, deshalb ist auch ihr Test rot.</>,
    coreOnly: <>Der Kern-Test findet den Fehler auch allein. Fürs Rechnen brauchst du die Hülle nicht.</>,
  },
  noSave: {
    label: 'Hülle: Speichern vergessen',
    code: 'const items = await deps.loadCart();\nconst sum = amountDue(items, percent);\n// deps.saveTotal(sum) fehlt',
    all: <>Der Betrag stimmt, gespeichert wird er nicht. Das merkt nur ein Test der Hülle.</>,
    coreOnly: UNSEEN,
  },
  noDiscount: {
    label: 'Hülle: Rabatt nicht übergeben',
    code: 'const items = await deps.loadCart();\nconst sum = amountDue(items, 0);\ndeps.saveTotal(sum);',
    all: <>Der Kern rechnet richtig, bekommt aber den falschen Wert. Die Verbindung prüft nur die Hülle.</>,
    coreOnly: UNSEEN,
  },
  swallow: {
    label: 'Hülle: Ladefehler verschluckt',
    code: 'const items = await deps.loadCart()\n  .catch(() => []);\nconst sum = amountDue(items, percent);',
    all: <>Ohne Netz kostet der Einkauf plötzlich 4,99 €. Dafür gibt es den Test mit dem Ladefehler.</>,
    coreOnly: UNSEEN,
  },
};

const BUG_OPTIONS = (Object.keys(BUGS) as BugId[]).map((value) => ({ value, label: BUGS[value].label }));

type CheckoutDeps = { loadCart: () => Promise<CartItem[]>; saveTotal: (sum: number) => void; now: () => number };

async function checkoutTotal(deps: CheckoutDeps, bug: BugId): Promise<number> {
  const items = bug === 'swallow' ? await deps.loadCart().catch((): CartItem[] => []) : await deps.loadCart();
  const percent = bug === 'noDiscount' ? 0 : saleDiscount(deps.now());
  const sum = amountDue(items, percent, bug === 'shipping');
  if (bug !== 'noSave') deps.saveTotal(sum);
  return sum;
}

type RunId = `${BugId}:${'all' | 'core'}`;
const parse = (id: RunId) => {
  const [bug, scope] = id.split(':') as [BugId, 'all' | 'core'];
  return { bug, coreOnly: scope === 'core' };
};

function shellTests(id: RunId): DemoTest[] {
  const { bug, coreOnly } = parse(id);
  const now = () => DURING_SALE;
  return [
    { name: 'core: adds shipping after the discount', run: () => toBe(amountDue([mug], 10, bug === 'shipping'), 5179) },
    { name: 'core: ships for free from 50 euros', run: () => toBe(amountDue([mug], 0, bug === 'shipping'), 5200) },
    {
      name: 'shell: stores the amount it returns',
      skip: coreOnly,
      run: async () => {
        let saved = 0;
        const saveTotal = (value: number) => {
          saved = value;
        };
        toBe(await checkoutTotal({ loadCart: async () => [mug], saveTotal, now }, bug), 5179);
        toBe(saved, 5179);
      },
    },
    {
      name: 'shell: stores nothing when offline',
      skip: coreOnly,
      run: async () => {
        let sum: number;
        try {
          const loadCart = async (): Promise<CartItem[]> => {
            throw new Error('offline');
          };
          sum = await checkoutTotal({ loadCart, saveTotal: () => {}, now }, bug);
        } catch {
          return;
        }
        throw new Error(`promise resolved "${sum}" instead of rejecting`);
      },
    },
  ];
}

export function KernHuelleDemo() {
  const [bug, setBug] = useState<BugId>('none');
  const [coreOnly, setCoreOnly] = useState(false);
  const run = useTestRun<RunId>(`${bug}:${coreOnly ? 'core' : 'all'}`, shellTests);
  const shown = parse(run.id);
  const info = BUGS[shown.bug];
  return (
    <MiniPlayground
      title="Wer findet den Fehler?"
      task="Bau einen Fehler ein. Lass dann die Tests der Hülle weg."
      onReset={() => {
        setBug('none');
        setCoreOnly(false);
      }}
      controls={
        <>
          <Select label="Eingebauter Fehler" value={bug} options={BUG_OPTIONS} onChange={setBug} />
          <Toggle label="Tests der Hülle weglassen" checked={coreOnly} onChange={setCoreOnly} />
        </>
      }
      result={shown.coreOnly ? info.coreOnly : info.all}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={info.code} label="Die geänderte Stelle" /> },
        { label: 'Hinweis', content: <p className="tbar-note">{MODEL}</p> },
      ]}
    >
      <TestReport tests={run.tests} file="checkout.test.ts" />
    </MiniPlayground>
  );
}
