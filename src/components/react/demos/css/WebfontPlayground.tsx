'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/webfonts.css';

// Zwei Labore für css/webfonts:
// 1. FontLoadingPlayground: lädt Montserrat (OFL) per @font-face in die Vorschau, jedes Mal mit neuer
//    URL (?lauf=…), damit der Browser wirklich lädt. Gemessen werden die Status-Wechsel der FontFace-Objekte
//    aus document.fonts des iframes, Resource Timing, fonts.check(), Breiten/Höhen vor und nach dem Tausch
//    und layout-shift-Einträge der Layout Instability API im iframe.
// 2. VariableAxisPlayground: setzt die Achse wght über font-weight oder font-variation-settings und misst
//    die Breite eines Wortes. Aus einer Kalibrierreihe (100 bis 900) schätzt es, welches Gewicht wirklich gezeichnet wird.
// Alles läuft in der Vorschau ohne Skripte. Die Seite selbst greift nur mit festem Code hinein.

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const FONT_LATIN = `${BASE}/demos/webfonts/montserrat-latin-wght-normal.woff2`;
const FONT_LATIN_EXT = `${BASE}/demos/webfonts/montserrat-latin-ext-wght-normal.woff2`;

// unicode-range aus @fontsource-variable/montserrat (wght.css), Teilmengen latin und latin-ext
const RANGE_LATIN =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const RANGE_LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const px = (n: number, d = 1) => `${fmt(n, d)} px`;
const signed = (n: number, d = 1) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${fmt(Math.abs(n), d)} px`;

/* =====================================================================
   1. Font Loading
   ===================================================================== */

type Display = 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
type Fallback = 'georgia' | 'arial' | 'arial-adj' | 'system';
type Delay = '0' | '300' | '1000' | '3000';
type TextId = 'de' | 'ext';

interface LoadState {
  display: Display;
  fallback: Fallback;
  delay: Delay;
  text: TextId;
  assumed: number;
}

const LOAD_START: LoadState = { display: 'swap', fallback: 'georgia', delay: '0', text: 'de', assumed: 2000 };

const DISPLAYS: { value: Display; label: string }[] = [
  { value: 'auto', label: 'auto' },
  { value: 'block', label: 'block' },
  { value: 'swap', label: 'swap' },
  { value: 'fallback', label: 'fallback' },
  { value: 'optional', label: 'optional' },
];

const FALLBACKS: { value: Fallback; label: string; stack: string }[] = [
  { value: 'georgia', label: 'Georgia (Serifen)', stack: 'Georgia, serif' },
  { value: 'arial', label: 'Arial', stack: 'Arial, sans-serif' },
  { value: 'arial-adj', label: 'Arial, angepasst wie next/font', stack: '"Webfont Demo Fallback", Arial, sans-serif' },
  { value: 'system', label: 'system-ui', stack: 'system-ui, sans-serif' },
];

const DELAYS: { value: Delay; label: string }[] = [
  { value: '0', label: 'sofort' },
  { value: '300', label: '300 ms' },
  { value: '1000', label: '1 s' },
  { value: '3000', label: '3 s' },
];

const TEXTS: Record<TextId, string> = {
  de: 'Größe, Breite und Zeilenhöhe ändern sich, sobald die Webfont da ist. Bricht eine Zeile anders um, rutscht der Button darunter mit. Genau das bewertet CLS.',
  ext: 'Łódź, Kraków und Škoda: Für Ł, ź und Š braucht der Browser die zweite Datei (latin-ext).',
};

const TITLE = 'Schrift ohne Sprung?';

/** Werte, die next/font auf dieser Website für die Ersatzschrift von Montserrat erzeugt */
interface FallbackMetrics {
  src: string;
  sizeAdjust: string;
  ascent: string;
  descent: string;
  lineGap: string;
  /** Woher die Werte stammen */
  from: 'page' | 'fixed';
}

// Im Dev-Server im Dezember 2026 abgelesen. Gilt nur, falls die Seite die Regel nicht liefert.
const FIXED_METRICS: FallbackMetrics = {
  src: 'local(Arial)',
  sizeAdjust: '110.19%',
  ascent: '87.85%',
  descent: '22.78%',
  lineGap: '0%',
  from: 'fixed',
};

/** Sucht in den Stylesheets dieser Seite die Ersatzschrift-Regel, die next/font für Montserrat erzeugt hat */
function readNextFontFallback(): FallbackMetrics | null {
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const s = rule.style;
      const family = s.getPropertyValue('font-family');
      const src = s.getPropertyValue('src');
      if (!/montserrat/i.test(family) || !/fallback/i.test(family) || !/local\(/i.test(src)) continue;
      const sizeAdjust = s.getPropertyValue('size-adjust');
      if (!sizeAdjust) continue;
      return {
        src,
        sizeAdjust,
        ascent: s.getPropertyValue('ascent-override') || 'normal',
        descent: s.getPropertyValue('descent-override') || 'normal',
        lineGap: s.getPropertyValue('line-gap-override') || 'normal',
        from: 'page',
      };
    }
  }
  return null;
}

function faceCss(display: Display, latinUrl: string, extUrl: string) {
  return `@font-face {
  font-family: "Webfont Demo";
  src: url("${latinUrl}") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: ${display};
  unicode-range: ${RANGE_LATIN};
}
@font-face {
  font-family: "Webfont Demo";
  src: url("${extUrl}") format("woff2");
  font-weight: 100 900;
  font-style: normal;
  font-display: ${display};
  unicode-range: ${RANGE_LATIN_EXT};
}`;
}

/** Angepasste Ersatzschrift. Steht in einem eigenen style-Element, das nur bei neuen Werten ersetzt wird:
 *  Im css-Prop der Vorschau entstünde bei jeder Änderung ein neues FontFace, das erst wieder laden müsste. */
function fallbackFaceCss(m: FallbackMetrics) {
  return `/* Ersatzschrift mit angepassten Metriken (Werte von next/font) */
@font-face {
  font-family: "Webfont Demo Fallback";
  src: ${m.src};
  size-adjust: ${m.sizeAdjust};
  ascent-override: ${m.ascent};
  descent-override: ${m.descent};
  line-gap-override: ${m.lineGap};
}`;
}

function previewCss(fallback: Fallback) {
  const stack = FALLBACKS.find((f) => f.value === fallback)!.stack;
  return `.card {
  max-width: 20rem;
  font-family: "Webfont Demo", ${stack};
}
.title {
  margin: 0 0 0.4em;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.2;
}
.text {
  margin: 0 0 1rem;
  line-height: 1.5;
}
.next {
  font: inherit;
  font-weight: 600;
  padding: 0.5em 1em;
  border: 0;
  border-radius: 0.5em;
  background: #7c1d4f;
  color: #fff;
}
/* Unsichtbare Messzeilen ohne Umbruch: .probe wie die Überschrift, .ref nur mit der Ersatzschrift */
.probe,
.ref {
  position: absolute;
  visibility: hidden;
  font-size: 1.75rem;
  font-weight: 700;
  white-space: nowrap;
}
.ref {
  font-family: ${stack};
}`;
}

function previewHtml(text: TextId) {
  return `<article class="card">
  <h2 class="title">${TITLE}</h2>
  <span class="probe" aria-hidden="true">${TITLE}</span>
  <p class="text">${TEXTS[text]}</p>
  <button type="button" class="next">Weiterlesen</button>
</article>
<span class="ref" aria-hidden="true">${TITLE}</span>`;
}

type FaceStatus = FontFaceLoadStatus | 'fehlt';

interface Sample {
  t: number;
  latin: FaceStatus;
  ext: FaceStatus;
  set: FontFaceSetLoadStatus;
  titleW: number;
  textH: number;
  btnTop: number;
}

interface LogLine {
  t: number;
  text: string;
}

interface RunResult {
  phase: 'warten' | 'laeuft' | 'fertig';
  insertAt: number;
  log: LogLine[];
  first: Sample | null;
  last: Sample | null;
  refW: number;
  latinLoadedAt: number | null;
  extLoadedAt: number | null;
  checkBefore: boolean | null;
  checkAfter: boolean | null;
  downloads: { file: string; dur: number; size: number; init: string }[];
  cls: number | null;
  shiftCount: number;
  latinUrl: string;
}

const EMPTY_RUN: RunResult = {
  phase: 'warten',
  insertAt: 0,
  log: [],
  first: null,
  last: null,
  refW: 0,
  latinLoadedAt: null,
  extLoadedAt: null,
  checkBefore: null,
  checkAfter: null,
  downloads: [],
  cls: null,
  shiftCount: 0,
  latinUrl: '',
};

interface LayoutShiftLike extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
}

const unquote = (s: string) => s.replace(/^["']|["']$/g, '');

function findFaces(doc: Document) {
  let latin: FontFace | null = null;
  let ext: FontFace | null = null;
  doc.fonts.forEach((f) => {
    if (unquote(f.family) !== 'Webfont Demo') return;
    if (/U\+0*100-0*2BA/i.test(f.unicodeRange)) ext = f;
    else latin = f;
  });
  return { latin: latin as FontFace | null, ext: ext as FontFace | null };
}

function takeSample(doc: Document, t: number): Sample | null {
  const run = doc.querySelector('.probe');
  const text = doc.querySelector('.text');
  const btn = doc.querySelector('.next');
  if (!run || !text || !btn) return null;
  const { latin, ext } = findFaces(doc);
  return {
    t,
    latin: latin ? latin.status : 'fehlt',
    ext: ext ? ext.status : 'fehlt',
    set: doc.fonts.status,
    titleW: run.getBoundingClientRect().width,
    textH: text.getBoundingClientRect().height,
    btnTop: btn.getBoundingClientRect().top,
  };
}

/** Modell: was im Zeitraum [0, 5000 ms] zu sehen ist, nach den Empfehlungen der Spezifikation */
type Seg = { from: number; to: number; kind: 'inv' | 'fb' | 'web' };
const MODEL_END = 5000;

function modelSegments(d: Display, load: number): Seg[] {
  // Block- und Swap-Periode in ms (CSS Fonts 4, §4.9: Empfehlungen)
  const periods: Record<Display, [number, number]> = {
    auto: [3000, Infinity],
    block: [3000, Infinity],
    swap: [100, Infinity],
    fallback: [100, 3000],
    optional: [100, 0],
  };
  const [block, swap] = periods[d];
  const L = Math.min(load, MODEL_END);
  if (load <= block) return [{ from: 0, to: L, kind: 'inv' }, { from: L, to: MODEL_END, kind: 'web' }].filter((s) => s.to > s.from) as Seg[];
  const swapEnd = block + swap;
  if (load <= swapEnd) {
    return [
      { from: 0, to: block, kind: 'inv' },
      { from: block, to: L, kind: 'fb' },
      { from: L, to: MODEL_END, kind: 'web' },
    ].filter((s) => s.to > s.from) as Seg[];
  }
  return [
    { from: 0, to: block, kind: 'inv' },
    { from: block, to: MODEL_END, kind: 'fb' },
  ];
}

function ModelFigure({ display, assumed, measured }: { display: Display; assumed: number; measured: number | null }) {
  const x0 = 96;
  const x1 = 548;
  const sx = (ms: number) => x0 + (Math.min(ms, MODEL_END) / MODEL_END) * (x1 - x0);
  const rowY = (i: number) => 30 + i * 32;
  const fill = { inv: '#f4eef7', fb: '#f5c26b', web: '#7c3aed' } as const;
  const summary = DISPLAYS.map((d) => {
    const segs = modelSegments(d.value, assumed);
    const parts = segs.map((s) => `${s.kind === 'inv' ? 'unsichtbar' : s.kind === 'fb' ? 'Ersatzschrift' : 'Webfont'} ${fmt(s.from / 1000, 1)} bis ${fmt(s.to / 1000, 1)} s`);
    return `${d.label}: ${parts.join(', ')}`;
  }).join('. ');
  return (
    <figure className="pg-diagram wfl-fig">
      <p className="wfl-sub">Modell: Was bei einer Ladezeit von {fmt(assumed / 1000, 1)} s zu sehen wäre</p>
      <svg viewBox="0 0 560 226" role="img" aria-labelledby="wfl-model-title">
        <title id="wfl-model-title">{`Modell nach den Empfehlungen von CSS Fonts 4, nicht gemessen. Angenommene Ladezeit ${fmt(assumed / 1000, 1)} Sekunden. ${summary}.`}</title>
        <g fontFamily="system-ui, sans-serif" fontSize="12" fill="#1e1226">
          {DISPLAYS.map((d, i) => (
            <text key={d.value} x="8" y={rowY(i) + 14} fontWeight={d.value === display ? 700 : 400}>
              {d.label}
              {d.value === display ? ' ◀' : ''}
            </text>
          ))}
        </g>
        {DISPLAYS.map((d, i) =>
          modelSegments(d.value, assumed).map((s, j) => (
            <rect
              key={`${d.value}-${j}`}
              x={sx(s.from)}
              y={rowY(i)}
              width={Math.max(0.5, sx(s.to) - sx(s.from))}
              height="20"
              fill={fill[s.kind]}
              stroke={s.kind === 'inv' ? '#8a7894' : 'none'}
              strokeWidth={s.kind === 'inv' ? 1 : 0}
              strokeDasharray={s.kind === 'inv' ? '3 2' : undefined}
              opacity={d.value === display ? 1 : 0.55}
            />
          )),
        )}
        <g stroke="#e6dcea">
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <line key={s} x1={sx(s * 1000)} x2={sx(s * 1000)} y1="24" y2="190" />
          ))}
        </g>
        <g fontFamily="system-ui, sans-serif" fontSize="11.5" fill="#5b4a63" textAnchor="middle">
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <text key={s} x={sx(s * 1000)} y="206">
              {s} s
            </text>
          ))}
        </g>
        <line x1={sx(assumed)} x2={sx(assumed)} y1="20" y2="192" stroke="#c21366" strokeWidth="2" strokeDasharray="5 3" />
        <text x={Math.min(sx(assumed) + 4, 470)} y="16" fontFamily="system-ui, sans-serif" fontSize="11.5" fill="#a3123f">
          angenommen
        </text>
        {measured !== null && (
          <>
            <line x1={sx(measured)} x2={sx(measured)} y1="20" y2="192" stroke="#1e1226" strokeWidth="2" />
            <text x={sx(measured) + 4} y="218" fontFamily="system-ui, sans-serif" fontSize="11" fill="#1e1226" textAnchor="start">
              {`gemessen: ${fmt(measured, 0)} ms`}
            </text>
          </>
        )}
      </svg>
      <figcaption>
        <span className="wfl-key wfl-key-inv" aria-hidden="true" />
        unsichtbar (Block-Periode)
        <span className="wfl-key wfl-key-fb" aria-hidden="true" />
        Ersatzschrift
        <span className="wfl-key wfl-key-web" aria-hidden="true" />
        Webfont. Modell mit den Empfehlungen der Spezifikation (block: 3 s, swap/fallback/optional: höchstens 100 ms Block, fallback: 3 s Swap). Browser dürfen abweichen, <code>auto</code> legt der Browser fest (oft wie block). Die schwarze Linie ist die echte Ladezeit aus der letzten Messung.
      </figcaption>
    </figure>
  );
}

export function FontLoadingPlayground() {
  const [s, setS] = useState<LoadState>(LOAD_START);
  const [reload, setReload] = useState(0);
  const [doc, setDoc] = useState<Document | null>(null);
  const [metrics, setMetrics] = useState<FallbackMetrics>(FIXED_METRICS);
  const [session, setSession] = useState('');
  const [run, setRun] = useState<RunResult>(EMPTY_RUN);
  const counter = useRef(0);

  useEffect(() => {
    setSession(Math.random().toString(36).slice(2, 8));
    const m = readNextFontFallback();
    if (m) setMetrics(m);
  }, []);

  const set = <K extends keyof LoadState>(k: K, v: LoadState[K]) => setS((p) => ({ ...p, [k]: v }));

  const css = useMemo(() => previewCss(s.fallback), [s.fallback]);
  const fbCss = useMemo(() => fallbackFaceCss(metrics), [metrics]);
  const html = useMemo(() => previewHtml(s.text), [s.text]);
  const delay = Number(s.delay);

  // Ein Lauf: alte @font-face-Regel entfernen, nach der Verzögerung eine neue mit frischer URL einfügen, messen.
  useEffect(() => {
    if (!doc || !session) return;
    const win = doc.defaultView;
    if (!win) return;
    let cancelled = false;
    let timer: number | undefined;
    let insertTimer: number | undefined;
    const n = ++counter.current;
    const q = `?lauf=${session}-${n}`;
    const latinUrl = FONT_LATIN + q;
    const extUrl = FONT_LATIN_EXT + q;
    let tStart = performance.now();
    const now = () => performance.now() - tStart;
    doc.getElementById('wfl-face')?.remove();
    // Ersatzschrift-Regel einmal pro Dokument (bzw. bei neuen Werten) einsetzen
    let fbStyle = doc.getElementById('wfl-fallback');
    if (!fbStyle) {
      fbStyle = doc.createElement('style');
      fbStyle.id = 'wfl-fallback';
      doc.head.appendChild(fbStyle);
    }
    if (fbStyle.textContent !== fbCss) fbStyle.textContent = fbCss;

    const res: RunResult = { ...EMPTY_RUN, phase: 'laeuft', insertAt: delay, log: [], latinUrl };
    const log = (text: string, t = now()) => res.log.push({ t, text });
    const publish = () => {
      if (!cancelled) setRun({ ...res, log: [...res.log] });
    };

    // Layout Instability API im iframe (nur Chromium)
    let po: PerformanceObserver | null = null;
    let cls = 0;
    const onShift = (list: PerformanceObserverEntryList) => {
      for (const e of list.getEntries() as LayoutShiftLike[]) {
        if (e.hadRecentInput) continue;
        cls += e.value;
        res.shiftCount++;
        log(`layout-shift: value ${fmt(e.value, 4)}`);
      }
      res.cls = cls;
    };
    try {
      const PO = (win as unknown as { PerformanceObserver: typeof PerformanceObserver }).PerformanceObserver;
      if (PO.supportedEntryTypes?.includes('layout-shift')) {
        po = new PO(onShift);
        po.observe({ type: 'layout-shift', buffered: false });
        res.cls = 0;
      }
    } catch {
      po = null;
    }

    const onLoading = () => log('Event loading (document.fonts)');
    const onDone = () => log('Event loadingdone (document.fonts)');
    const onError = () => log('Event loadingerror (document.fonts)');
    doc.fonts.addEventListener('loading', onLoading);
    doc.fonts.addEventListener('loadingdone', onDone);
    doc.fonts.addEventListener('loadingerror', onError);

    let prev: Sample | null = null;
    let lastChange = 0;
    let readyAsked = false;

    const finish = () => {
      if (po) {
        onShift({ getEntries: () => po!.takeRecords() } as unknown as PerformanceObserverEntryList);
        po.disconnect();
      }
      res.checkAfter = doc.fonts.check('16px "Webfont Demo"', TEXTS[s.text]);
      log(`fonts.check('16px "Webfont Demo"', Text) = ${res.checkAfter}`);
      const entries = win.performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      res.downloads = entries
        .filter((e) => e.name.includes(q))
        .map((e) => ({
          file: e.name.includes('latin-ext') ? 'latin-ext' : 'latin',
          dur: e.duration,
          size: e.transferSize || e.encodedBodySize,
          init: e.initiatorType,
        }));
      res.phase = 'fertig';
      publish();
    };

    const tick = () => {
      if (cancelled) return;
      const t = now();
      const smp = takeSample(doc, t);
      if (!smp) {
        timer = window.setTimeout(tick, 20);
        return;
      }
      if (!prev) {
        res.first = smp;
        const ref = doc.querySelector('.ref');
        res.refW = ref ? ref.getBoundingClientRect().width : 0;
        log(`Messung startet: Überschrift ${px(smp.titleW)} breit, Status latin: ${smp.latin}`, t);
      } else {
        if (smp.latin !== prev.latin) {
          log(`FontFace latin: ${prev.latin} → ${smp.latin}`, t);
          if (smp.latin === 'loaded') res.latinLoadedAt = t;
          lastChange = t;
        }
        if (smp.ext !== prev.ext) {
          log(`FontFace latin-ext: ${prev.ext} → ${smp.ext}`, t);
          if (smp.ext === 'loaded') res.extLoadedAt = t;
          lastChange = t;
        }
        if (smp.set !== prev.set) {
          log(`document.fonts.status: ${prev.set} → ${smp.set}`, t);
          lastChange = t;
        }
        if (Math.abs(smp.titleW - prev.titleW) > 0.01 || Math.abs(smp.btnTop - prev.btnTop) > 0.01) {
          log(`Layout ändert sich: Überschrift ${px(prev.titleW)} → ${px(smp.titleW)}, Button ${signed(smp.btnTop - prev.btnTop)}`, t);
          lastChange = t;
        }
      }
      if (smp.set === 'loading' && !readyAsked) {
        readyAsked = true;
        doc.fonts.ready.then(() => {
          if (!cancelled) log('Promise document.fonts.ready erfüllt');
        });
      }
      const changed = !prev || prev.latin !== smp.latin || prev.ext !== smp.ext || prev.titleW !== smp.titleW || prev.btnTop !== smp.btnTop;
      prev = smp;
      res.last = smp;
      if (changed) publish();
      const settled = (smp.latin === 'loaded' || smp.latin === 'error') && smp.ext !== 'loading' && smp.set === 'loaded';
      if (t > delay && ((settled && t - lastChange > 400) || t - delay > 15000)) {
        finish();
        return;
      }
      timer = window.setTimeout(tick, 2);
    };

    const insert = () => {
      if (cancelled) return;
      const style = doc.createElement('style');
      style.id = 'wfl-face';
      style.textContent = faceCss(s.display, latinUrl, extUrl);
      doc.head.appendChild(style);
      // Vor dem ersten Layout: Die Faces sind neu und noch "unloaded"
      res.checkBefore = doc.fonts.check('16px "Webfont Demo"', TEXTS[s.text]);
      log(`@font-face eingefügt, fonts.check(…) = ${res.checkBefore}`);
      lastChange = now();
      publish();
    };

    setRun({ ...EMPTY_RUN, phase: 'laeuft', insertAt: delay, latinUrl });
    const start = () => {
      if (cancelled) return;
      tStart = performance.now();
      if (delay > 0) {
        log('Lauf startet ohne @font-face: Ersatzschrift');
        // Die Messschleife läuft schon vorher: Sie hält die Ausgangslage mit Ersatzschrift fest
        insertTimer = window.setTimeout(insert, delay);
        tick();
      } else {
        insert();
        tick();
      }
    };
    // Erst starten, wenn die (lokale) Ersatzschrift bereit ist, damit die Ausgangsmessung stimmt
    if (s.fallback === 'arial-adj') {
      doc.fonts.load('700 28px "Webfont Demo Fallback"', TITLE).then(start, start);
    } else start();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(insertTimer);
      po?.disconnect();
      doc.fonts.removeEventListener('loading', onLoading);
      doc.fonts.removeEventListener('loadingdone', onDone);
      doc.fonts.removeEventListener('loadingerror', onError);
    };
    // Alle Einstellungen außer der Modell-Ladezeit starten einen neuen Lauf
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, session, s.display, s.fallback, s.delay, s.text, reload, fbCss]);

  const first = run.first;
  const last = run.last;
  const loadMs = run.latinLoadedAt !== null ? run.latinLoadedAt - run.insertAt : null;
  const latinDl = run.downloads.find((d) => d.file === 'latin');
  const extDl = run.downloads.find((d) => d.file === 'latin-ext');
  const done = run.phase === 'fertig';
  const shiftBtn = first && last ? last.btnTop - first.btnTop : 0;
  const shiftW = first && last ? last.titleW - first.titleW : 0;
  // Welche Schrift gezeichnet wird, entscheidet der Breitenvergleich mit der unsichtbaren Zeile in reiner Ersatzschrift.
  // Der Status allein reicht nicht: Bei optional kann die Datei geladen sein und trotzdem nicht benutzt werden.
  const widthMatchesFallback = last && run.refW > 0 ? Math.abs(last.titleW - run.refW) < 0.3 : null;
  const rendered = !last || widthMatchesFallback === null ? '–' : widthMatchesFallback ? 'Ersatzschrift' : 'Montserrat (Webfont)';
  const loadedButUnused = done && last?.latin === 'loaded' && widthMatchesFallback === true;

  const statusText = (st: FaceStatus | undefined, at: number | null) => {
    if (!st) return '–';
    if (st === 'loaded' && at !== null) return `loaded nach ${fmt(at - run.insertAt, 0)} ms`;
    return st;
  };

  const computed: ComputedValue[] = [
    {
      label: 'FontFace latin: status',
      value: statusText(last?.latin, run.latinLoadedAt),
      hint: 'gezählt ab dem Einfügen der Regel, gemessen auf diesem Gerät',
    },
    {
      label: 'FontFace latin-ext: status',
      value: statusText(last?.ext, run.extLoadedAt),
      hint: last?.ext === 'unloaded' ? 'kein Zeichen im Text liegt in ihrer unicode-range: nicht geladen' : 'Text enthält Zeichen aus ihrer unicode-range',
    },
    {
      label: 'Download latin (Resource Timing)',
      value: latinDl ? `${fmt(latinDl.size / 1024, 1)} KB in ${fmt(latinDl.dur, 0)} ms` : done ? 'kein Eintrag' : '…',
      hint: latinDl ? `initiatorType: ${latinDl.init}${extDl ? ` · latin-ext: ${fmt(extDl.size / 1024, 1)} KB` : ' · latin-ext: kein Request'}` : undefined,
    },
    {
      label: 'fonts.check() vorher → nachher',
      value: `${run.checkBefore ?? '–'} → ${run.checkAfter ?? '…'}`,
      hint: 'true heißt: dieser Text löst keinen Font-Tausch mehr aus',
    },
    {
      label: 'Breite der Überschrift (ohne Umbruch)',
      value: first && last ? `${px(first.titleW)} → ${px(last.titleW)}` : '…',
      hint: first && last ? `Änderung ${signed(shiftW)}` : undefined,
    },
    {
      label: 'Button verschiebt sich',
      value: first && last ? signed(shiftBtn) : '…',
      hint: first && last ? `Absatzhöhe ${px(first.textH)} → ${px(last.textH)}` : undefined,
    },
    {
      label: 'layout-shift im iframe',
      value: run.cls === null ? 'nicht messbar' : done ? `${fmt(run.cls, 4)} (${run.shiftCount} Einträge)` : '…',
      hint: run.cls === null ? 'Layout Instability API gibt es nur in Chromium' : 'bezogen auf das kleine Vorschaufenster, nicht auf eine ganze Seite',
    },
    {
      label: 'Gerenderte Schrift jetzt',
      value: rendered,
      hint:
        widthMatchesFallback === null
          ? undefined
          : `per Breitenvergleich: Überschrift ${px(last!.titleW)}, reine Ersatzschrift ${px(run.refW)}${loadedButUnused ? ' · Datei ist geladen, wird aber nicht benutzt' : ''}`,
    },
  ];

  const fbLabel = FALLBACKS.find((f) => f.value === s.fallback)!.label;
  const result = (
    <>
      {run.phase === 'laeuft' && <p>Lauf {counter.current} misst noch …</p>}
      {done && first && last && loadedButUnused && (
        <p>
          Die Datei ist geladen (<code>status: loaded</code>), gezeichnet wird aber weiter die <strong>Ersatzschrift</strong>. So verhält sich{' '}
          <code>optional</code>, wenn die Schrift nicht schnell genug da ist: Es wird nicht mehr getauscht, nichts springt.
        </p>
      )}
      {done && first && last && !loadedButUnused && (
        <p>
          Mit <strong>{fbLabel}</strong> als Ersatzschrift ändert sich die Breite der Überschrift beim Tausch um <strong>{signed(shiftW)}</strong>, der Button
          rutscht um <strong>{signed(shiftBtn)}</strong>.{' '}
          {Math.abs(shiftBtn) >= 0.5
            ? 'Das ist der Layout Shift, den CLS bewertet. Vergleich mit „Arial, angepasst wie next/font“.'
            : Math.abs(shiftW) >= 2
              ? 'Die Zeilenumbrüche bleiben diesmal gleich, deshalb rutscht darunter nichts. Bei anderer Breite (z.B. auf dem Handy) oder anderem Text kann das anders sein.'
              : 'Fast kein Unterschied: Die Maße der Ersatzschrift passen zur Webfont.'}
        </p>
      )}
      {done && last && last.latin !== 'loaded' && last.latin !== 'error' && (
        <p className="wfl-warn">
          Nach {fmt(15, 0)} s war die Datei noch nicht geladen (Status <code>{last.latin}</code>). Die Messung endet hier, der Download läuft weiter. Netz oder
          Server sind gerade langsam: „Neu laden“ probiert es noch einmal.
        </p>
      )}
      {done && loadMs !== null && (
        <p>
          Die Datei war nach <strong>{fmt(loadMs, 0)} ms</strong> geladen (gemessen auf diesem Gerät, ab dem Einfügen der Regel).{' '}
          {loadMs < 100
            ? 'Das ist kürzer als die Block-Periode, die die Spezifikation für jeden Wert empfiehlt. Deshalb sehen alle Werte von font-display hier fast gleich aus.'
            : 'Das ist länger als die höchstens 100 ms Block-Periode von swap, fallback und optional. Laut Modell war die Ersatzschrift also kurz sichtbar, bei optional bleibt sie.'}{' '}
          Was bei langsamem Netz passiert, zeigt das Modell unten.
        </p>
      )}
      {delay > 0 && (
        <p>
          <strong>Simulation:</strong> Die Regel kam erst nach {fmt(delay / 1000, 1)} s dazu. Bis dahin gab es die Familie „Webfont Demo“ gar nicht, der Browser
          zeigte deshalb die Ersatzschrift, egal welches <code>font-display</code> gilt. Das ähnelt einem langsamen Download mit <code>swap</code>, ist aber
          keiner: Bei <code>optional</code> oder <code>fallback</code> würde ein echter langsamer Download nicht mehr getauscht.
        </p>
      )}
      {done && s.text === 'de' && last?.ext === 'unloaded' && (
        <p>
          Die zweite Datei (latin-ext) bleibt <code>unloaded</code>: Kein Zeichen im Text liegt in ihrer <code>unicode-range</code>, der Browser lädt sie nicht.
        </p>
      )}
      {metrics.from === 'fixed' && s.fallback === 'arial-adj' && (
        <p>Die Metrik-Werte stammen aus einer festen Kopie: Die Regel von next/font war auf dieser Seite nicht zu finden.</p>
      )}
    </>
  );

  const aside = (
    <>
      <div className="pg-diagram">
        <p className="wfl-sub">Protokoll des letzten Laufs (ms ab Start)</p>
        <ol className="wfl-log" aria-live="off">
          {run.log.map((l, i) => (
            <li key={i}>
              <span className="wfl-log-t">{fmt(l.t, 1)}</span>
              <span>{l.text}</span>
            </li>
          ))}
        </ol>
      </div>
      <ModelFigure display={s.display} assumed={s.assumed} measured={done ? loadMs : null} />
    </>
  );

  const shownUrl = run.latinUrl || `${FONT_LATIN}?lauf=…`;
  const shownExt = run.latinUrl ? run.latinUrl.replace('montserrat-latin-', 'montserrat-latin-ext-') : `${FONT_LATIN_EXT}?lauf=…`;

  return (
    <Playground
      title="Font-Loading-Labor: Status, Tausch und Layout Shift"
      task={
        <>
          Jeder Lauf lädt Montserrat mit einer neuen URL. Vergleich die <strong>Ersatzschriften</strong>: Wie weit springt der Button? Schalte den Text auf{' '}
          <strong>latin-ext</strong> und beobachte, wann die zweite Datei geladen wird. Mit <strong>Verzögerung</strong> siehst du den Tausch mit bloßem Auge.
        </>
      }
      controls={
        <>
          <Select label="font-display" value={s.display} options={DISPLAYS} onChange={(v) => set('display', v)} />
          <Select label="Ersatzschrift" value={s.fallback} options={FALLBACKS} onChange={(v) => set('fallback', v)} />
          <Segmented
            label="Text"
            value={s.text}
            options={[
              { value: 'de', label: 'Deutsch' },
              { value: 'ext', label: 'mit latin-ext' },
            ]}
            onChange={(v) => set('text', v)}
          />
          <Select label="Regel verzögert einfügen (Simulation)" value={s.delay} options={DELAYS} onChange={(v) => set('delay', v)} />
          <div className="wfl-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setReload((r) => r + 1)}>
              Neu laden
            </button>
          </div>
          <Slider label="Angenommene Ladezeit (Modell)" value={s.assumed} min={0} max={5000} step={100} unit=" ms" onChange={(v) => set('assumed', v)} />
          <p className="wfl-status" role="status">
            {run.phase === 'laeuft' ? 'Messung läuft …' : run.phase === 'fertig' ? 'Messung fertig.' : ''}
          </p>
        </>
      }
      preview={<LivePreview title="Vorschau: Webfont laden" html={html} css={css} minHeight={200} onRender={(d) => setDoc((cur) => cur ?? d)} />}
      aside={aside}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: faceCss(s.display, shownUrl, shownExt), label: 'Eingefügte @font-face-Regeln' },
        { lang: 'css', code: s.fallback === 'arial-adj' ? `${fbCss}

${css}` : css, label: 'CSS der Vorschau' },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Schrift: Montserrat (Variable Font, SIL Open Font License 1.1), Dateien aus dem npm-Paket @fontsource-variable/montserrat. Alle Zeiten sind auf diesem
          Gerät gemessen und schwanken von Lauf zu Lauf. Die Messung selbst erzwingt ein Layout, der Download startet dadurch spätestens dort. In einem Tab im
          Hintergrund drosselt der Browser die Messschleife. Echte langsame Leitungen simulierst du in den DevTools (Network, Throttling); die Verzögerung hier
          ist keine Netzwerk-Simulation. Die Werte für „Arial, angepasst“ liest das Labor {metrics.from === 'page' ? 'aus dem CSS, das next/font für diese Website erzeugt hat' : 'aus einer festen Kopie'}.
        </>
      }
      onReset={() => {
        setS(LOAD_START);
        setReload((r) => r + 1);
      }}
    />
  );
}

/* =====================================================================
   2. Variable Font: Achsen-Labor
   ===================================================================== */

type Mode = 'prop' | 'fvs' | 'both';
type Descriptor = 'range' | 'single' | 'auto';

interface AxisState {
  weight: number;
  mode: Mode;
  descriptor: Descriptor;
  width: boolean;
}

const AXIS_START: AxisState = { weight: 400, mode: 'prop', descriptor: 'range', width: false };
const CAL = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const WORD = 'Hamburgefonstiv';

function axisDeclarations(a: AxisState, withWidth: boolean) {
  const lines: string[] = [];
  if (a.mode === 'prop') lines.push(`font-weight: ${a.weight};`);
  if (a.mode === 'both') lines.push('font-weight: 800;');
  if (a.mode === 'prop' && withWidth) lines.push('font-stretch: 75%;');
  if (a.mode !== 'prop') lines.push(`font-variation-settings: "wght" ${a.weight}${withWidth ? ', "wdth" 75' : ''};`);
  return lines;
}

const AXIS_FAMILY: Record<Descriptor, string> = {
  range: 'Montserrat Bereich',
  single: 'Montserrat 400',
  auto: 'Montserrat ohne Deskriptor',
};

/** @font-face-Regeln des Achsen-Labors: eine Familie je Deskriptor-Variante, dieselbe Datei.
 *  Sie stehen einmal in einem eigenen style-Element im iframe. Im css-Prop würde jede Regler-Änderung
 *  neue FontFace-Objekte erzeugen, die erst wieder laden müssten. */
const AXIS_FONT_CSS = `@font-face {
  font-family: "${AXIS_FAMILY.range}";
  src: url("${FONT_LATIN}") format("woff2");
  font-weight: 100 900;
  font-display: block;
}
@font-face {
  font-family: "${AXIS_FAMILY.single}";
  src: url("${FONT_LATIN}") format("woff2");
  font-weight: 400;
  font-display: block;
}
@font-face {
  font-family: "${AXIS_FAMILY.auto}";
  src: url("${FONT_LATIN}") format("woff2");
  /* kein font-weight: auto */
  font-display: block;
}
/* Vergleichsschrift für die Kalibrierung */
@font-face {
  font-family: "Montserrat Referenz";
  src: url("${FONT_LATIN}") format("woff2");
  font-weight: 100 900;
  font-display: block;
}`;

function axisCss(a: AxisState) {
  const decl = axisDeclarations(a, a.width).map((l) => `  ${l}`).join('\n');
  const plain = axisDeclarations(a, false).map((l) => `  ${l}`).join('\n');
  return `.demo {
  font-family: "${AXIS_FAMILY[a.descriptor]}", Georgia, serif;
  font-size: 28px;
${decl}
}
.row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
}
.label {
  min-width: 11em;
  font: 13px/1.4 system-ui, sans-serif;
  color: #5b4a63;
}
.light {
  font-weight: 300;
}
/* unsichtbare Vergleichszeile ohne Breitenachse */
.plain {
  position: absolute;
  visibility: hidden;
  white-space: nowrap;
${plain}
}
.cal {
  position: absolute;
  visibility: hidden;
  font-family: "Montserrat Referenz", Georgia, serif;
  font-size: 28px;
  white-space: nowrap;
}`;
}

function axisHtml() {
  const cal = CAL.map((w) => `<span class="cal" style="font-weight: ${w}" data-w="${w}">${WORD}</span>`).join('\n');
  return `<div class="demo">
  <div class="row"><span class="label">Element selbst</span><span class="word" data-id="self">${WORD}</span></div>
  <div class="row"><span class="label">Kind &lt;strong&gt;</span><strong class="word" data-id="strong">${WORD}</strong></div>
  <div class="row"><span class="label">Kind mit font-weight: 300</span><span class="word light" data-id="light">${WORD}</span></div>
  <span class="word plain" data-id="plain" aria-hidden="true">${WORD}</span>
</div>
<div aria-hidden="true">
${cal}
</div>`;
}

interface AxisRow {
  id: string;
  label: string;
  fw: string;
  fvs: string;
  stretch: string;
  width: number;
  est: number;
}

interface AxisMeasure {
  rows: AxisRow[];
  plainW: number;
  cal: number[];
  ok: boolean;
}

/** Breite → geschätztes Gewicht, linear zwischen den Kalibrierpunkten */
function estimate(width: number, cal: number[]) {
  if (cal.length !== CAL.length) return NaN;
  if (width <= cal[0]) return CAL[0];
  for (let i = 1; i < cal.length; i++) {
    if (width <= cal[i]) {
      const f = (width - cal[i - 1]) / (cal[i] - cal[i - 1] || 1);
      return CAL[i - 1] + f * 100;
    }
  }
  return CAL[CAL.length - 1];
}

export function VariableAxisPlayground() {
  const [a, setA] = useState<AxisState>(AXIS_START);
  const [m, setM] = useState<AxisMeasure | null>(null);
  const token = useRef(0);
  const set = <K extends keyof AxisState>(k: K, v: AxisState[K]) => setA((p) => ({ ...p, [k]: v }));

  const css = useMemo(() => axisCss(a), [a]);
  const html = useMemo(() => axisHtml(), []);
  const [doc, setDoc] = useState<Document | null>(null);

  // @font-face-Regeln einmal pro Dokument einsetzen
  useEffect(() => {
    if (!doc || doc.getElementById('wfa-fonts')) return;
    const el = doc.createElement('style');
    el.id = 'wfa-fonts';
    el.textContent = AXIS_FONT_CSS;
    doc.head.appendChild(el);
    measure(doc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  const onRender = (d: Document) => {
    setDoc((cur) => cur ?? d);
    if (d.getElementById('wfa-fonts')) measure(d);
  };

  const measure = (doc: Document) => {
    const my = ++token.current;
    const win = doc.defaultView;
    if (!win) return;
    Promise.all([doc.fonts.load(`28px "${AXIS_FAMILY[a.descriptor]}"`, WORD), doc.fonts.load('28px "Montserrat Referenz"', WORD)])
      .catch(() => [])
      .then(() => {
        if (my !== token.current) return;
        const cal = CAL.map((w) => doc.querySelector(`.cal[data-w="${w}"]`)?.getBoundingClientRect().width ?? 0);
        const labels: Record<string, string> = { self: 'Element selbst', strong: '<strong>', light: 'Kind 300' };
        const rows: AxisRow[] = ['self', 'strong', 'light'].map((id) => {
          const el = doc.querySelector(`[data-id="${id}"]`);
          if (!el) return { id, label: labels[id], fw: '–', fvs: '–', stretch: '–', width: 0, est: NaN };
          const cs = win.getComputedStyle(el);
          const width = el.getBoundingClientRect().width;
          return {
            id,
            label: labels[id],
            fw: cs.fontWeight,
            fvs: cs.fontVariationSettings,
            stretch: cs.fontStretch,
            width,
            est: estimate(width, cal),
          };
        });
        const plainW = doc.querySelector('[data-id="plain"]')?.getBoundingClientRect().width ?? 0;
        const ok = cal.every((w, i) => i === 0 || w >= cal[i - 1]) && cal[0] > 0;
        setM({ rows, plainW, cal, ok });
      });
  };

  const self = m?.rows.find((r) => r.id === 'self');
  const strong = m?.rows.find((r) => r.id === 'strong');
  const light = m?.rows.find((r) => r.id === 'light');
  const round10 = (n: number) => (Number.isNaN(n) ? '–' : `≈ ${Math.round(n / 10) * 10}`);
  // Was die Spezifikation erwarten lässt (eigene Rechnung)
  const clampFont = (w: number) => Math.min(900, Math.max(100, w));
  const expectSelf = (() => {
    if (a.mode === 'prop') {
      if (a.descriptor === 'single') return 400;
      return clampFont(a.weight);
    }
    return clampFont(a.weight); // fvs: nur auf die Achse der Datei begrenzt, nicht auf den Deskriptor
  })();
  const selfMismatch = self && !Number.isNaN(self.est) && Math.abs(self.est - expectSelf) > 15;

  const computed: ComputedValue[] = [
    {
      label: 'Achsen der Datei',
      value: 'wght 100–900',
      hint: 'laut metadata.json des Pakets; ital steckt in einer eigenen Datei, wdth gibt es nicht',
    },
    {
      label: 'Element: font-weight (computed)',
      value: self?.fw ?? '…',
      hint: `font-variation-settings: ${self?.fvs ?? '…'}`,
    },
    {
      label: 'Element: gezeichnetes Gewicht',
      value: self ? `${round10(self.est)} (Breite ${px(self.width, 2)})` : '…',
      hint: `aus der Breite geschätzt · erwartet laut Spezifikation: ${expectSelf}`,
    },
    {
      label: '<strong>: computed / gezeichnet',
      value: strong ? `${strong.fw} / ${round10(strong.est)}` : '…',
      hint: strong ? `font-variation-settings: ${strong.fvs}` : undefined,
    },
    {
      label: 'Kind 300: computed / gezeichnet',
      value: light ? `${light.fw} / ${round10(light.est)}` : '…',
    },
    {
      label: a.mode === 'prop' ? 'Mit font-stretch: 75%' : 'Mit "wdth" 75',
      value: a.width && self && m ? `${px(self.width, 2)} statt ${px(m.plainW, 2)}` : 'aus',
      hint: a.width ? 'Die Schrift hat keine wdth-Achse: Der Wert wirkt nicht, der Browser staucht nichts künstlich.' : undefined,
    },
  ];

  const inherited = a.mode !== 'prop' && strong && !Number.isNaN(strong.est) && Math.abs(strong.est - clampFont(a.weight)) < 15;

  const result = (
    <>
      {a.mode === 'prop' && a.descriptor !== 'single' && (
        <p>
          <code>font-weight: {a.weight}</code> setzt die Achse <code>wght</code>. Kinder rechnen ihr eigenes Gewicht: <code>&lt;strong&gt;</code> wird fetter, das
          Kind mit 300 dünner. {a.weight > 900 || a.weight < 100 ? `Die Datei reicht nur von 100 bis 900: ${a.weight} wird auf ${clampFont(a.weight)} begrenzt.` : ''}
        </p>
      )}
      {a.mode === 'prop' && a.descriptor === 'single' && (
        <p>
          Der Deskriptor <code>font-weight: 400</code> sagt dem Browser: Diese Datei kann nur 400. Laut CSS Fonts 4 (§7.2) wird die Achse auf den Deskriptor
          begrenzt. Gemessen bleibt die Breite bei jedem Gewicht gleich. Für fettere Werte darf der Browser künstlich fetten (<code>font-synthesis-weight</code>):
          Das ändert die Breite nicht, siehst du aber an der Kontur in der Vorschau.
        </p>
      )}
      {a.mode !== 'prop' && (
        <p>
          <code>font-variation-settings</code> wird vererbt und nach <code>font-weight</code> angewendet. {inherited ? 'Gemessen: ' : ''}Auch{' '}
          <code>&lt;strong&gt;</code> und das Kind mit 300 bekommen <code>&quot;wght&quot; {a.weight}</code>, obwohl ihr computed <code>font-weight</code>{' '}
          {strong?.fw ?? '…'} und {light?.fw ?? '…'} ist.
          {a.mode === 'both' && ' font-weight: 800 auf dem Element selbst bewirkt ebenfalls nichts: Der Wert aus font-variation-settings gewinnt.'}
          {a.descriptor === 'single' && ' Der Deskriptor font-weight: 400 begrenzt font-variation-settings nicht, nur die Achse der Datei begrenzt (100 bis 900).'}
        </p>
      )}
      {selfMismatch && <p className="wfl-warn">Messung und Erwartung weichen ab: geschätzt {round10(self!.est)}, erwartet {expectSelf}.</p>}
      {m && !m.ok && <p className="wfl-warn">Die Kalibrierreihe ist nicht monoton. Lädt die Schrift noch? Dann einen Regler kurz bewegen.</p>}
    </>
  );

  const aside = m ? (
    <div className="pg-diagram">
      <div className="wfl-table-wrap" tabIndex={0} role="region" aria-label="Messwerte je Element">
        <table className="wfl-table">
          <caption>Gemessen im Vorschau-iframe (getComputedStyle und Breite des Wortes)</caption>
          <thead>
            <tr>
              <th scope="col">Element</th>
              <th scope="col">font-weight</th>
              <th scope="col">font-variation-settings</th>
              <th scope="col">Breite</th>
              <th scope="col">wght geschätzt</th>
            </tr>
          </thead>
          <tbody>
            {m.rows.map((r) => (
              <tr key={r.id}>
                <th scope="row">{r.label}</th>
                <td>{r.fw}</td>
                <td>{r.fvs}</td>
                <td className="wfl-num">{px(r.width, 2)}</td>
                <td className="wfl-num">{round10(r.est)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="wfl-status">
        Kalibrierung mit „Montserrat Referenz“ bei 100 bis 900: {m.cal.map((w) => fmt(w, 1)).join(' · ')} px.
      </p>
    </div>
  ) : null;

  return (
    <Playground
      title="Achsen-Labor: font-weight oder font-variation-settings?"
      task={
        <>
          Zieh das Gewicht und vergleiche die beiden Wege. Achte auf <code>&lt;strong&gt;</code> und das Kind mit 300, sobald du{' '}
          <strong>font-variation-settings</strong> wählst. Stell dann den Deskriptor auf <strong>400</strong> und das Gewicht auf 1000.
        </>
      }
      controls={
        <>
          <Slider label="Gewicht (wght)" value={a.weight} min={50} max={1000} step={10} onChange={(v) => set('weight', v)} />
          <Segmented
            label="Gesetzt über"
            value={a.mode}
            options={[
              { value: 'prop', label: 'font-weight' },
              { value: 'fvs', label: 'font-variation-settings' },
              { value: 'both', label: 'beides' },
            ]}
            onChange={(v) => set('mode', v)}
          />
          <Select
            label="@font-face: font-weight-Deskriptor"
            value={a.descriptor}
            options={[
              { value: 'range', label: '100 900 (Bereich)' },
              { value: 'single', label: '400 (ein Wert)' },
              { value: 'auto', label: 'weggelassen (auto)' },
            ]}
            onChange={(v) => set('descriptor', v)}
          />
          <Toggle label="Breitenachse dazu" hint="font-stretch: 75% bzw. &quot;wdth&quot; 75" checked={a.width} onChange={(v) => set('width', v)} />
        </>
      }
      preview={<LivePreview title="Vorschau: Variable Font" html={html} css={css} minHeight={180} onRender={onRender} />}
      aside={aside}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: `${AXIS_FONT_CSS}\n${css}` },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Schrift: Montserrat (SIL Open Font License 1.1) aus @fontsource-variable/montserrat. Das gezeichnete Gewicht schätzt das Labor aus der Breite des Wortes:
          Bei Montserrat wird es mit jedem Gewicht breiter, Zwischenwerte sind linear interpoliert (vereinfacht). Bei „beides“ steht zusätzlich{' '}
          <code>font-weight: 800</code> auf dem Element.
        </>
      }
      onReset={() => setA(AXIS_START)}
    />
  );
}

export default FontLoadingPlayground;
