'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Preset = 'short' | 'long' | 'word' | 'img' | 'flex';
type WidthKw = 'auto' | 'min-content' | 'max-content' | 'fit-content' | 'px' | '100%';
type MinKw = 'auto' | '0' | 'min-content' | 'px';
type MaxKw = 'none' | 'px' | '100%';
type Wrap = 'normal' | 'break-word' | 'anywhere';

const TEXTS: Record<Exclude<Preset, 'img'>, string> = {
  short: 'Kurzer Text',
  long: 'Ein längerer Absatz mit vielen Wörtern. Er bricht um, sobald der Platz nicht mehr reicht.',
  word: 'Ein langes Wort: Donaudampfschifffahrtsgesellschaftskapitänsmütze',
  flex: 'Anhang: Donaudampfschifffahrtsgesellschaftskapitänsmütze.pdf',
};

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'short', label: 'Kurzer Text' },
  { value: 'long', label: 'Langer Text' },
  { value: 'word', label: 'Langes Wort ohne Umbruchstelle' },
  { value: 'img', label: 'Bild mit 240 × 120 px' },
  { value: 'flex', label: 'Flex-Zeile: Icon + Text' },
];

const START = {
  preset: 'long' as Preset,
  text: TEXTS.long,
  container: 300,
  width: 'auto' as WidthKw,
  widthPx: 200,
  min: 'auto' as MinKw,
  minPx: 120,
  max: 'none' as MaxKw,
  maxPx: 240,
  wrap: 'normal' as Wrap,
};
type State = typeof START;

// Bild mit fester natürlicher Größe (240 × 120). Als SVG-Data-URL, damit nichts nachgeladen wird.
const IMG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120"><rect width="240" height="120" fill="#fde7c8"/><path d="M0 120 80 52l50 42 40-30 70 56z" fill="#d9a35b"/><circle cx="196" cy="34" r="16" fill="#d6186f"/><text x="12" y="26" font-family="monospace" font-size="16" fill="#1e1226">240 × 120</text></svg>`;
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(IMG_SVG)}`;

// Nur zur Darstellung. Steht nicht im gezeigten Code. max-width hält den Container in schmalen Vorschauen sichtbar.
const VISUAL_CSS = `.container{position:relative;max-width:100%;outline:2px dashed #b9a5c4;outline-offset:2px}
p{margin:0}
.box{background:#bfe0ff;color:#1e1226}
.icon{display:grid;place-items:center;height:40px;border-radius:6px;background:#5b4a63;color:#fff;font:700 12px/1 ui-monospace,monospace}`;

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 1;

interface Measured {
  /** Breite der Box (Border Box) */
  w: number;
  h: number;
  /** min-content- und max-content-Größe (Border Box), gemessen an Klonen */
  mc: number;
  xc: number;
  /** Breite des Containers */
  cont: number;
  /** Platz für die Box: Container, bei Flex abzüglich Icon und gap */
  avail: number;
  /** Breite ohne min-width und max-width */
  tentative: number;
  /** Breite nur mit max-width */
  withMax: number;
  /** So weit ragt die Box über den Container hinaus */
  over: number;
  /** Inhalt ragt aus der Box heraus */
  inner: number;
}

/** Playground: width, min-width und max-width mit intrinsischen Schlüsselwörtern. Der Browser misst live. */
export default function IntrinsicSizePlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const textId = useId();
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const isImg = s.preset === 'img';
  const isFlex = s.preset === 'flex';

  const widthVal = s.width === 'px' ? `${s.widthPx}px` : s.width;
  const minVal = s.min === 'px' ? `${s.minPx}px` : s.min;
  const maxVal = s.max === 'px' ? `${s.maxPx}px` : s.max;

  const css = `.container {${isFlex ? '\n  display: flex;\n  gap: 8px;' : ''}
  width: ${s.container}px;
}${isFlex ? '\n.icon {\n  flex: none; /* Icon schrumpft nie */\n  width: 40px;\n}' : ''}
.box {${isImg ? '\n  display: block;\n  height: auto; /* sonst gilt height="120" */' : ''}
  box-sizing: border-box;
  width: ${widthVal};
  min-width: ${minVal};
  max-width: ${maxVal};
  padding: 8px;
  border: 2px solid #5b4a63;${!isImg && s.wrap !== 'normal' ? `\n  overflow-wrap: ${s.wrap};` : ''}
}`;

  const text = esc(s.text);
  const html = isImg
    ? `<div class="container"><img class="box" src="${IMG_SRC}" width="240" height="120" alt="Beispielbild, natürliche Größe 240 mal 120 Pixel"></div>`
    : isFlex
      ? `<div class="container"><span class="icon" aria-hidden="true">PDF</span><p class="box">${text}</p></div>`
      : `<div class="container"><p class="box">${text}</p></div>`;

  const shownHtml = isImg
    ? `<div class="container">\n  <img class="box" src="bild.svg" width="240" height="120" alt="…">\n</div>`
    : isFlex
      ? `<div class="container">\n  <span class="icon">PDF</span>\n  <p class="box">${text}</p>\n</div>`
      : `<div class="container">\n  <p class="box">${text}</p>\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    const cont = doc.querySelector<HTMLElement>('.container');
    const win = doc.defaultView;
    if (!box || !cont || !win) return;
    const width = (el: Element) => el.getBoundingClientRect().width;
    const inlineStyle = box.getAttribute('style');

    // min-content und max-content: Klon außerhalb des Flusses messen (position: absolute)
    const clone = (w: string) => {
      const c = box.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;margin:0;width:${w};min-width:0;max-width:none`;
      cont.appendChild(c);
      const r = width(c);
      c.remove();
      return r;
    };
    const mc = clone('min-content');
    const xc = clone('max-content');

    // Vorläufige Breite: dieselbe Box ohne min-width und max-width, danach nur mit max-width.
    // Die Änderungen werden sofort zurückgenommen, bevor der Browser zeichnet.
    box.style.minWidth = '0';
    box.style.maxWidth = 'none';
    const tentative = width(box);
    box.style.maxWidth = '';
    const withMax = width(box);
    if (inlineStyle === null) box.removeAttribute('style');
    else box.setAttribute('style', inlineStyle);

    const rect = box.getBoundingClientRect();
    const crect = cont.getBoundingClientRect();
    const icon = doc.querySelector('.icon');
    const gap = parseFloat(win.getComputedStyle(cont).columnGap) || 0;
    const avail = icon ? crect.width - width(icon) - gap : crect.width;
    setM({
      w: rect.width,
      h: rect.height,
      mc,
      xc,
      cont: crect.width,
      avail,
      tentative,
      withMax,
      over: rect.right - crect.right,
      inner: box.scrollWidth - box.clientWidth,
    });
  }, []);

  // Pixelwerte für min-width und max-width (Border Box, weil box-sizing: border-box)
  const maxPxResolved = !m ? Infinity : s.max === 'px' ? s.maxPx : s.max === '100%' ? m.cont : Infinity;

  const computed: ComputedValue[] = m
    ? [
        { label: 'Breite der Box', value: `${fmt(m.w)}px`, hint: 'getBoundingClientRect(), Border Box' },
        { label: 'min-content', value: `${fmt(m.mc)}px`, hint: isImg ? 'natürliche Breite + Padding + Border' : 'längstes unteilbares Stück + Padding + Border' },
        { label: 'max-content', value: `${fmt(m.xc)}px`, hint: isImg ? 'natürliche Breite + Padding + Border' : 'alles in einer Zeile + Padding + Border' },
        {
          label: 'Verfügbarer Platz',
          value: `${fmt(m.avail)}px`,
          hint: isFlex
            ? 'Container minus Icon (40px) und gap (8px)'
            : m.cont < s.container - 0.5
              ? `Container, von der Vorschau auf ${fmt(m.cont)}px begrenzt`
              : 'Breite des Containers',
        },
        ...(isImg ? [{ label: 'Höhe der Box', value: `${fmt(m.h)}px`, hint: 'height: auto hält das Seitenverhältnis 2:1 (Inhalt)' }] : []),
        ...(m.over > 0.5 ? [{ label: 'Überlauf', value: `${fmt(m.over)}px`, hint: 'so weit ragt die Box über den Container' }] : []),
      ]
    : [];

  const result = m ? <Explain s={s} m={m} maxPx={maxPxResolved} /> : null;

  return (
    <Playground
      title="Intrinsische Größen und min-/max-width"
      task={
        <p>
          Wähle einen Inhalt und ändere <code>width</code>, <code>min-width</code> und <code>max-width</code>. Verändere dann die
          Breite des Containers (gestrichelt). Beobachte, welche Regel am Ende gewinnt. Bei „Flex-Zeile“: Vergleiche{' '}
          <code>min-width: auto</code> und <code>min-width: 0</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Inhalt"
            value={s.preset}
            options={PRESETS}
            onChange={(v) => setS((p) => ({ ...p, preset: v, text: v === 'img' ? p.text : TEXTS[v] }))}
          />
          {!isImg && (
            <div className="pg-field">
              <label htmlFor={textId} className="pg-field-head">
                Text der Box
              </label>
              <input id={textId} type="text" className="pg-select" value={s.text} onChange={(e) => set('text')(e.target.value)} />
            </div>
          )}
          <Slider label="Breite des Containers" value={s.container} min={120} max={480} step={10} unit="px" onChange={set('container')} />
          <Select
            label="width"
            value={s.width}
            options={[
              { value: 'auto', label: 'auto' },
              { value: 'min-content', label: 'min-content' },
              { value: 'max-content', label: 'max-content' },
              { value: 'fit-content', label: 'fit-content' },
              { value: 'px', label: 'fester Wert (px)' },
              { value: '100%', label: '100%' },
            ]}
            onChange={set('width')}
          />
          {s.width === 'px' && <Slider label="width in px" value={s.widthPx} min={40} max={480} step={10} unit="px" onChange={set('widthPx')} />}
          <Segmented
            label="min-width"
            value={s.min}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '0', label: '0' },
              { value: 'min-content', label: 'min-content' },
              { value: 'px', label: 'px' },
            ]}
            onChange={set('min')}
          />
          {s.min === 'px' && <Slider label="min-width in px" value={s.minPx} min={0} max={480} step={10} unit="px" onChange={set('minPx')} />}
          <Segmented
            label="max-width"
            value={s.max}
            options={[
              { value: 'none', label: 'none' },
              { value: 'px', label: 'px' },
              { value: '100%', label: '100%' },
            ]}
            onChange={set('max')}
          />
          {s.max === 'px' && <Slider label="max-width in px" value={s.maxPx} min={40} max={480} step={10} unit="px" onChange={set('maxPx')} />}
          {!isImg && (
            <Segmented
              label="overflow-wrap"
              value={s.wrap}
              options={[
                { value: 'normal', label: 'normal' },
                { value: 'break-word', label: 'break-word' },
                { value: 'anywhere', label: 'anywhere' },
              ]}
              onChange={set('wrap')}
            />
          )}
        </>
      }
      preview={<LivePreview title="Vorschau: intrinsische Größen" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={170} onRender={onRender} />}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Alle Breiten misst dein Browser live in der Vorschau (<code>getBoundingClientRect</code>). min-content und max-content
          misst er an einer unsichtbaren Kopie der Box mit <code>width: min-content</code> bzw. <code>max-content</code>. Die
          Farben, die gestrichelte Linie und das <code>max-width</code> des Containers in schmalen Vorschauen dienen nur der
          Darstellung. Die Funktion <code>fit-content(…)</code> für <code>width</code> fehlt, weil sie laut MDN-Kompatibilitätsdaten
          (Dezember 2026) kein Browser ohne Flag unterstützt.
        </>
      }
    />
  );
}

/** Erklärt Schritt für Schritt, welche Regel gewonnen hat. Grundlage sind nur die gemessenen Werte. */
function Explain({ s, m, maxPx }: { s: State; m: Measured; maxPx: number }) {
  const isImg = s.preset === 'img';
  const isFlex = s.preset === 'flex';
  const parts: ReactNode[] = [];

  // 1. width
  let step1: ReactNode;
  if (isFlex) {
    step1 = (
      <>
        Im Flex-Container ist <code>width: {s.width === 'px' ? `${s.widthPx}px` : s.width}</code> nur die Ausgangsgröße (weil{' '}
        <code>flex-basis: auto</code>)
        {s.width === 'auto' ? <>. Bei <code>width: auto</code> ist das die Größe des Inhalts, hier max-content ({fmt(m.xc)}px)</> : null}. Passt
        die Zeile nicht, schrumpft das Item (<code>flex-shrink: 1</code>). Ohne{' '}
        <code>min-width</code> und <code>max-width</code> wäre es <strong>{fmt(m.tentative)}px</strong> breit.
      </>
    );
  } else if (s.width === 'auto') {
    step1 = isImg ? (
      <>
        <code>width: auto</code> bei einem Bild: Es nimmt seine natürliche Breite, 240px plus Padding und Border ={' '}
        <strong>{fmt(m.tentative)}px</strong>. Den Container beachtet es dabei nicht.
      </>
    ) : (
      <>
        <code>width: auto</code> bei einem Block: Die Box füllt den verfügbaren Platz, <strong>{fmt(m.tentative)}px</strong>. Der
        Inhalt spielt dafür keine Rolle.
      </>
    );
  } else if (s.width === 'min-content') {
    step1 = (
      <>
        <code>width: min-content</code>: so schmal, wie es ohne vermeidbaren Überlauf geht. Das sind <strong>{fmt(m.mc)}px</strong>
        {isImg ? ' (beim Bild die natürliche Breite).' : ', die Breite des längsten unteilbaren Stücks plus Padding und Border.'}
      </>
    );
  } else if (s.width === 'max-content') {
    step1 = (
      <>
        <code>width: max-content</code>: so breit, wie der Inhalt ohne Umbruch braucht: <strong>{fmt(m.xc)}px</strong>
        {m.xc > m.avail + 0.5 ? '. Das ist mehr Platz, als da ist.' : '.'}
      </>
    );
  } else if (s.width === 'fit-content') {
    const how =
      m.xc <= m.avail + 0.5
        ? `max-content (${fmt(m.xc)}px) passt in den Platz (${fmt(m.avail)}px), also max-content`
        : m.mc > m.avail + 0.5
          ? `selbst min-content (${fmt(m.mc)}px) ist breiter als der Platz (${fmt(m.avail)}px), also min-content`
          : `max-content (${fmt(m.xc)}px) passt nicht, min-content (${fmt(m.mc)}px) schon, also der verfügbare Platz (${fmt(m.avail)}px)`;
    step1 = (
      <>
        <code>width: fit-content</code> = <code>clamp(min-content, verfügbarer Platz, max-content)</code>. Hier: {how} →{' '}
        <strong>{fmt(m.tentative)}px</strong>.
      </>
    );
  } else if (s.width === 'px') {
    step1 = (
      <>
        <code>width: {s.widthPx}px</code> ist eine feste (extrinsische) Größe: <strong>{fmt(m.tentative)}px</strong>, egal wie viel
        Inhalt drin ist.
      </>
    );
  } else {
    step1 = (
      <>
        <code>width: 100%</code>: 100 % der Container-Breite = <strong>{fmt(m.tentative)}px</strong>.
      </>
    );
  }
  parts.push(<p key="w">1. {step1}</p>);

  // 2. max-width
  const maxApplied = m.withMax < m.tentative - 0.5;
  if (s.max !== 'none') {
    parts.push(
      <p key="max">
        2.{' '}
        {maxApplied ? (
          <>
            <code>max-width: {s.max === 'px' ? `${s.maxPx}px` : '100%'}</code>{s.max === '100%' ? ` (${fmt(maxPx)}px)` : ''} ist kleiner. <strong>max-width schlägt width</strong>: {fmt(m.withMax)}px.
          </>
        ) : (
          <>
            <code>max-width</code> ({fmt(maxPx)}px) greift nicht, die Box ist nicht breiter.
          </>
        )}
      </p>,
    );
  } else {
    parts.push(
      <p key="max">
        2. <code>max-width: none</code>: keine Obergrenze.
      </p>,
    );
  }

  // 3. min-width
  const minApplied = m.w > m.withMax + 0.5;
  let step3: ReactNode;
  if (minApplied) {
    const autoIntro = (
      <>
        <code>min-width: auto</code> ist bei Flex-Items die <strong>automatische Mindestgröße</strong>.
      </>
    );
    let source: ReactNode;
    if (s.min === 'auto') {
      // Automatische Mindestgröße eines Flex-Items (vereinfacht): min-content, begrenzt durch eine feste width und max-width
      const specified = s.width === 'px' ? s.widthPx : s.width === '100%' ? m.cont : Infinity;
      source = near(m.w, m.mc) ? (
        <>
          {autoIntro} Hier ist das die min-content-Größe ({fmt(m.mc)}px).
        </>
      ) : near(m.w, specified) ? (
        <>
          {autoIntro} Hier ist das die feste <code>width</code> ({fmt(specified)}px), weil sie kleiner ist als min-content (
          {fmt(m.mc)}px).
        </>
      ) : near(m.w, maxPx) ? (
        <>
          {autoIntro} Hier ist das min-content ({fmt(m.mc)}px), begrenzt durch <code>max-width</code> ({fmt(maxPx)}px).
        </>
      ) : (
        autoIntro
      );
    } else if (s.min === 'min-content') {
      source = (
        <>
          <code>min-width: min-content</code> ist {fmt(m.mc)}px.
        </>
      );
    } else {
      source = (
        <>
          <code>min-width</code> ist {s.minPx}px.
        </>
      );
    }
    step3 = (
      <>
        {source} Das ist mehr als {fmt(m.withMax)}px, also <strong>gewinnt min-width</strong>
        {maxApplied || (s.max !== 'none' && maxPx < m.w - 0.5) ? <>, auch gegen <code>max-width</code></> : null}:{' '}
        <strong>{fmt(m.w)}px</strong>.
      </>
    );
  } else if (s.min === 'auto') {
    step3 = isFlex ? (
      <>
        <code>min-width: auto</code> (automatische Mindestgröße) greift nicht
        {m.w >= m.mc - 0.5 ? <>, die Box ist ohnehin breiter als min-content ({fmt(m.mc)}px)</> : null}. Ergebnis:{' '}
        <strong>{fmt(m.w)}px</strong>.
      </>
    ) : (
      <>
        <code>min-width: auto</code> ist bei {isImg ? 'diesem Bild (display: block)' : 'einem Block'} 0. Ergebnis: <strong>{fmt(m.w)}px</strong>.
      </>
    );
  } else {
    step3 = (
      <>
        <code>min-width: {s.min === 'px' ? `${s.minPx}px` : s.min}</code> greift nicht, die Box ist nicht schmaler. Ergebnis:{' '}
        <strong>{fmt(m.w)}px</strong>.
      </>
    );
  }
  parts.push(<p key="min">3. {step3}</p>);

  // Folgen
  if (m.over > 0.5) {
    parts.push(
      <p key="over">
        Die Box ragt <strong>{fmt(m.over)}px</strong> über den Container hinaus.
        {isFlex && s.min === 'auto' && minApplied
          ? ' Das ist der klassische Flexbox-Bug: Das Item darf nicht unter seine automatische Mindestgröße schrumpfen. Setz min-width: 0.'
          : ''}
      </p>,
    );
  }
  if (m.inner > 1 && !isImg) {
    parts.push(
      <p key="inner">
        Das lange Wort ragt aus der Box heraus. Die Box hat die richtige Breite, aber der Text bricht nicht um. Abhilfe:{' '}
        <code>overflow-wrap: anywhere</code> oder <code>break-word</code>, oder Abschneiden mit <code>overflow: hidden</code> und{' '}
        <code>text-overflow: ellipsis</code>.
      </p>,
    );
  }
  if (!isImg && s.wrap !== 'normal') {
    parts.push(
      <p key="wrap">
        {s.wrap === 'anywhere' ? (
          <>
            <code>overflow-wrap: anywhere</code> zählt die neuen Umbruchstellen für min-content mit. Deshalb ist min-content jetzt so
            klein.
          </>
        ) : (
          <>
            <code>overflow-wrap: break-word</code> bricht das Wort im Layout um, zählt die Umbruchstellen aber nicht für min-content.
            min-content bleibt groß.
          </>
        )}
      </p>,
    );
  }
  return <>{parts}</>;
}
