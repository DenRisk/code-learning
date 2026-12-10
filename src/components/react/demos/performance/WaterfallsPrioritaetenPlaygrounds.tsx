'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/waterfalls-prioritaeten.css';

/*
 * Drei kleine Playgrounds für performance/waterfalls-prioritaeten.
 * 1. Wasserfall-Modell: reine Rechnung mit fester RTT und festen Ladezeiten (vereinfachtes Modell).
 * 2. Nacheinander gegen parallel: echte fetch()-Aufrufe auf drei kleine Dateien dieser Seite,
 *    Zeiten aus Resource Timing (PerformanceObserver), auf diesem Gerät gemessen.
 * 3. Welche Priorität? Reines Nachschlagen in der Tabelle von web.dev (nur Chromium).
 */

const fmtMs = (n: number) => `${Math.round(n).toLocaleString('de-DE')} ms`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="wfp-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Wasserfall-Modell                                                                       */
/* ------------------------------------------------------------------------------------------ */

type ChainMode = 'seq' | 'all' | 'early';

interface Bar {
  label: string;
  start: number;
  /** Wartezeit bis zum ersten Byte (eine RTT im Modell) oder 0 bei CPU-Arbeit */
  wait: number;
  /** Download oder, bei kind 'cpu', Ausführung */
  work: number;
  kind: 'net' | 'cpu';
}

// Feste Werte des Modells in ms
const DL = { html: 20, js: 60, json: 10, img: 80 };
const EXEC = 50;

/** Vereinfachtes Modell: Verbindung steht schon, jede Anfrage kostet eine RTT plus Download, beliebig viele parallel */
function chainModel(mode: ChainMode, rtt: number): Bar[] {
  const html: Bar = { label: 'index.html', start: 0, wait: rtt, work: DL.html, kind: 'net' };
  const htmlEnd = rtt + DL.html;
  const js: Bar = { label: 'app.js', start: htmlEnd, wait: rtt, work: DL.js, kind: 'net' };
  const jsEnd = htmlEnd + rtt + DL.js;
  const run: Bar = { label: 'JS ausführen', start: jsEnd, wait: 0, work: EXEC, kind: 'cpu' };
  const ready = jsEnd + EXEC;
  const json = (label: string, start: number): Bar => ({ label, start, wait: rtt, work: DL.json, kind: 'net' });
  const end = (b: Bar) => b.start + b.wait + b.work;

  if (mode === 'seq') {
    const user = json('user.json', ready);
    const products = json('products.json', end(user));
    const hero: Bar = { label: 'hero.jpg', start: end(products), wait: rtt, work: DL.img, kind: 'net' };
    return [html, js, run, user, products, hero];
  }
  if (mode === 'all') {
    const user = json('user.json', ready);
    const products = json('products.json', ready);
    const hero: Bar = { label: 'hero.jpg', start: end(products), wait: rtt, work: DL.img, kind: 'net' };
    return [html, js, run, user, products, hero];
  }
  // early: preload im HTML, die Daten laden parallel zu app.js
  const user = json('user.json', htmlEnd);
  const products = json('products.json', htmlEnd);
  const heroStart = Math.max(ready, end(products));
  const hero: Bar = { label: 'hero.jpg', start: heroStart, wait: rtt, work: DL.img, kind: 'net' };
  return [html, js, run, user, products, hero];
}

const barEnd = (b: Bar) => b.start + b.wait + b.work;
const total = (bars: Bar[]) => Math.max(...bars.map(barEnd));
// Rundreisen auf dem längsten Pfad, im Modell fest
const LEVELS: Record<ChainMode, number> = { seq: 5, all: 4, early: 3 };

export function WaterfallModelPlayground() {
  const [mode, setMode] = useState<ChainMode>('seq');
  const [rtt, setRtt] = useState(100);

  const bars = chainModel(mode, rtt);
  const t = total(bars);
  const scale = total(chainModel('seq', rtt));
  const saved = scale - t;
  const pct = (n: number) => `${(n / scale) * 100}%`;

  return (
    <Mini>
      <Playground
        title="Was eine Ebene kostet"
        task={<p>Berechnet, nicht gemessen: Was spart jede Variante bei welcher RTT?</p>}
        onReset={() => {
          setMode('seq');
          setRtt(100);
        }}
        controls={
          <>
            <Segmented
              label="Daten laden"
              value={mode}
              options={[
                { value: 'seq', label: 'await' },
                { value: 'all', label: 'Promise.all' },
                { value: 'early', label: 'preload' },
              ]}
              onChange={setMode}
            />
            <Slider label="RTT" value={rtt} min={20} max={400} step={20} unit=" ms" onChange={setRtt} />
          </>
        }
        preview={
          <div className="wfp-box">
            <ol className="wfp-rows" aria-label={`Wasserfall im Modell, Gesamtzeit ${Math.round(t)} Millisekunden`}>
              {bars.map((b) => (
                <li key={b.label} className="wfp-row">
                  <span className="wfp-label">{b.label}</span>
                  <span className="wfp-track" aria-hidden="true">
                    {b.wait > 0 && <span className="wfp-wait" style={{ left: pct(b.start), width: pct(b.wait) }} />}
                    <span
                      className={b.kind === 'cpu' ? 'wfp-cpu' : 'wfp-dl'}
                      style={{ left: pct(b.start + b.wait), width: pct(b.work) }}
                    />
                    <span className="wfp-total-line" style={{ left: pct(t) }} />
                  </span>
                  <span className="wfp-sr">
                    {b.kind === 'cpu'
                      ? `läuft von ${Math.round(b.start)} bis ${Math.round(barEnd(b))} ms`
                      : `startet bei ${Math.round(b.start)} ms, fertig bei ${Math.round(barEnd(b))} ms`}
                  </span>
                </li>
              ))}
            </ol>
            <p className="wfp-legend">
              <span className="wfp-key wfp-key-wait" aria-hidden="true" /> Warten (RTT){' '}
              <span className="wfp-key wfp-key-dl" aria-hidden="true" /> Download{' '}
              <span className="wfp-key wfp-key-cpu" aria-hidden="true" /> Ausführen
            </p>
          </div>
        }
        result={
          <>
            <dl className="wfp-stats" aria-label="Im Modell berechnet">
              <div>
                <dt>Gesamt</dt>
                <dd>{fmtMs(t)}</dd>
              </div>
              <div>
                <dt>Ebenen</dt>
                <dd>{LEVELS[mode]}</dd>
              </div>
              <div>
                <dt>gespart</dt>
                <dd>{fmtMs(saved)}</dd>
              </div>
            </dl>
            <p>
              {mode === 'seq' && 'Jedes await wartet auf die vorige Antwort: fünf volle RTTs hintereinander.'}
              {mode === 'all' &&
                'Beide Daten-Requests starten gleichzeitig. Eine Ebene fällt weg: eine RTT plus Download.'}
              {mode === 'early' && 'Das HTML nennt die Daten. Sie laden, während app.js noch unterwegs ist.'}
            </p>
          </>
        }
        note={
          <>
            Vereinfachtes Modell: Verbindung steht, je Request eine RTT plus feste Downloadzeit, unbegrenzt parallel, JS{' '}
            {EXEC} ms.
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Nacheinander gegen parallel, echt gemessen                                              */
/* ------------------------------------------------------------------------------------------ */

type FetchMode = 'seq' | 'all';
const FILES = ['a.json', 'b.json', 'c.json'];

interface Span {
  file: string;
  start: number;
  end: number;
  /** true, wenn der Wert aus Resource Timing stammt, false bei Rückfall auf performance.now() */
  timing: boolean;
}
interface Run {
  total: number;
  sum: number;
  spans: Span[];
}

async function getText(url: string) {
  const res = await fetch(url, { cache: 'no-store' });
  return res.text();
}

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

async function measure(mode: FetchMode): Promise<Run> {
  const base = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/waterfalls-prioritaeten/`;
  // Neuer Query-Parameter bei jedem Lauf: nichts kommt aus dem Cache
  const tag = Date.now().toString(36);
  const urls = FILES.map((f) => new URL(`${base}${f}?v=${tag}`, window.location.href).href);
  const entries = new Map<string, PerformanceResourceTiming>();
  const fallback = new Map<string, { start: number; end: number }>();

  // Observer statt getEntriesByType: Er bekommt Einträge auch, wenn der Puffer der Seite voll ist
  let po: PerformanceObserver | null = null;
  if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('resource')) {
    po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (urls.includes(e.name)) entries.set(e.name, e as PerformanceResourceTiming);
    });
    po.observe({ type: 'resource' });
  }

  const one = async (u: string) => {
    const start = performance.now();
    await getText(u);
    fallback.set(u, { start, end: performance.now() });
  };

  const t0 = performance.now();
  if (mode === 'seq') {
    for (const u of urls) await one(u);
  } else {
    await Promise.all(urls.map(one));
  }
  const t1 = performance.now();

  // Einträge kommen asynchron: kurz warten, höchstens etwa 1 s
  for (let i = 0; i < 20 && po && entries.size < urls.length; i++) await wait(50);
  po?.disconnect();

  const spans: Span[] = urls.map((u, i) => {
    const e = entries.get(u);
    const f = fallback.get(u)!;
    return e
      ? { file: FILES[i], start: e.startTime - t0, end: e.responseEnd - t0, timing: true }
      : { file: FILES[i], start: f.start - t0, end: f.end - t0, timing: false };
  });
  return { total: t1 - t0, sum: spans.reduce((s, x) => s + (x.end - x.start), 0), spans };
}

export function FetchParallelPlayground() {
  const [mode, setMode] = useState<FetchMode>('seq');
  const [runs, setRuns] = useState<Partial<Record<FetchMode, Run>>>({});
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    // Im Strict Mode läuft der Effect zweimal: beim zweiten Einhängen wieder auf true setzen
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const start = async () => {
    setBusy(true);
    try {
      const r = await measure(mode);
      if (alive.current) setRuns((prev) => ({ ...prev, [mode]: r }));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const run = runs[mode];
  const scale = run ? Math.max(run.total, ...run.spans.map((s) => s.end), 1) : 1;
  const pct = (n: number) => `${(Math.max(0, n) / scale) * 100}%`;
  const fromTiming = run ? run.spans.every((s) => s.timing) : true;

  const code =
    mode === 'seq' ? 'for (const u of urls) await fetch(u);' : 'await Promise.all(urls.map((u) => fetch(u)));';

  return (
    <Mini>
      <Playground
        title="Nacheinander oder parallel?"
        task={<p>Drei echte Dateien, jedes Mal frisch geladen. Vergleiche beide Varianten.</p>}
        onReset={() => {
          setMode('seq');
          setRuns({});
        }}
        controls={
          <>
            <Segmented
              label="Laden"
              value={mode}
              options={[
                { value: 'seq', label: 'nacheinander' },
                { value: 'all', label: 'parallel' },
              ]}
              onChange={setMode}
            />
            <button type="button" className="btn btn-primary wfp-run" onClick={start} disabled={busy}>
              {busy ? 'Lädt …' : 'Laden und messen'}
            </button>
          </>
        }
        preview={
          <div className="wfp-box">
            {run ? (
              <ol className="wfp-rows" aria-label="Gemessene Requests">
                {run.spans.map((s) => (
                  <li key={s.file} className="wfp-row">
                    <span className="wfp-label">{s.file}</span>
                    <span className="wfp-track" aria-hidden="true">
                      <span className="wfp-dl" style={{ left: pct(s.start), width: pct(s.end - s.start) }} />
                    </span>
                    <span className="wfp-ms">{fmtMs(s.end - s.start)}</span>
                    <span className="wfp-sr">
                      startet bei {Math.round(s.start)} ms, fertig bei {Math.round(s.end)} ms
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="wfp-wait-msg">Noch nicht gemessen. Drück „Laden und messen“.</p>
            )}
            <pre className="wfp-code">{code}</pre>
          </div>
        }
        result={
          run ? (
            <>
              <dl className="wfp-stats" aria-label="Auf diesem Gerät gemessen">
                <div>
                  <dt>Gesamtzeit</dt>
                  <dd>{fmtMs(run.total)}</dd>
                </div>
                <div>
                  <dt>Summe der Requests</dt>
                  <dd>{fmtMs(run.sum)}</dd>
                </div>
              </dl>
              <p>
                {mode === 'seq'
                  ? 'Die Balken liegen hintereinander. Die Gesamtzeit ist mindestens die Summe.'
                  : run.total < run.sum
                    ? 'Die Balken überlappen. Die Gesamtzeit ist kleiner als die Summe.'
                    : 'Lokal sind die Dateien so schnell da, dass sich kaum etwas überschneidet. Miss noch einmal.'}
                {runs.seq && runs.all && ` Nacheinander: ${fmtMs(runs.seq.total)}, parallel: ${fmtMs(runs.all.total)}.`}
              </p>
            </>
          ) : (
            <p>Noch kein Ergebnis.</p>
          )
        }
        note={
          <>
            Auf diesem Gerät gemessen (Resource Timing). Die Dateien kommen vom Server dieser Seite, die RTT ist oft
            kurz. Im Mobilfunknetz kostet jede Stufe eine volle RTT.
            {!fromTiming &&
              ' Dein Browser hat keine Resource-Timing-Einträge geliefert, die Zeiten stammen aus performance.now().'}
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Welche Priorität?                                                                       */
/* ------------------------------------------------------------------------------------------ */

const LEVEL_NAMES = ['Highest', 'High', 'Medium', 'Low', 'Lowest'] as const;
type Level = 0 | 1 | 2 | 3 | 4;
type Fp = 'auto' | 'high' | 'low';

interface PrioRow {
  id: string;
  label: string;
  code: string;
  /** Priorität bei auto, high, low. null = laut web.dev keine Wirkung angegeben */
  auto: Level;
  high: Level | null;
  low: Level | null;
  note?: string;
}

// Quelle: web.dev, „Optimize resource loading with the Fetch Priority API“ (beide Tabellen). Nur Chromium.
const ROWS: PrioRow[] = [
  { id: 'doc', label: 'HTML-Dokument', code: '<!-- die Seite selbst -->', auto: 0, high: null, low: null },
  {
    id: 'css-early',
    label: 'CSS früh im head',
    code: '<link rel="stylesheet" href="app.css">',
    auto: 0,
    high: 0,
    low: 1,
  },
  {
    id: 'css-late',
    label: 'CSS spät im body',
    code: '<link rel="stylesheet" href="late.css">',
    auto: 2,
    high: 1,
    low: 3,
  },
  {
    id: 'css-media',
    label: 'CSS mit nicht passendem media',
    code: '<link rel="stylesheet" href="print.css" media="print">',
    auto: 4,
    high: 1,
    low: 4,
    note: 'Der Preload Scanner lädt sie nicht. Laut web.dev kommt sie auch mit high sehr spät.',
  },
  { id: 'font', label: 'Font aus CSS', code: '@font-face { src: url(brand.woff2); }', auto: 0, high: null, low: null },
  {
    id: 'font-preload',
    label: 'Font per preload',
    code: '<link rel="preload" href="brand.woff2" as="font" crossorigin>',
    auto: 1,
    high: 1,
    low: 3,
  },
  {
    id: 'js-early',
    label: 'Skript früh (blockierend)',
    code: '<script src="app.js"></script>',
    auto: 1,
    high: 1,
    low: 3,
  },
  {
    id: 'js-late',
    label: 'Skript spät im body',
    code: '<script src="widget.js"></script> <!-- nach einem Bild -->',
    auto: 2,
    high: 1,
    low: 3,
  },
  {
    id: 'js-async',
    label: 'async- oder defer-Skript',
    code: '<script src="app.js" defer></script>',
    auto: 3,
    high: 1,
    low: 3,
  },
  {
    id: 'img-vp',
    label: 'Bild im Viewport (nach Layout)',
    code: '<img src="hero.jpg" alt="…">',
    auto: 1,
    high: 1,
    low: 3,
    note: 'Bilder starten mit Low. Beim Layout hebt Chrome Bilder im Viewport auf High.',
  },
  {
    id: 'img-big',
    label: 'eines der ersten 5 großen Bilder',
    code: '<img src="teaser.jpg" width="400" height="300" alt="…">',
    auto: 2,
    high: 1,
    low: 3,
    note: 'Groß heißt laut web.dev über 10.000 px². Medium gilt seit Chrome 117.',
  },
  { id: 'img', label: 'anderes Bild', code: '<img src="footer.jpg" alt="…">', auto: 3, high: 1, low: 3 },
  { id: 'fetch', label: 'fetch()', code: "fetch('/api/products')", auto: 1, high: 1, low: 3 },
  { id: 'prefetch', label: 'prefetch', code: '<link rel="prefetch" href="next.js">', auto: 4, high: null, low: null },
];

const fpAttr = (row: PrioRow, fp: Fp) => {
  if (fp === 'auto') return row.code;
  if (row.id === 'fetch') return `fetch('/api/products', { priority: '${fp}' })`;
  return row.code.replace(/^<(\w+)/, `<$1 fetchpriority="${fp}"`);
};

export function PriorityLookupPlayground() {
  const [id, setId] = useState('img');
  const [fp, setFp] = useState<Fp>('auto');
  const row = ROWS.find((r) => r.id === id)!;
  const effective = fp === 'auto' ? row.auto : row[fp];
  const level: Level = effective ?? row.auto;
  const noEffect = fp !== 'auto' && effective === null;
  const canAttr = !['doc', 'font'].includes(row.id);
  const diff = level - row.auto;

  return (
    <Mini>
      <Playground
        title="Welche Priorität?"
        task={
          <p>Wähl eine Ressource und schau nach, welche Priorität Chromium ihr gibt. Nachgeschlagen, nicht gemessen.</p>
        }
        onReset={() => {
          setId('img');
          setFp('auto');
        }}
        controls={
          <>
            <Select
              label="Ressource"
              value={id}
              options={ROWS.map((r) => ({ value: r.id, label: r.label }))}
              onChange={(v) => {
                setId(v);
                if (['doc', 'font'].includes(v)) setFp('auto');
              }}
            />
            <Segmented
              label="fetchpriority"
              value={canAttr ? fp : 'auto'}
              options={[
                { value: 'auto', label: 'auto' },
                { value: 'high', label: 'high' },
                { value: 'low', label: 'low' },
              ]}
              onChange={(v) => setFp(canAttr ? v : 'auto')}
            />
          </>
        }
        preview={
          <div className="wfp-box">
            <pre className="wfp-code">{fpAttr(row, canAttr ? fp : 'auto')}</pre>
            <ol className="wfp-scale" aria-label="Prioritätsstufen in der Priority-Spalte der DevTools">
              {LEVEL_NAMES.map((name, i) => (
                <li
                  key={name}
                  className="wfp-step"
                  data-on={i === level ? '' : undefined}
                  data-was={diff !== 0 && i === row.auto ? '' : undefined}
                  aria-current={i === level ? 'true' : undefined}
                >
                  {name}
                  {diff !== 0 && i === row.auto && <span className="wfp-sr"> (ohne fetchpriority)</span>}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <>
            <dl className="wfp-stats" aria-label="Nachgeschlagen bei web.dev">
              <div>
                <dt>Priority-Spalte</dt>
                <dd>{LEVEL_NAMES[level]}</dd>
              </div>
              <div>
                <dt>Ohne fetchpriority</dt>
                <dd>{LEVEL_NAMES[row.auto]}</dd>
              </div>
            </dl>
            <p>
              {!canAttr
                ? 'Hier gibt es kein Element, an dem fetchpriority stehen könnte.'
                : noEffect
                  ? 'Für diese Ressource nennt web.dev keine Wirkung von fetchpriority.'
                  : diff < 0
                    ? `fetchpriority="high" hebt sie um ${-diff} Stufe${diff === -1 ? '' : 'n'}.`
                    : diff > 0
                      ? `fetchpriority="low" senkt sie um ${diff} Stufe${diff === 1 ? '' : 'n'}.`
                      : fp === 'auto'
                        ? 'Das ist die Standardpriorität.'
                        : `Die Stufe bleibt gleich: Laut web.dev ändert fetchpriority="${fp}" hier nichts.`}{' '}
              {row.note}
            </p>
          </>
        }
        note={
          <>
            Quelle: Tabellen in „Optimize resource loading with the Fetch Priority API“ auf web.dev. Gilt nur für
            Chromium und kann sich ändern.
          </>
        }
      />
    </Mini>
  );
}
