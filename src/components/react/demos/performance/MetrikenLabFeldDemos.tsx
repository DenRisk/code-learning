'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/metriken-lab-feld.css';

/*
 * Drei kleine Demos für performance/metriken-lab-feld.
 * 1. Navigation Timing: echte Werte des aktuellen Seitenaufrufs (TTFB-Phasen, FCP).
 * 2. TBT-Rechner: reine Rechnung, keine Messung.
 * 3. Long Tasks: feste Serie kurzer Busy-Loops nach Klick, gemessen mit PerformanceObserver('longtask').
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
/** Ab 10 s in Sekunden, damit die Spalte schmal bleibt (Dev-Server kann sehr langsam sein) */
const fmtMs = (n: number) => (n >= 10000 ? `${(n / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} s` : `${fmt(n)} ms`);

/* ------------------------------------------------------------------------------------------ */
/* 1. Navigation Timing des aktuellen Seitenaufrufs                                           */
/* ------------------------------------------------------------------------------------------ */

interface Phase {
  label: string;
  start: number;
  end: number;
}

interface NavData {
  phases: Phase[];
  ttfb: number;
  fcp: number | null;
  responseEnd: number;
  type: string;
  path: string;
  soft: boolean;
  local: boolean;
}

function readNav(): NavData | null | 'unsupported' {
  if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') return 'unsupported';
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav) return 'unsupported';
  if (nav.responseStart <= 0) return null;
  const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
  const fcp = fcpEntry ? fcpEntry.startTime : null;
  const phases: Phase[] = [];
  if (nav.redirectEnd > 0) phases.push({ label: 'Weiterleitung', start: nav.redirectStart, end: nav.redirectEnd });
  if (nav.workerStart > 0) phases.push({ label: 'Service Worker', start: nav.workerStart, end: nav.fetchStart });
  phases.push({ label: 'DNS', start: nav.domainLookupStart, end: nav.domainLookupEnd });
  const tls = nav.secureConnectionStart > 0 && nav.secureConnectionStart <= nav.connectEnd;
  phases.push({ label: 'TCP', start: nav.connectStart, end: tls ? nav.secureConnectionStart : nav.connectEnd });
  if (tls) phases.push({ label: 'TLS', start: nav.secureConnectionStart, end: nav.connectEnd });
  phases.push({ label: 'Anfrage', start: nav.requestStart, end: nav.responseStart });
  phases.push({ label: 'HTML laden', start: nav.responseStart, end: nav.responseEnd });
  if (fcp !== null && fcp > nav.responseEnd) phases.push({ label: 'Bis FCP', start: nav.responseEnd, end: fcp });
  let path = nav.name;
  try {
    path = new URL(nav.name).pathname;
  } catch {
    /* name ist keine URL: so lassen */
  }
  const norm = (p: string) => p.replace(/\/+$/, '');
  return {
    phases,
    ttfb: nav.responseStart,
    fcp,
    responseEnd: nav.responseEnd,
    type: nav.type,
    path,
    soft: norm(path) !== norm(window.location.pathname),
    local: ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname),
  };
}

type Focus = 'ttfb' | 'fcp';

export function NavTimingDemo() {
  const [data, setData] = useState<NavData | null | 'unsupported'>(null);
  const [focus, setFocus] = useState<Focus>('ttfb');

  useEffect(() => {
    const read = () => setData(readNav());
    read();
    // Falls die Seite gerade erst lädt: FCP und responseEnd kommen evtl. später
    let po: PerformanceObserver | undefined;
    if (typeof PerformanceObserver !== 'undefined' && PerformanceObserver.supportedEntryTypes?.includes('paint')) {
      po = new PerformanceObserver(read);
      po.observe({ type: 'paint', buffered: true });
    }
    const t = window.setTimeout(read, 1500);
    return () => {
      po?.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  const d = data && data !== 'unsupported' ? data : null;
  const scale = d ? Math.max(d.fcp ?? 0, d.responseEnd, 1) * 1.04 : 1;
  const mark = d ? (focus === 'ttfb' ? d.ttfb : d.fcp) : null;
  const inMetric = (p: Phase) => (d ? (focus === 'ttfb' ? p.end <= d.ttfb + 0.01 : d.fcp !== null && p.end <= d.fcp + 0.01) : false);

  return (
    <MiniPlayground
      title="Ladephasen"
      task="Was zählt zu TTFB, was zu FCP?"
      onReset={() => setFocus('ttfb')}
      controls={
        <div className="mlf-row">
          <Segmented
            label="Metrik markieren"
            value={focus}
            options={[
              { value: 'ttfb', label: 'TTFB' },
              { value: 'fcp', label: 'FCP' },
            ]}
            onChange={setFocus}
          />
          <button type="button" className="btn btn-ghost mlf-btn" onClick={() => window.location.reload()}>
            Neu laden
          </button>
        </div>
      }
      result={
        d
          ? focus === 'ttfb'
            ? 'Alles bis zum ersten Byte zählt: Weiterleitung, DNS, Verbindung, Anfrage.'
            : d.fcp !== null
              ? `FCP enthält TTFB, bei dir zu ${Math.round((d.ttfb / d.fcp) * 100)} %. Danach kommen HTML, CSS und Malen.`
              : 'Kein FCP-Eintrag, z.B. weil der Tab beim Laden im Hintergrund war.'
          : null
      }
      details={
        d
          ? [
              {
                label: 'Zu dieser Messung',
                content: (
                  <>
                    <Facts
                      items={[
                        { label: 'Typ', value: d.type },
                        { label: 'Gemessene Seite', value: d.path },
                      ]}
                    />
                    <p>
                      Farbige Phasen zählen mit, der Strich markiert den Messwert. Auf diesem Gerät gemessen.
                      {d.local && ' Die Seite kommt von einem lokalen Server, deshalb sagt TTFB wenig.'}
                    </p>
                  </>
                ),
              },
            ]
          : []
      }
    >
      {data === 'unsupported' ? (
        <p className="mlf-warn">Dein Browser liefert keinen Eintrag vom Typ navigation. Die Navigation Timing API fehlt.</p>
      ) : !d ? (
        <p className="mlf-wait">Lese Navigation Timing …</p>
      ) : (
        <>
          <div className="mlf-tl" role="table" aria-label="Phasen des Seitenaufrufs in Millisekunden ab Navigationsstart">
            {d.phases.map((p) => {
              const dur = Math.max(0, p.end - p.start);
              const on = inMetric(p);
              return (
                <div className="mlf-tl-row" role="row" key={p.label} data-on={on ? '' : undefined}>
                  <span className="mlf-tl-label" role="rowheader">
                    {p.label}
                  </span>
                  <span className="mlf-tl-track" role="cell" aria-label={`von ${fmt(p.start)} bis ${fmt(p.end)} ms`}>
                    <span className="mlf-tl-bar" style={{ left: `${(p.start / scale) * 100}%`, width: `max(2px, ${(dur / scale) * 100}%)` }} />
                    {mark !== null && <span className="mlf-tl-mark" style={{ left: `${(mark / scale) * 100}%` }} />}
                  </span>
                  <span className="mlf-tl-ms" role="cell">
                    {fmtMs(dur)}
                  </span>
                </div>
              );
            })}
          </div>
          <Facts
            items={[
              { label: 'TTFB', value: fmtMs(d.ttfb) },
              { label: 'FCP', value: d.fcp !== null ? fmtMs(d.fcp) : 'kein Eintrag' },
            ]}
          />
          {d.soft && <p className="mlf-wait">Werte der ersten Seite im Tab. „Neu laden“ misst diese.</p>}
        </>
      )}
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. TBT-Rechner: dieselbe Arbeit, anders aufgeteilt                                         */
/* ------------------------------------------------------------------------------------------ */

type Parts = '1' | '2' | '4' | '8';
const LIMIT = 50;
const SCALE = 800;

/** Bewertung im Lighthouse-Bericht für mobile Geräte laut Lighthouse-Doku: bis 200 ms grün, bis 600 ms orange, darüber rot */
const lighthouseBand = (tbt: number) => (tbt <= 200 ? 'grün' : tbt <= 600 ? 'orange' : 'rot');

export function TbtRechnerDemo() {
  const [total, setTotal] = useState(400);
  const [parts, setParts] = useState<Parts>('1');
  const n = Number(parts);
  const each = total / n;
  const tasks = Array.from({ length: n }, () => each);
  const blocking = tasks.map((t) => Math.max(0, t - LIMIT));
  const tbt = blocking.reduce((s, b) => s + b, 0);
  const longCount = tasks.filter((t) => t > LIMIT).length;

  return (
    <MiniPlayground
      title="Aufteilen hilft"
      task="Teile 400 ms in 8 Tasks. Was bleibt? Gerechnet, nicht gemessen."
      onReset={() => {
        setTotal(400);
        setParts('1');
      }}
      controls={
        <>
          <Slider label="Arbeit auf dem Hauptthread" value={total} min={100} max={800} step={50} unit=" ms" onChange={setTotal} />
          <Segmented
            label="Aufgeteilt in Tasks"
            value={parts}
            options={[
              { value: '1', label: '1' },
              { value: '2', label: '2' },
              { value: '4', label: '4' },
              { value: '8', label: '8' },
            ]}
            onChange={setParts}
          />
        </>
      }
      result={
        <>
          {n} × {fmt(each)} ms:{' '}
          {each > LIMIT
            ? n > 1
              ? `je ${fmt(each - LIMIT)} ms über 50 ms, zusammen ${fmt(tbt)} ms.`
              : `${fmt(tbt)} ms über 50 ms zählen.`
            : 'kein Task über 50 ms, TBT 0 bei gleicher Arbeit.'}
          {n > 1 ? ' Dazwischen kommen Klicks dran.' : ' So lange warten Klicks.'}
        </>
      }
    >
      <div className="mlf-tasks" role="img" aria-label={`${n} Tasks zu je ${fmt(each)} ms. Blockierend je ${fmt(Math.max(0, each - LIMIT))} ms.`}>
        {tasks.map((t, i) => (
          <div className="mlf-task" key={i}>
            <span className="mlf-task-ok" style={{ width: `${(Math.min(t, LIMIT) / SCALE) * 100}%` }} />
            <span className="mlf-task-block" style={{ width: `${(Math.max(0, t - LIMIT) / SCALE) * 100}%` }} />
          </div>
        ))}
        <span className="mlf-task-line" style={{ left: `calc(12px + (100% - 24px) * ${LIMIT / SCALE})` }} aria-hidden="true" />
        <p className="mlf-legend" aria-hidden="true">
          <span className="mlf-key mlf-key-ok" /> bis 50 ms <span className="mlf-key mlf-key-block" /> blockierend
        </p>
      </div>
      <Facts
        items={[
          { label: 'Long Tasks', value: `${longCount} von ${n}` },
          { label: 'TBT', value: `${fmt(tbt)} ms (Lighthouse: ${lighthouseBand(tbt)})` },
        ]}
      />
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Long Tasks messen: feste Serie nach Klick                                               */
/* ------------------------------------------------------------------------------------------ */

type Series = '8x30' | '2x120' | '1x240';
const SERIES: Record<Series, { count: number; ms: number; label: string }> = {
  '8x30': { count: 8, ms: 30, label: '8 × 30 ms' },
  '2x120': { count: 2, ms: 120, label: '2 × 120 ms' },
  '1x240': { count: 1, ms: 240, label: '1 × 240 ms' },
};

/** Fester Busy-Loop: blockiert den Hauptthread für ms Millisekunden */
function busy(ms: number) {
  const end = performance.now() + ms;
  while (performance.now() < end) {
    /* absichtlich leer */
  }
}

interface LtResult {
  series: Series;
  durations: number[];
}

export function LongTaskDemo() {
  const [series, setSeries] = useState<Series>('2x120');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<LtResult | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const entries = useRef<PerformanceEntry[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const ok = typeof PerformanceObserver !== 'undefined' && !!PerformanceObserver.supportedEntryTypes?.includes('longtask');
    setSupported(ok);
    if (!ok) return;
    const po = new PerformanceObserver((list) => {
      entries.current.push(...list.getEntries());
    });
    po.observe({ type: 'longtask' });
    const pending = timers.current;
    return () => {
      po.disconnect();
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const s = SERIES[series];
  const planned = s.count * Math.max(0, s.ms - LIMIT);

  const run = () => {
    if (running) return;
    setRunning(true);
    setResult(null);
    const t0 = performance.now();
    let i = 0;
    const step = () => {
      busy(s.ms);
      i++;
      if (i < s.count) {
        timers.current.push(window.setTimeout(step, 0));
      } else {
        // Observer liefert asynchron: kurz warten, dann auswerten
        timers.current.push(
          window.setTimeout(() => {
            const mine = entries.current.filter((e) => e.startTime >= t0 - 1);
            setResult({ series, durations: mine.map((e) => e.duration) });
            entries.current = [];
            setRunning(false);
          }, 300),
        );
      }
    };
    // Erst nach dem Neuzeichnen starten, damit der Klick selbst kein Teil der Serie ist
    timers.current.push(window.setTimeout(step, 50));
  };

  const fresh = result && result.series === series ? result : null;
  const measuredTbt = fresh ? fresh.durations.reduce((sum, d) => sum + Math.max(0, d - LIMIT), 0) : 0;

  /** Laufende Serie abbrechen und Ergebnis verwerfen */
  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.length = 0;
    entries.current = [];
    setRunning(false);
    setResult(null);
  };

  return (
    <MiniPlayground
      title="Long Tasks selbst messen"
      task="Jede Serie blockiert 240 ms, nur anders aufgeteilt. Was meldet der Browser als Long Task?"
      onReset={() => {
        setSeries('2x120');
        clear();
      }}
      controls={
        <>
          <Segmented
            label="Serie"
            value={series}
            options={(Object.keys(SERIES) as Series[]).map((k) => ({ value: k, label: SERIES[k].label }))}
            onChange={(v) => {
              setSeries(v);
              clear();
            }}
          />
          <button type="button" className="btn btn-primary mlf-btn" onClick={run} disabled={running || supported === false}>
            {running ? 'Läuft …' : 'Serie starten'}
          </button>
        </>
      }
      result={
        fresh
          ? fresh.durations.length === 0
            ? 'Kein Task über 50 ms, also kein Long Task. Zwischen den Tasks hätte ein Klick drankommen können.'
            : 'Jeder Balken ist ein gemeldeter Long Task. Kleine Abweichungen von der Rechnung sind normal: Gemessen wird der ganze Task, nicht nur die Schleife.'
          : null
      }
    >
      {supported === false ? (
        <p className="mlf-warn">
          Dein Browser kennt den Eintragstyp <code>longtask</code> nicht. Es gibt ihn bisher nur in Chromium. Die Rechnung gilt trotzdem.
        </p>
      ) : (
        <div className="mlf-tasks" role="status">
          {running && <p className="mlf-wait">Hauptthread blockiert …</p>}
          {!running && !fresh && <p className="mlf-wait">Noch nicht gemessen.</p>}
          {fresh && fresh.durations.length === 0 && <p className="mlf-wait">Kein Long Task gemeldet.</p>}
          {fresh &&
            fresh.durations.map((d, i) => (
              <div className="mlf-task" key={i}>
                <span className="mlf-task-ok" style={{ width: `${(Math.min(d, LIMIT) / 300) * 100}%` }} />
                <span className="mlf-task-block" style={{ width: `${(Math.min(Math.max(0, d - LIMIT), 250) / 300) * 100}%` }} />
                <span className="mlf-task-ms">{fmt(d)} ms</span>
              </div>
            ))}
          {fresh && fresh.durations.length > 0 && (
            <p className="mlf-legend" aria-hidden="true">
              <span className="mlf-key mlf-key-ok" /> bis 50 ms <span className="mlf-key mlf-key-block" /> blockierend
            </p>
          )}
        </div>
      )}
      <Facts
        items={[
          { label: 'Über 50 ms gerechnet', value: `${planned} ms` },
          { label: 'Über 50 ms gemessen', value: fresh ? `${fmt(measuredTbt)} ms` : '–' },
        ]}
      />
    </MiniPlayground>
  );
}
