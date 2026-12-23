'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { drawGridLines, GRID_LINES_CSS } from './gridOverlay';
import '../../../../styles/demos/grid-basics.css';

// Drei kleine Demos zur Lektion „Grid-Grundlagen“. Spuren und Positionen misst der Browser.
// Welche Spuren explizit sind, weiß die Demo aus den Einstellungen. Das steht in keinem Messwert.

const fmt = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })}px`;

function Legend({ children }: { children?: ReactNode }) {
  return (
    <ul className="gg-legend">
      <li>
        <span className="gg-sw" aria-hidden="true" /> explizit
      </li>
      <li>
        <span className="gg-sw gg-sw-imp" aria-hidden="true" /> implizit
      </li>
      {children}
    </ul>
  );
}

/* ---------- 1. Implizite Zeilen ---------- */

const EXPLICIT_ROWS = 2;

export function GridImplicitRowsDemo() {
  const [count, setCount] = useState(7);
  const [auto, setAuto] = useState<'auto' | '52px'>('auto');
  const [heights, setHeights] = useState<number[]>([]);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: 40px 40px;
  grid-auto-rows: ${auto};
  gap: 8px;
}`;
  const items = Array.from({ length: count }, (_, i) => `<div class="item">${i + 1}</div>`);

  return (
    <MiniPlayground
      title="Wer legt Zeile 3 an?"
      task="Zwei Zeilen sind festgelegt, je 40px hoch. Ändere die Zahl der Items."
      onReset={() => {
        setCount(7);
        setAuto('auto');
      }}
      controls={
        <>
          <Slider label="Anzahl Items" value={count} min={1} max={9} onChange={setCount} />
          <Segmented
            label="grid-auto-rows"
            value={auto}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '52px', label: '52px' },
            ]}
            onChange={setAuto}
          />
        </>
      }
      result={
        heights.length > EXPLICIT_ROWS ? (
          <>
            Zeile 3 ist implizit, der Browser hat sie angelegt. <code>grid-auto-rows</code> bestimmt ihre Höhe.
          </>
        ) : (
          'Alle Items passen in die zwei expliziten Zeilen. Ab dem siebten Item kommt eine Zeile dazu.'
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: <Facts items={heights.map((h, i) => ({ label: `Zeile ${i + 1}, ${i < EXPLICIT_ROWS ? 'explizit' : 'implizit'}`, value: fmt(h) }))} />,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Grid mit nummerierten Zeilenlinien"
        html={`<div class="stage"><div class="grid">${items.join('')}</div></div>`}
        css={`${GRID_LINES_CSS}\n.stage{padding-block:14px}\n${css}`}
        minHeight={120}
        onRender={(doc) => {
          const g = drawGridLines(doc, { rows: { explicit: EXPLICIT_ROWS }, negative: true });
          if (g) setHeights(g.rows);
        }}
      />
      <Legend>
        <li>links: von vorn gezählt, rechts: vom Ende</li>
      </Legend>
    </MiniPlayground>
  );
}

/* ---------- 2. grid-column mit Liniennummern ---------- */

type Place = '1 / -1' | '-2 / -1' | '-1' | '5' | '-5';
const PLACES: { value: Place; label: string }[] = [
  { value: '1 / -1', label: 'grid-column: 1 / -1' },
  { value: '-2 / -1', label: 'grid-column: -2 / -1' },
  { value: '-1', label: 'grid-column: -1' },
  { value: '5', label: 'grid-column: 5' },
  { value: '-5', label: 'grid-column: -5' },
];

const PLACE_RESULT: Record<Place, ReactNode> = {
  '1 / -1': 'A reicht über alle drei expliziten Spalten.',
  '-2 / -1': 'Zwischen Linie -2 und Linie -1 liegt die letzte explizite Spalte.',
  '-1': 'Linie -1 ist das Ende des expliziten Grids. A beginnt dort und steht in einer impliziten Spalte dahinter.',
  '5': 'Das explizite Grid endet an Linie 4. Der Browser legt implizite Spalten an, bis Linie 5 und Linie 6 da sind.',
  '-5': 'Linie -5 liegt vor dem expliziten Grid. Links entsteht eine implizite Spalte, Linie 1 bleibt an ihrem Platz.',
};

export function GridLineNumbersDemo() {
  const [place, setPlace] = useState<Place>('1 / -1');
  const [extra, setExtra] = useState(false);
  const [m, setM] = useState<{ widths: number[]; col: [number, number] | null } | null>(null);
  const before = place === '-5' ? 1 : 0;
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-columns: 40px;
  gap: 8px;
}

.a {
  grid-column: ${place};
}${
    extra
      ? `

.b {
  grid-column: 4;
  grid-row: 1;
}`
      : ''
  }`;
  const html = `<div class="stage"><div class="grid"><div class="item a pink">A</div>${
    extra ? '<div class="item b">B</div>' : ''
  }<div class="item">1</div><div class="item">2</div><div class="item">3</div></div></div>`;

  return (
    <MiniPlayground
      title="Wo landet Item A?"
      task="Sag vorher, wo A steht. Die Nummern gehören zu den Linien, nicht zu den Spalten."
      onReset={() => {
        setPlace('1 / -1');
        setExtra(false);
      }}
      controls={
        <>
          <Select label="Item A" value={place} options={PLACES} onChange={setPlace} />
          <Toggle label="Item B in Spalte 4" checked={extra} onChange={setExtra} />
        </>
      }
      result={
        <>
          {PLACE_RESULT[place]}
          {place === '1 / -1' && extra && ' Die implizite Spalte mit B gehört nicht dazu.'}
        </>
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                ...m.widths.map((w, i) => {
                  const n = i - before + 1;
                  return {
                    label: n < 1 ? 'Implizite Spalte davor' : `Spalte ${n}, ${n <= 3 ? 'explizit' : 'implizit'}`,
                    value: fmt(w),
                  };
                }),
                {
                  label: 'A liegt zwischen',
                  value: !m.col ? 'nicht messbar' : m.col[0] < 1 ? 'Linie -5 und -4' : `Linie ${m.col[0]} und ${m.col[1]}`,
                },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Grid mit nummerierten Spaltenlinien"
        html={html}
        css={`${GRID_LINES_CSS}\n.stage{padding-inline:14px}\n${css}`}
        minHeight={130}
        onRender={(doc) => {
          const g = drawGridLines(doc, { cols: { explicit: 3, before }, negative: true });
          const a = doc.querySelector('.a');
          if (g && a) setM({ widths: g.cols, col: g.locate(a).col });
        }}
      />
      <Legend>
        <li>oben: von vorn gezählt, unten: vom Ende</li>
      </Legend>
    </MiniPlayground>
  );
}

/* ---------- 3. Lücken und dense ---------- */

type Span = '1' | '2' | '3';

export function GridDenseDemo() {
  const [span, setSpan] = useState<Span>('3');
  const [flow, setFlow] = useState<'row' | 'row dense'>('row');
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-auto-flow: ${flow};
  gap: 8px;
}

.item-2 {
  grid-column: span ${span};
}`;
  const html = `<div class="grid">${[1, 2, 3, 4, 5].map((n) => `<div class="item item-${n}${n === 2 ? ' pink' : ''}">${n}</div>`).join('')}</div>`;

  return (
    <MiniPlayground
      title="Wer füllt die Lücke?"
      task={
        <>
          In Zeile 1 bleiben zwei Zellen leer. Schalte auf <code>row dense</code>.
        </>
      }
      onReset={() => {
        setSpan('3');
        setFlow('row');
      }}
      controls={
        <>
          <Segmented
            label="grid-auto-flow"
            value={flow}
            options={[
              { value: 'row', label: 'row' },
              { value: 'row dense', label: 'row dense' },
            ]}
            onChange={setFlow}
          />
          <Segmented
            label="grid-column von Item 2"
            value={span}
            options={[
              { value: '1', label: 'span 1' },
              { value: '2', label: 'span 2' },
              { value: '3', label: 'span 3' },
            ]}
            onChange={setSpan}
          />
        </>
      }
      result={
        span !== '3'
          ? 'Item 2 passt noch in Zeile 1. Es gibt keine Lücke, dense ändert nichts.'
          : flow === 'row'
            ? 'Item 2 passt nicht mehr in Zeile 1. Die Lücke bleibt, denn das Auto-Placement geht nur vorwärts.'
            : 'Item 3 und Item 4 füllen die Lücke. Sie stehen jetzt sichtbar vor Item 2, im HTML aber dahinter.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Grid mit fünf Items" html={html} css={`${GRID_LINES_CSS}\nbody{padding:14px}\n${css}`} minHeight={134} />
    </MiniPlayground>
  );
}
