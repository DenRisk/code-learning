'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-fehler-debugging.css';

/*
 * Zwei kleine Modelle für typescript/fehler-debugging. Hier läuft kein Compiler.
 * Alle Meldungen und Ergebnisse wurden vorab mit tsc 7.1.2 erzeugt (Dezember 2026),
 * tsc 6.0.3 meldet dieselben Texte und Codes.
 * 1. Eine lange Fehlermeldung von unten lesen (TS2345 mit Kette).
 * 2. Welcher Fix? Drei Fehler, je drei Reparaturen mit Compiler- und Laufzeitergebnis.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Die Kette von unten lesen                                                                */
/* ------------------------------------------------------------------------------------------ */

/** Wörtlich von tsc 7.1.2 für saveCart(draft), Einrückung als Ebene */
const CHAIN = [
  "Argument of type 'CartDraft' is not assignable to parameter of type 'Cart'.",
  "Types of property 'items' are incompatible.",
  "Type 'CartItemDraft[]' is not assignable to type 'CartItem[]'.",
  "Type 'CartItemDraft' is not assignable to type 'CartItem'.",
  "Types of property 'quantity' are incompatible.",
  "Type 'string' is not assignable to type 'number'.",
];

/** Schritt 0 = unterste Zeile. text: Erklärung, path: bis hierhin gefundener Pfad */
const STEPS = [
  { text: 'Ganz unten steht die Ursache: ein string, wo eine number verlangt ist.', path: 'string statt number' },
  { text: 'Wo? In der Eigenschaft quantity.', path: '.quantity' },
  { text: 'In welchem Objekt? Ein CartItemDraft soll ein CartItem sein.', path: 'CartItem.quantity' },
  { text: 'Diese Objekte stecken in Arrays.', path: '[i].quantity' },
  { text: 'Die Arrays hängen an der Eigenschaft items.', path: '.items[i].quantity' },
  { text: 'Oben der Aufruf: draft passt nicht zu Cart. Jetzt weißt du, warum.', path: 'draft.items[i].quantity' },
];

export function FehlerKettePlayground() {
  const [step, setStep] = useState(0);
  const active = CHAIN.length - 1 - step;
  const current = STEPS[step];

  return (
    <div className="tsfd-mini">
      <Playground
        title="Eine Meldung von unten lesen"
        task={<p>saveCart(draft) meldet TS2345. Lies Zeile für Zeile nach oben.</p>}
        onReset={() => setStep(0)}
        controls={
          <div className="tsfd-steps">
            <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
              Zeile tiefer
            </button>
            <span className="tsfd-count" aria-hidden="true">
              {step + 1}/{CHAIN.length}
            </span>
            <button type="button" className="btn btn-ghost" disabled={step === CHAIN.length - 1} onClick={() => setStep(step + 1)}>
              Zeile höher
            </button>
          </div>
        }
        previewLabel="Meldung"
        preview={
          <ol className="tsfd-chain" aria-label="Fehlermeldung TS2345, sechs Zeilen">
            {CHAIN.map((line, i) => (
              <li key={line} data-active={i === active ? 'true' : undefined} style={{ paddingLeft: `${6 + i * 7}px` }}>
                <code>{line}</code>
                {i === active && <span className="sr-only"> (aktuelle Zeile)</span>}
              </li>
            ))}
          </ol>
        }
        result={
          <div role="status">
            <p>
              Zeile {active + 1}: {current.text}
            </p>
            <p className="tsfd-path">
              Pfad: <code>{current.path}</code>
            </p>
          </div>
        }
        note={<>Meldung wörtlich von tsc 7.1.2 (6.0.3 gleich).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welcher Fix?                                                                             */
/* ------------------------------------------------------------------------------------------ */

type ErrorId = 'ts2345' | 'ts18048' | 'ts2339';
type Verdict = 'good' | 'warn' | 'bad';
interface Fix {
  label: string;
  code: string;
  compiler: string;
  runtime: string;
  verdict: Verdict;
}

const ERRORS = [
  { value: 'ts2345' as const, label: 'TS2345' },
  { value: 'ts18048' as const, label: 'TS18048' },
  { value: 'ts2339' as const, label: 'TS2339' },
];

/** Alle Compiler-Ergebnisse mit tsc 7.1.2 und 6.0.3 geprüft, Laufzeit mit Node */
const FIXES: Record<ErrorId, Fix[]> = {
  ts2345: [
    {
      label: 'as unknown as',
      code: 'saveCart(draft as unknown as Cart);',
      compiler: 'Kein Fehler.',
      runtime: "quantity bleibt '2', und '2' + 1 ergibt '21'.",
      verdict: 'bad',
    },
    {
      label: 'umwandeln',
      code: 'saveCart(toCart(draft));\n// toCart: quantity: Number(item.quantity)',
      compiler: 'Kein Fehler.',
      runtime: 'quantity ist die Zahl 2.',
      verdict: 'good',
    },
    {
      label: 'Typ erweitern',
      code: 'interface CartItem {\n  productId: number; quantity: number | string;\n}',
      compiler: 'Hier still, aber item.quantity * price meldet TS2362.',
      runtime: 'Jede Rechnung muss jetzt string prüfen.',
      verdict: 'bad',
    },
  ],
  ts18048: [
    {
      label: '!',
      code: 'const product = products.find((p) => p.id === id);\nreturn product!.price;',
      compiler: 'Kein Fehler.',
      runtime: "Fehlt das Produkt: TypeError, reading 'price'.",
      verdict: 'bad',
    },
    {
      label: 'if prüfen',
      code: 'const product = products.find((p) => p.id === id);\nif (!product) return undefined;\nreturn product.price;',
      compiler: 'Kein Fehler.',
      runtime: 'Fehlt das Produkt: Rückgabe undefined, der Aufrufer entscheidet.',
      verdict: 'good',
    },
    {
      label: '?. und ??',
      code: 'const product = products.find((p) => p.id === id);\nreturn product?.price ?? 0;',
      compiler: 'Kein Fehler.',
      runtime: 'Fehlt das Produkt: Preis 0. Ist gratis fachlich richtig?',
      verdict: 'warn',
    },
  ],
  ts2339: [
    {
      label: 'as any',
      code: 'const url = (result as any).receiptUrl;',
      compiler: 'Kein Fehler.',
      runtime: "Bei status 'failed': url ist undefined.",
      verdict: 'bad',
    },
    {
      label: 'status prüfen',
      code: "if (result.status === 'paid') {\n  showReceipt(result.receiptUrl);\n}",
      compiler: 'Kein Fehler, im if ist result der paid-Fall.',
      runtime: 'Nur bezahlte Zahlungen zeigen einen Beleg.',
      verdict: 'good',
    },
    {
      label: '@ts-expect-error',
      code: '// @ts-expect-error\nconst url = result.receiptUrl;',
      compiler: 'Kein Fehler.',
      runtime: "Bei status 'failed': url ist undefined.",
      verdict: 'bad',
    },
  ],
};

const VERDICT_TEXT: Record<Verdict, string> = {
  good: 'Behoben.',
  warn: 'Behoben, wenn der Ersatzwert stimmt.',
  bad: 'Nur zugedeckt.',
};

export function FixWahlPlayground() {
  const [error, setError] = useState<ErrorId>('ts2345');
  const [fixIndex, setFixIndex] = useState('0');
  const fixes = FIXES[error];
  const fix = fixes[Number(fixIndex)];

  return (
    <div className="tsfd-mini">
      <Playground
        title="Welcher Fix behebt die Ursache?"
        task={<p>Wähl einen Fehler und eine Reparatur.</p>}
        onReset={() => {
          setError('ts2345');
          setFixIndex('0');
        }}
        controls={
          <div className="tsfd-ctl">
            <Segmented
              label="Fehler"
              value={error}
              options={ERRORS}
              onChange={(next) => {
                setError(next);
                setFixIndex('0');
              }}
            />
            <Segmented label="Fix" value={fixIndex} options={fixes.map((f, i) => ({ value: String(i), label: f.label }))} onChange={setFixIndex} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="tsfd-pre" aria-label="Code mit Fix">
            <code>{fix.code}</code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsfd-res" data-state={fix.verdict}>
              <strong>{VERDICT_TEXT[fix.verdict]}</strong> Compiler: {fix.compiler} Laufzeit: {fix.runtime}
            </p>
          </div>
        }
        note={<>Modell: Compiler-Ergebnisse von tsc 7.1.2, vorab erzeugt.</>}
      />
    </div>
  );
}
