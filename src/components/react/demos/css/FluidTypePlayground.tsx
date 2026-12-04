'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/fluide-layouts.css';

// Fluid-Rechner: erzeugt clamp() aus zwei Punkten (Größe bei minimaler und maximaler Viewport-Breite),
// zieht das Vorschau-iframe nacheinander auf mehrere Breiten, misst dort mit getComputedStyle des iframes
// und vergleicht mit der Formel. Im iframe ist das iframe selbst der Viewport: 1vw = 1 % seiner Breite.

type Prop = 'font-size' | 'padding';
type Variant = 'rem' | 'px' | 'vw';
type Root = '16' | '20' | '24' | '32';
type PresetId = 'body' | 'heading' | 'space' | 'steep' | 'eigene';

interface State {
  preset: PresetId;
  prop: Prop;
  minSize: number;
  maxSize: number;
  minVw: number;
  maxVw: number;
  root: Root;
  variant: Variant;
  view: number;
}

const BASE: Omit<State, 'preset'> = {
  prop: 'font-size',
  minSize: 16,
  maxSize: 20,
  minVw: 320,
  maxVw: 1120,
  root: '16',
  variant: 'rem',
  view: 800,
};

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'body', label: 'Fließtext: 16px bei 320px → 20px bei 1120px', patch: {} },
  { value: 'heading', label: 'Überschrift: 28px bei 360px → 48px bei 1280px', patch: { minSize: 28, maxSize: 48, minVw: 360, maxVw: 1280, view: 1000 } },
  { value: 'space', label: 'Abstand (padding): 16px → 48px', patch: { prop: 'padding', minSize: 16, maxSize: 48, minVw: 360, maxVw: 1280, view: 1000 } },
  { value: 'steep', label: 'Steile Überschrift: 20px → 80px', patch: { minSize: 20, maxSize: 80, minVw: 360, maxVw: 1280, view: 1200 } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'body', ...BASE };

const VARIANTS: { id: Variant; label: string; cls: string }[] = [
  { id: 'rem', label: 'rem + vw', cls: 'fluid-rem' },
  { id: 'px', label: 'px + vw', cls: 'fluid-px' },
  { id: 'vw', label: 'nur vw', cls: 'fluid-vw' },
];

const STEPS = [320, 480, 640, 800, 960, 1120, 1280, 1440, 1600];
const TOL = 0.05;
const X0 = 160;
const X1 = 1600;

const fmt = (n: number, d = 2) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const px = (n: number, d = 2) => `${fmt(n, d)}px`;
/** Zahl für CSS: höchstens 4 Nachkommastellen, Punkt als Trenner */
const cssNum = (n: number) => String(Number(n.toFixed(4)) || 0);

/* ---------- Rechnung ---------- */

interface Coeffs {
  /** untere und obere Grenze in px (bei 16px Root) */
  lo: number;
  hi: number;
  /** Steigung: px pro px Viewport-Breite */
  slope: number;
  /** Achsenabschnitt in px bei Breite 0 */
  intercept: number;
  /** Koeffizienten, so wie sie gerundet im CSS stehen */
  loRem: number;
  hiRem: number;
  bRem: number;
  bPx: number;
  vw: number;
  /** nur-vw-Variante: trifft die Mitte zwischen beiden Punkten */
  kVw: number;
}

function coeffs(s: State): Coeffs {
  const slope = (s.maxSize - s.minSize) / (s.maxVw - s.minVw);
  const intercept = s.minSize - slope * s.minVw;
  const lo = Math.min(s.minSize, s.maxSize);
  const hi = Math.max(s.minSize, s.maxSize);
  const kVw = ((s.minSize + s.maxSize) / 2 / ((s.minVw + s.maxVw) / 2)) * 100;
  return {
    lo,
    hi,
    slope,
    intercept,
    loRem: Number(cssNum(lo / 16)),
    hiRem: Number(cssNum(hi / 16)),
    bRem: Number(cssNum(intercept / 16)),
    bPx: Number(cssNum(intercept)),
    vw: Number(cssNum(slope * 100)),
    kVw: Number(cssNum(kVw)),
  };
}

/** Bevorzugter Wert als CSS-Text, z.B. "0.9rem + 0.5vw" */
function pref(b: number, unit: string, vw: number) {
  if (vw === 0) return `${cssNum(b)}${unit}`;
  if (b === 0) return `${cssNum(vw)}vw`;
  if (vw < 0) return `${cssNum(b)}${unit} - ${cssNum(-vw)}vw`;
  return b < 0 ? `${cssNum(vw)}vw - ${cssNum(-b)}${unit}` : `${cssNum(b)}${unit} + ${cssNum(vw)}vw`;
}

function valueCss(c: Coeffs, v: Variant) {
  if (v === 'rem') return `clamp(${cssNum(c.loRem)}rem, ${pref(c.bRem, 'rem', c.vw)}, ${cssNum(c.hiRem)}rem)`;
  if (v === 'px') return `clamp(${cssNum(c.lo)}px, ${pref(c.bPx, 'px', c.vw)}, ${cssNum(c.hi)}px)`;
  return `${cssNum(c.kVw)}vw`;
}

/** Erwarteter Wert in CSS-Pixeln bei Viewport-Breite w und Root-Schriftgröße r (aus den gerundeten Koeffizienten) */
function expected(c: Coeffs, v: Variant, w: number, r: number): number {
  const clampFn = (lo: number, val: number, hi: number) => Math.max(lo, Math.min(val, hi));
  if (v === 'rem') return clampFn(c.loRem * r, c.bRem * r + (c.vw * w) / 100, c.hiRem * r);
  if (v === 'px') return clampFn(c.lo, c.bPx + (c.vw * w) / 100, c.hi);
  return (c.kVw * w) / 100;
}

/** Welcher Teil von clamp() gerade greift */
function branch(c: Coeffs, v: Variant, w: number, r: number): 'min' | 'pref' | 'max' {
  if (v === 'vw') return 'pref';
  const lo = v === 'rem' ? c.loRem * r : c.lo;
  const hi = v === 'rem' ? c.hiRem * r : c.hi;
  const val = v === 'rem' ? c.bRem * r + (c.vw * w) / 100 : c.bPx + (c.vw * w) / 100;
  if (val <= lo) return 'min';
  if (val >= hi) return 'max';
  return 'pref';
}

/**
 * Modell für Seiten-Zoom (berechnet, nicht gemessen): Zoom z macht CSS-Pixel z-mal so groß.
 * Der Viewport hat dann W/z CSS-Pixel, die Root-Schrift bleibt in CSS-Pixeln gleich.
 * Sichtbare Größe = z × Wert in CSS-Pixeln bei Breite W/z.
 */
function zoomed(c: Coeffs, v: Variant, W: number, r: number, z: number) {
  return z * expected(c, v, W / z, r);
}

/** Ab welchem Zoom ist der Wert doppelt so groß wie bei 100 %? null = nicht bis 800 % */
function zoomForDouble(c: Coeffs, v: Variant, W: number, r: number) {
  const target = 2 * zoomed(c, v, W, r, 1);
  for (let z = 1; z <= 8.0001; z += 0.01) if (zoomed(c, v, W, r, z) >= target - 1e-6) return z;
  return null;
}

/* ---------- Messung ---------- */

interface Point {
  /** gewünschte Breite des iframes */
  target: number;
  /** gemessen: innerWidth im iframe */
  w: number;
  values: Record<Variant, number>;
}

interface Sweep {
  key: string;
  root: number;
  points: Point[];
}

function wait(ms: number) {
  return new Promise<void>((res) => window.setTimeout(res, ms));
}

/** Playground: Fluid-Rechner mit Messung bei mehreren Breiten */
export default function FluidTypePlayground() {
  const [s, setS] = useState<State>(START);
  const [sweep, setSweep] = useState<Sweep | null>(null);
  const [running, setRunning] = useState(false);
  const [renderedCss, setRenderedCss] = useState('');
  const [frameH, setFrameH] = useState(160);
  const [avail, setAvail] = useState(600);
  const docRef = useRef<Document | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const runId = useRef(0);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };

  const c = coeffs(s);
  const r = Number(s.root);
  const isFont = s.prop === 'font-size';

  const rules = VARIANTS.map((v) => `.${v.cls} {\n  ${s.prop}: ${valueCss(c, v.id)};\n}`).join('\n');
  const rootRule = `:root {\n  font-size: ${r}px; /* Simulation: Schriftgröße im Browser */\n}`;
  const shownCss = `${rootRule}\n${rules}`;
  const visualCss = isFont
    ? `body{padding:12px}.row{margin:0 0 12px}.lbl{margin:0 0 2px;font:12px/1.3 ui-monospace,monospace;color:#5b4a63}.fluid{margin:0;line-height:1.15;color:#1e1226;white-space:nowrap}`
    : `body{padding:12px}.row{margin:0 0 12px}.lbl{margin:0 0 4px;font:12px/1.3 ui-monospace,monospace;color:#5b4a63}.fluid{margin:0;background:#fde7c8;box-shadow:inset 0 0 0 1px #5b4a63;font:14px/1.3 system-ui,sans-serif;color:#1e1226}.fluid span{display:block;background:#fff;box-shadow:inset 0 0 0 1px #b9a5c4;padding:4px 6px}`;
  const fullCss = `${visualCss}\n${shownCss}`;
  const html = VARIANTS.map((v) =>
    isFont
      ? `<div class="row"><p class="lbl">${v.label}</p><p class="fluid ${v.cls}">Fluide Schrift Ag</p></div>`
      : `<div class="row"><p class="lbl">${v.label}</p><div class="fluid ${v.cls}"><span>Inhalt mit fluidem padding</span></div></div>`,
  ).join('');
  const shownHtml = VARIANTS.map((v) => (isFont ? `<p class="${v.cls}">Fluide Schrift Ag</p>` : `<div class="${v.cls}">…</div>`)).join('\n');

  const sweepKey = `${fullCss}|${s.view}`;
  const widths = Array.from(new Set([...STEPS, s.minVw, s.maxVw, s.view, Math.round(s.view / 2)])).sort((a, b) => a - b);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    setRenderedCss(doc.getElementById('pg-css')?.textContent ?? '');
  }, []);

  // Breite des iframes nur imperativ setzen: Der Messlauf ändert sie, ohne dass React neu rendert.
  useLayoutEffect(() => {
    if (boxRef.current && !running) boxRef.current.style.width = `${s.view}px`;
  }, [s.view, running]);

  // Verfügbare Breite und Höhe des iframes beobachten (für die verkleinerte Darstellung)
  useEffect(() => {
    const outer = outerRef.current;
    const box = boxRef.current;
    if (!outer || !box) return;
    setAvail(outer.clientWidth);
    const ro = new ResizeObserver(() => {
      setAvail(outer.clientWidth);
      const frame = box.querySelector('iframe');
      if (frame) setFrameH(frame.offsetHeight);
    });
    ro.observe(outer);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // Messlauf: iframe nacheinander auf jede Breite ziehen, warten, bis innerWidth stimmt, dann messen.
  useEffect(() => {
    if (renderedCss !== fullCss) return;
    const id = ++runId.current;
    const timer = window.setTimeout(async () => {
      const doc = docRef.current;
      const box = boxRef.current;
      const win = doc?.defaultView;
      if (!doc || !box || !win) return;
      setRunning(true);
      const points: Point[] = [];
      for (const target of widths) {
        if (id !== runId.current) return;
        box.style.width = `${target}px`;
        for (let i = 0; i < 40 && win.innerWidth !== target; i++) await wait(16);
        if (id !== runId.current) return;
        const values = {} as Record<Variant, number>;
        for (const v of VARIANTS) {
          const el = doc.querySelector(`.${v.cls}`);
          if (!el || el.nodeType !== 1) return;
          const cs = win.getComputedStyle(el);
          values[v.id] = parseFloat(isFont ? cs.fontSize : cs.paddingTop);
        }
        points.push({ target, w: win.innerWidth, values });
      }
      const root = parseFloat(win.getComputedStyle(doc.documentElement).fontSize);
      if (id !== runId.current) return;
      box.style.width = `${s.view}px`;
      for (let i = 0; i < 40 && win.innerWidth !== s.view; i++) await wait(16);
      if (id !== runId.current) return;
      // Höhe des Inhalts bei der Breite der Vorschau (wie LivePreview sie berechnet)
      setFrameH(Math.max(120, Math.ceil(doc.documentElement.offsetHeight)));
      setSweep({ key: sweepKey, root, points });
      setRunning(false);
    }, 180);
    return () => {
      window.clearTimeout(timer);
      // Ein laufender Messlauf bricht beim nächsten Schritt ab (runId hat sich geändert)
      if (boxRef.current) boxRef.current.style.width = `${s.view}px`;
      setRunning(false);
    };
    // widths hängt nur von State ab, der in sweepKey steckt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderedCss, sweepKey]);

  const fresh = sweep && sweep.key === sweepKey ? sweep : null;
  const scale = Math.min(1, avail / s.view);
  const cur = fresh?.points.find((p) => p.target === s.view) ?? null;
  const half = fresh?.points.find((p) => p.target === Math.round(s.view / 2)) ?? null;

  const computed: ComputedValue[] =
    fresh && cur
      ? [
          { label: 'Breite des iframes', value: px(cur.w, 0), hint: 'innerWidth im iframe = 100vw' },
          { label: 'Root-Schriftgröße', value: px(fresh.root), hint: 'getComputedStyle(:root).fontSize (Simulation)' },
          ...VARIANTS.map((v) => ({
            label: `${s.prop}: ${v.label}`,
            value: px(cur.values[v.id]),
            hint: `getComputedStyle, Formel: ${px(expected(c, v.id, cur.w, fresh.root))}`,
          })),
        ]
      : [];

  return (
    <Playground
      title="Fluid-Rechner mit Messung"
      task={
        <p>
          Lege zwei Punkte fest: Größe bei kleinster und bei größter Viewport-Breite. Der Rechner erzeugt daraus <code>clamp()</code>,
          zieht das Vorschau-iframe nacheinander auf {widths.length} Breiten und misst dort mit <code>getComputedStyle</code>. Im
          Diagramm liegen die Messpunkte über der berechneten Linie. Stell dann die Schriftgröße im Browser (Simulation) auf 32px und
          vergleich die drei Varianten.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Beispiel" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Segmented
            label="Eigenschaft"
            value={s.prop}
            options={[
              { value: 'font-size', label: 'font-size' },
              { value: 'padding', label: 'padding' },
            ]}
            onChange={(v) => set({ prop: v })}
          />
          <Slider label="Größe bei kleinster Breite" value={s.minSize} min={4} max={64} unit="px" onChange={(v) => set({ minSize: v })} />
          <Slider label="Größe bei größter Breite" value={s.maxSize} min={8} max={96} unit="px" onChange={(v) => set({ maxSize: v })} />
          <Slider label="Kleinste Viewport-Breite" value={s.minVw} min={280} max={780} step={20} unit="px" onChange={(v) => set({ minVw: v })} />
          <Slider label="Größte Viewport-Breite" value={s.maxVw} min={800} max={1600} step={20} unit="px" onChange={(v) => set({ maxVw: v })} />
          <Segmented
            label="Schriftgröße im Browser (Simulation über :root)"
            value={s.root}
            options={[
              { value: '16', label: '16px' },
              { value: '20', label: '20px' },
              { value: '24', label: '24px' },
              { value: '32', label: '32px' },
            ]}
            onChange={(v) => set({ root: v })}
          />
          <Segmented
            label="Variante im Diagramm"
            value={s.variant}
            options={VARIANTS.map((v) => ({ value: v.id, label: v.label }))}
            onChange={(v) => set({ variant: v })}
          />
          <Slider label="Breite der Vorschau" value={s.view} min={320} max={1600} step={10} unit="px" onChange={(v) => set({ view: v })} />
        </>
      }
      preview={
        <div className="flu-stage">
          <p className="flu-scale" aria-live="off">
            iframe {s.view}px breit{scale < 1 ? `, verkleinert dargestellt (Maßstab ${fmt(scale, 2)})` : ''}
            {running ? ' · misst …' : ''}
          </p>
          <div ref={outerRef} className="flu-outer" style={{ height: Math.ceil(frameH * scale) }}>
            <div ref={boxRef} className="flu-box" style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}>
              <LivePreview title="Vorschau: drei Varianten von clamp()" html={html} css={fullCss} minHeight={120} onRender={onRender} />
            </div>
          </div>
        </div>
      }
      aside={<Measurements s={s} c={c} sweep={fresh} />}
      computed={computed}
      result={fresh && cur && half ? <Explain s={s} c={c} sweep={fresh} cur={cur} half={half} /> : <p>Messung läuft …</p>}
      code={[
        { lang: 'css', code: shownCss },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Gemessen: <code>innerWidth</code> und <code>getComputedStyle</code> im Vorschau-iframe nach jeder Breitenänderung. Das
          iframe ist sein eigener Viewport, also gilt <code>1vw</code> = 1 % seiner Breite. Berechnet: die Formel aus den gerundeten
          Werten im CSS. Die Schriftgröße im Browser simuliert der Rechner mit <code>:root {'{'} font-size {'}'}</code> in der
          Vorschau. Das ist <strong>kein</strong> Browser-Zoom. Die Zeile „Seiten-Zoom 200 %“ ist ein Modell: Gemessen wird bei halber
          Breite, das Ergebnis mal 2. Mehr zu Viewport-Einheiten in <Link href="/css/einheiten/">CSS-Einheiten</Link>.
        </>
      }
    />
  );
}

/* ---------- Diagramm und Tabelle ---------- */

function Measurements({ s, c, sweep }: { s: State; c: Coeffs; sweep: Sweep | null }) {
  if (!sweep) return <div className="pg-diagram flu-wait">Messung läuft …</div>;
  const r = sweep.root;
  const v = s.variant;
  const W = 340;
  const H = 200;
  const L = 40;
  const B = 28;
  const T = 18;
  const R = 10;
  const all = sweep.points.flatMap((p) => [p.values[v], expected(c, v, p.w, r), expected(c, v, p.w, 16)]);
  const yMaxRaw = Math.max(...all, 1) * 1.1;
  const yStep = yMaxRaw > 120 ? 40 : yMaxRaw > 60 ? 20 : yMaxRaw > 24 ? 10 : 4;
  const yMax = Math.ceil(yMaxRaw / yStep) * yStep;
  const x = (w: number) => L + ((w - X0) / (X1 - X0)) * (W - L - R);
  const y = (val: number) => T + (1 - val / yMax) * (H - T - B);
  const line = (root: number) => {
    const pts: string[] = [];
    for (let w = X0; w <= X1; w += 8) pts.push(`${x(w).toFixed(1)},${y(expected(c, v, w, root)).toFixed(1)}`);
    return pts.join(' ');
  };
  const bad = sweep.points.filter((p) => VARIANTS.some((vv) => Math.abs(p.values[vv.id] - expected(c, vv.id, p.w, r)) > TOL));
  const label = VARIANTS.find((x) => x.id === v)!.label;
  const ticksY = Array.from({ length: yMax / yStep + 1 }, (_, i) => i * yStep);
  const ticksX = [320, 640, 960, 1280, 1600];
  const title = `${s.prop} der Variante ${label} über der Breite des iframes von ${X0} bis ${X1}px. ${sweep.points.length} Messpunkte, ${
    bad.length === 0 ? 'alle auf der berechneten Linie' : `${bad.length} weichen ab`
  }. Grenzen bei ${s.minVw}px und ${s.maxVw}px gestrichelt.${r !== 16 ? ` Graue Linie: dieselbe Formel bei 16px Root-Schrift.` : ''}`;

  return (
    <div className="pg-diagram">
      <figure className="flu-fig">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="flu-chart-t">
          <title id="flu-chart-t">{title}</title>
          <rect x={L} y={T} width={W - L - R} height={H - T - B} fill="#faf7fc" />
          {ticksY.map((t) => (
            <g key={t}>
              <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e6dcea" strokeWidth="1" />
              <text x={L - 4} y={y(t) + 3} fontSize="9" textAnchor="end" fill="#5b4a63" fontFamily="system-ui, sans-serif">
                {t}
              </text>
            </g>
          ))}
          {ticksX.map((t) => (
            <text key={t} x={x(t)} y={H - B + 12} fontSize="9" textAnchor="middle" fill="#5b4a63" fontFamily="system-ui, sans-serif">
              {t}
            </text>
          ))}
          <text x={W - R} y={H - 4} fontSize="9" textAnchor="end" fill="#5b4a63" fontFamily="system-ui, sans-serif">
            Breite des iframes (px)
          </text>
          <text x={2} y={10} fontSize="9" fill="#5b4a63" fontFamily="system-ui, sans-serif">
            {s.prop} (px)
          </text>
          {[s.minVw, s.maxVw].map((w) => (
            <line key={w} x1={x(w)} x2={x(w)} y1={T} y2={H - B} stroke="#8a7894" strokeDasharray="3 3" strokeWidth="1" />
          ))}
          <line x1={x(s.view)} x2={x(s.view)} y1={T} y2={H - B} stroke="#1e1226" strokeWidth="1" opacity="0.5" />
          {r !== 16 && <polyline points={line(16)} fill="none" stroke="#8a7894" strokeWidth="1.5" strokeDasharray="5 3" />}
          <polyline points={line(r)} fill="none" stroke="#7c3aed" strokeWidth="2" />
          {sweep.points.map((p) => {
            const off = Math.abs(p.values[v] - expected(c, v, p.w, r)) > TOL;
            return (
              <circle
                key={p.target}
                cx={x(p.w)}
                cy={y(p.values[v])}
                r={off ? 4.5 : 3.5}
                fill={off ? '#b00d4a' : '#1e1226'}
                stroke="#ffffff"
                strokeWidth="1.2"
              />
            );
          })}
        </svg>
        <figcaption>
          <span className="flu-key flu-key-line" aria-hidden="true" /> berechnet ({label}, Root {px(r, 0)}){' '}
          {r !== 16 && (
            <>
              <span className="flu-key flu-key-ref" aria-hidden="true" /> dieselbe Formel bei 16px{' '}
            </>
          )}
          <span className="flu-key flu-key-dot" aria-hidden="true" /> gemessen. Gestrichelt: {s.minVw}px und {s.maxVw}px. Dunkle Linie:
          aktuelle Breite der Vorschau.
        </figcaption>
      </figure>

      <div className="flu-table-wrap" tabIndex={0} role="region" aria-label="Messwerte je Breite, waagerecht scrollbar">
        <table className="flu-table">
          <caption>
            {s.prop} je Breite in px: gemessen (Formel). Root-Schrift {px(r, 0)}.
          </caption>
          <thead>
            <tr>
              <th scope="col">innerWidth</th>
              {VARIANTS.map((vv) => (
                <th key={vv.id} scope="col">
                  {vv.label}
                </th>
              ))}
              <th scope="col">Bereich (rem + vw)</th>
            </tr>
          </thead>
          <tbody>
            {sweep.points.map((p) => (
              <tr key={p.target} className={p.target === s.view ? 'flu-cur' : undefined}>
                <th scope="row">
                  {fmt(p.w, 0)}
                  {p.target === s.view ? ' (Vorschau)' : p.target === Math.round(s.view / 2) ? ' (halbe)' : ''}
                </th>
                {VARIANTS.map((vv) => {
                  const e = expected(c, vv.id, p.w, r);
                  const off = Math.abs(p.values[vv.id] - e) > TOL;
                  return (
                    <td key={vv.id} className={off ? 'flu-bad' : undefined}>
                      {fmt(p.values[vv.id])}
                      <span className="flu-exp"> ({fmt(e)})</span>
                    </td>
                  );
                })}
                <td className="flu-branch">{BRANCH[branch(c, 'rem', p.w, r)]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bad.length === 0 ? (
        <p className="flu-ok">
          Alle {sweep.points.length * 3} Messwerte stimmen mit der Formel überein (Abweichung höchstens {fmt(TOL)}px).
        </p>
      ) : (
        <p className="flu-warn" role="status">
          Bei {bad.map((p) => `${p.w}px`).join(', ')} weicht mindestens ein Messwert um mehr als {fmt(TOL)}px von der Formel ab (rot
          markiert). Mögliche Ursache: eine Mindestschriftgröße in den Einstellungen deines Browsers.
        </p>
      )}
    </div>
  );
}

const BRANCH = { min: 'Minimum', pref: 'fließend', max: 'Maximum' } as const;

/* ---------- Erklärung ---------- */

function Explain({ s, c, sweep, cur, half }: { s: State; c: Coeffs; sweep: Sweep; cur: Point; half: Point }) {
  const r = sweep.root;
  const parts: ReactNode[] = [];
  const b = branch(c, 'rem', cur.w, r);
  const prefVal = c.bRem * r + (c.vw * cur.w) / 100;
  const slopeTxt = c.slope < 0 ? `(${fmt(c.slope, 5)})` : fmt(c.slope, 5);

  parts.push(
    <p key="calc">
      Rechnung: Steigung = ({s.maxSize} − {s.minSize}) / ({s.maxVw} − {s.minVw}) = {fmt(c.slope, 5)}, also {cssNum(c.vw)}vw.
      Achsenabschnitt = {s.minSize} − {slopeTxt} × {s.minVw} = {px(c.intercept)} = {cssNum(c.intercept / 16)}rem. Ergebnis:{' '}
      <code>{valueCss(c, 'rem')}</code>.
    </p>,
  );
  if (s.minSize > s.maxSize) {
    parts.push(
      <p key="desc">
        Die Größe soll mit der Breite <strong>sinken</strong>: Die Steigung ist negativ. Der Rechner schreibt trotzdem den kleineren Wert
        als erstes Argument, denn bei <code>clamp(MIN, VAL, MAX)</code> mit MIN &gt; MAX gewinnt laut Spezifikation immer MIN.
      </p>,
    );
  }
  if (s.minSize === s.maxSize) {
    parts.push(
      <p key="flat">
        Beide Größen sind gleich: Steigung 0, der Wert ist überall {px(s.minSize, 0)}. Dafür brauchst du kein <code>clamp()</code>.
      </p>,
    );
  }

  parts.push(
    <p key="branch">
      Bei {px(cur.w, 0)} Breite ergibt der bevorzugte Wert {px(prefVal)}.{' '}
      {b === 'min' ? (
        <>Das ist kleiner als das Minimum, also greift das Minimum: {px(cur.values.rem)} gemessen.</>
      ) : b === 'max' ? (
        <>Das ist größer als das Maximum, also greift das Maximum: {px(cur.values.rem)} gemessen.</>
      ) : (
        <>Er liegt zwischen den Grenzen und gilt direkt: {px(cur.values.rem)} gemessen.</>
      )}
    </p>,
  );

  // Schrift-Einstellung (Simulation)
  if (r !== 16) {
    const ref = (v: Variant) => expected(c, v, cur.w, 16);
    const f = (v: Variant) => cur.values[v] / ref(v);
    parts.push(
      <p key="root">
        Simulation Schriftgröße {px(r, 0)} statt 16px (Faktor {fmt(r / 16)}): <strong>rem + vw</strong> wächst auf {px(cur.values.rem)}, das
        ist das {fmt(f('rem'))}-fache von {px(ref('rem'))} (berechnet bei 16px).
        {b === 'pref' && f('rem') < r / 16 - 0.01 ? ' Weniger als der volle Faktor, weil der vw-Anteil nicht mitwächst.' : ''}{' '}
        <strong>px + vw</strong> und <strong>nur vw</strong> bleiben bei {px(cur.values.px)} und {px(cur.values.vw)}: Sie enthalten kein{' '}
        <code>rem</code> und ignorieren die Einstellung ganz.
      </p>,
    );
  } else {
    parts.push(
      <p key="root16">
        Bei 16px Root sind <strong>rem + vw</strong> und <strong>px + vw</strong> gleich. Den Unterschied siehst du erst, wenn du die
        Schriftgröße im Browser (Simulation) änderst.
      </p>,
    );
  }

  // Seiten-Zoom 200 % (Modell)
  const z = (v: Variant) => (2 * half.values[v]) / cur.values[v];
  const need = (v: Variant) => zoomForDouble(c, v, cur.w, r);
  parts.push(
    <div key="zoom">
      <p>
        <strong>Seiten-Zoom 200 % (Modell):</strong> Bei 200 % Zoom hat ein {px(cur.w, 0)} breites Fenster nur noch{' '}
        {px(half.w, 0)} CSS-Breite, jedes CSS-Pixel ist doppelt so groß. Gemessen bei {px(half.w, 0)}, mal 2:
      </p>
      <ul>
        {VARIANTS.map((v) => {
          const n = need(v.id);
          return (
            <li key={v.id}>
              {v.label}: {px(cur.values[v.id])} → {px(2 * half.values[v.id])} sichtbar, Faktor {fmt(z(v.id))}.{' '}
              {n === null ? 'Wird durch Zoom nie doppelt so groß (berechnet bis 800 %).' : n <= 2.005 ? 'Doppelt so groß bei 200 %.' : `Doppelt so groß erst ab etwa ${fmt(n * 100, 0)} % Zoom (berechnet).`}
            </li>
          );
        })}
      </ul>
    </div>,
  );
  if (z('vw') < 1.05) {
    parts.push(
      <p key="vwfail">
        Bei <strong>nur vw</strong> hebt sich der Zoom auf: halbe CSS-Breite, doppelt große CSS-Pixel. Genau das beschreibt WCAG als
        Fehler F94.
      </p>,
    );
  }
  return <>{parts}</>;
}
