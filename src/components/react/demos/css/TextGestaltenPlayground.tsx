'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/text-gestalten.css';

// Text-Messer: Ausrichtung, Abstände, text-transform, Dekoration und Kürzen in der Vorschau.
// Die Seite misst im iframe nach: ob der Text wirklich gekürzt ist (scrollWidth/scrollHeight),
// wie viele Zeilen gerendert sind und wie breit sie sind (Range-Rechtecke), wo die erste Zeile sitzt,
// und vergleicht das mit einem eigenen, vereinfachten Modell. Alles läuft nur auf eigenen Demo-Elementen.

type SampleId = 'titel' | 'teaser' | 'ueberschrift' | 'lang';
type Align = 'start' | 'end' | 'left' | 'right' | 'center' | 'justify';
type AlignLast = 'auto' | 'center' | 'justify';
type Dir = 'ltr' | 'rtl';
type Transform = 'none' | 'uppercase' | 'capitalize' | 'lowercase';
type Wrap = 'wrap' | 'balance' | 'pretty' | 'nowrap';
type DecoLine = 'underline' | 'none' | 'line-through' | 'underline overline';
type DecoStyle = 'solid' | 'dotted' | 'dashed' | 'wavy' | 'double';
type Thick = 'auto' | 'from-font' | '1px' | '3px' | '0.15em';
type Offset = 'auto' | '0.1em' | '0.25em' | '6px';
type Trunc = 'none' | 'ellipsis' | 'clamp';
type PresetId =
  | 'karte'
  | 'flex'
  | 'clamp'
  | 'balance'
  | 'grenze'
  | 'pretty'
  | 'justify'
  | 'uppercase'
  | 'link'
  | 'rtl'
  | 'eigene';

interface State {
  preset: PresetId;
  sample: SampleId;
  width: number;
  align: Align;
  alignLast: AlignLast;
  dir: Dir;
  /** letter-spacing in 1/100 em */
  ls: number;
  /** word-spacing in 1/100 em */
  ws: number;
  transform: Transform;
  wrap: Wrap;
  decoLine: DecoLine;
  decoStyle: DecoStyle;
  thick: Thick;
  offset: Offset;
  skipInk: boolean;
  trunc: Trunc;
  lines: number;
  flex: boolean;
  minw0: boolean;
}

const BASE: Omit<State, 'preset'> = {
  sample: 'teaser',
  width: 300,
  align: 'start',
  alignLast: 'auto',
  dir: 'ltr',
  ls: 0,
  ws: 0,
  transform: 'none',
  wrap: 'wrap',
  decoLine: 'underline',
  decoStyle: 'solid',
  thick: 'auto',
  offset: 'auto',
  skipInk: true,
  trunc: 'none',
  lines: 3,
  flex: false,
  minw0: false,
};

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'karte', label: 'Karten-Titel mit Ellipse', patch: { sample: 'titel', trunc: 'ellipsis', width: 260 } },
  { value: 'flex', label: 'Ellipse im Flex-Layout (Falle)', patch: { sample: 'titel', trunc: 'ellipsis', flex: true, minw0: false, width: 280 } },
  { value: 'clamp', label: 'Teaser mit -webkit-line-clamp: 3', patch: { sample: 'teaser', trunc: 'clamp', lines: 3, width: 280 } },
  { value: 'balance', label: 'Überschrift mit text-wrap: balance', patch: { sample: 'ueberschrift', wrap: 'balance', width: 520 } },
  { value: 'grenze', label: 'balance bei vielen Zeilen', patch: { sample: 'lang', wrap: 'balance', width: 260 } },
  { value: 'pretty', label: 'pretty gegen ein Wort in der letzten Zeile', patch: { sample: 'lang', wrap: 'pretty', width: 320 } },
  { value: 'justify', label: 'Blocksatz in schmaler Spalte', patch: { sample: 'teaser', align: 'justify', width: 220 } },
  { value: 'uppercase', label: 'uppercase, ß und Sperrung', patch: { sample: 'titel', transform: 'uppercase', ls: 8, width: 340 } },
  { value: 'link', label: 'Link ohne Unterstreichung', patch: { sample: 'teaser', decoLine: 'none' } },
  { value: 'rtl', label: 'text-align: start mit dir="rtl"', patch: { sample: 'ueberschrift', dir: 'rtl', align: 'start', width: 340 } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'karte', ...BASE, ...PRESETS[0].patch };

interface Sample {
  label: string;
  tag: 'p' | 'h2';
  /** Inhalt mit einem Link, fest vorgegeben (keine Eingabe) */
  html: string;
  /** Erwarteter textContent */
  plain: string;
}

const SAMPLES: Record<SampleId, Sample> = {
  titel: {
    label: 'Titel mit ß',
    tag: 'p',
    html: 'Neuer <a href="#fahrplan">Straßenbahn-Fahrplan</a> für die Weihnachtsmärkte in Köln und Düsseldorf',
    plain: 'Neuer Straßenbahn-Fahrplan für die Weihnachtsmärkte in Köln und Düsseldorf',
  },
  teaser: {
    label: 'Teaser (Absatz)',
    tag: 'p',
    html:
      'Barrierefreie Formulare: Warum <a href="#labels">Labels</a>, Fehlermeldungen und Fokus-Reihenfolge wichtiger sind als jede Animation und wie du sie in React und Angular sauber umsetzt.',
    plain:
      'Barrierefreie Formulare: Warum Labels, Fehlermeldungen und Fokus-Reihenfolge wichtiger sind als jede Animation und wie du sie in React und Angular sauber umsetzt.',
  },
  ueberschrift: {
    label: 'Überschrift (h2)',
    tag: 'h2',
    html: 'Text kürzen, ohne Inhalte vor <a href="#sr">Screenreadern</a> zu verstecken',
    plain: 'Text kürzen, ohne Inhalte vor Screenreadern zu verstecken',
  },
  lang: {
    label: 'Langer Absatz',
    tag: 'p',
    html:
      'Barrierefreie Formulare: Warum <a href="#labels">Labels</a>, Fehlermeldungen und Fokus-Reihenfolge wichtiger sind als jede Animation und wie du sie in React und Angular sauber umsetzt. Dazu gehören sichtbare Fehlertexte, die mit dem Feld verknüpft sind, und ein Fokus, der nach dem Absenden an der richtigen Stelle landet.',
    plain:
      'Barrierefreie Formulare: Warum Labels, Fehlermeldungen und Fokus-Reihenfolge wichtiger sind als jede Animation und wie du sie in React und Angular sauber umsetzt. Dazu gehören sichtbare Fehlertexte, die mit dem Feld verknüpft sind, und ein Fokus, der nach dem Absenden an der richtigen Stelle landet.',
  },
};

const LINK_COLOR = '#5b21b6';
// Großes scharfes S (U+1E9E) als Escape, nie als Literal
const CAPITAL_SHARP_S = String.fromCharCode(0x1e9e);

/* ---------- CSS und HTML ---------- */

const em = (n: number) => `${(n / 100).toFixed(2).replace(/0$/, '')}em`;

function buildCss(s: State) {
  const t: string[] = [];
  t.push(`  text-align: ${s.align};`);
  if (s.align === 'justify' && s.alignLast !== 'auto') t.push(`  text-align-last: ${s.alignLast};`);
  if (s.ls !== 0) t.push(`  letter-spacing: ${em(s.ls)};`);
  if (s.ws !== 0) t.push(`  word-spacing: ${em(s.ws)};`);
  if (s.transform !== 'none') t.push(`  text-transform: ${s.transform};`);
  if (s.trunc !== 'ellipsis' && s.wrap !== 'wrap') t.push(`  text-wrap: ${s.wrap};`);
  if (s.trunc === 'ellipsis') {
    t.push('  /* eine Zeile mit Ellipse */', '  overflow: hidden;', '  white-space: nowrap;', '  text-overflow: ellipsis;');
  } else if (s.trunc === 'clamp') {
    t.push(
      `  /* nach ${s.lines} Zeile${s.lines === 1 ? '' : 'n'} abschneiden */`,
      '  display: -webkit-box;',
      '  -webkit-box-orient: vertical;',
      `  -webkit-line-clamp: ${s.lines};`,
      '  overflow: hidden;',
    );
  }
  const a: string[] = [`  color: ${LINK_COLOR};`, `  text-decoration-line: ${s.decoLine};`];
  if (s.decoLine !== 'none') {
    if (s.decoStyle !== 'solid') a.push(`  text-decoration-style: ${s.decoStyle};`);
    if (s.thick !== 'auto') a.push(`  text-decoration-thickness: ${s.thick};`);
    if (s.offset !== 'auto') a.push(`  text-underline-offset: ${s.offset};`);
    if (!s.skipInk) a.push('  text-decoration-skip-ink: none;');
  }
  const flex = s.flex
    ? `
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.item {
  flex: 1;${s.minw0 ? '\n  min-width: 0;' : ''}
}`
    : '';
  return `.box {
  inline-size: min(100%, ${s.width}px);
}${flex}
.text {
${t.join('\n')}
}
.text a {
${a.join('\n')}
}`;
}

// Nur zur Darstellung und Messung, nicht im Code angezeigt.
// .ref: unsichtbare Kopie mit text-wrap: wrap und ohne Kürzung (Vergleich der Umbrüche).
// .nat: unsichtbare Kopie in einer Zeile (natürliche Breite für die Erwartung bei der Ellipse).
// .minc: unsichtbare Kopie mit min-content-Breite (längstes Wort).
// Alle drei stecken in .meas: unsichtbar und mit overflow: hidden, damit sie die Vorschau nicht verbreitern.
const VISUAL_CSS = `.box{position:relative;outline:1px dashed #8a7894;outline-offset:0}
.text{margin:0}
h2.text{font-size:1.5rem;line-height:1.25}
.item{position:relative}
.ico{flex:none;inline-size:24px;block-size:24px;border-radius:6px;background:#d6186f}
.probes{position:absolute;inset-inline-start:0;top:0;visibility:hidden;white-space:nowrap}
.pb{display:inline-block}
.pb-up{text-transform:uppercase}`;

const MEASURE_CSS = `
.meas{position:absolute;inset:0;overflow:hidden;visibility:hidden;pointer-events:none}
.text.ref{position:absolute;inset-inline:0;top:0;text-wrap:wrap;display:block;overflow:visible;-webkit-line-clamp:none;text-overflow:clip}
.text.nat{position:absolute;inset-inline-start:0;top:0;inline-size:max-content;white-space:nowrap;display:block;overflow:visible;-webkit-line-clamp:none}
.text.minc{position:absolute;inset-inline-start:0;top:0;inline-size:min-content;text-wrap:wrap;display:block;overflow:visible;-webkit-line-clamp:none}`;

function textEl(s: State, cls: string, extra = '') {
  const sm = SAMPLES[s.sample];
  return `<${sm.tag} class="${cls}"${extra}>${sm.html}</${sm.tag}>`;
}

function buildHtml(s: State, shown: boolean) {
  const dir = s.dir === 'rtl' ? ' dir="rtl"' : '';
  const main = textEl(s, 'text');
  if (shown) {
    if (s.flex)
      return `<div class="box"${dir}>
  <div class="row">
    <span class="ico"></span>
    <div class="item">
      ${main}
    </div>
  </div>
</div>`;
    return `<div class="box"${dir}>
  ${main}
</div>`;
  }
  const helpers = `<div class="meas" aria-hidden="true">${textEl(s, 'text ref')}${textEl(s, 'text nat')}${textEl(s, 'text minc')}</div>`;
  const inner = s.flex ? `<div class="row"><span class="ico"></span><div class="item">${main}${helpers}</div></div>` : `${main}${helpers}`;
  // Messproben: ß unter uppercase gegen SS und das große scharfe S (U+1E9E); letter-spacing mit und ohne
  const probes = `<div class="probes" aria-hidden="true"><span class="pb pb-up" lang="de">Straße</span> <span class="pb">STRASSE</span> <span class="pb">STRA${CAPITAL_SHARP_S}E</span> <span class="pb pls0">Text</span> <span class="pb pls" style="letter-spacing:${em(s.ls || 10)}">Text</span></div>`;
  return `<div class="box"${dir}>${inner}</div>${probes}`;
}

/* ---------- Messung ---------- */

interface Line {
  top: number;
  left: number;
  right: number;
  width: number;
  visible: boolean;
}

interface Measured {
  css: string;
  html: string;
  boxW: number;
  textCW: number;
  textSW: number;
  textCH: number;
  textSH: number;
  overflowX: string;
  lines: Line[];
  refLines: Line[];
  natW: number;
  /** min-content-Breite (längstes unteilbares Stück) */
  minCW: number;
  /** verfügbare Breite für den Text ohne Flex-Falle (Breite der Box minus Icon und Lücke) */
  avail: number;
  rowSW: number;
  rowCW: number;
  itemW: number;
  textContent: string;
  innerText: string;
  firstGap: { l: number; r: number } | null;
  /** erste sichtbare Zeile hat einen Wortzwischenraum */
  firstSpace: boolean;
  lastSpace: boolean;
  lastGap: { l: number; r: number } | null;
  cs: Record<string, string>;
  linkCs: Record<string, string>;
  textColor: string;
  sharpS: { up: number; ss: number; cap: number };
  lsProbe: { w0: number; w1: number; px: number; chars: number };
  clampStd: boolean;
}

const TEXT_PROPS = [
  'text-align',
  'text-align-last',
  'direction',
  'letter-spacing',
  'word-spacing',
  'text-transform',
  'white-space-collapse',
  'text-wrap-mode',
  'text-wrap-style',
  'text-overflow',
  'display',
  'overflow-x',
  '-webkit-line-clamp',
  'min-width',
];
const LINK_PROPS = ['text-decoration-line', 'text-decoration-style', 'text-decoration-thickness', 'text-underline-offset', 'text-decoration-skip-ink', 'color'];

function rangeWidth(doc: Document, el: Element) {
  const r = doc.createRange();
  r.selectNodeContents(el);
  return r.getBoundingClientRect().width;
}

/** Zeilen aus den Range-Rechtecken: Rechtecke mit (fast) gleicher Oberkante gehören zu einer Zeile */
function linesOf(doc: Document, el: HTMLElement): Line[] {
  const box = el.getBoundingClientRect();
  const bottom = box.top + el.clientHeight;
  const r = doc.createRange();
  r.selectNodeContents(el);
  const rects = Array.from(r.getClientRects()).filter((x) => x.width > 0 || x.height > 0);
  const out: Line[] = [];
  for (const x of rects) {
    // Rechtecke der Link-Box und ihres Texts liegen auf derselben Zeile
    const hit = out.find((l) => Math.abs(l.top - x.top) < Math.max(4, x.height * 0.5));
    if (hit) {
      hit.left = Math.min(hit.left, x.left);
      hit.right = Math.max(hit.right, x.right);
      hit.top = Math.min(hit.top, x.top);
    } else out.push({ top: x.top, left: x.left, right: x.right, width: 0, visible: true });
  }
  out.sort((a, b) => a.top - b.top);
  for (const l of out) {
    l.width = l.right - l.left;
    l.visible = l.top < bottom - 1;
    // relativ zur Inhaltsbox des Elements
    l.left -= box.left;
    l.right -= box.left;
    l.top -= box.top;
  }
  return out;
}

/** Hat die Zeile ein Leerzeichen mitten in der Zeile? Nur dann kann Blocksatz sie strecken. */
function lineHasInnerSpace(doc: Document, el: HTMLElement, line: Line): boolean {
  const box = el.getBoundingClientRect();
  const walker = doc.createTreeWalker(el, 4);
  const r = doc.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n.nodeValue ?? '';
    for (let i = 0; i < text.length; i++) {
      if (text[i] !== ' ') continue;
      r.setStart(n, i);
      r.setEnd(n, i + 1);
      const rect = r.getBoundingClientRect();
      const top = rect.top - box.top;
      if (top > line.top + 5) return false;
      const x = rect.left - box.left;
      if (Math.abs(top - line.top) < 5 && rect.width > 0 && x > line.left + 0.5 && rect.right - box.left < line.right - 0.5) return true;
    }
  }
  return false;
}

function parseRgb(c: string): [number, number, number] | null {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(c);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
/** Kontrast nach WCAG 2 (relative Luminanz) */
function contrast(a: string, b: string): number | null {
  const ca = parseRgb(a);
  const cb = parseRgb(b);
  if (!ca || !cb) return null;
  const lum = ([r, g, bl]: [number, number, number]) => {
    const f = (v: number) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl);
  };
  const la = lum(ca);
  const lb = lum(cb);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const TOL = 1;

/* ---------- Modell ---------- */

type Side = 'links' | 'rechts' | 'mittig' | 'voll' | 'unklar';

function classify(g: { l: number; r: number } | null): Side {
  if (!g) return 'unklar';
  if (g.l < 1.5 && g.r < 1.5) return 'voll';
  if (Math.abs(g.l - g.r) < 2) return 'mittig';
  if (g.l < 1.5) return 'links';
  if (g.r < 1.5) return 'rechts';
  return 'unklar';
}

function physical(a: 'start' | 'end' | 'left' | 'right' | 'center', dir: Dir): Side {
  if (a === 'center') return 'mittig';
  if (a === 'left') return 'links';
  if (a === 'right') return 'rechts';
  const startSide: Side = dir === 'ltr' ? 'links' : 'rechts';
  const endSide: Side = dir === 'ltr' ? 'rechts' : 'links';
  return a === 'start' ? startSide : endSide;
}

/** Erwartete Lage einer Zeile laut CSS Text 3. last: letzte Zeile des Absatzes */
function expectedSide(s: State, last: boolean): Side {
  if (s.align !== 'justify') return physical(s.align, s.dir);
  if (!last) return 'voll';
  if (s.alignLast === 'justify') return 'voll';
  if (s.alignLast === 'center') return 'mittig';
  return physical('start', s.dir);
}

/* ---------- Komponente ---------- */

/** Playground: Text-Messer */
export default function TextGestaltenPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const [handled] = useState(() => new WeakSet<Document>());

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };

  const css = buildCss(s);
  const fullCss = `${VISUAL_CSS}\n${css}\n${MEASURE_CSS}`;
  const html = buildHtml(s, false);

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const style = doc.getElementById('pg-css');
      const t = doc.querySelector<HTMLElement>('.text:not(.ref):not(.nat)');
      const ref = doc.querySelector<HTMLElement>('.text.ref');
      const nat = doc.querySelector<HTMLElement>('.text.nat');
      const minc = doc.querySelector<HTMLElement>('.text.minc');
      const box = doc.querySelector<HTMLElement>('.box');
      const link = t?.querySelector('a');
      if (!win || !style || !t || !ref || !nat || !minc || !box || !link) return;
      // Links in der Vorschau sollen das iframe nicht navigieren
      if (!handled.has(doc)) {
        handled.add(doc);
        doc.addEventListener('click', (e) => {
          const target = e.target as Element | null;
          if (target && target.nodeType === 1 && target.closest('a[href]')) e.preventDefault();
        });
      }
      const cs = win.getComputedStyle(t);
      const lcs = win.getComputedStyle(link);
      const row = doc.querySelector<HTMLElement>('.row');
      const ico = doc.querySelector<HTMLElement>('.ico');
      const item = doc.querySelector<HTMLElement>('.item');
      const boxW = box.clientWidth;
      const gap = row ? parseFloat(win.getComputedStyle(row).columnGap) || 0 : 0;
      const avail = row && ico ? boxW - ico.getBoundingClientRect().width - gap : boxW;

      const lines = linesOf(doc, t);
      const refLines = linesOf(doc, ref);
      const tRect = t.getBoundingClientRect();
      const contentW = t.clientWidth;
      const gapOf = (l: Line | undefined) => (l ? { l: l.left, r: contentW - l.right } : null);
      const visible = lines.filter((l) => l.visible);

      const pbs = Array.from(doc.querySelectorAll<HTMLElement>('.probes .pb'));
      const pw = pbs.map((p) => rangeWidth(doc, p));
      const lsPx = parseFloat(win.getComputedStyle(pbs[4]).letterSpacing) || 0;
      const out: Record<string, string> = {};
      for (const p of TEXT_PROPS) out[p] = cs.getPropertyValue(p);
      const lout: Record<string, string> = {};
      for (const p of LINK_PROPS) lout[p] = lcs.getPropertyValue(p);

      setM({
        css: style.textContent ?? '',
        html: doc.body.innerHTML,
        boxW,
        textCW: t.clientWidth,
        textSW: t.scrollWidth,
        textCH: t.clientHeight,
        textSH: t.scrollHeight,
        overflowX: cs.overflowX,
        lines,
        refLines,
        natW: nat.getBoundingClientRect().width,
        minCW: minc.getBoundingClientRect().width,
        avail,
        rowSW: row ? row.scrollWidth : 0,
        rowCW: row ? row.clientWidth : 0,
        itemW: item ? item.getBoundingClientRect().width : tRect.width,
        textContent: t.textContent ?? '',
        innerText: t.innerText,
        firstGap: gapOf(visible[0]),
        firstSpace: visible[0] ? lineHasInnerSpace(doc, t, visible[0]) : false,
        lastSpace: lines.length ? lineHasInnerSpace(doc, t, lines[lines.length - 1]) : false,
        lastGap: gapOf(lines[lines.length - 1]),
        cs: out,
        linkCs: lout,
        textColor: cs.color,
        sharpS: { up: pw[0], ss: pw[1], cap: pw[2] },
        lsProbe: { w0: pw[3], w1: pw[4], px: lsPx, chars: 4 },
        clampStd: !!win.CSS?.supports?.('line-clamp', '3'),
      });
    },
    [handled],
  );

  const fresh = m && m.css === fullCss && m.html === html ? m : null;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'text-align', value: fresh.cs['text-align'], hint: `direction: ${fresh.cs.direction}` },
        ...(s.align === 'justify' ? [{ label: 'text-align-last', value: fresh.cs['text-align-last'] }] : []),
        { label: 'letter-spacing', value: fresh.cs['letter-spacing'], hint: s.ls === 0 ? 'Bei 0 meldet getComputedStyle „normal“ (CSS Text 3)' : 'em in px umgerechnet' },
        { label: 'word-spacing', value: fresh.cs['word-spacing'] },
        { label: 'text-transform', value: fresh.cs['text-transform'] },
        {
          label: 'white-space-collapse / text-wrap-mode',
          value: `${fresh.cs['white-space-collapse'] || '–'} / ${fresh.cs['text-wrap-mode'] || '–'}`,
          hint: 'Langformen von white-space',
        },
        { label: 'text-wrap-style', value: fresh.cs['text-wrap-style'] || 'unbekannt' },
        { label: 'display', value: fresh.cs.display },
        { label: 'overflow-x / text-overflow', value: `${fresh.cs['overflow-x']} / ${fresh.cs['text-overflow']}` },
        { label: '-webkit-line-clamp', value: fresh.cs['-webkit-line-clamp'] || '–' },
        { label: 'line-clamp ohne Präfix', value: fresh.clampStd ? 'unterstützt' : 'nicht unterstützt', hint: 'CSS.supports("line-clamp", "3")' },
        {
          label: 'Link: Dekoration',
          value: `${fresh.linkCs['text-decoration-line']} ${fresh.linkCs['text-decoration-style']}`,
          hint: `thickness ${fresh.linkCs['text-decoration-thickness']}, offset ${fresh.linkCs['text-underline-offset']}, skip-ink ${fresh.linkCs['text-decoration-skip-ink']}`,
        },
        ...(s.flex ? [{ label: 'min-width (Flex-Item)', value: s.minw0 ? '0px' : 'auto', hint: 'am .item gesetzt' }] : []),
      ]
    : [];

  return (
    <Playground
      title="Text-Messer"
      task={
        <p>
          Stell Ausrichtung, Abstände, <code>text-transform</code>, Dekoration und die Art des Kürzens ein und zieh die Breite der Box. Die Seite
          misst in der Vorschau nach: Ist der Text wirklich gekürzt? Wie viele Zeilen gibt es, wie breit sind sie, wo sitzt die erste? Und steht der
          ganze Text noch im DOM? Ein eigenes, vereinfachtes Modell sagt vorher, was passieren sollte. Weicht die Messung ab, siehst du einen
          Hinweis.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Szenario" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Select
            label="Text"
            value={s.sample}
            options={(Object.keys(SAMPLES) as SampleId[]).map((k) => ({ value: k, label: SAMPLES[k].label }))}
            onChange={(v) => set({ sample: v })}
          />
          <Slider label="Breite der Box" value={s.width} min={120} max={640} step={10} unit="px" onChange={(v) => set({ width: v })} />
          <Segmented
            label="Kürzen"
            value={s.trunc}
            options={[
              { value: 'none', label: 'nicht' },
              { value: 'ellipsis', label: 'Ellipse' },
              { value: 'clamp', label: 'line-clamp' },
            ]}
            onChange={(v) => set({ trunc: v })}
          />
          {s.trunc === 'clamp' && <Slider label="-webkit-line-clamp" value={s.lines} min={1} max={6} onChange={(v) => set({ lines: v })} />}
          <Toggle label="In einer Flex-Zeile mit Icon" checked={s.flex} onChange={(v) => set({ flex: v })} />
          {s.flex && <Toggle label="min-width: 0 am Flex-Item" checked={s.minw0} onChange={(v) => set({ minw0: v })} />}
          <Select
            label="text-align"
            value={s.align}
            options={(['start', 'end', 'left', 'right', 'center', 'justify'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ align: v })}
          />
          {s.align === 'justify' && (
            <Segmented
              label="text-align-last"
              value={s.alignLast}
              options={(['auto', 'center', 'justify'] as const).map((v) => ({ value: v, label: v }))}
              onChange={(v) => set({ alignLast: v })}
            />
          )}
          <Segmented
            label="dir an der Box"
            value={s.dir}
            options={[
              { value: 'ltr', label: 'ltr' },
              { value: 'rtl', label: 'rtl' },
            ]}
            onChange={(v) => set({ dir: v })}
          />
          <Slider label="letter-spacing" value={s.ls} min={-5} max={30} unit=" / 100 em" onChange={(v) => set({ ls: v })} />
          <Slider label="word-spacing" value={s.ws} min={0} max={50} step={5} unit=" / 100 em" onChange={(v) => set({ ws: v })} />
          <Select
            label="text-transform"
            value={s.transform}
            options={(['none', 'uppercase', 'capitalize', 'lowercase'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ transform: v })}
          />
          <Select
            label={s.trunc === 'ellipsis' ? 'text-wrap (bei Ellipse ohne Wirkung)' : 'text-wrap'}
            value={s.wrap}
            options={[
              { value: 'wrap', label: 'wrap (Standard)' },
              { value: 'balance', label: 'balance' },
              { value: 'pretty', label: 'pretty' },
              { value: 'nowrap', label: 'nowrap' },
            ]}
            onChange={(v) => set({ wrap: v })}
          />
          <Select
            label="Link: text-decoration-line"
            value={s.decoLine}
            options={(['underline', 'none', 'line-through', 'underline overline'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => set({ decoLine: v })}
          />
          {s.decoLine !== 'none' && (
            <>
              <Select
                label="text-decoration-style"
                value={s.decoStyle}
                options={(['solid', 'dotted', 'dashed', 'wavy', 'double'] as const).map((v) => ({ value: v, label: v }))}
                onChange={(v) => set({ decoStyle: v })}
              />
              <Select
                label="text-decoration-thickness"
                value={s.thick}
                options={(['auto', 'from-font', '1px', '3px', '0.15em'] as const).map((v) => ({ value: v, label: v }))}
                onChange={(v) => set({ thick: v })}
              />
              <Select
                label="text-underline-offset"
                value={s.offset}
                options={(['auto', '0.1em', '0.25em', '6px'] as const).map((v) => ({ value: v, label: v }))}
                onChange={(v) => set({ offset: v })}
              />
              <Toggle label="text-decoration-skip-ink: auto" hint="aus = none, Linie läuft durch g, p, y" checked={s.skipInk} onChange={(v) => set({ skipInk: v })} />
            </>
          )}
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Text mit Ausrichtung, Dekoration und Kürzung"
          html={html}
          css={fullCss}
          minHeight={140}
          onRender={onRender}
        />
      }
      aside={fresh ? <Report s={s} m={fresh} /> : null}
      computed={computed}
      result={fresh ? <Explain s={s} m={fresh} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: buildHtml(s, true) },
      ]}
      note={
        <>
          Gemessen wird in der Vorschau: Kürzung über <code>scrollWidth</code>/<code>clientWidth</code> und <code>scrollHeight</code>/
          <code>clientHeight</code>, Zeilen über die Rechtecke einer Range um den Text (<code>getClientRects()</code>), Werte über getComputedStyle
          des iframes. Zum Vergleich steckt in der Vorschau eine unsichtbare Kopie des Texts mit <code>text-wrap: wrap</code> und ohne Kürzung,
          dazu eine einzeilige Kopie für die natürliche Breite. Das Modell ist vereinfacht: Es kennt nur die Regeln aus dem Text oben. Die
          Unterstreichung selbst malt der Browser, ihre Lage lässt sich über das DOM nicht messen. Dafür zeigt die Seite nur die berechneten Werte.
        </>
      }
    />
  );
}

/* ---------- Bericht unter der Vorschau ---------- */

interface Row {
  id: string;
  what: ReactNode;
  expected: string;
  measured: string;
  /** true: Messung passt zum Modell, false: Abweichung, null: kein klares Modell */
  ok: boolean | null;
}

function buildRows(s: State, m: Measured): Row[] {
  const rows: Row[] = [];
  const inlineOver = m.textSW > m.textCW;
  const blockOver = m.textSH > m.textCH;
  const clipped = m.overflowX !== 'visible';

  // 1. Gekürzt?
  if (s.trunc === 'ellipsis') {
    const availForText = s.flex && !s.minw0 ? Infinity : m.avail;
    const border = Math.abs(m.natW - m.avail) < TOL;
    const exp = m.natW > availForText + TOL;
    rows.push({
      id: 'trunc',
      what: 'Ellipse sichtbar (gekürzt)?',
      expected: border ? 'Grenzfall' : exp ? 'ja' : s.flex && !s.minw0 && m.natW > m.avail ? 'nein (Flex-Item wächst mit)' : 'nein',
      measured: `${inlineOver ? 'ja' : 'nein'}: scrollWidth ${m.textSW} / clientWidth ${m.textCW}`,
      ok: border ? null : exp === inlineOver,
    });
  } else if (s.trunc === 'clamp') {
    const exp = m.refLines.length > s.lines;
    rows.push({
      id: 'trunc',
      what: `Nach ${s.lines} Zeile${s.lines === 1 ? '' : 'n'} gekürzt?`,
      expected: `${exp ? 'ja' : 'nein'} (${m.refLines.length} Zeilen ohne Kürzung)`,
      measured: `${blockOver ? 'ja' : 'nein'}: scrollHeight ${m.textSH} / clientHeight ${m.textCH}`,
      ok: exp === blockOver,
    });
    const vis = m.lines.filter((l) => l.visible).length;
    rows.push({
      id: 'vis',
      what: 'Sichtbare Zeilen',
      expected: String(Math.min(s.lines, m.refLines.length)),
      measured: `${vis} von ${m.lines.length} im Layout`,
      ok: vis === Math.min(s.lines, m.refLines.length),
    });
  } else {
    // Ohne Kürzung läuft Text über, wenn er nicht umbrechen darf (nowrap) oder ein Wort länger ist als die Box (min-content)
    const nowrap = s.wrap === 'nowrap';
    const need = nowrap ? m.natW : m.minCW;
    // Im Flex-Item ohne min-width: 0 wächst das Item mit, der Text selbst läuft dann nicht über
    const availForText = s.flex && !s.minw0 ? Infinity : m.avail;
    const border = Math.abs(need - availForText) < TOL;
    const exp = need > availForText + TOL;
    rows.push({
      id: 'trunc',
      what: 'Läuft seitlich über?',
      expected: border ? 'Grenzfall' : exp ? (nowrap ? 'ja, sichtbar (nowrap)' : `ja, sichtbar (längstes Wort ${fmt(m.minCW)}px)`) : 'nein',
      measured: `${inlineOver ? 'ja' : 'nein'}${inlineOver && !clipped ? ', sichtbar' : ''}: scrollWidth ${m.textSW} / clientWidth ${m.textCW}`,
      ok: border ? null : exp === inlineOver,
    });
  }

  // 2. Flex-Zeile
  if (s.flex) {
    // Mindestbreite des Items mit min-width: auto: eine Zeile bei nowrap/Ellipse, sonst das längste Wort
    const need = s.trunc === 'ellipsis' || s.wrap === 'nowrap' ? m.natW : m.minCW;
    const exp = !s.minw0 && need > m.avail + TOL;
    const over = m.rowSW > m.rowCW + 1;
    rows.push({
      id: 'flex',
      what: 'Flex-Zeile läuft über die Box hinaus?',
      expected: exp ? 'ja (min-width: auto)' : 'nein',
      measured: `${over ? 'ja' : 'nein'}: Item ${fmt(m.itemW)}px, verfügbar ${fmt(m.avail)}px`,
      ok: Math.abs(need - m.avail) < TOL ? null : exp === over,
    });
  }

  // 3. Ausrichtung (bei Ellipse und überlaufenden Zeilen nicht sinnvoll)
  if (s.trunc !== 'ellipsis' && !(inlineOver && s.trunc === 'none') && m.lines.length > 0) {
    const visLines = m.lines.filter((l) => l.visible);
    const oneLine = m.lines.length === 1;
    // Eine Zeile ohne Wortzwischenraum kann Blocksatz nicht strecken: Sie bleibt am Anfang
    const expFirst = s.align === 'justify' && !oneLine && !m.firstSpace ? physical('start', s.dir) : expectedSide(s, oneLine);
    const gotFirst = classify(m.firstGap);
    // Füllt eine Zeile die Box fast ganz, ist sie bei jeder Ausrichtung "voll": dann gibt es nichts zu prüfen
    const nearlyFull = m.firstGap ? m.firstGap.l + m.firstGap.r < 3 : false;
    rows.push({
      id: 'align1',
      what: 'Lage der ersten Zeile',
      expected: expFirst,
      measured: m.firstGap ? `${gotFirst} (Abstand links ${fmt(m.firstGap.l)}, rechts ${fmt(m.firstGap.r)})` : '–',
      ok: nearlyFull && expFirst !== 'voll' ? null : gotFirst === expFirst,
    });
    if (!oneLine && visLines.length === m.lines.length) {
      const expLast = s.align === 'justify' && s.alignLast === 'justify' && !m.lastSpace ? physical('start', s.dir) : expectedSide(s, true);
      const gotLast = classify(m.lastGap);
      const lastFull = m.lastGap ? m.lastGap.l + m.lastGap.r < 3 : false;
      rows.push({
        id: 'alignL',
        what: 'Lage der letzten Zeile',
        expected: expLast,
        measured: m.lastGap ? `${gotLast} (links ${fmt(m.lastGap.l)}, rechts ${fmt(m.lastGap.r)})` : '–',
        ok: lastFull && expLast !== 'voll' ? null : gotLast === expLast,
      });
    }
  }

  // 4. balance / pretty gegen auto
  if (s.trunc === 'none' && (s.wrap === 'balance' || s.wrap === 'pretty') && m.lines.length > 1) {
    const changed = m.lines.map((l) => Math.round(l.width)).join() !== m.refLines.map((l) => Math.round(l.width)).join();
    rows.push({
      id: 'count',
      what: `Zeilenzahl ${s.wrap} / auto`,
      expected: s.wrap === 'balance' && m.refLines.length <= 5 ? 'gleich (Pflicht bis 5 Zeilen)' : 'meist gleich',
      measured: `${m.lines.length} / ${m.refLines.length}`,
      ok: s.wrap === 'balance' && m.refLines.length <= 5 ? m.lines.length === m.refLines.length : null,
    });
    if (s.wrap === 'balance') {
      const n = m.refLines.length;
      rows.push({
        id: 'bal',
        what: 'Umbrüche geändert?',
        expected: n <= 6 ? 'möglich' : n <= 10 ? 'Chromium: nein, Firefox: möglich (MDN)' : 'nein (laut MDN über 10 Zeilen in keinem Browser)',
        measured: changed ? 'ja' : 'nein, wie text-wrap: auto',
        ok: n > 10 ? !changed : null,
      });
    } else {
      rows.push({
        id: 'pre',
        what: 'Umbrüche geändert?',
        expected: 'nur wenn es etwas zu verbessern gibt',
        measured: changed ? 'ja' : 'nein, wie text-wrap: auto',
        ok: null,
      });
    }
  }

  // 5. letter-spacing am Zeilenende
  if (s.ls !== 0) {
    const n = (m.lsProbe.w1 - m.lsProbe.w0) / m.lsProbe.px;
    const got = Math.round(n);
    rows.push({
      id: 'ls',
      what: 'letter-spacing: wie oft eingefügt bei 4 Buchstaben?',
      expected: '3 (CSS Text 3: nicht am Zeilenende)',
      measured: `${fmt(n, 2)} (Breite ${fmt(m.lsProbe.w0)} → ${fmt(m.lsProbe.w1)}px)`,
      ok: got === 3,
    });
  }

  // 6. ß in Großbuchstaben
  if (s.transform === 'uppercase') {
    const asSS = Math.abs(m.sharpS.up - m.sharpS.ss) < 0.5;
    const asCap = Math.abs(m.sharpS.up - m.sharpS.cap) < 0.5;
    rows.push({
      id: 'ss',
      what: '„Straße“ mit uppercase',
      expected: 'STRASSE (Unicode-Großschreibung)',
      measured: asSS ? 'so breit wie STRASSE' : asCap ? `so breit wie STRA${CAPITAL_SHARP_S}E` : `${fmt(m.sharpS.up)}px, passt zu keiner Probe`,
      ok: asSS,
    });
  }

  // 7. Text vollständig im DOM
  const plain = SAMPLES[s.sample].plain;
  rows.push({
    id: 'dom',
    what: 'textContent vollständig?',
    expected: `ja, ${plain.length} Zeichen`,
    measured: m.textContent === plain ? `ja, ${m.textContent.length} Zeichen` : `nein, ${m.textContent.length} Zeichen`,
    ok: m.textContent === plain,
  });
  return rows;
}

function Report({ s, m }: { s: State; m: Measured }) {
  const rows = buildRows(s, m);
  const bad = rows.filter((r) => r.ok === false);
  const maxW = Math.max(m.textCW, ...m.lines.map((l) => l.width), 1);
  const showRef = s.trunc === 'none' && (s.wrap === 'balance' || s.wrap === 'pretty');
  const sd = (ls: Line[]) => {
    if (ls.length < 2) return 0;
    const free = ls.map((l) => m.textCW - l.width);
    const avg = free.reduce((a, b) => a + b, 0) / free.length;
    return Math.sqrt(free.reduce((a, b) => a + (b - avg) ** 2, 0) / free.length);
  };
  const shown = m.lines.slice(0, 14);
  return (
    <div className="pg-diagram txg-out">
      <h4 className="txg-sub">Zeilen laut Range-Rechtecken</h4>
      <ol className="txg-bars" aria-label="Breite jeder gerenderten Zeile">
        {shown.map((l, i) => (
          <li key={i} className={l.visible ? undefined : 'txg-hidden'}>
            <span className="txg-bar-label">
              {i + 1}. {fmt(l.width)}px{l.visible ? '' : ' (versteckt)'}
            </span>
            <span className="txg-track" aria-hidden="true">
              <span className="txg-bar" style={{ width: `${Math.min(100, (l.width / maxW) * 100)}%` }} />
              {m.textCW < maxW && <span className="txg-edge" style={{ left: `${(m.textCW / maxW) * 100}%` }} />}
            </span>
          </li>
        ))}
      </ol>
      {m.lines.length > shown.length && <p className="txg-legend">… und {m.lines.length - shown.length} weitere Zeilen.</p>}
      <p className="txg-legend">
        Inhaltsbreite des Texts: {m.textCW}px. {m.textCW < maxW ? 'Der senkrechte Strich markiert sie. ' : ''}
        {m.lines.some((l) => !l.visible) && 'Versteckte Zeilen sind gerendert, aber abgeschnitten. '}
        {showRef && (
          <>
            Gleichmäßigkeit (Standardabweichung des freien Platzes pro Zeile): {s.wrap} {fmt(sd(m.lines))}px, auto {fmt(sd(m.refLines))}px. Letzte
            Zeile: {s.wrap} {fmt(m.lines[m.lines.length - 1]?.width ?? 0)}px, auto {fmt(m.refLines[m.refLines.length - 1]?.width ?? 0)}px.
          </>
        )}
      </p>
      {showRef && (
        <>
          <h4 className="txg-sub">Zum Vergleich: dieselbe Box mit text-wrap: auto</h4>
          <ol className="txg-bars" aria-label="Zeilenbreiten mit text-wrap: auto">
            {m.refLines.slice(0, 14).map((l, i) => (
              <li key={i}>
                <span className="txg-bar-label">
                  {i + 1}. {fmt(l.width)}px
                </span>
                <span className="txg-track" aria-hidden="true">
                  <span className="txg-bar txg-bar-ref" style={{ width: `${Math.min(100, (l.width / maxW) * 100)}%` }} />
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      <div className="txg-table-wrap" tabIndex={0} role="region" aria-label="Erwartung und Messung, waagerecht scrollbar">
        <table className="txg-table">
          <caption>Erwartet laut Modell, gemessen in der Vorschau</caption>
          <thead>
            <tr>
              <th scope="col">Prüfung</th>
              <th scope="col">erwartet</th>
              <th scope="col">gemessen</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.what}</th>
                <td>{r.expected}</td>
                <td className={r.ok === false ? 'txg-bad' : undefined}>
                  {r.measured}
                  {r.ok === false ? ' (≠)' : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bad.length === 0 ? (
        <p className="txg-ok">Alle eindeutigen Prüfungen stimmen mit dem Modell überein.</p>
      ) : (
        <p className="txg-warn" role="status">
          Abweichung bei: {bad.map((r) => (typeof r.what === 'string' ? r.what : r.id)).join(', ')}. Die Erklärung steht unter „Was passiert gerade?“.
        </p>
      )}
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({ s, m }: { s: State; m: Measured }) {
  const parts: ReactNode[] = [];
  const inlineOver = m.textSW > m.textCW;
  const blockOver = m.textSH > m.textCH;
  const truncated = (s.trunc === 'ellipsis' && inlineOver) || (s.trunc === 'clamp' && blockOver);

  if (s.trunc === 'ellipsis') {
    if (s.flex && !s.minw0 && m.natW > m.avail + TOL) {
      parts.push(
        <p key="flex">
          Keine Ellipse, obwohl <code>overflow</code>, <code>white-space</code> und <code>text-overflow</code> stimmen. Das Flex-Item{' '}
          <code>.item</code> hat <code>min-width: auto</code> und wird deshalb nicht schmaler als sein Inhalt: {fmt(m.itemW)}px statt{' '}
          {fmt(m.avail)}px. Der Text passt also in seine Box, nur die ganze Zeile ragt aus der gestrichelten Box. Schalte{' '}
          <code>min-width: 0</code> ein. Mehr in{' '}
          <Link href="/css/flex-min-width/">Automatische Mindestgröße und min-width: 0</Link>.
        </p>,
      );
    } else if (inlineOver) {
      parts.push(
        <p key="el">
          Die Zeile wäre {fmt(m.natW)}px breit, die Box hat {m.textCW}px. <code>white-space: nowrap</code> verhindert den Umbruch,{' '}
          <code>overflow: hidden</code> schneidet ab, <code>text-overflow: ellipsis</code> zeigt „…“ innerhalb der Box. Die Range um den Text
          meldet trotzdem die volle Breite: Der Text ist komplett gesetzt, nur nicht sichtbar.
        </p>,
      );
    } else {
      parts.push(
        <p key="fit">
          Der Text passt in eine Zeile ({fmt(m.natW)}px bei {m.textCW}px Platz). Ohne Überlauf zeigt <code>text-overflow</code> nichts an.
          Zieh die Box schmaler.
        </p>,
      );
    }
  } else if (s.trunc === 'clamp') {
    parts.push(
      <p key="cl">
        {blockOver ? (
          <>
            Ohne Kürzung hätte der Text {m.refLines.length} Zeilen. Sichtbar sind {m.lines.filter((l) => l.visible).length}, die restlichen sind
            trotzdem gesetzt: Die Range findet {m.lines.length} Zeilen. <code>scrollHeight</code> ({m.textSH}px) ist größer als{' '}
            <code>clientHeight</code> ({m.textCH}px). Daran erkennst du in JavaScript, ob gekürzt wurde.
          </>
        ) : (
          <>
            Der Text hat nur {m.refLines.length} Zeile{m.refLines.length === 1 ? '' : 'n'}, die Grenze liegt bei {s.lines}. Es gibt nichts zu
            kürzen, und es erscheint keine Ellipse.
          </>
        )}{' '}
        getComputedStyle meldet für <code>display</code> hier <code>{m.cs.display}</code>
        {m.cs.display !== '-webkit-box' ? ', nicht -webkit-box. So setzt dein Browser die alte Kombination intern um.' : '.'}{' '}
        {m.clampStd ? 'Dein Browser kennt auch line-clamp ohne Präfix.' : 'line-clamp ohne Präfix kennt dein Browser nicht.'}
      </p>,
    );
  } else if (s.wrap === 'nowrap' && inlineOver) {
    parts.push(
      <p key="nw">
        <code>text-wrap: nowrap</code> ohne <code>overflow</code>: Der Text läuft sichtbar aus der Box. Bei überlangen Zeilen richtet der
        Browser laut CSS Text 3 am Anfang aus, egal was in <code>text-align</code> steht.
      </p>,
    );
  }

  if (s.trunc === 'none' && s.wrap !== 'nowrap' && inlineOver) {
    parts.push(
      <p key="word">
        Die Box ist schmaler als das längste Wort ({fmt(m.minCW)}px gegen {m.textCW}px). Der Browser bricht nur an erlaubten Stellen um,
        das Wort ragt deshalb sichtbar heraus. Abhilfe schaffen <code>overflow-wrap: anywhere</code> oder <code>hyphens: auto</code>, siehe{' '}
        <Link href="/css/overflow-umbruch/">Overflow und Textumbruch</Link>.
      </p>,
    );
  }

  if (truncated) {
    parts.push(
      <p key="a11y">
        Sichtbar fehlt Text, im DOM nicht: <code>textContent</code> hat alle {m.textContent.length} Zeichen. Screenreader lesen den ganzen Text.
        Sehende brauchen einen eigenen Weg dorthin, etwa einen Link zur Detailseite oder „Mehr anzeigen“. Ein <code>title</code>-Tooltip reicht
        nicht: Er erscheint laut HTML-Spezifikation oft nur mit der Maus, nicht mit Tastatur oder Touch.
      </p>,
    );
  }

  if (s.trunc === 'none' && s.wrap === 'balance' && m.lines.length > 1) {
    const n = m.refLines.length;
    const changed = m.lines.map((l) => Math.round(l.width)).join() !== m.refLines.map((l) => Math.round(l.width)).join();
    parts.push(
      <p key="bal">
        <code>balance</code> verteilt den freien Platz gleichmäßiger auf die Zeilen, die Zeilenzahl bleibt ({m.lines.length} gegen{' '}
        {n} bei auto). {changed ? 'Die Umbrüche haben sich geändert.' : 'Die Umbrüche sind genau wie bei auto.'}{' '}
        {n > 6 && !changed && 'Bei mehr als sechs Zeilen balanciert Chromium laut MDN nicht, Firefox bis zehn. Die Spezifikation erlaubt das ab mehr als zehn Zeilen.'}
        {n <= 6 && !changed && 'Manchmal ist auto schon so gleichmäßig, wie es geht.'}
      </p>,
    );
  }
  if (s.trunc === 'none' && s.wrap === 'pretty') {
    const lastA = m.refLines[m.refLines.length - 1]?.width ?? 0;
    const lastP = m.lines[m.lines.length - 1]?.width ?? 0;
    parts.push(
      <p key="pre">
        <code>pretty</code> darf mehrere Zeilen gemeinsam betrachten, z.B. um eine sehr kurze letzte Zeile zu vermeiden. Letzte Zeile: {fmt(lastP)}px
        gegen {fmt(lastA)}px bei auto.{' '}
        {m.cs['text-wrap-style'] !== 'pretty' && 'Dein Browser kennt pretty nicht und nimmt auto (laut MDN-Kompatibilitätsdaten fehlt es in Firefox, geprüft Dezember 2026).'}
      </p>,
    );
  }

  if (s.align === 'justify' && !inlineOver) {
    parts.push(
      <p key="just">
        Blocksatz streckt alle Zeilen außer der letzten auf volle Breite. Die letzte richtet sich nach <code>text-align-last</code>
        {s.alignLast === 'auto' ? ' (auto: am Anfang)' : ''}. In schmalen Spalten entstehen große Lücken. MDN weist darauf hin, dass ungleiche
        Wortabstände für Menschen mit Legasthenie schwer lesbar sind. <code>hyphens: auto</code> mit passendem <code>lang</code> hilft, siehe{' '}
        <Link href="/css/overflow-umbruch/">Overflow und Textumbruch</Link>.
      </p>,
    );
  } else if (s.align !== 'center' && s.align !== 'justify' && (s.dir === 'rtl' || s.align !== 'start')) {
    parts.push(
      <p key="dir">
        <code>text-align: {s.align}</code> mit <code>dir=&quot;{s.dir}&quot;</code>:{' '}
        {s.align === 'start' || s.align === 'end'
          ? `start und end folgen der Schreibrichtung. Hier landet ${s.align} ${physical(s.align, s.dir)}.`
          : `${s.align} bleibt bei jeder Schreibrichtung auf seiner Seite. Für mehrsprachige Seiten ist start oder end meist die bessere Wahl.`}{' '}
        Mehr in <Link href="/css/logical-properties/">Logical Properties</Link>.
      </p>,
    );
  }

  if (s.ls !== 0) {
    const n = Math.round((m.lsProbe.w1 - m.lsProbe.w0) / m.lsProbe.px);
    parts.push(
      <p key="ls">
        <code>letter-spacing</code>: Die Probe „Text“ wird um {fmt(m.lsProbe.w1 - m.lsProbe.w0)}px breiter, also {n}-mal {fmt(m.lsProbe.px, 2)}px.{' '}
        {n === 4
          ? 'Dein Browser hängt den Abstand auch hinter den letzten Buchstaben. Der aktuelle Entwurf von CSS Text 3 sagt, am Zeilenende soll er wegfallen. Folge: Zentrierter Text sitzt um den halben Abstand zu weit links.'
          : n === 3
            ? 'Am Zeilenende fällt der Abstand weg, wie es der aktuelle Entwurf von CSS Text 3 verlangt.'
            : ''}
      </p>,
    );
  }

  if (s.transform !== 'none') {
    parts.push(
      <p key="tt">
        <code>text-transform: {s.transform}</code> ändert nur die Darstellung. <code>textContent</code> bleibt „{m.textContent.slice(0, 40)}
        {m.textContent.length > 40 ? '…' : ''}“, <code>innerText</code> liefert die umgewandelte Fassung „{m.innerText.slice(0, 40)}
        {m.innerText.length > 40 ? '…' : ''}“ (laut HTML-Spezifikation wendet innerText text-transform an).
        {s.transform === 'uppercase' &&
          ` „Straße“ wird zu ${Math.abs(m.sharpS.up - m.sharpS.ss) < 0.5 ? '„STRASSE“' : 'etwas anderem als „STRASSE“'}: so breit gemessen wie die Probe.`}
      </p>,
    );
  }

  const ratio = contrast(m.linkCs.color, m.textColor);
  if (s.decoLine === 'none') {
    parts.push(
      <p key="link" className="txg-warn-inline">
        Der Link ist nur noch an der Farbe zu erkennen. Kontrast Linkfarbe zu Textfarbe: {ratio ? `${fmt(ratio, 2)}:1` : 'nicht berechenbar'}
        {ratio && ratio < 3 ? ', also unter 3:1' : ''}. WCAG 1.4.1 verlangt ein Merkmal neben der Farbe, die Technik G183 lässt Links ohne
        Unterstreichung nur ab 3:1 zum umgebenden Text zu. Mehr in <Link href="/accessibility/farbe-kontrast/">Farbe und Kontrast</Link>.
      </p>,
    );
  } else if (s.decoLine === 'line-through') {
    parts.push(
      <p key="lt">
        <code>line-through</code> sieht aus wie gelöschter Text. Für die Bedeutung „gelöscht“ gibt es <code>&lt;del&gt;</code> oder{' '}
        <code>&lt;s&gt;</code>. Als Link-Stil ist es irreführend. <code>text-decoration-skip-ink</code> wirkt laut Spezifikation nicht auf
        Durchstreichungen.
      </p>,
    );
  }

  if (parts.length === 0) parts.push(<p key="none">Alles im Standard: Der Text bricht um, richtet sich am Anfang aus, der Link ist unterstrichen.</p>);
  return <>{parts}</>;
}
