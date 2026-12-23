'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/verlaeufe-schatten.css';

// Zwei kleine Demos: Schatten zählen nicht zum Layout, und zu große Radien schrumpfen gemeinsam.
// getComputedStyle liefert nur den angegebenen Radius. Den benutzten misst die Demo per elementFromPoint.

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

/* ---------- 1. Schatten brauchen keinen Platz ---------- */

type ShadowId = 'weich' | 'spread' | 'versetzt' | 'zwei' | 'inset' | 'outline';
const SHADOWS: { value: ShadowId; label: string; css: string }[] = [
  { value: 'versetzt', label: 'hart versetzt: 24px 24px 0', css: 'box-shadow: 24px 24px 0 #5b4a63;' },
  { value: 'weich', label: 'weich: 0 8px 24px', css: 'box-shadow: 0 8px 24px rgb(30 18 38 / 0.5);' },
  { value: 'spread', label: 'nur spread: 0 0 0 24px', css: 'box-shadow: 0 0 0 24px #c4b5fd;' },
  { value: 'zwei', label: 'zwei Schatten: 6px und 24px', css: 'box-shadow:\n    0 0 0 6px #7c3aed,\n    0 0 0 24px #fbbf24;' },
  { value: 'inset', label: 'innen: inset 0 0 0 10px', css: 'box-shadow: inset 0 0 0 10px #7c3aed;' },
  { value: 'outline', label: 'zum Vergleich: outline 24px', css: 'outline: 24px solid #c4b5fd;' },
];

interface ShadowMeasure {
  css: string;
  boxWith: number;
  boxWithout: number;
  scrollWith: number;
  scrollWithout: number;
  client: number;
}

export function ShadowLayoutDemo() {
  const [shadow, setShadow] = useState<ShadowId>('versetzt');
  const [shift, setShift] = useState(false);
  const [m, setM] = useState<ShadowMeasure | null>(null);
  const sh = SHADOWS.find((x) => x.value === shadow)!;
  const shown = `.container {
  overflow: auto;
  padding: 16px;
}

.box {
  height: 72px;
  background: #ede4f3;
  ${sh.css}${shift ? '\n  position: relative;\n  left: 60px;' : ''}
}`;
  const css = `body { padding: 10px; }
.container { outline: 2px dashed #8a7894; }
.box { display: grid; place-items: center; }
${shown}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    const sc = doc.querySelector('.container');
    if (!box || !sc) return;
    const read = () => ({ box: box.getBoundingClientRect().width, scroll: sc.scrollWidth });
    const a = read();
    // Dieselbe Box kurz ohne Schatten messen, ohne dass ein Bild dazwischen gezeichnet wird
    box.style.boxShadow = 'none';
    box.style.outline = 'none';
    const b = read();
    box.removeAttribute('style');
    setM({ css: doc.getElementById('pg-css')?.textContent ?? '', boxWith: a.box, boxWithout: b.box, scrollWith: a.scroll, scrollWithout: b.scroll, client: sc.clientWidth });
  }, []);
  const live = m && m.css === css ? m : null;
  const more = live ? live.scrollWith - live.client : 0;

  return (
    <MiniPlayground
      title="Braucht ein Schatten Platz?"
      task="Probier die Schatten. Verschieb dann die Box selbst."
      onReset={() => {
        setShadow('versetzt');
        setShift(false);
      }}
      controls={
        <>
          <Select label="Schatten der Box" value={shadow} options={SHADOWS.map(({ value, label }) => ({ value, label }))} onChange={setShadow} />
          <Toggle label="Box um 60px verschieben" checked={shift} onChange={setShift} />
        </>
      }
      result={
        shift
          ? `Die Box selbst ragt heraus. Sie zählt zum Scrollbereich, er wächst um ${live ? fmt(more, 0) : '…'} px.`
          : shadow === 'inset'
            ? 'Der innere Schatten liegt auf dem Hintergrund der Box. Auch er ändert keine Größe.'
            : `${shadow === 'outline' ? 'Auch eine Outline' : 'Der Schatten'} wird am Container abgeschnitten. Scrollen kannst du nicht.${shadow === 'zwei' ? ' Der erste Schatten liegt oben.' : ''}`
      }
      details={[
        {
          label: 'Messwerte',
          content: live ? (
            <Facts
              items={[
                { label: 'Breite der Box mit Schatten', value: `${fmt(live.boxWith)} px` },
                { label: 'Breite der Box ohne Schatten', value: `${fmt(live.boxWithout)} px` },
                { label: 'scrollWidth mit Schatten', value: `${live.scrollWith} px` },
                { label: 'scrollWidth ohne Schatten', value: `${live.scrollWithout} px` },
                { label: 'clientWidth des Containers', value: `${live.client} px` },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={shown} /> },
      ]}
    >
      <LivePreview title="Vorschau: Box mit Schatten in einem Container mit overflow auto" html={'<div class="container"><div class="box">Box</div></div>'} css={css} minHeight={124} onRender={onRender} />
      <Facts items={[{ label: 'Container lässt sich scrollen', value: live ? (more > 0 ? 'ja' : 'nein') : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Zu große Radien ---------- */

type Unit = 'px' | '%';
type Pair = [number, number];
const W = 240;
const H = 120;
const R_START = { top: 120, bottom: 40, unit: 'px' as Unit };

/** Prozent auflösen, dann ein gemeinsamer Faktor f für alle Radien (kleinstes Verhältnis Seite / Summe) */
function usedRadii(top: number, bottom: number, unit: Unit): { f: number; side: string; need: number; len: number; top: Pair; bottom: Pair } {
  const px = (v: number): Pair => (unit === '%' ? [(v / 100) * W, (v / 100) * H] : [v, v]);
  const t = px(top);
  const b = px(bottom);
  const sides: [string, number, number][] = [
    ['links und rechts', H, t[1] + b[1]],
    ['oben', W, 2 * t[0]],
    ['unten', W, 2 * b[0]],
  ];
  let best = { f: 1, side: '', need: 0, len: 0 };
  for (const [side, len, need] of sides) if (need > 0 && len / need < best.f - 1e-9) best = { f: len / need, side, need, len };
  return { ...best, top: [t[0] * best.f, t[1] * best.f], bottom: [b[0] * best.f, b[1] * best.f] };
}

/**
 * Sucht auf Strahlen von der Mitte aus den Rand der Form und legt durch die Randpunkte jeder Ecke eine Ellipse.
 * Chromium prüft bei elementFromPoint ein Quadrat von 1 × 1 px ab dem Punkt (gemessen, nicht spezifiziert).
 * Getroffen wird also eine um 1px nach links oben erweiterte Form mit denselben Radien.
 */
function probeRadii(doc: Document, box: Element): (Pair | null)[] | null {
  const R = box.getBoundingClientRect();
  const win = doc.defaultView;
  if (!win || R.left < 1 || R.top < 1 || R.right > win.innerWidth || R.bottom > win.innerHeight) return null;
  const cx = R.left + R.width / 2;
  const cy = R.top + R.height / 2;
  const hit = (x: number, y: number) => doc.elementFromPoint(x, y) === box;
  if (!hit(cx, cy)) return null;
  const ox = R.left - 1;
  const oy = R.top - 1;
  const HW = R.width + 1;
  const HH = R.height + 1;
  const o = 6;
  const step = 2;
  const targets: Pair[] = [];
  for (let x = ox - o; x < ox + HW + o; x += step) targets.push([x, oy - o]);
  for (let y = oy - o; y < oy + HH + o; y += step) targets.push([ox + HW + o, y]);
  for (let x = ox + HW + o; x > ox - o; x -= step) targets.push([x, oy + HH + o]);
  for (let y = oy + HH + o; y > oy - o; y -= step) targets.push([ox - o, y]);
  const pts = targets.map(([tx, ty]): Pair => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 17; i++) {
      const mid = (lo + hi) / 2;
      if (hit(cx + (tx - cx) * mid, cy + (ty - cy) * mid)) lo = mid;
      else hi = mid;
    }
    const mid = (lo + hi) / 2;
    return [cx + (tx - cx) * mid - ox, cy + (ty - cy) * mid - oy];
  });
  // Bogenpunkte nach Richtung der Tangente einer Ecke zuordnen (im Uhrzeigersinn ab oben links)
  const eps = 0.04;
  const n = pts.length;
  const corners: Pair[][] = [[], [], [], []];
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    if (x < eps || y < eps || x > HW - eps || y > HH - eps) continue;
    const [ax, ay] = pts[(i - 1 + n) % n];
    const [bx, by] = pts[(i + 1) % n];
    const tx = bx - ax;
    const ty = by - ay;
    if (Math.abs(tx) < 1e-3 || Math.abs(ty) < 1e-3) continue;
    const k = tx > 0 ? (ty < 0 ? 0 : 1) : ty > 0 ? 2 : 3;
    corners[k].push([k === 1 || k === 2 ? HW - x : x, k >= 2 ? HH - y : y]);
  }
  return corners.map(fitCorner);
}

/** Ellipse, die beide Kanten berührt: ((x−rx)/rx)² + ((y−ry)/ry)² = 1, Gauß-Newton über 1/rx und 1/ry */
function fitCorner(pts: Pair[]): Pair | null {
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
  return [1 / p, 1 / q];
}

const pairText = ([x, y]: Pair) => (Math.abs(x - y) < 0.15 ? `${fmt(x, 0)} px` : `${fmt(x, 0)} × ${fmt(y, 0)} px`);

export function RadiusFactorDemo() {
  const [{ top, bottom, unit }, setR] = useState(R_START);
  const [m, setM] = useState<{ css: string; radii: (Pair | null)[] | null; computed: [string, string] } | null>(null);
  const [rendered, setRendered] = useState('');
  const docRef = useRef<Document | null>(null);
  const shown = `.box {
  width: ${W}px;
  height: ${H}px;
  /* oben links, oben rechts,
     unten rechts, unten links */
  border-radius:
    ${top}${unit} ${top}${unit}
    ${bottom}${unit} ${bottom}${unit};
}`;
  const css = `body { padding: 8px; }
.box { margin: 0 auto; background: #c4b5fd; }
${shown}`;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    setRendered(doc.getElementById('pg-css')?.textContent ?? '');
  }, []);
  // Der Test fragt viele Punkte ab. Deshalb erst messen, wenn der Regler kurz ruht.
  useEffect(() => {
    if (rendered !== css) return;
    const timer = window.setTimeout(() => {
      const doc = docRef.current;
      const box = doc?.querySelector('.box');
      if (!doc?.defaultView || !box) return;
      const cs = doc.defaultView.getComputedStyle(box);
      setM({ css, radii: probeRadii(doc, box), computed: [cs.borderTopLeftRadius, cs.borderBottomLeftRadius] });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [rendered, css]);

  const live = m && m.css === css ? m : null;
  const u = usedRadii(top, bottom, unit);
  const got = (i: number) => (!live ? '…' : !live.radii ? 'nicht messbar' : live.radii[i] ? pairText(live.radii[i]) : '0 px');
  const set = (patch: Partial<typeof R_START>) => setR((p) => ({ ...p, ...patch }));

  return (
    <MiniPlayground
      title="Wenn Radien zu groß sind"
      task="Zieh den oberen Radius nach links. Was machen die unteren Ecken?"
      onReset={() => setR(R_START)}
      controls={
        <>
          <Slider label="Radius oben" value={top} min={0} max={unit === 'px' ? 200 : 100} step={unit === 'px' ? 10 : 5} unit={unit} onChange={(v) => set({ top: v })} />
          <Slider label="Radius unten" value={bottom} min={0} max={unit === 'px' ? 200 : 100} step={unit === 'px' ? 10 : 5} unit={unit} onChange={(v) => set({ bottom: v })} />
          <Toggle label="Radien in Prozent" checked={unit === '%'} onChange={(v) => setR(v ? { top: 50, bottom: 50, unit: '%' } : R_START)} />
        </>
      }
      result={
        u.f < 1
          ? `${u.side === 'oben' ? 'Oben' : u.side === 'unten' ? 'Unten' : 'Links und rechts'} fehlt Platz. Der Browser nimmt alle Radien mal ${fmt(u.f, 2)}.`
          : unit === '%'
            ? 'Prozent rechnen quer mit der Breite, hoch mit der Höhe. So entstehen Ellipsen.'
            : 'Alle Radien passen. Der Browser benutzt sie wie angegeben.'
      }
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Oben: getComputedStyle', value: live?.computed[0] ?? '…' },
                  { label: 'Oben: gemessen', value: got(0) },
                  { label: 'Oben: berechnet', value: pairText(u.top) },
                  { label: 'Unten: getComputedStyle', value: live?.computed[1] ?? '…' },
                  { label: 'Unten: gemessen', value: got(3) },
                  { label: 'Unten: berechnet', value: pairText(u.bottom) },
                ]}
              />
              {u.f < 1 && (
                <p>
                  Der Faktor: {fmt(u.len, 0)} px Platz geteilt durch {fmt(u.need, 0)} px, die beide Radien zusammen brauchen.
                </p>
              )}
              <p>
                Den benutzten Radius gibt es in keiner Eigenschaft. Die Demo tastet deshalb mit <code>elementFromPoint</code> den Rand der Box
                ab.
              </p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={shown} /> },
      ]}
    >
      <LivePreview title="Vorschau: Box mit runden Ecken" html={'<div class="box"></div>'} css={css} minHeight={H + 16} onRender={onRender} />
      <Facts items={[{ label: 'Benutzt oben / unten', value: `${got(0)} / ${got(3)}` }]} />
    </MiniPlayground>
  );
}
