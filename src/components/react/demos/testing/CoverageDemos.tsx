'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-coverage.css';

// Zwei Demos zur Lektion „Coverage richtig lesen“. Die Zähler stehen von Hand im Code, so wie Istanbul sie
// einbaut. Alle 16 Kombinationen der ersten Demo sind mit Vitest 5.1.2 (Coverage v8) abgeglichen.

/** Wie im Bericht: zwei Nachkommastellen, abgeschnitten statt gerundet */
const percent = (hit: number, all: number) => String(Math.floor((hit * 10000) / all) / 100);

/* ---------- 1. Welche Tests füllen den Bericht? ---------- */

interface Counters {
  /** Anweisungen in den Zeilen 2, 6, 7 und 9 */
  statements: number[];
  functions: number[];
  /** 0 | 499 | percent < 0 | percent > 100 | if ja | if nein */
  branches: number[];
}

const STATEMENT_LINES = [2, 6, 7, 9];
const BRANCH_LINES = [2, 2, 6, 6, 6, 6];

function instrument() {
  const c: Counters = { statements: [0, 0, 0, 0], functions: [0, 0], branches: [0, 0, 0, 0, 0, 0] };
  const branch = <T,>(index: number, value: T): T => {
    c.branches[index]++;
    return value;
  };
  function shippingCost(total: number): number {
    c.functions[0]++;
    c.statements[0]++;
    return total >= 5000 ? branch(0, 0) : branch(1, 499);
  }
  function applyDiscount(total: number, pct: number): number {
    c.functions[1]++;
    c.statements[1]++;
    if (branch(2, pct < 0) || branch(3, pct > 100)) {
      c.branches[4]++;
      c.statements[2]++;
      throw new RangeError('percent must be between 0 and 100');
    }
    c.branches[5]++;
    c.statements[3]++;
    return Math.round((total * (100 - pct)) / 100);
  }
  return { c, shippingCost, applyDiscount };
}

type TestId = 'small' | 'large' | 'discount' | 'invalid';
type Active = Record<TestId, boolean>;

const TEST_LABELS: Record<TestId, string> = {
  small: 'Versand 20 €',
  large: 'Versand 80 €',
  discount: 'Rabatt 20 %',
  invalid: 'Rabatt 120 %',
};

const START: Active = { small: true, large: false, discount: true, invalid: false };

function runTests(active: Active): Counters {
  const { c, shippingCost, applyDiscount } = instrument();
  if (active.small) shippingCost(2000);
  if (active.large) shippingCost(8000);
  if (active.discount) applyDiscount(5000, 20);
  if (active.invalid) {
    try {
      applyDiscount(5000, 120);
    } catch {
      // Dieser Test erwartet den Fehler
    }
  }
  return c;
}

/** Spalte „Uncovered Line #s“: erst fehlende Zeilen, bei 100 % Zeilen die mit offenem Zweig */
function uncovered(c: Counters): string {
  const missing = STATEMENT_LINES.map((line, i) => ({ line, open: c.statements[i] === 0 }));
  if (missing.every((m) => !m.open)) {
    return [...new Set(BRANCH_LINES.filter((_, i) => c.branches[i] === 0))].join(',');
  }
  const groups: number[][] = [];
  let fresh = true;
  for (const { line, open } of missing) {
    if (!open) fresh = true;
    else if (fresh) {
      groups.push([line]);
      fresh = false;
    } else groups[groups.length - 1][1] = line;
  }
  return groups.map((g) => g.join('-')).join(',');
}

type LineState = 'none' | 'hit' | 'part' | 'miss';
const MARK: Record<LineState, string> = { none: '', hit: '✓', part: '!', miss: '✗' };
const WORD: Record<LineState, string> = { none: '', hit: 'gelaufen', part: 'gelaufen, ein Zweig fehlt', miss: 'nicht gelaufen' };

function lineState(c: Counters, line: number): LineState {
  const index = STATEMENT_LINES.indexOf(line);
  if (index < 0) return 'none';
  if (c.statements[index] === 0) return 'miss';
  return BRANCH_LINES.some((l, i) => l === line && c.branches[i] === 0) ? 'part' : 'hit';
}

function explain(c: Counters): ReactNode {
  const lines = STATEMENT_LINES.filter((_, i) => c.statements[i] === 0);
  if (lines.length === STATEMENT_LINES.length) return <>Kein Test ist an, also ist nichts gelaufen.</>;
  if (lines.length > 0) {
    return (
      <>
        {lines.length === 1 ? `Zeile ${lines[0]} ist` : `Die Zeilen ${lines.slice(0, -1).join(', ')} und ${lines.at(-1)} sind`} nie gelaufen. Welcher
        Test fehlt dafür?
      </>
    );
  }
  if (c.branches.some((n) => n === 0)) {
    return (
      <>
        Alle Zeilen liefen, aber Zeile 2 ergab nie <code>{c.branches[0] === 0 ? '0' : '499'}</code>. Das zeigen nur die Zweige.
      </>
    );
  }
  return <>Überall 100 %: Alles ist gelaufen. Ob die Ergebnisse stimmen, steht hier nicht.</>;
}

const FULL_CODE = `export function shippingCost(total: number): number {
  return total >= 5000 ? 0 : 499;
}

export function applyDiscount(total: number, percent: number): number {
  if (percent < 0 || percent > 100) {
    throw new RangeError('percent must be between 0 and 100');
  }
  return Math.round((total * (100 - percent)) / 100);
}

// Die vier Tests
expect(shippingCost(2000)).toBe(499);
expect(shippingCost(8000)).toBe(0);
expect(applyDiscount(5000, 20)).toBe(4000);
expect(() => applyDiscount(5000, 120)).toThrow(RangeError);`;

export function BerichtDemo() {
  const [active, setActive] = useState<Active>(START);
  const c = runTests(active);
  const hits = (list: number[]) => list.filter((n) => n > 0).length;
  // In jeder Zeile steht hier höchstens eine Anweisung, beide Zahlen sind deshalb gleich
  const columns = [
    { name: 'Anweisungen', list: c.statements },
    { name: 'Zweige', list: c.branches },
    { name: 'Funktionen', list: c.functions },
    { name: 'Zeilen', list: c.statements },
  ];
  const value = (index: number, text: string) => (
    <span className="tcov-branch" data-open={c.statements[0] > 0 && c.branches[index] === 0}>
      {text}
    </span>
  );
  const code: [number, ReactNode][] = [
    [1, 'function shippingCost(total) {'],
    [2, <>{'  return total >= 5000 ? '}{value(0, '0')}{' : '}{value(1, '499')};</>],
    [3, '}'],
    [4, ''],
    [5, 'function applyDiscount(total, percent) {'],
    [6, '  if (percent < 0 || percent > 100) {'],
    [7, "    throw new RangeError('…');"],
    [8, '  }'],
    [9, '  return Math.round(…);'],
    [10, '}'],
  ];
  return (
    <MiniPlayground
      title="Vier Tests, ein Bericht"
      task="Schalte Tests dazu, bis überall 100 steht."
      onReset={() => setActive(START)}
      controls={
        <div className="tcov-toggles">
          {(Object.keys(TEST_LABELS) as TestId[]).map((id) => (
            <Toggle key={id} label={TEST_LABELS[id]} checked={active[id]} onChange={(on) => setActive({ ...active, [id]: on })} />
          ))}
        </div>
      }
      result={explain(c)}
      details={[
        { label: 'Ganzer Code', content: <MiniCode lang="text" code={FULL_CODE} label="shop.ts und die Tests" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tcov-note">
              Vereinfachtes Modell: Der Bericht ist nachgebaut, der Code im Bild gekürzt. Die Funktionen laufen wirklich, und die Zahlen stimmen mit Vitest
              überein.
            </p>
          ),
        },
      ]}
    >
      <ol className="tcov-code">
        {code.map(([line, text]) => {
          const state = lineState(c, line);
          return (
            <li key={line} data-state={state}>
              <span className="tcov-num">{line}</span>
              <span className="tcov-mark" aria-hidden="true">
                {MARK[state]}
              </span>
              <code>{text}</code>
              {state !== 'none' && <span className="sr-only"> ({WORD[state]})</span>}
            </li>
          );
        })}
      </ol>
      <p className="tcov-legend">✓ gelaufen, ! ein Zweig fehlt, ✗ nie gelaufen</p>
      <dl className="tcov-report">
        {columns.map(({ name, list }) => (
          <div key={name} data-full={hits(list) === list.length}>
            <dt>{name}</dt>
            <dd>
              <strong>{percent(hits(list), list.length)} %</strong>
              <span>
                {hits(list)} von {list.length}
              </span>
            </dd>
          </div>
        ))}
        <div className="tcov-lines">
          <dt lang="en">Uncovered Line #s</dt>
          <dd>{uncovered(c) || 'leer'}</dd>
        </div>
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 2. 100 Prozent, trotzdem falsch ---------- */

type CodeId = 'right' | 'limit' | 'amount';
type SuiteId = 'none' | 'middle' | 'limit';

const CODES: Record<CodeId, { label: string; line: string; run: (total: number, hit: (branch: 0 | 1) => void) => number }> = {
  right: {
    label: 'Richtig',
    line: 'return total >= 5000 ? 0 : 499;',
    run: (total, hit) => (total >= 5000 ? (hit(0), 0) : (hit(1), 499)),
  },
  limit: {
    label: 'Falsch bei genau 50 €',
    line: 'return total > 5000 ? 0 : 499;',
    run: (total, hit) => (total > 5000 ? (hit(0), 0) : (hit(1), 499)),
  },
  amount: {
    label: 'Falscher Betrag',
    line: 'return total >= 5000 ? 0 : 49;',
    run: (total, hit) => (total >= 5000 ? (hit(0), 0) : (hit(1), 49)),
  },
};

const CODE_OPTIONS = (Object.keys(CODES) as CodeId[]).map((value) => ({ value, label: CODES[value].label }));

const SUITE_OPTIONS: { value: SuiteId; label: string }[] = [
  { value: 'none', label: 'Ohne expect' },
  { value: 'middle', label: '20 €, 80 €' },
  { value: 'limit', label: 'Dazu 50 €' },
];

const show = (n: number) => (Object.is(n, 0) ? '+0' : String(n));

const CASES = {
  small: { name: 'charges shipping for 20 euros', total: 2000, expected: 499 },
  large: { name: 'is free for 80 euros', total: 8000, expected: 0 },
  limit: { name: 'is free at exactly 50 euros', total: 5000, expected: 0 },
};

function runSuite(codeId: CodeId, suite: SuiteId) {
  const branches = [0, 0];
  const cost = (total: number) => CODES[codeId].run(total, (i) => branches[i]++);
  let tests: TestCase[];
  if (suite === 'none') {
    cost(2000);
    cost(8000);
    tests = [{ name: 'calculates shipping', status: 'pass' }];
  } else {
    const cases = suite === 'middle' ? [CASES.small, CASES.large] : [CASES.small, CASES.large, CASES.limit];
    tests = cases.map(({ name, total, expected }) => {
      const received = cost(total);
      const ok = Object.is(received, expected);
      return { name, status: ok ? 'pass' : 'fail', message: ok ? undefined : `expected ${show(received)} to be ${show(expected)}` };
    });
  }
  return { tests, branches: branches.filter((n) => n > 0).length };
}

function verdict(code: CodeId, suite: SuiteId, red: boolean): ReactNode {
  if (code === 'right') return <>Der Code stimmt. Bau einen Fehler ein und achte auf die Coverage.</>;
  if (red) return <>Fehler gefunden. Die Coverage blieb gleich, nur die Tests sind besser.</>;
  if (suite === 'none') return <>Falscher Code, alles grün: Der Test ruft ihn nur auf und vergleicht nichts.</>;
  return <>Falscher Code, alles grün: Den Wert 5000 probiert kein Test aus.</>;
}

const SUITE_CODE = `// Ohne expect
test('calculates shipping', () => {
  shippingCost(2000);
  shippingCost(8000);
});

// 20 €, 80 €
expect(shippingCost(2000)).toBe(499);
expect(shippingCost(8000)).toBe(0);

// Dazu 50 €
expect(shippingCost(5000)).toBe(0);`;

export function HundertDemo() {
  const [code, setCode] = useState<CodeId>('limit');
  const [suite, setSuite] = useState<SuiteId>('none');
  const { tests, branches } = runSuite(code, suite);
  const red = tests.some((t) => t.status === 'fail');
  return (
    <MiniPlayground
      title="100 % und trotzdem falsch"
      task="Welche Tests finden den Fehler?"
      onReset={() => {
        setCode('limit');
        setSuite('none');
      }}
      controls={
        <>
          <Select label="Code" value={code} options={CODE_OPTIONS} onChange={setCode} />
          <Segmented label="Tests" value={suite} options={SUITE_OPTIONS} onChange={setSuite} />
        </>
      }
      result={verdict(code, suite, red)}
      details={[
        { label: 'Tests im Code', content: <MiniCode lang="text" code={SUITE_CODE} label="shop.test.ts" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tcov-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Sind Tests rot, zeigt Vitest den Bericht erst mit der Einstellung{' '}
              <code>reportOnFailure</code>.
            </p>
          ),
        },
      ]}
    >
      <div className="tcov-line">
        <code>{CODES[code].line}</code>
        <p>
          Coverage: Zeilen <strong>100 %</strong>, Zweige <strong>{percent(branches, 2)} %</strong>
        </p>
      </div>
      <TestReport tests={tests} file="shop.test.ts" />
    </MiniPlayground>
  );
}
