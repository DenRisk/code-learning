'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/schrift-performance.css';

/*
 * Drei kleine Playgrounds für performance/schrift-performance. Präfix: schp-
 * 1. Schriftdateien dieser Seite: echte Resource-Timing-Einträge und document.fonts.
 * 2. unicode-range-Prüfer: reine Rechnung aus Code Points. Bereiche, Dateigrößen und Zeichenabdeckung
 *    stammen aus @fontsource-variable/montserrat 5.3.0 (aus den Dateien ausgelesen, Dezember 2026).
 * 3. Ersatzschrift-Rechner: Formel wie next/font, Metriken aus den Schriftdateien dieser Website.
 *    Die Ersatzschrift ist local("Arial") per FontFace-API, nichts wird heruntergeladen.
 * Eingegebener Text ist nur Daten: Er wird in Code Points zerlegt und als Text angezeigt, nie ausgeführt.
 */

const de = (n: number, digits = 0) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const kB = (bytes: number) => `${de(bytes / 1000, 1)} kB`;
const hex = (cp: number) => `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="schp-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Schriftdateien lädt diese Seite?                                                 */
/* ------------------------------------------------------------------------------------------ */

type FilterMode = 'name' | 'css';

interface FontRow {
  file: string;
  initiator: string;
  encoded: number;
  transfer: number;
  duration: number;
}

interface FaceRow {
  family: string;
  weight: string;
  status: string;
}

const FILTER_OPTIONS = [
  { value: 'name', label: 'Dateiendung' },
  { value: 'css', label: 'initiatorType css' },
] as const;

const FONT_FILE = /\.(woff2?|ttf|otf)$/i;

// Lange Namen mit Hash kürzen, damit eine Zeile reicht
const shortName = (name: string) => (name.length > 30 ? `${name.slice(0, 20)}…${name.slice(name.lastIndexOf('.'))}` : name);

function fileName(url: string) {
  try {
    const path = new URL(url).pathname;
    return decodeURIComponent(path.slice(path.lastIndexOf('/') + 1)) || path;
  } catch {
    return url;
  }
}

export function FontFilesPlayground() {
  const [filter, setFilter] = useState<FilterMode>('name');
  const [rows, setRows] = useState<FontRow[] | null>(null);
  const [faces, setFaces] = useState<FaceRow[]>([]);
  const [status, setStatus] = useState<string>('–');
  const [reads, setReads] = useState(0);

  const read = useCallback((mode: FilterMode) => {
    const all = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const picked = all.filter((e) => {
      if (mode === 'css') return e.initiatorType === 'css';
      try {
        return FONT_FILE.test(new URL(e.name).pathname);
      } catch {
        return false;
      }
    });
    setRows(
      picked.map((e) => ({
        file: fileName(e.name),
        initiator: e.initiatorType,
        encoded: e.encodedBodySize,
        transfer: e.transferSize,
        duration: e.duration,
      })),
    );
    if (typeof document !== 'undefined' && document.fonts) {
      const list: FaceRow[] = [];
      document.fonts.forEach((f) => {
        list.push({ family: f.family.replace(/^["']|["']$/g, ''), weight: f.weight, status: f.status });
      });
      setFaces(list);
      setStatus(document.fonts.status);
    }
    setReads((n) => n + 1);
  }, []);

  // Neue Einträge (z.B. eine später geladene Schrift) lösen ein neues Lesen aus
  const filterRef = useRef<FilterMode>('name');
  filterRef.current = filter;
  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined') return;
    const po = new PerformanceObserver(() => read(filterRef.current));
    po.observe({ type: 'resource' });
    return () => po.disconnect();
  }, [read]);

  useEffect(() => {
    let alive = true;
    // Erst lesen, wenn die Schriften fertig sind; dazu ein Timer als Rückfall
    const t = window.setTimeout(() => alive && read('name'), 1500);
    document.fonts?.ready.then(() => {
      if (alive) read('name');
    });
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [read]);

  const fontRows = rows ?? [];
  const sumEncoded = fontRows.reduce((s, r) => s + r.encoded, 0);
  const sumTransfer = fontRows.reduce((s, r) => s + r.transfer, 0);
  const fontCount = fontRows.filter((r) => FONT_FILE.test(r.file)).length;

  const loadedFaces = faces.filter((f) => f.status !== 'unloaded');
  const computed: ComputedValue[] = [
    {
      label: 'Gefunden (encodedBodySize)',
      value: rows === null ? '…' : `${fontRows.length} · ${kB(sumEncoded)}`,
      hint: fontCount === fontRows.length ? undefined : `davon ${fontCount} Schriften`,
    },
    {
      label: 'transferSize (0 = Cache)',
      value: rows === null ? '…' : kB(sumTransfer),
    },
  ];

  return (
    <Mini>
      <Playground
        title="Welche Schriften lädt diese Seite?"
        task={<p>Welcher Filter findet die Schriften?</p>}
        onReset={() => {
          setFilter('name');
          read('name');
        }}
        controls={
          <>
            <Segmented
              label="Resource Timing filtern nach"
              value={filter}
              options={FILTER_OPTIONS}
              onChange={(m) => {
                setFilter(m);
                read(m);
              }}
            />
          </>
        }
        preview={
          <div className="schp-stack">
            <ul className="schp-files" aria-label="Gefundene Einträge" aria-live="polite">
              {rows !== null && rows.length === 0 && <li className="schp-empty">Kein Eintrag mit diesem Filter.</li>}
              {fontRows.slice(0, 4).map((r, i) => (
                <li key={`${r.file}-${i}`}>
                  <span className="schp-file" title={r.file}>
                    {shortName(r.file)}
                  </span>
                  <span className="schp-meta">
                    {r.initiator} · {kB(r.encoded)} · {r.transfer === 0 ? 'Cache' : `übertragen ${kB(r.transfer)}`}
                  </span>
                </li>
              ))}
              {fontRows.length > 4 && <li className="schp-empty">… und {fontRows.length - 4} weitere</li>}
            </ul>
            <p className="schp-faces-h">
              document.fonts: {faces.length} Objekte, {loadedFaces.length} benutzt, status {status}
            </p>
          </div>
        }
        computed={computed}
        note={
          <>
            Echte Einträge, {reads}× gelesen. Mehr in <Link href="/performance/performance-apis/">Timing-APIs</Link>.
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. unicode-range-Prüfer                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Range = [number, number];

const parseRanges = (s: string): Range[] =>
  s.split(',').map((part) => {
    const [a, b] = part.replace(/^U\+/i, '').split('-');
    const start = parseInt(a, 16);
    return [start, b ? parseInt(b, 16) : start];
  });

const inRanges = (ranges: Range[], cp: number) => ranges.some(([a, b]) => cp >= a && cp <= b);

interface Subset {
  id: string;
  bytes: number;
  range: Range[];
  glyphs: Range[];
}

// Reihenfolge wie in wght.css von @fontsource-variable/montserrat 5.3.0.
// range: der unicode-range-Deskriptor. glyphs: Code Points, die die Datei wirklich enthält (aus ihrer cmap).
const SUBSETS: Subset[] = [
  {
    id: 'cyrillic-ext',
    bytes: 26368,
    range: parseRanges('U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F'),
    glyphs: parseRanges('0,d,20,41,a0,c1,102,462-463,46a-46b,472-475,48a-48f,492-4af,4b2-4ff,510-513,51a-51d,524-529,52e-52f,20b4'),
  },
  {
    id: 'cyrillic',
    bytes: 23828,
    range: parseRanges('U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),
    glyphs: parseRanges('0,d,20,41,a0,c1,102,301,400-45f,490-491,4b0-4b1,2116'),
  },
  {
    id: 'vietnamese',
    bytes: 12928,
    range: parseRanges(
      'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
    ),
    glyphs: parseRanges('0,d,20,41,a0,c1,102-103,110-111,128-129,168-169,1a0-1a1,1af-1b0,300-301,303-304,308-309,323,329,1ea0-1ef9,20ab'),
  },
  {
    id: 'latin-ext',
    bytes: 70688,
    range: parseRanges(
      'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
    ),
    glyphs: parseRanges(
      '0,d,20,41,a0,c1,100-130,132-151,154-183,186-18c,18e-194,196-1a1,1a4-1a6,1a9,1ac-1b9,1c0-1f5,1f8-220,222-223,226-233,237,23a-23e,241-251,253-254,256-259,25b-25c,25f-260,263-266,268-26c,26f,271-272,274-275,27d-27e,280,283,287-28c,28e,292,294-295,298,29d,2b0,2b7-2ba,2bc-2c1,2c7-2cc,2d7,2dd,2ec,2ee,2fb-2fc,300-301,303-304,308-309,323,329,1d3a,1d43,1d49,1d4b,1d52-1d53,1d58,1d5b,1d7b,1d7d-1d7e,1d91,1da4,1db6,1dbb,1dbf,1e00-1e9b,1e9e,1ef2-1ef9,2020,20a1,20a3-20a4,20a6-20a7,20a9,20ab,20ad-20ae,20b1-20b2,20b4-20b5,20b8-20ba,20bc-20bd,20bf,2113,2c60-2c66,2c6d-2c6f,2c72-2c73,a726-a727,a740-a741,a789-a78d,a792-a793,a7a8-a7ab,a7ad-a7ae,a7b1-a7b9,a7c7-a7c8,a7cb-a7cd,a7da-a7dc',
    ),
  },
  {
    id: 'latin',
    bytes: 37956,
    range: parseRanges(
      'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
    ),
    glyphs: parseRanges(
      '0,d,20-7e,a0-ac,ae-ff,102,131,152-153,2bb-2bc,2c6,2da,2dc,300-301,303-304,308-309,323,329,2009,200b,2013-2014,2018-201a,201c-201e,2022,2026,2032-2033,2039-203a,2044,20ac,2122,2191,2193,2212,2215',
    ),
  },
];

// Laut CSS Fonts 4 (§4.5.1) prüft der Browser bei überlappenden Bereichen die zuletzt definierte Regel zuerst
const CHECK_ORDER = [...SUBSETS].reverse();

const SAMPLES = {
  de: 'Größe, Maße und Fußgänger: 5 € – „gut“',
  eszett: 'GROẞE STRAẞE',
  pl: 'Zażółć gęślą jaźń',
  ru: 'Привет, мир',
  el: 'Καλημέρα κόσμε',
} as const;
type SampleKey = keyof typeof SAMPLES | 'own';

const SAMPLE_OPTIONS = [
  { value: 'de', label: 'Deutsch' },
  { value: 'eszett', label: 'Großes ẞ' },
  { value: 'pl', label: 'Polnisch' },
  { value: 'ru', label: 'Russisch' },
  { value: 'el', label: 'Griechisch' },
  { value: 'own', label: 'Eigener Text' },
] as const;

interface RangeResult {
  loaded: Map<string, number[]>;
  missing: number[];
  distinct: number;
  special: { ch: string; cp: number; owner: string | null }[];
}

function checkText(text: string): RangeResult {
  const loaded = new Map<string, number[]>();
  const missing: number[] = [];
  const special: RangeResult['special'] = [];
  const seen = new Set<number>();
  for (const ch of Array.from(text)) {
    const cp = ch.codePointAt(0)!;
    if (seen.has(cp)) continue;
    seen.add(cp);
    let owner: string | null = null;
    for (const s of CHECK_ORDER) {
      if (!inRanges(s.range, cp)) continue;
      // Datei liegt im Bereich: Der Browser lädt sie. Fehlt das Zeichen darin, geht es zur nächsten.
      if (!loaded.has(s.id)) loaded.set(s.id, []);
      if (inRanges(s.glyphs, cp)) {
        loaded.get(s.id)!.push(cp);
        owner = s.id;
        break;
      }
    }
    if (!owner) missing.push(cp);
    if (cp > 0x7e) special.push({ ch, cp, owner });
  }
  return { loaded, missing, distinct: seen.size, special };
}

const showChar = (cp: number) => (cp === 0x20 ? '␣' : String.fromCodePoint(cp));

export function UnicodeRangePlayground() {
  const [sample, setSample] = useState<SampleKey>('de');
  const [text, setText] = useState<string>(SAMPLES.de);
  const res = useMemo(() => checkText(text), [text]);
  const total = [...res.loaded.keys()].reduce((s, id) => s + SUBSETS.find((x) => x.id === id)!.bytes, 0);
  const all = SUBSETS.reduce((s, x) => s + x.bytes, 0);

  return (
    <Mini>
      <Playground
        title="Teildateien für deinen Text"
        task={<p>Berechnet, nicht gemessen.</p>}
        onReset={() => {
          setSample('de');
          setText(SAMPLES.de);
        }}
        controls={
          <>
            <Select
              label="Text"
              value={sample}
              options={SAMPLE_OPTIONS}
              onChange={(v) => {
                setSample(v);
                if (v !== 'own') setText(SAMPLES[v]);
              }}
            />
          </>
        }
        preview={
          <>
            {sample === 'own' ? (
              <input
                className="schp-input"
                type="text"
                aria-label="Eigener Text, höchstens 80 Zeichen"
                maxLength={80}
                value={text}
                spellCheck={false}
                onChange={(e) => setText(e.target.value)}
              />
            ) : (
              <p className="schp-sample">„{text}“</p>
            )}
            <ol className="schp-subsets" aria-label="Teildateien in Prüfreihenfolge">
              {CHECK_ORDER.map((s) => {
                const hit = res.loaded.get(s.id);
                return (
                  <li key={s.id} className={hit ? 'schp-sub schp-sub-on' : 'schp-sub'}>
                    <span className="schp-sub-name">{s.id}</span>
                    <span className="schp-sub-chars">
                      {hit ? (hit.length === 0 ? 'ohne Glyphe' : hit.slice(0, 16).map(showChar).join(' ')) : ''}
                    </span>
                    <span className="schp-sub-size">
                      {kB(s.bytes)} · {hit ? 'lädt' : 'nicht'}
                    </span>
                  </li>
                );
              })}
            </ol>
          </>
        }
        result={
          <>
            <p>
              <strong>{res.loaded.size}</strong> von 5 Dateien, <strong>{kB(total)}</strong> von {kB(all)}.
            </p>
            {res.special.length > 0 && (
              <p className="schp-cps">
                {res.special.slice(0, 3).map((s) => (
                  <span key={s.cp}>
                    {s.ch} {hex(s.cp)} → {s.owner ?? 'keine'}
                  </span>
                ))}
                {res.special.length > 3 && <span>…</span>}
              </p>
            )}
            {res.missing.length > 0 && (
              <p className="schp-warn">
                Ersatzschrift für {res.missing.slice(0, 5).map(showChar).join(' ')}
                {res.missing.length > 5 ? ' …' : ''}
              </p>
            )}
          </>
        }
        note={<>Vereinfachtes Modell. Daten: Fontsource 5.3.0.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Ersatzschrift-Rechner                                                                   */
/* ------------------------------------------------------------------------------------------ */

type FontKey = 'montserrat' | 'schibsted';
type AdjustKey = 'none' | 'size' | 'all';

// Metriken aus den WOFF2-Dateien dieser Website (hhea, head; Breite gemittelt über die Zeichenfolge von next/font)
const FONTS: Record<FontKey, { label: string; family: string; upm: number; ascent: number; descent: number; lineGap: number; avgWidth: number }> = {
  montserrat: { label: 'Montserrat', family: 'var(--font-montserrat)', upm: 1000, ascent: 968, descent: -251, lineGap: 0, avgWidth: 502.8139534883721 },
  schibsted: { label: 'Schibsted Grotesk', family: 'var(--font-schibsted)', upm: 2048, ascent: 2000, descent: -528, lineGap: 0, avgWidth: 986.1860465116279 },
};
// Werte für Arial aus dem Quellcode von next/font (get-fallback-metrics-from-font-file.js)
const ARIAL = { upm: 2048, avgWidth: 934.5116279069767 };

function fallbackMetrics(f: (typeof FONTS)[FontKey]) {
  const sizeAdjust = f.avgWidth / f.upm / (ARIAL.avgWidth / ARIAL.upm);
  const pct = (v: number) => Math.abs(v * 100).toFixed(2) + '%';
  return {
    ratioFont: f.avgWidth / f.upm,
    ratioArial: ARIAL.avgWidth / ARIAL.upm,
    sizeAdjust: pct(sizeAdjust),
    ascent: pct(f.ascent / (f.upm * sizeAdjust)),
    descent: pct(f.descent / (f.upm * sizeAdjust)),
    lineGap: pct(f.lineGap / (f.upm * sizeAdjust)),
  };
}

const FONT_OPTIONS = [
  { value: 'montserrat', label: 'Montserrat' },
  { value: 'schibsted', label: 'Schibsted' },
] as const;
const ADJUST_OPTIONS = [
  { value: 'none', label: 'keine' },
  { value: 'size', label: 'size-adjust' },
  { value: 'all', label: 'alle vier' },
] as const;

const SAMPLE_LINE = 'Größe zählt: Webfonts';

type FaceState = 'loading' | 'loaded' | 'error' | 'unsupported';

export function FallbackMetricsPlayground() {
  const [font, setFont] = useState<FontKey>('montserrat');
  const [adjust, setAdjust] = useState<AdjustKey>('all');
  const [faceState, setFaceState] = useState<FaceState>('loading');
  const [m, setM] = useState<{ wWeb: number; wFb: number; hWeb: number; hFb: number } | null>(null);
  const webRef = useRef<HTMLDivElement>(null);
  const fbRef = useRef<HTMLDivElement>(null);
  const faces = useRef(new Map<string, FontFace>());
  const calc = useMemo(() => fallbackMetrics(FONTS[font]), [font]);
  const fbFamily = `schp-fb-${font}-${adjust}`;

  // Eine FontFace je Schrift und Variante, alle mit local("Arial"): kein Download
  useEffect(() => {
    let alive = true;
    if (typeof FontFace === 'undefined' || !document.fonts) {
      setFaceState('unsupported');
      return;
    }
    let face = faces.current.get(fbFamily);
    if (!face) {
      const desc: FontFaceDescriptors & { sizeAdjust?: string } = {};
      if (adjust !== 'none') desc.sizeAdjust = calc.sizeAdjust;
      if (adjust === 'all') {
        desc.ascentOverride = calc.ascent;
        desc.descentOverride = calc.descent;
        desc.lineGapOverride = calc.lineGap;
      }
      face = new FontFace(fbFamily, 'local("Arial")', desc);
      faces.current.set(fbFamily, face);
      document.fonts.add(face);
    }
    setFaceState(face.status === 'loaded' ? 'loaded' : face.status === 'error' ? 'error' : 'loading');
    face
      .load()
      .then(() => alive && setFaceState('loaded'))
      .catch(() => alive && setFaceState('error'));
    return () => {
      alive = false;
    };
  }, [fbFamily, adjust, calc]);

  useEffect(() => {
    const map = faces.current;
    return () => {
      map.forEach((f) => document.fonts?.delete(f));
      map.clear();
    };
  }, []);

  const measure = useCallback(() => {
    const a = webRef.current;
    const b = fbRef.current;
    if (!a || !b) return;
    const ra = a.firstElementChild!.getBoundingClientRect();
    const rb = b.firstElementChild!.getBoundingClientRect();
    setM({ wWeb: ra.width, wFb: rb.width, hWeb: a.getBoundingClientRect().height, hFb: b.getBoundingClientRect().height });
  }, []);

  useLayoutEffect(() => {
    measure();
    const t1 = window.setTimeout(measure, 60);
    const t2 = window.setTimeout(measure, 400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [measure, font, adjust, faceState]);

  const diff = m ? ((m.wFb - m.wWeb) / m.wWeb) * 100 : 0;
  const dh = m ? m.hFb - m.hWeb : 0;
  const widthText =
    Math.abs(diff) < 0.05 ? 'genauso breit wie' : `${de(Math.abs(diff), 1)} % ${diff < 0 ? 'schmaler' : 'breiter'} als`;
  const heightText =
    Math.abs(dh) < 0.05 ? 'Die Zeilenhöhe stimmt.' : `Ihre Zeile ist ${de(Math.abs(dh), 1)} px ${dh < 0 ? 'niedriger' : 'höher'}.`;

  const ratio = `${calc.ratioFont.toFixed(4)}/${calc.ratioArial.toFixed(4)}`;
  const descLines = ['src: local("Arial");'];
  if (adjust !== 'none') descLines.push(`/* ${ratio} */`, `size-adjust: ${calc.sizeAdjust};`);
  if (adjust === 'all')
    descLines.push(
      `ascent-override: ${calc.ascent};`,
      `descent-override: ${calc.descent};`,
      `line-gap-override: ${calc.lineGap};`,
    );
  const css = `@font-face {\n  font-family: "Ersatz";\n${descLines.map((l) => `  ${l}`).join('\n')}\n}`;

  return (
    <MiniPlayground
      title="Passt die Ersatzschrift?"
      task="Nimm die Anpassung weg und vergleiche die beiden Zeilen. Rosa ist der Webfont, blau ist Arial."
      onReset={() => {
        setFont('montserrat');
        setAdjust('all');
      }}
      controls={
        <>
          <Segmented label="Webfont" value={font} options={FONT_OPTIONS} onChange={setFont} />
          <Segmented label="Anpassung" value={adjust} options={ADJUST_OPTIONS} onChange={setAdjust} />
        </>
      }
      result={
        faceState === 'error'
          ? 'Arial fehlt auf diesem Gerät. Die Regel greift nicht, die blaue Zeile nutzt die nächste Schrift im Stack.'
          : faceState === 'unsupported'
            ? 'Dieser Browser kennt die CSS Font Loading API nicht.'
            : m
              ? `Die Ersatzschrift ist ${widthText} der Webfont. ${heightText}`
              : 'Wird gemessen …'
      }
      details={[{ label: 'CSS-Regel', content: <MiniCode lang="css" code={css} /> }]}
    >
      <div className="schp-overlay" aria-hidden="true">
        <div ref={webRef} className="schp-line schp-line-web" style={{ fontFamily: FONTS[font].family }}>
          <span>{SAMPLE_LINE}</span>
        </div>
        <div ref={fbRef} className="schp-line schp-line-fb" style={{ fontFamily: `"${fbFamily}", sans-serif` }}>
          <span>{SAMPLE_LINE}</span>
        </div>
      </div>
      <p className="schp-sr">
        Zwei übereinandergelegte Zeilen mit dem Text „{SAMPLE_LINE}“: unten {FONTS[font].label}, darüber Arial mit der gewählten Anpassung.
      </p>
      <Facts
        items={[
          { label: 'Breite Webfont (gemessen)', value: m ? `${de(m.wWeb, 1)} px` : '…' },
          { label: 'Breite Ersatz (gemessen)', value: m ? `${de(m.wFb, 1)} px` : '…' },
          { label: 'Zeilenhöhe (gemessen)', value: m ? `${de(m.hWeb, 1)} → ${de(m.hFb, 1)} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
