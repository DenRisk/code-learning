'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-integrationstests.css';

// Zwei Demos zur Lektion „Integrationstests für APIs“. Die API und der Fake laufen wirklich. Postgres gibt es
// auf der Seite nicht: TinyDb kennt nur die Tabelle orders und die drei Regeln, um die es geht. Alle Meldungen
// stammen wörtlich aus einem Lauf mit Vitest 5.1.2 und PGlite 0.6.4 (ohne den Zusatz „// Object.is equality“).

type Order = { id: string; email: string; total: number };
interface OrderStore {
  save(order: Order): Promise<void>;
  find(id: string): Promise<Order | undefined>;
}

const ORDER: Order = { id: 'A1', email: 'mia@shop.test', total: 3900 };

/* ---------- Die API aus der Lektion ---------- */

const isOrder = (v: Partial<Order> | null): v is Order => typeof v?.id === 'string' && typeof v.email === 'string' && Number.isInteger(v.total);

const isDuplicate = (error: unknown) => (error as { code?: string }).code === '23505';

/** created ist der Status bei Erfolg. Demo 1 setzt ihn für einen Fehler auf 200. */
function createApi(orders: OrderStore, created = 201) {
  return async (request: Request): Promise<Response> => {
    const order = (await request.json()) as Order;
    if (!isOrder(order)) return Response.json({ error: 'invalid order' }, { status: 400 });
    try {
      await orders.save(order);
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      return Response.json({ error: 'order exists' }, { status: 409 });
    }
    return Response.json(order, { status: created });
  };
}

const post = (body: unknown) => new Request('http://shop.test/orders', { method: 'POST', body: JSON.stringify(body) });

/* ---------- Zwei Speicher: Fake und nachgebaute Tabelle ---------- */

function fakeOrders(): OrderStore {
  const byId = new Map<string, Order>();
  return {
    save: async (order) => {
      byId.set(order.id, { ...order });
    },
    find: async (id) => byId.get(id),
  };
}

type Row = Record<string, unknown>;

class DbError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Die Tabelle orders mit den Regeln von Postgres, die in den Demos vorkommen */
class TinyDb {
  rows: Row[] = [];
  constructor(private totalType: 'integer' | 'numeric' = 'integer') {}

  insert(columns: string[], values: unknown[]) {
    const unknown = columns.find((c) => !['id', 'email', 'total'].includes(c));
    if (unknown) throw new DbError('42703', `column "${unknown}" of relation "orders" does not exist`);
    const row: Row = Object.fromEntries(columns.map((c, i) => [c, values[i] ?? null]));
    if (this.totalType === 'integer' && !Number.isInteger(row.total)) {
      throw new DbError('22P02', `invalid input syntax for type integer: "${row.total}"`);
    }
    if (this.totalType === 'numeric') row.total = String(row.total);
    if (row.email === null) throw new DbError('23502', 'null value in column "email" of relation "orders" violates not-null constraint');
    if (this.rows.some((r) => r.id === row.id)) throw new DbError('23505', 'duplicate key value violates unique constraint "orders_pkey"');
    this.rows.push(row);
  }

  selectWhere(column: string, value: unknown) {
    return this.rows.filter((r) => r[column] === value);
  }
}

interface SqlFault {
  columns?: string[];
  values?: (order: Order) => unknown[];
  where?: string;
}

function sqlOrders(db: TinyDb, fault: SqlFault = {}): OrderStore {
  return {
    save: async (order) => db.insert(fault.columns ?? ['id', 'email', 'total'], fault.values?.(order) ?? [order.id, order.email, order.total]),
    find: async (id) => db.selectWhere(fault.where ?? 'id', id)[0] as Order | undefined,
  };
}

/* ---------- Kleine Testumgebung ---------- */

class Failed extends Error {
  constructor(
    message: string,
    public diff: string[] = [],
  ) {
    super(message);
  }
}

function expectNumber(received: number, expected: number) {
  if (received !== expected) throw new Failed(`expected ${received} to be ${expected}`);
}

async function runTest(name: string, run: () => Promise<void>): Promise<TestCase> {
  try {
    await run();
    return { name, status: 'pass' };
  } catch (error) {
    const diff = error instanceof Failed ? error.diff : [];
    return {
      name,
      status: 'fail',
      message: (
        <>
          {(error as Error).message}
          {diff.map((line) => (
            <span key={line} className="tint-diff">
              {line}
            </span>
          ))}
        </>
      ),
    };
  }
}

/** Rechnet asynchron und behält bis dahin das letzte Ergebnis */
function useRun<K extends string, R>(key: K, run: (key: K) => Promise<R>) {
  const [done, setDone] = useState<{ key: K; value: R } | null>(null);
  useEffect(() => {
    let active = true;
    run(key).then((value) => {
      if (active) setDone({ key, value });
    });
    return () => {
      active = false;
    };
  }, [key, run]);
  return done;
}

/* ---------- 1. Fake oder Datenbank ---------- */

type FaultId = 'none' | 'column' | 'where' | 'order' | 'numeric' | 'status';

const FAULTS: Record<FaultId, { label: string; code: string; text: ReactNode; sql?: SqlFault; type?: 'numeric'; created?: number }> = {
  none: {
    label: 'Nichts',
    code: 'INSERT INTO orders (id, email, total)\nVALUES ($1, $2, $3)',
    text: <>Alles grün. Beide Speicher verhalten sich hier gleich, der Unterschied zeigt sich erst bei einem Fehler.</>,
  },
  column: {
    label: 'Falscher Spaltenname',
    code: 'INSERT INTO orders (id, mail, total)\nVALUES ($1, $2, $3)',
    sql: { columns: ['id', 'mail', 'total'] },
    text: <>Der Fake führt kein SQL aus, also kann er den Tippfehler nicht bemerken.</>,
  },
  where: {
    label: 'Falsche Spalte in WHERE',
    code: 'SELECT * FROM orders\nWHERE email = $1 -- bekommt die id',
    sql: { where: 'email' },
    text: <>Das SQL ist gültig und meldet keinen Fehler. Es findet nur nichts, und das zeigt erst die Prüfung im Test.</>,
  },
  order: {
    label: 'Werte vertauscht',
    code: 'VALUES ($1, $2, $3)\n[id, total, email]',
    sql: { values: (o) => [o.id, o.total, o.email] },
    text: <>Die Mailadresse landet in der Spalte für die Summe. Die Datenbank kennt den Typ und lehnt ab.</>,
  },
  numeric: {
    label: 'Anderer Spaltentyp',
    code: 'CREATE TABLE orders (\n  …, total numeric NOT NULL)',
    type: 'numeric',
    text: (
      <>
        Eine Spalte vom Typ <code>numeric</code> kommt hier als Text zurück. Mit so einer Summe zu rechnen, geht schief.
      </>
    ),
  },
  status: {
    label: 'Falscher Status in der API',
    code: 'return Response.json(order, { status: 200 });',
    created: 200,
    text: <>Der Fehler steckt in der API, nicht im SQL. Die API läuft in beiden Fällen echt, also finden ihn beide.</>,
  },
};

const FAULT_OPTIONS = (Object.keys(FAULTS) as FaultId[]).map((value) => ({ value, label: FAULTS[value].label }));

const FAKE_NAME = 'fake: stores a new order';
const DB_NAME = 'postgres: stores a new order';

function storeTest(name: string, orders: OrderStore, created?: number) {
  return runTest(name, async () => {
    const response = await createApi(orders, created)(post(ORDER));
    expectNumber(response.status, 201);
    const saved = await orders.find('A1');
    if (!saved) throw new Failed("expected undefined to deeply equal { id: 'A1', …(2) }");
    if (saved.total !== ORDER.total) {
      throw new Failed("expected { id: 'A1', …(2) } to deeply equal { id: 'A1', …(2) }", ['- "total": 3900,', `+ "total": "${saved.total}",`]);
    }
  });
}

async function runFault(id: FaultId) {
  const { sql, type, created } = FAULTS[id];
  return [await storeTest(FAKE_NAME, fakeOrders(), created), await storeTest(DB_NAME, sqlOrders(new TinyDb(type), sql), created)];
}

const OPEN: TestCase[] = [
  { name: FAKE_NAME, status: 'open' },
  { name: DB_NAME, status: 'open' },
];

const STORE_TEST_CODE = `// orders ist einmal fakeOrders(),
// einmal sqlOrders(db).
test('stores a new order', async () => {
  const response = await createApi(orders)(post(order));

  expect(response.status).toBe(201);
  expect(await orders.find('A1')).toEqual(order);
});`;

export function FakeOderDatenbankDemo() {
  const [id, setId] = useState<FaultId>('column');
  const run = useRun(id, runFault);
  const shown = FAULTS[run?.key ?? id];
  return (
    <MiniPlayground
      title="Wer bemerkt den Fehler?"
      task="Derselbe Test läuft mit dem Fake und mit Postgres. Rate zuerst, wer rot wird."
      onReset={() => setId('column')}
      controls={<Select label="Was ist falsch?" value={id} options={FAULT_OPTIONS} onChange={setId} />}
      result={shown.text}
      details={[
        { label: 'Test', content: <MiniCode lang="text" code={STORE_TEST_CODE} label="Der Test" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tint-note">
              Vereinfachtes Modell: Testanzeige und Datenbank sind nachgebaut. Die Meldungen sind aus Vitest und Postgres (PGlite) übernommen und gekürzt.
            </p>
          ),
        },
      ]}
    >
      <pre className="tint-code">{shown.code}</pre>
      <TestReport tests={run?.value ?? OPEN} file="orders.test.ts" label="Ergebnis mit Fake und mit Postgres" />
    </MiniPlayground>
  );
}

/* ---------- 2. Daten je Test trennen ---------- */

type WayId = 'none' | 'truncate' | 'rollback' | 'ids';

const WAYS: { value: WayId; label: string }[] = [
  { value: 'none', label: 'Gar nicht' },
  { value: 'truncate', label: 'Tabelle vorher leeren' },
  { value: 'rollback', label: 'Transaktion zurückrollen' },
  { value: 'ids', label: 'Eigene Nummern' },
];

const WAY_CODE: Record<WayId, string> = {
  none: '// kein Hook, beide Tests nehmen A1',
  truncate: "beforeEach(() => db.exec('TRUNCATE orders'));",
  rollback: "beforeEach(() => db.exec('BEGIN'));\nafterEach(() => db.exec('ROLLBACK'));",
  ids: 'const id = crypto.randomUUID();',
};

const TEXT: Record<WayId, (runs: number) => ReactNode> = {
  none: (runs) =>
    runs === 1 ? (
      <>Test 1 klappt. Test 2 nimmt dieselbe Nummer und scheitert an der Zeile, die Test 1 hinterlassen hat.</>
    ) : (
      <>Jetzt ist auch Test 1 rot. Die Zeile aus dem ersten Lauf liegt immer noch in der Tabelle.</>
    ),
  truncate: () => <>Jeder Test beginnt mit einer leeren Tabelle. Nur die Zeile des letzten Tests bleibt liegen, der nächste Lauf räumt sie weg.</>,
  rollback: () => <>Nach jedem Test nimmt die Datenbank alles zurück. Die Tabelle ist danach so leer wie vorher.</>,
  ids: () => <>Doppelte Nummern gibt es nicht mehr. Test 2 zählt aber die ganze Tabelle, und die wächst mit jedem Test.</>,
};

const WAY_TESTS = `test('stores a new order', async () => {
  const response = await api(post({ ...order, id }));

  expect(response.status).toBe(201);
});

test('stores exactly one order', async () => {
  const response = await api(post({ ...order, id }));
  expect(response.status).toBe(201);

  const { rows } = await db.query('SELECT * FROM orders');
  expect(rows.length).toBe(1);
});`;

type RunKey = `${WayId}:${number}`;

/** Spielt alle Läufe von vorn durch. So hängt das Ergebnis nur von Weg und Zahl der Läufe ab. */
async function runWay(key: RunKey) {
  const [way, count] = key.split(':') as [WayId, string];
  const db = new TinyDb();
  const api = createApi(sqlOrders(db));
  let nextId = 1;
  let tests: TestCase[] = [];

  const isolated = async (name: string, run: (id: string) => Promise<void>) => {
    if (way === 'truncate') db.rows = [];
    const before = [...db.rows];
    const result = await runTest(name, () => run(way === 'ids' ? `A${nextId++}` : 'A1'));
    if (way === 'rollback') db.rows = before;
    return result;
  };

  for (let i = 0; i < Number(count); i++) {
    tests = [
      await isolated('stores a new order', async (id) => {
        expectNumber((await api(post({ ...ORDER, id }))).status, 201);
      }),
      await isolated('stores exactly one order', async (id) => {
        expectNumber((await api(post({ ...ORDER, id }))).status, 201);
        expectNumber(db.rows.length, 1);
      }),
    ];
  }
  return { tests, left: db.rows.length };
}

const MAX_RUNS = 3;

export function TestdatenTrennenDemo() {
  const [way, setWay] = useState<WayId>('none');
  const [runs, setRuns] = useState(1);
  const run = useRun<RunKey, Awaited<ReturnType<typeof runWay>>>(`${way}:${runs}`, runWay);
  const [shownWay, shownRuns] = run ? (run.key.split(':') as [WayId, string]) : [way, String(runs)];
  const left = run?.value.left ?? 0;
  const start = (next: WayId) => {
    setWay(next);
    setRuns(1);
  };
  return (
    <MiniPlayground
      title="Zwei Tests, eine Tabelle"
      task="Wähle, wie die Tests ihre Daten trennen, und starte einen zweiten Lauf."
      onReset={() => start('none')}
      controls={<Select label="Wie werden die Daten getrennt?" value={way} options={WAYS} onChange={start} />}
      result={TEXT[shownWay](Number(shownRuns))}
      details={[
        { label: 'Tests', content: <MiniCode lang="text" code={WAY_TESTS} label="Die beiden Tests" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tint-note">
              Vereinfachtes Modell: Testanzeige und Datenbank sind nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt. Statt langer Zufallsnummern
              vergibt die Demo A1, A2 und so weiter.
            </p>
          ),
        },
      ]}
    >
      <pre className="tint-code">{WAY_CODE[shownWay]}</pre>
      <TestReport
        file={`Lauf ${shownRuns}`}
        label="Ergebnis der Tests"
        tests={
          run?.value.tests ?? [
            { name: 'stores a new order', status: 'open' },
            { name: 'stores exactly one order', status: 'open' },
          ]
        }
      />
      <div className="tint-foot">
        <p>
          Tabelle danach: <strong>{left === 1 ? '1 Zeile' : `${left} Zeilen`}</strong>
        </p>
        <button type="button" className="tint-btn" aria-disabled={runs >= MAX_RUNS} onClick={() => runs < MAX_RUNS && setRuns(runs + 1)}>
          Noch ein Lauf
        </button>
      </div>
    </MiniPlayground>
  );
}
