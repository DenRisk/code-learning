'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/scroll-driven.css';

// ------------------------------------------------------------------ Typen und Startwerte

type Kind = 'scroll' | 'view' | 'named';
type Axis = 'block' | 'inline' | 'y' | 'x';
type Scroller = 'nearest' | 'root' | 'self';
type Flow = 'vertical' | 'horizontal';
type RangeName = 'normal' | 'cover' | 'contain' | 'entry' | 'exit' | 'entry-crossing' | 'exit-crossing';
type Duration = 'auto' | '1s' | '0s';

interface State {
  kind: Kind;
  axis: Axis;
  scroller: Scroller;
  flow: Flow;
  preset: string;
  startName: RangeName;
  startPct: number;
  endName: RangeName;
  endPct: number;
  scrollStart: number;
  scrollEnd: number;
  inset: 'auto' | 'px';
  insetStart: number;
  insetEnd: number;
  big: boolean;
  order: 'after' | 'before';
  duration: Duration;
  scope: boolean;
}

const START: State = {
  kind: 'scroll',
  axis: 'block',
  scroller: 'nearest',
  flow: 'vertical',
  preset: 'normal',
  startName: 'normal',
  startPct: 0,
  endName: 'normal',
  endPct: 100,
  scrollStart: 0,
  scrollEnd: 100,
  inset: 'auto',
  insetStart: 40,
  insetEnd: 20,
  big: false,
  order: 'after',
  duration: 'auto',
  scope: true,
};

const RANGE_NAMES: { value: RangeName; label: string }[] = [
  { value: 'normal', label: 'normal' },
  { value: 'cover', label: 'cover' },
  { value: 'contain', label: 'contain' },
  { value: 'entry', label: 'entry' },
  { value: 'exit', label: 'exit' },
  { value: 'entry-crossing', label: 'entry-crossing' },
  { value: 'exit-crossing', label: 'exit-crossing' },
];

const VIEW_PRESETS: { value: string; label: string; r?: [RangeName, number, RangeName, number] }[] = [
  { value: 'normal', label: 'normal (ganze Timeline = cover)', r: ['normal', 0, 'normal', 100] },
  { value: 'cover', label: 'cover', r: ['cover', 0, 'cover', 100] },
  { value: 'contain', label: 'contain', r: ['contain', 0, 'contain', 100] },
  { value: 'entry', label: 'entry', r: ['entry', 0, 'entry', 100] },
  { value: 'exit', label: 'exit', r: ['exit', 0, 'exit', 100] },
  { value: 'entry-crossing', label: 'entry-crossing', r: ['entry-crossing', 0, 'entry-crossing', 100] },
  { value: 'exit-crossing', label: 'exit-crossing', r: ['exit-crossing', 0, 'exit-crossing', 100] },
  { value: 'reveal', label: 'entry 25% cover 50% (Reveal)', r: ['entry', 25, 'cover', 50] },
  { value: 'custom', label: 'Eigene Werte' },
];

const SCROLL_PRESETS: { value: string; label: string; r?: [number, number] }[] = [
  { value: 'normal', label: 'normal (0 % bis 100 %)', r: [0, 100] },
  { value: 'mid', label: '20 % 80 %', r: [20, 80] },
  { value: 'first', label: '0 % 50 % (erste Hälfte)', r: [0, 50] },
  { value: 'custom', label: 'Eigene Werte' },
];

// Feste Maße in der Vorschau (ganze Pixel, damit offsetTop/offsetLeft genau sind)
const SC_H = 220;
const ITEM = 90;
const GAP = 12;
const CARD = 80;
const BIG = 300;
const N_POINTS = 21;

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const pct = (n: number | null, d = 1) => (n === null ? '–' : `${fmt(n * 100, d)} %`);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Physische Richtung der Achse. Die Vorschau nutzt horizontal-tb: block = y, inline = x. */
const physical = (a: Axis): Flow => (a === 'block' || a === 'y' ? 'vertical' : 'horizontal');

/** Welches Element in der Vorschau animiert wird */
const targetOf = (s: State): 'bar' | 'sc' | 'card' =>
  s.kind === 'view' ? 'card' : s.kind === 'scroll' && s.scroller === 'self' ? 'sc' : 'bar';
const animNameOf = (s: State) => (s.kind === 'view' ? 'reveal' : s.kind === 'scroll' && s.scroller === 'self' ? 'fill' : 'grow');

// ------------------------------------------------------------------ CSS erzeugen

function rangeText(s: State): { short: string | null; start: string; end: string } {
  if (s.kind === 'scroll') {
    if (s.scrollStart === 0 && s.scrollEnd === 100) return { short: null, start: 'normal', end: 'normal' };
    return { short: `${s.scrollStart}% ${s.scrollEnd}%`, start: `${s.scrollStart}%`, end: `${s.scrollEnd}%` };
  }
  const start = s.startName === 'normal' ? 'normal' : `${s.startName} ${s.startPct}%`;
  const end = s.endName === 'normal' ? 'normal' : `${s.endName} ${s.endPct}%`;
  if (start === 'normal' && end === 'normal') return { short: null, start, end };
  if (s.startName !== 'normal' && s.startName === s.endName && s.startPct === 0 && s.endPct === 100) {
    return { short: s.startName, start, end };
  }
  return { short: `${start} ${end}`, start, end };
}

function timelineValue(s: State): string {
  if (s.kind === 'named') return '--card';
  if (s.kind === 'view') return s.inset === 'auto' ? `view(${s.axis})` : `view(${s.axis} ${s.insetStart}px ${s.insetEnd}px)`;
  return `scroll(${s.scroller} ${s.axis})`;
}

/** Das CSS, um das es geht (wird angezeigt und in der Vorschau benutzt) */
function buildCss(s: State, motion: boolean): string {
  const horiz = s.flow === 'horizontal';
  const name = animNameOf(s);
  const target = targetOf(s);
  const sel = target === 'sc' ? '.sc' : target === 'card' ? '.card' : '.bar';
  const dur = s.duration === 'auto' ? '' : ` ${s.duration}`;
  const shorthand = `  animation: ${name}${dur} linear both;`;
  const timeline = `  animation-timeline: ${timelineValue(s)};`;
  const r = rangeText(s);
  const range = r.short ? [`  animation-range: ${r.short};`] : [];
  const decl = s.order === 'after' ? [shorthand, timeline, ...range] : [timeline, ...range, shorthand];

  const keyframes: string[] = [];
  if (name === 'grow') {
    keyframes.push(`@keyframes grow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}`);
  } else if (name === 'fill') {
    keyframes.push(`@keyframes fill {
  from { background-size: 0% 6px; }
  to { background-size: 100% 6px; }
}`);
  } else {
    const move = horiz ? '48px 0' : '0 48px';
    keyframes.push(
      motion
        ? `@keyframes reveal {
  from { opacity: 0.2; translate: ${move}; }
  to { opacity: 1; translate: 0 0; }
}`
        : `/* Ohne Bewegung: nur Deckkraft */
@keyframes reveal {
  from { opacity: 0.2; }
  to { opacity: 1; }
}`,
    );
  }

  const blocks: string[] = [];
  if (s.kind === 'named') {
    const inset = s.inset === 'auto' ? '' : `\n  view-timeline-inset: ${s.insetStart}px ${s.insetEnd}px;`;
    blocks.push(`.card {
  view-timeline: --card ${s.axis};${inset}
}`);
    if (s.scope) {
      blocks.push(`/* Name für die ganze Scroll-Box sichtbar machen */
.sc {
  timeline-scope: --card;
}`);
    }
  }
  blocks.push(`${sel} {
${decl.join('\n')}
}`);

  return `${keyframes.join('\n')}

@supports (animation-timeline: scroll()) {
${blocks
  .join('\n')
  .split('\n')
  .map((l) => (l ? `  ${l}` : l))
  .join('\n')}
}`;
}

/** Nur Darstellung: Größen, Farben, Layout der Vorschau */
function visualCss(s: State): string {
  const horiz = s.flow === 'horizontal';
  const root = s.kind === 'scroll' && s.scroller === 'root';
  const self = s.kind === 'scroll' && s.scroller === 'self';
  const cardSize = s.big ? (horiz ? 'calc(100cqi + 60px)' : `${BIG}px`) : horiz ? `${ITEM + 20}px` : `${CARD}px`;
  const lines = [
    `body{padding:12px}`,
    root ? `:root{height:${SC_H + 30}px}` : '',
    `.sc{position:relative;container-type:inline-size;box-sizing:border-box;border:2px solid #d9cde0;border-radius:12px;background:#fff;${
      root ? 'overflow:visible' : horiz ? 'overflow:auto' : `height:${SC_H}px;overflow:auto`
    }}`,
    `.sc:focus-visible{outline:3px solid #c21366;outline-offset:2px}`,
    `.track{padding:0 ${GAP}px ${GAP}px;${horiz ? 'width:max-content' : ''}}`,
    `.bar{position:sticky;${horiz ? 'left:0;width:100cqi' : 'top:0'};z-index:1;height:6px;margin:0 -${GAP}px ${GAP}px;background:#c21366;transform-origin:left;transform:scaleX(0)}`,
    self || s.kind === 'view' ? '.bar{visibility:hidden}' : '',
    horiz ? `.row{display:flex;gap:${GAP}px}` : '',
    `.p,.card{box-sizing:border-box;margin:0 0 ${horiz ? 0 : GAP}px;padding:8px 10px;border-radius:8px;font:14px/1.4 system-ui,sans-serif}`,
    `.p{${horiz ? `flex:none;width:${ITEM + 30}px;height:${ITEM + 20}px` : `height:${ITEM}px`};background:#f3eef6;color:#5b4a63}`,
    `.card{${horiz ? `flex:none;width:${cardSize};height:${ITEM + 20}px` : `height:${cardSize}`};background:#fde7c8;border:2px solid #a8380b;color:#1e1226;font-weight:600}`,
    self ? '.sc{background:linear-gradient(#c21366,#c21366) top left/0% 6px no-repeat #fff}' : '',
  ];
  return lines.filter(Boolean).join('\n');
}

const HTML = `<div class="sc" tabindex="0" role="region" aria-label="Scroll-Box">
  <div class="track">
    <div class="bar"></div>
    <div class="row">
      <div class="p">Absatz 1</div>
      <div class="p">Absatz 2</div>
      <div class="p">Absatz 3</div>
      <div class="card">Karte (Subject)</div>
      <div class="p">Absatz 4</div>
      <div class="p">Absatz 5</div>
      <div class="p">Absatz 6</div>
      <div class="p">Absatz 7</div>
    </div>
  </div>
</div>`;

// ------------------------------------------------------------------ Geometrie und Erwartung

interface Geo {
  /** Scroll-Weite in Richtung des Inhalts (die Richtung, die wirklich scrollt) */
  flowMax: number;
  /** Scroll-Weite in der Achse der Timeline (0 = kein Überlauf, Timeline inaktiv) */
  axisMax: number;
  /** Subject: Start in Inhaltskoordinaten, Größe, Scrollport-Größe, jeweils in der Achse der Timeline */
  T: number;
  H: number;
  S: number;
  /** Scroll-Position in der Achse der Timeline (bleibt 0, wenn die Achse quer zum Inhalt liegt) */
  axisPos: number;
  /** Nur benannt ohne timeline-scope: Hat der Browser den Namen trotzdem gefunden? */
  namedVisible: boolean;
}

type Expect =
  | { mode: 'pending' }
  | {
      mode: 'active';
      rs: number;
      re: number;
      tl: (x: number) => number;
      coverS?: number;
      coverE?: number;
      /** Achse quer zur Scroll-Richtung: Die Position in der Achse der Timeline ändert sich nie */
      fixed?: number;
    }
  | { mode: 'inactive'; why: string }
  | { mode: 'finished'; why: string };

/** Bereichsgrenzen einer View-Timeline in Scroll-Positionen (px), nach Scroll-driven Animations, Abschnitt 3.1 */
function viewRange(name: Exclude<RangeName, 'normal'>, g: Geo, a: number, b: number): [number, number] {
  const Sv = g.S - a - b; // Sichtbarkeitsbereich nach Inset
  const Tv = g.T - a;
  const coverS = Tv - Sv;
  const coverE = Tv + g.H;
  const c1 = Math.min(Tv, Tv + g.H - Sv);
  const c2 = Math.max(Tv, Tv + g.H - Sv);
  switch (name) {
    case 'cover':
      return [coverS, coverE];
    case 'contain':
      return [c1, c2];
    case 'entry':
      return [coverS, c1];
    case 'exit':
      return [c2, coverE];
    case 'entry-crossing':
      return [Tv - Sv, Tv + g.H - Sv];
    case 'exit-crossing':
      return [Tv, Tv + g.H];
  }
}

function expectFor(s: State, g: Geo | null, resetSeen: boolean): Expect {
  if (!g) return { mode: 'pending' };
  if (s.order === 'before' && resetSeen) {
    return {
      mode: 'finished',
      why: 'Die Kurzschreibweise animation hat animation-timeline auf auto zurückgesetzt. Die Animation läuft auf der Dokument-Timeline mit Dauer auto = 0s und ist sofort fertig.',
    };
  }
  if (s.kind === 'named' && !s.scope && !g.namedVisible) {
    return {
      mode: 'finished',
      why: 'Der Name --card ist für die Leiste nicht sichtbar. Ohne Timeline ist die Dauer 0, die Animation steht sofort am Ende.',
    };
  }
  const cross = physical(s.axis) !== s.flow;
  if (s.kind === 'scroll' && (cross || g.axisMax <= 0)) {
    return {
      mode: 'inactive',
      why: `Die Achse ${s.axis} zeigt ${physical(s.axis) === 'vertical' ? 'nach unten' : 'nach rechts'}, in dieser Richtung gibt es nichts zu scrollen. Die Timeline ist inaktiv.`,
    };
  }
  if (s.kind === 'scroll') {
    const rs = (s.scrollStart / 100) * g.axisMax;
    const re = (s.scrollEnd / 100) * g.axisMax;
    return { mode: 'active', rs, re, tl: (x) => x / g.axisMax };
  }
  const a = s.inset === 'auto' ? 0 : s.insetStart;
  const b = s.inset === 'auto' ? 0 : s.insetEnd;
  const [coverS, coverE] = viewRange('cover', g, a, b);
  const at = (name: RangeName, p: number, fallback: number) => {
    if (name === 'normal') return fallback;
    const [x0, x1] = viewRange(name, g, a, b);
    return x0 + ((x1 - x0) * p) / 100;
  };
  return {
    mode: 'active',
    rs: at(s.startName, s.startPct, coverS),
    re: at(s.endName, s.endPct, coverE),
    tl: (x) => (x - coverS) / (coverE - coverS),
    coverS,
    coverE,
    // view(): Der cover-Bereich hat auch quer zur Scroll-Richtung eine Länge. Die Timeline bleibt aktiv,
    // nur ihre Position bewegt sich nicht.
    fixed: cross ? g.axisPos : undefined,
  };
}

/** Position, an der die Timeline ausgewertet wird */
const posOf = (e: Extract<Expect, { mode: 'active' }>, x: number) => e.fixed ?? x;

/** Erwarteter Fortschritt der Animation an Position x (fill: both) */
function expectedAt(e: Expect, x: number): number | null {
  if (e.mode === 'inactive' || e.mode === 'pending') return null;
  if (e.mode === 'finished') return 1;
  const p = posOf(e, x);
  // Ende vor dem Start: aktive Dauer 0, Sprung am Start des Bereichs
  if (e.re <= e.rs) return p < e.rs ? 0 : 1;
  return clamp((p - e.rs) / (e.re - e.rs), 0, 1);
}

// ------------------------------------------------------------------ Messen

interface Reading {
  x: number;
  /** Fortschritt aus dem berechneten Wert der animierten Eigenschaft */
  prop: number | null;
  /** effect.getComputedTiming().progress */
  timing: number | null;
  /** timeline.currentTime als Anteil (null = inaktiv) */
  tl: number | null;
  tlText: string;
  ctText: string;
  tlKind: string;
  durText: string;
  timelineCss: string;
  rangeCss: string;
  offsets: string | null;
  playState: string;
}

type UnitLike = { value: number; unit: string };
const isUnit = (v: unknown): v is UnitLike => typeof v === 'object' && v !== null && 'unit' in v && 'value' in v;
const timeText = (v: unknown) =>
  v === null || v === undefined ? 'null' : isUnit(v) ? `${fmt(v.value, 2)} ${v.unit === 'percent' ? '%' : v.unit}` : `${fmt(Number(v), 1)} ms`;

function scrollerEl(doc: Document, s: State): HTMLElement | null {
  if (s.kind === 'scroll' && s.scroller === 'root') return (doc.scrollingElement as HTMLElement | null) ?? doc.documentElement;
  return doc.querySelector<HTMLElement>('.sc');
}

function readGeo(doc: Document, s: State): Geo | null {
  const sc = scrollerEl(doc, s);
  const card = doc.querySelector<HTMLElement>('.card');
  if (!sc || !card) return null;
  const horiz = s.flow === 'horizontal';
  const axisH = physical(s.axis) === 'horizontal';
  const maxV = sc.scrollHeight - sc.clientHeight;
  const maxH = sc.scrollWidth - sc.clientWidth;
  const axisMax = physical(s.axis) === 'vertical' ? maxV : maxH;
  return {
    flowMax: Math.max(0, horiz ? maxH : maxV),
    axisMax: Math.max(0, axisMax),
    // offsetTop/offsetLeft: relativ zur Padding-Kante von .sc (position: relative), ohne transform/translate
    T: axisH ? card.offsetLeft : card.offsetTop,
    H: axisH ? card.offsetWidth : card.offsetHeight,
    S: axisH ? sc.clientWidth : sc.clientHeight,
    axisPos: axisH ? sc.scrollLeft : sc.scrollTop,
    namedVisible: false,
  };
}

function getPos(sc: HTMLElement, s: State) {
  return s.flow === 'horizontal' ? sc.scrollLeft : sc.scrollTop;
}
function setPos(sc: HTMLElement, s: State, x: number) {
  if (s.flow === 'horizontal') sc.scrollLeft = x;
  else sc.scrollTop = x;
}

function findAnim(el: Element, name: string): (Animation & { animationName?: string }) | undefined {
  return el.getAnimations().find((a) => (a as Animation & { animationName?: string }).animationName === name);
}

function readNow(doc: Document, s: State): Reading | null {
  const win = doc.defaultView;
  const sc = scrollerEl(doc, s);
  const target = targetOf(s);
  const el = doc.querySelector<HTMLElement>(target === 'sc' ? '.sc' : target === 'card' ? '.card' : '.bar');
  if (!win || !sc || !el) return null;
  const cs = win.getComputedStyle(el);
  const anim = findAnim(el, animNameOf(s));
  const ct = anim?.effect?.getComputedTiming();
  const timing = typeof ct?.progress === 'number' ? ct.progress : null;
  let prop: number | null = null;
  if (target === 'bar') {
    const m = /matrix\(([^)]+)\)/.exec(cs.transform);
    prop = m ? parseFloat(m[1].split(',')[0]) : cs.transform === 'none' ? 1 : null;
  } else if (target === 'sc') {
    prop = parseFloat(cs.backgroundSize) / 100;
  } else {
    prop = (parseFloat(cs.opacity) - 0.2) / 0.8;
  }
  const tlObj = anim?.timeline ?? null;
  const tlCur = tlObj ? tlObj.currentTime : null;
  const vt = tlObj as (AnimationTimeline & { startOffset?: unknown; endOffset?: unknown }) | null;
  return {
    x: getPos(sc, s),
    prop,
    timing,
    tl: isUnit(tlCur) && tlCur.unit === 'percent' ? tlCur.value / 100 : null,
    tlText: timeText(tlCur),
    ctText: timeText(anim?.currentTime ?? null),
    tlKind: anim ? (tlObj ? tlObj.constructor.name : 'null') : 'keine Animation',
    durText: ct ? timeText(ct.duration) : '–',
    timelineCss: cs.animationTimeline,
    rangeCss: `${cs.getPropertyValue('animation-range-start')} / ${cs.getPropertyValue('animation-range-end')}`,
    offsets: vt && vt.startOffset !== undefined ? `${timeText(vt.startOffset)} bis ${timeText(vt.endOffset)}` : null,
    playState: anim?.playState ?? '–',
  };
}

/** Zwei Frames abwarten: Scroll-Timelines werden nur beim Zeichnen eines Frames neu berechnet. false = kein Frame (Tab im Hintergrund) */
function frames(): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const t = window.setTimeout(() => {
      if (!done) {
        done = true;
        resolve(false);
      }
    }, 700);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (!done) {
          done = true;
          window.clearTimeout(t);
          resolve(true);
        }
      }),
    );
  });
}

// ------------------------------------------------------------------ Komponente

/** Playground „Timeline-Labor“: Scroll- und View-Timelines in einer Vorschau, gemessen an festen Scroll-Positionen. */
export default function ScrollTimelinePlayground() {
  const [s, setS] = useState<State>(START);
  const [reduce, setReduce] = useState(false);
  const [motion, setMotion] = useState(true);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [run, setRun] = useState<{ key: string; geo: Geo; points: Reading[]; resetSeen: boolean } | null>(null);
  const [live, setLive] = useState<Reading | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [status, setStatus] = useState('');

  const docRef = useRef<Document | null>(null);
  const sRef = useRef(s);
  sRef.current = s;
  // Eine Messung gilt für genau das CSS, das beim Messen im iframe stand
  const key = `${visualCss(s)}
${buildCss(s, motion)}`;
  const keyRef = useRef(key);
  keyRef.current = key;
  const runId = useRef(0);
  const debounce = useRef(0);
  const liveTimer = useRef(0);
  const listened = useRef(new WeakSet<Document>());

  // Systemeinstellung „Bewegung reduzieren“: dann startet die Vorschau ohne translate
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    setMotion(!mq.matches);
    const onChange = () => {
      setReduce(mq.matches);
      if (mq.matches) setMotion(false);
    };
    mq.addEventListener('change', onChange);
    setSupported(CSS.supports('animation-timeline: scroll()'));
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(
    () => () => {
      runId.current++;
      window.clearTimeout(debounce.current);
      window.clearTimeout(liveTimer.current);
    },
    [],
  );

  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const css = buildCss(s, motion);

  // ---------------------------------------------------------------- Live-Wert nach dem nächsten Frame lesen
  const readLive = useCallback(() => {
    window.clearTimeout(liveTimer.current);
    void frames().then((ok) => {
      const doc = docRef.current;
      if (!doc) return;
      const r = readNow(doc, sRef.current);
      setLive(r ? { ...r, tlText: ok ? r.tlText : `${r.tlText} (evtl. veraltet)` } : null);
    });
  }, []);

  // ---------------------------------------------------------------- Messreihe an festen Positionen
  const measure = useCallback(async () => {
    const doc = docRef.current;
    const st = sRef.current;
    const runKey = keyRef.current;
    if (!doc) return;
    // LivePreview setzt neues CSS erst nach dem Commit. Steht noch das alte drin, folgt gleich ein neuer onRender.
    const cssEl = doc.getElementById('pg-css');
    if (!cssEl || cssEl.textContent !== runKey) return;
    const id = ++runId.current;
    const sc = scrollerEl(doc, st);
    const win = doc.defaultView;
    if (!sc || !win) return;
    const g = readGeo(doc, st);
    if (!g) return;
    // Kurzschreibweise nach animation-timeline: Wurde der Wert zurückgesetzt?
    const target = targetOf(st);
    const el = doc.querySelector<HTMLElement>(target === 'sc' ? '.sc' : target === 'card' ? '.card' : '.bar');
    const tlCss = el ? win.getComputedStyle(el).animationTimeline : '';
    const resetSeen = st.order === 'before' && tlCss === 'auto';
    setMeasuring(true);
    setStatus(`Messreihe läuft: ${N_POINTS} Scroll-Positionen …`);
    const original = getPos(sc, st);
    const out: Reading[] = [];
    let stale = false;
    for (let k = 0; k < N_POINTS; k++) {
      const x = Math.round((g.flowMax * k) / (N_POINTS - 1));
      setPos(sc, st, x);
      const ok = await frames();
      if (id !== runId.current) return;
      if (!ok) {
        stale = true;
        break;
      }
      const r = readNow(doc, st);
      if (r) out.push(r);
    }
    // Benannte Timeline ohne timeline-scope: hat der Browser den Namen trotzdem gefunden?
    if (st.kind === 'named' && el) {
      const anim = findAnim(el, 'grow');
      g.namedVisible = !!anim?.timeline && anim.timeline.constructor.name === 'ViewTimeline';
    }
    setPos(sc, st, original);
    await frames();
    if (id !== runId.current || cssEl.textContent !== runKey) return;
    setMeasuring(false);
    if (stale) {
      setRun({ key: runKey, geo: g, points: [], resetSeen });
      setStatus(
        'Keine Frames: Der Tab läuft wohl im Hintergrund. Scroll-Timelines werden nur beim Zeichnen eines Frames neu berechnet. Hol den Tab nach vorn und drück „Neu messen“.',
      );
    } else {
      setRun({ key: runKey, geo: g, points: out, resetSeen });
      setStatus(`Messreihe fertig: ${out.length} Positionen von 0 bis ${fmt(g.flowMax)} px.`);
    }
    readLive();
  }, [readLive]);

  const scheduleMeasure = useCallback(() => {
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => void measure(), 350);
  }, [measure]);

  // Bei jeder Änderung der Einstellungen neu messen (LivePreview ruft onRender auf)
  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!listened.current.has(doc)) {
        listened.current.add(doc);
        // scroll steigt nicht auf, die Capture-Phase am Dokument sieht aber alle Scroll-Boxen
        doc.addEventListener('scroll', () => readLive(), { capture: true, passive: true });
      }
      scheduleMeasure();
    },
    [readLive, scheduleMeasure],
  );

  /** Schritt-Knöpfe: springen ohne Animation (kein smooth scrolling) */
  const step = (to: 'start' | 'end' | number) => {
    const doc = docRef.current;
    if (!doc || measuring) return;
    const sc = scrollerEl(doc, s);
    const g = readGeo(doc, s);
    if (!sc || !g) return;
    const cur = getPos(sc, s);
    const x = to === 'start' ? 0 : to === 'end' ? g.flowMax : clamp(cur + (g.flowMax * to) / 100, 0, g.flowMax);
    setPos(sc, s, Math.round(x));
    readLive();
  };

  // ---------------------------------------------------------------- Auswertung
  // Nur Messungen zur aktuellen Einstellung auswerten
  const valid = run !== null && run.key === key;
  const geo = valid ? run.geo : null;
  const points = valid ? run.points : [];
  const exp = expectFor(s, geo, valid && run.resetSeen);
  let maxDev = 0;
  const mismatches: Reading[] = [];
  let timingVsProp = 0;
  points.forEach((p) => {
    const e = expectedAt(exp, p.x);
    if (e === null) {
      if (p.timing !== null) mismatches.push(p);
      return;
    }
    if (p.timing === null || p.prop === null) {
      mismatches.push(p);
      return;
    }
    const d = Math.abs(p.prop - e);
    maxDev = Math.max(maxDev, d);
    if (d > 0.015) mismatches.push(p);
    timingVsProp = Math.max(timingVsProp, Math.abs(p.prop - p.timing));
  });
  const liveExp = live ? expectedAt(exp, live.x) : null;
  const liveTlExp = live && exp.mode === 'active' ? exp.tl(posOf(exp, live.x)) : null;

  const computed: ComputedValue[] = [];
  if (live) {
    computed.push(
      {
        label: 'animation-timeline',
        value: live.timelineCss,
        hint: 'getComputedStyle() am animierten Element',
      },
      {
        label: 'Timeline-Objekt',
        value: live.tlKind,
        hint: 'animation.timeline.constructor.name (null = keine Timeline)',
      },
      {
        label: 'Scroll-Position',
        value: `${fmt(live.x)} px von ${fmt(geo?.flowMax ?? 0)} px`,
        hint: s.flow === 'horizontal' ? 'scrollLeft' : 'scrollTop',
      },
      {
        label: 'timeline.currentTime',
        value: live.tlText,
        hint: `CSSUnitValue in Prozent. Selbst berechnet: ${liveTlExp === null ? 'inaktiv' : pct(liveTlExp, 2)}`,
      },
      {
        label: 'animation.currentTime',
        value: live.ctText,
        hint: 'Zeit der Animation, ebenfalls in Prozent statt Millisekunden',
      },
      {
        label: 'getComputedTiming().progress',
        value: live.timing === null ? 'null' : pct(live.timing, 2),
        hint: `Erwartet: ${liveExp === null ? 'null (kein Effekt)' : pct(liveExp, 2)}. Zustand: ${live.playState}`,
      },
      {
        label: 'getComputedTiming().duration',
        value: live.durText,
        hint: `animation-duration im CSS: ${s.duration}`,
      },
    );
    if (live.offsets && exp.mode === 'active' && exp.coverS !== undefined && exp.coverE !== undefined) {
      computed.push({
        label: 'ViewTimeline start/endOffset',
        value: live.offsets,
        hint: `Selbst berechnet (cover): ${fmt(exp.coverS)} px bis ${fmt(exp.coverE)} px`,
      });
    }
  }
  if (points.length > 0) {
    computed.push({
      label: 'Messreihe',
      value: mismatches.length === 0 ? `${points.length} Punkte, alle passen` : `${mismatches.length} von ${points.length} weichen ab`,
      hint: `Größte Abweichung von der eigenen Rechnung: ${pct(maxDev, 2)}`,
    });
  }

  const presetOptions = s.kind === 'scroll' ? SCROLL_PRESETS : VIEW_PRESETS;
  const cssShown = css;

  return (
    <Playground
      title="Timeline-Labor"
      task={
        <p>
          Scroll in der Vorschau oder nimm die Schritt-Knöpfe. Die Leiste bzw. die Karte folgt der Scroll-Position. Die
          Grafik zeigt, wo die Animation laut deiner Einstellung anfangen und enden müsste, und die Werte, die der
          Browser an {N_POINTS} festen Positionen wirklich liefert. Probier <code>view()</code> mit <code>entry</code>,{' '}
          <code>exit</code> und <code>contain</code>, dann eine große Karte, dann die Fallen unten in den Reglern.
        </p>
      }
      onReset={() => {
        setS(START);
        setMotion(!reduce);
      }}
      controls={
        <>
          <Segmented
            label="Timeline"
            value={s.kind}
            options={[
              { value: 'scroll', label: 'scroll()' },
              { value: 'view', label: 'view()' },
              { value: 'named', label: 'benannt' },
            ]}
            onChange={(v) =>
              setS((p) => ({
                ...p,
                kind: v,
                preset: 'normal',
                startName: 'normal',
                startPct: 0,
                endName: 'normal',
                endPct: 100,
                scrollStart: 0,
                scrollEnd: 100,
              }))
            }
          />
          <Select
            label="Achse"
            value={s.axis}
            options={[
              { value: 'block', label: 'block (Standard)' },
              { value: 'inline', label: 'inline' },
              { value: 'y', label: 'y' },
              { value: 'x', label: 'x' },
            ]}
            onChange={set('axis')}
          />
          <Segmented
            label="Inhalt scrollt"
            value={s.flow}
            options={[
              { value: 'vertical', label: 'vertikal' },
              { value: 'horizontal', label: 'horizontal' },
            ]}
            onChange={set('flow')}
          />
          {s.kind === 'scroll' && (
            <Select
              label="Scroller in scroll()"
              value={s.scroller}
              options={[
                { value: 'nearest', label: 'nearest (Standard)' },
                { value: 'root', label: 'root (Dokument)' },
                { value: 'self', label: 'self (das Element selbst)' },
              ]}
              onChange={set('scroller')}
            />
          )}
          <Select
            label="animation-range (Vorlage)"
            value={s.preset}
            options={presetOptions.map(({ value, label }) => ({ value, label }))}
            onChange={(v) => {
              if (s.kind === 'scroll') {
                const p = SCROLL_PRESETS.find((x) => x.value === v);
                setS((st) => ({ ...st, preset: v, ...(p?.r ? { scrollStart: p.r[0], scrollEnd: p.r[1] } : {}) }));
              } else {
                const p = VIEW_PRESETS.find((x) => x.value === v);
                setS((st) => ({
                  ...st,
                  preset: v,
                  ...(p?.r ? { startName: p.r[0], startPct: p.r[1], endName: p.r[2], endPct: p.r[3] } : {}),
                }));
              }
            }}
          />
          {s.kind === 'scroll' ? (
            <>
              <Slider
                label="Start"
                value={s.scrollStart}
                min={0}
                max={100}
                step={5}
                unit=" %"
                onChange={(v) => setS((p) => ({ ...p, preset: 'custom', scrollStart: v }))}
              />
              <Slider
                label="Ende"
                value={s.scrollEnd}
                min={0}
                max={100}
                step={5}
                unit=" %"
                onChange={(v) => setS((p) => ({ ...p, preset: 'custom', scrollEnd: v }))}
              />
            </>
          ) : (
            <>
              <Select
                label="animation-range-start"
                value={s.startName}
                options={RANGE_NAMES}
                onChange={(v) => setS((p) => ({ ...p, preset: 'custom', startName: v }))}
              />
              {s.startName !== 'normal' && (
                <Slider
                  label={`Offset in ${s.startName}`}
                  value={s.startPct}
                  min={0}
                  max={100}
                  step={5}
                  unit=" %"
                  onChange={(v) => setS((p) => ({ ...p, preset: 'custom', startPct: v }))}
                />
              )}
              <Select
                label="animation-range-end"
                value={s.endName}
                options={RANGE_NAMES}
                onChange={(v) => setS((p) => ({ ...p, preset: 'custom', endName: v }))}
              />
              {s.endName !== 'normal' && (
                <Slider
                  label={`Offset in ${s.endName}`}
                  value={s.endPct}
                  min={0}
                  max={100}
                  step={5}
                  unit=" %"
                  onChange={(v) => setS((p) => ({ ...p, preset: 'custom', endPct: v }))}
                />
              )}
              <Segmented
                label="Inset"
                value={s.inset}
                options={[
                  { value: 'auto', label: 'auto' },
                  { value: 'px', label: 'eigene px' },
                ]}
                onChange={set('inset')}
              />
              {s.inset === 'px' && (
                <>
                  <Slider label="Inset Start" value={s.insetStart} min={0} max={100} step={10} unit="px" onChange={set('insetStart')} />
                  <Slider label="Inset Ende" value={s.insetEnd} min={0} max={100} step={10} unit="px" onChange={set('insetEnd')} />
                </>
              )}
              <Toggle
                label="Große Karte"
                hint="größer als der Scrollport"
                checked={s.big}
                onChange={set('big')}
              />
            </>
          )}
          {s.kind === 'named' && (
            <Toggle
              label="timeline-scope: --card"
              hint="an .sc, dem gemeinsamen Vorfahren"
              checked={s.scope}
              onChange={set('scope')}
            />
          )}
          <Segmented
            label="Reihenfolge"
            value={s.order}
            options={[
              { value: 'after', label: 'timeline nach animation' },
              { value: 'before', label: 'davor' },
            ]}
            onChange={set('order')}
          />
          <Segmented
            label="animation-duration"
            value={s.duration}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '1s', label: '1s' },
              { value: '0s', label: '0s' },
            ]}
            onChange={set('duration')}
          />
          {s.kind === 'view' && (
            <Toggle
              label="Bewegung (translate)"
              hint={reduce ? 'Dein System wünscht weniger Bewegung. Aus ist Standard.' : 'Aus: nur Deckkraft'}
              checked={motion}
              onChange={setMotion}
            />
          )}
        </>
      }
      preview={
        <>
          {supported === false && (
            <p className="sda-warn" role="note">
              Dein Browser kennt <code>animation-timeline</code> nicht. Die <code>@supports</code>-Regel greift nicht, die
              Vorschau bleibt statisch. Die Messwerte zeigen dann „keine Animation“.
            </p>
          )}
          <div className="sda-steps" role="group" aria-label="Scroll-Position der Vorschau">
            <button type="button" className="btn btn-ghost sda-btn" onClick={() => step('start')} disabled={measuring}>
              Anfang
            </button>
            <button type="button" className="btn btn-ghost sda-btn" onClick={() => step(-10)} disabled={measuring}>
              −10 %
            </button>
            <button type="button" className="btn btn-ghost sda-btn" onClick={() => step(10)} disabled={measuring}>
              +10 %
            </button>
            <button type="button" className="btn btn-ghost sda-btn" onClick={() => step('end')} disabled={measuring}>
              Ende
            </button>
            <button type="button" className="btn btn-primary sda-btn" onClick={() => void measure()} disabled={measuring}>
              Neu messen
            </button>
          </div>
          <div className="sda-stage">
            <LivePreview
              // Neues Dokument je Timeline-Art und timeline-scope: Gemessen in Chrome 153 blieb eine Animation, die
              // einmal ohne Timeline war (benannt ohne timeline-scope), danach bei progress 0 stehen, obwohl die
              // ViewTimeline wieder lief. Mit frischem Dokument misst jede Einstellung unabhängig von der vorherigen.
              key={`${s.kind}-${s.kind === 'named' ? String(s.scope) : ''}`}
              title="Vorschau: Scroll-Box mit Scroll-driven Animation"
              html={HTML}
              css={key}
              minHeight={s.kind === 'scroll' && s.scroller === 'root' ? SC_H + 30 : 120}
              onRender={onRender}
            />
            {measuring && (
              <div className="sda-cover" aria-hidden="true">
                Messe {N_POINTS} Positionen …
              </div>
            )}
          </div>
          <p className="sda-status" role="status">
            {status}
          </p>
        </>
      }
      aside={<ProgressPlot exp={exp} geo={geo} points={points} live={live} s={s} />}
      computed={computed}
      result={<Explain s={s} exp={exp} geo={geo} mismatches={mismatches} points={points} timingVsProp={timingVsProp} />}
      code={[
        { lang: 'css', code: cssShown, label: 'Aktuelles CSS' },
        { lang: 'html', code: HTML, label: 'HTML der Vorschau' },
      ]}
      note={
        <>
          Die Vorschau ist ein iframe ohne Skripte. Die Lern-Seite setzt dort nur <code>scrollTop</code> bzw.{' '}
          <code>scrollLeft</code>, wartet zwei Frames und liest dann <code>getAnimations()</code>,{' '}
          <code>timeline.currentTime</code>, <code>getComputedTiming()</code> und den berechneten Wert (
          <code>transform</code>, <code>opacity</code> oder <code>background-size</code>). Die Linie in der Grafik
          rechnet die Demo selbst aus <code>offsetTop</code>/<code>offsetLeft</code>, <code>offsetHeight</code> und{' '}
          <code>clientHeight</code> nach den Bereichsdefinitionen der Spezifikation. Während der Messreihe deckt eine Fläche
          die Vorschau ab, damit nichts springt. Layout-Regeln wie Rahmen und Farben stehen nicht im angezeigten CSS.
        </>
      }
    />
  );
}

// ------------------------------------------------------------------ Grafik: Fortschritt über Scroll-Position

const W = 560;
const H = 280;
const M = { l: 52, r: 14, t: 16, b: 44 };

function ProgressPlot({ exp, geo, points, live, s }: { exp: Expect; geo: Geo | null; points: Reading[]; live: Reading | null; s: State }) {
  const xMax = Math.max(1, geo?.flowMax ?? 1);
  // Timeline-Fortschritt kann unter 0 und über 1 liegen. Sichtbar zwischen −50 % und 150 %.
  const tlLine: [number, number][] = [];
  const animLine: [number, number][] = [];
  const n = 200;
  for (let k = 0; k <= n; k++) {
    const x = (xMax * k) / n;
    const e = expectedAt(exp, x);
    if (e !== null) animLine.push([x, e]);
    if (exp.mode === 'active') tlLine.push([x, exp.tl(posOf(exp, x))]);
  }
  const ys = [0, 1, ...tlLine.map((p) => p[1]), ...points.map((p) => p.tl ?? 0)];
  const yMin = clamp(Math.min(...ys), -0.5, 0) - 0.06;
  const yMax = clamp(Math.max(...ys), 1, 1.5) + 0.06;
  const sx = (x: number) => M.l + (x / xMax) * (W - M.l - M.r);
  const sy = (y: number) => M.t + ((yMax - clamp(y, yMin, yMax)) / (yMax - yMin)) * (H - M.t - M.b);
  const poly = (pts: [number, number][]) => pts.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ');
  const ticks: number[] = [];
  const stepPx = xMax > 1200 ? 400 : xMax > 600 ? 200 : 100;
  for (let t = 0; t <= xMax; t += stepPx) ticks.push(t);
  const band = exp.mode === 'active' && exp.fixed === undefined ? [clamp(Math.min(exp.rs, exp.re), 0, xMax), clamp(Math.max(exp.rs, exp.re), 0, xMax)] : null;

  const label =
    exp.mode === 'pending'
      ? 'Noch keine Messung für diese Einstellung.'
      : exp.mode === 'inactive'
      ? `Keine Kurve: ${exp.why} ${points.length} Messpunkte.`
      : `Fortschritt der Animation über der Scroll-Position von 0 bis ${fmt(xMax)} px, berechnet als Linie, ${points.length} gemessene Punkte.${
          exp.mode === 'active' ? ` Die Animation läuft laut Rechnung von ${fmt(exp.rs)} px bis ${fmt(exp.re)} px.` : ' Laut Rechnung steht sie überall bei 100 %.'
        }`;

  return (
    <figure className="pg-diagram sda-plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {band && band[1] > band[0] && (
          <rect x={sx(band[0])} y={M.t} width={sx(band[1]) - sx(band[0])} height={H - M.t - M.b} fill="#fbe9f1" />
        )}
        <g stroke="#e6dcea" strokeWidth="1">
          {ticks.map((t) => (
            <line key={t} x1={sx(t)} x2={sx(t)} y1={M.t} y2={H - M.b} />
          ))}
        </g>
        <g stroke="#b9a5c4" strokeWidth="1" strokeDasharray="4 3">
          <line x1={M.l} x2={W - M.r} y1={sy(0)} y2={sy(0)} />
          <line x1={M.l} x2={W - M.r} y1={sy(1)} y2={sy(1)} />
        </g>
        <g fontSize="13" fill="#5b4a63" fontFamily="ui-monospace, monospace">
          <text x={M.l - 6} y={sy(0) + 4} textAnchor="end">
            0 %
          </text>
          <text x={M.l - 6} y={sy(1) + 4} textAnchor="end">
            100 %
          </text>
          {ticks.map((t) => (
            <text key={t} x={sx(t)} y={H - M.b + 18} textAnchor="middle">
              {fmt(t)}
            </text>
          ))}
          <text x={W - M.r} y={H - 4} textAnchor="end" fontFamily="system-ui, sans-serif">
            Scroll-Position in px ({s.flow === 'horizontal' ? 'scrollLeft' : 'scrollTop'})
          </text>
        </g>
        <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} stroke="#5b4a63" />
        {(exp.mode === 'inactive' || exp.mode === 'pending') && (
          <text x={(M.l + W - M.r) / 2} y={(M.t + H - M.b) / 2} textAnchor="middle" fontSize="14" fill="#5b4a63" fontFamily="system-ui, sans-serif">
            {exp.mode === 'pending' ? 'Messung folgt …' : 'Timeline inaktiv: kein Fortschritt'}
          </text>
        )}
        {tlLine.length > 1 && <polyline points={poly(tlLine)} fill="none" stroke="#1d5fb8" strokeWidth="1.5" strokeDasharray="5 4" />}
        {animLine.length > 1 && <polyline points={poly(animLine)} fill="none" stroke="#1e1226" strokeWidth="2" />}
        {points.map((p, i) =>
          p.tl !== null ? <rect key={`t${i}`} x={sx(p.x) - 2.5} y={sy(p.tl) - 2.5} width="5" height="5" fill="#1d5fb8" /> : null,
        )}
        {points.map((p, i) => {
          const e = expectedAt(exp, p.x);
          const bad = e === null ? p.timing !== null : p.prop === null || p.timing === null || Math.abs(p.prop - e) > 0.015;
          if (p.timing === null || p.prop === null) {
            return <circle key={`p${i}`} cx={sx(p.x)} cy={M.t + 6} r="3" fill="none" stroke={bad ? '#b3261e' : '#5b4a63'} />;
          }
          return <circle key={`p${i}`} cx={sx(p.x)} cy={sy(p.prop)} r={bad ? 4.5 : 3.2} fill={bad ? '#b3261e' : '#c21366'} />;
        })}
        {live && (
          <line x1={sx(live.x)} x2={sx(live.x)} y1={M.t} y2={H - M.b} stroke="#0e7a5f" strokeWidth="2" />
        )}
      </svg>
      <figcaption>
        <span className="sda-key sda-key-line" aria-hidden="true" /> Animation, selbst berechnet{' '}
        <span className="sda-key sda-key-dot" aria-hidden="true" /> gemessen (berechneter Wert){' '}
        <span className="sda-key sda-key-dash" aria-hidden="true" /> Timeline, selbst berechnet{' '}
        <span className="sda-key sda-key-sq" aria-hidden="true" /> <code>timeline.currentTime</code> gemessen{' '}
        <span className="sda-key sda-key-live" aria-hidden="true" /> aktuelle Position. Rosa Fläche: <code>animation-range</code>.
        Rote Punkte weichen ab, offene Kreise oben: kein Effekt (<code>progress</code> ist null).
      </figcaption>
    </figure>
  );
}

// ------------------------------------------------------------------ Erklärung

function Explain({
  s,
  exp,
  geo,
  mismatches,
  points,
  timingVsProp,
}: {
  s: State;
  exp: Expect;
  geo: Geo | null;
  mismatches: Reading[];
  points: Reading[];
  timingVsProp: number;
}) {
  const parts: ReactNode[] = [];
  if (s.kind === 'scroll') {
    parts.push(
      <p key="k">
        <code>scroll({s.scroller} {s.axis})</code>:{' '}
        {s.scroller === 'nearest'
          ? 'Die Timeline gehört zur nächsten Scroll-Box über der Leiste, hier .sc.'
          : s.scroller === 'root'
            ? 'Die Timeline gehört zum Viewport des Dokuments. .sc scrollt hier nicht, das ganze Vorschau-Dokument scrollt.'
            : 'Das Element ist selbst die Scroll-Box. Animiert wird hier die Hintergrund-Leiste von .sc.'}{' '}
        Fortschritt = Scroll-Position ÷ maximale Scroll-Position
        {geo ? ` (hier ${fmt(geo.axisMax)} px)` : ''}.
      </p>,
    );
  } else {
    parts.push(
      <p key="k">
        {s.kind === 'view' ? (
          <>
            <code>{timelineValue(s)}</code>: Die Karte ist das Subject. Die Timeline misst, wie sie durch den Scrollport der
            nächsten Scroll-Box läuft.
          </>
        ) : (
          <>
            <code>view-timeline: --card</code> an der Karte, <code>animation-timeline: --card</code> an der Leiste. Die
            Leiste ist kein Nachfahre der Karte.
          </>
        )}{' '}
        {geo &&
          `Gemessen: Karte bei ${fmt(geo.T)} px, ${fmt(geo.H)} px groß, Scrollport ${fmt(geo.S)} px${
            geo.H > geo.S ? '. Die Karte ist größer als der Scrollport: contain heißt jetzt „füllt ihn ganz aus“.' : '.'
          }`}
      </p>,
    );
  }
  if (exp.mode === 'pending') {
    parts.push(<p key="r">Die Messung für diese Einstellung läuft gleich los.</p>);
  } else if (exp.mode === 'active' && exp.fixed !== undefined) {
    parts.push(
      <p key="r">
        <strong>Achse quer zur Scroll-Richtung:</strong> Die View-Timeline ist trotzdem aktiv. Ihr <code>cover</code>-Bereich
        hat in der Achse {s.axis} eine Länge, aber die Scroll-Position in dieser Achse bleibt {fmt(exp.fixed)} px. Der
        Fortschritt steht deshalb fest bei {pct(expectedAt(exp, 0))}, egal wie weit du scrollst. Bei <code>scroll()</code>{' '}
        wäre die Timeline hier inaktiv.
      </p>,
    );
  } else if (exp.mode === 'active') {
    parts.push(
      <p key="r">
        Laut Rechnung läuft die Animation zwischen <strong>{fmt(exp.rs)} px</strong> und <strong>{fmt(exp.re)} px</strong>{' '}
        Scroll-Position. Davor und danach hält <code>fill: both</code> den Start- bzw. Endwert.
        {geo && (exp.rs < 0 || exp.re > geo.flowMax)
          ? ' Ein Teil des Bereichs liegt außerhalb dessen, was sich scrollen lässt: Dort kommt die Animation nie an.'
          : ''}
      </p>,
    );
  } else {
    parts.push(
      <p key="r">
        <strong>{exp.mode === 'inactive' ? 'Inaktiv:' : 'Sofort fertig:'}</strong> {exp.why}
      </p>,
    );
  }
  if (s.duration !== 'auto') {
    parts.push(
      <p key="d">
        <code>animation-duration: {s.duration}</code>: Laut CSS Animations 2 wird eine Zeitangabe bei Scroll-Timelines wie{' '}
        <code>auto</code> behandelt.{' '}
        {s.duration === '0s'
          ? 'Gemessen in Chrome: 0s ergibt aber eine Dauer von 0 %. Die Animation springt am Anfang ihres Bereichs sofort auf den Endwert. Schreib bei Scroll-Timelines keine Dauer.'
          : 'Gemessen in Chrome: 1s wird auf die ganze Timeline umgerechnet (100 %), wirkt also wie auto.'}
      </p>,
    );
  }
  if (s.kind === 'named' && !s.scope && geo) {
    parts.push(
      <p key="n">
        Ohne <code>timeline-scope</code>:{' '}
        {geo.namedVisible
          ? 'Dein Browser hat den Namen trotzdem gefunden. Der aktuelle Entwurf der Spezifikation macht Namen global, ältere Fassungen und Implementierungen nur für Nachfahren.'
          : 'Dein Browser findet den Namen für die Leiste nicht. Sie ist kein Nachfahre der Karte. timeline-scope am gemeinsamen Vorfahren behebt das.'}
      </p>,
    );
  }
  if (points.length > 0) {
    parts.push(
      mismatches.length === 0 ? (
        <p key="m">
          Alle {points.length} Messpunkte passen zur eigenen Rechnung (Toleranz 1,5 Prozentpunkte).
          {timingVsProp > 0.01 ? ' Achtung: progress und berechneter Wert unterscheiden sich.' : ''}
        </p>
      ) : (
        <p key="m" className="sda-bad">
          <strong>Abweichung:</strong> {mismatches.length} von {points.length} Punkten passen nicht zur Rechnung, z.B. bei{' '}
          {mismatches
            .slice(0, 3)
            .map((p) => `${fmt(p.x)} px (gemessen ${p.timing === null ? 'kein Effekt' : pct(p.prop)}, erwartet ${pct(expectedAt(exp, p.x))})`)
            .join(', ')}
          .{' '}
          {s.duration === '0s'
            ? 'Das ist die Abweichung von Chrome bei 0s (siehe oben).'
            : 'Prüf die Einstellungen oder melde den Fall: Entweder rechnet die Demo falsch oder der Browser weicht ab.'}
        </p>
      ),
    );
  }
  parts.push(
    <p key="a11y" className="sda-small">
      Bewegung beim Scrollen kann Menschen mit vestibulären Störungen Probleme machen. Mehr in{' '}
      <Link href="/accessibility/bewegung/">Bewegung und Animation</Link>.
    </p>,
  );
  return <>{parts}</>;
}
