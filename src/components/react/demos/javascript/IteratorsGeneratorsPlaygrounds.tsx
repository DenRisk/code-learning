'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-iterators-generators.css';

/*
 * Demo für javascript/iterators-generators: Lazy oder eager?
 * Dieselbe Aufgabe (die ersten n Produkte unter 50 €, nur die Namen) einmal als Array-Kette
 * (filter → map → slice) und einmal als Iterator-Kette (values → filter → map → take → toArray).
 * Beide Ketten laufen echt auf den fest eingebauten Produkten; Zähler in den Callbacks messen,
 * welche Produkte filter und map wirklich angefasst haben. Besucher geben nichts ein.
 * Fehlen Iterator Helpers (Browser vor 2025), läuft eine gleichwertige Generator-Kette.
 */

type Mode = 'array' | 'iterator';
type Count = '1' | '2' | '3';
type ChipState = 'result' | 'dropped' | 'wasted' | 'untouched';
type Product = { name: string; price: number };

const PRODUCTS: Product[] = [
  { name: 'Keyboard', price: 4999 },
  { name: 'Monitor', price: 18999 },
  { name: 'Mouse', price: 1999 },
  { name: 'Headset', price: 7999 },
  { name: 'Cable', price: 899 },
  { name: 'Webcam', price: 5999 },
  { name: 'Mousepad', price: 1299 },
  { name: 'Stand', price: 3499 },
];

const MODES = [
  { value: 'array' as const, label: 'Array' },
  { value: 'iterator' as const, label: 'Iterator' },
];
const COUNTS = [
  { value: '1' as const, label: '1 Produkt' },
  { value: '2' as const, label: '2 Produkte' },
  { value: '3' as const, label: '3 Produkte' },
];

const codeFor = (mode: Mode, n: string) =>
  mode === 'array'
    ? ['products', '  .filter((p) => p.price < 5000)', '  .map((p) => p.name)', `  .slice(0, ${n});`].join('\n')
    : ['products.values()', '  .filter((p) => p.price < 5000)', '  .map((p) => p.name)', `  .take(${n})`, '  .toArray();'].join('\n');

const TAG: Record<ChipState, string> = {
  result: 'Ergebnis',
  dropped: 'verworfen',
  wasted: 'umsonst',
  untouched: 'nie gelesen',
};

function* filterGen<T>(source: Iterable<T>, pred: (x: T) => boolean) {
  for (const x of source) if (pred(x)) yield x;
}
function* mapGen<T, U>(source: Iterable<T>, fn: (x: T) => U) {
  for (const x of source) yield fn(x);
}
function* takeGen<T>(source: Iterable<T>, n: number) {
  if (n <= 0) return;
  for (const x of source) {
    yield x;
    if (--n === 0) return;
  }
}

function measure(mode: Mode, n: number) {
  const filtered: Product[] = [];
  const mapped: Product[] = [];
  const isCheap = (p: Product) => {
    filtered.push(p);
    return p.price < 5000;
  };
  const toName = (p: Product) => {
    mapped.push(p);
    return p.name;
  };

  let result: string[];
  if (mode === 'array') {
    result = PRODUCTS.filter(isCheap).map(toName).slice(0, n);
  } else if (typeof Iterator === 'function' && typeof Iterator.prototype.take === 'function') {
    result = PRODUCTS.values().filter(isCheap).map(toName).take(n).toArray();
  } else {
    result = [...takeGen(mapGen(filterGen(PRODUCTS, isCheap), toName), n)];
  }

  const states = PRODUCTS.map((p): ChipState => {
    if (result.includes(p.name)) return 'result';
    if (mapped.includes(p)) return 'wasted';
    if (filtered.includes(p)) return 'dropped';
    return 'untouched';
  });
  return { result, filterCalls: filtered.length, mapCalls: mapped.length, states };
}

export function LazyOrEager() {
  const [mode, setMode] = useState<Mode>('array');
  const [count, setCount] = useState<Count>('2');
  const m = measure(mode, Number(count));
  const total = PRODUCTS.length;

  return (
    <div className="jsiter-mini">
      <Playground
        title="Lazy oder eager?"
        task={null}
        onReset={() => {
          setMode('array');
          setCount('2');
        }}
        controls={
          <>
            <Segmented label="Kette" value={mode} options={MODES} onChange={setMode} />
            <Select label="Gesucht" value={count} options={COUNTS} onChange={setCount} />
          </>
        }
        previewLabel="Code"
        preview={
          <div className="jsiter-stage">
            <pre className="jsiter-code" aria-label="Code der Kette" tabIndex={0}>
              <code>{codeFor(mode, count)}</code>
            </pre>
            <ul className="jsiter-chips" aria-label="Produkte und was mit ihnen passiert ist">
              {PRODUCTS.map((p, i) => (
                <li key={p.name} className="jsiter-chip" data-state={m.states[i]}>
                  <span className="jsiter-name">{p.name}</span>
                  <span className="jsiter-price">{(p.price / 100).toFixed(2)}</span>
                  <span className="jsiter-tag">{TAG[m.states[i]]}</span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <div role="status" className="jsiter-result">
            <p className="jsiter-counts">
              <span>
                filter: <strong>{m.filterCalls}</strong> von {total}
              </span>
              <span>
                map: <strong>{m.mapCalls}</strong>
              </span>
            </p>
            <p>
              <code>{`[${m.result.map((r) => `'${r}'`).join(', ')}]`}</code>
            </p>
            <p>
              {mode === 'array'
                ? 'Jede Stufe läuft über alles. slice wirft danach weg, was map umsonst umgewandelt hat.'
                : 'Jedes Produkt läuft einzeln durch. Hat take genug, liest niemand den Rest.'}
            </p>
          </div>
        }
      />
    </div>
  );
}
