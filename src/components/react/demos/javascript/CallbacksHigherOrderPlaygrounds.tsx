'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-callbacks-higher-order.css';

/*
 * Demo für javascript/callbacks-higher-order: Welcher Callback, welches Ergebnis?
 * filterProducts bleibt gleich, nur der übergebene Callback wechselt. Besucher wählen einen von
 * drei fest eingebauten Callbacks. Rückgabewerte und Ergebnis rechnet echtes JavaScript aus,
 * mit genau den Funktionen, die im Code angezeigt werden. Es wird keine Eingabe ausgeführt.
 */

interface Product {
  name: string;
  price: number;
  stock: number;
}

const products: Product[] = [
  { name: 'Keyboard', price: 4999, stock: 3 },
  { name: 'Mouse', price: 2499, stock: 0 },
  { name: 'Cable', price: 899, stock: 12 },
  { name: 'Monitor', price: 18999, stock: 1 },
];

// Genau die angezeigten Callbacks, als echte Funktionen
const isCheap = (item: Product) => item.price < 1000;
const inStock = (item: Product) => item.stock > 0;
const isPremium = (item: Product) => item.price >= 3000;

// Die angezeigte Higher-Order Function
function filterProducts(list: Product[], test: (item: Product) => boolean) {
  const result: string[] = [];
  for (const item of list) {
    if (test(item)) result.push(item.name);
  }
  return result;
}

type Choice = 'isCheap' | 'inStock' | 'isPremium';

const CALLBACKS: Record<Choice, { fn: (item: Product) => boolean; source: string; field: 'price' | 'stock' }> = {
  isCheap: { fn: isCheap, source: 'const isCheap = (item) =>\n  item.price < 1000;', field: 'price' },
  inStock: { fn: inStock, source: 'const inStock = (item) =>\n  item.stock > 0;', field: 'stock' },
  isPremium: { fn: isPremium, source: 'const isPremium = (item) =>\n  item.price >= 3000;', field: 'price' },
};

const OPTIONS = [
  { value: 'isCheap' as const, label: 'isCheap' },
  { value: 'inStock' as const, label: 'inStock' },
  { value: 'isPremium' as const, label: 'isPremium' },
];

const show = (names: string[]) => `[${names.map((n) => `'${n}'`).join(', ')}]`;

export function FilterCallbackPlayground() {
  const [choice, setChoice] = useState<Choice>('isCheap');
  const { fn, source, field } = CALLBACKS[choice];

  // Jeden Aufruf des Callbacks mitschreiben: So zeigt die Tabelle, was filterProducts tatsächlich bekommt.
  const calls: { item: Product; returned: boolean }[] = [];
  const result = filterProducts(products, (item) => {
    const returned = fn(item);
    calls.push({ item, returned });
    return returned;
  });
  const passed = calls.filter((c) => c.returned).length;

  return (
    <div className="jscb-mini">
      <Playground
        title="Ein Callback, ein Filter"
        task={null}
        onReset={() => setChoice('isCheap')}
        controls={<Segmented label="Callback" value={choice} options={OPTIONS} onChange={setChoice} />}
        previewLabel="Aufrufe des Callbacks"
        preview={
          <div className="jscb-stage">
            <pre className="jscb-code" aria-label="Code" tabIndex={0}>
              <code>
                {source}
                {'\n'}
                <mark className="jscb-line">{`filterProducts(products, ${choice});`}</mark>
              </code>
            </pre>
            <table className="jscb-table">
              <caption className="jscb-caption">{`${choice}(item) für jedes Produkt`}</caption>
              <thead>
                <tr>
                  <th scope="col">item.name</th>
                  <th scope="col">{`item.${field}`}</th>
                  <th scope="col">Rückgabe</th>
                </tr>
              </thead>
              <tbody>
                {calls.map(({ item, returned }) => (
                  <tr key={item.name} data-pass={returned ? 'true' : undefined}>
                    <td>{`'${item.name}'`}</td>
                    <td>{item[field]}</td>
                    <td>
                      <span aria-hidden="true">{returned ? '✓ ' : '✗ '}</span>
                      {String(returned)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <div role="status" className="jscb-result">
            <p>
              <strong>{`Ergebnis: ${show(result)}.`}</strong>
              {` ${calls.length} Aufrufe, ${passed}-mal true. filterProducts selbst blieb gleich.`}
            </p>
          </div>
        }
      />
    </div>
  );
}
