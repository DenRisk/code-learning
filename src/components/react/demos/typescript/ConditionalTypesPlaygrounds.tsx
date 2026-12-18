'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-conditional-types.css';

/*
 * Drei kleine Modelle für typescript/conditional-types. Hier läuft kein Compiler.
 * Jedes angezeigte Ergebnis wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering) und mit `tsc` 7.1.2 (strict, gleiche Ergebnisse), Dezember 2026.
 * 1. Distribution Schritt für Schritt: Done<S> verteilt oder mit [S] nicht verteilt
 * 2. infer: Welches Muster passt auf welchen Typ, und was landet im Platzhalter?
 * 3. findOrder: Union-Rückgabe, Overloads oder Conditional Type
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Distribution Schritt für Schritt                                                         */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'dist' | 'whole';
const MODE_OPTIONS = [
  { value: 'dist' as const, label: 'S extends …' },
  { value: 'whole' as const, label: '[S] extends […]' },
];

type ArgId = 'paid' | 'openPaid' | 'status' | 'never';
const DONE = ['paid', 'shipped'];

const ARGS: Record<ArgId, { label: string; members: readonly string[] }> = {
  paid: { label: "'paid'", members: ['paid'] },
  openPaid: { label: "'open' | 'paid'", members: ['open', 'paid'] },
  status: { label: 'OrderStatus', members: ['open', 'paid', 'shipped', 'cancelled'] },
  never: { label: 'never', members: [] },
};
const ARG_OPTIONS = (Object.keys(ARGS) as ArgId[]).map((id) => ({ value: id, label: ARGS[id].label }));

/* Anzeige wie im Compiler (stableTypeOrdering): geprüft mit ^? */
const DIST_RESULT: Record<Mode, Record<ArgId, string>> = {
  dist: { paid: '"paid"', openPaid: '"paid"', status: '"paid" | "shipped"', never: 'never' },
  whole: { paid: '"paid"', openPaid: 'never', status: 'never', never: 'never' },
};

const DIST_SUMMARY: Record<Mode, Record<ArgId, string>> = {
  dist: {
    paid: 'Ein Mitglied, es passt.',
    openPaid: 'Jedes Mitglied einzeln: open fällt weg, paid bleibt.',
    status: 'Vier Prüfungen, paid und shipped bleiben.',
    never: 'Leere Union: Es gibt nichts zu prüfen.',
  },
  whole: {
    paid: 'Das Tupel [paid] passt.',
    openPaid: 'Die ganze Union passt nicht, weil open nicht passt.',
    status: 'Die ganze Union passt nicht: else-Zweig.',
    never: '[never] passt, der then-Zweig liefert S = never.',
  },
};

export function DistributionPlayground() {
  const [mode, setMode] = useState<Mode>('dist');
  const [arg, setArg] = useState<ArgId>('openPaid');
  const a = ARGS[arg];

  const rows =
    mode === 'dist'
      ? a.members.map((m) => ({ key: m, check: `'${m}'`, fits: DONE.includes(m), out: `'${m}'` }))
      : [
          {
            key: 'whole',
            check: `[${a.label}]`,
            fits: a.members.every((m) => DONE.includes(m)),
            out: 'S',
          },
        ];

  return (
    <div className="tsct-mini">
      <Playground
        title="Welcher Zweig, für welches Mitglied?"
        task={<p>Schreibweise und Typargument wählen.</p>}
        onReset={() => {
          setMode('dist');
          setArg('openPaid');
        }}
        controls={
          <div className="tsct-ctl">
            <Segmented label="Schreibweise" value={mode} options={MODE_OPTIONS} onChange={setMode} />
            <Select label="Typargument für S" value={arg} options={ARG_OPTIONS} onChange={setArg} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsct-split">
            <pre className="tsct-code" aria-label="Code">
              <code>
                <span className="tsct-kw">type</span> Done&lt;S&gt; ={' '}
                <span className="tsct-new">{mode === 'dist' ? 'S' : '[S]'}</span> extends{' '}
                {mode === 'dist' ? "'paid' | 'shipped'" : "['paid' | 'shipped']"} ? S : never;
                {'\n'}
                <span className="tsct-kw">type</span> R = Done&lt;<span className="tsct-new">{a.label}</span>&gt;;
              </code>
            </pre>
            {rows.length === 0 ? (
              <p className="tsct-empty">Keine Mitglieder, keine Prüfung.</p>
            ) : (
              <ul className="tsct-rows" data-single={rows.length === 1 ? 'yes' : 'no'} aria-label="Prüfungen">
                {rows.map((r) => (
                  <li key={r.key} className="tsct-row" data-fits={r.fits ? 'yes' : 'no'}>
                    <code>{r.check}</code>
                    <span className="tsct-tag">
                      {r.fits ? `passt → ${r.out}` : 'passt nicht → never'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        result={
          <div role="status">
            <p>
              <code className="tsct-res">R = {DIST_RESULT[mode][arg]}</code> {DIST_SUMMARY[mode][arg]}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. infer: Muster und Platzhalter                                                            */
/* ------------------------------------------------------------------------------------------ */

type PatternId = 'element' | 'unwrap' | 'returns';
type InputId = 'orders' | 'promise' | 'loader' | 'string';

const PATTERNS: Record<PatternId, { label: string; def: string; name: string; slot: string; shape: string }> = {
  element: {
    label: 'ElementOf',
    def: 'type ElementOf<T> = T extends (infer Item)[] ? Item : never;',
    name: 'ElementOf',
    slot: 'Item',
    shape: '(infer Item)[]',
  },
  unwrap: {
    label: 'Unwrap',
    def: 'type Unwrap<T> = T extends Promise<infer V> ? V : T;',
    name: 'Unwrap',
    slot: 'V',
    shape: 'Promise<infer V>',
  },
  returns: {
    label: 'MyReturnType',
    def: 'type MyReturnType<T> = T extends (...args: any[]) => infer R ? R : never;',
    name: 'MyReturnType',
    slot: 'R',
    shape: '(...args: any[]) => infer R',
  },
};
const PATTERN_OPTIONS = (Object.keys(PATTERNS) as PatternId[]).map((id) => ({ value: id, label: PATTERNS[id].label }));

const INPUTS: Record<InputId, string> = {
  orders: 'Order[]',
  promise: 'Promise<Product>',
  loader: 'LoadProduct',
  string: 'string',
};
const INPUT_OPTIONS = (Object.keys(INPUTS) as InputId[]).map((id) => ({ value: id, label: INPUTS[id] }));

/* match = Platzhalter-Inhalt, wenn das Muster passt; null = else-Zweig. Ergebnisse geprüft mit ^? */
const INFER: Record<PatternId, Record<InputId, { match: string | null; result: string }>> = {
  element: {
    orders: { match: 'Order', result: 'Order' },
    promise: { match: null, result: 'never' },
    loader: { match: null, result: 'never' },
    string: { match: null, result: 'never' },
  },
  unwrap: {
    orders: { match: null, result: 'Order[]' },
    promise: { match: 'Product', result: 'Product' },
    loader: { match: null, result: '(id: number) => Promise<Product>' },
    string: { match: null, result: 'string' },
  },
  returns: {
    orders: { match: null, result: 'never' },
    promise: { match: null, result: 'never' },
    loader: { match: 'Promise<Product>', result: 'Promise<Product>' },
    string: { match: null, result: 'never' },
  },
};

export function InferPlayground() {
  const [pattern, setPattern] = useState<PatternId>('unwrap');
  const [input, setInput] = useState<InputId>('promise');
  const p = PATTERNS[pattern];
  const r = INFER[pattern][input];

  return (
    <div className="tsct-mini">
      <Playground
        title="Was liest infer heraus?"
        task={<p>Muster und Typ wählen.</p>}
        onReset={() => {
          setPattern('unwrap');
          setInput('promise');
        }}
        controls={
          <div className="tsct-ctl tsct-ctl-2">
            <Select label="Muster" value={pattern} options={PATTERN_OPTIONS} onChange={setPattern} />
            <Select label="Typ" value={input} options={INPUT_OPTIONS} onChange={setInput} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsct-split">
            <pre className="tsct-code" aria-label="Code">
              <code>
                {p.def}
                {input === 'loader' && (
                  <>
                    {'\n'}
                    <span className="tsct-kw">type</span> LoadProduct = (id: number) =&gt; Promise&lt;Product&gt;;
                  </>
                )}
                {'\n'}
                <span className="tsct-kw">type</span> R = {p.name}&lt;<span className="tsct-new">{INPUTS[input]}</span>&gt;;
              </code>
            </pre>
            <p className="tsct-match" data-fits={r.match ? 'yes' : 'no'}>
              <code>{p.shape}</code>{' '}
              {r.match ? (
                <>
                  passt: <code>{p.slot}</code> = <code>{r.match}</code>
                </>
              ) : (
                'passt nicht: else-Zweig'
              )}
            </p>
          </div>
        }
        result={
          <div role="status">
            <p>
              <code className="tsct-res">R = {r.result}</code>
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. findOrder: Union-Rückgabe, Overloads oder Conditional Type                                */
/* ------------------------------------------------------------------------------------------ */

type Approach = 'union' | 'overloads' | 'conditional';
const APPROACH_OPTIONS = [
  { value: 'union' as const, label: 'Union' },
  { value: 'overloads' as const, label: 'Overloads' },
  { value: 'conditional' as const, label: 'Conditional' },
];

type CallId = 'one' | 'many' | 'either' | 'returnType';
const CALLS: Record<CallId, { label: string; code: string }> = {
  one: { label: 'findOrder(1042)', code: 'const r = findOrder(1042);' },
  many: { label: 'findOrder([1042, 1043])', code: 'const r = findOrder([1042, 1043]);' },
  either: { label: 'findOrder(query)', code: 'const r = findOrder(query); // number | number[]' },
  returnType: { label: 'ReturnType<typeof findOrder>', code: 'type R = ReturnType<typeof findOrder>;' },
};
const CALL_OPTIONS = (Object.keys(CALLS) as CallId[]).map((id) => ({ value: id, label: CALLS[id].label }));

const SIGNATURES: Record<Approach, string> = {
  union: 'declare function findOrder(query: number | number[]): Order | Order[] | undefined;',
  overloads: 'declare function findOrder(id: number): Order | undefined;\ndeclare function findOrder(ids: number[]): Order[];',
  conditional:
    'type FindResult<Q extends …> = Q extends number[] ? Order[] : Order | undefined;\ndeclare function findOrder<Q extends number | number[]>(query: Q): FindResult<Q>;',
};

const BROAD = 'Order[] | Order | undefined';

/* Geprüft mit ^? und tsc 7.1.2 */
const FIND: Record<Approach, Record<CallId, { type: string; error?: boolean; text: string }>> = {
  union: {
    one: { type: BROAD, text: 'Immer die ganze Union, der Aufrufer muss prüfen.' },
    many: { type: BROAD, text: 'Auch hier die ganze Union.' },
    either: { type: BROAD, text: 'Passt, aber ungenau.' },
    returnType: { type: BROAD, text: 'Eine Signatur, ein Ergebnis.' },
  },
  overloads: {
    one: { type: 'Order | undefined', text: 'Die erste Overload passt.' },
    many: { type: 'Order[]', text: 'Die zweite Overload passt.' },
    either: { type: 'TS2769: No overload matches this call.', error: true, text: 'Keine Overload nimmt die Union.' },
    returnType: { type: 'Order[]', text: 'Nur die letzte Overload zählt.' },
  },
  conditional: {
    one: { type: 'Order | undefined', text: 'Q = 1042, else-Zweig.' },
    many: { type: 'Order[]', text: 'Q = number[], then-Zweig.' },
    either: { type: BROAD, text: 'Verteilt: ein Ergebnis je Mitglied.' },
    returnType: { type: BROAD, text: 'Q wird zum Constraint, verteilt.' },
  },
};

export function FindOrderPlayground() {
  const [approach, setApproach] = useState<Approach>('conditional');
  const [call, setCall] = useState<CallId>('either');
  const f = FIND[approach][call];

  return (
    <div className="tsct-mini">
      <Playground
        title="Drei Signaturen, vier Aufrufe"
        task={<p>Signatur und Aufruf wählen.</p>}
        onReset={() => {
          setApproach('conditional');
          setCall('either');
        }}
        controls={
          <div className="tsct-ctl">
            <Segmented label="Signatur" value={approach} options={APPROACH_OPTIONS} onChange={setApproach} />
            <Select label="Aufruf" value={call} options={CALL_OPTIONS} onChange={setCall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsct-code" aria-label="Code">
            <code>
              {SIGNATURES[approach]}
              {'\n'}
              <span className="tsct-new">{CALLS[call].code}</span>
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p>
              <code className="tsct-res" data-error={f.error ? 'yes' : 'no'}>
                {f.error ? f.type : `${call === 'returnType' ? 'R' : 'r'}: ${f.type}`}
              </code>{' '}
              {f.text}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
