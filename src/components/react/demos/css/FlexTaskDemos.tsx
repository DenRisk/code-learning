'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/flexbox-aufgaben.css';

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

/** Anzahl der Textzeilen eines Elements (verschiedene Oberkanten der Zeilen-Rechtecke) */
function lineCount(el: Element, doc: Document): number {
  const range = doc.createRange();
  range.selectNodeContents(el);
  const tops = new Set<number>();
  for (const r of Array.from(range.getClientRects())) if (r.width > 0) tops.add(Math.round(r.top));
  return tops.size;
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

const all = (doc: Document, sel: string) => Array.from(doc.querySelectorAll(sel));
const one = (doc: Document, sel: string) => doc.querySelector(sel);

/* ------------------------------------------------------------------ Aufgaben */

interface Task {
  label: string;
  /** Ziel, höchstens drei kurze Zeilen am Handy */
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
  measure: (doc: Document, win: Window) => Check[];
}

const COMMON = `*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; }
body { padding: 8px; font-size: 14px; line-height: 1.4; }`;

const TASKS = {
  nav: {
    label: '1. Navigation: Logo links, Rest rechts',
    goal: 'Das Logo steht links. Links und Login stehen zusammen ganz rechts. Alle Texte sind senkrecht mittig.',
    html: `<header class="bar">
  <a class="logo" href="#">Acme</a>
  <nav class="links" aria-label="Hauptmenü">
    <a href="#">Preise</a>
    <a href="#">Blog</a>
  </nav>
  <a class="login" href="#">Login</a>
</header>`,
    base: `.bar {
  padding: 8px 10px;
  border: 2px solid #8c7799;
  border-radius: 8px;
  background: #f6f1f8;
}
.logo {
  font-size: 22px;
  font-weight: 700;
  color: #1e1226;
  text-decoration: none;
}
.links a {
  padding: 4px 2px;
  font-size: 14px;
  color: #1f4f8a;
}
.login {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 14px;
  color: #fff;
  background: #1f4f8a;
  text-decoration: none;
}`,
    start: `.bar {
  display: flex;
  justify-content: space-between;
}`,
    solution: `.bar {
  display: flex;
  align-items: center;
  gap: 12px;
}
.links {
  margin-inline-start: auto;
}`,
    why: (
      <>
        <code>space-between</code> verteilt den Platz auf <strong>alle</strong> Lücken. Bei drei Items landen die Links in der Mitte. Ohne <code>align-items</code> streckt der Browser alle Boxen, und die Texte stehen oben.
      </>
    ),
    lesson: { href: '/css/flexbox-grundlagen/', text: 'Flexbox: auto-Margins' },
    measure(doc, win) {
      const bar = one(doc, '.bar')!;
      const logo = one(doc, '.logo')!;
      const links = one(doc, '.links')!;
      const login = one(doc, '.login')!;
      const b = inner(bar, win);
      const lo = rect(logo);
      const li = rect(links);
      const lg = rect(login);
      const cLogo = textRect(logo, doc);
      const cLink = textRect(one(doc, '.links a')!, doc);
      const cLogin = textRect(login, doc);
      const mid = (r: Box) => r.top + r.height / 2;
      const d1 = mid(cLink) - mid(cLogo);
      const d2 = mid(cLogin) - mid(cLogo);
      const gapRight = lg.left - li.right;
      const overflow = bar.scrollWidth - bar.clientWidth;
      return [
        { label: 'Logo am linken Rand', ok: near(lo.left, b.left), detail: `Abstand zum Innenrand: ${px(lo.left - b.left)}` },
        { label: 'Login am rechten Rand', ok: near(lg.right, b.right), detail: `Abstand zum Innenrand: ${px(b.right - lg.right)}` },
        {
          label: 'Links direkt vor dem Login',
          ok: gapRight >= -0.5 && gapRight <= 20,
          detail: `Lücke Links → Login: ${px(gapRight)} (Ziel: höchstens 20px)`,
        },
        {
          label: 'Texte senkrecht mittig',
          ok: Math.abs(d1) <= 1.5 && Math.abs(d2) <= 1.5,
          detail: `Textmitte gegenüber Logo: Link ${px(d1)}, Login ${px(d2)}`,
        },
        { label: 'Nichts läuft über', ok: overflow <= 0, detail: `scrollWidth − clientWidth der Leiste: ${px(overflow)}` },
      ];
    },
  },

  footer: {
    label: '2. Sticky Footer',
    goal: 'Der Fuß steht unten, links bei wenig und rechts bei viel Inhalt. Er verdeckt nichts, die Seite wächst mit.',
    html: `<div class="page">
  <header class="head">Kopf</header>
  <div class="main"><p>Wenig Inhalt.</p></div>
  <footer class="foot">Fuß</footer>
</div>
<div class="page">
  <header class="head">Kopf</header>
  <div class="main">
    <p>Abschnitt 1</p>
    <p>Abschnitt 2</p>
    <p>Abschnitt 3</p>
  </div>
  <footer class="foot">Fuß</footer>
</div>`,
    base: `body { /* nur für die Demo: zwei Seiten nebeneinander */
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: start;
  gap: 8px;
}
.page {
  min-height: 110px; /* steht für 100dvh */
  border: 2px dashed #8c7799;
}
.head,
.foot {
  padding: 3px 8px;
  color: #fff;
  background: #4b3f52;
}
.main {
  padding: 4px 8px;
}
.main p {
  margin: 0;
}`,
    start: `.page {
  position: relative;
}
.foot {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}`,
    solution: `.page {
  display: flex;
  flex-direction: column;
}
.main {
  flex: 1;
}`,
    why: (
      <>
        <code>position: absolute</code> nimmt den Fuß aus dem Fluss. Bei viel Inhalt hält niemand Platz für ihn frei, und er liegt über dem Text.
      </>
    ),
    lesson: { href: '/css/flexbox-grundlagen/', text: 'Hauptachse und Querachse' },
    measure(doc, win) {
      const pages = all(doc, '.page');
      const [p1, p2] = pages.map((p) => inner(p, win));
      const h1 = rect(pages[0].querySelector('.head')!);
      const f1 = rect(pages[0].querySelector('.foot')!);
      const f2 = rect(pages[1].querySelector('.foot')!);
      const ps = Array.from(pages[1].querySelectorAll('.main p'));
      const lastP = rect(ps[ps.length - 1]);
      return [
        { label: 'Wenig Inhalt: Kopf oben', ok: near(h1.top, p1.top), detail: `Abstand zum oberen Innenrand: ${px(h1.top - p1.top)}` },
        {
          label: 'Wenig Inhalt: Fuß am unteren Rand',
          ok: near(f1.bottom, p1.bottom),
          detail: `Abstand zum unteren Innenrand: ${px(p1.bottom - f1.bottom)}`,
        },
        {
          label: 'Viel Inhalt: Fuß verdeckt nichts',
          ok: f2.top >= lastP.bottom - 0.5,
          detail: `Oberkante Fuß − Unterkante letzter Abschnitt: ${px(f2.top - lastP.bottom)}`,
        },
        {
          label: 'Viel Inhalt: Fuß unten in der Seite',
          ok: near(f2.bottom, p2.bottom),
          detail: `Abstand zum unteren Innenrand: ${px(p2.bottom - f2.bottom)} (negativ: Fuß ragt heraus)`,
        },
      ];
    },
  },

  center: {
    label: '3. Inhalt zentrieren',
    goal: 'Die Meldung steht genau in der Mitte der Bühne und behält ihre eigene Größe.',
    html: `<div class="stage">
  <div class="toast">Gespeichert</div>
</div>`,
    base: `.stage {
  height: 120px;
  border: 2px dashed #8c7799;
}
.toast {
  padding: 10px 16px;
  border-radius: 8px;
  color: #fff;
  background: #1f4f8a;
}`,
    start: `.stage {
  display: flex;
  justify-content: center;
}
.toast {
  vertical-align: middle;
}`,
    solution: `.stage {
  display: flex;
  justify-content: center;
  align-items: center;
}`,
    why: (
      <>
        <code>justify-content</code> wirkt nur waagerecht. Senkrecht streckt der Browser die Meldung auf die ganze Höhe. <code>vertical-align</code> hat an Flex-Items keine Wirkung.
      </>
    ),
    lesson: { href: '/css/flexbox-grundlagen/', text: 'justify-content und align-items' },
    measure(doc, win) {
      const st = inner(one(doc, '.stage')!, win);
      const stBox = rect(one(doc, '.stage')!);
      const t = rect(one(doc, '.toast')!);
      const l = t.left - st.left;
      const r = st.right - t.right;
      const top = t.top - st.top;
      const bottom = st.bottom - t.bottom;
      // Eine gestreckte Meldung hat links und rechts (bzw. oben und unten) 0px Abstand: auch „mittig“, aber nicht gemeint
      const narrow = t.width < st.width - 1;
      const short = t.height < st.height - 1;
      return [
        {
          label: 'Waagerecht mittig, nicht gestreckt',
          ok: narrow && near(l, r),
          detail: `links ${px(l)}, rechts ${px(r)}, Breite ${px(t.width)} von ${px(st.width)}`,
        },
        {
          label: 'Senkrecht mittig, nicht gestreckt',
          ok: short && near(top, bottom),
          detail: `oben ${px(top)}, unten ${px(bottom)}, Höhe ${px(t.height)} von ${px(st.height)}`,
        },
        { label: 'Bühne ist noch 120px hoch', ok: near(stBox.height, 120), detail: `gemessen: ${px(stBox.height)}` },
      ];
    },
  },

  media: {
    label: '4. Media Object: Bild und Text',
    goal: 'Der runde Avatar bleibt 40 × 40 px groß und steht oben. Der Text füllt den Rest der Zeile.',
    html: `<div class="media">
  <div class="avatar" aria-hidden="true"></div>
  <div class="body"><strong>Lea:</strong> Kurz und knapp.</div>
</div>
<div class="media">
  <div class="avatar" aria-hidden="true"></div>
  <div class="body"><strong>Ben:</strong> Dieser Kommentar passt nicht mehr in eine Zeile.</div>
</div>`,
    base: `.media {
  max-width: 400px;
  margin-bottom: 6px;
  padding: 4px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #c21366;
}
.body {
  padding: 2px 8px;
  background: #f6f1f8;
}`,
    start: `.media {
  display: flex;
  gap: 12px;
}`,
    solution: `.media {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.avatar {
  flex-shrink: 0;
}
.body {
  flex: 1;
  min-width: 0;
}`,
    why: (
      <>
        Der Avatar schrumpft mit und wird zum Ei. Dem kurzen Text fehlt <code>flex-grow</code>.
      </>
    ),
    lesson: { href: '/css/flex-groessen/', text: 'flex-grow, flex-shrink und flex-basis' },
    measure(doc, win) {
      const medias = all(doc, '.media');
      const out: Check[] = [];
      medias.forEach((m, i) => {
        const name = i === 0 ? 'Kurz' : 'Lang';
        const c = inner(m, win);
        const a = rect(m.querySelector('.avatar')!);
        const b = rect(m.querySelector('.body')!);
        out.push({
          label: `${name}: Avatar 40 × 40 px`,
          ok: near(a.width, 40, 0.5) && near(a.height, 40, 0.5),
          detail: `gemessen: ${px(a.width)} × ${px(a.height)}`,
        });
        out.push({
          label: `${name}: Text füllt den Rest`,
          ok: near(b.right, c.right) && m.scrollWidth <= m.clientWidth,
          detail: `Abstand Text → rechter Innenrand: ${px(c.right - b.right)}`,
        });
        if (i === 1)
          out.push({ label: 'Lang: Avatar steht oben', ok: near(a.top, c.top), detail: `Abstand zum oberen Innenrand: ${px(a.top - c.top)}` });
      });
      return out;
    },
  },

  input: {
    label: '5. Suchfeld mit Button',
    goal: 'Der Button steht rechts, das Feld füllt den Rest. Auch im schmalen Rahmen (180 px) ragt nichts heraus.',
    html: `<div class="search" role="search" aria-label="Suche breit">
  <input class="field" type="search" aria-label="Suchbegriff" placeholder="Suchen …">
  <button class="go" type="button">Suchen</button>
</div>
<div class="search narrow" role="search" aria-label="Suche schmal">
  <input class="field" type="search" aria-label="Suchbegriff" placeholder="Suchen …">
  <button class="go" type="button">Suchen</button>
</div>`,
    base: `.search {
  margin-bottom: 8px;
  padding: 6px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.narrow {
  width: 180px;
}
.field,
.go {
  padding: 6px 8px;
  border: 1px solid #8c7799;
  border-radius: 6px;
}
.go {
  color: #fff;
  background: #1f4f8a;
}`,
    start: `.search {
  display: flex;
  gap: 8px;
}
.field {
  flex: 1;
}`,
    solution: `.search {
  display: flex;
  gap: 8px;
}
.field {
  flex: 1;
  min-width: 0;
}`,
    why: (
      <>
        Ein <code>&lt;input&gt;</code> hat eine Standardbreite. Wegen <code>min-width: auto</code> schrumpft es nicht darunter und schiebt den Button hinaus.
      </>
    ),
    lesson: { href: '/css/flex-min-width/', text: 'Automatische Mindestgröße' },
    measure(doc, win) {
      const out: Check[] = [];
      const boxes = all(doc, '.search');
      boxes.forEach((s, i) => {
        const name = i === 0 ? 'Breit' : 'Schmal';
        const c = inner(s, win);
        const f = rect(s.querySelector('.field')!);
        const g = rect(s.querySelector('.go')!);
        const between = g.left - f.right;
        out.push({
          label: `${name}: Feld füllt die Zeile`,
          ok: near(f.left, c.left) && near(g.right, c.right) && between >= -0.5 && between <= 8.5,
          detail: `Feld ab ${px(f.left - c.left)}, Lücke ${px(between)}, Button bis ${px(c.right - g.right)} vor dem Rand`,
        });
        if (i === 1)
          out.push({
            label: 'Schmal: nichts ragt heraus',
            ok: g.right <= c.right + 0.5 && s.scrollWidth <= s.clientWidth,
            detail: `Button-Ende − Innenrand: ${px(g.right - c.right)}`,
          });
        out.push({
          label: `${name}: Feld und Button gleich hoch`,
          ok: near(f.height, g.height, 0.5) && near(f.top, g.top, 0.5),
          detail: `Feld ${px(f.height)}, Button ${px(g.height)}`,
        });
      });
      return out;
    },
  },

  cards: {
    label: '6. Karten mit Button unten',
    goal: 'Beide Karten sind gleich hoch. Die Buttons stehen unten auf einer Linie und sind nur so breit wie ihr Text.',
    html: `<div class="cards">
  <article class="card">
    <h3>Start</h3>
    <p>Für den Einstieg.</p>
    <a class="more" href="#">Mehr</a>
  </article>
  <article class="card">
    <h3>Profi</h3>
    <p>Mehr Platz und Extras für den Alltag im Team.</p>
    <a class="more" href="#">Mehr</a>
  </article>
</div>`,
    base: `.card {
  flex: 1 1 110px; /* wirkt, sobald .cards ein Flex-Container ist */
  padding: 8px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.card h3 {
  margin: 0;
  font-size: 15px;
}
.card p {
  margin: 0 0 6px;
  font-size: 14px;
}
.more {
  padding: 2px 10px;
  border-radius: 6px;
  font-size: 14px;
  color: #fff;
  background: #1f4f8a;
  text-decoration: none;
}`,
    start: `.cards {
  display: flex;
  gap: 12px;
}`,
    solution: `.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.card {
  display: flex;
  flex-direction: column;
}
.more {
  margin-top: auto;
  align-self: flex-start;
}`,
    why: (
      <>
        Der freie Platz liegt unter dem Button. In einer Flex-Spalte schiebt eine auto-Margin ihn darüber.
      </>
    ),
    lesson: { href: '/css/flexbox-grundlagen/', text: 'Flexbox: auto-Margins' },
    measure(doc, win) {
      const cards = all(doc, '.card');
      const info = cards.map((c) => ({ c: rect(c), i: inner(c, win), b: rect(c.querySelector('.more')!) }));
      const rs = rows(info, (x) => x.c.top);
      const heightSpread = Math.max(...rs.map((r) => Math.max(...r.map((x) => x.c.height)) - Math.min(...r.map((x) => x.c.height))));
      const btnSpread = Math.max(...rs.map((r) => Math.max(...r.map((x) => x.b.bottom)) - Math.min(...r.map((x) => x.b.bottom))));
      const toBottom = Math.max(...info.map((x) => Math.abs(x.i.bottom - x.b.bottom)));
      const stretched = info.filter((x) => x.b.width >= x.i.width - 1).length;
      const box = one(doc, '.cards')!;
      return [
        {
          label: 'Karten einer Reihe gleich hoch',
          ok: heightSpread <= 1,
          detail: `${rs.length} ${rs.length === 1 ? 'Reihe' : 'Reihen'}, größter Höhenunterschied: ${px(heightSpread)}`,
        },
        { label: 'Buttons auf einer Linie', ok: btnSpread <= 1, detail: `Unterkanten weichen bis ${px(btnSpread)} ab` },
        { label: 'Buttons am unteren Kartenrand', ok: toBottom <= 1, detail: `größter Abstand zum unteren Innenrand: ${px(toBottom)}` },
        {
          label: 'Buttons nicht auf Kartenbreite gestreckt',
          ok: stretched === 0,
          detail: stretched ? `${stretched} von ${info.length} Buttons sind so breit wie die Karte` : 'alle schmaler als die Karte',
        },
        {
          label: 'Nichts läuft über',
          ok: box.scrollWidth <= box.clientWidth,
          detail: `scrollWidth ${box.scrollWidth}, clientWidth ${box.clientWidth}`,
        },
      ];
    },
  },

  ellipsis: {
    label: '7. Langen Dateinamen kürzen',
    goal: 'Der Dateiname bleibt einzeilig und endet mit „…“. Das Icon bleibt 24 px breit, die Größe steht rechts.',
    html: `<ul class="files">
  <li class="file">
    <span class="icon" aria-hidden="true"></span>
    <div class="info">
      <span class="name">Quartalsbericht_2026_Q4_endgueltig_wirklich_final_v3.pdf</span>
      <span class="meta">geändert am 3. Dezember</span>
    </div>
    <span class="size">2,4 MB</span>
  </li>
</ul>`,
    base: `.files {
  max-width: 360px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.file {
  padding: 8px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.icon {
  width: 24px;
  height: 30px;
  border-radius: 3px;
  background: #c21366;
}
.name {
  display: block;
  font-weight: 600;
}
.meta {
  display: block;
  font-size: 13px;
  color: #5b4a63;
}
.size {
  font-size: 14px;
  white-space: nowrap;
  color: #5b4a63;
}`,
    start: `.file {
  display: flex;
  align-items: center;
  gap: 8px;
}
.name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}`,
    solution: `.file {
  display: flex;
  align-items: center;
  gap: 8px;
}
.info {
  flex: 1;
  min-width: 0;
}
.name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}`,
    why: (
      <>
        Das Flex-Item ist <code>.info</code>. Mit <code>min-width: auto</code> bleibt es so breit wie der ganze Name. Also gibt es nichts zu kürzen.
      </>
    ),
    lesson: { href: '/css/flex-min-width/', text: 'Ellipse in verschachtelten Flex-Layouts' },
    measure(doc, win) {
      const file = one(doc, '.file')!;
      const name = one(doc, '.name')!;
      const size = rect(one(doc, '.size')!);
      const icon = rect(one(doc, '.icon')!);
      const c = inner(file, win);
      const cs = win.getComputedStyle(name);
      const lines = lineCount(name, doc);
      const truncated = name.scrollWidth > name.clientWidth && cs.textOverflow === 'ellipsis' && cs.overflowX !== 'visible';
      return [
        {
          label: 'Name mit Ellipse gekürzt',
          ok: truncated,
          detail: `scrollWidth ${name.scrollWidth}, clientWidth ${name.clientWidth}, text-overflow: ${cs.textOverflow}, overflow-x: ${cs.overflowX}`,
        },
        { label: 'Name in einer Zeile', ok: lines === 1, detail: `${lines} ${lines === 1 ? 'Zeile' : 'Zeilen'}` },
        {
          label: 'Zeile läuft nicht über',
          ok: file.scrollWidth <= file.clientWidth && size.right <= c.right + 0.5,
          detail: `scrollWidth ${file.scrollWidth}, clientWidth ${file.clientWidth}`,
        },
        { label: 'Größe am rechten Rand', ok: near(size.right, c.right), detail: `Abstand zum Innenrand: ${px(c.right - size.right)}` },
        { label: 'Icon bleibt 24px breit', ok: near(icon.width, 24, 0.5), detail: `gemessen: ${px(icon.width)}` },
      ];
    },
  },

  tags: {
    label: '8. Tag-Liste mit Umbruch',
    goal: 'Die Tags brechen um und bleiben im Rahmen. Dazwischen sind überall 8 px, am Rand keine.',
    html: `<ul class="tags" aria-label="Themen">
  <li class="tag">HTML</li>
  <li class="tag">CSS</li>
  <li class="tag">Flexbox</li>
  <li class="tag">Grid</li>
  <li class="tag">Formulare</li>
  <li class="tag">Animation</li>
  <li class="tag">Container Queries</li>
</ul>`,
    base: `.tags {
  max-width: 420px;
  margin: 0;
  padding: 8px;
  list-style: none;
  border: 2px dashed #8c7799;
}
.tag {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 14px;
  color: #1f4f8a;
  background: #e6f2fc;
}`,
    start: `.tags {
  display: flex;
}
.tag {
  margin-right: 8px;
  margin-bottom: 8px;
}`,
    solution: `.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`,
    why: (
      <>
        Ohne <code>flex-wrap</code> bleibt alles in einer Zeile. Mit Umbruch stören die Margins: Sie stehen auch hinter dem letzten Tag und unter der letzten Zeile. <code>gap</code> wirkt nur zwischen Items.
      </>
    ),
    lesson: { href: '/css/flex-wrap/', text: 'flex-wrap und align-content' },
    measure(doc, win) {
      const box = one(doc, '.tags')!;
      const c = inner(box, win);
      const tags = all(doc, '.tag').map((t) => rect(t));
      const rs = rows(tags, (t) => t.top);
      const hGaps: number[] = [];
      for (const r of rs) {
        const sorted = [...r].sort((a, b) => a.left - b.left);
        for (let i = 1; i < sorted.length; i++) hGaps.push(sorted[i].left - sorted[i - 1].right);
      }
      const vGaps: number[] = [];
      for (let i = 1; i < rs.length; i++) vGaps.push(Math.min(...rs[i].map((t) => t.top)) - Math.max(...rs[i - 1].map((t) => t.bottom)));
      const range = (list: number[]) =>
        list.length === 0 ? 'keine' : Math.min(...list) === Math.max(...list) ? px(list[0]) : `${px(Math.min(...list))} bis ${px(Math.max(...list))}`;
      const firstLeft = Math.max(...rs.map((r) => Math.abs(Math.min(...r.map((t) => t.left)) - c.left)));
      const lastBottom = c.bottom - Math.max(...tags.map((t) => t.bottom));
      const lastRight = Math.min(...rs.map((r) => c.right - Math.max(...r.map((t) => t.right))));
      // Textzeilen je Tag zählen: Die Höhe allein reicht nicht, gestreckte Tags sind alle gleich hoch
      const multi = all(doc, '.tag').filter((t) => lineCount(t, doc) > 1).map((t) => (t.textContent ?? '').trim());
      const overflow = box.scrollWidth > box.clientWidth || lastRight < -0.5;
      return [
        { label: 'Tags brechen um', ok: rs.length >= 2, detail: `${rs.length} ${rs.length === 1 ? 'Zeile' : 'Zeilen'}` },
        { label: 'Alles im Rahmen', ok: !overflow, detail: `scrollWidth ${box.scrollWidth}, clientWidth ${box.clientWidth}` },
        { label: '8px zwischen Tags', ok: hGaps.length > 0 && hGaps.every((g) => near(g, 8, 0.5)), detail: `gemessen: ${range(hGaps)}` },
        { label: '8px zwischen Zeilen', ok: vGaps.length > 0 && vGaps.every((g) => near(g, 8, 0.5)), detail: `gemessen: ${range(vGaps)}` },
        {
          label: 'Kein Abstand am Rand',
          ok: firstLeft <= 0.5 && near(lastBottom, 0, 0.5),
          detail: `links bis ${px(firstLeft)}, unter der letzten Zeile ${px(lastBottom)}`,
        },
        {
          label: 'Jeder Tag einzeilig',
          ok: multi.length === 0,
          detail: multi.length ? `mehrzeilig: ${multi.join(', ')}` : 'alle Tags in einer Textzeile',
        },
      ];
    },
  },

  order: {
    label: '9. Rechtsbündig ohne Reihenfolge-Bruch',
    goal: 'Die Buttons stehen rechts, mit 8 px Abstand. Man sieht sie in derselben Reihenfolge wie im HTML.',
    html: `<div class="actions">
  <button type="button">Entwurf</button>
  <button type="button">Abbrechen</button>
  <button type="button" class="primary">Speichern</button>
</div>`,
    base: `.actions {
  padding: 8px;
  border: 2px dashed #8c7799;
}
.actions button {
  padding: 6px 8px;
  font-size: 14px;
  border: 1px solid #8c7799;
  border-radius: 6px;
  background: #fff;
}
.actions .primary {
  color: #fff;
  background: #1f4f8a;
}`,
    start: `.actions {
  display: flex;
  flex-direction: row-reverse;
  gap: 8px;
}`,
    solution: `.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}`,
    why: (
      <>
        <code>row-reverse</code> dreht auch die sichtbare Reihenfolge um. Beim Tabben springt der Fokus dann von rechts nach links.
      </>
    ),
    lesson: { href: '/css/flexbox-grundlagen/', text: 'order und Barrierefreiheit' },
    measure(doc, win) {
      const box = one(doc, '.actions')!;
      const c = inner(box, win);
      const btns = all(doc, '.actions button');
      const rs = btns.map((b) => rect(b));
      const names = btns.map((b) => (b.textContent ?? '').trim());
      const visual = btns
        .map((b, i) => ({ name: names[i], left: rs[i].left }))
        .sort((a, b) => a.left - b.left)
        .map((x) => x.name);
      const sameOrder = visual.every((n, i) => n === names[i]);
      const right = Math.max(...rs.map((r) => r.right));
      const sorted = [...rs].sort((a, b) => a.left - b.left);
      const gaps = sorted.slice(1).map((r, i) => r.left - sorted[i].right);
      const csBox = win.getComputedStyle(box);
      const orders = btns.map((b) => win.getComputedStyle(b).order);
      const clean = !csBox.flexDirection.includes('reverse') && orders.every((o) => o === '0');
      return [
        { label: 'Gruppe am rechten Rand', ok: near(right, c.right), detail: `Abstand zum Innenrand: ${px(c.right - right)}` },
        {
          label: 'Nichts ragt links heraus',
          ok: Math.min(...rs.map((r) => r.left)) >= c.left - 0.5,
          detail: `erster Button ab ${px(Math.min(...rs.map((r) => r.left)) - c.left)} vom linken Innenrand`,
        },
        {
          label: 'Sichtbar wie im HTML (Tab-Reihenfolge)',
          ok: sameOrder,
          detail: `sichtbar: ${visual.join(', ')} · Tab: ${names.join(' → ')}`,
        },
        { label: '8px zwischen den Buttons', ok: gaps.every((g) => near(g, 8, 0.5)), detail: `gemessen: ${gaps.map(px).join(', ')}` },
        {
          label: 'Ohne -reverse und order',
          ok: clean,
          detail: `flex-direction: ${csBox.flexDirection}, order: ${orders.join(', ')}`,
        },
      ];
    },
  },

  split: {
    label: '10. Split-Button',
    goal: 'Die Buttons kleben aneinander. Außen sind die Ecken rund, an der Naht eckig. Die Gruppe ist nicht breiter als nötig.',
    html: `<div class="split">
  <button type="button" class="main">Speichern</button>
  <button type="button" class="more" aria-label="Weitere Speicheroptionen">▾</button>
</div>`,
    base: `.split button {
  padding: 6px 12px;
  border: 1px solid #1f4f8a;
  border-radius: 6px;
  color: #fff;
  background: #1f4f8a;
}
.split .more {
  padding: 6px 8px;
  border-left-color: #8fb3dd;
}`,
    start: `.split .main {
  margin-right: 0;
}`,
    solution: `.split {
  display: inline-flex;
}
.split .main {
  border-start-end-radius: 0;
  border-end-end-radius: 0;
}
.split .more {
  border-start-start-radius: 0;
  border-end-start-radius: 0;
}`,
    why: (
      <>
        Der Spalt ist Leerraum aus dem HTML, keine Margin. In einem Flex-Container verschwindet er. <code>inline-flex</code> hält die Gruppe so breit wie ihren Inhalt.
      </>
    ),
    lesson: { href: '/css/flexbox-grundlagen/', text: 'inline-flex und anonyme Flex-Items' },
    measure(doc, win) {
      const split = rect(one(doc, '.split')!);
      const mainEl = one(doc, '.split .main')!;
      const moreEl = one(doc, '.split .more')!;
      const m = rect(mainEl);
      const o = rect(moreEl);
      const gap = o.left - m.right;
      const cm = win.getComputedStyle(mainEl);
      const co = win.getComputedStyle(moreEl);
      const r = (cs: CSSStyleDeclaration, p: string) => parseFloat(cs.getPropertyValue(p)) || 0;
      const innerCorners = [
        r(cm, 'border-top-right-radius'),
        r(cm, 'border-bottom-right-radius'),
        r(co, 'border-top-left-radius'),
        r(co, 'border-bottom-left-radius'),
      ];
      const outerCorners = [
        r(cm, 'border-top-left-radius'),
        r(cm, 'border-bottom-left-radius'),
        r(co, 'border-top-right-radius'),
        r(co, 'border-bottom-right-radius'),
      ];
      const extra = split.width - (Math.max(m.right, o.right) - Math.min(m.left, o.left));
      return [
        { label: 'Kein Spalt zwischen den Buttons', ok: gap >= -1.5 && gap <= 0.5, detail: `Lücke: ${px(gap)}` },
        {
          label: 'Gleich hoch',
          ok: near(m.height, o.height, 0.5) && near(m.top, o.top, 0.5),
          detail: `Hauptbutton ${px(m.height)}, Pfeil ${px(o.height)}`,
        },
        { label: 'Gruppe nur so breit wie die Buttons', ok: extra <= 1, detail: `Gruppe ${px(split.width)}, davon ungenutzt ${px(extra)}` },
        {
          label: 'Innere Ecken eckig',
          ok: innerCorners.every((x) => x === 0),
          detail: `Radien an der Naht: ${innerCorners.map(px).join(', ')}`,
        },
        { label: 'Äußere Ecken rund', ok: outerCorners.every((x) => x > 0), detail: `Radien außen: ${outerCorners.map(px).join(', ')}` },
      ];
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

/* ------------------------------------------------------------------ Demo */

interface Measured {
  key: string;
  checks: Check[];
}

// Klicks auf Links in der Vorschau nicht ausführen: Das iframe dürfte sich sonst selbst navigieren
const guarded = new WeakSet<Document>();

export function FlexTaskDemo() {
  const [task, setTask] = useState<TaskKey>('nav');
  const [cssMap, setCssMap] = useState<Record<TaskKey, string>>(startMap);
  const [codeView, setCodeView] = useState<'html' | 'base'>('html');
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
        checks = t.measure(doc, win);
      } catch {
        return;
      }
      setMeasured((prev) =>
        prev && prev.key === key && JSON.stringify(prev.checks) === JSON.stringify(checks) ? prev : { key, checks },
      );
    },
    [fullCss, key, t],
  );

  // Breite des Fensters ändert sich: neu messen (ResizeObserver der Vorschau feuert nicht immer nach dem neuen Layout)
  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => docRef.current && measure(docRef.current), 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(timer);
    };
  }, [measure]);

  const setCss = (v: string) => setCssMap((p) => ({ ...p, [task]: v }));
  const open = m ? m.checks.filter((c) => !c.ok) : [];
  const isSolution = userCss.trim() === t.solution.trim();

  return (
    <MiniPlayground
      title="Löse die Aufgabe"
      onReset={() => setCss(t.start)}
      controls={
        <>
          <Select label="Aufgabe" value={task} options={TASK_KEYS.map((k) => ({ value: k, label: TASKS[k].label }))} onChange={setTask} />
          <p className="fxa-goal">
            <strong>Ziel:</strong> {t.goal}
          </p>
        </>
      }
      result={
        !m ? (
          'Wird gemessen …'
        ) : open.length > 0 ? (
          <>
            <strong>
              {m.checks.length - open.length} von {m.checks.length} erfüllt.
            </strong>{' '}
            Offen ist „{open[0].label}“.
          </>
        ) : (
          <>
            <strong className="fxa-done">✓ Alles erfüllt.</strong> {isSolution ? 'Findest du einen zweiten Weg?' : 'Vergleiche mit der Lösung.'}
          </>
        )
      }
      details={[
        {
          label: 'Prüfung',
          content: m ? (
            <ul className="fxa-list">
              {m.checks.map((c) => (
                <li key={c.label} className={c.ok ? 'fxa-item fxa-ok' : 'fxa-item fxa-bad'}>
                  <span className="fxa-mark" aria-hidden="true">
                    {c.ok ? '✓' : '✗'}
                  </span>
                  <span>
                    <span className="fxa-label">
                      {c.label}
                      <span className="sr-only">{c.ok ? ': erfüllt' : ': nicht erfüllt'}</span>
                    </span>
                    <span className="fxa-detail">{c.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : null,
        },
        {
          label: 'HTML',
          content: (
            <MiniViews
              label="Code der Aufgabe"
              value={codeView}
              onChange={setCodeView}
              views={[
                { id: 'html', label: 'HTML', content: <MiniCode lang="html" label="HTML" code={t.html} /> },
                { id: 'base', label: 'Festes CSS', content: <MiniCode lang="css" label="Steht vor deinem CSS" code={`${COMMON}\n${t.base}`} /> },
              ]}
            />
          ),
        },
        {
          label: 'Lösung',
          content: (
            <>
              <p>
                <strong>Startcode:</strong> {t.why}
              </p>
              <MiniCode lang="css" label="Musterlösung" code={t.solution} />
              <div className="fxa-actions">
                <button type="button" className="mp-more-btn fxa-insert" onClick={() => setCss(t.solution)} disabled={isSolution}>
                  Lösung einsetzen
                </button>
                <Link href={t.lesson.href}>{t.lesson.text}</Link>
              </div>
            </>
          ),
        },
      ]}
    >
      <LivePreview title={`Vorschau: ${t.label}`} html={t.html} css={fullCss} minHeight={64} onRender={measure} />
      <div className="fxa-field">
        <label htmlFor={editorId} className="fxa-editor-label">
          Dein CSS (der Startcode ist ein Fehlversuch)
        </label>
        <textarea
          id={editorId}
          className="fxa-editor"
          value={userCss}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-describedby={notes.length ? `${editorId}-notes` : undefined}
          onChange={(e) => setCss(e.target.value)}
        />
        {notes.length > 0 && (
          <p id={`${editorId}-notes`} className="fxa-notes">
            {notes.join(' ')}
          </p>
        )}
      </div>
    </MiniPlayground>
  );
}
