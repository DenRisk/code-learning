'use client';

import { useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/flex-axis.css';

/*
 * Fünf kleine Demos für css/flexbox-grundlagen. Jede zeigt genau eine Aussage aus ihrem Abschnitt.
 * Alle Zahlen misst der Browser in der Vorschau. Zu jeder Messung merken wir uns die Einstellung,
 * mit der gemessen wurde. So passen Satz und Zahl immer zusammen.
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const px = (v: string) => parseFloat(v) || 0;
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

// Nur zur Darstellung, steht nicht im gezeigten Code
const BASE = `body{padding:8px}
.c{border:2px dashed #b9a5c4;background:#faf7fb}
.i{padding:4px 10px;border:2px solid #4f8fcf;border-radius:6px;background:#bfe0ff;color:#1e1226;font:600 15px/1.3 system-ui,sans-serif}`;

/** Innenkante (Content Box) eines Elements im Koordinatensystem des iframes */
function contentBox(el: Element, win: Window) {
  const r = el.getBoundingClientRect();
  const cs = win.getComputedStyle(el);
  const l = px(cs.borderLeftWidth) + px(cs.paddingLeft);
  const t = px(cs.borderTopWidth) + px(cs.paddingTop);
  return {
    x: r.left + l,
    y: r.top + t,
    w: r.width - l - px(cs.borderRightWidth) - px(cs.paddingRight),
    h: r.height - t - px(cs.borderBottomWidth) - px(cs.paddingBottom),
  };
}

/* ---------- 1. Wohin laufen die Achsen? ---------- */

type Dir = 'row' | 'row-reverse' | 'column' | 'column-reverse';
type Wm = 'horizontal-tb' | 'vertical-rl';
interface Axis {
  /** true: waagerecht */
  h: boolean;
  /** 1: nach rechts bzw. unten */
  s: 1 | -1;
}
interface AxesM {
  main: Axis;
  cross: Axis;
  box: { x: number; y: number; w: number; h: number };
}

const axisText = (a: Axis) => (a.h ? (a.s === 1 ? 'nach rechts' : 'nach links') : a.s === 1 ? 'nach unten' : 'nach oben');

// Zwei unsichtbare Proben ohne Größe: eine an cross-start, eine an cross-end. Ihr Abstand zeigt die Querachse.
const A_VISUAL = `${BASE}
body{padding:8px 40px 38px 8px}
.c{width:min(100%,240px);height:90px}
.i{text-orientation:upright}
.probe{width:0;height:0;padding:0;border:0}
.probe-start{align-self:flex-start}.probe-end{align-self:flex-end}`;
const A_HTML = `<div class="c"><span class="i">1</span><span class="i">2</span><span class="i">3</span><i class="probe probe-start"></i><i class="probe probe-end"></i></div>`;

function measureAxes(doc: Document): AxesM | null {
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  const ps = doc.querySelector('.probe-start');
  const pe = doc.querySelector('.probe-end');
  if (!c || items.length !== 3 || !ps || !pe) return null;
  const mid = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const a = mid(items[0]);
  const b = mid(items[2]);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const mainH = Math.abs(dx) > Math.abs(dy);
  const main: Axis = { h: mainH, s: (mainH ? dx : dy) > 0 ? 1 : -1 };
  const p0 = ps.getBoundingClientRect();
  const p1 = pe.getBoundingClientRect();
  const cd = mainH ? p1.top - p0.top : p1.left - p0.left;
  const cross: Axis = { h: !mainH, s: cd > 0 ? 1 : -1 };
  const r = c.getBoundingClientRect();
  return { main, cross, box: { x: r.left, y: r.top, w: r.width, h: r.height } };
}

function AxesOverlay({ m }: { m: AxesM }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const B = m.box;
  const arrow = (a: Axis, color: string, label: string, id: string) => {
    if (a.h) {
      const y = B.y + B.h + 12;
      const [x1, x2] = a.s === 1 ? [B.x, B.x + B.w] : [B.x + B.w, B.x];
      return (
        <g>
          <line x1={x1} y1={y} x2={x2} y2={y} stroke={color} strokeWidth={3} markerEnd={`url(#${id})`} />
          <text x={B.x + B.w / 2} y={y + 18} textAnchor="middle" fontSize={13} fontWeight={700} fill={color} fontFamily="system-ui, sans-serif">
            {label}
          </text>
        </g>
      );
    }
    const x = B.x + B.w + 12;
    const [y1, y2] = a.s === 1 ? [B.y, B.y + B.h] : [B.y + B.h, B.y];
    const cy = B.y + B.h / 2;
    return (
      <g>
        <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={3} markerEnd={`url(#${id})`} />
        <text x={x + 14} y={cy} textAnchor="middle" fontSize={13} fontWeight={700} fill={color} fontFamily="system-ui, sans-serif" transform={`rotate(90 ${x + 14} ${cy})`}>
          {label}
        </text>
      </g>
    );
  };
  return (
    <svg className="fa-overlay" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        {[
          [`${uid}m`, '#c21366'],
          [`${uid}c`, '#1f6fb8'],
        ].map(([id, color]) => (
          <marker key={id} id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={color} />
          </marker>
        ))}
      </defs>
      {arrow(m.main, '#c21366', 'Hauptachse', `${uid}m`)}
      {arrow(m.cross, '#1f6fb8', 'Querachse', `${uid}c`)}
    </svg>
  );
}

export function FlexAxesDemo() {
  const [dir, setDir] = useState<Dir>('row');
  const [wm, setWm] = useState<Wm>('horizontal-tb');
  const [m, setM] = useState<(AxesM & { dir: Dir }) | null>(null);
  const css = `.container {\n  display: flex;\n${wm === 'vertical-rl' ? '  writing-mode: vertical-rl;\n' : ''}  flex-direction: ${dir};\n}`;

  return (
    <MiniPlayground
      title="Wohin laufen die Achsen?"
      task={
        <>
          Stell <code>column</code> ein, dann <code>vertical-rl</code>. Wohin zeigen die Pfeile?
        </>
      }
      onReset={() => {
        setDir('row');
        setWm('horizontal-tb');
      }}
      controls={
        <>
          <Select
            label="flex-direction"
            value={dir}
            options={[
              { value: 'row', label: 'row (Standard)' },
              { value: 'row-reverse', label: 'row-reverse' },
              { value: 'column', label: 'column' },
              { value: 'column-reverse', label: 'column-reverse' },
            ]}
            onChange={setDir}
          />
          <Segmented
            label="writing-mode"
            value={wm}
            options={[
              { value: 'horizontal-tb', label: 'horizontal-tb' },
              { value: 'vertical-rl', label: 'vertical-rl' },
            ]}
            onChange={setWm}
          />
        </>
      }
      result={
        m ? (
          <>
            Die Hauptachse läuft {axisText(m.main)}, die Querachse {axisText(m.cross)}.{' '}
            {m.dir.startsWith('row') ? (
              <>
                <code>row</code> folgt der Textrichtung
              </>
            ) : (
              <>
                <code>column</code> folgt der Richtung, in der Zeilen aufeinander folgen
              </>
            )}
            {m.dir.endsWith('reverse') ? (
              <>
                , <code>-reverse</code> dreht sie um
              </>
            ) : null}
            .
          </>
        ) : (
          WAIT
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <div className="fa-stage">
        <LivePreview
          title="Vorschau: Achsen eines Flex Containers"
          html={A_HTML}
          css={`${A_VISUAL}\n${css.replace('.container', '.c')}`}
          minHeight={100}
          onRender={(doc) => {
            const v = measureAxes(doc);
            if (v) setM({ ...v, dir });
          }}
        />
        {m && <AxesOverlay m={m} />}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. justify-content: Wohin kommt der freie Platz? ---------- */

type Jc = 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly' | 'start' | 'end';
const JCS: Jc[] = ['flex-start', 'flex-end', 'center', 'space-between', 'space-around', 'space-evenly', 'start', 'end'];

// Der Container ist gelb gestreift: Was davon zu sehen ist, ist freier Platz.
const J_VISUAL = `${BASE}
.c{background:repeating-linear-gradient(45deg,#fbd56b 0 4px,#fff6d6 4px 8px)}`;
const J_HTML = `<div class="c"><span class="i">1</span><span class="i">Zwei</span><span class="i">3</span></div>`;

interface JustM {
  free: number;
  /** Abstände von links nach rechts: Rand, zwischen den Items, Rand */
  gaps: number[];
}

function measureJustify(doc: Document): JustM | null {
  const win = doc.defaultView;
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  if (!win || !c || items.length !== 3) return null;
  const box = contentBox(c, win);
  const rs = items.map((el) => el.getBoundingClientRect()).sort((a, b) => a.left - b.left);
  const gaps = [rs[0].left - box.x];
  for (let k = 0; k < rs.length - 1; k++) gaps.push(rs[k + 1].left - rs[k].right);
  gaps.push(box.x + box.w - rs[rs.length - 1].right);
  return { free: box.w - rs.reduce((s, r) => s + r.width, 0), gaps };
}

function justifyText(jc: Jc, reverse: boolean): ReactNode {
  switch (jc) {
    case 'flex-start':
      return reverse ? 'main-start liegt jetzt rechts. Dort stehen auch die Items.' : 'Die Items stehen an main-start, der Platz liegt dahinter.';
    case 'flex-end':
      return reverse ? 'main-end liegt jetzt links. Dort stehen auch die Items.' : 'Die Items stehen an main-end, der Platz liegt davor.';
    case 'start':
      return (
        <>
          <code>start</code> folgt der Schreibrichtung: Die Items stehen links{reverse ? ', auch bei row-reverse' : ''}.
        </>
      );
    case 'end':
      return (
        <>
          <code>end</code> folgt der Schreibrichtung: Die Items stehen rechts{reverse ? ', auch bei row-reverse' : ''}.
        </>
      );
    case 'center':
      return 'Er liegt je zur Hälfte links und rechts.';
    case 'space-between':
      return 'Er liegt nur zwischen den Items, nicht am Rand.';
    case 'space-around':
      return 'Zwischen zwei Items ist doppelt so viel Platz wie am Rand.';
    case 'space-evenly':
      return 'Alle Abstände sind gleich, auch die am Rand.';
  }
}

export function JustifyContentDemo() {
  const [jc, setJc] = useState<Jc>('flex-start');
  const [reverse, setReverse] = useState(false);
  const [m, setM] = useState<(JustM & { jc: Jc; reverse: boolean }) | null>(null);
  const css = `.container {\n  display: flex;\n${reverse ? '  flex-direction: row-reverse;\n' : ''}  justify-content: ${jc};\n}`;

  return (
    <MiniPlayground
      title="Wohin kommt der freie Platz?"
      task={
        <>
          Gelb gestreift ist freier Platz. Teste <code>flex-start</code> und <code>start</code> auch mit <code>row-reverse</code>.
        </>
      }
      onReset={() => {
        setJc('flex-start');
        setReverse(false);
      }}
      controls={
        <>
          <Select label="justify-content" value={jc} options={JCS.map((v) => ({ value: v, label: v }))} onChange={setJc} />
          <Toggle label="flex-direction: row-reverse" checked={reverse} onChange={setReverse} />
        </>
      }
      result={
        m ? (
          <>
            {fmt(m.free)}px sind frei. {justifyText(m.jc, m.reverse)}
          </>
        ) : (
          WAIT
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'Rand links', value: `${fmt(m.gaps[0])}px` },
                { label: 'Zwischen den Items', value: `${fmt(m.gaps[1])}px und ${fmt(m.gaps[2])}px` },
                { label: 'Rand rechts', value: `${fmt(m.gaps[3])}px` },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: justify-content"
        html={J_HTML}
        css={`${J_VISUAL}\n${css.replace('.container', '.c')}`}
        minHeight={52}
        onRender={(doc) => {
          const v = measureJustify(doc);
          if (v) setM({ ...v, jc, reverse });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. align-items und align-self: Spielraum in der Zeile ---------- */

type Ai = 'stretch' | 'flex-start' | 'center' | 'flex-end' | 'baseline';
type As = 'auto' | Ai;
const AIS: { value: Ai; label: string }[] = [
  { value: 'stretch', label: 'stretch (wie normal)' },
  { value: 'flex-start', label: 'flex-start' },
  { value: 'center', label: 'center' },
  { value: 'flex-end', label: 'flex-end' },
  { value: 'baseline', label: 'baseline' },
];

// Drei Items mit verschiedener Schriftgröße bzw. Zeilenzahl, damit sie verschieden hoch sind
const I_VISUAL = `${BASE}
.c{gap:8px}
.i2{font-size:24px;background:#c8efdc;border-color:#3f9a6f}
.i3{font-size:13px}`;
const I_HTML = `<div class="c"><span class="i">Item 1</span><span class="i i2">Item 2</span><span class="i i3">Item 3<br>zwei Zeilen</span></div>`;

interface AlignM {
  line: number;
  slack: number[];
  top: number[];
}

function measureAlign(doc: Document): AlignM | null {
  const win = doc.defaultView;
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  if (!win || !c || items.length !== 3) return null;
  const box = contentBox(c, win);
  const rs = items.map((el) => el.getBoundingClientRect());
  return { line: box.h, slack: rs.map((r) => box.h - r.height), top: rs.map((r) => r.top - box.y) };
}

function alignText(m: AlignM & { ai: Ai; self2: As }): ReactNode {
  if (m.ai === 'baseline' && (m.self2 === 'auto' || m.self2 === 'baseline'))
    return `Die erste Textzeile aller Items steht auf einer Grundlinie. Die Zeile ist ${fmt(m.line)}px hoch.`;
  const full = m.slack.map((s, k) => (near(s, 0) ? k + 1 : 0)).filter(Boolean);
  if (full.length === 3) return 'Alle drei Items sind so hoch wie die Zeile. Keines kann sich bewegen.';
  if (full.length === 0) return `Die Zeile ist ${fmt(m.line)}px hoch. Jedes Item hat Spielraum.`;
  return `${full.length === 1 ? `Item ${full[0]} füllt` : `Die Items ${full.join(' und ')} füllen`} die Zeile ganz aus. Nur ${
    full.length === 1 ? 'die anderen Items haben' : 'das andere Item hat'
  } Spielraum.`;
}

export function AlignItemsDemo() {
  const [ai, setAi] = useState<Ai>('stretch');
  const [self2, setSelf2] = useState<As>('auto');
  const [fixed, setFixed] = useState(false);
  const [m, setM] = useState<(AlignM & { ai: Ai; self2: As }) | null>(null);
  const css =
    `.container {\n  display: flex;\n  align-items: ${ai};\n${fixed ? '  height: 120px;\n' : ''}}` +
    (self2 !== 'auto' ? `\n.item-2 {\n  align-self: ${self2};\n}` : '');

  return (
    <MiniPlayground
      title="Welches Item hat Spielraum?"
      task={
        <>
          Stell <code>center</code> ein, erst ohne, dann mit fester Höhe. Wer bewegt sich?
        </>
      }
      onReset={() => {
        setAi('stretch');
        setSelf2('auto');
        setFixed(false);
      }}
      controls={
        <>
          <Select label="align-items" value={ai} options={AIS} onChange={setAi} />
          <Select
            label="align-self für Item 2"
            value={self2}
            options={[{ value: 'auto', label: 'auto (wie align-items)' }, ...AIS.map((o) => ({ value: o.value as As, label: o.value }))]}
            onChange={setSelf2}
          />
          <Toggle label="height: 120px" checked={fixed} onChange={setFixed} />
        </>
      }
      result={m ? alignText(m) : WAIT}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Höhe der Zeile', value: `${fmt(m.line)}px` },
                  ...m.slack.map((s, k) => ({ label: `Spielraum von Item ${k + 1}`, value: `${fmt(s)}px, davon ${fmt(m.top[k])}px oben` })),
                ]}
              />
              <p>Spielraum ist die Höhe der Zeile minus die Höhe des Items.</p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: align-items und align-self"
        html={I_HTML}
        css={`${I_VISUAL}\n${css.replace('.container', '.c').replace('.item-2', '.i2')}`}
        minHeight={60}
        onRender={(doc) => {
          const v = measureAlign(doc);
          if (v) setM({ ...v, ai, self2 });
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. align-content: nur bei mehreren Zeilen ---------- */

type Ac = 'normal' | 'flex-start' | 'center' | 'flex-end' | 'space-between';
const ACS: Ac[] = ['normal', 'flex-start', 'center', 'flex-end', 'space-between'];

const C_VISUAL = `${BASE}
.c{height:120px}
.i{box-sizing:border-box;width:30%}`;
const C_HTML = `<div class="c"><span class="i">1</span><span class="i">2</span><span class="i">3</span><span class="i">4</span><span class="i">5</span></div>`;

function measureLines(doc: Document): { tops: number[] } | null {
  const win = doc.defaultView;
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  if (!win || !c || items.length !== 5) return null;
  const box = contentBox(c, win);
  const tops: number[] = [];
  for (const el of items) {
    const t = el.getBoundingClientRect().top - box.y;
    if (!tops.some((x) => near(x, t))) tops.push(t);
  }
  return { tops: tops.sort((a, b) => a - b) };
}

export function AlignContentDemo() {
  const [wrap, setWrap] = useState(false);
  const [ac, setAc] = useState<Ac>('center');
  const [m, setM] = useState<{ tops: number[] } | null>(null);
  const css = `.container {\n  display: flex;\n${wrap ? '  flex-wrap: wrap;\n' : ''}  align-content: ${ac};\n  height: 120px;\n}`;

  return (
    <MiniPlayground
      title="Wann wirkt align-content?"
      task={
        <>
          Wechsle die Werte von <code>align-content</code>. Schalte dann <code>flex-wrap</code> ein und wechsle noch einmal.
        </>
      }
      onReset={() => {
        setWrap(false);
        setAc('center');
      }}
      controls={
        <>
          <Toggle label="flex-wrap: wrap" checked={wrap} onChange={setWrap} />
          <Select label="align-content" value={ac} options={ACS.map((v) => ({ value: v, label: v }))} onChange={setAc} />
        </>
      }
      result={
        m
          ? m.tops.length === 1
            ? 'Es gibt nur eine Zeile, und sie ist so hoch wie der Container. align-content hat nichts zu verteilen.'
            : `Es gibt ${m.tops.length} Zeilen. align-content verteilt sie, sie beginnen bei ${m.tops.map((t) => `${fmt(t)}px`).join(' und ')}.`
          : WAIT
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: align-content"
        html={C_HTML}
        css={`${C_VISUAL}\n${css.replace('.container', '.c')}`}
        minHeight={60}
        onRender={(doc) => {
          const v = measureLines(doc);
          if (v) setM(v);
        }}
      />
    </MiniPlayground>
  );
}

/* ---------- 5. auto-Margins: Vorrang vor justify-content ---------- */

type AutoM = 'none' | 'inline' | 'top' | 'all';
const AUTO: Record<AutoM, { label: string; decl: string }> = {
  none: { label: 'keine auto-Margin', decl: '' },
  inline: { label: 'margin-inline-start: auto', decl: 'margin-inline-start: auto;' },
  top: { label: 'margin-top: auto', decl: 'margin-top: auto;' },
  all: { label: 'margin: auto', decl: 'margin: auto;' },
};

const M_VISUAL = `${BASE}
.c{gap:8px;height:70px}
.login{background:#fde7c8;border-color:#c98a2e}`;
const M_HTML = `<nav class="c"><span class="i">Logo</span><span class="i">Blog</span><span class="i login">Login</span></nav>`;

interface MarginM {
  lead: number;
  ml: number;
  mt: number;
}

function measureMargins(doc: Document): MarginM | null {
  const win = doc.defaultView;
  const c = doc.querySelector('.c');
  const logo = doc.querySelector('.i');
  const login = doc.querySelector('.login');
  if (!win || !c || !logo || !login) return null;
  const cs = win.getComputedStyle(login);
  return { lead: logo.getBoundingClientRect().left - contentBox(c, win).x, ml: px(cs.marginLeft), mt: px(cs.marginTop) };
}

function marginText(m: MarginM & { auto: AutoM; center: boolean }): string {
  if (m.auto === 'inline')
    return `Die auto-Margin nimmt den ganzen freien Platz: ${fmt(m.ml)}px vor Login. Für justify-content bleibt nichts übrig.`;
  if (m.auto === 'all') return 'Die auto-Margins teilen sich den freien Platz rund um Login. Für justify-content bleibt nichts übrig.';
  const main = m.center ? 'justify-content zentriert die drei Items als Gruppe' : 'Der freie Platz bleibt hinter Login';
  if (m.auto === 'top') return `Diese auto-Margin wirkt nur senkrecht: Login rutscht nach unten. ${main}.`;
  return `Ohne auto-Margin gilt: ${main}.`;
}

export function AutoMarginDemo() {
  const [auto, setAuto] = useState<AutoM>('inline');
  const [center, setCenter] = useState(true);
  const [m, setM] = useState<(MarginM & { auto: AutoM; center: boolean }) | null>(null);
  const css =
    `.bar {\n  display: flex;\n${center ? '  justify-content: center;\n' : ''}}` +
    (auto !== 'none' ? `\n.login {\n  ${AUTO[auto].decl}\n}` : '');

  return (
    <MiniPlayground
      title="auto-Margin oder justify-content?"
      task="Beide wollen den freien Platz. Nimm die auto-Margin weg und schau, was sich ändert."
      onReset={() => {
        setAuto('inline');
        setCenter(true);
      }}
      controls={
        <>
          <Select
            label="Login bekommt"
            value={auto}
            options={(Object.keys(AUTO) as AutoM[]).map((v) => ({ value: v, label: AUTO[v].label }))}
            onChange={setAuto}
          />
          <Toggle label="justify-content: center" checked={center} onChange={setCenter} />
        </>
      }
      result={m ? marginText(m) : WAIT}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'Platz vor Logo', value: `${fmt(m.lead)}px` },
                { label: 'margin-left von Login', value: `${fmt(m.ml)}px` },
                { label: 'margin-top von Login', value: `${fmt(m.mt)}px` },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: auto-Margins"
        html={M_HTML}
        css={`${M_VISUAL}\n${css.replace('.bar', '.c')}`}
        minHeight={60}
        onRender={(doc) => {
          const v = measureMargins(doc);
          if (v) setM({ ...v, auto, center });
        }}
      />
    </MiniPlayground>
  );
}
