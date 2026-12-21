'use client';

import { useId, useRef, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-event-loop.css';

/*
 * Demo für javascript/event-loop: Reihenfolge vorhersagen.
 * Vier fest vorgegebene Beispiele. Beim Auflösen läuft genau der angezeigte Code im Browser,
 * mit echtem setTimeout, Promise und queueMicrotask. Statt console.log sammelt `log` die Zeilen.
 * Die angezeigte Reihenfolge ist also die echte, nicht hart verdrahtet.
 * Besucher wählen nur aus vorgegebenen Optionen, es wird keine Eingabe ausgeführt.
 */

type Log = (line: string) => void;

interface Snippet {
  label: string;
  code: string;
  run: (log: Log) => void;
  /** Anzahl der Ausgaben, danach ist der Durchlauf fertig */
  count: number;
  /** Mögliche Reihenfolgen zum Tippen; genau eine davon ist die echte */
  choices: string[][];
  why: string;
}

const SNIPPETS = {
  executor: {
    label: 'Executor',
    code: `console.log('A');
new Promise((resolve) => {
  console.log('B');
  resolve();
}).then(() => console.log('C'));
console.log('D');`,
    run: (log) => {
      log('A');
      new Promise<void>((resolve) => {
        log('B');
        resolve();
      }).then(() => log('C'));
      log('D');
    },
    count: 4,
    choices: [
      ['A', 'D', 'B', 'C'],
      ['A', 'B', 'D', 'C'],
      ['A', 'B', 'C', 'D'],
    ],
    why: 'Der Executor läuft synchron. Nur der then-Callback wartet als Microtask, bis D durch ist.',
  },
  chain: {
    label: 'then-Kette',
    code: `Promise.resolve()
  .then(() => console.log('then 1'))
  .then(() => console.log('then 2'));
queueMicrotask(() => console.log('micro'));`,
    run: (log) => {
      Promise.resolve()
        .then(() => log('then 1'))
        .then(() => log('then 2'));
      queueMicrotask(() => log('micro'));
    },
    count: 3,
    choices: [
      ['then 1', 'then 2', 'micro'],
      ['micro', 'then 1', 'then 2'],
      ['then 1', 'micro', 'then 2'],
    ],
    why: 'then 2 kommt erst in die Queue, wenn then 1 gelaufen ist. Dort wartet micro schon.',
  },
  timeout: {
    label: 'Im Timeout',
    code: `setTimeout(() => {
  console.log('T1');
  Promise.resolve().then(() => console.log('P in T1'));
});
setTimeout(() => console.log('T2'));`,
    run: (log) => {
      setTimeout(() => {
        log('T1');
        Promise.resolve().then(() => log('P in T1'));
      });
      setTimeout(() => log('T2'));
    },
    count: 3,
    choices: [
      ['T1', 'P in T1', 'T2'],
      ['T1', 'T2', 'P in T1'],
      ['P in T1', 'T1', 'T2'],
    ],
    why: 'Nach jedem Task wird die Microtask Queue geleert: P in T1 läuft vor dem nächsten Task T2.',
  },
  refill: {
    label: 'Nachschub',
    code: `setTimeout(() => console.log('timeout'));
queueMicrotask(() => {
  console.log('micro 1');
  queueMicrotask(() => console.log('micro 2'));
});`,
    run: (log) => {
      setTimeout(() => log('timeout'));
      queueMicrotask(() => {
        log('micro 1');
        queueMicrotask(() => log('micro 2'));
      });
    },
    count: 3,
    choices: [
      ['micro 1', 'timeout', 'micro 2'],
      ['timeout', 'micro 1', 'micro 2'],
      ['micro 1', 'micro 2', 'timeout'],
    ],
    why: 'Auch neue Microtasks laufen noch vor dem nächsten Task. Die Queue wird ganz geleert.',
  },
} satisfies Record<string, Snippet>;

type SnippetId = keyof typeof SNIPPETS;

const OPTIONS = (Object.keys(SNIPPETS) as SnippetId[]).map((value) => ({ value, label: SNIPPETS[value].label }));

/** Führt das Beispiel echt aus und liefert die Ausgaben in der Reihenfolge, in der sie entstanden sind */
function runSnippet(s: Snippet): Promise<string[]> {
  return new Promise((done) => {
    const lines: string[] = [];
    s.run((line) => {
      lines.push(line);
      if (lines.length === s.count) done(lines);
    });
  });
}

const join = (order: string[]) => order.join(' → ');

export function ReihenfolgePlayground() {
  const [id, setId] = useState<SnippetId>('executor');
  const [guess, setGuess] = useState<number | null>(null);
  const [actual, setActual] = useState<string[] | null>(null);
  const runToken = useRef(0);
  const name = useId();
  const snippet = SNIPPETS[id];

  const reset = (next: SnippetId) => {
    runToken.current++;
    setId(next);
    setGuess(null);
    setActual(null);
  };

  const reveal = async () => {
    const token = ++runToken.current;
    const lines = await runSnippet(snippet);
    if (token === runToken.current) setActual(lines);
  };

  const correctIndex = actual ? snippet.choices.findIndex((c) => join(c) === join(actual)) : -1;

  return (
    <div className="jsel-mini">
      <Playground
        title="Reihenfolge vorhersagen"
        task={null}
        onReset={() => reset('executor')}
        controls={<Select label="Beispiel" value={id} options={OPTIONS} onChange={reset} />}
        previewLabel="Code und Tipp"
        preview={
          <div className="jsel-stage">
            <pre className="jsel-code" aria-label="Code" tabIndex={0}>
              <code>{snippet.code}</code>
            </pre>
            <fieldset className="jsel-guess">
              <legend>Dein Tipp: Welche Ausgabe?</legend>
              {snippet.choices.map((c, i) => (
                <label
                  key={join(c)}
                  className="jsel-opt"
                  data-correct={actual && i === correctIndex ? 'true' : undefined}
                  data-wrong={actual && i === guess && i !== correctIndex ? 'true' : undefined}
                >
                  <input
                    type="radio"
                    name={name}
                    checked={guess === i}
                    onChange={() => {
                      runToken.current++;
                      setGuess(i);
                      setActual(null);
                    }}
                  />
                  <span>{join(c)}</span>
                  {actual && i === correctIndex ? <span className="jsel-tag">echt</span> : null}
                </label>
              ))}
            </fieldset>
            <button type="button" className="btn btn-primary jsel-btn" onClick={reveal} disabled={guess === null}>
              Code ausführen
            </button>
          </div>
        }
        result={
          <div role="status" className="jsel-result">
            {actual ? (
              <>
                <p>
                  <strong>{guess === correctIndex ? 'Richtig.' : 'Nicht ganz.'}</strong> Ausgabe: <code>{join(actual)}</code>
                </p>
                <p>{snippet.why}</p>
              </>
            ) : (
              <p>{guess === null ? 'Wähle zuerst einen Tipp.' : 'Führe den Code aus, um deinen Tipp zu prüfen.'}</p>
            )}
          </div>
        }
      />
    </div>
  );
}
