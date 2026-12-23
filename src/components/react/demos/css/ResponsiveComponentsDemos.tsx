'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { ViewportPreview } from './ViewportPreview';

// Vier kleine Demos zur Lektion „Responsive Komponenten“. Breiten, Varianten und Einheiten misst der Browser in der Vorschau.

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d, useGrouping: false });
const near = (a: number, b: number, tol = 0.02) => Math.abs(a - b) <= tol;
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

/** Nur neu rendern, wenn sich ein Messwert geändert hat */
function useMeasured<T>(read: (doc: Document, win: Window) => T | null) {
  const [m, setM] = useState<T | null>(null);
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const next = win && read(doc, win);
      if (next) setM((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
    },
    [read],
  );
  return [m, onRender] as const;
}

/** Steht der Text rechts neben dem Bild? Die Geometrie entscheidet, nicht das CSS. */
function isBeside(card: Element) {
  const pic = card.querySelector('.card__media')!.getBoundingClientRect();
  const body = card.querySelector('.card__body')!.getBoundingClientRect();
  return body.left >= pic.right - 1 && body.top < pic.bottom - 1;
}

/* ---------- 1. Eine Karte, drei Plätze ---------- */

type Version = 'media' | 'container' | 'intrinsic';
type PageWidth = '700' | '1000' | '1440';

const SLOTS = ['Seitenleiste', 'Mitte', 'Hauptbereich'];

const PAGE_HTML = `<div class="page">
${SLOTS.map(
  () => `  <div class="slot">
    <article class="card">
      <div class="card__media"></div>
      <div class="card__body">
        <h3 class="card__title">Sitzsack</h3>
        <p class="card__text">Weich und waschbar.</p>
      </div>
    </article>
  </div>`,
).join('\n')}
</div>`;

const PAGE_CSS = `/* Seite: Hier passt die Media Query */
.page {
  display: grid;
  gap: 12px;
}
@media (width >= 760px) {
  .page {
    grid-template-columns:
      200px minmax(0, 2fr) minmax(0, 3fr);
  }
}`;

const CARD_CSS: Record<Version, string> = {
  media: `/* Karte: fragt das Fenster */
.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card__media {
  flex: 0 0 80px;
}
@media (width >= 760px) {
  .card {
    flex-direction: row;
  }
  .card__media {
    flex-basis: 120px;
  }
}`,
  container: `/* Karte: fragt ihren Platz */
.slot {
  container: slot / inline-size;
}
.card {
  --card-dir: column;
  --card-media: 80px;
  display: flex;
  flex-direction: var(--card-dir);
  gap: 12px;
}
.card__media {
  flex: 0 0 var(--card-media);
}
@container slot (width >= 420px) {
  .card {
    --card-dir: row;
    --card-media: 120px;
  }
}`,
  intrinsic: `/* Karte: bricht von selbst um */
.card {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.card__media {
  flex: 1 1 120px;
  min-height: 80px;
}
.card__body {
  flex: 999 1 260px;
}`,
};

// Nur zur Darstellung, steht nicht im gezeigten Code. Große Schrift, weil das Fenster verkleinert erscheint.
const PAGE_VISUAL = `:root{overflow:hidden}
.slot{min-width:0;outline:3px dashed #a58bb3;outline-offset:3px}
.card{padding:12px;border:1px solid #5b4a63;border-radius:10px;background:#f6f1f8}
.card__media{border-radius:6px;background:#8fc7f7}
.card__body{min-width:0;overflow-wrap:anywhere}
.card__title{margin:0;font-size:34px;line-height:1.15}
.card__text{margin:4px 0 0;font-size:26px;line-height:1.25}`;

function readPage(doc: Document, win: Window) {
  return Array.from(doc.querySelectorAll('.slot')).map((slot) => ({
    slot: parseFloat(win.getComputedStyle(slot).width),
    text: slot.querySelector('.card__body')!.getBoundingClientRect().width,
    beside: isBeside(slot.querySelector('.card')!),
  }));
}

export function CardSlotsDemo() {
  const [version, setVersion] = useState<Version>('media');
  const [width, setWidth] = useState<PageWidth>('1000');
  const [m, onRender] = useMeasured(readPage);
  const css = `${PAGE_CSS}\n\n${CARD_CSS[version]}`;

  let result: ReactNode = WAIT;
  if (m?.length === 3) {
    const beside = SLOTS.filter((_, i) => m[i].beside);
    const where = beside.length === 3 ? 'überall' : beside.length === 0 ? 'nirgends' : beside.join(', ');
    if (version === 'media')
      result = m[0].beside ? (
        <>
          Das Fenster ist breit, also steht der Text überall neben dem Bild. In der Seitenleiste bleiben ihm {fmt(m[0].text)} px.
        </>
      ) : (
        <>Das Fenster ist schmal, also stapelt jede Karte. Dabei ist jeder Platz {fmt(m[0].slot)} px breit.</>
      );
    else if (version === 'container') result = <>Jede Karte fragt ihren Platz. Ab 420 px steht der Text neben dem Bild. Gerade: {where}.</>;
    else result = <>Jede Karte bricht um, wenn innen keine 392 px frei sind. Gerade nebeneinander: {where}.</>;
  }

  return (
    <MiniPlayground
      title="Eine Karte, drei Plätze"
      task="Wo ist die Karte gequetscht, wo verschenkt sie Platz? Schalte dann um."
      onReset={() => {
        setVersion('media');
        setWidth('1000');
      }}
      controls={
        <>
          <Segmented
            label="Die Karte reagiert mit"
            value={version}
            options={[
              { value: 'media', label: '@media' },
              { value: 'container', label: '@container' },
              { value: 'intrinsic', label: 'Umbruch' },
            ]}
            onChange={setVersion}
          />
          <Segmented
            label="Breite des Fensters"
            value={width}
            options={[
              { value: '700', label: '700px' },
              { value: '1000', label: '1000px' },
              { value: '1440', label: '1440px' },
            ]}
            onChange={setWidth}
          />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m?.length === 3 && (
            <Facts
              items={SLOTS.map((name, i) => ({
                label: `${name}, ${fmt(m[i].slot)} px`,
                value: `${m[i].beside ? 'nebeneinander' : 'gestapelt'}, Text ${fmt(m[i].text)} px`,
              }))}
            />
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <ViewportPreview
        title="Vorschau: dieselbe Karte in Seitenleiste, Mitte und Hauptbereich"
        html={PAGE_HTML}
        css={`${PAGE_VISUAL}\n${css}`}
        width={Number(width)}
        maxHeight={170}
        label="Gestrichelt: der Platz jeder Karte"
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Wo sitzt der Container? ---------- */

type Where = 'inline' | 'size' | 'self';

const WHERE_HTML = `<div class="slot">
  <article class="card">
    <div class="card__media"></div>
    <div class="card__body">Sitzsack, weich und waschbar</div>
  </article>
</div>
<p class="next">Nächster Absatz</p>`;

const WHERE_VISUAL = `:root{overflow:hidden}
body{padding:12px}
.slot{max-width:100%;outline:2px dashed #a58bb3;outline-offset:2px}
.card{box-sizing:border-box;border:1px solid #5b4a63;border-radius:8px;background:#f6f1f8;font-size:15px;line-height:1.35}
.card__media{border-radius:5px;background:#8fc7f7}
.card__body{min-width:0}
.next{margin:12px 0 0;font-size:15px;font-weight:700;color:#a30c45}`;

function whereCss(where: Where, width: number) {
  const self = where === 'self';
  return `.slot {
  width: ${width}px;${self ? '' : `\n  container: slot / ${where === 'size' ? 'size' : 'inline-size'};`}
}
.card {${self ? '\n  container: card / inline-size;' : ''}
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
}
.card__media {
  flex: 0 0 44px;
}
@container ${self ? 'card' : 'slot'} (width >= 200px) {
  .card {
    flex-direction: row;
  }
}`;
}

function readWhere(doc: Document) {
  const slot = doc.querySelector('.slot');
  const card = doc.querySelector('.card');
  if (!slot || !card) return null;
  const r = slot.getBoundingClientRect();
  return { width: r.width, height: r.height, beside: isBeside(card) };
}

export function ContainerPlaceDemo() {
  const [where, setWhere] = useState<Where>('inline');
  const [width, setWidth] = useState(240);
  const [m, onRender] = useMeasured(readWhere);
  const css = whereCss(where, width);

  let result: ReactNode = WAIT;
  if (m) {
    if (where === 'self') result = 'Die Abfrage greift nie. Ein Element sucht seinen Container nur unter seinen Vorfahren.';
    else if (where === 'size') result = `Der Container ist ${fmt(m.height)} px hoch, denn die Höhe zählt ohne Inhalt. Die Karte ragt in den nächsten Absatz.`;
    else result = `Der Platz ist ${fmt(m.width)} px breit. Die Abfrage ${m.beside ? 'greift: Text neben dem Bild.' : 'greift nicht: Text unter dem Bild.'}`;
  }

  return (
    <MiniPlayground
      title="Zwei Fallen beim Container"
      task="Ab 200px soll der Text neben dem Bild stehen. Welche Einstellung geht schief?"
      onReset={() => {
        setWhere('inline');
        setWidth(240);
      }}
      controls={
        <>
          <Segmented
            label="Der Container ist"
            value={where}
            options={[
              { value: 'inline', label: 'Platz' },
              { value: 'size', label: 'Platz, size' },
              { value: 'self', label: 'die Karte' },
            ]}
            onChange={setWhere}
          />
          <Slider label="Breite des Platzes" value={width} min={140} max={260} step={10} unit="px" onChange={setWidth} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Karte in einem gestrichelten Platz, darunter ein Absatz" html={WHERE_HTML} css={`${WHERE_VISUAL}\n${css}`} minHeight={184} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 3. cqi und cqb ---------- */

type CType = 'normal' | 'inline-size' | 'size';

function readUnits(doc: Document, win: Window) {
  const slot = doc.querySelector('.slot');
  const title = doc.querySelector('.titel');
  const probe = doc.querySelector('.probe');
  if (!slot || !title || !probe) return null;
  // Der Messfühler rechnet Einheiten in Eigenschaften um, die das Layout nicht beeinflussen
  const p = win.getComputedStyle(probe);
  const r = slot.getBoundingClientRect();
  return {
    w: r.width / 100,
    h: r.height / 100,
    cqi: parseFloat(p.columnGap) / 100,
    cqb: parseFloat(p.rowGap) / 100,
    svw: parseFloat(p.textIndent) / 100,
    font: parseFloat(win.getComputedStyle(title).fontSize),
  };
}

export function ContainerUnitsDemo() {
  const [type, setType] = useState<CType>('inline-size');
  const [width, setWidth] = useState(200);
  const [m, onRender] = useMeasured(readUnits);
  const css = `.slot {
  width: ${width}px;
  height: 90px;
  container-type: ${type};
}
.titel {
  font-size: 20cqi;
}`;
  const visual = `:root{overflow:hidden}
body{padding:14px}
.slot{display:grid;place-items:center;max-width:100%;outline:2px dashed #a58bb3;outline-offset:2px;background:#f6f1f8}
.titel{margin:0;line-height:1.1;font-weight:700}
.probe{position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;column-gap:100cqi;row-gap:100cqb;text-indent:100svw}`;
  const inline = m && near(m.cqi, m.w) && !near(m.cqi, m.svw);
  const block = m && near(m.cqb, m.h);

  return (
    <MiniPlayground
      title="Worauf beziehen sich cqi und cqb?"
      task="Ändere die Breite. Nimm dann den Container weg (normal) und ändere sie noch einmal."
      onReset={() => {
        setType('inline-size');
        setWidth(200);
      }}
      controls={
        <>
          <Segmented
            label="container-type"
            value={type}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'inline-size', label: 'inline-size' },
              { value: 'size', label: 'size' },
            ]}
            onChange={setType}
          />
          <Slider label="Breite des Platzes" value={width} min={120} max={240} step={10} unit="px" onChange={setWidth} />
        </>
      }
      result={
        m
          ? inline
            ? `Der Titel ist ${fmt(m.font)} px groß und folgt dem Platz. ${block ? 'Mit size kennt cqb auch die Höhe.' : 'Für die Höhe gibt es keinen Container, also nimmt cqb das Fenster.'}`
            : `Kein Container: Der Titel bleibt bei ${fmt(m.font)} px, egal wie breit der Platz ist.`
          : WAIT
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Titel in einem gestrichelten Platz" html={'<div class="slot">\n  <p class="titel">Titel</p>\n  <i class="probe"></i>\n</div>'} css={`${visual}\n${css}`} minHeight={118} onRender={onRender} />
      <Facts
        items={[
          { label: '1cqi, 1 % der Breite', value: m ? `${fmt(m.cqi, 2)} px (${inline ? 'Platz' : 'Fenster'})` : '…' },
          { label: '1cqb, 1 % der Höhe', value: m ? `${fmt(m.cqb, 2)} px (${block ? 'Platz' : 'Fenster'})` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Navigation ---------- */

type NavVersion = 'query' | 'wrap';

const NAV_HTML = `<div class="nav-slot">
  <nav class="nav" aria-label="Beispiel">
    <strong class="nav__brand">Shop</strong>
    <span class="nav__toggle">☰ Menü</span>
    <ul class="nav__links"><li>Start</li><li>Kurse</li><li>Über uns</li><li>Kontakt</li></ul>
  </nav>
</div>`;

const NAV_CSS: Record<NavVersion, string> = {
  query: `.nav-slot {
  container: nav-slot / inline-size;
}
.nav {
  --nav-links: none;
  --nav-toggle: inline-block;
}
.nav__links {
  display: var(--nav-links);
}
.nav__toggle {
  display: var(--nav-toggle);
}
@container nav-slot (width >= 420px) {
  .nav {
    --nav-links: flex;
    --nav-toggle: none;
  }
}`,
  wrap: `.nav__links {
  display: flex;
  flex-wrap: wrap;
}
.nav__toggle {
  display: none;
}`,
};

const NAV_VISUAL = `:root{overflow:hidden}
body{padding:14px}
.nav-slot{outline:3px dashed #a58bb3;outline-offset:3px}
.nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:12px;border-radius:8px;background:#efe6f4;font-size:21px;line-height:1.4}
.nav__brand{margin-right:auto}
.nav__links{gap:4px 14px;margin:0;padding:0;list-style:none}
.nav__links li{white-space:nowrap;text-decoration:underline;text-underline-offset:3px}
.nav__toggle{padding:0 10px;border:2px solid #1e1226;border-radius:8px}`;

function readNav(doc: Document, win: Window) {
  const links = doc.querySelector('.nav__links');
  if (!links) return null;
  const shown = win.getComputedStyle(links).display !== 'none';
  return { shown, rows: shown ? new Set(Array.from(links.children, (li) => Math.round(li.getBoundingClientRect().top))).size : 0 };
}

export function NavSlotDemo() {
  const [version, setVersion] = useState<NavVersion>('wrap');
  const [width, setWidth] = useState(520);
  const [m, onRender] = useMeasured(readNav);
  const css = NAV_CSS[version];

  let result: ReactNode = WAIT;
  if (m) {
    if (!m.shown) result = 'Unter 420 px weichen die Links dem Menü-Button. Das Umschalten braucht eine Abfrage.';
    else if (version === 'query') result = 'Ab 420 px passen die Links. Der Menü-Button ist aus.';
    else
      result = `Die Links stehen in ${m.rows === 1 ? 'einer Zeile' : `${m.rows} Zeilen`}. Einen Menü-Button kann ein Umbruch nicht einblenden.`;
  }

  return (
    <MiniPlayground
      title="Umbrechen oder umschalten?"
      task="Mach den Platz schmal. Wechsle dann zur Container Query."
      onReset={() => {
        setVersion('wrap');
        setWidth(520);
      }}
      controls={
        <>
          <Slider label="Breite des Platzes" value={width} min={200} max={560} step={20} unit="px" onChange={setWidth} />
          <Segmented
            label="Die Navigation reagiert mit"
            value={version}
            options={[
              { value: 'wrap', label: 'flex-wrap' },
              { value: 'query', label: '@container' },
            ]}
            onChange={setVersion}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <ViewportPreview
        title="Vorschau: Navigation in einem gestrichelten Platz"
        html={NAV_HTML}
        css={`${NAV_VISUAL}\n.nav-slot{width:${width}px}\n${css}`}
        width={590}
        minHeight={160}
        label="Verkleinert gezeigt"
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
