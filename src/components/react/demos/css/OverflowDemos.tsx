'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Overflow und Textumbruch“. Alle Messwerte kommen live aus der Vorschau.
// Ob die Ellipse erscheint, kann ein Skript nicht messen. Das ist aus den Regeln abgeleitet.

type Ov = 'visible' | 'hidden' | 'clip' | 'scroll' | 'auto';
const OV_OPTIONS = (['visible', 'hidden', 'clip', 'scroll', 'auto'] as const).map((v) => ({ value: v, label: v }));
const isScrollable = (v: string) => v === 'hidden' || v === 'scroll' || v === 'auto';
const fmt = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} px`;

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `html{overflow:hidden}
body{padding:12px}
.box,.menu{background:#cfe6ff;color:#1e1226}
.box:focus-visible,.menu:focus-visible{outline:3px solid #d6186f;outline-offset:2px}`;
const A11Y = ' tabindex="0" role="region" aria-label="Beispielbox"';

/* ---------- 1. Die fünf Werte ---------- */

const LONG = 'Zeile 1: Overflow heißt, der Inhalt braucht mehr Platz, als die Box hat. Hier steht deshalb mehr Text, als hineinpasst.';
const SHORT = 'Dieser Text passt.';
const SCRIPT_TOP = 24;

const VALUE_RESULT: Record<Ov, string> = {
  visible: 'Der Text ragt unten sichtbar heraus.',
  hidden: 'Der Text ist abgeschnitten, ohne Scrollbalken.',
  clip: 'Der Text ist abgeschnitten, die Box ist kein Scroll-Container.',
  scroll: 'Abgeschnitten, und die Scrollbalken sind immer da.',
  auto: 'Abgeschnitten, und es gibt einen Scrollbalken, weil etwas übersteht.',
};
const VALUE_FIT: Record<Ov, string> = {
  visible: 'Alles passt, nichts ragt heraus.',
  hidden: 'Alles passt, nichts wird abgeschnitten.',
  clip: 'Alles passt, nichts wird abgeschnitten.',
  scroll: 'Alles passt. Die Scrollbalken sind bei scroll trotzdem da.',
  auto: 'Alles passt, also zeigt auto keine Scrollbalken.',
};

export function OverflowValuesDemo() {
  const [ov, setOv] = useState<Ov>('visible');
  const [short, setShort] = useState(false);
  const [script, setScript] = useState(false);
  const [m, setM] = useState<{ ch: number; sh: number; scrollTop: number; bar: number } | null>(null);
  const docRef = useRef<Document | null>(null);
  const scriptRef = useRef(script);
  scriptRef.current = script;

  const css = `.box {
  width: 200px;
  height: 90px;
  padding: 8px;
  border: 2px solid #5b4a63;
  overflow: ${ov};
}`;
  const attrs = ov === 'scroll' || ov === 'auto' ? A11Y : '';
  const html = `<div class="box"${attrs}>${short ? SHORT : LONG}</div>`;

  const measure = useCallback((doc: Document) => {
    docRef.current = doc;
    const box = doc.querySelector<HTMLElement>('.box');
    if (!box) return;
    box.scrollTop = scriptRef.current ? SCRIPT_TOP : 0;
    setM({
      ch: box.clientHeight,
      sh: box.scrollHeight,
      scrollTop: Math.round(box.scrollTop),
      bar: Math.max(0, box.offsetWidth - box.clientWidth - 4), // 4px: Rahmen links und rechts
    });
  }, []);

  // Der Schalter für das Skript ändert weder HTML noch CSS. Deshalb hier selbst neu messen.
  useEffect(() => {
    if (docRef.current) measure(docRef.current);
  }, [script, measure]);

  return (
    <MiniPlayground
      title="Was macht overflow?"
      task="Geh alle fünf Werte durch. Vergleiche hidden und clip mit eingeschaltetem Skript."
      onReset={() => {
        setOv('visible');
        setShort(false);
        setScript(false);
      }}
      controls={
        <>
          <Segmented label="overflow" value={ov} options={OV_OPTIONS} onChange={setOv} />
          <Toggle label="Kurzer Text, der passt" checked={short} onChange={setShort} />
          <Toggle label={`Skript: box.scrollTop = ${SCRIPT_TOP}`} checked={script} onChange={setScript} />
        </>
      }
      result={
        <>
          {(short ? VALUE_FIT : VALUE_RESULT)[ov]}
          {script && m && (m.scrollTop > 0 ? ' Das Skript hat den Text nach oben geschoben.' : ' Das Skript kann nichts verschieben.')}
        </>
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'Platz in der Box (clientHeight)', value: fmt(m.ch) },
                { label: 'Inhalt braucht (scrollHeight)', value: fmt(m.sh) },
                { label: 'Scroll-Container', value: isScrollable(ov) ? 'ja' : 'nein' },
                { label: 'scrollTop', value: fmt(m.scrollTop) },
                { label: 'Platz für den Scrollbalken', value: fmt(m.bar) },
              ]}
            />
          ) : null,
        },
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={`<div class="box"${attrs}>…</div>`} /> },
      ]}
    >
      <LivePreview title="Vorschau: Box mit zu viel Text" html={html} css={`${VISUAL_CSS}\nbody{min-height:126px}\n${css}\n.box{font-size:15px;box-sizing:border-box}`} minHeight={150} onRender={measure} />
    </MiniPlayground>
  );
}

/* ---------- 2. overflow-x und overflow-y ---------- */

const MENU_INNER = '<div class="punkte"><span>Start</span><span>Angebote</span><span>Kontakt</span></div><div class="dropdown">Winter<br>Sommer</div>';
const MENU_SHOWN = `<div class="menu">
  <div class="punkte">…</div>
  <div class="dropdown">…</div>
</div>`;

export function OverflowAxesDemo() {
  const [x, setX] = useState<Ov>('hidden');
  const [y, setY] = useState<Ov>('visible');
  const [m, setM] = useState<{ x: string; y: string } | null>(null);
  const css = `.menu {
  position: relative;
  width: 170px;
  height: 44px;
  overflow-x: ${x};
  overflow-y: ${y};
}

.dropdown {
  position: absolute;
  top: 100%;
}`;
  // Ist eine Achse scrollbar, kann die ganze Box Scrollbalken bekommen. Dann muss sie per Tastatur erreichbar sein.
  const attrs = isScrollable(x) || isScrollable(y) ? A11Y : '';
  const html = `<div class="menu"${attrs}>${MENU_INNER}</div>`;

  const onRender = useCallback((doc: Document) => {
    const menu = doc.querySelector('.menu');
    const win = doc.defaultView;
    if (!menu || !win) return;
    const cs = win.getComputedStyle(menu);
    setM({ x: cs.overflowX, y: cs.overflowY });
  }, []);

  const cx = m?.x ?? x;
  const cy = m?.y ?? y;
  const drop = cy === 'visible' ? 'Das Dropdown ragt frei nach unten heraus.' : cy === 'clip' || cy === 'hidden' ? 'Das Dropdown ist abgeschnitten.' : 'Das Dropdown steckt in der Box, du musst scrollen.';
  let rule: ReactNode = null;
  const changed = cx !== x ? { from: x, to: cx } : cy !== y ? { from: y, to: cy } : null;
  if (changed) {
    rule = (
      <>
        Aus <code>{changed.from}</code> wird <code>{changed.to}</code>, weil die andere Achse scrollbar ist.{' '}
      </>
    );
  } else if ((cx === 'clip' && isScrollable(cy)) || (cy === 'clip' && isScrollable(cx))) {
    rule = (
      <>
        Dein Browser behält <code>clip</code> neben der scrollbaren Achse.{' '}
      </>
    );
  }

  return (
    <MiniPlayground
      title="Wo bleibt das Dropdown?"
      task="Finde ein Paar, das seitlich abschneidet und das Dropdown trotzdem zeigt."
      onReset={() => {
        setX('hidden');
        setY('visible');
      }}
      controls={
        <>
          <Select label="overflow-x" value={x} options={OV_OPTIONS} onChange={setX} />
          <Select label="overflow-y" value={y} options={OV_OPTIONS} onChange={setY} />
        </>
      }
      result={
        <>
          {rule}
          {drop}
        </>
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={MENU_SHOWN} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Menü mit Dropdown"
        html={html}
        css={`${VISUAL_CSS}
body{min-height:96px;font-size:15px;line-height:1.4}
.menu{outline:2px solid #5b4a63}
.punkte{display:flex;gap:14px;width:max-content;padding:8px 10px}
.dropdown{left:10px;padding:4px 12px;background:#ffe08a;color:#1e1226}
${css}`}
        minHeight={120}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Berechnet (x / y)', value: m ? <code>{`${m.x} / ${m.y}`}</code> : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Ellipse ---------- */

export function OverflowEllipsisDemo() {
  const [ellipsis, setEllipsis] = useState(true);
  const [nowrap, setNowrap] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [m, setM] = useState<{ cw: number; sw: number } | null>(null);
  const css = `.title {
  width: 150px;${ellipsis ? '\n  text-overflow: ellipsis;' : ''}${nowrap ? '\n  white-space: nowrap;' : ''}${hidden ? '\n  overflow: hidden;' : ''}
}`;

  const onRender = useCallback((doc: Document) => {
    const t = doc.querySelector('.title');
    if (t) setM({ cw: t.clientWidth, sw: t.scrollWidth });
  }, []);

  let result: string;
  if (!nowrap) result = 'Der Text bricht um. Keine Zeile ist zu breit, also gibt es nichts zu kürzen.';
  else if (!hidden) result = `Der Text steht in einer Zeile und ragt heraus.${ellipsis ? ' Solange nichts abgeschnitten wird, kommt keine Ellipse.' : ''}`;
  else if (!ellipsis) result = 'Der Text ist abgeschnitten. Nichts zeigt, dass etwas fehlt.';
  else result = 'Alle drei Zeilen zusammen: Der Text endet mit „…“.';

  return (
    <MiniPlayground
      title="Warum kommt keine Ellipse?"
      task="Schalte ein, was noch fehlt, bis „…“ erscheint."
      onReset={() => {
        setEllipsis(true);
        setNowrap(false);
        setHidden(false);
      }}
      controls={
        <>
          <Toggle label="text-overflow: ellipsis" checked={ellipsis} onChange={setEllipsis} />
          <Toggle label="white-space: nowrap" checked={nowrap} onChange={setNowrap} />
          <Toggle label="overflow: hidden" checked={hidden} onChange={setHidden} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Titel in einer schmalen Box"
        html={'<div class="title">Winterjacke mit Kapuze in Rot</div>'}
        css={`${VISUAL_CSS}\n.title{padding:6px 8px;box-sizing:border-box;background:#cfe6ff;outline:2px solid #5b4a63}\n${css}`}
        minHeight={92}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Platz in der Box', value: m ? fmt(m.cw) : '…' },
          { label: 'Breite, die der Text braucht', value: m ? fmt(m.sw) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Lange Wörter ---------- */

type Break = 'normal' | 'anywhere' | 'break-all' | 'hyphens';
const BREAK_OPTIONS = [
  { value: 'normal' as const, label: 'nichts (Standard)' },
  { value: 'anywhere' as const, label: 'overflow-wrap: anywhere' },
  { value: 'break-all' as const, label: 'word-break: break-all' },
  { value: 'hyphens' as const, label: 'hyphens: auto' },
];
const BREAK_CSS: Record<Break, string> = {
  normal: '',
  anywhere: '\n  overflow-wrap: anywhere;',
  'break-all': '\n  word-break: break-all;',
  hyphens: '\n  hyphens: auto;',
};
const SEGMENTS = ['Schiff', 'fahrts', 'gesellschaft'];

/** Teile des langen Wortes nach Zeilen, und wie weit es über die Box ragt */
function measureWord(doc: Document): { parts: string[]; over: number } | null {
  const box = doc.querySelector<HTMLElement>('.box');
  const node = box?.firstChild;
  if (!box || !node || node.nodeType !== Node.TEXT_NODE) return null;
  const text = node.textContent ?? '';
  const start = text.indexOf('Schiff');
  const end = text.indexOf(' ', start);
  if (start < 0 || end < 0) return null;
  const lineHeight = parseFloat(doc.defaultView!.getComputedStyle(box).lineHeight) || 24;
  const parts: string[] = [];
  let top = -Infinity;
  let right = 0;
  const range = doc.createRange();
  for (let i = start; i < end; i++) {
    if (text[i] === '\u00AD') continue;
    // Zeile von Zeichen i: unterste Zeile des Bereichs vom Wortanfang bis einschließlich i.
    // Ein Bereich über nur ein Zeichen liefert am Zeilenanfang teils Rechtecke der vorigen Zeile mit.
    range.setStart(node, start);
    range.setEnd(node, i + 1);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (!rects.length) continue;
    const t = Math.max(...rects.map((r) => r.top));
    right = Math.max(right, ...rects.map((r) => r.right));
    if (t - top > lineHeight / 2) {
      parts.push('');
      top = t;
    }
    parts[parts.length - 1] += text[i];
  }
  return { parts, over: Math.max(0, right - (box.getBoundingClientRect().right - box.clientLeft)) };
}

/** Endet jeder Teil an einer Trennstelle, die mit &shy; vorgegeben ist? */
function onlyAtShy(parts: string[]): boolean {
  const ends = SEGMENTS.map((_, i) => SEGMENTS.slice(0, i + 1).join('').length);
  let pos = 0;
  return parts.every((p) => ends.includes((pos += p.length)));
}

export function OverflowWordDemo() {
  const [mode, setMode] = useState<Break>('normal');
  const [width, setWidth] = useState(130);
  const [shy, setShy] = useState(false);
  const [m, setM] = useState<{ parts: string[]; over: number } | null>(null);
  const css = `.box {
  width: ${width}px;${BREAK_CSS[mode]}
}`;
  const word = SEGMENTS.join(shy ? '&shy;' : '');
  const html = `<div class="box" lang="de">Die ${word} feiert.</div>`;
  const onRender = useCallback((doc: Document) => setM(measureWord(doc)), []);

  let result: ReactNode = 'Der Browser sucht im langen Wort nach einer Stelle zum Umbrechen.';
  if (m) {
    const over = m.over > 0.5;
    if (m.parts.length > 1) {
      if (mode === 'break-all') result = 'Der Browser bricht genau dort, wo die Zeile voll ist, ohne auf Silben zu achten.';
      else if (shy && onlyAtShy(m.parts))
        result = (
          <>
            Der Browser trennt an <code>&amp;shy;</code> und zeigt einen Strich.
          </>
        );
      else if (shy && mode === 'anywhere')
        result = (
          <>
            Zuerst trennt der Browser an <code>&amp;shy;</code> mit Strich. Was dann noch zu lang ist, bricht ohne Strich.
          </>
        );
      else if (mode === 'anywhere') result = 'Das Wort passt allein nicht in die Zeile. Erst dann wird es geteilt, ohne Strich.';
      else result = 'Dein Browser hat das Wort mit seinem Trennwörterbuch geteilt und einen Strich gesetzt.';
      if (over) result = <>{result} Ein Teil ragt trotzdem heraus.</>;
    } else if (over) {
      result =
        mode === 'hyphens' ? (
          <>
            Dein Browser trennt nicht, obwohl <code>lang=&quot;de&quot;</code> gesetzt ist. Ein passendes Wörterbuch fehlt ihm offenbar.
          </>
        ) : (
          <>Im Wort ist keine Stelle zum Umbrechen. Es ragt {fmt(m.over)} heraus.</>
        );
    } else {
      result = 'Das Wort passt in eine Zeile. Es muss nicht geteilt werden.';
    }
  }

  return (
    <MiniPlayground
      title="Wo bricht das lange Wort?"
      task="Vergleiche die Eigenschaften. Zieh die Box danach schmaler und breiter."
      onReset={() => {
        setMode('normal');
        setWidth(130);
        setShy(false);
      }}
      controls={
        <>
          <Select label="Eigenschaft" value={mode} options={BREAK_OPTIONS} onChange={setMode} />
          <Slider label="Breite der Box" value={width} min={80} max={230} step={5} unit="px" onChange={setWidth} />
          <Toggle label={'Wort enthält &shy;'} checked={shy} onChange={setShy} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'Teile des Wortes', value: m.parts.join(' | ') },
                { label: 'Ragt heraus', value: fmt(m.over) },
              ]}
            />
          ) : null,
        },
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={`<div class="box" lang="de">\n  Die ${word} feiert.\n</div>`} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: langes Wort in einer schmalen Box"
        html={html}
        css={`${VISUAL_CSS}\n.box{box-sizing:border-box;padding:6px 8px;border:2px solid #5b4a63}\n${css}`}
        minHeight={136}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
