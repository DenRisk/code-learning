'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-wie-javascript-funktioniert.css';

/*
 * Modell für javascript/wie-javascript-funktioniert: Wo steckt eine Funktion in der Pipeline
 * einer Engine (Parser, Bytecode im Interpreter, optimierter Maschinencode, Deoptimierung)?
 * Die Stufen sind ein vereinfachtes Modell nach dem V8-Blog (Scanner, Maglev). Wann eine Engine
 * wirklich optimiert, entscheidet sie selbst; die Demo zeigt keine Messwerte.
 * Die angezeigten Ergebnisse rechnet echtes JavaScript mit fest vorgegebenen Werten aus.
 */

function addPrices(a: number | string, b: number): number | string {
  // Absichtlich wie im Lektionstext: + addiert Zahlen und verkettet Strings
  return (a as number) + b;
}

/** Wert so anzeigen, wie die Konsole ihn bei console.log([wert]) zeigen würde */
const show = (v: number | string) => (typeof v === 'string' ? `'${v}'` : String(v));

type Situation = 'first' | 'hot' | 'deopt';
type Stage = 'source' | 'ast' | 'bytecode' | 'jit' | 'deopt';
type StageState = 'idle' | 'done' | 'active';

const SITUATIONS = [
  { value: 'first' as const, label: '1. Aufruf' },
  { value: 'hot' as const, label: 'Oft' },
  { value: 'deopt' as const, label: 'Neuer Typ' },
];

const STAGES: { id: Stage; label: string }[] = [
  { id: 'source', label: 'Quelltext' },
  { id: 'ast', label: 'Parser → AST' },
  { id: 'bytecode', label: 'Bytecode (Interpreter)' },
  { id: 'jit', label: 'Maschinencode (JIT)' },
  { id: 'deopt', label: 'Deoptimierung' },
];

const STATES: Record<Situation, Record<Stage, StageState>> = {
  first: { source: 'done', ast: 'done', bytecode: 'active', jit: 'idle', deopt: 'idle' },
  hot: { source: 'done', ast: 'done', bytecode: 'done', jit: 'active', deopt: 'idle' },
  deopt: { source: 'done', ast: 'done', bytecode: 'active', jit: 'idle', deopt: 'active' },
};

/** Die Aufrufe je Situation, ausgerechnet mit der echten Funktion */
function scenario(s: Situation) {
  if (s === 'first') {
    return { call: 'addPrices(4999, 1299)', result: show(addPrices(4999, 1299)), types: 'number, number' };
  }
  if (s === 'hot') {
    let total = 0;
    for (let i = 0; i < 1000; i++) total = addPrices(total, 4999) as number;
    return { call: '1000 × addPrices(total, 4999)', result: show(total), types: 'immer number, number' };
  }
  return { call: "addPrices('4999', 1299)", result: show(addPrices('4999', 1299)), types: 'string, number' };
}

const EXPLAIN: Record<Situation, string> = {
  first:
    'Die Engine parst, erzeugt Bytecode und führt ihn im Interpreter aus. Dabei merkt sie sich die Typen.',
  hot: 'Immer Zahlen: Der JIT-Compiler übersetzt die Funktion in Maschinencode für genau diesen Fall.',
  deopt:
    'Ein String passt nicht zur Annahme „nur Zahlen“. Die Engine verwirft den Maschinencode und rechnet im Interpreter weiter.',
};

const STATE_LABEL: Record<StageState, string> = { idle: 'nicht benutzt', done: 'erledigt', active: 'aktiv' };

export function EnginePipelinePlayground() {
  const [situation, setSituation] = useState<Situation>('first');
  const states = STATES[situation];
  const sc = scenario(situation);

  return (
    <div className="jswf-mini">
      <Playground
        title="Wo läuft addPrices?"
        task={<p>Wähl eine Situation.</p>}
        onReset={() => setSituation('first')}
        controls={<Segmented label="Situation" value={situation} options={SITUATIONS} onChange={setSituation} />}
        previewLabel="Engine (Modell)"
        preview={
          <div className="jswf-stage">
            <ol className="jswf-pipe" aria-label="Stufen der Engine">
              {STAGES.map((st) => (
                <li key={st.id} data-state={states[st.id]} data-kind={st.id === 'deopt' ? 'back' : undefined}>
                  <span className="jswf-pipe-label">{st.label}</span>
                  <span className="jswf-pipe-tag">{STATE_LABEL[states[st.id]]}</span>
                </li>
              ))}
            </ol>
            <dl className="jswf-call">
              <div>
                <dt>Aufruf</dt>
                <dd>
                  <code>{sc.call}</code>
                </dd>
              </div>
              <div>
                <dt>Typen</dt>
                <dd>{sc.types}</dd>
              </div>
              <div>
                <dt>Ergebnis</dt>
                <dd>
                  <code>{sc.result}</code>
                </dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status">
            <p>{EXPLAIN[situation]}</p>
          </div>
        }
        note={<>Modell, stark vereinfacht. Wann optimiert wird, entscheidet die Engine. V8 hat mehrere Stufen.</>}
      />
    </div>
  );
}
