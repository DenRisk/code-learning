'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/grid-auto-flow.css';

type Items = 'unset' | 'normal' | 'stretch' | 'start' | 'center' | 'end' | 'baseline';
type Self = 'auto' | 'stretch' | 'start' | 'center' | 'end';
type Margin = 'none' | 'auto' | 'inline-start';
type Tracks = '72px' | 'auto' | '1fr';
type Content = 'normal' | 'start' | 'center' | 'end' | 'space-between' | 'space-around' | 'space-evenly' | 'stretch';
type Align = 'stretch' | 'start' | 'center' | 'end' | 'baseline';

const START = {
  ji: 'unset' as Items,
  ai: 'unset' as Items,
  js: 'auto' as Self,
  as: 'auto' as Self,
  margin: 'none' as Margin,
  tracks: '72px' as Tracks,
  jc: 'normal' as Content,
  ac: 'normal' as Content,
  short: false,
};
type State = typeof START;

/** Grid-Bereiche der fünf Items (Zeile, Spalte, Spalten-span). Das Auto-Placement legt sie so ab: 3 Spalten, Item 5 mit span 2. */
const AREAS = [
  { r: 1, c: 1, cs: 1 },
  { r: 1, c: 2, cs: 1 },
  { r: 1, c: 3, cs: 1 },
  { r: 2, c: 1, cs: 1 },
  { r: 2, c: 2, cs: 2 },
];
const IMG_INDEX = 2;
// Ein selbst geschriebenes SVG-Quadrat, 40 × 40 als natürliche Größe
const IMG_SRC =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='6' fill='%23f59e0b'/%3E%3Cpath d='M8 30 18 16l6 8 4-5 6 11z' fill='%23fff'/%3E%3C/svg%3E";

const VISUAL_CSS = `.grid{position:relative;outline:1px dashed #b9a5c4}
.item{box-sizing:border-box;padding:4px 6px;border:2px solid #4f8fcf;border-radius:4px;background:#dcecff;color:#1e1226;font:600 14px/1.3 ui-monospace,monospace}
.item.sel{border-color:#c21366;background:#fbd0e3}
img.item{padding:0;background:none;border-color:#b45309}
.area{position:absolute;inset:0;box-sizing:border-box;border:2px dashed #16a34a;border-radius:2px;pointer-events:none}
.probe{position:absolute;visibility:hidden}`;

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
interface ItemMeasure {
  area: Box;
  item: Box;
}
interface Measured {
  items: ItemMeasure[];
  cols: { start: number; end: number }[];
  rows: { start: number; end: number }[];
  content: Box;
  gap: number;
  justifyItems: string;
  alignItems: string;
  justifySelf: string;
  alignSelf: string;
  imgLoaded: boolean;
}

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const LABEL: Record<string, string> = {
  stretch: 'gestreckt',
  start: 'Start',
  center: 'Mitte',
  end: 'Ende',
  baseline: 'Grundlinie',
  fills: 'füllt den Bereich',
  other: 'verschoben',
};

/** Was unsere eigene Auflösung erwartet (Box Alignment 3, CSS Grid 2 Abschnitt 6.2 und 11) */
function expectAxis(s: State, i: number, axis: 'x' | 'y'): Align {
  if (i === 1 && s.margin === 'auto') return 'center';
  if (i === 1 && s.margin === 'inline-start' && axis === 'x') return 'end';
  const self = i === 1 ? (axis === 'x' ? s.js : s.as) : 'auto';
  const v: Items | Self = self === 'auto' ? (axis === 'x' ? s.ji : s.ai) : self;
  if (v === 'unset' || v === 'normal') return i === IMG_INDEX ? 'start' : 'stretch';
  return v as Align;
}

function classify(item: [number, number], area: [number, number]): string {
  const s0 = item[0] - area[0];
  const e0 = area[1] - item[1];
  if (Math.abs(s0) < 1 && Math.abs(e0) < 1) return 'fills';
  if (Math.abs(s0) < 1) return 'start';
  if (Math.abs(e0) < 1) return 'end';
  if (Math.abs(s0 - e0) < 1) return 'center';
  return 'other';
}

/** Passt die Messung zur Erwartung? "füllt" passt zu allem (ein Item, das so groß ist wie sein Bereich, kann man nicht unterscheiden). */
function agrees(expected: Align, measured: string) {
  if (expected === 'baseline') return null;
  if (measured === 'fills') return true;
  return expected === measured;
}

/** Erwarteter Versatz der ersten Spur und zusätzlicher Abstand zwischen Spuren (Content Distribution) */
function distribute(mode: Content, free: number, n: number) {
  if (free <= 0.5) return { offset: 0, extra: 0 };
  switch (mode) {
    case 'center':
      return { offset: free / 2, extra: 0 };
    case 'end':
      return { offset: free, extra: 0 };
    case 'space-between':
      return n > 1 ? { offset: 0, extra: free / (n - 1) } : { offset: 0, extra: 0 };
    case 'space-around':
      return { offset: free / (2 * n), extra: free / n };
    case 'space-evenly':
      return { offset: free / (n + 1), extra: free / (n + 1) };
    default:
      // normal, start, stretch: Bei festen Spuren bleibt der Platz am Ende. auto-Spuren hätte stretch schon vergrößert.
      return { offset: 0, extra: 0 };
  }
}

export default function GridAlignPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  // CSS zusammenbauen (Langform oder place-*)
  const containerAlign: string[] = [];
  if (s.short) {
    if (s.ai !== 'unset' || s.ji !== 'unset') containerAlign.push(`place-items: ${s.ai === 'unset' ? 'normal' : s.ai} ${s.ji === 'unset' ? 'legacy' : s.ji};`);
    if (s.ac !== 'normal' || s.jc !== 'normal') containerAlign.push(`place-content: ${s.ac} ${s.jc};`);
  } else {
    if (s.ji !== 'unset') containerAlign.push(`justify-items: ${s.ji};`);
    if (s.ai !== 'unset') containerAlign.push(`align-items: ${s.ai};`);
    if (s.jc !== 'normal') containerAlign.push(`justify-content: ${s.jc};`);
    if (s.ac !== 'normal') containerAlign.push(`align-content: ${s.ac};`);
  }
  const selDecl: string[] = [];
  if (s.short) {
    if (s.as !== 'auto' || s.js !== 'auto') selDecl.push(`place-self: ${s.as} ${s.js};`);
  } else {
    if (s.js !== 'auto') selDecl.push(`justify-self: ${s.js};`);
    if (s.as !== 'auto') selDecl.push(`align-self: ${s.as};`);
  }
  if (s.margin === 'auto') selDecl.push('margin: auto;');
  if (s.margin === 'inline-start') selDecl.push('margin-inline-start: auto;');

  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, ${s.tracks});
  grid-template-rows: repeat(2, ${s.tracks});
  gap: 8px;
  height: 220px;${containerAlign.map((d) => `\n  ${d}`).join('')}
}
.big { font-size: 28px; }
.wide { grid-column: span 2; }${selDecl.length ? `\n.sel {\n${selDecl.map((d) => `  ${d}`).join('\n')}\n}` : ''}`;

  const html = `<div class="grid"><div class="item big">Ag</div><div class="item sel">2</div><img class="item" src="${IMG_SRC}" alt="Bild 40 × 40"><div class="item">4</div><div class="item wide">5 (span 2)</div></div>`;
  const shownHtml = `<div class="grid">
  <div class="big">Ag</div>
  <div class="sel">2</div>
  <img src="quadrat.svg" alt="…"> <!-- 40 × 40 -->
  <div>4</div>
  <div class="wide">5 (span 2)</div>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const measure = (tries: number) => {
      const win = doc.defaultView;
      const grid = doc.querySelector<HTMLElement>('.grid');
      if (!win || !grid) return;
      const img = grid.querySelector('img');
      const imgLoaded = !!img && img.complete && img.naturalWidth > 0;
      if (!imgLoaded && tries < 10) {
        window.setTimeout(() => measure(tries + 1), 100);
      }
      grid.querySelectorAll('.area, .probe').forEach((el) => el.remove());
      const box = (r: DOMRect): Box => ({ x0: r.left, x1: r.right, y0: r.top, y1: r.bottom });
      const mk = (cls: string, style: string) => {
        const d = doc.createElement('div');
        d.className = cls;
        d.setAttribute('aria-hidden', 'true');
        d.setAttribute('style', style);
        grid.appendChild(d);
        return d;
      };
      const colP = [1, 2, 3].map((c) => mk('probe', `grid-column:${c} / span 1;left:0;right:0;top:0;height:0`));
      const rowP = [1, 2].map((r) => mk('probe', `grid-row:${r} / span 1;top:0;bottom:0;left:0;width:0`));
      const cols = colP.map((p) => {
        const r = p.getBoundingClientRect();
        return { start: r.left, end: r.right };
      });
      const rows = rowP.map((p) => {
        const r = p.getBoundingClientRect();
        return { start: r.top, end: r.bottom };
      });
      colP.concat(rowP).forEach((p) => p.remove());

      const els = Array.from(grid.querySelectorAll<HTMLElement>('.item'));
      const items: ItemMeasure[] = els.map((el, i) => {
        const a = AREAS[i];
        const areaEl = mk('area', `grid-area:${a.r} / ${a.c} / span 1 / span ${a.cs}`);
        return { area: box(areaEl.getBoundingClientRect()), item: box(el.getBoundingClientRect()) };
      });
      const gr = grid.getBoundingClientRect();
      const cs = win.getComputedStyle(grid);
      const content: Box = {
        x0: gr.left + grid.clientLeft + (parseFloat(cs.paddingLeft) || 0),
        x1: gr.left + grid.clientLeft + grid.clientWidth - (parseFloat(cs.paddingRight) || 0),
        y0: gr.top + grid.clientTop + (parseFloat(cs.paddingTop) || 0),
        y1: gr.top + grid.clientTop + grid.clientHeight - (parseFloat(cs.paddingBottom) || 0),
      };
      const sel = grid.querySelector<HTMLElement>('.sel');
      const ss = sel ? win.getComputedStyle(sel) : null;
      const next: Measured = {
        items,
        cols,
        rows,
        content,
        gap: parseFloat(cs.columnGap) || 0,
        justifyItems: cs.justifyItems,
        alignItems: cs.alignItems,
        justifySelf: ss?.justifySelf ?? '',
        alignSelf: ss?.alignSelf ?? '',
        imgLoaded,
      };
      setM((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    measure(0);
  }, []);

  // Spuren: gemessen gegen eigene Rechnung
  const axisCheck = (tracks: { start: number; end: number }[], c0: number, c1: number, gap: number, mode: Content) => {
    const sizes = tracks.map((t) => t.end - t.start);
    const free = c1 - c0 - sizes.reduce((a, b) => a + b, 0) - gap * (tracks.length - 1);
    const exp = distribute(mode, free, tracks.length);
    const offset = tracks.length ? tracks[0].start - c0 : 0;
    const spacing = tracks.length > 1 ? tracks[1].start - tracks[0].end : gap;
    const ok = Math.abs(offset - exp.offset) < 1 && Math.abs(spacing - (gap + exp.extra)) < 1;
    return { sizes, free, offset, spacing, exp, ok };
  };
  const colCheck = m ? axisCheck(m.cols, m.content.x0, m.content.x1, m.gap, s.jc) : null;
  const rowCheck = m ? axisCheck(m.rows, m.content.y0, m.content.y1, m.gap, s.ac) : null;

  const rowsOut = m
    ? m.items.map((it, i) => {
        const hx = classify([it.item.x0, it.item.x1], [it.area.x0, it.area.x1]);
        const vy = classify([it.item.y0, it.item.y1], [it.area.y0, it.area.y1]);
        const ex = expectAxis(s, i, 'x');
        const ey = expectAxis(s, i, 'y');
        return { i, it, hx, vy, ex, ey, okx: agrees(ex, hx), oky: agrees(ey, vy) };
      })
    : [];
  const bad = rowsOut.filter((r) => r.okx === false || r.oky === false).length + (colCheck && !colCheck.ok ? 1 : 0) + (rowCheck && !rowCheck.ok ? 1 : 0);

  const computed: ComputedValue[] =
    m && colCheck && rowCheck
      ? [
          { label: 'justify-items / align-items (Container)', value: `${m.justifyItems} / ${m.alignItems}`, hint: 'getComputedStyle im Vorschau-Dokument' },
          { label: 'justify-self / align-self (Item 2)', value: `${m.justifySelf} / ${m.alignSelf}`, hint: 'auto heißt: Wert des Containers gilt' },
          {
            label: 'Spalten',
            value: `${colCheck.sizes.map(fmt).join(' ')} px`,
            hint: `Versatz ${fmt(colCheck.offset)}px, Abstand ${fmt(colCheck.spacing)}px, freier Platz ${fmt(Math.max(0, colCheck.free))}px`,
          },
          {
            label: 'Zeilen',
            value: `${rowCheck.sizes.map(fmt).join(' ')} px`,
            hint: `Versatz ${fmt(rowCheck.offset)}px, Abstand ${fmt(rowCheck.spacing)}px, freier Platz ${fmt(Math.max(0, rowCheck.free))}px`,
          },
          { label: 'Abgleich mit eigener Rechnung', value: bad === 0 ? 'stimmt überein' : `${bad} Abweichung(en)`, hint: 'Spuren und Ausrichtung jedes Items' },
        ]
      : [];

  const itemOpts = (withBaseline: boolean) =>
    [
      { value: 'unset' as Items, label: 'nicht gesetzt (Startwert)' },
      { value: 'normal' as Items, label: 'normal' },
      { value: 'stretch' as Items, label: 'stretch' },
      { value: 'start' as Items, label: 'start' },
      { value: 'center' as Items, label: 'center' },
      { value: 'end' as Items, label: 'end' },
      ...(withBaseline ? [{ value: 'baseline' as Items, label: 'baseline' }] : []),
    ];
  const selfOpts = (['auto', 'stretch', 'start', 'center', 'end'] as const).map((v) => ({ value: v, label: v }));
  const contentOpts = (['normal', 'start', 'center', 'end', 'space-between', 'space-around', 'space-evenly', 'stretch'] as const).map((v) => ({
    value: v,
    label: v,
  }));

  return (
    <Playground
      title="Ausrichtung: Item gegen Grid-Bereich"
      task={
        <p>
          Grün gestrichelt ist der <strong>Grid-Bereich</strong> jedes Items, die farbige Box das Item selbst. Ändere die
          Ausrichtung am Container, an Item 2 (pink) und die Spurgrößen. Die Seite misst beide Rechtecke und vergleicht das Ergebnis
          mit dem, was die Spezifikation erwarten lässt. Item 3 ist ein Bild.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="justify-items" value={s.ji} options={itemOpts(false)} onChange={set('ji')} />
          <Select label="align-items" value={s.ai} options={itemOpts(true)} onChange={set('ai')} />
          <Select label="justify-self (Item 2)" value={s.js} options={selfOpts} onChange={set('js')} />
          <Select label="align-self (Item 2)" value={s.as} options={selfOpts} onChange={set('as')} />
          <Segmented
            label="Margin an Item 2"
            value={s.margin}
            options={[
              { value: 'none', label: 'keine' },
              { value: 'auto', label: 'margin: auto' },
              { value: 'inline-start', label: 'inline-start: auto' },
            ]}
            onChange={set('margin')}
          />
          <Segmented
            label="Spurgröße (Spalten und Zeilen)"
            value={s.tracks}
            options={[
              { value: '72px', label: '72px' },
              { value: 'auto', label: 'auto' },
              { value: '1fr', label: '1fr' },
            ]}
            onChange={set('tracks')}
          />
          <Select label="justify-content" value={s.jc} options={contentOpts} onChange={set('jc')} />
          <Select label="align-content" value={s.ac} options={contentOpts} onChange={set('ac')} />
          <Toggle label="Als place-* schreiben" checked={s.short} onChange={set('short')} hint="gleiche Wirkung, andere Schreibweise" />
        </>
      }
      preview={<LivePreview title="Vorschau: Ausrichtung im Grid" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={250} onRender={onRender} />}
      aside={m ? <AlignAside rows={rowsOut} /> : null}
      computed={computed}
      result={m && colCheck && rowCheck ? <AlignExplain s={s} m={m} colCheck={colCheck} rowCheck={rowCheck} bad={bad} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Gemessen: Grid-Bereiche über unsichtbare bzw. gestrichelte, absolut positionierte Elemente mit <code>grid-area</code>{' '}
          (ihr Bezugsrechteck ist der Grid-Bereich), Items und Spuren mit <code>getBoundingClientRect()</code>, die Werte oben mit{' '}
          <code>getComputedStyle</code>. Erwartet: eine eigene, vereinfachte Auflösung der Werte (<code>normal</code> wirkt wie{' '}
          <code>stretch</code>, beim Bild wie <code>start</code>; auto-Margins gewinnen) und eine eigene Rechnung für{' '}
          <code>justify-content</code>/<code>align-content</code>. Ist ein Item genau so groß wie sein Bereich, lässt sich Start, Mitte
          und Ende nicht unterscheiden. Die Tabelle zeigt dann „füllt den Bereich“. <code>baseline</code> rechnet die Seite nicht nach.
          Rahmen, Farben und Padding der Items dienen der Darstellung.
        </>
      }
    />
  );
}

function AlignAside({
  rows,
}: {
  rows: { i: number; it: ItemMeasure; hx: string; vy: string; ex: Align; ey: Align; okx: boolean | null; oky: boolean | null }[];
}) {
  const id = useId();
  const size = (b: Box) => `${fmt(b.x1 - b.x0)} × ${fmt(b.y1 - b.y0)}`;
  const cell = (meas: string, exp: Align, ok: boolean | null) => (
    <>
      {LABEL[meas]}
      <span className="gaf-small"> (erwartet: {LABEL[exp]}{ok === false ? ', weicht ab' : ''})</span>
    </>
  );
  return (
    <div className="gaf-aside">
      <ul className="gaf-legend">
        <li>
          <span className="gaf-sw gaf-sw-area" aria-hidden="true" /> Grid-Bereich
        </li>
        <li>
          <span className="gaf-sw gaf-sw-item" aria-hidden="true" /> Item
        </li>
        <li>
          <span className="gaf-sw gaf-sw-fix" aria-hidden="true" /> Item 2 (eigene Ausrichtung)
        </li>
      </ul>
      <h4 className="pg-sub" id={id}>
        Item gegen Grid-Bereich (gemessen)
      </h4>
      <div className="gaf-scroll" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="gaf-table">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Bereich (px)</th>
              <th scope="col">Item (px)</th>
              <th scope="col">Waagerecht</th>
              <th scope="col">Senkrecht</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.i} className={r.okx === false || r.oky === false ? 'gaf-bad' : undefined}>
                <th scope="row">{r.i === IMG_INDEX ? '3 (Bild)' : r.i + 1}</th>
                <td>{size(r.it.area)}</td>
                <td>{size(r.it.item)}</td>
                <td>{cell(r.hx, r.ex, r.okx)}</td>
                <td>{cell(r.vy, r.ey, r.oky)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type AxisCheck = { sizes: number[]; free: number; offset: number; spacing: number; exp: { offset: number; extra: number }; ok: boolean };

function AlignExplain({ s, m, colCheck, rowCheck, bad }: { s: State; m: Measured; colCheck: AxisCheck; rowCheck: AxisCheck; bad: number }) {
  const parts: ReactNode[] = [];
  const img = m.items[IMG_INDEX];
  if (s.ji === 'unset' || s.ai === 'unset' || s.ji === 'normal' || s.ai === 'normal') {
    parts.push(
      <p key="normal">
        Startwert: <code>justify-items</code> ist <code>legacy</code> und wird hier zu <code>{m.justifyItems}</code> berechnet,{' '}
        <code>align-items</code> ist <code>normal</code>. Bei Grid-Items wirkt <code>normal</code> wie <code>stretch</code>, außer bei
        Boxen mit Seitenverhältnis wie Bildern: Die bleiben in ihrer natürlichen Größe am Start. Das Bild misst gerade{' '}
        {fmt(img.item.x1 - img.item.x0)} × {fmt(img.item.y1 - img.item.y0)}px
        {m.imgLoaded ? '' : ' (noch nicht geladen)'}.
      </p>,
    );
  }
  if (s.ji === 'stretch' || s.ai === 'stretch') {
    parts.push(
      <p key="stretch">
        Mit ausdrücklichem <code>stretch</code> wird auch das Bild in dieser Achse gestreckt. Das kann es verzerren.
      </p>,
    );
  }
  if (s.ai === 'baseline') {
    parts.push(
      <p key="base">
        <code>align-items: baseline</code>: Die Items einer Zeile richten ihre erste Textgrundlinie aneinander aus. Das große „Ag“
        gibt die Linie vor, die anderen rutschen nach unten. Das Bild hat keinen Text, sein Ersatz ist die Unterkante.
      </p>,
    );
  }
  if (s.margin !== 'none') {
    parts.push(
      <p key="margin">
        {s.margin === 'auto' ? <code>margin: auto</code> : <code>margin-inline-start: auto</code>} an Item 2: Auto-Margins schlucken
        laut Spezifikation den freien Platz im Grid-Bereich, <strong>bevor</strong> <code>justify-self</code>/<code>align-self</code>{' '}
        wirken.{' '}
        {s.margin === 'auto'
          ? s.js !== 'auto' || s.as !== 'auto'
            ? 'Deine self-Werte haben deshalb in beiden Achsen keine Wirkung.'
            : ''
          : s.js !== 'auto'
            ? 'justify-self hat deshalb keine Wirkung. align-self wirkt weiter, denn senkrecht gibt es keine auto-Margin.'
            : ''}
      </p>,
    );
  }
  const contentText = (axis: 'col' | 'row', c: AxisCheck, mode: Content) => {
    const prop = axis === 'col' ? 'justify-content' : 'align-content';
    if (s.tracks === '1fr') return `${prop}: Die fr-Spuren verbrauchen den ganzen Platz, es bleibt nichts zu verteilen.`;
    if (s.tracks === 'auto' && (mode === 'normal' || mode === 'stretch'))
      return `${prop}: ${mode} streckt auto-Spuren, bis kein freier Platz mehr bleibt (gemessen: ${fmt(Math.max(0, c.free))}px frei).`;
    if (mode === 'normal' || mode === 'stretch' || mode === 'start')
      return `${prop}: ${mode} lässt die ${fmt(c.free)}px freien Platz am Ende liegen.${mode === 'stretch' ? ' Feste Spuren werden nicht gestreckt.' : ''}`;
    return `${prop}: ${mode} verteilt ${fmt(c.free)}px. Versatz gemessen ${fmt(c.offset)}px, erwartet ${fmt(c.exp.offset)}px. Abstand zwischen Spuren gemessen ${fmt(c.spacing)}px, erwartet ${fmt(m.gap + c.exp.extra)}px.`;
  };
  parts.push(
    <p key="cc">
      {contentText('col', colCheck, s.jc)} {contentText('row', rowCheck, s.ac)}
    </p>,
  );
  if ((s.ac.startsWith('space') || s.jc.startsWith('space')) && s.tracks !== '1fr') {
    parts.push(
      <p key="span">
        Item 5 überspannt zwei Spalten und damit auch den vergrößerten Abstand dazwischen. Sein Bereich ist jetzt breiter als zwei
        Spuren plus <code>gap</code>.
      </p>,
    );
  }
  parts.push(
    bad > 0 ? (
      <p key="bad" className="gaf-warn">
        Achtung: {bad} Abweichung(en) zwischen Messung und eigener Rechnung. In der Tabelle sind die Zeilen markiert.
      </p>
    ) : (
      <p key="ok">Messung und eigene Rechnung stimmen überein.</p>
    ),
  );
  return <>{parts}</>;
}
