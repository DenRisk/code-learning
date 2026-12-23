'use client';

import { useCallback, useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { SpecError, compareSpec, formatSpec, specificity, specificityList, type Spec, type SpecItem } from './specificity';
import '../../../../styles/demos/specificity.css';

// Drei kleine Demos zur Lektion „Spezifität“. Die drei Zahlen rechnet specificity.ts aus.
// Welche Farbe gewinnt, misst der Browser in der Vorschau.

const COLS = ['ID', 'Klasse', 'Typ'] as const;

/* ---------- Gemeinsame Tabelle ---------- */

interface Row {
  selector: string;
  /** Kürzere Schreibweise für die Anzeige */
  short?: string;
  spec: Spec;
  /** Nur im Vergleich: Name und Farbe der Regel */
  rule?: { name: string; hex: string };
  winner?: boolean;
}

/** decisive: Spalte, die den Vergleich entscheidet. -1 = Gleichstand */
function SpecTable({ rows, decisive = -1, caption }: { rows: Row[]; decisive?: number; caption: string }) {
  return (
    <div className="pg-diagram spec-table-wrap">
      <table className="spec-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Selektor</th>
            {COLS.map((c, k) => (
              <th key={c} scope="col" className={decisive === k ? 'is-decisive' : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">
                {r.rule && (
                  <span className="spec-rule">
                    <span className="spec-dot" style={{ background: r.rule.hex }} aria-hidden="true" /> {r.rule.name}
                    {r.winner && <span className="spec-win">&nbsp;✓&nbsp;gewinnt</span>}
                  </span>
                )}
                <code>{r.short ?? r.selector}</code>
              </th>
              {r.spec.map((v, k) => (
                <td key={k} className={decisive === k ? 'is-decisive' : undefined}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- 1. Rechner ---------- */

const EXAMPLES: { sel: string; text: ReactNode }[] = [
  { sel: '#nav a:hover', text: 'Eine ID, eine Pseudoklasse und ein Typ. Jeder Teil zählt in seiner eigenen Spalte.' },
  { sel: 'ul > li + li', text: 'Drei Typen. Die Kombinatoren > und + zählen nicht.' },
  { sel: 'input[type="email"]:focus', text: 'Attribut und Pseudoklasse zählen beide in der Klassen-Spalte.' },
  { sel: 'p::first-line', text: 'Ein Pseudo-Element zählt wie ein Typ.' },
  { sel: '[id="nav"]', text: 'Das ist ein Attributselektor, keine ID. Er zählt nur wie eine Klasse.' },
  { sel: '.btn.btn', text: 'Dieselbe Klasse zweimal: Auch die Wiederholung zählt mit.' },
  { sel: 'h1, #title, .heading', text: 'Eine Liste hat keine gemeinsame Zahl. Jeder Teil zählt für sich.' },
];
const OWN = 'eigen';
const EXAMPLE_OPTIONS = [...EXAMPLES.map((e) => ({ value: e.sel, label: e.sel })), { value: OWN, label: 'Eigener Selektor' }];
const MAX_PARTS = 3;

const subscribe = () => () => {};

/** Prüft einen Selektor mit der Selector-Engine des Browsers */
function browserAccepts(sel: string): boolean {
  try {
    document.createDocumentFragment().querySelector(sel);
    return true;
  } catch {
    return false;
  }
}

function calculate(sel: string, isClient: boolean): { items: SpecItem[]; error: string | null } {
  const fail = (error: string) => ({ items: [], error });
  if (!sel.trim()) return fail('Schreib einen Selektor in das Feld, zum Beispiel .card p.');
  if (/[{};@<]|\/\*/.test(sel)) return fail('Bitte nur den Selektor eingeben, ohne {, }, ;, @ oder <.');
  if (sel.length > 120) return fail('Der Selektor ist zu lang (höchstens 120 Zeichen).');
  if (isClient && !browserAccepts(sel)) return fail('Dein Browser kann diesen Selektor nicht lesen. Er würde die ganze Regel verwerfen.');
  try {
    // :not() ist nicht nachsichtig und erlaubt dieselben Argumente wie :is(). So prüft der Browser jedes Argument einzeln.
    return { items: specificityList(sel, isClient ? (t) => browserAccepts(`:not(${t})`) : undefined), error: null };
  } catch (e) {
    return fail(e instanceof SpecError ? e.message : 'Der Selektor ist ungültig.');
  }
}

export function SpecificityCalcDemo() {
  const [sel, setSel] = useState(EXAMPLES[0].sel);
  const [own, setOwn] = useState(false);
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const id = useId();
  const { items, error } = useMemo(() => calculate(sel, isClient), [sel, isClient]);
  const example = own ? undefined : EXAMPLES.find((e) => e.sel === sel);
  const more = items.length - MAX_PARTS;

  return (
    <MiniPlayground
      title="Spezifität ausrechnen"
      task="Rechne erst im Kopf. Wähle ein Beispiel oder schreib einen eigenen Selektor."
      onReset={() => {
        setSel(EXAMPLES[0].sel);
        setOwn(false);
      }}
      controls={
        <>
          <Select
            label="Beispiel"
            value={example ? example.sel : OWN}
            options={EXAMPLE_OPTIONS}
            onChange={(v) => {
              setOwn(v === OWN);
              if (v !== OWN) setSel(v);
            }}
          />
          <div className="pg-field">
            <label htmlFor={id} className="pg-field-head">
              Selektor
            </label>
            <input
              id={id}
              className="spec-input"
              type="text"
              value={sel}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-invalid={error ? true : undefined}
              onChange={(e) => {
                setSel(e.target.value);
                setOwn(false);
              }}
            />
          </div>
        </>
      }
      result={
        error ??
        example?.text ??
        (items.length > 1 ? (
          'Jeder Teil der Liste zählt für sich.'
        ) : (
          <>
            Der Selektor hat die Spezifität <code>{items[0] && formatSpec(items[0].spec)}</code>.
          </>
        ))
      }
    >
      {items.length > 0 && (
        <SpecTable rows={items.slice(0, MAX_PARTS).map((x) => ({ selector: x.text, spec: x.spec }))} caption="Spezifität des Selektors" />
      )}
      {more > 0 && <p className="spec-small">… und noch {more} mehr</p>}
    </MiniPlayground>
  );
}

/* ---------- Zwei Regeln im Vergleich ---------- */

const RULES = {
  magenta: { name: 'magenta', hex: '#b0125b', rgb: 'rgb(176, 18, 91)' },
  blau: { name: 'blau', hex: '#1d5fb8', rgb: 'rgb(29, 95, 184)' },
} as const;
type RuleName = keyof typeof RULES;

const VISUAL_CSS = 'body{padding:12px 16px}ul{margin:0;padding:0;list-style:none}li{font-size:21px;font-weight:700;line-height:1.4}';

interface DuelRule {
  rule: RuleName;
  selector: string;
  short?: string;
}

/** Vergleicht zwei Regeln. Reihenfolge im Array = Reihenfolge im CSS. */
function duel(rules: [DuelRule, DuelRule]) {
  const [x, y] = rules.map((r) => specificity(r.selector));
  const diff = compareSpec(x, y);
  return {
    specs: [x, y],
    /** Bei Gleichstand gewinnt die spätere Regel */
    winner: diff > 0 ? 0 : 1,
    decisive: x.findIndex((v, k) => v !== y[k]),
  };
}

interface DuelProps {
  title: string;
  task: ReactNode;
  controls: ReactNode;
  html: string;
  rules: [DuelRule, DuelRule];
  result: ReactNode;
  onReset: () => void;
}

function DuelFrame({ title, task, controls, html, rules, result, onReset }: DuelProps) {
  const [measured, setMeasured] = useState<string | null>(null);
  const { specs, winner, decisive } = duel(rules);
  const css = rules.map((r) => `${r.selector} {\n  color: ${RULES[r.rule].hex}; /* ${r.rule} */\n}`).join('\n\n');

  const onRender = useCallback((doc: Document) => {
    const el = doc.getElementById('ziel');
    if (el && doc.defaultView) setMeasured(doc.defaultView.getComputedStyle(el).color);
  }, []);
  const measuredRule = rules.find((r) => RULES[r.rule].rgb === measured);

  return (
    <MiniPlayground
      title={title}
      task={task}
      onReset={onReset}
      controls={controls}
      result={result}
      details={[
        {
          label: 'Messwert',
          content: (
            <>
              <Facts items={[{ label: 'Berechnete Farbe', value: measured ? `${measured}${measuredRule ? `, ${measuredRule.rule}` : ''}` : '…' }]} />
              <p>Die Farbe misst dein Browser. Die Zahlen in der Tabelle rechnet die Demo selbst aus.</p>
            </>
          ),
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
      <LivePreview title={`Vorschau: ${title}`} html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={54} onRender={onRender} />
      <SpecTable
        caption="Beide Regeln in der Reihenfolge, in der sie im CSS stehen"
        decisive={decisive}
        rows={rules.map((r, i) => ({ selector: r.selector, short: r.short, spec: specs[i], rule: RULES[r.rule], winner: winner === i }))}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Spalte für Spalte ---------- */

const DUEL_HTML = `<ul class="list">
  <li class="item active" id="ziel">Welche Farbe gewinnt?</li>
</ul>`;

const PAIRS = {
  typ: { label: '1 Klasse gegen 2 Typen', a: '.item', b: 'ul li' },
  elf: { label: '1 ID gegen 11 Klassen', a: '#ziel', b: '.item'.repeat(11) },
  attr: { label: '#ziel gegen [id="ziel"]', a: '#ziel', b: '[id="ziel"]' },
  rest: { label: 'Gleich viele Klassen, ein Typ mehr', a: '.list li', b: '.item' },
  gleich: { label: 'Gleichstand', a: '.list .item', b: '.item.active' },
} as const;
type PairKey = keyof typeof PAIRS;
const PAIR_OPTIONS = (Object.keys(PAIRS) as PairKey[]).map((k) => ({ value: k, label: PAIRS[k].label }));

const DECIDES = ['Die ID-Spalte entscheidet', 'Die Klassen-Spalte entscheidet', 'Die Typ-Spalte entscheidet'];

export function SpecificityDuelDemo() {
  const [pair, setPair] = useState<PairKey>('typ');
  const [swap, setSwap] = useState(false);
  const p = PAIRS[pair];
  const a: DuelRule = { rule: 'magenta', selector: p.a };
  const b: DuelRule = { rule: 'blau', selector: p.b, short: pair === 'elf' ? '.item.item… ×11' : undefined };
  const rules: [DuelRule, DuelRule] = swap ? [b, a] : [a, b];
  const { specs, winner, decisive } = duel(rules);
  const [w, l] = [specs[winner], specs[1 - winner]];
  const ignored = decisive >= 0 && l.some((v, k) => k > decisive && v > w[k]);

  return (
    <DuelFrame
      title="Wer gewinnt?"
      task="Sag vorher, welche Farbe gewinnt. Tausch danach die Reihenfolge."
      onReset={() => {
        setPair('typ');
        setSwap(false);
      }}
      controls={
        <>
          <Select label="Zwei Regeln für denselben Text" value={pair} options={PAIR_OPTIONS} onChange={setPair} />
          <Toggle label="Reihenfolge im CSS tauschen" checked={swap} onChange={setSwap} />
        </>
      }
      html={DUEL_HTML}
      rules={rules}
      result={
        decisive < 0 ? (
          'Alle drei Zahlen sind gleich. Dann gewinnt die untere Regel.'
        ) : (
          <>
            {DECIDES[decisive]}: {w[decisive]} ist mehr als {l[decisive]}.
            {ignored && ' Die Zahlen rechts davon zählen nicht mehr.'}
          </>
        )
      }
    />
  );
}

/* ---------- 3. :is() und :where() ---------- */

const WRAP_HTML = `<div class="card">
  <ul class="list">
    <li id="ziel">Welche Farbe gewinnt?</li>
  </ul>
</div>`;

const WRAP_OPTIONS = [
  { value: 'is' as const, label: ':is()' },
  { value: 'where' as const, label: ':where()' },
];

export function SpecificityIsWhereDemo() {
  const [wrap, setWrap] = useState<'is' | 'where'>('is');
  const [withId, setWithId] = useState(false);

  return (
    <DuelFrame
      title="Eine ID in der Liste"
      task="Schreib #kopf mit in die Klammer. Wechsle danach zu :where()."
      onReset={() => {
        setWrap('is');
        setWithId(false);
      }}
      controls={
        <>
          <Segmented label="Pseudoklasse in der ersten Regel" value={wrap} options={WRAP_OPTIONS} onChange={setWrap} />
          <Toggle label="#kopf in der Klammer" checked={withId} onChange={setWithId} />
        </>
      }
      html={WRAP_HTML}
      rules={[
        { rule: 'magenta', selector: `:${wrap}(${withId ? '#kopf, ' : ''}.card) li` },
        { rule: 'blau', selector: '.list li' },
      ]}
      result={
        wrap === 'where' ? (
          <>
            <code>:where()</code> zählt immer 0{withId ? ', auch mit einer ID in der Klammer' : ''}. Übrig bleibt nur <code>li</code>.
          </>
        ) : withId ? (
          <>
            <code>:is()</code> zählt wie sein stärkstes Argument, die ID. Dabei gibt es <code>#kopf</code> auf der Seite gar nicht.
          </>
        ) : (
          <>
            <code>:is(.card)</code> zählt wie <code>.card</code>. Beide Regeln sind gleich stark, also gewinnt die untere.
          </>
        )
      }
    />
  );
}
