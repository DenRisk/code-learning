'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Preset = 'absatz' | 'url' | 'wort' | 'shy' | 'code' | 'bild' | 'tabelle';
type Ov = 'visible' | 'hidden' | 'clip' | 'scroll' | 'auto';
type Ws = 'normal' | 'nowrap' | 'pre' | 'pre-wrap' | 'pre-line' | 'break-spaces';
type Ow = 'normal' | 'break-word' | 'anywhere';
type Wb = 'normal' | 'break-all' | 'keep-all';
type Hy = 'none' | 'manual' | 'auto';
type To = 'clip' | 'ellipsis';
type Clamp = '0' | '2' | '3';

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'absatz', label: 'Langer Absatz' },
  { value: 'url', label: 'Lange URL' },
  { value: 'wort', label: 'Langes deutsches Wort' },
  { value: 'shy', label: 'Langes Wort mit &shy;' },
  { value: 'code', label: 'Code mit Einrückung' },
  { value: 'bild', label: 'Breites Bild (480 px)' },
  { value: 'tabelle', label: 'Breite Tabelle' },
];

const OV_OPTIONS: { value: Ov; label: string }[] = [
  { value: 'visible', label: 'visible' },
  { value: 'hidden', label: 'hidden' },
  { value: 'clip', label: 'clip' },
  { value: 'scroll', label: 'scroll' },
  { value: 'auto', label: 'auto' },
];

const SHY = '&shy;';
// Texte der Vorschau. Alles steht direkt in .box, damit text-overflow und line-clamp greifen.
const TEXT: Record<'absatz' | 'url' | 'wort' | 'shy', string> = {
  absatz:
    'Overflow entsteht, wenn der Inhalt mehr Platz braucht, als die Box hat. Dann entscheidet CSS: Der Inhalt ragt sichtbar heraus, wird abgeschnitten oder bekommt Scrollbalken.',
  url: 'Doku: https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-wrap',
  wort: 'Die Donaudampfschifffahrtsgesellschaftskapitänsmütze hängt am Haken.',
  shy: `Die Donau${SHY}dampf${SHY}schiff${SHY}fahrts${SHY}gesellschafts${SHY}kapitäns${SHY}mütze hängt am Haken.`,
};
const CODE = 'function begruessen(name) {\n    return `Hallo ${name}, schön, dass du da bist!`;\n}';

// Breites Bild (480 × 90). Als SVG-Data-URL, damit nichts nachgeladen wird.
const IMG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="90" viewBox="0 0 480 90"><rect width="480" height="90" fill="#fde7c8"/><path d="M0 90 120 30l70 40 60-30 110 50 120-60v60z" fill="#d9a35b"/><text x="12" y="26" font-family="monospace" font-size="16" fill="#1e1226">480 × 90</text></svg>`;
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(IMG_SVG)}`;

const TABLE_ROWS = `<tr><th>Bestellnummer</th><th>Datum</th><th>Status</th><th>Betrag</th></tr>
  <tr><td>A-2026-004711</td><td>03.12.2026</td><td>versendet</td><td>149,90 €</td></tr>`;

const isTextPreset = (p: Preset) => p === 'absatz' || p === 'url' || p === 'wort' || p === 'shy' || p === 'code';
const hasLongToken = (p: Preset) => p === 'url' || p === 'wort' || p === 'shy';
const SCROLLABLE: readonly string[] = ['hidden', 'scroll', 'auto'];

const START = {
  preset: 'absatz' as Preset,
  width: 220,
  perAxis: false,
  ov: 'visible' as Ov,
  ox: 'hidden' as Ov,
  oy: 'visible' as Ov,
  to: 'clip' as To,
  clamp: '0' as Clamp,
  ws: 'normal' as Ws,
  ow: 'normal' as Ow,
  wb: 'normal' as Wb,
  hy: 'manual' as Hy,
};
type State = typeof START;

// Nur zur Darstellung, steht nicht im gezeigten Code. max-width hält die Box in schmalen Vorschauen sichtbar.
const VISUAL_CSS = `.box{max-width:100%;background:#bfe0ff;color:#1e1226}
.box:focus-visible{outline:3px solid #d6186f;outline-offset:2px}
table{border-collapse:collapse;background:#fff}
th,td{padding:2px 6px;border:1px solid #8a7695;text-align:left}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

export interface OverflowMeasured {
  cw: number;
  ch: number;
  sw: number;
  sh: number;
  /** Breite der Box laut getBoundingClientRect (Border Box) */
  bw: number;
  /** Berechnete Werte (getComputedStyle) */
  ox: string;
  oy: string;
  textOverflow: string;
  /** Breite des senkrechten / Höhe des waagerechten Scrollbalkens */
  sbV: number;
  sbH: number;
  /** Zeilen gesamt und Zeilen innerhalb der Padding Box (nur Text) */
  lines: number;
  linesInside: number;
  /** Längstes Wort: Teile nach Zeilen und wie weit es über die Padding Box ragt */
  word: string;
  wordParts: string[];
  wordOver: number;
  /** Platz unter der Box, den sichtbarer Überlauf braucht */
  below: number;
}

/** Playground: overflow, text-overflow, line-clamp, white-space, overflow-wrap, word-break und hyphens. Der Browser misst live. */
export default function OverflowPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<OverflowMeasured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const isText = isTextPreset(s.preset);
  const clamp = s.clamp !== '0';
  const sx = s.perAxis ? s.ox : s.ov;
  const sy = s.perAxis ? s.oy : s.ov;
  // Bekommt die Box sichtbare Scrollbalken? Dann muss sie per Tastatur erreichbar sein (MDN: tabindex="0").
  const anyScrollable = SCROLLABLE.includes(sx) || SCROLLABLE.includes(sy);
  const scrollUi = sx === 'scroll' || sx === 'auto' || sy === 'scroll' || sy === 'auto' || (anyScrollable && (sx === 'visible' || sy === 'visible'));

  const lines: string[] = [];
  lines.push('  box-sizing: border-box;');
  lines.push(`  width: ${s.width}px;`);
  lines.push(clamp ? '  height: auto; /* Höhe kommt aus den Zeilen */' : '  height: 120px;');
  lines.push('  padding: 10px;');
  lines.push('  border: 2px solid #5b4a63;');
  if (s.perAxis) {
    lines.push(`  overflow-x: ${s.ox};`);
    lines.push(`  overflow-y: ${s.oy};`);
  } else lines.push(`  overflow: ${s.ov};`);
  if (s.to === 'ellipsis') lines.push('  text-overflow: ellipsis;');
  if (clamp) {
    lines.push('  display: -webkit-box;');
    lines.push('  -webkit-box-orient: vertical;');
    lines.push(`  -webkit-line-clamp: ${s.clamp};`);
  }
  if (s.ws !== 'normal') lines.push(`  white-space: ${s.ws};`);
  if (s.ow !== 'normal') lines.push(`  overflow-wrap: ${s.ow};`);
  if (s.wb !== 'normal') lines.push(`  word-break: ${s.wb};`);
  if (s.hy !== 'manual') lines.push(`  hyphens: ${s.hy};`);
  const css = `.box {\n${lines.join('\n')}\n}${s.preset === 'code' ? '\n.box.code {\n  font: 14px/1.5 ui-monospace, monospace;\n}' : ''}`;

  const stageCss = m && m.below > 0 ? `\n.stage{padding-bottom:${Math.ceil(m.below)}px}` : '';

  const a11y = scrollUi ? ' tabindex="0" role="region" aria-label="Beispielbox"' : '';
  const cls = s.preset === 'code' ? 'box code' : 'box';
  let inner: string;
  let shownInner: string;
  if (s.preset === 'bild') {
    inner = `<img src="${IMG_SRC}" width="480" height="90" alt="Breites Beispielbild, 480 Pixel breit">`;
    shownInner = '<img src="banner.svg" width="480" height="90" alt="…">';
  } else if (s.preset === 'tabelle') {
    inner = `<table>${TABLE_ROWS}</table>`;
    shownInner = `<table>\n  ${TABLE_ROWS}\n</table>`;
  } else if (s.preset === 'code') {
    inner = CODE;
    shownInner = CODE;
  } else {
    inner = TEXT[s.preset];
    shownInner = TEXT[s.preset];
  }
  const html = `<div class="stage"><div class="${cls}" lang="de"${a11y}>${inner}</div></div>`;
  const shownHtml =
    s.preset === 'code' || s.preset === 'tabelle'
      ? `<div class="${cls}" lang="de"${a11y}>${shownInner}</div>`
      : `<div class="${cls}" lang="de"${a11y}>\n  ${shownInner}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    const win = doc.defaultView;
    if (!box || !win) return;
    const cs = win.getComputedStyle(box);
    const px = (v: string) => parseFloat(v) || 0;
    const bl = px(cs.borderLeftWidth);
    const br = px(cs.borderRightWidth);
    const bt = px(cs.borderTopWidth);
    const bb = px(cs.borderBottomWidth);
    const rect = box.getBoundingClientRect();
    const lineHeight = px(cs.lineHeight) || 24;

    // Zeilen: Rechtecke aller Textstücke, nach ihrer Oberkante gruppiert
    const groupTops = (tops: number[]) => {
      const sorted = [...tops].sort((a, b) => a - b);
      const groups: number[] = [];
      for (const t of sorted) if (!groups.length || t - groups[groups.length - 1] > lineHeight / 2) groups.push(t);
      return groups;
    };
    let lineCount = 0;
    let inside = 0;
    const padTop = rect.top + bt;
    const padBottom = padTop + box.clientHeight;
    const hasText = box.querySelector('img, table') === null;
    if (hasText) {
      const range = doc.createRange();
      range.selectNodeContents(box);
      const rects = [...range.getClientRects()].filter((r) => r.height > 0);
      const groups = groupTops(rects.map((r) => r.top));
      lineCount = groups.length;
      inside = groups.filter((t) => t + lineHeight / 2 > padTop && t + lineHeight / 2 < padBottom).length;
    }

    // Längstes Wort (ohne Leerzeichen) im ersten Textknoten: Wo bricht es um, wie weit ragt es heraus?
    let word = '';
    let wordParts: string[] = [];
    let wordOver = 0;
    const tn = box.firstChild;
    if (hasText && tn && tn.nodeType === 3) {
      const text = tn.textContent ?? '';
      let best: RegExpExecArray | null = null;
      for (const mt of text.matchAll(/\S+/g)) if (!best || mt[0].length > best[0].length) best = mt as RegExpExecArray;
      if (best) {
        const start = best.index ?? 0;
        const tops: number[] = [];
        const chars: { c: string; top: number; right: number }[] = [];
        const r = doc.createRange();
        for (let i = 0; i < best[0].length; i++) {
          // Zeile von Zeichen i: unterste Zeile des Bereichs vom Wortanfang bis einschließlich i.
          // Ein Bereich über nur ein Zeichen liefert am Zeilenanfang teils Rechtecke der vorigen Zeile mit.
          r.setStart(tn, start);
          r.setEnd(tn, start + i + 1);
          const rs = [...r.getClientRects()].filter((x) => x.height > 0 && x.width > 0);
          if (!rs.length) continue;
          const last = rs.reduce((p, x) => (x.top > p.top + 0.5 ? x : p));
          tops.push(last.top);
          chars.push({ c: best[0][i], top: last.top, right: Math.max(...rs.map((x) => x.right)) });
        }
        const groups = groupTops(tops);
        const nearest = (t: number) => groups.reduce((bi, g, gi) => (Math.abs(g - t) < Math.abs(groups[bi] - t) ? gi : bi), 0);
        const parts = groups.map(() => '');
        for (const ch of chars) parts[nearest(ch.top)] += ch.c;
        word = best[0].replace(/\u00AD/g, '');
        wordParts = parts.map((p) => p.replace(/\u00AD/g, '')).filter(Boolean);
        const maxRight = Math.max(...chars.map((c) => c.right));
        wordOver = Math.max(0, maxRight - (rect.left + bl) + box.scrollLeft - box.clientWidth);
      }
    }

    const ox = cs.overflowX;
    const oy = cs.overflowY;
    // Sichtbarer Überlauf nach unten braucht Platz in der Vorschau
    const below = oy === 'visible' ? Math.max(0, box.scrollHeight - box.clientHeight) : 0;
    setM({
      cw: box.clientWidth,
      ch: box.clientHeight,
      sw: box.scrollWidth,
      sh: box.scrollHeight,
      bw: rect.width,
      ox,
      oy,
      textOverflow: cs.textOverflow,
      sbV: Math.max(0, Math.round(box.offsetWidth - bl - br - box.clientWidth)),
      sbH: Math.max(0, Math.round(box.offsetHeight - bt - bb - box.clientHeight)),
      lines: lineCount,
      linesInside: inside,
      word,
      wordParts,
      wordOver,
      below,
    });
  }, []);

  const ovX = m ? m.sw - m.cw : 0;
  const ovY = m ? m.sh - m.ch : 0;
  const isScroller = m ? SCROLLABLE.includes(m.ox) || SCROLLABLE.includes(m.oy) : false;

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'Platz in der Box',
          value: `${fmt(m.cw)} × ${fmt(m.ch)} px`,
          hint:
            m.bw < s.width - 0.5
              ? `clientWidth × clientHeight. Box von der Vorschau auf ${fmt(m.bw)}px begrenzt`
              : 'clientWidth × clientHeight: Inhalt + Padding, ohne Scrollbalken',
        },
        { label: 'Platz für den Inhalt', value: `${fmt(m.sw)} × ${fmt(m.sh)} px`, hint: 'scrollWidth × scrollHeight' },
        {
          label: 'Überlauf',
          value: ovX > 0 || ovY > 0 ? [ovX > 0 ? `waagerecht ${fmt(ovX)}px` : '', ovY > 0 ? `senkrecht ${fmt(ovY)}px` : ''].filter(Boolean).join(', ') : 'keiner',
          hint: 'scrollWidth − clientWidth bzw. scrollHeight − clientHeight',
        },
        { label: 'overflow-x / overflow-y', value: `${m.ox} / ${m.oy}`, hint: 'berechnet, getComputedStyle()' },
        { label: 'Scroll-Container', value: isScroller ? 'ja' : 'nein', hint: 'ja, wenn eine Achse hidden, scroll oder auto ist' },
        ...(isScroller
          ? [
              {
                label: 'Scrollbalken',
                value: m.sbV || m.sbH ? [m.sbV ? `senkrecht ${m.sbV}px` : '', m.sbH ? `waagerecht ${m.sbH}px` : ''].filter(Boolean).join(', ') : 'nehmen keinen Platz',
                hint: 'offsetWidth − Border − clientWidth',
              },
            ]
          : []),
        ...(m.lines > 0
          ? [{ label: 'Zeilen', value: `${m.lines} (${m.linesInside} in der Box)`, hint: 'gezählt über Range.getClientRects()' }]
          : []),
        ...(hasLongToken(s.preset) && m.wordParts.length
          ? [
              {
                label: 'Längstes Wort',
                value: m.wordParts.length > 1 ? `${m.wordParts.length} Teile` : m.wordOver > 0.5 ? `ragt ${fmt(m.wordOver)}px heraus` : 'passt in eine Zeile',
                hint: m.wordParts.length > 1 ? m.wordParts.join(' | ') : 'nicht umbrochen',
              },
            ]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Overflow und Textumbruch"
      task={
        <p>
          Wähle einen Inhalt und zieh die Box schmaler. Probier dann die <code>overflow</code>-Werte und die Umbruch-Eigenschaften
          aus. Beobachte, ob der Inhalt überläuft, ob die Box zum Scroll-Container wird und wie das lange Wort umbricht. Beim
          Wort mit <code>&amp;shy;</code>: Vergleiche <code>hyphens: none</code> und <code>manual</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Inhalt" value={s.preset} options={PRESETS} onChange={set('preset')} />
          <Slider label="Breite der Box" value={s.width} min={80} max={400} step={10} unit="px" onChange={set('width')} />
          <Toggle label="overflow-x und overflow-y einzeln" checked={s.perAxis} onChange={set('perAxis')} />
          {s.perAxis ? (
            <>
              <Select label="overflow-x" value={s.ox} options={OV_OPTIONS} onChange={set('ox')} />
              <Select label="overflow-y" value={s.oy} options={OV_OPTIONS} onChange={set('oy')} />
            </>
          ) : (
            <Segmented label="overflow" value={s.ov} options={OV_OPTIONS} onChange={set('ov')} />
          )}
          <Segmented
            label="text-overflow"
            value={s.to}
            options={[
              { value: 'clip', label: 'clip' },
              { value: 'ellipsis', label: 'ellipsis' },
            ]}
            onChange={set('to')}
          />
          <Segmented
            label="-webkit-line-clamp"
            value={s.clamp}
            options={[
              { value: '0', label: 'aus' },
              { value: '2', label: '2' },
              { value: '3', label: '3' },
            ]}
            onChange={set('clamp')}
          />
          <Select
            label="white-space"
            value={s.ws}
            options={(['normal', 'nowrap', 'pre', 'pre-wrap', 'pre-line', 'break-spaces'] as const).map((v) => ({ value: v, label: v }))}
            onChange={set('ws')}
          />
          <Segmented
            label="overflow-wrap"
            value={s.ow}
            options={(['normal', 'break-word', 'anywhere'] as const).map((v) => ({ value: v, label: v }))}
            onChange={set('ow')}
          />
          <Segmented
            label="word-break"
            value={s.wb}
            options={(['normal', 'break-all', 'keep-all'] as const).map((v) => ({ value: v, label: v }))}
            onChange={set('wb')}
          />
          <Segmented
            label="hyphens"
            value={s.hy}
            options={(['none', 'manual', 'auto'] as const).map((v) => ({ value: v, label: v }))}
            onChange={set('hy')}
          />
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Overflow und Textumbruch"
          html={html}
          css={`${VISUAL_CSS}${stageCss}\n${css}`}
          minHeight={200}
          onRender={onRender}
        />
      }
      computed={computed}
      result={m ? <Explain s={s} m={m} isText={isText} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Alle Werte misst dein Browser live in der Vorschau: <code>clientWidth</code>, <code>scrollWidth</code>, die berechneten{' '}
          <code>overflow</code>-Werte mit <code>getComputedStyle</code> und die Zeilen über <code>Range.getClientRects()</code>. Ob die
          Ellipse erscheint, kann ein Skript nicht direkt messen. Die Erklärung leitet es aus den Regeln und den gemessenen Werten ab.
          Hintergrundfarbe und <code>max-width: 100%</code> der Box (in schmalen Vorschauen) dienen nur der Darstellung.{' '}
          <code>word-break: break-word</code> fehlt, weil der Wert laut CSS Text veraltet ist. Das standardisierte{' '}
          <code>line-clamp</code> ohne Präfix fehlt, weil es laut MDN-Kompatibilitätsdaten (geprüft Dezember 2026) noch kein Browser
          ohne Flag oder Vorschauversion unterstützt.
        </>
      }
    />
  );
}

const ovDesc: Record<string, ReactNode> = {
  visible: <>Der Überstand bleibt sichtbar und ragt über den Rand.</>,
  hidden: (
    <>
      Abgeschnitten an der Padding Box, ohne Scrollbalken. Scrollen geht trotzdem: per Skript (<code>scrollTop</code>) oder wenn
      der Fokus auf ein verstecktes Element springt.
    </>
  ),
  clip: <>Abgeschnitten, aber kein Scroll-Container. Auch ein Skript kann hier nicht scrollen.</>,
  scroll: <>Abgeschnitten, Scrollbalken sind immer da, auch ohne Überlauf.</>,
  auto: <>Abgeschnitten, Scrollbalken nur bei Überlauf.</>,
};

/** Erklärt das Ergebnis. Grundlage sind die gemessenen Werte und die Regeln aus MDN und den Spezifikationen. */
export function Explain({ s, m, isText }: { s: State; m: OverflowMeasured; isText: boolean }) {
  const parts: ReactNode[] = [];
  const ovX = m.sw - m.cw;
  const ovY = m.sh - m.ch;
  const sx = s.perAxis ? s.ox : s.ov;
  const sy = s.perAxis ? s.oy : s.ov;
  const clamp = s.clamp !== '0';
  const noWrap = s.ws === 'nowrap' || s.ws === 'pre';
  const isScroller = SCROLLABLE.includes(m.ox) || SCROLLABLE.includes(m.oy);

  // 1. Gibt es Überlauf?
  if (ovX <= 0 && ovY <= 0) {
    parts.push(
      <p key="fit">
        Der Inhalt passt in die Box: <code>scrollWidth</code> = <code>clientWidth</code> ({fmt(m.cw)}px) und{' '}
        <code>scrollHeight</code> = <code>clientHeight</code> ({fmt(m.ch)}px). Es gibt keinen Überlauf.
      </p>,
    );
  } else {
    parts.push(
      <p key="over">
        Der Inhalt braucht {fmt(m.sw)} × {fmt(m.sh)}px, die Box bietet {fmt(m.cw)} × {fmt(m.ch)}px. Überlauf:{' '}
        <strong>
          {[ovX > 0 ? `${fmt(ovX)}px waagerecht` : '', ovY > 0 ? `${fmt(ovY)}px senkrecht` : ''].filter(Boolean).join(' und ')}
        </strong>
        .
      </p>,
    );
  }

  // 2. Was macht overflow daraus?
  if (s.perAxis && (sx !== m.ox || sy !== m.oy)) {
    const changed = sx !== m.ox ? { axis: 'overflow-x', from: sx, to: m.ox } : { axis: 'overflow-y', from: sy, to: m.oy };
    parts.push(
      <p key="compute">
        Du hast <code>{changed.axis}: {changed.from}</code> gesetzt, der Browser berechnet <code>{changed.to}</code>.{' '}
        {changed.from === 'visible' ? (
          <>
            Ist die andere Achse scrollbar (<code>hidden</code>, <code>scroll</code> oder <code>auto</code>), wird aus{' '}
            <code>visible</code> immer <code>auto</code>. Eine Achse kann nicht überstehen, während die andere scrollt.
          </>
        ) : (
          <>
            So beschreiben es MDN und der Working Draft von CSS Overflow 3: <code>clip</code> wird zu <code>hidden</code>, wenn die
            andere Achse scrollbar ist.
          </>
        )}
      </p>,
    );
  } else if (s.perAxis && (m.ox === 'clip' || m.oy === 'clip') && isScroller) {
    parts.push(
      <p key="clipaxis">
        Dein Browser behält <code>clip</code> neben einer scrollbaren Achse bei. Das erlaubt der aktuelle Editor’s Draft von CSS
        Overflow 3: Eine Achse wird abgeschnitten, die andere scrollt. Ältere Fassungen und MDN beschreiben noch, dass{' '}
        <code>clip</code> dann zu <code>hidden</code> wird.
      </p>,
    );
  }

  if (m.ox === m.oy) {
    parts.push(
      <p key="ov">
        <code>overflow: {m.ox}</code>: {ovDesc[m.ox]}
        {m.ox === 'auto' && (ovX > 0 || ovY > 0) ? ' Hier läuft etwas über, also gibt es Scrollbalken.' : ''}
        {m.ox === 'auto' && ovX <= 0 && ovY <= 0 ? ' Hier läuft nichts über, also gibt es keine.' : ''}
      </p>,
    );
  } else {
    parts.push(
      <p key="ovxy">
        Waagerecht (<code>{m.ox}</code>): {ovDesc[m.ox]} Senkrecht (<code>{m.oy}</code>): {ovDesc[m.oy]}
      </p>,
    );
  }
  if (isScroller) {
    parts.push(
      <p key="sc">
        Die Box ist ein <strong>Scroll-Container</strong> und bildet einen eigenen Block Formatting Context.
        {(m.ox === 'scroll' || m.oy === 'scroll' || m.ox === 'auto' || m.oy === 'auto') && (m.sbV > 0 || m.sbH > 0)
          ? ` Die Scrollbalken nehmen Platz weg: ${[m.sbV ? `clientWidth ist ${m.sbV}px schmaler` : '', m.sbH ? `clientHeight ist ${m.sbH}px niedriger` : ''].filter(Boolean).join(', ')}.`
          : ''}
        {(m.ox === 'scroll' || m.oy === 'scroll' || m.ox === 'auto' || m.oy === 'auto') && m.sbV === 0 && m.sbH === 0 && (m.ox === 'scroll' || m.oy === 'scroll' || ovX > 0 || ovY > 0)
          ? ' Die Scrollbalken nehmen hier keinen Platz weg: Dein System zeigt Overlay-Scrollbalken über dem Inhalt.'
          : ''}
        {(m.ox === 'scroll' || m.oy === 'scroll' || m.ox === 'auto' || m.oy === 'auto') && (
          <>
            {' '}
            Damit Tastaturnutzer scrollen können, hat die Box <code>tabindex=&quot;0&quot;</code>, eine Rolle und einen Namen
            (Empfehlung von MDN).
          </>
        )}
      </p>,
    );
  } else if (m.ox === 'clip' || m.oy === 'clip') {
    parts.push(
      <p key="clipnosc">
        <code>clip</code> macht die Box nicht zum Scroll-Container und erzeugt keinen neuen Block Formatting Context.
      </p>,
    );
  }

  // 3. Umbruch: white-space
  if (isText) {
    if (noWrap) {
      const ignored = [s.ow !== 'normal' ? 'overflow-wrap' : '', s.wb !== 'normal' ? 'word-break' : '', s.hy === 'auto' ? 'hyphens' : '']
        .filter(Boolean)
        .map((p, i, a) => (
          <span key={p}>
            <code>{p}</code>
            {i < a.length - 2 ? ', ' : i === a.length - 2 ? ' und ' : ''}
          </span>
        ));
      parts.push(
        <p key="ws">
          <code>white-space: {s.ws}</code> verbietet automatische Umbrüche.{' '}
          {s.ws === 'pre' ? 'Nur Zeilenumbrüche aus dem Quelltext bleiben, Leerzeichen und Einrückung auch.' : 'Leerzeichen und Zeilenumbrüche im Quelltext werden zusammengefasst, alles steht in einer Zeile.'}
          {ignored.length > 0 && m.wordParts.length <= 1 ? (
            <>
              {' '}
              {ignored} wirken deshalb nicht: Sie regeln nur, <em>wo</em> umbrochen werden darf.
            </>
          ) : null}
        </p>,
      );
    } else if (s.preset === 'code' || s.ws !== 'normal') {
      const desc: Record<Ws, string> = {
        normal: 'fasst Leerzeichen, Tabs und Zeilenumbrüche aus dem Quelltext zu einem Leerzeichen zusammen. Die Einrückung verschwindet, umbrochen wird nach Platz.',
        nowrap: '',
        pre: '',
        'pre-wrap': 'erhält Leerzeichen und Zeilenumbrüche aus dem Quelltext und bricht zusätzlich um, wenn der Platz nicht reicht.',
        'pre-line': 'erhält nur die Zeilenumbrüche aus dem Quelltext. Leerzeichen werden zusammengefasst, die Einrückung verschwindet.',
        'break-spaces': 'verhält sich wie pre-wrap, aber Leerzeichen am Zeilenende nehmen Platz ein, und nach jedem Leerzeichen darf umbrochen werden.',
      };
      parts.push(
        <p key="ws">
          <code>white-space: {s.ws}</code> {desc[s.ws]}
        </p>,
      );
    }
  }

  // 4. Das lange Wort
  if (hasLongToken(s.preset) && m.word) {
    const broken = m.wordParts.length > 1;
    const hasShy = s.preset === 'shy';
    if (broken) {
      let why: ReactNode;
      if (s.wb === 'break-all') {
        why = (
          <>
            <code>word-break: break-all</code> erlaubt Umbrüche zwischen allen Buchstaben. Der Browser bricht genau dort, wo die
            Zeile voll ist, auch mitten im ersten Wort einer Zeile.
          </>
        );
      } else if (hasShy && s.hy !== 'none') {
        why = (
          <>
            Der Browser trennt an den weichen Trennstellen (<code>&amp;shy;</code>) und zeigt dort einen Trennstrich. Das klappt mit{' '}
            <code>hyphens: manual</code> (Standard) und <code>auto</code>.
            {s.ow !== 'normal' ? (
              <>
                {' '}
                Passt ein Teil trotzdem nicht in die Zeile, bricht <code>overflow-wrap: {s.ow}</code> ihn zusätzlich, ohne Strich.
              </>
            ) : null}
          </>
        );
      } else if (m.wordParts.slice(0, -1).every((p) => p.endsWith('-'))) {
        why = (
          <>
            Der Browser bricht nach den Bindestrichen um, das sind normale Umbruchstellen. Dazwischen gibt es keine.
          </>
        );
      } else if (s.hy === 'auto' && s.ow === 'normal') {
        why = (
          <>
            <code>hyphens: auto</code>: Der Browser hat das Wort mit seinem Trennwörterbuch für die Sprache aus{' '}
            <code>lang=&quot;de&quot;</code> getrennt und Trennstriche eingefügt.
          </>
        );
      } else if (s.ow !== 'normal') {
        why = (
          <>
            <code>overflow-wrap: {s.ow}</code> bricht das Wort erst, wenn es allein in einer Zeile nicht passt. Ohne Trennstrich.
            {s.hy === 'auto' ? <> Mit <code>hyphens: auto</code> kann der Browser auch zuerst an Silben getrennt haben.</> : null}
          </>
        );
      } else {
        why = <>Das Wort enthält eine Umbruchstelle, die der Browser nutzt.</>;
      }
      parts.push(
        <p key="word">
          Das längste Wort steht auf <strong>{m.wordParts.length} Zeilen</strong> ({m.wordParts.join(' | ')}). {why}
          {m.wordOver > 0.5 ? <> Ein Teil ragt trotzdem {fmt(m.wordOver)}px aus der Box.</> : null}
        </p>,
      );
    } else if (m.wordOver > 0.5) {
      let why: ReactNode;
      if (noWrap) {
        why = <>Bei <code>white-space: {s.ws}</code> wird nicht umbrochen.</>;
      } else if (hasShy && s.hy === 'none') {
        why = (
          <>
            <code>hyphens: none</code> ignoriert auch die weichen Trennstellen (<code>&amp;shy;</code>). Mit <code>manual</code>{' '}
            würde der Browser dort trennen.
          </>
        );
      } else if (s.hy === 'auto') {
        why = (
          <>
            <code>hyphens: auto</code> ist gesetzt und <code>lang=&quot;de&quot;</code> auch, trotzdem hat dein Browser nicht
            getrennt. Laut MDN trennt ein Browser nur, wenn er ein passendes Trennwörterbuch für die Sprache hat. Verlässlich gegen
            Überlauf hilft nur <code>overflow-wrap</code>.
          </>
        );
      } else if (s.wb === 'keep-all') {
        why = (
          <>
            <code>word-break: keep-all</code> wirkt nur auf chinesischen, japanischen und koreanischen Text. Für Deutsch verhält es
            sich wie <code>normal</code>.
          </>
        );
      } else {
        why = (
          <>
            Ohne Leerzeichen gibt es keine Umbruchstelle. Abhilfe: <code>overflow-wrap: anywhere</code> oder{' '}
            <code>break-word</code>
            {s.preset === 'url' ? '' : ', hyphens: auto oder &shy; im HTML'}.
          </>
        );
      }
      parts.push(
        <p key="word">
          Das längste Wort ({m.word.length} Zeichen) ragt <strong>{fmt(m.wordOver)}px</strong> aus der Box. {why}
        </p>,
      );
    }
  }

  // 5. text-overflow
  if (s.to === 'ellipsis' && !clamp) {
    let t: ReactNode;
    if (!isText) {
      t = (
        <>
          <code>text-overflow</code> kürzt überlaufenden Text in den Zeilen der Box. Hier läuft{' '}
          {s.preset === 'bild' ? 'ein Bild' : 'eine Tabelle'} über, das ist kein Fall für die Ellipse.
        </>
      );
    } else if (m.ox === 'visible') {
      t = (
        <>
          <code>text-overflow: ellipsis</code> tut nichts: <code>overflow-x</code> ist <code>visible</code>. Die Ellipse braucht{' '}
          <code>overflow</code> ungleich <code>visible</code>, meist <code>hidden</code>.
        </>
      );
    } else if (ovX <= 0) {
      t = (
        <>
          <code>text-overflow: ellipsis</code> tut nichts: Keine Zeile ist breiter als die Box.
          {noWrap ? null : (
            <>
              {' '}
              Bei <code>white-space: {s.ws}</code> bricht der Text um, statt seitlich überzulaufen. Für eine einzeilige Ellipse
              brauchst du zusätzlich <code>white-space: nowrap</code>.
            </>
          )}
        </>
      );
    } else {
      t = (
        <>
          <code>text-overflow: ellipsis</code> wirkt: Wo eine Zeile über den Rand läuft, zeigt der Browser „…“.
          {!noWrap ? ' Hier läuft ein langes Wort über, deshalb erscheint die Ellipse auch ohne nowrap.' : ''} Der Text bleibt
          vollständig im DOM, nur die Darstellung ist gekürzt.
        </>
      );
    }
    parts.push(<p key="to">{t}</p>);
  }

  // 6. line-clamp
  if (clamp) {
    if (!isText) {
      parts.push(
        <p key="clamp">
          <code>-webkit-line-clamp</code> begrenzt Textzeilen. {s.preset === 'bild' ? 'Ein Bild' : 'Eine Tabelle'} hat keine
          Textzeilen in der Box, die gekürzt werden könnten.
        </p>,
      );
    } else {
      parts.push(
        <p key="clamp">
          <code>display: -webkit-box</code>, <code>-webkit-box-orient: vertical</code> und <code>-webkit-line-clamp: {s.clamp}</code>{' '}
          begrenzen den Text auf {s.clamp} Zeilen mit „…“ am Ende. Die Höhe ist <code>auto</code>, die Box wird so hoch wie die
          sichtbaren Zeilen. Gemessen: {m.lines} Zeilen insgesamt, {m.linesInside} in der Box.
          {m.lines > m.linesInside && (m.ox === 'visible' || m.oy === 'visible') ? (
            <>
              {' '}
              Weil <code>overflow</code> <code>visible</code> ist, stehen die übrigen Zeilen sichtbar unter der Box. Setz{' '}
              <code>overflow: hidden</code>.
            </>
          ) : null}
          {noWrap ? <> Mit <code>white-space: {s.ws}</code> gibt es keine umbrochenen Zeilen, die man begrenzen könnte.</> : null}
        </p>,
      );
    }
  }

  // 7. Bild und Tabelle
  if (s.preset === 'bild' && ovX > 0) {
    parts.push(
      <p key="img">
        Ein Bild bricht nicht um. <code>white-space</code>, <code>overflow-wrap</code>, <code>word-break</code> und{' '}
        <code>hyphens</code> wirken nur auf Text. Gegen breite Bilder hilft <code>max-width: 100%</code> am Bild.
      </p>,
    );
  }
  if (s.preset === 'tabelle' && ovX > 0) {
    parts.push(
      <p key="table">
        Die Tabelle wird nicht schmaler, als die Wörter in ihren Zellen erlauben. Üblich ist ein Wrapper mit{' '}
        <code>overflow-x: auto</code>, damit nur die Tabelle scrollt und nicht die ganze Seite.
      </p>,
    );
  }
  return <>{parts}</>;
}
