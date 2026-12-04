'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/ressourcen-laden.css';

// "Was hat diese Seite geladen?": echte Messung auf der Lektionsseite selbst.
// Quellen: performance.getEntriesByType('navigation' | 'resource' | 'paint') und ein
// PerformanceObserver für 'largest-contentful-paint'. Nichts davon ist simuliert.
// Zusätzlich leitet die Demo aus dem DOM eine vereinfachte Erwartung ab (blockiert oder nicht)
// und vergleicht sie mit renderBlockingStatus, wo der Browser es unterstützt.

type Status = 'blocking' | 'non-blocking';
type Expect = Status | 'unklar';

interface Row {
  key: string;
  url: string;
  short: string;
  type: string;
  /** null = Browser kennt renderBlockingStatus nicht */
  status: Status | null;
  expect: Expect;
  why: string;
  transfer: number;
  decoded: number;
  start: number;
  responseStart: number;
  end: number;
  /** transferSize 0, aber Inhalt vorhanden: laut Resource Timing ein Treffer im lokalen Cache */
  cached: boolean;
  /** transferSize genau 300: laut Resource Timing ein revalidierter Cache-Eintrag (nur Header-Pauschale) */
  revalidated: boolean;
}

interface Snapshot {
  rows: Row[];
  supported: boolean;
  navName: string | null;
  fcp: number | null;
  dcl: number | null;
  loadEnd: number | null;
  resourceCount: number;
}

interface Lcp {
  time: number;
  what: string;
}

const SORTS = [
  { value: 'start', label: 'Startzeit' },
  { value: 'duration', label: 'Dauer' },
  { value: 'size', label: 'Übertragene Größe' },
] as const;
type Sort = (typeof SORTS)[number]['value'];

const ms = (v: number) => `${Math.round(v).toLocaleString('de-DE')} ms`;
function bytes(v: number) {
  if (v < 1000) return `${v.toLocaleString('de-DE')} B`;
  return `${(v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kB`;
}

function shortName(url: string) {
  try {
    const u = new URL(url);
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? u.pathname) || '/';
    return last.length > 34 ? `${last.slice(0, 16)}…${last.slice(-14)}` : last;
  } catch {
    return url.slice(0, 34);
  }
}

const sameUrl = (a: string, b: string) => a.split('#')[0] === b.split('#')[0];

function hasRenderToken(el: Element) {
  return (el.getAttribute('blocking') ?? '').toLowerCase().split(/\s+/).includes('render');
}

/** Vereinfachte Erwartung aus dem DOM: Wäre diese Ressource laut den Regeln der Lektion render-blocking? */
function expectFor(e: PerformanceResourceTiming): { expect: Expect; why: string } {
  if (e.initiatorType === 'navigation') return { expect: 'unklar', why: 'Das HTML-Dokument selbst' };
  const links = [...document.querySelectorAll('link[href]')].filter((l) => sameUrl((l as HTMLLinkElement).href, e.name)) as HTMLLinkElement[];
  const scripts = [...document.scripts].filter((s) => s.src && sameUrl(s.src, e.name));

  for (const el of [...links, ...scripts]) {
    if (hasRenderToken(el)) return { expect: 'blocking', why: 'hat blocking="render"' };
  }
  const sheet = links.find((l) => l.relList.contains('stylesheet'));
  if (sheet) {
    const media = sheet.media || 'all';
    if (sheet.disabled) return { expect: 'non-blocking', why: 'Stylesheet ist disabled' };
    if (!sheet.closest('head')) return { expect: 'non-blocking', why: 'Stylesheet steht nicht im head' };
    if (!matchMedia(media).matches) return { expect: 'non-blocking', why: `media="${media}" passt gerade nicht` };
    return { expect: 'blocking', why: media === 'all' ? 'Stylesheet im head' : `Stylesheet im head, media="${media}" passt` };
  }
  const script = scripts[0];
  if (script) {
    if (script.type === 'module') return { expect: 'non-blocking', why: 'type="module" (automatisch verzögert)' };
    if (script.async) return { expect: 'non-blocking', why: 'async' };
    if (script.defer) return { expect: 'non-blocking', why: 'defer' };
    if (!script.closest('head')) return { expect: 'non-blocking', why: 'Skript im body' };
    return { expect: 'blocking', why: 'klassisches Skript im head ohne async/defer' };
  }
  const hint = links.find((l) => l.relList.contains('preload') || l.relList.contains('modulepreload') || l.relList.contains('prefetch'));
  if (hint) return { expect: 'non-blocking', why: `<link rel="${hint.rel}">: lädt nur, blockiert nicht` };
  if (e.initiatorType === 'css') {
    if (/\.css(\?|$)/.test(new URL(e.name, location.href).pathname)) {
      return { expect: 'unklar', why: '@import aus einem Stylesheet: blockiert, wenn das Stylesheet blockiert' };
    }
    return { expect: 'non-blocking', why: 'aus CSS geladen (url(), @font-face)' };
  }
  if (e.initiatorType === 'img' || e.initiatorType === 'image') return { expect: 'non-blocking', why: 'Bild' };
  if (e.initiatorType === 'fetch' || e.initiatorType === 'xmlhttprequest') return { expect: 'non-blocking', why: 'per Skript angefordert' };
  if (links.length || scripts.length) return { expect: 'non-blocking', why: 'kein Stylesheet, kein klassisches Skript' };
  return { expect: 'unklar', why: 'kein passendes Element (mehr) im DOM' };
}

function toRow(e: PerformanceResourceTiming, i: number): Row {
  const { expect, why } = expectFor(e);
  const raw = (e as PerformanceResourceTiming & { renderBlockingStatus?: string }).renderBlockingStatus;
  const status: Status | null = raw === 'blocking' || raw === 'non-blocking' ? raw : null;
  const start = e.initiatorType === 'navigation' ? 0 : e.startTime;
  return {
    key: `${i}-${e.name}`,
    url: e.name,
    short: e.initiatorType === 'navigation' ? 'Dokument (HTML)' : shortName(e.name),
    type: e.initiatorType || 'other',
    status,
    expect,
    why,
    transfer: e.transferSize,
    decoded: e.decodedBodySize,
    start,
    responseStart: e.responseStart,
    end: e.responseEnd,
    cached: e.transferSize === 0 && e.decodedBodySize > 0,
    revalidated: e.transferSize === 300 && e.decodedBodySize > 0,
  };
}

function read(): Snapshot {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const fcpEntry = performance.getEntriesByType('paint').find((p) => p.name === 'first-contentful-paint');
  const supported = typeof PerformanceResourceTiming !== 'undefined' && 'renderBlockingStatus' in PerformanceResourceTiming.prototype;
  const all = nav ? [nav as PerformanceResourceTiming, ...res] : res;
  return {
    rows: all.map(toRow),
    supported,
    navName: nav?.name ?? null,
    fcp: fcpEntry ? fcpEntry.startTime : null,
    dcl: nav && nav.domContentLoadedEventStart > 0 ? nav.domContentLoadedEventStart : null,
    loadEnd: nav && nav.loadEventEnd > 0 ? nav.loadEventEnd : null,
    resourceCount: res.length,
  };
}

function lcpLabel(entry: PerformanceEntry & { element?: Element | null; url?: string }) {
  const el = entry.element;
  if (!el) return entry.url ? shortName(entry.url) : 'Element nicht mehr im DOM';
  const tag = el.tagName.toLowerCase();
  if (entry.url) return `<${tag}> ${shortName(entry.url)}`;
  const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ');
  return `<${tag}> „${text.length > 40 ? `${text.slice(0, 40)}…` : text}“`;
}

export default function LoadedResourcesPlayground() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [lcp, setLcp] = useState<Lcp | null>(null);
  const [lcpSupported, setLcpSupported] = useState(true);
  const [type, setType] = useState('alle');
  const [onlyBlocking, setOnlyBlocking] = useState(false);
  const [sort, setSort] = useState<Sort>('start');
  const [readAt, setReadAt] = useState(0);

  const refresh = useCallback(() => {
    setSnap(read());
    setReadAt(Math.round(performance.now()));
  }, []);

  useEffect(() => {
    refresh();
    // Nach dem load-Event und kurz danach noch einmal lesen: Bis dahin kommen weitere Einträge dazu.
    const onLoad = () => window.setTimeout(refresh, 300);
    if (document.readyState !== 'complete') window.addEventListener('load', onLoad, { once: true });
    const t = window.setTimeout(refresh, 2500);
    return () => {
      window.removeEventListener('load', onLoad);
      window.clearTimeout(t);
    };
  }, [refresh]);

  useEffect(() => {
    const types = typeof PerformanceObserver !== 'undefined' ? PerformanceObserver.supportedEntryTypes ?? [] : [];
    if (!types.includes('largest-contentful-paint')) {
      setLcpSupported(false);
      return;
    }
    const po = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1] as PerformanceEntry & { renderTime?: number; loadTime?: number; element?: Element | null; url?: string };
      if (!last) return;
      const time = last.startTime || last.renderTime || last.loadTime || 0;
      setLcp({ time, what: lcpLabel(last) });
    });
    po.observe({ type: 'largest-contentful-paint', buffered: true });
    return () => po.disconnect();
  }, []);

  const reset = () => {
    setType('alle');
    setOnlyBlocking(false);
    setSort('start');
    refresh();
  };

  const typeOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of snap?.rows ?? []) counts.set(r.type, (counts.get(r.type) ?? 0) + 1);
    return [
      { value: 'alle', label: `alle (${snap?.rows.length ?? 0})` },
      ...[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ value: t, label: `${t} (${n})` })),
    ];
  }, [snap]);

  const rows = useMemo(() => {
    let list = snap?.rows ?? [];
    if (type !== 'alle') list = list.filter((r) => r.type === type);
    if (onlyBlocking) list = list.filter((r) => r.status === 'blocking');
    const by: Record<Sort, (r: Row) => number> = {
      start: (r) => r.start,
      duration: (r) => -(r.end - r.start),
      size: (r) => -r.transfer,
    };
    return [...list].sort((a, b) => by[sort](a) - by[sort](b));
  }, [snap, type, onlyBlocking, sort]);

  if (!snap) {
    return (
      <div className="rl-loading" role="status">
        Lese die Performance-Einträge dieser Seite …
      </div>
    );
  }

  const all = snap.rows;
  const blocking = all.filter((r) => r.status === 'blocking');
  const lastBlockingEnd = blocking.length ? Math.max(...blocking.map((r) => r.end)) : null;
  const mismatches = snap.supported ? all.filter((r) => r.status && r.expect !== 'unklar' && r.status !== r.expect) : [];
  const transferSum = all.reduce((s, r) => s + r.transfer, 0);
  const decodedSum = all.reduce((s, r) => s + r.decoded, 0);
  const cachedCount = all.filter((r) => r.cached).length;
  const revalidatedCount = all.filter((r) => r.revalidated).length;
  const softNav = snap.navName !== null && !sameUrl(snap.navName, location.href);
  const scaleMax = Math.max(1, ...rows.map((r) => r.end), snap.fcp ?? 0, lcp?.time ?? 0);
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / scaleMax) * 100))}%`;

  const computed: ComputedValue[] = [
    { label: 'Einträge', value: `${all.length}`, hint: `1 Navigation + ${snap.resourceCount} Ressourcen` },
    {
      label: 'renderBlockingStatus',
      value: snap.supported ? `${blocking.length} × blocking` : 'nicht unterstützt',
      hint: snap.supported ? 'Wert des Browsers pro Eintrag' : 'Dein Browser liefert das Feld nicht. Die Spalte zeigt dann nur die Erwartung.',
    },
    { label: 'First Contentful Paint', value: snap.fcp !== null ? ms(snap.fcp) : 'kein Eintrag', hint: 'Paint Timing, ab Start der Navigation' },
    {
      label: 'Largest Contentful Paint',
      value: !lcpSupported ? 'nicht unterstützt' : lcp ? ms(lcp.time) : 'noch kein Eintrag',
      hint: lcp ? `letzter Kandidat: ${lcp.what}` : undefined,
    },
    {
      label: 'Letzte blocking-Ressource fertig',
      value: lastBlockingEnd !== null ? ms(lastBlockingEnd) : '–',
      hint: 'größtes responseEnd aller Einträge mit blocking',
    },
    { label: 'Übertragen / dekodiert', value: `${bytes(transferSum)} / ${bytes(decodedSum)}`, hint: `transferSize 0 (lokaler Cache): ${cachedCount}, genau 300 B (revalidiert): ${revalidatedCount}` },
  ];

  const fcpBeforeBlocking = snap.fcp !== null && lastBlockingEnd !== null && snap.fcp + 1 < lastBlockingEnd;

  return (
    <Playground
      title="Was hat diese Seite geladen?"
      task={
        <p>
          Die Tabelle liest live aus deinem Browser, was <strong>diese Lektionsseite</strong> geladen hat. Filtere nach
          Typ, zeig nur die render-blocking Einträge und vergleiche sie mit dem ersten Rendern (FCP). Lade die Seite mit
          und ohne Cache neu und achte auf <code>transferSize</code>.
        </p>
      }
      controls={
        <>
          <Select label="Typ (initiatorType)" value={type} options={typeOptions} onChange={setType} />
          <Toggle label="Nur render-blocking" hint="laut renderBlockingStatus" checked={onlyBlocking} onChange={setOnlyBlocking} />
          <Select label="Sortieren nach" value={sort} options={SORTS} onChange={(v) => setSort(v as Sort)} />
          <button type="button" className="btn btn-ghost rl-refresh" onClick={refresh}>
            Neu einlesen
          </button>
          <p className="rl-small" aria-live="polite">
            Gelesen bei {ms(readAt)} nach Navigationsstart.
          </p>
        </>
      }
      previewLabel="Ressourcen dieser Seite (gemessen)"
      preview={
        <div className="rl-wrap">
          <div className="rl-legend" aria-hidden="true">
            <span><i className="rl-key rl-key--wait" /> Warten bis zum ersten Byte</span>
            <span><i className="rl-key rl-key--dl" /> Download</span>
            <span><i className="rl-key rl-key--block" /> render-blocking</span>
            {snap.fcp !== null && <span><i className="rl-key rl-key--fcp" /> FCP</span>}
            {lcp && <span><i className="rl-key rl-key--lcp" /> LCP</span>}
          </div>
          <div className="rl-scroll" tabIndex={0} role="region" aria-label="Tabelle: geladene Ressourcen dieser Seite (scrollbar)">
            <table className="rl-table">
              <caption className="sr-only">
                {rows.length} von {all.length} Einträgen, Zeiten in Millisekunden ab Start der Navigation
              </caption>
              <thead>
                <tr>
                  <th scope="col">Datei</th>
                  <th scope="col">Typ</th>
                  <th scope="col">Blockiert?</th>
                  <th scope="col">Übertragen</th>
                  <th scope="col">Dekodiert</th>
                  <th scope="col">Start</th>
                  <th scope="col">Dauer</th>
                  <th scope="col">Wasserfall</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8}>Kein Eintrag passt zum Filter.</td>
                  </tr>
                )}
                {rows.map((r) => {
                  const mismatch = r.status !== null && r.expect !== 'unklar' && r.status !== r.expect;
                  const wait = r.responseStart > r.start ? r.responseStart : r.start;
                  return (
                    <tr key={r.key} className={r.status === 'blocking' ? 'rl-row--block' : undefined}>
                      <th scope="row" className="rl-file">
                        <code title={r.url}>{r.short}</code>
                      </th>
                      <td>{r.type}</td>
                      <td className="rl-status">
                        <span className={r.status === 'blocking' ? 'rl-badge rl-badge--block' : 'rl-badge'}>
                          {r.status ?? 'k. A.'}
                        </span>
                        <span className="rl-why">
                          {r.expect === 'unklar' ? 'Erwartung: offen' : `Erwartung: ${r.expect}`} ({r.why})
                        </span>
                        {mismatch && <span className="rl-diff">Weicht von der Erwartung ab</span>}
                      </td>
                      <td className="rl-num">
                        {bytes(r.transfer)}
                        {r.cached && <span className="rl-why">Cache</span>}
                        {r.revalidated && <span className="rl-why">Cache, revalidiert</span>}
                      </td>
                      <td className="rl-num">{bytes(r.decoded)}</td>
                      <td className="rl-num">{ms(r.start)}</td>
                      <td className="rl-num">{ms(r.end - r.start)}</td>
                      <td className="rl-wf-cell" aria-hidden="true">
                        <div className="rl-track">
                          <span className="rl-bar rl-bar--wait" style={{ left: pct(r.start), width: `calc(${pct(wait)} - ${pct(r.start)})` }} />
                          <span
                            className={r.status === 'blocking' ? 'rl-bar rl-bar--block' : 'rl-bar rl-bar--dl'}
                            style={{ left: pct(wait), width: `max(2px, calc(${pct(r.end)} - ${pct(wait)}))` }}
                          />
                          {snap.fcp !== null && <span className="rl-mark rl-mark--fcp" style={{ left: pct(snap.fcp) }} />}
                          {lcp && <span className="rl-mark rl-mark--lcp" style={{ left: pct(lcp.time) }} />}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      }
      computed={computed}
      result={
        <>
          {softNav && (
            <p className="rl-warn">
              <strong>Achtung:</strong> Du bist per Client-Navigation auf diese Lektion gekommen. Der Navigationseintrag
              gehört zur zuerst geladenen Seite (<code>{shortName(snap.navName ?? '')}</code>), FCP und LCP ebenso. Lade
              die Seite neu, um diese Lektion selbst zu messen.
            </p>
          )}
          <p>
            {snap.supported ? (
              <>
                Dein Browser meldet <strong>{blocking.length}</strong> von {all.length} Einträgen als{' '}
                <code>blocking</code>
                {blocking.length > 0 && (
                  <>
                    , vor allem Typ <code>{[...new Set(blocking.map((r) => r.type))].join(', ')}</code>
                  </>
                )}
                .{' '}
              </>
            ) : (
              <>Dein Browser kennt <code>renderBlockingStatus</code> nicht. Die Spalte zeigt nur die Erwartung aus dem DOM. </>
            )}
            {mismatches.length === 0
              ? snap.supported && 'Alle Einträge mit einer klaren Erwartung stimmen mit dem Wert des Browsers überein.'
              : `${mismatches.length} Einträge weichen von der vereinfachten Erwartung ab (markiert). Die Erwartung kennt z.B. nicht, ob ein Element vom Parser oder per Skript eingefügt wurde.`}
          </p>
          {snap.fcp !== null && lastBlockingEnd !== null && (
            <p>
              {fcpBeforeBlocking
                ? `FCP (${ms(snap.fcp)}) liegt vor dem Ende der letzten blocking-Ressource (${ms(lastBlockingEnd)}). „blocking“ heißt laut Resource Timing nur „kann blockieren“. Möglich ist z.B. ein Stylesheet, das erst nach dem ersten Rendern dazukam.`
                : `Erst nach der letzten blocking-Ressource (${ms(lastBlockingEnd)}) kam das erste Rendern (FCP ${ms(snap.fcp)}). So passt es zur Regel: Vorher darf der Browser nichts malen.`}
            </p>
          )}
          {snap.fcp === null && (
            <p>
              Kein FCP-Eintrag. Das passiert z.B., wenn die Seite in einem Hintergrund-Tab geladen wurde oder dein Browser
              Paint Timing nicht kennt.
            </p>
          )}
          {snap.resourceCount >= 250 && (
            <p>
              Es sind {snap.resourceCount} Ressourcen-Einträge. Der Puffer fasst laut Resource Timing anfangs mindestens 250.
              Ist er voll, können spätere Einträge fehlen.
            </p>
          )}
        </>
      }
      note={
        <>
          Gemessen in deinem Browser, nur für diese Seite. Im Entwicklungsserver (<code>next dev</code>) lädt sie viele
          unkomprimierte Einzeldateien, im statischen Build wenige gebündelte. Die Werte unterscheiden sich deshalb stark.
          Aus dem Cache geladene Dateien zeigen <code>transferSize</code> 0. Die Erwartung ist eine vereinfachte Regel dieser
          Lektion, kein Browserwert.
        </>
      }
      onReset={reset}
    />
  );
}
