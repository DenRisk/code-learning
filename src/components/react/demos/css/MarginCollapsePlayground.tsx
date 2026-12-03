'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/margin-collapse.css';

type Scenario = 'siblings' | 'parent' | 'empty';
type Edge = 'top' | 'bottom';
type ParentDisplay = 'block' | 'flow-root' | 'flex' | 'grid';

const START = {
  scenario: 'siblings' as Scenario,
  display: 'block' as ParentDisplay,
  overflow: false,
  // 1) Geschwister
  aBottom: 30,
  bTop: 20,
  bInline: false,
  // 2) Eltern und erstes/letztes Kind
  edge: 'top' as Edge,
  pMargin: 30,
  cMargin: 20,
  pPadding: false,
  pBorder: false,
  cInline: false,
  // 3) Leerer Block
  eTop: 20,
  eBottom: 30,
  nextTop: 10,
  eContent: false,
  eHeight: false,
  eBorder: false,
};
type State = typeof START;

const PADDING = 8;
const BORDER = 4;
const EMPTY_HEIGHT = 16;
const EMPTY_BORDER = 2;

// Nur zur Darstellung: Farben, Innenabstände der Boxen und Hilfslinien. Sie stehen nicht im gezeigten Code.
// Die Boxen haben genug Höhe, damit auch negative Margins bis −40px keine Zeile „überholen“.
const VISUAL_CSS = `*,*::before,*::after{box-sizing:border-box}
body{position:relative}
.stage{display:flow-root;margin-right:72px}
.parent{background:#efe7f4;outline:1px dashed #8c7799}
.box{padding:12px;font-weight:600;color:#1e1226}
.a{background:#bfe0ff}
.b{background:#c8efdc}
.child{padding:24px 12px;background:#fde7c8}
.nb{padding:6px 10px;background:#ded5e4;color:#3d2f45;font-size:13px}
.empty{background:#f7b6cf;font-size:13px;color:#1e1226}
.mg-layer{position:absolute;inset:0;pointer-events:none;font:600 11px/1.2 ui-monospace,monospace}
.mg{position:absolute;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#1e1226;white-space:nowrap}
.mg-gap{position:absolute;border:2px solid #c21366;border-left:0;width:8px}
.mg-gap.neg{border-style:dashed}
.mg-gap-label{position:absolute;color:#c21366;font-weight:700;white-space:nowrap;transform:translateY(-50%)}`;

const COLORS: Record<string, string> = {
  A: '#4f8fcf',
  B: '#2f9e6e',
  Eltern: '#7a5c8f',
  Kind: '#d98a2b',
  leer: '#c21366',
};

interface Guide {
  sel: string;
  name: string;
  side: Edge;
  slot: number;
  slots: number;
  /** Leerer Block, der „durchfällt“: Streifen am Beginn des gemeinsamen Abstands ausrichten statt an seiner (Sonder-)Position */
  atGap?: boolean;
}

interface Measured {
  gap: number;
  /** Nur Szenario 2 oben/unten: Abstand zwischen Nachbar und Eltern-Box */
  parentGap?: number;
  /** Nur Szenario 3: Höhe des „leeren“ Blocks */
  emptyHeight?: number;
}

/** Ergebnis des Zusammenfallens laut CSS 2.2 §8.3.1: größtes Positives plus negativstes Negatives */
function collapse(values: number[]) {
  return Math.max(0, ...values) + Math.min(0, ...values);
}

const n = (v: number) => (v < 0 ? `−${Math.abs(v)}` : `${v}`);
const px = (v: number) => `${n(v)}px`;
const round = (v: number) => Math.round(v * 10) / 10;

/** Erklärt in Worten, welche Regel beim Zusammenfallen dieser Margins gilt */
function ruleText(values: number[]): ReactNode {
  const nz = values.filter((v) => v !== 0);
  const result = collapse(values);
  if (nz.length === 0) return <>Alle beteiligten Margins sind 0. Ergebnis: 0px.</>;
  if (nz.length === 1)
    return (
      <>
        Nur eine Margin ist ungleich 0, sie bleibt stehen: <strong>{px(result)}</strong>.
      </>
    );
  const pos = nz.filter((v) => v > 0);
  const neg = nz.filter((v) => v < 0);
  if (neg.length === 0)
    return (
      <>
        Alle positiv: Die größte gewinnt. max({nz.map(n).join(', ')}) = <strong>{px(result)}</strong>.
      </>
    );
  if (pos.length === 0)
    return (
      <>
        Alle negativ: Die negativste gewinnt. min({nz.map(n).join(', ')}) = <strong>{px(result)}</strong>.
      </>
    );
  return (
    <>
      Positiv und negativ gemischt: größte positive plus negativste Margin. {n(Math.max(...pos))} + ({n(Math.min(...neg))}) ={' '}
      <strong>{px(result)}</strong>.
    </>
  );
}

function displayDecl(d: ParentDisplay) {
  return d === 'flex' ? '  display: flex;\n  flex-direction: column;' : `  display: ${d};`;
}

function buildCss(s: State): string {
  const parentExtra = s.overflow ? '\n  overflow: hidden;' : '';
  if (s.scenario === 'siblings') {
    const inline = s.bInline
      ? '\n  display: inline-block;\n  width: 100%;\n  vertical-align: top; /* Zeilenhöhe stört die Messung nicht */'
      : '';
    return `.parent {\n${displayDecl(s.display)}${parentExtra}\n}\n.a {\n  margin-bottom: ${s.aBottom}px;\n}\n.b {${inline}\n  margin-top: ${s.bTop}px;\n}`;
  }
  if (s.scenario === 'parent') {
    const side = s.edge;
    const pad = s.pPadding ? `\n  padding-${side}: ${PADDING}px;` : '';
    const border = s.pBorder ? `\n  border-${side}: ${BORDER}px solid #5b4a63;` : '';
    const inline = s.cInline
      ? '\n  display: inline-block;\n  width: 100%;\n  vertical-align: top; /* Zeilenhöhe stört die Messung nicht */'
      : '';
    return `.parent {\n${displayDecl(s.display)}\n  margin-${side}: ${s.pMargin}px;${pad}${border}${parentExtra}\n}\n.child {${inline}\n  margin-${side}: ${s.cMargin}px;\n}`;
  }
  const h = s.eHeight ? `\n  height: ${EMPTY_HEIGHT}px;` : '';
  const b = s.eBorder ? `\n  border-top: ${EMPTY_BORDER}px solid #c21366;` : '';
  return `.parent {\n${displayDecl(s.display)}${parentExtra}\n}\n.empty {\n  margin-top: ${s.eTop}px;\n  margin-bottom: ${s.eBottom}px;${h}${b}\n}\n.b {\n  margin-top: ${s.nextTop}px;\n}`;
}

function buildHtml(s: State, forCode = false): string {
  const wrap = (inner: string) => (forCode ? inner : `<div class="stage">${inner}</div>`);
  if (s.scenario === 'siblings') {
    return wrap(
      forCode
        ? `<div class="parent">\n  <div class="a">A</div>\n  <div class="b">B</div>\n</div>`
        : `<div class="parent"><div class="box a">A</div><div class="box b">B</div></div>`,
    );
  }
  if (s.scenario === 'parent') {
    return wrap(
      forCode
        ? `<div>Nachbar davor</div>\n<div class="parent">\n  <div class="child">Kind</div>\n</div>\n<div>Nachbar danach</div>`
        : `<div class="nb before">Nachbar davor</div><div class="parent"><div class="box child">Kind</div></div><div class="nb after">Nachbar danach</div>`,
    );
  }
  const content = s.eContent ? 'Text' : '';
  return wrap(
    forCode
      ? `<div class="parent">\n  <div class="a">A</div>\n  <div class="empty">${content}</div>\n  <div class="b">B</div>\n</div>`
      : `<div class="parent"><div class="box a">A</div><div class="empty">${content}</div><div class="box b">B</div></div>`,
  );
}

function guidesFor(s: State): Guide[] {
  if (s.scenario === 'siblings')
    return [
      { sel: '.a', name: 'A', side: 'bottom', slot: 0, slots: 2 },
      { sel: '.b', name: 'B', side: 'top', slot: 1, slots: 2 },
    ];
  if (s.scenario === 'parent')
    return [
      { sel: '.parent', name: 'Eltern', side: s.edge, slot: 0, slots: 2 },
      { sel: '.child', name: 'Kind', side: s.edge, slot: 1, slots: 2 },
    ];
  const through = (s.display === 'block' || s.display === 'flow-root') && !s.eContent && !s.eHeight && !s.eBorder;
  return [
    { sel: '.empty', name: 'leer', side: 'top', slot: 0, slots: 3, atGap: through },
    { sel: '.empty', name: 'leer', side: 'bottom', slot: 1, slots: 3, atGap: through },
    { sel: '.b', name: 'B', side: 'top', slot: 2, slots: 3 },
  ];
}

interface Analysis {
  /** Beteiligte Margins in der Reihenfolge von oben nach unten */
  values: number[];
  /** Warum (teilweise) nichts zusammenfällt */
  prevented: ReactNode[];
  /** Eingeschaltete Optionen, die hier nichts verhindern */
  noEffect: ReactNode[];
  expected: number;
  without: number;
  explanation: ReactNode;
}

function analyze(s: State, m: Measured | null): Analysis {
  const flexOrGrid = s.display === 'flex' || s.display === 'grid';
  const fgReason = (
    <>
      Die Eltern sind ein {s.display === 'flex' ? 'Flex' : 'Grid'}-Container. Margins von {s.display === 'flex' ? 'Flex' : 'Grid'}
      -Items fallen nicht zusammen, weder untereinander noch mit dem Container.
    </>
  );

  if (s.scenario === 'siblings') {
    const values = [s.aBottom, s.bTop];
    const prevented: ReactNode[] = [];
    const noEffect: ReactNode[] = [];
    if (flexOrGrid) prevented.push(fgReason);
    else if (s.bInline) prevented.push(<>B ist <code>inline-block</code>. Margins von Inline-Block-Boxen fallen nie zusammen.</>);
    if (flexOrGrid && s.bInline) noEffect.push(<><code>inline-block</code> an B spielt hier keine Rolle: Flex- und Grid-Items werden automatisch zu Block-Boxen.</>);
    if (s.display === 'flow-root' || s.overflow)
      noEffect.push(
        <>
          {s.display === 'flow-root' ? <code>display: flow-root</code> : <code>overflow: hidden</code>} an den Eltern verhindert
          hier nichts. Es erzeugt einen neuen Block Formatting Context, aber A und B liegen <em>beide</em> darin. Zwischen
          Geschwistern im selben BFC fallen die Margins weiter zusammen.
        </>,
      );
    const without = s.aBottom + s.bTop;
    const expected = prevented.length ? without : collapse(values);
    return {
      values,
      prevented,
      noEffect,
      expected,
      without,
      explanation: prevented.length ? (
        <>Die beiden Margins werden addiert: {n(s.aBottom)} + ({n(s.bTop)}) = <strong>{px(without)}</strong>.</>
      ) : (
        <>
          <code>margin-bottom</code> von A und <code>margin-top</code> von B fallen zu einer Margin zusammen. {ruleText(values)}
        </>
      ),
    };
  }

  if (s.scenario === 'parent') {
    const top = s.edge === 'top';
    const values = top ? [s.pMargin, s.cMargin] : [s.cMargin, s.pMargin];
    const prevented: ReactNode[] = [];
    const noEffect: ReactNode[] = [];
    if (s.pPadding) prevented.push(<><code>padding-{s.edge}</code> an den Eltern trennt die beiden Margins.</>);
    if (s.pBorder) prevented.push(<><code>border-{s.edge}</code> an den Eltern trennt die beiden Margins.</>);
    if (s.display === 'flow-root')
      prevented.push(
        <>
          <code>display: flow-root</code> macht die Eltern zur Wurzel eines neuen Block Formatting Context. Ihre Margins fallen nicht
          mit denen ihrer Kinder zusammen.
        </>,
      );
    if (flexOrGrid) prevented.push(fgReason);
    if (s.overflow)
      prevented.push(
        <>
          <code>overflow: hidden</code> erzeugt ebenfalls einen neuen Block Formatting Context. Nebenwirkung: Was über den Rand ragt,
          wird abgeschnitten.
        </>,
      );
    if (s.cInline && !flexOrGrid)
      prevented.push(<>Das Kind ist <code>inline-block</code>. Margins von Inline-Block-Boxen fallen nie zusammen, auch nicht mit den Eltern.</>);
    if (s.cInline && flexOrGrid) noEffect.push(<><code>inline-block</code> am Kind spielt hier keine Rolle: Flex- und Grid-Items werden zu Block-Boxen.</>);
    const without = s.pMargin + s.cMargin + (s.pPadding ? PADDING : 0) + (s.pBorder ? BORDER : 0);
    const expected = prevented.length ? without : collapse(values);
    const parts = [n(s.pMargin), ...(s.pBorder ? [`${BORDER}`] : []), ...(s.pPadding ? [`${PADDING}`] : []), n(s.cMargin)];
    const partsText = (top ? parts : [...parts].reverse()).map((p) => (p.startsWith('−') ? `(${p})` : p)).join(' + ');
    return {
      values,
      prevented,
      noEffect,
      expected,
      without,
      explanation: prevented.length ? (
        <>
          Margins{s.pBorder || s.pPadding ? ', Border und Padding' : ''} werden addiert: {partsText} = <strong>{px(without)}</strong>.
        </>
      ) : (
        <>
          {top ? (
            <>
              Zwischen der Oberkante der Eltern und dem ersten Kind steht nichts: kein Padding, keine Border, kein Text. Deshalb
              fallen <code>margin-top</code> der Eltern und des Kindes zusammen. Die Margin des Kindes „ragt“ aus den Eltern heraus:
              Der Hintergrund der Eltern beginnt erst dort, wo das Kind beginnt.
            </>
          ) : (
            <>
              Die Eltern haben <code>height: auto</code> und unten weder Padding noch Border. Deshalb fallen{' '}
              <code>margin-bottom</code> des letzten Kindes und der Eltern zusammen. Der Hintergrund der Eltern endet mit dem Kind.
            </>
          )}{' '}
          {ruleText(values)}
        </>
      ),
    };
  }

  // Leerer Block
  const h = m?.emptyHeight ?? 0;
  const values = [s.eTop, s.eBottom, s.nextTop];
  const prevented: ReactNode[] = [];
  const noEffect: ReactNode[] = [];
  const selfBlockers: ReactNode[] = [];
  if (s.eContent) selfBlockers.push(<>Text (er erzeugt eine Zeile)</>);
  if (s.eHeight) selfBlockers.push(<><code>height: {EMPTY_HEIGHT}px</code></>);
  if (s.eBorder) selfBlockers.push(<><code>border-top</code></>);
  if (flexOrGrid) prevented.push(fgReason);
  else if (selfBlockers.length)
    prevented.push(
      <>
        Der Block ist nicht mehr leer:{' '}
        {selfBlockers.map((b, i) => (
          <span key={i}>
            {i > 0 ? ', ' : ''}
            {b}
          </span>
        ))}
        . Seine obere und untere Margin berühren sich nicht mehr.
      </>,
    );
  if (s.display === 'flow-root' || s.overflow)
    noEffect.push(
      <>
        {s.display === 'flow-root' ? <code>display: flow-root</code> : <code>overflow: hidden</code>} an den Eltern verhindert hier
        nichts: Alle drei Kinder liegen im selben neuen BFC.
      </>,
    );
  const without = s.eTop + h + s.eBottom + s.nextTop;
  let expected: number;
  let explanation: ReactNode;
  if (flexOrGrid) {
    const sumText = [n(s.eTop), ...(h ? [`${round(h)}`] : []), n(s.eBottom), n(s.nextTop)]
      .map((p) => (p.startsWith('−') ? `(${p})` : p))
      .join(' + ');
    const row = s.eTop + h + s.eBottom;
    const stretched = s.display === 'grid' && h > 0 && !s.eHeight && !s.eContent && !s.eBorder;
    // Im Grid ist die Zeile des Blocks eine Spur. Eine Spur kann nicht negativ hoch werden.
    const clamped = s.display === 'grid' && row < 0;
    expected = clamped ? s.nextTop : without;
    explanation = (
      <>
        {clamped ? (
          <>
            Nichts fällt zusammen. Aber: Die Grid-Zeile des Blocks wäre {n(s.eTop)} + {round(h)} + ({n(s.eBottom)}) ={' '}
            {px(round(row))} hoch. Eine Grid-Spur kann nicht kleiner als 0 werden, deshalb ist sie 0px hoch. Es bleibt nur die
            Margin von B: <strong>{px(s.nextTop)}</strong>.
          </>
        ) : (
          <>
            Alles wird addiert{h ? ' (mit der gemessenen Höhe des Blocks)' : ''}: {sumText} = <strong>{px(round(without))}</strong>.
          </>
        )}
        {stretched && (
          <>
            {' '}
            Der Block ist {px(round(h))} hoch, obwohl er leer ist: Grid streckt Items standardmäßig auf die Höhe ihres
            Grid-Bereichs, und negative Margins machen die Box dabei größer.
          </>
        )}
      </>
    );
  } else if (selfBlockers.length) {
    // Oben fällt die Margin des Blocks mit der von A (0) zusammen, unten mit der von B
    const lower = collapse([s.eBottom, s.nextTop]);
    expected = s.eTop + h + lower;
    explanation = (
      <>
        Oben bleibt <code>margin-top</code> des Blocks ({px(s.eTop)}, A hat 0). Dann kommt seine Höhe ({px(round(h))}). Unten fallen
        nur noch <code>margin-bottom</code> des Blocks und <code>margin-top</code> von B zusammen: {ruleText([s.eBottom, s.nextTop])}{' '}
        Zusammen: <strong>{px(round(expected))}</strong>.
      </>
    );
  } else {
    expected = collapse(values);
    explanation = (
      <>
        Der Block hat keine Höhe, keinen Inhalt, kein Padding und keine Border. Seine obere und untere Margin fallen zusammen, und
        weil B direkt folgt, fällt auch dessen <code>margin-top</code> mit hinein. Drei Margins werden zu einer. {ruleText(values)}
      </>
    );
  }
  return { values, prevented, noEffect, expected, without, explanation };
}

/** Zeichnet Hilfslinien für Margins und den gemessenen Abstand direkt in die Vorschau (ohne Skript im iframe) */
function drawGuides(doc: Document, guides: Guide[], gap: { from: number; to: number } | null) {
  doc.querySelector('.mg-layer')?.remove();
  const stage = doc.querySelector('.stage');
  if (!stage) return;
  const win = doc.defaultView!;
  const origin = doc.body.getBoundingClientRect();
  const layer = doc.createElement('div');
  layer.className = 'mg-layer';
  layer.setAttribute('aria-hidden', 'true');

  for (const g of guides) {
    const el = doc.querySelector<HTMLElement>(g.sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const cs = win.getComputedStyle(el);
    const m = parseFloat(g.side === 'top' ? cs.marginTop : cs.marginBottom) || 0;
    if (m === 0) continue;
    let edge = g.side === 'top' ? r.top : r.bottom;
    // Positive Margins liegen außerhalb der Box, negative ziehen nach innen
    let outer = g.side === 'top' ? edge - m : edge + m;
    if (g.atGap && gap) {
      edge = gap.from;
      outer = gap.from + m;
    }
    const y1 = Math.min(edge, outer);
    const y2 = Math.max(edge, outer);
    const color = COLORS[g.name];
    const band = doc.createElement('div');
    band.className = 'mg';
    const w = r.width / g.slots;
    Object.assign(band.style, {
      left: `${r.left + w * g.slot - origin.left}px`,
      top: `${y1 - origin.top}px`,
      width: `${w}px`,
      height: `${y2 - y1}px`,
      border: `1.5px ${m < 0 ? 'dotted' : 'dashed'} ${color}`,
      background:
        m < 0
          ? `repeating-linear-gradient(135deg, ${color}55 0 4px, transparent 4px 8px)`
          : `${color}33`,
    });
    if (y2 - y1 >= 13) band.textContent = `${g.name} ${n(m)}`;
    layer.appendChild(band);
  }

  if (gap) {
    const sr = stage.getBoundingClientRect();
    const y1 = Math.min(gap.from, gap.to);
    const y2 = Math.max(gap.from, gap.to);
    const neg = gap.to < gap.from;
    const bracket = doc.createElement('div');
    bracket.className = neg ? 'mg-gap neg' : 'mg-gap';
    Object.assign(bracket.style, {
      left: `${sr.right + 6 - origin.left}px`,
      top: `${y1 - origin.top}px`,
      height: `${Math.max(y2 - y1, 0)}px`,
    });
    const label = doc.createElement('div');
    label.className = 'mg-gap-label';
    label.textContent = px(round(gap.to - gap.from));
    Object.assign(label.style, { left: `${sr.right + 18 - origin.left}px`, top: `${(y1 + y2) / 2 - origin.top}px` });
    layer.append(bracket, label);
  }
  doc.body.appendChild(layer);
}

/** Margin-Collapsing-Playground: drei Fälle, echte Messung im Browser und Erklärung der Regel */
export default function MarginCollapsePlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  const css = buildCss(s);
  const html = buildHtml(s);

  const onRender = useCallback(
    (doc: Document) => {
      const rect = (sel: string) => doc.querySelector(sel)?.getBoundingClientRect();
      let measured: Measured | null = null;
      let gap: { from: number; to: number } | null = null;
      if (s.scenario === 'siblings' || s.scenario === 'empty') {
        const a = rect('.a');
        const b = rect('.b');
        const e = rect('.empty');
        if (a && b) {
          gap = { from: a.bottom, to: b.top };
          measured = { gap: b.top - a.bottom, emptyHeight: e?.height };
        }
      } else {
        const before = rect('.before');
        const after = rect('.after');
        const parent = rect('.parent');
        const child = rect('.child');
        if (before && after && parent && child) {
          gap = s.edge === 'top' ? { from: before.bottom, to: child.top } : { from: child.bottom, to: after.top };
          measured = {
            gap: gap.to - gap.from,
            parentGap: s.edge === 'top' ? parent.top - before.bottom : after.top - parent.bottom,
          };
        }
      }
      drawGuides(doc, guidesFor(s), gap);
      setM(measured);
    },
    [s],
  );

  const a = analyze(s, m);
  const matches = m ? Math.abs(m.gap - a.expected) < 0.6 : true;

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'Gemessener Abstand',
          value: px(round(m.gap)),
          hint:
            s.scenario === 'parent'
              ? s.edge === 'top'
                ? 'Nachbar davor bis Kind'
                : 'Kind bis Nachbar danach'
              : s.scenario === 'empty'
                ? 'A bis B, mit dem Block dazwischen'
                : 'Unterkante A bis Oberkante B',
        },
        { label: 'Nach der Regel', value: px(round(a.expected)), hint: a.prevented.length ? 'nichts fällt zusammen' : 'mit Collapsing' },
        { label: 'Ohne Collapsing', value: px(round(a.without)), hint: 'alles addiert' },
        ...(m.parentGap !== undefined
          ? [
              {
                label: s.edge === 'top' ? 'Nachbar bis Eltern-Box' : 'Eltern-Box bis Nachbar',
                value: px(round(m.parentGap)),
                hint: 'wo der Hintergrund der Eltern beginnt bzw. endet',
              },
            ]
          : []),
      ]
    : [];

  const result = (
    <>
      <p>{a.explanation}</p>
      {a.prevented.length > 0 && (
        <>
          <p>
            <strong>Kein Collapsing, weil:</strong>
          </p>
          <ul className="mc-list">
            {a.prevented.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </>
      )}
      {a.noEffect.map((r, i) => (
        <p key={i} className="mc-noeffect">
          {r}
        </p>
      ))}
      {m && !matches && (
        <p className="mc-warn">
          Achtung: Die Messung ({px(round(m.gap))}) weicht von der Regel ({px(round(a.expected))}) ab. Die Vorschau ist eventuell noch
          nicht fertig gerendert.
        </p>
      )}
    </>
  );

  const parentSide = s.edge === 'top' ? 'top' : 'bottom';

  return (
    <Playground
      title="Margin Collapsing"
      task={
        <p>
          Wähle einen Fall und verschiebe die Margins, auch ins Negative. Schalte dann Dinge ein, die das Zusammenfallen verhindern
          sollen. Vergleiche den gemessenen Abstand mit „Ohne Collapsing“. Tipp: <code>flow-root</code> wirkt nicht in jedem Fall.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Fall"
            value={s.scenario}
            options={[
              { value: 'siblings', label: 'Geschwister' },
              { value: 'parent', label: 'Eltern + Kind' },
              { value: 'empty', label: 'Leerer Block' },
            ]}
            onChange={set('scenario')}
          />
          {s.scenario === 'siblings' && (
            <>
              <Slider label="A: margin-bottom" value={s.aBottom} min={-40} max={80} unit="px" onChange={set('aBottom')} />
              <Slider label="B: margin-top" value={s.bTop} min={-40} max={80} unit="px" onChange={set('bTop')} />
            </>
          )}
          {s.scenario === 'parent' && (
            <>
              <Segmented
                label="Kante"
                value={s.edge}
                options={[
                  { value: 'top', label: 'oben (erstes Kind)' },
                  { value: 'bottom', label: 'unten (letztes Kind)' },
                ]}
                onChange={set('edge')}
              />
              <Slider label={`Eltern: margin-${parentSide}`} value={s.pMargin} min={-40} max={80} unit="px" onChange={set('pMargin')} />
              <Slider label={`Kind: margin-${parentSide}`} value={s.cMargin} min={-40} max={80} unit="px" onChange={set('cMargin')} />
            </>
          )}
          {s.scenario === 'empty' && (
            <>
              <Slider label="leer: margin-top" value={s.eTop} min={-40} max={80} unit="px" onChange={set('eTop')} />
              <Slider label="leer: margin-bottom" value={s.eBottom} min={-40} max={80} unit="px" onChange={set('eBottom')} />
              <Slider label="B: margin-top" value={s.nextTop} min={-40} max={80} unit="px" onChange={set('nextTop')} />
            </>
          )}
          <Segmented
            label="display der Eltern"
            value={s.display}
            options={[
              { value: 'block', label: 'block' },
              { value: 'flow-root', label: 'flow-root' },
              { value: 'flex', label: 'flex' },
              { value: 'grid', label: 'grid' },
            ]}
            onChange={set('display')}
          />
          <Toggle label="Eltern: overflow: hidden" checked={s.overflow} onChange={set('overflow')} />
          {s.scenario === 'siblings' && (
            <Toggle label="B: display: inline-block" checked={s.bInline} onChange={set('bInline')} />
          )}
          {s.scenario === 'parent' && (
            <>
              <Toggle label={`Eltern: padding-${parentSide}: ${PADDING}px`} checked={s.pPadding} onChange={set('pPadding')} />
              <Toggle label={`Eltern: border-${parentSide}: ${BORDER}px`} checked={s.pBorder} onChange={set('pBorder')} />
              <Toggle label="Kind: display: inline-block" checked={s.cInline} onChange={set('cInline')} />
            </>
          )}
          {s.scenario === 'empty' && (
            <>
              <Toggle label="leer: Text als Inhalt" checked={s.eContent} onChange={set('eContent')} />
              <Toggle label={`leer: height: ${EMPTY_HEIGHT}px`} checked={s.eHeight} onChange={set('eHeight')} />
              <Toggle label={`leer: border-top: ${EMPTY_BORDER}px`} checked={s.eBorder} onChange={set('eBorder')} />
            </>
          )}
        </>
      }
      preview={<LivePreview title="Vorschau: Margin Collapsing" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={200} onRender={onRender} />}
      aside={
        <ul className="mc-legend" aria-label="Legende">
          <li>
            <span className="mc-swatch mc-swatch-pos" aria-hidden="true" /> positive Margin (gestrichelt)
          </li>
          <li>
            <span className="mc-swatch mc-swatch-neg" aria-hidden="true" /> negative Margin (schraffiert, zieht nach innen)
          </li>
          <li>
            <span className="mc-swatch mc-swatch-gap" aria-hidden="true" /> gemessener Abstand
          </li>
        </ul>
      }
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: buildHtml(s, true) },
      ]}
      note={`Den Abstand misst dein Browser live mit getBoundingClientRect(). Die farbigen Streifen zeigen die Margins aus getComputedStyle(), jede Margin in ihrer eigenen Spur nebeneinander. So siehst du, wie sie sich überlagern.${s.scenario === 'empty' ? ' Vereinfacht: Fällt der leere Block durch, beginnen seine Streifen oben am gemeinsamen Abstand.' : ''} Farben, Innenabstände der Boxen und Hilfslinien dienen nur der Darstellung und stehen nicht im Code.`}
    />
  );
}
