'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/css-debugging.css';

/*
 * Lektion „Layout-Probleme lösen“ (css/css-debugging): sieben kaputte Layouts aus festem Code.
 * Die Besucherin untersucht sie mit Diagnose-Werkzeugen, die alle im Vorschau-iframe messen
 * (getComputedStyle des iframes, getBoundingClientRect, scrollWidth/clientWidth, elementsFromPoint).
 * Dann wählt sie einen Fix aus einer festen Liste. Die Seite misst neu, ob das Symptom weg ist.
 * Kein eingegebener Text, kein JavaScript im iframe: Alles HTML und CSS stammt aus dieser Datei.
 */

type CaseId = 'scroll' | 'klick' | 'zindex' | 'sticky' | 'ellipse' | 'fixed' | 'luecke';
type Verdict = 'behoben' | 'bleibt' | 'verdeckt';

interface Fix {
  id: string;
  label: string;
  /** Wird als eigener Block hinter das CSS des Falls gehängt */
  css?: string;
  /** Ersetzt das HTML des Falls */
  html?: string;
  /** Was diese Seite erwartet. Die Anzeige richtet sich aber nach der Messung. */
  expect: Verdict;
  note: string;
}

interface CaseMeasure {
  symptom: boolean;
  /** Ursache besteht weiter, auch wenn das Symptom weg ist */
  cause: boolean;
  values: ComputedValue[];
  summary: string;
}

interface Case {
  id: CaseId;
  label: string;
  symptom: string;
  tip: string;
  /** Element, für das Vorfahren und Trefferprüfung ausgewertet werden */
  target: string;
  html: string;
  /** Das relevante CSS, wird in der Code-Ansicht gezeigt */
  css: string;
  /** Nur Darstellung (Farben, Abstände), nicht in der Code-Ansicht */
  look: string;
  fixes: Fix[];
  lessons: { href: string; title: string }[];
  minHeight: number;
  measure: (doc: Document) => CaseMeasure;
}

// ---------------------------------------------------------------- Helfer

const px = (n: number) => `${Math.round(n * 10) / 10} px`.replace('.', ',');
const styleOf = (el: Element) => el.ownerDocument.defaultView!.getComputedStyle(el);
const q = (doc: Document, sel: string) => doc.querySelector(sel);

/** Kurzname eines Elements: tag.klasse */
function describe(el: Element): string {
  const cls = el.classList[0];
  return cls ? `${el.localName}.${cls}` : el.localName;
}

/** Eindeutiger Selektor für die Hervorhebung (Klasse, sonst Pfad mit :nth-child) */
function selectorFor(el: Element): string {
  const doc = el.ownerDocument;
  const cls = el.classList[0];
  if (cls && doc.querySelectorAll(`.${CSS.escape(cls)}`).length === 1) return `.${CSS.escape(cls)}`;
  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur.localName !== 'body' && cur.localName !== 'html') {
    const parent: Element | null = cur.parentElement;
    const index = parent ? Array.prototype.indexOf.call(parent.children, cur) + 1 : 1;
    parts.unshift(`${cur.localName}:nth-child(${index})`);
    cur = parent;
  }
  return `body > ${parts.join(' > ')}`;
}

/** Rechte Kante des Textes direkt in einem Element (über eine Range gemessen) */
function textRight(el: Element): number | null {
  let right: number | null = null;
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType !== 3 || !node.textContent?.trim()) continue;
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect();
    if (r.width > 0) right = Math.max(right ?? -Infinity, r.right);
  }
  return right;
}

const SCROLLING = ['hidden', 'scroll', 'auto', 'overlay'];
const isScrollContainer = (s: CSSStyleDeclaration) => SCROLLING.includes(s.overflowX) || SCROLLING.includes(s.overflowY);
const isFlexOrGrid = (display: string) => /(^|-)(flex|grid)$/.test(display);
const short = (v: string) => (v.length > 34 ? `${v.slice(0, 32)}…` : v);

// will-change-Werte, die laut MDN einen Stacking Context bzw. Containing Block bilden (Auswahl)
const WC_STACKING = ['transform', 'translate', 'scale', 'rotate', 'opacity', 'filter', 'backdrop-filter', 'perspective', 'clip-path', 'mask', 'mask-image', 'isolation', 'mix-blend-mode'];
const WC_CONTAINING = ['transform', 'translate', 'scale', 'rotate', 'filter', 'backdrop-filter', 'perspective'];

/** Gründe für einen Stacking Context nach der Liste auf MDN (vereinfacht, ohne Top Layer und Animationen) */
function stackingReasons(el: Element, s: CSSStyleDeclaration, ps: CSSStyleDeclaration | null): string[] {
  const r: string[] = [];
  if (el.localName === 'html') r.push('Wurzelelement');
  const pos = s.position;
  const z = s.zIndex;
  if ((pos === 'relative' || pos === 'absolute') && z !== 'auto') r.push(`position: ${pos} + z-index: ${z}`);
  if (pos === 'fixed' || pos === 'sticky') r.push(`position: ${pos}`);
  const ct = s.getPropertyValue('container-type');
  if (ct === 'size' || ct === 'inline-size') r.push(`container-type: ${ct}`);
  if (ps && isFlexOrGrid(ps.display) && z !== 'auto' && pos === 'static') r.push(`Flex-/Grid-Item + z-index: ${z}`);
  if (parseFloat(s.opacity) < 1) r.push(`opacity: ${s.opacity}`);
  if (s.mixBlendMode && s.mixBlendMode !== 'normal') r.push(`mix-blend-mode: ${s.mixBlendMode}`);
  for (const p of ['transform', 'scale', 'rotate', 'translate', 'filter', 'backdrop-filter', 'perspective', 'clip-path', 'mask-image']) {
    const v = s.getPropertyValue(p);
    if (v && v !== 'none') r.push(`${p}: ${short(v)}`);
  }
  if (s.isolation === 'isolate') r.push('isolation: isolate');
  const wc = s.willChange;
  if (wc && wc !== 'auto' && wc.split(',').some((x) => WC_STACKING.includes(x.trim()))) r.push(`will-change: ${wc}`);
  if (/layout|paint|strict|content/.test(s.contain)) r.push(`contain: ${s.contain}`);
  return r;
}

/** Gründe, warum ein Vorfahre Containing Block für position: fixed wird (Liste auf MDN) */
function fixedCbReasons(s: CSSStyleDeclaration): string[] {
  const r: string[] = [];
  for (const p of ['transform', 'perspective', 'filter', 'backdrop-filter', 'rotate', 'scale', 'translate']) {
    const v = s.getPropertyValue(p);
    if (v && v !== 'none') r.push(`${p}: ${short(v)}`);
  }
  if (/layout|paint|strict|content/.test(s.contain)) r.push(`contain: ${s.contain}`);
  const wc = s.willChange;
  if (wc && wc !== 'auto' && wc.split(',').some((x) => WC_CONTAINING.includes(x.trim()))) r.push(`will-change: ${wc}`);
  if (s.getPropertyValue('content-visibility') === 'auto') r.push('content-visibility: auto');
  return r;
}

/** Erzeugt das Element einen eigenen Formatting Context? Vereinfachte Liste. */
function fcReasons(el: Element, s: CSSStyleDeclaration, ps: CSSStyleDeclaration | null): string[] {
  if (el.localName === 'html') return ['Wurzelelement'];
  const r: string[] = [];
  if (['flow-root', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'table-cell'].includes(s.display)) r.push(`display: ${s.display}`);
  if (s.float !== 'none') r.push(`float: ${s.float}`);
  if (s.position === 'absolute' || s.position === 'fixed') r.push(`position: ${s.position}`);
  if (isScrollContainer(s)) r.push('Scroll-Container');
  if (/layout|paint|strict|content/.test(s.contain)) r.push(`contain: ${s.contain}`);
  if (ps && isFlexOrGrid(ps.display)) r.push(ps.display.includes('grid') ? 'Grid-Item' : 'Flex-Item');
  return r;
}

// ---------------------------------------------------------------- Messungen für alle Werkzeuge

interface ElRow {
  label: string;
  display: string;
  position: string;
  overflow: string;
  minWidth: string;
  zIndex: string;
  width: string;
}

interface AncRow {
  label: string;
  isTarget: boolean;
  stacking: string[];
  zIndex: string;
  scroll: string | null;
  fixedCb: string[];
  fc: string[];
  minWidth: string;
}

interface OverRow {
  label: string;
  right: number;
  overhang: number;
  contentWider: boolean;
  textOut: boolean;
  culprit: boolean;
}

interface Full {
  key: string;
  m: CaseMeasure;
  vw: number;
  rows: ElRow[];
  anc: AncRow[];
  over: OverRow[];
  culpritSelectors: string[];
  ancSelectors: string[];
  hit: { list: string[]; topIsTarget: boolean; inView: boolean; x: number; y: number } | null;
}

function measureAll(doc: Document, c: Case, key: string): Full {
  const m = c.measure(doc);
  const de = doc.documentElement;
  const vw = de.clientWidth;

  // Werkzeug „Computed-Werte“: alle Elemente mit Klasse
  // Gleich benannte Geschwister (z.B. acht p.item) nur einmal zeigen
  const seen = new Set<string>();
  const rows: ElRow[] = Array.from(doc.body.querySelectorAll('[class]'))
    .filter((el) => {
      const k = describe(el);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 14)
    .map((el) => {
      const s = styleOf(el);
      return {
        label: describe(el),
        display: s.display,
        position: s.position,
        overflow: s.overflowX === s.overflowY ? s.overflowX : `${s.overflowX} ${s.overflowY}`,
        minWidth: s.minWidth,
        zIndex: s.zIndex,
        width: px(el.getBoundingClientRect().width),
      };
    });

  // Werkzeug „Vorfahren“: vom Ziel bis zum Wurzelelement
  const anc: AncRow[] = [];
  const ancSelectors: string[] = [];
  const target = q(doc, c.target);
  for (let el: Element | null = target; el; el = el.parentElement) {
    const s = styleOf(el);
    const ps = el.parentElement ? styleOf(el.parentElement) : null;
    const row: AncRow = {
      label: describe(el),
      isTarget: el === target,
      stacking: stackingReasons(el, s, ps),
      zIndex: s.zIndex,
      scroll: isScrollContainer(s) ? `overflow: ${s.overflowX === s.overflowY ? s.overflowX : `${s.overflowX} ${s.overflowY}`}` : null,
      fixedCb: el.localName === 'html' ? [] : fixedCbReasons(s),
      fc: fcReasons(el, s, ps),
      minWidth: s.minWidth,
    };
    anc.push(row);
    if (el.localName !== 'html' && el.localName !== 'body' && el !== target && (row.stacking.length || row.scroll || row.fixedCb.length)) ancSelectors.push(selectorFor(el));
  }

  // Werkzeug „Überbreite finden“: rechte Kante gegen die Breite des Viewports (im iframe: das iframe)
  const over: OverRow[] = [];
  const offenders: Element[] = [];
  for (const el of Array.from(doc.body.querySelectorAll('*'))) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const tr = textRight(el);
    const textOut = tr !== null && tr > r.right + 0.5;
    const right = Math.max(r.right, tr ?? -Infinity);
    const contentWider = el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1;
    if (right > vw + 0.5 || textOut) {
      // Wahrscheinlicher Verursacher: Der eigene Text ragt aus der Box, oder die Box ragt über ihr Eltern-Element.
      // Wer nur so breit ist wie sein (zu breites) Eltern-Element, ist Folge, nicht Ursache.
      const parent = el.parentElement;
      const beyondParent = parent ? r.right > parent.getBoundingClientRect().right + 0.5 : true;
      const culprit = textOut || beyondParent;
      offenders.push(el);
      over.push({ label: describe(el), right, overhang: right - vw, contentWider, textOut, culprit });
    }
  }
  const culpritSelectors = offenders.filter((_, i) => over[i].culprit).map(selectorFor);
  over.sort((a, b) => Number(b.culprit) - Number(a.culprit) || b.right - a.right);

  // Werkzeug „Trefferprüfung“: Was liegt am Mittelpunkt des Ziels ganz oben?
  let hit: Full['hit'] = null;
  if (target) {
    // Mittelpunkt des sichtbaren Teils: elementsFromPoint liefert außerhalb des Viewports nichts
    const r = target.getBoundingClientRect();
    const left = Math.max(r.left, 0);
    const right = Math.min(r.right, de.clientWidth);
    const top = Math.max(r.top, 0);
    const bottom = Math.min(r.bottom, de.clientHeight);
    const inView = right > left && bottom > top;
    const x = (left + right) / 2;
    const y = (top + bottom) / 2;
    const list = inView ? doc.elementsFromPoint(x, y) : [];
    hit = {
      list: list.slice(0, 5).map(describe),
      topIsTarget: list.length > 0 && target.contains(list[0]),
      inView,
      x,
      y,
    };
  }

  return { key, m, vw, rows, anc, over: over.slice(0, 8), culpritSelectors, ancSelectors, hit };
}

// ---------------------------------------------------------------- Die Fälle

const LONG_FILE = 'Quartalsbericht_Vertrieb_Region_Nord_Endfassung_wirklich_final_v3_mit_Anmerkungen_der_Geschaeftsfuehrung_2026.pdf';

const para = (n: number, text: string) => Array.from({ length: n }, (_, i) => `<p class="item">${text.replace('#', String(i + 1))}</p>`).join('\n    ');

const CASES: Case[] = [
  {
    id: 'scroll',
    label: '1. Seitliche Scrollleiste auf dem Handy',
    symptom: 'Die Seite lässt sich seitlich scrollen. Rechts ist ein leerer Streifen. Irgendetwas ist breiter als der Viewport.',
    tip: '„Überbreite Elemente finden“ zeigt, welches Element über die rechte Kante ragt. „Computed-Werte“ zeigt die min-width der Flex-Items.',
    target: '.text',
    html: `<div class="page">
  <article class="comment">
    <div class="avatar" aria-hidden="true">MK</div>
    <div class="text">
      <p class="name">Mia K.</p>
      <p class="msg">Anhang: <code>${LONG_FILE}</code></p>
    </div>
  </article>
</div>`,
    css: `.comment {
  display: flex;
  gap: 12px;
}
.avatar {
  flex: none;
  width: 40px;
  height: 40px;
}
.text {
  flex: 1;
}`,
    look: `.comment{padding:12px;border:2px solid #8a7695;border-radius:8px;background:#faf7fb}
.avatar{border-radius:50%;background:#c21366;color:#fff;display:grid;place-items:center;font:700 14px/1 system-ui,sans-serif}
.name{margin:0;font-weight:700}
.msg{margin:4px 0 0}
code{font:14px/1.4 ui-monospace,Consolas,monospace;background:#efe8f2;padding:0 2px}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: '.text ist ein Flex-Item. Seine min-width ist auto, also die automatische Mindestgröße: so breit wie der Dateiname, der nicht umbrechen kann.' },
      { id: 'shrink', label: '.text { flex-shrink: 10; }', css: '.text {\n  flex-shrink: 10;\n}', expect: 'bleibt', note: 'Schrumpfen endet an der automatischen Mindestgröße, egal wie groß der Faktor ist.' },
      { id: 'min', label: '.text { min-width: 0; }', css: '.text {\n  min-width: 0;\n}', expect: 'bleibt', note: 'Die Box .text passt jetzt. Aber der Dateiname darf nicht umbrechen und ragt weiter aus ihr heraus. Der Text ist überlaufender Inhalt, und das Dokument wird trotzdem breiter.' },
      { id: 'bw', label: '.msg { overflow-wrap: break-word; }', css: '.msg {\n  overflow-wrap: break-word;\n}', expect: 'bleibt', note: 'break-word bricht nur, wenn die Zeile zu schmal ist. Es senkt aber nicht die min-content-Breite. Die Mindestgröße von .text bleibt so breit wie der Dateiname, also muss gar nichts umbrechen.' },
      { id: 'any', label: '.msg { overflow-wrap: anywhere; }', css: '.msg {\n  overflow-wrap: anywhere;\n}', expect: 'behoben', note: 'anywhere senkt die min-content-Breite: Jetzt darf das Wort überall brechen. Damit sinkt auch die automatische Mindestgröße von .text.' },
      { id: 'both', label: '.text { min-width: 0 } + .msg { overflow-wrap: break-word }', css: '.text {\n  min-width: 0;\n}\n.msg {\n  overflow-wrap: break-word;\n}', expect: 'behoben', note: 'Die übliche Kombination: min-width: 0 repariert die Box, overflow-wrap bricht den Inhalt um. Jetzt ist die Zeile schmal genug, damit break-word greift.' },
      { id: 'hide', label: '.page { overflow-x: hidden; }', css: '.page {\n  overflow-x: hidden;\n}', expect: 'verdeckt', note: 'Die Scrollleiste ist weg, die Ursache nicht: Der Dateiname ist abgeschnitten, und .page ist jetzt ein Scroll-Container. Das fängt z.B. Sticky-Elemente darin ein (Fall 4).' },
    ],
    lessons: [
      { href: '/css/flex-min-width/', title: 'Automatische Mindestgröße und min-width: 0' },
      { href: '/css/overflow-umbruch/', title: 'Overflow und Textumbruch' },
    ],
    minHeight: 150,
    measure(doc) {
      const de = doc.documentElement;
      const comment = q(doc, '.comment')!.getBoundingClientRect();
      const text = q(doc, '.text')!;
      const code = q(doc, 'code')!;
      const codeRight = Math.max(code.getBoundingClientRect().right, textRight(code) ?? -Infinity);
      const symptom = de.scrollWidth > de.clientWidth;
      const cause = codeRight > comment.right + 0.5;
      return {
        symptom,
        cause,
        values: [
          { label: 'Dokument: scrollWidth / clientWidth', value: `${de.scrollWidth} / ${de.clientWidth} px`, hint: symptom ? 'scrollWidth größer: Die Seite scrollt seitlich.' : 'Gleich: kein seitliches Scrollen.' },
          { label: 'Dateiname endet bei / Kommentar endet bei', value: `${px(codeRight)} / ${px(comment.right)}`, hint: cause ? 'Der Inhalt ragt aus dem Kommentar.' : 'Der Inhalt bleibt im Kommentar.' },
          { label: '.text: min-width (computed) / Breite', value: `${styleOf(text).minWidth} / ${px(text.getBoundingClientRect().width)}` },
        ],
        summary: symptom ? 'Die Seite ist breiter als der Viewport.' : cause ? 'Die Seite scrollt nicht mehr seitlich, aber der Dateiname ragt weiter aus dem Kommentar und wird abgeschnitten.' : 'Die Seite scrollt nicht seitlich, und der Dateiname bleibt im Kommentar.',
      };
    },
  },
  {
    id: 'klick',
    label: '2. Button reagiert nicht auf Klicks',
    symptom: 'Der Button „Jetzt anmelden“ ist sichtbar, aber ein Klick (oder Tipp) kommt nicht bei ihm an. Mit der Tab-Taste lässt er sich trotzdem fokussieren.',
    tip: '„Trefferprüfung“ zeigt, welches Element am Mittelpunkt des Buttons ganz oben liegt. „Computed-Werte“ zeigt position und z-index.',
    target: '.cta',
    html: `<div class="promo">
  <p class="promo-text">Neu: der Newsletter mit allen Angeboten der Woche.</p>
  <button class="cta" type="button">Jetzt anmelden</button>
  <div class="shine" aria-hidden="true"></div>
</div>`,
    css: `.promo {
  position: relative;
}
.shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(120deg, transparent 40%, rgb(255 255 255 / 0.4) 50%, transparent 60%);
}`,
    look: `.promo{padding:16px;border-radius:10px;background:#3b1d4a;color:#fff}
.promo-text{margin:0 0 12px}
.cta{font:inherit;font-weight:700;padding:8px 14px;border:0;border-radius:6px;background:#ffd166;color:#1e1226}
.cta:focus-visible{outline:3px solid #fff;outline-offset:2px}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: '.shine ist absolut positioniert und liegt über der ganzen Karte. Positionierte Elemente werden nach nicht positionierten gemalt, also über dem Button.' },
      { id: 'z', label: '.cta { z-index: 10; }', css: '.cta {\n  z-index: 10;\n}', expect: 'bleibt', note: 'Der Button ist position: static und kein Flex- oder Grid-Item. z-index wird ignoriert.' },
      { id: 'rel', label: '.cta { position: relative; z-index: 1; }', css: '.cta {\n  position: relative;\n  z-index: 1;\n}', expect: 'behoben', note: 'Jetzt ist der Button positioniert und liegt auf Ebene 1 über .shine (z-index: auto). Nebenwirkung: Der Glanz liegt nicht mehr über dem Button.' },
      { id: 'pe', label: '.shine { pointer-events: none; }', css: '.shine {\n  pointer-events: none;\n}', expect: 'behoben', note: 'Die Ebene bleibt sichtbar, ist aber kein Ziel für Zeigerereignisse mehr. Klicks gehen laut MDN „durch“ sie hindurch zum Element darunter. Für rein dekorative Ebenen ist das die passende Lösung.' },
      { id: 'op', label: '.shine { opacity: 0; }', css: '.shine {\n  opacity: 0;\n}', expect: 'bleibt', note: 'Durchsichtig ist nicht durchlässig. Ein Element mit opacity: 0 fängt weiter Klicks ab.' },
      {
        id: 'order',
        label: 'HTML: .shine vor den Button verschieben',
        html: `<div class="promo">
  <div class="shine" aria-hidden="true"></div>
  <p class="promo-text">Neu: der Newsletter mit allen Angeboten der Woche.</p>
  <button class="cta" type="button">Jetzt anmelden</button>
</div>`,
        expect: 'bleibt',
        note: 'Die Reihenfolge im HTML entscheidet nur zwischen Elementen derselben Malstufe. Positioniert schlägt nicht positioniert, egal was zuerst im HTML steht.',
      },
    ],
    lessons: [
      { href: '/css/stacking-context/', title: 'z-index und Stacking Contexts' },
      { href: '/css/verstecken/', title: 'display: none, visibility und opacity' },
    ],
    minHeight: 150,
    measure(doc) {
      const cta = q(doc, '.cta')!;
      const r = cta.getBoundingClientRect();
      const top = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const symptom = !top || !cta.contains(top);
      const s = styleOf(cta);
      return {
        symptom,
        cause: symptom,
        values: [
          { label: 'Oberstes Element am Mittelpunkt des Buttons', value: top ? describe(top) : 'keins', hint: 'elementFromPoint im iframe' },
          { label: '.cta: position / z-index (computed)', value: `${s.position} / ${s.zIndex}` },
          { label: '.shine: pointer-events / opacity', value: `${styleOf(q(doc, '.shine')!).pointerEvents} / ${styleOf(q(doc, '.shine')!).opacity}` },
        ],
        summary: symptom ? `Am Button liegt ${top ? describe(top) : 'nichts'} ganz oben. Klicks landen dort.` : 'Der Button liegt am Klickpunkt ganz oben. Klicks kommen an.',
      };
    },
  },
  {
    id: 'zindex',
    label: '3. Dropdown liegt unter dem Inhalt',
    symptom: 'Das Kontomenü hat z-index: 9999 und verschwindet trotzdem hinter dem Inhaltsbereich. „Abmelden“ ist nicht zu sehen und nicht klickbar.',
    tip: '„Vorfahren“ zeigt, welcher Vorfahre des Menüpunkts einen Stacking Context bildet und mit welchem z-index. „Trefferprüfung“ zeigt, was über „Abmelden“ liegt.',
    target: '.item-last',
    html: `<header class="header">
  <span class="logo">Shop</span>
  <div class="menu">
    <span class="trigger">Konto ▾</span>
    <ul class="dropdown">
      <li>Profil</li>
      <li>Bestellungen</li>
      <li class="item-last">Abmelden</li>
    </ul>
  </div>
</header>
<main class="main">
  <h2 class="main-title">Angebote</h2>
  <p>Der Inhaltsbereich liegt in seinem eigenen Stacking Context.</p>
</main>`,
    css: `.header {
  position: relative;
  z-index: 1;
}
.menu {
  position: relative;
}
.dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 9999;
}
.main {
  position: relative;
  z-index: 2;
}`,
    look: `.header{display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#3b1d4a;color:#fff;border-radius:8px 8px 0 0}
.logo{font-weight:700}
.dropdown{list-style:none;margin:4px 0 0;padding:6px;min-width:150px;background:#fff;color:#1e1226;border:2px solid #c21366;border-radius:6px}
.dropdown li{padding:5px 8px}
.main{background:#eef6ff;padding:12px;min-height:130px;border-radius:0 0 8px 8px}
.main-title{margin:0 0 8px;font-size:18px}
.main p{margin:0}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: '.header bildet mit z-index: 1 einen Stacking Context. Das Dropdown ist darin eingesperrt. Verglichen werden .header (1) und .main (2), nicht 9999 und 2.' },
      { id: 'max', label: '.dropdown { z-index: 2147483647; }', css: '.dropdown {\n  z-index: 2147483647;\n}', expect: 'bleibt', note: 'Der Wert zählt nur innerhalb von .header. Höher zählen hilft nie gegen einen Vorfahren mit niedrigerem Level.' },
      { id: 'header', label: '.header { z-index: 3; }', css: '.header {\n  z-index: 3;\n}', expect: 'behoben', note: 'Jetzt liegt der ganze Header samt Dropdown über .main (2). Besser als eine Zahl im Dropdown: Die Ebenen gehören an die Geschwister, die sich überlappen.' },
      { id: 'main', label: '.main { z-index: auto; }', css: '.main {\n  z-index: auto;\n}', expect: 'behoben', note: '.main bildet keinen Stacking Context mehr und liegt auf Ebene 0. .header mit 1 liegt darüber. Brauchte .main seinen z-index für etwas anderes? Prüfen, bevor du ihn entfernst.' },
      { id: 'iso', label: '.header { isolation: isolate; }', css: '.header {\n  isolation: isolate;\n}', expect: 'bleibt', note: 'isolation: isolate erzeugt einen Stacking Context. Den hat .header schon. Es hebt ihn nicht an.' },
    ],
    lessons: [{ href: '/css/stacking-context/', title: 'z-index und Stacking Contexts' }],
    minHeight: 230,
    measure(doc) {
      const item = q(doc, '.item-last')!;
      const r = item.getBoundingClientRect();
      const top = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const symptom = !top || !item.contains(top);
      return {
        symptom,
        cause: symptom,
        values: [
          { label: 'Oberstes Element über „Abmelden“', value: top ? describe(top) : 'keins', hint: 'elementFromPoint im iframe' },
          { label: 'z-index: .header / .main / .dropdown', value: ['.header', '.main', '.dropdown'].map((sel) => styleOf(q(doc, sel)!).zIndex).join(' / ') },
        ],
        summary: symptom ? `Über „Abmelden“ liegt ${top ? describe(top) : 'nichts'}.` : '„Abmelden“ liegt ganz oben und ist klickbar.',
      };
    },
  },
  {
    id: 'sticky',
    label: '4. Sticky-Leiste klebt nicht',
    symptom: 'Die gelbe Leiste hat position: sticky und top: 0. Beim Scrollen in der Box rollt sie trotzdem mit weg.',
    tip: '„Vorfahren“ listet alle Scroll-Container zwischen Leiste und Wurzel. Sticky bezieht sich auf den nächsten davon, auch wenn er gar nicht scrollt.',
    target: '.bar',
    html: `<div class="scroller" tabindex="0" role="region" aria-label="Warenkorb, scrollbar">
  <div class="page">
    <h3 class="bar">Warenkorb: 3 Artikel</h3>
    ${para(8, 'Artikel #: Beschreibung, Menge und Preis.')}
  </div>
</div>`,
    css: `.scroller {
  height: 200px;
  overflow-y: auto;
}
.page {
  overflow-x: hidden; /* gegen seitliches Scrollen */
}
.bar {
  position: sticky;
  top: 0;
}`,
    look: `.scroller{border:2px solid #5b4a63;border-radius:6px;background:#fff}
.scroller:focus-visible{outline:3px solid #d6186f;outline-offset:2px}
.page{padding:0 10px}
.bar{margin:0;padding:6px 8px;background:#ffe08a;color:#1e1226;font-size:16px;box-shadow:inset 0 -2px 0 #c99a00}
.item{margin:0;padding:8px 2px;border-bottom:1px solid #e6dcea}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: 'overflow-x: hidden macht .page zum Scroll-Container (overflow-y wird dabei zu auto). Die Leiste klebt an .page, und .page scrollt nie.' },
      { id: 'z', label: '.bar { z-index: 10; }', css: '.bar {\n  z-index: 10;\n}', expect: 'bleibt', note: 'z-index ändert die Malreihenfolge, nicht den Bezug von sticky.' },
      { id: 'clip', label: '.page { overflow-x: clip; }', css: '.page {\n  overflow-x: clip;\n}', expect: 'behoben', note: 'clip schneidet ab wie hidden, erzeugt aber keinen Scroll-Container. Jetzt ist .scroller der nächste Scroll-Container.' },
      { id: 'visible', label: '.page { overflow-x: visible; } (Regel entfernen)', css: '.page {\n  overflow-x: visible;\n}', expect: 'behoben', note: 'Ohne overflow ist .page kein Scroll-Container mehr. Prüf dann, warum die Regel da war: Oft versteckte sie ein Überbreiten-Problem wie in Fall 1.' },
    ],
    lessons: [
      { href: '/css/sticky/', title: 'position: sticky' },
      { href: '/css/overflow-umbruch/', title: 'Overflow und Textumbruch' },
    ],
    minHeight: 240,
    measure(doc) {
      const scroller = q(doc, '.scroller')!;
      const bar = q(doc, '.bar')!;
      const prev = scroller.scrollTop;
      scroller.scrollTop = 120;
      const scrolled = scroller.scrollTop;
      const offset = bar.getBoundingClientRect().top - (scroller.getBoundingClientRect().top + scroller.clientTop);
      scroller.scrollTop = prev;
      const symptom = Math.abs(offset) > 1;
      const page = styleOf(q(doc, '.page')!);
      return {
        symptom,
        cause: symptom,
        values: [
          { label: 'Testweise gescrollt', value: px(scrolled), hint: 'scrollTop von .scroller, danach zurückgesetzt' },
          { label: 'Oberkante der Leiste relativ zum Scrollport', value: px(offset), hint: symptom ? '0 hieße: Sie klebt oben.' : 'Sie klebt oben.' },
          { label: '.page: overflow-x / overflow-y (computed)', value: `${page.overflowX} / ${page.overflowY}` },
        ],
        summary: symptom ? 'Nach 120 px Scrollen ist die Leiste mit weggerollt.' : 'Nach 120 px Scrollen klebt die Leiste oben in der Box.',
      };
    },
  },
  {
    id: 'ellipse',
    label: '5. Titel wird nicht mit „…“ gekürzt',
    symptom: 'Der Titel hat overflow: hidden, white-space: nowrap und text-overflow: ellipsis. Trotzdem erscheint keine Ellipse, und die Zeile ragt aus der Liste.',
    tip: '„Überbreite Elemente finden“ und „Computed-Werte“: Welches Flex-Item auf dem Weg zum Titel hat noch min-width: auto?',
    target: '.title',
    html: `<ul class="list">
  <li class="row">
    <span class="icon" aria-hidden="true"></span>
    <div class="body">
      <div class="meta">
        <span class="title">Quartalsbericht Vertrieb Region Nord, Endfassung mit Anmerkungen</span>
        <span class="date">12.11.</span>
      </div>
      <p class="sub">PDF, 2,4 MB</p>
    </div>
  </li>
</ul>`,
    css: `.list {
  max-width: 260px;
}
.row {
  display: flex;
  gap: 8px;
}
.body {
  flex: 1;
}
.meta {
  display: flex;
  gap: 8px;
}
.title {
  flex: 1;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}`,
    look: `.list{margin:0;padding:0;list-style:none;border:2px solid #8a7695;border-radius:8px;background:#faf7fb}
.row{padding:8px}
.icon{flex:none;width:32px;height:32px;border-radius:6px;background:#c21366}
.title{font-weight:700}
.date{flex:none;color:#5b4a63}
.sub{margin:2px 0 0;font-size:13px;color:#5b4a63}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: '.title ist durch overflow: hidden schon ein Scroll-Container, seine Mindestgröße ist 0. Aber .body ist ebenfalls ein Flex-Item mit min-width: auto und wird so breit wie der ganze Titel.' },
      { id: 'title', label: '.title { min-width: 0; }', css: '.title {\n  min-width: 0;\n}', expect: 'bleibt', note: 'Am Titel ändert das nichts: Seine automatische Mindestgröße ist wegen overflow: hidden schon 0. Das Problem sitzt eine Ebene höher.' },
      { id: 'meta', label: '.meta { min-width: 0; }', css: '.meta {\n  min-width: 0;\n}', expect: 'bleibt', note: '.meta ist kein Flex-Item, sondern ein Block in .body. Für Blöcke ist min-width: auto ohnehin 0.' },
      { id: 'body', label: '.body { min-width: 0; }', css: '.body {\n  min-width: 0;\n}', expect: 'behoben', note: 'Jedes Flex-Item zwischen der Box mit fester Breite und dem Text braucht min-width: 0. Hier fehlte es an .body.' },
      { id: 'bodyov', label: '.body { overflow: hidden; }', css: '.body {\n  overflow: hidden;\n}', expect: 'behoben', note: 'Ein Scroll-Container hat die automatische Mindestgröße 0. Wirkt also auch, schneidet aber Fokusringe und Schatten in .body ab.' },
      { id: 'rowov', label: '.row { overflow: hidden; }', css: '.row {\n  overflow: hidden;\n}', expect: 'bleibt', note: 'Die Zeile ist abgeschnitten, aber hart, ohne „…“. Der Titel ist weiter so breit wie sein Text, also gibt es nichts zu kürzen.' },
    ],
    lessons: [
      { href: '/css/flex-min-width/', title: 'Automatische Mindestgröße und min-width: 0' },
      { href: '/css/overflow-umbruch/', title: 'Overflow und Textumbruch' },
    ],
    minHeight: 120,
    measure(doc) {
      const title = q(doc, '.title')!;
      const list = q(doc, '.list')!;
      const lr = list.getBoundingClientRect();
      const tr = title.getBoundingClientRect();
      const truncated = title.scrollWidth > title.clientWidth;
      const sticksOut = tr.right > lr.right + 0.5;
      const symptom = !truncated || sticksOut;
      const body = q(doc, '.body')!;
      return {
        symptom,
        cause: symptom,
        values: [
          { label: '.title: scrollWidth / clientWidth', value: `${title.scrollWidth} / ${title.clientWidth} px`, hint: truncated ? 'Text ist breiter als die Box: Es wird gekürzt.' : 'Die Box ist so breit wie der Text: Es gibt nichts zu kürzen.' },
          { label: 'Rechte Kante: .title / .list', value: `${px(tr.right)} / ${px(lr.right)}` },
          { label: '.body: min-width (computed) / Breite', value: `${styleOf(body).minWidth} / ${px(body.getBoundingClientRect().width)}` },
        ],
        summary: !truncated ? 'Der Titel ist so breit wie sein Text. Die Ellipse erscheint nie.' : sticksOut ? 'Der Titel wird gekürzt, ragt aber aus der Liste.' : 'Der Titel endet mit „…“ und bleibt in der Liste.',
      };
    },
  },
  {
    id: 'fixed',
    label: '6. Modal füllt nicht den Bildschirm',
    symptom: 'Das Modal hat position: fixed und inset: 0. Es sollte den ganzen Viewport abdecken, bedeckt aber nur die Karte.',
    tip: '„Vorfahren“ zeigt, welcher Vorfahre zum Containing Block für fixed wird.',
    target: '.modal',
    html: `<div class="card">
  <p class="card-text">Bestellung 1042</p>
  <div class="modal">
    <p class="modal-box">Wirklich stornieren?</p>
  </div>
</div>
<p class="rest">Weiterer Inhalt der Seite.</p>`,
    css: `.card {
  transform: translateY(-2px); /* Rest eines Hover-Effekts */
}
.modal {
  position: fixed;
  inset: 0;
}`,
    look: `.card{width:220px;margin-top:40px;padding:12px 12px 64px;border:2px solid #8a7695;border-radius:8px;background:#faf7fb}
.card-text{margin:0}
.modal{background:rgb(30 18 38 / 0.6);display:grid;place-items:center}
.modal-box{margin:0;padding:10px 14px;border-radius:8px;background:#fff;color:#1e1226;font-weight:700}
.rest{margin:16px 0 0}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: 'Ein Vorfahre mit transform wird Containing Block für fixed. inset: 0 misst dann ab seiner Padding Box, nicht ab dem Viewport.' },
      { id: 'z', label: '.modal { z-index: 9999; }', css: '.modal {\n  z-index: 9999;\n}', expect: 'bleibt', note: 'z-index ändert die Malreihenfolge, nicht den Containing Block.' },
      { id: 'notf', label: '.card { transform: none; }', css: '.card {\n  transform: none;\n}', expect: 'behoben', note: 'Ohne transform ist der Viewport wieder Containing Block. Kommt der transform von einem Hover-Effekt, verschwindet er dort aber.' },
      { id: 'will', label: '.card { transform: none; will-change: transform; }', css: '.card {\n  transform: none;\n  will-change: transform;\n}', expect: 'bleibt', note: 'will-change: transform reicht laut MDN schon, damit die Karte Containing Block wird. Typische Falle bei „Performance-Optimierungen“.' },
      { id: 'abs', label: '.modal { position: absolute; }', css: '.modal {\n  position: absolute;\n}', expect: 'bleibt', note: 'absolute bezieht sich erst recht auf die Karte (transform bildet auch dafür einen Containing Block).' },
      {
        id: 'move',
        label: 'HTML: Modal aus der Karte heraus ans Ende verschieben',
        html: `<div class="card">
  <p class="card-text">Bestellung 1042</p>
</div>
<p class="rest">Weiterer Inhalt der Seite.</p>
<div class="modal">
  <p class="modal-box">Wirklich stornieren?</p>
</div>`,
        expect: 'behoben',
        note: 'Kein Vorfahre mit transform mehr. Genau das machen Portale in React und das Overlay-Modul im Angular CDK. Noch robuster: <dialog> mit showModal() im Top Layer.',
      },
    ],
    lessons: [
      { href: '/css/position/', title: 'position und der Containing Block' },
      { href: '/css/stacking-context/', title: 'z-index und Stacking Contexts' },
    ],
    minHeight: 230,
    measure(doc) {
      const de = doc.documentElement;
      const modal = q(doc, '.modal')!;
      const r = modal.getBoundingClientRect();
      const vw = de.clientWidth;
      const vh = de.clientHeight;
      const symptom = Math.abs(r.left) > 1 || Math.abs(r.top) > 1 || Math.abs(r.width - vw) > 1 || Math.abs(r.height - vh) > 1;
      return {
        symptom,
        cause: symptom,
        values: [
          { label: 'Modal: Breite × Höhe', value: `${px(r.width)} × ${px(r.height)}` },
          { label: 'Viewport (das iframe): Breite × Höhe', value: `${vw} × ${vh} px` },
          { label: 'Modal: position (computed)', value: styleOf(modal).position },
        ],
        summary: symptom ? 'Das Modal deckt nur einen Teil des Viewports ab.' : 'Das Modal deckt den ganzen Viewport ab.',
      };
    },
  },
  {
    id: 'luecke',
    label: '7. Lücke über der Karte',
    symptom: 'Zwischen Banner und blauer Karte ist ein weißer Streifen. Niemand hat der Karte einen margin-top gegeben.',
    tip: '„Boxen umranden“ zeigt, wo die Karte wirklich anfängt. „Vorfahren“ zeigt, ob die Karte einen eigenen Formatting Context hat.',
    target: '.title',
    html: `<div class="banner">Sommer-Sale: 20 % auf alles</div>
<section class="card">
  <h2 class="title">Angebote der Woche</h2>
  <p class="text">Die Karte soll direkt unter dem Banner beginnen.</p>
</section>`,
    css: `.card {
  background: #eef6ff;
}
.title {
  margin-top: 24px;
}`,
    look: `.banner{padding:8px 12px;background:#3b1d4a;color:#fff;font-weight:700}
.card{padding:0 12px 12px}
.title{margin-bottom:8px;font-size:20px}
.text{margin:0}`,
    fixes: [
      { id: 'none', label: 'Ausgangslage (kein Fix)', expect: 'bleibt', note: 'Die Karte hat oben weder Padding noch Border. Der margin-top der Überschrift fällt mit dem der Karte zusammen und liegt außerhalb der Karte.' },
      { id: 'flow', label: '.card { display: flow-root; }', css: '.card {\n  display: flow-root;\n}', expect: 'behoben', note: 'Ein neuer Block Formatting Context an der Karte stoppt das Zusammenfallen mit den Kindern. Ohne Nebenwirkungen.' },
      { id: 'pad', label: '.card { padding-top: 24px } + .title { margin-top: 0 }', css: '.card {\n  padding-top: 24px;\n}\n.title {\n  margin-top: 0;\n}', expect: 'behoben', note: 'Abstand innen als Padding der Karte: Padding fällt nie zusammen.' },
      { id: 'z', label: '.card { position: relative; z-index: 1; }', css: '.card {\n  position: relative;\n  z-index: 1;\n}', expect: 'bleibt', note: 'Ein Stacking Context ist kein Formatting Context. position und z-index ändern am Margin Collapsing nichts.' },
      { id: 'ov', label: '.card { overflow: hidden; }', css: '.card {\n  overflow: hidden;\n}', expect: 'behoben', note: 'Wirkt, weil ein Scroll-Container einen neuen BFC bildet. Nebenwirkung: Alles, was über die Karte ragt, wird abgeschnitten. flow-root ist die sauberere Wahl.' },
      { id: 'flex', label: '.card { display: flex; flex-direction: column; }', css: '.card {\n  display: flex;\n  flex-direction: column;\n}', expect: 'behoben', note: 'Margins von Flex-Items fallen nicht zusammen. Der Abstand bleibt in der Karte.' },
    ],
    lessons: [
      { href: '/css/margin-collapsing/', title: 'Margin Collapsing' },
      { href: '/css/normal-flow/', title: 'Normal Flow und Block Formatting Context' },
    ],
    minHeight: 150,
    measure(doc) {
      const banner = q(doc, '.banner')!.getBoundingClientRect();
      const card = q(doc, '.card')!.getBoundingClientRect();
      const title = q(doc, '.title')!.getBoundingClientRect();
      const gap = card.top - banner.bottom;
      const symptom = gap > 0.5;
      return {
        symptom,
        cause: symptom,
        values: [
          { label: 'Abstand Banner → Karte', value: px(gap), hint: 'Oberkante der Karte minus Unterkante des Banners' },
          { label: 'Überschrift beginnt in der Karte bei', value: px(title.top - card.top), hint: '0 heißt: Der Abstand liegt außerhalb der Karte.' },
        ],
        summary: symptom ? `Die Karte beginnt ${px(gap)} unter dem Banner.` : 'Die Karte beginnt direkt unter dem Banner, der Abstand liegt in der Karte.',
      };
    },
  },
];

// ---------------------------------------------------------------- Komponente

const OUTLINE_CSS = `/* Diagnose: Boxen umranden. outline belegt keinen Platz. */
body * { outline: 1px dashed rgb(194 19 102 / 0.7); outline-offset: -1px; }`;

const VERDICT_TEXT: Record<Verdict, string> = {
  behoben: 'Symptom weg, Ursache behoben',
  bleibt: 'Symptom bleibt',
  verdeckt: 'Symptom weg, Ursache nur verdeckt',
};

interface State {
  caseId: CaseId;
  fix: string;
  outline: boolean;
  computed: boolean;
  ancestors: boolean;
  overflow: boolean;
  hit: boolean;
}

const START: State = { caseId: 'scroll', fix: 'none', outline: false, computed: false, ancestors: false, overflow: false, hit: false };

export default function LayoutDebugPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Full | null>(null);

  const c = CASES.find((x) => x.id === s.caseId)!;
  const fix = c.fixes.find((f) => f.id === s.fix) ?? c.fixes[0];
  const key = `${c.id}:${fix.id}`;
  const ready = m !== null && m.key === key;

  const html = fix.html ?? c.html;
  const shownCss = fix.css ? `${c.css}\n\n/* Fix */\n${fix.css}` : c.css;

  const diagCss = useMemo(() => {
    const parts: string[] = [];
    if (s.outline) parts.push(OUTLINE_CSS);
    if (ready && s.ancestors && m.ancSelectors.length)
      parts.push(`${m.ancSelectors.join(',\n')} { outline: 3px dashed #1d5fb8 !important; outline-offset: -3px !important; }`);
    if (ready && s.overflow && m.culpritSelectors.length)
      parts.push(`${m.culpritSelectors.join(',\n')} { outline: 3px solid #d6186f !important; outline-offset: -3px !important; }`);
    return parts.join('\n');
  }, [s.outline, s.ancestors, s.overflow, ready, m]);

  const onRender = useCallback(
    (doc: Document) => {
      const next = measureAll(doc, c, key);
      setM((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    },
    [c, key],
  );

  const measured: Verdict | null = ready ? (m.m.symptom ? 'bleibt' : m.m.cause ? 'verdeckt' : 'behoben') : null;

  const computed: ComputedValue[] = ready ? m.m.values : [{ label: 'Messung', value: '…' }];

  const result = (
    <>
      {measured && (
        <p>
          <span className={`cd-verdict is-${measured}`}>{VERDICT_TEXT[measured]}</span> {m!.m.summary}
        </p>
      )}
      <p>
        <strong>{fix.id === 'none' ? 'Ursache:' : 'Zum Fix:'}</strong> {fix.note}
      </p>
      {measured && measured !== fix.expect && (
        <p className="cd-mismatch" role="status">
          Hinweis: Diese Seite hat hier „{VERDICT_TEXT[fix.expect]}“ erwartet, dein Browser misst etwas anderes. Die Anzeige oben folgt der Messung.
        </p>
      )}
      <p className="cd-lessons">
        Mehr dazu:{' '}
        {c.lessons.map((l, i) => (
          <span key={l.href}>
            {i > 0 && ', '}
            <Link href={l.href}>{l.title}</Link>
          </span>
        ))}
      </p>
    </>
  );

  const tools = ready && (s.computed || s.ancestors || s.overflow || s.hit) && (
    <div className="cd-tools">
      {s.computed && <ComputedTable rows={m.rows} />}
      {s.ancestors && <AncestorTable rows={m.anc} />}
      {s.overflow && <OverflowTable rows={m.over} vw={m.vw} />}
      {s.hit && m.hit && <HitPanel hit={m.hit} />}
    </div>
  );

  return (
    <Playground
      title="Finde die Ursache"
      task={
        <>
          <p>
            Wähle einen Fall. Untersuche ihn zuerst mit den Diagnose-Werkzeugen: Welche Box ist zu breit? Welcher Vorfahre bildet einen
            Stacking Context oder Scroll-Container? Was liegt am Klickpunkt oben? Probier dann Fixes aus. Nach jedem Fix misst die Seite neu, ob
            das Symptom weg ist.
          </p>
          <p>
            <strong>Symptom:</strong> {c.symptom}
          </p>
          <details className="cd-tip">
            <summary>Tipp: Welches Werkzeug hilft?</summary>
            <p>{c.tip}</p>
          </details>
        </>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Fall"
            value={s.caseId}
            options={CASES.map((x) => ({ value: x.id, label: x.label }))}
            onChange={(caseId) => setS((p) => ({ ...p, caseId, fix: 'none' }))}
          />
          <Select label="Fix ausprobieren" value={fix.id} options={c.fixes.map((f) => ({ value: f.id, label: f.label }))} onChange={(f) => setS((p) => ({ ...p, fix: f }))} />
          <p className="cd-tools-head">Diagnose-Werkzeuge</p>
          <Toggle label="Boxen umranden" hint="outline auf alle Elemente, verändert das Layout nicht" checked={s.outline} onChange={(outline) => setS((p) => ({ ...p, outline }))} />
          <Toggle label="Computed-Werte" hint="display, position, overflow, min-width, z-index" checked={s.computed} onChange={(computed) => setS((p) => ({ ...p, computed }))} />
          <Toggle label="Vorfahren prüfen" hint="Stacking Contexts, Scroll-Container, Containing Block" checked={s.ancestors} onChange={(ancestors) => setS((p) => ({ ...p, ancestors }))} />
          <Toggle label="Überbreite Elemente finden" hint="rechte Kante gegen die Breite des Viewports" checked={s.overflow} onChange={(overflow) => setS((p) => ({ ...p, overflow }))} />
          <Toggle label="Trefferprüfung" hint="elementsFromPoint am Mittelpunkt des Ziels" checked={s.hit} onChange={(hit) => setS((p) => ({ ...p, hit }))} />
        </>
      }
      preview={<LivePreview title="Vorschau: Finde die Ursache" html={html} css={`${c.look}\n${shownCss}\n${diagCss}`} minHeight={c.minHeight} onRender={onRender} />}
      aside={tools || undefined}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: shownCss },
        { lang: 'html', code: html.replace(LONG_FILE, `${LONG_FILE.slice(0, 40)}…`) },
      ]}
      note="Alle Werte misst dein Browser in der Vorschau: getComputedStyle des iframes, getBoundingClientRect, scrollWidth und clientWidth, elementFromPoint. Welche Vorfahren einen Stacking Context, Scroll-Container oder Containing Block bilden, leitet die Seite aus den berechneten Werten nach den Listen auf MDN ab (vereinfacht, ohne Top Layer und Animationen). Farben und Abstände stehen in einem zusätzlichen Darstellungs-CSS, das nicht im Code oben auftaucht. Die Vorschau ist ein iframe: Es ist hier der Viewport."
    />
  );
}

// ---------------------------------------------------------------- Ausgabe der Werkzeuge

function TableWrap({ label, caption, wide, children }: { label: string; caption: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className="pg-diagram cd-table-wrap" tabIndex={0} role="region" aria-label={`${label}, waagerecht scrollbar`}>
      <table className={wide ? 'cd-table is-wide' : 'cd-table'}>
        <caption>{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function ComputedTable({ rows }: { rows: ElRow[] }) {
  return (
    <TableWrap label="Computed-Werte" caption="Computed-Werte aller Elemente mit Klasse, gleich benannte nur einmal (getComputedStyle im iframe)">
      <thead>
        <tr>
          <th scope="col">Element</th>
          <th scope="col">display</th>
          <th scope="col">position</th>
          <th scope="col">overflow</th>
          <th scope="col">min-width</th>
          <th scope="col">z-index</th>
          <th scope="col">Breite</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <th scope="row" className="cd-mono">
              {r.label}
            </th>
            <td>{r.display}</td>
            <td className={r.position !== 'static' ? 'is-on' : undefined}>{r.position}</td>
            <td className={r.overflow !== 'visible' ? 'is-on' : undefined}>{r.overflow}</td>
            <td className={r.minWidth === 'auto' ? 'is-on' : undefined}>{r.minWidth}</td>
            <td>{r.zIndex}</td>
            <td>{r.width}</td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}

function AncestorTable({ rows }: { rows: AncRow[] }) {
  return (
    <TableWrap wide label="Vorfahren" caption="Ziel und Vorfahren bis zum Wurzelelement (blau gestrichelt in der Vorschau: Vorfahren mit Befund)">
      <thead>
        <tr>
          <th scope="col">Element</th>
          <th scope="col">Stacking Context</th>
          <th scope="col">Scroll-Container</th>
          <th scope="col">Containing Block für fixed</th>
          <th scope="col">Eigener Formatting Context (vereinfacht)</th>
          <th scope="col">min-width</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <th scope="row" className="cd-mono">
              {r.label}
              {r.isTarget && <span className="cd-tag">Ziel</span>}
            </th>
            <td className={r.stacking.length ? 'is-on' : undefined}>{r.stacking.length ? `ja, z-index ${r.zIndex}: ${r.stacking.join(', ')}` : 'nein'}</td>
            <td className={r.scroll ? 'is-on' : undefined}>{r.scroll ? `ja, ${r.scroll}` : 'nein'}</td>
            <td className={r.fixedCb.length ? 'is-on' : undefined}>{r.fixedCb.length ? `ja: ${r.fixedCb.join(', ')}` : 'nein'}</td>
            <td>{r.fc.length ? r.fc.join(', ') : 'nein'}</td>
            <td>{r.minWidth}</td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}

function OverflowTable({ rows, vw }: { rows: OverRow[]; vw: number }) {
  if (rows.length === 0)
    return (
      <p className="pg-diagram cd-empty" role="status">
        Kein Element ragt über die rechte Kante des Viewports ({vw} px), und kein Text ragt aus seiner Box.
      </p>
    );
  return (
    <TableWrap label="Überbreite Elemente" caption={`Elemente, die über den Viewport (${vw} px) hinausragen oder deren Text aus der Box ragt. Verursacher? (pink umrandet): Der Text ragt aus der Box oder die Box über ihr Eltern-Element. Abgeschnittene Elemente zählen mit`}>
      <thead>
        <tr>
          <th scope="col">Element</th>
          <th scope="col">rechte Kante</th>
          <th scope="col">über Viewport</th>
          <th scope="col">Text ragt aus der Box</th>
          <th scope="col">scrollWidth &gt; clientWidth</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={r.culprit ? 'is-culprit' : undefined}>
            <th scope="row" className="cd-mono">
              {r.label}
              {r.culprit && <span className="cd-tag">Verursacher?</span>}
            </th>
            <td>{px(r.right)}</td>
            <td>{r.overhang > 0.5 ? `+${px(r.overhang)}` : 'nein'}</td>
            <td>{r.textOut ? 'ja' : 'nein'}</td>
            <td>{r.contentWider ? 'ja' : 'nein'}</td>
          </tr>
        ))}
      </tbody>
    </TableWrap>
  );
}

function HitPanel({ hit }: { hit: NonNullable<Full['hit']> }) {
  if (!hit.inView)
    return (
      <p className="pg-diagram cd-empty" role="status">
        Das Ziel liegt außerhalb des Viewports. Hier ist keine Trefferprüfung möglich.
      </p>
    );
  return (
    <div className="pg-diagram cd-hit">
      <p className="cd-hit-head">
        Trefferprüfung am Mittelpunkt des sichtbaren Teils des Ziels ({px(hit.x)}, {px(hit.y)}), oberstes Element zuerst:
      </p>
      <ol className="cd-hit-list">
        {hit.list.map((l, i) => (
          <li key={i} className="cd-mono">
            {l}
          </li>
        ))}
      </ol>
      <p className={hit.topIsTarget ? 'cd-hit-ok' : 'cd-hit-bad'}>
        {hit.topIsTarget ? 'Das Ziel liegt ganz oben: Klicks kommen an.' : 'Ein anderes Element liegt über dem Ziel und fängt Klicks ab.'}
      </p>
    </div>
  );
}
