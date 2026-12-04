'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/vorhersagen.css';

/*
 * Lektion „Code lesen und Ergebnisse vorhersagen“ (css/css-vorhersagen).
 * Eine Datenquelle für beides: die Aufgabenliste im Text (PredictionTaskList) und den Playground
 * „Erst tippen, dann messen“ (Standard-Export). So stimmen Code, Antwort und Erklärung überall überein.
 *
 * Sicherheit: Der Code jeder Aufgabe ist fest und steht in dieser Datei. Die Eingabe der Besucherin wird nur
 * als Zahl gelesen oder als Option verglichen und als Text angezeigt, nie ausgeführt oder in die Vorschau eingefügt.
 * Gemessen wird im Vorschau-iframe (sandbox ohne Skripte) mit getComputedStyle, getBoundingClientRect und elementFromPoint.
 */

interface Option {
  value: string;
  label: string;
}

interface Measurement {
  /** Gemessenes Ergebnis: Optionswert, Zahl in px oder null, wenn es zu keiner Option passt */
  result: string | number | null;
  values: ComputedValue[];
}

interface Task {
  id: string;
  title: string;
  /** Schritt der Methode (siehe Lektion) */
  step: string;
  css: string;
  html: string;
  question: string;
  kind: 'choice' | 'number';
  options?: Option[];
  /** Antwort laut Erklärung dieser Seite. Wird mit der Messung verglichen. */
  answer: string | number;
  why: ReactNode;
  lesson: { href: string; title: string };
  measure: (doc: Document) => Measurement | null;
  minHeight?: number;
}

/* ------------------------------------------------------------------ Messhilfen */

// Knoten aus dem iframe: kein instanceof, getComputedStyle des iframe-Fensters (siehe docs/FORTSCHRITT.md)
const style = (doc: Document, el: Element) => doc.defaultView!.getComputedStyle(el);
const q = (doc: Document, sel: string) => doc.querySelector(sel);
const round = (n: number) => Math.round(n * 10) / 10;
const px = (n: number) => `${round(n)}px`;

const COLOR_NAMES: Record<string, string> = {
  'rgb(198, 40, 40)': 'rot',
  'rgb(29, 95, 184)': 'blau',
  'rgb(23, 112, 63)': 'grün',
  'rgb(194, 19, 102)': 'magenta',
  'rgb(0, 0, 0)': 'schwarz',
  'rgb(30, 18, 38)': 'Textfarbe der Vorschau',
};
const colorName = (rgb: string) => COLOR_NAMES[rgb] ?? rgb;

/** Farbe eines Elements messen und auf einen Optionswert abbilden */
function measureColor(sel: string, label: string) {
  return (doc: Document): Measurement | null => {
    const el = q(doc, sel);
    if (!el) return null;
    const c = style(doc, el).color;
    const name = COLOR_NAMES[c];
    return {
      result: name === 'rot' || name === 'blau' || name === 'grün' ? name : 'andere',
      values: [{ label: `color von ${label}`, value: c, hint: `getComputedStyle: ${colorName(c)}` }],
    };
  };
}

const COLOR_OPTIONS: Option[] = [
  { value: 'rot', label: 'Rot' },
  { value: 'blau', label: 'Blau' },
  { value: 'andere', label: 'Keine der beiden Farben' },
];

/* ------------------------------------------------------------------ Die Aufgaben */

const RAW_TASKS: Task[] = [
  {
    id: 'is',
    title: 'Spezifität mit :is()',
    step: '2 Kaskade',
    html: `<nav class="menu">
  <a class="link">Start</a>
</nav>`,
    css: `:is(#nav, .menu) a {
  color: #c62828; /* rot */
}
.menu a.link {
  color: #1d5fb8; /* blau */
}`,
    question: 'Welche Farbe hat der Link? Ein Element mit der id „nav“ gibt es nicht.',
    kind: 'choice',
    options: COLOR_OPTIONS,
    answer: 'rot',
    why: (
      <>
        <code>:is()</code> zählt wie sein spezifischstes Argument, auch wenn dieses Argument nichts trifft. <code>:is(#nav, .menu) a</code> hat
        deshalb (1, 0, 1), obwohl es kein <code>#nav</code> gibt. <code>.menu a.link</code> hat nur (0, 2, 1). Die ID-Spalte entscheidet, die
        spätere Regel verliert.
      </>
    ),
    lesson: { href: '/css/is-where-not/', title: ':is(), :where() und :not()' },
    measure: measureColor('.link', '.link'),
  },
  {
    id: 'where',
    title: 'Spezifität mit :where()',
    step: '2 Kaskade',
    html: `<article class="card">
  <h2 class="title">Titel</h2>
</article>`,
    css: `h2:first-child {
  color: #1d5fb8; /* blau */
}
.card :where(h2.title) {
  color: #c62828; /* rot */
}`,
    question: 'Welche Farbe hat die Überschrift?',
    kind: 'choice',
    options: COLOR_OPTIONS,
    answer: 'blau',
    why: (
      <>
        <code>:where()</code> zählt nie. Von <code>.card :where(h2.title)</code> bleibt nur <code>.card</code>: (0, 1, 0).{' '}
        <code>h2:first-child</code> hat (0, 1, 1), denn eine Pseudoklasse zählt wie eine Klasse. Die Spezifität entscheidet, bevor die
        Reihenfolge gefragt wird. Dass die rote Regel später steht, hilft ihr nicht.
      </>
    ),
    lesson: { href: '/css/is-where-not/', title: ':is(), :where() und :not()' },
    measure: measureColor('.title', 'h2'),
  },
  {
    id: 'customprop',
    title: 'Custom Property in einer Custom Property',
    step: '4 Computed Value',
    html: `<div class="card">
  <p>Text</p>
</div>`,
    css: `:root {
  --brand: #c62828; /* rot */
  --text: var(--brand);
}
.card {
  --brand: #1d5fb8; /* blau */
}
.card p {
  color: var(--text);
}`,
    question: 'Welche Farbe hat der Text?',
    kind: 'choice',
    options: COLOR_OPTIONS,
    answer: 'rot',
    why: (
      <>
        <code>var()</code> in einer Custom Property wird dort eingesetzt, wo sie deklariert ist. <code>--text</code> ist an{' '}
        <code>:root</code> schon <code>#c62828</code>. Vererbt wird dieses Ergebnis, nicht der Ausdruck <code>var(--brand)</code>. Dass{' '}
        <code>.card</code> <code>--brand</code> neu setzt, ändert <code>--text</code> nicht. Für Blau müsste <code>.card</code> auch{' '}
        <code>--text: var(--brand)</code> neu deklarieren.
      </>
    ),
    lesson: { href: '/css/custom-properties/', title: 'Custom Properties' },
    measure: measureColor('.card p', 'p'),
  },
  {
    id: 'keywords',
    title: 'inherit, initial und unset',
    step: '3 Vererbung',
    html: `<p class="note">
  <span class="a">inherit</span>
  <span class="b">initial</span>
  <span class="c">unset</span>
</p>`,
    css: `.note {
  color: #c21366; /* magenta */
}
.a { color: inherit; }
.b { color: initial; }
.c { color: unset; }`,
    question: 'Welche der drei Wörter sind magenta?',
    kind: 'choice',
    options: [
      { value: 'a', label: 'Nur inherit' },
      { value: 'ac', label: 'inherit und unset' },
      { value: 'abc', label: 'Alle drei' },
      { value: 'none', label: 'Keins' },
    ],
    answer: 'ac',
    why: (
      <>
        <code>inherit</code> holt den computed value der Eltern. <code>unset</code> wirkt bei vererbten Eigenschaften wie{' '}
        <code>inherit</code>, und <code>color</code> wird vererbt. <code>initial</code> setzt den Anfangswert aus der Spezifikation. Für{' '}
        <code>color</code> ist das laut MDN <code>canvastext</code>, bei hellem Farbschema meist Schwarz, und nicht die Farbe der Eltern.
      </>
    ),
    lesson: { href: '/css/vererbung/', title: 'Vererbung, inherit, initial, unset und revert' },
    measure: (doc) => {
      const els = ['.a', '.b', '.c'].map((s) => q(doc, s));
      if (els.some((e) => !e)) return null;
      const colors = els.map((e) => style(doc, e!).color);
      const magenta = colors.map((c) => c === 'rgb(194, 19, 102)');
      const key = ['a', 'b', 'c'].filter((_, i) => magenta[i]).join('') || 'none';
      return {
        result: ['a', 'ac', 'abc', 'none'].includes(key) ? key : null,
        values: ['inherit', 'initial', 'unset'].map((k, i) => ({
          label: `color: ${k}`,
          value: colors[i],
          hint: colorName(colors[i]),
        })),
      };
    },
  },
  {
    id: 'em',
    title: 'em in verschachtelten Karten',
    step: '4 Computed Value',
    html: `<div class="card">
  <div class="card inner">Innen</div>
</div>`,
    css: `/* Schriftgröße von html und body: 16px */
.card {
  font-size: 1.25em;
  padding: 1em;
}`,
    question: 'Wie groß ist padding-left der inneren Karte (in px)?',
    kind: 'number',
    answer: 25,
    why: (
      <>
        In <code>font-size</code> bezieht sich <code>em</code> auf die Schrift der Eltern, in allen anderen Eigenschaften auf die eigene.
        Äußere Karte: 1,25 × 16 = 20px Schrift. Innere Karte: 1,25 × 20 = 25px Schrift, und <code>padding: 1em</code> sind damit 25px. Das
        Aufschaukeln über die Ebenen heißt Compounding.
      </>
    ),
    lesson: { href: '/css/einheiten/', title: 'CSS-Einheiten' },
    measure: (doc) => {
      const outer = q(doc, '.card');
      const inner = q(doc, '.inner');
      if (!outer || !inner) return null;
      const so = style(doc, outer);
      const si = style(doc, inner);
      return {
        result: round(parseFloat(si.paddingLeft)),
        values: [
          { label: 'font-size außen', value: so.fontSize, hint: 'getComputedStyle' },
          { label: 'font-size innen', value: si.fontSize, hint: 'getComputedStyle' },
          { label: 'padding-left innen', value: si.paddingLeft, hint: 'getComputedStyle' },
        ],
      };
    },
  },
  {
    id: 'box',
    title: 'Breite mit Padding und Border',
    step: '5 Box Model',
    html: `<div class="outer">
  <div class="box">Box</div>
</div>`,
    css: `/* kein box-sizing-Reset */
.outer {
  width: 240px;
}
.box {
  width: 50%;
  padding: 0 20px;
  border: 5px solid #5b4a63;
}`,
    question: 'Wie breit ist .box auf dem Bildschirm, mit Border (in px)?',
    kind: 'number',
    answer: 170,
    why: (
      <>
        Ohne Reset gilt <code>box-sizing: content-box</code>. <code>width: 50%</code> bezieht sich auf die Breite des Containing Blocks: 50 %
        von 240px sind 120px für den Inhalt. Dazu kommen 2 × 20px Padding und 2 × 5px Border, zusammen 170px. Mit <code>border-box</code>{' '}
        wären es 120px.
      </>
    ),
    lesson: { href: '/css/box-model/', title: 'Box Model und box-sizing' },
    measure: (doc) => {
      const el = q(doc, '.box');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = style(doc, el);
      return {
        result: round(r.width),
        values: [
          { label: 'Breite mit Border', value: px(r.width), hint: 'getBoundingClientRect().width' },
          { label: 'width', value: s.width, hint: 'getComputedStyle, nur der Inhalt' },
          { label: 'box-sizing', value: s.boxSizing, hint: 'getComputedStyle' },
        ],
      };
    },
  },
  {
    id: 'margin',
    title: 'Margins über zwei Ebenen',
    step: '6 Formatting Context',
    html: `<div class="a">A</div>
<div class="wrap">
  <div class="b">B</div>
</div>`,
    css: `.a {
  margin-bottom: 20px;
  background: #f3e5f5;
}
.wrap {
  margin-top: 10px;
}
.b {
  margin-top: 30px;
  background: #f3e5f5;
}`,
    question: 'Wie groß ist der Abstand zwischen der Unterkante von A und der Oberkante von B (in px)?',
    kind: 'number',
    answer: 30,
    why: (
      <>
        Drei Margins grenzen aneinander: die untere von A, die obere von <code>.wrap</code> und die obere ihres ersten Kindes B. Zwischen{' '}
        <code>.wrap</code> und B liegt kein Padding, keine Border und keine Textzeile. Bei nur positiven Margins gewinnt die größte: max(20,
        10, 30) = 30px, nicht 60px.
      </>
    ),
    lesson: { href: '/css/margin-collapsing/', title: 'Margin Collapsing' },
    measure: (doc) => {
      const a = q(doc, '.a');
      const b = q(doc, '.b');
      const w = q(doc, '.wrap');
      if (!a || !b || !w) return null;
      const gap = b.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
      const wrapGap = w.getBoundingClientRect().top - a.getBoundingClientRect().bottom;
      return {
        result: round(gap),
        values: [
          { label: 'Abstand A bis B', value: px(gap), hint: 'getBoundingClientRect: B.top − A.bottom' },
          { label: 'Abstand A bis .wrap', value: px(wrapGap), hint: '.wrap beginnt erst dort, wo B beginnt' },
        ],
      };
    },
  },
  {
    id: 'percent',
    title: 'Prozenthöhe unter min-height',
    step: '6 Formatting Context',
    html: `<div class="panel">
  <div class="fill"></div>
</div>`,
    css: `.panel {
  min-height: 120px;
  background: #f3e5f5;
}
.fill {
  height: 100%;
  background: #c21366;
}`,
    question: 'Wie hoch ist .fill (in px)?',
    kind: 'number',
    answer: 0,
    why: (
      <>
        <code>min-height</code> legt die Höhe von <code>.panel</code> nicht fest, sie bleibt <code>auto</code>. Ist die Höhe des Containing
        Blocks nicht definit, wird <code>height: 100%</code> wie <code>auto</code> behandelt. <code>.fill</code> ist leer, also 0px hoch,
        obwohl <code>.panel</code> 120px hoch ist.
      </>
    ),
    lesson: { href: '/css/intrinsische-groessen/', title: 'Intrinsische Größen' },
    measure: (doc) => {
      const f = q(doc, '.fill');
      const p = q(doc, '.panel');
      if (!f || !p) return null;
      const h = f.getBoundingClientRect().height;
      return {
        result: round(h),
        values: [
          { label: 'Höhe .fill', value: px(h), hint: 'getBoundingClientRect().height' },
          { label: 'Höhe .panel', value: px(p.getBoundingClientRect().height), hint: 'getBoundingClientRect().height' },
        ],
      };
    },
  },
  {
    id: 'flex',
    title: 'flex: 1 und breiter Inhalt',
    step: '6 Formatting Context',
    html: `<div class="row">
  <aside class="side">Menü</aside>
  <main class="main">
    <div class="wide"></div>
  </main>
</div>`,
    css: `.row {
  display: flex;
  width: 240px;
  outline: 2px dashed #5b4a63;
}
.side {
  flex: 0 0 80px;
}
.main {
  flex: 1;
  background: #f3e5f5;
}
/* steht für eine lange URL, Tabelle oder ein Bild */
.wide {
  width: 200px;
  height: 24px;
  background: #c21366;
}`,
    question: 'Wie breit ist .main (in px)?',
    kind: 'number',
    answer: 200,
    why: (
      <>
        Rein rechnerisch bekäme <code>.main</code> 240 − 80 = 160px. Flex-Items haben aber <code>min-width: auto</code>, also eine
        automatische Mindestgröße aus dem Inhalt. Der 200px breite Block hebt sie auf 200px, und <code>flex-shrink</code> drückt das Item
        nicht darunter. Die Zeile läuft 40px über. Abhilfe: <code>min-width: 0</code> an <code>.main</code>.
      </>
    ),
    lesson: { href: '/css/flex-min-width/', title: 'Automatische Mindestgröße und min-width: 0' },
    measure: (doc) => {
      const m = q(doc, '.main');
      const row = q(doc, '.row');
      if (!m || !row) return null;
      const w = m.getBoundingClientRect().width;
      return {
        result: round(w),
        values: [
          { label: 'Breite .main', value: px(w), hint: 'getBoundingClientRect().width' },
          { label: 'min-width', value: style(doc, m).minWidth, hint: 'getComputedStyle zeigt auto, nicht die benutzte Mindestgröße' },
          { label: 'Überlauf der Zeile', value: px(row.scrollWidth - row.clientWidth), hint: 'scrollWidth − clientWidth' },
        ],
      };
    },
  },
  {
    id: 'grid',
    title: '1fr und breiter Inhalt',
    step: '6 Formatting Context',
    html: `<div class="grid">
  <div>A</div>
  <div><div class="wide"></div></div>
  <div>C</div>
</div>`,
    css: `.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 240px;
}
.grid > * {
  background: #f3e5f5;
  outline: 1px solid #5b4a63;
}
.wide {
  width: 120px;
  height: 24px;
  background: #c21366;
}`,
    question: 'Wie breit ist die erste Spalte (in px)?',
    kind: 'number',
    answer: 60,
    why: (
      <>
        <code>1fr</code> heißt <code>minmax(auto, 1fr)</code>. Das <code>auto</code>-Minimum der mittleren Spalte ist der 120px breite Block.
        240 ÷ 3 = 80px wäre zu wenig, die Spalte behält 120px. Der Rest von 120px verteilt sich auf die beiden anderen Spalten: je 60px. Gleich
        breite Spalten gibt es mit <code>repeat(3, minmax(0, 1fr))</code>.
      </>
    ),
    lesson: { href: '/css/grid-fr-minmax/', title: 'fr, minmax() und repeat()' },
    measure: (doc) => {
      const g = q(doc, '.grid');
      const first = g?.firstElementChild;
      if (!g || !first) return null;
      const w = first.getBoundingClientRect().width;
      return {
        result: round(w),
        values: [
          { label: 'Breite 1. Spalte', value: px(w), hint: 'getBoundingClientRect().width' },
          { label: 'grid-template-columns', value: style(doc, g).gridTemplateColumns, hint: 'getComputedStyle: aufgelöste Spuren' },
        ],
      };
    },
  },
  {
    id: 'sticky',
    title: 'sticky unter overflow-x: hidden',
    step: '7 Positionierung',
    html: `<div class="scroller">
  <div class="layout">
    <h3 class="head">Überschrift</h3>
    <p class="body">Langer Inhalt …</p>
  </div>
</div>`,
    css: `.scroller {
  height: 120px;
  overflow-y: auto;
  outline: 2px dashed #5b4a63;
}
.layout {
  overflow-x: hidden;
}
.head {
  position: sticky;
  top: 0;
  margin: 0;
  background: #c21366;
  color: #fff;
}
.body {
  height: 400px;
  margin: 0;
}`,
    question: 'Der Playground scrollt .scroller um 80px nach unten. Wo steht die Überschrift danach?',
    kind: 'choice',
    options: [
      { value: 'sticks', label: 'Sie klebt oben an .scroller.' },
      { value: 'gone', label: 'Sie ist 80px nach oben weggescrollt.' },
    ],
    answer: 'gone',
    why: (
      <>
        Sobald eine Achse nicht <code>visible</code> oder <code>clip</code> ist, wird <code>visible</code> auf der anderen Achse zu{' '}
        <code>auto</code>. <code>.layout</code> ist damit ein Scroll-Container. Ein Sticky-Element bezieht sich auf den nächsten
        Scroll-Container, auch wenn der nie scrollt. <code>.layout</code> scrollt nicht, also wandert die Überschrift mit dem Inhalt aus dem
        Bild. Mit <code>overflow-x: clip</code> würde sie kleben.
      </>
    ),
    lesson: { href: '/css/sticky/', title: 'position: sticky' },
    minHeight: 150,
    measure: (doc) => {
      const sc = q(doc, '.scroller');
      const head = q(doc, '.head');
      const layout = q(doc, '.layout');
      if (!sc || !head || !layout) return null;
      // Feste Aktion der Seite, keine Eingabe: den inneren Scroll-Container um 80px scrollen
      sc.scrollTop = 80;
      const offset = head.getBoundingClientRect().top - sc.getBoundingClientRect().top;
      const result = Math.abs(offset) < 1.5 ? 'sticks' : offset < -40 ? 'gone' : null;
      return {
        result,
        values: [
          { label: 'Überschrift relativ zu .scroller', value: px(offset), hint: 'getBoundingClientRect, nach scrollTop = 80' },
          { label: 'scrollTop von .scroller', value: px(sc.scrollTop), hint: 'tatsächlich gescrollt' },
          { label: 'overflow-y von .layout', value: style(doc, layout).overflowY, hint: 'getComputedStyle: visible wurde zu auto' },
        ],
      };
    },
  },
  {
    id: 'fixed',
    title: 'position: fixed in einem transform',
    step: '7 Positionierung',
    html: `<div class="card">
  Karte
  <div class="badge">Neu</div>
</div>`,
    css: `.card {
  margin-top: 40px;
  height: 80px;
  transform: translateX(0);
  background: #f3e5f5;
}
.badge {
  position: fixed;
  top: 0;
  right: 0;
  background: #c21366;
  color: #fff;
}`,
    question: 'Wo sitzt das Badge?',
    kind: 'choice',
    options: [
      { value: 'viewport', label: 'Oben rechts im Viewport (hier: im iframe)' },
      { value: 'card', label: 'Oben rechts in .card' },
    ],
    answer: 'card',
    why: (
      <>
        <code>fixed</code> richtet sich normalerweise am Viewport aus. Hat ein Vorfahre <code>transform</code>, <code>filter</code> und
        einige andere Eigenschaften ungleich <code>none</code>, wird seine Padding Box zum Containing Block. <code>translateX(0)</code>{' '}
        verschiebt nichts, zählt aber trotzdem. Das Badge sitzt oben rechts in der Karte und scrollt mit ihr.
      </>
    ),
    lesson: { href: '/css/position/', title: 'position und der Containing Block' },
    measure: (doc) => {
      const card = q(doc, '.card');
      const badge = q(doc, '.badge');
      if (!card || !badge) return null;
      const c = card.getBoundingClientRect();
      const b = badge.getBoundingClientRect();
      const dTop = b.top - c.top;
      const result = Math.abs(dTop) < 1 && Math.abs(b.right - c.right) < 1 ? 'card' : Math.abs(b.top) < 1 ? 'viewport' : null;
      return {
        result,
        values: [
          { label: 'Oberkante Badge', value: px(b.top), hint: 'getBoundingClientRect, vom iframe-Viewport aus' },
          { label: 'Oberkante .card', value: px(c.top), hint: 'getBoundingClientRect' },
          { label: 'transform von .card', value: style(doc, card).transform, hint: 'getComputedStyle: nicht none' },
        ],
      };
    },
  },
  {
    id: 'zindex',
    title: 'z-index: 9999 im Sticky-Header',
    step: '8 Stacking',
    html: `<header class="header">
  <div class="dropdown">Menü</div>
</header>
<div class="card">Karte</div>`,
    css: `.header {
  position: sticky;
  top: 0;
  height: 40px;
  background: #f3e5f5;
}
.dropdown {
  position: absolute;
  top: 30px;
  left: 20px;
  width: 140px;
  height: 80px;
  z-index: 9999;
  background: #c21366;
  color: #fff;
}
.card {
  position: relative;
  z-index: 1;
  height: 80px;
  background: #1d5fb8;
  color: #fff;
}`,
    question: 'Dropdown und Karte überlappen sich. Was liegt im überlappenden Bereich oben?',
    kind: 'choice',
    options: [
      { value: 'dropdown', label: 'Das Dropdown (z-index: 9999)' },
      { value: 'card', label: 'Die Karte (z-index: 1)' },
    ],
    answer: 'card',
    why: (
      <>
        <code>position: sticky</code> erzeugt immer einen Stacking Context. <code>z-index: 9999</code> zählt nur innerhalb von{' '}
        <code>.header</code>. Im Wurzel-Kontext stehen sich <code>.header</code> (Level 0, kein <code>z-index</code>) und <code>.card</code>{' '}
        (<code>z-index: 1</code>) gegenüber. Die Karte liegt über dem ganzen Header, also auch über seinem Dropdown.
      </>
    ),
    lesson: { href: '/css/stacking-context/', title: 'z-index und Stacking Contexts' },
    minHeight: 150,
    measure: (doc) => {
      const d = q(doc, '.dropdown');
      const c = q(doc, '.card');
      if (!d || !c) return null;
      const a = d.getBoundingClientRect();
      const b = c.getBoundingClientRect();
      const left = Math.max(a.left, b.left);
      const right = Math.min(a.right, b.right);
      const top = Math.max(a.top, b.top);
      const bottom = Math.min(a.bottom, b.bottom);
      if (right <= left || bottom <= top) return { result: null, values: [{ label: 'Überlappung', value: 'keine', hint: 'getBoundingClientRect' }] };
      const x = (left + right) / 2;
      const y = (top + bottom) / 2;
      const hit = doc.elementFromPoint(x, y);
      const result = hit?.closest('.card') ? 'card' : hit?.closest('.dropdown') ? 'dropdown' : null;
      return {
        result,
        values: [
          { label: 'Testpunkt', value: `${Math.round(x)}, ${Math.round(y)}`, hint: 'Mitte der Überlappung, im iframe' },
          {
            label: 'Oberstes Element dort',
            value: hit ? `${hit.localName}${hit.className ? '.' + String(hit.className).split(' ').join('.') : ''}` : 'keins',
            hint: 'document.elementFromPoint',
          },
          { label: 'z-index des Dropdowns', value: style(doc, d).zIndex, hint: 'getComputedStyle' },
        ],
      };
    },
  },
  {
    id: 'layer',
    title: '@layer und !important',
    step: '2 Kaskade',
    html: `<div id="app">
  <button class="btn">Speichern</button>
</div>`,
    css: `@layer base, theme;

@layer theme {
  .btn { color: #1d5fb8 !important; } /* blau */
}
@layer base {
  .btn { color: #17703f !important; } /* grün */
}
#app .btn { color: #c62828 !important; } /* rot, ohne Layer */`,
    question: 'Welche Farbe hat die Schrift des Buttons?',
    kind: 'choice',
    options: [
      { value: 'rot', label: 'Rot (ohne Layer, mit ID)' },
      { value: 'blau', label: 'Blau (Layer theme)' },
      { value: 'grün', label: 'Grün (Layer base)' },
    ],
    answer: 'grün',
    why: (
      <>
        Alle drei Deklarationen sind wichtig. Bei <code>!important</code> dreht sich die Layer-Reihenfolge um: Der zuerst deklarierte Layer
        gewinnt, CSS ohne Layer verliert gegen alle Layer. <code>@layer base, theme;</code> macht <code>base</code> zum ersten Layer, auch wenn
        sein Block weiter unten steht. Die ID in <code>#app .btn</code> zählt nicht, denn die Spezifität kommt erst nach den Layern.
      </>
    ),
    lesson: { href: '/css/cascade-layers/', title: 'Cascade Layers' },
    measure: measureColor('.btn', 'button'),
  },
];

// Reihenfolge wie die Schritte der Methode in der Lektion
const ORDER = ['is', 'where', 'layer', 'keywords', 'customprop', 'em', 'box', 'margin', 'percent', 'flex', 'grid', 'sticky', 'fixed', 'zindex'];
export const TASKS: Task[] = ORDER.map((id) => RAW_TASKS.find((t) => t.id === id)!);

/* ------------------------------------------------------------------ Aufgabenliste im Text */

/** Alle Aufgaben mit Code, Frage und aufklappbarer Antwort. Gleiche Daten wie im Playground. */
export function PredictionTaskList() {
  return (
    <ol className="vh-list">
      {TASKS.map((t, i) => (
        <li key={t.id} className="vh-task card">
          <h3 className="vh-task-title">
            <span className="vh-num">{i + 1}.</span> {t.title}
          </h3>
          <p className="vh-step">Schritt {t.step}</p>
          <CodeView code={t.css} lang="css" label="CSS" />
          <CodeView code={t.html} lang="html" label="HTML" />
          <p className="vh-question">
            <strong>Frage:</strong> {t.question}
          </p>
          <details className="reveal">
            <summary>
              <span className="reveal-open">Antwort aufdecken</span>
              <span className="reveal-close">Antwort verbergen</span>
            </summary>
            <div className="reveal-body">
              <p>
                <strong>Antwort: {answerLabel(t, t.answer)}.</strong>
              </p>
              <p>{t.why}</p>
              <p>
                Mehr dazu: <Link href={t.lesson.href}>{t.lesson.title}</Link>. Im Playground unten kannst du diese Aufgabe messen.
              </p>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}

function answerLabel(t: Task, v: string | number | null): string {
  if (v === null) return 'nicht zuzuordnen';
  if (t.kind === 'number') return `${String(v).replace('.', ',')}px`;
  return t.options?.find((o) => o.value === v)?.label.replace(/\.$/, '') ?? String(v);
}

/** Zahl aus der Eingabe lesen: „30“, „30px“, „30,5“. Alles andere ergibt null. */
function parseNumber(text: string): number | null {
  const t = text.trim().replace(/\s*px$/i, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/* ------------------------------------------------------------------ Playground */

interface State {
  taskId: string;
  choice: string;
  numText: string;
  /** Vorschau erst nach „Messen“ zeigen */
  measured: boolean;
}

const START: State = { taskId: TASKS[0].id, choice: '', numText: '', measured: false };

/** „Erst tippen, dann messen“: Vorhersage abgeben, dann misst der Browser das echte Ergebnis. */
export default function PredictionPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<{ key: string; data: Measurement } | null>(null);
  const radioName = useId();
  const numId = useId();
  const statusId = useId();

  const task = TASKS.find((t) => t.id === s.taskId) ?? TASKS[0];
  const measurement = m?.key === task.id && s.measured ? m.data : null;

  const onRender = useCallback(
    (doc: Document) => {
      const data = task.measure(doc);
      if (data) setM({ key: task.id, data });
    },
    [task],
  );

  const prediction: string | number | null = task.kind === 'number' ? parseNumber(s.numText) : s.choice || null;
  const numInvalid = task.kind === 'number' && s.numText.trim() !== '' && prediction === null;
  const same = (a: string | number | null, b: string | number | null) =>
    a !== null && b !== null && (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 0.5 : a === b);

  const measuredResult = measurement?.result ?? null;
  const verdict = !measurement
    ? null
    : numInvalid
      ? 'Deine Eingabe ist keine Zahl. Das Ergebnis siehst du trotzdem.'
      : prediction === null
        ? 'Du hast nichts vorhergesagt. Das Ergebnis siehst du trotzdem.'
      : same(prediction, measuredResult)
        ? 'Deine Vorhersage stimmt mit der Messung überein.'
        : 'Deine Vorhersage weicht von der Messung ab. Lies die Erklärung und such den Schritt, der dich getäuscht hat.';
  const pageDisagrees = measurement !== null && !same(task.answer, measuredResult);

  const computed: ComputedValue[] = measurement
    ? [
        { label: 'Deine Vorhersage', value: prediction === null ? 'keine' : answerLabel(task, prediction), hint: 'nur verglichen, nicht ausgeführt' },
        { label: 'Gemessen', value: answerLabel(task, measuredResult), hint: 'im Vorschau-iframe' },
        ...measurement.values,
      ]
    : [];

  const result = !s.measured ? (
    <p>Gib zuerst eine Vorhersage ab und drück dann „Messen“. Erst dann rendert die Vorschau den Code.</p>
  ) : !measurement ? (
    <p>Die Vorschau wird gemessen …</p>
  ) : (
    <>
      <p>
        <strong>{verdict}</strong>
      </p>
      {pageDisagrees && (
        <p className="vh-warn">
          Achtung: Die Erklärung dieser Seite sagt „{answerLabel(task, task.answer)}“, dein Browser misst „{answerLabel(task, measuredResult)}“.
          Die Messung zählt.
        </p>
      )}
      <p>{task.why}</p>
      <p>
        Mehr dazu: <Link href={task.lesson.href}>{task.lesson.title}</Link>.
      </p>
    </>
  );

  const setTask = (taskId: string) => setS({ ...START, taskId });

  return (
    <Playground
      title="Erst tippen, dann messen"
      task={
        <p>
          Wähle eine Aufgabe, lies den Code unter „Code und Vorschau“ und gib deine Vorhersage ab. Nach „Messen“ rendert die Vorschau genau
          diesen Code, und dein Browser misst das echte Ergebnis. Es gibt keine Punkte, und nichts wird gespeichert.
        </p>
      }
      onReset={() => {
        setS(START);
        setM(null);
      }}
      previewLabel="Code und Vorschau"
      controls={
        <>
          <Select
            label="Aufgabe"
            value={s.taskId}
            options={TASKS.map((t, i) => ({ value: t.id, label: `${i + 1}. ${t.title}` }))}
            onChange={setTask}
          />
          <p className="vh-q">
            <strong>Frage:</strong> {task.question}
          </p>
          {task.kind === 'choice' ? (
            <fieldset className="pg-field vh-choices">
              <legend className="pg-field-head">Deine Vorhersage</legend>
              {task.options!.map((o) => (
                <label key={o.value} className="vh-choice">
                  <input
                    type="radio"
                    name={radioName}
                    value={o.value}
                    checked={s.choice === o.value}
                    onChange={() => setS((p) => ({ ...p, choice: o.value }))}
                  />
                  <span>{o.label}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <div className="pg-field">
              <label htmlFor={numId} className="pg-field-head">
                Deine Vorhersage in px
              </label>
              <input
                id={numId}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                spellCheck={false}
                className="pg-select vh-num-input"
                value={s.numText}
                placeholder="z.B. 120"
                aria-invalid={numInvalid || undefined}
                aria-describedby={numInvalid ? `${numId}-err` : undefined}
                onChange={(e) => setS((p) => ({ ...p, numText: e.target.value.slice(0, 12) }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setS((p) => ({ ...p, measured: true }));
                }}
              />
              {numInvalid && (
                <p id={`${numId}-err`} className="vh-err">
                  Bitte nur eine Zahl, z.B. 30 oder 30,5.
                </p>
              )}
            </div>
          )}
          <button type="button" className="btn btn-primary vh-measure" onClick={() => setS((p) => ({ ...p, measured: true }))}>
            Messen
          </button>
          <p id={statusId} className="vh-status" role="status">
            {measurement ? `Gemessen: ${answerLabel(task, measuredResult)}. ${verdict}` : ''}
          </p>
        </>
      }
      preview={
        <div className="vh-stage">
          <CodeView code={task.css} lang="css" label="CSS (fest)" />
          <CodeView code={task.html} lang="html" label="HTML (fest)" />
          {s.measured ? (
            <LivePreview
              key={task.id}
              title={`Vorschau: ${task.title}`}
              html={task.html}
              css={task.css}
              minHeight={task.minHeight ?? 120}
              onRender={onRender}
            />
          ) : (
            <div className="vh-placeholder">Die Vorschau erscheint nach „Messen“.</div>
          )}
        </div>
      }
      computed={computed}
      result={result}
      note="Gemessen wird live in deinem Browser: Farben, Abstände und Breiten mit getComputedStyle und getBoundingClientRect im Vorschau-iframe, die Stapelung mit document.elementFromPoint in der Mitte der Überlappung. Bei der Sticky-Aufgabe scrollt die Seite den inneren Container fest um 80px. Deine Eingabe wird nur als Zahl gelesen oder mit den Optionen verglichen, nie ausgeführt. Die Vorschau setzt eine Grundschrift von 16px und 16px Innenabstand am body."
    />
  );
}
