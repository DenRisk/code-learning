'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/hauptthread-long-tasks.css';

/*
 * Drei kleine Playgrounds für performance/hauptthread-long-tasks.
 * 1. Hauptthread oder Compositor: Busy-Loop fester Länge nach Klick. Eine CSS-transform-Animation
 *    läuft weiter, ein per requestAnimationFrame bewegter Punkt bleibt stehen. Gemessen: Lücke zwischen rAF-Frames.
 * 2. LoAF-Inspektor: drei feste Arbeiten (Schleife, JSON.parse, erzwungenes Layout auf eigenen Elementen),
 *    jeweils etwa 120 ms. Gezeigt wird der echte long-animation-frame-Eintrag.
 * 3. Wie viel JS? Liest die Resource-Timing-Einträge dieser Seite (encodedBodySize, decodedBodySize).
 * Alle Arbeit läuft nur nach einem Klick, nie beim Laden.
 */

const fmt = (n: number, digits = 0) => (Math.round(n * 10 ** digits) / 10 ** digits || 0).toLocaleString('de-DE', { maximumFractionDigits: digits });

function Mini({ children }: { children: ReactNode }) {
  return <div className="hlt-mini">{children}</div>;
}

/** Fester Busy-Loop: blockiert den Hauptthread für ms Millisekunden */
function busy(ms: number) {
  const end = performance.now() + ms;
  let n = 0;
  while (performance.now() < end) n++;
  return n;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Was läuft weiter?                                                                        */
/* ------------------------------------------------------------------------------------------ */

type Dur = '100' | '200' | '400';

interface BlockResult {
  dur: Dur;
  blocked: number;
  gap: number | null;
  during: number;
}

export function MainVsCompositorPlayground() {
  const [anim, setAnim] = useState(false);
  const [dur, setDur] = useState<Dur>('200');
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<BlockResult | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const frames = useRef<number[]>([]);
  const raf = useRef(0);
  const timers = useRef<number[]>([]);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    const pending = timers.current;
    return () => {
      alive.current = false;
      cancelAnimationFrame(raf.current);
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  // JS-Animation: jeder Schritt braucht den Hauptthread
  useEffect(() => {
    if (!anim) return;
    let count = 0;
    const t0 = performance.now();
    const tick = () => {
      const now = performance.now();
      frames.current.push(now);
      if (frames.current.length > 600) frames.current.splice(0, 300);
      count++;
      const track = trackRef.current;
      const dot = dotRef.current;
      if (track && dot) {
        const w = track.clientWidth - dot.offsetWidth;
        const phase = ((now - t0) / 2000) % 2;
        const p = phase < 1 ? phase : 2 - phase;
        dot.style.transform = `translateX(${Math.round(p * w)}px)`;
      }
      if (countRef.current) countRef.current.textContent = String(count);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [anim]);

  const block = () => {
    if (running || !anim) return;
    setRunning(true);
    const runDur = dur;
    // Erst nach dem Neuzeichnen blockieren, damit „Läuft …“ sichtbar ist
    timers.current.push(
      window.setTimeout(() => {
        const start = performance.now();
        busy(Number(runDur));
        const end = performance.now();
        const waitStart = performance.now();
        const check = () => {
          if (!alive.current) return;
          const before = frames.current.filter((f) => f <= start);
          const after = frames.current.filter((f) => f >= end);
          const during = frames.current.filter((f) => f > start && f < end).length;
          if (after.length >= 1 || performance.now() - waitStart > 700) {
            const last = before[before.length - 1];
            const gap = last !== undefined && after.length ? after[0] - last : null;
            setRes({ dur: runDur, blocked: end - start, gap, during });
            setRunning(false);
          } else {
            timers.current.push(window.setTimeout(check, 50));
          }
        };
        timers.current.push(window.setTimeout(check, 50));
      }, 60),
    );
  };

  const fresh = res && res.dur === dur ? res : null;
  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Pause ohne rAF-Frame', value: fresh.gap === null ? 'kein Frame' : `${fmt(fresh.gap)} ms` },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Blockiert JS die Animation?"
        task={<p>Animation einschalten, dann blockieren. Welcher Punkt bleibt stehen?</p>}
        onReset={() => {
          setAnim(false);
          setDur('200');
          setRes(null);
        }}
        controls={
          <>
            <Toggle label="Animation läuft" checked={anim} onChange={(v) => setAnim(v)} />
            <div className="hlt-row">
              <Segmented
                label="Blockade in ms"
                value={dur}
                options={[
                  { value: '100', label: '100' },
                  { value: '200', label: '200' },
                  { value: '400', label: '400' },
                ]}
                onChange={setDur}
              />
              <button type="button" className="btn btn-primary hlt-btn" onClick={block} disabled={running || !anim}>
                {running ? 'Läuft …' : 'Blockieren'}
              </button>
            </div>
          </>
        }
        preview={
          <div className="hlt-box">
            <div className="hlt-lane">
              <span className="hlt-lane-label">
                CSS <code>transform</code> (Compositor)
              </span>
              <div className="hlt-track" data-motion-demo="">
                <span className="hlt-dot hlt-dot-css" data-on={anim ? '' : undefined} />
              </div>
            </div>
            <div className="hlt-lane">
              <span className="hlt-lane-label">
                JS mit <code>requestAnimationFrame</code> (Hauptthread) · Frames: <span ref={countRef}>0</span>
              </span>
              <div className="hlt-track" ref={trackRef}>
                <span className="hlt-dot hlt-dot-js" ref={dotRef} />
              </div>
            </div>
          </div>
        }
        computed={computed}
        result={
          !anim ? (
            <p>Die Animation ist angehalten. Schalte sie ein.</p>
          ) : fresh ? (
            fresh.gap === null ? (
              <p>Kein Frame nach der Blockade. Im Hintergrund-Tab pausiert requestAnimationFrame.</p>
            ) : (
              <p>
                Blockade {fmt(fresh.blocked)} ms, {fresh.during} rAF-Frames darin: Der untere Punkt stand still. Den oberen bewegt der Compositor
                weiter.
              </p>
            )
          ) : (
            <p>Klick auf „Blockieren“. Die Seite reagiert dann {dur} ms lang auf nichts.</p>
          )
        }
        note="Auf diesem Gerät gemessen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. LoAF-Inspektor                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Work = 'loop' | 'json' | 'layout';
const WORK_MS = 120;

/** Reine Rechnung ohne DOM */
function runLoop(ms: number) {
  return busy(ms);
}

/** Parst denselben JSON-Text so oft, bis ms vorbei sind */
function parseJson(text: string, ms: number) {
  const end = performance.now() + ms;
  let n = 0;
  do {
    JSON.parse(text);
    n++;
  } while (performance.now() < end);
  return n;
}

/** Schreiben, dann lesen: jedes offsetWidth erzwingt Style und Layout */
function forceLayout(boxes: HTMLElement[], ms: number) {
  const end = performance.now() + ms;
  let n = 0;
  do {
    for (const box of boxes) {
      box.style.width = `${40 + (n % 50)}%`;
      void box.offsetWidth;
      n++;
    }
  } while (performance.now() < end);
  for (const box of boxes) box.style.width = '';
  return n;
}

function makeJson() {
  const items = Array.from({ length: 1500 }, (_, i) => ({
    id: i,
    name: `Artikel ${i}`,
    price: Math.round(i * 137) / 100,
    tags: ['neu', 'sale', 'lager'],
    stock: { warehouse: i % 7, store: i % 3 },
  }));
  return JSON.stringify(items);
}

interface LoafScript {
  invokerType: string;
  invoker: string;
  sourceFunctionName: string;
  sourceURL: string;
  duration: number;
  forcedStyleAndLayoutDuration: number;
}
interface LoafEntry extends PerformanceEntry {
  blockingDuration: number;
  renderStart: number;
  scripts: LoafScript[];
}

interface LoafResult {
  work: Work;
  measured: number;
  reps: number;
  jsonKb: number;
  entry: {
    duration: number;
    blockingDuration: number;
    scripts: number;
    script: LoafScript | null;
  } | null;
}

export function LoafInspectorPlayground() {
  const [work, setWork] = useState<Work>('loop');
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<LoafResult | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const boxesRef = useRef<HTMLDivElement>(null);
  const workRef = useRef<Work>('loop');
  const entries = useRef<LoafEntry[]>([]);
  const json = useRef<string | null>(null);
  const timers = useRef<number[]>([]);
  const alive = useRef(false);
  const runningRef = useRef(false);

  useEffect(() => {
    workRef.current = work;
  }, [work]);

  useEffect(() => {
    alive.current = true;
    const ok = typeof PerformanceObserver !== 'undefined' && !!PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame');
    setSupported(ok);
    let po: PerformanceObserver | undefined;
    if (ok) {
      po = new PerformanceObserver((list) => {
        entries.current.push(...(list.getEntries() as LoafEntry[]));
        if (entries.current.length > 50) entries.current.splice(0, 25);
      });
      po.observe({ type: 'long-animation-frame' });
    }

    // Nativer Listener direkt am Button: LoAF nennt ihn dann als invoker
    const btn = btnRef.current;
    const onRunClick = () => {
      if (runningRef.current) return;
      const w = workRef.current;
      if (w === 'json' && !json.current) json.current = makeJson();
      const boxes = Array.from(boxesRef.current?.querySelectorAll<HTMLElement>('.hlt-lbox') ?? []);
      const t0 = performance.now();
      const reps = w === 'loop' ? runLoop(WORK_MS) : w === 'json' ? parseJson(json.current ?? '[]', WORK_MS) : forceLayout(boxes, WORK_MS);
      const t1 = performance.now();
      runningRef.current = true;
      setRunning(true);
      // Der Observer meldet erst nach dem Frame: kurz warten
      timers.current.push(
        window.setTimeout(() => {
          if (!alive.current) return;
          const hit = entries.current.find((e) => e.startTime <= t0 + 1 && e.startTime + e.duration >= t1 - 1);
          const script = hit ? [...hit.scripts].sort((a, b) => b.duration - a.duration)[0] ?? null : null;
          setRes({
            work: w,
            measured: t1 - t0,
            reps,
            jsonKb: json.current ? json.current.length / 1024 : 0,
            entry: hit
              ? {
                  duration: hit.duration,
                  blockingDuration: hit.blockingDuration,
                  scripts: hit.scripts.length,
                  script: script
                    ? {
                        invokerType: script.invokerType,
                        invoker: script.invoker,
                        sourceFunctionName: script.sourceFunctionName,
                        sourceURL: script.sourceURL,
                        duration: script.duration,
                        forcedStyleAndLayoutDuration: script.forcedStyleAndLayoutDuration,
                      }
                    : null,
                }
              : null,
          });
          runningRef.current = false;
          setRunning(false);
        }, 400),
      );
    };
    btn?.addEventListener('click', onRunClick);
    const pending = timers.current;
    return () => {
      alive.current = false;
      po?.disconnect();
      btn?.removeEventListener('click', onRunClick);
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const fresh = res && res.work === work ? res : null;
  const e = fresh?.entry ?? null;
  const s = e?.script ?? null;
  const repsLabel = work === 'loop' ? 'Schleifendurchläufe' : work === 'json' ? `JSON.parse-Aufrufe (je ${fmt(fresh?.jsonKb ?? 0)} kB)` : 'erzwungene Layouts';


  const entryText = e
    ? [
        `duration: ${fmt(e.duration)}`,
        `blockingDuration: ${fmt(e.blockingDuration)}`,
        ...(s
          ? [
              `scripts[0].invokerType: '${s.invokerType}'`,
              `scripts[0].invoker: '${s.invoker}'`,
              `scripts[0].forcedStyleAndLayoutDuration: ${fmt(s.forcedStyleAndLayoutDuration)}`,
            ]
          : ['scripts: []']),
      ].join('\n')
    : '';

  return (
    <Mini>
      <Playground
        title="Was steht im LoAF-Eintrag?"
        task={<p>Starte eine Arbeit (je etwa {WORK_MS} ms). Unten steht der echte Eintrag, Zeiten in ms.</p>}
        onReset={() => {
          setWork('loop');
          setRes(null);
        }}
        controls={
          <div className="hlt-row">
            <Segmented
              label="Arbeit im Klick-Listener"
              value={work}
              options={[
                { value: 'loop', label: 'Schleife' },
                { value: 'json', label: 'JSON' },
                { value: 'layout', label: 'Layout' },
              ]}
              onChange={setWork}
            />
            <button type="button" id="hlt-loaf-run" ref={btnRef} className="btn btn-primary hlt-btn" disabled={running}>
              {running ? 'Misst …' : 'Starten'}
            </button>
          </div>
        }
        preview={
          <div className="hlt-box">
            <div className="hlt-lboxes" ref={boxesRef} aria-hidden="true">
              <div className="hlt-lbox" />
              <div className="hlt-lbox" />
              <div className="hlt-lbox" />
            </div>
            {supported === false ? (
              <p className="hlt-small">
                Dein Browser kennt den Eintragstyp <code>long-animation-frame</code> nicht (laut MDN bisher nur Chromium ab 123). Die Messung mit
                performance.now() unten gilt trotzdem.
              </p>
            ) : fresh && !e ? (
              <p className="hlt-small">Kein LoAF-Eintrag gefunden. Lief der Tab im Hintergrund? Probier es noch einmal.</p>
            ) : e ? (
              <pre className="hlt-code" aria-label="Felder des long-animation-frame-Eintrags">
                {entryText}
              </pre>
            ) : (
              <p className="hlt-small">Noch keine Messung für diese Arbeit. Der Klick blockiert die Seite etwa {WORK_MS} ms.</p>
            )}
          </div>
        }
        result={
          e ? (
            <p>
              {fmt(fresh!.reps)} {repsLabel} in {fmt(fresh!.measured)} ms.{' '}
              {fresh!.work === 'layout' && s
                ? `Davon ${fmt(s.forcedStyleAndLayoutDuration)} ms erzwungenes Style und Layout. Die Long Tasks API zeigt das nicht.`
                : fresh!.work === 'json'
                  ? `invoker nennt den Listener, nicht JSON.parse. Die Funktion darin zeigt das Performance-Panel.`
                  : `Reine Rechnung, kein erzwungenes Layout. invoker nennt den Listener, der blockiert hat.`}
            </p>
          ) : (
            <p>Achte auf blockingDuration, invoker und forcedStyleAndLayoutDuration.</p>
          )
        }
        note="Auf diesem Gerät gemessen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wie viel JavaScript lädt diese Seite?                                                    */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'js' | 'css' | 'font';
const KIND_RE: Record<Kind, RegExp> = {
  js: /\.m?js$/i,
  css: /\.css$/i,
  font: /\.(woff2?|ttf|otf)$/i,
};

interface Sizes {
  files: number;
  encoded: number;
  decoded: number;
}

function readSizes(kind: Kind): Sizes {
  const all = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const list = all.filter((r) => {
    try {
      return KIND_RE[kind].test(new URL(r.name).pathname);
    } catch {
      return false;
    }
  });
  const sum = (f: (r: PerformanceResourceTiming) => number) => list.reduce((a, r) => a + f(r), 0);
  return {
    files: list.length,
    encoded: sum((r) => r.encodedBodySize),
    decoded: sum((r) => r.decodedBodySize),
  };
}

const kb = (b: number) => `${fmt(b / 1024, b < 10240 ? 1 : 0)} kB`;

export function JsBytesPlayground() {
  const [kind, setKind] = useState<Kind>('js');
  const [sizes, setSizes] = useState<Sizes | null>(null);

  useEffect(() => {
    setSizes(readSizes(kind));
  }, [kind]);

  const max = sizes ? Math.max(sizes.encoded, sizes.decoded, 1) : 1;
  const ratio = sizes && sizes.encoded > 0 ? sizes.decoded / sizes.encoded : null;
  const label = kind === 'js' ? 'JavaScript' : kind === 'css' ? 'CSS' : 'Schriften';

  const computed: ComputedValue[] = sizes
    ? [
        { label: 'Dateien', value: String(sizes.files) },
        { label: 'Entpackt ÷ komprimiert', value: ratio === null ? '–' : `${fmt(ratio, 1)} ×` },
      ]
    : [];

  return (
    <Mini>
      <Playground
        title="Wie viel JS hat diese Seite?"
        task={<p>Vergleiche komprimiert und entpackt. Geparst wird die entpackte Größe.</p>}
        onReset={() => setKind('js')}
        controls={
          <div className="hlt-row">
            <Segmented
              label="Dateityp"
              value={kind}
              options={[
                { value: 'js', label: 'JS' },
                { value: 'css', label: 'CSS' },
                { value: 'font', label: 'Schriften' },
              ]}
              onChange={setKind}
            />
            <button type="button" className="btn btn-ghost hlt-btn" onClick={() => setSizes(readSizes(kind))}>
              Neu einlesen
            </button>
          </div>
        }
        preview={
          <div className="hlt-box">
            {sizes && sizes.files === 0 ? (
              <p className="hlt-small">Keine Einträge dieses Typs auf dieser Seite.</p>
            ) : sizes ? (
              <>
                <div className="hlt-bars">
                  <span className="hlt-bar-label">komprimiert</span>
                  <span className="hlt-bar-track">
                    <span className="hlt-bar hlt-bar-enc" style={{ width: `${(sizes.encoded / max) * 100}%` }} />
                  </span>
                  <span className="hlt-bar-val">{kb(sizes.encoded)}</span>
                  <span className="hlt-bar-label">entpackt</span>
                  <span className="hlt-bar-track">
                    <span className="hlt-bar hlt-bar-dec" style={{ width: `${(sizes.decoded / max) * 100}%` }} />
                  </span>
                  <span className="hlt-bar-val">{kb(sizes.decoded)}</span>
                </div>
              </>
            ) : (
              <p className="hlt-small">Liest die Einträge …</p>
            )}
          </div>
        }
        computed={computed}
        result={
          sizes && sizes.files > 0 ? (
            <p>
              {ratio !== null && ratio > 1.05
                ? `Komprimierung spart beim Laden. Verarbeiten muss der Browser aber ${kb(sizes.decoded)} ${label}, ${fmt(ratio, 1)}-mal so viel.`
                : kind === 'font'
                  ? 'Fast gleich groß: WOFF2 ist schon in sich komprimiert.'
                  : 'Fast gleich groß: Der Server komprimiert diese Dateien nicht.'}
            </p>
          ) : (
            <p>Wähl einen Dateityp.</p>
          )
        }
        note="Echte Resource-Timing-Einträge dieser Seite. Im Dev-Server ist JS nicht minimiert."
      />
    </Mini>
  );
}
