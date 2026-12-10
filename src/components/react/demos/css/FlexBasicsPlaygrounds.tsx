'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/flex-axis.css';

/*
 * Fünf kleine Playgrounds für css/flexbox-grundlagen. Jeder zeigt genau eine Aussage aus seinem Abschnitt.
 * Alle Werte misst der Browser in der Vorschau (getBoundingClientRect, getComputedStyle des iframe-Fensters).
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
const px = (v: string) => parseFloat(v) || 0;

// Nur zur Darstellung, steht nicht im gezeigten Code
const BASE = `body{padding:8px}
.c{border:2px dashed #b9a5c4;background:#faf7fb}
.i{padding:4px 10px;border:2px solid #4f8fcf;border-radius:6px;background:#bfe0ff;color:#1e1226;font:600 15px/1.3 system-ui,sans-serif}`;

/** Messwerte gehören nur zur Vorschau, aus der sie stammen. Alte Werte zu neuem Code werden nicht gezeigt. */
function useMeasure<T>(measure: (doc: Document, win: Window) => T | null, css: string, html: string) {
  const [m, setM] = useState<{ css: string; html: string; v: T } | null>(null);
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      if (!win) return;
      const v = measure(doc, win);
      if (v === null) return;
      setM({ css: doc.getElementById('pg-css')?.textContent ?? '', html: doc.body.innerHTML, v });
    },
    [measure],
  );
  const fresh = m && m.css === css && m.html === html ? m.v : null;
  return { onRender, fresh };
}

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

function Mini({ children }: { children: ReactNode }) {
  return <div className="fa-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Wohin laufen die Achsen?                                                                */
/* ------------------------------------------------------------------------------------------ */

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

const axisText = (a: Axis) =>
  a.h ? (a.s === 1 ? '→ nach rechts' : '← nach links') : a.s === 1 ? '↓ nach unten' : '↑ nach oben';
const sameAxis = (a: Axis, b: Axis) => a.h === b.h && a.s === b.s;

/** Erwartung laut Spezifikation (ltr): row folgt der Inline-Richtung, column der Block-Richtung */
function modelAxes(dir: Dir, wm: Wm): { main: Axis; cross: Axis } {
  const inline: Axis = wm === 'horizontal-tb' ? { h: true, s: 1 } : { h: false, s: 1 };
  const block: Axis = wm === 'horizontal-tb' ? { h: false, s: 1 } : { h: true, s: -1 };
  const isRow = dir.startsWith('row');
  const base = isRow ? inline : block;
  const main: Axis = dir.endsWith('reverse') ? { h: base.h, s: base.s === 1 ? -1 : 1 } : base;
  return { main, cross: isRow ? block : inline };
}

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

export function FlexAxesPlayground() {
  const [dir, setDir] = useState<Dir>('row');
  const [wm, setWm] = useState<Wm>('horizontal-tb');
  const css = `.container {\n  display: flex;\n${wm === 'vertical-rl' ? '  writing-mode: vertical-rl;\n' : ''}  flex-direction: ${dir};\n}`;
  const fullCss = `${A_VISUAL}\n${css.replace('.container', '.c')}`;
  const { onRender, fresh } = useMeasure(measureAxes, fullCss, A_HTML);
  const model = modelAxes(dir, wm);
  const ok = fresh && sameAxis(fresh.main, model.main) && sameAxis(fresh.cross, model.cross);

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Hauptachse', value: axisText(fresh.main) },
        { label: 'Querachse', value: axisText(fresh.cross) },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Wohin laufen die Achsen?"
        task={
          <p>
            Stell <code>column</code> ein, dann <code>vertical-rl</code>. Wohin zeigen die Pfeile?
          </p>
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
        preview={
          <div className="fa-stage">
            <LivePreview title="Vorschau: Achsen eines Flex Containers" html={A_HTML} css={fullCss} minHeight={100} onRender={onRender} />
            {fresh && <AxesOverlay m={fresh} />}
          </div>
        }
        computed={computed}
        result={
          fresh ? (
            <>
              <p>
                {dir.startsWith('row') ? 'row folgt der Inline-Richtung' : 'column folgt der Block-Richtung'}
                {dir.endsWith('reverse') ? ', -reverse dreht sie um' : ''}.
              </p>
              {!ok && (
                <p className="fa-warn" role="status">
                  Erwartet laut Spezifikation: Hauptachse {axisText(model.main)}, Querachse {axisText(model.cross)}.
                </p>
              )}
            </>
          ) : null
        }
        code={[{ lang: 'css', code: css }]}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. justify-content: Wohin kommt der freie Platz?                                           */
/* ------------------------------------------------------------------------------------------ */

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

function measureJustify(doc: Document, win: Window): JustM | null {
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  if (!c || items.length !== 3) return null;
  const box = contentBox(c, win);
  const rs = items.map((el) => el.getBoundingClientRect()).sort((a, b) => a.left - b.left);
  const gaps = [rs[0].left - box.x];
  for (let k = 0; k < rs.length - 1; k++) gaps.push(rs[k + 1].left - rs[k].right);
  gaps.push(box.x + box.w - rs[rs.length - 1].right);
  return { free: box.w - rs.reduce((s, r) => s + r.width, 0), gaps };
}

/** Erwartete Abstände von links nach rechts (ltr, eine Zeile, drei Items) */
function expectedGaps(jc: Jc, free: number, reverse: boolean): number[] {
  const f = free;
  let mainOrder: number[];
  switch (jc) {
    case 'start':
      return [0, 0, 0, f];
    case 'end':
      return [f, 0, 0, 0];
    case 'flex-start':
      mainOrder = [0, 0, 0, f];
      break;
    case 'flex-end':
      mainOrder = [f, 0, 0, 0];
      break;
    case 'center':
      mainOrder = [f / 2, 0, 0, f / 2];
      break;
    case 'space-between':
      mainOrder = [0, f / 2, f / 2, 0];
      break;
    case 'space-around':
      mainOrder = [f / 6, f / 3, f / 3, f / 6];
      break;
    case 'space-evenly':
      mainOrder = [f / 4, f / 4, f / 4, f / 4];
      break;
  }
  return reverse ? [...mainOrder].reverse() : mainOrder;
}

export function JustifyContentPlayground() {
  const [jc, setJc] = useState<Jc>('flex-start');
  const [reverse, setReverse] = useState(false);
  const css = `.container {\n  display: flex;\n${reverse ? '  flex-direction: row-reverse;\n' : ''}  justify-content: ${jc};\n}`;
  const fullCss = `${J_VISUAL}\n${css.replace('.container', '.c')}`;
  const { onRender, fresh } = useMeasure(measureJustify, fullCss, J_HTML);
  const exp = fresh ? expectedGaps(jc, fresh.free, reverse) : [];
  const ok = fresh ? fresh.gaps.every((g, k) => near(g, exp[k])) : true;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Freier Platz', value: `${fmt(fresh.free)}px` },
        { label: 'Verteilt, links → rechts', value: fresh.gaps.map(fmt).join(' · ') },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Wohin kommt der freie Platz?"
        task={
          <p>
            Gelb gestreift ist freier Platz. Teste auch <code>row-reverse</code> mit <code>flex-start</code> und <code>start</code>.
          </p>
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
        preview={<LivePreview title="Vorschau: justify-content" html={J_HTML} css={fullCss} minHeight={60} onRender={onRender} />}
        computed={computed}
        result={
          fresh && (reverse || !ok) ? (
            <>
              {reverse && (
                <p>
                  Mit <code>row-reverse</code> liegt main-start rechts. <code>flex-start</code>/<code>flex-end</code> drehen sich mit,{' '}
                  <code>start</code>/<code>end</code> folgen der Schreibrichtung.
                </p>
              )}
              {!ok && (
                <p className="fa-warn" role="status">
                  Erwartet laut Spezifikation: {exp.map(fmt).join(' · ')} px.
                </p>
              )}
            </>
          ) : null
        }
        code={[{ lang: 'css', code: css }]}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. align-items und align-self: Spielraum in der Zeile                                      */
/* ------------------------------------------------------------------------------------------ */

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

function measureAlign(doc: Document, win: Window): AlignM | null {
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  if (!c || items.length !== 3) return null;
  const box = contentBox(c, win);
  const rs = items.map((el) => el.getBoundingClientRect());
  return { line: box.h, slack: rs.map((r) => box.h - r.height), top: rs.map((r) => r.top - box.y) };
}

export function AlignItemsPlayground() {
  const [ai, setAi] = useState<Ai>('stretch');
  const [self2, setSelf2] = useState<As>('auto');
  const [fixed, setFixed] = useState(false);
  const css =
    `.container {\n  display: flex;\n  align-items: ${ai};\n${fixed ? '  height: 140px;\n' : ''}}` +
    (self2 !== 'auto' ? `\n.item-2 {\n  align-self: ${self2};\n}` : '');
  const fullCss = `${I_VISUAL}\n${css.replace('.container', '.c').replace('.item-2', '.i2')}`;
  const { onRender, fresh } = useMeasure(measureAlign, fullCss, I_HTML);
  const list = (a: number[]) => a.map((v, k) => `${k + 1}: ${fmt(v)}`).join(' · ');

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Höhe der Zeile', value: `${fmt(fresh.line)}px` },
        { label: 'Spielraum je Item', value: list(fresh.slack) },
        { label: 'Abstand oben je Item', value: list(fresh.top) },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Spielraum in der Zeile"
        task={
          <p>
            Stell <code>center</code> ein, erst ohne, dann mit fester Höhe. Wer bewegt sich?
          </p>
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
            <Toggle label="height: 140px" checked={fixed} onChange={setFixed} />
          </>
        }
        preview={<LivePreview title="Vorschau: align-items und align-self" html={I_HTML} css={fullCss} minHeight={60} onRender={onRender} />}
        computed={computed}
        code={[{ lang: 'css', code: css }]}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. align-content: nur bei mehreren Zeilen                                                  */
/* ------------------------------------------------------------------------------------------ */

type Ac = 'normal' | 'flex-start' | 'center' | 'flex-end' | 'space-between';
const ACS: Ac[] = ['normal', 'flex-start', 'center', 'flex-end', 'space-between'];

const C_VISUAL = `${BASE}
.c{height:120px}
.i{box-sizing:border-box;width:30%}`;
const C_HTML = `<div class="c"><span class="i">1</span><span class="i">2</span><span class="i">3</span><span class="i">4</span><span class="i">5</span></div>`;

function measureLines(doc: Document, win: Window): { tops: number[] } | null {
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  if (!c || items.length !== 5) return null;
  const box = contentBox(c, win);
  const tops: number[] = [];
  for (const el of items) {
    const t = el.getBoundingClientRect().top - box.y;
    if (!tops.some((x) => near(x, t))) tops.push(t);
  }
  return { tops: tops.sort((a, b) => a - b) };
}

export function AlignContentPlayground() {
  const [wrap, setWrap] = useState(false);
  const [ac, setAc] = useState<Ac>('center');
  const css = `.container {\n  display: flex;\n${wrap ? '  flex-wrap: wrap;\n' : ''}  align-content: ${ac};\n  height: 120px;\n}`;
  const fullCss = `${C_VISUAL}\n${css.replace('.container', '.c')}`;
  const { onRender, fresh } = useMeasure(measureLines, fullCss, C_HTML);
  const single = fresh ? fresh.tops.length === 1 : false;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Flex-Zeilen', value: String(fresh.tops.length) },
        { label: 'Zeilen beginnen bei', value: `${fresh.tops.map(fmt).join(' · ')}px` },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Wann wirkt align-content?"
        task={<p>Wechsle die Werte von align-content. Schalte dann flex-wrap ein.</p>}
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
        preview={<LivePreview title="Vorschau: align-content" html={C_HTML} css={fullCss} minHeight={60} onRender={onRender} />}
        computed={computed}
        result={
          fresh ? (
            <p>
              {single
                ? 'Eine Zeile, so hoch wie der Container: align-content hat nichts zu verteilen.'
                : 'Mehrere Zeilen: align-content verteilt sie in der Querachse.'}
            </p>
          ) : null
        }
        code={[{ lang: 'css', code: css }]}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 5. auto-Margins: Vorrang vor justify-content                                               */
/* ------------------------------------------------------------------------------------------ */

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
  free: number;
}

function measureMargins(doc: Document, win: Window): MarginM | null {
  const c = doc.querySelector('.c');
  const items = Array.from(doc.querySelectorAll('.i'));
  const login = doc.querySelector('.login');
  if (!c || items.length !== 3 || !login) return null;
  const box = contentBox(c, win);
  const cs = win.getComputedStyle(login);
  const widths = items.reduce((s, el) => s + el.getBoundingClientRect().width, 0);
  const gap = px(win.getComputedStyle(c).columnGap);
  return {
    lead: items[0].getBoundingClientRect().left - box.x,
    ml: px(cs.marginLeft),
    mt: px(cs.marginTop),
    free: box.w - widths - 2 * gap,
  };
}

export function AutoMarginPlayground() {
  const [auto, setAuto] = useState<AutoM>('inline');
  const [center, setCenter] = useState(true);
  const css =
    `.bar {\n  display: flex;\n${center ? '  justify-content: center;\n' : ''}}` +
    (auto !== 'none' ? `\n.login {\n  ${AUTO[auto].decl}\n}` : '');
  const fullCss = `${M_VISUAL}\n${css.replace('.bar', '.c')}`;
  const { onRender, fresh } = useMeasure(measureMargins, fullCss, M_HTML);
  const mainAuto = auto === 'inline' || auto === 'all';
  const expLead = fresh ? (mainAuto ? 0 : center ? fresh.free / 2 : 0) : 0;
  const ok = fresh ? near(fresh.lead, expLead) : true;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Platz vor Logo', value: `${fmt(fresh.lead)}px` },
        { label: 'Margin von Login', value: `links ${fmt(fresh.ml)}px · oben ${fmt(fresh.mt)}px` },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="auto-Margin oder justify-content?"
        task={<p>Wer bekommt den freien Platz: die auto-Margin oder justify-content?</p>}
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
        preview={<LivePreview title="Vorschau: auto-Margins" html={M_HTML} css={fullCss} minHeight={60} onRender={onRender} />}
        computed={computed}
        result={
          fresh && !ok ? (
            <p className="fa-warn" role="status">
              Erwartet laut Spezifikation: {fmt(expLead)}px vor Logo.
            </p>
          ) : null
        }
        code={[{ lang: 'css', code: css }]}
      />
    </Mini>
  );
}
