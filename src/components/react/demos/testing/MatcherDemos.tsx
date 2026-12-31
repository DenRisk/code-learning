'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-matcher.css';

// Drei Demos zur Lektion „Erwartungen und Matcher“. Grün und Rot werden hier ausgerechnet,
// die Meldungen stammen wörtlich (gekürzt) aus einem Lauf mit Vitest 5.1.2.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

/* ---------- Kleine Vergleichsfunktionen nach den Regeln der Matcher ---------- */

const ANY_NUMBER = Symbol('expect.any(Number)');
type Obj = Record<string, unknown>;

const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null;

/** strict: Felder mit undefined zählen, und beide Seiten müssen dieselbe Klasse haben */
function isEqual(received: unknown, expected: unknown, strict = false): boolean {
  if (expected === ANY_NUMBER) return typeof received === 'number';
  if (!isObject(received) || !isObject(expected)) return Object.is(received, expected);
  if (strict && Object.getPrototypeOf(received) !== Object.getPrototypeOf(expected)) return false;
  const keys = new Set([...Object.keys(received), ...Object.keys(expected)]);
  return [...keys].every((k) => (!strict || k in received === k in expected) && isEqual(received[k], expected[k], strict));
}

const matchesPart = (received: Obj, part: Obj) => Object.keys(part).every((k) => isEqual(received[k], part[k]));

/* ---------- 1. Ein Wertepaar, drei Matcher ---------- */

class CartLine {
  constructor(
    public id: number,
    public quantity: number,
  ) {}
}

const line = { id: 1, quantity: 2 };

type PairId = 'number' | 'content' | 'same' | 'missing' | 'class' | 'float';
type MatcherName = 'toBe' | 'toEqual' | 'toStrictEqual';

interface Pair {
  label: string;
  received: unknown;
  expected: unknown;
  receivedText: string;
  expectedText: string;
  messages: Partial<Record<MatcherName, string>>;
  text: ReactNode;
}

const PAIRS: Record<PairId, Pair> = {
  number: {
    label: 'Zwei gleiche Zahlen',
    received: 499,
    expected: 499,
    receivedText: '499',
    expectedText: '499',
    messages: {},
    text: <>Bei Zahlen, Strings und Booleans ist der Wert alles, was zählt. Alle drei sind sich einig.</>,
  },
  content: {
    label: 'Zwei Objekte, gleicher Inhalt',
    received: { id: 1, quantity: 2 },
    expected: { id: 1, quantity: 2 },
    receivedText: '{ id: 1, quantity: 2 }',
    expectedText: '{ id: 1, quantity: 2 }',
    messages: { toBe: 'expected { id: 1, quantity: 2 } to be { id: 1, quantity: 2 }' },
    text: (
      <>
        Der Inhalt ist gleich, aber es sind zwei Objekte. Nur <code>toBe</code> stört sich daran.
      </>
    ),
  },
  same: {
    label: 'Zweimal dasselbe Objekt',
    received: line,
    expected: line,
    receivedText: 'line',
    expectedText: 'line',
    messages: {},
    text: (
      <>
        Beide Seiten sind dieselbe Variable, also dasselbe Objekt. Damit ist auch <code>toBe</code> zufrieden.
      </>
    ),
  },
  missing: {
    label: 'Ein Feld mit undefined',
    received: { id: 1, coupon: undefined },
    expected: { id: 1 },
    receivedText: '{ id: 1, coupon: undefined }',
    expectedText: '{ id: 1 }',
    messages: {
      toBe: 'expected { id: 1, coupon: undefined } to be { id: 1 }',
      toStrictEqual: 'expected { id: 1, coupon: undefined } to strictly equal { id: 1 }',
    },
    text: (
      <>
        Nur für <code>toEqual</code> ist <code>undefined</code> dasselbe wie ein fehlendes Feld.
      </>
    ),
  },
  class: {
    label: 'Klasse und einfaches Objekt',
    received: new CartLine(1, 2),
    expected: { id: 1, quantity: 2 },
    receivedText: 'new CartLine(1, 2)',
    expectedText: '{ id: 1, quantity: 2 }',
    messages: {
      toBe: 'expected CartLine{ id: 1, quantity: 2 } to be { id: 1, quantity: 2 }',
      toStrictEqual: 'expected CartLine{ id: 1, quantity: 2 } to strictly equal { id: 1, quantity: 2 }',
    },
    text: (
      <>
        Die Felder sind gleich, die Klasse nicht. Nur <code>toEqual</code> übergeht das.
      </>
    ),
  },
  float: {
    label: 'Kommazahlen',
    received: 0.1 + 0.2,
    expected: 0.3,
    receivedText: '0.1 + 0.2',
    expectedText: '0.3',
    messages: {
      toBe: 'expected 0.30000000000000004 to be 0.3',
      toEqual: 'expected 0.30000000000000004 to deeply equal 0.3',
      toStrictEqual: 'expected 0.30000000000000004 to strictly equal 0.3',
    },
    text: (
      <>
        Die Zahlen sind wirklich verschieden. Hier hilft <code>toBeCloseTo</code>.
      </>
    ),
  },
};

const PAIR_OPTIONS = (Object.keys(PAIRS) as PairId[]).map((value) => ({ value, label: PAIRS[value].label }));

const RUN: Record<MatcherName, (received: unknown, expected: unknown) => boolean> = {
  toBe: (r, e) => Object.is(r, e),
  toEqual: (r, e) => isEqual(r, e),
  toStrictEqual: (r, e) => isEqual(r, e, true),
};

export function GleichheitDemo() {
  const [id, setId] = useState<PairId>('content');
  const pair = PAIRS[id];
  const tests: TestCase[] = (Object.keys(RUN) as MatcherName[]).map((name) => {
    const ok = RUN[name](pair.received, pair.expected);
    return { name, status: ok ? 'pass' : 'fail', message: ok ? undefined : pair.messages[name] };
  });
  return (
    <MiniPlayground
      title="Drei Matcher, ein Wertepaar"
      task="Rate zuerst: Welche Matcher werden rot?"
      onReset={() => setId('content')}
      controls={<Select label="Wertepaar" value={id} options={PAIR_OPTIONS} onChange={setId} />}
      result={pair.text}
      details={[{ label: 'Hinweis', content: <p className="tma-note">{MODEL}</p> }]}
    >
      <dl className="tma-pair">
        <div>
          <dt>Erhalten</dt>
          <dd>{pair.receivedText}</dd>
        </div>
        <div>
          <dt>Erwartet</dt>
          <dd>{pair.expectedText}</dd>
        </div>
      </dl>
      <TestReport tests={tests} label="Ergebnis je Matcher" />
    </MiniPlayground>
  );
}

/* ---------- 2. Wie genau soll der Test sein? ---------- */

type ChangeId = 'none' | 'id' | 'note' | 'total' | 'status';

const EXPECTED = { id: 1041, status: 'open', total: 2598 };

const CHANGES: Record<ChangeId, { label: string; order: Obj; diff: [string, string][]; text: ReactNode }> = {
  none: {
    label: 'Nichts',
    order: { id: 1041, status: 'open', total: 2598 },
    diff: [],
    text: <>Alle drei Tests sind grün. Der Unterschied zeigt sich erst, wenn sich etwas ändert.</>,
  },
  id: {
    label: 'Neue Bestellnummer (in Ordnung)',
    order: { id: 1042, status: 'open', total: 2598 },
    diff: [
      ['-', '"id": 1041,'],
      ['+', '"id": 1042,'],
    ],
    text: <>Kein Fehler, trotzdem ist der erste Test rot. Die Nummer vergibt der Shop, sie gehört nicht fest in den Test.</>,
  },
  note: {
    label: 'Neues Feld note (in Ordnung)',
    order: { id: 1041, status: 'open', total: 2598, note: '' },
    diff: [['+', '"note": "",']],
    text: (
      <>
        <code>toEqual</code> verlangt alle Felder und meldet auch neue. <code>toMatchObject</code> schaut nur auf <code>total</code>.
      </>
    ),
  },
  total: {
    label: 'Falsche Summe (Fehler)',
    order: { id: 1041, status: 'open', total: 1299 },
    diff: [
      ['-', '"total": 2598,'],
      ['+', '"total": 1299,'],
    ],
    text: <>Ein echter Fehler, und alle drei finden ihn. Die Summe steht in jeder Erwartung.</>,
  },
  status: {
    label: 'Falscher Status (Fehler)',
    order: { id: 1041, status: 'paid', total: 2598 },
    diff: [
      ['-', '"status": "open",'],
      ['+', '"status": "paid",'],
    ],
    text: (
      <>
        Ein echter Fehler, aber der dritte Test bleibt grün: <code>status</code> steht nicht in seiner Erwartung.
      </>
    ),
  },
};

const CHANGE_OPTIONS = (Object.keys(CHANGES) as ChangeId[]).map((value) => ({ value, label: CHANGES[value].label }));

const PARTIAL_TESTS: { name: string; run: (order: Obj) => boolean }[] = [
  { name: 'toEqual, alles fest', run: (o) => isEqual(o, EXPECTED) },
  { name: 'toEqual, id: any(Number)', run: (o) => isEqual(o, { ...EXPECTED, id: ANY_NUMBER }) },
  { name: 'toMatchObject, nur total', run: (o) => matchesPart(o, { total: 2598 }) },
];

const PARTIAL_CODE = `// 1. toEqual, alles fest
expect(order).toEqual({
  id: 1041, status: 'open', total: 2598,
});

// 2. toEqual, id: any(Number)
expect(order).toEqual({
  id: expect.any(Number),
  status: 'open',
  total: 2598,
});

// 3. toMatchObject, nur total
expect(order).toMatchObject({ total: 2598 });`;

function Diff({ lines }: { lines: [string, string][] }) {
  return (
    <span className="tma-diff">
      {lines.map(([sign, text]) => (
        <span key={sign}>
          {sign} {text}
        </span>
      ))}
    </span>
  );
}

export function TeilvergleichDemo() {
  const [id, setId] = useState<ChangeId>('none');
  const change = CHANGES[id];
  const tests: TestCase[] = PARTIAL_TESTS.map(({ name, run }) => {
    const ok = run(change.order);
    return { name, status: ok ? 'pass' : 'fail', message: ok ? undefined : <Diff lines={change.diff} /> };
  });
  return (
    <MiniPlayground
      title="Zu streng oder zu locker?"
      task="Ändere die Bestellung. Welcher Test wird zu Recht rot, welcher zu Unrecht?"
      onReset={() => setId('none')}
      controls={<Select label="Was hat sich geändert?" value={id} options={CHANGE_OPTIONS} onChange={setId} />}
      result={change.text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={PARTIAL_CODE} label="Die drei Tests" /> },
        { label: 'Hinweis', content: <p className="tma-note">{MODEL}</p> },
      ]}
    >
      <TestReport tests={tests} file="order.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 3. toThrow: Aufruf oder Funktion ---------- */

function applyDiscount(total: number, percent: number): number {
  if (percent < 0 || percent > 100) {
    throw new RangeError('percent must be between 0 and 100');
  }
  return Math.round((total * (100 - percent)) / 100);
}

type Form = 'call' | 'function';

interface ThrowRun {
  ok: boolean;
  message?: string;
  /** Was der Reihe nach passiert */
  steps: string[];
}

/** Spielt beide Schreibweisen mit der echten Funktion durch */
function runThrowTest(form: Form, percent: number): ThrowRun {
  if (form === 'call') {
    let value: number;
    try {
      value = applyDiscount(1000, percent);
    } catch (error) {
      return {
        ok: false,
        message: String(error),
        steps: ['applyDiscount läuft sofort und wirft.', 'Der Fehler bricht den Test ab. expect wird nie aufgerufen.'],
      };
    }
    return {
      ok: false,
      message: 'expected error to be instance of RangeError',
      steps: [`applyDiscount läuft sofort und gibt ${value} zurück.`, `toThrow bekommt eine Zahl und kann sie nicht aufrufen.`],
    };
  }
  const callback = () => applyDiscount(1000, percent);
  const steps = ['expect bekommt die Funktion. Noch ist nichts passiert.'];
  try {
    callback();
  } catch (error) {
    const ok = error instanceof RangeError;
    return {
      ok,
      steps: [...steps, 'toThrow ruft sie auf, fängt den RangeError und ist zufrieden.'],
    };
  }
  return {
    ok: false,
    message: "expected function to throw an error, but it didn't",
    steps: [...steps, 'toThrow ruft sie auf, aber es kommt kein Fehler. 10 Prozent sind erlaubt.'],
  };
}

export function ToThrowDemo() {
  const [form, setForm] = useState<Form>('call');
  const [percent, setPercent] = useState<120 | 10>(120);
  const run = runThrowTest(form, percent);
  const call = `applyDiscount(1000, ${percent})`;
  return (
    <MiniPlayground
      title="Wer fängt den Fehler?"
      task="Schalte vom Aufruf auf die Funktion um."
      onReset={() => {
        setForm('call');
        setPercent(120);
      }}
      controls={
        <>
          <Segmented
            label="expect bekommt"
            value={form}
            options={[
              { value: 'call', label: 'den Aufruf' },
              { value: 'function', label: 'eine Funktion' },
            ]}
            onChange={setForm}
          />
          <Toggle label="10 statt 120 Prozent" checked={percent === 10} onChange={(on) => setPercent(on ? 10 : 120)} />
        </>
      }
      result={
        <ol className="tma-steps">
          {run.steps.map((step, i) => (
            <li key={i}>
              <span>{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      }
      details={[{ label: 'Hinweis', content: <p className="tma-note">{MODEL}</p> }]}
    >
      <pre className="tma-code">
        <code>{`expect(${form === 'call' ? call : `() => ${call}`})\n  .toThrow(RangeError);`}</code>
      </pre>
      <TestReport tests={[{ name: 'rejects a discount above 100 percent', status: run.ok ? 'pass' : 'fail', message: run.message }]} file="discount.test.ts" />
    </MiniPlayground>
  );
}
