'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-compiler-inferenz.css';

/*
 * Zwei kleine Modelle für typescript/compiler-inferenz. Hier läuft kein Compiler.
 * Jeder angezeigte Typ, jede Fehlermeldung und jede JavaScript-Ausgabe wurde geprüft:
 * mit Twoslash (TypeScript 6.0.3, strict) und mit `tsc` 7.0.2 (strict), Dezember 2026.
 * 1. Was leitet TypeScript ab? Wert wählen, const oder let, Typ und Begründung.
 * 2. Vom Quelltext zur JavaScript-Datei: Parsen, Binden, Prüfen, Ausgeben, mit noEmitOnError.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was leitet TypeScript ab?                                                                */
/* ------------------------------------------------------------------------------------------ */

type Kw = 'const' | 'let';
type CaseId = 'shipping' | 'status' | 'order' | 'prices' | 'mixed' | 'lineTotal' | 'coupon';

interface InfCase {
  label: string;
  name: string;
  init: string;
  /** Typ wie im Editor (Hover), je Schlüsselwort */
  type: Record<Kw, string>;
  why: Record<Kw, string>;
}

const CASES: Record<CaseId, InfCase> = {
  shipping: {
    label: 'Zahl: 490',
    name: 'shipping',
    init: '490',
    type: { const: '490', let: 'number' },
    why: {
      const: 'Eine Konstante bekommt nie einen anderen Wert. TypeScript behält deshalb den Literal-Typ 490.',
      let: 'Bei let darf später ein anderer Betrag kommen. TypeScript erweitert den Literal-Typ zu number (Widening).',
    },
  },
  status: {
    label: "String: 'open'",
    name: 'status',
    init: "'open'",
    type: { const: '"open"', let: 'string' },
    why: {
      const: 'Wie bei der Zahl: Der Wert kann sich nicht ändern, also bleibt der Literal-Typ "open".',
      let: 'Die Variable darf später jeden String bekommen. Der Literal-Typ wird zu string erweitert.',
    },
  },
  order: {
    label: 'Objekt mit status',
    name: 'order',
    init: "{ id: 1, status: 'open' }",
    type: { const: '{ id: number; status: string; }', let: '{ id: number; status: string; }' },
    why: {
      const:
        "const schützt nur die Variable, nicht die Eigenschaften: order.status = 'paid' bleibt erlaubt. Darum wird auch hier jede Eigenschaft erweitert.",
      let: 'Gleiches Ergebnis wie bei const. Eigenschaften eines Objektliterals werden immer erweitert, egal wie die Variable deklariert ist.',
    },
  },
  prices: {
    label: 'Array: [1250, null]',
    name: 'prices',
    init: '[1250, null]',
    type: { const: '(number | null)[]', let: '(number | null)[]' },
    why: {
      const:
        'Best Common Type: Aus den Elementen number und null wird der Elementtyp number | null. Arrays bleiben veränderbar, darum kein Literal-Typ.',
      let: 'Wie bei const. Ein Array darf später andere Elemente bekommen, der Elementtyp wird erweitert.',
    },
  },
  mixed: {
    label: "Array: [1250, '19,90']",
    name: 'mixed',
    init: "[1250, '19,90']",
    type: { const: '(string | number)[]', let: '(string | number)[]' },
    why: {
      const:
        'Kein Elementtyp passt für alle Werte, also wird es die Union string | number. Ein Preis als String ist oft ein Fehler aus einem Formularfeld.',
      let: 'Wie bei const. Die Reihenfolge in der Anzeige (string zuerst) hat keine Bedeutung.',
    },
  },
  lineTotal: {
    label: 'Pfeilfunktion',
    name: 'lineTotal',
    init: '(price: number, quantity: number) => price * quantity',
    type: {
      const: '(price: number, quantity: number) => number',
      let: '(price: number, quantity: number) => number',
    },
    why: {
      const: 'Die Parameter sind annotiert. Den Rückgabetyp leitet TypeScript aus price * quantity ab: number.',
      let: 'Gleicher Typ. Bei Funktionen ändert let nur, dass die Variable später eine andere Funktion bekommen darf.',
    },
  },
  coupon: {
    label: 'null',
    name: 'coupon',
    init: 'null',
    type: { const: 'null', let: 'any' },
    why: {
      const: 'Eine Konstante, die immer null ist: Typ null. Das ist fast nie gemeint.',
      let: "Der Startwert null sagt nichts über spätere Werte. Der Editor zeigt any (TypeScript verfolgt die späteren Zuweisungen). Besser: let coupon: string | null = null.",
    },
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));
const KW_OPTIONS = [
  { value: 'const' as const, label: 'const' },
  { value: 'let' as const, label: 'let' },
];

export function InferenzPlayground() {
  const [id, setId] = useState<CaseId>('shipping');
  const [kw, setKw] = useState<Kw>('const');
  const c = CASES[id];
  const changes = c.type.const !== c.type.let;

  return (
    <div className="tsci-mini">
      <Playground
        title="Was leitet TypeScript ab?"
        task={<p>Wähl einen Wert und schalte zwischen const und let.</p>}
        onReset={() => {
          setId('shipping');
          setKw('const');
        }}
        controls={
          <div className="tsci-ctl">
            <Select label="Startwert" value={id} options={CASE_OPTIONS} onChange={setId} />
            <Segmented label="Schlüsselwort" value={kw} options={KW_OPTIONS} onChange={setKw} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsci-inf">
            <pre className="tsci-code" aria-label="Deklaration">
              <code>
                <span className="tsci-kw">{kw}</span> {c.name} = {c.init};
              </code>
            </pre>
            <p className="tsci-type">
              <span className="tsci-type-label">Typ im Editor</span>
              <code>
                {kw} {c.name}: {c.type[kw]}
              </code>
            </p>
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong>
                {c.type[kw]}
                {changes ? ' (const und let unterscheiden sich)' : ' (gleich bei const und let)'}.
              </strong>{' '}
              {c.why[kw]}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft (TypeScript 6.0 und 7.0, strict).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Vom Quelltext zur JavaScript-Datei                                                       */
/* ------------------------------------------------------------------------------------------ */

type Phase = 'parse' | 'bind' | 'check' | 'emit';

const SOURCE = [
  'interface CartItem { price: number; quantity: number }',
  "const shipping: number = '490';",
  'export function lineTotal(item: CartItem) {',
  '  return item.price * item.quantity;',
  '}',
];

/** Welche Quelltextzeilen die Phase hervorhebt (1-basiert) */
const MARK: Record<Phase, number[]> = {
  parse: [1, 2, 3, 4, 5],
  bind: [1, 2, 3],
  check: [2, 3, 4],
  emit: [2, 3, 4, 5],
};

const PHASES = [
  { value: 'parse' as const, label: 'Parsen' },
  { value: 'bind' as const, label: 'Binden' },
  { value: 'check' as const, label: 'Prüfen' },
  { value: 'emit' as const, label: 'Ausgeben' },
];

const AST = `SourceFile
├─ InterfaceDeclaration CartItem
├─ VariableStatement
│  └─ VariableDeclaration shipping
│     ├─ NumberKeyword
│     └─ StringLiteral '490'
└─ FunctionDeclaration lineTotal
   ├─ Parameter item: TypeReference
   └─ Block > ReturnStatement`;

const SYMBOLS: { name: string; kind: string; space: string }[] = [
  { name: 'CartItem', kind: 'Interface', space: 'Typ' },
  { name: 'shipping', kind: 'Variable', space: 'Wert' },
  { name: 'lineTotal', kind: 'Funktion', space: 'Wert' },
  { name: 'item', kind: 'Parameter', space: 'Wert' },
];

const JS = `const shipping = '490';
export function lineTotal(item) {
    return item.price * item.quantity;
}`;

const ERROR = "cart.ts(2,7): error TS2322: Type 'string' is not assignable to type 'number'.";

export function CompilerPipelinePlayground() {
  const [phase, setPhase] = useState<Phase>('parse');
  const [noEmitOnError, setNoEmitOnError] = useState(false);
  const marked = MARK[phase];

  let output: ReactNode;
  let text: string;
  if (phase === 'parse') {
    text = 'Scanner und Parser bauen aus dem Text einen Syntaxbaum (AST). Sie prüfen nur die Form, nicht die Typen.';
    output = (
      <pre className="tsci-out" aria-label="Syntaxbaum, vereinfacht">
        {AST}
      </pre>
    );
  } else if (phase === 'bind') {
    text = 'Der Binder legt für jeden Namen ein Symbol an: Typ oder Wert, und wo der Name gilt. Typen berechnet er noch nicht.';
    output = (
      <table className="tsci-table">
        <caption className="sr-only">Symbole nach dem Binden</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Art</th>
            <th scope="col">Typ/Wert</th>
          </tr>
        </thead>
        <tbody>
          {SYMBOLS.map((s) => (
            <tr key={s.name}>
              <td>
                <code>{s.name}</code>
              </td>
              <td>{s.kind}</td>
              <td>{s.space}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  } else if (phase === 'check') {
    text = 'Der Checker berechnet Typen, auch abgeleitete, und meldet den Fehler in Zeile 2. Eine Datei schreibt er nicht.';
    output = (
      <div className="tsci-check">
        <pre className="tsci-out" aria-label="Typen">
          {'shipping: number   (annotiert)\nlineTotal: (item: CartItem) => number\n                   (abgeleitet)'}
        </pre>
        <p className="tsci-err">{ERROR}</p>
      </div>
    );
  } else {
    text = noEmitOnError
      ? 'Mit noEmitOnError schreibt tsc bei Fehlern keine Datei und endet mit Code 1.'
      : 'Fehler gemeldet, cart.js trotzdem geschrieben (Standard). Interface und Annotationen sind weg. tsc endet mit Code 2.';
    output = (
      <div className="tsci-check">
        <Toggle label="noEmitOnError" checked={noEmitOnError} onChange={setNoEmitOnError} />
        {noEmitOnError ? (
          <p className="tsci-none">Keine cart.js geschrieben.</p>
        ) : (
          <pre className="tsci-out" aria-label="cart.js">
            {JS}
          </pre>
        )}
      </div>
    );
  }

  return (
    <div className="tsci-mini">
      <Playground
        title="Die Phasen von tsc"
        task={<p>Geh die vier Phasen durch.</p>}
        onReset={() => {
          setPhase('parse');
          setNoEmitOnError(false);
        }}
        controls={
          <div className="tsci-ctl">
            <Segmented label="Phase" value={phase} options={PHASES} onChange={setPhase} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsci-split">
            <div className="tsci-pane">
              <p className="tsci-pane-head">cart.ts</p>
              <pre className="tsci-src" aria-label="Quelltext cart.ts">
                {SOURCE.map((l, i) => {
                  const on = marked.includes(i + 1);
                  return (
                    <span key={i} className="tsci-line" data-on={on || undefined}>
                      <span className="tsci-ln" aria-hidden="true">
                        {i + 1}
                      </span>
                      {l}
                      {'\n'}
                    </span>
                  );
                })}
              </pre>
            </div>
            <div className="tsci-pane">
              <p className="tsci-pane-head">Ergebnis: {PHASES.find((p) => p.value === phase)!.label}</p>
              {output}
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{text}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft (tsc 7.0.2, strict).</>}
      />
    </div>
  );
}
