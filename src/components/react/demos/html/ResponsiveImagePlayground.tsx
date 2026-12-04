'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/responsive-bilder.css';

// Selbst gezeichnete SVG-Testbilder unter public/demos/responsive-bilder/.
// Jede Datei hat width/height wie ihr Name (16:10) und zeigt ihre Breite als Text.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const DIR = `${BASE}/demos/responsive-bilder/`;
const FILES = [400, 800, 1200, 1600] as const;
const X_CANDS = [
  { file: 400, density: 1 },
  { file: 800, density: 2 },
  { file: 1200, density: 3 },
] as const;

type Mode = 'w' | 'x';
type SizesKey = 'list' | '100vw' | '50vw' | 'order' | 'px' | 'auto' | 'none';

interface Entry {
  /** Media Condition, fehlt beim letzten Eintrag */
  cond?: string;
  /** Länge oder das Schlüsselwort auto */
  len: string;
}

const LIST: Entry[] = [{ cond: '(min-width: 700px)', len: '50vw' }, { len: '100vw' }];

const SIZES: Record<SizesKey, { label: string; attr: string | null; entries: Entry[]; lazy?: boolean }> = {
  list: { label: 'Passend: (min-width: 700px) 50vw, 100vw', attr: '(min-width: 700px) 50vw, 100vw', entries: LIST },
  '100vw': { label: '100vw', attr: '100vw', entries: [{ len: '100vw' }] },
  '50vw': { label: '50vw', attr: '50vw', entries: [{ len: '50vw' }] },
  order: {
    label: 'Falsch: 100vw steht zuerst',
    attr: '100vw, (min-width: 700px) 50vw',
    entries: [{ len: '100vw' }, { cond: '(min-width: 700px)', len: '50vw' }],
  },
  px: { label: 'Falsch: fest 200px', attr: '200px', entries: [{ len: '200px' }] },
  auto: {
    label: 'auto (mit loading="lazy")',
    attr: 'auto, (min-width: 700px) 50vw, 100vw',
    entries: [{ len: 'auto' }, ...LIST],
    lazy: true,
  },
  none: { label: 'sizes fehlt (ungültig)', attr: null, entries: [] },
};

interface State {
  mode: Mode;
  /** Breite des iframes in CSS-Pixeln */
  width: number;
  sizes: SizesKey;
  /** width- und height-Attribut am img */
  dims: boolean;
}

const START: State = { mode: 'w', width: 600, sizes: 'list', dims: true };
const MIN_W = 300;
const MAX_W = 1400;

const fmt = (n: number, digits = 2) => n.toLocaleString('de-DE', { maximumFractionDigits: digits, useGrouping: false });

function buildHtml(s: State, prefix: string, token: number): string {
  const q = token > 0 ? `?v=${token}` : '';
  const u = (w: number) => `${prefix}bild-${w}.svg${q}`;
  const preset = SIZES[s.sizes];
  const lines: string[] = [`<img src="${u(400)}"`];
  if (s.mode === 'w') {
    lines.push(`     srcset="${FILES.map((w) => `${u(w)} ${w}w`).join(',\n             ')}"`);
    if (preset.attr !== null) lines.push(`     sizes="${preset.attr}"`);
    if (preset.lazy) lines.push(`     loading="lazy"`);
    if (s.dims) lines.push(`     width="1600" height="1000"`);
  } else {
    lines.push(`     srcset="${u(800)} 2x, ${u(1200)} 3x"`);
    if (s.dims) lines.push(`     width="400" height="250"`);
  }
  lines.push(`     alt="Testbild, beschriftet mit der Breite der geladenen Datei">`);
  return `<article class="card">
  ${lines.join('\n  ')}
  <div class="text">
    <h2>Artikel</h2>
    <p>Ab 700px steht das Bild neben dem Text, darunter nimmt es die volle Breite ein.</p>
  </div>
</article>`;
}

function buildCss(s: State): string {
  return `.card {
  display: grid;
}
@media (min-width: 700px) {
  .card {
    grid-template-columns: 1fr 1fr;
  }
}
.card img {
  display: block;
${s.mode === 'w' ? '  width: 100%; /* Spalte füllen */' : '  max-width: 100%; /* feste Breite, höchstens die Spalte */'}
  height: auto;
}`;
}

// Nur zur Darstellung, steht nicht im gezeigten Code
// overflow: hidden verhindert eine Scrollbar im iframe, die vw und die Bildbreite um ihre Breite verfälschen würde,
// solange die Höhe des iframes noch nachgeführt wird.
const VISUAL_CSS = `:root{overflow:hidden}
body{padding:0}
.card{background:#f3eef6}
.text{padding:4px 16px 12px}
.text h2{margin:8px 0 4px;font-size:18px}
.text p{margin:0;font-size:14px}
`;

interface Measured {
  dpr: number;
  innerWidth: number;
  /** Dateibreite aus currentSrc, null solange nichts gewählt ist */
  fileW: number | null;
  currentSrc: string;
  src: string;
  complete: boolean;
  naturalWidth: number;
  renderedW: number;
  renderedH: number;
  aspect: string;
  /** Eigene Rechnung: Slot-Breite aus sizes */
  slot: number;
  /** Welcher Eintrag von sizes gegriffen hat (Text) */
  slotFrom: string;
  /** Slot ohne den Eintrag auto (falls der Browser auto nicht kennt) */
  slotNoAuto: number;
}

/** Wertet sizes so aus wie die Spezifikation: erster Eintrag ohne oder mit passender Bedingung */
function evalSizes(doc: Document, entries: Entry[], lazy: boolean, renderedW: number, skipAuto: boolean) {
  const win = doc.defaultView!;
  const len = (value: string) => {
    // Länge im iframe messen: vw bezieht sich dort auf den Viewport des iframes
    const probe = doc.createElement('div');
    probe.style.cssText = `position:absolute;left:0;top:0;height:0;visibility:hidden;width:${value}`;
    doc.body.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  for (const e of entries) {
    if (e.cond && !win.matchMedia(e.cond).matches) continue;
    if (e.len === 'auto') {
      if (skipAuto || !lazy) continue;
      return { slot: renderedW, from: 'auto = gerenderte Breite des img' };
    }
    return { slot: len(e.len), from: e.cond ? `${e.cond} ${e.len}` : e.len };
  }
  return { slot: len('100vw'), from: entries.length ? 'keiner passt: 100vw' : 'Standard 100vw' };
}

interface Cand {
  file: number;
  density: number;
}

/** Vereinfachtes Modell nach Schritt 7 der Spezifikation: erster Kandidat mit Dichte >= DPR, sonst der größte */
function pick(cands: Cand[], dpr: number): Cand {
  const sorted = [...cands].sort((a, b) => a.density - b.density);
  return sorted.find((c) => c.density >= dpr - 1e-6) ?? sorted[sorted.length - 1];
}

function candidates(mode: Mode, slot: number): Cand[] {
  if (mode === 'x') return X_CANDS.map((c) => ({ ...c }));
  return FILES.map((w) => ({ file: w, density: slot > 0 ? w / slot : Infinity }));
}

export default function ResponsiveImagePlayground() {
  const [s, setS] = useState<State>(START);
  const [token, setToken] = useState(0);
  const [m, setM] = useState<Measured | null>(null);
  const [stageW, setStageW] = useState(0);
  const [frameH, setFrameH] = useState(0);
  /** Höhe des img, solange es noch lädt (pro URL-Satz), null = nicht beobachtet */
  const [pendingH, setPendingH] = useState<number | null>(null);
  /** Größte Datei, die mit dem aktuellen URL-Satz schon geladen wurde */
  const [maxLoaded, setMaxLoaded] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<Document | null>(null);
  const keyRef = useRef('');

  // Jede Einstellung außer der Breite bekommt frische URLs: sonst nimmt der Browser
  // eine schon geladene größere Datei aus dem Speicher-Cache.
  const update = (patch: Partial<State>) => {
    setS((p) => ({ ...p, ...patch }));
    setToken((t) => t + 1);
  };
  useEffect(() => {
    setMaxLoaded(0);
    setPendingH(null);
  }, [token]);
  // Die Höhe während des Ladens gilt nur für die Breite, bei der sie gemessen wurde
  useEffect(() => {
    setPendingH(null);
  }, [s.width]);

  const html = buildHtml(s, DIR, token);
  // Im gezeigten Code ohne Pfad und ohne ?v=…
  const shownHtml = buildHtml(s, '', 0);
  const css = buildCss(s);
  const preset = SIZES[s.sizes];
  const target = s.width;
  const scale = stageW > 0 ? Math.min(1, stageW / target) : 1;

  const measureStage = useCallback(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    setStageW(stage.clientWidth);
    setFrameH(inner.offsetHeight);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const inner = innerRef.current;
    if (!stage || !inner) return;
    const ro = new ResizeObserver(measureStage);
    ro.observe(stage);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [measureStage]);

  const measure = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const img = doc.querySelector('img');
      if (!win || !img) return;
      // Layout der Lern-Seite aktualisieren, damit das iframe seine neue Breite hat
      win.frameElement?.getBoundingClientRect();
      const r = img.getBoundingClientRect();
      const lazy = img.getAttribute('loading') === 'lazy';
      const entries = img.hasAttribute('sizes') ? SIZES[s.sizes].entries : [];
      const main = evalSizes(doc, entries, lazy, r.width, false);
      const noAuto = evalSizes(doc, entries, lazy, r.width, true);
      const match = /bild-(\d+)\.svg/.exec(img.currentSrc);
      const next: Measured = {
        dpr: win.devicePixelRatio,
        innerWidth: win.innerWidth,
        fileW: match ? Number(match[1]) : null,
        currentSrc: img.currentSrc,
        src: img.src,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        renderedW: r.width,
        renderedH: r.height,
        aspect: win.getComputedStyle(img).aspectRatio,
        slot: main.slot,
        slotFrom: main.from,
        slotNoAuto: noAuto.slot,
      };
      if (!next.complete || next.naturalWidth === 0) setPendingH((h) => (h === null ? r.height : h));
      if (next.complete && next.fileW && next.naturalWidth > 0) setMaxLoaded((x) => Math.max(x, next.fileW!));
      const key = JSON.stringify(next);
      if (key !== keyRef.current) {
        keyRef.current = key;
        setM(next);
      }
    },
    [s.sizes],
  );

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      measure(doc);
    },
    [measure],
  );

  // Das Bild lädt nach dem Rendern, und beim Ändern der Breite wählt der Browser evtl. neu.
  // Beides meldet LivePreview nicht zuverlässig (die Höhe bleibt gleich). Deshalb regelmäßig messen.
  useEffect(() => {
    const timer = window.setInterval(() => {
      measureStage();
      if (docRef.current) measure(docRef.current);
    }, 400);
    return () => window.clearInterval(timer);
  }, [measure, measureStage]);

  const loaded = m !== null && m.fileW !== null && m.complete && m.naturalWidth > 0;
  const cands = m ? candidates(s.mode, m.slot) : [];
  const expected = m ? pick(cands, m.dpr) : null;
  const expected2 = m ? pick(cands, 2) : null;
  const needed = m ? m.renderedW * m.dpr : 0;
  // Bei w-Deskriptoren ist naturalWidth = Dateibreite / Dichte = Slot-Breite, mit der der Browser gerechnet hat
  const browserSlot = loaded && s.mode === 'w' ? m.naturalWidth : null;

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'img.currentSrc',
          value: m.fileW ? `bild-${m.fileW}.svg` : 'noch leer',
          hint: m.fileW ? (loaded ? 'die Datei, die gerade angezeigt wird' : 'lädt noch …') : 'Der Browser hat noch keine Datei gewählt oder geladen.',
        },
        { label: 'img.src', value: 'bild-400.svg', hint: 'bleibt das src-Attribut, egal welche Datei geladen ist' },
        { label: 'devicePixelRatio', value: fmt(m.dpr, 3), hint: 'im iframe gemessen (window.devicePixelRatio)' },
        { label: 'Gerenderte Breite', value: `${fmt(m.renderedW)}px`, hint: 'getBoundingClientRect() des img' },
        ...(s.mode === 'w'
          ? [
              {
                label: 'Slot aus sizes (eigene Rechnung)',
                value: `${fmt(m.slot)}px`,
                hint: `Eintrag: ${m.slotFrom}. Gemessen mit matchMedia und einem Messelement im iframe.`,
              },
            ]
          : []),
        {
          label: 'img.naturalWidth',
          value: loaded ? `${m.naturalWidth}px` : '0 (nicht geladen)',
          hint:
            s.mode === 'w'
              ? 'Dateibreite geteilt durch die Dichte. Bei w-Deskriptoren ist das die Slot-Breite, mit der der Browser gerechnet hat.'
              : 'Dateibreite geteilt durch die Dichte (1x, 2x, 3x)',
        },
        {
          label: 'aspect-ratio (berechnet)',
          value: m.aspect,
          hint: s.dims ? 'aus width und height: Platz ist vor dem Laden reserviert' : 'ohne width/height: erst nach dem Laden bekannt',
        },
        {
          label: 'Höhe während des Ladens',
          value: pendingH === null ? 'nicht beobachtet' : `${fmt(pendingH)}px`,
          hint:
            pendingH === null
              ? 'Das Bild war schon da, bevor gemessen wurde.'
              : !loaded
                ? 'lädt noch …'
                : Math.abs(pendingH - m.renderedH) > 1
                  ? `Danach ${fmt(m.renderedH)}px: Beim Laden ist der Text darunter gesprungen (Layout Shift).`
                  : 'Gleiche Höhe wie nach dem Laden: Der Platz war reserviert.',
        },
      ]
    : [];

  const sizesOpts = (Object.keys(SIZES) as SizesKey[]).map((k) => ({ value: k, label: SIZES[k].label }));

  return (
    <Playground
      title="Welche Datei lädt der Browser?"
      task={
        <p>
          Die Vorschau ist ein eigenes Dokument mit einem <code>&lt;img srcset sizes&gt;</code>. Zieh die Breite des
          iframes und beobachte <code>currentSrc</code>. Probier dann die falschen <code>sizes</code>-Werte und den Modus
          mit <code>x</code>-Deskriptoren. Zum Schluss: Zieh das iframe breit, dann wieder schmal.
        </p>
      }
      onReset={() => {
        setS(START);
        setToken((t) => t + 1);
      }}
      controls={
        <>
          <Segmented
            label="Deskriptoren"
            value={s.mode}
            options={[
              { value: 'w', label: 'w + sizes' },
              { value: 'x', label: 'x (Dichte)' },
            ]}
            onChange={(v) => update({ mode: v })}
          />
          <Slider label="Breite des iframes" value={s.width} min={MIN_W} max={MAX_W} step={10} unit="px" onChange={(v) => setS((p) => ({ ...p, width: v }))} />
          {s.mode === 'w' && <Select label="sizes" value={s.sizes} options={sizesOpts} onChange={(v) => update({ sizes: v })} />}
          <Toggle label="width und height am img" hint="reserviert Platz vor dem Laden" checked={s.dims} onChange={(v) => update({ dims: v })} />
          <button type="button" className="btn btn-ghost rb-reload" onClick={() => setToken((t) => t + 1)}>
            Bild mit frischen URLs laden
          </button>
          <p className="rb-reload-hint">Hängt ?v=… an die URLs. So spielt der Cache keine Rolle.</p>
        </>
      }
      previewLabel={`Vorschau: iframe ${target}px breit`}
      preview={
        <div ref={stageRef} className="rb-stage">
          <div className="rb-scaler" style={{ height: frameH > 0 ? frameH * scale : undefined }}>
            <div ref={innerRef} className="rb-inner" style={{ width: `${target}px`, transform: scale < 1 ? `scale(${scale})` : undefined }}>
              <LivePreview title="Vorschau: Bild mit srcset und sizes" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={140} onRender={onRender} />
            </div>
          </div>
          {scale < 1 && (
            <p className="rb-scale-note">
              Auf {Math.round(scale * 100)} % verkleinert angezeigt. Das iframe ist trotzdem {target}px breit.
            </p>
          )}
        </div>
      }
      aside={m ? <Candidates mode={s.mode} cands={cands} m={m} expected={expected} loaded={loaded} needed={needed} /> : null}
      computed={computed}
      result={
        m ? (
          <Explain
            s={s}
            m={m}
            preset={preset}
            loaded={loaded}
            expected={expected}
            expected2={expected2}
            needed={needed}
            maxLoaded={maxLoaded}
            browserSlot={browserSlot}
          />
        ) : null
      }
      code={[
        { lang: 'html', code: shownHtml },
        { lang: 'css', code: css },
      ]}
      note={
        <>
          Gemessen wird im iframe: <code>img.currentSrc</code>, <code>naturalWidth</code>, <code>getBoundingClientRect()</code>,{' '}
          <code>devicePixelRatio</code> und das berechnete <code>aspect-ratio</code>. Die Slot-Breite rechnet die Demo selbst
          aus <code>sizes</code> (mit <code>matchMedia</code> im iframe). Die erwartete Datei folgt einem vereinfachten Modell:
          kleinster Kandidat mit Dichte ≥ <code>devicePixelRatio</code>. Die Testbilder sind SVGs mit fester Breite, damit
          du siehst, welche Datei kommt. Sie liegen unter <code>/demos/responsive-bilder/</code>. Das iframe hat kein{' '}
          <code>allow-scripts</code>: Laut Spezifikation wird <code>loading=&quot;lazy&quot;</code> dann nicht verzögert.
          Farben und Abstände der Vorschau stehen nicht im gezeigten Code.
        </>
      }
    />
  );
}

function Candidates({
  mode,
  cands,
  m,
  expected,
  loaded,
  needed,
}: {
  mode: Mode;
  cands: Cand[];
  m: Measured;
  expected: Cand | null;
  loaded: boolean;
  needed: number;
}) {
  const titleId = useId();
  const maxPx = Math.max(1600, needed);
  const file = loaded && m.fileW ? m.fileW : null;
  return (
    <div className="rb-cands">
      {/* Überschrift außerhalb der scrollbaren Tabelle, damit sie auf schmalen Bildschirmen umbricht */}
      <p className="rb-cands-title" id={titleId}>
        Kandidaten aus srcset bei devicePixelRatio {fmt(m.dpr, 3)}
        {mode === 'w' ? `, Slot ${fmt(m.slot)}px` : ''}
      </p>
      <div className="rb-cands-scroll" tabIndex={0} role="region" aria-labelledby={titleId}>
        <table aria-labelledby={titleId}>
          <thead>
            <tr>
              <th scope="col">Datei</th>
              <th scope="col">Deskriptor</th>
              <th scope="col">Dichte</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {cands.map((c) => {
              const isLoaded = m.fileW === c.file;
              const isExp = expected?.file === c.file;
              return (
                <tr key={c.file} data-loaded={isLoaded}>
                  <td className="rb-num">bild-{c.file}.svg</td>
                  <td className="rb-num">{mode === 'w' ? `${c.file}w` : `${c.density}x`}</td>
                  <td className="rb-num">
                    {mode === 'w' ? `${c.file} / ${fmt(m.slot, 1)} = ${fmt(c.density)}x` : `${c.density}x`}
                    {c.density >= m.dpr - 1e-6 ? ' ≥ DPR' : ' < DPR'}
                  </td>
                  <td>
                    {isLoaded && (
                      <span className="rb-tag" data-kind="loaded">
                        {loaded ? 'geladen' : 'gewählt, lädt'}
                      </span>
                    )}
                    {isExp && (
                      <span className="rb-tag" data-kind="exp">
                        erwartet
                      </span>
                    )}
                    {!isLoaded && !isExp && '–'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div
        className="rb-meter"
        role="img"
        aria-label={`Benötigt: ${fmt(needed)} Pixel Breite. ${file ? `Geladene Datei: ${file} Pixel breit.` : 'Noch keine Datei geladen.'}`}
      >
        <div className="rb-meter-row">
          <span>Benötigt: {fmt(needed, 0)}px</span>
          <span className="rb-meter-track">
            <span className="rb-meter-bar" style={{ width: `${(needed / maxPx) * 100}%` }} />
          </span>
        </div>
        <div className="rb-meter-row">
          <span>Datei: {file ? `${file}px` : '–'}</span>
          <span className="rb-meter-track">
            {file && <span className="rb-meter-bar" data-kind="file" style={{ width: `${(file / maxPx) * 100}%` }} />}
          </span>
        </div>
      </div>
    </div>
  );
}

function Explain({
  s,
  m,
  preset,
  loaded,
  expected,
  expected2,
  needed,
  maxLoaded,
  browserSlot,
}: {
  s: State;
  m: Measured;
  preset: (typeof SIZES)[SizesKey];
  loaded: boolean;
  expected: Cand | null;
  expected2: Cand | null;
  needed: number;
  maxLoaded: number;
  browserSlot: number | null;
}) {
  const parts: ReactNode[] = [];
  const dpr = fmt(m.dpr, 3);

  if (s.mode === 'w') {
    parts.push(
      <p key="slot">
        <strong>Rechnung:</strong> Aus <code>sizes</code> greift <code>{m.slotFrom}</code>, also ein Slot von{' '}
        {fmt(m.slot)}px. Bei devicePixelRatio {dpr} braucht der Slot {fmt(m.slot * m.dpr)} Bildpunkte. Jede Datei bekommt
        die Dichte <em>Breite / Slot</em>. Erwartet wird die kleinste mit Dichte ≥ {dpr}:{' '}
        <strong>bild-{expected?.file}.svg</strong>.
      </p>,
    );
    if (Math.abs(m.slot - m.renderedW) > 2) {
      parts.push(
        <p key="mismatch">
          <code>sizes</code> sagt {fmt(m.slot)}px, das Bild ist aber {fmt(m.renderedW)}px breit.{' '}
          {m.slot > m.renderedW
            ? 'Der Browser lädt deshalb mehr Pixel als nötig.'
            : 'Der Browser lädt deshalb zu wenige Pixel, das Bild wird hochskaliert und auf einem echten Foto unscharf.'}{' '}
          Er glaubt <code>sizes</code>, weil er die Datei auswählt, bevor das CSS fertig ist.
          {s.sizes === 'order' && (
            <>
              {' '}
              Hier liegt es an der Reihenfolge: Ein Eintrag ohne Bedingung greift sofort, alles danach wird ignoriert.
            </>
          )}
          {s.sizes === 'none' && (
            <>
              {' '}
              Ohne <code>sizes</code> rechnet der Browser mit <code>100vw</code>. Mit <code>w</code>-Deskriptoren ist das
              fehlende Attribut laut Spezifikation ungültig.
            </>
          )}
        </p>,
      );
    } else if (s.sizes === 'auto') {
      parts.push(
        <p key="auto">
          Mit <code>sizes=&quot;auto&quot;</code> nimmt der Browser die gerenderte Breite des Bildes. Das geht nur bei{' '}
          <code>loading=&quot;lazy&quot;</code>: Dann steht das Layout fest, bevor das Bild lädt.
        </p>,
      );
    }
  } else {
    parts.push(
      <p key="x">
        <strong>x-Deskriptoren:</strong> Es zählt nur devicePixelRatio ({dpr}). Das <code>src</code> zählt als{' '}
        <code>1x</code>. Erwartet: <strong>bild-{expected?.file}.svg</strong>. Die Breite des iframes ändert daran nichts,
        probier es aus. Passend für Bilder mit fester Breite, etwa Logos oder Avatare.
      </p>,
    );
  }

  if (m.dpr !== 2 && expected2) {
    parts.push(
      <p key="dpr2">
        <strong>Bei devicePixelRatio 2 (berechnet, nicht gemessen):</strong>{' '}
        {s.mode === 'w' ? <>Slot {fmt(m.slot)}px × 2 = {fmt(m.slot * 2)} Bildpunkte. </> : null}
        Nach demselben Modell käme <strong>bild-{expected2.file}.svg</strong>.
      </p>,
    );
  }

  if (loaded && m.fileW) {
    const ratio = m.fileW / Math.max(1, needed);
    parts.push(
      ratio > 1.25 ? (
        <p key="big" className="rb-check" data-kind="bad">
          <strong>Zu groß:</strong> Die Datei ist {fmt(ratio, 1)}-mal so breit wie nötig ({m.fileW} statt{' '}
          {fmt(needed, 0)} Bildpunkte). Bei gleichem Seitenverhältnis sind das etwa {fmt(ratio * ratio, 1)}-mal so viele Pixel.
        </p>
      ) : ratio < 0.95 ? (
        <p key="small" className="rb-check" data-kind="bad">
          <strong>Zu klein:</strong> Die Datei hat {m.fileW} Bildpunkte Breite, gebraucht werden {fmt(needed, 0)}. Ein Foto
          würde unscharf.
        </p>
      ) : (
        <p key="ok" className="rb-check">
          <strong>Passt:</strong> {m.fileW} Bildpunkte für {fmt(needed, 0)} benötigte.
        </p>
      ),
    );
  }

  if (loaded && m.fileW && expected && m.fileW !== expected.file) {
    const cached = m.fileW > expected.file && maxLoaded >= m.fileW;
    const autoUnsupported = s.sizes === 'auto' && browserSlot !== null && Math.abs(browserSlot - m.slot) > 1.5;
    parts.push(
      <p key="diff" className="rb-check" data-kind="bad">
        <strong>Hinweis:</strong> Der Browser hat bild-{m.fileW}.svg gewählt, das Modell erwartet bild-{expected.file}.svg.{' '}
        {autoUnsupported ? (
          <>
            Laut <code>naturalWidth</code> rechnet er mit einem Slot von {browserSlot}px statt {fmt(m.slot)}px. Dein Browser
            kennt <code>sizes=&quot;auto&quot;</code> offenbar nicht und nimmt den nächsten Eintrag ({fmt(m.slotNoAuto)}px).
          </>
        ) : cached ? (
          <>
            Mit diesen URLs war bild-{m.fileW}.svg schon geladen. Die Spezifikation erlaubt, dann die größere Datei zu
            behalten, statt eine kleinere neu zu laden. Klick „Bild mit frischen URLs laden“.
          </>
        ) : m.fileW < expected.file ? (
          <>
            Ein möglicher Grund: Nach einer Änderung (z.B. Zoom oder neuer devicePixelRatio) hat er nicht neu gewählt.
            Die Spezifikation erlaubt ihm, darauf zu reagieren, verlangt es aber nicht. Klick „Bild mit frischen
            URLs laden“ und vergleiche.
          </>
        ) : (
          <>
            Die Spezifikation beschreibt eine Standardwahl, Browser dürfen aber z.B. vorhandene Dateien bevorzugen. Klick
            „Bild mit frischen URLs laden“ und vergleiche.
          </>
        )}
      </p>,
    );
  }
  return <>{parts}</>;
}
