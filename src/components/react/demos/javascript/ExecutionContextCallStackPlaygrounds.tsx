'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-execution-context-call-stack.css';

/*
 * Demo für javascript/execution-context-call-stack: Scope oder Execution Context?
 * Zwei fest vorgegebene Aufrufwege für dieselbe Funktion formatPrice. Der Call Stack hängt davon ab,
 * WER aufruft; die Scope Chain hängt davon ab, WO formatPrice im Code steht.
 * Die Ausgabe (im Ergebnis) rechnet echtes JavaScript mit denselben Funktionen wie im angezeigten Code aus.
 * Besucher wählen nur zwischen zwei Varianten, es wird keine Eingabe ausgeführt.
 */

// Genau der angezeigte Code, als echte Funktionen
const currency = 'EUR';
function formatPrice(cents: number) {
  return `${cents / 100} ${currency}`;
}
function renderCart() {
  // Verdeckt currency nur in renderCart. formatPrice sieht diese Variable nicht.
  const currency = 'USD';
  return formatPrice(4999);
}

type Caller = 'renderCart' | 'global';

const CALLERS = [
  { value: 'renderCart' as const, label: 'renderCart()' },
  { value: 'global' as const, label: 'direkt' },
];

const CALL_LINE: Record<Caller, string> = {
  renderCart: 'console.log(renderCart());',
  global: 'console.log(formatPrice(4999));',
};

const STACK: Record<Caller, string[]> = {
  renderCart: ['formatPrice()', 'renderCart()', 'global'],
  global: ['formatPrice()', 'global'],
};

const EXPLAIN: Record<Caller, string> = {
  renderCart: 'renderCart liegt auf dem Stack, aber nicht in der Scope Chain.',
  global: 'Kürzerer Stack, gleiche Scope Chain.',
};

const CODE_TOP = `const currency = 'EUR';
function formatPrice(cents) {
  return \`\${cents / 100} \${currency}\`;
}
function renderCart() {
  const currency = 'USD';
  return formatPrice(4999);
}
`;

export function ScopeOderStackPlayground() {
  const [caller, setCaller] = useState<Caller>('renderCart');
  const output = caller === 'renderCart' ? renderCart() : formatPrice(4999);
  const stack = STACK[caller];

  return (
    <div className="jsec-mini">
      <Playground
        title="Wer ruft, wo steht es?"
        task={null}
        onReset={() => setCaller('renderCart')}
        controls={<Segmented label="Aufruf von" value={caller} options={CALLERS} onChange={setCaller} />}
        previewLabel="Während formatPrice läuft"
        preview={
          <div className="jsec-stage">
            <pre className="jsec-code" aria-label="Code" tabIndex={0}>
              <code>
                {CODE_TOP}
                <mark className="jsec-line">{CALL_LINE[caller]}</mark>
              </code>
            </pre>
            <div className="jsec-cols">
              <section aria-label="Call Stack, oberster Aufruf zuerst">
                <h4 className="jsec-h">Call Stack</h4>
                <ol className="jsec-list">
                  {stack.map((f, i) => (
                    <li key={f} data-top={i === 0 ? 'true' : undefined}>
                      {f}
                    </li>
                  ))}
                </ol>
                <p className="jsec-sub">je nach Aufrufer</p>
              </section>
              <section aria-label="Scope Chain von formatPrice, innen zuerst">
                <h4 className="jsec-h">Scope Chain</h4>
                <ol className="jsec-list">
                  <li>formatPrice</li>
                  <li data-found="true">
                    global <span className="jsec-found">currency ✓</span>
                  </li>
                </ol>
                <p className="jsec-sub">immer gleich: Ort im Code</p>
              </section>
            </div>
          </div>
        }
        result={
          <div role="status" className="jsec-result">
            <p>
              <strong>{`Ausgabe: ${output}.`}</strong> {EXPLAIN[caller]}
            </p>
          </div>
        }
      />
    </div>
  );
}
