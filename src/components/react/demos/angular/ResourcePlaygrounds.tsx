'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { defer, mergeMap, of, retry, throwError, timer, type Observable, type Subscription } from 'rxjs';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-resource.css';

/*
 * Drei kleine Modelle für angular/resource. Hier läuft kein Angular (geprüft Dezember 2026, Angular 22.3).
 * 1. Race-Condition-Labor: eigene Mini-Implementierung mit AbortController und einem Fake-Server
 *    (setTimeout). Variante B folgt dem Verhalten von resource(): Neue params brechen den laufenden
 *    Load über das AbortSignal ab, späte Antworten werden verworfen (packages/core/src/resource/resource.ts).
 * 2. Status-Automat: Modell der Übergänge aus ResourceImpl (22.3.x): params → loading,
 *    params undefined → idle, reload() → reloading (false bei idle/loading), set() → local und Abbruch,
 *    Fehler → error (value() wirft). Reload aus dem Fehler: value() = defaultValue, error() bleibt.
 * 3. Retry: echtes RxJS (defer, timer, retry). So sähe der stream eines rxResource aus.
 */

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

/** Aktuelle Zeit, die nur tickt, solange etwas läuft und Bewegung erlaubt ist */
function useNow(active: boolean, reduced: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active || reduced) return;
    let raf = 0;
    const tick = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, reduced]);
  return now;
}

function Mini({ children, wide4 }: { children: ReactNode; wide4?: boolean }) {
  return <div className={wide4 ? "ngrs-mini ngrs-mini--4" : "ngrs-mini"}>{children}</div>;
}

const pct = (v: number) => `${Math.max(0, Math.min(100, v)).toFixed(2)}%`;

/* ------------------------------------------------------------------------------------------ */
/* 1. Race-Condition-Labor                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'naiv' | 'resource';
type Outcome = 'pending' | 'shown' | 'stale' | 'aborted';

interface Req {
  id: number;
  q: string;
  start: number;
  end?: number;
  outcome: Outcome;
}

interface LabUi {
  /** Für welche Eingabe die Liste gerade Treffer zeigt */
  shown: string | null;
  /** Variante A: manuelles Lade-Flag */
  loadingFlag: boolean;
  /** Variante B: status() der Ressource */
  status: 'idle' | 'loading' | 'resolved';
}

const OUTCOME_TEXT: Record<Outcome, string> = {
  pending: 'läuft …',
  shown: 'angezeigt',
  stale: 'veraltet!',
  aborted: 'abgebrochen',
};

const AUTO_WORDS = ['t', 'te', 'tee'];
const AUTO_LATENCY = [2000, 1100, 500];
const START_UI: LabUi = { shown: null, loadingFlag: false, status: 'idle' };

/** Fake-Server: antwortet nach `latency` ms. Bricht ab, wenn das AbortSignal feuert. */
function fakeServer(q: string, latency: number, timers: Set<number>, signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      resolve(q);
    }, latency);
    timers.add(t);
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(t);
        timers.delete(t);
        reject(new DOMException('The operation was aborted.', 'AbortError'));
      },
      { once: true },
    );
  });
}

export function RaceLabPlayground() {
  const inputId = useId();
  const hintId = useId();
  const reduced = useReducedMotion();
  const [variant, setVariant] = useState<Variant>('naiv');
  const [input, setInput] = useState('');
  const [reqs, setReqs] = useState<Req[]>([]);
  const [ui, setUi] = useState<LabUi>(START_UI);

  const timers = useRef(new Set<number>());
  const controller = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  const epoch = useRef(0);
  const latest = useRef('');
  const variantRef = useRef<Variant>(variant);

  const pending = reqs.some((r) => r.outcome === 'pending');
  const ticking = useNow(pending, reduced);

  const clearAll = () => {
    epoch.current++;
    controller.current?.abort();
    controller.current = null;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
  };

  useEffect(() => () => clearAll(), []);

  const reset = (v: Variant = variant) => {
    clearAll();
    variantRef.current = v;
    latest.current = '';
    setVariant(v);
    setInput('');
    setReqs([]);
    setUi(START_UI);
  };

  const settle = (id: number, outcome: Outcome) =>
    setReqs((rs) => rs.map((r) => (r.id === id ? { ...r, outcome, end: performance.now() } : r)));

  const send = (q: string, latency: number) => {
    const myEpoch = epoch.current;
    const id = nextId.current++;
    setReqs((rs) => [...rs, { id, q, start: performance.now(), outcome: 'pending' as Outcome }].slice(-3));

    if (variantRef.current === 'resource') {
      // wie resource(): alten Load abbrechen, value() ist während loading undefined
      controller.current?.abort();
      const ac = new AbortController();
      controller.current = ac;
      setUi((u) => ({ ...u, shown: null, status: 'loading' }));
      fakeServer(q, latency, timers.current, ac.signal).then(
        (result) => {
          if (epoch.current !== myEpoch || ac.signal.aborted) return;
          settle(id, 'shown');
          setUi((u) => ({ ...u, shown: result, status: 'resolved' }));
        },
        () => {
          if (epoch.current !== myEpoch) return;
          settle(id, 'aborted');
        },
      );
    } else {
      // wie effect() + subscribe(): kein Abbruch, jede Antwort überschreibt die Liste
      setUi((u) => ({ ...u, loadingFlag: true }));
      fakeServer(q, latency, timers.current).then((result) => {
        if (epoch.current !== myEpoch) return;
        settle(id, result === latest.current ? 'shown' : 'stale');
        setUi((u) => ({ ...u, shown: result, loadingFlag: false }));
      });
    }
  };

  const onType = (value: string, latency?: number) => {
    setInput(value);
    latest.current = value.trim();
    const q = value.trim();
    if (!q) {
      if (variantRef.current === 'resource') {
        // params liefert undefined → idle, laufender Load wird abgebrochen
        controller.current?.abort();
        controller.current = null;
        setUi((u) => ({ ...u, shown: null, status: 'idle' }));
      }
      return;
    }
    send(q, latency ?? Math.round(300 + Math.random() * 2100));
  };

  const autoType = () => {
    reset();
    const myEpoch = epoch.current;
    AUTO_WORDS.forEach((w, i) => {
      const t = window.setTimeout(() => {
        timers.current.delete(t);
        if (epoch.current === myEpoch) onType(w, AUTO_LATENCY[i]);
      }, i * 200);
      timers.current.add(t);
    });
  };

  // Zeitachse
  const t0 = reqs.length ? reqs[0].start : 0;
  const nowT = Math.max(ticking, ...reqs.map((r) => r.end ?? r.start));
  const span = Math.max(3000, nowT - t0);

  const started = reqs.length;
  const aborted = reqs.filter((r) => r.outcome === 'aborted').length;
  const stale = reqs.filter((r) => r.outcome === 'stale').length;
  const q = input.trim();
  const matches = q === '' ? ui.shown === null : ui.shown === q;
  const fits = pending && variant === 'naiv' && !matches ? 'noch offen' : pending ? 'wartet' : matches ? 'ja' : 'nein';

  let explain: string;
  if (!started) {
    explain = 'Jede Eingabe startet einen Request mit zufälliger Dauer (0,3 bis 2,4 s).';
  } else if (variant === 'naiv') {
    explain =
      stale > 0
        ? `Eine alte Antwort kam zuletzt an: Liste „${ui.shown}“, Eingabe „${q}“.`
        : pending
          ? `Noch ${reqs.filter((r) => r.outcome === 'pending').length} Requests unterwegs. Das Lade-Flag ist ${ui.loadingFlag ? 'an' : 'schon aus'}.`
          : 'Diesmal kamen die Antworten in der richtigen Reihenfolge an. Glück, kein Schutz.';
  } else {
    explain = pending
      ? 'Neue Eingabe, alter Request abgebrochen. status() ist loading, value() ist undefined.'
      : ui.status === 'idle'
        ? 'Leere Eingabe: params liefert undefined, die Ressource ist idle.'
        : `Nur die Antwort für „${ui.shown}“ zählt. ${aborted === 1 ? '1 Request wurde' : `${aborted} Requests wurden`} abgebrochen.`;
  }

  return (
    <Mini>
      <Playground
        title="Race-Condition-Labor"
        task={<p>Tipp schnell. Welche Antwort landet in der Liste?</p>}
        onReset={() => reset()}
        controls={
          <>
            <Segmented
              label="Variante"
              value={variant}
              options={[
                { value: 'naiv', label: 'A: effect' },
                { value: 'resource', label: 'B: resource' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngrs-row">
              <div className="pg-field ngrs-field">
                <label htmlFor={inputId} className="pg-field-head">
                  Suche (Modell)
                </label>
                <input
                  id={inputId}
                  className="ngrs-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={input}
                  
                  onChange={(e) => onType(e.target.value)}
                />
              </div>
              <button type="button" className="btn btn-primary ngrs-btn" onClick={autoType} aria-describedby={hintId}>
                t → te → tee
              </button>
              <span id={hintId} className="ngrs-vh">
                Tippt in 0,4 Sekunden. Die Antworten brauchen 2,0, 1,1 und 0,5 Sekunden.
              </span>
            </div>
          </>
        }
        preview={
          <div className="ngrs-lab">
            <div className="ngrs-screen" data-ok={!pending && started > 0 ? String(matches) : undefined}>
              <span className="ngrs-screen-label">Liste zeigt</span>
              <span className="ngrs-screen-value">
                {variant === 'resource' && ui.status === 'loading'
                  ? 'nichts (value() undefined)'
                  : ui.shown
                    ? `Treffer für „${ui.shown}“`
                    : '—'}
              </span>
              {variant === 'naiv' ? (
                <span className="ngrs-flag">Flag: {ui.loadingFlag ? 'an' : 'aus'}</span>
              ) : (
                <span className="ngrs-flag">
                  status(): <code>{ui.status}</code>
                </span>
              )}
            </div>
            {reqs.length > 0 ? (
              <ol className="ngrs-tl" aria-label="Zeitachse der Requests">
                {reqs.map((r) => {
                  const end = r.end ?? (reduced ? r.start : Math.max(ticking, r.start));
                  return (
                    <li key={r.id} className="ngrs-tl-row" data-outcome={r.outcome}>
                      <span className="ngrs-tl-q">„{r.q}“</span>
                      <span className="ngrs-tl-track" aria-hidden="true">
                        <span
                          className="ngrs-tl-bar"
                          style={{
                            left: pct(((r.start - t0) / span) * 100),
                            width: r.outcome === 'pending' && reduced ? '18px' : pct(((end - r.start) / span) * 100),
                          }}
                        />
                      </span>
                      <span className="ngrs-tl-out">{OUTCOME_TEXT[r.outcome]}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="ngrs-empty">Noch keine Requests.</p>
            )}
          </div>
        }
        computed={[
          { label: 'Requests', value: String(started) },
          variant === 'naiv'
            ? { label: 'veraltet gezeigt', value: String(stale) }
            : { label: 'abgebrochen', value: String(aborted) },
          { label: 'Liste passt?', value: fits },
        ]}
        result={<p aria-live="polite">{explain}</p>}
        note="Modell: eigene Mini-Implementierung mit AbortController und Fake-Server."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Status-Automat                                                                           */
/* ------------------------------------------------------------------------------------------ */

type RStatus = 'idle' | 'loading' | 'reloading' | 'resolved' | 'error' | 'local';
const ALL_STATUS: RStatus[] = ['idle', 'loading', 'reloading', 'resolved', 'error', 'local'];
const QUERIES = ['tee', 'kanne', 'sieb'];
const HITS: Record<string, number> = { tee: 3, kanne: 2, sieb: 4 };
const LOAD_MS = 1200;

interface RState {
  status: RStatus;
  params: string | undefined;
  value: string | undefined;
  error: string | undefined;
}

const START_STATE: RState = { status: 'idle', params: undefined, value: undefined, error: undefined };

export function StatusAutomatPlayground() {
  const [fail, setFail] = useState(false);
  const [state, setState] = useState<RState>(START_STATE);
  const [history, setHistory] = useState<RStatus[]>(['idle']);
  const [last, setLast] = useState('Start: params ist undefined, die Ressource ist idle.');
  const [reloadResult, setReloadResult] = useState<string>('–');
  const pendingTimer = useRef<number | null>(null);
  const stateRef = useRef<RState>(START_STATE);
  const failRef = useRef(false);

  useEffect(
    () => () => {
      abort();
    },
    [],
  );

  const commit = (next: RState, msg: string) => {
    if (next.status !== stateRef.current.status) {
      setHistory((h) => [...h, next.status].slice(-4));
    }
    stateRef.current = next;
    setState(next);
    setLast(msg);
  };

  const abort = () => {
    if (pendingTimer.current !== null) {
      window.clearTimeout(pendingTimer.current);
      pendingTimer.current = null;
      return true;
    }
    return false;
  };

  const startLoad = (params: string) => {
    pendingTimer.current = window.setTimeout(() => {
      pendingTimer.current = null;
      const s = stateRef.current;
      if (failRef.current) {
        commit({ ...s, status: 'error', value: undefined, error: 'HTTP 500' }, 'Loader fehlgeschlagen: status() ist error, value() wirft.');
      } else {
        commit({ ...s, status: 'resolved', value: `${HITS[params]} Treffer`, error: undefined }, `Der Loader ist fertig: ${HITS[params]} Treffer für „${params}“.`);
      }
    }, LOAD_MS);
  };

  const changeParams = () => {
    const cur = stateRef.current.params;
    const next = QUERIES[(QUERIES.indexOf(cur ?? '') + 1) % QUERIES.length];
    const wasRunning = abort();
    commit(
      { status: 'loading', params: next, value: undefined, error: undefined },
      `params ist jetzt „${next}“.${wasRunning ? ' Der alte Load wurde abgebrochen.' : ''} value() ist undefined, bis der neue Load fertig ist.`,
    );
    startLoad(next);
  };

  const clearParams = () => {
    const wasRunning = abort();
    commit(
      { status: 'idle', params: undefined, value: undefined, error: undefined },
      `Leere Suche, params liefert undefined: Der Loader läuft nicht, status() ist idle.${wasRunning ? ' Der laufende Load wurde abgebrochen.' : ''}`,
    );
  };

  const reload = () => {
    const s = stateRef.current;
    if (s.status === 'idle' || s.status === 'loading' || s.params === undefined) {
      setReloadResult('false');
      setLast(`reload() gibt false zurück: Bei ${s.status} lädt die Ressource nicht neu.`);
      return;
    }
    setReloadResult('true');
    const fromError = s.status === 'error';
    // Laut Quellcode: Reload aus dem Fehler zeigt defaultValue, error() bleibt bis zum Ergebnis.
    commit(
      { ...s, status: 'reloading', value: fromError ? undefined : s.value },
      fromError
        ? 'reload() aus dem Fehler: value() ist undefined, error() hält den alten Fehler.'
        : `reload(): status() ist reloading, value() zeigt weiter „${s.value}“.`,
    );
    startLoad(s.params);
  };

  const setLocal = () => {
    const s = stateRef.current;
    const wasRunning = abort();
    const local = `${s.value ?? '0 Treffer'}, 1 Favorit`;
    commit(
      { ...s, status: 'local', value: local, error: undefined },
      `update(): status() ist local.${wasRunning ? ' Der Load wurde abgebrochen.' : ''} Erst neue params oder reload() laden neu.`,
    );
  };

  const resetAll = () => {
    abort();
    stateRef.current = START_STATE;
    setState(START_STATE);
    setHistory(['idle']);
    setReloadResult('–');
    setFail(false);
    failRef.current = false;
    setLast('Start: params ist undefined, die Ressource ist idle.');
  };

  const s = state;
  const valueText = s.status === 'error' ? 'wirft Fehler' : s.value === undefined ? 'undefined' : `"${s.value}"`;
  const hasValue = s.status !== 'error' && s.value !== undefined;
  const isLoading = s.status === 'loading' || s.status === 'reloading';
  const nextParam = QUERIES[(QUERIES.indexOf(s.params ?? '') + 1) % QUERIES.length];

  return (
    <Mini wide4>
      <Playground
        title="status() live"
        task={<p>Löse die Übergänge aus. Was liefern value() und hasValue()?</p>}
        onReset={resetAll}
        controls={
          <>
            <div className="ngrs-btns">
              <button type="button" className="btn btn-primary ngrs-btn" onClick={changeParams}>
                query = '{nextParam}'
              </button>
              <button type="button" className="btn btn-ghost ngrs-btn" onClick={reload}>
                reload()
              </button>
              <button type="button" className="btn btn-ghost ngrs-btn" onClick={setLocal}>
                update()
              </button>
              <button type="button" className="btn btn-ghost ngrs-btn" onClick={clearParams}>
                query = ''
              </button>
            </div>
            <Toggle
              label="Fehler simulieren"
              checked={fail}
              onChange={(v) => {
                setFail(v);
                failRef.current = v;
              }}
            />
          </>
        }
        preview={
          <div className="ngrs-auto">
            <ul className="ngrs-chips" aria-label="Mögliche Werte von status()">
              {ALL_STATUS.map((st) => (
                <li key={st} className="ngrs-chip" data-on={st === s.status || undefined} data-kind={st}>
                  {st}
                  {st === s.status && <span className="ngrs-vh"> (aktuell)</span>}
                </li>
              ))}
            </ul>
            <dl className="ngrs-sig">
              <div>
                <dt>params</dt>
                <dd>{s.params === undefined ? 'undefined' : `"${s.params}"`}</dd>
              </div>
              <div data-bad={s.status === 'error' || undefined}>
                <dt>value()</dt>
                <dd>{valueText}</dd>
              </div>
              <div>
                <dt>error()</dt>
                <dd>{s.error ?? 'undefined'}</dd>
              </div>
            </dl>
            <p className="ngrs-hist">
              <span className="ngrs-hist-label">Verlauf:</span> {history.join(' → ')}
            </p>
          </div>
        }
        computed={[
          { label: 'status()', value: s.status },
          { label: 'isLoading()', value: String(isLoading) },
          { label: 'hasValue()', value: String(hasValue) },
          { label: 'reload() gab', value: reloadResult },
        ]}
        result={<p aria-live="polite">{last}</p>}
        note="Modell nach ResourceImpl (Angular 22.3). Ein Load dauert 1,2 s."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Fehler und Retry mit echtem RxJS                                                          */
/* ------------------------------------------------------------------------------------------ */

type Fails = '0' | '1' | '3';
type RetryMode = 'plain' | 'retry';
const ATTEMPT_MS = 300;
const RETRY_DELAY = 400;
const RETRY_SPAN = 2000;

interface Attempt {
  n: number;
  start: number;
  end?: number;
  ok?: boolean;
}

export function RetryPlayground() {
  const reduced = useReducedMotion();
  const [fails, setFails] = useState<Fails>('1');
  const [mode, setMode] = useState<RetryMode>('retry');
  const [status, setStatus] = useState<'idle' | 'loading' | 'reloading' | 'resolved' | 'error'>('idle');
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [runStart, setRunStart] = useState(0);
  const [totalCalls, setTotalCalls] = useState(0);
  const sub = useRef<Subscription | null>(null);
  const calls = useRef(0);

  const running = status === 'loading' || status === 'reloading';
  const ticking = useNow(running, reduced);

  useEffect(() => () => sub.current?.unsubscribe(), []);

  const stop = () => {
    sub.current?.unsubscribe();
    sub.current = null;
  };

  const resetAll = (f: Fails = fails, m: RetryMode = mode) => {
    stop();
    calls.current = 0;
    setFails(f);
    setMode(m);
    setStatus('idle');
    setAttempts([]);
    setTotalCalls(0);
  };

  const load = () => {
    stop();
    const failCount = Number(fails);
    const start = performance.now();
    setRunStart(start);
    setAttempts([]);
    setStatus((s) => (s === 'resolved' || s === 'error' ? 'reloading' : 'loading'));

    // Fake-Server: die ersten `failCount` Aufrufe insgesamt antworten mit 503
    const request$: Observable<string> = defer(() => {
      const n = ++calls.current;
      setTotalCalls(n);
      const t = performance.now();
      setAttempts((a) => [...a, { n, start: t }]);
      return timer(ATTEMPT_MS).pipe(
        mergeMap(() => {
          const ok = n > failCount;
          setAttempts((a) => a.map((x) => (x.n === n ? { ...x, end: performance.now(), ok } : x)));
          return ok ? of('Daten') : throwError(() => new Error('HTTP 503'));
        }),
      );
    });

    const stream$ = mode === 'retry' ? request$.pipe(retry({ count: 2, delay: RETRY_DELAY })) : request$;

    sub.current = stream$.subscribe({
      next: () => setStatus('resolved'),
      error: () => setStatus('error'),
    });
  };

  const scale = (t: number) => pct(((t - runStart) / RETRY_SPAN) * 100);
  const failedNow = attempts.filter((a) => a.ok === false).length;

  let explain: string;
  if (status === 'idle') explain = 'Noch nichts geladen. Stell ein, wie oft der Server ausfällt, und lade.';
  else if (running) explain = `Versuch ${attempts.length} läuft.`;
  else if (status === 'resolved')
    explain =
      failedNow > 0
        ? `Nach ${failedNow} Fehlversuch${failedNow > 1 ? 'en' : ''} klappte es. Die Ressource sieht nur den Erfolg.`
        : 'Erfolg im ersten Versuch.';
  else
    explain =
      mode === 'retry'
        ? 'Auch Versuch 3 scheiterte. Erst jetzt kommt der Fehler an: status() ist error.'
        : 'Ohne retry() wird der erste Fehler sofort zu error.';

  return (
    <Mini>
      <Playground
        title="Fehler und Retry"
        task={<p>Lass den Server ausfallen. Wann wird status() zu error?</p>}
        onReset={() => resetAll('1', 'retry')}
        controls={
          <>
            <div className="ngrs-row ngrs-row--pair">
              <Segmented
                label="Server fällt aus"
                value={fails}
                options={[
                  { value: '0', label: '0×' },
                  { value: '1', label: '1×' },
                  { value: '3', label: '3×' },
                ]}
                onChange={(v) => resetAll(v, mode)}
              />
              <Segmented
                label="stream"
                value={mode}
                options={[
                  { value: 'plain', label: 'ohne' },
                  { value: 'retry', label: 'retry()' },
                ]}
                onChange={(v) => resetAll(fails, v)}
              />
            </div>
            <button type="button" className="btn btn-primary ngrs-btn" onClick={load} disabled={running}>
              {status === 'idle' ? 'Laden' : 'reload()'}
            </button>
          </>
        }
        preview={
          <div className="ngrs-retry">
            <pre className="ngrs-code">
              {mode === 'retry'
                ? 'stream: ({ params }) =>\n  this.api.search(params).pipe(\n    retry({ count: 2, delay: 400 }),\n  )'
                : 'stream: ({ params }) =>\n  this.api.search(params)'}
            </pre>
            {attempts.length > 0 ? (
              <ol className="ngrs-tl" aria-label="Versuche dieses Ladevorgangs">
                {attempts.map((a) => {
                  const outcome: Outcome = a.ok === undefined ? 'pending' : a.ok ? 'shown' : 'stale';
                  const end = a.end ?? (reduced ? a.start : Math.max(ticking, a.start));
                  return (
                    <li key={a.n} className="ngrs-tl-row" data-outcome={outcome}>
                      <span className="ngrs-tl-q">#{a.n}</span>
                      <span className="ngrs-tl-track" aria-hidden="true">
                        <span
                          className="ngrs-tl-bar"
                          style={{
                            left: scale(a.start),
                            width: a.ok === undefined && reduced ? '18px' : pct(((end - a.start) / RETRY_SPAN) * 100),
                          }}
                        />
                      </span>
                      <span className="ngrs-tl-out">{a.ok === undefined ? 'läuft …' : a.ok ? '200 OK' : '503'}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="ngrs-empty">Noch kein Versuch.</p>
            )}
          </div>
        }
        computed={[
          { label: 'status()', value: status },
          { label: 'Versuche jetzt', value: String(attempts.length) },
          { label: 'Aufrufe gesamt', value: String(totalCalls) },
        ]}
        result={<p aria-live="polite">{explain}</p>}
        note="Echtes RxJS (defer, timer, retry), Status als Modell von rxResource."
      />
    </Mini>
  );
}
