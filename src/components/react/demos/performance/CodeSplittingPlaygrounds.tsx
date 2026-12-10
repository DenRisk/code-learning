'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/code-splitting.css';

/*
 * Drei kleine Playgrounds für performance/code-splitting. Präfix: csp-
 * 1. Echter dynamischer Import: Ein Klick lädt ./codeSplittingKleinesModul per import().
 *    Gemessen: neue Skript-Requests aus Resource Timing (PerformanceObserver), Dauer bis das Promise erfüllt ist.
 * 2. Aufteilungs-Modell: feste, ausgedachte Größen für eine App mit 4 Routen. Reine Rechnung.
 * 3. Wann laden? Modell-Zeitleiste mit ausgedachten Zeiten. Reine Rechnung.
 * Keine Anfragen an fremde Server.
 */

const fmt = (n: number, digits = 0) =>
  (Math.round(n * 10 ** digits) / 10 ** digits || 0).toLocaleString('de-DE', { maximumFractionDigits: digits });
const ms = (n: number) => `${fmt(n, n < 10 ? 1 : 0)} ms`;
const kbBytes = (bytes: number) => `${fmt(bytes / 1024, 1)} kB`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="csp-mini">{children}</div>;
}

function Vals({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="csp-vals">
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Echter dynamischer Import                                                                */
/* ------------------------------------------------------------------------------------------ */

const isScript = (e: PerformanceResourceTiming) => e.initiatorType === 'script' || /\.m?js(\?|#|$)/.test(e.name);

/** Letzter Teil der URL, ohne Query */
const shortName = (url: string) => {
  try {
    const path = new URL(url).pathname;
    return decodeURIComponent(path.slice(path.lastIndexOf('/') + 1)) || path;
  } catch {
    return url;
  }
};

interface Hit {
  name: string;
  bytes: number;
}

interface ImportRun {
  n: number;
  hits: Hit[];
  duration: number;
  evaluations: number;
  greeting: string;
}

interface PageScripts {
  initial: number;
  later: number;
}

/** Skripte dieser Seite: vor dem load-Event gestartet oder danach */
function readPageScripts(extra: PerformanceResourceTiming[]): PageScripts | null {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav || nav.loadEventEnd === 0) return null;
  const seen = new Set<string>();
  let initial = 0;
  let later = 0;
  const all = [...(performance.getEntriesByType('resource') as PerformanceResourceTiming[]), ...extra];
  for (const e of all) {
    const key = `${e.name}@${Math.round(e.startTime)}`;
    if (seen.has(key) || !isScript(e)) continue;
    seen.add(key);
    if (e.startTime <= nav.loadEventEnd) initial += 1;
    else later += 1;
  }
  return { initial, later };
}

export function DynamicImportPlayground() {
  const [runs, setRuns] = useState<ImportRun[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<PageScripts | null>(null);
  const [supported, setSupported] = useState(true);
  const observed = useRef<PerformanceResourceTiming[]>([]);
  const alive = useRef(false);
  const clicks = useRef(0);

  useEffect(() => {
    alive.current = true;
    let po: PerformanceObserver | null = null;
    const types = typeof PerformanceObserver !== 'undefined' ? PerformanceObserver.supportedEntryTypes ?? [] : [];
    if (types.includes('resource')) {
      // Ohne buffered: nur neue Einträge. Sie kommen auch an, wenn der Resource-Timing-Puffer voll ist.
      po = new PerformanceObserver((list) => {
        observed.current.push(...(list.getEntries() as PerformanceResourceTiming[]));
      });
      po.observe({ type: 'resource' });
    } else {
      setSupported(false);
    }
    const update = () => {
      if (alive.current) setPage(readPageScripts(observed.current));
    };
    const t = window.setTimeout(update, 300);
    window.addEventListener('load', update);
    return () => {
      alive.current = false;
      po?.disconnect();
      window.clearTimeout(t);
      window.removeEventListener('load', update);
    };
  }, []);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    const t0 = performance.now();
    try {
      const mod = await import('./codeSplittingKleinesModul');
      const duration = performance.now() - t0;
      const n = ++clicks.current;
      // Resource-Timing-Einträge erscheinen kurz nach dem Ende der Antwort
      window.setTimeout(() => {
        if (!alive.current) return;
        const hits = observed.current
          .filter((e) => e.startTime >= t0 - 1 && isScript(e))
          .map((e) => ({ name: shortName(e.name), bytes: e.encodedBodySize || e.transferSize || 0 }));
        setRuns((r) => [{ n, hits, duration, evaluations: mod.moduleEvaluations(), greeting: mod.makeGreeting(new Date()) }, ...r].slice(0, 2));
        setPage(readPageScripts(observed.current));
        setBusy(false);
      }, 400);
    } catch (e) {
      // Netzwerkfehler oder fehlender Chunk: Promise wird abgelehnt
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }, []);

  const reset = () => {
    setRuns([]);
    setError(null);
    setPage(readPageScripts(observed.current));
  };

  const last = runs[0];

  return (
    <Mini>
      <Playground
        title="import() einmal, zweimal"
        task={<p>Klick zweimal auf den Button und vergleich die Requests.</p>}
        onReset={reset}
        controls={
          <button type="button" className="btn btn-primary csp-btn" onClick={load} disabled={busy}>
            {busy ? 'Lädt …' : runs.length === 0 ? 'Modul laden' : 'Noch einmal laden'}
          </button>
        }
        preview={
          <div className="csp-log" role="log" aria-label="Ergebnisse der Klicks">
            {runs.length === 0 && <p className="csp-empty">Noch kein Klick.</p>}
            {runs.map((r) => (
              <div key={r.n} className="csp-log-item">
                <p className="csp-log-head">
                  <strong>Klick {r.n}:</strong> {r.hits.length === 0 ? 'kein Request' : `${r.hits.length} Skript-Request${r.hits.length > 1 ? 's' : ''}`}, {ms(r.duration)}
                </p>
                {r.hits.map((h, i) => (
                  <p key={i} className="csp-file">
                    <span className="csp-file-url" title={h.name}>
                      {h.name}
                    </span>
                    {h.bytes > 0 && <span className="csp-size">{kbBytes(h.bytes)}</span>}
                  </p>
                ))}
                {r.n === last?.n && <p className="csp-greeting">{r.greeting}</p>}
              </div>
            ))}
          </div>
        }
        result={
          <>
            <Vals
              items={[
                { label: 'Neue Requests', value: last ? String(last.hits.length) : '–' },
                { label: 'Modul ausgeführt', value: last ? `${last.evaluations}×` : '0×' },
                { label: 'Skripte bis load + danach', value: page ? `${page.initial} + ${page.later}` : '…' },
              ]}
            />
          {error ? (
            <p>
              Laden fehlgeschlagen: {error}. Das Promise von <code>import()</code> wurde abgelehnt. Prüf die Verbindung und versuch es noch einmal.
            </p>
          ) : !supported ? (
            <p>Dein Browser meldet keine Resource-Timing-Einträge an einen PerformanceObserver. Das Modul lädt trotzdem.</p>
          ) : last ? (
            last.hits.length > 0 ? (
              <p>Erster Import: Der Chunk kommt übers Netz, der Modulcode läuft einmal.</p>
            ) : (
              <p>Kein Request: Das Modul ist schon da. Der Code läuft nicht noch einmal.</p>
            )
          ) : (
            <p>Die Skripte dieser Seite kamen alle beim Laden. Das Modul ist noch nicht dabei.</p>
          )}
          </>
        }
        note="Aus Resource Timing, auf diesem Gerät gemessen. Das Modul bleibt bis zum Neuladen geladen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Aufteilungs-Modell                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Split = 'eins' | 'route' | 'vendor';
type Target = 'suche' | 'produkt' | 'konto';
type Kind = 'lib' | 'shell' | 'route' | 'mix';

interface File {
  name: string;
  kb: number;
  what: string;
  kind: Kind;
}

// Ausgedachte Größen (kB): Framework 45, Shell 10, UI-Bibliothek 20 (Start, Suche, Produkt), Chart-Bibliothek 60 (nur Konto)
// Seiten-Code: Start 15, Suche 25, Produkt 30, Konto 20
const SPLITS: Record<Split, { start: File[]; nav: Record<Target, File[]> }> = {
  eins: {
    start: [{ name: 'app.js', kb: 225, what: 'alles', kind: 'mix' }],
    nav: { suche: [], produkt: [], konto: [] },
  },
  route: {
    start: [
      { name: 'main.js', kb: 55, what: 'Framework + Shell', kind: 'shell' },
      { name: 'start.js', kb: 35, what: 'Seite + UI-Lib', kind: 'route' },
    ],
    nav: {
      suche: [{ name: 'suche.js', kb: 45, what: 'Seite + UI-Lib', kind: 'route' }],
      produkt: [{ name: 'produkt.js', kb: 50, what: 'Seite + UI-Lib', kind: 'route' }],
      konto: [{ name: 'konto.js', kb: 80, what: 'Seite + Chart-Lib', kind: 'route' }],
    },
  },
  vendor: {
    start: [
      { name: 'framework.js', kb: 45, what: 'Framework', kind: 'lib' },
      { name: 'main.js', kb: 10, what: 'Shell', kind: 'shell' },
      { name: 'ui.js', kb: 20, what: 'UI-Lib, gemeinsam', kind: 'lib' },
      { name: 'start.js', kb: 15, what: 'Seite', kind: 'route' },
    ],
    nav: {
      suche: [{ name: 'suche.js', kb: 25, what: 'Seite', kind: 'route' }],
      produkt: [{ name: 'produkt.js', kb: 30, what: 'Seite', kind: 'route' }],
      konto: [
        { name: 'konto.js', kb: 20, what: 'Seite', kind: 'route' },
        { name: 'chart.js', kb: 60, what: 'Chart-Lib', kind: 'lib' },
      ],
    },
  },
};

const TARGET_LABEL: Record<Target, string> = { suche: 'Suche', produkt: 'Produkt', konto: 'Konto' };
const MAX_KB = 225;

const sumKb = (files: File[]) => files.reduce((a, f) => a + f.kb, 0);

/** Alles, was nach dem Besuch aller vier Seiten übertragen wurde */
function totalAll(split: Split) {
  const s = SPLITS[split];
  return sumKb(s.start) + (Object.keys(s.nav) as Target[]).reduce((a, t) => a + sumKb(s.nav[t]), 0);
}

function FileBars({ files, caption }: { files: File[]; caption: string }) {
  const n = files.length;
  return (
    <div className="csp-files">
      <p className="csp-files-cap">
        {caption}: {sumKb(files)} kB, {n} Request{n === 1 ? '' : 's'}
      </p>
      {files.length === 0 ? (
        <p className="csp-files-none">nichts, schon geladen</p>
      ) : (
        <ul className="csp-file-list">
          {files.map((f) => (
            <li key={f.name} className="csp-file-row">
              <span className="csp-file-name">
                {f.name}
                <span className="sr-only"> ({f.what})</span>
              </span>
              <span className="csp-bar-track" aria-hidden="true">
                <span className={`csp-bar csp-kind-${f.kind}`} style={{ width: `${(f.kb / MAX_KB) * 100}%` }} />
              </span>
              <span className="csp-file-kb">{f.kb} kB</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SplitModelPlayground() {
  const [split, setSplit] = useState<Split>('eins');
  const [target, setTarget] = useState<Target>('suche');
  const s = SPLITS[split];
  const navFiles = s.nav[target];
  const total = totalAll(split);

  const text: Record<Split, string> = {
    eins: 'Alles kommt beim Start, auch die Chart-Lib, die nur Konto braucht. Danach kostet kein Wechsel etwas.',
    route: 'Kleiner Start (main.js: Framework und Shell). Aber jeder Route-Chunk bringt die UI-Lib selbst mit, insgesamt dreimal.',
    vendor: 'Gleich kleiner Start, die UI-Lib (ui.js) lädt nur einmal. Dafür mehr Requests. framework.js und ui.js ändern sich selten und bleiben nach Deploys im Cache.',
  };

  return (
    <Mini>
      <Playground
        title="Ein Bundle oder viele Chunks?"
        task={<p>Wähl Aufteilung und Ziel. Die Werte sind berechnet.</p>}
        onReset={() => {
          setSplit('eins');
          setTarget('suche');
        }}
        controls={
          <div className="csp-two">
            <Select
              label="Aufteilung"
              value={split}
              options={[
                { value: 'eins', label: 'Ein Bundle' },
                { value: 'route', label: 'Pro Route' },
                { value: 'vendor', label: 'Pro Route + gemeinsam' },
              ]}
              onChange={setSplit}
            />
            <Select
              label="Wechsel zu"
              value={target}
              options={[
                { value: 'suche', label: 'Suche' },
                { value: 'produkt', label: 'Produkt' },
                { value: 'konto', label: 'Konto' },
              ]}
              onChange={setTarget}
            />
          </div>
        }
        preview={
          <div className="csp-box">
            <FileBars files={s.start} caption="Start" />
            <FileBars files={navFiles} caption={`→ ${TARGET_LABEL[target]}`} />
          </div>
        }
        result={
          <>
            <Vals items={[{ label: 'Alle 4 Seiten besucht', value: `${total} kB` }]} />
            <p>{text[split]}</p>
          </>
        }
        note="Vereinfachtes Modell mit ausgedachten Größen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wann laden? (Modell)                                                                     */
/* ------------------------------------------------------------------------------------------ */

type When = 'sofort' | 'idle' | 'sichtbar' | 'hover' | 'klick';

// Ausgedachte Zeiten (ms)
const START_DONE = 1000; // Startpaket geladen und ausgeführt, load-Event
const IDLE_GAP = 100; // bis zum Leerlauf nach load
const VISIBLE_AT = 2000; // der Bereich scrollt in den Viewport
const HOVER_LEAD = 300; // Maus liegt so lange vor dem Klick auf dem Button

const WHEN_LABEL: Record<When, string> = {
  sofort: 'sofort mit der Seite',
  idle: 'im Leerlauf nach load',
  sichtbar: 'wenn sichtbar',
  hover: 'bei Hover oder Fokus',
  klick: 'erst beim Klick',
};

function whenModel(when: When, dl: number, click: number) {
  const start = {
    sofort: 0,
    idle: START_DONE + IDLE_GAP,
    sichtbar: VISIBLE_AT,
    hover: click - HOVER_LEAD,
    klick: click,
  }[when];
  const ready = start + dl;
  return { start, ready, wait: Math.max(0, ready - click) };
}

export function WhenToLoadPlayground() {
  const [when, setWhen] = useState<When>('klick');
  const [dl, setDl] = useState(800);
  const [click, setClick] = useState(3000);
  const m = whenModel(when, dl, click);
  const scale = Math.ceil((Math.max(m.ready, click) + 300) / 1000) * 1000;
  const pos = (t: number) => `${(t / scale) * 100}%`;
  const competes = m.start < START_DONE;
  const loadsAlways = when === 'sofort' || when === 'idle';

  let text: string;
  if (m.wait > 0) {
    text = `Der Chunk startet ${when === 'klick' ? 'erst mit dem Klick' : `nur ${ms(click - m.start)} vor dem Klick`}. Der Klick wartet ${ms(m.wait)}: Zeig sofort eine Rückmeldung.`;
  } else if (competes) {
    text = 'Kein Warten. Aber der Chunk lädt parallel zum Startpaket und nimmt ihm Bandbreite.';
  } else {
    text = `Der Chunk ist ${ms(click - m.ready)} vor dem Klick bereit. Kein Warten. ${loadsAlways ? 'Er lädt aber bei jedem Besuch, auch ohne Klick.' : ''}`;
  }
  if (when === 'hover') text += ' Touch-Geräte haben kein Hover.';

  return (
    <Mini>
      <Playground
        title="Wann lädt der Chunk?"
        task={<p>Wähl einen Auslöser. Die Werte sind berechnet.</p>}
        onReset={() => {
          setWhen('klick');
          setDl(800);
          setClick(3000);
        }}
        controls={
          <>
            <Select
              label="Chunk laden"
              value={when}
              options={(Object.keys(WHEN_LABEL) as When[]).map((w) => ({ value: w, label: WHEN_LABEL[w] }))}
              onChange={setWhen}
            />
            <div className="csp-two">
              <Slider label="Ladezeit" value={dl} min={100} max={2000} step={100} unit=" ms" onChange={setDl} />
              <Slider label="Klick bei" value={click} min={2200} max={6000} step={100} unit=" ms" onChange={setClick} />
            </div>
          </>
        }
        preview={
          <div className="csp-tl" role="img" aria-label={`Zeitleiste: Startpaket bis ${START_DONE} ms, Chunk lädt von ${Math.round(m.start)} bis ${Math.round(m.ready)} ms, Klick bei ${click} ms.`}>
            <div className="csp-tl-row">
              <span className="csp-tl-label">Startpaket</span>
              <span className="csp-tl-track">
                <span className="csp-tl-bar csp-tl-main" style={{ left: 0, width: pos(START_DONE) }} />
              </span>
            </div>
            <div className="csp-tl-row">
              <span className="csp-tl-label">Chunk</span>
              <span className="csp-tl-track">
                <span className="csp-tl-bar csp-tl-chunk" style={{ left: pos(m.start), width: pos(m.ready - m.start) }} />
                {m.wait > 0 && <span className="csp-tl-bar csp-tl-wait" style={{ left: pos(click), width: pos(m.wait) }} />}
              </span>
            </div>
            <div className="csp-tl-row">
              <span className="csp-tl-label">Ereignisse</span>
              <span className="csp-tl-track csp-tl-events">
                <span className="csp-tl-mark csp-tl-visible" style={{ left: pos(VISIBLE_AT) }} />
                <span className="csp-tl-mark csp-tl-click" style={{ left: pos(click) }} />
              </span>
            </div>
            <p className="csp-tl-legend" aria-hidden="true">
              <span className="csp-key csp-key-visible" /> sichtbar <span className="csp-key csp-key-click" /> Klick <span className="csp-key csp-key-wait" /> Warten
              <span className="csp-tl-scale">0–{fmt(scale / 1000, 0)} s</span>
            </p>
          </div>
        }
        result={
          <>
            <Vals
              items={[
                { label: 'Warten', value: ms(m.wait) },
                { label: 'Ohne Klick', value: loadsAlways ? 'ja' : when === 'sichtbar' ? 'wenn gescrollt' : when === 'hover' ? 'bei Hover' : 'nein' },
              ]}
            />
            <p>{text}</p>
          </>
        }
        note="Vereinfachtes Modell mit ausgedachten Zeiten, siehe Text."
      />
    </Mini>
  );
}
