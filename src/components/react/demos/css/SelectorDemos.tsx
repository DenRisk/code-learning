'use client';

import { useCallback, useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/selectors.css';

// Vier kleine Demos zur Lektion „Selektoren“. Die Treffer zählt der Browser in der Vorschau mit querySelectorAll.

const markRule = (sel: string) => `${sel} {
  outline: 3px solid #c21366;
  background-color: #fde3ee;
}`;

/** Kurzbeschreibung eines Elements: tag#id.klasse */
function describe(el: Element): string {
  return el.localName + (el.id ? `#${el.id}` : '') + Array.from(el.classList, (c) => `.${c}`).join('');
}

/** Zählt die Treffer eines gültigen Selektors in der Vorschau. null = noch nicht gemessen */
function useHits(sel: string | null) {
  const [m, setM] = useState<{ sel: string; hits: string[] } | null>(null);
  const onRender = useCallback(
    (doc: Document) => {
      // Die Vorschau ist nur zum Anschauen: keine Klicks, kein Fokus, keine Navigation
      if (!doc.body.inert) doc.body.inert = true;
      if (sel === null) return;
      try {
        // Der <head> der Vorschau gehört nicht zum gezeigten HTML
        const hits = Array.from(doc.querySelectorAll(sel))
          .filter((el) => !el.closest('head'))
          .map(describe);
        setM((p) => (p && p.sel === sel && p.hits.join() === hits.join() ? p : { sel, hits }));
      } catch {
        // Ungültige Selektoren sind vorher aussortiert
      }
    },
    [sel],
  );
  return { hits: m && m.sel === sel ? m.hits : null, onRender };
}

function HitCount({ hits }: { hits: string[] | null }) {
  return <strong>{hits ? (hits.length === 0 ? 'Kein Treffer.' : `${hits.length} Treffer.`) : '…'}</strong>;
}

interface FixedProps {
  title: string;
  task: ReactNode;
  controls: ReactNode;
  sel: string;
  html: string;
  /** Nur zur Darstellung. Setzt weder outline noch background, damit die Markierung immer sichtbar ist. */
  look: string;
  minHeight: number;
  text: ReactNode;
  onReset: () => void;
}

/** Demo mit festen Selektoren: Vorschau mit Markierung, Zahl der Treffer und ein Satz dazu */
function HitDemo({ title, task, controls, sel, html, look, minHeight, text, onReset }: FixedProps) {
  const { hits, onRender } = useHits(sel);
  const css = markRule(sel);
  return (
    <MiniPlayground
      title={title}
      task={task}
      onReset={onReset}
      controls={controls}
      result={
        <>
          <HitCount hits={hits} /> {text}
        </>
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              <MiniCode lang="css" code={css} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title={`Vorschau: ${title}`} html={html} css={`${look}\n${css}`} minHeight={minHeight} onRender={onRender} />
    </MiniPlayground>
  );
}

const LABEL_LOOK = 'font:12.5px Consolas,Menlo,monospace;color:#5b4a63';

/* ---------- 1. Das Leerzeichen ---------- */

const SPACE_HTML = `<nav>
  <a class="link active">Start</a>
  <a class="link">Kurse
    <b class="active">neu</b>
  </a>
</nav>`;
const SPACE_LOOK = `body{padding:14px}
a{display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid #b9a5c4;border-radius:8px}
a+a{margin-top:12px}
b{display:flex;align-items:center;gap:8px;margin-left:auto;padding:4px 10px;border:1px solid #b9a5c4;border-radius:8px}
a::before,b::before{content:attr(class);${LABEL_LOOK};font-weight:400}`;

type SpaceSel = '.link.active' | '.link .active';
const SPACE_OPTIONS = [
  { value: '.link.active' as const, label: '.link.active' },
  { value: '.link .active' as const, label: '.link .active' },
];

export function SelectorSpaceDemo() {
  const [sel, setSel] = useState<SpaceSel>('.link.active');
  return (
    <HitDemo
      title="Ein Leerzeichen macht den Unterschied"
      task="Die Klassen stehen klein vor dem Text. Welches Element wird markiert?"
      onReset={() => setSel('.link.active')}
      controls={<Segmented label="Selektor" value={sel} options={SPACE_OPTIONS} onChange={setSel} />}
      sel={sel}
      html={SPACE_HTML}
      look={SPACE_LOOK}
      minHeight={130}
      text={
        sel === '.link.active'
          ? 'Ohne Leerzeichen müssen beide Klassen am selben Element stehen.'
          : 'Mit Leerzeichen muss .active in einem Element .link stecken.'
      }
    />
  );
}

/* ---------- 2. Kombinatoren ---------- */

const COMB_HTML = `<article>
  <h2>Kurse</h2>
  <p class="lead">Neu im Mai</p>
  <p>Für Anfänger</p>
  <p>Zum <a href="/plan">Plan</a></p>
</article>`;
const COMB_LOOK = `body{padding:12px}
article{display:grid;gap:8px;padding:8px;border:1px solid #b9a5c4;border-radius:8px}
article::before{content:"article";${LABEL_LOOK}}
h2,p{display:flex;align-items:center;gap:6px;margin:0;padding:2px 8px;border:1px solid #d9c6e2;border-radius:6px;font-size:15px;font-weight:400}
a{padding:0 6px;border:1px solid #d9c6e2;border-radius:6px;color:#9d0f50}
h2::before{content:"h2";${LABEL_LOOK}}
p::before{content:"p";${LABEL_LOOK}}
.lead::before{content:"p.lead"}
a::before{content:"a ";${LABEL_LOOK}}`;

const COMBS = {
  'article a': 'Das Leerzeichen heißt: irgendwo in article, egal wie tief.',
  'article > a': 'Der Link liegt eine Ebene zu tief. Er ist ein Kind von p, nicht von article.',
  'article > p': 'Alle drei Absätze sind direkte Kinder von article.',
  'h2 + p': 'Nur ein Absatz kommt direkt nach h2.',
  '.lead ~ p': 'Alle Absätze nach .lead, aber nicht .lead selbst.',
} as const;
type CombSel = keyof typeof COMBS;
const COMB_OPTIONS = (Object.keys(COMBS) as CombSel[]).map((k) => ({ value: k, label: k }));

export function SelectorCombinatorDemo() {
  const [sel, setSel] = useState<CombSel>('article a');
  return (
    <HitDemo
      title="Wen trifft der Kombinator?"
      task="Zeig erst selbst auf die Treffer. Wechsle dann den Selektor."
      onReset={() => setSel('article a')}
      controls={<Select label="Selektor" value={sel} options={COMB_OPTIONS} onChange={setSel} />}
      sel={sel}
      html={COMB_HTML}
      look={COMB_LOOK}
      minHeight={190}
      text={COMBS[sel]}
    />
  );
}

/* ---------- 3. Attributselektoren ---------- */

const ATTR_HTML = `<a href="/plan.pdf">Plan</a>
<a href="/PREISE.PDF">Preise</a>
<a href="https://example.com">Partner</a>
<a href="mailto:team@example.com">Mail</a>`;
const ATTR_LOOK = `body{display:grid;gap:10px;padding:14px}
a{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 10px;padding:4px 10px;border-radius:6px;color:#9d0f50;font-size:15px;text-decoration:none}
a::after{content:attr(href);${LABEL_LOOK}}`;

const ATTRS = {
  ende: { sel: 'href$=".pdf"', text: '$= prüft das Ende der Adresse.' },
  anfang: { sel: 'href^="https"', text: '^= prüft den Anfang der Adresse.' },
  teil: { sel: 'href*="example"', text: '*= sucht irgendwo in der Adresse, auch in der Mail-Adresse.' },
  gleich: { sel: 'href="/plan.pdf"', text: '= verlangt genau diesen Wert.' },
} as const;
type AttrKey = keyof typeof ATTRS;
const ATTR_OPTIONS = (Object.keys(ATTRS) as AttrKey[]).map((k) => ({ value: k, label: `a[${ATTRS[k].sel}]` }));

export function SelectorAttributeDemo() {
  const [key, setKey] = useState<AttrKey>('ende');
  const [flag, setFlag] = useState(false);
  return (
    <HitDemo
      title="Links über ihre Adresse finden"
      task="Ein PDF fehlt. Schalte das Flag i dazu und probier die anderen Formen."
      onReset={() => {
        setKey('ende');
        setFlag(false);
      }}
      controls={
        <>
          <Select label="Selektor" value={key} options={ATTR_OPTIONS} onChange={setKey} />
          <Toggle label="Flag i vor der Klammer" checked={flag} onChange={setFlag} />
        </>
      }
      sel={`a[${ATTRS[key].sel}${flag ? ' i' : ''}]`}
      html={ATTR_HTML}
      look={ATTR_LOOK}
      minHeight={160}
      text={
        <>
          {ATTRS[key].text}{' '}
          {flag
            ? 'Mit i ist Groß- und Kleinschreibung egal.'
            : key === 'ende' && 'PREISE.PDF fehlt, denn Groß- und Kleinschreibung zählt.'}
        </>
      }
    />
  );
}

/* ---------- 4. Eigener Selektor, von rechts nach links gelesen ---------- */

const TEST_HTML = `<nav class="menu">
  <a class="link active" href="/">Start</a>
  <a class="link" href="/kurse">Kurse</a>
</nav>
<article>
  <h2>Angebot</h2>
  <p class="lead">Neu im Mai</p>
  <p>Zum <a href="/PLAN.PDF">Plan</a> und
    zum <a href="https://example.com">Partner</a></p>
</article>
<label for="mail">E-Mail</label>
<input id="mail" type="email">`;
const TEST_LOOK = `body{padding:12px 14px;font-size:15px;line-height:1.4}
nav{display:flex;gap:14px}
a{color:#9d0f50}
h2{margin:8px 0 4px;font-size:17px}
p{margin:0 0 5px}
input{width:120px;margin-left:6px;font:inherit}`;

const TEST_SELECTORS = ['article p a', '.menu > .link', 'label + input', 'h2, p:hovr', ':is(h2, p:hovr)'] as const;
const OWN = 'eigen';
const TEST_OPTIONS = [...TEST_SELECTORS.map((s) => ({ value: s as string, label: s as string })), { value: OWN, label: 'Eigener Selektor' }];

type Comb = ' ' | '>' | '+' | '~';

interface Complex {
  text: string;
  compounds: string[];
  /** combs[k] steht zwischen compounds[k] und compounds[k + 1] */
  combs: Comb[];
}

/**
 * Zerlegt eine Selektorliste in komplexe Selektoren und diese in Compounds und Kombinatoren.
 * Klammern, Attributwerte und Escapes werden übersprungen. Gibt null zurück, wenn etwas nicht geschlossen wird.
 * Nur für die Anzeige. Ob der Selektor gültig ist, entscheidet der Browser.
 */
function splitSelector(s: string): Complex[] | null {
  const list: Complex[] = [];
  let compounds: string[] = [];
  let combs: Comb[] = [];
  let cur = '';
  let start = 0;
  let pending: Comb | null = null;
  let depth = 0;
  let quote: string | null = null;

  const add = (text: string) => {
    if (cur === '' && compounds.length > 0) {
      combs.push(pending ?? ' ');
      pending = null;
    }
    cur += text;
  };
  const endCompound = () => {
    if (cur) compounds.push(cur);
    cur = '';
  };
  const endComplex = (end: number) => {
    endCompound();
    list.push({ text: s.slice(start, end).trim(), compounds, combs });
    compounds = [];
    combs = [];
    pending = null;
    start = end + 1;
  };

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\') {
      if (i + 1 >= s.length) return null;
      add(ch + s[i + 1]);
      i++;
    } else if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      add(ch);
    } else if (ch === '[' || ch === '(') {
      add(ch);
      depth++;
    } else if (ch === ']' || ch === ')') {
      depth--;
      if (depth < 0) return null;
      cur += ch;
    } else if (depth > 0) {
      // In [] und () gehört alles zum aktuellen Compound
      cur += ch;
    } else if (ch === ',') {
      endComplex(i);
    } else if (/\s/.test(ch)) {
      if (cur) endCompound();
      if (compounds.length && !pending) pending = ' ';
    } else if (ch === '>' || ch === '+' || ch === '~') {
      endCompound();
      pending = ch;
    } else {
      add(ch);
    }
  }
  if (quote || depth !== 0) return null;
  endComplex(s.length);
  return list;
}

/** Prüft einen Selektor mit der Selector-Engine des Browsers */
function browserAccepts(sel: string): boolean {
  try {
    document.createDocumentFragment().querySelector(sel);
    return true;
  } catch {
    return false;
  }
}

function check(sel: string, isClient: boolean): { error: string | null; parts: Complex[] } {
  const fail = (error: string) => ({ error, parts: [] });
  if (!sel.trim()) return fail('Schreib einen Selektor in das Feld, zum Beispiel .lead.');
  if (/[{};@<]|\/\*/.test(sel)) return fail('Bitte nur den Selektor eingeben, ohne {, }, ;, @ oder <.');
  if (sel.length > 120) return fail('Der Selektor ist zu lang (höchstens 120 Zeichen).');
  const parts = splitSelector(sel);
  if (!parts) return fail('Eine Klammer oder ein Anführungszeichen ist nicht geschlossen.');
  if (isClient && !browserAccepts(sel)) {
    const bad = parts.filter((c) => !c.text || !browserAccepts(c.text)).map((c) => c.text || '(leer)');
    return fail(
      parts.length > 1 && bad.length < parts.length
        ? `${bad.join(', ')} ist ungültig. Deshalb fällt die ganze Regel weg, auch für die anderen Teile.`
        : 'Dein Browser kann diesen Selektor nicht lesen. Er verwirft die ganze Regel.',
    );
  }
  return { error: null, parts };
}

/** el: schon geprüftes Element, c: das gesuchte Element links davon im Selektor */
const COMB_TEXT: Record<Comb, (el: ReactNode, c: ReactNode) => ReactNode> = {
  ' ': (el, c) => <>Liegt {el} irgendwo in {c}?</>,
  '>': (el, c) => <>Ist {c} das Elternelement von {el}?</>,
  '+': (el, c) => <>Steht {c} direkt vor {el}?</>,
  '~': (el, c) => <>Steht {c} irgendwo vor {el}?</>,
};
const MAX_STEPS = 4;

/** Die Fragen des Browsers für einen Selektor. Bei einer Liste nur für den ersten Teil. */
function RightToLeft({ parts }: { parts: Complex[] }) {
  const first = parts[0];
  if (!first || first.compounds.length === 0) return <p className="sel-small">Erst mit einem gültigen Selektor gibt es Fragen.</p>;
  const questions = first.compounds
    .slice(0, -1)
    .map((comp, k) => COMB_TEXT[first.combs[k] ?? ' '](<code>{first.compounds[k + 1]}</code>, <code>{comp}</code>))
    .reverse();
  const shown = questions.slice(0, MAX_STEPS - 1);
  return (
    <>
      <ol className="sel-steps">
        <li>
          Passt das Element selbst zu <code>{first.compounds[first.compounds.length - 1]}</code>?
        </li>
        {shown.map((q, k) => (
          <li key={k}>{q}</li>
        ))}
      </ol>
      {questions.length > shown.length && <p className="sel-small">… und noch {questions.length - shown.length} mehr</p>}
      {parts.length > 1 && (
        <p className="sel-small">
          Das gilt für den ersten Teil, <code>{first.text}</code>. Die anderen Teile prüft der Browser genauso.
        </p>
      )}
    </>
  );
}

const MAX_NAMES = 5;
const subscribe = () => () => {};

export function SelectorTesterDemo() {
  const [raw, setRaw] = useState<string>(TEST_SELECTORS[0]);
  const [own, setOwn] = useState(false);
  const [view, setView] = useState<'treffer' | 'lesen'>('treffer');
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const id = useId();
  const { error, parts } = useMemo(() => check(raw, isClient), [raw, isClient]);
  const sel = raw.trim();
  const { hits, onRender } = useHits(error ? null : sel);
  // Nur Selektoren, die der Browser gelesen hat, kommen ins Stylesheet
  const css = error ? '' : markRule(sel);
  const known = !own && (TEST_SELECTORS as readonly string[]).includes(raw);
  const rest = hits ? hits.length - MAX_NAMES : 0;

  return (
    <MiniPlayground
      title="Eigenen Selektor testen"
      onReset={() => {
        setRaw(TEST_SELECTORS[0]);
        setOwn(false);
        setView('treffer');
      }}
      controls={
        <>
          <Select
            label="Beispiel"
            value={known ? raw : OWN}
            options={TEST_OPTIONS}
            onChange={(v) => {
              setOwn(v === OWN);
              if (v !== OWN) setRaw(v);
            }}
          />
          <div className="pg-field">
            <label htmlFor={id} className="pg-field-head">
              Selektor
            </label>
            <input
              id={id}
              className="sel-input"
              type="text"
              value={raw}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-invalid={error ? true : undefined}
              onChange={(e) => {
                setRaw(e.target.value);
                setOwn(false);
              }}
            />
          </div>
        </>
      }
      result={
        error ?? (
          <>
            <HitCount hits={hits} />{' '}
            {hits && hits.length > 0 && (
              <>
                <code>{hits.slice(0, MAX_NAMES).join(', ')}</code>
                {rest > 0 && ` und noch ${rest} mehr`}
              </>
            )}
            {/::|:(before|after|first-line|first-letter)\b/i.test(sel) && 'Pseudoelemente findet querySelectorAll() nie.'}
          </>
        )
      }
      details={[{ label: 'HTML der Vorschau', content: <MiniCode lang="html" code={TEST_HTML} /> }]}
    >
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          {
            id: 'treffer',
            label: 'Treffer',
            content: <LivePreview title="Vorschau: Menü, Artikel und Eingabefeld" html={TEST_HTML} css={`${TEST_LOOK}\n${css}`} minHeight={150} onRender={onRender} />,
          },
          { id: 'lesen', label: 'Von rechts gelesen', content: <RightToLeft parts={parts} /> },
        ]}
      />
    </MiniPlayground>
  );
}
