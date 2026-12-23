'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/devtools-performance.css';

/*
 * Drei kleine Playgrounds für performance/devtools-performance.
 * 1. Flame Chart: festes Beispiel (vereinfachtes Modell), Self Time und Total Time aus den Daten berechnet.
 * 2. Call Tree, Bottom-Up, Event Log: dieselben Daten, drei Sichten. Reine Rechnung.
 * 3. Wer blockiert? Feste Funktionskette nach Klick, gemessen mit performance.mark/measure (User Timing).
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });

function Mini({ children }: { children: ReactNode }) {
  return <div className="dtp-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* Feste Beispieldaten: ein Klick, eine Task von 180 ms                                       */
/* ------------------------------------------------------------------------------------------ */

interface Node {
  id: string;
  name: string;
  start: number;
  dur: number;
  children?: Node[];
}

const TREE: Node = {
  id: 'task',
  name: 'Task',
  start: 0,
  dur: 180,
  children: [
    {
      id: 'event',
      name: 'Event: click',
      start: 1,
      dur: 178,
      children: [
        {
          id: 'onClick',
          name: 'onClick',
          start: 2,
          dur: 176,
          children: [
            { id: 'filter', name: 'filterItems', start: 4, dur: 40, children: [{ id: 'matches', name: 'matches', start: 9, dur: 30 }] },
            {
              id: 'sort',
              name: 'sortItems',
              start: 44,
              dur: 94,
              children: [{ id: 'compare', name: 'compare', start: 48, dur: 70, children: [{ id: 'fp1', name: 'formatPrice', start: 70, dur: 24 }] }],
            },
            { id: 'render', name: 'render', start: 138, dur: 38, children: [{ id: 'fp2', name: 'formatPrice', start: 146, dur: 28 }] },
          ],
        },
      ],
    },
  ],
};

const TASK_MS = TREE.dur;
const LONG = 50;

interface Flat {
  node: Node;
  depth: number;
  parent: Node | null;
  self: number;
}

function flatten(n: Node, depth = 0, parent: Node | null = null, out: Flat[] = []): Flat[] {
  const childSum = (n.children ?? []).reduce((s, c) => s + c.dur, 0);
  out.push({ node: n, depth, parent, self: n.dur - childSum });
  (n.children ?? []).forEach((c) => flatten(c, depth + 1, n, out));
  return out;
}

const FLAT = flatten(TREE);
const BY_ID = new Map(FLAT.map((f) => [f.node.id, f]));
const ROWS = Math.max(...FLAT.map((f) => f.depth)) + 1;

/** Gleicher Name, gleiche Farbe: wie im Panel, wo eine Funktion überall gleich aussieht */
const COLORS: Record<string, string> = {
  Task: '#d6d0dc',
  'Event: click': '#f6dc8c',
  onClick: '#f2c48d',
  filterItems: '#c7e3b0',
  matches: '#a9d6a0',
  sortItems: '#b9d4f2',
  compare: '#9fc2ec',
  formatPrice: '#e9b5d6',
  render: '#d3c2ef',
};

const label = (f: Flat) => (f.node.name === 'formatPrice' ? `formatPrice (in ${f.parent?.name})` : f.node.name);

/* ------------------------------------------------------------------------------------------ */
/* 1. Flame Chart lesen                                                                       */
/* ------------------------------------------------------------------------------------------ */

export function FlameChartPlayground() {
  const [sel, setSel] = useState('compare');
  const f = BY_ID.get(sel) ?? FLAT[0];
  const kids = f.node.children ?? [];
  const childSum = kids.reduce((s, c) => s + c.dur, 0);
  const pct = (v: number) => `${(v / TASK_MS) * 100}%`;

  return (
    <Mini>
      <Playground
        title="Self Time finden"
        task={<p>Tippe einen Balken an. Rechenmodell.</p>}
        onReset={() => setSel('compare')}
        controls={
          <Select
            label="Balken"
            value={sel}
            options={FLAT.map((x) => ({ value: x.node.id, label: label(x) }))}
            onChange={setSel}
          />
        }
        preview={
          <div className="dtp-flame-wrap">
            <div className="dtp-flame" style={{ height: `${ROWS * 24}px` }} role="group" aria-label="Flame Chart des Beispiels, oben der Aufrufer, darunter die aufgerufenen Funktionen">
              <span className="dtp-flame-limit" style={{ left: pct(LONG) }} aria-hidden="true" />
              {FLAT.map((x) => {
                const isTask = x.node.id === 'task';
                return (
                  <button
                    key={x.node.id}
                    type="button"
                    className="dtp-bar"
                    data-sel={x.node.id === sel ? '' : undefined}
                    aria-pressed={x.node.id === sel}
                    aria-label={`${label(x)}: Start ${x.node.start} ms, Total ${x.node.dur} ms, Self ${x.self} ms`}
                    style={{
                      left: pct(x.node.start),
                      width: pct(x.node.dur),
                      top: `${x.depth * 24}px`,
                      background: COLORS[x.node.name],
                    }}
                    onClick={() => setSel(x.node.id)}
                  >
                    {isTask && <span className="dtp-bar-long" style={{ left: `${(LONG / TASK_MS) * 100}%` }} aria-hidden="true" />}
                    {isTask && <span className="dtp-bar-tri" aria-hidden="true" />}
                    <span className="dtp-bar-text">{x.node.name}</span>
                  </button>
                );
              })}
            </div>
            <div className="dtp-axis" aria-hidden="true">
              {[0, 50, 100, 150].map((t) => (
                <span key={t} style={{ left: pct(t) }}>
                  {t} ms
                </span>
              ))}
            </div>
          </div>
        }
        result={
          <p>
            {/* Gerechnet, nicht gemessen: darum kein „Vom Browser berechnet“-Block */}
            <strong className="dtp-times">
              Total {f.node.dur} ms · Self {f.self} ms{kids.length > 0 && ` (${f.node.dur} − ${childSum})`}
            </strong>{' '}
            {kids.length === 0
              ? `${label(f)} ruft nichts auf: Self = Total.`
              : `${label(f)} reicht ${childSum} ms an ${kids.map((k) => k.name).join(', ')} weiter.`}
            {f.node.id === 'task' && ' Rotes Dreieck und Schraffur ab 50 ms: ein Long Task.'}
          </p>
        }
        note="So liest du das: Breite = Dauer, darunter = aufgerufen, gestrichelte Linie = 50 ms."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Call Tree, Bottom-Up, Event Log                                                         */
/* ------------------------------------------------------------------------------------------ */

type View = 'tree' | 'bottom' | 'log';

interface Row {
  key: string;
  name: string;
  indent: number;
  start?: number;
  self: number;
  total: number;
}

function rowsFor(view: View): Row[] {
  if (view === 'tree') {
    return FLAT.map((f) => ({ key: f.node.id, name: f.node.name, indent: f.depth, self: f.self, total: f.node.dur }));
  }
  if (view === 'log') {
    return [...FLAT]
      .sort((a, b) => a.node.start - b.node.start)
      .map((f) => ({ key: f.node.id, name: f.node.name, indent: 0, start: f.node.start, self: f.self, total: f.node.dur }));
  }
  const agg = new Map<string, Row>();
  FLAT.forEach((f) => {
    const r = agg.get(f.node.name) ?? { key: f.node.name, name: f.node.name, indent: 0, self: 0, total: 0 };
    r.self += f.self;
    r.total += f.node.dur;
    agg.set(f.node.name, r);
  });
  return [...agg.values()].sort((a, b) => b.self - a.self || b.total - a.total);
}

const VIEW_TEXT: Record<View, string> = {
  tree: 'Folgt dem Aufrufweg. Wer selbst viel arbeitet, musst du suchen.',
  bottom: 'Zählt gleiche Funktionen zusammen. Ganz oben steht formatPrice mit 24 + 28 = 52 ms.',
  log: 'Zeigt alles in Startreihenfolge. Gut zum Nachverfolgen, schlecht zum Suchen.',
};

export function CallTreeBottomUpPlayground() {
  const [view, setView] = useState<View>('tree');
  const rows = rowsFor(view);
  const selfSum = FLAT.reduce((s, f) => s + f.self, 0);

  return (
    <MiniPlayground
      title="Drei Tabs, dieselben Daten"
      task="Wechsle den Tab: Wo findest du am schnellsten, wer selbst am meisten arbeitet?"
      onReset={() => setView('tree')}
      controls={
        <Segmented
          label="Tab"
          value={view}
          options={[
            { value: 'tree', label: 'Call Tree' },
            { value: 'bottom', label: 'Bottom-Up' },
            { value: 'log', label: 'Event Log' },
          ]}
          onChange={setView}
        />
      }
      result={VIEW_TEXT[view]}
      details={[
        {
          label: 'So liest du das',
          content: (
            <p>
              Self: selbst gearbeitet. Total: mit allem darunter. Alles in ms, aus dem festen Beispiel berechnet. Alle Self Times zusammen ergeben{' '}
              {selfSum} ms, also die ganze Task.
            </p>
          ),
        },
      ]}
    >
      <table className="dtp-table">
        <caption className="sr-only">
          {view === 'tree' ? 'Call Tree' : view === 'bottom' ? 'Bottom-Up' : 'Event Log'} des Beispiels in Millisekunden
        </caption>
        <thead>
          <tr>
            {view === 'log' && <th scope="col">Start</th>}
            <th scope="col">Self</th>
            <th scope="col">Total</th>
            <th scope="col">Aktivität</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} data-top={view === 'bottom' && i === 0 ? '' : undefined}>
              {view === 'log' && <td>{r.start}</td>}
              <td>{r.self}</td>
              <td>{r.total}</td>
              <th scope="row" style={{ paddingLeft: `${4 + r.indent * 9}px` }}>
                <span className="dtp-dot" style={{ background: COLORS[r.name] }} aria-hidden="true" />
                {r.name}
              </th>
            </tr>
          ))}
        </tbody>
      </table>
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wer blockiert? Funktionskette mit User Timing messen                                    */
/* ------------------------------------------------------------------------------------------ */

const CHAIN = [
  { name: 'parseData', ms: 30 },
  { name: 'filterItems', ms: 40 },
  { name: 'sortItems', ms: 90 },
  { name: 'renderList', ms: 60 },
] as const;

type Len = '2' | '3' | '4';
const PREFIX = 'wer-blockiert:';

/** Fester Busy-Loop: blockiert den Hauptthread für ms Millisekunden */
function busy(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    /* absichtlich leer */
  }
}

function clearMine() {
  performance
    .getEntriesByType('mark')
    .filter((e) => e.name.startsWith(PREFIX))
    .forEach((e) => performance.clearMarks(e.name));
  performance
    .getEntriesByType('measure')
    .filter((e) => e.name.startsWith(PREFIX))
    .forEach((e) => performance.clearMeasures(e.name));
}

interface RunResult {
  len: Len;
  split: boolean;
  fns: { name: string; ms: number }[];
  total: number;
  longTasks: number | null;
}

const lastDuration = (name: string) => {
  const list = performance.getEntriesByName(name, 'measure');
  return list.length ? list[list.length - 1].duration : 0;
};

export function WerBlockiertPlayground() {
  const [len, setLen] = useState<Len>('3');
  const [split, setSplit] = useState(false);
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<RunResult | null>(null);
  const [ltSupported, setLtSupported] = useState<boolean | null>(null);
  const longEntries = useRef<PerformanceEntry[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const ok = typeof PerformanceObserver !== 'undefined' && !!PerformanceObserver.supportedEntryTypes?.includes('longtask');
    setLtSupported(ok);
    let po: PerformanceObserver | undefined;
    if (ok) {
      po = new PerformanceObserver((list) => {
        longEntries.current.push(...list.getEntries());
      });
      po.observe({ type: 'longtask' });
    }
    const pending = timers.current;
    return () => {
      po?.disconnect();
      pending.forEach((t) => window.clearTimeout(t));
      clearMine();
    };
  }, []);

  const chain = CHAIN.slice(0, Number(len));
  const planned = chain.reduce((s, c) => s + c.ms, 0);

  const run = () => {
    if (running) return;
    setRunning(true);
    setRes(null);
    clearMine();
    longEntries.current = [];
    const runLen = len;
    const runSplit = split;
    const fns = CHAIN.slice(0, Number(runLen));
    let t0 = 0;

    const doStep = (i: number) => {
      const fn = fns[i];
      performance.mark(`${PREFIX}${fn.name}:start`);
      busy(fn.ms);
      performance.measure(`${PREFIX}${fn.name}`, `${PREFIX}${fn.name}:start`);
    };

    const finish = () => {
      performance.measure(`${PREFIX}handleClick`, `${PREFIX}start`);
      // Der Observer meldet asynchron: kurz warten, dann auswerten
      timers.current.push(
        window.setTimeout(() => {
          const mine = longEntries.current.filter((e) => e.startTime >= t0 - 1);
          setRes({
            len: runLen,
            split: runSplit,
            fns: fns.map((fn) => ({ name: fn.name, ms: lastDuration(`${PREFIX}${fn.name}`) })),
            total: lastDuration(`${PREFIX}handleClick`),
            longTasks: ltSupported ? mine.length : null,
          });
          setRunning(false);
        }, 300),
      );
    };

    const begin = () => {
      t0 = performance.now();
      performance.mark(`${PREFIX}start`);
      if (!runSplit) {
        // Alles in einer Task
        fns.forEach((_, i) => doStep(i));
        finish();
        return;
      }
      // Jede Funktion in einer eigenen Task
      let i = 0;
      const next = () => {
        doStep(i);
        i++;
        if (i < fns.length) timers.current.push(window.setTimeout(next, 0));
        else finish();
      };
      next();
    };
    // Erst nach dem Neuzeichnen starten, damit der Klick selbst nicht mitzählt
    timers.current.push(window.setTimeout(begin, 50));
  };

  const fresh = res && res.len === len && res.split === split ? res : null;
  const maxMs = Math.max(...CHAIN.map((c) => c.ms)) * 1.15;
  const longNames = chain.filter((c) => c.ms > LONG).map((c) => c.name);
  const expectedLong = split ? chain.filter((c) => c.ms > LONG).length : planned > LONG ? 1 : 0;

  const computed: ComputedValue[] = fresh
    ? [
        {
          label: 'Long Tasks laut PerformanceObserver',
          value: fresh.longTasks === null ? 'nicht unterstützt' : `${fresh.longTasks} (erwartet ${expectedLong})`,
        },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Wer blockiert?"
        task={<p>Starte die Kette. Jede Funktion stoppt ihre Zeit mit performance.mark und measure.</p>}
        onReset={() => {
          setLen('3');
          setSplit(false);
          setRes(null);
        }}
        controls={
          <>
            <div className="dtp-row">
              <Segmented
                label="Funktionen"
                value={len}
                options={[
                  { value: '2', label: '2' },
                  { value: '3', label: '3' },
                  { value: '4', label: '4' },
                ]}
                onChange={(v) => {
                  setLen(v);
                  setRes(null);
                }}
              />
              <button type="button" className="btn btn-primary dtp-btn" onClick={run} disabled={running}>
                {running ? 'Läuft …' : `Starten (${planned} ms)`}
              </button>
            </div>
            <Toggle
              label="Jede Funktion in eigener Task"
              checked={split}
              onChange={(v) => {
                setSplit(v);
                setRes(null);
              }}
            />
          </>
        }
        preview={
          <div className="dtp-chain" role="table" aria-label="Gemessene Dauer pro Funktion in Millisekunden">
            {chain.map((c, i) => {
              const m = fresh?.fns[i]?.ms ?? null;
              const v = m ?? c.ms;
              return (
                <div className="dtp-chain-row" role="row" key={c.name} data-measured={m !== null ? '' : undefined}>
                  <span className="dtp-chain-name" role="rowheader">
                    {c.name}
                  </span>
                  <span className="dtp-chain-track" role="cell" aria-label={m !== null ? `gemessen ${fmt(m)} ms` : `geplant ${c.ms} ms`}>
                    <span className="dtp-chain-bar" data-long={c.ms > LONG ? '' : undefined} style={{ width: `${(Math.min(v, maxMs) / maxMs) * 100}%` }} />
                  </span>
                  <span className="dtp-chain-ms" role="cell">
                    {m !== null ? `${fmt(m)} ms` : `${c.ms} ms geplant`}
                  </span>
                </div>
              );
            })}
          </div>
        }
        computed={computed}
        result={
          fresh ? (
            <p>
              {fresh.split
                ? chain.some((c) => c.ms > LONG)
                  ? `${fmt(fresh.total)} ms mit Pausen, dazwischen kommen Klicks dran. ${longNames.join(' und ')} ${longNames.length > 1 ? 'bleiben' : 'bleibt'} über 50 ms.`
                  : `${fmt(fresh.total)} ms mit Pausen. Jede Task bleibt unter 50 ms, dazwischen kommen Klicks dran.`
                : `Eine Task, ${fmt(fresh.total)} ms. So lange wartet jeder Klick: ein Long Task.`}
            </p>
          ) : (
            <p>Noch keine Messung. Der Start blockiert die Seite kurz, höchstens {planned} ms.</p>
          )
        }
        note={
          ltSupported === false
            ? 'So liest du das: grau = geplant, farbig = gemessen, rot = über 50 ms. Long Tasks meldet nur Chromium, dein Browser liefert keine Zahl.'
            : 'So liest du das: grau = geplant, farbig = auf diesem Gerät gemessen, rot = über 50 ms. Im Panel: Timings-Track.'
        }
      />
    </Mini>
  );
}
