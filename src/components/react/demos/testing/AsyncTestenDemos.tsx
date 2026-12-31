'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-async-testen.css';

// Drei Demos zur Lektion „Asynchronen Code testen“. Grün und Rot werden ausgerechnet, die Meldungen
// stammen wörtlich (gekürzt) aus einem Lauf mit Vitest 5.1.2.

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

const hint = (extra?: string) => [
  {
    label: 'Hinweis',
    content: (
      <p className="tas-note">
        {MODEL} {extra}
      </p>
    ),
  },
];

/* ---------- 1. Mit und ohne await ---------- */

type Style = 'then' | 'await';

export function ImmerGruenDemo() {
  const [style, setStyle] = useState<Style>('then');
  const [broken, setBroken] = useState(false);

  const percent = broken ? 20 : 10;
  const checkOk = Object.is(percent, 10);
  const waits = style === 'await';
  // Ohne await ist der Test schon fertig, wenn die Prüfung läuft. Ihr Ergebnis zählt dann nicht mehr.
  const green = !waits || checkOk;

  let text: ReactNode;
  if (waits) {
    text = checkOk ? (
      <>Der Test endet erst nach der Prüfung. Das Grün ist verdient.</>
    ) : (
      <>
        Der Test wartet auf den Wert, also zählt die Prüfung. <strong>Der Fehler fällt auf.</strong>
      </>
    );
  } else {
    text = checkOk ? (
      <>Grün, aber ohne Aussage: Der Test war fertig, bevor geprüft wurde. Schalte den Fehler ein.</>
    ) : (
      <>
        Die Prüfung scheitert, aber der Test ist längst zu Ende. <strong>Er bleibt grün, obwohl der Code kaputt ist.</strong>
      </>
    );
  }

  return (
    <MiniPlayground
      title="Wartet der Test?"
      task="Welche Schreibweise merkt den Fehler?"
      onReset={() => {
        setStyle('then');
        setBroken(false);
      }}
      controls={
        <>
          <Segmented
            label="Schreibweise"
            value={style}
            options={[
              { value: 'then', label: 'then ohne return' },
              { value: 'await', label: 'mit await' },
            ]}
            onChange={setStyle}
          />
          <Toggle label="Fehler im Code: 20 statt 10 Prozent" checked={broken} onChange={setBroken} />
        </>
      }
      result={text}
      details={hint('Die Balken zeigen die Reihenfolge, keine gemessenen Zeiten.')}
    >
      <pre className="tas-code">
        {waits ? (
          <>
            {'const percent =\n  '}
            <b>await</b>
            {" loadDiscount('SPRING10');\nexpect(percent).toBe(10);"}
          </>
        ) : (
          "loadDiscount('SPRING10')\n  .then((percent) => {\n    expect(percent).toBe(10);\n  });"
        )}
      </pre>
      <div
        className="tas-line"
        role="img"
        aria-label={
          waits
            ? `Ablauf: loadDiscount lädt, dann prüft expect den Wert ${percent}, danach endet der Test.`
            : `Ablauf: Der Test endet sofort. loadDiscount lädt noch, danach prüft expect den Wert ${percent}.`
        }
      >
        <div className="tas-row">
          <span className="tas-label">Test</span>
          <div className="tas-track">
            <span className="tas-bar" data-tone={green ? 'good' : 'bad'} style={{ width: waits ? '100%' : '7%' }} />
            <span className="tas-tag" data-tone={green ? 'good' : 'bad'} style={waits ? { right: 0 } : { left: '7%' }}>
              Ende: {green ? 'grün' : 'rot'}
            </span>
          </div>
        </div>
        <div className="tas-row">
          <span className="tas-label">loadDiscount</span>
          <div className="tas-track">
            <span className="tas-bar" style={{ left: '3%', width: '34%' }} />
            <span className="tas-tag" style={{ left: '3%' }}>
              lädt …
            </span>
            <span className="tas-bar" data-tone={checkOk ? 'good' : 'bad'} style={{ left: '37%', width: '60%' }} />
            <span className="tas-tag" data-tone={checkOk ? 'good' : 'bad'} style={{ left: '37%' }}>
              expect: {percent} {checkOk ? 'passt' : 'falsch'}
            </span>
          </div>
        </div>
      </div>
      <TestReport
        file="discount.test.ts"
        tests={[
          {
            name: 'loads the discount',
            status: green ? 'pass' : 'fail',
            message: green ? undefined : 'expected 20 to be 10',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Vier Schreibweisen für den Fehlerfall ---------- */

type Outcome = 'rejected' | 'resolved';

/** Ergebnis von loadDiscount('NOPE'), einmal richtig und einmal mit dem Fehler */
const loadUnknown = (broken: boolean): Outcome => (broken ? 'resolved' : 'rejected');

type WayId = 'rejects' | 'catch' | 'noawait' | 'tothrow';

interface Way {
  label: string;
  code: string;
  /** Meldung, wenn der Test rot ist */
  run: (o: Outcome) => string | undefined;
  text: Record<Outcome, ReactNode>;
}

const NOT_AWAITED = 'Promise returned by `expect(actual).rejects.toThrow(expected)` was not awaited.';

const WAYS: Record<WayId, Way> = {
  catch: {
    label: 'try und catch',
    code: "try {\n  await loadDiscount('NOPE');\n} catch (error) {\n  expect(error).toBeInstanceOf(Error);\n}",
    // Kommt ein Fehler, passt die Prüfung. Kommt keiner, läuft sie nicht. Grün ist der Test in beiden Fällen.
    run: () => undefined,
    text: {
      rejected: <>Grün, und die Prüfung ist gelaufen. Schalte jetzt den Fehler ein.</>,
      resolved: (
        <>
          Ohne Fehler läuft der <code>catch</code>-Block nie. <strong>Grün, obwohl nichts geprüft wurde.</strong>
        </>
      ),
    },
  },
  rejects: {
    label: 'await mit rejects',
    code: "await expect(loadDiscount('NOPE'))\n  .rejects.toThrow('unknown coupon');",
    run: (o) => (o === 'resolved' ? 'promise resolved "+0" instead of rejecting' : undefined),
    text: {
      rejected: <>Der erwartete Fehler kommt, der Test ist grün. Schalte jetzt den Fehler im Code ein.</>,
      resolved: (
        <>
          <strong>So soll es sein:</strong> Der Code lehnt nicht ab, und der Test meldet genau das.
        </>
      ),
    },
  },
  noawait: {
    label: 'rejects ohne await',
    code: "expect(loadDiscount('NOPE'))\n  .rejects.toThrow('unknown coupon');",
    run: (o) => (o === 'resolved' ? 'promise resolved "+0" instead of rejecting' : NOT_AWAITED),
    text: {
      rejected: (
        <>
          Der Code stimmt, trotzdem rot: Vitest 5 besteht auf dem <code>await</code>.
        </>
      ),
      resolved: (
        <>
          Rot, und Vitest nennt zusätzlich das fehlende <code>await</code>.
        </>
      ),
    },
  },
  tothrow: {
    label: 'toThrow ohne rejects',
    code: "expect(() => loadDiscount('NOPE'))\n  .toThrow('unknown coupon');",
    run: () => 'expected [Function] to throw an error',
    text: {
      rejected: (
        <>
          Der Code stimmt, trotzdem rot: Der Aufruf wirft nichts. Der Fehler steckt im Promise, und dafür braucht es <code>rejects</code>.
        </>
      ),
      resolved: <>Rot, aber das war der Test vorher auch schon. Er sagt nichts über den Fehler.</>,
    },
  },
};

const WAY_OPTIONS = (Object.keys(WAYS) as WayId[]).map((value) => ({ value, label: WAYS[value].label }));

export function FehlerfallDemo() {
  const [id, setId] = useState<WayId>('catch');
  const [broken, setBroken] = useState(false);
  const way = WAYS[id];
  const outcome = loadUnknown(broken);
  const message = way.run(outcome);
  return (
    <MiniPlayground
      title="Den Fehlerfall prüfen"
      task="Welcher Test ist ohne Fehler grün und mit Fehler rot?"
      onReset={() => {
        setId('catch');
        setBroken(false);
      }}
      controls={
        <>
          <Select label="Schreibweise" value={id} options={WAY_OPTIONS} onChange={setId} />
          <Toggle label="Fehler im Code: lehnt nicht ab" checked={broken} onChange={setBroken} />
        </>
      }
      result={way.text[outcome]}
      details={hint()}
    >
      <pre className="tas-code">{way.code}</pre>
      <TestReport
        file="discount.test.ts"
        tests={[{ name: 'rejects an unknown coupon', status: message ? 'fail' : 'pass', message }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Feste Pause oder wiederholt prüfen ---------- */

const PAUSE = 400;
const POLL_TIMEOUT = 1000;
const POLL_INTERVAL = 50;
const AXIS = 1300;
const NOT_SAVED = "expected 'saving' to be 'saved'";

/** Wann der Test endet und ob der Warenkorb dann gespeichert ist */
function fixedPause(saveMs: number) {
  return { end: PAUSE, ok: saveMs < PAUSE };
}
function poll(saveMs: number) {
  for (let t = 0; t < POLL_TIMEOUT; t += POLL_INTERVAL) if (t >= saveMs) return { end: t, ok: true };
  return { end: POLL_TIMEOUT, ok: false };
}

const pct = (ms: number) => `${(ms / AXIS) * 100}%`;

export function WartenDemo() {
  const [saveMs, setSaveMs] = useState(100);
  const pause = fixedPause(saveMs);
  const polled = poll(saveMs);
  const rows = [
    { label: 'Pause', ...pause },
    { label: 'expect.poll', ...polled },
  ];

  let text: ReactNode;
  if (pause.ok) {
    text = (
      <>
        Beide sind grün. Die Pause wartet aber <strong>{PAUSE - saveMs} ms länger als nötig</strong>.
      </>
    );
  } else if (polled.ok) {
    text = (
      <>
        Nichts ist kaputt, das Speichern dauert nur länger. <strong>Die feste Pause wird trotzdem rot.</strong>
      </>
    );
  } else {
    text = (
      <>
        Nach 1000 ms gibt auch <code>expect.poll</code> auf. Darf das Speichern so lange dauern, erhöhst du <code>timeout</code>.
      </>
    );
  }

  return (
    <MiniPlayground
      title="Wie lange warten?"
      task="Mach das Speichern langsamer. Welcher Test wird zuerst rot?"
      onReset={() => setSaveMs(100)}
      controls={<Slider label="Das Speichern dauert" value={saveMs} min={100} max={1300} step={200} unit=" ms" onChange={setSaveMs} />}
      result={text}
      details={hint('Die Zeiten sind gerechnet. In einem echten Lauf kommen ein paar Millisekunden dazu.')}
    >
      <div
        className="tas-line"
        role="img"
        aria-label={`Gespeichert ist nach ${saveMs} ms. Der Test mit fester Pause endet nach ${pause.end} ms, der mit expect.poll nach etwa ${polled.end} ms.`}
      >
        {rows.map((r) => (
          <div key={r.label} className="tas-row tas-wide">
            <span className="tas-label">
              {r.label}:{' '}
              <strong className="tas-ms" data-tone={r.ok ? 'good' : 'bad'}>
                {r.end} ms
              </strong>
            </span>
            <div className="tas-track">
              <span className="tas-bar" data-tone={r.ok ? 'good' : 'bad'} style={{ width: pct(r.end) }} />
              <span className="tas-saved" style={{ left: pct(saveMs) }} />
            </div>
          </div>
        ))}
        <div className="tas-row tas-wide">
          <span />
          <span className="tas-label">gestrichelt: gespeichert</span>
        </div>
      </div>
      <TestReport
        file="cart.test.ts"
        tests={[
          { name: 'saves the cart (fixed pause)', status: pause.ok ? 'pass' : 'fail', message: pause.ok ? undefined : NOT_SAVED },
          { name: 'saves the cart (expect.poll)', status: polled.ok ? 'pass' : 'fail', message: polled.ok ? undefined : NOT_SAVED },
        ]}
      />
    </MiniPlayground>
  );
}
