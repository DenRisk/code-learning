'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/webfonts.css';

// Vier kleine Demos zur Lektion „Webfonts“. Schrift: Montserrat (OFL 1.1), lokal von dieser Seite.
// Gemessen wird in der Vorschau. Nur die Zeitleiste zu font-display ist ein Modell und steht auch so da.

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const FONT_LATIN = `${BASE}/demos/webfonts/montserrat-latin-wght-normal.woff2`;
const FONT_LATIN_EXT = `${BASE}/demos/webfonts/montserrat-latin-ext-wght-normal.woff2`;

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

/** Setzt feste CSS-Regeln in ein eigenes style-Element. Im css-Prop der Vorschau würden die Schriften bei jeder Änderung neu laden. */
function putStyle(doc: Document, id: string, css: string) {
  let el = doc.getElementById(id);
  if (!el) {
    el = doc.createElement('style');
    el.id = id;
    doc.head.insertBefore(el, doc.getElementById('pg-css'));
  }
  if (el.textContent !== css) el.textContent = css;
}

const DEMO_FACE = `@font-face{font-family:"Montserrat Demo";src:url("${FONT_LATIN}") format("woff2");font-weight:100 900;font-display:block}`;

/* ---------- 1. Welche Datei wird geladen? ---------- */

// unicode-range aus @fontsource-variable/montserrat (wght.css), Teilmengen latin und latin-ext
const RANGE_LATIN =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const RANGE_LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';

type LoadText = 'keiner' | 'de' | 'pl';
type FileState = 'warten' | 'nein' | 'ja' | 'fehler';
interface FileInfo {
  state: FileState;
  kb: number | null;
}
const NO_FILE: FileInfo = { state: 'warten', kb: null };

const LOAD_RESULT: Record<LoadText, string> = {
  keiner: 'Die Regeln stehen im CSS, aber kein Text nutzt die Schrift. Der Browser lädt nichts.',
  de: 'Alle Zeichen liegen im Bereich von latin, auch ö und ß. Die zweite Datei bleibt liegen.',
  pl: 'Ł und ź gehören zu latin-ext, ó und d zu latin. Der Browser braucht beide Dateien.',
};

const fileText = (f: FileInfo) =>
  f.state === 'warten' ? '…' : f.state === 'nein' ? 'nicht geladen' : f.state === 'fehler' ? 'Fehler beim Laden' : `geladen${f.kb ? `, ${fmt(f.kb)} KB` : ''}`;

export function FontRangeDemo() {
  const [text, setText] = useState<LoadText>('keiner');
  const [doc, setDoc] = useState<Document | null>(null);
  const [files, setFiles] = useState<{ latin: FileInfo; ext: FileInfo }>({ latin: NO_FILE, ext: NO_FILE });
  const run = useRef(0);

  const word = text === 'pl' ? 'Łódź' : 'Größe';
  const css = `.wort {
  font-family: ${text === 'keiner' ? '' : '"Webfont Demo", '}system-ui;
}`;
  const html = `<p class="wort">${word}</p>`;

  // Jeder Lauf fügt neue @font-face-Regeln mit frischer URL ein. So lädt der Browser wirklich, statt den Cache zu nehmen.
  useEffect(() => {
    if (!doc) return;
    const win = doc.defaultView;
    if (!win) return;
    let timer: number | undefined;
    const q = `?lauf=${Math.round(performance.timeOrigin)}-${++run.current}`;
    const face = (url: string, range: string) =>
      `@font-face{font-family:"Webfont Demo";src:url("${url}${q}") format("woff2");font-weight:100 900;unicode-range:${range}}`;
    setFiles({ latin: NO_FILE, ext: NO_FILE });
    // Erst nach dem neuen Text einsetzen, sonst fordert noch der alte Text die Dateien an
    timer = window.setTimeout(() => {
      putStyle(doc, 'wfl-face', `${face(FONT_LATIN, RANGE_LATIN)}\n${face(FONT_LATIN_EXT, RANGE_LATIN_EXT)}`);
      let quiet = 0;
      const look = () => {
        const faces = Array.from(doc.fonts).filter((f) => /Webfont Demo/.test(f.family));
        const busy = faces.length < 2 || faces.some((f) => f.status === 'loading');
        quiet = busy ? 0 : quiet + 1;
        if (quiet < 6) {
          timer = window.setTimeout(look, 50);
          return;
        }
        const entries = win.performance.getEntriesByType('resource') as PerformanceResourceTiming[];
        const info = (ext: boolean): FileInfo => {
          const f = faces.find((x) => /U\+0*100-/i.test(x.unicodeRange) === ext);
          const e = entries.find((x) => x.name.includes(q) && x.name.includes('latin-ext') === ext);
          const state: FileState = f?.status === 'loaded' ? 'ja' : f?.status === 'error' ? 'fehler' : 'nein';
          return { state, kb: e && state === 'ja' ? e.encodedBodySize / 1024 || null : null };
        };
        setFiles({ latin: info(false), ext: info(true) });
      };
      look();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [doc, text]);

  return (
    <MiniPlayground
      title="Wann lädt der Browser welche Datei?"
      task="Im CSS stehen zwei Dateien mit eigener unicode-range. Sag vorher, welche geladen wird."
      onReset={() => setText('keiner')}
      controls={
        <Segmented
          label="Wer nutzt die Schrift?"
          value={text}
          options={[
            { value: 'keiner', label: 'niemand' },
            { value: 'de', label: 'Größe' },
            { value: 'pl', label: 'Łódź' },
          ]}
          onChange={setText}
        />
      }
      result={LOAD_RESULT[text]}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="css"
              code={`/* latin: Bereich gekürzt */
@font-face {
  font-family: "Webfont Demo";
  src: url("latin.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131;
}
/* latin-ext: Bereich gekürzt */
@font-face {
  font-family: "Webfont Demo";
  src: url("latin-ext.woff2") format("woff2");
  unicode-range: U+0100-02BA;
}
${css}`}
            />
          ),
        },
        {
          label: 'So wird gemessen',
          content: (
            <p>
              Die Demo liest <code>status</code> aus <code>document.fonts</code> und die Größe aus Resource Timing. Jeder Lauf nutzt eine neue
              Adresse, damit die Datei nicht aus dem Cache kommt.
            </p>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: ein Wort in der Webfont" html={html} css={`.wort{margin:0;font-size:40px;line-height:1.2}\n${css}`} minHeight={80} onRender={(d) => setDoc((cur) => cur ?? d)} />
      <Facts
        items={[
          { label: 'latin (a bis z, ä, ö, ü, ß)', value: fileText(files.latin) },
          { label: 'latin-ext (Ł, ź, Š)', value: fileText(files.ext) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. font-display ---------- */

type Display = 'block' | 'swap' | 'fallback' | 'optional';
const DISPLAYS: Display[] = ['block', 'swap', 'fallback', 'optional'];
const MODEL_END = 5000;
/** Block- und Swap-Periode in ms, nach den Empfehlungen der Spezifikation (CSS Fonts 4, 4.9) */
const PERIODS: Record<Display, [number, number]> = { block: [3000, Infinity], swap: [100, Infinity], fallback: [100, 3000], optional: [100, 0] };

interface Seg {
  from: number;
  to: number;
  kind: 'inv' | 'fb' | 'web';
}

function segments(d: Display, load: number): Seg[] {
  const [block, swap] = PERIODS[d];
  const segs: Seg[] =
    load <= block
      ? [
          { from: 0, to: load, kind: 'inv' },
          { from: load, to: MODEL_END, kind: 'web' },
        ]
      : load <= block + swap
        ? [
            { from: 0, to: block, kind: 'inv' },
            { from: block, to: load, kind: 'fb' },
            { from: load, to: MODEL_END, kind: 'web' },
          ]
        : [
            { from: 0, to: block, kind: 'inv' },
            { from: block, to: MODEL_END, kind: 'fb' },
          ];
  return segs.filter((s) => s.to > s.from);
}

const KIND_TEXT = { inv: 'unsichtbar', fb: 'Ersatzschrift', web: 'Webfont' } as const;
const sec = (ms: number) => `${fmt(ms / 1000, 1)}\u00a0s`;

function DisplayFigure({ value, load }: { value: Display; load: number }) {
  const x = (ms: number) => 70 + (ms / MODEL_END) * 240;
  const summary = DISPLAYS.map((d) => `${d}: ${segments(d, load).map((s) => `${KIND_TEXT[s.kind]} von ${sec(s.from)} bis ${sec(s.to)}`).join(', ')}`).join('. ');
  return (
    <figure className="wfl-fig">
      <svg viewBox="0 0 320 146" role="img" aria-label={`Zeitleiste, Modell. ${summary}.`}>
        {DISPLAYS.map((d, i) => {
          const y = 6 + i * 28;
          return (
            <g key={d}>
              {d === value && <rect className="wfl-row-on" x="1" y={y - 4} width="318" height="28" rx="6" />}
              <text x="6" y={y + 14} fontWeight={d === value ? 700 : 400}>
                {d}
              </text>
              {segments(d, load).map((s) => (
                <rect key={s.kind} className={`wfl-seg wfl-seg--${s.kind}`} x={x(s.from)} y={y} width={x(s.to) - x(s.from)} height="20" />
              ))}
            </g>
          );
        })}
        <line className="wfl-load" x1={x(load)} x2={x(load)} y1="2" y2="118" />
        {[0, 1, 2, 3, 4, 5].map((s) => (
          <text key={s} className="wfl-tick" x={x(s * 1000)} y="136" textAnchor="middle">
            {s} s
          </text>
        ))}
      </svg>
      <figcaption>
        <span>
          <i className="wfl-key wfl-key--inv" aria-hidden="true" /> unsichtbar
        </span>
        <span>
          <i className="wfl-key wfl-key--fb" aria-hidden="true" /> Ersatzschrift
        </span>
        <span>
          <i className="wfl-key wfl-key--web" aria-hidden="true" /> Webfont
        </span>
      </figcaption>
    </figure>
  );
}

function displayResult(d: Display, load: number): ReactNode {
  const [block, swap] = PERIODS[d];
  if (load <= block) return d === 'block' && load > 100 ? `Der Text bleibt ${sec(load)} unsichtbar. Dann erscheint er in der Webfont.` : 'Die Schrift ist fast sofort da. Alle vier Werte sehen gleich aus.';
  if (load <= block + swap) return d === 'block' ? `Nach 3 s erscheint die Ersatzschrift. Nach ${sec(load)} wird getauscht.` : `Du liest sofort in der Ersatzschrift. Nach ${sec(load)} wird getauscht.`;
  return d === 'optional' ? 'Die Schrift kam nicht sofort. Die Ersatzschrift bleibt, es springt nichts.' : 'Nach gut 3 s ist die Zeit zum Tauschen vorbei. Die Ersatzschrift bleibt.';
}

export function FontDisplayDemo() {
  const [display, setDisplay] = useState<Display>('swap');
  const [load, setLoad] = useState(2000);
  return (
    <MiniPlayground
      title="Was siehst du, solange die Schrift lädt?"
      task="Verschieb die Ladezeit. Wann bleibt die Ersatzschrift für immer?"
      onReset={() => {
        setDisplay('swap');
        setLoad(2000);
      }}
      controls={
        <>
          <Segmented label="font-display" value={display} options={DISPLAYS.map((d) => ({ value: d, label: d }))} onChange={setDisplay} />
          <Slider label="Ladezeit der Schrift" value={load} min={0} max={5000} step={100} unit=" ms" onChange={setLoad} />
        </>
      }
      result={displayResult(display, load)}
      details={[
        {
          label: 'Woher die Zeiten kommen',
          content: (
            <p>
              Das ist ein Modell, keine Messung. Es rechnet mit den empfohlenen Zeiten: bei <code>block</code> 3 s unsichtbar, sonst höchstens
              100 ms. Bei <code>fallback</code> sind danach 3 s für den Tausch vorgesehen. Browser dürfen davon abweichen.
            </p>
          ),
        },
      ]}
    >
      <DisplayFigure value={display} load={load} />
    </MiniPlayground>
  );
}

/* ---------- 3. Layout Shift beim Tausch ---------- */

type Fallback = 'georgia' | 'arial' | 'angepasst';

interface FallbackMetrics {
  src: string;
  sizeAdjust: string;
  ascent: string;
  descent: string;
  lineGap: string;
}
// Werte, die next/font auf dieser Website erzeugt hat (abgelesen Dezember 2026). Gelten, falls die Seite die Regel nicht liefert.
const FIXED_METRICS: FallbackMetrics = { src: 'local(Arial)', sizeAdjust: '110.19%', ascent: '87.85%', descent: '22.78%', lineGap: '0%' };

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
      const get = (p: string) => rule.style.getPropertyValue(p);
      if (!/montserrat/i.test(get('font-family')) || !/fallback/i.test(get('font-family')) || !/local\(/i.test(get('src')) || !get('size-adjust')) continue;
      return {
        src: get('src'),
        sizeAdjust: get('size-adjust'),
        ascent: get('ascent-override') || 'normal',
        descent: get('descent-override') || 'normal',
        lineGap: get('line-gap-override') || 'normal',
      };
    }
  }
  return null;
}

const fallbackFace = (m: FallbackMetrics) => `@font-face {
  font-family: "Arial angepasst";
  src: ${m.src};
  size-adjust: ${m.sizeAdjust};
  ascent-override: ${m.ascent};
  descent-override: ${m.descent};
  line-gap-override: ${m.lineGap};
}`;

const STACK: Record<Fallback, string> = { georgia: 'Georgia, serif', arial: 'Arial, sans-serif', angepasst: '"Arial angepasst", Arial, sans-serif' };
const CARD = `<h2>Neue Schuhe für den Winter</h2>
  <p>Leicht, dicht und warm. Heute bestellt, morgen bei dir an der Tür.</p>
  <span class="btn">Ansehen</span>`;

export function FontShiftDemo() {
  const [fb, setFb] = useState<Fallback>('georgia');
  const [web, setWeb] = useState(false);
  const [metrics, setMetrics] = useState(FIXED_METRICS);
  const [m, setM] = useState<{ before: number; after: number; wBefore: number; wAfter: number } | null>(null);
  useEffect(() => {
    const found = readNextFontFallback();
    if (found) setMetrics(found);
  }, []);

  const css = `.card {
  font-family: ${web ? '"Montserrat Demo", ' : ''}${STACK[fb]};
}`;
  // .vorher und .nachher liegen unsichtbar über der Karte. Von .vorher ist nur der Umriss des Buttons zu sehen, nach rechts versetzt.
  const html = `<div class="platz">
<article class="card">
  ${CARD}
</article>
<div class="card vorher" aria-hidden="true">${CARD.replace('Ansehen', 'vorher')}<b class="w">Neue Schuhe</b></div>
<div class="card nachher" aria-hidden="true">${CARD}<b class="w">Neue Schuhe</b></div>
</div>`;
  const visual = `.platz{position:relative;width:250px;height:190px}
.card h2{margin:0 0 6px;font-size:22px;line-height:1.2}
.card p{margin:0 0 10px;font-size:15px;line-height:1.5}
.btn{display:inline-block;padding:6px 14px;border:2px solid #7c1d4f;border-radius:8px;background:#7c1d4f;color:#fff;font-size:15px;line-height:20px}
.vorher,.nachher{position:absolute;inset:0;visibility:hidden}
.card.vorher{font-family:${STACK[fb]}}
.card.nachher{font-family:"Montserrat Demo",${STACK[fb]}}
.vorher .btn{visibility:visible;margin-left:140px;background:none;color:#1e1226;border-style:dashed;border-color:#1e1226}
.w{position:absolute;left:0;top:0;font-size:22px;white-space:nowrap}`;

  const measure = (doc: Document) => {
    const q = (s: string) => doc.querySelector(s)?.getBoundingClientRect();
    const platz = q('.platz');
    const a = q('.vorher .btn');
    const b = q('.nachher .btn');
    if (!platz || !a || !b) return;
    setM({ before: a.top - platz.top, after: b.top - platz.top, wBefore: q('.vorher .w')?.width ?? 0, wAfter: q('.nachher .w')?.width ?? 0 });
  };
  const measureRef = useRef(measure);
  measureRef.current = measure;
  const faces = `${DEMO_FACE}\n${fallbackFace(metrics)}`;
  const onRender = (doc: Document) => {
    putStyle(doc, 'wfl-fonts', faces);
    measureRef.current(doc);
    Promise.all(['16px "Montserrat Demo"', '16px "Arial angepasst"'].map((f) => doc.fonts.load(f).catch(() => []))).then(() => measureRef.current(doc));
  };

  const shift = m ? Math.round(m.after - m.before) : 0;
  const jumps = Math.abs(shift) >= 1;
  return (
    <MiniPlayground
      title="Wie weit springt der Button?"
      task="Schalte die Webfont ein und aus. Der gestrichelte Umriss zeigt die alte Höhe des Buttons."
      onReset={() => {
        setFb('georgia');
        setWeb(false);
      }}
      controls={
        <>
          <Segmented
            label="Ersatzschrift"
            value={fb}
            options={[
              { value: 'georgia', label: 'Georgia' },
              { value: 'arial', label: 'Arial' },
              { value: 'angepasst', label: 'Arial angepasst' },
            ]}
            onChange={setFb}
          />
          <Toggle label="Webfont ist da" checked={web} onChange={setWeb} />
        </>
      }
      result={
        !m
          ? 'Die Schrift lädt noch.'
          : jumps
            ? `Beim Tausch rutscht der Button um ${Math.abs(shift)} px nach ${shift > 0 ? 'unten' : 'oben'}. Das ist der Layout Shift.`
            : 'Beim Tausch bleibt der Button stehen. Beide Schriften brauchen gleich viele Zeilen.'
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Button von oben, Ersatzschrift', value: `${fmt(m.before, 1)} px` },
                  { label: 'Button von oben, Webfont', value: `${fmt(m.after, 1)} px` },
                  { label: '„Neue Schuhe“, Ersatzschrift', value: `${fmt(m.wBefore, 1)} px breit` },
                  { label: '„Neue Schuhe“, Webfont', value: `${fmt(m.wAfter, 1)} px breit` },
                ]}
              />
              <p>Der Schalter tauscht die Schrift sofort. Die Demo wartet nicht auf einen Download.</p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={fb === 'angepasst' ? `${fallbackFace(metrics)}\n${css}` : css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte vor und nach dem Schrifttausch" html={html} css={`body{padding:12px 14px}\n${visual}\n${css}`} minHeight={200} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. font-variation-settings wird vererbt ---------- */

type Way = 'weight' | 'fvs';
const CAL = [100, 200, 300, 400, 500, 600, 700, 800, 900];

/** Breite → geschätztes Gewicht, linear zwischen den Vergleichsbreiten */
function estimate(width: number, cal: number[]) {
  if (width <= cal[0]) return CAL[0];
  for (let i = 1; i < cal.length; i++) {
    if (width <= cal[i]) return CAL[i - 1] + ((width - cal[i - 1]) / (cal[i] - cal[i - 1] || 1)) * 100;
  }
  return 900;
}

export function FontAxisDemo() {
  const [way, setWay] = useState<Way>('fvs');
  const [weight, setWeight] = useState(400);
  const [m, setM] = useState<{ css: string; drawn: number } | null>(null);
  const css = `p {
  ${way === 'weight' ? `font-weight: ${weight};` : `font-variation-settings: "wght" ${weight};`}
}
/* Standard im Browser: */
strong {
  font-weight: bolder;
}`;
  const html = `<p>Das ist <strong>wichtig</strong></p>`;
  const measure = useCallback((doc: Document) => {
    const strong = doc.querySelector('strong');
    const win = doc.defaultView;
    if (!strong || !win) return;
    const box = doc.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:34px "Montserrat Demo"';
    const spans = CAL.map((w) => {
      const s = doc.createElement('span');
      s.style.cssText = `display:inline-block;font-weight:${w}`;
      s.textContent = 'wichtig';
      box.appendChild(s);
      return s;
    });
    doc.body.appendChild(box);
    const cal = spans.map((s) => s.getBoundingClientRect().width);
    box.remove();
    setM({ css: win.getComputedStyle(strong).fontWeight, drawn: Math.round(estimate(strong.getBoundingClientRect().width, cal) / 10) * 10 });
  }, []);
  const onRender = useCallback(
    (doc: Document) => {
      putStyle(doc, 'wfl-fonts', DEMO_FACE);
      if (doc.fonts.check('16px "Montserrat Demo"', 'a')) measure(doc);
      else doc.fonts.load('16px "Montserrat Demo"').then(() => measure(doc), () => undefined);
    },
    [measure],
  );
  const same = m ? Math.abs(Number(m.css) - m.drawn) <= 20 : true;
  return (
    <MiniPlayground
      title="Warum ist strong nicht fett?"
      task="„wichtig“ steht in strong. Wechsle zu font-weight und vergleiche."
      onReset={() => {
        setWay('fvs');
        setWeight(400);
      }}
      controls={
        <>
          <Segmented
            label="p { … }"
            value={way}
            options={[
              { value: 'weight', label: 'font-weight' },
              { value: 'fvs', label: 'font-variation-settings' },
            ]}
            onChange={setWay}
          />
          <Slider label="Gewicht am Absatz" value={weight} min={100} max={900} step={100} onChange={setWeight} />
        </>
      }
      result={
        way === 'weight' ? (
          <>
            <code>strong</code> rechnet sein eigenes Gewicht aus{weight < 900 ? ' und wird fetter als der Absatz.' : '. Fetter als 900 wird es nicht.'}
          </>
        ) : (
          <>
            <code>strong</code> erbt <code>&quot;wght&quot; {weight}</code>. Das überschreibt sein eigenes <code>font-weight</code>.
          </>
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'So wird gemessen',
          content: (
            <p>
              Den ersten Wert liefert <code>getComputedStyle</code>. Das gezeichnete Gewicht schätzt die Demo aus der Breite des Wortes, denn
              Montserrat wird mit jedem Gewicht breiter.
            </p>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Absatz mit einem Wort in strong"
        html={html}
        css={`p{margin:0;font-family:"Montserrat Demo";font-size:34px;line-height:1.25}\n${css}`}
        minHeight={90}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'strong: font-weight im CSS', value: m?.css ?? '…' },
          { label: 'strong: gezeichnet (geschätzt)', value: m ? `≈ ${m.drawn}` : '…', tone: same ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}
