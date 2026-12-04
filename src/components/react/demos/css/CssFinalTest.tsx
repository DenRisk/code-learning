'use client';

import Link from 'next/link';
import { useId, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Icon } from '@/components/react/Icon';
import { cssGroups } from '@/data/curriculum/css';
import '../../../../styles/demos/css-abschlusstest.css';

/*
 * Lektion „Abschließender Wissenstest“ (css/css-abschlusstest).
 *
 * 44 Fragen über alle CSS-Lektionen, gruppiert nach den Kategorien des Kursplans.
 * Keine Punkte außer einem schlichten „x von y“, kein Timer, nichts wird gespeichert.
 *
 * Fragen mit messbarer Antwort haben eine Messung: Nach dem Prüfen rendert ein iframe den festen Code der Frage
 * (sandbox="allow-same-origin" ohne allow-scripts) und die Seite liest das Ergebnis mit getComputedStyle,
 * getBoundingClientRect, matchMedia, scrollTop oder getAnimations aus. Der Code steht fest in dieser Datei,
 * Eingaben der Besucherin werden nie ausgeführt oder eingefügt.
 */

/* ------------------------------------------------------------------ Typen */

type Kind = 'Einfachauswahl' | 'Mehrfachauswahl' | 'Richtig oder falsch' | 'Vorhersage' | 'Fehlersuche';

interface CodeBlock {
  lang: 'css' | 'html' | 'text';
  code: string;
  label?: string;
}

interface Measured {
  /** Was gemessen wurde, als Text */
  text: string;
  /** Optionen, die laut Messung zutreffen. null = Messung lässt sich keiner Option zuordnen */
  result: number[] | null;
  note?: string;
}

interface Measure {
  css: string;
  html: string;
  /** Breite des iframes in px (Standard 640) */
  width?: number;
  run: (doc: Document) => Measured;
}

interface Question {
  id: string;
  area: string;
  kind: Kind;
  q: ReactNode;
  code?: CodeBlock[];
  options: ReactNode[];
  answer: number[];
  why: ReactNode;
  /** Slugs der Lektionen, die die Frage prüft */
  lessons: string[];
  measure?: Measure;
}

/* ------------------------------------------------------------------ Hilfen */

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

const outline = cssGroups.flatMap((g) => g.outline ?? []);
const lessonTitle = (slug: string) => outline.find((l) => l.slug === slug)?.title ?? slug;
const lessonHref = (slug: string) => `/css/${slug}/`;

// Knoten aus dem iframe: kein instanceof, getComputedStyle des iframe-Fensters (siehe docs/FORTSCHRITT.md)
const $ = (doc: Document, sel: string) => doc.querySelector(sel)!;
const cs = (doc: Document, sel: string) => doc.defaultView!.getComputedStyle($(doc, sel));
const box = (doc: Document, sel: string) => $(doc, sel).getBoundingClientRect();
const r1 = (n: number) => Math.round(n * 10) / 10;
const px = (n: number) => `${r1(n)}px`;
const near = (a: number, b: number, tol = 0.6) => Math.abs(a - b) <= tol;

const COLOR_NAMES: Record<string, string> = {
  'rgb(255, 0, 0)': 'rot',
  'rgb(0, 128, 0)': 'grün',
  'rgb(0, 0, 255)': 'blau',
  'rgb(0, 0, 0)': 'schwarz',
  'rgb(0, 0, 128)': 'navy',
  'rgb(128, 128, 128)': 'grau',
  'rgb(194, 19, 102)': '#c21366',
};
const colorText = (rgb: string) => (COLOR_NAMES[rgb] ? `${rgb} (${COLOR_NAMES[rgb]})` : rgb);

const css = (code: string, label?: string): CodeBlock => ({ lang: 'css', code, label });
const html = (code: string, label?: string): CodeBlock => ({ lang: 'html', code, label });

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

/* ------------------------------------------------------------------ Code der Fragen */

const Q1_CSS = `.text {
  line-height: 2;
  font: 16px Georgia, serif;
}`;
const Q1_HTML = `<p class="text">Zeile eins<br>Zeile zwei</p>`;

const Q2_CSS = `.box {
  box-sizing: border-box;
  width: 40px;
  height: 20px;
  padding: 0 30px;
  border: 5px solid;
}`;
const Q2_HTML = `<div class="box"></div>`;

const Q3_CSS = `.a { margin-bottom: 20px; }
.leer { margin: 30px 0; }
.b { margin-top: 10px; }`;
const Q3_HTML = `<div class="a">A</div>
<div class="leer"></div>
<div class="b">B</div>`;

const Q4_CSS = `.row { width: 200px; }
.item {
  display: inline-block;
  width: 100px;
  height: 40px;
}`;
const Q4_HTML = `<div class="row">
  <span class="item">1</span>
  <span class="item">2</span>
</div>`;

const Q5_CSS = `.track { width: 600px; }
.box {
  width: 200px;
  transform: translateX(50%);
}`;
const Q5_HTML = `<div class="track">
  <div class="box">Box</div>
</div>`;

const Q6_CSS = `.box { width: min-content; }
.logo {
  display: inline-block;
  width: 120px;
  height: 30px;
}`;
const Q6_HTML = `<div class="box"><span class="logo"></span> Hallo Welt</div>`;

const Q7_CSS = `.a, .b { height: 60px; }
.a { overflow: hidden; }
.b { overflow: clip; }
.inhalt { height: 200px; }`;
const Q7_HTML = `<div class="a"><div class="inhalt"></div></div>
<div class="b"><div class="inhalt"></div></div>`;

const Q8_HTML = `<ul class="list">
  <li>A</li>
  <li>B
    <ul>
      <li>B1</li>
      <li>B2</li>
    </ul>
  </li>
  <li>C</li>
</ul>`;
const Q8_CSS = `.list li + li { color: blue; }`;

const Q9_CSS = `li:nth-child(n + 2):nth-child(-n + 4) {
  color: blue;
}`;
const Q9_HTML = `<ul>
  <li>1</li> <li>2</li> <li>3</li>
  <li>4</li> <li>5</li> <li>6</li>
</ul>`;

const Q10_CSS = `p.lead { color: green; }
[id="intro"] { color: red; }`;
const Q10_HTML = `<p id="intro" class="lead">Text</p>`;

const Q11_CSS = `p { color: blue !important; }`;
const Q11_HTML = `<p style="color: red">Text</p>`;

const Q12_CSS = `.box {
  color: red;
  padding: 20px;
}
.box > p {
  padding: inherit;
  color: initial;
}`;
const Q12_HTML = `<div class="box">
  <p>Text</p>
</div>`;

const Q13_CSS = `.field:focus-visible,
.field:user-invalid,
.field:-moz-ui-invalid {
  outline: 2px solid red;
}`;
const Q13_HTML = `<input class="field" required>`;

const Q14_CSS = `li:has(~ .active) { color: gray; }`;
const Q14_HTML = `<ul>
  <li>1</li>
  <li>2</li>
  <li class="active">3</li>
  <li>4</li>
</ul>`;

const Q15_CSS = `@layer base {
  p { color: red; }
}
@layer theme {
  p { color: blue; }
}
@layer base {
  p { color: green; }
}`;
const Q15_HTML = `<p>Text</p>`;

const Q16_CSS = `.wrap { width: 400px; }
.float {
  float: left;
  width: 100px;
  height: 80px;
}
.text { display: flow-root; }`;
const Q16_HTML = `<div class="wrap">
  <div class="float"></div>
  <div class="text">Text neben dem Float</div>
</div>`;

const Q17_CSS = `.stage {
  position: relative;
  width: 300px;
  height: 200px;
}
.dot {
  position: absolute;
  inset: 0;
  width: 100px;
  height: 50px;
  margin: auto;
}`;
const Q17_HTML = `<div class="stage">
  <div class="dot"></div>
</div>`;

const Q18_CSS = `.scroller {
  height: 150px;
  overflow: auto;
}
.head {
  position: sticky;
  top: 0;
  margin: 0;
}
.rest { height: 400px; }`;
const Q18_HTML = `<div class="scroller">
  <div class="wrap">
    <h3 class="head">Kopf</h3>
  </div>
  <div class="rest">Inhalt</div>
</div>`;

const Q19_CSS = `.card {
  position: relative;
  padding: 24px;
  background: #fff3c4;
}
.deko {
  position: absolute;
  inset: 8px;
  z-index: -1;
  background: #c21366;
}`;
const Q19_HTML = `<div class="card">
  <div class="deko"></div>
  Text
</div>`;

const Q20_CSS = `.wrap { display: flow-root; }
.float {
  float: left;
  width: 80px;
  height: 100px;
}
.next {
  clear: left;
  margin-top: 20px;
}`;
const Q20_HTML = `<div class="wrap">
  <div class="float"></div>
  <div class="next">Darunter</div>
</div>`;

const Q21_CSS = `.wrap { display: flow-root; }
.box { height: 40px; }
.a { display: none; }
.b { visibility: hidden; }
.c { opacity: 0; }
.end { margin: 0; }`;
const Q21_HTML = `<div class="wrap">
  <div class="box a">A</div>
  <div class="box b">B</div>
  <div class="box c">C</div>
  <p class="end">Ende</p>
</div>`;

const Q22_CSS = `.col {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 300px;
}`;
const Q22_HTML = `<div class="col">
  <div class="cta">Jetzt starten</div>
</div>`;

const Q23_CSS = `.row { display: flex; width: 300px; }
.a { flex: 0 1 200px; min-width: 0; }
.b { flex: 0 1 400px; min-width: 0; }
.a, .b { height: 20px; }`;
const Q23_HTML = `<div class="row">
  <div class="a"></div>
  <div class="b"></div>
</div>`;

const Q24_CSS = `.row { display: flex; width: 200px; }
.a { flex: 1; width: 50px; }
.b { flex: 1; }
.wide {
  display: inline-block;
  width: 300px;
  height: 20px;
}`;
const Q24_HTML = `<div class="row">
  <div class="a"><span class="wide"></span></div>
  <div class="b">x</div>
</div>`;

const Q25_CSS = `.grid {
  display: grid;
  grid-template-rows: 50px;
  grid-auto-rows: 20px;
}`;
const Q25_HTML = `<div class="grid">
  <div>1</div>
  <div>2</div>
  <div>3</div>
</div>`;

const Q26_CSS = `.grid {
  display: grid;
  width: 500px;
  grid-template-columns: fit-content(150px) 1fr;
}
.chip {
  display: inline-block;
  width: 100px;
  height: 20px;
}`;
const Q26_HTML = `<div class="grid">
  <div><span class="chip"></span> <span class="chip"></span></div>
  <div>Rest</div>
</div>`;

const Q27_CSS = `.grid {
  display: grid;
  width: 500px;
  gap: 10px;
  grid-template-columns:
    repeat(auto-fill, minmax(100px, 150px));
}`;
const Q27_HTML = `<div class="grid">
  <div>1</div>
  <div>2</div>
</div>`;

const Q28_CSS = `.a, .b { width: 340px; gap: 10px; }

/* Variante A: Flexbox */
.a { display: flex; flex-wrap: wrap; }
.a > div { flex: 1 1 150px; }

/* Variante B: Grid */
.b {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(150px, 1fr));
}`;
const Q28_HTML = `<div class="a">
  <div>1</div> <div>2</div> <div>3</div>
</div>
<div class="b">
  <div>1</div> <div>2</div> <div>3</div>
</div>`;

const Q29_QUERIES = ['(min-width: 768px)', '(max-width: 767px)', '(width < 768px)', '(width <= 768px)', '(max-width: 768px)'];

const Q30_CSS = `.wrap {
  container-type: inline-size;
  box-sizing: border-box;
  width: 400px;
  padding: 20px;
}
.half {
  width: 50cqi;
  height: 20px;
}`;
const Q30_HTML = `<div class="wrap">
  <div class="half"></div>
</div>`;

const Q31_CSS = `.btn {
  color: black;
  background-color: white;
  transform: none;
  transition: background-color 0.3s,
              transform 0.3s 0.1s;
}
.btn.on {
  color: white;
  background-color: black;
  transform: scale(1.1);
}`;
const Q31_HTML = `<button class="btn">Speichern</button>`;

const Q32_CSS = `.panel {
  will-change: transform;
  margin-top: 60px;
  height: 100px;
}
.toast {
  position: fixed;
  top: 0;
  left: 0;
}`;
const Q32_HTML = `<div class="panel">
  <div class="toast">Hinweis</div>
</div>`;

const Q33_CSS = `:root { --bp: 600px; }

@media (min-width: var(--bp)) {
  .nav { display: flex; }
}`;
const Q33_HTML = `<nav class="nav">
  <span>Start</span> <span>Kurse</span>
</nav>`;

const Q34_CSS = `.title {
  color: oklch(55% 0.2 0);
  color: #c21366;
}`;
const Q34_HTML = `<h2 class="title">Titel</h2>`;

const Q35_CSS = `.btn--danger { background: red; }
.btn {
  background: gray;
  padding: 8px 16px;
}`;
const Q35_HTML = `<button class="btn btn--danger">Löschen</button>`;

const Q36_CSS = `/* So sieht die Ausgabe aus, vereinfacht */
:root { --spacing: 0.5rem; }
.p-4 { padding: calc(var(--spacing) * 4); }`;
const Q36_HTML = `<div class="p-4">Inhalt</div>`;

const Q37_CSS = `/* globales CSS */
.sidebar { color: navy; }

/* Komponenten-CSS, von Angular umgeschrieben
   (so sieht die Ausgabe aus, vereinfacht) */
.title[_ngcontent-ng-c1] { font-weight: 700; }`;
const Q37_HTML = `<aside class="sidebar">
  <app-card _nghost-ng-c1>
    <h3 _ngcontent-ng-c1 class="title">Titel</h3>
  </app-card>
</aside>`;

const Q39_CSS = `.a::before {
  content: "";
  display: block;
  height: 10px;
}
.b::before {
  display: block;
  height: 10px;
}`;
const Q39_HTML = `<div class="a"></div>
<div class="b"></div>`;

const Q40_CSS = `.box {
  contain: size;
  border: 2px solid;
}`;
const Q40_HTML = `<div class="box">
  <p>Viel Inhalt, der sonst die Höhe bestimmt.</p>
</div>`;

const Q41_JS = `// Vorher ist das Layout aktuell.
const h = list.offsetHeight;
for (const item of items) {
  item.style.height = h + 'px';
}
const w = list.offsetWidth;`;

/* ------------------------------------------------------------------ Die Fragen */

const QUESTIONS: Question[] = [
  /* ---------------- Grundlagen und Box Model */
  {
    id: 'font-kurzschreibweise',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: <>Welche <C>line-height</C> hat <C>.text</C>?</>,
    code: [css(Q1_CSS), html(Q1_HTML)],
    options: [
      <><C>2</C>, also 32px</>,
      <><C>normal</C>, weil die Kurzschreibweise <C>font</C> auch <C>line-height</C> zurücksetzt</>,
      <>1.5 aus dem Grundstil der Seite</>,
    ],
    answer: [1],
    why: (
      <p>
        Kurzschreibweisen setzen alle Teil-Eigenschaften. Was du weglässt, bekommt den Anfangswert. Laut MDN gehört{' '}
        <C>line-height</C> zu <C>font</C>, der Anfangswert ist <C>normal</C>. Die Zeile davor wird überschrieben, weil sie
        früher steht. Richtig wäre <C>font: 16px/2 Georgia, serif</C> oder <C>line-height</C> nach <C>font</C>.
      </p>
    ),
    lessons: ['syntax-einbindung'],
    measure: {
      css: Q1_CSS,
      html: Q1_HTML,
      run: (doc) => {
        const lh = cs(doc, '.text').lineHeight;
        return { text: `getComputedStyle: line-height ${lh}`, result: lh === 'normal' ? [1] : lh === '32px' ? [0] : lh === '24px' ? [2] : null };
      },
    },
  },
  {
    id: 'border-box-zu-klein',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: <>Wie breit ist <C>.box</C> auf dem Bildschirm, mit Border?</>,
    code: [css(Q2_CSS)],
    options: ['40px', '70px', '110px', '0px'],
    answer: [1],
    why: (
      <p>
        Bei <C>border-box</C> enthält <C>width</C> Padding und Border. Hier brauchen Padding und Border aber schon 2 × 30 + 2 × 5
        = 70px. Der Inhalt kann nicht unter 0 fallen, also wird die Box breiter als angegeben: 70px. 110px wäre das Ergebnis
        bei <C>content-box</C>.
      </p>
    ),
    lessons: ['box-model'],
    measure: {
      css: Q2_CSS,
      html: Q2_HTML,
      run: (doc) => {
        const w = box(doc, '.box').width;
        const map: Record<number, number> = { 40: 0, 70: 1, 110: 2, 0: 3 };
        return { text: `getBoundingClientRect().width: ${px(w)}`, result: map[Math.round(w)] !== undefined ? [map[Math.round(w)]] : null };
      },
    },
  },
  {
    id: 'leerer-block',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: <>Wie groß ist der Abstand zwischen der Unterkante von A und der Oberkante von B?</>,
    code: [css(Q3_CSS), html(Q3_HTML)],
    options: ['60px', '30px', '40px', '50px'],
    answer: [1],
    why: (
      <p>
        <C>.leer</C> hat keine Höhe, kein Padding, keine Border und keinen Inhalt. Dann fallen seine obere und untere Margin
        zusammen, und zwar auch mit den Margins von A und B. Alle vier Margins grenzen aneinander, die größte gewinnt: 30px.
      </p>
    ),
    lessons: ['margin-collapsing'],
    measure: {
      css: Q3_CSS,
      html: Q3_HTML,
      run: (doc) => {
        const d = box(doc, '.b').top - box(doc, '.a').bottom;
        const map: Record<number, number> = { 60: 0, 30: 1, 40: 2, 50: 3 };
        return { text: `Abstand B.top − A.bottom: ${px(d)}`, result: map[Math.round(d)] !== undefined ? [map[Math.round(d)]] : null };
      },
    },
  },
  {
    id: 'inline-block-leerraum',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: <>Stehen beide Items nebeneinander?</>,
    code: [css(Q4_CSS), html(Q4_HTML)],
    options: [
      <>Ja, 100 + 100 = 200px passt genau.</>,
      <>Nein. Der Zeilenumbruch im HTML wird zu einem Leerzeichen, 200px plus Leerzeichen passen nicht in die Zeile.</>,
      <>Ja, <C>inline-block</C> ignoriert Leerraum im HTML.</>,
    ],
    answer: [1],
    why: (
      <p>
        Leerraum zwischen <C>inline</C>- und <C>inline-block</C>-Elementen wird zu einem Leerzeichen. Die Zeile braucht damit
        etwas mehr als 200px, das zweite Item rutscht in die nächste Zeile. Lösung: Flexbox oder Grid mit <C>gap</C>.
      </p>
    ),
    lessons: ['display'],
    measure: {
      css: Q4_CSS,
      html: Q4_HTML,
      run: (doc) => {
        const [a, b] = Array.from(doc.querySelectorAll('.item')).map((e) => e.getBoundingClientRect());
        const wrapped = b.top > a.top + 1;
        return { text: `Item 2 beginnt ${wrapped ? `${px(b.top - a.top)} tiefer, in der nächsten Zeile` : 'in derselben Zeile'}`, result: wrapped ? [1] : [0] };
      },
    },
  },
  {
    id: 'translate-prozent',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: <>Um wie viele Pixel verschiebt <C>translateX(50%)</C> die Box nach rechts?</>,
    code: [css(Q5_CSS), html(Q5_HTML)],
    options: ['300px, die Hälfte von .track', '100px, die Hälfte der eigenen Breite', '50px'],
    answer: [1],
    why: (
      <p>
        Prozentwerte hängen von der Eigenschaft ab. Bei <C>width</C> ist der Bezug der Containing Block, bei{' '}
        <C>translate</C> die eigene Box: 50 % von 200px = 100px.
      </p>
    ),
    lessons: ['einheiten'],
    measure: {
      css: Q5_CSS,
      html: Q5_HTML,
      run: (doc) => {
        const d = box(doc, '.box').left - box(doc, '.track').left;
        return { text: `Versatz gegenüber .track: ${px(d)}`, result: near(d, 300) ? [0] : near(d, 100) ? [1] : near(d, 50) ? [2] : null };
      },
    },
  },
  {
    id: 'min-content',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: <>Wie breit wird <C>.box</C>?</>,
    code: [css(Q6_CSS), html(Q6_HTML)],
    options: ['120px', 'So breit wie Logo und „Hallo Welt“ in einer Zeile', '0px'],
    answer: [0],
    why: (
      <p>
        <C>min-content</C> ist die schmalste Breite ohne Überlauf: Der Text bricht an jeder möglichen Stelle um. Das breiteste
        unteilbare Stück bestimmt die Breite. Hier ist das das 120px breite Logo, die Wörter sind schmaler.
      </p>
    ),
    lessons: ['intrinsische-groessen'],
    measure: {
      css: Q6_CSS,
      html: Q6_HTML,
      run: (doc) => {
        const w = box(doc, '.box').width;
        return { text: `getBoundingClientRect().width: ${px(w)}`, result: near(w, 120) ? [0] : w < 1 ? [2] : [1] };
      },
    },
  },
  {
    id: 'hidden-clip-scroll',
    area: 'grundlagen',
    kind: 'Vorhersage',
    q: (
      <>
        Ein Skript setzt <C>a.scrollTop = 50</C> und <C>b.scrollTop = 50</C>. Was liefern danach <C>a.scrollTop</C> und{' '}
        <C>b.scrollTop</C>?
      </>
    ),
    code: [css(Q7_CSS), html(Q7_HTML)],
    options: ['50 und 50', '50 und 0', '0 und 0', '0 und 50'],
    answer: [1],
    why: (
      <p>
        <C>hidden</C> zeigt keine Scrollbalken, macht die Box aber zum Scroll-Container. Per Skript und Fokus lässt sie sich
        scrollen. <C>clip</C> schneidet nur ab und verbietet jedes Scrollen, <C>scrollTop</C> bleibt 0.
      </p>
    ),
    lessons: ['overflow-umbruch'],
    measure: {
      css: Q7_CSS,
      html: Q7_HTML,
      run: (doc) => {
        const a = $(doc, '.a');
        const b = $(doc, '.b');
        a.scrollTop = 50;
        b.scrollTop = 50;
        const key = `${Math.round(a.scrollTop)}/${Math.round(b.scrollTop)}`;
        const map: Record<string, number> = { '50/50': 0, '50/0': 1, '0/0': 2, '0/50': 3 };
        return { text: `a.scrollTop: ${a.scrollTop}, b.scrollTop: ${b.scrollTop}`, result: map[key] !== undefined ? [map[key]] : null };
      },
    },
  },

  /* ---------------- Selektoren, Kaskade und Vererbung */
  {
    id: 'kombinator-plus',
    area: 'selektoren-kaskade',
    kind: 'Vorhersage',
    q: <>Wie viele Elemente trifft <C>.list li + li</C>?</>,
    code: [html(Q8_HTML)],
    options: ['2', '3', '4', '5'],
    answer: [1],
    why: (
      <p>
        Das Leerzeichen heißt „irgendwo in <C>.list</C>“, also auch in der inneren Liste. <C>+</C> verlangt ein{' '}
        <C>li</C> direkt davor. Treffer: B, C und B2. A und B1 sind jeweils das erste Kind. Mit <C>.list &gt; li + li</C>{' '}
        wären es nur B und C.
      </p>
    ),
    lessons: ['selektoren'],
    measure: {
      css: Q8_CSS,
      html: Q8_HTML,
      run: (doc) => {
        const hits = Array.from(doc.querySelectorAll('.list li + li')).map((e) => e.firstChild?.textContent?.trim() ?? '');
        const map: Record<number, number> = { 2: 0, 3: 1, 4: 2, 5: 3 };
        return { text: `querySelectorAll: ${hits.length} Treffer (${hits.join(', ')})`, result: map[hits.length] !== undefined ? [map[hits.length]] : null };
      },
    },
  },
  {
    id: 'nth-child-bereich',
    area: 'selektoren-kaskade',
    kind: 'Vorhersage',
    q: <>Welche Einträge werden blau?</>,
    code: [css(Q9_CSS), html(Q9_HTML)],
    options: ['2, 3 und 4', '2 bis 6', '1 bis 4', 'Keiner, die Bedingungen widersprechen sich.'],
    answer: [0],
    why: (
      <p>
        Beide Pseudoklassen müssen am selben Element gelten. <C>n + 2</C> trifft ab Position 2, <C>-n + 4</C> die ersten
        vier. Die Schnittmenge sind die Positionen 2 bis 4. So schreibst du einen Bereich.
      </p>
    ),
    lessons: ['pseudoklassen-pseudoelemente'],
    measure: {
      css: Q9_CSS,
      html: Q9_HTML,
      run: (doc) => {
        const hits = Array.from(doc.querySelectorAll('li:nth-child(n + 2):nth-child(-n + 4)')).map((e) => e.textContent);
        const key = hits.join(',');
        const map: Record<string, number> = { '2,3,4': 0, '2,3,4,5,6': 1, '1,2,3,4': 2, '': 3 };
        return { text: `Getroffen: ${key || 'nichts'}`, result: map[key] !== undefined ? [map[key]] : null };
      },
    },
  },
  {
    id: 'id-als-attribut',
    area: 'selektoren-kaskade',
    kind: 'Vorhersage',
    q: <>Welche Farbe hat der Absatz?</>,
    code: [css(Q10_CSS), html(Q10_HTML)],
    options: [
      <>Rot, weil es um die ID geht und IDs gewinnen.</>,
      <>
        Grün. <C>[id=&quot;intro&quot;]</C> ist ein Attributselektor und zählt in der Klassen-Spalte: (0, 1, 0) gegen (0, 1, 1).
      </>,
      <>Rot, weil die Regel später steht.</>,
    ],
    answer: [1],
    why: (
      <p>
        Nur <C>#intro</C> zählt in der ID-Spalte. Ein Attributselektor zählt wie eine Klasse, auch wenn er das{' '}
        <C>id</C>-Attribut prüft. <C>p.lead</C> hat zusätzlich einen Typselektor und gewinnt, bevor die Reihenfolge gefragt
        wird. Manche Teams nutzen genau das, um IDs mit niedriger Spezifität anzusprechen.
      </p>
    ),
    lessons: ['spezifitaet'],
    measure: {
      css: Q10_CSS,
      html: Q10_HTML,
      run: (doc) => {
        const c = cs(doc, 'p').color;
        return { text: `getComputedStyle: color ${colorText(c)}`, result: COLOR_NAMES[c] === 'grün' ? [1] : COLOR_NAMES[c] === 'rot' ? [0] : null };
      },
    },
  },
  {
    id: 'style-gegen-important',
    area: 'selektoren-kaskade',
    kind: 'Richtig oder falsch',
    q: <>Der Text ist rot, weil das <C>style</C>-Attribut jede Regel aus dem Stylesheet schlägt.</>,
    code: [css(Q11_CSS), html(Q11_HTML)],
    options: ['Richtig', 'Falsch'],
    answer: [1],
    why: (
      <p>
        Falsch, der Text ist blau. Die Kaskade prüft zuerst Herkunft und Wichtigkeit, erst danach das <C>style</C>-Attribut.
        Eine <C>!important</C>-Deklaration des Autors schlägt jede normale Deklaration, auch die im <C>style</C>-Attribut.
        Erst <C>style=&quot;color: red !important&quot;</C> würde gewinnen.
      </p>
    ),
    lessons: ['kaskade'],
    measure: {
      css: Q11_CSS,
      html: Q11_HTML,
      run: (doc) => {
        const c = cs(doc, 'p').color;
        return { text: `getComputedStyle: color ${colorText(c)}`, result: COLOR_NAMES[c] === 'blau' ? [1] : COLOR_NAMES[c] === 'rot' ? [0] : null };
      },
    },
  },
  {
    id: 'inherit-initial',
    area: 'selektoren-kaskade',
    kind: 'Vorhersage',
    q: <>Welche Werte bekommt der Absatz?</>,
    code: [css(Q12_CSS), html(Q12_HTML)],
    options: [
      'padding 20px, Farbe Rot',
      <>padding 20px, Farbe Schwarz (Anfangswert <C>canvastext</C>)</>,
      'padding 0, Farbe Rot',
      'padding 0, Farbe Schwarz',
    ],
    answer: [1],
    why: (
      <p>
        <C>inherit</C> holt den Wert der Eltern auch bei Eigenschaften, die sonst nicht vererbt werden, wie{' '}
        <C>padding</C>. <C>initial</C> setzt den Anfangswert aus der Spezifikation. Bei <C>color</C> ist das{' '}
        <C>canvastext</C>, im hellen Farbschema Schwarz. Es ist nicht der Wert der Eltern.
      </p>
    ),
    lessons: ['vererbung'],
    measure: {
      css: Q12_CSS,
      html: Q12_HTML,
      run: (doc) => {
        const s = cs(doc, '.box > p');
        const pad = s.paddingTop === '20px';
        const color = COLOR_NAMES[s.color];
        const idx = pad && color === 'rot' ? 0 : pad && color === 'schwarz' ? 1 : !pad && color === 'rot' ? 2 : !pad && color === 'schwarz' ? 3 : -1;
        return { text: `padding-top ${s.paddingTop}, color ${colorText(s.color)}`, result: idx >= 0 ? [idx] : null };
      },
    },
  },
  {
    id: 'ungueltige-liste',
    area: 'selektoren-kaskade',
    kind: 'Fehlersuche',
    q: <>In Chrome bekommt das Feld weder beim Fokus noch bei falscher Eingabe einen roten Rahmen. Warum?</>,
    code: [css(Q13_CSS)],
    options: [
      <><C>:user-invalid</C> gibt es nicht.</>,
      <>
        Chrome kennt <C>:-moz-ui-invalid</C> nicht. Ein ungültiger Teil verwirft die ganze Selektorliste. In{' '}
        <C>:is(…)</C> gepackt, bliebe der Rest gültig.
      </>,
      <><C>outline</C> wirkt nicht auf Formularfelder.</>,
      <>Die Spezifität ist zu niedrig.</>,
    ],
    answer: [1],
    why: (
      <p>
        In einer normalen Selektorliste macht ein unbekannter Teil die ganze Regel ungültig. Nur <C>:is()</C> und{' '}
        <C>:where()</C> nehmen eine „forgiving selector list“ und ignorieren das unbekannte Argument. Also:{' '}
        <C>.field:is(:focus-visible, :user-invalid, :-moz-ui-invalid)</C>, oder die Firefox-Variante als eigene Regel.
      </p>
    ),
    lessons: ['is-where-not', 'selektoren'],
    measure: {
      css: Q13_CSS,
      html: Q13_HTML,
      run: (doc) => {
        const sheet = (doc.getElementById('cat-css') as HTMLStyleElement | null)?.sheet;
        const n = sheet?.cssRules.length ?? -1;
        if (n === 0) return { text: 'Regeln im Stylesheet: 0. Der Browser hat die ganze Regel verworfen.', result: [1] };
        return {
          text: `Regeln im Stylesheet: ${n}. Dein Browser hat die Regel behalten.`,
          result: null,
          note: 'Dein Browser kennt offenbar alle drei Pseudoklassen (z.B. Firefox mit :-moz-ui-invalid). Deshalb bleibt die Regel hier gültig. In Chrome wird sie verworfen.',
        };
      },
    },
  },
  {
    id: 'has-vorgaenger',
    area: 'selektoren-kaskade',
    kind: 'Mehrfachauswahl',
    q: <>Welche Einträge werden grau?</>,
    code: [css(Q14_CSS), html(Q14_HTML)],
    options: ['1', '2', '3', '4'],
    answer: [0, 1],
    why: (
      <p>
        <C>li:has(~ .active)</C> wählt jedes <C>li</C>, nach dem irgendwo ein Geschwister mit <C>.active</C> folgt. Das sind 1 und
        2. Kombinatoren allein gehen nur nach rechts. Mit <C>:has()</C> erreichst du frühere Geschwister. Mit <C>+</C> statt{' '}
        <C>~</C> wäre es nur der direkte Vorgänger 2.
      </p>
    ),
    lessons: ['has-selektor'],
    measure: {
      css: Q14_CSS,
      html: Q14_HTML,
      run: (doc) => {
        const all = Array.from(doc.querySelectorAll('li'));
        const hits = all.map((li, i) => (li.matches('li:has(~ .active)') ? i : -1)).filter((i) => i >= 0);
        return { text: `Getroffen: ${hits.map((i) => i + 1).join(', ') || 'nichts'}`, result: hits };
      },
    },
  },
  {
    id: 'layer-wieder-geoeffnet',
    area: 'selektoren-kaskade',
    kind: 'Vorhersage',
    q: <>Welche Farbe hat der Absatz?</>,
    code: [css(Q15_CSS)],
    options: ['Grün, die Regel steht zuletzt.', 'Blau', 'Rot'],
    answer: [1],
    why: (
      <p>
        Die Reihenfolge der Layer entsteht beim ersten Auftreten: erst <C>base</C>, dann <C>theme</C>. Der später erneut
        geöffnete <C>base</C>-Block behält seinen Platz. <C>theme</C> steht damit über <C>base</C>, bevor Spezifität oder
        Reihenfolge der Regeln zählen. Innerhalb von <C>base</C> schlägt Grün das Rot, das hilft aber nicht.
      </p>
    ),
    lessons: ['cascade-layers'],
    measure: {
      css: Q15_CSS,
      html: Q15_HTML,
      run: (doc) => {
        const c = cs(doc, 'p').color;
        const n = COLOR_NAMES[c];
        return { text: `getComputedStyle: color ${colorText(c)}`, result: n === 'grün' ? [0] : n === 'blau' ? [1] : n === 'rot' ? [2] : null };
      },
    },
  },

  /* ---------------- Positionierung und Dokumentfluss */
  {
    id: 'bfc-neben-float',
    area: 'positionierung',
    kind: 'Richtig oder falsch',
    q: <><C>.text</C> ist 400px breit. Ihre Box liegt unter dem Float, nur ihr Text weicht aus.</>,
    code: [css(Q16_CSS), html(Q16_HTML)],
    options: ['Richtig', 'Falsch'],
    answer: [1],
    why: (
      <p>
        Falsch. Ohne <C>display: flow-root</C> wäre es richtig: Ein Float verkürzt nur die Zeilenboxen, die Block-Box liegt
        darunter. Ein neuer Block Formatting Context darf aber laut CSS 2.2 nicht mit Floats überlappen. Die Box rückt neben
        den Float und ist 300px breit.
      </p>
    ),
    lessons: ['normal-flow', 'float-clear'],
    measure: {
      css: Q16_CSS,
      html: Q16_HTML,
      run: (doc) => {
        const t = box(doc, '.text');
        const w = box(doc, '.wrap');
        return { text: `.text: Breite ${px(t.width)}, beginnt ${px(t.left - w.left)} rechts vom Rand`, result: near(t.width, 400) ? [0] : [1] };
      },
    },
  },
  {
    id: 'inset-margin-auto',
    area: 'positionierung',
    kind: 'Vorhersage',
    q: <>Wo liegt <C>.dot</C>?</>,
    code: [css(Q17_CSS)],
    options: ['Oben links in .stage', 'Genau in der Mitte von .stage', 'Über die ganze Fläche gestreckt, 300 × 200px'],
    answer: [1],
    why: (
      <p>
        <C>inset: 0</C> spannt die Box zwischen alle vier Kanten des Containing Blocks. Mit fester Größe bleibt Platz übrig, und{' '}
        <C>margin: auto</C> verteilt ihn gleichmäßig. Die Box sitzt bei (100, 75) in der Mitte.
      </p>
    ),
    lessons: ['position'],
    measure: {
      css: Q17_CSS,
      html: Q17_HTML,
      run: (doc) => {
        const d = box(doc, '.dot');
        const s = box(doc, '.stage');
        const x = d.left - s.left;
        const y = d.top - s.top;
        const result = near(d.width, 300) ? [2] : near(x, 0) && near(y, 0) ? [0] : near(x, 100) && near(y, 75) ? [1] : null;
        return { text: `.dot: ${px(d.width)} × ${px(d.height)} bei (${r1(x)}, ${r1(y)})`, result };
      },
    },
  },
  {
    id: 'sticky-ohne-spielraum',
    area: 'positionierung',
    kind: 'Vorhersage',
    q: <>Die Messung scrollt <C>.scroller</C> um 80px nach unten. Wo steht die Überschrift danach?</>,
    code: [css(Q18_CSS), html(Q18_HTML)],
    options: [
      'Sie klebt oben im Scroller.',
      <>Sie ist mit <C>.wrap</C> nach oben weggescrollt.</>,
      'Sie springt ans Ende des Scrollers.',
    ],
    answer: [1],
    why: (
      <p>
        Ein Sticky-Element verlässt nie seinen Containing Block, hier <C>.wrap</C>. <C>.wrap</C> ist genau so hoch wie die
        Überschrift, es gibt keinen Spielraum. Beide scrollen zusammen weg. Ziehst du <C>position: sticky</C> an{' '}
        <C>.wrap</C> oder gibst du <C>.wrap</C> mehr Höhe, klebt der Kopf.
      </p>
    ),
    lessons: ['sticky'],
    measure: {
      css: Q18_CSS,
      html: Q18_HTML,
      run: (doc) => {
        const sc = $(doc, '.scroller');
        sc.scrollTop = 80;
        const d = box(doc, '.head').top - sc.getBoundingClientRect().top;
        return { text: `Nach scrollTop = 80: Überschrift ${px(d)} relativ zur Oberkante des Scrollers`, result: near(d, 0, 1) ? [0] : d < -1 ? [1] : [2] };
      },
    },
  },
  {
    id: 'negativer-z-index',
    area: 'positionierung',
    kind: 'Vorhersage',
    q: <>Ist die magentafarbene Fläche <C>.deko</C> zu sehen?</>,
    code: [css(Q19_CSS), html(Q19_HTML)],
    options: [
      'Ja, hinter dem Text, aber über dem gelben Hintergrund der Karte.',
      <>Nein. Sie liegt hinter dem Hintergrund der Karte, weil <C>.card</C> keinen Stacking Context bildet.</>,
      'Ja, über allem.',
    ],
    answer: [1],
    why: (
      <p>
        <C>.card</C> ist positioniert, hat aber <C>z-index: auto</C> und bildet keinen Stacking Context. <C>.deko</C> gehört
        deshalb zum Kontext der Wurzel. Dort werden negative z-Indizes vor den Hintergründen der Blöcke gemalt, also unter dem
        Gelb der Karte. Mit <C>isolation: isolate</C> an <C>.card</C> landet die Fläche über dem Gelb und unter dem Text.
      </p>
    ),
    lessons: ['stacking-context'],
    measure: {
      css: Q19_CSS,
      html: Q19_HTML,
      run: (doc) => {
        const d = box(doc, '.deko');
        const el = doc.elementFromPoint(d.right - 4, d.bottom - 4);
        const name = el ? `${el.localName}${el.className ? '.' + el.className : ''}` : 'nichts';
        return { text: `elementFromPoint in der Ecke von .deko: ${name}`, result: el?.classList.contains('card') ? [1] : el?.classList.contains('deko') ? [0] : null };
      },
    },
  },
  {
    id: 'clearance',
    area: 'positionierung',
    kind: 'Vorhersage',
    q: <>Wie weit liegt die Oberkante von <C>.next</C> unter der Oberkante von <C>.wrap</C>?</>,
    code: [css(Q20_CSS), html(Q20_HTML)],
    options: ['100px', '120px', '20px'],
    answer: [0],
    why: (
      <p>
        <C>clear: left</C> schiebt <C>.next</C> unter den Float. Der Browser fügt dafür Clearance ein, gerade so viel, dass die
        Border-Kante von <C>.next</C> unter dem Float liegt. Die 20px Margin stecken in diesen 100px, sie kommen nicht dazu.
        Abstand zum Float gehört deshalb als <C>margin-bottom</C> an den Float.
      </p>
    ),
    lessons: ['float-clear'],
    measure: {
      css: Q20_CSS,
      html: Q20_HTML,
      run: (doc) => {
        const d = box(doc, '.next').top - box(doc, '.wrap').top;
        return { text: `.next.top − .wrap.top: ${px(d)}`, result: near(d, 100) ? [0] : near(d, 120) ? [1] : near(d, 20) ? [2] : null };
      },
    },
  },
  {
    id: 'verstecken-platz',
    area: 'positionierung',
    kind: 'Vorhersage',
    q: <>Wie weit liegt die Oberkante von <C>.end</C> unter der Oberkante von <C>.wrap</C>?</>,
    code: [css(Q21_CSS), html(Q21_HTML)],
    options: ['0px', '40px', '80px', '120px'],
    answer: [2],
    why: (
      <p>
        <C>display: none</C> erzeugt keine Box und belegt keinen Platz. <C>visibility: hidden</C> und <C>opacity: 0</C>{' '}
        behalten ihre Box. B und C belegen also je 40px.
      </p>
    ),
    lessons: ['verstecken'],
    measure: {
      css: Q21_CSS,
      html: Q21_HTML,
      run: (doc) => {
        const d = box(doc, '.end').top - box(doc, '.wrap').top;
        const map: Record<number, number> = { 0: 0, 40: 1, 80: 2, 120: 3 };
        return { text: `.end.top − .wrap.top: ${px(d)}`, result: map[Math.round(d)] !== undefined ? [map[Math.round(d)]] : null };
      },
    },
  },

  /* ---------------- Flexbox */
  {
    id: 'align-items-center-breite',
    area: 'flexbox',
    kind: 'Vorhersage',
    q: <>Wie breit ist <C>.cta</C>?</>,
    code: [css(Q22_CSS), html(Q22_HTML)],
    options: ['300px, Flex Items werden immer gestreckt.', <>So breit wie ihr Text: <C>align-items: center</C> ersetzt das Strecken.</>, '0px'],
    answer: [1],
    why: (
      <p>
        In <C>column</C> ist die Querachse waagerecht. Gestreckt wird nur bei <C>align-items: normal</C> bzw.{' '}
        <C>stretch</C>. Mit <C>center</C> ist das Item so breit wie sein Inhalt und steht in der Mitte. Ein Button, der volle
        Breite haben soll, braucht dann <C>align-self: stretch</C>.
      </p>
    ),
    lessons: ['flexbox-grundlagen'],
    measure: {
      css: Q22_CSS,
      html: Q22_HTML,
      run: (doc) => {
        const w = box(doc, '.cta').width;
        return { text: `getBoundingClientRect().width: ${px(w)}`, result: near(w, 300) ? [0] : w < 1 ? [2] : [1] };
      },
    },
  },
  {
    id: 'shrink-gewichtet',
    area: 'flexbox',
    kind: 'Vorhersage',
    q: <>Wie breit werden <C>.a</C> und <C>.b</C>?</>,
    code: [css(Q23_CSS)],
    options: ['.a 0px, .b 300px', '.a 100px, .b 200px', '.a 50px, .b 250px', '.a 150px, .b 150px'],
    answer: [1],
    why: (
      <p>
        Die Basisgrößen sind 600px, 300px zu viel. Beim Schrumpfen zählt <C>flex-shrink</C> mal Basisgröße: 1 × 200 gegen 1 ×
        400. <C>.a</C> gibt ein Drittel ab (100px), <C>.b</C> zwei Drittel (200px). Ergebnis 100px und 200px. Gleich viel
        abgeben (je 150px) würden die Items nur beim Wachsen.
      </p>
    ),
    lessons: ['flex-groessen'],
    measure: {
      css: Q23_CSS,
      html: Q23_HTML,
      run: (doc) => {
        const a = box(doc, '.a').width;
        const b = box(doc, '.b').width;
        const result = near(a, 0) ? [0] : near(a, 100) ? [1] : near(a, 50) ? [2] : near(a, 150) ? [3] : null;
        return { text: `.a: ${px(a)}, .b: ${px(b)}`, result };
      },
    },
  },
  {
    id: 'width-deckelt-minimum',
    area: 'flexbox',
    kind: 'Vorhersage',
    q: <>Wie breit wird <C>.a</C>?</>,
    code: [css(Q24_CSS), html(Q24_HTML)],
    options: ['300px, wegen der automatischen Mindestgröße', '100px', '50px'],
    answer: [1],
    why: (
      <p>
        Die automatische Mindestgröße ist die min-content-Größe (300px), aber gedeckelt durch eine feste <C>width</C>. Das
        Minimum von <C>.a</C> ist also 50px. <C>flex: 1</C> startet bei 0 und teilt die 200px: je 100px. Der breite Inhalt
        läuft über. Ohne <C>width: 50px</C> wäre <C>.a</C> 300px breit. <C>flex-basis</C> deckelt das Minimum nicht, nur{' '}
        <C>width</C>.
      </p>
    ),
    lessons: ['flex-min-width'],
    measure: {
      css: Q24_CSS,
      html: Q24_HTML,
      run: (doc) => {
        const a = box(doc, '.a').width;
        return { text: `.a: ${px(a)}`, result: near(a, 300) ? [0] : near(a, 100) ? [1] : near(a, 50) ? [2] : null };
      },
    },
  },

  /* ---------------- CSS Grid */
  {
    id: 'implizite-zeilen',
    area: 'grid',
    kind: 'Vorhersage',
    q: <>Wie hoch ist <C>.grid</C>?</>,
    code: [css(Q25_CSS), html(Q25_HTML)],
    options: ['150px', '90px', '50px', '60px'],
    answer: [1],
    why: (
      <p>
        Das explizite Grid hat eine Zeile mit 50px. Für Item 2 und 3 legt der Browser implizite Zeilen an. Ihre Größe kommt
        aus <C>grid-auto-rows</C>: 50 + 20 + 20 = 90px.
      </p>
    ),
    lessons: ['grid-grundlagen'],
    measure: {
      css: Q25_CSS,
      html: Q25_HTML,
      run: (doc) => {
        const h = box(doc, '.grid').height;
        const map: Record<number, number> = { 150: 0, 90: 1, 50: 2, 60: 3 };
        return { text: `Höhe: ${px(h)}, grid-template-rows: ${cs(doc, '.grid').gridTemplateRows}`, result: map[Math.round(h)] !== undefined ? [map[Math.round(h)]] : null };
      },
    },
  },
  {
    id: 'fit-content-spur',
    area: 'grid',
    kind: 'Vorhersage',
    q: <>Wie breit ist die erste Spalte?</>,
    code: [css(Q26_CSS), html(Q26_HTML)],
    options: ['100px', '150px', 'So breit wie beide Chips nebeneinander (gut 200px)', '250px'],
    answer: [1],
    why: (
      <p>
        <C>fit-content(150px)</C> ist so breit wie der Inhalt, höchstens 150px, aber nie schmaler als das Minimum aus dem
        Inhalt. Nebeneinander bräuchten die Chips gut 200px, das kleinste Minimum ist ein Chip mit 100px. Also 150px, und der
        zweite Chip bricht in die nächste Zeile.
      </p>
    ),
    lessons: ['grid-fr-minmax'],
    measure: {
      css: Q26_CSS,
      html: Q26_HTML,
      run: (doc) => {
        const cols = cs(doc, '.grid').gridTemplateColumns;
        const first = parseFloat(cols);
        return { text: `grid-template-columns: ${cols}`, result: near(first, 100) ? [0] : near(first, 150) ? [1] : near(first, 250) ? [3] : first > 195 && first < 215 ? [2] : null };
      },
    },
  },
  {
    id: 'auto-fill-festes-max',
    area: 'grid',
    kind: 'Vorhersage',
    q: <>Wie viele Spalten entstehen, und wie breit sind sie?</>,
    code: [css(Q27_CSS)],
    options: ['4 Spalten, gezählt mit 100px und dann gestreckt', '3 Spalten mit je 150px', '2 Spalten mit je 245px', '4 Spalten mit je 100px'],
    answer: [1],
    why: (
      <p>
        Ist das Maximum in <C>minmax()</C> fest, zählt der Browser damit: 3 × 150 + 2 × 10 = 470px passen, 4 Spalten nicht.
        Die Spuren wachsen bis zu ihrem Maximum. Bei <C>auto-fill</C> bleibt die leere dritte Spur stehen, rechts bleiben 30px
        frei.
      </p>
    ),
    lessons: ['auto-fit-auto-fill'],
    measure: {
      css: Q27_CSS,
      html: Q27_HTML,
      run: (doc) => {
        const cols = cs(doc, '.grid').gridTemplateColumns;
        const list = cols.split(' ').map(parseFloat);
        let result: number[] | null = null;
        if (list.length === 3 && list.every((w) => near(w, 150))) result = [1];
        else if (list.length === 2) result = [2];
        else if (list.length === 4) result = list.every((w) => near(w, 100)) ? [3] : [0];
        return { text: `grid-template-columns: ${cols}`, result };
      },
    },
  },
  {
    id: 'letzte-zeile-flex-grid',
    area: 'grid',
    kind: 'Vorhersage',
    q: <>Wie breit ist jeweils die dritte Karte?</>,
    code: [css(Q28_CSS), html(Q28_HTML)],
    options: ['A 340px, B 165px', 'A 165px, B 165px', 'A 340px, B 340px', 'A 165px, B 340px'],
    answer: [0],
    why: (
      <p>
        In beiden passen zwei Karten in die erste Zeile (150 + 10 + 150 = 310px), die dritte bricht um. In Flexbox ist jede
        Zeile eine eigene Flex-Linie: Die dritte Karte ist allein und wächst auf 340px. Grid hat Spalten: Die dritte Karte
        landet in der ersten Spalte und ist so breit wie die Karten darüber, (340 − 10) ÷ 2 = 165px.
      </p>
    ),
    lessons: ['flexbox-oder-grid'],
    measure: {
      css: Q28_CSS,
      html: Q28_HTML,
      run: (doc) => {
        const a = box(doc, '.a > div:nth-child(3)').width;
        const b = box(doc, '.b > div:nth-child(3)').width;
        const ka = near(a, 340) ? 'A340' : near(a, 165) ? 'A165' : '?';
        const kb = near(b, 340) ? 'B340' : near(b, 165) ? 'B165' : '?';
        const map: Record<string, number> = { A340B165: 0, A165B165: 1, A340B340: 2, A165B340: 3 };
        const key = ka + kb;
        return { text: `Dritte Karte: A ${px(a)}, B ${px(b)}`, result: map[key] !== undefined ? [map[key]] : null };
      },
    },
  },

  /* ---------------- Responsive Design */
  {
    id: 'grenze-768',
    area: 'responsive',
    kind: 'Mehrfachauswahl',
    q: <>Der Viewport ist genau 768px breit. Welche Media Queries treffen zu?</>,
    options: Q29_QUERIES.map((qq) => <C key={qq}>{qq}</C>),
    answer: [0, 3, 4],
    why: (
      <p>
        <C>min-width</C> und <C>max-width</C> schließen die Grenze ein. Bei 768px gelten also <C>(min-width: 768px)</C> und{' '}
        <C>(max-width: 768px)</C> gleichzeitig. Die Range-Syntax kennt <C>&lt;</C> ohne Gleichheit:{' '}
        <C>(width &lt; 768px)</C> und <C>(width &gt;= 768px)</C> grenzen lückenlos aneinander, ohne zu überlappen.
      </p>
    ),
    lessons: ['responsive-grundlagen'],
    measure: {
      css: `/* Die Messung fragt matchMedia im 768px breiten iframe */`,
      html: `<p>Viewport dieses iframes: 768px</p>`,
      width: 768,
      run: (doc) => {
        const w = doc.defaultView!;
        const hits = Q29_QUERIES.map((qq, i) => (w.matchMedia(qq).matches ? i : -1)).filter((i) => i >= 0);
        return { text: `innerWidth ${w.innerWidth}px. Trifft zu: ${hits.map((i) => Q29_QUERIES[i]).join(', ') || 'keine'}`, result: w.innerWidth === 768 ? hits : null };
      },
    },
  },
  {
    id: 'cqi-content-box',
    area: 'responsive',
    kind: 'Vorhersage',
    q: <>Wie breit ist <C>.half</C>?</>,
    code: [css(Q30_CSS), html(Q30_HTML)],
    options: ['200px', '180px', '160px', <>Die Hälfte des Viewports, weil <C>cqi</C> nur in <C>@container</C> gilt</>],
    answer: [1],
    why: (
      <p>
        <C>cqi</C> ist 1 % der Inline-Größe des Query Containers. Gemessen wird dessen Content Box, ohne Padding und Border:
        400 − 2 × 20 = 360px. 50cqi sind 180px. Container-Einheiten funktionieren in jeder Eigenschaft, nicht nur in{' '}
        <C>@container</C>.
      </p>
    ),
    lessons: ['container-queries'],
    measure: {
      css: Q30_CSS,
      html: Q30_HTML,
      run: (doc) => {
        const w = box(doc, '.half').width;
        return { text: `.half: ${px(w)}`, result: near(w, 200) ? [0] : near(w, 180) ? [1] : near(w, 160) ? [2] : [3] };
      },
    },
  },

  /* ---------------- Animationen */
  {
    id: 'transition-pro-eigenschaft',
    area: 'animation',
    kind: 'Vorhersage',
    q: <>Die Klasse <C>on</C> kommt dazu. Für wie viele Eigenschaften startet eine Transition?</>,
    code: [css(Q31_CSS)],
    options: ['1', '2', '3'],
    answer: [1],
    why: (
      <p>
        Nur Eigenschaften in <C>transition-property</C> bekommen eine Transition, hier <C>background-color</C> und{' '}
        <C>transform</C>. <C>color</C> springt sofort auf Weiß. Die Verzögerung von <C>transform</C> ändert nichts daran,
        dass die Transition gleich beim Wechsel angelegt wird.
      </p>
    ),
    lessons: ['transitions'],
    measure: {
      css: Q31_CSS,
      html: Q31_HTML,
      run: (doc) => {
        const el = $(doc, '.btn');
        doc.defaultView!.getComputedStyle(el).color; // Ausgangszustand berechnen lassen
        el.classList.add('on');
        const props = el
          .getAnimations()
          .map((a) => ('transitionProperty' in a ? (a as CSSTransition).transitionProperty : a.constructor.name));
        const map: Record<number, number> = { 1: 0, 2: 1, 3: 2 };
        return { text: `getAnimations(): ${props.length} (${props.join(', ') || 'keine'})`, result: map[props.length] !== undefined ? [map[props.length]] : null };
      },
    },
  },
  {
    id: 'will-change-fixed',
    area: 'animation',
    kind: 'Richtig oder falsch',
    q: (
      <>
        <C>.toast</C> sitzt oben am Viewport. <C>will-change</C> ist nur ein Hinweis an den Browser und ändert das Layout
        nicht.
      </>
    ),
    code: [css(Q32_CSS), html(Q32_HTML)],
    options: ['Richtig', 'Falsch'],
    answer: [1],
    why: (
      <p>
        Falsch. <C>will-change: transform</C> wirkt sofort so, als hätte <C>.panel</C> ein <C>transform</C>: Es entsteht ein
        Stacking Context, und <C>.panel</C> wird Containing Block für <C>position: fixed</C>. Der Hinweis sitzt oben in{' '}
        <C>.panel</C>, 60px tiefer. Das ist ein Grund mehr, <C>will-change</C> nur gezielt zu setzen.
      </p>
    ),
    lessons: ['performante-animationen', 'position'],
    measure: {
      css: Q32_CSS,
      html: Q32_HTML,
      run: (doc) => {
        const t = box(doc, '.toast').top;
        const p = box(doc, '.panel').top;
        return { text: `.toast.top: ${px(t)}, .panel.top: ${px(p)}`, result: near(t, 0) ? [0] : near(t, p) ? [1] : null };
      },
    },
  },

  /* ---------------- Modernes CSS */
  {
    id: 'var-in-media',
    area: 'modernes-css',
    kind: 'Fehlersuche',
    q: <>Die Navigation wird auch auf breiten Bildschirmen nie zur Flex-Zeile. Warum?</>,
    code: [css(Q33_CSS)],
    options: [
      <><C>--bp</C> muss mit <C>@property</C> registriert sein.</>,
      <><C>var()</C> gilt nur in Eigenschaftswerten, nicht in Media Queries. Die Bedingung ist ungültig und trifft nie zu.</>,
      <>Custom Properties in <C>:root</C> werden nicht vererbt.</>,
      <><C>min-width</C> braucht in Media Queries <C>em</C>.</>,
    ],
    answer: [1],
    why: (
      <p>
        Custom Properties hängen an Elementen, eine Media Query fragt aber das Fenster. Deshalb gilt <C>var()</C> nur in
        Eigenschaftswerten, nicht in Selektoren, Eigenschaftsnamen, Media oder Container Queries. Der Breakpoint muss als feste
        Zahl dastehen. Wer ihn teilen will, braucht ein Build-Werkzeug.
      </p>
    ),
    lessons: ['custom-properties'],
    measure: {
      css: Q33_CSS,
      html: Q33_HTML,
      width: 700,
      run: (doc) => {
        const d = cs(doc, '.nav').display;
        return { text: `Viewport ${doc.defaultView!.innerWidth}px, .nav display: ${d}`, result: d === 'flex' ? null : [1] };
      },
    },
  },
  {
    id: 'fallback-reihenfolge',
    area: 'modernes-css',
    kind: 'Fehlersuche',
    q: <>Alte Browser sollen <C>#c21366</C> zeigen, neue die OKLCH-Farbe. Auch neue zeigen aber <C>#c21366</C>. Warum?</>,
    code: [css(Q34_CSS)],
    options: [
      <>OKLCH braucht immer <C>@supports</C>.</>,
      'Die Reihenfolge ist vertauscht. Beide Zeilen sind gültig, also gewinnt die spätere. Erst alt, dann neu.',
      <><C>#c21366</C> ist spezifischer als <C>oklch()</C>.</>,
    ],
    answer: [1],
    why: (
      <p>
        Der Kaskaden-Fallback lebt davon, dass ein alter Browser die neue Zeile verwirft. Ein neuer Browser versteht beide, und
        die spätere gewinnt. Deshalb: erst der alte Wert, dann der neue.
      </p>
    ),
    lessons: ['supports-fallbacks'],
    measure: {
      css: Q34_CSS,
      html: Q34_HTML,
      run: (doc) => {
        const c = cs(doc, '.title').color;
        return { text: `getComputedStyle: color ${colorText(c)}`, result: c === 'rgb(194, 19, 102)' ? [1] : null };
      },
    },
  },

  /* ---------------- Architektur */
  {
    id: 'bem-modifier-reihenfolge',
    area: 'architektur',
    kind: 'Fehlersuche',
    q: <>Der Button soll rot sein, ist aber grau. Warum?</>,
    code: [css(Q35_CSS), html(Q35_HTML)],
    options: [
      'Der Modifier muss im class-Attribut zuerst stehen.',
      'Beide Selektoren haben (0, 1, 0). Bei Gleichstand gewinnt die spätere Regel. Der Modifier gehört hinter die Basisregel.',
      'Zwei Bindestriche sind in Klassennamen ungültig.',
    ],
    answer: [1],
    why: (
      <p>
        BEM hält fast alle Selektoren auf (0, 1, 0). Dann entscheidet die Reihenfolge im Stylesheet, nicht die im{' '}
        <C>class</C>-Attribut. Modifier stehen deshalb hinter der Basisregel ihres Blocks.
      </p>
    ),
    lessons: ['stylesheets-strukturieren'],
    measure: {
      css: Q35_CSS,
      html: Q35_HTML,
      run: (doc) => {
        const c = cs(doc, '.btn').backgroundColor;
        return { text: `background-color: ${colorText(c)}`, result: COLOR_NAMES[c] === 'grau' ? [1] : null };
      },
    },
  },
  {
    id: 'tailwind-spacing',
    area: 'architektur',
    kind: 'Einfachauswahl',
    q: (
      <>
        Ein Projekt setzt in Tailwind CSS 4 <C>{'@theme { --spacing: 0.5rem; }'}</C>. Wie groß ist das Padding von{' '}
        <C>p-4</C> bei 16px Grundschrift?
      </>
    ),
    code: [css(Q36_CSS)],
    options: ['16px', '32px', '4px', '8px'],
    answer: [1],
    why: (
      <p>
        Laut Tailwind-Doku ist <C>p-4</C> die Regel <C>padding: calc(var(--spacing) * 4)</C>. Alle Abstände rechnen mit dieser
        einen Variablen. Mit 0.5rem sind es 2rem, also 32px. Der Standardwert 0.25rem ergäbe 16px.
      </p>
    ),
    lessons: ['utility-first'],
    measure: {
      css: Q36_CSS,
      html: Q36_HTML,
      run: (doc) => {
        const p = cs(doc, '.p-4').paddingTop;
        const map: Record<string, number> = { '16px': 0, '32px': 1, '4px': 2, '8px': 3 };
        return { text: `padding-top: ${p} (nachgebaute Ausgabe)`, result: map[p] !== undefined ? [map[p]] : null };
      },
    },
  },
  {
    id: 'emulated-vererbung',
    area: 'architektur',
    kind: 'Vorhersage',
    q: <>Angular, <C>ViewEncapsulation.Emulated</C>. Welche Farbe hat der Titel der Komponente?</>,
    code: [css(Q37_CSS), html(Q37_HTML)],
    options: [
      'Navy. Scoping regelt nur, welche Elemente ein Selektor trifft. Vererbung geht durch die Grenze.',
      <>Die Standardfarbe, weil <C>Emulated</C> die Komponente abschirmt.</>,
      <>Navy nur mit <C>::ng-deep</C>.</>,
    ],
    answer: [0],
    why: (
      <p>
        <C>Emulated</C> schreibt nur die Selektoren der Komponente um. Vererbte Eigenschaften und Custom Properties gehen durch
        jede Scoping-Grenze, sogar durch echten Shadow DOM. Der Titel hat keine eigene Farbe und erbt Navy von{' '}
        <C>.sidebar</C>.
      </p>
    ),
    lessons: ['scoping-ansaetze'],
    measure: {
      css: Q37_CSS,
      html: Q37_HTML,
      run: (doc) => {
        const c = cs(doc, '.title').color;
        return { text: `getComputedStyle: color ${colorText(c)}`, result: COLOR_NAMES[c] === 'navy' ? [0] : [1] };
      },
    },
  },
  {
    id: 'legacy-layer-important',
    area: 'architektur',
    kind: 'Einfachauswahl',
    q: <>Du lädst altes CSS in einen frühen <C>@layer legacy</C>, damit deine neuen Regeln ohne Layer gewinnen. Was prüfst du vorher?</>,
    options: [
      'Ob es IDs enthält',
      <>Ob es <C>!important</C> enthält. Wichtige Deklarationen in einem frühen Layer schlagen auch deine wichtigen Deklarationen ohne Layer.</>,
      'Ob es Media Queries enthält',
      'Nichts, Layer lösen jeden Konflikt zu deinen Gunsten.',
    ],
    answer: [1],
    why: (
      <p>
        Bei normalen Deklarationen schlägt CSS ohne Layer jeden Layer, IDs im Legacy-CSS verlieren also. Bei{' '}
        <C>!important</C> dreht sich die Reihenfolge um: Der erste Layer gewinnt, CSS ohne Layer verliert. Altes{' '}
        <C>!important</C> wird im frühen Layer stärker als vorher.
      </p>
    ),
    lessons: ['css-antipatterns', 'cascade-layers'],
  },

  /* ---------------- Rendering */
  {
    id: 'before-ohne-content',
    area: 'rendering',
    kind: 'Vorhersage',
    q: <>Wie hoch sind <C>.a</C> und <C>.b</C>?</>,
    code: [css(Q39_CSS), html(Q39_HTML)],
    options: ['Beide 10px', '.a 10px, .b 0px', 'Beide 0px'],
    answer: [1],
    why: (
      <p>
        <C>::before</C> und <C>::after</C> erzeugen nur mit <C>content</C> ungleich <C>none</C> oder <C>normal</C> eine Box. Ein
        leerer String reicht. Bei <C>.b</C> fehlt <C>content</C>, im Box-Baum gibt es dort nichts.
      </p>
    ),
    lessons: ['render-tree'],
    measure: {
      css: Q39_CSS,
      html: Q39_HTML,
      run: (doc) => {
        const a = box(doc, '.a').height;
        const b = box(doc, '.b').height;
        const result = near(a, 10) && near(b, 10) ? [0] : near(a, 10) && near(b, 0) ? [1] : near(a, 0) && near(b, 0) ? [2] : null;
        return { text: `.a: ${px(a)}, .b: ${px(b)}`, result };
      },
    },
  },
  {
    id: 'contain-size',
    area: 'rendering',
    kind: 'Richtig oder falsch',
    q: <><C>.box</C> ist so hoch wie ihr Inhalt. <C>contain: size</C> ändert nur, wie viel der Browser neu rechnet.</>,
    code: [css(Q40_CSS)],
    options: ['Richtig', 'Falsch'],
    answer: [1],
    why: (
      <p>
        Falsch. <C>contain: size</C> macht die Größe unabhängig vom Inhalt. Ohne eigene Höhe oder{' '}
        <C>contain-intrinsic-size</C> wird die Box so berechnet, als wäre sie leer: Es bleibt nur die Border, 4px. Der Inhalt
        läuft heraus.
      </p>
    ),
    lessons: ['rendering-pipeline'],
    measure: {
      css: Q40_CSS,
      html: Q40_HTML,
      run: (doc) => {
        const h = box(doc, '.box').height;
        return { text: `Höhe mit Border: ${px(h)}`, result: h <= 4.5 ? [1] : [0] };
      },
    },
  },
  {
    id: 'erzwungene-layouts',
    area: 'rendering',
    kind: 'Einfachauswahl',
    q: <>Wie oft muss der Browser in diesem Code Style und Layout sofort berechnen?</>,
    code: [{ lang: 'text', code: Q41_JS, label: 'JavaScript' }],
    options: ['0-mal', '1-mal', 'Einmal pro Item', '2-mal'],
    answer: [1],
    why: (
      <p>
        Das erste <C>offsetHeight</C> liest ein aktuelles Layout, das kostet nichts extra. Die Schleife schreibt nur. Erst{' '}
        <C>offsetWidth</C> am Ende liest nach Änderungen und erzwingt ein Layout, einmal. Teuer wird es erst, wenn Lesen und
        Schreiben sich in der Schleife abwechseln.
      </p>
    ),
    lessons: ['layout-thrashing'],
  },

  /* ---------------- Interviewwissen */
  {
    id: 'seitlich-scrollen',
    area: 'interview',
    kind: 'Mehrfachauswahl',
    q: <>Eine Seite scrollt seitlich. Welche Ursachen kommen in Frage?</>,
    options: [
      <><C>width: 100vw</C> an einem Element, wenn der Browser eine klassische Scrollbar zeigt</>,
      'Eine lange URL ohne Umbruchstelle',
      <>Ein Flex-Item mit <C>min-width: auto</C> und breitem Inhalt</>,
      <><C>box-sizing: border-box</C> an allen Elementen</>,
      <><C>outline</C> an allen Elementen, um Boxen sichtbar zu machen</>,
    ],
    answer: [0, 1, 2],
    why: (
      <p>
        <C>100vw</C> rechnet ohne Scrollbar und ist dann breiter als der Platz. Lange Wörter und URLs brechen ohne{' '}
        <C>overflow-wrap</C> nicht um. Flex- und Grid-Items schrumpfen nicht unter ihre min-content-Größe. <C>border-box</C>{' '}
        macht Boxen eher schmaler, und <C>outline</C> belegt keinen Platz. Suchen kannst du, indem du die rechte Kante jedes
        Elements mit der Viewport-Breite vergleichst.
      </p>
    ),
    lessons: ['css-debugging'],
  },
  {
    id: 'drei-fragen-werkzeuge',
    area: 'interview',
    kind: 'Einfachauswahl',
    q: <>Welche Zuordnung von Frage und Werkzeug passt zu einer CSS-Architektur?</>,
    options: [
      'Welche Elemente trifft eine Regel? Layer. Wer gewinnt einen Konflikt? Scoping. Was lässt sich anpassen? Sass-Variablen.',
      'Welche Elemente trifft eine Regel? Scoping. Wer gewinnt einen Konflikt? Layer, Spezifität, Reihenfolge. Was lässt sich ohne Codeänderung anpassen? Custom Properties als Tokens.',
      'Alle drei Fragen beantwortet BEM.',
    ],
    answer: [1],
    why: (
      <p>
        Scoping entscheidet keine Konflikte, Layer isolieren nicht. Laufzeit-Theming braucht Custom Properties, Sass-Variablen
        sind nach dem Build feste Werte. Im Gespräch zeigt diese Trennung, dass du die Werkzeuge nicht verwechselst.
      </p>
    ),
    lessons: ['css-architektur-begruenden'],
  },
  {
    id: 'antwort-in-schichten',
    area: 'interview',
    kind: 'Einfachauswahl',
    q: <>In welcher Reihenfolge baust du eine gute Antwort auf eine Interviewfrage auf?</>,
    options: [
      'Beleg, Kernsatz, Praxis, Mechanismus',
      'Kernsatz, Mechanismus, Beleg, Praxis',
      'Erst die Definition aus der Spezifikation wörtlich, dann ein Beispiel',
    ],
    answer: [1],
    why: (
      <p>
        Erst der Kernsatz, damit die Antwort steht. Dann warum der Browser das macht, dann ein Beleg (Beispiel, Zahl,
        DevTools), zuletzt wann du es in der Praxis nimmst. Das ist eine Empfehlung der Lektion, keine Regel.
      </p>
    ),
    lessons: ['css-interviewfragen'],
  },
];

/* ------------------------------------------------------------------ Messung im iframe */

const BASE_CSS = `:root{color-scheme:light;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:12px}
body *{outline:1px dashed rgba(30,18,38,.35);outline-offset:-1px}`;

function MeasureFrame({ m, answer, label }: { m: Measure; answer: number[]; label: string }) {
  const [res, setRes] = useState<Measured | null>(null);
  const [height, setHeight] = useState(120);
  const width = m.width ?? 640;
  const srcDoc = `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${BASE_CSS}</style><style id="cat-css">${m.css}</style></head><body>${m.html}</body></html>`;

  const onLoad = (frame: HTMLIFrameElement) => {
    const doc = frame.contentDocument;
    if (!doc) return;
    // setTimeout statt requestAnimationFrame: läuft auch in Hintergrund-Tabs. Die Messung erzwingt ein aktuelles Layout.
    window.setTimeout(() => {
      try {
        setRes(m.run(doc));
      } catch {
        setRes({ text: 'Die Messung ist in diesem Browser fehlgeschlagen.', result: null });
      }
      setHeight(Math.min(420, Math.max(80, Math.ceil(doc.documentElement.scrollHeight))));
    }, 0);
  };

  const match = res?.result ? sameSet(res.result, answer) : null;
  return (
    <div className="cat-measure">
      <div className="cat-frame-wrap" tabIndex={0} role="region" aria-label={`Vorschau: ${label}`}>
        <iframe
          title={`Vorschau: ${label}`}
          className="cat-frame"
          sandbox="allow-same-origin"
          srcDoc={srcDoc}
          style={{ width, height }}
          onLoad={(e) => onLoad(e.currentTarget)}
        />
      </div>
      <div role="status" className="cat-measure-out" data-match={res ? (match === null ? 'none' : match ? 'yes' : 'no') : undefined}>
        {res ? (
          <>
            <p>
              <strong>Gemessen in deinem Browser:</strong> {res.text}
            </p>
            {match === true && <p>Das passt zur Antwort oben.</p>}
            {match === false && (
              <p>
                <strong>Abweichung:</strong> Dein Browser misst etwas anderes als die Erklärung. Die Erklärung beschreibt das
                Verhalten laut Spezifikation und aktuellen Browsern (geprüft Dezember 2026). Prüf Browser und Version.
              </p>
            )}
            {res.note && <p>{res.note}</p>}
          </>
        ) : (
          <p>Messung läuft …</p>
        )}
      </div>
      <p className="cat-measure-note">Die Vorschau ergänzt nur gestrichelte Umrisse (outline), damit du die Boxen siehst. Sie ändern das Layout nicht.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ Test */

const AREAS = cssGroups
  .filter((g) => QUESTIONS.some((q) => q.area === g.id))
  .map((g) => ({ id: g.id, title: g.title, questions: QUESTIONS.filter((q) => q.area === g.id) }));

export default function CssFinalTest() {
  const baseId = useId();
  const [picked, setPicked] = useState<number[][]>(() => QUESTIONS.map(() => []));
  const [checked, setChecked] = useState<boolean[]>(() => QUESTIONS.map(() => false));
  const [measured, setMeasured] = useState<number[]>(() => QUESTIONS.map(() => 0));

  const idx = (q: Question) => QUESTIONS.indexOf(q);
  const isRight = (i: number) => sameSet(picked[i], QUESTIONS[i].answer);
  const answered = checked.filter(Boolean).length;
  const correct = QUESTIONS.filter((_, i) => checked[i] && isRight(i)).length;
  const pending = picked.filter((p, i) => p.length > 0 && !checked[i]).length;

  const choose = (qi: number, oi: number, multiple: boolean) =>
    setPicked((p) =>
      p.map((sel, i) => {
        if (i !== qi) return sel;
        if (!multiple) return [oi];
        return sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      }),
    );

  const checkOne = (qi: number) => setChecked((c) => c.map((v, i) => (i === qi ? true : v)));
  const checkAll = () => setChecked((c) => c.map((v, i) => v || picked[i].length > 0));
  const reset = () => {
    setPicked(QUESTIONS.map(() => []));
    setChecked(QUESTIONS.map(() => false));
    setMeasured(QUESTIONS.map(() => 0));
  };

  return (
    <div className="cat-test">
      <nav className="cat-nav" aria-label="Bereiche des Tests">
        <p className="cat-nav-title">Bereiche</p>
        <ul>
          {AREAS.map((a) => (
            <li key={a.id}>
              <a href={`#cat-${a.id}`}>
                {a.title} <span className="cat-count">({a.questions.length})</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {AREAS.map((area) => (
        <section key={area.id} className="cat-area" aria-labelledby={`cat-${area.id}`}>
          <h3 id={`cat-${area.id}`} className="cat-area-title">
            {area.title}
          </h3>
          <ol className="cat-list">
            {area.questions.map((q) => {
              const qi = idx(q);
              const name = `${baseId}-q${qi}`;
              const multiple = q.kind === 'Mehrfachauswahl';
              const done = checked[qi];
              const right = isRight(qi);
              return (
                <li key={q.id} className="card cat-q">
                  <fieldset>
                    <legend className="cat-legend">
                      <span className="quiz-kind">{q.kind}</span>
                      <span className="cat-num">{qi + 1}.</span> {q.q}
                      {multiple && <span className="cat-multi">Mehrere Antworten können richtig sein.</span>}
                    </legend>
                    {q.code?.map((c, ci) => (
                      <div key={ci} className="cat-code">
                        <CodeView code={c.code} lang={c.lang} label={c.label ?? (c.lang === 'css' ? 'CSS' : c.lang === 'html' ? 'HTML' : 'Code')} />
                      </div>
                    ))}
                    <div className="cat-options">
                      {q.options.map((opt, oi) => {
                        const id = `${name}-o${oi}`;
                        const isPicked = picked[qi].includes(oi);
                        const isAnswer = q.answer.includes(oi);
                        const state = !done ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                        return (
                          <label key={oi} htmlFor={id} className="quiz-option" data-state={state || undefined}>
                            <input
                              id={id}
                              type={multiple ? 'checkbox' : 'radio'}
                              name={name}
                              checked={isPicked}
                              disabled={done}
                              onChange={() => choose(qi, oi, multiple)}
                            />
                            <span className="flex-1">{opt}</span>
                            {state === 'right' && (
                              <span className="verdict verdict-good">
                                <Icon name="check" size={16} strokeWidth={2.5} /> {isPicked ? 'Richtig' : 'Wäre richtig'}
                              </span>
                            )}
                            {state === 'wrong' && (
                              <span className="verdict verdict-bad">
                                <Icon name="cross" size={16} strokeWidth={2.5} /> Deine Wahl
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                    <div className="cat-actions">
                      {!done && (
                        <button type="button" className="btn btn-ghost" disabled={picked[qi].length === 0} onClick={() => checkOne(qi)}>
                          Antwort prüfen
                        </button>
                      )}
                      <div role="status" className="w-full">
                        {done && (
                          <div className={`quiz-feedback rich ${right ? 'is-right' : 'is-wrong'}`}>
                            <p>
                              <strong>{right ? 'Richtig.' : 'Nicht ganz.'}</strong>
                            </p>
                            {q.why}
                            <p>
                              Lektion:{' '}
                              {q.lessons.map((s, li) => (
                                <span key={s}>
                                  {li > 0 && ', '}
                                  <Link href={lessonHref(s)}>{lessonTitle(s)}</Link>
                                </span>
                              ))}
                            </p>
                          </div>
                        )}
                      </div>
                      {done && q.measure && (
                        <div className="w-full">
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => setMeasured((ms) => ms.map((v, i) => (i === qi ? v + 1 : v)))}
                            data-measure={q.id}
                          >
                            {measured[qi] ? 'Noch einmal messen' : 'Im Browser nachmessen'}
                          </button>
                          {measured[qi] > 0 && <MeasureFrame key={measured[qi]} m={q.measure} answer={q.answer} label={`Frage ${qi + 1}`} />}
                        </div>
                      )}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <div className="card cat-summary">
        <h3 className="cat-area-title">Auswertung</h3>
        <div className="cat-summary-actions">
          <button type="button" className="btn btn-ghost" disabled={pending === 0} onClick={checkAll}>
            Alle beantworteten Fragen prüfen{pending > 0 ? ` (${pending})` : ''}
          </button>
          {(answered > 0 || pending > 0) && (
            <button type="button" className="btn btn-ghost" onClick={reset}>
              <Icon name="reset" size={16} /> Test zurücksetzen
            </button>
          )}
        </div>
        <p aria-live="polite" className="cat-total">
          {answered === 0
            ? `${QUESTIONS.length} Fragen. Noch keine geprüft.`
            : `${correct} von ${answered} geprüften Fragen richtig.`}
        </p>
        {answered > 0 && (
          <ul className="cat-areas">
            {AREAS.map((area) => {
              const qs = area.questions.map(idx).filter((i) => checked[i]);
              const wrong = qs.filter((i) => !isRight(i));
              const lessons = Array.from(new Set(wrong.flatMap((i) => QUESTIONS[i].lessons)));
              return (
                <li key={area.id}>
                  <strong>{area.title}:</strong>{' '}
                  {qs.length === 0
                    ? 'noch nicht geprüft.'
                    : `${qs.length - wrong.length} von ${qs.length} geprüften richtig.`}
                  {lessons.length > 0 && (
                    <>
                      {' '}
                      Wiederholen lohnt sich:{' '}
                      {lessons.map((s, li) => (
                        <span key={s}>
                          {li > 0 && ', '}
                          <Link href={lessonHref(s)}>{lessonTitle(s)}</Link>
                        </span>
                      ))}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
