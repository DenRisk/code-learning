'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-requests-msw.css';

// Drei Demos zur Lektion „Requests ersetzen mit MSW“. MSW läuft hier nicht, und es geht kein Request ins Netz:
// Kleine Ersatzfunktionen folgen denselben Regeln (Methode und Adresse vergleichen, echte Response zurückgeben).
// Die Meldungen stammen wörtlich aus einem Lauf mit Vitest 5.1.2 und MSW 3.0.13.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, MSW läuft hier nicht. Die Meldungen sind aus einem echten Lauf übernommen.';
const NOTE = { label: 'Hinweis', content: <p className="tmsw-note">{MODEL}</p> };

type CartItem = { id: number; name: string; price: number; quantity: number };
/** Nur der Teil von fetch, den loadCart benutzt */
type Fetch = (url: string, init?: { method?: string }) => Promise<Response>;

const CART_URL = 'https://shop.test/api/cart';
const mug: CartItem = { id: 7, name: 'Mug', price: 1299, quantity: 2 };

/* ---------- 1. fetch ersetzen oder den Server ersetzen ---------- */

type ChangeId = 'none' | 'url' | 'method' | 'text';

const checkOk = (response: Response) => {
  if (!response.ok) throw new Error(`cart failed: ${response.status}`);
};

interface Change {
  label: string;
  code: string;
  load: (fetch: Fetch) => Promise<CartItem[]>;
  works: boolean;
  messages: { mock?: string; msw?: string };
  text: ReactNode;
}

const CHANGES: Record<ChangeId, Change> = {
  none: {
    label: 'Nichts',
    code: `await fetch('…/api/cart')`,
    load: async (fetch) => {
      const response = await fetch(CART_URL);
      checkOk(response);
      return response.json();
    },
    works: true,
    messages: {},
    text: <>Beide Tests sind grün. Der Unterschied zeigt sich erst bei einer Änderung.</>,
  },
  url: {
    label: 'Falsche Adresse (Fehler)',
    code: `await fetch('…/api/card')`,
    load: async (fetch) => {
      const response = await fetch('https://shop.test/api/card');
      checkOk(response);
      return response.json();
    },
    works: false,
    messages: { msw: 'TypeError: fetch failed' },
    text: (
      <>
        <code>vi.fn</code> antwortet auf jede Adresse. Bei MSW passt kein Handler, der Test wird rot.
      </>
    ),
  },
  method: {
    label: 'POST statt GET (Fehler)',
    code: `await fetch('…/api/cart', { method: 'POST' })`,
    load: async (fetch) => {
      const response = await fetch(CART_URL, { method: 'POST' });
      checkOk(response);
      return response.json();
    },
    works: false,
    messages: { msw: 'TypeError: fetch failed' },
    text: (
      <>
        Die Adresse stimmt, die Methode nicht. Der Handler gilt nur für GET, <code>vi.fn</code> merkt nichts.
      </>
    ),
  },
  text: {
    label: 'text() statt json() (Umbau)',
    code: `const text = await response.text();\nreturn JSON.parse(text);`,
    load: async (fetch) => {
      const response = await fetch(CART_URL);
      checkOk(response);
      return JSON.parse(await response.text());
    },
    works: true,
    messages: { mock: 'TypeError: response.text is not a function' },
    text: (
      <>
        Die App funktioniert. Rot ist nur der Test, dessen nachgebaute Antwort kein <code>text()</code> hat.
      </>
    ),
  },
};

const CHANGE_OPTIONS = (Object.keys(CHANGES) as ChangeId[]).map((value) => ({ value, label: CHANGES[value].label }));

/** Wie vi.fn().mockResolvedValue({ ok: true, json }): sieht die Argumente nicht an */
const mockFetch: Fetch = async () => ({ ok: true, json: async () => [mug] }) as unknown as Response;

/** Wie MSW mit einem Handler für GET und onUnhandledFrame: 'error' */
const mswFetch: Fetch = async (url, init) => {
  if ((init?.method ?? 'GET') !== 'GET' || url !== CART_URL) throw new TypeError('fetch failed');
  return new Response(JSON.stringify([mug]), { status: 200 });
};

/** Der Test: loadCart muss genau die Tasse liefern */
async function runTest(change: Change, fetch: Fetch): Promise<boolean> {
  try {
    return JSON.stringify(await change.load(fetch)) === JSON.stringify([mug]);
  } catch {
    return false;
  }
}

const MOCK_CODE = `// 1. fetch ersetzen
vi.stubGlobal('fetch', vi.fn()
  .mockResolvedValue({
    ok: true,
    json: async () => [mug],
  }));

// 2. den Server ersetzen
http.get(cartUrl, () => {
  return HttpResponse.json([mug]);
});

// beide Tests prüfen dasselbe
expect(await loadCart()).toEqual([mug]);`;

export function FetchErsatzDemo() {
  const [id, setId] = useState<ChangeId>('none');
  const [run, setRun] = useState<{ id: ChangeId; mock: boolean; msw: boolean } | null>(null);
  const change = CHANGES[id];

  useEffect(() => {
    let active = true;
    Promise.all([runTest(CHANGES[id], mockFetch), runTest(CHANGES[id], mswFetch)]).then(([mock, msw]) => {
      if (active) setRun({ id, mock, msw });
    });
    return () => {
      active = false;
    };
  }, [id]);

  const row = (name: string, key: 'mock' | 'msw'): TestCase => {
    if (run?.id !== id) return { name, status: 'open' };
    return { name, status: run[key] ? 'pass' : 'fail', message: run[key] ? undefined : change.messages[key] };
  };

  return (
    <MiniPlayground
      title="Welcher Test merkt es?"
      task="Ändere loadCart. Wird der richtige Test rot?"
      onReset={() => setId('none')}
      controls={<Select label="Änderung in loadCart" value={id} options={CHANGE_OPTIONS} onChange={setId} />}
      result={change.text}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={MOCK_CODE} label="Die beiden Tests" /> }, NOTE]}
    >
      <pre className="tmsw-code">
        <code>{change.code}</code>
      </pre>
      <TestReport tests={[row('loads the cart (vi.fn)', 'mock'), row('loads the cart (MSW)', 'msw')]} file="cart.test.ts" />
      <div className="tmsw-app">
        <Facts items={[{ label: 'In der App', value: change.works ? 'Warenkorb lädt' : 'Warenkorb lädt nicht', tone: change.works ? 'good' : 'bad' }]} />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Antwort umschalten ---------- */

type AnswerId = 'ok' | 'empty' | 'status' | 'network' | 'noContent' | 'slow';

interface Answer {
  label: string;
  code: string;
  /** null: Es kommt keine Antwort an */
  response: { status: number; body: string | null } | null;
  /** Woran fetch scheitert, wenn keine Antwort kommt */
  fails?: string;
  check: string;
  text: ReactNode;
}

const ANSWERS: Record<AnswerId, Answer> = {
  ok: {
    label: 'Erfolg',
    code: 'return HttpResponse.json([mug]);',
    response: { status: 200, body: JSON.stringify([mug]) },
    check: 'toEqual([mug])',
    text: <>Der Normalfall: eine Antwort mit Status 200 und gültigem JSON.</>,
  },
  empty: {
    label: 'Leere Liste',
    code: 'return HttpResponse.json([]);',
    response: { status: 200, body: '[]' },
    check: 'toEqual([])',
    text: (
      <>
        Auch ein Erfolg. <code>[]</code> ist gültiges JSON.
      </>
    ),
  },
  status: {
    label: 'Status 500',
    code: 'return new HttpResponse(\n  null, { status: 500 });',
    response: { status: 500, body: null },
    check: "rejects.toThrow('cart failed: 500')",
    text: (
      <>
        <code>fetch</code> ist zufrieden, denn es kam eine Antwort. Erst <code>loadCart</code> macht daraus einen Fehler.
      </>
    ),
  },
  network: {
    label: 'Netzwerkfehler',
    code: 'return HttpResponse.error();',
    response: null,
    fails: 'TypeError: fetch failed',
    check: 'rejects.toThrow(TypeError)',
    text: (
      <>
        Es kommt keine Antwort, also gibt es auch kein <code>response.ok</code>. Hier scheitert schon <code>fetch</code>.
      </>
    ),
  },
  noContent: {
    label: 'Status 204 ohne Body',
    code: 'return new HttpResponse(\n  null, { status: 204 });',
    response: { status: 204, body: null },
    check: 'toEqual([])',
    text: (
      <>
        <code>response.ok</code> ist <code>true</code>, aber ein leerer Body ist kein JSON. Der Test ist rot, bis <code>loadCart</code> 204 abfängt.
      </>
    ),
  },
  slow: {
    label: 'Antwort kommt nie',
    code: "await delay('infinite');\nreturn HttpResponse.json([]);",
    response: null,
    fails: 'TimeoutError',
    check: "rejects.toThrow('timeout')",
    text: (
      <>
        Nach Ablauf der Frist bricht <code>AbortSignal.timeout</code> den Request ab.
      </>
    ),
  },
};

const ANSWER_OPTIONS = (Object.keys(ANSWERS) as AnswerId[]).map((value) => ({ value, label: ANSWERS[value].label }));

/** Geht denselben Weg wie loadCart: Antwort da? ok? gültiges JSON? */
function traceLoadCart({ response: answer, fails }: Answer): Fact[] {
  if (!answer) {
    return [
      { label: 'fetch', value: 'scheitert', tone: 'bad' },
      { label: 'response.ok', value: 'gibt es nicht' },
      { label: 'loadCart', value: fails, tone: 'bad' },
    ];
  }
  const response = new Response(answer.body, { status: answer.status });
  const facts: Fact[] = [
    { label: 'fetch', value: `Antwort mit Status ${response.status}`, tone: 'good' },
    { label: 'response.ok', value: String(response.ok), tone: response.ok ? 'good' : 'bad' },
  ];
  if (!response.ok) return [...facts, { label: 'loadCart', value: `Error: cart failed: ${response.status}`, tone: 'bad' }];
  try {
    const items: CartItem[] = JSON.parse(answer.body ?? '');
    const value = items.length ? items.map((item) => `${item.quantity} × ${item.name}`).join(', ') : '[] (leer)';
    return [...facts, { label: 'loadCart', value, tone: 'good' }];
  } catch {
    // Der Text der Meldung hängt vom Browser ab, deshalb der aus dem Testlauf
    return [...facts, { label: 'loadCart', value: 'SyntaxError: Unexpected end of JSON input', tone: 'bad' }];
  }
}

const LOAD_CODE = `async function loadCart(limit = 5000) {
  const response = await fetch(cartUrl, {
    signal: AbortSignal.timeout(limit),
  });
  if (!response.ok) {
    throw new Error(
      \`cart failed: \${response.status}\`);
  }
  return response.json();
}`;

export function AntwortDemo() {
  const [id, setId] = useState<AnswerId>('ok');
  const answer = ANSWERS[id];
  return (
    <MiniPlayground
      title="Was kommt in loadCart an?"
      task="Wähle, wie der Handler antwortet."
      onReset={() => setId('ok')}
      controls={<Select label="Antwort des Handlers" value={id} options={ANSWER_OPTIONS} onChange={setId} />}
      result={answer.text}
      details={[
        { label: 'loadCart', content: <MiniCode lang="text" code={LOAD_CODE} label="Die geprüfte Funktion" /> },
        { label: 'Hinweis', content: <p className="tmsw-note">Vereinfachtes Modell: MSW läuft hier nicht, und es geht kein Request ins Netz. Die Meldungen stammen aus einem echten Lauf in Node.</p> },
      ]}
    >
      <pre className="tmsw-code">
        <code>{answer.code}</code>
      </pre>
      <Facts items={[...traceLoadCart(answer), { label: 'Prüfung im Test', value: <code>{answer.check}</code> }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Zurücksetzen ---------- */

interface Handler {
  status: number;
  label: string;
}

const BASE: Handler = { status: 200, label: 'Warenkorb, Status 200' };
const OVERRIDE: Handler = { status: 500, label: 'Fehler, Status 500' };

type TestId = 'fails' | 'loads';
const NAMES: Record<TestId, string> = { fails: 'rejects when the server fails', loads: 'loads the cart' };

/** Spielt beide Tests mit einer gemeinsamen Handler-Liste durch. Der erste Handler antwortet. */
function runSuite(order: TestId[], reset: boolean) {
  let handlers = [BASE];
  let seen: Handler[] = handlers;
  const tests: TestCase[] = order.map((test) => {
    if (test === 'fails') handlers = [OVERRIDE, ...handlers];
    if (test === 'loads') seen = handlers;
    const { status } = handlers[0];
    const ok = test === 'fails' ? status === 500 : status === 200;
    if (reset) handlers = [BASE];
    return { name: NAMES[test], status: ok ? 'pass' : 'fail', message: ok ? undefined : `Error: cart failed: ${status}` };
  });
  return { tests, seen };
}

export function ZuruecksetzenMswDemo() {
  const [reset, setReset] = useState(false);
  const [swapped, setSwapped] = useState(false);
  const { tests, seen } = runSuite(swapped ? ['loads', 'fails'] : ['fails', 'loads'], reset);
  return (
    <MiniPlayground
      title="Der Fehler bleibt liegen"
      task="Bring beide Tests auf Grün. Es gibt zwei Wege, aber nur einer ist gut."
      onReset={() => {
        setReset(false);
        setSwapped(false);
      }}
      controls={
        <>
          <Toggle label="resetHandlers nach jedem Test" checked={reset} onChange={setReset} />
          <Toggle label="Reihenfolge tauschen" checked={swapped} onChange={setSwapped} />
        </>
      }
      result={
        reset ? (
          <>Jeder Test beginnt mit den Handlern aus setupServer. Die Reihenfolge ist egal.</>
        ) : swapped ? (
          <>Grün, aber nur zufällig: Der Handler mit 500 bleibt auch hier liegen und träfe den nächsten Test.</>
        ) : (
          <>Der Handler aus dem ersten Test steht noch vorne und antwortet auch im zweiten.</>
        )
      }
      details={[NOTE]}
    >
      <p className="tmsw-label" id="tmsw-stack-label">
        Handler, während „loads the cart“ läuft:
      </p>
      <ol className="tmsw-stack" aria-labelledby="tmsw-stack-label">
        {seen.map((handler, i) => (
          <li key={handler.status} data-active={i === 0}>
            <span>{handler.label}</span>
            <span>{i === 0 ? 'antwortet' : 'kommt nicht dran'}</span>
          </li>
        ))}
      </ol>
      <TestReport tests={tests} file="cart.test.ts" />
    </MiniPlayground>
  );
}
