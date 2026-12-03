'use client';

import { useCallback, useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/cascade.css';

type DeclId = 'A' | 'B' | 'C';
type Layer = 'none' | 'a' | 'b';
type Sel = 'p' | '.text' | 'p.text' | '#ziel';

interface Decl {
  on: boolean;
  important: boolean;
  layer: Layer;
  sel: Sel;
}

interface State {
  decls: Record<DeclId, Decl>;
  /** Reihenfolge im Quelltext, von oben nach unten */
  order: DeclId[];
  inline: { on: boolean; important: boolean };
}

// Jede Deklaration hat eine eigene Farbe. So lässt sich der gemessene Wert eindeutig zuordnen.
const COLORS: Record<DeclId | 'inline', { hex: string; rgb: string; name: string }> = {
  A: { hex: '#c62828', rgb: 'rgb(198, 40, 40)', name: 'rot' },
  B: { hex: '#1565c0', rgb: 'rgb(21, 101, 192)', name: 'blau' },
  C: { hex: '#2e7d32', rgb: 'rgb(46, 125, 50)', name: 'grün' },
  inline: { hex: '#6a1b9a', rgb: 'rgb(106, 27, 154)', name: 'lila' },
};
const INHERITED = { hex: '#1e1226', rgb: 'rgb(30, 18, 38)' };

const SPEC: Record<Sel, [number, number, number]> = {
  p: [0, 0, 1],
  '.text': [0, 1, 0],
  'p.text': [0, 1, 1],
  '#ziel': [1, 0, 0],
};

const START: State = {
  decls: {
    A: { on: true, important: false, layer: 'a', sel: '#ziel' },
    B: { on: true, important: false, layer: 'b', sel: '.text' },
    C: { on: true, important: false, layer: 'none', sel: 'p' },
  },
  order: ['A', 'B', 'C'],
  inline: { on: false, important: false },
};

const LAYER_OPTIONS = [
  { value: 'none', label: 'ohne Layer' },
  { value: 'a', label: '@layer a' },
  { value: 'b', label: '@layer b' },
] as const;
const SEL_OPTIONS = [
  { value: 'p', label: 'p (0-0-1)' },
  { value: '.text', label: '.text (0-1-0)' },
  { value: 'p.text', label: 'p.text (0-1-1)' },
  { value: '#ziel', label: '#ziel (1-0-0)' },
] as const;

const VISUAL_CSS = `.stage{display:grid;gap:6px}
.stage p{margin:0;font-size:26px;font-weight:700;line-height:1.25}
.cap{font-size:13px;color:#5b4a63}`;

type CandId = DeclId | 'inline';
interface Cand {
  id: CandId;
  important: boolean;
  inline: boolean;
  layer: Layer;
  spec: [number, number, number];
  /** Position im Quelltext. Inline steht hinter allen Stylesheets. */
  pos: number;
}

type StepKey = 'origin' | 'context' | 'inline' | 'layer' | 'spec' | 'order';
interface Step {
  key: StepKey;
  title: string;
  /** Was dieser Schritt mit den verbliebenen Kandidaten macht */
  text: string;
  /** Kandidaten, die in diesem Schritt ausscheiden */
  out: CandId[];
  status: 'entscheidet' | 'kein Unterschied' | 'nicht mehr nötig';
}

const label = (id: CandId) => (id === 'inline' ? 'style-Attribut' : `Deklaration ${id}`);
const specText = (s: [number, number, number]) => s.join('-');
const layerText = (l: Layer) => (l === 'none' ? 'ohne Layer' : `Layer ${l}`);

/**
 * Sortiert die Kandidaten nach den Kriterien der Kaskade (CSS Cascading Level 5, Abschnitt 6.1).
 * Vereinfacht: nur Autoren-Stile, ein Dokument ohne Shadow DOM, keine Animationen und Transitions.
 */
function runCascade(cands: Cand[]): { winner: CandId | null; steps: Step[]; decidedBy: StepKey | 'single' | 'none' } {
  if (cands.length === 0) return { winner: null, steps: [], decidedBy: 'none' };
  let rest = [...cands];
  let decided = rest.length === 1;
  let decidedBy: StepKey | 'single' | 'none' = decided ? 'single' : 'none';
  const steps: Step[] = [];

  const step = (key: StepKey, title: string, keep: (c: Cand[]) => Cand[], explain: (kept: Cand[], out: Cand[]) => string) => {
    if (decided) {
      steps.push({ key, title, text: 'Es ist nur noch eine Deklaration übrig.', out: [], status: 'nicht mehr nötig' });
      return;
    }
    const kept = keep(rest);
    const out = rest.filter((c) => !kept.includes(c));
    steps.push({
      key,
      title,
      text: explain(kept, out),
      out: out.map((c) => c.id),
      status: kept.length === 1 ? 'entscheidet' : 'kein Unterschied',
    });
    rest = kept;
    if (kept.length === 1) {
      decided = true;
      decidedBy = key;
    }
  };

  step(
    'origin',
    'Herkunft und Wichtigkeit',
    (c) => (c.some((x) => x.important) ? c.filter((x) => x.important) : c),
    (kept, out) =>
      out.length
        ? `Alle Deklarationen stammen von dir (Autor). ${kept.map((c) => label(c.id)).join(', ')} ${kept.length > 1 ? 'sind !important und schlagen' : 'ist !important und schlägt'} damit alle normalen Autoren-Deklarationen.`
        : kept.every((c) => c.important)
          ? 'Alle Deklarationen stammen von dir (Autor) und alle sind !important. Kein Unterschied.'
          : 'Alle Deklarationen stammen von dir (Autor), keine ist !important. Kein Unterschied.',
  );
  step(
    'context',
    'Kontext',
    (c) => c,
    () => 'Alles steht im selben Dokument, kein Shadow DOM. Kein Unterschied.',
  );
  step(
    'inline',
    'Am Element (style-Attribut)',
    (c) => (c.some((x) => x.inline) ? c.filter((x) => x.inline) : c),
    (_kept, out) =>
      out.length
        ? `Das style-Attribut hängt direkt am Element. Es schlägt jede Regel mit Selektor${rest.some((c) => c.important) ? ' (hier: unter den !important-Deklarationen)' : ''}, egal wie spezifisch oder in welchem Layer.`
        : 'Kein style-Attribut im Rennen. Kein Unterschied.',
  );
  step(
    'layer',
    'Cascade Layers',
    (c) => {
      const imp = c[0].important;
      // Normal: später deklarierter Layer gewinnt, ohne Layer ist der implizite letzte Layer.
      // !important: Reihenfolge umgedreht.
      const rank = (l: Layer) => (imp ? { a: 2, b: 1, none: 0 }[l] : { a: 0, b: 1, none: 2 }[l]);
      const best = Math.max(...c.map((x) => rank(x.layer)));
      return c.filter((x) => rank(x.layer) === best);
    },
    (kept, out) => {
      if (!out.length) return `Alle verbliebenen Deklarationen liegen ${kept[0].layer === 'none' ? 'außerhalb von Layern' : 'im Layer ' + kept[0].layer}. Kein Unterschied.`;
      const imp = kept[0].important;
      return imp
        ? `Bei !important dreht sich die Layer-Reihenfolge um: Der zuerst deklarierte Layer gewinnt, ohne Layer verliert. Gewinner: ${layerText(kept[0].layer)}.`
        : `Bei normalen Deklarationen gewinnt der später deklarierte Layer (@layer a, b → b schlägt a). CSS ohne Layer schlägt alle Layer. Gewinner: ${layerText(kept[0].layer)}.`;
    },
  );
  step(
    'spec',
    'Spezifität',
    (c) => {
      const cmp = (x: [number, number, number], y: [number, number, number]) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
      const best = c.reduce((m, x) => (cmp(x.spec, m) > 0 ? x.spec : m), c[0].spec);
      return c.filter((x) => cmp(x.spec, best) === 0);
    },
    (kept, out) =>
      out.length
        ? `Die höchste Spezifität hat ${specText(kept[0].spec)} (${kept.map((c) => label(c.id)).join(', ')}). Spalten von links nach rechts vergleichen: ID, Klasse, Element.`
        : `Alle verbliebenen Selektoren haben die Spezifität ${specText(kept[0].spec)}. Kein Unterschied.`,
  );
  step(
    'order',
    'Reihenfolge im Quelltext',
    (c) => [c.reduce((m, x) => (x.pos > m.pos ? x : m), c[0])],
    (kept) => `${label(kept[0].id)} steht weiter unten im Quelltext und gewinnt.`,
  );

  return { winner: rest[0].id, steps, decidedBy };
}

/** Kaskaden-Playground: mehrere Deklarationen konkurrieren um `color` auf demselben Element. */
export default function CascadePlayground() {
  const [s, setS] = useState<State>(START);
  const [measured, setMeasured] = useState<string | null>(null);

  const setDecl = <K extends keyof Decl>(id: DeclId, k: K) => (v: Decl[K]) =>
    setS((p) => ({ ...p, decls: { ...p.decls, [id]: { ...p.decls[id], [k]: v } } }));
  const move = (id: DeclId, dir: -1 | 1) =>
    setS((p) => {
      const i = p.order.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= p.order.length) return p;
      const order = [...p.order];
      [order[i], order[j]] = [order[j], order[i]];
      return { ...p, order };
    });

  // CSS erzeugen: Layer-Reihenfolge fest oben, dann die Deklarationen in Quelltext-Reihenfolge
  const blocks = s.order
    .filter((id) => s.decls[id].on)
    .map((id) => {
      const d = s.decls[id];
      const decl = `color: ${COLORS[id].hex}${d.important ? ' !important' : ''}; /* ${id} */`;
      return d.layer === 'none' ? `${d.sel} {\n  ${decl}\n}` : `@layer ${d.layer} {\n  ${d.sel} {\n    ${decl}\n  }\n}`;
    });
  const css = ['@layer a, b;', ...blocks].join('\n\n');
  const styleAttr = s.inline.on ? ` style="color: ${COLORS.inline.hex}${s.inline.important ? ' !important' : ''}"` : '';
  const pHtml = `<p id="ziel" class="text"${styleAttr}>Welche Farbe gewinnt?</p>`;
  const html = `<div class="stage">${pHtml}<span class="cap">Alle Regeln zielen auf dieses eine p-Element.</span></div>`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.getElementById('ziel');
    if (!el) return;
    setMeasured(doc.defaultView!.getComputedStyle(el).color);
  }, []);

  const cands: Cand[] = s.order
    .map((id, i) => ({ id, i }))
    .filter(({ id }) => s.decls[id].on)
    .map(({ id, i }) => ({ id, important: s.decls[id].important, inline: false, layer: s.decls[id].layer, spec: SPEC[s.decls[id].sel], pos: i }));
  if (s.inline.on) cands.push({ id: 'inline', important: s.inline.important, inline: true, layer: 'none', spec: [0, 0, 0], pos: 99 });

  const { winner, steps, decidedBy } = runCascade(cands);
  const measuredId = measured
    ? ((Object.keys(COLORS) as CandId[]).find((k) => COLORS[k].rgb === measured) ?? (measured === INHERITED.rgb ? 'geerbt' : null))
    : null;
  const agrees = measured === null || (winner === null ? measuredId === 'geerbt' : measuredId === winner);
  const stepTitle = steps.find((x) => x.key === decidedBy)?.title;

  const computed: ComputedValue[] = measured
    ? [
        { label: 'color', value: measured, hint: 'getComputedStyle im iframe' },
        {
          label: 'Gewinner',
          value: measuredId === 'geerbt' ? 'keiner' : measuredId ? `${label(measuredId as CandId)} (${COLORS[measuredId as CandId].name})` : 'unbekannt',
          hint: measuredId === 'geerbt' ? 'Farbe vom Elternelement geerbt' : 'aus der gemessenen Farbe abgeleitet',
        },
      ]
    : [];

  const result = (
    <>
      {winner === null ? (
        <p>Keine Deklaration ist aktiv. Das Element erbt seine Farbe vom Elternelement.</p>
      ) : decidedBy === 'single' ? (
        <p>
          Nur <strong>{label(winner)}</strong> ist aktiv. Es gibt keine Konkurrenz, sie gilt einfach.
        </p>
      ) : (
        <p>
          <strong>{label(winner)}</strong> gewinnt. Entschieden hat: <strong>{stepTitle}</strong>.
        </p>
      )}
      {steps.length > 0 && decidedBy !== 'single' && (
        <ol className="cp-steps">
          {steps.map((st) => (
            <li key={st.key} className={`cp-step cp-step-${st.status === 'entscheidet' ? 'win' : st.status === 'nicht mehr nötig' ? 'skip' : 'same'}`}>
              <span className="cp-step-head">
                <span className="cp-step-title">{st.title}</span>
                <span className="cp-step-badge">{st.status}</span>
              </span>
              <span className="cp-step-text">{st.text}</span>
              {st.out.length > 0 && <span className="cp-step-out">Scheidet aus: {st.out.map(label).join(', ')}</span>}
            </li>
          ))}
        </ol>
      )}
      {!agrees && (
        <p className="cp-warn" role="status">
          Achtung: Die Messung im Browser weicht von dieser Erklärung ab. Gemessen: {measured}.
        </p>
      )}
    </>
  );

  return (
    <Playground
      title="Wer gewinnt die Kaskade?"
      task={
        <p>
          Drei Deklarationen und ein <code>style</code>-Attribut wollen die Farbe desselben Elements setzen. Schalte{' '}
          <code>!important</code> ein, verschiebe Deklarationen in Layer, ändere Selektoren und Reihenfolge. Beobachte, welcher
          Schritt der Kaskade entscheidet. Start: Ein schlichtes <code>p</code> ohne Layer schlägt <code>#ziel</code> in einem Layer.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <p className="cp-layer-note">
            Fest oben im CSS: <code>@layer a, b;</code>
          </p>
          <ol className="cp-decls" aria-label="Deklarationen in Quelltext-Reihenfolge">
            {s.order.map((id, i) => {
              const d = s.decls[id];
              return (
                <li key={id} className="cp-decl" data-on={d.on}>
                  <fieldset className="cp-fieldset">
                    <legend className="cp-legend">
                      <span className="cp-swatch" style={{ background: COLORS[id].hex }} aria-hidden="true" />
                      Deklaration {id} ({COLORS[id].name})
                      <span className="cp-pos">Position {i + 1}</span>
                    </legend>
                    <Toggle label="aktiv" checked={d.on} onChange={setDecl(id, 'on')} />
                    <Toggle label="!important" checked={d.important} onChange={setDecl(id, 'important')} />
                    <Select label={`Layer von ${id}`} value={d.layer} options={LAYER_OPTIONS} onChange={setDecl(id, 'layer')} />
                    <Select label={`Selektor von ${id}`} value={d.sel} options={SEL_OPTIONS} onChange={setDecl(id, 'sel')} />
                    <div className="cp-move">
                      <button type="button" className="cp-btn" aria-disabled={i === 0} onClick={() => move(id, -1)}>
                        ↑ früher<span className="sr-only"> im Quelltext: Deklaration {id}</span>
                      </button>
                      <button type="button" className="cp-btn" aria-disabled={i === s.order.length - 1} onClick={() => move(id, 1)}>
                        ↓ später<span className="sr-only"> im Quelltext: Deklaration {id}</span>
                      </button>
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
          <fieldset className="cp-fieldset cp-inline">
            <legend className="cp-legend">
              <span className="cp-swatch" style={{ background: COLORS.inline.hex }} aria-hidden="true" />
              style-Attribut ({COLORS.inline.name})
            </legend>
            <Toggle label="aktiv" checked={s.inline.on} onChange={(v) => setS((p) => ({ ...p, inline: { ...p.inline, on: v } }))} />
            <Toggle
              label="!important"
              checked={s.inline.important}
              onChange={(v) => setS((p) => ({ ...p, inline: { ...p.inline, important: v } }))}
            />
          </fieldset>
        </>
      }
      preview={<LivePreview title="Vorschau: Kaskade" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={110} onRender={onRender} />}
      aside={
        cands.length > 0 ? (
          <ul className="cp-cands" aria-label="Alle Kandidaten im Überblick">
            {cands.map((c) => (
              <li key={c.id} className={c.id === winner ? 'cp-cand cp-cand-win' : 'cp-cand'}>
                <span className="cp-swatch" style={{ background: COLORS[c.id].hex }} aria-hidden="true" />
                <span className="cp-cand-name">{label(c.id)}</span>
                <span className="cp-cand-meta">
                  {c.inline ? 'style-Attribut' : `${s.decls[c.id as DeclId].sel} · ${layerText(c.layer)}`}
                  {c.important ? ' · !important' : ''}
                </span>
                {c.id === winner && <span className="cp-cand-badge">gewinnt</span>}
              </li>
            ))}
          </ul>
        ) : null
      }
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: pHtml },
      ]}
      note="Die Farbe misst dein Browser live mit getComputedStyle. Die Schritte berechnet der Playground selbst nach der Spezifikation (CSS Cascading Level 5) und vergleicht sie mit der Messung. Vereinfacht: nur deine eigenen Stile (Autor), ein Dokument ohne Shadow DOM, keine Animationen oder Transitions."
    />
  );
}
