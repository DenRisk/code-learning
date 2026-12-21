'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-values-references.css';

/*
 * Demo für javascript/values-references.
 * Jede Variante ist eine echte Funktion, die auf einem frisch erzeugten Array läuft.
 * Ob mutiert oder neu zugewiesen wurde und was der Aufrufer sieht, rechnet die Demo
 * aus den echten Arrays aus (Vergleich mit ===, Inhalt vorher und nachher).
 * Besucher wählen nur aus vorgegebenen Varianten, es wird keine Eingabe ausgeführt.
 */

type OpId = 'push' | 'index' | 'length' | 'assign' | 'empty' | 'concat';

/** Jede Variante bekommt das Array des Aufrufers und gibt zurück, worauf `items` am Ende zeigt. */
const OPS: Record<OpId, { line: string; run: (items: string[]) => string[] }> = {
  push: {
    line: "items.push('Mouse');",
    run: (items) => {
      items.push('Mouse');
      return items;
    },
  },
  index: {
    line: "items[0] = 'Mouse';",
    run: (items) => {
      items[0] = 'Mouse';
      return items;
    },
  },
  length: {
    line: 'items.length = 0;',
    run: (items) => {
      items.length = 0;
      return items;
    },
  },
  assign: {
    line: "items = ['Mouse'];",
    run: (items) => {
      items = ['Mouse'];
      return items;
    },
  },
  empty: {
    line: 'items = [];',
    run: (items) => {
      items = [];
      return items;
    },
  },
  concat: {
    line: "items = items.concat('Mouse');",
    run: (items) => {
      items = items.concat('Mouse');
      return items;
    },
  },
};

const OP_OPTIONS = (Object.keys(OPS) as OpId[]).map((id) => ({ value: id, label: OPS[id].line }));

/** So, wie Chrome ein kurzes String-Array in der Konsole zeigt */
const show = (arr: string[]) => `[${arr.map((s) => `'${s}'`).join(', ')}]`;

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/g).map((part, i) =>
        part.startsWith('`') && part.endsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export function WerSiehtDieAenderungPlayground() {
  const [id, setId] = useState<OpId>('push');
  const op = OPS[id];

  // Wie im echten Code: ein frisches Array des Aufrufers, dann der Aufruf
  const myCart = ['Keyboard'];
  const before = show(myCart);
  const local = op.run(myCart);
  const reassigned = local !== myCart;
  const after = show(myCart);
  const mutated = after !== before;

  const kind = reassigned ? 'Neuzuweisung' : 'Mutation';
  const why = reassigned
    ? `\`items\` zeigt jetzt auf ein neues Array #2. \`myCart\` zeigt weiter auf #1, und #1 ist ${mutated ? 'verändert' : 'unverändert'}.`
    : `Das Array #1 selbst hat sich geändert. \`myCart\` zeigt auch auf #1, also sieht der Aufrufer es.`;

  return (
    <div className="jsvr-mini">
      <Playground
        title="Wer sieht die Änderung?"
        task={<p>Wähle die Zeile in der Funktion. Was zeigt danach die Konsole?</p>}
        onReset={() => setId('push')}
        controls={<Select label="Zeile in update" value={id} options={OP_OPTIONS} onChange={setId} />}
        previewLabel="Speicher"
        preview={
          <div className="jsvr-stage">
            <pre className="jsvr-code" aria-label="Code mit Ausgabe" tabIndex={0}>
              <code>
                {"const myCart = ['Keyboard'];\nfunction update(items) {\n  "}
                <mark className="jsvr-line">{op.line}</mark>
                {'\n}\nupdate(myCart);\nconsole.log(myCart);\n'}
                <span className="jsvr-res">{`// ${after}`}</span>
              </code>
            </pre>
            <div className="jsvr-mem" aria-label="Speicher am Ende von update">
              <dl className="jsvr-vars">
                <div>
                  <dt>myCart</dt>
                  <dd>
                    <span className="jsvr-ref" data-c="1">
                      → #1
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>items</dt>
                  <dd>
                    <span className="jsvr-ref" data-c={reassigned ? '2' : '1'}>
                      {reassigned ? '→ #2' : '→ #1'}
                    </span>
                  </dd>
                </div>
              </dl>
              <ul className="jsvr-objs">
                <li data-c="1" data-changed={mutated ? 'true' : undefined}>
                  <span className="jsvr-id">#1</span> <code>{after}</code>
                  {mutated && <span className="jsvr-tag">geändert</span>}
                </li>
                {reassigned && (
                  <li data-c="2">
                    <span className="jsvr-id">#2</span> <code>{show(local)}</code>
                    <span className="jsvr-tag">neu</span>
                  </li>
                )}
              </ul>
            </div>
          </div>
        }
        result={
          <div role="status" className="jsvr-result">
            <p>
              <strong>{kind}.</strong> <Rich text={why} />
            </p>
            <span className="sr-only">{`Konsole: ${after}.`}</span>
          </div>
        }
        note={<>Echtes JavaScript im Browser: Jede Variante läuft als Funktion auf einem neuen Array.</>}
      />
    </div>
  );
}
