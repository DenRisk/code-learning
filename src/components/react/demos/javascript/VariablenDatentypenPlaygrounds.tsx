'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-variablen-datentypen.css';

/*
 * Demo für javascript/variablen-datentypen: die typeof-Tabelle.
 * Die Werte sind fest im Code erzeugt (keine Eingaben der Besucher). `typeof`, `Array.isArray`
 * und „primitiv oder Objekt“ rechnet der Browser live mit echtem JavaScript aus.
 * Die Erklärtexte sind mit Node.js 24 gegengeprüft (typeof-Ergebnisse siehe Lektion).
 */

type CaseId = 'num' | 'str' | 'bool' | 'undef' | 'null' | 'big' | 'sym' | 'obj' | 'arr' | 'fn' | 'nan';

interface TypeofCase {
  /** So steht der Wert im Code */
  source: string;
  /** Erzeugt den Wert (fester Code) */
  make: () => unknown;
  /** Ein Satz: warum dieses Ergebnis */
  why: string;
  /** Hier lohnt ein zweiter Blick */
  trap?: boolean;
}

const CASES: Record<CaseId, TypeofCase> = {
  num: { source: '42', make: () => 42, why: 'Ganze Zahlen und Kommazahlen haben denselben Typ. Einen eigenen Typ für Ganzzahlen gibt es nicht.' },
  str: { source: "'Ada'", make: () => 'Ada', why: "Text ist string, egal ob in '…', \"…\" oder `…` geschrieben." },
  bool: { source: 'true', make: () => true, why: 'true und false sind die einzigen zwei Werte vom Typ boolean.' },
  undef: { source: 'undefined', make: () => undefined, why: 'undefined ist Typ und Wert zugleich: „noch kein Wert“. JavaScript setzt ihn selbst ein.' },
  null: {
    source: 'null',
    make: () => null,
    why: 'null ist primitiv, typeof sagt trotzdem "object". Ein alter Fehler, der bleibt. Prüfe mit value === null.',
    trap: true,
  },
  big: { source: '10n', make: () => BigInt(10), why: 'Das n macht daraus eine BigInt: ganze Zahlen beliebiger Größe, mit eigenem Typ.' },
  sym: { source: "Symbol('id')", make: () => Symbol('id'), why: "Jeder Aufruf von Symbol() liefert einen einmaligen Wert. 'id' ist nur eine Beschreibung." },
  obj: { source: '{}', make: () => ({}), why: 'Ein Objekt. Alles, was kein primitiver Wert ist, ist ein Objekt.' },
  arr: {
    source: '[]',
    make: () => [],
    why: 'Arrays sind Objekte, typeof sagt "object". Ob es ein Array ist, verrät erst Array.isArray.',
    trap: true,
  },
  fn: {
    source: '() => {}',
    make: () => () => {},
    why: 'Funktionen sind Objekte, die man aufrufen kann. typeof macht für sie eine Ausnahme: "function".',
    trap: true,
  },
  nan: {
    source: 'NaN',
    make: () => Number.NaN,
    why: 'NaN heißt „Not a Number“, ist aber vom Typ number: das Ergebnis einer Rechnung, die nicht geklappt hat.',
    trap: true,
  },
};

const OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].source }));

const isPrimitive = (v: unknown) => v === null || (typeof v !== 'object' && typeof v !== 'function');

export function TypeofPlayground() {
  const [id, setId] = useState<CaseId>('num');
  const c = CASES[id];
  const value = c.make();
  const type = typeof value;
  const isArray = Array.isArray(value);
  const primitive = isPrimitive(value);
  return (
    <div className="jsvd-mini">
      <Playground
        title="Die typeof-Tabelle"
        task={<p>Wähle einen Wert und vergleiche.</p>}
        onReset={() => setId('num')}
        controls={<Segmented label="Wert" value={id} options={OPTIONS} onChange={setId} />}
        previewLabel="Konsole"
        preview={
          <div className="jsvd-console">
            <p className="jsvd-line">
              <span className="jsvd-prompt" aria-hidden="true">
                &gt;
              </span>
              <code>typeof {c.source}</code>
            </p>
            <p className="jsvd-line jsvd-out">
              <code>&apos;{type}&apos;</code>
            </p>
            <p className="jsvd-line">
              <span className="jsvd-prompt" aria-hidden="true">
                &gt;
              </span>
              <code>Array.isArray({c.source})</code>
            </p>
            <p className="jsvd-line jsvd-out">
              <code>{String(isArray)}</code>
            </p>
            <p className="jsvd-kind" data-primitive={primitive ? 'true' : 'false'}>
              {primitive ? 'primitiver Wert' : 'Objekt'}
              {c.trap && <span className="jsvd-trap">Falle</span>}
            </p>
          </div>
        }
        result={
          <div className="jsvd-result" role="status">
            <p>
              <span className="sr-only">
                typeof {c.source} ergibt &apos;{type}&apos;, {primitive ? 'primitiver Wert' : 'Objekt'}.{' '}
              </span>
              {c.why}
            </p>
          </div>
        }
        note={<>Live im Browser berechnet, mit fest vorgegebenen Werten.</>}
      />
    </div>
  );
}
