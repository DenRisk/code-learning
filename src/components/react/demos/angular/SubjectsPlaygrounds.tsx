'use client';

import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  AsyncSubject,
  BehaviorSubject,
  Observable,
  ReplaySubject,
  Subject,
  VirtualTimeScheduler,
  interval,
  map,
  share,
  shareReplay,
  timer,
  type MonoTypeOperatorFunction,
  type Subscription,
} from 'rxjs';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-subjects.css';

/*
 * Zwei kleine Demos für angular/subjects. Hier läuft kein Angular, aber echtes RxJS 7.8.2
 * (geprüft Dezember 2026). Subjects, share() und shareReplay() sind echte RxJS-Objekte und
 * -Operatoren. Gezeichnet wird nur, was die Observer-Callbacks wirklich melden.
 * Das Labor nutzt einen VirtualTimeScheduler: Die Zeit läuft nur, wenn du „1 s weiter“ klickst.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngsj-mini">{children}</div>;
}

const Sr = ({ children }: { children: ReactNode }) => <span className="ngsj-sr">{children}</span>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Subject-Vergleich                                                                        */
/* ------------------------------------------------------------------------------------------ */

type LaneKey = 'subject' | 'behavior' | 'replay' | 'async';
type Ev = { kind: 'join' } | { kind: 'next'; v: number; sync: boolean } | { kind: 'complete'; sync: boolean } | { kind: 'error'; sync: boolean };
type Who = 'A' | 'B';

const LANES: { key: LaneKey; short: string; full: string }[] = [
  { key: 'subject', short: 'Subject', full: 'Subject' },
  { key: 'behavior', short: 'Behavior(0)', full: 'BehaviorSubject(0)' },
  { key: 'replay', short: 'Replay(2)', full: 'ReplaySubject(2)' },
  { key: 'async', short: 'Async', full: 'AsyncSubject' },
];

const MAX_NEXT = 6;

interface VglState {
  subjects: Record<LaneKey, Subject<number>>;
  rec: Record<LaneKey, Record<Who, Ev[]>>;
  subs: Subscription[];
  calls: string[];
  n: number;
  ended: 'complete' | 'error' | null;
  bJoined: boolean;
}

function createVgl(): VglState {
  const subjects: Record<LaneKey, Subject<number>> = {
    subject: new Subject<number>(),
    behavior: new BehaviorSubject<number>(0),
    replay: new ReplaySubject<number>(2),
    async: new AsyncSubject<number>(),
  };
  const rec = {} as Record<LaneKey, Record<Who, Ev[]>>;
  for (const l of LANES) rec[l.key] = { A: [], B: [] };
  const st: VglState = { subjects, rec, subs: [], calls: [], n: 0, ended: null, bJoined: false };
  join(st, 'A');
  return st;
}

/** Abonniert alle vier Subjects. Was während subscribe() ankommt, ist „sync“ (beim Abonnieren). */
function join(st: VglState, who: Who) {
  for (const l of LANES) {
    const evs = st.rec[l.key][who];
    evs.push({ kind: 'join' });
    let sync = true;
    st.subs.push(
      st.subjects[l.key].subscribe({
        next: (v) => evs.push({ kind: 'next', v, sync }),
        error: () => evs.push({ kind: 'error', sync }),
        complete: () => evs.push({ kind: 'complete', sync }),
      }),
    );
    sync = false;
  }
}

function describeJoin(evs: Ev[]): string {
  const got = evs.filter((e) => e.kind !== 'join' && e.sync);
  if (got.length === 0) return 'nichts';
  return got.map((e) => (e.kind === 'next' ? String(e.v) : e.kind)).join(', ');
}

function Marbles({ evs, label, waiting }: { evs: Ev[]; label: string; waiting?: string }) {
  return (
    <ol className="ngsj-marbles" aria-label={label}>
      {evs.length === 0 && <li className="ngsj-empty">{waiting}</li>}
      {evs.map((e, i) => {
        switch (e.kind) {
          case 'join':
            return (
              <li key={i} className="ngsj-m ngsj-m-join">
                <Sr>abonniert</Sr>
              </li>
            );
          case 'next':
            return (
              <li key={i} className={e.sync ? 'ngsj-m ngsj-m-next ngsj-m-sync' : 'ngsj-m ngsj-m-next'}>
                {e.v}
                {e.sync && <Sr> (beim Abonnieren)</Sr>}
              </li>
            );
          case 'complete':
            return (
              <li key={i} className="ngsj-m ngsj-m-complete">
                <span aria-hidden="true">┃</span>
                <Sr>complete{e.sync ? ' (beim Abonnieren)' : ''}</Sr>
              </li>
            );
          case 'error':
            return (
              <li key={i} className="ngsj-m ngsj-m-error">
                <span aria-hidden="true">✕</span>
                <Sr>error{e.sync ? ' (beim Abonnieren)' : ''}</Sr>
              </li>
            );
        }
      })}
    </ol>
  );
}

export function SubjectVergleichPlayground() {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const st = useRef<VglState | null>(null);

  const dispose = () => {
    st.current?.subs.forEach((s) => s.unsubscribe());
    st.current = null;
  };
  const reset = () => {
    dispose();
    st.current = createVgl();
    bump();
  };
  useEffect(() => {
    st.current = createVgl();
    bump();
    return dispose;
  }, []);

  const s = st.current;
  const act = (fn: (s: VglState) => void) => {
    if (!st.current) return;
    fn(st.current);
    bump();
  };

  const next = () =>
    act((s) => {
      s.n++;
      s.calls.push(`next(${s.n})`);
      for (const l of LANES) s.subjects[l.key].next(s.n);
    });
  const complete = () =>
    act((s) => {
      s.calls.push('complete()');
      s.ended = 'complete';
      for (const l of LANES) s.subjects[l.key].complete();
    });
  const fail = () =>
    act((s) => {
      s.calls.push('error()');
      s.ended = 'error';
      for (const l of LANES) s.subjects[l.key].error(new Error('kaputt'));
    });
  const joinB = () =>
    act((s) => {
      s.calls.push('B abonniert');
      s.bJoined = true;
      join(s, 'B');
    });

  // Vom echten BehaviorSubject gelesen
  let getValue = '–';
  let buffer = '–';
  if (s) {
    try {
      getValue = String((s.subjects.behavior as BehaviorSubject<number>).getValue());
    } catch (e) {
      getValue = 'wirft ' + (e instanceof Error ? `Error('${e.message}')` : String(e));
    }
    // Puffer des ReplaySubjects: mit einem kurzen Test-Abo ermittelt (der Puffer selbst ist privat)
    const probe: string[] = [];
    s.subjects.replay.subscribe({ next: (v) => probe.push(String(v)), error: () => {} }).unsubscribe();
    buffer = probe.length ? probe.join(', ') : 'leer';
  }

  let text: ReactNode;
  if (!s || (!s.bJoined && s.n === 0 && !s.ended)) {
    text = 'A bekam vom BehaviorSubject sofort die 0. Lass B dazukommen, auch nach complete() oder error().';
  } else if (!s.bJoined) {
    text = s.ended
      ? `Der Strom ist zu (${s.ended}). Lass B jetzt abonnieren.`
      : 'A bekommt jedes next(). Das AsyncSubject bleibt still bis complete(). Lass B jetzt dazukommen.';
  } else {
    text = (
      <>
        B bekam sofort:{' '}
        {LANES.map((l, i) => (
          <span key={l.key}>
            {i > 0 && '; '}
            {l.short} <b>{describeJoin(s.rec[l.key].B)}</b>
          </span>
        ))}
        .{s.ended === 'complete' && s.calls.indexOf('B abonniert') < s.calls.indexOf('complete()') ? ' Async sendet erst bei complete().' : ''}
      </>
    );
  }

  const done = !!s?.ended;
  return (
    <Mini>
      <Playground
        title="Subject-Vergleich"
        task={<p>Vier echte RxJS-Subjects. A (Karte) hört ab Start, B (Liste) kommt später.</p>}
        onReset={reset}
        controls={
          <div className="ngsj-btns">
            <button type="button" className="btn btn-ghost ngsj-btn" onClick={next} disabled={!s || s.n >= MAX_NEXT}>
              next({(s?.n ?? 0) + 1})
            </button>
            <button type="button" className="btn btn-ghost ngsj-btn" onClick={joinB} disabled={!s || s.bJoined} data-who="b">
              {s?.bJoined ? 'B ist dabei' : 'B abonniert'}
            </button>
            <button type="button" className="btn btn-ghost ngsj-btn" onClick={complete} disabled={!s || done}>
              complete()
            </button>
            <button type="button" className="btn btn-ghost ngsj-btn" onClick={fail} disabled={!s || done}>
              error()
            </button>
          </div>
        }
        preview={
          <>
            <p className="ngsj-calls">
              <span className="ngsj-calls-h">Aufrufe:</span> {s && s.calls.length ? s.calls.join(' · ') : 'noch keine'}
            </p>
            <div className="ngsj-lanes">
              {LANES.map((l) => (
                <div key={l.key} className="ngsj-lane" role="group" aria-label={l.full}>
                  <p className="ngsj-lane-name" aria-hidden="true">
                    {l.short}
                  </p>
                  <div className="ngsj-rows">
                    <div className="ngsj-row" data-who="a">
                      <span className="ngsj-who" aria-hidden="true">
                        A
                      </span>
                      <Marbles evs={s?.rec[l.key].A ?? []} label={`${l.full}, Abonnent A`} />
                    </div>
                    <div className="ngsj-row" data-who="b">
                      <span className="ngsj-who" aria-hidden="true">
                        B
                      </span>
                      <Marbles evs={s?.rec[l.key].B ?? []} label={`${l.full}, Abonnent B`} waiting="noch nicht dabei" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="ngsj-calls">
              <span className="ngsj-calls-h">Gelesen:</span> <code>getValue()</code> = {getValue} · Replay-Puffer: {buffer}
            </p>
            <p className="ngsj-legend" aria-hidden="true">
              <span>
                <b className="ngsj-l-join">|</b> Abo
              </span>
              <span>○ next</span>
              <span>
                <b className="ngsj-l-sync">◌</b> sofort
              </span>
              <span>┃ complete</span>
              <span className="ngsj-l-err">✕ error</span>
            </p>
          </>
        }
        result={<p aria-live="polite">{text}</p>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Labor: nichts, share(), shareReplay()                                                     */
/* ------------------------------------------------------------------------------------------ */

type OpKey = 'none' | 'share' | 'sr' | 'srrc';
type SrcKind = 'interval' | 'http';

const OPS: Record<OpKey, { label: string; code: string; make: () => MonoTypeOperatorFunction<Msg> }> = {
  none: { label: 'ohne', code: '', make: () => (s) => s },
  share: { label: 'share()', code: '.pipe(share())', make: () => share() },
  sr: { label: 'shareReplay(1)', code: '.pipe(shareReplay(1))', make: () => shareReplay(1) },
  srrc: {
    label: 'shareReplay + refCount',
    code: '.pipe(shareReplay({ bufferSize: 1, refCount: true }))',
    make: () => shareReplay({ bufferSize: 1, refCount: true }),
  },
};

const SRC_CODE: Record<SrcKind, string> = {
  interval: 'interval(1000) // Live-Daten',
  http: "http.get('/api/parking')",
};

/** Abonnenten heißen wie die Teile des Parkhaus-Dashboards */
const NAMES = ['Karte', 'Liste', 'Kopfzeile', 'Detail'];
const subName = (no: number) => NAMES[(no - 1) % NAMES.length] + (no > NAMES.length ? ' ' + no : '');

interface Msg {
  exec: number;
  v: string;
}
interface Exec {
  id: number;
  state: 'läuft' | 'fertig' | 'gestoppt';
  last: string | null;
}
interface SubRec {
  no: number;
  sub: Subscription | null;
  last: string | null;
  exec: number | null;
  state: 'aktiv' | 'fertig';
  fromBuffer: boolean;
}
interface LabState {
  sched: VirtualTimeScheduler;
  now: number;
  execs: Exec[];
  subs: SubRec[];
  shared: Observable<Msg>;
  log: string[];
  execNo: number;
  subNo: number;
}

const MAX_ACTIVE = 4;

function createLab(op: OpKey, kind: SrcKind): LabState {
  const sched = new VirtualTimeScheduler();
  const st = { sched, now: 0, execs: [], subs: [], log: [], execNo: 0, subNo: 0 } as unknown as LabState;
  const source = new Observable<Msg>((subscriber) => {
    const exec: Exec = { id: ++st.execNo, state: 'läuft', last: null };
    st.execs.push(exec);
    st.log.push(kind === 'http' ? `Request #${exec.id} gestartet` : `Quelle gestartet #${exec.id}`);
    const inner$ = kind === 'interval' ? interval(1000, sched).pipe(map(String)) : timer(1000, sched).pipe(map(() => 'Antwort'));
    const inner = inner$.subscribe({
      next: (v) => {
        exec.last = v;
        subscriber.next({ exec: exec.id, v });
      },
      complete: () => {
        exec.state = 'fertig';
        st.log.push(`Request #${exec.id} fertig (complete)`);
        subscriber.complete();
      },
    });
    return () => {
      inner.unsubscribe();
      if (exec.state === 'läuft') {
        exec.state = 'gestoppt';
        st.log.push(kind === 'http' ? `Request #${exec.id} abgebrochen` : `Quelle #${exec.id} gestoppt`);
      }
    };
  });
  st.shared = source.pipe(OPS[op].make());
  return st;
}

function disposeLab(st: LabState | null) {
  st?.subs.forEach((r) => r.sub?.unsubscribe());
}

export function ShareLaborPlayground({ initialKind = 'http', title = 'Labor: teilen oder nicht?' }: { initialKind?: SrcKind; title?: string }) {
  const [op, setOp] = useState<OpKey>('sr');
  const [kind, setKind] = useState<SrcKind>(initialKind);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const st = useRef<LabState | null>(null);

  const restart = (o: OpKey, k: SrcKind) => {
    disposeLab(st.current);
    st.current = createLab(o, k);
    bump();
  };
  useEffect(() => {
    st.current = createLab('sr', initialKind);
    bump();
    return () => {
      disposeLab(st.current);
      st.current = null;
    };
  }, []);

  const s = st.current;
  const active = s ? s.subs.filter((r) => r.state === 'aktiv') : [];

  const addSub = () => {
    if (!s || active.length >= MAX_ACTIVE) return;
    const rec: SubRec = { no: ++s.subNo, sub: null, last: null, exec: null, state: 'aktiv', fromBuffer: false };
    s.subs.push(rec);
    s.log.push(`${subName(rec.no)} abonniert`);
    let sync = true;
    rec.sub = s.shared.subscribe({
      next: (m) => {
        rec.last = m.v;
        rec.exec = m.exec;
        if (sync) {
          rec.fromBuffer = true;
          s.log.push(`${subName(rec.no)}: ${m.v} sofort aus dem Puffer`);
        }
      },
      complete: () => {
        rec.state = 'fertig';
      },
    });
    sync = false;
    // Nur die letzten Einträge zeigen
    while (s.subs.length > 5) {
      const i = s.subs.findIndex((r) => r.state === 'fertig');
      if (i < 0) break;
      s.subs.splice(i, 1);
    }
    bump();
  };

  const removeSub = () => {
    if (!s) return;
    const rec = [...s.subs].reverse().find((r) => r.state === 'aktiv');
    if (!rec) return;
    s.log.push(`${subName(rec.no)} abgemeldet`);
    rec.sub?.unsubscribe();
    s.subs = s.subs.filter((r) => r !== rec);
    bump();
  };

  const tick = () => {
    if (!s) return;
    s.now += 1000;
    s.sched.maxFrames = s.now;
    s.sched.flush();
    s.sched.frame = s.now;
    bump();
  };

  const running = s ? s.execs.filter((e) => e.state === 'läuft') : [];
  const leaking = running.length > 0 && active.length === 0;
  const execShown = s ? s.execs.slice(-3).reverse() : [];

  const unit = kind === 'http' ? 'Requests' : 'Quellen';
  let text: string;
  if (!s || s.execNo === 0) text = 'Noch läuft nichts. Eine Quelle startet erst mit dem ersten Abo.';
  else if (leaking)
    text =
      kind === 'http'
        ? 'Niemand hört zu, der Request läuft trotzdem zu Ende (refCount: false). Die Antwort landet im Puffer.'
        : 'Leck: Niemand hört zu, aber die Quelle läuft weiter (refCount: false).';
  else if (op === 'none') text = `Ohne Teilen startet jedes Abo eine eigene Ausführung: bisher ${s.execNo} ${s.execNo === 1 ? (kind === 'http' ? 'Request' : 'Quelle') : unit}.`;
  else if (op === 'share') text = 'Geteilt wird nur, solange jemand zuhört. Nach dem Ende oder bei 0 Abos startet das nächste Abo neu.';
  else if (op === 'sr')
    text =
      kind === 'http'
        ? 'Ein Request für alle. Späte bekommen die gespeicherte Antwort sofort.'
        : 'shareReplay(1) teilt und gibt Späten den letzten Wert. Melde alle ab und lass Zeit vergehen.';
  else
    text =
      kind === 'http'
        ? 'Gehen alle vor der Antwort, bricht der Request ab. Eine fertige Antwort bleibt gespeichert.'
        : 'refCount: true stoppt die Quelle bei 0 Abos. Das nächste Abo startet neu.';

  const shownLog = s ? s.log.slice(-2) : [];

  return (
    <Mini>
      <Playground
        title={title}
        task={<p>Echtes RxJS, Zeit per Klick. Antwort nach 1 s.</p>}
        onReset={() => {
          setOp('sr');
          setKind(initialKind);
          restart('sr', initialKind);
        }}
        controls={
          <>
            <div className="ngsj-two">
              <Select
                label="Operator"
                value={op}
                options={(Object.keys(OPS) as OpKey[]).map((k) => ({ value: k, label: OPS[k].label }))}
                onChange={(o) => {
                  setOp(o);
                  restart(o, kind);
                }}
              />
              <Segmented
                label="Quelle"
                value={kind}
                options={[
                  { value: 'http', label: 'HTTP' },
                  { value: 'interval', label: 'Live' },
                ]}
                onChange={(k) => {
                  setKind(k);
                  restart(op, k);
                }}
              />
            </div>
            <div className="ngsj-btns ngsj-btns-3">
              <button type="button" className="btn btn-ghost ngsj-btn" onClick={addSub} disabled={active.length >= MAX_ACTIVE}>
                + Abonnent
              </button>
              <button type="button" className="btn btn-ghost ngsj-btn" onClick={removeSub} disabled={active.length === 0}>
                − Abonnent
              </button>
              <button type="button" className="btn btn-ghost ngsj-btn" onClick={tick}>
                1 s weiter
              </button>
            </div>
          </>
        }
        preview={
          <>
            <pre className="ngsj-code">{`data$ = ${SRC_CODE[kind]}${OPS[op].code ? '\n  ' + OPS[op].code : ''}`}</pre>
            <dl className="ngsj-lab">
              <dt>Zeit</dt>
              <dd className="ngsj-time">{(s?.now ?? 0) / 1000} s</dd>
              <dt>Zähler</dt>
              <dd className="ngsj-time">
                gestartet <b>{s?.execNo ?? 0}</b> · laufen <b>{running.length}</b> · Abos <b>{active.length}</b>
              </dd>
              <dt>{unit}</dt>
              <dd>
                <ul className="ngsj-chips" aria-label={unit}>
                  {execShown.length === 0 && <li className="ngsj-empty">keine</li>}
                  {execShown.map((e) => (
                    <li key={e.id} className="ngsj-chip" data-state={e.state} data-tone={e.id % 3}>
                      <b>#{e.id}</b> {e.state === 'läuft' ? (kind === 'http' ? 'wartet' : 'läuft') : e.state === 'fertig' ? 'fertig' : kind === 'http' ? 'abgebrochen' : 'gestoppt'}
                      {kind === 'interval' && e.last !== null && <> · {e.last}</>}
                    </li>
                  ))}
                </ul>
              </dd>
              <dt>Abos</dt>
              <dd>
                <ul className="ngsj-chips" aria-label="Abonnenten">
                  {s && s.subs.length === 0 && <li className="ngsj-empty">keine</li>}
                  {s?.subs.map((r) => (
                    <li key={r.no} className="ngsj-chip" data-tone={r.exec === null ? 'x' : r.exec % 3} data-buf={r.fromBuffer || undefined}>
                      <b>{subName(r.no)}</b> {r.last === null ? 'wartet' : r.last === 'Antwort' ? <Sr>Antwort</Sr> : r.last}
                      {r.exec !== null && <> #{r.exec}</>}
                      {r.fromBuffer && <Sr> aus dem Puffer</Sr>}
                      {r.state === 'fertig' && (
                        <>
                          {' '}
                          <span aria-hidden="true">✓</span>
                          <Sr>fertig</Sr>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </dd>
            </dl>
            <ol className="ngsj-log" aria-label="Letzte Ereignisse" start={Math.max(1, (s?.log.length ?? 0) - 1)}>
              {shownLog.length === 0 ? <li className="ngsj-empty">noch nichts</li> : shownLog.map((l, i) => <li key={(s?.log.length ?? 0) - shownLog.length + i}>{l}</li>)}
            </ol>
          </>
        }
        result={
          <p aria-live="polite" className={leaking ? 'ngsj-warn' : undefined}>
            {text}
          </p>
        }
      />
    </Mini>
  );
}
