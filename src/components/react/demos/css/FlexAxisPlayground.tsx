'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/flex-axis.css';

type Dir = 'row' | 'row-reverse' | 'column' | 'column-reverse';
type Wm = 'horizontal-tb' | 'vertical-rl';
type Jc = 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly' | 'start' | 'end';
type Ai = 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
type As = 'auto' | Ai;
type AutoM = 'none' | 'left' | 'top' | 'all';
type Content = 'var' | 'eq';

const START = {
  content: 'var' as Content,
  dir: 'row' as Dir,
  wm: 'horizontal-tb' as Wm,
  jc: 'flex-start' as Jc,
  ai: 'stretch' as Ai,
  as: 'auto' as As,
  autoM: 'none' as AutoM,
  gap: 8,
  fixed: false,
  order: 0,
};
type State = typeof START;

const DIRS: { value: Dir; label: string }[] = [
  { value: 'row', label: 'row (Standard)' },
  { value: 'row-reverse', label: 'row-reverse' },
  { value: 'column', label: 'column' },
  { value: 'column-reverse', label: 'column-reverse' },
];
const JCS: { value: Jc; label: string }[] = [
  { value: 'flex-start', label: 'flex-start' },
  { value: 'center', label: 'center' },
  { value: 'flex-end', label: 'flex-end' },
  { value: 'space-between', label: 'space-between' },
  { value: 'space-around', label: 'space-around' },
  { value: 'space-evenly', label: 'space-evenly' },
  { value: 'start', label: 'start (Schreibrichtung)' },
  { value: 'end', label: 'end (Schreibrichtung)' },
];
const AIS: { value: Ai; label: string }[] = [
  { value: 'stretch', label: 'stretch (wie Standard normal)' },
  { value: 'flex-start', label: 'flex-start' },
  { value: 'center', label: 'center' },
  { value: 'flex-end', label: 'flex-end' },
  { value: 'baseline', label: 'baseline' },
];
const ASS: { value: As; label: string }[] = [{ value: 'auto', label: 'auto (übernimmt align-items)' }, ...AIS.map((o) => ({ value: o.value, label: o.value }))];
const AUTOMS: { value: AutoM; label: string }[] = [
  { value: 'none', label: 'keine' },
  { value: 'left', label: 'margin-left: auto' },
  { value: 'top', label: 'margin-top: auto' },
  { value: 'all', label: 'margin: auto' },
];
const AUTO_CSS: Record<Exclude<AutoM, 'none'>, string> = { left: 'margin-left: auto', top: 'margin-top: auto', all: 'margin: auto' };

const LABELS: Record<Content, string[]> = {
  var: ['1 Start', '2 Mitte', '3 Zwei<br>Zeilen'],
  eq: ['1 Start', '2 Mitte', '3 Drei'],
};

// Nur zur Darstellung. Steht nicht im gezeigten Code. Rechts und unten ist Platz für die Achsenpfeile.
const VISUAL_CSS = `html{overflow-y:hidden}
body{padding:10px 34px 44px 8px}
.container{border:2px dashed #b9a5c4;background:#faf7fb}
.item{padding:6px 8px;border:2px solid #4f8fcf;border-radius:6px;background:#bfe0ff;color:#1e1226;text-decoration:none;line-height:1.3}
.item:focus-visible{outline:3px solid #c21366;outline-offset:2px}
.var .item-1{font-size:14px}
.var .item-2{font-size:20px;background:#c8efdc;border-color:#3f9a6f}
.var .item-3{padding-top:24px}
.item-1{background:#fde7c8;border-color:#c98a2e}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

interface Axis {
  /** true: waagerecht (x), false: senkrecht (y) */
  h: boolean;
  /** 1: nach rechts bzw. unten, -1: nach links bzw. oben */
  s: 1 | -1;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface ItemM {
  /** 0-basiert, DOM-Reihenfolge */
  i: number;
  order: number;
  /** Border Box im Koordinatensystem des iframes */
  r: Box;
  /** Abstand von main-start bis zum Item (Hauptachse) */
  ms: number;
  mainSize: number;
  /** Abstand von der linken bzw. oberen Innenkante (Querachse, physisch) */
  crossOff: number;
  crossSize: number;
  /** Gemessene (benutzte) Margins */
  m: { l: number; r: number; t: number; b: number };
}
interface Measured {
  border: Box;
  content: Box;
  main: Axis;
  /** null: nicht messbar (kein Spielraum in der Querachse) */
  cross: Axis | null;
  innerMain: number;
  innerCross: number;
  gap: number;
  items: ItemM[];
  /** DOM-Indizes in sichtbarer Reihenfolge (Leserichtung) */
  visual: number[];
  free: number;
}

/** Erwartete Achsen laut Spezifikation, aus flex-direction und writing-mode (ltr) */
function modelAxes(dir: Dir, wm: Wm): { main: Axis; cross: Axis } {
  const inline: Axis = wm === 'horizontal-tb' ? { h: true, s: 1 } : { h: false, s: 1 };
  const block: Axis = wm === 'horizontal-tb' ? { h: false, s: 1 } : { h: true, s: -1 };
  const neg = (a: Axis): Axis => ({ h: a.h, s: a.s === 1 ? -1 : 1 });
  const isRow = dir.startsWith('row');
  const base = isRow ? inline : block;
  return { main: dir.endsWith('reverse') ? neg(base) : base, cross: isRow ? block : inline };
}
const sameAxis = (a: Axis, b: Axis) => a.h === b.h && a.s === b.s;
const axisText = (a: Axis) => (a.h ? (a.s === 1 ? 'von links nach rechts' : 'von rechts nach links') : a.s === 1 ? 'von oben nach unten' : 'von unten nach oben');
const axisArrow = (a: Axis) => (a.h ? (a.s === 1 ? '→' : '←') : a.s === 1 ? '↓' : '↑');

/** Playground: Haupt- und Querachse, justify-content, align-items, gap und order. Der Browser misst live. */
export default function FlexAxisPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const vertical = s.wm === 'vertical-rl';
  const containerLines = [
    '  display: flex;',
    ...(vertical ? ['  writing-mode: vertical-rl;'] : []),
    `  flex-direction: ${s.dir};`,
    `  justify-content: ${s.jc};`,
    `  align-items: ${s.ai};`,
    `  gap: ${s.gap}px;`,
    ...(vertical ? ['  height: 280px; /* in vertical-rl die Inline-Größe */'] : []),
    ...(s.fixed ? [vertical ? '  width: 240px; /* in vertical-rl die Block-Größe */' : '  height: 220px;'] : []),
  ];
  const css = [
    `.container {\n${containerLines.join('\n')}\n}`,
    ...(s.order !== 0 ? [`.item-1 {\n  order: ${s.order};\n}`] : []),
    ...(s.as !== 'auto' ? [`.item-2 {\n  align-self: ${s.as};\n}`] : []),
    ...(s.autoM !== 'none' ? [`.item-3 {\n  ${AUTO_CSS[s.autoM]};\n}`] : []),
  ].join('\n');

  const labels = LABELS[s.content];
  const html = `<div class="container ${s.content}">${labels.map((l, i) => `<a class="item item-${i + 1}" href="#">${l}</a>`).join('')}</div>`;
  const shownHtml = `<div class="container">\n${labels.map((l, i) => `  <a class="item item-${i + 1}" href="…">${l}</a>`).join('\n')}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const cont = doc.querySelector<HTMLElement>('.container');
    const els = Array.from(doc.querySelectorAll<HTMLElement>('.item'));
    if (!win || !cont || els.length !== 3) return;
    const cs = win.getComputedStyle(cont);
    const px = (v: string) => parseFloat(v) || 0;
    const cr = cont.getBoundingClientRect();
    const border: Box = { x: cr.left, y: cr.top, w: cr.width, h: cr.height };
    const content: Box = {
      x: cr.left + px(cs.borderLeftWidth) + px(cs.paddingLeft),
      y: cr.top + px(cs.borderTopWidth) + px(cs.paddingTop),
      w: cr.width - px(cs.borderLeftWidth) - px(cs.borderRightWidth) - px(cs.paddingLeft) - px(cs.paddingRight),
      h: cr.height - px(cs.borderTopWidth) - px(cs.borderBottomWidth) - px(cs.paddingTop) - px(cs.paddingBottom),
    };

    const raw = els.map((el, i) => {
      const r = el.getBoundingClientRect();
      const ics = win.getComputedStyle(el);
      return {
        i,
        order: parseInt(ics.order, 10) || 0,
        r: { x: r.left, y: r.top, w: r.width, h: r.height },
        m: { l: px(ics.marginLeft), r: px(ics.marginRight), t: px(ics.marginTop), b: px(ics.marginBottom) },
      };
    });

    const seq = [...raw].sort((a, b) => a.order - b.order || a.i - b.i);
    // 1. Querachse per Probe: Item 1 wird kurz ohne Ausdehnung einmal mit flex-start, einmal mit flex-end
    //    ausgerichtet. Es bewegt sich dabei nur entlang der Querachse. Die Änderung wird sofort zurückgenommen,
    //    bevor der Browser zeichnet.
    const probe = els[0];
    const saved = probe.getAttribute('style');
    probe.style.cssText = 'margin:0;width:0;height:0;min-width:0;min-height:0;align-self:flex-start';
    const pa = probe.getBoundingClientRect();
    probe.style.alignSelf = 'flex-end';
    const pb = probe.getBoundingClientRect();
    if (!saved) probe.removeAttribute('style');
    else probe.setAttribute('style', saved);
    const pdx = pb.left - pa.left;
    const pdy = pb.top - pa.top;
    const crossMeasured = Math.max(Math.abs(pdx), Math.abs(pdy)) >= 0.5;

    // 2. Hauptachse: senkrecht zur Querachse. Die Richtung ergibt sich aus der Lage der Items in order-Reihenfolge.
    //    Ist die Querachse nicht messbar: die Achse, auf der alle Nachbarn ohne Überlappung aufeinander folgen.
    const ordered = (h: boolean): 1 | -1 | 0 => {
      const lo = (b: Box) => (h ? b.x : b.y);
      const hi = (b: Box) => (h ? b.x + b.w : b.y + b.h);
      let dir: 1 | -1 | 0 = 0;
      for (let k = 0; k < seq.length - 1; k++) {
        const a = seq[k].r;
        const b = seq[k + 1].r;
        const d: 1 | -1 | 0 = lo(b) >= hi(a) - 0.5 ? 1 : hi(b) <= lo(a) + 0.5 ? -1 : 0;
        if (d === 0 || (dir !== 0 && d !== dir)) return 0;
        dir = d;
      }
      return dir;
    };
    const c = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    const dx = c(seq[seq.length - 1].r).x - c(seq[0].r).x;
    const dy = c(seq[seq.length - 1].r).y - c(seq[0].r).y;
    const signOn = (h: boolean): 1 | -1 => {
      const o = ordered(h);
      if (o !== 0) return o;
      return (h ? dx : dy) >= 0 ? 1 : -1;
    };
    let mainH: boolean;
    if (crossMeasured) mainH = Math.abs(pdy) > Math.abs(pdx);
    else {
      const ox = ordered(true);
      const oy = ordered(false);
      mainH = ox !== 0 && oy === 0 ? true : oy !== 0 && ox === 0 ? false : Math.abs(dx) >= Math.abs(dy);
    }
    const main: Axis = { h: mainH, s: signOn(mainH) };
    const cross: Axis | null = crossMeasured ? { h: !mainH, s: (mainH ? pdy : pdx) > 0 ? 1 : -1 } : null;

    // 3. Positionen entlang der Hauptachse, gemessen ab main-start
    const innerMain = main.h ? content.w : content.h;
    const innerCross = main.h ? content.h : content.w;
    const origin = main.s === 1 ? (main.h ? content.x : content.y) : main.h ? content.x + content.w : content.y + content.h;
    const sOf = (p: number) => (p - origin) * main.s;
    const items: ItemM[] = raw.map((it) => {
      const a = main.h ? it.r.x : it.r.y;
      const b = main.h ? it.r.x + it.r.w : it.r.y + it.r.h;
      return {
        ...it,
        ms: Math.min(sOf(a), sOf(b)),
        mainSize: main.h ? it.r.w : it.r.h,
        crossOff: main.h ? it.r.y - content.y : it.r.x - content.x,
        crossSize: main.h ? it.r.h : it.r.w,
      };
    });
    // Sichtbare Reihenfolge in Leserichtung: bei horizontal-tb von links nach rechts bzw. oben nach unten,
    // bei vertical-rl von oben nach unten bzw. rechts nach links
    const horizontalTb = cs.writingMode === 'horizontal-tb';
    const readKey = (it: ItemM) => (main.h ? (horizontalTb ? it.r.x : -it.r.x) : it.r.y);
    const visual = [...items].sort((a, b) => readKey(a) - readKey(b)).map((it) => it.i);
    // Abstand zwischen Items in der Hauptachse: column-gap bei row, row-gap bei column
    const isRow = main.h === horizontalTb;
    const gap = px(isRow ? cs.columnGap : cs.rowGap);
    const free = innerMain - items.reduce((sum, it) => sum + it.mainSize, 0) - gap * (items.length - 1);
    setM({ border, content, main, cross, innerMain, innerCross, gap, items, visual, free });
  }, []);

  const model = modelAxes(s.dir, s.wm);

  return (
    <Playground
      title="Haupt- und Querachse"
      task={
        <p>
          Stell zuerst <code>justify-content: center</code> und dann <code>align-items: center</code> ein. Welcher Regler bewegt die
          Items entlang der pinken Hauptachse, welcher entlang der blauen Querachse? Wechsle dann zu <code>column</code> und zu{' '}
          <code>vertical-rl</code>. Schalte die feste Größe ein und aus und beobachte den freien Platz (gelb).
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="flex-direction" value={s.dir} options={DIRS} onChange={set('dir')} />
          <Segmented
            label="writing-mode des Containers"
            value={s.wm}
            options={[
              { value: 'horizontal-tb', label: 'horizontal-tb' },
              { value: 'vertical-rl', label: 'vertical-rl' },
            ]}
            onChange={set('wm')}
          />
          <Select label="justify-content (Hauptachse)" value={s.jc} options={JCS} onChange={set('jc')} />
          <Select label="align-items (Querachse)" value={s.ai} options={AIS} onChange={set('ai')} />
          <Select label="align-self für Item 2" value={s.as} options={ASS} onChange={set('as')} />
          <Select label="Auto-Margin für Item 3" value={s.autoM} options={AUTOMS} onChange={set('autoM')} />
          <Slider label="gap" value={s.gap} min={0} max={32} step={4} unit="px" onChange={set('gap')} />
          <Slider label="order für Item 1" value={s.order} min={-1} max={3} onChange={set('order')} />
          <Toggle
            label={vertical ? 'Feste Breite (240px)' : 'Feste Höhe (220px)'}
            hint="Container größer als sein Inhalt in Block-Richtung"
            checked={s.fixed}
            onChange={set('fixed')}
          />
          <Segmented
            label="Inhalt der Items"
            value={s.content}
            options={[
              { value: 'var', label: 'unterschiedlich hoch' },
              { value: 'eq', label: 'gleich hoch' },
            ]}
            onChange={set('content')}
          />
        </>
      }
      preview={
        <div className="fa-stage">
          <LivePreview title="Vorschau: Flex-Container mit drei Items" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={180} onRender={onRender} />
          {m && <Overlay m={m} />}
        </div>
      }
      aside={
        <>
          <ul className="fa-legend" aria-label="Legende">
            <li>
              <span className="fa-swatch fa-swatch-main" aria-hidden="true" /> Hauptachse
            </li>
            <li>
              <span className="fa-swatch fa-swatch-cross" aria-hidden="true" /> Querachse
            </li>
            <li>
              <span className="fa-swatch fa-swatch-free" aria-hidden="true" /> freier Platz in der Hauptachse
            </li>
            <li>
              <span className="fa-swatch fa-swatch-gap" aria-hidden="true" /> gap
            </li>
            <li>
              <span className="fa-swatch fa-swatch-rect" aria-hidden="true" /> gemessene Border Box
            </li>
          </ul>
          {m && m.visual.some((v, i) => v !== i) && (
            <p className="fa-order-note" role="note">
              Sichtbare Reihenfolge: {m.visual.map((v) => v + 1).join(', ')}. DOM-, Vorlese- und Tab-Reihenfolge bleiben 1, 2, 3. Klick
              in die Vorschau und drück Tab: Der Fokus springt. Bei Links und Buttons kann das WCAG 1.3.2 (Bedeutungstragende Reihenfolge)
              und 2.4.3 (Fokus-Reihenfolge) verletzen.
            </p>
          )}
        </>
      }
      computed={m ? computedValues(m) : []}
      result={m ? <Explain s={s} m={m} model={model} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Alle Positionen misst dein Browser live (<code>getBoundingClientRect</code>, <code>getComputedStyle</code>). Die
          Querachse misst eine Probe: Item 1 wird kurz ohne Ausdehnung einmal mit <code>flex-start</code> und einmal mit{' '}
          <code>flex-end</code> ausgerichtet und sofort zurückgesetzt. Die Hauptachse steht senkrecht dazu, ihre Richtung ergibt sich
          aus der Lage der Items in <code>order</code>-Reihenfolge. Die Items haben unterschiedliche Schriftgrößen und Paddings (nicht im Code gezeigt), damit sie verschieden
          hoch sind. Farben, gestrichelter Rahmen und Pfeile dienen nur der Darstellung. Erwartete Werte rechnet die Seite mit einem
          vereinfachten Modell nach (eine Zeile, ltr).
        </>
      }
    />
  );
}

function computedValues(m: Measured): ComputedValue[] {
  const mainAuto = m.items[2];
  const out: ComputedValue[] = [
    { label: 'Hauptachse', value: `${axisArrow(m.main)} ${axisText(m.main)}`, hint: 'Richtung aus der Lage der Items in order-Reihenfolge' },
    {
      label: 'Querachse',
      value: m.cross ? `${axisArrow(m.cross)} ${axisText(m.cross)}` : 'nicht messbar',
      hint: 'Probe mit flex-start und flex-end',
    },
    { label: 'Container innen', value: `${fmt(m.innerMain)} × ${fmt(m.innerCross)}px`, hint: 'Hauptachse × Querachse (Content Box)' },
    {
      label: 'Freier Platz Hauptachse',
      value: `${fmt(m.free)}px`,
      hint: `innen minus Items minus ${m.items.length - 1} × gap (${fmt(m.gap)}px)`,
    },
    { label: 'Sichtbare Reihenfolge', value: m.visual.map((v) => v + 1).join(', '), hint: 'DOM-Reihenfolge: 1, 2, 3' },
  ];
  const absorbed = m.main.h ? mainAuto.m.l + mainAuto.m.r : mainAuto.m.t + mainAuto.m.b;
  if (absorbed > 0.5) out.push({ label: 'Margin von Item 3 (Hauptachse)', value: `${fmt(absorbed)}px`, hint: 'benutzter Wert, getComputedStyle' });
  for (const it of m.items) {
    out.push({
      label: `Item ${it.i + 1}`,
      value: `${fmt(it.r.w)} × ${fmt(it.r.h)}px`,
      hint: `Border Box bei x ${fmt(it.r.x - m.content.x)}, y ${fmt(it.r.y - m.content.y)} (ab Innenkante)`,
    });
  }
  return out;
}

/** SVG über der Vorschau: Achsenpfeile, gemessene Rechtecke und freier Platz. Nur Darstellung, deshalb aria-hidden. */
function Overlay({ m }: { m: Measured }) {
  const B = m.border;
  const C = m.content;
  const shapes: ReactNode[] = [];

  // Freier Platz und gap entlang der Hauptachse (in main-start-Koordinaten, dann zurück in Pixel)
  const sorted = [...m.items].sort((a, b) => a.ms - b.ms);
  const origin = m.main.s === 1 ? (m.main.h ? C.x : C.y) : m.main.h ? C.x + C.w : C.y + C.h;
  const seg = (s0: number, s1: number, kind: 'free' | 'gap', key: string) => {
    if (s1 - s0 < 0.5) return;
    const p0 = origin + m.main.s * s0;
    const p1 = origin + m.main.s * s1;
    const lo = Math.min(p0, p1);
    const len = Math.abs(p1 - p0);
    const r = m.main.h ? { x: lo, y: C.y, w: len, h: C.h } : { x: C.x, y: lo, w: C.w, h: len };
    shapes.push(
      <rect
        key={key}
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        fill={kind === 'free' ? 'url(#fa-hatch)' : 'rgba(140,119,153,0.35)'}
        stroke={kind === 'free' ? '#c79a1e' : 'none'}
        strokeWidth={1}
      />,
    );
  };
  seg(0, sorted[0].ms, 'free', 'lead');
  for (let k = 0; k < sorted.length - 1; k++) {
    const a = sorted[k].ms + sorted[k].mainSize;
    const b = sorted[k + 1].ms;
    const len = b - a;
    const g = Math.min(m.gap, Math.max(0, len));
    const side = (len - g) / 2;
    seg(a, a + side, 'free', `f${k}a`);
    seg(a + side, a + side + g, 'gap', `g${k}`);
    seg(a + side + g, b, 'free', `f${k}b`);
  }
  const last = sorted[sorted.length - 1];
  seg(last.ms + last.mainSize, m.innerMain, 'free', 'trail');

  // Gemessene Border Boxes
  for (const it of m.items) {
    shapes.push(
      <rect key={`r${it.i}`} x={it.r.x} y={it.r.y} width={it.r.w} height={it.r.h} fill="none" stroke="#5b4a63" strokeWidth={1.5} strokeDasharray="4 3" />,
    );
  }

  // Pfeile: waagerechte Achse unter dem Container, senkrechte rechts daneben
  const arrow = (a: Axis, color: string, label: string, id: string) => {
    if (a.h) {
      const y = B.y + B.h + 14;
      const [x1, x2] = a.s === 1 ? [B.x, B.x + B.w] : [B.x + B.w, B.x];
      return (
        <g key={id}>
          <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={3} markerEnd={`url(#${id})`} />
          <text x={B.x + B.w / 2} y={y + 18} textAnchor="middle" fontSize={13} fontWeight={700} fill={color} fontFamily="system-ui, sans-serif">
            {label}
          </text>
        </g>
      );
    }
    const x = B.x + B.w + 12;
    const [y1, y2] = a.s === 1 ? [B.y, B.y + B.h] : [B.y + B.h, B.y];
    const cy = B.y + B.h / 2;
    return (
      <g key={id}>
        <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={3} markerEnd={`url(#${id})`} />
        <text
          x={x + 13}
          y={cy}
          textAnchor="middle"
          fontSize={13}
          fontWeight={700}
          fill={color}
          fontFamily="system-ui, sans-serif"
          transform={`rotate(90 ${x + 13} ${cy})`}
        >
          {label}
        </text>
      </g>
    );
  };

  return (
    <svg className="fa-overlay" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="fa-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="rgba(255,244,209,0.75)" />
          <rect width="3" height="6" fill="rgba(246,196,83,0.75)" />
        </pattern>
        {[
          ['fa-main', '#c21366'],
          ['fa-cross', '#1f6fb8'],
        ].map(([id, color]) => (
          <marker key={id} id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={color} />
          </marker>
        ))}
      </defs>
      {shapes}
      {arrow(m.main, '#c21366', 'Hauptachse', 'fa-main')}
      {m.cross && arrow(m.cross, '#1f6fb8', 'Querachse', 'fa-cross')}
    </svg>
  );
}

/** Erwarteter Abstand vor dem ersten Item (ab main-start) laut Modell */
function expectedLead(jc: Jc, free: number, reversed: boolean, n: number): number {
  switch (jc) {
    case 'flex-start':
      return 0;
    case 'flex-end':
      return free;
    case 'center':
      return free / 2;
    case 'space-between':
      return 0;
    case 'space-around':
      return free / (2 * n);
    case 'space-evenly':
      return free / (n + 1);
    case 'start':
      return reversed ? free : 0;
    case 'end':
      return reversed ? 0 : free;
  }
}

function Explain({ s, m, model }: { s: State; m: Measured; model: { main: Axis; cross: Axis } }) {
  const parts: ReactNode[] = [];
  const isRow = s.dir.startsWith('row');
  const reversed = s.dir.endsWith('reverse');
  const vertical = s.wm === 'vertical-rl';
  const n = m.items.length;
  const crossName = m.main.h ? 'Höhe' : 'Breite';

  // 1. Achsen
  const why = isRow
    ? vertical
      ? 'row folgt der Inline-Richtung, also der Richtung, in der Text läuft. Bei vertical-rl läuft Text von oben nach unten, die Hauptachse steht also senkrecht.'
      : 'row folgt der Inline-Richtung, also der Richtung, in der Text läuft. Bei horizontal-tb (und ltr) ist das von links nach rechts.'
    : vertical
      ? 'column folgt der Block-Richtung, in der Zeilen aufeinander folgen. Bei vertical-rl ist das von rechts nach links.'
      : 'column folgt der Block-Richtung, in der Zeilen aufeinander folgen. Bei horizontal-tb ist das von oben nach unten.';
  parts.push(
    <p key="axes">
      <strong>Hauptachse {axisText(m.main)}</strong> (gemessen). {why}
      {reversed ? <> Das <code>-reverse</code> tauscht main-start und main-end.</> : null} Die Querachse steht senkrecht dazu
      {m.cross ? <> und läuft {axisText(m.cross)}</> : null}.
    </p>,
  );
  if (!sameAxis(m.main, model.main) || (m.cross && !sameAxis(m.cross, model.cross))) {
    parts.push(
      <p key="axes-diff">
        Hinweis: Die Messung weicht vom Modell ab (erwartet: Hauptachse {axisText(model.main)}, Querachse {axisText(model.cross)}).
      </p>,
    );
  }

  // 2. Hauptachse: freier Platz und justify-content
  const it3 = m.items[2];
  const mainAutoPx = m.main.h ? it3.m.l + it3.m.r : it3.m.t + it3.m.b;
  const mainAuto = s.autoM === 'all' || (s.autoM === 'left' && m.main.h) || (s.autoM === 'top' && !m.main.h);
  const usedSum = m.items.reduce((sum, it) => sum + it.mainSize, 0);
  const base = (
    <>
      Innen ist der Container in der Hauptachse {fmt(m.innerMain)}px groß. Die Items brauchen {fmt(usedSum)}px, dazu {n - 1} × gap ={' '}
      {fmt((n - 1) * m.gap)}px. Bleiben <strong>{fmt(Math.max(0, m.free))}px freier Platz</strong>.
    </>
  );
  if (m.free < -0.5) {
    parts.push(
      <p key="main">
        Innen ist der Container {fmt(m.innerMain)}px groß, die Items und gaps brauchen {fmt(m.innerMain - m.free)}px. Es fehlen{' '}
        {fmt(-m.free)}px: Die Items laufen über. <code>justify-content</code> hat nichts zu verteilen.
      </p>,
    );
  } else if (mainAuto && mainAutoPx > 0.5) {
    parts.push(
      <p key="main">
        {base} Item 3 hat eine auto-Margin in der Hauptachse. Laut Spezifikation bekommen auto-Margins den freien Platz{' '}
        <strong>vor</strong> <code>justify-content</code>. Sie schluckt {fmt(mainAutoPx)}px, für <code>justify-content: {s.jc}</code> bleibt
        nichts übrig.
      </p>,
    );
  } else if (m.free < 0.5) {
    parts.push(
      <p key="main">
        {base}{' '}
        {!isRow && !s.fixed
          ? 'Ohne feste Größe ist der Container in Block-Richtung genau so groß wie sein Inhalt. Deshalb hat justify-content hier nichts zu verteilen. Schalte die feste Größe ein.'
          : 'justify-content hat nichts zu verteilen.'}
      </p>,
    );
  } else {
    const lead = Math.min(...m.items.map((it) => it.ms));
    const expected = expectedLead(s.jc, m.free, reversed, n);
    const how: Record<Jc, ReactNode> = {
      'flex-start': <>Alle Items stehen an main-start, der ganze Platz liegt hinten.</>,
      'flex-end': <>Alle Items stehen an main-end, der ganze Platz liegt vorne.</>,
      center: <>Je die Hälfte ({fmt(m.free / 2)}px) liegt vor dem ersten und hinter dem letzten Item.</>,
      'space-between': <>Der Platz liegt nur zwischen den Items: je {fmt(m.free / (n - 1))}px zusätzlich zum gap.</>,
      'space-around': (
        <>
          Jedes Item bekommt auf beiden Seiten {fmt(m.free / (2 * n))}px. Zwischen zwei Items sind es also doppelt so viel wie am Rand.
        </>
      ),
      'space-evenly': <>Alle {n + 1} Abstände sind gleich: je {fmt(m.free / (n + 1))}px (zwischen den Items plus gap).</>,
      start: reversed ? (
        <>
          <code>start</code> richtet sich nach der Schreibrichtung, nicht nach <code>flex-direction</code>. Wegen <code>-reverse</code>{' '}
          liegt der Anfang der Schreibrichtung an main-end. Die Items landen dort, anders als bei <code>flex-start</code>.
        </>
      ) : (
        <>
          <code>start</code> richtet sich nach der Schreibrichtung. Ohne <code>-reverse</code> ist das dieselbe Seite wie main-start,
          also wie <code>flex-start</code>.
        </>
      ),
      end: reversed ? (
        <>
          <code>end</code> richtet sich nach der Schreibrichtung. Wegen <code>-reverse</code> liegt deren Ende an main-start. Die Items
          landen dort, anders als bei <code>flex-end</code>.
        </>
      ) : (
        <>
          <code>end</code> richtet sich nach der Schreibrichtung. Ohne <code>-reverse</code> ist das main-end, also wie{' '}
          <code>flex-end</code>.
        </>
      ),
    };
    parts.push(
      <p key="main">
        {base} <code>justify-content: {s.jc}</code> verteilt ihn: {how[s.jc]} Gemessen von main-start bis zum nächsten Item: {fmt(lead)}px.
        {!near(lead, expected) ? <> Hinweis: Das Modell erwartet {fmt(expected)}px.</> : null}
      </p>,
    );
  }

  // 3. Querachse
  const effAlign = (i: number): Ai => (i === 1 && s.as !== 'auto' ? s.as : s.ai);
  // auto-Margin von Item 3 in der Querachse: nur auf der linken bzw. oberen Seite oder auf beiden
  const crossAuto = s.autoM === 'all' || (s.autoM === 'left' && !m.main.h) || (s.autoM === 'top' && m.main.h);
  const crossAutoBoth = s.autoM === 'all';
  const crossSign = (m.cross ?? model.cross).s;
  // Woher die Größe der Flex-Zeile in der Querachse kommt (Dativ)
  const lineSource = isRow
    ? s.fixed
      ? `der festen ${crossName} des Containers`
      : 'dem größten Item'
    : vertical
      ? 'der festen Höhe des Containers (seine Inline-Größe)'
      : 'der Breite des Containers';
  const tallest = [...m.items].sort((a, b) => b.crossSize - a.crossSize)[0];
  const room = m.items.map((it) => m.innerCross - it.crossSize);
  const noRoom = room.every((r) => r < 0.5);
  const mismatches: string[] = [];
  for (const it of m.items) {
    const a = effAlign(it.i);
    const cf = m.innerCross - it.crossSize;
    let exp: number | null;
    if (it.i === 2 && crossAuto) {
      exp = crossAutoBoth ? cf / 2 : cf;
    } else if (a === 'baseline') exp = null;
    else if (a === 'center') exp = cf / 2;
    else if (a === 'flex-start') exp = crossSign === 1 ? 0 : cf;
    else if (a === 'flex-end') exp = crossSign === 1 ? cf : 0;
    else exp = 0;
    if (exp !== null && !near(it.crossOff, exp)) mismatches.push(`Item ${it.i + 1}`);
    if (a === 'stretch' && !(it.i === 2 && crossAuto) && !near(it.crossSize, m.innerCross)) {
      mismatches.push(`Item ${it.i + 1} (Größe)`);
    }
  }

  let cross: ReactNode;
  if (s.ai === 'stretch') {
    cross = (
      <>
        <code>align-items: stretch</code>: Die Items haben in der Querachse keine feste Größe (<code>auto</code>). Deshalb werden sie auf die
        Größe der Zeile gestreckt, {fmt(m.innerCross)}px. Diese Größe kommt hier von {lineSource}.
      </>
    );
  } else if (s.ai === 'baseline') {
    cross = isRow ? (
      <>
        <code>align-items: baseline</code>: Die Items werden so verschoben, dass ihre erste Textzeile auf einer gemeinsamen Grundlinie steht.
        {vertical ? null : s.content === 'var' ? (
          <> Item 3 mit großem <code>padding-top</code> und Item 2 mit großer Schrift schieben die anderen nach unten.</>
        ) : null}
      </>
    ) : (
      <>
        <code>align-items: baseline</code> bei <code>column</code>: Die Querachse ist hier die Inline-Richtung. Eine Grundlinie in dieser
        Richtung hat Text in der Zeile nicht. Laut Spezifikation leitet der Browser dann eine aus der Border Box ab. Sichtbar wirkt das
        meist wie <code>flex-start</code>.
      </>
    );
  } else if (noRoom) {
    cross = (
      <>
        <code>align-items: {s.ai}</code> bewirkt <strong>nichts Sichtbares</strong>: Die Zeile ist in der Querachse genau so groß wie die
        Items ({fmt(m.innerCross)}px). Kein Item hat Spielraum. Ohne feste {crossName} wird der Container nur so groß wie sein Inhalt.
        Erst wenn er größer ist (z.B. <code>min-height: 100vh</code> oder die feste Größe hier), gibt es Platz zum Ausrichten.
      </>
    );
  } else {
    cross = (
      <>
        <code>align-items: {s.ai}</code>: Die Zeile ist {fmt(m.innerCross)}px groß, das kommt von {lineSource}. Jedes Item hat so viel
        Spielraum, wie es kleiner ist: {m.items.map((it, k) => `Item ${it.i + 1}: ${fmt(Math.max(0, room[k]))}px`).join(', ')}.
        {!s.fixed && isRow ? (
          <>
            {' '}
            Item {tallest.i + 1} ist das größte und bestimmt die {crossName} der Zeile. Es kann sich nicht bewegen. Willst du alles in einem
            größeren Bereich ausrichten, braucht der Container selbst mehr {crossName}.
          </>
        ) : null}
      </>
    );
  }
  parts.push(<p key="cross">{cross}</p>);

  if (s.as !== 'auto') {
    parts.push(
      <p key="self">
        Item 2 hat <code>align-self: {s.as}</code>. Das überschreibt <code>align-items</code> nur für dieses Item. Ein{' '}
        <code>justify-self</code> gibt es in Flexbox nicht: In der Hauptachse werden alle Items als Gruppe verteilt.
      </p>,
    );
  }
  if (crossAuto) {
    parts.push(
      <p key="crossauto">
        Item 3 hat eine auto-Margin in der Querachse. Sie schluckt dort den Spielraum und schlägt <code>align-items</code>. Gestreckt wird
        es deshalb auch bei <code>stretch</code> nicht.
      </p>,
    );
  }
  if (mismatches.length > 0) {
    parts.push(<p key="cross-diff">Hinweis: Bei {mismatches.join(', ')} weicht die Messung in der Querachse vom vereinfachten Modell ab.</p>);
  }

  // 4. order
  if (s.order !== 0) {
    parts.push(
      <p key="order">
        Item 1 hat <code>order: {s.order}</code>. Items werden nach <code>order</code> sortiert, bei gleichem Wert nach DOM-Reihenfolge.
        Sichtbar: {m.visual.map((v) => v + 1).join(', ')}. Nur die Darstellung ändert sich, Tab- und Vorlese-Reihenfolge nicht.
      </p>,
    );
  }
  return <>{parts}</>;
}
