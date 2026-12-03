'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/render-path.css';

// "Vom Byte zum Bild": Schritt-für-Schritt-Simulation des Critical Rendering Path.
// Gemessen (live im Browser): Bytes (TextEncoder), DOM (DOMParser, führt keine Skripte aus),
// CSSOM-Regeln (CSSStyleSheet.replaceSync), display/visibility (getComputedStyle) und Boxen
// (getBoundingClientRect) in einer LivePreview ohne allow-scripts.
// Modell (vereinfacht): Reihenfolge der Schritte, wer wann blockiert, Netzwerk. Keine Zeiten.

type StageId = 'bytes' | 'chars' | 'parse' | 'cssom' | 'script' | 'render' | 'layout' | 'paint' | 'composite';
type View = 'bytes' | 'chars' | 'tokens' | 'dom' | 'cssom' | 'script' | 'render' | 'layout' | 'paint' | 'composite';

const STAGE_LABEL: Record<StageId, string> = {
  bytes: 'Bytes',
  chars: 'Zeichen',
  parse: 'Tokens → DOM',
  cssom: 'CSSOM',
  script: 'Skript',
  render: 'Render Tree',
  layout: 'Layout',
  paint: 'Paint',
  composite: 'Composite',
};

interface Step {
  stage: StageId;
  title: string;
  /** Bereich im Quelltext, der in diesem Schritt verarbeitet wird */
  range: [number, number] | null;
  views: View[];
  /** DOM bis zu dieser Stelle im Quelltext (für Tokens/DOM/Skript) */
  upTo?: number;
  /** Ab wo die Tokens gezeigt werden */
  tokFrom?: number;
  /** Für den Skript-Schritt: Messung am DOM bis `upTo`, am fertigen DOM oder beides */
  scriptAt?: 'prefix' | 'full' | 'both';
  parser: string;
  render: string;
  net?: string;
  text: ReactNode;
}

interface FileDef {
  name: string;
  code: string;
}

interface Preset {
  id: string;
  label: string;
  src: string;
  /** Alles CSS, das am Ende gilt (Inline-Styles und geladene Dateien) */
  css: string;
  /** Quelle des CSS für die CSSOM-Ansicht */
  cssFrom: string;
  files: FileDef[];
  /** Name der Skriptdatei (falls vorhanden) */
  script?: string;
  steps: Step[];
}

// ---------- Dokumente ----------

const page = (head: string, body = '') => `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <title>Teeladen</title>
${head}
</head>
<body>
  <h1>Grüner Tee</h1>
  <p>Frisch aus <strong>Japan</strong>.</p>
${body}</body>
</html>`;

const BASE_CSS = 'h1 { color: #c21366; }';
const INLINE_STYLE = `  <style>${BASE_CSS}</style>`;
const SHOP_CSS = `h1 { color: #c21366; }
p { max-width: 30ch; }`;
const APP_JS = `const h1 = document.querySelector('h1');
console.log(h1);`;
const HIDE_CSS = `${BASE_CSS} .hint { display: none; } .ghost { visibility: hidden; }`;

// Bild für die Vorschau: inline als data-URL, damit nichts aus dem Netz geladen wird
const IMG_DATA =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90" viewBox="0 0 160 90"><rect width="160" height="90" fill="#c8efdc"/><path d="M52 30h48v26a20 20 0 0 1-20 20h-8a20 20 0 0 1-20-20z" fill="#0e5c4b"/><path d="M100 36h8a10 10 0 0 1 0 20h-8" fill="none" stroke="#0e5c4b" stroke-width="5"/></svg>',
  );

const at = (src: string, needle: string) => {
  const i = src.indexOf(needle);
  return i < 0 ? 0 : i;
};
const after = (src: string, needle: string) => at(src, needle) + needle.length;
const span = (src: string, needle: string): [number, number] => [at(src, needle), after(src, needle)];

// ---------- Gemeinsame Schritte ----------

function startSteps(): Step[] {
  return [
    {
      stage: 'bytes',
      title: 'Bytes kommen an',
      range: null,
      views: ['bytes'],
      parser: 'startet mit dem ersten Datenblock',
      render: 'noch nichts zu malen',
      net: 'HTML-Antwort trifft ein',
      text: (
        <>
          <p>
            Der Server schickt das Dokument als <strong>Bytes</strong>. Der Browser wartet nicht auf die ganze Datei:
            Laut MDN beginnt er mit dem Parsen, sobald der erste Datenblock da ist.
          </p>
          <p>
            Rechts siehst du die ersten Bytes, so wie dein Browser den Quelltext mit <code>TextEncoder</code> in UTF-8
            kodiert.
          </p>
        </>
      ),
    },
    {
      stage: 'chars',
      title: 'Bytes werden zu Zeichen',
      range: null,
      views: ['chars'],
      parser: 'dekodiert',
      render: 'noch nichts zu malen',
      text: (
        <>
          <p>
            Ein Decoder macht aus den Bytes <strong>Zeichen</strong>. Dafür braucht er das Encoding, hier UTF-8 aus{' '}
            <code>&lt;meta charset=&quot;utf-8&quot;&gt;</code>. Wie der Browser das Encoding findet, steht in{' '}
            <Link href="/html/dokumentaufbau/">Aufbau eines Dokuments</Link>.
          </p>
          <p>
            Achte auf das „ü“ in „Grüner“: ein Zeichen, aber zwei Bytes. Deshalb hat das Dokument mehr Bytes als
            Zeichen.
          </p>
        </>
      ),
    },
  ];
}

interface RenderOpts {
  hidden?: boolean;
  image?: boolean;
  blockingScript?: boolean;
}

function renderSteps(opts: RenderOpts = {}): Step[] {
  return [
    {
      stage: 'render',
      title: 'DOM + CSSOM = Render Tree',
      range: null,
      views: ['render'],
      parser: 'fertig',
      render: 'läuft',
      text: (
        <>
          <p>
            Aus DOM und CSSOM entsteht der <strong>Render Tree</strong>. Er enthält nur, was angezeigt wird. Laut MDN
            fehlen der <code>head</code> mit seinen Kindern und alles mit <code>display: none</code> samt Nachfahren.
          </p>
          {opts.hidden ? (
            <p>
              Hier fehlt deshalb <code>.hint</code>, obwohl es im DOM steht. <code>.ghost</code> mit{' '}
              <code>visibility: hidden</code> bleibt drin: Es braucht Platz im Layout.
            </p>
          ) : (
            <p>
              Der <code>head</code> fehlt, weil das User-Agent-Stylesheet ihm <code>display: none</code> gibt. Das misst
              dein Browser rechts mit <code>getComputedStyle</code>.
            </p>
          )}
          {opts.blockingScript && (
            <p>
              Laut web.dev blockiert ein klassisches Skript im <code>head</code> damit praktisch das Rendern des ganzen
              Inhalts: Vor ihm gibt es noch nichts, was der Browser malen könnte.
            </p>
          )}
        </>
      ),
    },
    {
      stage: 'layout',
      title: 'Layout: Größe und Position',
      range: null,
      views: ['layout'],
      parser: 'fertig',
      render: 'läuft',
      text: (
        <>
          <p>
            <strong>Layout</strong> berechnet für jede Box im Render Tree Größe und Position. Die Werte rechts misst
            dein Browser mit <code>getBoundingClientRect()</code> in der Vorschau, in ihrer aktuellen Breite.
          </p>
          {opts.image ? (
            <p>
              Das Bild hat <code>width</code> und <code>height</code>. So steht seine Größe fest, auch bevor die Datei
              da ist. Fehlt der Platz, kann die Seite laut web.dev springen, sobald das Bild lädt (Layout Shift).
            </p>
          ) : (
            <p>
              Ändert sich später etwas an Größe oder Position, rechnet der Browser neu. Laut MDN heißt das erste Layout
              „Layout“, jede weitere Berechnung „Reflow“.
            </p>
          )}
        </>
      ),
    },
    {
      stage: 'paint',
      title: 'Paint: Boxen werden Pixel',
      range: null,
      views: ['paint'],
      parser: 'fertig',
      render: 'malt',
      text: (
        <>
          <p>
            Beim <strong>Paint</strong> macht der Browser aus den Boxen Pixel: Text, Farben, Rahmen, Bilder. Erst jetzt
            siehst du etwas.
          </p>
          {opts.hidden && (
            <p>
              <code>.ghost</code> hat eine Box, wird aber nicht gemalt. Du siehst an seiner Stelle eine Lücke.
            </p>
          )}
          {opts.image && (
            <p>
              Bilder blockieren das Rendern laut web.dev nicht. Der Browser malt das Bild, sobald es geladen ist. Bis
              dahin bleibt die Fläche leer. In der Vorschau ist das Bild eine eingebettete Grafik und deshalb sofort da.
            </p>
          )}
        </>
      ),
    },
    {
      stage: 'composite',
      title: 'Composite: Ebenen zum Bild',
      range: null,
      views: ['composite'],
      parser: 'fertig',
      render: 'fertig',
      text: (
        <>
          <p>
            Liegen Teile der Seite auf eigenen Ebenen (Layers), setzt der Browser sie beim <strong>Compositing</strong>{' '}
            in der richtigen Reihenfolge zum fertigen Bild zusammen (MDN).
          </p>
          <p>
            Welche Ebenen dein Browser für diese Seite anlegt, lässt sich aus der Seite heraus nicht messen. Dieser
            Schritt ist deshalb nur Modell.
          </p>
        </>
      ),
    },
  ];
}

const cssomText = (inline: boolean): ReactNode =>
  inline ? (
    <>
      <p>
        Aus dem Inhalt von <code>&lt;style&gt;</code> baut der Browser das <strong>CSSOM</strong>. Ein Download fällt
        weg. Laut web.dev ist aber auch Inline-CSS render-blocking: Bis es verarbeitet ist, malt der Browser nichts.
      </p>
      <p>
        Rechts siehst du die Regeln, so wie dein Browser sie geparst hat. Die Farbe steht dort eventuell als{' '}
        <code>rgb()</code>: So speichert dein Browser den Wert.
      </p>
    </>
  ) : (
    <>
      <p>
        <code>shop.css</code> ist da und geparst. Jetzt ist das <strong>CSSOM</strong> vollständig, und das Rendern darf
        beginnen.
      </p>
      <p>
        Laut MDN nutzt der Browser ein halb fertiges CSSOM nicht: Spätere Regeln können frühere überschreiben. Deshalb
        ist CSS render-blocking.
      </p>
    </>
  );

// ---------- Presets ----------

function plain(): Preset {
  const src = page(INLINE_STYLE);
  const headEnd = after(src, '</head>');
  return {
    id: 'plain',
    label: 'Einfaches Dokument (Inline-CSS)',
    src,
    css: BASE_CSS,
    cssFrom: '<style> im head',
    files: [],
    steps: [
      ...startSteps(),
      {
        stage: 'parse',
        title: 'Den Kopf parsen',
        range: [0, headEnd],
        upTo: headEnd,
        tokFrom: 0,
        views: ['tokens', 'dom'],
        parser: 'läuft',
        render: 'wartet: CSSOM fehlt noch',
        text: (
          <>
            <p>
              Der <strong>Tokenizer</strong> macht aus Zeichen Tokens: DOCTYPE, Start-Tags, End-Tags, Text. Der{' '}
              <strong>Baumaufbau</strong> hängt jedes Token sofort in den DOM. Beides läuft verzahnt, nicht
              nacheinander.
            </p>
            <p>
              Der Text in <code>&lt;style&gt;</code> landet im DOM und geht zusätzlich an den CSS-Parser. Details zum
              Parser stehen in <Link href="/html/parsing-dom/">Parsing und DOM</Link>.
            </p>
          </>
        ),
      },
      {
        stage: 'cssom',
        title: 'CSSOM aus <style>',
        range: span(src, INLINE_STYLE.trim()),
        views: ['cssom'],
        parser: 'läuft',
        render: 'möglich, sobald das CSSOM fertig ist',
        text: cssomText(true),
      },
      {
        stage: 'parse',
        title: 'Den body parsen',
        range: [headEnd, src.length],
        upTo: src.length,
        tokFrom: headEnd,
        views: ['tokens', 'dom'],
        parser: 'fertig',
        render: 'möglich',
        text: (
          <p>
            Der Parser liest den <code>body</code> zu Ende. Der DOM ist vollständig. Laut MDN kann der Browser schon mit
            dem Rendern anfangen, bevor das ganze Dokument da ist. In diesem Modell gehen wir der Übersicht halber vom
            fertigen DOM aus.
          </p>
        ),
      },
      ...renderSteps(),
    ],
  };
}

function stylesheet(): Preset {
  const link = '<link rel="stylesheet" href="shop.css">';
  const src = page(`  ${link}`);
  const linkEnd = after(src, link);
  return {
    id: 'css',
    label: 'Externes Stylesheet (render-blocking)',
    src,
    css: SHOP_CSS,
    cssFrom: 'shop.css',
    files: [{ name: 'shop.css', code: SHOP_CSS }],
    steps: [
      ...startSteps(),
      {
        stage: 'parse',
        title: 'Parser findet <link rel="stylesheet">',
        range: [0, linkEnd],
        upTo: linkEnd,
        tokFrom: 0,
        views: ['tokens', 'dom'],
        parser: 'läuft',
        render: 'blockiert: wartet auf shop.css',
        net: 'shop.css wird angefordert',
        text: (
          <>
            <p>
              Der Parser trifft auf <code>&lt;link rel=&quot;stylesheet&quot;&gt;</code>. Der Browser fordert{' '}
              <code>shop.css</code> an. Eventuell hat der <strong>Preload Scanner</strong> den Download schon früher
              gestartet: Laut MDN liest er voraus und fordert CSS, Skripte und Fonts früh an.
            </p>
            <p>Ab jetzt ist das Rendern blockiert, bis das Stylesheet geladen und verarbeitet ist.</p>
          </>
        ),
      },
      {
        stage: 'parse',
        title: 'Parser läuft weiter',
        range: [linkEnd, src.length],
        upTo: src.length,
        tokFrom: linkEnd,
        views: ['tokens', 'dom'],
        parser: 'fertig',
        render: 'blockiert: wartet auf shop.css',
        net: 'shop.css lädt noch (Modell)',
        text: (
          <>
            <p>
              CSS blockiert das Parsen nicht. Laut MDN parst der Browser weiter, während das Stylesheet lädt. Der DOM
              wird fertig.
            </p>
            <p>
              Malen darf der Browser aber noch nicht. Ob <code>shop.css</code> vor oder nach dem Ende des Parsens
              ankommt, hängt vom Netz ab. Das Modell zeigt einen möglichen Fall.
            </p>
          </>
        ),
      },
      {
        stage: 'cssom',
        title: 'shop.css ist da: CSSOM',
        range: span(src, link),
        views: ['cssom'],
        parser: 'fertig',
        render: 'möglich',
        net: 'shop.css geladen',
        text: cssomText(false),
      },
      ...renderSteps(),
    ],
  };
}

function scriptPreset(kind: 'classic' | 'defer' | 'async'): Preset {
  const file = kind === 'async' ? 'stats.js' : 'app.js';
  const tag = `<script src="${file}"${kind === 'classic' ? '' : ` ${kind}`}></script>`;
  const src = page(`${INLINE_STYLE}\n  ${tag}`);
  const tagEnd = after(src, tag);
  const tagRange = span(src, tag);
  const base = {
    src,
    css: BASE_CSS,
    cssFrom: '<style> im head',
    files: [{ name: file, code: APP_JS }],
    script: file,
  };
  const parseHead: Step = {
    stage: 'parse',
    title: `Parser findet <script${kind === 'classic' ? '' : ` ${kind}`}>`,
    range: [0, tagEnd],
    upTo: tagEnd,
    tokFrom: 0,
    views: ['tokens', 'dom'],
    parser: 'läuft',
    render: 'wartet',
    net: `${file} wird angefordert`,
    text:
      kind === 'classic' ? (
        <>
          <p>
            Der Parser liest den Kopf. Aus <code>&lt;style&gt;</code> entsteht nebenbei das CSSOM. Dann kommt{' '}
            <code>&lt;script src=&quot;app.js&quot;&gt;</code>: ein klassisches Skript ohne <code>async</code> und{' '}
            <code>defer</code>.
          </p>
        </>
      ) : kind === 'defer' ? (
        <p>
          Mit <code>defer</code> lädt der Browser <code>app.js</code> laut HTML-Spezifikation parallel zum Parsen. Der
          Parser hält nicht an.
        </p>
      ) : (
        <p>
          Mit <code>async</code> lädt der Browser <code>stats.js</code> laut HTML-Spezifikation parallel zum Parsen. Der
          Parser hält nicht an.
        </p>
      ),
  };
  const parseRest: Step = {
    stage: 'parse',
    title: 'Den body parsen',
    range: [tagEnd, src.length],
    upTo: src.length,
    tokFrom: tagEnd,
    views: ['tokens', 'dom'],
    parser: 'fertig',
    render: 'möglich',
    net: kind === 'defer' ? 'app.js geladen oder lädt noch' : undefined,
    text:
      kind === 'classic' ? (
        <p>
          Erst nach dem Skript liest der Parser den <code>body</code>. Jetzt gibt es das <code>h1</code>, aber das
          Skript ist schon gelaufen.
        </p>
      ) : (
        <p>Der Parser liest den Rest des Dokuments. Der DOM ist fertig.</p>
      ),
  };

  if (kind === 'classic') {
    return {
      ...base,
      id: 'script',
      label: 'Klassisches <script> im head (parser-blocking)',
      steps: [
        ...startSteps(),
        parseHead,
        {
          stage: 'script',
          title: 'Parser hält an: app.js',
          range: tagRange,
          upTo: tagEnd,
          scriptAt: 'prefix',
          views: ['script'],
          parser: 'angehalten',
          render: 'nichts zu malen: body noch nicht geparst',
          net: 'app.js laden, dann ausführen',
          text: (
            <>
              <p>
                Der Parser hält an. Laut HTML-Spezifikation wird ein klassisches Skript ohne <code>async</code> und{' '}
                <code>defer</code> sofort geladen und ausgeführt, und das Parsen wartet, bis beides fertig ist. Der
                Grund: Das Skript könnte den DOM ändern.
              </p>
              <p>
                Gemessen am DOM bis hierhin findet <code>document.querySelector(&apos;h1&apos;)</code> nichts. Das{' '}
                <code>h1</code> gibt es noch nicht.
              </p>
              <p>
                Stünde davor ein externes Stylesheet, würde das Skript laut MDN zusätzlich auf dieses CSS warten.
                Skripte fragen oft Styles ab.
              </p>
            </>
          ),
        },
        parseRest,
        ...renderSteps({ blockingScript: true }),
      ],
    };
  }

  if (kind === 'defer') {
    return {
      ...base,
      id: 'defer',
      label: '<script defer>',
      steps: [
        ...startSteps(),
        parseHead,
        parseRest,
        {
          stage: 'script',
          title: 'Parsen fertig: app.js läuft',
          range: tagRange,
          upTo: src.length,
          scriptAt: 'full',
          views: ['script'],
          parser: 'fertig',
          render: 'nicht durch das Skript blockiert',
          net: 'app.js geladen',
          text: (
            <>
              <p>
                Laut MDN läuft ein <code>defer</code>-Skript, nachdem das Dokument geparst ist, aber vor dem Event{' '}
                <code>DOMContentLoaded</code>. Mehrere <code>defer</code>-Skripte laufen in der Reihenfolge, in der sie
                im Dokument stehen.
              </p>
              <p>
                Gemessen am fertigen DOM findet <code>document.querySelector(&apos;h1&apos;)</code> das <code>h1</code>.
              </p>
              <p>
                Ob der Browser schon vor diesem Skript zum ersten Mal malt, legt das Modell nicht fest. Laut MDN sind
                Skripte standardmäßig nicht render-blocking, nur parser-blocking.
              </p>
            </>
          ),
        },
        ...renderSteps(),
      ],
    };
  }

  return {
    ...base,
    id: 'async',
    label: '<script async>',
    steps: [
      ...startSteps(),
      parseHead,
      {
        stage: 'script',
        title: 'stats.js ist geladen: läuft sofort',
        range: tagRange,
        upTo: tagEnd,
        scriptAt: 'both',
        views: ['script'],
        parser: 'läuft oder ist schon fertig',
        render: 'wartet',
        net: 'stats.js geladen (Zeitpunkt offen)',
        text: (
          <>
            <p>
              Laut HTML-Spezifikation läuft ein <code>async</code>-Skript, sobald es geladen ist, auch wenn das Parsen
              noch nicht fertig ist. Wann das ist, hängt vom Netz ab. Mehrere <code>async</code>-Skripte haben deshalb
              keine feste Reihenfolge.
            </p>
            <p>
              Das Modell zeigt zwei mögliche Fälle, beide gemessen: Ist das Skript da, bevor der <code>body</code>{' '}
              geparst ist, findet es kein <code>h1</code>. Kommt es später, findet es das <code>h1</code>.
            </p>
            <p>
              Gut für unabhängige Skripte wie Analytics. Schlecht für Code, der den DOM oder andere Skripte braucht.
            </p>
          </>
        ),
      },
      parseRest,
      ...renderSteps(),
    ],
  };
}

function hiddenPreset(): Preset {
  const style = `  <style>${HIDE_CSS}</style>`;
  const body = `  <p class="hint">Gutschein: TEE10</p>\n  <p class="ghost">Platzhalter</p>\n`;
  const src = page(style, body);
  const headEnd = after(src, '</head>');
  return {
    id: 'hidden',
    label: 'display: none und visibility: hidden',
    src,
    css: HIDE_CSS,
    cssFrom: '<style> im head',
    files: [],
    steps: [
      ...startSteps(),
      {
        stage: 'parse',
        title: 'Den Kopf parsen',
        range: [0, headEnd],
        upTo: headEnd,
        tokFrom: 0,
        views: ['tokens', 'dom'],
        parser: 'läuft',
        render: 'wartet: CSSOM fehlt noch',
        text: (
          <p>
            Der Parser liest den Kopf. Der Text in <code>&lt;style&gt;</code> geht zusätzlich an den CSS-Parser.
          </p>
        ),
      },
      {
        stage: 'cssom',
        title: 'CSSOM aus <style>',
        range: span(src, style.trim()),
        views: ['cssom'],
        parser: 'läuft',
        render: 'möglich, sobald das CSSOM fertig ist',
        text: cssomText(true),
      },
      {
        stage: 'parse',
        title: 'Den body parsen',
        range: [headEnd, src.length],
        upTo: src.length,
        tokFrom: headEnd,
        views: ['tokens', 'dom'],
        parser: 'fertig',
        render: 'möglich',
        text: (
          <p>
            Beide Absätze mit <code>.hint</code> und <code>.ghost</code> stehen im DOM. CSS ändert am DOM nichts. Es
            entscheidet erst danach, was gezeigt wird.
          </p>
        ),
      },
      ...renderSteps({ hidden: true }),
    ],
  };
}

function imagePreset(): Preset {
  const img = '<img src="tasse.svg" alt="Teetasse" width="160" height="90">';
  const src = page(INLINE_STYLE, `  ${img}\n`);
  const headEnd = after(src, '</head>');
  return {
    id: 'image',
    label: 'Mit Bild',
    src,
    css: BASE_CSS,
    cssFrom: '<style> im head',
    files: [],
    steps: [
      ...startSteps(),
      {
        stage: 'parse',
        title: 'Den Kopf parsen',
        range: [0, headEnd],
        upTo: headEnd,
        tokFrom: 0,
        views: ['tokens', 'dom'],
        parser: 'läuft',
        render: 'wartet: CSSOM fehlt noch',
        text: (
          <p>
            Der Parser liest den Kopf. Aus <code>&lt;style&gt;</code> entsteht nebenbei das CSSOM.
          </p>
        ),
      },
      {
        stage: 'cssom',
        title: 'CSSOM aus <style>',
        range: span(src, INLINE_STYLE.trim()),
        views: ['cssom'],
        parser: 'läuft',
        render: 'möglich, sobald das CSSOM fertig ist',
        text: cssomText(true),
      },
      {
        stage: 'parse',
        title: 'Parser findet <img>',
        range: [headEnd, src.length],
        upTo: src.length,
        tokFrom: headEnd,
        views: ['tokens', 'dom'],
        parser: 'fertig',
        render: 'möglich: wartet nicht auf das Bild',
        net: 'tasse.svg wird angefordert',
        text: (
          <p>
            Der Parser findet <code>&lt;img&gt;</code>. Der Browser fordert das Bild an, wartet aber nicht darauf. Laut
            web.dev blockieren Bilder und Fonts das Rendern nicht. Das <code>img</code>-Element steht sofort im DOM.
          </p>
        ),
      },
      ...renderSteps({ image: true }),
    ],
  };
}

const PRESETS: Preset[] = [
  plain(),
  stylesheet(),
  scriptPreset('classic'),
  scriptPreset('defer'),
  scriptPreset('async'),
  hiddenPreset(),
  imagePreset(),
];

// ---------- Messen ----------

function parseDoc(html: string): Document | null {
  if (typeof DOMParser === 'undefined') return null;
  try {
    // Eigenes Dokument ohne Browsing Context: Skripte laufen nicht (MDN)
    return new DOMParser().parseFromString(html, 'text/html');
  } catch {
    return null;
  }
}

interface TNode {
  key: string;
  kind: 'doctype' | 'element' | 'text' | 'comment';
  name: string;
  attrs: [string, string][];
  text: string;
  children: TNode[];
}

/** DOM als reine Daten. Leerraum-Textknoten werden ausgeblendet und gezählt. */
function toTree(node: Node, key: string, stats: { ws: number }, hideBody: boolean): TNode | null {
  const base = { key, attrs: [] as [string, string][], text: '', children: [] as TNode[] };
  if (node.nodeType === Node.DOCUMENT_TYPE_NODE) return { ...base, kind: 'doctype', name: (node as DocumentType).name };
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node.textContent ?? '';
    if (t.trim() === '') {
      stats.ws++;
      return null;
    }
    return { ...base, kind: 'text', name: '#text', text: t };
  }
  if (node.nodeType === Node.COMMENT_NODE)
    return { ...base, kind: 'comment', name: '#comment', text: node.textContent ?? '' };
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as Element;
  if (hideBody && el.localName === 'body') return null;
  return {
    ...base,
    kind: 'element',
    name: el.localName,
    attrs: Array.from(el.attributes).map((a) => [a.name, a.value] as [string, string]),
    children: Array.from(el.childNodes)
      .map((c, i) => toTree(c, `${key}.${i}`, stats, hideBody))
      .filter((c): c is TNode => c !== null),
  };
}

interface DomInfo {
  tree: TNode[];
  ws: number;
  elements: number;
}

function domAt(src: string, upTo: number): DomInfo | null {
  const prefix = src.slice(0, upTo);
  const doc = parseDoc(prefix);
  if (!doc) return null;
  // Am Ende der Eingabe legt DOMParser ein leeres body an. Der echte Parser ist so weit noch nicht.
  const hideBody = !/<body[\s>]/i.test(prefix);
  const stats = { ws: 0 };
  const tree = Array.from(doc.childNodes)
    .map((n, i) => toTree(n, String(i), stats, hideBody))
    .filter((n): n is TNode => n !== null);
  const all = Array.from(doc.getElementsByTagName('*')).filter(
    (e) => !(hideBody && (e.localName === 'body' || e.closest('body'))),
  );
  return { tree, ws: stats.ws, elements: all.length };
}

function queryH1(src: string, upTo: number): string {
  const doc = parseDoc(src.slice(0, upTo));
  if (!doc) return '…';
  const h1 = doc.querySelector('h1');
  return h1 ? `<h1> „${h1.textContent ?? ''}“` : 'null';
}

interface CssRule {
  selector: string;
  decls: [string, string][];
}

function cssRules(css: string): CssRule[] | null {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return Array.from(sheet.cssRules).map((r) => {
      if (r instanceof CSSStyleRule) {
        const decls: [string, string][] = [];
        for (let i = 0; i < r.style.length; i++) {
          const prop = r.style[i];
          decls.push([prop, r.style.getPropertyValue(prop)]);
        }
        return { selector: r.selectorText, decls };
      }
      return { selector: r.cssText, decls: [] };
    });
  } catch {
    return null;
  }
}

interface Tok {
  kind: 'DOCTYPE' | 'Start-Tag' | 'End-Tag' | 'Kommentar' | 'Zeichen';
  name: string;
  detail: string;
}

/** Vereinfachter Nachbau des Tokenizers, nur für die Anzeige. Zeichen-Tokens sind zu Läufen zusammengefasst. */
function tokenize(s: string): { toks: Tok[]; ws: number } {
  const toks: Tok[] = [];
  let ws = 0;
  const re = /<!doctype\s+([^>]*)>|<!--([\s\S]*?)-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)([^>]*)>|[^<]+|</gi;
  for (const m of s.matchAll(re)) {
    if (m[1] !== undefined) toks.push({ kind: 'DOCTYPE', name: m[1].trim(), detail: '' });
    else if (m[2] !== undefined) toks.push({ kind: 'Kommentar', name: '', detail: m[2] });
    else if (m[3]) toks.push({ kind: 'End-Tag', name: m[3].toLowerCase(), detail: '' });
    else if (m[4])
      toks.push({ kind: 'Start-Tag', name: m[4].toLowerCase(), detail: (m[5] ?? '').replace(/\/$/, '').trim() });
    else if (m[0].trim() === '') ws++;
    else toks.push({ kind: 'Zeichen', name: '', detail: m[0].trim() });
  }
  return { toks, ws };
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface RNode {
  key: string;
  name: string;
  cls: string;
  text?: string;
  display: string;
  visibility: string;
  inTree: boolean;
  box?: Box;
  children: RNode[];
}

interface Measured {
  /** HTML und CSS, an denen gemessen wurde. Gleiche Vorschau = gleiche Messung, auch über Presets hinweg. */
  source: string;
  headDisplay: string;
  body: RNode | null;
  width: number;
  height: number;
}

function measureEl(el: Element, key: string, parentIn: boolean, win: Window): RNode {
  const cs = win.getComputedStyle(el);
  const inTree = parentIn && cs.display !== 'none';
  const r = el.getBoundingClientRect();
  const children: RNode[] = [];
  el.childNodes.forEach((c, i) => {
    if (c.nodeType === Node.ELEMENT_NODE) children.push(measureEl(c as Element, `${key}.${i}`, inTree, win));
    else if (c.nodeType === Node.TEXT_NODE && (c.textContent ?? '').trim() !== '') {
      children.push({
        key: `${key}.${i}`,
        name: '#text',
        cls: '',
        text: (c.textContent ?? '').trim(),
        display: '',
        visibility: cs.visibility,
        inTree,
        children: [],
      });
    }
  });
  return {
    key,
    name: el.localName,
    cls: el.getAttribute('class') ?? '',
    display: cs.display,
    visibility: cs.visibility,
    inTree,
    box: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    children,
  };
}

const flatten = (n: RNode | null): RNode[] => (n ? [n, ...n.children.flatMap(flatten)] : []);

// ---------- Ansichten ----------

function Badge({ kind }: { kind: 'measured' | 'model' }) {
  return kind === 'measured' ? (
    <span className="rp-badge rp-badge--measured">gemessen</span>
  ) : (
    <span className="rp-badge rp-badge--model">Modell</span>
  );
}

function Panel({ title, kind, children }: { title: string; kind: 'measured' | 'model'; children: ReactNode }) {
  const id = useId();
  return (
    <section className="rp-panel" aria-labelledby={id}>
      <h4 id={id} className="rp-panel-title">
        {title} <Badge kind={kind} />
      </h4>
      {children}
    </section>
  );
}

function DomTree({ nodes }: { nodes: TNode[] }) {
  return (
    <ul>
      {nodes.map((n) => (
        <li key={n.key}>
          {n.kind === 'element' ? (
            <span>
              <span className="rp-punct">&lt;</span>
              <span className="rp-tag">{n.name}</span>
              {n.attrs.map(([a, v]) => (
                <span key={a}>
                  {' '}
                  <span className="rp-attr">{a}</span>
                  <span className="rp-punct">=</span>
                  <span className="rp-str">&quot;{v}&quot;</span>
                </span>
              ))}
              <span className="rp-punct">&gt;</span>
            </span>
          ) : n.kind === 'doctype' ? (
            <span className="rp-meta">&lt;!DOCTYPE {n.name}&gt;</span>
          ) : (
            <span>
              <span className="rp-meta">{n.name}</span> <span className="rp-str">&quot;{n.text}&quot;</span>
            </span>
          )}
          {n.children.length > 0 && <DomTree nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}

function RenderTree({ node }: { node: RNode }) {
  const label =
    node.name === '#text' ? (
      <>
        <span className="rp-meta">#text</span> <span className="rp-str">&quot;{node.text}&quot;</span>
      </>
    ) : (
      <>
        <span className="rp-tag">{node.name}</span>
        {node.cls && <span className="rp-attr">.{node.cls}</span>}
      </>
    );
  const note = !node.inTree
    ? node.display === 'none'
      ? 'fehlt: display: none'
      : 'fehlt: Vorfahre hat display: none'
    : node.visibility === 'hidden'
      ? 'drin, aber visibility: hidden'
      : '';
  return (
    <li className={node.inTree ? undefined : 'rp-out'}>
      {label}
      {note && <span className="rp-note"> {note}</span>}
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <RenderTree key={c.key} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Wireframe({ m }: { m: Measured }) {
  const boxes = flatten(m.body).filter((n) => n.inTree && n.box && n.name !== '#text' && n.name !== 'body');
  const w = Math.max(1, m.width);
  const h = Math.max(1, m.height);
  return (
    <svg
      className="rp-wire"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label="Gemessene Layout-Boxen als Rahmen, ohne Farben und Text"
    >
      <rect x="0.5" y="0.5" width={w - 1} height={h - 1} className="rp-wire-page" />
      {boxes.map((n) => (
        <g key={n.key} className={n.visibility === 'hidden' ? 'rp-wire-box rp-wire-box--hidden' : 'rp-wire-box'}>
          <rect
            x={n.box!.x + 0.5}
            y={n.box!.y + 0.5}
            width={Math.max(0, n.box!.w - 1)}
            height={Math.max(0, n.box!.h - 1)}
          />
          <text x={n.box!.x + 4} y={n.box!.y + 13}>
            {n.name}
            {n.cls ? `.${n.cls}` : ''}
          </text>
        </g>
      ))}
    </svg>
  );
}

function SourceView({ src, range }: { src: string; range: [number, number] | null }) {
  const id = useId();
  const [a, b] = range ?? [0, 0];
  return (
    <div className="rp-source-wrap">
      <p id={id} className="rp-panel-title">
        index.html {range ? <span className="rp-legend">markiert: wird gerade verarbeitet</span> : null}
      </p>
      <pre className="rp-source" tabIndex={0} role="region" aria-labelledby={id}>
        <code>
          {range ? (
            <>
              <span className="rp-src-done">{src.slice(0, a)}</span>
              <mark className="rp-src-now">{src.slice(a, b)}</mark>
              <span className="rp-src-rest">{src.slice(b)}</span>
            </>
          ) : (
            src
          )}
        </code>
      </pre>
    </div>
  );
}

// ---------- Playground ----------

const START = { presetId: PRESETS[0].id, step: 0 };

export default function RenderPathPlayground() {
  const [s, setS] = useState(START);
  const [ready, setReady] = useState(false);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const listId = useId();

  useEffect(() => setReady(true), []);

  const preset = PRESETS.find((p) => p.id === s.presetId) ?? PRESETS[0];
  const step = preset.steps[Math.min(s.step, preset.steps.length - 1)];
  const total = preset.steps.length;
  const paintIndex = preset.steps.findIndex((x) => x.stage === 'paint');
  const painted = s.step >= paintIndex;

  const bytes = useMemo(
    () => (typeof TextEncoder === 'undefined' ? null : new TextEncoder().encode(preset.src)),
    [preset.src],
  );
  const fullDom = useMemo(() => (ready ? parseDoc(preset.src) : null), [ready, preset.src]);
  const previewHtml = useMemo(() => (fullDom ? fullDom.body.innerHTML.replace('tasse.svg', IMG_DATA) : ''), [fullDom]);
  const domInfo = useMemo(
    () => (ready && step.upTo !== undefined ? domAt(preset.src, step.upTo) : null),
    [ready, preset.src, step.upTo],
  );
  const toks = useMemo(
    () =>
      step.upTo !== undefined && step.tokFrom !== undefined
        ? tokenize(preset.src.slice(step.tokFrom, step.upTo))
        : null,
    [preset.src, step.tokFrom, step.upTo],
  );
  const rules = useMemo(() => (ready ? cssRules(preset.css) : null), [ready, preset.css]);

  // Die Vorschau meldet sich nur, wenn sich HTML oder CSS ändern. Presets mit gleicher Vorschau teilen sich die Messung.
  const measureKey = `${previewHtml}\n${preset.css}`;
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      if (!win) return;
      const next: Measured = {
        source: measureKey,
        headDisplay: win.getComputedStyle(doc.head).display,
        body: measureEl(doc.body, 'b', true, win),
        width: doc.documentElement.clientWidth,
        height: doc.documentElement.scrollHeight,
      };
      setMeasured((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    },
    [measureKey],
  );

  const m = measured && measured.source === measureKey ? measured : null;
  const rFlat = flatten(m?.body ?? null);
  const inTreeEls = rFlat.filter((n) => n.inTree && n.name !== '#text');
  const outEls = rFlat.filter((n) => !n.inTree && n.name !== '#text');
  const hiddenEls = inTreeEls.filter((n) => n.visibility === 'hidden');

  const go = (i: number) => setS((p) => ({ ...p, step: Math.max(0, Math.min(total - 1, i)) }));

  const ueIndex = preset.src.indexOf('ü');

  const views: Record<View, ReactNode> = {
    bytes: bytes && (
      <Panel title="Die ersten 48 Bytes (UTF-8, hex)" kind="measured">
        <p className="rp-hex">
          {Array.from(bytes.slice(0, 48))
            .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
            .join(' ')}{' '}
          …
        </p>
        <p className="rp-small">
          <code>3C</code> ist <code>&lt;</code>, <code>21</code> ist <code>!</code>. Insgesamt {bytes.length} Bytes.
        </p>
      </Panel>
    ),
    chars: bytes && (
      <Panel title="Bytes und Zeichen" kind="measured">
        <dl className="rp-facts">
          <div>
            <dt>Bytes (TextEncoder)</dt>
            <dd>{bytes.length}</dd>
          </div>
          <div>
            <dt>Zeichen</dt>
            <dd>{Array.from(preset.src).length}</dd>
          </div>
          {ueIndex >= 0 && (
            <div>
              <dt>„ü“ in UTF-8</dt>
              <dd>
                {Array.from(new TextEncoder().encode('ü'))
                  .map((b) => b.toString(16).toUpperCase())
                  .join(' ')}
              </dd>
            </div>
          )}
        </dl>
      </Panel>
    ),
    tokens: toks && (
      <Panel title="Tokens in diesem Abschnitt" kind="model">
        <ol className="rp-toks">
          {toks.toks.map((t, i) => (
            <li
              key={i}
              className={`rp-tok rp-tok--${t.kind === 'Start-Tag' ? 'start' : t.kind === 'End-Tag' ? 'end' : t.kind === 'Zeichen' ? 'text' : 'meta'}`}
            >
              <span className="rp-tok-kind">{t.kind}</span> {t.name && <b>{t.name}</b>}{' '}
              {t.detail && <span className="rp-tok-detail">{t.detail}</span>}
            </li>
          ))}
        </ol>
        <p className="rp-small">
          Vereinfachter Nachbau: Der Browser zeigt seine Tokens nicht. Ein echter Tokenizer erzeugt ein Token pro
          Zeichen. Hier sind Textläufe zusammengefasst, {toks.ws} reine Leerraum-Läufe sind ausgeblendet.
        </p>
      </Panel>
    ),
    dom: domInfo && (
      <Panel title={step.upTo === preset.src.length ? 'DOM: fertig' : 'DOM: so weit ist der Parser'} kind="measured">
        <div className="rp-tree" tabIndex={0} role="region" aria-label="DOM-Baum">
          <DomTree nodes={domInfo.tree} />
        </div>
        <p className="rp-small">
          {domInfo.elements} Elemente. Dein Browser hat den Quelltext bis zur markierten Stelle mit{' '}
          <code>DOMParser</code> geparst. {domInfo.ws} Textknoten aus reinem Leerraum sind ausgeblendet.
        </p>
      </Panel>
    ),
    cssom: (
      <Panel title={`CSSOM: Regeln aus ${preset.cssFrom}`} kind="measured">
        {rules ? (
          <ul className="rp-rules">
            {rules.map((r, i) => (
              <li key={i}>
                <span className="rp-tag">{r.selector}</span>
                <ul>
                  {r.decls.map(([p, v]) => (
                    <li key={p}>
                      <span className="rp-attr">{p}</span>: <span className="rp-str">{v}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rp-small">
            Dein Browser unterstützt keine konstruierbaren Stylesheets. Hier stünden die geparsten Regeln.
          </p>
        )}
        <p className="rp-small">
          Geparst mit <code>CSSStyleSheet.replaceSync()</code>. Zum CSSOM gehört außerdem das User-Agent-Stylesheet des
          Browsers. Das lässt sich nicht auslesen.
        </p>
      </Panel>
    ),
    script: preset.script && (
      <Panel title={`${preset.script} läuft`} kind="measured">
        <pre className="rp-file">
          <code>{preset.files.find((f) => f.name === preset.script)?.code}</code>
        </pre>
        {ready && step.upTo !== undefined && (
          <dl className="rp-facts">
            {(step.scriptAt === 'prefix' || step.scriptAt === 'both') && (
              <div>
                <dt>
                  {step.scriptAt === 'both'
                    ? 'Fall 1: Skript vor dem body fertig'
                    : "querySelector('h1') am DOM bis hier"}
                </dt>
                <dd>{queryH1(preset.src, step.upTo)}</dd>
              </div>
            )}
            {(step.scriptAt === 'full' || step.scriptAt === 'both') && (
              <div>
                <dt>
                  {step.scriptAt === 'both'
                    ? 'Fall 2: Skript nach dem Parsen fertig'
                    : "querySelector('h1') am fertigen DOM"}
                </dt>
                <dd>{queryH1(preset.src, preset.src.length)}</dd>
              </div>
            )}
          </dl>
        )}
        <p className="rp-small">
          Das Skript wird nicht ausgeführt. Wir rufen <code>querySelector(&apos;h1&apos;)</code> selbst auf einem DOM
          auf, den <code>DOMParser</code> aus dem Quelltext bis zu diesem Zeitpunkt gebaut hat.
        </p>
      </Panel>
    ),
    render: (
      <Panel title="Render Tree" kind="measured">
        {m?.body ? (
          <div className="rp-tree" tabIndex={0} role="region" aria-label="Render Tree">
            <ul>
              <li>
                <span className="rp-tag">html</span>
                <ul>
                  <li className="rp-out">
                    <span className="rp-tag">head</span>
                    <span className="rp-note"> fehlt: display: {m.headDisplay}</span>
                  </li>
                  <RenderTree node={m.body} />
                </ul>
              </li>
            </ul>
          </div>
        ) : (
          <p className="rp-small">Wird gemessen, sobald die Vorschau geladen ist.</p>
        )}
        <p className="rp-small">
          <code>display</code> und <code>visibility</code> per <code>getComputedStyle</code> in der Vorschau gemessen.
          Durchgestrichen: im DOM, aber nicht im Render Tree.
        </p>
      </Panel>
    ),
    layout: (
      <Panel title="Layout-Boxen" kind="measured">
        {m ? (
          <>
            <Wireframe m={m} />
            <div className="rp-table-wrap" tabIndex={0} role="region" aria-label="Gemessene Boxen">
              <table className="rp-table">
                <thead>
                  <tr>
                    <th scope="col">Element</th>
                    <th scope="col">x</th>
                    <th scope="col">y</th>
                    <th scope="col">Breite</th>
                    <th scope="col">Höhe</th>
                  </tr>
                </thead>
                <tbody>
                  {inTreeEls.map((n) => (
                    <tr key={n.key}>
                      <th scope="row">
                        {n.name}
                        {n.cls ? `.${n.cls}` : ''}
                      </th>
                      <td>{n.box?.x}</td>
                      <td>{n.box?.y}</td>
                      <td>{n.box?.w}</td>
                      <td>{n.box?.h}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="rp-small">Wird gemessen, sobald die Vorschau geladen ist.</p>
        )}
        <p className="rp-small">
          In CSS-Pixeln, gerundet, relativ zur Vorschau.
          {outEls.length === 1 && ' Ein Element ist nicht im Render Tree und hat keine Box.'}
          {outEls.length > 1 && ` ${outEls.length} Elemente sind nicht im Render Tree und haben keine Box.`}
        </p>
      </Panel>
    ),
    paint: (
      <Panel title="Was gemalt wird" kind="measured">
        <ul className="rp-list">
          {inTreeEls
            .filter((n) => n.name !== 'body')
            .map((n) => (
              <li key={n.key} className={n.visibility === 'hidden' ? 'rp-out' : undefined}>
                <span className="rp-tag">{n.name}</span>
                {n.cls && <span className="rp-attr">.{n.cls}</span>}
                {n.visibility === 'hidden' && <span className="rp-note"> Box ja, Pixel nein (visibility: hidden)</span>}
              </li>
            ))}
        </ul>
        <p className="rp-small">
          {hiddenEls.length > 0 ? 'visibility per getComputedStyle gemessen. ' : ''}Das Ergebnis siehst du jetzt unten
          im Bildschirm.
        </p>
      </Panel>
    ),
    composite: (
      <Panel title="Compositing" kind="model">
        <p className="rp-small">
          Ebenen und ihre Reihenfolge verwaltet der Browser intern. Eine Seite kann sie nicht auslesen, deshalb zeigen
          wir hier keine Werte.
        </p>
      </Panel>
    ),
  };

  const computed: ComputedValue[] = [
    {
      label: 'Bytes / Zeichen',
      value: bytes ? `${bytes.length} / ${Array.from(preset.src).length}` : '…',
      hint: 'TextEncoder',
    },
    {
      label: 'Elemente im DOM',
      value: fullDom ? String(fullDom.getElementsByTagName('*').length) : '…',
      hint: 'DOMParser, fertiges Dokument',
    },
    { label: 'display von head', value: m ? m.headDisplay : '…', hint: 'getComputedStyle in der Vorschau' },
    {
      label: 'Elemente im Render Tree',
      value: m ? String(inTreeEls.length + 1) : '…',
      hint:
        m && outEls.length > 0
          ? `inkl. html, ohne head; ${outEls.length} mit display: none fehlen`
          : 'inkl. html, ohne head',
    },
  ];

  return (
    <div className="rp">
      <Playground
        title="Vom Byte zum Bild"
        previewLabel="Simulation: Schritt für Schritt"
        task={
          <p>
            Wähle ein Dokument und geh die Schritte durch. Beobachte: Wann hält der Parser an? Wann darf der Browser
            malen? Was steht im DOM, aber nicht im Render Tree?
          </p>
        }
        onReset={() => setS(START)}
        controls={
          <>
            <Select
              label="Dokument"
              value={preset.id}
              options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
              onChange={(id) => setS({ presetId: id, step: 0 })}
            />
            <nav className="pg-field" aria-labelledby={listId}>
              <span id={listId} className="pg-field-head">
                Schritte
              </span>
              <ol className="rp-steps">
                {preset.steps.map((x, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      className={`rp-step rp-stage--${x.stage}`}
                      aria-current={i === s.step ? 'step' : undefined}
                      onClick={() => go(i)}
                    >
                      <span className="rp-step-no">{i + 1}</span>
                      <span className="rp-step-label">
                        <span className="rp-step-stage">{STAGE_LABEL[x.stage]}</span>
                        <span>{x.title}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </>
        }
        preview={
          <div className="rp-stage-wrap">
            <div className="rp-head">
              <p className="rp-count" aria-live="polite">
                <span className={`rp-chip rp-stage--${step.stage}`}>{STAGE_LABEL[step.stage]}</span> Schritt{' '}
                {s.step + 1} von {total}: <strong>{step.title}</strong>
              </p>
              <div className="rp-nav">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => go(s.step - 1)}
                  aria-disabled={s.step === 0}
                >
                  Zurück
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => go(s.step + 1)}
                  aria-disabled={s.step === total - 1}
                >
                  Weiter
                </button>
              </div>
            </div>

            <div className="rp-status">
              <dl className="rp-status-dl" aria-label="Zustand in diesem Schritt (Modell)">
                <div>
                  <dt>Parser</dt>
                  <dd>{step.parser}</dd>
                </div>
                <div>
                  <dt>Rendern</dt>
                  <dd>{step.render}</dd>
                </div>
                {step.net && (
                  <div>
                    <dt>Netz</dt>
                    <dd>{step.net}</dd>
                  </div>
                )}
              </dl>
              {/* Außerhalb der <dl>: dort sind nur dt/dd (bzw. div mit dt/dd) erlaubt */}
              <div className="rp-status-badge">
                <Badge kind="model" />
              </div>
            </div>

            <SourceView src={preset.src} range={step.range} />

            {preset.files.length > 0 && step.stage !== 'script' && (
              <details className="rp-files">
                <summary>Weitere Datei: {preset.files.map((f) => f.name).join(', ')}</summary>
                {preset.files.map((f) => (
                  <pre key={f.name} className="rp-file">
                    <code>{f.code}</code>
                  </pre>
                ))}
              </details>
            )}

            {step.views.map((v) => (
              <div key={v}>{views[v]}</div>
            ))}
          </div>
        }
        aside={
          <div className="rp-screen">
            <p className="pg-sub">Bildschirm</p>
            <div className={painted ? 'rp-frame' : 'rp-frame rp-frame--veiled'}>
              {ready && (
                <LivePreview
                  title="Vorschau: gerenderte Seite für die Messungen"
                  html={previewHtml}
                  css={preset.css}
                  minHeight={120}
                  onRender={onRender}
                />
              )}
              {!painted && (
                <div className="rp-veil">
                  <p>
                    <strong>Noch nichts gemalt.</strong> Der Bildschirm bleibt in diesem Schritt leer (Modell). Darunter
                    liegt schon die fertige Seite, an der wir messen.
                  </p>
                </div>
              )}
            </div>
          </div>
        }
        computed={computed}
        result={step.text}
        note={
          <>
            <strong>Was ist echt?</strong> Gemessen in deinem Browser: Bytes (<code>TextEncoder</code>), DOM (
            <code>DOMParser</code>, führt keine Skripte aus), CSS-Regeln (<code>CSSStyleSheet</code>),{' '}
            <code>display</code>/<code>visibility</code> und Boxen in der Vorschau. Modell: die Reihenfolge der
            Schritte, Parser- und Render-Zustand und das Netz. Echte Browser verzahnen die Schritte stärker und rendern
            oft schon Teile, bevor alles geladen ist. Zeiten zeigen wir bewusst nicht. Die Dateien <code>shop.css</code>
            , <code>app.js</code> und <code>stats.js</code> werden nicht geladen, das Bild ist in der Vorschau eine
            eingebettete Grafik.
          </>
        }
      />
    </div>
  );
}
