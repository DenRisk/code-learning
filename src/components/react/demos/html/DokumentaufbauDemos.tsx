'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import { DomTree, HtmlSource, parseHtml, toTree, type TreeNode } from './DomTree';
import '../../../../styles/demos/html-document.css';

// Kleine Demos zur Lektion „Aufbau eines Dokuments“.

/* ---------- 1. DOCTYPE und Modus ---------- */

type Doctype = 'html5' | 'none' | 'html401' | 'html401sys';

const DOCTYPES: Record<Doctype, { label: string; code: string }> = {
  html5: { label: '<!DOCTYPE html>', code: '<!DOCTYPE html>' },
  none: { label: 'kein DOCTYPE', code: '' },
  html401: { label: 'HTML 4.01 Trans. ohne System-ID', code: '<!DOCTYPE HTML PUBLIC\n  "-//W3C//DTD HTML 4.01 Transitional//EN">' },
  html401sys: {
    label: 'HTML 4.01 Trans. mit System-ID',
    code: '<!DOCTYPE HTML PUBLIC\n  "-//W3C//DTD HTML 4.01 Transitional//EN"\n  "http://www.w3.org/TR/html4/loose.dtd">',
  },
};
const DOCTYPE_OPTIONS = (Object.keys(DOCTYPES) as Doctype[]).map((k) => ({ value: k, label: DOCTYPES[k].label }));

const BOX_WIDTH = 160;

const modeSource = (d: Doctype) =>
  `${DOCTYPES[d].code ? `${DOCTYPES[d].code}\n` : ''}<html lang="de">
<head>
  <meta charset="utf-8">
  <title>Modus</title>
  <style>
    body {
      margin: 10px;
      font: 20px/1.4 system-ui, sans-serif;
      color: #1e1226;
      background: #fff;
    }
    .box {
      width: ${BOX_WIDTH}; /* ohne Einheit */
      background: #fde7c8;
    }
    .line { background: #c8efdc; }
    .bar {
      display: inline-block;
      width: 40px;
      height: 24px;
      background: #4f8fcf;
    }
  </style>
</head>
<body>
  <div class="box">.box</div>
  <table><tr><td>Tabelle</td></tr></table>
  <div class="line"><span class="bar"></span></div>
</body>
</html>`;

interface Measured {
  compatMode: string;
  tdFontSize: string;
  bodyFontSize: string;
  boxWidth: number;
  gap: number;
}

type Mode = 'quirks' | 'limited' | 'no-quirks';

/** compatMode trennt nur Quirks von den anderen beiden. Limited-Quirks verrät sich durch die fehlende Lücke. */
const modeFrom = (m: Measured): Mode => (m.compatMode === 'BackCompat' ? 'quirks' : m.gap === 0 ? 'limited' : 'no-quirks');

/**
 * iframe mit echtem Dokument (Blob-URL, ohne Skripte). LivePreview geht nicht: Sie setzt immer <!doctype html>,
 * und srcdoc-Dokumente kennen keinen Quirks-Modus.
 */
function ModeFrame({ source, onMeasure }: { source: string; onMeasure: (m: Measured) => void }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(118);
  const onMeasureRef = useRef(onMeasure);
  onMeasureRef.current = onMeasure;

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const url = URL.createObjectURL(new Blob([source], { type: 'text/html' }));
    let ro: ResizeObserver | null = null;
    const measure = () => {
      const doc = frame.contentDocument;
      const win = frame.contentWindow;
      const q = (sel: string) => doc?.querySelector<HTMLElement>(sel);
      const [td, box, line, bar] = [q('td'), q('.box'), q('.line'), q('.bar')];
      if (!doc || !win || !td || !box || !line || !bar) return;
      setHeight(Math.ceil(line.getBoundingClientRect().bottom + 12));
      onMeasureRef.current({
        compatMode: doc.compatMode,
        tdFontSize: win.getComputedStyle(td).fontSize,
        bodyFontSize: win.getComputedStyle(doc.body).fontSize,
        boxWidth: box.offsetWidth,
        gap: line.offsetHeight - bar.offsetHeight,
      });
    };
    const onLoad = () => {
      measure();
      ro?.disconnect();
      ro = new ResizeObserver(measure);
      ro.observe(frame);
    };
    frame.addEventListener('load', onLoad);
    frame.src = url;
    return () => {
      frame.removeEventListener('load', onLoad);
      ro?.disconnect();
      URL.revokeObjectURL(url);
    };
  }, [source]);

  return <iframe ref={ref} title="Vorschau: Kasten, Tabelle und Balken" className="pg-frame" sandbox="allow-same-origin" style={{ height }} />;
}

const MODE_RESULT: Record<Mode, ReactNode> = {
  'no-quirks': (
    <>
      <strong>No-Quirks:</strong> <code>width: {BOX_WIDTH}</code> ist ungültig, der Kasten füllt die Zeile. Unter dem Balken bleibt eine
      Lücke.
    </>
  ),
  quirks: (
    <>
      <strong>Quirks:</strong> <code>width: {BOX_WIDTH}</code> gilt als <code>{BOX_WIDTH}px</code>. Die Tabelle erbt die Schriftgröße
      nicht, und die Lücke fehlt.
    </>
  ),
  limited: (
    <>
      <strong>Limited-Quirks:</strong> Nur die Lücke unter dem Balken fehlt. <code>compatMode</code> verrät das nicht.
    </>
  ),
};

export function DokumentModusDemo() {
  const [doctype, setDoctype] = useState<Doctype>('html5');
  const [m, setM] = useState<Measured | null>(null);
  const source = useMemo(() => modeSource(doctype), [doctype]);

  return (
    <MiniPlayground
      title="Ein DOCTYPE, drei Modi"
      task="Wechsle den DOCTYPE. Das CSS bleibt immer gleich."
      onReset={() => setDoctype('html5')}
      controls={<Select label="Erste Zeile im Dokument" value={doctype} options={DOCTYPE_OPTIONS} onChange={setDoctype} />}
      result={m ? MODE_RESULT[modeFrom(m)] : 'Dein Browser misst gerade.'}
      details={[
        { label: 'HTML', content: <MiniCode lang="html" code={source} label="Quelltext der Vorschau" /> },
        {
          label: 'Wie gemessen?',
          content: (
            <p>
              Alle Werte misst dein Browser in der Vorschau. Quirks erkennt die Demo an <code>BackCompat</code>. Limited-Quirks leitet sie
              aus der fehlenden Lücke ab.
            </p>
          ),
        },
      ]}
    >
      <ModeFrame source={source} onMeasure={setM} />
      <Facts
        items={[
          { label: <code>document.compatMode</code>, value: m?.compatMode ?? '…' },
          { label: 'Breite von .box', value: m ? `${m.boxWidth} px` : '…' },
          { label: 'Schrift: body / Tabelle', value: m ? `${m.bodyFontSize} / ${m.tdFontSize}` : '…' },
          { label: 'Lücke unter dem Balken', value: m ? `${m.gap} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. meta charset und die ersten 1024 Bytes ---------- */

const CHARSET_TAG = '<meta charset="utf-8">';
const LIMIT = 1024;
const MAX_LINES = 14;
const SCALE = 1600;

const charsetSource = (lines: number) =>
  [
    '<!DOCTYPE html>',
    '<html lang="de">',
    '<head>',
    ...Array.from({ length: lines }, (_, i) => `  <!-- Lizenztext, Zeile ${String(i + 1).padStart(2, '0')}: Dieser Kommentar steht vor dem meta-Element und kostet Bytes. -->`),
    `  ${CHARSET_TAG}`,
    '  <title>Shop</title>',
    '</head>',
  ].join('\n');

export function DokumentCharsetDemo() {
  const [lines, setLines] = useState(2);
  const source = charsetSource(lines);
  const end = useMemo(() => new TextEncoder().encode(source.slice(0, source.indexOf(CHARSET_TAG) + CHARSET_TAG.length)).length, [source]);
  const ok = end <= LIMIT;

  return (
    <MiniPlayground
      title="Findet der Browser das charset?"
      task="Schieb Kommentare vor das meta-Element, bis es zu spät kommt."
      onReset={() => setLines(2)}
      controls={<Slider label="Kommentarzeilen davor" value={lines} min={0} max={MAX_LINES} onChange={setLines} />}
      result={
        ok
          ? 'Das meta-Element steht ganz in den ersten 1024 Bytes. Der Prescan findet es.'
          : 'Zu spät: Das meta-Element endet hinter Byte 1024. Ohne HTTP-Header rät der Browser erst einmal.'
      }
      details={[{ label: 'HTML', content: <MiniCode lang="html" code={source} /> }]}
    >
      <div className="hd-bytes" role="img" aria-label={`Der Prescan liest bis Byte ${LIMIT}. meta charset endet bei Byte ${end}.`}>
        <div className="hd-bytes-scan" style={{ width: `${(LIMIT / SCALE) * 100}%` }}>
          <span>Prescan: 1024 Bytes</span>
        </div>
        <div className="hd-bytes-track">
          <div className="hd-bytes-before" style={{ width: `${(end / SCALE) * 100}%` }} />
          <div className="hd-bytes-meta" data-ok={ok} style={{ left: `${(end / SCALE) * 100}%` }} />
          <div className="hd-bytes-limit" style={{ left: `${(LIMIT / SCALE) * 100}%` }} />
        </div>
      </div>
      <Facts items={[{ label: 'meta charset endet bei', value: `Byte ${end}`, tone: ok ? 'good' : 'bad' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Was den head beendet ---------- */

type Extra = 'ohne' | 'div';

function headSource(extra: Extra, tags: boolean): string {
  const i = tags ? '  ' : '';
  return [
    '<!DOCTYPE html>',
    '<html lang="de">',
    tags && '<head>',
    `${i}<title>Shop</title>`,
    extra === 'div' && `${i}<div id="consent"></div>`,
    `${i}<meta name="viewport" content="…">`,
    tags && '</head>',
    tags && '<body>',
    `${i}<h1>Shop</h1>`,
    tags && '</body>',
    tags && '</html>',
  ]
    .filter(Boolean)
    .join('\n');
}

export function DokumentHeadDemo() {
  const [extra, setExtra] = useState<Extra>('ohne');
  const [tags, setTags] = useState(true);
  const [view, setView] = useState<'dom' | 'html'>('dom');
  const [m, setM] = useState<{ tree: TreeNode[]; parent: string } | null>(null);
  const source = headSource(extra, tags);

  useEffect(() => {
    const doc = parseHtml(source);
    setM({ tree: toTree([doc.documentElement]).tree, parent: doc.querySelector('meta')?.parentElement?.localName ?? '…' });
  }, [source]);

  return (
    <MiniPlayground
      title="Wo landet das meta?"
      task="Setz das div in den head und schau, was mit dem meta passiert."
      onReset={() => {
        setExtra('ohne');
        setTags(true);
        setView('dom');
      }}
      controls={
        <>
          <Segmented
            label="Vor dem meta steht"
            value={extra}
            options={[
              { value: 'ohne', label: 'nichts' },
              { value: 'div', label: '<div>' },
            ]}
            onChange={setExtra}
          />
          <Toggle label="head- und body-Tags schreiben" checked={tags} onChange={setTags} />
        </>
      }
      result={
        <>
          {extra === 'div' ? (
            <>
              Das <code>div</code> beendet den <code>head</code>. Das <code>meta</code> danach landet im <code>{m?.parent ?? 'body'}</code>.
            </>
          ) : (
            <>
              Das <code>meta</code> steht im <code>{m?.parent ?? 'head'}</code>, wo es hingehört.
            </>
          )}
          {!tags && ' Auch ohne die Tags entsteht derselbe Baum.'}
        </>
      }
    >
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          { id: 'dom', label: 'DOM', content: <DomTree tree={m?.tree ?? null} label="DOM-Baum des Dokuments" /> },
          { id: 'html', label: 'Quelltext', content: <HtmlSource title="Das hast du geschrieben" code={source} /> },
        ]}
      />
    </MiniPlayground>
  );
}
