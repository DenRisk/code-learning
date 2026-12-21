'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-hoisting-tdz.css';

/*
 * Demo für javascript/hoisting-tdz: „Was passiert vor der Deklaration?“
 * Sechs fest vorgegebene Codeabschnitte, keine Eingaben der Besucher, nichts wird ausgeführt.
 * Die Ergebnisse (Wert oder Fehlertyp der ersten Zeile) wurden mit Node.js 24 geprüft: Jeder Code
 * wurde als klassisches Skript ausgeführt, verglichen mit `result` unten. Angezeigt wird nur der
 * Fehlertyp, weil der Text der Fehlermeldung je nach Browser anders lautet.
 * Nicht live berechnet, weil Build-Werkzeuge (Transpiler, Minifier) Code vor der Deklaration
 * umschreiben dürfen und das Ergebnis dann nicht mehr dem gezeigten Code entspräche.
 */

type CaseId = 'var' | 'let' | 'const' | 'fnDecl' | 'fnExpr' | 'class';

interface HoistCase {
  label: string;
  code: string;
  /** Zustand der Bindung, nachdem der Scope angelegt wurde */
  binding: string;
  /** Wert, den Zeile 1 ausgibt, oder der Fehlertyp */
  result: { kind: 'value'; text: string } | { kind: 'error'; name: 'ReferenceError' | 'TypeError' };
  why: string;
}

const CASES: Record<CaseId, HoistCase> = {
  var: {
    label: 'var',
    code: `console.log(discount);\nvar discount = 10;`,
    binding: 'undefined',
    result: { kind: 'value', text: 'undefined' },
    why: 'Die var-Bindung wurde vorab mit undefined belegt. Die 10 kommt erst, wenn Zeile 2 läuft.',
  },
  let: {
    label: 'let',
    code: `console.log(currency);\nlet currency = 'EUR';`,
    binding: 'nicht initialisiert',
    result: { kind: 'error', name: 'ReferenceError' },
    why: 'currency existiert schon, ist aber bis Zeile 2 nicht initialisiert. Zugriff in der TDZ wirft.',
  },
  const: {
    label: 'const',
    code: `console.log(shipping);\nconst shipping = 499;`,
    binding: 'nicht initialisiert',
    result: { kind: 'error', name: 'ReferenceError' },
    why: 'Wie bei let: Die Bindung existiert, hat aber bis zu ihrer Zeile keinen Wert.',
  },
  fnDecl: {
    label: 'function',
    code: `console.log(formatPrice(4999));\nfunction formatPrice(cents) {\n  return \`\${(cents / 100).toFixed(2)} €\`;\n}`,
    binding: 'ƒ formatPrice',
    result: { kind: 'value', text: '49.99 €' },
    why: 'Eine Function Declaration ist schon vor Zeile 1 mit der fertigen Funktion belegt.',
  },
  fnExpr: {
    label: 'Expression',
    code: `console.log(formatPrice(4999));\nvar formatPrice = function (cents) {\n  return \`\${(cents / 100).toFixed(2)} €\`;\n};`,
    binding: 'undefined',
    result: { kind: 'error', name: 'TypeError' },
    why: 'Nur die var-Bindung ist da, mit undefined. undefined lässt sich nicht aufrufen: TypeError.',
  },
  class: {
    label: 'class',
    code: `console.log(new Cart());\nclass Cart {\n  items = [];\n}`,
    binding: 'nicht initialisiert',
    result: { kind: 'error', name: 'ReferenceError' },
    why: 'Klassen verhalten sich wie let: Die Bindung existiert, ist vor ihrer Zeile aber in der TDZ.',
  },
};

const OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));

export function VorDeklarationPlayground() {
  const [id, setId] = useState<CaseId>('var');
  const c = CASES[id];
  const isError = c.result.kind === 'error';
  const shown = c.result.kind === 'error' ? `Uncaught ${c.result.name}` : c.result.text;
  return (
    <div className="jsht-mini">
      <Playground
        title="Was passiert vor der Deklaration?"
        task={<p>Zeile 1 benutzt den Namen, bevor seine Deklaration kommt.</p>}
        onReset={() => setId('var')}
        controls={<Segmented label="Deklaration" value={id} options={OPTIONS} onChange={setId} />}
        previewLabel="Code"
        preview={
          <div className="jsht-panel">
            <pre className="jsht-code" tabIndex={0} aria-label={`Code für ${c.label}`}>
              <code>{c.code}</code>
            </pre>
            <dl className="jsht-facts">
              <div>
                <dt>Bindung vor Zeile 1</dt>
                <dd data-state={c.binding === 'nicht initialisiert' ? 'tdz' : 'ok'}>{c.binding}</dd>
              </div>
              <div>
                <dt>Konsole nach Zeile 1</dt>
                <dd data-state={isError ? 'error' : 'ok'}>
                  <code>{shown}</code>
                </dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div className="jsht-result" role="status">
            <p>
              <span className="sr-only">
                {c.label}: {isError ? `Zeile 1 wirft ${shown.replace('Uncaught ', '')}.` : `Zeile 1 gibt ${shown} aus.`}{' '}
              </span>
              {c.why}
            </p>
          </div>
        }
        note={<>Ergebnisse mit Node.js geprüft. Angezeigt wird nur der Fehlertyp, die Meldung lautet je nach Browser anders.</>}
      />
    </div>
  );
}
