'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/layout-thrashing.css';

// Zwei kleine Demos zur Lektion „Reflow und Layout Thrashing“.
// Die Balken liegen direkt auf dieser Seite (kein iframe). So kostet jedes Layout so viel wie auf einer echten Seite.
// Zeiten sind echte Messungen und starten nur auf Knopfdruck. Die Zahl der Layouts zählt der Code selbst mit:
// ein Modell, der Browser meldet sie nicht.

type ReadApi = 'offset' | 'rect' | 'computed' | 'state';
type WriteProp = 'width' | 'color';
type Pattern = 'mixed' | 'batched';

const ROUNDS = 3;

/** Startbreite von Balken i: 40 bis 120px, damit auch auf 375px alles passt */
const startWidth = (i: number) => 40 + ((i * 53) % 81);
/** Schmale Balken wachsen um 100px, breite schrumpfen um 100px */
const nextWidth = (w: number) => (w < 130 ? w + 100 : w - 100);
const colorFor = (w: number) => (w < 130 ? '#c2185b' : '#0f766e');

interface Round {
  ms: number;
  t0: number;
  t1: number;
  /** So oft musste der Browser Style und Layout berechnen, inklusive Abschluss */
  layouts: number;
  /** So oft musste er nur Style berechnen, inklusive Abschluss */
  styles: number;
  /** Inline-Stile aller Balken nach der Runde */
  snapshot: string;
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
/** performance.now() ist ohne Cross-Origin-Isolation vergröbert (in Chrome auf 0,1 ms) */
const ms = (n: number) => (n < 0.1 ? 'unter 0,1 ms' : `${n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ms`);
const span = (xs: number[]) => `${ms(Math.min(...xs))} bis ${ms(Math.max(...xs))}`;
const countText = (r: Round) => (r.layouts > 0 ? `${r.layouts} × Layout` : `${r.styles} × nur Style`);

/** fn in einem eigenen Task nach dem nächsten Frame ausführen. Rückfall per Timer, weil rAF in Hintergrund-Tabs pausiert. */
function inNextTask<T>(fn: () => T): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      try {
        resolve(fn());
      } catch (e) {
        reject(e);
      }
    };
    const timer = window.setTimeout(go, 150);
    requestAnimationFrame(() => window.setTimeout(go, 0));
  });
}

/** Balken in den Ausgangszustand bringen und das Layout danach abschließen (nicht gemessen) */
function resetBars(bars: HTMLElement[]) {
  bars.forEach((bar, i) => {
    bar.style.width = `${startWidth(i)}px`;
    bar.style.backgroundColor = '';
  });
  document.documentElement.getBoundingClientRect();
}

/** Eine gemessene Runde. Fester Code, keine Eingaben des Besuchers. */
function runRound(bars: HTMLElement[], pattern: Pattern, api: ReadApi, prop: WriteProp): Round {
  let layouts = 0;
  let styles = 0;
  // Was seit dem letzten DOM-Lesezugriff offen ist (Modell, mitgezählt)
  let styleDirty = false;
  let layoutDirty = false;
  const widths = bars.map((_, i) => startWidth(i));

  const settle = () => {
    if (layoutDirty) layouts++;
    else if (styleDirty) styles++;
    styleDirty = false;
    layoutDirty = false;
  };
  const read = (i: number): number => {
    if (api === 'state') return widths[i];
    settle();
    const el = bars[i];
    if (api === 'offset') return el.offsetWidth;
    if (api === 'rect') return Math.round(el.getBoundingClientRect().width);
    return Math.round(parseFloat(getComputedStyle(el).width));
  };
  const write = (i: number, w: number) => {
    styleDirty = true;
    if (prop === 'width') {
      widths[i] = nextWidth(w);
      bars[i].style.width = `${widths[i]}px`;
      layoutDirty = true;
    } else {
      bars[i].style.backgroundColor = colorFor(w);
    }
  };

  // Falls seit dem Zurücksetzen anderer Code etwas geändert hat: vorher abschließen, nicht mitmessen
  document.documentElement.getBoundingClientRect();
  const t0 = performance.now();
  if (pattern === 'mixed') {
    for (let i = 0; i < bars.length; i++) write(i, read(i));
  } else {
    const ws = new Array<number>(bars.length);
    for (let i = 0; i < bars.length; i++) ws[i] = read(i);
    for (let i = 0; i < bars.length; i++) write(i, ws[i]);
  }
  // Abschluss, immer gleich: Sonst fiele das letzte Layout erst im nächsten Frame an und fehlte in der Zeit
  settle();
  document.documentElement.getBoundingClientRect();
  const t1 = performance.now();
  return { ms: t1 - t0, t0, t1, layouts, styles, snapshot: bars.map((b) => `${b.style.width}|${b.style.backgroundColor}`).join(';') };
}

/** Balken imperativ anlegen: Die Messschleifen ändern Inline-Stile direkt, React soll sie nicht überschreiben. */
function useBars(count: number) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    host.replaceChildren(
      ...Array.from({ length: count }, (_, i) => {
        const bar = document.createElement('div');
        bar.className = 'ltr-bar';
        bar.style.width = `${startWidth(i)}px`;
        return bar;
      }),
    );
  }, [count]);
  return ref;
}

const barsOf = (ref: RefObject<HTMLDivElement | null>) => Array.from(ref.current?.children ?? []) as HTMLElement[];

function BarStage({ barsRef, count, small }: { barsRef: RefObject<HTMLDivElement | null>; count: number; small?: boolean }) {
  return <div className={small ? 'ltr-bars ltr-bars--small' : 'ltr-bars'} ref={barsRef} role="img" aria-label={`Der Anfang von ${count} Balken, die beim Messen geändert werden`} />;
}

interface TimeRow {
  label: ReactNode;
  count?: string;
  time?: number;
}

function TimeRows({ rows }: { rows: TimeRow[] }) {
  const top = Math.max(0.1, ...rows.map((r) => r.time ?? 0));
  return (
    <ul className="ltr-rows">
      {rows.map((r, i) => (
        <li key={i}>
          <span>{r.label}</span>
          <strong>{r.time === undefined ? '–' : ms(r.time)}</strong>
          <span className="ltr-track" aria-hidden="true">
            <span style={{ width: r.time === undefined ? 0 : `${Math.max(1, (r.time / top) * 100)}%` }} />
          </span>
          <small>{r.count ?? 'noch offen'}</small>
        </li>
      ))}
    </ul>
  );
}

function RunButton({ running, onClick }: { running: boolean; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-primary ltr-run" onClick={onClick} aria-disabled={running}>
      {running ? 'Messe …' : 'Messen'}
    </button>
  );
}

/* ---------- 1. Im Wechsel oder gebündelt? ---------- */

const START_COUNT = 60;
const ORDER: Pattern[] = ['mixed', 'batched', 'batched', 'mixed', 'mixed', 'batched'];

type LoafScript = { startTime: number; duration: number; forcedStyleAndLayoutDuration?: number };
type LoafEntry = PerformanceEntry & { scripts?: LoafScript[] };

const loafSupported = () =>
  typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes ?? []).includes('long-animation-frame');

/** Anteil erzwungenes Style und Layout an der Rundenzeit, gemeldet von Chromium (Long Animation Frames) */
function forcedShare(rounds: Round[], entries: LoafEntry[]): string {
  const scripts = entries.flatMap((e) => e.scripts ?? []);
  const shares = rounds.flatMap((r) => {
    const hits = scripts.filter((s) => s.startTime <= r.t1 && s.startTime + s.duration >= r.t0);
    if (!hits.length || r.ms <= 0) return [];
    return [Math.min(1, hits.reduce((sum, s) => sum + (s.forcedStyleAndLayoutDuration ?? 0), 0) / r.ms)];
  });
  return shares.length ? `etwa ${Math.round(median(shares) * 100)} %` : 'nicht gemeldet';
}

interface OrderResult {
  mixed: Round[];
  batched: Round[];
  forced: string;
  same: boolean;
}

const ORDER_CODE = `// Im Wechsel
for (const bar of bars) {
  const w = bar.offsetWidth;
  bar.style.width = next(w) + 'px';
}

// Gebündelt: erst lesen, dann schreiben
const ws = bars.map((b) => b.offsetWidth);
bars.forEach((bar, i) => {
  bar.style.width = next(ws[i]) + 'px';
});`;

export function ThrashOrderDemo() {
  const [count, setCount] = useState(START_COUNT);
  const [result, setResult] = useState<OrderResult | null>(null);
  const [running, setRunning] = useState(false);
  const barsRef = useBars(count);
  const runId = useRef(0);
  useEffect(() => () => void runId.current++, []);

  const stop = () => {
    runId.current++;
    setRunning(false);
    setResult(null);
  };

  const measure = async () => {
    if (running) return;
    const id = ++runId.current;
    const bars = barsOf(barsRef);
    setRunning(true);
    setResult(null);
    const entries: LoafEntry[] = [];
    let observer: PerformanceObserver | null = null;
    if (loafSupported()) {
      observer = new PerformanceObserver((list) => entries.push(...(list.getEntries() as LoafEntry[])));
      observer.observe({ type: 'long-animation-frame', buffered: false });
    }
    const r: Record<Pattern, Round[]> = { mixed: [], batched: [] };
    try {
      for (const pattern of ORDER) {
        await inNextTask(() => resetBars(bars));
        if (runId.current !== id) return;
        r[pattern].push(await inNextTask(() => runRound(bars, pattern, 'offset', 'width')));
        if (runId.current !== id) return;
      }
      // Lange Frames werden erst nach dem Frame gemeldet
      await new Promise((res) => window.setTimeout(res, 250));
    } finally {
      observer?.disconnect();
    }
    if (runId.current !== id) return;
    setRunning(false);
    setResult({
      ...r,
      forced: observer ? forcedShare(r.mixed, entries) : 'nicht unterstützt',
      same: new Set([...r.mixed, ...r.batched].map((x) => x.snapshot)).size === 1,
    });
  };

  const mixed = result ? median(result.mixed.map((x) => x.ms)) : undefined;
  const batched = result ? median(result.batched.map((x) => x.ms)) : undefined;

  let text = 'Beide Schleifen setzen dieselben Breiten. Nur die Reihenfolge von Lesen und Schreiben ist anders.';
  if (running) text = 'Die Messung läuft.';
  else if (result && mixed !== undefined && batched !== undefined) {
    const first = `Im Wechsel rechnet der Browser ${result.mixed[0].layouts}-mal, gebündelt einmal.`;
    if (mixed < 1.5 * batched || batched < 0.1) text = `${first} Die Zeiten liegen zu nah beieinander. Nimm mehr Balken.`;
    else {
      const f = mixed / batched;
      text = `${first} Das dauert auf deinem Gerät etwa ${f.toLocaleString('de-DE', { maximumFractionDigits: f < 10 ? 1 : 0 })}-mal so lang.`;
    }
  }

  return (
    <MiniPlayground
      title="Im Wechsel oder gebündelt?"
      task="Miss mit 60 und dann mit 150 Balken. Welche Zeit wächst mit?"
      onReset={() => {
        stop();
        resetBars(barsOf(barsRef));
        setCount(START_COUNT);
      }}
      controls={
        <>
          <Slider
            label="Anzahl Balken"
            value={count}
            min={10}
            max={150}
            step={10}
            onChange={(n) => {
              stop();
              setCount(n);
            }}
          />
          <RunButton running={running} onClick={measure} />
        </>
      }
      result={text}
      details={[
        {
          label: 'Messwerte',
          content: result ? (
            <>
              <Facts
                items={[
                  { label: 'Spanne im Wechsel', value: span(result.mixed.map((x) => x.ms)) },
                  { label: 'Spanne gebündelt', value: span(result.batched.map((x) => x.ms)) },
                  { label: 'Davon erzwungen, laut Chromium', value: result.forced },
                  { label: 'Gleiches Ergebnis', value: result.same ? 'ja' : 'nein' },
                ]}
              />
              <p>
                „Davon erzwungen“ gilt für das Lesen im Wechsel. Chromium meldet den Wert nur, wenn ein Frame länger als 50 ms
                dauert.
              </p>
            </>
          ) : (
            <p>Drück zuerst auf „Messen“.</p>
          ),
        },
        { label: 'Code', content: <MiniCode lang="text" code={ORDER_CODE} label="Beide Schleifen (JavaScript, gekürzt)" /> },
        {
          label: 'Methode',
          content: (
            <p>
              Jede Schleife läuft dreimal, du siehst den mittleren Wert. Das letzte Layout am Ende zählt bei beiden mit. Die Zahl
              der Layouts zählt der Code selbst: jedes Lesen, vor dem etwas geschrieben wurde. Der Browser meldet diese Zahl nicht.
            </p>
          ),
        },
      ]}
    >
      <BarStage barsRef={barsRef} count={count} />
      <TimeRows
        rows={[
          { label: 'Im Wechsel', time: mixed, count: result ? countText(result.mixed[0]) : undefined },
          { label: 'Erst lesen, dann schreiben', time: batched, count: result ? countText(result.batched[0]) : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Was erzwingt Layout? ---------- */

const READ_COUNT = 60;
const READS: { api: ReadApi; label: string }[] = [
  { api: 'offset', label: 'el.offsetWidth' },
  { api: 'rect', label: 'el.getBoundingClientRect()' },
  { api: 'computed', label: 'getComputedStyle(el).width' },
  { api: 'state', label: 'widths[i]' },
];
const WRITE_OPTIONS = [
  { value: 'width' as const, label: 'width' },
  { value: 'color' as const, label: 'background' },
];

export function ThrashReadDemo() {
  const [write, setWrite] = useState<WriteProp>('width');
  const [result, setResult] = useState<Record<ReadApi, Round[]> | null>(null);
  const [running, setRunning] = useState(false);
  const barsRef = useBars(READ_COUNT);
  const runId = useRef(0);
  useEffect(() => () => void runId.current++, []);

  const stop = () => {
    runId.current++;
    setRunning(false);
    setResult(null);
  };

  const measure = async () => {
    if (running) return;
    const id = ++runId.current;
    const bars = barsOf(barsRef);
    setRunning(true);
    setResult(null);
    const r: Record<ReadApi, Round[]> = { offset: [], rect: [], computed: [], state: [] };
    for (let k = 0; k < ROUNDS; k++) {
      // Jede zweite Runde rückwärts, damit die Reihenfolge keine Art zu lesen bevorzugt
      const apis = READS.map((x) => x.api);
      if (k % 2) apis.reverse();
      for (const api of apis) {
        await inNextTask(() => resetBars(bars));
        if (runId.current !== id) return;
        r[api].push(await inNextTask(() => runRound(bars, 'mixed', api, write)));
        if (runId.current !== id) return;
      }
    }
    setRunning(false);
    setResult(r);
  };

  let text = 'Alle vier Schleifen lesen und schreiben im Wechsel. Sie unterscheiden sich nur darin, wie sie die Breite lesen.';
  if (running) text = 'Die Messung läuft.';
  else if (result)
    text =
      write === 'width'
        ? 'Drei Zugriffe brauchen jedes Mal ein neues Layout. widths[i] liest nur ein Array, da gibt es nichts zu erzwingen.'
        : 'Eine Farbe ändert keine Größe. Vor jedem Lesen aus dem DOM ist nur Style nötig, kein Layout.';

  return (
    <MiniPlayground
      title="Was erzwingt Layout?"
      task={`Miss erst mit width, dann mit background. Geändert werden jedes Mal ${READ_COUNT} Balken.`}
      onReset={() => {
        stop();
        resetBars(barsOf(barsRef));
        setWrite('width');
      }}
      controls={
        <>
          <Segmented
            label="Das wird geschrieben"
            value={write}
            options={WRITE_OPTIONS}
            onChange={(v) => {
              stop();
              setWrite(v);
            }}
          />
          <RunButton running={running} onClick={measure} />
        </>
      }
      result={text}
      details={[
        {
          label: 'Methode',
          content: (
            <p>
              Jede Schleife läuft dreimal, du siehst den mittleren Wert. „Layout“ heißt: Style und Layout zusammen. Die Anzahl zählt
              der Code selbst, der Browser meldet sie nicht. Die Zeiten sind auf deinem Gerät gemessen und schwanken.
            </p>
          ),
        },
      ]}
    >
      <BarStage barsRef={barsRef} count={READ_COUNT} small />
      <TimeRows
        rows={READS.map(({ api, label }) => ({
          label: <code>{label}</code>,
          time: result ? median(result[api].map((x) => x.ms)) : undefined,
          count: result ? countText(result[api][0]) : undefined,
        }))}
      />
    </MiniPlayground>
  );
}
