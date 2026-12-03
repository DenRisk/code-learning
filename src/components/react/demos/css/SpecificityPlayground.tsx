'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/specificity.css';

/* ------------------------------------------------------------------ Rechner */
// SPEC-CALC-START
// Spezifität nach Selectors Level 4, Abschnitt 15 (https://www.w3.org/TR/selectors-4/#specificity-rules):
// A = IDs, B = Klassen, Attribute, Pseudoklassen, C = Typen und Pseudo-Elemente. * und Kombinatoren zählen nicht.
// :is(), :not(), :has() = spezifischstes Argument. :where() = 0. :nth-child(An+B of S) = 1 Pseudoklasse + spezifischstes S.

export type Spec = [a: number, b: number, c: number];

export class SpecError extends Error {}

/** Ein komplexer Selektor aus einer Selektorliste: Text und Spezifität */
export interface SpecItem {
  text: string;
  spec: Spec;
}

const ZERO: Spec = [0, 0, 0];
const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);
// Selektor-Argumente mit eigenen Regeln (Shadow DOM, Zeitleiste). Die berechnet dieser kleine Rechner bewusst nicht.
const UNSUPPORTED = new Set(['host', 'host-context', 'slotted', 'current', 'past', 'future', 'cue', 'cue-region']);

export function compareSpec(x: Spec, y: Spec): number {
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
const maxSpec = (list: Spec[]): Spec => list.reduce<Spec>((m, s) => (compareSpec(s, m) > 0 ? s : m), ZERO);
const add = (x: Spec, y: Spec): Spec => [x[0] + y[0], x[1] + y[1], x[2] + y[2]];

/** Prüft optional, ob ein Argument in :is()/:where() gültig ist. Ungültige fallen dort weg (forgiving selector list). */
type Validator = (selector: string) => boolean;

class Parser {
  i = 0;
  constructor(
    private s: string,
    private valid?: Validator,
  ) {}

  private peek(o = 0) {
    return this.s[this.i + o] ?? '';
  }

  private isIdentChar(ch: string) {
    return /[A-Za-z0-9_-]/.test(ch) || ch.charCodeAt(0) >= 0x80 || ch === '\\';
  }

  private readIdent(): string {
    let out = '';
    while (this.i < this.s.length) {
      const ch = this.peek();
      if (ch === '\\') {
        // Escape: bis zu 6 Hexziffern plus ein Leerzeichen, sonst genau ein Zeichen
        const hex = /^[0-9a-fA-F]{1,6}\s?/.exec(this.s.slice(this.i + 1));
        if (hex) {
          out += String.fromCodePoint(parseInt(hex[0], 16) || 0xfffd);
          this.i += 1 + hex[0].length;
        } else if (this.i + 1 < this.s.length) {
          out += this.s[this.i + 1];
          this.i += 2;
        } else throw new SpecError('Der Selektor endet mit einem einzelnen Backslash.');
      } else if (this.isIdentChar(ch)) {
        out += ch;
        this.i++;
      } else break;
    }
    return out;
  }

  /** Überspringt einen String in Anführungszeichen */
  private skipString() {
    const q = this.peek();
    this.i++;
    while (this.i < this.s.length && this.peek() !== q) this.i += this.peek() === '\\' ? 2 : 1;
    if (this.peek() !== q) throw new SpecError('Ein Anführungszeichen wird nicht geschlossen.');
    this.i++;
  }

  /** Liest bis zur passenden Klammer (öffnende ist schon gelesen) und gibt den Inhalt zurück */
  private readBalanced(open: string, close: string): string {
    const start = this.i;
    let depth = 1;
    while (this.i < this.s.length) {
      const ch = this.peek();
      if (ch === '"' || ch === "'") {
        this.skipString();
        continue;
      }
      if (ch === '\\') {
        this.i += 2;
        continue;
      }
      if (ch === open) depth++;
      else if (ch === close && --depth === 0) {
        const inner = this.s.slice(start, this.i);
        this.i++;
        return inner;
      }
      this.i++;
    }
    throw new SpecError(`Eine Klammer „${open}“ wird nicht geschlossen.`);
  }

  /** Selektorliste bis zum Ende oder (inParen) bis zur schließenden Klammer */
  parseList(inParen: boolean): SpecItem[] {
    const items: SpecItem[] = [];
    for (;;) {
      const start = this.i;
      const spec = this.parseComplex();
      const text = this.s.slice(start, this.i).trim();
      if (text) items.push({ text, spec });
      else if (!inParen) throw new SpecError('Leerer Selektor (zum Beispiel ein Komma zu viel).');
      const ch = this.peek();
      if (ch === ',') {
        this.i++;
        continue;
      }
      if (inParen) {
        if (ch !== ')') throw new SpecError('Eine Klammer „(“ wird nicht geschlossen.');
        this.i++;
      } else if (ch === ')') throw new SpecError('Eine Klammer „)“ ist zu viel.');
      return items;
    }
  }

  /** Ein komplexer Selektor: Folge aus einfachen Selektoren und Kombinatoren */
  private parseComplex(): Spec {
    let spec: Spec = [0, 0, 0];
    while (this.i < this.s.length) {
      const ch = this.peek();
      if (ch === ',' || ch === ')') break;
      if (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~') {
        // Kombinatoren zählen nicht
        this.i++;
      } else if (ch === '|' && this.peek(1) === '|') {
        this.i += 2; // Spaltenkombinator
      } else if (ch === '*' || ch === '|' || (this.isIdentChar(ch) && !/[0-9]/.test(ch))) {
        // Typselektor oder *, optional mit Namensraum (ns|E, *|E, |E)
        let isType = false;
        if (ch === '*') this.i++;
        else if (ch !== '|') {
          this.readIdent();
          isType = true;
        }
        if (this.peek() === '|' && this.peek(1) !== '|' && this.peek(1) !== '=') {
          this.i++;
          if (this.peek() === '*') {
            this.i++;
            isType = false;
          } else {
            if (!this.readIdent()) throw new SpecError('Nach „|“ fehlt ein Elementname.');
            isType = true;
          }
        }
        if (isType) spec = add(spec, [0, 0, 1]);
      } else if (ch === '#') {
        this.i++;
        if (!this.readIdent()) throw new SpecError('Nach „#“ fehlt der Name der ID.');
        spec = add(spec, [1, 0, 0]);
      } else if (ch === '.') {
        this.i++;
        if (!this.readIdent()) throw new SpecError('Nach „.“ fehlt der Klassenname.');
        spec = add(spec, [0, 1, 0]);
      } else if (ch === '[') {
        this.i++;
        if (!this.readBalanced('[', ']').trim()) throw new SpecError('Leerer Attributselektor „[]“.');
        spec = add(spec, [0, 1, 0]);
      } else if (ch === ':') {
        spec = add(spec, this.parsePseudo());
      } else if (ch === '&') {
        throw new SpecError('Der Nesting-Selektor „&“ wird hier nicht berechnet.');
      } else {
        throw new SpecError(`Unerwartetes Zeichen „${ch}“.`);
      }
    }
    return spec;
  }

  private parsePseudo(): Spec {
    this.i++;
    const isElement = this.peek() === ':';
    if (isElement) this.i++;
    const name = this.readIdent().toLowerCase();
    if (!name) throw new SpecError('Nach „:“ fehlt der Name der Pseudoklasse.');
    if (UNSUPPORTED.has(name)) throw new SpecError(`„${isElement ? '::' : ':'}${name}“ wird in diesem Rechner nicht berechnet.`);
    const hasArgs = this.peek() === '(';
    if (hasArgs) this.i++;

    if (isElement || LEGACY_PSEUDO_ELEMENTS.has(name)) {
      if (hasArgs) this.readBalanced('(', ')');
      return [0, 0, 1];
    }
    if (!hasArgs) return [0, 1, 0];

    if (name === 'where') {
      this.parseArgs(true);
      return [0, 0, 0];
    }
    if (name === 'is' || name === 'not' || name === 'has') {
      return maxSpec(this.parseArgs(name === 'is').map((x) => x.spec));
    }
    if (name === 'nth-child' || name === 'nth-last-child') {
      const inner = this.readBalanced('(', ')');
      const of = /\sof\s/i.exec(inner);
      if (!of) return [0, 1, 0];
      const sub = new Parser(inner.slice(of.index + of[0].length), this.valid);
      return add([0, 1, 0], maxSpec(sub.parseList(false).map((x) => x.spec)));
    }
    // Alle anderen funktionalen Pseudoklassen (:lang(), :dir(), :nth-of-type() …) zählen als eine Pseudoklasse
    this.readBalanced('(', ')');
    return [0, 1, 0];
  }

  /** Argumente von :is()/:where()/:not()/:has(). Bei :is() und :where() fallen ungültige Argumente weg. */
  private parseArgs(forgiving: boolean): SpecItem[] {
    const items = this.parseList(true);
    return forgiving && this.valid ? items.filter((x) => this.valid!(x.text)) : items;
  }
}

/**
 * Spezifität jedes komplexen Selektors in einer Selektorliste.
 * Wirft SpecError mit einer deutschen Meldung, wenn der Text nicht als Selektor lesbar ist.
 */
export function specificityList(selector: string, valid?: Validator): SpecItem[] {
  if (!selector.trim()) throw new SpecError('Der Selektor ist leer.');
  return new Parser(selector, valid).parseList(false);
}

/** Spezifität eines Selektors. Bei einer Liste: die höchste (welche greift, hängt vom Element ab). */
export function specificity(selector: string, valid?: Validator): Spec {
  return maxSpec(specificityList(selector, valid).map((x) => x.spec));
}

export const formatSpec = (s: Spec) => `(${s[0]}, ${s[1]}, ${s[2]})`;
// SPEC-CALC-END

/* ------------------------------------------------------------------ Playground */

const RULES = [
  { key: 'A', color: '#b0125b', name: 'magenta' },
  { key: 'B', color: '#1d5fb8', name: 'blau' },
  { key: 'C', color: '#17703f', name: 'grün' },
] as const;
const INLINE_COLOR = '#8a4a00';
const BASE_COLOR = '#1e1226';

const HTML = (inline: boolean) => `<main id="app">
  <section class="card card--featured">
    <ul class="list">
      <li class="item">Erster Eintrag</li>
      <li class="item is-active" id="target" data-state="on"${inline ? ` style="color: ${INLINE_COLOR}"` : ''}>Welche Farbe gewinnt?</li>
      <li class="item">Dritter Eintrag</li>
    </ul>
  </section>
</main>`;

// Nur zur Darstellung. Setzt bewusst keine Farbe auf das Ziel, damit nur deine drei Regeln konkurrieren.
const VISUAL_CSS = `body{color:${BASE_COLOR}}
.list{margin:0;padding:0;list-style:none;display:grid;gap:6px}
.item{padding:6px 10px;border-radius:8px;background:#f6f2f8;font-size:15px}
#target{font-size:19px;font-weight:700;background:#fff;box-shadow:0 0 0 2px #d9c6e2}
#target::before{content:"Ziel → ";font-size:13px;font-weight:600}`;

const PRESETS = {
  start: { label: 'Klasse, ID und Typ', sel: ['.list .item', '#target', 'main li'] },
  elf: { label: '11 Klassen gegen 1 ID', sel: ['#target', '.item'.repeat(11), '[id="target"]'] },
  gleich: { label: 'Gleichstand', sel: ['.list .item', '.item.is-active', 'ul > .item'] },
  where: { label: ':is() gegen :where()', sel: [':where(#app, .card) li', ':is(#app, .card) li', '.list li'] },
  not: { label: ':not() und :has()', sel: ['li:not(#gibt-es-nicht)', '.list:has(.is-active) li', 'li:not(.foo, .bar)'] },
  nth: { label: ':nth-child(… of S)', sel: ['li:nth-child(2)', ':nth-child(1 of .is-active)', '.item:nth-child(2 of li)'] },
  liste: { label: 'Selektorliste', sel: ['#nirgends, .item', '.list .item', 'li'] },
} as const;
type PresetKey = keyof typeof PRESETS;

const START = { preset: 'start' as PresetKey, sel: [...PRESETS.start.sel] as string[], swap: false, inline: false };

const COLS = ['ID', 'Klasse', 'Typ'] as const;

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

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

interface RuleInfo {
  key: string;
  color: string;
  name: string;
  selector: string;
  error: string | null;
  items: SpecItem[];
}

interface Measured {
  /** CSS und HTML, für die gemessen wurde. Passt er nicht mehr, ist die Messung veraltet. */
  key: string;
  color: string;
  /** Pro Regel: welche Teile der Selektorliste das Ziel treffen */
  matches: boolean[][];
}

/** Spezifität: Mehrere Selektoren konkurrieren um ein Element. Wer gewinnt, misst der Browser. */
export default function SpecificityPlayground() {
  const [s, setS] = useState(START);
  const [measuredRaw, setM] = useState<Measured | null>(null);
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);

  const rules: RuleInfo[] = useMemo(
    () =>
      RULES.map((r, i) => {
        const selector = s.sel[i];
        const base = { ...r, selector, items: [] as SpecItem[] };
        if (/[{};@<]|\/\*/.test(selector)) return { ...base, error: 'Bitte nur den Selektor eingeben, ohne {, }, ;, @ oder <.' };
        if (selector.length > 200) return { ...base, error: 'Der Selektor ist zu lang (höchstens 200 Zeichen).' };
        if (!selector.trim()) return { ...base, error: 'Der Selektor ist leer. Die Regel wird ignoriert.' };
        if (isClient && !browserAccepts(selector)) {
          return { ...base, error: 'Dein Browser kann diesen Selektor nicht lesen. Er verwirft deshalb die ganze Regel.' };
        }
        try {
          // :not() ist nicht forgiving und erlaubt dieselben Argumente wie :is(). So prüft der Browser jedes Argument einzeln.
          const validArg = isClient ? (t: string) => browserAccepts(`:not(${t})`) : undefined;
          return { ...base, error: null, items: specificityList(selector, validArg) };
        } catch (e) {
          return { ...base, error: e instanceof SpecError ? e.message : 'Der Selektor ist ungültig.' };
        }
      }),
    [s.sel, isClient],
  );

  // Reihenfolge im Stylesheet: normal A, B, C. Umgedreht C, B, A.
  const order = s.swap ? [2, 1, 0] : [0, 1, 2];
  // Ungültige Selektoren kommen nicht ins Stylesheet (der Browser würde die Regel ohnehin verwerfen).
  // So kann eingegebener Text nie aus der Regel ausbrechen.
  const css = order
    .map((i) => rules[i])
    .map((r) =>
      r.error
        ? `/* Regel ${r.key}: ungültig, der Browser verwirft sie */`
        : `/* Regel ${r.key}: ${r.items.map((x) => formatSpec(x.spec)).join(' / ')} */\n${r.selector.trim()} {\n  color: ${r.color}; /* ${r.name} */\n}`,
    )
    .join('\n\n');

  const html = HTML(s.inline);
  const key = `${css}
${html}`;
  // Nur eine Messung zum aktuellen Code zählt. Sonst würden alte Treffer zu neuen Regeln gezeigt.
  const m = measuredRaw?.key === key ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const el = doc.getElementById('target');
      if (!el) return;
      const matches = rules.map((r) =>
        r.items.map((it) => {
          try {
            return el.matches(it.text);
          } catch {
            return false;
          }
        }),
      );
      setM({ key, color: doc.defaultView!.getComputedStyle(el).color, matches });
    },
    [rules, key],
  );

  const setSel = (i: number, v: string) => setS((p) => ({ ...p, sel: p.sel.map((x, j) => (j === i ? v : x)) }));

  // Wirksame Spezifität je Regel: die höchste unter den Teilen der Liste, die das Ziel treffen
  const effective = rules.map((r, i) => {
    const hits = m?.matches[i] ?? [];
    const matching = r.items.filter((_, j) => hits[j]);
    if (r.error || matching.length === 0) return null;
    return matching.reduce<Spec>((best, x) => (compareSpec(x.spec, best) > 0 ? x.spec : best), [0, 0, 0]);
  });

  // Erwarteter Gewinner nach Spezifität und Reihenfolge
  const candidates = order.filter((i) => effective[i]);
  let expected: number | null = null;
  for (const i of candidates) if (expected === null || compareSpec(effective[i]!, effective[expected]!) >= 0) expected = i;

  // Gemessener Gewinner über die berechnete Farbe
  let measured: string | null = null;
  if (m) {
    if (m.color === hexToRgb(INLINE_COLOR)) measured = 'inline';
    else {
      const hit = RULES.findIndex((r) => hexToRgb(r.color) === m.color);
      measured = hit >= 0 ? RULES[hit].key : m.color === hexToRgb(BASE_COLOR) ? 'none' : null;
    }
  }

  const computed: ComputedValue[] = m
    ? [
        { label: 'color', value: m.color, hint: 'getComputedStyle am Ziel' },
        {
          label: 'Gewinner',
          value:
            measured === 'inline' ? 'style-Attribut' : measured === 'none' ? 'keine Regel' : measured ? `Regel ${measured}` : 'unklar',
          hint: 'aus der gemessenen Farbe',
        },
        ...rules.map((r, i) => ({
          label: `Regel ${r.key} trifft`,
          value: r.error ? 'ungültig' : effective[i] ? 'ja' : 'nein',
          hint: 'element.matches()',
        })),
      ]
    : [];

  const result = explain({ rules, effective, order, expected, measured, inline: s.inline });

  return (
    <Playground
      title="Spezifität: Wer gewinnt?"
      task={
        <p>
          Drei Regeln setzen <code>color</code> auf dasselbe Element (<code>#target</code>). Wähle ein Beispiel oder schreib eigene
          Selektoren. Vergleiche die Spezifität und dreh dann die Reihenfolge um oder füge einen Inline-Style hinzu.
        </p>
      }
      onReset={() => setS({ ...START, sel: [...START.sel] })}
      controls={
        <>
          <Select
            label="Beispiel"
            value={s.preset}
            options={(Object.keys(PRESETS) as PresetKey[]).map((k) => ({ value: k, label: PRESETS[k].label }))}
            onChange={(k) => setS((p) => ({ ...p, preset: k, sel: [...PRESETS[k].sel] }))}
          />
          {rules.map((r, i) => (
            <SelectorField key={r.key} rule={r} effective={effective[i]} onChange={(v) => setSel(i, v)} />
          ))}
          <Toggle
            label="Reihenfolge umdrehen"
            hint={s.swap ? 'Im CSS steht jetzt C, B, A.' : 'Im CSS steht A, B, C.'}
            checked={s.swap}
            onChange={(v) => setS((p) => ({ ...p, swap: v }))}
          />
          <Toggle
            label="Inline-Style hinzufügen"
            hint={`style="color: ${INLINE_COLOR}" (braun) am Ziel`}
            checked={s.inline}
            onChange={(v) => setS((p) => ({ ...p, inline: v }))}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Spezifität" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={150} onRender={onRender} />}
      aside={<SpecTable rules={rules} effective={effective} order={order} expected={s.inline ? null : expected} ready={m !== null} />}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css || '/* keine gültige Regel */' },
        { lang: 'html', code: html },
      ]}
      note="Farbe und Treffer misst dein Browser live in der Vorschau. Die Spezifität rechnet ein kleiner Rechner dieser Seite nach den Regeln aus Selectors Level 4 aus. Kennt dein Browser eine Syntax nicht, gilt die Regel als ungültig. Der Rahmen um das Ziel dient nur der Darstellung und steht nicht im Code."
    />
  );
}

function SelectorField({ rule, effective, onChange }: { rule: RuleInfo; effective: Spec | null; onChange: (v: string) => void }) {
  const id = `spec-${rule.key}`;
  const shown = rule.items.length ? rule.items.reduce<Spec>((b, x) => (compareSpec(x.spec, b) > 0 ? x.spec : b), [0, 0, 0]) : null;
  const spec = effective ?? shown;
  const isList = rule.items.length > 1;
  return (
    <div className="pg-field">
      <label htmlFor={id} className="pg-field-head">
        <span>
          <span className="spec-dot" style={{ background: rule.color }} aria-hidden="true" /> Regel {rule.key} ({rule.name})
        </span>
      </label>
      <input
        id={id}
        className="spec-input"
        type="text"
        value={rule.selector}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        aria-invalid={rule.error ? true : undefined}
        aria-describedby={`${id}-info`}
        onChange={(e) => onChange(e.target.value)}
      />
      <p id={`${id}-info`} className={rule.error ? 'spec-error' : 'spec-badge'}>
        {rule.error ? (
          rule.error
        ) : spec ? (
          <>
            {COLS.map((c, k) => (
              <span key={c} className="spec-cell">
                <span className="spec-cell-label">{c}</span> <strong>{spec[k]}</strong>
              </span>
            ))}
            {isList && <span className="spec-list-note">{effective ? 'wirksamer Teil der Liste' : 'höchster Teil der Liste'}</span>}
          </>
        ) : null}
      </p>
    </div>
  );
}

function SpecTable({
  rules,
  effective,
  order,
  expected,
  ready,
}: {
  rules: RuleInfo[];
  effective: (Spec | null)[];
  order: number[];
  expected: number | null;
  ready: boolean;
}) {
  return (
    <div className="pg-diagram spec-table-wrap">
      <table className="spec-table">
        <caption>Spalte für Spalte von links nach rechts vergleichen</caption>
        <thead>
          <tr>
            <th scope="col">Regel</th>
            {COLS.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
            <th scope="col">Position</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r, i) => {
            const e = effective[i];
            return (
              <tr key={r.key} className={expected === i ? 'is-winner' : e ? undefined : 'is-out'}>
                <th scope="row">
                  <span className="spec-dot" style={{ background: r.color }} aria-hidden="true" /> {r.key}
                  {expected === i && <span className="spec-win"> gewinnt</span>}
                </th>
                {e ? e.map((v, k) => <td key={k}>{v}</td>) : <td colSpan={3}>{r.error ? 'ungültig' : ready ? 'trifft nicht' : '…'}</td>}
                <td>{order.indexOf(i) + 1}.</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** In welcher Spalte unterscheiden sich zwei Spezifitäten zuerst? -1 = gleich */
const firstDiff = (x: Spec, y: Spec) => (x[0] !== y[0] ? 0 : x[1] !== y[1] ? 1 : x[2] !== y[2] ? 2 : -1);

function explain({
  rules,
  effective,
  order,
  expected,
  measured,
  inline,
}: {
  rules: RuleInfo[];
  effective: (Spec | null)[];
  order: number[];
  expected: number | null;
  measured: string | null;
  inline: boolean;
}) {
  if (measured === null && !inline) return <p>Die Vorschau wird gemessen …</p>;
  if (inline) {
    return (
      <>
        <p>
          Das <code>style</code>-Attribut gewinnt, egal wie spezifisch die Selektoren sind. In der Kaskade kommt dieser Schritt
          vor der Spezifität: Deklarationen direkt am Element schlagen Deklarationen aus Regeln mit Selektor.
        </p>
        <p>
          Gegen einen Inline-Style hilft nur <code>!important</code> im Stylesheet. Mehr dazu in der Lektion{' '}
          <Link href="/css/kaskade/">Die Kaskade und !important</Link>.
        </p>
      </>
    );
  }
  if (expected === null) {
    return <p>Keine Regel trifft das Ziel. Die Farbe kommt aus dem Grundstil und wird vom Body geerbt.</p>;
  }
  const w = rules[expected];
  const ws = effective[expected]!;
  const others = order.filter((i) => i !== expected && effective[i]);
  const mismatch = measured !== w.key;
  return (
    <>
      <p>
        <strong>Regel {w.key}</strong> gewinnt mit <code>{formatSpec(ws)}</code>.
      </p>
      {others.map((i) => {
        const o = rules[i];
        const os = effective[i]!;
        const d = firstDiff(ws, os);
        if (d === -1) {
          return (
            <p key={o.key}>
              Gegen {o.key}: Gleichstand bei <code>{formatSpec(os)}</code>. Dann entscheidet die Reihenfolge. {w.key} steht im CSS
              später ({order.indexOf(expected) + 1}. statt {order.indexOf(i) + 1}. Regel) und gewinnt.
            </p>
          );
        }
        return (
          <p key={o.key}>
            Gegen {o.key} <code>{formatSpec(os)}</code>:{' '}
            {d === 0 ? 'Schon die ID-Spalte entscheidet' : d === 1 ? 'Die IDs sind gleich, die Klassen-Spalte entscheidet' : 'IDs und Klassen sind gleich, die Typ-Spalte entscheidet'}
            : {ws[d]} &gt; {os[d]}.{' '}
            {[1, 2].some((k) => k > d && os[k] > ws[k]) ? `Dass ${o.key} weiter rechts höhere Zahlen hat, spielt keine Rolle mehr.` : ''}
          </p>
        );
      })}
      {mismatch && measured && (
        <p>
          Achtung: Der Browser misst {measured === 'none' ? 'keine der Regeln' : `Regel ${measured}`} als Gewinner. Der Rechner und
          der Browser sind sich hier nicht einig. Das kann an einer Syntax liegen, die der Rechner vereinfacht.
        </p>
      )}
    </>
  );
}
