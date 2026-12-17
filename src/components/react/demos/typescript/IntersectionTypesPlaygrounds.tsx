'use client';

import { useId, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-intersection-types.css';

/*
 * Zwei kleine Demos für typescript/intersection-types (Shop-Admin: Bestelldetails).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Fehlermeldungen sind vorher mit dem echten
 * Compiler erzeugt (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, Stichproben mit tsc 7.0.2,
 * strict, Dezember 2026). Typen per Quick Info (wie `// ^?`), Fehler per Diagnose.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Typen zusammensetzen: Welche Pflicht-Eigenschaften bringt jeder Teil mit?                 */
/* ------------------------------------------------------------------------------------------ */

type Part = 'Order' | 'Timestamps' | 'Customer';

const PARTS: Part[] = ['Order', 'Timestamps', 'Customer'];

const PART_CODE: Record<Part, string> = {
  Order: 'Order',
  Timestamps: 'Timestamps',
  Customer: '{ customer: User }',
};

const PART_PROPS: Record<Part, string[]> = {
  Order: ['id', 'status', 'subtotal'],
  Timestamps: ['createdAt', 'updatedAt'],
  Customer: ['customer'],
};

/** Eigenschaften von `apiOrder` (interface ApiOrder im Modell) */
const API_ORDER_PROPS = ['id', 'status', 'subtotal', 'createdAt', 'updatedAt'];

/** Echte Meldungen für `const details: OrderDetails = apiOrder;` (geprüft, alle 7 Kombinationen) */
function compositionResult(parts: Part[]): { ok: true } | { ok: false; code: string; lines: string[] } {
  if (!parts.includes('Customer')) return { ok: true };
  if (parts.length === 1) {
    return { ok: false, code: 'TS2741', lines: ["Property 'customer' is missing in type 'ApiOrder' but required in type 'OrderDetails'."] };
  }
  return {
    ok: false,
    code: 'TS2322',
    lines: ["Type 'ApiOrder' is not assignable to type 'OrderDetails'.", "Property 'customer' is missing in type 'ApiOrder' but required in type '{ customer: User; }'."],
  };
}

const START_PARTS: Part[] = ['Order', 'Timestamps'];

export function KompositionPlayground() {
  const [parts, setParts] = useState<Part[]>(START_PARTS);
  const hintId = useId();

  const toggle = (p: Part) =>
    setParts((cur) => {
      if (cur.includes(p)) return cur.length > 1 ? cur.filter((x) => x !== p) : cur;
      return PARTS.filter((x) => x === p || cur.includes(x));
    });

  const typeCode = parts.map((p) => PART_CODE[p]).join(' & ');
  const required = parts.flatMap((p) => PART_PROPS[p].map((prop) => ({ part: p, prop })));
  const r = compositionResult(parts);

  return (
    <div className="tsit-mini">
      <Playground
        title="Teile zusammensetzen"
        task={
          <p>
            Jeder Teil bringt Pflicht-Eigenschaften mit. Passt <code>apiOrder</code> noch?
          </p>
        }
        onReset={() => setParts(START_PARTS)}
        controls={
          <fieldset className="pg-field tsit-field">
            <legend className="pg-field-head">Teile der Intersection</legend>
            <div className="pg-seg tsit-checks">
              {PARTS.map((p) => {
                const on = parts.includes(p);
                const locked = on && parts.length === 1;
                return (
                  <label key={p} className="pg-seg-opt">
                    <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(p)} aria-describedby={locked ? hintId : undefined} />
                    <span>
                      <code>{PART_CODE[p]}</code>
                    </span>
                  </label>
                );
              })}
            </div>
            <p id={hintId} className="sr-only">
              Mindestens ein Teil bleibt gewählt.
            </p>
          </fieldset>
        }
        previewLabel="Modell"
        preview={
          <div className="tsit-stack">
            <pre className="tsit-code" aria-label="Code" tabIndex={0}>
              <code>{`type OrderDetails =\n  ${typeCode};\n\nconst details: OrderDetails = apiOrder;`}</code>
            </pre>
            <div>
              <p className="tsit-small-head">Pflicht-Eigenschaften ({required.length})</p>
              <ul className="tsit-chips" aria-label={`Pflicht-Eigenschaften von OrderDetails: ${required.length}`}>
                {required.map(({ part, prop }) => {
                  const has = API_ORDER_PROPS.includes(prop);
                  return (
                    <li key={prop} className="tsit-chip" data-part={part} data-ok={has ? 'true' : 'false'}>
                      <span aria-hidden="true" className="tsit-mark">
                        {has ? '✓' : '✗'}
                      </span>
                      <code>{prop}</code>
                      <span className="sr-only">{has ? `, aus ${PART_CODE[part]}, in apiOrder vorhanden` : `, aus ${PART_CODE[part]}, fehlt in apiOrder`}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        }
        result={
          <div role="status" className="tsit-result">
            {r.ok ? (
              <>
                <p className="tsit-verdict" data-ok="true">
                  Kompiliert.
                </p>
                <p>
                  <code>apiOrder</code> hat alle {required.length} Pflicht-Eigenschaften.
                </p>
              </>
            ) : (
              <>
                <p className="tsit-verdict" data-ok="false">
                  <code className="tsit-err">
                    {r.code}: {r.lines.join(' ')}
                  </code>
                </p>
                <p>
                  <code>customer</code> fehlt. Mit jedem Teil passen weniger Werte.
                </p>
              </>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Gleicher Name, zwei Typen: Was ergibt der Schnitt?                                        */
/* ------------------------------------------------------------------------------------------ */

type ConflictCase = 'note' | 'paid' | 'wide' | 'subtotal' | 'createdAt' | 'refunded';
type Outcome = 'new' | 'narrow' | 'same' | 'propNever' | 'stuck' | 'allNever';

interface ConflictInfo {
  /** Teil hinter `OrderRecord &` */
  extra: string;
  prop: string;
  /** Typ der Eigenschaft in OrderRecord oder null */
  before: string | null;
  /** Was geschnitten wird */
  calc: string | null;
  /** Typ von Changed['prop'] (Quick Info) */
  propType: string;
  /** Ganzer Typ Changed */
  whole: string;
  outcome: Outcome;
  /** Echte Meldung (geprüft) */
  error: string | null;
  why: string;
}

const CONFLICTS: Record<ConflictCase, ConflictInfo> = {
  note: {
    extra: '{ note: string }',
    prop: 'note',
    before: null,
    calc: null,
    propType: 'string',
    whole: 'Order & Timestamps & { note: string; }',
    outcome: 'new',
    error: null,
    why: 'Neuer Name, kein Konflikt: Die Eigenschaft kommt dazu.',
  },
  paid: {
    extra: "{ status: 'paid' }",
    prop: 'status',
    before: 'OrderStatus',
    calc: 'OrderStatus & "paid"',
    propType: '"paid"',
    whole: 'Order & Timestamps & { status: "paid"; }',
    outcome: 'narrow',
    error: null,
    why: 'Nur "paid" liegt in beiden. Die Intersection engt ein.',
  },
  wide: {
    extra: '{ status: string }',
    prop: 'status',
    before: 'OrderStatus',
    calc: 'OrderStatus & string',
    propType: '"cancelled" | "open" | "paid" | "shipped"',
    whole: 'Order & Timestamps & { status: string; }',
    outcome: 'same',
    error: null,
    why: 'Jeder Status ist ein String. Der breitere Typ ändert nichts.',
  },
  subtotal: {
    extra: '{ subtotal: string }',
    prop: 'subtotal',
    before: 'number',
    calc: 'number & string',
    propType: 'never',
    whole: 'Order & Timestamps & { subtotal: string; }',
    outcome: 'propNever',
    error: "Beim Erzeugen mit subtotal: 2598 → TS2322: Type 'number' is not assignable to type 'never'.",
    why: 'Kein Wert ist Zahl und String. Nur die Eigenschaft wird never, kein Objekt passt mehr.',
  },
  createdAt: {
    extra: '{ createdAt: Date }',
    prop: 'createdAt',
    before: 'string',
    calc: 'string & Date',
    propType: 'string & Date',
    whole: 'Order & Timestamps & { createdAt: Date; }',
    outcome: 'stuck',
    error: "Beim Erzeugen mit createdAt: '2026-12-01' → TS2322: Type 'string' is not assignable to type 'string & Date'.",
    why: 'Primitiv mit Objekttyp bleibt stehen. Nicht never, aber praktisch unerfüllbar.',
  },
  refunded: {
    extra: "{ status: 'refunded' }",
    prop: 'status',
    before: 'OrderStatus',
    calc: 'OrderStatus & "refunded"',
    propType: 'never',
    whole: 'never',
    outcome: 'allNever',
    error:
      "changed.id → TS2339: Property 'id' does not exist on type 'never'. The intersection 'Changed' was reduced to 'never' because property 'status' has conflicting types in some constituents.",
    why: 'Literal-Eigenschaft ohne Schnittmenge: Seit 3.9 wird der ganze Typ never.',
  },
};

const OUTCOME_LABEL: Record<Outcome, string> = {
  new: 'neue Eigenschaft',
  narrow: 'eingeengt',
  same: 'unverändert',
  propNever: 'Eigenschaft never',
  stuck: 'unerfüllbar',
  allNever: 'ganzer Typ never',
};

const CONFLICT_OPTIONS = (Object.keys(CONFLICTS) as ConflictCase[]).map((id) => ({ value: id, label: CONFLICTS[id].extra }));

export function KonfliktPlayground() {
  const [id, setId] = useState<ConflictCase>('paid');
  const c = CONFLICTS[id];
  const bad = c.outcome === 'propNever' || c.outcome === 'stuck' || c.outcome === 'allNever';

  return (
    <div className="tsit-mini">
      <Playground
        title="Gleicher Name, zwei Typen"
        task={<p>Gleichnamige Eigenschaften werden geschnitten, nicht überschrieben.</p>}
        onReset={() => setId('paid')}
        controls={<Select label="Zweiter Teil" value={id} options={CONFLICT_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tsit-stack">
            <pre className="tsit-code" aria-label="Code" tabIndex={0}>
              <code>{`// OrderRecord = Order & Timestamps\ntype Changed = OrderRecord & ${c.extra};\ntype Prop = Changed['${c.prop}'];`}</code>
            </pre>
            <ol className="tsit-steps">
              <li>
                <span className="tsit-step-head">In OrderRecord:</span>{' '}
                {c.before ? (
                  <code>
                    {c.prop}: {c.before}
                  </code>
                ) : (
                  <span>
                    kein <code>{c.prop}</code>
                  </span>
                )}
              </li>
              <li>
                <span className="tsit-step-head">Schnitt:</span> {c.calc ? <code>{c.calc}</code> : <span>nichts zu schneiden</span>}
              </li>
              <li>
                <span className="tsit-step-head">Prop:</span> <code className="tsit-type">{c.propType}</code>
              </li>
              <li>
                <span className="tsit-step-head">Changed:</span> <code className="tsit-type">{c.whole}</code>
              </li>
            </ol>
          </div>
        }
        result={
          <div role="status" className="tsit-result">
            <p className="tsit-verdict" data-ok={bad ? 'false' : 'true'}>
              {OUTCOME_LABEL[c.outcome]}
            </p>
            <p>{c.why}</p>
            {c.error && <code className="tsit-err">{c.error}</code>}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
