'use client';

import { Fragment, useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Layout = 'row' | 'column' | 'grid';
type Content = 'url' | 'pre' | 'table' | 'img' | 'img-fluid' | 'nested' | 'ellipsis' | 'list';
type MinKw = 'auto' | '0' | '100px';
type Ov = 'visible' | 'hidden' | 'auto' | 'clip';
type FlexKw = 'initial' | 'one' | 'basis' | 'size';
type Track = '1fr' | 'minmax';

const START = {
  layout: 'row' as Layout,
  content: 'url' as Content,
  width: 420,
  height: 220,
  min: 'auto' as MinKw,
  ov: 'visible' as Ov,
  flex: 'one' as FlexKw,
  track: '1fr' as Track,
  innerFix: false,
};
type State = typeof START;

/** Breite der Sidebar bzw. Höhe der Kopfzeile, Abstand und feste Größe für die Option „width/height: 150px“ */
const SIDE = 100;
const TOP = 40;
const GAP = 12;
const FIXED = 150;
const BASIS = 120;

// Bild mit fester natürlicher Größe (360 × 160). Als SVG-Data-URL, damit nichts nachgeladen wird.
const IMG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="160" viewBox="0 0 360 160"><rect width="360" height="160" fill="#fde7c8"/><path d="M0 160 120 70l70 56 60-40 110 74z" fill="#d9a35b"/><circle cx="300" cy="42" r="20" fill="#d6186f"/><text x="14" y="30" font-family="monospace" font-size="18" fill="#1e1226">360 × 160</text></svg>`;
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(IMG_SVG)}`;

const LIST_ITEMS = Array.from({ length: 10 }, (_, i) => `Nachricht ${i + 1}: Kurzer Text`);

interface ContentDef {
  label: string;
  /** HTML in der Vorschau */
  html: string;
  /** HTML im angezeigten Code (Bild ohne lange Data-URL) */
  shown: string;
  /** Zusätzliches CSS für den Inhalt (steht im angezeigten Code) */
  css: string;
}

const CONTENTS: Record<Content, ContentDef> = {
  url: {
    label: 'Lange URL',
    html: '<p>Mehr unter https://example.com/produkte/kategorie/artikel_123456789_abcdefghij.html</p>',
    shown: '<p>Mehr unter https://example.com/produkte/kategorie/artikel_123456789_abcdefghij.html</p>',
    css: '',
  },
  pre: {
    label: 'Codeblock (<pre>)',
    html: `<pre><code>const response = await fetch(url, { headers: { Accept: 'application/json' } });</code></pre>`,
    shown: `<pre><code>const response = await fetch(url, { headers: { Accept: 'application/json' } });</code></pre>`,
    css: '',
  },
  table: {
    label: 'Breite Tabelle',
    html: `<table><thead><tr><th>Bestellnummer</th><th>Kundin</th><th>Lieferadresse</th><th>Zahlungsart</th><th>Betrag</th></tr></thead><tbody><tr><td>2026-000123</td><td>Erika Mustermann</td><td>Musterstraße 12, Berlin</td><td>Rechnung</td><td>129,90&nbsp;€</td></tr></tbody></table>`,
    shown: `<table>
    <thead>
      <tr><th>Bestellnummer</th><th>Kundin</th><th>Lieferadresse</th><th>Zahlungsart</th><th>Betrag</th></tr>
    </thead>
    <tbody>
      <tr><td>2026-000123</td><td>Erika Mustermann</td><td>Musterstraße 12, Berlin</td><td>Rechnung</td><td>129,90&nbsp;€</td></tr>
    </tbody>
  </table>`,
    css: `table {
  border-collapse: collapse;
}
th, td {
  padding: 4px 8px;
  border: 1px solid #9cc7ee;
  text-align: left;
}`,
  },
  img: {
    label: 'Bild 360 × 160 px',
    html: `<img src="${IMG_SRC}" width="360" height="160" alt="Beispielbild, natürliche Größe 360 mal 160 Pixel">`,
    shown: '<img src="bild.svg" width="360" height="160" alt="…">',
    css: `img {
  display: block;
}`,
  },
  'img-fluid': {
    label: 'Bild mit max-width: 100%',
    html: `<img src="${IMG_SRC}" width="360" height="160" alt="Beispielbild, natürliche Größe 360 mal 160 Pixel">`,
    shown: '<img src="bild.svg" width="360" height="160" alt="…">',
    css: `img {
  display: block;
  max-width: 100%;
  height: auto;
}`,
  },
  nested: {
    label: 'Verschachtelte Flex-Zeile mit nowrap',
    html: '<div class="toolbar"><span>Pfad:</span><span class="path">/projekte/shop/src/app/components/warenkorb</span></div>',
    shown: `<div class="toolbar">
    <span>Pfad:</span>
    <span class="path">/projekte/shop/src/app/components/warenkorb</span>
  </div>`,
    css: `.toolbar {
  display: flex;
  gap: 8px;
}
.path {
  white-space: nowrap;
}`,
  },
  ellipsis: {
    label: 'Ellipse, die „nicht funktioniert“',
    html: '<div class="file"><span class="icon" aria-hidden="true">PDF</span><div class="file-body"><p class="file-name">Quartalsbericht_2026_Q4_endgueltige_Fassung_v3.pdf</p><p class="file-meta">2,4 MB</p></div></div>',
    shown: `<div class="file">
    <span class="icon">PDF</span>
    <div class="file-body">
      <p class="file-name">Quartalsbericht_2026_Q4_endgueltige_Fassung_v3.pdf</p>
      <p class="file-meta">2,4 MB</p>
    </div>
  </div>`,
    css: `.file {
  display: flex;
  gap: 8px;
  align-items: center;
}
.icon {
  flex: none;
  width: 32px;
}
.file-name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}`,
  },
  list: {
    label: 'Lange Liste mit Scrollbereich',
    html: `<p class="list-title">Nachrichten</p><div class="list" tabindex="0" role="region" aria-label="Nachrichten">${LIST_ITEMS.map((t) => `<p>${t}</p>`).join('')}</div>`,
    shown: `<p class="list-title">Nachrichten</p>
  <div class="list" tabindex="0" role="region" aria-label="Nachrichten">
    <p>Nachricht 1: Kurzer Text</p>
    …
    <p>Nachricht 10: Kurzer Text</p>
  </div>`,
    css: `.list {
  flex: 1;
  overflow: auto; /* soll scrollen */
}`,
  },
};

/** Was nach dem Schrumpfen der Box mit dem Inhalt passieren muss */
const CONTENT_FIX: Record<Content, ReactNode> = {
  url: (
    <>
      Umbruch (<code>overflow-wrap: anywhere</code>) oder eine Ellipse
    </>
  ),
  pre: (
    <>
      einen Scrollbereich: <code>overflow-x: auto</code> auf dem <code>&lt;pre&gt;</code>
    </>
  ),
  table: (
    <>
      einen Wrapper mit <code>overflow-x: auto</code> um die Tabelle
    </>
  ),
  img: (
    <>
      ein schrumpfbares Bild: <code>max-width: 100%; height: auto</code>
    </>
  ),
  'img-fluid': <>nichts weiter, das Bild schrumpft mit</>,
  nested: (
    <>
      eine Ellipse auf <code>.path</code> (<code>overflow: hidden; text-overflow: ellipsis</code>). Mit <code>overflow: hidden</code>{' '}
      darf das innere Flex-Item <code>.path</code> ebenfalls schrumpfen
    </>
  ),
  ellipsis: <>ein schrumpfendes inneres Flex-Item, siehe nächster Absatz</>,
  list: <>eine Höhenbegrenzung für die Liste</>,
};

const CONTENT_OPTIONS =(Object.keys(CONTENTS) as Content[]).map((value) => ({ value, label: CONTENTS[value].label }));

// Nur zur Darstellung. Steht nicht im gezeigten Code. max-width hält den Container in schmalen Vorschauen sichtbar.
const VISUAL_CSS = `.layout{position:relative;max-width:100%;outline:2px dashed #b9a5c4;outline-offset:2px}
.sidebar{box-sizing:border-box;padding:8px;background:#5b4a63;color:#fff;font:700 13px/1.3 ui-monospace,monospace}
.main{background:#bfe0ff;color:#1e1226}
p{margin:0}
pre{margin:0;font-size:13px}
.icon{display:grid;place-items:center;height:32px;border-radius:6px;background:#5b4a63;color:#fff;font:700 11px/1 ui-monospace,monospace}
.file-meta{font-size:13px;color:#4a3a52}
.list-title{font-weight:700}
.list p{padding:2px 0;border-bottom:1px solid #9cc7ee}
.list:focus-visible{outline:3px solid #c21366;outline-offset:2px}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

interface Measured {
  /** Gemessen im Spaltenmodus (Höhen statt Breiten) */
  col: boolean;
  /** Größe von .main in der Hauptachse (Border Box) */
  size: number;
  /** min-content-Größe von .main in der Hauptachse (Klon), = Inhaltsgrößen-Vorschlag */
  mc: number;
  /** max-content-Breite von .main (Klon), Ausgangsgröße bei flex: 0 1 auto */
  xc: number;
  /** Platz für .main: Container minus Sidebar/Kopfzeile und gap */
  avail: number;
  /** Innere Größe des Containers in der Hauptachse */
  cont: number;
  /** getComputedStyle(main).minWidth bzw. minHeight */
  cMin: string;
  /** scrollWidth − clientWidth bzw. scrollHeight − clientHeight */
  contOverX: number;
  contOverY: number;
  pageOver: number;
  /** Inhalt ragt aus .main heraus (Hauptachse) */
  mainOver: number;
  /** Nur bei „Ellipse“: Text wird gekürzt, Breite von .file-body */
  truncated?: boolean;
  bodyW?: number;
  /** Nur bei „Liste“: Liste ist scrollbar */
  listScrolls?: boolean;
}

/** Playground: Warum läuft mein Flex-Item über? Automatische Mindestgröße live gemessen. */
export default function FlexMinWidthPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const col = s.layout === 'column';
  const grid = s.layout === 'grid';
  const minProp = col ? 'min-height' : 'min-width';
  const sizeProp = col ? 'height' : 'width';
  const content = CONTENTS[s.content];
  const isList = s.content === 'list';

  const flexDecl =
    s.flex === 'initial'
      ? '  flex: 0 1 auto; /* Standard */'
      : s.flex === 'one'
        ? '  flex: 1; /* = 1 1 0% */'
        : s.flex === 'basis'
          ? `  flex: 1 1 ${BASIS}px;`
          : `  flex: 1;\n  ${sizeProp}: ${FIXED}px;`;

  const layoutCss = grid
    ? `.layout {
  display: grid;
  grid-template-columns: ${SIDE}px ${s.track === '1fr' ? '1fr' : 'minmax(0, 1fr)'};
  gap: ${GAP}px;
  width: ${s.width}px;
}`
    : col
      ? `.layout {
  display: flex;
  flex-direction: column;
  gap: ${GAP}px;
  width: ${s.width}px;
  height: ${s.height}px;
}
.sidebar {
  flex: none;
  height: ${TOP}px;
}`
      : `.layout {
  display: flex;
  gap: ${GAP}px;
  width: ${s.width}px;
}
.sidebar {
  flex: none;
  width: ${SIDE}px;
}`;

  const mainCss = `.main {${grid ? '' : `\n${flexDecl}`}
  ${minProp}: ${s.min};${s.min === 'auto' ? ' /* Standard */' : ''}
  overflow: ${s.ov};${s.ov === 'visible' ? ' /* Standard */' : ''}
  box-sizing: border-box;
  padding: 12px;
  border: 2px solid #5b4a63;${isList ? '\n  display: flex;\n  flex-direction: column;' : ''}
}`;

  const innerCss = s.content === 'ellipsis' && s.innerFix ? '\n.file-body {\n  min-width: 0;\n}' : '';
  const css = `${layoutCss}\n${mainCss}${content.css ? `\n${content.css}` : ''}${innerCss}`;

  const sideLabel = col ? 'Kopfzeile' : 'Sidebar';
  const html = `<div class="layout"><div class="sidebar">${sideLabel}</div><div class="main">${content.html}</div></div>`;
  const shownHtml = `<div class="layout">\n  <div class="sidebar">${sideLabel}</div>\n  <div class="main">\n  ${content.shown}\n  </div>\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const layout = doc.querySelector<HTMLElement>('.layout');
    const main = doc.querySelector<HTMLElement>('.main');
    const side = doc.querySelector<HTMLElement>('.sidebar');
    const win = doc.defaultView;
    if (!layout || !main || !side || !win) return;
    const lcs = win.getComputedStyle(layout);
    const isCol = lcs.display === 'flex' && lcs.flexDirection.startsWith('column');
    const r = main.getBoundingClientRect();
    const sr = side.getBoundingClientRect();
    const gap = parseFloat(isCol ? lcs.rowGap : lcs.columnGap) || 0;
    const cont = isCol ? layout.clientHeight : layout.clientWidth;

    // min-content und max-content: Klon außerhalb des Flusses messen (absolut positioniert ist er kein Flex-/Grid-Item)
    const clone = (extra: string) => {
      const c = main.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('[tabindex]').forEach((el) => el.removeAttribute('tabindex'));
      c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;margin:0;min-width:0;max-width:none;min-height:0;max-height:none;${extra}`;
      layout.appendChild(c);
      const rr = c.getBoundingClientRect();
      c.remove();
      return rr;
    };
    const mc = isCol ? clone(`width:${r.width}px;height:auto`).height : clone('width:min-content').width;
    const xc = isCol ? mc : clone('width:max-content').width;

    const name = doc.querySelector<HTMLElement>('.file-name');
    const body = doc.querySelector<HTMLElement>('.file-body');
    const list = doc.querySelector<HTMLElement>('.list');
    const de = doc.documentElement;
    const ms = win.getComputedStyle(main);
    setM({
      col: isCol,
      size: isCol ? r.height : r.width,
      mc,
      xc,
      avail: Math.max(0, cont - (isCol ? sr.height : sr.width) - gap),
      cont,
      cMin: isCol ? ms.minHeight : ms.minWidth,
      contOverX: layout.scrollWidth - layout.clientWidth,
      contOverY: layout.scrollHeight - layout.clientHeight,
      pageOver: de.scrollWidth - de.clientWidth,
      mainOver: isCol ? main.scrollHeight - main.clientHeight : main.scrollWidth - main.clientWidth,
      truncated: name ? name.scrollWidth > name.clientWidth + 0.5 : undefined,
      bodyW: body ? body.getBoundingClientRect().width : undefined,
      listScrolls: list ? list.scrollHeight > list.clientHeight + 1 : undefined,
    });
  }, []);

  // Messwerte aus einem anderen Modus (Breite statt Höhe) nicht verwenden
  const mm = m && m.col === col ? m : null;

  const computed: ComputedValue[] = mm
    ? [
        { label: `${sizeProp === 'width' ? 'Breite' : 'Höhe'} von .main`, value: `${fmt(mm.size)}px`, hint: 'getBoundingClientRect(), Border Box' },
        {
          label: `min-content-${col ? 'Höhe' : 'Breite'}`,
          value: `${fmt(mm.mc)}px`,
          hint: col ? 'Höhe des Inhalts bei aktueller Breite (Klon)' : 'Klon mit width: min-content, Border Box',
        },
        { label: `getComputedStyle: ${minProp}`, value: mm.cMin, hint: 'aufgelöster Wert, nicht die benutzte Mindestgröße' },
        {
          label: 'Platz für .main',
          value: `${fmt(mm.avail)}px`,
          hint: `Container (${fmt(mm.cont)}px) minus ${col ? `Kopfzeile (${TOP}px)` : `Sidebar (${SIDE}px)`} und gap (${GAP}px)`,
        },
        {
          label: 'Container läuft über',
          value: (col ? mm.contOverY : mm.contOverX) > 0.5 ? `ja, ${fmt(col ? mm.contOverY : mm.contOverX)}px` : 'nein',
          hint: col
            ? 'scrollHeight > clientHeight am Container, zählt überstehenden Inhalt mit'
            : 'scrollWidth > clientWidth am Container, zählt überstehenden Inhalt mit',
        },
        {
          label: 'Seite scrollt seitlich',
          value: mm.pageOver > 0.5 ? `ja, ${fmt(mm.pageOver)}px` : 'nein',
          hint: 'scrollWidth > clientWidth am <html> der Vorschau',
        },
        ...(s.content === 'ellipsis' && mm.truncated !== undefined
          ? [{ label: 'Ellipse sichtbar', value: mm.truncated ? 'ja' : 'nein', hint: 'scrollWidth > clientWidth an .file-name' }]
          : []),
        ...(isList && mm.listScrolls !== undefined
          ? [{ label: 'Liste scrollt', value: mm.listScrolls ? 'ja' : 'nein', hint: 'scrollHeight > clientHeight an .list' }]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Warum läuft mein Flex-Item über?"
      task={
        <p>
          Links eine Sidebar, rechts <code>.main</code> mit <code>flex: 1</code>. Wähle einen Inhalt und zieh den Container schmaler.
          Läuft er über, probier <code>min-width: 0</code>, dann <code>overflow: hidden</code> und <code>clip</code>. Schalte danach auf
          Grid (<code>1fr</code> gegen <code>minmax(0, 1fr)</code>) und auf eine Spalte mit fester Höhe.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Layout"
            value={s.layout}
            options={[
              { value: 'row', label: 'Flex-Zeile' },
              { value: 'column', label: 'Flex-Spalte' },
              { value: 'grid', label: 'Grid' },
            ]}
            onChange={(v) =>
              setS((p) => ({ ...p, layout: v, content: v === 'column' ? 'list' : p.content === 'list' ? 'url' : p.content }))
            }
          />
          <Select label="Inhalt von .main" value={s.content} options={CONTENT_OPTIONS} onChange={set('content')} />
          <Slider label="Breite des Containers" value={s.width} min={200} max={720} step={10} unit="px" onChange={set('width')} />
          {col && <Slider label="Höhe des Containers" value={s.height} min={120} max={400} step={10} unit="px" onChange={set('height')} />}
          <Segmented
            label={`${minProp} von .main`}
            value={s.min}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '0', label: '0' },
              { value: '100px', label: '100px' },
            ]}
            onChange={set('min')}
          />
          <Segmented
            label="overflow von .main"
            value={s.ov}
            options={[
              { value: 'visible', label: 'visible' },
              { value: 'hidden', label: 'hidden' },
              { value: 'auto', label: 'auto' },
              { value: 'clip', label: 'clip' },
            ]}
            onChange={set('ov')}
          />
          {grid ? (
            <Segmented
              label="Spalte für .main"
              value={s.track}
              options={[
                { value: '1fr', label: '1fr' },
                { value: 'minmax', label: 'minmax(0, 1fr)' },
              ]}
              onChange={set('track')}
            />
          ) : (
            <Select
              label="flex von .main"
              value={s.flex}
              options={[
                { value: 'initial', label: 'flex: 0 1 auto (Standard)' },
                { value: 'one', label: 'flex: 1' },
                { value: 'basis', label: `flex: 1 1 ${BASIS}px` },
                { value: 'size', label: `flex: 1 und ${sizeProp}: ${FIXED}px` },
              ]}
              onChange={set('flex')}
            />
          )}
          {s.content === 'ellipsis' && (
            <Toggle
              label="min-width: 0 auf .file-body"
              hint="das innere Flex-Item in der Kette"
              checked={s.innerFix}
              onChange={set('innerFix')}
            />
          )}
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Flex-Item und automatische Mindestgröße"
          html={html}
          css={`${VISUAL_CSS}\n${css}`}
          minHeight={col ? Math.max(s.height, mm ? mm.mc + TOP + GAP : 0) + 50 : 200}
          onRender={onRender}
        />
      }
      computed={computed}
      result={mm ? <Explain s={s} m={mm} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Alle Größen misst dein Browser live in der Vorschau (<code>getBoundingClientRect</code>, <code>scrollWidth</code>,{' '}
          <code>getComputedStyle</code>). Die min-content-Größe misst er an einer unsichtbaren, absolut positionierten Kopie von{' '}
          <code>.main</code>. Die erwartete Größe in der Erklärung ist ein vereinfachtes Modell für genau dieses Layout (ein
          flexibles Item neben einem festen). Farben, gestrichelte Linie und das <code>max-width</code> des Containers in schmalen
          Vorschauen dienen nur der Darstellung.
        </>
      }
    />
  );
}

/** Erklärt das Ergebnis. Grundlage sind die Messwerte, dazu ein vereinfachtes Modell zum Vergleich. */
function Explain({ s, m }: { s: State; m: Measured }) {
  const col = s.layout === 'column';
  const grid = s.layout === 'grid';
  const minProp = col ? 'min-height' : 'min-width';
  const sizeProp = col ? 'height' : 'width';
  const scroll = s.ov === 'hidden' || s.ov === 'auto';
  const gridZeroTrack = grid && s.track === 'minmax';
  const specified = !grid && s.flex === 'size' ? FIXED : Infinity;
  const autoMin = scroll || gridZeroTrack ? 0 : Math.min(m.mc, specified);
  const usedMin = s.min === 'auto' ? autoMin : s.min === '0' ? 0 : 100;
  const base = col ? m.mc : m.xc;
  const target = !grid && s.flex === 'initial' ? Math.min(base, m.avail) : m.avail;
  const predicted = Math.max(target, usedMin);
  const parts: ReactNode[] = [];

  // 1. Welche Mindestgröße gilt?
  let p1: ReactNode;
  if (s.min !== 'auto') {
    p1 = (
      <>
        <code>
          {minProp}: {s.min}
        </code>{' '}
        ersetzt die automatische Mindestgröße. <code>.main</code> darf bis <strong>{usedMin}px</strong> schrumpfen, egal wie breit der
        Inhalt ist.
      </>
    );
  } else if (gridZeroTrack) {
    p1 = (
      <>
        <code>minmax(0, 1fr)</code>: Die Spalte hat das feste Minimum 0. Laut CSS Grid gilt die inhaltsbasierte Mindestgröße eines
        Items nur in Spuren mit <code>auto</code> als Minimum. Hier ist die automatische Mindestgröße also <strong>0</strong>.
      </>
    );
  } else if (scroll) {
    p1 = (
      <>
        <code>overflow: {s.ov}</code> macht <code>.main</code> zum Scroll-Container. Für Scroll-Container ist die automatische
        Mindestgröße laut Spezifikation <strong>0</strong>. <code>getComputedStyle</code> zeigt trotzdem <code>{m.cMin}</code>.
      </>
    );
  } else {
    p1 = (
      <>
        <code>{minProp}: auto</code> ist hier die <strong>inhaltsbasierte Mindestgröße</strong>. Grundlage ist der Vorschlag aus dem
        Inhalt, die min-content-{col ? 'Höhe' : 'Breite'}: {fmt(m.mc)}px.
        {specified < Infinity ? (
          <>
            {' '}
            Die feste <code>
              {sizeProp}: {FIXED}px
            </code>{' '}
            ist ein zweiter Vorschlag und deckelt den Wert: min({fmt(m.mc)}, {FIXED}) = <strong>{fmt(autoMin)}px</strong>.
          </>
        ) : (
          <>
            {' '}
            Also <strong>{fmt(autoMin)}px</strong>.
          </>
        )}
        {s.ov === 'clip' ? (
          <>
            {' '}
            <code>overflow: clip</code> ändert daran nichts, weil es keinen Scroll-Container erzeugt.
          </>
        ) : null}
        {!grid && s.flex === 'basis' ? (
          <>
            {' '}
            <code>flex-basis: {BASIS}px</code> deckelt nichts: Nur <code>{sizeProp}</code> zählt als Vorschlag.
          </>
        ) : null}
        {grid ? (
          <>
            {' '}
            <code>1fr</code> heißt <code>minmax(auto, 1fr)</code>: Die Spalte wird nie schmaler als diese Mindestgröße.
          </>
        ) : null}
      </>
    );
  }
  parts.push(<p key="min">1. {p1}</p>);

  // 2. Verteilung
  let p2: ReactNode;
  const distr = grid ? (
    <>
      Die Spalte bekommt den Rest des Containers: {fmt(m.avail)}px.
    </>
  ) : s.flex === 'initial' ? (
    <>
      <code>flex: 0 1 auto</code>: Ausgangsgröße ist der Inhalt ({col ? 'Höhe' : 'max-content'}: {fmt(base)}px). Das Item wächst nicht,
      darf aber auf den Platz ({fmt(m.avail)}px) schrumpfen.
    </>
  ) : (
    <>
      <code>flex: 1</code> lässt das Item den freien Platz füllen: {fmt(m.avail)}px.
    </>
  );
  if (usedMin > target + 0.5) {
    p2 = (
      <>
        {distr} Die Mindestgröße ({fmt(usedMin)}px) ist größer und <strong>gewinnt</strong>: Das Item bleibt {fmt(predicted)}px{' '}
        {col ? 'hoch' : 'breit'}.
      </>
    );
  } else {
    p2 = (
      <>
        {distr} Die Mindestgröße ({fmt(usedMin)}px) greift nicht. Erwartet: {fmt(predicted)}px.
      </>
    );
  }
  parts.push(<p key="dist">2. {p2}</p>);

  // 3. Folgen
  const over = col ? m.contOverY : m.contOverX;
  const conseq: ReactNode[] = [];
  const itemOver = m.size - m.avail;
  const page = !col && m.pageOver > 0.5 ? ', und die Seite bekommt einen seitlichen Scrollbalken' : '';
  if (itemOver > 0.5) {
    conseq.push(
      <>
        <code>.main</code> ist {fmt(itemOver)}px {col ? 'höher' : 'breiter'} als sein Platz. Der Container läuft um{' '}
        <strong>{fmt(over)}px</strong> über{page}.
      </>,
    );
  } else if (over > 0.5) {
    conseq.push(
      <>
        Die Box <code>.main</code> passt. Trotzdem meldet der Container {fmt(over)}px Überlauf{page}: <code>{col ? 'scrollHeight' : 'scrollWidth'}</code> zählt auch
        Inhalt mit, der sichtbar aus einem Kind herausragt.
      </>,
    );
  } else {
    conseq.push(<>Der Container läuft nicht über.</>);
  }
  if (m.mainOver > 0.5 && m.size <= m.avail + 0.5) {
    conseq.push(
      s.ov === 'visible' ? (
        <>
          {' '}
          Der Inhalt ragt {fmt(m.mainOver)}px aus <code>.main</code> heraus. Eine kleinere Mindestgröße repariert nur die Box. Für den
          Inhalt brauchst du {CONTENT_FIX[s.content]}.
        </>
      ) : s.ov === 'auto' ? (
        <> Der Inhalt ist größer als die Box, deshalb scrollt <code>.main</code>.</>
      ) : (
        <> Der Inhalt ist größer als die Box und wird abgeschnitten.</>
      ),
    );
  }
  if (!col && m.mainOver <= 0.5 && over > 0.5 && m.size <= m.avail + 0.5) {
    conseq.push(<> Den Überlauf erzeugt hier nicht <code>.main</code> selbst.</>);
  }
  if (col && m.contOverX > 0.5) {
    conseq.push(
      <>
        {' '}
        Quer zur Hauptachse gilt keine inhaltsbasierte Mindestgröße: <code>.main</code> wird auf die Container-Breite gestreckt, der
        Inhalt ragt {fmt(m.contOverX)}px seitlich heraus.
      </>,
    );
  }
  parts.push(
    <p key="cons">
      3. {conseq.map((c, i) => (
        <Fragment key={i}>{c}</Fragment>
      ))}
    </p>,
  );

  if (s.content === 'ellipsis' && m.truncated !== undefined) {
    const outerOk = m.size <= m.avail + 0.5;
    parts.push(
      <p key="ell">
        {m.truncated ? (
          <>
            Die Ellipse erscheint: Jedes Flex-Item zwischen Container und Text darf schrumpfen.
          </>
        ) : !outerOk ? (
          <>
            Keine Ellipse: <code>.main</code> ist so breit wie der ganze Dateiname. Ohne <code>min-width: 0</code> (oder{' '}
            <code>overflow: hidden</code>) auf <code>.main</code> gibt es in <code>.file-name</code> nichts zu kürzen.
          </>
        ) : !s.innerFix ? (
          <>
            Noch keine Ellipse: <code>.main</code> passt jetzt, aber <code>.file-body</code> ist ebenfalls ein Flex-Item mit{' '}
            <code>min-width: auto</code> und bleibt {m.bodyW !== undefined ? `${fmt(m.bodyW)}px` : ''} breit. Schalte{' '}
            <code>min-width: 0</code> auf <code>.file-body</code> ein.
          </>
        ) : (
          <>Der Name passt ganz hinein, es gibt nichts zu kürzen.</>
        )}
      </p>,
    );
  }

  if (s.content === 'list' && m.listScrolls !== undefined) {
    parts.push(
      <p key="list">
        {m.listScrolls ? (
          <>
            Die Liste scrollt: <code>.main</code> ist nicht höher als der Platz, also bekommt <code>.list</code> eine begrenzte Höhe.
          </>
        ) : col && m.size > m.avail + 0.5 ? (
          <>
            Die Liste scrollt nicht, obwohl sie <code>overflow: auto</code> hat: <code>.main</code> ist wegen{' '}
            <code>min-height: auto</code> so hoch wie die ganze Liste. Setz <code>min-height: 0</code> auf <code>.main</code>.
          </>
        ) : col && s.ov !== 'visible' && s.ov !== 'clip' ? (
          <>
            <code>.main</code> selbst ist jetzt der Scroll-Container. Die Liste muss nicht scrollen.
          </>
        ) : (
          <>Die Liste scrollt nicht. Sie hat genug Platz{col ? '' : ' (in einer Zeile ist der Container so hoch wie sein Inhalt)'}.</>
        )}
      </p>,
    );
  }

  if (Math.abs(predicted - m.size) > 1.5) {
    parts.push(
      <p key="diff">
        Hinweis: Das vereinfachte Modell erwartet {fmt(predicted)}px, gemessen sind {fmt(m.size)}px. Dein Browser rechnet hier
        anders als das Modell. Maßgeblich ist der gemessene Wert.
      </p>,
    );
  }
  return <>{parts}</>;
}
