'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/zoom-reflow.css';

// Zwei kleine Playgrounds für accessibility/zoom-reflow.
// 1. TextSpacingLab: Erfolgskriterium 1.4.12. Eine Karte mit fester oder flexibler Höhe,
//    ein Schalter setzt die vier Abstände. Gemessen werden clientHeight und scrollHeight.
// 2. ReflowLab: Erfolgskriterium 1.4.10. Eine Mini-Seite in einem echten iframe (eigener Viewport),
//    Breite 320 bis 1280 CSS-Pixel. Gemessen werden scrollWidth und clientWidth im iframe.

/* ------------------------------------------------------------------------------------------ */
/* 1. Textabstände anwenden                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Box = 'clip' | 'visible' | 'min';

const BOXES = [
  { value: 'clip', label: 'height: 128px; overflow: hidden' },
  { value: 'visible', label: 'height: 128px (overflow sichtbar)' },
  { value: 'min', label: 'min-height: 128px' },
] as const satisfies readonly { value: Box; label: string }[];

interface SpacingMeasure {
  client: number;
  scroll: number;
  linkHidden: boolean;
}

export function TextSpacingLab() {
  const [box, setBox] = useState<Box>('clip');
  const [spacing, setSpacing] = useState(false);
  const [m, setM] = useState<SpacingMeasure | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);

  const measure = useCallback(() => {
    const card = cardRef.current;
    const link = linkRef.current;
    if (!card || !link) return;
    const c = card.getBoundingClientRect();
    const l = link.getBoundingClientRect();
    setM({
      client: card.clientHeight,
      scroll: card.scrollHeight,
      linkHidden: box === 'clip' && l.bottom > c.bottom + 0.5,
    });
  }, [box]);

  useLayoutEffect(() => {
    measure();
  }, [measure, spacing]);

  // Breite ändert sich (Drehen, Fenster) oder die Webfont lädt nach: neu messen
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(card);
    if (card.firstElementChild) ro.observe(card.firstElementChild);
    return () => ro.disconnect();
  }, [measure]);

  const over = m ? Math.max(0, m.scroll - m.client) : 0;
  const bad = box !== 'min';

  let verdict: string;
  if (box === 'min') verdict = spacing ? 'wächst mit' : 'passt';
  else if (over === 0) verdict = 'passt (noch)';
  else if (box === 'clip') verdict = `${over} px weg`;
  else verdict = `${over} px raus`;

  return (
    <div className="zr-mini">
      <Playground
        title="Textabstände anwenden"
        task={<p>Abstände an, dann die Höhe wechseln.</p>}
        onReset={() => {
          setBox('clip');
          setSpacing(false);
        }}
        controls={
          <>
            <Select label="Höhe der Karte" value={box} options={BOXES} onChange={setBox} />
            <Toggle label="Abstände nach 1.4.12" checked={spacing} onChange={setSpacing} />
          </>
        }
        preview={
          <div className="zr-sp-stage" data-a11y-demo={bad ? 'bad' : undefined}>
            <div ref={cardRef} className={`zr-card zr-card-${box}${spacing ? ' zr-sp' : ''}`}>
              <div className="zr-card-inner">
                <p className="zr-card-title">Barrierefreiheit</p>
                <p>Lerne, wie du Seiten für alle baust.</p>
                <Link ref={linkRef} href="/accessibility/grundlagen/" className="zr-card-link">
                  Zu den Grundlagen
                </Link>
              </div>
            </div>
            <p className="zr-next">Nächster Abschnitt</p>
          </div>
        }
        computed={[
          { label: 'clientHeight', value: m ? `${m.client} px` : '…' },
          { label: 'scrollHeight', value: m ? `${m.scroll} px` : '…' },
          { label: 'Ergebnis', value: verdict },
        ]}
        result={
          <p>
            {box === 'min' &&
              'min-height ist nur eine Untergrenze. Die Karte wächst mit.'}
            {box === 'clip' &&
              (over > 0
                ? `Text wird abgeschnitten${m?.linkHidden ? ', der Link ist unsichtbar, aber per Tab erreichbar' : ''}. Verstoß gegen 1.4.12.`
                : 'Passt knapp. Schalte die Abstände an.')}
            {box === 'visible' &&
              (over > 0
                ? 'Text läuft aus der Karte und überdeckt den nächsten Abschnitt. Auch ein Verstoß.'
                : 'Passt knapp. Schalte die Abstände an.')}
          </p>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Reflow bei 320 px                                                                        */
/* ------------------------------------------------------------------------------------------ */

type Layout = 'fixed' | 'fluid';

const LAYOUTS = [
  { value: 'fixed', label: 'Feste Breiten' },
  { value: 'fluid', label: 'Fluide' },
] as const satisfies readonly { value: Layout; label: string }[];

// Inhalt der Mini-Seite: fest, keine Eingaben der Besucher, keine Links, kein Skript.
const PAGE_HTML = `<header class="top"><strong>Mein Shop</strong><nav><span>Produkte</span><span>Hilfe</span><span>Konto</span></nav></header>
<div class="cols">
<section><h1>Lieferung</h1><p>Wir liefern in zwei bis drei Werktagen. Alle Details stehen hier: example.com/hilfe/lieferung-und-versandkosten</p></section>
<aside><h2>Fragen?</h2><p>Schreib uns, wir helfen gern.</p></aside>
</div>`;

const BASE = `html{font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:16px}h1{font-size:1.5rem;margin:0 0 .4em}h2{font-size:1.1rem;margin:0 0 .4em}p{margin:0}
.top{gap:8px 24px;padding-bottom:12px;margin-bottom:16px;border-bottom:2px solid #e6dcea}
nav{display:flex;gap:16px}aside{padding:12px;border-radius:8px;background:#f3eef5}`;

const LAYOUT_CSS: Record<Layout, string> = {
  fixed: `.top { display: flex; justify-content: space-between; }
.cols { display: flex; gap: 24px; }
section { width: 640px; flex: none; }
aside { width: 280px; flex: none; }`,
  fluid: `.top { display: flex; flex-wrap: wrap; justify-content: space-between; }
nav { flex-wrap: wrap; }
.cols { display: flex; flex-wrap: wrap; gap: 24px; }
section { flex: 1 1 20rem; min-width: 0; }
aside { flex: 1 1 12rem; }
p { overflow-wrap: anywhere; }`,
};

/** Sichtbare Höhe der verkleinerten Vorschau in px */
const VISUAL_H = 160;

interface ReflowMeasure {
  client: number;
  scroll: number;
}

export function ReflowLab() {
  const [width, setWidth] = useState(1280);
  const [layout, setLayout] = useState<Layout>('fixed');
  const [stageW, setStageW] = useState(0);
  const [loads, setLoads] = useState(0);
  const [m, setM] = useState<ReflowMeasure | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setStageW(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const srcDoc = `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${BASE}\n${LAYOUT_CSS[layout]}</style></head><body>${PAGE_HTML}</body></html>`;

  // Das iframe kann vor der Hydration geladen sein (dann fehlt onLoad): beim Einhängen nachsehen
  useEffect(() => {
    const d = frameRef.current?.contentDocument;
    if (d?.readyState === 'complete' && d.body?.childElementCount) setLoads((n) => n + 1);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const d = frameRef.current?.contentDocument;
      if (!d?.body?.childElementCount) return;
      setM({ client: d.documentElement.clientWidth, scroll: d.documentElement.scrollWidth });
    }, 30);
    return () => window.clearTimeout(t);
  }, [width, layout, loads, stageW]);

  const scale = stageW > 0 ? Math.min(1, stageW / width) : 1;
  const frameH = Math.round(VISUAL_H / scale);
  const hScroll = m ? m.scroll > m.client : false;
  const zoom = Math.round((1280 / width) * 100);
  const bad = layout === 'fixed';

  return (
    <div className="zr-mini">
      <Playground
        title="Reflow bei 320 px"
        task={<p>Zieh auf 320 px: Scrollt es seitlich?</p>}
        onReset={() => {
          setWidth(1280);
          setLayout('fixed');
        }}
        controls={
          <>
            <Slider label="Breite (CSS-px)" value={width} min={320} max={1280} step={32} unit=" px" onChange={setWidth} />
            <Segmented label="Layout" value={layout} options={LAYOUTS} onChange={setLayout} />
          </>
        }
        preview={
          <div
            ref={stageRef}
            className="zr-rf-stage"
            style={{ height: VISUAL_H + 2 }}
            data-a11y-demo={bad ? 'bad' : undefined}
          >
            <iframe
              ref={frameRef}
              title={`Mini-Seite, ${width} CSS-Pixel breit, ${bad ? 'feste Breiten' : 'fluides Layout'}`}
              className="zr-rf-frame"
              sandbox="allow-same-origin"
              tabIndex={-1}
              srcDoc={srcDoc}
              style={{ width, height: frameH, transform: `scale(${scale})` }}
              onLoad={() => setLoads((n) => n + 1)}
            />
          </div>
        }
        computed={[
          { label: 'clientWidth', value: m ? `${m.client} px` : '…' },
          { label: 'scrollWidth', value: m ? `${m.scroll} px` : '…' },
          { label: 'Zoom', value: `${zoom} %` },
        ]}
        result={
          <p>
            {hScroll ? (
              <>
                <strong className="zr-bad">Seitliches Scrollen.</strong> {m ? m.scroll - m.client : 0} px zu breit. {width <= 320 ? 'Bei 320 px verletzt das 1.4.10.' : 'Bei 320 px wäre das ein Verstoß.'}
              </>
            ) : (
              <>
                <strong className="zr-good">Kein seitliches Scrollen.</strong>{' '}
                {bad
                  ? 'Noch breit genug. Zieh weiter nach links.'
                  : 'Spalten und lange Adresse brechen um.'}
              </>
            )}
          </p>
        }
      />
    </div>
  );
}
