'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/cascade.css';

// Drei kleine Demos zur Lektion „Die Kaskade“. Die Farbe misst der Browser in der Vorschau.
// Die Runden rechnet runCascade() nach und vergleicht das Ergebnis mit der Messung.

type Layer = 'none' | 'a' | 'b';
type Sel = 'p' | '.text' | '#ziel';
type ColorName = 'rot' | 'blau' | 'grün' | 'lila';

/** Eine Deklaration für color. Die Reihenfolge im Array ist die Reihenfolge im Quelltext. */
interface Rule {
  color: ColorName;
  /** 'style' steht für das style-Attribut */
  sel: Sel | 'style';
  layer: Layer;
  important: boolean;
}

// Jede Deklaration hat eine eigene Farbe. So lässt sich der gemessene Wert eindeutig zuordnen.
const COLORS: Record<ColorName, { hex: string; rgb: string }> = {
  rot: { hex: '#c62828', rgb: 'rgb(198, 40, 40)' },
  blau: { hex: '#1565c0', rgb: 'rgb(21, 101, 192)' },
  grün: { hex: '#2e7d32', rgb: 'rgb(46, 125, 50)' },
  lila: { hex: '#6a1b9a', rgb: 'rgb(106, 27, 154)' },
};

const SPEC: Record<Rule['sel'], [number, number, number]> = {
  style: [0, 0, 0],
  p: [0, 0, 1],
  '.text': [0, 1, 0],
  '#ziel': [1, 0, 0],
};

const nameOf = (r: Rule) => (r.sel === 'style' ? 'style="…"' : r.sel);
const layerText = (l: Layer) => (l === 'none' ? 'ohne Layer' : `Layer ${l}`);

interface Round {
  title: string;
  text: string;
  state: 'win' | 'same' | 'skip';
}

const compareSpec = (a: Rule, b: Rule) => {
  const [x, y] = [SPEC[a.sel], SPEC[b.sel]];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/**
 * Die sechs Runden der Kaskade (CSS Cascading Level 5, Abschnitt 6.1).
 * Vereinfacht: nur Autoren-Stile, ein Dokument ohne Shadow DOM, keine Animationen und Transitions.
 */
function runCascade(rules: Rule[]): { winner: Rule; decidedBy: string; rounds: Round[] } {
  let rest = rules;
  let decidedBy = '';
  const rounds: Round[] = [];
  const prefer = (test: (r: Rule) => boolean) => (list: Rule[]) => (list.some(test) ? list.filter(test) : list);

  const steps: [title: string, keep: (list: Rule[]) => Rule[]][] = [
    ['Herkunft und Wichtigkeit', prefer((r) => r.important)],
    ['Kontext', (list) => list],
    ['style-Attribut', prefer((r) => r.sel === 'style')],
    [
      'Layer',
      (list) => {
        // Normal gewinnt der spätere Layer, ohne Layer zählt als letzter. Bei !important umgekehrt.
        const rank = (r: Rule) => (r.important ? { a: 2, b: 1, none: 0 } : { a: 0, b: 1, none: 2 })[r.layer];
        const best = Math.max(...list.map(rank));
        return list.filter((r) => rank(r) === best);
      },
    ],
    [
      'Spezifität',
      (list) => {
        const best = list.reduce((m, r) => (compareSpec(r, m) > 0 ? r : m));
        return list.filter((r) => compareSpec(r, best) === 0);
      },
    ],
    ['Reihenfolge', (list) => list.slice(-1)],
  ];

  steps.forEach(([title, keep]) => {
    if (decidedBy) {
      rounds.push({ title, text: 'nicht mehr nötig', state: 'skip' });
      return;
    }
    const kept = keep(rest);
    const out = rest.filter((r) => !kept.includes(r)).map(nameOf);
    rest = kept;
    if (kept.length === 1) {
      decidedBy = title;
      rounds.push({ title, text: `entscheidet für ${nameOf(kept[0])} (${kept[0].color})`, state: 'win' });
    } else {
      rounds.push({ title, text: out.length ? `${out.join(', ')} scheidet aus` : 'Gleichstand', state: 'same' });
    }
  });
  return { winner: rest[0], decidedBy, rounds };
}

function toCss(rules: Rule[]): string {
  const blocks = rules
    .filter((r) => r.sel !== 'style')
    .map((r) => {
      const decl = `color: ${COLORS[r.color].hex}${r.important ? ' !important' : ''}; /* ${r.color} */`;
      return r.layer === 'none' ? `${r.sel} {\n  ${decl}\n}` : `@layer ${r.layer} {\n  ${r.sel} {\n    ${decl}\n  }\n}`;
    });
  return [...(rules.some((r) => r.layer !== 'none') ? ['@layer a, b;'] : []), ...blocks].join('\n\n');
}

const VISUAL_CSS = 'body{padding:12px 16px}p{margin:0;font-size:22px;font-weight:700;line-height:1.3}';

interface FrameProps {
  title: string;
  task: ReactNode;
  controls: ReactNode;
  rules: Rule[];
  /** Warum diese Runde entschieden hat */
  why: ReactNode;
  onReset: () => void;
}

/** Gemeinsamer Aufbau: Liste der Deklarationen, Vorschau mit gemessener Farbe, Gewinner und Runden */
function CascadeFrame({ title, task, controls, rules, why, onReset }: FrameProps) {
  const [measured, setMeasured] = useState<string | null>(null);
  const css = toCss(rules);
  const layered = rules.some((r) => r.layer !== 'none');
  const inline = rules.find((r) => r.sel === 'style');
  const html = `<p id="ziel" class="text"${
    inline ? ` style="color: ${COLORS[inline.color].hex}${inline.important ? ' !important' : ''}"` : ''
  }>Welche Farbe gewinnt?</p>`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.getElementById('ziel');
    if (el && doc.defaultView) setMeasured(doc.defaultView.getComputedStyle(el).color);
  }, []);

  const { winner, decidedBy, rounds } = runCascade(rules);
  // Die Messung kommt einen Moment nach dem Klick. Verglichen wird erst, wenn sie zu einer der Farben passt.
  const measuredRule = rules.find((r) => COLORS[r.color].rgb === measured);

  return (
    <MiniPlayground
      title={title}
      task={task}
      onReset={onReset}
      controls={controls}
      result={
        <>
          <strong>
            {nameOf(winner)} ({winner.color}) gewinnt in Runde {rounds.findIndex((r) => r.state === 'win') + 1}: {decidedBy}.
          </strong>{' '}
          {why}
        </>
      }
      details={[
        {
          label: 'Alle Runden',
          content: (
            <>
              <ol className="cp-steps">
                {rounds.map((r) => (
                  <li key={r.title} className={`cp-step cp-step-${r.state}`}>
                    <strong>{r.title}:</strong> {r.text}
                  </li>
                ))}
              </ol>
              <p>
                Gemessene Farbe: <code>{measured ?? '…'}</code>
                {measuredRule && ` (${measuredRule.color}, von ${nameOf(measuredRule)})`}. Die Runden rechnet die Demo selbst nach.
              </p>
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
      <LivePreview title={`Vorschau: ${title}`} html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={53} onRender={onRender} />
      <ol className="cp-cands" aria-label="Deklarationen in der Reihenfolge des Quelltexts">
        {rules.map((r) => (
          <li key={r.color} className={r === winner ? 'cp-cand cp-cand-win' : 'cp-cand'}>
            <span className="cp-swatch" style={{ background: COLORS[r.color].hex }} aria-hidden="true" />
            <span className="cp-cand-name">
              <code>{nameOf(r)}</code> {r.color}
              {r.important && <code className="cp-imp">!important</code>}
            </span>
            <span className="cp-cand-meta">
              {layered && layerText(r.layer)}
              {r === winner && (
                <>
                  <span className="cp-check" aria-hidden="true">
                    ✓
                  </span>
                  <span className="sr-only"> gewinnt</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}

/* ---------- 1. Spezifität, dann Reihenfolge ---------- */

const SEL_OPTIONS = [
  { value: 'p' as const, label: 'p' },
  { value: '.text' as const, label: '.text' },
  { value: '#ziel' as const, label: '#ziel' },
];

export function CascadeOrderDemo() {
  const [sel, setSel] = useState<Sel>('p');
  const [last, setLast] = useState(false);
  const red: Rule = { color: 'rot', sel, layer: 'none', important: false };
  const blue: Rule = { color: 'blau', sel: '.text', layer: 'none', important: false };
  return (
    <CascadeFrame
      title="Wann zählt die Reihenfolge?"
      task="Gib beiden Regeln denselben Selektor. Schieb dann die rote Regel nach unten."
      onReset={() => {
        setSel('p');
        setLast(false);
      }}
      controls={
        <>
          <Segmented label="Selektor der roten Regel" value={sel} options={SEL_OPTIONS} onChange={setSel} />
          <Toggle label="Rote Regel steht unten" checked={last} onChange={setLast} />
        </>
      }
      rules={last ? [blue, red] : [red, blue]}
      why={
        sel === '.text'
          ? 'Beide Selektoren sind gleich stark. Dann gewinnt die untere Regel.'
          : 'Der stärkere Selektor gewinnt. Die Reihenfolge ist dann egal.'
      }
    />
  );
}

/* ---------- 2. Layer und !important ---------- */

export function CascadeLayerDemo() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  const [c, setC] = useState(false);
  const count = Number(a) + Number(b) + Number(c);
  return (
    <CascadeFrame
      title="!important dreht Layer um"
      task="Mach nacheinander alle drei Regeln wichtig. Sag jedes Mal vorher, wer gewinnt."
      onReset={() => {
        setA(false);
        setB(false);
        setC(false);
      }}
      controls={
        <>
          <Toggle label="!important bei #ziel" checked={a} onChange={setA} />
          <Toggle label="!important bei .text" checked={b} onChange={setB} />
          <Toggle label="!important bei p" checked={c} onChange={setC} />
        </>
      }
      rules={[
        { color: 'rot', sel: '#ziel', layer: 'a', important: a },
        { color: 'blau', sel: '.text', layer: 'b', important: b },
        { color: 'grün', sel: 'p', layer: 'none', important: c },
      ]}
      why={
        count === 0
          ? 'Ohne Layer schlägt jeden Layer. Die ID hilft nicht.'
          : count === 1
            ? 'Eine wichtige Deklaration schlägt alle normalen.'
            : 'Unter wichtigen Deklarationen gewinnt der frühere Layer. Ohne Layer verliert.'
      }
    />
  );
}

/* ---------- 3. style-Attribut ---------- */

export function CascadeInlineDemo() {
  const [rule, setRule] = useState(false);
  const [inline, setInline] = useState(false);
  return (
    <CascadeFrame
      title="Was schlägt das style-Attribut?"
      task="Versuch, den Text mit der Regel für #ziel rot zu machen."
      onReset={() => {
        setRule(false);
        setInline(false);
      }}
      controls={
        <>
          <Toggle label="!important bei #ziel" checked={rule} onChange={setRule} />
          <Toggle label="!important im style-Attribut" checked={inline} onChange={setInline} />
        </>
      }
      rules={[
        { color: 'rot', sel: '#ziel', layer: 'none', important: rule },
        { color: 'lila', sel: 'style', layer: 'none', important: inline },
      ]}
      why={
        rule === inline
          ? `Beide sind ${rule ? 'wichtig' : 'normal'}. Dann schlägt das style-Attribut jede Regel mit Selektor.`
          : 'Nur eine der beiden Deklarationen ist wichtig, und sie gewinnt.'
      }
    />
  );
}
