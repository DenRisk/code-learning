'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-legacy-code.css';

// Zwei Demos zur Lektion „Alten Code absichern“. Alle Fassungen von refund laufen hier wirklich,
// die Meldungen haben die Form aus einem Lauf mit Vitest 5.1.2.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die Ergebnisse rechnen die gezeigten Funktionen aus.';

type Refund = (total: number, days: number, opened: boolean) => number;

const legacyRefund: Refund = (t, d, o) => {
  let r = t;
  if (d > 14) r = r / 2;
  if (d > 30) r = 0;
  if (o) r = r - 500;
  return r;
};

const LEGACY_CODE = `function refund(t: number, d: number, o?: boolean) {
  let r = t;
  if (d > 14) r = r / 2;
  if (d > 30) r = 0;
  if (o) r = r - 500;
  return r;
}`;

/** Vitest schreibt die normale Null als +0 */
const fmt = (n: number) => (Object.is(n, 0) ? '+0' : String(n));
const mismatch = (received: number, expected: number) => `expected ${fmt(received)} to be ${fmt(expected)}`;

/* ---------- 1. Erkunden und festhalten ---------- */

const TOTAL = 2000;
const MAX_TESTS = 3;

/** Umbau mit zwei Fehlern: >= statt >, und nach 30 Tagen fällt die Gebühr weg */
const brokenRefund: Refund = (total, days, opened) => {
  if (days > 30) return 0;
  const share = days >= 14 ? 0.5 : 1;
  return total * share - (opened ? 500 : 0);
};

const BROKEN_CODE = `function refund(total: number, days: number, opened = false) {
  if (days > 30) return 0; // Gebühr vergessen
  const share = days >= 14 ? 0.5 : 1; // vorher: > 14
  return total * share - (opened ? 500 : 0);
}`;

interface Pinned {
  days: number;
  opened: boolean;
}

const START: Pinned[] = [{ days: 20, opened: false }];

export function ErkundenDemo() {
  const [days, setDays] = useState(5);
  const [opened, setOpened] = useState(false);
  const [pinned, setPinned] = useState<Pinned[]>(START);
  const [rebuilt, setRebuilt] = useState(false);

  const value = legacyRefund(TOTAL, days, opened);
  const known = pinned.some((p) => p.days === days && p.opened === opened);

  const tests: TestCase[] = pinned.map((p) => {
    const expected = legacyRefund(TOTAL, p.days, p.opened);
    const received = (rebuilt ? brokenRefund : legacyRefund)(TOTAL, p.days, p.opened);
    const ok = Object.is(received, expected);
    return {
      name: `day ${p.days}${p.opened ? ', opened' : ''}: refunds ${expected}`,
      status: ok ? 'pass' : 'fail',
      message: ok ? undefined : mismatch(received, expected),
    };
  });

  const foundLimit = pinned.some((p) => p.days === 14);
  const foundFee = pinned.some((p) => p.days > 30 && p.opened);

  let result: ReactNode;
  if (!rebuilt) {
    result = <>Alles grün, denn die Werte stammen vom alten Code. Schalte jetzt den Umbau ein.</>;
  } else if (foundLimit && foundFee) {
    result = <>Beide Fehler gefunden: die Grenze bei 14 Tagen und die vergessene Gebühr.</>;
  } else if (foundLimit) {
    result = <>Ein Fehler gefunden: die Grenze. Was gilt für geöffnete Ware nach langer Zeit?</>;
  } else if (foundFee) {
    result = <>Ein Fehler gefunden: die Gebühr. Der andere sitzt genau an einer Grenze.</>;
  } else {
    result = <>Alles grün, trotz zweier Fehler. Deine Tests berühren sie nicht. Welche Werte fehlen?</>;
  }

  return (
    <MiniPlayground
      title="Was macht refund?"
      task="Halte Werte fest. Die letzten drei bleiben."
      onReset={() => {
        setDays(5);
        setOpened(false);
        setPinned(START);
        setRebuilt(false);
      }}
      controls={
        <>
          <Slider label="Tage seit der Lieferung" value={days} min={0} max={40} onChange={setDays} />
          <div className="tleg-row">
            <Toggle label="Geöffnet" checked={opened} onChange={setOpened} />
            <Toggle label="Umbau, 2 Fehler" checked={rebuilt} onChange={setRebuilt} />
          </div>
        </>
      }
      result={result}
      details={[
        { label: 'Alter Code', content: <MiniCode lang="text" code={LEGACY_CODE} label="Alte Fassung" /> },
        { label: 'Umbau', content: <MiniCode lang="text" code={BROKEN_CODE} label="Umbau mit zwei Fehlern" /> },
        { label: 'Hinweis', content: <p className="tleg-note">{MODEL}</p> },
      ]}
    >
      <div className="tleg-try">
        <p className="tleg-call">
          <code>
            refund({TOTAL}, {days}, {String(opened)})
          </code>
          <span>
            Alter Code: <strong>{value}</strong>
          </span>
        </p>
        <button
          type="button"
          className="tleg-pin"
          disabled={known}
          onClick={() => setPinned((list) => [...list, { days, opened }].slice(-MAX_TESTS))}
        >
          {known ? 'Festgehalten' : 'Festhalten'}
        </button>
      </div>
      <TestReport tests={tests} file="refund.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. Alt gegen neu ---------- */

type VersionId = 'clean' | 'round' | 'limit' | 'floor';

const share = (days: number) => (days > 30 ? 0 : days > 14 ? 0.5 : 1);
const fee = (opened: boolean) => (opened ? 500 : 0);

const VERSIONS: Record<VersionId, { label: string; run: Refund; code: string; found: ReactNode }> = {
  clean: {
    label: 'Nur aufgeräumt',
    run: (total, days, opened) => total * share(days) - fee(opened),
    code: `const share = days > 30 ? 0 : days > 14 ? 0.5 : 1;
return total * share - fee;`,
    found: null,
  },
  round: {
    label: 'Mit Math.round',
    run: (total, days, opened) => Math.round(total * share(days)) - fee(opened),
    code: `const share = days > 30 ? 0 : days > 14 ? 0.5 : 1;
return Math.round(total * share) - fee;`,
    found: <>Betroffen ist nur 1299, denn die Hälfte ist krumm. Das war nicht geplant, also zurücknehmen.</>,
  },
  limit: {
    label: 'Mit >= 14 statt > 14',
    run: (total, days, opened) => total * (days > 30 ? 0 : days >= 14 ? 0.5 : 1) - fee(opened),
    code: `const share = days > 30 ? 0 : days >= 14 ? 0.5 : 1;
return total * share - fee;`,
    found: <>Alle Abweichungen liegen auf Tag 14. Hier hat der Umbau einen Fehler eingebaut.</>,
  },
  floor: {
    label: 'Nie unter 0 €',
    run: (total, days, opened) => Math.max(0, total * share(days) - fee(opened)),
    code: `const share = days > 30 ? 0 : days > 14 ? 0.5 : 1;
return Math.max(0, total * share - fee);`,
    found: <>Anders sind nur Fälle, die vorher negativ waren. Gut als eigene Korrektur, nicht als Teil des Umbaus.</>,
  },
};

const VERSION_OPTIONS = (Object.keys(VERSIONS) as VersionId[]).map((value) => ({ value, label: VERSIONS[value].label }));

type AmountId = 'few' | 'many';
type Input = [total: number, days: number, opened: boolean];

const INPUTS: Record<AmountId, Input[]> = {
  few: [5, 20, 40].map((days) => [2000, days, false]),
  many: [300, 1299, 2000].flatMap((total) =>
    Array.from({ length: 41 }, (_, days) => days).flatMap((days) => [false, true].map((opened): Input => [total, days, opened])),
  ),
};

export function AltGegenNeuDemo() {
  const [id, setId] = useState<VersionId>('round');
  const [amount, setAmount] = useState<AmountId>('few');
  const version = VERSIONS[id];
  const inputs = INPUTS[amount];
  const different = inputs.filter((input) => !Object.is(version.run(...input), legacyRefund(...input)));
  const first = different[0];

  let result: ReactNode;
  if (first) result = version.found;
  else if (id === 'clean')
    result = amount === 'many' ? <>Keine Abweichung in 246 Fällen. So sieht ein gelungener Umbau aus.</> : <>Keine Abweichung. Drei Eingaben sagen aber noch wenig.</>;
  else result = <>Grün, obwohl sich diese Fassung anders verhält. Drei bequeme Eingaben treffen den Unterschied nicht.</>;

  return (
    <MiniPlayground
      title="Alt gegen neu"
      task="Wähle eine neue Fassung. Findet der Vergleich den Unterschied?"
      onReset={() => {
        setId('round');
        setAmount('few');
      }}
      controls={
        <>
          <Select label="Neue Fassung" value={id} options={VERSION_OPTIONS} onChange={setId} />
          <Segmented
            label="Eingaben"
            value={amount}
            options={[
              { value: 'few', label: 'Drei' },
              { value: 'many', label: '246' },
            ]}
            onChange={setAmount}
          />
        </>
      }
      result={result}
      details={[
        { label: 'Neue Fassung', content: <MiniCode lang="text" code={version.code} label="Kern der neuen Fassung" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tleg-note">
              Drei: 2000 Cent, ungeöffnet, nach 5, 20 und 40 Tagen. 246: drei Beträge (300, 1299, 2000), 0 bis 40 Tage, geöffnet und ungeöffnet. {MODEL}
            </p>
          ),
        },
      ]}
    >
      <TestReport
        tests={[
          {
            name: 'refunds the same as before',
            status: first ? 'fail' : 'pass',
            message: first && `${first.join(', ')}: ${mismatch(version.run(...first), legacyRefund(...first))}`,
          },
        ]}
        file="refund.test.ts"
      />
      <Facts
        items={[
          { label: 'Verglichen', value: inputs.length },
          { label: 'Davon anders', value: different.length, tone: different.length ? 'bad' : 'good' },
        ]}
      />
    </MiniPlayground>
  );
}
