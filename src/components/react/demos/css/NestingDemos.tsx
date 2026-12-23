'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { compareSpec, formatSpec, specificity } from './specificity';

// Vier kleine Demos zur Lektion „CSS Nesting“. Farben, Treffer und Regeln kommen aus dem Browser
// (getComputedStyle und cssRules). Die Sass-Ausgabe ist von Hand geschrieben, kein Sass-Compiler.

/** Verschachtelte Regeln einer Regel. Ältere Browser kennen cssRules dort nicht. */
const innerRules = (r: CSSRule | undefined): CSSRule[] => Array.from((r as CSSGroupingRule | undefined)?.cssRules ?? []);

/** Letzte Regel im Stylesheet der Vorschau. Davor steht nur das Aussehen der Demo. */
function lastRule(doc: Document): CSSRule | undefined {
  const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
  return sheet ? Array.from(sheet.cssRules).at(-1) : undefined;
}

const COLOR_NAMES: Record<string, string> = {
  'rgb(0, 0, 255)': 'Blau',
  'rgb(255, 0, 0)': 'Rot',
  'rgb(0, 128, 0)': 'Grün',
};
const colorName = (rgb: string) => COLOR_NAMES[rgb] ?? rgb;

/* ---------- 1. Wen trifft die innere Regel? ---------- */

const INNER = ['p', '> .meta', '+ .card', '&.featured', '& .featured', '&__title'] as const;
type Inner = (typeof INNER)[number];

const INNER_WHY: Record<Inner, ReactNode> = {
  p: 'Ohne & meint der Selektor jedes p, das irgendwo in der Karte liegt.',
  '> .meta': 'Nur das direkte Kind. Das andere .meta steckt in einer section.',
  '+ .card': 'Die Karte, die direkt neben einer Karte steht.',
  '&.featured': 'Ohne Leerzeichen: dieselbe Karte, wenn sie auch .featured hat.',
  '& .featured': 'Mit Leerzeichen: ein Element in der Karte, das .featured hat.',
  '&__title': 'Kein gültiger Selektor. Der Browser wirft die Regel ohne Meldung weg.',
};

const AMP_VISUAL = `body { padding: 10px; }
[data-n] { margin: 4px 0 0; padding: 1px 8px; border: 2px dashed #8a7d92; border-radius: 6px; background: #fff; font: 13px/1.4 ui-monospace, monospace; }
body > [data-n]:first-child { margin: 0; }`;
const AMP_HTML = `<article class="card featured" data-n="erste Karte">.card.featured<h3 class="card__title" data-n=".card__title">h3.card__title</h3><p class="featured" data-n="p.featured">p.featured</p><div class="meta" data-n=".meta">.meta</div><section data-n="section">section<div class="meta" data-n=".meta in section">.meta</div></section></article><article class="card" data-n="zweite Karte">.card</article>`;
const AMP_SHOWN = `<article class="card featured">
  <h3 class="card__title">…</h3>
  <p class="featured">…</p>
  <div class="meta">…</div>
  <section><div class="meta">…</div></section>
</article>
<article class="card">…</article>`;

export function NestingAmpDemo() {
  const [inner, setInner] = useState<Inner>('p');
  const [m, setM] = useState<{ selector: string | null; hits: string[] } | null>(null);
  const css = `.card {
  ${inner} {
    background: pink;
    border-style: solid;
  }
}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const rule = innerRules(lastRule(doc))[0] as CSSStyleRule | undefined;
    setM({
      selector: rule?.selectorText ?? null,
      hits: Array.from(doc.querySelectorAll('[data-n]'))
        .filter((el) => win.getComputedStyle(el).borderTopStyle === 'solid')
        .map((el) => el.getAttribute('data-n') ?? ''),
    });
  }, []);

  return (
    <MiniPlayground
      title="Wen trifft die innere Regel?"
      task="Sag vorher, was rosa wird und einen festen Rahmen bekommt."
      onReset={() => setInner('p')}
      controls={
        <Select
          label="Regel in .card { … }"
          value={inner}
          options={INNER.map((v) => ({ value: v, label: `${v} { … }` }))}
          onChange={setInner}
        />
      }
      result={INNER_WHY[inner]}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={AMP_SHOWN} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: zwei Karten mit Inhalt" html={AMP_HTML} css={`${AMP_VISUAL}\n${css}`} minHeight={200} onRender={onRender} />
      <Facts
        items={[
          { label: 'Im Browser steht', value: m ? m.selector ? <code>{m.selector}</code> : 'nichts' : '…' },
          { label: 'Getroffen', value: m ? m.hits.join(', ') || 'nichts' : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Blau oder rot? ---------- */

type Engine = 'browser' | 'sass';
const ENGINES = [
  { value: 'browser' as const, label: 'Browser' },
  { value: 'sass' as const, label: 'Sass' },
];

const PARENTS = ['.card', '.card, #intro', ':where(.card, #intro)'] as const;
type Parent = (typeof PARENTS)[number];

/** So schreibt Sass die Regel aus. Von Hand, nach den Regeln für Selektorlisten. */
const SASS_OUT: Record<Parent, { list: string; hit: string }> = {
  '.card': { list: '.card .title', hit: '.card .title' },
  '.card, #intro': { list: '.card .title, #intro .title', hit: '.card .title' },
  ':where(.card, #intro)': { list: ':where(.card, #intro) .title', hit: ':where(.card, #intro) .title' },
};

const SPEC_HTML = `<div class="card box">
  <h2 class="title">Blau oder rot?</h2>
</div>`;
const RED_SEL = '.box .title';

export function NestingSpecificityDemo() {
  const [parent, setParent] = useState<Parent>('.card, #intro');
  const [engine, setEngine] = useState<Engine>('browser');
  const [color, setColor] = useState<string | null>(null);

  const blueSel = engine === 'browser' ? `:is(${parent}) .title` : SASS_OUT[parent].hit;
  const blue = specificity(blueSel);
  const red = specificity(RED_SEL);
  const cmp = compareSpec(blue, red);
  const redRule = `/* steht später */\n${RED_SEL} {\n  color: red;\n}`;
  const source = `${parent} {\n  & .title {\n    color: blue;\n  }\n}`;
  const flat = `${SASS_OUT[parent].list.replace(/, (?=#intro \.)/, ',\n')} {\n  color: blue;\n}`;
  const css = `${engine === 'browser' ? source : flat}\n\n${redRule}`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.title');
    if (el && doc.defaultView) setColor(doc.defaultView.getComputedStyle(el).color);
  }, []);

  return (
    <MiniPlayground
      title="Blau oder rot?"
      task="Blau steht verschachtelt, Rot kommt später im CSS. Ändere die Elternliste und vergleiche mit Sass."
      onReset={() => {
        setParent('.card, #intro');
        setEngine('browser');
      }}
      controls={
        <>
          <Select label="Elternliste der blauen Regel" value={parent} options={PARENTS.map((v) => ({ value: v, label: v }))} onChange={setParent} />
          <Segmented label="Aufgelöst von" value={engine} options={ENGINES} onChange={setEngine} />
        </>
      }
      result={
        cmp > 0
          ? 'Blau ist stärker. Die ID zählt mit, obwohl es auf der Seite kein #intro gibt.'
          : cmp === 0
            ? 'Beide Regeln sind gleich stark. Also gewinnt die spätere, Rot.'
            : 'Mit :where() zählt die Liste nichts. Rot ist stärker.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} label={engine === 'browser' ? 'CSS mit Nesting' : 'So schreibt Sass es aus'} />
              <MiniCode lang="html" code={SPEC_HTML} />
              {engine === 'sass' && <p>Die Sass-Ausgabe ist von Hand geschrieben. In der Vorschau läuft genau dieses CSS.</p>}
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Titel in einer Karte" html={SPEC_HTML} css={`h2 { margin: 0; }\n${css}`} minHeight={64} onRender={onRender} />
      <Facts
        items={[
          { label: <code>{blueSel}</code>, value: formatSpec(blue) },
          { label: <code>{RED_SEL}</code>, value: formatSpec(red) },
          { label: 'Farbe des Titels (gemessen)', value: color ? colorName(color) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Wo darf .dark liegen? ---------- */

type DarkPos = 'aussen' | 'dazwischen';
const DARK_HTML: Record<DarkPos, string> = {
  aussen: `<div class="dark">
  <div class="list">
    <p class="item">.item</p>
  </div>
</div>`,
  dazwischen: `<div class="list">
  <div class="dark">
    <p class="item">.item</p>
  </div>
</div>`,
};
const DARK_VISUAL = `body { padding: 10px; }
div, p { margin: 0; padding: 4px 10px 8px; border: 2px solid #8a7d92; border-radius: 6px; font: 13px/1.5 ui-monospace, monospace; }
.dark { background: #ece4f1; }
.dark::before { content: ".dark"; }
.list { background: #fff; }
.list::before { content: ".list"; }
p { padding: 2px 8px; background: #fff; font-size: 16px; font-weight: 700; }`;

export function NestingContextDemo() {
  const [pos, setPos] = useState<DarkPos>('aussen');
  const [engine, setEngine] = useState<Engine>('browser');
  const [hit, setHit] = useState<boolean | null>(null);
  const css =
    engine === 'browser'
      ? `.list .item {\n  .dark & {\n    color: blue;\n  }\n}`
      : `.dark .list .item {\n  color: blue;\n}`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.item');
    if (el && doc.defaultView) setHit(doc.defaultView.getComputedStyle(el).color === 'rgb(0, 0, 255)');
  }, []);

  return (
    <MiniPlayground
      title="Wo darf .dark liegen?"
      task="Setz .dark zwischen .list und .item. Wechsle dann zu Sass."
      onReset={() => {
        setPos('aussen');
        setEngine('browser');
      }}
      controls={
        <>
          <Segmented
            label=".dark liegt"
            value={pos}
            options={[
              { value: 'aussen', label: 'ganz außen' },
              { value: 'dazwischen', label: 'dazwischen' },
            ]}
            onChange={setPos}
          />
          <Segmented label="Aufgelöst von" value={engine} options={ENGINES} onChange={setEngine} />
        </>
      }
      result={
        engine === 'browser'
          ? pos === 'aussen'
            ? 'Der Text ist blau: .item liegt in .list, und darüber gibt es ein .dark.'
            : 'Immer noch blau. Dem Browser reicht irgendein .dark über .item.'
          : pos === 'aussen'
            ? 'Blau, denn .dark liegt außerhalb von .list.'
            : 'Nicht blau. Sass verlangt .dark außerhalb von .list.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} label={engine === 'browser' ? 'CSS mit Nesting' : 'So schreibt Sass es aus'} />
              <MiniCode lang="html" code={DARK_HTML[pos]} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: verschachtelte Elemente .dark, .list und .item" html={DARK_HTML[pos]} css={`${DARK_VISUAL}\n${css}`} minHeight={130} onRender={onRender} />
      <Facts
        items={[
          { label: 'Selektor', value: <code>{engine === 'browser' ? '.dark :is(.list .item)' : '.dark .list .item'}</code> },
          { label: 'Trifft .item (gemessen)', value: hit === null ? '…' : hit ? 'ja' : 'nein' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Reihenfolge ---------- */

type RedPos = 'vor' | 'nach';

export function NestingOrderDemo() {
  const [pos, setPos] = useState<RedPos>('nach');
  const [m, setM] = useState<{ color: string; own: string; inner: { head: string; text: string }[] } | null>(null);
  const css =
    pos === 'nach'
      ? `article {\n  color: green;\n  & { color: blue; }\n  color: red;\n}`
      : `article {\n  color: green;\n  color: red;\n  & { color: blue; }\n}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('article');
    const rule = lastRule(doc) as CSSStyleRule | undefined;
    if (!win || !el || !rule) return;
    setM({
      color: win.getComputedStyle(el).color,
      own: rule.style.cssText,
      inner: innerRules(rule).map((r) => {
        const s = r as Partial<CSSStyleRule>;
        return { head: s.selectorText ?? 'CSSNestedDeclarations', text: s.style?.cssText ?? '' };
      }),
    });
  }, []);

  const red = m?.color === 'rgb(255, 0, 0)';
  return (
    <MiniPlayground
      title="Wer steht zuletzt?"
      task="Schieb color: red vor die innere Regel. Welche Farbe bleibt?"
      onReset={() => setPos('nach')}
      controls={
        <Segmented
          label="color: red steht"
          value={pos}
          options={[
            { value: 'vor', label: 'vor & { }' },
            { value: 'nach', label: 'nach & { }' },
          ]}
          onChange={setPos}
        />
      }
      result={
        pos === 'vor'
          ? 'Der Text ist blau. Die innere Regel zählt als später, auch in alten Browsern.'
          : m && !red
            ? 'Dein Browser zieht color: red noch nach oben. Darum gewinnt Blau.'
            : 'Der Text ist rot. Die Angabe bleibt hinter der inneren Regel stehen und kommt zuletzt.'
      }
      details={[
        {
          label: 'Was im Browser steht',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: <code>article</code>, value: m.own },
                  ...m.inner.map((r) => ({ label: <code>{r.head}</code>, value: r.text })),
                ]}
              />
              <p>
                Gelesen aus <code>cssRules</code>, in dieser Reihenfolge.
              </p>
            </>
          ) : null,
        },
      ]}
    >
      <MiniCode lang="css" code={css} />
      <LivePreview title="Vorschau: Text im article" html="<article>Welche Farbe habe ich?</article>" css={`article { font-size: 20px; font-weight: 700; }\n${css}`} minHeight={62} onRender={onRender} />
    </MiniPlayground>
  );
}
