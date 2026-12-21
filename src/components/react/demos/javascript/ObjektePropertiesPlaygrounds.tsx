'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-objekte-properties.css';

/*
 * Demo für javascript/objekte-properties: „Property-Inspektor“.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Der Besucher wählt eine von sechs fest eingebauten
 * Properties. Für jede wird das Objekt bei jedem Aufruf frisch gebaut, genau wie im angezeigten Code.
 * Descriptor und Sichtbarkeit (Object.keys, for…in, JSON.stringify, Object.hasOwn, in) werden mit
 * echtem JavaScript im Browser berechnet. Die Erklärtexte sind mit Node.js 24 gegen dieselben Objekte geprüft.
 */

type CaseId = 'normal' | 'getter' | 'hidden' | 'frozen' | 'symbol' | 'inherited';

interface Case {
  label: string;
  code: string;
  /** Baut das Objekt und liefert es zusammen mit dem Schlüssel der gewählten Property */
  build: () => { obj: object; key: PropertyKey };
  why: string;
}

const ID = Symbol('id');

const CASES: Record<CaseId, Case> = {
  normal: {
    label: 'name (normal)',
    code: "const product = { name: 'Keyboard' };",
    build: () => ({ obj: { name: 'Keyboard' }, key: 'name' }),
    why: 'Im Literal angelegt: alle drei Flags true, überall sichtbar.',
  },
  getter: {
    label: 'priceEuro (Getter)',
    code: 'const product = {\n  price: 4999,\n  get priceEuro() { return this.price / 100; },\n};',
    build: () => {
      const product: { price: number; readonly priceEuro: number } = {
        price: 4999,
        get priceEuro() {
          return this.price / 100;
        },
      };
      return { obj: product, key: 'priceEuro' };
    },
    why: 'Accessor: get statt value. JSON.stringify ruft den Getter auf und speichert 49.99.',
  },
  hidden: {
    label: 'sku (defineProperty)',
    code: "const product = {};\nObject.defineProperty(product, 'sku', { value: 'KB-7' });",
    build: () => {
      const product = {};
      Object.defineProperty(product, 'sku', { value: 'KB-7' });
      return { obj: product, key: 'sku' };
    },
    why: 'defineProperty setzt fehlende Flags auf false. Nicht aufzählbar: nur hasOwn und in sehen sie.',
  },
  frozen: {
    label: 'currency (freeze)',
    code: "const settings = Object.freeze({ currency: 'EUR' });",
    build: () => ({ obj: Object.freeze({ currency: 'EUR' }), key: 'currency' }),
    why: 'freeze setzt writable und configurable auf false. Aufzählbar bleibt sie, also überall sichtbar.',
  },
  symbol: {
    label: '[id] (Symbol)',
    code: "const id = Symbol('id');\nconst product = { [id]: 7 };",
    build: () => ({ obj: { [ID]: 7 }, key: ID }),
    why: 'Eigene, aufzählbare Property. Aber keys, for…in und JSON nehmen nur String-Schlüssel.',
  },
  inherited: {
    label: 'currency (geerbt)',
    code: "const base = { currency: 'EUR' };\nconst product = Object.create(base);",
    build: () => ({ obj: Object.create({ currency: 'EUR' }) as object, key: 'currency' }),
    why: 'Liegt im Prototyp, nicht im Objekt: kein eigener Descriptor. Nur for…in und in finden sie.',
  },
};

const CASE_ORDER: CaseId[] = ['normal', 'getter', 'hidden', 'frozen', 'symbol', 'inherited'];
const CASE_OPTIONS = CASE_ORDER.map((id) => ({ value: id, label: CASES[id].label }));

/** Wert so zeigen, wie die Konsole ihn ungefähr zeigt */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (typeof v === 'function') return 'ƒ';
  return String(v);
}

/** Descriptor als eine Zeile, wie console.log ihn zeigt */
function describe(obj: object, key: PropertyKey): string {
  const d = Object.getOwnPropertyDescriptor(obj, key);
  if (!d) return 'undefined';
  return `{ ${Object.entries(d)
    .map(([k, v]) => `${k}: ${show(v)}`)
    .join(', ')} }`;
}

interface Check {
  label: string;
  hit: boolean;
}

function inspect(id: CaseId): { descriptor: string; checks: Check[] } {
  const { obj, key } = CASES[id].build();
  const forIn: string[] = [];
  for (const k in obj) forIn.push(k);
  const json = JSON.parse(JSON.stringify(obj)) as object;
  return {
    descriptor: describe(obj, key),
    checks: [
      { label: 'Object.keys', hit: (Object.keys(obj) as PropertyKey[]).includes(key) },
      { label: 'for…in', hit: (forIn as PropertyKey[]).includes(key) },
      { label: 'JSON.stringify', hit: Object.hasOwn(json, key) },
      { label: 'Object.hasOwn', hit: Object.hasOwn(obj, key) },
      { label: 'in', hit: key in obj },
    ],
  };
}

export function PropertyInspektorPlayground() {
  const [id, setId] = useState<CaseId>('normal');
  const c = CASES[id];
  const r = inspect(id);
  return (
    <div className="jsobj-mini">
      <Playground
        title="Property-Inspektor"
        task={null}
        onReset={() => setId('normal')}
        controls={<Select label="Property" value={id} options={CASE_OPTIONS} onChange={setId} />}
        previewLabel="Code"
        preview={
          <pre className="jsobj-code" aria-label="Code" tabIndex={0}>
            <code>{c.code}</code>
          </pre>
        }
        result={
          <div role="status" className="jsobj-result">
            <p className="jsobj-sub">Object.getOwnPropertyDescriptor</p>
            <p className="jsobj-desc">
              <code>{r.descriptor}</code>
            </p>
            <p className="jsobj-sub">Wer sieht die Property?</p>
            <ul className="jsobj-checks">
              {r.checks.map((ch) => (
                <li key={ch.label}>
                  <code>{ch.label}</code>
                  <span className="jsobj-tag" data-hit={ch.hit ? 'true' : 'false'}>
                    {ch.hit ? 'ja' : 'nein'}
                  </span>
                </li>
              ))}
            </ul>
            <p className="jsobj-why">{c.why}</p>
          </div>
        }
        note={<>Live im Browser berechnet, mit fest vorgegebenen Objekten.</>}
      />
    </div>
  );
}
