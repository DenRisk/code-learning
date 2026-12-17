'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { BehaviorSubject, Observable, Subject, combineLatest, forkJoin, map, merge, take, withLatestFrom, zip } from 'rxjs';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-rxjs-kombinieren.css';

/*
 * Drei kleine Demos für angular/rxjs-kombinieren. Hier läuft kein Angular, aber echtes RxJS 7.8.2
 * (geprüft Dezember 2026). Die Quellen sind echte Subjects, die Kombinatoren echte RxJS-Funktionen.
 * Bei jeder Änderung spielt die Demo alle Eingaben der Reihe nach synchron in frische Subjects ein
 * und zeichnet nur, was die Observer-Callbacks wirklich melden. Darum lässt sich der Operator
 * nachträglich umschalten. Es gibt keine Timer und keine Animation.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngrk-mini">{children}</div>;
}

const Sr = ({ children }: { children: ReactNode }) => <span className="ngrk-sr">{children}</span>;

/** Ein Ereignis eines Observers: Wert, Ende oder Fehler */
type Note = { kind: 'next'; v: string } | { kind: 'complete' } | { kind: 'error' };

function Marble({ n, tone }: { n: Note; tone: 'a' | 'b' | 'out' }) {
  if (n.kind === 'next') {
    return (
      <span className="ngrk-m ngrk-m-next" data-tone={tone}>
        {n.v}
      </span>
    );
  }
  if (n.kind === 'complete') {
    return (
      <span className="ngrk-m ngrk-m-complete">
        <span aria-hidden="true">┃</span>
        <Sr>complete</Sr>
      </span>
    );
  }
  return (
    <span className="ngrk-m ngrk-m-error">
      <span aria-hidden="true">✕</span>
      <Sr>error</Sr>
    </span>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Wer gibt wann etwas aus?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type OpKey = 'combineLatest' | 'withLatestFrom' | 'zip' | 'merge' | 'forkJoin';
type Src = 'A' | 'B';
interface InEv {
  src: Src;
  n: Note;
}
interface OutEv {
  step: number;
  n: Note;
}

const OP_OPTIONS: { value: OpKey; label: string }[] = [
  { value: 'combineLatest', label: 'combineLatest' },
  { value: 'withLatestFrom', label: 'withLatestFrom' },
  { value: 'forkJoin', label: 'forkJoin' },
  { value: 'zip', label: 'zip' },
  { value: 'merge', label: 'merge' },
];

const OP_CODE: Record<OpKey, string> = {
  combineLatest: 'combineLatest([a$, b$])',
  withLatestFrom: 'a$.pipe(withLatestFrom(b$))',
  forkJoin: 'forkJoin([a$, b$])',
  zip: 'zip([a$, b$])',
  merge: 'merge(a$, b$)',
};

const MAX_STEPS = 8;
const A_VALUES = 'abcdefgh';

const fmt = (v: unknown): string => (Array.isArray(v) ? v.join('') : String(v));

function build(op: OpKey, a$: Observable<string>, b$: Observable<string>): Observable<unknown> {
  switch (op) {
    case 'combineLatest':
      return combineLatest([a$, b$]);
    case 'withLatestFrom':
      return a$.pipe(withLatestFrom(b$));
    case 'forkJoin':
      return forkJoin([a$, b$]);
    case 'zip':
      return zip([a$, b$]);
    case 'merge':
      return merge(a$, b$);
  }
}

/** Spielt alle Eingaben in frische Subjects ein und sammelt, was das echte Ergebnis meldet. */
function run(op: OpKey, events: InEv[]): OutEv[] {
  const a$ = new Subject<string>();
  const b$ = new Subject<string>();
  const out: OutEv[] = [];
  let step = -1;
  const sub = build(op, a$, b$).subscribe({
    next: (v) => out.push({ step, n: { kind: 'next', v: fmt(v) } }),
    error: () => out.push({ step, n: { kind: 'error' } }),
    complete: () => out.push({ step, n: { kind: 'complete' } }),
  });
  events.forEach((e, i) => {
    step = i;
    const s = e.src === 'A' ? a$ : b$;
    if (e.n.kind === 'next') s.next(e.n.v);
    else if (e.n.kind === 'complete') s.complete();
    else s.error(new Error(`${e.src} kaputt`));
  });
  sub.unsubscribe();
  return out;
}

const describeIn = (e: InEv) => (e.n.kind === 'next' ? `${e.src} sendet ${e.n.v}` : `${e.src} ${e.n.kind}`);
const describeOut = (outs: OutEv[]) =>
  outs.length === 0 ? 'nichts' : outs.map((o) => (o.n.kind === 'next' ? o.n.v : o.n.kind)).join(', ');

interface SrcState {
  vals: string[];
  done: boolean;
}
function srcState(events: InEv[], src: Src): SrcState {
  const mine = events.filter((e) => e.src === src);
  return {
    vals: mine.flatMap((e) => (e.n.kind === 'next' ? [e.n.v] : [])),
    done: mine.some((e) => e.n.kind !== 'next'),
  };
}

/** Was der Operator sich gerade merkt. Aus den Eingaben abgeleitet (die Felder in RxJS sind privat). */
function memory(op: OpKey, events: InEv[], outs: OutEv[], closed: boolean): string {
  if (closed) return 'nichts mehr, das Ergebnis ist beendet';
  const A = srcState(events, 'A');
  const B = srcState(events, 'B');
  const last = (s: SrcState) => s.vals[s.vals.length - 1] ?? '–';
  switch (op) {
    case 'combineLatest':
      return `letzter Wert A: ${last(A)}, B: ${last(B)}`;
    case 'withLatestFrom':
      return `letzter Wert B: ${last(B)} (A wird nicht gespeichert)`;
    case 'forkJoin':
      return `letzter Wert A: ${last(A)}${A.done ? ' (fertig)' : ''}, B: ${last(B)}${B.done ? ' (fertig)' : ''}`;
    case 'zip': {
      const pairs = outs.filter((o) => o.n.kind === 'next').length;
      const q = (s: SrcState) => '[' + s.vals.slice(pairs).join(', ') + ']';
      return `Warteschlange A: ${q(A)}, B: ${q(B)}`;
    }
    case 'merge':
      return 'nichts, merge reicht nur durch';
  }
}

/** Ein Satz, warum der letzte Schritt zu dieser Ausgabe geführt hat */
function why(op: OpKey, events: InEv[], outs: OutEv[]): string {
  const i = events.length - 1;
  if (i < 0) {
    return 'Noch keine Eingabe. Lass A oder B senden.';
  }
  const e = events[i];
  const before = outs.filter((o) => o.step < i);
  if (before.some((o) => o.n.kind !== 'next')) {
    return 'Das Ergebnis ist schon beendet. Weitere Eingaben bewirken nichts mehr.';
  }
  const now = outs.filter((o) => o.step === i);
  const other: Src = e.src === 'A' ? 'B' : 'A';
  const me = srcState(events, e.src);
  const ot = srcState(events, other);

  if (now.some((o) => o.n.kind === 'error')) {
    return `Ein error in ${e.src} beendet das Ergebnis sofort mit error. Die andere Quelle wird abgemeldet.`;
  }
  const nexts = now.filter((o) => o.n.kind === 'next');
  const completes = now.some((o) => o.n.kind === 'complete');
  if (nexts.length) {
    const v = nexts.map((o) => (o.n.kind === 'next' ? o.n.v : '')).join(', ');
    switch (op) {
      case 'combineLatest':
        return `Ausgabe ${v}: Jede neue Eingabe erzeugt ein Ergebnis aus den letzten Werten beider Quellen.`;
      case 'withLatestFrom':
        return `Ausgabe ${v}: A hat gesendet, dazu kommt der letzte Wert von B.`;
      case 'forkJoin':
        return `Ausgabe ${v}: Beide Quellen sind fertig. forkJoin gibt ihre letzten Werte genau einmal aus.`;
      case 'zip':
        return `Ausgabe ${v}: Ein Paar ist vollständig, je der älteste wartende Wert.${completes ? ' Danach kann kein Paar mehr entstehen, darum complete.' : ''}`;
      case 'merge':
        return `Ausgabe ${v}: merge reicht jeden Wert sofort und unverändert weiter.`;
    }
  }
  if (completes) {
    switch (op) {
      case 'forkJoin':
        return me.vals.length === 0
          ? `${e.src} ist ohne Wert fertig. forkJoin endet sofort, ohne etwas auszugeben.`
          : 'Beide sind fertig, aber eine Quelle hatte keinen Wert: Ende ohne Ausgabe.';
      case 'zip':
        return `${e.src} ist fertig und hat keine wartenden Werte: Es kann kein Paar mehr entstehen.`;
      case 'withLatestFrom':
        return 'A ist fertig. Ohne Auslöser endet auch das Ergebnis.';
      default:
        return 'Alle Quellen sind fertig, also endet auch das Ergebnis.';
    }
  }
  // keine Ausgabe
  if (e.n.kind === 'next') {
    switch (op) {
      case 'combineLatest':
        return `Gemerkt. combineLatest wartet, bis auch ${other} einmal gesendet hat.`;
      case 'withLatestFrom':
        return e.src === 'B'
          ? 'B wird nur gemerkt. Ein Ergebnis entsteht nur, wenn A sendet.'
          : 'A wird verworfen: B hat noch keinen Wert. Nichts wird nachgeholt.';
      case 'forkJoin':
        return 'Gemerkt. forkJoin gibt erst etwas aus, wenn beide Quellen fertig sind.';
      case 'zip':
        return `${e.src} wartet auf einen Partner von ${other}.`;
      default:
        return '';
    }
  }
  switch (op) {
    case 'combineLatest':
      return me.vals.length === 0
        ? `${e.src} ist ohne Wert fertig. combineLatest kann nie mehr etwas ausgeben.`
        : `${e.src} ist fertig, sein letzter Wert gilt weiter. Das Ergebnis läuft, bis alle fertig sind.`;
    case 'withLatestFrom':
      return 'B ist fertig. Das stört withLatestFrom nicht, sein letzter Wert gilt weiter.';
    case 'forkJoin':
      return `${e.src} ist fertig. forkJoin wartet noch auf ${other}.`;
    case 'zip':
      return `${e.src} ist fertig, hat aber noch wartende Werte. Die können noch Partner bekommen.`;
    case 'merge':
      return `${e.src} ist fertig. merge läuft weiter, bis ${ot.done ? 'alle' : other + ' auch'} fertig sind.`;
  }
}

export function WerGibtWannPlayground() {
  const [op, setOp] = useState<OpKey>('combineLatest');
  const [events, setEvents] = useState<InEv[]>([]);

  const outs = useMemo(() => run(op, events), [op, events]);
  const A = srcState(events, 'A');
  const B = srcState(events, 'B');
  const full = events.length >= MAX_STEPS;
  const closed = outs.some((o) => o.n.kind !== 'next');

  const add = (src: Src, n: Note) => setEvents((evs) => (evs.length >= MAX_STEPS ? evs : [...evs, { src, n }]));
  const nextA = () => add('A', { kind: 'next', v: A_VALUES[A.vals.length] ?? '?' });
  const nextB = () => add('B', { kind: 'next', v: String(B.vals.length + 1) });

  const steps = Array.from({ length: MAX_STEPS }, (_, i) => i);
  const cell = (src: Src, i: number) => {
    const e = events[i];
    return e && e.src === src ? <Marble n={e.n} tone={src === 'A' ? 'a' : 'b'} /> : null;
  };
  const recent = events.slice(-2).map((e, k) => {
    const i = events.length - Math.min(2, events.length) + k;
    return { i, text: `${describeIn(e)} → ${describeOut(outs.filter((o) => o.step === i))}` };
  });

  return (
    <Mini>
      <Playground
        title="Wer gibt wann etwas aus?"
        task={<p>Klick A und B, wechsle dann den Operator.</p>}
        onReset={() => {
          setEvents([]);
          setOp('combineLatest');
        }}
        controls={
          <>
            <Select label="Operator" value={op} options={OP_OPTIONS} onChange={setOp} />
            <div className="ngrk-btns" role="group" aria-label="Eingaben">
              <button type="button" className="btn btn-ghost ngrk-btn" data-tone="a" onClick={nextA} disabled={full || A.done}>
                A: next({A_VALUES[A.vals.length] ?? '?'})
              </button>
              <button type="button" className="btn btn-ghost ngrk-btn" onClick={() => add('A', { kind: 'complete' })} disabled={full || A.done}>
                A: complete
              </button>
              <span aria-hidden="true" />
              <button type="button" className="btn btn-ghost ngrk-btn" data-tone="b" onClick={nextB} disabled={full || B.done}>
                B: next({B.vals.length + 1})
              </button>
              <button type="button" className="btn btn-ghost ngrk-btn" onClick={() => add('B', { kind: 'complete' })} disabled={full || B.done}>
                B: complete
              </button>
              <button type="button" className="btn btn-ghost ngrk-btn" onClick={() => add('B', { kind: 'error' })} disabled={full || B.done}>
                B: error
              </button>
            </div>
          </>
        }
        preview={
          <>
            <p className="ngrk-code">
              <code>result$ = {OP_CODE[op]}</code>
            </p>
            <table className="ngrk-table">
              <caption className="ngrk-sr">Zeitleiste: Eingaben von A und B und Ergebnis je Schritt</caption>
              <thead>
                <tr>
                  <th scope="col" className="ngrk-th-lane">
                    Schritt
                  </th>
                  {steps.map((i) => (
                    <th key={i} scope="col">
                      {i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr data-row="a">
                  <th scope="row">A</th>
                  {steps.map((i) => (
                    <td key={i}>{cell('A', i)}</td>
                  ))}
                </tr>
                <tr data-row="b">
                  <th scope="row">B</th>
                  {steps.map((i) => (
                    <td key={i}>{cell('B', i)}</td>
                  ))}
                </tr>
                <tr data-row="out">
                  <th scope="row">Ergebnis</th>
                  {steps.map((i) => (
                    <td key={i}>
                      <span className="ngrk-stack">
                        {outs
                          .filter((o) => o.step === i)
                          .map((o, k) => (
                            <Marble key={k} n={o.n} tone="out" />
                          ))}
                      </span>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
            <p className="ngrk-mem">
              <b>Merkt sich:</b> {memory(op, events, outs, closed)}
            </p>
            <ol className="ngrk-log" aria-label="Protokoll, letzte zwei Schritte">
              {recent.length === 0 && <li className="ngrk-empty">noch keine Eingaben</li>}
              {recent.map((r) => (
                <li key={r.i} value={r.i + 1}>
                  {r.text}
                </li>
              ))}
            </ol>
          </>
        }
        result={<p aria-live="polite">{why(op, events, outs)}{full ? ' (Maximal 8 Schritte, Zurücksetzen startet neu.)' : ''}</p>}
        note="Echtes RxJS 7.8.2 mit echten Subjects."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. forkJoin wartet auf das Ende                                                             */
/* ------------------------------------------------------------------------------------------ */

type FjMode = 'plain' | 'take1';
type FjAct = 'stop' | 'lines' | 'filter';

const FILTER_VALUES = ['Bus', 'Tram', 'alle'];

interface FjSources {
  stop$: Subject<string>;
  lines$: Subject<string>;
  filter$: Subject<string>;
}

function runFj(mode: FjMode, acts: FjAct[]) {
  const src: FjSources = { stop$: new Subject(), lines$: new Subject(), filter$: new Subject() };
  const filterIn$ = mode === 'take1' ? src.filter$.pipe(take(1)) : src.filter$.asObservable();
  const sources = { stop: src.stop$.asObservable(), lines: src.lines$.asObservable(), filter: filterIn$ };
  const fj: Note[] = [];
  const cl: Note[] = [];
  let filterDone = false;
  const collect = (arr: Note[]) => ({
    next: (v: { filter: string }) => arr.push({ kind: 'next', v: v.filter }),
    error: () => arr.push({ kind: 'error' }),
    complete: () => arr.push({ kind: 'complete' }),
  });
  const s1 = forkJoin(sources).subscribe(collect(fj));
  const s2 = combineLatest(sources).subscribe(collect(cl));
  // Beobachtet, ob die Filterquelle (wie sie in forkJoin hineingeht) fertig ist
  const s3 = filterIn$.subscribe({ complete: () => (filterDone = true) });
  let fi = 0;
  for (const a of acts) {
    if (a === 'stop') {
      src.stop$.next('Rathaus');
      src.stop$.complete();
    } else if (a === 'lines') {
      src.lines$.next('5, 12, 62');
      src.lines$.complete();
    } else {
      src.filter$.next(FILTER_VALUES[fi++ % FILTER_VALUES.length]);
    }
  }
  s1.unsubscribe();
  s2.unsubscribe();
  s3.unsubscribe();
  return { fj, cl, filterDone, filterCount: fi };
}

export function ForkJoinWartetPlayground() {
  const [mode, setMode] = useState<FjMode>('plain');
  const [acts, setActs] = useState<FjAct[]>([]);
  const r = useMemo(() => runFj(mode, acts), [mode, acts]);
  const stopDone = acts.includes('stop');
  const linesDone = acts.includes('lines');
  const push = (a: FjAct) => setActs((x) => (x.length >= 8 ? x : [...x, a]));

  const fjNext = r.fj.find((n) => n.kind === 'next');
  let text: string;
  if (fjNext) {
    const clDone = r.cl.some((n) => n.kind === 'complete');
    text = `forkJoin hat genau einmal ausgegeben (Filter ${fjNext.kind === 'next' ? fjNext.v : ''}) und ist fertig.${clDone ? ' combineLatest endet auch: Alle Quellen sind fertig.' : ' combineLatest läuft weiter.'}`;
  } else {
    const waiting = [!stopDone && 'Haltestelle', !linesDone && 'Linien', !r.filterDone && 'Filter'].filter(Boolean) as string[];
    if (mode === 'plain' && stopDone && linesDone && r.filterCount > 0) {
      text = 'forkJoin wartet auf complete von filter$. valueChanges endet nie, also wartet forkJoin für immer. combineLatest gibt schon aus.';
    } else {
      text = `forkJoin wartet noch auf: ${waiting.join(', ')}.${r.cl.length === 0 ? ' combineLatest wartet, bis jede Quelle einmal gesendet hat.' : ''}`;
    }
  }

  const status = (done: boolean, label: string) => (done ? `${label}: fertig` : `${label}: wartet`);

  return (
    <Mini>
      <Playground
        title="forkJoin wartet auf das Ende"
        task={<p>Lass die Haltestelle und die Linien antworten und ändere den Filter. Wann gibt forkJoin aus?</p>}
        onReset={() => {
          setActs([]);
          setMode('plain');
        }}
        controls={
          <>
            <Segmented
              label="Filter-Quelle"
              value={mode}
              options={[
                { value: 'plain', label: 'filter$' },
                { value: 'take1', label: 'filter$ + take(1)' },
              ]}
              onChange={setMode}
            />
            <div className="ngrk-btns ngrk-btns-3" role="group" aria-label="Quellen">
              <button type="button" className="btn btn-ghost ngrk-btn ngrk-btn-sans" onClick={() => push('stop')} disabled={stopDone}>
                Haltestelle antwortet
              </button>
              <button type="button" className="btn btn-ghost ngrk-btn ngrk-btn-sans" onClick={() => push('lines')} disabled={linesDone}>
                Linien antworten
              </button>
              <button type="button" className="btn btn-ghost ngrk-btn ngrk-btn-sans" onClick={() => push('filter')} disabled={acts.length >= 8}>
                Filter ändern
              </button>
            </div>
          </>
        }
        preview={
          <>
            <pre className="ngrk-code ngrk-pre">
              <code>{`sources = { stop: http.get(…), lines: http.get(…),
  filter: ${mode === 'take1' ? 'filter$.pipe(take(1))' : 'filter$ /* valueChanges */'} }`}</code>
            </pre>
            <ul className="ngrk-status" aria-label="Zustand der Quellen">
              <li data-done={stopDone}>{status(stopDone, 'Haltestelle')}</li>
              <li data-done={linesDone}>{status(linesDone, 'Linien')}</li>
              <li data-done={r.filterDone}>
                {r.filterDone ? 'Filter: fertig' : r.filterCount ? `Filter: ${r.filterCount}× gesendet, offen` : 'Filter: noch nichts'}
              </li>
            </ul>
            <div className="ngrk-lanes">
              <div className="ngrk-lane">
                <p className="ngrk-lane-name">forkJoin(sources)</p>
                <ol className="ngrk-marbles" aria-label="Ausgaben von forkJoin, Filterwert je Ausgabe">
                  {r.fj.length === 0 && <li className="ngrk-empty">nichts</li>}
                  {r.fj.map((n, i) => (
                    <li key={i}>
                      <Marble n={n} tone="out" />
                    </li>
                  ))}
                </ol>
              </div>
              <div className="ngrk-lane">
                <p className="ngrk-lane-name">combineLatest(sources)</p>
                <ol className="ngrk-marbles" aria-label="Ausgaben von combineLatest, Filterwert je Ausgabe">
                  {r.cl.length === 0 && <li className="ngrk-empty">nichts</li>}
                  {r.cl.map((n, i) => (
                    <li key={i}>
                      <Marble n={n} tone="out" />
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        }
        result={<p aria-live="polite">{text}</p>}
        note="Echtes RxJS 7.8.2 mit Subjects statt HTTP. In den Kugeln steht der Filterwert der Ausgabe."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Glitch: zwei Wege von derselben Quelle                                                   */
/* ------------------------------------------------------------------------------------------ */

type GlMode = 'combine' | 'map';
const STOPS = ['Rathaus', 'Hafen', 'Zoo'];
const NEXT_DEPARTURE: Record<string, string> = { Rathaus: 'Bus 5', Hafen: 'Fähre 62', Zoo: 'Tram 3' };

interface Shown {
  stop: string;
  dep: string;
  ok: boolean;
}

function runGlitch(mode: GlMode, changes: number): Shown[] {
  const stop$ = new BehaviorSubject(STOPS[0]);
  const departure$ = stop$.pipe(map((s) => NEXT_DEPARTURE[s]));
  const view$ =
    mode === 'combine'
      ? combineLatest([stop$, departure$]).pipe(map(([stop, dep]) => ({ stop, dep })))
      : stop$.pipe(map((stop) => ({ stop, dep: NEXT_DEPARTURE[stop] })));
  const shown: Shown[] = [];
  const sub = view$.subscribe(({ stop, dep }) => shown.push({ stop, dep, ok: NEXT_DEPARTURE[stop] === dep }));
  for (let i = 1; i <= changes; i++) stop$.next(STOPS[i % STOPS.length]);
  sub.unsubscribe();
  return shown;
}

export function GlitchPlayground() {
  const [mode, setMode] = useState<GlMode>('combine');
  const [changes, setChanges] = useState(0);
  const shown = useMemo(() => runGlitch(mode, changes), [mode, changes]);
  const bad = shown.filter((s) => !s.ok).length;
  const visible = shown.slice(-6);

  const code =
    mode === 'combine'
      ? `departure$ = stop$.pipe(map(nextDeparture));
view$ = combineLatest([stop$, departure$]);`
      : `view$ = stop$.pipe(
  map((stop) => ({ stop, dep: nextDeparture(stop) })));`;

  return (
    <Mini>
      <Playground
        title="Glitch: ein Zwischenstand rutscht durch"
        task={<p>Wechsle die Haltestelle und zähle, was die Anzeige zeigt.</p>}
        onReset={() => {
          setChanges(0);
          setMode('combine');
        }}
        controls={
          <>
            <Segmented
              label="Anzeige gebaut mit"
              value={mode}
              options={[
                { value: 'combine', label: 'combineLatest' },
                { value: 'map', label: 'ein map()' },
              ]}
              onChange={setMode}
            />
            <button type="button" className="btn btn-ghost ngrk-btn ngrk-btn-sans" onClick={() => setChanges((c) => Math.min(c + 1, 9))} disabled={changes >= 9}>
              Haltestelle wechseln
            </button>
          </>
        }
        preview={
          <>
            <pre className="ngrk-code ngrk-pre">
              <code>{code}</code>
            </pre>
            <ol className="ngrk-shown" aria-label="Was die Anzeige nacheinander zeigt, neueste unten">
              {visible.map((s, i) => (
                <li key={shown.length - visible.length + i} data-ok={s.ok}>
                  <span className="ngrk-shown-text">
                    {s.stop}: {s.dep}
                  </span>
                  <span className="ngrk-shown-tag">{s.ok ? 'passt' : 'Zwischenstand'}</span>
                </li>
              ))}
            </ol>
          </>
        }
        result={
          <p aria-live="polite">
            {shown.length} Ausgaben, davon {bad} falsch.{' '}
            {mode === 'combine'
              ? bad
                ? 'stop$ meldet sich zuerst bei combineLatest, departure$ noch mit dem alten Wert: kurz falsch.'
                : 'Noch kein Wechsel.'
              : 'Eine Quelle, ein Ergebnis je Änderung: kein Zwischenstand.'}
          </p>
        }
        note="Echtes RxJS 7.8.2, synchron. Die Liste zeigt die letzten sechs Ausgaben."
      />
    </Mini>
  );
}
