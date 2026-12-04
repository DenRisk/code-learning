'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { CodeView } from '@/components/playground/CodeView';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/grid-aufgaben.css';

/* ------------------------------------------------------------------ Messhilfen */

interface Check {
  label: string;
  ok: boolean;
  /** Gemessene Werte in Worten */
  detail: string;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

/** Ein Wert in px mit einer Nachkommastelle, deutsch formatiert */
const px = (n: number) => `${(Math.round(n * 10) / 10).toString().replace('.', ',')}px`;
const near = (a: number, b: number, tol = 1) => Math.abs(a - b) <= tol;
const mid = (r: Box) => r.top + r.height / 2;
const midX = (r: Box) => r.left + r.width / 2;

/** Border-Box im Koordinatensystem des iframes */
function rect(el: Element): Box {
  const r = el.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
}

/** Content-Box: Border-Box minus Rahmen und Innenabstand. Immer getComputedStyle des iframes (anderes Fenster). */
function inner(el: Element, win: Window): Box {
  const r = rect(el);
  const cs = win.getComputedStyle(el);
  const n = (p: string) => parseFloat(cs.getPropertyValue(p)) || 0;
  const left = r.left + n('border-left-width') + n('padding-left');
  const right = r.right - n('border-right-width') - n('padding-right');
  const top = r.top + n('border-top-width') + n('padding-top');
  const bottom = r.bottom - n('border-bottom-width') - n('padding-bottom');
  return { left, right, top, bottom, width: right - left, height: bottom - top };
}

/** Rechteck um den Text eines Elements (nicht um seine Box) */
function textRect(el: Element, doc: Document): Box {
  const range = doc.createRange();
  range.selectNodeContents(el);
  const r = range.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
}

/** Elemente nach ihrer Oberkante in Reihen gruppieren */
function rows<T>(items: T[], top: (t: T) => number): T[][] {
  const out: { top: number; list: T[] }[] = [];
  for (const it of items) {
    const t = top(it);
    const row = out.find((r) => Math.abs(r.top - t) <= 1);
    if (row) row.list.push(it);
    else out.push({ top: t, list: [it] });
  }
  return out.sort((a, b) => a.top - b.top).map((r) => r.list);
}

/** Spurgrößen aus dem aufgelösten Wert von grid-template-columns/-rows (Liniennamen in [] werden übersprungen) */
function tracks(value: string): number[] {
  return value
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/)
    .map((t) => parseFloat(t))
    .filter((n) => !Number.isNaN(n));
}

/** Waagerechter Überlauf: im Element selbst und im ganzen Vorschau-Dokument */
function overflowX(doc: Document, el: Element): number {
  const root = doc.documentElement;
  return Math.max(el.scrollWidth - el.clientWidth, root.scrollWidth - root.clientWidth);
}

const all = (doc: Document, sel: string) => Array.from(doc.querySelectorAll(sel));
const one = (doc: Document, sel: string) => doc.querySelector(sel);
const range = (list: number[]) =>
  list.length === 0 ? 'keine' : Math.min(...list) === Math.max(...list) ? px(list[0]) : `${px(Math.min(...list))} bis ${px(Math.max(...list))}`;

/**
 * Misst bei einer bestimmten Breite des Vorschau-iframes. Das iframe ist sein eigener Viewport:
 * Media Queries und Prozentwerte darin folgen seiner Breite. Breite (und Höhe, damit nichts außerhalb
 * des Viewports liegt) werden nur für die Messung gesetzt und sofort zurückgestellt, im selben Task:
 * Der Browser malt den Zwischenzustand nie.
 */
type At = <T>(width: number, fn: () => T) => T;

function makeAt(doc: Document): At {
  return (width, fn) => {
    const frame = doc.defaultView?.frameElement as HTMLElement | null;
    if (!frame) return fn();
    const prevW = frame.style.width;
    const prevH = frame.style.height;
    frame.style.width = `${width}px`;
    frame.style.height = '2400px';
    // Layout der Lern-Seite erzwingen: Dabei bekommt das iframe seine neue Größe
    frame.getBoundingClientRect();
    try {
      return fn();
    } finally {
      frame.style.width = prevW;
      frame.style.height = prevH;
      frame.getBoundingClientRect();
    }
  };
}

/* ------------------------------------------------------------------ Aufgaben */

interface Task {
  label: string;
  /** Ziel in der Bedienspalte */
  goal: ReactNode;
  html: string;
  /** Fester Grundstil: Farben, Rahmen, Größen. Steht vor deinem CSS. */
  base: string;
  /** Startcode: ein typischer falscher Versuch */
  start: string;
  solution: string;
  /** Warum der Startcode scheitert */
  why: ReactNode;
  lesson: { href: string; text: string };
  minHeight: number;
  /** Bei welchen Breiten des Vorschau-iframes gemessen wird */
  widths: number[];
  measure: (doc: Document, win: Window, at: At) => Check[];
}

const COMMON = `*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; }`;

const TASKS = {
  layout: {
    label: '1. Seitenlayout mit Bereichen',
    goal: (
      <>
        Bei 900px: Kopf und Fuß über die ganze Breite, dazwischen Navigation links, Inhalt in der Mitte (breiteste Spalte),
        Seitenleiste rechts. Bei 320px: alles in einer Spalte, in der Reihenfolge des HTML. Nichts läuft waagerecht über.
      </>
    ),
    html: `<div class="page">
  <header class="head">Kopf</header>
  <nav class="nav" aria-label="Hauptmenü">Navigation</nav>
  <main class="main">Hauptinhalt: Hier steht der Artikel. Er bekommt den meisten Platz.</main>
  <aside class="side">Seitenleiste</aside>
  <footer class="foot">Fuß</footer>
</div>`,
    base: `.page > * {
  padding: 8px 10px;
  border-radius: 6px;
}
.head,
.foot {
  color: #fff;
  background: #4b3f52;
}
.nav,
.side {
  background: #e6f2fc;
}
.main {
  min-height: 120px;
  background: #f6f1f8;
}`,
    start: `.page {
  display: grid;
  grid-template-columns: 200px 1fr 200px;
  grid-template-areas:
    "head head head"
    "nav  main side"
    "foot foot foot";
  gap: 8px;
}
.head { grid-area: head; }
.nav  { grid-area: nav; }
.main { grid-area: main; }
.side { grid-area: side; }
.foot { grid-area: foot; }`,
    solution: `.page {
  display: grid;
  gap: 8px;
  grid-template-areas:
    "head"
    "nav"
    "main"
    "side"
    "foot";
}
@media (min-width: 40rem) {
  .page {
    grid-template-columns: 10rem minmax(0, 1fr) 10rem;
    grid-template-areas:
      "head head head"
      "nav  main side"
      "foot foot foot";
  }
}
.head { grid-area: head; }
.nav  { grid-area: nav; }
.main { grid-area: main; }
.side { grid-area: side; }
.foot { grid-area: foot; }`,
    why: (
      <>
        Das Template ist nur für breite Fenster gebaut. Bei 320px bleiben drei Spalten, und die beiden festen 200px-Spalten sind
        zusammen schon breiter als die Vorschau. Die Mitte hat mit <code>1fr</code> außerdem ein automatisches Minimum. Mobile first
        heißt: erst das einspaltige Template, die Media Query baut es für breite Fenster um. Die Items behalten ihre Namen.
      </>
    ),
    lesson: { href: '/css/grid-linien-bereiche/', text: 'grid-template-areas und responsiver Umbau' },
    minHeight: 280,
    widths: [900, 320],
    measure(doc, win, at) {
      const page = one(doc, '.page')!;
      const sel = ['.head', '.nav', '.main', '.side', '.foot'];
      const els = sel.map((s) => one(doc, s)!);
      const w = at(900, () => ({ c: inner(page, win), r: els.map(rect), over: overflowX(doc, page) }));
      const n = at(320, () => ({ c: inner(page, win), r: els.map(rect), over: overflowX(doc, page) }));
      const [h, nav, m, s, f] = w.r;
      const full = (b: Box) => near(b.left, w.c.left) && near(b.right, w.c.right);
      const midRow = near(nav.top, m.top) && near(m.top, s.top) && nav.right <= m.left + 0.5 && m.right <= s.left + 0.5;
      const oneCol = n.r.every((b) => near(b.left, n.c.left) && near(b.right, n.c.right));
      const inOrder = n.r.every((b, i) => i === 0 || b.top >= n.r[i - 1].bottom - 0.5);
      return [
        {
          label: '900px: Kopf und Fuß über die ganze Breite',
          ok: full(h) && full(f) && f.top >= Math.max(nav.bottom, m.bottom, s.bottom) - 0.5,
          detail: `Kopf ${px(h.width)}, Fuß ${px(f.width)} von ${px(w.c.width)}`,
        },
        {
          label: '900px: Navigation | Inhalt | Seitenleiste',
          ok: midRow,
          detail: `links ab: Navigation ${px(nav.left - w.c.left)}, Inhalt ${px(m.left - w.c.left)}, Seitenleiste ${px(s.left - w.c.left)}`,
        },
        {
          label: '900px: Inhalt ist die breiteste Spalte',
          ok: m.width > nav.width && m.width > s.width,
          detail: `Breiten: ${px(nav.width)}, ${px(m.width)}, ${px(s.width)}`,
        },
        {
          label: '320px: eine Spalte in HTML-Reihenfolge',
          ok: oneCol && inOrder,
          detail: oneCol
            ? inOrder
              ? 'alle fünf so breit wie die Seite, untereinander'
              : 'eine Spalte, aber nicht in HTML-Reihenfolge'
            : `Breiten: ${n.r.map((b) => px(b.width)).join(', ')} von ${px(n.c.width)}`,
        },
        { label: '900px: nichts läuft über', ok: w.over <= 0, detail: `Überlauf: ${px(Math.max(0, w.over))}` },
        { label: '320px: nichts läuft über', ok: n.over <= 0, detail: `Überlauf: ${px(Math.max(0, n.over))}` },
      ];
    },
  },

  cards: {
    label: '2. Kartenraster ohne Media Query',
    goal: (
      <>
        Die Karten sind mindestens 300px breit und alle gleich breit. Es stehen so viele nebeneinander, wie passen. Ist die Vorschau
        schmaler als 300px plus Rand, füllt eine Karte die Breite, ohne überzulaufen. Ohne <code>@media</code> und{' '}
        <code>@container</code>.
      </>
    ),
    html: `<div class="cards">
  <article class="card"><h3>Start</h3><p>Für den Einstieg.</p></article>
  <article class="card"><h3>Profi</h3><p>Mehr Projekte und mehr Speicher.</p></article>
  <article class="card"><h3>Team</h3><p>Für Gruppen.</p></article>
  <article class="card"><h3>Schule</h3><p>Für Klassen und Kurse.</p></article>
  <article class="card"><h3>Verein</h3><p>Für Ehrenamtliche.</p></article>
</div>`,
    base: `.card {
  padding: 12px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.card h3 {
  margin: 0 0 4px;
  font-size: 16px;
}
.card p {
  margin: 0;
  font-size: 14px;
}`,
    start: `.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}`,
    solution: `.cards {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}`,
    why: (
      <>
        Bei 900px passt alles. Bei 320px ist der Container nur 288px breit (16px Rand der Vorschau auf jeder Seite). Laut
        Spezifikation gibt es dann trotzdem eine Spur, und die wird nicht schmaler als ihr Minimum von 300px. Die Karte ragt heraus.{' '}
        <code>min(100%, 300px)</code> im Minimum ist nie breiter als der Container.
      </>
    ),
    lesson: { href: '/css/auto-fit-auto-fill/', text: 'auto-fit, auto-fill und Überlauf auf schmalen Bildschirmen' },
    minHeight: 200,
    widths: [900, 320],
    measure(doc, win, at) {
      const box = one(doc, '.cards')!;
      const cards = all(doc, '.card');
      const read = () => {
        const c = inner(box, win);
        const r = cards.map(rect);
        const rs = rows(r, (b) => b.top);
        return { c, r, cols: rs[0]?.length ?? 0, over: overflowX(doc, box) };
      };
      const w = at(900, read);
      const n = at(320, read);
      const wW = w.r.map((b) => b.width);
      const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
      const queries = sheet ? Array.from(sheet.cssRules).filter((r) => /^@(media|container)/i.test(r.cssText)).length : 0;
      return [
        {
          label: '900px: mehrere Spalten, jede Karte mind. 300px',
          ok: w.cols >= 2 && Math.min(...wW) >= 299.5,
          detail: `${w.cols} ${w.cols === 1 ? 'Spalte' : 'Spalten'}, Karten ${range(wW)}`,
        },
        {
          label: '900px: alle Karten gleich breit',
          ok: Math.max(...wW) - Math.min(...wW) <= 1,
          detail: `Unterschied: ${px(Math.max(...wW) - Math.min(...wW))}`,
        },
        {
          label: '320px: eine Spalte, Karte so breit wie der Container',
          ok: n.cols === 1 && n.r.every((b) => near(b.width, n.c.width)),
          detail: `${n.cols} ${n.cols === 1 ? 'Spalte' : 'Spalten'}, Karte ${px(n.r[0].width)}, Container ${px(n.c.width)}`,
        },
        { label: '900px: nichts läuft über', ok: w.over <= 0, detail: `Überlauf: ${px(Math.max(0, w.over))}` },
        { label: '320px: nichts läuft über', ok: n.over <= 0, detail: `Überlauf: ${px(Math.max(0, n.over))}` },
        {
          label: 'Ohne @media und @container',
          ok: queries === 0,
          detail: queries ? `${queries} Regel(n) mit @media oder @container gefunden` : 'keine gefunden',
        },
      ];
    },
  },

  blowout: {
    label: '3. Spalten gesprengt (1fr und langer Inhalt)',
    goal: (
      <>
        Drei gleich breite Spalten, bei 900px und bei 320px. Die lange URL bricht in ihrer Spalte um, der Code-Block scrollt in sich.
        Nichts ragt aus seiner Spalte oder aus dem Raster.
      </>
    ),
    html: `<div class="cols">
  <section class="col"><h3>Kurz</h3><p>Normaler Text mit kurzen Wörtern.</p></section>
  <section class="col"><h3>Link</h3><p>https://example.com/api/v2/benutzer/12345/einstellungen/benachrichtigungen</p></section>
  <section class="col"><h3>Code</h3><pre tabindex="0"><code>const result = await fetch(endpoint, { method: 'POST', body: JSON.stringify(payload) });</code></pre></section>
</div>`,
    base: `.col {
  padding: 10px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.col h3 {
  margin: 0 0 4px;
  font-size: 16px;
}
.col p {
  margin: 0;
}
.col pre {
  margin: 0;
  padding: 6px;
  overflow-x: auto; /* der Code-Block soll scrollen */
  background: #f6f1f8;
}`,
    start: `.cols {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}`,
    solution: `.cols {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.col {
  overflow-wrap: anywhere;
}`,
    why: (
      <>
        <code>1fr</code> heißt <code>minmax(auto, 1fr)</code>. Das <code>auto</code>-Minimum ist die Mindestbreite des Inhalts: die
        ganze URL (ein einziges „Wort“) und die ganze Code-Zeile. <code>overflow-x: auto</code> am <code>pre</code> hilft nicht,
        weil das <code>pre</code> kein Grid-Item ist. Die Spalte <code>.col</code> ist das Item, und ihr Inhalt zählt voll mit.
      </>
    ),
    lesson: { href: '/css/grid-fr-minmax/', text: 'Die 1fr-Falle in fr, minmax() und repeat()' },
    minHeight: 200,
    widths: [900, 320],
    measure(doc, win, at) {
      const box = one(doc, '.cols')!;
      const cols = all(doc, '.col');
      const read = () => {
        const r = cols.map(rect);
        const lefts = new Set(r.map((b) => Math.round(b.left)));
        const spill = cols.filter((c) => c.scrollWidth > c.clientWidth).length;
        return { r, lefts: lefts.size, spill, over: overflowX(doc, box) };
      };
      const out: Check[] = [];
      for (const width of [900, 320]) {
        const m = at(width, read);
        const ws = m.r.map((b) => b.width);
        out.push({
          label: `${width}px: drei gleich breite Spalten`,
          ok: m.lefts === 3 && Math.max(...ws) - Math.min(...ws) <= 1,
          detail: `Breiten: ${ws.map(px).join(', ')}`,
        });
        out.push({
          label: `${width}px: Inhalt bleibt in seiner Spalte`,
          ok: m.spill === 0,
          detail: m.spill ? `${m.spill} von 3 Spalten mit Überlauf (scrollWidth > clientWidth)` : 'kein Überlauf in den Spalten',
        });
        out.push({ label: `${width}px: Raster läuft nicht über`, ok: m.over <= 0, detail: `Überlauf: ${px(Math.max(0, m.over))}` });
      }
      const pre = one(doc, '.col pre')!;
      const scrolls = at(900, () => pre.scrollWidth > pre.clientWidth);
      out.push({
        label: 'Code-Block scrollt in sich (900px)',
        ok: scrolls && win.getComputedStyle(pre).overflowX !== 'visible',
        detail: `scrollWidth > clientWidth: ${scrolls ? 'ja' : 'nein'}`,
      });
      return out;
    },
  },

  fullbleed: {
    label: '4. Full-Bleed: Textspalte mit breitem Banner',
    goal: (
      <>
        Der Text steht in einer mittigen Spalte von höchstens 480px. Auf schmalen Bildschirmen hält er mindestens 16px Abstand zum
        gestrichelten Rahmen. Das Banner reicht bei jeder Breite von Rand zu Rand des Rahmens. Ohne Extra-Wrapper im HTML.
      </>
    ),
    html: `<div class="frame">
  <article class="post">
    <h2>Herbst in den Bergen</h2>
    <p>Die Tage werden kürzer, die Luft wird klarer. Wer früh startet, hat die Wege fast für sich allein.</p>
    <figure class="full"><div class="banner">Banner über die ganze Breite</div></figure>
    <p>Danach geht der Text in seiner schmalen Spalte weiter, damit die Zeilen gut lesbar bleiben.</p>
  </article>
</div>`,
    base: `.frame {
  outline: 2px dashed #8c7799;
}
.post h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
.post p {
  margin: 0 0 12px;
}
.full {
  margin: 0 0 12px;
}
.banner {
  padding: 28px 12px;
  text-align: center;
  color: #fff;
  background: linear-gradient(90deg, #1f4f8a, #c21366);
}`,
    start: `.post {
  max-width: 480px;
  margin-inline: auto;
}
.full {
  width: 100%;
}`,
    solution: `.post {
  display: grid;
  grid-template-columns:
    [full-start] minmax(16px, 1fr)
    [content-start] min(480px, 100% - 32px)
    [content-end] minmax(16px, 1fr)
    [full-end];
}
.post > * {
  grid-column: content;
}
.post > .full {
  grid-column: full;
}`,
    why: (
      <>
        <code>max-width</code> am Artikel begrenzt <em>alles</em> darin, auch das Banner. <code>width: 100%</code> bezieht sich auf
        den schon schmalen Artikel. Außerdem fehlt bei 320px der Abstand zum Rand. Mit benannten Linien wird der Artikel selbst zum
        Grid: Der Text liegt im Bereich <code>content</code>, das Banner im Bereich <code>full</code>. Beide Bereiche entstehen aus
        den Linien <code>content-start</code>/<code>content-end</code> und <code>full-start</code>/<code>full-end</code>.
      </>
    ),
    lesson: { href: '/css/grid-linien-bereiche/', text: 'Linien benennen in Grid Lines und Grid Areas' },
    minHeight: 280,
    widths: [900, 320],
    measure(doc, win, at) {
      const frame = one(doc, '.frame')!;
      const texts = all(doc, '.post > p, .post > h2');
      const full = one(doc, '.full')!;
      const read = () => ({ c: inner(frame, win), t: texts.map(rect), f: rect(full), over: overflowX(doc, frame) });
      const w = at(900, read);
      const n = at(320, read);
      const lGap = (m: typeof w) => Math.min(...m.t.map((b) => b.left - m.c.left));
      const rGap = (m: typeof w) => Math.min(...m.t.map((b) => m.c.right - b.right));
      const maxW = Math.max(...w.t.map((b) => b.width));
      const edge = (m: typeof w) => near(m.f.left, m.c.left) && near(m.f.right, m.c.right);
      return [
        {
          label: '900px: Text höchstens 480px breit und mittig',
          ok: maxW <= 480.5 && near(lGap(w), rGap(w)),
          detail: `Textbreite bis ${px(maxW)}, Abstand links ${px(lGap(w))}, rechts ${px(rGap(w))}`,
        },
        { label: '900px: Banner von Rand zu Rand', ok: edge(w), detail: `Banner ${px(w.f.width)} von ${px(w.c.width)}` },
        {
          label: '320px: Text mind. 16px vom Rand',
          ok: lGap(n) >= 15.5 && rGap(n) >= 15.5,
          detail: `Abstand links ${px(lGap(n))}, rechts ${px(rGap(n))}`,
        },
        { label: '320px: Banner von Rand zu Rand', ok: edge(n), detail: `Banner ${px(n.f.width)} von ${px(n.c.width)}` },
        {
          label: 'Nichts läuft über (900px und 320px)',
          ok: w.over <= 0 && n.over <= 0,
          detail: `Überlauf: ${px(Math.max(0, w.over))} und ${px(Math.max(0, n.over))}`,
        },
      ];
    },
  },

  hero: {
    label: '5. Hero: Text über dem Bild',
    goal: (
      <>
        Das Bild füllt den ganzen Hero. Der Text liegt unten auf dem Bild, über die ganze Breite, und ist sichtbar. Auch bei 320px,
        wo der Text höher ist als das Bild, ragt er nicht heraus und überdeckt nichts.
      </>
    ),
    html: `<section class="hero" aria-labelledby="hero-title">
  <div class="hero-img" role="img" aria-label="Farbverlauf als Platzhalter für ein Foto"></div>
  <div class="hero-text">
    <h2 id="hero-title">Wandern im Herbst</h2>
    <p>Zehn Touren für klare Tage: vom kurzen Rundweg am See bis zur langen Gratwanderung mit Hütte, Einkehr und Sonnenuntergang über dem Tal. Dazu Tipps für Kleidung, Proviant und die richtige Startzeit.</p>
  </div>
</section>
<p class="next">Hier beginnt der nächste Abschnitt.</p>`,
    base: `.hero-img {
  min-height: 140px;
  background: linear-gradient(160deg, #f0b35a, #c21366 60%, #1f4f8a);
}
.hero-text {
  padding: 12px 16px;
  color: #fff;
  background: rgb(30 18 38 / 0.82);
}
.hero-text h2 {
  margin: 0 0 4px;
  font-size: 20px;
}
.hero-text p {
  margin: 0;
}
.next {
  margin: 12px 0 0;
}`,
    start: `.hero {
  position: relative;
}
.hero-text {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}`,
    solution: `.hero {
  display: grid;
}
.hero-img,
.hero-text {
  grid-area: 1 / 1;
}
.hero-text {
  align-self: end;
}`,
    why: (
      <>
        <code>position: absolute</code> nimmt den Text aus dem Fluss. Der Hero ist dann nur so hoch wie das Bild (140px). Bei 900px
        passt das. Bei 320px ist der Text höher und wächst von unten nach oben über den Hero hinaus. Liegen Bild und Text in
        derselben Grid-Zelle, bestimmen beide die Höhe mit, und das Bild wird auf die ganze Zelle gestreckt.
      </>
    ),
    lesson: { href: '/css/grid-linien-bereiche/', text: 'Überlappen und z-index in Grid Lines und Grid Areas' },
    minHeight: 300,
    widths: [900, 320],
    measure(doc, win, at) {
      const hero = one(doc, '.hero')!;
      const img = one(doc, '.hero-img')!;
      const txt = one(doc, '.hero-text')!;
      const next = one(doc, '.next')!;
      const read = () => {
        const t = rect(txt);
        const hit = doc.elementFromPoint(midX(t), mid(t));
        // Unterkante des Textinhalts (letzter Absatz plus Innenabstand): Ein gestreckter Textblock hat seinen Text oben
        const last = txt.lastElementChild ?? txt;
        const textBottom = rect(last).bottom + (parseFloat(win.getComputedStyle(txt).paddingBottom) || 0);
        return { h: rect(hero), i: rect(img), t, textBottom, n: rect(next), visible: !!hit && !!hit.closest('.hero-text') };
      };
      const out: Check[] = [];
      for (const width of [900, 320]) {
        const m = at(width, read);
        out.push({
          label: `${width}px: Bild füllt den Hero`,
          ok: near(m.i.top, m.h.top) && near(m.i.bottom, m.h.bottom) && near(m.i.width, m.h.width),
          detail: `Bild ${px(m.i.width)} × ${px(m.i.height)}, Hero ${px(m.h.width)} × ${px(m.h.height)}`,
        });
        out.push({
          label: `${width}px: Text unten auf dem Bild, ragt nicht heraus`,
          ok:
            near(m.t.bottom, m.i.bottom) &&
            near(m.textBottom, m.i.bottom, 1.5) &&
            near(m.t.left, m.i.left) &&
            near(m.t.right, m.i.right) &&
            m.t.top >= m.i.top - 0.5,
          detail: `Oberkante Text − Oberkante Bild: ${px(m.t.top - m.i.top)}, Textende ${px(m.i.bottom - m.textBottom)} über der Bildunterkante`,
        });
        out.push({
          label: `${width}px: Text sichtbar, nächster Abschnitt frei`,
          ok: m.visible && m.n.top >= m.h.bottom - 0.5 && m.t.bottom <= m.n.top + 0.5,
          detail: `${m.visible ? 'Text liegt oben' : 'Text ist verdeckt'}, Abstand Hero → Abschnitt ${px(m.n.top - m.h.bottom)}`,
        });
      }
      return out;
    },
  },

  form: {
    label: '6. Formular: Labels und Felder in zwei Spalten',
    goal: (
      <>
        Labels in einer Spalte, die genau so breit ist wie das längste Label. Die Felder füllen den Rest. Jedes Label steht senkrecht
        mittig neben seinem Feld. Der Button steht unter den Feldern (nicht unter den Labels) und ist nur so breit wie sein Text.
      </>
    ),
    html: `<form class="form" action="#" aria-label="Kontakt">
  <label for="gtk-name">Name</label>
  <input id="gtk-name" type="text" autocomplete="name">
  <label for="gtk-mail">E-Mail-Adresse</label>
  <input id="gtk-mail" type="email" autocomplete="email">
  <label for="gtk-tel">Telefon</label>
  <input id="gtk-tel" type="tel" autocomplete="tel">
  <button type="button">Speichern</button>
</form>`,
    base: `.form input {
  padding: 8px;
  border: 1px solid #8c7799;
  border-radius: 6px;
}
.form button {
  padding: 6px 14px;
  border: 0;
  border-radius: 6px;
  color: #fff;
  background: #1f4f8a;
}`,
    start: `.form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 12px;
}`,
    solution: `.form {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 8px 12px;
  align-items: center;
}
.form button {
  grid-column: 2;
  justify-self: start;
}`,
    why: (
      <>
        <code>1fr 1fr</code> teilt den Platz hälftig, die Label-Spalte ist viel breiter als nötig. Der Button wird automatisch in die
        nächste freie Zelle gesetzt, und die liegt in der Label-Spalte. Und weil Grid-Items standardmäßig gestreckt werden, ist jedes
        Label so hoch wie sein Feld, der Text steht oben in der Box statt mittig.
      </>
    ),
    lesson: { href: '/css/intrinsische-groessen/', text: 'max-content in Intrinsische Größen' },
    minHeight: 170,
    widths: [900, 320],
    measure(doc, win, at) {
      const form = one(doc, '.form')!;
      const labels = all(doc, '.form label');
      const inputs = all(doc, '.form input');
      const btn = one(doc, '.form button')!;
      const read = () => ({
        c: inner(form, win),
        col0: tracks(win.getComputedStyle(form).gridTemplateColumns)[0] ?? 0,
        lt: labels.map((l) => textRect(l, doc)),
        lr: labels.map(rect),
        ir: inputs.map(rect),
        b: rect(btn),
        over: overflowX(doc, form),
      });
      const w = at(900, read);
      const n = at(320, read);
      const longest = (m: typeof w) => Math.max(...m.lt.map((b) => b.width));
      const colOk = (m: typeof w) => Math.abs(m.col0 - longest(m)) <= 1.5;
      const fieldsLeft = w.ir.map((b) => b.left);
      const fieldsOk =
        Math.max(...fieldsLeft) - Math.min(...fieldsLeft) <= 0.5 &&
        w.ir.every((b) => near(b.right, w.c.right)) &&
        Math.min(...fieldsLeft) >= Math.max(...w.lr.map((b) => b.right)) - 0.5;
      const offsets = w.lt.map((t, i) => mid(t) - mid(w.ir[i]));
      return [
        {
          label: '900px: Label-Spalte so breit wie das längste Label',
          ok: colOk(w),
          detail: `erste Spalte ${px(w.col0)}, längstes Label ${px(longest(w))}`,
        },
        {
          label: '900px: Felder in einer Spalte bis zum Rand',
          ok: fieldsOk,
          detail: `Felder ab ${range(fieldsLeft.map((l) => l - w.c.left))}, Abstand zum rechten Rand ${range(w.ir.map((b) => w.c.right - b.right))}`,
        },
        {
          label: '900px: Label-Text mittig neben dem Feld',
          ok: offsets.every((d) => Math.abs(d) <= 1.5),
          detail: `Versatz Textmitte − Feldmitte: ${offsets.map(px).join(', ')}`,
        },
        {
          label: '900px: Button unter den Feldern, nicht gestreckt',
          ok: near(w.b.left, w.ir[0].left) && w.b.width < w.ir[0].width - 1,
          detail: `Button ab ${px(w.b.left - w.c.left)} (Felder ab ${px(w.ir[0].left - w.c.left)}), Breite ${px(w.b.width)}`,
        },
        {
          label: '320px: Label-Spalte passt, nichts läuft über',
          ok: colOk(n) && n.over <= 0,
          detail: `erste Spalte ${px(n.col0)}, Überlauf ${px(Math.max(0, n.over))}`,
        },
      ];
    },
  },

  dashboard: {
    label: '7. Dashboard mit breiten und hohen Kacheln',
    goal: (
      <>
        Bei 900px: vier Spalten. Die breiten Kacheln belegen zwei Spalten, die hohe zwei Zeilen, und es bleiben keine Löcher. Bei
        320px: eine einzige Spalte, jede Kachel so breit wie das Dashboard. Nichts läuft über.
      </>
    ),
    html: `<div class="dash">
  <section class="tile tall">Umsatz</section>
  <section class="tile wide">Besucher pro Tag</section>
  <section class="tile">Fehler</section>
  <section class="tile">Tickets</section>
  <section class="tile">Ladezeit</section>
  <section class="tile">Abos</section>
  <section class="tile wide">Letzte Bestellungen</section>
  <section class="tile wide">Lagerbestand</section>
</div>`,
    base: `.tile {
  min-height: 64px;
  padding: 8px 10px;
  border-radius: 8px;
  font-weight: 600;
  background: #e6f2fc;
}
.tall {
  background: #fde7c8;
}
.wide {
  background: #d4f0cf;
}`,
    start: `.dash {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}
.wide { grid-column: span 2; }
.tall { grid-row: span 2; }`,
    solution: `.dash {
  display: grid;
  gap: 12px;
}
@media (min-width: 40rem) {
  .dash {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .wide { grid-column: span 2; }
  .tall { grid-row: span 2; }
}`,
    why: (
      <>
        Bei 900px passen vier Spalten zu 180px, alles stimmt. Bei 320px passt nur eine Spalte. <code>span 2</code> verlangt aber
        zwei: Laut Spezifikation fügt der Browser dann eine implizite Spalte an. Das Raster hat zwei ungleiche Spalten, die schmalen
        Kacheln stehen nur in der ersten. Die Spans gehören deshalb in die Media Query (oder eine Container Query).
      </>
    ),
    lesson: { href: '/css/grid-auto-flow-ausrichtung/', text: 'Implizite Spuren in grid-auto-flow und Ausrichtung' },
    minHeight: 260,
    widths: [900, 320],
    measure(doc, win, at) {
      const dash = one(doc, '.dash')!;
      const tiles = all(doc, '.tile');
      const read = () => {
        const cs = win.getComputedStyle(dash);
        return {
          c: inner(dash, win),
          cols: tracks(cs.gridTemplateColumns),
          rowsT: tracks(cs.gridTemplateRows),
          cg: parseFloat(cs.columnGap) || 0,
          rg: parseFloat(cs.rowGap) || 0,
          r: tiles.map(rect),
          wide: all(doc, '.wide').map(rect),
          tall: rect(one(doc, '.tall')!),
          over: overflowX(doc, dash),
        };
      };
      const w = at(900, read);
      const n = at(320, read);
      const colW = w.cols.length ? w.cols.reduce((a, b) => a + b, 0) / w.cols.length : 0;
      const wideOk = w.wide.every((b) => near(b.width, 2 * colW + w.cg, 1.5));
      // Zeilen-Starts aus den Spuren berechnen und die hohe Kachel einer Zeile zuordnen
      let y = w.c.top;
      const starts = w.rowsT.map((h) => {
        const s = y;
        y += h + w.rg;
        return s;
      });
      const ri = starts.findIndex((s) => near(s, w.tall.top, 1.5));
      const tallOk = ri >= 0 && ri + 1 < w.rowsT.length && near(w.tall.height, w.rowsT[ri] + w.rg + w.rowsT[ri + 1], 1.5);
      // Keine Löcher: Fläche aller Kacheln (mit je einem Gap) = Fläche des Rasters (mit einem Gap)
      const gridW = w.cols.reduce((a, b) => a + b, 0) + w.cg * (w.cols.length - 1);
      const gridH = w.rowsT.reduce((a, b) => a + b, 0) + w.rg * (w.rowsT.length - 1);
      const tilesArea = w.r.reduce((a, b) => a + (b.width + w.cg) * (b.height + w.rg), 0);
      const gridArea = (gridW + w.cg) * (gridH + w.rg);
      const holes = gridArea > 0 ? 1 - tilesArea / gridArea : 1;
      return [
        {
          label: '900px: vier Spalten',
          ok: w.cols.length === 4,
          detail: `Spuren: ${w.cols.map(px).join(', ') || 'keine'}`,
        },
        {
          label: '900px: breit = 2 Spalten, hoch = 2 Zeilen',
          ok: wideOk && tallOk,
          detail: `breite Kacheln ${range(w.wide.map((b) => b.width))} (2 Spalten: ${px(2 * colW + w.cg)}), hohe ${px(w.tall.height)}`,
        },
        {
          label: '900px: keine Löcher',
          ok: Math.abs(holes) <= 0.005,
          detail: `${w.cols.length} × ${w.rowsT.length} Zellen, ${Math.round(Math.max(0, holes) * 100)} % der Fläche leer`,
        },
        {
          label: '320px: eine Spalte, jede Kachel volle Breite',
          ok: n.cols.length === 1 && n.r.every((b) => near(b.width, n.c.width)),
          detail: `Spuren: ${n.cols.map(px).join(', ') || 'keine'}, Kacheln ${range(n.r.map((b) => b.width))}`,
        },
        {
          label: 'Nichts läuft über (900px und 320px)',
          ok: w.over <= 0 && n.over <= 0,
          detail: `Überlauf: ${px(Math.max(0, w.over))} und ${px(Math.max(0, n.over))}`,
        },
      ];
    },
  },

  center: {
    label: '8. Zwei Elemente gemeinsam zentrieren',
    goal: (
      <>
        Ladekreis und Text stehen als Gruppe in der Mitte der Bühne: waagerecht mittig, direkt untereinander mit 8px Abstand, und die
        Gruppe senkrecht mittig. Der Ladekreis bleibt 32 × 32 px groß.
      </>
    ),
    html: `<div class="stage">
  <div class="spinner" aria-hidden="true"></div>
  <p class="msg">Lädt …</p>
</div>`,
    base: `.stage {
  height: 220px;
  border: 2px dashed #8c7799;
}
.spinner {
  width: 32px;
  height: 32px;
  border: 4px solid #d9cfe0;
  border-top-color: #1f4f8a;
  border-radius: 50%;
}
.msg {
  margin: 0;
}`,
    start: `.stage {
  display: grid;
  place-items: center;
  gap: 8px;
}`,
    solution: `.stage {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 8px;
}`,
    why: (
      <>
        <code>place-items: center</code> zentriert jedes Item <em>in seinem eigenen Bereich</em>. Zwei Items ergeben zwei implizite
        Zeilen mit Höhe <code>auto</code>, und weil <code>align-content</code> auf <code>normal</code> steht, verteilt der Browser
        die ganze Höhe auf diese Zeilen. Jedes Item sitzt mittig in seiner halben Bühne, die Gruppe fällt auseinander. Gesucht ist
        die Ausrichtung der <em>Spuren</em>: <code>align-content</code>.
      </>
    ),
    lesson: { href: '/css/grid-auto-flow-ausrichtung/', text: 'Zwei Ebenen der Ausrichtung' },
    minHeight: 260,
    widths: [900],
    measure(doc, win, at) {
      const stage = one(doc, '.stage')!;
      return at(900, () => {
        const c = inner(stage, win);
        const sp = rect(one(doc, '.spinner')!);
        const msgEl = one(doc, '.msg')!;
        const m = rect(msgEl);
        const mt = textRect(msgEl, doc);
        const gap = m.top - sp.bottom;
        const top = sp.top - c.top;
        const bottom = c.bottom - m.bottom;
        return [
          {
            label: 'Beide waagerecht mittig',
            ok: near(midX(sp), midX(c)) && near(midX(mt), midX(c)),
            detail: `Versatz zur Mitte: Ladekreis ${px(midX(sp) - midX(c))}, Text ${px(midX(mt) - midX(c))}`,
          },
          { label: 'Direkt untereinander, 8px Abstand', ok: near(gap, 8, 1), detail: `Abstand Ladekreis → Text: ${px(gap)}` },
          { label: 'Gruppe senkrecht mittig', ok: near(top, bottom, 1), detail: `oben ${px(top)}, unten ${px(bottom)}` },
          {
            label: 'Ladekreis bleibt 32 × 32 px',
            ok: near(sp.width, 32, 0.5) && near(sp.height, 32, 0.5),
            detail: `gemessen: ${px(sp.width)} × ${px(sp.height)}`,
          },
        ];
      });
    },
  },

  sticky: {
    label: '9. Sticky-Seitenleiste im Grid',
    goal: (
      <>
        Das Inhaltsverzeichnis steht rechts neben dem Text. Scrollst du im gestrichelten Bereich, bleibt es oben kleben. Die Seite misst
        das, indem sie den Bereich kurz um 200px scrollt und wieder zurückstellt.
      </>
    ),
    html: `<div class="scroller" tabindex="0" role="region" aria-label="Artikel, scrollbar">
  <div class="layout">
    <article class="content">
      <h2>Artikel</h2>
      <p>Abschnitt 1: Ein paar Sätze Text, damit der Artikel lang wird.</p>
      <p>Abschnitt 2: Noch mehr Text, damit es etwas zu scrollen gibt.</p>
      <p>Abschnitt 3: Die Seitenleiste soll dabei sichtbar bleiben.</p>
      <p>Abschnitt 4: Genau dafür gibt es position: sticky.</p>
      <p>Abschnitt 5: Im Grid gibt es dabei eine Falle.</p>
      <p>Abschnitt 6: Sie hat mit der Höhe des Items zu tun.</p>
      <p>Abschnitt 7: Grid-Items werden standardmäßig gestreckt.</p>
      <p>Abschnitt 8: Dann ist die Leiste so hoch wie der Artikel.</p>
      <p>Abschnitt 9: Und ein Sticky-Element braucht Platz zum Wandern.</p>
      <p>Abschnitt 10: Den bekommt es mit align-self.</p>
      <p>Abschnitt 11: Fast geschafft.</p>
      <p>Abschnitt 12: Ende des Artikels.</p>
    </article>
    <aside class="toc" aria-label="Inhalt">
      <p class="toc-title">Inhalt</p>
      <p>Abschnitt 1</p>
      <p>Abschnitt 7</p>
      <p>Abschnitt 12</p>
    </aside>
  </div>
</div>`,
    base: `.scroller {
  height: 240px;
  overflow-y: auto;
  border: 2px dashed #8c7799;
}
.layout {
  padding: 8px;
}
.content h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
.content p {
  margin: 0 0 12px;
}
.toc {
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 14px;
  background: #e6f2fc;
}
.toc p {
  margin: 0 0 4px;
}
.toc .toc-title {
  font-weight: 700;
}`,
    start: `.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 10rem;
  gap: 16px;
}
.toc {
  position: sticky;
  top: 0;
}`,
    solution: `.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 10rem;
  gap: 16px;
}
.toc {
  position: sticky;
  top: 0;
  align-self: start;
}`,
    why: (
      <>
        Die Regeln für <code>sticky</code> sind richtig. Aber Grid-Items werden standardmäßig auf die Höhe ihres Bereichs gestreckt.
        Die Seitenleiste ist so hoch wie der ganze Artikel. Ein Sticky-Element bewegt sich nur innerhalb seines Containing Blocks, und
        darin ist kein Platz mehr frei: Es gibt nichts zu kleben. <code>align-self: start</code> macht die Leiste so hoch wie ihren
        Inhalt.
      </>
    ),
    lesson: { href: '/css/sticky/', text: 'position: sticky, Typische Einsätze' },
    minHeight: 290,
    widths: [900],
    measure(doc, win, at) {
      const sc = one(doc, '.scroller')!;
      const toc = one(doc, '.toc')!;
      const content = one(doc, '.content')!;
      return at(900, () => {
        const prev = sc.scrollTop;
        sc.scrollTop = 0;
        const t0 = rect(toc);
        const c0 = rect(content);
        sc.scrollTop = 200;
        const scrolled = sc.scrollTop;
        const port = inner(sc, win);
        // Scrollport = Padding-Box: Oberkante des Bereichs plus oberer Rahmen
        const portTop = rect(sc).top + (parseFloat(win.getComputedStyle(sc).borderTopWidth) || 0);
        const t1 = rect(toc);
        sc.scrollTop = prev;
        const inset = parseFloat(win.getComputedStyle(toc).top);
        const want = portTop + (Number.isNaN(inset) ? 0 : inset);
        return [
          {
            label: 'Inhaltsverzeichnis rechts neben dem Text',
            ok: t0.left >= c0.right - 0.5 && t0.right <= port.right + 0.5 && t0.top < c0.bottom,
            detail: `Abstand Text → Leiste ${px(t0.left - c0.right)}`,
          },
          {
            label: 'Leiste so hoch wie ihr Inhalt',
            ok: t0.height < c0.height - 1,
            detail: `Leiste ${px(t0.height)}, Artikel ${px(c0.height)}`,
          },
          {
            label: 'Klebt beim Scrollen oben',
            ok: scrolled > 100 && near(t1.top, want, 1),
            detail: `nach ${px(scrolled)} Scrollen: Leiste ${px(t1.top - portTop)} unter der Oberkante (Ziel: ${px(want - portTop)})`,
          },
        ];
      });
    },
  },
} satisfies Record<string, Task>;

type TaskKey = keyof typeof TASKS;
const TASK_KEYS = Object.keys(TASKS) as TaskKey[];
const startMap = () => Object.fromEntries(TASK_KEYS.map((k) => [k, TASKS[k].start])) as Record<TaskKey, string>;

/* ------------------------------------------------------------------ Eingabe absichern */

const MAX_LEN = 4000;

/**
 * Dein CSS landet nur als Text im <style> des Vorschau-iframes (ohne Skripte). Zusätzlich:
 * - „</style“ wird entfernt, damit nichts aus dem Element ausbrechen könnte, falls es je als HTML eingefügt würde.
 * - Backslashes werden entfernt (CSS-Escapes könnten die Sperren unten umgehen).
 * - url(), image-set() und @import werden unschädlich gemacht: Die Vorschau lädt keine Dateien von außen.
 */
function sanitize(raw: string): { css: string; notes: string[] } {
  const notes: string[] = [];
  let css = raw;
  if (css.length > MAX_LEN) {
    css = css.slice(0, MAX_LEN);
    notes.push(`Nur die ersten ${MAX_LEN} Zeichen werden verwendet.`);
  }
  // Wiederholen, bis nichts mehr passt: „</st</styleyle“ ergibt nach einem Durchgang wieder „</style“
  let prev = '';
  while (prev !== css) {
    prev = css;
    css = css.replace(/<\/style/gi, '');
  }
  if (/<\/style/i.test(raw)) notes.push('„</style“ wird entfernt.');
  if (css.includes('\\')) {
    css = css.replace(/\\/g, '');
    notes.push('Backslashes werden entfernt.');
  }
  const blocked = css.replace(/(?:-webkit-)?(?:url|image-set|src)\s*\(/gi, 'gesperrt(').replace(/@import/gi, '@gesperrt');
  if (blocked !== css) notes.push('url(), image-set() und @import sind hier gesperrt: Die Vorschau lädt nichts von außen.');
  return { css: blocked, notes };
}

/* ------------------------------------------------------------------ Playground */

interface Measured {
  key: string;
  checks: Check[];
}

type View = '900' | '320';

// Klicks auf Links in der Vorschau nicht ausführen: Das iframe dürfte sich sonst selbst navigieren
const guarded = new WeakSet<Document>();

export default function GridTaskPlayground() {
  const [task, setTask] = useState<TaskKey>('layout');
  const [cssMap, setCssMap] = useState<Record<TaskKey, string>>(startMap);
  const [view, setView] = useState<View>('900');
  const [measured, setMeasured] = useState<Measured | null>(null);
  const editorId = useId();
  const docRef = useRef<Document | null>(null);

  const t: Task = TASKS[task];
  const userCss = cssMap[task];
  const { css: safeCss, notes } = sanitize(userCss);
  const fullCss = `${COMMON}\n${t.base}\n/* dein CSS */\n${safeCss}`;
  const key = `${task}|${fullCss}`;
  const m = measured?.key === key ? measured : null;

  const measure = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!guarded.has(doc)) {
        guarded.add(doc);
        doc.addEventListener('click', (e) => {
          const target = e.target as Element | null;
          if (target && target.nodeType === 1 && target.closest('a[href]')) e.preventDefault();
        });
      }
      const win = doc.defaultView;
      // Gehört das DOM im iframe schon zur gewählten Aufgabe?
      if (!win || !doc.getElementById('pg-css') || doc.getElementById('pg-css')!.textContent !== fullCss) return;
      let checks: Check[];
      try {
        checks = t.measure(doc, win, makeAt(doc));
      } catch {
        return;
      }
      setMeasured((prev) =>
        prev && prev.key === key && JSON.stringify(prev.checks) === JSON.stringify(checks) ? prev : { key, checks },
      );
    },
    [fullCss, key, t],
  );

  // Fenster- oder Vorschaubreite ändert sich: neu messen (der ResizeObserver der Vorschau feuert nicht immer nach dem neuen Layout)
  useEffect(() => {
    let timer = 0;
    const again = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => docRef.current && measure(docRef.current), 120);
    };
    again();
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('resize', again);
      window.clearTimeout(timer);
    };
  }, [measure, view]);

  // Auf schmalen Bildschirmen zuerst die 320px-Ansicht zeigen (die 900px-Ansicht bleibt per Umschalter erreichbar)
  useEffect(() => {
    if (window.matchMedia('(max-width: 40rem)').matches) setView('320');
  }, []);

  const setCss = (v: string) => setCssMap((p) => ({ ...p, [task]: v }));
  const done = m ? m.checks.filter((c) => c.ok).length : 0;
  const allOk = !!m && done === m.checks.length;
  const isSolution = userCss.trim() === t.solution.trim();
  const isStart = userCss.trim() === t.start.trim();

  const checklist = (
    <div className="gtk-checks">
      <h4 className="gtk-checks-title">
        Ziel erreicht? (gemessen in der Vorschau bei {t.widths.map((w) => `${w}px`).join(' und ')} Breite)
      </h4>
      {m ? (
        <>
          <ul className="gtk-list">
            {m.checks.map((c) => (
              <li key={c.label} className={c.ok ? 'gtk-item gtk-ok' : 'gtk-item gtk-bad'}>
                <span className="gtk-mark" aria-hidden="true">
                  {c.ok ? '✓' : '✗'}
                </span>
                <span>
                  <span className="gtk-label">
                    {c.label}
                    <span className="gtk-sr">{c.ok ? ': erfüllt' : ': nicht erfüllt'}</span>
                  </span>
                  <span className="gtk-detail">{c.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className={allOk ? 'gtk-summary gtk-summary-ok' : 'gtk-summary'} role="status">
            {allOk ? 'Alle Bedingungen sind erfüllt.' : `Noch offen: ${m.checks.length - done} von ${m.checks.length} Bedingungen.`}
          </p>
        </>
      ) : (
        <p className="gtk-summary">Wird gemessen …</p>
      )}
    </div>
  );

  return (
    <Playground
      title="Löse die Aufgabe"
      task={
        <p>
          Wähle eine Aufgabe und ändere das CSS. Der Startcode ist jeweils ein typischer falscher Versuch. Die Seite misst nach jeder
          Änderung im Vorschau-iframe nach (<code>getBoundingClientRect</code>, <code>getComputedStyle</code>,{' '}
          <code>scrollWidth</code>). Bei responsiven Aufgaben stellt sie das iframe dafür kurz auf 900px und auf 320px Breite. Es gibt
          keine Punkte, und oft führen mehrere Wege zum Ziel.
        </p>
      }
      onReset={() => {
        setTask('layout');
        setView(window.matchMedia('(max-width: 40rem)').matches ? '320' : '900');
        setCssMap(startMap());
      }}
      controls={
        <>
          <Select
            label="Aufgabe"
            value={task}
            options={TASK_KEYS.map((k) => ({ value: k, label: TASKS[k].label }))}
            onChange={setTask}
          />
          <div className="gtk-goal">
            <p className="gtk-goal-title">Ziel</p>
            <p>{t.goal}</p>
          </div>
          <Segmented<View>
            label="Vorschau anzeigen mit"
            value={view}
            options={[
              { value: '900', label: '900px' },
              { value: '320', label: '320px' },
            ]}
            onChange={setView}
          />
          <div className="gtk-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setCss(t.start)} disabled={isStart}>
              Startcode
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setCss(t.solution)} disabled={isSolution}>
              Musterlösung einsetzen
            </button>
          </div>
          <p className="gtk-lesson">
            Hintergrund: <Link href={t.lesson.href}>{t.lesson.text}</Link>
          </p>
          <details className="gtk-solution">
            <summary>Musterlösung ansehen</summary>
            <CodeView code={t.solution} lang="css" label="Musterlösung" />
          </details>
        </>
      }
      previewLabel="Editor und Vorschau"
      preview={
        <>
          <div className="gtk-field">
            <label htmlFor={editorId} className="gtk-editor-label">
              Dein CSS (nur CSS, wirkt nur in der Vorschau)
            </label>
            <textarea
              id={editorId}
              className="gtk-editor"
              value={userCss}
              rows={Math.min(18, Math.max(7, userCss.split('\n').length + 1))}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-describedby={notes.length ? `${editorId}-notes` : undefined}
              onChange={(e) => setCss(e.target.value)}
            />
            {notes.length > 0 && (
              <p id={`${editorId}-notes`} className="gtk-notes">
                {notes.join(' ')}
              </p>
            )}
          </div>
          <div
            className="gtk-viewport"
            tabIndex={0}
            role="region"
            aria-label={`Vorschau, ${view}px breit, bei Bedarf waagerecht scrollbar`}
          >
            <div className="gtk-viewport-inner" style={{ width: `${view}px` }}>
              <LivePreview title={`Vorschau: ${t.label}`} html={t.html} css={fullCss} minHeight={t.minHeight} onRender={measure} />
            </div>
          </div>
        </>
      }
      aside={checklist}
      result={
        allOk ? (
          isSolution ? (
            <p>Das ist die Musterlösung. Probier eine Variante: Funktioniert sie auch, misst die Seite das genauso.</p>
          ) : (
            <p>
              Geschafft. Vergleiche deinen Weg mit der Musterlösung: Oft gibt es zwei gleichwertige Lösungen, z.B.{' '}
              <code>auto</code> statt <code>max-content</code> oder <code>align-content</code> statt <code>place-content</code>.
            </p>
          )
        ) : (
          <>
            <p>
              <strong>Warum der Startcode scheitert:</strong> {t.why}
            </p>
            <p>Ändere das CSS im Editor. Die Liste misst sofort neu.</p>
          </>
        )
      }
      code={[
        { lang: 'css', code: `${COMMON}\n\n${t.base}`, label: 'Grundstil (fest, steht vor deinem CSS)' },
        { lang: 'html', code: t.html },
      ]}
      note="Die Prüfungen messen echte Werte deines Browsers im Vorschau-iframe. Das iframe ist sein eigener Viewport: Media Queries darin folgen seiner Breite, nicht der deines Fensters. Die Vorschau hat 16px Rand, bei 320px bleiben also 288px Inhalt. Toleranz meist 1px, wegen Rundung bei Subpixeln. Die Vorschau führt kein JavaScript aus und lädt nichts von außen. Dein CSS wirkt nur dort, nicht auf dieser Seite."
    />
  );
}
