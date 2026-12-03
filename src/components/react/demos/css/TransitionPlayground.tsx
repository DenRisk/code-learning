'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/transition.css';

// ------------------------------------------------------------------ Typen und Startwerte

type Prop = 'transform' | 'opacity' | 'background-color' | 'width' | 'all';
type EaseKind = 'ease' | 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'steps' | 'cubic-bezier' | 'linear-fn';
type Jump = 'jump-start' | 'jump-end' | 'jump-none' | 'jump-both';
type Bez = [number, number, number, number];

interface EaseSpec {
  kind: EaseKind;
  steps: number;
  jump: Jump;
  bez: Bez;
  lin: string;
}
interface State extends EaseSpec {
  prop: Prop;
  duration: number;
  delay: number;
}

const START: State = {
  prop: 'transform',
  duration: 1000,
  delay: 0,
  kind: 'ease',
  steps: 4,
  jump: 'jump-end',
  bez: [0.34, 1.56, 0.64, 1],
  lin: '0, 0.5 25% 75%, 1',
};

/** Laut CSS Easing: die Schlüsselwörter als cubic-bezier() */
const KEYWORD_BEZ: Record<'ease' | 'ease-in' | 'ease-out' | 'ease-in-out', Bez> = {
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

const BEZ_PRESETS: { value: string; label: string; bez?: Bez }[] = [
  { value: 'ease', label: 'wie ease', bez: KEYWORD_BEZ.ease },
  { value: 'ease-in', label: 'wie ease-in', bez: KEYWORD_BEZ['ease-in'] },
  { value: 'ease-out', label: 'wie ease-out', bez: KEYWORD_BEZ['ease-out'] },
  { value: 'ease-in-out', label: 'wie ease-in-out', bez: KEYWORD_BEZ['ease-in-out'] },
  { value: 'over', label: 'Überschwingen (y2 > 1)', bez: [0.34, 1.56, 0.64, 1] },
  { value: 'back', label: 'Ausholen (y1 < 0)', bez: [0.36, -0.6, 0.6, 1] },
  { value: 'custom', label: 'Eigene Werte' },
];

const LIN_PRESETS: { value: string; label: string; lin?: string }[] = [
  { value: 'plateau', label: 'Plateau: 0, 0.5 25% 75%, 1', lin: '0, 0.5 25% 75%, 1' },
  { value: 'late', label: 'Spät: 0, 0.25 75%, 1', lin: '0, 0.25 75%, 1' },
  { value: 'spring', label: 'Federn (grobe Näherung)', lin: '0, 0.5 20%, 1.1 45%, 0.95 70%, 1' },
  { value: 'plain', label: 'linear(0, 1) = linear', lin: '0, 1' },
  { value: 'custom', label: 'Eigene Punkte' },
];

// Box: Startwerte und Endwerte (Klasse .is-on am <html> der Vorschau)
const BOX_W = 64;
const END_W = 112;
const OPACITY_END = 0.3;
const RGB_START = [214, 24, 111] as const;
const RGB_END = [30, 111, 214] as const;

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const pct = (n: number) => `${fmt(n * 100, 1)} %`;
const num = (n: number) => String(Math.round(n * 100) / 100);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ------------------------------------------------------------------ Easing-Funktionen nach CSS Easing

/** cubic-bezier(x1, y1, x2, y2): x(t) nach t auflösen (Newton, dann Bisektion), dann y(t) */
function cubicBezier([x1, y1, x2, y2]: Bez) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sy = (t: number) => ((ay * t + by) * t + cy) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x;
      if (Math.abs(e) < 1e-7) return sy(t);
      const d = dx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 60; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-7) break;
      if (v < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
    return sy(t);
  };
}

/** Anzahl der Sprünge laut CSS Easing */
const jumpsOf = (n: number, j: Jump) => (j === 'jump-none' ? n - 1 : j === 'jump-both' ? n + 1 : n);

/** steps(n, jump): aktueller Schritt = floor(x · n), bei jump-start/jump-both + 1, begrenzt auf 0 … Sprünge */
function stepsFn(n: number, j: Jump) {
  const jumps = jumpsOf(n, j);
  return (x: number) => {
    if (x < 0) return 0;
    if (x >= 1) return 1;
    let step = Math.floor(x * n);
    if (j === 'jump-start' || j === 'jump-both') step += 1;
    return clamp(step, 0, jumps) / jumps;
  };
}

interface LinPoint {
  out: number;
  in: number;
}

/** linear(): Punkte lesen und wie in CSS Easing 2 vervollständigen. null = ungültig */
function parseLinear(text: string): LinPoint[] | null {
  const items = text.split(',').map((s) => s.trim());
  if (items.length < 2 || items.some((s) => s === '')) return null;
  const raw: { out: number; in: number | null }[] = [];
  for (const item of items) {
    const toks = item.split(/\s+/);
    const nums = toks.filter((t) => /^-?(\d+\.?\d*|\.\d+)$/.test(t));
    const pcts = toks.filter((t) => /^-?(\d+\.?\d*|\.\d+)%$/.test(t));
    if (nums.length !== 1 || pcts.length > 2 || nums.length + pcts.length !== toks.length) return null;
    const out = parseFloat(nums[0]);
    if (pcts.length === 0) raw.push({ out, in: null });
    pcts.forEach((p) => raw.push({ out, in: parseFloat(p) / 100 }));
  }
  // 1. erster Punkt ohne Eingabe → 0, 2. letzter → 1
  if (raw[0].in === null) raw[0].in = 0;
  if (raw[raw.length - 1].in === null) raw[raw.length - 1].in = 1;
  // 3. kleiner als ein Vorgänger → auf das größte vorherige anheben
  let maxIn = -Infinity;
  for (const p of raw) {
    if (p.in !== null) {
      if (p.in < maxIn) p.in = maxIn;
      maxIn = p.in;
    }
  }
  // 4. Lücken gleichmäßig auffüllen
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].in !== null) continue;
    let k = i;
    while (raw[k].in === null) k++;
    const a = raw[i - 1].in as number;
    const b = raw[k].in as number;
    const gaps = k - i + 1;
    for (let m = i; m < k; m++) raw[m].in = a + ((b - a) * (m - i + 1)) / gaps;
  }
  return raw.map((p) => ({ out: p.out, in: p.in as number }));
}

function linearFn(points: LinPoint[]) {
  return (x: number) => {
    let i = -1;
    for (let k = 0; k < points.length; k++) if (points[k].in <= x) i = k;
    i = clamp(i, 0, points.length - 2);
    const a = points[i];
    const b = points[i + 1];
    if (b.in === a.in) return b.out;
    return a.out + ((b.out - a.out) * (x - a.in)) / (b.in - a.in);
  };
}

/** Verlässt die Kurve den Bereich 0 … 1? */
function overshoots(e: Easing): boolean {
  for (let k = 0; k <= 200; k++) {
    const y = e.f(k / 200);
    if (y < -0.001 || y > 1.001) return true;
  }
  return false;
}

interface Easing {
  css: string;
  f: (x: number) => number;
  /** steps(): in der Verzögerung (before flag) immer 0 */
  isSteps: boolean;
  /** linear() mit ungültigen Punkten: Der Browser verwirft die Deklaration */
  invalid: boolean;
}

function easing(e: EaseSpec, supported: boolean | null): Easing {
  switch (e.kind) {
    case 'linear':
      return { css: 'linear', f: (x) => clamp(x, 0, 1), isSteps: false, invalid: false };
    case 'ease':
    case 'ease-in':
    case 'ease-out':
    case 'ease-in-out':
      return { css: e.kind, f: cubicBezier(KEYWORD_BEZ[e.kind]), isSteps: false, invalid: false };
    case 'cubic-bezier':
      return { css: `cubic-bezier(${e.bez.map(num).join(', ')})`, f: cubicBezier(e.bez), isSteps: false, invalid: false };
    case 'steps': {
      const n = e.jump === 'jump-none' ? Math.max(2, e.steps) : e.steps;
      return { css: `steps(${n}, ${e.jump})`, f: stepsFn(n, e.jump), isSteps: true, invalid: false };
    }
    case 'linear-fn': {
      const pts = parseLinear(e.lin);
      const css = `linear(${e.lin})`;
      // Ungültig: Der Browser verwirft die Deklaration, es gilt der Startwert ease
      if (!pts || supported === false) return { css, f: cubicBezier(KEYWORD_BEZ.ease), isSteps: false, invalid: true };
      return { css, f: linearFn(pts), isSteps: false, invalid: false };
    }
  }
}

// ------------------------------------------------------------------ Messung

type Measured = Exclude<Prop, 'all'>;
const measuredProp = (p: Prop): Measured => (p === 'all' ? 'transform' : p);

/** Fortschritt 0 … 1 aus dem berechneten Wert. Überschwinger bleiben bei transform und width sichtbar. */
function readProgress(win: Window, box: HTMLElement, p: Measured, dist: number): number {
  const cs = win.getComputedStyle(box);
  if (p === 'transform') {
    const m = /matrix\(([^)]+)\)/.exec(cs.transform);
    const tx = m ? parseFloat(m[1].split(',')[4]) : 0;
    return tx / dist;
  }
  if (p === 'opacity') return (1 - parseFloat(cs.opacity)) / (1 - OPACITY_END);
  if (p === 'width') return (box.getBoundingClientRect().width - BOX_W) / (END_W - BOX_W);
  const m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
  const r = m ? parseFloat(m[1].split(/[ ,]+/)[0]) : RGB_START[0];
  return (RGB_START[0] - r) / (RGB_START[0] - RGB_END[0]);
}

/** opacity und Farbe begrenzt der Browser auf ihren gültigen Bereich. Das gilt auch für die Erwartung. */
function clampExpected(p: Measured, y: number): number {
  if (p === 'opacity') return clamp(y, 0, 1 / (1 - OPACITY_END));
  if (p === 'background-color') {
    const span = RGB_START[0] - RGB_END[0];
    return clamp(y, (RGB_START[0] - 255) / span, RGB_START[0] / span);
  }
  return y;
}

interface Leg {
  /** Zeitpunkt des Klicks auf der x-Achse (ms seit Beginn des Laufs) */
  startX: number;
  /** Ziel: 1 = Endzustand, 0 = Startzustand */
  target: 0 | 1;
  /** gemessener Wert beim Klick */
  from: number;
  ease: Easing;
  /** Nach Spezifikation erwartet */
  expDelay: number;
  expDuration: number;
  factor: number;
  /** Fortschritt (nach Timing Function) der unterbrochenen Transition, falls es eine gab */
  interruptedAt: number | null;
  /** Zeitanteil der unterbrochenen Transition */
  interruptedTime: number | null;
  /** Vom Browser: getTiming() des neuen CSSTransition-Objekts */
  realDelay: number | null;
  realDuration: number | null;
  dist: number;
}
interface Point {
  x: number;
  y: number;
  leg: number;
}
interface LogEntry {
  type: string;
  prop: string;
  t: number;
  elapsed: number;
}
interface Info {
  ttf: string;
  transition: string;
  anims: string;
}

/** Erwarteter Wert eines Abschnitts zur Zeit x */
function expectedAt(leg: Leg, x: number): number {
  const local = x - leg.startX - leg.expDelay;
  if (leg.expDuration <= 0) return local < 0 ? leg.from : leg.target;
  const p = local / leg.expDuration;
  if (p >= 1) return leg.target;
  // Vor dem Start (Verzögerung): fill backwards zeigt den Wert bei Fortschritt 0, steps() dort immer 0
  const e = p < 0 ? (leg.ease.isSteps ? 0 : leg.ease.f(0)) : leg.ease.f(p);
  return leg.from + (leg.target - leg.from) * e;
}

const EVENTS = ['transitionrun', 'transitionstart', 'transitionend', 'transitioncancel'] as const;

// ------------------------------------------------------------------ Komponente

/** Playground „Kurven-Labor“: Transition starten, unterbrechen, Kurve berechnen und messen. */
export default function TransitionPlayground() {
  const [s, setS] = useState<State>(START);
  const [bezPreset, setBezPreset] = useState('over');
  const [linPreset, setLinPreset] = useState('plateau');
  const [linSupported, setLinSupported] = useState<boolean | null>(null);
  const [dist, setDist] = useState(200);
  const [reduce, setReduce] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);
  const [on, setOn] = useState(false);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const [info, setInfo] = useState<Info | null>(null);
  const [status, setStatus] = useState('');
  const linId = useId();

  const docRef = useRef<Document | null>(null);
  const listened = useRef(new WeakSet<Document>());
  const legs = useRef<Leg[]>([]);
  const points = useRef<Point[]>([]);
  const log = useRef<LogEntry[]>([]);
  const t0 = useRef(0);
  const raf = useRef(0);
  const legClick = useRef(0);
  const runProp = useRef<Measured>('transform');

  const ease = easing(s, linSupported);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  // Systemeinstellung „Bewegung reduzieren“ beobachten
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Kennt der Browser diese linear()-Punkte? (CSS.supports gibt es nur im Browser)
  useEffect(() => {
    if (s.kind !== 'linear-fn') return;
    setLinSupported(CSS.supports('transition-timing-function', `linear(${s.lin})`));
  }, [s.kind, s.lin]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const mp = measuredProp(s.prop);

  // ---------------------------------------------------------------- Code
  const css = `.box {
  width: ${BOX_W}px;
  height: 64px;
  background-color: rgb(${RGB_START.join(', ')});
  transition-property: ${s.prop};
  transition-duration: ${s.duration}ms;
  transition-timing-function: ${ease.css};
  transition-delay: ${s.delay}ms;
}
.is-on .box {
  transform: translateX(${dist}px);
  opacity: ${OPACITY_END};
  background-color: rgb(${RGB_END.join(', ')});
  width: ${END_W}px;
}`;
  const shorthand = `.box {
  /* Eigenschaft, Dauer, Timing Function, Verzögerung */
  transition: ${s.prop} ${s.duration}ms ${ease.css} ${s.delay}ms;
}`;
  // Nur zur Darstellung: Markierungen für Start und Ziel, Sofort-Zurücksetzen
  const visualCss = `.track{position:relative;height:64px;margin:4px 0 0}
.ghost{position:absolute;top:0;height:64px;box-sizing:border-box;border:2px dashed #b9a5c4;border-radius:12px}
.g-start{left:0;width:${BOX_W}px}.g-end{left:${dist}px;width:${END_W}px}
.box{position:relative;border-radius:12px}
.lbl{position:relative;height:20px;font:12px/20px system-ui,sans-serif;color:#5b4a63}
.lbl span{position:absolute;top:0}.l-end{left:${dist}px}
html.pg-instant .box{transition:none !important}`;
  const html = `<div class="track"><div class="ghost g-start"></div><div class="ghost g-end"></div><div class="box"></div></div><div class="lbl"><span>Start</span><span class="l-end">Ziel</span></div>`;

  // ---------------------------------------------------------------- Messen
  const readInfo = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const box = doc.querySelector<HTMLElement>('.box');
    if (!win || !box) return;
    const cs = win.getComputedStyle(box);
    const anims = box.getAnimations().filter((a) => 'transitionProperty' in a) as (Animation & {
      transitionProperty: string;
    })[];
    setInfo((prev) => ({
      ttf: cs.transitionTimingFunction,
      transition: cs.transition,
      anims:
        anims.length > 0
          ? `${anims.length} × CSSTransition (${anims.map((a) => a.transitionProperty).join(', ')})`
          : (prev?.anims ?? 'keine'),
    }));
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!listened.current.has(doc)) {
        listened.current.add(doc);
        // Transition-Events steigen auf (bubbles). Die Lern-Seite hört am Dokument der Vorschau mit.
        EVENTS.forEach((type) =>
          doc.addEventListener(type, (e) => {
            const ev = e as TransitionEvent;
            log.current.push({ type, prop: ev.propertyName, t: performance.now() - t0.current, elapsed: ev.elapsedTime });
            if (type === 'transitionend' || type === 'transitioncancel') {
              setStatus(
                `${type} für ${ev.propertyName} nach ${fmt(performance.now() - t0.current)} ms, elapsedTime ${fmt(ev.elapsedTime, 3)} s`,
              );
            }
            setTick((n) => n + 1);
          }),
        );
      }
      // Strecke für translateX: so weit, wie die Vorschau Platz hat
      const track = doc.querySelector<HTMLElement>('.track');
      if (track && !doc.documentElement.classList.contains('is-on')) {
        const w = track.clientWidth;
        const d = clamp(Math.floor((w - END_W) / 10) * 10, 60, 320);
        setDist((cur) => (cur === d ? cur : d));
      }
      readInfo(doc);
    },
    [readInfo],
  );

  const loop = useCallback(() => {
    const doc = docRef.current;
    const win = doc?.defaultView;
    const box = doc?.querySelector<HTMLElement>('.box');
    const legIdx = legs.current.length - 1;
    const leg = legs.current[legIdx];
    if (!doc || !win || !box || !leg) return;
    const anim = box
      .getAnimations()
      .find((a) => (a as Animation & { transitionProperty?: string }).transitionProperty === runProp.current);
    const y = readProgress(win, box, runProp.current, leg.dist);
    // Ohne CSSTransition ist sie vorbei: Der letzte Punkt liegt frühestens am Ende von Verzögerung + Dauer
    const end = Math.max(0, leg.realDelay ?? leg.expDelay) + (leg.realDuration ?? leg.expDuration);
    const x = anim
      ? leg.startX + Number(anim.currentTime ?? 0)
      : leg.startX + Math.max(performance.now() - legClick.current, leg.realDuration === null ? 0 : end);
    if (points.current.length < 2000) points.current.push({ x, y, leg: legIdx });
    readInfo(doc);
    setTick((n) => n + 1);
    if (anim) raf.current = requestAnimationFrame(loop);
    else setRunning(false);
  }, [readInfo]);

  /** Start oder Zurück: Klasse am <html> der Vorschau umschalten */
  const toggle = () => {
    const doc = docRef.current;
    const win = doc?.defaultView;
    const box = doc?.querySelector<HTMLElement>('.box');
    if (!doc || !win || !box) return;
    cancelAnimationFrame(raf.current);
    const prop = runProp.current;
    const findAnim = () =>
      box.getAnimations().find((a) => (a as Animation & { transitionProperty?: string }).transitionProperty === prop) as
        | Animation
        | undefined;
    const old = running ? findAnim() : undefined;
    const prevLeg = legs.current[legs.current.length - 1];
    let startX = 0;
    let interruptedAt: number | null = null;
    let interruptedTime: number | null = null;
    if (old && prevLeg) {
      // Unterbrechung: auf derselben Zeitachse weiterzeichnen
      startX = prevLeg.startX + Number(old.currentTime ?? 0);
      const ct = old.effect?.getComputedTiming();
      interruptedAt = typeof ct?.progress === 'number' ? ct.progress : 0;
      const tm = old.effect?.getTiming();
      const dur = Number(tm?.duration ?? 0);
      interruptedTime = dur > 0 ? (Number(old.currentTime ?? 0) - Number(tm?.delay ?? 0)) / dur : null;
    } else {
      // Neuer Lauf
      runProp.current = mp;
      legs.current = [];
      points.current = [];
      log.current = [];
      setStatus('');
      t0.current = performance.now();
    }
    const usedProp = runProp.current;
    const from = readProgress(win, box, usedProp, dist);
    const target: 0 | 1 = on ? 0 : 1;
    // Erwartung laut CSS Transitions 1, „reversing shortening factor“
    let factor = 1;
    if (interruptedAt !== null && prevLeg) {
      factor = clamp(Math.abs(interruptedAt * prevLeg.factor + (1 - prevLeg.factor)), 0, 1);
    }
    const expDuration = s.duration * factor;
    const expDelay = s.delay >= 0 ? s.delay : factor * s.delay;

    doc.documentElement.classList.toggle('is-on', !on);
    // Style-Änderung sofort auswerten lassen, damit das CSSTransition-Objekt existiert
    void win.getComputedStyle(box).transform;
    const anim = box
      .getAnimations()
      .find((a) => (a as Animation & { transitionProperty?: string }).transitionProperty === usedProp);
    const tm = anim?.effect?.getTiming();
    legs.current.push({
      startX,
      target,
      from,
      ease,
      expDelay,
      expDuration,
      factor,
      interruptedAt,
      interruptedTime,
      realDelay: tm ? Number(tm.delay ?? 0) : null,
      realDuration: tm ? Number(tm.duration ?? 0) : null,
      dist,
    });
    legClick.current = performance.now();
    setOn(!on);
    setRunning(true);
    raf.current = requestAnimationFrame(loop);
  };

  /** Ohne Transition in den Startzustand springen */
  const jumpBack = () => {
    const doc = docRef.current;
    const box = doc?.querySelector<HTMLElement>('.box');
    cancelAnimationFrame(raf.current);
    if (doc && box) {
      doc.documentElement.classList.add('pg-instant');
      doc.documentElement.classList.remove('is-on');
      void doc.defaultView?.getComputedStyle(box).transform;
      doc.documentElement.classList.remove('pg-instant');
    }
    legs.current = [];
    points.current = [];
    log.current = [];
    setOn(false);
    setRunning(false);
    setStatus('');
  };

  // ---------------------------------------------------------------- Auswertung
  const legList = legs.current;
  const pts = points.current;
  const firstLeg = legList[0];
  let maxDev = 0;
  let mismatches = 0;
  const devProp = runProp.current;
  pts.forEach((p) => {
    const leg = legList[p.leg];
    if (!leg) return;
    // Kleines Zeitfenster: An Sprungstellen (steps) entscheidet sonst eine Millisekunde
    const d = Math.min(
      ...[-2, -1, 0, 1, 2].map((dx) => Math.abs(clampExpected(devProp, expectedAt(leg, p.x + dx)) - p.y)),
    );
    maxDev = Math.max(maxDev, d);
    if (d > 0.02) mismatches++;
  });
  const combined = s.duration + s.delay;
  const plotProp = legList.length > 0 ? runProp.current : mp;
  const motionBlocked = reduce && !allowMotion;

  const computed: ComputedValue[] = [];
  if (info) {
    computed.push(
      {
        label: 'transition-timing-function',
        value: info.ttf,
        hint: 'getComputedStyle(): so serialisiert der Browser deinen Wert',
      },
      { label: 'getAnimations()', value: info.anims, hint: 'CSS-Transitions als Web-Animations-Objekte' },
    );
  }
  if (pts.length > 0) {
    computed.push({
      label: 'Messpunkte',
      value: `${pts.length}`,
      hint: `${runProp.current}, abgetastet mit requestAnimationFrame. Größte Abweichung von der Formel: ${pct(maxDev)}`,
    });
  }
  const lastLeg = legList[legList.length - 1];
  if (lastLeg && lastLeg.interruptedAt !== null) {
    computed.push({
      label: 'Dauer nach Umkehr',
      value: lastLeg.realDuration === null ? 'keine Transition' : `${fmt(lastLeg.realDuration)} ms`,
      hint: `getTiming().duration. Erwartet: ${fmt(s.duration)} ms × ${fmt(lastLeg.factor, 3)} = ${fmt(lastLeg.expDuration)} ms`,
    });
  }

  return (
    <Playground
      title="Kurven-Labor"
      task={
        <p>
          Drück <strong>Start</strong> und beobachte, wie die Box zum Ziel läuft. Die Grafik zeigt die berechnete Kurve
          und die Punkte, die dein Browser dabei wirklich liefert. Drück mitten im Lauf <strong>Zurück</strong>: Wie lange
          braucht der Rückweg? Probier dann <code>steps()</code>, eine eigene <code>cubic-bezier()</code> mit
          Überschwingen und <code>linear()</code> mit Punkten.
        </p>
      }
      onReset={() => {
        jumpBack();
        setS(START);
        setBezPreset('over');
        setLinPreset('plateau');
      }}
      controls={
        <>
          <Select
            label="transition-property"
            value={s.prop}
            options={[
              { value: 'transform', label: 'transform' },
              { value: 'opacity', label: 'opacity' },
              { value: 'background-color', label: 'background-color' },
              { value: 'width', label: 'width' },
              { value: 'all', label: 'all' },
            ]}
            onChange={set('prop')}
          />
          <Slider
            label="transition-duration"
            value={s.duration}
            min={100}
            max={3000}
            step={100}
            unit="ms"
            onChange={set('duration')}
          />
          <Slider
            label="transition-delay"
            value={s.delay}
            min={-1000}
            max={2000}
            step={100}
            unit="ms"
            onChange={set('delay')}
          />
          <Select
            label="transition-timing-function"
            value={s.kind}
            options={[
              { value: 'ease', label: 'ease (Standard)' },
              { value: 'linear', label: 'linear' },
              { value: 'ease-in', label: 'ease-in' },
              { value: 'ease-out', label: 'ease-out' },
              { value: 'ease-in-out', label: 'ease-in-out' },
              { value: 'steps', label: 'steps()' },
              { value: 'cubic-bezier', label: 'cubic-bezier()' },
              { value: 'linear-fn', label: 'linear() mit Punkten' },
            ]}
            onChange={(v) =>
              setS((p) => {
                // Beim Wechsel von einem Schlüsselwort zu cubic-bezier() dessen Kontrollpunkte übernehmen
                if (v === 'cubic-bezier' && p.kind in KEYWORD_BEZ) {
                  setBezPreset(p.kind);
                  return { ...p, kind: v, bez: KEYWORD_BEZ[p.kind as keyof typeof KEYWORD_BEZ] };
                }
                return { ...p, kind: v };
              })
            }
          />
          {s.kind === 'steps' && (
            <>
              <Slider
                label="Anzahl Schritte"
                value={s.jump === 'jump-none' ? Math.max(2, s.steps) : s.steps}
                min={s.jump === 'jump-none' ? 2 : 1}
                max={10}
                onChange={set('steps')}
              />
              <Select
                label="Sprung-Position"
                value={s.jump}
                options={[
                  { value: 'jump-start', label: 'jump-start (= start)' },
                  { value: 'jump-end', label: 'jump-end (= end, Standard)' },
                  { value: 'jump-none', label: 'jump-none' },
                  { value: 'jump-both', label: 'jump-both' },
                ]}
                onChange={set('jump')}
              />
            </>
          )}
          {s.kind === 'cubic-bezier' && (
            <>
              <Select
                label="Vorlage"
                value={bezPreset}
                options={BEZ_PRESETS.map(({ value, label }) => ({ value, label }))}
                onChange={(v) => {
                  setBezPreset(v);
                  const p = BEZ_PRESETS.find((b) => b.value === v);
                  if (p?.bez) set('bez')(p.bez);
                }}
              />
              {(['x1', 'y1', 'x2', 'y2'] as const).map((name, i) => (
                <Slider
                  key={name}
                  label={`${name} (${i < 2 ? 'P1' : 'P2'})`}
                  value={s.bez[i]}
                  min={name.startsWith('x') ? 0 : -1}
                  max={name.startsWith('x') ? 1 : 2}
                  step={0.01}
                  onChange={(v) => {
                    setBezPreset('custom');
                    setS((p) => {
                      const bez = [...p.bez] as Bez;
                      bez[i] = v;
                      return { ...p, bez };
                    });
                  }}
                />
              ))}
            </>
          )}
          {s.kind === 'linear-fn' && (
            <>
              <Select
                label="Vorlage"
                value={linPreset}
                options={LIN_PRESETS.map(({ value, label }) => ({ value, label }))}
                onChange={(v) => {
                  setLinPreset(v);
                  const p = LIN_PRESETS.find((b) => b.value === v);
                  if (p?.lin) set('lin')(p.lin);
                }}
              />
              <div className="pg-field">
                <label htmlFor={linId} className="pg-field-head">
                  Punkte in linear( … )
                </label>
                <input
                  id={linId}
                  type="text"
                  className="pg-select tr-input"
                  value={s.lin}
                  spellCheck={false}
                  autoComplete="off"
                  aria-describedby={`${linId}-hint`}
                  onChange={(e) => {
                    setLinPreset('custom');
                    set('lin')(e.target.value);
                  }}
                />
                <span id={`${linId}-hint`} className="pg-hint">
                  {ease.invalid ? (
                    <strong className="tr-bad">
                      Ungültig: Der Browser verwirft die Deklaration, es gilt der Startwert ease.
                    </strong>
                  ) : (
                    'Zahl = Fortschritt, Prozent = Zeitpunkt. Beispiel: 0, 0.8 50%, 1'
                  )}
                </span>
              </div>
            </>
          )}
        </>
      }
      preview={
        <>
          <div className="tr-actions">
            {motionBlocked ? (
              <div className="tr-reduce" role="note">
                <p>
                  Dein System wünscht <strong>weniger Bewegung</strong> (<code>prefers-reduced-motion: reduce</code>).
                  Deshalb startet hier nichts von selbst. Mit <code>background-color</code> als Eigenschaft siehst du die
                  Kurve ohne Bewegung. Mehr dazu in <Link href="/accessibility/bewegung/">Bewegung und Animation</Link>.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost tr-btn"
                  onClick={() => {
                    setAllowMotion(true);
                    toggle();
                  }}
                >
                  Trotzdem abspielen
                </button>
              </div>
            ) : (
              <>
                <button type="button" className="btn btn-primary tr-btn" onClick={toggle}>
                  {on ? 'Zurück' : 'Start'}
                </button>
                <button type="button" className="btn btn-ghost tr-btn" onClick={jumpBack} disabled={!on && !running}>
                  Ohne Transition auf Start
                </button>
              </>
            )}
          </div>
          <LivePreview
            title="Vorschau: Box mit Transition"
            html={html}
            css={`${visualCss}\n${css}`}
            minHeight={120}
            onRender={onRender}
          />
          <p className="tr-status" role="status">
            {status}
          </p>
        </>
      }
      aside={
        <>
          <CurvePlot s={s} ease={ease} legs={legList} points={pts} prop={plotProp} />
          <EventLog entries={log.current} />
        </>
      }
      computed={computed}
      result={
        <Explain
          s={s}
          ease={ease}
          legs={legList}
          points={pts.length}
          maxDev={maxDev}
          mismatches={mismatches}
          combined={combined}
          prop={plotProp}
        />
      }
      code={[
        { lang: 'css', code: css, label: 'Aktuelles CSS (Langformen)' },
        { lang: 'css', code: shorthand, label: 'Dasselbe als Kurzschreibweise' },
      ]}
      note={
        <>
          Die Vorschau ist ein iframe ohne Skripte. Die Lern-Seite schaltet dort nur die Klasse <code>is-on</code> am{' '}
          <code>&lt;html&gt;</code>-Element um. Die Transition selbst ist reines CSS. Gemessen wird bei jedem Frame mit{' '}
          <code>getComputedStyle()</code> (bei <code>width</code> mit <code>getBoundingClientRect()</code>), die Zeit
          kommt aus <code>currentTime</code> des <code>CSSTransition</code>-Objekts. Die Kurve rechnet die Demo selbst
          nach den Formeln aus CSS Easing. Bei <code>all</code> wird <code>transform</code> gemessen. Die gestrichelten
          Rahmen „Start“ und „Ziel“ dienen nur der Darstellung.
        </>
      }
    />
  );
}

// ------------------------------------------------------------------ Kurve als SVG

const W = 560;
const H = 270;
const M = { l: 52, r: 14, t: 14, b: 42 };
const LEG_COLORS = ['#c21366', '#1d5fb8', '#0e7a5f', '#a8380b'];

function niceStep(range: number) {
  const raw = range / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

function CurvePlot({ s, ease, legs, points, prop }: { s: State; ease: Easing; legs: Leg[]; points: Point[]; prop: Measured }) {
  // Ohne Lauf: Kurve aus den aktuellen Einstellungen vorschauen
  const previewLeg: Leg = {
    startX: 0,
    target: 1,
    from: 0,
    ease,
    expDelay: s.delay,
    expDuration: s.duration,
    factor: 1,
    interruptedAt: null,
    interruptedTime: null,
    realDelay: null,
    realDuration: null,
    dist: 1,
  };
  const shown = legs.length > 0 ? legs : [previewLeg];
  const ends = shown.map((l) => l.startX + Math.max(0, l.expDelay) + Math.max(0, l.expDuration));
  const xMax = Math.max(100, ...ends, ...points.map((p) => p.x)) * 1.04;
  const curves = shown.map((leg, i) => {
    const next = shown[i + 1];
    const xEnd = next ? next.startX : xMax;
    const n = 240;
    const samples: [number, number][] = [];
    for (let k = 0; k <= n; k++) {
      const x = leg.startX + ((xEnd - leg.startX) * k) / n;
      samples.push([x, clampExpected(prop, expectedAt(leg, x))]);
    }
    // Sprungstellen von steps() exakt treffen: Werte kurz vor und nach jedem Sprung ergänzen
    if (leg.ease.isSteps && leg.expDuration > 0) {
      const intervals = s.jump === 'jump-none' ? Math.max(2, s.steps) : s.steps;
      for (let k = 0; k <= intervals; k++) {
        const xs = leg.startX + leg.expDelay + (leg.expDuration * k) / intervals;
        [xs - 0.01, xs + 0.01].forEach((x) => {
          if (x >= leg.startX && x <= xEnd) samples.push([x, clampExpected(prop, expectedAt(leg, x))]);
        });
      }
      samples.sort((a, b) => a[0] - b[0]);
    }
    return samples;
  });
  const ys = [...curves.flat().map((c) => c[1]), ...points.map((p) => p.y), 0, 1];
  const yMin = Math.min(...ys) - 0.08;
  const yMax = Math.max(...ys) + 0.08;
  const sx = (x: number) => M.l + (x / xMax) * (W - M.l - M.r);
  const sy = (y: number) => M.t + ((yMax - y) / (yMax - yMin)) * (H - M.t - M.b);
  const step = niceStep(xMax);
  const ticks: number[] = [];
  for (let t = 0; t <= xMax; t += step) ticks.push(t);
  const first = shown[0];
  const delayEnd = first.startX + first.expDelay;
  const bez = s.kind === 'cubic-bezier' ? s.bez : s.kind in KEYWORD_BEZ ? KEYWORD_BEZ[s.kind as keyof typeof KEYWORD_BEZ] : null;
  const showHandles = bez && legs.length <= 1 && first.expDuration > 0;
  const px = (x: number) => sx(first.startX + first.expDelay + x * first.expDuration);

  const label =
    legs.length === 0
      ? `Berechnete Kurve für ${ease.css}: Fortschritt über die Zeit, ${s.duration} ms Dauer, ${s.delay} ms Verzögerung. Noch keine Messpunkte.`
      : `Berechnete Kurve und ${points.length} gemessene Punkte für ${prop}, ${legs.length} Abschnitt${legs.length > 1 ? 'e' : ''}.`;

  return (
    <figure className="pg-diagram tr-plot">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {/* Verzögerung */}
        {first.expDelay > 0 && (
          <g>
            <rect x={sx(first.startX)} y={M.t} width={sx(delayEnd) - sx(first.startX)} height={H - M.t - M.b} fill="#f3eef6" />
            <text x={sx(first.startX) + 4} y={M.t + 15} fontSize="13" fill="#5b4a63">
              Verzögerung
            </text>
          </g>
        )}
        {/* Achsen und Linien 0 % / 100 % */}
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
          <text x={W - M.r} y={H - 2} textAnchor="end" fontFamily="system-ui, sans-serif">
            Zeit seit dem Klick in ms
          </text>
        </g>
        <line x1={M.l} x2={M.l} y1={M.t} y2={H - M.b} stroke="#5b4a63" />
        {/* Kontrollpunkte der Bézierkurve */}
        {showHandles && bez && (
          <g stroke="#a8380b" strokeWidth="1.2" fill="#fff">
            <line x1={px(0)} y1={sy(0)} x2={px(bez[0])} y2={sy(bez[1])} />
            <line x1={px(1)} y1={sy(1)} x2={px(bez[2])} y2={sy(bez[3])} />
            <circle cx={px(bez[0])} cy={sy(bez[1])} r="4" />
            <circle cx={px(bez[2])} cy={sy(bez[3])} r="4" />
            <text x={px(bez[0]) + 7} y={sy(bez[1]) - 5} fontSize="13" fill="#a8380b" stroke="none">
              P1
            </text>
            <text x={px(bez[2]) + 7} y={sy(bez[3]) - 5} fontSize="13" fill="#a8380b" stroke="none">
              P2
            </text>
          </g>
        )}
        {/* Berechnete Kurve(n) */}
        {curves.map((c, i) => (
          <polyline
            key={i}
            points={c.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join(' ')}
            fill="none"
            stroke="#1e1226"
            strokeWidth="1.8"
            strokeDasharray={i > 0 ? '5 4' : undefined}
          />
        ))}
        {/* Klick-Zeitpunkte */}
        {legs.slice(1).map((l, i) => (
          <line key={i} x1={sx(l.startX)} x2={sx(l.startX)} y1={M.t} y2={H - M.b} stroke="#5b4a63" strokeDasharray="2 3" />
        ))}
        {/* Messpunkte */}
        {points.map((p, i) => (
          <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r="2.6" fill={LEG_COLORS[p.leg % LEG_COLORS.length]} />
        ))}
      </svg>
      <figcaption>
        <span className="tr-key tr-key-line" aria-hidden="true" /> berechnet (CSS-Easing-Formel)
        {legs.length > 1 && (
          <>
            {' '}
            <span className="tr-key tr-key-dash" aria-hidden="true" /> erwarteter Rückweg nach Spezifikation
          </>
        )}{' '}
        <span className="tr-key tr-key-dot" aria-hidden="true" /> gemessen
        {legs.length > 1 && <> (jede Farbe ein Abschnitt)</>}. y-Achse: Weg vom Start (0 %) zum Ziel (100 %).
      </figcaption>
    </figure>
  );
}

function EventLog({ entries }: { entries: LogEntry[] }) {
  const shown = entries.slice(-24);
  return (
    <div className="tr-log">
      <h4 className="pg-sub">Transition-Events (gemessen an der Lern-Seite)</h4>
      {shown.length === 0 ? (
        <p className="tr-log-empty">Noch keine Events. Drück Start.</p>
      ) : (
        <ol>
          {entries.length > shown.length && <li className="tr-log-more">… {entries.length - shown.length} ältere</li>}
          {shown.map((e, i) => (
            <li key={i} className={`tr-ev tr-ev-${e.type.replace('transition', '')}`}>
              <span className="tr-ev-t">{fmt(e.t)} ms</span> <code>{e.type}</code> {e.prop}{' '}
              <span className="tr-ev-el">elapsedTime {fmt(e.elapsed, 3)} s</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Erklärung

function easeText(s: State, ease: Easing): ReactNode {
  if (ease.invalid) {
    return (
      <>
        <code>{ease.css}</code> ist ungültig. Der Browser verwirft die Deklaration, also gilt der Startwert{' '}
        <code>ease</code>. Genau das misst die Demo auch.
      </>
    );
  }
  switch (s.kind) {
    case 'linear':
      return (
        <>
          <code>linear</code>: gleichmäßige Geschwindigkeit, die Kurve ist eine Gerade. Entspricht <code>linear(0, 1)</code>.
        </>
      );
    case 'ease':
    case 'ease-in':
    case 'ease-out':
    case 'ease-in-out':
      return (
        <>
          <code>{s.kind}</code> ist laut CSS Easing <code>cubic-bezier({KEYWORD_BEZ[s.kind].join(', ')})</code>.{' '}
          {s.kind === 'ease'
            ? 'Schneller Anfang, langes Ausrollen. Es ist der Standardwert.'
            : s.kind === 'ease-in'
              ? 'Langsamer Anfang, abruptes Ende.'
              : s.kind === 'ease-out'
                ? 'Schneller Anfang, sanftes Ende.'
                : 'Langsam am Anfang und am Ende.'}{' '}
          Die Kontrollpunkte P1 und P2 siehst du in der Grafik.
        </>
      );
    case 'cubic-bezier': {
      const [, y1, , y2] = s.bez;
      const over = y1 < 0 || y1 > 1 || y2 < 0 || y2 > 1;
      return (
        <>
          <code>{ease.css}</code>: Start (0, 0) und Ende (1, 1) sind fest, P1 = ({num(s.bez[0])}, {num(y1)}) und P2 = (
          {num(s.bez[2])}, {num(y2)}) ziehen die Kurve. x muss zwischen 0 und 1 liegen, y nicht.{' '}
          {over
            ? 'Ein y außerhalb von 0 … 1 lässt die Kurve über das Ziel hinaus (oder vor den Start) laufen: Überschwingen.'
            : 'Alle y liegen zwischen 0 und 1, die Kurve bleibt im Bereich.'}
        </>
      );
    }
    case 'steps': {
      const n = s.jump === 'jump-none' ? Math.max(2, s.steps) : s.steps;
      const jumps = jumpsOf(n, s.jump);
      const desc: Record<Jump, string> = {
        'jump-start': 'Der erste Sprung passiert sofort am Anfang. Das Ende (100 %) ist schon im letzten Intervall erreicht.',
        'jump-end': 'Der letzte Sprung passiert erst am Ende. Am Anfang steht die Box noch bei 0 %.',
        'jump-none': 'Kein Sprung am Anfang oder Ende. 0 % und 100 % werden je ein ganzes Intervall lang gehalten.',
        'jump-both': 'Sprünge am Anfang und am Ende. 0 % und 100 % sieht man nur vor bzw. nach der Transition.',
      };
      return (
        <>
          <code>{ease.css}</code>: {n} Intervalle, {jumps} Sprünge zu je {pct(1 / jumps)}. {desc[s.jump]}
        </>
      );
    }
    case 'linear-fn': {
      const pts = parseLinear(s.lin) ?? [];
      return (
        <>
          <code>{ease.css}</code>: Gerade Stücke zwischen den Punkten. Vervollständigt:{' '}
          <code>linear({pts.map((p) => `${num(p.out)} ${num(p.in * 100)}%`).join(', ')})</code>. Fehlende Zeitpunkte
          verteilt der Browser gleichmäßig.
        </>
      );
    }
  }
}

function Explain({
  s,
  ease,
  legs,
  points,
  maxDev,
  mismatches,
  combined,
  prop,
}: {
  s: State;
  ease: Easing;
  legs: Leg[];
  points: number;
  maxDev: number;
  mismatches: number;
  combined: number;
  prop: Measured;
}) {
  const parts: ReactNode[] = [<p key="ease">{easeText(s, ease)}</p>];
  if (combined <= 0) {
    parts.push(
      <p key="none">
        <strong>Keine Transition:</strong> Dauer + Verzögerung = {s.duration} + ({s.delay}) = {combined} ms. Laut
        Spezifikation startet eine Transition nur, wenn diese „kombinierte Dauer“ größer als 0 ist. Die Box springt, und
        es gibt keine Events.
      </p>,
    );
  } else if (s.delay < 0) {
    parts.push(
      <p key="neg">
        Negative Verzögerung: Die Transition startet sofort, aber so, als liefe sie schon {-s.delay} ms. Sie beginnt
        mitten in der Kurve.
      </p>,
    );
  }
  parts.push(
    <p key="prop">
      {s.prop === 'all' ? (
        <>
          <code>all</code>: Alle vier Eigenschaften, die sich ändern, bekommen eine Transition, auch <code>width</code>.
          Das löst bei jedem Frame Layout aus. Gemessen wird hier <code>transform</code>.
        </>
      ) : (
        <>
          Nur <code>{s.prop}</code> hat eine Transition. Die anderen Eigenschaften der Klasse <code>is-on</code>{' '}
          springen sofort auf ihren Endwert.
        </>
      )}
    </p>,
  );

  if (legs.length > 0 && points > 0) {
    parts.push(
      mismatches > 0 ? (
        <p key="cmp">
          <strong>Hinweis:</strong> {mismatches} von {points} Messpunkten weichen um mehr als 2 % von der berechneten
          Kurve ab (höchstens {pct(maxDev)}). Die Kurve hier ist nachgerechnet, maßgeblich ist der Browser. Hast du
          während des Laufs Regler bewegt, passt die Rechnung nicht mehr.
        </p>
      ) : (
        <p key="cmp">
          Die {points} gemessenen Punkte liegen auf der berechneten Kurve (größte Abweichung {pct(maxDev)}).
        </p>
      ),
    );
    if (overshoots(legs[0].ease) && (prop === 'opacity' || prop === 'background-color')) {
      parts.push(
        <p key="clamp">
          Bei <code>{prop}</code> begrenzt der Browser den Wert auf den gültigen Bereich ({prop === 'opacity' ? '0 bis 1' : 'jeder Farbkanal 0 bis 255'}).
          Ein Überschwingen wird abgeschnitten. Mit <code>transform</code> siehst du es.
        </p>,
      );
    }
  }

  legs.slice(1).forEach((leg, i) => {
    if (leg.interruptedAt === null) return;
    parts.push(
      <p key={`rev${i}`}>
        <strong>Unterbrochen:</strong> Beim Klick war die Kurve bei {pct(leg.interruptedAt)} Fortschritt
        {leg.interruptedTime !== null && leg.interruptedTime >= 0 ? <> (nach {pct(leg.interruptedTime)} der Zeit)</> : null}.{' '}
        {leg.realDuration === null ? (
          <>
            Nach dem Klick findet <code>getAnimations()</code> keine laufende Rück-Transition. Die alte wurde
            abgebrochen (<code>transitioncancel</code>), der Wert stand schon am Ziel. Was genau passiert ist, zeigt das
            Event-Protokoll.
          </>
        ) : (
          <>
            Die Transition in die Gegenrichtung dauert <strong>{fmt(leg.realDuration)} ms</strong> statt{' '}
            {fmt(s.duration)} ms. Laut Spezifikation ist der Verkürzungsfaktor (<em>reversing shortening factor</em>)
            der Fortschritt der Kurve, nicht die verstrichene Zeit
            {i > 0 ? ' (bei erneuter Umkehr mit dem vorherigen Faktor verrechnet)' : ''}: {fmt(s.duration)} ms ×{' '}
            {fmt(leg.factor, 3)} = {fmt(leg.expDuration)} ms.{' '}
            {leg.interruptedAt > 1 ? <>Ein Fortschritt über 100 % (Überschwingen) wird auf den Faktor 1 begrenzt. </> : null}
            {leg.realDelay !== null && leg.realDelay > 0 ? (
              <>Die positive Verzögerung ({fmt(leg.realDelay)} ms) wird nicht verkürzt: Die Box bleibt erst stehen.</>
            ) : null}
            {Math.abs(leg.realDuration - leg.expDuration) > 2 ? (
              <> Hinweis: Gemessen und erwartet weichen ab. Maßgeblich ist der Browser.</>
            ) : null}
          </>
        )}
      </p>,
    );
  });
  return <>{parts}</>;
}
