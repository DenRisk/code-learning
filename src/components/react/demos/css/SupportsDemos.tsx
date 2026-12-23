'use client';

import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/supports.css';

// Vier kleine Demos zur Lektion „@supports und Fallbacks“. Alle Ergebnisse kommen live aus der Vorschau:
// CSS.supports() aus ihrem Fenster, „Block greift“ aus getComputedStyle, „verworfen“ aus sheet.cssRules.

const sheetOf = (doc: Document) => (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet ?? null;
const winOf = (doc: Document) => doc.defaultView as (Window & typeof globalThis) | null;

/* ---------- 1. Kaskaden-Fallback ---------- */

type PairId = 'alt' | 'neu' | 'unbekannt';
const PAIRS: Record<PairId, { label: string; values: [string, string]; text: ReactNode }> = {
  alt: {
    label: 'alt vor neu',
    values: ['#5b6472', 'oklch(55% 0.2 0)'],
    text: 'So ist es richtig. Kennt ein Browser oklch() nicht, verwirft er die zweite Zeile und behält das Grau.',
  },
  neu: {
    label: 'neu vor alt',
    values: ['oklch(55% 0.2 0)', '#5b6472'],
    text: 'Beide Zeilen sind gültig, also gewinnt die spätere. Der neue Wert kommt nie zum Zug.',
  },
  unbekannt: {
    label: 'unbekannt',
    values: ['#5b6472', 'banana'],
    text: 'banana ist keine Farbe. Für den Browser ist ein Tippfehler dasselbe wie ein zu neuer Wert.',
  },
};
const PAIR_OPTIONS = (Object.keys(PAIRS) as PairId[]).map((k) => ({ value: k, label: PAIRS[k].label }));

export function CascadeFallbackDemo() {
  const [id, setId] = useState<PairId>('alt');
  const [m, setM] = useState<{ ok: boolean[]; kept: number; cssText: string; color: string } | null>(null);
  const { values, text } = PAIRS[id];
  const css = `.title {
  color: ${values[0]};
  color: ${values[1]};
}`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = winOf(doc);
      const title = doc.querySelector('.title');
      const rule = Array.from(sheetOf(doc)?.cssRules ?? []).find((r) => (r as CSSStyleRule).selectorText === '.title') as CSSStyleRule | undefined;
      if (!win || !title || !rule) return;
      const kept = rule.style.getPropertyValue('color');
      // Beide Werte so schreiben lassen, wie sie im CSSOM stehen würden
      const norm = values.map((v) => {
        const probe = doc.createElement('div').style;
        probe.setProperty('color', v);
        return probe.getPropertyValue('color');
      });
      setM({
        ok: values.map((v) => win.CSS.supports('color', v)),
        kept: norm.lastIndexOf(kept),
        cssText: rule.style.cssText,
        color: win.getComputedStyle(title).color,
      });
    },
    [values],
  );

  const tag = (i: number) => (!m ? '…' : m.kept === i ? 'bleibt' : m.ok[i] ? 'überschrieben' : 'verworfen');
  return (
    <MiniPlayground
      title="Welche Zeile bleibt übrig?"
      task="Der alte Wert ist grau, der neue pink. Sag vorher, welche Farbe der Titel bekommt."
      onReset={() => setId('alt')}
      controls={<Segmented label="Reihenfolge der Werte" value={id} options={PAIR_OPTIONS} onChange={setId} />}
      result={text}
      details={[
        {
          label: 'Messwerte',
          content: (
            <Facts
              items={[
                { label: 'Im CSSOM übrig', value: m?.cssText ?? '…' },
                { label: 'Berechnete Farbe', value: m?.color ?? '…' },
              ]}
            />
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Titel mit zwei Farbwerten"
        html={'<p class="title">Frisch geröstet</p>'}
        css={`${css}\np { margin: 0; font-size: 24px; font-weight: 700; }`}
        minHeight={68}
        onRender={onRender}
      />
      <ul className="sp-decls">
        {values.map((v, i) => (
          <li key={i} data-kept={m?.kept === i}>
            <code>color: {v};</code>
            <span>{tag(i)}</span>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- Gemeinsam für 2 und 4: eine @supports-Regel, die eine Karte einfärbt ---------- */

const CARD_BASE = `.card {
  margin: 0;
  padding: 10px 12px;
  border: 2px dashed #8a7d92;
  border-radius: 8px;
  font-weight: 600;
  color: #1e1226;
}
.yes { display: none; }`;
const CARD_HTML = '<p class="card"><span class="no">Block greift nicht</span><span class="yes">Block greift</span></p>';

const cardRule = (condition: string) => `@supports ${condition} {
  .card { border: 2px solid #2e7d32; background: #c8efdc; }
  .card .yes { display: inline; }
  .card .no { display: none; }
}`;

interface CondMeasure {
  js: boolean;
  /** Fehlt die Regel im CSSOM, war die Bedingung ungültig */
  inSheet: boolean;
  applied: boolean;
}

function measureCondition(doc: Document, condition: string | null): CondMeasure | null {
  const win = winOf(doc);
  const sheet = sheetOf(doc);
  const yes = doc.querySelector('.yes');
  if (!win || !sheet || !yes || condition === null) return null;
  return {
    js: win.CSS.supports(condition),
    inSheet: Array.from(sheet.cssRules).some((r) => r.constructor?.name === 'CSSSupportsRule'),
    applied: win.getComputedStyle(yes).display !== 'none',
  };
}

/* ---------- 2. Verworfen oder nur nicht erfüllt? ---------- */

const CONDITIONS = [
  { value: '(display: grid)', text: 'Eigenschaft, Wert und Klammern: So sieht ein gültiger Test aus.' },
  { value: '(display: gird)', text: 'gird ist ein Tippfehler. Eine Fehlermeldung gibt es nicht, der Test ist nur nicht erfüllt.' },
  { value: 'display: grid', text: 'Die Klammern fehlen. Der Browser wirft die ganze Regel weg.' },
  { value: '(anchor-name)', text: 'Der Wert fehlt. Die Regel bleibt stehen, greift aber nie, auch wenn der Browser anchor-name kennt.' },
  { value: '(display: grid) and (gap: 1rem) or (color: red)', text: 'and und or sind ohne Klammern gemischt. Der Browser wirft die ganze Regel weg.' },
  { value: '((display: grid) and (gap: 1rem)) or (color: red)', text: 'Mit zusätzlichen Klammern ist die Mischung aus and und or gültig.' },
  { value: 'not (display: grid)', text: 'not dreht das Ergebnis um. Der Block wäre nur für Browser ohne Grid.' },
];
const CONDITION_OPTIONS = CONDITIONS.map((c) => ({ value: c.value, label: c.value }));

export function SupportsConditionDemo() {
  const [cond, setCond] = useState('(display: grid)');
  const [m, setM] = useState<CondMeasure | null>(null);
  const rule = cardRule(cond);
  const onRender = useCallback((doc: Document) => setM(measureCondition(doc, cond)), [cond]);
  return (
    <MiniPlayground
      title="Verworfen oder nicht erfüllt?"
      task="Wechsle die Bedingung. Wo fehlt danach die ganze Regel, wo greift nur ihr Block nicht?"
      onReset={() => setCond('(display: grid)')}
      controls={<Select label="@supports …" value={cond} options={CONDITION_OPTIONS} onChange={setCond} />}
      result={CONDITIONS.find((c) => c.value === cond)?.text}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={rule} /> }]}
    >
      <p className="sp-cond">
        <code>@supports {cond}</code>
      </p>
      <LivePreview title="Vorschau: Karte, die @supports einfärbt" html={CARD_HTML} css={`${CARD_BASE}\n${rule}`} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: 'Regel', value: m ? (m.inSheet ? 'steht im CSSOM' : 'verworfen') : '…', tone: m ? (m.inSheet ? 'good' : 'bad') : undefined },
          { label: 'Ihr Block', value: m ? (m.applied ? 'greift' : 'greift nicht') : '…', tone: m ? (m.applied ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Was kann dein Browser? ---------- */

const FEATURES = [
  '(display: grid)',
  'selector(:has(a))',
  '(color: oklch(50% 0.1 200))',
  '(anchor-name: --a)',
  'font-tech(color-COLRv1)',
  'at-rule(@starting-style)',
  '(banana-mode: on)',
];

const FEATURE_BASE = `ul { display: grid; gap: 5px; margin: 0; padding: 0; list-style: none; }
li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 8px; border-radius: 6px; background: #f5f0f7; }
code { min-width: 0; font: 12px/1.4 ui-monospace, Menlo, Consolas, monospace; overflow-wrap: anywhere; }
li span { padding: 1px 8px; border-radius: 99px; font-size: 12.5px; font-weight: 600; white-space: nowrap; }
.yes { display: none; color: #0e4f2a; background: #cdeed6; }
.no { color: #7a1f1f; background: #fbdada; }
body { padding: 10px; }`;

export function BrowserFeaturesDemo() {
  const [not, setNot] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const conds = FEATURES.map((f) => (not ? `not ${f}` : f));
  const css = conds
    .map((c, i) => `@supports ${c} {\n  .f${i} .yes { display: inline; }\n  .f${i} .no { display: none; }\n}`)
    .join('\n');
  const html = `<ul>${conds.map((c, i) => `<li class="f${i}"><code>${c}</code><span class="yes">greift</span><span class="no">greift nicht</span></li>`).join('')}</ul>`;
  const onRender = useCallback((doc: Document) => {
    const win = winOf(doc);
    if (win) setCount(Array.from(doc.querySelectorAll('.yes')).filter((e) => win.getComputedStyle(e).display !== 'none').length);
  }, []);
  return (
    <MiniPlayground
      title="Was kann dein Browser?"
      task="Jede Zeile ist eine echte @supports-Regel. Öffne die Seite auch in einem zweiten Browser und vergleiche."
      onReset={() => setNot(false)}
      controls={<Toggle label="not davor setzen" checked={not} onChange={setNot} />}
      result={
        <>
          <strong>
            {count ?? '…'} von {FEATURES.length} Blöcken greifen.
          </strong>{' '}
          {not
            ? 'Mit not greift ein Block genau dort, wo das Feature fehlt.'
            : 'banana-mode gibt es nicht. Kennt ein alter Browser at-rule() nicht, greift auch dieser Block nicht.'}
        </>
      }
    >
      <LivePreview title="Vorschau: sieben @supports-Regeln" html={html} css={`${FEATURE_BASE}\n${css}`} minHeight={230} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. CSS.supports() gegen @supports ---------- */

const MAX_LEN = 120;

/** Gibt eine Fehlermeldung zurück oder null. Nur was hier durchkommt, landet in CSS.supports() und im Kopf der @supports-Regel. */
function validate(text: string): string | null {
  if (!text.trim()) return 'Das Feld ist leer.';
  if (text.length > MAX_LEN) return `Höchstens ${MAX_LEN} Zeichen.`;
  // „>“ bleibt erlaubt: Kindkombinator in selector(:has(> img)). Nur „<“ könnte das <style> beenden.
  if (/[{}<;\\\r\n]/.test(text)) return 'Nicht erlaubt: { } < ; \\ und Zeilenumbrüche.';
  if (/\/\*|\*\//.test(text)) return 'Kommentare sind nicht erlaubt.';
  if (/\b(url|src|image|image-set)\s*\(/i.test(text)) return 'url() und ähnliche Funktionen sind gesperrt.';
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

const EXAMPLES = [
  { value: 'display: grid', label: 'Klammern vergessen' },
  { value: '(display: grid)', label: 'mit Klammern' },
  { value: '(--x: banana(1))', label: 'Custom Property mit Unsinn' },
  { value: '(color: banana(1))', label: 'echte Eigenschaft mit Unsinn' },
  { value: 'selector(:is(:banana))', label: ':is() mit unbekanntem Selektor' },
];

function compareText(cond: string, m: CondMeasure): string {
  if (!m.inSheet) {
    return m.js
      ? 'CSS.supports() ergänzt die fehlenden Klammern selbst. @supports tut das nicht und verwirft die Regel.'
      : 'Die Bedingung ist ungültig. JavaScript sagt false, und im CSS fällt die ganze Regel weg.';
  }
  if (m.js !== m.applied) {
    return 'JavaScript und CSS sind sich nicht einig. Für deine Styles zählt, was @supports macht.';
  }
  if (/\(\s*--/.test(cond) && m.applied) return 'Vorsicht: Eine Custom Property nimmt fast jeden Wert an. Der Test sagt nichts über den Wert.';
  if (cond === 'selector(:is(:banana))' && !m.applied) return ':is() verzeiht unbekannte Selektoren. selector() zählt sie trotzdem als nicht unterstützt.';
  return m.applied ? 'Beide sind sich einig: Der Browser kann das parsen.' : 'Beide sind sich einig: Der Browser kann das nicht parsen.';
}

export function SupportsJsDemo() {
  const id = useId();
  const [text, setText] = useState('display: grid');
  const [m, setM] = useState<CondMeasure | null>(null);
  const error = validate(text);
  const cond = error ? null : text.trim();
  const example = EXAMPLES.find((e) => e.value === text)?.value ?? 'eigen';
  const css = cond ? `${CARD_BASE}\n${cardRule(cond)}` : CARD_BASE;
  const onRender = useCallback((doc: Document) => setM(measureCondition(doc, cond)), [cond]);
  return (
    <MiniPlayground
      title="JavaScript gegen CSS"
      task="Beide bekommen denselben Text. Setz die fehlenden Klammern oder teste etwas Eigenes."
      onReset={() => setText('display: grid')}
      controls={
        <>
          <Select
            label="Beispiel"
            value={example}
            options={example === 'eigen' ? [...EXAMPLES, { value: 'eigen', label: 'eigene Eingabe' }] : EXAMPLES}
            onChange={(v) => v !== 'eigen' && setText(v)}
          />
          <div className="pg-field">
            <label htmlFor={`${id}-c`} className="pg-field-head">
              Bedingung
            </label>
            <input
              id={`${id}-c`}
              className="sp-input"
              value={text}
              maxLength={MAX_LEN + 20}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-invalid={!!error}
              aria-describedby={error ? `${id}-e` : undefined}
              onChange={(e) => setText(e.target.value)}
            />
            {error && (
              <p id={`${id}-e`} className="sp-error">
                {error}
              </p>
            )}
          </div>
        </>
      }
      result={error ? 'Diese Eingabe wird nicht geprüft.' : m && cond ? compareText(cond, m) : 'Wird gemessen …'}
    >
      <LivePreview title="Vorschau: Karte mit deiner @supports-Regel" html={CARD_HTML} css={css} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: <code>CSS.supports(…)</code>, value: m ? String(m.js) : '–', tone: m ? (m.js ? 'good' : 'bad') : undefined },
          {
            label: <code>@supports …</code>,
            value: m ? (!m.inSheet ? 'Regel verworfen' : m.applied ? 'greift' : 'greift nicht') : '–',
            tone: m ? (m.applied ? 'good' : 'bad') : undefined,
          },
        ]}
      />
    </MiniPlayground>
  );
}
