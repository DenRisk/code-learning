'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/render-tree.css';

type BoxDisplay = 'block' | 'contents' | 'none';
type NoteHide = 'nichts' | 'visibility' | 'opacity' | 'hidden-attr';

const START = {
  box: 'block' as BoxDisplay,
  note: 'nichts' as NoteHide,
  before: true,
  loose: true,
  marker: true,
  insert: false,
};
type State = typeof START;

const BOX_OPTIONS = [
  { value: 'block' as const, label: 'block' },
  { value: 'contents' as const, label: 'contents' },
  { value: 'none' as const, label: 'none' },
];

const NOTE_OPTIONS = [
  { value: 'nichts' as const, label: 'nicht verstecken' },
  { value: 'visibility' as const, label: 'visibility: hidden' },
  { value: 'opacity' as const, label: 'opacity: 0' },
  { value: 'hidden-attr' as const, label: 'Attribut hidden' },
];

/** Diese Regel fügt die Seite per CSSOM-API ein. Sie steht nie im Text des <style>-Elements. */
const INSERT_RULE = '.price { color: #b3134f; }';
/** Merkt sich die eingefügten Regel-Objekte, damit wir sie wiederfinden und löschen können */
const inserted = new WeakSet<CSSRule>();

function buildHtml(s: State): string {
  return `<article class="card">
  <h2 class="title">Angebot</h2>
  <div class="box">
    <p class="price">49 €</p>
    <span class="tag">neu</span>
  </div>${s.loose ? '\n  Lieferung morgen' : ''}
  <p class="note"${s.note === 'hidden-attr' ? ' hidden' : ''}>inkl. MwSt.</p>
  <ul class="list">
    <li>Versand gratis</li>
  </ul>
</article>`;
}

function buildCss(s: State): string {
  const parts = [
    `.card {
  max-width: 340px;
  padding: 8px 14px;
  border: 2px solid #5b4a63;
}`,
    `.title {
  margin: 0 0 6px;
  font-size: 20px;
}`,
  ];
  if (s.before) parts.push(`.title::before {\n  content: "Tipp: ";\n  color: #c21366;\n}`);
  parts.push(`.box {
  display: ${s.box};
  width: 60%;
  padding: 4px 8px;
  border: 2px dashed #7a5aa6;
}`);
  parts.push(`.price {\n  margin: 0;\n  font-weight: 700;\n}`);
  parts.push(`.tag {\n  background: #fde7c8;\n}`);
  if (s.note === 'visibility') parts.push(`.note {\n  visibility: hidden;\n}`);
  if (s.note === 'opacity') parts.push(`.note {\n  opacity: 0;\n}`);
  if (!s.marker) parts.push(`li {\n  display: block;\n}`);
  return parts.join('\n\n');
}

/* ---------- Messen ---------- */

interface DomItem {
  label: string;
  attrs: string;
  text?: string;
  children: DomItem[];
}

interface RuleInfo {
  selector: string;
  decls: string[];
  inserted: boolean;
}

interface SheetInfo {
  owner: string;
  rules: RuleInfo[];
  /** Enthält der Text des <style>-Elements die eingefügte Regel? */
  textHasInserted: boolean;
}

type Level = 'block' | 'inline' | 'ghost' | 'marker';

interface BoxItem {
  kind: 'el' | 'pseudo' | 'anon' | 'text' | 'ghost';
  label: string;
  detail: string;
  level: Level;
  children: BoxItem[];
}

interface Row {
  key: string;
  part: string;
  measured: string[];
  box: string;
  a11y: string;
}

interface Measured {
  dom: DomItem[];
  wsTexts: number;
  sheets: SheetInfo[];
  box: BoxItem;
  rows: Row[];
  boxWidth: string;
  boxHasBox: boolean;
  priceDisplay: string;
  priceColor: string;
  beforeContent: string;
  beforeWidth: number | null;
  looseLine: string | null;
  headDisplay: string;
  cvSupported: boolean;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

// Knoten und Regeln stammen aus dem Fenster des iframes. instanceof mit den Klassen der Lern-Seite
// schlägt deshalb fehl. Wir prüfen über nodeType bzw. den Namen der nativen Klasse.
const isElement = (n: Node): n is Element => n.nodeType === Node.ELEMENT_NODE;
const isStyleRule = (r: CSSRule): r is CSSStyleRule => r.constructor.name === 'CSSStyleRule';

function elLabel(el: Element): string {
  const cls = el.getAttribute('class');
  return `${el.localName}${cls ? '.' + cls.trim().split(/\s+/).join('.') : ''}`;
}

function collapse(t: string): string {
  return t.replace(/\s+/g, ' ').trim();
}

function domTree(node: Node, ws: { n: number }): DomItem | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const t = collapse(node.textContent ?? '');
    if (!t) {
      ws.n++;
      return null;
    }
    return { label: '#text', attrs: '', text: t.length > 48 ? t.slice(0, 46) + ' …' : t, children: [] };
  }
  if (!isElement(node)) return null;
  const attrs: string[] = [];
  for (const a of ['id', 'class', 'hidden', 'charset']) {
    if (node.hasAttribute(a)) {
      const v = node.getAttribute(a);
      attrs.push(v ? `${a}="${v}"` : a);
    }
  }
  const children: DomItem[] = [];
  node.childNodes.forEach((c) => {
    const d = domTree(c, ws);
    if (d) children.push(d);
  });
  return { label: node.localName, attrs: attrs.join(' '), children };
}

function readSheets(doc: Document): SheetInfo[] {
  const out: SheetInfo[] = [];
  for (const sheet of Array.from(doc.styleSheets)) {
    const owner = sheet.ownerNode && isElement(sheet.ownerNode) ? sheet.ownerNode : null;
    const ownerLabel = owner ? `<${owner.localName}${owner.id ? ` id="${owner.id}"` : ''}>` : '(ohne Element)';
    const rules: RuleInfo[] = [];
    let cssRules: CSSRuleList | null = null;
    try {
      cssRules = sheet.cssRules;
    } catch {
      cssRules = null;
    }
    if (cssRules) {
      for (const rule of Array.from(cssRules)) {
        if (isStyleRule(rule)) {
          rules.push({
            selector: rule.selectorText,
            decls: rule.style.cssText
              .split(/;\s*/)
              .map((d) => d.trim())
              .filter(Boolean),
            inserted: inserted.has(rule),
          });
        } else {
          rules.push({ selector: rule.cssText.slice(0, 40), decls: [], inserted: inserted.has(rule) });
        }
      }
    }
    out.push({ owner: ownerLabel, rules, textHasInserted: (owner?.textContent ?? '').includes('#b3134f') });
  }
  return out;
}

function levelOf(display: string): 'block' | 'inline' {
  return display.startsWith('inline') || display === 'ruby' ? 'inline' : 'block';
}

/** Block-Container im Sinne von CSS 2.2: block, flow-root, list-item, inline-block (nicht flex/grid) */
function isBlockContainer(display: string): boolean {
  return ['block', 'flow-root', 'list-item', 'inline-block', 'block flow', 'block flow-root'].includes(display);
}

function countDescendants(el: Element): number {
  return el.querySelectorAll('*').length;
}

/** Breite des ::before, abgeleitet: Anfang des ersten Textes minus linke Inhaltskante des Elements */
function beforeWidthOf(el: Element, win: Window): number | null {
  const text = Array.from(el.childNodes).find((n) => n.nodeType === Node.TEXT_NODE && /\S/.test(n.textContent ?? ''));
  if (!text || el.getClientRects().length === 0) return null;
  const range = el.ownerDocument.createRange();
  range.selectNodeContents(text);
  const tr = range.getClientRects()[0];
  if (!tr) return null;
  const cs = win.getComputedStyle(el);
  const er = el.getBoundingClientRect();
  const contentLeft = er.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  return r1(tr.left - contentLeft);
}

function pseudoItem(el: Element, which: '::before' | '::after', win: Window): BoxItem | null {
  const ps = win.getComputedStyle(el, which);
  if (ps.content === 'none' || ps.content === 'normal') return null;
  const w = which === '::before' ? beforeWidthOf(el, win) : null;
  return {
    kind: 'pseudo',
    label: `${which} ${ps.content}`,
    detail: `${ps.display}${w !== null ? ` · ≈ ${w} px breit (abgeleitet)` : ''} · kein DOM-Knoten`,
    level: levelOf(ps.display),
    children: [],
  };
}

function boxOf(el: Element, win: Window): BoxItem {
  const cs = win.getComputedStyle(el);
  const r = el.getBoundingClientRect();
  const n = el.getClientRects().length;
  const flags: string[] = [];
  if (cs.visibility !== 'visible') flags.push(`unsichtbar (visibility: ${cs.visibility})`);
  if (cs.opacity === '0') flags.push('durchsichtig (opacity: 0)');
  return {
    kind: 'el',
    label: elLabel(el),
    detail: [`${cs.display}`, `${n} Rechteck${n === 1 ? '' : 'e'}`, `${r1(r.width)} × ${r1(r.height)} px`, ...flags].join(' · '),
    level: levelOf(cs.display),
    children: childrenOf(el, win, cs),
  };
}

/** Sammelt die Box-Kinder eines Elements. display: contents reicht seine Kinder und Pseudo-Elemente nach oben durch. */
function collectInto(el: Element, win: Window, items: BoxItem[]) {
  const before = pseudoItem(el, '::before', win);
  if (before) items.push(before);
  el.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const t = collapse(child.textContent ?? '');
      if (!t) return; // reiner Leerraum zwischen Blöcken: wird nicht dargestellt
      const range = el.ownerDocument.createRange();
      range.selectNodeContents(child);
      const n = range.getClientRects().length;
      items.push({
        kind: 'text',
        label: `„${t}“`,
        detail: `Text · ${n} Rechteck${n === 1 ? '' : 'e'} (Range.getClientRects)`,
        level: 'inline',
        children: [],
      });
      return;
    }
    if (!isElement(child)) return;
    const ccs = win.getComputedStyle(child);
    if (ccs.display === 'none') {
      const d = countDescendants(child);
      const why = child.hasAttribute('hidden') ? 'Attribut hidden → display: none' : 'display: none';
      items.push({
        kind: 'ghost',
        label: elLabel(child),
        detail: `keine Box (${why})${d ? ` · ${d} Nachfahre${d === 1 ? '' : 'n'} ohne Box` : ''}`,
        level: 'ghost',
        children: [],
      });
      return;
    }
    if (ccs.display === 'contents') {
      items.push({
        kind: 'ghost',
        label: elLabel(child),
        detail: 'keine eigene Box (display: contents) · Kinder rücken eine Ebene hoch',
        level: 'ghost',
        children: [],
      });
      collectInto(child, win, items);
      return;
    }
    items.push(boxOf(child, win));
  });
  const after = pseudoItem(el, '::after', win);
  if (after) items.push(after);
}

function childrenOf(el: Element, win: Window, cs: CSSStyleDeclaration): BoxItem[] {
  const items: BoxItem[] = [];
  if (cs.display.includes('list-item') && cs.listStyleType !== 'none') {
    items.push({
      kind: 'pseudo',
      label: '::marker',
      detail: `abgeleitet aus display: list-item (list-style-type: ${cs.listStyleType}) · kein DOM-Knoten`,
      level: 'marker',
      children: [],
    });
  }
  collectInto(el, win, items);
  if (!isBlockContainer(cs.display)) return items;
  const hasBlock = items.some((i) => i.level === 'block');
  const hasInline = items.some((i) => i.level === 'inline');
  if (!hasBlock || !hasInline) return items;
  // Gemischter Inhalt: zusammenhängende Inline-Teile kommen in anonyme Block-Boxen (CSS 2.2, 9.2.1.1)
  const out: BoxItem[] = [];
  let run: BoxItem | null = null;
  // Elemente ohne Box (ghost) ignorieren die Regeln für anonyme Boxen. Sie landen nur dann in einer
  // anonymen Box, wenn danach noch Inline-Inhalt in dieselbe Box kommt.
  let pending: BoxItem[] = [];
  for (const it of items) {
    if (it.level === 'ghost') {
      pending.push(it);
    } else if (it.level === 'inline') {
      if (!run) {
        out.push(...pending);
        pending = [];
        run = {
          kind: 'anon',
          label: 'anonyme Block-Box',
          detail: 'abgeleitet, für DOM-APIs unsichtbar',
          level: 'block',
          children: [],
        };
        out.push(run);
      }
      run.children.push(...pending, it);
      pending = [];
    } else {
      out.push(...pending);
      pending = [];
      run = null;
      out.push(it);
    }
  }
  out.push(...pending);
  return out;
}

/** Hat ein Vorfahr display: none? */
function noneAncestor(el: Element, win: Window): Element | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (win.getComputedStyle(p).display === 'none') return p;
  }
  return null;
}

function cv(el: Element, opts?: CheckVisibilityOptions): string {
  if (typeof el.checkVisibility !== 'function') return 'nicht unterstützt';
  return String(el.checkVisibility(opts));
}

function measure(doc: Document): Measured | null {
  const win = doc.defaultView;
  const card = doc.querySelector('.card');
  const title = doc.querySelector('.title');
  const box = doc.querySelector('.box');
  const price = doc.querySelector('.price');
  const tag = doc.querySelector('.tag');
  const note = doc.querySelector('.note');
  const li = doc.querySelector('li');
  if (!win || !card || !title || !box || !price || !tag || !note || !li) return null;

  const ws = { n: 0 };
  const htmlItem = domTree(doc.documentElement, ws);

  const elRow = (key: string, el: Element): Row => {
    const cs = win.getComputedStyle(el);
    const rects = el.getClientRects().length;
    const anc = noneAncestor(el, win);
    let boxText: string;
    let a11y: string;
    if (cs.display === 'none') {
      boxText = el.hasAttribute('hidden') ? 'keine (Attribut hidden → display: none)' : 'keine (display: none)';
      a11y = 'ausgeschlossen (WAI-ARIA 1.2, 7.1)';
    } else if (anc) {
      boxText = `keine: Vorfahr ${elLabel(anc)} hat display: none`;
      a11y = 'ausgeschlossen (WAI-ARIA 1.2, 7.1)';
    } else if (cs.display === 'contents') {
      boxText = 'keine eigene, Kinder haben Boxen';
      a11y = 'laut Spezifikation nicht ausgeschlossen. CSS Display 3 warnt: Browser setzen das nicht überall richtig um';
    } else if (cs.visibility !== 'visible') {
      boxText = 'ja, aber unsichtbar (Platz bleibt)';
      a11y = 'ausgeschlossen (WAI-ARIA 1.2, 7.1)';
    } else if (cs.opacity === '0') {
      boxText = 'ja, durchsichtig (Platz bleibt)';
      a11y = 'nicht ausgeschlossen (opacity entfernt laut MDN nichts)';
    } else {
      boxText = 'ja';
      a11y = 'nicht ausgeschlossen';
    }
    return {
      key,
      part: `<${elLabel(el)}>`,
      measured: [
        `display: ${cs.display}`,
        `getClientRects(): ${rects}`,
        `checkVisibility(): ${cv(el)}`,
        `… mit Optionen: ${cv(el, { opacityProperty: true, visibilityProperty: true })}`,
      ],
      box: boxText,
      a11y,
    };
  };

  const rows: Row[] = [elRow('card', card), elRow('title', title)];

  // ::before
  const bcs = win.getComputedStyle(title, '::before');
  const beforeOn = bcs.content !== 'none' && bcs.content !== 'normal';
  const beforeWidth = beforeOn ? beforeWidthOf(title, win) : null;
  rows.push({
    key: 'before',
    part: 'h2.title::before',
    measured: [`content: ${bcs.content}`, `display: ${bcs.display}`],
    box: beforeOn
      ? `ja, ohne DOM-Knoten${beforeWidth !== null ? ` (≈ ${beforeWidth} px, abgeleitet)` : ''}`
      : 'keine (content: none oder normal)',
    a11y: beforeOn ? 'generierter Inhalt: laut MDN nicht zuverlässig für Screenreader' : '–',
  });
  rows.push(elRow('box', box), elRow('price', price), elRow('tag', tag));

  // Loser Text
  let looseLine: string | null = null;
  const looseNode = Array.from(card.childNodes).find(
    (n) => n.nodeType === Node.TEXT_NODE && /Lieferung/.test(n.textContent ?? ''),
  );
  if (looseNode) {
    const range = doc.createRange();
    range.selectNodeContents(looseNode);
    const rects = range.getClientRects();
    const tr = rects[0];
    const tagR = tag.getClientRects()[0];
    if (tr) {
      looseLine = tagR && Math.abs(tagR.top - tr.top) < 2 ? 'dieselbe Zeile wie span.tag' : 'eigene Zeile';
    }
    const cardCs = win.getComputedStyle(card);
    const blockSibling = Array.from(card.children).some((c) => {
      const d = win.getComputedStyle(c).display;
      return d !== 'none' && d !== 'contents' && levelOf(d) === 'block';
    });
    rows.push({
      key: 'loose',
      part: 'Text „Lieferung morgen“',
      measured: [
        `Range.getClientRects(): ${rects.length}`,
        tr ? `oben: ${r1(tr.top)} px` : 'kein Rechteck',
      ],
      box:
        isBlockContainer(cardCs.display) && blockSibling
          ? 'Textsequenz in einer anonymen Block-Box (abgeleitet)'
          : 'Textsequenz in der Zeile des Elternelements (abgeleitet)',
      a11y: '–',
    });
  }

  rows.push(elRow('note', note), elRow('li', li));
  const lics = win.getComputedStyle(li);
  const markerOn = lics.display.includes('list-item') && lics.listStyleType !== 'none';
  rows.push({
    key: 'marker',
    part: 'li::marker',
    measured: [`display (li): ${lics.display}`, `list-style-type: ${lics.listStyleType}`],
    box: markerOn ? 'ja, abgeleitet aus display: list-item' : 'keine (li ist kein list-item)',
    a11y: '–',
  });

  const bcsBox = win.getComputedStyle(box);
  return {
    dom: htmlItem ? [htmlItem] : [],
    wsTexts: ws.n,
    sheets: readSheets(doc),
    box: boxOf(doc.documentElement, win),
    rows,
    boxWidth: bcsBox.width,
    boxHasBox: box.getClientRects().length > 0,
    priceDisplay: win.getComputedStyle(price).display,
    priceColor: win.getComputedStyle(price).color,
    beforeContent: bcs.content,
    beforeWidth,
    looseLine,
    headDisplay: win.getComputedStyle(doc.head).display,
    cvSupported: typeof box.checkVisibility === 'function',
  };
}

/** Fügt die Regel per insertRule() ein oder entfernt sie wieder. Idempotent, weil onRender oft läuft. */
function syncInsertedRule(doc: Document, on: boolean) {
  const style = doc.getElementById('pg-css');
  const sheet = style && style.localName === 'style' ? (style as HTMLStyleElement).sheet : null;
  if (!sheet) return;
  let idx = -1;
  Array.from(sheet.cssRules).forEach((r, i) => {
    if (inserted.has(r)) idx = i;
  });
  if (on && idx < 0) {
    const i = sheet.insertRule(INSERT_RULE, sheet.cssRules.length);
    inserted.add(sheet.cssRules[i]);
  } else if (!on && idx >= 0) {
    sheet.deleteRule(idx);
  }
}

/* ---------- Komponente ---------- */

export default function RenderTreePlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const html = buildHtml(s);
  const css = buildCss(s);

  const stateRef = useRef(s);
  stateRef.current = s;
  const docRef = useRef<Document | null>(null);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    syncInsertedRule(doc, stateRef.current.insert);
    setM(measure(doc));
  }, []);

  // insertRule ändert weder HTML noch CSS-Text. Deshalb hier selbst neu messen.
  useEffect(() => {
    const doc = docRef.current;
    if (!doc) return;
    syncInsertedRule(doc, s.insert);
    setM(measure(doc));
  }, [s.insert]);

  const expectedWidthPx = m ? m.boxHasBox : false;
  const widthIsPx = m ? /px$/.test(m.boxWidth) : false;
  const computed: ComputedValue[] = m
    ? [
        {
          label: 'getComputedStyle(box).width',
          value: m.boxWidth,
          hint:
            expectedWidthPx === widthIsPx
              ? m.boxHasBox
                ? 'Box vorhanden: aufgelöster Wert = used value in px'
                : 'keine Box: aufgelöster Wert = computed value (60%)'
              : 'Achtung: weicht von CSSOM, Kapitel 9 ab',
        },
        {
          label: 'getComputedStyle(price).display',
          value: m.priceDisplay,
          hint: s.box === 'none' ? 'computed value bleibt block, obwohl price keine Box hat' : 'computed value',
        },
        {
          label: "getComputedStyle(title, '::before').content",
          value: m.beforeContent,
          hint: m.beforeWidth !== null ? `Breite abgeleitet: ≈ ${m.beforeWidth} px` : 'kein ::before, keine Box',
        },
        {
          label: 'getComputedStyle(head).display',
          value: m.headDisplay,
          hint: 'aus dem User-Agent-Stylesheet',
        },
        {
          label: 'document.styleSheets.length',
          value: String(m.sheets.length),
          hint: 'Grundstil der Vorschau + dein CSS. Das UA-Stylesheet zählt nicht mit.',
        },
        {
          label: 'getComputedStyle(price).color',
          value: m.priceColor,
          hint: s.insert ? 'live aktualisiert nach insertRule()' : 'Standardfarbe der Vorschau',
        },
        ...(m.looseLine
          ? [{ label: '„Lieferung morgen“ steht in', value: m.looseLine, hint: 'gemessen mit Range.getClientRects()' }]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Drei Bäume nebeneinander"
      task={
        <p>
          Die Vorschau enthält ein kleines, festes Dokument. Ändere mit den Reglern CSS und Attribute. Darunter liest die
          Seite den <strong>DOM</strong> und das <strong>CSSOM</strong> aus der Vorschau aus und leitet aus Messungen
          den <strong>Box-Baum</strong> ab. Probier zuerst <code>display: contents</code> an der gestrichelten Box.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented label=".box { display }" value={s.box} options={BOX_OPTIONS} onChange={set('box')} />
          <Select label=".note verstecken mit" value={s.note} options={NOTE_OPTIONS} onChange={set('note')} />
          <Toggle
            label=".title::before mit content"
            hint='content: "Tipp: "'
            checked={s.before}
            onChange={set('before')}
          />
          <Toggle
            label="Loser Text in .card"
            hint="„Lieferung morgen“ direkt neben Blöcken"
            checked={s.loose}
            onChange={set('loose')}
          />
          <Toggle
            label="li als list-item"
            hint="aus: li { display: block }"
            checked={s.marker}
            onChange={set('marker')}
          />
          <Toggle
            label="Regel per insertRule() einfügen"
            hint={INSERT_RULE}
            checked={s.insert}
            onChange={set('insert')}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Dokument für DOM, CSSOM und Box-Baum" html={html} css={css} minHeight={200} onRender={onRender} />}
      aside={m ? <Trees m={m} /> : <p className="rt-small">Wird gemessen, sobald die Vorschau geladen ist.</p>}
      computed={computed}
      result={<Explanation s={s} m={m} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Gemessen in deinem Browser: DOM (Knoten der Vorschau), CSSOM (<code>document.styleSheets</code> und{' '}
          <code>cssRules</code>), <code>getComputedStyle</code>, <code>getClientRects</code>,{' '}
          <code>getBoundingClientRect</code>, <code>checkVisibility()</code> (ohne und mit den Optionen{' '}<code>opacityProperty</code> und <code>visibilityProperty</code>) und Text-Rechtecke über{' '}
          <code>Range.getClientRects()</code>. <strong>Abgeleitet</strong> sind: der Box-Baum als Ganzes, anonyme Boxen
          (keine DOM-API zeigt sie), die <code>::marker</code>-Box und die Breite von <code>::before</code> (Textanfang
          minus Inhaltskante). Reiner Leerraum zwischen Blöcken ist ausgeblendet. Die Spalte „Accessibility Tree“ ist
          vereinfacht aus WAI-ARIA 1.2 (Abschnitt 7.1) und MDN abgeleitet. Eine Webseite kann den echten Baum nicht
          auslesen.
        </>
      }
    />
  );
}

/* ---------- Darstellung ---------- */

function Trees({ m }: { m: Measured }) {
  return (
    <div className="rt-wrap">
      <div className="rt-trees">
        <section className="rt-pane" aria-labelledby="rt-dom-h">
          <h4 id="rt-dom-h" className="rt-pane-title">
            DOM <span className="rt-kind">gemessen</span>
          </h4>
          <div className="rt-tree" tabIndex={0} role="region" aria-label="DOM-Baum der Vorschau">
            <ul>
              {m.dom.map((d, i) => (
                <DomLi key={i} d={d} />
              ))}
            </ul>
          </div>
          <p className="rt-small">{m.wsTexts} Textknoten aus reinem Leerraum ausgeblendet.</p>
        </section>

        <section className="rt-pane" aria-labelledby="rt-cssom-h">
          <h4 id="rt-cssom-h" className="rt-pane-title">
            CSSOM <span className="rt-kind">gemessen</span>
          </h4>
          <div className="rt-tree" tabIndex={0} role="region" aria-label="CSSOM: Stylesheets und Regeln">
            <ul>
              {m.sheets.map((sh, i) => (
                <li key={i}>
                  <span className="rt-meta">styleSheets[{i}]</span> <span className="rt-attr">{sh.owner}</span>
                  <ul>
                    {sh.owner.includes('pg-css') ? (
                      sh.rules.map((r, j) => (
                        <li key={j} className={r.inserted ? 'rt-new' : undefined}>
                          <span className="rt-tag">{r.selector}</span>
                          {r.inserted && <span className="rt-note"> per insertRule()</span>}
                          <ul>
                            {r.decls.map((d) => (
                              <li key={d}>
                                <span className="rt-str">{d}</span>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))
                    ) : (
                      <li>
                        <span className="rt-meta">Grundstil der Vorschau: </span>
                        {sh.rules.map((r) => r.selector).join(', ')}
                      </li>
                    )}
                  </ul>
                  {sh.owner.includes('pg-css') && sh.rules.some((r) => r.inserted) && (
                    <p className="rt-small">
                      Text des &lt;style&gt;-Elements enthält die Regel: {sh.textHasInserted ? 'ja' : 'nein'}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <p className="rt-small">Das User-Agent-Stylesheet gehört zur Kaskade, steht aber nicht in styleSheets.</p>
        </section>

        <section className="rt-pane rt-pane--wide" aria-labelledby="rt-box-h">
          <h4 id="rt-box-h" className="rt-pane-title">
            Box-Baum <span className="rt-kind rt-kind--derived">abgeleitet</span>
          </h4>
          <div className="rt-tree" tabIndex={0} role="region" aria-label="Box-Baum, aus Messungen abgeleitet">
            <ul>
              <BoxLi b={m.box} />
            </ul>
          </div>
          <p className="rt-small">
            Durchgestrichen: Element im DOM ohne eigene Box. Kursiv: Box ohne eigenes Element.
          </p>
        </section>
      </div>

      <div className="rt-table-wrap" tabIndex={0} role="region" aria-label="Messwerte pro Teil des Dokuments">
        <table className="rt-table">
          <caption>Pro Teil: was der Browser meldet und was daraus folgt</caption>
          <thead>
            <tr>
              <th scope="col">Teil</th>
              <th scope="col">gemessen</th>
              <th scope="col">Box (abgeleitet)</th>
              <th scope="col">Accessibility Tree (vereinfacht)</th>
            </tr>
          </thead>
          <tbody>
            {m.rows.map((r) => (
              <tr key={r.key} data-row={r.key}>
                <th scope="row">
                  <code>{r.part}</code>
                </th>
                <td>
                  {r.measured.map((x) => (
                    <span key={x} className="rt-line">
                      {x}
                    </span>
                  ))}
                </td>
                <td data-col="box">{r.box}</td>
                <td>{r.a11y}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!m.cvSupported && (
        <p className="rt-small">Dein Browser kennt checkVisibility() nicht. Die übrigen Werte stimmen trotzdem.</p>
      )}
    </div>
  );
}

function DomLi({ d }: { d: DomItem }) {
  if (d.text !== undefined) {
    return (
      <li>
        <span className="rt-meta">#text</span> <span className="rt-str">„{d.text}“</span>
      </li>
    );
  }
  return (
    <li>
      <span className="rt-tag">{d.label}</span>
      {d.attrs && <span className="rt-attr"> {d.attrs}</span>}
      {d.children.length > 0 && (
        <ul>
          {d.children.map((c, i) => (
            <DomLi key={i} d={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

function BoxLi({ b }: { b: BoxItem }) {
  const cls = `rt-b rt-b--${b.kind}`;
  return (
    <li className={cls}>
      {b.kind === 'ghost' ? (
        <span className="rt-ghost">
          <s>{b.label}</s>
        </span>
      ) : b.kind === 'anon' || b.kind === 'pseudo' ? (
        <em className="rt-tag">{b.label}</em>
      ) : b.kind === 'text' ? (
        <span className="rt-str">{b.label}</span>
      ) : (
        <span className="rt-tag">{b.label}</span>
      )}
      <span className="rt-detail"> {b.detail}</span>
      {b.children.length > 0 && (
        <ul>
          {b.children.map((c, i) => (
            <BoxLi key={i} b={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Explanation({ s, m }: { s: State; m: Measured | null }): ReactNode {
  const p: ReactNode[] = [];
  if (s.box === 'block') {
    p.push(
      <p key="box">
        <code>.box</code> ist ein Block mit <code>p</code> (Block) und <code>span</code> (Inline) als Kindern. Weil ein
        Block-Container nur Block- oder nur Inline-Kinder haben darf, packt der Browser das <code>span</code> in eine{' '}
        <strong>anonyme Block-Box</strong>. Kein Selektor und keine DOM-API erreicht sie, deshalb ist sie im Box-Baum nur
        abgeleitet. Mehr dazu in <Link href="/css/normal-flow/">Normal Flow</Link>.
      </p>,
    );
  } else if (s.box === 'contents') {
    p.push(
      <p key="box">
        <code>display: contents</code>: <code>.box</code> bleibt im DOM und im CSSOM, hat aber keine eigene Box mehr.
        Rahmen, Breite und Padding verschwinden. Seine Kinder werden im Box-Baum direkt Kinder von <code>.card</code>.
        {s.loose && m?.looseLine === 'dieselbe Zeile wie span.tag'
          ? ' Gemessen: „neu“ und „Lieferung morgen“ stehen jetzt in derselben Zeile. Beide sind Inline-Inhalt und landen in derselben anonymen Block-Box.'
          : ''}
      </p>,
    );
  } else {
    p.push(
      <p key="box">
        <code>display: none</code>: <code>.box</code> und alle Nachfahren erzeugen keine Box. Im DOM sind sie weiter da,
        und <code>getComputedStyle(price).display</code> meldet trotzdem <code>block</code>. Der berechnete Wert bleibt,
        es gibt nur nichts, worauf er wirken kann. <code>getClientRects()</code> ist leer, <code>checkVisibility()</code>{' '}
        ist <code>false</code>.
      </p>,
    );
  }
  if (m && s.box !== 'block') {
    p.push(
      <p key="width">
        Achte auf <code>width</code>: Ohne Box liefert <code>getComputedStyle</code> <code>{m.boxWidth}</code>, mit Box
        einen Pixelwert. Laut CSSOM ist der aufgelöste Wert von <code>width</code> nur dann der used value, wenn{' '}
        <code>display</code> nicht <code>none</code> oder <code>contents</code> ist. Sonst ist es der computed value.
      </p>,
    );
  }
  switch (s.note) {
    case 'visibility':
      p.push(
        <p key="note">
          <code>.note</code> mit <code>visibility: hidden</code> hat eine Box und nimmt Platz ein. Sie wird nur nicht
          gemalt. <code>checkVisibility()</code> ohne Optionen sagt deshalb <code>true</code>, erst mit{' '}
          <code>visibilityProperty: true</code> <code>false</code>. Laut WAI-ARIA 1.2 gehört das Element nicht in den
          Accessibility Tree.
        </p>,
      );
      break;
    case 'opacity':
      p.push(
        <p key="note">
          <code>.note</code> mit <code>opacity: 0</code> hat eine Box, nimmt Platz ein und bleibt im Accessibility Tree.
          Nur <code>checkVisibility({'{'} opacityProperty: true {'}'})</code> meldet <code>false</code>.
        </p>,
      );
      break;
    case 'hidden-attr':
      p.push(
        <p key="note">
          Das Attribut <code>hidden</code> steht nur im DOM. Im CSSOM-Panel findest du keine Regel dafür, trotzdem ist{' '}
          <code>display</code> <code>none</code>: Die Regel kommt aus dem User-Agent-Stylesheet, das{' '}
          <code>document.styleSheets</code> nicht enthält. Mehr in{' '}
          <Link href="/css/verstecken/">display: none, visibility und opacity</Link>.
        </p>,
      );
      break;
  }
  if (s.before) {
    p.push(
      <p key="before">
        <code>.title::before</code> hat <code>content</code> und erzeugt damit eine Inline-Box vor dem Text. Im DOM gibt
        es dafür keinen Knoten. Messen kannst du nur indirekt: <code>getComputedStyle(title, &apos;::before&apos;)</code>{' '}
        für die Werte, die Breite über die Position des Textes.
      </p>,
    );
  } else {
    p.push(
      <p key="before">
        Die Regel <code>.title::before</code> fehlt. Ohne <code>content</code> (oder mit <code>none</code> bzw.{' '}
        <code>normal</code>) erzeugt das Pseudo-Element keine Box.
      </p>,
    );
  }
  if (!s.marker) {
    p.push(
      <p key="marker">
        Mit <code>li {'{'} display: block {'}'}</code> ist das <code>li</code> kein <code>list-item</code> mehr. Der
        Aufzählungspunkt (<code>::marker</code>) verschwindet, obwohl <code>list-style-type</code> noch{' '}
        <code>disc</code> ist.
      </p>,
    );
  }
  if (s.insert) {
    p.push(
      <p key="insert">
        <code>insertRule()</code> hat eine Regel ins CSSOM geschrieben. Der Text im <code>&lt;style&gt;</code> ist
        unverändert, trotzdem ist der Preis jetzt rot. <code>getComputedStyle</code> liefert ein live aktualisiertes
        Objekt. Ein neuer Aufruf zeigt sofort die neue Farbe.
      </p>,
    );
  }
  return <>{p}</>;
}
