'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-zeit-zufall.css';

// Drei Demos zur Lektion „Zeit und Zufall kontrollieren“. Grün und Rot werden hier ausgerechnet,
// die Meldungen stammen wörtlich (gekürzt) aus einem Lauf mit Vitest 5.1.2.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';
const Note = ({ children }: { children?: ReactNode }) => (
  <p className="tzz-note">
    {MODEL}
    {children}
  </p>
);

/* ---------- 1. Debounce vorspulen ---------- */

/** Kleine falsche Uhr: Die Zeit vergeht nur in advance() */
function createClock() {
  let now = 0;
  let nextId = 1;
  const timers = new Map<number, { at: number; run: () => void }>();
  return {
    now: () => now,
    setTimeout(run: () => void, ms: number) {
      timers.set(nextId, { at: now + ms, run });
      return nextId++;
    },
    clearTimeout(id: number | undefined) {
      if (id !== undefined) timers.delete(id);
    },
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const due = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].run();
      }
      now = end;
    },
  };
}

type Clock = ReturnType<typeof createClock>;

function debounce(clock: Clock, fn: (term: string) => void, ms: number, forgetClear: boolean) {
  let timer: number | undefined;
  return (term: string) => {
    if (!forgetClear) clock.clearTimeout(timer);
    timer = clock.setTimeout(() => fn(term), ms);
  };
}

const TYPED = ['m', 'mu', 'mug'];
const GAP = 100;
const LAST_KEY = GAP * (TYPED.length - 1);
const MAX_ADVANCE = 400;
const SCALE_END = LAST_KEY + MAX_ADVANCE;

function runSearchTest(advance: number, forgetClear: boolean) {
  const clock = createClock();
  const calls: { term: string; at: number }[] = [];
  const search = debounce(clock, (term) => calls.push({ term, at: clock.now() }), 300, forgetClear);
  TYPED.forEach((term, i) => {
    if (i > 0) clock.advance(GAP);
    search(term);
  });
  clock.advance(advance);
  return calls;
}

const DEBOUNCE_CODE = (advance: number) => `test('searches once after a pause', () => {
  vi.useFakeTimers();
  const searched: string[] = [];
  const search = debounce((term) => {
    searched.push(term);
  }, 300);

  search('m');
  vi.advanceTimersByTime(100);
  search('mu');
  vi.advanceTimersByTime(100);
  search('mug');
  vi.advanceTimersByTime(${advance});

  expect(searched).toEqual(['mug']);
});`;

const left = (ms: number) => ({ left: `${(ms / SCALE_END) * 100}%` });

export function DebounceDemo() {
  const [advance, setAdvance] = useState(0);
  const [forgetClear, setForgetClear] = useState(false);
  const calls = runSearchTest(advance, forgetClear);
  const terms = calls.map((c) => c.term);
  const ok = terms.length === 1 && terms[0] === 'mug';
  const now = LAST_KEY + advance;
  const list = terms.length ? `[ ${terms.map((t) => `'${t}'`).join(', ')} ]` : '[]';
  let text: ReactNode;
  if (forgetClear)
    text = calls.length ? (
      <>Der Fehler fällt auf: Die alten Timer laufen weiter, und die Suche startet auch für halbe Wörter.</>
    ) : (
      <>Noch ist kein Timer abgelaufen. Spule weiter.</>
    );
  else if (ok) text = <>300 ms Ruhe sind um. Die Suche läuft genau einmal, mit dem letzten Wort.</>;
  else text = <>Seit dem letzten Buchstaben sind erst {advance} ms vergangen. Die Suche wartet noch.</>;
  return (
    <MiniPlayground
      title="Vorspulen statt warten"
      task="Spule nach dem letzten Buchstaben vor, bis der Test grün ist. Bau dann den Fehler ein."
      onReset={() => {
        setAdvance(0);
        setForgetClear(false);
      }}
      controls={
        <>
          <Slider label="advanceTimersByTime" value={advance} min={0} max={MAX_ADVANCE} step={50} unit=" ms" onChange={setAdvance} />
          <Toggle label="Fehler: clearTimeout fehlt" checked={forgetClear} onChange={setForgetClear} />
        </>
      }
      result={text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={DEBOUNCE_CODE(advance)} label="Der Test" /> },
        { label: 'Hinweis', content: <Note /> },
      ]}
    >
      <div
        className="tzz-line"
        role="img"
        aria-label={`Falsche Uhr bei ${now} ms. Getippt bei 0, 100 und 200 ms. Suche: ${calls.length ? calls.map((c) => `${c.term} bei ${c.at} ms`).join(', ') : 'noch keine'}.`}
      >
        <span className="tzz-row-label">Getippt</span>
        <div className="tzz-track">
          {TYPED.map((t, i) => (
            <span key={t} className="tzz-tag" style={left(i * GAP)}>
              {t}
            </span>
          ))}
          <span className="tzz-now" style={left(now)} />
        </div>
        <span className="tzz-row-label">Gesucht</span>
        <div className="tzz-track">
          {calls.map((c) => (
            <span key={c.term} className="tzz-tag" data-kind="call" style={left(c.at)}>
              {c.term}
            </span>
          ))}
          <span className="tzz-now" style={left(now)} />
        </div>
        <span className="tzz-row-label">Uhr</span>
        <div className="tzz-clock">{now} ms</div>
      </div>
      <TestReport
        tests={[{ name: 'searches once after a pause', status: ok ? 'pass' : 'fail', message: ok ? undefined : `expected ${list} to deeply equal [ 'mug' ]` }]}
        file="search.test.ts"
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Ein anderer Tag, ein anderer Rechner ---------- */

type Coupon = { code: string; validUntil: string };

const isValid = (coupon: Coupon, now: number) => now < Date.parse(coupon.validUntil);
const orderDate = (iso: string, timeZone: string) => new Date(iso).toLocaleDateString('de-DE', { timeZone });

const COUPON: Coupon = { code: 'FALL10', validUntil: '2026-12-01T00:00:00Z' };

type DayId = 'nov' | 'dec';
const DAYS: Record<DayId, { label: string; now: string }> = {
  nov: { label: '20. November', now: '2026-11-20T10:00:00Z' },
  dec: { label: '2. Dezember', now: '2026-12-02T10:00:00Z' },
};

type ZoneId = 'Europe/Berlin' | 'UTC' | 'America/New_York';
const ZONES: { value: ZoneId; label: string }[] = [
  { value: 'Europe/Berlin', label: 'Berlin' },
  { value: 'UTC', label: 'UTC (CI)' },
  { value: 'America/New_York', label: 'New York' },
];

const FIXED_CODE = `// vitest.config.ts
process.env.TZ = 'Europe/Berlin';

// coupon.test.ts
vi.useFakeTimers();
vi.setSystemTime('2026-11-20T10:00:00Z');`;

export function UmgebungDemo() {
  const [day, setDay] = useState<DayId>('nov');
  const [zone, setZone] = useState<ZoneId>('Europe/Berlin');
  const [fixed, setFixed] = useState(false);
  const valid = isValid(COUPON, Date.parse(DAYS[fixed ? 'nov' : day].now));
  const shown = orderDate('2027-01-31T23:30:00Z', fixed ? 'Europe/Berlin' : zone);
  const dateOk = shown === '1.2.2027';
  const tests: TestCase[] = [
    {
      name: 'accepts a coupon before it ends',
      status: valid ? 'pass' : 'fail',
      message: valid ? undefined : 'expected false to be true',
    },
    {
      name: 'shows the order date',
      status: dateOk ? 'pass' : 'fail',
      message: dateOk ? undefined : `expected '${shown}' to be '1.2.2027'`,
    },
  ];
  let text: ReactNode;
  if (fixed) text = <>Der Test bringt Datum und Zeitzone selbst mit. Tag und Rechner sind egal.</>;
  else if (valid && dateOk) text = <>Beide grün. Aber nur, weil Tag und Rechner gerade passen.</>;
  else if (!valid && !dateOk) text = <>Gutschein abgelaufen, Datum vom Vortag. Der Code ist derselbe.</>;
  else if (!valid) text = <>Der Gutschein ist inzwischen abgelaufen. Am Code hat sich nichts geändert.</>;
  else text = <>Derselbe Zeitpunkt, aber auf diesem Rechner ist noch der 31. Januar.</>;
  return (
    <MiniPlayground
      title="Anderer Tag, anderer Rechner"
      task="Wechsle Tag und Zeitzone. Lege dann beides im Test fest."
      onReset={() => {
        setDay('nov');
        setZone('Europe/Berlin');
        setFixed(false);
      }}
      controls={
        <>
          <Segmented
            label="Der Test läuft am"
            value={day}
            options={(Object.keys(DAYS) as DayId[]).map((value) => ({ value, label: DAYS[value].label }))}
            onChange={setDay}
          />
          <Segmented label="Zeitzone des Rechners" value={zone} options={ZONES} onChange={setZone} />
          <Toggle label="Datum und Zone festlegen" checked={fixed} onChange={setFixed} />
        </>
      }
      result={text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={FIXED_CODE} label="So legst du beides fest" /> },
        {
          label: 'Hinweis',
          content: <Note> Der Gutschein gilt bis 1. Dezember 2026, 0 Uhr UTC. Die Bestellung kam am 31. Januar 2027 um 23:30 Uhr UTC.</Note>,
        },
      ]}
    >
      <TestReport tests={tests} file="coupon.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 3. Manchmal rot ---------- */

const PERCENTS = [5, 10, 15, 20];
const RUNS = 24;

const spinWrong = (random: () => number): number | undefined => PERCENTS[Math.round(random() * PERCENTS.length)];
const spinRight = (random: () => number): number | undefined => PERCENTS[Math.floor(random() * PERCENTS.length)];

type Source = 'real' | 'fixed';

export function ZufallDemo() {
  const [source, setSource] = useState<Source>('real');
  const [repaired, setRepaired] = useState(false);
  /** Ergebnis je Lauf, leer = noch nicht gelaufen */
  const [runs, setRuns] = useState<(number | undefined)[]>([]);
  const start = () => {
    const spin = repaired ? spinRight : spinWrong;
    const random = source === 'real' ? Math.random : () => 0.9;
    setRuns(Array.from({ length: RUNS }, () => spin(random)));
  };
  const red = runs.filter((r) => r === undefined).length;
  let text: ReactNode;
  if (!runs.length) text = <>Noch nicht gelaufen. Der Code hat einen Fehler. Findet ihn der Test?</>;
  else if (repaired && source === 'fixed') text = <>Alle Läufe sind grün, und der kritische Wert 0.9 war jedes Mal dabei.</>;
  else if (repaired) text = <>Alle Läufe sind grün. Ob ein kritischer Wert dabei war, weißt du hier aber nicht.</>;
  else if (source === 'fixed') text = <>Jeder Lauf trifft den Fehler. So kannst du ihn in Ruhe suchen und beheben.</>;
  else if (red) text = <>{red} von {RUNS} Läufen {red === 1 ? 'ist' : 'sind'} rot, bei gleichem Code. Lass die Tests noch einmal laufen.</>;
  else text = <>Diesmal Glück gehabt: alles grün, und der Fehler ist trotzdem da.</>;
  const reset = () => setRuns([]);
  return (
    <MiniPlayground
      title="Der Test, der manchmal rot ist"
      task="Lass den Test mehrmals laufen, erst mit echtem Zufall, dann mit 0.9."
      onReset={() => {
        setSource('real');
        setRepaired(false);
        reset();
      }}
      controls={
        <>
          <Segmented
            label="Woher kommt der Zufall?"
            value={source}
            options={[
              { value: 'real', label: 'Math.random' },
              { value: 'fixed', label: 'immer 0.9' },
            ]}
            onChange={(v) => {
              setSource(v);
              reset();
            }}
          />
          <Toggle
            label="Fehler behoben (floor statt round)"
            checked={repaired}
            onChange={(on) => {
              setRepaired(on);
              reset();
            }}
          />
        </>
      }
      result={text}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              label="Die Funktion"
              code={`const PERCENTS = [5, 10, 15, 20];\n\nfunction spinDiscount(random = Math.random) {\n  const index = Math.${repaired ? 'floor' : 'round'}(random() * 4);\n  return PERCENTS[index];\n}`}
            />
          ),
        },
        { label: 'Hinweis', content: <Note /> },
      ]}
    >
      <button type="button" className="tzz-run" onClick={start}>
        {RUNS}-mal laufen lassen
      </button>
      <ul className="tzz-runs" aria-label={`Ergebnis der ${RUNS} Läufe`}>
        {Array.from({ length: RUNS }, (_, i) => {
          const state = !runs.length ? 'open' : runs[i] === undefined ? 'fail' : 'pass';
          return (
            <li key={i} data-status={state}>
              <span aria-hidden="true">{state === 'open' ? '·' : state === 'fail' ? '✗' : '✓'}</span>
              <span className="sr-only">{state === 'open' ? 'offen' : state === 'fail' ? 'rot' : 'grün'}</span>
            </li>
          );
        })}
      </ul>
      <TestReport
        label="Alle Läufe zusammen"
        tests={[
          {
            name: 'gives one of the four discounts',
            status: !runs.length ? 'open' : red ? 'fail' : 'pass',
            message: red ? 'expected [ 5, 10, 15, 20 ] to include undefined' : undefined,
          },
        ]}
      />
    </MiniPlayground>
  );
}
