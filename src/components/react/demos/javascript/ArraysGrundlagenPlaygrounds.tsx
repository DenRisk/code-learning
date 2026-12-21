'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-arrays-grundlagen.css';

/*
 * Demo für javascript/arrays-grundlagen: das Methoden-Labor.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Der Besucher wählt nur einen fest eingebauten
 * Aufruf. Jeder Aufruf läuft als echtes JavaScript im Browser, jedes Mal auf einer frischen Kopie
 * desselben vorgegebenen Arrays. Rückgabe, Zustand danach und „verändert: ja/nein“ werden aus
 * dem echten Ergebnis berechnet, nicht hart verdrahtet. Die Erklärtexte sind mit Node.js geprüft.
 */

type CallId =
  | 'push'
  | 'pop'
  | 'shift'
  | 'unshift'
  | 'slice'
  | 'splice'
  | 'spliceInsert'
  | 'concat'
  | 'join'
  | 'includes'
  | 'indexOf'
  | 'find'
  | 'findIndex'
  | 'some'
  | 'every';

interface Call {
  /** Aufruf, wie er im Code steht (ohne „cart.“) */
  code: string;
  run: (cart: string[]) => unknown;
  why: string;
}

const START = ['Keyboard', 'Mouse', 'Cable'] as const;

const CALLS: Record<CallId, Call> = {
  push: {
    code: "push('Monitor')",
    run: (c) => c.push('Monitor'),
    why: 'Hängt hinten an. Die Rückgabe ist die neue Länge, nicht das Array.',
  },
  pop: {
    code: 'pop()',
    run: (c) => c.pop(),
    why: 'Nimmt das letzte Element heraus und gibt es zurück.',
  },
  shift: {
    code: 'shift()',
    run: (c) => c.shift(),
    why: 'Nimmt das erste Element heraus. Alle anderen rücken nach vorn.',
  },
  unshift: {
    code: "unshift('Monitor')",
    run: (c) => c.unshift('Monitor'),
    why: 'Fügt vorne ein, alle anderen rücken nach hinten. Rückgabe: neue Länge.',
  },
  slice: {
    code: 'slice(0, 2)',
    run: (c) => c.slice(0, 2),
    why: 'Kopiert Index 0 bis vor Index 2 in ein neues Array. cart bleibt gleich.',
  },
  splice: {
    code: 'splice(1, 1)',
    run: (c) => c.splice(1, 1),
    why: 'Schneidet ab Index 1 ein Element heraus und gibt es in einem Array zurück.',
  },
  spliceInsert: {
    code: "splice(1, 0, 'Monitor')",
    run: (c) => c.splice(1, 0, 'Monitor'),
    why: 'Entfernt 0 Elemente und fügt an Index 1 ein. Rückgabe: ein leeres Array.',
  },
  concat: {
    code: "concat(['Monitor'])",
    run: (c) => c.concat(['Monitor']),
    why: 'Baut ein neues Array aus cart und dem Argument. cart bleibt gleich.',
  },
  join: {
    code: "join(', ')",
    run: (c) => c.join(', '),
    why: 'Verbindet alle Elemente zu einem String. Das Array bleibt unverändert.',
  },
  includes: {
    code: "includes('Mouse')",
    run: (c) => c.includes('Mouse'),
    why: 'Prüft nur, ob der Wert vorkommt: true oder false.',
  },
  indexOf: {
    code: "indexOf('Cable')",
    run: (c) => c.indexOf('Cable'),
    why: 'Liefert die erste Position des Werts. Fehlt er, kommt -1.',
  },
  find: {
    code: "find((x) => x.startsWith('M'))",
    run: (c) => c.find((x) => x.startsWith('M')),
    why: 'Erstes Element, für das der Callback true ergibt. Ohne Treffer: undefined.',
  },
  findIndex: {
    code: "findIndex((x) => x.startsWith('M'))",
    run: (c) => c.findIndex((x) => x.startsWith('M')),
    why: 'Wie find, aber mit der Position statt des Elements. Ohne Treffer: -1.',
  },
  some: {
    code: "some((x) => x === 'Monitor')",
    run: (c) => c.some((x) => x === 'Monitor'),
    why: 'true, sobald ein Element passt. Hier passt keins, also false.',
  },
  every: {
    code: 'every((x) => x.length >= 5)',
    run: (c) => c.every((x) => x.length >= 5),
    why: 'true nur, wenn alle passen. Jeder Name hat mindestens 5 Zeichen.',
  },
};

const ORDER: CallId[] = [
  'push',
  'pop',
  'shift',
  'unshift',
  'slice',
  'splice',
  'spliceInsert',
  'concat',
  'join',
  'includes',
  'indexOf',
  'find',
  'findIndex',
  'some',
  'every',
];
const OPTIONS = ORDER.map((id) => ({ value: id, label: CALLS[id].code }));

/** Wert so zeigen, wie ihn die Konsole in einem Array zeigt */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return v.length === 0 ? '[]' : `[ ${v.map(show).join(', ')} ]`;
  return String(v);
}

/** Art der Rückgabe in Worten */
function kindOf(v: unknown, cart: string[]): string {
  if (Array.isArray(v)) return v === cart ? 'dasselbe Array' : 'neues Array';
  if (v === undefined) return 'undefined';
  if (typeof v === 'number') return 'Zahl';
  if (typeof v === 'boolean') return 'Boolean';
  if (typeof v === 'string') return 'String';
  return typeof v;
}

function runCall(id: CallId) {
  const before = [...START];
  const cart = [...START];
  const result = CALLS[id].run(cart);
  const mutated = cart.length !== before.length || cart.some((x, i) => x !== before[i]);
  return { result, kind: kindOf(result, cart), cart, before, mutated };
}

function Cells({ items, compare, label }: { items: readonly string[]; compare?: readonly string[]; label: string }) {
  return (
    <ol className="jsar-cells" aria-label={label} start={0}>
      {items.map((x, i) => {
        const changed = compare !== undefined && compare[i] !== x;
        return (
          <li key={`${i}-${x}`} className="jsar-cell" data-changed={changed ? 'true' : undefined}>
            <span className="jsar-idx" aria-hidden="true">
              {i}
            </span>
            <code>{`'${x}'`}</code>
            {changed && <span className="sr-only"> (anderer Wert als vorher)</span>}
          </li>
        );
      })}
      {items.length === 0 && <li className="jsar-empty">leer</li>}
    </ol>
  );
}

export function MethodenLaborPlayground() {
  const [id, setId] = useState<CallId>('push');
  const r = runCall(id);
  return (
    <div className="jsar-mini">
      <Playground
        title="Methoden-Labor"
        task={null}
        onReset={() => setId('push')}
        controls={<Select label="Aufruf" value={id} options={OPTIONS} onChange={setId} />}
        previewLabel="Code"
        preview={
          <pre className="jsar-code" aria-label="Code" tabIndex={0}>
            <code>{`const cart = ['Keyboard', 'Mouse', 'Cable'];\nconst result = cart.${CALLS[id].code};`}</code>
          </pre>
        }
        result={
          <div role="status" className="jsar-result">
            <p className="jsar-line">
              <span className="jsar-key">result</span> <code>{show(r.result)}</code>{' '}
              <span className="jsar-kind">({r.kind})</span>{' '}
              <span className="jsar-tag" data-v={r.mutated ? 'ja' : 'nein'}>
                verändert: {r.mutated ? 'ja' : 'nein'}
              </span>
            </p>
            <dl className="jsar-arrays">
              <div>
                <dt>vorher</dt>
                <dd>
                  <Cells items={r.before} label="cart vorher, Index und Wert" />
                </dd>
              </div>
              <div>
                <dt>danach</dt>
                <dd>
                  <Cells items={r.cart} compare={r.before} label="cart danach, Index und Wert" />
                </dd>
              </div>
            </dl>
            <p className="jsar-why">{CALLS[id].why}</p>
          </div>
        }
        note={<>Live im Browser ausgeführt, jedes Mal auf einer frischen Kopie. Farbig: anderer Wert als vorher an diesem Index.</>}
      />
    </div>
  );
}
