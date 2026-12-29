'use client';

import { memo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-use-layout-effect.css';

// Drei kleine Demos zur Lektion „useLayoutEffect und Timing“.
// 1 und 3 messen echtes React, 2 ist ein verlangsamtes Modell und wird so genannt.

/* ---------- 1. Echte Reihenfolge ---------- */

type Step = 'render' | 'layout' | 'effect' | 'frame';
interface Entry {
  step: Step;
  /** Menge, die in diesem Moment gerendert wird oder im DOM steht */
  value: string;
}

const STEP_LABEL: Record<Step, ReactNode> = {
  render: 'Render',
  layout: <code>useLayoutEffect</code>,
  effect: <code>useEffect</code>,
  frame: 'Bild',
};

function describe({ step, value }: Entry) {
  if (step === 'render') return `berechnet Menge ${value}`;
  if (step === 'frame') return `gemalt wird ${value}`;
  return `im DOM steht ${value}`;
}

// Das Protokoll liegt außerhalb der Komponente. So löst das Mitschreiben keinen Render aus.
interface Recorder {
  entries: Entry[];
  active: boolean;
  /** Schreibt einen Schritt mit. Doppelte Schritte (StrictMode in der Entwicklung) zählen nur einmal. */
  push: (step: Step, value: string) => void;
}

function createRecorder(): Recorder {
  const recorder: Recorder = {
    entries: [],
    active: false,
    push(step, value) {
      if (recorder.active && !recorder.entries.some((e) => e.step === step)) recorder.entries.push({ step, value });
    },
  };
  return recorder;
}

const Quantity = memo(function Quantity({ value, recorder }: { value: number; recorder: Recorder }) {
  const ref = useRef<HTMLElement>(null);
  recorder.push('render', String(value)); // nur für diese Anzeige: Mitschreiben beim Rendern
  useLayoutEffect(() => {
    recorder.push('layout', ref.current?.textContent ?? '');
  }, [value, recorder]);
  useEffect(() => {
    recorder.push('effect', ref.current?.textContent ?? '');
  }, [value, recorder]);
  return (
    <p className="rul-quantity">
      Menge: <strong ref={ref}>{value}</strong>
    </p>
  );
});

type Trigger = 'click' | 'timer';

const ORDER_CODE = `useLayoutEffect(() => {
  log('useLayoutEffect', ref.current.textContent);
}, [quantity]);

useEffect(() => {
  log('useEffect', ref.current.textContent);
}, [quantity]);

function change() {
  setQuantity(quantity + 1);
  // läuft kurz vor dem nächsten Bild
  requestAnimationFrame(() => log('Bild'));
}

<button onClick={change}>Per Klick</button>
<button onClick={() => setTimeout(change, 300)}>
  Per Timer
</button>`;

export function EffectReihenfolgeDemo() {
  const [quantity, setQuantity] = useState(1);
  const [log, setLog] = useState<{ trigger: Trigger; entries: Entry[] } | null>(null);
  const [recorder] = useState(createRecorder);
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const frame = useRef(0);

  const stop = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    window.cancelAnimationFrame(frame.current);
  };
  useEffect(() => stop, []);

  const change = (trigger: Trigger) => {
    recorder.entries = [];
    recorder.active = true;
    setQuantity((q) => q + 1);
    frame.current = window.requestAnimationFrame(() => {
      recorder.push('frame', stage.current?.querySelector('strong')?.textContent ?? '');
      // Erst danach anzeigen, damit die Anzeige die Messung nicht stört.
      timers.current.push(
        window.setTimeout(() => {
          recorder.active = false;
          setLog({ trigger, entries: [...recorder.entries] });
        }, 120),
      );
    });
  };

  const start = (trigger: Trigger) => {
    stop();
    if (trigger === 'click') change('click');
    else timers.current.push(window.setTimeout(() => change('timer'), 300));
  };

  const steps = log?.entries.map((e) => e.step) ?? [];
  const effectFirst = steps.indexOf('effect') < steps.indexOf('frame');
  return (
    <MiniPlayground
      title="Was läuft wann?"
      task="Ändere die Menge auf beide Arten und vergleiche, wo „Bild“ steht."
      onReset={() => {
        stop();
        recorder.active = false;
        setQuantity(1);
        setLog(null);
      }}
      result={
        !log ? (
          <>Noch keine Messung. Die Reihenfolge kommt aus deinem Browser.</>
        ) : (
          <>
            <strong>
              {log.trigger === 'click' ? 'Klick' : 'Timer'}: <code>useEffect</code> lief {effectFirst ? 'vor' : 'nach'} dem Bild.
            </strong>{' '}
            <code>useLayoutEffect</code> lief vor beiden.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={ORDER_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rul-bar" ref={stage}>
        <Quantity value={quantity} recorder={recorder} />
        <button type="button" className="rul-btn" onClick={() => start('click')}>
          Per Klick
        </button>
        <button type="button" className="rul-btn" onClick={() => start('timer')}>
          Per Timer
        </button>
      </div>
      <ol className="rul-log" aria-label="Gemessene Reihenfolge">
        {[0, 1, 2, 3].map((i) => {
          const entry = log?.entries[i];
          return (
            <li key={i} data-step={entry?.step}>
              <span className="rul-step">{entry ? STEP_LABEL[entry.step] : '–'}</span>
              <span className="rul-note">{entry ? describe(entry) : ''}</span>
            </li>
          );
        })}
      </ol>
    </MiniPlayground>
  );
}

/* ---------- 2. Zeitlupe (Modell) ---------- */

type Hook = 'effect' | 'layout';
type Place = 'none' | 'above' | 'below';
interface Slow {
  title: ReactNode;
  text: ReactNode;
  dom: Place;
  screen: Place;
}

const PLACE_TEXT: Record<Place, string> = { none: 'kein Tooltip', above: 'oben, abgeschnitten', below: 'unten, passt' };

const SLOW: Record<Hook, Slow[]> = {
  effect: [
    { title: 'Render und Commit', text: 'Die Höhe ist noch 0, also rechnet React mit Platz nach oben.', dom: 'above', screen: 'none' },
    { title: <code>useEffect</code>, text: 'Der Effect misst 58 px und setzt den State. Den neuen Render plant React für später.', dom: 'above', screen: 'none' },
    { title: 'Der Browser malt', text: 'Dieses Bild sieht der Nutzer: Der Tooltip ist abgeschnitten.', dom: 'above', screen: 'above' },
    { title: 'Zweiter Render und Commit', text: 'Jetzt kennt React die Höhe und setzt den Tooltip nach unten.', dom: 'below', screen: 'above' },
    { title: 'Der Browser malt wieder', text: 'Der Tooltip springt von oben nach unten.', dom: 'below', screen: 'below' },
  ],
  layout: [
    { title: 'Render und Commit', text: 'Die Höhe ist noch 0, also rechnet React mit Platz nach oben.', dom: 'above', screen: 'none' },
    { title: <code>useLayoutEffect</code>, text: 'Der Effect misst 58 px und setzt den State. Der Browser muss warten.', dom: 'above', screen: 'none' },
    { title: 'Zweiter Render und Commit', text: 'React rendert sofort und setzt den Tooltip nach unten.', dom: 'below', screen: 'none' },
    { title: 'Der Browser malt', text: 'Das erste Bild ist gleich richtig. Es gibt keinen Sprung.', dom: 'below', screen: 'below' },
  ],
};

function MiniWindow({ label, place }: { label: string; place: Place }) {
  return (
    <figure className="rul-window">
      <figcaption>{label}</figcaption>
      <div className="rul-view" aria-hidden="true">
        {place !== 'none' && (
          <span className="rul-tip" data-place={place}>
            Lieferung in zwei bis drei Tagen
          </span>
        )}
        <span className="rul-anchor">Versand</span>
      </div>
      <p>{PLACE_TEXT[place]}</p>
    </figure>
  );
}

export function TooltipZeitlupeDemo() {
  const [hook, setHook] = useState<Hook>('effect');
  const [index, setIndex] = useState(0);
  const steps = SLOW[hook];
  const step = steps[index];
  return (
    <MiniPlayground
      title="Zeitlupe: der Tooltip"
      task="Vereinfachtes Modell: Geh Schritt für Schritt vor. Was sieht der Nutzer?"
      onReset={() => {
        setHook('effect');
        setIndex(0);
      }}
      controls={
        <Segmented
          label="Gemessen wird in"
          value={hook}
          onChange={(next) => {
            setHook(next);
            setIndex(0);
          }}
          options={[
            { value: 'effect', label: 'useEffect' },
            { value: 'layout', label: 'useLayoutEffect' },
          ]}
        />
      }
      result={
        <div className="rul-slow">
          <strong>
            {index + 1}/{steps.length} {step.title}
          </strong>
          <br />
          {step.text}
        </div>
      }
    >
      <div className="rul-pair">
        <MiniWindow label="Im DOM" place={step.dom} />
        <MiniWindow label="Auf dem Bildschirm" place={step.screen} />
      </div>
      <div className="rul-nav">
        <button type="button" className="rul-btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          Zurück
        </button>
        <button type="button" className="rul-btn" disabled={index === steps.length - 1} onClick={() => setIndex(index + 1)}>
          Weiter
        </button>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Der echte Tooltip ---------- */

/** Abstand des Knopfs zur Oberkante der Fläche, siehe .rul-anchor im CSS */
const SPACE_ABOVE = 40;

type Report = (line: string) => void;

function TooltipBox({ height, boxRef }: { height: number; boxRef: React.RefObject<HTMLSpanElement | null> }) {
  const place: Place = height <= SPACE_ABOVE ? 'above' : 'below';
  return (
    <span ref={boxRef} className="rul-tip" data-place={place} data-real="">
      Lieferung in zwei bis drei Tagen
    </span>
  );
}

function EffectTooltip({ report }: { report: Report }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const measured = ref.current.getBoundingClientRect().height;
    report(`useEffect misst ${Math.round(measured)} px`);
    setHeight(measured);
  }, [report]);
  return <TooltipBox height={height} boxRef={ref} />;
}

function LayoutTooltip({ report }: { report: Report }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const measured = ref.current.getBoundingClientRect().height;
    report(`useLayoutEffect misst ${Math.round(measured)} px`);
    setHeight(measured);
  }, [report]);
  return <TooltipBox height={height} boxRef={ref} />;
}

interface Stats {
  tries: number;
  wrong: number;
  last: string[];
}
const NO_STATS: Stats = { tries: 0, wrong: 0, last: [] };
const FRAMES = 6;

export function EchterTooltipDemo() {
  const [hook, setHook] = useState<Hook>('effect');
  const [run, setRun] = useState(0);
  const [stats, setStats] = useState<Stats>(NO_STATS);
  const view = useRef<HTMLDivElement>(null);
  const lines = useRef<string[]>([]);
  const frame = useRef(0);
  // Schreibt in eine Ref, damit das Protokoll keinen Render auslöst.
  const [report] = useState<Report>(() => (line: string) => {
    if (!lines.current.includes(line)) lines.current.push(line);
  });
  useEffect(() => () => window.cancelAnimationFrame(frame.current), []);

  const open = () => {
    window.cancelAnimationFrame(frame.current);
    lines.current = [];
    setRun((r) => r + 1); // neuer key: Der Tooltip entsteht jedes Mal neu
    let count = 0;
    let wrong = false;
    let before = '';
    // Läuft kurz vor jedem Bild. Was jetzt im DOM steht, malt der Browser.
    const look = () => {
      const place = view.current?.querySelector<HTMLElement>('[data-real]')?.dataset.place as Place | undefined;
      if (place && place !== before) {
        lines.current.push(`Bild: Tooltip ${PLACE_TEXT[place]}`);
        before = place;
      }
      if (place === 'above') wrong = true;
      count += 1;
      if (count < FRAMES) {
        frame.current = window.requestAnimationFrame(look);
      } else {
        const last = [...lines.current];
        setStats((s) => ({ tries: s.tries + 1, wrong: s.wrong + (wrong ? 1 : 0), last }));
      }
    };
    frame.current = window.requestAnimationFrame(look);
  };

  const clear = () => {
    window.cancelAnimationFrame(frame.current);
    setRun(0);
    setStats(NO_STATS);
  };

  const Tooltip = hook === 'effect' ? EffectTooltip : LayoutTooltip;
  return (
    <MiniPlayground
      title="Der echte Tooltip"
      task="Öffne ihn mehrmals. Siehst du den Sprung? Die Messung schaut in jedes Bild."
      onReset={() => {
        clear();
        setHook('effect');
      }}
      controls={
        <Segmented
          label="Gemessen wird in"
          value={hook}
          onChange={(next) => {
            clear();
            setHook(next);
          }}
          options={[
            { value: 'effect', label: 'useEffect' },
            { value: 'layout', label: 'useLayoutEffect' },
          ]}
        />
      }
      result={
        stats.tries === 0 ? (
          <>Noch nicht geöffnet.</>
        ) : stats.wrong > 0 ? (
          <>
            <strong>Mindestens einmal wurde die falsche Position gemalt.</strong> Danach sprang der Tooltip.
          </>
        ) : hook === 'effect' ? (
          <>
            <strong>Bisher kein falsches Bild.</strong> Garantiert ist das mit <code>useEffect</code> nicht. Versuch es noch ein paar Mal.
          </>
        ) : (
          <>
            <strong>Kein falsches Bild.</strong> React misst und rendert noch einmal, bevor der Browser malt.
          </>
        )
      }
      details={[
        {
          label: 'Protokoll',
          content: <MiniCode lang="text" code={stats.last.length ? stats.last.join('\n') : 'Noch nicht geöffnet.'} label="Protokoll des letzten Versuchs" />,
        },
      ]}
    >
      <div className="rul-view rul-live" ref={view}>
        <button type="button" className="rul-anchor" onClick={open}>
          Versand
        </button>
        {run > 0 && <Tooltip key={`${hook}-${run}`} report={report} />}
      </div>
      <Facts items={[{ label: 'Falsche Position gemalt', value: `${stats.wrong} von ${stats.tries} Versuchen` }]} />
    </MiniPlayground>
  );
}
