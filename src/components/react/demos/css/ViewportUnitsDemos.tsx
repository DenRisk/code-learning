'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/viewport-einheiten.css';

// Vier kleine Demos zur Lektion „svh, lvh und dvh“. Adressleiste und Tastatur sind Modelle mit ausgedachten Zahlen.
// Scrollbar und Schreibrichtung misst der Browser im iframe: Für das CSS darin ist das iframe der Viewport.

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false });
const near = (a: number, b: number) => Math.abs(a - b) < 0.6;
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

/* ---------- Modell-Handy ---------- */

// Modellwerte in CSS-Pixeln. Ausgedacht, nicht gemessen.
const SCREEN = 640;
const BAR = 56;
const KB = 260;
const S = 0.28; // Darstellungsmaßstab

interface ModelBar {
  tag: string;
  cls: 'lvh' | 'svh' | 'dvh' | 'visual';
  h: number;
}

function Phone({ label, addr, keyboard, bars }: { label: string; addr: number; keyboard?: boolean; bars: ModelBar[] }) {
  const visibleBottom = keyboard ? SCREEN - KB : SCREEN;
  return (
    <div className="vpu-model" role="img" aria-label={label}>
      <div className="vpu-model-row" aria-hidden="true">
        <div className="vpu-phone" style={{ height: SCREEN * S }}>
          <div className="vpu-addr" style={{ height: addr * S }}>
            <span>Adressleiste</span>
          </div>
          <div className="vpu-page" style={{ top: addr * S }}>
            <span>Seite</span>
          </div>
          {keyboard && (
            <div className="vpu-kb" style={{ height: KB * S }}>
              <span>Tastatur</span>
            </div>
          )}
        </div>
        <div className="vpu-bars" style={{ height: (SCREEN + BAR) * S }}>
          <div className="vpu-line" style={{ top: SCREEN * S }} />
          {bars.map((bar) => {
            const h = bar.h * S;
            const visible = Math.max(0, Math.min(h, (visibleBottom - addr) * S));
            return (
              <div key={bar.tag} className={`vpu-bar vpu-bar-${bar.cls}`} style={{ top: addr * S, height: h }}>
                <span className="vpu-bar-hidden" style={{ top: visible, height: Math.max(0, h - visible) }} />
                <span className="vpu-bar-tag">{bar.tag}</span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="vpu-key" aria-hidden="true">
        <span className="vpu-swatch" /> verdeckt <span className="vpu-dash" /> Bildschirmrand
      </p>
    </div>
  );
}

/* ---------- 1. Modell: Adressleiste ---------- */

export function AddressBarDemo() {
  const [bar, setBar] = useState(100);
  const shown = (BAR * bar) / 100;
  const lvh = SCREEN;
  const svh = SCREEN - BAR;
  const dvh = SCREEN - shown;
  const gap = BAR - shown;

  const over = (
    <>
      <code>100lvh</code> (= <code>100vh</code>) ragt {fmt(shown)} px unter den Bildschirmrand.
    </>
  );
  const free = (
    <>
      <code>100svh</code> lässt unten {fmt(gap)} px frei.
    </>
  );
  let result: ReactNode;
  if (bar === 100)
    result = (
      <>
        {over} <code>100svh</code> und <code>100dvh</code> passen genau.
      </>
    );
  else if (bar === 0)
    result = (
      <>
        <code>100lvh</code> und <code>100dvh</code> füllen den Bildschirm. {free}
      </>
    );
  else
    result = (
      <>
        {over} {free}
      </>
    );

  return (
    <MiniPlayground
      title="Modell: Die Leiste fährt ein"
      task="Schieb den Regler auf 0 %, wie beim Runterscrollen. Welcher Balken ändert seine Höhe?"
      onReset={() => setBar(100)}
      controls={<Slider label="Adressleiste ausgefahren" value={bar} min={0} max={100} step={25} unit=" %" onChange={setBar} />}
      result={result}
      details={[
        {
          label: 'Modellwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: '100lvh = 100vh', value: `${fmt(lvh)} px` },
                  { label: '100svh', value: `${fmt(svh)} px` },
                  { label: '100dvh', value: `${fmt(dvh)} px` },
                ]}
              />
              <p>
                Ausgedacht: Bildschirm {SCREEN} px, Leiste {BAR} px. Echte Browser haben Leisten oben, unten oder beides. Den Wert von{' '}
                <code>dvh</code> dürfen sie auch erst am Ende der Bewegung ändern.
              </p>
            </>
          ),
        },
        { label: 'Auf deinem Gerät', content: <DeviceMeasure /> },
      ]}
    >
      <Phone
        label={`Modell: Bildschirm ${SCREEN} px hoch, Adressleiste ${fmt(shown)} px sichtbar. 100svh ist ${fmt(svh)} px, 100dvh ${fmt(dvh)} px und 100lvh ${fmt(lvh)} px hoch.`}
        addr={shown}
        bars={[
          { tag: 'svh', cls: 'svh', h: svh },
          { tag: 'dvh', cls: 'dvh', h: dvh },
          { tag: 'lvh', cls: 'lvh', h: lvh },
        ]}
      />
    </MiniPlayground>
  );
}

/** Echte Messung auf der Lern-Seite: Am Desktop sind alle Höhen gleich, am Handy nicht. Wird erst beim Aufklappen eingehängt. */
function DeviceMeasure() {
  const ref = useRef<HTMLDivElement>(null);
  const [m, setM] = useState<{ svh: number; lvh: number; dvh: number } | null>(null);

  useEffect(() => {
    let timer = 0;
    const read = () => {
      const h = Array.from(ref.current?.children ?? [], (el) => el.getBoundingClientRect().height);
      if (h.length === 3) setM({ svh: h[0], lvh: h[1], dvh: h[2] });
    };
    // Gedrosselt per Timer: läuft auch, wenn requestAnimationFrame pausiert
    const schedule = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        read();
      }, 120);
    };
    read();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <div ref={ref} className="vpu-probes" aria-hidden="true">
        <div style={{ height: '100svh' }} />
        <div style={{ height: '100lvh' }} />
        <div style={{ height: '100dvh' }} />
      </div>
      {m && (
        <>
          <Facts
            items={[
              { label: '100svh', value: `${fmt(m.svh)} px` },
              { label: '100lvh', value: `${fmt(m.lvh)} px` },
              { label: '100dvh', value: `${fmt(m.dvh)} px` },
            ]}
          />
          <p>
            Gemessen auf dieser Seite.{' '}
            {near(m.svh, m.lvh)
              ? 'Alle drei sind gleich, dein Browser hat gerade keine beweglichen Leisten. Am Handy ist das meist anders.'
              : `Deine Leisten sind zusammen ${fmt(m.lvh - m.svh)} px hoch. Scroll ein Stück und beobachte dvh.`}
          </p>
        </>
      )}
    </>
  );
}

/* ---------- 2. Scrollbar und 100vw ---------- */

type RootOverflow = 'auto' | 'scroll' | 'gutter';
const ROOT_OPTIONS = [
  { value: 'auto' as const, label: 'nichts (Standard)' },
  { value: 'scroll' as const, label: 'overflow-y: scroll' },
  { value: 'gutter' as const, label: 'scrollbar-gutter: stable' },
];

/** Vorschau mit fester Höhe. Sonst würde ein Element mit vh das iframe wachsen lassen und das wiederum vh vergrößern. */
function FixedFrame({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div className="vpu-frame" style={{ '--vpu-h': `${height}px` } as CSSProperties}>
      {children}
    </div>
  );
}

export function ScrollbarVwDemo() {
  const [tall, setTall] = useState(false);
  const [root, setRoot] = useState<RootOverflow>('auto');
  const [m, setM] = useState<{ vw: number; place: number; scrollbar: number } | null>(null);
  const css = `.strip {
  width: 100vw;
}${tall ? '\n\n.text {\n  height: 400px;\n}' : ''}${
    root === 'auto' ? '' : `\n\nhtml {\n  ${root === 'scroll' ? 'overflow-y: scroll' : 'scrollbar-gutter: stable'};\n}`
  }`;
  const visual = `body{padding:0}
.strip{box-sizing:border-box;padding:6px 12px;border:solid #1d4ed8;border-width:0 6px;background:#bfe0ff;font:600 13px/1.4 ui-monospace,monospace}
.text{box-sizing:border-box;margin:0;padding:8px 12px;font-size:14px}
.sb{position:fixed;visibility:hidden;width:100px;height:100px;overflow:scroll}`;
  const html = `<div class="strip">width: 100vw</div>
<p class="text">${tall ? 'Langer Text, hier 400px hoch' : 'Kurzer Text'}</p>
<div class="sb"></div>`;

  const onRender = useCallback((doc: Document) => {
    const strip = doc.querySelector('.strip');
    const sb = doc.querySelector<HTMLElement>('.sb');
    if (!strip || !sb) return;
    setM({
      vw: strip.getBoundingClientRect().width,
      place: doc.body.getBoundingClientRect().width,
      scrollbar: sb.offsetWidth - sb.clientWidth,
    });
  }, []);

  const over = m ? Math.max(0, m.vw - m.place) : 0;
  let result: ReactNode = WAIT;
  if (m) {
    // Zweiter Fall: Die Seite scrollt, aber die Scrollbar liegt über dem Inhalt oder ist ausgeblendet
    if (m.scrollbar === 0 || (tall && root === 'auto' && over <= 0.5))
      result =
        'Dein Gerät hat Overlay-Scrollbars. Sie nehmen keinen Platz weg, also ragt nichts über. Am PC mit klassischer Scrollbar ist das anders.';
    else if (over > 0.5)
      result = (
        <>
          Die Scrollbar nimmt Platz weg, <code>100vw</code> zählt sie trotzdem mit. Der Streifen ragt über, die Seite scrollt seitlich.
        </>
      );
    else if (root === 'auto')
      result = (
        <>
          Noch gibt es keine Scrollbar. <code>100vw</code> ist genauso breit wie der Platz.
        </>
      );
    else
      result = (
        <>
          Der Platz für die Scrollbar ist fest reserviert. Dein Browser zieht ihn von <code>100vw</code> ab, nichts ragt über.
        </>
      );
  }

  return (
    <MiniPlayground
      title="Passt 100vw neben die Scrollbar?"
      task="Mach den Text länger. Reserviere danach den Platz für die Scrollbar am html-Element."
      onReset={() => {
        setTall(false);
        setRoot('auto');
      }}
      controls={
        <>
          <Toggle label="Langer Text (Seite scrollt)" checked={tall} onChange={setTall} />
          <Select label="Zusatz an html" value={root} options={ROOT_OPTIONS} onChange={setRoot} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <FixedFrame height={110}>
        <LivePreview title="Vorschau: Streifen mit width: 100vw" html={html} css={`${visual}\n${css}`} minHeight={110} onRender={onRender} />
      </FixedFrame>
      <Facts
        items={[
          { label: '100vw', value: m ? `${fmt(m.vw)} px` : '…' },
          { label: 'Platz ohne Scrollbar', value: m ? `${fmt(m.place)} px` : '…' },
          { label: 'Überstand', value: m ? `${fmt(over)} px` : '…', tone: m ? (over > 0.5 ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. vi und die Schreibrichtung ---------- */

type Vertical = 'none' | 'element' | 'root';
const VERTICAL_OPTIONS = [
  { value: 'none' as const, label: 'nirgends' },
  { value: 'element' as const, label: '.bar' },
  { value: 'root' as const, label: 'html' },
];

export function ViAxisDemo() {
  const [vertical, setVertical] = useState<Vertical>('none');
  const [m, setM] = useState<{ vi: number; vw: number; vh: number } | null>(null);
  const css = `.bar {
  width: 50vi;${vertical === 'element' ? '\n  writing-mode: vertical-rl;' : ''}
}${
    vertical === 'root'
      ? `

html {
  writing-mode: vertical-rl;
}

body {
  writing-mode: horizontal-tb;
}`
      : ''
  }`;
  const visual = `.lbl,.bar{position:fixed;left:14px}
.lbl{top:14px;margin:0;font:600 13px/1.4 ui-monospace,monospace}
.bar{top:42px;height:28px;border-radius:4px;background:#d6186f}
.p{position:fixed;top:0;left:0;visibility:hidden}
.vw{width:100vw;height:1px}.vh{width:1px;height:100vh}`;
  const html = `<p class="lbl">.bar { width: 50vi }</p>
<div class="bar"></div>
<div class="p vw"></div><div class="p vh"></div>`;

  const onRender = useCallback((doc: Document) => {
    const [bar, vw, vh] = ['.bar', '.vw', '.vh'].map((s) => doc.querySelector(s)?.getBoundingClientRect());
    if (!bar || !vw || !vh) return;
    setM({ vi: bar.width * 2, vw: vw.width, vh: vh.height });
  }, []);

  let result: ReactNode = WAIT;
  if (m) {
    const axis = near(m.vi, m.vw) ? 'die Breite' : 'die Höhe';
    const own = near(m.vi, vertical === 'element' ? m.vh : m.vw);
    result = (
      <>
        {vertical === 'none'
          ? 'Der Text läuft überall waagerecht.'
          : own
            ? 'Dein Browser richtet sich nach der Schreibrichtung von .bar, nicht nach html.'
            : 'Dein Browser richtet sich nach der Schreibrichtung von html, nicht nach .bar.'}{' '}
        <code>100vi</code> ist {axis}.
      </>
    );
  }

  return (
    <MiniPlayground
      title="Ist vi die Breite oder die Höhe?"
      task="Stell erst nur den Balken auf senkrechte Schrift, dann nur html."
      onReset={() => setVertical('none')}
      controls={<Segmented label="writing-mode: vertical-rl an" value={vertical} options={VERTICAL_OPTIONS} onChange={setVertical} />}
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <FixedFrame height={90}>
        <LivePreview title="Vorschau: Balken mit width: 50vi" html={html} css={`${visual}\n${css}`} minHeight={90} onRender={onRender} />
      </FixedFrame>
      <Facts
        items={[
          { label: '100vi', value: m ? `${fmt(m.vi)} px` : '…' },
          { label: 'Breite der Vorschau (100vw)', value: m ? `${fmt(m.vw)} px` : '…' },
          { label: 'Höhe der Vorschau (100vh)', value: m ? `${fmt(m.vh)} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Modell: Bildschirmtastatur ---------- */

type Widget = 'resizes-visual' | 'resizes-content' | 'overlays-content';
const WIDGET_OPTIONS = [
  { value: 'resizes-visual' as const, label: 'resizes-visual (Standard)' },
  { value: 'resizes-content' as const, label: 'resizes-content' },
  { value: 'overlays-content' as const, label: 'overlays-content' },
];
const WIDGET_RESULT: Record<Widget, ReactNode> = {
  'resizes-visual': (
    <>
      Nur der Visual Viewport schrumpft. <code>100dvh</code> bleibt und ist unten verdeckt.
    </>
  ),
  'resizes-content': (
    <>
      Im Modell schrumpfen beide um die Tastatur. Nichts ist verdeckt.
    </>
  ),
  'overlays-content': 'Nichts schrumpft. Die Tastatur liegt über der Seite und verdeckt beide.',
};

export function KeyboardDemo() {
  const [open, setOpen] = useState(false);
  const [widget, setWidget] = useState<Widget>('resizes-visual');
  const full = SCREEN - BAR;
  const dvh = open && widget === 'resizes-content' ? full - KB : full;
  const visual = open && widget !== 'overlays-content' ? full - KB : full;

  return (
    <MiniPlayground
      title="Modell: Die Tastatur geht auf"
      task="Öffne die Tastatur und probier die drei Werte durch."
      onReset={() => {
        setOpen(false);
        setWidget('resizes-visual');
      }}
      controls={
        <>
          <Toggle label="Bildschirmtastatur offen" checked={open} onChange={setOpen} />
          <Select label="interactive-widget" value={widget} options={WIDGET_OPTIONS} onChange={setWidget} />
        </>
      }
      result={open ? WIDGET_RESULT[widget] : 'Ohne Tastatur sind beide gleich hoch.'}
      details={[
        {
          label: 'Modellwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: '100dvh', value: `${fmt(dvh)} px` },
                  { label: 'visualViewport.height', value: `${fmt(visual)} px` },
                ]}
              />
              <p>
                Ausgedacht: Bildschirm {SCREEN} px, Leiste {BAR} px, Tastatur {KB} px.
              </p>
            </>
          ),
        },
      ]}
    >
      <Phone
        label={`Modell: ${open ? `Tastatur ${KB} px offen mit ${widget}` : 'Tastatur geschlossen'}. 100dvh ist ${fmt(dvh)} px hoch, der Visual Viewport ${fmt(visual)} px.`}
        addr={BAR}
        keyboard={open}
        bars={[
          { tag: 'dvh', cls: 'dvh', h: dvh },
          { tag: 'visual', cls: 'visual', h: visual },
        ]}
      />
    </MiniPlayground>
  );
}
