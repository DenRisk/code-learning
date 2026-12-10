'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/inp-verbessern.css';

/*
 * Vier kleine Playgrounds für performance/inp-verbessern.
 * Alle Werte sind auf diesem Gerät gemessen (performance.now, event.timeStamp, Event Timing).
 * Blockierende Arbeit läuft nur nach einem Klick und höchstens 400 ms am Stück.
 * Der Web Worker entsteht aus festem Code (WORKER_SRC) per Blob-URL, nie aus Eingaben.
 */

/* ------------------------------------------------------------------------------------------ */
/* Gemeinsames                                                                                */
/* ------------------------------------------------------------------------------------------ */

const de = (n: number, digits = 0) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
const ms = (n: number) => `${de(Math.round(n))} ms`;

/** Blockiert den Hauptthread für duration Millisekunden (absichtlich) */
function busy(duration: number) {
  const end = performance.now() + duration;
  while (performance.now() < end) {
    // absichtlich blockieren
  }
}

interface SchedulerLike {
  yield?: () => Promise<void>;
}
const scheduler = () => (globalThis as unknown as { scheduler?: SchedulerLike }).scheduler;
const hasYield = () => typeof scheduler()?.yield === 'function';
const timeout0 = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Feature Detection mit Rückfall, wie auf web.dev empfohlen */
function yieldToMain(): Promise<void> {
  const s = scheduler();
  if (s?.yield) return s.yield();
  return timeout0();
}

interface EventEntry extends PerformanceEntry {
  processingStart: number;
  processingEnd: number;
  interactionId?: number;
  target: Node | null;
}

const supports = (type: string) =>
  typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes ?? []).includes(type);

/** Kompakter Rahmen: Titel und Zurücksetzen in einer Zeile */
function Mini({ children }: { children: ReactNode }) {
  return <div className="inpv-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Job am Stück oder aufgeteilt: Wann kommt der zweite Tipp dran?                      */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'block' | 'timeout' | 'yield';
const JOB = 400; // ms Arbeit insgesamt
const CHUNK = 50; // ms pro Häppchen
const FOREIGN = 8; // fremde Tasks
const FOREIGN_MS = 10; // ms pro fremder Task

interface Seg {
  s: number;
  e: number;
  kind: 'job' | 'foreign';
}
interface JobState {
  t0: number;
  end: number | null;
  segs: Seg[];
  foreignDone: number;
  foreignBefore: number;
  /** Zeitpunkt des Tipps (event.timeStamp) und Start des Handlers, relativ zu t0 */
  tap: { at: number; ran: number } | null;
}
interface JobResult {
  mode: Mode;
  fallback: boolean;
  foreign: boolean;
  end: number;
  segs: Seg[];
  foreignBefore: number;
  tap: { at: number; ran: number } | null;
}

export function YieldingPlayground() {
  const [mode, setMode] = useState<Mode>('timeout');
  const [foreign, setForeign] = useState(true);
  const [yieldOk, setYieldOk] = useState(true);
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<JobResult | null>(null);
  const [miss, setMiss] = useState(false);
  const job = useRef<JobState | null>(null);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    setYieldOk(hasYield());
    return () => {
      alive.current = false;
    };
  }, []);

  const start = async () => {
    if (job.current && job.current.end === null) return;
    const t0 = performance.now();
    const st: JobState = { t0, end: null, segs: [], foreignDone: 0, foreignBefore: 0, tap: null };
    job.current = st;
    const m = mode;
    const f = foreign;
    const fallback = m === 'yield' && !hasYield();
    setMiss(false);
    setRunning(true);
    // Simuliertes fremdes Skript: kleine Tasks, die schon in der Warteschlange stehen
    if (f) {
      for (let i = 0; i < FOREIGN; i++) {
        setTimeout(() => {
          const s = performance.now();
          busy(FOREIGN_MS);
          st.segs.push({ s: s - t0, e: performance.now() - t0, kind: 'foreign' });
          st.foreignDone++;
        }, 0);
      }
    }
    let done = 0;
    while (done < JOB) {
      const s = performance.now();
      const d = Math.min(CHUNK, JOB - done);
      busy(d);
      st.segs.push({ s: s - t0, e: performance.now() - t0, kind: 'job' });
      done += d;
      if (done >= JOB || m === 'block') continue;
      if (m === 'yield' && !fallback) await scheduler()!.yield!();
      else await timeout0();
    }
    st.end = performance.now() - t0;
    st.foreignBefore = st.foreignDone;
    // Kurz warten: Ein Tipp während eines Blocks und restliche fremde Tasks kommen erst danach dran
    await new Promise((r) => setTimeout(r, 250));
    if (!alive.current || job.current !== st) return;
    setRunning(false);
    setRes({ mode: m, fallback, foreign: f, end: st.end, segs: [...st.segs], foreignBefore: st.foreignBefore, tap: st.tap });
  };

  const tap = (e: MouseEvent<HTMLButtonElement>) => {
    const now = performance.now();
    const st = job.current;
    // event.timeStamp: wann der Browser das Ereignis erzeugt hat (wie startTime bei Event Timing)
    const at = e.timeStamp;
    if (!st || at < st.t0 || (st.end !== null && at > st.t0 + st.end) || st.tap) {
      setMiss(true);
      return;
    }
    st.tap = { at: at - st.t0, ran: now - st.t0 };
  };

  const reset = () => {
    setMode('timeout');
    setForeign(true);
    setRes(null);
    setMiss(false);
  };

  const r = res;
  const max = Math.max(JOB + FOREIGN * FOREIGN_MS + 60, ...(r ? r.segs.map((x) => x.e) : [0]), r?.tap ? r.tap.ran : 0);
  const pct = (v: number) => `${(v / max) * 100}%`;
  const wait = r?.tap ? r.tap.ran - r.tap.at : null;

  const computed: ComputedValue[] = [
    { label: 'Wartezeit Tipp 2', value: wait !== null ? ms(wait) : '–' },
    { label: 'Job fertig nach', value: r ? ms(r.end) : '–' },
    { label: 'Fremde vorher', value: r ? (r.foreign ? `${r.foreignBefore} von ${FOREIGN}` : 'aus') : '–' },
  ];

  let text = 'Tippe 1 und sofort danach 2.';
  if (running) text = 'Job läuft …';
  else if (miss) text = 'Tipp 2 kam nicht während des Jobs. Tippe 2 gleich nach 1.';
  else if (r && !r.tap) text = 'Kein Tipp 2 während des Jobs. Tippe 2 gleich nach 1.';
  else if (r && r.mode === 'block') text = 'Am Stück: Tipp 2 wartet bis zum Ende des Jobs.';
  else if (r && r.foreign && r.foreignBefore > 0) text = 'Tipp 2 kam schnell dran. Die fremden Tasks liefen vor dem Rest des Jobs.';
  else if (r && r.foreign) text = 'Tipp 2 kam schnell dran, und der Job lief vor den fremden Tasks weiter.';
  else if (r) text = 'Tipp 2 kam nach höchstens einem Häppchen dran.';

  return (
    <Mini>
      <Playground
        title="Wann kommt Tipp 2 dran?"
        task={<p>{JOB} ms Job. Tippe 1, dann sofort 2.</p>}
        onReset={reset}
        controls={
          <>
            <Segmented
              label="Job aufteilen mit"
              value={mode}
              options={[
                { value: 'block', label: 'gar nicht' },
                { value: 'timeout', label: 'setTimeout' },
                { value: 'yield', label: yieldOk ? 'yield()' : 'yield() fehlt' },
              ]}
              onChange={setMode}
            />
            <Toggle label={`Fremde Tasks (${FOREIGN} × ${FOREIGN_MS} ms)`} checked={foreign} onChange={setForeign} />
          </>
        }
        preview={
          <div className="inpv-stage">
            <div className="inpv-btns">
              <button type="button" className="inpv-btn" onClick={start} aria-disabled={running || undefined}>
                1 Job starten
              </button>
              <button type="button" className="inpv-btn inpv-btn-2" onClick={tap}>
                2 Tipp mich
              </button>
            </div>
            <div
              className="inpv-bar"
              role="img"
              aria-label={
                r
                  ? `Zeitachse: Job fertig nach ${ms(r.end)}${wait !== null ? `, Tipp 2 wartete ${ms(wait)}` : ''}${r.foreign ? `, ${r.foreignBefore} fremde Tasks vor Jobende` : ''}`
                  : 'Noch kein Job gelaufen'
              }
            >
              {r?.segs.map((x, i) => (
                <span key={i} className={`inpv-seg inpv-seg-${x.kind}`} style={{ left: pct(x.s), width: `max(1px, ${pct(x.e - x.s)})` }} />
              ))}
              {r?.tap && (
                <>
                  <span className="inpv-wait" style={{ left: pct(r.tap.at), width: pct(Math.max(0, r.tap.ran - r.tap.at)) }} />
                  <span className="inpv-tap" style={{ left: pct(r.tap.ran) }} />
                </>
              )}
            </div>
            <p className="inpv-legend" aria-hidden="true">
              <span className="inpv-key inpv-seg-job" /> Job <span className="inpv-key inpv-seg-foreign" /> fremd <span className="inpv-key inpv-key-wait" /> Tipp 2 wartet
            </p>
          </div>
        }
        computed={computed}
        result={<p role="status">{text}</p>}
        note={
          <>
            Auf diesem Gerät gemessen. Häppchen à {`${CHUNK}\u00A0ms`}, fremde Tasks simuliert.
            {!yieldOk && ' scheduler.yield() fehlt hier, der Rückfall ist setTimeout.'}
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Erst Rückmeldung, dann Arbeit                                                           */
/* ------------------------------------------------------------------------------------------ */

type FMode = 'sync' | 'yield' | 'raf';
const WORK = 200;
const INTERACTION_EVENTS = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup'];

/** Wartet bis nach dem nächsten Frame: rAF, darin setTimeout (Muster von web.dev). Rückfall, falls rAF ruht. */
function afterNextFrame(): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    requestAnimationFrame(() => setTimeout(finish, 0));
    setTimeout(finish, 1000); // Hintergrund-Tab: rAF läuft nicht
  });
}

export function FeedbackFirstPlayground() {
  const [mode, setMode] = useState<FMode>('sync');
  const [support, setSupport] = useState<boolean | null>(null);
  const [dur, setDur] = useState<number | null>(null);
  const [doneAfter, setDoneAfter] = useState<number | null>(null);
  const [lastMode, setLastMode] = useState<FMode | null>(null);
  const [tooShort, setTooShort] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const busyNow = useRef(false);
  const groups = useRef(new Map<number, number>());
  const lastId = useRef(0);
  const lastEntryAt = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    if (!supports('event')) {
      setSupport(false);
      return () => {
        alive.current = false;
      };
    }
    setSupport(true);
    const po = new PerformanceObserver((list) => {
      for (const e of list.getEntries() as EventEntry[]) {
        if (!e.target || !btn.current?.contains(e.target)) continue;
        if (!INTERACTION_EVENTS.includes(e.name) || !e.interactionId) continue;
        // pointerdown, pointerup und click (bzw. keydown und keyup) gehören zu einer Interaktion
        const d = Math.max(groups.current.get(e.interactionId) ?? 0, e.duration);
        groups.current.set(e.interactionId, d);
        if (e.interactionId >= lastId.current) {
          lastId.current = e.interactionId;
          lastEntryAt.current = performance.now();
          setDur(d);
          setTooShort(false);
        }
      }
    });
    // 16 ms ist das Minimum, Standard wären 104 ms
    po.observe({ type: 'event', durationThreshold: 16, buffered: false } as PerformanceObserverInit);
    return () => {
      alive.current = false;
      po.disconnect();
      window.clearTimeout(timer.current);
    };
  }, []);

  const save = async (e: MouseEvent<HTMLButtonElement>) => {
    if (busyNow.current) return;
    busyNow.current = true;
    const stamp = e.timeStamp;
    const m = mode;
    // Rückmeldung direkt ins DOM, damit sie im nächsten Bild steht
    if (status.current) status.current.textContent = 'Speichert …';
    if (m === 'yield') await yieldToMain();
    else if (m === 'raf') await afterNextFrame();
    busy(WORK);
    if (status.current) status.current.textContent = 'Gespeichert';
    const after = performance.now() - stamp;
    busyNow.current = false;
    if (!alive.current) return;
    setDoneAfter(after);
    setLastMode(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (lastEntryAt.current < stamp) setTooShort(true);
    }, 1200);
  };

  const reset = () => {
    setMode('sync');
    setDur(null);
    setDoneAfter(null);
    setLastMode(null);
    setTooShort(false);
    if (status.current) status.current.textContent = 'Bereit';
  };

  const computed: ComputedValue[] = [
    { label: 'Interaktion', value: tooShort ? 'unter 16 ms' : dur !== null ? ms(dur) : '–' },
    { label: 'Arbeit fertig nach', value: doneAfter !== null ? ms(doneAfter) : '–' },
  ];

  const text =
    lastMode === null
      ? 'Noch nicht gespeichert.'
      : dur === null && !tooShort
        ? 'Warte auf den Event-Timing-Eintrag …'
        : lastMode === 'sync'
          ? '„Speichert …“ war nie zu sehen. Die Interaktion dauert so lange wie die Arbeit.'
          : 'Erst kam das Bild mit „Speichert …“. Die Arbeit lief danach und zählt nicht mit.';

  return (
    <Mini>
      <Playground
        title="Erst Rückmeldung, dann Arbeit"
        task={<p>Der Handler arbeitet {WORK} ms. Tippe auf Speichern und vergleich die Varianten.</p>}
        onReset={reset}
        controls={
          <Segmented
            label="Nach dem Feedback"
            value={mode}
            options={[
              { value: 'sync', label: 'gleich weiter' },
              { value: 'yield', label: 'yieldToMain()' },
              { value: 'raf', label: 'rAF + setTimeout' },
            ]}
            onChange={setMode}
          />
        }
        preview={
          support === false ? (
            <p className="inpv-msg" role="status">
              Dieser Browser kennt den Eintragstyp <code>event</code> (Event Timing) nicht.
            </p>
          ) : (
            <div className="inpv-stage inpv-row">
              <button ref={btn} type="button" className="inpv-btn" onClick={save}>
                Speichern
              </button>
              <span ref={status} className="inpv-status">
                Bereit
              </span>
            </div>
          )
        }
        computed={computed}
        result={<p role="status">{text}</p>}
        note={<>Auf diesem Gerät gemessen: event-Eintrag bis zum nächsten Bild, auf 8 ms gerundet.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. und 4. Web Worker                                                                       */
/* ------------------------------------------------------------------------------------------ */

// Fester Code für den Worker. Es fließt keine Eingabe hinein.
const WORKER_SRC = `
function isPrime(n) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
function countPrimes(ms) {
  const end = performance.now() + ms;
  let n = 2, count = 0;
  while (performance.now() < end) { if (isPrime(n)) count++; n++; }
  return count;
}
self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'ping') self.postMessage({ type: 'ping' });
  if (m.type === 'primes') self.postMessage({ type: 'primes', count: countPrimes(m.ms) });
  if (m.type === 'buffer') self.postMessage({ type: 'buffer', bytes: m.buffer.byteLength });
};
`;

function isPrime(n: number) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
function countPrimes(duration: number) {
  const end = performance.now() + duration;
  let n = 2;
  let count = 0;
  while (performance.now() < end) {
    if (isPrime(n)) count++;
    n++;
  }
  return count;
}

interface WorkerReply {
  type: 'ping' | 'primes' | 'buffer';
  count?: number;
  bytes?: number;
}

/** Ein Worker pro Playground, erst beim ersten Klick erzeugt. Beim Aushängen beendet, URL freigegeben. */
function useDemoWorker() {
  const ref = useRef<{ worker: Worker; url: string; waiting: Map<string, (r: WorkerReply) => void> } | null>(null);
  const [error, setError] = useState(false);

  useEffect(
    () => () => {
      if (ref.current) {
        ref.current.worker.terminate();
        URL.revokeObjectURL(ref.current.url);
        ref.current = null;
      }
    },
    [],
  );

  const ensure = useCallback(async () => {
    if (!ref.current) {
      const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
      const worker = new Worker(url);
      const waiting = new Map<string, (r: WorkerReply) => void>();
      worker.onmessage = (e: MessageEvent<WorkerReply>) => {
        const fn = waiting.get(e.data.type);
        waiting.delete(e.data.type);
        fn?.(e.data);
      };
      worker.onerror = () => {
        setError(true);
        // Wartende Anfragen nicht hängen lassen
        waiting.forEach((fn) => fn({ type: 'ping' }));
        waiting.clear();
      };
      ref.current = { worker, url, waiting };
      // Aufwärmen: Der Start des Workers soll nicht in die Messung fallen
      await new Promise<WorkerReply>((resolve) => {
        waiting.set('ping', resolve);
        worker.postMessage({ type: 'ping' });
      });
    }
    return ref.current;
  }, []);

  /** Nachricht schicken und auf die Antwort desselben Typs warten */
  const request = useCallback(
    async (msg: { type: 'primes'; ms: number } | { type: 'buffer'; buffer: ArrayBuffer }, transfer: Transferable[] = []) => {
      const w = await ensure();
      let posted = 0;
      const reply = new Promise<WorkerReply>((resolve) => {
        w.waiting.set(msg.type, resolve);
        const t = performance.now();
        w.worker.postMessage(msg, transfer);
        posted = performance.now() - t;
      });
      return { posted, reply };
    },
    [ensure],
  );

  return { request, ensure, error };
}

/** Zählt Frames (rAF) zwischen start() und stop() */
function useFrameCounter(onFrame: (n: number) => void) {
  const state = useRef({ on: false, n: 0, id: 0 });
  useEffect(() => () => cancelAnimationFrame(state.current.id), []);
  const start = () => {
    const s = state.current;
    cancelAnimationFrame(s.id);
    s.on = true;
    s.n = 0;
    onFrame(0);
    const tick = () => {
      if (!s.on) return;
      s.n++;
      onFrame(s.n);
      s.id = requestAnimationFrame(tick);
    };
    s.id = requestAnimationFrame(tick);
  };
  const stop = () => {
    const s = state.current;
    s.on = false;
    cancelAnimationFrame(s.id);
    return s.n;
  };
  return { start, stop };
}

type Where = 'main' | 'worker';
const PRIME_MS = 300;

export function WorkerPlayground() {
  const [where, setWhere] = useState<Where>('main');
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<{ where: Where; frames: number; count: number; total: number; hidden: boolean } | null>(null);
  const live = useRef<HTMLSpanElement>(null);
  const { request, ensure, error } = useDemoWorker();
  const alive = useRef(false);
  const frames = useFrameCounter((n) => {
    if (live.current) live.current.textContent = String(n);
  });

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = async () => {
    if (running) return;
    const w = where;
    setRunning(true);
    let count = 0;
    let t0 = 0;
    if (w === 'main') {
      t0 = performance.now();
      frames.start();
      count = countPrimes(PRIME_MS);
    } else {
      await ensure();
      t0 = performance.now();
      frames.start();
      const job = await request({ type: 'primes', ms: PRIME_MS });
      count = (await job.reply).count ?? 0;
    }
    const total = performance.now() - t0;
    const n = frames.stop();
    if (!alive.current) return;
    setRunning(false);
    setRes({ where: w, frames: n, count, total, hidden: document.visibilityState === 'hidden' });
  };

  const reset = () => {
    setWhere('main');
    setRes(null);
    if (live.current) live.current.textContent = '0';
  };

  const expected = Math.round(PRIME_MS / (1000 / 60));
  const computed: ComputedValue[] = [
    { label: 'Frames im Job', value: res ? String(res.frames) : '–' },
    { label: 'Primzahlen', value: res ? de(res.count) : '–' },
    { label: 'Antwort nach', value: res ? ms(res.total) : '–' },
  ];

  const text = error
    ? 'Der Worker ließ sich hier nicht starten.'
    : running
      ? 'Rechnet …'
      : !res
        ? 'Noch nicht gerechnet.'
        : res.hidden
          ? 'Der Tab lag im Hintergrund. Dort zeichnet der Browser keine Frames, der Zähler sagt nichts.'
          : res.where === 'main'
            ? 'Während der Rechnung entstand kein neues Bild. Klicks hätten gewartet.'
            : 'Der Hauptthread blieb frei und hat weiter Bilder gezeichnet.';

  return (
    <Mini>
      <Playground
        title="Bleibt die Seite flüssig?"
        task={<p>Zähle {PRIME_MS} ms lang Primzahlen. Bei 60 Hz entstehen in der Zeit etwa {expected} Frames.</p>}
        onReset={reset}
        controls={
          <Segmented
            label="Rechnen auf"
            value={where}
            options={[
              { value: 'main', label: 'Hauptthread' },
              { value: 'worker', label: 'Web Worker' },
            ]}
            onChange={setWhere}
          />
        }
        preview={
          <div className="inpv-stage inpv-row">
            <button type="button" className="inpv-btn" onClick={run} aria-disabled={running || undefined}>
              Rechnen
            </button>
            <span className="inpv-status">
              Frames: <span ref={live} className="inpv-num">0</span>
            </span>
          </div>
        }
        computed={computed}
        result={<p role="status">{text}</p>}
        note={<>Auf diesem Gerät gemessen. Der Worker wird vor der Messung gestartet.</>}
      />
    </Mini>
  );
}

type How = 'copy' | 'transfer';
const BYTES = 8 * 1024 * 1024;

export function TransferPlayground() {
  const [how, setHow] = useState<How>('copy');
  const [running, setRunning] = useState(false);
  const [res, setRes] = useState<{ how: How; posted: number; after: number; round: number; received: number } | null>(null);
  const { request, ensure, error } = useDemoWorker();
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const send = async () => {
    if (running) return;
    const h = how;
    setRunning(true);
    try {
      await ensure();
      const buffer = new ArrayBuffer(BYTES);
      new Uint8Array(buffer).fill(7);
      const t0 = performance.now();
      const { posted, reply } = await request({ type: 'buffer', buffer }, h === 'transfer' ? [buffer] : []);
      const after = buffer.byteLength;
      const r = await reply;
      const round = performance.now() - t0;
      if (!alive.current) return;
      setRes({ how: h, posted, after, round, received: r.bytes ?? 0 });
    } finally {
      if (alive.current) setRunning(false);
    }
  };

  const reset = () => {
    setHow('copy');
    setRes(null);
  };

  const mib = (b: number) => `${de(b / 1024 / 1024)} MiB`;
  const computed: ComputedValue[] = [
    { label: 'postMessage()', value: res ? `${de(res.posted, 1)} ms` : '–' },
    { label: 'byteLength danach', value: res ? (res.after === 0 ? '0' : mib(res.after)) : '–' },
    { label: 'Antwort nach', value: res ? ms(res.round) : '–' },
  ];

  const text = error
    ? 'Der Worker ließ sich hier nicht starten.'
    : !res
      ? 'Noch nichts geschickt.'
      : res.how === 'copy'
        ? 'Kopiert: Beide Seiten haben jetzt eine eigene Kopie der 8 MiB.'
        : `Übertragen: Beim Worker kamen ${mib(res.received)} an, hier ist der Puffer leer (detached).`;

  return (
    <Mini>
      <Playground
        title="Kopieren oder übertragen?"
        task={<p>Schick einen ArrayBuffer mit 8 MiB an einen Worker.</p>}
        onReset={reset}
        controls={
          <Segmented
            label="ArrayBuffer"
            value={how}
            options={[
              { value: 'copy', label: 'kopieren' },
              { value: 'transfer', label: 'übertragen' },
            ]}
            onChange={setHow}
          />
        }
        preview={
          <div className="inpv-stage inpv-row">
            <button type="button" className="inpv-btn" onClick={send} aria-disabled={running || undefined}>
              8 MiB senden
            </button>
            <code className="inpv-code">{how === 'copy' ? 'postMessage(msg)' : 'postMessage(msg, [buf])'}</code>
          </div>
        }
        computed={computed}
        result={<p role="status">{text}</p>}
        note={<>Auf diesem Gerät gemessen. postMessage() läuft auf dem Hauptthread.</>}
      />
    </Mini>
  );
}
