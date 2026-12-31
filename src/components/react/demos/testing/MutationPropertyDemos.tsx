'use client';

import { useState, type ReactNode } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-mutation-property.css';

// Drei Demos zur Lektion „Tests testen“. Grün und Rot werden mit den echten Funktionen ausgerechnet.
// Mutanten, Meldungen und Gegenbeispiele stammen aus Läufen mit Stryker 10.3, fast-check 5.0.1 und Vitest 5.1.2.

/* ---------- 1. Mutant überlebt oder wird getötet ---------- */

type MutantId = 'true' | 'false' | 'gt' | 'lt' | 'block';

interface Mutant {
  label: string;
  /** Die geänderte Zeile */
  line: string;
  run: (total: number) => number | undefined;
}

const MUTANTS: Record<MutantId, Mutant> = {
  true: { label: 'Bedingung immer true', line: 'return true ? 0 : 499;', run: () => 0 },
  false: { label: 'Bedingung immer false', line: 'return false ? 0 : 499;', run: () => 499 },
  gt: { label: '>= wird zu >', line: 'return total > 5000 ? 0 : 499;', run: (total) => (total > 5000 ? 0 : 499) },
  lt: { label: '>= wird zu <', line: 'return total < 5000 ? 0 : 499;', run: (total) => (total < 5000 ? 0 : 499) },
  block: { label: 'Funktion ohne Inhalt', line: '(Zeile entfernt)', run: () => undefined },
};

const MUTANT_IDS = Object.keys(MUTANTS) as MutantId[];
const MUTANT_OPTIONS = MUTANT_IDS.map((value) => ({ value, label: MUTANTS[value].label }));

const SHIPPING_TESTS = [
  { name: 'ships free for a large order', total: 8000, expected: 0 },
  { name: 'charges shipping for a small order', total: 2000, expected: 499 },
  { name: 'ships free from exactly 50 euros', total: 5000, expected: 0 },
];

/** Vitest schreibt die normale Null als +0 */
const show = (value: number | undefined) => (value === 0 ? '+0' : String(value));

function runShippingTests(mutant: Mutant, withBoundary: boolean): TestCase[] {
  return SHIPPING_TESTS.slice(0, withBoundary ? 3 : 2).map(({ name, total, expected }) => {
    const cost = mutant.run(total);
    const ok = Object.is(cost, expected);
    return { name, status: ok ? 'pass' : 'fail', message: ok ? undefined : `expected ${show(cost)} to be ${show(expected)}` };
  });
}

const isKilled = (tests: TestCase[]) => tests.some((t) => t.status === 'fail');

export function MutantenDemo() {
  const [id, setId] = useState<MutantId>('true');
  const [boundary, setBoundary] = useState(false);
  const mutant = MUTANTS[id];
  const tests = runShippingTests(mutant, boundary);
  const killed = isKilled(tests);
  const count = MUTANT_IDS.filter((m) => isKilled(runShippingTests(MUTANTS[m], boundary))).length;
  return (
    <MiniPlayground
      title="Wer tötet den Mutanten?"
      task="Finde den Mutanten, der überlebt. Schalte dann den dritten Test dazu."
      onReset={() => {
        setId('true');
        setBoundary(false);
      }}
      controls={
        <>
          <Select label="Mutant" value={id} options={MUTANT_OPTIONS} onChange={setId} />
          <Toggle label="Test für genau 50 € dazu" checked={boundary} onChange={setBoundary} />
        </>
      }
      result={
        <>
          <strong>{killed ? 'Getötet.' : 'Überlebt.'}</strong> {killed ? 'Mindestens ein Test merkt den Fehler.' : 'Der Code ist falsch, und alle Tests sind grün.'}{' '}
          Insgesamt getötet: {count} von {MUTANT_IDS.length}, also {(count / MUTANT_IDS.length) * 100}&nbsp;%.
        </>
      }
      details={[
        {
          label: 'Hinweis',
          content: (
            <p className="tmut-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die fünf Mutanten und die Meldungen sind aus einem Lauf mit Stryker und Vitest. Stryker selbst hört beim ersten roten Test auf.
            </p>
          ),
        },
      ]}
    >
      <pre className="tmut-diff">
        <code>
          <span data-sign="minus">- return total &gt;= 5000 ? 0 : 499;</span>
          <span data-sign="plus">+ {mutant.line}</span>
        </code>
      </pre>
      <TestReport tests={tests} file="shipping.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Vom Fund zum kleinsten Gegenbeispiel ---------- */

function splitRounded(total: number, parts: number): number[] {
  const part = Math.round(total / parts);
  return Array.from({ length: parts }, () => part);
}

function splitExact(total: number, parts: number): number[] {
  const part = Math.floor(total / parts);
  const rest = total % parts;
  return Array.from({ length: parts }, (_, i) => (i < rest ? part + 1 : part));
}

/** Alle Eingaben, bei denen die Eigenschaft rot war, in dieser Reihenfolge (seed 880) */
const SHRINK: readonly [total: number, parts: number][] = [
  [1501, 5],
  [751, 5],
  [376, 5],
  [188, 5],
  [94, 5],
  [47, 5],
  [24, 5],
  [12, 5],
  [6, 5],
  [3, 5],
  [2, 5],
  [1, 5],
  [1, 3],
  [1, 2],
];

const euro = (cents: number) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')} €`;

export function VerkleinernDemo() {
  const [step, setStep] = useState(0);
  const [fixed, setFixed] = useState(false);
  const [total, parts] = SHRINK[step];
  const rates = (fixed ? splitExact : splitRounded)(total, parts);
  const sum = rates.reduce((a, b) => a + b, 0);
  const diff = sum - total;
  const last = step === SHRINK.length - 1;
  let text: ReactNode;
  if (fixed) text = 'Die ersten Raten bekommen je einen Cent mehr, bis der Rest verteilt ist. Jetzt stimmt die Summe.';
  else if (step === 0) text = 'Das ist der erste Fund. Warum genau ein Cent fehlt, sieht man den Zahlen kaum an.';
  else if (last) text = 'Kleiner geht es nicht. Der Grund ist klar: 0,5 Cent werden zweimal aufgerundet.';
  else text = 'Verkleinert, und die Summe stimmt immer noch nicht. Also macht fast-check hier weiter.';
  return (
    <MiniPlayground
      title="Fund verkleinern"
      task="Schiebe den Regler nach rechts. Wann erkennst du den Fehler?"
      onReset={() => {
        setStep(0);
        setFixed(false);
      }}
      controls={
        <>
          <Slider label="Verkleinert" value={step} min={0} max={SHRINK.length - 1} unit="-mal" onChange={setStep} />
          <Toggle label="Code repariert" checked={fixed} onChange={setFixed} />
        </>
      }
      result={text}
      details={[
        {
          label: 'Hinweis',
          content: (
            <p className="tmut-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die 14 Eingaben sind aus einem Lauf mit fast-check (Startwert 880). Du siehst nur die roten. Dazwischen hat fast-check auch Eingaben probiert, die grün waren.
            </p>
          ),
        },
      ]}
    >
      <p className="tmut-call">
        splitAmount({total}, {parts})
      </p>
      <ul className="tmut-rates" aria-label="Raten">
        {rates.map((rate, i) => (
          <li key={i}>{euro(rate)}</li>
        ))}
      </ul>
      <dl className="tmut-sums">
        <div>
          <dt>Summe</dt>
          <dd>{euro(sum)}</dd>
        </div>
        <div>
          <dt>Betrag</dt>
          <dd>{euro(total)}</dd>
        </div>
      </dl>
      <TestReport
        file="split.test.ts"
        tests={[{ name: 'rates add up to the total', status: diff === 0 ? 'pass' : 'fail', message: diff === 0 ? undefined : `expected ${show(sum)} to be ${total}` }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Welche Eigenschaft findet den Fehler? ---------- */

type BugId = 'none' | 'cents' | 'swapped' | 'exact' | 'floor';
type Discount = (total: number, percent: number) => number;

interface Bug {
  label: string;
  line: string;
  run: Discount;
  /** Gegenbeispiel und Meldung aus fast-check, je Prüfung */
  messages: Partial<Record<PropId, string>>;
  text: ReactNode;
}

type PropId = 'range' | 'zero' | 'whole' | 'example';

const BUGS: Record<BugId, Bug> = {
  none: {
    label: 'Kein Fehler',
    line: 'Math.round((total * (100 - percent)) / 100)',
    run: (total, percent) => Math.round((total * (100 - percent)) / 100),
    messages: {},
    text: 'Alle vier sind grün. Baue einen Fehler ein und schau, wer ihn merkt.',
  },
  cents: {
    label: 'Zieht Cent statt Prozent ab',
    line: 'Math.round(total - percent)',
    run: (total, percent) => Math.round(total - percent),
    messages: { range: 'Counterexample: [0,1]\nexpected -1 to be greater than or equal to 0', example: 'expected 4980 to be 4000' },
    text: 'Bei 0 Cent und 1 Prozent wird der Betrag negativ. Das verletzt den Bereich.',
  },
  swapped: {
    label: 'Rechnet den Rabatt statt den Rest',
    line: 'Math.round((total * percent) / 100)',
    run: (total, percent) => Math.round((total * percent) / 100),
    messages: { zero: 'Counterexample: [1]\nexpected +0 to be 1', example: 'expected 1000 to be 4000' },
    text: 'Der Bereich stimmt trotzdem. Eine Eigenschaft allein reicht selten.',
  },
  exact: {
    label: 'Rundet nicht',
    line: '(total * (100 - percent)) / 100',
    run: (total, percent) => (total * (100 - percent)) / 100,
    messages: { whole: 'Counterexample: [1,1]\nexpected 0.99 to be 1' },
    text: 'Das Beispiel geht zufällig glatt auf und merkt nichts. Die Eigenschaft findet 0,99 Cent.',
  },
  floor: {
    label: 'Rundet immer ab',
    line: 'Math.floor((total * (100 - percent)) / 100)',
    run: (total, percent) => Math.floor((total * (100 - percent)) / 100),
    messages: {},
    text: 'Keiner merkt es. Hier hilft ein Beispiel mit einem halben Cent: 50 Prozent auf 999 sind 500, nicht 499.',
  },
};

const BUG_OPTIONS = (Object.keys(BUGS) as BugId[]).map((value) => ({ value, label: BUGS[value].label }));

const TOTALS = [0, 1, 2, 999, 1298, 5000, 99_999];
const PERCENTS = [0, 1, 20, 33, 50, 100];
const forAll = (check: (total: number, percent: number) => boolean) => TOTALS.every((t) => PERCENTS.every((p) => check(t, p)));

const CHECKS: { id: PropId; name: string; run: (discount: Discount) => boolean }[] = [
  { id: 'range', name: 'stays between 0 and the total', run: (d) => forAll((t, p) => d(t, p) >= 0 && d(t, p) <= t) },
  { id: 'zero', name: 'changes nothing at 0 percent', run: (d) => TOTALS.every((t) => d(t, 0) === t) },
  { id: 'whole', name: 'returns whole cents', run: (d) => forAll((t, p) => Number.isInteger(d(t, p))) },
  { id: 'example', name: 'takes 20 percent off 5000', run: (d) => d(5000, 20) === 4000 },
];

const CHECKS_CODE = `// stays between 0 and the total
expect(result).toBeGreaterThanOrEqual(0);
expect(result).toBeLessThanOrEqual(total);

// changes nothing at 0 percent
expect(applyDiscount(total, 0)).toBe(total);

// returns whole cents
expect(result).toBe(Math.round(result));

// takes 20 percent off 5000 (Beispiel)
expect(applyDiscount(5000, 20)).toBe(4000);`;

export function EigenschaftenDemo() {
  const [id, setId] = useState<BugId>('none');
  const bug = BUGS[id];
  const tests: TestCase[] = CHECKS.map(({ id: check, name, run }) => {
    const ok = run(bug.run);
    return { name, status: ok ? 'pass' : 'fail', message: ok ? undefined : <span className="tmut-msg">{bug.messages[check]}</span> };
  });
  return (
    <MiniPlayground
      title="Wer findet den Fehler?"
      task="Drei Eigenschaften und ein Beispiel prüfen applyDiscount. Baue Fehler ein."
      onReset={() => setId('none')}
      controls={<Select label="Fehler im Code" value={id} options={BUG_OPTIONS} onChange={setId} />}
      result={bug.text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={CHECKS_CODE} label="Die vier Prüfungen" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tmut-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut und prüft auf dieser Seite feste Werte statt zufälliger. Gegenbeispiele und Meldungen sind aus Läufen mit fast-check, gekürzt.
            </p>
          ),
        },
      ]}
    >
      <p className="tmut-call">{bug.line}</p>
      <TestReport tests={tests} file="discount.test.ts" />
    </MiniPlayground>
  );
}
