'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-web-workers.css';

/*
 * Demos für javascript/web-workers.
 *
 * 1. MainThreadPlayground: dieselbe, fest eingebaute Rechnung (Primzahlen bis 500.000 zählen)
 *    einmal im Main Thread, einmal in einem echten Worker. Der Worker entsteht aus einer Blob-URL
 *    mit konstantem Code (WORKER_SOURCE), erst beim ersten Start, und wird beim Aushängen beendet.
 *    Ein Zähler per requestAnimationFrame zeigt, ob der Main Thread Bilder zeichnen kann; gemessen
 *    wird die längste Pause zwischen zwei Bildern. Ergebnis 41538 mit Node.js nachgeprüft.
 * 2. CloneCheckPlayground: echtes structuredClone auf vorgegebenen Werten (derselbe Algorithmus
 *    wie postMessage). Alle angezeigten Ergebnisse werden beim Rendern berechnet.
 *
 * Keine Eingaben der Besucher werden ausgeführt. Kein Service Worker, kein Storage, kein Netzwerk.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Main Thread blockiert?                                                                    */
/* ------------------------------------------------------------------------------------------ */

const LIMIT = 500_000;

/** Zählt Primzahlen bis limit (Probedivision). Gleiche Logik wie im Worker-Code unten. */
function countPrimes(limit: number): number {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) {
        prime = false;
        break;
      }
    }
    if (prime) count++;
  }
  return count;
}

/** Fester Code des Demo-Workers. Wird nie aus Eingaben zusammengesetzt. */
const WORKER_SOURCE = `function countPrimes(limit) {
  let count = 0;
  for (let n = 2; n <= limit; n++) {
    let prime = true;
    for (let d = 2; d * d <= n; d++) {
      if (n % d === 0) { prime = false; break; }
    }
    if (prime) count++;
  }
  return count;
}
self.onmessage = (event) => {
  const count = countPrimes(event.data.limit);
  self.postMessage({ count });
};`;

type Where = 'main' | 'worker';

const WHERE_OPTIONS = [
  { value: 'main' as const, label: 'Main Thread' },
  { value: 'worker' as const, label: 'Worker' },
];

const CODE: Record<Where, string> = {
  main: [
    'button.onclick = () => {',
    '  // rechnet im Main Thread',
    '  const count = countPrimes(500000);',
    '  show(count);',
    '};',
  ].join('\n'),
  worker: [
    'button.onclick = () => {',
    '  worker.postMessage({ limit: 500000 });',
    '};',
    'worker.onmessage = (event) => {',
    '  show(event.data.count);',
    '};',
  ].join('\n'),
};

interface RunResult {
  where: Where;
  count: number;
  ms: number;
  gap: number;
}

const fmt = (n: number) => n.toLocaleString('de-DE');

export function MainThreadPlayground() {
  const [where, setWhere] = useState<Where>('main');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);

  const countRef = useRef<HTMLSpanElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const loop = useRef({ id: 0, on: false, frames: 0, last: 0, maxGap: 0 });
  const timers = useRef<number[]>([]);
  const workerRef = useRef<{ worker: Worker; url: string } | null>(null);

  // Aufräumen: Timer, Animation und Worker beenden, Blob-URL freigeben
  useEffect(() => {
    const state = loop.current;
    const pending = timers.current;
    return () => {
      state.on = false;
      cancelAnimationFrame(state.id);
      pending.forEach((t) => window.clearTimeout(t));
      if (workerRef.current) {
        workerRef.current.worker.terminate();
        URL.revokeObjectURL(workerRef.current.url);
        workerRef.current = null;
      }
    };
  }, []);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const paint = (frames: number) => {
    if (countRef.current) countRef.current.textContent = String(frames);
    if (dotRef.current) {
      const p = Math.abs(((frames % 120) / 60) - 1); // hin und her
      dotRef.current.style.left = `calc(${(1 - p).toFixed(3)} * (100% - 14px))`;
    }
  };

  const startTicker = () => {
    const s = loop.current;
    cancelAnimationFrame(s.id);
    s.on = true;
    s.frames = 0;
    s.last = 0;
    s.maxGap = 0;
    paint(0);
    const tick = (t: number) => {
      if (!s.on) return;
      if (s.last) s.maxGap = Math.max(s.maxGap, t - s.last);
      s.last = t;
      s.frames++;
      paint(s.frames);
      s.id = requestAnimationFrame(tick);
    };
    s.id = requestAnimationFrame(tick);
  };

  const stopTicker = () => {
    const s = loop.current;
    s.on = false;
    cancelAnimationFrame(s.id);
    return s.maxGap;
  };

  const finish = (mode: Where, count: number, ms: number) => {
    // Noch kurz weiterzählen, damit die Pause sichtbar endet
    later(() => {
      const gap = stopTicker();
      setResult({ where: mode, count, ms: Math.round(ms), gap: Math.round(gap) });
      setRunning(false);
    }, 400);
  };

  const fail = () => {
    stopTicker();
    setFailed(true);
    setRunning(false);
  };

  const ensureWorker = (): Worker => {
    if (!workerRef.current) {
      const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
      const worker = new Worker(url);
      workerRef.current = { worker, url };
    }
    return workerRef.current.worker;
  };

  const start = () => {
    if (running) return;
    const mode = where;
    setRunning(true);
    setResult(null);
    setFailed(false);
    setMessages([]);
    startTicker();
    // Erst ein paar Bilder laufen lassen, dann rechnen
    later(() => {
      const t0 = performance.now();
      if (mode === 'main') {
        const count = countPrimes(LIMIT);
        finish(mode, count, performance.now() - t0);
        return;
      }
      let worker: Worker;
      try {
        worker = ensureWorker();
      } catch {
        fail();
        return;
      }
      const msg = { limit: LIMIT };
      worker.onmessage = (event: MessageEvent<{ count: number }>) => {
        setMessages((m) => [...m, `Worker → Main: ${JSON.stringify(event.data)}`]);
        finish(mode, event.data.count, performance.now() - t0);
      };
      worker.onerror = () => fail();
      worker.postMessage(msg);
      setMessages([`Main → Worker: ${JSON.stringify(msg)}`]);
    }, 300);
  };

  const reset = () => {
    if (running) return;
    setWhere('main');
    setResult(null);
    setMessages([]);
    setFailed(false);
    paint(0);
  };

  let status: ReactNode;
  if (failed) status = 'Der Worker konnte in diesem Browser nicht starten.';
  else if (running) status = 'Rechnet … Achte auf den Zähler.';
  else if (!result) status = 'Starte die Rechnung und achte auf den Zähler.';
  else {
    const still = result.gap > 50;
    status = (
      <>
        <strong>{`${fmt(result.count)} Primzahlen in ${fmt(result.ms)} ms.`}</strong>
        <br />
        {`Längste Pause zwischen zwei Bildern: ${fmt(result.gap)} ms. `}
        {still ? 'So lange stand der Zähler still.' : 'Der Zähler lief weiter.'}
      </>
    );
  }

  const shownWhere = result ? result.where : where;

  return (
    <div className="jsww-mini">
      <Playground
        title="Main Thread blockiert?"
        task={null}
        onReset={reset}
        controls={
          <div className="jsww-run">
            <Segmented
              label="Wo rechnen?"
              value={where}
              options={WHERE_OPTIONS}
              onChange={(v) => {
                if (!running) setWhere(v);
              }}
            />
            <button type="button" className="btn btn-primary jsww-btn" onClick={start} disabled={running}>
              Primzahlen zählen
            </button>
          </div>
        }
        previewLabel="Zähler, Code und Nachrichten"
        preview={
          <div className="jsww-stage">
            <div className="jsww-ticker" aria-hidden="true">
              <span className="jsww-ticker-label">Bilder</span>
              <span ref={countRef} className="jsww-count">
                0
              </span>
              <span className="jsww-track">
                <span ref={dotRef} className="jsww-dot" />
              </span>
            </div>
            <pre className="jsww-code" aria-label="Code" tabIndex={0}>
              <code>{CODE[where]}</code>
            </pre>
            <ul className="jsww-msgs" aria-label="Nachrichten">
              {shownWhere === 'main' || messages.length === 0 ? (
                <li className="jsww-msg-empty">{shownWhere === 'main' ? 'Keine Nachrichten: alles im Main Thread.' : 'Noch keine Nachrichten.'}</li>
              ) : (
                messages.map((m) => (
                  <li key={m}>
                    <code>{m}</code>
                  </li>
                ))
              )}
            </ul>
          </div>
        }
        result={
          <p role="status" className="jsww-result">
            {status}
          </p>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was kommt beim Worker an?                                                                 */
/* ------------------------------------------------------------------------------------------ */

class Order {
  id: number;
  status: string;
  constructor(id: number) {
    this.id = id;
    this.status = 'open';
  }
  pay() {
    this.status = 'paid';
  }
}

type CaseId = 'date' | 'map' | 'class' | 'method' | 'transfer';

const CASE_OPTIONS = [
  { value: 'date' as const, label: 'Objekt mit Date' },
  { value: 'map' as const, label: 'Map' },
  { value: 'class' as const, label: 'Klasseninstanz' },
  { value: 'method' as const, label: 'Objekt mit Methode' },
  { value: 'transfer' as const, label: 'ArrayBuffer mit transfer' },
];

/** Wert so schreiben, wie die Konsole ihn zeigt */
const show = (v: unknown) => (typeof v === 'string' ? `'${v}'` : String(v));

interface CaseResult {
  rows: [string, string][];
  verdict: string;
  why: string;
}

const CASES: Record<CaseId, { code: string; run: () => CaseResult }> = {
  date: {
    code: ['const data = { at: new Date(0) };', 'const copy = structuredClone(data);'].join('\n'),
    run: () => {
      const data = { at: new Date(0) };
      const copy = structuredClone(data);
      return {
        rows: [
          ['copy.at instanceof Date', show(copy.at instanceof Date)],
          ['copy.at === data.at', show(copy.at === data.at)],
        ],
        verdict: 'Kopiert.',
        why: 'Das Date bleibt ein Date, ist aber ein neues Objekt.',
      };
    },
  },
  map: {
    code: ['const data = new Map([[7, 2]]);', 'const copy = structuredClone(data);'].join('\n'),
    run: () => {
      const data = new Map([[7, 2]]);
      const copy = structuredClone(data);
      return {
        rows: [
          ['copy.get(7)', show(copy.get(7))],
          ['copy === data', show(copy === data)],
        ],
        verdict: 'Kopiert.',
        why: 'Anders als bei JSON bleibt die Map eine Map, mit Inhalt.',
      };
    },
  },
  class: {
    code: ['const data = new Order(101);', 'const copy = structuredClone(data);'].join('\n'),
    run: () => {
      const data = new Order(101);
      const copy = structuredClone(data);
      return {
        rows: [
          ['copy.status', show(copy.status)],
          ['copy instanceof Order', show(copy instanceof Order)],
          ['typeof copy.pay', show(typeof (copy as { pay?: unknown }).pay)],
        ],
        verdict: 'Prototyp verloren.',
        why: 'Nur die eigenen Daten kommen an. Die Methode pay liegt im Prototyp.',
      };
    },
  },
  method: {
    code: ['const data = { id: 7, format() {} };', 'const copy = structuredClone(data);'].join('\n'),
    run: () => {
      let name = 'kein Fehler';
      try {
        structuredClone({ id: 7, format() {} });
      } catch (err) {
        name = (err as Error).name;
      }
      return {
        rows: [['Fehler', name]],
        verdict: 'Nicht kopierbar.',
        why: 'Funktionen und DOM-Knoten sind nicht klonbar. postMessage wirft denselben Fehler.',
      };
    },
  },
  transfer: {
    code: ['const data = new ArrayBuffer(8);', 'const copy = structuredClone(data,', '  { transfer: [data] });'].join('\n'),
    run: () => {
      const data = new ArrayBuffer(8);
      const copy = structuredClone(data, { transfer: [data] });
      return {
        rows: [
          ['data.byteLength', show(data.byteLength)],
          ['copy.byteLength', show(copy.byteLength)],
        ],
        verdict: 'Verschoben statt kopiert.',
        why: 'Der Speicher wechselt den Besitzer, das Original ist danach leer.',
      };
    },
  },
};

export function CloneCheckPlayground() {
  const [id, setId] = useState<CaseId>('date');
  const res = useMemo(() => CASES[id].run(), [id]);

  return (
    <div className="jsww-mini">
      <Playground
        title="Was kommt beim Worker an?"
        task={null}
        onReset={() => setId('date')}
        controls={<Select label="Wert" value={id} options={CASE_OPTIONS} onChange={setId} />}
        previewLabel="Code und Ergebnis"
        preview={
          <div className="jsww-stage">
            <pre className="jsww-code" aria-label="Code" tabIndex={0}>
              <code>{CASES[id].code}</code>
            </pre>
            <table className="jsww-table">
              <caption className="sr-only">Vom Browser berechnete Werte der Kopie</caption>
              <thead>
                <tr>
                  <th scope="col">Ausdruck</th>
                  <th scope="col">Wert</th>
                </tr>
              </thead>
              <tbody>
                {res.rows.map(([k, v]) => (
                  <tr key={k}>
                    <td>
                      <code>{k}</code>
                    </td>
                    <td>
                      <code>{v}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="jsww-result">
            <strong>{res.verdict}</strong> {res.why}
          </p>
        }
      />
    </div>
  );
}
