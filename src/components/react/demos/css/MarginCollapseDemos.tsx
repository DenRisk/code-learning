'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/margin-collapse.css';

// Vier kleine Demos zur Lektion „Margin Collapsing“. Alle Abstände misst der Browser mit getBoundingClientRect().

// Nur zur Darstellung: Farben, Innenabstände der Boxen und Hilfslinien. Sie stehen nicht im gezeigten Code.
const VISUAL_CSS = `*,*::before,*::after{box-sizing:border-box}
body{position:relative;padding:12px}
.stage{display:flow-root;margin-right:60px}
.parent{background:#efe7f4;outline:1px dashed #8c7799}
.box{padding:9px 12px;font-weight:600}
.a{background:#bfe0ff}
.b{background:#c8efdc}
.child{background:#fde7c8}
.nb{padding:5px 10px;background:#ded5e4;color:#3d2f45;font-size:13px}
.empty{background:#f7b6cf}
.mg-layer{position:absolute;inset:0;pointer-events:none;font:600 11px/1.2 ui-monospace,monospace}
.mg{position:absolute;display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap}
.mg-gap{position:absolute;border:2px solid #c21366;border-left:0;width:8px}
.mg-gap.neg{border-style:dashed}
.mg-gap-label{position:absolute;color:#c21366;font-weight:700;white-space:nowrap;transform:translateY(-50%)}`;

const COLORS: Record<string, string> = { A: '#4f8fcf', B: '#2f9e6e', Kind: '#d98a2b', leer: '#c21366' };

type Side = 'top' | 'bottom';
interface Guide {
  sel: string;
  name: string;
  side: Side;
  /** Leerer Block, der „durchfällt“: Streifen am Anfang des gemeinsamen Abstands zeichnen */
  atGap?: boolean;
}
interface Gap {
  from: number;
  to: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const n = (v: number) => (v < 0 ? `−${Math.abs(v)}` : `${v}`);
const px = (v: number) => `${n(r1(v))}px`;

/** Zeichnet die Margins und den gemessenen Abstand in die Vorschau (ohne Skript im iframe) */
function drawGuides(doc: Document, guides: Guide[], gap: Gap) {
  doc.querySelector('.mg-layer')?.remove();
  const stage = doc.querySelector('.stage');
  const win = doc.defaultView;
  if (!stage || !win) return;
  const origin = doc.body.getBoundingClientRect();
  const layer = doc.createElement('div');
  layer.className = 'mg-layer';
  layer.setAttribute('aria-hidden', 'true');

  guides.forEach((g, slot) => {
    const el = doc.querySelector(g.sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cs = win.getComputedStyle(el);
    const m = parseFloat(g.side === 'top' ? cs.marginTop : cs.marginBottom) || 0;
    if (m === 0) return;
    let edge = g.side === 'top' ? r.top : r.bottom;
    // Positive Margins liegen außerhalb der Box, negative ziehen nach innen
    let outer = g.side === 'top' ? edge - m : edge + m;
    if (g.atGap) {
      edge = gap.from;
      outer = gap.from + m;
    }
    const top = Math.min(edge, outer);
    const height = Math.abs(edge - outer);
    const color = COLORS[g.name];
    const band = doc.createElement('div');
    band.className = 'mg';
    const w = r.width / guides.length;
    Object.assign(band.style, {
      left: `${r.left + w * slot - origin.left}px`,
      top: `${top - origin.top}px`,
      width: `${w}px`,
      height: `${height}px`,
      border: `1.5px ${m < 0 ? 'dotted' : 'dashed'} ${color}`,
      background: m < 0 ? `repeating-linear-gradient(135deg, ${color}55 0 4px, transparent 4px 8px)` : `${color}33`,
    });
    if (height >= 14) band.textContent = `${g.name} ${n(m)}`;
    layer.appendChild(band);
  });

  const right = stage.getBoundingClientRect().right - origin.left;
  const bracket = doc.createElement('div');
  bracket.className = gap.to < gap.from ? 'mg-gap neg' : 'mg-gap';
  Object.assign(bracket.style, {
    left: `${right + 5}px`,
    top: `${Math.min(gap.from, gap.to) - origin.top}px`,
    height: `${Math.abs(gap.to - gap.from)}px`,
  });
  const label = doc.createElement('div');
  label.className = 'mg-gap-label';
  label.textContent = px(gap.to - gap.from);
  Object.assign(label.style, { left: `${right + 17}px`, top: `${(gap.from + gap.to) / 2 - origin.top}px` });
  layer.append(bracket, label);
  doc.body.appendChild(layer);
}

const edgeOf = (doc: Document, sel: string, side: Side) => doc.querySelector(sel)?.getBoundingClientRect()[side] ?? 0;

const GUIDE_NOTE = (
  <p className="mc-note">Jede Margin hat ihre eigene Spur. Die Klammer rechts zeigt den gemessenen Abstand.</p>
);

/* ---------- 1. Eltern und erstes Kind ---------- */

type ParentFix = 'nichts' | 'relative' | 'padding' | 'border' | 'flow-root' | 'overflow';
const FIXES: { value: ParentFix; label: string; decl: string }[] = [
  { value: 'nichts', label: 'nichts', decl: '' },
  { value: 'relative', label: 'position: relative', decl: 'position: relative;' },
  { value: 'padding', label: 'padding-top: 8px', decl: 'padding-top: 8px;' },
  { value: 'border', label: 'border-top: 4px', decl: 'border-top: 4px solid #5b4a63;' },
  { value: 'flow-root', label: 'display: flow-root', decl: 'display: flow-root;' },
  { value: 'overflow', label: 'overflow: hidden', decl: 'overflow: hidden;' },
];

const FIX_RESULT: Record<ParentFix, ReactNode> = {
  nichts: 'Die Margin ragt heraus. Der Hintergrund der Eltern beginnt erst beim Kind.',
  relative: (
    <>
      Keine Wirkung. <code>position: relative</code> erzeugt keinen neuen BFC.
    </>
  ),
  padding: 'Das Padding trennt die Margins. Innen liegen jetzt Padding und Margin.',
  border: 'Die Border trennt die Margins. Innen liegen jetzt Border und Margin.',
  'flow-root': 'Ein neuer BFC trennt Eltern und Kind. Die Margin bleibt innen.',
  overflow: 'Auch das ist ein neuer BFC. Was über den Rand ragt, wird aber abgeschnitten.',
};

export function MarginParentDemo() {
  const [fix, setFix] = useState<ParentFix>('nichts');
  const [margin, setMargin] = useState(30);
  const [m, setM] = useState<{ outside: number; inside: number } | null>(null);
  const decl = FIXES.find((f) => f.value === fix)?.decl;
  const css = `.parent {
  margin: 0;${decl ? `\n  ${decl}` : ''}
}

.child {
  margin-top: ${margin}px;
}`;
  const html =
    '<div class="stage"><div class="nb before">Nachbar davor</div><div class="parent"><div class="box child">Kind</div><div class="nb">Rest der Eltern</div></div></div>';

  const onRender = useCallback((doc: Document) => {
    const before = edgeOf(doc, '.before', 'bottom');
    const parent = edgeOf(doc, '.parent', 'top');
    const child = edgeOf(doc, '.child', 'top');
    drawGuides(doc, [{ sel: '.child', name: 'Kind', side: 'top' }], { from: before, to: child });
    setM({ outside: parent - before, inside: child - parent });
  }, []);

  return (
    <MiniPlayground
      title="Margin innen oder außen?"
      task="Was hält die Margin in den Eltern?"
      onReset={() => {
        setFix('nichts');
        setMargin(30);
      }}
      controls={
        <>
          <Select label="Eltern bekommen" value={fix} options={FIXES} onChange={setFix} />
          <Slider label="Kind: margin-top" value={margin} min={0} max={40} step={5} unit="px" onChange={setMargin} />
        </>
      }
      result={margin === 0 ? 'Das Kind hat keine Margin. Es kann nichts herausragen.' : FIX_RESULT[fix]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Nachbar, darunter Eltern mit einem Kind" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={178} onRender={onRender} />
      <Facts
        items={[
          { label: 'Abstand über den Eltern', value: m ? px(m.outside) : '…' },
          { label: 'Abstand in den Eltern', value: m ? px(m.inside) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Leerer Block ---------- */

const EMPTY_A = 10;
const EMPTY_B = 15;
const EMPTY_HEIGHT = 4;

export function MarginEmptyDemo() {
  const [margin, setMargin] = useState(40);
  const [filled, setFilled] = useState(false);
  const [gap, setGap] = useState<number | null>(null);
  const css = `.a {
  margin-bottom: ${EMPTY_A}px;
}

.empty {
  margin: ${margin}px 0;${filled ? `\n  height: ${EMPTY_HEIGHT}px;` : ''}
}

.b {
  margin-top: ${EMPTY_B}px;
}`;
  const html =
    '<div class="stage"><div class="box a">A</div><div class="empty"></div><div class="box b">B</div></div>';
  const onRender = useCallback(
    (doc: Document) => {
      const g = { from: edgeOf(doc, '.a', 'bottom'), to: edgeOf(doc, '.b', 'top') };
      drawGuides(
        doc,
        [
          { sel: '.a', name: 'A', side: 'bottom' },
          { sel: '.empty', name: 'leer', side: 'top', atGap: !filled },
          { sel: '.empty', name: 'leer', side: 'bottom', atGap: !filled },
          { sel: '.b', name: 'B', side: 'top' },
        ],
        g,
      );
      setGap(g.to - g.from);
    },
    [filled],
  );

  const upper = Math.max(EMPTY_A, margin);
  const lower = Math.max(margin, EMPTY_B);
  return (
    <MiniPlayground
      title="Vier Margins, ein Abstand"
      task="Zwischen A und B steht ein leerer Block. Gib ihm eine Höhe."
      onReset={() => {
        setMargin(40);
        setFilled(false);
      }}
      controls={
        <>
          <Slider label="Leerer Block: margin oben und unten" value={margin} min={0} max={50} step={5} unit="px" onChange={setMargin} />
          <Toggle label={`Leerer Block: height: ${EMPTY_HEIGHT}px`} checked={filled} onChange={setFilled} />
        </>
      }
      result={
        filled ? (
          <>
            Die Höhe trennt oben und unten: {upper} + {EMPTY_HEIGHT} + {lower} = <strong>{upper + EMPTY_HEIGHT + lower}px</strong>.
          </>
        ) : (
          <>
            Alle vier Margins fallen zusammen. Die größte gewinnt: <strong>{lower}px</strong>.
          </>
        )
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              {GUIDE_NOTE}
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: A, ein leerer Block und B" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={214} onRender={onRender} />
      <Facts
        items={[
          { label: 'Abstand von A bis B (gemessen)', value: gap === null ? '…' : px(gap) },
          { label: 'Alles addiert wären', value: px(EMPTY_A + 2 * margin + (filled ? EMPTY_HEIGHT : 0) + EMPTY_B) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Rechenregel ---------- */

function ruleText(a: number, b: number): ReactNode {
  const res = <strong>{px(Math.max(0, a, b) + Math.min(0, a, b))}</strong>;
  if (a === 0 && b === 0) return <>Beide Margins sind 0. Es gibt keinen Abstand.</>;
  if (a === 0 || b === 0) return <>Nur eine Margin ist nicht 0. Sie bleibt stehen: {res}.</>;
  if (a > 0 && b > 0) return <>Beide positiv: Die größte gewinnt. Ergebnis: {res}.</>;
  if (a < 0 && b < 0) return <>Beide negativ: Die negativste gewinnt. Ergebnis: {res}. B liegt über A.</>;
  return (
    <>
      Gemischt: {n(Math.max(a, b))} + ({n(Math.min(a, b))}) = {res}.
    </>
  );
}

export function MarginRuleDemo() {
  const [a, setA] = useState(30);
  const [b, setB] = useState(20);
  const [gap, setGap] = useState<number | null>(null);
  const css = `.a {
  margin-bottom: ${a}px;
}

.b {
  margin-top: ${b}px;
}`;
  const onRender = useCallback((doc: Document) => {
    const g = { from: edgeOf(doc, '.a', 'bottom'), to: edgeOf(doc, '.b', 'top') };
    drawGuides(
      doc,
      [
        { sel: '.a', name: 'A', side: 'bottom' },
        { sel: '.b', name: 'B', side: 'top' },
      ],
      g,
    );
    setGap(g.to - g.from);
  }, []);

  return (
    <MiniPlayground
      title="Welche Margin gewinnt?"
      task="Sag den Abstand vorher. Probier auch negative Werte."
      onReset={() => {
        setA(30);
        setB(20);
      }}
      controls={
        <>
          <Slider label="A: margin-bottom" value={a} min={-30} max={50} step={5} unit="px" onChange={setA} />
          <Slider label="B: margin-top" value={b} min={-30} max={50} step={5} unit="px" onChange={setB} />
        </>
      }
      result={ruleText(a, b)}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              {GUIDE_NOTE}
              <p className="mc-note">Negative Margins sind schraffiert. Sie ziehen die Boxen ineinander.</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Box A über Box B"
        html={'<div class="stage"><div class="box a">A</div><div class="box b">B</div></div>'}
        css={`${VISUAL_CSS}\n${css}`}
        minHeight={160}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Abstand (gemessen)', value: gap === null ? '…' : px(gap) },
          { label: 'Addiert wären es', value: px(a + b) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Was ändert der Container? ---------- */

type ContainerDisplay = 'block' | 'flow-root' | 'flex';
type Spacing = 'margin' | 'gap';

const CONTAINER_RESULT: Record<Spacing, Record<ContainerDisplay, ReactNode>> = {
  margin: {
    block: 'A und B teilen sich eine Margin. Am Rand ragt die Margin von A heraus.',
    'flow-root': 'Am Rand bleibt die Margin innen. A und B teilen sich weiter eine Margin.',
    flex: 'Nichts fällt zusammen. Zwischen A und B ist es doppelt so viel.',
  },
  gap: {
    block: (
      <>
        <code>gap</code> wirkt im Block-Layout nicht. A und B kleben aneinander.
      </>
    ),
    'flow-root': (
      <>
        <code>gap</code> wirkt auch mit <code>flow-root</code> nicht. A und B kleben aneinander.
      </>
    ),
    flex: 'Der Abstand liegt nur zwischen A und B. Am Rand entsteht keiner.',
  },
};

export function MarginContainerDemo() {
  const [display, setDisplay] = useState<ContainerDisplay>('block');
  const [spacing, setSpacing] = useState<Spacing>('margin');
  const [m, setM] = useState<{ between: number; edge: number } | null>(null);
  const css = `.parent {
  display: ${display};${display === 'flex' ? '\n  flex-direction: column;' : ''}${spacing === 'gap' ? '\n  gap: 16px;' : ''}
}

.parent > * {
  margin: ${spacing === 'gap' ? '0' : '16px 0'};
}`;
  const onRender = useCallback((doc: Document) => {
    const g = { from: edgeOf(doc, '.a', 'bottom'), to: edgeOf(doc, '.b', 'top') };
    drawGuides(
      doc,
      [
        { sel: '.a', name: 'A', side: 'bottom' },
        { sel: '.b', name: 'B', side: 'top' },
      ],
      g,
    );
    setM({ between: g.to - g.from, edge: edgeOf(doc, '.a', 'top') - edgeOf(doc, '.parent', 'top') });
  }, []);

  return (
    <MiniPlayground
      title="Was trennt A und B?"
      task="Probier flow-root, dann flex und gap."
      onReset={() => {
        setDisplay('block');
        setSpacing('margin');
      }}
      controls={
        <>
          <Segmented
            label="Container: display"
            value={display}
            options={[
              { value: 'block', label: 'block' },
              { value: 'flow-root', label: 'flow-root' },
              { value: 'flex', label: 'flex' },
            ]}
            onChange={setDisplay}
          />
          <Segmented
            label="Abstand mit"
            value={spacing}
            options={[
              { value: 'margin', label: 'margin: 16px 0' },
              { value: 'gap', label: 'gap: 16px' },
            ]}
            onChange={setSpacing}
          />
        </>
      }
      result={CONTAINER_RESULT[spacing][display]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Container (gestrichelt) mit A und B"
        html={'<div class="stage"><div class="parent"><div class="box a">A</div><div class="box b">B</div></div></div>'}
        css={`${VISUAL_CSS}\n${css}`}
        minHeight={172}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Zwischen A und B (gemessen)', value: m ? px(m.between) : '…' },
          { label: 'Rand des Containers bis A', value: m ? px(m.edge) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
