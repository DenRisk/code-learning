'use client';

import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/testing-flaky-tests.css';

// Drei Demos zur Lektion „Flaky Tests“. Die zehn Läufe und die beiden Traces sind Aufzeichnungen aus
// echten Läufen mit Playwright 1.66 gegen den Übungs-Shop, die Quoten in der dritten Demo sind gerechnet.

/* ---------- 1. Derselbe Test zehnmal ---------- */

type CaseId = 'cart' | 'list' | 'order';
type Trial = 'normal' | 'alone' | 'worker' | 'slow';

const TRIALS: { value: Trial; label: string }[] = [
  { value: 'normal', label: 'normal' },
  { value: 'alone', label: 'allein' },
  { value: 'worker', label: '1 Worker' },
  { value: 'slow', label: 'gebremst' },
];

/** g = grün, r = rot, je zehn aufgezeichnete Läufe */
const CASES: Record<CaseId, { name: string; runs: Record<Trial, string>; cause: ReactNode; code: string }> = {
  cart: {
    name: 'shows the mug in the cart',
    runs: { normal: 'grggrggrgg', alone: 'grggrggrgg', worker: 'grggrggrgg', slow: 'rrrrrrrrrr' },
    cause: 'Nicht gewartet. Andere Tests spielen keine Rolle, nur das Tempo des Servers zählt. Im Code steht eine feste Pause von 300 ms.',
    code: `await addButton.click();
await page.waitForTimeout(300);
await page.goto('/cart');
await expect(page.getByText('1 x Mug'))
  .toBeVisible();`,
  },
  list: {
    name: 'lists one order',
    runs: { normal: 'gggggggrgg', alone: 'gggggggggg', worker: 'gggggggggg', slow: 'rggggggggg' },
    cause: 'Geteilte Daten. Nur wenn gleichzeitig ein zweiter Test läuft, geht es schief. Er storniert die Bestellungen desselben Nutzers.',
    code: `await signIn('kim@example.com');
await placeOrder();
await page.goto('/account');
await expect(orders).toHaveCount(1);`,
  },
  order: {
    name: 'shows the last order',
    runs: { normal: 'rggrggrggr', alone: 'rrrrrrrrrr', worker: 'gggggggggg', slow: 'rrgrgrgrgr' },
    cause: 'Reihenfolge. Der Test legt selbst keine Bestellung an. Er ist nur grün, wenn ein anderer Test das vorher getan hat.',
    code: `// die Bestellung legt ein anderer Test an
await signIn('alex@example.com');
await page.goto('/account');
await expect(orders).toHaveCount(1);`,
  },
};

const redCount = (runs: string) => [...runs].filter((c) => c === 'r').length;

function trialText(trial: Trial, red: number): string {
  if (trial === 'normal') return `${red} von 10 rot, obwohl sich nichts geändert hat. Probiere jetzt die anderen drei Versuche.`;
  if (trial === 'alone') {
    if (red === 10) return 'Allein immer rot. Dem Test fehlt etwas, das sonst ein anderer Test vorbereitet.';
    return red === 0 ? 'Allein immer grün. Die Störung kommt von außen.' : 'Auch allein manchmal rot. Ein anderer Test ist nicht schuld.';
  }
  if (trial === 'worker') return red === 0 ? 'Nacheinander immer grün. Verdächtig sind Tests, die sonst gleichzeitig laufen.' : 'Auch nacheinander manchmal rot. Am parallelen Lauf liegt es nicht.';
  return red === 10 ? 'Mit langsamem Server immer rot. Der Test wartet nicht lange genug.' : 'Langsamer Server, trotzdem nicht immer rot. Das Tempo allein erklärt es nicht.';
}

export function ZehnmalDemo() {
  const [id, setId] = useState<CaseId>('cart');
  const [trial, setTrial] = useState<Trial>('normal');
  const [seen, setSeen] = useState<readonly string[]>([]);
  const current = CASES[id];
  const runs = current.runs[trial];
  const tried = (t: Trial) => t === trial || seen.includes(`${id}-${t}`);
  // Merkt sich den Versuch, den man gerade verlässt
  const remember = () => setSeen((s) => (s.includes(`${id}-${trial}`) ? s : [...s, `${id}-${trial}`]));
  return (
    <MiniPlayground
      title="Derselbe Test zehnmal"
      task="Mach alle vier Versuche und rate die Ursache."
      onReset={() => {
        setId('cart');
        setTrial('normal');
        setSeen([]);
      }}
      controls={
        <>
          <Segmented
            label="Test"
            value={id}
            options={[
              { value: 'cart', label: 'Test A' },
              { value: 'list', label: 'Test B' },
              { value: 'order', label: 'Test C' },
            ]}
            onChange={(v) => {
              remember();
              setId(v);
              setTrial('normal');
            }}
          />
          <Segmented
            label="Versuch"
            value={trial}
            options={TRIALS}
            onChange={(v) => {
              remember();
              setTrial(v);
            }}
          />
        </>
      }
      result={trialText(trial, redCount(runs))}
      details={[
        {
          label: 'Ursache',
          content: (
            <>
              <p className="tfla-note">{current.cause}</p>
              <MiniCode lang="text" code={current.code} label="Test, gekürzt" />
            </>
          ),
        },
        {
          label: 'Hinweis',
          content: (
            <p className="tfla-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die Ergebnisse stammen aus echten Läufen mit zwei Workern. Damit sie schwanken, antwortete
              der Server verschieden schnell. „Gebremst“ heißt: jedes Mal eine Sekunde.
            </p>
          ),
        },
      ]}
    >
      <div className="tfla-box">
        <p className="tfla-name" lang="en">
          {current.name}
        </p>
        <ol className="tfla-runs" aria-label="Zehn Läufe">
          {[...runs].map((c, i) => (
            <li key={i} data-status={c === 'g' ? 'pass' : 'fail'}>
              <Icon name={c === 'g' ? 'check' : 'cross'} size={14} strokeWidth={3} />
              <span className="sr-only">{c === 'g' ? 'grün' : 'rot'}</span>
            </li>
          ))}
        </ol>
        <dl className="tfla-log" aria-label="Dein Protokoll">
          {TRIALS.map((t) => (
            <div key={t.value} data-on={t.value === trial}>
              <dt>{t.label}</dt>
              <dd>{tried(t.value) ? `${redCount(current.runs[t.value])} rot` : 'offen'}</dd>
            </div>
          ))}
        </dl>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Trace: roter und grüner Lauf ---------- */

type RunId = 'red' | 'green';

interface Step {
  action: string;
  /** Beginn in ms ab dem Klick, aus der Aufzeichnung gerundet */
  at: string;
  /** Was im Schnappschuss nach dem Schritt zu sehen ist */
  page: readonly string[];
  network: string;
  tone?: 'good' | 'bad';
  text: string;
}

const ACTIONS = ["click 'Add to cart'", 'waitForTimeout 300', "goto '/cart'", "expect '1 x Mug'"] as const;

const TRACE: Record<RunId, readonly Step[]> = {
  red: [
    { action: ACTIONS[0], at: '0 ms', page: ['Cart (0)', 'Mug €12.99'], network: 'läuft noch', text: 'Der Klick hat geklappt. Die Anfrage an den Server ist unterwegs.' },
    { action: ACTIONS[1], at: '55 ms', page: ['Cart (0)', 'Mug €12.99'], network: 'läuft noch', text: 'Hier liegt der Fehler: Die Pause ist um, aber die Anfrage läuft noch.' },
    { action: ACTIONS[2], at: '370 ms', page: ['Cart (0)', 'Your cart is empty'], network: 'net::ERR_ABORTED', tone: 'bad', text: 'Der Seitenwechsel hat die Anfrage abgebrochen. Der Korb bleibt leer.' },
    { action: ACTIONS[3], at: '385 ms', page: ['Cart (0)', 'Your cart is empty'], network: 'net::ERR_ABORTED', tone: 'bad', text: 'Rot nach 5 Sekunden. Die Meldung steht hier, die Ursache zwei Zeilen höher.' },
  ],
  green: [
    { action: ACTIONS[0], at: '0 ms', page: ['Cart (0)', 'Mug €12.99'], network: 'läuft noch', text: 'Bis hierher sieht alles aus wie im roten Lauf.' },
    { action: ACTIONS[1], at: '55 ms', page: ['Cart (1)', 'Added to cart'], network: '201, 116 ms', tone: 'good', text: 'Der Unterschied: Die Antwort kam während der Pause.' },
    { action: ACTIONS[2], at: '370 ms', page: ['Cart (1)', '1 x Mug €12.99'], network: '201, 116 ms', tone: 'good', text: 'Der Server kennt die Tasse schon, bevor die Seite wechselt.' },
    { action: ACTIONS[3], at: '390 ms', page: ['Cart (1)', '1 x Mug €12.99'], network: '201, 116 ms', tone: 'good', text: 'Grün. Dieser Trace allein verrät dir das Problem nicht.' },
  ],
};

export function TraceDemo() {
  const [run, setRun] = useState<RunId>('red');
  const [index, setIndex] = useState(3);
  const step = TRACE[run][index];
  return (
    <MiniPlayground
      title="Einen Trace lesen"
      task="Such vom roten Schritt aus rückwärts."
      onReset={() => {
        setRun('red');
        setIndex(3);
      }}
      controls={
        <Segmented
          label="Lauf"
          value={run}
          options={[
            { value: 'red', label: 'rot' },
            { value: 'green', label: 'grün' },
          ]}
          onChange={setRun}
        />
      }
      result={step.text}
      details={[
        {
          label: 'Hinweis',
          content: (
            <p className="tfla-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut und stark gekürzt. Zeiten, Seiteninhalt und Netzwerk stammen aus zwei echten Traces, die
              Startzeiten sind gerundet. Im roten Lauf war die Anfrage auf eine Sekunde gebremst.
            </p>
          ),
        },
      ]}
    >
      <div className="tfla-trace">
        <ol className="tfla-steps" aria-label="Actions">
          {TRACE[run].map((s, i) => {
            const failed = run === 'red' && i === 3;
            return (
              <li key={s.action}>
                <button type="button" aria-pressed={i === index} data-fail={failed} onClick={() => setIndex(i)}>
                  <span lang="en">
                    {s.action}
                    {failed && <span className="tfla-failed"> rot</span>}
                  </span>
                  <span className="tfla-at">{s.at}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <dl className="tfla-panel">
          <div>
            <dt>Seite danach</dt>
            <dd lang="en">{step.page.join(' · ')}</dd>
          </div>
          <div>
            <dt>POST /api/cart</dt>
            <dd data-tone={step.tone}>{step.network}</dd>
          </div>
        </dl>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Was retries verdeckt ---------- */

type Retries = '0' | '1' | '2';

const RUNS = 1000;
/** Angenommen: Der Fehler im Shop trifft jeden fünften Versuch */
const FAIL_RATE = 0.2;

function Bar({ label, value, tone }: { label: string; value: number; tone: 'bad' | 'neutral' }) {
  return (
    <div className="tfla-bar" data-tone={tone}>
      <p>
        <span>{label}</span>
        <strong>{`${value} von ${RUNS}`}</strong>
      </p>
      <div className="tfla-track" aria-hidden="true">
        <span style={{ width: `${(value / RUNS) * 100}%` }} />
      </div>
    </div>
  );
}

export function RetriesDemo() {
  const [retries, setRetries] = useState<Retries>('0');
  // Rot ist ein Lauf nur, wenn alle Versuche scheitern
  const redRuns = Math.round(RUNS * FAIL_RATE ** (Number(retries) + 1));
  const hidden = Math.round(RUNS * FAIL_RATE) - redRuns;
  const customers = Math.round(RUNS * FAIL_RATE);
  return (
    <MiniPlayground
      title="Was retries verdeckt"
      task="Der Shop verliert bei jedem fünften Klick den Artikel. Erhöhe die Wiederholungen."
      onReset={() => setRetries('0')}
      controls={
        <Segmented
          label="retries"
          value={retries}
          options={[
            { value: '0', label: '0' },
            { value: '1', label: '1' },
            { value: '2', label: '2' },
          ]}
          onChange={setRetries}
        />
      }
      result={
        retries === '0'
          ? 'Ohne Wiederholung wird jeder fünfte Lauf rot. Das nervt, aber du weißt Bescheid.'
          : `Die CI ist fast immer grün. In ${hidden} Läufen hat eine Wiederholung den Fehler verdeckt. Den Kunden hilft das nicht.`
      }
      details={[
        {
          label: 'Rechnung',
          content: (
            <p className="tfla-note">
              Vereinfachtes Modell: Jeder Versuch scheitert unabhängig mit einer Wahrscheinlichkeit von 1 zu 5. Rot wird ein Lauf nur, wenn alle Versuche scheitern:
              0,2 ohne Wiederholung, 0,2 × 0,2 = 0,04 mit einer, 0,008 mit zwei. Der Fehler und seine Häufigkeit sind angenommen.
            </p>
          ),
        },
      ]}
    >
      <div className="tfla-box">
        <Bar label="Rote Läufe in der CI" value={redRuns} tone="neutral" />
        <Bar label="Kunden ohne Artikel" value={customers} tone="bad" />
      </div>
    </MiniPlayground>
  );
}
