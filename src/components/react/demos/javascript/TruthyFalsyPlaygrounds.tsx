'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-truthy-falsy.css';

/*
 * Demo für javascript/truthy-falsy: der Wert-Prüfer.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Der Besucher wählt nur aus fest eingebauten Werten.
 * Die Ergebnisse rechnet echtes JavaScript im Browser aus (Boolean, ||, ??, && auf dem gewählten Wert).
 * Die kurzen Erklärtexte sind mit node gegen dieselben Werte geprüft (Dezember 2026).
 */

type ValueId = 'quantity' | 'search' | 'discount' | 'coupon' | 'nan' | 'checkbox' | 'zeroString' | 'falseString' | 'emptyList' | 'name';

interface ValueCase {
  label: string;
  /** Code, wie er im Projekt stehen könnte */
  code: string;
  make: () => unknown;
  why: string;
}

const CASES: Record<ValueId, ValueCase> = {
  quantity: {
    label: 'Menge 0 im Warenkorb',
    code: 'const value = 0; // Menge',
    make: () => 0,
    why: '0 ist falsy, aber nicht nullish. || ersetzt die gültige Menge, ?? behält sie.',
  },
  search: {
    label: 'Leeres Suchfeld',
    code: "const value = ''; // Suche",
    make: () => '',
    why: 'Der leere String ist der einzige falsy String. ?? behält ihn, || ersetzt ihn.',
  },
  discount: {
    label: 'Kein Rabatt (null)',
    code: 'const value = null; // Rabatt',
    make: () => null,
    why: 'null ist falsy und nullish. Hier sind || und ?? gleich.',
  },
  coupon: {
    label: 'Feld fehlt (undefined)',
    code: 'const value = order.coupon; // fehlt',
    make: () => ({}) as { coupon?: string },
    why: 'Ein fehlendes Feld liefert undefined: falsy und nullish. || und ?? sind gleich.',
  },
  nan: {
    label: "Number('abc')",
    code: "const value = Number('abc');",
    make: () => Number('abc'),
    why: 'NaN ist falsy, aber nicht nullish. ?? lässt NaN durch, hier hilft nur eine eigene Prüfung.',
  },
  checkbox: {
    label: 'Checkbox aus (false)',
    code: 'const value = false; // Newsletter',
    make: () => false,
    why: 'false ist falsy, aber nicht nullish. ?? behält das bewusste Nein.',
  },
  zeroString: {
    label: "Eingabefeld mit '0'",
    code: "const value = '0'; // input.value",
    make: () => '0',
    why: "'0' ist ein nicht leerer String und damit truthy. || und ?? behalten ihn, && geht weiter.",
  },
  falseString: {
    label: "Query-Parameter 'false'",
    code: "const value = 'false'; // ?newsletter=false",
    make: () => 'false',
    why: "Der Text 'false' ist truthy. Ob er Nein bedeutet, weiß JavaScript nicht.",
  },
  emptyList: {
    label: 'Leere Trefferliste []',
    code: 'const value = []; // Treffer',
    make: () => [],
    why: 'Jedes Objekt ist truthy, auch ein leeres Array. Für „keine Treffer“ prüfst du length.',
  },
  name: {
    label: "Name 'Ada'",
    code: "const value = 'Ada'; // Vorname",
    make: () => 'Ada',
    why: 'Ein normaler truthy Wert. || und ?? geben ihn zurück, && geht weiter nach rechts.',
  },
};

const ORDER = Object.keys(CASES) as ValueId[];
const OPTIONS = ORDER.map((id) => ({ value: id, label: CASES[id].label }));

/** Wert so anzeigen, wie die Konsole ihn zeigt */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  return String(v);
}

interface Row {
  expr: string;
  result: unknown;
  /** Welcher Operand zurückkam; fehlt bei Boolean() */
  side?: 'links' | 'rechts';
}

function evaluate(id: ValueId): Row[] {
  const made = CASES[id].make();
  // Beim Feld-Fall wird wirklich auf eine fehlende Eigenschaft zugegriffen
  const value = id === 'coupon' ? (made as { coupon?: string }).coupon : made;
  const or = value || 'Standard';
  const nullish = value ?? 'Standard';
  const and = value && 'weiter';
  const sideOf = (r: unknown) => (Object.is(r, value) ? 'links' : 'rechts');
  return [
    { expr: 'Boolean(value)', result: Boolean(value) },
    { expr: "value || 'Standard'", result: or, side: sideOf(or) },
    { expr: "value ?? 'Standard'", result: nullish, side: sideOf(nullish) },
    { expr: "value && 'weiter'", result: and, side: sideOf(and) },
  ];
}

export function WertPrueferPlayground() {
  const [id, setId] = useState<ValueId>('quantity');
  const c = CASES[id];
  const rows = evaluate(id);
  const differs = rows[1].side !== rows[2].side;
  return (
    <div className="jstf-mini">
      <Playground
        title="Wert-Prüfer"
        task={<p>Wähle einen Wert. Welcher Operand kommt bei <code>||</code>, <code>??</code> und <code>&&</code> zurück?</p>}
        onReset={() => setId('quantity')}
        controls={<Select label="Wert" value={id} options={OPTIONS} onChange={setId} />}
        previewLabel="Code"
        preview={
          <pre className="jstf-code" aria-label="Code" tabIndex={0}>
            <code>{c.code}</code>
          </pre>
        }
        result={
          <div role="status" className="jstf-result">
            <dl className="jstf-rows">
              {rows.map((r, i) => (
                <div key={r.expr} className="jstf-row" data-differs={differs && (i === 1 || i === 2) ? 'true' : undefined}>
                  <dt>
                    <code>{r.expr}</code>
                  </dt>
                  <dd>
                    <code className="jstf-val">{show(r.result)}</code>
                    {r.side && <span className="jstf-side">{r.side === 'links' ? 'linker Operand' : 'rechter Operand'}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="jstf-why">{c.why}</p>
          </div>
        }
        note={<>Ergebnisse live mit JavaScript berechnet, nur aus vorgegebenen Werten.</>}
      />
    </div>
  );
}
