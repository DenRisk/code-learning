'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { compareSpec, formatSpec, specificity, type Spec } from './SpecificityPlayground';
import '../../../../styles/demos/css-antipatterns.css';

/*
 * Lektion „Spezifitätsprobleme und Antipatterns“: Ein Button soll rot werden, eine alte Regel hält ihn blau.
 * Die Besucherin wählt Fixes aus festen Listen. Der Browser misst in der Vorschau, welche Farbe gewinnt.
 * Daneben sortiert ein kleines Modell der Kaskade (CSS Cascade 5, nur Autoren-CSS) dieselben Deklarationen.
 * Stimmen Messung und Modell nicht überein, zeigt der Playground einen Hinweis.
 * Kein eingegebener Text: Alles CSS stammt aus festen Bausteinen dieser Datei.
 */

type CompFix = 'none' | 'important' | 'id' | 'hack' | 'copy' | 'inline';
type LegacyFix = 'none' | 'layer' | 'layers' | 'where' | 'is' | 'flat';
type DeclKey = 'legacy' | 'danger' | 'inline' | 'muted';

const COLORS: Record<DeclKey, { hex: string; name: string }> = {
  legacy: { hex: '#1d5fb8', name: 'blau' },
  danger: { hex: '#c62828', name: 'rot' },
  inline: { hex: '#a31515', name: 'dunkelrot' },
  muted: { hex: '#5f6368', name: 'grau' },
};

const COMP_FIXES: { value: CompFix; label: string; note: string }[] = [
  { value: 'none', label: 'Nichts ändern', note: 'Die Komponente nutzt eine einzelne Klasse. So sollte es sein, nur verliert sie hier.' },
  {
    value: 'important',
    label: '!important ergänzen',
    note: 'Löst das Symptom. Jede spätere Änderung von background-color an diesem Button braucht jetzt ebenfalls !important.',
  },
  {
    value: 'id',
    label: 'ID ergänzen (#pay.btn--danger)',
    note: 'Bindet die Regel an genau ein Element. Und eine ID allein reicht hier nicht, weil die Legacy-Regel auch eine ID hat.',
  },
  {
    value: 'hack',
    label: 'Klasse verdreifachen (.btn--danger.btn--danger.btn--danger)',
    note: 'Erlaubt, aber ein Hack. Gegen eine ID helfen beliebig viele Klassen nicht, denn Spezifität hat keinen Übertrag.',
  },
  {
    value: 'copy',
    label: 'Legacy-Selektor kopieren und verlängern',
    note: 'Funktioniert, koppelt die Komponente aber an die Struktur der Checkout-Seite. Der Button sieht woanders anders aus.',
  },
  {
    value: 'inline',
    label: 'Inline-Style am Button',
    note: 'Schlägt jede normale Regel. Varianten über Klassen greifen danach nicht mehr.',
  },
];

const LEGACY_FIXES: { value: LegacyFix; label: string; note: string }[] = [
  { value: 'none', label: 'Unverändert lassen', note: 'Die alte Regel bleibt mit ID und Typselektor so stark, wie sie ist.' },
  {
    value: 'layer',
    label: 'In @layer legacy einpacken',
    note: 'Normale Regeln in einem Layer verlieren gegen alles ohne Layer. Die Spezifität der alten Regel spielt dann keine Rolle mehr.',
  },
  {
    value: 'layers',
    label: '@layer legacy, components (beide in Layern)',
    note: 'Die Rangfolge steht an einer Stelle ganz oben. Der spätere Layer gewinnt bei normalen Regeln.',
  },
  { value: 'where', label: 'Mit :where() entschärfen', note: 'Die Regel trifft dieselben Elemente, wiegt aber nur noch so viel wie button.' },
  { value: 'is', label: 'Mit :is() „entschärfen“', note: ':is() zählt wie sein spezifischstes Argument. Die Regel bleibt genauso stark.' },
  {
    value: 'flat',
    label: 'Auf eine Klasse senken (.btn)',
    note: 'Echter Umbau: gleiche Spezifität wie die Komponente, und die steht später. Erfordert passende Klassen im HTML.',
  },
];

const LEGACY_SELECTOR: Record<LegacyFix, string> = {
  none: '#checkout .panel button',
  layer: '#checkout .panel button',
  layers: '#checkout .panel button',
  where: ':where(#checkout .panel) button',
  is: ':is(#checkout .panel) button',
  flat: '.btn',
};

const DANGER_SELECTOR: Record<CompFix, string> = {
  none: '.btn--danger',
  important: '.btn--danger',
  id: '#pay.btn--danger',
  hack: '.btn--danger.btn--danger.btn--danger',
  copy: '#checkout .panel button.btn--danger',
  inline: '.btn--danger',
};

interface Decl {
  key: DeclKey;
  /** Kurzname in Tabelle und Text */
  label: string;
  /** null = style-Attribut */
  selector: string | null;
  spec: Spec | null;
  important: boolean;
  inline: boolean;
  /** Name des Layers, null = ohne Layer */
  layer: string | null;
  /** Position im Stylesheet (1 = zuerst) */
  order: number;
}

interface State {
  comp: CompFix;
  legacy: LegacyFix;
  legacyImportant: boolean;
  next: boolean;
}

const START: State = { comp: 'none', legacy: 'none', legacyImportant: false, next: false };

/* ------------------------------------------------------------------ Modell der Kaskade */
// CSS Cascade 5, Abschnitt 6.1 (https://www.w3.org/TR/css-cascade-5/#cascade-sort), nur Autoren-CSS ohne Shadow DOM:
// 1. Wichtigkeit, 2. style-Attribut, 3. Layer (normal: letzter gewinnt, wichtig: erster gewinnt,
// ohne Layer = implizit letzter Layer), 4. Spezifität, 5. Reihenfolge.

type Step = 'Wichtigkeit' | 'style-Attribut' | 'Layer' | 'Spezifität' | 'Reihenfolge';

/** Rang eines Layers: Index in der Reihenfolge. Ohne Layer = implizit letzter Layer. */
const layerRank = (layer: string | null, layers: string[]) => (layer === null ? layers.length : layers.indexOf(layer));

/** > 0: a gewinnt. step: der Schritt, der entschieden hat. */
function cascadeCompare(a: Decl, b: Decl, layers: string[]): { diff: number; step: Step } {
  if (a.important !== b.important) return { diff: a.important ? 1 : -1, step: 'Wichtigkeit' };
  if (a.inline !== b.inline) return { diff: a.inline ? 1 : -1, step: 'style-Attribut' };
  const ra = layerRank(a.layer, layers);
  const rb = layerRank(b.layer, layers);
  if (ra !== rb) return { diff: a.important ? rb - ra : ra - rb, step: 'Layer' };
  const s = compareSpec(a.spec ?? [0, 0, 0], b.spec ?? [0, 0, 0]);
  if (s !== 0) return { diff: s, step: 'Spezifität' };
  return { diff: a.order - b.order, step: 'Reihenfolge' };
}

function ranking(decls: Decl[], layers: string[]): Decl[] {
  return [...decls].sort((a, b) => cascadeCompare(b, a, layers).diff);
}

/** Was bräuchte eine spätere Regel in der Komponente, um gegen w zu gewinnen? */
function nextNeeds(w: Decl, compLayer: string | null, layers: string[]): { level: 0 | 1 | 2 | 3 | 4; text: string } {
  const base: Decl = { key: 'muted', label: '', selector: '.x', spec: [0, 1, 0], important: false, inline: false, layer: compLayer, order: 99 };
  const wins = (d: Decl) => cascadeCompare(d, w, layers).diff > 0;
  const hasId = w.spec ? w.spec[0] > 0 : false;
  if (wins(base)) return { level: 0, text: 'Eine einzelne Klasse reicht, wenn sie später im Code steht.' };
  if (wins({ ...base, spec: w.spec })) {
    return {
      level: hasId ? 2 : 1,
      text: `Ein Selektor mit mindestens ${formatSpec(w.spec!)} und später im Code${hasId ? ', also selbst wieder mit ID' : ''}.`,
    };
  }
  if (wins({ ...base, important: true })) return { level: 2, text: '!important (dann reicht eine Klasse). Ab hier eskaliert es.' };
  if (wins({ ...base, important: true, spec: w.spec })) {
    return { level: 3, text: `!important und zusätzlich mindestens ${formatSpec(w.spec!)}.` };
  }
  return {
    level: 4,
    text: 'Aus der Komponente heraus gar nicht mehr, auch nicht mit !important. Nur eine Änderung der Layer-Reihenfolge oder ein wichtiger Inline-Style hilft.',
  };
}

const LEVEL_LABEL = ['keine', 'gering', 'hoch', 'sehr hoch', 'Sackgasse'] as const;

/* ------------------------------------------------------------------ Bausteine */

function build(s: State) {
  const layers = s.legacy === 'layers' ? ['legacy', 'components'] : s.legacy === 'layer' ? ['legacy'] : [];
  const legacyLayer = s.legacy === 'layer' || s.legacy === 'layers' ? 'legacy' : null;
  const compLayer = s.legacy === 'layers' ? 'components' : null;
  const legacySel = LEGACY_SELECTOR[s.legacy];
  const dangerSel = DANGER_SELECTOR[s.comp];

  const decls: Decl[] = [
    {
      key: 'legacy',
      label: 'Legacy',
      selector: legacySel,
      spec: specificity(legacySel),
      important: s.legacyImportant,
      inline: false,
      layer: legacyLayer,
      order: 1,
    },
    {
      key: 'danger',
      label: 'Komponente',
      selector: dangerSel,
      spec: specificity(dangerSel),
      important: s.comp === 'important',
      inline: false,
      layer: compLayer,
      order: 2,
    },
  ];
  if (s.comp === 'inline') {
    decls.push({ key: 'inline', label: 'style-Attribut', selector: null, spec: null, important: false, inline: true, layer: null, order: 0 });
  }
  if (s.next) {
    decls.push({
      key: 'muted',
      label: 'Nächste Änderung',
      selector: '.btn--muted',
      spec: specificity('.btn--muted'),
      important: false,
      inline: false,
      layer: compLayer,
      order: 3,
    });
  }

  const decl = (d: Decl, indent: string) =>
    `${indent}${d.selector} {\n${indent}  background-color: ${COLORS[d.key].hex}${d.important ? ' !important' : ''}; /* ${COLORS[d.key].name} */\n${indent}}`;
  const wrap = (layer: string | null, body: string) =>
    layer ? `@layer ${layer} {\n${body.replace(/^/gm, '  ')}\n}` : body;

  const legacy = decls[0];
  const comp = decls.filter((d) => d.key === 'danger' || d.key === 'muted');
  const parts: string[] = [];
  if (layers.length) parts.push(`@layer ${layers.join(', ')};`);
  parts.push(`/* legacy.css: alt, viele Seiten hängen daran */\n${wrap(legacyLayer, decl(legacy, ''))}`);
  parts.push(`/* button.css: die Komponente */\n${wrap(compLayer, comp.map((d) => decl(d, '')).join('\n\n'))}`);
  const css = parts.join('\n\n');

  const classes = `btn btn--danger${s.next ? ' btn--muted' : ''}`;
  const style = s.comp === 'inline' ? ` style="background-color: ${COLORS.inline.hex}"` : '';
  const html = `<div id="checkout" class="page">
  <section class="panel">
    <h2 class="panel__title">Bestellung 4711</h2>
    <button type="button" id="pay" class="${classes}"${style}>Bestellung stornieren</button>
  </section>
</div>`;

  return { decls, layers, compLayer, css, html };
}

// Nur Darstellung. Setzt bewusst keine background-color am Button, damit nur die Regeln oben konkurrieren.
const VISUAL_CSS = `.panel{max-width:340px;padding:16px;border:1px solid #d9c6e2;border-radius:12px}
.panel__title{margin:0 0 12px;font-size:16px}
#pay{min-height:44px;padding:10px 16px;border:0;border-radius:8px;font:inherit;font-weight:600;color:#fff}`;

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

interface Measured {
  key: string;
  bg: string;
  /** Welche Selektoren trifft der Button laut element.matches()? */
  matches: Partial<Record<DeclKey, boolean>>;
}

/** Spezifitätskrieg: Welcher Fix macht den Button rot, und was kostet er die nächste Änderung? */
export default function SpecificityWarPlayground() {
  const [s, setS] = useState<State>(START);
  const [measuredRaw, setM] = useState<Measured | null>(null);

  const { decls, layers, compLayer, css, html } = useMemo(() => build(s), [s]);
  const key = `${css}\n${html}`;
  const m = measuredRaw?.key === key ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const el = doc.getElementById('pay');
      if (!el) return;
      const matches: Measured['matches'] = {};
      for (const d of decls) matches[d.key] = d.selector ? el.matches(d.selector) : el.hasAttribute('style');
      setM({ key, bg: doc.defaultView!.getComputedStyle(el).backgroundColor, matches });
    },
    [decls, key],
  );

  // Modell: nur Deklarationen, die den Button laut Browser treffen
  const active = m ? decls.filter((d) => m.matches[d.key]) : decls;
  const ranked = ranking(active, layers);
  const predicted = ranked[0] ?? null;
  const runnerUp = ranked[1] ?? null;

  // Messung: Welche Deklaration hat die gemessene Farbe?
  const measuredKey = m ? ((Object.keys(COLORS) as DeclKey[]).find((k) => hexToRgb(COLORS[k].hex) === m.bg) ?? null) : null;
  const measuredDecl = measuredKey ? (decls.find((d) => d.key === measuredKey) ?? null) : null;
  const mismatch = m !== null && predicted !== null && measuredKey !== predicted.key;

  // Kosten: gegen die stärkste Deklaration ohne die „nächste Änderung“
  const competitors = ranking(
    active.filter((d) => d.key !== 'muted'),
    layers,
  );
  const needs = competitors[0] ? nextNeeds(competitors[0], compLayer, layers) : null;

  const isRed = measuredKey === 'danger' || measuredKey === 'inline';
  const computed: ComputedValue[] = m
    ? [
        { label: 'background-color', value: m.bg, hint: 'getComputedStyle am Button' },
        {
          label: 'Gemessener Gewinner',
          value: measuredDecl ? `${measuredDecl.label} (${COLORS[measuredDecl.key].name})` : 'unbekannte Farbe',
          hint: 'aus der gemessenen Farbe',
        },
        { label: 'Vorhersage des Modells', value: predicted ? predicted.label : 'keine', hint: 'Kaskade nach CSS Cascade 5' },
        { label: 'Stimmen überein', value: m && predicted ? (mismatch ? 'nein' : 'ja') : '…', hint: 'Messung gegen Modell' },
        {
          label: s.next ? 'Nächste Änderung greift' : 'Button ist rot',
          value: s.next ? (measuredKey === 'muted' ? 'ja' : 'nein') : isRed ? 'ja' : 'nein',
          hint: s.next ? '.btn--muted wird grau' : 'Ziel der Aufgabe',
        },
      ]
    : [];

  const compNote = COMP_FIXES.find((f) => f.value === s.comp)!.note;
  const legacyNote = LEGACY_FIXES.find((f) => f.value === s.legacy)!.note;

  const result = !m ? (
    <p>Die Vorschau wird gemessen …</p>
  ) : (
    <>
      {predicted && runnerUp && (
        <p>
          <strong>{predicted.label}</strong> ({COLORS[predicted.key].name}) gewinnt gegen {runnerUp.label}. Entschieden hat der Schritt{' '}
          <strong>{cascadeCompare(predicted, runnerUp, layers).step}</strong>
          {stepDetail(predicted, runnerUp, layers)}
        </p>
      )}
      {mismatch && (
        <p className="apt-warn">
          Achtung: Der Browser misst {measuredDecl ? measuredDecl.label : 'eine andere Farbe'}, das Modell sagt {predicted!.label}. Das
          Modell dieser Seite ist vereinfacht (nur Autoren-CSS, kein Shadow DOM, keine Animationen). Die Messung zählt.
        </p>
      )}
      <p>
        <strong>Fix an der Komponente:</strong> {compNote}
      </p>
      <p>
        <strong>Fix am Legacy-CSS:</strong> {legacyNote}
        {s.legacyImportant && (s.legacy === 'layer' || s.legacy === 'layers')
          ? ' Hier aber mit Haken: Die Legacy-Regel ist wichtig, und bei !important gewinnt der früheste Layer. Das Einpacken macht sie stärker.'
          : ''}
      </p>
      {needs && (
        <p>
          <strong>Kosten für die nächste Änderung ({LEVEL_LABEL[needs.level]}):</strong> {needs.text}{' '}
          {!s.next && 'Schalte „Nächste Änderung testen“ ein, um es zu messen.'}
        </p>
      )}
      <p>
        Mehr zu den einzelnen Schritten: <Link href="/css/kaskade/">Kaskade</Link>, <Link href="/css/cascade-layers/">Cascade Layers</Link>,{' '}
        <Link href="/css/is-where-not/">:is() und :where()</Link>.
      </p>
    </>
  );

  return (
    <Playground
      title="Spezifitätskrieg: Warum wird der Button nicht rot?"
      task={
        <p>
          Der Button hat die Klasse <code>.btn--danger</code> und soll rot sein. Eine alte Regel aus <code>legacy.css</code> hält ihn blau.
          Wähle einen Fix an der Komponente oder am Legacy-CSS. Schalte dann „Nächste Änderung testen“ ein: Lässt sich der Button danach
          noch mit einer einfachen Klasse grau machen?
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Fix an der Komponente"
            value={s.comp}
            options={COMP_FIXES.map(({ value, label }) => ({ value, label }))}
            onChange={(comp) => setS((p) => ({ ...p, comp }))}
          />
          <Select
            label="Fix am Legacy-CSS"
            value={s.legacy}
            options={LEGACY_FIXES.map(({ value, label }) => ({ value, label }))}
            onChange={(legacy) => setS((p) => ({ ...p, legacy }))}
          />
          <Toggle
            label="Legacy-Regel hat schon !important"
            hint="Wie in vielen alten Codebasen"
            checked={s.legacyImportant}
            onChange={(legacyImportant) => setS((p) => ({ ...p, legacyImportant }))}
          />
          <Toggle
            label="Nächste Änderung testen"
            hint="Später: .btn--muted (eine Klasse, steht ganz unten) soll den Button grau machen"
            checked={s.next}
            onChange={(next) => setS((p) => ({ ...p, next }))}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Spezifitätskrieg" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={130} onRender={onRender} />}
      aside={<RankTable ranked={ranked} all={decls} layers={layers} measuredKey={measuredKey} ready={m !== null} />}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: html },
      ]}
      note="Die Farbe misst dein Browser live in der Vorschau (getComputedStyle), ebenso, welche Selektoren den Button treffen (element.matches). Spezifität und Rangfolge rechnet diese Seite selbst nach CSS Cascade 5 und Selectors Level 4 aus, vereinfacht auf Autoren-CSS. Rahmen, Abstände und Schrift des Buttons stehen in einem zusätzlichen Darstellungs-CSS, das keine Hintergrundfarbe setzt."
    />
  );
}

function stepDetail(a: Decl, b: Decl, layers: string[]) {
  const { step } = cascadeCompare(a, b, layers);
  const layerName = (d: Decl) => (d.layer ? `Layer ${d.layer}` : 'CSS ohne Layer');
  switch (step) {
    case 'Wichtigkeit':
      return ': Eine Deklaration mit !important schlägt jede normale, egal wie spezifisch.';
    case 'style-Attribut':
      return ': Deklarationen im style-Attribut schlagen Regeln mit Selektor derselben Wichtigkeit.';
    case 'Layer':
      return a.important
        ? `: Beide sind wichtig. Bei !important gewinnt der frühere Layer (${layerName(a)} vor ${layerName(b)}), CSS ohne Layer verliert.`
        : `: ${layerName(a)} steht in der Rangfolge nach ${layerName(b)}. Die Spezifität wird gar nicht mehr verglichen.`;
    case 'Spezifität':
      return `: ${formatSpec(a.spec!)} gegen ${formatSpec(b.spec!)}.`;
    case 'Reihenfolge':
      return `: Gleiche Spezifität ${formatSpec(a.spec!)}, die spätere Regel gewinnt.`;
  }
}

function RankTable({
  ranked,
  all,
  layers,
  measuredKey,
  ready,
}: {
  ranked: Decl[];
  all: Decl[];
  layers: string[];
  measuredKey: DeclKey | null;
  ready: boolean;
}) {
  // Nicht treffende Deklarationen (sollte hier nie vorkommen) hinten anhängen
  const rows = [...ranked, ...all.filter((d) => !ranked.includes(d))];
  return (
    <div className="pg-diagram ap-table-wrap" tabIndex={0} role="region" aria-label="Rangfolge der Deklarationen, waagerecht scrollbar">
      <table className="ap-table">
        <caption>Rangfolge nach dem Modell der Kaskade (oben gewinnt)</caption>
        <thead>
          <tr>
            <th scope="col">Rang</th>
            <th scope="col">Deklaration</th>
            <th scope="col">!important</th>
            <th scope="col">Layer</th>
            <th scope="col">Spezifität</th>
            <th scope="col">Gemessen</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d, i) => (
            <tr key={d.key} className={i === 0 ? 'is-winner' : undefined}>
              <td>{ranked.includes(d) ? `${i + 1}.` : '–'}</td>
              <th scope="row">
                <span className="ap-dot" style={{ background: COLORS[d.key].hex }} aria-hidden="true" /> {d.label}
                <code className="ap-sel">{d.selector ?? 'style="…"'}</code>
              </th>
              <td>{d.important ? 'ja' : 'nein'}</td>
              <td>{d.inline ? '–' : d.layer ? `${d.layer} (${layers.indexOf(d.layer) + 1}.)` : 'ohne'}</td>
              <td className="ap-mono">{d.spec ? formatSpec(d.spec) : 'keine'}</td>
              <td>{!ready ? '…' : measuredKey === d.key ? 'gewinnt' : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
