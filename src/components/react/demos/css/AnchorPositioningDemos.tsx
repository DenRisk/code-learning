'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/anchor-positioning.css';

// Fünf kleine Demos zur Lektion „Anchor Positioning“. Lage und gewählte Option sind in der Vorschau gemessen.
// Der Platz je Ausweichposition ist aus den Kanten von Anker und Bühne gerechnet.

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Rechteck relativ zur Innenkante des Containing Blocks. Knoten aus dem iframe: kein instanceof. */
function rectIn(el: Element, cb: Element): Box {
  const r = el.getBoundingClientRect();
  const c = cb.getBoundingClientRect();
  return { x: r.left - c.left - cb.clientLeft, y: r.top - c.top - cb.clientTop, w: r.width, h: r.height };
}
const near = (a: number, b: number) => Math.abs(a - b) <= 1;
const boxText = (b: Box) => `x ${Math.round(b.x)}, y ${Math.round(b.y)}, ${Math.round(b.w)} × ${Math.round(b.h)}`;

/** Nur Optik. Was für das Ergebnis zählt, steht im gezeigten Code. */
const VISUAL = `body{padding:8px}
.stage{position:relative;display:flow-root;box-sizing:border-box;border:1px solid #d9cde0;border-radius:8px;background:#faf7fb}
.anchor,.a1,.a2{box-sizing:border-box;display:grid;place-items:center;border:2px solid #2f5fb3;border-radius:6px;background:#e3ebfa;color:#1e2f5c;font:600 13px/1 system-ui,sans-serif}
button.a1{padding:0;cursor:pointer}
.box{box-sizing:border-box;display:grid;place-items:center;border-radius:6px;background:#c21366;color:#fff;font:600 13px/1 system-ui,sans-serif}
[popover].box{padding:0;border:0}
[popover].box:not(:popover-open){display:none}`;

const NO_SUPPORT = 'Dein Browser kennt Anchor Positioning noch nicht. Die Vorschau zeigt deshalb nicht das richtige Ergebnis.';
const WAIT = 'Wird gemessen …';

/* ---------- Raster ---------- */

type Row = 'top' | 'span-top' | 'center' | 'span-bottom' | 'bottom' | 'span-all';
type Col = 'left' | 'span-left' | 'center' | 'span-right' | 'right' | 'span-all';

const TRACKS: Record<Row | Col, number[]> = {
  top: [0],
  left: [0],
  'span-top': [0, 1],
  'span-left': [0, 1],
  center: [1],
  'span-bottom': [1, 2],
  'span-right': [1, 2],
  bottom: [2],
  right: [2],
  'span-all': [0, 1, 2],
};
const ROWS: Row[] = ['top', 'span-top', 'center', 'span-bottom', 'bottom', 'span-all'];
const COLS: Col[] = ['left', 'span-left', 'center', 'span-right', 'right', 'span-all'];

/** Lage in einer Achse, bevor der Browser die Box in den Containing Block schiebt */
function ideal(t: number[], area: [number, number], size: number, aStart: number, aSize: number) {
  if (t.length === 3) return aStart + (aSize - size) / 2;
  if (t.length === 1 && t[0] === 1) return (area[0] + area[1] - size) / 2;
  return t.includes(0) ? area[1] - size : area[0];
}

/* ---------- 1. position-area ---------- */

const AREA_H = 164;
const AREA_HTML = `<div class="stage"><div class="anchor">Anker</div><div class="region" aria-hidden="true"></div><div class="gl gl-v gl-v1"></div><div class="gl gl-v gl-v2"></div><div class="gl gl-h gl-h1"></div><div class="gl gl-h gl-h2"></div><div class="box">Box</div></div>`;

/** Hilfslinien und Feld zeichnet der Browser selbst, mit denselben Eigenschaften */
const AREA_HELPERS = (row: Row, col: Col) => `.gl{position:absolute;position-anchor:--anker;pointer-events:none}
.gl-v{top:0;bottom:0;width:0;border-left:1px dashed #8d7a99}.gl-v1{left:anchor(left)}.gl-v2{left:anchor(right)}
.gl-h{left:0;right:0;height:0;border-top:1px dashed #8d7a99}.gl-h1{top:anchor(top)}.gl-h2{top:anchor(bottom)}
.region{position:absolute;position-anchor:--anker;position-area:${row} ${col};place-self:stretch;background:rgba(194,19,102,.12)}`;

export function PositionAreaDemo() {
  const [row, setRow] = useState<Row>('bottom');
  const [col, setCol] = useState<Col>('span-right');
  const [wide, setWide] = useState(false);
  const [m, setM] = useState<{ css: string; area: string; anchor: Box; box: Box; region: Box } | null>(null);

  const css = `.anchor {
  anchor-name: --anker;
}

.box {
  position: absolute;
  position-anchor: --anker;
  position-area: ${row} ${col};
  width: ${wide ? 150 : 54}px;
}`;
  const fullCss = `${VISUAL}
.stage{height:${AREA_H}px}.anchor{width:80px;height:36px;margin:62px 0 0 30%}.box{height:28px;opacity:.92}
${AREA_HELPERS(row, col)}
${css}`;

  const onRender = useCallback((doc: Document) => {
    const stage = doc.querySelector('.stage');
    const a = doc.querySelector('.anchor');
    const b = doc.querySelector('.box');
    const reg = doc.querySelector('.region');
    const win = doc.defaultView;
    if (!stage || !a || !b || !reg || !win) return;
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      area: win.getComputedStyle(b).getPropertyValue('position-area'),
      anchor: rectIn(a, stage),
      box: rectIn(b, stage),
      region: rectIn(reg, stage),
    });
  }, []);

  const f = m && m.css === fullCss ? m : null;
  let result: ReactNode = WAIT;
  if (f && !f.area) result = NO_SUPPORT;
  else if (f) {
    const { box: b, region: r, anchor: a } = f;
    const over = b.x < r.x - 1 || b.x + b.w > r.x + r.w + 1 || b.y < r.y - 1 || b.y + b.h > r.y + r.h + 1;
    const shifted =
      !near(b.x, ideal(TRACKS[col], [r.x, r.x + r.w], b.w, a.x, a.w)) || !near(b.y, ideal(TRACKS[row], [r.y, r.y + r.h], b.h, a.y, a.h));
    if (shifted) result = 'Die Box passt nicht an ihren Platz. Der Browser schiebt sie, damit sie in der Fläche bleibt.';
    else if (over) result = 'Die Box ist größer als das rosa Feld und steht über. Sie bleibt aber in der Fläche.';
    else if (row === 'center' && col === 'center') result = 'Die Box liegt genau auf dem Anker.';
    else if (col === 'span-all') result = 'Alle drei Spalten sind gewählt. Die Box sitzt mittig zum Anker.';
    else if (row === 'span-all') result = 'Alle drei Zeilen sind gewählt. Die Box sitzt auf der Höhe des Ankers.';
    else result = 'Die Box liegt im rosa Feld und rückt darin an den Anker heran.';
  }

  return (
    <MiniPlayground
      title="Such dir ein Feld aus"
      task={<>Rosa ist der gewählte Bereich. Probier als Spalte <code>span-all</code>, dann <code>left</code> mit breiter Box.</>}
      onReset={() => {
        setRow('bottom');
        setCol('span-right');
        setWide(false);
      }}
      controls={
        <>
          <div className="anc-two">
            <Select label="Zeile" value={row} options={ROWS.map((v) => ({ value: v, label: v }))} onChange={setRow} />
            <Select label="Spalte" value={col} options={COLS.map((v) => ({ value: v, label: v }))} onChange={setCol} />
          </div>
          <Toggle label="Breite Box (150px)" checked={wide} onChange={setWide} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: f ? (
            <Facts
              items={[
                { label: 'Anker', value: boxText(f.anchor) },
                { label: 'Bereich', value: boxText(f.region) },
                { label: 'Box', value: boxText(f.box) },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Anker mit Raster und Box" html={AREA_HTML} css={fullCss} minHeight={AREA_H + 16} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- Gemeinsam für 2 und 3: Menü mit Ausweichpositionen ---------- */

interface Opt {
  label: string;
  row: Row;
  col: Col;
}
const BASE: Opt = { label: 'unten', row: 'bottom', col: 'span-right' };
const UP: Opt = { label: 'oben', row: 'top', col: 'span-right' };
const FLIP_INLINE: Opt[] = [
  { label: 'unten, nach links', row: 'bottom', col: 'span-left' },
  { label: 'oben, nach links', row: 'top', col: 'span-left' },
];

const MENU = { w: 130, h: 52 };
const ANCHOR = { w: 70, h: 32 };
const TRY_H = 164;

const tryVisual = `${VISUAL}
.stage{height:${TRY_H}px}.anchor{width:${ANCHOR.w}px;height:${ANCHOR.h}px}.box{height:${MENU.h}px;opacity:.86}`;

const tryHtml = (x: number, y: number) =>
  `<div class="stage"><div class="anchor" style="margin-left: calc((100% - ${ANCHOR.w}px) * ${x / 100}); margin-top: ${((TRY_H - 2 - ANCHOR.h) * y) / 100}px">Button</div><div class="box">Menü</div></div>`;

/** Der Browser ordnet die Wörter von position-area anders. Zum Vergleichen sortieren. */
const areaKey = (s: string) => s.trim().split(/\s+/).sort().join(' ');

interface TryMeasured {
  css: string;
  html: string;
  area: string;
  anchor: Box;
  w: number;
  h: number;
}

function useTry(css: string, html: string) {
  const [m, setM] = useState<TryMeasured | null>(null);
  const onRender = useCallback((doc: Document) => {
    const stage = doc.querySelector('.stage');
    const a = doc.querySelector('.anchor');
    const b = doc.querySelector('.box');
    if (!stage || !a || !b || !doc.defaultView) return;
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      html: doc.body.innerHTML,
      area: doc.defaultView.getComputedStyle(b).getPropertyValue('position-area'),
      anchor: rectIn(a, stage),
      w: stage.clientWidth,
      h: stage.clientHeight,
    });
  }, []);
  return { f: m && m.css === css && m.html === html ? m : null, onRender };
}

/** Platz je Option, gerechnet aus den gemessenen Kanten */
function rooms(f: TryMeasured, opts: Opt[]) {
  const xs = [0, f.anchor.x, f.anchor.x + f.anchor.w, f.w];
  const ys = [0, f.anchor.y, f.anchor.y + f.anchor.h, f.h];
  const span = (lines: number[], t: number[]) => lines[Math.max(...t) + 1] - lines[Math.min(...t)];
  return opts.map((opt) => {
    const w = span(xs, TRACKS[opt.col]);
    const h = span(ys, TRACKS[opt.row]);
    return { opt, w, h, fits: MENU.w <= w + 0.5 && MENU.h <= h + 0.5 };
  });
}
const chosenOf = (f: TryMeasured, opts: Opt[]) => opts.find((o) => areaKey(`${o.row} ${o.col}`) === areaKey(f.area));

/* ---------- 2. Ausweichen am Rand ---------- */

type Fb = 'none' | 'block' | 'all';
const FB: Record<Fb, { label: string; value: string; opts: Opt[] }> = {
  none: { label: 'none', value: 'none', opts: [BASE] },
  block: { label: 'flip-block', value: 'flip-block', opts: [BASE, UP] },
  all: {
    label: 'flip-block, flip-inline, beide',
    value: 'flip-block, flip-inline,\n    flip-block flip-inline',
    opts: [BASE, UP, ...FLIP_INLINE],
  },
};

export function TryFallbackDemo() {
  const [fb, setFb] = useState<Fb>('none');
  const [x, setX] = useState(10);
  const [y, setY] = useState(20);
  const { value, opts } = FB[fb];
  const css = `.box {
  position: absolute;
  position-anchor: --button;
  position-area: bottom span-right;
  position-try-fallbacks: ${value};
  width: ${MENU.w}px;
}`;
  const fullCss = `${tryVisual}\n.anchor{anchor-name:--button}\n${css}`;
  const html = tryHtml(x, y);
  const { f, onRender } = useTry(fullCss, html);
  const list = f ? rooms(f, opts) : [];
  const chosen = f ? chosenOf(f, opts) : undefined;
  const none = list.length > 0 && !list.some((r) => r.fits);

  let result: ReactNode = WAIT;
  if (f && !f.area) result = NO_SUPPORT;
  else if (f)
    result = (
      <>
        <strong>Das Menü sitzt {chosen ? chosen.label : f.area}.</strong>{' '}
        {none
          ? fb === 'none'
            ? 'Dort ist zu wenig Platz. Der Browser schiebt es zurück, auch über den Button.'
            : 'Kein Ausweg passt. Der Browser bleibt bei unten und schiebt das Menü zurück.'
          : chosen === BASE
            ? 'Dort passt es ganz hin.'
            : 'Unten passt es nicht. Das ist der erste Ausweg, der passt.'}
      </>
    );

  return (
    <MiniPlayground
      title="Am Rand ausweichen"
      task="Schieb den Button nach unten, dann nach rechts. Welcher Ausweg hilft jeweils?"
      onReset={() => {
        setFb('none');
        setX(10);
        setY(20);
      }}
      controls={
        <>
          <Select label="position-try-fallbacks" value={fb} options={(Object.keys(FB) as Fb[]).map((k) => ({ value: k, label: FB[k].label }))} onChange={setFb} />
          <div className="anc-two">
            <Slider label="nach unten" value={y} min={0} max={100} step={10} unit="%" onChange={setY} />
            <Slider label="nach rechts" value={x} min={0} max={100} step={10} unit="%" onChange={setX} />
          </div>
        </>
      }
      result={result}
      details={[
        {
          label: 'Platz je Option',
          content: (
            <>
              <Facts
                items={list.map((r) => ({
                  label: r.opt.label,
                  value: `${Math.round(r.w)} × ${Math.round(r.h)}, ${r.fits ? 'passt' : 'passt nicht'}`,
                  tone: r.fits ? 'good' : 'bad',
                }))}
              />
              <p>
                Das Menü braucht {MENU.w} × {MENU.h} px. Der Platz ist aus den gemessenen Kanten gerechnet.
              </p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Button mit Menü, das ausweichen kann" html={html} css={fullCss} minHeight={TRY_H + 16} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 3. most-height ---------- */

export function TryOrderDemo() {
  const [most, setMost] = useState(false);
  const [y, setY] = useState(50);
  const opts = [BASE, UP];
  const css = `.box {
  position: absolute;
  position-anchor: --button;
  position-area: bottom span-right;
  position-try-fallbacks: flip-block;
  position-try-order: ${most ? 'most-height' : 'normal'};
  width: ${MENU.w}px;
}`;
  const fullCss = `${tryVisual}\n.anchor{anchor-name:--button}\n${css}`;
  const html = tryHtml(20, y);
  const { f, onRender } = useTry(fullCss, html);
  const list = f ? rooms(f, opts) : [];
  const chosen = f ? chosenOf(f, opts) : undefined;

  let result: ReactNode = WAIT;
  if (f && !f.area) result = NO_SUPPORT;
  else if (f)
    result = (
      <>
        <strong>Das Menü sitzt {chosen ? chosen.label : f.area}.</strong>{' '}
        {most
          ? 'Der Browser prüft zuerst die Seite mit mehr freier Höhe.'
          : chosen === BASE
            ? 'Unten kommt zuerst dran, und dort passt es.'
            : 'Unten kommt zuerst dran, dort passt es aber nicht.'}
      </>
    );

  return (
    <MiniPlayground
      title="Oben, obwohl es unten passt"
      task="Finde eine Lage, in der der Schalter das Menü auf die andere Seite holt."
      onReset={() => {
        setMost(false);
        setY(50);
      }}
      controls={
        <>
          <Toggle label="position-try-order: most-height" checked={most} onChange={setMost} />
          <Slider label="Button nach unten" value={y} min={0} max={100} step={5} unit="%" onChange={setY} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Menü über oder unter dem Button" html={html} css={fullCss} minHeight={TRY_H + 16} onRender={onRender} />
      <Facts
        items={list.map((r) => ({
          label: `Freie Höhe ${r.opt.label}`,
          value: `${Math.round(r.h)} px, ${r.fits ? 'passt' : 'passt nicht'}`,
          tone: r.fits ? 'good' : 'bad',
        }))}
      />
    </MiniPlayground>
  );
}

/* ---------- Gemeinsam für 4 und 5: Woran hängt die Box? ---------- */

type Who = 'a1' | 'a2' | 'none';
const INSETS = `  top: anchor(bottom, 8px);
  left: anchor(left, 8px);`;

const LOOKUP_VISUAL = `${VISUAL}
.stage{display:flex;gap:12px;align-items:flex-start;height:116px;padding:20px 12px 0}
.a1,.a2{width:84px;height:34px}
.a2{border-color:#0e6b52;background:#ddf3ea;color:#0b3d30}
.card{flex:1;height:88px;margin-top:-8px;border:1px dashed #8d7a99;border-radius:8px}
.box{width:64px;height:28px}`;

function useLookup(css: string) {
  const [m, setM] = useState<{ css: string; who: Who } | null>(null);
  const onRender = useCallback((doc: Document) => {
    const b = doc.querySelector('.box');
    if (!b) return;
    // Popover per Klick auf seinen Button öffnen (eigene Demo-Elemente). Nicht erneut klicken, sonst schließt er.
    const pop = doc.querySelector('[popover]');
    const trigger = doc.querySelector<HTMLElement>('[popovertarget]');
    if (pop && trigger && !pop.matches(':popover-open')) trigger.click();
    const br = b.getBoundingClientRect();
    let who: Who = 'none';
    for (const id of ['a1', 'a2'] as const) {
      const a = doc.querySelector(`.${id}`);
      if (!a || a.getClientRects().length === 0) continue;
      const r = a.getBoundingClientRect();
      if (near(br.top, r.bottom) && near(br.left, r.left)) who = id;
    }
    setM({ css: doc.getElementById('pg-css')?.textContent ?? '', who });
  }, []);
  return { who: m && m.css === css ? m.who : null, onRender };
}

/* ---------- 4. Findet die Box ihren Anker? ---------- */

type LCase = 'basic' | 'card' | 'fixed' | 'later' | 'twice' | 'hidden';

const A1 = '<div class="a1">Anker 1</div>';
const A2 = '<div class="a2">Anker 2</div>';
const BOX = '<div class="box">Box</div>';
const stage = (...lines: string[]) => `<div class="stage">\n  ${lines.join('\n  ')}\n</div>`;
const boxRule = (position: 'absolute' | 'fixed' = 'absolute') => `.box {
  position: ${position};
  position-anchor: --a;
${INSETS}
}`;

const LCASES: Record<LCase, { label: string; html: string; css: string; why: string }> = {
  basic: {
    label: 'Normalfall',
    html: stage(A1, BOX),
    css: `.a1 { anchor-name: --a; }\n${boxRule()}`,
    why: 'Der Anker steht im HTML vor der Box und hat seinen Platz schon.',
  },
  card: {
    label: 'Box in Karte mit position: relative',
    html: stage(A1, `<div class="card">${BOX}</div>`),
    css: `.a1 { anchor-name: --a; }\n.card { position: relative; }\n${boxRule()}`,
    why: 'Die Karte ist der Containing Block der Box. Der Anker liegt außerhalb.',
  },
  fixed: {
    label: 'Gleiche Karte, Box mit position: fixed',
    html: stage(A1, `<div class="card">${BOX}</div>`),
    css: `.a1 { anchor-name: --a; }\n.card { position: relative; }\n${boxRule('fixed')}`,
    why: 'Mit fixed zählt das Fenster statt der Karte.',
  },
  later: {
    label: 'Anker absolut und nach der Box',
    html: stage(BOX, A1),
    css: `.a1 {\n  anchor-name: --a;\n  position: absolute;\n  top: 24px;\n  left: 90px;\n}\n${boxRule()}`,
    why: 'Der Browser platziert die Box zuerst. Der Anker kommt zu spät.',
  },
  twice: {
    label: 'Zwei Anker mit demselben Namen',
    html: stage(A1, A2, BOX),
    css: `.a1, .a2 { anchor-name: --a; }\n${boxRule()}`,
    why: 'Bei gleichen Namen gewinnt das letzte Element im HTML.',
  },
  hidden: {
    label: 'Zweiter Anker mit display: none',
    html: stage(A1, A2, BOX),
    css: `.a1, .a2 { anchor-name: --a; }\n.a2 { display: none; }\n${boxRule()}`,
    why: 'Anker 2 hat keine Box und zählt nicht.',
  },
};

const WHO: Record<Who, string> = { a1: 'Die Box hängt an Anker 1.', a2: 'Die Box hängt an Anker 2.', none: 'Kein Anker gefunden, der Fallback 8px gilt.' };

export function AnchorLookupDemo() {
  const [k, setK] = useState<LCase>('basic');
  const c = LCASES[k];
  const fullCss = `${LOOKUP_VISUAL}\n${c.css}`;
  const { who, onRender } = useLookup(fullCss);

  return (
    <MiniPlayground
      title="Findet die Box ihren Anker?"
      task="Wähle einen Fall und rate zuerst. Die Box soll direkt unter ihrem Anker hängen."
      onReset={() => setK('basic')}
      controls={<Select label="Fall" value={k} options={(Object.keys(LCASES) as LCase[]).map((v) => ({ value: v, label: LCASES[v].label }))} onChange={setK} />}
      result={
        who ? (
          <>
            <strong>{WHO[who]}</strong> {c.why}
          </>
        ) : (
          WAIT
        )
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={c.css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={c.html} /> },
      ]}
    >
      <LivePreview title="Vorschau: Anker und Box" html={c.html} css={fullCss} minHeight={132} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 5. Popover ---------- */

type PCase = 'anchor' | 'auto' | 'area';
const POP_HTML = `<div class="stage">
  <button class="a1" popovertarget="menu">Aktionen</button>
  <div class="box" id="menu" popover="">Menü</div>
</div>`;
const PCASES: Record<PCase, { label: string; lines: string; why: string }> = {
  anchor: { label: 'nur anchor()', lines: INSETS, why: 'position-anchor steht auf normal. Ohne position-area hat anchor() keinen Anker.' },
  auto: { label: 'anchor() mit position-anchor: auto', lines: `  position-anchor: auto;\n${INSETS}`, why: 'auto nimmt den Button, der das Popover öffnet.' },
  area: { label: 'nur position-area', lines: '  position-area: bottom span-right;', why: 'Mit position-area nimmt auch normal den Button als Anker.' },
};

export function PopoverAnchorDemo() {
  const [k, setK] = useState<PCase>('anchor');
  const c = PCASES[k];
  const css = `.box {
  margin: 0;
  inset: auto;
${c.lines}
}`;
  const fullCss = `${LOOKUP_VISUAL}\n.stage{padding-left:70px}\n${css}`;
  const { who, onRender } = useLookup(fullCss);

  return (
    <MiniPlayground
      title="Hängt das Popover am Button?"
      task="Das Menü ist schon offen. Welche Variante hängt es an den Button?"
      onReset={() => setK('anchor')}
      controls={<Select label="CSS am Popover" value={k} options={(Object.keys(PCASES) as PCase[]).map((v) => ({ value: v, label: PCASES[v].label }))} onChange={setK} />}
      result={
        who ? (
          <>
            <strong>{who === 'a1' ? 'Ja, es hängt am Button.' : 'Nein, der Fallback 8px gilt.'}</strong> {c.why}
          </>
        ) : (
          WAIT
        )
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={POP_HTML.replace('popover=""', 'popover')} /> },
      ]}
    >
      <LivePreview title="Vorschau: Button mit offenem Popover" html={POP_HTML} css={fullCss} minHeight={132} onRender={onRender} />
    </MiniPlayground>
  );
}
