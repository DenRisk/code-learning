'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/third-party-skripte.css';

/*
 * Drei kleine Playgrounds für performance/third-party-skripte.
 * 1. Fassade: Poster und Button. Erst der Klick lädt eigene Stellvertreter-Dateien (gleiche Herkunft,
 *    public/demos/third-party-skripte/). Gemessen: Requests und Bytes aus Resource Timing, Start-Arbeit.
 * 2. Wann laden? Vereinfachtes Modell mit ausgedachten Zeiten: wann ein fremdes Skript lädt und läuft,
 *    relativ zu FCP, LCP und einem Klick.
 * 3. Wer gehört zu wem? Gruppiert die echten Resource-Timing-Einträge dieser Seite nach Herkunft oder Site.
 *    Dazu eine feste, ausgedachte Beispielliste mit .example-Hosts.
 * Keine Anfragen an fremde Server.
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const DIR = `${BASE}/demos/third-party-skripte/`;

const fmt = (n: number, digits = 0) =>
  (Math.round(n * 10 ** digits) / 10 ** digits || 0).toLocaleString('de-DE', { maximumFractionDigits: digits });
const ms = (n: number) => `${Math.round(n)} ms`;
const kb = (bytes: number) => `${fmt(bytes / 1024, 1)} kB`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="tps-mini">{children}</div>;
}

/** Bytes eines Eintrags: Body vor dem Entpacken, sonst transferSize */
const bodyBytes = (e: PerformanceResourceTiming) => e.encodedBodySize || e.transferSize || 0;

/* ------------------------------------------------------------------------------------------ */
/* 1. Fassade                                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'fassade' | 'direkt';
type Phase = 'idle' | 'loading' | 'ready' | 'error';

interface LoadResult {
  requests: number;
  bytes: number;
  work: number;
  total: number;
}

let attemptCounter = 0;

export function FacadePlayground() {
  const mountId = `tps-mount-${useId().replace(/:/g, '')}`;
  const [mode, setMode] = useState<Mode>('fassade');
  const [phase, setPhase] = useState<Phase>('idle');
  const [res, setRes] = useState<LoadResult | null>(null);
  const [poster, setPoster] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const added = useRef<HTMLElement[]>([]);
  const listener = useRef<((e: Event) => void) | null>(null);
  const timers = useRef<number[]>([]);
  const alive = useRef(false);

  const cleanup = useCallback(() => {
    added.current.forEach((el) => el.remove());
    added.current = [];
    if (listener.current) document.removeEventListener('tps-player-ready', listener.current);
    listener.current = null;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    document.getElementById(mountId)?.replaceChildren();
  }, [mountId]);

  useEffect(() => {
    alive.current = true;
    const readPoster = () => {
      const entry = performance
        .getEntriesByType('resource')
        .find((e) => e.name.includes('/demos/third-party-skripte/poster.svg')) as PerformanceResourceTiming | undefined;
      if (alive.current) setPoster(entry ? bodyBytes(entry) : null);
    };
    const t = window.setTimeout(readPoster, 400);
    return () => {
      alive.current = false;
      window.clearTimeout(t);
      cleanup();
    };
  }, [cleanup]);

  const load = useCallback(() => {
    cleanup();
    const v = `v=${Date.now()}-${++attemptCounter}`;
    const t0 = performance.now();
    setPhase('loading');
    setRes(null);
    setRun((r) => r + 1);

    const onReady = (e: Event) => {
      const detail = (e as CustomEvent<{ work: number; error?: boolean }>).detail;
      document.removeEventListener('tps-player-ready', onReady);
      listener.current = null;
      const total = performance.now() - t0;
      // Resource-Timing-Einträge erscheinen kurz nach dem Ende der Antwort
      timers.current.push(
        window.setTimeout(() => {
          if (!alive.current) return;
          const entries = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(
            (en) => en.name.includes('/demos/third-party-skripte/') && en.name.includes(v),
          );
          setRes({ requests: entries.length, bytes: entries.reduce((a, en) => a + bodyBytes(en), 0), work: detail?.work ?? 0, total });
          setPhase(detail?.error ? 'error' : 'ready');
        }, 200),
      );
    };
    listener.current = onReady;
    document.addEventListener('tps-player-ready', onReady);

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `${DIR}player-stellvertreter.css?${v}`;
    const script = document.createElement('script');
    script.src = `${DIR}player-stellvertreter.js?${v}`;
    script.dataset.mount = mountId;
    script.onerror = () => {
      if (alive.current) setPhase('error');
    };
    document.head.append(link, script);
    added.current = [link, script];
  }, [cleanup, mountId]);

  const reset = () => {
    cleanup();
    setMode('fassade');
    setPhase('idle');
    setRes(null);
  };

  const changeMode = (m: Mode) => {
    cleanup();
    setMode(m);
    setRes(null);
    setPhase('idle');
    // „Direkt“ heißt: Das Embed lädt mit der Seite, ohne auf einen Klick zu warten
    if (m === 'direkt') load();
  };

  const showFacade = phase === 'idle' && mode === 'fassade';

  return (
    <Mini>
      <Playground
        title="Fassade statt Player"
        task={<p>Klick aufs Poster: Erst dann lädt der Player-Stellvertreter.</p>}
        onReset={reset}
        controls={
          <Segmented
            label="Einbindung"
            value={mode}
            options={[
              { value: 'fassade', label: 'Fassade' },
              { value: 'direkt', label: 'Direkt' },
            ]}
            onChange={changeMode}
          />
        }
        preview={
          <div className="tps-stage">
            {showFacade ? (
              <button type="button" className="tps-facade" onClick={load}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${DIR}poster.svg`} alt="" width={320} height={180} />
                <span className="tps-play" aria-hidden="true" />
                <span className="tps-facade-label">Video laden <span className="tps-facade-note">(Fassade: nur Bild und Button, kein echtes Video)</span></span>
              </button>
            ) : (
              <div className="tps-player" key={run}>
                <div id={mountId} className="tps-mount" />
                {phase === 'loading' && <p className="tps-loading">Lädt Stellvertreter …</p>}
              </div>
            )}
          </div>
        }
        result={
          <>
            <dl className="tps-vals">
              <div>
                <dt>Player-Requests</dt>
                <dd>{res ? res.requests : 0}</dd>
              </div>
              <div>
                <dt>Bytes</dt>
                <dd>{res ? kb(res.bytes) : '0 kB'}</dd>
              </div>
              {poster !== null && (
                <div>
                  <dt>Poster</dt>
                  <dd>{kb(poster)}</dd>
                </div>
              )}
            </dl>
          {phase === 'error' ? (
            <p>Der Stellvertreter konnte nicht laden. Lad die Seite neu.</p>
          ) : res ? (
            <p>
              {mode === 'fassade' ? 'Erst dein Klick lädt' : 'Die Seite lädt sofort'} CSS, JS und JSON. Das Skript rechnet {ms(res.work)} auf dem
              Hauptthread, bereit nach {ms(res.total)}.
            </p>
          ) : phase === 'loading' ? (
            <p>Der Stellvertreter lädt …</p>
          ) : (
            <p>Nur Bild und Button. Kein Player-Code geladen.</p>
          )}
          </>
        }
        note="Stellvertreter-Dateien dieser Website, auf rund 80 kB aufgefüllt. Auf diesem Gerät gemessen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wann laden? (Modell)                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Strat = 'sync' | 'async' | 'defer' | 'click' | 'idle';
type Speed = 'schnell' | 'langsam';
type Span = [number, number];

// Ausgedachte Zeiten für das Modell (ms)
const TTFB = 200; // HTML kommt an
const PARSE = 400; // so lange parst der Browser das HTML ohne Unterbrechung
const FIRST = 100; // nach so viel Parsen ist der erste Inhalt da (FCP)
const IMG = 1100; // das LCP-Bild ist geladen
const EXEC = 300; // Ausführung des fremden Skripts
const IDLE_GAP = 100; // nach load bis zur Leerlaufzeit

interface ModelResult {
  parse: Span[];
  download: Span;
  exec: Span;
  fcp: number;
  lcp: number;
  ready: number;
  wait: number | null;
  end: number;
}

/** Parser läuft ab TTFB, pausiert während block */
function runParser(block: Span | null) {
  const segs: Span[] = [];
  let t = TTFB;
  let left = PARSE;
  let fcp = -1;
  let doneWork = 0;
  const advance = (until: number) => {
    const d = Math.min(left, until - t);
    if (d <= 0) return;
    if (fcp < 0 && doneWork + d >= FIRST) fcp = t + (FIRST - doneWork);
    segs.push([t, t + d]);
    t += d;
    left -= d;
    doneWork += d;
  };
  if (block && block[0] < TTFB + PARSE && block[1] > TTFB) {
    advance(Math.max(TTFB, block[0]));
    t = Math.max(t, block[1]);
  }
  advance(Infinity);
  return { segs, fcp, end: t };
}

function model(strat: Strat, speed: Speed, click: number): ModelResult {
  const D = speed === 'schnell' ? 400 : 1600;
  let download: Span;
  let exec: Span;
  let parser: ReturnType<typeof runParser>;
  switch (strat) {
    case 'sync':
      // Klassisches Skript im head: Der Parser wartet auf Laden und Ausführen
      download = [TTFB, TTFB + D];
      exec = [TTFB + D, TTFB + D + EXEC];
      parser = runParser([TTFB, exec[1]]);
      break;
    case 'async':
      download = [TTFB, TTFB + D];
      exec = [TTFB + D, TTFB + D + EXEC];
      parser = runParser(exec);
      break;
    case 'defer': {
      download = [TTFB, TTFB + D];
      parser = runParser(null);
      const start = Math.max(parser.end, download[1]);
      exec = [start, start + EXEC];
      break;
    }
    case 'click':
      download = [click, click + D];
      exec = [click + D, click + D + EXEC];
      parser = runParser(exec);
      break;
    case 'idle': {
      parser = runParser(null);
      const loadEvent = Math.max(parser.end, IMG);
      download = [loadEvent + IDLE_GAP, loadEvent + IDLE_GAP + D];
      exec = [download[1], download[1] + EXEC];
      break;
    }
  }
  let lcp = Math.max(parser.fcp, IMG);
  if (lcp >= exec[0] && lcp < exec[1]) lcp = exec[1];
  const wait = click < parser.fcp ? null : strat !== 'click' && click >= exec[0] && click < exec[1] ? exec[1] - click : 0;
  return { parse: parser.segs, download, exec, fcp: parser.fcp, lcp, ready: exec[1], wait, end: Math.max(exec[1], parser.end, lcp, click) };
}

export function LoadTimingPlayground() {
  const [strat, setStrat] = useState<Strat>('sync');
  const [speed, setSpeed] = useState<Speed>('schnell');
  const [click, setClick] = useState(2000);
  const m = model(strat, speed, click);
  const scale = Math.ceil((m.end + 200) / 1000) * 1000;
  const pos = (t: number) => `${(t / scale) * 100}%`;
  const width = ([a, b]: Span) => `${((b - a) / scale) * 100}%`;

  const marks: { key: string; label: string; t: number; cls: string }[] = [
    { key: 'fcp', label: `FCP ${ms(m.fcp)}`, t: m.fcp, cls: 'tps-mark-fcp' },
    { key: 'lcp', label: `LCP ${ms(m.lcp)}`, t: m.lcp, cls: 'tps-mark-lcp' },
    { key: 'klick', label: `Klick ${ms(click)}`, t: click, cls: 'tps-mark-click' },
  ];

  return (
    <Mini>
      <Playground
        title="Wann laden? Ein Modell"
        task={<p>Wann läuft das fremde Chat-Skript, und wartet dein Klick?</p>}
        onReset={() => {
          setStrat('sync');
          setSpeed('schnell');
          setClick(2000);
        }}
        controls={
          <>
            <Select
              label="Einbindung"
              value={strat}
              options={[
                { value: 'sync', label: 'sync im head' },
                { value: 'async', label: 'async' },
                { value: 'defer', label: 'defer' },
                { value: 'click', label: 'erst nach Klick' },
                { value: 'idle', label: 'im Leerlauf nach load' },
              ]}
              onChange={setStrat}
            />
            <Toggle label="Fremder Server langsam" checked={speed === 'langsam'} onChange={(v) => setSpeed(v ? 'langsam' : 'schnell')} />
            <Slider label="Erster Klick bei" value={click} min={1000} max={3500} step={250} unit=" ms" onChange={setClick} />
          </>
        }
        preview={
          <div className="tps-tl" role="img" aria-label={`Zeitleiste im Modell: FCP ${ms(m.fcp)}, LCP ${ms(m.lcp)}, Skript läuft von ${Math.round(m.exec[0])} bis ${ms(m.exec[1])}, Klick bei ${ms(click)}.`}>
            <div className="tps-tl-row">
              <span className="tps-tl-label">HTML parsen</span>
              <div className="tps-tl-track">
                {m.parse.map((s, i) => (
                  <span key={i} className="tps-tl-bar tps-bar-parse" style={{ left: pos(s[0]), width: width(s) }} />
                ))}
              </div>
            </div>
            <div className="tps-tl-row">
              <span className="tps-tl-label">Skript lädt</span>
              <div className="tps-tl-track">
                <span className="tps-tl-bar tps-bar-dl" style={{ left: pos(m.download[0]), width: width(m.download) }} />
              </div>
            </div>
            <div className="tps-tl-row">
              <span className="tps-tl-label">Skript läuft</span>
              <div className="tps-tl-track">
                <span className="tps-tl-bar tps-bar-exec" style={{ left: pos(m.exec[0]), width: width(m.exec) }} />
              </div>
            </div>
            <div className="tps-tl-marks">
              {marks.map((mk) => (
                <div key={mk.key} className="tps-tl-mark-row">
                  <span className={`tps-tl-mark ${mk.cls}`} style={{ left: pos(mk.t) }} />
                  <span className="tps-tl-mark-label" style={mk.t / scale > 0.55 ? { right: `calc(${100 - (mk.t / scale) * 100}% + 8px)` } : { left: `calc(${pos(mk.t)} + 8px)` }}>
                    {mk.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="tps-tl-axis" aria-hidden="true">
              <span>0</span>
              <span>{ms(scale)}</span>
            </div>
          </div>
        }
        result={
          <>
            <dl className="tps-vals">
              <div>
                <dt>Klick wartet</dt>
                <dd>{m.wait === null ? '–' : ms(m.wait)}</dd>
              </div>
              <div>
                <dt>Bereit ab</dt>
                <dd>{ms(m.ready)}</dd>
              </div>
            </dl>
            <p>{explain(strat, speed, m, click)}</p>
          </>
        }
        note="Vereinfachtes Modell, keine Messung."
      />
    </Mini>
  );
}

function explain(strat: Strat, speed: Speed, m: ModelResult, click: number): string {
  if (m.wait === null) return 'Beim Klick ist die Seite noch leer.';
  if (m.wait > 0) return 'Der Klick trifft das laufende Skript. Schlecht für INP.';
  switch (strat) {
    case 'sync':
      return speed === 'langsam' ? 'Der langsame fremde Server hält Parser und FCP auf.' : 'Der Parser wartet, bis das Skript geladen und gelaufen ist.';
    case 'async':
      return 'Laden blockiert nicht. Es läuft aber, sobald es da ist.';
    case 'defer':
      return 'Läuft nach dem Parsen. FCP bleibt früh.';
    case 'click':
      return `Beim Start lädt nichts, aber nach dem Klick dauert es ${ms(m.ready - click)}.`;
    case 'idle':
      return 'FCP und LCP bleiben frei, das Skript ist aber spät bereit.';
  }
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wer gehört zu wem?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type GroupBy = 'origin' | 'site';

interface Item {
  url: string;
  count: number;
  bytes: number;
}

// Ausgedachte Beispieldaten für eine Shop-Seite. Reservierte .example-Namen, keine echten Firmen.
const EXAMPLE_PAGE = 'https://www.shop.example/';
const EXAMPLE: Item[] = [
  { url: 'https://www.shop.example/', count: 16, bytes: 460 * 1024 },
  { url: 'https://img.shop.example/', count: 9, bytes: 610 * 1024 },
  { url: 'https://tags.example/', count: 3, bytes: 95 * 1024 },
  { url: 'https://analytics.example/', count: 4, bytes: 60 * 1024 },
  { url: 'https://widget.chat.example/', count: 6, bytes: 310 * 1024 },
  { url: 'https://cdn.chat.example/', count: 5, bytes: 180 * 1024 },
];

/** Vereinfacht: die letzten zwei Namensteile. Echte Tools nutzen die Public Suffix List. */
function simpleSite(host: string) {
  if (/^[\d.]+$/.test(host) || !host.includes('.')) return host;
  return host.split('.').slice(-2).join('.');
}

function readPage(): Item[] {
  const entries = [
    ...performance.getEntriesByType('navigation'),
    ...performance.getEntriesByType('resource'),
  ] as PerformanceResourceTiming[];
  const map = new Map<string, Item>();
  for (const e of entries) {
    let u: URL;
    try {
      u = new URL(e.name);
    } catch {
      continue;
    }
    if (!u.protocol.startsWith('http')) continue;
    const it = map.get(u.origin) ?? { url: `${u.origin}/`, count: 0, bytes: 0 };
    it.count++;
    it.bytes += e.transferSize || 0;
    map.set(u.origin, it);
  }
  return [...map.values()];
}

interface Group {
  key: string;
  count: number;
  bytes: number;
  party: 'eigen' | 'site' | 'fremd';
}

function group(items: Item[], pageUrl: string, by: GroupBy): Group[] {
  const page = new URL(pageUrl);
  const map = new Map<string, Group>();
  for (const it of items) {
    const u = new URL(it.url);
    const key = by === 'origin' ? u.origin : simpleSite(u.hostname);
    const party: Group['party'] =
      by === 'origin'
        ? u.origin === page.origin
          ? 'eigen'
          : simpleSite(u.hostname) === simpleSite(page.hostname)
            ? 'site'
            : 'fremd'
        : key === simpleSite(page.hostname)
          ? 'eigen'
          : 'fremd';
    const g = map.get(key) ?? { key: key.replace(/^https?:\/\//, ''), count: 0, bytes: 0, party };
    g.count += it.count;
    g.bytes += it.bytes;
    map.set(key, g);
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

const PARTY_LABEL: Record<Group['party'], string> = { eigen: 'eigen', site: 'Site', fremd: 'fremd' };

export function OriginGroupsPlayground() {
  const [example, setExample] = useState(false);
  const [by, setBy] = useState<GroupBy>('origin');
  const [pageItems, setPageItems] = useState<Item[] | null>(null);
  const [pageUrl, setPageUrl] = useState('http://localhost/');

  const refresh = useCallback(() => {
    setPageItems(readPage());
    setPageUrl(location.href);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(refresh, 300);
    return () => window.clearTimeout(t);
  }, [refresh]);

  const items = example ? EXAMPLE : pageItems ?? [];
  const groups = group(items, example ? EXAMPLE_PAGE : pageUrl, by);
  const shown = groups.slice(0, 6);
  const total = groups.reduce((a, g) => a + g.count, 0);
  const foreign = groups.filter((g) => g.party === 'fremd');
  const foreignCount = foreign.reduce((a, g) => a + g.count, 0);
  const allBytes = groups.reduce((a, g) => a + g.bytes, 0);
  const foreignBytes = foreign.reduce((a, g) => a + g.bytes, 0);
  const share = allBytes ? fmt((foreignBytes / allBytes) * 100) : '0';

  return (
    <Mini>
      <Playground
        title="Wer gehört zu wem?"
        task={<p>Gruppier die Requests nach Herkunft oder nach Site.</p>}
        onReset={() => {
          setExample(false);
          setBy('origin');
          refresh();
        }}
        controls={
          <>
            <Toggle
              label="Beispieldaten statt dieser Seite"
              checked={example}
              onChange={(v) => {
                setExample(v);
                if (!v) refresh();
              }}
            />
            <Segmented
              label="Gruppieren nach"
              value={by}
              options={[
                { value: 'origin', label: 'Herkunft' },
                { value: 'site', label: 'Site' },
              ]}
              onChange={setBy}
            />
          </>
        }
        preview={
          <div className="tps-groups">
            {pageItems === null && !example ? (
              <p className="tps-small">Liest Einträge …</p>
            ) : (
              <table className="tps-table">
                <caption className="sr-only">
                  Requests nach {by === 'origin' ? 'Herkunft' : 'Site'}, {example ? 'ausgedachte Beispieldaten' : 'diese Seite'}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{by === 'origin' ? 'Herkunft' : 'Site'}</th>
                    <th scope="col">Partei</th>
                    <th scope="col">Req.</th>
                    <th scope="col">{example ? 'Bytes' : 'Transfer'}</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((g) => (
                    <tr key={g.key}>
                      <td className="tps-host">{g.key}</td>
                      <td>
                        <span className={`tps-party tps-party-${g.party}`}>{PARTY_LABEL[g.party]}</span>
                      </td>
                      <td className="tps-num">{g.count}</td>
                      <td className="tps-num">{kb(g.bytes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        }
        result={
          !example ? (
            <p>
              {foreignCount === 0
                ? `Alle ${total} Requests dieser Seite sind eigen. Fremde Hosts würden getrennt, siehe Beispieldaten.`
                : `${foreignCount} von ${total} Requests sind fremd.`}
            </p>
          ) : by === 'origin' ? (
            <p>
              {foreignCount} von {total} Requests fremd, {share} % der Bytes. img.shop.example ist dieselbe Site.
            </p>
          ) : (
            <p>
              {foreign.length} fremde Sites mit {share} % der Bytes. Die zwei Chat-Hosts zählen jetzt als einer.
            </p>
          )
        }
        note={
          example
            ? 'Ausgedachte Beispielwerte. Site vereinfacht.'
            : 'Echte Einträge dieser Seite, Transfer 0 = aus dem Cache. Site vereinfacht.'
        }
      />
    </Mini>
  );
}
