'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/lcp-bild-layout-shifts.css';

/*
 * Drei kleine Playgrounds für performance/lcp-bild-layout-shifts.
 * 1. Bild mit und ohne Maße: echtes <img> dieser Seite, echter layout-shift-Eintrag (nur Chromium).
 *    Die Verzögerung von 1 s ist künstlich: Bis dahin hat das img noch kein src.
 * 2. LCP-Teilzeiten: reine Rechnung mit ausgedachten Beispielwerten (vereinfachtes Modell).
 * 3. IntersectionObserver in einer kleinen Scrollbox: echte Callbacks, echte Requests auf ein lokales Bild.
 */

const IMG_BASE = () => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/lcp-bild-layout-shifts/foto.svg`;

const de = (n: number, digits = 0) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const supports = (type: string) =>
  typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes ?? []).includes(type);

function Mini({ children }: { children: ReactNode }) {
  return <div className="lcpls-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Bild ohne und mit Maßen                                                                 */
/* ------------------------------------------------------------------------------------------ */

type SpaceMode = 'none' | 'attrs' | 'css';
type Phase = 'idle' | 'waiting' | 'loaded';

interface ShiftEntry extends PerformanceEntry {
  value: number;
  hadRecentInput: boolean;
  sources: { node: Node | null }[];
}

const SPACE_OPTIONS = [
  { value: 'none', label: 'nichts' },
  { value: 'attrs', label: 'width/height' },
  { value: 'css', label: 'aspect-ratio' },
] as const;


export function ImageShiftPlayground() {
  const [mode, setMode] = useState<SpaceMode>('none');
  const [phase, setPhase] = useState<Phase>('idle');
  const [src, setSrc] = useState<string | null>(null);
  const [support, setSupport] = useState<boolean | null>(null);
  const [before, setBefore] = useState<number | null>(null);
  const [after, setAfter] = useState<number | null>(null);
  const [shift, setShift] = useState<{ value: number; recent: boolean } | 'none' | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const listening = useRef(false);
  const sum = useRef<{ value: number; recent: boolean } | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => {
    if (!supports('layout-shift')) {
      setSupport(false);
      return;
    }
    setSupport(true);
    const po = new PerformanceObserver((list) => {
      if (!listening.current) return;
      for (const e of list.getEntries() as ShiftEntry[]) {
        // Nur Shifts zählen, an denen Elemente aus der Demo beteiligt sind
        if (!e.sources.some((s) => s.node && box.current?.contains(s.node))) continue;
        const prev = sum.current;
        sum.current = { value: (prev?.value ?? 0) + e.value, recent: (prev?.recent ?? false) || e.hadRecentInput };
        setShift(sum.current);
      }
    });
    po.observe({ type: 'layout-shift', buffered: false });
    return () => {
      po.disconnect();
      clearTimers();
    };
  }, []);

  const backToStart = useCallback(() => {
    clearTimers();
    listening.current = false;
    sum.current = null;
    setPhase('idle');
    setSrc(null);
    setBefore(null);
    setAfter(null);
    setShift(null);
  }, []);

  const load = () => {
    if (phase === 'waiting') return;
    if (phase === 'loaded') {
      backToStart();
      return;
    }
    setBefore(img.current ? img.current.getBoundingClientRect().height : null);
    setAfter(null);
    setShift(null);
    sum.current = null;
    setPhase('waiting');
    timers.current.push(
      window.setTimeout(() => {
        listening.current = true;
        // Neuer Query-Parameter: kein Treffer im Speicher-Cache, der Browser lädt wirklich
        setSrc(`${IMG_BASE()}?v=${Date.now()}`);
      }, 1000),
    );
  };

  const onLoad = () => {
    setPhase('loaded');
    const measure = () => {
      if (img.current) setAfter(img.current.getBoundingClientRect().height);
    };
    timers.current.push(window.setTimeout(measure, 100));
    // Shift-Einträge kommen nach dem nächsten Frame. Kommt bis dahin keiner, gab es keinen.
    timers.current.push(
      window.setTimeout(() => {
        listening.current = false;
        if (!sum.current) setShift('none');
      }, 1200),
    );
  };

  const shiftValue =
    support === false
      ? 'nicht unterstützt'
      : shift === 'none'
        ? 'kein Eintrag'
        : shift
          ? de(shift.value, 4)
          : phase === 'idle'
            ? '–'
            : 'wartet …';
  let text = 'Drück auf „Bild laden“ und behalt den Text unter dem Bild im Blick.';
  if (before !== null && after !== null)
    text =
      Math.abs(after - before) > 1
        ? 'Der Text ist gesprungen. Die Höhe stand erst fest, als das Bild da war.'
        : 'Der Text blieb stehen. Der Platz war schon reserviert.';
  else if (phase !== 'idle') text = 'Gleich kommt das Bild …';

  return (
    <MiniPlayground
      title="Bild ohne Maße: Springt der Text?"
      task="Lade das Bild erst ohne Maße, dann mit."
      onReset={() => {
        backToStart();
        setMode('none');
      }}
      controls={
        <Segmented
          label="Platz fürs Bild"
          value={mode}
          options={SPACE_OPTIONS}
          onChange={(m) => {
            backToStart();
            setMode(m);
          }}
        />
      }
      result={text}
      details={[
        {
          label: 'So wird gemessen',
          content: (
            <>
              <p>
                Auf diesem Gerät gemessen. Alles unter dem Bild rutscht mit, deshalb zählt die ganze Seite. Die Sekunde Wartezeit ist künstlich: So lange fehlt das <code>src</code>.
              </p>
              {support === false && (
                <p>
                  Dein Browser kennt <code>layout-shift</code> nicht. Den Eintrag gibt es bisher nur in Chromium.
                </p>
              )}
              {shift && shift !== 'none' && (
                <p>
                  <code>hadRecentInput</code> ist <code>{String(shift.recent)}</code>. Der Sprung zählt {shift.recent ? 'nicht ' : ''}für CLS.
                </p>
              )}
            </>
          ),
        },
      ]}
    >
      <div className="lcpls-stage">
        <button type="button" className="lcpls-btn" onClick={load} aria-disabled={phase === 'waiting' || undefined}>
          {phase === 'waiting' ? 'Lädt (1 s) …' : phase === 'loaded' ? 'Zurück auf Anfang' : 'Bild laden'}
        </button>
        <div ref={box} className="lcpls-page">
          <p className="lcpls-page-h">Neue Kollektion</p>
          {/* key: frisches Element je Modus, damit kein altes Bild stehen bleibt */}
          <img
            key={mode}
            ref={img}
            className={mode === 'css' ? 'lcpls-photo lcpls-photo-ratio' : 'lcpls-photo'}
            src={src ?? undefined}
            width={mode === 'attrs' ? 480 : undefined}
            height={mode === 'attrs' ? 270 : undefined}
            alt=""
            onLoad={onLoad}
          />
          <p className="lcpls-page-text">Springt dieser Text?</p>
        </div>
      </div>
      <Facts
        items={[
          { label: 'Bildhöhe', value: before === null ? '–' : `${de(before)} → ${after === null ? '…' : de(after)} px` },
          { label: 'layout-shift value', value: shiftValue },
        ]}
      />
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. LCP-Teilzeiten: Welche ist zu groß?                                                     */
/* ------------------------------------------------------------------------------------------ */

type PartKey = 'ttfb' | 'delay' | 'duration' | 'render';
type Parts = Record<PartKey, number>;

const PARTS: { key: PartKey; name: string; guide: number; guideText: string }[] = [
  { key: 'ttfb', name: 'TTFB', guide: 0.4, guideText: '~40 %' },
  { key: 'delay', name: 'Ladeverzögerung', guide: 0.1, guideText: 'unter 10 %' },
  { key: 'duration', name: 'Ladedauer', guide: 0.4, guideText: '~40 %' },
  { key: 'render', name: 'Renderverzögerung', guide: 0.1, guideText: 'unter 10 %' },
];

type SampleKey = 'server' | 'late' | 'big' | 'render';

// Ausgedachte Beispielwerte in ms, keine Messung
const SAMPLES: Record<SampleKey, { label: string; before: Parts; after: Parts; cause: string; fix: string }> = {
  server: {
    label: 'A: Server antwortet langsam',
    before: { ttfb: 2200, delay: 150, duration: 600, render: 150 },
    after: { ttfb: 700, delay: 150, duration: 600, render: 150 },
    cause: 'Weiterleitungen, kein CDN-Cache oder ein langsamer Server.',
    fix: 'Weiterleitungen weg, HTML cachen, Server beschleunigen.',
  },
  late: {
    label: 'B: Bild wird spät entdeckt',
    before: { ttfb: 600, delay: 1800, duration: 500, render: 100 },
    after: { ttfb: 600, delay: 50, duration: 500, render: 100 },
    cause: 'Das Bild kommt per JavaScript oder ist lazy.',
    fix: '<img> ins HTML, nicht lazy, fetchpriority="high".',
  },
  big: {
    label: 'C: Bilddatei zu groß',
    before: { ttfb: 600, delay: 100, duration: 2400, render: 100 },
    after: { ttfb: 600, delay: 100, duration: 500, render: 100 },
    cause: 'Die Datei ist viel größer als nötig.',
    fix: 'srcset/sizes, modernes Format, CDN.',
  },
  render: {
    label: 'D: Bild da, aber nicht gezeichnet',
    before: { ttfb: 600, delay: 80, duration: 400, render: 1700 },
    after: { ttfb: 600, delay: 80, duration: 400, render: 150 },
    cause: 'Blockierendes CSS/JS, ein A/B-Test oder ein Long Task.',
    fix: 'Weniger blockierendes CSS/JS, Server-Rendering, Tasks aufteilen.',
  },
};

const SAMPLE_OPTIONS = (Object.keys(SAMPLES) as SampleKey[]).map((k) => ({ value: k, label: SAMPLES[k].label }));
const SCALE = 3500; // feste Skala in ms, damit Vorher/Nachher vergleichbar bleibt
const sumParts = (p: Parts) => p.ttfb + p.delay + p.duration + p.render;

function rating(ms: number) {
  if (ms <= 2500) return 'gut';
  if (ms <= 4000) return 'verbesserungswürdig';
  return 'schlecht';
}

export function LcpPartsPlayground() {
  const [sample, setSample] = useState<SampleKey>('late');
  const [fixed, setFixed] = useState(false);
  const s = SAMPLES[sample];
  const parts = fixed ? s.after : s.before;
  const total = sumParts(parts);
  // Größter Ausreißer: Anteil am weitesten über dem Richtwert von web.dev
  const worst = PARTS.map((p) => ({ ...p, over: parts[p.key] / total - p.guide })).sort((a, b) => b.over - a.over)[0];
  // Erst ab 15 Prozentpunkten über dem Richtwert gilt ein Anteil als Ausreißer (eigene Grenze des Modells)
  const outlier = worst.over > 0.15 ? worst : null;
  const pct = (n: number) => `${(n / SCALE) * 100}%`;
  let left = 0;

  return (
    <MiniPlayground
      title="Welche Teilzeit ist zu groß?"
      task="Rate erst, was der Seite hilft. Schalt dann den Fix ein."
      onReset={() => {
        setSample('late');
        setFixed(false);
      }}
      controls={
        <>
          <Select
            label="Beispielseite (ausgedachte Werte)"
            value={sample}
            options={SAMPLE_OPTIONS}
            onChange={(v) => {
              setSample(v);
              setFixed(false);
            }}
          />
          <Toggle label="Passenden Fix anwenden" checked={fixed} onChange={setFixed} />
        </>
      }
      result={
        fixed ? (
          <>
            <strong>Fix:</strong> {s.fix} {!outlier && 'Kein Anteil liegt mehr weit über dem Richtwert.'}
          </>
        ) : outlier ? (
          <>
            <strong>{outlier.name}</strong> liegt weit über dem Richtwert ({outlier.guideText}). {s.cause}
          </>
        ) : null
      }
    >
      <div className="lcpls-box">
        <p className="lcpls-total">
          LCP <strong>{de(total / 1000, 2)} s</strong> ({rating(total)})
        </p>
        <div className="lcpls-barwrap">
          <div className="lcpls-bar" role="img" aria-label={`LCP ${de(total / 1000, 2)} Sekunden: ${PARTS.map((p) => `${p.name} ${parts[p.key]} ms`).join(', ')}`}>
            {PARTS.map((p) => {
              const w = parts[p.key];
              const el = <span key={p.key} className={`lcpls-seg lcpls-seg-${p.key}`} style={{ left: pct(left), width: pct(w) }} />;
              left += w;
              return el;
            })}
            <span className="lcpls-limit" style={{ left: pct(2500) }} />
          </div>
          <span className="lcpls-limit-label" aria-hidden="true" style={{ left: pct(2500) }}>
            2,5 s
          </span>
        </div>
        <ul className="lcpls-parts">
          {PARTS.map((p) => (
            <li key={p.key} className={p.key === outlier?.key ? 'lcpls-worst' : undefined}>
              <span className={`lcpls-key lcpls-seg-${p.key}`} aria-hidden="true" />
              <span className="lcpls-part-name">{p.name}</span>
              <span className="lcpls-ms">{de(parts[p.key])} ms</span>
              <span className="lcpls-share">{de((parts[p.key] / total) * 100)} %</span>
            </li>
          ))}
        </ul>
      </div>
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. IntersectionObserver in einer Scrollbox                                                 */
/* ------------------------------------------------------------------------------------------ */

const TILES = 10;

interface TileState {
  /** scrollTop der Box, als der Observer das Bild freigegeben hat */
  at: number;
  src: string;
}

export function LazyObserverPlayground() {
  const [margin, setMargin] = useState(0);
  // Zähler für „Zurücksetzen“: startet den Observer auch bei gleicher rootMargin neu
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState<(TileState | null)[]>(() => Array(TILES).fill(null));
  /** Indizes der Bilder, die gerade ganz oder teilweise in der Box liegen */
  const [visible, setVisible] = useState<number[]>([]);
  const [support, setSupport] = useState<boolean | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const tiles = useRef<(HTMLLIElement | null)[]>([]);
  const alive = useRef(false);

  const countVisible = useCallback(() => {
    const root = scroller.current;
    if (!root) return;
    const r = root.getBoundingClientRect();
    const idx: number[] = [];
    tiles.current.forEach((t, i) => {
      if (!t) return;
      const b = t.getBoundingClientRect();
      if (b.bottom > r.top + 1 && b.top < r.bottom - 1) idx.push(i);
    });
    setVisible(idx);
  }, []);

  // Bei jeder neuen rootMargin: zurück nach oben, alles vergessen, neuer Observer
  useLayoutEffect(() => {
    alive.current = true;
    if (typeof IntersectionObserver === 'undefined') {
      setSupport(false);
      return;
    }
    setSupport(true);
    const root = scroller.current;
    if (!root) return;
    root.scrollTop = 0;
    setLoaded(Array(TILES).fill(null));
    const stamp = Date.now();
    const io = new IntersectionObserver(
      (entries, obs) => {
        if (!alive.current) return;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.i);
          const at = Math.round(root.scrollTop);
          obs.unobserve(e.target); // einmal geladen reicht
          setLoaded((prev) => {
            if (prev[i]) return prev;
            const next = prev.slice();
            next[i] = { at, src: `${IMG_BASE()}?tile=${i}&v=${stamp}` };
            return next;
          });
        }
      },
      { root, rootMargin: `${margin}px 0px` },
    );
    tiles.current.forEach((t) => t && io.observe(t));
    countVisible();
    return () => {
      alive.current = false;
      io.disconnect();
    };
  }, [margin, run, countVisible]);

  const count = loaded.filter(Boolean).length;
  // Geladen, aber noch unterhalb des sichtbaren Bereichs: der Vorlauf durch rootMargin
  const lastVisible = visible.length ? Math.max(...visible) : -1;
  const ahead = loaded.filter((t, i) => t && i > lastVisible).length;

  return (
    <Mini>
      <Playground
        title="Wann lädt welches Bild?"
        task={<p>Scroll langsam in der Box. Dann mit rootMargin 200 px.</p>}
        onReset={() => {
          setMargin(0);
          setRun((r) => r + 1);
        }}
        controls={<Slider label="rootMargin oben und unten" value={margin} min={0} max={300} step={50} unit=" px" onChange={setMargin} />}
        preview={
          support === false ? (
            <p className="lcpls-msg" role="status">
              Dieser Browser kennt <code>IntersectionObserver</code> nicht.
            </p>
          ) : (
            <div
              ref={scroller}
              className="lcpls-scroller"
              tabIndex={0}
              role="region"
              aria-label="Scrollbox mit zehn Bildern"
              onScroll={countVisible}
            >
              <ol className="lcpls-tiles">
                {Array.from({ length: TILES }, (_, i) => {
                  const t = loaded[i];
                  return (
                    <li
                      key={i}
                      ref={(el) => {
                        tiles.current[i] = el;
                      }}
                      data-i={i}
                      className={t ? 'lcpls-tile lcpls-tile-on' : 'lcpls-tile'}
                    >
                      {/* width/height reservieren den Platz, auch solange noch kein src gesetzt ist */}
                      <img className="lcpls-thumb" src={t?.src} width={480} height={270} alt="" />
                      <span>
                        <strong>Bild {i + 1}</strong>
                        <br />
                        {t ? `geladen bei scrollTop ${de(t.at)} px` : 'wartet'}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )
        }
        computed={[
          { label: 'geladen', value: `${count} von ${TILES}` },
          { label: 'geladen, noch nicht sichtbar', value: `${ahead}`, hint: 'Vorlauf unterhalb der Box' },
        ]}
        note={
          <>
            Echte Callbacks, echte Requests. Die Box ist der <code>root</code>. <code>loading=&quot;lazy&quot;</code> nimmt viel größere Abstände.
          </>
        }
      />
    </Mini>
  );
}
