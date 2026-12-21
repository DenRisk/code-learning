'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-funktionale-programmierung.css';

/*
 * Demo für javascript/funktionale-programmierung: „Ändert es das Original?“
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Der Besucher wählt nur eine von zehn fest
 * eingebauten Operationen. Jede läuft als echtes JavaScript im Browser auf einem frisch
 * erzeugten Array. Rückgabe, Original danach und Referenzvergleich werden daraus berechnet.
 * Die Erklärtexte sind mit Node.js 24 gegen dieselben Arrays geprüft.
 */

type OpId =
  | 'sort'
  | 'toSorted'
  | 'reverse'
  | 'toReversed'
  | 'splice'
  | 'toSpliced'
  | 'index'
  | 'with'
  | 'flat'
  | 'flatMap';

interface Op {
  label: string;
  code: string;
  /** Frisches Original, bei jedem Aufruf neu */
  make: () => unknown[];
  /** Die Operation selbst, als echtes JavaScript */
  run: (arr: unknown[]) => unknown;
  why: string;
}

const items = () => ['Keyboard', 'Mouse', 'Cable'];

const OPS: Record<OpId, Op> = {
  sort: {
    label: 'sort',
    code: 'const prices = [4999, 899, 2499];\nconst result = prices.sort((a, b) => a - b);',
    make: () => [4999, 899, 2499],
    run: (a) => (a as number[]).sort((x, y) => x - y),
    why: 'sort sortiert das Original an Ort und Stelle und gibt genau dieses Array zurück.',
  },
  toSorted: {
    label: 'toSorted',
    code: 'const prices = [4999, 899, 2499];\nconst result = prices.toSorted((a, b) => a - b);',
    make: () => [4999, 899, 2499],
    run: (a) => (a as number[]).toSorted((x, y) => x - y),
    why: 'toSorted (seit ES2023) sortiert eine Kopie. Das Original behält seine Reihenfolge.',
  },
  reverse: {
    label: 'reverse',
    code: "const items = ['Keyboard', 'Mouse', 'Cable'];\nconst result = items.reverse();",
    make: items,
    run: (a) => a.reverse(),
    why: 'reverse dreht das Original um und gibt dieselbe Referenz zurück.',
  },
  toReversed: {
    label: 'toReversed',
    code: "const items = ['Keyboard', 'Mouse', 'Cable'];\nconst result = items.toReversed();",
    make: items,
    run: (a) => a.toReversed(),
    why: 'toReversed (seit ES2023) liefert ein neues, umgedrehtes Array.',
  },
  splice: {
    label: 'splice',
    code: "const items = ['Keyboard', 'Mouse', 'Cable'];\nconst result = items.splice(1, 1);",
    make: items,
    run: (a) => a.splice(1, 1),
    why: 'splice entfernt aus dem Original und gibt nur die entfernten Elemente zurück.',
  },
  toSpliced: {
    label: 'toSpliced',
    code: "const items = ['Keyboard', 'Mouse', 'Cable'];\nconst result = items.toSpliced(1, 1);",
    make: items,
    run: (a) => a.toSpliced(1, 1),
    why: 'toSpliced (seit ES2023) gibt das neue Array ohne Mouse zurück. Das Original bleibt.',
  },
  index: {
    label: 'items[1] = …',
    code: "const items = ['Keyboard', 'Mouse', 'Cable'];\nconst result = (items[1] = 'Monitor');",
    make: items,
    run: (a) => (a[1] = 'Monitor'),
    why: 'Die Zuweisung ändert das Original. Ihr Ausdruck hat nur den zugewiesenen Wert.',
  },
  with: {
    label: 'with',
    code: "const items = ['Keyboard', 'Mouse', 'Cable'];\nconst result = items.with(1, 'Monitor');",
    make: items,
    run: (a) => a.with(1, 'Monitor'),
    why: 'with (seit ES2023) ersetzt ein Element in einer Kopie.',
  },
  flat: {
    label: 'flat',
    code: "const sizes = [['S'], ['M', ['L']]];\nconst result = sizes.flat();",
    make: () => [['S'], ['M', ['L']]],
    run: (a) => a.flat(),
    why: "Neues Array, nur eine Ebene ausgepackt: ['L'] bleibt ein Array.",
  },
  flatMap: {
    label: 'flatMap',
    code: "const terms = ['usb cable', 'mouse'];\nconst result = terms.flatMap((t) => t.split(' '));",
    make: () => ['usb cable', 'mouse'],
    run: (a) => (a as string[]).flatMap((q) => q.split(' ')),
    why: 'flatMap ist map plus flat(): neues Array, Original bleibt.',
  },
};

const OP_ORDER: OpId[] = ['sort', 'toSorted', 'reverse', 'toReversed', 'splice', 'toSpliced', 'index', 'with', 'flat', 'flatMap'];
const OP_OPTIONS = OP_ORDER.map((id) => ({ value: id, label: OPS[id].label }));

/** Wert so zeigen, wie die Konsole ihn ungefähr zeigt */
function show(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  if (typeof v === 'string') return `'${v}'`;
  return String(v);
}

/** Name des Original-Arrays aus der ersten Codezeile, z. B. 'prices' */
function arrayName(code: string): string {
  return /const (\w+)/.exec(code)?.[1] ?? 'original';
}

interface Outcome {
  before: string;
  result: string;
  after: string;
  changed: boolean;
  same: boolean;
  error: string;
}

function runOp(id: OpId): Outcome {
  const op = OPS[id];
  const original = op.make();
  const before = show(original);
  try {
    const result = op.run(original);
    const after = show(original);
    return { before, result: show(result), after, changed: after !== before, same: result === original, error: '' };
  } catch (e) {
    // Sehr alte Browser kennen die Methoden aus ES2023 nicht
    return { before, result: '–', after: show(original), changed: false, same: false, error: e instanceof Error ? e.name : 'Fehler' };
  }
}

export function OriginalCheckPlayground() {
  const [id, setId] = useState<OpId>('sort');
  const op = OPS[id];
  const r = runOp(id);
  return (
    <div className="jsfp-mini">
      <Playground
        title="Ändert es das Original?"
        task={null}
        onReset={() => setId('sort')}
        controls={<Select label="Methode" value={id} options={OP_OPTIONS} onChange={setId} />}
        previewLabel="Code"
        preview={
          <pre className="jsfp-code" aria-label="Code" tabIndex={0}>
            <code>{op.code}</code>
          </pre>
        }
        result={
          <div role="status" className="jsfp-result">
            {r.error ? (
              <p>
                Dein Browser kennt diese Methode nicht: <strong>{r.error}</strong>
              </p>
            ) : (
              <>
                <dl className="jsfp-rows">
                  <div>
                    <dt>result</dt>
                    <dd>
                      <code>{r.result}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>vorher</dt>
                    <dd>
                      <code>{r.before}</code>
                    </dd>
                  </div>
                  <div>
                    <dt>nachher</dt>
                    <dd>
                      <code>{r.after}</code>{' '}
                      <span className="jsfp-tag" data-v={r.changed ? 'bad' : 'good'}>
                        {r.changed ? 'verändert' : 'unverändert'}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>gleich?</dt>
                    <dd>
                      <code>
                        result === {arrayName(op.code)}: {String(r.same)}
                      </code>
                    </dd>
                  </div>
                </dl>
                <p className="jsfp-why">{op.why}</p>
              </>
            )}
          </div>
        }
        note={<>Live im Browser ausgeführt, jedes Mal auf einem frischen Array.</>}
      />
    </div>
  );
}
