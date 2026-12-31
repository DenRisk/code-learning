'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-warum-testen.css';

// Drei kleine Demos zur Lektion „Warum testen?“. Grün und Rot rechnen die echten Funktionen aus,
// die Meldungen stammen wörtlich aus einem Lauf mit Vitest 5.1.2.

const euro = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

function ModelNote() {
  return <p className="twt-note">Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die Funktionen laufen wirklich.</p>;
}

/** Wie `expect(actual).toBe(expected)`, mit der Meldung von Vitest */
function toBe(name: string, actual: number, expected: number): TestCase {
  return Object.is(actual, expected)
    ? { name, status: 'pass' }
    : { name, status: 'fail', message: `expected ${actual} to be ${expected} // Object.is equality` };
}

/* ---------- 1. Rabatt ändern: von Hand prüfen oder mit Tests ---------- */

type Discount = (total: number, percent: number) => number;
type Change = 'none' | 'refactor' | 'round' | 'guard';

function assertPercent(percent: number) {
  if (percent < 0 || percent > 100) throw new RangeError('percent must be between 0 and 100');
}

const DISCOUNTS: Record<Change, { fn: Discount; code: string }> = {
  none: {
    fn: (total, percent) => {
      assertPercent(percent);
      return Math.round((total * (100 - percent)) / 100);
    },
    code: 'if (percent < 0 || percent > 100) {\n  throw new RangeError(…);\n}\nreturn Math.round(\n  (total * (100 - percent)) / 100\n);',
  },
  refactor: {
    fn: (total, percent) => {
      assertPercent(percent);
      const rest = 100 - percent;
      return Math.round((total * rest) / 100);
    },
    code: 'if (percent < 0 || percent > 100) {\n  throw new RangeError(…);\n}\nconst rest = 100 - percent;\nreturn Math.round((total * rest) / 100);',
  },
  round: {
    fn: (total, percent) => {
      assertPercent(percent);
      return (total * (100 - percent)) / 100;
    },
    code: 'if (percent < 0 || percent > 100) {\n  throw new RangeError(…);\n}\nreturn (total * (100 - percent)) / 100;',
  },
  guard: {
    fn: (total, percent) => Math.round((total * (100 - percent)) / 100),
    code: 'return Math.round(\n  (total * (100 - percent)) / 100\n);',
  },
};

function runDiscountTests(applyDiscount: Discount): TestCase[] {
  const rejects = 'rejects more than 100 percent';
  let thrown = false;
  try {
    applyDiscount(5000, 120);
  } catch (e) {
    thrown = e instanceof RangeError;
  }
  return [
    toBe('takes 10 percent off 100 euros', applyDiscount(10000, 10), 9000),
    toBe('keeps the price at 0 percent', applyDiscount(4999, 0), 4999),
    toBe('rounds to whole cents', applyDiscount(1999, 15), 1699),
    thrown ? { name: rejects, status: 'pass' } : { name: rejects, status: 'fail', message: "expected function to throw an error, but it didn't" },
  ];
}

const DISCOUNT_TESTS = `test('takes 10 percent off 100 euros', () => {
  expect(applyDiscount(10000, 10)).toBe(9000);
});
test('keeps the price at 0 percent', () => {
  expect(applyDiscount(4999, 0)).toBe(4999);
});
test('rounds to whole cents', () => {
  expect(applyDiscount(1999, 15)).toBe(1699);
});
test('rejects more than 100 percent', () => {
  expect(() => applyDiscount(5000, 120))
    .toThrow(RangeError);
});`;

const WITH_TESTS: Record<Change, string> = {
  none: 'So war der Code vorher. Alle vier Tests sind grün.',
  refactor: 'Der Code sieht anders aus, die Ergebnisse sind gleich. Die Tests bleiben grün, du kannst den Umbau behalten.',
  round: 'Bei 19,99 € und 15 % kommt ein Bruchteil eines Cents heraus. Der Test meldet es sofort.',
  guard: '120 % Rabatt ergeben jetzt einen negativen Preis. Der Test meldet es sofort.',
};

export function RabattDemo() {
  const [change, setChange] = useState<Change>('round');
  const [mode, setMode] = useState<'hand' | 'tests'>('hand');
  const { fn, code } = DISCOUNTS[change];
  return (
    <MiniPlayground
      title="Wer bemerkt die Änderung?"
      task="Prüfe jede Änderung zuerst von Hand, dann mit Tests."
      onReset={() => {
        setChange('round');
        setMode('hand');
      }}
      controls={
        <>
          <Select
            label="Änderung an applyDiscount"
            value={change}
            onChange={setChange}
            options={[
              { value: 'round', label: 'Math.round entfernt' },
              { value: 'guard', label: 'Prüfung der Prozente entfernt' },
              { value: 'refactor', label: 'Umgebaut, gleiches Verhalten' },
              { value: 'none', label: 'Keine Änderung' },
            ]}
          />
          <Segmented
            label="Geprüft wird"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'hand', label: 'Von Hand' },
              { value: 'tests', label: 'Mit Tests' },
            ]}
          />
        </>
      }
      result={mode === 'hand' ? 'Diese eine Probe stimmt bei allen vier Fassungen. Schalte auf „Mit Tests“ um.' : WITH_TESTS[change]}
      details={[
        { label: 'Funktion', content: <MiniCode lang="text" code={code} label="Inhalt von applyDiscount" /> },
        {
          label: 'Tests',
          content: (
            <>
              <ModelNote />
              <MiniCode lang="text" code={DISCOUNT_TESTS} label="discount.test.ts" />
            </>
          ),
        },
      ]}
    >
      {mode === 'hand' ? (
        <div className="twt-card">
          <p className="twt-label">Probe an der Kasse</p>
          <p className="twt-sum">
            {euro(10000)} minus 10 % = <strong>{euro(fn(10000, 10))}</strong>
          </p>
          <p>Sieht richtig aus.</p>
        </div>
      ) : (
        <TestReport file="discount.test.ts" tests={runDiscountTests(fn)} />
      )}
    </MiniPlayground>
  );
}

/* ---------- 2. Vom gemeldeten Fehler zum Regressionstest ---------- */

type CartItem = { id: number; name: string; price: number; quantity: number };
type CartTotal = (items: CartItem[]) => number;

const totalFixed: CartTotal = (items) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
// Bewusst falsch: vergisst die Menge
const totalBuggy: CartTotal = (items) => items.reduce((sum, i) => sum + i.price, 0);

const MUG: CartItem = { id: 1, name: 'Mug', price: 1200, quantity: 1 };
const BEANS: CartItem = { id: 2, name: 'Beans', price: 899, quantity: 1 };
const TWO_MUGS: CartItem[] = [{ ...MUG, quantity: 2 }];

const cartCode = (fixed: boolean, guarded: boolean) => `function cartTotal(items: CartItem[]): number {
  return items.reduce(
    (sum, i) => sum + i.price${fixed ? ' * i.quantity' : ''},
    0,
  );
}

test('returns 0 for an empty cart', () => {
  expect(cartTotal([])).toBe(0);
});
test('adds up two products', () => {
  // Mug 1200, Beans 899, je einmal
  expect(cartTotal([mug, beans])).toBe(2099);
});${
  guarded
    ? `
test('multiplies price by quantity', () => {
  const twoMugs = { ...mug, quantity: 2 };
  expect(cartTotal([twoMugs])).toBe(2400);
});`
    : ''
}`;

export function RegressionstestDemo() {
  const [guarded, setGuarded] = useState(false);
  const [fixed, setFixed] = useState(false);
  const cartTotal = fixed ? totalFixed : totalBuggy;
  const tests = [
    toBe('returns 0 for an empty cart', cartTotal([]), 0),
    toBe('adds up two products', cartTotal([MUG, BEANS]), 2099),
    ...(guarded ? [toBe('multiplies price by quantity', cartTotal(TWO_MUGS), 2400)] : []),
  ];
  const paid = cartTotal(TWO_MUGS);
  return (
    <MiniPlayground
      title="Vom Fehler zum Regressionstest"
      task="Schreibe zuerst den Test, behebe dann den Fehler. Nimm die Korrektur danach wieder zurück."
      onReset={() => {
        setGuarded(false);
        setFixed(false);
      }}
      controls={
        <>
          <Toggle label="Test für den Fehler schreiben" checked={guarded} onChange={setGuarded} />
          <Toggle label="Fehler beheben" checked={fixed} onChange={setFixed} />
        </>
      }
      result={
        guarded
          ? fixed
            ? 'Alles grün. Kommt der Fehler zurück, wird der neue Test sofort rot.'
            : 'Der neue Test ist rot. Er zeigt genau den Fehler, den der Kunde gemeldet hat.'
          : fixed
            ? 'Der Fehler ist weg, aber kein Test achtet darauf. Kommt er zurück, bleibt alles grün.'
            : 'Alle Tests sind grün, und trotzdem ist der Betrag falsch. Kein Test kauft zwei gleiche Tassen.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <ModelNote />
              <MiniCode lang="text" code={cartCode(fixed, guarded)} label="cartTotal und seine Tests" />
            </>
          ),
        },
      ]}
    >
      <Facts
        items={[
          { label: 'Ein Kunde kauft', value: `2 Tassen zu ${euro(MUG.price)}` },
          { label: 'Der Shop berechnet', value: `${euro(paid)}, ${paid === 2400 ? 'richtig' : 'falsch'}`, tone: paid === 2400 ? 'good' : 'bad' },
        ]}
      />
      <TestReport file="cart.test.ts" tests={tests} />
    </MiniPlayground>
  );
}

/* ---------- 3. Lohnt sich hier ein Test? ---------- */

interface Case {
  code: string;
  text: string;
  worth: boolean;
  why: string;
}

const CASES: readonly Case[] = [
  {
    code: 'applyDiscount(total, percent)',
    text: 'Berechnet den Rabatt für jede Bestellung.',
    worth: true,
    why: 'Es geht um Geld, die Funktion hat mehrere Fälle, und ein falscher Cent fällt von Hand kaum auf.',
  },
  {
    code: "const SHOP_NAME = 'Coffee Corner';",
    text: 'Der Name des Shops als Konstante.',
    worth: false,
    why: 'Der Test würde dieselbe Zeile nur noch einmal abschreiben.',
  },
  {
    code: 'cartTotal(items)',
    text: 'Ein Kunde hat gestern eine falsche Summe gemeldet.',
    worth: true,
    why: 'Der Fehler ist schon einmal passiert. Ein Test verhindert, dass er unbemerkt zurückkommt.',
  },
  {
    code: 'Math.round(1699.15)',
    text: 'Rundet JavaScript richtig?',
    worth: false,
    why: 'Das ist nicht dein Code. Prüfe, ob deine Funktion richtig rundet.',
  },
  {
    code: '<ChristmasBannerDraft />',
    text: 'Ein Entwurf für ein Gespräch. Danach wird er gelöscht.',
    worth: false,
    why: 'Der Code ändert sich nicht mehr, also hätte der Test nie etwas zu melden. Wird der Entwurf doch übernommen, gilt das nicht mehr.',
  },
];

export function LohntSichDemo() {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const current = CASES[index]!;
  const next = () => {
    setIndex((index + 1) % CASES.length);
    setAnswer(null);
  };
  return (
    <MiniPlayground
      title="Lohnt sich hier ein Test?"
      task="Entscheide zuerst selbst, dann siehst du eine Empfehlung mit Begründung."
      onReset={() => {
        setIndex(0);
        setAnswer(null);
      }}
      result={
        answer === null ? (
          'Überlege: Wie schlimm wäre ein Fehler, und würde ihn jemand bemerken?'
        ) : (
          <>
            {answer === current.worth ? 'Sehe ich auch so.' : 'Ich würde anders entscheiden.'} <strong>Empfehlung: {current.worth ? 'Ja' : 'Nein'}.</strong> {current.why}
          </>
        )
      }
    >
      <div className="twt-card twt-case">
        <p className="twt-label">
          Fall {index + 1} von {CASES.length}
        </p>
        <code>{current.code}</code>
        <p>{current.text}</p>
      </div>
      <div className="twt-buttons">
        <button type="button" className="twt-btn" aria-pressed={answer === true} onClick={() => setAnswer(true)}>
          Ja, testen
        </button>
        <button type="button" className="twt-btn" aria-pressed={answer === false} onClick={() => setAnswer(false)}>
          Nein
        </button>
        <button type="button" className="twt-btn twt-next" onClick={next}>
          {index === CASES.length - 1 ? 'Von vorn' : 'Nächster Fall'}
        </button>
      </div>
    </MiniPlayground>
  );
}
