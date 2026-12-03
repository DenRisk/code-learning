'use client';

import { useCallback, useId, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/pseudo.css';

type Mode = 'struktur' | 'elemente' | 'zustaende';

const MARK = '#c21366';
const subscribe = () => () => {};

/* ================================================================== Teil 1: Strukturelle Pseudoklassen */

interface Kid {
  tag: 'p' | 'div';
  x: boolean;
  /** Ohne Text: Die Beschriftung kommt dann aus ::after (data-label) */
  label?: string;
  /** Nur ein Leerzeichen als Inhalt */
  space?: boolean;
}

// Container A: 10 Kinder, gemischt p und div, einige mit Klasse .x
const KIDS: Kid[] = [
  { tag: 'p', x: false },
  { tag: 'p', x: true },
  { tag: 'div', x: false },
  { tag: 'p', x: false },
  { tag: 'p', x: true },
  { tag: 'p', x: false, label: 'p, leer' },
  { tag: 'div', x: true },
  { tag: 'p', x: false },
  { tag: 'div', x: false, label: 'div, Leerzeichen', space: true },
  { tag: 'p', x: true },
];

function kidHtml(k: Kid): string {
  const attrs = `${k.x ? ' class="x"' : ''}${k.label ? ` data-label="${k.label}"` : ''}`;
  const inner = k.label ? (k.space ? ' ' : '') : `${k.tag}${k.x ? '.x' : ''}`;
  return `<${k.tag}${attrs}>${inner}</${k.tag}>`;
}

const STRUCT_HTML = `<p class="cap">Container A: <code>.list</code> mit 10 Kindern</p>
<div class="list a">
${KIDS.map((k) => `  ${kidHtml(k)}`).join('\n')}
</div>
<p class="cap">Container B: <code>.list</code> mit einem einzigen Kind</p>
<div class="list b">
  <p>p</p>
</div>`;

// Nur zur Darstellung. Die Nummern „Kind 1 …“ kommen aus einem CSS-Zähler in ::before.
const STRUCT_VISUAL = `body{font-size:14px}
.cap{margin:0 0 6px;font-size:13px;font-weight:600;color:#5b4a63}
.cap code{font-size:12px}
.list{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:10px;margin:0 0 16px;counter-reset:kind}
.list>*{counter-increment:kind;margin:0;min-height:50px;padding:5px 8px;border:1.5px solid #9c88a8;border-radius:10px;background:#faf7fb;font:600 14px/1.3 ui-monospace,monospace;color:#1e1226}
.list>div{border-style:dashed;border-radius:2px;border-color:#4d6f9e;background:#eef4fc}
.list>*::before{content:"Kind " counter(kind);display:block;font:500 11px/1.4 system-ui,sans-serif;color:#5b4a63}
.list>[data-label]::after{content:attr(data-label);font-weight:500;font-style:italic;font-size:12px}`;

type PcKey = 'first-child' | 'last-child' | 'nth-child' | 'nth-last-child' | 'nth-of-type' | 'first-of-type' | 'nth-child-of' | 'only-child' | 'empty';

interface PcDef {
  label: string;
  /** Hat eine An+B-Formel */
  fn: boolean;
  build: (f: string) => string;
}

const PCS: Record<PcKey, PcDef> = {
  'first-child': { label: ':first-child', fn: false, build: () => ':first-child' },
  'last-child': { label: ':last-child', fn: false, build: () => ':last-child' },
  'nth-child': { label: ':nth-child(An+B)', fn: true, build: (f) => `:nth-child(${f})` },
  'nth-last-child': { label: ':nth-last-child(An+B)', fn: true, build: (f) => `:nth-last-child(${f})` },
  'nth-of-type': { label: ':nth-of-type(An+B)', fn: true, build: (f) => `:nth-of-type(${f})` },
  'first-of-type': { label: ':first-of-type', fn: false, build: () => ':first-of-type' },
  'nth-child-of': { label: ':nth-child(An+B of .x)', fn: true, build: (f) => `:nth-child(${f} of .x)` },
  'only-child': { label: ':only-child', fn: false, build: () => ':only-child' },
  empty: { label: ':empty', fn: false, build: () => ':empty' },
};

const FORMULA_PRESETS = ['2n+1', 'odd', 'even', '3n', '-n+3', 'n+4', '2'] as const;

type Typ = '' | 'p' | 'div';

interface StructState {
  pc: PcKey;
  formula: string;
  typ: Typ;
}

const STRUCT_START: StructState = { pc: 'nth-child', formula: '2n+1', typ: '' };

/** Liest An+B für die Anzeige. Ob der Browser die Formel akzeptiert, prüft vorher CSS.supports. */
function parseAnB(raw: string): { a: number; b: number } | null {
  const s = raw.trim().toLowerCase();
  if (s === 'odd') return { a: 2, b: 1 };
  if (s === 'even') return { a: 2, b: 0 };
  let m = /^([+-]?\d+)$/.exec(s);
  if (m) return { a: 0, b: parseInt(m[1], 10) };
  m = /^([+-]?)(\d*)n(?:\s*([+-])\s*(\d+))?$/.exec(s);
  if (!m) return null;
  const a = (m[2] === '' ? 1 : parseInt(m[2], 10)) * (m[1] === '-' ? -1 : 1);
  const b = m[3] ? parseInt(m[4], 10) * (m[3] === '-' ? -1 : 1) : 0;
  return { a, b };
}

interface Row {
  n: number;
  i: number;
}

/** Setzt n = 0, 1, 2 … ein, bis die Positionen aus dem Bereich 1 … max laufen */
function expand(a: number, b: number, max: number): Row[] {
  const rows: Row[] = [];
  if (a === 0) return [{ n: 0, i: b }];
  for (let n = 0; n < 200 && rows.length < 12; n++) {
    const i = a * n + b;
    if (a > 0 && i > max) {
      rows.push({ n, i });
      break;
    }
    if (a < 0 && i < 1) {
      rows.push({ n, i });
      break;
    }
    // Lange Strecken ohne Treffer (z.B. n-20) nicht einzeln zeigen
    if (a > 0 && i < 1 && rows.length > 0 && rows[rows.length - 1].i < 1) continue;
    rows.push({ n, i });
  }
  return rows;
}

function browserAcceptsSelector(sel: string): boolean {
  try {
    if (typeof CSS !== 'undefined' && CSS.supports && !CSS.supports(`selector(${sel})`)) return false;
    document.createDocumentFragment().querySelectorAll(sel);
    return true;
  } catch {
    return false;
  }
}

/** Welche Liste zählt die Formel? Rückgabe: Kind-Nummern (1-basiert) in Zählreihenfolge */
function countingLists(pc: PcKey, typ: Typ): { name: string; kids: number[] }[] {
  const all = KIDS.map((_, i) => i + 1);
  const ofTag = (t: 'p' | 'div') => all.filter((i) => KIDS[i - 1].tag === t);
  switch (pc) {
    case 'nth-child':
      return [{ name: 'Kind', kids: all }];
    case 'nth-last-child':
      return [{ name: 'Kind von hinten', kids: [...all].reverse() }];
    case 'nth-of-type':
      if (typ) return [{ name: typ, kids: ofTag(typ) }];
      return [
        { name: 'p', kids: ofTag('p') },
        { name: 'div', kids: ofTag('div') },
      ];
    case 'nth-child-of':
      return [{ name: '.x', kids: all.filter((i) => KIDS[i - 1].x) }];
    default:
      return [];
  }
}

const kidName = (i: number) => `${KIDS[i - 1].tag}${KIDS[i - 1].x ? '.x' : ''}`;

interface StructMeasured {
  sel: string;
  a: number[];
  b: number[];
}

function StructAside({ pc, a, b, typ }: { pc: PcKey; a: number; b: number; typ: Typ }) {
  const lists = countingLists(pc, typ);
  const max = Math.max(...lists.map((l) => l.kids.length));
  const rows = expand(a, b, max);
  const cell = (i: number) => {
    if (i < 1) return 'keine Position';
    const hits = lists.filter((l) => i <= l.kids.length).map((l) => {
      const k = l.kids[i - 1];
      return lists.length > 1 ? `${i}. ${l.name} = Kind ${k}` : `Kind ${k} (${kidName(k)})`;
    });
    return hits.length ? hits.join(' · ') : `gibt es nicht (nur ${max})`;
  };
  return (
    <div className="pg-diagram ps-formula">
      <p className="ps-formula-title">
        Formel ausgerechnet: A = {a}, B = {b}
      </p>
      {a === 0 ? (
        <p className="ps-formula-text">
          Ohne <code>n</code> gibt es nur eine Position: {b}. In Container A ist das {cell(b)}.
        </p>
      ) : (
        <table className="ps-table">
          <thead>
            <tr>
              <th scope="col">n</th>
              <th scope="col">
                {a === 1 ? '' : a === -1 ? '−' : a < 0 ? `−${-a}` : a}n{b !== 0 && ` ${b < 0 ? '−' : '+'} ${Math.abs(b)}`}
              </th>
              <th scope="col">in Container A</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.n} className={r.i < 1 || r.i > max ? 'ps-off' : undefined}>
                <td>{r.n}</td>
                <td>{r.i}</td>
                <td>{cell(r.i)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="ps-formula-text">
        Gezählt wird ab 1
        {pc === 'nth-child' && ' unter allen Geschwistern.'}
        {pc === 'nth-last-child' && ' unter allen Geschwistern, aber von hinten.'}
        {pc === 'nth-of-type' && (typ ? ` nur unter den ${typ}-Geschwistern.` : ', für jeden Elementtyp getrennt (p und div).')}
        {pc === 'nth-child-of' && ' nur unter den Geschwistern, die .x treffen.'}
        {typ && pc !== 'nth-of-type' && ` Der Typselektor ${typ} zählt nicht mit, er filtert danach nur.`}
      </p>
    </div>
  );
}

/* ================================================================== Teil 2: Pseudoelemente */

type BeforeMode = 'aus' | 'text' | 'ohne-content' | 'deko';

interface ElemState {
  before: BeforeMode;
  firstLetter: boolean;
  firstLine: boolean;
  marker: boolean;
  placeholder: boolean;
  selection: boolean;
}

const ELEM_START: ElemState = { before: 'text', firstLetter: false, firstLine: false, marker: true, placeholder: false, selection: false };

const ELEM_HTML = `<p class="note">Pseudoelemente stylen Teile eines Elements, die im DOM nicht als eigenes Element existieren. Dieser Absatz ist lang genug, damit er über mehrere Zeilen läuft und du die erste Zeile erkennst.</p>
<ul class="steps">
  <li>HTML schreiben</li>
  <li>CSS ergänzen</li>
  <li>Im Browser prüfen</li>
</ul>
<label for="pe-mail">E-Mail</label>
<input id="pe-mail" type="email" placeholder="du@example.com">`;

const ELEM_VISUAL = `body{font-size:15px}
.note{max-width:34em;margin:0 0 12px}
.steps{margin:0 0 14px;padding-left:1.6em}
label{display:block;margin-bottom:4px;font-weight:600}
input{box-sizing:border-box;width:100%;max-width:280px;padding:6px 10px;border:1px solid #8c7a96;border-radius:6px;font:inherit}`;

function elemCss(s: ElemState, altSupported: boolean): string {
  const parts: string[] = [];
  if (s.before === 'text') {
    parts.push(`/* Text vor dem Inhalt einfügen */
.note::before {
  content: "Hinweis: ";
  font-weight: 700;
  color: ${MARK};
}`);
  } else if (s.before === 'ohne-content') {
    parts.push(`/* Kein content: Der Browser erzeugt keine Box */
.note::before {
  padding: 0 6px;
  background-color: ${MARK};
  color: #fff;
}`);
  } else if (s.before === 'deko') {
    parts.push(
      altSupported
        ? `/* Deko-Zeichen mit leerem Alternativtext */
.note::after {
  content: " ★" / "";
  color: ${MARK};
}`
        : `/* Dein Browser kennt den Alternativtext nicht, deshalb ohne / "" */
.note::after {
  content: " ★";
  color: ${MARK};
}`,
    );
  }
  if (s.firstLetter) {
    parts.push(`.note::first-letter {
  font-size: 2em;
  font-weight: 700;
  color: ${MARK};
}`);
  }
  if (s.firstLine) {
    parts.push(`.note::first-line {
  font-weight: 600;
  color: #1d5fb8;
}`);
  }
  if (s.marker) {
    parts.push(`.steps li::marker {
  font-size: 1.3em;
  color: ${MARK};
}`);
  }
  if (s.placeholder) {
    parts.push(`input::placeholder {
  font-style: italic;
  color: #6b2a4c;
}`);
  }
  if (s.selection) {
    parts.push(`.note::selection,
.steps li::selection {
  background-color: ${MARK};
  color: #fff;
}`);
  }
  return parts.length ? parts.join('\n\n') : '/* Alle Pseudoelemente sind aus. */';
}

interface ElemMeasured {
  key: string;
  before: string;
  after: string;
  firstLetter: string;
  firstLine: string;
  marker: string;
  placeholder: string;
  selection: string;
}

/* ================================================================== Teil 3: Zustände */

type FocusVia = 'focus-visible' | 'focus';
type ErrorVia = 'user-invalid' | 'invalid';

interface StateState {
  focus: FocusVia;
  error: ErrorVia;
}

const STATE_START: StateState = { focus: 'focus-visible', error: 'user-invalid' };

const BADGES: { id: string; sel: string; pcs: string[] }[] = [
  { id: 'r-btn', sel: 'button', pcs: ['hover', 'active', 'focus', 'focus-visible'] },
  { id: 'r-mail', sel: 'input', pcs: ['focus', 'focus-visible', 'placeholder-shown', 'required', 'valid', 'invalid', 'user-invalid'] },
  { id: 'r-check', sel: 'input', pcs: ['checked', 'focus', 'focus-visible'] },
  { id: 'r-dis', sel: 'input', pcs: ['enabled', 'disabled'] },
];

const badgeHtml = (pcs: string[]) =>
  `<span class="badges">${pcs.map((p) => `<span data-pc="${p}">:${p}</span>`).join('')}</span>`;

const STATE_HTML = `<div class="row" id="r-btn">
  <button type="button">Button</button>
  ${badgeHtml(BADGES[0].pcs)}
</div>
<div class="row" id="r-mail">
  <label for="st-mail">E-Mail (Pflichtfeld)</label>
  <input id="st-mail" type="email" required placeholder="du@example.com">
  ${badgeHtml(BADGES[1].pcs)}
</div>
<div class="row" id="r-check">
  <label class="check"><input type="checkbox"> Newsletter</label>
  ${badgeHtml(BADGES[2].pcs)}
</div>
<div class="row" id="r-dis">
  <label for="st-dis">Gesperrt</label>
  <input id="st-dis" type="text" value="geht nicht" disabled>
  ${badgeHtml(BADGES[3].pcs)}
</div>`;

// Die Markierungen an den Badges macht reines CSS mit :has(). Im iframe läuft kein JavaScript.
const STATE_VISUAL = `body{font-size:15px}
.row{margin:0 0 14px}
label{display:block;margin-bottom:4px;font-weight:600}
.check{display:flex;align-items:center;gap:8px}
.check input{width:20px;height:20px;margin:0}
button{min-height:40px;padding:6px 18px;border:1.5px solid #5b4a63;border-radius:8px;background:#fff;color:#1e1226;font:inherit;font-weight:600}
input[type=email],input[type=text]{box-sizing:border-box;width:100%;max-width:280px;min-height:40px;padding:6px 10px;border:1.5px solid #8c7a96;border-radius:6px;font:inherit;background:#fff;color:#1e1226}
.badges{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.badges span{padding:0 7px;border:1px solid #cbbcd3;border-radius:999px;font:12px/1.6 ui-monospace,monospace;color:#6b5873;background:#fff}
${BADGES.flatMap((b) =>
  b.pcs.map((p) => `#${b.id}:has(${b.sel}:${p}) [data-pc="${p}"]`),
).join(',\n')}{border-color:${MARK};background:${MARK};color:#fff;font-weight:700}
${BADGES.flatMap((b) => b.pcs.map((p) => `#${b.id}:has(${b.sel}:${p}) [data-pc="${p}"]::before`)).join(',\n')}{content:"✓ "}`;

function stateCss(s: StateState): string {
  return `button:hover {
  background-color: #fbe3ee;
}

button:active {
  background-color: #f4b8d1;
}

/* Fokusrahmen */
button:${s.focus},
input:${s.focus} {
  outline: 3px solid ${MARK};
  outline-offset: 2px;
}

/* Pflichtfeld noch leer */
input:placeholder-shown {
  border-style: dashed;
}

/* Fehlerstil */
input:${s.error} {
  border-color: #b3261e;
  background-color: #fdecea;
}

label:has(:checked) {
  color: ${MARK};
}

input:disabled {
  opacity: 0.6;
}`;
}

interface StateMeasured {
  rows: string[];
}

/* ================================================================== Playground */

export default function PseudoPlayground() {
  const [mode, setMode] = useState<Mode>('struktur');
  const [st, setSt] = useState<StructState>(STRUCT_START);
  const [el, setEl] = useState<ElemState>(ELEM_START);
  const [zs, setZs] = useState<StateState>(STATE_START);
  const [sm, setSm] = useState<StructMeasured | null>(null);
  const [em, setEm] = useState<ElemMeasured | null>(null);
  const [zm, setZm] = useState<StateMeasured | null>(null);
  const isClient = useSyncExternalStore(subscribe, () => true, () => false);
  const inputId = useId();

  const reset = () => {
    setSt(STRUCT_START);
    setEl(ELEM_START);
    setZs(STATE_START);
  };

  /* ---------- Struktur */
  const pcDef = PCS[st.pc];
  const formula = st.formula.trim();
  const ofSupported = isClient ? browserAcceptsSelector(':nth-child(1 of .x)') : true;

  const structError = useMemo(() => {
    if (!pcDef.fn) return null;
    if (!formula) return 'Gib eine Formel ein, zum Beispiel 2n+1.';
    if (!/^[\sa-zA-Z0-9+-]{1,24}$/.test(formula)) return 'Erlaubt sind nur Zahlen, n, + und - (oder odd und even), höchstens 24 Zeichen.';
    if (!isClient) return null;
    if (st.pc === 'nth-child-of' && !ofSupported) return 'Dein Browser kennt die Syntax „of S“ nicht. Er würde die ganze Regel verwerfen.';
    if (!browserAcceptsSelector(pcDef.build(formula))) return 'Diese Formel akzeptiert dein Browser nicht. Er würde die ganze Regel verwerfen.';
    return null;
  }, [pcDef, formula, isClient, st.pc, ofSupported]);

  const structSel = `${st.typ}${pcDef.build(formula)}`;
  const parsed = pcDef.fn && !structError ? parseAnB(formula) : null;
  const structRule = structError
    ? '/* Kein gültiger Selektor: Der Browser würde diese Regel verwerfen. */'
    : `/* markiert jeden Treffer */
.list > ${structSel} {
  outline: 3px solid ${MARK};
  outline-offset: 2px;
  background-color: #fde3ee;
}`;

  const onStructRender = useCallback(
    (doc: Document) => {
      if (structError) return;
      const a = doc.querySelector('.list.a');
      const b = doc.querySelector('.list.b');
      if (!a || !b) return;
      const idx = (list: Element) => {
        try {
          return Array.from(list.children)
            .map((c, i) => (c.matches(structSel) ? i + 1 : 0))
            .filter(Boolean);
        } catch {
          return [];
        }
      };
      const next = { sel: structSel, a: idx(a), b: idx(b) };
      setSm((prev) => (prev && prev.sel === next.sel && prev.a.join() === next.a.join() && prev.b.join() === next.b.join() ? prev : next));
    },
    [structError, structSel],
  );

  const smNow = sm && sm.sel === structSel && !structError ? sm : null;

  /* ---------- Pseudoelemente */
  const altSupported = isClient && typeof CSS !== 'undefined' && CSS.supports('content', '"x" / ""');
  const elemRule = elemCss(el, altSupported);

  const onElemRender = useCallback(
    (doc: Document) => {
      const note = doc.querySelector('.note');
      const li = doc.querySelector('.steps li');
      const input = doc.querySelector('input');
      const win = doc.defaultView;
      if (!note || !li || !input || !win) return;
      const cs = (e: Element, pseudo: string) => win.getComputedStyle(e, pseudo);
      const next: ElemMeasured = {
        key: elemRule,
        before: cs(note, '::before').content,
        after: cs(note, '::after').content,
        firstLetter: `${cs(note, '::first-letter').fontSize}, ${cs(note, '::first-letter').color}`,
        firstLine: `${cs(note, '::first-line').fontWeight}, ${cs(note, '::first-line').color}`,
        marker: `${cs(li, '::marker').fontSize}, ${cs(li, '::marker').color}`,
        placeholder: `${cs(input, '::placeholder').fontStyle}, ${cs(input, '::placeholder').color}`,
        selection: cs(note, '::selection').backgroundColor,
      };
      setEm((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    },
    [elemRule],
  );

  const emNow = em && em.key === elemRule ? em : null;

  /* ---------- Zustände */
  const stateRule = stateCss(zs);

  const measureStates = useCallback((doc: Document) => {
    const rows = BADGES.map((b) => {
      const target = doc.querySelector(`#${b.id} ${b.sel}`);
      if (!target) return '–';
      const on = b.pcs.filter((p) => {
        try {
          return target.matches(`:${p}`);
        } catch {
          return false;
        }
      });
      return on.length ? on.map((p) => `:${p}`).join(' ') : '–';
    });
    setZm((prev) => (prev && prev.rows.join('|') === rows.join('|') ? prev : { rows }));
  }, []);

  const onStateRender = useCallback(
    (doc: Document) => {
      // Die Lern-Seite hört von außen auf Ereignisse im iframe und misst neu. Im iframe selbst läuft kein Skript.
      const d = doc as Document & { __pseudoWatch?: boolean };
      if (!d.__pseudoWatch) {
        d.__pseudoWatch = true;
        const again = () => window.setTimeout(() => measureStates(doc), 0);
        for (const type of ['pointerover', 'pointerout', 'pointerdown', 'pointerup', 'focusin', 'focusout', 'input', 'change', 'keydown', 'keyup']) {
          doc.addEventListener(type, again, true);
        }
      }
      measureStates(doc);
    },
    [measureStates],
  );

  /* ---------- Ausgabe je Teil */
  let controls: ReactNode;
  let preview: ReactNode;
  let computed: ComputedValue[] = [];
  let result: ReactNode;
  let code: { lang: 'css' | 'html'; code: string }[];
  let aside: ReactNode = null;
  let task: ReactNode;
  let note: ReactNode;

  const modeSwitch = (
    <Segmented<Mode>
      label="Teil"
      value={mode}
      options={[
        { value: 'struktur', label: 'Struktur' },
        { value: 'elemente', label: 'Pseudoelemente' },
        { value: 'zustaende', label: 'Zustände' },
      ]}
      onChange={setMode}
    />
  );

  if (mode === 'struktur') {
    task = (
      <p>
        Wähle eine strukturelle Pseudoklasse und eine Formel. Die Treffer werden in der Vorschau markiert. Vergleiche, was die Formel
        ausrechnet, mit dem, was dein Browser wirklich trifft. p-Kästen haben runde Ecken, div-Kästen gestrichelte.
      </p>
    );
    const presetValue = (FORMULA_PRESETS as readonly string[]).includes(st.formula) ? st.formula : 'eigene';
    controls = (
      <>
        {modeSwitch}
        <Select<PcKey>
          label="Pseudoklasse"
          value={st.pc}
          options={(Object.keys(PCS) as PcKey[]).map((k) => ({ value: k, label: PCS[k].label }))}
          onChange={(pc) => setSt((p) => ({ ...p, pc }))}
        />
        {pcDef.fn && (
          <>
            <Select
              label="Formel-Beispiel"
              value={presetValue}
              options={[...FORMULA_PRESETS.map((f) => ({ value: f, label: f })), { value: 'eigene', label: 'Eigene Formel' }]}
              onChange={(f) => {
                if (f !== 'eigene') setSt((p) => ({ ...p, formula: f }));
              }}
            />
            <div className="pg-field">
              <label htmlFor={inputId} className="pg-field-head">
                Formel An+B
              </label>
              <input
                id={inputId}
                className="ps-input"
                type="text"
                value={st.formula}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                aria-invalid={structError ? true : undefined}
                aria-describedby={`${inputId}-status`}
                onChange={(e) => {
                  const v = e.target.value;
                  setSt((p) => ({ ...p, formula: v }));
                }}
              />
              <p id={`${inputId}-status`} className={structError ? 'ps-error' : 'ps-status'} role="status">
                {structError ?? (smNow ? `${smNow.a.length + smNow.b.length} Treffer` : ' ')}
              </p>
            </div>
          </>
        )}
        <Segmented<Typ>
          label="Typselektor davor"
          value={st.typ}
          options={[
            { value: '', label: 'keiner' },
            { value: 'p', label: 'p' },
            { value: 'div', label: 'div' },
          ]}
          onChange={(typ) => setSt((p) => ({ ...p, typ }))}
        />
      </>
    );
    preview = (
      <LivePreview
        title="Vorschau: strukturelle Pseudoklassen"
        html={STRUCT_HTML}
        css={`${STRUCT_VISUAL}\n${structError ? '' : structRule}`}
        minHeight={300}
        onRender={onStructRender}
      />
    );
    if (parsed && !structError) aside = <StructAside pc={st.pc} a={parsed.a} b={parsed.b} typ={st.typ} />;
    computed = smNow
      ? [
          { label: 'Container A', value: smNow.a.length ? `Kind ${smNow.a.join(', ')}` : 'kein Treffer', hint: 'element.matches(…) für jedes Kind' },
          { label: 'Container B', value: smNow.b.length ? `Kind ${smNow.b.join(', ')}` : 'kein Treffer', hint: 'nur ein Kind' },
        ]
      : structError
        ? [{ label: 'Treffer', value: '–', hint: 'kein gültiger Selektor' }]
        : [];
    result = structError ? <p>{structError}</p> : <StructResult pc={st.pc} typ={st.typ} m={smNow} parsed={parsed} />;
    code = [
      { lang: 'css', code: structRule },
      { lang: 'html', code: STRUCT_HTML },
    ];
    note =
      'Die Treffer misst dein Browser live in der Vorschau. Die Tabelle rechnet die Formel auf dieser Seite aus. Die Gestaltung der Kästen und die Nummern „Kind 1 …“ (ein CSS-Zähler in ::before) stehen nicht im gezeigten CSS.';
  } else if (mode === 'elemente') {
    task = (
      <p>
        Schalte Pseudoelemente ein und aus. Unten siehst du, was <code>getComputedStyle(element, &quot;::before&quot;)</code> und Co.
        für jedes Pseudoelement melden. Für <code>::selection</code> markierst du Text in der Vorschau.
      </p>
    );
    controls = (
      <>
        {modeSwitch}
        <Select<BeforeMode>
          label="::before / ::after am Absatz"
          value={el.before}
          options={[
            { value: 'aus', label: 'aus' },
            { value: 'text', label: '::before mit content' },
            { value: 'ohne-content', label: '::before ohne content' },
            { value: 'deko', label: '::after mit Alternativtext' },
          ]}
          onChange={(before) => setEl((p) => ({ ...p, before }))}
        />
        <Toggle label="::first-letter" checked={el.firstLetter} onChange={(firstLetter) => setEl((p) => ({ ...p, firstLetter }))} />
        <Toggle label="::first-line" checked={el.firstLine} onChange={(firstLine) => setEl((p) => ({ ...p, firstLine }))} />
        <Toggle label="::marker" hint="Aufzählungszeichen" checked={el.marker} onChange={(marker) => setEl((p) => ({ ...p, marker }))} />
        <Toggle label="::placeholder" checked={el.placeholder} onChange={(placeholder) => setEl((p) => ({ ...p, placeholder }))} />
        <Toggle label="::selection" hint="Text in der Vorschau markieren" checked={el.selection} onChange={(selection) => setEl((p) => ({ ...p, selection }))} />
      </>
    );
    preview = <LivePreview title="Vorschau: Pseudoelemente" html={ELEM_HTML} css={`${ELEM_VISUAL}\n${elemRule}`} minHeight={260} onRender={onElemRender} />;
    computed = emNow
      ? [
          { label: '.note ::before content', value: emNow.before, hint: 'getComputedStyle(note, "::before").content' },
          { label: '.note ::after content', value: emNow.after, hint: 'getComputedStyle(note, "::after").content' },
          { label: '::first-letter', value: emNow.firstLetter, hint: 'font-size, color' },
          { label: '::first-line', value: emNow.firstLine, hint: 'font-weight, color' },
          { label: 'li ::marker', value: emNow.marker, hint: 'font-size, color' },
          { label: 'input ::placeholder', value: emNow.placeholder, hint: 'font-style, color' },
          { label: '.note ::selection', value: emNow.selection, hint: 'background-color' },
        ]
      : [];
    result = <ElemResult s={el} altSupported={altSupported} />;
    code = [
      { lang: 'css', code: elemRule },
      { lang: 'html', code: ELEM_HTML },
    ];
    note =
      'Die Werte misst dein Browser mit getComputedStyle und dem zweiten Argument für das Pseudoelement. Die Grundgestaltung der Vorschau steht nicht im gezeigten CSS.';
  } else {
    task = (
      <p>
        Fahr mit der Maus über den Button und klick ihn an. Geh dann mit der Tab-Taste durch die Vorschau. Tipp eine ungültige E-Mail ein
        und verlass das Feld. Die Abzeichen unter jedem Element zeigen, welche Pseudoklassen gerade greifen. Sie werden nur mit CSS
        gesteuert.
      </p>
    );
    controls = (
      <>
        {modeSwitch}
        <Segmented<FocusVia>
          label="Fokusrahmen über"
          value={zs.focus}
          options={[
            { value: 'focus-visible', label: ':focus-visible' },
            { value: 'focus', label: ':focus' },
          ]}
          onChange={(focus) => setZs((p) => ({ ...p, focus }))}
        />
        <Segmented<ErrorVia>
          label="Fehlerstil über"
          value={zs.error}
          options={[
            { value: 'user-invalid', label: ':user-invalid' },
            { value: 'invalid', label: ':invalid' },
          ]}
          onChange={(error) => setZs((p) => ({ ...p, error }))}
        />
      </>
    );
    preview = (
      <LivePreview title="Vorschau: Zustände" html={STATE_HTML} css={`${STATE_VISUAL}\n${stateRule}`} minHeight={320} onRender={onStateRender} />
    );
    computed = zm
      ? [
          { label: 'Button', value: zm.rows[0], hint: 'button.matches(…)' },
          { label: 'E-Mail-Feld', value: zm.rows[1], hint: 'input.matches(…)' },
          { label: 'Checkbox', value: zm.rows[2], hint: 'input.matches(…)' },
          { label: 'Gesperrtes Feld', value: zm.rows[3], hint: 'input.matches(…)' },
        ]
      : [];
    result = <StateResult s={zs} />;
    code = [
      { lang: 'css', code: stateRule },
      { lang: 'html', code: STATE_HTML.replace(/\n?\s*<span class="badges">.*?<\/span><\/span>/g, '') },
    ];
    note =
      'Die Liste misst die Lern-Seite mit element.matches() nach jeder Maus-, Tastatur- und Eingabe-Aktion in der Vorschau. Die Abzeichen in der Vorschau sind reines CSS mit :has() und stehen nicht im gezeigten Code.';
  }

  return (
    <Playground
      title="Pseudoklassen und Pseudoelemente"
      task={task}
      onReset={reset}
      controls={controls}
      preview={preview}
      aside={aside}
      computed={computed}
      result={result}
      code={code}
      note={note}
    />
  );
}

/* ================================================================== Erklärtexte */

function StructResult({ pc, typ, m, parsed }: { pc: PcKey; typ: Typ; m: StructMeasured | null; parsed: { a: number; b: number } | null }) {
  const lost =
    m && parsed && typ && (pc === 'nth-child' || pc === 'nth-last-child')
      ? (() => {
          const n = KIDS.length;
          const pos = new Set<number>();
          for (let k = 0; k <= n; k++) {
            const i = parsed.a * k + parsed.b;
            if (i >= 1 && i <= n) pos.add(pc === 'nth-child' ? i : n + 1 - i);
            if (parsed.a === 0) break;
          }
          return [...pos].filter((i) => !m.a.includes(i)).sort((x, y) => x - y);
        })()
      : [];
  const kid9 = m ? m.a.includes(9) : false;
  switch (pc) {
    case 'first-child':
      return (
        <p>
          <code>:first-child</code> trifft ein Element, das das erste Kind seines Elternelements ist. Das ist dasselbe wie{' '}
          <code>:nth-child(1)</code>. Deshalb gibt es in jedem Container höchstens einen Treffer.
          {typ === 'div' && (
            <>
              {' '}
              Mit <code>div</code> davor trifft in Container A nichts: Das erste Kind ist ein <code>p</code>. Für „das erste div“ brauchst
              du <code>div:first-of-type</code>.
            </>
          )}
        </p>
      );
    case 'last-child':
      return (
        <p>
          <code>:last-child</code> trifft das letzte Kind, also <code>:nth-last-child(1)</code>. In Container B ist das einzige Kind
          gleichzeitig erstes und letztes Kind.
        </p>
      );
    case 'nth-child':
    case 'nth-last-child':
      return (
        <>
          <p>
            Der Browser setzt für <code>n</code> nacheinander 0, 1, 2 … ein. Jedes Ergebnis ist eine Position unter{' '}
            <strong>allen</strong> Geschwistern, gezählt ab 1{pc === 'nth-last-child' && ', aber vom letzten Kind aus'}. Positionen
            kleiner als 1 gibt es nicht.
          </p>
          {typ ? (
            <p>
              Der Typselektor <code>{typ}</code> davor zählt nicht mit. Er filtert nur.
              {lost.length > 0 && (
                <>
                  {' '}
                  Kind {lost.join(', ')} {lost.length === 1 ? 'fällt' : 'fallen'} deshalb weg: Die Formel trifft die Position, aber dort
                  steht kein <code>{typ}</code>.
                </>
              )}{' '}
              Willst du nur unter den <code>{typ}</code> zählen, nimm <code>:nth-of-type()</code>.
            </p>
          ) : (
            <p>Wähle einen Typselektor davor und schau, welche Treffer wegfallen.</p>
          )}
        </>
      );
    case 'nth-of-type':
      return (
        <p>
          <code>:nth-of-type()</code> zählt nur Geschwister mit <strong>demselben Elementnamen</strong>.
          {typ ? (
            <>
              {' '}
              Hier also nur die <code>{typ}</code>-Kinder.
            </>
          ) : (
            <>
              {' '}
              Ohne Typselektor davor zählt der Browser jeden Typ für sich. Das 2. <code>p</code> und das 2. <code>div</code> passen beide
              zu <code>:nth-of-type(2)</code>.
            </>
          )}{' '}
          Klassen spielen keine Rolle: „Typ“ heißt Elementname, nicht Klasse.
        </p>
      );
    case 'first-of-type':
      return (
        <p>
          <code>:first-of-type</code> ist <code>:nth-of-type(1)</code>: das erste Element seines Typs unter den Geschwistern. Ohne
          Typselektor davor sind das in Container A das erste <code>p</code> (Kind 1) und das erste <code>div</code> (Kind 3).
        </p>
      );
    case 'nth-child-of':
      return (
        <p>
          Mit <code>of .x</code> zählt der Browser nur Geschwister, die <code>.x</code> treffen. <code>:nth-child(2 of .x)</code> ist also
          das zweite <code>.x</code>, egal an welcher Position es steht. Das ist etwas anderes als <code>.x:nth-child(2)</code>: Das wäre
          ein <code>.x</code> genau an Position 2.
        </p>
      );
    case 'only-child':
      return (
        <p>
          <code>:only-child</code> trifft ein Element ohne Geschwister-Elemente. Das ist dasselbe wie{' '}
          <code>:first-child:last-child</code>. In Container A hat jedes Kind Geschwister. Nur das Kind in Container B passt.
        </p>
      );
    case 'empty':
      return (
        <p>
          <code>:empty</code> trifft Elemente ohne Kinder: kein Element, kein Text. Kind 6 ist leer. Die Beschriftung darin kommt aus{' '}
          <code>::before</code> und <code>::after</code>. Generierter Inhalt zählt für <code>:empty</code> nicht.{' '}
          {m &&
            (kid9 ? (
              <>Kind 9 enthält nur ein Leerzeichen und zählt in deinem Browser trotzdem als leer.</>
            ) : (
              <>
                Kind 9 enthält nur ein Leerzeichen. Das ist ein Textknoten, deshalb ist es in deinem Browser <strong>nicht</strong> leer.
              </>
            ))}
        </p>
      );
  }
}

function ElemResult({ s, altSupported }: { s: ElemState; altSupported: boolean }) {
  return (
    <>
      {s.before === 'aus' && (
        <p>
          Ohne Regel ist <code>content</code> bei <code>::before</code> und <code>::after</code> <code>normal</code>. Das wird zu{' '}
          <code>none</code>: Es entsteht keine Box.
        </p>
      )}
      {s.before === 'text' && (
        <p>
          <code>::before</code> erzeugt eine Box als erstes Kind des Absatzes, vor dem eigentlichen Text. Im DOM gibt es sie nicht: Den Text
          „Hinweis:“ findet kein <code>querySelector</code>. Messen kannst du ihn nur über <code>getComputedStyle</code>.
        </p>
      )}
      {s.before === 'ohne-content' && (
        <p>
          Die Regel setzt Hintergrund und Abstand, aber kein <code>content</code>. Deshalb siehst du nichts. Ohne <code>content</code>{' '}
          erzeugt der Browser keine Box. Der häufigste Fehler bei <code>::before</code>.
        </p>
      )}
      {s.before === 'deko' &&
        (altSupported ? (
          <p>
            <code>content: &quot; ★&quot; / &quot;&quot;</code> zeigt den Stern und gibt ihm einen leeren Alternativtext. Damit sagst du:
            Das Zeichen ist nur Deko. Was nach dem Schrägstrich steht, ist für Screenreader gedacht.
          </p>
        ) : (
          <p>
            Dein Browser kennt den Alternativtext nach dem Schrägstrich nicht. Die Deklaration mit <code>/ &quot;&quot;</code> wäre für
            ihn ungültig. Deshalb zeigt die Vorschau die Variante ohne.
          </p>
        ))}
      {s.firstLetter && (
        <p>
          <code>::first-letter</code> trifft den ersten Buchstaben der ersten Zeile.
          {s.before === 'text' && (
            <>
              {' '}
              Hier ist das das „H“ aus „Hinweis“: Text aus <code>::before</code> zählt mit.
            </>
          )}
        </p>
      )}
      {s.firstLine && (
        <p>
          <code>::first-line</code> hängt vom Layout ab. Mach das Fenster schmaler: Die blaue Zeile endet an einer anderen Stelle.
        </p>
      )}
      {s.placeholder && (
        <p>
          <code>::placeholder</code> stylt nur den Platzhaltertext. Achte auf Kontrast. Der Platzhalter ersetzt kein Label.
        </p>
      )}
      {s.selection && (
        <p>
          <code>::selection</code> greift erst, wenn du Text im Absatz oder in der Liste markierst. Erlaubt sind nur wenige Eigenschaften
          wie <code>color</code> und <code>background-color</code>.
        </p>
      )}
    </>
  );
}

function StateResult({ s }: { s: StateState }) {
  return (
    <>
      {s.focus === 'focus-visible' ? (
        <p>
          <code>:focus-visible</code> greift nur, wenn der Browser meint, dass du den Fokus sehen musst. Klickst du den Button mit der
          Maus, erscheint meist kein Rahmen. Mit der Tab-Taste schon. Im Textfeld greift es meist auch nach einem Klick.
        </p>
      ) : (
        <p>
          <code>:focus</code> greift immer, wenn das Element den Fokus hat. Klick den Button mit der Maus: Jetzt bekommt er den Rahmen
          auch dann, wenn du ihn nicht brauchst.
        </p>
      )}
      {s.error === 'user-invalid' ? (
        <p>
          <code>:user-invalid</code> wartet, bis du mit dem Feld etwas gemacht hast. Beim Laden ist das leere Pflichtfeld nicht rot.
          Tipp etwas Falsches ein und verlass das Feld: Spätestens dann greift der Fehlerstil.
        </p>
      ) : (
        <p>
          <code>:invalid</code> greift sofort: Das leere Pflichtfeld ist schon beim Laden ungültig und rot, bevor du etwas getippt hast.
        </p>
      )}
    </>
  );
}
