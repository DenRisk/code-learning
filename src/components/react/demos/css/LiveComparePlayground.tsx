'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import { ScrollTable } from '@/components/site/ScrollTable';
import '../../../../styles/demos/css-interviewfragen.css';

// „Erklär es am lebenden Objekt“: klassische Begriffspaare aus CSS-Interviews an einer festen Demo.
// Die Seite misst nach jedem Rendern ALLE Varianten eines Paars: Sie tauscht dafür kurz das CSS der Vorschau aus,
// misst und stellt es im selben Task wieder her. Dazwischen malt der Browser nicht.
// Alles, was hier läuft, ist fester Code dieser Datei. Eingaben gibt es nur über Auswahlfelder.

interface Row {
  label: string;
  value: string;
  /** Woher der Wert kommt oder was er bedeutet */
  note?: string;
}

interface Measurement {
  rows: Row[];
  /** Hinweis, wenn Messung und Regel aus der Lektion nicht zusammenpassen */
  mismatch?: string;
}

interface Pair {
  id: string;
  label: string;
  variants: { value: string; label: string }[];
  html: string;
  /** Das CSS, das wirkt und angezeigt wird */
  css: (v: string) => string;
  /** Nur Darstellung (Farben, Schrift). Steht nicht im angezeigten Code. */
  visual: string;
  /**
   * Zwischenzustand ohne Transition und Animation. Nötig für das Paar Transition/Animation,
   * damit das Umschalten zum Messen nicht selbst eine Transition auslöst.
   */
  neutral?: string;
  measure: (doc: Document, v: string) => Measurement;
  /** Worauf du in der Vorschau achten kannst */
  look: ReactNode;
  /** Ein Satz für das Interview */
  answer: ReactNode;
  links: { href: string; title: string }[];
}

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
const px = (n: number) => `${fmt(n)}px`;
const near = (a: number, b: number) => Math.abs(a - b) < 0.6;

// Knoten aus dem iframe stammen aus einem anderen Fenster: kein instanceof, getComputedStyle des iframes nehmen.
const q = (doc: Document, sel: string) => doc.querySelector(sel) as HTMLElement;
const style = (doc: Document, el: Element) => doc.defaultView!.getComputedStyle(el);
const rect = (el: Element) => el.getBoundingClientRect();

const FONT = `body{font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}`;

const PAIRS: Pair[] = [
  {
    id: 'box-sizing',
    label: 'content-box oder border-box',
    variants: [
      { value: 'content-box', label: 'content-box' },
      { value: 'border-box', label: 'border-box' },
    ],
    html: `<div class="box">Box</div>`,
    css: (v) => `.box {
  box-sizing: ${v};
  width: 200px;
  padding: 20px;
  border: 5px solid #5b4a63;
}`,
    visual: `${FONT}.box{background:#bfe0ff;background-clip:content-box;color:#1e1226;font-weight:700}`,
    measure: (doc, v) => {
      const box = q(doc, '.box');
      const s = style(doc, box);
      const w = rect(box).width;
      const content = box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      const expected = v === 'content-box' ? 250 : 200;
      return {
        rows: [
          { label: 'Sichtbare Breite', value: px(w), note: 'getBoundingClientRect().width' },
          { label: 'Breite des Inhalts', value: px(content), note: 'clientWidth minus Padding' },
          { label: 'getComputedStyle(box).width', value: s.width, note: 'gibt width so aus, wie box-sizing sie meint' },
        ],
        mismatch: near(w, expected) ? undefined : `Laut Regel wären es ${expected}px, gemessen sind ${px(w)}.`,
      };
    },
    look: <>Der hellblaue Bereich ist die Content Box. Achte darauf, welche Box gleich breit bleibt.</>,
    answer: (
      <>
        Bei <code>content-box</code> (Standard) meint <code>width</code> nur den Inhalt, Padding und Border kommen dazu. Bei{' '}
        <code>border-box</code> umfasst <code>width</code> Inhalt, Padding und Border, der Inhalt wird kleiner.
      </>
    ),
    links: [{ href: '/css/box-model/', title: 'Box Model und box-sizing' }],
  },
  {
    id: 'em-rem',
    label: 'em oder rem',
    variants: [
      { value: 'em', label: '1.2em' },
      { value: 'rem', label: '1.2rem' },
    ],
    html: `<ul class="l1">
  <li>Ebene 1
    <ul class="l2">
      <li>Ebene 2
        <ul class="l3">
          <li>Ebene 3</li>
        </ul>
      </li>
    </ul>
  </li>
</ul>`,
    css: (v) => `li {
  font-size: 1.2${v};
}`,
    visual: `body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif}ul{margin:0;padding-left:18px}.l1{padding-left:0;list-style:none}li{color:#1e1226;line-height:1.3}`,
    measure: (doc, v) => {
      const root = parseFloat(style(doc, doc.documentElement).fontSize);
      const sizes = ['.l1 > li', '.l2 > li', '.l3 > li'].map((sel) => parseFloat(style(doc, q(doc, sel)).fontSize));
      const expected = sizes.map((_, i) => (v === 'em' ? root * 1.2 ** (i + 1) : root * 1.2));
      const bad = sizes.findIndex((s, i) => !near(s, expected[i]));
      return {
        rows: sizes.map((s, i) => ({
          label: `font-size Ebene ${i + 1}`,
          value: px(s),
          note: 'getComputedStyle().fontSize',
        })),
        mismatch: bad < 0 ? undefined : `Ebene ${bad + 1}: laut Regel ${px(expected[bad])}, gemessen ${px(sizes[bad])}.`,
      };
    },
    look: <>Die Schrift jeder Ebene. Mit em wächst sie bei jeder Verschachtelung weiter.</>,
    answer: (
      <>
        <code>rem</code> bezieht sich immer auf die font-size von <code>html</code>. <code>em</code> bezieht sich auf die eigene
        font-size, in <code>font-size</code> selbst auf die der Eltern. Deshalb schaukeln sich em-Schriftgrößen beim Verschachteln auf.
      </>
    ),
    links: [{ href: '/css/einheiten/', title: 'CSS-Einheiten' }],
  },
  {
    id: 'px-pct',
    label: 'px oder %',
    variants: [
      { value: 'px', label: 'width: 100px' },
      { value: 'pct', label: 'width: 50%' },
    ],
    html: `<div class="wide">
  <div class="bar">Balken</div>
</div>
<div class="narrow">
  <div class="bar">Balken</div>
</div>`,
    css: (v) => `.wide {
  width: 240px;
}
.narrow {
  width: 120px;
}
.bar {
  width: ${v === 'px' ? '100px' : '50%'};
}`,
    visual: `${FONT}.wide,.narrow{margin-bottom:12px;background:#f3eef5;outline:1px dashed #b9a5c4}.bar{background:#d6186f;color:#fff;font-weight:700;padding:2px 0;white-space:nowrap;overflow:hidden}`,
    measure: (doc, v) => {
      const [wide, narrow] = [...doc.querySelectorAll('.bar')].map((b) => rect(b).width);
      const exp = v === 'px' ? [100, 100] : [120, 60];
      return {
        rows: [
          { label: 'Balken im 240px-Container', value: px(wide), note: 'getBoundingClientRect().width' },
          { label: 'Balken im 120px-Container', value: px(narrow), note: 'getBoundingClientRect().width' },
        ],
        mismatch: near(wide, exp[0]) && near(narrow, exp[1]) ? undefined : `Laut Regel ${px(exp[0])} und ${px(exp[1])}.`,
      };
    },
    look: <>Die gestrichelten Rahmen sind die Container. Bei Prozent hängt der Balken an ihrer Breite.</>,
    answer: (
      <>
        <code>px</code> ist eine feste Länge (ein Referenzpixel, kein Gerätepixel). <code>%</code> hängt von der Eigenschaft ab: Bei{' '}
        <code>width</code> ist es die Breite des Containing Blocks, bei <code>padding</code> und <code>margin</code> dessen Inline-Größe,
        auch oben und unten.
      </>
    ),
    links: [{ href: '/css/einheiten/', title: 'CSS-Einheiten' }],
  },
  {
    id: 'hide',
    label: 'display: none, visibility: hidden oder opacity: 0',
    variants: [
      { value: 'display: none', label: 'display: none' },
      { value: 'visibility: hidden', label: 'visibility: hidden' },
      { value: 'opacity: 0', label: 'opacity: 0' },
    ],
    html: `<div class="row">
  <button type="button" class="a">A</button>
  <button type="button" class="b">B</button>
  <button type="button" class="c">C</button>
</div>`,
    css: (v) => `.row {
  display: flex;
  gap: 8px;
}
.row button {
  width: 64px;
  height: 40px;
}
.b {
  ${v};
}`,
    visual: `${FONT}.row button{font:700 15px system-ui,sans-serif;color:#1e1226;background:#fde7c8;border:2px solid #5b4a63;border-radius:6px}.row{padding:4px;background:#f3eef5}`,
    measure: (doc, v) => {
      const row = q(doc, '.row');
      const b = q(doc, '.b');
      const c = q(doc, '.c');
      const rr = rect(row);
      const rs = style(doc, row);
      // Mitte der Stelle, an der B ohne Verstecken stünde: Innenkante + Breite A + gap + halbe Breite B
      const x = rr.left + parseFloat(rs.paddingLeft) + 64 + 8 + 32;
      const y = rr.top + rr.height / 2;
      const hit = doc.elementFromPoint(x, y);
      const name = !hit
        ? 'nichts'
        : hit.localName === 'button'
          ? `Button ${hit.textContent?.trim()}`
          : hit.classList.contains('row')
            ? 'Container .row'
            : `<${hit.localName}>`;
      const bs = style(doc, b);
      const hasBox = b.getClientRects().length > 0;
      const focusable = hasBox && bs.display !== 'none' && bs.visibility === 'visible';
      const cLeft = rect(c).left - rr.left - parseFloat(rs.paddingLeft);
      const expHit = v === 'display: none' ? 'Button C' : v === 'visibility: hidden' ? 'Container .row' : 'Button B';
      return {
        rows: [
          { label: 'Breite von B', value: px(rect(b).width), note: 'getBoundingClientRect()' },
          { label: 'C beginnt bei', value: px(cLeft), note: 'Abstand zur Innenkante von .row' },
          { label: 'Treffer an der Stelle von B', value: name, note: 'document.elementFromPoint()' },
          {
            label: 'Per Tab erreichbar',
            value: focusable ? 'ja' : 'nein',
            note: 'abgeleitet aus Box, display und visibility, nicht per focus() gemessen',
          },
        ],
        mismatch: name === expHit ? undefined : `Laut Lektion wäre der Treffer „${expHit}“.`,
      };
    },
    look: <>Wohin rückt C? Und was triffst du, wenn du an die Stelle von B klickst?</>,
    answer: (
      <>
        <code>display: none</code> entfernt die Box: kein Platz, keine Klicks, kein Fokus. <code>visibility: hidden</code> behält den
        Platz, ist aber nicht klickbar und nicht fokussierbar. <code>opacity: 0</code> macht nur durchsichtig: Platz, Klicks, Fokus und
        Screenreader bleiben.
      </>
    ),
    links: [{ href: '/css/verstecken/', title: 'display: none, visibility und opacity' }],
  },
  {
    id: 'position',
    label: 'absolute, fixed oder sticky',
    variants: [
      { value: 'absolute', label: 'absolute' },
      { value: 'fixed', label: 'fixed' },
      { value: 'sticky', label: 'sticky' },
    ],
    html: `<div class="scroller" tabindex="0" role="region" aria-label="Scrollbereich mit Karte">
  <div class="card">
    <p class="badge">Badge</p>
    <p class="after">Absatz danach</p>
    <p>Fülltext 1</p>
    <p>Fülltext 2</p>
    <p>Fülltext 3</p>
    <p>Fülltext 4</p>
    <p>Fülltext 5</p>
    <p>Fülltext 6</p>
    <p>Fülltext 7</p>
  </div>
</div>`,
    css: (v) => `.scroller {
  height: 150px;
  overflow: auto;
}
.card {
  position: relative;
}
.badge {
  position: ${v};
  top: 0;
  right: 0;
}`,
    visual: `${FONT}.scroller{border:2px solid #5b4a63;border-radius:6px;background:#fff}.scroller:focus-visible{outline:3px solid #c21366;outline-offset:2px}.card p{margin:0 0 8px;padding:2px 8px;color:#1e1226}.badge{width:max-content;background:#d6186f;color:#fff!important;font-weight:700;border-radius:4px}.after{background:#fde7c8}`,
    measure: (doc, v) => {
      const sc = q(doc, '.scroller');
      const badge = q(doc, '.badge');
      const after = q(doc, '.after');
      const card = q(doc, '.card');
      const orig = sc.scrollTop;
      sc.scrollTop = 0;
      // Bezug: Innenkante des Scrollbereichs (ohne Rahmen), dort liegt der Scrollport
      const edge = () => rect(sc).top + sc.clientTop;
      const t0 = rect(badge).top - edge();
      const afterTop = rect(after).top - rect(card).top;
      const inFlow = afterTop >= rect(badge).height - 0.5;
      sc.scrollTop = 60;
      const scrolled = sc.scrollTop;
      const t1 = rect(badge).top - edge();
      sc.scrollTop = orig;
      const op = badge.offsetParent;
      const expFlow = v === 'sticky';
      return {
        rows: [
          {
            label: 'Platz im Fluss',
            value: `${inFlow ? 'reserviert' : 'nicht reserviert'} (${px(afterTop)})`,
            note: 'in Klammern: Abstand von „Absatz danach“ zur Kartenoberkante',
          },
          {
            label: 'Oberkante zur Innenkante des Scrollbereichs',
            value: `${px(t0)} → ${px(t1)}`,
            note: `vor und nach ${fmt(scrolled)}px Scrollen im Kasten`,
          },
          {
            label: 'offsetParent',
            value: !op ? 'null' : op.className ? `.${op.className}` : `<${op.localName}>`,
            note: 'nicht immer der Containing Block',
          },
        ],
        mismatch: inFlow === expFlow ? undefined : `Laut Lektion bleibt nur sticky im Fluss.`,
      };
    },
    look: <>Scroll im Kasten (Maus, oder Tab und Pfeiltasten). Wer scrollt mit, wer bleibt stehen, wer klebt?</>,
    answer: (
      <>
        <code>absolute</code> verlässt den Fluss und misst ab dem nächsten positionierten Vorfahren, scrollt also mit ihm.{' '}
        <code>fixed</code> verlässt den Fluss und misst meist ab dem Viewport. <code>sticky</code> bleibt im Fluss und klebt erst ab der
        Schwelle im nächsten Scroll-Container.
      </>
    ),
    links: [
      { href: '/css/position/', title: 'position und der Containing Block' },
      { href: '/css/sticky/', title: 'position: sticky' },
    ],
  },
  {
    id: 'is-where',
    label: ':is() oder :where()',
    variants: [
      { value: 'is', label: ':is()' },
      { value: 'where', label: ':where()' },
    ],
    html: `<article id="main">
  <p class="note">Welche Regel gewinnt?</p>
</article>`,
    css: (v) => `:${v}(#main, article) .note {
  color: #1d5fb8; /* Regel 1: blau */
}
.note {
  color: #b3261e; /* Regel 2: rot */
}`,
    visual: `${FONT}.note{margin:0;font-size:20px;font-weight:700}`,
    measure: (doc, v) => {
      const color = style(doc, q(doc, '.note')).color;
      const winner = color === 'rgb(29, 95, 184)' ? 'Regel 1 (blau)' : color === 'rgb(179, 38, 30)' ? 'Regel 2 (rot)' : 'unklar';
      // Selbst berechnet: :is() zählt wie das spezifischste Argument (#main), :where() zählt 0
      const spec1 = v === 'is' ? '(1, 1, 0)' : '(0, 1, 0)';
      const expected = v === 'is' ? 'Regel 1 (blau)' : 'Regel 2 (rot)';
      return {
        rows: [
          { label: 'color', value: color, note: 'getComputedStyle()' },
          { label: 'Gewinner (gemessen)', value: winner },
          { label: 'Spezifität Regel 1', value: spec1, note: 'von der Seite berechnet' },
          { label: 'Spezifität Regel 2', value: '(0, 1, 0)', note: 'von der Seite berechnet, steht später' },
        ],
        mismatch: winner === expected ? undefined : `Nach der berechneten Spezifität müsste ${expected} gewinnen.`,
      };
    },
    look: <>Beide Regeln treffen denselben Absatz. Nur das Gewicht ändert sich.</>,
    answer: (
      <>
        Beide treffen dieselben Elemente wie die ausgeschriebene Liste. <code>:is()</code> zählt wie sein spezifischstes Argument,{' '}
        <code>:where()</code> zählt immer (0, 0, 0). Zum Entschärfen alter Selektoren nimmst du deshalb <code>:where()</code>.
      </>
    ),
    links: [
      { href: '/css/is-where-not/', title: ':is(), :where() und :not()' },
      { href: '/css/spezifitaet/', title: 'Spezifität' },
    ],
  },
  {
    id: 'flex-grid',
    label: 'Flexbox oder Grid',
    variants: [
      { value: 'flex', label: 'Flexbox' },
      { value: 'grid', label: 'Grid' },
    ],
    html: `<div class="cards">
  <div class="card">1</div>
  <div class="card">2</div>
  <div class="card">3</div>
  <div class="card">4</div>
  <div class="card">5</div>
</div>`,
    css: (v) =>
      v === 'flex'
        ? `.cards {
  width: 240px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.card {
  flex: 1 1 70px;
}`
        : `.cards {
  width: 240px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  gap: 10px;
}`,
    visual: `${FONT}.cards{outline:1px dashed #b9a5c4}.card{background:#c8efdc;box-shadow:inset 0 0 0 2px #17703f;border-radius:6px;padding:8px 0;text-align:center;font-weight:700;color:#1e1226}`,
    measure: (doc, v) => {
      const cards = [...doc.querySelectorAll('.card')].map(rect);
      const tops = [...new Set(cards.map((r) => Math.round(r.top)))];
      const perRow = tops.map((t) => cards.filter((r) => Math.round(r.top) === t).length);
      const w1 = cards[0].width;
      const w4 = cards[3].width;
      const aligned = near(cards[3].left, cards[0].left) && near(cards[3].right, cards[0].right);
      const expAligned = v === 'grid';
      // Erwartung für 240px, gap 10px: drei Karten zu je 73,33px; in Zeile 2 Flexbox (240 − 10) ÷ 2 = 115px, Grid 73,33px
      const exp4 = v === 'flex' ? 115 : 220 / 3;
      return {
        rows: [
          { label: 'Karten pro Zeile', value: perRow.join(' + ') },
          { label: 'Breite in Zeile 1', value: px(w1), note: 'Karte 1' },
          { label: 'Breite in Zeile 2', value: px(w4), note: 'Karte 4' },
          { label: 'Karte 4 fluchtet mit Karte 1', value: aligned ? 'ja' : 'nein', note: 'linke und rechte Kante' },
        ],
        mismatch:
          aligned === expAligned && near(w1, 220 / 3) && near(w4, exp4)
            ? undefined
            : `Erwartet: Zeile 1 je ${px(220 / 3)}, Zeile 2 je ${px(exp4)}, Kanten fluchten nur im Grid.`,
      };
    },
    look: <>Vergleiche die zweite Zeile mit der ersten.</>,
    answer: (
      <>
        Flexbox verteilt den Platz pro Zeile vom Inhalt aus, die letzte Zeile streckt sich. Grid legt zuerst Spuren fest, alle Zeilen
        fluchten daran. „1D gegen 2D“ ist nur die Kurzform davon.
      </>
    ),
    links: [{ href: '/css/flexbox-oder-grid/', title: 'Flexbox oder Grid?' }],
  },
  {
    id: 'auto-fit',
    label: 'auto-fill oder auto-fit',
    variants: [
      { value: 'auto-fill', label: 'auto-fill' },
      { value: 'auto-fit', label: 'auto-fit' },
    ],
    html: `<div class="grid">
  <div class="item">1</div>
  <div class="item">2</div>
</div>`,
    css: (v) => `.grid {
  width: 240px;
  display: grid;
  grid-template-columns: repeat(${v}, minmax(60px, 1fr));
  gap: 10px;
}`,
    visual: `${FONT}.grid{outline:1px dashed #b9a5c4}.item{background:#bfe0ff;box-shadow:inset 0 0 0 2px #4f8fcf;border-radius:6px;padding:8px 0;text-align:center;font-weight:700;color:#1e1226}`,
    measure: (doc, v) => {
      const tracks = style(doc, q(doc, '.grid')).gridTemplateColumns;
      const list = tracks.split(' ').map((t) => (t.endsWith('px') ? px(parseFloat(t)) : t));
      const [a, b] = [...doc.querySelectorAll('.item')].map((el) => rect(el).width);
      const exp = v === 'auto-fill' ? 220 / 3 : 115;
      return {
        rows: [
          { label: 'Spuren', value: list.join(' '), note: 'getComputedStyle().gridTemplateColumns' },
          { label: 'Breite Item 1', value: px(a) },
          { label: 'Breite Item 2', value: px(b) },
        ],
        mismatch: near(a, exp) ? undefined : `Laut Regel wären es ${px(exp)}.`,
      };
    },
    look: <>Es passen drei Spuren hinein, aber es gibt nur zwei Items. Was passiert mit der leeren Spur?</>,
    answer: (
      <>
        Beide berechnen gleich viele Spuren. <code>auto-fill</code> lässt leere Spuren stehen, <code>auto-fit</code> kollabiert sie auf
        0px, dann teilen sich die belegten Spuren den Platz. Ist die erste Zeile voll, sehen beide gleich aus.
      </>
    ),
    links: [{ href: '/css/auto-fit-auto-fill/', title: 'auto-fit und auto-fill' }],
  },
  {
    id: 'transition',
    label: 'Transition oder Animation',
    variants: [
      { value: 'transition', label: 'transition' },
      { value: 'animation', label: 'animation' },
    ],
    html: `<button type="button" class="box">Fahr mit der Maus darüber</button>`,
    css: (v) =>
      v === 'transition'
        ? `.box {
  background-color: #fde7c8;
  transition: background-color 600ms ease;
}
.box:hover,
.box:focus-visible,
.box.is-on {
  background-color: #c8efdc;
}`
        : `.box {
  background-color: #fde7c8;
  animation: glow 1.5s ease-in-out 2 alternate;
}
.box:hover,
.box:focus-visible,
.box.is-on {
  background-color: #c8efdc;
}
@keyframes glow {
  to {
    background-color: #c8efdc;
  }
}`,
    visual: `${FONT}.box{font:700 15px system-ui,sans-serif;color:#1e1226;border:2px solid #5b4a63;border-radius:6px;padding:12px 16px}`,
    neutral: `.box { background-color: #fde7c8; }`,
    measure: (doc, v) => {
      const box = q(doc, '.box');
      // Typ ohne instanceof bestimmen (anderes Fenster): CSSTransition hat transitionProperty, CSSAnimation animationName
      const kinds = () => {
        const list = box.getAnimations().map((a) => ('transitionProperty' in a ? 'CSSTransition' : 'animationName' in a ? 'CSSAnimation' : 'Animation'));
        return list.length ? list.map((k) => `1 × ${k}`).join(', ') : 'keine';
      };
      const s = style(doc, box);
      const start = kinds();
      box.classList.add('is-on');
      void s.backgroundColor;
      const changed = kinds();
      box.classList.remove('is-on');
      void s.backgroundColor;
      const expStart = v === 'transition' ? 'keine' : '1 × CSSAnimation';
      return {
        rows: [
          { label: 'Läuft ohne Zustandswechsel', value: start, note: 'getAnimations() direkt nach dem Anwenden' },
          { label: 'Nach Klassenwechsel (.is-on)', value: changed, note: 'getAnimations() nach classList.add()' },
          {
            label: 'Steuernde Eigenschaft',
            value: v === 'transition' ? `transition-duration: ${s.transitionDuration}` : `animation-iteration-count: ${s.animationIterationCount}`,
            note: 'getComputedStyle()',
          },
        ],
        mismatch: start === expStart ? undefined : `Laut Spezifikation erwartet: ${expStart}.`,
      };
    },
    look: <>Die Animation läuft von selbst zweimal hin und zurück (nur die Farbe). Die Transition wartet auf Hover oder Fokus.</>,
    answer: (
      <>
        Eine Transition startet, wenn sich ein berechneter Wert ändert, und kennt nur Start und Ziel. Eine Keyframe-Animation läuft
        los, sobald <code>animation</code> greift, mit beliebig vielen Stationen und Wiederholungen.
      </>
    ),
    links: [{ href: '/css/transitions/', title: 'Transitions und Timing Functions' }],
  },
];

type Results = Record<string, Measurement>;

/**
 * Misst alle Varianten eines Paars. Die aktuelle Variante kommt zuletzt, dann ist das Zurückstellen kein Wechsel.
 * Transitions, die nur durch das Messen entstehen, werden danach abgebrochen.
 */
function measureAll(doc: Document, pair: Pair, current: string): Results | null {
  const el = doc.getElementById('pg-css');
  if (!el || !doc.body) return null;
  const orig = el.textContent ?? '';
  const before = new Set(doc.getAnimations());
  const order = [...pair.variants.filter((v) => v.value !== current), ...pair.variants.filter((v) => v.value === current)];
  const out: Results = {};
  try {
    for (const v of order) {
      if (pair.neutral) {
        el.textContent = `${pair.visual}\n${pair.neutral}`;
        void doc.body.offsetHeight;
      }
      el.textContent = `${pair.visual}\n${pair.css(v.value)}`;
      void doc.body.offsetHeight;
      out[v.value] = pair.measure(doc, v.value);
    }
  } catch {
    return null;
  } finally {
    el.textContent = orig;
    void doc.body.offsetHeight;
    for (const a of doc.getAnimations()) if (!before.has(a) && 'transitionProperty' in a) a.cancel();
  }
  return out;
}

const START = { pair: PAIRS[0].id, variant: PAIRS[0].variants[0].value };

export default function LiveComparePlayground() {
  const [s, setS] = useState(START);
  const [measured, setMeasured] = useState<{ key: string; json: string; data: Results } | null>(null);
  const pair = PAIRS.find((p) => p.id === s.pair) ?? PAIRS[0];
  const key = `${pair.id}|${s.variant}`;

  const onRender = useCallback(
    (doc: Document) => {
      const data = measureAll(doc, pair, s.variant);
      if (!data) return;
      const json = JSON.stringify(data);
      setMeasured((cur) => (cur && cur.key === key && cur.json === json ? cur : { key, json, data }));
    },
    [pair, s.variant, key],
  );

  const data = measured?.key === key ? measured.data : null;
  const current = data?.[s.variant];
  const labels = data ? (data[pair.variants[0].value]?.rows ?? []).map((r) => r.label) : [];

  const aside = data ? (
    <div className="lc-compare">
      <ScrollTable className="lc-table">
        <caption>Gemessen in der Vorschau, alle Varianten</caption>
        <thead>
          <tr>
            <th scope="col">Messwert</th>
            {pair.variants.map((v) => (
              <th key={v.value} scope="col" className={v.value === s.variant ? 'is-current' : undefined}>
                <code>{v.label}</code>
                {v.value === s.variant && <span className="lc-now"> (aktiv)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label, i) => (
            <tr key={label}>
              <th scope="row">
                {label}
                {data[pair.variants[0].value]?.rows[i]?.note && <span className="lc-note">{data[pair.variants[0].value].rows[i].note}</span>}
              </th>
              {pair.variants.map((v) => {
                const row = data[v.value]?.rows[i];
                return (
                  <td key={v.value} className={v.value === s.variant ? 'is-current' : undefined} data-variant={v.value} data-row={label}>
                    <span className="pg-num">{row?.value ?? '…'}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </ScrollTable>
    </div>
  ) : (
    <p className="lc-wait">Messe …</p>
  );

  const mismatches = data ? pair.variants.map((v) => data[v.value]?.mismatch).filter(Boolean) : [];

  return (
    <Playground
      title="Erklär es am lebenden Objekt"
      task={
        <p>
          Wähl ein Begriffspaar und schalte zwischen den Varianten um. Die Demo bleibt gleich, nur eine Stelle im CSS ändert sich. Die
          Tabelle zeigt, was dein Browser für jede Variante misst. Darunter steht die Antwort in einem Satz.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Begriffspaar"
            value={s.pair}
            options={PAIRS.map((p) => ({ value: p.id, label: p.label }))}
            onChange={(id) => {
              const p = PAIRS.find((x) => x.id === id) ?? PAIRS[0];
              setS({ pair: p.id, variant: p.variants[0].value });
            }}
          />
          <Segmented label="Variante" value={s.variant} options={pair.variants} onChange={(variant) => setS((cur) => ({ ...cur, variant }))} />
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Begriffspaar am lebenden Objekt"
          html={pair.html}
          css={`${pair.visual}\n${pair.css(s.variant)}`}
          minHeight={pair.id === 'position' ? 200 : 140}
          onRender={onRender}
        />
      }
      aside={aside}
      result={
        <div className="lc-result" data-pair={pair.id} data-variant={s.variant}>
          <p className="lc-look">{pair.look}</p>
          <p>
            <strong>Im Interview:</strong> {pair.answer}
          </p>
          {current && (
            <p className="lc-diff" aria-live="polite">
              Gerade aktiv: <code>{pair.variants.find((v) => v.value === s.variant)?.label}</code>.{' '}
              {current.rows.map((r) => `${r.label}: ${r.value}`).join(' · ')}
            </p>
          )}
          {mismatches.length > 0 && (
            <p className="lc-mismatch" role="status">
              Hinweis: Messung und Regel passen nicht zusammen. {mismatches.join(' ')}
            </p>
          )}
          <p className="lc-links">
            Mehr dazu:{' '}
            {pair.links.map((l, i) => (
              <span key={l.href}>
                {i > 0 && ', '}
                <Link href={l.href}>{l.title}</Link>
              </span>
            ))}
          </p>
        </div>
      }
      code={[
        { lang: 'css', code: pair.css(s.variant) },
        { lang: 'html', code: pair.html },
      ]}
      note={
        <>
          Alle Werte misst dein Browser in der Vorschau: <code>getBoundingClientRect()</code>, <code>getComputedStyle()</code>,{' '}
          <code>elementFromPoint()</code> und <code>getAnimations()</code>. Um alle Varianten nebeneinander zu zeigen, tauscht die Seite
          nach jedem Rendern kurz das CSS der Vorschau aus, misst und stellt es sofort wieder her. Beim Paar position scrollt sie den
          Kasten dafür kurz auf 0 und 60px, beim Paar Transition setzt sie kurz die Klasse <code>.is-on</code>. „Per Tab erreichbar“ ist
          abgeleitet, nicht gemessen: Echten Fokus setzt die Seite nicht, damit er dir nicht aus den Reglern springt. Farben, Rahmen und
          Schrift in der Vorschau dienen nur der Darstellung und stehen nicht im Code.
        </>
      }
    />
  );
}
