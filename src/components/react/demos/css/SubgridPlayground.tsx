'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/subgrid.css';

// Kanten-Messer für Subgrid (CSS Grid Level 2, Abschnitt 9).
// Die Seite sagt vorher, in welcher Spur jedes Kind landet, wie hoch die Spuren der Liste werden
// und welche Kanten über die Karten hinweg bündig sind. Dann misst sie die Vorschau und vergleicht.

type Mode = 'subgrid' | 'nested' | 'flex' | 'contents';
type GapOv = 'inherit' | '0' | '8px' | '24px';
type Names = 'none' | 'own' | 'inherit';
type Content = 'mixed' | 'same';
type Cols = '1' | '2' | '3';

type PresetId =
  | 'subgrid'
  | 'nested'
  | 'flex'
  | 'contents'
  | 'six'
  | 'span2'
  | 'span4'
  | 'gap0'
  | 'pad24'
  | 'own'
  | 'inherit'
  | 'inheritNested'
  | 'contents6'
  | 'eigene';

interface State {
  preset: PresetId;
  mode: Mode;
  count: number;
  cols: Cols;
  span: number;
  gap: GapOv;
  pad: number;
  names: Names;
  content: Content;
}

const PARENT_GAP = 16;
const BORDER = 1;
const TOL = 1;

const BASE: Omit<State, 'preset'> = {
  mode: 'subgrid',
  count: 3,
  cols: '3',
  span: 3,
  gap: 'inherit',
  pad: 12,
  names: 'none',
  content: 'mixed',
};

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'subgrid', label: 'Karten mit Subgrid', patch: {} },
  { value: 'nested', label: 'Ohne Subgrid: verschachteltes Grid', patch: { mode: 'nested' } },
  { value: 'flex', label: 'Ohne Subgrid: Flex mit margin-top: auto', patch: { mode: 'flex' } },
  { value: 'contents', label: 'display: contents statt Subgrid', patch: { mode: 'contents' } },
  { value: 'six', label: 'Sechs Karten in zwei Reihen', patch: { count: 6 } },
  { value: 'span2', label: 'span 2: zu wenige Spuren', patch: { span: 2 } },
  { value: 'span4', label: 'span 4: eine Spur zu viel', patch: { span: 4 } },
  { value: 'gap0', label: 'row-gap: 0 im Subgrid', patch: { gap: '0' } },
  { value: 'pad24', label: 'Padding 24px: Beitrag zur Spur', patch: { pad: 24 } },
  { value: 'own', label: 'Eigene Liniennamen im Subgrid', patch: { names: 'own' } },
  { value: 'inherit', label: 'Liniennamen von der Liste geerbt', patch: { names: 'inherit', count: 6 } },
  { value: 'inheritNested', label: 'Geerbte Namen, aber ohne Subgrid', patch: { names: 'inherit', mode: 'nested' } },
  { value: 'contents6', label: 'display: contents mit sechs Karten', patch: { mode: 'contents', count: 6 } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'subgrid', ...BASE };

const TITLES = [
  'Subgrid',
  'Ein längerer Titel, der über mehrere Zeilen umbricht',
  'Mittlerer Titel hier',
  'Kurz',
  'Noch ein Titel mit etwas mehr Text',
  'Sechs',
];
const TEXTS = [
  'Kurzer Text.',
  'Zwei Sätze Text. Nicht mehr.',
  'Hier steht deutlich mehr Text, damit diese Karte höher wird als ihre Nachbarn.',
  'Etwas Text in mittlerer Länge.',
  'Text.',
  'Ein Absatz mit ein paar Wörtern mehr als nötig.',
];
const NAME_LIST = ['title', 'text', 'action', 'extra'];
const KID_LABEL = ['Titel', 'Text', 'Button-Zeile'];

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const px = (n: number) => `${fmt(n)}px`;

// Nur zur Darstellung: Farben und Schrift. Die Farben der Kinder zeigen, wie weit sie gestreckt werden.
const VISUAL_CSS = `.card{background:#fff8fb;border-color:#b9a5c4;border-radius:8px}
.card h3{background:#dcecff;font-size:17px;line-height:1.25}
.card .text{background:#fff3d6;font-size:14px;line-height:1.45}
.card .act{background:#d7f5e3}
.card button{font:inherit;font-size:14px;padding:4px 10px}`;

/* ---------- CSS bauen ---------- */

function effGap(s: State) {
  return s.gap === 'inherit' ? PARENT_GAP : parseFloat(s.gap);
}
function namesActive(s: State) {
  return s.names !== 'none' && (s.mode === 'subgrid' || s.mode === 'nested');
}
function cardRows(s: State) {
  return Math.ceil(s.count / Number(s.cols));
}

function buildCss(s: State) {
  const S = s.span;
  const names = namesActive(s);
  const R = cardRows(s);
  const list: string[] = ['  display: grid;'];
  if (s.mode === 'contents') {
    list.push('  grid-auto-flow: column;', '  grid-auto-columns: minmax(0, 1fr);', `  grid-template-rows: repeat(${S}, auto);`);
  } else {
    list.push(`  grid-template-columns: repeat(${s.cols}, minmax(0, 1fr));`);
    if (names && s.names === 'inherit') {
      const pattern = NAME_LIST.slice(0, S)
        .map((n) => `[${n}] auto`)
        .join(' ');
      list.push(`  grid-template-rows: repeat(${R}, ${pattern});`);
    }
  }
  list.push(`  gap: ${PARENT_GAP}px;`);

  const card: string[] = [];
  const extra: string[] = [];
  if (s.mode === 'subgrid') {
    card.push('  display: grid;', `  grid-row: span ${S};`);
    card.push(names && s.names === 'own' ? '  grid-template-rows: subgrid [title] [text] [action] [end];' : '  grid-template-rows: subgrid;');
    if (s.gap !== 'inherit') card.push(`  row-gap: ${s.gap};`);
  } else if (s.mode === 'nested') {
    card.push('  display: grid;');
    card.push(names && s.names === 'own' ? '  grid-template-rows: [title] auto [text] 1fr [action] auto [end];' : '  grid-template-rows: auto 1fr auto;');
    card.push(`  row-gap: ${effGap(s)}px;${s.gap === 'inherit' ? ' /* wie die Liste */' : ''}`);
  } else if (s.mode === 'flex') {
    card.push('  display: flex;', '  flex-direction: column;', `  row-gap: ${effGap(s)}px;${s.gap === 'inherit' ? ' /* wie die Liste */' : ''}`);
    extra.push('.card .act {\n  margin-top: auto;\n}');
  } else {
    card.push('  display: contents;');
  }
  card.push(`  padding: ${s.pad}px;`, `  border: ${BORDER}px solid;`);
  if (names) {
    extra.push('.card h3    { grid-row: title; }\n.card .text { grid-row: text; }\n.card .act  { grid-row: action; }');
  }
  return `.list {\n${list.join('\n')}\n}\n.card {\n${card.join('\n')}\n}\n.card > * {\n  margin: 0;\n}${extra.length ? `\n${extra.join('\n')}` : ''}`;
}

function texts(s: State, k: number) {
  if (s.content === 'same') return { title: 'Titel der Karte', text: 'Gleich langer Text in jeder Karte.' };
  return { title: TITLES[k % TITLES.length], text: TEXTS[k % TEXTS.length] };
}

function buildHtml(s: State, shown: boolean) {
  const cards = Array.from({ length: s.count }, (_, k) => {
    const t = texts(s, k);
    return shown
      ? `  <article class="card">\n    <h3>${t.title}</h3>\n    <p class="text">${t.text}</p>\n    <div class="act"><button type="button">Mehr lesen</button></div>\n  </article>`
      : `<article class="card"><h3>${t.title}</h3><p class="text">${t.text}</p><div class="act"><button type="button">Mehr lesen</button></div></article>`;
  });
  return shown ? `<div class="list">\n${cards.join('\n')}\n</div>` : `<div class="list">${cards.join('')}</div>`;
}

/* ---------- Messung ---------- */

interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}
interface CardM {
  box: Box;
  kids: Box[];
  /** Höhe aus dem Inhalt bei der gemessenen Breite (unsichtbare Kopie) */
  nat: number[];
  btnTop: number;
  btnBottom: number;
  edgeTop: number;
  edgeBottom: number;
  display: string;
  rowsRaw: string;
  rowGap: string;
}
interface Measured {
  css: string;
  count: number;
  listRows: number[];
  listRowsRaw: string;
  listColsCount: number;
  cards: CardM[];
  supports: boolean;
}

/** Spurgrößen aus dem aufgelösten Wert von grid-template-rows, ohne Liniennamen */
function parseTracks(raw: string) {
  return raw
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => /px$/.test(t))
    .map(parseFloat);
}

/* ---------- Vorhersage ---------- */

type Expect = { kind: 'num'; v: number } | { kind: 'off' } | { kind: 'unknown' } | { kind: 'nobox' };

interface TrackPred {
  size: number | null;
  /** Bedarf jeder Karte für diese Spur (null: Karte liegt nicht in dieser Spur) */
  needs: { card: number; v: number; parts: string }[];
}

interface Prediction {
  /** vorhergesagte lokale Zeile je Karte und Kind (null: nicht vorhergesagt) */
  rows: (number[] | null)[];
  overlap: boolean | null;
  trackCount: number;
  tracks: TrackPred[];
  groups: number[][];
  edges: Expect[];
  gapExpected: number | null;
}

function predict(s: State, m: Measured): Prediction {
  const S = s.span;
  const n = s.count;
  const cols = Number(s.cols);
  const R = cardRows(s);
  const half = (effGap(s) - PARENT_GAP) / 2;
  const inheritNested = s.mode === 'nested' && s.names === 'inherit';

  // Lokale Zeile je Kind
  const rows: (number[] | null)[] = Array.from({ length: n }, (_, k) => {
    if (s.mode === 'subgrid') return [0, 1, 2].map((i) => Math.min(i, S - 1));
    // Name ohne passende Linie: alle impliziten Linien gelten als so benannt. Explizit sind Linien 1–4, also Linie 5.
    if (s.mode === 'nested') return inheritNested ? [4, 4, 4] : [0, 1, 2];
    if (s.mode === 'contents') return [0, 1, 2].map((i) => (k * 3 + i) % S);
    return null;
  });
  // Bei geerbten Namen ohne Subgrid ist nur die Zeile fest. Die Spalte sucht das Auto-Placement: nebeneinander, keine Überlappung.
  const overlap = s.mode === 'subgrid' ? S < 3 : false;

  // Gruppen: Karten, die nebeneinander in einer Reihe stehen
  const groups: number[][] = [];
  if (s.mode === 'contents') groups.push(Array.from({ length: n }, (_, k) => k));
  else for (let g = 0; g < R; g++) groups.push(Array.from({ length: n }, (_, k) => k).filter((k) => Math.floor(k / cols) === g));

  // Spuren der Liste
  let trackCount: number;
  const tracks: TrackPred[] = [];
  if (s.mode === 'subgrid') {
    trackCount = R * S;
    for (let t = 0; t < trackCount; t++) tracks.push({ size: null, needs: [] });
    m.cards.forEach((c, k) => {
      const g = Math.floor(k / cols);
      c.nat.forEach((h, i) => {
        const r = Math.min(i, S - 1);
        const top = r === 0 ? c.edgeTop : half;
        const bottom = r === S - 1 ? c.edgeBottom : half;
        const v = h + top + bottom;
        const parts = `${KID_LABEL[i]} ${fmt(h)}${r === 0 ? ` + Kante oben ${fmt(c.edgeTop)}` : half ? ` ${half > 0 ? '+' : '−'} ${fmt(Math.abs(half))}` : ''}${
          r === S - 1 ? ` + Kante unten ${fmt(c.edgeBottom)}` : half ? ` ${half > 0 ? '+' : '−'} ${fmt(Math.abs(half))}` : ''
        }`;
        const tr = tracks[g * S + r];
        const prev = tr.needs.find((x) => x.card === k);
        if (!prev || v > prev.v) {
          if (prev) tr.needs.splice(tr.needs.indexOf(prev), 1);
          tr.needs.push({ card: k, v, parts });
        }
      });
    });
    tracks.forEach((tr, t) => {
      const r = t % S;
      if (S > 3 && r === S - 1) {
        // Leere Spur an der Kante: Laut Spezifikation rechnet der Browser Platzhalter-Items mit.
        // Erwartung (eigene Annahme, in Chromium bestätigt): so hoch wie Padding und Rahmen unten, auch bei eigenem Gap.
        const edge = Math.max(...m.cards.filter((_, k) => Math.floor(k / cols) === Math.floor(t / S)).map((c) => c.edgeBottom));
        tr.size = edge;
      } else tr.size = tr.needs.length ? Math.max(0, ...tr.needs.map((x) => x.v)) : 0;
    });
  } else if (s.mode === 'contents') {
    trackCount = S;
    for (let t = 0; t < S; t++) tracks.push({ size: 0, needs: [] });
    m.cards.forEach((c, k) =>
      c.nat.forEach((h, i) => {
        const r = (k * 3 + i) % S;
        tracks[r].needs.push({ card: k, v: h, parts: `${KID_LABEL[i]} ${fmt(h)}, ohne Padding und Rahmen` });
      }),
    );
    tracks.forEach((tr) => (tr.size = Math.max(0, ...tr.needs.map((x) => x.v))));
  } else if (inheritNested) {
    trackCount = R * S;
    for (let t = 0; t < trackCount; t++) tracks.push({ size: null, needs: [] });
  } else {
    trackCount = R;
    for (let t = 0; t < R; t++) tracks.push({ size: 0, needs: [] });
    m.cards.forEach((c, k) => {
      const g = Math.floor(k / cols);
      const v = c.edgeTop + c.edgeBottom + c.nat[0] + c.nat[1] + c.nat[2] + 2 * effGap(s);
      tracks[g].needs.push({
        card: k,
        v,
        parts: `ganze Karte: ${c.nat.map(fmt).join(' + ')} + 2 × gap ${fmt(effGap(s))} + Kanten ${fmt(c.edgeTop + c.edgeBottom)}`,
      });
    });
    tracks.forEach((tr) => (tr.size = Math.max(0, ...tr.needs.map((x) => x.v))));
  }

  // Erwartete Abweichung je Kante über die Karten einer Reihe
  const edges: Expect[] = [0, 1, 2, 3].map((e) => {
    if (s.mode === 'subgrid') return { kind: 'num', v: 0 };
    if (s.mode === 'contents') {
      if (e === 3) return { kind: 'nobox' };
      const i = e === 2 ? 2 : e;
      const same = groups.every((gr) => new Set(gr.map((k) => rows[k]![i])).size <= 1);
      return same ? { kind: 'num', v: 0 } : { kind: 'off' };
    }
    if (inheritNested) return e === 3 ? { kind: 'num', v: 0 } : { kind: 'unknown' };
    if (e === 1) {
      let d = 0;
      for (const gr of groups) {
        if (gr.length < 2) continue;
        const hs = gr.map((k) => m.cards[k].nat[0]);
        d = Math.max(d, Math.max(...hs) - Math.min(...hs));
      }
      return { kind: 'num', v: d };
    }
    return { kind: 'num', v: 0 };
  });

  const gapExpected = s.mode === 'contents' ? null : s.mode === 'subgrid' && S < 2 ? null : inheritNested ? null : effGap(s);
  return { rows, overlap, trackCount, tracks, groups, edges, gapExpected };
}

/* ---------- Auswertung der Messung ---------- */

const EDGE_LABEL = ['Titel oben', 'Text oben', 'Button oben', 'Karte unten'];

function edgeValue(c: CardM, e: number) {
  if (e === 0) return c.kids[0].top;
  if (e === 1) return c.kids[1].top;
  if (e === 2) return c.btnTop;
  return c.box.bottom;
}

function measuredDelta(m: Measured, groups: number[][], e: number) {
  let d = 0;
  for (const gr of groups) {
    if (gr.length < 2) continue;
    const v = gr.map((k) => edgeValue(m.cards[k], e));
    d = Math.max(d, Math.max(...v) - Math.min(...v));
  }
  return d;
}

function measuredOverlap(c: CardM) {
  const k = c.kids;
  const pairs: [number, number][] = [];
  for (let a = 0; a < k.length; a++)
    for (let b = a + 1; b < k.length; b++) {
      const v = Math.min(k[a].bottom, k[b].bottom) - Math.max(k[a].top, k[b].top);
      const h = Math.min(k[a].right, k[b].right) - Math.max(k[a].left, k[b].left);
      if (v > 1 && h > 1) pairs.push([a, b]);
    }
  return pairs;
}

/** In welcher lokalen Zeile liegt ein Kind? Aus den gemessenen Spuren der Karte bzw. der Liste. */
function measuredRow(m: Measured, s: State, k: number, i: number): number | null {
  const c = m.cards[k];
  if (s.mode === 'flex') return null;
  if (s.mode === 'nested') {
    const tr = parseTracks(c.rowsRaw);
    let pos = c.box.top + c.edgeTop;
    const mid = (c.kids[i].top + c.kids[i].bottom) / 2;
    for (let r = 0; r < tr.length; r++) {
      if (mid <= pos + tr[r] + 0.5) return r;
      pos += tr[r] + effGap(s);
    }
    return tr.length - 1;
  }
  // subgrid und contents: Spuren der Liste
  const tr = m.listRows;
  const mid = (c.kids[i].top + c.kids[i].bottom) / 2;
  let pos = 0;
  let r = 0;
  for (; r < tr.length; r++) {
    if (mid <= pos + tr[r] + PARENT_GAP / 2) break;
    pos += tr[r] + PARENT_GAP;
  }
  if (s.mode === 'contents') return Math.min(r, tr.length - 1);
  const g = Math.floor(k / Number(s.cols));
  return r - g * s.span;
}

/* ---------- Komponente ---------- */

/** Playground: Kanten-Messer für Subgrid */
export default function SubgridPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };

  const css = buildCss(s);
  const fullCss = `${css}\n${VISUAL_CSS}`;
  const html = buildHtml(s, false);

  const onRender = useCallback((doc: Document) => {
    const list = doc.querySelector<HTMLElement>('.list');
    const win = doc.defaultView;
    const style = doc.getElementById('pg-css');
    if (!list || !win || !style) return;
    const lr = list.getBoundingClientRect();
    const rel = (r: DOMRect): Box => ({
      top: r.top - lr.top,
      bottom: r.bottom - lr.top,
      left: r.left - lr.left,
      right: r.right - lr.left,
      width: r.width,
      height: r.height,
    });
    const cards = Array.from(list.children).filter((e): e is HTMLElement => e.nodeType === 1 && e.localName === 'article');
    const out: CardM[] = cards.map((card) => {
      const kids = Array.from(card.children).filter((e): e is HTMLElement => e.nodeType === 1);
      const kidBoxes = kids.map((e) => rel(e.getBoundingClientRect()));
      // Höhe aus dem Inhalt: unsichtbare, absolut positionierte Kopie mit derselben Breite.
      // Sie nimmt nicht am Grid-Layout teil.
      const nat = kids.map((e, i) => {
        const c = e.cloneNode(true) as HTMLElement;
        c.setAttribute('aria-hidden', 'true');
        c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;width:${kidBoxes[i].width}px;height:auto;margin:0;box-sizing:border-box`;
        card.appendChild(c);
        const h = c.getBoundingClientRect().height;
        c.remove();
        return h;
      });
      const btn = card.querySelector('button');
      const b = btn ? rel(btn.getBoundingClientRect()) : kidBoxes[2];
      const cs = win.getComputedStyle(card);
      const isContents = cs.display === 'contents';
      return {
        box: rel(card.getBoundingClientRect()),
        kids: kidBoxes,
        nat,
        btnTop: b.top,
        btnBottom: b.bottom,
        edgeTop: isContents ? 0 : parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth),
        edgeBottom: isContents ? 0 : parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth),
        display: cs.display,
        rowsRaw: cs.gridTemplateRows,
        rowGap: cs.rowGap,
      };
    });
    const lcs = win.getComputedStyle(list);
    setM({
      css: style.textContent ?? '',
      count: cards.length,
      listRows: parseTracks(lcs.gridTemplateRows),
      listRowsRaw: lcs.gridTemplateRows,
      listColsCount: parseTracks(lcs.gridTemplateColumns).length,
      cards: out,
      supports: !!win.CSS?.supports?.('grid-template-rows', 'subgrid'),
    });
  }, []);

  const fresh = m && m.css === fullCss && m.count === s.count && m.cards.every((c) => c.kids.length === 3) ? m : null;
  const pred = fresh ? predict(s, fresh) : null;

  const c0 = fresh?.cards[0];
  const titleTextGap = fresh && c0 ? c0.kids[1].top - c0.kids[0].bottom : null;
  const computed: ComputedValue[] =
    fresh && c0
      ? [
          { label: 'grid-template-rows der Liste', value: fresh.listRowsRaw, hint: 'getComputedStyle: aufgelöste Spurgrößen, auch implizite' },
          { label: 'grid-template-rows von Karte 1', value: c0.rowsRaw, hint: `getComputedStyle, display: ${c0.display}` },
          { label: 'row-gap von Karte 1', value: c0.rowGap, hint: 'getComputedStyle: normal heißt im Subgrid „wie die Liste“' },
          {
            label: 'Abstand Titel → Text in Karte 1',
            value: titleTextGap !== null ? px(titleTextGap) : '–',
            hint:
              pred?.gapExpected !== null && pred?.gapExpected !== undefined
                ? `erwartet ${px(pred.gapExpected)}${Math.abs((titleTextGap ?? 0) - pred.gapExpected) > TOL ? ' (weicht ab)' : ''}`
                : 'Unterkante Titel bis Oberkante Text',
          },
          { label: 'Spalten der Liste', value: String(fresh.listColsCount), hint: 'Anzahl Spuren in grid-template-columns' },
          { label: 'CSS.supports subgrid', value: fresh.supports ? 'ja' : 'nein', hint: 'im Fenster der Vorschau gefragt' },
        ]
      : [];

  const showSpan = s.mode === 'subgrid' || s.mode === 'contents';
  const showGap = s.mode !== 'contents';
  const showNames = s.mode === 'subgrid' || s.mode === 'nested';

  return (
    <Playground
      title="Kanten-Messer"
      task={
        <p>
          Wähle ein Szenario oder stell selbst ein. Die Seite sagt vorher, in welcher Spur jedes Kind landet, wie hoch die Spuren der Liste
          werden und welche Kanten über die Karten hinweg bündig liegen. Dann misst sie die Vorschau. Achte auf die Spalte „Abweichung“ und
          darauf, welche Karte eine Spur bestimmt.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Szenario" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Segmented
            label="Methode"
            value={s.mode}
            options={[
              { value: 'subgrid', label: 'Subgrid' },
              { value: 'nested', label: 'Grid' },
              { value: 'flex', label: 'Flex' },
              { value: 'contents', label: 'contents' },
            ]}
            onChange={(v) => set({ mode: v })}
          />
          <Slider label="Anzahl Karten" value={s.count} min={2} max={6} onChange={(v) => set({ count: v })} />
          {s.mode !== 'contents' && (
            <Segmented
              label="Spalten der Liste"
              value={s.cols}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
              ]}
              onChange={(v) => set({ cols: v })}
            />
          )}
          {showSpan && (
            <Slider
              label={s.mode === 'subgrid' ? 'grid-row: span' : 'Zeilen der Liste'}
              value={s.span}
              min={2}
              max={4}
              onChange={(v) => set({ span: v })}
            />
          )}
          {showGap && (
            <Select
              label={s.mode === 'subgrid' ? 'row-gap im Subgrid' : 'row-gap in der Karte'}
              value={s.gap}
              options={[
                { value: 'inherit', label: s.mode === 'subgrid' ? 'nicht gesetzt (erbt 16px)' : '16px (wie die Liste)' },
                { value: '0', label: '0' },
                { value: '8px', label: '8px' },
                { value: '24px', label: '24px' },
              ]}
              onChange={(v) => set({ gap: v })}
            />
          )}
          {s.mode !== 'contents' && <Slider label="Padding der Karte" value={s.pad} min={0} max={24} step={4} unit="px" onChange={(v) => set({ pad: v })} />}
          {showNames && (
            <Select
              label="Liniennamen"
              value={s.names}
              options={[
                { value: 'none', label: 'keine (Auto-Placement)' },
                { value: 'own', label: 'eigene in der Karte' },
                { value: 'inherit', label: 'nur in der Liste (geerbt)' },
              ]}
              onChange={(v) => set({ names: v })}
            />
          )}
          <Segmented
            label="Inhalt"
            value={s.content}
            options={[
              { value: 'mixed', label: 'unterschiedlich lang' },
              { value: 'same', label: 'gleich lang' },
            ]}
            onChange={(v) => set({ content: v })}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Kartenliste" html={html} css={fullCss} minHeight={220} onRender={onRender} />}
      aside={fresh && pred ? <Tables s={s} m={fresh} p={pred} /> : null}
      computed={computed}
      result={fresh && pred ? <Explain s={s} m={fresh} p={pred} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: buildHtml(s, true) },
      ]}
      note={
        <>
          Gemessen mit <code>getBoundingClientRect</code> und <code>getComputedStyle</code> im Fenster der Vorschau. Die Höhe aus dem Inhalt
          misst die Seite an unsichtbaren Kopien der Kinder mit gleicher Breite. Die Vorhersage folgt CSS Grid Level 2, Abschnitt 9:
          Padding und Rahmen der Karte zählen als zusätzlicher Margin der Kinder an der Kante, die halbe Differenz der Gaps als Margin
          innen. Vereinfacht: Bei <code>span 4</code> nimmt sie für die leere Spur an der Kante einfach Padding und Rahmen unten an, statt die
          Platzhalter-Items der Spezifikation nachzurechnen. Bei geerbten Namen ohne Subgrid sagt sie nur die Zeile der Kinder vorher.
        </>
      }
    />
  );
}

/* ---------- Tabellen ---------- */

function expectText(x: Expect) {
  if (x.kind === 'num') return x.v < 0.05 ? 'bündig' : `versetzt um ${px(x.v)}`;
  if (x.kind === 'off') return 'versetzt';
  if (x.kind === 'nobox') return 'keine Box';
  return 'nicht vorhergesagt';
}

function mismatch(x: Expect, measured: number) {
  if (x.kind === 'num') return Math.abs(measured - x.v) > TOL;
  if (x.kind === 'off') return measured <= TOL;
  return false;
}

function Tables({ s, m, p }: { s: State; m: Measured; p: Prediction }) {
  const multi = p.groups.some((g) => g.length > 1);
  const edgeRows = [0, 1, 2, 3].map((e) => {
    const nobox = s.mode === 'contents' && e === 3;
    const d = nobox ? null : measuredDelta(m, p.groups, e);
    return { e, d, bad: d !== null && multi && mismatch(p.edges[e], d) };
  });
  const trackRows = Array.from({ length: Math.max(m.listRows.length, p.trackCount) }, (_, t) => {
    const meas = m.listRows[t];
    const tr = p.tracks[t];
    const bad = tr && tr.size !== null && meas !== undefined && Math.abs(meas - tr.size) > TOL;
    return { t, meas, tr, bad };
  });
  const countBad = m.listRows.length !== p.trackCount;
  const anyEdgeBad = edgeRows.some((r) => r.bad);
  const anyTrackBad = trackRows.some((r) => r.bad) || countBad;

  const rowBad = m.cards.map((_, k) =>
    [0, 1, 2].map((i) => {
      const pr = p.rows[k]?.[i];
      const me = measuredRow(m, s, k, i);
      return pr !== undefined && me !== null && pr !== me;
    }),
  );
  const anyRowBad = rowBad.some((r) => r.some(Boolean));
  const overlaps = m.cards.map(measuredOverlap);
  const measOverlap = overlaps.some((o) => o.length > 0);
  const overlapBad = p.overlap !== null && p.overlap !== measOverlap;

  return (
    <div className="pg-diagram sgrid-tables">
      <div className="sgrid-table-wrap" tabIndex={0} role="region" aria-label="Kanten über die Karten hinweg, Tabelle, waagerecht scrollbar">
        <table className="sgrid-table">
          <caption>Kanten über die Karten einer Reihe hinweg (gemessen, in px relativ zur Liste)</caption>
          <thead>
            <tr>
              <th scope="col">Kante</th>
              {m.cards.map((_, k) => (
                <th scope="col" key={k}>
                  Karte {k + 1}
                </th>
              ))}
              <th scope="col">Abweichung gemessen</th>
              <th scope="col">erwartet</th>
            </tr>
          </thead>
          <tbody>
            {edgeRows.map(({ e, d, bad }) => (
              <tr key={e}>
                <th scope="row">{EDGE_LABEL[e]}</th>
                {m.cards.map((c, k) => (
                  <td key={k}>{s.mode === 'contents' && e === 3 ? '–' : fmt(edgeValue(c, e))}</td>
                ))}
                <td className={bad ? 'sgrid-bad' : d !== null && d > TOL ? 'sgrid-off' : undefined}>{d === null ? 'keine Box' : !multi ? '–' : px(d)}</td>
                <td className={bad ? 'sgrid-bad' : undefined}>{expectText(p.edges[e])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sgrid-legend">
        „Abweichung“ ist der Abstand zwischen der höchsten und der tiefsten Kante innerhalb einer Reihe von Karten
        {p.groups.length > 1 ? ` (größter Wert über ${p.groups.length} Reihen)` : ''}. Werte bis {TOL}px gelten als bündig.
      </p>

      <div className="sgrid-table-wrap" tabIndex={0} role="region" aria-label="Spuren der Liste, Tabelle, waagerecht scrollbar">
        <table className="sgrid-table">
          <caption>Zeilen-Spuren der Liste: gemessen, erwartet und wer sie bestimmt</caption>
          <thead>
            <tr>
              <th scope="col">Spur</th>
              <th scope="col">gemessen</th>
              <th scope="col">erwartet</th>
              <th scope="col">Bedarf je Karte (größter gewinnt)</th>
            </tr>
          </thead>
          <tbody>
            {trackRows.map(({ t, meas, tr, bad }) => {
              const max = tr && tr.needs.length ? Math.max(...tr.needs.map((x) => x.v)) : null;
              return (
                <tr key={t}>
                  <th scope="row">{t + 1}</th>
                  <td>{meas === undefined ? 'fehlt' : fmt(meas)}</td>
                  <td className={bad ? 'sgrid-bad' : undefined}>{!tr ? 'keine Spur' : tr.size === null ? 'nicht vorhergesagt' : fmt(tr.size)}</td>
                  <td className="sgrid-needs">
                    {tr && tr.needs.length
                      ? tr.needs.map((x, j) => (
                          <span key={j} className={max !== null && Math.abs(x.v - max) < 0.05 && tr.needs.length > 1 ? 'sgrid-win' : undefined}>
                            {j > 0 ? ' · ' : ''}K{x.card + 1}: {fmt(x.v)}
                            <span className="sgrid-parts"> ({x.parts})</span>
                          </span>
                        ))
                      : s.mode === 'subgrid' && s.span > 3 && t % s.span >= 2
                        ? 'Platzhalter für die Kante (Abschnitt 9)'
                        : '–'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="sgrid-legend">
        Fett: die Karte, deren Kind die Spur bestimmt. Alle anderen Kinder in dieser Spur werden auf ihre Höhe gestreckt.
      </p>

      {(anyEdgeBad || anyTrackBad || anyRowBad || overlapBad) && (
        <div className="sgrid-warn" role="status">
          <p>
            <strong>Messung und Erwartung weichen ab.</strong>
          </p>
          <ul>
            {anyEdgeBad && <li>Kanten: {edgeRows.filter((r) => r.bad).map((r) => EDGE_LABEL[r.e]).join(', ')}.</li>}
            {countBad && (
              <li>
                Anzahl Spuren: gemessen {m.listRows.length}, erwartet {p.trackCount}.
              </li>
            )}
            {trackRows.some((r) => r.bad) && (
              <li>
                Spurgröße bei Spur{' '}
                {trackRows
                  .filter((r) => r.bad)
                  .map((r) => r.t + 1)
                  .join(', ')}
                .
              </li>
            )}
            {anyRowBad && (
              <li>
                Zeile der Kinder in Karte{' '}
                {rowBad
                  .map((r, k) => (r.some(Boolean) ? k + 1 : 0))
                  .filter(Boolean)
                  .join(', ')}
                .
              </li>
            )}
            {overlapBad && <li>Überlappung: erwartet {p.overlap ? 'ja' : 'nein'}, gemessen {measOverlap ? 'ja' : 'nein'}.</li>}
          </ul>
          <p>Die Vorhersage ist vereinfacht (siehe Hinweis unten). Dein Browser hat recht, die Rechnung nicht.</p>
        </div>
      )}
      {!(anyEdgeBad || anyTrackBad || anyRowBad || overlapBad) && (
        <p className="sgrid-ok">
          Kanten, Spuren{p.rows.some(Boolean) ? ', Zeilen der Kinder' : ''} und Überlappung stimmen mit der Erwartung überein (Abweichung höchstens{' '}
          {TOL}px).
        </p>
      )}
      {measOverlap && (
        <p className="sgrid-warn" role="status">
          Gemessen: Kinder überlappen sich in Karte{' '}
          {overlaps
            .map((o, k) => (o.length ? k + 1 : 0))
            .filter(Boolean)
            .join(', ')}{' '}
          ({overlaps.find((o) => o.length)!.map(([a, b]) => `${KID_LABEL[a]} und ${KID_LABEL[b]}`).join(', ')}).
        </p>
      )}
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({ s, m, p }: { s: State; m: Measured; p: Prediction }) {
  const parts: ReactNode[] = [];
  const S = s.span;
  const d = (e: number) => measuredDelta(m, p.groups, e);
  const multi = p.groups.some((g) => g.length > 1);

  if (!m.supports && s.mode === 'subgrid') {
    parts.push(
      <p key="ns">
        Dein Browser kennt <code>subgrid</code> nicht. Laut MDN-Kompatibilitätsdaten können es Chrome und Edge ab 117, Firefox ab 71 und
        Safari ab 16 (geprüft Dezember 2026). Die Karte ist hier ein normales Grid ohne Spuren.
      </p>,
    );
  }

  if (s.mode === 'subgrid') {
    parts.push(
      <p key="m">
        Jede Karte belegt <code>span {S}</code> Zeilen der Liste und übernimmt genau diese {S} Spuren. Die Liste hat dadurch{' '}
        {m.listRows.length} Zeilen-Spuren. Die Kinder aller Karten einer Reihe liegen in denselben Spuren, deshalb sind Titel, Text und
        Button bündig{multi ? ` (gemessene Abweichung höchstens ${px(Math.max(d(0), d(1), d(2)))})` : ''}.
      </p>,
    );
    const t0 = p.tracks[0];
    if (t0 && t0.needs.length > 1 && t0.size !== null) {
      const win = t0.needs.reduce((a, b) => (b.v > a.v ? b : a));
      parts.push(
        <p key="w">
          Spur 1 ist {px(m.listRows[0])} hoch. Sie bestimmt Karte {win.card + 1}: {win.parts}. Padding und Rahmen der Karte zählen laut
          Spezifikation wie ein zusätzlicher Margin des Kindes an der Kante. Die anderen Titel werden auf diese Höhe gestreckt.
        </p>,
      );
    }
    if (S < 3) {
      parts.push(
        <p key="s2">
          Drei Kinder, aber nur {S} Spuren. Ein Subgrid hat in der übernommenen Achse <strong>keine impliziten Spuren</strong>. Das dritte
          Kind landet deshalb in der letzten Spur und überlappt das zweite. Ein normales Grid hätte eine neue Zeile angelegt.
        </p>,
      );
    }
    if (S > 3) {
      parts.push(
        <p key="s4">
          {S} Spuren für drei Kinder: Spur 4 jeder Karte bleibt leer. Gemessen ist sie trotzdem {px(m.listRows[3] ?? 0)} hoch, dazu kommt
          das <code>row-gap</code> davor. Die Spezifikation rechnet für leere Spuren an der Kante Platzhalter-Items mit, damit Padding und
          Rahmen der Karte unten (hier {px(m.cards[0].edgeBottom)}) Platz bekommen. Die Button-Zeile liegt nicht mehr an der Kante und
          bekommt dieses Padding nicht mehr.
        </p>,
      );
    }
    if (s.gap !== 'inherit') {
      const half = (effGap(s) - PARENT_GAP) / 2;
      parts.push(
        <p key="g">
          <code>row-gap: {s.gap}</code> im Subgrid überschreibt das geerbte Gap. Die Spuren der Liste behalten ihre {PARENT_GAP}px Abstand.
          Stattdessen bekommt jedes Kind an inneren Kanten die halbe Differenz als Margin: {half > 0 ? '+' : '−'}
          {px(Math.abs(half))}. So entsteht im Subgrid ein Abstand von {s.gap}. Gemessen zwischen Titel und Text in Karte 1:{' '}
          {px(m.cards[0].kids[1].top - m.cards[0].kids[0].bottom)}.
        </p>,
      );
    }
    if (s.names === 'own') {
      parts.push(
        <p key="n">
          <code>subgrid [title] [text] [action] [end]</code> benennt die Linien 1 bis 4 des Subgrids.{' '}
          {S < 3 ? (
            <>
              Das Subgrid hat aber nur {S + 1} Linien. Überzählige Namen ignoriert der Browser laut Spezifikation. <code>action</code> fehlt,
              und weil es keine impliziten Spuren gibt, landet die Button-Zeile in der letzten Spur.
            </>
          ) : (
            <>
              Die Kinder werden per Name platziert. Das Ergebnis ist gleich wie beim Auto-Placement, aber robust gegen eine andere
              Reihenfolge im HTML.
            </>
          )}
        </p>,
      );
    }
    if (s.names === 'inherit') {
      parts.push(
        <p key="ni">
          Die Namen stehen nur in <code>grid-template-rows</code> der Liste. Das Subgrid erbt sie für die Linien, die es überspannt. Jede
          Karte findet so „ihre“ Linie <code>action</code>, obwohl die Liste {cardRows(s)} Linien mit diesem Namen hat: Gesucht wird nur im
          Subgrid, und Nummern zählen ab dessen erster Linie.
          {S < 3 ? (
            <>
              {' '}
              Bei <code>span {S}</code> fehlt <code>action</code> in der Liste. Die Button-Zeile landet in der letzten Spur.
            </>
          ) : null}
        </p>,
      );
    }
  } else if (s.mode === 'nested') {
    if (s.names === 'inherit') {
      parts.push(
        <p key="ni">
          Falle: Die Namen stehen nur in der Liste, und die Karte ist ein <strong>normales</strong> Grid. Ein normales Grid erbt keine
          Namen. <code>grid-row: title</code>, <code>text</code> und <code>action</code> finden keine Linie. Laut Spezifikation gelten dann
          alle impliziten Linien als so benannt. Explizit sind die Linien 1 bis 4, die erste implizite ist Linie 5: Alle drei Kinder landen
          in Zeile 5, davor entsteht eine leere implizite Zeile 4. Gemessen in Karte 1: Zeile{' '}
          {[0, 1, 2].map((i) => (measuredRow(m, s, 0, i) ?? 0) + 1).join(', ')}. Weil nur die Zeile fest ist, sucht das Auto-Placement die
          Spalte und legt implizite Spalten an: Die Kinder stehen nebeneinander. Die Karte hat jetzt {parseTracks(m.cards[0].rowsRaw).length}{' '}
          Zeilen.
        </p>,
      );
    } else {
      parts.push(
        <p key="m">
          Jede Karte ist ein eigenes Grid mit <code>auto 1fr auto</code>. Ihre Spuren kennen die Nachbarkarten nicht. Die Karten sind
          gleich hoch, weil die Liste sie auf die Höhe der Reihe streckt. Der Button sitzt unten, weil <code>1fr</code> den Rest nimmt.
          Aber der Text beginnt erst unter dem eigenen Titel: gemessen {multi ? `bis zu ${px(d(1))}` : '–'} versetzt. Genau das
          ist der Höhenunterschied der Titel.
        </p>,
      );
    }
  } else if (s.mode === 'flex') {
    parts.push(
      <p key="m">
        Flex in Spaltenrichtung mit <code>margin-top: auto</code> auf der Button-Zeile: Der Auto-Margin nimmt den freien Platz, der Button
        sitzt unten und ist bündig ({multi ? `Abweichung ${px(d(2))}` : '–'}). Titel und Text haben aber keine gemeinsamen Spuren: Der
        Text ist {multi ? `bis zu ${px(d(1))}` : '–'} versetzt. Für ein einzelnes bündiges Element reicht das oft.
      </p>,
    );
  } else {
    parts.push(
      <p key="m">
        <code>display: contents</code> entfernt die Box der Karte. Ihre Kinder werden direkt Grid-Items der Liste. Gemessen hat die Karte
        eine Box von {px(m.cards[0].box.width)} × {px(m.cards[0].box.height)}: Hintergrund, Rahmen und Padding der Karte sind weg.
        {S === 3 ? (
          <> Die Kinder liegen in gemeinsamen Spuren und sind bündig.</>
        ) : (
          <>
            {' '}
            Mit {S} Zeilen statt 3 verrutschen die Kinder: Die Liste füllt Spalte für Spalte, ohne zu wissen, wo eine Karte endet.
          </>
        )}{' '}
        {s.count > 3 ? (
          <>Alle {s.count} Karten stehen in einer langen Reihe ({m.listColsCount} Spalten): Ohne die Karte als Box gibt es nichts, das eine neue Reihe beginnt.</>
        ) : null}{' '}
        Dazu kommt die Warnung von MDN zur Barrierefreiheit, siehe <Link href="/css/display/">display</Link>.
      </p>,
    );
  }
  return <>{parts}</>;
}
