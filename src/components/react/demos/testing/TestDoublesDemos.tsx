'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-test-doubles.css';

// Zwei Demos zur Lektion „Stub, Spy, Mock und Fake“. placeOrder und die Ersatzobjekte laufen wirklich,
// die Meldungen stammen wörtlich aus einem Lauf mit Vitest 5.1.2 (ohne den Zusatz „// Object.is equality“).

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

type Order = { id: string; email: string; total: number };
interface Payment {
  charge(amount: number): Promise<{ ok: boolean }>;
}
interface Mailer {
  send(to: string, text: string): Promise<void>;
}
interface OrderStore {
  save(order: Order): Promise<void>;
  find(id: string): Promise<Order | undefined>;
}
type Deps = { payment: Payment; mailer: Mailer; orders: OrderStore };

/** Was an placeOrder geändert ist. Ohne Angabe läuft die Fassung aus der Lektion. */
type Change = 'none' | 'noMail' | 'mailTwice' | 'mailAnyway' | 'findFirst' | 'noSave' | 'wrongAmount';

async function placeOrder(order: Order, { payment, mailer, orders }: Deps, change: Change = 'none'): Promise<'paid' | 'declined'> {
  const text = `Order ${order.id} confirmed`;
  const result = await payment.charge(change === 'wrongAmount' ? order.total + 499 : order.total);
  if (!result.ok) {
    if (change === 'mailAnyway') await mailer.send(order.email, text);
    return 'declined';
  }
  if (change === 'findFirst') {
    if (!(await orders.find(order.id))) await orders.save(order);
  } else if (change !== 'noSave') {
    await orders.save(order);
  }
  if (change !== 'noMail') await mailer.send(order.email, text);
  if (change === 'mailTwice') await mailer.send(order.email, text);
  return 'paid';
}

const order: Order = { id: 'A1', email: 'mia@shop.test', total: 3900 };

/* ---------- Kleine Testumgebung ---------- */

function same(received: unknown, expected: unknown, message: string) {
  if (JSON.stringify(received) !== JSON.stringify(expected)) throw new Error(message);
}

const list = (items: string[]) => (items.length ? `[ ${items.map((i) => `'${i}'`).join(', ')} ]` : '[]');
/** Vitest schreibt die Null in Meldungen als +0 */
const num = (n: number) => (n === 0 ? '+0' : String(n));

interface DemoTest {
  name: string;
  run: () => Promise<void>;
}

async function runAll(tests: DemoTest[]): Promise<TestCase[]> {
  const out: TestCase[] = [];
  for (const { name, run } of tests) {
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

/* ---------- 1. Ein mailer, vier Arten ---------- */

type CaseId = 'paid' | 'noMail' | 'mailTwice' | 'declined' | 'mailAnyway';

const CASES: Record<CaseId, { label: string; ok: boolean; change: Change; text: ReactNode }> = {
  paid: {
    label: 'Bezahlt, Code richtig',
    ok: true,
    change: 'none',
    text: <>Der Code ist richtig, nur der Dummy beschwert sich. Er passt nicht, weil hier eine Mail verschickt wird.</>,
  },
  noMail: {
    label: 'Bezahlt, Mail vergessen (Fehler)',
    ok: true,
    change: 'noMail',
    text: <>Spy und Mock finden den Fehler. Der Stub merkt sich nichts, und der Dummy wird nicht benutzt.</>,
  },
  mailTwice: {
    label: 'Bezahlt, Mail doppelt (Fehler)',
    ok: true,
    change: 'mailTwice',
    text: <>Spy und Mock zeigen den Fehler. Der Dummy lehnt schon die erste, richtige Mail ab.</>,
  },
  declined: {
    label: 'Abgelehnt, Code richtig',
    ok: false,
    change: 'none',
    text: <>Alle grün. Bei einer abgelehnten Zahlung geht keine Mail raus, deshalb passt jetzt auch der Dummy.</>,
  },
  mailAnyway: {
    label: 'Abgelehnt, Mail trotzdem (Fehler)',
    ok: false,
    change: 'mailAnyway',
    text: <>Drei finden den Fehler, sogar der Dummy. Nur der Stub nimmt die Mail still entgegen.</>,
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((value) => ({ value, label: CASES[value].label }));

const quietOrders: OrderStore = { save: async () => {}, find: async () => undefined };

function mailerTests(id: CaseId): DemoTest[] {
  const { ok, change } = CASES[id];
  const payment: Payment = { charge: async () => ({ ok }) };
  const place = (mailer: Mailer) => placeOrder(order, { payment, mailer, orders: quietOrders }, change);
  const outcome = ok ? 'paid' : 'declined';
  const checkResult = (result: string) => same(result, outcome, `expected '${result}' to be '${outcome}'`);
  return [
    {
      name: 'dummy mailer',
      run: async () => {
        const dummy: Mailer = {
          send: () => {
            throw new Error('mailer should not be used');
          },
        };
        checkResult(await place(dummy));
      },
    },
    { name: 'stub mailer', run: async () => checkResult(await place({ send: async () => {} })) },
    {
      name: 'spy mailer',
      run: async () => {
        const sent: string[] = [];
        await place({
          send: async (to) => {
            sent.push(to);
          },
        });
        const expected = ok ? [order.email] : [];
        same(sent, expected, `expected ${list(sent)} to deeply equal ${list(expected)}`);
      },
    },
    {
      name: 'mock mailer',
      run: async () => {
        const expected = ok ? 1 : 0;
        let calls = 0;
        const mock = {
          send: async () => {
            calls++;
          },
          verify: () => same(calls, expected, `calls to send: expected ${num(calls)} to be ${num(expected)}`),
        };
        await place(mock);
        mock.verify();
      },
    },
  ];
}

const MAILER_CODE = `// Dummy: darf nicht benutzt werden
const dummy = {
  send: () => {
    throw new Error('mailer should not be used');
  },
};

// Stub: antwortet und merkt sich nichts
const stub = { send: async () => {} };

// Spy: schreibt mit, der Test prüft sent
const sent: string[] = [];
const spy = {
  send: async (to: string) => {
    sent.push(to);
  },
};

// Mock: kennt die Erwartung selbst
function mockMailer(expectedCalls: number) {
  let calls = 0;
  return {
    send: async () => {
      calls++;
    },
    verify: () =>
      expect(calls, 'calls to send').toBe(expectedCalls),
  };
}`;

export function MailerDemo() {
  const [id, setId] = useState<CaseId>('paid');
  const run = useTestRun(id, mailerTests);
  return (
    <MiniPlayground
      title="Welcher Ersatz merkt es?"
      task="Vier Tests, vier Arten von mailer. Rate zuerst, welche rot werden."
      onReset={() => setId('paid')}
      controls={<Select label="Was passiert in placeOrder?" value={id} options={CASE_OPTIONS} onChange={setId} />}
      result={CASES[run.id].text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={MAILER_CODE} label="Die vier Ersatzobjekte" /> },
        { label: 'Hinweis', content: <p className="tdb-note">{MODEL}</p> },
      ]}
    >
      <TestReport tests={run.tests} file="order.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Zustand oder Aufrufe ---------- */

type EditId = 'none' | 'findFirst' | 'noSave' | 'wrongAmount';

const EDITS: Record<EditId, { label: string; code: string; text: ReactNode }> = {
  none: {
    label: 'Nichts',
    code: 'await payment.charge(order.total);\nawait orders.save(order);',
    text: <>Beide Tests sind grün. Der Unterschied zeigt sich erst bei einer Änderung.</>,
  },
  findFirst: {
    label: 'Erst nachsehen (in Ordnung)',
    code: 'if (!(await orders.find(order.id)))\n  await orders.save(order);',
    text: <>Nichts ist kaputt. Trotzdem ist der zweite Test rot, weil ein Aufruf dazukam.</>,
  },
  noSave: {
    label: 'Speichern vergessen (Fehler)',
    code: 'await payment.charge(order.total);\n// orders.save fehlt',
    text: <>Ein echter Fehler, und beide finden ihn: Es liegt keine Bestellung da, und der Aufruf fehlt.</>,
  },
  wrongAmount: {
    label: 'Falscher Betrag (Fehler)',
    code: 'const amount = order.total + 499;\nawait payment.charge(amount);',
    text: <>Die Kundin zahlt zu viel. Das sieht nur, wer den Aufruf prüft.</>,
  },
};

const EDIT_OPTIONS = (Object.keys(EDITS) as EditId[]).map((value) => ({ value, label: EDITS[value].label }));

function styleTests(change: EditId): DemoTest[] {
  const mailer: Mailer = { send: async () => {} };
  return [
    {
      name: 'state: the order is stored',
      run: async () => {
        const byId = new Map<string, Order>();
        const orders: OrderStore = {
          save: async (o) => {
            byId.set(o.id, { ...o });
          },
          find: async (id) => byId.get(id),
        };
        await placeOrder(order, { payment: { charge: async () => ({ ok: true }) }, mailer, orders }, change);
        same(await orders.find('A1'), order, "expected undefined to deeply equal { id: 'A1', …(2) }");
      },
    },
    {
      name: 'calls: charge, then save',
      run: async () => {
        const calls: string[] = [];
        const payment: Payment = {
          charge: async (amount) => {
            calls.push(`charge ${amount}`);
            return { ok: true };
          },
        };
        const orders: OrderStore = {
          save: async (o) => {
            calls.push(`save ${o.id}`);
          },
          find: async (id) => {
            calls.push(`find ${id}`);
            return undefined;
          },
        };
        await placeOrder(order, { payment, mailer, orders }, change);
        const expected = ['charge 3900', 'save A1'];
        same(calls, expected, `expected ${list(calls)} to deeply equal ${list(expected)}`);
      },
    },
  ];
}

const STYLE_CODE = `// 1. Zustand: orders ist ein Fake
expect(await orders.find('A1')).toEqual(order);

// 2. Aufrufe: payment und orders sind Spys
// und schreiben in dieselbe Liste
expect(calls).toEqual(['charge 3900', 'save A1']);`;

export function ZustandAufrufeDemo() {
  const [id, setId] = useState<EditId>('none');
  const run = useTestRun(id, styleTests);
  const edit = EDITS[run.id];
  return (
    <MiniPlayground
      title="Zustand oder Aufrufe?"
      task="Ändere placeOrder. Welcher Test wird zu Recht rot, welcher zu Unrecht?"
      onReset={() => setId('none')}
      controls={<Select label="Änderung in placeOrder" value={id} options={EDIT_OPTIONS} onChange={setId} />}
      result={edit.text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={STYLE_CODE} label="Die beiden Prüfungen" /> },
        { label: 'Hinweis', content: <p className="tdb-note">{MODEL}</p> },
      ]}
    >
      <pre className="tdb-code">
        <code>{edit.code}</code>
      </pre>
      <TestReport tests={run.tests} file="order.test.ts" />
    </MiniPlayground>
  );
}
