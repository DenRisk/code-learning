'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/supports.css';

// „Was versteht dieser Browser?“
// - Jede Prüfung läuft zweimal: einmal als CSS.supports() in JavaScript, einmal als echte @supports-Regel in der Vorschau.
//   Ob der Block der @supports-Regel greift, misst die Demo mit getComputedStyle.
// - Der Kaskaden-Fallback (zwei Deklarationen derselben Eigenschaft) wird im CSSOM und mit getComputedStyle gemessen.
// - Eigene Eingaben gehen nur als Text in CSS.supports() und in den Kopf einer @supports-Regel.
//   Vorher prüft validate(): keine Klammern { }, kein ;, kein <, keine Kommentare, keine url().

/* ------------------------------------------------------------------ feste Prüfungen */

interface Check {
  key: string;
  /** So steht der Aufruf in JavaScript */
  call: string;
  /** Bedingung für @supports */
  cond: string;
  run: (c: typeof CSS) => boolean;
}

const decl = (key: string, prop: string, value: string): Check => ({
  key,
  call: `CSS.supports('${prop}', '${value}')`,
  cond: `(${prop}: ${value})`,
  run: (c) => c.supports(prop, value),
});
const cond = (key: string, text: string): Check => ({
  key,
  call: `CSS.supports('${text}')`,
  cond: text,
  run: (c) => c.supports(text),
});

const CHECKS: Check[] = [
  decl('grid', 'display', 'grid'),
  cond('has', 'selector(:has(a))'),
  cond('oklch', '(color: oklch(50% 0.1 200))'),
  cond('colr', 'font-tech(color-COLRv1)'),
  cond('woff2', 'font-format(woff2)'),
  decl('cq', 'container-type', 'inline-size'),
  decl('anchor', 'anchor-name', '--a'),
  decl('balance', 'text-wrap', 'balance'),
  decl('fake', 'banana-mode', 'on'),
];

/* ------------------------------------------------------------------ eigene Prüfung */

type Mode = 'decl' | 'cond';

interface Preset {
  label: string;
  mode: Mode;
  prop?: string;
  value?: string;
  cond?: string;
  /** Was hier passiert (fest geschrieben, wird mit der Messung verglichen) */
  text: ReactNode;
}

const PRESETS = {
  dvh: {
    label: 'Eigenschaft + Wert: height: 100dvh',
    mode: 'decl',
    prop: 'height',
    value: '100dvh',
    text: (
      <p>
        Ein normaler Test mit Eigenschaft und Wert. JavaScript und <code>@supports</code> prüfen dasselbe: ob der Browser die
        Deklaration <code>height: 100dvh</code> parsen kann.
      </p>
    ),
  },
  tippfehler: {
    label: 'Tippfehler im Wert: display: gird',
    mode: 'decl',
    prop: 'display',
    value: 'gird',
    text: (
      <p>
        <code>gird</code> ist kein Wert von <code>display</code>. Für den Browser ist ein Tippfehler dasselbe wie ein unbekanntes
        Feature: <code>false</code>. Eine Fehlermeldung gibt es nicht.
      </p>
    ),
  },
  ohneWert: {
    label: 'Falle: Eigenschaft ohne Wert',
    mode: 'cond',
    cond: '(anchor-name)',
    text: (
      <p>
        <code>(anchor-name)</code> ist keine Deklaration, denn der Doppelpunkt und der Wert fehlen. Laut Spezifikation passt das nur
        auf die Auffangregel <code>&lt;general-enclosed&gt;</code>, und die ist immer <code>false</code>. Das gilt auch in einem
        Browser, der <code>anchor-name</code> kennt. Die Regel bleibt im CSSOM, ihr Block greift aber nie.
      </p>
    ),
  },
  ohneKlammern: {
    label: 'Falle: Deklaration ohne Klammern',
    mode: 'cond',
    cond: 'display: grid',
    text: (
      <>
        <p>
          <code>CSS.supports(&apos;display: grid&apos;)</code> ist <code>true</code>. Die Funktion versucht es laut Spezifikation
          ein zweites Mal mit Klammern drumherum.
        </p>
        <p>
          <code>@supports display: grid {'{ … }'}</code> ist dagegen ungültig. Der Browser verwirft die ganze Regel mit ihrem Block.
          Sie taucht im CSSOM gar nicht erst auf.
        </p>
      </>
    ),
  },
  gemischt: {
    label: 'Falle: and und or ohne Klammern',
    mode: 'cond',
    cond: '(display: grid) and (gap: 1rem) or (color: red)',
    text: (
      <p>
        <code>and</code> und <code>or</code> dürfen laut Spezifikation nicht ohne zusätzliche Klammern gemischt werden. Die
        Bedingung ist ungültig, die ganze <code>@supports</code>-Regel fällt weg. Richtig wäre z.B.{' '}
        <code>((display: grid) and (gap: 1rem)) or (color: red)</code>.
      </p>
    ),
  },
  customProp: {
    label: 'Falle: Custom Property testen',
    mode: 'decl',
    prop: '--brand',
    value: 'oklch(50% 0.1 200)',
    text: (
      <p>
        Eine Custom Property akzeptiert fast jeden Wert. Der Browser prüft nicht, ob <code>oklch()</code> darin eine Farbe ist. Der Test
        ist deshalb auch in einem Browser ohne <code>oklch()</code> <code>true</code> und sagt nichts über die Farbe aus. Teste die
        Eigenschaft, die den Wert am Ende benutzt, also <code>(color: oklch(…))</code>. Mehr in{' '}
        <Link href="/css/custom-properties/">Custom Properties</Link>.
      </p>
    ),
  },
  isForgiving: {
    label: 'Falle: :is() mit unbekanntem Selektor',
    mode: 'cond',
    cond: 'selector(:is(:banana))',
    text: (
      <p>
        <code>:is()</code> parst seine Liste nachsichtig: Ein unbekanntes Argument macht den Selektor nicht ungültig. Laut CSS
        Conditional 4 gilt er für <code>selector()</code> trotzdem als <strong>nicht</strong> unterstützt. Sonst wäre jeder Test mit{' '}
        <code>:is(…)</code> wertlos.
      </p>
    ),
  },
  not: {
    label: 'not: Fallback für fehlendes Feature',
    mode: 'cond',
    cond: 'not (anchor-name: --a)',
    text: (
      <p>
        <code>not</code> dreht das Ergebnis um. Der Block greift also nur in Browsern <strong>ohne</strong> Anchor Positioning. Achtung:
        Ein Browser, der <code>@supports</code> selbst nicht kennt, überspringt auch diesen Block. Fallbacks gehören deshalb besser
        außerhalb von <code>@supports</code>.
      </p>
    ),
  },
  atRule: {
    label: 'at-rule(): gibt es @starting-style?',
    mode: 'cond',
    cond: 'at-rule(@starting-style)',
    text: (
      <p>
        <code>at-rule()</code> kommt aus CSS Conditional 5 und fragt, ob der Browser eine At-Regel kennt. Kennt er die Funktion
        selbst nicht, ist sie für ihn <code>&lt;general-enclosed&gt;</code> und damit <code>false</code>. Die Regel bleibt gültig,
        ihr Block greift dann nur nicht.
      </p>
    ),
  },
  eigen: {
    label: 'Eigene Eingabe',
    mode: 'cond',
    text: null,
  },
} satisfies Record<string, Preset>;

type PresetKey = keyof typeof PRESETS;
const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[];

/* ------------------------------------------------------------------ Kaskaden-Fallback */

interface Pair {
  label: string;
  prop: 'color' | 'background-color';
  first: string;
  second: string;
  text: ReactNode;
}

const PAIRS = {
  oklch: {
    label: 'Hex, dann oklch()',
    prop: 'color',
    first: '#c21366',
    second: 'oklch(55% 0.2 0)',
    text: (
      <p>
        Der klassische Fallback: erst ein Wert, den jeder Browser kennt, dann der neue. Kennt dein Browser <code>oklch()</code>, gewinnt
        die zweite Deklaration einfach durch ihre Position. Kennt er sie nicht, verwirft er sie beim Parsen, und die erste bleibt.
      </p>
    ),
  },
  vertauscht: {
    label: 'Falle: Reihenfolge vertauscht',
    prop: 'color',
    first: 'oklch(55% 0.2 0)',
    second: '#c21366',
    text: (
      <p>
        Hier steht der Fallback zuletzt. Beide Deklarationen sind gültig, also gewinnt die spätere. Der neue Wert kommt nie zum Zug,
        auch nicht in Browsern, die ihn können.
      </p>
    ),
  },
  unsinn: {
    label: 'Ungültiger Wert',
    prop: 'color',
    first: '#2f6fb0',
    second: 'banana',
    text: (
      <p>
        <code>banana</code> ist keine Farbe. Der Parser verwirft die zweite Deklaration. Im CSSOM steht nur noch die erste. Für den
        Browser gibt es keinen Unterschied zwischen „Tippfehler“ und „zu neu“.
      </p>
    ),
  },
  colorMix: {
    label: 'Hex, dann color-mix()',
    prop: 'background-color',
    first: '#fde7c8',
    second: 'color-mix(in oklch, #fde7c8, #bfe0ff)',
    text: (
      <p>
        Dasselbe Muster mit <code>color-mix()</code>. Nur eine der beiden Deklarationen landet im CSSOM: die letzte, die der Browser
        parsen kann.
      </p>
    ),
  },
} satisfies Record<string, Pair>;

type PairKey = keyof typeof PAIRS;
const PAIR_KEYS = Object.keys(PAIRS) as PairKey[];

/* ------------------------------------------------------------------ Eingaben prüfen */

const MAX_LEN = 160;
const PROP_RE = /^(--[A-Za-z0-9_-]+|-?[A-Za-z][A-Za-z0-9-]*)$/;

/** Gibt eine Fehlermeldung zurück oder null. Nur was hier durchkommt, landet in CSS.supports() und im Kopf der @supports-Regel. */
function validate(text: string): string | null {
  if (!text.trim()) return 'Das Feld ist leer.';
  if (text.length > MAX_LEN) return `Höchstens ${MAX_LEN} Zeichen.`;
  // „>“ bleibt erlaubt: Kindkombinator in selector(:has(> img)). Nur „<“ könnte das <style> beenden.
  if (/[{}<;\\\r\n]/.test(text)) return 'Die Zeichen { } < ; \\ und Zeilenumbrüche sind hier nicht erlaubt.';
  if (/\/\*|\*\//.test(text)) return 'Kommentare sind hier nicht erlaubt.';
  if (/\b(url|src|image|image-set)\s*\(/i.test(text)) return 'url() und ähnliche Funktionen sind hier gesperrt.';
  // Klammern müssen paarweise und in der richtigen Reihenfolge stehen
  const stack: string[] = [];
  for (const ch of text) {
    if (ch === '(' || ch === '[') stack.push(ch);
    else if (ch === ')' || ch === ']') {
      const open = stack.pop();
      if ((ch === ')' && open !== '(') || (ch === ']' && open !== '[')) return 'Die Klammern passen nicht zusammen.';
    }
  }
  if (stack.length > 0) return 'Eine Klammer ist nicht geschlossen.';
  if ((text.match(/"/g) ?? []).length % 2 || (text.match(/'/g) ?? []).length % 2) return 'Ein Anführungszeichen ist nicht geschlossen.';
  return null;
}

function validateProp(prop: string): string | null {
  if (!prop.trim()) return 'Das Feld ist leer.';
  if (prop.length > 60) return 'Höchstens 60 Zeichen.';
  if (!PROP_RE.test(prop.trim())) return 'Nur Buchstaben, Ziffern und Bindestriche, z.B. text-wrap oder --brand.';
  return null;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ------------------------------------------------------------------ Vorschau bauen */

const BASE_CSS = `.sp-h {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 700;
}
.rows {
  display: grid;
  gap: 6px;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
}
.rows li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #f5f0f7;
}
.rows code {
  min-width: 0;
  font: 13px/1.4 ui-monospace, Menlo, Consolas, monospace;
  overflow-wrap: anywhere;
}
.rows .mine {
  outline: 2px dashed #8a5aa6;
  outline-offset: -2px;
}
.yes, .no {
  padding: 1px 9px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
}
.yes {
  display: none;
  color: #0e4f2a;
  background: #cdeed6;
}
.no {
  color: #7a1f1f;
  background: #fbdada;
}
.fb-base {
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 700;
  background-color: #f5f0f7;
}`;

/** @supports-Regel, die für eine Zeile die Plakette „greift“ einschaltet */
const supportsRule = (condition: string, key: string) => `@supports ${condition} {
  [data-k="${key}"] .yes {
    display: inline-block;
  }
  [data-k="${key}"] .no {
    display: none;
  }
}`;

function buildHtml(customLabel: string, pair: Pair) {
  const row = (key: string, label: string, mine = false) =>
    `<li data-k="${key}"${mine ? ' class="mine"' : ''}><code>${esc(label)}</code><span class="yes">Block greift</span><span class="no">Block greift nicht</span></li>`;
  return `<p class="sp-h">Echte @supports-Regeln</p>
<ul class="rows">
${CHECKS.map((c) => row(c.key, `@supports ${c.cond}`)).join('\n')}
${row('mine', `@supports ${customLabel}`, true)}
</ul>
<p class="sp-h">Kaskaden-Fallback: ${esc(pair.prop)}</p>
<p class="fb fb-base">Welcher Wert gewinnt?</p>`;
}

/* ------------------------------------------------------------------ Messen */

interface RowMeasure {
  /** Ergebnis von CSS.supports() */
  js: boolean;
  /** Gibt es die @supports-Regel im CSSOM? Fehlt sie, war die Bedingung ungültig. */
  inSheet: boolean;
  /** Greift der Block? (getComputedStyle der Plakette) */
  applied: boolean;
  /** Bedingung, wie der Browser sie ins CSSOM geschrieben hat */
  conditionText: string;
}

interface FallbackMeasure {
  /** Was im CSSOM von der Regel .fb übrig ist */
  cssText: string;
  /** getComputedStyle(.fb)[prop] */
  computed: string;
  /** Welche Deklaration hat laut CSSOM gewonnen? */
  winner: 'first' | 'second' | 'none';
  /** Laut Regel „die letzte gültige gewinnt“, berechnet mit CSS.supports(prop, wert) */
  expected: 'first' | 'second' | 'none';
}

interface Measured {
  sig: string;
  rows: Record<string, RowMeasure>;
  fb: FallbackMeasure | null;
}

type RuleLike = CSSRule & { cssRules?: CSSRuleList; selectorText?: string; conditionText?: string; style?: CSSStyleDeclaration };

function findSupportsRule(sheet: CSSStyleSheet, key: string): RuleLike | null {
  for (const raw of Array.from(sheet.cssRules)) {
    const r = raw as RuleLike;
    if (r.constructor?.name !== 'CSSSupportsRule' || !r.cssRules) continue;
    const first = r.cssRules[0] as RuleLike | undefined;
    if (first?.selectorText?.includes(`"${key}"`)) return r;
  }
  return null;
}

function measure(doc: Document, sig: string, customRun: ((c: typeof CSS) => boolean) | null, pair: Pair): Measured | null {
  const win = doc.defaultView as (Window & typeof globalThis) | null;
  const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
  if (!win || !sheet || !win.CSS) return null;
  const C = win.CSS;
  const rows: Record<string, RowMeasure> = {};
  const all: { key: string; run: ((c: typeof CSS) => boolean) | null }[] = [
    ...CHECKS.map((c) => ({ key: c.key, run: c.run })),
    { key: 'mine', run: customRun },
  ];
  for (const { key, run } of all) {
    const yes = doc.querySelector(`[data-k="${key}"] .yes`);
    if (!yes) return null;
    const rule = findSupportsRule(sheet, key);
    let js = false;
    try {
      js = run ? run(C) : false;
    } catch {
      js = false;
    }
    rows[key] = {
      js,
      inSheet: !!rule,
      applied: win.getComputedStyle(yes).display !== 'none',
      conditionText: rule?.conditionText ?? '',
    };
  }

  // Kaskaden-Fallback
  let fb: FallbackMeasure | null = null;
  const fbEl = doc.querySelector('.fb');
  const fbRule = Array.from(sheet.cssRules).find((r) => (r as RuleLike).selectorText === '.fb') as RuleLike | undefined;
  if (fbEl && fbRule?.style) {
    const kept = fbRule.style.getPropertyValue(pair.prop);
    // Beide Kandidaten so normalisieren, wie das CSSOM sie schreiben würde
    const norm = (v: string) => {
      const probe = doc.createElement('div').style;
      probe.setProperty(pair.prop, v);
      return probe.getPropertyValue(pair.prop);
    };
    const n1 = norm(pair.first);
    const n2 = norm(pair.second);
    const winner = kept && kept === n2 ? 'second' : kept && kept === n1 ? 'first' : 'none';
    const ok1 = C.supports(pair.prop, pair.first);
    const ok2 = C.supports(pair.prop, pair.second);
    const expected = ok2 ? 'second' : ok1 ? 'first' : 'none';
    fb = {
      cssText: fbRule.style.cssText,
      computed: win.getComputedStyle(fbEl).getPropertyValue(pair.prop),
      winner,
      expected,
    };
  }
  return { sig, rows, fb };
}

/* ------------------------------------------------------------------ Playground */

interface State {
  preset: PresetKey;
  mode: Mode;
  prop: string;
  value: string;
  cond: string;
  pair: PairKey;
}

const START: State = { preset: 'ohneKlammern', mode: 'cond', prop: 'height', value: '100dvh', cond: 'display: grid', pair: 'oklch' };

function applyPreset(s: State, key: PresetKey): State {
  const p: Preset = PRESETS[key];
  if (key === 'eigen') return { ...s, preset: key };
  return { ...s, preset: key, mode: p.mode, prop: p.prop ?? s.prop, value: p.value ?? s.value, cond: p.cond ?? s.cond };
}

/** Passt der Zustand noch genau zu einem Beispiel? Sonst ist es eine eigene Eingabe. */
function matchPreset(s: State): PresetKey {
  const found = PRESET_KEYS.find((k) => {
    if (k === 'eigen') return false;
    const p: Preset = PRESETS[k];
    if (p.mode !== s.mode) return false;
    return p.mode === 'decl' ? p.prop === s.prop && p.value === s.value : p.cond === s.cond;
  });
  return found ?? 'eigen';
}

const yesNo = (b: boolean) => (b ? 'true' : 'false');

export default function SupportsPlayground() {
  const [s, setS] = useState<State>(START);
  const [measuredRaw, setMeasured] = useState<Measured | null>(null);
  const id = useId();

  const pair: Pair = PAIRS[s.pair];
  const preset: Preset = PRESETS[s.preset];

  // Eigene Prüfung zusammensetzen (nur wenn die Eingabe gültig ist)
  const propError = s.mode === 'decl' ? validateProp(s.prop) : null;
  const valueError = s.mode === 'decl' ? validate(s.value) : null;
  const condError = s.mode === 'cond' ? validate(s.cond) : null;
  const inputOk = !propError && !valueError && !condError;
  const prop = s.prop.trim();
  const value = s.value.trim();
  const condText = s.cond.trim();
  const customCond = !inputOk ? null : s.mode === 'decl' ? `(${prop}: ${value})` : condText;
  const customCall = !inputOk ? null : s.mode === 'decl' ? `CSS.supports('${prop}', '${value}')` : `CSS.supports('${condText}')`;
  const customRun: ((c: typeof CSS) => boolean) | null = !inputOk
    ? null
    : s.mode === 'decl'
      ? (c) => c.supports(prop, value)
      : (c) => c.supports(condText);

  const fallbackRule = `.fb {
  ${pair.prop}: ${pair.first};
  ${pair.prop}: ${pair.second};
}`;
  const customRule = customCond ? supportsRule(customCond, 'mine') : '/* eigene Prüfung: Eingabe ungültig, keine Regel */';
  const css = [BASE_CSS, ...CHECKS.map((c) => supportsRule(c.cond, c.key)), customRule, fallbackRule].join('\n\n');
  const html = buildHtml(customCond ?? '(Eingabe ungültig)', pair);
  const sig = `${css}\n${html}`;
  const m = measuredRaw?.sig === sig ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const res = measure(doc, sig, customRun, pair);
      if (!res) return;
      setMeasured((prev) => (prev && prev.sig === res.sig && JSON.stringify(prev) === JSON.stringify(res) ? prev : res));
    },
    // customRun und pair hängen nur von Werten ab, die schon in sig stecken
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sig],
  );

  /* ---------- Auswertung */
  const mine = m?.rows.mine;
  const jsCount = m ? CHECKS.filter((c) => m.rows[c.key]?.js).length : 0;
  const cssCount = m ? CHECKS.filter((c) => m.rows[c.key]?.applied).length : 0;
  const mismatches = m ? CHECKS.filter((c) => m.rows[c.key] && m.rows[c.key].js !== m.rows[c.key].applied) : [];

  let mineText: ReactNode = null;
  let mineWarn: ReactNode = null;
  if (!inputOk) {
    mineText = <p>Deine Eingabe ist nicht gültig. Die Demo ruft dann weder <code>CSS.supports()</code> auf noch baut sie eine Regel.</p>;
  } else if (mine) {
    if (!mine.inSheet) {
      mineText = (
        <p>
          Gemessen: Die Regel <code>@supports {customCond}</code> fehlt im CSSOM, der Browser hat sie samt Block verworfen.{' '}
          <code>{customCall}</code> ergibt <code>{yesNo(mine.js)}</code>
          {mine.js ? ', weil die Funktion es ein zweites Mal mit Klammern probiert.' : '.'}
        </p>
      );
    } else {
      mineText = (
        <p>
          Gemessen: <code>{customCall}</code> ergibt <code>{yesNo(mine.js)}</code>. Die Regel steht im CSSOM als{' '}
          <code>@supports {mine.conditionText}</code>, ihr Block {mine.applied ? 'greift' : 'greift nicht'} (gemessen).
        </p>
      );
      // Steht die Regel im CSSOM, wurde die Bedingung ohne Zusatzklammern geparst. Dann müssen JS und CSS übereinstimmen.
      const important = /!\s*important/i.test(s.mode === 'decl' ? value : condText);
      if (mine.js !== mine.applied && important) {
        mineWarn = (
          <p className="sp-warn" role="status">
            JavaScript und CSS sind sich hier nicht einig, und das liegt am <code>!important</code>. Laut CSS Conditional 3 gehört{' '}
            <code>!important</code> nicht zur Grammatik einer Eigenschaft, <code>CSS.supports()</code> lehnt den Wert deshalb ab. Der
            Entwurf von Conditional 5 erlaubt ein <code>!important</code> am Ende einer Deklaration in <code>@supports</code> und
            ignoriert es. Lass <code>!important</code> in Feature Queries einfach weg.
          </p>
        );
      } else if (mine.js !== mine.applied) {
        mineWarn = (
          <p className="sp-warn" role="status">
            Achtung: <code>CSS.supports()</code> und die gemessene <code>@supports</code>-Regel sind sich hier nicht einig. Maßgeblich ist
            die Messung.
          </p>
        );
      }
    }
  }

  const fb = m?.fb;
  const fbMismatch = fb && fb.winner !== fb.expected;
  const winnerText = (w: FallbackMeasure['winner']) =>
    w === 'second' ? `die zweite (${pair.second})` : w === 'first' ? `die erste (${pair.first})` : 'keine';

  const computed: ComputedValue[] = m
    ? [
        { label: 'CSS.supports() = true', value: `${jsCount} von ${CHECKS.length}`, hint: 'feste Liste, ohne deine Prüfung' },
        { label: '@supports-Block greift', value: `${cssCount} von ${CHECKS.length}`, hint: 'gemessen mit getComputedStyle' },
        ...(mine && inputOk
          ? [
              { label: 'Deine Prüfung: JS', value: yesNo(mine.js), hint: customCall ?? '' },
              {
                label: 'Deine Prüfung: CSS',
                value: !mine.inSheet ? 'verworfen' : mine.applied ? 'greift' : 'greift nicht',
                hint: mine.inSheet ? `CSSOM: @supports ${mine.conditionText}` : 'Regel fehlt im CSSOM',
              },
            ]
          : []),
        ...(fb
          ? [
              { label: `Fallback: ${pair.prop}`, value: fb.computed, hint: 'getComputedStyle(.fb)' },
              { label: 'Im CSSOM übrig', value: fb.cssText || '(nichts)', hint: 'rule.style.cssText der Regel .fb' },
            ]
          : []),
      ]
    : [];

  const result = (
    <>
      {preset.text && s.preset !== 'eigen' ? preset.text : null}
      {mineText}
      {mineWarn}
      {fb && (
        <>
          {pair.text}
          <p>
            Gemessen: Im CSSOM steht {winnerText(fb.winner)} Deklaration, berechnet ist <code>{fb.computed}</code>.
          </p>
        </>
      )}
      {fbMismatch && (
        <p className="sp-warn" role="status">
          Achtung: Nach der Regel „die letzte gültige Deklaration gewinnt“ hätte {winnerText(fb.expected)} gewinnen müssen. Maßgeblich ist
          die Messung.
        </p>
      )}
      {mismatches.length > 0 && (
        <p className="sp-warn" role="status">
          Achtung: Bei {mismatches.map((c) => c.cond).join(', ')} sind sich <code>CSS.supports()</code> und <code>@supports</code> nicht
          einig. Maßgeblich ist die Messung.
        </p>
      )}
    </>
  );

  const table = (
    <div className="sp-box">
      <h4 className="sp-box-title">CSS.supports() und @supports im Vergleich</h4>
      <ul className="sp-list">
        {CHECKS.map((c) => {
          const r = m?.rows[c.key];
          return (
            <li key={c.key} className="sp-item">
              <code className="sp-call">{c.call}</code>
              <span className="sp-chips">
                <span className={r ? (r.js ? 'sp-chip sp-yes' : 'sp-chip sp-no') : 'sp-chip'}>JS: {r ? yesNo(r.js) : '…'}</span>
                <span className={r ? (r.applied ? 'sp-chip sp-yes' : 'sp-chip sp-no') : 'sp-chip'}>
                  CSS: {r ? (r.applied ? 'greift' : 'greift nicht') : '…'}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="sp-small">
        „JS“ ist das Ergebnis von <code>CSS.supports()</code>, „CSS“ ist gemessen: Greift der Block der passenden{' '}
        <code>@supports</code>-Regel in der Vorschau? Beides läuft live in deinem Browser.
      </p>
    </div>
  );

  return (
    <Playground
      title="Was versteht dieser Browser?"
      task={
        <p>
          Die Liste prüft neun Features in <strong>deinem</strong> Browser, einmal mit <code>CSS.supports()</code> und einmal mit einer
          echten <code>@supports</code>-Regel. Unten stellst du eine eigene Prüfung ein und vergleichst zwei Fallback-Deklarationen.
          Probier die Beispiele mit „Falle“.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Eigene Prüfung: Beispiel"
            value={s.preset}
            options={PRESET_KEYS.map((k) => ({ value: k, label: PRESETS[k].label }))}
            onChange={(k) => setS((p) => applyPreset(p, k))}
          />
          <Segmented
            label="Eingabe als"
            value={s.mode}
            options={[
              { value: 'decl', label: 'Eigenschaft + Wert' },
              { value: 'cond', label: 'Bedingung' },
            ]}
            onChange={(mode) => setS((p) => ({ ...p, mode, preset: matchPreset({ ...p, mode }) }))}
          />
          {s.mode === 'decl' ? (
            <>
              <div className="pg-field">
                <label htmlFor={`${id}-p`} className="pg-field-head">
                  Eigenschaft
                </label>
                <input
                  id={`${id}-p`}
                  className="sp-input"
                  value={s.prop}
                  maxLength={60}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  aria-invalid={!!propError}
                  aria-describedby={propError ? `${id}-pe` : undefined}
                  onChange={(e) => setS((p) => ({ ...p, prop: e.target.value, preset: matchPreset({ ...p, prop: e.target.value }) }))}
                />
                {propError && (
                  <p id={`${id}-pe`} className="sp-error">
                    {propError}
                  </p>
                )}
              </div>
              <div className="pg-field">
                <label htmlFor={`${id}-v`} className="pg-field-head">
                  Wert
                </label>
                <input
                  id={`${id}-v`}
                  className="sp-input"
                  value={s.value}
                  maxLength={MAX_LEN + 20}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  aria-invalid={!!valueError}
                  aria-describedby={valueError ? `${id}-ve` : undefined}
                  onChange={(e) => setS((p) => ({ ...p, value: e.target.value, preset: matchPreset({ ...p, value: e.target.value }) }))}
                />
                {valueError && (
                  <p id={`${id}-ve`} className="sp-error">
                    {valueError}
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="pg-field">
              <label htmlFor={`${id}-c`} className="pg-field-head">
                Bedingung
              </label>
              <input
                id={`${id}-c`}
                className="sp-input"
                value={s.cond}
                maxLength={MAX_LEN + 20}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                aria-invalid={!!condError}
                aria-describedby={condError ? `${id}-ce` : `${id}-ch`}
                onChange={(e) => setS((p) => ({ ...p, cond: e.target.value, preset: matchPreset({ ...p, cond: e.target.value }) }))}
              />
              {condError ? (
                <p id={`${id}-ce`} className="sp-error">
                  {condError}
                </p>
              ) : (
                <p id={`${id}-ch`} className="pg-hint">
                  So, wie sie hinter <code>@supports</code> steht, z.B. <code>(gap: 1rem) and selector(:has(a))</code>.
                </p>
              )}
            </div>
          )}
          <Select
            label="Kaskaden-Fallback"
            value={s.pair}
            options={PAIR_KEYS.map((k) => ({ value: k, label: PAIRS[k].label }))}
            onChange={(k) => setS((p) => ({ ...p, pair: k }))}
          />
        </>
      }
      previewLabel="Vorschau mit echten @supports-Regeln"
      preview={<LivePreview title="Vorschau: @supports-Regeln und Fallback" html={html} css={css} minHeight={420} onRender={onRender} />}
      aside={table}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: `${customRule}\n\n${fallbackRule}`, label: 'Deine Prüfung und der Fallback als CSS' },
      ]}
      note="Alle Ergebnisse kommen live aus deinem Browser: CSS.supports() aus dem Fenster der Vorschau, „greift“ per getComputedStyle, „verworfen“ und „Im CSSOM übrig“ aus sheet.cssRules. Ein anderer Browser liefert andere Werte. Eigene Eingaben werden nur als Text geprüft, nicht ausgeführt. Die Vorschau läuft in einem iframe ohne JavaScript."
    />
  );
}
