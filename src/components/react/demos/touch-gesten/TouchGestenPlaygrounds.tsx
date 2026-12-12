'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/touch-gesten.css';

// Drei kleine Playgrounds für accessibility/touch-gesten.
// 1. PointerCancelLab: Erfolgskriterium 2.5.2. Löschen auf pointerdown (schlecht) oder auf click (gut).
//    Gemessen: echte Pointer-Events, wo losgelassen wurde (elementFromPoint), ob gelöscht wurde.
// 2. TargetSizeLab: 2.5.8 und 2.5.5. Größe und Abstand per Regler, gemessen mit getBoundingClientRect,
//    dazu die gedachten 24-px-Kreise der Abstands-Ausnahme.
// 3. GestureAltLab: 2.5.1. Pinch-Zoom auf einer Karte und Wischen zum Löschen, jeweils mit und ohne
//    einfache Alternative für einen Zeiger.

/** Lesbarer Name für event.pointerType */
function pointerName(type: string | undefined): string {
  if (type === 'mouse') return 'Maus';
  if (type === 'touch') return 'Finger';
  if (type === 'pen') return 'Stift';
  return 'Tastatur';
}

const de = (n: number, digits = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });

/* ------------------------------------------------------------------------------------------ */
/* 1. Zeigerabbruch: pointerdown oder click?                                                   */
/* ------------------------------------------------------------------------------------------ */

type Trigger = 'down' | 'click';

const TRIGGERS = [
  { value: 'down', label: 'pointerdown' },
  { value: 'click', label: 'click' },
] as const satisfies readonly { value: Trigger; label: string }[];

interface LogLine {
  id: number;
  text: string;
}

export function PointerCancelLab() {
  const [trigger, setTrigger] = useState<Trigger>('down');
  const [deleted, setDeleted] = useState(false);
  const [via, setVia] = useState<string | null>(null);
  const [release, setRelease] = useState<'inside' | 'outside' | 'cancel' | null>(null);
  const [keyboardNoop, setKeyboardNoop] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const counter = useRef(0);
  const btnRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  const pressed = useRef<number | null>(null);
  // Fläche des Buttons beim Drücken: Er kann beim Loslassen schon verschwunden sein
  const pressRect = useRef<DOMRect | null>(null);
  // Wohin der Fokus nach dem nächsten Rendern soll
  const focusNext = useRef<'restore' | 'delete' | null>(null);

  const push = useCallback((text: string) => {
    setLog((l) => [...l.slice(-4), { id: ++counter.current, text }]);
  }, []);

  const reset = () => {
    setDeleted(false);
    setVia(null);
    setRelease(null);
    setKeyboardNoop(false);
    setLog([]);
    pressed.current = null;
  };

  const doDelete = (how: string) => {
    focusNext.current = 'restore';
    setDeleted(true);
    setVia(how);
  };

  // Loslassen und Abbruch auf der ganzen Seite beobachten: Der Zeiger kann den Button verlassen haben.
  useEffect(() => {
    const onUp = (e: PointerEvent) => {
      if (pressed.current !== e.pointerId) return;
      pressed.current = null;
      const r = pressRect.current;
      const inside = !!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      setRelease(inside ? 'inside' : 'outside');
      push(`pointerup ${inside ? 'über dem Button' : 'daneben'}`);
    };
    const onCancel = (e: PointerEvent) => {
      if (pressed.current !== e.pointerId) return;
      pressed.current = null;
      setRelease('cancel');
      push('pointercancel (Browser scrollt)');
    };
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [push]);

  // Fokus nicht verlieren, wenn der Button verschwindet oder wiederkommt
  useEffect(() => {
    if (!focusNext.current) return;
    const target = focusNext.current === 'restore' ? restoreRef.current : btnRef.current;
    focusNext.current = null;
    // Nach dem mousedown des Browsers fokussieren, sonst nimmt er den Fokus wieder weg
    const t = window.setTimeout(() => target?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [deleted]);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    pressed.current = e.pointerId;
    pressRect.current = e.currentTarget.getBoundingClientRect();
    setRelease(null);
    setKeyboardNoop(false);
    push(`pointerdown (${pointerName(e.pointerType)})`);
    if (trigger === 'down') doDelete(`pointerdown, ${pointerName(e.pointerType)}`);
  };

  const onPointerLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (pressed.current === e.pointerId) push('pointerleave: Zeiger verlässt den Button');
  };

  const onClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    const native = e.nativeEvent as PointerEvent;
    const who = e.detail === 0 ? 'Tastatur' : pointerName(native.pointerType);
    if (trigger === 'click') {
      push(`click (${who})`);
      doDelete(`click, ${who}`);
    } else {
      push(`click (${who}): kein Handler`);
      if (who === 'Tastatur') setKeyboardNoop(true);
    }
  };

  const restore = () => {
    focusNext.current = 'delete';
    setDeleted(false);
    setVia(null);
    setRelease(null);
  };

  let verdict: string;
  if (trigger === 'down') {
    if (deleted && release === 'outside') verdict = 'Schon beim Drücken gelöscht. Wegschieben hat nichts mehr gerettet. Das verletzt 2.5.2.';
    else if (deleted && release === 'cancel') verdict = 'Gelöscht, obwohl der Browser die Berührung als Scrollen abgebrochen hat.';
    else if (deleted) verdict = 'Gelöscht, sobald du gedrückt hast. Ein Abbrechen gibt es nicht.';
    else if (keyboardNoop) verdict = 'Mit der Tastatur passiert gar nichts: Der Handler hört nur auf pointerdown.';
    else verdict = 'Drück auf Löschen, halt fest, schieb weg und lass erst dann los.';
  } else if (deleted) {
    verdict = 'Gelöscht beim click, also erst nach dem Loslassen über dem Button.';
  } else if (release === 'outside') {
    verdict = 'Abgebrochen: Du hast daneben losgelassen, deshalb gibt es kein click.';
  } else if (release === 'cancel') {
    verdict = 'Abgebrochen: Der Browser hat die Berührung als Scrollen übernommen.';
  } else {
    verdict = 'Drück auf Löschen, halt fest, schieb weg und lass erst dann los.';
  }

  return (
    <div className="tgs-mini">
      <Playground
        title="Drücken, wegschieben, loslassen"
        task={<p>Drück auf „Löschen“, schieb den Zeiger vom Button und lass dann los.</p>}
        onReset={() => {
          setTrigger('down');
          reset();
        }}
        controls={
          <Segmented
            label="Löschen reagiert auf"
            value={trigger}
            options={TRIGGERS}
            onChange={(v) => {
              setTrigger(v);
              reset();
            }}
          />
        }
        preview={
          <div className="tgs-pc-stage" data-a11y-demo={trigger === 'down' ? 'bad' : undefined}>
            <div className="tgs-pc-row">
              {deleted ? (
                <>
                  <span className="tgs-pc-name">„Urlaubsfotos“ gelöscht</span>
                  <button ref={restoreRef} type="button" className="tgs-btn" onClick={restore}>
                    Wiederherstellen
                  </button>
                </>
              ) : (
                <>
                  <span className="tgs-pc-name">Entwurf „Urlaubsfotos“</span>
                  <button
                    ref={btnRef}
                    type="button"
                    className="tgs-btn tgs-btn-danger"
                    onPointerDown={onPointerDown}
                    onPointerLeave={onPointerLeave}
                    onClick={onClick}
                  >
                    Löschen
                  </button>
                </>
              )}
            </div>
            <ol className="tgs-log" aria-label="Ereignisse, neueste unten">
              {log.length === 0 ? <li className="tgs-log-empty">Noch keine Ereignisse</li> : log.map((l) => <li key={l.id}>{l.text}</li>)}
            </ol>
          </div>
        }
        computed={[
          { label: 'Gelöscht', value: deleted ? 'ja' : 'nein' },
          { label: 'Ausgelöst bei', value: via ?? '–' },
          {
            label: 'Losgelassen',
            value: release === 'inside' ? 'über dem Button' : release === 'outside' ? 'daneben' : release === 'cancel' ? 'abgebrochen' : '–',
          },
        ]}
        result={<p>{verdict}</p>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Zielgröße: 24 px (AA), 44 px (AAA), Abstands-Ausnahme                                     */
/* ------------------------------------------------------------------------------------------ */

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface SizeMeasure {
  w: number;
  h: number;
  dist: number;
  circles: { cx: number; cy: number; ok: boolean }[];
  aa: 'size' | 'spacing' | 'fail';
  aaa: boolean;
}

const EPS = 0.01;

/** Abstand vom Punkt zum Rechteck (0, wenn der Punkt drinliegt) */
function distToRect(px: number, py: number, r: Rect): number {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w));
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h));
  return Math.hypot(dx, dy);
}

/** Prüft 2.5.8 (vereinfacht: nur diese drei Ziele) und 2.5.5 */
function checkTargets(rects: Rect[]): SizeMeasure {
  const small = rects.map((r) => r.w < 24 - EPS || r.h < 24 - EPS);
  const centers = rects.map((r) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2 }));
  const circles = centers.map((c, i) => {
    if (!small[i]) return { ...c, ok: true };
    let ok = true;
    rects.forEach((r, j) => {
      if (j === i) return;
      // Kreis darf kein anderes Ziel schneiden …
      if (distToRect(c.cx, c.cy, r) < 12 - EPS) ok = false;
      // … und keinen anderen Kreis eines zu kleinen Ziels
      if (small[j] && Math.hypot(c.cx - centers[j].cx, c.cy - centers[j].cy) < 24 - EPS) ok = false;
    });
    return { ...c, ok };
  });
  const aa = small.every((s) => !s) ? 'size' : circles.every((c) => c.ok) ? 'spacing' : 'fail';
  const aaa = rects.every((r) => r.w >= 44 - EPS && r.h >= 44 - EPS);
  const dist = rects.length > 1 ? Math.hypot(centers[1].cx - centers[0].cx, centers[1].cy - centers[0].cy) : 0;
  return { w: rects[0]?.w ?? 0, h: rects[0]?.h ?? 0, dist, circles, aa, aaa };
}

const ICONS = [
  { name: 'Teilen', d: 'M6 12v7h12v-7M12 4v11M8 8l4-4 4 4' },
  { name: 'Merken', d: 'M7 4h10v16l-5-4-5 4z' },
  { name: 'Löschen', d: 'M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13' },
];

export function TargetSizeLab() {
  const [size, setSize] = useState(20);
  const [gap, setGap] = useState(4);
  const [m, setM] = useState<SizeMeasure | null>(null);
  const [stageW, setStageW] = useState(0);
  const rowRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  // Layout-Maße (offset*) statt getBoundingClientRect: Die Vergrößerung per transform zählt nicht mit.
  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const rects = [...row.querySelectorAll<HTMLButtonElement>('button')].map((b) => ({
      x: b.offsetLeft,
      y: b.offsetTop,
      w: b.offsetWidth,
      h: b.offsetHeight,
    }));
    setM(checkTargets(rects));
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, size, gap]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => {
      setStageW(stage.clientWidth);
      measure();
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [measure]);

  // Ansicht bis zu doppelt vergrößert, damit die Kreise gut zu sehen sind
  const needed = 3 * Math.max(size, 24) + 2 * gap;
  const scale = stageW ? Math.max(1, Math.min(2, (stageW - 24) / needed)) : 1;
  const viewH = Math.max(size, 24) * scale + 40;

  const aaText = !m ? '…' : m.aa === 'size' ? 'erfüllt (Größe)' : m.aa === 'spacing' ? 'erfüllt (Abstand)' : 'nicht erfüllt';
  const aaaText = !m ? '…' : m.aaa ? 'erfüllt' : 'nicht erfüllt';

  let explain = '';
  if (m) {
    const dist = `Mitten ${de(m.dist)} px auseinander`;
    if (m.aa === 'size') explain = 'Alle Ziele haben mindestens 24 px. Der Abstand ist für 2.5.8 egal.';
    else if (m.aa === 'spacing') explain = `Kleiner als 24 px, aber die Kreise treffen nichts (${dist}). Die Abstands-Ausnahme greift.`;
    else explain = `Kleiner als 24 px, und die Kreise überschneiden sich (${dist}).`;
    explain += m.aaa ? ' Auch 2.5.5 ist erfüllt.' : ' 2.5.5 braucht 44 px, ohne Abstands-Ausnahme.';
  }

  return (
    <div className="tgs-mini">
      <Playground
        title="Zielgröße und Abstand"
        task={<p>Ändere Größe und Abstand der drei Buttons.</p>}
        onReset={() => {
          setSize(20);
          setGap(4);
        }}
        controls={
          <>
            <Slider label="Größe" value={size} min={12} max={56} unit=" px" onChange={setSize} />
            <Slider label="Abstand" value={gap} min={0} max={24} unit=" px" onChange={setGap} />
          </>
        }
        preview={
          <div ref={stageRef} className="tgs-ts-stage" style={{ height: viewH }} data-a11y-demo={m && m.aa === 'fail' ? 'bad' : undefined}>
            <span className="tgs-ts-scale">{scale > 1.05 ? `Ansicht ${de(scale)}-fach` : 'Originalgröße'}</span>
            <div ref={rowRef} className="tgs-ts-row" style={{ gap: `${gap}px`, transform: `scale(${scale})` }}>
              {ICONS.map((ic) => (
                <button key={ic.name} type="button" className="tgs-ts-btn" style={{ width: size, height: size }} aria-label={ic.name}>
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d={ic.d} />
                  </svg>
                </button>
              ))}
              {m?.circles.map((c, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`tgs-ts-circle${c.ok ? '' : ' tgs-ts-circle-bad'}`}
                  style={{ left: c.cx - 12, top: c.cy - 12 }}
                />
              ))}
            </div>
          </div>
        }
        computed={[
          { label: 'Größe', value: m ? `${de(m.w)} × ${de(m.h)} px` : '…' },
          { label: '2.5.8 (AA)', value: aaText },
          { label: '2.5.5 (AAA)', value: aaaText },
        ]}
        result={<p>{explain}</p>}
        note="Vereinfacht: Geprüft werden nur diese drei Buttons. Gestrichelt: die 24-px-Kreise."
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Gesten mit Alternative: Pinch-Zoom und Wischen zum Löschen                               */
/* ------------------------------------------------------------------------------------------ */

type Example = 'map' | 'list';
type Alt = 'gesture' | 'alt';

const EXAMPLES = [
  { value: 'map', label: 'Karte' },
  { value: 'list', label: 'Liste' },
] as const satisfies readonly { value: Example; label: string }[];

const ALTS = [
  { value: 'gesture', label: 'Nur Geste' },
  { value: 'alt', label: 'Mit Buttons' },
] as const satisfies readonly { value: Alt; label: string }[];

const ZMIN = 1;
const ZMAX = 3;
const clampZ = (z: number) => Math.min(ZMAX, Math.max(ZMIN, z));

const ITEMS = ['Rechnung März', 'Newsletter', 'Termin Zahnarzt'];
const SWIPE_LIMIT = 80;

export function GestureAltLab() {
  const [example, setExample] = useState<Example>('map');
  const [alt, setAlt] = useState<Alt>('gesture');

  // Karte
  const [zoom, setZoom] = useState(1);
  const [fingers, setFingers] = useState(0);
  const [lastMap, setLastMap] = useState<string | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  // Liste
  const [items, setItems] = useState(ITEMS);
  const [drag, setDrag] = useState<{ item: string; dx: number } | null>(null);
  const [lastList, setLastList] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const swipe = useRef<{ item: string; id: number; x: number; type: string } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const emptyRef = useRef<HTMLButtonElement>(null);
  // Index des Buttons, der nach dem Löschen den Fokus bekommt (-1: nach dem Zurückholen)
  const focusAfterDelete = useRef<number | null>(null);

  const resetAll = () => {
    setZoom(1);
    setFingers(0);
    setLastMap(null);
    pointers.current.clear();
    pinch.current = null;
    setItems(ITEMS);
    setDrag(null);
    setLastList(null);
    setStatus('');
    swipe.current = null;
  };

  /* --- Karte: zwei Finger auseinander oder zusammen --- */
  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const mapDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setFingers(pointers.current.size);
    if (pointers.current.size === 2) pinch.current = { dist: spread(), zoom };
  };
  const mapMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current && pinch.current.dist > 0) {
      setZoom(clampZ((pinch.current.zoom * spread()) / pinch.current.dist));
      setLastMap('Zwei Finger');
    }
  };
  const mapUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    setFingers(pointers.current.size);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const zoomBy = (factor: number, label: string) => {
    setZoom((z) => clampZ(Math.round(z * factor * 100) / 100));
    setLastMap(label);
  };

  /* --- Liste: nach links wischen löscht --- */
  const removeItem = useCallback(
    (item: string, how: string, fromButton: boolean) => {
      const index = items.indexOf(item);
      if (index < 0) return;
      focusAfterDelete.current = fromButton ? index : null;
      setItems((list) => list.filter((i) => i !== item));
      setLastList(how);
      setStatus(`„${item}“ gelöscht.`);
    },
    [items],
  );

  useEffect(() => {
    const index = focusAfterDelete.current;
    if (index === null) return;
    focusAfterDelete.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('.tgs-sw-del');
    if (buttons && buttons.length > 0) buttons[Math.max(0, Math.min(index, buttons.length - 1))].focus();
    else if (index === -1) listRef.current?.focus();
    else emptyRef.current?.focus();
  }, [items]);

  const rowDown = (item: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || swipe.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    swipe.current = { item, id: e.pointerId, x: e.clientX, type: e.pointerType };
    setDrag({ item, dx: 0 });
  };
  const rowMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId) return;
    setDrag({ item: s.item, dx: Math.max(-140, Math.min(0, e.clientX - s.x)) });
  };
  const rowUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    if (!s || s.id !== e.pointerId) return;
    swipe.current = null;
    const dx = e.clientX - s.x;
    setDrag(null);
    if (e.type === 'pointerup' && dx <= -SWIPE_LIMIT) removeItem(s.item, `Wischen (${pointerName(s.type)})`, false);
  };

  const showAlt = alt === 'alt';
  const bad = !showAlt;

  const computed =
    example === 'map'
      ? [
          { label: 'Zoom', value: `${de(zoom, 2)}×` },
          { label: 'Zeiger', value: String(fingers) },
          { label: 'Letzte Eingabe', value: lastMap ?? '–' },
        ]
      : [
          { label: 'Einträge', value: String(items.length) },
          { label: 'Wischweg', value: drag ? `${de(drag.dx, 0)} px (ab −${SWIPE_LIMIT})` : '–' },
          { label: 'Letzte Eingabe', value: lastList ?? '–' },
        ];

  let result: string;
  if (example === 'map') {
    result = showAlt
      ? 'Zwei Finger gehen weiter. Wer nur tippen oder klicken kann, nimmt + und −.'
      : 'Zoomen nur mit zwei Fingern. Mit Maus, Stift oder einem Finger geht es nicht: Verstoß gegen 2.5.1.';
  } else {
    result = showAlt
      ? 'Wischen bleibt Abkürzung. Der Button löscht per Tipp, Klick oder Tastatur.'
      : 'Löschen nur per Wischen nach links, ohne Alternative: Verstoß gegen 2.5.1.';
  }

  return (
    <div className="tgs-mini">
      <Playground
        title="Geste oder Button?"
        task={<p>{example === 'map' ? 'Zoom mit zwei Fingern, dann ohne.' : 'Wisch einen Eintrag nach links, dann ohne.'}</p>}
        onReset={() => {
          setExample('map');
          setAlt('gesture');
          resetAll();
        }}
        controls={
          <>
            <Segmented label="Beispiel" value={example} options={EXAMPLES} onChange={setExample} />
            <Segmented label="Bedienung" value={alt} options={ALTS} onChange={setAlt} />
          </>
        }
        preview={
          <div className="tgs-ga-stage" data-a11y-demo={bad ? 'bad' : undefined}>
            {example === 'map' ? (
              <div className="tgs-map-wrap">
                <div
                  className="tgs-map"
                  onPointerDown={mapDown}
                  onPointerMove={mapMove}
                  onPointerUp={mapUp}
                  onPointerCancel={mapUp}
                >
                  <svg
                    viewBox="0 0 320 180"
                    role="img"
                    aria-label={`Stadtplan, Zoom ${de(zoom, 2)}-fach`}
                    style={{ transform: `scale(${zoom})` }}
                    preserveAspectRatio="xMidYMid slice"
                  >
                    <rect width="320" height="180" fill="#eef3e6" />
                    <path d="M0 132 C 80 112, 150 160, 320 118 L320 150 C 150 190, 80 140, 0 160 Z" fill="#bcd8f0" />
                    <path d="M0 60 H320 M0 100 H320 M70 0 V180 M170 0 V180 M250 0 V180" stroke="#ffffff" strokeWidth="9" />
                    <path d="M0 60 H320 M0 100 H320 M70 0 V180 M170 0 V180 M250 0 V180" stroke="#d6cdb8" strokeWidth="1" />
                    <rect x="90" y="70" width="60" height="22" rx="3" fill="#cfe5c0" />
                    <rect x="188" y="12" width="44" height="38" rx="3" fill="#e5d9ef" />
                    <circle cx="170" cy="80" r="7" fill="#c21366" stroke="#ffffff" strokeWidth="2.5" />
                  </svg>
                </div>
                {showAlt && (
                  <div className="tgs-map-btns">
                    <button type="button" className="tgs-map-btn" aria-label="Karte vergrößern" onClick={() => zoomBy(1.25, 'Button +')}>
                      +
                    </button>
                    <button type="button" className="tgs-map-btn" aria-label="Karte verkleinern" onClick={() => zoomBy(0.8, 'Button −')}>
                      −
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="tgs-sw">
                {items.length > 0 ? (
                  <ul ref={listRef} className="tgs-sw-list" aria-label="Posteingang" tabIndex={-1}>
                    {items.map((item) => {
                      const dx = drag?.item === item ? drag.dx : 0;
                      return (
                        <li key={item} className="tgs-sw-item">
                          <span className="tgs-sw-under" aria-hidden="true">
                            Löschen
                          </span>
                          <div
                            className={`tgs-sw-row${drag?.item === item ? ' tgs-sw-dragging' : ''}`}
                            style={{ transform: `translateX(${dx}px)` }}
                            onPointerDown={rowDown(item)}
                            onPointerMove={rowMove}
                            onPointerUp={rowUp}
                            onPointerCancel={rowUp}
                          >
                            <span className="tgs-sw-text">{item}</span>
                            {showAlt && (
                              <button
                                type="button"
                                className="tgs-btn tgs-btn-danger tgs-sw-del"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={(e) => removeItem(item, `Button (${e.detail === 0 ? 'Tastatur' : pointerName((e.nativeEvent as PointerEvent).pointerType)})`, true)}
                              >
                                Löschen<span className="sr-only"> {item}</span>
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="tgs-sw-empty">
                    <span>Keine Einträge mehr.</span>
                    <button ref={emptyRef} type="button" className="tgs-btn" onClick={() => {
                        focusAfterDelete.current = -1;
                        setItems(ITEMS);
                        setStatus('');
                      }}>
                      Einträge zurückholen
                    </button>
                  </div>
                )}
                <p role="status" className="tgs-sw-status">
                  {status}
                </p>
              </div>
            )}
          </div>
        }
        computed={computed}
        result={<p>{result}</p>}
      />
    </div>
  );
}
