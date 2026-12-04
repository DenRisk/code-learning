'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/verlaeufe-schatten.css';

// Verlaufs-Labor: baut einen Verlauf aus Reglern, rechnet Gradientenlinie, Stopps und Farben selbst nach
// (CSS Images 3/4, CSS Color 4) und vergleicht mit Pixeln, die der Browser selbst gezeichnet hat.
// Die Vorschau (iframe) lässt sich nicht pixelweise auslesen. Deshalb zeichnet der Browser dieselbe Box
// zusätzlich als SVG-Bild mit <foreignObject> in ein Canvas auf der Seite, und das Labor liest dessen Pixel.
// Eingaben kommen nur aus Reglern, nie aus Freitext.

type GType = 'linear' | 'radial' | 'conic';
type Dir = 'angle' | 'to top' | 'to right' | 'to bottom' | 'to left' | 'to top right' | 'to bottom right' | 'to bottom left' | 'to top left';
type Shape = 'ellipse' | 'circle';
type Size = 'farthest-corner' | 'closest-side' | 'farthest-side' | 'closest-corner';
type Pos = 'center' | '25% 25%' | '70% 40%' | '20% 80%';
type StopsId = 'zwei' | 'nichtlegacy' | 'drei' | 'hart' | 'hinweis' | 'fixup' | 'streifen';
type Space = 'default' | 'srgb' | 'srgb-linear' | 'oklab' | 'oklch' | 'oklch-longer' | 'hsl';
type Space2 = Exclude<Space, 'default'>;
type V3 = [number, number, number];

interface State {
  type: GType;
  repeating: boolean;
  dir: Dir;
  angle: number;
  shape: Shape;
  size: Size;
  pos: Pos;
  stops: StopsId;
  space: Space;
  w: number;
  h: number;
  overlay: boolean;
}

const START: State = {
  type: 'linear',
  repeating: false,
  dir: 'to top right',
  angle: 45,
  shape: 'ellipse',
  size: 'farthest-corner',
  pos: 'center',
  stops: 'zwei',
  space: 'default',
  w: 300,
  h: 120,
  overlay: true,
};

/* ---------- Farben ---------- */

interface Col {
  css: string;
  /** sRGB, 0..1 */
  rgb: V3;
  /** hex, Namen, rgb(), hsl(), hwb() gelten laut CSS Color 4 als "legacy" */
  legacy: boolean;
}

function hexRgb(h: string): V3 {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const hx = (h: string): Col => ({ css: h, rgb: hexRgb(h), legacy: true });
const named = (name: string, h: string): Col => ({ css: name, rgb: hexRgb(h), legacy: true });

type Item = { kind: 'stop'; c: Col; pos: number[] } | { kind: 'hint'; pos: number };
const st = (c: Col, ...pos: number[]): Item => ({ kind: 'stop', c, pos });

const PRESETS: { value: StopsId; label: string; items: Item[] }[] = [
  { value: 'zwei', label: 'blue → yellow', items: [st(named('blue', '#0000ff')), st(named('yellow', '#ffff00'))] },
  {
    value: 'nichtlegacy',
    label: 'color(srgb 0 0 1) → yellow (gleiche Farben, nicht legacy)',
    items: [st({ css: 'color(srgb 0 0 1)', rgb: [0, 0, 1], legacy: false }), st(named('yellow', '#ffff00'))],
  },
  { value: 'drei', label: 'Drei Farben, mittlere bei 30 %', items: [st(hx('#e11d48')), st(hx('#7c3aed'), 30), st(hx('#0ea5e9'))] },
  {
    value: 'hart',
    label: 'Harte Kanten (zwei Positionen pro Farbe)',
    items: [st(hx('#0b7285'), 0, 40), st(hx('#f59f00'), 40, 70), st(hx('#1e1226'), 70)],
  },
  { value: 'hinweis', label: 'Farbhinweis bei 20 %', items: [st(hx('#e11d48')), { kind: 'hint', pos: 20 }, st(hx('#0ea5e9'))] },
  { value: 'fixup', label: 'Falsche Reihenfolge: 60 %, dann 30 %', items: [st(hx('#e11d48'), 60), st(hx('#0ea5e9'), 30)] },
  { value: 'streifen', label: 'Streifen 0–10 % und 10–20 % (für repeating-*)', items: [st(hx('#0b7285'), 0, 10), st(hx('#f59f00'), 10, 20)] },
];

const SPACES: { value: Space; label: string }[] = [
  { value: 'default', label: 'nicht angegeben (Standard)' },
  { value: 'srgb', label: 'in srgb' },
  { value: 'srgb-linear', label: 'in srgb-linear' },
  { value: 'oklab', label: 'in oklab' },
  { value: 'oklch', label: 'in oklch' },
  { value: 'oklch-longer', label: 'in oklch longer hue' },
  { value: 'hsl', label: 'in hsl' },
];

const toLin = (c: number) => {
  const a = Math.abs(c);
  return Math.sign(c) * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4);
};
const fromLin = (c: number) => {
  const a = Math.abs(c);
  return Math.sign(c) * (a <= 0.0031308 ? 12.92 * a : 1.055 * a ** (1 / 2.4) - 0.055);
};

// OKLab nach Björn Ottosson (dieselben Matrizen nutzt CSS Color 4, dort über XYZ)
function srgbToOklab(c: V3): V3 {
  const [r, g, b] = c.map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
function oklabToSrgb([L, a, b]: V3): V3 {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLin) as V3;
}
function srgbToHsl([r, g, b]: V3): V3 {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [NaN, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [(h + 360) % 360, s, l];
}
function hslToSrgb([h, s, l]: V3): V3 {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

/** Farbton-Paar nach CSS Color 4, 13.6 (shorter oder longer); NaN = machtloser Farbton, nimmt den anderen */
function hues(h1: number, h2: number, longer: boolean): [number, number] {
  if (Number.isNaN(h1) && Number.isNaN(h2)) return [0, 0];
  if (Number.isNaN(h1)) h1 = h2;
  if (Number.isNaN(h2)) h2 = h1;
  const d = h2 - h1;
  if (!longer) {
    if (d > 180) h1 += 360;
    else if (d < -180) h2 += 360;
  } else if (d > 0 && d < 180) h1 += 360;
  else if (d > -180 && d <= 0) h2 += 360;
  return [h1, h2];
}

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Mischung zweier deckender sRGB-Farben im Interpolationsraum. Ergebnis sRGB, nicht beschnitten. */
function mix(c1: V3, c2: V3, p: number, space: Space2): V3 {
  if (space === 'srgb') return [0, 1, 2].map((i) => lerp(c1[i], c2[i], p)) as V3;
  if (space === 'srgb-linear') return [0, 1, 2].map((i) => fromLin(lerp(toLin(c1[i]), toLin(c2[i]), p))) as V3;
  if (space === 'oklab') {
    const a = srgbToOklab(c1);
    const b = srgbToOklab(c2);
    return oklabToSrgb([0, 1, 2].map((i) => lerp(a[i], b[i], p)) as V3);
  }
  if (space === 'hsl') {
    const a = srgbToHsl(c1);
    const b = srgbToHsl(c2);
    const [h1, h2] = hues(a[0], b[0], false);
    return hslToSrgb([((lerp(h1, h2, p) % 360) + 360) % 360, lerp(a[1], b[1], p), lerp(a[2], b[2], p)]);
  }
  // oklch
  const a = srgbToOklab(c1);
  const b = srgbToOklab(c2);
  const ca = Math.hypot(a[1], a[2]);
  const cb = Math.hypot(b[1], b[2]);
  const ha = ca < 1e-4 ? NaN : (Math.atan2(a[2], a[1]) * 180) / Math.PI;
  const hb = cb < 1e-4 ? NaN : (Math.atan2(b[2], b[1]) * 180) / Math.PI;
  const [h1, h2] = hues(ha, hb, space === 'oklch-longer');
  const L = lerp(a[0], b[0], p);
  const C = lerp(ca, cb, p);
  const H = (lerp(h1, h2, p) * Math.PI) / 180;
  return oklabToSrgb([L, C * Math.cos(H), C * Math.sin(H)]);
}

/* ---------- Stopps ---------- */

interface RStop {
  rgb: V3;
  /** Position als Anteil der Gradientenlinie (0..1) */
  pos: number;
  /** Farbhinweis zwischen diesem und dem nächsten Stopp */
  hint?: number;
}

/** Positionen auflösen nach CSS Images 3, 3.4.3 (Color Stop "Fixup") */
function resolveStops(items: Item[]): RStop[] {
  const e: { hint: boolean; rgb?: V3; pos: number | null }[] = [];
  for (const it of items) {
    if (it.kind === 'hint') e.push({ hint: true, pos: it.pos / 100 });
    else if (it.pos.length === 0) e.push({ hint: false, rgb: it.c.rgb, pos: null });
    else for (const p of it.pos) e.push({ hint: false, rgb: it.c.rgb, pos: p / 100 });
  }
  const stops = e.filter((x) => !x.hint);
  if (stops[0].pos === null) stops[0].pos = 0;
  if (stops[stops.length - 1].pos === null) stops[stops.length - 1].pos = 1;
  let max = -Infinity;
  for (const x of e) {
    if (x.pos === null) continue;
    if (x.pos < max) x.pos = max;
    max = x.pos;
  }
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].pos !== null) continue;
    let j = i;
    while (stops[j].pos === null) j++;
    const a = stops[i - 1].pos as number;
    const b = stops[j].pos as number;
    for (let k = i; k < j; k++) stops[k].pos = a + ((b - a) * (k - i + 1)) / (j - i + 1);
  }
  const out: RStop[] = [];
  for (const x of e) {
    if (x.hint) {
      if (out.length) out[out.length - 1].hint = x.pos as number;
    } else out.push({ rgb: x.rgb as V3, pos: x.pos as number });
  }
  return out;
}

function colorAt(stops: RStop[], tIn: number, space: Space2, repeating: boolean): V3 {
  let t = tIn;
  const first = stops[0].pos;
  const last = stops[stops.length - 1].pos;
  if (repeating && last - first > 1e-9) {
    const per = last - first;
    t = first + ((((t - first) % per) + per) % per);
  }
  if (t <= first) return stops[0].rgb;
  if (t >= last) return stops[stops.length - 1].rgb;
  let j = 0;
  for (let i = 0; i < stops.length; i++) if (stops[i].pos <= t) j = i;
  const a = stops[j];
  const b = stops[j + 1];
  let p = (t - a.pos) / (b.pos - a.pos);
  if (a.hint !== undefined) {
    const H = (a.hint - a.pos) / (b.pos - a.pos);
    if (H <= 0) p = 1;
    else if (H >= 1) p = 0;
    else p = p ** (Math.log(0.5) / Math.log(H));
  }
  return mix(a.rgb, b.rgb, p, space);
}

/** Positionen harter Kanten (zwei Stopps an derselben Stelle mit verschiedener Farbe) */
function hardStops(stops: RStop[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (Math.abs(a.pos - b.pos) < 1e-9 && a.rgb.some((v, k) => Math.abs(v - b.rgb[k]) > 1e-6)) out.push(a.pos);
  }
  return out;
}

/* ---------- Geometrie ---------- */

const POS: Record<Pos, [number, number]> = { center: [0.5, 0.5], '25% 25%': [0.25, 0.25], '70% 40%': [0.7, 0.4], '20% 80%': [0.2, 0.8] };
const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

interface Geo {
  W: number;
  H: number;
  cx: number;
  cy: number;
  /** linear: Winkel, Richtung und Länge der Gradientenlinie */
  A: number;
  dx: number;
  dy: number;
  L: number;
  /** radial: Halbachsen der Endform */
  rx: number;
  ry: number;
  /** conic: Radius des Messkreises */
  R: number;
  /** Position auf der Gradientenlinie (0..1) für einen Punkt in der Box */
  tAt: (x: number, y: number) => number;
  /** Pixel auf dem Messweg */
  pxAt: (t: number) => number;
}

/** Winkel einer Ecken-Richtung: Die Linie steht senkrecht auf der Diagonale durch die beiden Nachbarecken */
function lineAngle(s: State, W: number, H: number): number {
  const a = deg(Math.atan2(H, W));
  switch (s.dir) {
    case 'angle':
      return s.angle;
    case 'to top':
      return 0;
    case 'to right':
      return 90;
    case 'to bottom':
      return 180;
    case 'to left':
      return 270;
    case 'to top right':
      return a;
    case 'to bottom right':
      return 180 - a;
    case 'to bottom left':
      return 180 + a;
    default:
      return 360 - a;
  }
}

function radialSize(s: State, W: number, H: number, cx: number, cy: number): [number, number] {
  const sx = [cx, W - cx];
  const sy = [cy, H - cy];
  if (s.shape === 'circle') {
    const sides = [...sx, ...sy];
    const corners = sx.flatMap((x) => sy.map((y) => Math.hypot(x, y)));
    const r =
      s.size === 'closest-side'
        ? Math.min(...sides)
        : s.size === 'farthest-side'
          ? Math.max(...sides)
          : s.size === 'closest-corner'
            ? Math.min(...corners)
            : Math.max(...corners);
    return [r, r];
  }
  const near: [number, number] = [Math.min(...sx), Math.min(...sy)];
  const far: [number, number] = [Math.max(...sx), Math.max(...sy)];
  if (s.size === 'closest-side') return near;
  if (s.size === 'farthest-side') return far;
  // Ecken: Seitenverhältnis wie bei closest-side bzw. farthest-side, Ellipse geht durch die Ecke
  const [kx, ky] = s.size === 'closest-corner' ? near : far;
  const [dx, dy] = s.size === 'closest-corner' ? near : far;
  const k = kx / ky;
  const ry = Math.sqrt((dx / k) ** 2 + dy ** 2);
  return [k * ry, ry];
}

function geometry(s: State, W: number, H: number): Geo {
  const [px, py] = s.type === 'linear' ? [0.5, 0.5] : POS[s.pos];
  const cx = px * W;
  const cy = py * H;
  const A = s.type === 'linear' ? lineAngle(s, W, H) : s.angle;
  const dx = Math.sin(rad(A));
  const dy = -Math.cos(rad(A));
  const L = Math.abs(W * Math.sin(rad(A))) + Math.abs(H * Math.cos(rad(A)));
  const [rx, ry] = s.type === 'radial' ? radialSize(s, W, H, cx, cy) : [0, 0];
  const R = 0.38 * Math.min(W, H);
  let tAt: Geo['tAt'];
  let pxAt: Geo['pxAt'];
  if (s.type === 'linear') {
    tAt = (x, y) => ((x - cx) * dx + (y - cy) * dy + L / 2) / L;
    pxAt = (t) => t * L;
  } else if (s.type === 'radial') {
    tAt = (x, y) => Math.hypot((x - cx) / (rx || 1e-9), (y - cy) / (ry || 1e-9));
    pxAt = (t) => t * rx;
  } else {
    tAt = (x, y) => {
      const a = deg(Math.atan2(x - cx, -(y - cy))) - s.angle;
      return (((a % 360) + 360) % 360) / 360;
    };
    pxAt = (t) => t * 2 * Math.PI * R;
  }
  return { W, H, cx, cy, A, dx, dy, L, rx, ry, R, tAt, pxAt };
}

/** Messweg: geordnete Pixel, entlang derer gemessen wird */
function probePath(s: State, g: Geo): [number, number][] {
  const out: [number, number][] = [];
  const push = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= g.W || iy >= g.H) return;
    const prev = out[out.length - 1];
    if (prev && prev[0] === ix && prev[1] === iy) return;
    out.push([ix, iy]);
  };
  if (s.type === 'linear') {
    // Für jede Stelle der Linie den Punkt auf ihrer Senkrechten, der der Mittellinie am nächsten und in der Box liegt.
    // So deckt der Weg 0 % bis 100 % ab, auch wenn die Linie selbst die Box vorher verlässt.
    const ex = -g.dy;
    const ey = g.dx;
    const n = Math.ceil(g.L * 2);
    for (let k = 0; k <= n; k++) {
      const off = (k / n) * g.L - g.L / 2;
      const px = g.cx + g.dx * off;
      const py = g.cy + g.dy * off;
      let lo = -Infinity;
      let hi = Infinity;
      for (const [p, e, max] of [
        [px, ex, g.W],
        [py, ey, g.H],
      ]) {
        if (Math.abs(e) < 1e-9) {
          if (p < 0.5 || p > max - 0.5) lo = Infinity;
          continue;
        }
        let a = (0.5 - p) / e;
        let b = (max - 0.5 - p) / e;
        if (a > b) [a, b] = [b, a];
        lo = Math.max(lo, a);
        hi = Math.min(hi, b);
      }
      if (lo <= hi) {
        const t = Math.min(Math.max(0, lo), hi);
        push(px + t * ex, py + t * ey);
      } else push(Math.min(Math.max(px, 0.5), g.W - 0.5), Math.min(Math.max(py, 0.5), g.H - 0.5));
    }
  } else if (s.type === 'radial') {
    const dir = g.W - g.cx >= g.cx ? 1 : -1;
    for (let k = 0; k <= 2 * g.W; k++) push(g.cx + dir * k * 0.5, g.cy);
  } else {
    const n = Math.ceil((2 * Math.PI * g.R) / 0.5);
    for (let k = 0; k < n; k++) {
      const a = rad(s.angle) + (2 * Math.PI * k) / n;
      push(g.cx + g.R * Math.sin(a), g.cy - g.R * Math.cos(a));
    }
  }
  return out;
}

/* ---------- CSS ---------- */

function interpCss(space: Space) {
  if (space === 'default') return '';
  if (space === 'oklch-longer') return 'in oklch longer hue';
  return `in ${space}`;
}

function gradientCss(s: State): string {
  const items = PRESETS.find((p) => p.value === s.stops)!.items;
  const stopsCss = items
    .map((it) => (it.kind === 'hint' ? `${it.pos}%` : [it.c.css, ...it.pos.map((p) => `${p}%`)].join(' ')))
    .join(', ');
  const fn = `${s.repeating ? 'repeating-' : ''}${s.type}-gradient`;
  let lead = '';
  if (s.type === 'linear') lead = s.dir === 'angle' ? `${s.angle}deg` : s.dir;
  if (s.type === 'radial') lead = `${s.shape} ${s.size} at ${s.pos}`;
  if (s.type === 'conic') lead = `from ${s.angle}deg at ${s.pos}`;
  const head = [lead, interpCss(s.space)].filter(Boolean).join(' ');
  return `${fn}(${head}, ${stopsCss})`;
}

/* ---------- Messung ---------- */

interface Sample {
  t: number;
  px: number;
  x: number;
  y: number;
  exp: V3;
  outOfGamut: boolean;
  got: V3;
  diff: number;
  edge: boolean;
}

interface HardResult {
  t: number;
  expPx: number;
  gotPx: number | null;
}

interface Measure {
  key: string;
  samples: Sample[];
  hard: HardResult[];
  error?: string;
  /** Pixelreihe entlang des Messwegs (für den Streifen) */
  strip: V3[];
}

const to255 = (c: V3): V3 => c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)) as V3;
const rgbCss = (c: V3) => `rgb(${c[0]} ${c[1]} ${c[2]})`;
const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

async function snapshot(css: string, W: number, H: number): Promise<ImageData> {
  // Dieselbe Box als SVG-Bild. Bilder laden keine externen Ressourcen und führen kein Skript aus.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;background-image:${css.replace(/"/g, "'")}"></div></foreignObject></svg>`;
  const img = new Image();
  img.width = W;
  img.height = H;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Kein Canvas-Kontext');
  ctx.drawImage(img, 0, 0, W, H);
  return ctx.getImageData(0, 0, W, H);
}

function measure(s: State, g: Geo, data: ImageData, key: string): Measure {
  const stops = resolveStops(PRESETS.find((p) => p.value === s.stops)!.items);
  const space = effectiveSpace(s).space;
  const path = probePath(s, g);
  const pix = (x: number, y: number): V3 => {
    const i = (y * data.width + x) * 4;
    return [data.data[i], data.data[i + 1], data.data[i + 2]];
  };
  const tOf = ([x, y]: [number, number]) => g.tAt(x + 0.5, y + 0.5);
  const ts = path.map(tOf);
  // Harte Kanten im sichtbaren Bereich des Messwegs (bei repeating-* auch die Wiederholungen)
  const base = hardStops(stops);
  const first = stops[0].pos;
  const per = stops[stops.length - 1].pos - first;
  const differ = (a: V3, b: V3) => a.some((v, k) => Math.abs(v - b[k]) > 1e-6);
  // Bei repeating-* stößt das Ende einer Periode hart an den Anfang der nächsten
  if (s.repeating && per > 1e-9 && differ(stops[0].rgb, stops[stops.length - 1].rgb)) base.push(first);
  // Beim konischen Verlauf treffen sich 0° und 360° an einer Naht
  const seam = s.type === 'conic' && differ(colorAt(stops, 0, space, s.repeating), colorAt(stops, 1 - 1e-9, space, s.repeating));
  const tMin = Math.min(...ts);
  const tMax = Math.max(...ts);
  const hardTs: number[] = [];
  for (const h of base) {
    if (s.repeating && per > 1e-9) {
      for (let k = Math.floor((tMin - h) / per); h + k * per <= tMax && hardTs.length < 40; k++) {
        const v = h + k * per;
        if (v >= tMin && v <= tMax) hardTs.push(v);
      }
    } else if (h >= tMin && h <= tMax) hardTs.push(h);
  }
  hardTs.sort((a, b) => a - b);
  for (let i = hardTs.length - 1; i > 0; i--) if (hardTs[i] - hardTs[i - 1] < 1e-6) hardTs.splice(i, 1);
  const nearHard = (t: number) =>
    hardTs.some((h) => Math.abs(g.pxAt(t) - g.pxAt(h)) < 1.5) || (seam && Math.min(g.pxAt(t), g.pxAt(1 - t)) < 1.5);

  const targets = s.type === 'radial' ? Array.from({ length: 9 }, (_, i) => tMin + ((Math.min(tMax, 1.2) - tMin) * i) / 8) : Array.from({ length: 9 }, (_, i) => i / 8);
  const samples: Sample[] = targets.map((target) => {
    let best = 0;
    for (let i = 1; i < path.length; i++) if (Math.abs(ts[i] - target) < Math.abs(ts[best] - target)) best = i;
    const [x, y] = path[best];
    const t = ts[best];
    const raw = colorAt(stops, t, space, s.repeating);
    const exp = to255(raw);
    const got = pix(x, y);
    return {
      t,
      px: g.pxAt(t),
      x,
      y,
      exp,
      outOfGamut: raw.some((v) => v < -0.002 || v > 1.002),
      got,
      diff: Math.max(...exp.map((v, k) => Math.abs(v - got[k]))),
      edge: nearHard(t),
    };
  });

  // Harte Kante: der größte Farbsprung zwischen Nachbarpixeln in der Nähe der berechneten Stelle
  const hard: HardResult[] = hardTs.slice(0, 6).map((h) => {
    let bestJump = -1;
    let gotT: number | null = null;
    for (let i = 0; i + 1 < path.length; i++) {
      const pa = g.pxAt(ts[i]);
      const pb = g.pxAt(ts[i + 1]);
      // nur echte Nachbarn auf dem Weg, nahe der berechneten Stelle
      if (Math.abs(pa - pb) > 2 || Math.min(Math.abs(pa - g.pxAt(h)), Math.abs(pb - g.pxAt(h))) > 4) continue;
      const a = pix(...path[i]);
      const b = pix(...path[i + 1]);
      const jump = Math.max(...a.map((v, k) => Math.abs(v - b[k])));
      if (jump > bestJump) {
        bestJump = jump;
        gotT = (ts[i] + ts[i + 1]) / 2;
      }
    }
    return { t: h, expPx: g.pxAt(h), gotPx: bestJump > 40 && gotT !== null ? g.pxAt(gotT) : null };
  });

  // Streifen: bis zu 300 Pixel entlang des Messwegs, sortiert nach t
  const order = path.map((p, i) => i).sort((a, b) => ts[a] - ts[b]);
  const step = Math.max(1, Math.floor(order.length / 300));
  const strip = order.filter((_, i) => i % step === 0).map((i) => pix(...path[i]));
  return { key, samples, hard, strip };
}

/** Welcher Raum gilt wirklich? CSS Color 4, 13.3: ohne Angabe Oklab, nur legacy-Farben in sRGB */
function effectiveSpace(s: State): { space: Space2; why: string } {
  if (s.space !== 'default') return { space: s.space, why: `ausdrücklich: ${interpCss(s.space)}` };
  const items = PRESETS.find((p) => p.value === s.stops)!.items;
  const allLegacy = items.every((it) => it.kind === 'hint' || it.c.legacy);
  return allLegacy
    ? { space: 'srgb', why: 'Standard: alle Farben sind legacy (hex, Namen, rgb(), hsl()), also sRGB' }
    : { space: 'oklab', why: 'Standard: mindestens eine Farbe ist nicht legacy, also Oklab' };
}

/* ---------- Komponente ---------- */

export default function GradientLabPlayground() {
  const [s, setS] = useState<State>(START);
  const [rendered, setRendered] = useState<{ css: string; bg: string; w: number; h: number } | null>(null);
  const [m, setM] = useState<Measure | null>(null);
  const runId = useRef(0);
  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch }));

  const grad = gradientCss(s);
  const g = geometry(s, s.w, s.h);
  const eff = effectiveSpace(s);
  const stops = resolveStops(PRESETS.find((p) => p.value === s.stops)!.items);
  const key = `${grad}|${s.w}|${s.h}`;

  // Overlay: Gradientenlinie, Endform oder Messkreis, dazu die Messpunkte
  const samplesNow = m && m.key === key ? m.samples : [];
  const { pad, overlay } = buildOverlay(s, g, samplesNow);

  const shownCss = `.box {\n  width: ${s.w}px;\n  height: ${s.h}px;\n  background-image: ${grad};\n}`;
  const css = `body{padding:8px}.stage{position:relative;width:fit-content;padding:${pad}px}.ov{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}\n${shownCss}`;
  const html = `<div class="stage"><div class="box"></div>${s.overlay ? overlay : ''}</div>`;

  const onRender = useCallback(
    (doc: Document) => {
      const el = doc.querySelector('.box');
      const win = doc.defaultView;
      if (!el || el.nodeType !== 1 || !win) return;
      const r = el.getBoundingClientRect();
      setRendered({ css: doc.getElementById('pg-css')?.textContent ?? '', bg: win.getComputedStyle(el).backgroundImage, w: r.width, h: r.height });
    },
    [],
  );

  // Pixel-Messung am Abbild, leicht verzögert (Regler erzeugen viele Änderungen)
  useEffect(() => {
    const id = ++runId.current;
    const timer = window.setTimeout(async () => {
      try {
        const data = await snapshot(grad, s.w, s.h);
        if (id !== runId.current) return;
        setM(measure(s, geometry(s, s.w, s.h), data, key));
      } catch (e) {
        if (id !== runId.current) return;
        setM({ key, samples: [], hard: [], strip: [], error: e instanceof Error ? e.message : String(e) });
      }
    }, 150);
    return () => window.clearTimeout(timer);
    // s steckt vollständig in key, soweit es die Messung betrifft
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const fresh = m && m.key === key ? m : null;
  const live = rendered && rendered.css === css ? rendered : null;
  const okCount = fresh ? fresh.samples.filter((x) => x.diff <= 3).length : 0;

  const computed: ComputedValue[] = [];
  if (live) computed.push({ label: 'Box', value: `${fmt(live.w, 2)} × ${fmt(live.h, 2)} px`, hint: 'getBoundingClientRect in der Vorschau' });
  if (s.type === 'linear') {
    computed.push({
      label: 'Winkel der Linie',
      value: `${fmt(g.A, 2)}°`,
      hint: s.dir.startsWith('to ') && s.dir.split(' ').length === 3 ? 'berechnet: senkrecht zur Diagonale der Nachbarecken' : 'berechnet',
    });
    computed.push({ label: 'Länge der Linie', value: `${fmt(g.L, 2)} px`, hint: 'berechnet: |W·sin A| + |H·cos A|' });
  }
  if (s.type === 'radial') computed.push({ label: 'Endform', value: `${fmt(g.rx, 2)} × ${fmt(g.ry, 2)} px`, hint: `berechnet: Halbachsen bei ${s.shape} ${s.size}` });
  if (s.type === 'conic') computed.push({ label: 'Messkreis', value: `r = ${fmt(g.R, 1)} px`, hint: `Umfang ${fmt(2 * Math.PI * g.R, 1)} px = 360°` });
  computed.push({ label: 'Interpolation', value: eff.space, hint: eff.why });
  if (fresh && !fresh.error) computed.push({ label: 'Stichproben', value: `${okCount} von ${fresh.samples.length} passen`, hint: 'Pixel aus dem Abbild, Toleranz ±3 je Kanal' });

  return (
    <Playground
      title="Verlaufs-Labor: Gradientenlinie, Stopps, Farbraum"
      task={
        <p>
          Stell Typ, Richtung, Stopps und Farbraum ein. Das Labor rechnet nach der Spezifikation, wo jeder Stopp liegt und welche Farbe an
          neun Stellen herauskommen muss. Dann zeichnet der Browser dieselbe Box als Bild, und das Labor liest dort die Pixel. Probier{' '}
          <code>to top right</code> mit einer breiten Box, dann „blue → yellow“ mit Standard und mit <code>in oklab</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Typ"
            value={s.type}
            options={[
              { value: 'linear', label: 'linear' },
              { value: 'radial', label: 'radial' },
              { value: 'conic', label: 'conic' },
            ]}
            onChange={(v) => set({ type: v })}
          />
          <Toggle label="repeating-*" checked={s.repeating} onChange={(v) => set({ repeating: v })} hint="Wiederholt die Stopps zwischen erstem und letztem" />
          {s.type === 'linear' && (
            <Select
              label="Richtung"
              value={s.dir}
              options={[
                { value: 'angle', label: 'Winkel (Regler)' },
                { value: 'to top', label: 'to top' },
                { value: 'to right', label: 'to right' },
                { value: 'to bottom', label: 'to bottom' },
                { value: 'to left', label: 'to left' },
                { value: 'to top right', label: 'to top right' },
                { value: 'to bottom right', label: 'to bottom right' },
                { value: 'to bottom left', label: 'to bottom left' },
                { value: 'to top left', label: 'to top left' },
              ]}
              onChange={(v) => set({ dir: v })}
            />
          )}
          {((s.type === 'linear' && s.dir === 'angle') || s.type === 'conic') && (
            <Slider label={s.type === 'conic' ? 'from (Startwinkel)' : 'Winkel'} value={s.angle} min={0} max={360} step={5} unit="deg" onChange={(v) => set({ angle: v })} />
          )}
          {s.type === 'radial' && (
            <>
              <Segmented
                label="Form"
                value={s.shape}
                options={[
                  { value: 'ellipse', label: 'ellipse' },
                  { value: 'circle', label: 'circle' },
                ]}
                onChange={(v) => set({ shape: v })}
              />
              <Select
                label="Größe"
                value={s.size}
                options={[
                  { value: 'farthest-corner', label: 'farthest-corner (Standard)' },
                  { value: 'closest-side', label: 'closest-side' },
                  { value: 'farthest-side', label: 'farthest-side' },
                  { value: 'closest-corner', label: 'closest-corner' },
                ]}
                onChange={(v) => set({ size: v })}
              />
            </>
          )}
          {s.type !== 'linear' && (
            <Select
              label="Mittelpunkt (at)"
              value={s.pos}
              options={[
                { value: 'center', label: 'center' },
                { value: '25% 25%', label: '25% 25%' },
                { value: '70% 40%', label: '70% 40%' },
                { value: '20% 80%', label: '20% 80%' },
              ]}
              onChange={(v) => set({ pos: v })}
            />
          )}
          <Select label="Stopps" value={s.stops} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={(v) => set({ stops: v })} />
          <Select label="Farbraum" value={s.space} options={SPACES} onChange={(v) => set({ space: v })} />
          <Slider label="Breite der Box" value={s.w} min={60} max={320} step={10} unit="px" onChange={(v) => set({ w: v })} />
          <Slider label="Höhe der Box" value={s.h} min={40} max={240} step={10} unit="px" onChange={(v) => set({ h: v })} />
          <Toggle label="Linie und Messpunkte zeigen" checked={s.overlay} onChange={(v) => set({ overlay: v })} />
        </>
      }
      preview={<LivePreview title="Vorschau: Verlauf mit Gradientenlinie" html={html} css={css} minHeight={140} onRender={onRender} />}
      aside={<Results s={s} g={g} m={fresh} bg={live?.bg ?? null} stops={stops} />}
      computed={computed}
      result={<Explain s={s} g={g} m={fresh} eff={eff} />}
      code={[{ lang: 'css', code: shownCss }]}
      note={
        <>
          Gemessen: <code>getBoundingClientRect</code> und <code>getComputedStyle</code> in der Vorschau sowie Pixel aus einem Abbild. Für
          das Abbild zeichnet der Browser eine gleich große Box mit demselben <code>background-image</code> als SVG-Bild
          (<code>foreignObject</code>) in ein Canvas, das Labor liest es mit <code>getImageData</code>. Das ist dieselbe Render-Engine, aber
          nicht das iframe selbst. Berechnet: Winkel, Linienlänge, Stopp-Positionen und Sollfarben nach CSS Images 3/4 und CSS Color 4
          (eigene Umrechnung, Oklab-Matrizen nach Björn Ottosson). Farben außerhalb von sRGB schneidet die Rechnung einfach ab, der Browser
          kann anders abbilden. Mehr zu Farbräumen in <Link href="/css/farben/">Farben und Farbräume</Link>.
        </>
      }
    />
  );
}

/* ---------- Overlay im iframe ---------- */

function buildOverlay(s: State, g: Geo, samples: Sample[]): { pad: number; overlay: string } {
  const r = (n: number) => Math.round(n * 10) / 10;
  let need = 14;
  const parts: string[] = [];
  if (s.type === 'linear') {
    const sx = g.cx - (g.dx * g.L) / 2;
    const sy = g.cy - (g.dy * g.L) / 2;
    const ex = g.cx + (g.dx * g.L) / 2;
    const ey = g.cy + (g.dy * g.L) / 2;
    for (const [x, y] of [
      [sx, sy],
      [ex, ey],
    ])
      need = Math.max(need, -x + 22, x - g.W + 22, -y + 22, y - g.H + 22);
    const px = -g.dy;
    const py = g.dx;
    const k = Math.max(g.W, g.H);
    parts.push(`<line x1="${r(sx)}" y1="${r(sy)}" x2="${r(ex)}" y2="${r(ey)}" stroke="#1e1226" stroke-width="2"/>`);
    for (const [x, y, dash] of [
      [sx, sy, '4 4'],
      [g.cx, g.cy, '2 4'],
      [ex, ey, '4 4'],
    ] as [number, number, string][])
      parts.push(`<line x1="${r(x - px * k)}" y1="${r(y - py * k)}" x2="${r(x + px * k)}" y2="${r(y + py * k)}" stroke="#1e1226" stroke-width="1" stroke-dasharray="${dash}" opacity=".7"/>`);
    parts.push(`<circle cx="${r(sx)}" cy="${r(sy)}" r="4" fill="#fff" stroke="#1e1226" stroke-width="2"/>`);
    parts.push(`<circle cx="${r(ex)}" cy="${r(ey)}" r="4" fill="#1e1226"/>`);
    parts.push(`<text x="${r(sx + 6)}" y="${r(sy - 6)}" fill="#1e1226" font-size="11" font-family="system-ui">0%</text>`);
    parts.push(`<text x="${r(ex + 6)}" y="${r(ey - 6)}" fill="#1e1226" font-size="11" font-family="system-ui">100%</text>`);
  } else if (s.type === 'radial') {
    need = Math.max(need, g.rx - g.cx + 6, g.cx + g.rx - g.W + 6, g.ry - g.cy + 6, g.cy + g.ry - g.H + 6);
    parts.push(`<ellipse cx="${r(g.cx)}" cy="${r(g.cy)}" rx="${r(g.rx)}" ry="${r(g.ry)}" fill="none" stroke="#1e1226" stroke-width="1.5" stroke-dasharray="5 4"/>`);
    const dir = g.W - g.cx >= g.cx ? 1 : -1;
    parts.push(`<line x1="${r(g.cx)}" y1="${r(g.cy)}" x2="${r(g.cx + dir * g.rx)}" y2="${r(g.cy)}" stroke="#1e1226" stroke-width="2"/>`);
    parts.push(`<circle cx="${r(g.cx)}" cy="${r(g.cy)}" r="4" fill="#fff" stroke="#1e1226" stroke-width="2"/>`);
  } else {
    parts.push(`<circle cx="${r(g.cx)}" cy="${r(g.cy)}" r="${r(g.R)}" fill="none" stroke="#1e1226" stroke-width="1.5" stroke-dasharray="5 4"/>`);
    const a = rad(s.angle);
    parts.push(`<line x1="${r(g.cx)}" y1="${r(g.cy)}" x2="${r(g.cx + g.R * 1.25 * Math.sin(a))}" y2="${r(g.cy - g.R * 1.25 * Math.cos(a))}" stroke="#1e1226" stroke-width="2"/>`);
    parts.push(`<circle cx="${r(g.cx)}" cy="${r(g.cy)}" r="4" fill="#fff" stroke="#1e1226" stroke-width="2"/>`);
  }
  for (const smp of samples) parts.push(`<circle cx="${smp.x + 0.5}" cy="${smp.y + 0.5}" r="3.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="${smp.x + 0.5}" cy="${smp.y + 0.5}" r="3.5" fill="none" stroke="#c21366" stroke-width="1.5"/>`);
  const pad = Math.ceil(Math.min(120, need));
  const w = g.W + 2 * pad;
  const h = g.H + 2 * pad;
  return {
    pad,
    overlay: `<svg class="ov" width="${w}" height="${h}" viewBox="${-pad} ${-pad} ${w} ${h}" aria-hidden="true">${parts.join('')}</svg>`,
  };
}

/* ---------- Ergebnisse ---------- */

function Results({ s, g, m, bg, stops }: { s: State; g: Geo; m: Measure | null; bg: string | null; stops: RStop[] }) {
  const stripRef = useRef<HTMLCanvasElement>(null);
  const expRef = useRef<HTMLCanvasElement>(null);
  const space = effectiveSpace(s).space;

  // Streifen: oben gemessen (Pixel entlang des Messwegs), unten berechnet
  useEffect(() => {
    const a = stripRef.current;
    const b = expRef.current;
    if (!a || !b || !m || m.error || m.strip.length === 0) return;
    const n = m.strip.length;
    a.width = n;
    a.height = 1;
    b.width = 200;
    b.height = 1;
    const ca = a.getContext('2d');
    const cb = b.getContext('2d');
    if (!ca || !cb) return;
    const ia = ca.createImageData(n, 1);
    m.strip.forEach((c, i) => ia.data.set([...c, 255], i * 4));
    ca.putImageData(ia, 0, 0);
    // Sollwerte über denselben t-Bereich wie der Messweg
    const path = probePath(s, g);
    const ts = path.map(([x, y]) => g.tAt(x + 0.5, y + 0.5));
    const t0 = Math.min(...ts);
    const t1 = Math.max(...ts);
    const ib = cb.createImageData(200, 1);
    for (let i = 0; i < 200; i++) ib.data.set([...to255(colorAt(stops, t0 + ((t1 - t0) * (i + 0.5)) / 200, space, s.repeating)), 255], i * 4);
    cb.putImageData(ib, 0, 0);
  }, [m, s, g, stops, space]);

  return (
    <div className="pg-diagram vs-out">
      {bg && (
        <p className="vs-serial">
          <code>getComputedStyle(box).backgroundImage</code> in der Vorschau:
          <code className="vs-val">{bg}</code>
        </p>
      )}
      {!m && <p className="vs-wait">Messung läuft …</p>}
      {m?.error && (
        <p className="vs-warn" role="status">
          Das Abbild ließ sich nicht auslesen ({m.error}). Ohne Pixel bleibt nur die Rechnung.
        </p>
      )}
      {m && !m.error && (
        <>
          <div className="vs-strip">
            <span>Gemessen: Pixel entlang des Messwegs (von 0 % nach rechts)</span>
            <canvas ref={stripRef} aria-hidden="true" />
            <span>Berechnet: dieselbe Strecke aus Stopps und Farbraum</span>
            <canvas ref={expRef} aria-hidden="true" />
          </div>
          <div className="vs-table-wrap" tabIndex={0} role="region" aria-label="Stichproben, waagerecht scrollbar">
            <table className="vs-table">
              <caption>Neun Stichproben auf dem Messweg (rote Ringe in der Vorschau)</caption>
              <thead>
                <tr>
                  <th scope="col">Position</th>
                  <th scope="col">{s.type === 'conic' ? 'Bogen' : 'Strecke'}</th>
                  <th scope="col">Berechnet</th>
                  <th scope="col">Gemessen</th>
                  <th scope="col">Δ max</th>
                </tr>
              </thead>
              <tbody>
                {m.samples.map((x, i) => (
                  <tr key={i}>
                    <th scope="row">{s.type === 'conic' ? `${fmt(x.t * 360, 1)}°` : `${fmt(x.t * 100, 1)} %`}</th>
                    <td>{fmt(x.px, 1)} px</td>
                    <td>
                      <span className="vs-sw" style={{ background: rgbCss(x.exp) }} />
                      {x.exp.join(' ')}
                      {x.outOfGamut ? ' *' : ''}
                    </td>
                    <td>
                      <span className="vs-sw" style={{ background: rgbCss(x.got) }} />
                      {x.got.join(' ')}
                    </td>
                    <td className={x.diff > 3 && !x.edge ? 'vs-bad' : undefined}>
                      {x.diff}
                      {x.edge ? ' (Kante)' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {m.samples.some((x) => x.outOfGamut) && (
            <p className="vs-warn">
              * Die berechnete Farbe liegt außerhalb von sRGB. Die Rechnung schneidet die Kanäle einfach ab. Der Browser darf anders abbilden.
              Passt der Messwert trotzdem, hat Chrome hier ebenfalls abgeschnitten.
            </p>
          )}
          {m.hard.length > 0 && (
            <div className="vs-table-wrap" tabIndex={0} role="region" aria-label="Harte Kanten, waagerecht scrollbar">
              <table className="vs-table">
                <caption>Harte Kanten: berechnete Stelle und größter Farbsprung im Abbild</caption>
                <thead>
                  <tr>
                    <th scope="col">Stopp</th>
                    <th scope="col">Berechnet</th>
                    <th scope="col">Gemessen</th>
                    <th scope="col">Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {m.hard.map((h, i) => (
                    <tr key={i}>
                      <th scope="row">{s.type === 'conic' ? `${fmt(h.t * 360, 1)}°` : `${fmt(h.t * 100, 1)} %`}</th>
                      <td>{fmt(h.expPx, 1)} px</td>
                      <td>{h.gotPx === null ? 'kein Sprung' : `${fmt(h.gotPx, 1)} px`}</td>
                      <td className={h.gotPx === null || Math.abs(h.gotPx - h.expPx) > 1 ? 'vs-bad' : undefined}>
                        {h.gotPx === null ? '–' : `${fmt(Math.abs(h.gotPx - h.expPx), 1)} px`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Winkel vom Mittelpunkt direkt zur genannten Ecke (zum Vergleich, nicht benutzt) */
function cornerAngle(dir: Dir, W: number, H: number) {
  const x = dir.includes('right') ? W / 2 : -W / 2;
  const y = dir.includes('top') ? -H / 2 : H / 2;
  return (deg(Math.atan2(x, -y)) + 360) % 360;
}

function Explain({ s, g, m, eff }: { s: State; g: Geo; m: Measure | null; eff: { space: Space2; why: string } }) {
  const lines: ReactNode[] = [];
  if (s.type === 'linear') {
    if (s.dir.split(' ').length === 3) {
      lines.push(
        <p key="corner">
          <code>{s.dir}</code> ist kein fester Winkel. Die Linie steht senkrecht auf der Diagonale durch die beiden Nachbarecken, hier{' '}
          {fmt(g.A, 2)}° bei {s.w} × {s.h} px. Deshalb liegt die 50-%-Farbe (gestrichelt in der Mitte) genau auf dieser Diagonale, und die
          genannte Ecke bekommt genau 100 %.
          {s.w !== s.h
            ? ` Eine Linie direkt zur Ecke hätte ${fmt(cornerAngle(s.dir, s.w, s.h), 2)}°. Diese Richtung wird nicht benutzt.`
            : ' Bei einem Quadrat ist das zufällig dieselbe Richtung wie zur Ecke.'}
        </p>,
      );
    } else {
      lines.push(
        <p key="lin">
          Die Gradientenlinie läuft durch die Mitte im Winkel {fmt(g.A, 1)}°. Ihre Länge ist so gewählt, dass die Senkrechten durch 0 % und 100 %
          gerade die äußersten Ecken berühren: {fmt(g.L, 1)} px. Stopp-Positionen in Prozent beziehen sich auf diese Länge, nicht auf die Breite
          der Box.
        </p>,
      );
    }
  }
  if (s.type === 'radial')
    lines.push(
      <p key="rad">
        Die Gradientenlinie ist hier ein Strahl vom Mittelpunkt bis zur Endform ({fmt(g.rx, 1)} px waagerecht). 100 % liegt auf der gestrichelten
        Endform. {s.shape === 'ellipse' && (s.size === 'closest-corner' || s.size === 'farthest-corner') ? `Bei ${s.size} behält die Ellipse das Seitenverhältnis von ${s.size === 'closest-corner' ? 'closest-side' : 'farthest-side'} und geht durch die Ecke.` : ''}
      </p>,
    );
  if (s.type === 'conic')
    lines.push(
      <p key="con">
        Beim konischen Verlauf laufen die Stopps im Uhrzeigersinn um den Mittelpunkt, ab {s.angle}° (0° = oben). 100 % sind 360°. Der Abstand
        zum Mittelpunkt spielt keine Rolle, deshalb misst das Labor auf einem Kreis.
      </p>,
    );
  lines.push(
    <p key="space">
      Farbraum: <strong>{eff.space}</strong>. {eff.why}.
    </p>,
  );
  if (m && !m.error) {
    const bad = m.samples.filter((x) => x.diff > 3 && !x.edge);
    lines.push(
      bad.length === 0 ? (
        <p key="ok">Alle Stichproben außerhalb harter Kanten liegen höchstens 3 Stufen (von 255) neben der Rechnung.</p>
      ) : (
        <p key="bad">
          {bad.length} Stichprobe{bad.length > 1 ? 'n weichen' : ' weicht'} um mehr als 3 Stufen ab (größte: {Math.max(...bad.map((x) => x.diff))}).
          {s.stops === 'hinweis'
            ? s.space === 'oklch-longer'
              ? ' Gemessen in Chrome 156: Mit Farbhinweis und longer hue dreht der Verlauf mehrfach um den Farbkreis. Laut Spezifikation verschiebt der Hinweis nur die Gewichtung, der Weg zwischen den beiden Stopps bleibt einer. Das Bild passt zu der Annahme, dass Chrome den Hinweis durch Zwischenstopps ersetzt, und jedes Stück nimmt einzeln den langen Weg.'
              : ' Gemessen in Chrome 156: Nahe am ersten Stopp, wo die Kurve des Farbhinweises steil ist, weicht der Browser ab. Das passt zu einer stückweisen Annäherung der Kurve. Die Spezifikation definiert die Kurve exakt.'
            : m.samples.some((x) => x.outOfGamut)
              ? ' Mindestens eine Sollfarbe liegt außerhalb von sRGB, dort bildet der Browser anders ab als die Rechnung.'
              : ' Das ist eine echte Abweichung zwischen Rechnung und Browser.'}
        </p>
      ),
    );
  }
  return <>{lines}</>;
}
