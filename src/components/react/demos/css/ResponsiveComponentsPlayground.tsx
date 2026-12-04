'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/responsive-komponenten.css';

type Comp = 'card' | 'nav';
type Version = 'media' | 'container' | 'intrinsic';
/** inline = container-type: inline-size am Slot, size = size am Slot, self = Komponente ist selbst Container */
type CType = 'inline' | 'size' | 'self';

interface State {
  comp: Comp;
  version: Version;
  ctype: CType;
  /** Breite des iframes in CSS-Pixeln */
  width: number;
}

const START: State = { comp: 'card', version: 'media', ctype: 'inline', width: 1000 };

const MIN_W = 360;
const MAX_W = 1440;
/** Breakpoint des Seitenlayouts und der Media-Query-Variante */
const PAGE_BP = 760;
/** Schwelle der Container-Query-Variante (Content Box des Slots) */
const CQ_BP = 420;
/** Intrinsische Karte: Basis Bild + gap + Basis Text */
const MEDIA_BASIS = 120;
const BODY_BASIS = 260;
const GAP = 12;
const INTRINSIC_MIN = MEDIA_BASIS + GAP + BODY_BASIS;

const SLOTS = [
  { key: 'side', name: 'Seitenleiste' },
  { key: 'mid', name: 'Mitte' },
  { key: 'main', name: 'Hauptbereich' },
] as const;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false });
const close = (a: number, b: number, tol = 0.05) => Math.abs(a - b) <= tol;
const clampN = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v));

/* ---------- Markup ---------- */

function cardHtml() {
  return `<article class="card">
      <div class="card__media"></div>
      <div class="card__body">
        <h3 class="card__title">Sitzsack Wolke</h3>
        <p class="card__text">Weich, waschbar und groß genug für zwei.</p>
      </div>
    </article>`;
}

function navHtml(name: string) {
  return `<nav class="nav" aria-label="Navigation (${name})">
      <strong class="nav__brand">Lernshop</strong>
      <span class="nav__toggle">☰ Menü</span>
      <ul class="nav__links"><li>Startseite</li><li>Kurse</li><li>Über uns</li><li>Kontakt</li></ul>
    </nav>`;
}

function buildHtml(comp: Comp) {
  const slots = SLOTS.map(
    (sl) => `  <div class="slot slot--${sl.key}">
    <p class="slot__label">${sl.name}</p>
    <i class="probe"></i>
    ${comp === 'card' ? cardHtml() : navHtml(sl.name)}
  </div>`,
  ).join('\n');
  return `<div class="page">\n${slots}\n</div>`;
}

/* ---------- CSS ---------- */

const PAGE_CSS = `/* Seitenlayout: Hier bleibt die Media Query richtig */
.page {
  display: grid;
  gap: 12px;
}
@media (width >= ${PAGE_BP}px) {
  .page {
    grid-template-columns: 200px minmax(0, 2fr) minmax(0, 3fr);
  }
}`;

function containerCss(s: State): string {
  if (s.version !== 'container') return '';
  if (s.ctype === 'self') return '';
  return s.ctype === 'size'
    ? `/* Falle: size grenzt auch die Höhe ein */
.slot {
  container: slot / size;
}

`
    : `/* Jeder Slot ist ein Container */
.slot {
  container: slot / inline-size;
}

`;
}

function cardCss(s: State): string {
  if (s.version === 'media') {
    return `/* Karte: fragt den Viewport */
.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
}
.card__media {
  height: 80px;
}
.card__title {
  font-size: clamp(1rem, 0.6rem + 1vw, 1.5rem);
}
@media (width >= ${PAGE_BP}px) {
  .card {
    flex-direction: row;
  }
  .card__media {
    flex: 0 0 ${MEDIA_BASIS}px;
    height: auto;
  }
  .card__body {
    flex: 1;
    min-width: 0;
  }
}`;
  }
  if (s.version === 'intrinsic') {
    return `/* Karte ohne Query: bricht von selbst um */
.card {
  display: flex;
  flex-wrap: wrap;
  gap: ${GAP}px;
  padding: 12px;
}
.card__media {
  flex: 1 1 ${MEDIA_BASIS}px;
  min-height: 80px;
}
.card__body {
  flex: 999 1 ${BODY_BASIS}px; /* wächst fast allein */
  min-width: 0;
}
.card__title {
  /* cqi ohne Container: Rückfall auf svw */
  font-size: clamp(1rem, 0.6rem + 2.5cqi, 1.5rem);
}`;
  }
  const self = s.ctype === 'self';
  return `${containerCss(s)}/* Karte mit eigenen Tokens */
.card {${self ? '\n  container: card / inline-size; /* Falle */' : ''}
  --card-dir: column;
  --card-media: 80px;
  display: flex;
  flex-direction: var(--card-dir);
  gap: 12px;
  padding: 12px;
}
.card__media {
  flex: 0 0 var(--card-media);
}
.card__body {
  flex: 1;
  min-width: 0;
}
.card__title {
  font-size: clamp(1rem, 0.6rem + 2.5cqi, 1.5rem);
}
@container ${self ? 'card' : 'slot'} (width >= ${CQ_BP}px) {
  .card {${self ? ' /* sucht unter den Vorfahren: kein Treffer */' : ''}
    --card-dir: row;
    --card-media: ${MEDIA_BASIS}px;
  }
}`;
}

const NAV_BASE = `.nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  padding: 10px 12px;
}
.nav__brand {
  margin-right: auto;
}`;

const LINKS_BASE = `  flex-wrap: wrap;
  gap: 4px ${GAP}px;
  margin: 0;
  padding: 0;
  list-style: none;`;

function navCss(s: State): string {
  if (s.version === 'media') {
    return `/* Navigation: fragt den Viewport */
${NAV_BASE}
.nav__links {
  display: none;
${LINKS_BASE}
}
@media (width >= ${PAGE_BP}px) {
  .nav__links {
    display: flex;
  }
  .nav__toggle {
    display: none;
  }
}`;
  }
  if (s.version === 'intrinsic') {
    return `/* Navigation ohne Query: Links brechen um */
${NAV_BASE}
.nav__toggle {
  display: none;
}
.nav__links {
  display: flex;
${LINKS_BASE}
}`;
  }
  const self = s.ctype === 'self';
  return `${containerCss(s)}/* Navigation mit eigenen Tokens */
${NAV_BASE.replace('.nav {', `.nav {${self ? '\n  container: nav / inline-size; /* Falle */' : ''}\n  --nav-links: none;\n  --nav-toggle: inline-block;`)}
.nav__toggle {
  display: var(--nav-toggle);
}
.nav__links {
  display: var(--nav-links);
${LINKS_BASE}
}
@container ${self ? 'nav' : 'slot'} (width >= ${CQ_BP}px) {
  .nav {${self ? ' /* sucht unter den Vorfahren: kein Treffer */' : ''}
    --nav-links: flex;
    --nav-toggle: none;
  }
}`;
}

function buildCss(s: State) {
  return `${PAGE_CSS}\n\n${s.comp === 'card' ? cardCss(s) : navCss(s)}`;
}

// Messfühler und Optik: stehen nicht im gezeigten Code.
// .probe rechnet Einheiten in Eigenschaften um, die das Layout nicht beeinflussen.
const MEASURE_CSS = `:root{overflow:hidden}
.probe{position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;column-gap:100cqi;row-gap:100cqb;text-indent:100svw}`;

const VISUAL_CSS = `.slot{min-width:0;outline:2px dashed #b9a5c4;outline-offset:3px}
.slot__label{margin:0 0 6px;font:600 12px/1.3 ui-monospace,monospace;color:#5b4a63}
.card{border:1px solid #cdbfd6;border-radius:10px;background:#fff}
.card__media{border-radius:6px;background:linear-gradient(135deg,#bfe0ff,#fde7c8)}
.card__body{overflow-wrap:anywhere}
.card__title{margin:0;line-height:1.2}
.card__text{margin:4px 0 0;font-size:14px;line-height:1.4}
.nav{border:1px solid #cdbfd6;border-radius:10px;background:#f6f1f8;font-size:14px}
.nav__links li{padding:2px 8px;border-radius:6px;background:#fff;white-space:nowrap}
.nav__toggle{padding:2px 10px;border:2px solid #1e1226;border-radius:6px;white-space:nowrap}`;

/* ---------- Messung ---------- */

interface SlotM {
  /** Content Box des Slots (getComputedStyle width) */
  width: number;
  height: number;
  slotType: string;
  slotName: string;
  compType: string;
  /** 100cqi, 100cqb, 100svw des Messfühlers im Slot, je /100 */
  cqi: number;
  cqb: number;
  svw: number;
  /** Komponente ragt unten aus dem Slot */
  overflow: number;
  // Karte
  dir: string;
  wrap: string;
  beside: boolean;
  bodyW: number;
  cardInner: number;
  titleFont: number;
  // Navigation
  linksShown: boolean;
  toggleShown: boolean;
  rows: number;
  greedyRows: number;
}

interface Measured {
  comp: Comp;
  innerWidth: number;
  innerHeight: number;
  pageMQ: boolean;
  pageCols: string;
  slots: SlotM[];
}

function px(v: string) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

/** Zeilen der Links nachrechnen: der Reihe nach füllen, bis das nächste nicht mehr passt (wie flex-wrap) */
function greedyLines(widths: number[], inner: number, gap: number) {
  let lines = 0;
  let used = -1;
  for (const w of widths) {
    if (used < 0 || used + gap + w > inner + 0.01) {
      lines += 1;
      used = w;
    } else used += gap + w;
  }
  return lines;
}

function measureDoc(doc: Document, comp: Comp): Measured | null {
  const win = doc.defaultView;
  if (!win) return null;
  // Layout der Lern-Seite aktualisieren, damit das iframe seine neue Breite hat
  win.frameElement?.getBoundingClientRect();
  const page = doc.querySelector<HTMLElement>('.page');
  const slotEls = [...doc.querySelectorAll<HTMLElement>('.slot')];
  if (!page || slotEls.length !== 3) return null;
  const cs = (el: Element) => win.getComputedStyle(el);
  const slots: SlotM[] = [];
  for (const slot of slotEls) {
    const probe = slot.querySelector('.probe');
    const compEl = slot.querySelector(comp === 'card' ? '.card' : '.nav');
    if (!probe || !compEl) return null;
    const sc = cs(slot);
    const pc = cs(probe);
    const sr = slot.getBoundingClientRect();
    const cr = compEl.getBoundingClientRect();
    const m: SlotM = {
      width: px(sc.width),
      height: sr.height,
      slotType: sc.getPropertyValue('container-type') || 'normal',
      slotName: sc.getPropertyValue('container-name') || 'none',
      compType: cs(compEl).getPropertyValue('container-type') || 'normal',
      cqi: px(pc.columnGap) / 100,
      cqb: px(pc.rowGap) / 100,
      svw: px(pc.textIndent) / 100,
      overflow: Math.max(0, cr.bottom - sr.bottom),
      dir: '',
      wrap: '',
      beside: false,
      bodyW: 0,
      cardInner: 0,
      titleFont: 0,
      linksShown: false,
      toggleShown: false,
      rows: 0,
      greedyRows: 0,
    };
    if (comp === 'card') {
      const media = compEl.querySelector('.card__media');
      const body = compEl.querySelector('.card__body');
      const title = compEl.querySelector('.card__title');
      if (!media || !body || !title) return null;
      const cc = cs(compEl);
      const mr = media.getBoundingClientRect();
      const br = body.getBoundingClientRect();
      m.dir = cc.flexDirection;
      m.wrap = cc.flexWrap;
      // Geometrie entscheidet: Text beginnt rechts vom Bild und oberhalb seines unteren Rands
      m.beside = br.left >= mr.right - 1 && br.top < mr.bottom - 1;
      m.bodyW = br.width;
      m.cardInner = px(cc.width);
      m.titleFont = px(cs(title).fontSize);
    } else {
      const links = compEl.querySelector<HTMLElement>('.nav__links');
      const toggle = compEl.querySelector('.nav__toggle');
      if (!links || !toggle) return null;
      const lc = cs(links);
      m.linksShown = lc.display !== 'none';
      m.toggleShown = cs(toggle).display !== 'none';
      if (m.linksShown) {
        const items = [...links.children];
        const rects = items.map((li) => li.getBoundingClientRect());
        m.rows = new Set(rects.map((r) => Math.round(r.top))).size;
        m.greedyRows = greedyLines(
          rects.map((r) => r.width),
          px(lc.width),
          px(lc.columnGap),
        );
      }
    }
    slots.push(m);
  }
  return {
    comp,
    innerWidth: win.innerWidth,
    innerHeight: win.innerHeight,
    pageMQ: win.matchMedia(`(width >= ${PAGE_BP}px)`).matches,
    pageCols: cs(page).gridTemplateColumns,
    slots,
  };
}

/* ---------- Erwartung ---------- */

type Variant = 'row' | 'stack' | 'links' | 'menu' | 'mixed';

const VARIANT_TEXT: Record<Variant, string> = {
  row: 'Bild neben Text',
  stack: 'Bild über Text',
  links: 'Links sichtbar',
  menu: 'Menü-Button',
  mixed: 'Links und Button gemischt',
};

interface Expect {
  variant: Variant;
  /** Begründung, z.B. „Slot 297,6 < 420“ */
  why: string;
  cqiProbe: number;
  cqiProbeSrc: string;
  cqbProbe: number;
  cqbProbeSrc: string;
  titleFont: number;
  titleSrc: string;
}

function expectFor(s: State, m: Measured, sl: SlotM): Expect {
  const vw = m.innerWidth / 100;
  const vh = m.innerHeight / 100;
  const slotIsContainer = s.version === 'container' && s.ctype !== 'self';
  const isSize = s.version === 'container' && s.ctype === 'size';
  const yes = s.comp === 'card' ? 'row' : 'links';
  const no = s.comp === 'card' ? 'stack' : 'menu';
  let variant: Variant;
  let why: string;
  if (s.version === 'media') {
    const on = m.innerWidth >= PAGE_BP;
    variant = on ? yes : no;
    why = `Viewport ${fmt(m.innerWidth)} ${on ? '≥' : '<'} ${PAGE_BP}`;
  } else if (s.version === 'container') {
    if (s.ctype === 'self') {
      variant = no;
      why = 'kein Container unter den Vorfahren';
    } else {
      const on = sl.width >= CQ_BP;
      variant = on ? yes : no;
      why = `Slot ${fmt(sl.width)} ${on ? '≥' : '<'} ${CQ_BP}`;
    }
  } else if (s.comp === 'card') {
    const on = INTRINSIC_MIN <= sl.cardInner + 0.01;
    variant = on ? 'row' : 'stack';
    why = `${MEDIA_BASIS} + ${GAP} + ${BODY_BASIS} = ${INTRINSIC_MIN} ${on ? '≤' : '>'} Karte innen ${fmt(sl.cardInner)}`;
  } else {
    variant = 'links';
    why = 'keine Query, der Button ist immer aus';
  }

  const cqiProbe = slotIsContainer ? sl.width / 100 : vw;
  const cqiProbeSrc = slotIsContainer ? 'Slot-Breite / 100' : 'kein Container: 1svw';
  const cqbProbe = isSize ? sl.height / 100 : vh;
  const cqbProbeSrc = isSize ? 'Slot-Höhe / 100' : slotIsContainer ? 'inline-size zählt nicht für cqb: 1svh' : 'kein Container: 1svh';

  let titleFont = 0;
  let titleSrc = '';
  if (s.comp === 'card') {
    if (s.version === 'media') {
      titleFont = clampN(16, 9.6 + vw, 24);
      titleSrc = `clamp(16, 9,6 + ${fmt(vw)}, 24) mit 1vw = ${fmt(vw)}px`;
    } else {
      const unit = slotIsContainer ? sl.width / 100 : s.version === 'container' ? sl.cardInner / 100 : vw;
      const src = slotIsContainer ? 'Slot' : s.version === 'container' ? 'Karte selbst' : 'Rückfall 1svw';
      titleFont = clampN(16, 9.6 + 2.5 * unit, 24);
      titleSrc = `1cqi = ${fmt(unit)}px (${src})`;
    }
  }
  return { variant, why, cqiProbe, cqiProbeSrc, cqbProbe, cqbProbeSrc, titleFont, titleSrc };
}

function measuredVariant(comp: Comp, sl: SlotM): Variant {
  if (comp === 'card') return sl.beside ? 'row' : 'stack';
  if (sl.linksShown && !sl.toggleShown) return 'links';
  if (sl.toggleShown && !sl.linksShown) return 'menu';
  return 'mixed';
}

/* ---------- Komponente ---------- */

/** Playground: dieselbe Komponente in drei Slots, gesteuert per Media Query, Container Query oder intrinsisch */
export default function ResponsiveComponentsPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const [stageW, setStageW] = useState(0);
  const [frameH, setFrameH] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<Document | null>(null);
  const compRef = useRef<Comp>(s.comp);
  compRef.current = s.comp;

  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const html = buildHtml(s.comp);
  const css = buildCss(s);
  const scale = stageW > 0 ? Math.min(1, stageW / s.width) : 1;

  const measureStage = useCallback(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    setStageW(stage.clientWidth);
    setFrameH(inner.offsetHeight);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    const ro = new ResizeObserver(measureStage);
    ro.observe(stage);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [measureStage]);

  const measure = useCallback((doc: Document) => {
    const res = measureDoc(doc, compRef.current);
    if (res) setM(res);
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      measure(doc);
    },
    [measure],
  );

  // Nach jeder Änderung nachmessen: Das iframe bekommt seine neue Breite erst im nächsten Layout.
  useEffect(() => {
    const timers = [60, 250].map((ms) =>
      window.setTimeout(() => {
        measureStage();
        if (docRef.current) measure(docRef.current);
      }, ms),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [s.width, css, html, measure, measureStage]);

  const valid = m !== null && m.comp === s.comp && m.slots.length === 3;
  const exps = valid ? m.slots.map((sl) => expectFor(s, m, sl)) : [];
  const variants = valid ? m.slots.map((sl) => measuredVariant(s.comp, sl)) : [];
  const distinct = new Set(variants).size;

  const computed: ComputedValue[] = valid
    ? [
        {
          label: 'Viewport im iframe',
          value: `${fmt(m.innerWidth)}px`,
          hint:
            m.innerWidth === s.width
              ? `innerWidth. (width >= ${PAGE_BP}px) ${m.pageMQ ? 'greift' : 'greift nicht'} (matchMedia)`
              : `Hinweis: eingestellt sind ${s.width}px, im iframe kommen ${fmt(m.innerWidth)}px an.`,
        },
        {
          label: 'Seitenlayout (.page)',
          value: m.pageCols.trim().split(/\s+/).length === 1 ? '1 Spalte' : '3 Spalten',
          hint: `grid-template-columns: ${m.pageCols}`,
        },
        {
          label: 'Varianten in den drei Slots',
          value: distinct === 1 ? 'überall gleich' : `${distinct} verschiedene`,
          hint: variants.map((v, i) => `${SLOTS[i].name}: ${VARIANT_TEXT[v]}`).join(' · '),
        },
      ]
    : [];

  return (
    <Playground
      title="Eine Komponente, drei Slots"
      task={
        <p>
          Dieselbe {s.comp === 'card' ? 'Karte' : 'Navigation'} steht in einer schmalen Seitenleiste, einer mittleren Spalte
          und im breiten Hauptbereich. Schalte zwischen Media Query, Container Query und intrinsischem Layout um und zieh die
          Breite der Vorschau. Unter der Vorschau steht für jeden Slot, was der Browser misst und was die Regel erwarten lässt.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Komponente"
            value={s.comp}
            options={[
              { value: 'card', label: 'Karte' },
              { value: 'nav', label: 'Navigation' },
            ]}
            onChange={set('comp')}
          />
          <Segmented
            label="Gesteuert durch"
            value={s.version}
            options={[
              { value: 'media', label: 'Media Query' },
              { value: 'container', label: 'Container Query' },
              { value: 'intrinsic', label: 'Intrinsisch' },
            ]}
            onChange={set('version')}
          />
          {s.version === 'container' && (
            <Select
              label="Wo ist der Container?"
              value={s.ctype}
              options={[
                { value: 'inline', label: 'Slot, container-type: inline-size' },
                { value: 'size', label: 'Slot, container-type: size (Falle)' },
                { value: 'self', label: 'Komponente selbst (Falle)' },
              ]}
              onChange={set('ctype')}
            />
          )}
          <Slider label="Breite der Vorschau" value={s.width} min={MIN_W} max={MAX_W} step={10} unit="px" onChange={set('width')} />
        </>
      }
      previewLabel={`Vorschau: iframe ${s.width}px breit`}
      preview={
        <div ref={stageRef} className="rk-stage">
          <div className="rk-scaler" style={{ height: frameH > 0 ? frameH * scale : undefined }}>
            <div ref={innerRef} className="rk-inner" style={{ width: `${s.width}px`, transform: scale < 1 ? `scale(${scale})` : undefined }}>
              <LivePreview
                title="Vorschau: dieselbe Komponente in drei Slots"
                html={html}
                css={`${MEASURE_CSS}\n${VISUAL_CSS}\n${css}`}
                minHeight={s.version === 'container' && s.ctype === 'size' ? 320 : 160}
                onRender={onRender}
              />
            </div>
          </div>
          {scale < 1 && (
            <p className="rk-scale-note">
              Auf {Math.round(scale * 100)} % verkleinert angezeigt. Das iframe ist trotzdem {s.width}px breit.
            </p>
          )}
        </div>
      }
      aside={valid ? <SlotTable s={s} m={m} exps={exps} variants={variants} /> : null}
      computed={computed}
      result={valid ? <Explain s={s} m={m} exps={exps} variants={variants} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Gemessen im iframe: <code>getComputedStyle</code> (Breite des Slots, <code>container-type</code>,{' '}
          <code>flex-direction</code>, <code>font-size</code>, <code>display</code>), <code>getBoundingClientRect</code>{' '}
          (liegt der Text neben dem Bild, Zeilen der Links) und <code>matchMedia</code>. Die Einheiten liest ein unsichtbarer
          Messfühler in jedem Slot: <code>column-gap: 100cqi</code>, <code>row-gap: 100cqb</code> und{' '}
          <code>text-indent: 100svw</code>, als Pixel zurückgegeben. Die Erwartung rechnet die Demo selbst aus der Regel und
          den gemessenen Breiten. Ist die Bühne schmaler als das iframe, wird es mit <code>transform: scale()</code>{' '}
          verkleinert. Das ändert den Viewport im iframe nicht. Farben, Rahmen und die Abstände der Links stehen nicht im
          gezeigten Code.
        </>
      }
    />
  );
}

/* ---------- Tabelle je Slot ---------- */

function Check({ ok }: { ok: boolean }) {
  return (
    <span className="rk-check" data-ok={ok}>
      {ok ? 'passt' : 'Abweichung'}
    </span>
  );
}

function SlotTable({ s, m, exps, variants }: { s: State; m: Measured; exps: Expect[]; variants: Variant[] }) {
  const isCard = s.comp === 'card';
  return (
    <div className="pg-diagram rk-wrap" tabIndex={0} role="region" aria-label="Messwerte je Slot, waagerecht scrollbar">
      <table className="rk-table">
        <caption>Gemessen im iframe, je Slot. „Erwartet“ rechnet die Demo aus der Regel.</caption>
        <thead>
          <tr>
            <th scope="col">Wert</th>
            {SLOTS.map((sl) => (
              <th key={sl.key} scope="col">
                {sl.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Breite des Slots (Content Box)</th>
            {m.slots.map((sl, i) => (
              <td key={i}>{fmt(sl.width)}px</td>
            ))}
          </tr>
          <tr>
            <th scope="row">container-type am Slot</th>
            {m.slots.map((sl, i) => (
              <td key={i}>
                {sl.slotType}
                {sl.slotName !== 'none' ? ` (Name ${sl.slotName})` : ''}
                {sl.compType !== 'normal' ? <span className="rk-sub">Komponente: {sl.compType}</span> : null}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Variante gemessen</th>
            {m.slots.map((sl, i) => (
              <td key={i}>
                <strong>{VARIANT_TEXT[variants[i]]}</strong>
                <span className="rk-sub">
                  {isCard
                    ? `flex-direction: ${sl.dir}${sl.wrap !== 'nowrap' ? `, ${sl.wrap}` : ''}`
                    : `Links: ${sl.linksShown ? 'sichtbar' : 'display: none'}, Button: ${sl.toggleShown ? 'sichtbar' : 'display: none'}`}
                </span>
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">Variante erwartet</th>
            {exps.map((e, i) => (
              <td key={i}>
                {VARIANT_TEXT[e.variant]}
                <span className="rk-sub">{e.why}</span>
                <Check ok={e.variant === variants[i]} />
              </td>
            ))}
          </tr>
          {isCard ? (
            <tr>
              <th scope="row">Breite der Textspalte</th>
              {m.slots.map((sl, i) => (
                <td key={i} className={variants[i] === 'row' && sl.bodyW < 160 ? 'rk-bad' : undefined}>
                  {fmt(sl.bodyW)}px
                  {variants[i] === 'row' && sl.bodyW < 160 ? <span className="rk-sub">zu eng</span> : null}
                </td>
              ))}
            </tr>
          ) : (
            <tr>
              <th scope="row">Zeilen der Links</th>
              {m.slots.map((sl, i) => (
                <td key={i}>
                  {sl.linksShown ? (
                    <>
                      {sl.rows}
                      <span className="rk-sub">nachgerechnet: {sl.greedyRows}</span>
                      <Check ok={sl.rows === sl.greedyRows} />
                    </>
                  ) : (
                    '–'
                  )}
                </td>
              ))}
            </tr>
          )}
          <tr>
            <th scope="row">1cqi im Slot</th>
            {m.slots.map((sl, i) => (
              <td key={i}>
                {fmt(sl.cqi)}px
                <span className="rk-sub">{exps[i].cqiProbeSrc}</span>
                <Check ok={close(sl.cqi, exps[i].cqiProbe, 0.02)} />
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row">1cqb im Slot</th>
            {m.slots.map((sl, i) => (
              <td key={i}>
                {fmt(sl.cqb)}px
                <span className="rk-sub">{exps[i].cqbProbeSrc}</span>
                <Check ok={close(sl.cqb, exps[i].cqbProbe, 0.02)} />
              </td>
            ))}
          </tr>
          {isCard && (
            <tr>
              <th scope="row">font-size des Titels</th>
              {m.slots.map((sl, i) => (
                <td key={i}>
                  {fmt(sl.titleFont)}px
                  <span className="rk-sub">{exps[i].titleSrc}</span>
                  <Check ok={close(sl.titleFont, exps[i].titleFont)} />
                </td>
              ))}
            </tr>
          )}
          <tr>
            <th scope="row">Höhe des Slots</th>
            {m.slots.map((sl, i) => (
              <td key={i} className={sl.overflow > 1 ? 'rk-bad' : undefined}>
                {fmt(sl.height)}px
                {sl.overflow > 1 ? <span className="rk-sub">Inhalt ragt {fmt(sl.overflow)}px heraus</span> : null}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({ s, m, exps, variants }: { s: State; m: Measured; exps: Expect[]; variants: Variant[] }) {
  const parts: ReactNode[] = [];
  const isCard = s.comp === 'card';
  const widths = m.slots.map((sl) => `${fmt(sl.width)}px`).join(', ');
  const squeezed = isCard ? m.slots.filter((sl, i) => variants[i] === 'row' && sl.bodyW < 160).length : 0;
  const wasted = isCard ? m.slots.filter((sl, i) => variants[i] === 'stack' && sl.width >= CQ_BP).length : 0;
  const mismatch = exps.some((e, i) => e.variant !== variants[i]);
  const unitMismatch = m.slots.some((sl, i) => !close(sl.cqi, exps[i].cqiProbe, 0.02) || !close(sl.cqb, exps[i].cqbProbe, 0.02));
  const fontMismatch = isCard && m.slots.some((sl, i) => !close(sl.titleFont, exps[i].titleFont));

  if (s.version === 'media') {
    parts.push(
      <p key="mq">
        Die Media Query fragt den <strong>Viewport</strong>: {fmt(m.innerWidth)}px. Sie {m.pageMQ ? 'greift' : 'greift nicht'}, und
        zwar für alle drei Slots gleich. Ergebnis: überall <strong>{VARIANT_TEXT[variants[0]]}</strong>, obwohl die Slots{' '}
        {widths} breit sind.
      </p>,
    );
    if (squeezed > 0)
      parts.push(
        <p key="sq">
          In {squeezed === 1 ? 'einem Slot' : `${squeezed} Slots`} bleibt dem Text weniger als 160px. Die Karte weiß nicht, dass
          sie in der Seitenleiste steht.
        </p>,
      );
    if (wasted > 0)
      parts.push(
        <p key="wa">
          Umgekehrt: Unter {PAGE_BP}px stapelt die Seite die Slots, jeder ist {fmt(m.slots[0].width)}px breit. Platz für Bild
          und Text nebeneinander wäre da, aber der Viewport ist „schmal“.
        </p>,
      );
    parts.push(
      <p key="mq2">
        Richtig eingesetzt ist die Media Query hier nur beim <strong>Seitenlayout</strong> (<code>.page</code>): Ob es eine
        Seitenleiste gibt, hängt wirklich am Viewport.
      </p>,
    );
  } else if (s.version === 'container' && s.ctype === 'self') {
    parts.push(
      <p key="self">
        Die {isCard ? 'Karte' : 'Navigation'} ist selbst Container (<code>container-type: {m.slots[0].compType}</code>). Die
        Regel in <code>@container {isCard ? 'card' : 'nav'} (…)</code> stylt aber{' '}
        <code>{isCard ? '.card' : '.nav'}</code> selbst. Der Container eines Elements wird nur unter seinen{' '}
        <strong>Vorfahren</strong> gesucht. Dort gibt es keinen Container mit diesem Namen, die Abfrage ist „unknown“ und greift
        nie. Ergebnis: überall {VARIANT_TEXT[variants[0]]}.
      </p>,
    );
    parts.push(
      isCard ? (
        <p key="self2">
          Für den Titel ist die Karte dagegen ein Vorfahre: <code>cqi</code> im Titel bezieht sich auf die Karte (
          {exps.map((e) => e.titleSrc.split(' (')[0]).join(', ')}). Der Messfühler im Slot liegt außerhalb der Karte und fällt
          auf <code>svw</code> zurück.
        </p>
      ) : (
        <p key="self2">
          Die Tokens <code>--nav-links</code> und <code>--nav-toggle</code> sitzen auf <code>.nav</code>, also genau auf dem
          Container. Würde die Regel <code>.nav__links</code> direkt stylen, wäre sie ein Nachfahre und die Abfrage würde
          greifen.
        </p>
      ),
    );
  } else if (s.version === 'container') {
    parts.push(
      <p key="cq">
        Jeder Slot ist ein Container. Die {isCard ? 'Karte' : 'Navigation'} fragt <strong>ihren</strong> Slot: Ab {CQ_BP}px
        Content Box gilt die breite Variante. Bei {widths} ergibt das{' '}
        {variants.map((v, i) => `${SLOTS[i].name}: ${VARIANT_TEXT[v]}`).join(', ')}.{' '}
        {new Set(variants).size > 1
          ? 'Gleicher Viewport, verschiedene Layouts.'
          : 'Gerade haben alle Slots dieselbe Variante. Ändere die Breite, bis sie sich unterscheiden.'}
      </p>,
    );
    if (isCard)
      parts.push(
        <p key="tok">
          Die Abfrage ändert nur die Tokens <code>--card-dir</code> und <code>--card-media</code>. Die Karte liest sie mit{' '}
          <code>var()</code>. Der Titel nutzt <code>cqi</code> und wächst mit seinem Slot:{' '}
          {m.slots.map((sl) => `${fmt(sl.titleFont)}px`).join(', ')}.
        </p>,
      );
    if (s.ctype === 'size') {
      const collapsed = m.slots.filter((sl) => sl.height < 1).length;
      parts.push(
        <p key="size">
          <strong>Falle:</strong> <code>container-type: size</code> schaltet Size Containment in beiden Achsen ein. Die Höhe der
          Slots hängt nicht mehr vom Inhalt ab. {collapsed > 0 ? `${collapsed} von 3 Slots sind 0px hoch,` : 'Die Slots haben keine eigene Höhe,'}{' '}
          der Inhalt ragt heraus und überlappt. Dafür ist <code>cqb</code> jetzt die Höhe des Slots ({fmt(m.slots[0].cqb)}px).
          Mit <code>inline-size</code> fällt <code>cqb</code> dagegen auf <code>svh</code> zurück.
        </p>,
      );
    }
  } else {
    parts.push(
      isCard ? (
        <p key="in">
          Keine Query: Die Karte bricht mit <code>flex-wrap</code> von selbst um, sobald {MEDIA_BASIS} + {GAP} + {BODY_BASIS} ={' '}
          {INTRINSIC_MIN}px nicht mehr in ihre Content Box passen. Dann steht das Bild allein in der ersten Flex-Zeile und
          wächst auf die volle Breite. Das reagiert wie eine Container Query auf den Platz, braucht aber keinen Container.
        </p>
      ) : (
        <p key="in">
          Keine Query: Die Links brechen mit <code>flex-wrap</code> um, sobald sie nicht mehr in eine Zeile passen.{' '}
          {m.slots.some((sl) => sl.rows > 1)
            ? `Zeilen gerade: ${m.slots.map((sl, i) => `${SLOTS[i].name} ${sl.rows}`).join(', ')}.`
            : 'Gerade passen sie überall in eine Zeile. Zieh die Vorschau auf 760 bis 1000px.'}{' '}
          Ein Menü-Button lässt sich so nicht einblenden: Dafür brauchst du eine Bedingung, also eine Query.
        </p>
      ),
    );
    if (isCard)
      parts.push(
        <p key="in2">
          Der Titel nutzt <code>2.5cqi</code>, aber kein Vorfahre ist Container. Laut Spezifikation gilt dann die kleine
          Viewport-Einheit: 1cqi = 1svw = {fmt(m.slots[0].svw)}px. Deshalb ist der Titel in allen Slots{' '}
          {fmt(m.slots[0].titleFont)}px groß.
        </p>,
      );
  }

  if (mismatch || unitMismatch || fontMismatch) {
    parts.push(
      <p key="mm" className="rk-warn">
        <strong>Hinweis:</strong> Mindestens ein Messwert weicht von der eigenen Rechnung ab (in der Tabelle als „Abweichung“
        markiert). Maßgeblich ist der Browser. Mögliche Ursache: gerundete Breiten beim Verkleinern oder eine andere
        Schriftbreite.
      </p>,
    );
  }
  return <>{parts}</>;
}
