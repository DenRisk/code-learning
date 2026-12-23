'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniPlayground, type MiniDetail } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/vorhersagen.css';

/*
 * Lektion „Code lesen und Ergebnisse vorhersagen“ (css/css-vorhersagen): 14 Aufgaben, immer nur eine sichtbar.
 * Erst Code und Frage, nach der Antwort die Vorschau, die Messung und die Auflösung.
 *
 * Der Code jeder Aufgabe ist fest und steht in dieser Datei. Die Eingabe wird nur als Zahl gelesen oder als Option
 * verglichen, nie ausgeführt oder in die Vorschau eingefügt. Gemessen wird im Vorschau-iframe (sandbox ohne Skripte).
 */

interface Measurement {
  /** Gemessenes Ergebnis: Optionswert, Zahl in px oder null, wenn es zu keiner Option passt */
  result: string | number | null;
  values: { label: string; value: string }[];
}

interface Task {
  id: string;
  title: string;
  /** Die Frage der Methode, die diese Aufgabe entscheidet */
  step: string;
  html: string;
  css: string;
  /** Nur Darstellung (Farben, Größen ohne Einfluss auf die Antwort), steht nicht im gezeigten Code */
  look?: string;
  question: string;
  /** Ohne Optionen wird eine Zahl in px gefragt */
  options?: { value: string; label: string }[];
  /** Antwort laut Erklärung dieser Seite. Wird mit der Messung verglichen. */
  answer: string | number;
  /** Der entscheidende Punkt, direkt unter dem Ergebnis */
  short: ReactNode;
  /** Der ganze Weg, zugeklappt */
  why: ReactNode;
  lesson: { href: string; title: string };
  measure: (doc: Document) => Measurement | null;
  minHeight?: number;
}

/* ---------- Messhilfen ---------- */

// Knoten aus dem iframe: kein instanceof, getComputedStyle des iframe-Fensters
const style = (doc: Document, el: Element) => doc.defaultView!.getComputedStyle(el);
const q = (doc: Document, sel: string) => doc.querySelector(sel);
const round = (n: number) => Math.round(n * 10) / 10;
const px = (n: number) => `${String(round(n)).replace('.', ',')}px`;

const COLOR_NAMES: Record<string, string> = { 'rgb(255, 0, 0)': 'rot', 'rgb(0, 0, 255)': 'blau', 'rgb(0, 128, 0)': 'grün' };

/** Farbe eines Elements messen und auf einen Optionswert abbilden */
function measureColor(sel: string) {
  return (doc: Document): Measurement | null => {
    const el = q(doc, sel);
    if (!el) return null;
    const c = style(doc, el).color;
    return { result: COLOR_NAMES[c] ?? 'andere', values: [{ label: 'color', value: c }] };
  };
}

const COLOR_OPTIONS = [
  { value: 'rot', label: 'Rot' },
  { value: 'blau', label: 'Blau' },
  { value: 'andere', label: 'Weder noch' },
];
const BIG_TEXT = 'body{font-weight:700}.note,.card,.menu{font-size:20px}';

/* ---------- Die Aufgaben, sortiert nach den acht Fragen der Lektion ---------- */

const TASKS: Task[] = [
  {
    id: 'is',
    title: 'Spezifität mit :is()',
    step: '2 (Kaskade)',
    html: `<nav class="menu">
  <a class="link">Start</a>
</nav>`,
    css: `:is(#nav, .menu) a {
  color: red;
}
.menu a.link {
  color: blue;
}`,
    look: BIG_TEXT,
    question: 'Welche Farbe hat der Link? Eine id „nav“ gibt es nicht.',
    options: COLOR_OPTIONS,
    answer: 'rot',
    short: (
      <>
        <code>:is()</code> zählt wie sein stärkstes Argument, auch wenn dieses nichts trifft. Die ID entscheidet.
      </>
    ),
    why: (
      <>
        <code>:is(#nav, .menu) a</code> hat (1, 0, 1), obwohl es kein <code>#nav</code> gibt. <code>.menu a.link</code> hat nur (0, 2, 1). Die
        ID-Spalte entscheidet, die spätere Regel verliert.
      </>
    ),
    lesson: { href: '/css/is-where-not/', title: ':is(), :where() und :not()' },
    measure: measureColor('.link'),
  },
  {
    id: 'where',
    title: 'Spezifität mit :where()',
    step: '2 (Kaskade)',
    html: `<article class="card">
  <h2 class="title">Titel</h2>
</article>`,
    css: `h2:first-child {
  color: blue;
}
.card :where(h2.title) {
  color: red;
}`,
    look: '.title{margin:0}',
    question: 'Welche Farbe hat die Überschrift?',
    options: COLOR_OPTIONS,
    answer: 'blau',
    short: (
      <>
        <code>:where()</code> zählt nie. Übrig bleibt nur <code>.card</code>, und das ist zu schwach.
      </>
    ),
    why: (
      <>
        Von <code>.card :where(h2.title)</code> bleibt nur <code>.card</code>: (0, 1, 0). <code>h2:first-child</code> hat (0, 1, 1), denn eine
        Pseudoklasse zählt wie eine Klasse. Die Spezifität entscheidet vor der Reihenfolge. Dass die rote Regel später steht, hilft ihr nicht.
      </>
    ),
    lesson: { href: '/css/is-where-not/', title: ':is(), :where() und :not()' },
    measure: measureColor('.title'),
  },
  {
    id: 'layer',
    title: '@layer, !important',
    step: '2 (Kaskade)',
    html: `<div id="app">
  <button class="btn">Speichern</button>
</div>`,
    css: `@layer base, theme;
@layer theme {
  .btn { color: blue !important; }
}
@layer base {
  .btn { color: green !important; }
}
#app .btn { color: red !important; }`,
    look: '.btn{font:700 18px system-ui,sans-serif;padding:8px 14px}',
    question: 'Welche Farbe hat die Schrift des Buttons?',
    options: [
      { value: 'rot', label: 'Rot (ohne Layer, mit ID)' },
      { value: 'blau', label: 'Blau (Layer theme)' },
      { value: 'grün', label: 'Grün (Layer base)' },
    ],
    answer: 'grün',
    short: (
      <>
        Bei <code>!important</code> gewinnt der zuerst deklarierte Layer. CSS ohne Layer verliert.
      </>
    ),
    why: (
      <>
        Alle drei Deklarationen sind wichtig, deshalb dreht sich die Reihenfolge der Layer um. <code>@layer base, theme;</code> macht{' '}
        <code>base</code> zum ersten Layer, auch wenn sein Block weiter unten steht. Die ID in <code>#app .btn</code> zählt nicht, denn die
        Spezifität kommt erst nach den Layern.
      </>
    ),
    lesson: { href: '/css/cascade-layers/', title: 'Cascade Layers' },
    measure: measureColor('.btn'),
  },
  {
    id: 'keywords',
    title: 'inherit und initial',
    step: '3 (Vererbung)',
    html: `<p class="note">
  <span class="a">inherit</span>
  <span class="b">initial</span>
  <span class="c">unset</span>
</p>`,
    css: `.note { color: red; }
.a { color: inherit; }
.b { color: initial; }
.c { color: unset; }`,
    look: `${BIG_TEXT}.note{margin:0}`,
    question: 'Welche der drei Wörter sind rot?',
    options: [
      { value: 'a', label: 'Nur inherit' },
      { value: 'ac', label: 'inherit und unset' },
      { value: 'abc', label: 'Alle drei' },
      { value: 'none', label: 'Keins' },
    ],
    answer: 'ac',
    short: (
      <>
        <code>color</code> wird vererbt. Deshalb wirkt <code>unset</code> wie <code>inherit</code>.
      </>
    ),
    why: (
      <>
        <code>inherit</code> holt den computed value der Eltern. <code>unset</code> macht bei vererbten Eigenschaften dasselbe.{' '}
        <code>initial</code> setzt den Anfangswert. Für <code>color</code> ist das <code>canvastext</code>, bei hellem Farbschema meist Schwarz,
        und nicht die Farbe der Eltern.
      </>
    ),
    lesson: { href: '/css/vererbung/', title: 'Vererbung, inherit, initial, unset und revert' },
    measure: (doc) => {
      const els = ['.a', '.b', '.c'].map((s) => q(doc, s));
      if (els.some((e) => !e)) return null;
      const colors = els.map((e) => style(doc, e!).color);
      const key = ['a', 'b', 'c'].filter((_, i) => COLOR_NAMES[colors[i]] === 'rot').join('') || 'none';
      return {
        result: ['a', 'ac', 'abc', 'none'].includes(key) ? key : null,
        values: ['inherit', 'initial', 'unset'].map((k, i) => ({ label: `color: ${k}`, value: colors[i] })),
      };
    },
  },
  {
    id: 'customprop',
    title: 'Custom Properties',
    step: '4 (computed value)',
    html: `<div class="card">
  <p>Text</p>
</div>`,
    css: `:root {
  --brand: red;
  --text: var(--brand);
}
.card { --brand: blue; }
.card p { color: var(--text); }`,
    look: `${BIG_TEXT}p{margin:0}`,
    question: 'Welche Farbe hat der Text?',
    options: COLOR_OPTIONS,
    answer: 'rot',
    short: (
      <>
        <code>--text</code> ist schon an <code>:root</code> fertig ausgerechnet. Vererbt wird das Ergebnis.
      </>
    ),
    why: (
      <>
        <code>var()</code> in einer Custom Property wird dort eingesetzt, wo sie deklariert ist. <code>--text</code> ist an <code>:root</code>{' '}
        also <code>red</code>. Dass <code>.card</code> später <code>--brand</code> neu setzt, ändert <code>--text</code> nicht. Für Blau müsste{' '}
        <code>.card</code> auch <code>--text: var(--brand)</code> neu deklarieren.
      </>
    ),
    lesson: { href: '/css/custom-properties/', title: 'Custom Properties' },
    measure: measureColor('.card p'),
  },
  {
    id: 'em',
    title: 'em verschachtelt',
    step: '4 (computed value)',
    html: `<div class="card">
  <div class="card inner">Innen</div>
</div>`,
    css: `/* Grundschrift: 16px */
.card {
  font-size: 1.25em;
  padding: 1em;
}`,
    look: '.card{background:#f3e5f5}.inner{background:#e1bee7}',
    question: 'Wie groß ist padding-left der inneren Karte?',
    answer: 25,
    short: (
      <>
        Die Schrift wächst zweimal: 16 → 20 → 25px. <code>padding: 1em</code> meint die eigene Schrift.
      </>
    ),
    why: (
      <>
        In <code>font-size</code> bezieht sich <code>em</code> auf die Schrift der Eltern, in allen anderen Eigenschaften auf die eigene. Äußere
        Karte: 1,25 × 16 = 20px. Innere Karte: 1,25 × 20 = 25px. <code>padding: 1em</code> sind dort also 25px. Das Aufschaukeln heißt
        Compounding.
      </>
    ),
    lesson: { href: '/css/einheiten/', title: 'CSS-Einheiten' },
    measure: (doc) => {
      const outer = q(doc, '.card');
      const inner = q(doc, '.inner');
      if (!outer || !inner) return null;
      const si = style(doc, inner);
      return {
        result: round(parseFloat(si.paddingLeft)),
        values: [
          { label: 'font-size außen', value: style(doc, outer).fontSize },
          { label: 'font-size innen', value: si.fontSize },
          { label: 'padding-left innen', value: si.paddingLeft },
        ],
      };
    },
  },
  {
    id: 'box',
    title: 'Breite einer Box',
    step: '5 (Box Model)',
    html: `<div class="outer">
  <div class="box">Box</div>
</div>`,
    css: `/* kein box-sizing-Reset */
.outer { width: 240px; }
.box {
  width: 50%;
  padding: 0 20px;
  border: 5px solid;
}`,
    look: '.outer{background:#f3e5f5}.box{border-color:#5b4a63;background:#fff}',
    question: 'Wie breit ist .box auf dem Bildschirm, mit Border?',
    answer: 170,
    short: '120px Inhalt, dazu 2 × 20px Padding und 2 × 5px Border.',
    why: (
      <>
        Ohne Reset gilt <code>box-sizing: content-box</code>. <code>width: 50%</code> von 240px sind 120px nur für den Inhalt. Padding und
        Border kommen dazu, zusammen 170px. Mit <code>border-box</code> wären es 120px.
      </>
    ),
    lesson: { href: '/css/box-model/', title: 'Box Model und box-sizing' },
    measure: (doc) => {
      const el = q(doc, '.box');
      if (!el) return null;
      const w = el.getBoundingClientRect().width;
      const s = style(doc, el);
      return {
        result: round(w),
        values: [
          { label: 'Breite mit Border', value: px(w) },
          { label: 'width (nur Inhalt)', value: s.width },
          { label: 'box-sizing', value: s.boxSizing },
        ],
      };
    },
  },
  {
    id: 'margin',
    title: 'Margins über zwei Ebenen',
    step: '6 (Formatting Context)',
    html: `<div class="a">A</div>
<div class="wrap">
  <div class="b">B</div>
</div>`,
    css: `.a { margin-bottom: 20px; }
.wrap { margin-top: 10px; }
.b { margin-top: 30px; }`,
    look: '.a,.b{background:#f3e5f5;padding-inline:8px}',
    question: 'Wie groß ist der Abstand zwischen A und B?',
    answer: 30,
    short: 'Alle drei Margins fallen zusammen. Die größte gewinnt.',
    why: (
      <>
        Drei Margins grenzen aneinander: die untere von A, die obere von <code>.wrap</code> und die obere von B. Zwischen <code>.wrap</code> und
        B liegt kein Padding, keine Border und kein Text. Bei nur positiven Margins gewinnt die größte: 30px, nicht 60px.
      </>
    ),
    lesson: { href: '/css/margin-collapsing/', title: 'Margin Collapsing' },
    measure: (doc) => {
      const [a, w, b] = ['.a', '.wrap', '.b'].map((s) => q(doc, s)?.getBoundingClientRect());
      if (!a || !b || !w) return null;
      return {
        result: round(b.top - a.bottom),
        values: [
          { label: 'Abstand A bis B', value: px(b.top - a.bottom) },
          { label: 'Abstand A bis .wrap', value: px(w.top - a.bottom) },
        ],
      };
    },
  },
  {
    id: 'percent',
    title: 'Prozenthöhe',
    step: '6 (Formatting Context)',
    html: `<div class="panel">
  <div class="fill"></div>
</div>`,
    css: `.panel { min-height: 100px; }
.fill { height: 100%; }`,
    look: '.panel{background:#f3e5f5}.fill{background:#c21366}',
    question: 'Wie hoch ist .fill?',
    answer: 0,
    short: (
      <>
        <code>min-height</code> legt die Höhe nicht fest. <code>100%</code> wirkt dann wie <code>auto</code>, und <code>.fill</code> ist leer.
      </>
    ),
    why: (
      <>
        Die Höhe von <code>.panel</code> bleibt <code>auto</code>. Ohne festgelegte Höhe am Containing Block wird <code>height: 100%</code> wie{' '}
        <code>auto</code> behandelt. <code>.fill</code> ist leer, also 0px hoch, obwohl <code>.panel</code> 100px hoch ist.
      </>
    ),
    lesson: { href: '/css/intrinsische-groessen/', title: 'Intrinsische Größen' },
    measure: (doc) => {
      const f = q(doc, '.fill')?.getBoundingClientRect();
      const p = q(doc, '.panel')?.getBoundingClientRect();
      if (!f || !p) return null;
      return {
        result: round(f.height),
        values: [
          { label: 'Höhe .fill', value: px(f.height) },
          { label: 'Höhe .panel', value: px(p.height) },
        ],
      };
    },
  },
  {
    id: 'flex',
    title: 'flex: 1',
    step: '6 (Formatting Context)',
    html: `<div class="row">
  <aside class="side">Menü</aside>
  <main class="main">
    <div class="wide"></div>
  </main>
</div>`,
    css: `.row {
  display: flex;
  width: 240px;
}
.side { flex: 0 0 80px; }
.main { flex: 1; }
.wide { width: 200px; }`,
    look: '.row{outline:2px dashed #5b4a63}.main{background:#f3e5f5;padding-block:8px}.wide{height:24px;background:#c21366}',
    question: 'Wie breit ist .main?',
    answer: 200,
    short: (
      <>
        Ein Flex-Item schrumpft nicht unter seinen Inhalt. Es hat <code>min-width: auto</code>.
      </>
    ),
    why: (
      <>
        Rechnerisch bekäme <code>.main</code> 240 − 80 = 160px. Der 200px breite Block hebt die automatische Mindestgröße aber auf 200px. Die
        Zeile läuft 40px über. Abhilfe: <code>min-width: 0</code> an <code>.main</code>. Der Block steht für eine lange URL, eine Tabelle oder
        ein Bild.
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
          { label: 'Breite .main', value: px(w) },
          { label: 'min-width von .main', value: style(doc, m).minWidth },
          { label: 'Überlauf der Zeile', value: px(row.scrollWidth - row.clientWidth) },
        ],
      };
    },
  },
  {
    id: 'grid',
    title: '1fr',
    step: '6 (Formatting Context)',
    html: `<div class="grid">
  <div>A</div>
  <div><div class="wide"></div></div>
  <div>C</div>
</div>`,
    css: `.grid {
  display: grid;
  width: 240px;
  grid-template-columns:
    repeat(3, 1fr);
}
.wide { width: 120px; }`,
    look: '.grid>*{background:#f3e5f5;outline:1px solid #5b4a63;padding-block:8px}.wide{height:24px;background:#c21366}',
    question: 'Wie breit ist die erste Spalte?',
    answer: 60,
    short: 'Die mittlere Spalte behält 120px. Für die beiden anderen bleiben je 60px.',
    why: (
      <>
        <code>1fr</code> heißt <code>minmax(auto, 1fr)</code>. Das Minimum der mittleren Spalte ist der 120px breite Block, 240 ÷ 3 = 80px wäre
        zu wenig. Der Rest von 120px verteilt sich auf zwei Spalten. Gleich breite Spalten gibt es mit <code>repeat(3, minmax(0, 1fr))</code>.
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
          { label: 'Breite 1. Spalte', value: px(w) },
          { label: 'Alle Spalten', value: style(doc, g).gridTemplateColumns },
        ],
      };
    },
  },
  {
    id: 'sticky',
    title: 'sticky und overflow',
    step: '7 (Containing Block)',
    html: `<div class="scroller">
  <div class="layout">
    <h3 class="head">Überschrift</h3>
    <p class="body">Langer Inhalt</p>
  </div>
</div>`,
    css: `.scroller {
  height: 120px;
  overflow-y: auto;
}
.layout { overflow-x: hidden; }
.head {
  position: sticky;
  top: 0;
}`,
    look: '.scroller{outline:2px dashed #5b4a63}.head{margin:0;background:#c21366;color:#fff}.body{height:400px;margin:0;box-sizing:border-box;padding:70px 8px 0;background:linear-gradient(#f3e5f5,#c9a7d8)}',
    question: 'Die Seite scrollt .scroller um 80px. Wo steht die Überschrift?',
    options: [
      { value: 'sticks', label: 'Sie klebt oben an .scroller' },
      { value: 'gone', label: 'Sie ist weggescrollt' },
    ],
    answer: 'gone',
    short: (
      <>
        <code>.layout</code> ist durch <code>overflow-x: hidden</code> selbst ein Scroll-Container, scrollt aber nie.
      </>
    ),
    why: (
      <>
        Steht <code>overflow-x</code> auf <code>hidden</code>, wird <code>overflow-y: visible</code> zu <code>auto</code>. Ein Sticky-Element
        bezieht sich auf den nächsten Scroll-Container, und das ist jetzt <code>.layout</code>. Die Überschrift wandert mit dem Inhalt aus dem
        Bild. Mit <code>overflow-x: clip</code> würde sie kleben.
      </>
    ),
    lesson: { href: '/css/sticky/', title: 'position: sticky' },
    measure: (doc) => {
      const sc = q(doc, '.scroller');
      const head = q(doc, '.head');
      const layout = q(doc, '.layout');
      if (!sc || !head || !layout) return null;
      // Feste Aktion der Seite, keine Eingabe: den inneren Scroll-Container um 80px scrollen
      sc.scrollTop = 80;
      const offset = head.getBoundingClientRect().top - sc.getBoundingClientRect().top;
      return {
        result: Math.abs(offset) < 1.5 ? 'sticks' : offset < -40 ? 'gone' : null,
        values: [
          { label: 'Gescrollt', value: px(sc.scrollTop) },
          { label: 'Überschrift zu .scroller', value: px(offset) },
          { label: 'overflow-y von .layout', value: style(doc, layout).overflowY },
        ],
      };
    },
  },
  {
    id: 'fixed',
    title: 'fixed und transform',
    step: '7 (Containing Block)',
    html: `<div class="card">
  Karte
  <div class="badge">Neu</div>
</div>`,
    css: `.card { transform: translateX(0); }
.badge {
  position: fixed;
  top: 0;
  right: 0;
}`,
    look: '.card{margin-top:30px;height:70px;background:#f3e5f5;padding-left:8px}.badge{background:#c21366;color:#fff;padding:2px 8px}',
    question: 'Wo sitzt das Badge?',
    options: [
      { value: 'viewport', label: 'Oben rechts in der Vorschau' },
      { value: 'card', label: 'Oben rechts in .card' },
    ],
    answer: 'card',
    short: (
      <>
        <code>transform</code> fängt <code>fixed</code> ein, auch wenn <code>translateX(0)</code> nichts verschiebt.
      </>
    ),
    why: (
      <>
        <code>fixed</code> richtet sich normalerweise am Viewport aus. In der Demo ist das die Vorschau. Hat ein Vorfahre <code>transform</code>,{' '}
        <code>filter</code> oder einige andere Eigenschaften, wird er zum Containing Block. Das Badge sitzt deshalb in der Karte und scrollt mit
        ihr.
      </>
    ),
    lesson: { href: '/css/position/', title: 'position und der Containing Block' },
    measure: (doc) => {
      const card = q(doc, '.card');
      const b = q(doc, '.badge')?.getBoundingClientRect();
      if (!card || !b) return null;
      const c = card.getBoundingClientRect();
      const inCard = Math.abs(b.top - c.top) < 1 && Math.abs(b.right - c.right) < 1;
      return {
        result: inCard ? 'card' : Math.abs(b.top) < 1 ? 'viewport' : null,
        values: [
          { label: 'Oberkante Badge', value: px(b.top) },
          { label: 'Oberkante .card', value: px(c.top) },
          { label: 'transform von .card', value: style(doc, card).transform },
        ],
      };
    },
  },
  {
    id: 'zindex',
    title: 'z-index: 9999',
    step: '8 (Stacking)',
    html: `<header class="header">
  <div class="dropdown">Menü</div>
</header>
<div class="card">Karte</div>`,
    css: `.header {
  position: sticky;
  top: 0;
}
.dropdown {
  position: absolute;
  z-index: 9999;
}
.card {
  position: relative;
  z-index: 1;
}`,
    look: '.header{height:32px;background:#f3e5f5}.dropdown{top:22px;left:20px;width:140px;height:60px;background:#c21366;color:#fff;padding-left:8px}.card{height:70px;background:#1d5fb8;color:#fff;text-align:right;padding-right:8px}',
    question: 'Dropdown und Karte überlappen sich. Was liegt oben?',
    options: [
      { value: 'dropdown', label: 'Das Dropdown (9999)' },
      { value: 'card', label: 'Die Karte (1)' },
    ],
    answer: 'card',
    short: (
      <>
        <code>sticky</code> erzeugt einen Stacking Context. 9999 zählt nur innerhalb von <code>.header</code>.
      </>
    ),
    why: (
      <>
        Im gemeinsamen Kontext stehen sich <code>.header</code> (Level 0, kein <code>z-index</code>) und <code>.card</code> (Level 1) gegenüber.
        Die Karte liegt über dem ganzen Header, also auch über seinem Dropdown.
      </>
    ),
    lesson: { href: '/css/stacking-context/', title: 'z-index und Stacking Contexts' },
    measure: (doc) => {
      const d = q(doc, '.dropdown');
      const a = d?.getBoundingClientRect();
      const b = q(doc, '.card')?.getBoundingClientRect();
      if (!d || !a || !b) return null;
      // Mitte der Überlappung
      const x = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2;
      const y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
      const hit = doc.elementFromPoint(x, y);
      return {
        result: hit?.closest('.card') ? 'card' : hit?.closest('.dropdown') ? 'dropdown' : null,
        values: [
          { label: 'Oben in der Überlappung', value: hit ? `${hit.localName}.${hit.classList[0] ?? ''}` : 'nichts' },
          { label: 'z-index des Dropdowns', value: style(doc, d).zIndex },
        ],
      };
    },
  },
];

function answerLabel(t: Task, v: string | number | null): string {
  if (v === null) return 'nicht zuzuordnen';
  if (typeof v === 'number') return px(v);
  return t.options?.find((o) => o.value === v)?.label ?? v;
}

/** Zahl aus der Eingabe lesen: „30“, „30px“, „30,5“. Alles andere ergibt null. */
function parseNumber(text: string): number | null {
  const t = text.trim().replace(/\s*px$/i, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

const same = (a: string | number | null, b: string | number | null) =>
  a !== null && b !== null && (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 0.5 : a === b);

interface State {
  index: number;
  numText: string;
  /** null, solange die Aufgabe offen ist */
  given: { value: string | number } | null;
  error: boolean;
}

const START: State = { index: 0, numText: '', given: null, error: false };

/** „Erst tippen, dann messen“: Vorhersage abgeben, dann misst der Browser das echte Ergebnis. */
export function PredictionDemo() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<{ id: string; data: Measurement } | null>(null);
  const numId = useId();
  const answerRef = useRef<HTMLDivElement>(null);
  const answered = s.given !== null;

  const task = TASKS[s.index];
  const data = answered && m?.id === task.id ? m.data : null;

  const onRender = useCallback(
    (doc: Document) => {
      const next = task.measure(doc);
      if (next) setM({ id: task.id, data: next });
    },
    [task],
  );

  // Die Antwort-Knöpfe verschwinden nach dem Klick. Der Fokus wandert deshalb zum Ergebnis.
  useEffect(() => {
    if (answered) answerRef.current?.focus({ preventScroll: true });
  }, [answered]);

  const goTo = (index: number) => setS({ ...START, index });
  const submitNumber = () =>
    setS((p) => {
      const value = parseNumber(p.numText);
      return value === null ? { ...p, error: true } : { ...p, given: { value }, error: false };
    });

  const hit = data && s.given ? same(s.given.value, data.result) : false;
  const details: MiniDetail[] = !answered
    ? []
    : [
        {
          label: 'Erklärung',
          content: (
            <>
              <p>
                <strong>Es entscheidet Frage {task.step}.</strong> {task.why}
              </p>
              <p>
                Mehr dazu:{' '}
                <Link href={task.lesson.href} className="vh-link">
                  {task.lesson.title}
                </Link>
              </p>
            </>
          ),
        },
        { label: 'Messwerte', content: data ? <Facts items={data.values} /> : <p>Wird gemessen …</p> },
        { label: 'Code', content: <TaskCode task={task} /> },
      ];

  return (
    <MiniPlayground
      title="Erst tippen, dann messen"
      task={
        <>
          <strong className="vh-q">Frage:</strong> {task.question}
        </>
      }
      onReset={() => setS(START)}
      controls={
        <div className="vh-nav">
          <Select
            label={`Aufgabe ${s.index + 1} von ${TASKS.length}`}
            value={String(s.index)}
            options={TASKS.map((t, i) => ({ value: String(i), label: `${i + 1}. ${t.title}` }))}
            onChange={(v) => goTo(Number(v))}
          />
          <button type="button" className="vh-btn" onClick={() => goTo((s.index + 1) % TASKS.length)}>
            Weiter
          </button>
        </div>
      }
      result={
        data && s.given ? (
          <>
            <strong>
              {hit ? 'Richtig' : 'Nicht ganz'}. Gemessen: {answerLabel(task, data.result)}.
            </strong>{' '}
            {!hit && <>Dein Tipp: {answerLabel(task, s.given.value)}. </>}
            {task.short}
            {!same(task.answer, data.result) && <> Dein Browser misst etwas anderes, als diese Erklärung erwartet. Die Messung zählt.</>}
          </>
        ) : undefined
      }
      details={details}
    >
      {answered ? (
        <div ref={answerRef} tabIndex={-1} role="group" aria-label="Ergebnis im Browser" className="vh-answer">
          <LivePreview
            key={task.id}
            title={`Vorschau: ${task.title}`}
            html={task.html}
            css={`${task.look ?? ''}\n${task.css}`}
            minHeight={task.minHeight ?? 64}
            onRender={onRender}
          />
        </div>
      ) : (
        <>
          <TaskCode task={task} />
          {task.options ? (
            <div className="vh-options" role="group" aria-label="Deine Antwort">
              {task.options.map((o) => (
                <button key={o.value} type="button" className="vh-option" onClick={() => setS((p) => ({ ...p, given: { value: o.value } }))}>
                  {o.label}
                </button>
              ))}
            </div>
          ) : (
            <form
              className="pg-field"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                submitNumber();
              }}
            >
              <label htmlFor={numId} className="pg-field-head">
                Deine Antwort in px
              </label>
              <div className="vh-num">
                <input
                  id={numId}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  className="pg-select vh-num-input"
                  value={s.numText}
                  aria-invalid={s.error || undefined}
                  aria-describedby={s.error ? `${numId}-err` : undefined}
                  onChange={(e) => setS((p) => ({ ...p, numText: e.target.value.slice(0, 12), error: false }))}
                />
                <button type="submit" className="vh-btn is-primary">
                  Messen
                </button>
              </div>
              {s.error && (
                <p id={`${numId}-err`} className="vh-err" role="alert">
                  Bitte gib eine Zahl ein, z.B. 30.
                </p>
              )}
            </form>
          )}
        </>
      )}
    </MiniPlayground>
  );
}

/** HTML und CSS einer Aufgabe als ein Block. Die beiden Teile trennt eine Linie. */
function TaskCode({ task }: { task: Task }) {
  return (
    <div className="vh-code">
      <CodeView code={task.html} lang="html" label="HTML" />
      <CodeView code={task.css} lang="css" label="CSS" />
    </div>
  );
}
