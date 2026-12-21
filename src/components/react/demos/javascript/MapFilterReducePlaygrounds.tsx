'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-map-filter-reduce.css';

/*
 * Demos für javascript/map-filter-reduce.
 * Beide rechnen mit echtem JavaScript auf fest eingebauten Daten. Besucher wählen nur aus
 * vorgegebenen Optionen; es wird keine Eingabe ausgeführt.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Callback, drei Methoden: Was macht die Methode mit der Rückgabe?                     */
/* ------------------------------------------------------------------------------------------ */

interface Product {
  name: string;
  price: number;
}

const products: Product[] = [
  { name: 'Keyboard', price: 4999 },
  { name: 'Mouse', price: 2499 },
  { name: 'Cable', price: 899 },
];

// Genau der angezeigte Callback
const isAffordable = (item: Product) => item.price < 3000;

type Method = 'map' | 'filter' | 'forEach';

const METHOD_OPTIONS = [
  { value: 'map' as const, label: 'map' },
  { value: 'filter' as const, label: 'filter' },
  { value: 'forEach' as const, label: 'forEach' },
];

function runMethod(method: Method) {
  const returns: boolean[] = [];
  const cb = (item: Product) => {
    const r = isAffordable(item);
    returns.push(r);
    return r;
  };
  if (method === 'map') return { returns, result: products.map(cb) as unknown };
  if (method === 'filter') return { returns, result: products.filter(cb) as unknown };
  return { returns, result: products.forEach(cb) as unknown };
}

function showResult(method: Method, result: unknown): string {
  if (result === undefined) return 'undefined';
  const arr = result as (boolean | Product)[];
  if (method === 'filter') return `[${(arr as Product[]).map((p) => `{ ${p.name} }`).join(', ')}]`;
  return `[${arr.map(String).join(', ')}]`;
}

const EFFECT: Record<Method, (r: boolean) => string> = {
  map: () => 'kommt ins Ergebnis',
  filter: (r) => (r ? 'Element bleibt' : 'fliegt raus'),
  forEach: () => 'wird verworfen',
};

const SUMMARY: Record<Method, string> = {
  map: 'map sammelt jede Rückgabe: gleiche Länge, neue Werte.',
  filter: 'filter nutzt die Rückgabe als Ja/Nein und behält die Elemente selbst.',
  forEach: 'forEach ignoriert die Rückgaben und gibt immer undefined zurück.',
};

export function SameCallbackPlayground() {
  const [method, setMethod] = useState<Method>('map');
  const { returns, result } = runMethod(method);

  return (
    <div className="jsmfr-mini">
      <Playground
        title="Ein Callback, drei Methoden"
        task={null}
        onReset={() => setMethod('map')}
        controls={<Segmented label="Methode" value={method} options={METHOD_OPTIONS} onChange={setMethod} />}
        previewLabel="Was die Methode mit der Rückgabe macht"
        preview={
          <div className="jsmfr-stage">
            <pre className="jsmfr-code" aria-label="Code" tabIndex={0}>
              <code>
                {'// Preise: 4999, 2499, 899\nconst result = products.'}
                <mark className="jsmfr-mark">{method}</mark>
                {'(\n  (item) => item.price < 3000\n);'}
              </code>
            </pre>
            <table className="jsmfr-table">
              <caption className="jsmfr-caption">Aufrufe des Callbacks</caption>
              <thead>
                <tr>
                  <th scope="col">item</th>
                  <th scope="col">Rückgabe</th>
                  <th scope="col">{method}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p, i) => (
                  <tr key={p.name} data-pass={method === 'filter' && returns[i] ? 'true' : undefined}>
                    <td>{p.name}</td>
                    <td>{String(returns[i])}</td>
                    <td>{EFFECT[method](returns[i])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <div role="status" className="jsmfr-result">
            <p>
              <strong>{`result: ${showResult(method, result)}`}</strong>
              <br />
              {SUMMARY[method]}
            </p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. reduce: Callback und Initialwert wählen, jeden Durchlauf sehen                           */
/* ------------------------------------------------------------------------------------------ */

type Reducer = 'sum' | 'max' | 'count';
type CartChoice = 'full' | 'empty';
type InitChoice = 'zero' | 'none';

const REDUCERS: Record<Reducer, { fn: (acc: number, p: number) => number; source: string }> = {
  sum: { fn: (acc, p) => acc + p, source: '(acc, p) => acc + p' },
  max: { fn: (acc, p) => Math.max(acc, p), source: '(acc, p) => Math.max(acc, p)' },
  count: { fn: (acc) => acc + 1, source: '(acc) => acc + 1' },
};

const REDUCER_OPTIONS = [
  { value: 'sum' as const, label: 'Summe' },
  { value: 'max' as const, label: 'Maximum' },
  { value: 'count' as const, label: 'Zählen' },
];
const CART_OPTIONS = [
  { value: 'full' as const, label: '3 Preise' },
  { value: 'empty' as const, label: 'leer' },
];
const INIT_OPTIONS = [
  { value: 'zero' as const, label: '0' },
  { value: 'none' as const, label: 'ohne' },
];

const FULL_PRICES = [4999, 2499, 899];

interface Call {
  acc: number;
  p: number;
  i: number;
  returned: number;
}

type Outcome = { ok: true; value: number; calls: Call[] } | { ok: false; errorName: string; calls: Call[] };

function runReduce(prices: number[], reducer: Reducer, withInit: boolean): Outcome {
  const calls: Call[] = [];
  const fn = REDUCERS[reducer].fn;
  const traced = (acc: number, p: number, i: number) => {
    const returned = fn(acc, p);
    calls.push({ acc, p, i, returned });
    return returned;
  };
  try {
    const value = withInit ? prices.reduce(traced, 0) : prices.reduce(traced);
    return { ok: true, value, calls };
  } catch (err) {
    return { ok: false, errorName: err instanceof Error ? err.name : 'Error', calls };
  }
}

export function ReduceIterationsPlayground() {
  const [reducer, setReducer] = useState<Reducer>('sum');
  const [cart, setCart] = useState<CartChoice>('full');
  const [init, setInit] = useState<InitChoice>('zero');

  const prices = cart === 'full' ? FULL_PRICES : [];
  const withInit = init === 'zero';
  const outcome = runReduce(prices, reducer, withInit);
  // Vergleichswert: dieselbe Rechnung mit Initialwert 0
  const reference = runReduce(prices, reducer, true);

  const start = withInit ? '0' : prices.length > 0 ? `${prices[0]} (Index 0)` : 'fehlt';

  let message: string;
  if (!outcome.ok) {
    message = 'Leeres Array, kein Initialwert: reduce hat keinen Startwert und wirft.';
  } else if (outcome.calls.length === 0) {
    message = 'Kein einziger Aufruf. reduce gibt direkt den Initialwert zurück.';
  } else if (reference.ok && reference.value !== outcome.value) {
    message = `Falsch, erwartet war ${reference.value}: Der Zähler startete mit dem ersten Preis statt mit 0.`;
  } else if (!withInit) {
    message = 'Passt hier zufällig: Der erste Preis ist Startwert, der Callback beginnt bei Index 1.';
  } else {
    message = `${outcome.calls.length} Aufrufe. Jede Rückgabe ist das acc des nächsten Aufrufs.`;
  }

  const reset = () => {
    setReducer('sum');
    setCart('full');
    setInit('zero');
  };

  return (
    <div className="jsmfr-mini">
      <Playground
        title="reduce Schritt für Schritt"
        task={null}
        onReset={reset}
        controls={
          <div className="jsmfr-controls">
            <Segmented label="Callback" value={reducer} options={REDUCER_OPTIONS} onChange={setReducer} />
            <div className="jsmfr-selects">
              <Select label="Array" value={cart} options={CART_OPTIONS} onChange={setCart} />
              <Select label="Initialwert" value={init} options={INIT_OPTIONS} onChange={setInit} />
            </div>
          </div>
        }
        previewLabel="Durchläufe"
        preview={
          <div className="jsmfr-stage">
            <pre className="jsmfr-code" aria-label="Code" tabIndex={0}>
              <code>
                {`[${prices.join(', ')}].reduce(\n  `}
                <mark className="jsmfr-mark">{REDUCERS[reducer].source}</mark>
                {withInit ? ',\n  0\n);' : '\n);'}
              </code>
            </pre>
            <table className="jsmfr-table">
              <caption className="jsmfr-caption">{`Start: acc = ${start}`}</caption>
              <thead>
                <tr>
                  <th scope="col">acc</th>
                  <th scope="col">p (Index)</th>
                  <th scope="col">Rückgabe</th>
                </tr>
              </thead>
              <tbody>
                {outcome.calls.length === 0 ? (
                  <tr>
                    <td colSpan={3}>kein Aufruf</td>
                  </tr>
                ) : (
                  outcome.calls.map((c) => (
                    <tr key={c.i}>
                      <td>{c.acc}</td>
                      <td>{`${c.p} (${c.i})`}</td>
                      <td>{c.returned}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        }
        result={
          <div role="status" className="jsmfr-result" data-error={outcome.ok ? undefined : 'true'}>
            <p>
              <strong>{outcome.ok ? `Ergebnis: ${outcome.value}` : `Uncaught ${outcome.errorName}`}</strong>
              <br />
              {message}
            </p>
          </div>
        }
      />
    </div>
  );
}
