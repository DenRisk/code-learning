'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/grid-linien-bereiche.css';

/* ------------------------------------------------------------------ Beispiele */

const ITEM_COUNT = 5;

interface Preset {
  label: string;
  hint: string;
  areas: string;
  cols: string;
  rows: string;
  items: string[];
  z3: boolean;
}

const PRESETS = {
  layout: {
    label: 'Seitenlayout mit Bereichen',
    hint: 'Fünf Items, fünf Bereiche. Jedes Item nennt nur den Namen seines Bereichs.',
    areas: '"head head head"\n"nav  main aside"\n"foot foot foot"',
    cols: '[full-start] 56px [content-start] 1fr [content-end] 48px [full-end]',
    rows: 'auto 1fr auto',
    items: ['head', 'nav', 'main', 'aside', 'foot'],
    z3: false,
  },
  rechteck: {
    label: 'Fehler: Bereich ist kein Rechteck',
    hint: 'nav belegt eine L-Form. Die ganze Deklaration ist ungültig, kein einziger Name existiert.',
    areas: '"head head head"\n"nav  main aside"\n"nav  nav  foot"',
    cols: '[full-start] 56px [content-start] 1fr [content-end] 48px [full-end]',
    rows: 'auto 1fr auto',
    items: ['head', 'nav', 'main', 'aside', 'foot'],
    z3: false,
  },
  zeilen: {
    label: 'Fehler: Zeilen ungleich lang',
    hint: 'Die zweite Zeile hat nur zwei Zellen. Auch das macht die ganze Deklaration ungültig.',
    areas: '"head head head"\n"nav  main"\n"foot foot foot"',
    cols: '[full-start] 56px [content-start] 1fr [content-end] 48px [full-end]',
    rows: 'auto 1fr auto',
    items: ['head', 'nav', 'main', 'aside', 'foot'],
    z3: false,
  },
  punkte: {
    label: 'Leere Zellen mit Punkten',
    hint: 'Ein Punkt oder mehrere Punkte direkt hintereinander sind eine leere Zelle. aside gibt es nicht mehr.',
    areas: '"head head ..."\n"nav  main main"\n".    foot foot"',
    cols: '[full-start] 56px [content-start] 1fr [content-end] 48px [full-end]',
    rows: 'auto 1fr auto',
    items: ['head', 'nav', 'main', 'aside', 'foot'],
    z3: false,
  },
  tippfehler: {
    label: 'Tippfehler im Namen',
    hint: 'Item 3 heißt „mian“. Den Namen gibt es nicht. Wo landet das Item?',
    areas: '"head head head"\n"nav  main aside"\n"foot foot foot"',
    cols: '[full-start] 56px [content-start] 1fr [content-end] 48px [full-end]',
    rows: 'auto 1fr auto',
    items: ['head', 'nav', 'mian', 'aside', 'foot'],
    z3: false,
  },
  linien: {
    label: 'Benannte Linien statt Bereiche',
    hint: 'Kein grid-template-areas. Die Linien content-start und content-end ergeben trotzdem einen Bereich „content“.',
    areas: '',
    cols: '[full-start] 1fr [content-start] 2fr [content-end] 1fr [full-end]',
    rows: '[full-start] auto [content-start] auto [content-end] auto [full-end]',
    items: ['1 / full', 'content', '-2 / full', '2 / full-start', '2 / content-end / auto / full-end'],
    z3: false,
  },
  ueberlappung: {
    label: 'Überlappung',
    hint: 'Item 3 und Item 5 nennen beide main. Welches liegt oben? Schalte z-index ein.',
    areas: '"head head head"\n"nav  main aside"\n"foot foot foot"',
    cols: '[full-start] 56px [content-start] 1fr [content-end] 48px [full-end]',
    rows: 'auto 1fr auto',
    items: ['head', 'nav', 'main', 'aside', 'main'],
    z3: false,
  },
  mobil: {
    label: 'Mobil: eine Spalte',
    hint: 'Gleiche Items, neues Template. main steht jetzt vor nav. Der DOM bleibt, wie er ist.',
    areas: '"head"\n"main"\n"nav"\n"aside"\n"foot"',
    cols: '1fr',
    rows: '',
    items: ['head', 'nav', 'main', 'aside', 'foot'],
    z3: false,
  },
  ziffer: {
    label: 'Name beginnt mit Ziffer',
    hint: '„2col“ ist im Template gültig. Als Wert von grid-area aber nicht.',
    areas: '"head head"\n"1col 2col"',
    cols: '1fr 1fr',
    rows: '',
    items: ['head', '1col', '2col', 'auto', 'auto'],
    z3: false,
  },
} satisfies Record<string, Preset>;

type PresetKey = keyof typeof PRESETS;
const PRESET_KEYS = Object.keys(PRESETS) as PresetKey[];

interface State {
  preset: PresetKey | 'eigen';
  areas: string;
  cols: string;
  rows: string;
  items: string[];
  z3: boolean;
}

const fromPreset = (k: PresetKey): State => {
  const p = PRESETS[k];
  return { preset: k, areas: p.areas, cols: p.cols, rows: p.rows, items: [...p.items], z3: p.z3 };
};
const START = fromPreset('layout');

/* ------------------------------------------------------------------ Eingabe absichern */

const MAX_LEN = 400;

interface Clean {
  value: string;
  changed: boolean;
}

/**
 * Die Eingabe landet nur als CSS-Text im <style> der Vorschau (ohne Skripte).
 * - „<“ fällt weg: Ohne „<“ kann nichts aus dem <style> ausbrechen (kein „</style>“).
 * - „{“, „}“ und „;“ fallen weg: Eine Eingabe bleibt eine Deklaration und kann keine weiteren Regeln anlegen.
 * - Kommentare fallen weg: Ein offenes „/*“ würde sonst die folgenden Regeln verschlucken.
 * - Offene Klammern ( und [ werden geschlossen: Ein offener Block würde sonst ebenfalls den Rest verschlucken.
 * Strings, die nicht geschlossen sind, enden am Zeilenumbruch hinter dem Wert (so steht es in CSS Syntax).
 */
function clean(raw: string): Clean {
  let v = raw.length > MAX_LEN ? raw.slice(0, MAX_LEN) : raw;
  v = v.replace(/\/\*[\s\S]*?(\*\/|$)/g, ' ').replace(/[<{};]/g, '');
  const stack: string[] = [];
  let quote: string | null = null;
  for (let i = 0; i < v.length; i++) {
    const c = v[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote || c === '\n') quote = null;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '\\') i++;
    else if (c === '(') stack.push(')');
    else if (c === '[') stack.push(']');
    else if ((c === ')' || c === ']') && stack[stack.length - 1] === c) stack.pop();
  }
  if (stack.length) v += stack.reverse().join('');
  return { value: v, changed: v !== raw };
}

/** Für Text im HTML der Vorschau */
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ------------------------------------------------------------------ Eigener Parser: grid-template-areas */

const CSS_WIDE = ['inherit', 'initial', 'unset', 'revert', 'revert-layer'];

interface Rect {
  r0: number;
  r1: number;
  c0: number;
  c1: number;
}

interface AreasParse {
  /** empty = keine Deklaration, keyword = CSS-weites Schlüsselwort, unknown = nicht nachgebaut */
  status: 'empty' | 'none' | 'keyword' | 'valid' | 'invalid' | 'unknown';
  errors: string[];
  rows: string[][];
  /** So müsste der Browser den Wert serialisieren */
  serialized: string;
  areas: Record<string, Rect>;
}

/**
 * Ident-Zeichen laut CSS Syntax: Buchstabe, Ziffer, „-“, „_“ und Nicht-ASCII.
 * Vereinfacht: Die Seite lässt jedes Zeichen ab U+0080 zu.
 */
const isIdentChar = (c: string) => /[A-Za-z0-9_-]/.test(c) || c.charCodeAt(0) >= 0x80;
const isSpace = (c: string) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f';

/** Leerraum laut CSS Syntax: Leerzeichen, Tab, Zeilenumbrüche. JS-trim() entfernt zusätzlich z.B. U+00A0, das in CSS ein Namenszeichen ist. */
const cssTrim = (s: string) => s.replace(/^[ \t\n\r\f]+|[ \t\n\r\f]+$/g, '');

/** Prüft grid-template-areas nach den Regeln aus CSS Grid 2, Abschnitt 7.3 */
export function parseAreas(text: string): AreasParse {
  const res: AreasParse = { status: 'valid', errors: [], rows: [], serialized: '', areas: {} };
  const t = cssTrim(text);
  if (!t) return { ...res, status: 'empty' };
  if (/^none$/i.test(t)) return { ...res, status: 'none', serialized: 'none' };
  if (CSS_WIDE.includes(t.toLowerCase())) return { ...res, status: 'keyword' };
  if (t.includes('\\')) return { ...res, status: 'unknown', errors: ['Backslash-Escapes bildet der Parser der Seite nicht nach.'] };

  // 1. Strings einsammeln. Außerhalb der Strings ist nur Leerraum erlaubt.
  const strings: string[] = [];
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (isSpace(c)) continue;
    if (c === '"' || c === "'") {
      let j = i + 1;
      let body = '';
      while (j < t.length && t[j] !== c && t[j] !== '\n') body += t[j++];
      if (j >= t.length) res.errors.push(`Ein String hat kein schließendes ${c}.`);
      else if (t[j] === '\n') res.errors.push('Ein String geht über das Zeilenende. In CSS endet er dort als ungültiger String.');
      strings.push(body);
      i = j;
      continue;
    }
    res.errors.push(`„${c}“ steht außerhalb der Anführungszeichen. Dort ist nur Leerraum erlaubt.`);
    break;
  }
  if (res.errors.length) return { ...res, status: 'invalid' };

  // 2. Jeden String in Zellen zerlegen: Namen, Punkt-Folgen, Trash
  strings.forEach((s, ri) => {
    const cells: string[] = [];
    for (let i = 0; i < s.length; ) {
      const c = s[i];
      if (isSpace(c)) {
        i++;
      } else if (c === '.') {
        while (s[i] === '.') i++;
        cells.push('.');
      } else if (isIdentChar(c)) {
        let name = '';
        while (i < s.length && isIdentChar(s[i])) name += s[i++];
        cells.push(name);
      } else {
        res.errors.push(`Zeile ${ri + 1}: „${c}“ ist weder Name noch Punkt (Trash-Token).`);
        i++;
      }
    }
    if (cells.length === 0) res.errors.push(`Zeile ${ri + 1} hat keine einzige Zelle.`);
    res.rows.push(cells);
  });
  if (res.errors.length) return { ...res, status: 'invalid' };

  // 3. Alle Zeilen gleich viele Zellen
  const n = res.rows[0].length;
  res.rows.forEach((r, ri) => {
    if (r.length !== n) res.errors.push(`Zeile ${ri + 1} hat ${r.length} ${r.length === 1 ? 'Zelle' : 'Zellen'}, Zeile 1 hat ${n}.`);
  });
  if (res.errors.length) return { ...res, status: 'invalid' };

  // 4. Jeder Name muss ein gefülltes Rechteck sein
  const cellsOf: Record<string, [number, number][]> = {};
  res.rows.forEach((r, ri) =>
    r.forEach((name, ci) => {
      if (name !== '.') (cellsOf[name] ??= []).push([ri, ci]);
    }),
  );
  for (const [name, cells] of Object.entries(cellsOf)) {
    const r0 = Math.min(...cells.map((c) => c[0]));
    const r1 = Math.max(...cells.map((c) => c[0])) + 1;
    const c0 = Math.min(...cells.map((c) => c[1]));
    const c1 = Math.max(...cells.map((c) => c[1])) + 1;
    if ((r1 - r0) * (c1 - c0) !== cells.length) res.errors.push(`Bereich „${name}“ ist kein Rechteck.`);
    else res.areas[name] = { r0, r1, c0, c1 };
  }
  if (res.errors.length) return { ...res, status: 'invalid', areas: {} };

  res.serialized = res.rows.map((r) => `"${r.join(' ')}"`).join(' ');
  return res;
}

/* ------------------------------------------------------------------ Eigener Parser: grid-area */

type GLine =
  | { t: 'auto' }
  | { t: 'ident'; name: string }
  | { t: 'num'; n: number; name?: string }
  | { t: 'span'; n: number; name?: string };

interface AreaValue {
  status: 'empty' | 'valid' | 'invalid' | 'keyword' | 'unknown';
  error?: string;
  /** row-start, column-start, row-end, column-end */
  lines?: [GLine, GLine, GLine, GLine];
}

const isCustomIdent = (s: string) =>
  /^(-?[A-Za-z_\u0080-￿]|--)[A-Za-z0-9_\u0080-￿-]*$/.test(s) &&
  ![...CSS_WIDE, 'default', 'span', 'auto'].includes(s.toLowerCase());

function parseLine(part: string): GLine | string {
  const toks = part.split(/[ \t\n\r\f]+/).filter(Boolean);
  if (toks.length === 1 && toks[0].toLowerCase() === 'auto') return { t: 'auto' };
  let span = false;
  let n: number | undefined;
  let name: string | undefined;
  for (const tok of toks) {
    if (tok.toLowerCase() === 'span') {
      if (span) return '„span“ steht doppelt.';
      span = true;
    } else if (/^[+-]?\d+$/.test(tok)) {
      if (n !== undefined) return 'Zwei Zahlen in einer Linienangabe.';
      n = parseInt(tok, 10);
    } else if (isCustomIdent(tok)) {
      if (name !== undefined) return 'Zwei Namen in einer Linienangabe.';
      name = tok;
    } else if (/^\d/.test(tok)) {
      return `„${tok}“ beginnt mit einer Ziffer und ist deshalb kein Name (custom-ident).`;
    } else {
      return `„${tok}“ ist hier nicht erlaubt.`;
    }
  }
  if (span) {
    if (n === undefined && name === undefined) return '„span“ braucht eine Zahl oder einen Namen.';
    if (n !== undefined && n <= 0) return 'Nach „span“ muss die Zahl positiv sein.';
    return { t: 'span', n: n ?? 1, name };
  }
  if (n !== undefined) {
    if (n === 0) return 'Linie 0 gibt es nicht.';
    return { t: 'num', n, name };
  }
  if (name !== undefined) return { t: 'ident', name };
  return 'Leere Linienangabe.';
}

/** Zerlegt grid-area in die vier Langformen. Fehlende Werte füllt es wie in CSS Grid 2, Abschnitt 8.4. */
export function parseGridArea(text: string): AreaValue {
  const t = cssTrim(text.replace(/![ \t\n\r\f]*important[ \t\n\r\f]*$/i, ''));
  if (!t) return { status: 'empty' };
  if (CSS_WIDE.includes(t.toLowerCase())) return { status: 'keyword' };
  if (t.includes('\\')) return { status: 'unknown', error: 'Backslash-Escapes bildet der Parser der Seite nicht nach.' };
  const parts = t.split('/').map(cssTrim);
  if (parts.length > 4) return { status: 'invalid', error: 'Höchstens vier Werte.' };
  if (parts.some((p) => !p)) return { status: 'invalid', error: 'Vor oder nach einem „/“ fehlt ein Wert.' };
  const parsed: GLine[] = [];
  for (const p of parts) {
    const l = parseLine(p);
    if (typeof l === 'string') return { status: 'invalid', error: l };
    parsed.push(l);
  }
  const auto: GLine = { t: 'auto' };
  const copy = (l: GLine): GLine => (l.t === 'ident' ? l : auto);
  const rs = parsed[0];
  const cs = parsed[1] ?? copy(rs);
  const re = parsed[2] ?? copy(rs);
  const ce = parsed[3] ?? copy(cs);
  return { status: 'valid', lines: [rs, cs, re, ce] };
}

const lineText = (l: GLine) =>
  l.t === 'auto' ? 'auto' : l.t === 'ident' ? l.name : l.t === 'num' ? `${l.n}${l.name ? ` ${l.name}` : ''}` : `span ${l.n}${l.name ? ` ${l.name}` : ''}`;

/* ------------------------------------------------------------------ Eigene Vorhersage der Platzierung */

interface AxisModel {
  /** Explizite Spuren */
  E: number;
  /** Linien-Koordinaten (1 = erste explizite Linie) je Name */
  named: (name: string) => number[];
}

/** Löst eine Linie auf (Koordinate: 1 = Start des expliziten Grids). Regeln aus CSS Grid 2, Abschnitt 8.3. */
function resolveLine(l: GLine, side: 'start' | 'end', ax: AxisModel): number | null {
  if (l.t === 'num') {
    if (!l.name) return l.n > 0 ? l.n : ax.E + 2 + l.n;
    const L = ax.named(l.name);
    if (l.n > 0) return l.n <= L.length ? L[l.n - 1] : ax.E + 1 + (l.n - L.length);
    const m = -l.n;
    return m <= L.length ? L[L.length - m] : 1 - (m - L.length);
  }
  if (l.t === 'ident') {
    const edge = ax.named(`${l.name}-${side}`);
    if (edge.length) return edge[0];
    const plain = ax.named(l.name);
    if (plain.length) return plain[0];
    // „als wäre 1 <name> angegeben“: Es gibt keine solche Linie, also gilt jede implizite Linie als so benannt
    return ax.E + 2;
  }
  return null;
}

function spanFrom(from: number, l: Extract<GLine, { t: 'span' }>, dir: 1 | -1, ax: AxisModel): number {
  if (!l.name) return from + dir * l.n;
  const L = ax.named(l.name);
  if (dir === 1) {
    const c = L.filter((x) => x > from);
    return l.n <= c.length ? c[l.n - 1] : Math.max(from, ax.E + 1) + (l.n - c.length);
  }
  const c = L.filter((x) => x < from).reverse();
  return l.n <= c.length ? c[l.n - 1] : Math.min(from, 1) - (l.n - c.length);
}

/** Start- und Endlinie einer Achse oder null, wenn das Auto-Placement entscheidet */
function resolveAxis(s: GLine, e: GLine, ax: AxisModel): [number, number] | null {
  let a = resolveLine(s, 'start', ax);
  let b = resolveLine(e, 'end', ax);
  if (a === null && b === null) return null;
  if (a !== null && b === null) b = e.t === 'span' ? spanFrom(a, e, 1, ax) : a + 1;
  if (a === null && b !== null) a = s.t === 'span' ? spanFrom(b, s, -1, ax) : b - 1;
  if (a === null || b === null) return null;
  if (a === b) b = a + 1;
  if (a > b) [a, b] = [b, a];
  return [a, b];
}

/* ------------------------------------------------------------------ Messen */

interface AxisMeasured {
  raw: string;
  sizes: number[];
  /** Explizit benannte Linien je Linien-Index im ganzen Grid (aus getComputedStyle) */
  names: string[][];
  /** Implizit benannte Linien aus grid-template-areas je Linien-Index */
  areaNames: string[][];
  /** Implizite Spuren vor dem expliziten Grid */
  before: number;
  explicit: number;
  /** Explizites Grid über die Probe gefunden? */
  probeOk: boolean;
}

interface ItemMeasured {
  n: number;
  /** Koordinaten wie in der Vorhersage (1 = erste explizite Linie), null = nicht zuordenbar */
  row: [number, number] | null;
  col: [number, number] | null;
  longhands: string;
}

interface Overlap {
  a: number;
  b: number;
  /** Item, das der Browser an dieser Stelle zuoberst zeigt (elementsFromPoint), null = nicht messbar */
  top: number | null;
}

interface Accepted {
  cols: boolean | null;
  rows: boolean | null;
  areas: boolean | null;
  items: (boolean | null)[];
}

interface Measured {
  key: string;
  cols: AxisMeasured;
  rows: AxisMeasured;
  areasComputed: string;
  areasRaw: string;
  accepted: Accepted;
  items: ItemMeasured[];
  overlaps: Overlap[];
}

/** "[a] 100px [b c] 20px" → Spurgrößen und Namen je Linie */
function parseTrackList(raw: string): { sizes: number[]; names: string[][] } {
  const sizes: number[] = [];
  const names: string[][] = [[]];
  if (!raw || raw === 'none') return { sizes, names };
  const re = /\[([^\]]*)\]|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    if (m[1] !== undefined) names[names.length - 1].push(...m[1].split(/\s+/).filter(Boolean));
    else {
      const v = parseFloat(m[2]);
      if (Number.isFinite(v)) {
        sizes.push(v);
        names.push([]);
      }
    }
  }
  return { sizes, names };
}

const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

/* ------------------------------------------------------------------ Darstellung in der Vorschau */

const ITEM_COLORS = ['#dcecff', '#fde7c8', '#d7f5e3', '#f4e1ff', '#ffe0e8'];
const ITEM_BORDERS = ['#4f8fcf', '#c98a2e', '#2f9e66', '#8e5bb5', '#c21366'];

// Nur zur Darstellung, steht nicht im gezeigten Code. Das Overlay (.ov) zeichnet die Seite nach dem Messen hinein.
const VISUAL_CSS = `.stage{position:relative;overflow:auto;padding:112px 40px 30px 34px}
.stage:focus-visible{outline:2px solid #6d28d9;outline-offset:-2px}
.gla-g{display:grid;gap:8px;position:relative;outline:1px dashed #b9a5c4;min-height:40px}
.gla-item{display:flex;align-items:center;justify-content:center;min-height:44px;padding:4px 3px;border:2px solid;border-radius:4px;color:#1e1226;font:600 12px/1.3 ui-monospace,monospace;text-align:center;overflow-wrap:anywhere;opacity:.92}
${ITEM_COLORS.map((c, i) => `.i${i + 1}{background:${c};border-color:${ITEM_BORDERS[i]}}`).join('\n')}
.gla-probe{position:absolute;grid-area:1/1/-1/-1;inset:0;visibility:hidden;pointer-events:none}
.ov{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
.ov>*{position:absolute;box-sizing:border-box}
.vl{width:0;border-left:2px solid #1d4ed8;margin-left:-1px}
.hl{height:0;border-top:2px solid #1d4ed8;margin-top:-1px}
.vl.imp{border-left-style:dashed;border-left-color:#b45309}
.hl.imp{border-top-style:dashed;border-top-color:#b45309}
.ar{border:2px dashed #7c3aed;border-radius:3px}
.arl{padding:0 3px;border-radius:3px;background:#7c3aed;color:#fff;font:700 10px/1.4 ui-monospace,monospace;white-space:nowrap}
.lab{padding:1px 3px;border-radius:3px;background:#fff;color:#1d4ed8;font:700 11px/1.2 ui-monospace,monospace;white-space:nowrap}
.lab.neg{color:#c21366}
.nm{display:flex;flex-direction:row;align-items:flex-end;gap:1px;font:600 10px/1.15 ui-monospace,monospace;white-space:nowrap}
.nm:not(.row) span{writing-mode:vertical-rl;transform:rotate(180deg);padding:2px 0}
.nm.row{flex-direction:row;align-items:center;font-size:9.5px}
.nm span{padding:0 2px;border-radius:2px;background:#ffffffe6;color:#1d4ed8}
.nm span.i{color:#6d28d9;font-style:italic}`;

/* ------------------------------------------------------------------ Playground */

/** Playground: grid-template-areas schreiben, eigene Prüfung gegen das Urteil des Browsers, Items messen und Linien zuordnen */
export default function GridAreasPlayground() {
  const [s, setS] = useState<State>(START);
  const [mRaw, setM] = useState<Measured | null>(null);
  const areasId = useId();

  const areasC = clean(s.areas);
  const colsC = clean(s.cols);
  const rowsC = clean(s.rows);
  const itemsC = s.items.map(clean);
  const anyChanged = [areasC, colsC, rowsC, ...itemsC].some((c) => c.changed);

  const myAreas = parseAreas(areasC.value);
  const myItems = itemsC.map((c) => parseGridArea(c.value));

  // Was die Vorschau bekommt: jede Eingabe in einer eigenen Regel, Zeilenumbruch vor der schließenden Klammer
  const rule = (sel: string, prop: string, v: string) => (cssTrim(v) ? `${sel} {\n${prop}: ${v}\n}\n` : '');
  const liveCss = [
    rule('.gla-g.c', 'grid-template-columns', colsC.value),
    rule('.gla-g.r', 'grid-template-rows', rowsC.value),
    rule('.gla-g.a', 'grid-template-areas', areasC.value),
    ...itemsC.map((c, i) => rule(`.gla-item.i${i + 1}`, 'grid-area', c.value)),
    s.z3 ? '.gla-item.i3 {\nz-index: 1\n}\n' : '',
  ].join('');
  const key = liveCss;

  const itemHtml = (i: number) => {
    const v = s.items[i].trim();
    return `<div class="gla-item i${i + 1}" data-n="${i + 1}">${i + 1}${v ? ` · ${escapeHtml(v.slice(0, 40))}` : ''}</div>`;
  };
  const html = `<div class="stage" tabindex="0" role="region" aria-label="Grid mit Linien, Namen und Bereichen"><div class="gla-g c r a">${Array.from(
    { length: ITEM_COUNT },
    (_, i) => itemHtml(i),
  ).join('')}<div class="gla-probe" aria-hidden="true"></div></div></div>`;

  // Gezeigter Code: so, wie man ihn schreiben würde
  const indent = (v: string) =>
    v
      .trim()
      .split('\n')
      .map((l) => l.trim())
      .join('\n    ');
  const decl = (prop: string, v: string) => {
    const t = v.trim();
    if (!t) return '';
    return t.includes('\n') ? `\n  ${prop}:\n    ${indent(t)};` : `\n  ${prop}: ${t};`;
  };
  const shownCss = `.layout {
  display: grid;
  gap: 8px;${decl('grid-template-columns', colsC.value)}${decl('grid-template-rows', rowsC.value)}${decl('grid-template-areas', areasC.value)}
}
${itemsC
  .map((c, i) => (c.value.trim() ? `.item-${i + 1} { grid-area: ${c.value.trim()}; }` : `/* .item-${i + 1}: Auto-Placement */`))
  .join('\n')}${s.z3 ? '\n.item-3 { z-index: 1; }' : ''}`;
  const shownHtml = `<div class="layout">\n${Array.from({ length: ITEM_COUNT }, (_, i) => `  <div class="item-${i + 1}">${i + 1}</div>`).join('\n')}\n</div>`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const stage = doc.querySelector<HTMLElement>('.stage');
      const grid = doc.querySelector<HTMLElement>('.gla-g');
      const probe = doc.querySelector<HTMLElement>('.gla-probe');
      if (!win || !stage || !grid || !probe) return;
      stage.querySelector('.ov')?.remove();

      // 1. Hat der Browser die Deklarationen angenommen? Steht die Eigenschaft in der Regel im CSSOM?
      const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
      const rules = sheet ? Array.from(sheet.cssRules) : [];
      const accepted = (sel: string, prop: string, given: string): boolean | null => {
        if (!cssTrim(given)) return null;
        const r = rules.find((x) => (x as CSSStyleRule).selectorText === sel) as CSSStyleRule | undefined;
        return !!r && r.style.getPropertyValue(prop) !== '';
      };
      const acc: Accepted = {
        cols: accepted('.gla-g.c', 'grid-template-columns', colsC.value),
        rows: accepted('.gla-g.r', 'grid-template-rows', rowsC.value),
        areas: accepted('.gla-g.a', 'grid-template-areas', areasC.value),
        items: itemsC.map((c, i) => accepted(`.gla-item.i${i + 1}`, 'grid-row-start', c.value)),
      };

      // 2. Spuren und Linien-Namen aus getComputedStyle des iframes
      const cs = win.getComputedStyle(grid);
      const colsT = parseTrackList(cs.gridTemplateColumns);
      const rowsT = parseTrackList(cs.gridTemplateRows);
      const areasComputed = cs.gridTemplateAreas;
      const browserAreas = parseAreas(areasComputed === 'none' ? '' : areasComputed);

      // Koordinaten relativ zur Padding Box der .stage
      const sr = stage.getBoundingClientRect();
      const relX = (x: number) => x - sr.left - stage.clientLeft + stage.scrollLeft;
      const relY = (y: number) => y - sr.top - stage.clientTop + stage.scrollTop;
      const gr = grid.getBoundingClientRect();
      const ox = relX(gr.left) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.paddingLeft) || 0);
      const oy = relY(gr.top) + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.paddingTop) || 0);
      const cg = parseFloat(cs.columnGap) || 0;
      const rg = parseFloat(cs.rowGap) || 0;
      const starts = (sizes: number[], gap: number, origin: number) => {
        const out: number[] = [];
        let p = origin;
        sizes.forEach((v) => {
          out.push(p);
          p += v + gap;
        });
        return out;
      };
      const xs = starts(colsT.sizes, cg, ox);
      const ys = starts(rowsT.sizes, rg, oy);
      const xEnd = (i: number) => xs[i] + colsT.sizes[i];
      const yEnd = (i: number) => ys[i] + rowsT.sizes[i];

      // 3. Explizites Grid messen: Die Probe ist absolut positioniert mit grid-area: 1 / 1 / -1 / -1.
      //    Sie nimmt nicht am Auto-Placement teil und deckt genau das explizite Grid ab.
      const pr = probe.getBoundingClientRect();
      const axisFromProbe = (s0: number[], end: (i: number) => number, a0: number, a1: number) => {
        const i0 = s0.findIndex((x) => near(x, a0));
        const i1 = s0.findIndex((_, i) => near(end(i), a1));
        return i0 >= 0 && i1 >= i0 ? { before: i0, explicit: i1 - i0 + 1, ok: true } : { before: 0, explicit: 0, ok: false };
      };
      const pc = axisFromProbe(xs, xEnd, relX(pr.left), relX(pr.right));
      const prw = axisFromProbe(ys, yEnd, relY(pr.top), relY(pr.bottom));

      // Implizit benannte Linien aus den Bereichen (so, wie der Browser sie serialisiert hat)
      const areaNames = (n: number, before: number, pick: (r: Rect) => [number, number]) => {
        const out: string[][] = Array.from({ length: n + 1 }, () => []);
        Object.entries(browserAreas.areas).forEach(([name, r]) => {
          const [a, b] = pick(r);
          out[before + a]?.push(`${name}-start`);
          out[before + b]?.push(`${name}-end`);
        });
        return out;
      };
      const cols: AxisMeasured = {
        raw: cs.gridTemplateColumns,
        sizes: colsT.sizes,
        names: colsT.names,
        areaNames: areaNames(colsT.sizes.length, pc.before, (r) => [r.c0, r.c1]),
        before: pc.before,
        explicit: pc.explicit,
        probeOk: pc.ok,
      };
      const rows: AxisMeasured = {
        raw: cs.gridTemplateRows,
        sizes: rowsT.sizes,
        names: rowsT.names,
        areaNames: areaNames(rowsT.sizes.length, prw.before, (r) => [r.r0, r.r1]),
        before: prw.before,
        explicit: prw.explicit,
        probeOk: prw.ok,
      };

      // 4. Items messen und ihrem Rechteck Linien zuordnen
      const els = Array.from(grid.querySelectorAll<HTMLElement>('.gla-item'));
      const items: ItemMeasured[] = els.map((el, idx) => {
        const r = el.getBoundingClientRect();
        const c0 = xs.findIndex((x) => near(x, relX(r.left)));
        const c1 = colsT.sizes.findIndex((_, i) => near(xEnd(i), relX(r.right)));
        const r0 = ys.findIndex((y) => near(y, relY(r.top)));
        const r1 = rowsT.sizes.findIndex((_, i) => near(yEnd(i), relY(r.bottom)));
        const ics = win.getComputedStyle(el);
        return {
          n: idx + 1,
          col: c0 >= 0 && c1 >= c0 ? [c0 - cols.before + 1, c1 + 1 - cols.before + 1] : null,
          row: r0 >= 0 && r1 >= r0 ? [r0 - rows.before + 1, r1 + 1 - rows.before + 1] : null,
          longhands: `${ics.gridRowStart} / ${ics.gridColumnStart} / ${ics.gridRowEnd} / ${ics.gridColumnEnd}`,
        };
      });

      // 5. Überlappungen: Wer von beiden liegt oben? elementsFromPoint liefert alle Elemente an einem Punkt, oberstes zuerst.
      const overlaps: Overlap[] = [];
      for (let a = 0; a < items.length; a++)
        for (let b = a + 1; b < items.length; b++) {
          const A = els[a].getBoundingClientRect();
          const B = els[b].getBoundingClientRect();
          const l = Math.max(A.left, B.left);
          const rr = Math.min(A.right, B.right);
          const t = Math.max(A.top, B.top);
          const bb = Math.min(A.bottom, B.bottom);
          if (rr - l < 2 || bb - t < 2) continue;
          const stack = doc.elementsFromPoint((l + rr) / 2, (t + bb) / 2);
          const first = stack.find((e) => e === els[a] || e === els[b] || e.parentElement === els[a] || e.parentElement === els[b]);
          const owner = first ? (first.classList.contains('gla-item') ? first : first.parentElement) : null;
          const n = owner ? Number((owner as HTMLElement).dataset.n) : NaN;
          overlaps.push({ a: a + 1, b: b + 1, top: Number.isFinite(n) ? n : null });
        }

      // 6. Overlay zeichnen
      const ov = doc.createElement('div');
      ov.className = 'ov';
      ov.setAttribute('aria-hidden', 'true');
      const add = (cls: string, style: Partial<CSSStyleDeclaration>, text?: string) => {
        const d = doc.createElement('div');
        d.className = cls;
        Object.assign(d.style, style);
        if (text) d.textContent = text;
        ov.appendChild(d);
        return d;
      };
      const linePos = (st: number[], end: (i: number) => number, n: number, origin: number) =>
        Array.from({ length: n + 1 }, (_, i) => (i === 0 ? origin : i === n ? end(n - 1) : (end(i - 1) + st[i]) / 2));
      const lx = linePos(xs, xEnd, colsT.sizes.length, ox);
      const ly = linePos(ys, yEnd, rowsT.sizes.length, oy);
      const gridW = lx.length > 1 ? lx[lx.length - 1] - ox : 0;
      const gridH = ly.length > 1 ? ly[ly.length - 1] - oy : 0;
      const isExplicitLine = (i: number, a: AxisMeasured) => i >= a.before && i <= a.before + a.explicit;
      const numbers = (i: number, a: AxisMeasured) => {
        const coord = i - a.before + 1;
        return { pos: coord >= 1 ? coord : null, neg: coord <= a.explicit + 1 ? coord - a.explicit - 2 : null };
      };
      const nameBox = (cls: string, style: Partial<CSSStyleDeclaration>, exp: string[], imp: string[], max = 4) => {
        if (!exp.length && !imp.length) return;
        const box = add(cls, style);
        const all = [...exp.map((x) => [x, '']), ...imp.map((x) => [x, 'i'])];
        const shown = all.length > max ? [...all.slice(0, max - 1), [`+${all.length - max + 1}`, '']] : all;
        shown.forEach(([txt, c]) => {
          const sp = doc.createElement('span');
          if (c) sp.className = c;
          sp.textContent = txt;
          box.appendChild(sp);
        });
      };
      // Benannte Bereiche (aus dem Wert, den der Browser berechnet hat)
      Object.entries(browserAreas.areas).forEach(([name, r]) => {
        const c0 = cols.before + r.c0;
        const c1 = cols.before + r.c1 - 1;
        const r0 = rows.before + r.r0;
        const r1 = rows.before + r.r1 - 1;
        if (xs[c0] === undefined || xs[c1] === undefined || ys[r0] === undefined || ys[r1] === undefined) return;
        add('ar', { left: `${xs[c0]}px`, top: `${ys[r0]}px`, width: `${xEnd(c1) - xs[c0]}px`, height: `${yEnd(r1) - ys[r0]}px` });
        add('arl', { left: `${xEnd(c1) - 2}px`, top: `${yEnd(r1) - 2}px`, transform: 'translate(-100%,-100%)' }, name);
      });
      lx.forEach((x, i) => {
        add(`vl${isExplicitLine(i, cols) ? '' : ' imp'}`, { left: `${x}px`, top: `${oy}px`, height: `${gridH}px` });
        const { pos, neg } = numbers(i, cols);
        if (pos !== null) add('lab', { left: `${x}px`, top: `${oy - 4}px`, transform: 'translate(-50%,-100%)' }, String(pos));
        if (neg !== null) add('lab neg', { left: `${x}px`, top: `${oy + gridH + 4}px`, transform: 'translateX(-50%)' }, String(neg));
        // Senkrecht gesetzt: So brauchen die Namen kaum Breite und stoßen auch bei schmalen Spalten nicht zusammen
        nameBox('nm', { left: `${x}px`, top: `${oy - 22}px`, transform: 'translate(-50%,-100%)' }, cols.names[i] ?? [], cols.areaNames[i] ?? []);
      });
      ly.forEach((y, i) => {
        add(`hl${isExplicitLine(i, rows) ? '' : ' imp'}`, { left: `${ox}px`, top: `${y}px`, width: `${gridW}px` });
        const { pos, neg } = numbers(i, rows);
        if (pos !== null) add('lab', { left: `${ox - 4}px`, top: `${y}px`, transform: 'translate(-100%,-50%)' }, String(pos));
        if (neg !== null) add('lab neg', { left: `${ox + gridW + 4}px`, top: `${y}px`, transform: 'translateY(-50%)' }, String(neg));
        nameBox('nm row', { left: `${ox + 3}px`, top: `${y}px`, transform: 'translateY(-50%)' }, rows.names[i] ?? [], rows.areaNames[i] ?? [], 3);
      });
      stage.appendChild(ov);

      const next: Measured = { key, cols, rows, areasComputed, areasRaw: areasC.value, accepted: acc, items, overlaps };
      setM((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    },
    [key, colsC.value, rowsC.value, areasC.value, itemsC],
  );

  const m = mRaw && mRaw.key === key ? mRaw : null;

  const setField = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigen' }));
  const preset = s.preset === 'eigen' ? null : PRESETS[s.preset];

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'grid-template-areas',
          value: m.areasComputed,
          hint: 'getComputedStyle im iframe. none heißt: keine Bereiche, z.B. weil die Deklaration verworfen wurde',
        },
        { label: 'grid-template-columns', value: m.cols.raw, hint: 'jede Spur in px, explizit benannte Linien in [ ]' },
        { label: 'grid-template-rows', value: m.rows.raw, hint: 'jede Spur in px, explizit benannte Linien in [ ]' },
        {
          label: 'Explizites Grid',
          value: m.cols.probeOk && m.rows.probeOk ? `${m.cols.explicit} × ${m.rows.explicit}` : 'nicht messbar',
          hint: 'Spalten × Zeilen, gemessen mit einem absolut positionierten Element auf 1 / 1 / -1 / -1',
        },
      ]
    : [];

  return (
    <Playground
      title="Bereiche schreiben, Linien messen"
      task={
        <p>
          Schreib das Template für <code>grid-template-areas</code> und die Werte für <code>grid-area</code>. Die Seite prüft das Template
          mit einem eigenen Parser nach den Regeln der Spezifikation und fragt den Browser, ob er die Deklaration angenommen hat. Dann misst
          sie jedes Item und ordnet es den Linien zu. Oben stehen Liniennummern und Namen (blau: in <code>grid-template-columns</code>{' '}
          bzw. <code>-rows</code> benannt, violett kursiv: implizit aus den Bereichen).
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Beispiel"
            value={s.preset}
            options={[
              ...PRESET_KEYS.map((k) => ({ value: k, label: PRESETS[k].label })),
              ...(s.preset === 'eigen' ? [{ value: 'eigen' as const, label: 'Eigene Eingabe' }] : []),
            ]}
            onChange={(k) => {
              if (k !== 'eigen') setS(fromPreset(k));
            }}
          />
          <p className="gla-hint">{preset ? preset.hint : 'Eigene Eingabe. Zurücksetzen holt das erste Beispiel zurück.'}</p>
          <div className="pg-field">
            <label htmlFor={areasId} className="pg-field-head">
              grid-template-areas
            </label>
            <textarea
              id={areasId}
              className="gla-textarea"
              value={s.areas}
              rows={5}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-describedby={`${areasId}-st`}
              onChange={(e) => setField({ areas: e.target.value })}
            />
            <p id={`${areasId}-st`} className="gla-status" role="status">
              {verdictShort(myAreas, m?.accepted.areas ?? null)}
            </p>
          </div>
          <TextField label="grid-template-columns" value={s.cols} onChange={(v) => setField({ cols: v })} />
          <TextField label="grid-template-rows" value={s.rows} onChange={(v) => setField({ rows: v })} />
          <fieldset className="pg-field gla-items">
            <legend className="pg-field-head">grid-area der Items</legend>
            {s.items.map((v, i) => (
              <TextField
                key={i}
                label={`Item ${i + 1}`}
                inline
                value={v}
                onChange={(nv) => setField({ items: s.items.map((x, j) => (j === i ? nv : x)) })}
              />
            ))}
          </fieldset>
          <Toggle label="z-index: 1 auf Item 3" checked={s.z3} onChange={(v) => setField({ z3: v })} hint="ändert, was bei Überlappung oben liegt" />
          {anyChanged && (
            <p className="gla-status gla-warn">
              Für die Vorschau entfernt die Seite die Zeichen &lt; {'{'} {'}'} ; und Kommentare und schließt offene Klammern.
            </p>
          )}
        </>
      }
      preview={<LivePreview title="Vorschau: Grid mit Bereichen und Linien" html={html} css={`${VISUAL_CSS}\n${liveCss}`} minHeight={260} onRender={onRender} />}
      aside={m ? <Aside m={m} myItems={myItems} itemValues={itemsC.map((c) => c.value)} /> : null}
      computed={computed}
      result={m ? <Explain m={m} myAreas={myAreas} myItems={myItems} itemValues={itemsC.map((c) => c.value)} /> : null}
      code={[
        { lang: 'css', code: shownCss },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Gemessen: Ob der Browser eine Deklaration annimmt, liest die Seite aus dem CSSOM der Vorschau (steht die Eigenschaft in der Regel?).
          Die Werte oben stammen aus <code>getComputedStyle</code> des iframes, die Rechtecke der Items aus{' '}
          <code>getBoundingClientRect()</code>, das oberste Item bei Überlappung aus <code>elementsFromPoint()</code>. Selbst berechnet: die
          Prüfung des Templates und die Vorhersage der Linien (nur für Items mit fester Position, ohne Auto-Placement). Vereinfacht: Der
          Parser lässt alle Zeichen ab U+0080 in Namen zu und kennt keine Backslash-Escapes. In der Vorschau steht jede Eingabe in einer
          eigenen Regel, damit eine kaputte Eingabe die anderen nicht mitreißt.
        </>
      }
    />
  );
}

function TextField({ label, value, onChange, inline = false }: { label: string; value: string; onChange: (v: string) => void; inline?: boolean }) {
  const id = useId();
  return (
    <div className={inline ? 'gla-row' : 'pg-field'}>
      <label htmlFor={id} className={inline ? 'gla-row-label' : 'pg-field-head'}>
        {label}
      </label>
      <input
        id={id}
        type="text"
        className="gla-input"
        value={value}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        autoCorrect="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ Auswertung */

function verdictShort(my: AreasParse, browser: boolean | null): string {
  const mine =
    my.status === 'empty'
      ? 'Keine Deklaration.'
      : my.status === 'valid'
        ? 'Eigener Parser: gültig.'
        : my.status === 'invalid'
          ? `Eigener Parser: ungültig. ${my.errors[0]}`
          : my.status === 'none'
            ? 'Eigener Parser: none, gültig.'
            : my.status === 'keyword'
              ? 'Eigener Parser: CSS-weites Schlüsselwort, gültig.'
              : 'Eigener Parser: kann das nicht prüfen.';
  if (browser === null) return mine;
  return `${mine} Browser: ${browser ? 'angenommen' : 'verworfen'}.`;
}

/** Erwartung des eigenen Parsers: wird die Deklaration angenommen? null = keine Aussage */
const expectsAccepted = (status: string): boolean | null =>
  status === 'valid' || status === 'none' || status === 'keyword' ? true : status === 'invalid' ? false : null;

function axisModel(a: AxisMeasured): AxisModel {
  return {
    E: a.explicit,
    named: (name) => {
      const out: number[] = [];
      for (let i = 0; i <= a.sizes.length; i++) {
        const coord = i - a.before + 1;
        if (coord < 1 || coord > a.explicit + 1) continue;
        if ((a.names[i] ?? []).includes(name) || (a.areaNames[i] ?? []).includes(name)) out.push(coord);
      }
      return out;
    },
  };
}

interface Prediction {
  row: [number, number] | null;
  col: [number, number] | null;
  /** Abweichung in mindestens einer Achse mit Vorhersage */
  diff: boolean;
}

function predict(m: Measured, my: AreaValue, acceptedByBrowser: boolean | null, idx: number): Prediction | null {
  if (my.status !== 'valid' || !my.lines || acceptedByBrowser === false) return null;
  const [rs, cs, re, ce] = my.lines;
  const row = resolveAxis(rs, re, axisModel(m.rows));
  const col = resolveAxis(cs, ce, axisModel(m.cols));
  const it = m.items[idx];
  const same = (p: [number, number] | null, q: [number, number] | null) => !p || (!!q && p[0] === q[0] && p[1] === q[1]);
  return { row, col, diff: !same(row, it.row) || !same(col, it.col) };
}

const range = (r: [number, number] | null) => (r ? `${r[0]} → ${r[1]}` : '–');

function Aside({ m, myItems, itemValues }: { m: Measured; myItems: AreaValue[]; itemValues: string[] }) {
  const id = useId();
  const lineList = (a: AxisMeasured) =>
    Array.from({ length: a.sizes.length + 1 }, (_, i) => ({ coord: i - a.before + 1, exp: a.names[i] ?? [], imp: a.areaNames[i] ?? [] })).filter(
      (l) => l.exp.length || l.imp.length,
    );
  const colLines = lineList(m.cols);
  const rowLines = lineList(m.rows);
  return (
    <div className="gla-aside">
      <ul className="gla-legend">
        <li>
          <span className="gla-sw gla-sw-exp" aria-hidden="true" /> explizite Linie
        </li>
        <li>
          <span className="gla-sw gla-sw-imp" aria-hidden="true" /> implizite Linie
        </li>
        <li>
          <span className="gla-sw gla-sw-area" aria-hidden="true" /> benannter Bereich
        </li>
        <li>
          <span className="gla-name">name</span> explizit, <span className="gla-name gla-name-i">name-start</span> implizit
        </li>
      </ul>
      <h4 className="pg-sub">Benannte Linien (gemessen und abgeleitet)</h4>
      <dl className="gla-lines">
        <div>
          <dt>Spaltenlinien</dt>
          <dd>{colLines.length ? colLines.map((l) => <LineNames key={l.coord} {...l} />) : 'keine Namen'}</dd>
        </div>
        <div>
          <dt>Zeilenlinien</dt>
          <dd>{rowLines.length ? rowLines.map((l) => <LineNames key={l.coord} {...l} />) : 'keine Namen'}</dd>
        </div>
      </dl>
      <h4 className="pg-sub" id={id}>
        Items: dein Wert, Browser und Vorhersage
      </h4>
      <div className="gla-scroll" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="gla-table">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">grid-area</th>
              <th scope="col">Browser</th>
              <th scope="col">Langformen (berechnet)</th>
              <th scope="col">Zeile gemessen</th>
              <th scope="col">Spalte gemessen</th>
              <th scope="col">Vorhersage</th>
            </tr>
          </thead>
          <tbody>
            {m.items.map((it, i) => {
              const acc = m.accepted.items[i];
              const p = predict(m, myItems[i], acc, i);
              const mineExpect = expectsAccepted(myItems[i].status);
              const parserDiff = acc !== null && mineExpect !== null && mineExpect !== acc;
              return (
                <tr key={it.n} className={p?.diff || parserDiff ? 'is-diff' : undefined}>
                  <th scope="row">{it.n}</th>
                  <td>
                    <code>{itemValues[i].trim() || '(leer)'}</code>
                  </td>
                  <td>{acc === null ? '–' : acc ? 'angenommen' : 'verworfen'}</td>
                  <td>
                    <code>{it.longhands}</code>
                  </td>
                  <td>{range(it.row)}</td>
                  <td>{range(it.col)}</td>
                  <td>
                    {parserDiff
                      ? `Parser der Seite: ${mineExpect ? 'gültig' : 'ungültig'}. Abweichung!`
                      : !p
                        ? acc === false
                          ? 'Auto-Placement (verworfen)'
                          : myItems[i].status === 'empty'
                            ? 'Auto-Placement'
                            : 'keine'
                        : `${p.row ? range(p.row) : 'auto'} / ${p.col ? range(p.col) : 'auto'}${p.diff ? ' – weicht ab!' : ' ✓'}`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LineNames({ coord, exp, imp }: { coord: number; exp: string[]; imp: string[] }) {
  return (
    <span className="gla-line">
      <strong>{coord}:</strong> {exp.map((n) => <span key={`e${n}`} className="gla-name">{n}</span>)}
      {imp.map((n) => (
        <span key={`i${n}`} className="gla-name gla-name-i">
          {n}
        </span>
      ))}
    </span>
  );
}

function Explain({ m, myAreas, myItems, itemValues }: { m: Measured; myAreas: AreasParse; myItems: AreaValue[]; itemValues: string[] }) {
  const parts: ReactNode[] = [];
  const browserAreas = m.accepted.areas;
  const mine = expectsAccepted(myAreas.status);

  // Template: eigener Parser gegen Browser
  if (myAreas.status === 'empty') {
    parts.push(<p key="t">Kein <code>grid-template-areas</code>. Bereiche entstehen höchstens aus Linien mit <code>-start</code> und <code>-end</code>.</p>);
  } else if (mine !== null && browserAreas !== null && mine !== browserAreas) {
    parts.push(
      <p key="t" className="gla-warn">
        Abweichung: Der Parser der Seite hält das Template für {mine ? 'gültig' : 'ungültig'}, der Browser hat es{' '}
        {browserAreas ? 'angenommen' : 'verworfen'}. {myAreas.errors[0] ?? ''} Gilt hier der Browser? Dann hat der Parser der Seite eine Lücke.
      </p>,
    );
  } else if (myAreas.status === 'invalid') {
    parts.push(
      <p key="t">
        Das Template ist <strong>ungültig</strong>, und der Browser hat die ganze Deklaration verworfen: {myAreas.errors.join(' ')} Damit gilt
        der Startwert <code>none</code>. Es gibt keinen einzigen Bereich, auch keinen der korrekt geschriebenen.
      </p>,
    );
  } else if (myAreas.status === 'valid') {
    const sameText = m.areasComputed === myAreas.serialized;
    parts.push(
      <p key="t">
        Das Template ist gültig, Parser der Seite und Browser sind sich einig. {Object.keys(myAreas.areas).length} benannte Bereiche:{' '}
        {Object.keys(myAreas.areas).join(', ')}. Jeder Bereich erzeugt vier implizite Linien-Namen, z.B.{' '}
        <code>{Object.keys(myAreas.areas)[0]}-start</code> und <code>{Object.keys(myAreas.areas)[0]}-end</code> in beiden Achsen.
        {!sameText ? (
          <>
            {' '}
            Achtung: Der Browser serialisiert den Wert als <code>{m.areasComputed}</code>, die Seite erwartet <code>{myAreas.serialized}</code>.
          </>
        ) : m.areasRaw.trim() !== myAreas.serialized ? (
          <> Der Browser schreibt den Wert normalisiert zurück: ein Leerzeichen zwischen den Zellen, jede Punktfolge als ein Punkt.</>
        ) : null}
      </p>,
    );
  }

  // Implizite Bereiche aus benannten Linien
  if (m.accepted.cols === false || m.accepted.rows === false) {
    parts.push(
      <p key="tr" className="gla-warn">
        Der Browser hat {m.accepted.cols === false ? <code>grid-template-columns</code> : null}
        {m.accepted.cols === false && m.accepted.rows === false ? ' und ' : null}
        {m.accepted.rows === false ? <code>grid-template-rows</code> : null} verworfen. Es gilt der Startwert <code>none</code>.
      </p>,
    );
  }

  // Implizite Bereiche aus benannten Linien (nur explizit benannte Linien, nicht die aus dem Template)
  const lineArea = (a: AxisMeasured) => {
    const all = new Set(a.names.flat());
    return [...all].filter((n) => n.endsWith('-start') && all.has(`${n.slice(0, -6)}-end`)).map((n) => n.slice(0, -6));
  };
  const inCols = lineArea(m.cols);
  const inRows = lineArea(m.rows);
  const implicitAreas = [...new Set([...inCols, ...inRows])];
  if (implicitAreas.length) {
    const where = (n: string) => (inCols.includes(n) && inRows.includes(n) ? 'Spalten und Zeilen' : inCols.includes(n) ? 'nur Spalten' : 'nur Zeilen');
    parts.push(
      <p key="la">
        Aus Linien-Namen mit <code>-start</code> und <code>-end</code> ergeben sich implizite Bereiche:{' '}
        {implicitAreas.map((n, i) => (
          <span key={n}>
            {i > 0 ? ', ' : ''}
            <code>{n}</code> ({where(n)})
          </span>
        ))}
        . <code>grid-area: {implicitAreas[0]}</code> findet sie wie einen Bereich aus dem Template. Fehlt das Paar in einer Achse, sucht der Browser dort
        nach einer Linie, die genau so heißt, und sonst im impliziten Grid. In <code>grid-template-areas</code> tauchen diese Bereiche nicht auf.
      </p>,
    );
  }

  // Items: verworfen, im impliziten Grid, Abweichungen
  const outside: { n: number; name: string; row: number; col: number }[] = [];
  m.items.forEach((it, i) => {
    const v = itemValues[i].trim();
    const acc = m.accepted.items[i];
    const my = myItems[i];
    if (acc === false) {
      parts.push(
        <p key={`v${i}`}>
          Item {it.n}: Der Browser hat <code>grid-area: {v}</code> verworfen.{my.error ? ` ${my.error}` : ''} Das Item läuft ins Auto-Placement.
        </p>,
      );
      return;
    }
    const p = predict(m, my, acc, i);
    if (p?.diff) {
      parts.push(
        <p key={`d${i}`} className="gla-warn">
          Item {it.n}: Vorhersage {range(p.row)} / {range(p.col)}, gemessen {range(it.row)} / {range(it.col)}. Hier weicht das Modell der Seite vom
          Browser ab.
        </p>,
      );
      return;
    }
    if (my.status === 'valid' && my.lines?.every((l) => l.t === 'ident') && it.row && it.col) {
      if (it.row[0] > m.rows.explicit && it.col[0] > m.cols.explicit) outside.push({ n: it.n, name: (my.lines[0] as { name: string }).name, row: it.row[0], col: it.col[0] });
    }
  });
  if (outside.length) {
    const o = outside[0];
    parts.push(
      <p key="outside">
        {outside.length === 1 ? `Item ${o.n}` : `Items ${outside.map((x) => x.n).join(', ')}`}: Zu{' '}
        {outside.map((x, k) => (
          <span key={x.n}>
            {k > 0 ? ', ' : ''}
            <code>{x.name}</code>
          </span>
        ))}{' '}
        gibt es keine Linie mit <code>-start</code>/<code>-end</code> und keine Linie mit genau diesem Namen. Laut Spezifikation zählt der Name dann wie{' '}
        <code>1 {o.name}</code>, und alle impliziten Linien gelten als so benannt. {outside.length === 1 ? 'Das Item landet' : 'Jedes Item landet'} in der
        ersten Spur <strong>hinter</strong> dem expliziten Grid (Zeile {o.row}, Spalte {o.col}). Davor entstehen leere implizite Spuren.
        {outside.length > 1 && outside.every((x) => x.row === o.row && x.col === o.col) ? ' Alle liegen in derselben Zelle übereinander.' : ''}
      </p>,
    );
  }

  // Überlappungen
  if (m.overlaps.length) {
    const earlierOnTop = m.overlaps.some((o) => o.top !== null && o.top === Math.min(o.a, o.b));
    const unknown = m.overlaps.some((o) => o.top === null);
    parts.push(
      <p key="ov">
        {m.overlaps.length === 1 ? 'Diese Items überlappen' : 'Diese Paare überlappen'} (oben liegt laut <code>elementsFromPoint</code>):{' '}
        {m.overlaps.map((o, k) => (
          <span key={`${o.a}-${o.b}`}>
            {k > 0 ? ', ' : ''}
            {o.a} und {o.b} → <strong>{o.top ?? '?'}</strong>
          </span>
        ))}
        .{' '}
        {earlierOnTop
          ? 'Ein früheres Item liegt oben: z-index wirkt auf Grid-Items auch ohne position. Laut Spezifikation erzeugt ein z-index außer auto dann einen Stacking Context.'
          : 'Ohne z-index malt der Browser in DOM-Reihenfolge (genauer: in der durch order geänderten Reihenfolge). Das spätere Item liegt oben.'}
        {unknown ? ' Bei „?“ ließ sich die Reihenfolge nicht messen, z.B. weil die Stelle weggescrollt ist.' : ''}
      </p>,
    );
  }

  // Sichtbare Reihenfolge gegen DOM-Reihenfolge
  const placed = m.items.filter((it) => it.row && it.col);
  const visual = [...placed].sort((a, b) => a.row![0] - b.row![0] || a.col![0] - b.col![0]).map((it) => it.n);
  const dom = placed.map((it) => it.n);
  if (visual.join() !== dom.join()) {
    parts.push(
      <p key="order">
        Sichtbare Reihenfolge (Zeile für Zeile): {visual.join(', ')}. DOM-Reihenfolge: {dom.join(', ')}. Tab-Taste und Screenreader folgen dem DOM.
        Mehr dazu in <Link href="/accessibility/tastatur-fokus/">Tastatur und Fokus</Link>.
      </p>,
    );
  }
  return <>{parts}</>;
}
