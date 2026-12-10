'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/bundle-groesse.css';

/*
 * Vier kleine Playgrounds für performance/bundle-groesse.
 * 1. sideEffects: echte Messwerte. Eine kleine Beispielbibliothek (shop-lib, vier Dateien plus Barrel)
 *    wurde für jede Kombination einmal mit webpack 5.98 (aus Next.js 16.5.0) im Production-Modus
 *    gebaut, mit terser minifiziert und mit Node zlib gemessen. Hier wird nichts gebaut, nur nachgeschlagen.
 * 2. Import-Stile: dieselbe Messreihe, verschiedene Schreibweisen für denselben Import.
 * 3. Kompression: echte Messung mit CompressionStream im Browser. Der Text ist nur Daten.
 * 4. Diese Seite: liest die echten Resource-Timing-Einträge der Skripte dieser Seite.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="bgr-mini">{children}</div>;
}

const fmtBytes = (n: number) => `${n.toLocaleString('de-DE')} B`;
const fmtKb = (n: number) => `${(n / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kB`;

function Stats({ items, label }: { items: { dt: string; dd: string }[]; label: string }) {
  return (
    <dl className="bgr-stats" aria-label={label}>
      {items.map((i) => (
        <div key={i.dt}>
          <dt>{i.dt}</dt>
          <dd>{i.dd}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. sideEffects                                                                             */
/* ------------------------------------------------------------------------------------------ */

const NAMES = ['sum', 'mean', 'formatPrice', 'track'] as const;
type SideMode = 'unset' | 'false' | 'array';

// [minifiziert, gzip, Intl-Formatter drin (0/1), pagehide-Listener drin (0/1)], Index = Bitmaske der Importe
const P1: Record<SideMode, [number, number, number, number][]> = {
  unset: [[204,189,1,1],[281,241,1,1],[312,258,1,1],[339,264,1,1],[256,224,1,1],[333,267,1,1],[360,280,1,1],[387,288,1,1],[283,239,1,1],[360,285,1,1],[391,300,1,1],[418,308,1,1],[335,270,1,1],[412,310,1,1],[439,321,1,1],[466,330,1,1]],
  false: [[0,20,0,0],[100,110,0,0],[131,131,0,0],[158,138,0,0],[140,142,1,0],[217,191,1,0],[244,205,1,0],[271,215,1,0],[218,195,0,1],[295,240,0,1],[326,254,0,1],[353,264,0,1],[335,270,1,1],[412,310,1,1],[439,321,1,1],[466,330,1,1]],
  array: [[139,143,0,1],[216,194,0,1],[247,212,0,1],[274,220,0,1],[256,224,1,1],[333,267,1,1],[360,280,1,1],[387,288,1,1],[218,195,0,1],[295,240,0,1],[326,254,0,1],[353,264,0,1],[335,270,1,1],[412,310,1,1],[439,321,1,1],[466,330,1,1]],
};

const SIDE_OPTIONS = [
  { value: 'unset', label: 'fehlt' },
  { value: 'false', label: 'false' },
  { value: 'array', label: 'Liste' },
] as const;

interface ModRow {
  file: string;
  exports: { name: string; kept: boolean }[];
  /** Top-Level-Code, falls vorhanden */
  top?: { label: string; kept: boolean };
}

function ExportChip({ name, kept }: { name: string; kept: boolean }) {
  return (
    <span className="bgr-chip" data-kept={kept || undefined}>
      {name}
      <span className="bgr-sr">{kept ? ' (im Bundle)' : ' (entfernt)'}</span>
    </span>
  );
}

export function SideEffectsPlayground() {
  const [used, setUsed] = useState<boolean[]>([true, false, false, false]);
  const [mode, setMode] = useState<SideMode>('unset');
  const groupId = useId();

  const mask = used.reduce((m, u, i) => (u ? m | (1 << i) : m), 0);
  const [raw, gz, euro, pagehide] = P1[mode][mask];
  const [s, m, f, t] = used;
  const list = NAMES.filter((_, i) => used[i]);

  const rows: ModRow[] = [
    {
      file: 'math.js',
      exports: [
        { name: 'sum', kept: s || m },
        { name: 'mean', kept: m },
        { name: 'median', kept: false },
      ],
    },
    {
      file: 'format.js',
      exports: [
        { name: 'formatPrice', kept: f },
        { name: 'formatDate', kept: false },
      ],
      top: { label: 'Intl-Formatter', kept: euro === 1 },
    },
    {
      file: 'analytics.js',
      exports: [{ name: 'track', kept: t }],
      top: { label: 'Listener', kept: pagehide === 1 },
    },
    {
      file: 'table.js',
      exports: [
        { name: 'sortBy', kept: false },
        { name: 'toCsv', kept: false },
        { name: 'groupBy', kept: false },
      ],
    },
  ];

  let text: string;
  if (mode === 'unset' && !f) {
    text =
      'Ohne Flag bleiben Intl-Formatter und Listener drin. terser darf den Konstruktor-Aufruf nicht entfernen.';
  } else if (mode === 'false' && !t) {
    text =
      'false wirft analytics.js samt Listener raus. Richtig nur, wenn ihn wirklich niemand braucht.';
  } else if (mode === 'array' && !f) {
    text =
      'Die Liste behält den Listener. format.js fällt weg, niemand nutzt formatPrice.';
  } else if (list.length === NAMES.length) {
    text = 'Alles importiert: Jede Einstellung ergibt dasselbe Bundle.';
  } else {
    text = 'Ungenutzte Exporte sind immer weg. Das Flag entscheidet über ganze Module.';
  }

  return (
    <Mini>
      <Playground
        title="Was bleibt im Bundle?"
        task={<p>Wähl Importe und das Flag von shop-lib.</p>}
        onReset={() => {
          setUsed([true, false, false, false]);
          setMode('unset');
        }}
        controls={
          <>
            <fieldset className="pg-field bgr-checks">
              <legend className="pg-field-head" id={groupId}>
                main.js importiert
              </legend>
              <div className="bgr-check-grid">
                {NAMES.map((n, i) => (
                  <label key={n} className="bgr-check">
                    <input
                      type="checkbox"
                      checked={used[i]}
                      onChange={(e) => setUsed((u) => u.map((v, j) => (j === i ? e.target.checked : v)))}
                    />
                    <code>{n}</code>
                  </label>
                ))}
              </div>
            </fieldset>
            <Segmented label="sideEffects in shop-lib" value={mode} options={SIDE_OPTIONS} onChange={setMode} />
          </>
        }
        preview={
          <div className="bgr-box">
            <ul className="bgr-mods" aria-label="Module von shop-lib">
              {rows.map((r) => {
                const anyKept = r.exports.some((e) => e.kept) || r.top?.kept;
                return (
                  <li key={r.file} className="bgr-mod" data-gone={anyKept ? undefined : true}>
                    <span className="bgr-file">
                      {r.file}
                      {!anyKept && <span className="bgr-sr"> (ganz entfernt)</span>}
                    </span>
                    <span className="bgr-chips">
                      {r.exports.map((e) => (
                        <ExportChip key={e.name} {...e} />
                      ))}
                      {r.top && (
                        <span className="bgr-chip bgr-top" data-kept={r.top.kept || undefined}>
                          {r.top.label}
                          <span className="bgr-sr">{r.top.kept ? ' (im Bundle)' : ' (entfernt)'}</span>
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <>
            <Stats
              label="Gemessen mit webpack"
              items={[
                { dt: 'minifiziert', dd: fmtBytes(raw) },
                { dt: 'gzip', dd: fmtBytes(gz) },
              ]}
            />
            <p aria-live="polite">{text}</p>
          </>
        }
        note={
          <>
            Echte Builds, vorab gemessen: webpack 5.98 (Next.js 16.5), production, terser, Node zlib.
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Import-Stile                                                                            */
/* ------------------------------------------------------------------------------------------ */

type Style = 'named' | 'namespace' | 'file' | 'dynamic' | 'cjs' | 'cjsesm';

// [minifiziert, gzip, brotli, Rest von math.js, format.js-Top-Level, analytics.js-Top-Level, table.js]
const P2: Record<string, [number, number, number, number, number, number, number]> = {
  'unset:named': [281, 241, 189, 0, 1, 1, 0],
  'unset:namespace': [281, 241, 189, 0, 1, 1, 0],
  'unset:dynamic': [1580, 868, 769, 1, 1, 1, 1],
  'unset:file': [100, 110, 81, 0, 0, 0, 0],
  'unset:cjs': [1442, 797, 691, 1, 1, 1, 1],
  'unset:cjsesm': [1694, 933, 819, 1, 1, 1, 1],
  'false:named': [100, 110, 81, 0, 0, 0, 0],
  'false:namespace': [100, 110, 81, 0, 0, 0, 0],
  'false:dynamic': [1580, 868, 769, 1, 1, 1, 1],
  'false:file': [100, 110, 81, 0, 0, 0, 0],
  'false:cjs': [1442, 797, 691, 1, 1, 1, 1],
  'false:cjsesm': [1694, 933, 819, 1, 1, 1, 1],
};
const MAX_P2 = 1694;

const STYLES: { value: Style; label: string; code: string }[] = [
  { value: 'named', label: 'Benannt aus dem Barrel', code: "import { sum } from 'shop-lib';\nsum([1, 2, 3]);" },
  { value: 'namespace', label: 'Namespace, fester Name', code: "import * as lib from 'shop-lib';\nlib.sum([1, 2, 3]);" },
  { value: 'file', label: 'Direkt aus der Datei', code: "import { sum } from 'shop-lib/math.js';\nsum([1, 2, 3]);" },
  { value: 'dynamic', label: 'Namespace, dynamischer Name', code: "import * as lib from 'shop-lib';\nlib[name]([1, 2, 3]);" },
  { value: 'cjs', label: 'CommonJS mit require', code: "const { sum } = require('shop-lib-cjs');\nsum([1, 2, 3]);" },
  { value: 'cjsesm', label: 'import aus CommonJS-Paket', code: "import { sum } from 'shop-lib-cjs';\nsum([1, 2, 3]);" },
];

const PARTS = ['sum', 'mean, median', 'format.js', 'analytics.js', 'table.js'];

export function ImportStylePlayground() {
  const [style, setStyle] = useState<Style>('named');
  const [flag, setFlag] = useState(false);
  const key = `${flag ? 'false' : 'unset'}:${style}`;
  const [raw, gz, br, rest, euro, ph, csv] = P2[key];
  const current = STYLES.find((s) => s.value === style)!;
  const parts = [1, rest, euro, ph, csv];
  const isCjs = style === 'cjs' || style === 'cjsesm';

  let text: string;
  if (style === 'file') text = 'Nur math.js wird gelesen, das Barrel nie. Klein, egal wie das Flag steht.';
  else if (style === 'dynamic') text = 'lib[name] kann jeder Export sein. Der Bundler muss alles behalten, auch mit Flag.';
  else if (isCjs) text = 'CommonJS ist ein Objekt, das erst zur Laufzeit entsteht. webpack behält die ganze Bibliothek, auch table.js.';
  else if (flag) text = 'Statischer Import plus sideEffects: false: nur sum bleibt. Namespace mit festem Namen ist genauso klein.';
  else text = 'sum allein wäre klein. Ohne Flag kommt der Top-Level-Code von format.js und analytics.js mit.';

  return (
    <Mini>
      <Playground
        title="Was kostet ein Import?"
        task={<p>Immer wird nur sum gebraucht. Vergleich die Schreibweisen.</p>}
        onReset={() => {
          setStyle('named');
          setFlag(false);
        }}
        controls={
          <>
            <Select label="Import" value={style} options={STYLES} onChange={setStyle} />
            <Toggle
              label="shop-lib hat sideEffects: false"
              checked={flag}
              onChange={setFlag}
              hint={isCjs ? 'gilt nicht für das CommonJS-Paket' : undefined}
            />
          </>
        }
        preview={
          <div className="bgr-box">
            <pre className="bgr-code">
              <code>{current.code}</code>
            </pre>
            <div className="bgr-bar" aria-hidden="true">
              <span style={{ width: `${(raw / MAX_P2) * 100}%` }} />
            </div>
            <ul className="bgr-parts" aria-label="Was im Bundle landet">
              {PARTS.map((p, i) => (
                <li key={p} className="bgr-chip" data-kept={parts[i] ? true : undefined}>
                  {p}
                  <span className="bgr-sr">{parts[i] ? ' (im Bundle)' : ' (nicht im Bundle)'}</span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <>
            <Stats
              label="Gemessen mit webpack"
              items={[
                { dt: 'minifiziert', dd: fmtBytes(raw) },
                { dt: 'gzip', dd: fmtBytes(gz) },
                { dt: 'Brotli', dd: fmtBytes(br) },
              ]}
            />
            <p aria-live="polite">{text}</p>
          </>
        }
        note={
          <>
            Gleiche Bibliothek und Werkzeuge wie oben. Balken: minifiziert, relativ zum größten Fall.
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Kompression                                                                             */
/* ------------------------------------------------------------------------------------------ */

// table.js aus shop-lib: Quelltext und die Ausgabe von terser (module: true)
const SAMPLE_SOURCE = String.raw`export function sortBy(rows, key, direction = 'asc') {
  const factor = direction === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    if (a[key] === b[key]) return 0;
    return a[key] > b[key] ? factor : -factor;
  });
}

export function toCsv(rows, separator = ';') {
  if (rows.length === 0) return '';
  const keys = Object.keys(rows[0]);
  const escape = (value) => {
    const text = String(value ?? '');
    return /[";\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
  };
  const lines = rows.map((row) => keys.map((key) => escape(row[key])).join(separator));
  return [keys.join(separator), ...lines].join('\n');
}

export function groupBy(rows, key) {
  const groups = new Map();
  for (const row of rows) {
    const id = row[key];
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(row);
  }
  return groups;
}
`;

const SAMPLE_MIN = String.raw`export function sortBy(t,n,o="asc"){const r="asc"===o?1:-1;return[...t].sort(((t,o)=>t[n]===o[n]?0:t[n]>o[n]?r:-r))}export function toCsv(t,n=";"){if(0===t.length)return"";const o=Object.keys(t[0]),r=t.map((t=>o.map((n=>(t=>{const n=String(t??"");return/[";\n]/.test(n)?'"'+n.replaceAll('"','""')+'"':n})(t[n]))).join(n)));return[o.join(n),...r].join("\n")}export function groupBy(t,n){const o=new Map;for(const r of t){const t=r[n];o.has(t)||o.set(t,[]),o.get(t).push(r)}return o}`;

function randomText(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b & 63]).join('');
}

type Sample = 'source' | 'min' | 'random';
const SAMPLE_OPTIONS = [
  { value: 'source', label: 'Quelltext' },
  { value: 'min', label: 'minifiziert' },
  { value: 'random', label: 'Zufall' },
] as const;

const FORMATS = ['gzip', 'deflate-raw', 'brotli'] as const;
type Format = (typeof FORMATS)[number];

function supports(format: Format): boolean {
  if (typeof CompressionStream === 'undefined') return false;
  try {
    new CompressionStream(format as CompressionFormat);
    return true;
  } catch {
    return false;
  }
}

async function compressedSize(text: string, format: Format): Promise<number> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream(format as CompressionFormat));
  const buf = await new Response(stream).arrayBuffer();
  return buf.byteLength;
}

export function CompressionPlayground() {
  const id = useId();
  const [sample, setSample] = useState<Sample>('source');
  const [text, setText] = useState(SAMPLE_SOURCE);
  const [sizes, setSizes] = useState<Partial<Record<Format, number | null>> | null>(null);
  const [api, setApi] = useState(true);

  const choose = (s: Sample) => {
    setSample(s);
    setText(s === 'source' ? SAMPLE_SOURCE : s === 'min' ? SAMPLE_MIN : randomText(SAMPLE_MIN.length));
  };

  useEffect(() => {
    if (typeof CompressionStream === 'undefined') {
      setApi(false);
      return;
    }
    let live = true;
    const timer = setTimeout(async () => {
      const next: Partial<Record<Format, number | null>> = {};
      for (const f of FORMATS) next[f] = supports(f) ? await compressedSize(text, f) : null;
      if (live) setSizes(next);
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [text]);

  const raw = new TextEncoder().encode(text).length;
  const gz = sizes?.gzip ?? null;
  const pct = (n: number | null | undefined) => (n == null || raw === 0 ? '' : ` (${Math.round((n / raw) * 100)} %)`);

  let msg = 'Wird gemessen …';
  if (gz != null) {
    if (raw === 0) msg = 'Leerer Text: gzip liefert trotzdem Kopf und Prüfsumme.';
    else if (gz > raw) msg = 'Sehr kurz: gzip wird größer, Kopf und Prüfsumme kosten feste Bytes.';
    else if (text === SAMPLE_MIN) msg = 'Minifiziert ist viel kürzer, nach gzip schrumpft der Abstand.';
    else if (text === SAMPLE_SOURCE) msg = 'Quelltext wiederholt Namen und Einrückung. gzip ersetzt das durch Verweise.';
    else if (gz >= raw * 0.7) msg = 'Kaum Wiederholungen, etwa bei Zufall: gzip spart wenig.';
    else msg = 'Viele Wiederholungen: gzip spart deutlich.';
  }

  return (
    <Mini>
      <Playground
        title="Roh, minifiziert, komprimiert"
        task={<p>Wähl ein Beispiel oder tipp eigenen Text. Er wird nur komprimiert, nie ausgeführt.</p>}
        onReset={() => choose('source')}
        controls={
          <>
            <Segmented label="Beispiel: table.js" value={sample} options={SAMPLE_OPTIONS} onChange={choose} />
            <div className="pg-field">
              <label htmlFor={id}>Text</label>
              <textarea
                id={id}
                className="bgr-text"
                rows={2}
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
          </>
        }
        preview={
          !api ? (
            <p className="bgr-muted">CompressionStream gibt es in diesem Browser nicht.</p>
          ) : (
            <div className="bgr-box">
              <div className="bgr-rows">
                <Bar label="roh (UTF-8)" value={raw} max={raw} />
                {FORMATS.map((f) => (
                  <Bar key={f} label={f} value={sizes?.[f]} max={raw} />
                ))}
              </div>
            </div>
          )
        }
        result={
          api ? (
            <>
              <Stats
                label="Im Browser gemessen"
                items={[
                  { dt: 'roh', dd: fmtBytes(raw) },
                  { dt: 'gzip', dd: gz == null ? '…' : `${fmtBytes(gz)}${pct(gz)}` },
                ]}
              />
              <p aria-live="polite">{msg}</p>
            </>
          ) : undefined
        }
        note={
          <>
            Echt gemessen mit <code>CompressionStream</code>. Die API hat keine Stufe, Server komprimieren oft stärker.
          </>
        }
      />
    </Mini>
  );
}

function Bar({ label, value, max }: { label: string; value: number | null | undefined; max: number }) {
  const text = value === undefined ? '…' : value === null ? 'nicht unterstützt' : fmtBytes(value);
  const width = value == null || max === 0 ? 0 : Math.min(100, (value / max) * 100);
  return (
    <div className="bgr-row">
      <span className="bgr-row-label">{label}</span>
      <span className="bgr-track" aria-hidden="true">
        <span style={{ width: `${width}%` }} />
      </span>
      <span className="bgr-row-val">{text}</span>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. JavaScript dieser Seite                                                                 */
/* ------------------------------------------------------------------------------------------ */

interface ScriptStats {
  count: number;
  transfer: number;
  encoded: number;
  decoded: number;
  largest: { name: string; decoded: number } | null;
}

function readScripts(): ScriptStats {
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const js = entries.filter((e) => e.initiatorType === 'script' || /\.js(\?|$)/.test(new URL(e.name).pathname));
  let largest: ScriptStats['largest'] = null;
  let transfer = 0;
  let encoded = 0;
  let decoded = 0;
  for (const e of js) {
    transfer += e.transferSize;
    encoded += e.encodedBodySize;
    decoded += e.decodedBodySize;
    if (!largest || e.decodedBodySize > largest.decoded) {
      largest = { name: new URL(e.name).pathname.split('/').pop() || e.name, decoded: e.decodedBodySize };
    }
  }
  return { count: js.length, transfer, encoded, decoded, largest };
}

export function PageScriptsPlayground() {
  const [stats, setStats] = useState<ScriptStats | null>(null);
  const [supported, setSupported] = useState(true);

  const measure = () => {
    if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
      setSupported(false);
      return;
    }
    setStats(readScripts());
  };

  const ratio = stats && stats.encoded > 0 ? stats.decoded / stats.encoded : null;

  return (
    <Mini>
      <Playground
        title="Wie viel JavaScript hat diese Seite?"
        task={<p>Lies die echten Resource-Timing-Einträge aller Skripte dieser Seite.</p>}
        onReset={() => setStats(null)}
        controls={
          <button type="button" className="btn btn-primary bgr-btn" onClick={measure}>
            Skripte messen
          </button>
        }
        preview={
          !supported ? (
            <p className="bgr-muted">Resource Timing fehlt in diesem Browser.</p>
          ) : !stats ? (
            <p className="bgr-muted">Noch nicht gemessen.</p>
          ) : (
            <div className="bgr-box">
              <div className="bgr-rows">
                <Bar label="übertragen" value={stats.transfer} max={Math.max(stats.decoded, 1)} />
                <Bar label="encoded" value={stats.encoded} max={Math.max(stats.decoded, 1)} />
                <Bar label="decoded" value={stats.decoded} max={Math.max(stats.decoded, 1)} />
              </div>
              {stats.largest && (
                <p className="bgr-muted bgr-small">
                  Größte Datei: <code>{stats.largest.name}</code>, {fmtKb(stats.largest.decoded)} entpackt
                </p>
              )}
            </div>
          )
        }
        result={
          stats ? (
            <>
              <Stats
                label="Im Browser gemessen"
                items={[
                  { dt: 'Dateien', dd: String(stats.count) },
                  { dt: 'entpackt', dd: fmtKb(stats.decoded) },
                  { dt: 'Faktor', dd: ratio ? `${ratio.toLocaleString('de-DE', { maximumFractionDigits: 1 })}×` : '–' },
                ]}
              />
              <p aria-live="polite">
                {stats.count === 0
                  ? 'Keine Skript-Einträge gefunden. Vielleicht war der Puffer voll oder die Seite lädt noch.'
                  : ratio && ratio > 1.3
                    ? `Über die Leitung kamen ${fmtKb(stats.encoded)}, der Browser muss ${fmtKb(stats.decoded)} parsen und kompilieren.`
                    : 'encoded und decoded sind fast gleich: Diese Dateien kamen unkomprimiert (oder ihre Größe ist nicht sichtbar).'}
              </p>
            </>
          ) : undefined
        }
        note={
          <>
            Echte Werte dieser Seite. transferSize ist 0 bei Cache-Treffern. Im Dev-Server ist nichts minifiziert.
          </>
        }
      />
    </Mini>
  );
}
