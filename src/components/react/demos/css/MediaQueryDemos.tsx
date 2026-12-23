'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { ViewportPreview } from './ViewportPreview';
import '../../../../styles/demos/media-query.css';

// Drei kleine Demos zur Lektion „Media Queries“. Das iframe ist der Viewport für das CSS darin.
// Welche Regel greift, fragt die Demo dort mit matchMedia ab.

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false });
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

/** Nur neu rendern, wenn sich ein Messwert geändert hat */
function useMeasured<T>(read: (doc: Document, win: Window) => T | null) {
  const [m, setM] = useState<T | null>(null);
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const next = win && read(doc, win);
      if (next) setM((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
    },
    [read],
  );
  return [m, onRender] as const;
}

/** Media Queries aus dem Stylesheet der Vorschau, im iframe ausgewertet */
function readRules(doc: Document, win: Window) {
  const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
  return [...(sheet?.cssRules ?? [])].filter((r): r is CSSMediaRule => 'media' in r && 'cssRules' in r).map((r) => win.matchMedia(r.media.mediaText).matches);
}

const visible = (win: Window, el: Element | null) => !!el && win.getComputedStyle(el).display !== 'none';

// Nur zur Darstellung, steht nicht im gezeigten Code. Große Schrift, weil das Fenster verkleinert erscheint.
const VISUAL_CSS = `:root{overflow:hidden}
body{padding:20px}
.top{display:flex;align-items:center;gap:28px;margin-bottom:16px;padding:10px 20px;border-radius:14px;background:#efe6f4;font-size:38px;line-height:1.3}
.logo{margin-right:auto}
.burger{display:inline-block;padding:0 14px;border:4px solid #1e1226;border-radius:10px}
.nav-links{display:flex;gap:28px;margin:0;padding:0;list-style:none}
.card,.side{display:grid;place-items:center;height:66px;border-radius:14px;background:#bfe0ff;font-size:38px;font-weight:700}
.side{background:#cdebd0;font-size:34px}`;

const TOP = `<header class="top">
  <strong class="logo">Shop</strong>
  <ul class="nav-links"><li>Start</li><li>Kurse</li><li>Kontakt</li></ul>
  <span class="burger">☰</span>
</header>`;

/* ---------- 1. Regeln stapeln sich ---------- */

type Strategy = 'mobile' | 'desktop' | 'wrong';
const STRATEGIES = [
  { value: 'mobile' as const, label: 'Mobile First' },
  { value: 'desktop' as const, label: 'Desktop First' },
  { value: 'wrong' as const, label: 'Mobile First, verkehrt sortiert' },
];
const MIN = 320;
const MAX = 1100;

const PAGE_HTML = `${TOP}
<div class="page">
  <main class="cards">
    <div class="card">1</div>
    <div class="card">2</div>
    <div class="card">3</div>
  </main>
  <aside class="side">Sidebar</aside>
</div>`;

interface Rule {
  text: string;
  /** Bereich, in dem die Regel greift */
  from: number;
  to: number;
  css: string;
}

const up = (px: number, body: string): Rule => ({
  text: `min-width: ${px}px`,
  from: px,
  to: MAX,
  css: `@media (min-width: ${px}px) {\n${body}\n}`,
});
const down = (px: number, body: string): Rule => ({
  text: `max-width: ${px - 0.02}px`,
  from: MIN,
  to: px,
  css: `@media (max-width: ${px - 0.02}px) {\n${body}\n}`,
});

const UP: Rule[] = [
  up(480, '  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }'),
  up(768, '  .burger {\n    display: none;\n  }\n  .nav-links {\n    display: flex;\n  }'),
  up(1024, '  .page {\n    grid-template-columns: 1fr 12em;\n  }\n  .cards {\n    grid-template-columns: repeat(3, 1fr);\n  }'),
];
const DOWN: Rule[] = [
  down(1024, '  .page {\n    grid-template-columns: 1fr;\n  }\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }'),
  down(768, '  .burger {\n    display: inline-block;\n  }\n  .nav-links {\n    display: none;\n  }'),
  down(480, '  .cards {\n    grid-template-columns: 1fr;\n  }'),
];
const RULES: Record<Strategy, Rule[]> = { mobile: UP, desktop: DOWN, wrong: [...UP].reverse() };

const BASE_UP = `/* Basis: schmal */
.page, .cards {
  display: grid;
  gap: 12px;
}
.nav-links {
  display: none;
}`;
const BASE_DOWN = `/* Basis: breit */
.page, .cards {
  display: grid;
  gap: 12px;
}
.page {
  grid-template-columns: 1fr 12em;
}
.cards {
  grid-template-columns: repeat(3, 1fr);
}
.burger {
  display: none;
}`;

function readPage(doc: Document, win: Window) {
  const cards = doc.querySelector('.cards');
  if (!cards) return null;
  return {
    width: win.innerWidth,
    on: readRules(doc, win),
    cols: win.getComputedStyle(cards).gridTemplateColumns.trim().split(/\s+/).length,
    nav: visible(win, doc.querySelector('.nav-links')),
  };
}

export function MediaQueryStackDemo() {
  const [strategy, setStrategy] = useState<Strategy>('mobile');
  const [width, setWidth] = useState(400);
  const [m, onRender] = useMeasured(readPage);
  const rules = RULES[strategy];
  const css = `${strategy === 'desktop' ? BASE_DOWN : BASE_UP}\n\n${rules.map((r) => r.css).join('\n\n')}`;
  const count = m ? m.on.filter(Boolean).length : 0;
  const pct = (w: number) => ((Math.min(MAX, Math.max(MIN, w)) - MIN) / (MAX - MIN)) * 100;

  let why: ReactNode;
  if (strategy === 'desktop')
    why = count === 0 ? 'Es gilt nur die breite Basis.' : `${count === 1 ? 'Sie' : 'Jede'} nimmt etwas vom breiten Layout zurück.`;
  else if (count === 3)
    why =
      strategy === 'wrong'
        ? 'Zwei setzen die Spalten. Die spätere gewinnt, jetzt also 480px.'
        : 'Zwei setzen die Spalten. Die spätere gewinnt, also 1024px.';
  else why = count === 0 ? 'Es gilt nur die schmale Basis.' : `${count === 1 ? 'Sie' : 'Jede'} ergänzt die Basis.`;

  return (
    <MiniPlayground
      title="Welche Regeln greifen?"
      task="Zieh das Fenster langsam breiter."
      onReset={() => {
        setStrategy('mobile');
        setWidth(400);
      }}
      controls={
        <>
          <Slider label="Breite des Fensters" value={width} min={MIN} max={MAX} step={20} unit="px" onChange={setWidth} />
          <Select label="CSS geschrieben als" value={strategy} options={STRATEGIES} onChange={setStrategy} />
        </>
      }
      result={
        m ? (
          <>
            {count} von 3 Regeln {count === 1 ? 'greift' : 'greifen'}: {m.cols === 1 ? '1 Spalte' : `${m.cols} Spalten`}, {m.nav ? 'Links' : 'Menü-Button'}. {why}
          </>
        ) : (
          WAIT
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <ViewportPreview
        title="Vorschau: Seite mit drei Breakpoints"
        html={PAGE_HTML}
        css={`${VISUAL_CSS}\n${css}`}
        width={width}
        base={MAX}
        minHeight={440}
        label="Verkleinert gezeigt"
        onRender={onRender}
      />
      <ul className="mq-rules">
        {rules.map((r, i) => (
          <li key={r.text} data-on={m?.on[i] ?? false}>
            <span className="mq-rule-label">
              <span aria-hidden="true">{m?.on[i] ? '✓' : '–'}</span> {r.text}
              <span className="sr-only">{m?.on[i] ? ' greift' : ' greift nicht'}</span>
            </span>
            <span className="mq-track" aria-hidden="true">
              <span className="mq-bar" style={{ left: `${pct(r.from)}%`, right: `${100 - pct(r.to)}%` }} />
              <span className="mq-marker" style={{ left: `${pct(width)}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Die Grenze ---------- */

type Edge = 'overlap' | 'gap' | 'range';
const EDGES = [
  { value: 'overlap' as const, label: 'bis 768px und ab 768px' },
  { value: 'gap' as const, label: 'bis 767px und ab 768px' },
  { value: 'range' as const, label: 'unter 768px und ab 768px' },
];
const EDGE_QUERIES: Record<Edge, [string, string]> = {
  overlap: ['(max-width: 768px)', '(min-width: 768px)'],
  gap: ['(max-width: 767px)', '(min-width: 768px)'],
  range: ['(width < 768px)', '(width >= 768px)'],
};
type EdgeWidth = '767' | '767.5' | '768';

function readEdge(doc: Document, win: Window) {
  return {
    on: readRules(doc, win),
    // Bleibt der halbe Pixel erhalten, oder rundet der Browser die Breite des iframes?
    half: win.matchMedia('(width > 767px) and (width < 768px)').matches,
    full: win.matchMedia('(width: 768px)').matches,
  };
}

export function MediaQueryEdgeDemo() {
  const [edge, setEdge] = useState<Edge>('overlap');
  const [width, setWidth] = useState<EdgeWidth>('767');
  const [m, onRender] = useMeasured(readEdge);
  const queries = EDGE_QUERIES[edge];
  const css = `@media ${queries[0]} {
  .nav-links {
    display: none;
  }
}

@media ${queries[1]} {
  .burger {
    display: none;
  }
}`;

  let result: ReactNode = WAIT;
  if (m && m.on.length === 2) {
    const [a, b] = m.on;
    const rounded = width === '767.5' && !m.half;
    if (rounded)
      result = (
        <>
          Dein Browser rundet auf {m.full ? '768' : '767'} px. Bei echten 767,5 px {edge === 'gap' ? 'greift keine Regel' : 'greift nur die erste Regel'}.
        </>
      );
    else if (a && b) result = 'Beide Regeln greifen. Links und Menü-Button sind weg.';
    else if (!a && !b) result = 'Keine Regel greift. Links und Menü-Button stehen beide da.';
    else result = `Genau eine Regel greift. Zu sehen ${a ? 'ist der Menü-Button' : 'sind die Links'}.`;
  }

  return (
    <MiniPlayground
      title="Genau an der Grenze"
      task="Finde die Breite, bei der die Navigation kaputtgeht. Probier alle drei Schreibweisen."
      onReset={() => {
        setEdge('overlap');
        setWidth('767');
      }}
      controls={
        <>
          <Select label="Die zwei Regeln gelten" value={edge} options={EDGES} onChange={setEdge} />
          <Segmented
            label="Breite des Fensters in px"
            value={width}
            options={[
              { value: '767', label: '767' },
              { value: '767.5', label: '767,5' },
              { value: '768', label: '768' },
            ]}
            onChange={setWidth}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <ViewportPreview
        title="Vorschau: Kopfzeile mit Links und Menü-Button"
        html={TOP}
        css={`${VISUAL_CSS}\nbody{padding-bottom:4px}\n${css}`}
        width={Number(width)}
        base={768}
        label="Verkleinert gezeigt"
        onRender={onRender}
      />
      <Facts
        items={queries.map((q, i) => ({
          label: <code>{q}</code>,
          value: m ? (m.on[i] ? 'greift' : 'greift nicht') : '…',
        }))}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. em im Breakpoint ---------- */

type Root = '62.5' | '100' | '125';

function readEm(doc: Document, win: Window) {
  const side = doc.querySelector('.sidebar');
  if (!side) return null;
  // 1em in einer Media Query ist der Startwert von font-size. Gemessen an einem Element mit font-size: initial.
  const probe = doc.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;font-size:initial';
  doc.documentElement.appendChild(probe);
  const em = parseFloat(win.getComputedStyle(probe).fontSize);
  probe.remove();
  return { on: readRules(doc, win)[0] ?? false, em, root: parseFloat(win.getComputedStyle(doc.documentElement).fontSize), side: side.getBoundingClientRect().width };
}

export function MediaQueryEmDemo() {
  const [root, setRoot] = useState<Root>('100');
  const [width, setWidth] = useState(700);
  const [m, onRender] = useMeasured(readEm);
  // In der Vorschau steht html:root statt html, sonst gewinnt der Grundstil von LivePreview (:root)
  const css = `html {
  font-size: ${root}%;
}

@media (min-width: 40em) {
  .layout {
    display: flex;
  }
  .sidebar {
    width: 20rem;
  }
}`;

  return (
    <MiniPlayground
      title="Verschiebt html den Breakpoint?"
      task="Ändere die Schriftgröße. Such danach die Breite, ab der die Sidebar daneben steht."
      onReset={() => {
        setRoot('100');
        setWidth(700);
      }}
      controls={
        <>
          <Segmented
            label="html { font-size }"
            value={root}
            options={[
              { value: '62.5', label: '62.5%' },
              { value: '100', label: '100%' },
              { value: '125', label: '125%' },
            ]}
            onChange={setRoot}
          />
          <Slider label="Breite des Fensters" value={width} min={560} max={800} step={20} unit="px" onChange={setWidth} />
        </>
      }
      result={
        m ? (
          <>
            Der Breakpoint liegt immer bei {fmt(40 * m.em)} px.{' '}
            {m.on ? (
              <>
                Die Sidebar mit <code>20rem</code> ist gerade {fmt(m.side)} px breit.
              </>
            ) : (
              'Das Fenster ist schmaler, die Regel greift nicht.'
            )}
          </>
        ) : (
          WAIT
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <ViewportPreview
        title="Vorschau: Sidebar und Inhalt"
        html={'<div class="layout">\n  <aside class="side sidebar">Sidebar</aside>\n  <main class="card content">Inhalt</main>\n</div>'}
        css={`${VISUAL_CSS}\n.layout{gap:16px}.content{flex:1}.card,.side{height:84px}\n${css.replace('html {', 'html:root {')}`}
        width={width}
        base={800}
        minHeight={208}
        label="Verkleinert gezeigt"
        onRender={onRender}
      />
      <Facts
        items={[
          { label: '1em in der Media Query', value: m ? `${fmt(m.em)} px` : '…' },
          { label: '1rem in einer Eigenschaft', value: m ? `${fmt(m.root)} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
