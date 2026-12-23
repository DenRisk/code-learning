'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/css-syntax.css';

// Drei kleine Demos zur Lektion „CSS-Syntax und Einbindung“. Welche Zeilen übrig bleiben, liest die Seite
// aus dem CSSOM der Vorschau (sheet.cssRules). Die Erklärsätze sind fest geschrieben.

/* ---------- CSSOM lesen ---------- */

// Die Objekte stammen aus dem iframe, deshalb Duck Typing statt instanceof
type AnyRule = CSSRule & { selectorText?: string; style?: CSSStyleDeclaration; cssRules?: CSSRuleList };

interface FoundRule {
  selector: string;
  /** Selektor der äußeren Regel, falls verschachtelt */
  parent: string | null;
  style: CSSStyleDeclaration;
}

function flatten(list: CSSRuleList, parent: string | null = null): FoundRule[] {
  return Array.from(list).flatMap((raw) => {
    const r = raw as AnyRule;
    // Verschachtelte Regeln stehen im CSSOM als „& .intro“
    const selector = r.selectorText?.replace(/^&\s+/, '') ?? null;
    const own = selector !== null && r.style ? [{ selector, parent, style: r.style }] : [];
    return [...own, ...(r.cssRules ? flatten(r.cssRules, selector ?? parent) : [])];
  });
}

function sheetOf(doc: Document): CSSStyleSheet | null {
  return (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet ?? null;
}

const sheetText = (sheet: CSSStyleSheet) => Array.from(sheet.cssRules, (r) => r.cssText).join('\n\n');

/* ---------- Code mit Markierung pro Zeile ---------- */

type LineState = 'keep' | 'drop' | 'nested' | 'over' | 'plain';
const STATE_TEXT: Record<Exclude<LineState, 'plain'>, { mark: string; text: string }> = {
  keep: { mark: '✓', text: 'gilt' },
  drop: { mark: '✗', text: 'verworfen' },
  nested: { mark: '↳', text: 'verschachtelt' },
  over: { mark: '–', text: 'überschrieben' },
};

function CodeLines({ lines, label }: { lines: { text: string; state: LineState }[]; label: string }) {
  return (
    <ol className="csx-lines" aria-label={label}>
      {lines.map((l, i) => {
        const s = l.state === 'plain' ? null : STATE_TEXT[l.state];
        return (
          <li key={i} data-state={l.state}>
            <span className="csx-mark" aria-hidden="true">
              {s?.mark}
            </span>
            <code>
              {l.text.match(/^ */)?.[0]}
              <span className="csx-text">{l.text.trimStart()}</span>
            </code>
            {s && <span className="sr-only"> ({s.text})</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Legend({ nested }: { nested?: boolean }) {
  return <p className="csx-legend">✓ übernommen, ✗ verworfen{nested && ', ↳ verschachtelt'}</p>;
}

interface Case {
  label: string;
  lines: Line[];
  result: ReactNode;
  /** Zeilen, die laut Erklärung verworfen (✗) oder verschachtelt (↳) sind, ab 0 gezählt */
  drop?: number[];
  nested?: number[];
}
interface Line {
  text: string;
  /** Selektor und Eigenschaft, an denen man im CSSOM erkennt, ob die Zeile übernommen wurde */
  check?: [selector: string, prop: string];
  /** Für @import: Steht eine Import-Regel im CSSOM? */
  importRule?: boolean;
}

function lineStates(lines: Line[], sheet: CSSStyleSheet): LineState[] {
  const rules = flatten(sheet.cssRules);
  return lines.map((l) => {
    if (l.importRule) return Array.from(sheet.cssRules).some((r) => r.cssText.startsWith('@import')) ? 'keep' : 'drop';
    if (!l.check) return 'plain';
    const [selector, prop] = l.check;
    const rule = rules.find((r) => r.selector === selector && r.style.getPropertyValue(prop));
    return rule ? (rule.parent ? 'nested' : 'keep') : 'drop';
  });
}

function ErrorDemo<K extends string>({
  title,
  task,
  cases,
  first,
  html,
  previewTitle,
  minHeight,
  nested,
}: {
  title: string;
  task: string;
  cases: Record<K, Case>;
  first: K;
  html: string;
  previewTitle: string;
  minHeight: number;
  nested?: boolean;
}) {
  const [key, setKey] = useState<K>(first);
  const [m, setM] = useState<{ css: string; states: LineState[]; text: string } | null>(null);
  const c = cases[key];
  const css = c.lines.map((l) => l.text).join('\n');

  const onRender = useCallback(
    (doc: Document) => {
      const sheet = sheetOf(doc);
      if (sheet) setM({ css, states: lineStates(c.lines, sheet), text: sheetText(sheet) });
    },
    [css, c],
  );
  const now = m?.css === css ? m : null;
  const differs = now?.states.some((s, i) => (s === 'drop') !== !!c.drop?.includes(i) || (s === 'nested') !== !!c.nested?.includes(i));

  return (
    <MiniPlayground
      title={title}
      task={task}
      onReset={() => setKey(first)}
      controls={
        <Select label="Fehler" value={key} options={(Object.keys(cases) as K[]).map((k) => ({ value: k, label: cases[k].label }))} onChange={setKey} />
      }
      result={differs ? 'Dein Browser liest dieses Beispiel anders als erwartet. Es gelten die Zeichen im Code.' : c.result}
      details={[
        {
          label: 'So steht es im CSSOM',
          content: <MiniCode lang="css" code={now?.text || '/* keine Regel übernommen */'} label="Aus dem CSSOM deines Browsers" />,
        },
      ]}
    >
      <CodeLines label="CSS mit Markierung pro Zeile" lines={c.lines.map((l, i) => ({ text: l.text, state: now?.states[i] ?? 'plain' }))} />
      <Legend nested={nested} />
      <LivePreview title={previewTitle} html={html} css={css} minHeight={minHeight} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 1. Fehler in einer Deklaration ---------- */

const COLOR: Line = { text: '  color: crimson;', check: ['.card', 'color'] };
const BG: Line = { text: '  background: #fde7c8;', check: ['.card', 'background-color'] };
const PAD: Line = { text: '  padding: 16px;', check: ['.card', 'padding-top'] };
const card = (...lines: Line[]): Line[] => [{ text: '.card {' }, ...lines, { text: '}' }];

type DeclKey = 'ok' | 'semikolon' | 'eigenschaft' | 'wert' | 'kommentar' | 'important';
const DECL_CASES: Record<DeclKey, Case> = {
  ok: { label: 'Kein Fehler', lines: card(COLOR, BG, PAD), result: 'Der Browser übernimmt alle drei Deklarationen.' },
  semikolon: {
    label: 'Semikolon fehlt',
    lines: card({ ...COLOR, text: '  color: crimson' }, BG, PAD),
    result: (
      <>
        Der Wert von <code>color</code> reicht bis zum nächsten <code>;</code>. Er ist damit ungültig, und beide Zeilen fallen weg.
      </>
    ),
    drop: [1, 2],
  },
  eigenschaft: {
    label: 'Eigenschaft falsch geschrieben',
    lines: card({ ...COLOR, text: '  colr: crimson;' }, BG, PAD),
    result: (
      <>
        <code>colr</code> kennt der Browser nicht. Er verwirft nur diese Deklaration.
      </>
    ),
    drop: [1],
  },
  wert: {
    label: 'Ungültiger Wert',
    lines: card(COLOR, BG, { ...PAD, text: '  padding: -16px;' }),
    result: (
      <>
        <code>padding</code> darf nicht negativ sein. Die Zeile fällt weg, der Browser setzt nicht etwa 0 ein.
      </>
    ),
    drop: [3],
  },
  kommentar: {
    label: '// als Kommentar',
    lines: card({ text: '  // Farbe', check: ['.card', 'color'] }, COLOR, BG, PAD),
    result: (
      <>
        <code>//</code> beginnt eine ungültige Deklaration. Sie endet erst am nächsten <code>;</code> und reißt <code>color</code> mit.
      </>
    ),
    drop: [1, 2],
  },
  important: {
    label: '!important falsch geschrieben',
    lines: card({ ...COLOR, text: '  color: crimson !importnt;' }, BG, PAD),
    result: (
      <>
        <code>!importnt</code> gehört jetzt zum Wert. Die ganze Deklaration ist ungültig und fällt weg.
      </>
    ),
    drop: [1],
  },
};

export function SyntaxDeclarationDemo() {
  return (
    <ErrorDemo
      title="Fehler in einer Deklaration"
      task="Wähl einen Fehler. Wie viele Zeilen gehen jeweils verloren?"
      cases={DECL_CASES}
      first="semikolon"
      html={'<div class="card">Karte</div>'}
      previewTitle="Vorschau: eine Karte"
      minHeight={88}
    />
  );
}

/* ---------- 2. Fehler, die ganze Regeln treffen ---------- */

const TITLE: Line = { text: '.title { color: crimson; }', check: ['.title', 'color'] };
const INTRO: Line = { text: '.intro { color: green; }', check: ['.intro', 'color'] };
const BOX: Line = { text: '.box { border: 2px solid; }', check: ['.box', 'border-top-style'] };

type RuleKey = 'ok' | 'selektor' | 'atregel' | 'klammer' | 'offen' | 'import';
const RULE_CASES: Record<RuleKey, Case> = {
  ok: { label: 'Kein Fehler', lines: [TITLE, INTRO, BOX], result: 'Der Browser übernimmt alle drei Regeln.' },
  selektor: {
    label: 'Tippfehler im Selektor',
    lines: [{ text: '.title, p:hovr {', check: TITLE.check }, { text: '  color: crimson;', check: TITLE.check }, { text: '}', check: TITLE.check }, INTRO, BOX],
    result: (
      <>
        <code>:hovr</code> gibt es nicht. Damit ist die ganze Regel weg, auch für <code>.title</code>.
      </>
    ),
    drop: [0, 1, 2],
  },
  atregel: {
    label: '@media falsch geschrieben',
    lines: [
      TITLE,
      { text: '@medai (width > 1px) {', check: INTRO.check },
      { ...INTRO, text: `  ${INTRO.text}` },
      { text: '}', check: INTRO.check },
      BOX,
    ],
    result: (
      <>
        <code>@medai</code> kennt der Browser nicht. Er verwirft den ganzen Block und liest danach weiter.
      </>
    ),
    drop: [1, 2, 3],
  },
  klammer: {
    label: 'Klammer } fehlt',
    lines: [{ ...TITLE, text: '.title { color: crimson;' }, INTRO, BOX],
    result: (
      <>
        Nichts ist verworfen. Die beiden anderen Regeln stehen aber jetzt in <code>.title</code> und gelten nur noch darin.
      </>
    ),
    nested: [1, 2],
  },
  offen: {
    label: 'Kommentar nicht geschlossen',
    lines: [TITLE, { text: '/* Einleitung', check: INTRO.check }, INTRO, BOX],
    result: (
      <>
        Es kommt kein <code>*/</code> mehr. Alles bis zum Ende der Datei ist Kommentar.
      </>
    ),
    drop: [1, 2, 3],
  },
  import: {
    label: '@import nicht ganz oben',
    lines: [TITLE, { text: '@import url("theme.css");', importRule: true }, INTRO, BOX],
    result: (
      <>
        Vor dem <code>@import</code> steht schon eine Regel. Der Browser ignoriert es und lädt die Datei nicht.
      </>
    ),
    drop: [1],
  },
};

export function SyntaxRuleDemo() {
  return (
    <ErrorDemo
      title="Fehler, die ganze Regeln treffen"
      task="Such den Fehler, bei dem am meisten verloren geht."
      cases={RULE_CASES}
      first="selektor"
      html={`<div class="title">Überschrift</div>
<div class="intro">Einleitung</div>
<div class="box">Box</div>`}
      previewTitle="Vorschau: Überschrift, Einleitung und Box"
      minHeight={108}
      nested
    />
  );
}

/* ---------- 3. Fallback durch Reihenfolge ---------- */

type NewValue = 'known' | 'unknown';
const NEW_OPTIONS = [
  { value: 'known' as const, label: 'bekannt' },
  { value: 'unknown' as const, label: 'unbekannt' },
];
const NEW_VALUE: Record<NewValue, string> = { known: 'oklch(0.5 0.2 0)', unknown: 'superpink(1)' };
const FALLBACK = 'navy';

const FALLBACK_RESULT: Record<NewValue, Record<'first' | 'last', string>> = {
  known: {
    first: 'Beide Zeilen sind gültig. Die spätere gewinnt, also der neue Wert.',
    last: 'Der Fallback steht zuletzt und gewinnt. Der neue Wert kommt nie zum Zug.',
  },
  unknown: {
    first: 'Der Browser verwirft die neue Zeile. Der Fallback bleibt.',
    last: 'Der Fallback gilt. Das sähe aber auch in einem Browser so aus, der den neuen Wert kennt.',
  },
};

export function SyntaxFallbackDemo() {
  const [value, setValue] = useState<NewValue>('known');
  const [first, setFirst] = useState(true);
  const [m, setM] = useState<{ css: string; supported: boolean } | null>(null);

  const oldLine = `  background: ${FALLBACK};`;
  const newLine = `  background: ${NEW_VALUE[value]};`;
  const css = ['.box {', ...(first ? [oldLine, newLine] : [newLine, oldLine]), '}'].join('\n');

  const onRender = useCallback(
    // Kennt der Browser den Wert? Das entscheidet derselbe Parser wie in der Vorschau.
    () => setM({ css, supported: CSS.supports('background', NEW_VALUE[value]) }),
    [css, value],
  );
  const now = m?.css === css ? m : null;

  const newState: LineState = !now ? 'plain' : !now.supported ? 'drop' : first ? 'keep' : 'over';
  const oldState: LineState = !now ? 'plain' : now.supported && first ? 'over' : 'keep';
  const pair = [
    { text: oldLine, state: oldState },
    { text: newLine, state: newState },
  ];
  const known = now ? (now.supported ? 'known' : 'unknown') : value;

  return (
    <MiniPlayground
      title="Welche Zeile gewinnt?"
      task="Nimm einen unbekannten Wert. Vertausch dann die Reihenfolge."
      onReset={() => {
        setValue('known');
        setFirst(true);
      }}
      controls={
        <>
          <Segmented label="Neuer Wert ist für den Browser" value={value} options={NEW_OPTIONS} onChange={setValue} />
          <Toggle label="Fallback steht zuerst" checked={first} onChange={setFirst} />
        </>
      }
      result={FALLBACK_RESULT[known][first ? 'first' : 'last']}
    >
      <CodeLines
        label="CSS mit Markierung pro Zeile"
        lines={[{ text: '.box {', state: 'plain' }, ...(first ? pair : pair.reverse()), { text: '}', state: 'plain' }]}
      />
      <p className="csx-legend">✓ gilt, – überschrieben, ✗ verworfen</p>
      <LivePreview
        title="Vorschau: Box mit Hintergrundfarbe"
        html={'<div class="box" style="padding: 12px; border-radius: 8px; color: white">Box</div>'}
        css={css}
        minHeight={80}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
