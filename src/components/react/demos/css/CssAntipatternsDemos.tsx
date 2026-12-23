'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';
import { compareSpec, formatSpec, specificity, type Spec } from './specificity';
import '../../../../styles/demos/css-antipatterns.css';

// Drei kleine Demos zur Lektion „Spezifitätsprobleme und Antipatterns“. Ein Button soll rot werden,
// eine alte Regel hält ihn blau. Welche Farbe gewinnt, misst der Browser in der Vorschau. Warum sie gewinnt,
// rechnet ein kleines Modell der Kaskade aus (nur Autoren-CSS). Weichen beide ab, erscheint ein Hinweis.

type Key = 'old' | 'danger' | 'inline' | 'muted';
const COLORS: Record<Key, { hex: string; name: string }> = {
  old: { hex: '#1d5fb8', name: 'blau' },
  danger: { hex: '#c62828', name: 'rot' },
  inline: { hex: '#a31515', name: 'dunkelrot' },
  muted: { hex: '#5f6368', name: 'grau' },
};

interface Decl {
  key: Key;
  /** null = style-Attribut */
  selector: string | null;
  important?: boolean;
  /** Liegt in @layer legacy. Alles andere steht ohne Layer. */
  layered?: boolean;
}

/* ---------- Modell der Kaskade ---------- */
// Reihenfolge der Schritte: Wichtigkeit, style-Attribut, Layer, Spezifität, Position im Code.
// CSS ohne Layer zählt als letzter Layer. Bei normalen Regeln gewinnt der letzte, bei wichtigen der erste.

type Step = 'Wichtigkeit' | 'style-Attribut' | 'Layer' | 'Spezifität' | 'Reihenfolge';
const specOf = (d: Decl): Spec => (d.selector ? specificity(d.selector) : [0, 0, 0]);

/** diff > 0: a gewinnt. Die Position im Code ist der Index in der Liste. */
function compare(a: Decl, b: Decl, list: Decl[]): { diff: number; step: Step } {
  if (!!a.important !== !!b.important) return { diff: a.important ? 1 : -1, step: 'Wichtigkeit' };
  if (!a.selector !== !b.selector) return { diff: a.selector ? -1 : 1, step: 'style-Attribut' };
  if (!!a.layered !== !!b.layered) return { diff: !!a.layered === !!a.important ? 1 : -1, step: 'Layer' };
  const s = compareSpec(specOf(a), specOf(b));
  if (s !== 0) return { diff: s, step: 'Spezifität' };
  return { diff: list.indexOf(a) - list.indexOf(b), step: 'Reihenfolge' };
}
const rank = (list: Decl[]) => [...list].sort((a, b) => compare(b, a, list).diff);

/* ---------- Gemeinsame Teile ---------- */

// Nur Darstellung. Setzt keine Hintergrundfarbe am Button, damit nur die gezeigten Regeln konkurrieren.
const VISUAL = `body{padding:12px}
#pay{min-height:44px;padding:8px 16px;border:0;border-radius:8px;font:inherit;font-weight:600;color:#fff}`;

function build(decls: Decl[]) {
  const css = decls
    .filter((d) => d.selector)
    .map((d) => {
      const rule = `${d.selector} {\n  background: ${COLORS[d.key].hex}${d.important ? ' !important' : ''}; /* ${COLORS[d.key].name} */\n}`;
      return d.layered ? `@layer legacy {\n${rule.replace(/^/gm, '  ')}\n}` : rule;
    })
    .join('\n\n');
  const has = (k: Key) => decls.some((d) => d.key === k);
  const html = `<div id="checkout">
  <div class="panel">
    <button id="pay" class="btn btn--danger${has('muted') ? ' btn--muted' : ''}"${has('inline') ? ` style="background: ${COLORS.inline.hex}"` : ''}>Stornieren</button>
  </div>
</div>`;
  return { css, html };
}

const toRgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

/** Misst, welche Deklaration im Browser gewinnt, und vergleicht mit dem Modell */
function useWar(decls: Decl[]) {
  const { css, html } = build(decls);
  const key = `${css}\n${html}`;
  const [m, setM] = useState<{ key: string; bg: string } | null>(null);
  const onRender = useCallback(
    (doc: Document) => {
      const el = doc.getElementById('pay');
      if (el && doc.defaultView) setM({ key, bg: doc.defaultView.getComputedStyle(el).backgroundColor });
    },
    [key],
  );
  const ranked = rank(decls);
  const bg = m?.key === key ? m.bg : null;
  const measured = bg ? (decls.find((d) => toRgb(COLORS[d.key].hex) === bg) ?? null) : null;
  return {
    css,
    html,
    ranked,
    ready: bg !== null,
    mismatch: bg !== null && measured?.key !== ranked[0].key,
    color: measured ? COLORS[measured.key].name : 'in einer anderen Farbe',
    winner: measured?.key ?? null,
    preview: <LivePreview title="Vorschau: Button „Stornieren“" html={html} css={`${VISUAL}\n${css}`} minHeight={68} onRender={onRender} />,
  };
}
type War = ReturnType<typeof useWar>;

/** Eine Zeile pro Regel, im Code von oben nach unten. Rechts Spezifität oder ein anderer Wert. */
function rules(war: War, decls: Decl[], value: (d: Decl) => ReactNode): Fact[] {
  return decls.map((d) => ({
    label: (
      <>
        <span className="ap-dot" style={{ background: COLORS[d.key].hex }} aria-hidden="true" />
        {COLORS[d.key].name}:{' '}
        <code className="ap-sel">{d.selector ?? 'style="…"'}</code>
      </>
    ),
    value: (
      <>
        {value(d)}
        {war.winner === d.key && ' · gewinnt'}
      </>
    ),
    tone: war.winner === d.key ? 'good' : undefined,
  }));
}

function Result({ war, children }: { war: War; children: ReactNode }) {
  if (!war.ready) return <>Die Vorschau wird gemessen …</>;
  if (war.mismatch) return <>Dein Browser zeigt den Button {war.color}. Die Rechnung dieser Seite hat etwas anderes erwartet. Es zählt die Messung.</>;
  return (
    <>
      Der Button ist <strong>{war.color}</strong>. {children}
    </>
  );
}

const codeDetail = (war: War) => ({
  label: 'Code',
  content: (
    <>
      <MiniCode lang="css" code={war.css} />
      <MiniCode lang="html" code={war.html} />
    </>
  ),
});

const spec = (d: Decl) => (d.selector ? formatSpec(specOf(d)) : 'inline');
const OLD = '#checkout .panel button';
const MUTED: Decl = { key: 'muted', selector: '.btn--muted' };

/* ---------- 1. Die neue Regel stärker machen ---------- */

type Raise = 'none' | 'id' | 'hack' | 'copy' | 'important' | 'inline';
const RAISE: Record<Raise, { label: string; selector: string; text: string; next: string }> = {
  none: {
    label: 'nichts',
    selector: '.btn--danger',
    text: 'Eine einzelne Klasse verliert gegen die ID.',
    next: 'Auch .btn--muted verliert gegen die ID.',
  },
  id: {
    label: 'eine ID',
    selector: '#pay.btn--danger',
    text: 'Bei IDs und Klassen steht es unentschieden. Der Typ button entscheidet.',
    next: 'Auch .btn--muted verliert gegen die ID.',
  },
  hack: {
    label: 'die Klasse dreimal',
    selector: '.btn--danger.btn--danger.btn--danger',
    text: 'Gegen eine ID helfen beliebig viele Klassen nicht.',
    next: 'Auch .btn--muted verliert gegen die ID.',
  },
  copy: {
    label: 'der alte Selektor, verlängert',
    selector: '#checkout .panel button.btn--danger',
    text: 'Aber die Regel wirkt jetzt nur noch auf der Checkout-Seite.',
    next: 'Für Grau reicht eine einzelne Klasse nicht.',
  },
  important: {
    label: '!important',
    selector: '.btn--danger',
    text: 'Schalte die nächste Änderung ein und schau, was das kostet.',
    next: 'Für Grau bräuchte .btn--muted jetzt auch !important.',
  },
  inline: {
    label: 'ein style-Attribut',
    selector: '.btn--danger',
    text: 'Das style-Attribut schlägt jede normale Regel.',
    next: 'Für Grau bräuchte .btn--muted jetzt !important.',
  },
};
const RAISE_OPTIONS = (Object.keys(RAISE) as Raise[]).map((value) => ({ value, label: RAISE[value].label }));

export function AntipatternsRaiseDemo() {
  const [fix, setFix] = useState<Raise>('none');
  const [next, setNext] = useState(false);
  const decls: Decl[] = [
    { key: 'old', selector: OLD },
    { key: 'danger', selector: RAISE[fix].selector, important: fix === 'important' },
    ...(fix === 'inline' ? [{ key: 'inline', selector: null } as Decl] : []),
    ...(next ? [MUTED] : []),
  ];
  const war = useWar(decls);
  return (
    <MiniPlayground
      title="Die neue Regel verstärken"
      task="Mach den Button rot. Kann ihn danach noch eine einzelne Klasse grau machen?"
      onReset={() => {
        setFix('none');
        setNext(false);
      }}
      controls={
        <>
          <Select label=".btn--danger bekommt dazu" value={fix} options={RAISE_OPTIONS} onChange={setFix} />
          <Toggle label="Nächste Änderung: .btn--muted (grau)" checked={next} onChange={setNext} />
        </>
      }
      result={<Result war={war}>{next ? RAISE[fix].next : RAISE[fix].text}</Result>}
      details={[codeDetail(war)]}
    >
      {war.preview}
      <Facts items={rules(war, decls, (d) => `${spec(d)}${d.important ? ' !important' : ''}`)} />
    </MiniPlayground>
  );
}

/* ---------- 2. Die alte Regel absenken ---------- */

type Lower = 'none' | 'is' | 'where' | 'layer' | 'flat';
const LOWER: Record<Lower, { label: string; selector: string; layered?: boolean; text: string }> = {
  none: { label: 'keiner', selector: OLD, text: 'Die alte Regel hat eine ID und ist damit zu stark.' },
  is: { label: ':is()', selector: ':is(#checkout .panel) button', text: ':is() zählt wie sein stärkstes Argument. Die ID wirkt weiter.' },
  where: { label: ':where()', selector: ':where(#checkout .panel) button', text: ':where() zählt 0. Übrig bleibt nur button.' },
  layer: { label: '@layer legacy', selector: OLD, layered: true, text: 'Der Layer verliert gegen CSS ohne Layer. Die ID zählt nicht mehr.' },
  flat: { label: 'eine einzelne Klasse', selector: '.btn', text: 'Beide Regeln sind gleich stark. Die spätere gewinnt.' },
};
const LOWER_OPTIONS = (Object.keys(LOWER) as Lower[]).map((value) => ({ value, label: LOWER[value].label }));

export function AntipatternsLowerDemo() {
  const [fix, setFix] = useState<Lower>('none');
  const [next, setNext] = useState(false);
  const f = LOWER[fix];
  const decls: Decl[] = [
    { key: 'old', selector: f.selector, layered: f.layered },
    { key: 'danger', selector: '.btn--danger' },
    ...(next ? [MUTED] : []),
  ];
  const war = useWar(decls);
  return (
    <MiniPlayground
      title="Die alte Regel absenken"
      task="Welche Mittel machen den Button rot, ohne dass du .btn--danger anfasst?"
      onReset={() => {
        setFix('none');
        setNext(false);
      }}
      controls={
        <>
          <Select label="Umbau der alten Regel" value={fix} options={LOWER_OPTIONS} onChange={setFix} />
          <Toggle label="Nächste Änderung: .btn--muted (grau)" checked={next} onChange={setNext} />
        </>
      }
      result={
        <Result war={war}>
          {next && war.winner === 'muted' ? 'Eine einzelne Klasse reicht auch für die nächste Änderung.' : f.text}
        </Result>
      }
      details={[codeDetail(war)]}
    >
      {war.preview}
      <Facts items={rules(war, decls, (d) => `${spec(d)}${d.layered ? ' im Layer' : ''}`)} />
    </MiniPlayground>
  );
}

/* ---------- 3. !important und Layer ---------- */

const FLIP_TEXT: Partial<Record<Step, string>> = {
  Wichtigkeit: 'Nur eine Regel hat !important. Sie gewinnt, der Layer zählt nicht.',
  Reihenfolge: 'Beide Regeln sind gleich stark. Die spätere gewinnt.',
};

export function AntipatternsLayerDemo() {
  const [layered, setLayered] = useState(false);
  const [oldImportant, setOldImportant] = useState(true);
  const [newImportant, setNewImportant] = useState(true);
  const decls: Decl[] = [
    { key: 'old', selector: '.btn', layered, important: oldImportant },
    { key: 'danger', selector: '.btn--danger', important: newImportant },
  ];
  const war = useWar(decls);
  const { step } = compare(decls[0], decls[1], decls);
  const text =
    FLIP_TEXT[step] ??
    (oldImportant
      ? 'Beide haben !important. Dann gewinnt der Layer gegen CSS ohne Layer.'
      : 'Ohne !important verliert der Layer gegen CSS ohne Layer.');
  return (
    <MiniPlayground
      title="!important dreht die Layer um"
      task="Pack die alte Regel in den Layer. Nimm danach beide !important weg."
      onReset={() => {
        setLayered(false);
        setOldImportant(true);
        setNewImportant(true);
      }}
      controls={
        <>
          <Toggle label="Alte Regel in @layer legacy" checked={layered} onChange={setLayered} />
          <Toggle label="!important an der alten Regel" checked={oldImportant} onChange={setOldImportant} />
          <Toggle label="!important an der neuen Regel" checked={newImportant} onChange={setNewImportant} />
        </>
      }
      result={<Result war={war}>{text}</Result>}
      details={[codeDetail(war)]}
    >
      {war.preview}
      <Facts items={rules(war, decls, (d) => (d.layered ? 'im Layer' : 'ohne Layer'))} />
    </MiniPlayground>
  );
}
