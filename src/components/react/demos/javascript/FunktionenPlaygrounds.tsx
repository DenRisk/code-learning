'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-funktionen.css';

/*
 * Demo für javascript/funktionen: „Welche Argumente kommen an?“
 * Sieben fest vorgegebene Aufrufe derselben Funktion. Besucher wählen nur aus der Liste, es wird keine
 * Eingabe ausgeführt. Die angezeigten Parameterwerte entstehen durch einen echten Aufruf von addItem
 * (gleicher Code wie im Kasten), die Herkunft (Argument, Default, Rest) folgt aus den Regeln der
 * Spezifikation: Ein Default greift genau dann, wenn das Argument fehlt oder undefined ist.
 */

// Genau der angezeigte Code, als echte Funktion
function addItem(name?: unknown, quantity: unknown = 1, ...tags: unknown[]) {
  return { name, quantity, tags };
}

type CallId = 'two' | 'one' | 'undef' | 'null' | 'zero' | 'rest' | 'none';

interface CallCase {
  args: unknown[];
  why: string;
}

const CALLS: Record<CallId, CallCase> = {
  two: { args: ['Mouse', 2], why: 'Beide Argumente sind da. Der Default bleibt ungenutzt, tags ist ein leeres Array.' },
  one: { args: ['Mouse'], why: 'Das zweite Argument fehlt. quantity wäre undefined, deshalb greift der Default 1.' },
  undef: { args: ['Mouse', undefined], why: 'undefined zählt als übergebenes Argument, löst aber trotzdem den Default aus.' },
  null: { args: ['Mouse', null], why: 'null ist ein Wert, nicht undefined. Der Default greift nicht, quantity bleibt null.' },
  zero: { args: ['Mouse', 0], why: '0 ist ein gültiges Argument. Ein Default prüft nur auf undefined, anders als ||.' },
  rest: { args: ['Mouse', 2, 'gift', 'sale'], why: 'Alles ab dem dritten Argument sammelt ...tags in einem echten Array.' },
  none: { args: [], why: 'Kein Argument, aber kein Fehler: name ist undefined, quantity bekommt den Default.' },
};

/** Wert so schreiben, wie die Konsole ihn zeigt */
function show(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (Array.isArray(value)) return `[${value.map(show).join(', ')}]`;
  return String(value);
}

const callText = (args: unknown[]) => `addItem(${args.map(show).join(', ')})`;

const OPTIONS = (Object.keys(CALLS) as CallId[]).map((id) => ({ value: id, label: callText(CALLS[id].args) }));

const CODE = `function addItem(name, quantity = 1, ...tags) {
  return { name, quantity, tags };
}
`;

export function ArgumentePlayground() {
  const [id, setId] = useState<CallId>('two');
  const { args, why } = CALLS[id];
  const result = addItem(...args);

  const rows: { param: string; value: string; from: string }[] = [
    { param: 'name', value: show(result.name), from: args.length >= 1 ? 'Argument 1' : 'fehlt' },
    {
      param: 'quantity',
      value: show(result.quantity),
      from: args.length < 2 ? 'fehlt → Default' : args[1] === undefined ? 'undefined → Default' : 'Argument 2',
    },
    { param: 'tags', value: show(result.tags), from: args.length > 2 ? `Rest (${args.length - 2})` : 'Rest (leer)' },
  ];

  return (
    <div className="jsfn-mini">
      <Playground
        title="Welche Argumente kommen an?"
        onReset={() => setId('two')}
        controls={<Select label="Aufruf" value={id} options={OPTIONS} onChange={setId} />}
        previewLabel="Parameter im Aufruf"
        preview={
          <div className="jsfn-stage">
            <pre className="jsfn-code" aria-label="Code" tabIndex={0}>
              <code>
                {CODE}
                <mark className="jsfn-line">{callText(args)}</mark>
              </code>
            </pre>
            <table className="jsfn-table">
              <caption className="jsfn-caption">{`Übergeben: ${args.length} ${args.length === 1 ? 'Argument' : 'Argumente'}`}</caption>
              <thead>
                <tr>
                  <th scope="col">Parameter</th>
                  <th scope="col">Wert</th>
                  <th scope="col">Woher</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.param} data-default={r.from.includes('Default') ? 'true' : undefined}>
                    <th scope="row">{r.param}</th>
                    <td>
                      <code>{r.value}</code>
                    </td>
                    <td>{r.from}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <div role="status" className="jsfn-result">
            <p>{why}</p>
          </div>
        }
      />
    </div>
  );
}
