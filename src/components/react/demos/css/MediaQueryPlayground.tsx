'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/media-query.css';

type Scenario = 'three' | 'overlap' | 'gap';
type Strategy = 'mobile' | 'desktop';
type Syntax = 'minmax' | 'range';
type Unit = 'px' | 'em';
type Root = '100' | '125';

interface State {
  scenario: Scenario;
  /** Breite des iframes in CSS-Pixeln (ganze Zahl) */
  width: number;
  /** +0,5px, um Lücken bei Bruchteil-Breiten zu testen */
  half: boolean;
  strategy: Strategy;
  syntax: Syntax;
  unit: Unit;
  root: Root;
}

const START: State = {
  scenario: 'three',
  width: 375,
  half: false,
  strategy: 'mobile',
  syntax: 'minmax',
  unit: 'px',
  root: '100',
};

const MIN_W = 320;
const MAX_W = 1280;
const BREAKPOINTS = [480, 768, 1024] as const;

type Op = '>=' | '<=' | '<';
interface Query {
  /** So steht die Bedingung im CSS */
  text: string;
  op: Op;
  /** Grenzwert in der Einheit des Codes (px oder em) */
  value: number;
  unit: Unit;
}

const num = (n: number) => String(Math.round(n * 100000) / 100000);
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false });

function query(op: Op, px: number, syntax: Syntax, unit: Unit): Query {
  const value = unit === 'em' ? px / 16 : px;
  const v = `${num(value)}${unit}`;
  const text =
    syntax === 'range'
      ? `(width ${op} ${v})`
      : op === '>='
        ? `(min-width: ${v})`
        : // <= und < werden mit max-width geschrieben
          `(max-width: ${v})`;
  return { text, op, value, unit };
}

/** Erzeugt das gezeigte CSS und die Liste der Media Queries in Code-Reihenfolge */
function build(s: State): { css: string; queries: Query[] } {
  const rootRule = s.root === '125' ? ':root {\n  font-size: 125%; /* das html-Element: 20px statt 16px */\n}\n\n' : '';
  const block = (q: Query, comment: string, body: string) => `@media ${q.text} {${comment ? ` /* ${comment} */` : ''}\n${body}\n}`;

  if (s.scenario !== 'three') {
    const fixed = s.syntax === 'range';
    const maxQ = fixed ? query('<', 768, 'range', 'px') : query('<=', s.scenario === 'overlap' ? 768 : 767, 'minmax', 'px');
    const minQ = fixed ? query('>=', 768, 'range', 'px') : query('>=', 768, 'minmax', 'px');
    const css = `${rootRule}/* Basis */
.nav-links {
  display: flex;
}
.cards {
  display: grid;
  gap: 8px;
}
.status::after {
  content: "Basis";
}

${block(maxQ, 'schmal: Menü-Button statt Links', `  .nav-links {
    display: none;
  }
  .status::after {
    content: "${fixed ? 'unter 768px' : `bis ${maxQ.value}px`}";
  }`)}

${block(minQ, 'breit: Links statt Menü-Button', `  .burger {
    display: none;
  }
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .status::after {
    content: "ab 768px";
  }`)}`;
    return { css, queries: [maxQ, minQ] };
  }

  const [a, b, c] = BREAKPOINTS;
  if (s.strategy === 'mobile') {
    const q = BREAKPOINTS.map((px) => query('>=', px, s.syntax, s.unit));
    const label = (px: number) => (s.unit === 'em' ? `${num(px / 16)}em = ${px}px bei 16px` : '');
    const css = `${rootRule}/* Basis: schmale Viewports, eine Spalte */
.page {
  display: grid;
  gap: 12px;
}
.cards {
  display: grid;
  gap: 8px;
}
.nav-links {
  display: none;
}
.status::after {
  content: "Basis";
}

${block(q[0], label(a), `  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .status::after {
    content: "ab ${a}px";
  }`)}

${block(q[1], label(b), `  .burger {
    display: none;
  }
  .nav-links {
    display: flex;
  }
  .status::after {
    content: "ab ${b}px";
  }`)}

${block(q[2], label(c), `  .page {
    grid-template-columns: 1fr 12em;
  }
  .cards {
    grid-template-columns: repeat(3, 1fr);
  }
  .status::after {
    content: "ab ${c}px";
  }`)}`;
    return { css, queries: q };
  }

  // Desktop First: absteigend, mit max-width knapp unter dem Breakpoint (oder < in der Range-Syntax)
  const below = (px: number) => (s.syntax === 'range' ? query('<', px, 'range', s.unit) : query('<=', px - 0.02, 'minmax', s.unit));
  const q = [c, b, a].map(below);
  const label = (px: number) => (s.unit === 'em' ? `unter ${px}px` : '');
  const css = `${rootRule}/* Basis: breite Viewports */
.page {
  display: grid;
  grid-template-columns: 1fr 12em;
  gap: 12px;
}
.cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.burger {
  display: none;
}
.nav-links {
  display: flex;
}
.status::after {
  content: "Basis";
}

${block(q[0], label(c), `  .page {
    grid-template-columns: 1fr; /* zurück auf eine Spalte */
  }
  .cards {
    grid-template-columns: repeat(2, 1fr);
  }
  .status::after {
    content: "unter ${c}px";
  }`)}

${block(q[1], label(b), `  .burger {
    display: inline-block; /* Wert vor dem Ausblenden kennen */
  }
  .nav-links {
    display: none;
  }
  .status::after {
    content: "unter ${b}px";
  }`)}

${block(q[2], label(a), `  .cards {
    grid-template-columns: 1fr;
  }
  .status::after {
    content: "unter ${a}px";
  }`)}`;
  return { css, queries: q };
}

const HTML = `<header class="top">
  <strong class="logo">Logo</strong>
  <span class="burger">☰ Menü</span>
  <ul class="nav-links"><li>Start</li><li>Kurse</li><li>Kontakt</li></ul>
</header>
<p class="status"></p>
<div class="page">
  <main class="cards">
    <div class="card">Karte 1</div>
    <div class="card">Karte 2</div>
    <div class="card">Karte 3</div>
  </main>
  <aside class="side">Sidebar</aside>
</div>`;

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `.top{display:flex;align-items:center;gap:12px;padding:8px 10px;border-radius:8px;background:#f3eef6}
.logo{margin-right:auto}
.burger{display:inline-block;padding:2px 10px;border:2px solid #1e1226;border-radius:6px;font-size:14px}
.nav-links{display:flex;gap:14px;margin:0;padding:0;list-style:none;font-size:14px}
.status{margin:10px 0;font:600 13px/1.3 ui-monospace,monospace;color:#5b4a63}
.status::before{content:"Aktive Stufe: "}
.cards{margin:0}
.card{padding:14px 10px;border-radius:8px;background:#bfe0ff}
.card:nth-child(2){background:#fde7c8}
.side{padding:14px 10px;border-radius:8px;background:#d7f0dc}
`;

interface Measured {
  innerWidth: number;
  clientWidth: number;
  /** Breite von <html> per getBoundingClientRect, kann Bruchteile haben */
  htmlWidth: number;
  /** Liegt die Breite zwischen zwei ganzen Pixeln? (per matchMedia geprüft) */
  fractional: boolean;
  /** 1em in Media Queries: font-size: initial */
  emBase: number;
  htmlFont: number;
  /** Media Queries aus dem CSSOM des iframes, mit matchMedia ausgewertet */
  rules: { text: string; matches: boolean }[];
  cols: number;
  colsRaw: string;
  burger: boolean;
  nav: boolean;
  sideBeside: boolean;
  sideWidth: number;
  status: string;
}

/** Erwartetes Ergebnis aus der eingestellten Breite, zum Vergleich mit matchMedia */
function expect(q: Query, w: number, emBase: number) {
  const t = q.unit === 'em' ? q.value * emBase : q.value;
  return q.op === '>=' ? w >= t : q.op === '<=' ? w <= t : w < t;
}

/** Bereich [von, bis] in px, in dem eine Query greift (auf das Lineal begrenzt) */
function interval(q: Query, emBase: number): [number, number] {
  const t = q.unit === 'em' ? q.value * emBase : q.value;
  return q.op === '>=' ? [Math.max(MIN_W, t), MAX_W] : [MIN_W, Math.min(MAX_W, t)];
}

const pct = (x: number) => ((Math.min(MAX_W, Math.max(MIN_W, x)) - MIN_W) / (MAX_W - MIN_W)) * 100;

/** Playground: Welche Media Query greift? Die Breite des iframes ist der Viewport für das CSS darin. */
export default function MediaQueryPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const [stageW, setStageW] = useState(0);
  const [frameH, setFrameH] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const { css, queries } = build(s);
  const target = s.width + (s.half ? 0.5 : 0);
  const scale = stageW > 0 ? Math.min(1, stageW / target) : 1;

  const docRef = useRef<Document | null>(null);

  const measureStage = useCallback(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    setStageW(stage.clientWidth);
    // offsetHeight ist die Layout-Höhe, transform ändert sie nicht
    setFrameH(inner.offsetHeight);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    const ro = new ResizeObserver(measureStage);
    ro.observe(stage);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [measureStage]);

  const measure = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
    if (!win || !sheet) return;
    // Erst das Layout der Lern-Seite aktualisieren: Dabei bekommt das iframe seine neue Breite
    win.frameElement?.getBoundingClientRect();
    const rules = [...sheet.cssRules]
      .filter((r): r is CSSMediaRule => 'media' in r && 'cssRules' in r)
      .map((r) => {
        const text = r.conditionText || r.media.mediaText;
        return { text, matches: win.matchMedia(text).matches };
      });
    // 1em in Media Queries = Startwert von font-size. Gemessen an einem Element mit font-size: initial.
    const probe = doc.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;font-size:initial';
    doc.documentElement.appendChild(probe);
    const emBase = parseFloat(win.getComputedStyle(probe).fontSize);
    probe.remove();
    const iw = win.innerWidth;
    const cards = doc.querySelector<HTMLElement>('.cards');
    const side = doc.querySelector<HTMLElement>('.side');
    const burger = doc.querySelector<HTMLElement>('.burger');
    const nav = doc.querySelector<HTMLElement>('.nav-links');
    const status = doc.querySelector<HTMLElement>('.status');
    if (!cards || !side || !burger || !nav || !status) return;
    const colsRaw = win.getComputedStyle(cards).gridTemplateColumns;
    const cr = cards.getBoundingClientRect();
    const sr = side.getBoundingClientRect();
    setM({
      innerWidth: iw,
      clientWidth: doc.documentElement.clientWidth,
      htmlWidth: doc.documentElement.getBoundingClientRect().width,
      fractional: win.matchMedia(`(width > ${Math.floor(iw)}px) and (width < ${Math.floor(iw) + 1}px)`).matches,
      emBase,
      htmlFont: parseFloat(win.getComputedStyle(doc.documentElement).fontSize),
      rules,
      cols: colsRaw === 'none' ? 1 : colsRaw.trim().split(/\s+/).length,
      colsRaw,
      burger: win.getComputedStyle(burger).display !== 'none',
      nav: win.getComputedStyle(nav).display !== 'none',
      sideBeside: sr.top < cr.bottom - 1,
      sideWidth: sr.width,
      status: win.getComputedStyle(status, '::after').content.replace(/^"|"$/g, ''),
    });
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      measure(doc);
    },
    [measure],
  );

  // Nach jeder Änderung noch einmal messen: Das iframe bekommt seine neue Breite und Höhe erst im nächsten Layout.
  // Ein ResizeObserver allein reicht nicht, er läuft z.B. in Hintergrund-Tabs nicht zuverlässig.
  useEffect(() => {
    const timers = [60, 250].map((ms) =>
      window.setTimeout(() => {
        measureStage();
        if (docRef.current) measure(docRef.current);
      }, ms),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [target, css, measure, measureStage]);

  const valid = m !== null && m.rules.length === queries.length;
  const navText = (mm: Measured) =>
    mm.burger && mm.nav ? 'Menü-Button und Links' : mm.burger ? 'Menü-Button' : mm.nav ? 'Links' : 'keine';

  const computed: ComputedValue[] = valid
    ? [
        {
          label: 'innerWidth im iframe',
          value: `${m.innerWidth}px`,
          hint:
            Math.abs(m.htmlWidth - m.innerWidth) > 0.01
              ? `<html> ist ${fmt(m.htmlWidth)}px breit (getBoundingClientRect), clientWidth ${m.clientWidth}px`
              : 'Breite des Viewports, mit Scrollbar. Danach fragt width.',
        },
        ...m.rules.map((r, i) => {
          const exp = expect(queries[i], target, m.emBase);
          return {
            label: `@media ${r.text}`,
            value: r.matches ? 'greift' : 'greift nicht',
            hint:
              exp === r.matches
                ? 'matchMedia() im iframe'
                : `Hinweis: Bei ${fmt(target)}px wäre ${exp ? 'greift' : 'greift nicht'} zu erwarten. Der Browser hat die Breite anders aufgelöst (${fmt(m.htmlWidth)}px).`,
          };
        }),
        {
          label: '1em in der Media Query',
          value: `${fmt(m.emBase)}px`,
          hint: 'Startwert von font-size, gemessen mit font-size: initial',
        },
        {
          label: 'font-size von html',
          value: `${fmt(m.htmlFont)}px`,
          hint: m.htmlFont !== m.emBase ? 'gilt für em in Eigenschaften, nicht in Media Queries' : 'gleich dem Startwert',
        },
        { label: 'Karten-Spalten', value: String(m.cols), hint: `grid-template-columns: ${m.colsRaw}` },
        { label: 'Navigation sichtbar', value: navText(m), hint: 'display von .burger und .nav-links' },
        ...(s.scenario === 'three'
          ? [
              {
                label: 'Sidebar',
                value: m.sideBeside ? `neben den Karten, ${fmt(m.sideWidth)}px` : 'unter den Karten',
                hint: 'getBoundingClientRect()',
              },
            ]
          : []),
        { label: 'Aktive Stufe', value: m.status, hint: 'content von .status::after' },
      ]
    : [];

  const scenarioOpts = [
    { value: 'three' as const, label: 'Drei Breakpoints' },
    { value: 'overlap' as const, label: 'Falle: Überlappung bei 768px' },
    { value: 'gap' as const, label: 'Falle: Lücke zwischen 767 und 768px' },
  ];

  return (
    <Playground
      title="Welche Media Query greift?"
      task={
        <p>
          Das Stylesheet unten läuft in einem iframe. Media Queries darin fragen die Breite <strong>des iframes</strong> ab,
          nicht die deines Fensters. Zieh die Breite von 320 auf 1280px und beobachte, welche Regeln greifen. Vergleiche
          dann Mobile First mit Desktop First und lade die beiden Fallen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Stylesheet"
            value={s.scenario}
            options={scenarioOpts}
            onChange={(v) =>
              setS((p) => ({
                ...p,
                scenario: v,
                syntax: 'minmax',
                width: v === 'overlap' ? 768 : v === 'gap' ? 767 : p.width,
                half: v === 'gap',
              }))
            }
          />
          <Slider label="Breite des iframes" value={s.width} min={MIN_W} max={MAX_W} step={1} unit="px" onChange={set('width')} />
          <Toggle label="Einen halben Pixel dazu" hint="z.B. 767,5px statt 767px" checked={s.half} onChange={set('half')} />
          {s.scenario === 'three' && (
            <Segmented
              label="Strategie"
              value={s.strategy}
              options={[
                { value: 'mobile', label: 'Mobile First' },
                { value: 'desktop', label: 'Desktop First' },
              ]}
              onChange={set('strategy')}
            />
          )}
          <Segmented
            label="Schreibweise"
            value={s.syntax}
            options={[
              { value: 'minmax', label: 'min-/max-width' },
              { value: 'range', label: s.scenario === 'three' ? 'Range-Syntax' : 'Range-Syntax (Fix)' },
            ]}
            onChange={set('syntax')}
          />
          {s.scenario === 'three' && (
            <Segmented
              label="Einheit der Breakpoints"
              value={s.unit}
              options={[
                { value: 'px', label: 'px' },
                { value: 'em', label: 'em' },
              ]}
              onChange={set('unit')}
            />
          )}
          <Segmented
            label="font-size von html im iframe"
            value={s.root}
            options={[
              { value: '100', label: 'Standard' },
              { value: '125', label: '125 %' },
            ]}
            onChange={set('root')}
          />
        </>
      }
      previewLabel={`Vorschau: iframe ${fmt(target)}px breit`}
      preview={
        <div ref={stageRef} className="mq-stage">
          <div className="mq-scaler" style={{ height: frameH > 0 ? frameH * scale : undefined }}>
            <div
              ref={innerRef}
              className="mq-inner"
              style={{ width: `${target}px`, transform: scale < 1 ? `scale(${scale})` : undefined }}
            >
              <LivePreview
                title="Vorschau: Seite mit Media Queries"
                html={HTML}
                css={`${VISUAL_CSS}\n${css}`}
                minHeight={120}
                onRender={onRender}
              />
            </div>
          </div>
          {scale < 1 && (
            <p className="mq-scale-note">
              Auf {Math.round(scale * 100)} % verkleinert angezeigt. Das iframe ist trotzdem {fmt(target)}px breit.
            </p>
          )}
        </div>
      }
      aside={valid ? <Ruler s={s} m={m} queries={queries} target={target} /> : null}
      computed={computed}
      result={valid ? <Explain s={s} m={m} queries={queries} target={target} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: HTML },
      ]}
      note={
        <>
          Gemessen wird im iframe: <code>doc.defaultView.matchMedia(query).matches</code> für jede Media Query aus dem
          CSSOM, <code>innerWidth</code>, <code>getComputedStyle</code> und <code>getBoundingClientRect</code>. Die
          Erwartung daneben rechnet die Demo selbst aus der eingestellten Breite. Ist die Bühne schmaler als das iframe,
          wird es mit <code>transform: scale()</code> verkleinert. Das ändert die Breite des Viewports im iframe nicht.
          Farben, Rahmen und Abstände der Vorschau stehen nicht im gezeigten Code.
        </>
      }
    />
  );
}

/** Lineal: wo jede Regel greift, mit der aktuellen Breite als Strich */
function Ruler({ s, m, queries, target }: { s: State; m: Measured; queries: Query[]; target: number }) {
  const rows = [
    { label: 'Basis (ohne @media)', from: MIN_W, to: MAX_W, on: true },
    ...queries.map((q, i) => {
      const [from, to] = interval(q, m.emBase);
      return { label: q.text, from, to, on: m.rules[i]?.matches ?? false };
    }),
  ];
  // Grenzwerte für die Achse; nahe Werte (767 und 768) zusammenfassen
  const ticks: { x: number; label: string }[] = [];
  queries
    .map((q) => (q.unit === 'em' ? q.value * m.emBase : q.value))
    .sort((a, b) => a - b)
    .forEach((x) => {
      const last = ticks[ticks.length - 1];
      const label = fmt(Math.round(x * 100) / 100);
      if (last && Math.abs(last.x - x) < 40) {
        if (!last.label.split('/').includes(label)) last.label += `/${label}`;
      } else ticks.push({ x, label });
    });
  const active = rows.filter((r) => r.on).map((r) => r.label);
  const desc = `Lineal von ${MIN_W} bis ${MAX_W}px. Aktuelle Breite ${fmt(target)}px. Es greifen: ${active.join(', ')}.`;
  return (
    <div className="mq-ruler" role="img" aria-label={desc}>
      {rows.map((r, i) => (
        <div key={i} className="mq-row">
          <span className="mq-row-label" data-on={r.on}>
            {r.label}
          </span>
          <span className="mq-track">
            {r.to >= r.from && (
              <span className="mq-bar" data-on={r.on} style={{ left: `${pct(r.from)}%`, width: `${pct(r.to) - pct(r.from)}%` }} />
            )}
            <span className="mq-marker" style={{ left: `${pct(target)}%` }} />
          </span>
        </div>
      ))}
      <div className="mq-row">
        <span className="mq-row-label mq-now">jetzt: {fmt(target)}px</span>
        <span className="mq-axis">
          <span className="mq-tick" data-edge="start" style={{ left: 0 }}>
            {MIN_W}
          </span>
          {ticks.map((t) => (
            <span key={t.label} className="mq-tick" style={{ left: `${pct(t.x)}%` }}>
              {t.label}
            </span>
          ))}
          <span className="mq-tick" data-edge="end" style={{ left: '100%' }}>
            {MAX_W}
          </span>
        </span>
      </div>
      {s.unit === 'em' && s.scenario === 'three' && (
        <p className="mq-row-label" style={{ margin: 0 }}>
          em-Grenzen umgerechnet mit 1em = {fmt(m.emBase)}px
        </p>
      )}
    </div>
  );
}

/** Erklärt das Ergebnis auf Grundlage der Messung */
function Explain({ s, m, queries, target }: { s: State; m: Measured; queries: Query[]; target: number }) {
  const parts: ReactNode[] = [];
  const on = m.rules.filter((r) => r.matches);
  const mismatch = m.rules.some((r, i) => expect(queries[i], target, m.emBase) !== r.matches);

  if (s.scenario === 'three') {
    parts.push(
      <p key="count">
        Bei {fmt(target)}px greifen <strong>{on.length} von {m.rules.length}</strong> Media Queries
        {on.length > 0 ? (
          <>
            :{' '}
            {on.map((r, i) => (
              <span key={r.text}>
                {i > 0 ? ', ' : ''}
                <code>{r.text}</code>
              </span>
            ))}
          </>
        ) : null}
        . Ergebnis: {m.cols} {m.cols === 1 ? 'Kartenspalte' : 'Kartenspalten'}, Navigation: {navWord(m)}, Sidebar{' '}
        {m.sideBeside ? 'daneben' : 'darunter'}.
      </p>,
    );
    parts.push(
      s.strategy === 'mobile' ? (
        <p key="strat">
          <strong>Mobile First:</strong> Die Basis gilt immer und ist das schmale Layout. Jede <code>min-width</code>-Regel
          legt ab ihrer Breite etwas drauf. Greifen mehrere, gewinnt bei derselben Eigenschaft die spätere Regel (gleiche
          Spezifität, spätere Position). Deshalb stehen die Breakpoints aufsteigend, und die Stufe zeigt „
          {m.status}“.
        </p>
      ) : (
        <p key="strat">
          <strong>Desktop First:</strong> Die Basis ist das breite Layout. Jede <code>max-width</code>-Regel nimmt unterhalb
          ihrer Breite etwas zurück, deshalb stehen die Breakpoints absteigend. Achte im Code auf die Rücksetzungen:{' '}
          <code>grid-template-columns: 1fr</code> und <code>display: inline-block</code> beim Menü-Button. Dafür musst du
          wissen, welcher Wert vorher galt.
          {s.syntax === 'minmax' ? (
            <>
              {' '}
              Die Grenzen stehen auf <code>…,98px</code>, damit sich <code>max-width</code> und <code>min-width</code> nicht
              überschneiden. Mit der Range-Syntax schreibst du einfach <code>width &lt; 1024px</code>.
            </>
          ) : null}
        </p>
      ),
    );
    if (s.syntax === 'range') {
      parts.push(
        <p key="range">
          Range-Syntax: <code>(width &gt;= 480px)</code> bedeutet dasselbe wie <code>(min-width: 480px)</code>. Neu ist{' '}
          <code>&lt;</code> und <code>&gt;</code> ohne Gleichheit. Dein Browser liest die Bedingung so zurück:{' '}
          <code>{m.rules[0]?.text}</code>.
        </p>,
      );
    }
    if (s.unit === 'em' || s.root === '125') {
      const bp = BREAKPOINTS[1];
      parts.push(
        <p key="em">
          {s.unit === 'em' ? (
            <>
              In der Media Query ist 1em = <strong>{fmt(m.emBase)}px</strong>, der Startwert von <code>font-size</code>.{' '}
              <code>{num(bp / 16)}em</code> sind also {fmt((bp / 16) * m.emBase)}px.
            </>
          ) : (
            <>Die Breakpoints stehen in px und hängen nicht von der Schriftgröße ab.</>
          )}{' '}
          {s.root === '125' ? (
            <>
              <code>html</code> hat jetzt {fmt(m.htmlFont)}px. Das ändert die Breakpoints <strong>nicht</strong>
              {s.unit === 'em' ? <> (sonst läge {num(bp / 16)}em bei {fmt((bp / 16) * m.htmlFont)}px)</> : null}.{' '}
              {m.sideBeside ? (
                <>
                  Die Sidebar mit <code>12em</code> ist dagegen {fmt(m.sideWidth)}px breit: em in Eigenschaften folgt der
                  Schriftgröße.
                </>
              ) : (
                <>
                  Ab 1024px siehst du den Unterschied an der Sidebar: <code>12em</code> in der Eigenschaft folgt der
                  Schriftgröße von html.
                </>
              )}
            </>
          ) : null}
        </p>,
      );
    }
  } else {
    const [maxR, minR] = m.rules;
    const fixed = s.syntax === 'range';
    if (maxR.matches && minR.matches) {
      parts.push(
        <p key="both">
          <strong>Bei {fmt(target)}px greifen beide Regeln.</strong> <code>max-width</code> und <code>min-width</code>{' '}
          schließen die Grenze beide ein. Die eine versteckt die Links, die andere den Menü-Button. Ergebnis: Navigation{' '}
          {navWord(m)}.
        </p>,
      );
    } else if (!maxR.matches && !minR.matches) {
      parts.push(
        <p key="none">
          <strong>Bei {fmt(target)}px greift keine der beiden Regeln.</strong> Die Breite liegt in der Lücke zwischen{' '}
          <code>{maxR.text}</code> und <code>{minR.text}</code>. Ergebnis: Navigation {navWord(m)}, und die Karten fallen
          auf die Basis zurück.
        </p>,
      );
    } else {
      parts.push(
        <p key="one">
          Bei {fmt(target)}px greift genau eine Regel: <code>{(maxR.matches ? maxR : minR).text}</code>. Navigation:{' '}
          {navWord(m)}.{' '}
          {fixed ? (
            <>
              Mit <code>&lt;</code> und <code>&gt;=</code> grenzen die Bereiche lückenlos aneinander. Es gibt keine Breite,
              bei der beide oder keine greifen.
            </>
          ) : s.scenario === 'overlap' ? (
            <>Stell genau 768px ein: Dann greifen beide.</>
          ) : s.half ? (
            <>
              Rechnerisch läge {fmt(target)}px in der Lücke zwischen 767 und 768px. Im iframe kommt aber{' '}
              {fmt(m.htmlWidth)}px an.
            </>
          ) : (
            <>Stell 767px ein und schalte den halben Pixel an: Dann greift keine.</>
          )}
        </p>,
      );
    }
    if (s.scenario === 'gap' && s.half && !m.fractional && !fixed) {
      parts.push(
        <p key="round">
          Die Lücke tritt nur bei Bruchteil-Breiten auf. Laut Spezifikation entstehen sie z.B. durch nicht ganzzahlige
          Pixeldichten oder Zoom.
        </p>,
      );
    }
  }

  if (mismatch) {
    const rounded = s.half && !m.fractional;
    parts.push(
      <p key="mm" className="mq-check" data-kind="bad">
        <strong>Hinweis:</strong> Die eigene Rechnung weicht für mindestens eine Regel von <code>matchMedia</code> ab.{' '}
        {rounded ? (
          <>
            Dein Browser hat die Breite des iframes auf ganze Pixel gerundet: eingestellt {fmt(target)}px, im iframe{' '}
            {fmt(m.htmlWidth)}px. Ob Bruchteile erhalten bleiben, hängt von Browser und Pixeldichte ab.
          </>
        ) : (
          <>
            Der Browser hat die Breite als {fmt(m.htmlWidth)}px aufgelöst, eingestellt sind {fmt(target)}px.
          </>
        )}{' '}
        Maßgeblich ist der Browser.
      </p>,
    );
  }
  return <>{parts}</>;
}

function navWord(m: Measured) {
  if (m.burger && m.nav) return 'Menü-Button und Links gleichzeitig';
  if (m.burger) return 'Menü-Button';
  if (m.nav) return 'Links in der Kopfzeile';
  return 'weder Menü-Button noch Links';
}
