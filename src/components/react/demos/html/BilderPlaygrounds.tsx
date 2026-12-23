'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-bilder.css';

/*
 * Zwei kleine Playgrounds für html/bilder.
 * 1. Kaputtes Bild: echtes <img> mit unlesbaren Daten, die Höhe misst der Browser.
 * 2. Lazy Loading: zwei echte Bilder in einer Scrollbox, gemessen beim load-Event.
 *    Bewusst nicht in LivePreview: Dort ist JavaScript gesperrt, und dann lädt lazy sofort.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="bldr-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Was bleibt, wenn die Datei fehlt?                                                       */
/* ------------------------------------------------------------------------------------------ */

type Alt = 'text' | 'empty' | 'none';

const ALT_OPTIONS = [
  { value: 'text', label: 'Text' },
  { value: 'empty', label: 'leer' },
  { value: 'none', label: 'fehlt' },
] as const;

const ALT_ATTR: Record<Alt, string> = {
  text: ' alt="Rotes Fahrrad"',
  empty: ' alt=""',
  none: '',
};

/** Keine gültige PNG-Datei: Der Browser meldet error, ganz ohne Netzwerk */
const BROKEN = 'data:image/png;base64,kaputt';

const CARD_CSS = `img { display: block; max-width: 100%; height: auto; }
p { margin: 8px 0 0; font-weight: 700; }`;

const ALT_TEXT: Record<Alt, string> = {
  text: 'Der Alternativtext ersetzt das Bild.',
  empty: 'Das Bild gilt als Deko, es gibt keinen Ersatztext.',
  none: 'Niemand erfährt, was hier fehlt.',
};

export function BrokenImagePlayground() {
  const [alt, setAlt] = useState<Alt>('text');
  const [dims, setDims] = useState(true);
  const [height, setHeight] = useState<number | null>(null);

  const attrs = `${ALT_ATTR[alt]}${dims ? ' width="96" height="64"' : ''}`;
  const html = `<img src="${BROKEN}"${attrs}><p>Stadtrad, 499 €</p>`;

  const measure = useCallback((doc: Document) => {
    const img = doc.querySelector('img');
    if (img) setHeight(Math.round(img.getBoundingClientRect().height));
  }, []);

  return (
    <Mini>
      <Playground
        title="Die Datei fehlt"
        task={<p>Das Bild ist kaputt. Was bleibt übrig?</p>}
        onReset={() => {
          setAlt('text');
          setDims(true);
        }}
        controls={
          <>
            <Segmented label="alt-Attribut" value={alt} options={ALT_OPTIONS} onChange={setAlt} />
            <Toggle label="width und height" checked={dims} onChange={setDims} />
          </>
        }
        preview={
          <div data-a11y-demo="bad">
            <LivePreview title="Vorschau: Karte mit kaputtem Bild" html={html} css={CARD_CSS} minHeight={60} onRender={measure} />
          </div>
        }
        result={
          <p aria-live="polite">
            {ALT_TEXT[alt]} Höhe des Bildes: {height ?? '…'} px.
          </p>
        }
        code={[
          {
            lang: 'html',
            code: `<img src="rad.jpg"${alt === 'none' ? '' : `\n    ${ALT_ATTR[alt]}`}${dims ? '\n     width="96" height="64"' : ''}>`,
          },
        ]}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wann lädt ein lazy Bild?                                                                */
/* ------------------------------------------------------------------------------------------ */

const DISTANCE = 4000;
const PAIR = 120;
/** Alle 100 px eine Zeile, damit die Box beim Scrollen nie leer aussieht */
const MARKS = Array.from({ length: 40 }, (_, i) => DISTANCE - i * 100);
const FILE = () => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/lcp-bild-layout-shifts/foto.svg`;

type Kind = 'eager' | 'lazy';
type Loaded = Record<Kind, number | null>;

const NOTHING: Loaded = { eager: null, lazy: null };

export function LazyDistancePlayground() {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(0);
  const [loaded, setLoaded] = useState<Loaded>(NOTHING);
  /** Neue Nummer = neue URLs. Sonst kämen die Bilder nach „Zurücksetzen“ aus dem Speicher. */
  const [run, setRun] = useState<number | null>(null);

  useEffect(() => setRun(Date.now()), []);

  const done = (kind: Kind) => {
    const left = Math.max(0, DISTANCE - Math.round(box.current?.scrollTop ?? 0));
    setLoaded((l) => (l[kind] === null ? { ...l, [kind]: left } : l));
  };

  const status = (kind: Kind) => {
    const at = loaded[kind];
    if (at === null) return 'noch nicht geladen';
    return at === 0 ? 'erst sichtbar geladen' : `geladen, ${at} px vorher`;
  };

  return (
    <Mini>
      <Playground
        title="Wann lädt lazy?"
        task={<p>Zieh langsam nach rechts, bis das lazy Bild lädt.</p>}
        onReset={() => {
          if (box.current) box.current.scrollTop = 0;
          setPos(0);
          setLoaded(NOTHING);
          setRun(Date.now());
        }}
        controls={
          <Slider
            label="Gescrollt"
            value={pos}
            min={0}
            max={DISTANCE + PAIR}
            step={20}
            unit=" px"
            onChange={(v) => {
              setPos(v);
              if (box.current) box.current.scrollTop = v;
            }}
          />
        }
        preview={
          <div
            ref={box}
            className="bldr-box"
            tabIndex={0}
            role="region"
            aria-label="Scrollbox mit zwei Bildern am Ende"
            onScroll={(e) => setPos(Math.round(e.currentTarget.scrollTop))}
          >
            <div className="bldr-way" aria-hidden="true">
              {MARKS.map((m) => (
                <p key={m} className="bldr-mark" style={{ top: DISTANCE - m + 20 }}>
                  noch {m} px bis zu den Bildern
                </p>
              ))}
            </div>
            <div className="bldr-pair">
              {run !== null &&
                (['eager', 'lazy'] as const).map((kind) => (
                  <img
                    key={`${kind}-${run}`}
                    loading={kind}
                    src={`${FILE()}?${kind}=${run}`}
                    width={480}
                    height={270}
                    alt={`Landschaft, geladen mit loading="${kind}"`}
                    onLoad={() => done(kind)}
                  />
                ))}
            </div>
          </div>
        }
        computed={[
          { label: 'eager (links)', value: status('eager') },
          { label: 'lazy (rechts)', value: status('lazy') },
        ]}
        note="Gemessen beim load-Event in deinem Browser. Wer schnell zieht, misst ungenauer."
      />
    </Mini>
  );
}
