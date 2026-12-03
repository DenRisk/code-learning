'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/html-document.css';

// Dokument-Baukasten (html/dokumentaufbau).
// Aus den Schaltern entsteht ein vollständiges HTML-Dokument. Es wird zweimal vom Browser verarbeitet:
// 1. DOMParser (eigenes, inertes Dokument): compatMode, characterSet, lang, title, Elemente im DOM.
// 2. Ein iframe mit Blob-URL und sandbox="allow-same-origin" (ohne allow-scripts): echtes Rendering,
//    damit Quirks sichtbar und messbar werden. LivePreview geht hier nicht: Es setzt immer <!doctype html>,
//    und iframe-srcdoc-Dokumente sind laut Spezifikation nie im Quirks-Modus.

type Doctype = 'none' | 'html5' | 'html401' | 'html401sys';
type Lang = 'none' | 'de' | 'en';
type Charset = 'first' | 'late' | 'none';

const DOCTYPES: Record<Doctype, { label: string; code: string }> = {
  none: { label: 'kein DOCTYPE', code: '' },
  html5: { label: '<!DOCTYPE html>', code: '<!DOCTYPE html>' },
  html401: {
    label: 'HTML 4.01 Transitional ohne System-ID',
    code: '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN">',
  },
  html401sys: {
    label: 'HTML 4.01 Transitional mit System-ID',
    code: '<!DOCTYPE HTML PUBLIC "-//W3C//DTD HTML 4.01 Transitional//EN"\n  "http://www.w3.org/TR/html4/loose.dtd">',
  },
};

interface State {
  doctype: Doctype;
  tags: boolean;
  lang: Lang;
  charset: Charset;
  viewport: boolean;
  title: boolean;
  stylesheet: boolean;
}

const START: State = { doctype: 'html5', tags: true, lang: 'de', charset: 'first', viewport: true, title: true, stylesheet: true };

const CHARSET_TAG = '<meta charset="utf-8">';
const BAR_HEIGHT = 24;
const BOX_WIDTH = 160;

/** Lange Kommentare vor <meta charset>: schieben es hinter die ersten 1024 Bytes. Je Zeile ein Kommentar. */
const LONG_COMMENT = Array.from(
  { length: 12 },
  (_, i) => `<!-- Build-Hinweis ${String(i + 1).padStart(2, '0')}: steht nur hier, damit der Kopf über 1024 Bytes wächst. -->`,
);

/** Erzeugt den Quelltext aus den Schaltern */
function buildSource(s: State): string {
  const out: string[] = [];
  const dt = DOCTYPES[s.doctype].code;
  if (dt) out.push(dt);
  // Ohne lang lässt sich das <html>-Start-Tag weglassen. Mit lang braucht das Attribut einen Platz.
  const langAttr = s.lang === 'none' ? '' : ` lang="${s.lang}"`;
  const writeHtml = s.tags || s.lang !== 'none';
  const ind = s.tags ? '  ' : '';
  if (writeHtml) out.push(`<html${langAttr}>`);
  if (s.tags) out.push('<head>');
  if (s.charset === 'first') out.push(ind + CHARSET_TAG);
  if (s.viewport) out.push(`${ind}<meta name="viewport" content="width=device-width, initial-scale=1">`);
  if (s.title) out.push(`${ind}<title>Dokument-Baukasten</title>`);
  if (s.charset === 'late') {
    out.push(...LONG_COMMENT.map((l) => ind + l));
    out.push(ind + CHARSET_TAG);
  }
  if (s.stylesheet) out.push(`${ind}<link rel="stylesheet" href="/styles/app.css">`);
  out.push(
    `${ind}<style>`,
    `${ind}  /* Testinhalt für die Vorschau */`,
    `${ind}  body { margin: 12px; font: 20px/1.4 system-ui, sans-serif; }`,
    `${ind}  td { border: 1px solid #b9a5c4; }`,
    `${ind}  .box { width: ${BOX_WIDTH}; background: #fde7c8; } /* Zahl ohne Einheit */`,
    `${ind}  .line { background: #c8efdc; }`,
    `${ind}  .bar { display: inline-block; width: 40px; height: ${BAR_HEIGHT}px; background: #4f8fcf; }`,
    `${ind}</style>`,
  );
  if (s.tags) out.push('</head>', '<body>');
  out.push(
    `${ind}<p>Absatz im body</p>`,
    `${ind}<table><tr><td>Text in einer Tabelle</td></tr></table>`,
    `${ind}<div class="box">.box</div>`,
    `${ind}<div class="line"><span class="bar"></span></div>`,
  );
  if (s.tags) out.push('</body>', '</html>');
  return out.join('\n');
}

/** Bytes bis zum Ende von <meta charset> (UTF-8), gemessen am Quelltext */
function charsetEnd(source: string): number | null {
  const i = source.indexOf(CHARSET_TAG);
  if (i < 0) return null;
  return new TextEncoder().encode(source.slice(0, i + CHARSET_TAG.length)).length;
}

/** Start-Tags im Quelltext je Elementname (Kommentare und DOCTYPE zählen nicht) */
function countSourceTags(source: string): Map<string, number> {
  const m = new Map<string, number>();
  const noComments = source.replace(/<!--[\s\S]*?-->/g, '');
  for (const t of noComments.matchAll(/<([a-zA-Z][a-zA-Z0-9-]*)/g)) {
    const n = t[1].toLowerCase();
    m.set(n, (m.get(n) ?? 0) + 1);
  }
  return m;
}

interface Parsed {
  compatMode: string;
  characterSet: string;
  lang: string;
  title: string;
  domElements: number;
  sourceTags: number;
  implied: string[];
  serialized: string;
}

function parse(source: string): Parsed | null {
  if (typeof DOMParser === 'undefined') return null;
  let doc: Document;
  try {
    // Eigenes Dokument ohne Browsing Context: keine Skripte, kein Laden von Ressourcen
    doc = new DOMParser().parseFromString(source, 'text/html');
  } catch {
    return null;
  }
  const src = countSourceTags(source);
  const dom = new Map<string, number>();
  const all = Array.from(doc.getElementsByTagName('*'));
  for (const el of all) dom.set(el.localName, (dom.get(el.localName) ?? 0) + 1);
  const implied = [...dom.entries()].filter(([n, c]) => c > (src.get(n) ?? 0)).map(([n]) => n);
  return {
    compatMode: doc.compatMode,
    characterSet: doc.characterSet,
    lang: doc.documentElement.lang,
    title: doc.title,
    domElements: all.length,
    sourceTags: [...src.values()].reduce((a, b) => a + b, 0),
    implied,
    serialized: doc.documentElement.outerHTML,
  };
}

interface Measured {
  compatMode: string;
  tdFontSize: string;
  bodyFontSize: string;
  boxWidth: number;
  lineHeight: number;
  barHeight: number;
}

type Mode = 'quirks' | 'limited-quirks' | 'no-quirks';

/** Modus aus den Messwerten ableiten: compatMode trennt nur Quirks von den anderen beiden */
function modeFrom(m: Measured): Mode {
  if (m.compatMode === 'BackCompat') return 'quirks';
  return m.lineHeight === m.barHeight ? 'limited-quirks' : 'no-quirks';
}

/** iframe mit echtem Dokument (Blob-URL). Kein srcdoc: srcdoc-Dokumente kennen keinen Quirks-Modus. */
function ModeFrame({ source, onMeasure }: { source: string; onMeasure: (m: Measured | null) => void }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(220);
  const onMeasureRef = useRef(onMeasure);
  onMeasureRef.current = onMeasure;

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    // Das Stylesheet aus dem Baukasten ist nur Text: Im iframe fällt der <link> weg, damit nichts geladen wird.
    const html = source.replace(/^\s*<link rel="stylesheet"[^>]*>\n?/m, '');
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    let ro: ResizeObserver | null = null;

    const measure = () => {
      const doc = frame.contentDocument;
      const win = frame.contentWindow;
      if (!doc?.body || !win) return;
      const q = (sel: string) => doc.querySelector<HTMLElement>(sel);
      const td = q('td');
      const box = q('.box');
      const line = q('.line');
      const bar = q('.bar');
      if (!td || !box || !line || !bar) return onMeasureRef.current(null);
      const bottom = Math.max(...Array.from(doc.body.children).map((c) => c.getBoundingClientRect().bottom));
      setHeight(Math.max(160, Math.ceil(bottom + 14)));
      onMeasureRef.current({
        compatMode: doc.compatMode,
        tdFontSize: win.getComputedStyle(td).fontSize,
        bodyFontSize: win.getComputedStyle(doc.body).fontSize,
        boxWidth: box.offsetWidth,
        lineHeight: line.offsetHeight,
        barHeight: bar.offsetHeight,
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

  return (
    <iframe ref={ref} title="Vorschau: dein Dokument, vom Browser gerendert" className="pg-frame" sandbox="allow-same-origin" style={{ height }} />
  );
}

const MODE_TEXT: Record<Mode, string> = {
  quirks: 'Quirks-Modus',
  'limited-quirks': 'Limited-Quirks-Modus',
  'no-quirks': 'No-Quirks-Modus (Standards)',
};

function explainDoctype(s: State, mode: Mode | null): ReactNode {
  switch (s.doctype) {
    case 'html5':
      return (
        <>
          <strong>DOCTYPE:</strong> <code>&lt;!DOCTYPE html&gt;</code> schaltet den No-Quirks-Modus ein. Die Zahl ohne Einheit in{' '}
          <code>.box</code> ist ungültig und wird ignoriert, die Tabelle erbt die Schriftgröße, und unter dem blauen Balken bleibt
          Platz für die Unterlänge (der „Strut“ der Zeile).
        </>
      );
    case 'none':
      return (
        <>
          <strong>DOCTYPE:</strong> Ohne DOCTYPE setzt der Parser das Dokument in den <strong>Quirks-Modus</strong>. Du siehst drei
          Quirks: <code>width: {BOX_WIDTH}</code> gilt als <code>{BOX_WIDTH}px</code>, die Tabelle fällt auf die Standardgröße zurück,
          und die Zeile mit dem Balken hat keinen Strut mehr.
        </>
      );
    case 'html401':
      return (
        <>
          <strong>DOCTYPE:</strong> Public-ID beginnt mit <code>-//W3C//DTD HTML 4.01 Transitional//</code>, System-ID fehlt. Laut
          Spezifikation heißt das <strong>Quirks-Modus</strong>, genau wie ganz ohne DOCTYPE.
        </>
      );
    case 'html401sys':
      return (
        <>
          <strong>DOCTYPE:</strong> Dieselbe Public-ID, aber mit System-ID (der URL). Laut Spezifikation ergibt das den{' '}
          <strong>Limited-Quirks-Modus</strong>. <code>compatMode</code> meldet trotzdem <code>CSS1Compat</code>. Erkennbar ist der
          Modus nur am Verhalten: Die Zeile mit dem Balken ist genau so hoch wie der Balken (kein Strut), der Rest verhält sich wie
          im Standards-Modus.
          {mode && mode !== 'limited-quirks' && <> (Dein Browser hat hier abweichend {MODE_TEXT[mode]} gemessen.)</>}
        </>
      );
  }
}

/** Playground: minimales Dokument zusammenstellen und sehen, was Parser und Rendering daraus machen */
export default function DocumentPlayground() {
  const [s, setS] = useState<State>(START);
  const [ready, setReady] = useState(false);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const set = <K extends keyof State>(key: K) => (v: State[K]) => setS((p) => ({ ...p, [key]: v }));

  // DOMParser und Blob-iframe gibt es nur im Browser. Beim statischen Export wird zuerst ohne Ergebnis gerendert.
  useEffect(() => setReady(true), []);

  const source = useMemo(() => buildSource(s), [s]);
  const parsed = useMemo(() => (ready ? parse(source) : null), [ready, source]);
  const bytes = useMemo(() => charsetEnd(source), [source]);
  const mode = measured ? modeFrom(measured) : null;

  const computed: ComputedValue[] = parsed
    ? [
        {
          label: 'document.compatMode',
          value: parsed.compatMode,
          hint: parsed.compatMode === 'BackCompat' ? 'Quirks-Modus' : 'No-Quirks oder Limited-Quirks (nicht unterscheidbar)',
        },
        {
          label: 'Ende von <meta charset>',
          value: bytes === null ? 'fehlt' : `Byte ${bytes}`,
          hint:
            bytes === null
              ? 'keine Encoding-Deklaration im Dokument'
              : bytes <= 1024
                ? 'innerhalb der ersten 1024 Bytes'
                : 'nach den ersten 1024 Bytes: zu spät',
        },
        {
          label: 'document.characterSet',
          value: parsed.characterSet,
          hint: 'DOMParser-Dokumente sind immer UTF-8, egal was im meta steht',
        },
        {
          label: 'documentElement.lang',
          value: parsed.lang ? `"${parsed.lang}"` : '""',
          hint: parsed.lang ? undefined : 'leer: Sprache unbekannt',
        },
        { label: 'document.title', value: parsed.title ? `"${parsed.title}"` : '""', hint: parsed.title ? undefined : 'kein title' },
        {
          label: 'Elemente',
          value: `${parsed.sourceTags} → ${parsed.domElements}`,
          hint: parsed.implied.length
            ? `Start-Tags im Quelltext → Elemente im DOM. Ergänzt: ${parsed.implied.join(', ')}`
            : 'Start-Tags im Quelltext → Elemente im DOM',
        },
      ]
    : [];

  const items: ReactNode[] = [explainDoctype(s, mode)];
  if (!s.tags) {
    items.push(
      <>
        <strong>Tags weggelassen:</strong> Im Quelltext fehlen{' '}
        {s.lang === 'none' ? (
          <>
            <code>&lt;html&gt;</code>, <code>&lt;head&gt;</code> und <code>&lt;body&gt;</code>
          </>
        ) : (
          <>
            <code>&lt;head&gt;</code> und <code>&lt;body&gt;</code> (das <code>&lt;html&gt;</code>-Start-Tag bleibt für{' '}
            <code>lang</code>)
          </>
        )}{' '}
        samt End-Tags. Das ist gültig. Der Parser legt die Elemente trotzdem an: Die DOM-Ansicht unten zeigt sie.
      </>,
    );
  }
  items.push(
    s.lang === 'none' ? (
      <>
        <strong>lang fehlt:</strong> Die Sprache ist unbekannt. Screenreader raten die Aussprache, automatische Silbentrennung mit{' '}
        <code>hyphens: auto</code> greift laut MDN nicht.
      </>
    ) : (
      <>
        <strong>lang=&quot;{s.lang}&quot;:</strong> Screenreader wählen die passende Aussprache, CSS kann sprachabhängig trennen.
        {s.lang === 'en' && <> Der Text ist aber deutsch: Ein falscher Wert ist so schlecht wie keiner.</>}
      </>
    ),
  );
  items.push(
    s.charset === 'first' ? (
      <>
        <strong>charset:</strong> Steht als erstes im Kopf, weit vor Byte 1024. Der Vorab-Scan (Prescan) des Browsers findet es
        sicher.
      </>
    ) : s.charset === 'late' ? (
      <>
        <strong>charset zu spät:</strong> Die Deklaration muss laut Spezifikation vollständig in den ersten 1024 Bytes stehen. Hier
        endet sie erst bei Byte {bytes}. Ohne Encoding im HTTP-Header rät der Browser zunächst und muss notfalls das Encoding
        wechseln und neu parsen. Die Vorschau zeigt das nicht (siehe Hinweis unten).
      </>
    ) : (
      <>
        <strong>charset fehlt:</strong> Ohne BOM und ohne <code>charset</code> im <code>Content-Type</code>-Header ist das
        Dokument ungültig. Der Browser muss das Encoding raten, z.B. nach Spracheinstellung.
      </>
    ),
  );
  if (!s.viewport) {
    items.push(
      <>
        <strong>viewport fehlt:</strong> Mobile Browser rendern dann in einem breiteren, virtuellen Viewport (MDN nennt 980px als
        Beispiel) und verkleinern das Ergebnis. Media Queries für schmale Bildschirme greifen nicht. Auf dem Desktop siehst du keinen
        Unterschied.
      </>,
    );
  }
  if (!s.title) {
    items.push(
      <>
        <strong>title fehlt:</strong> Ungültig. Der Kopf braucht genau ein <code>title</code> (Ausnahme: iframe-srcdoc). Tab,
        Verlauf, Lesezeichen und Suchergebnisse haben keinen sinnvollen Namen.
      </>,
    );
  }
  if (s.stylesheet) {
    items.push(
      <>
        <strong>Stylesheet:</strong> Gehört in den Kopf. Laut web.dev blockiert CSS dort das erste Rendern, bis es geladen ist. In
        dieser Demo ist der <code>&lt;link&gt;</code> nur Text und wird nicht geladen.
      </>,
    );
  }

  const frameFacts: { label: string; value: string; note: string }[] = measured
    ? [
        {
          label: 'Schriftgröße body → td',
          value: `${measured.bodyFontSize} → ${measured.tdFontSize}`,
          note: measured.tdFontSize === measured.bodyFontSize ? 'Tabelle erbt normal' : 'Quirk: Tabelle erbt font-size nicht',
        },
        {
          label: `.box mit width: ${BOX_WIDTH}`,
          value: `${measured.boxWidth}px breit`,
          note: measured.boxWidth === BOX_WIDTH ? 'Quirk: Zahl ohne Einheit gilt als px' : 'ungültig, ignoriert: volle Breite',
        },
        {
          label: 'Zeile mit Balken',
          value: `${measured.lineHeight}px hoch (Balken ${measured.barHeight}px)`,
          note: measured.lineHeight === measured.barHeight ? 'Quirk: kein Strut, keine Lücke' : 'Strut: Lücke unter dem Balken',
        },
      ]
    : [];

  return (
    <div className="hd-doc">
      <Playground
        title="Dokument-Baukasten"
        previewLabel="Dein Dokument"
        task={
          <p>
            Schalte die Teile eines Dokuments ein und aus. Dein Browser parst den Quelltext und rendert ihn. Welcher DOCTYPE schaltet
            welchen Modus ein? Was ergänzt der Parser, wenn du Tags weglässt?
          </p>
        }
        onReset={() => setS(START)}
        controls={
          <>
            <Select
              label="DOCTYPE"
              value={s.doctype}
              options={(Object.keys(DOCTYPES) as Doctype[]).map((k) => ({ value: k, label: DOCTYPES[k].label }))}
              onChange={set('doctype')}
            />
            <Toggle
              label="html-, head- und body-Tags schreiben"
              hint="Aus: Die Tags fehlen im Quelltext."
              checked={s.tags}
              onChange={set('tags')}
            />
            <Segmented
              label="lang am html-Element"
              value={s.lang}
              options={[
                { value: 'none', label: 'keins' },
                { value: 'de', label: 'de' },
                { value: 'en', label: 'en' },
              ]}
              onChange={set('lang')}
            />
            <Segmented
              label="meta charset"
              value={s.charset}
              options={[
                { value: 'first', label: 'zuerst' },
                { value: 'late', label: 'spät' },
                { value: 'none', label: 'fehlt' },
              ]}
              onChange={set('charset')}
            />
            <Toggle label="meta viewport" checked={s.viewport} onChange={set('viewport')} />
            <Toggle label="title" checked={s.title} onChange={set('title')} />
            <Toggle label="Stylesheet-Link" hint="Nur Text, wird nicht geladen." checked={s.stylesheet} onChange={set('stylesheet')} />
          </>
        }
        preview={<CodeView code={source} lang="text" label="Quelltext" />}
        aside={
          ready ? (
            <div className="hd-render">
              <p className="pg-sub">So rendert dein Browser das Dokument</p>
              <ModeFrame source={source} onMeasure={setMeasured} />
              {measured && (
                <>
                  <p className="hd-mode" aria-live="polite">
                    Gemessener Modus: <strong>{mode ? MODE_TEXT[mode] : '–'}</strong>
                  </p>
                  <dl className="hd-facts">
                    {frameFacts.map((f) => (
                      <div key={f.label}>
                        <dt>{f.label}</dt>
                        <dd>
                          <span className="pg-num">{f.value}</span>
                          <span className="pg-hint">{f.note}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </div>
          ) : null
        }
        computed={computed}
        result={
          <ul className="hd-list">
            {items.map((it, i) => (
              <li key={i}>{it}</li>
            ))}
          </ul>
        }
        code={parsed ? [{ lang: 'html', code: parsed.serialized, label: 'DOM nach dem Parsen: document.documentElement.outerHTML' }] : []}
        note={
          <>
            <strong>Gemessen:</strong> <code>compatMode</code>, <code>characterSet</code>, <code>lang</code>, <code>title</code> und die
            Elemente kommen von <code>DOMParser.parseFromString(…, &apos;text/html&apos;)</code>. Schriftgröße, Breite und Zeilenhöhe misst
            die Seite im iframe (Blob-URL, ohne Skripte). Der Modus daneben ist daraus abgeleitet: <code>BackCompat</code> heißt Quirks,
            sonst entscheidet die Zeilenhöhe. Die Byte-Position zählt die UTF-8-Bytes deines Quelltexts. <strong>Nicht gezeigt:</strong>{' '}
            Die Wirkung eines späten oder fehlenden <code>meta charset</code>. DOMParser-Dokumente sind immer UTF-8, und das iframe
            übernimmt laut Spezifikation das Encoding der Lern-Seite. Auch <code>viewport</code> und <code>lang</code> wirken hier nicht
            sichtbar, sie sind nur erklärt.
          </>
        }
      />
    </div>
  );
}
