'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/core-web-vitals.css';

/*
 * Vier kleine Playgrounds für performance/core-web-vitals.
 * 1–3 lesen echte PerformanceObserver-Einträge dieser Seite (largest-contentful-paint, event, layout-shift).
 * 4 rechnet Session Windows mit festen Beispielwerten nach (keine Messung).
 * Blockierende Arbeit läuft nur nach einem Klick und höchstens 500 ms.
 */

/* ------------------------------------------------------------------------------------------ */
/* Gemeinsames                                                                                */
/* ------------------------------------------------------------------------------------------ */

interface LcpEntry extends PerformanceEntry {
  renderTime: number;
  loadTime: number;
  size: number;
  element: Element | null;
  url: string;
}
interface EventEntry extends PerformanceEntry {
  processingStart: number;
  processingEnd: number;
  interactionId?: number;
  target: Node | null;
}
interface ShiftSource {
  node: Node | null;
  previousRect: DOMRectReadOnly;
  currentRect: DOMRectReadOnly;
}
interface ShiftEntry extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
  sources: readonly ShiftSource[];
}

const supports = (type: string) =>
  typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes ?? []).includes(type);

const de = (n: number, digits = 0) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const ms = (n: number) => `${de(Math.round(n))} ms`;
const sec = (n: number) => `${de(n / 1000, 2)} s`;

type Rating = 'gut' | 'verbesserungswürdig' | 'schlecht';
/** Schwellen laut web.dev: bis good gut, über poor schlecht */
const rate = (v: number, good: number, poor: number): Rating => (v <= good ? 'gut' : v <= poor ? 'verbesserungswürdig' : 'schlecht');

/** Kompakter Rahmen: Titel und Zurücksetzen in einer Zeile */
function Mini({ children }: { children: ReactNode }) {
  return <div className="cwv-mini">{children}</div>;
}

/** Skala mit den drei Bereichen gut / verbesserungswürdig / schlecht und einer Markierung */
function Scale({ value, max, good, poor, text, label }: { value: number | null; max: number; good: number; poor: number; text: (v: number) => string; label: string }) {
  const pct = (v: number) => `${Math.min(100, (v / max) * 100)}%`;
  const r = value === null ? null : rate(value, good, poor);
  return (
    <div className="cwv-scale-wrap">
      <div className="cwv-scale" role="img" aria-label={value === null ? `${label}: noch kein Wert` : `${label}: ${text(value)}, ${r}`}>
        <span className="cwv-band cwv-good" style={{ left: 0, width: pct(good) }} />
        <span className="cwv-band cwv-mid" style={{ left: pct(good), width: `calc(${pct(poor)} - ${pct(good)})` }} />
        <span className="cwv-band cwv-poor" style={{ left: pct(poor), right: 0 }} />
        {value !== null && <span className="cwv-marker" style={{ left: pct(value) }} />}
      </div>
      <div className="cwv-scale-ticks" aria-hidden="true">
        <span style={{ left: pct(good) }}>{text(good)}</span>
        <span style={{ left: pct(poor) }}>{text(poor)}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. LCP dieser Seite                                                                        */
/* ------------------------------------------------------------------------------------------ */

interface LcpRow {
  time: number;
  render: number;
  load: number;
  size: number;
  el: Element | null;
  label: string;
}

function describe(el: Element | null): string {
  if (!el) return 'nicht mehr im Dokument';
  const tag = el.localName;
  if (tag === 'img') return `img „${(el.getAttribute('alt') ?? '').slice(0, 30)}“`;
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  return `${tag} „${text.length > 34 ? `${text.slice(0, 34)}…` : text}“`;
}

const stripSlash = (p: string) => p.replace(/\/+$/, '');

export function LcpPagePlayground() {
  const [support, setSupport] = useState<boolean | null>(null);
  const [rows, setRows] = useState<LcpRow[]>([]);
  const [all, setAll] = useState(false);
  const [mark, setMark] = useState(false);
  const [softFrom, setSoftFrom] = useState<string | null>(null);
  const [waited, setWaited] = useState(false);

  useEffect(() => {
    if (!supports('largest-contentful-paint')) {
      setSupport(false);
      return;
    }
    setSupport(true);
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) {
      const p = new URL(nav.name).pathname;
      if (stripSlash(p) !== stripSlash(location.pathname)) setSoftFrom(p);
    }
    setRows([]);
    const po = new PerformanceObserver((list) => {
      const add = (list.getEntries() as LcpEntry[]).map((e) => ({
        time: e.startTime,
        render: e.renderTime,
        load: e.loadTime,
        size: e.size,
        el: e.element,
        label: describe(e.element),
      }));
      // React ruft Effekte im Dev-Modus doppelt auf: gleiche Einträge nicht zweimal zählen
      setRows((r) => [...r, ...add.filter((a) => !r.some((x) => x.time === a.time && x.size === a.size))]);
    });
    po.observe({ type: 'largest-contentful-paint', buffered: true });
    const t = window.setTimeout(() => setWaited(true), 4000);
    return () => {
      po.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  const last = rows.length ? rows[rows.length - 1] : null;

  // Element markieren: outline verschiebt nichts, erzeugt also keinen Layout Shift
  useEffect(() => {
    const el = mark && last?.el && 'style' in last.el ? (last.el as HTMLElement) : null;
    if (!el) return;
    const before = [el.style.outline, el.style.outlineOffset];
    el.style.outline = '3px dashed #c2410c';
    el.style.outlineOffset = '4px';
    return () => {
      el.style.outline = before[0];
      el.style.outlineOffset = before[1];
    };
  }, [mark, last]);

  const computed: ComputedValue[] = [
    {
      label: 'LCP',
      value: last ? `${sec(last.time)} · ${rate(last.time, 2500, 4000)}` : '–',
      hint: last ? `renderTime ${ms(last.render)} · loadTime ${last.load ? ms(last.load) : '0 (Text)'}` : 'renderTime · loadTime',
    },
    { label: 'Element', value: last ? last.label : '–', hint: last ? `Größe ${de(last.size)} px²` : 'Größe' },
    { label: 'Kandidaten', value: last ? String(rows.length) : '–' },
  ];

  return (
    <Mini>
      <Playground
        title="Was war LCP auf dieser Seite?"
        task={<p>Gemessen beim Laden dieser Seite. Zeig alle Kandidaten und markier das LCP-Element.</p>}
        onReset={() => {
          setAll(false);
          setMark(false);
        }}
        controls={
          <>
            <Toggle label="Alle Kandidaten zeigen" checked={all} onChange={setAll} />
            <Toggle label="LCP-Element markieren" hint="gestrichelter Rahmen auf der Seite" checked={mark} onChange={setMark} />
          </>
        }
        preview={
          support === false ? (
            <p className="cwv-msg" role="status">
              Dieser Browser kennt den Eintragstyp <code>largest-contentful-paint</code> nicht.
            </p>
          ) : (
            <div className="cwv-stage">
              <Scale value={last ? last.time : null} max={5000} good={2500} poor={4000} text={(v) => `${de(v / 1000, 1)} s`} label="LCP" />
              {all && rows.length > 0 && (
                <ol className="cwv-list">
                  {rows.map((r, i) => (
                    <li key={i}>
                      <span className="cwv-num">{sec(r.time)}</span> {r.label} <span className="cwv-soft">· {de(r.size)} px²</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )
        }
        computed={computed}
        result={
          <>
            {support && !last && waited ? (
              <p>
                Noch keine Einträge. Wurde die Seite im Hintergrund-Tab geladen, hat sie vielleicht noch nichts gezeichnet. Solche Ladevorgänge zählen für
                LCP ohnehin nicht. Lade die Seite im Vordergrund neu.
              </p>
            ) : softFrom ? (
              <p>
                Du bist per Client-Navigation hergekommen. Die Einträge gehören zur zuerst geladenen Seite <code>{softFrom}</code>. Lade diese Seite neu, um
                ihre eigenen Werte zu sehen.
              </p>
            ) : (
              <p>Seit deinem ersten Scrollen, Klick oder Tastendruck kommt kein Kandidat mehr dazu.</p>
            )}
          </>
        }
        note={<>Auf diesem Gerät gemessen, ein Ladevorgang. Bewertet wird das 75. Perzentil vieler Besuche.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. INP: Wo steckt die Zeit einer Interaktion?                                              */
/* ------------------------------------------------------------------------------------------ */

type Work = '0' | '100' | '250' | '500';
type Where = 'handler' | 'frame';
const WORKS: { value: Work; label: string }[] = [
  { value: '0', label: '0' },
  { value: '100', label: '100' },
  { value: '250', label: '250' },
  { value: '500', label: '500' },
];
const INTERACTION_EVENTS = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup'];

function busy(duration: number) {
  const end = performance.now() + duration;
  while (performance.now() < end) {
    // absichtlich blockieren
  }
}

interface Phases {
  duration: number;
  input: number;
  processing: number;
  presentation: number;
}

/**
 * Aufteilung nach web.dev: Eingabeverzögerung, Verarbeitung, Darstellungsverzögerung.
 * Wie der Attribution-Build von web-vitals: Das längste Event gibt die Dauer und das nächste Bild vor.
 * Alle Events der Interaktion, die vor demselben Bild verarbeitet wurden, zählen zur Verarbeitung.
 */
function phasesOf(group: EventEntry[]): Phases {
  const longest = group.reduce((a, b) => (b.duration > a.duration ? b : a));
  const paint = longest.startTime + longest.duration;
  // duration ist auf 8 ms gerundet: „dasselbe Bild“ mit 8 ms Spielraum
  const frame = group.filter((e) => Math.abs(e.startTime + e.duration - paint) <= 8).sort((a, b) => a.startTime - b.startTime);
  const first = frame[0];
  const procStart = Math.min(...frame.map((e) => e.processingStart));
  const procEnd = Math.max(...frame.map((e) => e.processingEnd));
  return {
    duration: longest.duration,
    input: Math.max(0, first.processingStart - first.startTime),
    processing: Math.max(0, procEnd - procStart),
    presentation: Math.max(0, paint - procEnd),
  };
}

export function InpPhasesPlayground() {
  const [support, setSupport] = useState<boolean | null>(null);
  const [work, setWork] = useState<Work>('250');
  const [where, setWhere] = useState<Where>('handler');
  const [count, setCount] = useState(0);
  const [lastP, setLastP] = useState<Phases | null>(null);
  const [worst, setWorst] = useState<number | null>(null);
  const [tooShort, setTooShort] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const groups = useRef(new Map<number, EventEntry[]>());
  const lastEntryAt = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!supports('event')) {
      setSupport(false);
      return;
    }
    setSupport(true);
    const po = new PerformanceObserver((list) => {
      let latest: number | null = null;
      for (const e of list.getEntries() as EventEntry[]) {
        if (!e.target || !btn.current?.contains(e.target)) continue;
        if (!INTERACTION_EVENTS.includes(e.name)) continue;
        // interactionId fasst pointerdown, pointerup und click (bzw. keydown und keyup) zusammen
        const id = e.interactionId === undefined ? Math.round(e.startTime) : e.interactionId;
        if (id === 0) continue;
        const g = groups.current.get(id) ?? [];
        g.push(e);
        groups.current.set(id, g);
        if (latest === null || e.startTime >= (groups.current.get(latest)?.[0]?.startTime ?? 0)) latest = id;
      }
      if (latest === null) return;
      lastEntryAt.current = performance.now();
      setLastP(phasesOf(groups.current.get(latest)!));
      setTooShort(false);
      let w = 0;
      groups.current.forEach((list2) => list2.forEach((x) => (w = Math.max(w, x.duration))));
      setWorst(w);
    });
    // 16 ms ist das Minimum, Standard wären 104 ms
    po.observe({ type: 'event', durationThreshold: 16, buffered: false } as PerformanceObserverInit);
    return () => {
      po.disconnect();
      window.clearTimeout(timer.current);
    };
  }, []);

  const onClick = () => {
    const clickAt = performance.now();
    const d = Number(work);
    if (where === 'handler') busy(d);
    else requestAnimationFrame(() => busy(d));
    setCount((c) => c + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (lastEntryAt.current < clickAt) setTooShort(true);
    }, 1000 + d);
  };

  const reset = () => {
    setWork('250');
    setWhere('handler');
    setCount(0);
    setLastP(null);
    setWorst(null);
    setTooShort(false);
    groups.current.clear();
  };

  const p = lastP;
  const max = Math.max(600, p ? p.duration : 0);
  const w = (v: number) => `${(v / max) * 100}%`;
  // Ein Element mit Verlauf statt drei Spans: Breitenänderungen verschieben so keine Startposition (kein Layout Shift)
  const a = p ? (p.input / max) * 100 : 0;
  const b = p ? ((p.input + p.processing) / max) * 100 : 0;
  const c = p ? ((p.input + p.processing + p.presentation) / max) * 100 : 0;
  const bar = `linear-gradient(to right, #e8a33d 0 ${a}%, #c21366 ${a}% ${b}%, #1f6fb8 ${b}% ${c}%, transparent ${c}%)`;

  const computed: ComputedValue[] = [
    // Kurze Werte ohne Zeilenumbruch: Die Liste soll beim Aktualisieren nicht selbst springen
    { label: 'Interaktion', value: p ? ms(p.duration) : '–', hint: p ? rate(p.duration, 200, 500) : 'Bewertung' },
    { label: 'Phasen', value: p ? `${de(p.input)} · ${de(p.processing)} · ${de(p.presentation)} ms` : '–' },
    { label: 'Längste', value: worst !== null ? ms(worst) : '–' },
  ];

  return (
    <Mini>
      <Playground
        title="Wo steckt die Zeit eines Klicks?"
        task={
          <p>
            Klick, dann mit rAF. Zum Schluss zweimal schnell: Der zweite Klick wartet.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Segmented label="Blockierende Arbeit in ms" value={work} options={WORKS} onChange={setWork} />
            <Toggle label="Erst vor dem Paint (rAF)" checked={where === 'frame'} onChange={(v) => setWhere(v ? 'frame' : 'handler')} />
          </>
        }
        preview={
          support === false ? (
            <p className="cwv-msg" role="status">
              Dieser Browser kennt den Eintragstyp <code>event</code> (Event Timing) nicht.
            </p>
          ) : (
            <div className="cwv-stage">
              <button ref={btn} type="button" className="cwv-btn" onClick={onClick}>
                Klick mich <span className="cwv-num">({count})</span>
              </button>
              <div className="cwv-phases" role="img" aria-label={p ? `Eingabeverzögerung ${ms(p.input)}, Verarbeitung ${ms(p.processing)}, Darstellungsverzögerung ${ms(p.presentation)}` : 'Noch keine Interaktion gemessen'}>
                <span className="cwv-ph" style={{ backgroundImage: bar }} />
                <span className="cwv-tick" style={{ left: w(200) }} />
                <span className="cwv-tick" style={{ left: w(500) }} />
              </div>
              <p className="cwv-legend" aria-hidden="true">
                <span className="cwv-key cwv-ph-in" /> Verzögerung <span className="cwv-key cwv-ph-proc" /> Verarbeitung <span className="cwv-key cwv-ph-pres" /> Darstellung
              </p>
            </div>
          )
        }
        computed={computed}
        result={
          <p role="status">
            {tooShort
              ? 'Kein event-Eintrag: Die Interaktion war kürzer als 16 ms, die kleinste mögliche durationThreshold.'
              : p
                ? p.input > 40
                  ? 'Der Hauptthread war beim Klick noch belegt. Diese Wartezeit ist die Eingabeverzögerung.'
                  : p.processing >= p.presentation
                    ? 'Die Zeit steckt im Handler: Verarbeitung.'
                    : 'Der Handler war schnell, aber vor dem nächsten Bild lief noch Arbeit: Darstellungsverzögerung.'
                : 'Noch keine Interaktion gemessen.'}
          </p>
        }
        note={<>Auf diesem Gerät gemessen. Striche: 200 und 500 ms. duration ist auf 8 ms gerundet.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. CLS: ein Layout Shift, gemessen und nachgerechnet                                       */
/* ------------------------------------------------------------------------------------------ */

type When = '0' | '1000';
const WHENS: { value: When; label: string }[] = [
  { value: '0', label: 'sofort beim Klick' },
  { value: '1000', label: 'nach 1 s' },
];

interface ShiftInfo {
  value: number;
  /** Eintrag enthält auch verschobene Elemente außerhalb der Demo */
  extra: boolean;
  recent: boolean;
  impact: number;
  distance: number;
}

/** Fläche der Vereinigung mehrerer Rechtecke (Koordinaten-Kompression, reicht für wenige Rechtecke) */
function unionArea(rects: { l: number; t: number; r: number; b: number }[]) {
  const xs = [...new Set(rects.flatMap((q) => [q.l, q.r]))].sort((a, b) => a - b);
  let area = 0;
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    const ys = rects
      .filter((q) => q.l <= x0 && q.r >= x1)
      .map((q) => [q.t, q.b] as const)
      .sort((a, b) => a[0] - b[0]);
    let covered = 0;
    let cur: [number, number] | null = null;
    for (const [t, b] of ys) {
      if (!cur || t > cur[1]) {
        if (cur) covered += cur[1] - cur[0];
        cur = [t, b];
      } else cur[1] = Math.max(cur[1], b);
    }
    if (cur) covered += cur[1] - cur[0];
    area += covered * (x1 - x0);
  }
  return area;
}

/** Impact fraction und distance fraction nach Layout Instability, aus den sources des Eintrags */
function recompute(sources: readonly ShiftSource[]) {
  const vw = window.visualViewport?.width ?? window.innerWidth;
  const vh = window.visualViewport?.height ?? window.innerHeight;
  const clip = (r: DOMRectReadOnly) => ({ l: Math.max(0, r.left), t: Math.max(0, r.top), r: Math.min(vw, r.right), b: Math.min(vh, r.bottom) });
  const rects = sources.flatMap((s) => [clip(s.previousRect), clip(s.currentRect)]).filter((q) => q.r > q.l && q.b > q.t);
  const impact = unionArea(rects) / (vw * vh);
  // Quellen, die nach dem Shift ganz weggeschnitten sind (Rechteck ohne Fläche), haben keine sinnvolle Startposition
  const visible = sources.filter((s) => s.previousRect.width * s.previousRect.height > 0 && s.currentRect.width * s.currentRect.height > 0);
  const move = Math.max(0, ...visible.map((s) => Math.max(Math.abs(s.currentRect.x - s.previousRect.x), Math.abs(s.currentRect.y - s.previousRect.y))));
  const distance = Math.min(1, move / Math.max(vw, vh));
  return { impact, distance };
}

export function LayoutShiftPlayground() {
  const [support, setSupport] = useState<boolean | null>(null);
  const [reserve, setReserve] = useState(false);
  const [when, setWhen] = useState<When>('1000');
  const [shown, setShown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shift, setInfo] = useState<ShiftInfo | null>(null);
  const [status, setStatus] = useState<'idle' | 'waiting' | 'got' | 'none'>('idle');
  const box = useRef<HTMLDivElement>(null);
  const waiting = useRef(false);
  const timers = useRef<number[]>([]);
  const changed = useRef(false);

  useEffect(() => {
    if (!supports('layout-shift')) {
      setSupport(false);
      return;
    }
    setSupport(true);
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries() as ShiftEntry[]) {
        // Nur Elemente aus der Demo nachrechnen. Im selben Bild kann sich auch anderes auf der Seite verschieben.
        const inside = e.sources.filter((s) => s.node && box.current?.contains(s.node));
        if (!inside.length || !waiting.current) continue;
        waiting.current = false;
        const { impact, distance } = recompute(inside);
        setInfo({ value: e.value, extra: inside.length < e.sources.length, recent: e.hadRecentInput, impact, distance });
        setStatus('got');
      }
    });
    po.observe({ type: 'layout-shift', buffered: false });
    const t = timers.current;
    return () => {
      po.disconnect();
      t.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Direkt nach der DOM-Änderung (vor dem Paint) auf den Eintrag warten
  useLayoutEffect(() => {
    if (!changed.current) return;
    changed.current = false;
    // Alte Werte bleiben stehen, bis der neue Eintrag da ist: So ändert sich im selben Bild nichts außerhalb der Demo
    waiting.current = true;
    setStatus('waiting');
    timers.current.push(
      window.setTimeout(() => {
        if (waiting.current) {
          waiting.current = false;
          setStatus('none');
        }
      }, 800),
    );
  }, [shown]);

  const toggleBanner = () => {
    if (loading) return;
    if (shown || when === '0') {
      changed.current = true;
      setShown(!shown);
      return;
    }
    setLoading(true);
    timers.current.push(
      window.setTimeout(() => {
        changed.current = true;
        setShown(true);
        setLoading(false);
      }, 1000),
    );
  };

  const reset = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    waiting.current = false;
    setReserve(false);
    setWhen('1000');
    setShown(false);
    setLoading(false);
    setInfo(null);
    setStatus('idle');
  };

  const info = status === 'none' ? null : shift;
  const computed: ComputedValue[] = [
    { label: 'value', value: info ? de(info.value, 4) : status === 'none' ? 'kein Eintrag' : '–' },
    {
      label: 'nachgerechnet',
      value: info ? de(info.impact * info.distance, 4) : '–',
      hint: info ? `${de(info.impact, 3)} × ${de(info.distance, 3)}${info.extra ? ' (nur Demo)' : ''}` : 'Impact × Distance',
    },
    { label: 'hadRecentInput', value: info ? String(info.recent) : '–', hint: info ? (info.recent ? 'zählt nicht für CLS' : 'zählt für CLS') : 'zählt für CLS?' },
  ];

  return (
    <Mini>
      <Playground
        title="Banner von oben: Wie groß ist der Shift?"
        task={<p>Lade das Banner nach 1 s, dann sofort, dann mit reserviertem Platz.</p>}
        onReset={reset}
        controls={
          <>
            <Segmented label="Banner erscheint" value={when} options={WHENS} onChange={setWhen} />
            <Toggle label="Platz reservieren (min-height)" checked={reserve} onChange={setReserve} />
          </>
        }
        preview={
          support === false ? (
            <p className="cwv-msg" role="status">
              Dieser Browser kennt den Eintragstyp <code>layout-shift</code> nicht. Laut MDN gibt es ihn nur in Chromium-Browsern.
            </p>
          ) : (
            <div className="cwv-stage">
              <button type="button" className="cwv-btn" onClick={toggleBanner} aria-disabled={loading || undefined}>
                {loading ? 'Lädt …' : shown ? 'Banner entfernen' : 'Banner laden'}
              </button>
              <div ref={box} className="cwv-page">
                <div className="cwv-slot" data-reserve={reserve ? '' : undefined}>
                  {shown && <div className="cwv-banner">Banner: 20 % Rabatt</div>}
                </div>
                <p className="cwv-article">
                  Hier steht der Artikel, den du gerade liest. Ohne reservierten Platz rutscht er nach unten.
                </p>
                <p className="cwv-article cwv-soft">Noch eine Zeile Artikeltext.</p>
              </div>
            </div>
          )
        }
        computed={computed}
        result={
          <p role="status">
            {status === 'waiting'
              ? 'Warte auf den Eintrag …'
              : status === 'none'
                ? 'Kein Layout Shift: Nichts hat seine Startposition geändert.'
                : info
                  ? info.recent
                    ? 'Der Shift kam weniger als 500 ms nach deinem Klick. Er gilt als erwartet und fällt aus CLS heraus.'
                    : 'Der Shift kam unerwartet, ohne Eingabe davor. Er zählt für CLS.'
                  : 'Noch kein Banner geladen.'}
          </p>
        }
        note={<>Auf diesem Gerät gemessen. Der Wert hängt von deinem Viewport ab.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. Session Windows (Berechnung, keine Messung)                                             */
/* ------------------------------------------------------------------------------------------ */

const SAMPLE = [0.03, 0.05, 0.02, 0.04, 0.06, 0.01, 0.03, 0.02];
const START_MS = 500;
const INPUT_INDEX = 4; // Shift 5 kam auf Wunsch direkt nach einem Klick

interface Win {
  first: number;
  last: number;
  sum: number;
}

/** Wie web-vitals: neues Fenster, wenn die Pause ≥ 1 s ist oder das Fenster sonst 5 s überschreiten würde */
function sessionWindows(shifts: { t: number; v: number }[]): Win[] {
  const wins: Win[] = [];
  for (const s of shifts) {
    const w = wins[wins.length - 1];
    if (w && s.t - w.last < 1000 && s.t - w.first < 5000) {
      w.last = s.t;
      w.sum += s.v;
    } else wins.push({ first: s.t, last: s.t, sum: s.v });
  }
  return wins;
}

export function SessionWindowPlayground() {
  const [gap, setGap] = useState(600); // ms
  const [input, setInput] = useState(false);

  const shifts = SAMPLE.map((v, i) => ({ t: START_MS + i * gap, v, i }));
  const counted = shifts.filter((s) => !(input && s.i === INPUT_INDEX));
  const wins = sessionWindows(counted);
  const best = wins.reduce((a, b) => (b.sum > a.sum ? b : a), wins[0]);
  const total = counted.reduce((a, s) => a + s.v, 0);

  // SVG: 0 bis 11 s auf 320 px
  const X0 = 14;
  const W = 320;
  const x = (t: number) => X0 + (t / 11000) * W;
  const BASE = 96;
  const h = (v: number) => (v / 0.06) * 52;

  return (
    <Mini>
      <Playground
        title="Welches Fenster wird CLS?"
        task={<p>Acht feste Beispiel-Shifts. Verändere die Pause und sieh, wie Fenster entstehen.</p>}
        onReset={() => {
          setGap(600);
          setInput(false);
        }}
        controls={
          <>
            <Slider label="Pause zwischen zwei Shifts" value={gap} min={200} max={1400} step={100} unit=" ms" onChange={setGap} />
            <Toggle label="Shift 5 kam direkt nach einem Klick" hint="hadRecentInput: true" checked={input} onChange={setInput} />
          </>
        }
        preview={
          <figure className="cwv-diagram">
            <svg viewBox="0 0 348 124" role="img" aria-labelledby="cwv-sw-title">
              <title id="cwv-sw-title">{`Zeitachse von 0 bis 11 Sekunden mit ${shifts.length} Layout Shifts in ${wins.length} Session Windows. Das größte Fenster hat ${de(best.sum, 2)}.`}</title>
              {wins.map((w, k) => (
                <g key={k}>
                  <rect
                    x={x(w.first) - 6}
                    y={20}
                    width={x(w.last) - x(w.first) + 12}
                    height={BASE - 20}
                    rx={4}
                    fill={w === best ? '#fde2ec' : '#efe9f3'}
                    stroke={w === best ? '#c21366' : '#8c7799'}
                    strokeWidth={w === best ? 2 : 1}
                  />
                  <text x={(x(w.first) + x(w.last)) / 2} y={14} textAnchor="middle" fontSize={13} fontWeight={w === best ? 700 : 400} fill="#1e1226" fontFamily="system-ui, sans-serif">
                    {de(w.sum, 2)}
                  </text>
                </g>
              ))}
              {shifts.map((s) => {
                const out = input && s.i === INPUT_INDEX;
                return (
                  <rect
                    key={s.i}
                    x={x(s.t) - 3}
                    y={BASE - h(s.v)}
                    width={6}
                    height={h(s.v)}
                    fill={out ? '#fff' : '#1f6fb8'}
                    stroke={out ? '#8c7799' : 'none'}
                    strokeDasharray={out ? '2 2' : undefined}
                  />
                );
              })}
              <line x1={X0} y1={BASE} x2={X0 + W} y2={BASE} stroke="#1e1226" strokeWidth={1.5} />
              {[0, 2, 4, 6, 8, 10].map((s) => (
                <g key={s}>
                  <line x1={x(s * 1000)} y1={BASE} x2={x(s * 1000)} y2={BASE + 5} stroke="#1e1226" />
                  <text x={x(s * 1000)} y={BASE + 19} textAnchor="middle" fontSize={13} fill="#1e1226" fontFamily="system-ui, sans-serif">
                    {s} s
                  </text>
                </g>
              ))}
            </svg>
          </figure>
        }
        result={
          <>
            <p>
              <strong>CLS = {de(best.sum, 2)}</strong> ({rate(Math.round(best.sum * 1000) / 1000, 0.1, 0.25)}), das größte von {wins.length}{' '}
              {wins.length === 1 ? 'Fenster' : 'Fenstern'}. Die Summe aller gezählten Shifts wäre {de(total, 2)}.
            </p>
            <p className="cwv-soft">
              {gap >= 1000
                ? 'Ab 1 s Pause beginnt jeder Shift ein eigenes Fenster.'
                : wins.length > 1
                  ? 'Ein Fenster endet nach höchstens 5 s, auch wenn die Shifts weiterlaufen.'
                  : 'Alle Shifts liegen weniger als 1 s auseinander und innerhalb von 5 s: ein Fenster.'}
            </p>
          </>
        }
        note={<>Berechnet mit festen Beispielwerten, keine Messung. Regeln wie in web.dev und der web-vitals-Bibliothek.</>}
      />
    </Mini>
  );
}
