'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-arrays-tuples.css';

/*
 * Zwei kleine Modelle für typescript/arrays-tuples. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Fehlermeldung wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict)
 * und stichprobenartig mit `tsc` 7.0.2 (strict), Dezember 2026. Die Laufzeitergebnisse mit Node.js.
 * 1. Array oder Tuple? Wert und Deklaration wählen, Typ im Editor ablesen.
 * 2. readonly: Was der Compiler erlaubt und was zur Laufzeit passiert.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Array oder Tuple?                                                                        */
/* ------------------------------------------------------------------------------------------ */

type Style = 'plain' | 'annotated' | 'const';
type ValueId = 'skus' | 'row' | 'empty' | 'grid';
type Kind = 'Array' | 'Tuple' | 'readonly Tuple' | 'Array (wächst mit)';

interface ValueCase {
  label: string;
  name: string;
  literal: string;
  annotation: string;
  type: Record<Style, string>;
  kind: Record<Style, Kind>;
  why: Record<Style, string>;
}

const VALUES: Record<ValueId, ValueCase> = {
  skus: {
    label: 'SKU-Liste',
    name: 'skus',
    literal: "['A-100', 'B-200']",
    annotation: 'string[]',
    type: { plain: 'string[]', annotated: 'string[]', const: 'readonly ["A-100", "B-200"]' },
    kind: { plain: 'Array', annotated: 'Array', const: 'readonly Tuple' },
    why: {
      plain: 'Alle Elemente sind Strings. Arrays bleiben veränderbar, darum erweitert TypeScript "A-100" zu string.',
      annotated: 'Die Annotation sagt dasselbe, was die Inferenz ohnehin findet. Hier ist sie nur Lärm.',
      const: 'as const friert alles ein: feste Länge, Literal-Typen, readonly. Aus der Liste wird ein Tuple.',
    },
  },
  row: {
    label: 'Importzeile',
    name: 'row',
    literal: "['A-100', 2, 1299]",
    annotation: '[sku: string, quantity: number, price: number]',
    type: {
      plain: '(string | number)[]',
      annotated: '[sku: string, quantity: number, price: number]',
      const: 'readonly ["A-100", 2, 1299]',
    },
    kind: { plain: 'Array', annotated: 'Tuple', const: 'readonly Tuple' },
    why: {
      plain:
        'Ohne Kontext leitet TypeScript nie ein Tuple ab. Aus string und number wird der Elementtyp string | number, die Positionen gehen verloren.',
      annotated: 'Die Annotation ist der Kontext: Das Literal wird Position für Position gegen das Tuple geprüft.',
      const: 'Ein readonly Tuple mit Literal-Typen. Gut für feste Konstanten, zu eng für Daten aus einer Datei.',
    },
  },
  empty: {
    label: 'Leeres Array',
    name: 'rows',
    literal: '[]',
    annotation: 'string[]',
    type: { plain: 'any[]', annotated: 'string[]', const: 'readonly []' },
    kind: { plain: 'Array (wächst mit)', annotated: 'Array', const: 'readonly Tuple' },
    why: {
      plain:
        'Unter strict zeigt der Editor any[]. TypeScript verfolgt die folgenden push-Aufrufe: Nach rows.push(\'A-100\') ist rows ein string[].',
      annotated: 'Mit Annotation steht der Elementtyp von Anfang an fest. Das ist die lesbarste Wahl.',
      const: 'Ein Tuple der Länge 0, das nie wachsen darf. Praktisch nutzlos.',
    },
  },
  grid: {
    label: 'Tabelle (2D)',
    name: 'grid',
    literal: "[['A-100', '2'], ['B-200', '1']]",
    annotation: 'string[][]',
    type: {
      plain: 'string[][]',
      annotated: 'string[][]',
      const: 'readonly [readonly ["A-100", "2"], readonly ["B-200", "1"]]',
    },
    kind: { plain: 'Array', annotated: 'Array', const: 'readonly Tuple' },
    why: {
      plain: 'Ein Array von Arrays von Strings: Zeilen mal Spalten. So sieht eine CSV-Datei nach dem Aufteilen aus.',
      annotated: 'Gleiches Ergebnis wie ohne Annotation. string[][] liest man von rechts: ein Array von string[].',
      const: 'as const wirkt bis in jede Ebene: Auch die inneren Arrays werden zu readonly Tuples.',
    },
  },
};

const VALUE_OPTIONS = (Object.keys(VALUES) as ValueId[]).map((id) => ({ value: id, label: VALUES[id].label }));
const STYLE_OPTIONS = [
  { value: 'plain' as const, label: 'ohne' },
  { value: 'annotated' as const, label: 'annotiert' },
  { value: 'const' as const, label: 'as const' },
];

export function ArrayOderTuplePlayground() {
  const [id, setId] = useState<ValueId>('row');
  const [style, setStyle] = useState<Style>('plain');
  const v = VALUES[id];

  return (
    <div className="tsat-mini">
      <Playground
        title="Array oder Tuple?"
        task={<p>Wähl einen Wert und eine Schreibweise. Welchen Typ zeigt der Editor?</p>}
        onReset={() => {
          setId('row');
          setStyle('plain');
        }}
        controls={
          <div className="tsat-ctl">
            <Select label="Wert" value={id} options={VALUE_OPTIONS} onChange={setId} />
            <Segmented label="Schreibweise" value={style} options={STYLE_OPTIONS} onChange={setStyle} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsat-inf">
            <pre className="tsat-code" aria-label="Deklaration">
              <code>
                <span className="tsat-kw">const</span> {v.name}
                {style === 'annotated' ? <span className="tsat-new">: {v.annotation}</span> : null} = {v.literal}
                {style === 'const' ? <span className="tsat-new"> as const</span> : null};
              </code>
            </pre>
            <p className="tsat-type">
              <span className="tsat-type-label">
                Typ im Editor <span className="tsat-badge" data-kind={v.kind[style]}>{v.kind[style]}</span>
              </span>
              <code>
                const {v.name}: {v.type[style]}
              </code>
            </p>
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong>{v.kind[style]}.</strong> {v.why[style]}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft (TypeScript 6.0 und 7.0, strict).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. readonly: Compile Time und Runtime                                                       */
/* ------------------------------------------------------------------------------------------ */

type TypeId = 'arr' | 'roArr' | 'tup' | 'roTup';
type OpId = 'read' | 'write' | 'push' | 'sort' | 'toSorted' | 'length';

interface TypeCase {
  label: string;
  decl: string;
  init: string;
  isTuple: boolean;
}

const TYPES: Record<TypeId, TypeCase> = {
  arr: { label: 'string[]', decl: 'string[]', init: "['B-200', 'A-100']", isTuple: false },
  roArr: { label: 'readonly string[]', decl: 'readonly string[]', init: "['B-200', 'A-100']", isTuple: false },
  tup: { label: 'Tuple', decl: '[string, number, number]', init: "['A-100', 2, 1299]", isTuple: true },
  roTup: { label: 'readonly Tuple', decl: 'readonly [string, number, number]', init: "['A-100', 2, 1299]", isTuple: true },
};

interface OpCase {
  label: string;
  code: string;
  /** Compiler: null = ok, sonst Fehlertext je Typ */
  compile: Record<TypeId, string | null>;
  /** Typ des Ausdrucks, falls einer angezeigt wird */
  resultType?: Record<TypeId, string>;
  /** Laufzeit: Wert von x danach (Array / Tuple) und Rückgabe */
  runtime: { arr: string; tup: string };
}

const OPS: Record<OpId, OpCase> = {
  read: {
    label: 'x[0] lesen',
    code: 'const first = x[0];',
    compile: { arr: null, roArr: null, tup: null, roTup: null },
    resultType: { arr: 'string', roArr: 'string', tup: 'string', roTup: 'string' },
    runtime: { arr: "first === 'B-200'", tup: "first === 'A-100'" },
  },
  write: {
    label: 'x[0] = …',
    code: "x[0] = 'C-300';",
    compile: {
      arr: null,
      roArr: "TS2542: Index signature in type 'readonly string[]' only permits reading.",
      tup: null,
      roTup: "TS2540: Cannot assign to '0' because it is a read-only property.",
    },
    runtime: { arr: "x: ['C-300', 'A-100']", tup: "x: ['C-300', 2, 1299]" },
  },
  push: {
    label: 'x.push(…)',
    code: "x.push('C-300');",
    compile: {
      arr: null,
      roArr: "TS2339: Property 'push' does not exist on type 'readonly string[]'.",
      tup: null,
      roTup: "TS2339: Property 'push' does not exist on type 'readonly [string, number, number]'.",
    },
    runtime: { arr: "x: ['B-200', 'A-100', 'C-300']", tup: "x: ['A-100', 2, 1299, 'C-300'], length 4" },
  },
  sort: {
    label: 'x.sort()',
    code: 'x.sort();',
    compile: {
      arr: null,
      roArr: "TS2339: Property 'sort' does not exist on type 'readonly string[]'.",
      tup: null,
      roTup: "TS2339: Property 'sort' does not exist on type 'readonly [string, number, number]'.",
    },
    runtime: { arr: "x: ['A-100', 'B-200'] (sortiert x selbst)", tup: "x: [1299, 2, 'A-100'] (sortiert als Strings)" },
  },
  toSorted: {
    label: 'x.toSorted()',
    code: 'const sorted = x.toSorted();',
    compile: { arr: null, roArr: null, tup: null, roTup: null },
    resultType: { arr: 'string[]', roArr: 'string[]', tup: '(string | number)[]', roTup: '(string | number)[]' },
    runtime: { arr: "sorted: ['A-100', 'B-200'], x unverändert", tup: "sorted: [1299, 2, 'A-100'], x unverändert" },
  },
  length: {
    label: 'x.length = 0',
    code: 'x.length = 0;',
    compile: {
      arr: null,
      roArr: "TS2540: Cannot assign to 'length' because it is a read-only property.",
      tup: "TS2322: Type '0' is not assignable to type '3'.",
      roTup: "TS2540: Cannot assign to 'length' because it is a read-only property.",
    },
    runtime: { arr: 'x: [] (geleert)', tup: 'x: [] (geleert)' },
  },
};

const TYPE_OPTIONS = (Object.keys(TYPES) as TypeId[]).map((id) => ({ value: id, label: TYPES[id].label }));
const OP_OPTIONS = (Object.keys(OPS) as OpId[]).map((id) => ({ value: id, label: OPS[id].label }));

export function ReadonlyPlayground() {
  const [typeId, setTypeId] = useState<TypeId>('roArr');
  const [opId, setOpId] = useState<OpId>('push');
  const t = TYPES[typeId];
  const op = OPS[opId];
  const err = op.compile[typeId];
  const rt = t.isTuple ? op.runtime.tup : op.runtime.arr;
  const isRo = typeId === 'roArr' || typeId === 'roTup';

  let summary: string;
  if (err && isRo) {
    summary = 'Der Compiler verbietet die Änderung. Im JavaScript fehlt readonly aber, dort liefe sie trotzdem.';
  } else if (err) {
    summary = 'Der Compiler meldet einen Fehler, weil die Länge eines Tuples zum Typ gehört. Zur Laufzeit ginge es.';
  } else if (opId === 'push' && t.isTuple) {
    summary = 'Erlaubt! Ein veränderbares Tuple erbt push von Array. Danach hat x vier Elemente, der Typ sagt weiter drei.';
  } else if (opId === 'sort' && t.isTuple) {
    summary = 'Erlaubt, aber die Positionen stimmen danach nicht mehr: An Stelle 0 steht eine Zahl statt der SKU.';
  } else if (opId === 'read' || opId === 'toSorted') {
    summary = 'Lesen und Kopieren sind immer erlaubt, auch bei readonly. toSorted gibt ein neues, veränderbares Array zurück.';
  } else {
    summary = 'Erlaubt: Der Typ ist veränderbar, und JavaScript ändert das Array.';
  }

  return (
    <div className="tsat-mini">
      <Playground
        title="readonly: Compiler und Laufzeit"
        task={<p>Typ und Operation wählen: Was sagt der Compiler, was tut JavaScript?</p>}
        onReset={() => {
          setTypeId('roArr');
          setOpId('push');
        }}
        controls={
          <div className="tsat-ctl tsat-ctl-2">
            <Select label="Typ von x" value={typeId} options={TYPE_OPTIONS} onChange={setTypeId} />
            <Select label="Operation" value={opId} options={OP_OPTIONS} onChange={setOpId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsat-split">
            <pre className="tsat-code" aria-label="Code">
              <code>
                <span className="tsat-kw">const</span> x: {t.decl} = {t.init};{'\n'}
                <span className="tsat-new">{op.code}</span>
              </code>
            </pre>
            <div className="tsat-panes">
              <div className="tsat-pane" data-state={err ? 'bad' : 'ok'}>
                <p className="tsat-pane-head">Compile Time (tsc)</p>
                {err ? (
                  <p className="tsat-msg">{err}</p>
                ) : (
                  <p className="tsat-msg">
                    kein Fehler
                    {op.resultType ? (
                      <>
                        {' · '}
                        <code>{op.resultType[typeId]}</code>
                      </>
                    ) : null}
                  </p>
                )}
              </div>
              <div className="tsat-pane" data-state="run">
                <p className="tsat-pane-head">Runtime (JavaScript, auch bei Fehler)</p>
                <p className="tsat-msg">
                  <code>{rt}</code>
                </p>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{summary}</p>
          </div>
        }
        note={
          <>
            Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft (TypeScript 6.0 und 7.0, strict).
          </>
        }
      />
    </div>
  );
}
