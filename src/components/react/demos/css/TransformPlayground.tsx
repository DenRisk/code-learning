'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/transforms.css';

/* ------------------------------------------------------------------ */
/* Zustand                                                             */
/* ------------------------------------------------------------------ */

type FnType = 'translate' | 'rotate' | 'scale' | 'skewX' | 'skewY' | 'rotateX' | 'rotateY' | 'rotate3d' | 'translateZ' | 'perspective';
type Unit = 'px' | '%';

interface Fn {
  id: number;
  type: FnType;
  a: number;
  b: number;
  unit: Unit;
}

type OriginKey = '50% 50%' | '0 0' | '100% 100%' | '0 50%' | '20px 70px';
type RefBox = 'border-box' | 'content-box';
type TrProp = 'none' | '40px 20px' | '50% 0';
type RotProp = 'none' | '30deg' | 'y 50deg';
type ScProp = 'none' | '1.5' | '1 0.5';
type Persp = 'none' | '200px' | '400px' | '800px';
type PerspOrigin = '50% 50%' | '0% 0%' | '100% 50%';
type Style3d = 'flat' | 'preserve-3d';
type Group = 'none' | 'opacity' | 'overflow' | 'filter' | 'clip-path' | 'isolation';
type Backface = 'visible' | 'hidden';

interface State {
  fns: Fn[];
  origin: OriginKey;
  refBox: RefBox;
  tr: TrProp;
  rot: RotProp;
  sc: ScProp;
  stage3d: boolean;
  persp: Persp;
  perspOrigin: PerspOrigin;
  style3d: Style3d;
  group: Group;
  backface: Backface;
}

const FN_DEFAULTS: Record<FnType, { a: number; b: number }> = {
  translate: { a: 60, b: 0 },
  rotate: { a: 30, b: 0 },
  scale: { a: 1.5, b: 1.5 },
  skewX: { a: 20, b: 0 },
  skewY: { a: 20, b: 0 },
  rotateX: { a: 50, b: 0 },
  rotateY: { a: 50, b: 0 },
  rotate3d: { a: 60, b: 0 },
  translateZ: { a: 60, b: 0 },
  perspective: { a: 300, b: 0 },
};

const FN_LABELS: Record<FnType, string> = {
  translate: 'translate(x, y)',
  rotate: 'rotate(a)',
  scale: 'scale(x, y)',
  skewX: 'skewX(a)',
  skewY: 'skewY(a)',
  rotateX: 'rotateX(a)',
  rotateY: 'rotateY(a)',
  rotate3d: 'rotate3d(1, 1, 0, a)',
  translateZ: 'translateZ(z)',
  perspective: 'perspective(d)',
};
const TYPES_2D: FnType[] = ['translate', 'rotate', 'scale', 'skewX', 'skewY'];
const TYPES_3D: FnType[] = ['rotateX', 'rotateY', 'rotate3d', 'translateZ', 'perspective'];
const MAX_FNS = 6;

let nextId = 100;
const fn = (type: FnType, a?: number, b?: number, unit: Unit = 'px'): Fn => ({
  id: nextId++,
  type,
  a: a ?? FN_DEFAULTS[type].a,
  b: b ?? FN_DEFAULTS[type].b,
  unit,
});

const BASE_STATE: Omit<State, 'fns'> = {
  origin: '50% 50%',
  refBox: 'border-box',
  tr: 'none',
  rot: 'none',
  sc: 'none',
  stage3d: false,
  persp: '400px',
  perspOrigin: '50% 50%',
  style3d: 'flat',
  group: 'none',
  backface: 'visible',
};

const START: State = { ...BASE_STATE, fns: [{ id: 1, type: 'translate', a: 60, b: 0, unit: 'px' }, { id: 2, type: 'rotate', a: 30, b: 0, unit: 'px' }] };

const PRESETS: { id: string; label: string; make: () => State }[] = [
  { id: 'tr', label: 'translate, dann rotate', make: () => ({ ...BASE_STATE, fns: [fn('translate', 60, 0), fn('rotate', 45)] }) },
  { id: 'rt', label: 'rotate, dann translate', make: () => ({ ...BASE_STATE, fns: [fn('rotate', 45), fn('translate', 60, 0)] }) },
  { id: 'origin', label: 'rotate um die Ecke (origin 0 0)', make: () => ({ ...BASE_STATE, origin: '0 0', fns: [fn('rotate', 45)] }) },
  {
    id: 'pct',
    label: 'translate(50%, 50%) mit content-box',
    make: () => ({ ...BASE_STATE, refBox: 'content-box', fns: [fn('translate', 50, 50, '%')] }),
  },
  {
    id: 'indiv',
    label: 'Einzeleigenschaften + transform',
    make: () => ({ ...BASE_STATE, tr: '40px 20px', rot: '30deg', sc: '1 0.5', fns: [fn('rotate', -30)] }),
  },
  {
    id: 'flip',
    label: '3D: Karte umdrehen, Rückseite versteckt',
    make: () => ({ ...BASE_STATE, stage3d: true, backface: 'hidden', fns: [fn('rotateY', 180)] }),
  },
  {
    id: 'p3d',
    label: '3D: preserve-3d mit Pin',
    make: () => ({ ...BASE_STATE, stage3d: true, style3d: 'preserve-3d', fns: [fn('rotateY', 50)] }),
  },
  {
    id: 'flat',
    label: '3D: preserve-3d, aber overflow: hidden',
    make: () => ({ ...BASE_STATE, stage3d: true, style3d: 'preserve-3d', group: 'overflow', fns: [fn('rotateY', 50)] }),
  },
];

const ORIGIN_OPTIONS = [
  { value: '50% 50%', label: '50% 50% (Standard, Mitte)' },
  { value: '0 0', label: '0 0 (links oben)' },
  { value: '100% 100%', label: '100% 100% (rechts unten)' },
  { value: '0 50%', label: '0 50% (Mitte links)' },
  { value: '20px 70px', label: '20px 70px' },
] as const;
const REFBOX_OPTIONS = [
  { value: 'border-box', label: 'border-box (wie der Standard view-box)' },
  { value: 'content-box', label: 'content-box' },
] as const;
const TR_OPTIONS = [
  { value: 'none', label: 'none' },
  { value: '40px 20px', label: '40px 20px' },
  { value: '50% 0', label: '50% 0' },
] as const;
const ROT_OPTIONS = [
  { value: 'none', label: 'none' },
  { value: '30deg', label: '30deg' },
  { value: 'y 50deg', label: 'y 50deg (3D)' },
] as const;
const SC_OPTIONS = [
  { value: 'none', label: 'none' },
  { value: '1.5', label: '1.5' },
  { value: '1 0.5', label: '1 0.5' },
] as const;
const PERSP_OPTIONS = [
  { value: 'none', label: 'none' },
  { value: '200px', label: '200px (stark)' },
  { value: '400px', label: '400px' },
  { value: '800px', label: '800px (schwach)' },
] as const;
const PERSP_ORIGIN_OPTIONS = [
  { value: '50% 50%', label: '50% 50% (Standard)' },
  { value: '0% 0%', label: '0% 0% (von links oben)' },
  { value: '100% 50%', label: '100% 50% (von rechts)' },
] as const;
const STYLE3D_OPTIONS = [
  { value: 'flat', label: 'flat (Standard)' },
  { value: 'preserve-3d', label: 'preserve-3d' },
] as const;
const GROUP_CSS: Record<Exclude<Group, 'none'>, string> = {
  opacity: 'opacity: 0.85',
  overflow: 'overflow: hidden',
  filter: 'filter: grayscale(0)',
  'clip-path': 'clip-path: inset(0)',
  isolation: 'isolation: isolate',
};
const GROUP_OPTIONS = [
  { value: 'none', label: 'keine' },
  ...(Object.keys(GROUP_CSS) as Exclude<Group, 'none'>[]).map((k) => ({ value: k, label: GROUP_CSS[k] })),
] as { value: Group; label: string }[];
const BACKFACE_OPTIONS = [
  { value: 'visible', label: 'visible (Standard)' },
  { value: 'hidden', label: 'hidden' },
] as const;

/* ------------------------------------------------------------------ */
/* Eigene Matrix-Rechnung (CSS Transforms 1 und 2)                     */
/* ------------------------------------------------------------------ */

/** 4×4-Matrix, Zeilen zuerst. Punkte sind Spaltenvektoren: p' = M · p */
type M4 = number[][];

const ident = (): M4 => [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];
function mul(a: M4, b: M4): M4 {
  const r = ident();
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[i][k] * b[k][j];
      r[i][j] = s;
    }
  return r;
}
const mulAll = (...ms: M4[]) => ms.reduce((acc, m) => mul(acc, m), ident());
const tr = (x: number, y: number, z = 0): M4 => [
  [1, 0, 0, x],
  [0, 1, 0, y],
  [0, 0, 1, z],
  [0, 0, 0, 1],
];
const sc = (x: number, y: number, z = 1): M4 => [
  [x, 0, 0, 0],
  [0, y, 0, 0],
  [0, 0, z, 0],
  [0, 0, 0, 1],
];
const rad = (deg: number) => (deg * Math.PI) / 180;
/** rotate3d(x, y, z, a) nach der Formel in CSS Transforms 2 */
function rot3(x: number, y: number, z: number, deg: number): M4 {
  const len = Math.hypot(x, y, z);
  if (len === 0) return ident();
  x /= len;
  y /= len;
  z /= len;
  const half = rad(deg) / 2;
  const s = Math.sin(half) * Math.cos(half);
  const q = Math.sin(half) ** 2;
  return [
    [1 - 2 * (y * y + z * z) * q, 2 * (x * y * q - z * s), 2 * (x * z * q + y * s), 0],
    [2 * (x * y * q + z * s), 1 - 2 * (x * x + z * z) * q, 2 * (y * z * q - x * s), 0],
    [2 * (x * z * q - y * s), 2 * (y * z * q + x * s), 1 - 2 * (x * x + y * y) * q, 0],
    [0, 0, 0, 1],
  ];
}
const skx = (deg: number): M4 => [
  [1, Math.tan(rad(deg)), 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];
const sky = (deg: number): M4 => [
  [1, 0, 0, 0],
  [Math.tan(rad(deg)), 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, 0, 1],
];
const persp = (d: number): M4 => [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 0, -1 / Math.max(d, 1), 1],
];

/** Punkt abbilden und durch w teilen (Projektion) */
function apply(m: M4, x: number, y: number, z = 0): [number, number, number] {
  const v = [x, y, z, 1];
  const o = m.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2] + row[3] * v[3]);
  return [o[0] / o[3], o[1] / o[3], o[2] / o[3]];
}

interface Size {
  w: number;
  h: number;
}

function fnMatrix(f: Fn, ref: Size): M4 {
  switch (f.type) {
    case 'translate':
      return f.unit === '%' ? tr((f.a / 100) * ref.w, (f.b / 100) * ref.h) : tr(f.a, f.b);
    case 'rotate':
      return rot3(0, 0, 1, f.a);
    case 'scale':
      return sc(f.a, f.b);
    case 'skewX':
      return skx(f.a);
    case 'skewY':
      return sky(f.a);
    case 'rotateX':
      return rot3(1, 0, 0, f.a);
    case 'rotateY':
      return rot3(0, 1, 0, f.a);
    case 'rotate3d':
      return rot3(1, 1, 0, f.a);
    case 'translateZ':
      return tr(0, 0, f.a);
    case 'perspective':
      return persp(f.a);
  }
}

function fnCss(f: Fn): string {
  switch (f.type) {
    case 'translate':
      return `translate(${f.a}${f.unit}, ${f.b}${f.unit})`;
    case 'scale':
      return `scale(${f.a}, ${f.b})`;
    case 'rotate3d':
      return `rotate3d(1, 1, 0, ${f.a}deg)`;
    case 'translateZ':
      return `translateZ(${f.a}px)`;
    case 'perspective':
      return `perspective(${f.a}px)`;
    default:
      return `${f.type}(${f.a}deg)`;
  }
}

const is3dFn = (t: FnType) => TYPES_3D.includes(t);

function indivTranslate(v: TrProp, ref: Size): M4 {
  if (v === '40px 20px') return tr(40, 20);
  if (v === '50% 0') return tr(0.5 * ref.w, 0);
  return ident();
}
function indivRotate(v: RotProp): M4 {
  if (v === '30deg') return rot3(0, 0, 1, 30);
  if (v === 'y 50deg') return rot3(0, 1, 0, 50);
  return ident();
}
function indivScale(v: ScProp): M4 {
  if (v === '1.5') return sc(1.5, 1.5);
  if (v === '1 0.5') return sc(1, 0.5);
  return ident();
}

/** Eine Längen- oder Prozentangabe von transform-origin/perspective-origin auflösen */
function resolveLen(token: string, size: number): number {
  if (token.endsWith('%')) return (parseFloat(token) / 100) * size;
  return parseFloat(token) || 0;
}

/** DOMMatrix (Spalten zuerst: m{Spalte}{Zeile}) → eigene Zeilen-Matrix */
function fromDom(d: DOMMatrixReadOnly): M4 {
  const r = ident();
  const rec = d as unknown as Record<string, number>;
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) r[row][col] = rec[`m${col + 1}${row + 1}`];
  return r;
}

const n = (v: number, d = 2) => {
  const r = Number(v.toFixed(d));
  return Object.is(r, -0) ? '0' : String(r);
};

/** Eigene Matrix im Format von getComputedStyle (matrix() bei 2D, sonst matrix3d()) */
function toCss(m: M4): string {
  const is2d = m[2][0] === 0 && m[2][1] === 0 && m[0][2] === 0 && m[1][2] === 0 && m[2][2] === 1 && m[3][2] === 0 && m[2][3] === 0 && m[3][0] === 0 && m[3][1] === 0 && m[3][3] === 1;
  if (is2d) return `matrix(${[m[0][0], m[1][0], m[0][1], m[1][1], m[0][3], m[1][3]].map((v) => n(v, 3)).join(', ')})`;
  const cols: number[] = [];
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) cols.push(m[r][c]);
  return `matrix3d(${cols.map((v) => n(v, 4)).join(', ')})`;
}

/** Abweichung zweier Matrizen; Verschiebungen in px, Rest relativ */
function matrixDiff(a: M4, b: M4): number {
  let worst = 0;
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      const isTranslation = c === 3 && r < 3;
      const tol = isTranslation ? 0.05 : 1e-4 + 1e-3 * Math.abs(b[r][c]);
      worst = Math.max(worst, Math.abs(a[r][c] - b[r][c]) / tol);
    }
  return worst; // <= 1: innerhalb der Toleranz
}

/* ------------------------------------------------------------------ */
/* HTML und CSS für die Vorschau                                       */
/* ------------------------------------------------------------------ */

const BOX_W = 120;
const BOX_H = 80;
const PAD = 10;
const BORDER = 3;
const STAGE_TOP = 70;
const STAGE_LEFT = 70;
const KID_W = 44;
const KID_H = 22;
const PIN = 26;
const PIN_Z = 40;

const BASE_CSS = `.stage {
  position: relative;
  height: 280px;
  padding: ${STAGE_TOP}px 0 0 ${STAGE_LEFT}px;
  overflow: auto;
  box-sizing: border-box;
  background-color: #faf7fb;
  background-image: linear-gradient(#e6dcea 1px, transparent 1px), linear-gradient(90deg, #e6dcea 1px, transparent 1px);
  background-size: 20px 20px;
}
.ghost {
  position: absolute;
  top: ${STAGE_TOP}px;
  left: ${STAGE_LEFT}px;
  width: ${BOX_W}px;
  height: ${BOX_H}px;
  outline: 2px dashed #8a7a93;
  outline-offset: -2px;
  pointer-events: none;
}
.box {
  position: relative; /* nur für offsetLeft des Pins; kein Containing Block für fixed */
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  box-sizing: border-box;
  width: ${BOX_W}px;
  height: ${BOX_H}px;
  padding: ${PAD}px;
  border: ${BORDER}px solid #c21366;
  background: linear-gradient(135deg, #fbe3ee, #f6c9dc);
  color: #6d0b3a;
  font: 700 15px/1.2 system-ui, sans-serif;
}
.neighbor {
  width: ${BOX_W}px;
  margin-top: 16px;
  padding: 4px 8px;
  box-sizing: border-box;
  background: #e6dcea;
  color: #1e1226;
  font: 13px/1.3 system-ui, sans-serif;
}
.fixed-kid {
  position: fixed;
  top: 40%;
  left: 40%;
  width: ${KID_W}px;
  height: ${KID_H}px;
  background: #2f6fb0;
  color: #fff;
  font: 700 11px/${KID_H}px system-ui, sans-serif;
  text-align: center;
}
.pin {
  width: ${PIN}px;
  height: ${PIN}px;
  border-radius: 50%;
  background: #2e7d32;
  transform: translateZ(${PIN_Z}px);
}`;

function buildCss(s: State): string {
  const stage: string[] = [];
  if (s.stage3d) {
    if (s.persp !== 'none') stage.push(`perspective: ${s.persp};`);
    if (s.perspOrigin !== '50% 50%') stage.push(`perspective-origin: ${s.perspOrigin};`);
  }
  const box: string[] = [];
  if (s.tr !== 'none') box.push(`translate: ${s.tr};`);
  if (s.rot !== 'none') box.push(`rotate: ${s.rot};`);
  if (s.sc !== 'none') box.push(`scale: ${s.sc};`);
  box.push(s.fns.length ? `transform: ${s.fns.map(fnCss).join(' ')};` : 'transform: none;');
  if (s.origin !== '50% 50%') box.push(`transform-origin: ${s.origin};`);
  if (s.refBox !== 'border-box') box.push(`transform-box: ${s.refBox};`);
  if (s.stage3d) {
    if (s.style3d !== 'flat') box.push(`transform-style: ${s.style3d};`);
    if (s.backface !== 'visible') box.push(`backface-visibility: ${s.backface};`);
    if (s.group !== 'none') box.push(`${GROUP_CSS[s.group]};`);
  }
  const out: string[] = [];
  if (stage.length) out.push('.stage {', ...stage.map((l) => `  ${l}`), '}');
  out.push('.box {', ...box.map((l) => `  ${l}`), '}');
  return out.join('\n');
}

function buildHtml(s: State): string {
  const pin = s.stage3d ? '\n    <span class="pin" data-el="pin"></span>' : '';
  return `<div class="stage" data-el="stage">
  <div class="ghost"></div>
  <div class="box" data-el="box">
    <span>Box</span>${pin}
    <span class="fixed-kid" data-el="kid">fixed</span>
  </div>
  <p class="neighbor" data-el="neighbor">Nachbar im Fluss</p>
</div>`;
}

/* ------------------------------------------------------------------ */
/* Messen und vergleichen                                              */
/* ------------------------------------------------------------------ */

type Pt = [number, number];
type CB = 'box' | 'stage' | 'viewport';

interface HitCheck {
  x: number;
  y: number;
  expected: boolean;
  measured: boolean;
  reason: string;
}

interface Analysis {
  css: string;
  /** getComputedStyle(box).transform */
  measuredTransform: string;
  modelTransform: string;
  matrixOk: boolean;
  matrixDiff: number;
  indiv: { translate: string; rotate: string; scale: string };
  measuredOrigin: string;
  modelOrigin: string;
  originOk: boolean;
  matrixIsBorderBox: boolean;
  originIsBorderBox: boolean;
  offset: { left: number; top: number; width: number; height: number };
  offsetOk: boolean;
  neighborTop: number;
  neighborOk: boolean;
  /** Bühnen-Koordinaten (relativ zur Rahmenkante der Bühne) */
  stage: { w: number; h: number; clientW: number; clientH: number; scrollW: number; scrollH: number };
  modelQuad: Pt[];
  modelBox: { l: number; t: number; r: number; b: number };
  measuredBox: { l: number; t: number; r: number; b: number };
  boxOk: boolean;
  boxDiff: number;
  quadsApi: Pt[] | null;
  quadsOk: boolean | null;
  hits: HitCheck[];
  hitsOk: boolean;
  degenerate: boolean;
  tooThin: boolean;
  backVisible: boolean;
  backfaceHidden: boolean;
  backfaceSpecHidden: boolean;
  m33: number;
  overflowExpected: { w: number; h: number };
  overflowOk: boolean;
  overflowPerspDiff: number;
  cbModel: CB;
  cbMeasured: CB | null;
  pin: null | { measured: string; model: 'räumlich' | 'flach'; matches: 'räumlich' | 'flach' | 'beide' | 'keins'; quad: Pt[] };
  ok: boolean;
}

const rectOf = (pts: Pt[]) => ({
  l: Math.min(...pts.map((p) => p[0])),
  t: Math.min(...pts.map((p) => p[1])),
  r: Math.max(...pts.map((p) => p[0])),
  b: Math.max(...pts.map((p) => p[1])),
});
const rectDiff = (a: { l: number; t: number; r: number; b: number }, b: { l: number; t: number; r: number; b: number }) =>
  Math.max(Math.abs(a.l - b.l), Math.abs(a.t - b.t), Math.abs(a.r - b.r), Math.abs(a.b - b.b));

/** Vorzeichenbehaftete Fläche: positiv bei der Eckenfolge oben links, oben rechts, unten rechts, unten links (y nach unten) */
function signedArea(p: Pt[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

/** Kleinster Abstand eines Punkts zu den Kanten eines konvexen Vierecks, negativ wenn außerhalb */
function edgeDistance(p: Pt[], x: number, y: number): number {
  const dir = signedArea(p) >= 0 ? 1 : -1;
  let min = Infinity;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    // Kreuzprodukt: > 0, wenn der Punkt auf der Innenseite liegt
    const cross = ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / len;
    min = Math.min(min, dir * cross);
  }
  return min;
}

function analyze(doc: Document, s: State): Analysis | null {
  const win = doc.defaultView;
  const stage = doc.querySelector<HTMLElement>('[data-el="stage"]');
  const box = doc.querySelector<HTMLElement>('[data-el="box"]');
  const kid = doc.querySelector<HTMLElement>('[data-el="kid"]');
  const neighbor = doc.querySelector<HTMLElement>('[data-el="neighbor"]');
  if (!win || !stage || !box || !kid || !neighbor) return null;
  stage.scrollLeft = 0;
  stage.scrollTop = 0;
  const cs = win.getComputedStyle(box);

  // Referenzbox: border-box oder content-box (CSS Transforms 1, transform-box)
  const W = box.offsetWidth;
  const H = box.offsetHeight;
  const inset = s.refBox === 'content-box' ? BORDER + PAD : 0;
  const ref: Size = { w: W - 2 * inset, h: H - 2 * inset };
  const [otx, oty] = s.origin.split(' ');
  const ox = inset + resolveLen(otx, ref.w);
  const oy = inset + resolveLen(oty, ref.h);

  // 1. Nur die transform-Eigenschaft: das liefert getComputedStyle
  const fnsM = mulAll(...s.fns.map((f) => fnMatrix(f, ref)));
  const modelTransform = s.fns.length ? toCss(fnsM) : 'none';
  const measuredTransform = cs.transform;
  let measuredM: M4 | null = null;
  try {
    measuredM = measuredTransform === 'none' ? ident() : fromDom(new DOMMatrix(measuredTransform));
  } catch {
    measuredM = null;
  }
  const diff = measuredM ? matrixDiff(fnsM, measuredM) : Infinity;
  const matrixOk = s.fns.length === 0 ? measuredTransform === 'none' : diff <= 1;

  // transform-origin: Wert relativ zur Referenzbox (die Referenzbox verschiebt den Ursprung zusätzlich)
  const measuredOrigin = cs.transformOrigin;
  const mo = measuredOrigin.split(' ').map(parseFloat);
  const modelOrigin = `${n(ox - inset)}px ${n(oy - inset)}px`;
  const originOk = Math.abs(mo[0] - (ox - inset)) < 0.05 && Math.abs(mo[1] - (oy - inset)) < 0.05;
  // Gegenprobe: dieselben Werte, aber gegen die Border Box aufgelöst
  const fnsBorder = mulAll(...s.fns.map((f) => fnMatrix(f, { w: W, h: H })));
  const matrixIsBorderBox = !!measuredM && s.refBox === 'content-box' && matrixDiff(fnsBorder, measuredM) <= 1;
  const originIsBorderBox =
    s.refBox === 'content-box' && Math.abs(mo[0] - resolveLen(otx, W)) < 0.05 && Math.abs(mo[1] - resolveLen(oty, H)) < 0.05;

  // 2. Lokale Gesamtmatrix (CSS Transforms 2, Abschnitt 6)
  const local = mulAll(
    tr(ox, oy),
    indivTranslate(s.tr, ref),
    indivRotate(s.rot),
    indivScale(s.sc),
    fnsM,
    tr(-ox, -oy),
  );

  // 3. Bühne: Position, Perspektive des Elternelements, Lage der Box im Layout
  const sr = stage.getBoundingClientRect();
  let stagePersp = ident();
  if (s.stage3d && s.persp !== 'none') {
    const [px, py] = s.perspOrigin.split(' ');
    const pox = resolveLen(px, stage.offsetWidth);
    const poy = resolveLen(py, stage.offsetHeight);
    stagePersp = mulAll(tr(pox, poy), persp(parseFloat(s.persp)), tr(-pox, -poy));
  }
  const bx = stage.clientLeft + box.offsetLeft;
  const by = stage.clientTop + box.offsetTop;
  // in Bühnen-Koordinaten (Ursprung = Rahmenkante der Bühne)
  const acc = mulAll(stagePersp, tr(bx, by), local);
  const toStage = (x: number, y: number, z = 0): Pt => {
    const p = apply(acc, x, y, z);
    return [p[0], p[1]];
  };
  const corners: Pt[] = [toStage(0, 0), toStage(W, 0), toStage(W, H), toStage(0, H)];
  const modelBox = rectOf(corners);
  const br = box.getBoundingClientRect();
  const measuredBox = { l: br.left - sr.left, t: br.top - sr.top, r: br.right - sr.left, b: br.bottom - sr.top };
  const boxDiff = rectDiff(modelBox, measuredBox);
  const boxOk = boxDiff <= 1;

  // getBoxQuads gibt es laut MDN-Kompatibilitätsdaten nur in Firefox hinter einem Flag
  let quadsApi: Pt[] | null = null;
  let quadsOk: boolean | null = null;
  const withQuads = box as unknown as { getBoxQuads?: () => { p1: DOMPointReadOnly; p2: DOMPointReadOnly; p3: DOMPointReadOnly; p4: DOMPointReadOnly }[] };
  if (typeof withQuads.getBoxQuads === 'function') {
    try {
      const q = withQuads.getBoxQuads()[0];
      quadsApi = [q.p1, q.p2, q.p3, q.p4].map((p) => [p.x - sr.left, p.y - sr.top] as Pt);
      quadsOk = quadsApi.every((p, i) => Math.hypot(p[0] - corners[i][0], p[1] - corners[i][1]) <= 1);
    } catch {
      quadsApi = null;
    }
  }

  // 4. Treffer: elementsFromPoint knapp innerhalb jeder Ecke
  const m33 = acc[2][2];
  // Welche Seite sieht man? Laut Spezifikation: m33 < 0 heißt Rückseite (mit offener Frage, ob das reicht).
  // Geometrisch: Die projizierten Ecken laufen andersherum (gespiegelt), wenn die Rückseite zum Auge zeigt.
  const signed = signedArea(corners);
  const backVisible = signed < 0;
  const backfaceHidden = s.stage3d && s.backface === 'hidden' && backVisible;
  const backfaceSpecHidden = s.stage3d && s.backface === 'hidden' && m33 < 0;
  const degenerate = Math.abs(signed) < 60;
  const clip = {
    l: stage.clientLeft,
    t: stage.clientTop,
    r: stage.clientLeft + stage.clientWidth,
    b: stage.clientTop + stage.clientHeight,
  };
  const vw = doc.documentElement.clientWidth;
  const vh = doc.documentElement.clientHeight;
  const hits: HitCheck[] = [];
  if (!degenerate) {
    for (let i = 0; i < 4; i++) {
      // Prüfpunkt: 5px entlang beider anliegender Kanten nach innen
      const [x0, y0] = corners[i];
      const [xa, ya] = corners[(i + 1) % 4];
      const [xb, yb] = corners[(i + 3) % 4];
      const la = Math.hypot(xa - x0, ya - y0) || 1;
      const lb = Math.hypot(xb - x0, yb - y0) || 1;
      const x = x0 + ((xa - x0) / la) * 5 + ((xb - x0) / lb) * 5;
      const y = y0 + ((ya - y0) / la) * 5 + ((yb - y0) / lb) * 5;
      // Zu schmale Stellen (Box fast hochkant) überspringen: Punkt muss 1,5px innerhalb liegen
      if (edgeDistance(corners, x, y) < 1.5) continue;
      const vx = Math.round(sr.left + x);
      const vy = Math.round(sr.top + y);
      const inStage = x > clip.l && x < clip.r && y > clip.t && y < clip.b;
      const inView = vx >= 0 && vy >= 0 && vx < vw && vy < vh;
      const expected = inStage && inView && !backfaceHidden;
      const reason = !inStage || !inView ? 'außerhalb der Bühne (abgeschnitten)' : backfaceHidden ? 'Rückseite zeigt nach vorn, versteckt' : 'auf der Box';
      const measured = inView ? doc.elementsFromPoint(vx, vy).includes(box) : false;
      hits.push({ x: x, y: y, expected, measured, reason });
    }
  }
  const hitsOk = hits.every((h) => h.expected === h.measured);
  const tooThin = !degenerate && hits.length === 0;

  // 5. Layout bleibt: offset*-Werte ignorieren laut CSSOM View alle Transforms
  const offset = { left: box.offsetLeft, top: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight };
  const offsetOk = offset.left === STAGE_LEFT && offset.top === STAGE_TOP && offset.width === BOX_W && offset.height === BOX_H;
  const neighborTop = neighbor.offsetTop;
  const neighborOk = neighborTop === STAGE_TOP + BOX_H + 16;

  // 6. Scrollbarer Überlauf: die transformierte Box zählt mit (nur nach rechts und unten)
  const pinQuad = (preserve: boolean): Pt[] | null => {
    const pin = doc.querySelector<HTMLElement>('[data-el="pin"]');
    if (!pin) return null;
    const px = box.clientLeft + pin.offsetLeft;
    const py = box.clientTop + pin.offsetTop;
    const m = mulAll(acc, tr(px, py), preserve ? tr(0, 0, PIN_Z) : ident());
    return [apply(m, 0, 0), apply(m, PIN, 0), apply(m, PIN, PIN), apply(m, 0, PIN)].map((p) => [p[0], p[1]] as Pt);
  };
  const overflowExpected = {
    w: Math.max(stage.clientWidth, Math.floor(modelBox.r - stage.clientLeft)),
    h: Math.max(stage.clientHeight, Math.floor(modelBox.b - stage.clientTop)),
  };
  // Mit perspective an der Bühne (einem Scroll-Container) rechnet Chrome den Scrollbereich um einige px
  // anders als die sichtbare Hülle (gemessen, Ursache nicht spezifiziert). Dann nur grob prüfen.
  const perspActive = s.stage3d && s.persp !== 'none';
  const overflowTol = perspActive ? 10 : 1;
  const overflowOk = stage.scrollWidth >= overflowExpected.w - overflowTol && stage.scrollHeight >= overflowExpected.h - overflowTol;
  const overflowPerspDiff =
    perspActive && stage.scrollWidth > stage.clientWidth ? Math.round(stage.scrollWidth - (modelBox.r - stage.clientLeft)) : 0;

  // 7. Containing Block des fixed-Kinds
  const boxMakesCb =
    s.fns.length > 0 ||
    s.tr !== 'none' ||
    s.rot !== 'none' ||
    s.sc !== 'none' ||
    (s.stage3d && s.style3d === 'preserve-3d') ||
    (s.stage3d && s.group === 'filter');
  const cbModel: CB = boxMakesCb ? 'box' : s.stage3d && s.persp !== 'none' ? 'stage' : 'viewport';
  const kr = kid.getBoundingClientRect();
  const kidRect = { l: kr.left - sr.left, t: kr.top - sr.top, r: kr.right - sr.left, b: kr.bottom - sr.top };
  // top: 40 %; left: 40 % vom Containing Block, dann die Ecken abbilden (bei der Box mit ihrer Matrix).
  // Ecken statt Mitte: Eine perspektivische Abbildung erhält keine Mittelpunkte.
  const kidAt = (x: number, y: number, map: (x: number, y: number) => Pt) =>
    rectOf([map(x, y), map(x + KID_W, y), map(x + KID_W, y + KID_H), map(x, y + KID_H)]);
  const same = (x: number, y: number): Pt => [x, y];
  const candidates: Record<CB, { l: number; t: number; r: number; b: number }> = {
    box: kidAt(box.clientLeft + 0.4 * box.clientWidth, box.clientTop + 0.4 * box.clientHeight, (x, y) => toStage(x, y)),
    stage: kidAt(stage.clientLeft + 0.4 * stage.clientWidth, stage.clientTop + 0.4 * stage.clientHeight, same),
    viewport: kidAt(0.4 * vw - sr.left, 0.4 * vh - sr.top, same),
  };
  let cbMeasured: CB | null = null;
  for (const k of ['box', 'stage', 'viewport'] as CB[]) {
    if (rectDiff(candidates[k], kidRect) <= 1.5) {
      cbMeasured = k;
      break;
    }
  }

  // 8. 3D: Pin mit translateZ(40px) – räumlich oder flach gedrückt?
  let pin: Analysis['pin'] = null;
  const pinEl = doc.querySelector<HTMLElement>('[data-el="pin"]');
  if (pinEl) {
    const q3 = pinQuad(true)!;
    const qf = pinQuad(false)!;
    const pr = pinEl.getBoundingClientRect();
    const pm = { l: pr.left - sr.left, t: pr.top - sr.top, r: pr.right - sr.left, b: pr.bottom - sr.top };
    const d3 = rectDiff(rectOf(q3), pm);
    const dF = rectDiff(rectOf(qf), pm);
    const model: 'räumlich' | 'flach' = s.style3d === 'preserve-3d' && s.group === 'none' ? 'räumlich' : 'flach';
    const matches = d3 <= 1 && dF <= 1 ? 'beide' : d3 <= 1 ? 'räumlich' : dF <= 1 ? 'flach' : 'keins';
    pin = {
      measured: `${n(pm.r - pm.l, 1)} × ${n(pm.b - pm.t, 1)} px`,
      model,
      matches,
      quad: model === 'räumlich' ? q3 : qf,
    };
  }

  const css = doc.getElementById('pg-css')?.textContent ?? '';
  const pinOk = !pin || pin.matches === 'beide' || pin.matches === pin.model;
  return {
    css,
    measuredTransform,
    modelTransform,
    matrixOk,
    matrixDiff: diff,
    indiv: { translate: cs.translate, rotate: cs.rotate, scale: cs.scale },
    measuredOrigin,
    modelOrigin,
    originOk,
    matrixIsBorderBox,
    originIsBorderBox,
    offset,
    offsetOk,
    neighborTop,
    neighborOk,
    stage: {
      w: stage.offsetWidth,
      h: stage.offsetHeight,
      clientW: stage.clientWidth,
      clientH: stage.clientHeight,
      scrollW: stage.scrollWidth,
      scrollH: stage.scrollHeight,
    },
    modelQuad: corners,
    modelBox,
    measuredBox,
    boxOk,
    boxDiff,
    quadsApi,
    quadsOk,
    hits,
    hitsOk,
    degenerate,
    tooThin,
    backVisible,
    backfaceHidden,
    backfaceSpecHidden,
    m33,
    overflowExpected,
    overflowOk,
    overflowPerspDiff,
    cbModel,
    cbMeasured,
    pin,
    ok: matrixOk && originOk && boxOk && hitsOk && offsetOk && neighborOk && overflowOk && cbMeasured === cbModel && pinOk && quadsOk !== false,
  };
}

/* ------------------------------------------------------------------ */
/* Darstellung                                                         */
/* ------------------------------------------------------------------ */

const CB_NAMES: Record<CB, string> = { box: 'die Box', stage: 'die Bühne', viewport: 'der Viewport' };
const CB_DAT: Record<CB, string> = { box: 'der Box', stage: 'der Bühne', viewport: 'dem Viewport' };

function MeasureFigure({ an }: { an: Analysis }) {
  const id = useId();
  const { stage } = an;
  const pts = (q: Pt[]) => q.map((p) => `${n(p[0], 1)},${n(p[1], 1)}`).join(' ');
  const mb = an.measuredBox;
  const hitCount = an.hits.filter((h) => h.measured).length;
  return (
    <figure className="tf-fig" aria-labelledby={`${id}-c`}>
      <svg viewBox={`-10 -10 ${stage.w + 20} ${stage.h + 20}`} className="tf-fig-svg" role="img" aria-labelledby={`${id}-t`}>
        <title id={`${id}-t`}>
          {`Messbild der Bühne. Gestrichelt grau: Layout-Position der Box. Magenta: selbst berechnete Ecken. Blau gestrichelt: getBoundingClientRect. Punkte: Trefferprüfung, ${hitCount} von ${an.hits.length} Ecken treffen die Box.`}
        </title>
        <rect x="0" y="0" width={stage.w} height={stage.h} className="tf-fig-stage" />
        <rect x={STAGE_LEFT} y={STAGE_TOP} width={BOX_W} height={BOX_H} className="tf-fig-ghost" />
        <polygon points={pts(an.modelQuad)} className="tf-fig-model" />
        {an.pin && <polygon points={pts(an.pin.quad)} className="tf-fig-pin" />}
        <rect x={mb.l} y={mb.t} width={Math.max(0, mb.r - mb.l)} height={Math.max(0, mb.b - mb.t)} className="tf-fig-bbox" />
        {an.hits.map((h, i) =>
          h.measured ? (
            <circle key={i} cx={h.x} cy={h.y} r="4.5" className={h.expected ? 'tf-fig-hit' : 'tf-fig-bad'} />
          ) : (
            <g key={i} className={h.expected ? 'tf-fig-bad' : 'tf-fig-miss'}>
              <line x1={h.x - 4} y1={h.y - 4} x2={h.x + 4} y2={h.y + 4} />
              <line x1={h.x - 4} y1={h.y + 4} x2={h.x + 4} y2={h.y - 4} />
            </g>
          ),
        )}
      </svg>
      <figcaption id={`${id}-c`} className="tf-fig-cap">
        <span className="tf-key tf-key-ghost">Layout-Position</span>
        <span className="tf-key tf-key-model">eigene Rechnung</span>
        <span className="tf-key tf-key-bbox">getBoundingClientRect</span>
        <span className="tf-key tf-key-hit">Treffer</span>
        <span className="tf-key tf-key-miss">kein Treffer</span>
      </figcaption>
    </figure>
  );
}

/** Schritte, die ein Punkt der Box durchläuft (von rechts nach links in der Formel) */
function pointSteps(s: State): string[] {
  const steps: string[] = [];
  const o = s.origin === '50% 50%' ? 'die Mitte' : s.origin;
  steps.push(`Ursprung auf ${o} legen (−transform-origin)`);
  for (let i = s.fns.length - 1; i >= 0; i--) steps.push(fnCss(s.fns[i]));
  if (s.sc !== 'none') steps.push(`scale: ${s.sc}`);
  if (s.rot !== 'none') steps.push(`rotate: ${s.rot}`);
  if (s.tr !== 'none') steps.push(`translate: ${s.tr}`);
  steps.push('Ursprung zurückschieben (+transform-origin)');
  return steps;
}

function FnRow({
  f,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  f: Fn;
  index: number;
  count: number;
  onChange: (f: Fn) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const selId = useId();
  const nr = `${index + 1}.`;
  const sliders: ReactNode[] = [];
  const set = (k: 'a' | 'b') => (v: number) => onChange({ ...f, [k]: v });
  switch (f.type) {
    case 'translate': {
      const max = f.unit === '%' ? 100 : 150;
      sliders.push(<Slider key="a" label={`${nr} x`} value={f.a} min={-max} max={max} step={f.unit === '%' ? 5 : 5} unit={f.unit} onChange={set('a')} />);
      sliders.push(<Slider key="b" label={`${nr} y`} value={f.b} min={-max} max={max} step={5} unit={f.unit} onChange={set('b')} />);
      break;
    }
    case 'scale':
      sliders.push(<Slider key="a" label={`${nr} x`} value={f.a} min={0.2} max={2} step={0.1} onChange={(v) => onChange({ ...f, a: Number(v.toFixed(1)) })} />);
      sliders.push(<Slider key="b" label={`${nr} y`} value={f.b} min={0.2} max={2} step={0.1} onChange={(v) => onChange({ ...f, b: Number(v.toFixed(1)) })} />);
      break;
    case 'translateZ':
      sliders.push(<Slider key="a" label={`${nr} z`} value={f.a} min={-150} max={150} step={10} unit="px" onChange={set('a')} />);
      break;
    case 'perspective':
      sliders.push(<Slider key="a" label={`${nr} d`} value={f.a} min={50} max={1000} step={25} unit="px" onChange={set('a')} />);
      break;
    case 'skewX':
    case 'skewY':
      sliders.push(<Slider key="a" label={`${nr} Winkel`} value={f.a} min={-60} max={60} step={5} unit="deg" onChange={set('a')} />);
      break;
    default:
      sliders.push(<Slider key="a" label={`${nr} Winkel`} value={f.a} min={-180} max={180} step={5} unit="deg" onChange={set('a')} />);
  }
  return (
    <li className="tf-fn" data-fn-id={f.id}>
      <div className="tf-fn-head">
        <span className="tf-fn-num" aria-hidden="true">
          {nr}
        </span>
        <label htmlFor={selId} className="sr-only">
          Funktion {index + 1}
        </label>
        <select
          id={selId}
          className="pg-select tf-fn-select"
          value={f.type}
          onChange={(e) => {
            const t = e.target.value as FnType;
            onChange({ ...f, type: t, a: FN_DEFAULTS[t].a, b: FN_DEFAULTS[t].b, unit: 'px' });
          }}
        >
          <optgroup label="2D">
            {TYPES_2D.map((t) => (
              <option key={t} value={t}>
                {FN_LABELS[t]}
              </option>
            ))}
          </optgroup>
          <optgroup label="3D">
            {TYPES_3D.map((t) => (
              <option key={t} value={t}>
                {FN_LABELS[t]}
              </option>
            ))}
          </optgroup>
        </select>
        <div className="tf-fn-btns">
          <button type="button" className="tf-icon-btn" data-act="up" disabled={index === 0} aria-label={`Funktion ${index + 1} (${f.type}) nach vorn`} onClick={() => onMove(-1)}>
            ↑
          </button>
          <button
            type="button"
            className="tf-icon-btn"
            data-act="down"
            disabled={index === count - 1}
            aria-label={`Funktion ${index + 1} (${f.type}) nach hinten`}
            onClick={() => onMove(1)}
          >
            ↓
          </button>
          <button type="button" className="tf-icon-btn" data-act="remove" aria-label={`Funktion ${index + 1} (${f.type}) entfernen`} onClick={onRemove}>
            ✕
          </button>
        </div>
      </div>
      {f.type === 'translate' && (
        <div className="tf-unit" role="group" aria-label={`Einheit für Funktion ${index + 1}`}>
          {(['px', '%'] as Unit[]).map((u) => (
            <label key={u} className="tf-unit-opt">
              <input
                type="radio"
                name={`${selId}-unit`}
                checked={f.unit === u}
                onChange={() => onChange({ ...f, unit: u, a: u === '%' ? 50 : 60, b: u === '%' ? 0 : 0 })}
              />
              <span>{u}</span>
            </label>
          ))}
        </div>
      )}
      <div className="tf-fn-sliders">{sliders}</div>
    </li>
  );
}

/** Playground: Reihenfolge, Ursprung, Einzeleigenschaften und 3D – gemessen statt geglaubt */
export default function TransformPlayground() {
  const [s, setS] = useState<State>(START);
  const [an, setAn] = useState<Analysis | null>(null);
  const [addType, setAddType] = useState<FnType>('scale');
  const [status, setStatus] = useState('');
  const docRef = useRef<Document | null>(null);
  const sRef = useRef(s);
  sRef.current = s;
  const listRef = useRef<HTMLOListElement>(null);
  const addRef = useRef<HTMLSelectElement>(null);
  const pendingFocus = useRef<{ id: number; act: 'up' | 'down' } | 'add' | null>(null);
  const addId = useId();

  const css = buildCss(s);
  const html = buildHtml(s);
  const fullCss = `${BASE_CSS}\n${css}`;

  const measure = useCallback(() => {
    const doc = docRef.current;
    if (!doc) return;
    setAn(analyze(doc, sRef.current));
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      measure();
    },
    [measure],
  );

  // Breite ändert sich (Fenster, Handy drehen): nach 60 und 300 ms neu messen
  useEffect(() => {
    let t1: number | undefined;
    let t2: number | undefined;
    const onResize = () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      t1 = window.setTimeout(measure, 60);
      t2 = window.setTimeout(measure, 300);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [measure]);

  // Fokus nach Verschieben oder Entfernen wiederherstellen
  useEffect(() => {
    const p = pendingFocus.current;
    if (!p) return;
    pendingFocus.current = null;
    if (p === 'add') {
      addRef.current?.focus();
      return;
    }
    const row = listRef.current?.querySelector<HTMLElement>(`[data-fn-id="${p.id}"]`);
    const btn = row?.querySelector<HTMLButtonElement>(`[data-act="${p.act}"]`);
    const other = row?.querySelector<HTMLButtonElement>(`[data-act="${p.act === 'up' ? 'down' : 'up'}"]`);
    (btn && !btn.disabled ? btn : other && !other.disabled ? other : row?.querySelector<HTMLSelectElement>('select'))?.focus();
  }, [s.fns]);

  const updateFn = (i: number, f: Fn) => setS((p) => ({ ...p, fns: p.fns.map((x, j) => (j === i ? f : x)) }));
  const moveFn = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= s.fns.length) return;
    const f = s.fns[i];
    pendingFocus.current = { id: f.id, act: dir === -1 ? 'up' : 'down' };
    setS((p) => {
      const fns = [...p.fns];
      [fns[i], fns[j]] = [fns[j], fns[i]];
      return { ...p, fns };
    });
    setStatus(`${f.type} ist jetzt an Position ${j + 1}.`);
  };
  const removeFn = (i: number) => {
    const f = s.fns[i];
    pendingFocus.current = 'add';
    setS((p) => ({ ...p, fns: p.fns.filter((_, j) => j !== i) }));
    setStatus(`${f.type} entfernt. Noch ${s.fns.length - 1} Funktionen.`);
  };
  const addFn = () => {
    if (s.fns.length >= MAX_FNS) return;
    setS((p) => ({ ...p, fns: [...p.fns, fn(addType)] }));
    setStatus(`${addType} als Funktion ${s.fns.length + 1} angehängt.`);
  };

  const fresh = an !== null && an.css === fullCss;
  const a = fresh ? an : null;

  const computed: ComputedValue[] = a
    ? [
        {
          label: 'getComputedStyle: transform',
          value: a.measuredTransform,
          hint: a.matrixOk ? 'gleich der eigenen Matrix-Multiplikation' : `eigene Rechnung: ${a.modelTransform}`,
        },
        {
          label: 'translate / rotate / scale',
          value: `${a.indiv.translate} / ${a.indiv.rotate} / ${a.indiv.scale}`,
          hint: 'eigene Eigenschaften, nicht in transform enthalten',
        },
        {
          label: 'transform-origin (berechnet)',
          value: a.measuredOrigin,
          hint: a.originOk ? 'relativ zur Referenzbox, wie berechnet' : `erwartet ${a.modelOrigin} (relativ zur Referenzbox)`,
        },
        {
          label: 'offsetLeft, offsetTop, offsetWidth × offsetHeight',
          value: `${a.offset.left}, ${a.offset.top}, ${a.offset.width} × ${a.offset.height}`,
          hint: a.offsetOk && a.neighborOk ? `unverändert; Nachbar offsetTop ${a.neighborTop}` : 'anders als die Layout-Position!',
        },
        {
          label: 'getBoundingClientRect (relativ zur Bühne)',
          value: `${n(a.measuredBox.l, 1)}, ${n(a.measuredBox.t, 1)} → ${n(a.measuredBox.r, 1)}, ${n(a.measuredBox.b, 1)}`,
          hint: a.boxOk ? 'gleich der Hülle der berechneten Ecken (±1px)' : `eigene Rechnung weicht um ${n(a.boxDiff, 1)}px ab`,
        },
        {
          label: 'getBoxQuads()',
          value: a.quadsApi ? (a.quadsOk ? 'Ecken stimmen' : 'Ecken weichen ab') : 'nicht verfügbar',
          hint: a.quadsApi ? 'Ecken direkt vom Browser' : 'laut MDN nur Firefox hinter Flag: Vergleich über getBoundingClientRect',
        },
        {
          label: 'Trefferprüfung an den Ecken',
          value:
            a.degenerate || a.tooThin ? 'Box steht hochkant, kein Prüfpunkt' : `${a.hits.filter((h) => h.measured).length} von ${a.hits.length} treffen`,
          hint: a.hitsOk ? 'elementsFromPoint wie erwartet' : 'weicht von der Erwartung ab',
        },
        {
          label: 'Scrollbereich der Bühne',
          value: `${a.stage.scrollW} × ${a.stage.scrollH} (sichtbar ${a.stage.clientW} × ${a.stage.clientH})`,
          hint: !a.overflowOk
            ? `erwartet mindestens ${a.overflowExpected.w} × ${a.overflowExpected.h}`
            : a.overflowPerspDiff !== 0
              ? `enthält die Box; mit perspective ${a.overflowPerspDiff > 0 ? '+' : ''}${a.overflowPerspDiff}px gegenüber der sichtbaren Hülle`
              : 'enthält die transformierte Box',
        },
        {
          label: 'Containing Block des fixed-Kinds',
          value: a.cbMeasured ? CB_NAMES[a.cbMeasured] : 'nicht eindeutig',
          hint: a.cbMeasured === a.cbModel ? 'aus der Position gemessen, wie erwartet' : `erwartet: ${CB_NAMES[a.cbModel]}`,
        },
        ...(s.stage3d
          ? [
              {
                label: 'm33 der Gesamtmatrix',
                value: n(a.m33, 3),
                hint: a.m33 < 0 ? 'negativ: laut Spezifikation Rückseite' : 'positiv: laut Spezifikation Vorderseite',
              },
              {
                label: 'Sichtbare Seite (Eckenfolge)',
                value: a.backVisible ? 'Rückseite' : 'Vorderseite',
                hint: (a.m33 < 0) === a.backVisible ? 'passt zu m33' : 'anders als m33: Perspektive von der Seite',
              },
            ]
          : []),
        ...(a.pin
          ? [
              {
                label: 'Pin (translateZ 40px) gemessen',
                value: a.pin.measured,
                hint:
                  a.pin.matches === 'beide'
                    ? 'räumlich und flach gleich: Box in 3D drehen'
                    : a.pin.matches === 'keins'
                      ? 'passt zu keinem Modell'
                      : `passt zu: ${a.pin.matches}`,
              },
            ]
          : []),
      ]
    : [];

  const steps = pointSteps(s);
  const mismatches: string[] = [];
  if (a) {
    if (!a.matrixOk)
      mismatches.push(
        `Matrix: gemessen ${a.measuredTransform}, eigene Rechnung ${a.modelTransform}.` +
          (a.matrixIsBorderBox && a.boxOk
            ? ' getComputedStyle hat die Prozent gegen die Border Box aufgelöst. Gezeichnet wird aber mit der Content Box: getBoundingClientRect passt zur eigenen Rechnung.'
            : ''),
      );
    if (!a.originOk)
      mismatches.push(
        `transform-origin: gemessen ${a.measuredOrigin}, erwartet ${a.modelOrigin} relativ zur Content Box.` +
          (a.originIsBorderBox && a.boxOk ? ' getComputedStyle rechnet mit der Border Box, gezeichnet wird mit der Content Box.' : ''),
      );
    if (!a.boxOk) mismatches.push(`Bounding Box weicht um ${n(a.boxDiff, 1)}px von den berechneten Ecken ab.`);
    if (a.quadsOk === false) mismatches.push('getBoxQuads liefert andere Ecken als die eigene Rechnung.');
    if (!a.offsetOk || !a.neighborOk) mismatches.push('offset*-Werte oder der Nachbar haben sich verschoben.');
    if (!a.hitsOk)
      a.hits
        .filter((h) => h.expected !== h.measured)
        .forEach((h) => mismatches.push(`Ecke (${n(h.x, 0)}, ${n(h.y, 0)}): erwartet ${h.expected ? 'Treffer' : 'kein Treffer'} (${h.reason}), gemessen ${h.measured ? 'Treffer' : 'kein Treffer'}.`));
    if (!a.overflowOk) mismatches.push('Der Scrollbereich der Bühne ist kleiner als die transformierte Box.');
    if (a.cbMeasured !== a.cbModel)
      mismatches.push(`Containing Block: erwartet ${CB_NAMES[a.cbModel]}, gemessen ${a.cbMeasured ? CB_NAMES[a.cbMeasured] : 'keiner der drei'}.`);
    if (a.pin && a.pin.matches !== 'beide' && a.pin.matches !== a.pin.model)
      mismatches.push(`Pin: Modell sagt ${a.pin.model}, gemessen passt ${a.pin.matches}.`);
  }

  const result = a ? (
    <div className="tf-result" data-ok={a.ok ? 'true' : 'false'}>
      <p>
        <strong>Reihenfolge:</strong> Der Browser multipliziert die Matrizen von links nach rechts. Ein Punkt der Box durchläuft sie deshalb von
        rechts nach links:
      </p>
      <ol className="tf-steps">
        {steps.map((t, i) => (
          <li key={i}>
            <code>{t}</code>
          </li>
        ))}
      </ol>
      {(s.tr !== 'none' || s.rot !== 'none' || s.sc !== 'none') && (
        <p>
          Die Einzeleigenschaften stehen in der Formel immer <strong>vor</strong> <code>transform</code>, in der festen Reihenfolge{' '}
          <code>translate</code>, <code>rotate</code>, <code>scale</code>. Auf den Punkt wirken sie also nach allen Funktionen in{' '}
          <code>transform</code>. Die Reihenfolge im CSS spielt keine Rolle.
        </p>
      )}
      <p>
        <strong>Layout:</strong> {a.offsetOk && a.neighborOk ? 'Die Box belegt im Layout weiter ihren alten Platz (gestrichelt). Der Nachbar rückt nicht nach.' : 'Achtung: Layout-Werte haben sich verändert.'}{' '}
        Das fixed-Kind richtet sich nach <strong>{a.cbMeasured ? CB_DAT[a.cbMeasured] : '?'}</strong>
        {a.cbMeasured === 'box' ? ': Die Box bildet einen Containing Block und nimmt es mit.' : a.cbMeasured === 'stage' ? ': perspective an der Bühne bildet einen Containing Block.' : '.'}
      </p>
      {s.stage3d && (
        <p>
          <strong>3D:</strong>{' '}
          {s.style3d === 'preserve-3d' && s.group !== 'none'
            ? `transform-style ist berechnet preserve-3d, ${GROUP_CSS[s.group as Exclude<Group, 'none'>]} erzwingt aber laut Spezifikation flat. `
            : s.style3d === 'preserve-3d'
              ? 'Die Box teilt ihren 3D-Raum mit dem Pin. '
              : 'Mit flat wird der Pin in die Ebene der Box gedrückt. '}
          {a.pin && a.pin.matches !== 'beide' && a.pin.matches !== 'keins' && <>Gemessen: Der Pin ist {a.pin.matches}. </>}
          {s.backface === 'hidden' &&
            (a.backfaceHidden ? 'Die Rückseite zeigt nach vorn, die Box ist versteckt.' : 'Die Vorderseite zeigt nach vorn, backface-visibility wirkt noch nicht.')}
          {s.backface === 'hidden' && a.backfaceHidden !== a.backfaceSpecHidden && (
            <>
              {' '}
              Achtung: m33 ist hier {a.m33 < 0 ? 'negativ' : 'positiv'}. Durch die Perspektive von der Seite siehst du trotzdem die{' '}
              {a.backVisible ? 'Rückseite' : 'Vorderseite'}. Die Spezifikation nennt m33 als Regel und hält offen, ob das reicht.
            </>
          )}
        </p>
      )}
      {mismatches.length > 0 ? (
        <div className="tf-warn" role="status">
          <p>Eigene Rechnung und Messung im Browser weichen ab. Die Messung gilt:</p>
          <ul>
            {mismatches.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="tf-ok">Alle Messungen stimmen mit der eigenen Rechnung überein.</p>
      )}
    </div>
  ) : (
    <p className="tf-result" data-ok="pending">
      Wird gemessen …
    </p>
  );

  return (
    <Playground
      title="Transform-Labor: Reihenfolge, Ursprung, 3D"
      task={
        <p>
          Stell die Transform-Funktionen um, ändere den Ursprung und schalte die 3D-Bühne ein. Der Playground rechnet die Matrix selbst aus und
          vergleicht sie mit dem, was dein Browser misst: <code>getComputedStyle</code>, <code>getBoundingClientRect</code>, Treffer mit{' '}
          <code>elementsFromPoint</code>, Scrollbereich und Containing Block.
        </p>
      }
      onReset={() => {
        setS(START);
        setStatus('Zurückgesetzt.');
      }}
      controls={
        <>
          <div className="tf-presets" role="group" aria-label="Beispiele">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="tf-btn"
                onClick={() => {
                  setS(p.make());
                  setStatus(`Beispiel geladen: ${p.label}.`);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <fieldset className="tf-fieldset">
            <legend className="tf-legend">
              <code>transform</code>: Funktionen von links nach rechts
            </legend>
            {s.fns.length === 0 ? (
              <p className="tf-empty">Keine Funktion: transform ist none.</p>
            ) : (
              <ol className="tf-fn-list" ref={listRef}>
                {s.fns.map((f, i) => (
                  <FnRow
                    key={f.id}
                    f={f}
                    index={i}
                    count={s.fns.length}
                    onChange={(nf) => updateFn(i, nf)}
                    onMove={(d) => moveFn(i, d)}
                    onRemove={() => removeFn(i)}
                  />
                ))}
              </ol>
            )}
            <div className="tf-add">
              <label htmlFor={addId} className="pg-field-head">
                Funktion anhängen
              </label>
              <div className="tf-add-row">
                <select id={addId} ref={addRef} className="pg-select" value={addType} onChange={(e) => setAddType(e.target.value as FnType)}>
                  {[...TYPES_2D, ...TYPES_3D].map((t) => (
                    <option key={t} value={t}>
                      {FN_LABELS[t]}
                    </option>
                  ))}
                </select>
                <button type="button" className="tf-btn tf-btn-add" onClick={addFn} disabled={s.fns.length >= MAX_FNS}>
                  Anhängen
                </button>
              </div>
            </div>
            <p className="sr-only" role="status">
              {status}
            </p>
          </fieldset>
          <fieldset className="tf-fieldset">
            <legend className="tf-legend">Ursprung und Referenzbox</legend>
            <Select label="transform-origin" value={s.origin} options={ORIGIN_OPTIONS} onChange={(v) => setS((p) => ({ ...p, origin: v }))} />
            <Select label="transform-box" value={s.refBox} options={REFBOX_OPTIONS} onChange={(v) => setS((p) => ({ ...p, refBox: v }))} />
          </fieldset>
          <fieldset className="tf-fieldset">
            <legend className="tf-legend">Einzeleigenschaften</legend>
            <Select label="translate" value={s.tr} options={TR_OPTIONS} onChange={(v) => setS((p) => ({ ...p, tr: v }))} />
            <Select label="rotate" value={s.rot} options={ROT_OPTIONS} onChange={(v) => setS((p) => ({ ...p, rot: v }))} />
            <Select label="scale" value={s.sc} options={SC_OPTIONS} onChange={(v) => setS((p) => ({ ...p, sc: v }))} />
          </fieldset>
          <fieldset className="tf-fieldset">
            <legend className="tf-legend">3D</legend>
            <Toggle
              label="3D-Bühne"
              hint="perspective an der Bühne, Pin mit translateZ(40px) in der Box"
              checked={s.stage3d}
              onChange={(v) => setS((p) => ({ ...p, stage3d: v }))}
            />
            {s.stage3d && (
              <>
                <Select label="perspective (Bühne)" value={s.persp} options={PERSP_OPTIONS} onChange={(v) => setS((p) => ({ ...p, persp: v }))} />
                <Select
                  label="perspective-origin (Bühne)"
                  value={s.perspOrigin}
                  options={PERSP_ORIGIN_OPTIONS}
                  onChange={(v) => setS((p) => ({ ...p, perspOrigin: v }))}
                />
                <Select label="transform-style (Box)" value={s.style3d} options={STYLE3D_OPTIONS} onChange={(v) => setS((p) => ({ ...p, style3d: v }))} />
                <Select label="Weitere Eigenschaft (Box)" value={s.group} options={GROUP_OPTIONS} onChange={(v) => setS((p) => ({ ...p, group: v }))} />
                <Select
                  label="backface-visibility (Box)"
                  value={s.backface}
                  options={BACKFACE_OPTIONS}
                  onChange={(v) => setS((p) => ({ ...p, backface: v }))}
                />
              </>
            )}
          </fieldset>
        </>
      }
      preview={<LivePreview title="Vorschau: Transformationen" html={html} css={fullCss} minHeight={312} onRender={onRender} />}
      aside={a ? <MeasureFigure an={a} /> : null}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css, label: 'Aktuelles CSS (ohne Grundstil)' },
        { lang: 'html', code: html },
      ]}
      note="Die Matrix rechnet der Playground selbst nach den Formeln aus CSS Transforms 1 und 2 (eigene 4×4-Multiplikation) und vergleicht sie mit getComputedStyle. Ecken und Hülle kommen aus derselben Rechnung inklusive perspective der Bühne. Gemessen werden getBoundingClientRect, elementsFromPoint je 5px entlang beider Kanten innerhalb jeder Ecke, scrollWidth/scrollHeight und die Lage des fixed-Kinds. Vereinfacht: keine Rundung auf Gerätepixel, Treffer nur an vier Punkten."
    />
  );
}
