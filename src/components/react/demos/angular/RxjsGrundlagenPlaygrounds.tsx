'use client';

import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { Observable, from, fromEvent, of, timer, type Subscription } from 'rxjs';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-rxjs-grundlagen.css';

/*
 * Drei kleine Demos für angular/rxjs-grundlagen, alle am Beispiel der Parkhaus-Anzeige (freeSpaces$).
 * Hier läuft kein Angular, aber echtes RxJS 7.8
 * (geprüft Dezember 2026). Alle Quellen, subscribe(), unsubscribe(), add() und Teardowns sind
 * echte RxJS-Aufrufe. Gezeichnet wird nur, was die Observer-Callbacks wirklich melden.
 * Zeiten sind echte Timer im Browser, darum können sie um einige Millisekunden schwanken.
 * Keine Animation: Marken erscheinen, wenn das Ereignis passiert.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngrg-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* Zeitleiste                                                                                  */
/* ------------------------------------------------------------------------------------------ */

type MarkKind = 'sub' | 'work' | 'next' | 'complete' | 'error' | 'unsub' | 'ignored';

interface Mark {
  t: number;
  kind: MarkKind;
  label?: string;
}

interface Lane {
  name: string;
  /** Farbe: a (blau) oder b (lila) */
  tone: 'a' | 'b';
  marks: Mark[];
  start: number | null;
  end: number | null;
}

const newLane = (name: string, tone: 'a' | 'b'): Lane => ({ name, tone, marks: [], start: null, end: null });

const KIND_TEXT: Record<MarkKind, string> = {
  sub: 'subscribe',
  work: 'Arbeit startet',
  next: 'next',
  complete: 'complete',
  error: 'error',
  unsub: 'abgemeldet',
  ignored: 'Ergebnis ignoriert',
};

function laneSummary(l: Lane): string {
  if (l.marks.length === 0) return `${l.name}: noch nichts`;
  return `${l.name}: ` + l.marks.map((m) => (m.kind === 'next' ? `next ${m.label}` : KIND_TEXT[m.kind])).join(', ');
}

function Lanes({ lanes, windowMs }: { lanes: Lane[]; windowMs: number }) {
  const X0 = 30;
  const X1 = 330;
  const H = 30;
  const top = 6;
  const height = top + lanes.length * H + 16;
  const x = (t: number) => X0 + Math.min(1, Math.max(0, t / windowMs)) * (X1 - X0);
  const seconds = Array.from({ length: Math.floor(windowMs / 1000) + 1 }, (_, i) => i);
  return (
    <svg className="ngrg-lanes" viewBox={`0 0 340 ${height}`} role="img" aria-label={'Zeitleiste. ' + lanes.map(laneSummary).join('. ')}>
      {lanes.map((l, i) => {
        const y = top + i * H + H / 2;
        // Gleichzeitige (synchrone) Ereignisse nebeneinander zeichnen, damit sie lesbar bleiben
        let last = -Infinity;
        const placed = l.marks.map((m) => {
          let px = x(m.t);
          const gap = m.kind === 'next' || m.kind === 'ignored' ? 24 : 13;
          if (px < last + gap) px = last + gap;
          last = px;
          return { ...m, px };
        });
        return (
          <g key={l.name} className={`ngrg-lane-${l.tone}`}>
            <text x="4" y={y + 4} fontWeight="700">
              {l.name}
            </text>
            <line className="ngrg-base" x1={X0} x2={X1} y1={y} y2={y} />
            {l.start !== null && <line className="ngrg-active" x1={x(l.start)} x2={x(l.end ?? windowMs)} y1={y} y2={y} />}
            {placed.map((m, j) => {
              const key = `${l.name}-${j}`;
              switch (m.kind) {
                case 'sub':
                  return <line key={key} className="ngrg-sub" x1={m.px} x2={m.px} y1={y - 11} y2={y + 11} />;
                case 'work':
                  return <rect key={key} className="ngrg-work" x={m.px - 4} y={y - 14} width="8" height="8" />;
                case 'next':
                  return (
                    <g key={key}>
                      <circle className="ngrg-dot" cx={m.px} cy={y} r="11.5" />
                      <text x={m.px} y={y + 4} textAnchor="middle">
                        {m.label}
                      </text>
                    </g>
                  );
                case 'ignored':
                  return (
                    <g key={key}>
                      <circle className="ngrg-ignored" cx={m.px} cy={y} r="11.5" />
                      <text x={m.px} y={y + 4} textAnchor="middle">
                        {m.label}
                      </text>
                    </g>
                  );
                case 'complete':
                  return <line key={key} className="ngrg-complete" x1={m.px} x2={m.px} y1={y - 11} y2={y + 11} />;
                case 'error':
                  return (
                    <g key={key} className="ngrg-error">
                      <line x1={m.px - 7} x2={m.px + 7} y1={y - 7} y2={y + 7} />
                      <line x1={m.px - 7} x2={m.px + 7} y1={y + 7} y2={y - 7} />
                    </g>
                  );
                case 'unsub':
                  return <line key={key} className="ngrg-unsub" x1={m.px} x2={m.px} y1={y - 13} y2={y + 13} />;
              }
            })}
          </g>
        );
      })}
      <g className="ngrg-axis">
        {seconds.map((s) => (
          <text key={s} x={x(s * 1000)} y={height - 4} textAnchor={s === 0 ? 'start' : 'middle'}>
            {s} s
          </text>
        ))}
      </g>
    </svg>
  );
}

function Legend({ work = false }: { work?: boolean }) {
  return (
    <p className="ngrg-legend">
      <span>
        <b>|</b> Abo
      </span>
      <span>○ next</span>
      <span>
        <b>┃</b> complete
      </span>
      <span className="ngrg-l-err">
        <b>✕</b> error
      </span>
      <span className="ngrg-l-unsub">
        <b>┆</b> abgemeldet
      </span>
      {work && (
        <span className="ngrg-l-work">
          <b>■</b> Arbeit
        </span>
      )}
    </p>
  );
}

function Log({ lines, label, max = 4 }: { lines: string[]; label: string; max?: number }) {
  const shown = lines.slice(-max);
  return (
    <ol className="ngrg-log" aria-label={label} start={Math.max(1, lines.length - max + 1)}>
      {shown.length === 0 ? <li className="ngrg-log-empty">noch nichts</li> : shown.map((l, i) => <li key={lines.length - shown.length + i}>{l}</li>)}
    </ol>
  );
}

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/* ------------------------------------------------------------------------------------------ */
/* 1. Observable-Lebenslauf                                                                    */
/* ------------------------------------------------------------------------------------------ */

type SrcKey = 'live' | 'closes' | 'error' | 'event';

const SRC: Record<SrcKey, { label: string }> = {
  live: { label: 'freeSpaces$: live (endet nie)' },
  closes: { label: 'freeSpaces$: Parkhaus schließt' },
  error: { label: 'freeSpaces$: Sensor defekt' },
  event: { label: "fromEvent(knopf, 'click')" },
};

const WINDOW = 4000;
const TICK = 700;

/** Freie Plätze im Parkhaus: Zufallswert wie im Text (randomSpaces) */
const randomSpaces = () => 60 + Math.floor(Math.random() * 90);

export function ObservableLebenslaufPlayground() {
  const [source, setSource] = useState<SrcKey>('live');
  const [log, setLog] = useState<string[]>([]);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const lanes = useRef<Record<'A' | 'B', Lane>>({ A: newLane('A', 'a'), B: newLane('B', 'b') });
  const subs = useRef<Partial<Record<'A' | 'B', Subscription>>>({});
  const t0 = useRef<number | null>(null);
  const windowTimer = useRef<number | null>(null);
  const windowOver = useRef(false);
  const silent = useRef(false);
  const stats = useRef({ runs: 0, teardowns: 0, unsubs: 0 });
  const logRef = useRef<string[]>([]);
  const clickBtn = useRef<HTMLButtonElement | null>(null);
  const eventNo = useRef(new WeakMap<Event, number>());
  const eventCount = useRef(0);

  const now = () => (t0.current === null ? 0 : performance.now() - t0.current);
  const add = (text: string) => {
    if (silent.current) return;
    logRef.current = [...logRef.current, text];
    setLog(logRef.current);
  };

  const stopAll = () => {
    silent.current = true;
    subs.current.A?.unsubscribe();
    subs.current.B?.unsubscribe();
    silent.current = false;
    subs.current = {};
    if (windowTimer.current !== null) window.clearTimeout(windowTimer.current);
    windowTimer.current = null;
  };

  const clear = () => {
    stopAll();
    lanes.current = { A: newLane('A', 'a'), B: newLane('B', 'b') };
    t0.current = null;
    windowOver.current = false;
    stats.current = { runs: 0, teardowns: 0, unsubs: 0 };
    logRef.current = [];
    eventCount.current = 0;
    eventNo.current = new WeakMap();
    setLog([]);
    bump();
  };

  useEffect(() => () => stopAll(), []);

  const label = (v: unknown): string => {
    if (v instanceof Event) {
      let n = eventNo.current.get(v);
      if (n === undefined) {
        n = ++eventCount.current;
        eventNo.current.set(v, n);
      }
      return '#' + n;
    }
    return String(v);
  };

  const make = (key: SrcKey, name: string): Observable<unknown> => {
    if (key === 'event') return fromEvent(clickBtn.current as HTMLButtonElement, 'click');
    // freeSpaces$ wie im Text: eigener Timer pro Abo, Teardown räumt ihn ab
    return new Observable<number>((subscriber) => {
      add(`${name}: Ausführung startet, eigener Timer`);
      let tick = 0;
      const id = window.setInterval(() => {
        tick++;
        if (key === 'error' && tick === 3) subscriber.error(new Error('Sensor defekt'));
        else if (key === 'closes' && tick === 4) subscriber.complete();
        else subscriber.next(randomSpaces());
      }, TICK);
      return () => {
        window.clearInterval(id);
        add(`${name}: Teardown: clearInterval`);
      };
    });
  };

  const endWindow = () => {
    windowTimer.current = null;
    windowOver.current = true;
    for (const name of ['A', 'B'] as const) {
      const s = subs.current[name];
      if (s && !s.closed) {
        lanes.current[name].marks.push({ t: WINDOW, kind: 'unsub' });
        add(`Zeitfenster voll: Demo meldet ${name} ab`);
        s.unsubscribe();
      }
    }
    bump();
  };

  const subscribe = (name: 'A' | 'B') => {
    if (windowOver.current) clear();
    if (t0.current === null) {
      t0.current = performance.now();
      windowTimer.current = window.setTimeout(endWindow, WINDOW);
    }
    const lane = newLane(name, name === 'A' ? 'a' : 'b');
    lanes.current[name] = lane;
    lane.start = now();
    lane.marks.push({ t: lane.start, kind: 'sub' });
    stats.current.runs++;
    add(`${name}: subscribe()`);
    const sub = make(source, name).subscribe({
      next: (v) => {
        const l = label(v);
        lane.marks.push({ t: now(), kind: 'next', label: l });
        add(`${name}: next(${l})`);
        bump();
      },
      error: (e: unknown) => {
        lane.marks.push({ t: now(), kind: 'error' });
        add(`${name}: error(${errText(e)})`);
        bump();
      },
      complete: () => {
        lane.marks.push({ t: now(), kind: 'complete' });
        add(`${name}: complete()`);
        bump();
      },
    });
    // add(): eigener Aufräum-Schritt. Ist das Abo schon zu (synchrone Quelle), läuft er sofort.
    sub.add(() => {
      lane.end = now();
      stats.current.teardowns++;
      add(`${name}: Abo geschlossen`);
      bump();
    });
    subs.current[name] = sub;
    bump();
  };

  const unsubscribe = (name: 'A' | 'B') => {
    const s = subs.current[name];
    if (!s || s.closed) return;
    lanes.current[name].marks.push({ t: now(), kind: 'unsub' });
    stats.current.unsubs++;
    add(`${name}: unsubscribe()`);
    s.unsubscribe();
    bump();
  };

  const changeSource = (s: SrcKey) => {
    clear();
    setSource(s);
  };

  const active = (name: 'A' | 'B') => !!subs.current[name] && !subs.current[name]!.closed;
  const activeCount = (active('A') ? 1 : 0) + (active('B') ? 1 : 0);
  const usedB = lanes.current.B.start !== null;
  const usedA = lanes.current.A.start !== null;

  const TEXT: Record<SrcKey, string> = {
    live: 'Endet nie. Nur unsubscribe() stoppt den Timer.',
    closes: 'Nach drei Werten kommt complete, der Teardown läuft von selbst.',
    error: 'Nach zwei Werten kommt error, danach nichts mehr.',
    event: 'Klicke „Aktualisieren“. Frühere Klicks sind verpasst.',
  };
  const COLD: Record<SrcKey, string> = {
    live: ' Zwei Timer, andere Zahlen (cold).',
    closes: ' B hat eigene Werte (cold).',
    error: ' B hat eigene Werte (cold).',
    event: ' A und B sehen dieselben Klicks (hot).',
  };

  let text: string;
  if (!usedA && !usedB) text = 'Ohne subscribe() passiert nichts. Starte die Tafel (A).';
  else {
    text = TEXT[source] + (usedA && usedB ? (COLD[source] ?? '') : '');
    if (windowOver.current) text += ' Zeit um, Demo hat abgemeldet.';
    else if (stats.current.unsubs > 0) text += ' Danach kommt nichts mehr.';
  }

  const laneButton = (name: 'A' | 'B') =>
    active(name) ? (
      <button type="button" className="btn btn-ghost ngrg-btn" data-lane={name.toLowerCase()} onClick={() => unsubscribe(name)}>
        {name} beenden
      </button>
    ) : (
      <button type="button" className="btn btn-ghost ngrg-btn" data-lane={name.toLowerCase()} onClick={() => subscribe(name)}>
        Abo {name}
      </button>
    );

  return (
    <Mini>
      <Playground
        title="Observable-Lebenslauf"
        task={<p>A = Tafel, B = Badge. Zeitfenster: 4 s.</p>}
        onReset={() => changeSource('live')}
        controls={
          <>
            <Select
              label="Quelle"
              value={source}
              options={(Object.keys(SRC) as SrcKey[]).map((k) => ({ value: k, label: SRC[k].label }))}
              onChange={changeSource}
            />
            <div className="ngrg-row">
              {laneButton('A')}
              {laneButton('B')}
              {source === 'event' && (
                <button type="button" ref={clickBtn} className="btn btn-ghost ngrg-source-btn">
                  Aktualisieren
                </button>
              )}
            </div>
          </>
        }
        preview={
          <>
            <Lanes lanes={[lanes.current.A, lanes.current.B]} windowMs={WINDOW} />
            <Legend />
            <Log lines={log} label="Log der Abos" max={3} />
          </>
        }
        computed={[
          { label: 'Läufe', value: String(stats.current.runs) },
          { label: 'aktiv', value: String(activeCount) },
          { label: 'beendet', value: String(stats.current.teardowns) },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Echtes RxJS 7.8, Läufe = Ausführungen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Promise und Observable                                                                   */
/* ------------------------------------------------------------------------------------------ */

const DELAY = 1500;
const PO_WINDOW = 3000;

type Work = 'none' | 'running' | 'done' | 'cancelled';

export function PromiseVsObservablePlayground() {
  const [log, setLog] = useState<string[]>([]);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const lanes = useRef({ P: newLane('P', 'a'), O: newLane('O', 'b') });
  const t0 = useRef(0);
  const state = useRef({ created: false, subscribed: false, cancelled: false, pWork: 'none' as Work, oWork: 'none' as Work, teardown: false });
  const obs = useRef<Observable<string> | null>(null);
  const sub = useRef<Subscription | null>(null);
  const pTimer = useRef<number | null>(null);
  const gen = useRef(0);
  const logRef = useRef<string[]>([]);

  const now = () => performance.now() - t0.current;
  const add = (text: string) => {
    logRef.current = [...logRef.current, text];
    setLog(logRef.current);
  };

  const stop = () => {
    gen.current++;
    sub.current?.unsubscribe();
    sub.current = null;
    if (pTimer.current !== null) window.clearTimeout(pTimer.current);
    pTimer.current = null;
  };
  useEffect(() => () => stop(), []);

  const reset = () => {
    stop();
    lanes.current = { P: newLane('P', 'a'), O: newLane('O', 'b') };
    state.current = { created: false, subscribed: false, cancelled: false, pWork: 'none', oWork: 'none', teardown: false };
    obs.current = null;
    logRef.current = [];
    setLog([]);
    bump();
  };

  const create = () => {
    reset();
    const myGen = gen.current;
    t0.current = performance.now();
    const st = state.current;
    st.created = true;
    const P = lanes.current.P;
    const O = lanes.current.O;

    // Promise: Der Executor läuft sofort, die Arbeit startet beim Erzeugen
    const promise = new Promise<string>((resolve) => {
      P.start = 0;
      P.marks.push({ t: 0, kind: 'work' });
      st.pWork = 'running';
      add('P: loadFreeSpaces(), Abfrage startet sofort');
      pTimer.current = window.setTimeout(() => resolve(String(randomSpaces())), DELAY);
    });
    promise.then((v) => {
      if (gen.current !== myGen) return;
      st.pWork = 'done';
      P.end = now();
      if (st.subscribed && !st.cancelled) {
        P.marks.push({ t: now(), kind: 'next', label: v });
        add(`P: then() bekommt ${v}`);
      } else {
        P.marks.push({ t: now(), kind: 'ignored', label: v });
        add(st.cancelled ? 'P: Arbeit fertig, Ergebnis wird ignoriert' : 'P: Arbeit fertig, niemand hört zu');
      }
      bump();
    });

    // Observable: nur eine Beschreibung. Die Arbeit startet erst mit subscribe()
    obs.current = new Observable<string>((subscriber) => {
      O.marks.push({ t: now(), kind: 'work' });
      st.oWork = 'running';
      add('O: Abfrage startet (wegen subscribe)');
      const id = window.setTimeout(() => {
        st.oWork = 'done';
        subscriber.next(String(randomSpaces()));
        subscriber.complete();
      }, DELAY);
      return () => {
        window.clearTimeout(id);
        st.teardown = true;
        if (st.oWork === 'running') {
          st.oWork = 'cancelled';
          add('O: Teardown: clearTimeout, Abfrage gestoppt');
        } else add('O: Teardown nach complete, nichts mehr zu tun');
      };
    });
    add('O: freeSpacesOnce$ erzeugt, nichts passiert');
    bump();
  };

  const subscribe = () => {
    const st = state.current;
    if (!st.created || st.subscribed || !obs.current) return;
    st.subscribed = true;
    const P = lanes.current.P;
    const O = lanes.current.O;
    P.marks.push({ t: now(), kind: 'sub' });
    add('P: then() registriert');
    O.start = now();
    O.marks.push({ t: O.start, kind: 'sub' });
    add('O: subscribe()');
    sub.current = obs.current.subscribe({
      next: (v) => {
        O.marks.push({ t: now(), kind: 'next', label: v });
        add(`O: next(${v})`);
        bump();
      },
      complete: () => {
        O.marks.push({ t: now(), kind: 'complete' });
        O.end = now();
        add('O: complete()');
        bump();
      },
    });
    bump();
  };

  const cancel = () => {
    const st = state.current;
    if (!st.subscribed || st.cancelled) return;
    st.cancelled = true;
    const P = lanes.current.P;
    const O = lanes.current.O;
    P.marks.push({ t: now(), kind: 'unsub' });
    add(st.pWork === 'running' ? 'P: kein Abbruch möglich, Arbeit läuft weiter' : 'P: schon fertig');
    O.marks.push({ t: now(), kind: 'unsub' });
    if (O.end === null) O.end = now();
    add('O: unsubscribe()');
    sub.current?.unsubscribe();
    bump();
  };

  const st = state.current;
  const WORK_TEXT: Record<Work, string> = { none: 'wartet', running: 'läuft', done: 'fertig', cancelled: 'gestoppt' };

  let text: string;
  if (!st.created) text = 'Welche Seite beginnt sofort mit der Arbeit?';
  else if (!st.subscribed)
    text =
      st.pWork === 'done'
        ? 'Die Promise ist fertig, ohne then(). Das Observable hat nie angefangen.'
        : 'Die Promise arbeitet schon (eager). Das Observable wartet auf subscribe() (lazy).';
  else if (st.cancelled)
    text =
      st.oWork === 'cancelled'
        ? 'Der Teardown hat das Observable gestoppt. Die Promise läuft zu Ende, ihr Ergebnis wird nur ignoriert.'
        : 'Zu spät: Beide waren schon fertig.';
  else if (st.oWork === 'done') text = 'Beide haben geliefert. Das Observable endet mit complete und räumt auf.';
  else text = 'Beide laufen. Brich jetzt ab!';

  return (
    <Mini>
      <Playground
        title="Promise und Observable"
        task={<p>Abfrage: 1,5 s. Brich vor der Antwort ab.</p>}
        onReset={reset}
        controls={
          <div className="ngrg-row">
            <button type="button" className="btn btn-ghost ngrg-btn" onClick={create}>
              Erzeugen
            </button>
            <button type="button" className="btn btn-ghost ngrg-btn" onClick={subscribe} disabled={!st.created || st.subscribed}>
              Abonnieren
            </button>
            <button type="button" className="btn btn-ghost ngrg-btn" onClick={cancel} disabled={!st.subscribed || st.cancelled}>
              Abbrechen
            </button>
          </div>
        }
        preview={
          <>
            <Lanes lanes={[lanes.current.P, lanes.current.O]} windowMs={PO_WINDOW} />
            <Legend work />
            <Log lines={log} label="Log von Promise (P) und Observable (O)" max={3} />
          </>
        }
        computed={[
          { label: 'Promise', value: WORK_TEXT[st.pWork] },
          { label: 'Observable', value: WORK_TEXT[st.oWork] },
          { label: 'Teardown', value: st.teardown ? 'gelaufen' : 'nein' },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="P = Promise, O = Observable. Echte Promise, echtes RxJS, Timer statt Netzwerk."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Synchron oder später?                                                                    */
/* ------------------------------------------------------------------------------------------ */

type SyncKey = 'of' | 'promise' | 'timer';

const SYNC_SRC: Record<SyncKey, { label: string; code: string; make: () => Observable<number>; mode: string }> = {
  of: { label: 'of(120): Wert aus dem Cache', code: 'of(120)', make: () => of(120), mode: 'synchron' },
  promise: { label: 'from(loadFreeSpaces()): Promise', code: 'from(promise)', make: () => from(Promise.resolve(120)), mode: 'Microtask' },
  timer: { label: 'timer(0): Timer mit 0 ms', code: 'timer(0)', make: () => timer(0), mode: 'Task (Timer)' },
};

export function SynchronPlayground() {
  const [source, setSource] = useState<SyncKey>('of');
  const [lines, setLines] = useState<string[]>([]);
  const sub = useRef<Subscription | null>(null);

  useEffect(() => () => sub.current?.unsubscribe(), []);

  const run = () => {
    sub.current?.unsubscribe();
    const out: string[] = [];
    const push = (s: string) => {
      out.push(s);
      setLines([...out]);
    };
    push('vor subscribe()');
    sub.current = SYNC_SRC[source].make().subscribe({
      next: (v) => push(`next(${v})`),
      complete: () => push('complete()'),
    });
    push('nach subscribe()');
  };

  const change = (s: SyncKey) => {
    sub.current?.unsubscribe();
    setSource(s);
    setLines([]);
  };

  const after = lines.indexOf('nach subscribe()');
  const before = after < 0 ? 0 : lines.slice(0, after).filter((l) => l.startsWith('next')).length;
  const done = lines.includes('complete()');

  let text: string;
  if (lines.length === 0) text = 'Steht „nach subscribe()“ vor oder nach den Werten?';
  else if (source === 'of') text = 'of() liefert Wert und complete, während subscribe() noch läuft. „nach subscribe()“ kommt zuletzt.';
  else if (source === 'promise')
    text = 'Eine Promise liefert nie synchron. Der Wert kommt als Microtask nach dem aktuellen Code.';
  else text = 'timer(0) nutzt einen echten Timer. Der Wert kommt in einem späteren Task.';

  return (
    <Mini>
      <Playground
        title="Synchron oder später?"
        task={<p>Code wie oben. Rate die Reihenfolge, dann führe aus.</p>}
        onReset={() => change('of')}
        controls={
          <div className="ngrg-row">
            <Select
              label="Quelle"
              value={source}
              options={(Object.keys(SYNC_SRC) as SyncKey[]).map((k) => ({ value: k, label: SYNC_SRC[k].label }))}
              onChange={change}
            />
            <button type="button" className="btn btn-ghost ngrg-btn" onClick={run}>
              Ausführen
            </button>
          </div>
        }
        preview={
          <>
            <ol className="ngrg-log" aria-label="Ausgabe in Reihenfolge">
              {lines.length === 0 ? (
                <li className="ngrg-log-empty">noch nicht ausgeführt</li>
              ) : (
                lines.map((l, i) => (
                  <li key={i} className={l === 'nach subscribe()' ? 'ngrg-mark-line' : undefined}>
                    {l}
                  </li>
                ))
              )}
            </ol>
          </>
        }
        computed={[
          { label: 'Werte vor „nach“', value: lines.length ? String(before) : '–' },
          { label: 'Zustellung', value: lines.length ? SYNC_SRC[source].mode : '–' },
          { label: 'complete', value: lines.length ? (done ? 'ja' : 'noch nicht') : '–' },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Echtes RxJS 7.8, echte Reihenfolge im Browser."
      />
    </Mini>
  );
}
