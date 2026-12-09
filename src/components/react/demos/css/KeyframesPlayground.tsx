'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/keyframes.css';

// ------------------------------------------------------------------ Typen und Startwerte

type SetId = 'fromto' | 'stations' | 'implicit' | 'merge';
type Dir = 'normal' | 'reverse' | 'alternate' | 'alternate-reverse';
type Fill = 'none' | 'forwards' | 'backwards' | 'both';
type EaseName = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'steps(4, jump-end)' | 'steps(4, jump-start)';
type Iter = '0' | '1' | '1.5' | '2' | '3' | 'infinite';
type PlotProp = 'transform' | 'opacity';

interface State {
  set: SetId;
  duration: number;
  delay: number;
  iter: Iter;
  dir: Dir;
  fill: Fill;
  ease: EaseName;
  kfEase: boolean;
}

const START: State = {
  set: 'fromto',
  duration: 2000,
  delay: 0,
  iter: '1',
  dir: 'normal',
  fill: 'none',
  ease: 'ease',
  kfEase: false,
};

const NAME = 'wander';
const BOX = 56;
const PINK = [214, 24, 111] as const;
const BLUE = [30, 111, 214] as const;
const rgb = (c: readonly number[]) => `rgb(${c.join(', ')})`;

/** Werte ohne Animation (der „Grundwert“ des Elements) */
const UNDERLYING = { tx: 0, opacity: 1, bg: 'pink', border: 'solid' } as const;

type PropKey = 'tx' | 'opacity' | 'bg' | 'border';
type Val = number | string;

interface KfBlock {
  sel: string;
  offsets: number[];
  /** tx als Anteil der Strecke (0 … 1) */
  decl: Partial<Record<PropKey, Val>>;
  important?: PropKey[];
  /** Nur bei eingeschaltetem „Timing Function pro Keyframe“ */
  ease?: EaseName;
}

const SETS: Record<SetId, { label: string; blocks: KfBlock[] }> = {
  fromto: {
    label: 'from/to mit Farbe und diskretem Wert',
    blocks: [
      { sel: 'from', offsets: [0], decl: { tx: 0, bg: 'pink', border: 'solid' }, ease: 'steps(4, jump-end)' },
      { sel: 'to', offsets: [1], decl: { tx: 1, bg: 'blue', border: 'dashed' }, ease: 'ease-in' },
    ],
  },
  stations: {
    label: 'Drei Stationen mit Pause',
    blocks: [
      { sel: '0%', offsets: [0], decl: { tx: 0, bg: 'pink' }, ease: 'ease-in' },
      { sel: '40%, 60%', offsets: [0.4, 0.6], decl: { tx: 1, bg: 'blue' }, ease: 'ease-out' },
      { sel: '100%', offsets: [1], decl: { tx: 0, bg: 'pink' } },
    ],
  },
  implicit: {
    label: 'Ohne 0 % und 100 %',
    blocks: [{ sel: '50%', offsets: [0.5], decl: { tx: 1, opacity: 0.3 }, ease: 'steps(4, jump-end)' }],
  },
  merge: {
    label: 'Doppelter Selektor und !important',
    blocks: [
      { sel: '0%, 100%', offsets: [0, 1], decl: { tx: 0 }, ease: 'ease-out' },
      { sel: '50%', offsets: [0.5], decl: { tx: 1 } },
      { sel: '50%', offsets: [0.5], decl: { bg: 'blue', opacity: 0.4 }, important: ['opacity'] },
    ],
  },
};

const EASES: EaseName[] = ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out', 'steps(4, jump-end)', 'steps(4, jump-start)'];

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const iterNum = (i: Iter) => (i === 'infinite' ? Infinity : Number(i));

// ------------------------------------------------------------------ Easing nach CSS Easing

type Bez = [number, number, number, number];
const KEYWORD_BEZ: Record<'ease' | 'ease-in' | 'ease-out' | 'ease-in-out', Bez> = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

function cubicBezier([x1, y1, x2, y2]: Bez) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 60; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-9) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

/** Ausgabe der Timing Function. before = „before flag“ aus CSS Easing (wichtig für steps() am Rand) */
function evalEase(name: EaseName, x: number, before: boolean): number {
  if (name === 'linear') return x;
  if (name === 'steps(4, jump-end)' || name === 'steps(4, jump-start)') {
    const n = 4;
    let step = Math.floor(x * n);
    if (name === 'steps(4, jump-start)') step += 1;
    if (before && (x * n) % 1 === 0) step -= 1;
    if (x >= 0 && step < 0) step = 0;
    if (x <= 1 && step > n) step = n;
    return step / n;
  }
  return cubicBezier(KEYWORD_BEZ[name])(x);
}

// ------------------------------------------------------------------ Zeitmodell nach Web Animations 1

type Phase = 'before' | 'active' | 'after';
interface Timing {
  phase: Phase;
  activeTime: number | null;
  /** directed progress = getComputedTiming().progress bei CSS-Animationen (Effekt-Easing ist linear) */
  progress: number | null;
  iteration: number | null;
  forwards: boolean;
  before: boolean;
}

function timingAt(t: number, s: State): Timing {
  const d = s.duration;
  const n = iterNum(s.iter);
  const ad = n === 0 ? 0 : d * n;
  const end = Math.max(s.delay + ad, 0);
  const bab = Math.max(Math.min(s.delay, end), 0);
  const aab = Math.max(Math.min(s.delay + ad, end), 0);
  // Abspielrichtung vorwärts: Am Endzeitpunkt selbst ist der Effekt schon in der after phase
  const phase: Phase = t < bab ? 'before' : t >= aab ? 'after' : 'active';
  const fillsBack = s.fill === 'backwards' || s.fill === 'both';
  const fillsFwd = s.fill === 'forwards' || s.fill === 'both';
  let activeTime: number | null = null;
  if (phase === 'before') activeTime = fillsBack ? Math.max(t - s.delay, 0) : null;
  else if (phase === 'active') activeTime = t - s.delay;
  else activeTime = fillsFwd ? Math.max(Math.min(t - s.delay, ad), 0) : null;
  if (activeTime === null) return { phase, activeTime, progress: null, iteration: null, forwards: true, before: false };
  const overall = activeTime / d;
  let simple = overall % 1;
  if (simple === 0 && phase !== 'before' && Math.abs(activeTime - ad) < 1e-9 && n !== 0) simple = 1;
  const iteration = phase === 'after' && n === Infinity ? Infinity : simple === 1 ? Math.floor(overall) - 1 : Math.floor(overall);
  const even = iteration % 2 === 0;
  const forwards =
    s.dir === 'normal' ? true : s.dir === 'reverse' ? false : s.dir === 'alternate' ? even : !even;
  const progress = forwards ? simple : 1 - simple;
  const before = (phase === 'before' && forwards) || (phase === 'after' && !forwards);
  return { phase, activeTime, progress, iteration, forwards, before };
}

interface PropKf {
  offset: number;
  value: Val;
  ease: EaseName;
  implicit: boolean;
}

/** Keyframes einer Eigenschaft: doppelte Offsets kaskadieren, fehlende 0 % / 100 % kommen vom Grundwert */
function propKeyframes(prop: PropKey, s: State): PropKf[] {
  const list: PropKf[] = [];
  for (const b of SETS[s.set].blocks) {
    if (!(prop in b.decl) || b.important?.includes(prop)) continue;
    for (const off of b.offsets) {
      const kf: PropKf = {
        offset: off,
        value: b.decl[prop] as Val,
        ease: s.kfEase && b.ease ? b.ease : s.ease,
        implicit: false,
      };
      const same = list.findIndex((k) => k.offset === off);
      if (same >= 0) list[same] = kf;
      else list.push(kf);
    }
  }
  if (list.length === 0) return [];
  if (!list.some((k) => k.offset === 0)) list.push({ offset: 0, value: UNDERLYING[prop], ease: s.ease, implicit: true });
  if (!list.some((k) => k.offset === 1)) list.push({ offset: 1, value: UNDERLYING[prop], ease: s.ease, implicit: true });
  return list.sort((a, b) => a.offset - b.offset);
}

interface Values {
  tx: number;
  opacity: number;
  bg: number[];
  border: string;
}

const colorOf = (v: Val) => (v === 'blue' ? [...BLUE] : [...PINK]);

function valueAt(prop: PropKey, tm: Timing, s: State, dist: number): number | number[] | string {
  const base = (v: Val): number | number[] | string =>
    prop === 'tx' ? (v as number) * dist : prop === 'bg' ? colorOf(v) : prop === 'opacity' ? (v as number) : (v as string);
  const kfs = propKeyframes(prop, s);
  if (tm.progress === null || kfs.length === 0) return base(UNDERLYING[prop]);
  const p = tm.progress;
  let i = 0;
  for (let k = 0; k < kfs.length - 1; k++) if (kfs[k].offset <= p) i = k;
  const a = kfs[i];
  const b = kfs[i + 1];
  if (b.offset === a.offset) return base(b.value);
  const local = (p - a.offset) / (b.offset - a.offset);
  const e = evalEase(a.ease, local, tm.before);
  if (prop === 'border') return e < 0.5 ? (a.value as string) : (b.value as string);
  const va = base(a.value);
  const vb = base(b.value);
  if (prop === 'bg') return (va as number[]).map((c, k) => Math.round(c + ((vb as number[])[k] - c) * e));
  return (va as number) + ((vb as number) - (va as number)) * e;
}

function expected(t: number, s: State, dist: number): Values & { tm: Timing } {
  const tm = timingAt(t, s);
  return {
    tm,
    tx: valueAt('tx', tm, s, dist) as number,
    opacity: valueAt('opacity', tm, s, dist) as number,
    bg: valueAt('bg', tm, s, dist) as number[],
    border: valueAt('border', tm, s, dist) as string,
  };
}

// ------------------------------------------------------------------ Messung

interface Sample extends Values {
  t: number;
  progress: number | null;
  iteration: number | null;
  ok: boolean;
  bad: string[];
}

interface Snapshot extends Values {
  t: number;
  progress: number | null;
  iteration: number | null;
  activeDuration: number;
  endTime: number;
  localTime: number | null;
}

type CssAnim = Animation & { animationName?: string };

function readValues(win: Window, el: Element): Values {
  const cs = win.getComputedStyle(el);
  const m = /matrix\(([^)]+)\)/.exec(cs.transform);
  const tx = m ? parseFloat(m[1].split(',')[4]) : 0;
  const c = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
  const bg = c ? c[1].split(/[ ,/]+/).slice(0, 3).map(Number) : [...PINK];
  return { tx, opacity: parseFloat(cs.opacity), bg, border: cs.borderTopStyle };
}

function diffs(m: Values, e: Values): string[] {
  const bad: string[] = [];
  if (Math.abs(m.tx - e.tx) > 0.6) bad.push('transform');
  if (Math.abs(m.opacity - e.opacity) > 0.011) bad.push('opacity');
  if (m.bg.some((c, k) => Math.abs(c - e.bg[k]) > 1.01)) bad.push('background-color');
  if (m.border !== e.border) bad.push('border-style');
  return bad;
}

/** Zeitbereich der Grafik: Verzögerung, aktive Phase (bei infinite drei Durchläufe) und ein Stück danach */
function range(s: State) {
  const n = iterNum(s.iter);
  const shownAd = s.duration * (n === Infinity ? 3 : n);
  const endShown = Math.max(0, s.delay + shownAd);
  const tail = Math.max(400, endShown * 0.12);
  return { xMax: endShown === 0 ? 1200 : endShown + tail, endShown };
}

function sampleTimes(s: State): number[] {
  const { xMax } = range(s);
  const N = 90;
  const ts = new Set<number>();
  for (let k = 0; k <= N; k++) ts.add(Math.round((xMax * k) / N));
  // Grenzen genau treffen: Ende der Verzögerung, Ende jeder Iteration
  const n = iterNum(s.iter);
  const marks = [s.delay];
  const iters = n === Infinity ? 3 : Math.ceil(n);
  for (let k = 1; k <= iters; k++) marks.push(s.delay + s.duration * Math.min(k, n));
  marks.forEach((x) => [x - 1, x, x + 1].forEach((v) => v >= 0 && v <= xMax && ts.add(v)));
  return [...ts].sort((a, b) => a - b);
}

/** Vergleich mit kleinem Zeitfenster: An Sprungstellen entscheidet sonst eine Millisekunde */
function compare(t: number, m: Values, s: State, dist: number): string[] {
  let best: string[] | null = null;
  for (const dt of [0, -1, 1, -2, 2]) {
    if (t + dt < 0) continue;
    const b = diffs(m, expected(t + dt, s, dist));
    if (best === null || b.length < best.length) best = b;
    if (b.length === 0) break;
  }
  return best ?? [];
}

const EVENTS = ['animationstart', 'animationiteration', 'animationend', 'animationcancel'] as const;
interface LogEntry {
  type: string;
  t: number;
  ct: number | null;
  elapsed: number | null;
}

// ------------------------------------------------------------------ CSS

function easeLine(b: KfBlock, s: State): string {
  if (!s.kfEase || !b.ease) return '';
  const ignored = b.offsets.length === 1 && b.offsets[0] === 1;
  const lastIgnored = b.offsets.includes(1) && b.offsets.length > 1;
  return `\n    animation-timing-function: ${b.ease};${ignored ? ' /* wird ignoriert */' : lastIgnored ? ' /* gilt nur für 0 % */' : ''}`;
}

function keyframesCss(s: State, dist: number): string {
  const blocks = SETS[s.set].blocks.map((b) => {
    const lines: string[] = [];
    const imp = (p: PropKey) => (b.important?.includes(p) ? ' !important; /* wird ignoriert */' : ';');
    if (b.decl.tx !== undefined) lines.push(`transform: translateX(${(b.decl.tx as number) * dist}${b.decl.tx === 0 ? '' : 'px'})${imp('tx')}`);
    if (b.decl.opacity !== undefined) lines.push(`opacity: ${b.decl.opacity}${imp('opacity')}`);
    if (b.decl.bg !== undefined) lines.push(`background-color: ${rgb(colorOf(b.decl.bg))}${imp('bg')}`);
    if (b.decl.border !== undefined) lines.push(`border-style: ${b.decl.border}${imp('border')}`);
    return `  ${b.sel} {\n${lines.map((l) => `    ${l}`).join('\n')}${easeLine(b, s)}\n  }`;
  });
  return `@keyframes ${NAME} {\n${blocks.join('\n')}\n}`;
}

function boxCss(s: State): string {
  return `.box {
  width: ${BOX}px;
  height: ${BOX}px;
  box-sizing: border-box;
  border: 4px solid #1e1226;
  border-radius: 12px;
  background-color: ${rgb(PINK)};
  animation-name: ${NAME};
  animation-duration: ${s.duration}ms;
  animation-timing-function: ${s.ease};
  animation-delay: ${s.delay}ms;
  animation-iteration-count: ${s.iter};
  animation-direction: ${s.dir};
  animation-fill-mode: ${s.fill};
  animation-play-state: paused; /* startet pausiert */
}`;
}

function shorthandCss(s: State): string {
  return `.box {
  /* Dauer, Kurve, Verzögerung, Anzahl, Richtung, Füllmodus, Status, Name zuletzt */
  animation: ${s.duration}ms ${s.ease} ${s.delay}ms ${s.iter} ${s.dir} ${s.fill} paused ${NAME};
}`;
}

// Nur zur Darstellung und zum Neustarten: nicht Teil des gezeigten Codes
const HELPER_CSS = `.track{position:relative;height:${BOX}px}
.ghost{position:absolute;top:0;height:${BOX}px;width:${BOX}px;box-sizing:border-box;border:2px dashed #b9a5c4;border-radius:12px}
.box{position:relative}
html.kfa-restart .box{animation-name:none}
html.kfa-grab .box{animation-fill-mode:both !important}`;

// ------------------------------------------------------------------ Komponente

/** Playground „Keyframe-Labor“: Zeitpunkte ansteuern, berechnete Werte messen und mit dem eigenen Modell vergleichen. */
export default function KeyframesPlayground() {
  const [s, setS] = useState<State>(START);
  const [dist, setDist] = useState(200);
  const [plot, setPlot] = useState<PlotProp>('transform');
  const [samples, setSamples] = useState<Sample[]>([]);
  const [kfInfo, setKfInfo] = useState('');
  const [scrub, setScrub] = useState(0);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [reduce, setReduce] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [status, setStatus] = useState('');

  const docRef = useRef<Document | null>(null);
  const animRef = useRef<CssAnim | null>(null);
  const measuredCss = useRef('');
  const listened = useRef(new WeakSet<Document>());
  const recording = useRef(false);
  const skipCancel = useRef(false);
  const t0 = useRef(0);
  const ticker = useRef<number | undefined>(undefined);
  const stageRef = useRef<HTMLDivElement>(null);
  const sRef = useRef(s);
  sRef.current = s;
  const scrubRef = useRef(scrub);
  scrubRef.current = scrub;
  const distRef = useRef(dist);
  distRef.current = dist;

  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  // Systemeinstellung „Bewegung reduzieren“ der Lern-Seite (die Vorschau bekommt kein Seiten-CSS)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const css = `${boxCss(s)}\n${keyframesCss(s, dist)}`;
  const { xMax } = range(s);

  /** Momentaufnahme an der aktuellen Zeit der Animation */
  const takeSnapshot = useCallback(() => {
    const doc = docRef.current;
    const win = doc?.defaultView;
    const el = doc?.querySelector('.box');
    const anim = animRef.current;
    if (!win || !el || !anim) return;
    const ct = anim.effect?.getComputedTiming();
    const v = readValues(win, el);
    setSnap({
      ...v,
      t: Number(anim.currentTime ?? 0),
      progress: typeof ct?.progress === 'number' ? ct.progress : null,
      iteration: typeof ct?.currentIteration === 'number' ? ct.currentIteration : null,
      activeDuration: Number(ct?.activeDuration ?? 0),
      endTime: Number(ct?.endTime ?? 0),
      localTime: ct?.localTime === null || ct?.localTime === undefined ? null : Number(ct.localTime),
    });
  }, []);

  const stopTicker = () => {
    window.clearInterval(ticker.current);
    ticker.current = undefined;
  };

  /** Neue CSSAnimation erzeugen: animation-name kurz auf none. Sie startet pausiert (CSS: paused). */
  const restart = useCallback((doc: Document): CssAnim | null => {
    const win = doc.defaultView;
    const el = doc.querySelector('.box');
    if (!win || !el) return null;
    const html = doc.documentElement;
    html.classList.add('kfa-restart');
    void win.getComputedStyle(el).animationName;
    // getAnimations() liefert nur Animationen, die laufen oder wirken. Ist die neue Animation sofort vorbei
    // (z.B. 0 Iterationen oder stark negative Verzögerung ohne Füllmodus), wäre sie unsichtbar.
    // Deshalb kurz fill-mode both erzwingen, das Objekt holen und den Füllmodus zurücksetzen (gleiches Objekt).
    html.classList.add('kfa-grab');
    html.classList.remove('kfa-restart');
    void win.getComputedStyle(el).animationName;
    const anim = (el.getAnimations().find((a) => (a as CssAnim).animationName === NAME) as CssAnim | undefined) ?? null;
    html.classList.remove('kfa-grab');
    void win.getComputedStyle(el).animationFillMode;
    animRef.current = anim;
    return anim;
  }, []);

  /** Alle Zeitpunkte ansteuern und messen. Die Animation bleibt dabei pausiert. */
  const measure = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const el = doc.querySelector('.box');
      const st = sRef.current;
      const d = distRef.current;
      const anim = restart(doc);
      if (!win || !el || !anim) {
        setSamples([]);
        setKfInfo('keine CSSAnimation gefunden');
        return;
      }
      anim.pause();
      const out: Sample[] = sampleTimes(st).map((t) => {
        anim.currentTime = t;
        const v = readValues(win, el);
        const ct = anim.effect?.getComputedTiming();
        const bad = compare(t, v, st, d);
        return {
          ...v,
          t,
          progress: typeof ct?.progress === 'number' ? ct.progress : null,
          iteration: typeof ct?.currentIteration === 'number' ? ct.currentIteration : null,
          ok: bad.length === 0,
          bad,
        };
      });
      // getKeyframes(): So hat der Browser die @keyframes-Regel aufgelöst
      const kfs = (anim.effect as KeyframeEffect | null)?.getKeyframes() ?? [];
      setKfInfo(
        kfs
          .map((k) => {
            // camelCase → CSS-Schreibweise, die vier border-*-style-Langformen zusammenfassen
            const props = [
              ...new Set(
                Object.keys(k)
                  .filter((p) => !['offset', 'computedOffset', 'easing', 'composite'].includes(p))
                  .map((p) => (/^border\w+Style$/.test(p) ? 'border-*-style' : p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`))),
              ),
            ];
            const off = Number(k.computedOffset ?? k.offset ?? 0);
            return `${fmt(off * 100)} % (${k.easing}${k.composite === 'replace' ? ', implizit' : ''}): ${props.join(', ')}`;
          })
          .join(' · ') || 'keine Keyframes',
      );
      setSamples(out);
      const sc = Math.min(scrubRef.current, range(st).xMax);
      anim.currentTime = sc;
      takeSnapshot();
    },
    [restart, takeSnapshot],
  );

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!listened.current.has(doc)) {
        listened.current.add(doc);
        // Animation-Events steigen auf. Die Lern-Seite hört am Dokument der Vorschau mit.
        EVENTS.forEach((type) =>
          doc.addEventListener(type, (e) => {
            if (!recording.current) return;
            // Der Neustart (animation-name kurz none) bricht die alte, pausierte Animation ab.
            // Dieses animationcancel gehört nicht zum neuen Durchlauf.
            if (type === 'animationcancel' && skipCancel.current) {
              skipCancel.current = false;
              return;
            }
            if (type === 'animationstart') skipCancel.current = false;
            const ev = e as AnimationEvent;
            const anim = animRef.current;
            setLog((l) => [
              ...l,
              {
                type,
                t: performance.now() - t0.current,
                ct: anim?.currentTime === null || anim?.currentTime === undefined ? null : Number(anim.currentTime),
                elapsed: ev.elapsedTime,
              },
            ]);
          }),
        );
      }
      // Strecke für translateX: so weit, wie die Vorschau Platz hat
      const track = doc.querySelector<HTMLElement>('.track');
      if (track) {
        const d = clamp(Math.floor((track.clientWidth - BOX) / 10) * 10, 80, 320);
        if (d !== distRef.current) {
          setDist(d);
          return; // neues CSS kommt, dann wird gemessen
        }
      }
      const key = doc.getElementById('pg-css')?.textContent ?? '';
      if (key !== measuredCss.current || !animRef.current) {
        measuredCss.current = key;
        recording.current = false;
        stopTicker();
        setPlaying(false);
        measure(doc);
      }
    },
    [measure],
  );

  // Abspielen: immer eine frische Animation von vorn, damit die Events sauber zählen
  const playFromStart = () => {
    const doc = docRef.current;
    if (!doc) return;
    stopTicker();
    setLog([]);
    setStatus('');
    t0.current = performance.now();
    recording.current = true;
    skipCancel.current = true;
    const anim = restart(doc);
    if (!anim) return;
    anim.play(); // Web Animations API: überstimmt ab jetzt animation-play-state: paused
    startTicker(anim);
  };

  const startTicker = (anim: CssAnim) => {
    setPlaying(true);
    stopTicker();
    // Timer statt requestAnimationFrame: läuft auch, wenn der Tab im Hintergrund ist
    ticker.current = window.setInterval(() => {
      setScrub(Math.min(Math.round(Number(anim.currentTime ?? 0)), range(sRef.current).xMax));
      takeSnapshot();
    }, 100);
    anim.finished.then(
      () => {
        if (animRef.current !== anim) return;
        stopTicker();
        setPlaying(false);
        setScrub(Math.min(Math.round(Number(anim.currentTime ?? 0)), range(sRef.current).xMax));
        takeSnapshot();
        setStatus(`finished-Promise erfüllt nach ${fmt(performance.now() - t0.current)} ms (gemessen auf diesem Gerät).`);
      },
      () => {
        // abgebrochen (AbortError): neue Einstellungen oder Neustart
      },
    );
  };

  const pause = (reason?: string) => {
    const anim = animRef.current;
    if (!anim) return;
    anim.pause();
    stopTicker();
    setPlaying(false);
    setScrub(Math.min(Math.round(Number(anim.currentTime ?? 0)), xMax));
    takeSnapshot();
    if (reason) setStatus(reason);
  };

  const resume = () => {
    const anim = animRef.current;
    if (!anim) return;
    recording.current = true;
    anim.play();
    startTicker(anim);
  };

  // Läuft die Animation und die Vorschau verlässt den sichtbaren Bereich: anhalten
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !playing) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => !e.isIntersecting)) pause('Automatisch pausiert: Die Vorschau war nicht mehr zu sehen.');
    });
    io.observe(el);
    const onHide = () => {
      if (document.hidden) pause('Automatisch pausiert: Der Tab war im Hintergrund.');
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onHide);
    };
    // pause ist bei jedem Rendern neu, der Effekt hängt nur am Zustand „läuft“
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  useEffect(
    () => () => {
      stopTicker();
      animRef.current?.pause();
    },
    [],
  );

  const onScrub = (v: number) => {
    const anim = animRef.current;
    setScrub(v);
    if (!anim) return;
    if (playing) {
      anim.pause();
      stopTicker();
      setPlaying(false);
    }
    anim.currentTime = v;
    takeSnapshot();
  };

  // ---------------------------------------------------------------- Auswertung
  const n = iterNum(s.iter);
  const bad = samples.filter((p) => !p.ok);
  const badProps = [...new Set(bad.flatMap((p) => p.bad))];
  // progress: gemessen gegen eigene Rechnung, mit ±1 ms Fenster an Grenzen
  const progressBad = samples.filter((p) =>
    [0, -1, 1].every((dt) => {
      const q = timingAt(p.t + dt, s).progress;
      if (q === null || p.progress === null) return (q === null) !== (p.progress === null);
      return Math.abs(q - p.progress) > 0.002;
    }),
  );
  const motionBlocked = reduce && !allowMotion;
  const exp = snap ? expected(snap.t, s, dist) : null;

  const computed: ComputedValue[] = [];
  if (snap) {
    computed.push(
      {
        label: 'currentTime',
        value: `${fmt(snap.t)} ms`,
        hint: `Phase laut eigener Rechnung: ${exp ? phaseLabel(exp.tm.phase) : '–'}`,
      },
      {
        label: 'getComputedTiming().progress',
        value: snap.progress === null ? 'null' : fmt(snap.progress, 3),
        hint: `Fortschritt in der Iteration nach Richtung. Eigene Rechnung: ${exp?.tm.progress === null || !exp ? 'null' : fmt(exp.tm.progress, 3)}`,
      },
      {
        label: 'currentIteration',
        value: snap.iteration === null ? 'null' : snap.iteration === Infinity ? 'Infinity' : fmt(snap.iteration),
        hint: 'Zählt ab 0',
      },
      {
        label: 'activeDuration / endTime',
        value: `${snap.activeDuration === Infinity ? 'Infinity' : `${fmt(snap.activeDuration)} ms`} / ${snap.endTime === Infinity ? 'Infinity' : `${fmt(snap.endTime)} ms`}`,
        hint: 'Dauer × Anzahl; Ende = max(Verzögerung + aktive Dauer, 0)',
      },
      {
        label: 'Berechnete Werte (getComputedStyle)',
        value: `translateX ${fmt(snap.tx, 1)} px · opacity ${fmt(snap.opacity, 2)} · ${rgb(snap.bg)} · ${snap.border}`,
        hint: 'aus dem Fenster der Vorschau gelesen',
      },
    );
  }
  if (kfInfo) computed.push({ label: 'getKeyframes()', value: kfInfo, hint: 'So hat der Browser die @keyframes-Regel aufgelöst' });

  return (
    <Playground
      title="Keyframe-Labor"
      task={
        <p>
          Die Box steht still. Die Seite steuert die Animation per Web Animations API auf feste Zeitpunkte, liest dort mit{' '}
          <code>getComputedStyle()</code> die Werte aus und vergleicht sie mit ihrer eigenen Rechnung. Stell{' '}
          <strong>Verzögerung</strong>, <strong>Richtung</strong> und <strong>Füllmodus</strong> um und schau, wo sich die
          Kurve ändert. Mit dem Zeitregler fährst du die Animation von Hand ab. Abspielen ist optional.
        </p>
      }
      onReset={() => {
        setS(START);
        setPlot('transform');
        setScrub(0);
        setLog([]);
        setStatus('');
      }}
      controls={
        <>
          <Select
            label="Keyframes"
            value={s.set}
            options={(Object.keys(SETS) as SetId[]).map((k) => ({ value: k, label: SETS[k].label }))}
            onChange={set('set')}
          />
          <Slider label="animation-duration" value={s.duration} min={600} max={4000} step={100} unit="ms" onChange={set('duration')} />
          <Slider label="animation-delay" value={s.delay} min={-2000} max={2000} step={100} unit="ms" onChange={set('delay')} />
          <Select
            label="animation-iteration-count"
            value={s.iter}
            options={(['0', '1', '1.5', '2', '3', 'infinite'] as Iter[]).map((v) => ({ value: v, label: v }))}
            onChange={set('iter')}
          />
          <Select
            label="animation-direction"
            value={s.dir}
            options={(['normal', 'reverse', 'alternate', 'alternate-reverse'] as Dir[]).map((v) => ({ value: v, label: v }))}
            onChange={set('dir')}
          />
          <Select
            label="animation-fill-mode"
            value={s.fill}
            options={(['none', 'forwards', 'backwards', 'both'] as Fill[]).map((v) => ({ value: v, label: v }))}
            onChange={set('fill')}
          />
          <Select
            label="animation-timing-function"
            value={s.ease}
            options={EASES.map((v) => ({ value: v, label: v === 'ease' ? 'ease (Standard)' : v }))}
            onChange={set('ease')}
          />
          <Toggle
            label="Timing Function pro Keyframe"
            hint="animation-timing-function in einzelnen Keyframes"
            checked={s.kfEase}
            onChange={set('kfEase')}
          />
          <Segmented
            label="Grafik zeigt"
            value={plot}
            options={[
              { value: 'transform', label: 'translateX' },
              { value: 'opacity', label: 'opacity' },
            ]}
            onChange={setPlot}
          />
        </>
      }
      preview={
        <div ref={stageRef} className="kfa-stage">
          <div className="kfa-actions">
            {motionBlocked ? (
              <div className="kfa-reduce" role="note">
                <p>
                  Dein System wünscht <strong>weniger Bewegung</strong> (<code>prefers-reduced-motion: reduce</code>). Deshalb
                  gibt es hier kein Abspielen. Messen und der Zeitregler funktionieren trotzdem. Mehr in{' '}
                  <Link href="/accessibility/bewegung/">Bewegung und Animation</Link>.
                </p>
                <button type="button" className="btn btn-ghost kfa-btn" onClick={() => setAllowMotion(true)}>
                  Trotzdem abspielen erlauben
                </button>
              </div>
            ) : (
              <>
                <button type="button" className="btn btn-primary kfa-btn" onClick={playFromStart}>
                  Von vorn abspielen
                </button>
                <button
                  type="button"
                  className="btn btn-ghost kfa-btn"
                  onClick={() => (playing ? pause() : resume())}
                  disabled={!animRef.current}
                >
                  {playing ? 'Pausieren' : 'Weiter abspielen'}
                </button>
              </>
            )}
          </div>
          <LivePreview
            title="Vorschau: Box mit Keyframe-Animation"
            html={`<div class="track"><div class="ghost"></div><div class="box"></div></div>`}
            css={`${HELPER_CSS}\n${css}`}
            minHeight={90}
            onRender={onRender}
          />
          <Slider
            label="Zeitpunkt (currentTime)"
            value={Math.min(scrub, Math.round(xMax))}
            min={0}
            max={Math.round(xMax)}
            step={Math.max(10, Math.round(xMax / 200 / 10) * 10)}
            unit=" ms"
            onChange={onScrub}
          />
          <p className="kfa-status" role="status">
            {status}
          </p>
        </div>
      }
      aside={
        <>
          <ValuePlot s={s} dist={dist} samples={samples} prop={plot} scrub={snap?.t ?? scrub} xMax={xMax} />
          <ProgressPlot s={s} samples={samples} xMax={xMax} />
          <ColorStrip s={s} dist={dist} samples={samples} xMax={xMax} />
          <EventLog entries={log} playing={playing} />
        </>
      }
      computed={computed}
      result={
        <Explain
          s={s}
          n={n}
          samples={samples}
          badCount={bad.length}
          badProps={badProps}
          progressBad={progressBad.length}
          dist={dist}
        />
      }
      code={[
        { lang: 'css', code: css, label: 'Aktuelles CSS (Langformen)' },
        { lang: 'css', code: shorthandCss(s), label: 'Dasselbe als Kurzschreibweise' },
      ]}
      note={
        <>
          Die Vorschau ist ein iframe ohne Skripte. Die Lern-Seite holt sich mit <code>getAnimations()</code> das{' '}
          <code>CSSAnimation</code>-Objekt, hält es mit <code>pause()</code> an und setzt <code>currentTime</code> nacheinander
          auf {samples.length || 'rund 100'} feste Zeitpunkte. Dort liest sie <code>getComputedStyle()</code> und{' '}
          <code>getComputedTiming()</code>. Die Linien rechnet die Demo selbst nach Web Animations 1 und CSS Easing
          (vereinfacht: nur die Fälle dieser Demo). Abspielen nutzt <code>play()</code>, die Events kommen live aus der
          Vorschau. Gemessen in deinem Browser; geprüft in Chrome 156.
        </>
      }
    />
  );
}

const phaseLabel = (p: Phase) => (p === 'before' ? 'before (vor dem Start)' : p === 'active' ? 'active (läuft)' : 'after (vorbei)');

// ------------------------------------------------------------------ Grafiken

const W = 560;
const M = { l: 52, r: 14, t: 12, b: 34 };

function niceStep(range: number) {
  const raw = range / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

/** Hintergrund: Verzögerung, Grenzen der Iterationen, Ende */
function TimeAxis({ s, xMax, H, sx }: { s: State; xMax: number; H: number; sx: (x: number) => number }) {
  const n = iterNum(s.iter);
  const step = niceStep(xMax);
  const ticks: number[] = [];
  for (let t = 0; t <= xMax; t += step) ticks.push(t);
  const bounds: number[] = [];
  const iters = n === Infinity ? 3 : Math.ceil(n);
  for (let k = 1; k <= iters; k++) {
    const x = s.delay + s.duration * Math.min(k, n);
    if (x > 0 && x < xMax) bounds.push(x);
  }
  return (
    <g>
      {s.delay > 0 && (
        <g>
          <rect x={sx(0)} y={M.t} width={sx(s.delay) - sx(0)} height={H - M.t - M.b} fill="#f3eef6" />
          <text x={sx(0) + 4} y={M.t + 14} fontSize="12" fill="#5b4a63">
            Verzögerung
          </text>
        </g>
      )}
      <g stroke="#e6dcea">
        {ticks.map((t) => (
          <line key={t} x1={sx(t)} x2={sx(t)} y1={M.t} y2={H - M.b} />
        ))}
      </g>
      <g stroke="#8c7799" strokeDasharray="3 3">
        {bounds.map((x) => (
          <line key={x} x1={sx(x)} x2={sx(x)} y1={M.t} y2={H - M.b} />
        ))}
      </g>
      <g fontSize="12" fill="#5b4a63" fontFamily="ui-monospace, monospace">
        {ticks.map((t) => (
          <text key={t} x={sx(t)} y={H - M.b + 16} textAnchor="middle">
            {fmt(t)}
          </text>
        ))}
        <text x={W - M.r} y={H - 2} textAnchor="end" fontFamily="system-ui, sans-serif">
          currentTime in ms
        </text>
      </g>
      <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} stroke="#5b4a63" />
    </g>
  );
}

function curvePoints(s: State, xMax: number, f: (t: number) => number | null): (string | null)[] {
  const ts = new Set<number>();
  for (let k = 0; k <= 400; k++) ts.add((xMax * k) / 400);
  // Sprungstellen genau treffen
  const n = iterNum(s.iter);
  const iters = n === Infinity ? 3 : Math.ceil(n);
  const marks = [s.delay];
  for (let k = 1; k <= iters; k++) marks.push(s.delay + s.duration * Math.min(k, n));
  const offs = [...new Set(SETS[s.set].blocks.flatMap((b) => b.offsets))];
  for (let k = 0; k < iters; k++) {
    offs.forEach((o) => [0.25, 0.5, 0.75, o].forEach((q) => marks.push(s.delay + s.duration * (k + q))));
    if (s.ease.startsWith('steps') || s.kfEase) for (let j = 1; j < 16; j++) marks.push(s.delay + (s.duration * (k * 16 + j)) / 16);
  }
  marks.forEach((m) => [m - 0.01, m + 0.01].forEach((x) => x >= 0 && x <= xMax && ts.add(x)));
  return [...ts]
    .sort((a, b) => a - b)
    .map((t) => {
      const v = f(t);
      return v === null ? null : `${t},${v}`;
    });
}

function ValuePlot({
  s,
  dist,
  samples,
  prop,
  scrub,
  xMax,
}: {
  s: State;
  dist: number;
  samples: Sample[];
  prop: PlotProp;
  scrub: number;
  xMax: number;
}) {
  const H = 230;
  const sx = (x: number) => M.l + (x / xMax) * (W - M.l - M.r);
  const yMax = prop === 'transform' ? dist : 1;
  const sy = (y: number) => M.t + ((yMax * 1.06 - y) / (yMax * 1.12)) * (H - M.t - M.b);
  const pts = curvePoints(s, xMax, (t) => {
    const e = expected(t, s, dist);
    return prop === 'transform' ? e.tx : e.opacity;
  })
    .filter((p): p is string => p !== null)
    .map((p) => {
      const [t, v] = p.split(',').map(Number);
      return `${sx(t).toFixed(1)},${sy(v).toFixed(1)}`;
    });
  const bad = samples.filter((p) => !p.ok).length;
  const label = `Berechneter Verlauf von ${prop === 'transform' ? 'translateX' : 'opacity'} über currentTime und ${samples.length} Messpunkte, davon ${bad} mit Abweichung.`;
  return (
    <figure className="pg-diagram kfa-plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <TimeAxis s={s} xMax={xMax} H={H} sx={sx} />
        <g fontSize="12" fill="#5b4a63" fontFamily="ui-monospace, monospace" textAnchor="end">
          <text x={M.l - 6} y={sy(0) + 4}>
            {prop === 'transform' ? '0 px' : '0'}
          </text>
          <text x={M.l - 6} y={sy(yMax) + 4}>
            {prop === 'transform' ? `${dist} px` : '1'}
          </text>
        </g>
        <g stroke="#b9a5c4" strokeDasharray="4 3">
          <line x1={M.l} x2={W - M.r} y1={sy(0)} y2={sy(0)} />
          <line x1={M.l} x2={W - M.r} y1={sy(yMax)} y2={sy(yMax)} />
        </g>
        <polyline points={pts.join(' ')} fill="none" stroke="#1e1226" strokeWidth="1.8" />
        {samples.map((p) => (
          <circle
            key={p.t}
            cx={sx(p.t)}
            cy={sy(prop === 'transform' ? p.tx : p.opacity)}
            r={p.ok ? 2.6 : 4}
            fill={p.ok ? '#c21366' : '#fff'}
            stroke={p.ok ? 'none' : '#b3261e'}
            strokeWidth="2"
          />
        ))}
        {scrub >= 0 && scrub <= xMax && (
          <line x1={sx(scrub)} x2={sx(scrub)} y1={M.t} y2={H - M.b} stroke="#1d5fb8" strokeWidth="2" />
        )}
      </svg>
      <figcaption>
        <span className="kfa-key kfa-key-line" aria-hidden="true" /> eigene Rechnung{' '}
        <span className="kfa-key kfa-key-dot" aria-hidden="true" /> gemessen{' '}
        <span className="kfa-key kfa-key-bad" aria-hidden="true" /> gemessen, weicht ab{' '}
        <span className="kfa-key kfa-key-now" aria-hidden="true" /> Zeitregler. Gestrichelt senkrecht: Ende einer Iteration
        {iterNum(s.iter) === Infinity ? ' (bei infinite die ersten drei)' : ''}.
      </figcaption>
    </figure>
  );
}

function ProgressPlot({ s, samples, xMax }: { s: State; samples: Sample[]; xMax: number }) {
  const H = 150;
  const sx = (x: number) => M.l + (x / xMax) * (W - M.l - M.r);
  const sy = (y: number) => M.t + ((1.08 - y) / 1.16) * (H - M.t - M.b);
  // Lücken (progress = null) als getrennte Linienstücke
  const segs: string[][] = [[]];
  curvePoints(s, xMax, (t) => timingAt(t, s).progress).forEach((p) => {
    if (p === null) {
      if (segs[segs.length - 1].length) segs.push([]);
      return;
    }
    const [t, v] = p.split(',').map(Number);
    segs[segs.length - 1].push(`${sx(t).toFixed(1)},${sy(v).toFixed(1)}`);
  });
  const nulls = samples.filter((p) => p.progress === null).length;
  return (
    <figure className="pg-diagram kfa-plot">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`getComputedTiming().progress über currentTime: eigene Rechnung als Linie, ${samples.length - nulls} gemessene Werte, ${nulls} Mal null.`}
      >
        <TimeAxis s={s} xMax={xMax} H={H} sx={sx} />
        <g fontSize="12" fill="#5b4a63" fontFamily="ui-monospace, monospace" textAnchor="end">
          <text x={M.l - 6} y={sy(0) + 4}>
            0
          </text>
          <text x={M.l - 6} y={sy(1) + 4}>
            1
          </text>
        </g>
        <g stroke="#b9a5c4" strokeDasharray="4 3">
          <line x1={M.l} x2={W - M.r} y1={sy(0)} y2={sy(0)} />
          <line x1={M.l} x2={W - M.r} y1={sy(1)} y2={sy(1)} />
        </g>
        {segs
          .filter((g) => g.length > 0)
          .map((g, i) => (
            <polyline key={i} points={g.join(' ')} fill="none" stroke="#1e1226" strokeWidth="1.6" />
          ))}
        {samples.map((p) =>
          p.progress === null ? (
            <text key={p.t} x={sx(p.t)} y={H - M.b - 4} fontSize="9" textAnchor="middle" fill="#8c7799">
              ×
            </text>
          ) : (
            <circle key={p.t} cx={sx(p.t)} cy={sy(p.progress)} r="2.3" fill="#1d5fb8" />
          ),
        )}
      </svg>
      <figcaption>
        <code>getComputedTiming().progress</code>: der Fortschritt innerhalb der aktuellen Iteration nach{' '}
        <code>animation-direction</code>. × = <code>null</code>, die Animation wirkt dort nicht (kein Füllmodus).
      </figcaption>
    </figure>
  );
}

function ColorStrip({ s, dist, samples, xMax }: { s: State; dist: number; samples: Sample[]; xMax: number }) {
  if (samples.length === 0) return null;
  const H = s.set === 'fromto' ? 96 : 64;
  const sx = (x: number) => M.l + (x / xMax) * (W - M.l - M.r);
  const cells = samples.map((p, i) => {
    const next = samples[i + 1]?.t ?? xMax;
    return { p, x: sx(p.t), w: Math.max(1, sx(next) - sx(p.t) + 0.5), e: expected(p.t, s, dist) };
  });
  const flip = s.set === 'fromto' ? samples.find((p) => p.border === 'dashed') : undefined;
  return (
    <figure className="pg-diagram kfa-plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`background-color an ${samples.length} Zeitpunkten, gemessen und berechnet${s.set === 'fromto' ? ', dazu border-style' : ''}.`}>
        <g fontSize="11" fill="#5b4a63" fontFamily="system-ui, sans-serif" textAnchor="end">
          <text x={M.l - 6} y={20}>
            gemessen
          </text>
          <text x={M.l - 6} y={46}>
            berechnet
          </text>
          {s.set === 'fromto' && <text x={M.l - 6} y={76}>border</text>}
        </g>
        {cells.map(({ p, x, w, e }) => (
          <g key={p.t}>
            <rect x={x} y={8} width={w} height={18} fill={rgb(p.bg)} />
            <rect x={x} y={34} width={w} height={18} fill={rgb(e.bg)} />
            {s.set === 'fromto' && <rect x={x} y={64} width={w} height={18} fill={p.border === 'dashed' ? '#1e1226' : '#e6dcea'} />}
          </g>
        ))}
      </svg>
      <figcaption>
        Farbe von {rgb(PINK)} nach {rgb(BLUE)}.
        {s.set === 'fromto' && (
          <>
            {' '}
            Unterste Zeile: <code>border-style</code> (hell = solid, dunkel = dashed). Diskret: Der Wert springt, wenn die
            Kurve 50 % erreicht.{flip ? ` Erster Messpunkt mit dashed: ${fmt(flip.t)} ms.` : ' In diesem Bereich nie dashed.'}
          </>
        )}
      </figcaption>
    </figure>
  );
}

function EventLog({ entries, playing }: { entries: LogEntry[]; playing: boolean }) {
  const shown = entries.slice(-20);
  return (
    <div className="kfa-log">
      <h4 className="pg-sub">Animation-Events (nur beim Abspielen)</h4>
      {shown.length === 0 ? (
        <p className="kfa-log-empty">
          {playing ? 'Läuft … noch keine Events.' : 'Noch keine Events. Beim Ansteuern fester Zeitpunkte zeichnet die Demo keine Events auf.'}
        </p>
      ) : (
        <ol>
          {entries.length > shown.length && <li className="kfa-log-more">… {entries.length - shown.length} ältere</li>}
          {shown.map((e, i) => (
            <li key={i} className={`kfa-ev kfa-ev-${e.type.replace('animation', '')}`}>
              <span className="kfa-ev-t">{fmt(e.t)} ms</span> <code>{e.type}</code>{' '}
              <span className="kfa-ev-el">
                elapsedTime {e.elapsed === null ? '–' : fmt(e.elapsed, 3)} s, currentTime {e.ct === null ? 'null' : `${fmt(e.ct)} ms`}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Erklärung

function Explain({
  s,
  n,
  samples,
  badCount,
  badProps,
  progressBad,
  dist,
}: {
  s: State;
  n: number;
  samples: Sample[];
  badCount: number;
  badProps: string[];
  progressBad: number;
  dist: number;
}) {
  const parts: ReactNode[] = [];
  const ad = n === 0 ? 0 : s.duration * n;
  if (samples.length > 0) {
    parts.push(
      badCount === 0 && progressBad === 0 ? (
        <p key="cmp">
          Alle {samples.length} Messpunkte stimmen mit der eigenen Rechnung überein (vier Eigenschaften und{' '}
          <code>progress</code>).
        </p>
      ) : (
        <p key="cmp" className="kfa-bad">
          <strong>Abweichung:</strong> {badCount} von {samples.length} Messpunkten passen nicht zur eigenen Rechnung
          {badProps.length ? ` (${badProps.join(', ')})` : ''}
          {progressBad ? `, bei ${progressBad} Punkten weicht progress ab` : ''}. Die Rechnung ist ein vereinfachtes Modell,
          maßgeblich ist der Browser.
        </p>
      ),
    );
  }
  parts.push(
    <p key="ad">
      Aktive Dauer = {fmt(s.duration)} ms × {s.iter} = {n === Infinity ? 'unendlich' : `${fmt(ad)} ms`}.{' '}
      {s.delay > 0 && <>Die ersten {fmt(s.delay)} ms sind Verzögerung (before phase). </>}
      {s.delay < 0 && (
        <>
          Negative Verzögerung: Bei <code>currentTime</code> 0 ist die Animation schon {fmt(-s.delay)} ms weit. Sie beginnt
          mitten im Ablauf
          {n !== Infinity && -s.delay >= ad ? ', hier sogar schon nach ihrem Ende' : ''}.{' '}
        </>
      )}
      {n === 0 && <>Bei 0 Durchläufen gibt es keine aktive Phase, höchstens den Füllwert. </>}
    </p>,
  );
  const fillTxt: Record<Fill, string> = {
    none: 'Vor dem Start (in der Verzögerung) und nach dem Ende wirkt die Animation nicht. Die Box zeigt ihren Grundwert, progress ist null.',
    forwards: 'Nach dem Ende bleibt der Wert des letzten Moments stehen. In der Verzögerung gilt der Grundwert.',
    backwards: 'Schon in der Verzögerung gilt der Wert, mit dem die erste Iteration beginnt. Nach dem Ende springt die Box zurück.',
    both: 'forwards und backwards zusammen.',
  };
  parts.push(
    <p key="fill">
      <code>animation-fill-mode: {s.fill}</code>: {fillTxt[s.fill]}
      {(s.fill === 'backwards' || s.fill === 'both') && (s.dir === 'reverse' || s.dir === 'alternate-reverse') && (
        <> Mit <code>{s.dir}</code> ist das der 100-%-Keyframe, denn die erste Iteration läuft rückwärts.</>
      )}
    </p>,
  );
  if (s.dir !== 'normal') {
    parts.push(
      <p key="dir">
        <code>{s.dir}</code>:{' '}
        {s.dir === 'reverse'
          ? 'Jede Iteration läuft von 100 % nach 0 %. Auch die Timing Functions laufen rückwärts: Aus ease-in wird optisch ein ease-out.'
          : s.dir === 'alternate'
            ? 'Iteration 0, 2, … laufen vorwärts, 1, 3, … rückwärts. Bei nur einem Durchlauf siehst du keinen Unterschied zu normal.'
            : 'Iteration 0, 2, … laufen rückwärts, 1, 3, … vorwärts.'}
      </p>,
    );
  }
  if (s.set === 'implicit') {
    parts.push(
      <p key="impl">
        Es gibt keinen 0-%- und keinen 100-%-Keyframe. Der Browser baut sie aus den Werten der Box ohne Animation:{' '}
        <code>transform: none</code> und <code>opacity: 1</code>. In <code>getKeyframes()</code> erscheinen sie zusätzlich
        (Chrome markiert sie mit <code>composite: replace</code>, hier „implizit“).
      </p>,
    );
  }
  if (s.set === 'merge') {
    parts.push(
      <p key="merge">
        Die zwei <code>50%</code>-Blöcke werden zusammengeführt: <code>transform</code> aus dem ersten,{' '}
        <code>background-color</code> aus dem zweiten. Die Deklaration mit <code>!important</code> verwirft der Browser:{' '}
        <code>opacity</code> bleibt bei 1 (schalte die Grafik auf opacity). Für <code>background-color</code> fehlen 0 % und
        100 %, sie kommen vom Grundwert.
      </p>,
    );
    if (s.kfEase && s.ease !== 'ease-out') {
      parts.push(
        <p key="merge-ease">
          <strong>Sonderfall implizite Keyframes:</strong> Der Block <code>0%, 100%</code> hat jetzt eine eigene Kurve
          (ease-out), enthält aber kein <code>background-color</code>. Laut CSS Animations 2 (Editor&apos;s Draft) bekommt
          der fehlende Wert dann einen eigenen 0-%-Keyframe mit der Kurve vom Element ({s.ease}). So rechnet diese Demo, und
          so meldet es auch <code>getKeyframes()</code>. Gemessen in Chrome 156 nimmt der Browser für die Werte aber die
          Kurve des <code>0%</code>-Blocks. Deshalb markiert die Demo hier Abweichungen bei <code>background-color</code>
          (Farbstreifen: obere und untere Zeile unterscheiden sich zwischen 0 und 50 %). Zeigt dein Browser keine
          Abweichung, rechnet er wie die Spezifikation.
        </p>,
      );
    }
  }
  if (s.kfEase) {
    parts.push(
      <p key="kfe">
        Eine <code>animation-timing-function</code> im Keyframe gilt für das Stück <strong>bis zum nächsten Keyframe</strong>.
        Im 100-%-Keyframe wird sie ignoriert, weil danach nichts mehr kommt.
        {s.set === 'implicit' && (
          <> Der implizite 0-%-Keyframe hat die Kurve des Elements ({s.ease}), erst ab 50 % gilt die Kurve aus dem Keyframe.</>
        )}
      </p>,
    );
  } else if (s.ease.startsWith('steps')) {
    parts.push(
      <p key="steps">
        <code>{s.ease}</code> gilt für <strong>jedes Stück zwischen zwei Keyframes</strong> einzeln, nicht für die ganze
        Animation. Bei mehreren Stationen gibt es deshalb in jedem Abschnitt 4 Stufen.
      </p>,
    );
  }
  parts.push(
    <p key="dist" className="kfa-small">
      Strecke für translateX: {dist} px (passt sich der Breite der Vorschau an).
    </p>,
  );
  return <>{parts}</>;
}
