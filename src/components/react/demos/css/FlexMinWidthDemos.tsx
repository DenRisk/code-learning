'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Automatische Mindestgröße“. Alle Größen misst der Browser in der Vorschau.

const fmt = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 0 })} px`;

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `body{padding:10px;font-size:14px}
.layout,.app{outline:2px dashed #8c7799;outline-offset:2px}
.sidebar,.head{box-sizing:border-box;padding:6px;background:#5b4a63;color:#fff;font:700 12px/1.3 ui-monospace,monospace}
.main,.content{background:#bfe0ff;color:#1e1226}
p{margin:0}`;

const LAYOUT_CSS = `.layout {
  display: flex;
  gap: 8px;
  width: 220px;
}
.sidebar {
  flex: none;
  width: 60px;
}`;

interface RowMeasure {
  /** Breite von .main */
  size: number;
  /** Platz neben der Sidebar */
  avail: number;
  /** min-content-Breite von .main, an einer unsichtbaren Kopie gemessen */
  mc: number;
  /** So weit ragt der Inhalt aus .main heraus */
  textOver: number;
  computedMin: string;
}

function measureRow(doc: Document): RowMeasure | null {
  const win = doc.defaultView;
  const layout = doc.querySelector<HTMLElement>('.layout');
  const main = doc.querySelector<HTMLElement>('.main');
  const side = doc.querySelector<HTMLElement>('.sidebar');
  if (!win || !layout || !main || !side) return null;
  const gap = parseFloat(win.getComputedStyle(layout).columnGap) || 0;
  // Absolut positioniert ist die Kopie kein Flex-Item mehr
  const copy = main.cloneNode(true) as HTMLElement;
  copy.setAttribute('aria-hidden', 'true');
  copy.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;min-width:0;width:min-content';
  layout.appendChild(copy);
  const mc = copy.getBoundingClientRect().width;
  copy.remove();
  return {
    size: main.getBoundingClientRect().width,
    avail: layout.clientWidth - side.getBoundingClientRect().width - gap,
    mc,
    textOver: main.scrollWidth - main.clientWidth,
    computedMin: win.getComputedStyle(main).minWidth,
  };
}

const fitsIn = (m: RowMeasure) => m.size <= m.avail + 0.5;

const sizeFacts = (m: RowMeasure | null) => [
  { label: 'Platz neben der Sidebar', value: m ? fmt(m.avail) : '…' },
  { label: <>Breite von <code>.main</code></>, value: m ? fmt(m.size) : '…', tone: m ? (fitsIn(m) ? ('good' as const) : ('bad' as const)) : undefined },
];

const rowDetails = (m: RowMeasure | null, css: string, html: string) => [
  {
    label: 'Messwerte',
    content: m ? (
      <>
        <Facts
          items={[
            { label: 'min-content-Breite von .main', value: fmt(m.mc) },
            { label: 'getComputedStyle: min-width', value: m.computedMin },
          ]}
        />
        <p>
          Die min-content-Breite stammt von einer unsichtbaren Kopie. <code>getComputedStyle</code> verrät die benutzte Mindestgröße
          nicht.
        </p>
      </>
    ) : null,
  },
  {
    label: 'Code',
    content: (
      <>
        <MiniCode lang="css" code={css} />
        <MiniCode lang="html" code={html} />
      </>
    ),
  },
];

/* ---------- 1. Welcher Inhalt hält .main breit? ---------- */

const IMG_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="190" height="60" viewBox="0 0 190 60"><rect width="190" height="60" fill="#fde7c8"/><path d="M0 60 60 22l36 24 32-16 62 30z" fill="#d9a35b"/><circle cx="160" cy="16" r="9" fill="#d6186f"/></svg>';
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(IMG_SVG)}`;
const IMG_ALT = 'Beispielbild, 190 mal 60 Pixel';
const IMG_HTML = `<img src="${IMG_SRC}" width="190" height="60" alt="${IMG_ALT}">`;
const IMG_SHOWN = `<img src="bild.svg" width="190" height="60" alt="${IMG_ALT}">`;

type Content = 'text' | 'url' | 'pre' | 'img' | 'fluid';
const CONTENTS: Record<Content, { label: string; html: string; shown?: string; css: string; fix: ReactNode }> = {
  text: { label: 'normaler Text', html: '<p>Kurze Wörter brechen von allein um.</p>', css: '', fix: null },
  url: {
    label: 'lange URL',
    html: '<p>example.com/artikel_12345678</p>',
    css: '',
    fix: (
      <>
        einen Umbruch: <code>overflow-wrap: anywhere</code>
      </>
    ),
  },
  pre: {
    label: 'Codezeile in <pre>',
    html: '<pre>const a = getUser(42);</pre>',
    css: 'pre {\n  margin: 0;\n  font-size: 13px;\n}',
    fix: (
      <>
        einen Scrollbereich: <code>overflow-x: auto</code>
      </>
    ),
  },
  img: {
    label: 'Bild, 190 px breit',
    html: IMG_HTML,
    shown: IMG_SHOWN,
    css: 'img {\n  display: block;\n}',
    fix: <code>max-width: 100%</code>,
  },
  fluid: {
    label: 'Bild mit max-width: 100%',
    html: IMG_HTML,
    shown: IMG_SHOWN,
    css: 'img {\n  display: block;\n  max-width: 100%;\n  height: auto;\n}',
    fix: null,
  },
};
const CONTENT_OPTIONS = (Object.keys(CONTENTS) as Content[]).map((value) => ({ value, label: CONTENTS[value].label }));

export function FlexMinWidthContentDemo() {
  const [content, setContent] = useState<Content>('url');
  const [zero, setZero] = useState(false);
  const [m, setM] = useState<RowMeasure | null>(null);
  const c = CONTENTS[content];
  const css = `${LAYOUT_CSS}
.main {
  flex: 1;${zero ? '\n  min-width: 0;' : ''}
  padding: 6px;
}${c.css ? `\n${c.css}` : ''}`;
  const page = (inner: string) => `<div class="layout">
  <div class="sidebar">Sidebar</div>
  <div class="main">${inner}</div>
</div>`;
  const onRender = useCallback((doc: Document) => setM(measureRow(doc)), []);

  let result: ReactNode = 'Wird gemessen …';
  if (m) {
    if (!fitsIn(m))
      result = (
        <>
          Der Inhalt lässt sich nicht schmaler machen. <code>.main</code> ragt {fmt(m.size - m.avail)} über den Container.
        </>
      );
    else if (m.textOver > 0.5)
      result = (
        <>
          Die Box passt jetzt, aber der Inhalt ragt heraus. Er braucht noch {c.fix}.
        </>
      );
    else if (content === 'fluid') result = 'Dieses Bild darf schrumpfen. Darum schrumpft .main mit, auch ohne den Schalter.';
    else result = zero ? 'Alles passt, das war auch ohne den Schalter so.' : 'Alles passt. Die Mindestbreite ist nur das längste Wort.';
  }

  return (
    <MiniPlayground
      title="Welcher Inhalt hält .main breit?"
      task="Probier jeden Inhalt einmal ohne und einmal mit dem Schalter."
      onReset={() => {
        setContent('url');
        setZero(false);
      }}
      controls={
        <>
          <Select label="Inhalt von .main" value={content} options={CONTENT_OPTIONS} onChange={setContent} />
          <Toggle label="min-width: 0 auf .main" checked={zero} onChange={setZero} />
        </>
      }
      result={result}
      details={rowDetails(m, css, page(c.shown ?? c.html))}
    >
      <LivePreview title="Vorschau: Sidebar und .main in einem 220 px breiten Container" html={page(c.html)} css={`${VISUAL_CSS}\n${css}`} minHeight={76} onRender={onRender} />
      <Facts items={sizeFacts(m)} />
    </MiniPlayground>
  );
}

/* ---------- 2. Welche Zeile hilft? ---------- */

type Fix = 'none' | 'shrink' | 'basis' | 'width' | 'clip' | 'hidden' | 'zero';
const FIXES: Record<Fix, { label: string; decl: string; why: ReactNode }> = {
  none: { label: 'nichts', decl: '', why: 'Die URL legt die Mindestbreite fest.' },
  shrink: { label: 'flex-shrink: 10', decl: 'flex-shrink: 10;', why: 'Das Schrumpfen endet an der Mindestbreite, egal wie groß der Faktor ist.' },
  basis: { label: 'flex-basis: 60px', decl: 'flex-basis: 60px;', why: 'Die Basis ist nur der Startwert. Die Mindestbreite bleibt.' },
  width: { label: 'width: 60px', decl: 'width: 60px;', why: 'Eine feste Breite deckelt die Mindestbreite auf 60 px. flex: 1 füllt dann den Platz.' },
  clip: { label: 'overflow: clip', decl: 'overflow: clip;', why: 'clip macht .main nicht zum Scroll-Container.' },
  hidden: { label: 'overflow: hidden', decl: 'overflow: hidden;', why: 'Scroll-Container haben die Mindestbreite 0. Die URL wird aber abgeschnitten.' },
  zero: { label: 'min-width: 0', decl: 'min-width: 0;', why: 'Nur die Mindestbreite ändert sich. Die URL ragt noch heraus und braucht einen Umbruch.' },
};
const FIX_OPTIONS = (Object.keys(FIXES) as Fix[]).map((value) => ({ value, label: FIXES[value].label }));
const FIX_HTML = `<div class="layout">
  <div class="sidebar">Sidebar</div>
  <div class="main">example.com/artikel_12345678</div>
</div>`;

export function FlexMinWidthFixDemo() {
  const [fix, setFix] = useState<Fix>('none');
  const [m, setM] = useState<RowMeasure | null>(null);
  const css = `${LAYOUT_CSS}
.main {
  flex: 1;${FIXES[fix].decl ? `\n  ${FIXES[fix].decl}` : ''}
  padding: 6px;
  box-sizing: border-box;
}`;
  const onRender = useCallback((doc: Document) => setM(measureRow(doc)), []);
  return (
    <MiniPlayground
      title="Welche Zeile lässt .main schrumpfen?"
      task={
        <>
          <code>.main</code> hat schon <code>flex: 1</code>. Rate vor jeder Auswahl, ob sie hilft.
        </>
      }
      onReset={() => setFix('none')}
      controls={<Select label=".main bekommt zusätzlich" value={fix} options={FIX_OPTIONS} onChange={setFix} />}
      result={
        m ? (
          <>
            <strong>{fitsIn(m) ? 'Die Box passt.' : 'Die Box ist zu breit.'}</strong> {FIXES[fix].why}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
      details={rowDetails(m, css, FIX_HTML)}
    >
      <LivePreview title="Vorschau: .main mit einer langen URL" html={FIX_HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={64} onRender={onRender} />
      <Facts items={sizeFacts(m)} />
    </MiniPlayground>
  );
}

/* ---------- 3. Ellipse ---------- */

const ELLIPSIS_HTML = `<div class="layout">
  <div class="sidebar">Sidebar</div>
  <div class="main">
    <div class="file">
      <span class="icon">PDF</span>
      <div class="file-body">
        <p class="file-name">Quartalsbericht_2026.pdf</p>
      </div>
    </div>
  </div>
</div>`;

export function FlexMinWidthEllipsisDemo() {
  const [outer, setOuter] = useState(false);
  const [innerOn, setInner] = useState(false);
  const [m, setM] = useState<{ main: number; avail: number; body: number; cut: boolean } | null>(null);
  const css = `${LAYOUT_CSS}
.main {
  flex: 1;${outer ? '\n  min-width: 0;' : ''}
}
.file {
  display: flex;
  gap: 6px;
}
.icon {
  flex: none;
}${innerOn ? '\n.file-body {\n  min-width: 0;\n}' : ''}
.file-name {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}`;
  const visual = `${VISUAL_CSS}
.main{padding:6px}
.icon{padding:0 4px;border-radius:4px;background:#5b4a63;color:#fff;font:700 11px/21px ui-monospace,monospace}
.file-body{outline:2px solid #c21366;background:#fff}`;

  const onRender = useCallback((doc: Document) => {
    const r = measureRow(doc);
    const body = doc.querySelector('.file-body');
    const name = doc.querySelector('.file-name');
    if (!r || !body || !name) return;
    setM({ main: r.size, avail: r.avail, body: body.getBoundingClientRect().width, cut: name.scrollWidth > name.clientWidth });
  }, []);

  return (
    <MiniPlayground
      title="Wann erscheint die Ellipse?"
      task={
        <>
          <code>.file-name</code> hat schon alle drei Zeilen für die Ellipse. Wie viele Schalter brauchst du?
        </>
      }
      onReset={() => {
        setOuter(false);
        setInner(false);
      }}
      controls={
        <>
          <Toggle label="min-width: 0 auf .main" checked={outer} onChange={setOuter} />
          <Toggle label="min-width: 0 auf .file-body" checked={innerOn} onChange={setInner} />
        </>
      }
      result={
        outer && innerOn
          ? 'Beide Flex-Items dürfen schrumpfen. Erst jetzt ist der Name schmaler als sein Text.'
          : outer
            ? '.main passt. Aber .file-body (pinker Rahmen) bleibt so breit wie der Name und ragt heraus.'
            : innerOn
              ? '.main ist noch so breit wie der ganze Name. Also gibt es nichts zu kürzen.'
              : 'Kein Flex-Item darf schrumpfen. Die Zeile läuft über.'
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={ELLIPSIS_HTML} /> },
      ]}
    >
      <LivePreview title="Vorschau: Dateiname in zwei verschachtelten Flex-Layouts" html={ELLIPSIS_HTML} css={`${visual}\n${css}`} minHeight={60} onRender={onRender} />
      <Facts
        items={[
          { label: <>Breite von <code>.main</code></>, value: m ? `${fmt(m.main)} (Platz: ${fmt(m.avail)})` : '…', tone: m ? (m.main <= m.avail + 0.5 ? 'good' : 'bad') : undefined },
          { label: <>Breite von <code>.file-body</code></>, value: m ? fmt(m.body) : '…' },
          { label: 'Ellipse sichtbar', value: m ? (m.cut ? 'ja' : 'nein') : '…', tone: m ? (m.cut ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Spalte mit Scrollbereich ---------- */

type ColFix = 'none' | 'zero' | 'auto';
const COL_OPTIONS = [
  { value: 'none' as const, label: 'nichts' },
  { value: 'zero' as const, label: 'min-height: 0' },
  { value: 'auto' as const, label: 'overflow: auto' },
];
const COL_RESULT: Record<ColFix, ReactNode> = {
  none: (
    <>
      <code>.content</code> ist so hoch wie die ganze Liste. Darum muss die Liste nie scrollen.
    </>
  ),
  zero: (
    <>
      <code>.content</code> passt in den Rest der Spalte. Die Liste hat zu wenig Platz und scrollt.
    </>
  ),
  auto: (
    <>
      Hilft auch: Ein Scroll-Container hat die Mindesthöhe 0. <code>.content</code> passt, die Liste scrollt.
    </>
  ),
};
const COL_HTML = `<div class="app">
  <div class="head">Kopfzeile</div>
  <div class="content">
    <div class="list" tabindex="0" role="region" aria-label="Nachrichten">
${Array.from({ length: 5 }, (_, i) => `      <p>Nachricht ${i + 1}</p>`).join('\n')}
    </div>
  </div>
</div>`;

export function FlexMinHeightDemo() {
  const [fix, setFix] = useState<ColFix>('none');
  const [m, setM] = useState<{ size: number; avail: number; list: boolean } | null>(null);
  const css = `.app {
  display: flex;
  flex-direction: column;
  height: 100px;
}
.content {
  flex: 1;${fix === 'zero' ? '\n  min-height: 0;' : fix === 'auto' ? '\n  overflow: auto;' : ''}
  display: flex;
  flex-direction: column;
}
.list {
  flex: 1;
  overflow: auto;
}`;
  const visual = `${VISUAL_CSS}
.head{flex:none}
.list p{padding:1px 8px;border-bottom:1px solid #7fb2e0}
.list:focus-visible{outline:3px solid #c21366;outline-offset:-3px}`;

  const onRender = useCallback((doc: Document) => {
    const app = doc.querySelector('.app');
    const head = doc.querySelector('.head');
    const content = doc.querySelector('.content');
    const list = doc.querySelector('.list');
    if (!app || !head || !content || !list) return;
    setM({
      size: content.getBoundingClientRect().height,
      avail: app.clientHeight - head.getBoundingClientRect().height,
      list: list.scrollHeight > list.clientHeight + 1,
    });
  }, []);

  return (
    <MiniPlayground
      title="Warum scrollt die Liste nicht?"
      task={
        <>
          Die gestrichelte Spalte ist nur 100 px hoch. Lass <code>.content</code> schrumpfen.
        </>
      }
      onReset={() => setFix('none')}
      controls={<Select label=".content bekommt zusätzlich" value={fix} options={COL_OPTIONS} onChange={setFix} />}
      result={COL_RESULT[fix]}
      details={[{ label: 'CSS', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Spalte mit Kopfzeile und Liste" html={COL_HTML} css={`${visual}\n${css}`} minHeight={164} onRender={onRender} />
      <Facts
        items={[
          { label: <>Höhe von <code>.content</code></>, value: m ? `${fmt(m.size)} (Platz: ${fmt(m.avail)})` : '…', tone: m ? (m.size <= m.avail + 0.5 ? 'good' : 'bad') : undefined },
          { label: 'Liste scrollt', value: m ? (m.list ? 'ja' : 'nein') : '…', tone: m ? (m.list ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
