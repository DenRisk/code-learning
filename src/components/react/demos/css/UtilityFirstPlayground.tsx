'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { ScrollTable } from '@/components/site/ScrollTable';
import '../../../../styles/demos/utility-first.css';

/*
 * Lektion „Utility-First CSS“.
 * Eine eigene kleine Utility-Sammlung im Tailwind-Stil (nicht Tailwind selbst) und ein vereinfachter Scan:
 * Der Scan sucht im Quelltext (Text, kein Parser) nach Wörtern, die genau einer Utility entsprechen,
 * und erzeugt nur deren Regeln. Daneben steht dieselbe Karte als Komponentenklasse.
 * Gemessen wird im Vorschau-iframe: getComputedStyle, CSSOM (Regeln je Layer), matchMedia.
 */

type Pad = 'p-2' | 'p-4' | 'p-6';
type Round = 'rounded-none' | 'rounded-md' | 'rounded-xl';
type Tone = 'white' | 'rose' | 'plum';
type Mode = 'static' | 'dynamic' | 'lookup';
type Dark = 'off' | 'classes' | 'active';
type Width = 'narrow' | 'full';

interface State {
  mode: Mode;
  pad: Pad;
  round: Round;
  tone: Tone;
  shadow: boolean;
  hover: boolean;
  xs: boolean;
  width: Width;
  dark: Dark;
  conflict: boolean;
  badge: boolean;
}

const START: State = {
  mode: 'static',
  pad: 'p-4',
  round: 'rounded-md',
  tone: 'plum',
  shadow: true,
  hover: false,
  xs: false,
  width: 'full',
  dark: 'off',
  conflict: false,
  badge: false,
};

/* ------------------------------------------------------------------ Die Sammlung */

/** Design-Tokens: entsprechen den Theme-Variablen, die Tailwind aus @theme als CSS-Variablen ausgibt */
const TOKENS: Record<string, string> = {
  '--spacing': '0.25rem',
  '--radius-md': '0.375rem',
  '--radius-xl': '0.75rem',
  '--color-white': '#ffffff',
  '--color-rose': '#fbf3f1',
  '--color-plum': '#1e1226',
  '--color-night': '#14213d',
  '--text-sm': '0.875rem',
  '--shadow-md': '0 4px 10px -2px rgb(30 18 38 / 0.3)',
  '--shadow-lg': '0 14px 28px -8px rgb(30 18 38 / 0.45)',
};

interface Util {
  name: string;
  decls: string[];
  /** Pseudoklasse oder :where(…) hinter der Klasse */
  suffix?: string;
  media?: string;
}

const DARK_WHERE = ':where([data-theme="dark"], [data-theme="dark"] *)';

/** Reihenfolge = Reihenfolge im erzeugten Stylesheet. Bei Konflikten gewinnt die spätere Regel. */
const UTILS: Util[] = [
  { name: 'p-2', decls: ['padding: calc(var(--spacing) * 2);'] },
  { name: 'p-4', decls: ['padding: calc(var(--spacing) * 4);'] },
  { name: 'p-6', decls: ['padding: calc(var(--spacing) * 6);'] },
  { name: 'rounded-none', decls: ['border-radius: 0;'] },
  { name: 'rounded-md', decls: ['border-radius: var(--radius-md);'] },
  { name: 'rounded-xl', decls: ['border-radius: var(--radius-xl);'] },
  { name: 'bg-white', decls: ['background-color: var(--color-white);'] },
  { name: 'bg-rose', decls: ['background-color: var(--color-rose);'] },
  { name: 'bg-plum', decls: ['background-color: var(--color-plum);'] },
  { name: 'text-white', decls: ['color: var(--color-white);'] },
  { name: 'text-plum', decls: ['color: var(--color-plum);'] },
  { name: 'text-sm', decls: ['font-size: var(--text-sm);'] },
  { name: 'font-bold', decls: ['font-weight: 700;'] },
  { name: 'shadow-md', decls: ['box-shadow: var(--shadow-md);'] },
  { name: 'hover:shadow-lg', decls: ['box-shadow: var(--shadow-lg);'], suffix: ':hover', media: '(hover: hover)' },
  { name: 'xs:p-8', decls: ['padding: calc(var(--spacing) * 8);'], media: '(width >= 30rem)' },
  { name: 'dark:bg-night', decls: ['background-color: var(--color-night);'], suffix: DARK_WHERE },
  { name: 'dark:text-white', decls: ['color: var(--color-white);'], suffix: DARK_WHERE },
];
const UTIL_NAMES = new Set(UTILS.map((u) => u.name));

const TONE_CLASSES: Record<Tone, [bg: string, text: string]> = {
  white: ['bg-white', 'text-plum'],
  rose: ['bg-rose', 'text-plum'],
  plum: ['bg-plum', 'text-white'],
};
const BADGE_CLASSES = ['p-2', 'rounded-md', 'bg-plum', 'text-white', 'text-sm', 'font-bold'];

/** Doppelpunkt im Klassennamen muss im Selektor escaped werden: .hover\:shadow-lg */
const sel = (u: Util) => `.${u.name.replace(/:/g, '\\:')}${u.suffix ?? ''}`;

function ruleText(selector: string, decls: string[], media?: string): string {
  const body = decls.map((d) => `    ${d}`).join('\n');
  const rule = `  ${selector} {\n${body}\n  }`;
  if (!media) return rule;
  return `  @media ${media} {\n${rule.replace(/^/gm, '  ')}\n  }`;
}

/** Vereinfachter Scan: Quelltext als Text in Wörter zerlegen und nur bekannte Utility-Namen behalten */
function scan(source: string): Set<string> {
  const words = source.match(/[A-Za-z0-9_:\-./[\]#%!]+/g) ?? [];
  return new Set(words.filter((w) => UTIL_NAMES.has(w)));
}

const usedTokens = (css: string) => new Set([...css.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]));

/* ------------------------------------------------------------------ Quelltext und CSS aus dem Zustand */

function cardClasses(s: State): string[] {
  const [bg, text] = TONE_CLASSES[s.tone];
  const list: string[] = [s.pad, s.round, bg, text];
  if (s.shadow) list.push('shadow-md');
  if (s.hover) list.push('hover:shadow-lg');
  if (s.xs) list.push('xs:p-8');
  if (s.dark !== 'off') list.push('dark:bg-night', 'dark:text-white');
  // Konflikt: p-2 steht in der Klassenliste ganz hinten
  if (s.conflict && s.pad !== 'p-2') list.push('p-2');
  return list;
}

function sourceCode(s: State): string {
  const all = cardClasses(s);
  const [bg, text] = TONE_CLASSES[s.tone];
  const rest = (skip: string[]) => all.filter((c) => !skip.includes(c));
  const head = all.slice(0, 2).join(' ');
  const tailStr = rest([s.pad, s.round, bg, text]).join(' ');
  const body = `      <strong>Utility-Karte</strong>\n      <p>Klassen im Markup</p>\n    </article>\n  );\n}`;
  let card: string;
  if (s.mode === 'static') {
    card = `export function Card() {\n  return (\n    <article className="${all.join(' ')}">\n${body}`;
  } else if (s.mode === 'dynamic') {
    card =
      `export function Card({ tone = '${s.tone}' }) {\n` +
      `  const text = tone === 'plum' ? 'text-white' : 'text-plum';\n` +
      `  return (\n    <article className={\`${head} bg-\${tone} \${text}${tailStr ? ' ' + tailStr : ''}\`}>\n${body}`;
  } else {
    card =
      `const tones = {\n  white: 'bg-white text-plum',\n  rose: 'bg-rose text-plum',\n  plum: 'bg-plum text-white',\n};\n\n` +
      `export function Card({ tone = '${s.tone}' }) {\n` +
      `  return (\n    <article className={\`${head} \${tones[tone]}${tailStr ? ' ' + tailStr : ''}\`}>\n${body}`;
  }
  if (s.badge) card += `\n\nexport function Badge() {\n  return <span className="${BADGE_CLASSES.join(' ')}">Neu</span>;\n}`;
  return card;
}

function componentCss(s: State): string {
  const [bg, text] = TONE_CLASSES[s.tone];
  const decl = (name: string) => UTILS.find((u) => u.name === name)!.decls;
  const card = [...decl(s.pad), ...decl(s.round), ...decl(bg), ...decl(text), ...(s.shadow ? decl('shadow-md') : [])];
  const rules = [ruleText('.card', card)];
  if (s.hover) rules.push(ruleText('.card:hover', decl('hover:shadow-lg'), '(hover: hover)'));
  if (s.xs) rules.push(ruleText('.card', decl('xs:p-8'), '(width >= 30rem)'));
  if (s.dark !== 'off') rules.push(ruleText('[data-theme="dark"] .card', [...decl('dark:bg-night'), ...decl('dark:text-white')]));
  if (s.badge) rules.push(ruleText('.badge', BADGE_CLASSES.flatMap(decl)));
  return `@layer components {\n${rules.join('\n\n')}\n}`;
}

function build(s: State) {
  const source = sourceCode(s);
  const found = scan(source);
  const generated = UTILS.filter((u) => found.has(u.name));
  const utilities = `@layer utilities {\n${generated.map((u) => ruleText(sel(u), u.decls, u.media)).join('\n\n')}\n}`;
  const components = componentCss(s);
  // Wie Tailwind: nur Theme-Variablen ausgeben, die auch benutzt werden
  const tokens = usedTokens(utilities + components);
  const theme = `@layer theme {\n  :root {\n${Object.entries(TOKENS)
    .filter(([k]) => tokens.has(k))
    .map(([k, v]) => `    ${k}: ${v};`)
    .join('\n')}\n  }\n}`;
  const classes = cardClasses(s);
  const html = `<div class="stage"${s.dark === 'active' ? ' data-theme="dark"' : ''}>
  <div class="col">
    <p class="lbl">Utilities</p>
    <article id="u-card" class="${classes.join(' ')}">
      <strong>Utility-Karte</strong>
      <p>Klassen im Markup</p>
    </article>${s.badge ? `\n    <span id="u-badge" class="${BADGE_CLASSES.join(' ')}">Neu</span>` : ''}
  </div>
  <div class="col">
    <p class="lbl">Komponentenklasse</p>
    <article id="c-card" class="card">
      <strong>Komponenten-Karte</strong>
      <p>Eine Klasse, CSS woanders</p>
    </article>${s.badge ? '\n    <span id="c-badge" class="badge">Neu</span>' : ''}
  </div>
</div>`;
  return { source, found, generated, utilities, components, theme, html, classes };
}

/* Rahmen der Vorschau: in @layer base, setzt keine der verglichenen Eigenschaften der Karten */
const FRAME_CSS = `@layer base {
  .stage { display: grid; grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr)); gap: 14px; padding: 12px; border-radius: 12px; background: #f1e9f4; color: #1e1226; }
  .stage[data-theme="dark"] { background: #1a0f22; color: #f6ecf2; }
  .col { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; }
  .lbl { margin: 0; font: 600 12px/1.3 ui-monospace, monospace; }
  article { box-sizing: border-box; width: 100%; }
  article strong { display: block; }
  article p { margin: 4px 0 0; font-size: 14px; }
  span { display: inline-block; }
}`;

/* ------------------------------------------------------------------ Messen */

const PROPS = [
  ['padding-top', 'paddingTop'],
  ['border-radius', 'borderTopLeftRadius'],
  ['background-color', 'backgroundColor'],
  ['color', 'color'],
  ['box-shadow', 'boxShadow'],
] as const;

type Values = Record<(typeof PROPS)[number][0], string>;

interface Measured {
  key: string;
  u: Values;
  c: Values;
  hovered: boolean;
  hoverMq: boolean;
  xsMq: boolean;
  frameWidth: number;
  utilRules: number;
  compRules: number;
  /** Utility-Regeln, deren Selektor und Media Query gerade auf die Utility-Karte passen */
  hitting: string[];
  /** Klassen im DOM der Utility-Karte ohne passende Regel */
  noRule: string[];
}

interface RuleLike {
  selectorText?: string;
  cssRules?: ArrayLike<RuleLike>;
  media?: { mediaText: string };
  name?: string;
}

/** Stilregeln in einer Regel-Liste zählen, auch in @media. Duck-Typing statt instanceof (anderes Fenster). */
function walk(list: ArrayLike<RuleLike>, media: string[], out: { selector: string; media: string[] }[]) {
  for (const r of Array.from(list)) {
    if (typeof r.selectorText === 'string') out.push({ selector: r.selectorText, media });
    else if (r.cssRules) walk(r.cssRules, r.media ? [...media, r.media.mediaText] : media, out);
  }
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/* ------------------------------------------------------------------ Komponente */

export default function UtilityFirstPlayground() {
  const [s, setS] = useState<State>(START);
  const [measuredRaw, setMeasured] = useState<Measured | null>(null);
  const set = <K extends keyof State>(k: K, v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  const b = build(s);
  const css = `@layer theme, base, components, utilities;\n\n${b.theme}\n\n${FRAME_CSS}\n\n${b.components}\n\n${b.utilities}`;
  // Die Breite gehört zum Schlüssel: Nach einer Breitenänderung gilt die alte Messung nicht mehr
  const key = `${css}\n${b.html}\n${s.width}`;
  const docRef = useRef<Document | null>(null);
  const m = measuredRaw?.key === key ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      const win = doc.defaultView;
      const u = doc.getElementById('u-card');
      const c = doc.getElementById('c-card');
      const styleEl = doc.getElementById('pg-css') as HTMLStyleElement | null;
      const sheet = styleEl?.sheet as unknown as { cssRules: ArrayLike<RuleLike> } | null;
      if (!win || !u || !c || !sheet) return;
      const read = (el: Element): Values => {
        const cs = win.getComputedStyle(el);
        return Object.fromEntries(PROPS.map(([label, prop]) => [label, cs[prop]])) as Values;
      };
      let utilRules: { selector: string; media: string[] }[] = [];
      let compRules: { selector: string; media: string[] }[] = [];
      for (const r of Array.from(sheet.cssRules)) {
        if (!r.cssRules || !r.name) continue;
        const out: { selector: string; media: string[] }[] = [];
        walk(r.cssRules, [], out);
        if (r.name === 'utilities') utilRules = out;
        if (r.name === 'components') compRules = out;
      }
      const applies = (x: { selector: string; media: string[] }) => {
        try {
          return u.matches(x.selector) && x.media.every((q) => win.matchMedia(q).matches);
        } catch {
          return false;
        }
      };
      const hitting = utilRules.filter(applies).map((x) => x.selector);
      // Klassen, für die es im Stylesheet gar keine Regel gibt (Selektor ohne Pseudoklasse/:where vergleichen)
      const ruleClasses = new Set(utilRules.map((x) => x.selector.replace(/^\./, '').split(/(?<!\\):/)[0].replace(/\\:/g, ':')));
      const noRule = Array.from(u.classList).filter((cl) => !ruleClasses.has(cl));
      setMeasured({
        key,
        u: read(u),
        c: read(c),
        hovered: u.matches(':hover') || c.matches(':hover'),
        hoverMq: win.matchMedia('(hover: hover)').matches,
        xsMq: win.matchMedia('(width >= 30rem)').matches,
        frameWidth: win.innerWidth,
        utilRules: utilRules.length,
        compRules: compRules.length,
        hitting,
        noRule,
      });
    },
    [key],
  );

  // Breite geändert: HTML und CSS bleiben gleich, LivePreview misst dann nicht verlässlich neu.
  // Deshalb selbst nachmessen, sobald das neue Layout steht.
  useEffect(() => {
    const timers = [60, 300].map((ms) => window.setTimeout(() => docRef.current && onRender(docRef.current), ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [s.width, onRender]);

  /* Eigene Erwartung (Modell dieser Seite), wird mit der Messung verglichen */
  const gen = new Set(b.generated.map((g) => g.name));
  const has = (name: string) => b.classes.includes(name) && gen.has(name);
  const [bgClass] = TONE_CLASSES[s.tone];
  let expected: { padding: string; bg: string } | null = null;
  if (m) {
    const padSteps = has('xs:p-8') && m.xsMq ? 8 : Math.max(0, ...(['p-2', 'p-4', 'p-6'] as const).filter(has).map((p) => Number(p.slice(2))));
    const darkOn = s.dark === 'active' && has('dark:bg-night');
    const bg = darkOn ? hexToRgb(TOKENS['--color-night']) : has(bgClass) ? hexToRgb(TOKENS[`--color-${bgClass.slice(3)}`]) : 'rgba(0, 0, 0, 0)';
    expected = { padding: `${padSteps * 4}px`, bg };
  }
  const mismatch = m && expected && !m.hovered && (m.u['padding-top'] !== expected.padding || m.u['background-color'] !== expected.bg);
  const diffs = m ? PROPS.map(([p]) => p).filter((p) => m.u[p] !== m.c[p]) : [];

  const utilChars = b.utilities.length;
  const compChars = b.components.length;

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'Beide Karten gleich?',
          value: diffs.length === 0 ? 'ja' : `nein (${diffs.join(', ')})`,
          hint: 'getComputedStyle, 5 Eigenschaften',
        },
        { label: 'Regeln in @layer utilities', value: String(m.utilRules), hint: `davon wirken gerade auf die Karte: ${m.hitting.length}` },
        { label: 'Regeln in @layer components', value: String(m.compRules), hint: 'aus dem CSSOM gezählt' },
        { label: 'Zeichen Utility-CSS', value: String(utilChars), hint: 'unformatiert gezählt, wie unten angezeigt' },
        { label: 'Zeichen Komponenten-CSS', value: String(compChars), hint: 'unformatiert gezählt, wie unten angezeigt' },
        { label: 'Klassen ohne Regel', value: m.noRule.length ? m.noRule.join(', ') : 'keine', hint: 'Klasse im DOM, aber keine Regel im CSS' },
        { label: '(hover: hover)', value: m.hoverMq ? 'trifft zu' : 'trifft nicht zu', hint: 'matchMedia im iframe' },
        { label: '(width >= 30rem)', value: m.xsMq ? 'trifft zu' : 'trifft nicht zu', hint: `Vorschau ${m.frameWidth}px breit` },
      ]
    : [];

  /* Erklärung */
  const notes: ReactNode[] = [];
  if (m) {
    const missingBg = !gen.has(bgClass);
    if (s.mode === 'dynamic' && missingBg) {
      notes.push(
        <p key="dyn">
          <strong>Dynamischer Klassenname:</strong> Im Quelltext steht nur <code>{'bg-${tone}'}</code>. Der Scan findet darin die Wörter{' '}
          <code>bg-</code> und <code>tone</code>, aber nie <code>{bgClass}</code>. Zur Laufzeit steht <code>{bgClass}</code> im DOM, doch
          es gibt keine Regel dafür. Gemessen: <code>{m.u['background-color']}</code>.
        </p>,
      );
    } else if (s.mode === 'dynamic') {
      notes.push(
        <p key="dyn-ok">
          <strong>Funktioniert nur zufällig:</strong> <code>{'bg-${tone}'}</code> findet der Scan nicht. <code>{bgClass}</code> wird trotzdem
          erzeugt, weil die Badge die Klasse vollständig im Quelltext hat. Entfernst du die Badge, ist der Hintergrund weg.
        </p>,
      );
    } else if (s.mode === 'lookup') {
      const extra = ['bg-white', 'bg-rose', 'bg-plum'].filter((x) => x !== bgClass && !b.classes.includes(x) && !(s.badge && x === 'bg-plum'));
      notes.push(
        <p key="lookup">
          <strong>Lookup-Objekt:</strong> Alle drei Varianten stehen vollständig im Quelltext. Der Scan erzeugt deshalb auch{' '}
          {extra.map((x, i) => (
            <span key={x}>
              {i > 0 && ' und '}
              <code>{x}</code>
            </span>
          ))}
          , obwohl die Karte gerade nur <code>{bgClass}</code> nutzt. Das kostet ein paar Regeln, ist aber zuverlässig.
        </p>,
      );
    }
    if (s.conflict && s.pad !== 'p-2') {
      notes.push(
        <p key="conflict">
          <strong>Konflikt:</strong> <code>p-2</code> steht in der Klassenliste ganz hinten, gemessen sind trotzdem{' '}
          <code>{m.u['padding-top']}</code>. Die Reihenfolge im <code>class</code>-Attribut zählt nicht. Es gewinnt die Regel, die im
          Stylesheet später steht, und in dieser Sammlung steht <code>.p-2</code> vor <code>.{s.pad}</code>.
          {s.xs && m.xsMq && ' Hier gewinnt sogar xs:p-8, weil die Media Query zutrifft und die Regel noch später steht.'}
        </p>,
      );
    }
    if (s.xs) {
      notes.push(
        <p key="xs">
          <code>xs:p-8</code> steht in <code>@media (width &gt;= 30rem)</code>. Die Vorschau ist {m.frameWidth}px breit, die Bedingung trifft{' '}
          {m.xsMq ? 'zu: 32px Innenabstand.' : 'nicht zu: Es bleibt beim Wert ohne Präfix (mobile first).'}
        </p>,
      );
    }
    if (s.dark === 'classes') {
      notes.push(
        <p key="dark">
          Die <code>dark:</code>-Klassen stehen im DOM, aber kein Vorfahre hat <code>data-theme=&quot;dark&quot;</code>. Der Selektor mit{' '}
          <code>:where(…)</code> trifft deshalb nicht.
        </p>,
      );
    } else if (s.dark === 'active') {
      notes.push(
        <p key="dark-on">
          <code>dark:bg-night</code> greift über <code>:where([data-theme=&quot;dark&quot;] *)</code>. <code>:where()</code> zählt bei der
          Spezifität nicht mit, die Regel bleibt bei einer Klasse. Sie gewinnt gegen <code>{bgClass}</code>, weil sie im Stylesheet später steht.
        </p>,
      );
    }
    if (s.hover) {
      notes.push(
        <p key="hover">
          <code>hover:shadow-lg</code> steht in <code>@media (hover: hover)</code>.{' '}
          {m.hoverMq
            ? 'Dein Gerät kann hovern: Fahr mit der Maus über die Utility-Karte.'
            : 'Dein Gerät meldet, dass das Hauptgerät nicht hovern kann. Die Regel greift hier nie, auch nicht beim Antippen.'}
        </p>,
      );
    }
    if (s.badge) {
      const cardSet = new Set(b.classes);
      const fresh = BADGE_CLASSES.filter((x) => !cardSet.has(x));
      notes.push(
        <p key="badge">
          <strong>Zweite Komponente:</strong> Die Badge bringt nur {fresh.length} Klassen mit, die die Karte noch nicht nutzt (
          {fresh.map((x, i) => (
            <span key={x}>
              {i > 0 && ', '}
              <code>{x}</code>
            </span>
          ))}
          ). Die Komponenten-Version braucht eine neue Regel <code>.badge</code> mit {BADGE_CLASSES.length} Deklarationen.
        </p>,
      );
    }
    if (notes.length === 0) {
      notes.push(
        <p key="base">
          Beide Karten sehen gleich aus. Links kommt jede Eigenschaft aus einer eigenen Klasse mit genau einer Aufgabe. Rechts steht alles in
          einer Regel <code>.card</code>. Schalte Varianten zu oder probier die Schreibweisen im Quelltext.
        </p>,
      );
    }
    if (mismatch) {
      notes.push(
        <p key="mismatch" className="uf-warn">
          Hinweis: Die Erwartung dieser Seite ({expected!.padding}, {expected!.bg}) weicht von der Messung ab. Gemessen gilt.
        </p>,
      );
    }
    if (m.hovered) {
      notes.push(
        <p key="hovered" className="uf-hint">
          Der Mauszeiger lag beim Messen auf einer Karte. Werte mit <code>:hover</code> können deshalb abweichen.
        </p>,
      );
    }
  }

  const failing = m ? m.noRule.length > 0 : false;

  return (
    <Playground
      title="Utilities oder Komponentenklasse?"
      task={
        <p>
          Links baust du eine Karte aus Utility-Klassen, rechts entsteht dieselbe Karte als Komponentenklasse <code>.card</code>. Ändere den
          Look, schalte Varianten zu und vergleiche, was der Browser berechnet und wie viele Regeln entstehen. Probier dann die Schreibweise{' '}
          <em>dynamisch</em> im Quelltext.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Segmented
            label="Klassen im Quelltext"
            value={s.mode}
            options={[
              { value: 'static', label: 'vollständig' },
              { value: 'dynamic', label: 'dynamisch' },
              { value: 'lookup', label: 'Lookup-Objekt' },
            ]}
            onChange={(v) => set('mode', v)}
          />
          <Segmented
            label="Innenabstand"
            value={s.pad}
            options={[
              { value: 'p-2', label: 'p-2' },
              { value: 'p-4', label: 'p-4' },
              { value: 'p-6', label: 'p-6' },
            ]}
            onChange={(v) => set('pad', v)}
          />
          <Segmented
            label="Ecken"
            value={s.round}
            options={[
              { value: 'rounded-none', label: 'none' },
              { value: 'rounded-md', label: 'md' },
              { value: 'rounded-xl', label: 'xl' },
            ]}
            onChange={(v) => set('round', v)}
          />
          <Segmented
            label="Farbe (tone)"
            value={s.tone}
            options={[
              { value: 'white', label: 'white' },
              { value: 'rose', label: 'rose' },
              { value: 'plum', label: 'plum' },
            ]}
            onChange={(v) => set('tone', v)}
          />
          <Toggle label="shadow-md" checked={s.shadow} onChange={(v) => set('shadow', v)} />
          <Toggle label="hover:shadow-lg" hint="Variante mit @media (hover: hover)" checked={s.hover} onChange={(v) => set('hover', v)} />
          <Toggle label="xs:p-8" hint="eigener Breakpoint: ab 30rem" checked={s.xs} onChange={(v) => set('xs', v)} />
          <Segmented
            label="Breite der Vorschau"
            value={s.width}
            options={[
              { value: 'narrow', label: '320px' },
              { value: 'full', label: 'volle Breite' },
            ]}
            onChange={(v) => set('width', v)}
          />
          <Segmented
            label="Dark Mode"
            value={s.dark}
            options={[
              { value: 'off', label: 'aus' },
              { value: 'classes', label: 'dark:-Klassen' },
              { value: 'active', label: '+ data-theme' },
            ]}
            onChange={(v) => set('dark', v)}
          />
          <Toggle
            label="Konflikt: p-2 hinten anhängen"
            hint="zusätzlich zum gewählten Innenabstand"
            checked={s.conflict}
            onChange={(v) => set('conflict', v)}
          />
          <Toggle label="Zweite Komponente (Badge)" checked={s.badge} onChange={(v) => set('badge', v)} />
        </>
      }
      preview={
        <div className="uf-frame" data-width={s.width} {...(failing ? { 'data-a11y-demo': 'bad' } : {})}>
          <LivePreview title="Vorschau: Utility-Karte und Komponenten-Karte" html={b.html} css={css} minHeight={190} onRender={onRender} />
        </div>
      }
      aside={m ? <CompareTable m={m} /> : null}
      computed={computed}
      result={<div className="uf-result">{notes}</div>}
      code={[
        { lang: 'html', code: b.source, label: 'Quelltext Card.jsx (wird gescannt)' },
        { lang: 'css', code: `${b.theme}\n\n${b.utilities}`, label: 'Erzeugt: Theme-Variablen und Utilities (nur gefundene Klassen)' },
        { lang: 'css', code: b.components, label: 'Von Hand: Komponenten-CSS für class="card"' },
        { lang: 'html', code: b.html, label: 'HTML in der Vorschau' },
      ]}
      note={
        <>
          Eigene kleine Utility-Sammlung im Tailwind-Stil, nicht Tailwind selbst. Der Scan ist vereinfacht nachgebaut: Er zerlegt den
          Quelltext als Text in Wörter und behält nur Namen aus der Sammlung. Tailwinds echter Scanner arbeitet nach demselben Prinzip, ist
          aber genauer. Alle Werte misst dein Browser in der Vorschau (getComputedStyle, Regeln aus dem CSSOM, matchMedia). Die Stile für den
          Rahmen der Vorschau stehen in <code>@layer base</code> und setzen keine der verglichenen Eigenschaften.
        </>
      }
    />
  );
}

function CompareTable({ m }: { m: Measured }) {
  return (
    <div className="uf-table-wrap">
      <ScrollTable className="uf-table">
        <caption>Vom Browser berechnet (getComputedStyle)</caption>
        <thead>
          <tr>
            <th scope="col">Eigenschaft</th>
            <th scope="col">Utility-Karte</th>
            <th scope="col">Komponenten-Karte</th>
          </tr>
        </thead>
        <tbody>
          {PROPS.map(([p]) => {
            const same = m.u[p] === m.c[p];
            return (
              <tr key={p} className={same ? undefined : 'is-diff'}>
                <th scope="row">
                  {p}
                  {!same && <span className="uf-diff"> unterschiedlich</span>}
                </th>
                <td>{m.u[p]}</td>
                <td>{m.c[p]}</td>
              </tr>
            );
          })}
        </tbody>
      </ScrollTable>
    </div>
  );
}
