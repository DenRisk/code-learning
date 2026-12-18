'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-discriminated-unions.css';

/*
 * Drei kleine Demos für typescript/discriminated-unions (Shop-Admin: Ladezustand der Bestellliste).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Fehlermeldungen sind vorher mit dem echten
 * Compiler erzeugt: TypeScript 6.0.3 mit stableTypeOrdering über Twoslash (Typen wie `// ^?`) und
 * tsc 7.0.2 und 7.1.2 (Fehler, erste Zeile der Meldung), strict, Dezember 2026. Alle lieferten dieselben Texte.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was weiß der Compiler im Zweig?                                                          */
/* ------------------------------------------------------------------------------------------ */

type Branch = 'idle' | 'loading' | 'success' | 'error' | 'default';
type MemberName = 'Idle' | 'Loading' | 'Success' | 'Failure';

const MEMBERS: { name: MemberName; status: Exclude<Branch, 'default'>; fields: string }[] = [
  { name: 'Idle', status: 'idle', fields: 'status' },
  { name: 'Loading', status: 'loading', fields: 'status' },
  { name: 'Success', status: 'success', fields: 'status, orders' },
  { name: 'Failure', status: 'error', fields: 'status, message' },
];

const BRANCH_OPTIONS: { value: Branch; label: string }[] = [
  { value: 'idle', label: 'idle' },
  { value: 'loading', label: 'loading' },
  { value: 'success', label: 'success' },
  { value: 'error', label: 'error' },
  { value: 'default', label: 'default' },
];

/** Quick Info im jeweiligen Zweig (geprüft mit `// ^?`) */
const BRANCH_TYPE: Record<Branch, string> = {
  idle: 'Idle',
  loading: 'Loading',
  success: 'Success',
  error: 'Failure',
  default: 'never',
};

const SWITCH_LINES: { text: string; branch?: Branch }[] = [
  { text: 'switch (state.status) {' },
  { text: "  case 'idle':", branch: 'idle' },
  { text: "  case 'loading':", branch: 'loading' },
  { text: "  case 'success':", branch: 'success' },
  { text: "  case 'error':", branch: 'error' },
  { text: '  default:', branch: 'default' },
  { text: '}' },
];

export function ZweigPlayground() {
  const [branch, setBranch] = useState<Branch>('success');
  const type = BRANCH_TYPE[branch];
  const member = MEMBERS.find((m) => m.status === branch);

  return (
    <div className="tsdu-mini">
      <Playground
        title="Was weiß der Compiler im Zweig?"
        task={<p>Welche Mitglieder bleiben im Zweig übrig?</p>}
        onReset={() => setBranch('success')}
        controls={<Segmented label="Zweig" value={branch} options={BRANCH_OPTIONS} onChange={setBranch} />}
        previewLabel="Modell"
        preview={
          <div className="tsdu-stack">
            <pre className="tsdu-code" aria-label="Code" tabIndex={0}>
              <code>
                {SWITCH_LINES.map((l, i) => {
                  const on = l.branch === branch;
                  return (
                    <span key={i} className="tsdu-line" data-on={on ? 'true' : undefined}>
                      {l.text}
                      {on ? (
                        <span className="tsdu-here">
                          {' // state: '}
                          {type}
                        </span>
                      ) : null}
                      {'\n'}
                    </span>
                  );
                })}
              </code>
            </pre>
            <ul className="tsdu-members" aria-label="Mitglieder von OrderListState">
              {MEMBERS.map((m) => {
                const left = m.status === branch;
                return (
                  <li key={m.name} data-left={left ? 'true' : 'false'}>
                    <code className="tsdu-member-name">{m.name}</code>
                    <span className="sr-only">{left ? ', bleibt übrig' : ', ausgeschlossen'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <div role="status" className="tsdu-result">
            <p className="tsdu-verdict" data-ok={member ? 'true' : 'false'}>
              Typ von <code>state</code>: <code>{type}</code>
            </p>
            {member ? (
              <p>
                Lesbar: <code>{member.fields}</code>. Die anderen Mitglieder fallen weg.
              </p>
            ) : (
              <p>Alle vier Fälle sind behandelt, kein Mitglied bleibt übrig.</p>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ein neuer Zustand kommt dazu: Exhaustiveness Checking                                    */
/* ------------------------------------------------------------------------------------------ */

type Guard = 'none' | 'empty' | 'assert';

const GUARD_OPTIONS: { value: Guard; label: string }[] = [
  { value: 'none', label: 'ohne' },
  { value: 'empty', label: "return ''" },
  { value: 'assert', label: 'assertNever' },
];

const GUARD_LINE: Record<Guard, string | null> = {
  none: null,
  empty: "    default: return '';",
  assert: '    default: return assertNever(state);',
};

interface Outcome {
  error: string | null;
  runtime: string;
  why: string;
}

/** Ergebnisse mit dem Zustand refreshing (Compiler: tsc 7.1.2, 7.0.2 und 6.0.3, erste Zeile) */
const WITH_REFRESHING: Record<Guard, Outcome> = {
  none: {
    error: "TS2366: Function lacks ending return statement and return type does not include 'undefined'.",
    runtime: 'liefert undefined',
    why: 'Die Meldung nennt den vergessenen Fall nicht.',
  },
  empty: {
    error: null,
    runtime: "liefert '', die Liste bleibt leer",
    why: 'Der neue Zustand landet still im default.',
  },
  assert: {
    error: "TS2345: Argument of type 'Refreshing' is not assignable to parameter of type 'never'.",
    runtime: 'wirft Error: Unbehandelter Zustand',
    why: 'Die Meldung nennt genau den vergessenen Fall.',
  },
};

const WITHOUT_REFRESHING: Record<Guard, Outcome> = {
  none: { error: null, runtime: 'jeder Zustand hat einen Zweig', why: 'Jeder Fall endet mit return.' },
  empty: { error: null, runtime: 'jeder Zustand hat einen Zweig', why: 'Noch harmlos, beim nächsten Zustand eine Falle.' },
  assert: { error: null, runtime: 'jeder Zustand hat einen Zweig', why: 'Im default ist state hier never.' },
};

export function VollstaendigkeitPlayground() {
  const [refreshing, setRefreshing] = useState(true);
  const [guard, setGuard] = useState<Guard>('none');
  const o = (refreshing ? WITH_REFRESHING : WITHOUT_REFRESHING)[guard];
  const guardLine = GUARD_LINE[guard];

  const code = [
    'type OrderListState =',
    '  Idle | Loading | Success | Failure' + (refreshing ? ' | Refreshing;' : ';'),
    'function render(state: OrderListState): string {',
    '  switch (state.status) {',
    '    // case idle, loading, success, error: return …',
    ...(guardLine ? [guardLine] : []),
    '  }',
    '}',
  ].join('\n');

  return (
    <div className="tsdu-mini">
      <Playground
        title="Ein neuer Zustand kommt dazu"
        task={<p>Vergleiche die drei default-Varianten.</p>}
        onReset={() => {
          setRefreshing(true);
          setGuard('none');
        }}
        controls={
          <>
            <Toggle label="Zustand refreshing ergänzen" checked={refreshing} onChange={setRefreshing} />
            <Segmented label="default-Zweig" value={guard} options={GUARD_OPTIONS} onChange={setGuard} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsdu-code" aria-label="Code" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="tsdu-result">
            <p className="tsdu-verdict" data-ok={o.error ? 'false' : 'true'}>
              <span className="tsdu-k">Compiler:</span> {o.error ? <code className="tsdu-err">{o.error}</code> : 'kompiliert'}
            </p>
            <p className="tsdu-runtime" data-warn={refreshing && guard !== 'assert' ? 'true' : undefined}>
              <span className="tsdu-k">Laufzeit:</span> {o.runtime}
            </p>
            <p>{o.why}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Typsichere Übergänge: ein kleiner Zustandsautomat                                         */
/* ------------------------------------------------------------------------------------------ */

type St = 'idle' | 'loading' | 'success' | 'error';
type Fn = 'startLoading' | 'succeed' | 'fail' | 'reset';

const TYPE_OF: Record<St, string> = { idle: 'Idle', loading: 'Loading', success: 'Success', error: 'Failure' };
const PARAM_OF: Record<Fn, string> = {
  startLoading: 'Failure | Idle | Success',
  succeed: 'Loading',
  fail: 'Loading',
  reset: 'Failure | Success',
};
const FROM: Record<Fn, St[]> = {
  startLoading: ['idle', 'success', 'error'],
  succeed: ['loading'],
  fail: ['loading'],
  reset: ['success', 'error'],
};
const TO: Record<Fn, St> = { startLoading: 'loading', succeed: 'success', fail: 'error', reset: 'idle' };
const CALL: Record<Fn, string> = {
  startLoading: 'startLoading(current)',
  succeed: 'succeed(current, orders)',
  fail: "fail(current, 'Timeout')",
  reset: 'reset(current)',
};
const FNS: Fn[] = ['startLoading', 'succeed', 'fail', 'reset'];

interface LogEntry {
  n: number;
  from: St;
  fn: Fn;
  ok: boolean;
}

const logText = (e: LogEntry) => (e.ok ? `${e.from} → ${e.fn} → ${TO[e.fn]}` : `${e.from} → ${e.fn}: TS2345, bleibt ${e.from}`);

/** Knoten im Diagramm: Mittelpunkt */
const NODE: Record<St, [number, number]> = {
  idle: [42, 80],
  loading: [160, 80],
  success: [276, 28],
  error: [276, 132],
};

function MachineDiagram({ current }: { current: St }) {
  const label = `Zustandsdiagramm: idle geht mit startLoading nach loading. loading geht mit succeed nach success oder mit fail nach error. success und error gehen mit startLoading zurück nach loading und mit reset nach idle. Aktueller Zustand: ${current}.`;
  return (
    <svg className="tsdu-machine" viewBox="0 0 320 160" role="img" aria-label={label}>
      <defs>
        <marker id="tsdu-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="tsdu-arrowhead" />
        </marker>
      </defs>
      {/* idle -> loading */}
      <line x1="76" y1="80" x2="124" y2="80" className="tsdu-edge" markerEnd="url(#tsdu-arrow)" />
      {/* loading -> success / error */}
      <line x1="190" y1="68" x2="240" y2="40" className="tsdu-edge" markerEnd="url(#tsdu-arrow)" />
      <line x1="190" y1="92" x2="240" y2="120" className="tsdu-edge" markerEnd="url(#tsdu-arrow)" />
      {/* success / error -> loading (startLoading) */}
      <line x1="244" y1="50" x2="196" y2="77" className="tsdu-edge tsdu-edge-back" markerEnd="url(#tsdu-arrow)" />
      <line x1="244" y1="110" x2="196" y2="83" className="tsdu-edge tsdu-edge-back" markerEnd="url(#tsdu-arrow)" />
      {/* reset: success / error -> idle */}
      <path d="M240,22 C140,2 60,20 42,62" className="tsdu-edge tsdu-edge-reset" markerEnd="url(#tsdu-arrow)" fill="none" />
      <path d="M240,138 C140,158 60,140 42,98" className="tsdu-edge tsdu-edge-reset" markerEnd="url(#tsdu-arrow)" fill="none" />
      <text x="100" y="72" textAnchor="middle" className="tsdu-edge-label">start</text>
      <text x="140" y="14" textAnchor="middle" className="tsdu-edge-label">reset</text>
      <text x="140" y="155" textAnchor="middle" className="tsdu-edge-label">reset</text>
      {(Object.keys(NODE) as St[]).map((s) => {
        const [cx, cy] = NODE[s];
        const w = s === 'loading' ? 64 : 68;
        return (
          <g key={s} data-on={s === current ? 'true' : undefined} className="tsdu-node">
            <rect x={cx - w / 2} y={cy - 15} width={w} height={30} rx="8" />
            <text x={cx} y={cy + 4.5} textAnchor="middle">
              {s}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ZustandsautomatPlayground() {
  const [state, setState] = useState<St>('idle');
  const [log, setLog] = useState<LogEntry[]>([]);

  const call = (fn: Fn) => {
    const ok = FROM[fn].includes(state);
    setLog((l) => [{ n: (l[0]?.n ?? 0) + 1, from: state, fn, ok }, ...l].slice(0, 3));
    setState(ok ? TO[fn] : state);
  };

  // Der Code zeigt den letzten Aufruf mit dem Zustand davor.
  const lastEntry = log[0];
  const shownFn = lastEntry?.fn ?? null;
  const fromState = lastEntry?.from ?? null;
  const ok = lastEntry?.ok ?? true;

  const code = shownFn && fromState ? `// current: ${TYPE_OF[fromState]}\nconst next = ${CALL[shownFn]};` : `// current: ${TYPE_OF[state]}\n// Wähle eine Funktion.`;

  return (
    <div className="tsdu-mini">
      <Playground
        title="Welche Übergänge erlaubt der Typ?"
        task={<p>Ruf Übergangsfunktionen auf. Nur Aufrufe, die zum aktuellen Typ passen, kompilieren.</p>}
        onReset={() => {
          setState('idle');
          setLog([]);
        }}
        controls={
          <fieldset className="pg-field tsdu-fns">
            <legend className="pg-field-head">
              Funktion aufrufen (Zustand: <code>{state}</code>)
            </legend>
            <div className="tsdu-btns">
              {FNS.map((fn) => (
                <button key={fn} type="button" className="tsdu-btn" onClick={() => call(fn)}>
                  {fn}
                </button>
              ))}
            </div>
          </fieldset>
        }
        previewLabel="Modell"
        preview={
          <div className="tsdu-stack">
            <MachineDiagram current={state} />
            <pre className="tsdu-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="tsdu-result">
            {shownFn && fromState ? (
              ok ? (
                <p className="tsdu-verdict" data-ok="true">
                  Kompiliert. <code>next</code> hat den Typ <code>{TYPE_OF[TO[shownFn]]}</code>.
                </p>
              ) : (
                <>
                  <p className="tsdu-verdict" data-ok="false">
                    <code className="tsdu-err">{`TS2345: Argument of type '${TYPE_OF[fromState]}' is not assignable to parameter of type '${PARAM_OF[shownFn]}'.`}</code>
                  </p>
                  <p>Dieser Übergang steht nicht im Typ. Der Zustand bleibt {fromState}.</p>
                </>
              )
            ) : (
              <p>Noch kein Aufruf. Start ist idle.</p>
            )}
            {log.length > 0 && (
              <ol className="tsdu-log" aria-label="Protokoll, neuester Eintrag zuerst">
                {log.map((e) => (
                  <li key={e.n} data-ok={e.ok ? 'true' : 'false'}>
                    {logText(e)}
                  </li>
                ))}
              </ol>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
