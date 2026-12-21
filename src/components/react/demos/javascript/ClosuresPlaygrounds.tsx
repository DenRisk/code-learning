'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-closures.css';

/*
 * Demo für javascript/closures: var oder let in einer Schleife mit Callbacks.
 * Fester Beispielcode, keine Eingaben der Besucher. Die angezeigten Werte berechnet echter
 * JavaScript-Code mit echten Closures (unten in `snapshots`): Nach jedem Durchlauf wird jeder bis
 * dahin erzeugte Callback aufgerufen und sein Ergebnis notiert. Statt setTimeout ruft die Demo die
 * Callbacks direkt auf; die Ausgabe der Timer (3, 3, 3 bzw. 0, 1, 2) ist mit Node.js geprüft.
 */

type Kw = 'var' | 'let';
type Moment = '0' | '1' | '2' | 'timer';

/** Ergebnis jedes bisher erzeugten Callbacks: nach Durchlauf 1, 2, 3 und nach der Schleife */
function snapshots(kw: Kw): number[][] {
  const shots: number[][] = [];
  const callbacks: (() => number)[] = [];
  if (kw === 'var') {
    // eslint-disable-next-line no-var
    for (var i = 0; i < 3; i++) {
      callbacks.push(() => i);
      shots.push(callbacks.map((cb) => cb()));
    }
  } else {
    for (let i = 0; i < 3; i++) {
      callbacks.push(() => i);
      shots.push(callbacks.map((cb) => cb()));
    }
  }
  shots.push(callbacks.map((cb) => cb()));
  return shots;
}

const SHOTS: Record<Kw, number[][]> = { var: snapshots('var'), let: snapshots('let') };

const KWS = [
  { value: 'var', label: 'var' },
  { value: 'let', label: 'let' },
] as const;

const MOMENTS = [
  { value: '0', label: 'nach Durchlauf 1' },
  { value: '1', label: 'nach Durchlauf 2' },
  { value: '2', label: 'nach Durchlauf 3' },
  { value: 'timer', label: 'Timer laufen' },
] as const;

function explain(kw: Kw, moment: Moment, values: number[]): string {
  if (kw === 'var') {
    if (moment === 'timer') return `Nach dem letzten i++ steht i auf ${values[0]}. Alle drei Callbacks lesen dieses eine i: ${values.join(', ')}.`;
    return `Es gibt nur ein i. ${values.length > 1 ? 'Alle Callbacks zeigen' : 'Der Callback zeigt'} auf diese eine Bindung, sie steht gerade auf ${values[0]}.`;
  }
  if (moment === 'timer') return `Drei Durchläufe, drei Bindungen. Jeder Callback liest sein eigenes i: ${values.join(', ')}.`;
  return `Durchlauf ${values.length} hat ein eigenes i = ${values[values.length - 1]}. Jeder Callback hält die Bindung seines Durchlaufs.`;
}

export function LoopClosurePlayground() {
  const [kw, setKw] = useState<Kw>('var');
  const [moment, setMoment] = useState<Moment>('timer');
  const shots = SHOTS[kw];
  const values = moment === 'timer' ? shots[3] : shots[Number(moment)];
  const done = moment === 'timer';
  return (
    <div className="jscl-mini">
      <Playground
        title="var oder let in der Schleife?"
        onReset={() => {
          setKw('var');
          setMoment('timer');
        }}
        controls={
          <>
            <Segmented label="Schleife mit" value={kw} options={KWS} onChange={setKw} />
            <Select label="Zeitpunkt" value={moment} options={MOMENTS} onChange={setMoment} />
          </>
        }
        previewLabel="Bindungen"
        preview={
          <div className="jscl-stage">
            <pre className="jscl-code">
              <code>
                {`for (${kw} i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}`}
              </code>
            </pre>
            {kw === 'var' ? (
              <div className="jscl-envs" role="group" aria-label="Eine Bindung i für alle Callbacks">
                <div className="jscl-env" data-shared="true">
                  <p className="jscl-env-name">ein i für alle</p>
                  <p className="jscl-binding">
                    i = <strong>{values[0]}</strong>
                  </p>
                  <ul className="jscl-cbs">
                    {values.map((_, n) => (
                      <li key={n}>Callback {n + 1}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <ul className="jscl-envs" aria-label="Eine Bindung i pro Durchlauf">
                {values.map((v, n) => (
                  <li key={n} className="jscl-env">
                    <p className="jscl-env-name">Durchlauf {n + 1}</p>
                    <p className="jscl-binding">
                      i = <strong>{v}</strong>
                    </p>
                    <p className="jscl-cb">Callback {n + 1}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        result={
          <div className="jscl-result" role="status">
            <p className="jscl-console">
              Konsole: {done ? <code>{values.join('  ')}</code> : <span>noch leer, die Timer warten</span>}
            </p>
            <p>{explain(kw, moment, values)}</p>
          </div>
        }
      />
    </div>
  );
}
