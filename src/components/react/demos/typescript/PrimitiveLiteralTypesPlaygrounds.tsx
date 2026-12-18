'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-primitive-literal-types.css';

/*
 * Zwei kleine Demos für typescript/primitive-literal-types (Shop: Bestellstatus).
 * Hier läuft kein Compiler. Alle angezeigten Typen, Fehlermeldungen und JavaScript-Ausgaben sind
 * vorher mit dem echten Compiler erzeugt (tsc 7.0.2 und 6.0.3, strict, Dezember 2026):
 * - Typen per Quick Info (wie `// ^?`), Fehler per `tsc --noEmit`.
 * - JavaScript per `tsc --moduleDetection force` mit Standard-target. Die Zeile `export {};`, die
 *   tsc dabei anhängt, ist weggelassen (wie im TsPlayground). 7.0.2 und 6.0.3 erzeugen identischen Code.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wird der Typ breiter?                                                                     */
/* ------------------------------------------------------------------------------------------ */

type CaseId = 'const' | 'let' | 'obj' | 'arr' | 'ann' | 'asconst';
/** 0 = genau ein Wert ("open"), 1 = OrderStatus, 2 = string */
type Rung = 0 | 1 | 2;

interface WideningCase {
  label: string;
  code: string;
  /** Wovon der Typ angezeigt wird */
  subject: string;
  /** Typ laut Compiler (Quick Info) */
  type: string;
  /** Auf welcher Stufe landet der Wert, der an setStatus geht? */
  rung: Rung;
  ok: boolean;
  why: string;
}

const ERR_2345 = "Argument of type 'string' is not assignable to parameter of type 'OrderStatus'.";

const CASES: Record<CaseId, WideningCase> = {
  const: {
    label: "const status = 'open'",
    code: "const status = 'open';\nsetStatus(status);",
    subject: 'status',
    type: '"open"',
    rung: 0,
    ok: true,
    why: 'Eine const-Variable bekommt nie einen anderen Wert. TypeScript behält deshalb den genauen Wert als Typ.',
  },
  let: {
    label: "let status = 'open'",
    code: "let status = 'open';\nsetStatus(status);",
    subject: 'status',
    type: 'string',
    rung: 2,
    ok: false,
    why: 'let darf später jeden anderen String bekommen. Darum macht TypeScript den Typ breiter: aus "open" wird string.',
  },
  obj: {
    label: "const order = { status: 'open' }",
    code: "const order = { status: 'open' };\nsetStatus(order.status);",
    subject: 'order.status',
    type: 'string',
    rung: 2,
    ok: false,
    why: 'Die Variable ist const, die Eigenschaft aber nicht: order.status = "refunded" wäre erlaubt. Eigenschaften werden breiter.',
  },
  arr: {
    label: "const statuses = ['open', 'paid']",
    code: "const statuses = ['open', 'paid'];\nsetStatus(statuses[0]);",
    subject: 'statuses',
    type: 'string[]',
    rung: 2,
    ok: false,
    why: 'Ein Array kann sich ändern (push, Zuweisung an statuses[0]). Jedes Element wird string.',
  },
  ann: {
    label: "let status: OrderStatus = 'open'",
    code: "let status: OrderStatus = 'open';\nsetStatus(status);",
    subject: 'status',
    type: 'OrderStatus',
    rung: 1,
    ok: true,
    why: 'Mit der Annotation legst du den Typ selbst fest. Die Variable darf sich ändern, aber nur zu einem der vier Werte.',
  },
  asconst: {
    label: "const order = { status: 'open' } as const",
    code: "const order = { status: 'open' } as const;\nsetStatus(order.status);",
    subject: 'order.status',
    type: '"open"',
    rung: 0,
    ok: true,
    why: 'as const verbietet das Breiterwerden. Die Eigenschaft wird readonly und behält den Typ "open".',
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));

const RUNGS: { name: string; desc: string }[] = [
  { name: '"open"', desc: 'genau 1 Wert' },
  { name: 'OrderStatus', desc: '4 Werte' },
  { name: 'string', desc: 'jeder String' },
];

function Sets({ rung }: { rung: Rung }) {
  // Verschachtelte Mengen: string ⊃ OrderStatus ⊃ "open". Markiert ist die Menge, in der der Typ landet.
  const box = (r: Rung, inner?: ReactNode) => (
    <div className="tspl-set" data-level={r} data-active={rung === r ? 'true' : undefined}>
      <p className="tspl-set-head">
        <code>{RUNGS[r].name}</code>
        <span className="tspl-set-desc">{RUNGS[r].desc}</span>
        {rung === r && <span className="tspl-set-here">Typ hier</span>}
      </p>
      {inner}
    </div>
  );
  return (
    <div className="tspl-sets" aria-label={`Typ liegt in der Menge ${RUNGS[rung].name} (${RUNGS[rung].desc})`} role="img">
      {box(2, box(1, box(0)))}
    </div>
  );
}

export function LiteralBreitePlayground() {
  const [id, setId] = useState<CaseId>('const');
  const c = CASES[id];
  return (
    <div className="tspl-mini">
      <Playground
        title="Wird der Typ breiter?"
        task={
          <p>
            <code>setStatus(s: OrderStatus)</code> nimmt nur die vier Status an. Welche Deklaration passt?
          </p>
        }
        onReset={() => setId('const')}
        controls={<Select label="Deklaration" value={id} options={CASE_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tspl-stack">
            <pre className="tspl-code" aria-label="Code" tabIndex={0}>
              <code>{c.code}</code>
            </pre>
            <p className="tspl-type">
              <span className="tspl-soft">Typ von</span> <code>{c.subject}</code>: <code className="tspl-type-val">{c.type}</code>
            </p>
            <Sets rung={c.rung} />
          </div>
        }
        result={
          <div role="status" className="tspl-result">
            <p className="tspl-verdict" data-ok={c.ok ? 'true' : 'false'}>
              {c.ok ? 'setStatus(…) kompiliert.' : <code className="tspl-err">TS2345: {ERR_2345}</code>}
            </p>
            <p>{c.why}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Enum, Union oder Objekt: was bleibt zur Laufzeit?                                         */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'enum' | 'const-enum' | 'union' | 'object';
type View = 'ts' | 'js';

interface VariantInfo {
  ts: string;
  /** Echte Ausgabe von tsc (ohne `export {};`) */
  js: string;
  runtime: string;
  literal: { ok: boolean; text: string };
  erasable: { ok: boolean; text: string };
}

const VARIANTS: Record<Variant, VariantInfo> = {
  enum: {
    ts: `enum OrderStatus {
  Open = 'open',
  Paid = 'paid',
  Shipped = 'shipped',
  Cancelled = 'cancelled',
}

let status: OrderStatus = OrderStatus.Paid;`,
    js: `var OrderStatus;
(function (OrderStatus) {
    OrderStatus["Open"] = "open";
    OrderStatus["Paid"] = "paid";
    OrderStatus["Shipped"] = "shipped";
    OrderStatus["Cancelled"] = "cancelled";
})(OrderStatus || (OrderStatus = {}));
let status = OrderStatus.Paid;`,
    runtime: 'Objekt im Bundle, gebaut von einer Funktion',
    literal: { ok: false, text: 'nein (TS2322)' },
    erasable: { ok: false, text: 'nein (TS1294)' },
  },
  'const-enum': {
    ts: `const enum OrderStatus {
  Open = 'open',
  Paid = 'paid',
  Shipped = 'shipped',
  Cancelled = 'cancelled',
}

let status: OrderStatus = OrderStatus.Paid;`,
    js: `let status = "paid" /* OrderStatus.Paid */;`,
    runtime: 'kein Objekt, Wert eingesetzt (mit isolatedModules wie enum)',
    literal: { ok: false, text: 'nein (TS2322)' },
    erasable: { ok: false, text: 'nein (TS1294)' },
  },
  union: {
    ts: `type OrderStatus = 'open' | 'paid' | 'shipped' | 'cancelled';

let status: OrderStatus = 'paid';`,
    js: `let status = 'paid';`,
    runtime: 'nichts, also auch keine Werteliste fürs Dropdown',
    literal: { ok: true, text: 'ja' },
    erasable: { ok: true, text: 'ja' },
  },
  object: {
    ts: `const OrderStatus = {
  Open: 'open',
  Paid: 'paid',
  Shipped: 'shipped',
  Cancelled: 'cancelled',
} as const;
type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

let status: OrderStatus = OrderStatus.Paid;`,
    js: `const OrderStatus = {
    Open: 'open',
    Paid: 'paid',
    Shipped: 'shipped',
    Cancelled: 'cancelled',
};
let status = OrderStatus.Paid;`,
    runtime: 'das Objekt wie geschrieben, Werte per Object.values',
    literal: { ok: true, text: 'ja' },
    erasable: { ok: true, text: 'ja' },
  },
};

const VARIANT_OPTIONS: { value: Variant; label: string }[] = [
  { value: 'enum', label: 'enum' },
  { value: 'const-enum', label: 'const enum' },
  { value: 'union', label: 'Union' },
  { value: 'object', label: 'as const' },
];
const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: 'ts', label: 'TypeScript' },
  { value: 'js', label: 'JavaScript' },
];

const MAX_JS = Math.max(...Object.values(VARIANTS).map((v) => v.js.length));

export function EnumAlternativenPlayground() {
  const [variant, setVariant] = useState<Variant>('enum');
  const [view, setView] = useState<View>('js');
  const v = VARIANTS[variant];
  const size = v.js.length;
  return (
    <div className="tspl-mini">
      <Playground
        title="Was bleibt im JavaScript?"
        task={<p>Was erzeugt tsc aus jeder Variante?</p>}
        onReset={() => {
          setVariant('enum');
          setView('js');
        }}
        controls={<Segmented label="Variante" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />}
        previewLabel={view === 'ts' ? 'TypeScript' : 'JavaScript'}
        preview={
          <div className="tspl-stack">
            <div className="tspl-viewbar">
              <div className="tspl-tabs" role="group" aria-label="Ansicht">
                {VIEW_OPTIONS.map((o) => (
                  <button key={o.value} type="button" className="tspl-tab" aria-pressed={view === o.value} onClick={() => setView(o.value)}>
                    {o.label}
                  </button>
                ))}
              </div>
              <span className="tspl-size-num">{size} Zeichen JS</span>
            </div>
            <pre className="tspl-code tspl-code-fixed" aria-label={view === 'ts' ? 'TypeScript-Quelltext' : 'Erzeugtes JavaScript'} tabIndex={0}>
              <code>{view === 'ts' ? v.ts : v.js}</code>
            </pre>
            <span className="tspl-bar" aria-hidden="true">
              <span style={{ inlineSize: `${Math.max(4, (size / MAX_JS) * 100)}%` }} />
            </span>
          </div>
        }
        result={
          <div role="status" className="tspl-result">
            <dl className="tspl-facts">
              <div>
                <dt>Laufzeit:</dt>
                <dd>{v.runtime}</dd>
              </div>
              <div>
                <dt>
                  <code>&apos;paid&apos;</code> zuweisbar:
                </dt>
                <dd data-ok={v.literal.ok ? 'true' : 'false'}>{v.literal.text}</dd>
              </div>
              <div>
                <dt>Nur Typen entfernen:</dt>
                <dd data-ok={v.erasable.ok ? 'true' : 'false'}>{v.erasable.text}</dd>
              </div>
            </dl>
          </div>
        }
        note={
          <>
            Echte Ausgabe von tsc 7.1 (ohne Modulzeile), unminifiziert.
          </>
        }
      />
    </div>
  );
}
