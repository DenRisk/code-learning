'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-besondere-typen.css';

/*
 * Zwei kleine Modelle für typescript/besondere-typen.
 * Hier läuft kein Compiler. Jede angezeigte Meldung wurde am 17.12.2026 mit TypeScript 6.0.3
 * (Compiler-API, strict: true) und TypeScript 7.0.2 (tsc --strict) geprüft. Beide liefern
 * denselben Text. Prüfskript: Scratchpad matrix.mjs / gen7.mjs.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was darf ich mit data tun?                                                               */
/* ------------------------------------------------------------------------------------------ */

type TypeKey = 'any' | 'unknown' | 'never' | 'void' | 'empty' | 'object';
type OpKey = 'prop' | 'call' | 'toString' | 'fromString';

const TYPE_OPTIONS: { value: TypeKey; label: string }[] = [
  { value: 'any', label: 'any' },
  { value: 'unknown', label: 'unknown' },
  { value: 'never', label: 'never' },
  { value: 'void', label: 'void' },
  { value: 'empty', label: '{}' },
  { value: 'object', label: 'object' },
];

const TYPE_TEXT: Record<TypeKey, string> = {
  any: 'any',
  unknown: 'unknown',
  never: 'never',
  void: 'void',
  empty: '{}',
  object: 'object',
};

const OP_OPTIONS: { value: OpKey; label: string }[] = [
  { value: 'prop', label: 'Eigenschaft' },
  { value: 'call', label: 'Aufruf' },
  { value: 'toString', label: 'in string' },
  { value: 'fromString', label: 'string hinein' },
];

function codeFor(t: TypeKey, op: OpKey): string {
  const T = TYPE_TEXT[t];
  if (op === 'prop') return `declare const data: ${T};\ndata.name;`;
  if (op === 'call') return `declare const data: ${T};\ndata();`;
  if (op === 'toString') return `declare const data: ${T};\nconst s: string = data;`;
  return `let data: ${T} = 'Ada';`;
}

interface Verdict {
  /** null = kein Fehler */
  error: string | null;
  why: string;
}

/* Fehlertexte: wörtlich aus tsc (6.0.3 und 7.0.2 gleich) */
const RESULTS: Record<TypeKey, Record<OpKey, Verdict>> = {
  any: {
    prop: { error: null, why: 'any schaltet die Prüfung ab. Ob name existiert, merkt erst die Laufzeit.' },
    call: { error: null, why: 'Auch der Aufruf wird nicht geprüft. Ist data keine Funktion, wirft JavaScript zur Laufzeit einen TypeError.' },
    toString: { error: null, why: 'any passt in jeden Typ. Ein falscher Wert wandert so unbemerkt weiter.' },
    fromString: { error: null, why: 'In any passt jeder Wert.' },
  },
  unknown: {
    prop: { error: "TS18046: 'data' is of type 'unknown'.", why: 'Mit unknown darfst du nichts tun, bevor du den Wert geprüft hast.' },
    call: { error: "TS18046: 'data' is of type 'unknown'.", why: 'Auch aufrufen geht erst nach einer Prüfung, zum Beispiel typeof data === \'function\'.' },
    toString: { error: "TS2322: Type 'unknown' is not assignable to type 'string'.", why: 'unknown passt nur in unknown und any. Erst prüfen, dann zuweisen.' },
    fromString: { error: null, why: 'In unknown passt jeder Wert, genau wie bei any.' },
  },
  never: {
    prop: { error: "TS2339: Property 'name' does not exist on type 'never'.", why: 'never ist die leere Menge. Es gibt keinen Wert, also auch keine Eigenschaften.' },
    call: { error: "TS2349: This expression is not callable.\n  Type 'never' has no call signatures.", why: 'Ohne Wert gibt es nichts aufzurufen.' },
    toString: { error: null, why: 'never passt in jeden Typ: Die leere Menge steckt in jeder Menge. Zur Laufzeit erreicht das Programm diese Stelle nie.' },
    fromString: { error: "TS2322: Type '\"Ada\"' is not assignable to type 'never'.", why: "In never passt kein einziger Wert, auch nicht 'Ada'." },
  },
  void: {
    prop: { error: "TS2339: Property 'name' does not exist on type 'void'.", why: 'void heißt: Den Wert sollst du nicht benutzen. Eigenschaften gibt es darauf nicht.' },
    call: { error: "TS2349: This expression is not callable.\n  Type 'void' has no call signatures.", why: 'void hat keine Aufrufsignatur.' },
    toString: { error: "TS2322: Type 'void' is not assignable to type 'string'.", why: 'void ist kein string. Ein void-Wert lässt sich nirgends sinnvoll weiterverwenden.' },
    fromString: { error: "TS2322: Type 'string' is not assignable to type 'void'.", why: 'In void passt nur undefined, kein string.' },
  },
  empty: {
    prop: { error: "TS2339: Property 'name' does not exist on type '{}'.", why: '{} kennt keine Eigenschaften. Der Typ sagt nur: nicht null und nicht undefined.' },
    call: { error: "TS2349: This expression is not callable.\n  Type '{}' has no call signatures.", why: '{} hat keine Aufrufsignatur.' },
    toString: { error: "TS2322: Type '{}' is not assignable to type 'string'.", why: '{} ist die größere Menge. Sie passt nicht in die kleinere Menge string.' },
    fromString: { error: null, why: "'Ada' ist weder null noch undefined, also passt der String in {}. Überraschend, aber so gewollt." },
  },
  object: {
    prop: { error: "TS2339: Property 'name' does not exist on type 'object'.", why: 'object heißt nur: kein primitiver Wert. Welche Eigenschaften es gibt, weiß TypeScript nicht.' },
    call: { error: "TS2349: This expression is not callable.\n  Type '{}' has no call signatures.", why: "Kein Aufruf ohne Funktionstyp. Die Meldung nennt hier '{}', nicht 'object': So gibt der Compiler es aus." },
    toString: { error: "TS2322: Type 'object' is not assignable to type 'string'.", why: 'object und string haben keinen gemeinsamen Wert.' },
    fromString: { error: "TS2322: Type 'string' is not assignable to type 'object'.", why: 'Ein String ist ein primitiver Wert und damit kein object.' },
  },
};

export function WasDarfIchPlayground() {
  const [t, setT] = useState<TypeKey>('any');
  const [op, setOp] = useState<OpKey>('prop');
  const r = RESULTS[t][op];

  return (
    <div className="tsbt-mini">
      <Playground
        title="Was darf ich mit data tun?"
        task={<p>Vergleiche vor allem any und unknown.</p>}
        onReset={() => {
          setT('any');
          setOp('prop');
        }}
        controls={
          <div className="tsbt-ctl">
            <Segmented label="Typ von data" value={t} options={TYPE_OPTIONS} onChange={setT} />
            <Segmented label="Operation" value={op} options={OP_OPTIONS} onChange={setOp} />
          </div>
        }
        previewLabel="Code und Compiler"
        preview={
          <div className="tsbt-stack">
            <pre className="tsbt-code" aria-label="Geprüfter Code">
              <code>{codeFor(t, op)}</code>
            </pre>
            <div className="tsbt-verdict" data-ok={r.error ? 'false' : 'true'} role="status">
              <p className="tsbt-verdict-head">{r.error ? '✗ Compilerfehler' : '✓ erlaubt'}</p>
              {r.error && <pre className="tsbt-msg">{r.error}</pre>}
              <p className="tsbt-why">{r.why}</p>
            </div>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welche Typen nehmen diesen Wert?                                                         */
/* ------------------------------------------------------------------------------------------ */

type ValKey = 'str' | 'num' | 'bool' | 'obj' | 'arr' | 'fn' | 'null' | 'undef';
type SetKey = 'any' | 'unknown' | 'empty' | 'Object' | 'object' | 'string' | 'void' | 'never';

const VALUES: { key: ValKey; code: string }[] = [
  { key: 'str', code: "'Ada'" },
  { key: 'num', code: '42' },
  { key: 'bool', code: 'true' },
  { key: 'obj', code: '{ id: 1 }' },
  { key: 'arr', code: '[1, 2]' },
  { key: 'fn', code: '() => {}' },
  { key: 'null', code: 'null' },
  { key: 'undef', code: 'undefined' },
];
const VAL_CODE = Object.fromEntries(VALUES.map((v) => [v.key, v.code])) as Record<ValKey, string>;

const SETS: { key: SetKey; label: string }[] = [
  { key: 'any', label: 'any' },
  { key: 'unknown', label: 'unknown' },
  { key: 'empty', label: '{}' },
  { key: 'Object', label: 'Object' },
  { key: 'object', label: 'object' },
  { key: 'string', label: 'string' },
  { key: 'void', label: 'void' },
  { key: 'never', label: 'never' },
];

/* Wie der Compiler den Wert in der Meldung nennt (bei never der Literaltyp, sonst erweitert) */
const SHOWN: Record<ValKey, { wide: string; literal: string }> = {
  str: { wide: 'string', literal: '"Ada"' },
  num: { wide: 'number', literal: '42' },
  bool: { wide: 'boolean', literal: 'true' },
  obj: { wide: '{ id: number; }', literal: '{ id: number; }' },
  arr: { wide: 'number[]', literal: 'number[]' },
  fn: { wide: '() => void', literal: '() => void' },
  null: { wide: 'null', literal: 'null' },
  undef: { wide: 'undefined', literal: 'undefined' },
};

/** Passt `const v: <set> = <value>`? Ergebnis wie von tsc (strict) gemeldet. */
function accepts(set: SetKey, v: ValKey): boolean {
  switch (set) {
    case 'any':
    case 'unknown':
      return true;
    case 'empty':
    case 'Object':
      return v !== 'null' && v !== 'undef';
    case 'object':
      return v === 'obj' || v === 'arr' || v === 'fn';
    case 'string':
      return v === 'str';
    case 'void':
      return v === 'undef';
    case 'never':
      return false;
  }
}

function errorFor(set: SetKey, v: ValKey): string {
  const target = set === 'empty' ? '{}' : set;
  const shown = set === 'never' ? SHOWN[v].literal : SHOWN[v].wide;
  return `TS2322: Type '${shown}' is not assignable to type '${target}'.`;
}

export function WertMengenPlayground() {
  const [v, setV] = useState<ValKey>('obj');
  const hit = (s: SetKey) => (accepts(s, v) ? 'true' : 'false');
  const ok = SETS.filter((s) => accepts(s.key, v));
  const bad = SETS.filter((s) => !accepts(s.key, v));
  /* Beispielmeldung: der erste abgelehnte Typ, der nicht never ist (never lehnt immer ab) */
  const sample = bad.find((s) => s.key !== 'never') ?? bad[0];

  const chip = (k: ValKey) => (
    <button key={k} type="button" className="tsbt-chip" aria-pressed={v === k} onClick={() => setV(k)}>
      {VAL_CODE[k]}
    </button>
  );

  return (
    <div className="tsbt-mini">
      <Playground
        title="Welche Typen nehmen diesen Wert?"
        task={<p>Tippe auf einen Wert. Grün: Typen, die ihn annehmen.</p>}
        onReset={() => setV('obj')}
        controls={
          <p className="tsbt-ctl-text">
            Gewählt: <code>{VAL_CODE[v]}</code>
          </p>
        }
        previewLabel="Typen als Mengen"
        preview={
          <div className="tsbt-stack">
            <div className="tsbt-sets" role="group" aria-label="Werte und Typen als verschachtelte Mengen">
              <div className="tsbt-set" data-hit={hit('unknown')}>
                <p className="tsbt-set-name">unknown · alle Werte</p>
                <div className="tsbt-set" data-hit={hit('empty')}>
                  <p className="tsbt-set-name">{'{}'} und Object · alles außer null, undefined</p>
                  <div className="tsbt-row">
                    <div className="tsbt-set tsbt-set-small" data-hit={hit('string')}>
                      <p className="tsbt-set-name">string</p>
                      {chip('str')}
                    </div>
                    {chip('num')}
                    {chip('bool')}
                  </div>
                  <div className="tsbt-set tsbt-set-small" data-hit={hit('object')}>
                    <p className="tsbt-set-name">object</p>
                    {chip('obj')}
                    {chip('arr')}
                    {chip('fn')}
                  </div>
                </div>
                <div className="tsbt-row">
                  {chip('null')}
                  <div className="tsbt-set tsbt-set-small" data-hit={hit('void')}>
                    <p className="tsbt-set-name">void</p>
                    {chip('undef')}
                  </div>
                  <div className="tsbt-set tsbt-set-small tsbt-never" data-hit="false">
                    <p className="tsbt-set-name">never · leer</p>
                  </div>
                </div>
              </div>
              <p className="tsbt-any" data-hit="true">
                <strong>any</strong> nimmt jeden Wert, prüft nichts
              </p>
            </div>
          </div>
        }
        result={
          <div role="status" className="tsbt-result">
            <p>
              <code>{VAL_CODE[v]}</code> passt in {ok.length} von 8 Typen: {ok.map((s) => s.label).join(', ')}.
            </p>
            {sample && (
              <p className="tsbt-result-err">
                <code>
                  const v: {sample.label} = {VAL_CODE[v]};
                </code>{' '}
                → {errorFor(sample.key, v)}
              </p>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
