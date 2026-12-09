'use client';

import { useCallback, useState } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/anchor-positioning.css';

/* ------------------------------------------------------------------------------------------ */
/* Gemeinsame Helfer                                                                          */
/* ------------------------------------------------------------------------------------------ */

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Rechteck relativ zur Innenkante (padding box) des Containing Blocks. Knoten aus dem iframe: kein instanceof. */
function rectIn(el: Element, cb: Element): Box {
  const r = el.getBoundingClientRect();
  const c = cb.getBoundingClientRect();
  return { x: r.left - c.left - cb.clientLeft, y: r.top - c.top - cb.clientTop, w: r.width, h: r.height };
}
const near = (a: number, b: number) => Math.abs(a - b) <= 1;
const px = (n: number) => `${Math.round(n)}px`;
const boxText = (b: Box) => `x ${Math.round(b.x)}, y ${Math.round(b.y)}, ${Math.round(b.w)} × ${Math.round(b.h)}`;

/** Gestaltung der Vorschau. Nur Optik: Größen, die für das Ergebnis zählen, stehen im gezeigten Code. */
const VISUAL = `.stage{position:relative;display:flow-root;height:190px;border:1px solid #d9cde0;border-radius:8px;background:#faf7fb}
.anchor,.a1,.a2{box-sizing:border-box;display:grid;place-items:center;border:2px solid #2f5fb3;border-radius:6px;background:#e3ebfa;color:#1e2f5c;font:600 13px/1 system-ui,sans-serif}
button.a1{padding:0;cursor:pointer}
.box{box-sizing:border-box;display:grid;place-items:center;border-radius:6px;background:#c21366;color:#fff;font:600 13px/1 system-ui,sans-serif}
[popover].box{padding:0;border:0}`;

/* ------------------------------------------------------------------------------------------ */
/* 1. position-area: das 3×3-Raster                                                           */
/* ------------------------------------------------------------------------------------------ */

type Row = 'top' | 'span-top' | 'center' | 'span-bottom' | 'bottom' | 'span-all';
type Col = 'left' | 'span-left' | 'center' | 'span-right' | 'right' | 'span-all';
type Width = 'small' | 'wide' | 'anchor';

const TRACKS: Record<string, number[]> = {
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

type Align = 'start' | 'end' | 'center' | 'anchor-center';
const ALIGN_TEXT: Record<Align, string> = {
  start: 'start (zur Seite ohne Angabe)',
  end: 'end (zur Seite ohne Angabe)',
  center: 'center',
  'anchor-center': 'anchor-center (mittig über dem Anker)',
};

/** CSS Anchor Positioning § 4.1: Standardausrichtung je Achse aus den gewählten Spuren */
function alignFor(t: number[]): Align {
  if (t.length === 3) return 'anchor-center';
  if (t.length === 1 && t[0] === 1) return 'center';
  return t.includes(0) ? 'end' : 'start';
}

/** Ein Achsen-Ergebnis laut Spezifikation: Bereich aus den Rasterlinien, Ausrichtung, ggf. Verschieben in den Containing Block */
function axis(lines: number[], t: number[], size: number, aStart: number, aEnd: number, cb: number) {
  const start = lines[Math.min(...t)];
  const end = lines[Math.max(...t) + 1];
  const al = alignFor(t);
  let pos =
    al === 'start' ? start : al === 'end' ? end - size : al === 'center' ? (start + end - size) / 2 : (aStart + aEnd - size) / 2;
  let shifted = false;
  if ((pos < start - 0.5 || pos + size > end + 0.5) && size <= cb) {
    const clamped = Math.min(Math.max(pos, 0), cb - size);
    shifted = Math.abs(clamped - pos) > 0.5;
    pos = clamped;
  }
  return { start, end, al, pos, shifted };
}

const WIDTHS: Record<Width, { label: string; css: string }> = {
  small: { label: '64px', css: '64px' },
  wide: { label: '150px', css: '150px' },
  anchor: { label: 'anchor-size(width)', css: 'anchor-size(width)' },
};

const AREA_HTML = `<div class="stage">
  <div class="anchor">Anker</div>
  <div class="region" aria-hidden="true"></div>
  <div class="gl gl-v gl-v1"></div><div class="gl gl-v gl-v2"></div>
  <div class="gl gl-h gl-h1"></div><div class="gl gl-h gl-h2"></div>
  <div class="box">Box</div>
</div>`;
const AREA_SHOWN_HTML = `<div class="stage">
  <div class="anchor">Anker</div>
  <div class="box">Box</div>
</div>`;

function areaCss(row: Row, col: Col, width: Width) {
  return `.stage {
  position: relative; /* Containing Block */
  height: 190px;
}
.anchor {
  anchor-name: --anker;
  width: 80px;
  height: 36px;
  margin: 70px 0 0 30%;
}
.box {
  position: absolute;
  position-anchor: --anker;
  position-area: ${row} ${col};
  width: ${WIDTHS[width].css};
  height: 30px;
}`;
}

/** Hilfslinien und Bereich: selbst per Anchor Positioning gezeichnet */
const AREA_HELPERS = (row: Row, col: Col) => `.gl{position:absolute;position-anchor:--anker;pointer-events:none}
.gl-v{top:0;bottom:0;width:0;border-left:1px dashed #8d7a99}.gl-v1{left:anchor(left)}.gl-v2{left:anchor(right)}
.gl-h{left:0;right:0;height:0;border-top:1px dashed #8d7a99}.gl-h1{top:anchor(top)}.gl-h2{top:anchor(bottom)}
.region{position:absolute;position-anchor:--anker;position-area:${row} ${col};place-self:stretch;background:rgba(194,19,102,.09);outline:1.5px dashed #c21366;outline-offset:-1.5px}`;

interface AreaMeasured {
  css: string;
  area: string;
  anchor: Box;
  box: Box;
  region: Box;
  cbW: number;
  cbH: number;
}

const ROWS: Row[] = ['top', 'span-top', 'center', 'span-bottom', 'bottom', 'span-all'];
const COLS: Col[] = ['left', 'span-left', 'center', 'span-right', 'right', 'span-all'];

export function PositionAreaPlayground() {
  const [row, setRow] = useState<Row>('bottom');
  const [col, setCol] = useState<Col>('span-right');
  const [width, setWidth] = useState<Width>('small');
  const [m, setM] = useState<AreaMeasured | null>(null);

  const css = areaCss(row, col, width);
  const fullCss = `${VISUAL}\n${AREA_HELPERS(row, col)}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const stage = doc.querySelector('.stage');
    const a = doc.querySelector('.anchor');
    const b = doc.querySelector('.box');
    const reg = doc.querySelector('.region');
    if (!win || !stage || !a || !b || !reg) return;
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      area: win.getComputedStyle(b).getPropertyValue('position-area'),
      anchor: rectIn(a, stage),
      box: rectIn(b, stage),
      region: rectIn(reg, stage),
      cbW: stage.clientWidth,
      cbH: stage.clientHeight,
    });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  let model: { x: ReturnType<typeof axis>; y: ReturnType<typeof axis> } | null = null;
  if (fresh) {
    const A = fresh.anchor;
    model = {
      x: axis([0, A.x, A.x + A.w, fresh.cbW], TRACKS[col], fresh.box.w, A.x, A.x + A.w, fresh.cbW),
      y: axis([0, A.y, A.y + A.h, fresh.cbH], TRACKS[row], fresh.box.h, A.y, A.y + A.h, fresh.cbH),
    };
  }
  const regionOk =
    fresh && model
      ? near(fresh.region.x, model.x.start) &&
        near(fresh.region.x + fresh.region.w, model.x.end) &&
        near(fresh.region.y, model.y.start) &&
        near(fresh.region.y + fresh.region.h, model.y.end)
      : true;
  const boxOk = fresh && model ? near(fresh.box.x, model.x.pos) && near(fresh.box.y, model.y.pos) : true;
  const widthOk = !fresh || width !== 'anchor' || near(fresh.box.w, fresh.anchor.w);

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'position-area (berechnet)', value: fresh.area, hint: 'so serialisiert der Browser den Wert' },
        { label: 'Anker', value: boxText(fresh.anchor) },
        { label: 'Bereich im Raster', value: boxText(fresh.region), hint: 'gemessen am gestrichelten Feld' },
        { label: 'Box', value: boxText(fresh.box), hint: 'Koordinaten im Containing Block' },
      ]
    : [];

  return (
    <Playground
      title="position-area: Platz im Raster"
      task={
        <p>
          Wähle Zeile und Spalte. Die gestrichelten Linien sind die Kanten des Ankers, zusammen mit den Rändern des
          Containing Blocks ergeben sie das 3×3-Raster. Das rosa Feld ist der gewählte Bereich. Probier{' '}
          <code>span-all</code> und die breite Box.
        </p>
      }
      onReset={() => {
        setRow('bottom');
        setCol('span-right');
        setWidth('small');
      }}
      controls={
        <>
          <Select label="Zeile" value={row} options={ROWS.map((v) => ({ value: v, label: v }))} onChange={setRow} />
          <Select label="Spalte" value={col} options={COLS.map((v) => ({ value: v, label: v }))} onChange={setCol} />
          <Segmented
            label="Breite der Box"
            value={width}
            options={(Object.keys(WIDTHS) as Width[]).map((v) => ({ value: v, label: WIDTHS[v].label }))}
            onChange={setWidth}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: position-area" html={AREA_HTML} css={fullCss} minHeight={222} onRender={onRender} />}
      computed={computed}
      result={
        fresh && model ? (
          <>
            <p className="anc-verdict">
              <strong>
                Waagerecht: {ALIGN_TEXT[model.x.al]}. Senkrecht: {ALIGN_TEXT[model.y.al]}.
              </strong>{' '}
              {width === 'anchor' && widthOk && (
                <>
                  Die Box ist mit <code>anchor-size(width)</code> genau {px(fresh.box.w)} breit, so breit wie der Anker.{' '}
                </>
              )}
              {model.x.shifted || model.y.shifted
                ? 'Die Box passt nicht in ihren Bereich. Der Browser schiebt sie so weit, dass sie im Containing Block bleibt, und nimmt dafür in Kauf, dass sie den Anker überdeckt.'
                : fresh.box.w > model.x.end - model.x.start + 0.5 || fresh.box.h > model.y.end - model.y.start + 0.5
                  ? 'Die Box ist größer als ihr Bereich und steht über. Sie bleibt aber im Containing Block, deshalb schiebt der Browser sie nicht.'
                  : 'Die Box liegt vollständig in ihrem Bereich.'}
            </p>
            {(!regionOk || !boxOk || !widthOk) && (
              <p className="anc-warn" role="status">
                Nachgerechnet nach CSS Anchor Positioning (Raster aus Anker- und Containing-Block-Kanten, Ausrichtung nach
                § 4.1) erwartet: Bereich x {Math.round(model.x.start)}–{Math.round(model.x.end)}, y{' '}
                {Math.round(model.y.start)}–{Math.round(model.y.end)}, Box bei x {Math.round(model.x.pos)}, y{' '}
                {Math.round(model.y.pos)}. Dein Browser misst etwas anderes. Maßgeblich ist, was er misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: AREA_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen mit <code>getBoundingClientRect()</code> und <code>getComputedStyle()</code> in der Vorschau. Die
          Hilfslinien und das rosa Feld zeichnet der Browser selbst: Es sind weitere Elemente mit{' '}
          <code>left: anchor(left)</code> bzw. derselben <code>position-area</code> und <code>place-self: stretch</code>.
          Die Demo rechnet Bereich und Position zusätzlich selbst nach und meldet Abweichungen.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ausweichpositionen: position-try-fallbacks                                              */
/* ------------------------------------------------------------------------------------------ */

type Fb = 'none' | 'flip-block' | 'flips' | 'named' | 'areas';
type Order = 'normal' | 'most-height';
type Size = 'wide' | 'narrow';

interface Opt {
  label: string;
  row: Row;
  col: Col;
}
const BASE: Opt = { label: 'Basis: bottom span-right', row: 'bottom', col: 'span-right' };

const FALLBACKS: Record<Fb, { label: string; value: string; extra?: string; opts: Opt[] }> = {
  none: { label: 'none', value: 'none', opts: [] },
  'flip-block': {
    label: 'flip-block',
    value: 'flip-block',
    opts: [{ label: 'flip-block', row: 'top', col: 'span-right' }],
  },
  flips: {
    label: 'flip-block, flip-inline, beide',
    value: 'flip-block, flip-inline, flip-block flip-inline',
    opts: [
      { label: 'flip-block', row: 'top', col: 'span-right' },
      { label: 'flip-inline', row: 'bottom', col: 'span-left' },
      { label: 'flip-block flip-inline', row: 'top', col: 'span-left' },
    ],
  },
  named: {
    label: '@position-try --links',
    value: '--links',
    extra: `@position-try --links {
  position-area: left;
}`,
    opts: [{ label: '--links', row: 'span-all', col: 'left' }],
  },
  areas: {
    label: 'drei position-area-Werte',
    value: 'top span-right, bottom span-left, top span-left',
    opts: [
      { label: 'top span-right', row: 'top', col: 'span-right' },
      { label: 'bottom span-left', row: 'bottom', col: 'span-left' },
      { label: 'top span-left', row: 'top', col: 'span-left' },
    ],
  },
};

const BOX_W = 130;
const BOX_H = 56;
const ANCHOR_W = 70;
const ANCHOR_H = 32;
const STAGE_H = 190;

/** Gleiche Werte gleich schreiben: span-all weglassen, Wörter sortieren (der Browser serialisiert anders als wir) */
const areaKey = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .filter((w) => w && w !== 'span-all')
    .sort()
    .join(' ');

function fbCss(fb: Fb, order: Order, noOverflow: boolean, size: Size) {
  const f = FALLBACKS[fb];
  const lines = [
    `.stage {
  position: relative; /* Containing Block */
  width: ${size === 'wide' ? '100%' : '190px'};
  height: ${STAGE_H}px;
}
.anchor {
  anchor-name: --anker;
  width: ${ANCHOR_W}px;
  height: ${ANCHOR_H}px;
}
.box {
  position: absolute;
  position-anchor: --anker;
  position-area: bottom span-right;
  position-try-fallbacks: ${f.value};${order === 'most-height' ? '\n  position-try-order: most-height;' : ''}${noOverflow ? '\n  position-visibility: no-overflow;' : ''}
  width: ${BOX_W}px;
  height: ${BOX_H}px;
}`,
  ];
  if (f.extra) lines.push(f.extra);
  return lines.join('\n\n');
}

const fbHtml = (x: number, y: number) =>
  `<div class="stage">\n  <div class="anchor" style="margin-left: calc((100% - ${ANCHOR_W}px) * ${x / 100}); margin-top: calc(${STAGE_H - ANCHOR_H}px * ${y / 100})">Anker</div>\n  <div class="box">Menü</div>\n</div>`;

interface FbMeasured {
  css: string;
  html: string;
  area: string;
  anchor: Box;
  box: Box;
  cbW: number;
  cbH: number;
  visible: boolean;
}

export function FallbackPlayground() {
  const [size, setSize] = useState<Size>('wide');
  const [x, setX] = useState(20);
  const [y, setY] = useState(85);
  const [fb, setFb] = useState<Fb>('flip-block');
  const [order, setOrder] = useState<Order>('normal');
  const [noOverflow, setNoOverflow] = useState(false);
  const [m, setM] = useState<FbMeasured | null>(null);

  const css = fbCss(fb, order, noOverflow, size);
  const fullCss = `${VISUAL}\n${css}`;
  const html = fbHtml(x, y);

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const stage = doc.querySelector('.stage');
    const a = doc.querySelector('.anchor');
    const b = doc.querySelector('.box');
    if (!win || !stage || !a || !b) return;
    const r = b.getBoundingClientRect();
    // position-visibility versteckt die Box, ohne dass sich visibility im berechneten Wert zeigt:
    // Treffertest in der Mitte der Box
    const hit = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      html: doc.body.innerHTML,
      area: win.getComputedStyle(b).getPropertyValue('position-area'),
      anchor: rectIn(a, stage),
      box: rectIn(b, stage),
      cbW: stage.clientWidth,
      cbH: stage.clientHeight,
      visible: hit === b,
    });
  }, []);

  const fresh = m && m.css === fullCss && m.html === html ? m : null;
  const options = [BASE, ...FALLBACKS[fb].opts];

  let rows: { opt: Opt; w: number; h: number; fits: boolean }[] = [];
  let expected: Opt | null = null;
  let measuredOpt: Opt | null = null;
  if (fresh) {
    const A = fresh.anchor;
    const xs = [0, A.x, A.x + A.w, fresh.cbW];
    const ys = [0, A.y, A.y + A.h, fresh.cbH];
    rows = options.map((opt) => {
      const tc = TRACKS[opt.col];
      const tr = TRACKS[opt.row];
      const w = xs[Math.max(...tc) + 1] - xs[Math.min(...tc)];
      const h = ys[Math.max(...tr) + 1] - ys[Math.min(...tr)];
      return { opt, w, h, fits: BOX_W <= w + 0.5 && BOX_H <= h + 0.5 };
    });
    // position-try-order: stabil nach verfügbarer Höhe sortieren, die Basis zählt mit
    const ordered = order === 'most-height' ? [...rows].sort((p, q) => q.h - p.h) : rows;
    expected = (ordered.find((r) => r.fits) ?? rows[0]).opt;
    measuredOpt = options.find((o) => areaKey(`${o.row} ${o.col}`) === areaKey(fresh.area)) ?? null;
  }
  const noneFits = rows.length > 0 && !rows.some((r) => r.fits);
  const expectVisible = !(noOverflow && noneFits);
  const mismatch = fresh && expected && (measuredOpt !== expected || fresh.visible !== expectVisible);

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'position-area (berechnet)', value: fresh.area, hint: 'zeigt die gewählte Option' },
        { label: 'Gewählte Option', value: measuredOpt ? measuredOpt.label : 'nicht erkannt' },
        { label: 'Box', value: boxText(fresh.box) },
        { label: 'Box sichtbar', value: fresh.visible ? 'ja' : 'nein', hint: 'Treffertest in der Mitte der Box' },
      ]
    : [];

  return (
    <Playground
      title="Welche Ausweichposition?"
      task={
        <p>
          Das Menü soll unter den Anker. Schieb den Anker an die Ränder und wechsle die Containerbreite. Der Browser
          probiert die Optionen der Reihe nach und nimmt die erste, in der das Menü nicht übersteht.
        </p>
      }
      onReset={() => {
        setSize('wide');
        setX(20);
        setY(85);
        setFb('flip-block');
        setOrder('normal');
        setNoOverflow(false);
      }}
      controls={
        <>
          <Segmented
            label="Container"
            value={size}
            options={[
              { value: 'wide', label: 'breit' },
              { value: 'narrow', label: '190px' },
            ]}
            onChange={setSize}
          />
          <Slider label="Anker waagerecht" value={x} min={0} max={100} step={5} unit="%" onChange={setX} />
          <Slider label="Anker senkrecht" value={y} min={0} max={100} step={5} unit="%" onChange={setY} />
          <Select
            label="position-try-fallbacks"
            value={fb}
            options={(Object.keys(FALLBACKS) as Fb[]).map((v) => ({ value: v, label: FALLBACKS[v].label }))}
            onChange={setFb}
          />
          <Segmented
            label="position-try-order"
            value={order}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'most-height', label: 'most-height' },
            ]}
            onChange={setOrder}
          />
          <Toggle label="position-visibility: no-overflow" checked={noOverflow} onChange={setNoOverflow} />
        </>
      }
      preview={<LivePreview title="Vorschau: Ausweichpositionen" html={html} css={fullCss} minHeight={222} onRender={onRender} />}
      aside={
        fresh && rows.length > 0 ? (
          <div className="anc-table-wrap" tabIndex={0} role="region" aria-label="Optionen und verfügbarer Platz">
            <table className="anc-table">
              <caption>Nachgerechnet: Platz je Option für ein Menü von {BOX_W} × {BOX_H} px</caption>
              <thead>
                <tr>
                  <th scope="col">Option</th>
                  <th scope="col">Bereich</th>
                  <th scope="col">passt?</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.opt.label} className={r.opt === measuredOpt ? 'anc-now' : undefined}>
                    <td>{r.opt.label}</td>
                    <td>
                      {Math.round(r.w)} × {Math.round(r.h)}
                    </td>
                    <td>{r.fits ? 'ja' : 'nein'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null
      }
      computed={computed}
      result={
        fresh && expected ? (
          <>
            <p className="anc-verdict">
              <strong>Gemessen: {measuredOpt ? measuredOpt.label : fresh.area}.</strong>{' '}
              {fb === 'none'
                ? 'Ohne Ausweichoptionen bleibt das Menü unten. Passt es nicht, schiebt der Browser es in den Containing Block, auch über den Anker.'
                : noneFits
                  ? 'Keine Option passt. Dann bleibt der Browser bei der Basis und schiebt das Menü in den Containing Block.'
                  : order === 'most-height'
                    ? 'Mit most-height sortiert der Browser die Optionen zuerst nach der verfügbaren Höhe, die Basis eingeschlossen. Die erste passende in dieser Reihenfolge gewinnt.'
                    : 'Der Browser nimmt die erste Option der Liste, in der das Menü ganz in seinen Bereich passt. Die Basis kommt zuerst.'}{' '}
              {noOverflow && noneFits && !fresh.visible && 'Mit no-overflow ist es dann unsichtbar.'}
            </p>
            {mismatch && (
              <p className="anc-warn" role="status">
                Nachgerechnet erwartet: {expected.label}
                {noOverflow && noneFits ? ', unsichtbar' : ''}. Dein Browser misst etwas anderes. Ein Grund kann die
                gemerkte letzte erfolgreiche Option sein (siehe Text). Maßgeblich ist, was er misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Die gewählte Option liest die Demo am berechneten <code>position-area</code> der Box ab: Ausweichstile wirken
          laut Spezifikation auf berechnete Werte. Die Tabelle rechnet je Option den Bereich im Raster selbst aus. Weil
          sich bei jeder Änderung das HTML ändert, legt die Vorschau Anker und Menü neu an: Der Browser beginnt jedes Mal
          von vorn, eine gemerkte Option gibt es hier nicht.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wer ist der Anker?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type LCase =
  | 'basic'
  | 'named'
  | 'noDefault'
  | 'twice'
  | 'hiddenLast'
  | 'laterAbs'
  | 'card'
  | 'cardFixed'
  | 'popAnchor'
  | 'popAuto'
  | 'popArea';
type Who = 'a1' | 'a2' | 'none';

const INSETS = `  top: anchor(bottom, 8px);
  left: anchor(left, 8px);`;

const LCASES: Record<LCase, { label: string; html: string; css: string; expect: Who; why: string }> = {
  basic: {
    label: 'position-anchor + anchor()',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="box">Box</div>
</div>`,
    css: `.a1 { anchor-name: --a; }
.box {
  position: absolute;
  position-anchor: --a;
${INSETS}
}`,
    expect: 'a1',
    why: 'position-anchor legt den Standardanker fest. anchor() ohne Namen bezieht sich auf ihn.',
  },
  named: {
    label: 'Name direkt in anchor()',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="box">Box</div>
</div>`,
    css: `.a1 { anchor-name: --a; }
.box {
  position: absolute;
  top: anchor(--a bottom, 8px);
  left: anchor(--a left, 8px);
}`,
    expect: 'a1',
    why: 'Steht der Name in anchor(), braucht die Funktion keinen Standardanker.',
  },
  noDefault: {
    label: 'anchor() ohne Name und ohne position-anchor',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="box">Box</div>
</div>`,
    css: `.a1 { anchor-name: --a; }
.box {
  position: absolute;
  /* position-anchor: normal (Startwert) */
${INSETS}
}`,
    expect: 'none',
    why: 'Der Startwert normal wirkt ohne position-area wie none: kein Standardanker. anchor() ohne Namen ist nicht auflösbar, der Fallback 8px greift.',
  },
  twice: {
    label: 'Zwei Elemente mit --a',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="a2">Anker 2</div>
  <div class="box">Box</div>
</div>`,
    css: `.a1, .a2 { anchor-name: --a; }
.box {
  position: absolute;
  position-anchor: --a;
${INSETS}
}`,
    expect: 'a2',
    why: 'Namen müssen nicht eindeutig sein. Ist keiner ein Vorfahre der Box, gewinnt das letzte passende Element in DOM-Reihenfolge.',
  },
  hiddenLast: {
    label: 'Zweiter Anker mit display: none',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="a2">Anker 2</div>
  <div class="box">Box</div>
</div>`,
    css: `.a1, .a2 { anchor-name: --a; }
.a2 { display: none; }
.box {
  position: absolute;
  position-anchor: --a;
${INSETS}
}`,
    expect: 'a1',
    why: 'Ein Element ohne Box kann kein Anker sein. Das letzte gültige --a ist jetzt Anker 1.',
  },
  laterAbs: {
    label: 'Anker absolut und erst nach der Box',
    html: `<div class="stage">
  <div class="box">Box</div>
  <div class="a1">Anker 1</div>
</div>`,
    css: `.a1 {
  anchor-name: --a;
  position: absolute;
  top: 24px;
  left: 24px;
}
.box {
  position: absolute;
  position-anchor: --a;
${INSETS}
}`,
    expect: 'none',
    why: 'Der Anker muss vor der Box gelayoutet sein. Zwei absolut positionierte Elemente im selben Containing Block werden in DOM-Reihenfolge gelayoutet: Der Anker kommt zu spät.',
  },
  card: {
    label: 'Box in Karte mit position: relative',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="card">
    <div class="box">Box</div>
  </div>
</div>`,
    css: `.a1 { anchor-name: --a; }
.card { position: relative; }
.box {
  position: absolute;
  position-anchor: --a;
${INSETS}
}`,
    expect: 'none',
    why: 'Die Karte ist der Containing Block der Box, der Anker liegt außerhalb. Er ist für die Box kein gültiger Anker, der Fallback greift (8px in der Karte).',
  },
  cardFixed: {
    label: 'Gleiche Karte, Box mit position: fixed',
    html: `<div class="stage">
  <div class="a1">Anker 1</div>
  <div class="card">
    <div class="box">Box</div>
  </div>
</div>`,
    css: `.a1 { anchor-name: --a; }
.card { position: relative; }
.box {
  position: fixed;
  position-anchor: --a;
${INSETS}
}`,
    expect: 'a1',
    why: 'Mit fixed ist der Viewport der Containing Block, die Karte spielt keine Rolle mehr. Das klappt nur, solange kein Vorfahre transform, filter o.Ä. hat.',
  },
  popAnchor: {
    label: 'Popover, nur anchor()',
    html: `<div class="stage">
  <button class="a1" popovertarget="menu">Anker 1</button>
  <div class="box" id="menu" popover>Box</div>
</div>`,
    css: `.box {
  margin: 0;
  inset: auto;
${INSETS}
}`,
    expect: 'none',
    why: 'Der Button ist der implizite Anker des Popovers. Aber position-anchor: normal nutzt ihn nur, wenn position-area gesetzt ist. Hier greift der Fallback, gemessen vom Viewport.',
  },
  popAuto: {
    label: 'Popover, position-anchor: auto',
    html: `<div class="stage">
  <button class="a1" popovertarget="menu">Anker 1</button>
  <div class="box" id="menu" popover>Box</div>
</div>`,
    css: `.box {
  margin: 0;
  inset: auto;
  position-anchor: auto;
${INSETS}
}`,
    expect: 'a1',
    why: 'auto nimmt den impliziten Anker: den Button mit popovertarget. Ganz ohne anchor-name.',
  },
  popArea: {
    label: 'Popover, nur position-area',
    html: `<div class="stage">
  <button class="a1" popovertarget="menu">Anker 1</button>
  <div class="box" id="menu" popover>Box</div>
</div>`,
    css: `.box {
  margin: 0;
  inset: auto;
  position-area: bottom span-right;
}`,
    expect: 'a1',
    why: 'Mit position-area wirkt normal wie auto. Der Button wird zum Standardanker, ohne dass du position-anchor schreibst.',
  },
};

const L_VISUAL = `.stage{display:flex;gap:16px;align-items:flex-start;height:120px;padding:20px 16px 0;box-sizing:border-box}
.a1,.a2{width:84px;height:34px}
.a2{border-color:#0e6b52;background:#ddf3ea;color:#0b3d30}
.card{flex:1;height:96px;margin-top:-8px;border:1px dashed #8d7a99;border-radius:8px}
.box{width:64px;height:28px}`;

const WHO_TEXT: Record<Who, string> = { a1: 'Anker 1', a2: 'Anker 2', none: 'kein Anker (Fallback 8px)' };

interface LMeasured {
  css: string;
  who: Who;
  posAnchor: string;
  top: string;
  open: string;
}

export function AnchorLookupPlayground() {
  const [k, setK] = useState<LCase>('basic');
  const [m, setM] = useState<LMeasured | null>(null);
  const cs = LCASES[k];
  const fullCss = `${VISUAL}\n${L_VISUAL}\n${cs.css}`;
  const isPop = k.startsWith('pop');

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const b = doc.querySelector('.box');
    if (!win || !b) return;
    // Popover per Klick auf den Auslöser öffnen (fester Code auf eigenen Demo-Elementen). Nicht erneut klicken, sonst schließt er.
    const pop = doc.querySelector('[popover]');
    const trigger = doc.querySelector('[popovertarget]') as HTMLElement | null;
    if (pop && trigger && !pop.matches(':popover-open')) trigger.click();
    const br = b.getBoundingClientRect();
    let who: Who = 'none';
    for (const sel of ['a1', 'a2'] as const) {
      const c = doc.querySelector(`.${sel}`);
      if (!c || c.getClientRects().length === 0) continue;
      const r = c.getBoundingClientRect();
      if (near(br.top, r.bottom) && near(br.left, r.left)) who = sel;
    }
    const st = win.getComputedStyle(b);
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      who,
      posAnchor: st.getPropertyValue('position-anchor'),
      top: st.top,
      open: pop ? (pop.matches(':popover-open') ? 'ja' : 'nein') : '–',
    });
  }, []);

  // Nur das CSS vergleichen: Der Browser serialisiert popover als popover="", das HTML weicht also ab. Das CSS ist je Fall verschieden.
  const fresh = m && m.css === fullCss ? m : null;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Box hängt an', value: WHO_TEXT[fresh.who], hint: 'Oberkante = Unterkante des Ankers, linke Kanten gleich' },
        { label: 'position-anchor (berechnet)', value: fresh.posAnchor },
        { label: 'top (aufgelöst)', value: fresh.top, hint: 'mit position-area: gemessen ab dem gewählten Bereich' },
        ...(isPop ? [{ label: ':popover-open', value: fresh.open }] : []),
      ]
    : [];

  return (
    <Playground
      title="Wer ist der Anker?"
      task={
        <p>
          Wähle einen Fall. Die Box soll mit <code>top: anchor(bottom, 8px)</code> und{' '}
          <code>left: anchor(left, 8px)</code> unter ihrem Anker hängen. Findet sie keinen, gilt der Fallback{' '}
          <code>8px</code>.
        </p>
      }
      onReset={() => setK('basic')}
      controls={
        <Select
          label="Fall"
          value={k}
          options={(Object.keys(LCASES) as LCase[]).map((v) => ({ value: v, label: LCASES[v].label }))}
          onChange={setK}
        />
      }
      preview={<LivePreview title="Vorschau: Wer ist der Anker?" html={cs.html} css={fullCss} minHeight={150} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="anc-verdict">
              <strong>Gemessen: {WHO_TEXT[fresh.who]}.</strong> {cs.why}
            </p>
            {fresh.who !== cs.expect && (
              <p className="anc-warn" role="status">
                Erwartet laut Spezifikation: {WHO_TEXT[cs.expect]}. Dein Browser verhält sich anders. Prüf die
                Unterstützung (siehe Text). Maßgeblich ist, was er misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: cs.css },
        { lang: 'html', code: cs.html },
      ]}
      note={
        <>
          Gemessen mit <code>getBoundingClientRect()</code>: Die Demo prüft, unter welchem Kandidaten die Box hängt.
          Popovers öffnet sie mit einem Klick auf den Button mit <code>popovertarget</code>, das ist fester Code auf den
          Demo-Elementen. Ein geöffneter Popover liegt im Top Layer, sein Containing Block ist der Viewport der Vorschau.
        </>
      }
    />
  );
}
