'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/logical-properties.css';

// Seiten-Messer: Eine Karte mit logischen und eine mit physischen Eigenschaften. Die Seite rechnet mit
// der Tabelle aus CSS Writing Modes 4 (§6.4) aus, auf welcher physischen Seite jede logische Angabe
// landen müsste, und misst dann in der Vorschau nach (getComputedStyle der physischen Longhands,
// getBoundingClientRect, Range für den Text). Dazu ein Kaskaden-Test: margin-left gegen margin-inline-start.

type WM = 'horizontal-tb' | 'vertical-rl' | 'vertical-lr' | 'sideways-rl' | 'sideways-lr';
type Dir = 'ltr' | 'rtl';
type TO = 'mixed' | 'upright';
type Scope = 'erbt' | 'zurueck';
type Via = 'attr' | 'css';
type Side = 'top' | 'right' | 'bottom' | 'left';

type PresetId = 'start' | 'rtl' | 'vrl' | 'vrlrtl' | 'upright' | 'vlr' | 'slr' | 'reset' | 'css' | 'eigene';

interface State {
  preset: PresetId;
  dir: Dir;
  wm: WM;
  to: TO;
  scope: Scope;
  via: Via;
}

const BASE: Omit<State, 'preset'> = { dir: 'ltr', wm: 'horizontal-tb', to: 'mixed', scope: 'erbt', via: 'attr' };

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'start', label: 'Deutsch: ltr, horizontal-tb', patch: {} },
  { value: 'rtl', label: 'Arabisch/Hebräisch: dir="rtl"', patch: { dir: 'rtl' } },
  { value: 'vrl', label: 'Senkrecht (z.B. Japanisch): vertical-rl', patch: { wm: 'vertical-rl' } },
  { value: 'vrlrtl', label: 'vertical-rl mit dir="rtl"', patch: { wm: 'vertical-rl', dir: 'rtl' } },
  { value: 'upright', label: 'vertical-rl, rtl und text-orientation: upright', patch: { wm: 'vertical-rl', dir: 'rtl', to: 'upright' } },
  { value: 'vlr', label: 'vertical-lr', patch: { wm: 'vertical-lr' } },
  { value: 'slr', label: 'sideways-lr', patch: { wm: 'sideways-lr' } },
  { value: 'reset', label: 'Container senkrecht, Karten horizontal-tb', patch: { wm: 'vertical-rl', scope: 'zurueck' } },
  { value: 'css', label: 'rtl per CSS direction statt dir', patch: { dir: 'rtl', via: 'css' } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'start', ...BASE };

const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const OPP: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const DE: Record<string, string> = {
  top: 'oben',
  right: 'rechts',
  bottom: 'unten',
  left: 'links',
  'top-left': 'oben links',
  'top-right': 'oben rechts',
  'bottom-left': 'unten links',
  'bottom-right': 'unten rechts',
  width: 'Breite (width)',
  height: 'Höhe (height)',
};
const de = (v: string | null) => (v === null ? 'nicht gefunden' : (DE[v] ?? v));
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const TOL = 0.6;

/* ---------- Eigene Zuordnung (CSS Writing Modes 4, §6.4) ---------- */

interface Flow {
  bs: Side;
  be: Side;
  is: Side;
  ie: Side;
  /** line-left: Bezug für float: left und text-align: left */
  lineLeft: Side;
  /** Richtung, die für die Zuordnung zählt (upright erzwingt ltr) */
  usedDir: Dir;
  horizontal: boolean;
}

function flowOf(wm: string, dir: string, to: string): Flow {
  const typoVertical = wm === 'vertical-rl' || wm === 'vertical-lr';
  // CSS Writing Modes 4: text-orientation: upright setzt in vertikalen Modi den used value von direction auf ltr
  const d: Dir = typoVertical && to === 'upright' ? 'ltr' : dir === 'rtl' ? 'rtl' : 'ltr';
  let bs: Side;
  let is: Side;
  let lineLeft: Side = 'top';
  if (wm === 'vertical-rl' || wm === 'sideways-rl') {
    bs = 'right';
    is = d === 'ltr' ? 'top' : 'bottom';
  } else if (wm === 'vertical-lr') {
    bs = 'left';
    is = d === 'ltr' ? 'top' : 'bottom';
  } else if (wm === 'sideways-lr') {
    bs = 'left';
    is = d === 'ltr' ? 'bottom' : 'top';
    lineLeft = 'bottom';
  } else {
    bs = 'top';
    is = d === 'ltr' ? 'left' : 'right';
    lineLeft = 'left';
  }
  return { bs, be: OPP[bs], is, ie: OPP[is], lineLeft, usedDir: d, horizontal: bs === 'top' };
}

/** Physische Ecke aus einer Block- und einer Inline-Seite, z.B. block-start + inline-end */
function corner(a: Side, b: Side) {
  const v = a === 'top' || a === 'bottom' ? a : b;
  const h = a === 'left' || a === 'right' ? a : b;
  return `${v}-${h}`;
}

/* ---------- Kaskade ---------- */

type Margins = Record<Side, number>;
type Decl = { prop: 'margin-left' | 'margin-inline-start' | 'margin'; value: number };

const CASC: { cls: string; decls: Decl[] }[] = [
  {
    cls: 'k1',
    decls: [
      { prop: 'margin-left', value: 10 },
      { prop: 'margin-inline-start', value: 30 },
    ],
  },
  {
    cls: 'k2',
    decls: [
      { prop: 'margin-inline-start', value: 30 },
      { prop: 'margin-left', value: 10 },
    ],
  },
  {
    cls: 'k3',
    decls: [
      { prop: 'margin-inline-start', value: 30 },
      { prop: 'margin', value: 4 },
    ],
  },
  {
    cls: 'k4',
    decls: [
      { prop: 'margin', value: 4 },
      { prop: 'margin-inline-start', value: 30 },
    ],
  },
];

/** Logische Eigenschaftsgruppe: Beide Deklarationen werden gemeinsam kaskadiert, die spätere gewinnt pro physischer Seite. */
function cascade(decls: Decl[], f: Flow): Margins {
  const m: Margins = { top: 0, right: 0, bottom: 0, left: 0 };
  for (const d of decls) {
    if (d.prop === 'margin') for (const s of SIDES) m[s] = d.value;
    else if (d.prop === 'margin-left') m.left = d.value;
    else m[f.is] = d.value;
  }
  return m;
}

const cascCss = (decls: Decl[]) => decls.map((d) => `${d.prop}: ${d.value}px;`).join(' ');

/* ---------- Messung ---------- */

type RowId = 'mis' | 'mbs' | 'pis' | 'pbe' | 'bis' | 'bbe' | 'rad' | 'isz' | 'bsz' | 'iie' | 'ibe' | 'fl' | 'ta';

interface Measured {
  css: string;
  /** dir-Attribut am Container (null: keins) */
  dirAttr: string | null;
  /** am logischen Element gemessen (getComputedStyle) */
  wm: string;
  dir: string;
  to: string;
  /** an den Kaskaden-Boxen gemessen */
  kWm: string;
  kDir: string;
  kTo: string;
  /** :dir(rtl) trifft die Karte (null: Browser kennt :dir() nicht) */
  dirRtl: boolean | null;
  /** gemessene physische Seite (bzw. Ecke, Breite/Höhe) je Zeile: logische Karte und physische Karte */
  rows: Record<RowId, { l: string | null; p: string | null }>;
  casc: Margins[];
  wmSupported: boolean;
}

interface RowDef {
  id: RowId;
  logical: string;
  physical: string;
  /** erwartete Seite für die logische Karte */
  expL: (f: Flow) => string;
  /** erwartete Seite für die physische Karte */
  expP: (f: Flow) => string;
  /** Wie gemessen wurde */
  how: string;
}

const ROWS: RowDef[] = [
  { id: 'mis', logical: 'margin-inline-start: 24px', physical: 'margin-left: 24px', expL: (f) => f.is, expP: () => 'left', how: 'margin-*' },
  { id: 'mbs', logical: 'margin-block-start: 12px', physical: 'margin-top: 12px', expL: (f) => f.bs, expP: () => 'top', how: 'margin-*' },
  { id: 'pis', logical: 'padding-inline-start: 28px', physical: 'padding-left: 28px', expL: (f) => f.is, expP: () => 'left', how: 'padding-*' },
  { id: 'pbe', logical: 'padding-block-end: 14px', physical: 'padding-bottom: 14px', expL: (f) => f.be, expP: () => 'bottom', how: 'padding-*' },
  { id: 'bis', logical: 'border-inline-start-width: 6px', physical: 'border-left-width: 6px', expL: (f) => f.is, expP: () => 'left', how: 'border-*-width' },
  { id: 'bbe', logical: 'border-block-end-width: 3px', physical: 'border-bottom-width: 3px', expL: (f) => f.be, expP: () => 'bottom', how: 'border-*-width' },
  {
    id: 'rad',
    logical: 'border-start-end-radius: 18px',
    physical: 'border-top-right-radius: 18px',
    expL: (f) => corner(f.bs, f.ie),
    expP: () => 'top-right',
    how: 'border-*-*-radius',
  },
  { id: 'isz', logical: 'inline-size: 160px', physical: 'width: 160px', expL: (f) => (f.horizontal ? 'width' : 'height'), expP: () => 'width', how: 'width/height' },
  { id: 'bsz', logical: 'block-size: 90px', physical: 'height: 90px', expL: (f) => (f.horizontal ? 'height' : 'width'), expP: () => 'height', how: 'width/height' },
  { id: 'iie', logical: 'inset-inline-end: 10px', physical: 'right: 10px', expL: (f) => f.ie, expP: () => 'right', how: 'getBoundingClientRect' },
  { id: 'ibe', logical: 'inset-block-end: 8px', physical: 'bottom: 8px', expL: (f) => f.be, expP: () => 'bottom', how: 'getBoundingClientRect' },
  { id: 'fl', logical: 'float: inline-start', physical: 'float: left', expL: (f) => f.is, expP: (f) => f.lineLeft, how: 'getBoundingClientRect' },
  { id: 'ta', logical: 'text-align: start', physical: 'text-align: left', expL: (f) => f.is, expP: (f) => f.lineLeft, how: 'Range' },
];

// Nur zur Darstellung. Rahmen, Größen und Abstände der Karten stehen im CSS darunter.
const VISUAL_CSS = `.scroller{overflow:auto;padding:4px}
.pair{display:flex;flex-wrap:wrap;gap:16px 24px;align-items:flex-start}
.col{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.lbl{font:600 13px/1.3 system-ui,sans-serif;color:#5b4a63}
.card,.card-p{position:relative;box-sizing:content-box;font-size:14px;line-height:1.5;color:#1e1226}
.card{background:#e3f0ff}
.card-p{background:#fff1dc}
.txt{margin:0}
.fl{inline-size:14px;block-size:14px;background:#7a3e9d}
.badge{inline-size:14px;block-size:14px;background:#b00d4a;border-radius:50%}
.casc{display:flex;flex-wrap:wrap;align-items:flex-start;margin-block-start:20px;outline:1px dashed #8a7894}
.k{inline-size:40px;block-size:28px;display:grid;place-items:center;background:#d4f0cf;box-shadow:inset 0 0 0 1px #5b4a63;font:600 13px/1 ui-monospace,monospace;color:#1e1226}`;

function buildCss(s: State) {
  const vertical = s.wm !== 'horizontal-tb';
  const wmLines = [
    `  writing-mode: ${s.wm};`,
    `  text-orientation: ${s.to};`,
    s.via === 'css' ? `  direction: ${s.dir}; /* statt dir-Attribut */` : '',
    vertical ? '  height: 440px; /* nur für die Vorschau */' : '',
  ]
    .filter(Boolean)
    .join('\n');
  return `.wm {
${wmLines}
}${
    s.scope === 'zurueck'
      ? `
.card, .card-p {
  writing-mode: horizontal-tb; /* Karten setzen zurück */
}`
      : ''
  }

/* logisch */
.card {
  margin-inline-start: 24px;
  margin-block-start: 12px;
  padding: 6px;
  padding-inline-start: 28px;
  padding-block-end: 14px;
  border: 1px solid #5b4a63;
  border-inline-start-width: 6px;
  border-block-end-width: 3px;
  border-radius: 2px;
  border-start-end-radius: 18px;
  inline-size: 160px;
  block-size: 90px;
}
.card .badge {
  position: absolute;
  inset-inline-end: 10px;
  inset-block-end: 8px;
}
.card .fl { float: inline-start; }
.card .txt { text-align: start; }

/* physisch */
.card-p {
  margin-left: 24px;
  margin-top: 12px;
  padding: 6px;
  padding-left: 28px;
  padding-bottom: 14px;
  border: 1px solid #5b4a63;
  border-left-width: 6px;
  border-bottom-width: 3px;
  border-radius: 2px;
  border-top-right-radius: 18px;
  width: 160px;
  height: 90px;
}
.card-p .badge {
  position: absolute;
  right: 10px;
  bottom: 8px;
}
.card-p .fl { float: left; }
.card-p .txt { text-align: left; }

/* Kaskade: logisch und physisch auf derselben Seite */
${CASC.map((c) => `.${c.cls} { ${cascCss(c.decls)} }`).join('\n')}`;
}

const cardHtml = (cls: string) => `<div class="${cls}"><p class="txt">Text</p><span class="fl"></span><span class="badge"></span></div>`;

function buildHtml(s: State, shown: boolean) {
  const dirAttr = s.via === 'attr' ? ` dir="${s.dir}"` : '';
  const k = CASC.map((c, i) => `<div class="k ${c.cls}">${i + 1}</div>`).join(shown ? '\n    ' : '');
  if (shown) {
    return `<div class="wm"${dirAttr}>
  <div class="pair">
    <div class="col">
      <span class="lbl">logisch</span>
      ${cardHtml('card')}
    </div>
    <div class="col">
      <span class="lbl">physisch</span>
      ${cardHtml('card-p')}
    </div>
  </div>
  <div class="casc">
    ${k}
  </div>
</div>`;
  }
  return `<div class="scroller" tabindex="0" role="region" aria-label="Karten, scrollbar"><div class="wm"${dirAttr}><div class="pair"><div class="col"><span class="lbl">logisch</span>${cardHtml(
    'card',
  )}</div><div class="col"><span class="lbl">physisch</span>${cardHtml('card-p')}</div></div><div class="casc">${k}</div></div></div>`;
}

/* ---------- Messfunktionen (laufen auf der Lern-Seite, nur auf eigenen Demo-Elementen) ---------- */

type Rect = { top: number; right: number; bottom: number; left: number };

function measureCard(doc: Document, el: HTMLElement): Record<RowId, string | null> {
  const win = doc.defaultView!;
  const st = win.getComputedStyle(el);
  const num = (v: string) => parseFloat(v) || 0;
  const one = (hits: string[]) => (hits.length === 1 ? hits[0] : hits.length > 1 ? hits.join(' + ') : null);
  const sideWith = (prop: (s: Side) => string, target: number) =>
    one(SIDES.filter((s) => Math.abs(num(st.getPropertyValue(prop(s))) - target) < TOL));

  const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
  const rad = one(corners.filter((c) => Math.abs(num(st.getPropertyValue(`border-${c}-radius`)) - 18) < TOL));
  const w = num(st.width);
  const h = num(st.height);
  const sizeOf = (target: number) => (Math.abs(w - target) < TOL ? 'width' : Math.abs(h - target) < TOL ? 'height' : null);

  // Padding-Box und Content-Box aus dem Rahmenrechteck und den physischen Longhands
  const r = el.getBoundingClientRect();
  const bw = (s: Side) => num(st.getPropertyValue(`border-${s}-width`));
  const pd = (s: Side) => num(st.getPropertyValue(`padding-${s}`));
  const padBox: Rect = { top: r.top + bw('top'), right: r.right - bw('right'), bottom: r.bottom - bw('bottom'), left: r.left + bw('left') };
  const contentBox: Rect = { top: padBox.top + pd('top'), right: padBox.right - pd('right'), bottom: padBox.bottom - pd('bottom'), left: padBox.left + pd('left') };
  const dists = (inner: Rect, outer: Rect): Record<Side, number> => ({
    top: inner.top - outer.top,
    right: outer.right - inner.right,
    bottom: outer.bottom - inner.bottom,
    left: inner.left - outer.left,
  });

  const badge = el.querySelector('.badge');
  const bd = badge ? dists(badge.getBoundingClientRect(), padBox) : null;
  const insetSide = (target: number) => (bd ? one(SIDES.filter((s) => Math.abs(bd[s] - target) < TOL)) : null);

  // Float: liegt nach dem Text, berührt also nur seine Inline-Seite der Content-Box
  const fl = el.querySelector('.fl');
  const fd = fl ? dists(fl.getBoundingClientRect(), contentBox) : null;
  const flSide = fd ? one(SIDES.filter((s) => Math.abs(fd[s]) < TOL)) : null;

  // Text: Rechteck der Zeichen in seinem Absatz. Die Achse mit dem größeren Unterschied ist die Inline-Achse.
  let taSide: string | null = null;
  const p = el.querySelector('.txt');
  if (p && p.firstChild) {
    const range = doc.createRange();
    range.selectNodeContents(p);
    const td = dists(range.getBoundingClientRect(), p.getBoundingClientRect());
    const asymH = Math.abs(td.left - td.right);
    const asymV = Math.abs(td.top - td.bottom);
    if (Math.max(asymH, asymV) > 4) taSide = asymH >= asymV ? (td.left <= td.right ? 'left' : 'right') : td.top <= td.bottom ? 'top' : 'bottom';
  }

  return {
    mis: sideWith((s) => `margin-${s}`, 24),
    mbs: sideWith((s) => `margin-${s}`, 12),
    pis: sideWith((s) => `padding-${s}`, 28),
    pbe: sideWith((s) => `padding-${s}`, 14),
    bis: sideWith((s) => `border-${s}-width`, 6),
    bbe: sideWith((s) => `border-${s}-width`, 3),
    rad,
    isz: sizeOf(160),
    bsz: sizeOf(90),
    iie: insetSide(10),
    ibe: insetSide(8),
    fl: flSide,
    ta: taSide,
  };
}

/** Playground: Seiten-Messer für Logical Properties */
export default function LogicalPropertiesPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };

  const css = buildCss(s);
  // Bei vertical-rl und sideways-rl beginnt der Inhalt rechts. Dann soll auch der Scroll-Bereich rechts beginnen (nur Darstellung).
  const rtlScroll = s.wm === 'vertical-rl' || s.wm === 'sideways-rl' ? '\n.scroller{direction:rtl}' : '';
  const fullCss = `${VISUAL_CSS}${rtlScroll}\n${css}`;
  const html = buildHtml(s, false);

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const style = doc.getElementById('pg-css');
      const card = doc.querySelector<HTMLElement>('.card');
      const cardP = doc.querySelector<HTMLElement>('.card-p');
      const ks = Array.from(doc.querySelectorAll<HTMLElement>('.k'));
      const wmBox = doc.querySelector<HTMLElement>('.wm');
      if (!win || !style || !card || !cardP || !wmBox || ks.length !== CASC.length) return;
      const cs = win.getComputedStyle(card);
      const kcs = win.getComputedStyle(ks[0]);
      const l = measureCard(doc, card);
      const p = measureCard(doc, cardP);
      let dirRtl: boolean | null = null;
      try {
        dirRtl = card.matches(':dir(rtl)');
      } catch {
        dirRtl = null;
      }
      const rows = {} as Measured['rows'];
      for (const r of ROWS) rows[r.id] = { l: l[r.id], p: p[r.id] };
      setM({
        css: style.textContent ?? '',
        dirAttr: wmBox.getAttribute('dir'),
        wm: cs.writingMode,
        dir: cs.direction,
        to: cs.textOrientation,
        kWm: kcs.writingMode,
        kDir: kcs.direction,
        kTo: kcs.textOrientation,
        dirRtl,
        rows,
        casc: ks.map((k) => {
          const st = win.getComputedStyle(k);
          return { top: parseFloat(st.marginTop), right: parseFloat(st.marginRight), bottom: parseFloat(st.marginBottom), left: parseFloat(st.marginLeft) };
        }),
        wmSupported: !!win.CSS?.supports?.('writing-mode', s.wm),
      });
    },
    [s.wm],
  );

  const fresh = m && m.css === fullCss && m.dirAttr === (s.via === 'attr' ? s.dir : null) ? m : null;
  const flow = fresh ? flowOf(fresh.wm, fresh.dir, fresh.to) : null;
  const kFlow = fresh ? flowOf(fresh.kWm, fresh.kDir, fresh.kTo) : null;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'writing-mode (Karte)', value: fresh.wm, hint: 'getComputedStyle' },
        { label: 'direction (Karte)', value: fresh.dir, hint: 'getComputedStyle, berechneter Wert' },
        { label: 'text-orientation (Karte)', value: fresh.to, hint: 'getComputedStyle' },
        {
          label: ':dir(rtl) trifft die Karte',
          value: fresh.dirRtl === null ? 'unbekannt' : fresh.dirRtl ? 'ja' : 'nein',
          hint: fresh.dirRtl === null ? 'Dein Browser kennt :dir() nicht' : 'element.matches(":dir(rtl)")',
        },
      ]
    : [];

  return (
    <Playground
      title="Seiten-Messer"
      task={
        <p>
          Stell Schreibrichtung und <code>writing-mode</code> um. Die Seite schlägt in der Tabelle aus CSS Writing Modes nach, auf
          welcher physischen Seite jede logische Angabe landen müsste. Dann misst sie beide Karten in der Vorschau. Darunter: Was passiert,
          wenn <code>margin-left</code> und <code>margin-inline-start</code> sich widersprechen?
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Szenario" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Segmented
            label="Schreibrichtung"
            value={s.dir}
            options={[
              { value: 'ltr', label: 'ltr' },
              { value: 'rtl', label: 'rtl' },
            ]}
            onChange={(v) => set({ dir: v })}
          />
          <Segmented
            label="Richtung setzen über"
            value={s.via}
            options={[
              { value: 'attr', label: 'dir-Attribut' },
              { value: 'css', label: 'CSS direction' },
            ]}
            onChange={(v) => set({ via: v })}
          />
          <Select
            label="writing-mode"
            value={s.wm}
            options={(['horizontal-tb', 'vertical-rl', 'vertical-lr', 'sideways-rl', 'sideways-lr'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ wm: v })}
          />
          <Segmented
            label="text-orientation"
            value={s.to}
            options={[
              { value: 'mixed', label: 'mixed' },
              { value: 'upright', label: 'upright' },
            ]}
            onChange={(v) => set({ to: v })}
          />
          <Segmented
            label="writing-mode der Karten"
            value={s.scope}
            options={[
              { value: 'erbt', label: 'erben' },
              { value: 'zurueck', label: 'horizontal-tb' },
            ]}
            onChange={(v) => set({ scope: v })}
          />
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Karte mit logischen und Karte mit physischen Eigenschaften"
          html={html}
          css={fullCss}
          minHeight={s.wm === 'horizontal-tb' ? 220 : 470}
          onRender={onRender}
        />
      }
      aside={fresh && flow && kFlow ? <Tables m={fresh} f={flow} kf={kFlow} /> : null}
      computed={computed}
      result={fresh && flow ? <Explain s={s} m={fresh} f={flow} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: buildHtml(s, true) },
      ]}
      note={
        <>
          Die erwartete Seite kommt aus der eigenen Umsetzung der Tabelle in CSS Writing Modes 4 (§6.4), mit den Werten, die
          getComputedStyle an der Karte meldet. <code>text-orientation: upright</code> setzt in <code>vertical-rl</code> und{' '}
          <code>vertical-lr</code> die Richtung auf ltr. <code>float: left</code> und <code>text-align: left</code> beziehen sich laut
          Spezifikation auf line-left, nicht auf die linke Bildschirmkante. Gemessen wird so: Margin, Padding, Rahmenbreite und Radius
          über die physischen Longhands in getComputedStyle, Größen über <code>width</code>/<code>height</code>, inset und float über
          getBoundingClientRect, der Text über ein Range-Rechteck. Die Kaskaden-Boxen erben immer den writing-mode des Containers.
        </>
      }
    />
  );
}

/* ---------- Tabellen ---------- */

function Tables({ m, f, kf }: { m: Measured; f: Flow; kf: Flow }) {
  const bad = ROWS.filter((r) => m.rows[r.id].l !== r.expL(f) || m.rows[r.id].p !== r.expP(f));
  const cascExp = CASC.map((c) => cascade(c.decls, kf));
  const cascBad = CASC.map((_, i) => SIDES.some((sd) => Math.abs(m.casc[i][sd] - cascExp[i][sd]) > 0.5));
  const mtxt = (v: Margins) => SIDES.map((sd) => fmt(v[sd])).join(' ');

  return (
    <div className="pg-diagram">
      <p className="lgp-flow">
        Zuordnung für die Karte (<code>{m.wm}</code>, <code>{m.dir}</code>, <code>{m.to}</code>): block-start → {de(f.bs)}, block-end →{' '}
        {de(f.be)}, inline-start → {de(f.is)}, inline-end → {de(f.ie)}. line-left → {de(f.lineLeft)}.
      </p>
      <div className="lgp-table-wrap" tabIndex={0} role="region" aria-label="Seiten-Tabelle, waagerecht scrollbar">
        <table className="lgp-table">
          <caption>Wo landet jede Angabe? Erwartet laut Tabelle, gemessen im Browser</caption>
          <thead>
            <tr>
              <th scope="col">Logisch</th>
              <th scope="col">erwartet</th>
              <th scope="col">gemessen</th>
              <th scope="col">Physisch</th>
              <th scope="col">gemessen</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => {
              const ml = m.rows[r.id].l;
              const mp = m.rows[r.id].p;
              const okL = ml === r.expL(f);
              const okP = mp === r.expP(f);
              return (
                <tr key={r.id}>
                  <th scope="row">
                    <code>{r.logical}</code>
                  </th>
                  <td>{de(r.expL(f))}</td>
                  <td className={okL ? undefined : 'lgp-bad'}>
                    {de(ml)}
                    {okL ? '' : ' (≠)'}
                  </td>
                  <td>
                    <code>{r.physical}</code>
                  </td>
                  <td className={okP ? undefined : 'lgp-bad'}>
                    {de(mp)}
                    {okP ? '' : ` (erwartet ${de(r.expP(f))})`}
                    {(r.id === 'fl' || r.id === 'ta') && <span className="lgp-mark">line-left</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {bad.length === 0 ? (
        <p className="lgp-ok">Alle {ROWS.length * 2} Messungen stimmen mit der Tabelle überein.</p>
      ) : (
        <p className="lgp-warn" role="status">
          Abweichung bei {bad.map((r) => r.logical.split(':')[0]).join(', ')}: Messung und eigene Tabelle passen nicht zusammen. Entweder
          setzt dein Browser die Zuordnung anders um, oder die vereinfachte Messung greift hier nicht (siehe Hinweis unten).
        </p>
      )}

      <h4 className="lgp-sub">Kaskade: logisch gegen physisch</h4>
      <div className="lgp-table-wrap" tabIndex={0} role="region" aria-label="Kaskaden-Tabelle, waagerecht scrollbar">
        <table className="lgp-table">
          <caption>
            Margins in px, Reihenfolge oben rechts unten links. Kaskaden-Boxen: inline-start → {de(kf.is)}
          </caption>
          <thead>
            <tr>
              <th scope="col">Box</th>
              <th scope="col">Deklarationen (in dieser Reihenfolge)</th>
              <th scope="col">erwartet</th>
              <th scope="col">gemessen</th>
            </tr>
          </thead>
          <tbody>
            {CASC.map((c, i) => (
              <tr key={c.cls}>
                <th scope="row">{i + 1}</th>
                <td>
                  <code>{cascCss(c.decls)}</code>
                </td>
                <td className="lgp-num">{mtxt(cascExp[i])}</td>
                <td className={cascBad[i] ? 'lgp-num lgp-bad' : 'lgp-num'}>
                  {mtxt(m.casc[i])}
                  {cascBad[i] ? ' (≠)' : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="lgp-legend">
        Erwartet: Jede Deklaration wird auf ihre physische Seite abgebildet, pro Seite gewinnt die spätere. Das ist die Regel der
        „logical property groups“ aus CSS Logical 1. Die Kurzform <code>margin</code> setzt immer die vier physischen Seiten.
      </p>
      {cascBad.some(Boolean) && (
        <p className="lgp-warn" role="status">
          Bei Box {CASC.filter((_, i) => cascBad[i]).map((c) => CASC.indexOf(c) + 1).join(', ')} weicht die Messung von der Rechnung ab.
        </p>
      )}
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({ s, m, f }: { s: State; m: Measured; f: Flow }) {
  const parts: ReactNode[] = [];
  const vertical = m.wm !== 'horizontal-tb';

  if (!m.wmSupported || (s.scope === 'erbt' && m.wm !== s.wm)) {
    parts.push(
      <p key="wm">
        Dein Browser kennt <code>writing-mode: {s.wm}</code> nicht und verwirft die Deklaration. Gemessen wird mit{' '}
        <code>{m.wm}</code>. <code>sideways-rl</code> und <code>sideways-lr</code> gibt es laut MDN-Kompatibilitätsdaten ab Chrome 132,
        Firefox 43 und Safari 18.4 (geprüft Dezember 2026).
      </p>,
    );
  }

  if (s.scope === 'zurueck' && s.wm !== 'horizontal-tb') {
    parts.push(
      <p key="sc">
        Der Container ist senkrecht, die Karten setzen <code>writing-mode: horizontal-tb</code>. Laut CSS Logical zählt für Margin,
        Padding und Rahmen der writing-mode des Elements selbst. Deshalb landet <code>margin-inline-start</code> der Karte{' '}
        {de(f.is)}, obwohl sie in einem senkrechten Container steht.
      </p>,
    );
  } else if (!vertical) {
    parts.push(
      <p key="h">
        Waagerechte Schrift: Die Block-Achse läuft von oben nach unten, die Inline-Achse{' '}
        {f.usedDir === 'ltr' ? 'von links nach rechts' : 'von rechts nach links'}. Darum ist inline-start {de(f.is)}.{' '}
        {f.usedDir === 'rtl' ? (
          <>
            Die logische Karte ist gespiegelt: Margin, Padding, dicker Rahmen, Float und Text sitzen rechts, der Kreis unten links. Die
            physische Karte bleibt, wie sie ist.
          </>
        ) : (
          <>Hier sehen beide Karten gleich aus. Den Unterschied zeigt erst rtl oder ein senkrechter writing-mode.</>
        )}
      </p>,
    );
  } else {
    parts.push(
      <p key="v">
        <code>{m.wm}</code>: Die Inline-Achse ist senkrecht, inline-start liegt laut Messung {de(m.rows.mis.l)}. Die Block-Achse ist waagerecht,
        block-start liegt {de(m.rows.mbs.l)}. <code>inline-size</code> wird zur Höhe, <code>block-size</code> zur Breite. Die physische Karte bleibt 160px
        breit, ihr Text läuft aber ebenfalls senkrecht, weil sie den writing-mode erbt.
      </p>,
    );
  }

  if (vertical && (m.wm === 'vertical-rl' || m.wm === 'vertical-lr') && m.to === 'upright' && m.dir === 'rtl') {
    parts.push(
      <p key="up">
        <code>text-orientation: upright</code> setzt laut CSS Writing Modes 4 den verwendeten Wert von <code>direction</code> auf ltr.
        getComputedStyle meldet weiter <code>{m.dir}</code>, inline-start müsste aber {de(f.is)} liegen, wie bei ltr.{' '}
        {m.rows.mis.l === f.is ? (
          <>So misst es dein Browser auch.</>
        ) : (
          <>
            Dein Browser legt <code>margin-inline-start</code> aber {de(m.rows.mis.l)}: Er setzt diese Regel nicht um und rechnet weiter
            mit rtl. Daher die Abweichungen in der Tabelle. In Chrome 156 haben wir genau das gemessen (Dezember 2026).
          </>
        )}
      </p>,
    );
  }

  if (vertical && f.lineLeft !== 'left') {
    parts.push(
      <p key="ll">
        Auch die „physische“ Karte hat zwei Überraschungen: <code>float: left</code> und <code>text-align: left</code> meinen laut CSS
        Writing Modes die Seite line-left, und die liegt hier {de(f.lineLeft)}. Nur Margin, Padding, Rahmen, Radius, Größen und{' '}
        <code>top</code>/<code>right</code>/<code>bottom</code>/<code>left</code> sind wirklich an die Bildschirmkanten gebunden.
      </p>,
    );
  }

  if (s.via === 'css' && s.dir === 'rtl') {
    parts.push(
      <p key="css">
        Die Richtung kommt aus <code>direction: rtl</code> im CSS, nicht aus dem <code>dir</code>-Attribut. Das Layout ist gespiegelt,
        aber <code>:dir(rtl)</code> trifft die Karte {m.dirRtl ? 'trotzdem' : 'nicht'}
        {m.dirRtl ? '.' : ': Die Pseudoklasse sieht laut MDN nur die Richtung aus dem Dokument, nicht die aus CSS.'} Laut HTML-Spezifikation
        und MDN gehört die Richtung ins <code>dir</code>-Attribut. Mehr in{' '}
        <Link href="/html/elemente-attribute/">Elemente, Attribute, globale und data-Attribute</Link>.
      </p>,
    );
  }

  // Kaskade in Worten
  // Gemessen: Box 4 hat überall 4px und nur auf der Seite inline-start 30px
  const kIs = SIDES.find((sd) => Math.abs(m.casc[3][sd] - 30) < 0.5) ?? flowOf(m.kWm, m.kDir, m.kTo).is;
  const leftIsStart = kIs === 'left';
  parts.push(
    <p key="k">
      Kaskade: {leftIsStart ? (
        <>
          <code>margin-left</code> und <code>margin-inline-start</code> meinen hier dieselbe Seite. Beide gehören zu einer logischen
          Eigenschaftsgruppe und werden gemeinsam kaskadiert: Box 1 bekommt links 30px, Box 2 links 10px. Es gewinnt die spätere
          Deklaration.
        </>
      ) : (
        <>
          <code>margin-inline-start</code> liegt hier {de(kIs)}{s.scope === 'zurueck' ? ' (die Kaskaden-Boxen erben den writing-mode des Containers)' : ''}, also nicht auf derselben Seite wie{' '}
          <code>margin-left</code>. Beide wirken nebeneinander, die Reihenfolge ist egal (Box 1 und 2 gleich).
        </>
      )}{' '}
      Box 3: Die Kurzform <code>margin</code> kommt später und setzt alle vier physischen Seiten, die 30px sind weg. Box 4: Erst die
      Kurzform, dann die logische Longhand, so bleiben 30px stehen.
    </p>,
  );
  return <>{parts}</>;
}
