'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/grid-basics.css';

type Cols = '100px 100px 100px' | '1fr 1fr' | 'repeat(3, 1fr)' | 'none';
type Rows = 'none' | '80px 80px';
type AutoRows = 'auto' | '60px' | 'minmax(60px, auto)';
type Flow = 'row' | 'column' | 'row dense';
type Place = 'auto' | 'col5' | 'colm1' | 'full' | 'colm5' | 'row4';

/** Anzahl der Spuren, die grid-template-columns bzw. -rows festlegt (explizites Grid) */
const EXPLICIT_COLS: Record<Cols, number> = { '100px 100px 100px': 3, '1fr 1fr': 2, 'repeat(3, 1fr)': 3, none: 0 };
const EXPLICIT_ROWS: Record<Rows, number> = { none: 0, '80px 80px': 2 };

const PLACE_CSS: Record<Place, string | null> = {
  auto: null,
  col5: 'grid-column: 5;',
  colm1: 'grid-column: -1;',
  full: 'grid-column: 1 / -1;',
  colm5: 'grid-column: -5;',
  row4: 'grid-row: 4;',
};

const START = {
  count: 7,
  cols: '100px 100px 100px' as Cols,
  rows: 'none' as Rows,
  autoRows: 'auto' as AutoRows,
  flow: 'row' as Flow,
  gap: 8,
  place: 'col5' as Place,
  long: false,
};
type State = typeof START;

const LONG_TEXT = '4: Hier steht deutlich mehr Text';

// Nur zur Darstellung, steht nicht im gezeigten Code. Das Overlay (.ov) zeichnet die Seite nach dem Messen hinein.
const VISUAL_CSS = `.stage{position:relative;overflow:auto;padding:30px 42px 28px 36px}
.stage:focus-visible{outline:2px solid #6d28d9;outline-offset:-2px}
.grid{outline:1px dashed #b9a5c4}
.item{padding:6px 8px;border:2px solid #4f8fcf;border-radius:4px;background:#dcecff;color:#1e1226;font:600 14px/1.4 ui-monospace,monospace}
.placed{border-color:#c21366;background:#fbd0e3}
.ov{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
.ov>*{position:absolute;box-sizing:border-box}
.vl{width:0;border-left:2px solid #1d4ed8;margin-left:-1px}
.hl{height:0;border-top:2px solid #1d4ed8;margin-top:-1px}
.vl.imp{border-left-style:dashed;border-left-color:#b45309}
.hl.imp{border-top-style:dashed;border-top-color:#b45309}
.gapb{background:repeating-linear-gradient(45deg,#c2136633 0 3px,transparent 3px 7px)}
.tb{background:#1d4ed8;border-radius:2px}
.tb.imp{background:repeating-linear-gradient(90deg,#b45309 0 5px,transparent 5px 8px)}
.tb.imp.v{background:repeating-linear-gradient(180deg,#b45309 0 5px,transparent 5px 8px)}
.lab{padding:1px 3px;border-radius:3px;background:#fff;color:#1d4ed8;font:700 11px/1.2 ui-monospace,monospace;white-space:nowrap}
.lab.neg{color:#c21366}`;

const px = (n: number) => `${Math.round(n * 10) / 10}px`;

/** "100px [a] 22.5px" → [100, 22.5]. Liniennamen in eckigen Klammern fallen weg. */
function parseTracks(value: string): number[] {
  return value
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((t) => parseFloat(t))
    .filter((n) => Number.isFinite(n));
}

/** Startposition jeder Spur und Endposition der letzten (Linie hinter dem Grid) */
function trackStarts(sizes: number[], gap: number, origin: number) {
  const starts: number[] = [];
  let pos = origin;
  sizes.forEach((s) => {
    starts.push(pos);
    pos += s + gap;
  });
  return starts;
}

interface Axis {
  sizes: number[];
  raw: string;
  gap: number;
  /** Implizite Spuren vor dem expliziten Grid */
  before: number;
  /** Explizite Spuren */
  explicit: number;
}

interface ItemPos {
  n: number;
  placed: boolean;
  /** Linien-Indizes ab der ersten Linie des ganzen Grids (0-basiert), -1 = keine Spur passt */
  c0: number;
  c1: number;
  r0: number;
  r1: number;
}

interface Measured {
  cols: Axis;
  rows: Axis;
  items: ItemPos[];
  /** Items, deren Rechteck zu keiner Spur aus gridTemplateColumns/-Rows passt */
  mismatch: number;
  empty: number;
}

/** Liniennummern eines Linien-Index (0-basiert über das ganze Grid) */
function lineNumbers(i: number, a: Pick<Axis, 'before' | 'explicit'>) {
  const r = i - a.before; // 0 = erste explizite Linie
  return {
    pos: r >= 0 ? r + 1 : null,
    neg: r <= a.explicit ? r - a.explicit - 1 : null,
  };
}

const lineLabel = (i: number, a: Axis) => {
  const { pos, neg } = lineNumbers(i, a);
  return pos !== null ? String(pos) : String(neg);
};

/** Ist die Spur zwischen Linie i und i+1 explizit? */
const isExplicitTrack = (i: number, a: Pick<Axis, 'before' | 'explicit'>) => i >= a.before && i < a.before + a.explicit;

/** Playground: explizites und implizites Grid. Spuren, Linien und Positionen misst der Browser live. */
export default function GridBasicsPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const hasPlaced = s.count >= 2 && s.place !== 'auto';
  const explicitCols = EXPLICIT_COLS[s.cols];
  const explicitRows = EXPLICIT_ROWS[s.rows];
  // grid-column: -5 liegt vor dem expliziten Grid, wenn es weniger als 4 Linien hat: -5 = Linie (Spalten + 2 - 5) ab Start
  const beforeCols = hasPlaced && s.place === 'colm5' ? Math.max(0, 4 - explicitCols) : 0;

  const placeCss = hasPlaced ? PLACE_CSS[s.place] : null;
  const css = `.grid {
  display: grid;
  grid-template-columns: ${s.cols};
  grid-template-rows: ${s.rows};
  grid-auto-rows: ${s.autoRows};
  grid-auto-flow: ${s.flow};
  gap: ${s.gap}px;
}${placeCss ? `\n.placed {\n  ${placeCss}\n}` : ''}`;

  const itemText = (n: number) => (n === 4 && s.long ? LONG_TEXT : String(n));
  const itemClass = (n: number) => (n === 2 && hasPlaced ? 'item placed' : 'item');
  const items = Array.from({ length: s.count }, (_, i) => i + 1);
  const html = `<div class="stage" tabindex="0" role="region" aria-label="Grid mit Linien und Liniennummern"><div class="grid">${items
    .map((n) => `<div class="${itemClass(n)}">${itemText(n)}</div>`)
    .join('')}</div></div>`;
  const shownHtml = `<div class="grid">\n${items.map((n) => `  <div class="${itemClass(n)}">${itemText(n)}</div>`).join('\n')}\n</div>`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const stage = doc.querySelector<HTMLElement>('.stage');
      const grid = doc.querySelector<HTMLElement>('.grid');
      if (!win || !stage || !grid) return;
      stage.querySelector('.ov')?.remove();

      const cs = win.getComputedStyle(grid);
      const colsRaw = cs.gridTemplateColumns;
      const rowsRaw = cs.gridTemplateRows;
      const cols: Axis = { sizes: parseTracks(colsRaw), raw: colsRaw, gap: parseFloat(cs.columnGap) || 0, before: beforeCols, explicit: explicitCols };
      const rows: Axis = { sizes: parseTracks(rowsRaw), raw: rowsRaw, gap: parseFloat(cs.rowGap) || 0, before: 0, explicit: explicitRows };

      // Koordinaten relativ zur Padding Box der .stage (Bezug für das absolut positionierte Overlay)
      const sr = stage.getBoundingClientRect();
      const relX = (x: number) => x - sr.left - stage.clientLeft + stage.scrollLeft;
      const relY = (y: number) => y - sr.top - stage.clientTop + stage.scrollTop;
      const gr = grid.getBoundingClientRect();
      const ox = relX(gr.left) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0);
      const oy = relY(gr.top) + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.paddingTop) || 0);
      const xs = trackStarts(cols.sizes, cols.gap, ox);
      const ys = trackStarts(rows.sizes, rows.gap, oy);
      const xEnd = (i: number) => xs[i] + cols.sizes[i];
      const yEnd = (i: number) => ys[i] + rows.sizes[i];
      const gridW = cols.sizes.length ? xEnd(cols.sizes.length - 1) - ox : 0;
      const gridH = rows.sizes.length ? yEnd(rows.sizes.length - 1) - oy : 0;

      // Position jedes Items aus seinem Rechteck: Welche Spur beginnt bzw. endet an seinen Kanten?
      const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
      const els = Array.from(grid.querySelectorAll<HTMLElement>('.item'));
      let mismatch = 0;
      const itemPos: ItemPos[] = els.map((el, idx) => {
        const r = el.getBoundingClientRect();
        const c0 = xs.findIndex((x) => near(x, relX(r.left)));
        const c1 = cols.sizes.findIndex((_, i) => near(xEnd(i), relX(r.right)));
        const r0 = ys.findIndex((y) => near(y, relY(r.top)));
        const r1 = rows.sizes.findIndex((_, i) => near(yEnd(i), relY(r.bottom)));
        if (c0 < 0 || c1 < 0 || r0 < 0 || r1 < 0) mismatch++;
        return { n: idx + 1, placed: el.classList.contains('placed'), c0, c1: c1 + 1, r0, r1: r1 + 1 };
      });

      // Leere Zellen im ganzen Grid
      const taken = new Set<string>();
      itemPos.forEach((p) => {
        if (p.c0 < 0 || p.r0 < 0) return;
        for (let c = p.c0; c < p.c1; c++) for (let r = p.r0; r < p.r1; r++) taken.add(`${c}/${r}`);
      });
      const empty = cols.sizes.length * rows.sizes.length - taken.size;

      // Overlay zeichnen: Spurbalken, Lücken, Linien, Liniennummern
      const ov = doc.createElement('div');
      ov.className = 'ov';
      ov.setAttribute('aria-hidden', 'true');
      const add = (cls: string, style: Partial<CSSStyleDeclaration>, text?: string) => {
        const d = doc.createElement('div');
        d.className = cls;
        Object.assign(d.style, style);
        if (text) d.textContent = text;
        ov.appendChild(d);
        return d;
      };
      // Spurbalken oberhalb (Spalten) und links (Zeilen)
      cols.sizes.forEach((w, i) =>
        add(`tb${isExplicitTrack(i, cols) ? '' : ' imp'}`, { left: `${xs[i]}px`, top: `${oy - 9}px`, width: `${w}px`, height: '5px' }),
      );
      rows.sizes.forEach((h, i) =>
        add(`tb v${isExplicitTrack(i, rows) ? '' : ' imp'}`, { left: `${ox - 9}px`, top: `${ys[i]}px`, width: '5px', height: `${h}px` }),
      );
      // Lücken (gap)
      if (cols.gap > 0)
        for (let i = 1; i < cols.sizes.length; i++)
          add('gapb', { left: `${xEnd(i - 1)}px`, top: `${oy}px`, width: `${cols.gap}px`, height: `${gridH}px` });
      if (rows.gap > 0)
        for (let i = 1; i < rows.sizes.length; i++)
          add('gapb', { left: `${ox}px`, top: `${yEnd(i - 1)}px`, width: `${gridW}px`, height: `${rows.gap}px` });
      // Linien: am Rand und in der Mitte jeder Lücke
      const linePos = (starts: number[], end: (i: number) => number, n: number, origin: number) =>
        Array.from({ length: n + 1 }, (_, i) => (i === 0 ? origin : i === n ? end(n - 1) : (end(i - 1) + starts[i]) / 2));
      const lx = linePos(xs, xEnd, cols.sizes.length, ox);
      const ly = linePos(ys, yEnd, rows.sizes.length, oy);
      const explicitLine = (i: number, a: Axis) => i >= a.before && i <= a.before + a.explicit;
      lx.forEach((x, i) => {
        add(`vl${explicitLine(i, cols) ? '' : ' imp'}`, { left: `${x}px`, top: `${oy}px`, height: `${gridH}px` });
        const { pos, neg } = lineNumbers(i, cols);
        if (pos !== null) add('lab', { left: `${x}px`, top: `${oy - 12}px`, transform: 'translate(-50%,-100%)' }, String(pos));
        if (neg !== null) add('lab neg', { left: `${x}px`, top: `${oy + gridH + 5}px`, transform: 'translateX(-50%)' }, String(neg));
      });
      ly.forEach((y, i) => {
        add(`hl${explicitLine(i, rows) ? '' : ' imp'}`, { left: `${ox}px`, top: `${y}px`, width: `${gridW}px` });
        const { pos, neg } = lineNumbers(i, rows);
        if (pos !== null) add('lab', { left: `${ox - 12}px`, top: `${y}px`, transform: 'translate(-100%,-50%)' }, String(pos));
        if (neg !== null) add('lab neg', { left: `${ox + gridW + 5}px`, top: `${y}px`, transform: 'translateY(-50%)' }, String(neg));
      });
      stage.appendChild(ov);

      const next: Measured = { cols, rows, items: itemPos, mismatch, empty };
      setM((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    },
    [beforeCols, explicitCols, explicitRows],
  );

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'Spalten (gridTemplateColumns)',
          value: m.cols.sizes.map(px).join(' '),
          hint: trackHint(m.cols),
        },
        {
          label: 'Zeilen (gridTemplateRows)',
          value: m.rows.sizes.map(px).join(' '),
          hint: trackHint(m.rows),
        },
        {
          label: 'Explizites Grid',
          value: `${explicitCols} × ${explicitRows}`,
          hint: 'Spalten × Zeilen aus grid-template-columns/-rows',
        },
        { label: 'Leere Zellen', value: String(m.empty), hint: 'Zellen im ganzen Grid ohne Item' },
        ...(m.mismatch > 0
          ? [{ label: 'Abgleich', value: `${m.mismatch} Item(s) passen nicht`, hint: 'Item-Rechteck liegt auf keiner Spur aus getComputedStyle' }]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Explizit oder implizit?"
      task={
        <p>
          Ändere die Zahl der Items und die Templates. Beobachte, wann der Browser neue Spuren anlegt (gestrichelt, orange) und wie
          sich die Liniennummern verhalten. Oben und links stehen die positiven Nummern, unten und rechts die negativen. Item 2
          (pink) kannst du ausdrücklich platzieren, auch außerhalb des expliziten Grids.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Slider label="Anzahl Items" value={s.count} min={1} max={12} onChange={set('count')} />
          <Select
            label="grid-template-columns"
            value={s.cols}
            options={[
              { value: '100px 100px 100px', label: '100px 100px 100px' },
              { value: '1fr 1fr', label: '1fr 1fr' },
              { value: 'repeat(3, 1fr)', label: 'repeat(3, 1fr)' },
              { value: 'none', label: 'none' },
            ]}
            onChange={set('cols')}
          />
          <Segmented
            label="grid-template-rows"
            value={s.rows}
            options={[
              { value: 'none', label: 'none' },
              { value: '80px 80px', label: '80px 80px' },
            ]}
            onChange={set('rows')}
          />
          <Segmented
            label="grid-auto-rows"
            value={s.autoRows}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '60px', label: '60px' },
              { value: 'minmax(60px, auto)', label: 'minmax(60px, auto)' },
            ]}
            onChange={set('autoRows')}
          />
          <Segmented
            label="grid-auto-flow"
            value={s.flow}
            options={[
              { value: 'row', label: 'row' },
              { value: 'column', label: 'column' },
              { value: 'row dense', label: 'row dense' },
            ]}
            onChange={set('flow')}
          />
          <Slider label="gap" value={s.gap} min={0} max={24} step={2} unit="px" onChange={set('gap')} />
          <Select
            label="Item 2 platzieren"
            value={s.place}
            options={[
              { value: 'auto', label: 'gar nicht (Auto-Placement)' },
              { value: 'col5', label: 'grid-column: 5' },
              { value: 'colm1', label: 'grid-column: -1' },
              { value: 'full', label: 'grid-column: 1 / -1' },
              { value: 'colm5', label: 'grid-column: -5' },
              { value: 'row4', label: 'grid-row: 4' },
            ]}
            onChange={set('place')}
          />
          <Toggle label="Viel Text in Item 4" checked={s.long} onChange={set('long')} hint="zeigt den Unterschied der grid-auto-rows-Werte" />
        </>
      }
      preview={<LivePreview title="Vorschau: explizites und implizites Grid" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={200} onRender={onRender} />}
      aside={m ? <Aside m={m} /> : null}
      computed={computed}
      result={m ? <Explain s={s} m={m} hasPlaced={hasPlaced} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Die Spurgrößen liest die Seite mit <code>getComputedStyle(grid).gridTemplateColumns</code> bzw.{' '}
          <code>gridTemplateRows</code> aus. Laut Spezifikation liefert das bei einem Grid-Container jede Spur einzeln in px,
          explizite und implizite. Die Positionen der Items stammen aus <code>getBoundingClientRect()</code>: Die Seite sucht die
          Spuren, an denen ihre Kanten liegen. Welche Spuren explizit sind, kennt die Seite aus deinen Einstellungen. Linien,
          Nummern, Farben und das Padding der Items dienen nur der Darstellung. Das Padding der Items macht <code>auto</code>-Spuren
          etwas größer.
        </>
      }
    />
  );
}

function trackHint(a: Axis) {
  const total = a.sizes.length;
  const after = total - a.before - a.explicit;
  const parts = [`${a.explicit} explizit`];
  if (a.before > 0) parts.push(`${a.before} implizit davor`);
  if (after > 0) parts.push(`${after} implizit dahinter`);
  return parts.join(', ');
}

/** Legende und Positionstabelle */
function Aside({ m }: { m: Measured }) {
  const id = useId();
  const span = (a: number, b: number, axis: Axis) => {
    if (a < 0 || b <= 0) return '–';
    const imp = Array.from({ length: b - a }, (_, k) => a + k).some((i) => !isExplicitTrack(i, axis));
    // Hat die Startlinie nur eine negative Nummer (vor dem expliziten Grid), das Ende auch negativ zeigen
    const startNeg = lineNumbers(a, axis).pos === null;
    const endNeg = lineNumbers(b, axis).neg;
    const end = startNeg && endNeg !== null ? String(endNeg) : lineLabel(b, axis);
    return { text: `${lineLabel(a, axis)} → ${end}`, imp };
  };
  return (
    <div className="gg-aside">
      <ul className="gg-legend">
        <li>
          <span className="gg-sw gg-sw-exp" aria-hidden="true" /> explizite Spur/Linie
        </li>
        <li>
          <span className="gg-sw gg-sw-imp" aria-hidden="true" /> implizite Spur/Linie
        </li>
        <li>
          <span className="gg-sw gg-sw-gap" aria-hidden="true" /> gap
        </li>
        <li>
          <span className="gg-num">3</span> positive, <span className="gg-num gg-neg">-1</span> negative Nummer
        </li>
      </ul>
      <h4 className="pg-sub" id={id}>
        Position der Items (gemessen)
      </h4>
      <div className="gg-scroll" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="gg-table">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Zeile (Linien)</th>
              <th scope="col">Spalte (Linien)</th>
              <th scope="col">Spuren (Zeile / Spalte)</th>
            </tr>
          </thead>
          <tbody>
            {m.items.map((p) => {
              const r = span(p.r0, p.r1, m.rows);
              const c = span(p.c0, p.c1, m.cols);
              const kind = (x: typeof r) => (typeof x === 'object' ? (x.imp ? 'implizit' : 'explizit') : '–');
              return (
                <tr key={p.n} className={p.placed ? 'is-placed' : undefined}>
                  <th scope="row">{p.placed ? `${p.n} (platziert)` : p.n}</th>
                  <td>{typeof r === 'object' ? r.text : r}</td>
                  <td>{typeof c === 'object' ? c.text : c}</td>
                  <td>
                    {kind(r)} / {kind(c)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Erklärt, warum implizite Spuren entstanden sind. Grundlage sind die gemessenen Werte. */
function Explain({ s, m, hasPlaced }: { s: State; m: Measured; hasPlaced: boolean }) {
  const parts: ReactNode[] = [];
  const ec = m.cols.explicit;
  const er = m.rows.explicit;
  const afterCols = m.cols.sizes.length - m.cols.before - ec;
  const afterRows = m.rows.sizes.length - er;
  const column = s.flow === 'column';
  const placed = m.items.find((p) => p.placed);

  parts.push(
    <p key="exp">
      Das <strong>explizite Grid</strong> hat {ec} {ec === 1 ? 'Spalte' : 'Spalten'} und {er} {er === 1 ? 'Zeile' : 'Zeilen'}
      {er === 0 || ec === 0 ? <> (<code>none</code> legt keine Spuren an)</> : null}. Es hat also {ec + 1} {ec === 0 ? 'Spaltenlinie' : 'Spaltenlinien'} und {er + 1}{' '}
      {er === 0 ? 'Zeilenlinie' : 'Zeilenlinien'}. Linie <code>1</code> ist sein Anfang, Linie <code>-1</code> sein Ende.
    </p>,
  );

  // Implizite Zeilen
  if (afterRows > 0) {
    parts.push(
      <p key="rows">
        {afterRows} {afterRows === 1 ? 'Zeile ist' : 'Zeilen sind'} <strong>implizit</strong>.{' '}
        {er === 0 ? (
          'Ohne explizite Zeilen ist jede Zeile implizit.'
        ) : column ? (
          <>
            Item 2 liegt mit <code>grid-row: 4</code> hinter dem expliziten Grid.
          </>
        ) : (
          <>
            Die Items passen nicht in die expliziten Zeilen, also legt das Auto-Placement neue an
            {s.place === 'row4' && hasPlaced ? <> (dazu kommt <code>grid-row: 4</code> von Item 2)</> : null}.
          </>
        )}{' '}
        Ihre Höhe kommt aus <code>grid-auto-rows: {s.autoRows}</code>, nicht aus <code>grid-template-rows</code>.
        {s.autoRows === '60px' && s.long ? ' Ist der Text höher als 60px, ragt er aus dem Item heraus.' : ''}
        {s.autoRows === 'minmax(60px, auto)' ? ' Mindestens 60px, bei mehr Inhalt höher.' : ''}
      </p>,
    );
  }

  // Implizite Spalten
  if (afterCols > 0 || m.cols.before > 0) {
    let why: ReactNode;
    if (ec === 0 && !(hasPlaced && s.place === 'colm5')) {
      why = <>Ohne explizite Spalten ist jede Spalte implizit</>;
    } else if (column &&(!hasPlaced || !['col5', 'colm1', 'colm5'].includes(s.place))) {
      why = (
        <>
          Mit <code>grid-auto-flow: column</code> füllt das Auto-Placement Spalte für Spalte
          {er === 0 ? <>. Ohne explizite Zeilen gibt es nur eine Zeile, also bekommt jedes weitere Item eine neue Spalte</> : null}
        </>
      );
    } else if (hasPlaced && s.place === 'col5') {
      why = (
        <>
          <code>grid-column: 5</code> heißt: Start an Linie 5, eine Spur breit. Das explizite Grid endet an Linie {ec + 1}, also legt der
          Browser Spalten bis Linie 6 an
        </>
      );
    } else if (hasPlaced && s.place === 'colm1') {
      why = (
        <>
          <code>grid-column: -1</code> heißt: Start an der <strong>letzten expliziten Linie</strong>, eine Spur breit. Rechts davon gibt
          es keine explizite Spalte, also entsteht eine implizite. <code>-1</code> ist nicht „die letzte Spalte“
        </>
      );
    } else if (hasPlaced && s.place === 'colm5') {
      why = (
        <>
          <code>grid-column: -5</code> zählt vom Ende des expliziten Grids rückwärts. Es hat nur {ec + 1} Linien, also liegt Linie -5
          davor. Der Browser legt {m.cols.before} {m.cols.before === 1 ? 'Spalte' : 'Spalten'} <strong>vor</strong> dem expliziten Grid an.
          Linie <code>1</code> bleibt, wo sie war. Die neuen Linien davor erreichst du nur mit negativen Zahlen
        </>
      );
    } else {
      why = <>Items liegen außerhalb der expliziten Spalten</>;
    }
    // Bei grid-auto-flow: column legt zusätzlich das Auto-Placement Spalten an
    const flowToo = column && ec > 0 && hasPlaced && ['col5', 'colm1', 'colm5'].includes(s.place);
    parts.push(
      <p key="cols">
        {afterCols + m.cols.before} {afterCols + m.cols.before === 1 ? 'Spalte ist' : 'Spalten sind'} <strong>implizit</strong>. {why}.
        {flowToo ? (
          <>
            {' '}
            Dazu kommt <code>grid-auto-flow: column</code>: Passen die übrigen Items nicht in die vorhandenen Spalten, legt das
            Auto-Placement weitere an.
          </>
        ) : null}
        Ihre Breite kommt aus <code>grid-auto-columns</code> (hier der Startwert <code>auto</code>).
      </p>,
    );
  }

  // Sonderfälle der Platzierung
  if (hasPlaced && s.place === 'full' && placed) {
    parts.push(
      <p key="full">
        {ec === 0 ? (
          <>
            Ohne explizite Spalten sind Linie <code>1</code> und Linie <code>-1</code> dieselbe Linie. Sind Start und Ende gleich, lässt der
            Browser das Ende weg. Item 2 ist deshalb nur eine Spalte breit.
          </>
        ) : (
          <>
            <code>grid-column: 1 / -1</code> spannt über alle <strong>expliziten</strong> Spalten ({ec}). Implizite Spalten zählen nicht
            mit.
          </>
        )}
      </p>,
    );
  }
  if (hasPlaced && s.place === 'row4') {
    parts.push(
      <p key="row4">
        <code>grid-row: 4</code> legt nur die Zeile fest. Die Spalte sucht das Auto-Placement. Items mit fester Zeile platziert es zuerst.
      </p>,
    );
  }
  if (!hasPlaced && s.place !== 'auto') {
    parts.push(
      <p key="none">Item 2 gibt es erst ab zwei Items. Gerade wird nichts ausdrücklich platziert.</p>,
    );
  }

  // Lücken und dense
  if (m.empty > 0) {
    parts.push(
      <p key="holes">
        {m.empty} {m.empty === 1 ? 'Zelle bleibt' : 'Zellen bleiben'} leer.
        {s.flow === 'row dense'
          ? ' Mit dense füllt das Auto-Placement frühere Lücken auf, soweit Items hineinpassen. Was übrig bleibt, liegt am Ende des Grids oder neben dem platzierten Item.'
          : s.flow === 'row' && hasPlaced
            ? ' Das Auto-Placement geht standardmäßig nur vorwärts und springt nicht zurück. Probier row dense.'
            : ''}
      </p>,
    );
  }
  if (m.mismatch > 0) {
    parts.push(
      <p key="mm" className="gg-warn">
        Achtung: Bei {m.mismatch} Item(s) passt das gemessene Rechteck nicht zu den Spuren aus <code>getComputedStyle</code>. Die
        Positionen in der Tabelle sind dann unvollständig.
      </p>,
    );
  }
  if (s.gap > 0) {
    parts.push(
      <p key="gap">
        <code>gap: {s.gap}px</code> ist keine Spur. Die Spezifikation behandelt es so, als wären die Linien dazwischen {s.gap}px dick.
        Deshalb liegen die Nummern in der Mitte der Lücke. Zwischen Spuren am Rand gibt es keine Lücke.
      </p>,
    );
  }
  return <>{parts}</>;
}
