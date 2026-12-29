'use client';

import { memo, useDeferredValue, useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-concurrent-rendering.css';

// Drei Demos zur Lektion „Concurrent Rendering“. Echtes React, nur die Zeilen sind künstlich langsam.
// Zum Messen schreiben Komponenten beim Rendern in ein Objekt außerhalb von React. Das ist unrein und nur
// für die Anzeige erlaubt. In den State kommen die Werte erst nach dem Commit: Ein Setter mittendrin wäre
// ein dringendes Update und würde den Render im Hintergrund selbst unterbrechen.

/** Belegt den Hauptthread, damit eine Zeile künstlich langsam ist */
function waste(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end);
}

/**
 * Ändert das Feld wie ein echter Tastendruck. Der Weg über das Ereignis zählt: Ein Setter direkt im Timer
 * hätte eine andere Priorität und würde einen Render im Hintergrund nicht unterbrechen.
 */
function typeInto(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

const ms = (value: number) => `${Math.round(value)} ms`;

/* ---------- 1. Suchfeld über einer langsamen Liste ---------- */

type Mode = 'direct' | 'transition' | 'deferred';

const MODES: readonly { value: Mode; label: string }[] = [
  { value: 'direct', label: 'Direkt' },
  { value: 'transition', label: 'Transition' },
  { value: 'deferred', label: 'Deferred' },
];

const NAMES = ['Keyboard', 'Mouse', 'Monitor', 'Headset', 'Webcam', 'Mousepad'];
const PRODUCTS = Array.from({ length: 48 }, (_, i) => `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`);
const ROW_MS = 4;
const VISIBLE = 6;

interface SearchLog {
  started: number;
  done: number;
  lastStart: number;
  /** Zeitpunkt der ältesten Eingabe, die das Feld noch nicht zeigt */
  since: number | null;
  longest: number;
  /** Buchstaben, die der Knopf noch tippt */
  left: number;
}

const newSearchLog = (): SearchLog => ({ started: 0, done: 0, lastStart: 0, since: null, longest: 0, left: 0 });

function ProductRow({ name, show, slow }: { name: string; show: boolean; slow: boolean }) {
  if (slow) waste(ROW_MS);
  return show ? <li>{name}</li> : null;
}

const SlowList = memo(function SlowList({ query, log }: { query: string; log: SearchLog }) {
  const now = performance.now();
  // StrictMode ruft in der Entwicklung sofort ein zweites Mal auf, das zählt nicht als neuer Render
  if (query !== '') {
    if (now - log.lastStart > 1.5) log.started++;
    log.lastStart = now;
  }

  useEffect(() => {
    if (query !== '') log.done++;
  }, [query, log]);

  const hits = PRODUCTS.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  const visible = new Set(hits.slice(0, VISIBLE));
  return (
    <>
      <p className="rcr-count">
        {hits.length} Treffer {query ? <>für „{query}“</> : 'ohne Suche'}
      </p>
      <ul className="rcr-list">
        {PRODUCTS.map((name) => (
          <ProductRow key={name} name={name} show={visible.has(name)} slow={query !== ''} />
        ))}
      </ul>
    </>
  );
});

interface SearchStats {
  longest: number;
  started: number;
  done: number;
}

function Search({ mode, onStats }: { mode: Mode; onStats: (stats: SearchStats) => void }) {
  const [log] = useState(newSearchLog);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [, startTransition] = useTransition();
  const deferredQuery = useDeferredValue(query);
  const input = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  /** Geplanter Zeitpunkt, solange der Knopf tippt. Bei echten Eingaben null. */
  const planned = useRef<number | null>(null);
  const shown = mode === 'direct' ? query : mode === 'transition' ? filter : deferredQuery;
  const isStale = shown !== query;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function handleInput(value: string, at: number) {
    log.since ??= at;
    setQuery(value);
    if (mode === 'transition') startTransition(() => setFilter(value));
  }

  // Direkt nach dem Commit zeigt das Feld den neuen Text
  useLayoutEffect(() => {
    if (log.since === null) return;
    log.longest = Math.max(log.longest, performance.now() - log.since);
    log.since = null;
  }, [query, log]);

  // Erst wenn alles fertig ist, wandern die Messwerte in die Anzeige
  useEffect(() => {
    if (query !== '' && !isStale && log.left === 0) onStats({ longest: log.longest, started: log.started, done: log.done });
  }, [query, isStale, log, onStats]);

  function autoType() {
    timers.current.forEach(clearTimeout);
    if (input.current?.value === 'mouse') typeInto(input.current, '');
    Object.assign(log, newSearchLog(), { left: 5 });
    const start = performance.now();
    timers.current = [...'mouse'].map((_, i) =>
      window.setTimeout(() => {
        if (!input.current) return;
        log.left--;
        planned.current = start + i * 130;
        typeInto(input.current, 'mouse'.slice(0, i + 1));
        planned.current = null;
      }, i * 130),
    );
  }

  const id = `rcr-search-${mode}`;
  return (
    <div className="rcr-search">
      <div className="rcr-row">
        <label htmlFor={id}>Suche</label>
        <input
          ref={input}
          id={id}
          className="rcr-input"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
          value={query}
          onChange={(e) => {
            if (planned.current === null) {
              timers.current.forEach(clearTimeout);
              log.left = 0;
            }
            handleInput(e.target.value, planned.current ?? e.timeStamp);
          }}
        />
        <button type="button" className="rcr-btn" onClick={autoType}>
          „mouse“ tippen
        </button>
      </div>
      <div className="rcr-results" data-stale={isStale}>
        <SlowList query={shown} log={log} />
      </div>
    </div>
  );
}

const SEARCH_CODE: Record<Mode, string> = {
  direct: `const [query, setQuery] = useState('');

<input value={query}
  onChange={(e) => setQuery(e.target.value)} />
<SlowList query={query} />`,
  transition: `const [query, setQuery] = useState('');
const [filter, setFilter] = useState('');
const [isPending, startTransition] = useTransition();

function handleChange(value: string) {
  setQuery(value);
  startTransition(() => setFilter(value));
}

<input value={query}
  onChange={(e) => handleChange(e.target.value)} />
<SlowList query={filter} /> // mit memo`,
  deferred: `const [query, setQuery] = useState('');
const deferredQuery = useDeferredValue(query);

<input value={query}
  onChange={(e) => setQuery(e.target.value)} />
<SlowList query={deferredQuery} /> // mit memo`,
};

export function TippenDemo() {
  const [mode, setMode] = useState<Mode>('direct');
  const [run, setRun] = useState(0);
  const [stats, setStats] = useState<SearchStats | null>(null);
  const dropped = stats ? stats.started - stats.done : 0;
  return (
    <MiniPlayground
      title="Suchfeld und lange Liste"
      task="Lass „mouse“ tippen, in allen drei Varianten. Achte darauf, wann die Buchstaben im Feld erscheinen."
      onReset={() => {
        setRun(run + 1);
        setStats(null);
      }}
      controls={
        <Segmented
          label="So bekommt die Liste den Suchtext"
          value={mode}
          options={MODES}
          onChange={(value) => {
            setMode(value);
            setStats(null);
          }}
        />
      }
      result={
        !stats ? (
          <>Jede der {PRODUCTS.length} Zeilen ist beim Suchen künstlich langsam.</>
        ) : mode === 'direct' ? (
          <>Das Feld musste warten, bis die Liste fertig war.</>
        ) : dropped > 0 ? (
          <>Das Feld ging vor. Überholte Listen hat React verworfen.</>
        ) : (
          <>Das Feld ging vor. Die Liste kam danach im Hintergrund.</>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={SEARCH_CODE[mode]} label="Gekürzter Code der Variante" /> },
        {
          label: 'Messung',
          content: <p>Gemessen wird in deinem Browser: von der Eingabe bis zu dem Moment, in dem React das Feld geändert hat. Angezeigt wird der längste Wert.</p>,
        },
      ]}
    >
      <Search key={`${mode}-${run}`} mode={mode} onStats={setStats} />
      <Facts
        items={[
          { label: 'Längste Wartezeit des Felds', value: stats ? ms(stats.longest) : '–' },
          { label: 'Listen begonnen / fertig', value: stats ? `${stats.started} / ${stats.done}` : '–' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Tabs wechseln und abbrechen ---------- */

type Tab = 'Info' | 'Reviews' | 'Versand';
const TABS: readonly Tab[] = ['Info', 'Reviews', 'Versand'];
const REVIEWS = Array.from({ length: 40 }, (_, i) => i);
const REVIEW_MS = 12;

interface Entry {
  at: number;
  text: string;
}
interface TabLog {
  start: number;
  entries: Entry[];
  /** Begonnener Render, der noch nicht im DOM ist */
  open: Tab | null;
  lastStart: number;
}

const newTabLog = (): TabLog => ({ start: 0, entries: [], open: null, lastStart: 0 });

function note(log: TabLog, text: string) {
  log.entries.push({ at: performance.now() - log.start, text });
}

function dropOpen(log: TabLog) {
  if (log.open) note(log, `Render von ${log.open} verworfen`);
  log.open = null;
}

function ReviewRow({ index }: { index: number }) {
  waste(REVIEW_MS);
  return index < 2 ? <li>{index === 0 ? 'Tippt sich gut.' : 'Kam schnell an.'}</li> : null;
}

const TabPanel = memo(function TabPanel({ tab, log }: { tab: Tab; log: TabLog }) {
  const now = performance.now();
  if (log.start > 0 && now - log.lastStart > 1.5) {
    dropOpen(log);
    note(log, `Render von ${tab} beginnt`);
    log.open = tab;
  }
  log.lastStart = now;

  useEffect(() => {
    if (log.open !== tab) return;
    log.open = null;
    note(log, `${tab} ist im DOM`);
  }, [tab, log]);

  if (tab === 'Info') return <p>Keyboard, 49,99 €</p>;
  if (tab === 'Versand') return <p>In zwei Tagen bei dir.</p>;
  return (
    <ul>
      {REVIEWS.map((index) => (
        <ReviewRow key={index} index={index} />
      ))}
    </ul>
  );
});

function Tabs({ background, onLog }: { background: boolean; onLog: (entries: Entry[]) => void }) {
  const [log] = useState(newTabLog);
  const [picked, setPicked] = useState<Tab>('Info');
  const [tab, setTab] = useState<Tab>('Info');
  const [isPending, startTransition] = useTransition();
  const timers = useRef<number[]>([]);
  const auto = useRef(0);
  const byTimer = useRef(false);
  const group = useRef<HTMLDivElement>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function choose(next: Tab) {
    note(log, `Klick auf ${next}`);
    setPicked(next);
    if (background) startTransition(() => setTab(next));
    else setTab(next);
  }

  function begin() {
    Object.assign(log, newTabLog(), { start: performance.now() });
  }

  useEffect(() => {
    if (isPending || auto.current > 0 || log.start === 0) return;
    // Zurück zum sichtbaren Tab: React verwirft, ohne etwas Neues zu rendern
    dropOpen(log);
    onLog([...log.entries]);
  }, [picked, tab, isPending, log, onLog]);

  function runAuto() {
    timers.current.forEach(clearTimeout);
    begin();
    auto.current = 2;
    timers.current = (['Reviews', 'Versand'] as const).map((next, i) =>
      window.setTimeout(() => {
        auto.current--;
        byTimer.current = true;
        // Echter Klick, damit React ihn wie eine Eingabe behandelt
        group.current?.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.click();
        byTimer.current = false;
      }, i * 150),
    );
  }

  return (
    <>
      <div ref={group} className="rcr-tabs" role="group" aria-label="Bereich wählen">
        {TABS.map((name) => (
          <button
            key={name}
            type="button"
            className="rcr-tab"
            data-tab={name}
            aria-pressed={picked === name}
            onClick={() => {
              if (!byTimer.current) {
                if (name === picked) return;
                timers.current.forEach(clearTimeout);
                auto.current = 0;
                if (!isPending) begin();
              }
              choose(name);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="rcr-panel" data-stale={isPending}>
        <TabPanel tab={tab} log={log} />
      </div>
      <button type="button" className="rcr-btn" onClick={runAuto}>
        Klickfolge: Reviews, dann Versand
      </button>
    </>
  );
}

const TABS_CODE = `const [picked, setPicked] = useState('Info');
const [tab, setTab] = useState('Info');
const [isPending, startTransition] = useTransition();

function choose(next: Tab) {
  setPicked(next); // dringend: der Knopf
  startTransition(() => {
    setTab(next); // darf warten: der Inhalt
  });
}

<TabPanel tab={tab} /> // mit memo`;

export function TabsDemo() {
  const [background, setBackground] = useState(true);
  const [run, setRun] = useState(0);
  const [entries, setEntries] = useState<Entry[]>([]);
  const dropped = entries.some((entry) => entry.text.endsWith('verworfen'));
  const restart = () => {
    setRun(run + 1);
    setEntries([]);
  };
  return (
    <MiniPlayground
      title="Einen Render abbrechen"
      task="Der Inhalt von „Reviews“ ist künstlich langsam. Starte die Klickfolge, einmal mit und einmal ohne Transition."
      onReset={restart}
      controls={
        <Toggle
          label="setTab in startTransition"
          checked={background}
          onChange={(value) => {
            setBackground(value);
            restart();
          }}
        />
      }
      result={
        entries.length === 0 ? (
          <>Die beiden Klicks folgen im Abstand von 150 ms.</>
        ) : dropped ? (
          <>React hat den unfertigen Render verworfen. Er war nie im DOM.</>
        ) : background ? (
          <>Nichts kam dazwischen, der Render lief bis zum Ende.</>
        ) : (
          <>Ohne Transition läuft der Render durch. Jeder Klick wartet so lange.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={TABS_CODE} label="Gekürzter Code mit Transition" /> }]}
    >
      <Tabs key={`${background}-${run}`} background={background} onLog={setEntries} />
      <ol className="rcr-log" aria-label="Protokoll">
        {entries.length === 0 && <li>Das Protokoll erscheint, sobald React fertig ist.</li>}
        {entries.slice(-6).map((entry, i) => (
          <li key={i}>
            <span className="rcr-time">{ms(entry.at)}</span> {entry.text}
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}

/* ---------- 3. Eine große oder vierzig kleine Komponenten ---------- */

const WORK_MS = 240;
type Parts = 1 | 40;

interface Block {
  from: number;
  length: number;
}
interface Slices {
  total: number;
  blocks: Block[];
}

function Piece({ duration }: { duration: number }) {
  waste(duration);
  return null;
}

const Work = memo(function Work({ job, parts }: { job: number; parts: Parts }) {
  if (job === 0) return null;
  return Array.from({ length: parts }, (_, i) => <Piece key={`${job}-${i}`} duration={WORK_MS / parts} />);
});

/** Meldet sich so oft wie möglich beim Hauptthread. Lücken zwischen zwei Meldungen sind Blockaden. */
function watchThread() {
  const channel = new MessageChannel();
  const ticks = [performance.now()];
  channel.port1.onmessage = () => {
    ticks.push(performance.now());
    channel.port2.postMessage(null);
  };
  channel.port2.postMessage(null);
  return (): Slices => {
    channel.port1.onmessage = null;
    channel.port1.close();
    ticks.push(performance.now());
    const first = ticks[0];
    const blocks: Block[] = [];
    ticks.forEach((tick, i) => {
      if (i > 0 && tick - ticks[i - 1] > 2) blocks.push({ from: ticks[i - 1] - first, length: tick - ticks[i - 1] });
    });
    return { total: ticks[ticks.length - 1] - first, blocks };
  };
}

function Bar({ label, slices }: { label: string; slices: Slices | undefined }) {
  const longest = slices ? Math.max(0, ...slices.blocks.map((block) => block.length)) : 0;
  return (
    <div className="rcr-bar">
      <p>
        <strong>{label}</strong> <span>{slices ? `längste Blockade ${ms(longest)}` : 'noch nicht gemessen'}</span>
      </p>
      <svg viewBox="0 0 300 26" preserveAspectRatio="none" aria-hidden="true">
        <rect className="rcr-free" x="0" y="0" width="300" height="26" />
        {slices?.blocks.map((block, i) => (
          <rect
            key={i}
            className="rcr-busy"
            x={(block.from / slices.total) * 300}
            y="3"
            width={Math.max(1, (block.length / slices.total) * 300 - 1.4)}
            height="20"
          />
        ))}
      </svg>
    </div>
  );
}

export function StueckeDemo() {
  const [job, setJob] = useState(0);
  const [parts, setParts] = useState<Parts>(1);
  const [results, setResults] = useState<Partial<Record<Parts, Slices>>>({});
  const [isPending, startTransition] = useTransition();
  const stop = useRef<(() => Slices) | null>(null);

  useEffect(() => {
    if (job === 0 || !stop.current) return;
    const slices = stop.current();
    stop.current = null;
    setResults((old) => ({ ...old, [parts]: slices }));
  }, [job, parts]);

  useEffect(
    () => () => {
      stop.current?.();
      stop.current = null;
    },
    [],
  );

  function run(next: Parts) {
    if (stop.current) return;
    stop.current = watchThread();
    startTransition(() => {
      setParts(next);
      setJob((old) => old + 1);
    });
  }

  const both = results[1] && results[40];
  return (
    <MiniPlayground
      title="Wo kann React unterbrechen?"
      task={`Beide Knöpfe starten in einer Transition gleich viel Arbeit, etwa ${WORK_MS} ms.`}
      onReset={() => {
        if (!stop.current) setResults({});
      }}
      result={
        both ? (
          <>Gleich viel Arbeit, aber nur zwischen den vielen kleinen Komponenten kommt der Browser zum Zug.</>
        ) : results[1] ? (
          <>Ein einziger Block. Eine Eingabe müsste bis zum Ende warten, trotz Transition.</>
        ) : results[40] ? (
          <>Viele kurze Stücke. In den Lücken kann der Browser Eingaben behandeln.</>
        ) : (
          <>Die Balken zeigen, wann der Hauptthread belegt war.</>
        )
      }
    >
      <div className="rcr-pair">
        <button type="button" className="rcr-btn" aria-disabled={isPending} onClick={() => run(1)}>
          1 Komponente
        </button>
        <button type="button" className="rcr-btn" aria-disabled={isPending} onClick={() => run(40)}>
          40 Komponenten
        </button>
      </div>
      <Bar label="1 Komponente:" slices={results[1]} />
      <Bar label="40 Komponenten:" slices={results[40]} />
      <Work job={job} parts={parts} />
    </MiniPlayground>
  );
}
