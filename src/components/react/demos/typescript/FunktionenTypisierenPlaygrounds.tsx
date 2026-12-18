'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-funktionen-typisieren.css';

/*
 * Drei kleine Modelle für typescript/funktionen-typisieren. Hier läuft kein Compiler.
 * Jede angezeigte Signatur, jeder Typ und jede Meldung wurde für alle Kombinationen geprüft:
 * mit der Compiler-API (TypeScript 6.0.3, strict, stableTypeOrdering) und mit `tsc` 7.0.2 und 7.1.2 (strict),
 * Dezember 2026. Alle melden dieselben Codes und Texte. Die Kernfälle stehen zusätzlich als Twoslash in der Lektion.
 * Was „zur Laufzeit“ angezeigt wird, berechnet diese Komponente im Browser mit echtem JavaScript
 * (filter, includes, sort) auf den Beispieldaten. Eingaben der Besucher werden nie ausgeführt.
 * 1. Optional, Default oder | undefined: was Aufrufer dürfen und welchen Typ query innen hat
 * 2. Rest-Parameter: wie Argumente im Array landen
 * 3. Welche Funktion passt zu ProductCompare?
 */

interface Product {
  id: number;
  name: string;
  price: number;
}

const PRODUCTS: Product[] = [
  { id: 1, name: 'Tasse', price: 1299 },
  { id: 2, name: 'Notizbuch', price: 899 },
  { id: 3, name: 'Lampe', price: 4999 },
  { id: 4, name: 'Teekanne', price: 2499 },
];

const TS2554 = 'TS2554: Expected 2 arguments, but got 1.';

/* ------------------------------------------------------------------------------------------ */
/* 1. Optional, Default oder | undefined                                                       */
/* ------------------------------------------------------------------------------------------ */

type ParamId = 'req' | 'opt' | 'undef' | 'def';
type CallId = 'none' | 'undef' | 'str';

const PARAMS: Record<ParamId, { label: string; decl: string; caller: string; inside: string }> = {
  req: { label: 'query: string', decl: 'query: string', caller: 'query: string', inside: 'string' },
  opt: { label: 'query?: string', decl: 'query?: string', caller: 'query?: string', inside: 'string | undefined' },
  undef: { label: 'query: string | undefined', decl: 'query: string | undefined', caller: 'query: string | undefined', inside: 'string | undefined' },
  def: { label: "query = ''", decl: "query = ''", caller: 'query?: string', inside: 'string' },
};

const CALLS: Record<CallId, { label: string; args: string }> = {
  none: { label: 'weglassen', args: '' },
  undef: { label: 'undefined', args: ', undefined' },
  str: { label: "'tasse'", args: ", 'tasse'" },
};

function checkCall(p: ParamId, c: CallId): string | null {
  if (c === 'none' && (p === 'req' || p === 'undef')) return TS2554;
  if (c === 'undef' && p === 'req') return "TS2345: Argument of type 'undefined' is not assignable to parameter of type 'string'.";
  return null;
}

function runtimeQuery(p: ParamId, c: CallId): string {
  if (c === 'str') return "'tasse'";
  return p === 'def' ? "'' (Standardwert)" : 'undefined';
}

const PARAM_OPTIONS = (Object.keys(PARAMS) as ParamId[]).map((id) => ({ value: id, label: PARAMS[id].label }));
const CALL_OPTIONS = (Object.keys(CALLS) as CallId[]).map((id) => ({ value: id, label: CALLS[id].label }));

export function ParameterArtenPlayground() {
  const [param, setParam] = useState<ParamId>('opt');
  const [call, setCall] = useState<CallId>('none');
  const p = PARAMS[param];
  const error = checkCall(param, call);
  const value = runtimeQuery(param, call);

  let why: string;
  if (error && call === 'none') {
    why = 'query ist Pflicht, auch wenn undefined erlaubt ist.';
  } else if (error) {
    why = 'Der Typ string enthält undefined nicht (strictNullChecks).';
  } else if (param === 'def' && call !== 'str') {
    why = 'JavaScript setzt den Standardwert ein. Innen ist query immer string.';
  } else if (param === 'opt' && call !== 'str') {
    why = 'Erlaubt, aber innen musst du mit undefined rechnen.';
  } else {
    why = 'Das Argument passt zum Parametertyp.';
  }

  return (
    <div className="tsfn-mini">
      <Playground
        title="Optional, Default oder | undefined?"
        task={<p>Was erlaubt der Compiler, was kommt innen an?</p>}
        onReset={() => {
          setParam('opt');
          setCall('none');
        }}
        controls={
          <div className="tsfn-ctl tsfn-ctl-2">
            <Select label="Parameter" value={param} options={PARAM_OPTIONS} onChange={setParam} />
            <Select label="2. Argument" value={call} options={CALL_OPTIONS} onChange={setCall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsfn-stack">
            <pre className="tsfn-code" aria-label="Funktion und Aufruf">
              <code>
                <span className="tsfn-kw">function</span> listProducts(products: Product[],{' '}
                <span className="tsfn-new">{p.decl}</span>) {'{ … }'}
                {'\n'}listProducts(products<span className="tsfn-new">{CALLS[call].args}</span>);
              </code>
            </pre>
            <dl className="tsfn-facts">
              <div>
                <dt>Aufrufer sieht</dt>
                <dd>
                  <code>{p.caller}</code>
                </dd>
              </div>
              <div>
                <dt>Typ von query innen</dt>
                <dd>
                  <code>{p.inside}</code>
                </dd>
              </div>
              <div>
                <dt>query zur Laufzeit</dt>
                <dd>
                  <code>{value}</code>
                </dd>
              </div>
            </dl>
            {error ? (
              <pre className="tsfn-err" aria-label="Compilermeldung">
                <code>{error}</code>
              </pre>
            ) : null}
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong>{error ? `Fehler ${error.slice(0, 6)}.` : 'Kein Fehler.'}</strong> {why}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Rest-Parameter                                                                           */
/* ------------------------------------------------------------------------------------------ */

type RestCallId = 'zero' | 'one' | 'two' | 'spread' | 'array';

const FEATURED = [3, 1];

const REST_CALLS: Record<RestCallId, { label: string; args: string; ids: unknown[]; error: string | null }> = {
  zero: { label: 'pickProducts(products)', args: '', ids: [], error: null },
  one: { label: 'pickProducts(products, 2)', args: ', 2', ids: [2], error: null },
  two: { label: 'pickProducts(products, 2, 4)', args: ', 2, 4', ids: [2, 4], error: null },
  spread: { label: 'pickProducts(products, ...featured)', args: ', ...featured', ids: [...FEATURED], error: null },
  array: {
    label: 'pickProducts(products, [2, 4])',
    args: ', [2, 4]',
    ids: [[2, 4]],
    error: "TS2345: Argument of type 'number[]' is not assignable to parameter of type 'number'.",
  },
};

const REST_OPTIONS = (Object.keys(REST_CALLS) as RestCallId[]).map((id) => ({ value: id, label: REST_CALLS[id].label }));

const show = (v: unknown): string => (Array.isArray(v) ? `[${v.map(show).join(', ')}]` : String(v));

export function RestParameterPlayground() {
  const [call, setCall] = useState<RestCallId>('two');
  const c = REST_CALLS[call];
  // Echte Laufzeit: genau der Körper von pickProducts aus der Lektion
  const picked = PRODUCTS.filter((p) => c.ids.includes(p.id));

  return (
    <div className="tsfn-mini">
      <Playground
        title="Rest-Parameter sammelt Argumente"
        task={<p>Was steht in ids, was kommt zurück?</p>}
        onReset={() => setCall('two')}
        controls={
          <div className="tsfn-ctl">
            <Select label="Aufruf" value={call} options={REST_OPTIONS} onChange={setCall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsfn-stack">
            <pre className="tsfn-code" aria-label="Funktion und Aufruf">
              <code>
                <span className="tsfn-kw">function</span> pickProducts(products: Product[],{' '}
                <span className="tsfn-new">...ids: number[]</span>) {'{'}
                {'\n'}  <span className="tsfn-kw">return</span> products.filter((p) =&gt; ids.includes(p.id));
                {'\n'}
                {'}'}
                {'\n'}pickProducts(products<span className="tsfn-new">{c.args}</span>);
                {call === 'spread' ? <span className="tsfn-cmt">{' // featured = [3, 1]'}</span> : null}
              </code>
            </pre>
            <dl className="tsfn-facts">
              <div>
                <dt>ids zur Laufzeit</dt>
                <dd>
                  <code>{show(c.ids)}</code>
                </dd>
              </div>
              <div>
                <dt>Ergebnis</dt>
                <dd>{picked.length ? picked.map((p) => p.name).join(', ') : 'leeres Array'}</dd>
              </div>
            </dl>
            {c.error ? (
              <pre className="tsfn-err" aria-label="Compilermeldung">
                <code>{c.error}</code>
              </pre>
            ) : null}
          </div>
        }
        result={
          <div role="status">
            <p>
              {c.error ? (
                <>
                  <strong>Fehler.</strong> Jedes Argument muss eine number sein. Zur Laufzeit läge ein Array im Array. Richtig: <code>2, 4</code>.
                </>
              ) : call === 'zero' ? (
                <>
                  <strong>Kein Fehler.</strong> ids ist ein leeres Array, nie undefined.
                </>
              ) : call === 'spread' ? (
                <>
                  <strong>Kein Fehler.</strong> Spread verteilt das Array, ids sammelt es wieder ein.
                </>
              ) : (
                <>
                  <strong>Kein Fehler.</strong> Alle Argumente nach products landen in ids.
                </>
              )}
            </p>
          </div>
        }
        note={<>Modell: Meldung vom Compiler, Ergebnis im Browser.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Welche Funktion passt zu ProductCompare?                                                 */
/* ------------------------------------------------------------------------------------------ */

type CandId = 'diff' | 'none' | 'three' | 'bool' | 'block';

const SORT_SAMPLE = PRODUCTS.slice(0, 3);

const CANDIDATES: Record<
  CandId,
  { label: string; code: string; fn: ((a: Product, b: Product) => number) | null; error: string[] | null; why: string }
> = {
  diff: {
    label: '(a, b) => a.price - b.price',
    code: '(a, b) => a.price - b.price',
    fn: (a, b) => a.price - b.price,
    error: null,
    why: 'Passt genau. a und b bekommen ihren Typ aus ProductCompare.',
  },
  none: {
    label: '() => 0',
    code: '() => 0',
    fn: () => 0,
    error: null,
    why: 'Weniger Parameter sind erlaubt. 0 heißt „gleich“, die Reihenfolge bleibt.',
  },
  three: {
    label: '(a, b, c) => 0, alle Pflicht',
    code: '(a: Product, b: Product, c: Product) => 0',
    fn: null,
    error: [
      "TS2322: Type '(a: Product, b: Product, c: Product) => number' is not assignable to type 'ProductCompare'.",
      '  Target signature provides too few arguments. Expected 3 or more, but got 2.',
    ],
    why: 'Mehr Pflichtparameter gehen nicht: c wäre immer undefined.',
  },
  bool: {
    label: '(a, b) => a.price > b.price',
    code: '(a, b) => a.price > b.price',
    fn: null,
    error: ["TS2322: Type 'boolean' is not assignable to type 'number'."],
    why: 'Ein Vergleich liefert boolean, sort braucht eine Zahl.',
  },
  block: {
    label: '(a, b) => { a.price - b.price; }',
    code: '(a, b) => { a.price - b.price; }',
    fn: null,
    error: [
      "TS2322: Type '(a: Product, b: Product) => void' is not assignable to type 'ProductCompare'.",
      "  Type 'void' is not assignable to type 'number'.",
    ],
    why: 'In geschweiften Klammern fehlt das return: void statt number.',
  },
};

const CAND_OPTIONS = (Object.keys(CANDIDATES) as CandId[]).map((id) => ({ value: id, label: CANDIDATES[id].label }));

const euro = (cents: number) => (cents / 100).toFixed(2).replace('.', ',');

export function FunktionstypPlayground() {
  const [cand, setCand] = useState<CandId>('diff');
  const c = CANDIDATES[cand];
  // Echte Laufzeit für die Kandidaten, die der Compiler annimmt
  const sorted = c.fn ? [...SORT_SAMPLE].sort(c.fn) : null;

  return (
    <div className="tsfn-mini">
      <Playground
        title="Passt sie zu ProductCompare?"
        task={<p>Welche Funktion nimmt der Compiler an?</p>}
        onReset={() => setCand('diff')}
        controls={
          <div className="tsfn-ctl">
            <Select label="Funktion" value={cand} options={CAND_OPTIONS} onChange={setCand} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsfn-stack">
            <pre className="tsfn-code" aria-label="Funktionstyp und Zuweisung">
              <code>
                <span className="tsfn-kw">type</span> ProductCompare = (a: Product, b: Product) =&gt; number;
                {'\n'}
                <span className="tsfn-kw">const</span> compare: ProductCompare ={'\n'}  <span className="tsfn-new">{c.code}</span>;
                {'\n'}[...products].sort(compare);
              </code>
            </pre>
            <dl className="tsfn-facts">
              <div>
                <dt>Vorher</dt>
                <dd>{SORT_SAMPLE.map((p) => `${p.name} ${euro(p.price)}`).join(' · ')}</dd>
              </div>
              <div>
                <dt>Nachher</dt>
                <dd>{sorted ? sorted.map((p) => p.name).join(' · ') : 'nicht ausgeführt'}</dd>
              </div>
            </dl>
            {c.error ? (
              <pre className="tsfn-err" aria-label="Compilermeldung">
                <code>{c.error.join('\n')}</code>
              </pre>
            ) : null}
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong>{c.error ? 'Fehler TS2322.' : 'Passt.'}</strong> {c.why}
            </p>
          </div>
        }
        note={<>Modell: Meldungen vom Compiler, sort läuft im Browser.</>}
      />
    </div>
  );
}
