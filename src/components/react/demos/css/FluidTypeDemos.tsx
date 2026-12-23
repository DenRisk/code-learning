'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { ViewportPreview } from './ViewportPreview';
import '../../../../styles/demos/fluide-layouts.css';

// Vier kleine Demos zur Lektion „min(), max() und clamp()“. Das iframe ist sein eigener Viewport: 1vw ist 1 % seiner Breite.
// Gezeigt wird nur der linke Rand des Fensters, dafür in Originalgröße. Schriftgrößen misst getComputedStyle im iframe.

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d, useGrouping: false });
/** Zahl für CSS: höchstens 4 Nachkommastellen, Punkt als Trenner */
const cssNum = (n: number) => String(Number(n.toFixed(4)) || 0);
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

/** Zwei Punkte: Schriftgröße in px bei kleinster und größter Fensterbreite */
interface Curve {
  minSize: number;
  maxSize: number;
  minVw: number;
  maxVw: number;
}

interface Coeffs {
  lo: number;
  hi: number;
  slope: number;
  /** Achsenabschnitt in px */
  b: number;
  /** gerundet, so wie es im CSS steht */
  bRem: number;
  vw: number;
}

function coeffs({ minSize, maxSize, minVw, maxVw }: Curve): Coeffs {
  const slope = (maxSize - minSize) / (maxVw - minVw);
  const b = minSize - slope * minVw;
  return { lo: Math.min(minSize, maxSize), hi: Math.max(minSize, maxSize), slope, b, bRem: Number(cssNum(b / 16)), vw: Number(cssNum(slope * 100)) };
}

/** Summe als CSS-Text, z.B. "0.9rem + 0.5vw" oder "6.5217vw - 0.2174rem" */
function sum(b: number, unit: string, vw: number) {
  if (vw === 0) return `${cssNum(b)}${unit}`;
  if (b === 0) return `${cssNum(vw)}vw`;
  if (b < 0) return `${cssNum(vw)}vw - ${cssNum(-b)}${unit}`;
  return `${cssNum(b)}${unit} ${vw < 0 ? '-' : '+'} ${cssNum(Math.abs(vw))}vw`;
}

const remClamp = (c: Coeffs) => `clamp(${cssNum(c.lo / 16)}rem, ${sum(c.bRem, 'rem', c.vw)}, ${cssNum(c.hi / 16)}rem)`;
const pxClamp = (c: Coeffs) => `clamp(${cssNum(c.lo)}px, ${sum(Number(cssNum(c.b)), 'px', c.vw)}, ${cssNum(c.hi)}px)`;

/** Bevorzugter Wert und Ergebnis von clamp() in px, gerechnet mit den gerundeten Werten */
const preferred = (c: Coeffs, w: number, root = 16) => c.bRem * root + (c.vw * w) / 100;
const clamped = (c: Coeffs, w: number, root = 16) => Math.max((c.lo / 16) * root, Math.min(preferred(c, w, root), (c.hi / 16) * root));

interface Sizes {
  width: number;
  sizes: number[];
}

/** Misst die Schriftgröße aller Absätze der Vorschau */
function useSizes() {
  const [m, setM] = useState<Sizes | null>(null);
  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const next = { width: win.innerWidth, sizes: Array.from(doc.querySelectorAll('p'), (p) => parseFloat(win.getComputedStyle(p).fontSize)) };
    setM((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
  }, []);
  return [m, onRender] as const;
}

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `:root{overflow:hidden}
body{padding:6px 12px}
p{margin:0;line-height:1.25;font-weight:600;white-space:nowrap}`;

/* ---------- 1. Drei Bereiche ---------- */

type CurveId = 'body' | 'heading';
const CURVES: Record<CurveId, Curve> = {
  body: { minSize: 16, maxSize: 20, minVw: 320, maxVw: 1120 },
  heading: { minSize: 28, maxSize: 48, minVw: 360, maxVw: 1280 },
};
const W0 = 240;
const W1 = 1440;

function CurveChart({ curve, c, width, size }: { curve: Curve; c: Coeffs; width: number; size: number | null }) {
  const L = 34;
  const R = 312;
  const T = 14;
  const B = 104;
  const span = c.hi - c.lo;
  const x = (w: number) => L + ((w - W0) / (W1 - W0)) * (R - L);
  const y = (v: number) => B - ((v - c.lo + span * 0.25) / (span * 1.4)) * (B - T);
  const points = [W0, curve.minVw, curve.maxVw, W1].map((w) => `${x(w)},${y(clamped(c, w))}`).join(' ');
  return (
    <svg
      className="flu-chart"
      viewBox="0 0 320 124"
      role="img"
      aria-label={`Schriftgröße über der Fensterbreite: ${c.lo} px bis ${curve.minVw} px Breite, dann gerade ansteigend, ab ${curve.maxVw} px Breite ${c.hi} px. ${size === null ? '' : `Gemessen: ${fmt(size)} px bei ${width} px Breite.`}`}
    >
      {[c.lo, c.hi].map((v) => (
        <g key={v}>
          <line x1={L} x2={R} y1={y(v)} y2={y(v)} className="flu-grid" />
          <text x={L - 4} y={y(v) + 4} textAnchor="end">
            {v}px
          </text>
        </g>
      ))}
      {[curve.minVw, curve.maxVw].map((w) => (
        <g key={w}>
          <line x1={x(w)} x2={x(w)} y1={T} y2={B} className="flu-edge" />
          <text x={x(w)} y={B + 14} textAnchor="middle">
            {w}px
          </text>
        </g>
      ))}
      <polyline points={points} className="flu-line" />
      {size !== null && <circle cx={x(width)} cy={y(size)} r="6" className="flu-dot" />}
    </svg>
  );
}

export function FluidCurveDemo() {
  const [id, setId] = useState<CurveId>('body');
  const [width, setWidth] = useState(800);
  const [m, onRender] = useSizes();
  const curve = CURVES[id];
  const c = coeffs(curve);
  const css = `p {\n  font-size: ${remClamp(c)};\n}`;
  const size = m && m.width === width ? m.sizes[0] : null;
  const pref = preferred(c, width);

  let result: ReactNode = WAIT;
  if (m) {
    const now = fmt(m.sizes[0]);
    if (pref <= c.lo + 0.001) result = `Minimum: Der mittlere Wert wäre ${fmt(pref)} px. Es gilt die Untergrenze, gemessen ${now} px.`;
    else if (pref >= c.hi - 0.001) result = `Maximum: Der mittlere Wert wäre ${fmt(pref)} px. Es gilt die Obergrenze, gemessen ${now} px.`;
    else result = `Dazwischen gilt der mittlere Wert direkt: gemessen ${now} px.`;
  }

  return (
    <MiniPlayground
      title="Drei Bereiche von clamp()"
      task="Zieh das Fenster von schmal nach breit. Wo wächst die Schrift, wo steht sie still?"
      onReset={() => {
        setId('body');
        setWidth(800);
      }}
      controls={
        <>
          <Slider label="Breite des Fensters" value={width} min={W0} max={W1} step={40} unit="px" onChange={setWidth} />
          <Segmented
            label="Beispiel"
            value={id}
            options={[
              { value: 'body', label: '16 → 20px' },
              { value: 'heading', label: '28 → 48px' },
            ]}
            onChange={setId}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <ViewportPreview
        title="Vorschau: Text mit fluider Schriftgröße"
        html="<p>Fluide Schrift</p>"
        css={`${VISUAL_CSS}\n${css}`}
        width={width}
        crop={{ scale: 1, height: 72 }}
        onRender={onRender}
      />
      <CurveChart curve={curve} c={c} width={width} size={size} />
    </MiniPlayground>
  );
}

/* ---------- 2. Rechner ---------- */

type Range = '320-1120' | '360-1280' | '400-1200';
const RANGES = [
  { value: '320-1120' as const, label: '320px bis 1120px' },
  { value: '360-1280' as const, label: '360px bis 1280px' },
  { value: '400-1200' as const, label: '400px bis 1200px' },
];

function Probe({ width, css, onRender, size }: { width: number; css: string; onRender: (doc: Document) => void; size?: number }) {
  return (
    <div>
      <ViewportPreview
        title={`Vorschau bei ${width}px Fensterbreite`}
        html="<p>Aa</p>"
        css={`${VISUAL_CSS}\n${css}`}
        width={width}
        crop={{ scale: 1, height: 76 }}
        label={`Fenster ${width}px: ${size === undefined ? '…' : `${fmt(size)}px`}`}
        onRender={onRender}
      />
    </div>
  );
}

export function FluidCalculatorDemo() {
  const [minSize, setMinSize] = useState(16);
  const [maxSize, setMaxSize] = useState(24);
  const [range, setRange] = useState<Range>('360-1280');
  const [a, onA] = useSizes();
  const [z, onZ] = useSizes();
  const [minVw, maxVw] = range.split('-').map(Number);
  const c = coeffs({ minSize, maxSize, minVw, maxVw });
  const value = remClamp(c);
  const css = `p {\n  font-size: ${value};\n}`;

  let result: ReactNode = WAIT;
  if (a && z) {
    const ok = Math.abs(a.sizes[0] - minSize) < 0.1 && Math.abs(z.sizes[0] - maxSize) < 0.1;
    if (!ok) result = 'Die Messung weicht von deinen Punkten ab. Vielleicht hat dein Browser eine Mindestschriftgröße.';
    else if (minSize === maxSize) result = 'Beide Größen sind gleich. Dafür brauchst du kein clamp().';
    else if (minSize > maxSize) result = 'Die Schrift schrumpft mit der Breite. Der kleinere Wert steht trotzdem vorn.';
    else result = 'Die Messung im Browser trifft beide Punkte.';
  }

  return (
    <MiniPlayground
      title="Fluid-Rechner"
      task="Wähl zwei Größen. Der Rechner legt die Gerade durch beide Punkte."
      onReset={() => {
        setMinSize(16);
        setMaxSize(24);
        setRange('360-1280');
      }}
      controls={
        <>
          <Select label="Breite des Fensters" value={range} options={RANGES} onChange={setRange} />
          <Slider label={`Schrift bei ${minVw}px`} value={minSize} min={12} max={40} unit="px" onChange={setMinSize} />
          <Slider label={`Schrift bei ${maxVw}px`} value={maxSize} min={12} max={48} unit="px" onChange={setMaxSize} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Rechnung',
          content: (
            <Facts
              items={[
                { label: `Steigung: (${maxSize} − ${minSize}) / (${maxVw} − ${minVw})`, value: `${fmt(c.slope, 5)} = ${cssNum(c.vw)}vw` },
                { label: `Achsenabschnitt: ${minSize} − ${c.slope < 0 ? `(${fmt(c.slope, 5)})` : fmt(c.slope, 5)} · ${minVw}`, value: `${fmt(c.b, 2)} px = ${cssNum(c.bRem)}rem` },
              ]}
            />
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <output className="flu-out">{value}</output>
      <div className="flu-pair">
        <Probe width={minVw} css={css} onRender={onA} size={a?.sizes[0]} />
        <Probe width={maxVw} css={css} onRender={onZ} size={z?.sizes[0]} />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Zoom und Schriftgröße im Browser ---------- */

type Enlarge = 'none' | 'zoom' | 'font';
const UNITS = ['rem + vw', 'px + vw', 'nur vw'];
const FULL = 800;
const BODY = coeffs(CURVES.body);
// Trifft bei 720px, der Mitte zwischen beiden Breiten, die mittlere Größe von 18px
const VW_ONLY = '2.5vw';
const UNIT_RULES = `.rem {
  font-size: ${remClamp(BODY)};
}
.px {
  font-size: ${pxClamp(BODY)};
}
.vw {
  font-size: ${VW_ONLY};
}`;
// Ausgangsgrößen bei 800px und 16px Standardschrift, berechnet
const START_SIZES = [clamped(BODY, FULL), clamped(BODY, FULL), (2.5 * FULL) / 100];

export function FluidEnlargeDemo() {
  const [mode, setMode] = useState<Enlarge>('none');
  const [m, onRender] = useSizes();
  const zoom = mode === 'zoom' ? 2 : 1;
  const css = `${mode === 'font' ? ':root {\n  font-size: 32px;\n}\n' : ''}${UNIT_RULES}`;
  const visible = m?.sizes.map((s) => s * zoom);

  return (
    <MiniPlayground
      title="Welche Schrift wird größer?"
      task="Vergrößere auf beide Arten. Welche Zeile bleibt stehen?"
      onReset={() => setMode('none')}
      controls={
        <Segmented
          label="Vergrößern"
          value={mode}
          options={[
            { value: 'none', label: 'gar nicht' },
            { value: 'zoom', label: 'Zoom' },
            { value: 'font', label: 'Schrift' },
          ]}
          onChange={setMode}
        />
      }
      result={
        mode === 'none'
          ? 'Ein 800 px breites Fenster mit 16 px Standardschrift. Alle drei Zeilen sind ähnlich groß.'
          : mode === 'zoom'
            ? 'Zoom 200 %: Das Fenster hat nur noch 400 px, jedes Pixel ist doppelt so groß. Für vw hebt sich das auf.'
            : 'Standardschrift 32 px: Nur rem reagiert. px und vw kennen die Einstellung nicht.'
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'So wird simuliert',
          content: (
            <p>
              Der Zoom ist ein Modell: Das iframe ist halb so breit und wird doppelt so groß gezeigt. Die Schriftgröße im Browser ersetzt eine
              Regel für <code>:root</code>. Gemessen wird die Schriftgröße im iframe, beim Zoom mal 2.
            </p>
          ),
        },
      ]}
    >
      <ViewportPreview
        title="Vorschau: dieselbe Zeile mit drei Einheiten"
        html={`<p class="rem">rem + vw</p>\n<p class="px">px + vw</p>\n<p class="vw">nur vw</p>`}
        css={`${VISUAL_CSS}\n${css}`}
        width={FULL / zoom}
        crop={{ scale: zoom, height: 148 }}
        onRender={onRender}
      />
      <Facts
        items={UNITS.map((label, i) => {
          const f = visible ? visible[i] / START_SIZES[i] : 1;
          return {
            label,
            value: visible ? `${fmt(visible[i])} px${mode === 'none' ? '' : `, ${fmt(f, 2)}-fach`}` : '…',
            tone: mode === 'none' || !visible ? undefined : f > 1.05 ? 'good' : 'bad',
          };
        })}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Steile Kurven ---------- */

type Steep = 'flat' | 'steep' | 'vw';
const WINDOW = 1280;
const STEEP_CURVES: Record<'flat' | 'steep', Coeffs> = {
  flat: BODY,
  steep: coeffs({ minSize: 20, maxSize: 80, minVw: 360, maxVw: 1280 }),
};

/** Modell: sichtbare Größe beim Zoom z. Das Fenster hat dann 1280 / z CSS-Pixel, jedes ist z-mal so groß. */
function visibleAt(id: Steep, z: number) {
  const w = WINDOW / z;
  return z * (id === 'vw' ? (1.6 * w) / 100 : clamped(STEEP_CURVES[id], w));
}

/** Kleinster Zoom in Prozent, bei dem die Schrift doppelt so groß ist wie bei 100 %. null: nicht bis 800 % */
function percentForDouble(id: Steep) {
  const target = 2 * visibleAt(id, 1);
  for (let p = 1000; p <= 8000; p++) if (visibleAt(id, p / 1000) >= target - 0.01) return Math.round(p / 10);
  return null;
}

export function FluidSteepDemo() {
  const [id, setId] = useState<Steep>('flat');
  const [percent, setPercent] = useState(100);
  const [m, onRender] = useSizes();
  const z = percent / 100;
  const css = `p {\n  font-size: ${id === 'vw' ? '1.6vw' : remClamp(STEEP_CURVES[id])};\n}`;
  const visible = m ? m.sizes[0] * z : null;
  const factor = visible === null ? 1 : visible / visibleAt(id, 1);
  const double = percentForDouble(id);

  let result: ReactNode = WAIT;
  if (visible !== null) {
    if (percent === 100) result = 'Das ist die Ausgangsgröße. Zoom jetzt hinein.';
    else if (factor < 1.05) result = `Trotz ${percent} % Zoom wird die Schrift nicht größer. Durch das schmalere Fenster schrumpft sie etwa im selben Maß.`;
    else if (factor < z - 0.02) result = `Der Zoom ist ${fmt(z)}-fach, die Schrift nur ${fmt(factor, 2)}-fach. Der vw-Anteil wächst nicht mit.`;
    else result = `Die Schrift wächst so stark wie der Zoom.`;
  }

  return (
    <MiniPlayground
      title="Wie viel bringt Zoom?"
      task="Zoom hinein und vergleiche die flache mit der steilen Kurve."
      onReset={() => {
        setId('flat');
        setPercent(100);
      }}
      controls={
        <>
          <Slider label="Zoom" value={percent} min={100} max={400} step={50} unit=" %" onChange={setPercent} />
          <Segmented
            label="Schrift"
            value={id}
            options={[
              { value: 'flat', label: '16 → 20px' },
              { value: 'steep', label: '20 → 80px' },
              { value: 'vw', label: 'nur vw' },
            ]}
            onChange={setId}
          />
        </>
      }
      result={result}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'So wird simuliert',
          content: (
            <p>
              Ein Modell, kein echter Zoom: Das Fenster ist {WINDOW} px breit. Bei 200 % ist das iframe halb so breit und wird doppelt so groß
              gezeigt. Ab wann die Schrift doppelt so groß ist, rechnet die Demo bis 800 % aus.
            </p>
          ),
        },
      ]}
    >
      <ViewportPreview
        title="Vorschau: Text beim gewählten Zoom"
        html="<p>Aa</p>"
        css={`${VISUAL_CSS}\nbody{padding:0 0 0 ${cssNum(12 / z)}px}\n${css}`}
        width={WINDOW / z}
        crop={{ scale: z, height: 108 }}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Sichtbare Größe', value: visible === null ? '…' : `${fmt(visible)} px` },
          { label: 'Doppelt so groß', value: double === null ? 'nie' : `ab etwa ${double} % Zoom`, tone: double === null || double > 400 ? 'bad' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
