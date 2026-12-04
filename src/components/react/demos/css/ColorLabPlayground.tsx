'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/farben.css';

// Farblabor: OKLCH- und HSL-Regler nebeneinander. Die Vorschau malt die Farben mit CSS, die Seite liest
// getComputedStyle im iframe (Serialisierung) und malt dieselben Werte in eine Canvas auf der Seite,
// um echte Pixel mit getImageData zurückzulesen. Daneben rechnet die Seite selbst: OKLCH → sRGB und
// → Display P3 mit den Matrizen aus dem Beispielcode von CSS Color 4 (§19, conversions.js), Clipping und
// das CSS-Gamut-Mapping „Binary Search with Local MINDE“ (§14.2.2). Abweichungen werden markiert.

type PresetId = 'start' | 'blau' | 'gelb' | 'p3' | 'weit' | 'weiss' | 'grau' | 'eigene';

interface State {
  preset: PresetId;
  /** OKLCH: L in Prozent (0–100), C als Zahl (0–0.4), H in Grad */
  okL: number;
  okC: number;
  okH: number;
  /** HSL: H in Grad, S und L in Prozent */
  hslH: number;
  hslS: number;
  hslL: number;
  /** Zusätzlich eine Canvas mit colorSpace display-p3 auslesen */
  p3: boolean;
}

const BASE: Omit<State, 'preset'> = { okL: 70, okC: 0.12, okH: 264, hslH: 240, hslS: 100, hslL: 50, p3: false };

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'start', label: 'Gleiche Helligkeit? HSL L 50 % gegen OKLCH L 70 %', patch: {} },
  { value: 'blau', label: 'Blau aus der Spezifikation: hsl(240 100% 50%)', patch: { okL: 45.2, okC: 0.313, okH: 264.1 } },
  { value: 'gelb', label: 'Gelb aus der Spezifikation: hsl(60 100% 50%)', patch: { okL: 96.8, okC: 0.211, okH: 109.8, hslH: 60 } },
  { value: 'p3', label: 'Außerhalb von sRGB, innerhalb von P3: oklch(70% 0.29 350)', patch: { okL: 70, okC: 0.29, okH: 350, hslH: 320 } },
  { value: 'weit', label: 'Auch außerhalb von P3: oklch(70% 0.37 145)', patch: { okL: 70, okC: 0.37, okH: 145, hslH: 120 } },
  { value: 'weiss', label: 'L = 100 % mit Chroma: oklch(100% 0.1 30)', patch: { okL: 100, okC: 0.1, okH: 30, hslH: 15, hslL: 100 } },
  { value: 'grau', label: 'Chroma 0: Farbton wirkungslos', patch: { okL: 60, okC: 0, okH: 200, hslH: 200, hslS: 0 } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'start', ...BASE };
const HUES = Array.from({ length: 12 }, (_, i) => i * 30);

/** Zahl für CSS: höchstens n Nachkommastellen, Punkt als Trenner */
const cssNum = (n: number, d = 4) => String(Number(n.toFixed(d)) || 0);
/** Anzeige mit Komma */
const fmt = (n: number, d = 3) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const fmtF = (n: number, d = 3) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });

/* ---------- Umrechnung: Beispielcode aus CSS Color 4, §19 (conversions.js) ---------- */

type V3 = [number, number, number];
type M3 = [V3, V3, V3];
const mm = (M: M3, v: V3): V3 => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
const map3 = (v: V3, f: (x: number) => number): V3 => [f(v[0]), f(v[1]), f(v[2])];

/** sRGB- und Display-P3-Transferfunktion (beide identisch), erweitert auf negative Werte */
const gam = (v: V3) => map3(v, (x) => {
  const s = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  return a > 0.0031308 ? s * (1.055 * Math.pow(a, 1 / 2.4) - 0.055) : 12.92 * x;
});
const lin = (v: V3) => map3(v, (x) => {
  const s = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  return a <= 0.04045 ? x / 12.92 : s * Math.pow((a + 0.055) / 1.055, 2.4);
});

const XYZ_TO_LIN_SRGB: M3 = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const LIN_SRGB_TO_XYZ: M3 = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_TO_LIN_P3: M3 = [
  [446124 / 178915, -333277 / 357830, -72051 / 178915],
  [-14852 / 17905, 63121 / 35810, 423 / 17905],
  [11844 / 330415, -50337 / 660830, 316169 / 330415],
];
const OKLAB_TO_LMS: M3 = [
  [1, 0.3963377773761749, 0.2158037573099136],
  [1, -0.1055613458156586, -0.0638541728258133],
  [1, -0.0894841775298119, -1.2914855480194092],
];
const LMS_TO_XYZ: M3 = [
  [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
  [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
  [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];
const XYZ_TO_LMS: M3 = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_TO_OKLAB: M3 = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.4285922420485799, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];

/** OKLCH (L 0–1, C, H in Grad) → OKLab */
const oklchToOklab = ([L, C, H]: V3): V3 => [L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180)];
const oklabToXyz = (lab: V3) => mm(LMS_TO_XYZ, map3(mm(OKLAB_TO_LMS, lab), (c) => c ** 3));
/** OKLCH → sRGB (0–1, ungeklippt: Werte außerhalb 0–1 heißen „außerhalb des Gamuts“) */
const oklchToSrgb = (c: V3) => gam(mm(XYZ_TO_LIN_SRGB, oklabToXyz(oklchToOklab(c))));
const oklchToP3 = (c: V3) => gam(mm(XYZ_TO_LIN_P3, oklabToXyz(oklchToOklab(c))));
/** sRGB (0–1) → OKLab. Math.cbrt behält das Vorzeichen, wie im Beispielcode verlangt. */
const srgbToOklab = (rgb: V3) => mm(LMS_TO_OKLAB, map3(mm(XYZ_TO_LMS, mm(LIN_SRGB_TO_XYZ, lin(rgb))), Math.cbrt));

/** HSL → sRGB (0–1), Beispielcode aus CSS Color 4, §7.1 */
function hslToSrgb(h: number, s: number, l: number): V3 {
  const hh = ((h % 360) + 360) % 360;
  const ss = s / 100;
  const ll = l / 100;
  const f = (n: number) => {
    const k = (n + hh / 30) % 12;
    const a = ss * Math.min(ll, 1 - ll);
    return ll - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}

// Toleranz für den Gamut-Test: Die Beispielwerte der Spezifikation sind auf drei Stellen gerundet
// und landen sonst um 0,0001 neben dem Würfel (z.B. Gelb mit G = 1,00013).
const EPS = 5e-4;
const inGamut = (v: V3) => v.every((x) => x >= -EPS && x <= 1 + EPS);
const clip = (v: V3) => map3(v, (x) => Math.min(1, Math.max(0, x)));
const deltaEOK = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const to255 = (v: V3) => map3(v, (x) => Math.round(x * 255));

/** CSS Color 4, §14.2.2: Binary Search Gamut Mapping with Local MINDE, Ziel sRGB */
function gamutMapSrgb(c: V3): V3 {
  const [L, C, H] = c;
  if (L >= 1) return [1, 1, 1];
  if (L <= 0) return [0, 0, 0];
  if (inGamut(oklchToSrgb(c))) return clip(oklchToSrgb(c));
  const JND = 0.02;
  const epsilon = 0.0001;
  const clipOf = (cur: V3) => clip(oklchToSrgb(cur));
  const delta = (clipped: V3, cur: V3) => deltaEOK(srgbToOklab(clipped), oklchToOklab(cur));
  let current: V3 = [L, C, H];
  let clipped = clipOf(current);
  let E = delta(clipped, current);
  if (E < JND) return clipped;
  let min = 0;
  let max = C;
  let minInGamut = true;
  while (max - min > epsilon) {
    const chroma = (min + max) / 2;
    current = [L, chroma, H];
    if (minInGamut && inGamut(oklchToSrgb(current))) {
      min = chroma;
      continue;
    }
    clipped = clipOf(current);
    E = delta(clipped, current);
    if (E < JND) {
      if (JND - E < epsilon) return clipped;
      minInGamut = false;
      min = chroma;
    } else {
      max = chroma;
    }
  }
  return clipped;
}

/** Relative Luminanz Y aus sRGB 0–255 (Formel wie in WCAG 2.2) */
const luminance = (rgb: V3) => {
  const l = lin(map3(rgb, (x) => x / 255));
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
/** Grau mit derselben Luminanz (0–255) */
const grayOf = (Y: number) => Math.round(gam([Y, Y, Y])[0] * 255);

const near = (a: V3, b: V3, tol = 1) => a.every((x, i) => Math.abs(x - b[i]) <= tol);
const rgbCss = (v: V3) => `rgb(${v[0]}, ${v[1]}, ${v[2]})`;
const hex2 = (n: number) => n.toString(16).padStart(2, '0');

/** Parst rgb()/rgba() mit Kommas oder color(srgb …) aus getComputedStyle. Ergebnis 0–255. */
function parseSrgb(s: string): V3 | null {
  const m = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const c = /^color\(srgb ([-\d.e]+|none) ([-\d.e]+|none) ([-\d.e]+|none)/.exec(s);
  if (c) return [c[1], c[2], c[3]].map((x) => (x === 'none' ? 0 : Number(x) * 255)) as V3;
  return null;
}

/* ---------- Schreibweisen ---------- */

interface Chip {
  id: string;
  label: string;
  /** CSS-Wert für background-color */
  value: string;
  /** Erwartete Form laut CSS Color 4 (Entwurf Dezember 2026) bzw. CSSOM */
  spec: string;
  test: (measured: string, ctx: { okComputed: string }) => boolean;
  /** Erwartete sRGB-Werte (0–255) aus eigener Rechnung, wenn sinnvoll */
  rgb?: V3;
}

const isLegacyRgb = (m: string) => /^rgba?\(\d+(\.\d+)?, \d+(\.\d+)?, \d+(\.\d+)?(, [\d.]+)?\)$/.test(m);

function chipsFor(s: State): Chip[] {
  const rgbF = hslToSrgb(s.hslH, s.hslS, s.hslL);
  const rgb = to255(rgbF);
  const hex = `#${rgb.map(hex2).join('')}`;
  const w = Math.min(...rgbF) * 100;
  const b = (1 - Math.max(...rgbF)) * 100;
  const ok = `oklch(${cssNum(s.okL, 1)}% ${cssNum(s.okC, 3)} ${cssNum(s.okH, 1)})`;
  const p3 = oklchToP3([s.okL / 100, s.okC, s.okH]);
  const hsl = (h: string) => `hsl(${h} ${cssNum(s.hslS, 1)}% ${cssNum(s.hslL, 1)}%)`;
  return [
    { id: 'hex', label: 'Hex', value: hex, spec: 'rgb() mit Kommas', test: isLegacyRgb, rgb },
    { id: 'hex8', label: 'Hex mit Alpha (8 Stellen)', value: `${hex}80`, spec: 'rgba() mit Kommas', test: (m) => isLegacyRgb(m) && m.startsWith('rgba('), rgb },
    { id: 'rgbm', label: 'rgb() modern mit / Alpha', value: `rgb(${rgb.join(' ')} / 50%)`, spec: 'rgba() mit Kommas', test: (m) => isLegacyRgb(m) && m.startsWith('rgba('), rgb },
    { id: 'hslm', label: 'hsl() modern', value: hsl(cssNum(s.hslH, 1)), spec: 'rgb() mit Kommas', test: isLegacyRgb, rgb },
    { id: 'hsll', label: 'hsl() mit Kommas', value: `hsl(${cssNum(s.hslH, 1)}, ${cssNum(s.hslS, 1)}%, ${cssNum(s.hslL, 1)}%)`, spec: 'rgb() mit Kommas', test: isLegacyRgb, rgb },
    { id: 'hwb', label: 'hwb()', value: `hwb(${cssNum(s.hslH, 1)} ${cssNum(w, 1)}% ${cssNum(b, 1)}%)`, spec: 'rgb() mit Kommas', test: isLegacyRgb, rgb },
    { id: 'srgb', label: 'color(srgb …)', value: `color(srgb ${rgbF.map((x) => cssNum(x)).join(' ')})`, spec: 'bleibt color(srgb …)', test: (m) => m.startsWith('color(srgb '), rgb },
    { id: 'ok', label: 'oklch()', value: ok, spec: 'bleibt oklch(), L als Zahl 0–1', test: (m) => /^oklch\(\d/.test(m) && !m.includes('%') },
    { id: 'p3', label: 'color(display-p3 …), aus dem OKLCH-Wert', value: `color(display-p3 ${p3.map((x) => cssNum(x)).join(' ')})`, spec: 'bleibt color(display-p3 …)', test: (m) => m.startsWith('color(display-p3 ') },
    { id: 'oknone', label: 'oklch() mit none', value: `oklch(${cssNum(s.okL, 1)}% ${cssNum(s.okC, 3)} none)`, spec: 'oklch() mit none', test: (m) => /^oklch\([^)]*none/.test(m) },
    { id: 'hslnone', label: 'hsl() mit none', value: hsl('none'), spec: 'hsl(none …) (§16.2.2)', test: (m) => m.startsWith('hsl(none') },
    { id: 'rgbnone', label: 'rgb() mit none', value: `rgb(none ${rgb[1]} ${rgb[2]})`, spec: 'color(srgb none …) (§16.2.2)', test: (m) => m.startsWith('color(srgb none') },
    { id: 'cur', label: 'currentColor (color ist der OKLCH-Wert)', value: 'currentColor', spec: 'verwendeter Wert = Wert von color (CSSOM)', test: (m, c) => m === c.okComputed },
    { id: 'tr', label: 'transparent', value: 'transparent', spec: 'rgba(0, 0, 0, 0)', test: (m) => m === 'rgba(0, 0, 0, 0)' },
    { id: 'sys', label: 'Canvas (Systemfarbe)', value: 'Canvas', spec: 'sRGB-Wert als rgb()', test: isLegacyRgb },
  ];
}

/* ---------- Messung ---------- */

interface Read {
  key: string;
  ok: string;
  hsl: string;
  rowHsl: string[];
  rowOk: string[];
  chips: Record<string, string>;
}

interface Pixels {
  key: string;
  ok: V3;
  rowOk: V3[];
  p3: { supported: boolean; ok: V3 } | null;
  gamut: 'srgb' | 'p3' | 'rec2020' | 'kleiner als srgb';
}

/** Malt eine Farbe in eine 1×1-Canvas und liest das Pixel zurück */
function readPixel(ctx: CanvasRenderingContext2D, color: string): V3 {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

/** Playground: Farblabor mit OKLCH und HSL */
export default function ColorLabPlayground() {
  const [s, setS] = useState<State>(START);
  const [read, setRead] = useState<Read | null>(null);
  const [pix, setPix] = useState<Pixels | null>(null);
  const ctxRef = useRef<{ srgb: CanvasRenderingContext2D | null; p3: CanvasRenderingContext2D | null } | null>(null);
  const visRef = useRef<HTMLCanvasElement>(null);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, p3: p.p3, preset: id } : { ...p, preset: id }));
  };

  const okVal = `oklch(${cssNum(s.okL, 1)}% ${cssNum(s.okC, 3)} ${cssNum(s.okH, 1)})`;
  const hslVal = `hsl(${cssNum(s.hslH, 1)} ${cssNum(s.hslS, 1)}% ${cssNum(s.hslL, 1)}%)`;
  const chips = chipsFor(s);

  const colorCss = `.ok  { background-color: ${okVal}; }
.hsl { background-color: ${hslVal}; }

/* Reihen: nur der Farbton ändert sich (--h von 0 bis 330) */
.row-hsl i { background-color: hsl(var(--h) ${cssNum(s.hslS, 1)}% ${cssNum(s.hslL, 1)}%); }
.row-ok i  { background-color: oklch(${cssNum(s.okL, 1)}% ${cssNum(s.okC, 3)} var(--h)); }

/* Schreibweisen */
${chips.map((c) => (c.id === 'cur' ? `.c-cur { color: ${okVal}; background-color: currentColor; }` : `.c-${c.id} { background-color: ${c.value}; }`)).join('\n')}`;

  const layoutCss = `body{padding:12px;font:13px/1.35 system-ui,sans-serif;color:#1e1226}
.big{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}
.big figure{margin:0;min-width:0}
.big div{height:72px;border-radius:8px;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .15)}
.big figcaption,.cap{margin:4px 0 0;font:12px/1.35 ui-monospace,monospace;color:#5b4a63;overflow-wrap:anywhere}
.cap{margin:0 0 4px;font-family:system-ui,sans-serif}
.row{display:grid;grid-template-columns:3.6em repeat(12,minmax(0,1fr));gap:3px;align-items:center;margin:0 0 4px}
.row b{font:600 11px/1 system-ui,sans-serif;color:#5b4a63}
.row i{display:block;height:28px;border-radius:4px}
.chips{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 10px;margin:8px 0 0;padding:0;list-style:none}
.chips li{display:flex;gap:6px;align-items:center;min-width:0;color:#1e1226}
.chips i{flex:none;width:22px;height:22px;border-radius:4px;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .15)}
.chips span{font:11px/1.25 ui-monospace,monospace;overflow-wrap:anywhere;min-width:0}`;

  const html = `<div class="big"><figure><div class="ok"></div><figcaption>${okVal}</figcaption></figure><figure><div class="hsl"></div><figcaption>${hslVal}</figcaption></figure></div>
<p class="cap">Nur der Farbton ändert sich (0° bis 330°):</p>
<div class="row row-hsl"><b>HSL</b>${HUES.map((h) => `<i style="--h:${h}"></i>`).join('')}</div>
<div class="row row-ok"><b>OKLCH</b>${HUES.map((h) => `<i style="--h:${h}"></i>`).join('')}</div>
<p class="cap" style="margin-top:10px">Schreibweisen:</p>
<ul class="chips">${chips.map((c) => `<li><i class="c-${c.id}"></i><span>${c.value}</span></li>`).join('')}</ul>`;

  const fullCss = `${layoutCss}\n${colorCss}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const css = doc.getElementById('pg-css')?.textContent ?? '';
    const bg = (sel: string) => {
      const el = doc.querySelector(sel);
      return el && el.nodeType === 1 ? win.getComputedStyle(el).backgroundColor : '';
    };
    const all = (sel: string) => Array.from(doc.querySelectorAll(sel)).map((el) => win.getComputedStyle(el).backgroundColor);
    const chipVals: Record<string, string> = {};
    doc.querySelectorAll('.chips i').forEach((el) => {
      const cls = (el.getAttribute('class') ?? '').replace('c-', '');
      chipVals[cls] = win.getComputedStyle(el).backgroundColor;
    });
    setRead({
      key: css,
      ok: bg('.big .ok'),
      hsl: bg('.big .hsl'),
      rowHsl: all('.row-hsl i'),
      rowOk: all('.row-ok i'),
      chips: chipVals,
    });
  }, []);

  // Die Messung gehört zum aktuellen Stand, wenn das CSS im iframe dem aktuellen CSS entspricht.
  // Alle Farbwerte aus dem HTML stehen auch im CSS.
  const fresh = read && read.key === fullCss ? read : null;

  // Pixel zurücklesen: Canvas auf der Seite (nicht im iframe), sRGB und optional display-p3
  useEffect(() => {
    if (!fresh) return;
    if (!ctxRef.current) {
      const a = document.createElement('canvas');
      a.width = a.height = 1;
      const b = document.createElement('canvas');
      b.width = b.height = 1;
      let p3: CanvasRenderingContext2D | null = null;
      try {
        p3 = b.getContext('2d', { colorSpace: 'display-p3', willReadFrequently: true });
      } catch {
        p3 = null;
      }
      ctxRef.current = { srgb: a.getContext('2d', { willReadFrequently: true }), p3 };
    }
    const { srgb, p3 } = ctxRef.current;
    if (!srgb) return;
    const mq = (q: string) => window.matchMedia(`(color-gamut: ${q})`).matches;
    let p3Read: Pixels['p3'] = null;
    if (s.p3 && p3) {
      p3.clearRect(0, 0, 1, 1);
      p3.fillStyle = fresh.ok;
      p3.fillRect(0, 0, 1, 1);
      const img = p3.getImageData(0, 0, 1, 1);
      p3Read = { supported: img.colorSpace === 'display-p3', ok: [img.data[0], img.data[1], img.data[2]] };
    } else if (s.p3) {
      p3Read = { supported: false, ok: [0, 0, 0] };
    }
    setPix({
      key: fresh.key,
      ok: readPixel(srgb, fresh.ok),
      rowOk: fresh.rowOk.map((c) => readPixel(srgb, c)),
      p3: p3Read,
      gamut: mq('rec2020') ? 'rec2020' : mq('p3') ? 'p3' : mq('srgb') ? 'srgb' : 'kleiner als srgb',
    });
  }, [fresh, s.p3]);

  const px = pix && fresh && pix.key === fresh.key ? pix : null;

  // Eigene Rechnung für das große OKLCH-Feld
  const okc: V3 = [s.okL / 100, s.okC, s.okH];
  const raw = oklchToSrgb(okc);
  const rawP3 = oklchToP3(okc);
  const inS = inGamut(raw);
  const inP = inGamut(rawP3);
  const clipped = to255(clip(raw));
  const mapped = to255(gamutMapSrgb(okc));
  const lab = oklchToOklab(okc);
  const dClip = deltaEOK(srgbToOklab(clip(raw)), lab);
  const dMap = deltaEOK(srgbToOklab(gamutMapSrgb(okc)), lab);
  const p3Clip = to255(clip(rawP3));
  const clipCss = rgbCss(clipped);
  const mapCss = rgbCss(mapped);

  // Sichtbare Canvas: Canvas-Füllung mit dem gemessenen Wert, eigenes Clipping, eigenes Gamut-Mapping
  useEffect(() => {
    const cv = visRef.current;
    if (!cv || !px || !fresh) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width / 3;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = fresh.ok;
    ctx.fillRect(0, 0, w, cv.height);
    ctx.fillStyle = clipCss;
    ctx.fillRect(w, 0, w, cv.height);
    ctx.fillStyle = mapCss;
    ctx.fillRect(2 * w, 0, w, cv.height);
  }, [px, fresh, clipCss, mapCss]);

  const verdict = px
    ? near(px.ok, clipped) && near(px.ok, mapped)
      ? 'beides'
      : near(px.ok, clipped)
        ? 'clip'
        : near(px.ok, mapped)
          ? 'map'
          : 'weder'
    : null;

  const hslOwn = to255(hslToSrgb(s.hslH, s.hslS, s.hslL));
  const hslMeasured = fresh ? parseSrgb(fresh.hsl) : null;
  const hslOkL = srgbToOklab(hslToSrgb(s.hslH, s.hslS, s.hslL))[0];

  const computed: ComputedValue[] =
    fresh && px
      ? [
          { label: 'OKLCH-Feld: getComputedStyle', value: fresh.ok, hint: 'bleibt oklch(), L als Zahl' },
          { label: 'HSL-Feld: getComputedStyle', value: fresh.hsl, hint: 'sRGB-Wert als rgb()' },
          { label: 'OKLCH-Feld: Canvas-Pixel (sRGB)', value: rgbCss(px.ok), hint: 'getImageData einer sRGB-Canvas auf der Seite' },
          {
            label: 'Eigene Rechnung: sRGB, ungeklippt',
            value: raw.map((x) => fmt(x * 255, 1)).join(' · '),
            hint: inS ? 'im sRGB-Gamut' : 'außerhalb von sRGB (Wert < 0 oder > 255)',
          },
          {
            label: 'Eigene Rechnung: Display P3',
            value: rawP3.map((x) => fmtF(x, 3)).join(' · '),
            hint: inP ? 'im P3-Gamut (0 bis 1)' : 'außerhalb von P3',
          },
          { label: 'Clipping (eigene Rechnung)', value: rgbCss(clipped), hint: `ΔEOK zum Original ${fmtF(dClip, 4)}` },
          { label: 'CSS-Gamut-Mapping (eigene Rechnung)', value: rgbCss(mapped), hint: `ΔEOK zum Original ${fmtF(dMap, 4)}` },
          ...(px.p3
            ? [
                {
                  label: 'OKLCH-Feld: Canvas-Pixel (display-p3)',
                  value: px.p3.supported ? `${px.p3.ok.join(', ')}` : 'nicht unterstützt',
                  hint: px.p3.supported ? `eigene Rechnung, geklippt: ${p3Clip.join(', ')}` : 'getContext mit colorSpace display-p3',
                },
              ]
            : []),
          { label: 'Dieses Gerät: color-gamut', value: px.gamut, hint: 'matchMedia, größter passender Wert' },
          {
            label: 'Relative Luminanz Y',
            value: `OKLCH ${fmtF(luminance(px.ok), 3)} · HSL ${hslMeasured ? fmtF(luminance(hslMeasured), 3) : '?'}`,
            hint: 'aus den gemessenen sRGB-Werten',
          },
        ]
      : [];

  return (
    <Playground
      title="Farblabor: OKLCH und HSL"
      task={
        <p>
          Links steuerst du eine Farbe in <code>oklch()</code>, rechts eine in <code>hsl()</code>. Die Seite liest im Vorschau-iframe{' '}
          <code>getComputedStyle</code>, malt die Werte in eine Canvas und liest die Pixel mit <code>getImageData</code> zurück.
          Vergleich die beiden Reihen: Bei HSL bleibt L gleich, die gemessene Luminanz springt. Bei OKLCH bleibt sie fast gleich. Schieb
          dann die Chroma hoch, bis das Feld den sRGB-Gamut verlässt, und schau, was die Canvas daraus macht.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Beispiel" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <fieldset className="pg-field frb-group">
            <legend className="pg-field-head">OKLCH</legend>
            <Slider label="L (Lightness)" value={s.okL} min={0} max={100} step={0.1} unit="%" onChange={(v) => set({ okL: v })} />
            <Slider label="C (Chroma)" value={s.okC} min={0} max={0.4} step={0.001} onChange={(v) => set({ okC: v })} />
            <Slider label="H (Farbton)" value={s.okH} min={0} max={360} step={0.1} unit="°" onChange={(v) => set({ okH: v })} />
          </fieldset>
          <fieldset className="pg-field frb-group">
            <legend className="pg-field-head">HSL</legend>
            <Slider label="H (Farbton)" value={s.hslH} min={0} max={360} step={1} unit="°" onChange={(v) => set({ hslH: v })} />
            <Slider label="S (Sättigung)" value={s.hslS} min={0} max={100} step={1} unit="%" onChange={(v) => set({ hslS: v })} />
            <Slider label="L (Lightness)" value={s.hslL} min={0} max={100} step={1} unit="%" onChange={(v) => set({ hslL: v })} />
          </fieldset>
          <Toggle
            label="Canvas zusätzlich in display-p3 auslesen"
            hint="getContext('2d', { colorSpace: 'display-p3' })"
            checked={s.p3}
            onChange={(v) => set({ p3: v })}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Farbfelder in OKLCH und HSL" html={html} css={fullCss} minHeight={200} onRender={onRender} />}
      aside={
        <Aside
          s={s}
          fresh={fresh}
          px={px}
          chips={chips}
          visRef={visRef}
          clipped={clipped}
          mapped={mapped}
          inS={inS}
          hslOwn={hslOwn}
          hslMeasured={hslMeasured}
        />
      }
      computed={computed}
      result={
        fresh && px ? (
          <Explain
            s={s}
            px={px}
            inS={inS}
            inP={inP}
            verdict={verdict}
            dClip={dClip}
            dMap={dMap}
            clipped={clipped}
            mapped={mapped}
            hslOkL={hslOkL}
            hslOwn={hslOwn}
            hslMeasured={hslMeasured}
            p3Clip={p3Clip}
          />
        ) : (
          <p>Messung läuft …</p>
        )
      }
      code={[{ lang: 'css', code: colorCss, label: 'Farb-CSS in der Vorschau (Layout-Regeln ausgeblendet)' }]}
      note={
        <>
          Gemessen: <code>getComputedStyle(…).backgroundColor</code> im Vorschau-iframe und Pixel aus einer 1×1-Canvas auf dieser
          Seite (<code>getImageData</code>). Die Canvas ist <strong>sRGB</strong>, solange du nicht{' '}
          <code>colorSpace: &apos;display-p3&apos;</code> anforderst. Was der Bildschirm für die CSS-Felder in der Vorschau tatsächlich
          anzeigt, kann kein Skript auslesen. Auf einem P3-Bildschirm kann das Feld in der Vorschau deshalb kräftiger aussehen als die
          sRGB-Canvas daneben. Berechnet: OKLCH → sRGB/P3 mit dem Beispielcode aus CSS Color 4, Clipping und Gamut-Mapping nach §14.2.2,
          Luminanz Y wie in <Link href="/accessibility/farbe-kontrast/">Farbe und Kontrast</Link>. Toleranz beim Vergleich: 1 pro Kanal, beim Gamut-Test 0,0005 (Rundung der Eingabe).
        </>
      }
    />
  );
}

/* ---------- Tabelle, Graustufen, Schreibweisen ---------- */

function Aside({
  s,
  fresh,
  px,
  chips,
  visRef,
  clipped,
  mapped,
  inS,
  hslOwn,
  hslMeasured,
}: {
  s: State;
  fresh: Read | null;
  px: Pixels | null;
  chips: Chip[];
  visRef: RefObject<HTMLCanvasElement | null>;
  clipped: V3;
  mapped: V3;
  inS: boolean;
  hslOwn: V3;
  hslMeasured: V3 | null;
}) {
  if (!fresh || !px) return <div className="pg-diagram frb-wait">Messung läuft …</div>;

  const hslRgb = fresh.rowHsl.map((c) => parseSrgb(c));
  const hslOwnRow = HUES.map((h) => to255(hslToSrgb(h, s.hslS, s.hslL)));
  const hslBad = hslRgb.filter((m, i) => !m || !near(m, hslOwnRow[i])).length;
  const hslY = hslRgb.map((m) => (m ? luminance(m) : NaN));
  const hslL = hslRgb.map((m) => (m ? srgbToOklab(map3(m, (x) => x / 255))[0] : NaN));

  const okRaw = HUES.map((h) => oklchToSrgb([s.okL / 100, s.okC, h]));
  const okIn = okRaw.map((r) => inGamut(r));
  const okClip = okRaw.map((r) => to255(clip(r)));
  const okBad = px.rowOk.filter((p, i) => !near(p, okClip[i])).length;
  const okY = px.rowOk.map(luminance);
  const okL = px.rowOk.map((p) => srgbToOklab(map3(p, (x) => x / 255))[0]);
  const outCount = okIn.filter((x) => !x).length;

  const span = (a: number[]) => [Math.min(...a), Math.max(...a)];
  const [hMin, hMax] = span(hslY);
  const [oMin, oMax] = span(okY);

  const ctx = { okComputed: fresh.ok };
  const chipRows = chips.map((c) => {
    const m = fresh.chips[c.id] ?? '';
    const formOk = c.test(m, ctx);
    const parsed = c.rgb ? parseSrgb(m) : null;
    const valueOk = c.rgb ? !!parsed && near(parsed, c.rgb) : true;
    return { c, m, formOk, valueOk };
  });
  const chipDev = chipRows.filter((r) => !r.formOk || !r.valueOk);

  const visLabel = `Drei Felder in einer sRGB-Canvas: links ${fresh.ok} als fillStyle, gelesen ${rgbCss(px.ok)}. Mitte: eigenes Clipping ${rgbCss(clipped)}. Rechts: eigenes CSS-Gamut-Mapping ${rgbCss(mapped)}.`;

  return (
    <div className="pg-diagram frb-aside">
      <h4 className="frb-h">OKLCH-Feld in einer sRGB-Canvas</h4>
      <canvas ref={visRef} width={300} height={48} className="frb-canvas" role="img" aria-label={visLabel} />
      <div className="frb-canvas-legend" aria-hidden="true">
        <span>Canvas: fillStyle = gemessener Wert</span>
        <span>eigenes Clipping</span>
        <span>eigenes Gamut-Mapping</span>
      </div>
      {!inS && (
        <p className="frb-small">
          Außerhalb von sRGB unterscheiden sich Mitte und rechts. Sind alle drei gleich, liegt die Farbe im Gamut oder Clipping ist schon
          nah genug (ΔEOK unter 0,02).
        </p>
      )}

      <h4 className="frb-h">Gleiche Lightness, gemessene Luminanz</h4>
      <p className="frb-small">
        HSL mit S {fmt(s.hslS, 1)} % und L {fmt(s.hslL, 1)} %, OKLCH mit L {fmt(s.okL, 1)} % und C {fmt(s.okC, 3)}. Y = relative Luminanz
        aus den gemessenen sRGB-Werten, OKLab-L aus denselben Werten berechnet.
      </p>
      <div className="frb-table-wrap" tabIndex={0} role="region" aria-label="Messwerte je Farbton, waagerecht scrollbar">
        <table className="frb-table">
          <caption className="frb-cap">Messwerte je Farbton</caption>
          <thead>
            <tr>
              <th scope="col">Farbton</th>
              {HUES.map((h) => (
                <th key={h} scope="col">
                  {h}°
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">HSL: Farbe</th>
              {hslRgb.map((m, i) => (
                <td key={i}>
                  <span className="frb-cell" style={{ background: m ? rgbCss(m) : undefined }} />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">HSL: Grau mit gleichem Y</th>
              {hslY.map((y, i) => (
                <td key={i}>
                  <span className="frb-cell" style={{ background: `rgb(${grayOf(y)} ${grayOf(y)} ${grayOf(y)})` }} />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">HSL: Y</th>
              {hslY.map((y, i) => (
                <td key={i}>{fmtF(y, 3)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">HSL: OKLab-L</th>
              {hslL.map((l, i) => (
                <td key={i}>{fmtF(l, 3)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">OKLCH: Farbe (Canvas)</th>
              {px.rowOk.map((p, i) => (
                <td key={i}>
                  <span className="frb-cell" style={{ background: rgbCss(p) }} />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">OKLCH: Grau mit gleichem Y</th>
              {okY.map((y, i) => (
                <td key={i}>
                  <span className="frb-cell" style={{ background: `rgb(${grayOf(y)} ${grayOf(y)} ${grayOf(y)})` }} />
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">OKLCH: Y</th>
              {okY.map((y, i) => (
                <td key={i}>{fmtF(y, 3)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">OKLCH: OKLab-L aus Pixel</th>
              {okL.map((l, i) => (
                <td key={i} className={Math.abs(l - s.okL / 100) > 0.01 ? 'frb-dev' : undefined}>
                  {fmtF(l, 3)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">OKLCH: im sRGB-Gamut?</th>
              {okIn.map((x, i) => (
                <td key={i} className={x ? undefined : 'frb-dev'}>
                  {x ? 'ja' : 'nein'}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="frb-small">
        Spanne von Y: HSL {fmtF(hMin, 3)} bis {fmtF(hMax, 3)}
        {hMin > 0.0005 ? ` (Faktor ${fmt(hMax / hMin, 1)})` : ''}, OKLCH {fmtF(oMin, 3)} bis {fmtF(oMax, 3)}
        {oMin > 0.0005 ? ` (Faktor ${fmt(oMax / oMin, 2)})` : ''}.
        {outCount > 0
          ? ` ${outCount} von 12 OKLCH-Feldern liegen außerhalb von sRGB. Die Canvas schneidet sie ab, dabei ändert sich auch ihre Helligkeit (rot markiert, wenn OKLab-L um mehr als 0,01 abweicht).`
          : ' Alle OKLCH-Felder liegen im sRGB-Gamut.'}
      </p>
      {hslBad + okBad > 0 && (
        <p className="frb-warn" role="status">
          {hslBad > 0 && `${hslBad} HSL-Felder weichen um mehr als 1 von der eigenen Umrechnung ab. `}
          {okBad > 0 && `${okBad} OKLCH-Felder: Canvas-Pixel und eigenes Clipping weichen um mehr als 1 ab.`}
        </p>
      )}
      {hslMeasured && !near(hslMeasured, hslOwn) && (
        <p className="frb-warn" role="status">
          HSL-Feld: gemessen {rgbCss(hslMeasured)}, eigene Umrechnung {rgbCss(hslOwn)}.
        </p>
      )}

      <h4 className="frb-h">Schreibweisen: was getComputedStyle liefert</h4>
      <div className="frb-table-wrap" tabIndex={0} role="region" aria-label="Schreibweisen und gemessene Serialisierung, waagerecht scrollbar">
        <table className="frb-table frb-ser">
          <caption>Gemessen im Vorschau-iframe (background-color). Erwartete Form laut CSS Color 4 (Entwurf Dezember 2026) und CSSOM.</caption>
          <thead>
            <tr>
              <th scope="col">Eingabe</th>
              <th scope="col">getComputedStyle</th>
              <th scope="col">Erwartete Form</th>
            </tr>
          </thead>
          <tbody>
            {chipRows.map(({ c, m, formOk, valueOk }) => (
              <tr key={c.id}>
                <th scope="row">
                  <span className="frb-lbl">{c.label}</span>
                  <code>{c.value}</code>
                </th>
                <td className={formOk && valueOk ? undefined : 'frb-dev'}>
                  <code>{m}</code>
                </td>
                <td>
                  {c.spec}
                  {!formOk ? ' · weicht ab' : !valueOk ? ' · Wert weicht ab' : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {chipDev.length > 0 && (
        <p className="frb-small">
          {chipDev.length} {chipDev.length === 1 ? 'Zeile weicht' : 'Zeilen weichen'} von der erwarteten Form ab (rot).{' '}
          {chipDev.some((r) => r.c.id === 'rgbnone' || r.c.id === 'hslnone')
            ? 'Die Regeln für none in sRGB-Farben stehen erst im aktuellen Entwurf. Ein Browser, der sie noch nicht umsetzt, macht aus none eine 0 und liefert rgb().'
            : ''}
        </p>
      )}
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({
  s,
  px,
  inS,
  inP,
  verdict,
  dClip,
  dMap,
  clipped,
  mapped,
  hslOkL,
  hslOwn,
  hslMeasured,
  p3Clip,
}: {
  s: State;
  px: Pixels;
  inS: boolean;
  inP: boolean;
  verdict: string | null;
  dClip: number;
  dMap: number;
  clipped: V3;
  mapped: V3;
  hslOkL: number;
  hslOwn: V3;
  hslMeasured: V3 | null;
  p3Clip: V3;
}) {
  const parts: ReactNode[] = [];
  if (s.okL >= 100 || s.okL <= 0) {
    parts.push(
      <p key="lrange">
        L = {fmt(s.okL, 1)} %: Laut §14.2 liefert das CSS-Gamut-Mapping hier{' '}
        <strong>{s.okL >= 100 ? 'Weiß' : 'Schwarz'}</strong>, egal wie groß die Chroma ist. Clipping würde{' '}
        {near(clipped, mapped) ? 'dasselbe ergeben.' : <>dagegen {rgbCss(clipped)} liefern, eine getönte Farbe.</>}
      </p>,
    );
  }
  if (inS) {
    parts.push(
      <p key="in">
        Die OKLCH-Farbe liegt im sRGB-Gamut. Eigene Umrechnung und Canvas-Pixel{' '}
        {near(px.ok, clipped) ? (
          <>stimmen überein ({rgbCss(px.ok)}).</>
        ) : (
          <>
            weichen ab: Canvas {rgbCss(px.ok)}, eigene Rechnung {rgbCss(clipped)}.
          </>
        )}
      </p>,
    );
  } else {
    parts.push(
      <p key="out">
        Die OKLCH-Farbe liegt <strong>außerhalb von sRGB</strong>
        {inP ? ', aber innerhalb von Display P3' : ' und auch außerhalb von Display P3'}. Ein sRGB-Ziel muss sie verändern. Clipping
        schneidet jeden Kanal auf 0 bis 255 ab: {rgbCss(clipped)}, ΔEOK {fmtF(dClip, 4)}.{' '}
        {s.okL >= 100 || s.okL <= 0 ? (
          <>Das CSS-Gamut-Mapping liefert wegen L = {fmt(s.okL, 1)} % direkt {rgbCss(mapped)}.</>
        ) : dClip < 0.02 ? (
          <>
            Das liegt schon weniger als 1 JND (0,02) vom Original entfernt. Deshalb nimmt auch das CSS-Gamut-Mapping das geklippte
            Ergebnis: {rgbCss(mapped)}.
          </>
        ) : (
          <>
            Das CSS-Gamut-Mapping senkt die Chroma bei gleicher Lightness und gleichem Farbton und nimmt die geklippte Version, sobald sie
            weniger als 1 JND entfernt ist: {rgbCss(mapped)}, ΔEOK {fmtF(dMap, 4)}.
          </>
        )}
      </p>,
    );
    parts.push(
      <p key="verdict">
        Die sRGB-Canvas liefert {rgbCss(px.ok)}.{' '}
        {verdict === 'clip' ? (
          <>
            Das entspricht dem <strong>Clipping</strong>, nicht dem Gamut-Mapping aus §14.2. Die Spezifikation nennt eine Canvas mit 8 Bit
            pro Kanal ausdrücklich als Ziel, das gamut-gemappt werden muss.
          </>
        ) : verdict === 'map' ? (
          <>Das entspricht dem CSS-Gamut-Mapping (eigene Rechnung, Toleranz 1).</>
        ) : verdict === 'beides' ? (
          <>Clipping und Gamut-Mapping ergeben hier dasselbe (Toleranz 1), die Messung kann sie nicht unterscheiden.</>
        ) : (
          <>Das passt weder zum Clipping noch zum Gamut-Mapping der eigenen Rechnung. Der Browser nutzt vermutlich ein anderes Verfahren.</>
        )}
      </p>,
    );
  }
  if (px.p3) {
    parts.push(
      <p key="p3">
        {px.p3.supported ? (
          <>
            display-p3-Canvas: {px.p3.ok.join(', ')} (0 bis 255 in P3-Koordinaten, nicht mit sRGB-Zahlen vergleichbar).
            {inP ? ' Die Farbe passt in P3, die Canvas muss nichts abschneiden.' : ' Auch in P3 liegt die Farbe außerhalb.'}{' '}
            {near(px.p3.ok, p3Clip)
              ? `Eigene Rechnung in P3, geklippt: ${p3Clip.join(', ')}. Stimmt überein${inP ? '' : ', also schneidet auch die P3-Canvas ab'}.`
              : `Eigene Rechnung in P3, geklippt: ${p3Clip.join(', ')}. Weicht um mehr als 1 ab.`}
          </>
        ) : (
          <>Dieser Browser liefert keine display-p3-Canvas (ImageData.colorSpace ist nicht display-p3).</>
        )}
      </p>,
    );
  }
  parts.push(
    <p key="hsl">
      HSL-Feld: L = {fmt(s.hslL, 1)} %, in OKLab hat dieselbe Farbe aber L = {fmtF(hslOkL, 3)}. HSL-Lightness ist der Mittelwert aus
      größtem und kleinstem RGB-Kanal, keine wahrgenommene Helligkeit. getComputedStyle macht daraus{' '}
      {hslMeasured ? rgbCss(hslMeasured) : '?'}
      {hslMeasured && !near(hslMeasured, hslOwn) ? `, eigene Umrechnung ${rgbCss(hslOwn)}` : ''}.
    </p>,
  );
  if (s.hslS === 0 || s.okC === 0) {
    parts.push(
      <p key="grau">
        {s.okC === 0 ? 'Chroma 0: Der Farbton von OKLCH ist wirkungslos (powerless), die Farbe ist ein Grau. ' : ''}
        {s.hslS === 0 ? 'Sättigung 0: Auch der HSL-Farbton ist wirkungslos, alle Felder der HSL-Reihe sind gleich.' : ''}
      </p>,
    );
  }
  return <>{parts}</>;
}
