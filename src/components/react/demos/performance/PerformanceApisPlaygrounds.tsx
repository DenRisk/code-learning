'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/performance-apis.css';

/*
 * Vier kleine Playgrounds für performance/performance-apis.
 * 1. Was liegt im Puffer? Echte Einträge dieses Tabs: getEntriesByType gegen PerformanceObserver mit buffered.
 * 2. Resource-Einträge: echte Einträge dieser Seite, Phasen und Größen.
 * 3. RUM-Nutzlast: echte Werte dieses Besuchs, gesendet wird nichts. Nur ein Protokoll bei visibilitychange.
 * 4. p75 statt Mittelwert: reine Rechnung mit festen Beispielwerten.
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const fmtMs = (n: number) => (n >= 10000 ? `${(n / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} s` : `${fmt(n)} ms`);
const fmtKb = (bytes: number) =>
  bytes === 0 ? '0' : bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kB`;
const fmtS = (ms: number) => `${(ms / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="papi-mini">{children}</div>;
}

const hasObserver = () => typeof PerformanceObserver !== 'undefined' && Array.isArray(PerformanceObserver.supportedEntryTypes);

/* ------------------------------------------------------------------------------------------ */
/* 1. Was liegt im Puffer?                                                                    */
/* ------------------------------------------------------------------------------------------ */

interface TypeCount {
  type: string;
  timeline: number;
  observer: number;
}

/** Zählt je unterstütztem Typ: getEntriesByType und PerformanceObserver mit buffered: true */
function countEntries(): TypeCount[] {
  return PerformanceObserver.supportedEntryTypes.map((type) => {
    const timeline = performance.getEntriesByType(type).length;
    let observer = 0;
    try {
      const po = new PerformanceObserver(() => {});
      po.observe({ type, buffered: true });
      // Laut Performance Timeline landen gepufferte Einträge sofort im Puffer des Observers
      observer = po.takeRecords().length;
      po.disconnect();
    } catch {
      observer = 0;
    }
    return { type, timeline, observer };
  });
}

type ReadMode = 'timeline' | 'observer';

export function EntryBufferPlayground() {
  const [mode, setMode] = useState<ReadMode>('timeline');
  const [counts, setCounts] = useState<TypeCount[] | 'unsupported' | null>(null);

  const recount = useCallback(() => setCounts(hasObserver() ? countEntries() : 'unsupported'), []);

  useEffect(() => {
    recount();
    // Nach dem Laden kommen noch Einträge dazu (Paint, LCP, nachgeladene Skripte)
    const t = window.setTimeout(recount, 2000);
    return () => window.clearTimeout(t);
  }, [recount]);

  const list = Array.isArray(counts) ? counts : null;
  const n = (c: TypeCount) => (mode === 'timeline' ? c.timeline : c.observer);
  const total = list ? list.reduce((s, c) => s + n(c), 0) : 0;
  const hidden = list ? list.filter((c) => c.timeline === 0 && c.observer > 0) : [];
  // Nur Typen mit Einträgen zeigen, der Rest als Zahl: hält den Playground kurz
  const shown = list ? list.filter((c) => c.timeline > 0 || c.observer > 0) : [];
  const empty = list ? list.length - shown.length : 0;

  const computed: ComputedValue[] = list
    ? [
        { label: 'Einträge / Typen', value: `${total} / ${list.length}` },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Was liegt im Puffer?"
        task={<p>Echte Einträge dieses Tabs. Welche Typen sieht nur der Observer?</p>}
        onReset={() => {
          setMode('timeline');
          recount();
        }}
        controls={
          <Segmented
            label="Lesen mit"
            value={mode}
            options={[
              { value: 'timeline', label: 'getEntriesByType' },
              { value: 'observer', label: 'Observer' },
            ]}
            onChange={(v) => {
              setMode(v);
              recount();
            }}
          />
        }
        preview={
          counts === 'unsupported' ? (
            <p className="papi-warn">Dein Browser kennt PerformanceObserver.supportedEntryTypes nicht.</p>
          ) : !list ? (
            <p className="papi-wait">Zähle Einträge …</p>
          ) : (
            <div className="papi-box">
              <ul className="papi-chips" aria-label="Eintragstypen mit Anzahl">
                {shown.map((c) => {
                  const only = mode === 'timeline' && c.timeline === 0 && c.observer > 0;
                  return (
                    <li key={c.type} className="papi-chip" data-only={only ? '' : undefined}>
                      <code>{c.type}</code> <b>{n(c)}</b>
                      {only && <span className="papi-sr"> (nur per Observer: {c.observer})</span>}
                    </li>
                  );
                })}
              </ul>
              <p className="papi-legend">
                {mode === 'timeline' && hidden.length > 0 && (
                  <>
                    <span className="papi-key-only" aria-hidden="true" /> nur per Observer.{' '}
                  </>
                )}
                {empty > 0 && `${empty} Typen ohne Einträge.`}
              </p>
            </div>
          )
        }
        computed={computed}
        result={
          list ? (
            <p>
              {mode === 'timeline'
                ? hidden.length > 0
                  ? `Laut Registry nicht in der Timeline: ${hidden.map((c) => c.type).join(', ')}.`
                  : 'Gerade gibt es keinen Typ, den nur der Observer sieht.'
                : 'Mit buffered: true sieht der Observer auch frühere Einträge, auch diese Typen.'}
            </p>
          ) : null
        }
        note="Auf diesem Gerät gezählt."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Resource-Einträge dieser Seite                                                          */
/* ------------------------------------------------------------------------------------------ */

type Res = PerformanceResourceTiming & { renderBlockingStatus?: string; responseStatus?: number; deliveryType?: string };

const keyOf = (e: PerformanceEntry) => `${e.name}|${e.startTime}`;

function shortName(url: string) {
  let last = url;
  try {
    const u = new URL(url);
    last = u.pathname.split('/').filter(Boolean).pop() ?? u.host;
  } catch {
    /* keine URL: so lassen */
  }
  return last.length > 28 ? `…${last.slice(-27)}` : last;
}

interface Bar {
  label: string;
  start: number;
  end: number;
}

function sizeText(e: Res, details: boolean) {
  const t = e.transferSize;
  const enc = e.encodedBodySize;
  const dec = e.decodedBodySize;
  if (t === 0 && enc === 0 && dec === 0)
    return details
      ? 'Alle Größen 0: Die Antwort war leer, oder sie kam von einer fremden Herkunft ohne CORS.'
      : 'Alle Größen 0 und keine Phasen: fremde Herkunft ohne Timing-Allow-Origin bzw. CORS.';
  if (t === 0) return 'transferSize 0 mit Body: aus dem lokalen Cache, nichts ging übers Netz.';
  if (t === 300 && enc > 0) return 'transferSize 300: nur revalidiert (304). Die 300 stehen pauschal für die Header, der Body kam aus dem Cache.';
  const zip = dec > enc * 1.05 ? ` Entpackt ${fmt(dec / enc)}-mal so groß.` : ' Nicht komprimiert.';
  return `Übers Netz: Body plus ${fmt(t - enc)} Bytes für die Header.${zip}`;
}

export function ResourceExplorerPlayground() {
  const [entries, setEntries] = useState<Res[] | 'unsupported' | null>(null);
  const [sel, setSel] = useState<string>('');

  useEffect(() => {
    if (!hasObserver() || !PerformanceObserver.supportedEntryTypes.includes('resource')) {
      setEntries('unsupported');
      return;
    }
    const seen = new Map<string, Res>();
    const add = (list: PerformanceEntryList) => {
      for (const e of list) seen.set(keyOf(e), e as Res);
      setEntries([...seen.values()].sort((a, b) => a.startTime - b.startTime));
    };
    const po = new PerformanceObserver((l) => add(l.getEntries()));
    po.observe({ type: 'resource', buffered: true });
    add(po.takeRecords());
    return () => po.disconnect();
  }, []);

  const list = Array.isArray(entries) ? entries : null;
  // Standard: erstes render-blockierendes CSS, sonst der erste Eintrag
  const fallback = list ? (list.find((e) => e.renderBlockingStatus === 'blocking') ?? list[0]) : undefined;
  const e = (list && list.find((x) => keyOf(x) === sel)) ?? fallback;

  const details = !!e && (e.requestStart > 0 || e.responseStart > 0);
  const bars: Bar[] = e && details
    ? [
        { label: 'Vor Anfrage', start: e.startTime, end: e.requestStart },
        { label: 'Bis 1. Byte', start: e.requestStart, end: e.responseStart },
        { label: 'Download', start: e.responseStart, end: e.responseEnd },
      ]
    : [];
  const span = e ? Math.max(e.duration, 0.1) : 1;
  const dns = e ? e.domainLookupEnd - e.domainLookupStart : 0;
  const conn = e ? e.connectEnd - e.connectStart : 0;
  const sizes = e
    ? [
        { label: 'transferSize', v: e.transferSize },
        { label: 'encodedBodySize', v: e.encodedBodySize },
        { label: 'decodedBodySize', v: e.decodedBodySize },
      ]
    : [];
  const maxSize = Math.max(1, ...sizes.map((s) => s.v));

  const computed: ComputedValue[] = e
    ? [
        { label: 'duration', value: fmtMs(e.duration) },
        ...(details && dns + conn > 0 ? [{ label: 'DNS + Verbindung', value: fmtMs(dns + conn) }] : []),
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Ein Resource-Eintrag"
        task={<p>Echte Einträge dieser Seite. Lade neu und such eine Datei mit transferSize 0.</p>}
        onReset={() => setSel('')}
        controls={
          <>
            {list && list.length > 0 && e ? (
              <Select
                label={`Eintrag (${list.length} geladen)`}
                value={keyOf(e)}
                options={list.map((x, i) => ({ value: keyOf(x), label: `${i + 1}. ${x.initiatorType}: ${shortName(x.name)}` }))}
                onChange={setSel}
              />
            ) : (
              <p className="papi-wait">{entries === 'unsupported' ? 'Resource Timing fehlt.' : 'Lese Einträge …'}</p>
            )}
          </>
        }
        preview={
          entries === 'unsupported' ? (
            <p className="papi-warn">Dein Browser liefert keine Einträge vom Typ resource.</p>
          ) : !e ? (
            <p className="papi-wait">Noch keine Einträge.</p>
          ) : (
            <div className="papi-box">
              <p className="papi-tags">
                <code>{e.initiatorType}</code>
                {e.nextHopProtocol && <code>{e.nextHopProtocol}</code>}
                {e.renderBlockingStatus && <code>{e.renderBlockingStatus}</code>}
                {typeof e.responseStatus === 'number' && <code>{e.responseStatus}</code>}
                {e.deliveryType && <code>{e.deliveryType}</code>}
              </p>
              {details ? (
                <div className="papi-tl" role="table" aria-label="Phasen des Eintrags in Millisekunden">
                  {bars.map((b) => {
                    const dur = Math.max(0, b.end - b.start);
                    return (
                      <div className="papi-tl-row" role="row" key={b.label}>
                        <span className="papi-tl-label" role="rowheader">
                          {b.label}
                        </span>
                        <span className="papi-tl-track" role="cell" aria-label={`${fmt(dur)} ms`}>
                          <span
                            className="papi-tl-bar"
                            style={{ left: `${((b.start - e.startTime) / span) * 100}%`, width: `max(2px, ${(dur / span) * 100}%)` }}
                          />
                        </span>
                        <span className="papi-tl-ms" role="cell">
                          {fmtMs(dur)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="papi-wait">Keine Phasen: requestStart und responseStart sind 0.</p>
              )}
              <div className="papi-tl" role="table" aria-label="Größenfelder des Eintrags">
                {sizes.map((s) => (
                  <div className="papi-tl-row" role="row" key={s.label}>
                    <span className="papi-tl-label papi-mono" role="rowheader">
                      {s.label}
                    </span>
                    <span className="papi-tl-track" role="cell" aria-label={`${s.v} Bytes`}>
                      <span className="papi-tl-bar papi-size" style={{ left: 0, width: s.v ? `max(2px, ${(s.v / maxSize) * 100}%)` : '0' }} />
                    </span>
                    <span className="papi-tl-ms" role="cell">
                      {fmtKb(s.v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        }
        computed={computed}
        result={e ? <p>{sizeText(e, details)}</p> : null}
        note="Auf diesem Gerät gemessen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. RUM: Was würde gesendet?                                                                */
/* ------------------------------------------------------------------------------------------ */

type Rate = '1' | '0.25' | '0.1';

interface Flush {
  at: number;
  bytes: number;
  sampled: boolean;
}

interface Metrics {
  ttfb?: number;
  fcp?: number;
  lcp?: number;
}

export function RumPayloadPlayground() {
  const [rate, setRate] = useState<Rate>('0.25');
  const [roll, setRoll] = useState<number | null>(null);
  const [metrics, setMetrics] = useState<Metrics>({});
  const [navType, setNavType] = useState('');
  const [path, setPath] = useState('');
  const [log, setLog] = useState<Flush[]>([]);
  const payloadRef = useRef('');
  const sampledRef = useRef(false);

  useEffect(() => {
    // Einmal pro Seitenaufruf würfeln, nicht pro Kennzahl
    setRoll(Math.random());
    setPath(window.location.pathname);
    const nav = performance.getEntriesByType?.('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav) {
      setNavType(nav.type);
      if (nav.responseStart > 0) setMetrics((m) => ({ ...m, ttfb: Math.round(nav.responseStart) }));
    }
    const observers: PerformanceObserver[] = [];
    const watch = (type: string, cb: (list: PerformanceEntryList) => void) => {
      if (!hasObserver() || !PerformanceObserver.supportedEntryTypes.includes(type)) return;
      const po = new PerformanceObserver((l) => cb(l.getEntries()));
      po.observe({ type, buffered: true });
      observers.push(po);
    };
    watch('paint', (list) => {
      const fcp = list.find((x) => x.name === 'first-contentful-paint');
      if (fcp) setMetrics((m) => ({ ...m, fcp: Math.round(fcp.startTime) }));
    });
    watch('largest-contentful-paint', (list) => {
      const last = list[list.length - 1];
      if (last) setMetrics((m) => ({ ...m, lcp: Math.round(last.startTime) }));
    });
    const onVis = () => {
      if (document.visibilityState !== 'hidden') return;
      const body = payloadRef.current;
      setLog((l) => [{ at: performance.now(), bytes: new TextEncoder().encode(body).length, sampled: sampledRef.current }, ...l].slice(0, 2));
      // Hier stünde in echt: navigator.sendBeacon('/rum', body). Diese Demo sendet nichts.
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      observers.forEach((o) => o.disconnect());
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const r = Number(rate);
  const sampled = roll !== null && roll < r;
  // Kurz formatiert: metrics in einer Zeile, damit die Vorschau klein bleibt
  const payload = `{
  "page": ${JSON.stringify(path)},
  "navType": ${JSON.stringify(navType)},
  "sampleRate": ${r},
  "metrics": ${JSON.stringify(metrics)}
}`;
  const compact = JSON.stringify({ page: path, navType, sampleRate: r, metrics });
  useEffect(() => {
    payloadRef.current = compact;
    sampledRef.current = sampled;
  }, [compact, sampled]);
  const bytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(compact).length : compact.length;

  const computed: ComputedValue[] =
    roll === null
      ? []
      : [
          { label: 'Zufallszahl', value: roll.toLocaleString('de-DE', { maximumFractionDigits: 2 }) },
          { label: `Stichprobe (< ${rate.replace('.', ',')})`, value: sampled ? `ja, ${bytes} Bytes` : 'nein' },
        ];

  return (
    <Mini>
      <Playground
        title="Was würde gesendet?"
        task={<p>Echte Werte dieses Besuchs. Wechsle kurz den Tab und komm zurück.</p>}
        onReset={() => {
          setRate('0.25');
          setLog([]);
        }}
        controls={
          <Segmented
            label="Sampling-Rate"
            value={rate}
            options={[
              { value: '1', label: '100 %' },
              { value: '0.25', label: '25 %' },
              { value: '0.1', label: '10 %' },
            ]}
            onChange={setRate}
          />
        }
        preview={
          <div className="papi-box">
            <pre className="papi-json" tabIndex={0} aria-label="Nutzlast als JSON">
              {roll === null ? '…' : sampled ? payload : '// nicht in der Stichprobe: kein Senden'}
            </pre>
            <ul className="papi-log" aria-live="polite" aria-label="Protokoll bei visibilitychange">
              {log.length === 0 ? (
                <li className="papi-wait">Noch kein visibilitychange zu hidden.</li>
              ) : (
                log.map((f) => (
                  <li key={f.at}>
                    hidden bei {fmtS(f.at)}: {f.sampled ? `würde ${f.bytes} Bytes senden` : 'nichts zu senden'}
                  </li>
                ))
              )}
            </ul>
          </div>
        }
        computed={computed}
        result={
          roll === null ? null : (
          <p>
            {sampled
              ? 'In der Stichprobe: Wird der Tab versteckt, ginge die Nutzlast per sendBeacon raus.'
              : 'Nicht in der Stichprobe: Dieser Besuch sendet nichts.'}{' '}
            {metrics.lcp === undefined && 'LCP fehlt, z.B. weil der Tab beim Laden im Hintergrund war.'}
          </p>
          )
        }
        note="Auf diesem Gerät gemessen. Die Demo sendet nichts, sie schreibt nur ins Protokoll."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. p75 statt Mittelwert                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** Erfundene Beispielwerte für LCP in ms, nur für die Rechnung */
const BASE = [800, 950, 1100, 1200, 1300, 1450, 1600, 1750, 1900, 2050, 2200, 2400];
const GOOD = 2500;
const POOR = 4000;

const p75 = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.75) - 1];
};
const rating = (ms: number) => (ms <= GOOD ? 'gut' : ms <= POOR ? 'mittel' : 'schlecht');

export function PercentilePlayground() {
  const [slow, setSlow] = useState(1);
  const [slowMs, setSlowMs] = useState(20000);
  const values = [...BASE.slice(0, BASE.length - slow), ...Array.from({ length: slow }, () => slowMs)];
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const p = p75(values);
  const max = Math.max(20000, ...values);
  const pos = (v: number) => `${(v / max) * 100}%`;

  // Punkte, die sich überdecken würden, übereinander stapeln
  const dots: { v: number; row: number }[] = [];
  for (const v of [...values].sort((a, b) => a - b)) {
    const near = dots.filter((d) => Math.abs(d.v - v) / max < 0.03);
    let row = 0;
    while (near.some((d) => d.row === row)) row++;
    dots.push({ v, row });
  }

  return (
    <Mini>
      <Playground
        title="p75 gegen Mittelwert"
        task={<p>Zwölf erfundene LCP-Werte, nur gerechnet. Ab wann kippt p75?</p>}
        onReset={() => {
          setSlow(1);
          setSlowMs(20000);
        }}
        controls={
          <>
            <Slider label="Langsame Besuche (von 12)" value={slow} min={0} max={6} onChange={setSlow} />
            <Slider label="So langsam (s)" value={slowMs / 1000} min={3} max={20} unit=" s" onChange={(v) => setSlowMs(v * 1000)} />
          </>
        }
        preview={
          <div className="papi-box">
            <div
              className="papi-strip"
              role="img"
              aria-label={`12 Besuche auf einer Achse von 0 bis ${fmtS(max)}. Mittelwert ${fmtS(mean)}, p75 ${fmtS(p)}.`}
            >
              <span className="papi-good-zone" style={{ width: pos(GOOD) }} />
              {dots.map((d, i) => (
                <span key={i} className="papi-dot" data-slow={d.v > BASE[BASE.length - 1] ? '' : undefined} style={{ left: pos(d.v), bottom: `${3 + d.row * 6}px` }} />
              ))}
              <span className="papi-line papi-line-p75" style={{ left: pos(p) }} />
              <span className="papi-line papi-line-mean" style={{ left: pos(mean) }} />
            </div>
            <p className="papi-axis">
              <span aria-hidden="true">0 s</span>
              <span>
                <span className="papi-key papi-key-p75" aria-hidden="true" /> p75 <span className="papi-key papi-key-mean" aria-hidden="true" /> Mittelwert
              </span>
              <span aria-hidden="true">{fmtS(max)}</span>
            </p>
          </div>
        }
        computed={[
          { label: 'Mittelwert', value: `${fmtS(mean)}, ${rating(mean)}` },
          { label: 'p75', value: `${fmtS(p)}, ${rating(p)}` },
        ]}
        result={
          <p>
            {slow <= 3
              ? mean > GOOD
                ? `${slow} von 12 langsam: p75 bleibt, der Mittelwert kippt schon.`
                : `${slow} von 12 langsam: p75 bleibt. Ein Viertel darf langsam sein.`
              : `${slow} von 12 langsam: mehr als ein Viertel, p75 springt auf ${fmtS(p)}.`}
          </p>
        }
        note="p75 nach Nearest-Rank. Grün: gut bis 2,5 s laut web.dev."
      />
    </Mini>
  );
}
