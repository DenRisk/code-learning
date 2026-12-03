'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/position.css';

type Pos = 'static' | 'relative' | 'absolute' | 'fixed' | 'sticky';
type Inset = 'auto' | '0' | '12px' | '24px' | '10%' | '50%';
type Width = 'auto' | '30%' | '50%' | '100%';
type AncestorKey = 'a' | 'b';

/** Eigenschaften, die man auf A und B einschalten kann. Alle bilden laut MDN einen Containing Block für absolute (und außer position auch für fixed). */
const FLAGS = [
  { key: 'relative', css: 'position: relative;', label: 'position: relative', hint: 'nur für absolute' },
  { key: 'transform', css: 'transform: translate(0);', label: 'transform: translate(0)', hint: 'für absolute und fixed' },
  { key: 'filter', css: 'filter: blur(0);', label: 'filter: blur(0)', hint: 'für absolute und fixed' },
  { key: 'contain', css: 'contain: layout;', label: 'contain: layout', hint: 'für absolute und fixed' },
  { key: 'willChange', css: 'will-change: transform;', label: 'will-change: transform', hint: 'für absolute und fixed' },
] as const;
type FlagKey = (typeof FLAGS)[number]['key'];
type Flags = Record<FlagKey, boolean>;

const NO_FLAGS: Flags = { relative: false, transform: false, filter: false, contain: false, willChange: false };

const START = {
  pos: 'absolute' as Pos,
  top: '24px' as Inset,
  right: 'auto' as Inset,
  bottom: 'auto' as Inset,
  left: '12px' as Inset,
  width: '50%' as Width,
  marginAuto: false,
  a: { ...NO_FLAGS, relative: true } as Flags,
  b: { ...NO_FLAGS } as Flags,
};
type State = typeof START;

const INSETS: { value: Inset; label: string }[] = [
  { value: 'auto', label: 'auto' },
  { value: '0', label: '0' },
  { value: '12px', label: '12px' },
  { value: '24px', label: '24px' },
  { value: '10%', label: '10%' },
  { value: '50%', label: '50%' },
];
const WIDTHS: { value: Width; label: string }[] = [
  { value: 'auto', label: 'auto' },
  { value: '30%', label: '30%' },
  { value: '50%', label: '50%' },
  { value: '100%', label: '100%' },
];

const NAMES: Record<string, string> = { a: 'A (section)', b: 'B (Karte)', page: 'Seite (.page)', body: 'body', html: 'html' };

// Nur zur Darstellung. Steht nicht im gezeigten Code.
const VISUAL_CSS = `.page{padding:10px;border:1px dashed #b9a5c4;background:#faf7fb}
.tag{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font:700 12px/16px ui-monospace,monospace;color:#5b4a63}
.a{height:210px;padding:8px 12px 12px;border:3px solid #8f7a9c;background:#efe8f3}
.b{height:140px;margin:6px 0 0 16%;padding:8px 12px 12px;border:3px solid #4f8fcf;background:#fff}
.sib{padding:4px 8px;font:13px/20px system-ui,sans-serif;background:#e3dbe8;color:#1e1226}
.box{box-sizing:border-box;padding:4px 8px;font:700 13px/20px system-ui,sans-serif;color:#fff;background:#c21366;border-radius:4px;white-space:nowrap}
.vp{display:none;position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 0 3px #c21366}
.vp span{position:absolute;right:6px;bottom:4px;padding:0 4px;font:700 12px/18px ui-monospace,monospace;color:#c21366;background:#fff}`;

const HTML = `<div class="page" data-name="page"><span class="tag">Seite (.page)</span>
<section class="a" data-name="a"><span class="tag">A · section</span>
<div class="b" data-name="b"><span class="tag">B · Karte</span>
<div class="sib before">Geschwister davor</div>
<div class="box">Ziel (.box)</div>
<div class="sib after">Geschwister danach</div>
</div></section></div>
<div class="vp"><span>Viewport des iframes</span></div>`;

const SHOWN_HTML = `<div class="page">
  <section class="a">
    <div class="b">
      <div class="sib">Geschwister davor</div>
      <div class="box">Ziel</div>
      <div class="sib">Geschwister danach</div>
    </div>
  </section>
</div>`;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type CbKind = 'content' | 'padding' | 'icb' | 'viewport';

interface Measured {
  pos: string;
  cbKind: CbKind;
  /** data-name des Vorfahren oder null für Viewport/ICB */
  cbName: string | null;
  /** Warum der Vorfahre den Containing Block bildet */
  cbReasons: string[];
  /** Vorfahren, die bei absolute/fixed übersprungen wurden, mit dem Grund, warum sie nicht zählen */
  skipped: { name: string; note: string }[];
  cb: Rect;
  target: Rect;
  top: string;
  left: string;
  right: string;
  bottom: string;
  width: string;
  outOfFlow: boolean;
  offsetParent: string;
  /** Abgleich der gemessenen Position mit dem erkannten Containing Block */
  check: { ok: boolean; details: string[] } | null;
}

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const fmtRect = (r: Rect) => `${fmt(r.x)}, ${fmt(r.y)} · ${fmt(r.w)} × ${fmt(r.h)}`;
const px = (v: string) => parseFloat(v);

/** Gründe, warum ein Vorfahre einen Containing Block für fixed bildet (Liste laut MDN „Containing block“). */
function fixedReasons(cs: CSSStyleDeclaration): string[] {
  const r: string[] = [];
  const not = (prop: string, label: string, none = 'none') => {
    const v = cs.getPropertyValue(prop);
    if (v && v !== none) r.push(`${label}: ${v}`);
  };
  not('transform', 'transform');
  not('translate', 'translate');
  not('rotate', 'rotate');
  not('scale', 'scale');
  not('perspective', 'perspective');
  not('filter', 'filter');
  not('backdrop-filter', 'backdrop-filter');
  const contain = cs.getPropertyValue('contain');
  if (/\b(layout|paint|strict|content)\b/.test(contain)) r.push(`contain: ${contain}`);
  const wc = cs.getPropertyValue('will-change');
  if (/\b(transform|translate|rotate|scale|perspective|filter|backdrop-filter)\b/.test(wc)) r.push(`will-change: ${wc}`);
  if (cs.getPropertyValue('content-visibility') === 'auto') r.push('content-visibility: auto');
  return r;
}

function absReasons(cs: CSSStyleDeclaration): string[] {
  const r = cs.position !== 'static' ? [`position: ${cs.position}`] : [];
  return [...r, ...fixedReasons(cs)];
}

const nameOf = (el: Element | null) => (el ? (el.getAttribute('data-name') ?? el.tagName.toLowerCase()) : 'null');

/** Rechteck relativ zum Viewport des iframes. Padding Box = Border Box minus Rahmen. */
function boxRect(el: Element, win: Window, kind: 'padding' | 'content'): Rect {
  const r = el.getBoundingClientRect();
  const cs = win.getComputedStyle(el);
  const bl = px(cs.borderLeftWidth);
  const br = px(cs.borderRightWidth);
  const bt = px(cs.borderTopWidth);
  const bb = px(cs.borderBottomWidth);
  let x = r.left + bl;
  let y = r.top + bt;
  let w = r.width - bl - br;
  let h = r.height - bt - bb;
  if (kind === 'content') {
    const pl = px(cs.paddingLeft);
    const pt = px(cs.paddingTop);
    x += pl;
    y += pt;
    w -= pl + px(cs.paddingRight);
    h -= pt + px(cs.paddingBottom);
  }
  return { x, y, w, h };
}

/**
 * Bestimmt den Containing Block aus den berechneten Styles der Vorfahren (nicht über offsetParent)
 * und prüft danach, ob die gemessene Position des Ziels dazu passt.
 */
function measure(doc: Document): Measured | null {
  const win = doc.defaultView;
  const box = doc.querySelector<HTMLElement>('.box');
  const before = doc.querySelector('.before');
  const after = doc.querySelector('.after');
  if (!win || !box || !before || !after) return null;
  const cs = win.getComputedStyle(box);
  const pos = cs.position;

  let cbEl: Element | null = null;
  let cbKind: CbKind;
  let cbReasons: string[] = [];
  const skipped: { name: string; note: string }[] = [];

  if (pos === 'absolute' || pos === 'fixed') {
    for (let el = box.parentElement; el; el = el.parentElement) {
      const acs = win.getComputedStyle(el);
      const reasons = pos === 'absolute' ? absReasons(acs) : fixedReasons(acs);
      if (reasons.length) {
        cbEl = el;
        cbReasons = reasons;
        break;
      }
      if (el.hasAttribute('data-name')) {
        skipped.push({
          name: nameOf(el),
          note: pos === 'fixed' && acs.position !== 'static' ? `hat position: ${acs.position}, das zählt für fixed nicht` : 'position: static, kein transform & Co.',
        });
      }
    }
    cbKind = cbEl ? 'padding' : pos === 'fixed' ? 'viewport' : 'icb';
  } else {
    // static, relative, sticky: Content Box des nächsten Block-Containers
    for (let el = box.parentElement; el; el = el.parentElement) {
      const d = win.getComputedStyle(el).display;
      if (d !== 'inline' && d !== 'contents') {
        cbEl = el;
        break;
      }
    }
    cbKind = 'content';
    cbReasons = ['nächster Block-Container'];
  }

  const vp: Rect = { x: 0, y: 0, w: doc.documentElement.clientWidth, h: doc.documentElement.clientHeight };
  const cb = cbEl ? boxRect(cbEl, win, cbKind === 'content' ? 'content' : 'padding') : vp;
  const tr = box.getBoundingClientRect();
  const target: Rect = { x: tr.left, y: tr.top, w: tr.width, h: tr.height };
  const beforeBottom = before.getBoundingClientRect().bottom;
  const outOfFlow = Math.abs(after.getBoundingClientRect().top - beforeBottom) < 0.5;

  // Abgleich: Passt die gemessene Position zum erkannten Containing Block?
  const TOL = 1;
  const details: string[] = [];
  let ok = true;
  const expect = (label: string, measured: number, expected: number) => {
    const good = Math.abs(measured - expected) <= TOL;
    if (!good) ok = false;
    details.push(`${label}: gemessen ${fmt(measured)}, erwartet ${fmt(expected)}${good ? '' : ' ✗'}`);
  };
  const ml = px(cs.marginLeft) || 0;
  const mr = px(cs.marginRight) || 0;
  const mt = px(cs.marginTop) || 0;
  const mb = px(cs.marginBottom) || 0;
  let check: Measured['check'] = null;
  if (pos === 'absolute' || pos === 'fixed') {
    const L = px(cs.left);
    const R = px(cs.right);
    const T = px(cs.top);
    const B = px(cs.bottom);
    if (!Number.isNaN(L)) expect('links', target.x, cb.x + L + ml);
    else if (!Number.isNaN(R)) expect('rechts', target.x + target.w, cb.x + cb.w - R - mr);
    if (!Number.isNaN(T)) expect('oben', target.y, cb.y + T + mt);
    else if (!Number.isNaN(B)) expect('unten', target.y + target.h, cb.y + cb.h - B - mb);
    check = { ok, details };
  } else if (pos === 'static' || pos === 'relative') {
    const dx = pos === 'relative' ? px(cs.left) || 0 : 0;
    const dy = pos === 'relative' ? px(cs.top) || 0 : 0;
    expect('links', target.x, cb.x + ml + dx);
    expect('oben', target.y, beforeBottom + mt + dy);
    check = { ok, details };
  }
  const wPct = /%$/.test(box.style.width) ? parseFloat(box.style.width) : NaN;
  if (check && !Number.isNaN(wPct)) {
    expect('Breite', target.w, (cb.w * wPct) / 100);
    check = { ok, details };
  }
  const expectedOut = pos === 'absolute' || pos === 'fixed';
  if (check && expectedOut !== outOfFlow) {
    check = { ok: false, details: [...details, 'Fluss: Messung passt nicht zur position'] };
  }

  return {
    pos,
    cbKind,
    cbName: cbEl ? nameOf(cbEl) : null,
    cbReasons,
    skipped,
    cb,
    target,
    top: cs.top,
    left: cs.left,
    right: cs.right,
    bottom: cs.bottom,
    width: cs.width,
    outOfFlow,
    offsetParent: nameOf(box.offsetParent),
    check,
  };
}

/** Containing-Block-Finder: Welcher Vorfahre wird zum Containing Block, und worauf beziehen sich Prozentwerte? */
export default function PositionPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));
  const setFlag = (anc: AncestorKey, key: FlagKey) => (v: boolean) => setS((p) => ({ ...p, [anc]: { ...p[anc], [key]: v } }));

  const ruleFor = (anc: AncestorKey) => {
    const lines = FLAGS.filter((f) => s[anc][f.key]).map((f) => `  ${f.css}`);
    return `.${anc} {\n${lines.length ? lines.join('\n') : '  /* nichts gesetzt: position: static */'}\n}`;
  };
  const boxLines = [
    `position: ${s.pos};`,
    ...(['top', 'right', 'bottom', 'left'] as const).filter((k) => s[k] !== 'auto').map((k) => `${k}: ${s[k]};`),
    ...(s.width !== 'auto' ? [`width: ${s.width};`] : []),
    ...(s.marginAuto ? ['margin: auto;'] : []),
  ];
  const css = `${ruleFor('a')}\n${ruleFor('b')}\n.box {\n${boxLines.map((l) => `  ${l}`).join('\n')}\n}`;

  // Die Breite steht zusätzlich inline am Ziel, damit die Messung den Prozentwert direkt lesen kann
  const html = HTML.replace('<div class="box">', `<div class="box" style="width:${s.width}">`);

  // Hervorhebung des gemessenen Containing Blocks (nur Darstellung)
  let highlight = '';
  if (m) {
    if (m.cbKind === 'viewport' || m.cbKind === 'icb') highlight = '.vp{display:block}';
    else if (m.cbName && m.cbName in NAMES) {
      const sel = m.cbName === 'page' ? '.page' : `.${m.cbName}`;
      highlight =
        m.cbKind === 'padding'
          ? `${sel}{background:#fff3c4;box-shadow:inset 0 0 0 3px #c21366}`
          : `${sel}{background:linear-gradient(#fff3c4,#fff3c4) content-box,#fff;box-shadow:inset 0 0 0 1px #c21366}`;
      highlight += `\n${sel}>.tag::after{content:" \\2190  Containing Block";color:#c21366}`;
    }
  }
  const previewCss = `${VISUAL_CSS}\n${css}\n${highlight}`;

  const onRender = useCallback((doc: Document) => setM(measure(doc)), []);

  const cbLabel = (mm: Measured) =>
    mm.cbKind === 'viewport'
      ? 'Viewport (iframe)'
      : mm.cbKind === 'icb'
        ? 'Initial Containing Block'
        : `${NAMES[mm.cbName ?? ''] ?? mm.cbName}, ${mm.cbKind === 'padding' ? 'Padding Box' : 'Content Box'}`;

  const pctHint = (k: 'top' | 'left' | 'right' | 'bottom', mm: Measured) => {
    const v = s[k];
    if (!v.endsWith('%')) return v === 'auto' ? 'auto: Browser rechnet den Wert aus' : undefined;
    if (s.pos === 'static') return 'wirkt bei static nicht';
    if (s.pos === 'sticky') return `${v} vom Scrollport (hier: iframe)`;
    const base = k === 'top' || k === 'bottom' ? mm.cb.h : mm.cb.w;
    return `${v} × ${fmt(base)}px (${k === 'top' || k === 'bottom' ? 'Höhe' : 'Breite'} des CB)`;
  };

  const computed: ComputedValue[] = m
    ? [
        { label: 'Containing Block', value: cbLabel(m), hint: m.cbReasons.join(', ') || 'kein Vorfahre erfüllt die Bedingung' },
        { label: 'Rechteck des CB', value: fmtRect(m.cb), hint: 'x, y · Breite × Höhe, relativ zum iframe' },
        { label: 'Rechteck des Ziels', value: fmtRect(m.target), hint: 'Border Box, getBoundingClientRect()' },
        { label: 'top / left', value: `${m.top} / ${m.left}`, hint: [pctHint('top', m), pctHint('left', m)].filter(Boolean).join(' · ') || 'getComputedStyle()' },
        { label: 'right / bottom', value: `${m.right} / ${m.bottom}`, hint: 'getComputedStyle()' },
        {
          label: 'width',
          value: m.width,
          hint: s.width.endsWith('%') ? `${s.width} × ${fmt(m.cb.w)}px (Breite des CB)` : 'auto',
        },
        {
          label: 'Aus dem Fluss?',
          value: m.outOfFlow ? 'ja' : 'nein',
          hint: m.outOfFlow ? '„Geschwister danach“ rückt nach oben' : 'Platz bleibt reserviert',
        },
        {
          label: 'offsetParent',
          value: m.offsetParent === 'null' ? 'null' : (NAMES[m.offsetParent] ?? m.offsetParent),
          hint:
            m.offsetParent === 'null' && m.cbKind === 'viewport'
              ? 'null, weil der CB der Viewport ist'
              : m.offsetParent === (m.cbName ?? 'body')
                ? 'gleiches Element wie der CB'
                : 'nicht dasselbe wie der Containing Block',
        },
        ...(m.check
          ? [
              {
                label: 'Abgleich',
                value: m.check.ok ? 'passt' : 'weicht ab',
                hint: m.check.ok ? 'gemessene Position = CB + Insets (±1px)' : m.check.details.filter((d) => d.endsWith('✗')).join('; '),
              },
            ]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Containing-Block-Finder"
      task={
        <p>
          Wähle eine <code>position</code> für das Ziel und schalte auf den Vorfahren A und B Eigenschaften ein. Der gelb markierte Bereich
          ist der Containing Block. Finde heraus, welche Schalter <code>absolute</code> beeinflussen und welche <code>fixed</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="position des Ziels"
            value={s.pos}
            options={[
              { value: 'static', label: 'static' },
              { value: 'relative', label: 'relative' },
              { value: 'absolute', label: 'absolute' },
              { value: 'fixed', label: 'fixed' },
              { value: 'sticky', label: 'sticky' },
            ]}
            onChange={set('pos')}
          />
          <div className="pos-insets">
            <Select label="top" value={s.top} options={INSETS} onChange={set('top')} />
            <Select label="right" value={s.right} options={INSETS} onChange={set('right')} />
            <Select label="bottom" value={s.bottom} options={INSETS} onChange={set('bottom')} />
            <Select label="left" value={s.left} options={INSETS} onChange={set('left')} />
          </div>
          <Select label="width" value={s.width} options={WIDTHS} onChange={set('width')} />
          <Toggle label="margin: auto" checked={s.marginAuto} onChange={set('marginAuto')} hint="zentriert mit inset: 0 und fester Breite" />
          {(['a', 'b'] as const).map((anc) => (
            <fieldset key={anc} className="pos-anc">
              <legend className="pos-anc-legend">Vorfahre {NAMES[anc]}</legend>
              {FLAGS.map((f) => (
                <Toggle key={f.key} label={f.label} hint={f.hint} checked={s[anc][f.key]} onChange={setFlag(anc, f.key)} />
              ))}
            </fieldset>
          ))}
        </>
      }
      preview={<LivePreview title="Vorschau: Containing-Block-Finder" html={html} css={previewCss} minHeight={320} onRender={onRender} />}
      computed={computed}
      result={m ? <Explanation s={s} m={m} /> : null}
      code={[
        { lang: 'html', code: SHOWN_HTML },
        { lang: 'css', code: css },
      ]}
      note={
        <>
          Alle Werte misst dein Browser live in der Vorschau. Den Containing Block bestimmt die Demo aus den berechneten Styles der Vorfahren
          (nicht über <code>offsetParent</code>) und gleicht ihn danach mit der gemessenen Position ab. Die Vorschau ist ein iframe:{' '}
          <code>fixed</code> bezieht sich auf den Viewport des iframes, nicht auf dein Browserfenster. Farben und Beschriftungen dienen nur der
          Darstellung.
        </>
      }
    />
  );
}

function Explanation({ s, m }: { s: State; m: Measured }) {
  const name = (n: string | null) => <strong>{n ? (NAMES[n] ?? n) : ''}</strong>;
  const parts: ReactNode[] = [];
  const pctNote = (
    <p key="pct">
      Prozentwerte bei <code>left</code>, <code>right</code> und <code>width</code> beziehen sich auf die Breite des Containing Blocks (
      {fmt(m.cb.w)}px), bei <code>top</code> und <code>bottom</code> auf seine Höhe ({fmt(m.cb.h)}px).
    </p>
  );

  if (s.pos === 'static') {
    parts.push(
      <p key="s">
        Bei <code>static</code> wirken <code>top</code>, <code>right</code>, <code>bottom</code> und <code>left</code> nicht. Das Ziel bleibt
        im normalen Fluss. Einen Containing Block hat es trotzdem: die <strong>Content Box</strong> von {name(m.cbName)}, dem nächsten
        Block-Container. Darauf bezieht sich <code>width: {s.width}</code>.
      </p>,
    );
  } else if (s.pos === 'relative') {
    parts.push(
      <p key="r">
        <code>relative</code> verschiebt das Ziel von seiner normalen Stelle aus. Die Geschwister merken davon nichts: Der Platz bleibt
        reserviert, „Geschwister danach“ bleibt, wo es ist. Containing Block ist die <strong>Content Box</strong> von {name(m.cbName)}.
      </p>,
      pctNote,
    );
    if (s.left !== 'auto' && s.right !== 'auto')
      parts.push(
        <p key="lr">
          <code>left</code> und <code>right</code> sind beide gesetzt. Bei <code>relative</code> gewinnt in links-nach-rechts-Text{' '}
          <code>left</code>, <code>right</code> wird ignoriert.
        </p>,
      );
  } else if (s.pos === 'sticky') {
    parts.push(
      <p key="st">
        <code>sticky</code> verhält sich wie <code>relative</code>, bis beim Scrollen eine Schwelle erreicht ist. In dieser Vorschau scrollt
        nichts. Deshalb bleibt das Ziel meist an seiner normalen Stelle. Für <code>width</code> zählt die Content Box von {name(m.cbName)}.
        Mehr dazu in der Lektion <Link href="/css/sticky/">position: sticky</Link>.
      </p>,
    );
  } else {
    const isFixed = s.pos === 'fixed';
    if (m.cbName) {
      parts.push(
        <p key="cb">
          Containing Block ist die <strong>Padding Box</strong> von {name(m.cbName)}, weil dort <code>{m.cbReasons.join(', ')}</code> gilt.{' '}
          {isFixed
            ? 'Für fixed zählen nur Eigenschaften wie transform, filter, contain oder will-change, nicht position.'
            : 'Für absolute reicht jede position außer static, aber auch transform, filter, contain und will-change.'}
        </p>,
      );
    } else if (isFixed) {
      parts.push(
        <p key="vp">
          Kein Vorfahre hat <code>transform</code>, <code>filter</code>, <code>contain</code> oder <code>will-change</code>. Deshalb ist der{' '}
          <strong>Viewport</strong> der Containing Block, hier der Viewport des iframes.
        </p>,
      );
    } else {
      parts.push(
        <p key="icb">
          Kein Vorfahre ist positioniert oder hat <code>transform</code> &amp; Co. Deshalb ist der <strong>Initial Containing Block</strong>{' '}
          der Containing Block. Er hat die Größe des Viewports (hier: das iframe) und liegt am Anfang des Dokuments.
        </p>,
      );
    }
    if (m.skipped.length)
      parts.push(
        <p key="sk">
          Übersprungen: {m.skipped.map((x, i) => <span key={x.name}>{i > 0 && '; '}{NAMES[x.name] ?? x.name}: {x.note}</span>)}.
        </p>,
      );
    parts.push(
      <p key="flow">
        Das Ziel ist aus dem Fluss genommen. „Geschwister danach“ rückt direkt unter „Geschwister davor“.
      </p>,
      pctNote,
    );
    if (s.width === 'auto' && s.left !== 'auto' && s.right !== 'auto')
      parts.push(
        <p key="stretch">
          <code>left</code> und <code>right</code> sind gesetzt, <code>width</code> ist <code>auto</code>: Das Ziel wird zwischen beiden
          Kanten aufgespannt.
        </p>,
      );
    if (m.offsetParent !== (m.cbName ?? (isFixed ? 'null' : 'body')))
      parts.push(
        <p key="op">
          Achtung: <code>offsetParent</code> zeigt hier {m.offsetParent === 'null' ? <code>null</code> : name(m.offsetParent)}, nicht den
          Containing Block.
        </p>,
      );
  }
  if (s.pos !== 'absolute' && s.pos !== 'fixed' && m.offsetParent !== m.cbName)
    parts.push(
      <p key="op2">
        <code>offsetParent</code> ist {name(m.offsetParent)}, nicht der Containing Block: Es meint den nächsten positionierten Vorfahren (oder{' '}
        <code>body</code>), nicht die Content Box des Block-Containers.
      </p>,
    );
  return <>{parts}</>;
}
