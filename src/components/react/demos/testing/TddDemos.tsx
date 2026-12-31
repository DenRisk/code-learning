'use client';

import { useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-tdd.css';

// Zwei Demos zur Lektion „Testgetrieben entwickeln“. Jede Fassung von lineTotal läuft hier wirklich,
// die Meldungen haben denselben Wortlaut wie in einem Lauf mit Vitest 5.1.2.

const MODEL =
  'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

type LineTotal = (price: number, quantity: number) => number;

function applyDiscount(total: number, percent: number): number {
  if (percent < 0 || percent > 100) {
    throw new RangeError('percent must be between 0 and 100');
  }
  return Math.round((total * (100 - percent)) / 100);
}

const TESTS: { name: string; quantity: number; expected: number }[] = [
  { name: 'charges the full price up to 4 items', quantity: 4, expected: 4000 },
  { name: 'takes 10 percent off from 5 items', quantity: 5, expected: 4500 },
  { name: 'takes 20 percent off from 10 items', quantity: 10, expected: 8000 },
];

function runTests(lineTotal: LineTotal): TestCase[] {
  return TESTS.map(({ name, quantity, expected }) => {
    const actual = lineTotal(1000, quantity);
    return actual === expected
      ? { name, status: 'pass' }
      : { name, status: 'fail', message: `expected ${actual} to be ${expected}` };
  });
}

/** Eine Codezeile. new: in diesem Schritt geschrieben */
type Line = [text: string, isNew?: 'new'];

interface Version {
  label: string;
  lines: Line[];
  run: LineTotal;
  text: ReactNode;
}

function Code({ lines, label }: { lines: Line[]; label: string }) {
  return (
    <ol className="ttd-code" aria-label={label}>
      {lines.map(([text, isNew], i) => (
        <li key={i} data-new={!!isNew}>
          <span className="ttd-sign">
            {isNew && (
              <>
                <span aria-hidden="true">+</span>
                <span className="sr-only">neu: </span>
              </>
            )}
          </span>
          <code>{text}</code>
        </li>
      ))}
    </ol>
  );
}

const optionsOf = <T extends string>(versions: Record<T, Version>) =>
  (Object.keys(versions) as T[]).map((value) => ({ value, label: versions[value].label }));

const HINT = [{ label: 'Hinweis', content: <p className="ttd-note">{MODEL}</p> }];

/* ---------- 1. Runde 3: Welcher Code macht den Test grün? ---------- */

type RoundId = 'none' | 'below' | 'above' | 'replace' | 'exact';

const ROUND: Record<RoundId, Version> = {
  none: {
    label: 'Noch nichts geändert',
    lines: [['if (quantity >= 5)'], ['  return applyDiscount(total, 10);'], ['return total;']],
    run: (price, quantity) => {
      const total = price * quantity;
      if (quantity >= 5) return applyDiscount(total, 10);
      return total;
    },
    text: <>Der neue Test ist rot, die alten sind grün. So soll eine Runde beginnen.</>,
  },
  below: {
    label: 'Neue Regel darunter',
    lines: [
      ['if (quantity >= 5)'],
      ['  return applyDiscount(total, 10);'],
      ['if (quantity >= 10)', 'new'],
      ['  return applyDiscount(total, 20);', 'new'],
      ['return total;'],
    ],
    run: (price, quantity) => {
      const total = price * quantity;
      if (quantity >= 5) return applyDiscount(total, 10);
      if (quantity >= 10) return applyDiscount(total, 20);
      return total;
    },
    text: <>Immer noch rot: Bei 10 Stück greift schon die erste Regel. Die neue wird nie erreicht.</>,
  },
  above: {
    label: 'Neue Regel darüber',
    lines: [
      ['if (quantity >= 10)', 'new'],
      ['  return applyDiscount(total, 20);', 'new'],
      ['if (quantity >= 5)'],
      ['  return applyDiscount(total, 10);'],
      ['return total;'],
    ],
    run: (price, quantity) => {
      const total = price * quantity;
      if (quantity >= 10) return applyDiscount(total, 20);
      if (quantity >= 5) return applyDiscount(total, 10);
      return total;
    },
    text: <>Alle drei sind grün. Erst jetzt darfst du aufräumen.</>,
  },
  replace: {
    label: 'Aus 10 Prozent werden 20',
    lines: [['if (quantity >= 5)'], ['  return applyDiscount(total, 20);', 'new'], ['return total;']],
    run: (price, quantity) => {
      const total = price * quantity;
      if (quantity >= 5) return applyDiscount(total, 20);
      return total;
    },
    text: <>Der neue Test ist grün, aber der Test aus Runde 2 ist rot. Fertig bist du erst, wenn alle grün sind.</>,
  },
  exact: {
    label: 'Nur bei genau 10 Stück',
    lines: [
      ['if (quantity === 10)', 'new'],
      ['  return applyDiscount(total, 20);', 'new'],
      ['if (quantity >= 5)'],
      ['  return applyDiscount(total, 10);'],
      ['return total;'],
    ],
    run: (price, quantity) => {
      const total = price * quantity;
      if (quantity === 10) return applyDiscount(total, 20);
      if (quantity >= 5) return applyDiscount(total, 10);
      return total;
    },
    text: <>Alles grün, trotzdem falsch: Bei 12 Stück gibt es nur 10 Prozent. „12 Stück“ gehört auf die Testliste.</>,
  },
};

const ROUND_OPTIONS = optionsOf(ROUND);

export function GruenDemo() {
  const [id, setId] = useState<RoundId>('none');
  const version = ROUND[id];
  return (
    <MiniPlayground
      title="Runde 3: rot oder grün?"
      task="Rate vorher: Welche Tests werden grün?"
      onReset={() => setId('none')}
      controls={<Select label="Änderung am Code" value={id} options={ROUND_OPTIONS} onChange={setId} />}
      result={version.text}
      details={HINT}
    >
      <Code lines={version.lines} label="Code in lineTotal" />
      <TestReport tests={runTests(version.run)} file="line-total.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Aufräumen oder ändern? ---------- */

type CleanId = 'before' | 'extract' | 'typo' | 'extra';

/** Nach dem Umbau rechnet lineTotal immer so, nur discountPercent unterscheidet sich */
const withPercent =
  (discountPercent: (quantity: number) => number): LineTotal =>
  (price, quantity) =>
    applyDiscount(price * quantity, discountPercent(quantity));

const CLEAN: Record<CleanId, Version> = {
  before: {
    label: 'Noch nichts geändert',
    lines: ROUND.above.lines.map(([text]): Line => [text]),
    run: ROUND.above.run,
    text: <>Alles grün. Das ist der richtige Zeitpunkt zum Aufräumen.</>,
  },
  extract: {
    label: 'Prozentsatz herauslösen',
    lines: [
      ['function discountPercent(quantity) {', 'new'],
      ['  if (quantity >= 10) return 20;', 'new'],
      ['  if (quantity >= 5) return 10;', 'new'],
      ['  return 0;', 'new'],
      ['}', 'new'],
    ],
    run: withPercent((quantity) => {
      if (quantity >= 10) return 20;
      if (quantity >= 5) return 10;
      return 0;
    }),
    text: <>Ein echtes Refactoring: anderer Aufbau, gleiche Ergebnisse.</>,
  },
  typo: {
    label: 'Herauslösen, dabei vertippt',
    lines: [
      ['function discountPercent(quantity) {', 'new'],
      ['  if (quantity > 10) return 20;', 'new'],
      ['  if (quantity > 5) return 10;', 'new'],
      ['  return 0;', 'new'],
      ['}', 'new'],
    ],
    run: withPercent((quantity) => {
      if (quantity > 10) return 20;
      if (quantity > 5) return 10;
      return 0;
    }),
    text: (
      <>
        Jemand hat <code>&gt;=</code> durch <code>&gt;</code> ersetzt. Die Tests melden es sofort.
      </>
    ),
  },
  extra: {
    label: 'Herauslösen und neue Stufe',
    lines: [
      ['function discountPercent(quantity) {', 'new'],
      ['  if (quantity >= 20) return 30;', 'new'],
      ['  if (quantity >= 10) return 20;', 'new'],
      ['  if (quantity >= 5) return 10;', 'new'],
      ['  return 0;', 'new'],
      ['}', 'new'],
    ],
    run: withPercent((quantity) => {
      if (quantity >= 20) return 30;
      if (quantity >= 10) return 20;
      if (quantity >= 5) return 10;
      return 0;
    }),
    text: (
      <>
        Grün, aber kein Refactoring: Der Preis hat sich geändert, und kein Test hat es verlangt. Die Stufe gehört auf
        die Liste.
      </>
    ),
  },
};

const CLEAN_OPTIONS = optionsOf(CLEAN);

export function AufraeumenDemo() {
  const [id, setId] = useState<CleanId>('before');
  const version = CLEAN[id];
  const price20 = version.run(1000, 20);
  return (
    <MiniPlayground
      title="Aufgeräumt oder geändert?"
      task="Achte auch auf den Preis für 20 Stück."
      onReset={() => setId('before')}
      controls={<Select label="Umbau" value={id} options={CLEAN_OPTIONS} onChange={setId} />}
      result={version.text}
      details={HINT}
    >
      <Code lines={version.lines} label={id === 'before' ? 'Code in lineTotal' : 'Code in discountPercent'} />
      <TestReport tests={runTests(version.run)} file="line-total.test.ts" />
      <p className="ttd-price">
        20 Stück zu 10 €: <strong>{price20} Cent</strong>
        {price20 !== CLEAN.before.run(1000, 20) && <>, vorher {CLEAN.before.run(1000, 20)}</>}
      </p>
    </MiniPlayground>
  );
}
