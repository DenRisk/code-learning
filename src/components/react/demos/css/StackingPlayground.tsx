'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/stacking.css';

/* ------------------------------------------------------------------ */
/* Zustand                                                             */
/* ------------------------------------------------------------------ */

type Pos = 'static' | 'relative' | 'sticky' | 'fixed';
type ZVal = 'auto' | '-1' | '0' | '1' | '2' | '3';
type Effect = 'none' | 'opacity' | 'transform' | 'filter' | 'isolation' | 'will-change' | 'contain';
type AppLayout = 'block' | 'flex' | 'grid';
type CardZ = 'auto' | '-1' | '0' | '1' | '2' | '10';
type ModalMode = 'off' | '1' | '5' | '100' | 'top';

interface ParentState {
  pos: Pos;
  z: ZVal;
  effect: Effect;
}
interface State {
  header: ParentState;
  main: ParentState;
  layout: AppLayout;
  /** Index in DROP_Z */
  drop: number;
  card: CardZ;
  modal: ModalMode;
}

const DROP_Z = ['auto', '-1', '0', '1', '2', '10', '9999'] as const;

const START: State = {
  header: { pos: 'sticky', z: 'auto', effect: 'none' },
  main: { pos: 'static', z: 'auto', effect: 'none' },
  layout: 'block',
  drop: 6,
  card: '1',
  modal: '100',
};

const PRESETS: { id: string; label: string; state: State }[] = [
  { id: 'bug', label: 'Der Klassiker: Sticky Header', state: START },
  { id: 'fix', label: 'Fix: header z-index: 2', state: { ...START, header: { pos: 'sticky', z: '2', effect: 'none' } } },
  {
    id: 'iso',
    label: 'isolation: isolate an main',
    state: { ...START, header: { pos: 'static', z: 'auto', effect: 'none' }, main: { pos: 'static', z: 'auto', effect: 'isolation' } },
  },
  {
    id: 'opa',
    label: 'Falle: opacity am header',
    state: { ...START, header: { pos: 'static', z: 'auto', effect: 'opacity' } },
  },
  {
    id: 'flex',
    label: 'Flex-Item mit z-index',
    state: { ...START, layout: 'flex', header: { pos: 'static', z: '2', effect: 'none' } },
  },
];

const POS_OPTIONS = [
  { value: 'static', label: 'static (Standard)' },
  { value: 'relative', label: 'relative' },
  { value: 'sticky', label: 'sticky (top: 0)' },
  { value: 'fixed', label: 'fixed' },
] as const;
const Z_OPTIONS = (['auto', '-1', '0', '1', '2', '3'] as const).map((v) => ({ value: v, label: v }));
const EFFECT_CSS: Record<Exclude<Effect, 'none'>, string> = {
  opacity: 'opacity: 0.95',
  transform: 'transform: translateX(0)',
  filter: 'filter: brightness(1)',
  isolation: 'isolation: isolate',
  'will-change': 'will-change: transform',
  contain: 'contain: paint',
};
const EFFECT_OPTIONS = [
  { value: 'none', label: 'keine' },
  ...(Object.keys(EFFECT_CSS) as Exclude<Effect, 'none'>[]).map((k) => ({ value: k, label: EFFECT_CSS[k] })),
] as { value: Effect; label: string }[];
const LAYOUT_OPTIONS = [
  { value: 'block', label: 'display: block (Standard)' },
  { value: 'flex', label: 'display: flex (Spalte)' },
  { value: 'grid', label: 'display: grid' },
] as const;
const CARD_OPTIONS = (['auto', '-1', '0', '1', '2', '10'] as const).map((v) => ({ value: v, label: v }));
const MODAL_OPTIONS = [
  { value: 'off', label: 'aus' },
  { value: '1', label: 'z-index: 1' },
  { value: '5', label: 'z-index: 5' },
  { value: '100', label: 'z-index: 100' },
  { value: 'top', label: 'Top Layer (popover)' },
] as const;

/* ------------------------------------------------------------------ */
/* HTML und CSS für die Vorschau                                       */
/* ------------------------------------------------------------------ */

// Grundgeometrie: Dropdown, Card und Modal überlappen sich paarweise.
const BASE_CSS = `.app {
  position: relative;
  min-height: 212px;
  font: 13px/1.3 system-ui, sans-serif;
}
.header {
  height: 48px;
  padding: 0 12px;
  line-height: 48px;
  font-weight: 700;
  color: #fff;
  background: #2f6fb0;
}
.dropdown {
  position: absolute;
  top: 36px;
  left: 12px;
  width: 55%;
  height: 120px;
  padding: 8px;
  line-height: 1.3;
  font-weight: 600;
  color: #5c3700;
  background: #fde7c8;
  border: 2px solid #b26a00;
  border-radius: 6px;
}
.main {
  height: 150px;
  margin-top: 8px;
  padding: 12px;
  background: #ece4f0;
}
.card {
  position: relative;
  width: 62%;
  height: 96px;
  margin-left: 30%;
  padding: 8px;
  font-weight: 600;
  color: #134a1a;
  background: #c8efdc;
  border: 2px solid #2e7d32;
  border-radius: 6px;
}
.label {
  display: block;
  margin-top: 6px;
  color: #5b4a63;
}
.modal {
  position: absolute;
  top: 120px;
  left: 45%;
  width: 50%;
  height: 80px;
  padding: 8px;
  font-weight: 600;
  color: #6d0b3a;
  background: #fbe3ee;
  border: 2px solid #c21366;
  border-radius: 6px;
  box-shadow: 0 6px 16px rgba(30, 18, 38, 0.25);
}
*, *::before, *::after { box-sizing: border-box; }`;

function parentCss(sel: string, p: ParentState, which: 'header' | 'main'): string[] {
  const lines: string[] = [];
  if (p.pos === 'sticky') lines.push('position: sticky;', 'top: 0;');
  else if (p.pos === 'fixed') {
    // Gleiche Stelle wie im Fluss: body hat 16px Padding
    lines.push('position: fixed;', which === 'header' ? 'top: 16px;' : 'top: 72px;', 'left: 16px;', 'right: 16px;');
    if (which === 'main') lines.push('margin-top: 0;');
  } else if (p.pos === 'relative') lines.push('position: relative;');
  if (p.z !== 'auto') lines.push(`z-index: ${p.z};`);
  if (p.effect !== 'none') lines.push(`${EFFECT_CSS[p.effect]};`);
  return lines.length ? [`${sel} {`, ...lines.map((l) => `  ${l}`), '}'] : [];
}

function buildCss(s: State): string {
  const out: string[] = [];
  if (s.layout === 'flex') out.push('.app {', '  display: flex;', '  flex-direction: column;', '}');
  if (s.layout === 'grid') out.push('.app {', '  display: grid;', '  align-content: start;', '}');
  out.push(...parentCss('.header', s.header, 'header'));
  if (s.header.pos === 'fixed' && s.main.pos !== 'fixed') {
    out.push('.main {', '  margin-top: 56px; /* Platz für den fixierten Header */', '}');
  }
  out.push(...parentCss('.main', s.main, 'main'));
  out.push('.dropdown {', `  z-index: ${DROP_Z[s.drop]};`, '}');
  out.push('.card {', `  z-index: ${s.card};`, '}');
  if (s.modal === 'top') {
    out.push(
      '.modal:popover-open {',
      '  /* im Top Layer: an der Ansicht ausgerichtet */',
      '  position: fixed;',
      '  inset: auto;',
      '  top: 136px;',
      '  left: calc(16px + 0.45 * (100vw - 32px));',
      '  width: calc(0.5 * (100vw - 32px));',
      '  margin: 0;',
      '}',
    );
  } else if (s.modal !== 'off') {
    out.push('.modal {', `  z-index: ${s.modal};`, '}');
  }
  return out.join('\n');
}

function buildHtml(s: State): string {
  const modal =
    s.modal === 'off'
      ? ''
      : s.modal === 'top'
        ? `\n  <div class="modal" data-el="modal" popover="manual">Modal<br>Top Layer</div>`
        : `\n  <div class="modal" data-el="modal">Modal<br>z-index: ${s.modal}</div>`;
  return `<div class="app">
  <header class="header" data-el="header">header
    <div class="dropdown" data-el="dropdown">Dropdown<br>z-index: ${DROP_Z[s.drop]}</div>
  </header>
  <main class="main" data-el="main">
    <div class="card" data-el="card">Card<br>z-index: ${s.card}</div>
    <span class="label">main</span>
  </main>${modal}
</div>`;
}

/* ------------------------------------------------------------------ */
/* Eigenes Modell: Stacking Contexts und Malreihenfolge                */
/* ------------------------------------------------------------------ */

type Track = 'header' | 'dropdown' | 'main' | 'card' | 'modal';
const TRACKED: Track[] = ['header', 'dropdown', 'main', 'card', 'modal'];
const NAMES: Record<string, string> = {
  root: '<html>',
  header: '<header>',
  main: '<main>',
  dropdown: 'Dropdown',
  card: 'Card',
  modal: 'Modal',
};
const nameOf = (k: string) => NAMES[k] ?? k;

/** Wo ein Element im Stacking Context seines Besitzers gemalt wird (CSS 2.2 Anhang E, vereinfacht) */
type Cat = 'root' | 'neg' | 'block' | 'inl' | 'zero' | 'pos' | 'top';

interface ElInfo {
  key: string;
  createsSC: boolean;
  reasons: string[];
  /** Wirksamer z-index (auto, wenn z-index gar nicht gilt) */
  z: number | 'auto';
  zApplies: boolean;
  cat: Cat;
  /** Schlüssel des Stacking Contexts, in dem das Element gemalt wird ('top' = Top Layer) */
  owner: string | null;
  /** Position in der berechneten Malreihenfolge (0 = ganz unten) */
  paint: number;
  clippedBy: string | null;
}

// Eigenschaften, die mit will-change einen Stacking Context erzeugen (laut MDN: jede Eigenschaft,
// die mit einem Wert ungleich dem Anfangswert einen Stacking Context erzeugen würde)
const WILL_CHANGE_SC = new Set([
  'opacity',
  'transform',
  'translate',
  'rotate',
  'scale',
  'filter',
  'backdrop-filter',
  'perspective',
  'clip-path',
  'mask',
  'mask-image',
  'mask-border',
  'isolation',
  'mix-blend-mode',
]);

/**
 * Prüft anhand der berechneten Styles, ob ein Element einen Stacking Context bildet.
 * Grundlage: die Liste auf MDN „Stacking context“ (Stand Dezember 2026).
 */
function inspect(el: Element, win: Window) {
  const cs = win.getComputedStyle(el);
  const parent = el.parentElement;
  const pDisplay = parent ? win.getComputedStyle(parent).display : '';
  const positioned = cs.position !== 'static';
  const outOfFlow = cs.position === 'absolute' || cs.position === 'fixed';
  const container = /\bflex\b/.test(pDisplay) ? 'Flex' : /\bgrid\b/.test(pDisplay) ? 'Grid' : null;
  const isItem = !!container && !outOfFlow;
  // z-index gilt nur für positionierte Elemente sowie Flex- und Grid-Items
  const zApplies = positioned || isItem;
  const z: number | 'auto' = zApplies && cs.zIndex !== 'auto' ? parseInt(cs.zIndex, 10) : 'auto';
  const reasons: string[] = [];
  if (el === el.ownerDocument.documentElement) reasons.push('Wurzelelement');
  if ((cs.position === 'relative' || cs.position === 'absolute') && z !== 'auto') reasons.push(`position: ${cs.position} + z-index: ${z}`);
  if (cs.position === 'fixed' || cs.position === 'sticky') reasons.push(`position: ${cs.position}`);
  if (!positioned && isItem && z !== 'auto') reasons.push(`${container}-Item mit z-index: ${z}`);
  if (parseFloat(cs.opacity) < 1) reasons.push(`opacity: ${cs.opacity}`);
  const none: [string, string][] = [
    ['transform', cs.transform],
    ['translate', cs.translate],
    ['rotate', cs.rotate],
    ['scale', cs.scale],
    ['filter', cs.filter],
    ['backdrop-filter', cs.backdropFilter],
    ['perspective', cs.perspective],
    ['clip-path', cs.clipPath],
    ['mask-image', cs.maskImage],
  ];
  for (const [prop, val] of none) if (val && val !== 'none') reasons.push(`${prop}: ${val.length > 24 ? 'nicht none' : val}`);
  if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') reasons.push(`mix-blend-mode: ${cs.mixBlendMode}`);
  if (cs.isolation === 'isolate') reasons.push('isolation: isolate');
  const wc = cs.willChange.split(',').map((t) => t.trim());
  const wcHit = wc.filter((t) => WILL_CHANGE_SC.has(t));
  if (wcHit.length) reasons.push(`will-change: ${wcHit.join(', ')}`);
  if (/\b(layout|paint|strict|content)\b/.test(cs.contain)) reasons.push(`contain: ${cs.contain}`);
  if (/\b(size|inline-size)\b/.test(cs.containerType)) reasons.push(`container-type: ${cs.containerType}`);
  let topLayer = false;
  for (const sel of [':popover-open', ':modal', ':fullscreen']) {
    try {
      if (el.matches(sel)) topLayer = true;
    } catch {
      // Selektor unbekannt: ignorieren
    }
  }
  if (topLayer) reasons.push('liegt im Top Layer');
  const clips = /\b(paint|strict|content)\b/.test(cs.contain);
  return { cs, positioned, isItem, zApplies, z, reasons, createsSC: reasons.length > 0, topLayer, clips };
}

interface Painter {
  el: Element;
  sc: boolean;
  z: number;
  blocks: Element[];
  inl: Painter[];
  neg: Painter[];
  zero: Painter[];
  pos: Painter[];
}
const painter = (el: Element, sc: boolean, z = 0): Painter => ({ el, sc, z, blocks: [], inl: [], neg: [], zero: [], pos: [] });

interface PointCheck {
  pair: [Track, Track];
  x: number;
  y: number;
  /** Gemessen mit elementsFromPoint: verfolgte Elemente von oben nach unten */
  measured: Track[];
  /** Laut Modell: verfolgte Elemente an diesem Punkt von oben nach unten */
  model: Track[];
  measuredTop: Track | null;
  modelTop: Track | null;
  agree: boolean;
}

interface Analysis {
  css: string;
  info: Record<string, ElInfo>;
  checks: PointCheck[];
  agree: boolean;
}

const keyOf = (el: Element): string =>
  el === el.ownerDocument.documentElement ? 'root' : ((el as HTMLElement).dataset?.el ?? el.tagName.toLowerCase());

function analyze(doc: Document): Analysis {
  const win = doc.defaultView!;
  const info: Record<string, ElInfo> = {};
  const elByKey: Record<string, Element> = {};
  const root = doc.documentElement;
  const rootP = painter(root, true);
  const top: Painter[] = [];
  info.root = { key: 'root', createsSC: true, reasons: ['Wurzelelement'], z: 'auto', zApplies: false, cat: 'root', owner: null, paint: 0, clippedBy: null };
  elByKey.root = root;

  // Baum ablaufen: jedes Element landet in einer Liste seines Stacking Contexts (sc)
  // oder seines nächsten "Malers" (painter: Stacking Context oder pseudo-Stacking-Context).
  const visit = (el: Element, sc: Painter, pt: Painter, clip: string | null) => {
    for (const child of Array.from(el.children)) {
      const r = inspect(child, win);
      if (r.cs.display === 'none') continue;
      const key = keyOf(child);
      let cat: Cat;
      let next: { sc: Painter; pt: Painter };
      if (r.topLayer) {
        // Top Layer: eigener Stacking Context, gemalt nach dem gesamten Dokument
        const p = painter(child, true);
        top.push(p);
        cat = 'top';
        next = { sc: p, pt: p };
      } else if (r.createsSC) {
        const z = r.z === 'auto' ? 0 : r.z;
        const p = painter(child, true, z);
        cat = z < 0 ? 'neg' : z === 0 ? 'zero' : 'pos';
        sc[cat === 'neg' ? 'neg' : cat === 'zero' ? 'zero' : 'pos'].push(p);
        next = { sc: p, pt: p };
      } else if (r.positioned) {
        // positioniert, z-index auto: wie ein Stacking Context gemalt, aber positionierte
        // Nachfahren und echte Stacking Contexts gehören zum äußeren Kontext
        const p = painter(child, false);
        sc.zero.push(p);
        cat = 'zero';
        next = { sc, pt: p };
      } else if (r.isItem || r.cs.display.startsWith('inline')) {
        // Flex-/Grid-Items ohne z-index werden wie inline-block gemalt
        const p = painter(child, false);
        pt.inl.push(p);
        cat = 'inl';
        next = { sc, pt: p };
      } else {
        pt.blocks.push(child);
        cat = 'block';
        next = { sc, pt };
      }
      info[key] = {
        key,
        createsSC: r.createsSC,
        reasons: r.reasons,
        z: r.z,
        zApplies: r.zApplies,
        cat,
        owner: r.topLayer ? 'top' : keyOf(sc.el),
        paint: -1,
        clippedBy: r.topLayer ? null : clip,
      };
      elByKey[key] = child;
      visit(child, next.sc, next.pt, r.topLayer ? null : r.clips ? key : clip);
    }
  };
  visit(root, rootP, rootP, null);

  // Malreihenfolge (von unten nach oben)
  const order: Element[] = [];
  const byZ = (a: Painter, b: Painter) => a.z - b.z; // Array.sort ist stabil: bei Gleichstand Baumreihenfolge
  const paint = (p: Painter) => {
    order.push(p.el);
    if (p.sc) [...p.neg].sort(byZ).forEach(paint);
    order.push(...p.blocks);
    p.inl.forEach(paint);
    if (p.sc) {
      p.zero.forEach(paint);
      [...p.pos].sort(byZ).forEach(paint);
    }
  };
  paint(rootP);
  top.forEach(paint);
  order.forEach((el, i) => {
    const k = keyOf(el);
    if (info[k]) info[k].paint = i;
  });

  // Prüfpunkte: Mitte der Überlappung je zweier Elemente
  const present = TRACKED.filter((t) => elByKey[t]);
  const rect = (t: string) => elByKey[t].getBoundingClientRect();
  const inside = (r: DOMRect, x: number, y: number) => x > r.left && x < r.right && y > r.top && y < r.bottom;
  const modelVisibleAt = (t: Track, x: number, y: number) => {
    if (!inside(rect(t), x, y)) return false;
    const c = info[t].clippedBy;
    return !c || inside(rect(c), x, y);
  };
  const pairs: [Track, Track][] = [
    ['dropdown', 'card'],
    ['dropdown', 'modal'],
    ['card', 'modal'],
  ];
  const checks: PointCheck[] = [];
  for (const pair of pairs) {
    if (!pair.every((t) => present.includes(t))) continue;
    const a = rect(pair[0]);
    const b = rect(pair[1]);
    const l = Math.max(a.left, b.left);
    const r = Math.min(a.right, b.right);
    const t = Math.max(a.top, b.top);
    const bt = Math.min(a.bottom, b.bottom);
    if (r - l < 2 || bt - t < 2) continue;
    const x = Math.round((l + r) / 2);
    const y = Math.round((t + bt) / 2);
    const measured: Track[] = [];
    for (const hit of doc.elementsFromPoint(x, y)) {
      const k = hit.closest('[data-el]')?.getAttribute('data-el') as Track | undefined;
      if (k && !measured.includes(k)) measured.push(k);
    }
    const model = present.filter((tr) => modelVisibleAt(tr, x, y)).sort((p, q) => info[q].paint - info[p].paint);
    const firstOf = (list: Track[]) => list.find((tr) => pair.includes(tr)) ?? null;
    const measuredTop = firstOf(measured);
    const modelTop = firstOf(model);
    const agree = measured.join() === model.join();
    checks.push({ pair, x, y, measured, model, measuredTop, modelTop, agree });
  }
  const css = doc.getElementById('pg-css')?.textContent ?? '';
  return { css, info, checks, agree: checks.every((c) => c.agree) };
}

/* ------------------------------------------------------------------ */
/* Erklärung in Worten                                                 */
/* ------------------------------------------------------------------ */

const CAT_RANK: Record<Cat, number> = { root: -1, neg: 0, block: 1, inl: 2, zero: 3, pos: 4, top: 5 };

function levelText(i: ElInfo): string {
  switch (i.cat) {
    case 'neg':
      return `z-index: ${i.z} (negativ: unter den normalen Blöcken)`;
    case 'block':
      return 'kein z-index, nicht positioniert (Schicht der normalen Blöcke)';
    case 'inl':
      return 'Flex-/Grid-Item ohne z-index (wie inline-block)';
    case 'zero':
      return i.z === 'auto' ? 'z-index: auto → Level 0' : 'z-index: 0 → Level 0';
    case 'pos':
      return `z-index: ${i.z}`;
    case 'top':
      return 'Top Layer';
    default:
      return '';
  }
}

function chain(info: Record<string, ElInfo>, k: string): string[] {
  const out: string[] = [];
  let o = info[k]?.owner ?? null;
  while (o && o !== 'top') {
    out.push(o);
    o = info[o]?.owner ?? null;
  }
  if (o === 'top') out.push('top');
  return out;
}

function explainPair(an: Analysis, a: Track, b: Track, check: PointCheck | undefined): ReactNode {
  const { info } = an;
  if (!info[a] || !info[b]) return null;
  const top = check?.modelTop ?? null;
  const ca = chain(info, a);
  const cb = chain(info, b);
  const common = ca.find((x) => cb.includes(x));
  const C = (s: string) => <code>{s}</code>;
  const sentences: ReactNode[] = [];

  if (info[a].cat === 'top' || info[b].cat === 'top' || common === undefined || common === 'top') {
    const t = info[a].cat === 'top' ? a : b;
    sentences.push(
      <>
        {nameOf(t)} liegt im <strong>Top Layer</strong>. Der Browser malt den Top Layer erst nach dem ganzen Dokument. Kein z-index im
        Dokument kommt darüber.
      </>,
    );
  } else {
    const rep = (k: string) => {
      let x = k;
      while (info[x].owner !== common) x = info[x].owner!;
      return x;
    };
    const ra = rep(a);
    const rb = rep(b);
    for (const [el, r] of [
      [a, ra],
      [b, rb],
    ] as const) {
      if (el === r) continue;
      // Zwischen el und r liegende Stacking Contexts nennen (der äußerste ist r)
      sentences.push(
        <>
          Der z-index von {nameOf(el)} ({C(String(info[el].z))}) zählt nur innerhalb von {C(nameOf(info[el].owner!))}. Denn{' '}
          {C(nameOf(info[el].owner!))} bildet einen eigenen Stacking Context ({info[info[el].owner!].reasons.join(', ')}).
        </>,
      );
    }
    const ia = info[ra];
    const ib = info[rb];
    const same = ra === a && rb === b;
    sentences.push(
      <>
        {same ? (
          <>
            {nameOf(a)} und {nameOf(b)} liegen im selben Stacking Context ({C(nameOf(common))}). Ihre Werte werden direkt verglichen:{' '}
          </>
        ) : (
          <>Im gemeinsamen Stacking Context {C(nameOf(common))} vergleicht der Browser deshalb: </>
        )}
        <strong>{nameOf(ra)}</strong> ({levelText(ia)}) gegen <strong>{nameOf(rb)}</strong> ({levelText(ib)}).
      </>,
    );
    const ka = CAT_RANK[ia.cat];
    const kb = CAT_RANK[ib.cat];
    const za = typeof ia.z === 'number' ? ia.z : 0;
    const zb = typeof ib.z === 'number' ? ib.z : 0;
    const tie = ka === kb && (ia.cat === 'neg' || ia.cat === 'pos' ? za === zb : true);
    if (tie) {
      const later = ia.paint > ib.paint ? ra : rb;
      sentences.push(<>Gleiche Schicht. Dann entscheidet die Reihenfolge im HTML: {nameOf(later)} steht später und wird später gemalt.</>);
    }
  }
  for (const k of [a, b]) {
    const c = info[k].clippedBy;
    if (c) {
      sentences.push(
        <>
          Außerdem schneidet {C('contain: paint')} an {C(nameOf(c))} {nameOf(k)} an der Kante von {C(nameOf(c))} ab.
        </>,
      );
    }
  }
  if (top) sentences.push(<strong>Ergebnis: {nameOf(top)} liegt oben.</strong>);
  return sentences.map((s, i) => (
    <span key={i} className="st-sentence">
      {s}{' '}
    </span>
  ));
}

/* ------------------------------------------------------------------ */
/* Stacking-Context-Baum                                               */
/* ------------------------------------------------------------------ */

function ScTree({ an, s }: { an: Analysis; s: State }) {
  const id = useId();
  const { info } = an;
  const keys = Object.keys(info).filter((k) => k === 'root' || (TRACKED as string[]).includes(k) || info[k].createsSC);
  const children = (owner: string) => keys.filter((k) => info[k].owner === owner).sort((p, q) => info[q].paint - info[p].paint);
  const specified = (k: string): string | null => (k === 'header' ? s.header.z : k === 'main' ? s.main.z : null);

  const node = (k: string): ReactNode => {
    const i = info[k];
    const kids = i.createsSC ? children(k) : [];
    const spec = specified(k);
    return (
      <li key={k} className={i.createsSC ? 'st-node st-node-sc' : 'st-node'}>
        <span className="st-node-head">
          <span className="st-node-name">{nameOf(k)}</span>
          {i.createsSC ? <span className="st-badge">Stacking Context</span> : <span className="st-badge st-badge-plain">kein eigener</span>}
          {k !== 'root' && i.cat !== 'top' && <span className="st-node-level">{levelText(i)}</span>}
        </span>
        {i.createsSC && k !== 'root' && <span className="st-node-why">Grund: {i.reasons.join(', ')}</span>}
        {spec && spec !== 'auto' && !i.zApplies && (
          <span className="st-node-why st-node-warn">z-index: {spec} wirkt nicht: weder positioniert noch Flex-/Grid-Item</span>
        )}
        {i.clippedBy && <span className="st-node-why st-node-warn">abgeschnitten durch contain: paint an {nameOf(i.clippedBy)}</span>}
        {kids.length > 0 && <ol className="st-tree-list">{kids.map(node)}</ol>}
      </li>
    );
  };
  const tops = keys.filter((k) => info[k].owner === 'top');
  return (
    <figure className="st-tree" aria-labelledby={`${id}-c`}>
      <figcaption id={`${id}-c`} className="st-tree-cap">
        Stacking-Context-Baum, berechnet aus <code>getComputedStyle</code>. Jede Liste beginnt mit dem Element, das oben liegt.
      </figcaption>
      <ol className="st-tree-list st-tree-root">
        {tops.length > 0 && (
          <li className="st-node st-node-top">
            <span className="st-node-head">
              <span className="st-node-name">Top Layer</span>
              <span className="st-badge">über dem ganzen Dokument</span>
            </span>
            <ol className="st-tree-list">{tops.map(node)}</ol>
          </li>
        )}
        {node('root')}
      </ol>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Bedienelemente                                                      */
/* ------------------------------------------------------------------ */

function StepSlider({ label, index, onChange }: { label: string; index: number; onChange: (i: number) => void }) {
  const id = useId();
  const v = DROP_Z[index];
  return (
    <div className="pg-field">
      <div className="pg-field-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="pg-value">
          {v}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="pg-range"
        min={0}
        max={DROP_Z.length - 1}
        step={1}
        value={index}
        aria-valuetext={`z-index: ${v}`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="st-scale" aria-hidden="true">
        {DROP_Z.join(' · ')}
      </span>
    </div>
  );
}

/** Playground: Warum z-index: 9999 manchmal verliert */
export default function StackingPlayground() {
  const [s, setS] = useState<State>(START);
  const [an, setAn] = useState<Analysis | null>(null);

  const css = buildCss(s);
  const html = buildHtml(s);

  const onRender = useCallback((doc: Document) => {
    // Top Layer: das Popover von außen öffnen (im iframe läuft kein Skript)
    const pop = doc.querySelector<HTMLElement>('.modal[popover]');
    if (pop && !pop.matches(':popover-open')) {
      try {
        pop.showPopover();
      } catch {
        // Popover API nicht verfügbar
      }
    }
    setAn(analyze(doc));
  }, []);

  const setParent = (which: 'header' | 'main', k: keyof ParentState) => (v: string) =>
    setS((p) => ({ ...p, [which]: { ...p[which], [k]: v } }));

  const fullCss = `${BASE_CSS}\n${css}`;
  const fresh = an !== null && an.css === fullCss;
  const check = (a: Track, b: Track) => an?.checks.find((c) => c.pair[0] === a && c.pair[1] === b);
  const dc = check('dropdown', 'card');
  const dm = check('dropdown', 'modal');

  const computed: ComputedValue[] =
    an && fresh
      ? [
          ...an.checks.map((c) => ({
            label: `${nameOf(c.pair[0])} / ${nameOf(c.pair[1])}`,
            value: c.measuredTop ? `${nameOf(c.measuredTop)} oben` : 'keins sichtbar',
            hint: `elementsFromPoint(${c.x}, ${c.y})`,
          })),
          {
            label: 'Modell = Messung?',
            value: an.agree ? `ja (${an.checks.length} von ${an.checks.length} Punkten)` : 'nein',
            hint: 'Baum aus getComputedStyle gegen Trefferprüfung',
          },
        ]
      : [];

  const fieldset = (which: 'header' | 'main') => (
    <fieldset className="st-fieldset">
      <legend className="st-legend">
        Elternelement <code>{`<${which}>`}</code>
      </legend>
      <Select label={`position von ${which}`} value={s[which].pos} options={POS_OPTIONS} onChange={setParent(which, 'pos')} />
      <Select label={`z-index von ${which}`} value={s[which].z} options={Z_OPTIONS} onChange={setParent(which, 'z')} />
      <Select label={`Weitere Eigenschaft an ${which}`} value={s[which].effect} options={EFFECT_OPTIONS} onChange={setParent(which, 'effect')} />
    </fieldset>
  );

  const result =
    an && fresh ? (
      <div className="st-result" data-agree={an.agree ? 'true' : 'false'} data-top-dc={dc?.measuredTop ?? ''}>
        {dc && (
          <p>
            <strong>Dropdown gegen Card:</strong> {explainPair(an, 'dropdown', 'card', dc)}
          </p>
        )}
        {dm && (
          <p>
            <strong>Dropdown gegen Modal:</strong> {explainPair(an, 'dropdown', 'modal', dm)}
          </p>
        )}
        {!an.agree && (
          <div className="st-warn" role="status">
            <p>Achtung: Das Modell dieses Playgrounds weicht von der Messung im Browser ab. Die Messung gilt.</p>
            <ul>
              {an.checks
                .filter((c) => !c.agree)
                .map((c) => (
                  <li key={c.pair.join()}>
                    Punkt ({c.x}, {c.y}): gemessen {c.measured.map(nameOf).join(' über ')}, Modell {c.model.map(nameOf).join(' über ')}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    ) : (
      <p className="st-result" data-agree="pending">
        Wird gemessen …
      </p>
    );

  return (
    <Playground
      title="Warum hilft z-index: 9999 nicht?"
      task={
        <p>
          Das Dropdown im <code>header</code> hat <code>z-index: 9999</code>, die Card in <code>main</code> nur <code>z-index: 1</code>.
          Trotzdem liegt die Card oben. Ändere die Eigenschaften der <strong>Elternelemente</strong> und beobachte, wann die 9999 zählt.
          Was oben liegt, misst dein Browser an den Überlappungen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <div className="st-presets" role="group" aria-label="Szenarien">
            {PRESETS.map((p) => (
              <button key={p.id} type="button" className="st-btn" onClick={() => setS(p.state)}>
                {p.label}
              </button>
            ))}
          </div>
          {fieldset('header')}
          {fieldset('main')}
          <fieldset className="st-fieldset">
            <legend className="st-legend">Kinder und Container</legend>
            <StepSlider label="z-index des Dropdowns" index={s.drop} onChange={(i) => setS((p) => ({ ...p, drop: i }))} />
            <Select label="z-index der Card" value={s.card} options={CARD_OPTIONS} onChange={(v) => setS((p) => ({ ...p, card: v }))} />
            <Select label="Modal" value={s.modal} options={MODAL_OPTIONS} onChange={(v) => setS((p) => ({ ...p, modal: v }))} />
            <Select
              label=".app (macht header und main zu Items)"
              value={s.layout}
              options={LAYOUT_OPTIONS}
              onChange={(v) => setS((p) => ({ ...p, layout: v }))}
            />
          </fieldset>
        </>
      }
      preview={<LivePreview title="Vorschau: Stacking Contexts" html={html} css={fullCss} minHeight={240} onRender={onRender} />}
      aside={an && fresh ? <ScTree an={an} s={s} /> : null}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css, label: 'Aktuelles CSS (ohne Grundstil)' },
        { lang: 'html', code: html },
      ]}
      note="Was oben liegt, misst dein Browser mit document.elementsFromPoint() in der Mitte jeder Überlappung. Den Baum berechnet der Playground selbst aus getComputedStyle, nach der Liste auf MDN und der Malreihenfolge aus CSS 2.2 Anhang E. Vereinfacht: nur Block-Boxen, keine Floats, keine Inline-Details. Weichen Modell und Messung ab, steht das oben."
    />
  );
}
