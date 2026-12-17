'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import { Observable, Subject, catchError, defer, of, retry, switchMap, takeUntil, throwError, type Subscription } from 'rxjs';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-rxjs-fehler-cleanup.css';

/*
 * Zwei kleine Demos für angular/rxjs-fehler-cleanup, beide an der Parkhaus-Tafel aus dem Text.
 * Hier läuft kein Angular, aber echtes RxJS 7.8.2 (geprüft Dezember 2026): switchMap, catchError,
 * retry, takeUntil, Subscriptions und Teardowns sind echte Aufrufe. Gezeichnet wird nur, was die
 * Callbacks wirklich melden.
 * Demo 1 nutzt keine echte Zeit: Ein Klick ist ein Takt des Timers (ein Subject steht für timer()).
 * Demo 2 nutzt kurze echte Timer, startet aber erst nach einem Klick. Keine Animationen.
 */

const randomSpaces = () => 60 + Math.floor(Math.random() * 90);

/* ------------------------------------------------------------------------------------------ */
/* 1. Wo steht catchError?                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'none' | 'outer' | 'inner' | 'retry';

const MODE_LABEL: Record<Mode, string> = {
  none: 'ohne catchError',
  outer: 'catchError außen',
  inner: 'catchError innen',
  retry: 'innen + retry',
};

const MODE_CODE: Record<Mode, string> = {
  none: 'timer(0, 10_000).pipe(\n  switchMap(() => status()),\n)',
  outer: 'timer(0, 10_000).pipe(\n  switchMap(() => status()),\n  catchError(() => of(null)), // außen\n)',
  inner: 'timer(0, 10_000).pipe(\n  switchMap(() => status().pipe(\n    catchError(() => of(null)))), // innen\n)',
  retry: 'timer(0, 10_000).pipe(\n  switchMap(() => status().pipe(\n    retry(2), catchError(() => of(null)))),\n)',
};

type LaneKey = 'timer' | 'server' | 'board';
type MKind = 'tick' | 'dead' | 'ok' | 'fail' | 'value' | 'fallback' | 'error' | 'complete';
interface M {
  col: number;
  kind: MKind;
  label?: string;
}

const COLS = 8;

function describe(m: M): string {
  switch (m.kind) {
    case 'tick':
      return `Takt ${m.label}`;
    case 'dead':
      return 'kein Takt';
    case 'ok':
      return `Antwort ${m.label}`;
    case 'fail':
      return '503';
    case 'value':
      return `Wert ${m.label}`;
    case 'fallback':
      return 'Ersatzwert null';
    case 'error':
      return 'error';
    case 'complete':
      return 'complete';
  }
}

function MarbleLanes({ marks }: { marks: Record<LaneKey, M[]> }) {
  const X0 = 56;
  const W = 340;
  const colW = (W - X0 - 4) / COLS;
  const H = 30;
  const lanes: { key: LaneKey; name: string }[] = [
    { key: 'timer', name: 'Timer' },
    { key: 'server', name: 'Server' },
    { key: 'board', name: 'Tafel' },
  ];
  const height = lanes.length * H + 18;
  const summary = lanes
    .map((l) => `${l.name}: ` + (marks[l.key].length ? marks[l.key].map(describe).join(', ') : 'noch nichts'))
    .join('. ');
  return (
    <svg className="ngrf-lanes" viewBox={`0 0 ${W} ${height}`} role="img" aria-label={'Zeitleiste. ' + summary}>
      {lanes.map((l, li) => {
        const y = 4 + li * H + H / 2;
        const perCol = new Map<number, number>();
        return (
          <g key={l.key}>
            <text x="4" y={y + 4} className="ngrf-lane-name">
              {l.name}
            </text>
            <line className="ngrf-base" x1={X0} x2={W - 4} y1={y} y2={y} />
            {marks[l.key].map((m, j) => {
              const n = perCol.get(m.col) ?? 0;
              perCol.set(m.col, n + 1);
              const cx = X0 + m.col * colW + 10 + n * 13;
              const k = `${l.key}-${j}`;
              switch (m.kind) {
                case 'tick':
                  return (
                    <g key={k}>
                      <circle className="ngrf-tick" cx={cx + 6} cy={y} r="9" />
                      <text x={cx + 6} y={y + 4} textAnchor="middle">
                        {m.label}
                      </text>
                    </g>
                  );
                case 'dead':
                  return (
                    <text key={k} x={cx + 6} y={y + 4} textAnchor="middle" className="ngrf-dead">
                      –
                    </text>
                  );
                case 'ok':
                  return <path key={k} className="ngrf-ok" d={`M${cx} ${y} l4 5 l8 -10`} />;
                case 'fail':
                  return (
                    <g key={k} className="ngrf-err">
                      <line x1={cx} x2={cx + 10} y1={y - 5} y2={y + 5} />
                      <line x1={cx} x2={cx + 10} y1={y + 5} y2={y - 5} />
                    </g>
                  );
                case 'value':
                  return (
                    <g key={k}>
                      <circle className="ngrf-val" cx={cx + 8} cy={y} r="11" />
                      <text x={cx + 8} y={y + 4} textAnchor="middle">
                        {m.label}
                      </text>
                    </g>
                  );
                case 'fallback':
                  return (
                    <g key={k}>
                      <circle className="ngrf-fallback" cx={cx + 8} cy={y} r="11" />
                      <text x={cx + 8} y={y + 4} textAnchor="middle">
                        –
                      </text>
                    </g>
                  );
                case 'error':
                  return (
                    <g key={k} className="ngrf-err ngrf-err-big">
                      <line x1={cx} x2={cx + 12} y1={y - 7} y2={y + 7} />
                      <line x1={cx} x2={cx + 12} y1={y + 7} y2={y - 7} />
                    </g>
                  );
                case 'complete':
                  return <line key={k} className="ngrf-complete" x1={cx + 6} x2={cx + 6} y1={y - 11} y2={y + 11} />;
              }
            })}
          </g>
        );
      })}
      <g className="ngrf-axis">
        {Array.from({ length: COLS }, (_, i) => (
          <text key={i} x={X0 + i * colW + 16} y={height - 3} textAnchor="middle">
            {i + 1}
          </text>
        ))}
      </g>
    </svg>
  );
}

function Log({ lines, label, max = 3 }: { lines: string[]; label: string; max?: number }) {
  const shown = lines.slice(-max);
  return (
    <ol className="ngrf-log" aria-label={label} start={Math.max(1, lines.length - max + 1)}>
      {shown.length === 0 ? (
        <li className="ngrf-log-empty">noch nichts</li>
      ) : (
        shown.map((l, i) => <li key={lines.length - shown.length + i}>{l}</li>)
      )}
    </ol>
  );
}

const emptyMarks = (): Record<LaneKey, M[]> => ({ timer: [], server: [], board: [] });

export function CatchErrorOrtPlayground() {
  const [mode, setMode] = useState<Mode>('none');
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const marks = useRef(emptyMarks());
  const logRef = useRef<string[]>([]);
  const ticks = useRef<Subject<number> | null>(null);
  const sub = useRef<Subscription | null>(null);
  const col = useRef(0);
  const failNext = useRef(false);
  const stats = useRef({ requests: 0, errors: 0, ended: false, sawError: false, sawFallback: false, retried: false });

  const add = (s: string) => {
    logRef.current = [...logRef.current, s];
  };

  const start = (m: Mode) => {
    sub.current?.unsubscribe();
    marks.current = emptyMarks();
    logRef.current = [];
    col.current = 0;
    failNext.current = false;
    stats.current = { requests: 0, errors: 0, ended: false, sawError: false, sawFallback: false, retried: false };
    const t$ = new Subject<number>();
    ticks.current = t$;
    // status(): ein Request an den Modell-Server. Cold: jedes Abo (auch jeder retry) fragt neu.
    const status = () =>
      defer(() => {
        stats.current.requests++;
        const c = col.current;
        if (failNext.current) {
          failNext.current = false;
          marks.current.server.push({ col: c, kind: 'fail' });
          add(`Takt ${c + 1}: Server antwortet 503`);
          return throwError(() => new Error('503'));
        }
        const n = randomSpaces();
        marks.current.server.push({ col: c, kind: 'ok', label: String(n) });
        return of(n);
      });
    let stream$: Observable<number | null>;
    if (m === 'none') stream$ = t$.pipe(switchMap(() => status()));
    else if (m === 'outer') stream$ = t$.pipe(switchMap(() => status()), catchError(() => of(null)));
    else if (m === 'inner') stream$ = t$.pipe(switchMap(() => status().pipe(catchError(() => of(null)))));
    else
      stream$ = t$.pipe(
        switchMap(() =>
          status().pipe(
            retry({
              count: 2,
              delay: () => {
                stats.current.retried = true;
                add(`Takt ${col.current + 1}: retry fragt neu`);
                return of(0);
              },
            }),
            catchError(() => of(null)),
          ),
        ),
      );
    sub.current = stream$.subscribe({
      next: (v) => {
        if (v === null) {
          stats.current.sawFallback = true;
          marks.current.board.push({ col: col.current, kind: 'fallback' });
          add(`Takt ${col.current + 1}: Tafel bekommt Ersatzwert null`);
        } else {
          marks.current.board.push({ col: col.current, kind: 'value', label: String(v) });
          add(`Takt ${col.current + 1}: Tafel zeigt ${v}`);
        }
      },
      error: () => {
        stats.current.sawError = true;
        stats.current.ended = true;
        marks.current.board.push({ col: col.current, kind: 'error' });
        add(`Takt ${col.current + 1}: error an der Tafel, Abo zu Ende`);
      },
      complete: () => {
        stats.current.ended = true;
        marks.current.board.push({ col: col.current, kind: 'complete' });
        add(`Takt ${col.current + 1}: complete, Abo zu Ende`);
      },
    });
  };

  const ensure = () => {
    if (!ticks.current) start(mode);
  };

  useEffect(() => () => sub.current?.unsubscribe(), []);

  const tick = (fail: boolean) => {
    ensure();
    if (col.current >= COLS) return;
    const t$ = ticks.current!;
    if (t$.observed) {
      failNext.current = fail;
      marks.current.timer.push({ col: col.current, kind: 'tick', label: String(col.current + 1) });
      t$.next(col.current);
    } else {
      marks.current.timer.push({ col: col.current, kind: 'dead' });
      add(`Takt ${col.current + 1}: Timer ist abgemeldet, kein Request`);
    }
    col.current++;
    bump();
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    start(m);
    bump();
  };

  const s = stats.current;
  const full = col.current >= COLS;
  let text: string;
  if (col.current === 0) text = 'Klick auf „Takt“, dann löse einen Serverfehler aus.';
  else if (!s.sawError && !s.sawFallback && !s.retried)
    text = 'Bisher kein Fehler. Klick auf „Takt mit 503“.';
  else if (mode === 'none')
    text = 'Der Fehler kam bei der Tafel an (✕). Abo beendet, Timer abgemeldet: Kein Takt fragt mehr.';
  else if (mode === 'outer')
    text =
      'Fehler durch null ersetzt, danach complete. Kein Fehler in der Konsole, aber das Polling steht.';
  else if (mode === 'inner')
    text = 'Nur diese Antwort wurde ersetzt. Der Timer läuft weiter, der nächste Takt lädt wieder.';
  else
    text =
      'retry fragte sofort neu, der zweite Versuch kam durch. Die Tafel sah keinen Fehler.';
  if (full) text += ' Alle 8 Takte benutzt.';

  return (
    <div className="ngrf-mini">
      <Playground
        title="Wo steht catchError?"
        task={<p>Ein Klick ist ein Takt des Timers.</p>}
        onReset={() => changeMode('none')}
        controls={
          <>
            <Select
              label="Fehlerbehandlung"
              value={mode}
              options={(Object.keys(MODE_LABEL) as Mode[]).map((k) => ({ value: k, label: MODE_LABEL[k] }))}
              onChange={changeMode}
            />
            <div className="ngrf-row">
              <button type="button" className="btn btn-ghost ngrf-btn" onClick={() => tick(false)} disabled={full}>
                Takt
              </button>
              <button type="button" className="btn btn-ghost ngrf-btn ngrf-btn-err" onClick={() => tick(true)} disabled={full}>
                Takt mit 503
              </button>
            </div>
          </>
        }
        preview={
          <>
            <pre className="ngrf-code" aria-label="Aktueller Code">
              {MODE_CODE[mode]}
            </pre>
            <MarbleLanes marks={marks.current} />
            <p className="ngrf-legend" aria-hidden="true">
              <span>○ Wert</span>
              <span>◌ Ersatz null</span>
              <span className="ngrf-l-err">✕ Fehler</span>
              <span>
                <b>┃</b> complete
              </span>
              <span>– kein Takt</span>
            </p>
          </>
        }
        computed={[
          { label: 'Abo', value: !ticks.current ? 'noch keins' : s.ended ? 'beendet' : 'aktiv' },
          { label: 'Requests', value: String(s.requests) },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Echtes RxJS 7.8, Subject statt timer()."
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Aufräumen                                                                                */
/* ------------------------------------------------------------------------------------------ */

type Tech = 'none' | 'tud' | 'tosignal' | 'async' | 'takeUntilEarly';

const TECH_LABEL: Record<Tech, string> = {
  none: 'ohne Aufräumen',
  tud: 'takeUntilDestroyed()',
  tosignal: 'toSignal()',
  async: 'async-Pipe (klassisch)',
  takeUntilEarly: 'takeUntil vor switchMap (Fehler)',
};

const TECH_CODE: Record<Tech, string> = {
  none: 'poll$.subscribe((s) => this.free.set(s))',
  tud: 'poll$.pipe(takeUntilDestroyed())\n  .subscribe((s) => this.free.set(s))',
  tosignal: 'free = toSignal(poll$)',
  async: '<!-- Template -->\n{{ poll$ | async }}',
  takeUntilEarly: 'timer(0, 2000).pipe(\n  takeUntil(this.destroy$), // zu früh\n  switchMap(() => status()),\n).subscribe(…)',
};

const POLL = 2000;
const REQUEST = 1500;

interface Board {
  no: number;
  destroyed: Subject<void>;
  /** Abmelde-Funktionen, die "Angular" beim Zerstören aufruft (Modell von DestroyRef) */
  onDestroy: (() => void)[];
  sub: Subscription | null;
}

export function AufraeumenPlayground() {
  const [tech, setTech] = useState<Tech>('none');
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const current = useRef<Board | null>(null);
  const all = useRef<Subscription[]>([]);
  const counts = useRef({ timers: 0, requests: 0, lateWrites: 0, opened: 0 });
  const value = useRef<number | null>(null);
  const logRef = useRef<string[]>([]);
  const add = (s: string) => {
    logRef.current = [...logRef.current, s];
  };

  // Ein Timer und ein Request mit Zählern: Sie zählen beim Abonnieren hoch und im Teardown herunter.
  const trackedTimer = (board: Board) =>
    new Observable<number>((subscriber) => {
      counts.current.timers++;
      let n = 0;
      subscriber.next(n++);
      const id = window.setInterval(() => subscriber.next(n++), POLL);
      return () => {
        window.clearInterval(id);
        counts.current.timers--;
        add(`Tafel ${board.no}: Timer gestoppt`);
        bump();
      };
    });
  const trackedRequest = () =>
    new Observable<number>((subscriber) => {
      counts.current.requests++;
      bump();
      const id = window.setTimeout(() => {
        subscriber.next(randomSpaces());
        subscriber.complete();
      }, REQUEST);
      return () => {
        window.clearTimeout(id);
        counts.current.requests--;
        bump();
      };
    });

  const write = (board: Board, v: number) => {
    if (current.current === board) {
      value.current = v;
    } else {
      counts.current.lateWrites++;
      add(`zerstörte Tafel ${board.no} bekommt ${v}`);
    }
    bump();
  };

  const open = () => {
    counts.current.opened++;
    const board: Board = { no: counts.current.opened, destroyed: new Subject<void>(), onDestroy: [], sub: null };
    current.current = board;
    value.current = null;
    const poll$ = trackedTimer(board).pipe(switchMap(() => trackedRequest()));
    let sub: Subscription;
    switch (tech) {
      case 'none':
        sub = poll$.subscribe((v) => write(board, v));
        break;
      case 'tud':
        // Modell: takeUntilDestroyed() beendet das Abo, wenn DestroyRef meldet "zerstört"
        sub = poll$.pipe(takeUntil(board.destroyed)).subscribe((v) => write(board, v));
        break;
      case 'tosignal':
      case 'async':
        // Modell: toSignal() und die async-Pipe melden sich beim Zerstören selbst ab
        sub = poll$.subscribe((v) => write(board, v));
        board.onDestroy.push(() => sub.unsubscribe());
        break;
      case 'takeUntilEarly':
        sub = trackedTimer(board)
          .pipe(
            takeUntil(board.destroyed),
            switchMap(() => trackedRequest()),
          )
          .subscribe((v) => write(board, v));
        break;
    }
    board.sub = sub;
    all.current.push(sub);
    add(`Tafel ${board.no} geöffnet`);
    bump();
  };

  const close = () => {
    const board = current.current;
    if (!board) return;
    current.current = null;
    add(`Tafel ${board.no} zerstört`);
    // "Angular" zerstört die Komponente: DestroyRef-Callbacks laufen
    board.destroyed.next();
    board.destroyed.complete();
    board.onDestroy.forEach((f) => f());
    bump();
  };

  const resetAll = (t: Tech = 'none') => {
    current.current = null;
    all.current.forEach((s) => s.unsubscribe());
    all.current = [];
    counts.current = { timers: 0, requests: 0, lateWrites: 0, opened: 0 };
    value.current = null;
    logRef.current = [];
    setTech(t);
    bump();
  };

  useEffect(
    () => () => {
      all.current.forEach((s) => s.unsubscribe());
    },
    [],
  );

  const changeTech = (t: Tech) => {
    // Alte Tafeln samt Lecks wegräumen, damit die Zahlen nur zur neuen Technik gehören
    resetAll(t);
  };

  const c = counts.current;
  const isOpen = current.current !== null;
  const leakedTimers = c.timers - (isOpen ? 1 : 0);
  const openRequests = c.requests;
  let text: string;
  if (c.opened === 0) text = 'Öffne die Tafel, warte ein paar Sekunden und schließe sie wieder.';
  else if (isOpen && c.opened === 1) text = 'Die Tafel lädt alle 2 s. Schließe sie jetzt.';
  else if (leakedTimers > 0)
    text = `Leck: ${leakedTimers} Timer ohne Tafel fragen weiter alle 2 s. Jedes Öffnen und Schließen fügt einen hinzu.`;
  else if (tech === 'takeUntilEarly' && openRequests > (isOpen ? 1 : 0))
    text = 'Timer gestoppt, der laufende Request nicht: takeUntil steht vor switchMap.';
  else if (tech === 'takeUntilEarly' && c.lateWrites > 0)
    text = 'Die Antwort landete in der zerstörten Tafel. takeUntil gehört ans Ende.';
  else if (tech === 'none') text = 'Öffne die Tafel und schließe sie wieder, dann siehst du das Leck.';
  else text = 'Sauber: Abo beim Zerstören beendet, Timer und Request gestoppt.';

  return (
    <div className="ngrf-mini">
      <Playground
        title="Aufräumen"
        task={<p>Öffne und schließe die Tafel.</p>}
        onReset={() => resetAll('none')}
        controls={
          <>
            <Select
              label="Technik"
              value={tech}
              options={(Object.keys(TECH_LABEL) as Tech[]).map((k) => ({ value: k, label: TECH_LABEL[k] }))}
              onChange={changeTech}
            />
            <div className="ngrf-row">
              <button type="button" className="btn btn-ghost ngrf-btn" onClick={isOpen ? close : open}>
                {isOpen ? 'Tafel schließen' : 'Tafel öffnen'}
              </button>
            </div>
          </>
        }
        preview={
          <>
            <pre className="ngrf-code" aria-label="Aktueller Code">
              {TECH_CODE[tech]}
            </pre>
            <div className={'ngrf-board' + (isOpen ? '' : ' ngrf-board-off')}>
              {isOpen ? (
                <>
                  <span className="ngrf-board-name">Hafen</span>
                  <span className="ngrf-board-val">{value.current === null ? 'lädt …' : `${value.current} frei`}</span>
                </>
              ) : (
                <span>{c.opened === 0 ? 'Tafel noch nicht geöffnet' : 'Tafel zerstört'}</span>
              )}
            </div>
            <Log lines={logRef.current} label="Ereignisse" max={2} />
          </>
        }
        computed={[
          { label: 'Timer ohne Tafel', value: String(Math.max(0, leakedTimers)) },
          { label: 'Requests offen', value: String(openRequests) },
          { label: 'Späte Antworten', value: String(c.lateWrites) },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Modell, kein echtes Angular. RxJS echt, Request 1,5 s."
      />
    </div>
  );
}
