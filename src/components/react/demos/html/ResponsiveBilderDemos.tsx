'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/responsive-bilder.css';

// Drei kleine Demos zu html/responsive-bilder. Jede zeigt ein echtes <img srcset sizes> in einem iframe.
// Gemessen: geladene Datei (currentSrc), devicePixelRatio, Bildbreite, naturalWidth.
// Gerechnet: Slot aus sizes und „diese Datei reicht“ (vereinfachtes Modell: kleinste Datei ≥ Slot × devicePixelRatio).

// Selbst gezeichnete SVG-Testbilder unter public/demos/responsive-bilder/. Jede Datei zeigt ihre Breite als Text.
// Echte Dateien statt data:-URLs: Eine data:-URL behandelt Chromium wie schon geladen.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const DIR = `${BASE}/demos/responsive-bilder/`;
const FILES = [400, 800, 1200, 1600] as const;
const PASSEND = '(min-width: 700px) 50vw, 100vw';

const fmt = (n: number, digits = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: digits, useGrouping: false });

/** Modell: die kleinste Datei, die reicht, sonst die größte */
const pick = (needed: number): number => FILES.find((w) => w >= needed - 0.01) ?? 1600;

/** Slot so auswerten, wie sizes es sagt. vw und die Media Condition beziehen sich auf das iframe. */
const slotPassend = (win: Window) => (win.matchMedia('(min-width: 700px)').matches ? win.innerWidth / 2 : win.innerWidth);
const slotVoll = (win: Window) => win.innerWidth;

/** version sorgt für frische URLs, damit eine schon geladene größere Datei die Messung nicht stört */
function imgHtml(sizes: string | null, version?: string) {
  const u = (w: number) => (version ? `${DIR}bild-${w}.svg?v=${version}` : `bild-${w}.svg`);
  return `<img src="${u(400)}"
  srcset="${FILES.map((w) => `${u(w)} ${w}w`).join(',\n    ')}"${sizes === null ? '' : `\n  sizes="${sizes}"`}
  width="1600" height="1000"
  alt="Testbild, beschriftet mit der Breite der Datei">`;
}

const CARD_CSS = `.card {
  display: grid;
}

@media (min-width: 700px) {
  .card {
    grid-template-columns: 1fr 1fr;
  }
}

img {
  width: 100%;
  height: auto;
}`;

const FULL_CSS = `img {
  width: 100%;
  height: auto;
}`;

// Nur zur Darstellung. overflow: hidden verhindert eine Scrollbar im iframe, die vw verfälschen würde.
const VISUAL_CSS = `html{overflow:hidden}
body{padding:0;background:#f3eef6}
img{display:block}
.text{display:grid;gap:14px;align-content:start;padding:20px}
.text i{height:14px;border-radius:7px;background:#cbbfd3}
.text i:last-child{width:60%}
`;
const TEXT = '<div class="text"><i></i><i></i><i></i></div>';

interface Measured {
  /** Zu welchem Aufbau die Messung gehört */
  key: string;
  dpr: number;
  pageW: number;
  file: number;
  naturalW: number;
  imgW: number;
  slot: number;
}

function useMeasured() {
  const [m, setM] = useState<Measured | null>(null);
  const onMeasure = useCallback((next: Measured) => {
    setM((cur) => (cur && JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
  }, []);
  return [m, onMeasure] as const;
}

/**
 * Das iframe ist wirklich so breit wie angegeben und wird nur optisch verkleinert.
 * transform ändert weder den Viewport im iframe noch devicePixelRatio.
 * Ein neuer frameKey baut das iframe neu auf. So steht die Breite fest, bevor der Browser wählt.
 */
function Stage({
  title,
  width,
  html,
  css,
  frameKey,
  slotOf,
  onMeasure,
}: {
  title: string;
  width: number;
  html: string;
  css: string;
  frameKey: string;
  slotOf: (win: Window) => number;
  onMeasure: (m: Measured) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [contentH, setContentH] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const img = doc.querySelector('img');
      if (!win || !img) return;
      const read = () => {
        if (!img.isConnected || !img.complete || img.naturalWidth === 0) return;
        const match = /bild-(\d+)\.svg/.exec(img.currentSrc);
        if (!match) return;
        onMeasure({
          key: frameKey,
          dpr: win.devicePixelRatio,
          pageW: win.innerWidth,
          file: Number(match[1]),
          naturalW: img.naturalWidth,
          imgW: img.getBoundingClientRect().width,
          slot: slotOf(win),
        });
      };
      setContentH(doc.documentElement.offsetHeight);
      // on… statt addEventListener: onRender läuft mehrmals für dasselbe Bild
      img.onload = read;
      read();
    },
    [frameKey, onMeasure, slotOf],
  );

  const scale = box.w && contentH ? Math.min(1, box.w / width, box.h / contentH) : 0.2;
  return (
    <div>
      <div ref={ref} className="rb-stage">
        <div className="rb-inner" style={{ width, transform: `translate(${Math.max(0, (box.w - width * scale) / 2)}px, ${Math.max(0, (box.h - contentH * scale) / 2)}px) scale(${scale})` }}>
          <LivePreview key={frameKey} title={title} html={html} css={`${VISUAL_CSS}${css}`} minHeight={10} onRender={onRender} />
        </div>
      </div>
      <p className="rb-scale-note">Seite {width}px breit, verkleinert gezeigt</p>
    </div>
  );
}

const Wait = () => <>Der Browser lädt …</>;
const Result = ({ children }: { children: ReactNode }) => <div className="rb-result">{children}</div>;

/* ---------- 1. Slot × devicePixelRatio ---------- */

type PageW = '360' | '700' | '1000' | '1400';
const PAGE_OPTIONS = (['360', '700', '1000', '1400'] as const).map((value) => ({ value, label: value }));

export function RbDateiDemo() {
  const [page, setPage] = useState<PageW>('360');
  const [run, setRun] = useState(0);
  const [measured, onMeasure] = useMeasured();
  const width = Number(page);
  const key = `a${run}`;
  const m = measured?.key === key ? measured : null;
  const needed = m ? m.slot * m.dpr : 0;
  const max = Math.max(1600, needed);
  const change = (v: PageW) => {
    setPage(v);
    setRun((r) => r + 1);
  };

  return (
    <MiniPlayground
      title="Welche Datei lädt der Browser?"
      task="Ändere die Breite der Seite. Die Linie zeigt, wie viele Bildpunkte gebraucht werden."
      onReset={() => change('360')}
      controls={<Segmented label="Breite der Seite in px" value={page} options={PAGE_OPTIONS} onChange={change} />}
      result={
        <Result>
          {m ? (
            <>
              Slot {fmt(m.slot)}px × {fmt(m.dpr, 2)} = {fmt(needed)} Bildpunkte.{' '}
              {m.file !== pick(needed) ? (
                <>Nach der Rechnung käme die {pick(needed)}er Datei. Dein Browser hat anders gewählt, das darf er.</>
              ) : needed > 1600 ? (
                'Keine Datei reicht ganz. Der Browser nimmt die größte.'
              ) : (
                <>Die {m.file}er Datei ist die kleinste, die reicht.</>
              )}
            </>
          ) : (
            <Wait />
          )}
        </Result>
      }
      details={[
        {
          label: 'Displays',
          content: m ? (
            <>
              <Facts
                items={[1, 2, 3].map((d) => ({
                  label: `devicePixelRatio ${d}: ${fmt(m.slot * d)} Bildpunkte`,
                  value: `bild-${pick(m.slot * d)}.svg`,
                }))}
              />
              <p>Berechnet, nicht gemessen. Dein Display hat {fmt(m.dpr, 2)}.</p>
            </>
          ) : null,
        },
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'img.currentSrc', value: `bild-${m.file}.svg` },
                { label: 'img.src', value: 'bild-400.svg' },
                { label: 'img.naturalWidth', value: `${m.naturalW}px` },
                { label: 'Breite des Bildes', value: `${fmt(m.imgW, 1)}px` },
              ]}
            />
          ) : null,
        },
        {
          label: 'Code',
          content: <MiniCode lang="html" code={imgHtml(PASSEND)} />,
        },
      ]}
    >
      <Stage
        title="Vorschau: Seite mit einem responsiven Bild"
        width={width}
        html={`<article class="card">${imgHtml(PASSEND, key)}${TEXT}</article>`}
        css={CARD_CSS}
        frameKey={key}
        slotOf={slotPassend}
        onMeasure={onMeasure}
      />
      <ul className="rb-bars" aria-label="Dateien im srcset" style={{ '--rb-need': `${(needed / max) * 100}%` } as CSSProperties}>
        {FILES.map((w) => {
          const loaded = m?.file === w;
          return (
            <li key={w} data-loaded={loaded}>
              <span className="rb-bar-name">{w}w</span>
              <span className="rb-track">
                <span className="rb-bar" style={{ width: `${(w / max) * 100}%` }} />
              </span>
              <span className="rb-bar-state">{!m ? '' : loaded ? 'geladen' : w < needed ? 'zu klein' : ''}</span>
            </li>
          );
        })}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Falsches sizes ---------- */

type SizesKey = 'passend' | 'order' | 'px' | 'none';
const SIZES: Record<SizesKey, { label: string; attr: string | null; slotOf: (win: Window) => number }> = {
  passend: { label: 'passend: 50vw ab 700px', attr: PASSEND, slotOf: slotPassend },
  order: { label: 'verdreht: 100vw steht zuerst', attr: '100vw, (min-width: 700px) 50vw', slotOf: slotVoll },
  px: { label: 'geraten: fest 200px', attr: '200px', slotOf: () => 200 },
  none: { label: 'sizes fehlt', attr: null, slotOf: slotVoll },
};
const SIZES_OPTIONS = (Object.keys(SIZES) as SizesKey[]).map((value) => ({ value, label: SIZES[value].label }));

const SIZES_WHY: Record<SizesKey, string> = {
  passend: 'Der Slot stimmt mit der Breite des Bildes überein.',
  order: '100vw hat keine Bedingung und gewinnt sofort.',
  px: 'Der Browser glaubt dir die 200px.',
  none: 'Ohne sizes rechnet der Browser mit 100vw.',
};

export function RbSizesDemo() {
  const [sizes, setSizes] = useState<SizesKey>('passend');
  const [run, setRun] = useState(0);
  // Ein Display mit devicePixelRatio 1 braucht eine breitere Seite, damit falsche Werte eine andere Datei ergeben
  const [width, setWidth] = useState(700);
  const [measured, onMeasure] = useMeasured();
  useEffect(() => {
    if (window.devicePixelRatio < 1.5) setWidth(1000);
  }, []);

  const s = SIZES[sizes];
  const key = `b${run}-${width}`;
  const m = measured?.key === key ? measured : null;
  const needed = m ? m.imgW * m.dpr : 0;
  const right = pick(needed);
  const change = (v: SizesKey) => {
    setSizes(v);
    setRun((r) => r + 1);
  };

  return (
    <MiniPlayground
      title="Was passiert, wenn sizes nicht stimmt?"
      task="Das Bild ist immer halb so breit wie die Seite. Ändere nur sizes."
      onReset={() => change('passend')}
      controls={<Select label="sizes" value={sizes} options={SIZES_OPTIONS} onChange={change} />}
      result={
        <Result>
          {m ? (
            <>
              {SIZES_WHY[sizes]}{' '}
              {m.file > right
                ? `Er lädt zu viel: Die ${right}er Datei hätte gereicht.`
                : m.file < right
                  ? `Die ${m.file}er Datei hat zu wenige Bildpunkte. Ein Foto wäre unscharf.`
                  : sizes === 'passend'
                    ? 'Es kommt die passende Datei.'
                    : 'Auf deinem Display kommt zufällig trotzdem die passende Datei.'}
            </>
          ) : (
            <Wait />
          )}
        </Result>
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'devicePixelRatio', value: fmt(m.dpr, 2) },
                  { label: 'Gebraucht', value: `${fmt(needed)} Bildpunkte` },
                  { label: 'img.naturalWidth', value: `${m.naturalW}px` },
                ]}
              />
              <p>
                <code>naturalWidth</code> verrät den Slot, mit dem der Browser gerechnet hat.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="html" code={imgHtml(s.attr)} /> },
      ]}
    >
      <Stage
        title="Vorschau: Seite mit einem halb so breiten Bild"
        width={width}
        html={`<article class="card">${imgHtml(s.attr, key)}${TEXT}</article>`}
        css={CARD_CSS}
        frameKey={key}
        slotOf={s.slotOf}
        onMeasure={onMeasure}
      />
      <Facts
        items={[
          { label: 'Slot laut sizes', value: m ? `${fmt(m.slot)}px` : '…' },
          { label: 'Breite des Bildes (gemessen)', value: m ? `${fmt(m.imgW)}px` : '…' },
          { label: 'Geladen (gemessen)', value: m ? `bild-${m.file}.svg` : '…', tone: m ? (m.file === right ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Erst breit, dann schmal ---------- */

type CacheW = '320' | '1400';
const CACHE_OPTIONS = [
  { value: '320' as const, label: '320px' },
  { value: '1400' as const, label: '1400px' },
];

export function RbCacheDemo() {
  const [page, setPage] = useState<CacheW>('320');
  const [run, setRun] = useState(0);
  const [measured, onMeasure] = useMeasured();
  const key = `c${run}`;
  const m = measured?.key === key ? measured : null;
  const right = m ? pick(m.slot * m.dpr) : null;

  return (
    <MiniPlayground
      title="Erst breit, dann schmal"
      task="Stell 1400px ein und dann wieder 320px. Welche Datei zeigt der Browser?"
      onReset={() => {
        setPage('320');
        setRun((r) => r + 1);
      }}
      controls={<Segmented label="Breite der Seite" value={page} options={CACHE_OPTIONS} onChange={setPage} />}
      result={
        <Result>
          {!m || !right ? (
            <Wait />
          ) : m.file > right ? (
            'Der Browser behält die große Datei. Sie ist schon da, eine kleinere zu laden würde nur Daten kosten.'
          ) : m.file < right ? (
            'Die Datei ist für diese Breite zu klein. Der Browser darf jetzt eine größere nachladen.'
          ) : (
            <>Es kam die Datei, die zur Breite passt. {m.pageW < 700 ? 'Mach die Seite jetzt breit.' : 'Mach die Seite jetzt schmal.'}</>
          )}
        </Result>
      }
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={imgHtml('100vw')} /> },
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'devicePixelRatio', value: fmt(m.dpr, 2) },
                  { label: 'img.naturalWidth', value: `${m.naturalW}px` },
                ]}
              />
              <p>„Reicht für diese Breite“ ist berechnet: Breite der Seite mal devicePixelRatio.</p>
            </>
          ) : null,
        },
      ]}
    >
      <Stage
        title="Vorschau: Bild über die ganze Breite"
        width={Number(page)}
        html={imgHtml('100vw', key)}
        css={FULL_CSS}
        frameKey={key}
        slotOf={slotVoll}
        onMeasure={onMeasure}
      />
      <Facts
        items={[
          { label: 'Reicht für diese Breite', value: right ? `bild-${right}.svg` : '…' },
          { label: 'Geladen (gemessen)', value: m ? `bild-${m.file}.svg` : '…' },
        ]}
      />
      <button type="button" className="btn btn-ghost rb-reload" onClick={() => setRun((r) => r + 1)}>
        Seite frisch laden
      </button>
    </MiniPlayground>
  );
}
