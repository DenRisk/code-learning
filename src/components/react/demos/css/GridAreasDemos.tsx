'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { drawGridLines, GRID_LINES_CSS } from './gridOverlay';
import '../../../../styles/demos/grid-linien-bereiche.css';

// Vier kleine Demos zur Lektion „Grid Lines und Grid Areas“. Positionen und Reihenfolge misst der Browser.

const NAMES = ['head', 'nav', 'main', 'aside', 'foot'];

/* ---------- 1. Ein Fehler im Template ---------- */

type Template = 'ok' | 'form' | 'kurz' | 'mian' | 'punkt';

const TEMPLATE_OPTIONS: { value: Template; label: string }[] = [
  { value: 'ok', label: 'Alles richtig' },
  { value: 'form', label: 'nav ist kein Rechteck' },
  { value: 'kurz', label: 'Zeile 2 ist zu kurz' },
  { value: 'mian', label: 'Tippfehler am Item: mian' },
  { value: 'punkt', label: 'Leere Zelle mit Punkt' },
];

const OK_ROWS = ['"head head head"', '"nav  main aside"', '"foot foot foot"'];
const TEMPLATE_ROWS: Record<Template, string[]> = {
  ok: OK_ROWS,
  form: ['"head head head"', '"nav  main aside"', '"nav  nav  foot"'],
  kurz: ['"head head head"', '"nav  main"', '"foot foot foot"'],
  mian: OK_ROWS,
  punkt: ['"head head ."', '"nav  main aside"', '"foot foot foot"'],
};

/** Zeichnet die benannten Bereiche hinter die Items. Quelle ist der Wert, den der Browser berechnet hat. */
function drawAreas(doc: Document, computed: string) {
  const layer = doc.querySelector('.areas');
  if (!layer) return;
  const names = new Set(computed === 'none' ? [] : computed.replace(/["\n]/g, ' ').split(/\s+/));
  const box = (name: string) => {
    const d = doc.createElement('div');
    d.style.gridArea = name;
    d.textContent = name;
    return d;
  };
  layer.replaceChildren(...[...names].filter((n) => /^[a-z]+$/.test(n)).map(box));
  // Das falsch benannte Item legt implizite Spuren an. Ein unsichtbares Gegenstück tut hier dasselbe, sonst passen die Spalten nicht.
  if (doc.querySelector('.item.pink')) {
    const ghost = box('mian');
    ghost.style.visibility = 'hidden';
    layer.appendChild(ghost);
  }
}

export function GridTemplateErrorDemo() {
  const [t, setT] = useState<Template>('ok');
  const [m, setM] = useState<{ areas: string; row: number | null; col: number | null } | null>(null);
  const rows = TEMPLATE_ROWS[t];
  const items = NAMES.map((n) => (t === 'mian' && n === 'main' ? 'mian' : n));
  const layout = `display: grid;
  grid-template-columns: 44px 1fr 48px;
  grid-template-rows: 26px 32px 26px;
  grid-template-areas:
    ${rows.join('\n    ')};
  grid-auto-columns: 38px;
  grid-auto-rows: 24px;
  gap: 4px;`;
  const css = `.grid {
  ${layout}
}

${items.map((n, i) => `.item-${i + 1} { grid-area: ${n}; }`).join('\n')}`;
  // .areas ist ein zweites Grid mit denselben Spuren hinter dem ersten. Es zeigt Bereiche ohne Item.
  const html = `<div class="stage"><div class="areas" aria-hidden="true"></div><div class="grid">${items
    .map((n, i) => `<div class="item item-${i + 1}${n === 'mian' ? ' pink' : ''}">${n}</div>`)
    .join('')}</div></div>`;
  const visual = `${GRID_LINES_CSS}
.stage{padding-bottom:12px}
.item{min-height:0;font-size:12px}
.areas{position:absolute;inset:28px 30px 12px;${layout}}
.areas>div{display:grid;place-items:center;border:2px dashed #7c3aed;border-radius:4px;color:#5b21b6;font:600 12px/1 ui-monospace,monospace}`;
  const where = m?.row && m.col ? `in Zeile ${m.row}, Spalte ${m.col}` : 'hinter dem Grid';

  const result: Record<Template, ReactNode> = {
    ok: 'Jedes Item nennt nur einen Namen und landet in seinem Bereich.',
    form: <>Das ganze Template ist ungültig, kein Name existiert. Alle fünf Items liegen übereinander {where}.</>,
    kurz: <>Das ganze Template ist ungültig, nicht nur Zeile 2. Alle fünf Items liegen übereinander {where}.</>,
    mian: <>Den Namen mian gibt es nicht. Das Item landet {where}, der Bereich main bleibt leer.</>,
    punkt: 'Der Punkt steht für eine Zelle ohne Namen. Rechts oben bleibt Platz frei.',
  };

  return (
    <MiniPlayground
      title="Ein Fehler im Template"
      task="Wähl einen Fehler. Wie viele Items trifft er?"
      onReset={() => setT('ok')}
      controls={<Select label="Beispiel" value={t} options={TEMPLATE_OPTIONS} onChange={setT} />}
      result={result[t]}
      details={[
        {
          label: 'Messwert',
          content: (
            <>
              <MiniCode lang="css" code={`grid-template-areas: ${m?.areas.replace(/" "/g, '"\n  "').replace(/^"/, '\n  "') ?? '…'};`} label="Berechneter Wert von grid-template-areas" />
              <p>
                So steht der Wert in <code>getComputedStyle</code>. Bei <code>none</code> hat der Browser das Template verworfen.
              </p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <pre className="gla-tpl" role="group" aria-label="grid-template-areas">
        {rows.join('\n')}
      </pre>
      <LivePreview
        title="Vorschau: Seitenlayout mit nummerierten Linien"
        html={html}
        css={`${visual}\n${css}`}
        minHeight={184}
        onRender={(doc) => {
          const grid = doc.querySelector('.grid');
          const third = doc.querySelector('.item-3');
          const areas = grid && doc.defaultView?.getComputedStyle(grid).gridTemplateAreas;
          const g = drawGridLines(doc, { cols: { explicit: 3 }, rows: { explicit: 3 } });
          if (!areas || !g || !third) return;
          drawAreas(doc, areas);
          const p = g.locate(third);
          setM({ areas, row: p.row?.[0] ?? null, col: p.col?.[0] ?? null });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Bereiche und Linien-Namen ---------- */

type Column = 'main' | 'main-start / aside-end' | 'nav / main' | 'nav-end / aside-start';
const COLUMN_OPTIONS: { value: Column; label: string }[] = [
  { value: 'main', label: 'grid-column: main' },
  { value: 'main-start / aside-end', label: 'grid-column: main-start / aside-end' },
  { value: 'nav / main', label: 'grid-column: nav / main' },
  { value: 'nav-end / aside-start', label: 'grid-column: nav-end / aside-start' },
];
const COLUMN_NAMES: Record<Column, [string, string]> = {
  main: ['main-start', 'main-end'],
  'main-start / aside-end': ['main-start', 'aside-end'],
  'nav / main': ['nav-start', 'main-end'],
  'nav-end / aside-start': ['nav-end', 'aside-start'],
};
const COLS = ['nav', 'main', 'aside'];

export function GridLineNamesDemo() {
  const [column, setColumn] = useState<Column>('main');
  const [source, setSource] = useState<'areas' | 'lines'>('areas');
  const [m, setM] = useState<{ raw: string; col: [number, number] | null } | null>(null);
  const css = `.grid {
  display: grid;
${
    source === 'areas'
      ? `  grid-template-columns: 1fr 1fr 1fr;
  grid-template-areas: "nav main aside";`
      : `  grid-template-columns:
    [nav-start] 1fr
    [nav-end main-start] 1fr
    [main-end aside-start] 1fr
    [aside-end];`
  }
  gap: 8px;
}

.nav   { grid-column: nav; }
.main  { grid-column: main; }
.aside { grid-column: aside; }

.banner {
  grid-row: 2;
  grid-column: ${column};
}`;
  const names = (side: 'start' | 'end') => `<div class="names ${side}" aria-hidden="true">${COLS.map((n) => `<span>${n}-${side}</span>`).join('')}</div>`;
  const html = `${names('start')}${names('end')}<div class="stage"><div class="grid">${COLS.map((n) => `<div class="item ${n}">${n}</div>`).join(
    '',
  )}<div class="item banner pink">banner</div></div></div>`;
  const visual = `${GRID_LINES_CSS}
body{padding:10px 14px 14px}
.stage{padding:24px 0 6px}
.names{display:grid;grid-template-columns:repeat(3,1fr);color:#5b21b6;font:italic 600 11px/1.5 ui-monospace,monospace}
.names.end{text-align:right}`;
  const [from, to] = COLUMN_NAMES[column];

  return (
    <MiniPlayground
      title="Welche Linien findet der Name?"
      task="Oben stehen die Namen der Linien. Platziere den Banner damit."
      onReset={() => {
        setColumn('main');
        setSource('areas');
      }}
      controls={
        <>
          <Select label="Banner" value={column} options={COLUMN_OPTIONS} onChange={setColumn} />
          <Segmented
            label="Woher kommen die Namen?"
            value={source}
            options={[
              { value: 'areas', label: 'Bereiche' },
              { value: 'lines', label: '[ Linien ]' },
            ]}
            onChange={setSource}
          />
        </>
      }
      result={
        <>
          Der Banner reicht von <code>{from}</code> bis <code>{to}</code>
          {m?.col ? `, also von Linie ${m.col[0]} bis Linie ${m.col[1]}` : ''}.{' '}
          {source === 'areas' ? 'Die Namen hat der Browser aus den Bereichen gebildet.' : 'Die Namen stehen in eckigen Klammern im CSS.'}
        </>
      }
      details={[
        {
          label: 'Berechneter Wert',
          content: (
            <>
              <MiniCode lang="css" code={`grid-template-columns: ${m?.raw ?? '…'};`} label="Berechneter Wert von grid-template-columns" />
              <p>
                {source === 'areas'
                  ? 'Die Namen aus den Bereichen stehen nicht in diesem Wert. Benutzen kannst du sie trotzdem.'
                  : 'Selbst benannte Linien stehen in diesem Wert.'}
              </p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: drei Spalten mit benannten Linien"
        html={html}
        css={`${visual}\n${css}`}
        minHeight={150}
        onRender={(doc) => {
          const grid = doc.querySelector('.grid');
          const banner = doc.querySelector('.banner');
          const raw = grid && doc.defaultView?.getComputedStyle(grid).gridTemplateColumns;
          const g = drawGridLines(doc, { cols: { explicit: 3 } });
          if (raw && banner && g) setM({ raw, col: g.locate(banner).col });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Überlappen ---------- */

export function GridOverlapDemo() {
  const [z, setZ] = useState(false);
  const [order, setOrder] = useState(false);
  const [top, setTop] = useState<string | null>(null);
  const css = `.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: repeat(3, 32px);
}

.a {
  grid-area: 1 / 1 / 3 / 3;${order ? '\n  order: 1;' : ''}${z ? '\n  z-index: 1;' : ''}
}

.b {
  grid-area: 2 / 2 / 4 / 4;
}`;

  return (
    <MiniPlayground
      title="Wer liegt oben?"
      task="Beide Items teilen sich die mittlere Zelle. Hol A nach oben."
      onReset={() => {
        setZ(false);
        setOrder(false);
      }}
      controls={
        <>
          <Toggle label="z-index: 1 auf A" checked={z} onChange={setZ} />
          <Toggle label="order: 1 auf A" checked={order} onChange={setOrder} />
        </>
      }
      result={
        <>
          <strong>{top ?? '…'} liegt oben.</strong>{' '}
          {z && order
            ? 'Eins von beiden hätte gereicht.'
            : z
              ? 'z-index wirkt auf Grid-Items auch ohne position.'
              : order
                ? 'Mit order: 1 kommt A nach B an die Reihe und wird zuletzt gemalt.'
                : 'B steht im HTML nach A und wird deshalb zuletzt gemalt.'}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: zwei Items, die sich überlappen"
        html={'<div class="grid"><div class="item a pink">A</div><div class="item b">B</div></div>'}
        css={`${GRID_LINES_CSS}\nbody{padding:14px}\n.a{place-content:start;align-items:start;padding:6px 10px}\n.b{justify-content:end;align-items:end;padding:6px 10px}\n${css}`}
        minHeight={124}
        onRender={(doc) => {
          const a = doc.querySelector('.a')?.getBoundingClientRect();
          const b = doc.querySelector('.b')?.getBoundingClientRect();
          if (!a || !b) return;
          const hit = doc.elementsFromPoint((b.left + a.right) / 2, (b.top + a.bottom) / 2)[0];
          setTop(hit?.textContent ?? null);
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Sichtbare Reihenfolge und HTML-Reihenfolge ---------- */

type View = 'breit' | 'schmal' | 'vertauscht';
const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: 'breit', label: 'Breit: nav neben main' },
  { value: 'schmal', label: 'Schmal: nav, dann main' },
  { value: 'vertauscht', label: 'Schmal: main, dann nav' },
];
const VIEW_AREAS: Record<View, string> = {
  breit: '"head head" "nav main" "foot foot"',
  schmal: '"head" "nav" "main" "foot"',
  vertauscht: '"head" "main" "nav" "foot"',
};
const ORDER_ITEMS = ['head', 'nav', 'main', 'foot'];

export function GridOrderDemo() {
  const [view, setView] = useState<View>('schmal');
  const [visual, setVisual] = useState<string[]>([]);
  const css = `.grid {
  display: grid;
  grid-template-areas: ${VIEW_AREAS[view]};
  gap: 6px;
}

${ORDER_ITEMS.map((n) => `.${n} { grid-area: ${n}; }`).join('\n')}`;
  const html = `<div class="stage"><div class="grid">${ORDER_ITEMS.map((n) => `<button type="button" class="item ${n}">${n}</button>`).join('')}</div></div>`;

  /** Verbindet die Items in HTML-Reihenfolge mit einer Linie */
  const onRender = (doc: Document) => {
    const stage = doc.querySelector('.stage');
    if (!stage) return;
    stage.querySelector('.path')?.remove();
    const s = stage.getBoundingClientRect();
    const spots = ORDER_ITEMS.map((name) => {
      const r = doc.querySelector(`.${name}`)!.getBoundingClientRect();
      return { name, x: r.left - s.left + 30, y: r.top - s.top + r.height / 2 };
    });
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'path');
    svg.setAttribute('aria-hidden', 'true');
    // Bögen halten die Linien auseinander: seitlich, wenn ein Item übersprungen wird, nach unten neben dem Text
    spots.slice(1).forEach((p, i) => {
      const q = spots[i];
      const skips = Math.abs(p.y - q.y) > 60;
      const dx = skips ? (i === 0 ? -34 : 44) : 0;
      const dy = p.y === q.y ? 24 : 0;
      const path = doc.createElementNS(ns, 'path');
      path.setAttribute('d', `M${q.x} ${q.y} Q${(q.x + p.x) / 2 + dx} ${(q.y + p.y) / 2 + dy} ${p.x} ${p.y}`);
      svg.appendChild(path);
    });
    spots.forEach((p, i) => {
      const c = doc.createElementNS(ns, 'circle');
      c.setAttribute('cx', String(p.x));
      c.setAttribute('cy', String(p.y));
      c.setAttribute('r', '11');
      const t = doc.createElementNS(ns, 'text');
      t.setAttribute('x', String(p.x));
      t.setAttribute('y', String(p.y + 4.5));
      t.textContent = String(i + 1);
      svg.append(c, t);
    });
    stage.appendChild(svg);
    setVisual([...spots].sort((a, b) => a.y - b.y || a.x - b.x).map((p) => p.name));
  };

  const same = visual.join() === ORDER_ITEMS.join();
  return (
    <MiniPlayground
      title="Welchen Weg nimmt die Tab-Taste?"
      task="Die Zahlen zeigen die Reihenfolge im HTML. Tausch das Template und folge der Linie."
      onReset={() => setView('schmal')}
      controls={<Select label="grid-template-areas" value={view} options={VIEW_OPTIONS} onChange={setView} />}
      result={
        same || !visual.length
          ? 'Du siehst dieselbe Reihenfolge wie im HTML. Der Fokus springt nicht.'
          : 'main steht sichtbar vor nav. Der Fokus geht trotzdem zuerst zu nav und springt danach zurück nach oben.'
      }
      details={[
        {
          label: 'Reihenfolge',
          content: (
            <Facts
              items={[
                { label: 'Sichtbar (gemessen)', value: visual.join(', ') || '…' },
                { label: 'Im HTML', value: ORDER_ITEMS.join(', ') },
              ]}
            />
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Seitenlayout aus vier Knöpfen"
        html={html}
        css={`${GRID_LINES_CSS}
.stage{padding:14px}
.item{min-height:38px;padding:0;font-size:14px}
.item:focus-visible{outline:3px solid #c21366;outline-offset:1px}
.path{position:absolute;z-index:2;inset:0;width:100%;height:100%;pointer-events:none}
.path path{fill:none;stroke:#c21366;stroke-width:2.5}
.path circle{fill:#c21366}
.path text{fill:#fff;font:700 13px/1 system-ui,sans-serif;text-anchor:middle}
${css}`}
        minHeight={198}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
