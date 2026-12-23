'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/inheritance.css';

// Vier kleine Demos zur Lektion „Vererbung“. Alle Werte misst der Browser mit getComputedStyle.
// Woher ein Wert kommt („geerbt“, „vom Browser“), ist aus den Messwerten abgeleitet.

const CARD_HTML = `<div class="card">
  <p>Nur heute</p>
  <a href="#">Zum Angebot</a>
  <button>Kaufen</button>
</div>`;

/** Die Vorschau ist nur zum Anschauen: keine Klicks, kein Fokus, keine Navigation */
function makeInert(doc: Document) {
  if (!doc.body.inert) doc.body.inert = true;
}

/** 16.5px wird zu 16,5px, 13.3333px zu 13,33px */
const px = (v: string) => v.replace(/^([\d.]+)px$/, (_, n: string) => `${String(Math.round(Number(n) * 100) / 100).replace('.', ',')}px`);

const codeDetail = (css: string, html: string) => ({
  label: 'Code',
  content: (
    <>
      <MiniCode lang="css" code={css} />
      <MiniCode lang="html" code={html} />
    </>
  ),
});

/* ---------- 1. Was kommt beim Kind an? ---------- */

type Prop = 'color' | 'font-size' | 'border';
const PROP_OPTIONS = [
  { value: 'color' as const, label: 'color' },
  { value: 'font-size' as const, label: 'font-size' },
  { value: 'border' as const, label: 'border' },
];
const PROP_VALUE: Record<Prop, string> = { color: 'crimson', 'font-size': '20px', border: '3px solid' };

const KIDS = ['p', 'a', 'button'] as const;
type Kid = (typeof KIDS)[number];
const KID_NAME: Record<Kid, string> = { p: 'Absatz', a: 'Link', button: 'Button' };

const PROP_RESULT: Record<Prop, string> = {
  color: 'Der Absatz erbt die Farbe. Link und Button haben eine eigene vom Browser, und die schlägt die geerbte.',
  'font-size': 'Absatz und Link erben die Größe. Der Button hat vom Browser eine eigene.',
  border: 'Ein Rahmen wird nicht vererbt. Nur der Button hat einen, und der kommt vom Browser.',
};

function readProp(cs: CSSStyleDeclaration, p: Prop): string {
  return p === 'border' ? cs.borderTopStyle : px(cs.getPropertyValue(p));
}

/** Abgeleitet: gleicher Wert wie beim Elternelement = geerbt, sonst vom Browser oder Anfangswert */
function originOf(p: Prop, value: string, parent: string): string {
  if (p === 'border') return value === 'none' ? 'Anfangswert' : 'vom Browser';
  return value === parent ? 'geerbt' : 'vom Browser';
}

export function InheritanceChildDemo() {
  const [prop, setProp] = useState<Prop>('color');
  const [m, setM] = useState<{ prop: Prop; parent: string; kids: Record<Kid, string> } | null>(null);
  const css = `.card {\n  ${prop}: ${PROP_VALUE[prop]};\n}`;

  const onRender = useCallback(
    (doc: Document) => {
      makeInert(doc);
      const win = doc.defaultView;
      const card = doc.querySelector('.card');
      if (!win || !card) return;
      const read = (el: Element) => readProp(win.getComputedStyle(el), prop);
      const kids = {} as Record<Kid, string>;
      for (const k of KIDS) kids[k] = read(card.querySelector(k)!);
      setM({ prop, parent: read(card), kids });
    },
    [prop],
  );
  const fresh = m?.prop === prop ? m : null;

  return (
    <MiniPlayground
      title="Was kommt beim Kind an?"
      task="Nur die Karte bekommt eine Eigenschaft. Welche Kinder übernehmen sie?"
      onReset={() => setProp('color')}
      controls={<Segmented label="Eigenschaft an .card" value={prop} options={PROP_OPTIONS} onChange={setProp} />}
      result={PROP_RESULT[prop]}
      details={[codeDetail(css, CARD_HTML)]}
    >
      <LivePreview
        title="Vorschau: Karte mit Absatz, Link und Button"
        html={CARD_HTML}
        css={`body{padding:12px}.card{padding:8px}p{margin:0 0 6px}a{margin-right:12px}\n${css}`}
        minHeight={90}
        onRender={onRender}
      />
      <Facts
        items={KIDS.map((k) => ({
          label: KID_NAME[k],
          value: fresh ? (
            <>
              {originOf(prop, fresh.kids[k], fresh.parent)} <span className="ih-val">{fresh.kids[k]}</span>
            </>
          ) : (
            '…'
          ),
        }))}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. line-height mit und ohne Einheit ---------- */

type Lh = '1.1em' | '110%' | '1.1';
const LH_OPTIONS = [
  { value: '1.1em' as const, label: '1.1em' },
  { value: '110%' as const, label: '110%' },
  { value: '1.1' as const, label: '1.1' },
];
const LH_HTML = `<div class="box">
  <h1>Nur heute: alles reduziert</h1>
  Solange der Vorrat reicht.
</div>`;

export function InheritanceLineHeightDemo() {
  const [lh, setLh] = useState<Lh>('1.1em');
  const [m, setM] = useState<{ box: string; h1: string } | null>(null);
  const css = `.box {
  font-size: 15px;
  line-height: ${lh};
}

.box h1 {
  font-size: 30px;
}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const box = doc.querySelector('.box');
    const h1 = doc.querySelector('h1');
    if (win && box && h1) setM({ box: px(win.getComputedStyle(box).lineHeight), h1: px(win.getComputedStyle(h1).lineHeight) });
  }, []);

  return (
    <MiniPlayground
      title="line-height mit und ohne Einheit"
      task="Lass die Einheit weg und achte auf die Überschrift."
      onReset={() => setLh('1.1em')}
      controls={<Segmented label=".box { line-height }" value={lh} options={LH_OPTIONS} onChange={setLh} />}
      result={
        lh === '1.1' ? (
          <>
            Die Überschrift erbt die Zahl <code>1.1</code> und rechnet sie mit ihrer eigenen Schriftgröße aus.
          </>
        ) : (
          <>
            <code>{lh}</code> wird schon an der Box zu einer festen Länge. Für 30px große Schrift ist sie zu klein.
          </>
        )
      }
      details={[codeDetail(css, LH_HTML)]}
    >
      <LivePreview
        title="Vorschau: Box mit zweizeiliger Überschrift"
        html={LH_HTML}
        css={`body{padding:16px}.box{max-width:250px}h1{margin:0 0 10px}\n${css}`}
        minHeight={126}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Zeilenhöhe der Box (Schrift 15px)', value: m?.box ?? '…' },
          { label: 'Zeilenhöhe der Überschrift (30px)', value: m?.h1 ?? '…', tone: m ? (parseFloat(m.h1) < 30 ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. inherit, initial, unset, revert ---------- */

type Target = 'a' | 'p' | 'button';
type Keyword = 'inherit' | 'initial' | 'unset' | 'revert';
const KEYWORD_OPTIONS = (['inherit', 'initial', 'unset', 'revert'] as const).map((k) => ({ value: k, label: k }));

interface TargetInfo {
  prop: 'color' | 'display' | 'font-size';
  inherited: boolean;
  initial: ReactNode;
  revert: ReactNode;
}
const TARGETS: Record<Target, TargetInfo> = {
  a: { prop: 'color', inherited: true, initial: 'Bei color ist das Schwarz.', revert: 'Der Link ist wieder blau.' },
  p: {
    prop: 'display',
    inherited: false,
    initial: 'Bei display ist das inline. Der Absatz rutscht neben den Link.',
    revert: 'Der Absatz ist wieder ein Block.',
  },
  button: { prop: 'font-size', inherited: true, initial: 'Bei font-size ist das medium, meist 16px.', revert: 'Die Schrift im Button ist wieder klein.' },
};
const TARGET_OPTIONS = [
  { value: 'a' as const, label: 'color am Link' },
  { value: 'p' as const, label: 'display am Absatz' },
  { value: 'button' as const, label: 'font-size am Button' },
];

function keywordResult(t: TargetInfo, k: Keyword): ReactNode {
  if (k === 'inherit') return <><code>inherit</code> nimmt den Wert der Karte.</>;
  if (k === 'initial') return <><code>initial</code> nimmt den Anfangswert. {t.initial}</>;
  if (k === 'unset') return t.inherited ? `${t.prop} wird vererbt. Deshalb wirkt unset wie inherit.` : `${t.prop} wird nicht vererbt. Deshalb wirkt unset wie initial.`;
  return <><code>revert</code> nimmt den Wert aus dem Browser-Stylesheet. {t.revert}</>;
}

export function InheritanceKeywordDemo() {
  const [target, setTarget] = useState<Target>('a');
  const [keyword, setKeyword] = useState<Keyword>('inherit');
  const [m, setM] = useState<{ card: string; kid: string } | null>(null);
  const t = TARGETS[target];
  const css = `.card {
  color: crimson;
  font-size: 20px;
}

.card ${target} {
  ${t.prop}: ${keyword};
}`;

  const onRender = useCallback(
    (doc: Document) => {
      makeInert(doc);
      const win = doc.defaultView;
      const card = doc.querySelector('.card');
      const kid = card?.querySelector(target);
      if (!win || !card || !kid) return;
      setM({ card: px(win.getComputedStyle(card).getPropertyValue(t.prop)), kid: px(win.getComputedStyle(kid).getPropertyValue(t.prop)) });
    },
    [target, t.prop],
  );

  return (
    <MiniPlayground
      title="Vier Keywords im Vergleich"
      task="Sag vorher, welcher Wert ankommt. Probier dann das nächste Keyword."
      onReset={() => {
        setTarget('a');
        setKeyword('inherit');
      }}
      controls={
        <>
          <Select label="Was änderst du?" value={target} options={TARGET_OPTIONS} onChange={setTarget} />
          <Segmented label="Keyword" value={keyword} options={KEYWORD_OPTIONS} onChange={setKeyword} />
        </>
      }
      result={keywordResult(t, keyword)}
      details={[codeDetail(css, CARD_HTML)]}
    >
      <LivePreview
        title="Vorschau: Karte mit Absatz, Link und Button"
        html={CARD_HTML}
        css={`body{padding:12px 16px}p{margin:0 0 6px}a{margin-right:8px}\n${css}`}
        minHeight={86}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: `${t.prop} der Karte`, value: m?.card ?? '…' },
          { label: `${t.prop} ${target === 'a' ? 'am Link' : target === 'p' ? 'am Absatz' : 'am Button'}`, value: m?.kid ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. revert und revert-layer ---------- */

type ThemeValue = 'crimson' | 'revert-layer' | 'revert';
const THEME_OPTIONS = (['crimson', 'revert-layer', 'revert'] as const).map((v) => ({ value: v, label: v }));
const LAYER_HTML = '<a class="link" href="#">Zum Angebot</a>';
type Source = 'theme' | 'base' | 'browser';

export function InheritanceRevertLayerDemo() {
  const [value, setValue] = useState<ThemeValue>('crimson');
  const [base, setBase] = useState(true);
  const [source, setSource] = useState<Source | null>(null);
  const css = `@layer base, theme;
${base ? '\n@layer base {\n  .link { color: green; }\n}\n' : ''}
@layer theme {
  .link { color: ${value}; }
}`;

  const onRender = useCallback((doc: Document) => {
    makeInert(doc);
    const link = doc.querySelector('.link');
    if (!link || !doc.defaultView) return;
    // Jede Schicht hat eine eigene Farbe. Der gemessene Wert verrät, woher er kommt.
    const color = doc.defaultView.getComputedStyle(link).color;
    setSource(color === 'rgb(220, 20, 60)' ? 'theme' : color === 'rgb(0, 128, 0)' ? 'base' : 'browser');
  }, []);

  const rows: { id: Source; name: string; text: string }[] = [
    { id: 'theme', name: 'Layer theme', text: value },
    { id: 'base', name: 'Layer base', text: base ? 'green' : 'keine Regel' },
    { id: 'browser', name: 'Browser', text: 'Blau für Links' },
  ];

  return (
    <MiniPlayground
      title="Wie weit geht es zurück?"
      task="Vergleiche revert-layer mit revert. Nimm dann die Regel in base weg."
      onReset={() => {
        setValue('crimson');
        setBase(true);
      }}
      controls={
        <>
          <Segmented label="color im Layer theme" value={value} options={THEME_OPTIONS} onChange={setValue} />
          <Toggle label="Regel im Layer base" checked={base} onChange={setBase} />
        </>
      }
      result={
        value === 'crimson'
          ? 'Der Layer theme steht in der Reihenfolge später. Seine Farbe gewinnt.'
          : value === 'revert'
            ? 'revert überspringt alle deine Regeln, auch die im Layer base.'
            : base
              ? 'revert-layer geht nur eine Schicht zurück und findet das Grün im Layer base.'
              : 'Im Layer base steht nichts. Dann wirkt revert-layer wie revert.'
      }
      details={[codeDetail(css, LAYER_HTML)]}
    >
      <LivePreview
        title="Vorschau: Link"
        html={LAYER_HTML}
        css={`body{padding:12px 16px}.link{font-size:20px;font-weight:700}\n${css}`}
        minHeight={54}
        onRender={onRender}
      />
      <ol className="ih-layers" aria-label="Schichten, die stärkste zuerst">
        {rows.map((r) => (
          <li key={r.id} data-active={source === r.id}>
            <span>{r.name}</span>
            <span>
              <code>{r.text}</code>
              {source === r.id && <strong> ✓ gilt</strong>}
            </span>
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}
