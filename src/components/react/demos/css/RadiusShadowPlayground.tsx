'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/verlaeufe-schatten.css';

// Radius-Labor: rechnet die benutzten Eckradien nach CSS Backgrounds 3 (Prozent, "/", Skalierung bei Überlappung)
// und misst sie in der Vorschau per Hit-Test (elementFromPoint), denn getComputedStyle liefert nur den
// berechneten Wert (z.B. "50%"), nicht den benutzten. Dazu: Schatten ändern weder die Box noch den Scrollbereich.

type Unit = 'px' | '%';
type Overflow = 'visible' | 'hidden' | 'clip';
type ShadowId = 'none' | 'weich' | 'spread' | 'versetzt' | 'mehrere' | 'inset' | 'outline';
type PresetId = 'gleich' | 'pille' | 'zuviel' | 'prozent' | 'schraeg' | 'blob' | 'eigene';
type Quad = [number, number, number, number];

interface State {
  preset: PresetId;
  w: number;
  h: number;
  unit: Unit;
  r: Quad;
  slash: boolean;
  v: Quad;
  bw: number;
  content: boolean;
  overflow: Overflow;
  shadow: ShadowId;
  shift: boolean;
}

const BASE: Omit<State, 'preset'> = {
  w: 240,
  h: 120,
  unit: 'px',
  r: [16, 16, 16, 16],
  slash: false,
  v: [16, 16, 16, 16],
  bw: 4,
  content: false,
  overflow: 'visible',
  shadow: 'none',
  shift: false,
};

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'gleich', label: '16px an allen Ecken', patch: {} },
  { value: 'pille', label: 'Pille: 400px an allen Ecken', patch: { r: [400, 400, 400, 400] } },
  { value: 'zuviel', label: 'Zu groß: 120px oben, 40px unten', patch: { r: [120, 120, 40, 40] } },
  { value: 'prozent', label: '50 % (Ellipse)', patch: { unit: '%', r: [50, 50, 50, 50] } },
  { value: 'schraeg', label: 'Elliptisch: 80px 20px / 40px', patch: { slash: true, r: [80, 20, 80, 20], v: [40, 40, 40, 40] } },
  { value: 'blob', label: 'Blob: 30% 70% 70% 30% / 30% 30% 70% 70%', patch: { unit: '%', slash: true, r: [30, 70, 70, 30], v: [30, 30, 70, 70] } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'gleich', ...BASE };

const SHADOWS: { value: ShadowId; label: string; css: string }[] = [
  { value: 'none', label: 'kein Schatten', css: '' },
  { value: 'weich', label: 'weich: 0 8px 24px', css: 'box-shadow: 0 8px 24px rgb(30 18 38 / 0.35);' },
  { value: 'spread', label: 'nur spread: 0 0 0 12px', css: 'box-shadow: 0 0 0 12px rgb(124 58 237 / 0.45);' },
  { value: 'versetzt', label: 'hart versetzt: 16px 16px 0', css: 'box-shadow: 16px 16px 0 #1e1226;' },
  { value: 'mehrere', label: 'zwei Schatten (erster liegt oben)', css: 'box-shadow: 0 0 0 6px #7c3aed, 0 0 0 14px #fbbf24;' },
  { value: 'inset', label: 'inset 0 0 0 10px', css: 'box-shadow: inset 0 0 0 10px rgb(124 58 237 / 0.6);' },
  { value: 'outline', label: 'Vergleich: outline 12px', css: 'outline: 12px solid rgb(124 58 237 / 0.45);' },
];

const CORNERS = ['oben links', 'oben rechts', 'unten rechts', 'unten links'] as const;
const LONGHANDS = ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'] as const;

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

/* ---------- Rechnung ---------- */

function radiusCss(s: State) {
  const list = (q: Quad) => (q.every((x) => x === q[0]) ? `${q[0]}${s.unit}` : q.map((x) => `${x}${s.unit}`).join(' '));
  return s.slash ? `${list(s.r)} / ${list(s.v)}` : list(s.r);
}

interface Used {
  /** aufgelöst (Prozent → px), vor der Skalierung: [rx, ry] je Ecke */
  resolved: [number, number][];
  f: number;
  side: string;
  used: [number, number][];
}

/** CSS Backgrounds 3, 4.1 und 4.5: Prozent beziehen sich auf die Border-Box, dann ein gemeinsamer Faktor f */
function usedRadii(s: State): Used {
  const v = s.slash ? s.v : s.r;
  const resolved = s.r.map((rx, i) => {
    const ry = v[i];
    return s.unit === '%' ? [(rx / 100) * s.w, (ry / 100) * s.h] : [rx, ry];
  }) as [number, number][];
  const [tl, tr, br, bl] = resolved;
  const sides: [string, number, number][] = [
    ['oben', s.w, tl[0] + tr[0]],
    ['rechts', s.h, tr[1] + br[1]],
    ['unten', s.w, bl[0] + br[0]],
    ['links', s.h, tl[1] + bl[1]],
  ];
  let f = 1;
  let side = '';
  for (const [name, len, sum] of sides) {
    if (sum > 0 && len / sum < f) {
      f = len / sum;
      side = name;
    }
  }
  return { resolved, f, side, used: resolved.map(([x, y]) => [x * f, y * f]) as [number, number][] };
}

/* ---------- Messung per Hit-Test ---------- */

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}
interface Probed {
  /** gemessene Radien je Ecke, null = kein Bogen messbar */
  radii: ({ rx: number; ry: number } | null)[];
  /** Randpunkte auf den Bögen, in Box-Koordinaten (für das Diagramm) */
  pts: [number, number][];
  hits: number;
}

/**
 * Chromium prüft bei elementFromPoint, ob ein Quadrat von 1 × 1 px ab dem Punkt die Form berührt (im Test gemessen,
 * nicht spezifiziert). Getroffen wird also eine um 1px nach links oben erweiterte Form mit denselben Radien.
 * Die Form ist konvex und enthält ihren Mittelpunkt. Deshalb kreuzt jeder Strahl vom Mittelpunkt den Rand genau
 * einmal, und eine Binärsuche findet den Randpunkt.
 */
function probeShape(doc: Document, isHit: (el: Element | null) => boolean, R: Rect): Probed | null {
  const W = R.width;
  const H = R.height;
  const cx = R.left + W / 2;
  const cy = R.top + H / 2;
  let hits = 0;
  const hit = (x: number, y: number) => {
    hits++;
    return isHit(doc.elementFromPoint(x, y));
  };
  if (!hit(cx, cy)) return null;
  const ox = R.left - 1;
  const oy = R.top - 1;
  const HW = W + 1;
  const HH = H + 1;
  const o = 6;
  const L = ox - o;
  const T = oy - o;
  const Rr = ox + HW + o;
  const B = oy + HH + o;
  const targets: [number, number][] = [];
  for (let x = L; x < Rr; x++) targets.push([x, T]);
  for (let y = T; y < B; y++) targets.push([Rr, y]);
  for (let x = Rr; x > L; x--) targets.push([x, B]);
  for (let y = B; y > T; y--) targets.push([L, y]);
  const pts = targets.map(([tx, ty]) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const m = (lo + hi) / 2;
      if (hit(cx + (tx - cx) * m, cy + (ty - cy) * m)) lo = m;
      else hi = m;
    }
    const m = (lo + hi) / 2;
    return [cx + (tx - cx) * m - ox, cy + (ty - cy) * m - oy] as [number, number];
  });
  // Bogenpunkte nach Richtung der Tangente einer Ecke zuordnen (Umlauf im Uhrzeigersinn)
  const eps = 0.04;
  const n = pts.length;
  const mirrored: [number, number][][] = [[], [], [], []];
  const boxPts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    if (x < eps || y < eps || x > HW - eps || y > HH - eps) continue;
    const [ax, ay] = pts[(i - 2 + n) % n];
    const [bx, by] = pts[(i + 2) % n];
    const tx = bx - ax;
    const ty = by - ay;
    if (Math.abs(tx) < 1e-3 || Math.abs(ty) < 1e-3) continue;
    const k = tx > 0 ? (ty < 0 ? 0 : 1) : ty > 0 ? 2 : 3;
    mirrored[k].push([k === 1 || k === 2 ? HW - x : x, k === 2 || k === 3 ? HH - y : y]);
    // zurück in Box-Koordinaten: Die Bögen sind je Ecke um 0 oder 1px verschoben
    boxPts.push([x - (k === 1 || k === 2 ? 1 : 0), y - (k === 2 || k === 3 ? 1 : 0)]);
  }
  return { radii: mirrored.map(fitCorner), pts: boxPts, hits };
}

/** Ellipse, die beide Kanten berührt: ((x−rx)/rx)² + ((y−ry)/ry)² = 1, Gauß-Newton über 1/rx und 1/ry */
function fitCorner(pts: [number, number][]): { rx: number; ry: number } | null {
  if (pts.length < 4) return null;
  let p = 1 / Math.max(...pts.map((q) => q[0]));
  let q = 1 / Math.max(...pts.map((v) => v[1]));
  for (let it = 0; it < 60; it++) {
    let a = 0;
    let b = 0;
    let c = 0;
    let d = 0;
    let e = 0;
    for (const [x, y] of pts) {
      const u = x * p - 1;
      const v = y * q - 1;
      const r = u * u + v * v - 1;
      const j0 = 2 * x * u;
      const j1 = 2 * y * v;
      a += j0 * j0;
      b += j0 * j1;
      c += j1 * j1;
      d += j0 * r;
      e += j1 * r;
    }
    const det = a * c - b * b;
    if (Math.abs(det) < 1e-24) break;
    const dp = (c * d - b * e) / det;
    const dq = (a * e - b * d) / det;
    p -= dp;
    q -= dq;
    if (Math.abs(dp) < 1e-14 && Math.abs(dq) < 1e-14) break;
  }
  if (!(p > 0 && q > 0) || !Number.isFinite(p) || !Number.isFinite(q)) return null;
  return { rx: 1 / p, ry: 1 / q };
}

interface Layout {
  w: number;
  h: number;
  sw: number;
  cw: number;
  sh: number;
  ch: number;
}

interface RMeasure {
  key: string;
  gcs: string[];
  withShadow: Layout;
  noShadow: Layout;
  hitInShadow: string;
  outer: Probed | null;
  inner: Probed | null;
  fits: boolean;
  ms: number;
}

const nodeName = (el: Element | null) => (el ? `${el.localName}${el.classList.length ? `.${Array.from(el.classList).join('.')}` : ''}` : 'nichts');

function measureAll(doc: Document, s: State, key: string): RMeasure | null {
  const win = doc.defaultView;
  const box = doc.querySelector('.box');
  const sc = doc.querySelector('.sc');
  const fill = doc.querySelector('.fill');
  if (!win || !box || !sc || box.nodeType !== 1) return null;
  const bs = (box as HTMLElement).style;
  const cs = win.getComputedStyle(box);
  const gcs = LONGHANDS.map((p) => cs.getPropertyValue(p));
  const layout = (): Layout => {
    const r = box.getBoundingClientRect();
    return { w: r.width, h: r.height, sw: sc.scrollWidth, cw: sc.clientWidth, sh: sc.scrollHeight, ch: sc.clientHeight };
  };
  const withShadow = layout();
  const r0 = box.getBoundingClientRect();
  const hx = r0.right + 8;
  const hy = r0.top + r0.height / 2;
  const hitInShadow = hx < win.innerWidth ? nodeName(doc.elementFromPoint(hx, hy)) : 'außerhalb der Vorschau';
  // Ohne Schatten und Outline: Ändert sich etwas an Box oder Scrollbereich?
  const prev = { shadow: bs.boxShadow, outline: bs.outline, position: bs.position };
  bs.boxShadow = 'none';
  bs.outline = 'none';
  const noShadow = layout();
  // Für den Hit-Test: Verschiebung kurz aus, Inhalt kurz unsichtbar (alles synchron, kein Bild dazwischen)
  bs.position = 'static';
  const fs = fill && fill.nodeType === 1 ? (fill as HTMLElement).style : null;
  if (fs) fs.visibility = 'hidden';
  const t0 = performance.now();
  const rb = box.getBoundingClientRect();
  const rs = sc.getBoundingClientRect();
  const fits =
    rb.left >= Math.max(0, rs.left) &&
    rb.top >= Math.max(0, rs.top) &&
    rb.right <= Math.min(win.innerWidth, rs.left + sc.clientLeft + sc.clientWidth) &&
    rb.bottom <= Math.min(win.innerHeight, rs.top + sc.clientTop + sc.clientHeight);
  let outer: Probed | null = null;
  let inner: Probed | null = null;
  if (fits) {
    outer = probeShape(doc, (el) => el === box, rb);
    if (fs && fill) {
      fs.visibility = '';
      inner = probeShape(doc, (el) => el === fill, { left: rb.left + s.bw, top: rb.top + s.bw, width: rb.width - 2 * s.bw, height: rb.height - 2 * s.bw });
    }
  }
  const ms = performance.now() - t0;
  if (fs) fs.visibility = '';
  bs.boxShadow = prev.shadow;
  bs.outline = prev.outline;
  bs.position = prev.position;
  return { key, gcs, withShadow, noShadow, hitInShadow, outer, inner, fits, ms };
}

/* ---------- Komponente ---------- */

export default function RadiusShadowPlayground() {
  const [s, setS] = useState<State>(START);
  const [renderedCss, setRenderedCss] = useState('');
  const [m, setM] = useState<RMeasure | null>(null);
  const docRef = useRef<Document | null>(null);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };
  const setQ = (which: 'r' | 'v', i: number, val: number) =>
    setS((p) => {
      const q = [...p[which]] as Quad;
      q[i] = val;
      return { ...p, [which]: q, preset: 'eigene' };
    });

  const u = usedRadii(s);
  const shadow = SHADOWS.find((x) => x.value === s.shadow)!;
  const lines = [
    '  box-sizing: border-box;',
    `  width: ${s.w}px;`,
    `  height: ${s.h}px;`,
    `  border: ${s.bw}px solid #1e1226;`,
    `  border-radius: ${radiusCss(s)};`,
    '  background: #ede4f3;',
  ];
  if (s.content) lines.push(`  overflow: ${s.overflow};`);
  if (shadow.css) lines.push(`  ${shadow.css}`);
  if (s.shift) lines.push('  position: relative;', '  left: 40px;');
  const shownCss =
    `.sc {\n  overflow: auto;\n  padding: 24px;\n}\n.box {\n${lines.join('\n')}\n}` +
    (s.content ? `\n.fill {\n  height: 100%;\n  background: repeating-linear-gradient(45deg, #7c3aed 0 8px, #c4b5fd 8px 16px);\n}` : '');
  const css = `body{padding:8px}.sc{width:fit-content;max-width:100%;box-sizing:border-box;outline:1px dashed #b9a5c4;outline-offset:-1px}\n${shownCss}`;
  const html = `<div class="sc"><div class="box">${s.content ? '<div class="fill"></div>' : ''}</div></div>`;
  const shownHtml = `<div class="sc">\n  <div class="box">${s.content ? '\n    <div class="fill"></div>\n  ' : ''}</div>\n</div>`;
  const key = css;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    setRenderedCss(doc.getElementById('pg-css')?.textContent ?? '');
  }, []);

  useEffect(() => {
    if (renderedCss !== css) return;
    const timer = window.setTimeout(() => {
      const doc = docRef.current;
      if (doc) setM(measureAll(doc, s, key));
    }, 200);
    return () => window.clearTimeout(timer);
    // s steckt vollständig in css
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderedCss, css]);

  const fresh = m && m.key === key ? m : null;
  const maxR = s.unit === '%' ? 100 : 400;

  const computed: ComputedValue[] = [
    { label: 'Faktor f', value: fmt(u.f, 4), hint: u.f < 1 ? `berechnet, kleinstes Verhältnis an der Seite ${u.side}` : 'berechnet: keine Seite ist zu kurz' },
  ];
  if (fresh) {
    computed.push(
      { label: 'Box mit / ohne Schatten', value: `${fmt(fresh.withShadow.w, 2)} × ${fmt(fresh.withShadow.h, 2)} / ${fmt(fresh.noShadow.w, 2)} × ${fmt(fresh.noShadow.h, 2)}`, hint: 'getBoundingClientRect' },
      { label: 'scrollWidth mit / ohne', value: `${fresh.withShadow.sw} / ${fresh.noShadow.sw} px`, hint: `clientWidth ${fresh.withShadow.cw} px` },
      { label: 'scrollHeight mit / ohne', value: `${fresh.withShadow.sh} / ${fresh.noShadow.sh} px`, hint: `clientHeight ${fresh.withShadow.ch} px` },
      { label: 'Hit-Test 8px rechts der Box', value: fresh.hitInShadow, hint: 'elementFromPoint: der Schatten gehört nicht zur Box' },
    );
  }

  return (
    <Playground
      title="Radius-Labor: benutzte Radien, Clipping, Schatten"
      task={
        <p>
          Stell Größe und Radien ein. Das Labor rechnet die benutzten Radien nach der Spezifikation aus (Prozent, <code>/</code>, gemeinsamer
          Faktor bei Überlappung) und misst sie in der Vorschau per Hit-Test. Probier „Pille“ und „Zu groß“, dann Inhalt mit{' '}
          <code>overflow: hidden</code>, dann einen Schatten mit und ohne Verschiebung.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Beispiel" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Slider label="Breite" value={s.w} min={60} max={300} step={10} unit="px" onChange={(v) => set({ w: v })} />
          <Slider label="Höhe" value={s.h} min={40} max={240} step={10} unit="px" onChange={(v) => set({ h: v })} />
          <Segmented
            label="Einheit der Radien"
            value={s.unit}
            options={[
              { value: 'px', label: 'px' },
              { value: '%', label: '%' },
            ]}
            onChange={(v) => set({ unit: v, r: v === '%' ? [10, 10, 10, 10] : [16, 16, 16, 16], v: v === '%' ? [10, 10, 10, 10] : [16, 16, 16, 16] })}
          />
          {CORNERS.map((c, i) => (
            <Slider key={c} label={`${s.slash ? 'Waagerecht' : 'Radius'} ${c}`} value={s.r[i]} min={0} max={maxR} unit={s.unit} onChange={(v) => setQ('r', i, v)} />
          ))}
          <Toggle label="Senkrechte Radien getrennt (/)" checked={s.slash} onChange={(v) => set({ slash: v, v: [...s.r] as Quad })} />
          {s.slash &&
            CORNERS.map((c, i) => (
              <Slider key={`v-${c}`} label={`Senkrecht ${c}`} value={s.v[i]} min={0} max={maxR} unit={s.unit} onChange={(v) => setQ('v', i, v)} />
            ))}
          <Slider label="Rahmenbreite" value={s.bw} min={0} max={24} unit="px" onChange={(v) => set({ bw: v })} />
          <Toggle label="Inhalt (gestreifte Fläche)" checked={s.content} onChange={(v) => set({ content: v })} />
          {s.content && (
            <Segmented
              label="overflow"
              value={s.overflow}
              options={[
                { value: 'visible', label: 'visible' },
                { value: 'hidden', label: 'hidden' },
                { value: 'clip', label: 'clip' },
              ]}
              onChange={(v) => set({ overflow: v })}
            />
          )}
          <Select label="Schatten" value={s.shadow} options={SHADOWS.map(({ value, label }) => ({ value, label }))} onChange={(v) => set({ shadow: v })} />
          <Toggle label="Zum Vergleich: position: relative; left: 40px" checked={s.shift} onChange={(v) => set({ shift: v })} />
        </>
      }
      preview={<LivePreview title="Vorschau: Box mit border-radius im Scroll-Container" html={html} css={css} minHeight={140} onRender={onRender} />}
      aside={<RadiusResults s={s} u={u} m={fresh} />}
      computed={computed}
      result={<Explain s={s} u={u} m={fresh} />}
      code={[
        { lang: 'css', code: shownCss },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Gemessen: <code>getComputedStyle</code> der vier Eck-Eigenschaften, <code>getBoundingClientRect</code>, <code>scrollWidth</code> und{' '}
          <code>scrollHeight</code> des Containers (einmal mit, einmal kurz ohne Schatten) und die Form per <code>elementFromPoint</code>: Von der
          Mitte aus sucht das Labor auf rund {2 * (s.w + s.h)} Strahlen den Rand und legt durch die Randpunkte jeder Ecke eine Ellipse. Dass
          Chromium dabei ein Quadrat von 1 × 1 px prüft, ist im Test gemessen, nicht spezifiziert. Laut CSS Backgrounds 3 schneidet{' '}
          <code>border-radius</code> auch die Trefferfläche ab. Berechnet: Prozent, Faktor f und innere Radien nach der Spezifikation. Mehr
          zum Abschneiden von Inhalt in <Link href="/css/overflow-umbruch/">Overflow und Umbruch</Link>.
        </>
      }
    />
  );
}

/* ---------- Ergebnisse ---------- */

function RadiusResults({ s, u, m }: { s: State; u: Used; m: RMeasure | null }) {
  if (!m) return <div className="pg-diagram vs-wait">Messung läuft …</div>;
  const pair = (rx: number, ry: number) => (Math.abs(rx - ry) < 0.15 ? fmt(rx) : `${fmt(rx)} / ${fmt(ry)}`);
  const innerExp = u.used.map(([rx, ry]) => [Math.max(0, rx - s.bw), Math.max(0, ry - s.bw)] as [number, number]);
  const clipped = s.content && s.overflow !== 'visible';
  const dev = (got: { rx: number; ry: number } | null, exp: [number, number]) =>
    got ? Math.max(Math.abs(got.rx - exp[0]), Math.abs(got.ry - exp[1])) : Math.max(exp[0], exp[1]);
  return (
    <div className="pg-diagram vs-out">
      {!m.fits && (
        <p className="vs-warn" role="status">
          Die Box passt nicht ganz in den sichtbaren Bereich der Vorschau. Der Hit-Test braucht jeden Randpunkt im Bild: Mach die Box schmaler.
        </p>
      )}
      <div className="vs-table-wrap" tabIndex={0} role="region" aria-label="Eckradien, waagerecht scrollbar">
        <table className="vs-table">
          <caption>Radien in px (waagerecht / senkrecht)</caption>
          <thead>
            <tr>
              <th scope="col">Ecke</th>
              <th scope="col">getComputedStyle</th>
              <th scope="col">aufgelöst</th>
              <th scope="col">× f (berechnet)</th>
              <th scope="col">Hit-Test (gemessen)</th>
              <th scope="col">Δ</th>
            </tr>
          </thead>
          <tbody>
            {CORNERS.map((c, i) => {
              const got = m.outer?.radii[i] ?? null;
              const d = dev(got, u.used[i]);
              return (
                <tr key={c}>
                  <th scope="row">{c}</th>
                  <td>{m.gcs[i]}</td>
                  <td>{pair(...u.resolved[i])}</td>
                  <td>{pair(...u.used[i])}</td>
                  <td>{!m.outer ? '–' : got ? pair(got.rx, got.ry) : '0 (kein Bogen)'}</td>
                  <td className={m.outer && d > 0.5 ? 'vs-bad' : undefined}>{m.outer ? fmt(d, 2) : '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {s.content && (
        <div className="vs-table-wrap" tabIndex={0} role="region" aria-label="Innere Radien, waagerecht scrollbar">
          <table className="vs-table">
            <caption>Inhalt an der Innenkante (Padding-Kante): innerer Radius = äußerer − Rahmen</caption>
            <thead>
              <tr>
                <th scope="col">Ecke</th>
                <th scope="col">Erwartet</th>
                <th scope="col">Hit-Test am Inhalt</th>
                <th scope="col">Δ</th>
              </tr>
            </thead>
            <tbody>
              {CORNERS.map((c, i) => {
                const got = m.inner?.radii[i] ?? null;
                const exp: [number, number] = clipped ? innerExp[i] : [0, 0];
                const d = dev(got, exp);
                return (
                  <tr key={c}>
                    <th scope="row">{c}</th>
                    <td>{clipped ? pair(...exp) : '0 (nicht abgeschnitten)'}</td>
                    <td>{!m.inner ? '–' : got ? pair(got.rx, got.ry) : '0 (eckig)'}</td>
                    <td className={m.inner && d > 0.5 ? 'vs-bad' : undefined}>{m.inner ? fmt(d, 2) : '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <ShapeFigure s={s} u={u} m={m} innerExp={innerExp} clipped={clipped} />
      {m.outer && (
        <p className="vs-serial">
          {m.outer.hits + (m.inner?.hits ?? 0)} Hit-Tests in {fmt(m.ms, 0)} ms (gemessen auf diesem Gerät).
        </p>
      )}
    </div>
  );
}

function roundedPath(x0: number, y0: number, x1: number, y1: number, r: [number, number][]) {
  const [tl, tr, br, bl] = r;
  const n = (v: number) => Math.round(v * 100) / 100;
  return [
    `M${n(x0 + tl[0])} ${n(y0)}`,
    `H${n(x1 - tr[0])}`,
    `A${n(tr[0])} ${n(tr[1])} 0 0 1 ${n(x1)} ${n(y0 + tr[1])}`,
    `V${n(y1 - br[1])}`,
    `A${n(br[0])} ${n(br[1])} 0 0 1 ${n(x1 - br[0])} ${n(y1)}`,
    `H${n(x0 + bl[0])}`,
    `A${n(bl[0])} ${n(bl[1])} 0 0 1 ${n(x0)} ${n(y1 - bl[1])}`,
    `V${n(y0 + tl[1])}`,
    `A${n(tl[0])} ${n(tl[1])} 0 0 1 ${n(x0 + tl[0])} ${n(y0)}Z`,
  ].join(' ');
}

function ShapeFigure({ s, u, m, innerExp, clipped }: { s: State; u: Used; m: RMeasure; innerExp: [number, number][]; clipped: boolean }) {
  const pad = 12;
  const outerPts = (m.outer?.pts ?? []).filter((_, i) => i % 3 === 0);
  const innerPts = (m.inner?.pts ?? []).filter((_, i) => i % 3 === 0);
  return (
    <figure className="vs-fig">
      <svg viewBox={`${-pad} ${-pad} ${s.w + 2 * pad} ${s.h + 2 * pad}`} role="img" aria-labelledby="vs-shape-t">
        <title id="vs-shape-t">
          Berechnete Form als gestrichelte Linie, gemessene Randpunkte der Bögen als Punkte. Liegen die Punkte auf der Linie, stimmen Rechnung und
          Browser überein.
        </title>
        <rect x="0" y="0" width={s.w} height={s.h} fill="none" stroke="#d8cbe0" strokeWidth="1" />
        <path d={roundedPath(0, 0, s.w, s.h, u.used)} fill="#f3eef5" stroke="#1e1226" strokeWidth="1.5" strokeDasharray="5 4" />
        {s.content && clipped && s.bw > 0 && (
          <path d={roundedPath(s.bw, s.bw, s.w - s.bw, s.h - s.bw, innerExp)} fill="none" stroke="#7c3aed" strokeWidth="1.2" strokeDasharray="3 3" />
        )}
        {outerPts.map(([x, y], i) => (
          <circle key={`o${i}`} cx={x} cy={y} r="1.6" fill="#c21366" />
        ))}
        {innerPts.map(([x, y], i) => (
          <circle key={`i${i}`} cx={x + s.bw} cy={y + s.bw} r="1.3" fill="#7c3aed" />
        ))}
      </svg>
      <figcaption>
        Gestrichelt: berechnete Form{clipped && s.bw > 0 ? ' (außen schwarz, innen lila)' : ''}. Punkte: gemessene Randpunkte auf den Bögen (jeder
        dritte){s.content ? ', lila für den Inhalt' : ''}. Das graue Rechteck ist die Border-Box.
      </figcaption>
    </figure>
  );
}

function Explain({ s, u, m }: { s: State; u: Used; m: RMeasure | null }) {
  const out: ReactNode[] = [];
  if (u.f < 1)
    out.push(
      <p key="f">
        An der Seite {u.side} sind die Radien zusammen größer als die Seite. Laut Spezifikation werden dann <strong>alle</strong> Radien mit
        demselben Faktor f = {fmt(u.f, 4)} verkleinert, auch Ecken, die allein gepasst hätten. Darum wird aus „sehr groß“ eine saubere Pille
        und kein Knick.
      </p>,
    );
  else out.push(<p key="nf">Keine Seite ist zu kurz: f = 1, die benutzten Radien sind die aufgelösten.</p>);
  if (s.unit === '%')
    out.push(
      <p key="pct">
        Prozent beziehen sich waagerecht auf die Breite ({s.w}px) und senkrecht auf die Höhe ({s.h}px) der Border-Box. Bei ungleichen Seiten ist
        jeder Prozent-Radius deshalb eine Ellipse. <code>getComputedStyle</code> zeigt trotzdem nur den Prozentwert.
      </p>,
    );
  if (s.content)
    out.push(
      <p key="clip">
        {s.overflow === 'visible'
          ? 'Mit overflow: visible ragen die Ecken des Inhalts über die Rundung hinaus. Der Hit-Test trifft den Inhalt dort noch.'
          : `Mit overflow: ${s.overflow} wird der Inhalt an der gerundeten Padding-Kante abgeschnitten. Deren Radius ist der äußere minus Rahmenbreite (${s.bw}px), mindestens 0.`}
      </p>,
    );
  if (m) {
    const same = m.withShadow.w === m.noShadow.w && m.withShadow.h === m.noShadow.h && m.withShadow.sw === m.noShadow.sw && m.withShadow.sh === m.noShadow.sh;
    if (s.shadow !== 'none')
      out.push(
        <p key="sh">
          {same
            ? 'Box und Scrollbereich sind mit und ohne Schatten gleich groß. Schatten (und Outline) zählen nur als Ink Overflow: Sie werden gemalt, aber nicht gescrollt.'
            : 'Achtung: Mit und ohne Schatten unterscheiden sich die Messwerte. Das widerspricht der Spezifikation.'}{' '}
          Was über das Padding des Containers hinausragt, schneidet <code>overflow: auto</code> ab.
        </p>,
      );
    if (s.shift)
      out.push(
        <p key="shift">
          Die verschobene Box dagegen vergrößert den Scrollbereich: scrollWidth {m.withShadow.sw}px bei clientWidth {m.withShadow.cw}px.
        </p>,
      );
  }
  return <>{out}</>;
}
