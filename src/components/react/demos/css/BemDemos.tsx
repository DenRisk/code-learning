'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { compareSpec, formatSpec, specificity, type Spec } from './specificity';
import '../../../../styles/demos/stylesheets-strukturieren.css';

// Drei kleine Demos zur Lektion „Große Stylesheets strukturieren und BEM“.
// Farben und Größen misst der Browser. Wer gewinnt, rechnet specificity.ts aus Spezifität und Reihenfolge.

// Die Werte stehen so im CSS, wie getComputedStyle sie zurückgibt. Dann lassen sie sich direkt vergleichen.
const ACCENT = 'rgb(176, 18, 91)';
const TITLE = 'rgb(46, 26, 71)';
const TEXT = 'rgb(91, 74, 99)';
const NOTE_TEXT = 'rgb(168, 56, 11)';
const BTN_BG = 'rgb(29, 95, 184)';

const COLOR_NAMES: Record<string, string> = {
  [ACCENT]: 'magenta',
  [TITLE]: 'dunkelviolett',
  [TEXT]: 'grau',
  [NOTE_TEXT]: 'rotbraun',
};

interface Rule {
  file: string;
  sel: string;
  decls: [prop: string, value: string][];
  spec: Spec;
}

const rule = (file: string, sel: string, decls: [string, string][]): Rule => ({ file, sel, decls, spec: specificity(sel) });

function cssText(rules: Rule[]): string {
  return rules
    .map((r, i) => {
      const head = r.file !== rules[i - 1]?.file ? `/* ${r.file} */\n` : '';
      return `${head}${r.sel} { /* ${formatSpec(r.spec)} */\n${r.decls.map(([p, v]) => `  ${p}: ${v};`).join('\n')}\n}`;
    })
    .join('\n\n');
}

/** Regel, die eine Eigenschaft an einem Element gewinnt: höchste Spezifität, bei Gleichstand die spätere */
function winnerOf(el: Element, rules: Rule[], prop: string): Rule | null {
  let win: Rule | null = null;
  for (const r of rules) {
    if (!r.decls.some(([p]) => p === prop) || !el.matches(r.sel)) continue;
    if (!win || compareSpec(r.spec, win.spec) >= 0) win = r;
  }
  return win;
}

function Color({ value }: { value: string }) {
  return (
    <>
      <span className="sst-dot" style={{ background: value }} aria-hidden="true" />
      {COLOR_NAMES[value] ?? value}
    </>
  );
}

const CARD_BOX: [string, string][] = [
  ['padding', '10px 12px'],
  ['border', '2px solid rgb(230, 220, 234)'],
  ['border-radius', '12px'],
];

type Style = 'nested' | 'bem';
const STYLE_OPTIONS = [
  { value: 'nested' as const, label: 'verschachtelt' },
  { value: 'bem' as const, label: 'BEM' },
];

/* ---------- 1. Markup ändern ---------- */

const BUTTON: [string, string][] = [
  ['padding', '6px 12px'],
  ['border', '0'],
  ['border-radius', '8px'],
  ['font', 'inherit'],
  ['background-color', BTN_BG],
  ['color', 'rgb(255, 255, 255)'],
];
const TITLE_DECLS: [string, string][] = [
  ['margin', '0'],
  ['font-size', '22px'],
  ['color', ACCENT],
];
const HEAD: [string, string][] = [
  ['display', 'flex'],
  ['align-items', 'center'],
  ['justify-content', 'space-between'],
];
const FOOTER: [string, string][] = [['margin-top', '8px']];

const REFACTOR_RULES: Record<Style, Rule[]> = {
  nested: [
    rule('card.css', '.card', CARD_BOX),
    rule('card.css', '.card h2', TITLE_DECLS),
    rule('card.css', '.card .head', HEAD),
    rule('card.css', '.card .footer', FOOTER),
    rule('card.css', '.card .footer button', BUTTON),
  ],
  bem: [
    rule('card.css', '.card', CARD_BOX),
    rule('card.css', '.card__title', TITLE_DECLS),
    rule('card.css', '.card__head', HEAD),
    rule('card.css', '.card__footer', FOOTER),
    rule('card.css', '.card__button', BUTTON),
  ],
};
const REFACTOR_CSS: Record<Style, string> = { nested: cssText(REFACTOR_RULES.nested), bem: cssText(REFACTOR_RULES.bem) };

export function BemRefactorDemo() {
  const [style, setStyle] = useState<Style>('nested');
  const [h3, setH3] = useState(false);
  const [moved, setMoved] = useState(false);
  const [m, setM] = useState<{ title: boolean; button: boolean } | null>(null);

  const bem = style === 'bem';
  const tag = h3 ? 'h3' : 'h2';
  const title = `<${tag}${bem ? ' class="card__title"' : ''}>CSS-Kurs</${tag}>`;
  const button = `<button${bem ? ' class="card__button"' : ''} type="button">Ansehen</button>`;
  const cls = (name: string) => (bem ? `card__${name}` : name);
  const html = moved
    ? `<article class="card">
  <div class="${cls('head')}">
    ${title}
    ${button}
  </div>
</article>`
    : `<article class="card">
  ${title}
  <div class="${cls('footer')}">
    ${button}
  </div>
</article>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const t = doc.querySelector('h2, h3');
    const b = doc.querySelector('button');
    if (!win || !t || !b) return;
    const ts = win.getComputedStyle(t);
    setM({ title: ts.color === ACCENT && ts.fontSize === '22px', button: win.getComputedStyle(b).backgroundColor === BTN_BG });
  }, []);

  let result: ReactNode;
  if (bem) {
    result = 'Jedes Teil hat seine eigene Klasse. Welcher Tag es ist und wo es steht, spielt keine Rolle.';
  } else if (!h3 && !moved) {
    result = 'Alles sieht aus wie gedacht. Aber jede Regel hängt an der Struktur des Markups.';
  } else {
    result = (
      <>
        {h3 && (
          <>
            <code>.card h2</code> trifft kein <code>h3</code>.{' '}
          </>
        )}
        {moved && (
          <>
            <code>.card .footer button</code> sucht den Button im Footer.{' '}
          </>
        )}
        Am CSS hat niemand etwas geändert.
      </>
    );
  }

  const fact = (label: string, ok: boolean | undefined) => ({
    label,
    value: ok === undefined ? '…' : ok ? 'wie gedacht' : 'Regel greift nicht',
    tone: ok === undefined ? undefined : ok ? ('good' as const) : ('bad' as const),
  });

  return (
    <MiniPlayground
      title="Was hält eine Markup-Änderung aus?"
      task="Ändere nur das Markup. Wechsle dann zu BEM."
      onReset={() => {
        setStyle('nested');
        setH3(false);
        setMoved(false);
      }}
      controls={
        <>
          <Segmented label="Selektoren" value={style} options={STYLE_OPTIONS} onChange={setStyle} />
          <Toggle label="Titel wird h3 statt h2" checked={h3} onChange={setH3} />
          <Toggle label="Button wandert neben den Titel" checked={moved} onChange={setMoved} />
        </>
      }
      result={result}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={REFACTOR_CSS[style]} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit Titel und Button" html={html} css={REFACTOR_CSS[style]} minHeight={110} onRender={onRender} />
      <Facts items={[fact('Titel (gemessen)', m?.title), fact('Button (gemessen)', m?.button)]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Reihenfolge der Dateien ---------- */

type Last = 'card' | 'notice';
const LAST_OPTIONS = [
  { value: 'card' as const, label: 'card.css' },
  { value: 'notice' as const, label: 'notice.css' },
];

const NOTICE_BOX: [string, string][] = [
  ['margin-top', '8px'],
  ['padding', '6px 10px'],
  ['border-radius', '8px'],
  ['background', 'rgb(253, 243, 230)'],
];
const para = (color: string): [string, string][] => [
  ['margin', '0'],
  ['color', color],
];

function orderRules(style: Style, last: Last): Rule[] {
  const bem = style === 'bem';
  const card = [rule('card.css', '.card', CARD_BOX), rule('card.css', bem ? '.card__text' : '.card p', para(TEXT))];
  const notice = [rule('notice.css', '.notice', NOTICE_BOX), rule('notice.css', bem ? '.notice__text' : '.notice p', para(NOTE_TEXT))];
  return last === 'card' ? [...notice, ...card] : [...card, ...notice];
}

export function BemOrderDemo() {
  const [style, setStyle] = useState<Style>('nested');
  const [last, setLast] = useState<Last>('card');
  const [m, setM] = useState<{ color: string; sel: string } | null>(null);

  const bem = style === 'bem';
  const css = cssText(orderRules(style, last));
  const html = `<article class="card">
  <p${bem ? ' class="card__text"' : ''}>Sechs Lektionen</p>
  <aside class="notice">
    <p${bem ? ' class="notice__text"' : ''}>Neu: Lektion 3</p>
  </aside>
</article>`;

  const onRender = useCallback(
    (doc: Document) => {
      const p = doc.querySelector('.notice > p');
      const win = doc.defaultView;
      if (!p || !win) return;
      const w = winnerOf(p, orderRules(style, last), 'color');
      if (w) setM({ color: win.getComputedStyle(p).color, sel: w.sel });
    },
    [style, last],
  );

  return (
    <MiniPlayground
      title="Zwei Regeln, ein Absatz"
      task="Der Hinweis soll rotbraun sein."
      onReset={() => {
        setStyle('nested');
        setLast('card');
      }}
      controls={
        <>
          <Segmented label="Selektoren" value={style} options={STYLE_OPTIONS} onChange={setStyle} />
          <Segmented label="Diese Datei steht zuletzt" value={last} options={LAST_OPTIONS} onChange={setLast} />
        </>
      }
      result={
        bem ? (
          <>
            <code>.card__text</code> und <code>.notice__text</code> treffen verschiedene Elemente. Die Reihenfolge ist egal.
          </>
        ) : last === 'card' ? (
          <>
            <code>.card p</code> trifft auch den Absatz im Hinweis. Beide Regeln sind gleich stark, also gewinnt die spätere.
          </>
        ) : (
          'Die Farbe stimmt, aber nur durch Zufall: Sie hängt an der Reihenfolge der Importe.'
        )
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit einer Hinweis-Komponente" html={html} css={css} minHeight={110} onRender={onRender} />
      <Facts
        items={[
          {
            label: 'Farbe im Hinweis (gemessen)',
            value: m ? <Color value={m.color} /> : '…',
            tone: m ? (m.color === NOTE_TEXT ? 'good' : 'bad') : undefined,
          },
          {
            label: 'Gewinnt (berechnet)',
            value: m ? <code>{m.sel}</code> : '…',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Karte in der Karte ---------- */

type Leak = 'nested' | 'block' | 'element';
const FEATURED_SEL: Record<Leak, string> = {
  nested: '.card.featured h2',
  block: '.card--featured .card__title',
  element: '.card__title--featured',
};
const LEAK_OPTIONS = [
  { value: 'nested' as const, label: `verschachtelt: ${FEATURED_SEL.nested}` },
  { value: 'block' as const, label: `BEM: ${FEATURED_SEL.block}` },
  { value: 'element' as const, label: `BEM: ${FEATURED_SEL.element}` },
];

const LEAK_RESULT: Record<Leak, ReactNode> = {
  nested: 'Der Selektor trifft jedes h2 irgendwo in der hervorgehobenen Karte, auch das innere.',
  block: 'Auch das ist ein Nachfahren-Selektor. BEM erlaubt ihn, aber er leckt in die innere Karte.',
  element: 'Der Modifier steht direkt am äußeren Titel. Dafür schreibst du ihn an jedes Element, das sich ändern soll.',
};

function leakRules(kind: Leak): Rule[] {
  const bem = kind !== 'nested';
  return [
    rule('card.css', '.card', CARD_BOX),
    rule('card.css', bem ? '.card__title' : '.card h2', [
      ['margin', '0 0 6px'],
      ['font-size', '18px'],
      ['color', TITLE],
    ]),
    rule('card.css', bem ? '.card--featured' : '.card.featured', [['border-color', ACCENT]]),
    rule('card.css', FEATURED_SEL[kind], [['color', ACCENT]]),
  ];
}

export function BemNestedCardDemo() {
  const [kind, setKind] = useState<Leak>('nested');
  const [m, setM] = useState<{ outer: string; inner: string; hits: number } | null>(null);

  const bem = kind !== 'nested';
  const css = cssText(leakRules(kind));
  const outerCls = kind === 'nested' ? '' : ` class="card__title${kind === 'element' ? ' card__title--featured' : ''}"`;
  const html = `<article class="card ${bem ? 'card--featured' : 'featured'}">
  <h2${outerCls}>CSS-Kurs (hervorgehoben)</h2>
  <article class="card">
    <h2${bem ? ' class="card__title"' : ''}>Verwandter Kurs</h2>
  </article>
</article>`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const [outer, inner] = Array.from(doc.querySelectorAll('h2'));
      if (!win || !outer || !inner) return;
      setM({
        outer: win.getComputedStyle(outer).color,
        inner: win.getComputedStyle(inner).color,
        hits: doc.querySelectorAll(FEATURED_SEL[kind]).length,
      });
    },
    [kind],
  );

  return (
    <MiniPlayground
      title="Karte in der Karte"
      task="Nur der äußere Titel soll magenta sein. Welcher Selektor schafft das?"
      onReset={() => setKind('nested')}
      controls={<Select label="Selektor für den magenta Titel" value={kind} options={LEAK_OPTIONS} onChange={setKind} />}
      result={LEAK_RESULT[kind]}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={html} /> },
      ]}
    >
      <LivePreview title="Vorschau: normale Karte in einer hervorgehobenen Karte" html={html} css={css} minHeight={130} onRender={onRender} />
      <Facts
        items={[
          { label: 'Titel außen (gemessen)', value: m ? <Color value={m.outer} /> : '…' },
          {
            label: 'Titel innen (gemessen)',
            value: m ? <Color value={m.inner} /> : '…',
            tone: m ? (m.inner === TITLE ? 'good' : 'bad') : undefined,
          },
          { label: 'Der Selektor trifft', value: m ? `${m.hits} Titel, ${formatSpec(specificity(FEATURED_SEL[kind]))}` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
