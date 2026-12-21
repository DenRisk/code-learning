'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-this-keyword.css';

/*
 * Demo für javascript/this-keyword: „Wer ruft auf?“
 * Eine Funktion whoIsThis, sechs fest vorgegebene Aufrufformen. Das Ergebnis im Strict Mode berechnet
 * echtes JavaScript: Diese Datei ist ein ES-Modul und damit strict, die Aufrufe unten laufen wirklich.
 * Für den Sloppy Mode lässt sich in einem Modul keine Funktion anlegen (dafür bräuchte es new Function,
 * was die Sicherheitsregeln verbieten). Deshalb wendet sloppyThis() die Regel der Spezifikation
 * (OrdinaryCallBindThis) auf das echte Ergebnis an: undefined oder null werden zum globalen Objekt.
 * Beide Spalten sind zusätzlich mit node im klassischen Skript nachgeprüft.
 * Besucher wählen nur aus vorgegebenen Optionen, es wird keine Eingabe ausgeführt.
 */

// Genau der angezeigte Code, als echte Funktionen
function whoIsThis(this: unknown) {
  return this;
}
const product = { whoIsThis };
const user = { whoIsThis };
function run(cb: () => unknown) {
  return cb();
}

type Form = 'method' | 'other' | 'extracted' | 'callback' | 'new' | 'call';
type Mode = 'strict' | 'sloppy';

const FORMS: { value: Form; label: string }[] = [
  { value: 'method', label: 'Methodenaufruf' },
  { value: 'other', label: 'Anderes Objekt' },
  { value: 'extracted', label: 'Herausgelöst' },
  { value: 'callback', label: 'Als Callback' },
  { value: 'new', label: 'Mit new' },
  { value: 'call', label: 'Mit call' },
];

const MODES: { value: Mode; label: string }[] = [
  { value: 'strict', label: 'Strict Mode' },
  { value: 'sloppy', label: 'Sloppy Mode' },
];

const CALL_LINE: Record<Form, string> = {
  method: 'product.whoIsThis();',
  other: 'user.whoIsThis();',
  extracted: 'const fn = product.whoIsThis;\nfn();',
  callback: 'run(product.whoIsThis);',
  new: 'new whoIsThis();',
  call: 'whoIsThis.call(user);',
};

// Die Aufrufe selbst: echtes JavaScript im Strict Mode
const CALLS: Record<Form, () => unknown> = {
  method: () => product.whoIsThis(),
  other: () => user.whoIsThis(),
  extracted: () => {
    const fn = product.whoIsThis;
    return fn();
  },
  callback: () => run(product.whoIsThis),
  new: () => new (whoIsThis as unknown as new () => object)(),
  call: () => whoIsThis.call(user),
};

/** OrdinaryCallBindThis für eine Funktion ohne Strict Mode: undefined/null → globales Objekt */
function sloppyThis(value: unknown) {
  return value === undefined || value === null ? globalThis : value;
}

function describe(value: unknown): string {
  if (value === product) return 'product';
  if (value === user) return 'user';
  if (value === globalThis) return 'globalThis (im Browser window)';
  if (value === undefined) return 'undefined';
  if (value instanceof whoIsThis) return 'ein neues Objekt';
  return String(value);
}

const EXPLAIN: Record<Form, Record<Mode, string>> = {
  method: {
    strict: 'Vor dem Punkt steht product. Dieses Objekt wird beim Aufruf zu this.',
    sloppy: 'Vor dem Punkt steht product. Dieses Objekt wird beim Aufruf zu this. Der Modus spielt keine Rolle.',
  },
  other: {
    strict: 'Dieselbe Funktion, aber vor dem Punkt steht user. this hängt am Aufruf, nicht an der Funktion.',
    sloppy: 'Dieselbe Funktion, aber vor dem Punkt steht user. this hängt am Aufruf, nicht an der Funktion.',
  },
  extracted: {
    strict: 'fn() hat keinen Punkt, also kein Objekt. Im Strict Mode bleibt this dann undefined.',
    sloppy: 'fn() hat keinen Punkt, also kein Objekt. Ohne Strict Mode setzt JavaScript das globale Objekt ein.',
  },
  callback: {
    strict: 'run bekommt nur die Funktion, nicht product, und ruft sie als cb() auf. this bleibt undefined.',
    sloppy: 'run bekommt nur die Funktion, nicht product, und ruft sie als cb() auf. Ersatz: das globale Objekt.',
  },
  new: {
    strict: 'new legt ein leeres Objekt an und macht es zu this. Der Modus spielt keine Rolle.',
    sloppy: 'new legt ein leeres Objekt an und macht es zu this. Der Modus spielt keine Rolle.',
  },
  call: {
    strict: 'call legt this ausdrücklich fest, hier auf user.',
    sloppy: 'call legt this ausdrücklich fest, hier auf user.',
  },
};

const codeTop = (mode: Mode) => `${mode === 'strict' ? "'use strict';\n" : ''}function whoIsThis() {
  return this;
}
function run(cb) { return cb(); }
const product = { whoIsThis };
const user = { whoIsThis };
`;

export function WerRuftAufPlayground() {
  const [form, setForm] = useState<Form>('method');
  const [mode, setMode] = useState<Mode>('strict');

  const strictResult = CALLS[form]();
  const result = mode === 'strict' ? strictResult : sloppyThis(strictResult);
  const label = describe(result);

  return (
    <div className="jsthis-mini">
      <Playground
        title="Wer ruft auf?"
        onReset={() => {
          setForm('method');
          setMode('strict');
        }}
        controls={
          <div className="jsthis-controls">
            <Select label="Aufrufform" value={form} options={FORMS} onChange={setForm} />
            <Segmented label="Modus" value={mode} options={MODES} onChange={setMode} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="jsthis-code" aria-label="Code" tabIndex={0}>
            <code>
              {codeTop(mode)}
              <mark className="jsthis-line">{CALL_LINE[form]}</mark>
            </code>
          </pre>
        }
        result={
          <div role="status" className="jsthis-result">
            <p className="jsthis-answer">
              this ist: <code>{label}</code>
            </p>
            <p>{EXPLAIN[form][mode]}</p>
          </div>
        }
      />
    </div>
  );
}
