'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/flex-wrap.css';

/*
 * Vier kleine Demos für css/flex-wrap. Alle Zahlen misst der Browser in der Vorschau.
 * Zu jeder Messung merken wir uns die Einstellung, mit der gemessen wurde. So passen Satz und Zahl zusammen.
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

// Nur zur Darstellung: Farben, Schatten und Outline nehmen keinen Platz ein
const VISUAL = `body{padding:8px}
.container{outline:2px dashed #b9a5c4;outline-offset:2px;background:repeating-linear-gradient(45deg,#fff 0 6px,#f3eef5 6px 9px)}
.item{box-shadow:inset 0 0 0 1px #5b4a63;color:#1e1226;font-size:15px;line-height:1.35;text-align:center}
.c0{background:#bfe0ff}.c1{background:#fde7c8}.c2{background:#d4f0cf}.c3{background:#fbd0e3}`;

const itemsHtml = (texts: string[], cls: (i: number) => string = () => '') =>
  `<div class="container">${texts.map((t, i) => `<div class="item c${i % 4}${cls(i)}">${t}</div>`).join('')}</div>`;
const numbers = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));

interface Nodes {
  cont: HTMLElement;
  els: HTMLElement[];
}

function nodesOf(doc: Document): Nodes | null {
  const cont = doc.querySelector<HTMLElement>('.container');
  if (!cont) return null;
  return { cont, els: Array.from(doc.querySelectorAll<HTMLElement>('.item')) };
}

/** Gruppiert die Items zu Zeilen: Eine neue beginnt, wenn ein Item nicht rechts vom vorigen liegt (ltr, ohne order). */
function linesOf(els: HTMLElement[]): number[][] {
  const out: number[][] = [];
  let prev = Infinity;
  els.forEach((el, i) => {
    const left = el.getBoundingClientRect().left;
    if (left <= prev + 0.5 || i === 0) out.push([i]);
    else out[out.length - 1].push(i);
    prev = left;
  });
  return out;
}

const range = (l: number[]) => (l.length === 1 ? `Item ${l[0] + 1}` : `Items ${l[0] + 1} bis ${l[l.length - 1] + 1}`);

/* ---------- 1. Wann beginnt eine neue Zeile? ---------- */

type FlexA = '1 1 80px' | '0 1 80px' | '1';
const FLEX_A = [
  { value: '1 1 80px' as const, label: '1 1 80px' },
  { value: '0 1 80px' as const, label: '0 1 80px' },
  { value: '1' as const, label: '1' },
];
const WORDS = ['CSS', 'Flexbox', 'Grid', 'Kaskade'];

interface BreakM {
  flex: FlexA;
  gap: number;
  width: number;
  lines: number[][];
  /** Größe vor dem Wachsen: Basis, mindestens min-content */
  hyp: number[];
}

export function FlexWrapBreakDemo() {
  const [width, setWidth] = useState(280);
  const [gap, setGap] = useState(10);
  const [flex, setFlex] = useState<FlexA>('1 1 80px');
  const [m, setM] = useState<BreakM | null>(null);
  const css = `.container {
  display: flex;
  flex-wrap: wrap;
  column-gap: ${gap}px;
  row-gap: 4px;
  width: ${width}px;
}
.item {
  box-sizing: border-box;
  padding: 3px 6px;
  flex: ${flex};
}`;

  const onRender = (doc: Document) => {
    const n = nodesOf(doc);
    if (!n) return;
    // Unsichtbare, absolut positionierte Kopien messen min-content. Sie nehmen nicht am Flex-Layout teil.
    const minContent = (el: HTMLElement) => {
      const c = el.cloneNode(true) as HTMLElement;
      c.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;width:min-content';
      n.cont.appendChild(c);
      const w = c.getBoundingClientRect().width;
      c.remove();
      return w;
    };
    const lines = linesOf(n.els);
    const basis = flex === '1' ? 0 : 80;
    setM({ flex, gap, width: n.cont.getBoundingClientRect().width, lines, hyp: n.els.map((e) => Math.max(basis, minContent(e))) });
  };

  const used = (l: number[], v: BreakM) => l.reduce((a, i) => a + v.hyp[i], 0) + v.gap * (l.length - 1);
  let result: ReactNode = WAIT;
  if (m) {
    const l = m.lines[0];
    const u = used(l, m);
    const next = l.length < m.hyp.length ? u + m.gap + m.hyp[l.length] : null;
    result = (
      <>
        {m.flex === '1' ? 'Die Basis ist 0, also zählt nur das längste Wort. ' : ''}
        {l.length === 1 ? 'Item 1 braucht' : `Die ${range(l)} brauchen mit Abstand`} {px(u)}.{' '}
        {next === null ? 'Alle passen in eine Zeile.' : `Mit dem nächsten Item wären es ${px(next)}, das passt nicht in ${px(m.width)}.`}
      </>
    );
  }

  return (
    <MiniPlayground
      title="Wann beginnt eine neue Zeile?"
      task={
        <>
          Mach den Container schmaler. Stell dann <code>flex: 1</code> ein und vergleiche.
        </>
      }
      onReset={() => {
        setWidth(280);
        setGap(10);
        setFlex('1 1 80px');
      }}
      controls={
        <>
          <Segmented label="flex der Items" value={flex} options={FLEX_A} onChange={setFlex} />
          <Slider label="Breite des Containers" value={width} min={160} max={280} step={5} unit="px" onChange={setWidth} />
          <Slider label="column-gap" value={gap} min={0} max={30} step={5} unit="px" onChange={setGap} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Rechnung',
          content: m ? (
            <>
              <Facts items={m.lines.map((l, k) => ({ label: `Zeile ${k + 1}: ${range(l)}`, value: `${px(used(l, m))} von ${px(m.width)}` }))} />
              <p>
                Gezählt wird vor dem Wachsen: die Basis, mindestens das längste Wort, plus <code>column-gap</code>. Der Rest der Zeile ist
                frei.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: vier Items brechen um" html={itemsHtml(WORDS)} css={`${VISUAL}\n${css}`} minHeight={72} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. Die letzte Zeile ---------- */

type LayoutB = 'grow' | 'fix' | 'grid';
const LAYOUTS: { value: LayoutB; label: string }[] = [
  { value: 'grow', label: 'Flexbox mit flex: 1 1 80px' },
  { value: 'fix', label: 'Flexbox mit flex: 0 1 80px' },
  { value: 'grid', label: 'Grid mit auto-fill' },
];

interface LastM {
  layout: LayoutB;
  /** Karten in der letzten und in der ersten Zeile */
  last: number;
  first: number;
  wLast: number;
  wFirst: number;
  /** Platz rechts neben der ersten Zeile */
  rest: number;
}

export function FlexWrapLastLineDemo() {
  const [layout, setLayout] = useState<LayoutB>('grow');
  const [count, setCount] = useState(7);
  const [m, setM] = useState<LastM | null>(null);
  const css =
    layout === 'grid'
      ? `.container {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(80px, 1fr));
  gap: 8px;
}`
      : `.container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.item {
  flex: ${layout === 'grow' ? '1 1 80px' : '0 1 80px'};
}`;

  const onRender = (doc: Document) => {
    const n = nodesOf(doc);
    if (!n || n.els.length === 0) return;
    const lines = linesOf(n.els);
    const r = (i: number) => n.els[i].getBoundingClientRect();
    const first = lines[0];
    const last = lines[lines.length - 1];
    setM({
      layout,
      last: last.length,
      first: first.length,
      wLast: r(last[0]).width,
      wFirst: r(0).width,
      rest: n.cont.getBoundingClientRect().right - r(first[first.length - 1]).right,
    });
  };

  let result: ReactNode = WAIT;
  if (m) {
    if (m.layout === 'grid') result = `Die Spalten gelten für alle Zeilen. Jede Karte ist ${px(m.wLast)} breit, auch in der letzten Zeile.`;
    else if (m.layout === 'fix') result = `Jede Karte bleibt ${px(m.wLast)} breit. Dafür sind rechts in jeder vollen Zeile ${px(m.rest)} frei.`;
    else if (m.last === m.first) result = `Die letzte Zeile ist voll. Deshalb ist jede Karte ${px(m.wLast)} breit.`;
    else
      result = `In der letzten Zeile ${m.last === 1 ? 'steht 1 Karte, sie ist' : `stehen ${m.last} Karten, jede ist`} ${px(m.wLast)} breit. In den Zeilen darüber sind es ${px(m.wFirst)}.`;
  }

  return (
    <MiniPlayground
      title="Wie breit werden die letzten Karten?"
      task="Ändere die Anzahl der Karten. Wechsle dann das Layout."
      onReset={() => {
        setLayout('grow');
        setCount(7);
      }}
      controls={
        <>
          <Select label="Layout" value={layout} options={LAYOUTS} onChange={setLayout} />
          <Slider label="Anzahl Karten" value={count} min={4} max={9} onChange={setCount} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Karten in mehreren Zeilen"
        html={itemsHtml(numbers(count))}
        css={`${VISUAL}\n.container{max-width:290px}\n.item{padding:6px 0}\n${css}`}
        minHeight={130}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- Gemeinsam für 3 und 4: Zeilen sichtbar machen ---------- */

interface Band {
  top: number;
  height: number;
}

interface Bands {
  left: number;
  right: number;
  bands: Band[];
  /** Freie Höhe im Container, wenn die Zeilen nur so hoch sind wie ihr Inhalt */
  free: number;
}

/**
 * Misst die Flex-Zeilen. Ein gestrecktes Item ist so hoch wie seine Zeile. Deshalb stellen wir align-items
 * für die Messung kurz auf stretch. Mit align-content: flex-start messen wir dazu die Höhe ohne Strecken.
 */
function measureBands(doc: Document): Bands | null {
  const n = nodesOf(doc);
  if (!n || n.els.length === 0) return null;
  const { cont, els } = n;
  const lines = linesOf(els);
  const read = (): Band[] =>
    lines.map((l) => {
      const r = els[l[0]].getBoundingClientRect();
      return { top: r.top, height: r.height };
    });
  const box = cont.getBoundingClientRect();
  cont.style.alignItems = 'stretch';
  const bands = read();
  cont.style.alignContent = 'flex-start';
  const natural = read();
  cont.style.alignItems = '';
  cont.style.alignContent = '';
  const top = Math.min(...natural.map((b) => b.top));
  const bottom = Math.max(...natural.map((b) => b.top + b.height));
  return { left: box.left, right: box.right, bands, free: box.height - (bottom - top) };
}

function LineOverlay({ m }: { m: Bands }) {
  return (
    <svg className="fwrap-overlay" width="100%" height="100%" aria-hidden="true" focusable="false">
      {m.bands.map((b, k) => (
        <g key={k}>
          <rect x={m.left} y={b.top} width={m.right - m.left} height={b.height} fill="#c21366" fillOpacity={0.08} stroke="#c21366" strokeWidth={1.5} />
          <path
            d={`M${m.right + 6} ${b.top + 1} h5 v${Math.max(0, b.height - 2)} h-5`}
            fill="none"
            stroke="#c21366"
            strokeWidth={2.5}
          />
          <text x={m.right + 16} y={b.top + b.height / 2 + 4.5} fontSize={13} fontWeight={700} fill="#c21366" fontFamily="system-ui, sans-serif">
            Zeile {k + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

// Rechts bleibt Platz für die Beschriftung „Zeile 1“
const BAND_VISUAL = `${VISUAL}
.container{width:226px;box-sizing:border-box}
.item{box-sizing:border-box;padding:4px 0}
.high{padding:12px 0}`;

/* ---------- 3. align-content ---------- */

type Ac = 'normal' | 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
const ACS: Ac[] = ['normal', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'];

export function FlexWrapAlignContentDemo() {
  const [ac, setAc] = useState<Ac>('normal');
  const [center, setCenter] = useState(false);
  const [fixed, setFixed] = useState(true);
  const [m, setM] = useState<(Bands & { ac: Ac; center: boolean; fixed: boolean }) | null>(null);
  const css = `.container {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-content: ${ac};${center ? '\n  align-items: center;' : ''}${fixed ? '\n  height: 160px;' : ''}
}
.item {
  flex: 0 0 70px;
}`;

  let result: ReactNode = WAIT;
  if (m) {
    if (!m.fixed) result = 'Der Container ist genau so hoch wie seine Zeilen. Es ist nichts frei, deshalb ändert align-content nichts.';
    else if (m.ac === 'normal')
      result = (
        <>
          {px(m.free)} sind frei. <code>normal</code> wirkt wie <code>stretch</code>: Beide Zeilen werden gleich viel höher.{' '}
          {m.center ? 'Die Items stehen in der Mitte ihrer Zeile.' : 'Die Items strecken sich mit.'}
        </>
      );
    else
      result = (
        <>
          {px(m.free)} sind frei. <code>{m.ac}</code> verschiebt die Zeilen als Ganzes. Ihre Höhe kommt nur vom Inhalt.
        </>
      );
  }

  return (
    <MiniPlayground
      title="align-content bei zwei Zeilen"
      task={
        <>
          Vergleiche <code>normal</code> und <code>center</code>. Nimm dann die feste Höhe weg.
        </>
      }
      onReset={() => {
        setAc('normal');
        setCenter(false);
        setFixed(true);
      }}
      controls={
        <>
          <Select label="align-content" value={ac} options={ACS.map((v) => ({ value: v, label: v }))} onChange={setAc} />
          <Toggle label="align-items: center" checked={center} onChange={setCenter} />
          <Toggle label="height: 160px" checked={fixed} onChange={setFixed} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                ...m.bands.map((b, k) => ({ label: `Höhe von Zeile ${k + 1}`, value: px(b.height) })),
                { label: 'Freie Höhe vor dem Verteilen', value: px(m.free) },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <div className="fwrap-stage">
        <LivePreview
          title="Vorschau: zwei Flex-Zeilen"
          html={itemsHtml(numbers(5), (i) => (i === 1 ? ' high' : ''))}
          css={`${BAND_VISUAL}\n${css}`}
          minHeight={176}
          onRender={(doc) => {
            const v = measureBands(doc);
            if (v) setM({ ...v, ac, center, fixed });
          }}
        />
        {m && <LineOverlay m={m} />}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 4. nowrap, wrap, wrap-reverse ---------- */

type WrapD = 'nowrap' | 'wrap' | 'wrap-reverse';
const WRAPS = (['nowrap', 'wrap', 'wrap-reverse'] as const).map((v) => ({ value: v, label: v }));

export function FlexWrapModesDemo() {
  const [wrap, setWrap] = useState<WrapD>('nowrap');
  const [count, setCount] = useState<'3' | '6'>('3');
  const [m, setM] = useState<(Bands & { wrap: WrapD }) | null>(null);
  const css = `.container {
  display: flex;
  flex-wrap: ${wrap};
  align-content: flex-start;
  gap: 8px;
  height: 130px;
}
.item {
  flex: 0 1 70px;
}`;

  let result: ReactNode = WAIT;
  if (m) {
    const one = m.bands.length === 1;
    if (m.wrap === 'nowrap') result = 'Der Container ist einzeilig. Die Zeile ist so hoch wie er selbst, und align-content wirkt nicht.';
    else if (m.wrap === 'wrap')
      result = one
        ? 'Es gibt nur eine Zeile, aber der Container ist mehrzeilig. Die Zeile ist so hoch wie ihr Inhalt, und flex-start schiebt sie nach oben.'
        : 'Zeile 1 liegt oben, Zeile 2 darunter. flex-start meint oben.';
    else
      result = one
        ? 'Anfang und Ende sind senkrecht vertauscht: flex-start schiebt die Zeile nach unten.'
        : 'Zeile 1 liegt unten, Zeile 2 darüber. flex-start meint jetzt unten. In jeder Zeile geht es weiter von links nach rechts.';
  }

  return (
    <MiniPlayground
      title="nowrap, wrap und wrap-reverse"
      task={
        <>
          Bleib erst bei drei Items und wechsle zu <code>wrap</code>. Nimm dann sechs Items und <code>wrap-reverse</code>.
        </>
      }
      onReset={() => {
        setWrap('nowrap');
        setCount('3');
      }}
      controls={
        <>
          <Segmented label="flex-wrap" value={wrap} options={WRAPS} onChange={setWrap} />
          <Segmented
            label="Anzahl Items"
            value={count}
            options={[
              { value: '3', label: '3' },
              { value: '6', label: '6' },
            ]}
            onChange={setCount}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <div className="fwrap-stage">
        <LivePreview
          title="Vorschau: Flex-Container mit align-content: flex-start"
          html={itemsHtml(numbers(Number(count)))}
          css={`${BAND_VISUAL}\n${css}`}
          minHeight={146}
          onRender={(doc) => {
            const v = measureBands(doc);
            if (v) setM({ ...v, wrap });
          }}
        />
        {m && <LineOverlay m={m} />}
      </div>
    </MiniPlayground>
  );
}
