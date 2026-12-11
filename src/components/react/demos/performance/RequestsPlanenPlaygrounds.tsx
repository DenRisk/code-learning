'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/requests-planen.css';

/*
 * Drei kleine Playgrounds für performance/requests-planen.
 * Alle Requests gehen an eine Fake-API im Browser (setTimeout), nie ins Netz.
 * 1. Nacheinander gegen parallel: feste Dauern, die Timer laufen wirklich, gemessen mit performance.now().
 * 2. Suche mit Race Condition: echtes Eingabefeld, Abbruch echt per AbortController.
 * 3. Deduplizierung: drei Widgets fragen nach demselben Nutzer, gezählt werden die Aufrufe der Fake-API.
 */

const fmtMs = (n: number) => `${Math.round(n).toLocaleString('de-DE')} ms`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="rqp-mini">{children}</div>;
}

/** Wartet ms Millisekunden. Bricht ab, wenn das Signal abbricht (wie fetch mit signal). */
function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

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

function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="rqp-stats">
      {items.map((i) => (
        <div key={i.label}>
          <dt>{i.label}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Nacheinander oder parallel                                                              */
/* ------------------------------------------------------------------------------------------ */

type ReqId = 'user' | 'orders' | 'news';
type Order = 'seq' | 'par';
const DUR: Record<ReqId, number> = { user: 400, orders: 300, news: 500 };
const IDS: ReqId[] = ['user', 'orders', 'news'];
const SCALE = 1250;

interface Span {
  start: number;
  end?: number;
}

/** Plan als reine Rechnung: Start und Ende jedes Requests in ms */
function plan(order: Order, dependent: boolean): Record<ReqId, Required<Span>> {
  if (order === 'seq') {
    return {
      user: { start: 0, end: 400 },
      orders: { start: 400, end: 700 },
      news: { start: 700, end: 1200 },
    };
  }
  return {
    user: { start: 0, end: 400 },
    orders: dependent ? { start: 400, end: 700 } : { start: 0, end: 300 },
    news: { start: 0, end: 500 },
  };
}

export function ParallelPlayground() {
  const [order, setOrder] = useState<Order>('seq');
  const [dependent, setDependent] = useState(true);
  const [spans, setSpans] = useState<Partial<Record<ReqId, Span>>>({});
  const [now, setNow] = useState(0);
  const [measured, setMeasured] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const runRef = useRef<AbortController | null>(null);
  const reduced = useReducedMotion();

  const p = plan(order, dependent);
  const planTotal = Math.max(...IDS.map((id) => p[id].end));
  const pct = (n: number) => `${(Math.min(n, SCALE) / SCALE) * 100}%`;

  const stop = () => {
    runRef.current?.abort();
    runRef.current = null;
    setRunning(false);
    setSpans({});
    setMeasured(null);
    setNow(0);
  };

  useEffect(() => () => runRef.current?.abort(), []);

  async function run() {
    runRef.current?.abort();
    const ctrl = new AbortController();
    runRef.current = ctrl;
    const t0 = performance.now();
    const local: Partial<Record<ReqId, Span>> = {};
    setSpans({});
    setMeasured(null);
    setRunning(true);
    let ticker = 0;
    if (!reduced) ticker = window.setInterval(() => setNow(performance.now() - t0), 50);

    const req = async (id: ReqId) => {
      local[id] = { start: performance.now() - t0 };
      setSpans({ ...local });
      await wait(DUR[id], ctrl.signal);
      local[id] = { ...local[id]!, end: performance.now() - t0 };
      setSpans({ ...local });
    };

    try {
      if (order === 'seq') {
        await req('user');
        await req('orders');
        await req('news');
      } else {
        const news = req('news'); // startet sofort
        if (dependent) {
          await req('user');
          await req('orders'); // braucht user.id
        } else {
          await Promise.all([req('user'), req('orders')]);
        }
        await news;
      }
      setMeasured(performance.now() - t0);
    } catch {
      // abgebrochen (Zurücksetzen oder neue Einstellung)
    } finally {
      window.clearInterval(ticker);
      if (runRef.current === ctrl) {
        runRef.current = null;
        setRunning(false);
      }
    }
  }

  const sum = DUR.user + DUR.orders + DUR.news;

  return (
    <Mini>
      <Playground
        title="Nacheinander oder parallel?"
        task={<p>Drei Fake-Requests. Stell ein und spiel ab.</p>}
        onReset={() => {
          stop();
          setOrder('seq');
          setDependent(true);
        }}
        controls={
          <>
            <Segmented
              label="Reihenfolge"
              value={order}
              options={[
                { value: 'seq', label: 'nacheinander' },
                { value: 'par', label: 'parallel' },
              ]}
              onChange={(v) => {
                stop();
                setOrder(v);
              }}
            />
            <Toggle
              label="orders braucht user.id"
              checked={dependent}
              onChange={(v) => {
                stop();
                setDependent(v);
              }}
            />
          </>
        }
        preview={
          <div className="rqp-box">
            <ol className="rqp-rows" aria-label={`Zeitachse, geplant ${planTotal} Millisekunden`}>
              {IDS.map((id) => {
                const s = spans[id];
                const end = s ? (s.end ?? (reduced ? s.start + 8 : Math.max(now, s.start))) : 0;
                return (
                  <li key={id} className="rqp-row">
                    <span className="rqp-label">
                      {id} <span className="rqp-dur">{DUR[id]}</span>
                    </span>
                    <span className="rqp-track" aria-hidden="true">
                      <span
                        className="rqp-plan"
                        style={{ left: pct(p[id].start), width: pct(p[id].end - p[id].start) }}
                      />
                      {s && (
                        <span
                          className={s.end === undefined ? 'rqp-bar rqp-bar-run' : 'rqp-bar'}
                          style={{ left: pct(s.start), width: pct(Math.max(end - s.start, 4)) }}
                        />
                      )}
                      <span className="rqp-end" style={{ left: pct(planTotal) }} />
                    </span>
                    <span className="rqp-sr">
                      {`geplant von ${p[id].start} bis ${p[id].end} ms`}
                      {s?.end !== undefined ? `, gemessen von ${Math.round(s.start)} bis ${Math.round(s.end)} ms` : ''}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="rqp-foot">
              <button type="button" className="btn btn-primary rqp-btn" onClick={run} disabled={running}>
                {running ? 'Läuft …' : 'Abspielen'}
              </button>
              <p className="rqp-legend">
                <span className="rqp-key rqp-key-plan" aria-hidden="true" /> Plan{' '}
                <span className="rqp-key rqp-key-bar" aria-hidden="true" /> echt{' '}
                <span className="rqp-key rqp-key-end" aria-hidden="true" /> fertig
              </p>
            </div>
          </div>
        }
        result={
          <>
            <Stats
              items={[
                { label: 'Summe', value: fmtMs(sum) },
                { label: 'Plan', value: fmtMs(planTotal) },
                { label: 'gemessen', value: measured === null ? '–' : fmtMs(measured) },
              ]}
            />
            <p>
              {order === 'seq' && 'Jeder wartet auf den vorigen: Die Zeiten addieren sich.'}
              {order === 'par' &&
                dependent &&
                'news läuft neben user → orders. Es zählt der längste Weg: 400 + 300 ms.'}
              {order === 'par' && !dependent && 'Alle drei zugleich. Es zählt nur der längste: news mit 500 ms.'}
            </p>
          </>
        }
        note={<>Modell: Fake-Requests mit festen Dauern. „gemessen“: echte Timer-Zeit auf diesem Gerät.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Suche: Race Condition, Abbrechen, Ignorieren, Debounce                                  */
/* ------------------------------------------------------------------------------------------ */

type Guard = 'none' | 'abort' | 'ignore';
type Status = 'läuft' | 'angezeigt' | 'abgebrochen' | 'verworfen';

interface LogEntry {
  id: number;
  q: string;
  ms: number;
  status: Status;
}

const WORDS = [
  'react',
  'reactive',
  'read',
  'readme',
  'redux',
  'reduce',
  'ref',
  'regex',
  'render',
  'request',
  'rest',
  'retry',
  'router',
  'rxjs',
  'range',
];
const TYPE_TEXT = 'react';
const TYPE_STEP = 150;
const DEBOUNCE = 300;

/** Modell: kurze Suchwörter haben mehr Treffer und dauern länger. Dazu bis zu 80 ms Zufall. */
function delayFor(q: string) {
  return Math.max(120, 1500 - 280 * q.length) + Math.round(Math.random() * 80);
}

/** Fake-API im Browser. Mit signal bricht sie ab wie fetch. */
async function fakeSearch(q: string, ms: number, signal?: AbortSignal) {
  await wait(ms, signal);
  const s = q.trim().toLowerCase();
  return WORDS.filter((w) => w.startsWith(s));
}

export function SearchRacePlayground() {
  const [guard, setGuard] = useState<Guard>('none');
  const [debounce, setDebounce] = useState(false);
  const [query, setQuery] = useState('');
  const [log, setLog] = useState<LogEntry[]>([]);
  const [shown, setShown] = useState<{ q: string; items: string[] } | null>(null);
  const [typing, setTyping] = useState(false);
  const [counts, setCounts] = useState({ sent: 0, aborted: 0, dropped: 0 });

  const idRef = useRef(0);
  const latestRef = useRef(0);
  const epochRef = useRef(0);
  const ctrlRef = useRef<AbortController | null>(null);
  const debounceRef = useRef(0);
  const typeRef = useRef(0);
  const guardRef = useRef<Guard>('none');
  const debounceOnRef = useRef(false);
  guardRef.current = guard;
  debounceOnRef.current = debounce;

  useEffect(
    () => () => {
      epochRef.current++;
      ctrlRef.current?.abort();
      window.clearTimeout(debounceRef.current);
      window.clearTimeout(typeRef.current);
    },
    [],
  );

  const setStatus = (id: number, status: Status) => setLog((l) => l.map((e) => (e.id === id ? { ...e, status } : e)));

  function startSearch(q: string) {
    const mode = guardRef.current;
    const epoch = epochRef.current;
    if (mode === 'abort') ctrlRef.current?.abort(); // alte Suche abbrechen
    const id = ++idRef.current;
    latestRef.current = id;
    if (q.trim() === '') {
      setShown(null);
      return;
    }
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    const ms = delayFor(q);
    setLog((l) => [{ id, q, ms, status: 'läuft' as Status }, ...l].slice(0, 5));
    setCounts((c) => ({ ...c, sent: c.sent + 1 }));
    fakeSearch(q, ms, mode === 'abort' ? ctrl.signal : undefined).then(
      (items) => {
        if (epoch !== epochRef.current) return;
        if (mode === 'ignore' && id !== latestRef.current) {
          setStatus(id, 'verworfen'); // veraltete Antwort
          setCounts((c) => ({ ...c, dropped: c.dropped + 1 }));
          return;
        }
        setStatus(id, 'angezeigt');
        setShown({ q, items });
      },
      (err: unknown) => {
        if (epoch !== epochRef.current) return;
        if (err instanceof DOMException && err.name === 'AbortError') {
          setStatus(id, 'abgebrochen');
          setCounts((c) => ({ ...c, aborted: c.aborted + 1 }));
        }
      },
    );
  }

  function onInput(value: string) {
    setQuery(value);
    window.clearTimeout(debounceRef.current);
    if (debounceOnRef.current) {
      debounceRef.current = window.setTimeout(() => startSearch(value), DEBOUNCE);
    } else {
      startSearch(value);
    }
  }

  function reset(nextGuard: Guard, nextDebounce: boolean) {
    epochRef.current++;
    ctrlRef.current?.abort();
    window.clearTimeout(debounceRef.current);
    window.clearTimeout(typeRef.current);
    guardRef.current = nextGuard;
    debounceOnRef.current = nextDebounce;
    setGuard(nextGuard);
    setDebounce(nextDebounce);
    setTyping(false);
    setQuery('');
    setLog([]);
    setShown(null);
    setCounts({ sent: 0, aborted: 0, dropped: 0 });
  }

  function autoType() {
    reset(guardRef.current, debounceOnRef.current);
    setTyping(true);
    let i = 0;
    const step = () => {
      i++;
      onInput(TYPE_TEXT.slice(0, i));
      if (i < TYPE_TEXT.length) typeRef.current = window.setTimeout(step, TYPE_STEP);
      else setTyping(false);
    };
    typeRef.current = window.setTimeout(step, 0);
  }

  const pending = log.some((e) => e.status === 'läuft');
  const matches = shown !== null && shown.q === query;

  return (
    <Mini>
      <Playground
        title="Wer gewinnt?"
        task={<p>Tipp per Knopf oder selbst.</p>}
        onReset={() => reset('none', false)}
        controls={
          <>
            <Segmented
              label="Schutz"
              value={guard}
              options={[
                { value: 'none', label: 'ohne' },
                { value: 'abort', label: 'abbrechen' },
                { value: 'ignore', label: 'ignorieren' },
              ]}
              onChange={(v) => reset(v, debounceOnRef.current)}
            />
            <Toggle label={`Debounce ${DEBOUNCE} ms`} checked={debounce} onChange={(v) => reset(guardRef.current, v)} />
          </>
        }
        preview={
          <div className="rqp-box">
            <div className="rqp-search">
              <input
                type="search"
                aria-label="Suchfeld"
                placeholder="Suchwort"
                className="rqp-input"
                value={query}
                autoComplete="off"
                spellCheck={false}
                readOnly={typing}
                onChange={(e) => onInput(e.target.value)}
              />
              <button type="button" className="btn btn-primary rqp-btn" onClick={autoType} disabled={typing}>
                „{TYPE_TEXT}“ tippen
              </button>
            </div>
            <div className={`rqp-shown${shown && !matches ? ' rqp-shown-bad' : ''}`}>
              {shown ? (
                <span>
                  Liste: {shown.items.length} Treffer für <strong>„{shown.q}“</strong>
                  {matches ? ', passt' : ', passt nicht'}
                </span>
              ) : (
                <span>{pending ? 'lädt …' : 'Noch keine Liste.'}</span>
              )}
            </div>
            <div className="rqp-log-wrap">
              {log.length === 0 ? (
                <p className="rqp-log-empty">Noch keine Suche.</p>
              ) : (
                <ol className="rqp-log" aria-label="Suchen, neueste oben">
                  {log.map((e) => (
                    <li key={e.id} className="rqp-log-row" data-status={e.status}>
                      <span className="rqp-log-q">
                        #{e.id} „{e.q}“
                      </span>
                      <span className="rqp-log-ms">{fmtMs(e.ms)}</span>
                      <span className="rqp-log-st">{e.status}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        }
        result={
          <>
            <Stats
              items={[
                { label: 'gesendet', value: String(counts.sent) },
                { label: 'abgebrochen', value: String(counts.aborted) },
                { label: 'verworfen', value: String(counts.dropped) },
              ]}
            />
            <p>
              {guard === 'none' && 'Jede Antwort landet in der Liste. Die langsamste gewinnt.'}
              {guard === 'abort' && 'Jede neue Suche bricht die alte ab. Nur die neueste kann ankommen.'}
              {guard === 'ignore' && 'Alle Suchen laufen zu Ende. Nur die Antwort der neuesten zählt.'}
              {debounce && ' Debounce schickt erst nach einer Tipp-Pause.'}
            </p>
          </>
        }
        note={<>Modell: Fake-API, kurze Wörter dauern länger.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Deduplizierung                                                                          */
/* ------------------------------------------------------------------------------------------ */

type Strat = 'none' | 'inflight' | 'cache';
const USER_MS = 600;
const KEEP_MS = 30_000;
const FIRST = ['Kopfzeile', 'Seitenleiste', 'Profil'];
const EXTRA = ['Kommentare', 'Warenkorb', 'Fußzeile'];

interface Widget {
  key: number;
  name: string;
  done: boolean;
  source: string;
}

interface Client {
  inflight: { promise: Promise<string>; n: number } | null;
  cached: { name: string; at: number } | null;
}

export function DedupPlayground() {
  const [strat, setStrat] = useState<Strat>('none');
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [requests, setRequests] = useState(0);
  const clientRef = useRef<Client>({ inflight: null, cached: null });
  const reqRef = useRef(0);
  const keyRef = useRef(0);
  const epochRef = useRef(0);
  const stratRef = useRef<Strat>('none');
  stratRef.current = strat;

  useEffect(
    () => () => {
      epochRef.current++;
    },
    [],
  );

  /** Fake-API: zählt jeden Aufruf */
  function fetchUser() {
    reqRef.current++;
    setRequests(reqRef.current);
    const n = reqRef.current;
    return { n, promise: wait(USER_MS).then(() => 'Mia') };
  }

  function getUser(): { promise: Promise<string>; source: string } {
    const mode = stratRef.current;
    const c = clientRef.current;
    if (mode === 'cache' && c.cached && performance.now() - c.cached.at < KEEP_MS) {
      return { promise: Promise.resolve(c.cached.name), source: 'aus dem Cache' };
    }
    if (mode !== 'none' && c.inflight) {
      return { promise: c.inflight.promise, source: `teilt #${c.inflight.n}` };
    }
    const { n, promise } = fetchUser();
    if (mode !== 'none') {
      const entry = { n, promise };
      c.inflight = entry;
      promise
        .then((name) => {
          if (mode === 'cache') c.cached = { name, at: performance.now() };
        })
        .finally(() => {
          if (c.inflight === entry) c.inflight = null; // nur laufende teilen
        });
    }
    return { promise, source: `Request #${n}` };
  }

  function mount(name: string) {
    const key = ++keyRef.current;
    const epoch = epochRef.current;
    const { promise, source } = getUser();
    setWidgets((w) => [...w, { key, name, done: false, source }]);
    promise.then(() => {
      if (epoch !== epochRef.current) return;
      setWidgets((w) => w.map((x) => (x.key === key ? { ...x, done: true } : x)));
    });
  }

  function loadPage() {
    setWidgets([]);
    FIRST.forEach(mount); // alle drei fragen gleichzeitig
  }

  function addWidget() {
    const name = EXTRA[widgets.length - FIRST.length];
    if (name) mount(name);
  }

  function reset(next: Strat) {
    epochRef.current++;
    clientRef.current = { inflight: null, cached: null };
    reqRef.current = 0;
    stratRef.current = next;
    setStrat(next);
    setRequests(0);
    setWidgets([]);
  }

  const canAdd = widgets.length >= FIRST.length && widgets.length < FIRST.length + EXTRA.length;

  return (
    <Mini>
      <Playground
        title="Drei Widgets, ein Nutzer"
        task={<p>Seite laden, dann Widgets dazu.</p>}
        onReset={() => reset('none')}
        controls={
          <Segmented
            label="Strategie"
            value={strat}
            options={[
              { value: 'none', label: 'einzeln' },
              { value: 'inflight', label: 'teilen' },
              { value: 'cache', label: '30 s Cache' },
            ]}
            onChange={reset}
          />
        }
        preview={
          <div className="rqp-box">
            <div className="rqp-actions">
              <button type="button" className="btn btn-primary rqp-btn" onClick={loadPage}>
                Seite laden
              </button>
              <button type="button" className="btn btn-ghost rqp-btn" onClick={addWidget} disabled={!canAdd}>
                Widget dazu
              </button>
            </div>
            {widgets.length === 0 ? (
              <p className="rqp-log-empty">Noch keine Widgets. Klick auf „Seite laden“.</p>
            ) : (
              <ul className="rqp-widgets">
                {widgets.map((w) => (
                  <li key={w.key} className="rqp-widget" data-done={w.done || undefined}>
                    <span className="rqp-widget-name">{w.name}</span>
                    <span className="rqp-widget-src">
                      {w.done ? 'Mia' : 'lädt …'} · {w.source}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        result={
          <>
            <Stats
              items={[
                { label: 'Requests', value: String(requests) },
                { label: 'Widgets', value: String(widgets.length) },
              ]}
            />
            <p>
              {strat === 'none' && 'Jedes Widget lädt selbst: ein Request pro Widget.'}
              {strat === 'inflight' && 'Laufende Requests werden geteilt. Ein Widget nach der Antwort lädt neu.'}
              {strat === 'cache' && 'Das Ergebnis bleibt 30 s. Spätere Widgets brauchen keinen Request.'}
            </p>
          </>
        }
        note={<>Modell: Fake-API, Antwort nach {USER_MS} ms.</>}
      />
    </Mini>
  );
}
