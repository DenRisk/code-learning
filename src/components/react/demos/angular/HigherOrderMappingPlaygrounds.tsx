'use client';

import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  Observable,
  Subject,
  VirtualTimeScheduler,
  concatMap,
  exhaustMap,
  mergeMap,
  switchMap,
  timer,
  type ObservableInput,
  type OperatorFunction,
  type Subscription,
} from 'rxjs';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-higher-order-mapping.css';

/*
 * Zwei kleine Demos für angular/higher-order-mapping. Es läuft kein Angular, aber echtes
 * RxJS 7.8.2 (geprüft Dezember 2026): switchMap, mergeMap, concatMap und exhaustMap sind die
 * echten Operatoren. Simuliert sind nur die Anfragen (ein timer statt HTTP).
 * Demo 1 nutzt einen VirtualTimeScheduler: Die Zeit läuft nur per Klick.
 * Demo 2 nutzt echte Timer (1,5 s), gestartet durch deine Klicks.
 */

type OpKey = 'switch' | 'merge' | 'concat' | 'exhaust';

const OPS: Record<OpKey, { label: string; fn: <T, O extends ObservableInput<unknown>>(p: (v: T) => O) => OperatorFunction<T, unknown> }> = {
  switch: { label: 'switchMap', fn: (p) => switchMap(p) },
  merge: { label: 'mergeMap', fn: (p) => mergeMap(p) },
  concat: { label: 'concatMap', fn: (p) => concatMap(p) },
  exhaust: { label: 'exhaustMap', fn: (p) => exhaustMap(p) },
};
/** Kurze Beschriftung, damit alle vier am Handy in eine Zeile passen */
const OP_OPTIONS = (Object.keys(OPS) as OpKey[]).map((k) => ({ value: k, label: k }));

function Mini({ children }: { children: ReactNode }) {
  return <div className="nghm-mini">{children}</div>;
}

const sec = (ms: number) => (ms / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' s';

/* ------------------------------------------------------------------------------------------ */
/* 1. Vier Operatoren, ein Eingabestrom                                                        */
/* ------------------------------------------------------------------------------------------ */

const NAMES = ['a', 'b', 'c', 'd'];
/** Dauer der simulierten Anfrage je Wert, wenn sie sofort startet */
const DUR = [3000, 1000, 1000, 1500];
const STEP = 500;
const MAX_T = 7000;
/** Eingaben wie in der Abbildung der Lektion: a bei 0 s, b bei 1 s, c bei 3,5 s */
const PRESET = { emits: [0, 1000, 3500], now: 5500 };

type InnerState = 'ignoriert' | 'wartet' | 'läuft' | 'fertig' | 'abgebrochen';
interface Inner {
  i: number;
  emitAt: number;
  start: number | null;
  end: number | null;
  state: InnerState;
}
interface SimResult {
  inners: Inner[];
  outputs: { t: number; v: string }[];
  log: string[];
}

/**
 * Spielt die aufgezeichneten Eingaben mit echtem RxJS in virtueller Zeit nach.
 * Jede Änderung (Operator, neue Eingabe, Zeit) rechnet alles neu: deterministisch.
 */
function simulate(op: OpKey, emits: number[], now: number): SimResult {
  const sched = new VirtualTimeScheduler();
  const src = new Subject<number>();
  const log: string[] = [];
  let frozen = false;
  const inners: Inner[] = emits.map((t, i) => ({ i, emitAt: t, start: null, end: null, state: 'ignoriert' }));

  const project = (i: number) =>
    new Observable<string>((sub) => {
      const rec = inners[i];
      rec.start = sched.now();
      rec.state = 'läuft';
      log.push(`${sec(sched.now())}: Anfrage ${NAMES[i]} startet`);
      const t = timer(DUR[i], sched).subscribe(() => {
        rec.state = 'fertig';
        rec.end = sched.now();
        sub.next(NAMES[i].toUpperCase());
        sub.complete();
      });
      return () => {
        t.unsubscribe();
        if (!frozen && rec.state === 'läuft') {
          rec.state = 'abgebrochen';
          rec.end = sched.now();
          log.push(`${sec(sched.now())}: Anfrage ${NAMES[i]} abgebrochen (unsubscribe)`);
        }
      };
    });

  const outputs: SimResult['outputs'] = [];
  const subscription = src.pipe(OPS[op].fn(project)).subscribe((v) => {
    outputs.push({ t: sched.now(), v: String(v) });
    log.push(`${sec(sched.now())}: Ausgabe ${String(v)}`);
  });

  emits.forEach((t, i) => {
    sched.maxFrames = t;
    sched.flush();
    sched.frame = t;
    const before = log.length;
    // concatMap/mergeMap mit Puffer: Der Wert wartet, project läuft erst später
    inners[i].state = 'wartet';
    log.push(`${sec(t)}: Eingabe ${NAMES[i]}`);
    src.next(i);
    if (inners[i].state === 'wartet' && op === 'exhaust') {
      inners[i].state = 'ignoriert';
      log.push(`${sec(t)}: ${NAMES[i]} ignoriert, eine Anfrage läuft noch`);
    } else if (inners[i].state === 'wartet' && log.length === before + 1) {
      log.push(`${sec(t)}: ${NAMES[i]} wartet in der Warteschlange`);
    }
  });
  sched.maxFrames = now;
  sched.flush();
  sched.frame = now;
  frozen = true;
  subscription.unsubscribe();
  return { inners, outputs, log };
}

const pct = (t: number) => `${(Math.min(t, MAX_T) / MAX_T) * 100}%`;

function describeInner(r: Inner, now: number): string {
  const n = NAMES[r.i];
  switch (r.state) {
    case 'ignoriert':
      return `${n}: ignoriert, nie gestartet`;
    case 'wartet':
      return `${n}: wartet seit ${sec(r.emitAt)}`;
    case 'läuft':
      return `${n}: läuft seit ${sec(r.start ?? 0)}, fertig nach ${sec(DUR[r.i])}`;
    case 'fertig':
      return `${n}: fertig bei ${sec(r.end ?? now)}${r.start !== r.emitAt ? `, hat ab ${sec(r.emitAt)} gewartet` : ''}`;
    case 'abgebrochen':
      return `${n}: abgebrochen bei ${sec(r.end ?? now)}`;
  }
}

export function VierOperatorenPlayground() {
  const [op, setOp] = useState<OpKey>('switch');
  const [emits, setEmits] = useState<number[]>([]);
  const [now, setNow] = useState(0);

  const sim = useMemo(() => simulate(op, emits, now), [op, emits, now]);

  const canEmit = emits.length < NAMES.length && now <= MAX_T - STEP;
  const emit = () => canEmit && setEmits((e) => [...e, now]);
  const step = () => setNow((n) => Math.min(MAX_T, n + STEP));
  const preset = () => {
    setEmits(PRESET.emits);
    setNow(PRESET.now);
  };
  const reset = () => {
    setOp('switch');
    setEmits([]);
    setNow(0);
  };

  const count = (s: InnerState) => sim.inners.filter((r) => r.state === s).length;
  const running = count('läuft');
  const cancelled = count('abgebrochen');
  const ignored = count('ignoriert');
  const waiting = count('wartet');
  const outText = sim.outputs.length ? sim.outputs.map((o) => o.v).join(', ') : 'noch nichts';

  let text: string;
  if (emits.length === 0) text = 'Jeder Wert startet eine Anfrage: a dauert 3 s, b und c je 1 s, d 1,5 s. „Beispiel“ lädt die Eingabe aus der Abbildung.';
  else if (op === 'switch') text = `switchMap bricht die laufende Anfrage ab. Abgebrochen: ${cancelled}, laufen: ${running}. Ausgabe: ${outText}.`;
  else if (op === 'merge') text = `mergeMap lässt alle parallel laufen (gerade ${running}). Ausgabe in der Reihenfolge des Fertigwerdens: ${outText}.`;
  else if (op === 'concat') text = `concatMap: eine nach der anderen, in Eingabe-Reihenfolge. Warten: ${waiting}. Ausgabe: ${outText}.`;
  else text = `exhaustMap ignoriert neue Werte, solange eine Anfrage läuft. Ignoriert: ${ignored}. Ausgabe: ${outText}.`;

  const ticks = [0, 1, 2, 3, 4, 5, 6, 7];
  const shownLog = sim.log.slice(-2);

  return (
    <Mini>
      <Playground
        title="Vier Operatoren, ein Eingabestrom"
        task={<p>Werte senden, Zeit laufen lassen, Operator wechseln. Echtes RxJS, Anfragen simuliert.</p>}
        onReset={reset}
        controls={
          <>
            <Segmented label="Operator (…Map)" value={op} options={OP_OPTIONS} onChange={setOp} />
            <div className="nghm-btns">
              <button type="button" className="btn btn-ghost nghm-btn" onClick={emit} disabled={!canEmit}>
                {emits.length < NAMES.length ? `Wert ${NAMES[emits.length]} senden` : 'alle gesendet'}
              </button>
              <button type="button" className="btn btn-ghost nghm-btn" onClick={step} disabled={now >= MAX_T}>
                +0,5 s
              </button>
              <button type="button" className="btn btn-ghost nghm-btn" onClick={preset}>
                Beispiel
              </button>
            </div>
          </>
        }
        preview={
          <>
            <pre className="nghm-code">{`suche$.pipe(${OPS[op].label}((q) => api.search(q)))`}</pre>
            <div className="nghm-tl" aria-hidden="true">
              <div className="nghm-row nghm-axis">
                <span className="nghm-name">Zeit</span>
                <span className="nghm-track">
                  {ticks.map((t) => (
                    <span key={t} className="nghm-tick" style={{ left: pct(t * 1000) }}>
                      {t}
                    </span>
                  ))}
                </span>
              </div>
              <div className="nghm-row">
                <span className="nghm-name">Eingabe</span>
                <span className="nghm-track nghm-line">
                  {emits.map((t, i) => (
                    <span key={i} className="nghm-marble nghm-in" style={{ left: pct(t) }}>
                      {NAMES[i]}
                    </span>
                  ))}
                  <span className="nghm-now" style={{ left: pct(now) }} />
                </span>
              </div>
              {sim.inners.map((r) => {
                const end = r.end ?? now;
                return (
                  <div key={r.i} className="nghm-row nghm-inner" data-state={r.state}>
                    <span className="nghm-name">
                      {NAMES[r.i]} <small>{sec(DUR[r.i])}</small>
                    </span>
                    <span className="nghm-track">
                      {r.state === 'ignoriert' && (
                        <span className="nghm-ign" style={{ left: pct(r.emitAt) }}>
                          ignoriert
                        </span>
                      )}
                      {(r.state === 'wartet' || (r.start !== null && r.start > r.emitAt)) && (
                        <span className="nghm-queue" style={{ left: pct(r.emitAt), width: `calc(${pct((r.start ?? now) - r.emitAt)})` }} />
                      )}
                      {r.start !== null && <span className="nghm-bar" style={{ left: pct(r.start), width: pct(end - r.start) }} />}
                      {r.state === 'fertig' && (
                        <span className="nghm-marble nghm-res" style={{ left: pct(end) }}>
                          {NAMES[r.i].toUpperCase()}
                        </span>
                      )}
                      {r.state === 'abgebrochen' && (
                        <span className="nghm-x" style={{ left: pct(end) }}>
                          ✕
                        </span>
                      )}
                      <span className="nghm-now" style={{ left: pct(now) }} />
                    </span>
                  </div>
                );
              })}
              <div className="nghm-row nghm-out">
                <span className="nghm-name">Ausgabe</span>
                <span className="nghm-track nghm-line">
                  {sim.outputs.map((o, k) => (
                    <span key={k} className="nghm-marble nghm-res" style={{ left: pct(o.t) }}>
                      {o.v}
                    </span>
                  ))}
                  <span className="nghm-now" style={{ left: pct(now) }} />
                </span>
              </div>
            </div>
            <ul className="nghm-sr" aria-label="Anfragen">
              {sim.inners.length === 0 ? <li>noch keine Anfragen</li> : sim.inners.map((r) => <li key={r.i}>{describeInner(r, now)}</li>)}
            </ul>
            <p className="nghm-legend" aria-hidden="true">
              <span>
                <b className="nghm-l-bar" /> läuft
              </span>
              <span>
                <b className="nghm-l-queue" /> wartet
              </span>
              <span>✕ abgebrochen</span>
              <span>
                <b className="nghm-l-now" /> jetzt {sec(now)}
              </span>
            </p>
            <ol className="nghm-log" aria-label="Letzte Ereignisse">
              {shownLog.length === 0 ? <li className="nghm-empty">noch nichts</li> : shownLog.map((l, k) => <li key={sim.log.length - shownLog.length + k}>{l}</li>)}
            </ol>
          </>
        }
        result={<p aria-live="polite">{text}</p>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Doppelklick auf „Stellplatz buchen“                                                      */
/* ------------------------------------------------------------------------------------------ */

const BOOK_MS = 1500;
const MAX_CLICKS = 4;
type ReqState = 'läuft' | 'gebucht' | 'abgebrochen' | 'wartet';
interface Click {
  no: number;
  req: number | null;
  state: ReqState | 'ignoriert';
}
interface BookState {
  clicks: Click[];
  sent: number;
  confirmed: number;
}

export function BuchenDoppelklickPlayground() {
  const [op, setOp] = useState<OpKey>('merge');
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const st = useRef<BookState>({ clicks: [], sent: 0, confirmed: 0 });
  const clicks$ = useRef<Subject<number> | null>(null);
  const subRef = useRef<Subscription | null>(null);
  const timers = useRef<number[]>([]);

  const start = (o: OpKey) => {
    subRef.current?.unsubscribe();
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
    st.current = { clicks: [], sent: 0, confirmed: 0 };
    const subj = new Subject<number>();
    clicks$.current = subj;
    const book = (no: number) =>
      new Observable<string>((sub) => {
        const s = st.current;
        const c = s.clicks.find((x) => x.no === no);
        s.sent++;
        if (c) {
          c.req = s.sent;
          c.state = 'läuft';
        }
        bump();
        const t = timer(BOOK_MS).subscribe(() => {
          if (c) c.state = 'gebucht';
          s.confirmed++;
          sub.next('ok');
          sub.complete();
          bump();
        });
        return () => {
          t.unsubscribe();
          if (c && c.state === 'läuft') {
            c.state = 'abgebrochen';
            bump();
          }
        };
      });
    subRef.current = subj.pipe(OPS[o].fn(book)).subscribe();
    bump();
  };

  useEffect(() => {
    start('merge');
    return () => {
      subRef.current?.unsubscribe();
      timers.current.forEach((t) => clearTimeout(t));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const click = () => {
    const s = st.current;
    if (s.clicks.length >= MAX_CLICKS) return;
    const c: Click = { no: s.clicks.length + 1, req: null, state: 'wartet' };
    s.clicks.push(c);
    clicks$.current?.next(c.no);
    // Wurde project nicht aufgerufen? Dann hat exhaustMap den Klick verworfen (concatMap: wartet).
    if (c.req === null && op === 'exhaust') c.state = 'ignoriert';
    bump();
  };
  const tripleClick = () => {
    click();
    timers.current.push(window.setTimeout(click, 120), window.setTimeout(click, 240));
  };

  const s = st.current;
  const busy = s.clicks.some((c) => c.state === 'läuft' || c.state === 'wartet');
  // Im Modell erreicht jeder gesendete POST den Server, ein Abbruch im Browser holt ihn nicht zurück.
  const serverBookings = s.sent;
  const cancelled = s.clicks.filter((c) => c.state === 'abgebrochen').length;
  const ignored = s.clicks.filter((c) => c.state === 'ignoriert').length;

  let text: string;
  if (s.clicks.length === 0) text = 'Klick schnell zweimal auf „Stellplatz buchen“. Jede Buchung dauert 1,5 s.';
  else if (busy) text = 'Anfragen laufen …';
  else if (op === 'exhaust')
    text = ignored > 0 ? `exhaustMap: ${ignored} Klick(s) ignoriert, solange gebucht wurde. Kein zweiter POST.` : 'Ein Klick, eine Buchung. Probier mehrere schnelle Klicks.';
  else if (serverBookings > 1 && op === 'switch')
    text = `switchMap: ${cancelled} abgebrochen, die App zeigt eine Bestätigung. Beim Server sind aber ${serverBookings} POSTs angekommen.`;
  else if (serverBookings > 1) text = `${OPS[op].label}: ${serverBookings} Buchungen beim Server. Ein Doppelklick bucht doppelt.`;
  else text = 'Ein Klick, eine Buchung. Probier mehrere schnelle Klicks.';
  const warn = !busy && serverBookings > 1 && op !== 'exhaust';

  return (
    <Mini>
      <Playground
        title="Doppelklick auf Buchen"
        task={<p>Welcher Operator verhindert eine Doppelbuchung? Echtes RxJS, Anfrage simuliert.</p>}
        onReset={() => {
          setOp('merge');
          start('merge');
        }}
        controls={
          <>
            <Segmented
              label="Operator"
              value={op}
              options={OP_OPTIONS}
              onChange={(o) => {
                setOp(o);
                start(o);
              }}
            />
            <div className="nghm-btns nghm-btns-2">
              <button type="button" className="btn btn-primary nghm-btn nghm-book" onClick={click} disabled={s.clicks.length >= MAX_CLICKS}>
                Stellplatz buchen
              </button>
              <button type="button" className="btn btn-ghost nghm-btn" onClick={tripleClick} disabled={s.clicks.length > MAX_CLICKS - 3}>
                3 Klicks schnell
              </button>
            </div>
          </>
        }
        preview={
          <>
            <pre className="nghm-code">{`buchen$.pipe(${OPS[op].label}(() => api.book(id)))`}</pre>
            <ol className="nghm-reqs" aria-label="Klicks und Anfragen">
              {s.clicks.length === 0 && <li className="nghm-empty">noch kein Klick</li>}
              {s.clicks.map((c) => (
                <li key={c.no} className="nghm-req" data-state={c.state}>
                  <span className="nghm-req-h">Klick {c.no}</span>
                  <span className="nghm-req-s">
                    {c.state === 'ignoriert'
                      ? 'ignoriert, kein POST'
                      : c.state === 'wartet'
                        ? 'wartet in der Schlange'
                        : c.state === 'läuft'
                          ? `POST #${c.req} läuft`
                          : c.state === 'gebucht'
                            ? `POST #${c.req}: gebucht`
                            : `POST #${c.req} abgebrochen, Server hat ihn`}
                  </span>
                  {c.state === 'läuft' && <span className="nghm-progress" aria-hidden="true" />}
                </li>
              ))}
            </ol>
          </>
        }
        computed={[
          { label: 'Klicks', value: String(s.clicks.length) },
          { label: 'POSTs', value: String(s.sent) },
          { label: 'Buchungen', value: String(serverBookings) },
        ]}
        result={
          <p aria-live="polite" className={warn ? 'nghm-warn' : undefined}>
            {text}
          </p>
        }
        note="Modell: Jeder gesendete POST bucht beim Server. unsubscribe stoppt nur das Warten im Browser."
      />
    </Mini>
  );
}
