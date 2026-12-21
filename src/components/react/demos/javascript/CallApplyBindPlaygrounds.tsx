'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-call-apply-bind.css';

/*
 * Demo für javascript/call-apply-bind: „call, apply oder bind?“
 * Eine fest vorgegebene Funktion getTotal, zwei Objekte, drei Methoden, je eine richtige Schreibweise und
 * ein typischer Fehler. Keine Eingaben der Besucher, nichts wird aus Text ausgeführt: Jeder Fall ist unten
 * als echter Aufruf hinterlegt. getTotal merkt sich bei jedem Aufruf this und Argumente, damit die Anzeige
 * genau das zeigt, was wirklich ankam. Diese Datei ist ein ES-Modul (Strict Mode); bei Objekten als this
 * macht der Modus keinen Unterschied. Alle zwölf Fälle sind zusätzlich mit Node.js nachgeprüft.
 */

type Item = { name: string; price: number };
type Method = 'call' | 'apply' | 'bind';
type Target = 'product' | 'giftCard';
type Variant = 'ok' | 'wrong';

const product: Item = { name: 'Keyboard', price: 4999 };
const giftCard: Item = { name: 'Gift Card', price: 2500 };
const TARGETS: Record<Target, Item> = { product, giftCard };

interface Seen {
  self: unknown;
  args: unknown[];
}
let seen: Seen | null = null;

// Genau die angezeigte Funktion; zusätzlich wird notiert, was ankommt.
function getTotal(this: Item, quantity: number, currency: string) {
  seen = { self: this, args: [quantity, currency] };
  return `${this.name}: ${(this.price * quantity) / 100} ${currency}`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Loose = (...args: any[]) => unknown;
const loose = getTotal as unknown as Loose;

interface Case {
  code: (t: Target) => string;
  run: (obj: Item) => unknown;
  why: string;
}

const CASES: Record<Method, Record<Variant, Case>> = {
  call: {
    ok: {
      code: (t) => `getTotal.call(${t}, 2, 'EUR');`,
      run: (obj) => getTotal.call(obj, 2, 'EUR'),
      why: 'call ruft sofort auf. Erst kommt this, danach die Argumente einzeln.',
    },
    wrong: {
      code: (t) => `getTotal.call(${t}, [2, 'EUR']);`,
      run: (obj) => loose.call(obj, [2, 'EUR']),
      why: 'call nimmt das Array als ein Argument: quantity ist das ganze Array, currency fehlt.',
    },
  },
  apply: {
    ok: {
      code: (t) => `getTotal.apply(${t}, [2, 'EUR']);`,
      run: (obj) => getTotal.apply(obj, [2, 'EUR']),
      why: 'apply ruft sofort auf. Die Argumente kommen als ein Array und werden verteilt.',
    },
    wrong: {
      code: (t) => `getTotal.apply(${t}, 2, 'EUR');`,
      run: (obj) => (loose.apply as Loose).call(loose, obj, 2, 'EUR'),
      why: 'apply erwartet als zweites Argument ein Array. 2 ist keins, getTotal läuft gar nicht erst.',
    },
  },
  bind: {
    ok: {
      code: (t) => `const bound = getTotal.bind(${t}, 2);\nbound('EUR');`,
      run: (obj) => {
        const bound = getTotal.bind(obj, 2);
        return bound('EUR');
      },
      why: 'bind ruft nicht auf, es liefert eine neue Funktion. Erst bound(…) ruft getTotal auf.',
    },
    wrong: {
      code: (t) => `const total = getTotal.bind(${t}, 2, 'EUR');\ntotal;`,
      run: (obj) => getTotal.bind(obj, 2, 'EUR'),
      why: 'Wer ein Ergebnis erwartet, bekommt eine Funktion. getTotal ist noch nicht gelaufen.',
    },
  },
};

const METHODS: { value: Method; label: string }[] = [
  { value: 'call', label: 'call' },
  { value: 'apply', label: 'apply' },
  { value: 'bind', label: 'bind' },
];
const TARGET_OPTIONS: { value: Target; label: string }[] = [
  { value: 'product', label: 'product' },
  { value: 'giftCard', label: 'giftCard' },
];
const VARIANTS: { value: Variant; label: string }[] = [
  { value: 'ok', label: 'Richtig' },
  { value: 'wrong', label: 'Typischer Fehler' },
];

/** Werte so anzeigen, wie die Konsole sie zeigt */
function show(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'function') return `ƒ ${value.name}`;
  if (Array.isArray(value)) return `[${value.map(show).join(', ')}]`;
  if (value === product) return 'product';
  if (value === giftCard) return 'giftCard';
  return String(value);
}

function evaluate(method: Method, variant: Variant, target: Target) {
  seen = null;
  try {
    const value = CASES[method][variant].run(TARGETS[target]);
    return { value, error: null as string | null, call: seen as Seen | null };
  } catch (err) {
    return { value: undefined, error: (err as Error).name, call: seen as Seen | null };
  }
}

const CODE_TOP = `function getTotal(quantity, currency) {
  return \`\${this.name}: \${this.price * quantity / 100} \${currency}\`;
}
const product = { name: 'Keyboard', price: 4999 };
const giftCard = { name: 'Gift Card', price: 2500 };
`;

export function CallApplyBindPlayground() {
  const [method, setMethod] = useState<Method>('call');
  const [target, setTarget] = useState<Target>('product');
  const [variant, setVariant] = useState<Variant>('ok');

  const c = CASES[method][variant];
  const { value, error, call } = evaluate(method, variant, target);

  return (
    <div className="jscab-mini">
      <Playground
        title="call, apply oder bind?"
        onReset={() => {
          setMethod('call');
          setTarget('product');
          setVariant('ok');
        }}
        controls={
          <div className="jscab-controls">
            <Segmented label="Methode" value={method} options={METHODS} onChange={setMethod} />
            <div className="jscab-selects">
              <Select label="this-Objekt" value={target} options={TARGET_OPTIONS} onChange={setTarget} />
              <Select label="Schreibweise" value={variant} options={VARIANTS} onChange={setVariant} />
            </div>
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="jscab-code" aria-label="Code" tabIndex={0}>
            <code>
              {CODE_TOP}
              <mark className="jscab-line">{c.code(target)}</mark>
            </code>
          </pre>
        }
        result={
          <div role="status" className="jscab-result">
            <dl className="jscab-facts">
              <div>
                <dt>getTotal läuft?</dt>
                <dd>{call ? 'ja' : 'nein'}</dd>
              </div>
              {call ? (
                <>
                  <div>
                    <dt>this</dt>
                    <dd>
                      <code>{show(call.self)}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>Argumente</dt>
                    <dd>
                      <code>
                        quantity = {show(call.args[0])}, currency = {show(call.args[1])}
                      </code>
                    </dd>
                  </div>
                </>
              ) : null}
              <div>
                <dt>Ergebnis</dt>
                <dd>
                  <code>{error ? error : show(value)}</code>
                </dd>
              </div>
            </dl>
            <p>{c.why}</p>
          </div>
        }
      />
    </div>
  );
}
