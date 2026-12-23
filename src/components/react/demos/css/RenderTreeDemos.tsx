'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/render-tree.css';

// Vier kleine Demos zur Lektion „Render Tree“. Der Box-Baum lässt sich in keinem Browser direkt auslesen.
// Er ist hier aus getComputedStyle und dem DOM der Vorschau abgeleitet.

interface BoxItem {
  kind: 'el' | 'pseudo' | 'anon' | 'text' | 'ghost';
  label: string;
  detail: string;
  level: 'block' | 'inline' | 'ghost' | 'marker';
  children: BoxItem[];
}

const r1 = (n: number) => Math.round(n * 10) / 10;

// Die Knoten stammen aus dem Fenster des iframes. instanceof mit den Klassen der Lern-Seite schlägt deshalb fehl.
const isElement = (n: Node): n is Element => n.nodeType === Node.ELEMENT_NODE;

function elLabel(el: Element): string {
  const cls = el.getAttribute('class');
  return `${el.localName}${cls ? '.' + cls.trim().split(/\s+/).join('.') : ''}`;
}

function collapse(t: string): string {
  return t.replace(/\s+/g, ' ').trim();
}

function levelOf(display: string): 'block' | 'inline' {
  return display.startsWith('inline') || display === 'ruby' ? 'inline' : 'block';
}

/** Block-Container im Sinne von CSS 2.2: block, flow-root, list-item, inline-block (nicht flex/grid) */
function isBlockContainer(display: string): boolean {
  return ['block', 'flow-root', 'list-item', 'inline-block', 'block flow', 'block flow-root'].includes(display);
}

function pseudoItem(el: Element, which: '::before' | '::after', win: Window): BoxItem | null {
  const ps = win.getComputedStyle(el, which);
  if (ps.content === 'none' || ps.content === 'normal') return null;
  return {
    kind: 'pseudo',
    label: `${which} ${ps.content}`,
    detail: 'kein Element',
    level: levelOf(ps.display),
    children: [],
  };
}

function boxOf(el: Element, win: Window): BoxItem {
  const cs = win.getComputedStyle(el);
  return { kind: 'el', label: elLabel(el), detail: '', level: levelOf(cs.display), children: childrenOf(el, win, cs) };
}

/** Sammelt die Box-Kinder eines Elements. display: contents reicht seine Kinder und Pseudo-Elemente nach oben durch. */
function collectInto(el: Element, win: Window, items: BoxItem[]) {
  const before = pseudoItem(el, '::before', win);
  if (before) items.push(before);
  el.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const t = collapse(child.textContent ?? '');
      if (!t) return; // reiner Leerraum zwischen Blöcken: wird nicht dargestellt
      items.push({
        kind: 'text',
        label: `„${t}“`,
        detail: '',
        level: 'inline',
        children: [],
      });
      return;
    }
    if (!isElement(child)) return;
    const ccs = win.getComputedStyle(child);
    if (ccs.display === 'none') {
      items.push({
        kind: 'ghost',
        label: elLabel(child),
        detail: 'keine Box, Kinder auch nicht',
        level: 'ghost',
        children: [],
      });
      return;
    }
    if (ccs.display === 'contents') {
      items.push({
        kind: 'ghost',
        label: elLabel(child),
        detail: 'keine Box, Kinder rücken hoch',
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
      detail: 'kein Element',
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
          detail: '',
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

/* ---------- Gemeinsame Teile ---------- */

function BoxTree({ box, label }: { box: BoxItem | null; label: string }) {
  if (!box) return <p className="rt-small">Wird gemessen, sobald die Vorschau geladen ist.</p>;
  return (
    <div className="rt-tree" role="group" aria-label={label}>
      <ul>
        <BoxLi b={box} />
      </ul>
    </div>
  );
}

function BoxLi({ b }: { b: BoxItem }) {
  return (
    <li className={`rt-b rt-b--${b.kind}`}>
      {b.kind === 'ghost' ? (
        <s className="rt-ghost">{b.label}</s>
      ) : b.kind === 'anon' || b.kind === 'pseudo' ? (
        <em className="rt-tag">{b.label}</em>
      ) : (
        <span className={b.kind === 'text' ? 'rt-str' : 'rt-tag'}>{b.label}</span>
      )}
      {b.detail && <span className="rt-detail"> {b.detail}</span>}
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

const TREE_NOTE = (
  <p className="rt-small">
    Durchgestrichen: ohne Box. Kursiv: Box ohne Element. Abgeleitet aus DOM und berechneten Stilen.
  </p>
);

/* ---------- 1. Wer bekommt eine Box? ---------- */

type BoxDisplay = 'block' | 'contents' | 'none';
const BOX_OPTIONS = [
  { value: 'block' as const, label: 'block' },
  { value: 'contents' as const, label: 'contents' },
  { value: 'none' as const, label: 'none' },
];

const BOX_RESULT: Record<BoxDisplay, ReactNode> = {
  block: (
    <>
      <code>.box</code> hat eine Box. Du siehst ihren gestrichelten Rahmen.
    </>
  ),
  contents: (
    <>
      Nur die Box von <code>.box</code> fehlt. Rahmen und Breite sind weg, die Kinder bleiben.
    </>
  ),
  none: (
    <>
      <code>.box</code> und alles darin hat keine Box. Im DOM steht es trotzdem noch.
    </>
  ),
};

export function RenderTreeBoxDemo() {
  const [display, setDisplay] = useState<BoxDisplay>('block');
  const [loose, setLoose] = useState(false);
  const [view, setView] = useState<'bild' | 'baum'>('bild');
  const [m, setM] = useState<{ tree: BoxItem; width: string; rects: number; priceDisplay: string; priceRects: number } | null>(null);

  const html = `<article class="card">
  <div class="box">
    <p class="price">49 €</p>
    <span class="tag">neu</span>
  </div>${loose ? '\n  Lieferung morgen' : ''}
</article>`;
  const css = `.card {
  padding: 8px;
  border: 2px solid #5b4a63;
}

.box {
  display: ${display};
  width: 60%;
  padding: 4px 8px;
  border: 2px dashed #7a5aa6;
}

.price {
  margin: 0;
}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const card = doc.querySelector('.card');
    const box = doc.querySelector('.box');
    const price = doc.querySelector('.price');
    if (!win || !card || !box || !price) return;
    setM({
      tree: boxOf(card, win),
      width: win.getComputedStyle(box).width,
      rects: box.getClientRects().length,
      priceDisplay: win.getComputedStyle(price).display,
      priceRects: price.getClientRects().length,
    });
  }, []);

  return (
    <MiniPlayground
      title="Hat .box eine Box?"
      task="Sag vorher, was verschwindet. Schau dir danach den Render Tree an."
      onReset={() => {
        setDisplay('block');
        setLoose(false);
        setView('bild');
      }}
      controls={
        <>
          <Segmented label=".box { display }" value={display} options={BOX_OPTIONS} onChange={setDisplay} />
          <Toggle label="Loser Text „Lieferung morgen“" checked={loose} onChange={setLoose} />
        </>
      }
      result={BOX_RESULT[display]}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Breite von .box', value: m.width },
                  { label: 'Rechtecke von .box', value: m.rects },
                  { label: 'display von .price', value: m.priceDisplay },
                  { label: 'Rechtecke von .price', value: m.priceRects },
                ]}
              />
              <p>
                Breite und <code>display</code> kommen aus <code>getComputedStyle</code>, die Rechtecke aus{' '}
                <code>getClientRects().length</code>. Null Rechtecke heißt: keine Box.
              </p>
            </>
          ) : null,
        },
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={html} />
            </>
          ),
        },
      ]}
    >
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          { id: 'bild', label: 'Vorschau', content: <LivePreview title="Vorschau: Karte mit .box" html={html} css={css} minHeight={140} onRender={onRender} /> },
          {
            id: 'baum',
            label: 'Render Tree',
            content: (
              <>
                <BoxTree box={m?.tree ?? null} label="Render Tree der Karte" />
                {TREE_NOTE}
              </>
            ),
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Vier Arten, etwas zu verstecken ---------- */

type NoteHide = 'nichts' | 'none' | 'visibility' | 'opacity';
const HIDE_OPTIONS = [
  { value: 'nichts' as const, label: 'nichts (sichtbar)' },
  { value: 'none' as const, label: 'display: none' },
  { value: 'visibility' as const, label: 'visibility: hidden' },
  { value: 'opacity' as const, label: 'opacity: 0' },
];

const HIDE_RESULT: Record<NoteHide, ReactNode> = {
  nichts: 'Die Zeile ist zu sehen, hat eine Box und wird vorgelesen.',
  none: 'Keine Box, kein Platz: Die Zeile darunter rückt nach oben.',
  visibility: 'Die Box bleibt, es entsteht eine Lücke. Vorgelesen wird die Zeile nicht.',
  opacity: 'Auch hier bleibt eine Lücke. Screenreader lesen die Zeile aber weiter vor.',
};

export function RenderTreeHideDemo() {
  const [hide, setHide] = useState<NoteHide>('nichts');
  const [m, setM] = useState<{ box: boolean; height: number } | null>(null);
  const decl = HIDE_OPTIONS.find((o) => o.value === hide)?.label;
  const css = `p {
  margin: 0;
  padding: 4px 0;
}${
    hide === 'nichts'
      ? ''
      : `

.note {
  ${decl};
}`
  }`;
  const html = `<p>49 €</p>
<p class="note">inkl. MwSt.</p>
<p>Versand gratis</p>`;

  const onRender = useCallback((doc: Document) => {
    const note = doc.querySelector('.note');
    if (!note) return;
    setM({ box: note.getClientRects().length > 0, height: r1(note.getBoundingClientRect().height) });
  }, []);

  const read = hide === 'nichts' || hide === 'opacity';
  return (
    <MiniPlayground
      title="Unsichtbar ist nicht gleich weg"
      task="Versteck die mittlere Zeile und achte auf die Lücke."
      onReset={() => setHide('nichts')}
      controls={<Select label=".note verstecken mit" value={hide} options={HIDE_OPTIONS} onChange={setHide} />}
      result={HIDE_RESULT[hide]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: drei Zeilen, die mittlere lässt sich verstecken" html={html} css={css} minHeight={128} onRender={onRender} />
      <Facts
        items={[
          { label: 'Hat eine Box (gemessen)', value: m ? (m.box ? 'ja' : 'nein') : '…', tone: m ? (m.box ? 'good' : 'bad') : undefined },
          { label: 'Höhe (gemessen)', value: m ? `${m.height} px` : '…' },
          { label: 'Wird vorgelesen', value: read ? 'ja' : 'nein', tone: read ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Boxen ohne Element ---------- */

export function RenderTreePseudoDemo() {
  const [content, setContent] = useState(true);
  const [marker, setMarker] = useState(true);
  const [m, setM] = useState<{ tree: BoxItem; elements: number } | null>(null);
  const html = `<ul class="list">
  <li>Versand gratis</li>
</ul>`;
  const css = `li::before {
${content ? '  content: "Tipp: ";' : '  /* content fehlt */'}
  color: #c21366;
}${marker ? '' : '\n\nli {\n  display: block;\n}'}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const list = doc.querySelector('.list');
    if (!win || !list) return;
    setM({ tree: boxOf(list, win), elements: list.querySelectorAll('*').length });
  }, []);

  return (
    <MiniPlayground
      title="Boxen, zu denen kein Element gehört"
      task="Nimm erst content weg und dann den Listenpunkt."
      onReset={() => {
        setContent(true);
        setMarker(true);
      }}
      controls={
        <>
          <Toggle label="content bei ::before" checked={content} onChange={setContent} />
          <Toggle label="Listenpunkt (display: list-item)" checked={marker} onChange={setMarker} />
        </>
      }
      result={
        <>
          {content ? 'Mit' : 'Ohne'} <code>content</code> gibt es {content ? 'eine' : 'keine'} Box für <code>::before</code>. Im
          DOM steht in der Liste immer nur {m?.elements ?? 1} Element.
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Liste mit einem Eintrag" html={html} css={css} minHeight={80} onRender={onRender} />
      <BoxTree box={m?.tree ?? null} label="Render Tree der Liste" />
    </MiniPlayground>
  );
}

/* ---------- 4. insertRule ---------- */

const INSERT_RULE = '.price { color: crimson; }';
/** Merkt sich die eingefügten Regel-Objekte, damit wir sie wiederfinden und löschen können */
const inserted = new WeakSet<CSSRule>();

/** Fügt die Regel per insertRule() ein oder entfernt sie wieder. Idempotent, weil onRender oft läuft. */
function syncInsertedRule(doc: Document, on: boolean) {
  const style = doc.getElementById('pg-css');
  const sheet = style && style.localName === 'style' ? (style as HTMLStyleElement).sheet : null;
  if (!sheet) return null;
  const idx = Array.from(sheet.cssRules).findIndex((r) => inserted.has(r));
  if (on && idx < 0) {
    const i = sheet.insertRule(INSERT_RULE, sheet.cssRules.length);
    inserted.add(sheet.cssRules[i]);
  } else if (!on && idx >= 0) {
    sheet.deleteRule(idx);
  }
  return { rules: sheet.cssRules.length, inText: (style?.textContent ?? '').includes('crimson') };
}

const PRICE_CSS = `.price {
  margin: 0;
  font-weight: 700;
}`;

export function RenderTreeInsertRuleDemo() {
  const [on, setOn] = useState(false);
  const [m, setM] = useState<{ rules: number; inText: boolean; color: string } | null>(null);
  const docRef = useRef<Document | null>(null);
  const onRef = useRef(on);
  onRef.current = on;

  const measure = useCallback((doc: Document) => {
    docRef.current = doc;
    const r = syncInsertedRule(doc, onRef.current);
    const price = doc.querySelector('.price');
    const win = doc.defaultView;
    if (r && price && win) setM({ ...r, color: win.getComputedStyle(price).color });
  }, []);

  // insertRule ändert weder HTML noch CSS-Text. Deshalb hier selbst neu messen.
  useEffect(() => {
    if (docRef.current) measure(docRef.current);
  }, [on, measure]);

  return (
    <MiniPlayground
      title="Regel mit insertRule() einfügen"
      task="Füg die Regel ein. Wo taucht sie auf, wo nicht?"
      onReset={() => setOn(false)}
      controls={<Toggle label="Regel einfügen" hint={INSERT_RULE} checked={on} onChange={setOn} />}
      result={
        on
          ? 'Der Preis ist rot. Der Text im <style>-Element ist trotzdem der alte.'
          : 'Im Stylesheet steht eine Regel. Der Preis hat die normale Textfarbe.'
      }
      details={[{ label: 'Text im <style>', content: <MiniCode lang="css" code={PRICE_CSS} /> }]}
    >
      <LivePreview title="Vorschau: Preis" html={'<p class="price">49 €</p>'} css={PRICE_CSS} minHeight={56} onRender={measure} />
      <Facts
        items={[
          { label: 'Regeln in cssRules', value: m?.rules ?? '…' },
          { label: 'Berechnete Farbe', value: m?.color ?? '…' },
          { label: 'Neue Regel im Text von <style>', value: m ? (m.inText ? 'ja' : 'nein') : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
