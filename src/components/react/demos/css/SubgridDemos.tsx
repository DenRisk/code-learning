'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Subgrid“: zwei Karten nebeneinander, gemessen in der Vorschau.
// Die gestrichelten Linien zeigen die Zeilen-Spuren der Liste.

const GAP = 12;
const BORDER = 1;
/** Bis zu diesem Abstand gelten Kanten als bündig */
const TOL = 1;

// Nur zur Darstellung, steht nicht im gezeigten Code. max-width: Der lange Titel soll auch am Desktop umbrechen.
// .band ist absolut positioniert und nimmt am Grid nicht teil.
const VISUAL_CSS = `body{padding:8px 8px 8px 26px;font-size:14px;line-height:1.3}
.list{position:relative;max-width:300px}
.card{background:#fff8fb;border-color:#b9a5c4;border-radius:6px}
.card > *{overflow-wrap:anywhere}
.card h3{background:#4f8fcf33;font-size:15px;line-height:1.25}
.card .text{background:#f2b84b40}
.card .act{background:#2f9e6638}
.card button{font:inherit;padding:2px 8px}
.band{position:absolute;left:-18px;right:0;box-sizing:border-box;border-block:1.5px dashed #7c3aed;color:#5b21b6;font:700 12px/1.2 ui-monospace,monospace;pointer-events:none}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;

type Method = 'nested' | 'subgrid' | 'flex' | 'contents';

const LIST = `.list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${GAP}px;
}`;

/** CSS für Liste und Karte. `gap` ist das eigene row-gap im Subgrid, null heißt: geerbt. */
function buildCss(method: Method, { span = 3, gap = null as number | null, pad = 8 } = {}) {
  const box = `  padding: ${pad}px;\n  border: ${BORDER}px solid;\n}\n.card > * { margin: 0; }`;
  switch (method) {
    case 'subgrid':
      return `${LIST}\n.card {\n  display: grid;\n  grid-row: span ${span};\n  grid-template-rows: subgrid;\n${gap === null ? '' : `  row-gap: ${gap}px;\n`}${box}`;
    case 'nested':
      return `${LIST}\n.card {\n  display: grid;\n  grid-template-rows: auto 1fr auto;\n  row-gap: ${GAP}px;\n${box}`;
    case 'flex':
      return `${LIST}\n.card {\n  display: flex;\n  flex-direction: column;\n  row-gap: ${GAP}px;\n${box}\n.card .act { margin-top: auto; }`;
    case 'contents':
      return `.list {\n  display: grid;\n  grid-auto-flow: column;\n  grid-auto-columns: minmax(0, 1fr);\n  grid-template-rows: repeat(3, auto);\n  gap: ${GAP}px;\n}\n.card {\n  display: contents;\n${box}`;
  }
}

const LONG = 'Ein längerer Titel für diese Karte';
function buildHtml(long = true, text1 = 'Zwei Sätze Text. Nicht mehr.') {
  const card = (title: string, text: string) =>
    `  <article class="card">\n    <h3>${title}</h3>\n    <p class="text">${text}</p>\n    <div class="act"><button type="button">Mehr</button></div>\n  </article>`;
  return `<div class="list">\n${card('Kurz', text1)}\n${card(long ? LONG : 'Titel', 'Kurzer Text.')}\n</div>`;
}

interface Measured {
  /** Zeilen-Spuren der Liste in px */
  tracks: number[];
  listRows: string;
  cardRows: string;
  /** Oberkanten in Karte 1 und 2, relativ zur Liste */
  text: number[];
  button: number[];
  /** Abstand zwischen Titel und Text in Karte 1 */
  inner: number;
  overlap: boolean;
  card: { w: number; h: number };
}

function measure(doc: Document): Measured | null {
  const win = doc.defaultView;
  const list = doc.querySelector<HTMLElement>('.list');
  const cards = Array.from(doc.querySelectorAll<HTMLElement>('.card'));
  if (!win || !list || cards.length < 2) return null;
  list.querySelectorAll('.band').forEach((b) => b.remove());
  const top = list.getBoundingClientRect().top;
  const cs = win.getComputedStyle(list);
  const tracks = cs.gridTemplateRows.split(/\s+/).map(parseFloat).filter(Number.isFinite);
  const kids = cards.map((c) => Array.from(c.children).map((k) => k.getBoundingClientRect()));
  const overlap = kids.some((k) => k.some((a, i) => k.slice(i + 1).some((b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > TOL)));
  const box = cards[0].getBoundingClientRect();
  const result: Measured = {
    tracks,
    listRows: cs.gridTemplateRows,
    cardRows: win.getComputedStyle(cards[0]).gridTemplateRows,
    text: kids.map((k) => k[1].top - top),
    button: cards.map((c) => c.querySelector('button')!.getBoundingClientRect().top - top),
    inner: kids[0][1].top - kids[0][0].bottom,
    overlap,
    card: { w: box.width, h: box.height },
  };
  // Spuren der Liste einzeichnen
  let y = 0;
  tracks.forEach((h, i) => {
    const b = doc.createElement('div');
    b.className = 'band';
    b.setAttribute('aria-hidden', 'true');
    b.textContent = String(i + 1);
    b.style.top = `${y}px`;
    b.style.height = `${h}px`;
    list.appendChild(b);
    y += h + (parseFloat(cs.rowGap) || 0);
  });
  return result;
}

function useCards() {
  const [m, setM] = useState<Measured | null>(null);
  const onRender = useCallback((doc: Document) => {
    const next = measure(doc);
    setM((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);
  return [m, onRender] as const;
}

const delta = (v: number[]) => Math.abs(v[0] - v[1]);
function flush(v: number[] | undefined): { value: string; tone?: 'good' | 'bad' } {
  if (!v) return { value: '…' };
  const d = delta(v);
  return d <= TOL ? { value: 'ja', tone: 'good' } : { value: `nein, ${px(d)} versetzt`, tone: 'bad' };
}

const Preview = ({ title, html, css, onRender, min }: { title: string; html: string; css: string; onRender: (doc: Document) => void; min: number }) => (
  <LivePreview title={title} html={html} css={`${css}\n${VISUAL_CSS}`} minHeight={min} onRender={onRender} />
);

/* ---------- 1. Mit und ohne Subgrid ---------- */

export function SubgridAlignDemo() {
  const [method, setMethod] = useState<'nested' | 'subgrid'>('nested');
  const [long, setLong] = useState(true);
  const [m, onRender] = useCards();
  const css = buildCss(method);
  const html = buildHtml(long);
  return (
    <MiniPlayground
      title="Texte auf eine Höhe bringen"
      task="Schalte auf subgrid. Gestrichelt sind die Zeilen der Liste."
      onReset={() => {
        setMethod('nested');
        setLong(true);
      }}
      controls={
        <>
          <Segmented
            label=".card { grid-template-rows }"
            value={method}
            options={[
              { value: 'nested', label: 'auto 1fr auto' },
              { value: 'subgrid', label: 'subgrid' },
            ]}
            onChange={setMethod}
          />
          <Toggle label="Langer Titel in Karte 2" checked={long} onChange={setLong} />
        </>
      }
      result={
        method === 'subgrid'
          ? 'Beide Karten nutzen die drei Zeilen der Liste. Der höchste Titel bestimmt Zeile 1 für beide.'
          : long
            ? 'Jede Karte rechnet ihre Zeilen allein aus. Der lange Titel schiebt nur den Text in Karte 2 nach unten.'
            : 'Die Titel sind gleich hoch. Deshalb passt es zufällig auch ohne Subgrid.'
      }
      details={[
        {
          label: 'Messwerte',
          content: m && (
            <Facts
              items={[
                { label: 'Text oben, Karte 1', value: px(m.text[0]) },
                { label: 'Text oben, Karte 2', value: px(m.text[1]) },
                { label: 'Zeilen der Liste', value: m.listRows },
                { label: 'Zeilen von Karte 1', value: m.cardRows },
              ]}
            />
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <Preview title="Vorschau: zwei Karten nebeneinander" html={html} css={css} onRender={onRender} min={178} />
      <Facts items={[{ label: 'Texte bündig?', ...flush(m?.text) }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Spanne ---------- */

type Span = '1' | '2' | '3' | '4';

export function SubgridSpanDemo() {
  const [span, setSpan] = useState<Span>('3');
  const [m, onRender] = useCards();
  const css = buildCss('subgrid', { span: Number(span) });
  const RESULT: Record<Span, ReactNode> = {
    '1': 'Eine Zeile für drei Kinder: Titel, Text und Button liegen übereinander.',
    '2': 'Es entsteht keine dritte Zeile. Der Button landet in der letzten und liegt auf dem Text.',
    '3': 'Drei Zeilen für drei Kinder. Jedes Kind hat seine eigene.',
    '4': <>Zeile 4 ist leer, aber trotzdem {m ? px(m.tracks[3] ?? 0) : '…'} hoch. Darin stecken Padding und Rahmen der Karte unten.</>,
  };
  return (
    <MiniPlayground
      title="Die Spanne muss passen"
      task="Jede Karte hat drei Kinder. Gib ihr zu wenige und zu viele Zeilen."
      onReset={() => setSpan('3')}
      controls={
        <Segmented
          label="grid-row: span …"
          value={span}
          options={[
            { value: '1', label: '1' },
            { value: '2', label: '2' },
            { value: '3', label: '3' },
            { value: '4', label: '4' },
          ]}
          onChange={setSpan}
        />
      }
      result={RESULT[span]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <Preview title="Vorschau: zwei Karten als Subgrid" html={buildHtml()} css={css} onRender={onRender} min={210} />
      <Facts items={[{ label: 'Kinder überlappen (gemessen)', value: m ? (m.overlap ? 'ja' : 'nein') : '…', tone: m ? (m.overlap ? 'bad' : 'good') : undefined }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Gap und Padding ---------- */

type OwnGap = 'inherit' | '0' | '20';
const GAP_RESULT: Record<OwnGap, string> = {
  inherit: 'Die Karte nutzt das Gap der Liste.',
  '0': 'Titel und Text stoßen aneinander, die Zeilen der Liste nicht.',
  '20': 'Titel und Text rücken auseinander, die Zeilen der Liste nicht.',
};

export function SubgridGapDemo() {
  const [gap, setGap] = useState<OwnGap>('inherit');
  const [wide, setWide] = useState(false);
  const [m, onRender] = useCards();
  const css = buildCss('subgrid', { gap: gap === 'inherit' ? null : Number(gap), pad: wide ? 20 : 8 });
  return (
    <MiniPlayground
      title="Gap und Padding der Karte"
      task="Setz das row-gap der Karte auf 0. Vergrößere danach das Padding."
      onReset={() => {
        setGap('inherit');
        setWide(false);
      }}
      controls={
        <>
          <Segmented
            label="row-gap der Karte"
            value={gap}
            options={[
              { value: 'inherit', label: 'geerbt' },
              { value: '0', label: '0' },
              { value: '20', label: '20px' },
            ]}
            onChange={setGap}
          />
          <Toggle label="Padding 20px statt 8px" checked={wide} onChange={setWide} />
        </>
      }
      result={
        <>
          {GAP_RESULT[gap]}
          {wide && ' Das Padding macht Zeile 1 und Zeile 3 höher.'}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <Preview title="Vorschau: zwei Karten als Subgrid" html={buildHtml(false, 'Text.')} css={css} onRender={onRender} min={150} />
      <Facts
        items={[
          { label: 'Titel bis Text (gemessen)', value: m ? px(m.inner) : '…' },
          { label: 'Höhe von Zeile 1 (gemessen)', value: m ? px(m.tracks[0]) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Alternativen ---------- */

const COMPARE_RESULT: Record<Method, ReactNode> = {
  flex: 'Nur der Button ist bündig. Der Text hängt am eigenen Titel.',
  nested: 'Wie bei Flex: Nur der Button ist bündig.',
  contents: 'Alles ist bündig, aber Rahmen und Padding der Karte sind weg.',
  subgrid: 'Alles ist bündig, und die Karte behält ihre Box.',
};

export function SubgridCompareDemo() {
  const [method, setMethod] = useState<Method>('flex');
  const [m, onRender] = useCards();
  const css = buildCss(method);
  return (
    <MiniPlayground
      title="Vier Lösungen im Vergleich"
      task="Welche Lösung macht alles bündig und behält die Karte?"
      onReset={() => setMethod('flex')}
      controls={
        <Segmented
          label="Lösung"
          value={method}
          options={[
            { value: 'flex', label: 'Flex' },
            { value: 'nested', label: 'Grid' },
            { value: 'contents', label: 'contents' },
            { value: 'subgrid', label: 'Subgrid' },
          ]}
          onChange={setMethod}
        />
      }
      result={COMPARE_RESULT[method]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <Preview title="Vorschau: zwei Karten nebeneinander" html={buildHtml()} css={css} onRender={onRender} min={178} />
      <Facts
        items={[
          { label: 'Texte bündig?', ...flush(m?.text) },
          { label: 'Buttons bündig?', ...flush(m?.button) },
          { label: 'Box von Karte 1', value: m ? (m.card.h > 0 ? `${fmt(m.card.w)} × ${px(m.card.h)}` : 'keine') : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
