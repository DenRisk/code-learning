'use client';

import { useId, useMemo, useState, type ReactNode } from 'react';
import {
  Observable,
  VirtualTimeScheduler,
  auditTime,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  sampleTime,
  tap,
  throttleTime,
  type MonoTypeOperatorFunction,
} from 'rxjs';
import { Segmented, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-rxjs-operatoren.css';

/*
 * Zwei kleine Demos für angular/rxjs-operatoren, beide an der Haltestellensuche der Lektion.
 * Hier läuft kein Angular, aber echtes RxJS 7.8.2 (geprüft Dezember 2026): map, filter,
 * debounceTime, distinctUntilChanged, throttleTime, auditTime und sampleTime sind die echten
 * Operatoren. Die Zeit ist virtuell (VirtualTimeScheduler): Sie läuft nur, wenn du eine Taste
 * oder „Pause“ drückst bzw. den Zeit-Regler bewegst. Nach jeder Änderung spielt die Demo alle
 * Eingaben neu durch eine frische Kette und zeichnet, was die Observer wirklich melden.
 * Keine Animation.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngop-mini">{children}</div>;
}

const sec = (ms: number) => (ms / 1000).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' s';
const show = (v: string) => v.replace(/ /g, '␣');

interface Ev {
  t: number;
  v: string;
}

/** Ein Observable, das die Werte zu ihren (virtuellen) Zeitpunkten sendet. Endet nie, wie valueChanges. */
function source(events: Ev[], sched: VirtualTimeScheduler) {
  return new Observable<string>((subscriber) => {
    const tasks = events.map((e) => sched.schedule(() => subscriber.next(e.v), e.t));
    return () => tasks.forEach((s) => s.unsubscribe());
  });
}

/* ------------------------------------------------------------------------------------------ */
/* Marble-Bahnen (SVG)                                                                         */
/* ------------------------------------------------------------------------------------------ */

const VB_W = 340;
const X0 = 62;
const X1 = 330;

interface Marble {
  t: number;
  /** Nummer im Kreis */
  n: number;
  /** Wert als Beschriftung (nur, wenn Platz ist) */
  label?: string;
}

/** Beschriftungen gierig auf zwei Zeilen verteilen; was nicht passt, entfällt (steht im Protokoll). */
function placeLabels(marbles: Marble[], x: (t: number) => number) {
  const lastEnd = [-Infinity, -Infinity];
  return marbles.map((m) => {
    if (!m.label) return { ...m, row: -1 };
    const w = m.label.length * 6 + 6;
    const cx = x(m.t);
    const left = Math.max(X0 - 6, Math.min(cx - w / 2, VB_W - 2 - w));
    for (const row of [0, 1]) {
      if (left > lastEnd[row] + 2) {
        lastEnd[row] = left + w;
        return { ...m, row, lx: left + w / 2 };
      }
    }
    return { ...m, row: -1 };
  });
}

function MarbleDots({ marbles, y, x, tone, labelDir }: { marbles: Marble[]; y: number; x: (t: number) => number; tone: 'in' | 'out'; labelDir: -1 | 1 }) {
  const placed = placeLabels(marbles, x);
  return (
    <g className={`ngop-m-${tone}`}>
      {placed.map((m, i) => (
        <g key={i}>
          <circle className="ngop-dot" cx={x(m.t)} cy={y} r="6.5" />
          <text className="ngop-dot-n" x={x(m.t)} y={y + 3.3} textAnchor="middle">
            {m.n}
          </text>
          {m.row >= 0 && 'lx' in m && (
            <text className="ngop-dot-l" x={m.lx} y={y + labelDir * (15 + m.row * 11) + (labelDir > 0 ? 4 : 0)} textAnchor="middle">
              {m.label}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Operator-Kette                                                                           */
/* ------------------------------------------------------------------------------------------ */

type OpKey = 'map' | 'filter' | 'debounce' | 'distinct';
const OPS: { key: OpKey; code: string; box: string }[] = [
  { key: 'map', code: 'map((q) => q.trim().toLowerCase()),', box: 'map' },
  { key: 'filter', code: 'filter((q) => q.length >= 2),', box: 'filter' },
  { key: 'debounce', code: 'debounceTime(300),', box: 'debounce' },
  { key: 'distinct', code: 'distinctUntilChanged(),', box: 'distinct' },
];

const KEY_MS = 150;
const PAUSE_MS = 500;
const WINDOW = 3000;
const DUE = 300;
const MAXLEN = 6;

interface KetteState {
  inputs: Ev[];
  now: number;
  field: string;
}

const EXAMPLE: KetteState = {
  inputs: [
    { t: 0, v: 'Z' },
    { t: 150, v: 'Zo' },
    { t: 300, v: 'Zoo' },
    { t: 950, v: 'Zoo ' },
  ],
  now: 1600,
  field: 'Zoo ',
};
const EMPTY: KetteState = { inputs: [], now: 0, field: '' };

type Stage = 'in' | OpKey;
interface Trace {
  stage: Stage;
  t: number;
  v: string;
}

function runKette(st: KetteState, on: Record<OpKey, boolean>) {
  // maxFrames = jetzt: Was danach fällig wäre, läuft (noch) nicht.
  const sched = new VirtualTimeScheduler(undefined, st.now);
  const trace: Trace[] = [];
  const T = (stage: Stage): MonoTypeOperatorFunction<string> => tap((v) => trace.push({ stage, t: sched.now(), v }));
  const chain: MonoTypeOperatorFunction<string>[] = [T('in')];
  if (on.map) chain.push(map((q: string) => q.trim().toLowerCase()), T('map'));
  if (on.filter) chain.push(filter((q: string) => q.length >= 2), T('filter'));
  if (on.debounce) chain.push(debounceTime(DUE, sched), T('debounce'));
  if (on.distinct) chain.push(distinctUntilChanged(), T('distinct'));
  const out: Ev[] = [];
  const result$ = chain.reduce((o, op) => op(o), source(st.inputs, sched));
  const sub = result$.subscribe((v) => out.push({ t: sched.now(), v }));
  sched.flush();
  sub.unsubscribe();
  return { trace, out };
}

/** Was aus jeder Eingabe wurde, aus den tap()-Spuren abgeleitet */
function fates(st: KetteState, on: Record<OpKey, boolean>, trace: Trace[]) {
  const at = (stage: Stage, t: number) => trace.find((e) => e.stage === stage && e.t === t);
  const beforeDebounce: Stage = on.filter ? 'filter' : on.map ? 'map' : 'in';
  const pre = trace.filter((e) => e.stage === beforeDebounce);
  const deb = trace.filter((e) => e.stage === 'debounce');
  let pending: { from: number; due: number } | null = null;
  const lines = st.inputs.map((inp, i) => {
    const n = i + 1;
    const head = `${n} „${show(inp.v)}“`;
    const mapped = on.map ? at('map', inp.t)?.v : inp.v;
    if (on.filter && !at('filter', inp.t)) return `${head}: filter ✕ (zu kurz)`;
    let tOut = inp.t;
    if (on.debounce) {
      const next = pre.find((e) => e.t > inp.t);
      const emitted = deb.find((e) => e.t === inp.t + DUE);
      if (next && next.t < inp.t + DUE) return `${head}: debounceTime ✕ (neue Taste)`;
      if (!emitted) {
        pending = { from: inp.t, due: inp.t + DUE };
        return `${head}: debounceTime wartet bis ${sec(inp.t + DUE)}`;
      }
      tOut = emitted.t;
    }
    if (on.distinct && !at('distinct', tOut)) return `${head}: distinctUntilChanged ✕ (gleich)`;
    const v = on.map ? mapped : inp.v;
    return `${head}: raus bei ${sec(tOut)}${on.map ? ` als „${show(v ?? '')}“` : ''}`;
  });
  return { lines, pending: pending as { from: number; due: number } | null };
}

export function OperatorKettePlayground() {
  const [st, setSt] = useState<KetteState>(EXAMPLE);
  const [on, setOn] = useState<Record<OpKey, boolean>>({ map: true, filter: true, debounce: true, distinct: true });
  const uid = useId();

  const { trace, out } = useMemo(() => runKette(st, on), [st, on]);
  const { lines, pending } = useMemo(() => fates(st, on, trace), [st, on, trace]);

  const full = st.now + KEY_MS > WINDOW;
  const type = (next: string) => {
    if (full || next === st.field) return;
    setSt((s) => ({ inputs: [...s.inputs, { t: s.now, v: next }], now: s.now + KEY_MS, field: next }));
  };
  const pause = () => setSt((s) => ({ ...s, now: Math.min(WINDOW, s.now + PAUSE_MS) }));

  const x = (t: number) => X0 + (Math.min(t, WINDOW) / WINDOW) * (X1 - X0);
  const inMarbles: Marble[] = st.inputs.map((e, i) => ({ t: e.t, n: i + 1, label: show(e.v) }));
  // Aus welcher Eingabe stammt ein Ausgabewert? Mit debounceTime aus der Eingabe 300 ms vorher.
  const outMarbles: Marble[] = out.map((o) => {
    const from = on.debounce ? o.t - DUE : o.t;
    return { t: o.t, n: st.inputs.findIndex((e) => e.t === from) + 1, label: show(o.v) };
  });

  const active = OPS.filter((o) => on[o.key]).map((o) => o.box);
  const opBox = active.length ? active.join(' → ') : 'pipe() ohne Operator';
  const summary =
    `Eingabe: ${st.inputs.map((e, i) => `${i + 1} „${show(e.v)}“ bei ${sec(e.t)}`).join(', ') || 'noch nichts'}. ` +
    `Ausgabe: ${out.map((o) => `„${show(o.v)}“ bei ${sec(o.t)}`).join(', ') || 'nichts'}.` +
    (pending ? ` Timer läuft bis ${sec(pending.due)}.` : '');

  let text = `${st.inputs.length} rein, ${out.length} raus.`;
  if (pending) text += ` debounceTime wartet noch: Drück „Pause“.`;
  else if (full) text += ' Zeitachse voll: Leeren oder Zurücksetzen.';
  else if (st.inputs.length === 0) text = 'Tippe Z, o, o, dann „Pause“.';

  const shownLines = lines.slice(-3);
  const H = 142;

  return (
    <Mini>
      <Playground
        title="Operator-Kette"
        task={<p>Tippe, pausiere, schalte Operatoren um.</p>}
        onReset={() => {
          setSt(EXAMPLE);
          setOn({ map: true, filter: true, debounce: true, distinct: true });
        }}
        controls={
          <fieldset className="ngop-code" aria-describedby={`${uid}-hint`}>
            <legend className="ngop-sr">Operatoren in der Kette</legend>
            <p className="ngop-code-line" aria-hidden="true">
              eingabe$.pipe(
            </p>
            {OPS.map((o) => (
              <label key={o.key} className="ngop-code-op" data-off={on[o.key] ? undefined : 'true'}>
                <input type="checkbox" checked={on[o.key]} onChange={(e) => setOn((s) => ({ ...s, [o.key]: e.target.checked }))} />
                <code>
                  {on[o.key] ? '' : '// '}
                  {o.code}
                </code>
              </label>
            ))}
            <p className="ngop-code-line" aria-hidden="true">
              )
            </p>
            <p id={`${uid}-hint`} className="ngop-sr">
              Ein Haken schaltet den Operator in der Kette ein.
            </p>
          </fieldset>
        }
        preview={
          <>
            <div className="ngop-keys">
              <div className="ngop-keyrow">
                <button type="button" className="btn btn-ghost ngop-btn ngop-key" aria-label="Taste Z" disabled={full || st.field.length >= MAXLEN} onClick={() => type(st.field + 'Z')}>
                  Z
                </button>
                <button type="button" className="btn btn-ghost ngop-btn ngop-key" aria-label="Taste o" disabled={full || st.field.length >= MAXLEN} onClick={() => type(st.field + 'o')}>
                  o
                </button>
                <button type="button" className="btn btn-ghost ngop-btn ngop-key" aria-label="Leerzeichen" disabled={full || st.field.length >= MAXLEN} onClick={() => type(st.field + ' ')}>
                  ␣
                </button>
                <button type="button" className="btn btn-ghost ngop-btn ngop-key" aria-label="Rücktaste" disabled={full || st.field.length === 0} onClick={() => type(st.field.slice(0, -1))}>
                  ⌫
                </button>
                <button type="button" className="btn btn-ghost ngop-btn ngop-pause" disabled={st.now >= WINDOW} onClick={pause}>
                  Pause
                </button>
                <button type="button" className="btn btn-ghost ngop-btn ngop-pause" onClick={() => setSt(EMPTY)}>
                  Leeren
                </button>
              </div>
            </div>
            <svg className="ngop-svg" viewBox={`0 0 ${VB_W} ${H}`} role="img" aria-label={'Marble-Diagramm. ' + summary}>
              <text className="ngop-lane-name" x="4" y="42">
                Eingabe
              </text>
              <line className="ngop-base" x1={X0} x2={X1} y1="38" y2="38" />
              <rect className="ngop-opbox" x={X0} y="58" width={X1 - X0} height="20" rx="5" />
              <text className="ngop-optext" x={(X0 + X1) / 2} y="72" textAnchor="middle">
                {opBox}
              </text>
              <text className="ngop-lane-name" x="4" y="102">
                Ausgabe
              </text>
              <line className="ngop-base" x1={X0} x2={X1} y1="98" y2="98" />
              {pending && (
                <g className="ngop-pending">
                  <line x1={x(pending.from)} x2={x(pending.due)} y1="88" y2="88" />
                  <circle cx={x(pending.due)} cy="98" r="6.5" />
                </g>
              )}
              <line className="ngop-now" x1={x(st.now)} x2={x(st.now)} y1="26" y2="110" />
              <MarbleDots marbles={inMarbles} y={38} x={x} tone="in" labelDir={-1} />
              <MarbleDots marbles={outMarbles} y={98} x={x} tone="out" labelDir={1} />
              <g className="ngop-axis">
                {[0, 1, 2, 3].map((s) => (
                  <text key={s} x={x(s * 1000)} y={H - 3} textAnchor={s === 0 ? 'start' : s === 3 ? 'end' : 'middle'}>
                    {s} s
                  </text>
                ))}
                <text className="ngop-now-t" x={Math.min(X1, Math.max(X0 + 30, x(st.now)))} y="12" textAnchor="middle">
                  jetzt
                </text>
              </g>
            </svg>
            <p className="ngop-status">
              <span className="ngop-field">
                Feld <code>„{show(st.field)}“</code> · {sec(st.now)} ·{' '}
              </span>
              <span aria-live="polite">{text}</span>
            </p>
            <ol className="ngop-log" aria-label="Was aus jeder Eingabe wurde" start={Math.max(1, lines.length - 2)}>
              {shownLines.length === 0 ? <li className="ngop-log-empty">noch keine Eingabe</li> : shownLines.map((l, i) => <li key={lines.length - shownLines.length + i}>{l}</li>)}
            </ol>
          </>
        }
        note="Echtes RxJS 7.8.2, virtuelle Zeit."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Zeit-Operatoren im Vergleich                                                             */
/* ------------------------------------------------------------------------------------------ */

type Muster = 'pause' | 'dauer';
type Dauer = '200' | '400';
const T_WINDOW = 2400;
// Zeitpunkte so gewählt, dass keine Taste genau auf ein Fensterende fällt (keine Gleichstände)
const MUSTER: Record<Muster, number[]> = {
  pause: [70, 210, 350, 490, 1310, 1450, 1590],
  dauer: Array.from({ length: 16 }, (_, k) => 70 + 140 * k),
};
const LANES = [
  { key: 'debounce', name: 'debounceTime', op: (d: number, s: VirtualTimeScheduler) => debounceTime<string>(d, s) },
  { key: 'throttle', name: 'throttleTime', op: (d: number, s: VirtualTimeScheduler) => throttleTime<string>(d, s) },
  { key: 'audit', name: 'auditTime', op: (d: number, s: VirtualTimeScheduler) => auditTime<string>(d, s) },
  { key: 'sample', name: 'sampleTime', op: (d: number, s: VirtualTimeScheduler) => sampleTime<string>(d, s) },
] as const;

function runLane(events: Ev[], until: number, make: (s: VirtualTimeScheduler) => MonoTypeOperatorFunction<string>) {
  const sched = new VirtualTimeScheduler(undefined, until);
  const out: Ev[] = [];
  const sub = source(events, sched).pipe(make(sched)).subscribe((v) => out.push({ t: sched.now(), v }));
  sched.flush();
  sub.unsubscribe();
  return out;
}

export function ZeitOperatorenPlayground() {
  const [muster, setMuster] = useState<Muster>('pause');
  const [dauer, setDauer] = useState<Dauer>('200');
  const [until, setUntil] = useState(T_WINDOW);
  const d = Number(dauer);

  const events: Ev[] = MUSTER[muster].map((t, i) => ({ t, v: String(i + 1) }));
  const lanes = LANES.map((l) => ({ ...l, out: runLane(events, until, (s) => l.op(d, s)) }));
  const seen = events.filter((e) => e.t <= until);

  const XB = 80;
  const x = (t: number) => XB + (Math.min(t, T_WINDOW) / T_WINDOW) * (X1 - XB);
  const LANE_H = 27;
  const top = 18;
  const H = top + (LANES.length + 1) * LANE_H + 6;

  const summary =
    `Eingabe bis ${sec(until)}: ${seen.map((e) => `${e.v} bei ${sec(e.t)}`).join(', ') || 'nichts'}. ` +
    lanes.map((l) => `${l.name}(${d}): ${l.out.map((o) => `${o.v} bei ${sec(o.t)}`).join(', ') || 'nichts'}`).join('. ') +
    '.';

  const deb = lanes[0].out.length;
  let text: string;
  if (muster === 'dauer' && deb === 0)
    text = 'Dauertippen: debounceTime gibt nichts weiter, solange die Ruhe fehlt. Die anderen liefern regelmäßig.';
  else if (muster === 'pause')
    text = 'throttleTime nimmt den ersten Wert einer Gruppe, auditTime und debounceTime den letzten.';
  else text = 'Nach dem letzten Wert kam Ruhe: Erst jetzt gibt debounceTime den letzten Wert weiter.';

  return (
    <Mini>
      <Playground
        title="Zeit-Operatoren im Vergleich"
        task={<p>Gleiche Tasten, vier Operatoren.</p>}
        onReset={() => {
          setMuster('pause');
          setDauer('200');
          setUntil(T_WINDOW);
        }}
        controls={
          <>
            <div className="ngop-two">
              <Segmented
                label="Eingabe"
                value={muster}
                options={[
                  { value: 'pause', label: 'mit Pause' },
                  { value: 'dauer', label: 'Dauertippen' },
                ]}
                onChange={setMuster}
              />
              <Segmented
                label="Dauer d"
                value={dauer}
                options={[
                  { value: '200', label: '200 ms' },
                  { value: '400', label: '400 ms' },
                ]}
                onChange={setDauer}
              />
            </div>
            <Slider label="Zeit bis" value={until} min={0} max={T_WINDOW} step={100} unit=" ms" onChange={setUntil} />
          </>
        }
        preview={
          <svg className="ngop-svg" viewBox={`0 0 ${VB_W} ${H}`} role="img" aria-label={'Marble-Diagramm. ' + summary}>
            {[{ name: 'Eingabe', out: seen, key: 'in' }, ...lanes].map((l, i) => {
              const y = top + i * LANE_H + 8;
              const isIn = i === 0;
              return (
                <g key={l.key}>
                  <text className="ngop-lane-name ngop-lane-sm" x="4" y={y + 4}>
                    {l.name}
                  </text>
                  {!isIn &&
                    (l.key === 'sample'
                      ? Array.from({ length: Math.floor(until / d) }, (_, k) => (
                          <line key={k} className="ngop-tick" x1={x((k + 1) * d)} x2={x((k + 1) * d)} y1={y - 10} y2={y + 10} />
                        ))
                      : l.out.map((o, k) => {
                          const [a, b] = l.key === 'throttle' ? [o.t, o.t + d] : [o.t - d, o.t];
                          return <rect key={k} className="ngop-win" x={x(a)} y={y - 10} width={Math.max(1, x(Math.min(b, until)) - x(a))} height="20" rx="3" />;
                        }))}
                  <line className="ngop-base" x1={XB} x2={X1} y1={y} y2={y} />
                  <MarbleDots marbles={l.out.map((o) => ({ t: o.t, n: Number(o.v) }))} y={y} x={x} tone={isIn ? 'in' : 'out'} labelDir={1} />
                </g>
              );
            })}
            <line className="ngop-now" x1={x(until)} x2={x(until)} y1={top - 4} y2={H - 14} />
            <g className="ngop-axis">
              {[0, 1, 2].map((s) => (
                <text key={s} x={x(s * 1000)} y="10" textAnchor={s === 0 ? 'start' : 'middle'}>
                  {s} s
                </text>
              ))}
            </g>
          </svg>
        }
        result={<p aria-live="polite">{text}</p>}
        note="Echtes RxJS 7.8.2, virtuelle Zeit."
      />
    </Mini>
  );
}
