'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/object-fit-aspect-ratio.css';

// aspect-ratio-Labor: ein div mit aspect-ratio in verschiedenen Layout-Kontexten. Die Seite misst die Box
// (getBoundingClientRect, getComputedStyle) und zwei Kopien ohne aspect-ratio (Inhaltshöhe bei gleicher Breite,
// min-content-Breite). Daraus und aus den Regeln von CSS Sizing 4 (§4), Flexbox und Grid rechnet sie eine
// Erwartung aus und vergleicht. Wo das eigene Modell zu verzweigt wäre, sagt sie das und misst nur.

type Ctx = 'block' | 'flex' | 'flexstart' | 'grid' | 'gridstretch';
type W = 'auto' | '240px' | '50%';
type H = 'auto' | '100px';
type AR = 'auto' | '16 / 9' | '21 / 9' | '1 / 1' | '4 / 3' | '2';
type Content = 'leer' | 'kurz' | 'lang' | 'wort';
type MinH = 'auto' | '0';
type Ov = 'visible' | 'auto';
type BS = 'content-box' | 'border-box';
type PresetId =
  | 'start'
  | 'lang'
  | 'minh'
  | 'overflow'
  | 'beide'
  | 'hoehe'
  | 'wort'
  | 'flex'
  | 'flexstart'
  | 'grid'
  | 'gridstretch'
  | 'gridtransfer'
  | 'bs'
  | 'eigene';

interface State {
  preset: PresetId;
  ctx: Ctx;
  w: W;
  h: H;
  ar: AR;
  content: Content;
  minh: MinH;
  ov: Ov;
  bs: BS;
}

const BASE: Omit<State, 'preset'> = { ctx: 'block', w: '240px', h: 'auto', ar: '16 / 9', content: 'kurz', minh: 'auto', ov: 'visible', bs: 'border-box' };

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'start', label: 'Karte 16:9, Breite fest', patch: {} },
  { value: 'lang', label: 'Viel Text: Box wird höher', patch: { content: 'lang' } },
  { value: 'minh', label: 'Viel Text mit min-height: 0', patch: { content: 'lang', minh: '0' } },
  { value: 'overflow', label: 'Viel Text mit overflow: auto', patch: { content: 'lang', ov: 'auto' } },
  { value: 'beide', label: 'Breite und Höhe fest', patch: { h: '100px' } },
  { value: 'hoehe', label: 'Nur Höhe fest: Breite aus dem Verhältnis', patch: { w: 'auto', h: '100px', ar: '2' } },
  { value: 'wort', label: 'Höhe fest, langes Wort: Breite wächst', patch: { w: 'auto', h: '100px', ar: '1 / 1', content: 'wort' } },
  { value: 'flex', label: 'Flex-Zeile: höherer Nachbar streckt', patch: { ctx: 'flex' } },
  { value: 'flexstart', label: 'Flex-Zeile mit align-items: start', patch: { ctx: 'flexstart' } },
  { value: 'grid', label: 'Grid: normal wirkt wie start', patch: { ctx: 'grid', w: 'auto' } },
  { value: 'gridstretch', label: 'Grid mit align-self: stretch', patch: { ctx: 'gridstretch' } },
  { value: 'gridtransfer', label: 'Grid stretch, Breite auto: Karte ragt heraus', patch: { ctx: 'gridstretch', w: 'auto', ar: '21 / 9' } },
  { value: 'bs', label: 'box-sizing: content-box', patch: { bs: 'content-box' } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'start', ...BASE };

const PAD = 12;
const BORDER = 2;
const PB = 2 * PAD + 2 * BORDER;
const SIB = 160;
const SIB_COL = 50;
const TOL = 1;

const TEXT: Record<Content, string> = {
  leer: '',
  kurz: 'Kurzer Text.',
  lang:
    'Ein längerer Text für die Karte. Er braucht mehrere Zeilen. Wie hoch er wird, hängt von der Schrift ab, also von deinem Gerät. Deshalb misst das Labor die Inhaltshöhe an einer Kopie ohne aspect-ratio. Noch ein Satz, damit es sicher mehr Zeilen werden, als das Verhältnis Platz lässt.',
  wort: 'Donaudampfschifffahrtsgesellschaft',
};

const CTX_LABEL: Record<Ctx, string> = {
  block: 'Block (normaler Fluss)',
  flex: 'Flex-Zeile (align-items: normal)',
  flexstart: 'Flex-Zeile, align-items: start',
  grid: 'Grid (align-self: normal)',
  gridstretch: 'Grid, align-self: stretch',
};

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const px = (n: number) => `${fmt(n)}px`;

const ratioNum = (ar: AR) => {
  if (ar === 'auto') return null;
  const [a, b] = ar.split('/').map((x) => parseFloat(x));
  return a / (b || 1);
};

/* ---------- Messung ---------- */

interface Measured {
  /** Border-Box der Karte */
  w: number;
  h: number;
  /** Inhaltsbreite des Containers */
  cw: number;
  /** Breite der ersten Grid-Spalte (nur Grid) */
  col: number | null;
  /** Höhe der Kopie ohne aspect-ratio bei gleicher Breite (Border-Box) */
  contentH: number;
  /** min-content-Breite der Kopie (Border-Box) */
  minW: number;
  /** Nachbar */
  sibH: number | null;
  ratio: string;
  minHeight: string;
  overflow: string;
  scrollH: number;
  clientH: number;
}

function measure(doc: Document): Measured | null {
  const box = doc.querySelector('.arl-box') as HTMLElement | null;
  const wrap = doc.querySelector('.arl-wrap') as HTMLElement | null;
  const win = doc.defaultView;
  if (!box || !wrap || !win) return null;
  const r = box.getBoundingClientRect();
  const cs = win.getComputedStyle(box);
  const wcs = win.getComputedStyle(wrap);
  const n = (v: string) => parseFloat(v) || 0;
  const cw = wrap.getBoundingClientRect().width - n(wcs.paddingLeft) - n(wcs.paddingRight) - n(wcs.borderLeftWidth) - n(wcs.borderRightWidth);
  // Grid: Spurgrößen liefert getComputedStyle als px-Liste
  let col: number | null = null;
  if (wcs.display === 'grid') col = n(wcs.gridTemplateColumns.split(' ')[0]);
  const sib = doc.querySelector('.arl-sib');

  // Kopien ohne aspect-ratio, unsichtbar und absolut positioniert (beeinflussen das Layout nicht)
  const probe = (styles: Partial<CSSStyleDeclaration>) => {
    const p = box.cloneNode(true) as HTMLElement;
    p.removeAttribute('id');
    Object.assign(p.style, { position: 'absolute', visibility: 'hidden', left: '0px', top: '0px', aspectRatio: 'auto', minHeight: 'auto', ...styles });
    doc.body.appendChild(p);
    const pr = p.getBoundingClientRect();
    p.remove();
    return pr;
  };
  const contentH = probe({ boxSizing: 'border-box', width: `${r.width}px`, height: 'auto', overflow: 'visible' }).height;
  const minW = probe({ width: 'min-content', height: 'auto', overflow: 'visible' }).width;

  return {
    w: r.width,
    h: r.height,
    cw,
    col,
    contentH,
    minW,
    sibH: sib ? sib.getBoundingClientRect().height : null,
    ratio: cs.aspectRatio,
    minHeight: cs.minHeight,
    overflow: cs.overflow,
    scrollH: box.scrollHeight,
    clientH: box.clientHeight,
  };
}

const same = (a: Measured | null, b: Measured | null) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- Erwartung (eigenes Modell) ---------- */

type Reason = 'none' | 'both' | 'ratio' | 'content-h' | 'min-w' | 'stretch' | 'stretch-transfer' | 'unmodelled';

interface Expect {
  w: number | null;
  h: number | null;
  reasons: Reason[];
}

function expect(s: State, m: Measured): Expect {
  const r = ratioNum(s.ar);
  const isGrid = s.ctx === 'grid' || s.ctx === 'gridstretch';
  const base = isGrid ? (m.col ?? m.cw - SIB_COL) : m.cw;
  const bb = s.bs === 'border-box';
  // angegebene Größe → Border-Box
  const outer = (v: number) => (bb ? v : v + PB);
  const W = s.w === 'auto' ? null : outer(s.w === '50%' ? base * 0.5 : 240);
  const H = s.h === 'auto' ? null : outer(100);
  if (r === null) return { w: null, h: null, reasons: ['none'] };
  if (W !== null && H !== null) return { w: W, h: H, reasons: ['both'] };

  // Verhältnis gilt für die Box, die box-sizing nennt. Kleiner als Padding + Rahmen geht die Border-Box nicht.
  const hFromW = (w: number) => (bb ? Math.max(PB, w / r) : Math.max(0, w - PB) / r + PB);
  const wFromH = (h: number) => (bb ? Math.max(PB, h * r) : Math.max(0, h - PB) * r + PB);
  // Automatische Mindestgröße (Sizing 4): gilt nur ohne Scroll-Container
  const scroll = s.ov !== 'visible';
  const minHAuto = s.minh === 'auto' && !scroll;
  const minWAuto = !scroll;
  const reasons: Reason[] = ['ratio'];

  // Höhe fest, Breite auto: Breite folgt der Höhe (in allen fünf Kontexten, weil die Höhe nicht gestreckt wird)
  if (H !== null) {
    let w = wFromH(H);
    if (minWAuto && m.minW > w + TOL) {
      w = m.minW;
      reasons.push('min-w');
    }
    return { w, h: H, reasons };
  }

  // Höhe auto: erst die Breite
  let w: number;
  if (W !== null) w = W;
  else if (s.ctx === 'block') w = base;
  else if (isGrid) w = base;
  else return { w: null, h: null, reasons: ['unmodelled'] };

  let h = hFromW(w);
  if (minHAuto && m.contentH > h + TOL) {
    h = m.contentH;
    reasons.push('content-h');
  }
  if (s.ctx === 'flex' || s.ctx === 'gridstretch') {
    const line = Math.max(SIB, h);
    if (line > h + TOL) {
      h = line;
      if (s.ctx === 'gridstretch' && W === null) {
        // Grid: Die gestreckte Höhe ist definit, die automatische Breite folgt ihr über das Verhältnis
        w = wFromH(h);
        reasons.push('stretch-transfer');
      } else reasons.push('stretch');
    }
  }
  return { w, h, reasons };
}

/* ---------- Komponente ---------- */

export default function AspectRatioPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const set = (patch: Partial<State>) => setS((cur) => ({ ...cur, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const p = PRESETS.find((x) => x.value === id);
    if (!p?.patch) {
      setS((cur) => ({ ...cur, preset: id }));
      return;
    }
    setS({ ...START, ...p.patch, preset: id });
  };

  const hasSib = s.ctx !== 'block';
  const ctxCss: Record<Ctx, string> = {
    block: '',
    flex: '.arl-wrap { display: flex; }',
    flexstart: '.arl-wrap { display: flex; align-items: start; }',
    grid: `.arl-wrap { display: grid; grid-template-columns: minmax(0, 1fr) ${SIB_COL}px; }`,
    gridstretch: `.arl-wrap { display: grid; grid-template-columns: minmax(0, 1fr) ${SIB_COL}px; }\n.arl-box { align-self: stretch; }`,
  };
  const boxCss = `.arl-box {
  box-sizing: ${s.bs};
  width: ${s.w};
  height: ${s.h};
  aspect-ratio: ${s.ar};
  min-height: ${s.minh};
  overflow: ${s.ov};
  padding: ${PAD}px;
  border: ${BORDER}px solid #8e5bb5;${s.ctx === 'flex' || s.ctx === 'flexstart' ? '\n  flex-shrink: 0; /* Breite nicht schrumpfen */' : ''}
}`;
  const sibCss = hasSib ? `\n.arl-sib { flex: none; width: ${SIB_COL}px; height: ${SIB}px; }` : '';
  const shownCss = `${ctxCss[s.ctx] ? `${ctxCss[s.ctx]}\n` : ''}${boxCss}${sibCss}`;
  const frameCss = `.arl-wrap { max-width: 400px; margin-bottom: 120px; }
.arl-box { background: #fff3d6; font: 15px/1.45 system-ui, sans-serif; color: #1e1226; overflow-wrap: normal; }
.arl-sib { background: #dcecff; box-sizing: border-box; border: 1px solid #4f8fcf; font: 12px/1.3 system-ui, sans-serif; color: #1e1226; padding: 4px 2px; text-align: center; }`;
  const css = `${frameCss}\n${shownCss}`;
  const html = `<div class="arl-wrap">
  <div class="arl-box">${TEXT[s.content]}</div>${hasSib ? '\n  <div class="arl-sib">Nachbar 160px</div>' : ''}
</div>`;

  const onRender = useCallback((doc: Document) => {
    const res = measure(doc);
    setM((cur) => (same(cur, res) ? cur : res));
  }, []);

  const r = ratioNum(s.ar);
  const e = m ? expect(s, m) : null;
  const bb = s.bs === 'border-box';
  // gemessenes Verhältnis der Box, die box-sizing nennt
  const mRatio = m ? (bb ? m.w / m.h : (m.w - PB) / Math.max(0.0001, m.h - PB)) : null;
  const ratioOk = r !== null && mRatio !== null && Math.abs(mRatio - r) / r < 0.01;
  const wOk = e && m && e.w !== null ? Math.abs(e.w - m.w) <= TOL : null;
  const hOk = e && m && e.h !== null ? Math.abs(e.h - m.h) <= TOL : null;
  const mismatch = wOk === false || hOk === false;

  const computed: ComputedValue[] = m
    ? [
        { label: 'Box (gemessen)', value: `${px(m.w)} × ${px(m.h)}`, hint: 'getBoundingClientRect(): Border-Box' },
        {
          label: `Verhältnis der ${bb ? 'Border-Box' : 'Inhaltsbox'} (gemessen)`,
          value: mRatio ? `${fmt(mRatio, 3)} : 1` : '–',
          hint: r === null ? 'Kein aspect-ratio gesetzt.' : `Verlangt: ${fmt(r, 3)} : 1 (${s.ar}). ${ratioOk ? 'Eingehalten.' : 'Nicht eingehalten.'}`,
        },
        { label: 'aspect-ratio (getComputedStyle)', value: m.ratio },
        { label: 'min-height / overflow (getComputedStyle)', value: `${m.minHeight} / ${m.overflow}` },
        {
          label: 'Inhaltshöhe bei dieser Breite (gemessen)',
          value: px(m.contentH),
          hint: 'Kopie der Box ohne aspect-ratio mit derselben Border-Box-Breite',
        },
        { label: 'min-content-Breite (gemessen)', value: px(m.minW), hint: 'Kopie mit width: min-content' },
        {
          label: 'Container / Grid-Spalte (gemessen)',
          value: m.col !== null ? `${px(m.cw)} / ${px(m.col)}` : px(m.cw),
        },
      ]
    : [];

  return (
    <Playground
      title="aspect-ratio-Labor"
      task={
        <p>
          Stell Breite, Höhe und <code>aspect-ratio</code> ein, gib der Box Inhalt und setz sie in einen anderen Layout-Kontext. Die
          Tabelle vergleicht die Erwartung nach den Regeln der Spezifikationen mit der Messung. Finde drei Gründe, warum das Verhältnis
          nicht eingehalten wird. Die Beispiele helfen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Beispiel" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Select
            label="Layout-Kontext"
            value={s.ctx}
            options={(Object.keys(CTX_LABEL) as Ctx[]).map((k) => ({ value: k, label: CTX_LABEL[k] }))}
            onChange={(v) => set({ ctx: v })}
          />
          <Segmented
            label="width"
            value={s.w}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '240px', label: '240px' },
              { value: '50%', label: '50%' },
            ]}
            onChange={(v) => set({ w: v })}
          />
          <Segmented
            label="height"
            value={s.h}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '100px', label: '100px' },
            ]}
            onChange={(v) => set({ h: v })}
          />
          <Select
            label="aspect-ratio"
            value={s.ar}
            options={(['auto', '16 / 9', '21 / 9', '1 / 1', '4 / 3', '2'] as AR[]).map((v) => ({
              value: v,
              label: v === 'auto' ? 'auto (Startwert)' : v === '2' ? '2 (wie 2 / 1)' : v,
            }))}
            onChange={(v) => set({ ar: v })}
          />
          <Select
            label="Inhalt"
            value={s.content}
            options={[
              { value: 'leer', label: 'leer' },
              { value: 'kurz', label: 'kurzer Text' },
              { value: 'lang', label: 'viel Text' },
              { value: 'wort', label: 'ein langes Wort' },
            ]}
            onChange={(v) => set({ content: v })}
          />
          <Segmented
            label="min-height"
            value={s.minh}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '0', label: '0' },
            ]}
            onChange={(v) => set({ minh: v })}
          />
          <Segmented
            label="overflow"
            value={s.ov}
            options={[
              { value: 'visible', label: 'visible' },
              { value: 'auto', label: 'auto' },
            ]}
            onChange={(v) => set({ ov: v })}
          />
          <Segmented
            label="box-sizing"
            value={s.bs}
            options={[
              { value: 'border-box', label: 'border-box' },
              { value: 'content-box', label: 'content-box' },
            ]}
            onChange={(v) => set({ bs: v })}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: aspect-ratio-Labor" html={html} css={css} minHeight={300} onRender={onRender} />}
      aside={m && e ? <Compare e={e} m={m} wOk={wOk} hOk={hOk} r={r} ratioOk={ratioOk} mRatio={mRatio} /> : null}
      computed={computed}
      result={m && e ? <Explain s={s} e={e} m={m} ratioOk={ratioOk} mismatch={mismatch} /> : null}
      code={[
        { lang: 'css', code: shownCss },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Gemessen in der Vorschau: die Box mit <code>getBoundingClientRect()</code>, Werte mit <code>getComputedStyle</code>, dazu zwei
          unsichtbare Kopien der Box ohne <code>aspect-ratio</code> (Inhaltshöhe und <code>min-content</code>-Breite). Die Erwartung
          ist ein eigenes, vereinfachtes Modell der Regeln aus CSS Sizing 4, Flexbox und Grid. Für Flex-Zeilen mit automatischer Breite und
          Höhe rechnet es nicht: Die Breite kommt dort aus dem Inhalt. Textmaße hängen von der Schrift auf deinem Gerät ab. Mehr zu{' '}
          <code>min-content</code> in <Link href="/css/intrinsische-groessen/">Intrinsische Größen</Link>.
        </>
      }
    />
  );
}

function Compare({
  e,
  m,
  wOk,
  hOk,
  r,
  ratioOk,
  mRatio,
}: {
  e: Expect;
  m: Measured;
  wOk: boolean | null;
  hOk: boolean | null;
  r: number | null;
  ratioOk: boolean;
  mRatio: number | null;
}) {
  const cell = (exp: number | null, got: number, ok: boolean | null) => (
    <>
      <td className="ofar-num">{exp === null ? 'keine' : px(exp)}</td>
      <td className={ok === false ? 'ofar-num ofar-bad' : 'ofar-num'}>
        {px(got)}
        {ok === false ? ' (≠)' : ''}
      </td>
    </>
  );
  return (
    <div className="pg-diagram">
      <div className="ofar-table-wrap" tabIndex={0} role="region" aria-label="Erwartung gegen Messung, waagerecht scrollbar">
        <table className="ofar-table">
          <caption>Border-Box der Karte: Erwartung (eigenes Modell) gegen Messung</caption>
          <thead>
            <tr>
              <th scope="col">Größe</th>
              <th scope="col">erwartet</th>
              <th scope="col">gemessen</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Breite</th>
              {cell(e.w, m.w, wOk)}
            </tr>
            <tr>
              <th scope="row">Höhe</th>
              {cell(e.h, m.h, hOk)}
            </tr>
            <tr>
              <th scope="row">Verhältnis</th>
              <td className="ofar-num">{r === null ? 'keins' : `${fmt(r, 3)} : 1`}</td>
              <td className={r !== null && !ratioOk ? 'ofar-num ofar-bad' : 'ofar-num'}>
                {mRatio ? `${fmt(mRatio, 3)} : 1` : '–'}
                {r !== null && !ratioOk ? ' (nicht eingehalten)' : ''}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      {wOk === false || hOk === false ? (
        <p className="ofar-warn" role="status">
          Messung und Modell weichen ab. Entweder setzt dein Browser die Regeln anders um, oder das vereinfachte Modell deckt diesen Fall
          nicht ab.
        </p>
      ) : e.reasons.includes('unmodelled') || e.reasons.includes('none') ? (
        <p className="ofar-ok">Für diesen Fall gibt es keine eigene Vorhersage, nur die Messung.</p>
      ) : (
        <p className="ofar-ok">Modell und Messung stimmen überein (Toleranz {TOL}px).</p>
      )}
    </div>
  );
}

function Explain({ s, e, m, ratioOk, mismatch }: { s: State; e: Expect; m: Measured; ratioOk: boolean; mismatch: boolean }) {
  const parts: ReactNode[] = [];
  const rs = e.reasons;
  if (rs.includes('none')) {
    parts.push(
      <p key="none">
        <code>aspect-ratio: auto</code> ist der Startwert. Ein <code>div</code> ist kein ersetztes Element und hat kein natürliches
        Seitenverhältnis, also auch kein bevorzugtes. Die Höhe kommt aus dem Inhalt
        {s.h !== 'auto' ? ' bzw. aus height' : ''}.
      </p>,
    );
    return <>{parts}</>;
  }
  if (rs.includes('both')) {
    parts.push(
      <p key="both">
        Breite und Höhe sind beide angegeben. Laut CSS Sizing 4 wirkt ein bevorzugtes Seitenverhältnis nur, wenn mindestens eine der
        beiden Größen automatisch ist. Hier wird <code>aspect-ratio</code> ignoriert.
      </p>,
    );
  }
  if (rs.includes('unmodelled')) {
    parts.push(
      <p key="un">
        Flex-Zeile mit <code>width: auto</code> und <code>height: auto</code>: Die Breite eines Flex-Items kommt hier aus seinem Inhalt
        (flex-basis <code>auto</code> → <code>content</code>). Die Höhe ist noch nicht definit, also kann das Verhältnis die Breite nicht
        liefern. Ohne Inhalt bleibt nur Padding und Rahmen übrig. Gib der Karte eine Breite oder <code>flex: 1</code>.
      </p>,
    );
  }
  if (rs.includes('ratio') && s.h !== 'auto') {
    parts.push(
      <p key="hw">
        Nur die Höhe ist fest. Die Breite ist automatisch und wird aus Höhe und Verhältnis berechnet. Das ist die Richtung, die viele nicht
        erwarten: <code>aspect-ratio</code> wirkt in beide Richtungen.
      </p>,
    );
  }
  if (rs.includes('min-w')) {
    parts.push(
      <p key="mw">
        Das lange Wort ist breiter als die Breite aus dem Verhältnis. <code>min-width: auto</code> wird bei Boxen mit Seitenverhältnis
        zur <code>min-content</code>-Breite ({px(m.minW)}). Die Box wird so breit, das Verhältnis gilt nicht mehr. Mit{' '}
        <code>overflow: auto</code> (oder <code>min-width: 0</code>) bliebe es erhalten.
      </p>,
    );
  }
  if (rs.includes('content-h')) {
    parts.push(
      <p key="ch">
        Der Inhalt ist höher ({px(m.contentH)}) als das Verhältnis erlaubt. Laut CSS Sizing 4 ist die automatische Mindesthöhe einer Box
        mit Seitenverhältnis ihre <code>min-content</code>-Höhe, solange sie kein Scroll-Container ist. Die Box wächst mit, damit nichts
        überläuft. Mit <code>min-height: 0</code> oder <code>overflow: auto</code> gilt das Verhältnis wieder.
      </p>,
    );
  } else if (rs.includes('ratio') && s.h === 'auto' && s.content === 'lang') {
    parts.push(
      <p key="kept">
        {s.ov !== 'visible'
          ? 'Mit overflow: auto ist die Box ein Scroll-Container. Die automatische Mindesthöhe ist dann 0, das Verhältnis gilt, der Text wird scrollbar.'
          : s.minh === '0'
            ? 'min-height: 0 schaltet die automatische Mindesthöhe ab. Das Verhältnis gilt, der Text läuft unten aus der Box heraus.'
            : 'Der Text passt in die Höhe aus dem Verhältnis.'}
        {m.scrollH > m.clientH + 1 ? ` Inhalt ${px(m.scrollH)} hoch, sichtbar ${px(m.clientH)} (scrollHeight/clientHeight).` : ''}
      </p>,
    );
  }
  if (rs.includes('stretch')) {
    parts.push(
      <p key="st">
        {s.ctx === 'flex' ? (
          <>
            In der Flex-Zeile gilt <code>align-items: normal</code>, und das wirkt bei Flex-Items wie <code>stretch</code>. Der Nachbar
            ist 160px hoch, die Zeile auch. Die Karte wird auf diese Höhe gestreckt. Laut Flexbox-Spezifikation ändert das Strecken die
            Hauptgröße nicht, auch nicht bei einem Seitenverhältnis. Also: Breite bleibt, Höhe gestreckt, Verhältnis kaputt. Lösung:{' '}
            <code>align-self: start</code> (oder <code>align-items: start</code> am Container).
          </>
        ) : (
          <>
            <code>align-self: stretch</code> streckt die Karte auf die Höhe der Grid-Zeile (160px wegen des Nachbarn). Die Breite ist
            fest und bleibt. Das Verhältnis gilt nicht mehr.
          </>
        )}
      </p>,
    );
  }
  if (rs.includes('stretch-transfer')) {
    parts.push(
      <p key="sx">
        <code>align-self: stretch</code> macht die Höhe zur Zeilenhöhe (160px). Weil die Breite automatisch ist, folgt sie der gestreckten
        Höhe über das Verhältnis: {px(m.w)}. Das kann breiter sein als die Spalte ({m.col !== null ? px(m.col) : '–'}), die Karte ragt
        dann heraus. Das Verhältnis bleibt, die Spalte nicht.
      </p>,
    );
  }
  if (s.ctx === 'grid' && rs.includes('ratio') && !mismatch) {
    parts.push(
      <p key="gn">
        Im Grid wirkt <code>align-self: normal</code> für Items mit Seitenverhältnis wie <code>start</code>, nicht wie{' '}
        <code>stretch</code>. Die Karte behält ihr Verhältnis, obwohl die Zeile durch den Nachbarn höher ist.
      </p>,
    );
  }
  if (s.ctx === 'flexstart' && rs.includes('ratio') && !rs.includes('content-h') && !mismatch) {
    parts.push(
      <p key="fs">
        Mit <code>align-items: start</code> wird nicht gestreckt. Die Höhe kommt aus Breite und Verhältnis.
      </p>,
    );
  }
  if (s.bs === 'content-box' && !rs.includes('both')) {
    parts.push(
      <p key="bs">
        Mit <code>box-sizing: content-box</code> gilt das Verhältnis für die Inhaltsbox. Padding und Rahmen ({PB}px pro Achse) kommen
        dazu, deshalb hat die Border-Box ein anderes Verhältnis.
      </p>,
    );
  }
  if (parts.length === 0 || (rs.length === 1 && rs[0] === 'ratio' && s.h === 'auto' && s.content !== 'lang')) {
    parts.push(
      <p key="ok">
        {ratioOk ? 'Das Verhältnis wird eingehalten.' : 'Das Verhältnis wird nicht eingehalten.'} Die Breite ist{' '}
        {s.w === 'auto' ? 'automatisch und füllt den verfügbaren Platz' : 'fest'}, die Höhe wird daraus berechnet.
      </p>,
    );
  }
  return <>{parts}</>;
}
