'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/schrift.css';

// Schrift-Messer (css/schrift): Ein Textblock mit Kind-Element in der Vorschau. Die Seite rechnet selbst aus,
// welche Werte für font-weight, font-size und line-height herauskommen müssten (Tabelle für bolder/lighter
// aus CSS Fonts 4 §2.2.1, Vererbung des berechneten Werts), und misst dann im iframe nach:
// getComputedStyle, Range-Rechtecke der Zeilen, getBoundingClientRect, Canvas-TextMetrics und document.fonts.
// Welche Schrift wirklich gerendert wurde, verrät keine API: Das schätzt die Seite per Breitenvergleich (Heuristik).

type StackId = 'system' | 'mont' | 'mont400' | 'duo' | 'missing' | 'mono';
type LhMode = 'normal' | 'number' | 'em' | 'percent' | 'px';
type ChildKind = 'block' | 'inline';
type ChildWeight = 'inherit' | 'bolder' | 'lighter' | '700';
type FStyle = 'normal' | 'italic' | 'oblique';
type ChildScale = '0.75' | '1.5' | '2';
type PresetId = 'start' | 'em' | 'zahl' | 'normal' | 'emoji' | 'gewicht' | 'synth' | 'kurzform' | 'trim' | 'fehlt' | 'eigene';

interface State {
  preset: PresetId;
  stack: StackId;
  weight: number;
  style: FStyle;
  size: number;
  lhMode: LhMode;
  lhNum: number;
  lhPct: number;
  lhPx: number;
  childKind: ChildKind;
  childScale: ChildScale;
  childWeight: ChildWeight;
  fallbackChars: boolean;
  trim: boolean;
  shorthand: boolean;
  noSynth: boolean;
}

interface StackDef {
  label: string;
  css: string;
  /** Einträge der Liste, in Reihenfolge */
  items: string[];
}

const STACKS: Record<StackId, StackDef> = {
  system: { label: 'system-ui, sans-serif', css: 'system-ui, sans-serif', items: ['system-ui', 'sans-serif'] },
  mont: {
    label: 'Webfont Montserrat (100–900, mit Kursiv)',
    css: '"Montserrat Demo", system-ui, sans-serif',
    items: ['"Montserrat Demo"', 'system-ui', 'sans-serif'],
  },
  mont400: {
    label: 'Webfont Montserrat, nur Gewicht 400, ohne Kursiv',
    css: '"Montserrat 400", system-ui, sans-serif',
    items: ['"Montserrat 400"', 'system-ui', 'sans-serif'],
  },
  duo: { label: 'Testfamilie mit nur 300 und 600', css: '"Gewichtstest", sans-serif', items: ['"Gewichtstest"', 'sans-serif'] },
  missing: {
    label: 'Fehlende Schrift zuerst, dann Georgia',
    css: '"Gibt es nicht", Georgia, "Times New Roman", serif',
    items: ['"Gibt es nicht"', 'Georgia', '"Times New Roman"', 'serif'],
  },
  mono: {
    label: 'ui-monospace, Consolas, monospace',
    css: 'ui-monospace, "SF Mono", Consolas, "Liberation Mono", monospace',
    items: ['ui-monospace', '"SF Mono"', 'Consolas', '"Liberation Mono"', 'monospace'],
  },
};

const BASE: Omit<State, 'preset'> = {
  stack: 'system',
  weight: 400,
  style: 'normal',
  size: 18,
  lhMode: 'number',
  lhNum: 1.5,
  lhPct: 150,
  lhPx: 27,
  childKind: 'block',
  childScale: '2',
  childWeight: 'inherit',
  fallbackChars: false,
  trim: false,
  shorthand: false,
  noSynth: false,
};

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'start', label: 'Start: line-height 1.5 (Zahl)', patch: {} },
  { value: 'em', label: 'Vererbungsfalle: line-height 1.5em', patch: { lhMode: 'em' } },
  { value: 'zahl', label: 'Inline-Kind mit 2em, line-height als px', patch: { lhMode: 'px', childKind: 'inline' } },
  { value: 'normal', label: 'line-height: normal mit Webfont', patch: { lhMode: 'normal', stack: 'mont' } },
  { value: 'emoji', label: 'normal und Emoji/Kanji (Fallback je Zeichen)', patch: { lhMode: 'normal', stack: 'missing', fallbackChars: true } },
  { value: 'gewicht', label: 'Testfamilie 300/600, Gewicht 500, Kind bolder', patch: { stack: 'duo', weight: 500, childWeight: 'bolder' } },
  { value: 'synth', label: 'Synthetisch: Montserrat 400 in fett und kursiv', patch: { stack: 'mont400', weight: 700, style: 'italic' } },
  { value: 'kurzform', label: 'Kurzform font nach den Einzelwerten', patch: { weight: 700, style: 'italic', shorthand: true } },
  { value: 'trim', label: 'text-box: trim-both cap alphabetic', patch: { lhMode: 'number', lhNum: 2, trim: true } },
  { value: 'fehlt', label: 'Fehlende Schrift: Fallback in der Liste', patch: { stack: 'missing' } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'start', ...BASE };

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const FONT_URL = `${BASE_PATH}/demos/schrift`;

/** Feste @font-face-Regeln (selbst geschrieben, keine Eingabe). Dateien aus @fontsource-variable, Lizenz OFL 1.1. */
const FONT_FACES = `@font-face{font-family:"Montserrat Demo";src:url("${FONT_URL}/montserrat-latin-wght-normal.woff2") format("woff2");font-weight:100 900;font-style:normal}
@font-face{font-family:"Montserrat Demo";src:url("${FONT_URL}/montserrat-latin-wght-italic.woff2") format("woff2");font-weight:100 900;font-style:italic}
@font-face{font-family:"Montserrat 400";src:url("${FONT_URL}/montserrat-latin-wght-normal.woff2") format("woff2");font-weight:400;font-style:normal}
@font-face{font-family:"Schibsted Demo";src:url("${FONT_URL}/schibsted-grotesk-latin-wght-normal.woff2") format("woff2");font-weight:100 900;font-style:normal}
@font-face{font-family:"Gewichtstest";src:url("${FONT_URL}/montserrat-latin-wght-normal.woff2") format("woff2");font-weight:300}
@font-face{font-family:"Gewichtstest";src:url("${FONT_URL}/schibsted-grotesk-latin-wght-normal.woff2") format("woff2");font-weight:600}`;

/** Fonts, die vor dem Messen geladen werden (document.fonts.load im iframe) */
const PRELOAD = ['16px "Montserrat Demo"', 'italic 16px "Montserrat Demo"', '16px "Montserrat 400"', '16px "Schibsted Demo"', '300 16px "Gewichtstest"', '600 16px "Gewichtstest"'];

/** Schriften für die Tabelle „line-height: normal je Schrift“ */
const NORMAL_FAMS = ['system-ui', 'sans-serif', 'serif', 'monospace', 'Georgia', '"Montserrat Demo"', '"Schibsted Demo"'];

const WEIGHT_STEPS = [100, 200, 300, 350, 400, 450, 500, 550, 600, 700, 800, 900];
const DUO_FACES = [300, 600];
const PROBE = 'Hamburgefonstiv Schrift 0123';
const TOL = 0.05;

const FALLBACK_CHARS = ' Emoji \u{1F600} und Kanji 漢字.';

const fmt = (n: number, d = 2) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const px = (n: number, d = 2) => `${fmt(n, d)}px`;
const cssNum = (n: number) => String(Number(n.toFixed(4)));
const unq = (s: string) => s.replace(/"/g, '');

/* ---------- Rechnung (eigene Erwartung) ---------- */

/** CSS Fonts 4 §2.2.1: Tabelle für bolder */
function bolder(w: number) {
  if (w < 350) return 400;
  if (w < 550) return 700;
  if (w < 900) return 900;
  return w;
}
/** CSS Fonts 4 §2.2.1: Tabelle für lighter */
function lighter(w: number) {
  if (w < 100) return w;
  if (w < 550) return 100;
  if (w < 750) return 400;
  return 700;
}

/** CSS Fonts 4 §5.2: Welche Face wird für ein fehlendes Gewicht gewählt? */
function pickWeight(desired: number, faces: number[]) {
  if (faces.includes(desired)) return desired;
  const asc = (a: number[]) => [...a].sort((x, y) => x - y);
  const desc = (a: number[]) => [...a].sort((x, y) => y - x);
  if (desired >= 400 && desired <= 500) {
    return asc(faces.filter((f) => f >= desired && f <= 500))[0] ?? desc(faces.filter((f) => f < desired))[0] ?? asc(faces.filter((f) => f > 500))[0];
  }
  if (desired < 400) return desc(faces.filter((f) => f <= desired))[0] ?? asc(faces.filter((f) => f > desired))[0];
  return asc(faces.filter((f) => f >= desired))[0] ?? desc(faces.filter((f) => f < desired))[0];
}

function lhValueCss(s: State) {
  switch (s.lhMode) {
    case 'normal':
      return 'normal';
    case 'number':
      return cssNum(s.lhNum);
    case 'em':
      return `${cssNum(s.lhNum)}em`;
    case 'percent':
      return `${s.lhPct}%`;
    case 'px':
      return `${s.lhPx}px`;
  }
}

interface Expect {
  weight: number;
  style: string;
  size: number;
  /** null = normal */
  lh: number | null;
  childWeight: number;
  childSize: number;
  childLh: number | null;
}

function expectFor(s: State): Expect {
  const weight = s.shorthand ? 400 : s.weight;
  const style = s.shorthand ? 'normal' : s.style;
  const size = s.size;
  const childSize = size * Number(s.childScale);
  const childWeight =
    s.childWeight === 'inherit' ? weight : s.childWeight === '700' ? 700 : s.childWeight === 'bolder' ? bolder(weight) : lighter(weight);
  let lh: number | null = null;
  let childLh: number | null = null;
  if (!s.shorthand) {
    if (s.lhMode === 'number') {
      lh = s.lhNum * size;
      childLh = s.lhNum * childSize; // die Zahl wird vererbt
    } else if (s.lhMode === 'em') {
      lh = s.lhNum * size;
      childLh = lh; // die fertige Länge wird vererbt
    } else if (s.lhMode === 'percent') {
      lh = (s.lhPct / 100) * size;
      childLh = lh;
    } else if (s.lhMode === 'px') {
      lh = s.lhPx;
      childLh = lh;
    }
  }
  return { weight, style, size, lh, childWeight, childSize, childLh };
}

/* ---------- Messung ---------- */

interface LineInfo {
  lines: number;
  height: number;
  /** Höhe eines Range-Rechtecks (Inhaltsbereich der Schrift) */
  content: number;
  /** Abstände der Oberkanten aufeinanderfolgender Zeilen */
  pitches: number[];
}

interface StackEntry {
  name: string;
  found: boolean;
}

interface Meas {
  key: string;
  parent: { family: string; weight: string; style: string; size: string; lh: string; synth: string };
  child: { weight: string; size: string; lh: string };
  absatz: LineInfo;
  kind: LineInfo | null;
  /** Inline-Kind: Höhe seines Inhaltsbereichs (Hintergrund) */
  kindContent: number;
  canvasAD: number;
  stack: StackEntry[];
  winner: string | null;
  widthStack: number;
  widthWinner: number;
  italicRatio: number | null;
  synthInk: number | null;
  untrimmed: number | null;
  trimSupported: boolean;
  normals: { fam: string; ratio: number; ad: number }[];
  duo: { w: number; face: number | null }[];
  faces: { family: string; weight: string; style: string; status: string }[];
  checkStack: boolean;
  checkMissing: boolean;
  fontsStatus: string;
}

function lineInfo(doc: Document, el: Element, onlyOwnText: boolean): LineInfo {
  const rects: DOMRect[] = [];
  const nodes = onlyOwnText ? Array.from(el.childNodes).filter((n) => n.nodeType === 3) : [el];
  for (const n of nodes) {
    const r = doc.createRange();
    r.selectNodeContents(n);
    for (const rect of Array.from(r.getClientRects())) if (rect.width > 0.5) rects.push(rect);
  }
  // Zeilen über die Oberkante gruppieren (gleiche Schrift → gleiche Oberkante je Zeile)
  const tops: number[] = [];
  let content = 0;
  for (const rect of rects.sort((a, b) => a.top - b.top)) {
    if (!tops.some((t) => Math.abs(t - rect.top) < 1)) tops.push(rect.top);
    content = Math.max(content, rect.height);
  }
  const pitches = tops.slice(1).map((t, i) => t - tops[i]);
  return { lines: tops.length, height: el.getBoundingClientRect().height, content, pitches };
}

function measure(doc: Document, s: State, key: string): Meas | null {
  const win = doc.defaultView;
  const text = doc.querySelector('.sft-text');
  const absatz = doc.querySelector('.sft-absatz');
  const kind = doc.querySelector('.sft-kind');
  if (!win || !text || !absatz || !kind) return null;
  const cs = win.getComputedStyle(absatz);
  const ck = win.getComputedStyle(kind);
  const stack = STACKS[s.stack];

  // Mess-Container für Breitenvergleiche (wird sofort wieder entfernt)
  const probe = doc.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;line-height:normal';
  doc.body.appendChild(probe);
  const width = (font: string) => {
    const sp = doc.createElement('span');
    sp.style.font = font;
    sp.textContent = PROBE;
    probe.appendChild(sp);
    return sp.getBoundingClientRect().width;
  };
  // Heuristik: Ein Eintrag gilt als vorhanden, wenn er die Breite gegenüber monospace ODER serif ändert
  const baseMono = width('400 40px monospace');
  const baseSerif = width('400 40px serif');
  const entries: StackEntry[] = stack.items.map((name) => ({
    name,
    found: Math.abs(width(`400 40px ${name}, monospace`) - baseMono) > 0.01 || Math.abs(width(`400 40px ${name}, serif`) - baseSerif) > 0.01,
  }));
  const win1 = entries.find((e) => e.found) ?? null;
  const fontOf = (fam: string) => `${cs.fontStyle} ${cs.fontWeight} 40px ${fam}`;
  const widthStack = width(fontOf(stack.css));
  const widthWinner = win1 ? width(fontOf(win1.name)) : 0;
  const italicRatio = s.style !== 'normal' && !s.shorthand ? width(fontOf(stack.css)) / width(`normal ${cs.fontWeight} 40px ${stack.css}`) : null;

  // line-height: normal je Schrift (bei 100px gemessen)
  const normals = NORMAL_FAMS.map((fam) => {
    const d = doc.createElement('div');
    d.style.cssText = `font:400 100px/normal ${fam};white-space:nowrap`;
    d.textContent = 'Hx';
    probe.appendChild(d);
    return { fam, ratio: d.getBoundingClientRect().height / 100, ad: 0 };
  });

  // Gewichtssuche in der Testfamilie: Breite gegen die beiden Referenz-Schriften
  const ref300 = width('300 40px "Montserrat Demo"');
  const ref600 = width('600 40px "Schibsted Demo"');
  const duo = WEIGHT_STEPS.map((w) => {
    const b = width(`${w} 40px "Gewichtstest"`);
    const face = Math.abs(b - ref300) < 0.05 ? 300 : Math.abs(b - ref600) < 0.05 ? 600 : null;
    return { w, face };
  });
  probe.remove();

  // Canvas im iframe: TextMetrics der ersten verfügbaren Schrift
  let canvasAD = 0;
  let synthInk: number | null = null;
  const cv = doc.createElement('canvas');
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${stack.css}`;
    const m = ctx.measureText('Hx');
    canvasAD = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    for (const n of normals) {
      ctx.font = `400 100px ${n.fam}`;
      const mm = ctx.measureText('Hx');
      n.ad = (mm.fontBoundingBoxAscent + mm.fontBoundingBoxDescent) / 100;
    }
    if (s.stack === 'mont400' && !s.shorthand) {
      // Tinte (Summe der Deckkraft) im Canvas: gewünschtes Gewicht gegen 400. Heuristik.
      cv.width = 640;
      cv.height = 80;
      const ink = (w: string) => {
        ctx.clearRect(0, 0, 640, 80);
        ctx.font = `normal ${w} 40px "Montserrat 400"`;
        ctx.fillStyle = '#000';
        ctx.fillText('Hamburgefonstiv', 4, 56);
        const d = ctx.getImageData(0, 0, 640, 80).data;
        let sum = 0;
        for (let i = 3; i < d.length; i += 4) sum += d[i];
        return sum;
      };
      const base = ink('400');
      synthInk = base > 0 ? ink(cs.fontWeight) / base : null;
    }
  }

  // text-box-trim: Höhe ohne Trimmen zum Vergleich (Stil kurz setzen und sofort zurücknehmen)
  const trimSupported = !!win.CSS?.supports?.('text-box-trim', 'trim-both');
  let untrimmed: number | null = null;
  const absEl = absatz as HTMLElement;
  if (s.trim) {
    absEl.style.setProperty('text-box', 'normal');
    untrimmed = absEl.getBoundingClientRect().height;
    absEl.removeAttribute('style');
  }

  const absInfo = lineInfo(doc, absatz, true);
  const kindInfo = s.childKind === 'block' ? lineInfo(doc, kind, false) : null;
  let kindContent = 0;
  if (s.childKind === 'inline') {
    const r = doc.createRange();
    r.selectNodeContents(kind);
    kindContent = Math.max(0, ...Array.from(r.getClientRects()).map((x) => x.height));
  }

  const faces: Meas['faces'] = [];
  doc.fonts.forEach((f) => faces.push({ family: unq(f.family), weight: f.weight, style: f.style, status: f.status }));

  return {
    key,
    parent: {
      family: cs.fontFamily,
      weight: cs.fontWeight,
      style: cs.fontStyle,
      size: cs.fontSize,
      lh: cs.lineHeight,
      synth: cs.getPropertyValue('font-synthesis-weight') || '–',
    },
    child: { weight: ck.fontWeight, size: ck.fontSize, lh: ck.lineHeight },
    absatz: absInfo,
    kind: kindInfo,
    kindContent,
    canvasAD,
    stack: entries,
    winner: win1?.name ?? null,
    widthStack,
    widthWinner,
    italicRatio,
    synthInk,
    untrimmed,
    trimSupported,
    normals,
    duo,
    faces,
    checkStack: doc.fonts.check(`${cs.fontSize} ${stack.css}`),
    checkMissing: doc.fonts.check('16px "Gibt es nicht"'),
    fontsStatus: doc.fonts.status,
  };
}

/* ---------- Komponente ---------- */

export default function FontMetricsPlayground() {
  const [s, setS] = useState<State>(START);
  const [meas, setMeas] = useState<Meas | null>(null);
  const docRef = useRef<Document | null>(null);
  const preloaded = useRef<Document | null>(null);

  const set = (patch: Partial<State>) => setS((p) => ({ ...p, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.patch ? { ...BASE, ...pr.patch, preset: id } : { ...p, preset: id }));
  };

  const stack = STACKS[s.stack];
  const lhCss = lhValueCss(s);
  const exp = expectFor(s);

  const mainRule = [
    `.sft-text {`,
    `  font-family: ${stack.css};`,
    `  font-weight: ${s.weight};`,
    `  font-style: ${s.style};`,
    `  font-size: ${s.size}px;`,
    `  line-height: ${lhCss};`,
    ...(s.noSynth ? ['  font-synthesis: none;'] : []),
    `}`,
    `.sft-kind {`,
    `  font-size: ${s.childScale}em;`,
    ...(s.childWeight !== 'inherit' ? [`  font-weight: ${s.childWeight};`] : []),
    `}`,
    ...(s.trim ? [`.sft-absatz {`, `  text-box: trim-both cap alphabetic;`, `}`] : []),
    ...(s.shorthand ? [`/* später im Stylesheet */`, `.sft-text {`, `  font: ${s.size}px ${stack.css};`, `}`] : []),
  ].join('\n');

  const visualCss = `body{padding:12px}
.sft-text{color:#1e1226}
.sft-absatz{margin:0;background:#f3eef7;box-shadow:0 0 0 1px #d9cbe2}
p.sft-kind{margin:14px 0 0;background:#fdf1df;box-shadow:0 0 0 1px #e5c99a}
span.sft-kind{background:rgba(253,213,150,.75)}`;
  const css = `${visualCss}\n${mainRule}`;

  const fb = s.fallbackChars ? FALLBACK_CHARS : '';
  const html =
    s.childKind === 'inline'
      ? `<div class="sft-text"><p class="sft-absatz">Der Browser sucht für jedes Zeichen eine Schrift, die es enthält.${fb} Hier steht ein <span class="sft-kind">Kind mit ${s.childScale}em</span> mitten in der Zeile. Aus den Schriften und line-height entstehen die Zeilenboxen.</p></div>`
      : `<div class="sft-text"><p class="sft-absatz">Der Browser sucht für jedes Zeichen eine Schrift, die es enthält.${fb} Aus den Schriften und line-height entstehen die Zeilenboxen, und ihre Höhe bestimmt den Abstand der Zeilen.</p><p class="sft-kind">Kind mit ${s.childScale}em, das über mehrere Zeilen läuft</p></div>`;
  const shownHtml =
    s.childKind === 'inline'
      ? `<div class="sft-text">\n  <p class="sft-absatz">… <span class="sft-kind">Kind</span> …</p>\n</div>`
      : `<div class="sft-text">\n  <p class="sft-absatz">…</p>\n  <p class="sft-kind">Kind …</p>\n</div>`;

  const key = css + html;

  const run = useCallback(
    (doc: Document) => {
      const m = measure(doc, s, key);
      if (m) setMeas(m);
    },
    [s, key],
  );
  const runRef = useRef(run);
  runRef.current = run;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    // Die @font-face-Regeln stehen in einem eigenen style-Element, das einmal pro Dokument eingefügt wird.
    // Stünden sie im CSS der Vorschau, entstünden bei jeder Änderung neue FontFace-Objekte, die neu laden.
    if (preloaded.current !== doc) {
      preloaded.current = doc;
      if (!doc.getElementById('sft-fonts')) {
        const st = doc.createElement('style');
        st.id = 'sft-fonts';
        st.textContent = FONT_FACES;
        doc.head.insertBefore(st, doc.getElementById('pg-css'));
      }
      Promise.all(PRELOAD.map((f) => doc.fonts.load(f).catch(() => [])))
        .then(() => doc.fonts.ready)
        .then(() => {
          if (docRef.current === doc) runRef.current(doc);
        });
    }
    runRef.current(doc);
    // Hat das Messen selbst Schriften angestoßen, nach dem Laden noch einmal messen
    if (doc.fonts.status === 'loading') {
      doc.fonts.ready.then(() => {
        if (docRef.current === doc) runRef.current(doc);
      });
    }
  }, []);

  // Nach jeder Änderung einmal nachmessen (falls LivePreview nicht neu rendert, z.B. bei gleichem Code)
  useEffect(() => {
    const doc = docRef.current;
    if (!doc) return;
    const t = window.setTimeout(() => runRef.current(doc), 60);
    return () => window.clearTimeout(t);
  }, [key]);

  const m = meas && meas.key === key ? meas : null;

  /* ---------- Vergleich Erwartung ↔ Messung ---------- */
  const issues: string[] = [];
  const computed: ComputedValue[] = [];
  if (m) {
    const num = (v: string) => parseFloat(v);
    const chk = (label: string, measured: string, expected: number | string | null, unit = 'px') => {
      const expStr = expected === null ? 'normal' : typeof expected === 'number' ? (unit ? px(expected) : String(expected)) : expected;
      let ok: boolean;
      if (expected === null) ok = measured === 'normal';
      else if (typeof expected === 'number') ok = Math.abs(num(measured) - expected) <= TOL;
      else ok = measured === expected;
      if (!ok) issues.push(`${label}: gemessen ${measured}, erwartet ${expStr}.`);
      return { ok, expStr };
    };
    const pw = chk('font-weight (Absatz)', m.parent.weight, exp.weight, '');
    const pst = chk('font-style (Absatz)', m.parent.style, exp.style);
    const ps = chk('font-size (Absatz)', m.parent.size, exp.size);
    const pl = chk('line-height (Absatz)', m.parent.lh, exp.lh);
    const kw = chk('font-weight (Kind)', m.child.weight, exp.childWeight, '');
    const ks = chk('font-size (Kind)', m.child.size, exp.childSize);
    const kl = chk('line-height (Kind)', m.child.lh, exp.childLh);
    const mark = (ok: boolean, e: string) => (ok ? `erwartet ${e} ✓` : `erwartet ${e}: weicht ab`);

    const fontFound = m.winner ? unq(m.winner) : 'keine';
    const widthOk = Math.abs(m.widthStack - m.widthWinner) < 0.05;
    if (m.winner && !widthOk)
      issues.push(`Die Breite des Textes passt nicht zu ${fontFound} allein (${px(m.widthStack)} statt ${px(m.widthWinner)}). Die Heuristik liegt hier daneben.`);

    computed.push(
      {
        label: 'Gerenderte Schrift (heuristisch)',
        value: fontFound,
        hint: `erster Eintrag der Liste, der die Textbreite verändert. ${widthOk ? 'Breite des Absatztexts = Breite mit dieser Schrift allein' : 'Breite passt nicht'}`,
      },
      { label: 'font-weight Absatz', value: m.parent.weight, hint: mark(pw.ok, pw.expStr) },
      { label: 'font-style Absatz', value: m.parent.style, hint: mark(pst.ok, pst.expStr) },
      { label: 'font-size Absatz', value: m.parent.size, hint: mark(ps.ok, ps.expStr) },
      { label: 'line-height Absatz', value: m.parent.lh, hint: `${mark(pl.ok, pl.expStr)}. getComputedStyle meldet px (used value), außer bei normal` },
      { label: 'font-size Kind', value: m.child.size, hint: mark(ks.ok, ks.expStr) },
      { label: 'font-weight Kind', value: m.child.weight, hint: mark(kw.ok, kw.expStr) },
      { label: 'line-height Kind', value: m.child.lh, hint: mark(kl.ok, kl.expStr) },
    );

    // Zeilenboxen des Absatzes
    const a = m.absatz;
    const avg = a.lines > 0 ? a.height / a.lines : 0;
    const uniform = !s.trim && s.childKind === 'block' && !s.fallbackChars && exp.lh !== null;
    if (uniform && Math.abs(avg - exp.lh!) > 0.1)
      issues.push(`Zeilenbox im Absatz: Höhe/Zeilen = ${px(avg)}, erwartet line-height ${px(exp.lh!)}.`);
    computed.push({
      label: 'Absatz: Zeilen und Höhe',
      value: `${a.lines} Zeilen, ${px(a.height)}`,
      hint: `getBoundingClientRect, Zeilen aus Range-Rechtecken. Höhe ÷ Zeilen = ${px(avg)}${uniform ? ` (erwartet ${px(exp.lh!)})` : ''}`,
    });
    computed.push({
      label: 'Abstand der Zeilen im Absatz',
      value: a.pitches.length ? a.pitches.map((p) => fmt(p)).join(' · ') + ' px' : '–',
      hint: 'Oberkanten aufeinanderfolgender Range-Rechtecke: Höhe der Zeilenbox, solange die Zeilen gleich gebaut sind',
    });
    const adOk = Math.abs(a.content - m.canvasAD) <= 1;
    if (!adOk) issues.push(`Inhaltsbereich: Range-Rechteck ${px(a.content)}, Canvas-Ascent + Descent ${px(m.canvasAD)}.`);
    computed.push({
      label: 'Inhaltsbereich A + D',
      value: px(a.content),
      hint: `Höhe eines Range-Rechtecks. Canvas fontBoundingBoxAscent + Descent: ${px(m.canvasAD)}${adOk ? ' ✓' : ' (weicht ab)'}`,
    });
    if (exp.lh !== null) {
      const hl = (exp.lh - a.content) / 2;
      computed.push({
        label: 'Half-Leading',
        value: px(hl),
        hint: `(line-height − Inhaltsbereich) ÷ 2, aus den Messwerten berechnet${hl < 0 ? '. Negativ: Glyphen ragen aus der Zeilenbox' : ''}`,
      });
    }
    if (m.kind) {
      const k = m.kind;
      const kavg = k.lines > 0 ? k.height / k.lines : 0;
      if (exp.childLh !== null && Math.abs(kavg - exp.childLh) > 0.1)
        issues.push(`Zeilenbox im Kind: Höhe/Zeilen = ${px(kavg)}, erwartet ${px(exp.childLh)}.`);
      computed.push({
        label: 'Kind: Zeilenbox und Inhaltsbereich',
        value: `${px(kavg)} / ${px(k.content)}`,
        hint: `${k.lines} Zeilen. ${k.content > kavg + 0.5 ? 'Inhaltsbereich größer als die Zeilenbox: Zeilen überlappen' : 'Inhaltsbereich passt in die Zeilenbox'}`,
      });
    } else {
      computed.push({
        label: 'Inline-Kind: Inhaltsbereich',
        value: px(m.kindContent),
        hint: 'Höhe seines Range-Rechtecks = die farbige Fläche. Die Zeilenbox um das Kind siehst du oben am Zeilenabstand',
      });
    }
    if (s.trim) {
      computed.push({
        label: 'text-box-trim',
        value: m.trimSupported ? `${px(m.untrimmed ?? 0)} → ${px(a.height)}` : 'nicht unterstützt',
        hint: m.trimSupported ? 'Höhe des Absatzes ohne und mit Trimmen' : 'CSS.supports() im iframe meldet false',
      });
    }
    if (m.italicRatio !== null) {
      const same = Math.abs(m.italicRatio - 1) < 0.0005;
      computed.push({
        label: `Breite ${s.style} ÷ normal (heuristisch)`,
        value: fmt(m.italicRatio, 4),
        hint: same
          ? 'Gleiche Breite: keine eigene Kursiv-Face. Schräg gestellt (synthetisch), wenn font-synthesis es erlaubt'
          : 'Breite ändert sich: eine eigene Kursiv-Face mit anderen Glyphen',
      });
    }
    if (m.synthInk !== null) {
      computed.push({
        label: `Tinte ${m.parent.weight} ÷ 400 im Canvas (heuristisch)`,
        value: fmt(m.synthInk, 2),
        hint: m.synthInk > 1.1 ? 'Mehr Tinte bei gleicher Face: synthetisch fett. Canvas kennt font-synthesis nicht' : 'Keine zusätzliche Tinte',
      });
    }
  }

  return (
    <Playground
      title="Schrift-Messer: Familie, Gewicht, Größe und Zeilenhöhe"
      task={
        <p>
          Wähl eine Schriftliste, ein Gewicht und eine <code>line-height</code>. Die Seite rechnet aus, was der Browser berechnen müsste,
          und misst in der Vorschau nach: <code>getComputedStyle</code> für Absatz und Kind, Zeilen über Range-Rechtecke, den
          Inhaltsbereich mit Canvas-<code>measureText</code>. Starte mit „Vererbungsfalle“ und vergleich die line-height des Kinds mit
          „Start“.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Beispiel" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Select
            label="font-family"
            value={s.stack}
            options={(Object.keys(STACKS) as StackId[]).map((id) => ({ value: id, label: STACKS[id].label }))}
            onChange={(v) => set({ stack: v })}
          />
          <Slider label="font-weight" value={s.weight} min={100} max={900} step={50} onChange={(v) => set({ weight: v })} />
          <Segmented
            label="font-style"
            value={s.style}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'italic', label: 'italic' },
              { value: 'oblique', label: 'oblique' },
            ]}
            onChange={(v) => set({ style: v })}
          />
          <Slider label="font-size" value={s.size} min={12} max={32} unit="px" onChange={(v) => set({ size: v })} />
          <Select
            label="line-height als"
            value={s.lhMode}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'number', label: 'Zahl ohne Einheit' },
              { value: 'em', label: 'em' },
              { value: 'percent', label: '%' },
              { value: 'px', label: 'px' },
            ]}
            onChange={(v) => set({ lhMode: v })}
          />
          {(s.lhMode === 'number' || s.lhMode === 'em') && (
            <Slider
              label={`line-height (${s.lhMode === 'em' ? 'em' : 'Zahl'})`}
              value={s.lhNum}
              min={0.8}
              max={2.5}
              step={0.05}
              unit={s.lhMode === 'em' ? 'em' : ''}
              onChange={(v) => set({ lhNum: v })}
            />
          )}
          {s.lhMode === 'percent' && <Slider label="line-height (%)" value={s.lhPct} min={80} max={250} step={5} unit="%" onChange={(v) => set({ lhPct: v })} />}
          {s.lhMode === 'px' && <Slider label="line-height (px)" value={s.lhPx} min={10} max={60} unit="px" onChange={(v) => set({ lhPx: v })} />}
          <Segmented
            label="Kind-Element"
            value={s.childKind}
            options={[
              { value: 'block', label: 'Block' },
              { value: 'inline', label: 'Inline' },
            ]}
            onChange={(v) => set({ childKind: v })}
          />
          <Segmented
            label="font-size des Kinds"
            value={s.childScale}
            options={[
              { value: '0.75', label: '0.75em' },
              { value: '1.5', label: '1.5em' },
              { value: '2', label: '2em' },
            ]}
            onChange={(v) => set({ childScale: v })}
          />
          <Select
            label="font-weight des Kinds"
            value={s.childWeight}
            options={[
              { value: 'inherit', label: 'nicht gesetzt (erbt)' },
              { value: 'bolder', label: 'bolder' },
              { value: 'lighter', label: 'lighter' },
              { value: '700', label: '700' },
            ]}
            onChange={(v) => set({ childWeight: v })}
          />
          <Toggle label="Emoji und Kanji im Absatz" hint="Zeichen, die erst eine Fallback-Schrift hat" checked={s.fallbackChars} onChange={(v) => set({ fallbackChars: v })} />
          <Toggle label="font-synthesis: none" checked={s.noSynth} onChange={(v) => set({ noSynth: v })} />
          <Toggle label="text-box: trim-both cap alphabetic" hint="auf dem Absatz" checked={s.trim} onChange={(v) => set({ trim: v })} />
          <Toggle label="Kurzform font danach" hint="setzt Größe und Familie, sonst nichts" checked={s.shorthand} onChange={(v) => set({ shorthand: v })} />
        </>
      }
      preview={<LivePreview title="Vorschau: Absatz mit Kind-Element" html={html} css={css} minHeight={180} onRender={onRender} />}
      aside={<Aside m={m} s={s} />}
      computed={computed}
      result={m ? <Explain s={s} m={m} exp={exp} issues={issues} /> : <p>Messung läuft …</p>}
      code={[
        { lang: 'css', code: mainRule },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Gemessen in der Vorschau: <code>getComputedStyle</code> des iframes, <code>getBoundingClientRect</code>, Range-Rechtecke,
          Canvas-<code>measureText</code> und <code>document.fonts</code>. Berechnet: die Erwartung aus der Tabelle für{' '}
          <code>bolder</code>/<code>lighter</code> und den Vererbungsregeln. <strong>Heuristisch</strong> sind: welche Schrift
          gerendert wurde (Breitenvergleich), ob eine Kursiv-Face existiert (Breite) und synthetisches Fett (Tinte im Canvas). Die
          Webfonts sind Montserrat und Schibsted Grotesk (SIL Open Font License 1.1), lokal von dieser Seite geladen. Ihre <code>@font-face</code>-Regeln stehen in einem eigenen
          Stylesheet der Vorschau und fehlen im angezeigten Code. Die
          „Testfamilie“ ist absichtlich aus zwei verschiedenen Schriften gebaut, damit die Breite verrät, welche Face gewählt wurde.
          Mehr zu <code>em</code> und <code>rem</code> in <Link href="/css/einheiten/">CSS-Einheiten</Link>.
        </>
      }
    />
  );
}

/* ---------- Tabellen unter der Vorschau ---------- */

function Aside({ m, s }: { m: Meas | null; s: State }) {
  if (!m) return <div className="pg-diagram sft-wait">Messung läuft …</div>;
  const duoBad = m.duo.filter((d) => d.face !== pickWeight(d.w, DUO_FACES));
  return (
    <div className="pg-diagram sft-aside">
      <p className="sft-flow">
        <strong>Schriftliste (heuristisch):</strong>{' '}
        {m.stack.map((e, i) => (
          <span key={e.name}>
            {i > 0 && ' → '}
            <code className={e.name === m.winner ? 'sft-win' : e.found ? undefined : 'sft-miss'}>{unq(e.name)}</code>{' '}
            {e.name === m.winner ? '(genommen)' : e.found ? '(vorhanden)' : '(nicht gefunden)'}
          </span>
        ))}
        . <code>document.fonts.check()</code> für diese Liste: <code>{String(m.checkStack)}</code>, für{' '}
        <code>&quot;Gibt es nicht&quot;</code>: <code>{String(m.checkMissing)}</code>.
      </p>

      <div className="sft-table-wrap" tabIndex={0} role="region" aria-label="line-height normal je Schrift, waagerecht scrollbar">
        <table className="sft-table">
          <caption>line-height: normal je Schrift, gemessen bei 100px auf diesem Gerät</caption>
          <thead>
            <tr>
              <th scope="col">Schrift</th>
              <th scope="col">normal ÷ font-size</th>
              <th scope="col">Ascent + Descent (Canvas)</th>
            </tr>
          </thead>
          <tbody>
            {m.normals.map((n) => (
              <tr key={n.fam}>
                <th scope="row">
                  <code>{unq(n.fam)}</code>
                </th>
                <td className="sft-num">{fmt(n.ratio, 3)}</td>
                <td className="sft-num">{fmt(n.ad, 3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="sft-table-wrap" tabIndex={0} role="region" aria-label="Gewichtssuche in der Testfamilie, waagerecht scrollbar">
        <table className="sft-table">
          <caption>Testfamilie mit Faces 300 und 600: welche Face nimmt der Browser?</caption>
          <thead>
            <tr>
              <th scope="col">font-weight</th>
              <th scope="col">erwartet (CSS Fonts 4 §5.2)</th>
              <th scope="col">gemessen (Breite)</th>
            </tr>
          </thead>
          <tbody>
            {m.duo.map((d) => {
              const e = pickWeight(d.w, DUO_FACES);
              const bad = d.face !== e;
              const cur = s.stack === 'duo' && !s.shorthand && d.w === s.weight;
              return (
                <tr key={d.w} className={cur ? 'sft-cur' : undefined}>
                  <th scope="row">
                    {d.w}
                    {cur ? ' (Absatz)' : ''}
                  </th>
                  <td className="sft-num">{e}</td>
                  <td className={bad ? 'sft-num sft-bad' : 'sft-num'}>{d.face ?? 'unklar'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {duoBad.length > 0 ? (
        <p className="sft-warn" role="status">
          Bei {duoBad.map((d) => d.w).join(', ')} weicht die gemessene Face von der Erwartung ab. Laden die Webfonts noch (Status{' '}
          <code>{m.fontsStatus}</code>)?
        </p>
      ) : (
        <p className="sft-ok">Alle {m.duo.length} Gewichte landen auf der Face, die der Algorithmus vorhersagt.</p>
      )}

      <p className="sft-flow sft-small">
        <strong>Webfonts im iframe</strong> (<code>document.fonts</code>, Status <code>{m.fontsStatus}</code>):{' '}
        {m.faces.map((f, i) => (
          <span key={i}>
            {i > 0 && ' · '}
            {f.family} {f.weight} {f.style}: <code>{f.status}</code>
          </span>
        ))}
      </p>
    </div>
  );
}

/* ---------- Erklärung ---------- */

function Explain({ s, m, exp, issues }: { s: State; m: Meas; exp: Expect; issues: string[] }) {
  const parts: ReactNode[] = [];
  if (s.shorthand) {
    parts.push(
      <p key="short">
        <strong>Kurzform:</strong> <code>font: {s.size}px …</code> setzt erst alle Teil-Eigenschaften auf ihren Anfangswert und dann nur
        Größe und Familie. Gewicht, Stil und <code>line-height</code> sind wieder <code>normal</code> (gemessen:{' '}
        {m.parent.weight}, {m.parent.style}, {m.parent.lh}). <code>font-synthesis</code> bleibt unberührt
        {s.noSynth ? `: weiter ${m.parent.synth}` : ''}.
      </p>,
    );
  }
  if (exp.lh === null) {
    const n = m.absatz.lines > 0 ? m.absatz.height / m.absatz.lines : 0;
    parts.push(
      <p key="normal">
        <strong>line-height: normal</strong> hängt von der Schrift ab. Hier sind die Zeilen im Mittel {px(n)} hoch, das{' '}
        {fmt(n / s.size, 3)}-fache von {px(s.size, 0)}. getComputedStyle meldet trotzdem nur <code>normal</code>.
        {s.fallbackChars
          ? ' Die Zeile mit Emoji und Kanji ist höher: Bei normal zählen laut CSS Inline 3 auch die Maße der Fallback-Schriften.'
          : ''}
      </p>,
    );
  } else if (s.lhMode === 'number') {
    parts.push(
      <p key="num">
        <strong>Zahl ohne Einheit:</strong> Vererbt wird die Zahl {cssNum(s.lhNum)}. Das Kind rechnet mit seiner eigenen Größe:{' '}
        {cssNum(s.lhNum)} × {px(exp.childSize)} = {px(exp.childLh!)}.
        {s.fallbackChars ? ' Die Emoji- und Kanji-Zeile wird nicht höher: Bei einer Zahl zählt nur die erste verfügbare Schrift.' : ''}
      </p>,
    );
  } else {
    const overlap = m.kind && m.kind.content > exp.childLh! + 0.5;
    parts.push(
      <p key="len">
        <strong>{s.lhMode === 'px' ? 'Länge in px' : s.lhMode === 'em' ? 'Länge in em' : 'Prozentwert'}:</strong> Der Wert wird am
        Absatz zu {px(exp.lh!)} berechnet, und genau diese Länge erbt das Kind, obwohl es {px(exp.childSize)} groß ist.
        {overlap ? ` Seine Glyphen (${px(m.kind!.content)} Inhaltsbereich) ragen über die Zeilenbox: Die Zeilen überlappen.` : ''}
        {s.childKind === 'inline' ? ' Beim Inline-Kind siehst du es an der Fläche: Sie ist höher als der Abstand der Zeilen.' : ''}
      </p>,
    );
  }
  if (s.childWeight === 'bolder' || s.childWeight === 'lighter') {
    parts.push(
      <p key="rel">
        <strong>{s.childWeight}</strong> rechnet laut Tabelle in CSS Fonts 4 vom geerbten Gewicht {exp.weight} aus: Ergebnis{' '}
        {exp.childWeight}, gemessen {m.child.weight}. Das ist nicht „+100“.
      </p>,
    );
  }
  if (s.stack === 'duo' && !s.shorthand) {
    parts.push(
      <p key="duo">
        <strong>Fehlendes Gewicht:</strong> Die Testfamilie hat nur 300 und 600. Für {exp.weight} sagt der Algorithmus die Face{' '}
        {pickWeight(exp.weight, DUO_FACES)} voraus. Die Tabelle darunter prüft alle Stufen.
      </p>,
    );
  }
  if (s.stack === 'missing') {
    parts.push(
      <p key="miss">
        <strong>Fehlende Schrift:</strong> „Gibt es nicht“ wird übersprungen. <code>document.fonts.check()</code> meldet trotzdem{' '}
        <code>{String(m.checkMissing)}</code>: Laut CSS Font Loading heißt true nur „es muss nichts geladen werden“, nicht „die Schrift
        ist installiert“.
      </p>,
    );
  }
  if (s.stack === 'mono') {
    parts.push(
      <p key="mono">
        <strong>ui-monospace</strong> kennt laut MDN-Kompatibilitätsdaten nur Safari. In anderen Browsern ist es ein unbekannter
        Name und wird übersprungen, deshalb stehen danach konkrete Schriften und am Ende <code>monospace</code>.
      </p>,
    );
  }
  if (s.trim && m.trimSupported) {
    parts.push(
      <p key="trim">
        <strong>text-box-trim</strong> schneidet oben das Half-Leading und den Bereich über der Versalhöhe ab, unten alles unter der
        Grundlinie: {px(m.untrimmed ?? 0)} → {px(m.absatz.height)}.
      </p>,
    );
  }
  return (
    <>
      {parts}
      {issues.length > 0 ? (
        <div className="sft-warn" role="status">
          <p>Messung und Erwartung weichen ab:</p>
          <ul>
            {issues.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="sft-ok">Alle berechneten Werte stimmen mit der Messung überein.</p>
      )}
    </>
  );
}
