'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/filter-clip-path.css';

// Effekt-Labor: Filterkette (Reihenfolge änderbar), clip-path und Maske an einem Element in der Vorschau.
// Gemessen werden: berechnete Werte (getComputedStyle im iframe), die Border-Box mit und ohne Effekte,
// Treffer per elementFromPoint an festen Prüfpunkten und Pixel aus einem Abbild (SVG mit foreignObject → Canvas).
// Selbst berechnet werden: ob ein Prüfpunkt in der Clip-Form liegt, die Farben der Filterkette und die Maskenwerte.
// Alle Eingaben kommen aus Reglern, nie aus Freitext.

/* ---------- Filterkette ---------- */

type FnName = 'blur' | 'brightness' | 'contrast' | 'grayscale' | 'hue-rotate' | 'invert' | 'opacity' | 'saturate' | 'sepia' | 'drop-shadow' | 'url';
interface FnItem {
  id: number;
  fn: FnName;
  v: number;
}

const FNS: Record<FnName, { min: number; max: number; step: number; def: number; unit: string; label: string }> = {
  blur: { min: 0, max: 6, step: 0.5, def: 2, unit: 'px', label: 'Standardabweichung' },
  brightness: { min: 0, max: 2, step: 0.05, def: 0.5, unit: '', label: 'Faktor' },
  contrast: { min: 0, max: 2, step: 0.05, def: 1.5, unit: '', label: 'Faktor' },
  grayscale: { min: 0, max: 1, step: 0.05, def: 1, unit: '', label: 'Anteil' },
  'hue-rotate': { min: 0, max: 360, step: 15, def: 90, unit: 'deg', label: 'Winkel' },
  invert: { min: 0, max: 1, step: 0.05, def: 1, unit: '', label: 'Anteil' },
  opacity: { min: 0, max: 1, step: 0.05, def: 0.5, unit: '', label: 'Anteil' },
  saturate: { min: 0, max: 3, step: 0.1, def: 2, unit: '', label: 'Faktor' },
  sepia: { min: 0, max: 1, step: 0.05, def: 1, unit: '', label: 'Anteil' },
  'drop-shadow': { min: 0, max: 12, step: 1, def: 6, unit: 'px', label: 'Versatz x und y' },
  url: { min: 0, max: 0, step: 1, def: 0, unit: '', label: '' },
};
const FN_ORDER: FnName[] = ['blur', 'brightness', 'contrast', 'grayscale', 'hue-rotate', 'invert', 'opacity', 'saturate', 'sepia', 'drop-shadow', 'url'];
const MAX_CHAIN = 6;

const r2 = (n: number) => Math.round(n * 100) / 100;

function fnCss(it: FnItem): string {
  const v = r2(it.v);
  switch (it.fn) {
    case 'blur':
      return `blur(${v}px)`;
    case 'hue-rotate':
      return `hue-rotate(${v}deg)`;
    case 'drop-shadow':
      return `drop-shadow(${v}px ${v}px 3px rgb(30 18 38 / 0.6))`;
    case 'url':
      return 'url(#fcp-grau)';
    default:
      return `${it.fn}(${v})`;
  }
}
const chainCss = (chain: FnItem[]) => (chain.length ? chain.map(fnCss).join(' ') : 'none');

const CHAIN_PRESETS: { value: string; label: string; chain: [FnName, number][] }[] = [
  { value: 'order-a', label: 'invert(1) brightness(0.5)', chain: [['invert', 1], ['brightness', 0.5]] },
  { value: 'order-b', label: 'brightness(0.5) invert(1)', chain: [['brightness', 0.5], ['invert', 1]] },
  { value: 'clamp', label: 'brightness(2) brightness(0.5): Kappung', chain: [['brightness', 2], ['brightness', 0.5]] },
  { value: 'gray-sepia', label: 'grayscale(1) sepia(1)', chain: [['grayscale', 1], ['sepia', 1]] },
  { value: 'sepia-gray', label: 'sepia(1) grayscale(1)', chain: [['sepia', 1], ['grayscale', 1]] },
  { value: 'gray', label: 'grayscale(1): Filterfunktion, sRGB', chain: [['grayscale', 1]] },
  { value: 'svg', label: 'url(#fcp-grau): SVG-Filter, linearRGB', chain: [['url', 0]] },
  { value: 'svg-then', label: 'url(#fcp-grau) brightness(0.5)', chain: [['url', 0], ['brightness', 0.5]] },
  { value: 'shadow', label: 'opacity(0.5) drop-shadow(6px …)', chain: [['opacity', 0.5], ['drop-shadow', 6]] },
  { value: 'neutral', label: 'blur(0): unsichtbar, aber nicht none', chain: [['blur', 0]] },
  { value: 'none', label: 'leer (none)', chain: [] },
];

/* ---------- Farben: Filterkette nach Filter Effects 1, Abschnitt 13.1 ---------- */

type C4 = [number, number, number, number];
const cl = (x: number) => Math.max(0, Math.min(1, x));
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLin = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function mat(c: C4, m: number[]): C4 {
  return [cl(m[0] * c[0] + m[1] * c[1] + m[2] * c[2]), cl(m[3] * c[0] + m[4] * c[1] + m[5] * c[2]), cl(m[6] * c[0] + m[7] * c[1] + m[8] * c[2]), c[3]];
}
const satM = (s: number) => [
  0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
  0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
  0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
];
function hueM(deg: number) {
  const r = (deg * Math.PI) / 180;
  const co = Math.cos(r);
  const si = Math.sin(r);
  return [
    0.213 + co * 0.787 - si * 0.213, 0.715 - co * 0.715 - si * 0.715, 0.072 - co * 0.072 + si * 0.928,
    0.213 - co * 0.213 + si * 0.143, 0.715 + co * 0.285 + si * 0.14, 0.072 - co * 0.072 - si * 0.283,
    0.213 - co * 0.213 - si * 0.787, 0.715 - co * 0.715 + si * 0.715, 0.072 + co * 0.928 + si * 0.072,
  ];
}
const SHADOW: [number, number, number] = [30 / 255, 18 / 255, 38 / 255];

/** Ein Schritt der Kette auf eine einfarbige Fläche (Mitte eines Streifens). Farben nicht vormultipliziert, nach jedem Schritt auf 0..1 gekappt. */
function applyFn(c: C4, it: FnItem): C4 {
  const a = it.v;
  switch (it.fn) {
    case 'grayscale': {
      const s = 1 - Math.min(1, a);
      return mat(c, [0.2126 + 0.7874 * s, 0.7152 - 0.7152 * s, 0.0722 - 0.0722 * s, 0.2126 - 0.2126 * s, 0.7152 + 0.2848 * s, 0.0722 - 0.0722 * s, 0.2126 - 0.2126 * s, 0.7152 - 0.7152 * s, 0.0722 + 0.9278 * s]);
    }
    case 'sepia': {
      const s = 1 - Math.min(1, a);
      return mat(c, [0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s, 0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s, 0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s]);
    }
    case 'saturate':
      return mat(c, satM(a));
    case 'hue-rotate':
      return mat(c, hueM(a));
    case 'invert': {
      const t = Math.min(1, a);
      return [cl(t + c[0] * (1 - 2 * t)), cl(t + c[1] * (1 - 2 * t)), cl(t + c[2] * (1 - 2 * t)), c[3]];
    }
    case 'opacity':
      return [c[0], c[1], c[2], cl(c[3] * Math.min(1, a))];
    case 'brightness':
      return [cl(c[0] * a), cl(c[1] * a), cl(c[2] * a), c[3]];
    case 'contrast':
      return [cl(c[0] * a + 0.5 - 0.5 * a), cl(c[1] * a + 0.5 - 0.5 * a), cl(c[2] * a + 0.5 - 0.5 * a), c[3]];
    case 'blur':
      // Mitte eines breiten, einfarbigen Streifens: Weichzeichnen ändert dort nichts
      return c;
    case 'drop-shadow': {
      // Schatten (gleiche Deckkraft wie der Inhalt, mal 0,6) liegt unter dem Inhalt
      const sa = c[3] * 0.6;
      const oa = c[3] + sa * (1 - c[3]);
      if (oa <= 0) return c;
      return [0, 1, 2].map((k) => (c[k] * c[3] + SHADOW[k] * sa * (1 - c[3])) / oa).concat(oa) as C4;
    }
    case 'url': {
      // <feColorMatrix type="saturate" values="0"> mit color-interpolation-filters: linearRGB (Standard)
      const l = [toLin(c[0]), toLin(c[1]), toLin(c[2])];
      const y = fromLin(cl(0.213 * l[0] + 0.715 * l[1] + 0.072 * l[2]));
      return [y, y, y, c[3]];
    }
  }
}

const STRIPES: { name: string; hex: string; rgb: [number, number, number] }[] = [
  { name: 'links', hex: '#c2410c', rgb: [194, 65, 12] },
  { name: 'Mitte', hex: '#0e7490', rgb: [14, 116, 144] },
  { name: 'rechts', hex: '#fde68a', rgb: [253, 230, 138] },
];
const SNAP_W = 240;
const SNAP_H = 150;
const STRIPE_BG = 'linear-gradient(to right, #c2410c 0 33.333%, #0e7490 33.333% 66.667%, #fde68a 66.667%)';
const SVG_DEFS =
  '<svg class="fcp-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="fcp-grau"><feColorMatrix type="saturate" values="0"/></filter></svg>';

/* ---------- Masken ---------- */

type MaskId = 'none' | 'fade' | 'bw' | 'spot';
type MaskMode = 'match-source' | 'alpha' | 'luminance';
const MASKS: { value: MaskId; label: string; css: string }[] = [
  { value: 'none', label: 'keine', css: 'none' },
  { value: 'fade', label: 'Ausblenden: #000 40 % → transparent', css: 'linear-gradient(to right, #000 40%, transparent)' },
  { value: 'bw', label: 'Deckend: #000 → #fff', css: 'linear-gradient(to right, #000, #fff)' },
  { value: 'spot', label: 'Kreis: radial-gradient mit harter Kante', css: 'radial-gradient(circle at 35% 50%, #000 45px, transparent 46px)' },
];
const MASK_XS = [0.1, 0.3, 0.5, 0.7, 0.9];

/** Maskenwert nach CSS Masking 1, 7.10.1. x/y: Pixelmitte im Abbild. Legacy-Farben mischen in sRGB, Luminanz aus gamma-kodierten Werten. */
function maskValue(id: MaskId, mode: MaskMode, x: number, y: number, W: number, H: number): number {
  const t = x / W;
  let gray = 0;
  let alpha = 1;
  if (id === 'fade') alpha = t <= 0.4 ? 1 : t >= 1 ? 0 : 1 - (t - 0.4) / 0.6;
  if (id === 'bw') gray = t;
  if (id === 'spot') {
    const d = Math.hypot(x - 0.35 * W, y - 0.5 * H);
    alpha = d <= 45 ? 1 : d >= 46 ? 0 : 46 - d;
  }
  if (id === 'none') return 1;
  // match-source: bei einem <image> wie einem Verlauf zählt Alpha
  return mode === 'luminance' ? gray * alpha : alpha;
}

/* ---------- clip-path ---------- */

type ClipKind = 'none' | 'inset' | 'circle' | 'ellipse' | 'triangle' | 'star' | 'star-evenodd' | 'path' | 'shape' | 'xywh';
type RefBox = 'border-box' | 'padding-box' | 'content-box' | 'margin-box';
type CircleR = 'closest-side' | '30%' | '50%' | 'farthest-side';
type CirclePos = 'center' | '30% 40%' | '0% 0%';

const TRIANGLE: [number, number][] = [[50, 0], [100, 100], [0, 100]];
const STAR: [number, number][] = [[50, 0], [79, 90], [2, 35], [98, 35], [21, 90]];
const ARROW: [number, number][] = [[0, 30], [60, 30], [60, 0], [100, 50], [60, 100], [60, 70], [0, 70]];
const HEART = 'M110 130 C 30 80, 10 30, 60 18 C 85 12, 102 26, 110 42 C 118 26, 135 12, 160 18 C 210 30, 190 80, 110 130 Z';

interface State {
  chain: FnItem[];
  preset: string;
  clip: ClipKind;
  inset: number;
  round: number;
  circleR: CircleR;
  circlePos: CirclePos;
  rx: number;
  ry: number;
  box: RefBox;
  mask: MaskId;
  mode: MaskMode;
}

const mkChain = (list: [FnName, number][], start: number): FnItem[] => list.map(([fn, v], i) => ({ id: start + i, fn, v }));

const START: State = {
  chain: mkChain([['invert', 1], ['brightness', 0.5]], 1),
  preset: 'order-a',
  clip: 'circle',
  inset: 16,
  round: 0,
  circleR: '50%',
  circlePos: 'center',
  rx: 45,
  ry: 40,
  box: 'border-box',
  mask: 'none',
  mode: 'match-source',
};

function clipCss(s: State): string {
  let shape: string;
  switch (s.clip) {
    case 'none':
      return 'none';
    case 'inset':
      shape = s.round > 0 ? `inset(${s.inset}px round ${s.round}px)` : `inset(${s.inset}px)`;
      break;
    case 'circle':
      shape = `circle(${s.circleR} at ${s.circlePos})`;
      break;
    case 'ellipse':
      shape = `ellipse(${s.rx}% ${s.ry}%)`;
      break;
    case 'triangle':
      shape = `polygon(${TRIANGLE.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
      break;
    case 'star':
      shape = `polygon(${STAR.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
      break;
    case 'star-evenodd':
      shape = `polygon(evenodd, ${STAR.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
      break;
    case 'path':
      shape = `path("${HEART}")`;
      break;
    case 'shape':
      shape = `shape(from ${ARROW[0][0]}% ${ARROW[0][1]}%, ${ARROW.slice(1)
        .map(([x, y]) => `line to ${x}% ${y}%`)
        .join(', ')}, close)`;
      break;
    case 'xywh':
      shape = 'xywh(10% 15% 70% 60% round 16px)';
      break;
  }
  return s.box === 'border-box' ? shape : `${shape} ${s.box}`;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function inRoundRect(px: number, py: number, x: number, y: number, w: number, h: number, r: number): boolean {
  if (w <= 0 || h <= 0 || px < x || px > x + w || py < y || py > y + h) return false;
  // Zu große Radien verkleinert der Browser mit einem gemeinsamen Faktor (wie border-radius)
  const f = r > 0 ? Math.min(1, w / (2 * r), h / (2 * r)) : 0;
  const rr = r * f;
  if (rr <= 0) return true;
  const cx = px < x + rr ? x + rr : px > x + w - rr ? x + w - rr : px;
  const cy = py < y + rr ? y + rr : py > y + h - rr ? y + h - rr : py;
  return (px - cx) ** 2 + (py - cy) ** 2 <= rr * rr;
}

function inPolygon(px: number, py: number, pts: [number, number][], evenodd: boolean): boolean {
  // Umlaufzahl: nonzero ≠ 0, evenodd ungerade
  let wn = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const side = (x2 - x1) * (py - y1) - (px - x1) * (y2 - y1);
    if (y1 <= py) {
      if (y2 > py && side > 0) wn++;
    } else if (y2 <= py && side < 0) wn--;
  }
  return evenodd ? Math.abs(wn) % 2 === 1 : wn !== 0;
}

let pathCtx: CanvasRenderingContext2D | null = null;
function heartContains(lx: number, ly: number): boolean {
  if (!pathCtx) pathCtx = document.createElement('canvas').getContext('2d');
  if (!pathCtx) return false;
  return pathCtx.isPointInPath(new Path2D(HEART), lx, ly, 'nonzero');
}

interface ClipGeo {
  /** Punkt in Koordinaten der Vorschau */
  inside: (x: number, y: number) => boolean;
  outline: ReactNode;
  note?: string;
}

function clipGeometry(s: State, ref: Rect): ClipGeo | null {
  const { x, y, w, h } = ref;
  const stroke = { fill: 'rgb(194 19 102 / 0.1)', stroke: '#c21366', strokeWidth: 1.5 };
  const pct = (p: [number, number][]) => p.map(([px, py]) => [x + (px / 100) * w, y + (py / 100) * h] as [number, number]);
  switch (s.clip) {
    case 'none':
      return null;
    case 'inset': {
      const a = s.inset;
      return {
        inside: (px, py) => inRoundRect(px, py, x + a, y + a, w - 2 * a, h - 2 * a, s.round),
        outline: <rect x={x + a} y={y + a} width={Math.max(0, w - 2 * a)} height={Math.max(0, h - 2 * a)} rx={Math.min(s.round, (w - 2 * a) / 2, (h - 2 * a) / 2)} {...stroke} />,
      };
    }
    case 'circle': {
      const [fx, fy] = s.circlePos === 'center' ? [0.5, 0.5] : s.circlePos === '30% 40%' ? [0.3, 0.4] : [0, 0];
      const cx = x + fx * w;
      const cy = y + fy * h;
      const sides = [cx - x, x + w - cx, cy - y, y + h - cy];
      const diag = Math.hypot(w, h) / Math.SQRT2;
      const r =
        s.circleR === 'closest-side' ? Math.min(...sides) : s.circleR === 'farthest-side' ? Math.max(...sides) : (parseFloat(s.circleR) / 100) * diag;
      return {
        inside: (px, py) => (px - cx) ** 2 + (py - cy) ** 2 <= r * r,
        outline: <circle cx={cx} cy={cy} r={r} {...stroke} />,
        note: s.circleR.endsWith('%')
          ? `Radius ${fmt(r)} px = ${s.circleR} von √(B² + H²) / √2 = ${fmt(diag)} px`
          : `Radius ${fmt(r)} px (${s.circleR === 'closest-side' ? 'nächste' : 'fernste'} Seite der Referenzbox)`,
      };
    }
    case 'ellipse': {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const rx = (s.rx / 100) * w;
      const ry = (s.ry / 100) * h;
      return {
        inside: (px, py) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1,
        outline: <ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...stroke} />,
        note: `Halbachsen ${fmt(rx)} px (${s.rx} % der Breite) und ${fmt(ry)} px (${s.ry} % der Höhe)`,
      };
    }
    case 'triangle':
    case 'star':
    case 'star-evenodd':
    case 'shape': {
      const pts = pct(s.clip === 'triangle' ? TRIANGLE : s.clip === 'shape' ? ARROW : STAR);
      const evenodd = s.clip === 'star-evenodd';
      return {
        inside: (px, py) => inPolygon(px, py, pts, evenodd),
        outline: <polygon points={pts.map((p) => p.join(',')).join(' ')} fillRule={evenodd ? 'evenodd' : 'nonzero'} {...stroke} />,
      };
    }
    case 'path':
      return {
        inside: (px, py) => heartContains(px - x, py - y),
        outline: <path d={HEART} transform={`translate(${x} ${y})`} {...stroke} />,
        note: 'path() kennt nur Pixel: Das Herz ist 220 px breit, egal wie groß die Box ist.',
      };
    case 'xywh': {
      const rx0 = x + 0.1 * w;
      const ry0 = y + 0.15 * h;
      return {
        inside: (px, py) => inRoundRect(px, py, rx0, ry0, 0.7 * w, 0.6 * h, 16),
        outline: <rect x={rx0} y={ry0} width={0.7 * w} height={0.6 * h} rx={Math.min(16, 0.35 * w, 0.3 * h)} {...stroke} />,
      };
    }
  }
}

/* ---------- Messung ---------- */

interface Probe {
  x: number;
  y: number;
  hit: boolean;
  exp: boolean;
  edge: boolean;
}
interface Measured {
  css: string;
  filter: string;
  clip: string;
  mask: string;
  mode: string;
  rect: Rect;
  rectNoFx: Rect;
  border: Rect;
  ref: Rect;
  probes: Probe[];
}

interface PixelRow {
  label: string;
  src: [number, number, number];
  exp: C4;
  got: [number, number, number, number];
}
interface MaskRow {
  x: number;
  exp: number;
  got: number;
}
interface Pixels {
  key: string;
  filterRows: PixelRow[];
  maskRows: MaskRow[];
  error?: string;
}

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const sameRect = (a: Rect, b: Rect) => Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01 && Math.abs(a.w - b.w) < 0.01 && Math.abs(a.h - b.h) < 0.01;
const toRect = (r: DOMRect): Rect => ({ x: r.left, y: r.top, w: r.width, h: r.height });

async function snapshot(style: string): Promise<ImageData> {
  // Bilder laden keine externen Ressourcen und führen kein Skript aus. Der Stil stammt nur aus Reglern.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SNAP_W}" height="${SNAP_H}"><foreignObject x="0" y="0" width="${SNAP_W}" height="${SNAP_H}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${SNAP_W}px;height:${SNAP_H}px">${SVG_DEFS.replace('class="fcp-defs"', 'xmlns="http://www.w3.org/2000/svg" style="position:absolute"')}<div style="width:${SNAP_W}px;height:${SNAP_H}px;${style.replace(/"/g, "'")}"></div></div></foreignObject></svg>`;
  const img = new Image();
  img.width = SNAP_W;
  img.height = SNAP_H;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = SNAP_W;
  canvas.height = SNAP_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Kein Canvas-Kontext');
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, SNAP_W, SNAP_H);
}

/* ---------- Komponente ---------- */

export default function EffectLabPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const [px, setPx] = useState<Pixels | null>(null);
  const nextId = useRef(100);
  const runId = useRef(0);
  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch }));

  const filter = chainCss(s.chain);
  const clip = clipCss(s);
  const maskCss = MASKS.find((x) => x.value === s.mask)!.css;

  const decl = [
    filter !== 'none' ? `  filter: ${filter};` : '',
    clip !== 'none' ? `  clip-path: ${clip};` : '',
    maskCss !== 'none' ? `  mask-image: ${maskCss};` : '',
    maskCss !== 'none' && s.mode !== 'match-source' ? `  mask-mode: ${s.mode};` : '',
  ].filter(Boolean);
  const shownCss = `.bild {\n${decl.length ? decl.join('\n') : '  /* keine Effekte */'}\n}`;
  const css = `.fcp-defs{position:absolute;width:0;height:0;overflow:hidden}
.bild{box-sizing:border-box;width:240px;max-width:100%;height:150px;margin:12px;padding:14px;border:6px solid rgb(30 18 38 / 0.35);background:${STRIPE_BG};font:600 13px/1.2 system-ui,sans-serif;color:#fff}
.bild span{display:inline-block;padding:2px 6px;border-radius:4px;background:rgb(30 18 38 / 0.7)}
${shownCss}`;
  const html = `${SVG_DEFS}<div class="bild"><span>Bild</span></div>`;

  // Clip-Form für die Messung: braucht den Zustand zur Zeit der Messung
  const sRef = useRef(s);
  sRef.current = s;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('.bild');
    if (!win || !el || el.nodeType !== 1) return;
    const box = el as HTMLElement;
    const cs = win.getComputedStyle(box);
    const rect = toRect(box.getBoundingClientRect());
    // Dieselbe Box ohne Effekte: kurz per Inline-Stil abschalten, messen, wieder entfernen
    box.style.setProperty('filter', 'none', 'important');
    box.style.setProperty('clip-path', 'none', 'important');
    box.style.setProperty('mask-image', 'none', 'important');
    const rectNoFx = toRect(box.getBoundingClientRect());
    box.removeAttribute('style');

    const n = (v: string) => parseFloat(v) || 0;
    const bt = n(cs.borderTopWidth), br = n(cs.borderRightWidth), bb = n(cs.borderBottomWidth), bl = n(cs.borderLeftWidth);
    const pt = n(cs.paddingTop), pr = n(cs.paddingRight), pb = n(cs.paddingBottom), pl = n(cs.paddingLeft);
    const mt = n(cs.marginTop), mr = n(cs.marginRight), mb = n(cs.marginBottom), ml = n(cs.marginLeft);
    const st = sRef.current;
    const ref: Rect =
      st.box === 'padding-box'
        ? { x: rect.x + bl, y: rect.y + bt, w: rect.w - bl - br, h: rect.h - bt - bb }
        : st.box === 'content-box'
          ? { x: rect.x + bl + pl, y: rect.y + bt + pt, w: rect.w - bl - br - pl - pr, h: rect.h - bt - bb - pt - pb }
          : st.box === 'margin-box'
            ? { x: rect.x - ml, y: rect.y - mt, w: rect.w + ml + mr, h: rect.h + mt + mb }
            : rect;
    const geo = clipGeometry(st, ref);
    const inBorder = (x: number, y: number) => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
    const expect = (x: number, y: number) => inBorder(x, y) && (!geo || geo.inside(x, y));

    const probes: Probe[] = [];
    const cols = 13;
    const rows = 9;
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const x = rect.x - 14 + (i * (rect.w + 28)) / (cols - 1);
        const y = rect.y - 14 + (j * (rect.h + 28)) / (rows - 1);
        const hitEl = doc.elementFromPoint(x, y);
        const hit = !!hitEl && box.contains(hitEl);
        const exp = expect(x, y);
        const d = 1.5;
        const edge = [expect(x - d, y), expect(x + d, y), expect(x, y - d), expect(x, y + d)].some((v) => v !== exp);
        probes.push({ x, y, hit, exp, edge });
      }

    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      filter: cs.filter,
      clip: cs.clipPath,
      mask: cs.maskImage,
      mode: cs.maskMode,
      rect,
      rectNoFx,
      border: rect,
      ref,
      probes,
    });
  }, []);

  // Pixel aus dem Abbild: nur filter (Streifen) und nur Maske (einfarbig), leicht verzögert
  const pxKey = `${filter}|${maskCss}|${s.mode}`;
  useEffect(() => {
    const id = ++runId.current;
    const timer = window.setTimeout(async () => {
      try {
        const f = await snapshot(`background:${STRIPE_BG};filter:${filter}`);
        const filterRows: PixelRow[] = STRIPES.map((st, k) => {
          const x = Math.round((SNAP_W / 6) * (2 * k + 1));
          const y = Math.round(SNAP_H * 0.6);
          const i = (y * SNAP_W + x) * 4;
          let c: C4 = [st.rgb[0] / 255, st.rgb[1] / 255, st.rgb[2] / 255, 1];
          for (const it of s.chain) c = applyFn(c, it);
          return { label: st.name, src: st.rgb, exp: c, got: [f.data[i], f.data[i + 1], f.data[i + 2], f.data[i + 3]] };
        });
        let maskRows: MaskRow[] = [];
        if (s.mask !== 'none') {
          const mk = await snapshot(`background:#0e7490;mask-image:${maskCss};mask-mode:${s.mode}`);
          maskRows = MASK_XS.map((fx) => {
            const x = Math.round(SNAP_W * fx);
            const y = Math.round(SNAP_H / 2);
            return { x, exp: maskValue(s.mask, s.mode, x + 0.5, y + 0.5, SNAP_W, SNAP_H), got: mk.data[(y * SNAP_W + x) * 4 + 3] / 255 };
          });
        }
        if (id === runId.current) setPx({ key: pxKey, filterRows, maskRows });
      } catch (e) {
        if (id === runId.current) setPx({ key: pxKey, filterRows: [], maskRows: [], error: e instanceof Error ? e.message : String(e) });
      }
    }, 150);
    return () => window.clearTimeout(timer);
    // pxKey enthält alles, was die Pixel betrifft
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pxKey]);

  const live = m && m.css === css ? m : null;
  const pix = px && px.key === pxKey ? px : null;
  const geo = live ? clipGeometry(s, live.ref) : null;
  const judged = live ? live.probes.filter((p) => !p.edge) : [];
  const okHits = judged.filter((p) => p.hit === p.exp).length;

  const computed: ComputedValue[] = [];
  if (live) {
    computed.push({ label: 'filter', value: live.filter, hint: 'getComputedStyle in der Vorschau' });
    computed.push({ label: 'clip-path', value: live.clip });
    computed.push({ label: 'mask-image', value: live.mask });
    computed.push({ label: 'mask-mode', value: live.mode });
    computed.push({
      label: 'Border-Box mit Effekten',
      value: `${fmt(live.rect.w, 2)} × ${fmt(live.rect.h, 2)} px`,
      hint: sameRect(live.rect, live.rectNoFx) ? 'getBoundingClientRect: genau gleich wie ohne Effekte' : `ohne Effekte: ${fmt(live.rectNoFx.w, 2)} × ${fmt(live.rectNoFx.h, 2)} px`,
    });
    computed.push({
      label: 'Treffer wie berechnet',
      value: `${okHits} von ${judged.length}`,
      hint: `elementFromPoint an ${live.probes.length} Punkten, ${live.probes.length - judged.length} an Kanten nicht gewertet`,
    });
  }

  return (
    <Playground
      title="Effekt-Labor: Filterkette, clip-path und Maske"
      task={
        <p>
          Bau eine Filterkette und ändere die Reihenfolge mit den Pfeilen. Schneide die Box mit <code>clip-path</code> zu und leg eine Maske
          darüber. Das Labor misst, was der Browser daraus macht: berechnete Werte, die Box, Treffer an 117 Punkten und Pixel. Probier zuerst
          die beiden Ketten „invert(1) brightness(0.5)“ und „brightness(0.5) invert(1)“, dann den Stern mit <code>nonzero</code> und{' '}
          <code>evenodd</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Beispielkette"
            value={s.preset}
            options={[{ value: 'custom', label: 'eigene Kette' }, ...CHAIN_PRESETS.map(({ value, label }) => ({ value, label }))]}
            onChange={(v) => {
              const p = CHAIN_PRESETS.find((x) => x.value === v);
              if (!p) return;
              const start = nextId.current;
              nextId.current += p.chain.length;
              set({ preset: v, chain: mkChain(p.chain, start) });
            }}
          />
          <ChainEditor
            chain={s.chain}
            onChange={(chain) => set({ chain, preset: 'custom' })}
            newId={() => nextId.current++}
          />
          <Select
            label="clip-path"
            value={s.clip}
            options={[
              { value: 'none', label: 'none' },
              { value: 'inset', label: 'inset()' },
              { value: 'circle', label: 'circle()' },
              { value: 'ellipse', label: 'ellipse()' },
              { value: 'triangle', label: 'polygon(): Dreieck' },
              { value: 'star', label: 'polygon(): Stern, nonzero' },
              { value: 'star-evenodd', label: 'polygon(evenodd, …): Stern' },
              { value: 'path', label: 'path(): Herz in px' },
              { value: 'shape', label: 'shape(): Pfeil in %' },
              { value: 'xywh', label: 'xywh(… round 16px)' },
            ]}
            onChange={(v) => set({ clip: v })}
          />
          {s.clip === 'inset' && (
            <>
              <Slider label="inset" value={s.inset} min={0} max={40} step={2} unit="px" onChange={(v) => set({ inset: v })} />
              <Slider label="round" value={s.round} min={0} max={60} step={4} unit="px" onChange={(v) => set({ round: v })} />
            </>
          )}
          {s.clip === 'circle' && (
            <>
              <Select
                label="Radius"
                value={s.circleR}
                options={[
                  { value: 'closest-side', label: 'closest-side (Standard)' },
                  { value: '30%', label: '30%' },
                  { value: '50%', label: '50%' },
                  { value: 'farthest-side', label: 'farthest-side' },
                ]}
                onChange={(v) => set({ circleR: v })}
              />
              <Select
                label="Mittelpunkt (at)"
                value={s.circlePos}
                options={[
                  { value: 'center', label: 'center' },
                  { value: '30% 40%', label: '30% 40%' },
                  { value: '0% 0%', label: '0% 0% (Ecke)' },
                ]}
                onChange={(v) => set({ circlePos: v })}
              />
            </>
          )}
          {s.clip === 'ellipse' && (
            <>
              <Slider label="Halbachse x" value={s.rx} min={10} max={60} step={5} unit="%" onChange={(v) => set({ rx: v })} />
              <Slider label="Halbachse y" value={s.ry} min={10} max={60} step={5} unit="%" onChange={(v) => set({ ry: v })} />
            </>
          )}
          {s.clip !== 'none' && (
            <Select
              label="Referenzbox"
              value={s.box}
              options={[
                { value: 'border-box', label: 'border-box (Standard)' },
                { value: 'padding-box', label: 'padding-box' },
                { value: 'content-box', label: 'content-box' },
                { value: 'margin-box', label: 'margin-box' },
              ]}
              onChange={(v) => set({ box: v })}
            />
          )}
          <Select label="mask-image" value={s.mask} options={MASKS.map(({ value, label }) => ({ value, label }))} onChange={(v) => set({ mask: v })} />
          {s.mask !== 'none' && (
            <Segmented
              label="mask-mode"
              value={s.mode}
              options={[
                { value: 'match-source', label: 'match-source' },
                { value: 'alpha', label: 'alpha' },
                { value: 'luminance', label: 'luminance' },
              ]}
              onChange={(v) => set({ mode: v })}
            />
          )}
        </>
      }
      preview={<LivePreview title="Vorschau: Element mit filter, clip-path und Maske" html={html} css={css} minHeight={190} onRender={onRender} />}
      aside={<Results m={live} geo={geo} px={pix} chain={s.chain} mask={s.mask} />}
      computed={computed}
      result={<Explain s={s} m={live} px={pix} />}
      code={[{ lang: 'css', code: shownCss }]}
      note={
        <>
          Gemessen: <code>getComputedStyle</code>, <code>getBoundingClientRect</code> und <code>elementFromPoint</code> in der Vorschau. Die Pixel
          stammen aus einem Abbild: Der Browser zeichnet eine 240 × 150 px große Box mit demselben <code>filter</code> (bzw. derselben Maske) als
          SVG-Bild (<code>foreignObject</code>) in ein Canvas, das Labor liest es mit <code>getImageData</code>. Das ist dieselbe Render-Engine,
          aber nicht das iframe. Berechnet: Clip-Formen nach CSS Shapes 1 (das Herz mit <code>Path2D</code> und <code>isPointInPath</code>),
          Farben nach den Matrizen aus Filter Effects 1, Maskenwerte nach CSS Masking 1. Wie Verläufe gerechnet werden, steht in{' '}
          <Link href="/css/verlaeufe-schatten/">Verläufe, Schatten und border-radius</Link>.
        </>
      }
    />
  );
}

/* ---------- Filterkette bearbeiten ---------- */

function ChainEditor({ chain, onChange, newId }: { chain: FnItem[]; onChange: (c: FnItem[]) => void; newId: () => number }) {
  const [add, setAdd] = useState<FnName>('blur');
  const wrap = useRef<HTMLFieldSetElement>(null);
  // Nach Verschieben oder Entfernen den Fokus an eine sinnvolle Stelle setzen
  const pending = useRef<{ id: number; dir: 'up' | 'down' } | 'add' | null>(null);

  useLayoutEffect(() => {
    const p = pending.current;
    pending.current = null;
    if (!p || !wrap.current) return;
    if (p === 'add') {
      wrap.current.querySelector<HTMLButtonElement>('.fcp-add button')?.focus();
      return;
    }
    const li = wrap.current.querySelector(`[data-fcp-id="${p.id}"]`);
    const want = li?.querySelector<HTMLButtonElement>(`[data-dir="${p.dir}"]`);
    const other = li?.querySelector<HTMLButtonElement>(`[data-dir="${p.dir === 'up' ? 'down' : 'up'}"]`);
    (want && !want.disabled ? want : other)?.focus();
  });

  const move = (i: number, d: -1 | 1) => {
    const next = chain.slice();
    const [it] = next.splice(i, 1);
    next.splice(i + d, 0, it);
    pending.current = { id: it.id, dir: d < 0 ? 'up' : 'down' };
    onChange(next);
  };
  const remove = (i: number) => {
    pending.current = 'add';
    onChange(chain.filter((_, k) => k !== i));
  };

  return (
    <fieldset className="fcp-chain" ref={wrap}>
      <legend>Filterkette (wird von oben nach unten angewendet)</legend>
      {chain.length === 0 ? (
        <p className="fcp-empty">Leer, also filter: none.</p>
      ) : (
        <ol>
          {chain.map((it, i) => {
            const def = FNS[it.fn];
            return (
              <li key={it.id} className="fcp-item" data-fcp-id={it.id}>
                <div className="fcp-item-head">
                  <span className="fcp-item-name">
                    {i + 1}. {fnCss(it)}
                  </span>
                  <button type="button" data-dir="up" aria-label={`${i + 1}. ${it.fn} nach oben`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button type="button" data-dir="down" aria-label={`${i + 1}. ${it.fn} nach unten`} disabled={i === chain.length - 1} onClick={() => move(i, 1)}>
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button type="button" aria-label={`${i + 1}. ${it.fn} entfernen`} onClick={() => remove(i)}>
                    <span aria-hidden="true">✕</span>
                  </button>
                </div>
                {it.fn !== 'url' && (
                  <Slider
                    label={`${i + 1}. ${it.fn}: ${def.label}`}
                    value={r2(it.v)}
                    min={def.min}
                    max={def.max}
                    step={def.step}
                    unit={def.unit}
                    onChange={(v) => onChange(chain.map((x) => (x.id === it.id ? { ...x, v } : x)))}
                  />
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className="fcp-add">
        <Select label="Funktion" value={add} options={FN_ORDER.map((f) => ({ value: f, label: f === 'url' ? 'url(#fcp-grau)' : `${f}()` }))} onChange={setAdd} />
        <button type="button" disabled={chain.length >= MAX_CHAIN} onClick={() => onChange([...chain, { id: newId(), fn: add, v: FNS[add].def }])}>
          Hinzufügen
        </button>
      </div>
    </fieldset>
  );
}

/* ---------- Ergebnisse ---------- */

const to255 = (v: number) => Math.round(cl(v) * 255);

function Results({ m, geo, px, chain, mask }: { m: Measured | null; geo: ClipGeo | null; px: Pixels | null; chain: FnItem[]; mask: MaskId }) {
  if (!m) return <div className="pg-diagram fcp-out"><p className="fcp-soft">Messung läuft …</p></div>;
  const pad = 22;
  const vb = `${m.rect.x - pad} ${m.rect.y - pad} ${m.rect.w + 2 * pad} ${m.rect.h + 2 * pad}`;
  const bad = m.probes.filter((p) => !p.edge && p.hit !== p.exp);
  const sameRef = sameRect(m.ref, m.rect);
  return (
    <div className="pg-diagram fcp-out">
      <figure className="fcp-map" style={{ margin: 0 }}>
        <svg viewBox={vb} role="img" aria-labelledby="fcp-map-t">
          <title id="fcp-map-t">
            {`Treffer-Karte: ${m.probes.filter((p) => p.hit).length} von ${m.probes.length} Prüfpunkten treffen das Element, ${bad.length} weichen von der Rechnung ab.`}
          </title>
          <rect x={m.rect.x} y={m.rect.y} width={m.rect.w} height={m.rect.h} fill="#f3eef5" stroke="#1e1226" strokeWidth={1} />
          {!sameRef && <rect x={m.ref.x} y={m.ref.y} width={m.ref.w} height={m.ref.h} fill="none" stroke="#5b4a63" strokeWidth={1} strokeDasharray="4 3" />}
          {geo?.outline}
          {m.probes.map((p, i) => {
            const mismatch = !p.edge && p.hit !== p.exp;
            return (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={mismatch ? 4.5 : 3.2}
                fill={mismatch ? '#b00d4a' : p.hit ? '#2f9e44' : '#fff'}
                stroke={mismatch ? '#b00d4a' : p.hit ? '#2f9e44' : '#8a7894'}
                strokeWidth={1.5}
                strokeDasharray={p.edge ? '2 1.5' : undefined}
              />
            );
          })}
        </svg>
        <ul className="fcp-legend">
          <li><span className="fcp-dot fcp-dot-hit" /> trifft das Element</li>
          <li><span className="fcp-dot fcp-dot-miss" /> trifft nicht</li>
          <li><span className="fcp-dot fcp-dot-edge" /> an einer Kante (nicht gewertet)</li>
          <li><span className="fcp-dot fcp-dot-bad" /> weicht von der Rechnung ab</li>
          <li>Rosa: berechnete Clip-Form{sameRef ? '' : ', gestrichelt: Referenzbox'}</li>
        </ul>
      </figure>
      {geo?.note && <p className="fcp-soft">{geo.note}</p>}
      {bad.length === 0 ? (
        <p className="fcp-ok">Alle gewerteten Prüfpunkte treffen genau dort, wo Border-Box und Clip-Form es vorhersagen. Filter und Maske spielen für Treffer keine Rolle.</p>
      ) : (
        <p className="fcp-warn">
          {bad.length} Prüfpunkt{bad.length > 1 ? 'e weichen' : ' weicht'} von der Rechnung ab, z.B. bei ({fmt(bad[0].x - m.rect.x)} | {fmt(bad[0].y - m.rect.y)}) px relativ zur Box:
          gemessen {bad[0].hit ? 'Treffer' : 'kein Treffer'}.
        </p>
      )}

      {px?.error && <p className="fcp-warn">Das Abbild ließ sich nicht auslesen ({px.error}). Ohne Pixel bleiben nur die anderen Messungen.</p>}
      {!px && <p className="fcp-soft">Pixel werden gelesen …</p>}
      {px && !px.error && (
        <>
          <div className="fcp-table-wrap" tabIndex={0} role="region" aria-label="Pixel der Filterkette, waagerecht scrollbar">
            <table className="fcp-table">
              <caption>Filterkette: Mitte jedes Streifens im Abbild (nur filter)</caption>
              <thead>
                <tr>
                  <th scope="col">Streifen</th>
                  <th scope="col">Ausgang</th>
                  <th scope="col">Berechnet</th>
                  <th scope="col">Gemessen</th>
                  <th scope="col">Δ max</th>
                </tr>
              </thead>
              <tbody>
                {px.filterRows.map((r) => {
                  const exp = [to255(r.exp[0]), to255(r.exp[1]), to255(r.exp[2])];
                  const ea = to255(r.exp[3]);
                  const tooClear = r.got[3] < 51;
                  const d = Math.max(...exp.map((v, k) => (tooClear ? 0 : Math.abs(v - r.got[k]))), Math.abs(ea - r.got[3]));
                  return (
                    <tr key={r.label}>
                      <th scope="row">{r.label}</th>
                      <td className="fcp-num">
                        <span className="fcp-sw" style={{ background: `rgb(${r.src.join(' ')})` }} />
                        {r.src.join(' ')}
                      </td>
                      <td className="fcp-num">
                        <span className="fcp-sw" style={{ background: `rgb(${exp.join(' ')} / ${r.exp[3]})` }} />
                        {exp.join(' ')}
                        {ea < 255 ? ` / ${ea}` : ''}
                      </td>
                      <td className="fcp-num">
                        <span className="fcp-sw" style={{ background: `rgb(${r.got[0]} ${r.got[1]} ${r.got[2]} / ${r.got[3] / 255})` }} />
                        {r.got.slice(0, 3).join(' ')}
                        {r.got[3] < 255 ? ` / ${r.got[3]}` : ''}
                      </td>
                      <td className={`fcp-num${d > 3 ? ' fcp-bad' : ''}`}>{d}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {chain.length === 0 && <p className="fcp-soft">Ohne Filter muss die Ausgangsfarbe herauskommen.</p>}
          {mask !== 'none' && px.maskRows.length > 0 && (
            <div className="fcp-table-wrap" tabIndex={0} role="region" aria-label="Maskenwerte, waagerecht scrollbar">
              <table className="fcp-table">
                <caption>Maske: Deckkraft an fünf Stellen der waagerechten Mittellinie (nur Maske)</caption>
                <thead>
                  <tr>
                    <th scope="col">x</th>
                    <th scope="col">Berechnet</th>
                    <th scope="col">Gemessen</th>
                    <th scope="col">Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {px.maskRows.map((r) => {
                    const d = Math.abs(Math.round(r.exp * 255) - Math.round(r.got * 255));
                    return (
                      <tr key={r.x}>
                        <th scope="row">{r.x} px</th>
                        <td className="fcp-num">{fmt(r.exp * 100, 0)} %</td>
                        <td className="fcp-num">{fmt(r.got * 100, 0)} %</td>
                        <td className={`fcp-num${d > 3 ? ' fcp-bad' : ''}`}>{d} / 255</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Explain({ s, m, px }: { s: State; m: Measured | null; px: Pixels | null }) {
  const lines: ReactNode[] = [];
  const names = s.chain.map((c) => c.fn);
  const filterBad = px && !px.error && px.filterRows.some((r) => {
    const tooClear = r.got[3] < 51;
    return [0, 1, 2].some((k) => !tooClear && Math.abs(to255(r.exp[k]) - r.got[k]) > 3) || Math.abs(to255(r.exp[3]) - r.got[3]) > 3;
  });

  if (s.chain.length === 0) lines.push(<p key="nf">Keine Filterkette: <code>filter: none</code>. Kein Stacking Context, kein Containing Block.</p>);
  else {
    lines.push(
      <p key="order">
        Die Kette läuft von links nach rechts: Die erste Funktion bekommt das gemalte Element samt Nachfahren, jede weitere das Ergebnis der
        vorigen. {s.chain.length > 1 ? 'Verschieb eine Funktion und vergleich die Pixel: Die Reihenfolge ändert das Ergebnis.' : ''}
      </p>,
    );
    if (s.preset === 'clamp' || names.filter((n) => n === 'brightness').length > 1)
      lines.push(
        <p key="clamp">
          Nach jedem Schritt liegt jeder Kanal wieder zwischen 0 und 1. <code>brightness(2)</code> kappt helle Kanäle bei 255, das spätere{' '}
          <code>brightness(0.5)</code> holt sie nicht zurück. Darum ist <code>brightness(2) brightness(0.5)</code> nicht dasselbe wie{' '}
          <code>none</code>.
        </p>,
      );
    if (names.includes('url'))
      lines.push(
        <p key="url">
          <code>url(#fcp-grau)</code> zeigt auf einen selbst geschriebenen SVG-Filter mit <code>feColorMatrix type=&quot;saturate&quot; values=&quot;0&quot;</code>.
          SVG-Filter rechnen standardmäßig in linearRGB (<code>color-interpolation-filters</code>), Filterfunktionen wie{' '}
          <code>grayscale()</code> laut Spezifikation in sRGB. Deshalb wird dasselbe Orange unterschiedlich grau.
          {names.indexOf('url') < names.length - 1
            ? ' Gemessen in Chrome 156 (Abbild): Funktionen nach einem SVG-Filter rechnen ebenfalls in linearRGB. Die Spezifikation verlangt sRGB, deshalb weicht die Rechnung hier ab.'
            : ''}
        </p>,
      );
    if (names.includes('opacity') && names.includes('drop-shadow'))
      lines.push(
        <p key="shadow">
          {names.indexOf('opacity') < names.indexOf('drop-shadow')
            ? 'Erst opacity(), dann drop-shadow(): Der Schatten entsteht aus dem halb durchsichtigen Bild und scheint durch den Inhalt durch. Die Mitte wird dunkler.'
            : 'Erst drop-shadow(), dann opacity(): Inhalt und Schatten werden gemeinsam halb durchsichtig. In der Mitte bleibt die Farbe gleich, nur die Deckkraft sinkt.'}
        </p>,
      );
    if (s.chain.every((c) => (c.fn === 'blur' && c.v === 0) || (c.fn === 'brightness' && c.v === 1)))
      lines.push(
        <p key="neutral">
          Die Kette verändert kein Pixel, ist aber nicht <code>none</code>. Das Element bekommt trotzdem einen Stacking Context und wird
          Containing Block für absolute und fixe Nachfahren. Das zeigt das Nebenwirkungen-Labor weiter unten.
        </p>,
      );
    if (filterBad && !names.includes('url'))
      lines.push(<p key="bad">Mindestens ein Pixel weicht um mehr als 3 Stufen von der Rechnung ab. Das ist eine echte Abweichung zwischen Rechnung und Browser.</p>);
  }

  if (s.clip !== 'none') {
    let t = `clip-path schneidet an der Form ab, gemessen an der ${s.box}. `;
    if (s.clip === 'xywh') t += 'xywh() und rect() berechnet der Browser laut CSS Shapes 1 zu inset(): Schau dir den berechneten Wert an. ';
    if (s.clip === 'star') t += 'Der Stern überschneidet sich selbst. Mit nonzero (Standard) bleibt die Mitte gefüllt. ';
    if (s.clip === 'star-evenodd') t += 'Mit evenodd wird die Mitte ein Loch: Punkte dort treffen nicht mehr. ';
    if (s.clip === 'circle' && s.circleR === 'closest-side') t += 'closest-side ist der Standard, deshalb serialisiert Chrome ihn gar nicht. ';
    if (s.box === 'margin-box') t += 'Im Margin-Bereich gibt es trotzdem keine Treffer: Dort liegt keine Box, die man treffen könnte. ';
    lines.push(
      <p key="clip">
        {t}Layout und <code>getBoundingClientRect</code> bleiben gleich, aber abgeschnittene Bereiche bekommen keine Treffer mehr.
      </p>,
    );
  }

  if (s.mask !== 'none') {
    const invisible = s.mode === 'luminance' && (s.mask === 'fade' || s.mask === 'spot');
    const hits = m ? m.probes.filter((p) => p.hit).length : 0;
    lines.push(
      <p key="mask">
        {s.mode === 'match-source'
          ? 'mask-mode: match-source nimmt bei einem Verlauf den Alpha-Kanal. '
          : s.mode === 'alpha'
            ? 'Im Alpha-Modus zählt nur die Deckkraft der Maske, Farben sind egal. '
            : 'Im Luminanz-Modus zählt die Helligkeit mal Deckkraft. '}
        {invisible
          ? `Die Maske ist schwarz, ihre Luminanz also 0: Das Element verschwindet komplett. Trotzdem treffen ${hits} Prüfpunkte das Element, denn Masken ändern laut Spezifikation das Hit-Testing nicht.`
          : s.mask === 'bw' && s.mode !== 'luminance'
            ? 'Die Maske ist überall deckend, also bleibt alles sichtbar. Erst luminance macht aus Schwarz → Weiß einen Verlauf.'
            : 'Durchsichtige Stellen der Maske verstecken das Element, Treffer gibt es dort trotzdem.'}
      </p>,
    );
  }
  return <>{lines}</>;
}
