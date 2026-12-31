'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-browser-mode.css';

// Zwei Demos zur Lektion „Tests im echten Browser“. Ergebnisse und Meldungen stammen aus Läufen mit
// Vitest 5.1.2, einmal mit jsdom und einmal im Browser Mode mit Chromium.

/** Text im Formular, wie in mountCoupon */
const statusText = (percent: number) => (percent ? `${percent}% off` : 'Unknown coupon');
const check = (code: string) => (code === 'SAVE10' ? 10 : 0);

/* ---------- 1. Derselbe Test, zwei Umgebungen ---------- */

type CaseId = 'ok' | 'logic' | 'layout' | 'focus';

const CASES: Record<CaseId, { label: string; test: string; code: string; text: ReactNode }> = {
  ok: {
    label: 'Rabatt erscheint',
    test: 'shows the discount',
    code: "expect(status).toHaveTextContent('10% off')",
    text: <>Beide grün. Für Text und Klicks reicht der Nachbau.</>,
  },
  logic: {
    label: 'Fehler im Code: falscher Text',
    test: 'shows the discount',
    code: "expect(status).toHaveTextContent('10% off')",
    text: <>Beide finden den Fehler. Er steckt in der Logik, nicht im Aussehen.</>,
  },
  layout: {
    label: 'Fehler im CSS: Zeile zu breit',
    test: 'fits on a small phone',
    code: 'expect(row.scrollWidth)\n  .toBeLessThanOrEqual(row.clientWidth)',
    text: (
      <>
        jsdom ist <strong>zu Unrecht grün</strong>: Es vergleicht 0 mit 0. Der Knopf ragt aber aus dem Bild.
      </>
    ),
  },
  focus: {
    label: 'Leeres Feld bekommt den Fokus',
    test: 'moves focus to the empty field',
    code: 'expect(field).toHaveFocus()',
    text: (
      <>
        jsdom ist <strong>zu Unrecht rot</strong>. Tippe auf Apply: Dein Browser springt ins leere Feld.
      </>
    ),
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((value) => ({ value, label: CASES[value].label }));

function CouponForm({ code, status, onApply }: { code: string; status: string; onApply?: (code: string) => void }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply?.(String(new FormData(event.currentTarget).get('code')));
  };
  return (
    <form className="tbro-form" onSubmit={submit} lang="en">
      <label className="tbro-label">
        Coupon code
        <input name="code" required defaultValue={code} autoComplete="off" />
      </label>
      <button type="submit" className="tbro-btn">
        Apply
      </button>
      <p className="tbro-status" role="status">
        {status}
      </p>
    </form>
  );
}

/** Das Formular im Zustand nach dem Test. Weiter bedienen geht auch. */
function LiveForm({ broken, empty }: { broken: boolean; empty: boolean }) {
  // Der eingebaute Fehler: Ein gültiger Code gilt als unbekannt
  const answer = (code: string) => statusText(broken ? 0 : check(code));
  const [status, setStatus] = useState(empty ? '' : answer('SAVE10'));
  return <CouponForm code={empty ? '' : 'SAVE10'} status={status} onApply={(code) => setStatus(answer(code))} />;
}

export function UmgebungenDemo() {
  const [id, setId] = useState<CaseId>('ok');
  const [round, setRound] = useState(0);
  const [row, setRow] = useState<{ scroll: number; client: number } | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const current = CASES[id];

  useLayoutEffect(() => {
    const el = rowRef.current;
    setRow(el ? { scroll: el.scrollWidth, client: el.clientWidth } : null);
  }, [id]);

  const received = statusText(id === 'logic' ? 0 : check('SAVE10'));
  const textCase = (name: string): TestCase =>
    received === '10% off' ? { name, status: 'pass' } : { name, status: 'fail', message: `Received: ${received}` };

  let tests: TestCase[];
  if (id === 'layout') {
    const fits = row ? row.scroll <= row.client : null;
    tests = [
      // In jsdom sind beide Breiten 0 (nachgemessen), 0 <= 0 ist immer wahr
      { name: 'jsdom', status: 'pass' },
      fits === null
        ? { name: 'Browser Mode', status: 'open' }
        : {
            name: 'Browser Mode',
            status: fits ? 'pass' : 'fail',
            message: fits ? undefined : `expected ${row?.scroll} to be less than or equal to ${row?.client}`,
          },
    ];
  } else if (id === 'focus') {
    tests = [
      {
        name: 'jsdom',
        status: 'fail',
        message: 'Received element with focus: <button>',
      },
      { name: 'Browser Mode', status: 'pass' },
    ];
  } else {
    tests = [textCase('jsdom'), textCase('Browser Mode')];
  }

  return (
    <MiniPlayground
      title="jsdom oder echter Browser?"
      task="Rate zuerst: Sind sich beide einig?"
      onReset={() => {
        setId('ok');
        setRound(round + 1);
      }}
      controls={<Select label="Was der Test prüft" value={id} options={CASE_OPTIONS} onChange={setId} />}
      result={current.text}
      details={[
        { label: 'Prüfung', content: <MiniCode lang="text" code={current.code} label="Die Prüfung im Test" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tbro-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Meldungen aus echten Läufen, gekürzt. Die Breiten misst dein Browser gerade selbst.
            </p>
          ),
        },
      ]}
    >
      {id === 'layout' ? (
        <div className="tbro-phone" lang="en">
          <div ref={rowRef} className="tbro-row" role="group" aria-label="Cart item">
            <span>Hand-made mug, blue</span>
            <button type="button" className="tbro-btn">
              Remove
            </button>
          </div>
        </div>
      ) : (
        <LiveForm key={`${id}-${round}`} broken={id === 'logic'} empty={id === 'focus'} />
      )}
      <TestReport tests={tests} file={current.test} label="Ergebnis je Umgebung" />
    </MiniPlayground>
  );
}

/* ---------- 2. expect.element wartet ---------- */

type Mode = 'once' | 'retry';
type Delay = '0' | '300' | '1200';
type Phase = 'idle' | 'fill' | 'click' | 'check' | 'pass' | 'fail';

const DELAYS: { value: Delay; label: string }[] = [
  { value: '0', label: 'sofort' },
  { value: '300', label: '0,3 s' },
  { value: '1200', label: '1,2 s' },
];

const STEP_PAUSE = 450; // verlangsamt, damit man die Schritte sieht
const ROUND_TRIP = 40; // so lange dauert ein Klick ungefähr, bis der Test weiterläuft
const INTERVAL = 50; // Abstand der Versuche, Standard von expect.poll

const waitCode = (mode: Mode) => `await field.fill('SAVE10');
await button.click();
${mode === 'retry' ? 'await expect.element(status)' : 'expect(status)'}
  .toHaveTextContent('10% off');`;

export function WartenDemo() {
  const [mode, setMode] = useState<Mode>('once');
  const [delay, setDelay] = useState<Delay>('300');
  const [phase, setPhase] = useState<Phase>('idle');
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState('');
  const timers = useRef<number[]>([]);
  const answered = useRef(false);

  const stop = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => stop, []);

  const clear = () => {
    stop();
    answered.current = false;
    setPhase('idle');
    setTries(0);
    setStatus('');
  };

  const after = (ms: number, run: () => void) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const start = () => {
    clear();
    setPhase('fill');
    const attempt = (n: number) => {
      setPhase('check');
      setTries(n);
      if (answered.current) setPhase('pass');
      else if (mode === 'once') {
        setPhase('fail');
        stop(); // Der Test ist vorbei, die Antwort kommt zu spät
      } else after(INTERVAL, () => attempt(n + 1));
    };
    after(STEP_PAUSE, () => {
      setPhase('click');
      after(Number(delay), () => {
        answered.current = true;
        setStatus(statusText(check('SAVE10')));
      });
      after(ROUND_TRIP, () => attempt(1));
    });
  };

  const running = phase === 'fill' || phase === 'click' || phase === 'check';
  const test: TestCase = {
    name: 'shows the discount',
    status: phase === 'pass' ? 'pass' : phase === 'fail' ? 'fail' : 'open',
    message: phase === 'fail' ? 'Expected element to have text content: 10% off' : undefined,
  };

  let result: ReactNode = 'Noch nicht gelaufen.';
  if (running) result = 'Der Test läuft …';
  else if (phase === 'fail') result = <>Rot: Der Absatz war noch leer, und die Prüfung wartet nicht.</>;
  else if (phase === 'pass')
    result =
      mode === 'once' ? (
        <>Grün, aber nur, weil die Antwort schnell genug war.</>
      ) : tries === 1 ? (
        <>Grün beim ersten Versuch. Der Text war schon da.</>
      ) : (
        <>Grün nach {tries} Versuchen, sobald der Text da war.</>
      );

  return (
    <MiniPlayground
      title="Einmal prüfen oder warten?"
      task="Starte den Test mit beiden Prüfungen."
      onReset={() => {
        clear();
        setMode('once');
        setDelay('300');
      }}
      controls={
        <>
          <Segmented
            label="Prüfung"
            value={mode}
            options={[
              { value: 'once', label: 'expect' },
              { value: 'retry', label: 'expect.element' },
            ]}
            onChange={(v) => {
              clear();
              setMode(v);
            }}
          />
          <Segmented
            label="check antwortet"
            value={delay}
            options={DELAYS}
            onChange={(v) => {
              clear();
              setDelay(v);
            }}
          />
          <button type="button" className="tbro-start" onClick={start}>
            Test starten
          </button>
        </>
      }
      result={result}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={waitCode(mode)} label="Der Test" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tbro-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut und läuft langsamer als in Wirklichkeit. Meldung aus einem echten Lauf, gekürzt.
            </p>
          ),
        },
      ]}
    >
      <div className="tbro-screen" lang="en">
        <span className="tbro-field">{phase === 'idle' ? 'Coupon code' : 'SAVE10'}</span>
        <span className="tbro-fake" data-on={phase === 'click' || phase === 'check'}>
          Apply
        </span>
        <span className="tbro-out">{status || '(leer)'}</span>
      </div>
      <TestReport tests={[test]} file="coupon.browser.test.ts" />
    </MiniPlayground>
  );
}
