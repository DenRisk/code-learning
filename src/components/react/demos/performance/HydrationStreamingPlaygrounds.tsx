'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/hydration-streaming.css';

/*
 * Vier kleine Playgrounds für performance/hydration-streaming. Präfix: hyd-
 * 1. Hydration-Zeitleiste: Modell mit ausgedachten Zeiten. Reine Rechnung.
 * 2. Server-HTML gegen DOM: echte Werte. Liest das HTML dieser Seite per fetch (nur lesen, gleiche Herkunft).
 * 3. Streaming-Modell: ausgedachte Datenzeiten. Reine Rechnung.
 * 4. RSC-Payload: liest die self.__next_f-Skripte im HTML dieser Seite (nur lesen).
 * Keine Anfragen an fremde Server, keine Eingaben werden ausgeführt.
 */

const fmt = (n: number, digits = 0) =>
  (Math.round(n * 10 ** digits) / 10 ** digits || 0).toLocaleString('de-DE', { maximumFractionDigits: digits });
const ms = (n: number) => `${fmt(n)} ms`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="hyd-mini">{children}</div>;
}

function Vals({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="hyd-vals">
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Das HTML dieser Seite noch einmal laden (gleiche Herkunft, nur lesen) */
async function fetchOwnHtml(): Promise<string> {
  const res = await fetch(location.href, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Hydration-Zeitleiste (Modell)                                                            */
/* ------------------------------------------------------------------------------------------ */

type Strategy = 'voll' | 'selektiv' | 'replay' | 'inseln' | 'resume';
type Kind = 'html' | 'js' | 'chunk' | 'target';
type Status = 'sofort' | 'wartet' | 'vorgezogen' | 'nachgespielt' | 'nachgeladen' | 'verloren';

interface Bar {
  from: number;
  to: number;
  kind: Kind;
  label: string;
}

interface HydModel {
  net: Bar[];
  main: Bar[];
  handledAt: number | null;
  status: Status;
  /** Ab wann der Like-Button einen Listener hat (null: erst durch den Klick) */
  readyAt: number | null;
  longest: number;
}

const STRATEGY_LABEL: Record<Strategy, string> = {
  voll: 'Alles auf einmal',
  selektiv: 'Selektiv (React Suspense)',
  replay: 'Inkrementell (Angular)',
  inseln: 'Inseln (Astro)',
  resume: 'Resumable (Qwik)',
};

// Ausgedachte Zeiten (ms) für eine Seite mit Kopf, Artikel, Empfehlungen und Kommentaren (mit Like-Button)
const HTML_AT = 400; // HTML da und gemalt
const SCALE = 2500;

/** Die Arbeit, die am Hauptthread läuft, solange der Klick wartet: Ende der Aufgabe, in die der Klick fällt */
function endOfTaskAt(main: Bar[], t: number) {
  const running = main.find((b) => b.from <= t && t < b.to);
  return running ? running.to : t;
}

function hydModel(strategy: Strategy, c: number): HydModel {
  const html: Bar = { from: 0, to: HTML_AT, kind: 'html', label: 'HTML' };

  if (strategy === 'voll') {
    const main: Bar[] = [{ from: 1200, to: 2000, kind: 'target', label: 'ganze Seite' }];
    const net = [html, { from: HTML_AT, to: 1200, kind: 'js' as const, label: 'app.js' }];
    if (c < 1200) return { net, main, handledAt: null, status: 'verloren', readyAt: 2000, longest: 800 };
    const h = Math.max(c, 2000);
    return { net, main, handledAt: h, status: h > c ? 'wartet' : 'sofort', readyAt: 2000, longest: 800 };
  }

  if (strategy === 'selektiv') {
    const net = [html, { from: HTML_AT, to: 1200, kind: 'js' as const, label: 'app.js' }];
    const queue = [
      { label: 'Kopf', d: 100, target: false },
      { label: 'Artikel', d: 250, target: false },
      { label: 'Empfehlungen', d: 250, target: false },
      { label: 'Kommentare', d: 200, target: true },
    ];
    const main: Bar[] = [];
    let t = 1200;
    let commentsEnd = 0;
    while (queue.length > 0) {
      // Klick auf noch nicht hydrierte Kommentare: diese Grenze kommt als Nächstes dran
      let idx = 0;
      if (c >= 1200 && c <= t) {
        const k = queue.findIndex((q) => q.target);
        if (k >= 0) idx = k;
      }
      const [q] = queue.splice(idx, 1);
      main.push({ from: t, to: t + q.d, kind: q.target ? 'target' : 'chunk', label: q.label });
      if (q.target) commentsEnd = t + q.d;
      t += q.d;
    }
    if (c < 1200) return { net, main, handledAt: null, status: 'verloren', readyAt: commentsEnd, longest: 250 };
    if (c >= commentsEnd) {
      const h = endOfTaskAt(main, c);
      return { net, main, handledAt: h, status: h > c ? 'wartet' : 'sofort', readyAt: commentsEnd, longest: 250 };
    }
    return { net, main, handledAt: commentsEnd, status: commentsEnd < 2000 ? 'vorgezogen' : 'wartet', readyAt: commentsEnd, longest: 250 };
  }

  if (strategy === 'replay') {
    // Kommentare als @defer (hydrate on interaction): ihr Code lädt erst nach dem Klick
    const start = Math.max(c, 1400);
    const net: Bar[] = [
      html,
      { from: HTML_AT, to: 1000, kind: 'js', label: 'main.js' },
      { from: start, to: start + 300, kind: 'js', label: 'Kommentar-Chunk' },
    ];
    const main: Bar[] = [
      { from: 1000, to: 1400, kind: 'chunk', label: 'Seite ohne Kommentare' },
      { from: start + 300, to: start + 400, kind: 'target', label: 'Kommentare' },
    ];
    return { net, main, handledAt: start + 400, status: 'nachgespielt', readyAt: null, longest: 400 };
  }

  if (strategy === 'inseln') {
    const net: Bar[] = [html, { from: HTML_AT, to: 700, kind: 'js', label: 'Insel-JS' }];
    const main: Bar[] = [{ from: 700, to: 760, kind: 'target', label: 'Insel Kommentare' }];
    if (c < 700) return { net, main, handledAt: null, status: 'verloren', readyAt: 760, longest: 60 };
    const h = Math.max(c, 760);
    return { net, main, handledAt: h, status: h > c ? 'wartet' : 'sofort', readyAt: 760, longest: 60 };
  }

  // resumable: ein globaler Listener ist ab dem HTML da, der Handler lädt beim Klick
  const net: Bar[] = [html, { from: c, to: c + 150, kind: 'js', label: 'Handler-Chunk' }];
  const main: Bar[] = [{ from: c + 150, to: c + 160, kind: 'target', label: 'Handler' }];
  return { net, main, handledAt: c + 160, status: 'nachgeladen', readyAt: HTML_AT, longest: 10 };
}

function hydText(strategy: Strategy, m: HydModel): string {
  switch (m.status) {
    case 'verloren':
      return strategy === 'inseln'
        ? 'Verloren: Die Insel ist noch nicht hydriert, am Button hängt kein Listener.'
        : 'Verloren: Am Button hängt noch kein Listener. Der Klick bewirkt nichts, obwohl die Seite fertig aussieht.';
    case 'wartet':
      return 'Verzögert: Der Hauptthread hydriert gerade. Der Klick wartet in der Warteschlange.';
    case 'vorgezogen':
      return 'Vorgezogen: React hydriert die Kommentare direkt nach der laufenden Aufgabe, vor dem Rest.';
    case 'nachgespielt':
      return 'Nachgespielt: Angular merkt sich den Klick, lädt und hydriert den Block und spielt den Klick ab.';
    case 'nachgeladen':
      return 'Nachgeladen: Ein globaler Listener fängt den Klick und lädt nur den Handler. Keine Hydration.';
    default:
      return 'Sofort: Die Kommentare sind schon hydriert.';
  }
}

const STATUS_VALUE: Record<Status, string> = {
  sofort: 'sofort',
  wartet: 'verzögert',
  vorgezogen: 'vorgezogen',
  nachgespielt: 'nachgespielt',
  nachgeladen: 'nachgeladen',
  verloren: 'verloren',
};

function Track({ bars, title }: { bars: Bar[]; title: string }) {
  const pos = (t: number) => `${(Math.min(t, SCALE) / SCALE) * 100}%`;
  return (
    <div className="hyd-tl-row">
      <span className="hyd-tl-label">{title}</span>
      <span className="hyd-tl-track">
        {bars.map((b) => (
          <span
            key={`${b.label}-${b.from}`}
            className={`hyd-tl-bar hyd-k-${b.kind}`}
            style={{ left: pos(b.from), width: `calc(${pos(b.to)} - ${pos(b.from)})` }}
            title={`${b.label}: ${b.from}–${b.to} ms`}
          />
        ))}
      </span>
    </div>
  );
}

export function HydrationTimelinePlayground() {
  const [strategy, setStrategy] = useState<Strategy>('voll');
  const [click, setClick] = useState(1300);
  const m = hydModel(strategy, click);
  const pos = (t: number) => `${(Math.min(t, SCALE) / SCALE) * 100}%`;
  const reaction = m.handledAt === null ? 'keine' : ms(m.handledAt - click);
  const label =
    `Zeitleiste: ${m.net.map((b) => `${b.label} lädt ${b.from} bis ${b.to} ms`).join(', ')}. ` +
    `Hauptthread: ${m.main.map((b) => `${b.label} ${b.from} bis ${b.to} ms`).join(', ')}. ` +
    `Klick bei ${click} ms, ${m.handledAt === null ? 'verloren' : `behandelt bei ${m.handledAt} ms`}.`;

  return (
    <Mini>
      <Playground
        title="Klick vor der Hydration"
        task={<p>Wann klickst du auf „Gefällt mir“? Die Werte sind berechnet.</p>}
        onReset={() => {
          setStrategy('voll');
          setClick(1300);
        }}
        controls={
          <>
            <Select
              label="Strategie"
              value={strategy}
              options={(Object.keys(STRATEGY_LABEL) as Strategy[]).map((s) => ({ value: s, label: STRATEGY_LABEL[s] }))}
              onChange={setStrategy}
            />
            <Slider label="Klick bei" value={click} min={500} max={2400} step={50} unit=" ms" onChange={setClick} />
          </>
        }
        preview={
          <div className="hyd-box" role="img" aria-label={label}>
            <Track title="Netzwerk" bars={m.net} />
            <Track title="Hauptthread" bars={m.main} />
            <div className="hyd-tl-row">
              <span className="hyd-tl-label">Klick</span>
              <span className="hyd-tl-track hyd-tl-events">
                {m.handledAt !== null && m.handledAt > click && (
                  <span className="hyd-tl-bar hyd-tl-wait" style={{ left: pos(click), width: `calc(${pos(m.handledAt)} - ${pos(click)})` }} />
                )}
                <span className={`hyd-tl-mark ${m.handledAt === null ? 'hyd-mark-lost' : 'hyd-mark-click'}`} style={{ left: pos(click) }} />
                {m.handledAt !== null && <span className="hyd-tl-mark hyd-mark-done" style={{ left: pos(m.handledAt) }} />}
              </span>
            </div>
            <p className="hyd-legend" aria-hidden="true">
              <span className="hyd-key hyd-k-html" />
              HTML
              <span className="hyd-key hyd-k-js" />
              JS laden
              <span className="hyd-key hyd-k-chunk" />
              hydrieren
              <span className="hyd-key hyd-k-target" />
              Kommentare
              <span className="hyd-key hyd-key-wait" />
              warten
                          </p>
          </div>
        }
        result={
          <>
            <Vals
              items={[
                { label: 'Klick', value: m.handledAt === null ? 'verloren' : `${STATUS_VALUE[m.status]}, ${reaction}` },
                { label: 'Längste Aufgabe', value: ms(m.longest) },
              ]}
            />
            <p>{hydText(strategy, m)}</p>
          </>
        }
        note="Modell, ausgedachte Zeiten, Skala 0–2,5 s."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Server-HTML gegen DOM (echt)                                                             */
/* ------------------------------------------------------------------------------------------ */

const noSubscribe = () => () => {};
function subscribeResize(cb: () => void) {
  window.addEventListener('resize', cb);
  return () => window.removeEventListener('resize', cb);
}
const getTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const getWidth = () => window.innerWidth;
const getServerNull = () => null;

type Key = 'tz' | 'width' | 'time';
const KEYS: { key: Key; label: string }[] = [
  { key: 'tz', label: 'Zeitzone' },
  { key: 'width', label: 'Fensterbreite' },
  { key: 'time', label: 'Uhrzeit' },
];

interface Timing {
  fcp: number | null;
  hydrated: number;
  /** Seite per Client-Navigation geöffnet: Diese Komponente wurde nicht hydriert */
  clientNav: boolean;
}

export function HydrationMismatchPlayground() {
  // Richtig: beim Hydrieren gilt der Server-Snapshot (null), danach der echte Wert
  const tz = useSyncExternalStore(noSubscribe, getTimeZone, getServerNull);
  const width = useSyncExternalStore(subscribeResize, getWidth, getServerNull);
  // Richtig: Zwei Durchgänge, erst Platzhalter wie auf dem Server, dann Wert im Effekt
  const [time, setTime] = useState<string | null>(null);
  const [timing, setTiming] = useState<Timing | null>(null);
  const [server, setServer] = useState<Record<Key, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = useRef<number | null>(null);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    // Erster Effekt nach dem Hydrieren dieser Komponente (Strict Mode ruft ihn doppelt auf)
    if (first.current === null) first.current = performance.now();
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    let clientNav = false;
    try {
      clientNav = !!nav && new URL(nav.name).pathname !== location.pathname;
    } catch {
      clientNav = false;
    }
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null;
    setTime(new Date().toLocaleTimeString('de-DE'));
    setTiming({ fcp, hydrated: first.current, clientNav });
    return () => {
      alive.current = false;
    };
  }, []);

  const shown: Record<Key, string> = {
    tz: tz ?? '–',
    width: width === null ? '–' : `${width} px`,
    time: time ?? '–',
  };

  const readServer = async () => {
    setBusy(true);
    setError(null);
    try {
      const html = await fetchOwnHtml();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const out = {} as Record<Key, string>;
      for (const { key } of KEYS) out[key] = doc.querySelector(`[data-hyd-ssr="${key}"]`)?.textContent ?? '(nicht gefunden)';
      if (alive.current) setServer(out);
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const diffs = server ? KEYS.filter(({ key }) => server[key] !== shown[key]).length : null;

  return (
    <Mini>
      <Playground
        title="Server-HTML gegen DOM"
        task={<p>Lies das HTML dieser Seite neu ein und vergleich es mit dem DOM.</p>}
        onReset={() => {
          setServer(null);
          setError(null);
        }}
        controls={
          <button type="button" className="btn btn-primary hyd-btn" onClick={readServer} disabled={busy}>
            {busy ? 'Lädt …' : 'Server-HTML lesen'}
          </button>
        }
        preview={
          <div className="hyd-box">
            <table className="hyd-table">
              <caption className="sr-only">Werte im Server-HTML und jetzt im DOM</caption>
              <thead>
                <tr>
                  <th scope="col">Wert</th>
                  <th scope="col">Server-HTML</th>
                  <th scope="col">Jetzt im DOM</th>
                </tr>
              </thead>
              <tbody>
                {KEYS.map(({ key, label }) => (
                  <tr key={key}>
                    <th scope="row">{label}</th>
                    <td>{server ? server[key] : '?'}</td>
                    <td className={server && server[key] !== shown[key] ? 'hyd-diff' : undefined}>
                      <span data-hyd-ssr={key}>{shown[key]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <>
            <Vals
              items={[
                { label: 'Abweichend', value: diffs === null ? '–' : `${diffs} von ${KEYS.length}` },
                { label: 'FCP', value: timing?.fcp != null && !timing.clientNav ? ms(timing.fcp) : '–' },
                { label: 'Hydriert', value: timing && !timing.clientNav ? ms(timing.hydrated) : '–' },
              ]}
            />
            {error ? (
              <p>Laden fehlgeschlagen: {error}. Versuch es noch einmal.</p>
            ) : timing?.clientNav ? (
              <p>Du bist per Link hierher gekommen: Diese Komponente wurde im Browser gerendert, nicht hydriert. Lad die Seite neu, um FCP und Hydration zu messen.</p>
            ) : server ? (
              <p>Der Server schrieb überall „–“. Beim Hydrieren rendert React dasselbe, also kein Hydration-Fehler. Danach setzt es die echten Werte.</p>
            ) : timing && timing.fcp === null ? (
              <p>Kein FCP gemeldet, z.B. weil der Tab im Hintergrund geladen wurde. „Hydriert“ zeigt, wann diese Komponente bedienbar wurde.</p>
            ) : (
              <p>Zwischen FCP und „Hydriert“ war die Seite sichtbar, diese Komponente aber noch nicht bedienbar.</p>
            )}
          </>
        }
        note="Auf diesem Gerät gemessen. „Hydriert“: erster Effekt dieser Komponente, ab Navigationsstart."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Streaming (Modell)                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'aus' | 'loading' | 'suspense';

const MODE_LABEL: Record<Mode, string> = {
  aus: 'Aus',
  loading: 'loading.js',
  suspense: '3 Grenzen',
};

// Ausgedachte Zeiten (ms) am Server, Netzwerk ausgeklammert
const SHELL_MS = 50;
const AREAS = [
  { id: 'produkt', label: 'Produkt (LCP)', data: 300 },
  { id: 'bewertungen', label: 'Bewertungen', data: 900 },
  { id: 'empfehlungen', label: 'Empfehlungen', data: 1800 },
] as const;
const SLOWEST = Math.max(...AREAS.map((a) => a.data));

function streamModel(mode: Mode) {
  if (mode === 'aus') {
    const all = SLOWEST + SHELL_MS;
    return { ttfb: all, shellAt: all, fallbacks: false, areaAt: AREAS.map(() => all) };
  }
  if (mode === 'loading') return { ttfb: SHELL_MS, shellAt: SHELL_MS, fallbacks: true, areaAt: AREAS.map(() => SLOWEST) };
  return { ttfb: SHELL_MS, shellAt: SHELL_MS, fallbacks: true, areaAt: AREAS.map((a) => a.data) };
}

export function StreamingModelPlayground() {
  const [mode, setMode] = useState<Mode>('suspense');
  const [t, setT] = useState(400);
  const m = streamModel(mode);
  const lcp = m.areaAt[0];
  const done = Math.max(...m.areaAt);

  const text: Record<Mode, string> = {
    aus: `Der Server wartet auf die langsamsten Daten. Bis dahin bleibt der Bildschirm leer.`,
    loading: 'Die Shell kommt sofort. Der Inhalt steckt in einer Grenze und wartet auf die langsamsten Daten.',
    suspense: 'Die Shell kommt sofort. Jeder Bereich ersetzt seinen Fallback, sobald seine Daten da sind.',
  };

  return (
    <Mini>
      <Playground
        title="Was zeigt die Seite wann?"
        task={<p>Schieb die Zeit. Die Werte sind berechnet.</p>}
        onReset={() => {
          setMode('suspense');
          setT(400);
        }}
        controls={
          <>
            <Segmented
              label="Streaming"
              value={mode}
              options={(Object.keys(MODE_LABEL) as Mode[]).map((k) => ({ value: k, label: MODE_LABEL[k] }))}
              onChange={setMode}
            />
            <Slider label="Zeitpunkt" value={t} min={0} max={2000} step={50} unit=" ms" onChange={setT} />
          </>
        }
        preview={
          <div className="hyd-box">
            <div className="hyd-page" aria-live="polite">
              {t < m.shellAt ? (
                <p className="hyd-page-empty">Leer: Der Browser wartet auf das erste Byte.</p>
              ) : (
                <>
                  <div className="hyd-block hyd-block-shell">
                    Kopf und Navigation <span className="hyd-tag">Shell</span>
                  </div>
                  {AREAS.map((a, i) =>
                    t >= m.areaAt[i] ? (
                      <div key={a.id} className="hyd-block hyd-block-done">
                        {a.label} <span className="hyd-tag">{ms(m.areaAt[i])}</span>
                      </div>
                    ) : m.fallbacks ? (
                      <div key={a.id} className="hyd-block hyd-block-fallback">
                        {a.label} <span className="hyd-tag">Fallback</span>
                      </div>
                    ) : (
                      <div key={a.id} className="hyd-block hyd-block-none">
                        {a.label}
                      </div>
                    ),
                  )}
                </>
              )}
            </div>
          </div>
        }
        result={
          <>
            <Vals
              items={[
                { label: 'TTFB', value: ms(m.ttfb) },
                { label: 'FCP', value: ms(m.shellAt) },
                { label: 'LCP', value: ms(lcp) },
                { label: 'Alles da', value: ms(done) },
              ]}
            />
            <p>{text[mode]}</p>
          </>
        }
        note="Modell: Daten parallel, ohne Netzwerk."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. RSC-Payload dieser Seite (echt)                                                          */
/* ------------------------------------------------------------------------------------------ */

interface PayloadInfo {
  blocks: number;
  payloadBytes: number;
  htmlBytes: number;
  clientRefs: number;
  names: string[];
  h2InPayload: number;
  h2InHtml: number;
}

const byteLength = (s: string) => new TextEncoder().encode(s).length;

function analysePayload(html: string): PayloadInfo {
  const re = /<script[^>]*>\s*(?:\(self\.__next_f\s*=\s*self\.__next_f\s*\|\|\s*\[\]\)|self\.__next_f)\.push\(([\s\S]*?)\)\s*<\/script>/g;
  let blocks = 0;
  let payload = '';
  for (const m of html.matchAll(re)) {
    blocks += 1;
    try {
      const arr = JSON.parse(m[1]) as unknown[];
      if (arr[0] === 1 && typeof arr[1] === 'string') payload += arr[1];
    } catch {
      // Block nicht als JSON lesbar: nur zählen
    }
  }
  // Zeilen wie 299:"MobileNav": Texte, auf die andere Zeilen mit "$299" verweisen
  const strings = new Map<string, string>();
  for (const m of payload.matchAll(/^([0-9a-f]+):(".*")$/gm)) {
    try {
      strings.set(m[1], JSON.parse(m[2]) as string);
    } catch {
      // ignorieren
    }
  }
  const names = new Set<string>();
  let clientRefs = 0;
  // Zeilen wie 27:I["…",["…chunk.js"],"MobileNav"]: Verweis auf eine Client Component
  for (const m of payload.matchAll(/^[0-9a-f]+:I(\[.*\])$/gm)) {
    clientRefs += 1;
    try {
      let name = (JSON.parse(m[1]) as unknown[])[2];
      if (typeof name === 'string' && name.startsWith('$')) name = strings.get(name.slice(1)) ?? name;
      if (typeof name === 'string' && /^[A-Z]/.test(name)) names.add(name);
    } catch {
      // ignorieren
    }
  }
  return {
    blocks,
    payloadBytes: byteLength(payload),
    htmlBytes: byteLength(html),
    clientRefs,
    // Die Playgrounds dieser Lektion zuerst, dann die Seite
    names: [...names].sort((a, b) => Number(b.endsWith('Playground')) - Number(a.endsWith('Playground'))),
    h2InPayload: (payload.match(/\["\$","h2"/g) ?? []).length,
    h2InHtml: (html.match(/<h2[\s>]/g) ?? []).length,
  };
}

export function RscPayloadPlayground() {
  const [info, setInfo] = useState<PayloadInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const read = async () => {
    setBusy(true);
    setError(null);
    try {
      const html = await fetchOwnHtml();
      if (alive.current) setInfo(analysePayload(html));
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const shownNames = info ? info.names.slice(0, 6) : [];
  const more = info ? info.names.length - shownNames.length : 0;

  return (
    <Mini>
      <Playground
        title="Der Payload dieser Seite"
        task={<p>Was schickt Next.js im HTML dieser Seite für React mit?</p>}
        onReset={() => {
          setInfo(null);
          setError(null);
        }}
        controls={
          <button type="button" className="btn btn-primary hyd-btn" onClick={read} disabled={busy}>
            {busy ? 'Lädt …' : 'HTML lesen'}
          </button>
        }
        preview={
          <div className="hyd-box">
            {!info ? (
              <p className="hyd-soft">Noch nicht gelesen.</p>
            ) : (
              <>
                <p>
                  <strong>Client Components im Payload</strong> ({info.names.length} Namen):
                </p>
                {shownNames.length > 0 ? (
                  <ul className="hyd-chips">
                    {shownNames.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                    {more > 0 && <li>+ {more} weitere</li>}
                  </ul>
                ) : (
                  <p className="hyd-soft">Keine benannten Verweise gefunden.</p>
                )}
              </>
            )}
          </div>
        }
        result={
          <>
            <Vals
              items={[
                { label: 'Skript-Blöcke', value: info ? String(info.blocks) : '–' },
                {
                  label: 'Payload',
                  value: info ? `${fmt(info.payloadBytes / 1024)} kB (${fmt((info.payloadBytes / info.htmlBytes) * 100)} % des HTML)` : '–',
                },
                { label: 'Client-Verweise', value: info ? String(info.clientRefs) : '–' },
              ]}
            />
            {error ? (
              <p>Laden fehlgeschlagen: {error}. Versuch es noch einmal.</p>
            ) : info ? (
              info.blocks === 0 ? (
                <p>
                  Keine <code>self.__next_f</code>-Blöcke gefunden. Diese Next.js-Version bettet den Payload vielleicht anders ein.
                </p>
              ) : (
                <p>
                  Client Components stehen als Verweis auf JS-Dateien drin. Der Lektionstext (Server Component) nur als Ergebnis, ohne Code: {info.h2InPayload}{' '}
                  h2-Überschriften, im HTML {info.h2InHtml}.
                </p>
              )
            ) : (
              <p>Der Payload steckt als Skripte im HTML. Mit ihm gleicht React beim Hydrieren den Baum ab.</p>
            )}
          </>
        }
        note="Echtes HTML dieser Seite, nur gelesen. Im Dev-Server anders als im fertigen Build."
      />
    </Mini>
  );
}
