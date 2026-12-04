'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/grid-auto-flow.css';

type Flow = 'row' | 'row dense' | 'column' | 'column dense';
type Fix = 'none' | 'c1' | 'c2' | 'c3' | 'r1' | 'r2' | 'r3';
type Rows = 'none' | 'repeat(3, 40px)';
type AutoRows = '40px' | 'auto';
type AutoCols = '48px' | 'auto';
type Content = 'normal' | 'center' | 'end' | 'space-between';
type Preset = 'mix' | 'fixed' | 'plain';

interface ItemCfg {
  cs: number;
  rs: number;
  fix: Fix;
}

const ONE: ItemCfg = { cs: 1, rs: 1, fix: 'none' };
const MIX: ItemCfg[] = [
  ONE,
  { cs: 2, rs: 1, fix: 'none' },
  ONE,
  { cs: 3, rs: 1, fix: 'none' },
  ONE,
  { cs: 2, rs: 2, fix: 'none' },
  ONE,
  { cs: 3, rs: 1, fix: 'none' },
  ONE,
  ONE,
  ONE,
  ONE,
];
const PRESETS: Record<Preset, ItemCfg[]> = {
  mix: MIX,
  fixed: MIX.map((it, i) => (i === 4 ? { ...it, fix: 'c1' } : i === 8 ? { ...it, fix: 'r2' } : it)),
  plain: Array.from({ length: 12 }, () => ONE),
};

const START = {
  count: 10,
  flow: 'row' as Flow,
  cols: 4,
  rows: 'none' as Rows,
  autoRows: '40px' as AutoRows,
  autoCols: '48px' as AutoCols,
  jc: 'normal' as Content,
  ac: 'normal' as Content,
  preset: 'mix' as Preset,
  items: PRESETS.mix,
  sel: 2,
};
type State = typeof START;

// ---------------------------------------------------------------------------
// Eigene Umsetzung des Auto-Placement-Algorithmus (CSS Grid Level 2, 8.5).
// Vereinfacht: nur positive Liniennummern, kein `order`, keine benannten Linien.
// ---------------------------------------------------------------------------

export interface PlaceInput {
  cs: number;
  rs: number;
  /** feste Startlinie (1-basiert) */
  col?: number;
  row?: number;
}
export interface Placed {
  /** Spur-Indizes ab 0 */
  r0: number;
  c0: number;
  rs: number;
  cs: number;
  /** Schritt des Algorithmus, in dem das Item seinen Platz bekommt */
  step: 1 | 2 | 4;
}

export function autoPlace(items: PlaceInput[], explicitCols: number, explicitRows: number, column: boolean, dense: boolean) {
  // "major" = Achse, in der neue Spuren entstehen (Zeilen bei row), "minor" = die andere
  const M = items.map((it) =>
    column
      ? { minSpan: it.rs, majSpan: it.cs, minStart: it.row != null ? it.row - 1 : null, majStart: it.col != null ? it.col - 1 : null }
      : { minSpan: it.cs, majSpan: it.rs, minStart: it.col != null ? it.col - 1 : null, majStart: it.row != null ? it.row - 1 : null },
  );
  const explicitMinor = column ? explicitRows : explicitCols;
  const explicitMajor = column ? explicitCols : explicitRows;
  const occ = new Set<string>();
  const overlaps = (maj: number, min: number, majSpan: number, minSpan: number) => {
    for (let a = maj; a < maj + majSpan; a++) for (let b = min; b < min + minSpan; b++) if (occ.has(`${a},${b}`)) return true;
    return false;
  };
  const res: ({ maj: number; min: number; step: 1 | 2 | 4 } | null)[] = M.map(() => null);
  const order: number[] = [];
  const place = (i: number, maj: number, min: number, step: 1 | 2 | 4) => {
    const m = M[i];
    for (let a = maj; a < maj + m.majSpan; a++) for (let b = min; b < min + m.minSpan; b++) occ.add(`${a},${b}`);
    res[i] = { maj, min, step };
    order.push(i);
  };

  // Schritt 1: Items mit fester Position in beiden Achsen
  M.forEach((m, i) => {
    if (m.minStart != null && m.majStart != null) place(i, m.majStart, m.minStart, 1);
  });

  // Schritt 2: Items, die an eine Zeile (bei column: Spalte) gebunden sind
  const lockedCursor = new Map<number, number>();
  M.forEach((m, i) => {
    if (res[i] || m.majStart == null) return;
    let min = dense ? 0 : (lockedCursor.get(m.majStart) ?? 0);
    while (overlaps(m.majStart, min, m.majSpan, m.minSpan)) min++;
    place(i, m.majStart, min, 2);
    lockedCursor.set(m.majStart, min + m.minSpan);
  });

  // Schritt 3: Zahl der Spuren in der minor-Achse festlegen
  let minorCount = explicitMinor;
  M.forEach((m, i) => {
    const r = res[i];
    if (r) minorCount = Math.max(minorCount, r.min + m.minSpan);
    else if (m.minStart != null) minorCount = Math.max(minorCount, m.minStart + m.minSpan);
    else minorCount = Math.max(minorCount, m.minSpan);
  });

  // Schritt 4: restliche Items mit dem Auto-Placement-Cursor
  let cMaj = 0;
  let cMin = 0;
  M.forEach((m, i) => {
    if (res[i]) return;
    if (m.minStart != null) {
      if (dense) cMaj = 0;
      else if (m.minStart < cMin) cMaj++;
      cMin = m.minStart;
      while (overlaps(cMaj, cMin, m.majSpan, m.minSpan)) cMaj++;
      place(i, cMaj, cMin, 4);
      return;
    }
    if (dense) {
      cMaj = 0;
      cMin = 0;
    }
    for (let guard = 0; guard < 500; guard++) {
      let found = false;
      while (cMin + m.minSpan <= minorCount) {
        if (!overlaps(cMaj, cMin, m.majSpan, m.minSpan)) {
          found = true;
          break;
        }
        cMin++;
      }
      if (found) break;
      cMaj++;
      cMin = 0;
    }
    place(i, cMaj, cMin, 4);
  });

  let majorCount = explicitMajor;
  res.forEach((r, i) => {
    if (r) majorCount = Math.max(majorCount, r.maj + M[i].majSpan);
  });
  const placed: Placed[] = res.map((r, i) => {
    const p = r ?? { maj: 0, min: 0, step: 4 as const };
    return column
      ? { r0: p.min, c0: p.maj, rs: items[i].rs, cs: items[i].cs, step: p.step }
      : { r0: p.maj, c0: p.min, rs: items[i].rs, cs: items[i].cs, step: p.step };
  });
  return { placed, order, cols: column ? majorCount : minorCount, rows: column ? minorCount : majorCount };
}

// ---------------------------------------------------------------------------

const fixLine = (f: Fix) => (f === 'none' ? null : { axis: f[0] as 'c' | 'r', line: Number(f.slice(1)) });

function itemRule(it: ItemCfg): string[] {
  const f = fixLine(it.fix);
  const out: string[] = [];
  const col = f?.axis === 'c' ? `${f.line} / span ${it.cs}` : it.cs > 1 ? `span ${it.cs}` : null;
  const row = f?.axis === 'r' ? `${f.line} / span ${it.rs}` : it.rs > 1 ? `span ${it.rs}` : null;
  if (col) out.push(`grid-column: ${col};`);
  if (row) out.push(`grid-row: ${row};`);
  return out;
}

const VISUAL_CSS = `.stage{overflow:auto;padding:4px}
.stage:focus-visible{outline:2px solid #6d28d9;outline-offset:-2px}
.grid{position:relative;outline:1px dashed #b9a5c4;outline-offset:2px}
.item{display:flex;align-items:center;justify-content:center;border:2px solid #4f8fcf;border-radius:4px;background:#dcecff;color:#1e1226;font:700 15px/1 ui-monospace,monospace;box-sizing:border-box}
.item.span{border-color:#b45309;background:#fde7c8}
.item.fix{border-color:#c21366;background:#fbd0e3}
.item.moved{box-shadow:inset 0 0 0 3px #6d28d9}
.hole{position:absolute;inset:0;box-sizing:border-box;border:2px dashed #7c3aed;border-radius:4px;background:repeating-linear-gradient(45deg,#7c3aed26 0 4px,transparent 4px 9px);pointer-events:none}
.probe{position:absolute;visibility:hidden}`;

interface Rect {
  start: number;
  end: number;
}
interface MeasuredItem {
  n: number;
  r0: number;
  r1: number;
  c0: number;
  c1: number;
}
interface Measured {
  cols: Rect[];
  rows: Rect[];
  colSizes: string;
  rowSizes: string;
  items: MeasuredItem[];
  holes: { r: number; c: number }[];
  /** leere Zellen am Ende (in Fließrichtung hinter dem letzten Item) */
  trailing: number;
  firstColOffset: number;
  firstRowOffset: number;
  unmatched: number;
}

const fmt = (n: number) => String(Math.round(n * 10) / 10);
const tracksLabel = (r0: number, n: number, word: string) => (n > 1 ? `${word} ${r0 + 1}–${r0 + n}` : `${word} ${r0 + 1}`);

/** Playground: Auto-Placement messen und mit einer eigenen Umsetzung des Algorithmus vergleichen */
export default function GridAutoFlowPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));
  const setItem = (patch: Partial<ItemCfg>) =>
    setS((p) => ({ ...p, items: p.items.map((it, i) => (i === p.sel - 1 ? { ...it, ...patch } : it)) }));

  const items = s.items.slice(0, s.count);
  const column = s.flow.startsWith('column');
  const dense = s.flow.endsWith('dense');
  const explicitRows = s.rows === 'none' ? 0 : 3;
  const expected = autoPlace(
    items.map((it) => {
      const f = fixLine(it.fix);
      return { cs: it.cs, rs: it.rs, col: f?.axis === 'c' ? f.line : undefined, row: f?.axis === 'r' ? f.line : undefined };
    }),
    s.cols,
    explicitRows,
    column,
    dense,
  );

  const rules = items.map((it, i) => ({ n: i + 1, decl: itemRule(it) })).filter((r) => r.decl.length > 0);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(${s.cols}, 48px);
  grid-template-rows: ${s.rows};
  grid-auto-flow: ${s.flow};
  grid-auto-rows: ${s.autoRows};
  grid-auto-columns: ${s.autoCols};
  gap: 6px;
  min-height: 300px;
  justify-content: ${s.jc};
  align-content: ${s.ac};
}${rules.map((r) => `\n.i${r.n} { ${r.decl.join(' ')} }`).join('')}`;

  const cls = (it: ItemCfg, n: number) => {
    const c = ['item'];
    if (itemRule(it).length) c.push(`i${n}`);
    if (it.fix !== 'none') c.push('fix');
    else if (it.cs > 1 || it.rs > 1) c.push('span');
    return c.join(' ');
  };
  const html = `<div class="stage" tabindex="0" role="region" aria-label="Grid mit Auto-Placement"><div class="grid">${items
    .map((it, i) => `<div class="${cls(it, i + 1)}" data-n="${i + 1}">${i + 1}</div>`)
    .join('')}</div></div>`;
  const shownHtml = `<div class="grid">\n${items
    .map((it, i) => {
      const c = itemRule(it).length ? ` class="i${i + 1}"` : '';
      return `  <div${c}>${i + 1}</div>`;
    })
    .join('\n')}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const grid = doc.querySelector<HTMLElement>('.grid');
    if (!win || !grid) return;
    grid.querySelectorAll('.hole, .probe').forEach((el) => el.remove());
    const cs = win.getComputedStyle(grid);
    const nCols = cs.gridTemplateColumns.replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).filter((t) => t && t !== 'none').length;
    const nRows = cs.gridTemplateRows.replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).filter((t) => t && t !== 'none').length;

    // Spurkanten messen: absolut positionierte Sonden mit Grid-Linien. Sie nehmen nicht am Auto-Placement teil.
    const probe = (style: string) => {
      const d = doc.createElement('div');
      d.className = 'probe';
      d.setAttribute('aria-hidden', 'true');
      d.setAttribute('style', style);
      grid.appendChild(d);
      return d;
    };
    const colProbes = Array.from({ length: nCols }, (_, i) => probe(`grid-column:${i + 1} / span 1;left:0;right:0;top:0;height:0`));
    const rowProbes = Array.from({ length: nRows }, (_, i) => probe(`grid-row:${i + 1} / span 1;top:0;bottom:0;left:0;width:0`));
    const cols: Rect[] = colProbes.map((p) => {
      const r = p.getBoundingClientRect();
      return { start: r.left, end: r.right };
    });
    const rows: Rect[] = rowProbes.map((p) => {
      const r = p.getBoundingClientRect();
      return { start: r.top, end: r.bottom };
    });
    colProbes.concat(rowProbes).forEach((p) => p.remove());

    const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
    let unmatched = 0;
    const its: MeasuredItem[] = Array.from(grid.querySelectorAll<HTMLElement>('.item')).map((el) => {
      const r = el.getBoundingClientRect();
      const c0 = cols.findIndex((t) => near(t.start, r.left));
      const c1 = cols.findIndex((t) => near(t.end, r.right));
      const r0 = rows.findIndex((t) => near(t.start, r.top));
      const r1 = rows.findIndex((t) => near(t.end, r.bottom));
      if (c0 < 0 || c1 < 0 || r0 < 0 || r1 < 0) unmatched++;
      return { n: Number(el.dataset.n), c0, c1: c1 + 1, r0, r1: r1 + 1 };
    });

    const taken = new Set<string>();
    its.forEach((p) => {
      if (p.c0 < 0 || p.r0 < 0) return;
      for (let r = p.r0; r < p.r1; r++) for (let c = p.c0; c < p.c1; c++) taken.add(`${r},${c}`);
    });
    // Leere Zellen in Fließrichtung durchnummerieren. Leer hinter der letzten belegten Zelle = Ende des Grids, kein Loch.
    const idx = (r: number, c: number) => (column ? c * nRows + r : r * nCols + c);
    let last = -1;
    taken.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      last = Math.max(last, idx(r, c));
    });
    const holes: { r: number; c: number }[] = [];
    let trailing = 0;
    for (let r = 0; r < nRows; r++)
      for (let c = 0; c < nCols; c++) {
        if (taken.has(`${r},${c}`)) continue;
        if (idx(r, c) > last) trailing++;
        else holes.push({ r, c });
      }
    // Items markieren, die sichtbar (zeilenweise gelesen) vor einem Item stehen, das im DOM früher kommt
    const vis = its.filter((p) => p.r0 >= 0 && p.c0 >= 0).sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0);
    vis.forEach((p, i) => {
      const jumped = vis.slice(i + 1).some((q) => q.n < p.n);
      grid.querySelector(`[data-n="${p.n}"]`)?.classList.toggle('moved', jumped);
    });
    // Löcher sichtbar machen: wieder absolut positioniert, mit Grid-Linien
    holes.forEach((h) => {
      const d = doc.createElement('div');
      d.className = 'hole';
      d.setAttribute('aria-hidden', 'true');
      d.style.gridArea = `${h.r + 1} / ${h.c + 1} / span 1 / span 1`;
      grid.appendChild(d);
    });

    const gr = grid.getBoundingClientRect();
    const next: Measured = {
      cols,
      rows,
      colSizes: cols.map((t) => fmt(t.end - t.start)).join(' '),
      rowSizes: rows.map((t) => fmt(t.end - t.start)).join(' '),
      items: its,
      holes,
      trailing,
      firstColOffset: cols.length ? cols[0].start - gr.left - grid.clientLeft : 0,
      firstRowOffset: rows.length ? rows[0].start - gr.top - grid.clientTop : 0,
      unmatched,
    };
    setM((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, [column]);

  // Vergleich gemessen gegen berechnet
  const cmp = m
    ? m.items.map((mi) => {
        const e = expected.placed[mi.n - 1];
        const ok = e && mi.r0 === e.r0 && mi.c0 === e.c0 && mi.r1 - mi.r0 === e.rs && mi.c1 - mi.c0 === e.cs;
        return { mi, e, ok };
      })
    : [];
  const disagree = cmp.filter((c) => !c.ok).length;
  const visual = m
    ? [...m.items].filter((p) => p.r0 >= 0 && p.c0 >= 0).sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0).map((p) => p.n)
    : [];
  const outOfOrder = visual.filter((n, i) => n !== i + 1).length;
  const sel = s.items[s.sel - 1];

  const computed: ComputedValue[] = m
    ? [
        { label: 'Spalten (gemessen)', value: `${m.cols.length}: ${m.colSizes}`, hint: `explizit ${s.cols}, berechnet ${expected.cols}` },
        { label: 'Zeilen (gemessen)', value: `${m.rows.length}: ${m.rowSizes}`, hint: `explizit ${explicitRows}, berechnet ${expected.rows}` },
        {
          label: 'Löcher',
          value: String(m.holes.length),
          hint: `leere Zellen vor dem letzten Item (in Fließrichtung), dazu ${m.trailing} leer am Ende`,
        },
        {
          label: 'Abgleich mit eigener Rechnung',
          value: disagree === 0 && m.unmatched === 0 && m.cols.length === expected.cols && m.rows.length === expected.rows ? 'stimmt überein' : `${disagree} Abweichung(en)`,
          hint: 'Positionen aller Items und Zahl der Spuren',
        },
        { label: 'Versatz der 1. Spalte / Zeile', value: `${fmt(m.firstColOffset)}px / ${fmt(m.firstRowOffset)}px`, hint: 'durch justify-content / align-content' },
      ]
    : [];

  return (
    <Playground
      title="Auto-Placement-Labor"
      task={
        <p>
          Stell Spans und feste Linien für einzelne Items ein und wechsle zwischen <code>row</code>, <code>column</code> und{' '}
          <code>dense</code>. Die Seite misst, wo jedes Item gelandet ist, und vergleicht das mit einer eigenen Umsetzung des
          Algorithmus. Löcher sind lila schraffiert. Lila umrandete Items stehen sichtbar vor einem Item, das im HTML vor ihnen kommt.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Slider label="Anzahl Items" value={s.count} min={8} max={12} onChange={(v) => setS((p) => ({ ...p, count: v, sel: Math.min(p.sel, v) }))} />
          <Select
            label="grid-auto-flow"
            value={s.flow}
            options={[
              { value: 'row', label: 'row (Startwert)' },
              { value: 'row dense', label: 'row dense' },
              { value: 'column', label: 'column' },
              { value: 'column dense', label: 'column dense' },
            ]}
            onChange={set('flow')}
          />
          <Segmented
            label="Explizite Spalten"
            value={String(s.cols) as '3' | '4' | '5'}
            options={[
              { value: '3', label: '3' },
              { value: '4', label: '4' },
              { value: '5', label: '5' },
            ]}
            onChange={(v) => set('cols')(Number(v))}
          />
          <Segmented
            label="grid-template-rows"
            value={s.rows}
            options={[
              { value: 'none', label: 'none' },
              { value: 'repeat(3, 40px)', label: 'repeat(3, 40px)' },
            ]}
            onChange={set('rows')}
          />
          <Segmented
            label="grid-auto-rows"
            value={s.autoRows}
            options={[
              { value: '40px', label: '40px' },
              { value: 'auto', label: 'auto' },
            ]}
            onChange={set('autoRows')}
          />
          <Segmented
            label="grid-auto-columns"
            value={s.autoCols}
            options={[
              { value: '48px', label: '48px' },
              { value: 'auto', label: 'auto' },
            ]}
            onChange={set('autoCols')}
          />
          <Select
            label="Vorlage für die Items"
            value={s.preset}
            options={[
              { value: 'mix', label: 'Gemischte Spans' },
              { value: 'fixed', label: 'Spans und feste Linien' },
              { value: 'plain', label: 'Alle 1 × 1' },
            ]}
            onChange={(v) => setS((p) => ({ ...p, preset: v, items: PRESETS[v] }))}
          />
          <fieldset className="gaf-edit">
            <legend>Ein Item ändern</legend>
            <Select
              label="Item"
              value={String(s.sel)}
              options={items.map((_, i) => ({ value: String(i + 1), label: `Item ${i + 1}` }))}
              onChange={(v) => set('sel')(Number(v))}
            />
            <Segmented
              label="Spalten-span"
              value={String(sel.cs) as '1' | '2' | '3'}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
              ]}
              onChange={(v) => setItem({ cs: Number(v) })}
            />
            <Segmented
              label="Zeilen-span"
              value={String(sel.rs) as '1' | '2'}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
              ]}
              onChange={(v) => setItem({ rs: Number(v) })}
            />
            <Select
              label="Feste Startlinie"
              value={sel.fix}
              options={[
                { value: 'none', label: 'keine (ganz automatisch)' },
                { value: 'c1', label: 'Spalte ab Linie 1' },
                { value: 'c2', label: 'Spalte ab Linie 2' },
                { value: 'c3', label: 'Spalte ab Linie 3' },
                { value: 'r1', label: 'Zeile ab Linie 1' },
                { value: 'r2', label: 'Zeile ab Linie 2' },
                { value: 'r3', label: 'Zeile ab Linie 3' },
              ]}
              onChange={(v) => setItem({ fix: v })}
            />
          </fieldset>
          <Select
            label="justify-content"
            value={s.jc}
            options={(['normal', 'center', 'end', 'space-between'] as const).map((v) => ({ value: v, label: v }))}
            onChange={set('jc')}
          />
          <Select
            label="align-content"
            value={s.ac}
            options={(['normal', 'center', 'end', 'space-between'] as const).map((v) => ({ value: v, label: v }))}
            onChange={set('ac')}
          />
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Auto-Placement"
          html={html}
          css={`${VISUAL_CSS}\n${css}`}
          minHeight={280}
          onRender={onRender}
        />
      }
      aside={m ? <Aside m={m} cmp={cmp} visual={visual} order={expected.order} steps={expected.placed} /> : null}
      computed={computed}
      result={m ? <Explain s={s} m={m} disagree={disagree} outOfOrder={outOfOrder} visual={visual} expected={expected} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Gemessen: Die Seite liest die Zahl der Spuren aus <code>getComputedStyle(grid).gridTemplateColumns</code> bzw.{' '}
          <code>gridTemplateRows</code>. Die Kanten jeder Spur misst sie mit absolut positionierten, unsichtbaren Sonden (
          <code>position: absolute</code> plus <code>grid-column</code>): Ihr Bezugsrechteck ist der Grid-Bereich, am
          Auto-Placement nehmen sie nicht teil. Die Items ordnet sie per <code>getBoundingClientRect()</code> den Spuren zu.
          Berechnet: eine eigene, vereinfachte Umsetzung des Algorithmus aus CSS Grid Level 2, Abschnitt 8.5 (nur positive
          Liniennummern, kein <code>order</code>). Farben, Rahmen, <code>position: relative</code> am Grid und die Löcher-Markierung
          dienen nur der Darstellung.
        </>
      }
    />
  );
}

function Aside({
  m,
  cmp,
  visual,
  order,
  steps,
}: {
  m: Measured;
  cmp: { mi: MeasuredItem; e: Placed | undefined; ok: boolean | undefined }[];
  visual: number[];
  order: number[];
  steps: Placed[];
}) {
  const id = useId();
  const pos = (r0: number, rs: number, c0: number, cs: number) => `${tracksLabel(r0, rs, 'Z')} / ${tracksLabel(c0, cs, 'S')}`;
  return (
    <div className="gaf-aside">
      <ul className="gaf-legend">
        <li>
          <span className="gaf-sw gaf-sw-span" aria-hidden="true" /> mit span
        </li>
        <li>
          <span className="gaf-sw gaf-sw-fix" aria-hidden="true" /> feste Startlinie
        </li>
        <li>
          <span className="gaf-sw gaf-sw-hole" aria-hidden="true" /> Loch
        </li>
      </ul>
      <div className="gaf-orders">
        <p>
          <strong>DOM-Reihenfolge</strong> (Tab, Screenreader):{' '}
          <span className="gaf-seq">{visual.length ? visual.map((_, i) => i + 1).join(' ') : '–'}</span>
        </p>
        <p>
          <strong>Sichtbar, zeilenweise gelesen</strong> (gemessen):{' '}
          <span className="gaf-seq">
            {visual.map((n, i) => (
              <span key={n} className={n !== i + 1 ? 'gaf-off' : undefined}>
                {n}
                {i < visual.length - 1 ? ' ' : ''}
              </span>
            ))}
          </span>
        </p>
        <p>
          <strong>Platzierungsreihenfolge</strong> (berechnet): <span className="gaf-seq">{order.map((i) => `${i + 1}${steps[i].step !== 4 ? '*' : ''}`).join(' ')}</span>
          <span className="gaf-small"> * = vorab platziert (Schritt 1 oder 2)</span>
        </p>
      </div>
      <h4 className="pg-sub" id={id}>
        Positionen: gemessen und berechnet
      </h4>
      <div className="gaf-scroll" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="gaf-table">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Gemessen</th>
              <th scope="col">Berechnet</th>
              <th scope="col">Abgleich</th>
            </tr>
          </thead>
          <tbody>
            {cmp.map(({ mi, e, ok }) => (
              <tr key={mi.n} className={ok ? undefined : 'gaf-bad'}>
                <th scope="row">{mi.n}</th>
                <td>{mi.r0 < 0 || mi.c0 < 0 ? 'nicht zuzuordnen' : pos(mi.r0, mi.r1 - mi.r0, mi.c0, mi.c1 - mi.c0)}</td>
                <td>{e ? pos(e.r0, e.rs, e.c0, e.cs) : '–'}</td>
                <td>{ok ? 'gleich' : 'weicht ab'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="gaf-small">Z = Zeile, S = Spalte, gezählt als Spuren ab 1.</p>
      {m.holes.length > 0 && (
        <p className="gaf-small">
          Löcher (gemessen): {m.holes.map((h) => `Z${h.r + 1}/S${h.c + 1}`).join(', ')}
        </p>
      )}
    </div>
  );
}

function Explain({
  s,
  m,
  disagree,
  outOfOrder,
  visual,
  expected,
}: {
  s: State;
  m: Measured;
  disagree: number;
  outOfOrder: number;
  visual: number[];
  expected: ReturnType<typeof autoPlace>;
}) {
  const parts: ReactNode[] = [];
  const column = s.flow.startsWith('column');
  const dense = s.flow.endsWith('dense');
  const items = s.items.slice(0, s.count);
  const pre = expected.order.filter((i) => expected.placed[i].step !== 4).map((i) => i + 1);

  parts.push(
    <p key="flow">
      {column ? (
        <>
          <code>column</code>: Der Cursor läuft Spalte für Spalte von oben nach unten. Die Zahl der Zeilen steht vorher fest (
          {expected.rows}: {s.rows === 'none' ? 'ohne explizite Zeilen bestimmt der größte Zeilen-span bzw. eine feste Zeile die Zahl' : 'drei explizite'}
          ). Neue Spuren entstehen als implizite Spalten mit <code>grid-auto-columns: {s.autoCols}</code>.
        </>
      ) : (
        <>
          <code>row</code>: Der Cursor läuft Zeile für Zeile von links nach rechts. Die Zahl der Spalten steht vorher fest (
          {expected.cols}). Neue Spuren entstehen als implizite Zeilen mit <code>grid-auto-rows: {s.autoRows}</code>
          {s.rows !== 'none' ? ', die ersten drei Zeilen sind explizit' : ''}.
        </>
      )}
    </p>,
  );

  if (pre.length > 0) {
    parts.push(
      <p key="pre">
        {pre.length === 1 ? 'Item' : 'Items'} {pre.join(', ')} {pre.length === 1 ? 'hat' : 'haben'} eine feste {column ? 'Spalte' : 'Zeile'} und{' '}
        {pre.length === 1 ? 'wird' : 'werden'} <strong>vor allen anderen</strong> platziert (Schritt 2). Items mit fester {column ? 'Zeile' : 'Spalte'}{' '}
        kommen dagegen erst in Schritt 4 dran, in DOM-Reihenfolge.
      </p>,
    );
  }

  if (m.holes.length > 0) {
    parts.push(
      <p key="holes">
        {m.holes.length} {m.holes.length === 1 ? 'Zelle bleibt' : 'Zellen bleiben'} leer.{' '}
        {dense
          ? 'Mit dense beginnt die Suche für jedes Item wieder ganz am Anfang. Übrig bleiben nur Löcher, in die kein späteres Item passt, oder Zellen am Ende.'
          : 'Ohne dense geht der Cursor nur vorwärts. Ein Item, das nicht mehr in den Rest einer Zeile passt, rutscht in die nächste und lässt ein Loch zurück.'}
      </p>,
    );
  } else {
    parts.push(<p key="noholes">Keine Löcher: Jede Zelle des Grids ist belegt.</p>);
  }

  if (outOfOrder > 0) {
    parts.push(
      <p key="order">
        Sichtbar (zeilenweise gelesen) stehen {outOfOrder} Items an einer anderen Stelle als im HTML: <code>{visual.join(' ')}</code>. Tab-Taste und
        Screenreader folgen weiter dem DOM. {dense ? 'Das ist der Preis von dense.' : column ? 'Bei column liest das Auge zeilenweise, der Algorithmus füllt spaltenweise.' : ''}
      </p>,
    );
  }

  if (s.jc !== 'normal' || s.ac !== 'normal') {
    parts.push(
      <p key="align">
        <code>justify-content</code> und <code>align-content</code> verschieben die Spuren als Ganzes im Container. Die Positionen
        der Items in den Spuren ändern sie nicht.
        {s.jc === 'space-between' || s.ac === 'space-between'
          ? ' space-between vergrößert die Abstände zwischen den Spuren. Items mit span überspannen diese Abstände mit und werden dadurch größer.'
          : ''}
      </p>,
    );
  }
  if ((s.autoRows === 'auto' && !column) || (s.autoCols === 'auto' && column)) {
    parts.push(
      <p key="auto">
        Implizite Spuren mit <code>auto</code> und <code>{column ? 'justify-content' : 'align-content'}: normal</code>: Der Startwert{' '}
        <code>normal</code> wirkt bei Grid wie <code>stretch</code> und streckt <code>auto</code>-Spuren auf den freien Platz
        {column ? '' : ' (hier wegen min-height: 300px)'}.
      </p>,
    );
  }

  if (disagree > 0 || m.unmatched > 0) {
    parts.push(
      <p key="mm" className="gaf-warn">
        Achtung: Bei {disagree} Item(s) weicht die Messung von der eigenen Rechnung ab. Entweder ist die vereinfachte Umsetzung hier
        falsch, oder der Browser rechnet anders. In der Tabelle sind die Zeilen markiert.
      </p>,
    );
  } else {
    parts.push(
      <p key="okk">
        Alle {items.length} Positionen stimmen mit der eigenen Rechnung überein.
      </p>,
    );
  }
  return <>{parts}</>;
}
