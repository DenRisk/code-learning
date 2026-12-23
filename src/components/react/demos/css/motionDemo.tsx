'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Slider } from '@/components/playground/controls';
import '../../../../styles/demos/motion-demo.css';

// Gemeinsame Teile der Demos zu Transforms, Transitions und Keyframes.
// Die Animation in der Vorschau ist immer angehalten. Der Zeitregler setzt ihre currentTime,
// „Abspielen“ schiebt nur den Zeitregler. So zeigen Vorschau, Grafik und Zahlen immer denselben Moment.

/** Gehört in das CSS der Vorschau: schaltet Transition und Animation kurz ab, um sie neu zu starten */
export const RESTART_CSS = '.pg-still .box{transition:none !important;animation:none !important}';

export const fmt = (n: number, digits = 0) => (Math.abs(n) < 0.5 * 10 ** -digits ? 0 : n).toLocaleString('de-DE', { maximumFractionDigits: digits, useGrouping: false });
export const pct = (n: number) => `${fmt(n * 100, 1)} %`;

/** Liest die berechneten Stile und zwingt den Browser damit, Änderungen sofort auszuwerten */
function flush(el: Element) {
  void el.ownerDocument.defaultView?.getComputedStyle(el).transform;
}

/** Startet die CSS-Animation von .box neu und hält sie bei t Millisekunden an */
export function seekAnimation(doc: Document, t: number): HTMLElement | null {
  const box = doc.querySelector<HTMLElement>('.box');
  if (!box) return null;
  const root = doc.documentElement;
  root.classList.add('pg-still');
  flush(box);
  root.classList.remove('pg-still');
  flush(box);
  const anim = box.getAnimations()[0];
  if (!anim) return null;
  anim.pause();
  anim.currentTime = t;
  return box;
}

/** Startet die Transition von .box neu (Klasse is-on am <html>) und hält sie bei t Millisekunden an */
export function seekTransition(doc: Document, t: number): HTMLElement | null {
  const box = doc.querySelector<HTMLElement>('.box');
  if (!box) return null;
  const root = doc.documentElement;
  root.classList.add('pg-still');
  root.classList.remove('is-on');
  flush(box);
  root.classList.remove('pg-still');
  flush(box);
  root.classList.add('is-on');
  flush(box);
  const anim = box.getAnimations()[0];
  if (!anim) return null;
  anim.pause();
  anim.currentTime = t;
  return box;
}

/** Berechnete Verschiebung in px */
export function readShift(el: Element): { x: number; y: number } {
  const value = el.ownerDocument.defaultView?.getComputedStyle(el).transform;
  if (!value || value === 'none') return { x: 0, y: 0 };
  const m = new DOMMatrix(value);
  return { x: m.m41, y: m.m42 };
}

export interface ChartPoint {
  t: number;
  y: number;
}

/** Messzeitpunkte: gleichmäßig verteilt, dazu knapp vor und nach jeder Sprungstelle */
export function timeGrid(end: number, jumps: number[] = []): number[] {
  const ts = new Set<number>();
  for (let i = 0; i <= 60; i++) ts.add((end * i) / 60);
  for (const j of jumps) for (const x of [j - 1, j]) if (x >= 0 && x <= end) ts.add(x);
  return [...ts].sort((a, b) => a - b);
}

/**
 * Misst den Verlauf in der Vorschau. `seek` setzt die Vorschau auf einen Zeitpunkt und gibt den gemessenen Wert zurück.
 * Neu gemessen wird, wenn sich das CSS der Vorschau (onRender) oder `extra` ändert.
 */
export function useMeasuredCurve(seek: (doc: Document, t: number) => number | null, times: number[], t: number, extra = '') {
  const [points, setPoints] = useState<ChartPoint[]>([]);
  const [now, setNow] = useState<number | null>(null);
  const docRef = useRef<Document | null>(null);
  const latest = useRef({ seek, times, t });
  latest.current = { seek, times, t };

  const measure = useCallback(() => {
    const doc = docRef.current;
    if (!doc) return;
    const cur = latest.current;
    const out: ChartPoint[] = [];
    for (const x of cur.times) {
      const y = cur.seek(doc, x);
      if (y !== null) out.push({ t: x, y });
    }
    setPoints(out);
    setNow(cur.seek(doc, cur.t));
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      measure();
    },
    [measure],
  );

  useEffect(measure, [extra, measure]);

  useEffect(() => {
    if (docRef.current) setNow(latest.current.seek(docRef.current, t));
  }, [t]);

  return { points, now, onRender };
}

/** Schiebt die Zeit einmal von 0 bis `end` (ms). Nur auf Knopfdruck. */
export function usePlayhead(end: number, onTime: (t: number) => void) {
  const raf = useRef(0);
  const stop = useCallback(() => cancelAnimationFrame(raf.current), []);
  useEffect(() => stop, [stop]);
  const play = () => {
    stop();
    const start = performance.now();
    onTime(0);
    const tick = (now: number) => {
      const t = Math.min(end, Math.max(0, now - start));
      onTime(Math.round(t));
      if (t < end) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  return { play, stop };
}

/** Wünscht das System weniger Bewegung? Beim ersten Rendern immer false (statischer Export). */
export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduce;
}

/** Knopf „Abspielen“ und Zeitregler in einer Zeile. Bei reduzierter Bewegung bleibt nur der Regler. */
export function PlayBar({ t, end, step = 20, onTime }: { t: number; end: number; step?: number; onTime: (t: number) => void }) {
  const reduce = useReducedMotion();
  const { play, stop } = usePlayhead(end, onTime);
  // Ändert sich die Länge, passt ein laufendes Abspielen nicht mehr
  useEffect(() => stop, [end, stop]);
  return (
    <div>
      <div className="mot-bar">
        {!reduce && (
          <button type="button" className="btn btn-primary mot-play" onClick={play}>
            Abspielen
          </button>
        )}
        <Slider
          label="Zeit"
          value={t}
          min={0}
          max={end}
          step={step}
          unit=" ms"
          onChange={(v) => {
            stop();
            onTime(v);
          }}
        />
      </div>
      {reduce && <p className="mot-note">Dein Gerät wünscht weniger Bewegung. Zieh deshalb am Regler.</p>}
    </div>
  );
}

interface ChartProps {
  /** Beschreibung für Screenreader */
  label: string;
  points: ChartPoint[];
  end: number;
  /** Aktueller Moment */
  now?: { t: number; y: number | null; label?: string };
  /** Namen der Linien bei y = 0 und y = 1 */
  names: [string, string];
  /** Sichtbarer Bereich der y-Achse */
  range?: [number, number];
  /** y wächst nach unten, z.B. bei translateY */
  down?: boolean;
  /** Senkrechte Linien mit Beschriftung */
  marks?: { t: number; label: string }[];
  /** Hinterlegte Zeitabschnitte */
  zones?: { from: number; to: number; label: string; plain?: boolean }[];
  width?: number;
  height?: number;
}

/** Kleine Grafik: gemessener Wert über der Zeit */
export function MotionChart({ label, points, end, now, names, range = [-0.08, 1.08], down, marks = [], zones = [], width = 300, height = 136 }: ChartProps) {
  const m = { l: 47, r: 8, t: 6, b: 20 };
  const sx = (t: number) => m.l + (t / end) * (width - m.l - m.r);
  const sy = (y: number) => {
    const part = (y - range[0]) / (range[1] - range[0]);
    return m.t + (down ? part : 1 - part) * (height - m.t - m.b);
  };
  const bottom = height - m.b;
  return (
    <svg className="mot-chart" viewBox={`0 0 ${width} ${height}`} style={{ maxWidth: width * 1.5 }} role="img" aria-label={label}>
      {zones.map((z) => (
        <g key={z.label}>
          <rect x={sx(z.from)} y={m.t} width={sx(z.to) - sx(z.from)} height={bottom - m.t} fill={z.plain ? 'none' : '#eee6f2'} />
          <text x={(sx(z.from) + sx(z.to)) / 2} y={height - 6} textAnchor="middle">
            {z.label}
          </text>
        </g>
      ))}
      <g stroke="#b9a5c4" strokeDasharray="4 3">
        <line x1={m.l} x2={width - m.r} y1={sy(0)} y2={sy(0)} />
        <line x1={m.l} x2={width - m.r} y1={sy(1)} y2={sy(1)} />
        {marks.map((k) => (
          <line key={k.t} x1={sx(k.t)} x2={sx(k.t)} y1={m.t} y2={bottom} />
        ))}
      </g>
      <text x={m.l - 5} y={sy(0) + 4} textAnchor="end">
        {names[0]}
      </text>
      <text x={m.l - 5} y={sy(1) + 4} textAnchor="end">
        {names[1]}
      </text>
      {marks.map((k) => (
        <text key={k.t} x={sx(k.t)} y={height - 6} textAnchor={k.t >= end ? 'end' : k.t <= 0 ? 'start' : 'middle'}>
          {k.label}
        </text>
      ))}
      <polyline points={points.map((p) => `${sx(p.t).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')} fill="none" stroke="#c21366" strokeWidth="2.5" />
      {now && now.y !== null && (
        <g>
          <line x1={sx(now.t)} x2={sx(now.t)} y1={m.t} y2={bottom} stroke="#1d5fb8" strokeWidth="1.5" />
          <circle cx={sx(now.t)} cy={sy(now.y)} r="5" fill="#1d5fb8" stroke="#fff" strokeWidth="1.5" />
          {now.label && (
            <text
              className="mot-now"
              x={sx(now.t) + (now.t > end * 0.7 ? -8 : 8)}
              y={sy(now.y) + 17 > bottom - 4 ? sy(now.y) - 10 : sy(now.y) + 17}
              textAnchor={now.t > end * 0.7 ? 'end' : 'start'}
            >
              {now.label}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}
