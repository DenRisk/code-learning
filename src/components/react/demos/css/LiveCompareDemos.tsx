'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/css-interviewfragen.css';

// „Erklär es am lebenden Objekt“: neun klassische Begriffspaare aus CSS-Interviews, immer nur eins sichtbar.
// Umschalten, messen, selbst erklären, dann die Antwort aufklappen. Aller Code ist fest und steht in dieser Datei.

interface Row {
  label: string;
  value: string;
}

interface Pair {
  id: string;
  label: string;
  /** see: was in dieser Variante passiert, direkt unter den Messwerten */
  variants: { value: string; label: string; see: ReactNode }[];
  html: string;
  /** Das CSS, das wirkt und angezeigt wird */
  css: (v: string) => string;
  /** Nur Darstellung (Farben, Schrift). Steht nicht im angezeigten Code. */
  visual: string;
  /** Zwischenzustand ohne Transition und Animation, nur für das Paar Transition/Animation */
  neutral?: string;
  /** ok: Passt die Messung zu dem, was die Lektion sagt? */
  measure: (doc: Document, v: string) => { rows: Row[]; ok: boolean };
  /** Worauf du achten sollst */
  look: ReactNode;
  /** Ein bis zwei Sätze für das Interview, zugeklappt */
  answer: ReactNode;
  links: { href: string; title: string }[];
}

const px = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 2 })}px`;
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
      { value: 'content-box', label: 'content-box', see: 'Padding und Border kommen dazu: 200 + 2 × 20 + 2 × 5 = 250px.' },
      { value: 'border-box', label: 'border-box', see: 'Die Box bleibt 200px breit. Dafür schrumpft der Inhalt.' },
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
      return {
        rows: [
          { label: 'Sichtbare Breite', value: px(w) },
          { label: 'Breite des Inhalts', value: px(box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) },
        ],
        ok: near(w, v === 'content-box' ? 250 : 200),
      };
    },
    look: 'Der hellblaue Teil ist der Inhalt. Welche Breite bleibt gleich?',
    answer: (
      <>
        Bei <code>content-box</code> (Standard) meint <code>width</code> nur den Inhalt, Padding und Border kommen dazu. Bei{' '}
        <code>border-box</code> umfasst <code>width</code> alles zusammen, der Inhalt wird kleiner.
      </>
    ),
    links: [{ href: '/css/box-model/', title: 'Box Model und box-sizing' }],
  },
  {
    id: 'em-rem',
    label: 'em oder rem',
    variants: [
      { value: 'em', label: '1.2em', see: 'Jede Ebene rechnet mit der Schrift ihrer Eltern. Die Schrift wächst.' },
      { value: 'rem', label: '1.2rem', see: 'Jede Ebene rechnet mit der Schrift von html. Alle sind gleich groß.' },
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
      return {
        rows: sizes.map((s, i) => ({ label: `font-size Ebene ${i + 1}`, value: px(s) })),
        ok: sizes.every((s, i) => near(s, v === 'em' ? root * 1.2 ** (i + 1) : root * 1.2)),
      };
    },
    look: 'Die Liste ist dreimal verschachtelt. Was passiert mit der Schrift?',
    answer: (
      <>
        <code>rem</code> bezieht sich immer auf die font-size von <code>html</code>. <code>em</code> bezieht sich auf die eigene font-size, in{' '}
        <code>font-size</code> selbst auf die der Eltern. Deshalb schaukeln sich em-Schriftgrößen beim Verschachteln auf.
      </>
    ),
    links: [{ href: '/css/einheiten/', title: 'CSS-Einheiten' }],
  },
  {
    id: 'px-pct',
    label: 'px oder %',
    variants: [
      { value: 'px', label: '100px', see: 'Beide Balken sind gleich breit. Der Container spielt keine Rolle.' },
      { value: 'pct', label: '50%', see: 'Jeder Balken ist halb so breit wie sein Container.' },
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
    visual: `${FONT}.wide,.narrow{background:#f3eef5;outline:1px dashed #b9a5c4}.wide{margin-bottom:12px}.bar{background:#d6186f;color:#fff;font-weight:700;padding:2px 0;white-space:nowrap;overflow:hidden}`,
    measure: (doc, v) => {
      const [wide, narrow] = [...doc.querySelectorAll('.bar')].map((b) => rect(b).width);
      return {
        rows: [
          { label: 'Balken im 240px-Container', value: px(wide) },
          { label: 'Balken im 120px-Container', value: px(narrow) },
        ],
        ok: near(wide, v === 'px' ? 100 : 120) && near(narrow, v === 'px' ? 100 : 60),
      };
    },
    look: 'Die gestrichelten Rahmen sind die Container. Wer richtet sich nach ihnen?',
    answer: (
      <>
        <code>px</code> ist eine feste Länge (ein Referenzpixel, kein Gerätepixel). <code>%</code> hängt von der Eigenschaft ab: Bei{' '}
        <code>width</code> ist es die Breite des Containing Blocks, bei <code>padding</code> und <code>margin</code> dessen Inline-Größe, auch
        oben und unten.
      </>
    ),
    links: [{ href: '/css/einheiten/', title: 'CSS-Einheiten' }],
  },
  {
    id: 'hide',
    label: 'display, visibility oder opacity',
    variants: [
      { value: 'display: none', label: 'none', see: 'B hat keine Box mehr. C rückt nach und bekommt den Klick.' },
      { value: 'visibility: hidden', label: 'hidden', see: 'Der Platz bleibt frei. Der Klick trifft den Container dahinter.' },
      { value: 'opacity: 0', label: 'opacity: 0', see: 'B ist unsichtbar, aber noch da. Es bekommt den Klick.' },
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
      const rr = rect(row);
      const rs = style(doc, row);
      // Mitte der Stelle, an der B ohne Verstecken stünde: Innenkante + Breite A + gap + halbe Breite B
      const hit = doc.elementFromPoint(rr.left + parseFloat(rs.paddingLeft) + 64 + 8 + 32, rr.top + rr.height / 2);
      const name = !hit ? 'nichts' : hit.localName === 'button' ? `Button ${hit.textContent?.trim()}` : hit.classList.contains('row') ? 'Container' : hit.localName;
      const bs = style(doc, b);
      // Abgeleitet, nicht mit focus() gemessen: Der Fokus soll nicht aus den Reglern springen
      const focusable = b.getClientRects().length > 0 && bs.visibility === 'visible';
      return {
        rows: [
          { label: 'Platz für B', value: px(rect(b).width) },
          { label: 'Klick auf die Stelle von B', value: name },
          { label: 'Per Tab erreichbar (abgeleitet)', value: focusable ? 'ja' : 'nein' },
        ],
        ok: name === (v === 'display: none' ? 'Button C' : v === 'visibility: hidden' ? 'Container' : 'Button B'),
      };
    },
    look: 'Drei Wege, B zu verstecken. Wohin rückt C, und was trifft ein Klick?',
    answer: (
      <>
        <code>display: none</code> entfernt die Box: kein Platz, keine Klicks, kein Fokus. <code>visibility: hidden</code> behält den Platz, ist
        aber nicht klickbar und nicht fokussierbar. <code>opacity: 0</code> macht nur durchsichtig: Platz, Klicks, Fokus und Screenreader
        bleiben.
      </>
    ),
    links: [{ href: '/css/verstecken/', title: 'display: none, visibility und opacity' }],
  },
  {
    id: 'position',
    label: 'absolute, fixed oder sticky',
    variants: [
      { value: 'absolute', label: 'absolute', see: 'Das Badge liegt über dem Text und scrollt mit der Karte weg.' },
      { value: 'fixed', label: 'fixed', see: 'Das Badge sitzt am Rand der Vorschau. Das Scrollen im Kasten ändert nichts.' },
      { value: 'sticky', label: 'sticky', see: 'Das Badge hat eine eigene Zeile und klebt oben am Kasten.' },
    ],
    html: `<div class="scroller" tabindex="0" role="region" aria-label="Scrollbereich mit Karte">
  <div class="card">
    <p class="badge">Badge</p>
    <p class="after">Absatz danach</p>
    <p>Text 1</p>
    <p>Text 2</p>
    <p>Text 3</p>
    <p>Text 4</p>
    <p>Text 5</p>
    <p>Text 6</p>
  </div>
</div>`,
    css: (v) => `.scroller {
  height: 100px;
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
    visual: `${FONT}.scroller{border:2px solid #5b4a63;border-radius:6px;background:#fff}.scroller:focus-visible{outline:3px solid #c21366;outline-offset:2px}.card p{margin:0 0 6px;padding:2px 8px;color:#1e1226}.badge{width:max-content;background:#d6186f;color:#fff!important;font-weight:700;border-radius:4px}.after{background:#fde7c8}`,
    measure: (doc, v) => {
      const sc = q(doc, '.scroller');
      const badge = q(doc, '.badge');
      const orig = sc.scrollTop;
      sc.scrollTop = 0;
      // Bezug: Innenkante des Scrollbereichs (ohne Rahmen)
      const top = () => rect(badge).top - rect(sc).top - sc.clientTop;
      const t0 = top();
      const inFlow = rect(q(doc, '.after')).top - rect(q(doc, '.card')).top >= rect(badge).height - 0.5;
      sc.scrollTop = 60;
      const t1 = top();
      sc.scrollTop = orig;
      return {
        rows: [
          { label: 'Platz im Fluss', value: inFlow ? 'reserviert' : 'nicht reserviert' },
          { label: 'Bewegung bei 60px Scrollen', value: near(t0, t1) ? 'keine' : `${px(t0 - t1)} nach oben` },
        ],
        ok: inFlow === (v === 'sticky') && near(t0, t1) === (v !== 'absolute'),
      };
    },
    look: 'Scroll im Kasten. Wer scrollt mit, wer bleibt stehen, wer klebt?',
    answer: (
      <>
        <code>absolute</code> verlässt den Fluss und misst ab dem nächsten positionierten Vorfahren, scrollt also mit ihm. <code>fixed</code>{' '}
        verlässt den Fluss und misst meist ab dem Viewport. <code>sticky</code> bleibt im Fluss und klebt erst ab der Schwelle im nächsten
        Scroll-Container.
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
      { value: 'is', label: ':is()', see: 'Die ID in :is() zählt mit, auch wenn die Regel früher steht.' },
      { value: 'where', label: ':where()', see: ':where() zählt nichts. Bei Gleichstand gewinnt die spätere Regel.' },
    ],
    html: `<article id="main">
  <p class="note">Welche Regel gewinnt?</p>
</article>`,
    css: (v) => `/* Regel 1: blau */
:${v}(#main, article) .note {
  color: #1d5fb8;
}
/* Regel 2: rot */
.note {
  color: #b3261e;
}`,
    visual: `${FONT}.note{margin:0;font-size:20px;font-weight:700}`,
    measure: (doc, v) => {
      const color = style(doc, q(doc, '.note')).color;
      const winner = color === 'rgb(29, 95, 184)' ? 'Regel 1 (blau)' : color === 'rgb(179, 38, 30)' ? 'Regel 2 (rot)' : 'unklar';
      return {
        rows: [
          { label: 'Gewinner', value: winner },
          { label: 'Gewicht Regel 1 (berechnet)', value: v === 'is' ? '(1, 1, 0)' : '(0, 1, 0)' },
          { label: 'Gewicht Regel 2 (berechnet)', value: '(0, 1, 0)' },
        ],
        ok: winner === (v === 'is' ? 'Regel 1 (blau)' : 'Regel 2 (rot)'),
      };
    },
    look: (
      <>
        Regel 1 ist <code>{':is(#main, article) .note'}</code> oder dasselbe mit <code>:where()</code>. Regel 2 ist <code>.note</code>.
      </>
    ),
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
      { value: 'flex', label: 'Flexbox', see: 'Karte 4 und 5 teilen sich die ganze Zeile und werden breiter.' },
      { value: 'grid', label: 'Grid', see: 'Alle Karten halten sich an die Spalten. Ein Platz bleibt leer.' },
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
  grid-template-columns:
    repeat(auto-fill, minmax(70px, 1fr));
  gap: 10px;
}`,
    visual: `${FONT}.cards{outline:1px dashed #b9a5c4}.card{background:#c8efdc;box-shadow:inset 0 0 0 2px #17703f;border-radius:6px;padding:8px 0;text-align:center;font-weight:700;color:#1e1226}`,
    measure: (doc, v) => {
      const cards = [...doc.querySelectorAll('.card')].map(rect);
      const aligned = near(cards[3].left, cards[0].left) && near(cards[3].right, cards[0].right);
      // Erwartung für 240px, gap 10px: Zeile 1 je 73,33px. In Zeile 2 Flexbox (240 − 10) ÷ 2 = 115px, Grid 73,33px
      return {
        rows: [
          { label: 'Kartenbreite in Zeile 1', value: px(cards[0].width) },
          { label: 'Kartenbreite in Zeile 2', value: px(cards[3].width) },
          { label: 'Karte 4 fluchtet mit Karte 1', value: aligned ? 'ja' : 'nein' },
        ],
        ok: aligned === (v === 'grid') && near(cards[0].width, 220 / 3) && near(cards[3].width, v === 'flex' ? 115 : 220 / 3),
      };
    },
    look: 'Fünf Karten in zwei Zeilen. Vergleich die zweite Zeile mit der ersten.',
    answer: (
      <>
        Flexbox verteilt den Platz pro Zeile vom Inhalt aus, die letzte Zeile streckt sich. Grid legt zuerst Spuren fest, alle Zeilen fluchten
        daran. „1D gegen 2D“ ist nur die Kurzform davon.
      </>
    ),
    links: [{ href: '/css/flexbox-oder-grid/', title: 'Flexbox oder Grid?' }],
  },
  {
    id: 'auto-fit',
    label: 'auto-fill oder auto-fit',
    variants: [
      { value: 'auto-fill', label: 'auto-fill', see: 'Die dritte Spur bleibt leer stehen.' },
      { value: 'auto-fit', label: 'auto-fit', see: 'Die leere Spur fällt auf 0px zusammen. Die Items teilen sich den Platz.' },
    ],
    html: `<div class="grid">
  <div class="item">1</div>
  <div class="item">2</div>
</div>`,
    css: (v) => `.grid {
  width: 240px;
  display: grid;
  grid-template-columns:
    repeat(${v}, minmax(60px, 1fr));
  gap: 10px;
}`,
    visual: `${FONT}.grid{outline:1px dashed #b9a5c4}.item{background:#bfe0ff;box-shadow:inset 0 0 0 2px #4f8fcf;border-radius:6px;padding:8px 0;text-align:center;font-weight:700;color:#1e1226}`,
    measure: (doc, v) => {
      const tracks = style(doc, q(doc, '.grid')).gridTemplateColumns.split(' ');
      const w = rect(q(doc, '.item')).width;
      return {
        rows: [
          { label: 'Spuren', value: tracks.map((t) => (t.endsWith('px') ? px(parseFloat(t)) : t)).join(' ') },
          { label: 'Breite eines Items', value: px(w) },
        ],
        ok: near(w, v === 'auto-fill' ? 220 / 3 : 115),
      };
    },
    look: 'Drei Spuren passen, es gibt aber nur zwei Items. Was wird aus der leeren Spur?',
    answer: (
      <>
        Beide berechnen gleich viele Spuren. <code>auto-fill</code> lässt leere Spuren stehen, <code>auto-fit</code> kollabiert sie auf 0px, dann
        teilen sich die belegten Spuren den Platz. Ist die erste Zeile voll, sehen beide gleich aus.
      </>
    ),
    links: [{ href: '/css/auto-fit-auto-fill/', title: 'auto-fit und auto-fill' }],
  },
  {
    id: 'transition',
    label: 'Transition oder Animation',
    variants: [
      { value: 'transition', label: 'transition', see: 'Es passiert nichts, bis sich ein Wert ändert. Dann läuft sie einmal zum Ziel.' },
      { value: 'animation', label: 'animation', see: 'Sie startet von selbst und läuft einmal hin und zurück.' },
    ],
    html: `<button type="button" class="box">Zeig oder tipp auf mich</button>`,
    css: (v) =>
      v === 'transition'
        ? `.box {
  background-color: #fde7c8;
  transition: background-color 600ms;
}
.box:hover,
.box:focus-visible,
.box.is-on {
  background-color: #7fd6ab;
}`
        : `.box {
  background-color: #fde7c8;
  animation: glow 1.5s 2 alternate;
}
.box:hover,
.box:focus-visible,
.box.is-on {
  background-color: #7fd6ab;
}
@keyframes glow {
  to {
    background-color: #7fd6ab;
  }
}`,
    visual: `${FONT}.box{font:700 15px system-ui,sans-serif;color:#1e1226;border:2px solid #5b4a63;border-radius:6px;padding:12px 16px}`,
    neutral: `.box { background-color: #fde7c8; }`,
    measure: (doc, v) => {
      const box = q(doc, '.box');
      // Typ ohne instanceof bestimmen (anderes Fenster): CSSTransition hat transitionProperty, CSSAnimation animationName
      const kinds = () =>
        box
          .getAnimations()
          .map((a) => ('transitionProperty' in a ? 'CSSTransition' : 'animationName' in a ? 'CSSAnimation' : 'Animation'))
          .map((k) => `1 × ${k}`)
          .join(', ') || 'keine';
      const s = style(doc, box);
      const start = kinds();
      box.classList.add('is-on');
      void s.backgroundColor;
      const changed = kinds();
      box.classList.remove('is-on');
      void s.backgroundColor;
      return {
        rows: [
          { label: 'Läuft von selbst', value: start },
          { label: 'Nach Klassenwechsel', value: changed },
        ],
        ok: start === (v === 'transition' ? 'keine' : '1 × CSSAnimation'),
      };
    },
    look: 'Schalte um und warte kurz. Zeig oder tipp danach auf den Button.',
    answer: (
      <>
        Eine Transition startet, wenn sich ein berechneter Wert ändert, und kennt nur Start und Ziel. Eine Keyframe-Animation läuft los, sobald{' '}
        <code>animation</code> greift, mit beliebig vielen Stationen und Wiederholungen.
      </>
    ),
    links: [{ href: '/css/transitions/', title: 'Transitions und Timing Functions' }],
  },
];

/**
 * Misst die aktive Variante. Beim Paar Transition/Animation startet sie dafür aus dem neutralen Zustand neu,
 * damit das Umschalten nicht selbst als Transition zählt. Transitions, die das Messen auslöst, werden abgebrochen.
 */
function measurePair(doc: Document, pair: Pair, variant: string) {
  const el = doc.getElementById('pg-css');
  if (!el || !doc.body?.firstElementChild) return null;
  if (pair.neutral) {
    const css = el.textContent;
    el.textContent = `${pair.visual}\n${pair.neutral}`;
    void doc.body.offsetHeight;
    el.textContent = css;
    void doc.body.offsetHeight;
  }
  const before = new Set(doc.getAnimations());
  const out = pair.measure(doc, variant);
  for (const a of doc.getAnimations()) if (!before.has(a) && 'transitionProperty' in a) a.cancel();
  return out;
}

const START = { pair: PAIRS[0].id, variant: PAIRS[0].variants[0].value };

export function LiveCompareDemo() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<{ key: string; rows: Row[]; ok: boolean } | null>(null);
  const pair = PAIRS.find((p) => p.id === s.pair) ?? PAIRS[0];
  const active = pair.variants.find((v) => v.value === s.variant) ?? pair.variants[0];
  const key = `${pair.id}|${active.value}`;
  const css = pair.css(active.value);

  const onRender = useCallback(
    (doc: Document) => {
      const data = measurePair(doc, pair, active.value);
      if (data) setM({ key, ...data });
    },
    [pair, active.value, key],
  );

  const data = m?.key === key ? m : null;

  return (
    <MiniPlayground
      title="Erklär den Unterschied"
      task={pair.look}
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Begriffspaar"
            value={pair.id}
            options={PAIRS.map((p) => ({ value: p.id, label: p.label }))}
            onChange={(id) => setS({ pair: id, variant: PAIRS.find((p) => p.id === id)!.variants[0].value })}
          />
          <Segmented label="Variante" value={active.value} options={pair.variants} onChange={(variant) => setS((cur) => ({ ...cur, variant }))} />
        </>
      }
      result={
        <>
          {active.see}
          {data && !data.ok && <> Dein Browser misst etwas anderes, als die Lektion erwartet. Die Messung zählt.</>}
        </>
      }
      details={[
        {
          label: 'Antwort fürs Interview',
          content: (
            <>
              <p>{pair.answer}</p>
              <p>
                Mehr dazu:{' '}
                {pair.links.map((l, i) => (
                  <span key={l.href}>
                    {i > 0 && ', '}
                    <Link href={l.href} className="lc-link">
                      {l.title}
                    </Link>
                  </span>
                ))}
              </p>
            </>
          ),
        },
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={pair.html} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title={`Vorschau: ${pair.label}`} html={pair.html} css={`${pair.visual}\n${css}`} minHeight={60} onRender={onRender} />
      <Facts items={data ? data.rows : [{ label: 'Messung', value: '…' }]} />
    </MiniPlayground>
  );
}
