'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { compareSpec, specificityList, type Spec } from './SpecificityPlayground';
import '../../../../styles/demos/nesting.css';

/* ------------------------------------------------------------------ Farben und Beispiele */

const COLORS: Record<string, string> = {
  '#b0125b': 'magenta',
  '#1d5fb8': 'blau',
  '#1b7a3a': 'grün',
  '#a8380b': 'orange',
  '#5b4a63': 'grau',
  '#1e1226': 'Grundfarbe',
};

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
const RGB_NAMES = new Map(Object.entries(COLORS).map(([hex, name]) => [hexToRgb(hex), { name, hex }]));

// Nur Layout, keine Farben. Steht in einem eigenen <style> im Kopf des iframes und wird nicht ausgewertet.
const LAYOUT_CSS = `body{font-size:15px}
[data-k]{display:block;margin:4px 0;padding:4px 8px;border-radius:8px;background:#f6f2f8;font-weight:600}
[data-k] [data-k]{background:#fff}
h2[data-k],h3[data-k]{font-size:15px}
.cq{container-type:inline-size}
button[data-k]{font:inherit;font-weight:600;border:1px solid #c9bcd0}`;

type SampleKey = 'grundlagen' | 'spezifitaet' | 'kontext' | 'reihenfolge' | 'atregeln' | 'gruppen' | 'fallen';

interface Sample {
  label: string;
  css: string;
  html: string;
  /** Was das Beispiel zeigen soll (fest, gilt für das unveränderte CSS) */
  explain: ReactNode;
}

const SAMPLES: Record<SampleKey, Sample> = {
  grundlagen: {
    label: '1. & und Verschachtelung ohne &',
    css: `.card {
  color: #5b4a63;
  & .title {
    color: #1d5fb8;
  }
  p {
    color: #1b7a3a;
  }
  > .meta {
    color: #a8380b;
  }
  &.featured {
    color: #b0125b;
  }
}`,
    html: `<div class="card" data-k="Karte">Karte
  <h2 class="title" data-k="Titel">Titel</h2>
  <p data-k="Absatz">Absatz</p>
  <span class="meta" data-k="Meta">Meta</span>
</div>
<div class="card featured" data-k="Karte .featured">Karte .featured</div>`,
    explain: (
      <p>
        <code>p</code> und <code>&gt; .meta</code> stehen ohne <code>&amp;</code>. Der Browser ergänzt es: Im CSSOM steht{' '}
        <code>&amp; p</code> und <code>&amp; &gt; .meta</code>. <code>&amp;.featured</code> ohne Leerzeichen heißt „dasselbe Element hat
        auch .featured“.
      </p>
    ),
  },
  spezifitaet: {
    label: '2. Spezifität: & ist :is()',
    css: `.card, #intro {
  & .title {
    color: #1d5fb8;
  }
}

/* steht später im CSS */
.box .title {
  color: #b0125b;
}`,
    html: `<div class="card box" data-k="div.card.box">div.card.box
  <h2 class="title" data-k="Titel">Titel</h2>
</div>`,
    explain: (
      <p>
        <code>&amp;</code> steht für <code>:is(.card, #intro)</code> und zählt wie das stärkste Argument, also wie die ID. Die
        verschachtelte Regel hat (1, 1, 0), obwohl das Element gar keine ID hat. Die spätere Regel <code>.box .title</code> mit (0, 2, 0)
        verliert. Im Sass-Stil entsteht eine normale Liste: <code>.card .title</code> hat nur (0, 2, 0), dann gewinnt die spätere Regel.
      </p>
    ),
  },
  kontext: {
    label: '3. & am Ende: .dark &',
    css: `.list .item {
  color: #5b4a63;
  .dark & {
    color: #1d5fb8;
  }
}`,
    html: `<div class="list"><div class="dark">
  <p class="item" data-k="item: .dark innerhalb von .list">item: .dark innerhalb von .list</p>
</div></div>
<div class="dark"><div class="list">
  <p class="item" data-k="item: .dark außerhalb von .list">item: .dark außerhalb von .list</p>
</div></div>`,
    explain: (
      <p>
        Nativ wird daraus <code>.dark :is(.list .item)</code>. Das prüft nur: Liegt <code>.item</code> in <code>.list</code>, und gibt es
        irgendwo darüber ein <code>.dark</code>? Die Reihenfolge von <code>.dark</code> und <code>.list</code> ist egal, beide Absätze
        werden blau. Sass schreibt <code>.dark .list .item</code> und trifft nur den zweiten.
      </p>
    ),
  },
  reihenfolge: {
    label: '4. Deklarationen nach Regeln',
    css: `.note {
  color: #1b7a3a;
  & {
    color: #1d5fb8;
  }
  color: #b0125b;
  @media screen {
    background: #fdf3e6;
  }
  font-style: italic;
}`,
    html: `<p class="note" data-k="p.note">p.note</p>`,
    explain: (
      <p>
        <code>color: #b0125b</code> steht nach der Regel <code>&amp; {'{ }'}</code>. Der Browser packt es in ein eigenes{' '}
        <code>CSSNestedDeclarations</code>, die Reihenfolge bleibt erhalten: Magenta gewinnt. Vor dieser Änderung (Chrome 130,
        Firefox 132, Safari 18.2) wurde es nach oben in die Elternregel gezogen, dann hätte Blau gewonnen.
      </p>
    ),
  },
  atregeln: {
    label: '5. @media innen: andere Spezifität als & { }',
    css: `.a, #main {
  @media screen {
    color: #1d5fb8;
  }
}
.b, #side {
  & {
    color: #1d5fb8;
  }
}

/* steht später im CSS */
.wrap .a, .wrap .b {
  color: #b0125b;
}`,
    html: `<div class="wrap" data-k="div.wrap">div.wrap
  <p class="a" data-k="p.a">p.a</p>
  <p class="b" data-k="p.b">p.b</p>
</div>`,
    explain: (
      <p>
        Die Deklaration direkt im <code>@media</code> landet in <code>CSSNestedDeclarations</code>. Laut Spezifikation hat sie dieselbe
        Spezifität wie die Elternregel, für <code>p.a</code> also (0, 1, 0) wie <code>.a</code>: Magenta gewinnt.{' '}
        <code>&amp; {'{ }'}</code> ist dagegen <code>:is(.b, #side)</code> mit (1, 0, 0): Blau gewinnt.
      </p>
    ),
  },
  gruppen: {
    label: '6. @layer, @supports, @container innen',
    css: `.tile {
  color: #5b4a63;
  @layer base {
    color: #b0125b;
  }
  @supports (display: grid) {
    & .label {
      color: #1d5fb8;
    }
  }
  @container (width > 400px) {
    & .label {
      color: #1b7a3a;
    }
  }
}`,
    html: `<div class="cq">
  <div class="tile" data-k="Kachel">Kachel
    <span class="label" data-k="Label">Label</span>
  </div>
</div>`,
    explain: (
      <p>
        <code>@layer base</code> ist ein Layer. Normale Deklarationen ohne Layer schlagen jeden Layer, deshalb bleibt die Kachel grau. Das
        Label ist bei einer Containerbreite über 400px grün, sonst blau. Stell die Seite schmal (zum Beispiel 375px), dann siehst du Blau.
      </p>
    ),
  },
  fallen: {
    label: '7. Fallen: &__title und ::before',
    css: `.card {
  color: #5b4a63;
  &__title {
    color: #b0125b;
  }
}
.btn::before {
  content: "→ ";
  color: #5b4a63;
  & .icon {
    color: #b0125b;
  }
  @media screen {
    color: #1b7a3a;
  }
}`,
    html: `<div class="card" data-k="div.card">div.card
  <h3 class="card__title" data-k="h3.card__title">h3.card__title</h3>
</div>
<button type="button" class="btn" data-k=".btn::before" data-pseudo="before"><span class="icon" data-k="span.icon">span.icon</span></button>`,
    explain: (
      <p>
        <code>&amp;__title</code> ist kein gültiger Selektor: Der Browser verwirft die Regel. Der Titel erbt Grau von der Karte. In Sass
        wäre es <code>.card__title</code>. <code>&amp; .icon</code> trifft nichts, weil <code>&amp;</code> kein Pseudo-Element darstellen
        kann. Die Deklaration im <code>@media</code> gilt dagegen für <code>::before</code>: Es wird grün.
      </p>
    ),
  },
};

const SAMPLE_KEYS = Object.keys(SAMPLES) as SampleKey[];

/* ------------------------------------------------------------------ Eingabe absichern */

const MAX_LEN = 3000;

/**
 * Dein CSS landet nur als Text im <style> des Vorschau-iframes (ohne Skripte). Zusätzlich:
 * - „</style“ wird entfernt (wiederholt, bis nichts mehr passt).
 * - Backslashes werden entfernt (CSS-Escapes könnten die Sperren unten umgehen).
 * - url(), image-set() und @import werden unschädlich gemacht: Die Vorschau lädt nichts von außen.
 */
function sanitize(raw: string): { css: string; notes: string[] } {
  const notes: string[] = [];
  let css = raw;
  if (css.length > MAX_LEN) {
    css = css.slice(0, MAX_LEN);
    notes.push(`Nur die ersten ${MAX_LEN} Zeichen werden verwendet.`);
  }
  let prev = '';
  while (prev !== css) {
    prev = css;
    css = css.replace(/<\/style/gi, '');
  }
  if (/<\/style/i.test(raw)) notes.push('„</style“ wird entfernt.');
  if (css.includes('\\')) {
    css = css.replace(/\\/g, '');
    notes.push('Backslashes werden entfernt.');
  }
  const blocked = css.replace(/(?:-webkit-)?(?:url|image-set|src)\s*\(/gi, 'gesperrt(').replace(/@import/gi, '@gesperrt');
  if (blocked !== css) notes.push('url(), image-set() und @import sind hier gesperrt: Die Vorschau lädt nichts von außen.');
  return { css: blocked, notes };
}

/* ------------------------------------------------------------------ Eigener kleiner Parser für den Quelltext */
// Bewusst einfach: Kommentare raus, dann Blöcke lesen. Was vor „{“ steht, ist eine Regel, was vor „;“ oder „}“ steht,
// eine Deklaration. Das entspricht im Ergebnis dem Verfahren des Browsers (erst Deklaration versuchen, sonst Regel)
// für alle üblichen Fälle, aber nicht für jeden Sonderfall der Spezifikation.

interface Decl {
  prop: string;
  value: string;
  important: boolean;
}
type SrcNode =
  | { kind: 'decl'; decl: Decl; text: string }
  | { kind: 'rule'; prelude: string; children: SrcNode[] }
  | { kind: 'at'; name: string; prelude: string; children: SrcNode[] | null };

function skipString(s: string, i: number): number {
  const q = s[i];
  i++;
  while (i < s.length && s[i] !== q && s[i] !== '\n') i++;
  return Math.min(s.length, i + 1);
}

function stripComments(s: string): string {
  let out = '';
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (ch === '"' || ch === "'") {
      const j = skipString(s, i);
      out += s.slice(i, j);
      i = j;
    } else if (ch === '/' && s[i + 1] === '*') {
      const e = s.indexOf('*/', i + 2);
      i = e < 0 ? s.length : e + 2;
      out += ' ';
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

function parseDecl(chunk: string): Decl {
  const c = chunk.indexOf(':');
  if (c < 0) return { prop: chunk.trim(), value: '', important: false };
  let value = chunk.slice(c + 1).trim();
  const important = /!\s*important\s*$/i.test(value);
  if (important) value = value.replace(/!\s*important\s*$/i, '').trim();
  return { prop: chunk.slice(0, c).trim(), value, important };
}

/**
 * top: oberste Ebene. Dort beendet „;“ keine Regel: Laut CSS Syntax gehört es zum Prelude der nächsten Regel.
 * Aus „color: red; & .x { }“ wird also eine einzige (ungültige) Regel, wie im Browser.
 */
function parseBlock(s: string, start: number, top = false): { items: SrcNode[]; end: number } {
  const items: SrcNode[] = [];
  let i = start;
  for (;;) {
    while (i < s.length && (/\s/.test(s[i]) || s[i] === ';')) i++;
    if (i >= s.length) return { items, end: i };
    if (s[i] === '}') return { items, end: i + 1 };
    const from = i;
    let depth = 0;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '"' || ch === "'") {
        i = skipString(s, i);
        continue;
      }
      if (ch === '(' || ch === '[') depth++;
      else if ((ch === ')' || ch === ']') && depth > 0) depth--;
      else if (depth === 0 && (ch === '{' || ch === '}' || (ch === ';' && !(top && s[from] !== '@')))) break;
      i++;
    }
    const chunk = s.slice(from, i).trim().replace(/\s+/g, ' ');
    if (s[i] === '{') {
      const inner = parseBlock(s, i + 1);
      i = inner.end;
      if (chunk.startsWith('@')) {
        const m = /^@([\w-]*)\s*(.*)$/.exec(chunk);
        items.push({ kind: 'at', name: (m?.[1] ?? '').toLowerCase(), prelude: m?.[2] ?? '', children: inner.items });
      } else items.push({ kind: 'rule', prelude: chunk, children: inner.items });
    } else {
      if (s[i] === ';') i++;
      if (!chunk) continue;
      if (chunk.startsWith('@')) {
        const m = /^@([\w-]*)\s*(.*)$/.exec(chunk);
        items.push({ kind: 'at', name: (m?.[1] ?? '').toLowerCase(), prelude: m?.[2] ?? '', children: null });
      } else {
        const text = chunk.replace(/;\s*$/, '');
        items.push({ kind: 'decl', decl: parseDecl(text), text });
      }
    }
  }
}

function parseSheet(css: string): SrcNode[] {
  const s = stripComments(css);
  const out: SrcNode[] = [];
  let i = 0;
  while (i < s.length) {
    const r = parseBlock(s, i, true);
    out.push(...r.items);
    // Ein überzähliges „}“ auf oberster Ebene überspringen
    i = r.end;
  }
  return out;
}

/* ------------------------------------------------------------------ Selektoren: aufteilen, & ersetzen */

/** Teilt eine Selektorliste an Kommas auf oberster Ebene (nicht in Klammern oder Strings) */
function splitList(sel: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (ch === '"' || ch === "'") {
      const j = skipString(sel, i);
      cur += sel.slice(i, j);
      i = j - 1;
      continue;
    }
    if (ch === '(' || ch === '[') depth++;
    else if ((ch === ')' || ch === ']') && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Ersetzt jedes & außerhalb von Strings und Attributselektoren */
function replaceAmp(sel: string, by: string): string {
  let out = '';
  let inAttr = 0;
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (ch === '"' || ch === "'") {
      const j = skipString(sel, i);
      out += sel.slice(i, j);
      i = j - 1;
      continue;
    }
    if (ch === '[') inAttr++;
    else if (ch === ']' && inAttr > 0) inAttr--;
    out += ch === '&' && !inAttr ? by : ch;
  }
  return out;
}
const hasAmp = (sel: string) => replaceAmp(sel, '\u0000').includes('\u0000');

/**
 * Relaxed nesting: Ein verschachtelter Selektor ohne & ist relativ zum Elternteil.
 * Laut Spezifikation steht dann vorn ein & mit Nachfahren-Kombinator, bei einem Kombinator vorn (>, +, ~) direkt das &.
 * In @scope gilt das nicht: Dort sind Selektoren relativ zum Scope.
 */
function explicitForm(prelude: string, scoped: boolean): string {
  return splitList(prelude)
    .map((p) => (hasAmp(p) || scoped ? p : `& ${p}`))
    .join(', ');
}

/** Eigene Auflösung nach CSS Nesting: & → :is(Elternliste). Auf oberster Ebene wie :scope (im Stylesheet :root) mit Spezifität 0. */
function desugar(explicit: string, parent: string[] | null): string[] {
  const by = parent ? `:is(${parent.join(', ')})` : ':where(:root)';
  return splitList(explicit).map((p) => replaceAmp(p, by));
}

/** Sass-Stil: & wird als Text ersetzt (Verkettung möglich), Listen werden ausmultipliziert. null = in Sass ein Fehler */
function sassExpand(prelude: string, parent: string[] | null): string[] | null {
  const parts = splitList(prelude);
  if (!parent) return parts.some(hasAmp) ? null : parts;
  const out: string[] = [];
  for (const p of parent) for (const c of parts) out.push(hasAmp(c) ? replaceAmp(c, p) : `${p} ${c}`);
  return out;
}

/** Für den Vergleich mit selectorText: Leerzeichen um Kombinatoren und Anführungszeichen vereinheitlichen */
const compactSel = (s: string) =>
  s
    .replace(/["']/g, '')
    .replace(/::(before|after|first-line|first-letter)/gi, ':$1')
    .replace(/\s+/g, ' ')
    .replace(/\s*([>+~,])\s*/g, '$1')
    .trim()
    .toLowerCase();
const looseSel = (s: string) => compactSel(s).replace(/[\s&]/g, '');

/* ------------------------------------------------------------------ CSSOM lesen */

/** Typ einer Regel. Knoten aus dem iframe gehören zu einem anderen Fenster: instanceof geht nicht, der Klassenname schon. */
function typeName(r: CSSRule): string {
  const n = (r.constructor as { name?: string } | undefined)?.name;
  if (n && n.startsWith('CSS')) return n;
  const o = r as unknown as Record<string, unknown>;
  if ('selectorText' in o) return 'CSSStyleRule';
  if ('media' in o && 'cssRules' in o) return 'CSSMediaRule';
  if ('style' in o) return 'CSSNestedDeclarations';
  return 'CSSRule';
}
const childRules = (r: CSSRule): CSSRule[] => {
  const list = (r as unknown as { cssRules?: CSSRuleList }).cssRules;
  return list ? Array.from(list) : [];
};
const styleOf = (r: CSSRule) => (r as unknown as { style?: CSSStyleDeclaration }).style ?? null;

const AT_TYPES: Record<string, string> = {
  media: 'CSSMediaRule',
  supports: 'CSSSupportsRule',
  container: 'CSSContainerRule',
  layer: 'CSSLayerBlockRule',
  scope: 'CSSScopeRule',
  'starting-style': 'CSSStartingStyleRule',
  'font-face': 'CSSFontFaceRule',
  keyframes: 'CSSKeyframesRule',
  property: 'CSSPropertyRule',
};

/** Kopf einer Regel so, wie der Browser sie im CSSOM führt */
function omHead(r: CSSRule): string {
  const t = typeName(r);
  const o = r as unknown as Record<string, unknown>;
  if (t === 'CSSStyleRule') return String(o.selectorText);
  if (t === 'CSSMediaRule') return `@media ${String(o.conditionText ?? '')}`;
  if (t === 'CSSSupportsRule') return `@supports ${String(o.conditionText ?? '')}`;
  if (t === 'CSSContainerRule') return `@container ${String(o.conditionText ?? '')}`;
  if (t === 'CSSLayerBlockRule') return `@layer ${String(o.name || '(anonym)')}`;
  if (t === 'CSSLayerStatementRule') return `@layer ${Array.from((o.nameList as string[]) ?? []).join(', ')};`;
  if (t === 'CSSScopeRule') return `@scope${o.start ? ` (${String(o.start)})` : ''}${o.end ? ` to (${String(o.end)})` : ''}`;
  if (t === 'CSSStartingStyleRule') return '@starting-style';
  if (t === 'CSSNestedDeclarations') return '';
  return r.cssText.split('{')[0].trim();
}
const declList = (st: CSSStyleDeclaration | null) =>
  st
    ? st.cssText
        .split(/;\s*/)
        .map((x) => x.trim())
        .filter(Boolean)
    : [];

/* ------------------------------------------------------------------ Quelltext mit CSSOM abgleichen */

interface ANode {
  src: SrcNode;
  /** Vom Browser übernommen */
  ok: boolean;
  reason?: string;
  om?: CSSRule;
  /** Deklaration: Wert gültig laut CSS.supports() */
  valid?: boolean;
  children: ANode[];
}

interface AlignCtx {
  inStyle: boolean;
  ownStyle: CSSStyleDeclaration | null;
  scoped: boolean;
  supports: (prop: string, value: string) => boolean;
}

function droppedTree(n: SrcNode, reason: string, ctx: AlignCtx): ANode {
  if (n.kind === 'decl') return { src: n, ok: false, reason, valid: ctx.supports(n.decl.prop, n.decl.value), children: [] };
  return { src: n, ok: false, reason, children: (n.children ?? []).map((c) => droppedTree(c, 'Teil einer verworfenen Regel.', ctx)) };
}

function ruleReason(prelude: string): string {
  if (/&[\w-]/.test(prelude))
    return 'Ungültiger Selektor. Verkettung wie in Sass gibt es nativ nicht: Nach & müsste ein Typselektor stehen, der im Compound aber vorn stehen muss. Der Browser verwirft die Regel samt Inhalt.';
  return 'Ungültiger Selektor: Der Browser verwirft die Regel samt Inhalt. Regeln davor und danach bleiben.';
}

function align(src: SrcNode[], om: CSSRule[], ctx: AlignCtx): ANode[] {
  const out: ANode[] = [];
  let j = 0;
  let leading = true;
  let i = 0;
  while (i < src.length) {
    const n = src[i];
    if (n.kind === 'decl') {
      const run: Extract<SrcNode, { kind: 'decl' }>[] = [];
      while (i < src.length && src[i].kind === 'decl') run.push(src[i++] as Extract<SrcNode, { kind: 'decl' }>);
      let style: CSSStyleDeclaration | null = null;
      let omRule: CSSRule | undefined;
      if (leading && ctx.ownStyle) style = ctx.ownStyle;
      else if (ctx.inStyle) {
        const cand = om[j];
        const st = cand && typeName(cand) === 'CSSNestedDeclarations' ? styleOf(cand) : null;
        if (st && run.some((d) => st.getPropertyValue(d.decl.prop) !== '')) {
          style = st;
          omRule = cand;
          j++;
        }
      }
      for (const d of run) {
        const valid = ctx.supports(d.decl.prop, d.decl.value);
        let reason: string | undefined;
        if (!ctx.inStyle) reason = 'Deklaration außerhalb einer Stilregel: Hier ist sie nicht erlaubt.';
        else if (!valid) reason = 'Ungültiger Wert oder unbekannte Eigenschaft (CSS.supports() sagt nein).';
        else if (!style || style.getPropertyValue(d.decl.prop) === '') reason = 'Im CSSOM nicht gefunden.';
        out.push({ src: d, ok: !reason, reason, om: omRule, valid, children: [] });
      }
      leading = false;
      continue;
    }
    leading = false;
    i++;
    if (n.kind === 'rule') {
      let k = -1;
      for (let x = j; x < om.length; x++) {
        if (typeName(om[x]) === 'CSSStyleRule' && looseSel(omHead(om[x])) === looseSel(n.prelude)) {
          k = x;
          break;
        }
      }
      if (k < 0) {
        // Rückfall: gleich viele Stilregeln übrig, dann der Reihe nach zuordnen (Serialisierung kann abweichen)
        const remSrc = src.slice(i - 1).filter((s) => s.kind === 'rule').length;
        const remOm = om.slice(j).filter((r) => typeName(r) === 'CSSStyleRule').length;
        if (remSrc === remOm && remOm > 0) k = om.findIndex((r, x) => x >= j && typeName(r) === 'CSSStyleRule');
      }
      if (k >= 0) {
        const r = om[k];
        j = k + 1;
        out.push({
          src: n,
          ok: true,
          om: r,
          children: align(n.children, childRules(r), { ...ctx, inStyle: true, ownStyle: styleOf(r) }),
        });
      } else out.push(droppedTree(n, ruleReason(n.prelude), ctx));
      continue;
    }
    // @-Regel
    const want = n.name === 'layer' && n.children === null ? 'CSSLayerStatementRule' : AT_TYPES[n.name];
    let k = -1;
    if (want) for (let x = j; x < om.length && k < 0; x++) if (typeName(om[x]) === want) k = x;
    if (k >= 0) {
      const r = om[k];
      j = k + 1;
      out.push({
        src: n,
        ok: true,
        om: r,
        children: n.children ? align(n.children, childRules(r), { ...ctx, ownStyle: null, scoped: ctx.scoped || n.name === 'scope' }) : [],
      });
    } else
      out.push(
        droppedTree(
          n,
          want ? `@${n.name} ist an dieser Stelle nicht erlaubt oder die Bedingung ist ungültig.` : `@${n.name} kennt der Browser nicht.`,
          ctx,
        ),
      );
  }
  return out;
}

/* ------------------------------------------------------------------ Flache Regeln: nativ und Sass-Stil */

type Cond = { kind: 'media' | 'supports' | 'container' | 'starting' | 'other'; text: string };

interface FlatDecl extends Decl {
  order: number;
  /** Vom Browser übernommen (nativ) */
  ok: boolean;
  /** Wert gültig (für den Sass-Stil: Sass prüft nicht, der Browser verwirft später) */
  valid: boolean;
}

interface Flat {
  /** Nativ aufgelöste Liste komplexer Selektoren, null = Browser hat die Regel verworfen */
  native: string[] | null;
  /** Sass-Stil, null = in Sass ein Fehler */
  sass: string[] | null;
  decls: FlatDecl[];
  conds: Cond[];
  layer: string[];
  scoped: boolean;
  /** true: Deklarationen nach oder in einer verschachtelten Regel (CSSNestedDeclarations) */
  nested: boolean;
}

interface LayerReg {
  index: Map<string, number>;
  counters: Map<string, number>;
  anon: number;
}

function registerLayer(reg: LayerReg, path: string[]) {
  for (let d = 1; d <= path.length; d++) {
    const key = path.slice(0, d).join('.');
    if (reg.index.has(key)) continue;
    const parentKey = path.slice(0, d - 1).join('.');
    const next = reg.counters.get(parentKey) ?? 0;
    reg.counters.set(parentKey, next + 1);
    reg.index.set(key, next);
  }
}

/** > 0: a ist stärker (normale Deklarationen). Ohne Layer schlägt jeden Layer, späterer Layer schlägt früheren. */
function compareLayer(reg: LayerReg, a: string[], b: string[]): number {
  for (let k = 0; ; k++) {
    if (k === a.length && k === b.length) return 0;
    if (k === a.length) return 1;
    if (k === b.length) return -1;
    if (a[k] !== b[k]) {
      const ia = reg.index.get(a.slice(0, k + 1).join('.')) ?? 0;
      const ib = reg.index.get(b.slice(0, k + 1).join('.')) ?? 0;
      return ia - ib;
    }
  }
}

interface FlatCtx {
  native: string[] | null;
  nativeOk: boolean;
  sass: string[] | null;
  conds: Cond[];
  layer: string[];
  scoped: boolean;
  inStyle: boolean;
  /** Inhalt einer @-Regel in einer Stilregel: Deklarationen dort sind immer Nested Declarations */
  atBlock: boolean;
}

function flatten(nodes: ANode[], ctx: FlatCtx, out: Flat[], reg: LayerReg, counter: { n: number }) {
  let run: FlatDecl[] = [];
  let first = true;
  const flush = (nested: boolean) => {
    if (run.length && ctx.inStyle) {
      out.push({
        native: ctx.nativeOk ? ctx.native : null,
        sass: ctx.sass,
        decls: run,
        conds: ctx.conds,
        layer: ctx.layer,
        scoped: ctx.scoped,
        nested: nested || ctx.atBlock,
      });
    }
    run = [];
  };
  for (const a of nodes) {
    const n = a.src;
    if (n.kind === 'decl') {
      run.push({ ...n.decl, order: counter.n++, ok: a.ok, valid: a.valid ?? false });
      continue;
    }
    flush(!first);
    first = false;
    if (n.kind === 'rule') {
      const om = a.om;
      const nativeOk = ctx.nativeOk && a.ok;
      let native: string[] | null = null;
      if (nativeOk && om) {
        const parent = ctx.inStyle ? ctx.native : null;
        const explicit = parent ? explicitForm(n.prelude, ctx.scoped) : n.prelude;
        native = desugar(explicit, parent);
      }
      const sass = ctx.inStyle ? (ctx.sass ? sassExpand(n.prelude, ctx.sass) : null) : sassExpand(n.prelude, null);
      // Eigene Deklarationen einer Regel: Sie stehen im Baum als Kinder vor der ersten verschachtelten Regel
      flatten(a.children, { ...ctx, native, nativeOk, sass, inStyle: true, atBlock: false }, out, reg, counter);
    } else {
      const okHere = ctx.nativeOk && a.ok;
      const om = a.om as unknown as Record<string, unknown> | undefined;
      const condText = String(om?.conditionText ?? n.prelude);
      let conds = ctx.conds;
      let layer = ctx.layer;
      let scoped = ctx.scoped;
      if (n.name === 'media') conds = [...conds, { kind: 'media', text: condText }];
      else if (n.name === 'supports') conds = [...conds, { kind: 'supports', text: condText }];
      else if (n.name === 'container') conds = [...conds, { kind: 'container', text: condText }];
      else if (n.name === 'starting-style') conds = [...conds, { kind: 'starting', text: '' }];
      else if (n.name === 'scope') scoped = true;
      else if (n.name === 'layer') {
        if (n.children === null) {
          for (const name of n.prelude.split(',').map((x) => x.trim()).filter(Boolean)) registerLayer(reg, [...layer, ...name.split('.')]);
          continue;
        }
        const name = n.prelude.trim() || `(anonym ${++reg.anon})`;
        layer = [...layer, ...(n.prelude.trim() ? name.split('.') : [name])];
        registerLayer(reg, layer);
      } else conds = [...conds, { kind: 'other', text: `@${n.name} ${n.prelude}` }];
      if (a.children.length)
        flatten(a.children, { ...ctx, nativeOk: okHere, conds, layer, scoped, atBlock: true }, out, reg, counter);
    }
  }
  flush(!first);
}

/* ------------------------------------------------------------------ Vorhersage: wer gewinnt bei color? */

interface Target {
  key: string;
  el: Element;
  pseudo: string | null;
}

type SpecResult = { spec: Spec; sel: string } | null | 'unknown';

function safeMatches(el: Element, sel: string): boolean {
  try {
    return el.matches(sel);
  } catch {
    return false;
  }
}

/** Ungültige Argumente in :is() fallen weg (forgiving). Pseudo-Elemente sind in :is() nicht erlaubt. */
function validArg(sel: string): boolean {
  try {
    document.createDocumentFragment().querySelector(`:not(${sel})`);
    return true;
  } catch {
    return false;
  }
}

function pseudoEnd(sel: string): { name: string; prefix: string } | null {
  const m = /::?(before|after)$/i.exec(sel);
  if (!m) return null;
  const prefix = sel.slice(0, m.index);
  const open = (prefix.match(/\(/g) ?? []).length - (prefix.match(/\)/g) ?? []).length;
  return open === 0 ? { name: m[1].toLowerCase(), prefix } : null;
}

/** Spezifität der Liste für ein Element: der stärkste Teil, der trifft */
function specFor(t: Target, sels: string[]): SpecResult {
  let best: { spec: Spec; sel: string } | null = null;
  for (const c of sels) {
    const pe = pseudoEnd(c);
    const hit = t.pseudo ? !!pe && pe.name === t.pseudo && safeMatches(t.el, pe.prefix.trim() || '*') : !pe && safeMatches(t.el, c);
    if (!hit) continue;
    let spec: Spec;
    try {
      spec = specificityList(c, validArg)[0].spec;
    } catch {
      return 'unknown';
    }
    if (!best || compareSpec(spec, best.spec) > 0) best = { spec, sel: c };
  }
  return best;
}

function evalContainer(text: string, t: Target, win: Window): boolean | null {
  let rest = text.trim();
  let name: string | null = null;
  const nm = /^([a-z_-][\w-]*)\s+(.*)$/i.exec(rest);
  if (nm && !/^(not|and|or)$/i.test(nm[1])) {
    name = nm[1];
    rest = nm[2];
  }
  const m = /^\(\s*(min-width|max-width|width|inline-size|min-inline-size|max-inline-size)\s*(:|>=|<=|>|<|=)\s*([\d.]+)(px|rem|em)?\s*\)$/i.exec(rest);
  if (!m) return null;
  let a: Element | null = t.pseudo ? t.el : t.el.parentElement;
  while (a) {
    const cs = win.getComputedStyle(a);
    const type = cs.containerType;
    const names = cs.containerName.split(/\s+/);
    if (type && type !== 'normal' && (!name || names.includes(name))) break;
    a = a.parentElement;
  }
  if (!a) return false;
  const cs = win.getComputedStyle(a);
  const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
  const width = cs.boxSizing === 'border-box' ? parseFloat(cs.width) - pad : parseFloat(cs.width);
  const unit = (m[4] ?? 'px').toLowerCase();
  const n = parseFloat(m[3]) * (unit === 'rem' ? 16 : unit === 'em' ? parseFloat(cs.fontSize) : 1);
  const feat = m[1].toLowerCase();
  const op = m[2];
  if (feat.startsWith('min-')) return width >= n;
  if (feat.startsWith('max-')) return width <= n;
  if (op === '>') return width > n;
  if (op === '>=') return width >= n;
  if (op === '<') return width < n;
  if (op === '<=') return width <= n;
  return width === n;
}

function evalCond(c: Cond, t: Target, win: Window): boolean | null {
  if (c.kind === 'media') return win.matchMedia(c.text).matches;
  if (c.kind === 'supports') {
    try {
      return (win as Window & typeof globalThis).CSS.supports(c.text);
    } catch {
      return false;
    }
  }
  if (c.kind === 'container') return evalContainer(c.text, t, win);
  if (c.kind === 'starting') return false; // gilt nur für den Startstil einer Transition
  return null;
}

interface Win {
  value: string;
  sel: string;
  spec: Spec;
  layer: string[];
  important: boolean;
  nested: boolean;
}
interface Prediction {
  win: Win | null;
  unknown: boolean;
}

function predict(t: Target, flats: Flat[], mode: 'native' | 'sass', reg: LayerReg, win: Window): Prediction {
  let best: (Win & { order: number }) | null = null;
  let unknown = false;
  for (const f of flats) {
    const sels = mode === 'native' ? f.native : f.sass;
    if (!sels) continue;
    const colorDecls = f.decls.filter((d) => d.prop.toLowerCase() === 'color' && (mode === 'native' ? d.ok : d.valid));
    if (!colorDecls.length) continue;
    if (f.scoped) {
      // @scope rechnet diese Seite nicht nach (Scope-Grenzen, Nähe)
      unknown = true;
      continue;
    }
    const s = specFor(t, sels);
    if (s === null) continue;
    if (s === 'unknown') {
      unknown = true;
      continue;
    }
    const conds = f.conds.map((c) => evalCond(c, t, win));
    if (conds.includes(false)) continue;
    if (conds.includes(null)) {
      unknown = true;
      continue;
    }
    for (const d of colorDecls) {
      const cand = { value: d.value, sel: s.sel, spec: s.spec, layer: f.layer, important: d.important, nested: f.nested, order: d.order };
      if (!best) {
        best = cand;
        continue;
      }
      let cmp = Number(cand.important) - Number(best.important);
      if (!cmp) {
        const l = compareLayer(reg, cand.layer, best.layer);
        cmp = cand.important ? -l : l;
      }
      if (!cmp) cmp = compareSpec(cand.spec, best.spec);
      if (!cmp) cmp = cand.order - best.order;
      if (cmp > 0) best = cand;
    }
  }
  return { win: best, unknown };
}

/** Farbwert in rgb() umrechnen, mit einem versteckten Element auf der Lern-Seite. null = nicht vergleichbar. */
let probe: HTMLSpanElement | null = null;
function normColor(value: string): string | null {
  if (/var\(|inherit|initial|unset|revert|currentcolor|light-dark|attr\(/i.test(value)) return null;
  if (!probe) {
    probe = document.createElement('span');
    probe.hidden = true;
    probe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(probe);
  }
  probe.style.color = '';
  probe.style.color = value;
  if (!probe.style.color) return null;
  return getComputedStyle(probe).color;
}

/* ------------------------------------------------------------------ Messen */

interface OmView {
  type: string;
  head: string;
  decls: string[];
  children: OmView[];
  /** Eigene Auflösung für Stilregeln */
  own?: { explicit: string; same: boolean; resolved: string[]; specs: string[]; scoped: boolean };
  /** Für CSSNestedDeclarations: für welche Liste sie gilt (eigene Rechnung) */
  appliesTo?: string;
}

interface Dropped {
  what: string;
  reason: string;
}

type Status = 'ok' | 'inherit' | 'mismatch' | 'unknown';

interface TargetView {
  key: string;
  measured: string;
  parent: string;
  native: Win | null;
  nativeValue: string | null;
  status: Status;
  sass: Win | null;
  sassValue: string | null;
  sassUnknown: boolean;
  /** Sass-Stil ergäbe eine andere Farbe als gemessen */
  sassDiff: boolean;
}

interface Measured {
  key: string;
  om: OmView[];
  dropped: Dropped[];
  targets: TargetView[];
  counts: { style: number; nested: number; group: number };
}

const fmtSpec = (s: Spec) => `(${s.join(', ')})`;

interface OwnInfo {
  explicit: string;
  resolved: string[];
  scoped: boolean;
}

function buildOm(rules: CSSRule[], map: Map<CSSRule, OwnInfo>, parentList: string | null): OmView[] {
  return rules.map((r) => {
    const type = typeName(r);
    const st = styleOf(r);
    const info = map.get(r);
    let own: OmView['own'];
    let next = parentList;
    if (type === 'CSSStyleRule' && info) {
      const head = omHead(r);
      const specs = info.resolved.map((c) => {
        try {
          return fmtSpec(specificityList(c, validArg)[0].spec);
        } catch {
          return '?';
        }
      });
      own = { explicit: info.explicit, same: compactSel(info.explicit) === compactSel(head), resolved: info.resolved, specs, scoped: info.scoped };
      next = info.resolved.join(', ');
    }
    return {
      type,
      head: omHead(r),
      decls: type === 'CSSStyleRule' || type === 'CSSNestedDeclarations' ? declList(st) : [],
      children: buildOm(childRules(r), map, next),
      own,
      appliesTo: type === 'CSSNestedDeclarations' ? (parentList ?? undefined) : undefined,
    };
  });
}

/** Ordnet jeder übernommenen Stilregel ihre explizite Form und eigene Auflösung zu */
function collectOwn(nodes: ANode[], parent: string[] | null, scoped: boolean, map: Map<CSSRule, OwnInfo>) {
  for (const a of nodes) {
    if (!a.ok || a.src.kind === 'decl') continue;
    if (a.src.kind === 'rule' && a.om) {
      const explicit = parent ? explicitForm(a.src.prelude, scoped) : a.src.prelude;
      const resolved = desugar(explicit, parent);
      map.set(a.om, { explicit, resolved: scoped ? [] : resolved, scoped });
      collectOwn(a.children, resolved, scoped, map);
    } else if (a.src.kind === 'at') collectOwn(a.children, parent, scoped || a.src.name === 'scope', map);
  }
}

function collectDropped(nodes: ANode[], out: Dropped[]) {
  for (const a of nodes) {
    if (!a.ok) {
      const n = a.src;
      const what = n.kind === 'decl' ? `${n.text};` : n.kind === 'rule' ? `${n.prelude} { … }` : `@${n.name} ${n.prelude}${n.children ? ' { … }' : ';'}`;
      out.push({ what, reason: a.reason ?? '' });
      continue; // Inhalt einer verworfenen Regel nicht einzeln auflisten
    }
    collectDropped(a.children, out);
  }
}

function countOm(rules: CSSRule[], c: Measured['counts']) {
  for (const r of rules) {
    const t = typeName(r);
    if (t === 'CSSStyleRule') c.style++;
    else if (t === 'CSSNestedDeclarations') c.nested++;
    else c.group++;
    countOm(childRules(r), c);
  }
}

function measureAll(doc: Document, css: string, key: string): Measured | null {
  const win = doc.defaultView;
  const styleEl = doc.getElementById('pg-css') as HTMLStyleElement | null;
  const sheet = styleEl?.sheet;
  if (!win || !sheet) return null;
  const supports = (prop: string, value: string) => {
    if (!prop || !value) return false;
    try {
      return (win as Window & typeof globalThis).CSS.supports(prop, value);
    } catch {
      return false;
    }
  };
  const src = parseSheet(css);
  const rules = Array.from(sheet.cssRules);
  const aligned = align(src, rules, { inStyle: false, ownStyle: null, scoped: false, supports });

  const map = new Map<CSSRule, OwnInfo>();
  collectOwn(aligned, null, false, map);
  const om = buildOm(rules, map, null);
  const dropped: Dropped[] = [];
  collectDropped(aligned, dropped);
  const counts = { style: 0, nested: 0, group: 0 };
  countOm(rules, counts);

  const reg: LayerReg = { index: new Map(), counters: new Map(), anon: 0 };
  const flats: Flat[] = [];
  flatten(aligned, { native: null, nativeOk: true, sass: null, conds: [], layer: [], scoped: false, inStyle: false, atBlock: false }, flats, reg, { n: 0 });

  const targets: TargetView[] = Array.from(doc.querySelectorAll('[data-k]')).map((el) => {
    const pseudo = el.getAttribute('data-pseudo');
    const t: Target = { key: el.getAttribute('data-k') ?? '', el, pseudo };
    const measured = win.getComputedStyle(el, pseudo ? `::${pseudo}` : null).color;
    const parentEl = pseudo ? el : el.parentElement;
    const parent = parentEl ? win.getComputedStyle(parentEl).color : '';
    const nat = predict(t, flats, 'native', reg, win);
    const sas = predict(t, flats, 'sass', reg, win);
    const nativeValue = nat.win ? normColor(nat.win.value) : null;
    const sassValue = sas.win ? normColor(sas.win.value) : null;
    let status: Status;
    if (nat.unknown) status = 'unknown';
    else if (nat.win) status = nativeValue === null ? 'unknown' : nativeValue === measured ? 'ok' : 'mismatch';
    else status = measured === parent ? 'inherit' : 'mismatch';
    const sassResult = sas.win ? sassValue : parent;
    const sassDiff = !sas.unknown && sassResult !== null && sassResult !== measured;
    return { key: t.key, measured, parent, native: nat.win, nativeValue, status, sass: sas.win, sassValue, sassUnknown: sas.unknown, sassDiff };
  });

  return { key, om, dropped, targets, counts };
}

/* ------------------------------------------------------------------ Sass-Stil als Text */

function sassText(css: string): string {
  const src = parseSheet(css);
  const lines: string[] = [];
  const errors: string[] = [];
  const emit = (sels: string[], decls: string[], at: string[]) => {
    if (!decls.length) return;
    let ind = '';
    for (const a of at) {
      lines.push(`${ind}${a} {`);
      ind += '  ';
    }
    lines.push(`${ind}${sels.join(',\n' + ind)} {`);
    for (const d of decls) lines.push(`${ind}  ${d};`);
    lines.push(`${ind}}`);
    for (let k = at.length - 1; k >= 0; k--) lines.push(`${'  '.repeat(k)}}`);
    lines.push('');
  };
  const walk = (nodes: SrcNode[], sels: string[] | null, at: string[]) => {
    let run: string[] = [];
    const flush = () => {
      if (run.length) {
        if (sels) emit(sels, run, at);
        else errors.push(`Deklarationen außerhalb einer Regel (${run.join('; ')}): in Sass ein Fehler.`);
      }
      run = [];
    };
    for (const n of nodes) {
      if (n.kind === 'decl') {
        run.push(`${n.decl.prop}: ${n.decl.value}${n.decl.important ? ' !important' : ''}`);
        continue;
      }
      flush();
      if (n.kind === 'rule') {
        const next = sassExpand(n.prelude, sels);
        if (!next) {
          errors.push(`„${n.prelude}“: & auf oberster Ebene ist in Sass ein Fehler.`);
          continue;
        }
        walk(n.children, next, at);
      } else if (n.children) walk(n.children, sels, [...at, `@${n.name}${n.prelude ? ` ${n.prelude}` : ''}`]);
      else lines.push(`${'  '.repeat(at.length)}@${n.name} ${n.prelude};`, '');
    }
    flush();
  };
  walk(src, null, []);
  const head = '/* Sass-Stil: eigene vereinfachte Umformung, kein echter Sass-Compiler.\n   & wird als Text ersetzt, Listen werden ausmultipliziert,\n   @-Regeln wandern nach außen, die Reihenfolge bleibt (wie Dart Sass ab 1.92). */';
  return [head, ...errors.map((e) => `/* ${e} */`), '', ...lines].join('\n').trimEnd();
}

/* ------------------------------------------------------------------ Playground */

const START: SampleKey = 'grundlagen';

export default function NestingPlayground() {
  const [sample, setSample] = useState<SampleKey>(START);
  const [cssMap, setCssMap] = useState<Record<SampleKey, string>>(() => Object.fromEntries(SAMPLE_KEYS.map((k) => [k, SAMPLES[k].css])) as Record<SampleKey, string>);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const editorId = useId();
  const docRef = useRef<Document | null>(null);

  const s = SAMPLES[sample];
  const userCss = cssMap[sample];
  const { css, notes } = sanitize(userCss);
  const key = `${sample}|${css}`;
  const m = measured?.key === key ? measured : null;
  const edited = userCss.trim() !== s.css.trim();
  const sass = useMemo(() => sassText(css), [css]);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      // Festes Layout-CSS einmal pro Dokument in den Kopf. Es gehört nicht zu deinem Stylesheet und wird nicht ausgewertet.
      if (!doc.getElementById('nst-layout')) {
        const st = doc.createElement('style');
        st.id = 'nst-layout';
        st.textContent = LAYOUT_CSS;
        doc.head.insertBefore(st, doc.getElementById('pg-css'));
      }
      const flat = (x: string) => x.replace(/\s+/g, '');
      if (doc.getElementById('pg-css')?.textContent !== css || flat(doc.body.innerHTML) !== flat(s.html)) return;
      let res: Measured | null = null;
      try {
        res = measureAll(doc, css, key);
      } catch {
        res = null;
      }
      if (res) setMeasured(res);
    },
    [css, key, s.html],
  );

  // Breite ändert sich: nach 60 und 300 ms neu messen (@container hängt an der Breite)
  useEffect(() => {
    const timers: number[] = [];
    const onResize = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers.length = 0;
      for (const ms of [60, 300]) timers.push(window.setTimeout(() => docRef.current && onRender(docRef.current), ms));
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [onRender]);

  const mismatches = m ? m.targets.filter((t) => t.status === 'mismatch').length : 0;
  const unknowns = m ? m.targets.filter((t) => t.status === 'unknown').length : 0;
  const sassDiffs = m ? m.targets.filter((t) => t.sassDiff).length : 0;

  const computed: ComputedValue[] = m
    ? [
        { label: 'Im CSSOM', value: `${m.counts.style} Stilregeln, ${m.counts.nested} CSSNestedDeclarations, ${m.counts.group} @-Regeln`, hint: 'sheet.cssRules, rekursiv' },
        { label: 'Verworfen', value: m.dropped.length ? `${m.dropped.length} Teil${m.dropped.length === 1 ? '' : 'e'}` : 'nichts', hint: 'Quelltext mit CSSOM verglichen' },
        {
          label: 'Eigene Vorhersage',
          value: `${m.targets.length - mismatches - unknowns} von ${m.targets.length} stimmen`,
          hint: mismatches ? `${mismatches} Abweichung${mismatches === 1 ? '' : 'en'}` : unknowns ? `${unknowns} nicht ausgewertet` : 'gegen getComputedStyle',
        },
        { label: 'Sass-Stil anders', value: `${sassDiffs} von ${m.targets.length} Elementen`, hint: 'eigene Umformung' },
      ]
    : [];

  return (
    <Playground
      title="CSS Nesting im CSSOM"
      task={
        <p>
          Wähle ein Beispiel oder ändere das CSS. Der Browser zeigt, was er daraus gemacht hat: den CSSOM-Baum, verworfene Teile und die
          Farbe jedes Elements. Daneben steht die eigene Auflösung mit <code>&amp;</code> → <code>:is()</code> und der Sass-Stil.
        </p>
      }
      onReset={() => {
        setSample(START);
        setCssMap(Object.fromEntries(SAMPLE_KEYS.map((k) => [k, SAMPLES[k].css])) as Record<SampleKey, string>);
      }}
      controls={
        <>
          <Select label="Beispiel" value={sample} options={SAMPLE_KEYS.map((k) => ({ value: k, label: SAMPLES[k].label }))} onChange={setSample} />
          <div className="pg-field">
            <label htmlFor={editorId} className="pg-field-head">
              Verschachteltes CSS (änderbar)
            </label>
            <textarea
              id={editorId}
              className="nst-editor"
              value={userCss}
              rows={Math.min(18, Math.max(8, userCss.split('\n').length + 1))}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-describedby={notes.length ? `${editorId}-notes` : undefined}
              onChange={(e) => setCssMap((p) => ({ ...p, [sample]: e.target.value }))}
            />
            {notes.length > 0 && (
              <p id={`${editorId}-notes`} className="nst-notes">
                {notes.join(' ')}
              </p>
            )}
            {edited && (
              <button type="button" className="btn btn-ghost nst-restore" onClick={() => setCssMap((p) => ({ ...p, [sample]: s.css }))}>
                Beispiel wiederherstellen
              </button>
            )}
          </div>
        </>
      }
      preview={<LivePreview title="Vorschau: CSS Nesting" html={s.html} css={css} minHeight={150} onRender={onRender} />}
      aside={
        <div className="pg-diagram nst-panels">
          <WinnerTable m={m} />
          <div>
            <h4 className="nst-h">CSSOM-Baum, wie der Browser ihn führt</h4>
            {m ? m.om.length ? <OmTree nodes={m.om} /> : <p className="nst-muted">Das Stylesheet ist leer.</p> : <p className="nst-muted">Wird gemessen …</p>}
          </div>
          <div>
            <h4 className="nst-h">Verworfen</h4>
            {m ? (
              m.dropped.length ? (
                <ul className="nst-dropped">
                  {m.dropped.map((d, i) => (
                    <li key={i}>
                      <code>{d.what}</code>
                      <span className="nst-reason">{d.reason}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="nst-muted">Nichts: Alles aus dem Quelltext steht im CSSOM.</p>
              )
            ) : (
              <p className="nst-muted">Wird gemessen …</p>
            )}
          </div>
        </div>
      }
      computed={computed}
      result={
        <>
          {edited ? (
            <p>
              Eigenes CSS. Die Elemente der Vorschau bleiben die des Beispiels. Die Tabelle vergleicht deine Regeln mit dem, was der Browser
              misst.
            </p>
          ) : (
            s.explain
          )}
          {m && mismatches > 0 && (
            <p className="nst-warn">
              Abweichung: Die eigene Vorhersage passt bei {mismatches} Element{mismatches === 1 ? '' : 'en'} nicht zur gemessenen Farbe. Die
              Vorhersage ist vereinfacht (nur <code>color</code>, keine Inline-Styles, kein <code>@scope</code>, vereinfachte Vererbung).
            </p>
          )}
          {m && m.dropped.length > 0 && (
            <p>
              {m.dropped.length} Teil{m.dropped.length === 1 ? '' : 'e'} hat der Browser verworfen. Eine ungültige verschachtelte Regel
              fällt samt Inhalt weg, die Elternregel bleibt.
            </p>
          )}
        </>
      }
      code={[
        { lang: 'css', code: css, label: 'Aktuelles CSS (so in der Vorschau)' },
        { lang: 'html', code: s.html },
        { lang: 'css', code: sass, label: 'Sass-Stil (eigene vereinfachte Umformung)' },
      ]}
      note={
        <>
          Gemessen in deinem Browser: der CSSOM-Baum (<code>sheet.cssRules</code>, <code>selectorText</code>,{' '}
          <code>CSSNestedDeclarations</code>) und die Farben (<code>getComputedStyle</code> im iframe). Die Auflösung von <code>&amp;</code>,
          die Spezifität und die Vorhersage rechnet diese Seite selbst, vereinfacht: nur <code>color</code>, Layer, <code>!important</code>,{' '}
          <code>@media</code>, <code>@supports</code> und einfache <code>@container</code>-Bedingungen. Der Sass-Stil ist eine eigene
          Umformung, kein Sass-Compiler. Mehr zu Sass in <Link href="/css/sass-oder-css/">Sass oder modernes CSS?</Link>
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ Darstellung */

function ColorName({ rgb }: { rgb: string | null }) {
  if (!rgb) return <span className="nst-muted">nicht vergleichbar</span>;
  const named = RGB_NAMES.get(rgb);
  return (
    <span className="nst-color">
      <span className="nst-dot" style={{ background: rgb }} aria-hidden="true" />
      {named ? named.name : rgb}
    </span>
  );
}

const STATUS: Record<Status, { text: string; cls: string }> = {
  ok: { text: 'stimmt', cls: 'nst-ok' },
  inherit: { text: 'stimmt (geerbt)', cls: 'nst-ok' },
  mismatch: { text: 'Abweichung', cls: 'nst-bad' },
  unknown: { text: 'nicht ausgewertet', cls: 'nst-muted' },
};

function WinRule({ w }: { w: Win }) {
  return (
    <>
      <code className="nst-sel">{w.sel}</code> <span className="nst-spec">{fmtSpec(w.spec)}</span>
      {w.layer.length > 0 && <span className="nst-tag">@layer {w.layer.join('.')}</span>}
      {w.nested && <span className="nst-tag">Nested Declarations</span>}
      {w.important && <span className="nst-tag">!important</span>}
    </>
  );
}

function WinnerTable({ m }: { m: Measured | null }) {
  return (
    <div className="nst-table-wrap" tabIndex={0} role="region" aria-label="Tabelle: Wer gewinnt bei color?">
      <table className="nst-table">
        <caption>Wer gewinnt bei color? Gemessen und selbst berechnet</caption>
        <thead>
          <tr>
            <th scope="col">Element</th>
            <th scope="col">Gemessen</th>
            <th scope="col">Eigene Auflösung (nativ)</th>
            <th scope="col">Sass-Stil</th>
          </tr>
        </thead>
        <tbody>
          {m ? (
            m.targets.map((t) => (
              <tr key={t.key} className={t.status === 'mismatch' ? 'is-mismatch' : undefined}>
                <th scope="row">
                  <code>{t.key}</code>
                </th>
                <td>
                  <ColorName rgb={t.measured} />
                </td>
                <td>
                  {t.native ? (
                    <>
                      <WinRule w={t.native} />
                      <br />→ <ColorName rgb={t.nativeValue} />
                    </>
                  ) : (
                    <span className="nst-muted">keine Regel, erbt</span>
                  )}
                  <br />
                  <span className={STATUS[t.status].cls}>{STATUS[t.status].text}</span>
                </td>
                <td>
                  {t.sassUnknown ? (
                    <span className="nst-muted">nicht ausgewertet</span>
                  ) : t.sass ? (
                    <>
                      <WinRule w={t.sass} />
                      <br />→ <ColorName rgb={t.sassValue} />
                    </>
                  ) : (
                    <span className="nst-muted">keine Regel, erbt</span>
                  )}
                  <br />
                  {t.sassDiff ? <span className="nst-bad">anders als nativ</span> : <span className="nst-muted">gleiche Farbe</span>}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={4}>Wird gemessen …</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

const TYPE_SHORT: Record<string, string> = {
  CSSStyleRule: 'CSSStyleRule',
  CSSNestedDeclarations: 'CSSNestedDeclarations',
  CSSMediaRule: 'CSSMediaRule',
  CSSSupportsRule: 'CSSSupportsRule',
  CSSContainerRule: 'CSSContainerRule',
  CSSLayerBlockRule: 'CSSLayerBlockRule',
  CSSLayerStatementRule: 'CSSLayerStatementRule',
  CSSScopeRule: 'CSSScopeRule',
  CSSStartingStyleRule: 'CSSStartingStyleRule',
};

function OmTree({ nodes }: { nodes: OmView[] }) {
  return (
    <ul className="nst-tree">
      {nodes.map((n, i) => (
        <li key={i}>
          <div className="nst-node">
            <span className="nst-type">{TYPE_SHORT[n.type] ?? n.type}</span>
            {n.head && <code className="nst-head">{n.head}</code>}
            {n.decls.length > 0 && (
              <code className="nst-decls">
                {'{ '}
                {n.decls.join('; ')}
                {' }'}
              </code>
            )}
            {n.type === 'CSSStyleRule' && n.decls.length === 0 && <span className="nst-muted"> (keine eigenen Deklarationen)</span>}
            {n.own && (
              <div className="nst-own">
                {!n.own.same && (
                  <span className="nst-bad">
                    Eigene explizite Form <code>{n.own.explicit}</code> weicht von der Serialisierung ab.{' '}
                  </span>
                )}
                {n.own.scoped ? (
                  <span className="nst-muted">
                    In <code>@scope</code>: keine eigene Auflösung. Laut Spezifikation wirkt <code>&amp;</code> dort wie{' '}
                    <code>:where(:scope)</code>.
                  </span>
                ) : (
                  <span className="nst-muted">aufgelöst: </span>
                )}
                {n.own.resolved.map((r, j) => (
                  <span key={j}>
                    {j > 0 && ', '}
                    <code className="nst-sel">{r}</code> <span className="nst-spec">{n.own!.specs[j]}</span>
                  </span>
                ))}
              </div>
            )}
            {n.appliesTo && (
              <div className="nst-own">
                <span className="nst-muted">gilt für dieselben Elemente wie </span>
                <code className="nst-sel">{n.appliesTo}</code>
                <span className="nst-muted">, mit derselben Spezifität</span>
              </div>
            )}
          </div>
          {n.children.length > 0 && <OmTree nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}
