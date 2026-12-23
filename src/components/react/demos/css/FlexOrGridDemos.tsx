'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type MiniDetail } from '@/components/playground/MiniPlayground';

// Drei kleine Demos zur Lektion „Flexbox oder Grid?“. Derselbe Inhalt steht einmal mit Flexbox und einmal mit Grid da.
// Alle Werte misst der Browser in der Vorschau.

interface Variant {
  css: string;
  html: string;
}

const fmt = (n: number) => Math.round(n).toLocaleString('de-DE');
const near = (a: number, b: number) => Math.abs(a - b) < 0.75;

/** Setzt ein Präfix vor jeden Selektor, damit beide Varianten im selben Dokument getrennt bleiben. */
const scope = (css: string, prefix: string) =>
  css
    .split('\n')
    .map((line) => (/^\.[^{]+\{/.test(line) ? `${prefix} ${line}` : line))
    .join('\n');

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `*{box-sizing:border-box}
body{padding:6px 10px 8px;font-size:13px;line-height:1.35}
.pair{display:flex;flex-wrap:wrap;gap:8px 32px}
.variant{flex:none;width:270px;max-width:100%}
.vlabel{margin:0 0 3px;font-size:12px;font-weight:700;color:#5b4a63}
.cards,.bar,.form{outline:2px dashed #8c7799;outline-offset:2px}
.card{padding:4px 6px;border-radius:6px;background:#bfe0ff;color:#1e1226}
button{font:inherit;padding:4px 8px;border:1px solid #8a7a94;border-radius:6px;background:#fff;color:#1e1226}
.push{background:#fde7c8}
input{font:inherit;width:100%;padding:2px 6px;border:1px solid #8a7a94;border-radius:4px;background:#bfe0ff}`;

function pairOf(flex: Variant, grid: Variant) {
  return {
    html: `<div class="pair"><div class="variant flex-v"><p class="vlabel">Flexbox</p>${flex.html}</div><div class="variant grid-v"><p class="vlabel">Grid</p>${grid.html}</div></div>`,
    css: `${VISUAL_CSS}\n${scope(flex.css, '.flex-v')}\n${scope(grid.css, '.grid-v')}`,
  };
}

const codeDetails = (flex: Variant, grid: Variant, html?: ReactNode): MiniDetail[] => [
  { label: 'Flexbox', content: <MiniCode lang="css" label="CSS mit Flexbox" code={flex.css} /> },
  { label: 'Grid', content: <MiniCode lang="css" label="CSS mit Grid" code={grid.css} /> },
  {
    label: 'HTML',
    content: html ?? (
      <>
        <p>Das HTML ist in beiden Varianten gleich.</p>
        <MiniCode lang="html" code={flex.html} />
      </>
    ),
  },
];

interface Box {
  x: number;
  y: number;
  w: number;
  r: number;
}
interface VM {
  items: Box[];
  /** Items mit gleicher Oberkante */
  rows: Box[][];
  /** So weit ragen Items rechts aus dem Container */
  overflow: number;
}

function measure(doc: Document, variant: string, items: string): VM | null {
  const cont = doc.querySelector(`${variant} > :last-child`);
  if (!cont) return null;
  const c = cont.getBoundingClientRect();
  const list = Array.from(cont.querySelectorAll(items)).map((el): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, r: r.right - c.left };
  });
  const rows: Box[][] = [];
  for (const it of list) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last[0].y - it.y) < 1) last.push(it);
    else rows.push([it]);
  }
  return { items: list, rows, overflow: Math.max(0, ...list.map((it) => it.r - c.width)) };
}

/** Misst beide Varianten nach jedem Rendern der Vorschau */
function usePair(items: string) {
  const [m, setM] = useState<{ f: VM; g: VM } | null>(null);
  const onRender = useCallback(
    (doc: Document) => {
      const f = measure(doc, '.flex-v', items);
      const g = measure(doc, '.grid-v', items);
      if (f && g) setM({ f, g });
    },
    [items],
  );
  return [m, onRender] as const;
}

/* ---------- 1. Navigation: Breite aus dem Text ---------- */

const NAV_LABELS = ['Start', 'Kurse', 'Blog', 'Team', 'Hilfe'];

export function FlexOrGridNavDemo() {
  const [count, setCount] = useState(3);
  const [m, onRender] = usePair('button');
  const html = `<div class="bar">
${NAV_LABELS.slice(0, count)
  .map((l) => `  <button type="button">${l}</button>`)
  .join('\n')}
  <button type="button" class="push">Login</button>
</div>`;
  const flex: Variant = {
    html,
    css: `.bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.push {
  margin-left: auto;
}`,
  };
  const grid: Variant = {
    html,
    css: `.bar {
  display: grid;
  grid-template-columns: repeat(${count}, auto) 1fr;
  gap: 6px;
}
.push {
  justify-self: end;
}`,
  };
  const pair = pairOf(flex, grid);
  const over = m ? m.g.overflow : 0;
  return (
    <MiniPlayground
      title="Navigation mit Login rechts"
      task="Füg Buttons hinzu, bis der Platz nicht mehr reicht."
      onReset={() => setCount(3)}
      controls={<Slider label="Buttons vor dem Login" value={count} min={2} max={5} onChange={setCount} />}
      result={
        over > 0.75 ? (
          'Kein Platz mehr: Flexbox bricht in eine neue Zeile um. Das Grid bleibt bei einer Zeile und läuft über.'
        ) : (
          <>
            Beide sehen gleich aus. Aber die Zahl {count} steht im Grid-CSS. Im Flexbox-CSS steht sie nirgends.
          </>
        )
      }
      details={codeDetails(flex, grid)}
    >
      <LivePreview title="Vorschau: Navigation mit Flexbox und mit Grid" html={pair.html} css={pair.css} minHeight={130} onRender={onRender} />
      <Facts
        items={[
          { label: 'Zeilen bei Flexbox', value: m ? m.f.rows.length : '…' },
          { label: 'Überlauf beim Grid', value: m ? (over > 0.75 ? `${fmt(over)} px` : 'keiner') : '…', tone: over > 0.75 ? 'bad' : undefined },
          { label: 'Spalten im Grid-CSS', value: <code>{`repeat(${count}, auto) 1fr`}</code> },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Formular: Kanten über Zeilen hinweg ---------- */

type Len = 'short' | 'mixed' | 'long';
const LEN_OPTIONS = [
  { value: 'short' as const, label: 'kurz' },
  { value: 'mixed' as const, label: 'gemischt' },
  { value: 'long' as const, label: 'lang' },
];
const FORM_LABELS: Record<Len, string[]> = {
  short: ['Name', 'Mail', 'Ort'],
  mixed: ['Name', 'E-Mail-Adresse', 'Ort'],
  long: ['Vollständiger Name', 'E-Mail-Adresse', 'Wohnort'],
};

export function FlexOrGridFormDemo() {
  const [len, setLen] = useState<Len>('mixed');
  const [m, onRender] = usePair('input');
  const labels = FORM_LABELS[len];
  const flex: Variant = {
    html: `<div class="form">
${labels.map((l, i) => `  <div class="row">\n    <label for="f${i}">${l}</label>\n    <input id="f${i}">\n  </div>`).join('\n')}
</div>`,
    css: `.form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.row label {
  flex: none;
}`,
  };
  const grid: Variant = {
    html: `<div class="form">
${labels.map((l, i) => `  <label for="g${i}">${l}</label>\n  <input id="g${i}">`).join('\n')}
</div>`,
    css: `.form {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 4px 8px;
}`,
  };
  const pair = pairOf(flex, grid);
  const starts = (vm: VM) => vm.items.map((it) => it.x);
  const aligned = (vm: VM) => starts(vm).every((x) => near(x, starts(vm)[0]));
  const text = (vm: VM) => (aligned(vm) ? `alle bei ${fmt(starts(vm)[0])} px` : `${starts(vm).map(fmt).join(', ')} px`);
  return (
    <MiniPlayground
      title="Wo beginnen die Felder?"
      task="Ändere die Beschriftungen und achte auf die linke Kante der Felder."
      onReset={() => setLen('mixed')}
      controls={<Segmented label="Länge der Beschriftungen" value={len} options={LEN_OPTIONS} onChange={setLen} />}
      result="Bei Flexbox kennt keine Zeile die andere. Im Grid teilen sich alle Zeilen die Spalten."
      details={codeDetails(
        flex,
        grid,
        <>
          <p>Eine Zeile mit Flexbox braucht einen Wrapper, im Grid nicht:</p>
          <MiniCode lang="html" label="Flexbox: eine Zeile" code={flex.html.split('\n').slice(1, 5).join('\n')} />
          <MiniCode lang="html" label="Grid: eine Zeile" code={grid.html.split('\n').slice(1, 3).join('\n')} />
        </>,
      )}
    >
      <LivePreview title="Vorschau: Formular mit Flexbox und mit Grid" html={pair.html} css={pair.css} minHeight={210} onRender={onRender} />
      <Facts
        items={[
          { label: 'Feldbeginn Flexbox', value: m ? text(m.f) : '…', tone: m ? (aligned(m.f) ? 'good' : 'bad') : undefined },
          { label: 'Feldbeginn Grid', value: m ? text(m.g) : '…', tone: m ? (aligned(m.g) ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Karten: die letzte Zeile ---------- */

type CardFlex = 'basis' | 'auto' | 'pct';
const CARD_OPTIONS = [
  { value: 'basis' as const, label: '1 1 80px' },
  { value: 'auto' as const, label: '1 1 auto' },
  { value: 'pct' as const, label: 'feste %' },
];
const CARD_RULE: Record<CardFlex, string> = {
  basis: 'flex: 1 1 80px;',
  auto: 'flex: 1 1 auto;',
  pct: 'flex: 0 0 calc((100% - 2 * 8px) / 3);',
};
const CARD_TITLES = ['Gap', 'Spuren', 'Grid', 'Flexbox', 'Linien', 'Subgrid'];

/** Größter Abstand der Kanten zu Zeile 1, verglichen Item für Item. null: nur eine Zeile */
function edgeDiff(vm: VM): number | null {
  if (vm.rows.length < 2) return null;
  let diff = 0;
  for (const row of vm.rows.slice(1))
    row.forEach((b, k) => {
      const a = vm.rows[0][k];
      if (a) diff = Math.max(diff, Math.abs(a.x - b.x), Math.abs(a.r - b.r));
    });
  return diff;
}

export function FlexOrGridCardsDemo() {
  const [count, setCount] = useState(5);
  const [rule, setRule] = useState<CardFlex>('basis');
  const [m, onRender] = usePair('.card');
  const html = `<div class="cards">
${CARD_TITLES.slice(0, count)
  .map((t) => `  <div class="card">${t}</div>`)
  .join('\n')}
</div>`;
  const flex: Variant = {
    html,
    css: `.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.card {
  ${CARD_RULE[rule]}
}`,
  };
  const grid: Variant = {
    html,
    css: `.cards {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(80px, 1fr));
  gap: 8px;
}`,
  };
  const pair = pairOf(flex, grid);
  const df = m ? edgeDiff(m.f) : null;
  const dg = m ? edgeDiff(m.g) : null;
  const edge = (d: number | null) => (!m ? '…' : d === null ? 'nur eine Zeile' : d < 0.75 ? 'fluchten' : `bis ${fmt(d)} px versetzt`);
  const tone = (d: number | null) => (d === null ? undefined : d < 0.75 ? ('good' as const) : ('bad' as const));

  let result: ReactNode = 'Wird gemessen …';
  if (m) {
    const last = m.f.rows[m.f.rows.length - 1][0].w;
    const first = m.f.rows[0][0].w;
    if (rule === 'pct')
      result = 'Die Karten dürfen nicht mehr wachsen. Dafür stehen im CSS fest drei Spalten.';
    else if (rule === 'auto') result = 'Der Text jeder Karte bestimmt, wie viele Karten in eine Zeile passen.';
    else if (df === null) result = 'Alle Karten stehen in einer Zeile. Nimm mehr Karten.';
    else if (df < 0.75) result = 'Alle Zeilen sind voll. Darum sehen beide gleich aus. Ändere die Anzahl.';
    else
      result = `Flexbox streckt die letzte Zeile (${fmt(last)} statt ${fmt(first)} px). Das Grid behält die Spalten.`;
  }
  return (
    <MiniPlayground
      title="Was macht die letzte Zeile?"
      task="Bei welcher Anzahl sind beide gleich?"
      onReset={() => {
        setCount(5);
        setRule('basis');
      }}
      controls={
        <>
          <Slider label="Anzahl der Karten" value={count} min={3} max={6} onChange={setCount} />
          <Segmented label="flex der Flexbox-Karten" value={rule} options={CARD_OPTIONS} onChange={setRule} />
        </>
      }
      result={result}
      details={codeDetails(flex, grid)}
    >
      <LivePreview title="Vorschau: Karten mit Flexbox und mit Grid" html={pair.html} css={pair.css} minHeight={130} onRender={onRender} />
      <Facts
        items={[
          { label: 'Kanten bei Flexbox', value: edge(df), tone: tone(df) },
          { label: 'Kanten beim Grid', value: edge(dg), tone: tone(dg) },
        ]}
      />
    </MiniPlayground>
  );
}
