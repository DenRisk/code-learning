'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/flex-wrap.css';

// Zeilen-Messer: bricht die Items selbst in Flex-Zeilen um (CSS Flexbox 1, §9.3), verteilt den Platz
// pro Zeile (§9.7), bestimmt die Zeilenhöhen (§9.4) und verteilt die Zeilen nach align-content (§9.6).
// Danach misst er die Vorschau und vergleicht.

type Wrap = 'nowrap' | 'wrap' | 'wrap-reverse' | 'wrap balance';
type AC = 'normal' | 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
type AI = 'normal' | 'flex-start' | 'center' | 'flex-end';
type Basis = 'auto' | '0' | '100px' | '120px' | '160px' | '240px' | '600px' | '30%';
type Height = 'auto' | '200px' | '320px';
type Content = 'cards' | 'tags';

interface State {
  preset: PresetId;
  width: number;
  height: Height;
  count: number;
  grow: 0 | 1;
  basis: Basis;
  colGap: number;
  rowGap: number;
  wrap: Wrap;
  ac: AC;
  ai: AI;
  content: Content;
  tall: boolean;
}

const TAGS = [
  'CSS',
  'Flexbox',
  'Grid',
  'Kaskade',
  'gap',
  'align-content',
  'Spezifität',
  'wrap',
  'Subgrid',
  'min-width',
  'Baseline',
  'Container Queries',
  'fr',
  'order',
];

const COLORS = ['#bfe0ff', '#fde7c8', '#d4f0cf', '#fbd0e3'];

type PresetId =
  | 'lastrow'
  | 'nogrow'
  | 'flex1'
  | 'tags'
  | 'acfixed'
  | 'acauto'
  | 'oneline'
  | 'nowrap'
  | 'reverse'
  | 'toowide'
  | 'balance'
  | 'eigene';

const BASE: Omit<State, 'preset'> = {
  width: 560,
  height: 'auto',
  count: 7,
  grow: 1,
  basis: '160px',
  colGap: 12,
  rowGap: 12,
  wrap: 'wrap',
  ac: 'normal',
  ai: 'normal',
  content: 'cards',
  tall: false,
};

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'lastrow', label: 'Letzte Zeile: flex: 1 1 160px', patch: {} },
  { value: 'nogrow', label: 'Ohne Wachsen: flex: 0 1 160px', patch: { grow: 0 } },
  { value: 'flex1', label: 'flex: 1 (Basis 0) mit wrap', patch: { content: 'tags', count: 12, basis: '0', colGap: 8, rowGap: 8 } },
  { value: 'tags', label: 'Tag-Liste: Basis aus dem Inhalt', patch: { content: 'tags', count: 12, grow: 0, basis: 'auto', width: 420, colGap: 8, rowGap: 8 } },
  { value: 'acfixed', label: 'align-content bei fester Höhe', patch: { width: 420, basis: '120px', height: '320px', ac: 'center', tall: true } },
  { value: 'acauto', label: 'align-content ohne feste Höhe', patch: { width: 420, basis: '120px', ac: 'center', tall: true } },
  { value: 'oneline', label: 'wrap, aber nur eine Zeile', patch: { count: 3, basis: '100px', height: '200px', ac: 'center' } },
  { value: 'nowrap', label: 'nowrap: einzeilig', patch: { count: 3, basis: '100px', height: '200px', ac: 'center', wrap: 'nowrap' } },
  { value: 'reverse', label: 'wrap-reverse', patch: { width: 420, basis: '120px', height: '320px', wrap: 'wrap-reverse', ac: 'flex-start', ai: 'flex-start', tall: true } },
  { value: 'toowide', label: 'Basis breiter als der Container', patch: { count: 3, grow: 0, basis: '600px', width: 420 } },
  { value: 'balance', label: 'flex-wrap: wrap balance', patch: { wrap: 'wrap balance' } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'lastrow', ...BASE };

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;
const TOL = 1;

// Nur zur Darstellung: Farben, Rahmen als Schatten und Outline nehmen keinen Platz ein.
const VISUAL_CSS = `.scroller{overflow:auto;padding:4px 4px 8px}
.container{outline:2px dashed #b9a5c4;outline-offset:2px;background:repeating-linear-gradient(45deg,#fff 0 6px,#f3eef5 6px 9px)}
.item{box-shadow:inset 0 0 0 1px #5b4a63;color:#1e1226;font-size:15px;line-height:1.35}
${COLORS.map((c, i) => `.c${i}{background:${c}}`).join('')}`;

function itemText(s: State, i: number) {
  return s.content === 'cards' ? `Karte ${i + 1}` : TAGS[i % TAGS.length];
}

/* ---------- Rechnung ---------- */

interface AlgoItem {
  /** äußere Basisgröße (border-box) */
  base: number;
  /** Innenabstand + Rahmen in der Hauptachse: Die innere Basisgröße ist base − pad */
  pad: number;
  /** automatische Mindestgröße, äußere Größe */
  min: number;
  grow: number;
  shrink: number;
}

/** Resolving Flexible Lengths (§9.7) für eine Zeile, vereinfacht: kein max-width, keine Margins. */
function resolveLine(items: AlgoItem[], avail: number): number[] {
  const n = items.length;
  const hyp = items.map((it) => Math.max(it.base, it.min));
  const sumHyp = hyp.reduce((a, b) => a + b, 0);
  const growing = sumHyp < avail;
  const factor = (i: number) => (growing ? items[i].grow : items[i].shrink);
  const target = items.map((it) => it.base);
  const frozen = new Array<boolean>(n).fill(false);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    if (factor(i) === 0 || (growing && it.base > hyp[i]) || (!growing && it.base < hyp[i])) {
      frozen[i] = true;
      target[i] = hyp[i];
    }
  }
  const used = () => items.reduce((sum, it, i) => sum + (frozen[i] ? target[i] : it.base), 0);
  const initialFree = avail - used();
  for (let guard = 0; guard < 20 && frozen.some((f) => !f); guard++) {
    const active = items.map((_, i) => i).filter((i) => !frozen[i]);
    let remaining = avail - used();
    const sumFactors = active.reduce((s, i) => s + factor(i), 0);
    if (sumFactors < 1) {
      const scaled = initialFree * sumFactors;
      if (Math.abs(scaled) < Math.abs(remaining)) remaining = scaled;
    }
    if (remaining !== 0) {
      if (growing) {
        for (const i of active) target[i] = items[i].base + (remaining * items[i].grow) / sumFactors;
      } else {
        // scaled flex shrink factor = flex-shrink × innere Basisgröße
        const inner = (i: number) => Math.max(0, items[i].base - items[i].pad);
        const sumScaled = active.reduce((s, i) => s + items[i].shrink * inner(i), 0);
        for (const i of active) target[i] = sumScaled > 0 ? items[i].base - (Math.abs(remaining) * items[i].shrink * inner(i)) / sumScaled : items[i].base;
      }
    }
    let total = 0;
    const viol = new Map<number, number>();
    for (const i of active) {
      const clamped = Math.max(target[i], items[i].min, items[i].pad);
      viol.set(i, clamped - target[i]);
      total += clamped - target[i];
      target[i] = clamped;
    }
    if (Math.abs(total) < 1e-9) {
      for (const i of active) frozen[i] = true;
    } else if (total > 0) {
      for (const i of active) if (viol.get(i)! > 0) frozen[i] = true;
    } else {
      for (const i of active) if (viol.get(i)! < 0) frozen[i] = true;
    }
  }
  return target;
}

interface Prediction {
  /** Indizes der Items je Zeile */
  lines: number[][];
  hyp: number[];
  /** Summe der hypothetischen Größen plus column-gap je Zeile */
  lineUsed: number[];
  widths: number[];
  /** Zeilenhöhen (cross size) nach align-content: stretch */
  lineSize: number[];
  /** Zeilenhöhen vor dem Strecken */
  lineSizeBefore: number[];
  /** Oberkante jeder Zeile im Container */
  lineTop: number[];
  /** freier Platz in der Querachse (null: Höhe aus dem Inhalt) */
  crossFree: number | null;
  tops: number[];
  heights: number[];
}

/* ---------- Messung ---------- */

interface Measured {
  css: string;
  innerW: number;
  innerH: number;
  rects: { left: number; top: number; width: number; height: number }[];
  maxContent: number[];
  minContent: number[];
  /** Höhe aus dem Inhalt bei der gemessenen Breite (hypothetische Quergröße) */
  natural: number[];
  pad: number[];
  computed: { wrap: string; ac: string; ai: string; gap: string; flow: string };
  balanceSupported: boolean;
}

function predict(s: State, m: Measured): Prediction {
  const n = s.count;
  const innerW = m.innerW;
  const items: AlgoItem[] = Array.from({ length: n }, (_, i) => {
    const pad = m.pad[i];
    let base: number;
    if (s.basis === 'auto') base = m.maxContent[i];
    else if (s.basis.endsWith('%')) base = Math.max((parseFloat(s.basis) / 100) * innerW, pad);
    else base = Math.max(parseFloat(s.basis), pad);
    return { base, pad, min: m.minContent[i], grow: s.grow, shrink: 1 };
  });
  const hyp = items.map((it) => Math.max(it.base, it.min));

  // §9.3: Items in Zeilen sammeln. column-gap zählt wie eine feste Margin zwischen Nachbarn (CSS Gaps).
  const lines: number[][] = [];
  if (s.wrap === 'nowrap') lines.push(items.map((_, i) => i));
  else {
    let cur: number[] = [];
    let used = 0;
    for (let i = 0; i < n; i++) {
      const add = hyp[i] + (cur.length ? s.colGap : 0);
      if (cur.length && used + add > innerW + 0.05) {
        lines.push(cur);
        cur = [];
        used = 0;
      }
      used += hyp[i] + (cur.length ? s.colGap : 0);
      cur.push(i);
    }
    if (cur.length) lines.push(cur);
  }
  const lineUsed = lines.map((l) => l.reduce((a, i) => a + hyp[i], 0) + s.colGap * (l.length - 1));

  // §9.7 pro Zeile
  const widths = new Array<number>(n).fill(0);
  for (const l of lines) {
    const res = resolveLine(
      l.map((i) => items[i]),
      innerW - s.colGap * (l.length - 1),
    );
    l.forEach((i, k) => (widths[i] = res[k]));
  }

  // §9.4: Zeilenhöhe = größte hypothetische Quergröße. Einzeilig mit fester Höhe: Höhe des Containers.
  const definite = s.height !== 'auto';
  const single = s.wrap === 'nowrap';
  const lineSizeBefore = lines.map((l) => (single && definite ? m.innerH : Math.max(...l.map((i) => m.natural[i]))));
  const lineSize = [...lineSizeBefore];
  const nl = lines.length;
  const gapsCross = s.rowGap * (nl - 1);
  let crossFree: number | null = null;
  let start = 0;
  let between = 0;
  if (!single) {
    const containerH = definite ? m.innerH : lineSizeBefore.reduce((a, b) => a + b, 0) + gapsCross;
    const free = containerH - lineSizeBefore.reduce((a, b) => a + b, 0) - gapsCross;
    crossFree = definite ? free : null;
    const ac = s.ac === 'normal' ? 'stretch' : s.ac;
    if (free > 0.01) {
      if (ac === 'stretch') for (let k = 0; k < nl; k++) lineSize[k] += free / nl;
      else if (ac === 'flex-end') start = free;
      else if (ac === 'center') start = free / 2;
      else if (ac === 'space-between') between = nl > 1 ? free / (nl - 1) : 0;
      else if (ac === 'space-around') {
        between = free / nl;
        start = between / 2;
      } else if (ac === 'space-evenly') {
        between = free / (nl + 1);
        start = between;
      }
    } else if (free < -0.01) {
      // Überlauf: Rückfall laut Box Alignment 3. stretch und space-between: start.
      // space-around/space-evenly: safe center, bei Überlauf also start. center und flex-end ohne safe.
      if (ac === 'flex-end') start = free;
      else if (ac === 'center') start = free / 2;
    }
  }
  const containerH = single ? (definite ? m.innerH : lineSize[0]) : definite ? m.innerH : lineSize.reduce((a, b) => a + b, 0) + gapsCross;
  // Position in Richtung cross-start, dann in Koordinaten von oben umrechnen
  const lineTop: number[] = [];
  let pos = start;
  const reverse = s.wrap === 'wrap-reverse';
  for (let k = 0; k < nl; k++) {
    lineTop.push(reverse ? containerH - pos - lineSize[k] : pos);
    pos += lineSize[k] + s.rowGap + between;
  }

  const tops: number[] = new Array<number>(n).fill(0);
  const heights: number[] = [...m.natural];
  lines.forEach((l, k) => {
    for (const i of l) {
      const L = lineSize[k];
      const h = m.natural[i];
      let off: number;
      if (s.ai === 'normal') {
        heights[i] = L;
        off = 0;
      } else if (s.ai === 'center') off = (L - h) / 2;
      else {
        // flex-start = cross-start der Zeile; bei wrap-reverse liegt cross-start unten
        const atStart = s.ai === 'flex-start';
        off = atStart !== reverse ? 0 : L - h;
      }
      tops[i] = lineTop[k] + off;
    }
  });

  return { lines, hyp, lineUsed, widths, lineSize, lineSizeBefore, lineTop, crossFree, tops, heights };
}

/** Gemessene Zeilen: Ein Item beginnt eine neue Zeile, wenn es nicht rechts vom vorigen liegt (ltr, ohne order). */
function measuredLines(m: Measured): number[][] {
  const out: number[][] = [];
  m.rects.forEach((r, i) => {
    const prev = i > 0 ? m.rects[i - 1] : null;
    if (!prev || r.left <= prev.left + 0.5) out.push([i]);
    else out[out.length - 1].push(i);
  });
  return out;
}

/** Playground: Zeilen-Messer für flex-wrap und align-content */
export default function FlexWrapPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };

  const flexDecl = `${s.grow} 1 ${s.basis}`;
  const wrapDecl = s.wrap === 'wrap balance' ? '  flex-wrap: wrap;          /* Rückfall */\n  flex-wrap: wrap balance;  /* experimentell */' : `  flex-wrap: ${s.wrap};`;
  const css = `.container {
  display: flex;
${wrapDecl}
  width: ${s.width}px;${s.height !== 'auto' ? `\n  height: ${s.height};` : ''}
  align-content: ${s.ac};
  align-items: ${s.ai};
  column-gap: ${s.colGap}px;
  row-gap: ${s.rowGap}px;
}
.item {
  box-sizing: border-box;
  padding: 6px 10px;
  flex: ${flexDecl};
}${s.tall ? `\n.tall {\n  padding-block: 22px;\n}` : ''}`;

  const fullCss = `${VISUAL_CSS}\n${css}`;
  const tallAt = (i: number) => s.tall && i % 3 === 1;
  const html = `<div class="scroller" tabindex="0" role="region" aria-label="Flex-Container, scrollbar"><div class="container">${Array.from(
    { length: s.count },
    (_, i) => `<div class="item c${i % COLORS.length}${tallAt(i) ? ' tall' : ''}">${itemText(s, i)}</div>`,
  ).join('')}</div></div>`;
  const shownHtml = `<div class="container">\n${Array.from(
    { length: s.count },
    (_, i) => `  <div class="item${tallAt(i) ? ' tall' : ''}">${itemText(s, i)}</div>`,
  ).join('\n')}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const cont = doc.querySelector<HTMLElement>('.container');
    const win = doc.defaultView;
    const style = doc.getElementById('pg-css');
    if (!cont || !win || !style) return;
    const els = Array.from(cont.children).filter((e): e is HTMLElement => e.nodeType === 1 && e.classList.contains('item'));
    const crect = cont.getBoundingClientRect();
    const rects = els.map((e) => {
      const r = e.getBoundingClientRect();
      return { left: r.left - crect.left, top: r.top - crect.top, width: r.width, height: r.height };
    });
    // Unsichtbare, absolut positionierte Kopien nehmen nicht am Flex-Layout teil
    const probe = (el: HTMLElement, w: string, prop: 'width' | 'height') => {
      const c = el.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;flex:none;width:${w};height:auto;min-width:0;max-width:none`;
      cont.appendChild(c);
      const r = c.getBoundingClientRect()[prop];
      c.remove();
      return r;
    };
    const cs = win.getComputedStyle(cont);
    setM({
      css: style.textContent ?? '',
      innerW: crect.width,
      innerH: crect.height,
      rects,
      maxContent: els.map((e) => probe(e, 'max-content', 'width')),
      minContent: els.map((e) => probe(e, 'min-content', 'width')),
      natural: els.map((e, i) => probe(e, `${rects[i].width}px`, 'height')),
      pad: els.map((e) => {
        const ics = win.getComputedStyle(e);
        return parseFloat(ics.paddingLeft) + parseFloat(ics.paddingRight) + parseFloat(ics.borderLeftWidth) + parseFloat(ics.borderRightWidth);
      }),
      computed: { wrap: cs.flexWrap, ac: cs.alignContent, ai: cs.alignItems, gap: `${cs.rowGap} ${cs.columnGap}`, flow: cs.flexFlow },
      balanceSupported: !!win.CSS?.supports?.('flex-wrap', 'wrap balance'),
    });
  }, []);

  const fresh = m && m.css === fullCss && m.rects.length === s.count ? m : null;
  const pred = fresh ? predict(s, fresh) : null;
  const mLines = fresh ? measuredLines(fresh) : null;

  const computed: ComputedValue[] = fresh
    ? [
        {
          label: 'Container (innen)',
          value: `${px(fresh.innerW)} × ${px(fresh.innerH)}`,
          hint: fresh.innerW < s.width - 0.5 ? `Breite von der Vorschau auf ${px(fresh.innerW)} begrenzt` : 'getBoundingClientRect(), Breite × Höhe',
        },
        { label: 'flex-flow', value: fresh.computed.flow, hint: 'getComputedStyle: flex-direction und flex-wrap' },
        { label: 'align-content', value: fresh.computed.ac, hint: 'getComputedStyle' },
        { label: 'align-items', value: fresh.computed.ai, hint: 'getComputedStyle' },
        { label: 'row-gap column-gap', value: fresh.computed.gap, hint: 'getComputedStyle' },
        { label: 'Zeilen (gemessen)', value: String(mLines!.length), hint: 'aus den gemessenen Positionen der Items' },
      ]
    : [];

  return (
    <Playground
      title="Zeilen-Messer"
      task={
        <p>
          Wähle ein Szenario oder stell selbst ein. Der Zeilen-Messer bricht die Items nach der Spezifikation in Zeilen um, verteilt
          den Platz pro Zeile und legt die Zeilen nach <code>align-content</code> in den Container. Dann misst er die Vorschau und
          vergleicht. Achte auf die Breiten in der letzten Zeile.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Szenario" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Slider label="Breite des Containers" value={s.width} min={200} max={700} step={10} unit="px" onChange={(v) => set({ width: v })} />
          <Segmented
            label="Höhe des Containers"
            value={s.height}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '200px', label: '200px' },
              { value: '320px', label: '320px' },
            ]}
            onChange={(v) => set({ height: v })}
          />
          <Slider label="Anzahl Items" value={s.count} min={1} max={14} onChange={(v) => set({ count: v })} />
          <Segmented
            label="Inhalt"
            value={s.content}
            options={[
              { value: 'cards', label: 'Karten' },
              { value: 'tags', label: 'Tags' },
            ]}
            onChange={(v) => set({ content: v })}
          />
          <Toggle label="Jedes dritte Item höher" hint="padding-block: 22px ab Item 2" checked={s.tall} onChange={(v) => set({ tall: v })} />
          <Segmented
            label="flex-grow"
            value={String(s.grow) as '0' | '1'}
            options={[
              { value: '0', label: '0' },
              { value: '1', label: '1' },
            ]}
            onChange={(v) => set({ grow: v === '1' ? 1 : 0 })}
          />
          <Select
            label="flex-basis"
            value={s.basis}
            options={(['auto', '0', '100px', '120px', '160px', '240px', '600px', '30%'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ basis: v })}
          />
          <Slider label="column-gap" value={s.colGap} min={0} max={40} step={2} unit="px" onChange={(v) => set({ colGap: v })} />
          <Slider label="row-gap" value={s.rowGap} min={0} max={40} step={2} unit="px" onChange={(v) => set({ rowGap: v })} />
          <Select
            label="flex-wrap"
            value={s.wrap}
            options={(['nowrap', 'wrap', 'wrap-reverse', 'wrap balance'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ wrap: v })}
          />
          <Select
            label="align-content"
            value={s.ac}
            options={(['normal', 'stretch', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] as const).map((v) => ({
              value: v,
              label: v,
            }))}
            onChange={(v) => set({ ac: v })}
          />
          <Select
            label="align-items"
            value={s.ai}
            options={(['normal', 'flex-start', 'center', 'flex-end'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ ai: v })}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Flex-Container mit Umbruch" html={html} css={fullCss} minHeight={150} onRender={onRender} />}
      aside={fresh && pred && mLines ? <Lines s={s} m={fresh} p={pred} ml={mLines} /> : null}
      computed={computed}
      result={fresh && pred && mLines ? <Explain s={s} m={fresh} p={pred} ml={mLines} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Die Rechnung folgt CSS Flexbox 1 (§9.3 Zeilen sammeln, §9.7 Platz verteilen, §9.4 Zeilenhöhe, §9.6 align-content) und
          CSS Gaps 1 (column-gap wie eine feste Margin zwischen Nachbarn). Vereinfacht: nur <code>flex-direction: row</code>, ltr,
          keine Margins, kein <code>max-width</code>, kein <code>baseline</code>. Die automatische Mindestgröße nimmt sie als
          min-content. min-content, max-content und die Höhe aus dem Inhalt misst dein Browser an unsichtbaren Kopien der Items, die
          Lage mit <code>getBoundingClientRect</code>. Bei <code>wrap balance</code> wird nur die Zeilenzahl nachgerechnet.
        </>
      }
    />
  );
}

/* ---------- Tabelle je Zeile ---------- */

function sameLines(a: number[][], b: number[][]) {
  return a.length === b.length && a.every((l, k) => l.length === b[k].length && l.every((x, j) => x === b[k][j]));
}

function range(l: number[]) {
  return l.length === 1 ? `${l[0] + 1}` : `${l[0] + 1}–${l[l.length - 1] + 1}`;
}

function Lines({ s, m, p, ml }: { s: State; m: Measured; p: Prediction; ml: number[][] }) {
  const balance = s.wrap === 'wrap balance' && m.balanceSupported;
  const linesOk = balance ? p.lines.length === ml.length : sameLines(p.lines, ml);
  const badW = !balance && linesOk ? m.rects.map((r, i) => Math.abs(r.width - p.widths[i]) > TOL) : [];
  const badTop = !balance && linesOk ? m.rects.map((r, i) => Math.abs(r.top - p.tops[i]) > TOL) : [];
  const badH = !balance && linesOk ? m.rects.map((r, i) => Math.abs(r.height - p.heights[i]) > TOL) : [];
  const anyBad = !linesOk || badW.some(Boolean) || badTop.some(Boolean) || badH.some(Boolean);

  return (
    <div className="pg-diagram">
      <div className="fwrap-table-wrap" tabIndex={0} role="region" aria-label="Zeilen als Tabelle, waagerecht scrollbar">
        <table className="fwrap-table">
          <caption>Je Flex-Zeile: Messung (Browser) und Rechnung in px</caption>
          <thead>
            <tr>
              <th scope="col">Zeile</th>
              <th scope="col">Items</th>
              <th scope="col">Summe hypo&shy;thetisch + gap</th>
              <th scope="col">frei vor dem Wachsen</th>
              <th scope="col">Breiten (gemessen)</th>
              <th scope="col">Zeilen&shy;höhe (berechnet)</th>
              <th scope="col">oben: berechnet / gemessen</th>
            </tr>
          </thead>
          <tbody>
            {ml.map((l, k) => {
              const pl = linesOk && !balance ? p.lines[k] : null;
              const top = Math.min(...l.map((i) => m.rects[i].top));
              const used = l.reduce((a, i) => a + p.hyp[i], 0) + s.colGap * (l.length - 1);
              return (
                <tr key={k}>
                  <th scope="row">{k + 1}</th>
                  <td>{range(l)}</td>
                  <td>{fmt(used)}</td>
                  <td className={m.innerW - used < -0.5 ? 'fwrap-neg' : undefined}>{fmt(m.innerW - used)}</td>
                  <td className="fwrap-list">
                    {l.map((i, j) => (
                      <span key={i} className={badW[i] ? 'fwrap-bad' : undefined}>
                        {j > 0 ? ' · ' : ''}
                        {fmt(m.rects[i].width)}
                        {badW[i] ? ` (≠ ${fmt(p.widths[i])})` : ''}
                      </span>
                    ))}
                  </td>
                  <td>
                    {pl ? (
                      <>
                        {fmt(p.lineSize[k])}
                        {Math.abs(p.lineSize[k] - p.lineSizeBefore[k]) > 0.05 ? ` (${fmt(p.lineSizeBefore[k])} + ${fmt(p.lineSize[k] - p.lineSizeBefore[k])})` : ''}
                      </>
                    ) : (
                      '–'
                    )}
                  </td>
                  <td className={pl && l.some((i) => badTop[i] || badH[i]) ? 'fwrap-bad' : undefined}>
                    {pl ? fmt(p.lineTop[k]) : '–'} / {fmt(top)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="fwrap-legend">
        „Summe hypothetisch + gap“: Größen der Items vor dem Wachsen (Basis, mindestens min-content) plus column-gap. Ist sie größer als
        die Innenbreite ({px(m.innerW)}), passt das nächste Item nicht mehr in die Zeile. „oben berechnet“ ist die Oberkante der
        Zeile, „gemessen“ die oberste Oberkante ihrer Items.
      </p>
      {!linesOk && (
        <p className="fwrap-warn" role="status">
          Die Zeilen weichen ab. Rechnung: {p.lines.map(range).join(' | ')}. Gemessen: {ml.map(range).join(' | ')}.
          {balance ? ' Bei wrap balance sollte die Zahl der Zeilen gleich bleiben.' : ' Die Rechnung ist vereinfacht (siehe Hinweis unten).'}
        </p>
      )}
      {linesOk && anyBad && (
        <p className="fwrap-warn" role="status">
          Rechnung und Messung weichen bei Item{' '}
          {m.rects
            .map((_, i) => i)
            .filter((i) => badW[i] || badTop[i] || badH[i])
            .map((i) => i + 1)
            .join(', ')}{' '}
          um mehr als {TOL}px ab ({[badW.some(Boolean) && 'Breite', badTop.some(Boolean) && 'Lage', badH.some(Boolean) && 'Höhe'].filter(Boolean).join(', ')}). Die
          Rechnung ist vereinfacht (siehe Hinweis unten).
        </p>
      )}
      {linesOk && balance && (
        <p className="fwrap-ok">
          Gemessen {ml.length} Zeilen, berechnet ohne <code>balance</code> ebenfalls {p.lines.length}. Laut Spezifikation bildet{' '}
          <code>balance</code> so viele Zeilen wie ohne und verteilt die Items nur neu. Breiten und Lage rechnet der Zeilen-Messer bei{' '}
          <code>balance</code> nicht nach.
        </p>
      )}
      {linesOk && !anyBad && !balance && (
        <p className="fwrap-ok">
          Zeilen, Breiten, Höhen und Lage aller Items stimmen mit der Rechnung überein (Abweichung höchstens {TOL}px).
        </p>
      )}
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({ s, m, p, ml }: { s: State; m: Measured; p: Prediction; ml: number[][] }) {
  const parts: ReactNode[] = [];
  const single = s.wrap === 'nowrap';
  const w = (i: number) => m.rects[i].width;

  if (s.wrap === 'wrap balance' && !m.balanceSupported) {
    parts.push(
      <p key="nb">
        Dein Browser kennt <code>flex-wrap: wrap balance</code> nicht und verwirft die Deklaration. Es gilt die Zeile davor:{' '}
        <code>{m.computed.wrap}</code>. Laut MDN-Kompatibilitätsdaten kann das bisher nur Chrome ab Version 150 (experimentell,
        geprüft Dezember 2026).
      </p>,
    );
  } else if (s.wrap === 'wrap balance') {
    parts.push(
      <p key="b">
        <code>balance</code>: {ml.length} Zeilen, ohne <code>balance</code> wären es laut Rechnung {p.lines.length}. Die Zeilen sind
        gleich viele, aber gleichmäßiger gefüllt: {ml.map((l) => l.length).join(' + ')} Items. Ohne <code>balance</code>:{' '}
        {p.lines.map((l) => l.length).join(' + ')}.
      </p>,
    );
  }

  if (single) {
    const over = p.lineUsed[0] - m.innerW;
    parts.push(
      <p key="s">
        <code>nowrap</code>: Der Container ist einzeilig. Alle {s.count} Items stehen in einer Zeile
        {over > 0.5 ? <>, obwohl sie {px(over)} zu breit sind. Sie schrumpfen, höchstens bis zu ihrer Mindestgröße.</> : '.'}{' '}
        {s.ac !== 'normal' && s.ac !== 'stretch' ? (
          <>
            <code>align-content: {s.ac}</code> hat hier keine Wirkung.
          </>
        ) : null}{' '}
        {s.height !== 'auto' ? <>Die eine Zeile ist so hoch wie der Container ({px(m.innerH)}).</> : null}
      </p>,
    );
  } else if (ml.length > 1) {
    parts.push(
      <p key="l">
        {ml.length} Zeilen. Der Browser sammelt die Items der Reihe nach, bis das nächste mit seiner hypothetischen Größe und dem
        column-gap nicht mehr in {px(m.innerW)} passt. Dann beginnt eine neue Zeile, und jede Zeile verteilt ihren freien Platz allein.
      </p>,
    );
  } else {
    parts.push(
      <p key="1">
        Alle Items passen in eine Zeile. Der Container bleibt trotzdem mehrzeilig (<code>flex-wrap: {s.wrap}</code>):{' '}
        <code>align-content</code> wirkt auch auf diese eine Zeile.
      </p>,
    );
  }

  // Effekt der letzten Zeile
  if (ml.length > 1 && !single) {
    const first = ml[0];
    const last = ml[ml.length - 1];
    const avg = (l: number[]) => l.reduce((a, i) => a + w(i), 0) / l.length;
    const freeLast = m.innerW - last.reduce((a, i) => a + w(i), 0) - s.colGap * (last.length - 1);
    if (s.grow > 0 && Math.abs(avg(first) - avg(last)) > 1 && last.length < first.length) {
      parts.push(
        <p key="lr">
          <strong>Letzte Zeile:</strong> Zeile 1 hat {first.length} Items mit im Schnitt {px(avg(first))}, die letzte nur{' '}
          {last.length} mit {px(avg(last))}. Weniger Items teilen sich denselben freien Platz, deshalb wachsen sie stärker. Spalten über
          Zeilen hinweg gibt es in Flexbox nicht.
        </p>,
      );
    } else if (s.grow === 0 && freeLast > 1) {
      parts.push(
        <p key="lr0">
          <strong>Letzte Zeile:</strong> Ohne <code>flex-grow</code> behalten die Items ihre Basis. In der letzten Zeile bleiben{' '}
          {px(freeLast)} frei, die Breiten stimmen mit den Zeilen darüber überein. Dafür füllt auch keine andere Zeile die Breite ganz.
        </p>,
      );
    }
  }

  // align-content
  if (!single) {
    if (s.height === 'auto') {
      parts.push(
        <p key="ac">
          Der Container hat keine feste Höhe: Er ist genau so hoch wie seine Zeilen plus row-gap. In der Querachse ist nichts frei,
          also hat <code>align-content</code> nichts zu verteilen. Stell eine Höhe ein.
        </p>,
      );
    } else if (p.crossFree !== null && p.crossFree > 0.5) {
      const ac = s.ac === 'normal' ? 'stretch' : s.ac;
      parts.push(
        <p key="ac">
          In der Querachse sind {px(p.crossFree)} frei ({px(m.innerH)} minus Zeilenhöhen minus row-gap).{' '}
          {ac === 'stretch' ? (
            <>
              <code>{s.ac}</code> {s.ac === 'normal' ? 'wirkt im Flex-Container wie stretch und ' : ''}verteilt sie zu gleichen Teilen auf
              die {ml.length} Zeilen: Jede wird {px(p.crossFree / ml.length)} höher.
              {s.ai === 'normal' ? ' Die Items strecken sich mit (align-items: normal wirkt wie stretch).' : ' Die Items strecken sich nicht, weil align-items nicht stretch ist.'}
            </>
          ) : ac === 'space-between' && ml.length === 1 ? (
            <>
              <code>space-between</code> mit nur einer Zeile fällt auf <code>flex-start</code> zurück.
            </>
          ) : (
            <>
              <code>{ac}</code> verschiebt die Zeilen als Ganzes, ihre Höhe bleibt.
            </>
          )}
        </p>,
      );
    } else if (p.crossFree !== null && p.crossFree < -0.5) {
      parts.push(
        <p key="ac">
          Die Zeilen sind {px(-p.crossFree)} höher als der Container und laufen über. Ohne freien Platz greift die Rückfall-Ausrichtung
          von <code>{s.ac}</code>:{' '}
          {s.ac === 'center' || s.ac === 'flex-end'
            ? 'Die Zeilen ragen auch oben aus dem Container.'
            : 'Die Zeilen beginnen oben und ragen unten heraus.'}
        </p>,
      );
    }
    if (s.wrap === 'wrap-reverse') {
      parts.push(
        <p key="rev">
          <code>wrap-reverse</code> tauscht cross-start und cross-end: Zeile 1 liegt unten, neue Zeilen kommen darüber. Auch{' '}
          <code>flex-start</code> bei <code>align-content</code> und <code>align-items</code> meint jetzt unten.
        </p>,
      );
    }
  }

  // Item, das allein nicht passt
  const tooWide = ml.filter((l) => l.length === 1 && p.hyp[l[0]] > m.innerW + 0.5);
  if (!single && tooWide.length > 0) {
    parts.push(
      <p key="tw">
        {tooWide.length === 1 ? 'Ein Item ist' : `${tooWide.length} Items sind`} schon allein breiter als der Container. Es kommt
        trotzdem in eine Zeile (jede Zeile hat mindestens ein Item) und schrumpft dort, höchstens bis zu seiner Mindestgröße. Mehr in{' '}
        <Link href="/css/flex-min-width/">Automatische Mindestgröße und min-width: 0</Link>.
      </p>,
    );
  }
  if (s.basis === '0' && s.grow > 0 && !single) {
    parts.push(
      <p key="b0">
        Basis 0: Für den Umbruch zählt die hypothetische Größe, und die ist hier die automatische Mindestgröße (min-content). Es
        passen also viel mehr Items in eine Zeile als mit einer festen Basis.
      </p>,
    );
  }
  return <>{parts}</>;
}
