'use client';

import { useId, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-module.css';

/*
 * Demo für javascript/module: In welcher Reihenfolge laufen Module?
 * Vier vorgegebene Modulgraphen. Die Reihenfolge berechnet evaluateGraph mit dem Ablauf aus der
 * Spezifikation (Tiefensuche: erst die Importe in ihrer Reihenfolge, dann der eigene Code; ein Modul,
 * das schon läuft oder fertig ist, wird übersprungen). Bindungen von const und let sind bis zu ihrer
 * Zeile in der Temporal Dead Zone; Lesen wirft dann einen ReferenceError.
 * Die Ausgaben aller vier Graphen sind mit echten Dateien in Node.js 24 geprüft.
 * Besucher geben nichts ein, es wird kein Code ausgeführt, der nicht hier steht.
 */

/* SIM-START */
type Op =
  | { kind: 'log'; text: string }
  | { kind: 'init'; name: string; value: string }
  | { kind: 'logImport'; name: string; from: string }
  | { kind: 'logPrice'; cents: number; fnFrom: string; fn: string; currencyFrom: string };

interface Mod {
  file: string;
  imports: string[];
  /** Function Declarations: schon beim Verknüpfen initialisiert */
  fns?: string[];
  code: string;
  ops: Op[];
}

export interface Graph {
  id: 'chain' | 'shared' | 'cycle' | 'cycleFix';
  label: string;
  entry: string;
  modules: Mod[];
}

export interface Evaluation {
  order: string[];
  logs: string[];
  error: { name: string; file: string } | null;
}

class TdzError extends Error {
  binding: string;
  file: string;
  constructor(binding: string, file: string) {
    super(binding);
    this.binding = binding;
    this.file = file;
  }
}

export function evaluateGraph(g: Graph): Evaluation {
  const mods = new Map(g.modules.map((m) => [m.file, m]));
  // Verknüpfen: alle Bindungen anlegen. undefined = noch nicht initialisiert (TDZ)
  const env = new Map<string, Map<string, string | undefined>>();
  for (const m of g.modules) {
    const e = new Map<string, string | undefined>();
    for (const op of m.ops) if (op.kind === 'init') e.set(op.name, undefined);
    for (const f of m.fns ?? []) e.set(f, 'ƒ');
    env.set(m.file, e);
  }
  const read = (file: string, name: string, inFile: string) => {
    const v = env.get(file)?.get(name);
    if (v === undefined) throw new TdzError(name, inFile);
    return v;
  };
  const status = new Map<string, 'evaluating' | 'done'>();
  const order: string[] = [];
  const logs: string[] = [];
  const visit = (file: string) => {
    if (status.has(file)) return; // läuft schon (Zyklus) oder ist fertig: nicht noch einmal
    const m = mods.get(file);
    if (!m) return;
    status.set(file, 'evaluating');
    for (const dep of m.imports) visit(dep);
    order.push(file);
    for (const op of m.ops) {
      if (op.kind === 'log') logs.push(op.text);
      else if (op.kind === 'init') env.get(file)?.set(op.name, op.value);
      else if (op.kind === 'logImport') logs.push(read(op.from, op.name, file));
      else {
        read(op.fnFrom, op.fn, file);
        const currency = read(op.currencyFrom, 'currency', op.fnFrom);
        logs.push(`${op.cents / 100} ${currency}`);
      }
    }
    status.set(file, 'done');
  };
  try {
    visit(g.entry);
    return { order, logs, error: null };
  } catch (e) {
    if (e instanceof TdzError) return { order, logs, error: { name: e.binding, file: e.file } };
    throw e;
  }
}

const cartCycle = `import { formatPrice } from './prices.js';
export const currency = 'EUR';
console.log('cart.js läuft');
console.log(formatPrice(4999));`;

const cartOps: Op[] = [
  { kind: 'init', name: 'currency', value: 'EUR' },
  { kind: 'log', text: 'cart.js läuft' },
  { kind: 'logPrice', cents: 4999, fnFrom: 'prices.js', fn: 'formatPrice', currencyFrom: 'cart.js' },
];

const formatFn = `export function formatPrice(cents) {
  return \`\${cents / 100} \${currency}\`;
}`;

export const GRAPHS: Graph[] = [
  {
    id: 'chain',
    label: 'Kette',
    entry: 'main.js',
    modules: [
      { file: 'main.js', imports: ['cart.js'], code: "import './cart.js';\nconsole.log('main.js läuft');", ops: [{ kind: 'log', text: 'main.js läuft' }] },
      { file: 'cart.js', imports: ['api.js'], code: "import './api.js';\nconsole.log('cart.js läuft');", ops: [{ kind: 'log', text: 'cart.js läuft' }] },
      { file: 'api.js', imports: [], code: "console.log('api.js läuft');", ops: [{ kind: 'log', text: 'api.js läuft' }] },
    ],
  },
  {
    id: 'shared',
    label: 'Zwei Importe',
    entry: 'main.js',
    modules: [
      {
        file: 'main.js',
        imports: ['cart.js', 'user.js'],
        code: "import './cart.js';\nimport './user.js';\nconsole.log('main.js läuft');",
        ops: [{ kind: 'log', text: 'main.js läuft' }],
      },
      { file: 'cart.js', imports: ['api.js'], code: "import './api.js';\nconsole.log('cart.js läuft');", ops: [{ kind: 'log', text: 'cart.js läuft' }] },
      { file: 'user.js', imports: ['api.js'], code: "import './api.js';\nconsole.log('user.js läuft');", ops: [{ kind: 'log', text: 'user.js läuft' }] },
      { file: 'api.js', imports: [], code: "console.log('api.js läuft');", ops: [{ kind: 'log', text: 'api.js läuft' }] },
    ],
  },
  {
    id: 'cycle',
    label: 'Zyklus',
    entry: 'cart.js',
    modules: [
      { file: 'cart.js', imports: ['prices.js'], code: cartCycle, ops: cartOps },
      {
        file: 'prices.js',
        imports: ['cart.js'],
        fns: ['formatPrice'],
        code: `import { currency } from './cart.js';\nconsole.log('prices.js läuft');\nconsole.log(currency);\n${formatFn}`,
        ops: [
          { kind: 'log', text: 'prices.js läuft' },
          { kind: 'logImport', name: 'currency', from: 'cart.js' },
        ],
      },
    ],
  },
  {
    id: 'cycleFix',
    label: 'Zyklus, repariert',
    entry: 'cart.js',
    modules: [
      { file: 'cart.js', imports: ['prices.js'], code: cartCycle, ops: cartOps },
      {
        file: 'prices.js',
        imports: ['cart.js'],
        fns: ['formatPrice'],
        code: `import { currency } from './cart.js';\nconsole.log('prices.js läuft');\n${formatFn}`,
        ops: [{ kind: 'log', text: 'prices.js läuft' }],
      },
    ],
  },
];
/* SIM-END */

const WHY: Record<Graph['id'], string> = {
  chain: 'Erst die Importe, dann der eigene Code. Deshalb läuft api.js zuerst und main.js zuletzt.',
  shared: 'api.js wird zweimal importiert, läuft aber nur einmal. Beim zweiten Import ist es schon fertig.',
  cycle: 'prices.js läuft vor cart.js. currency ist noch in der TDZ, das Lesen wirft einen ReferenceError.',
  cycleFix: 'Gleicher Zyklus, aber currency wird erst beim Aufruf gelesen. Da ist cart.js schon so weit.',
};

const OPTIONS = GRAPHS.map((g) => ({ value: g.id, label: g.label }));

export function ModuleOrderPlayground() {
  const [id, setId] = useState<Graph['id']>('chain');
  const graph = GRAPHS.find((g) => g.id === id) ?? GRAPHS[0];
  const result = evaluateGraph(graph);
  const labelId = useId();

  return (
    <div className="jsmo-mini">
      <Playground
        title="Wann läuft welches Modul?"
        onReset={() => setId('chain')}
        controls={<Select label="Modulgraph" value={id} options={OPTIONS} onChange={setId} />}
        previewLabel="Module"
        preview={
          <div className="jsmo-stage">
            <pre className="jsmo-code" aria-label={`Code der Module, Einstieg ${graph.entry}`} tabIndex={0}>
              <code>
                {graph.modules.map((m) => (
                  <span key={m.file} className="jsmo-file">
                    <span className="jsmo-file-name">
                      {`// ${m.file}`}
                      {m.file === graph.entry ? ' (Einstieg)' : ''}
                    </span>
                    {`\n${m.code}\n`}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="jsmo-result">
            <div className="jsmo-order-row">
              <span className="jsmo-label" id={labelId}>
                Läuft:
              </span>
              <ol className="jsmo-order" aria-labelledby={labelId}>
                {result.order.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ol>
            </div>
            <ul className="jsmo-console" aria-label="Konsole">
              {result.logs.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
              {result.error ? (
                <li data-error="true">{`ReferenceError: ${result.error.name} (in ${result.error.file})`}</li>
              ) : null}
            </ul>
            <p>{WHY[id]}</p>
          </div>
        }
      />
    </div>
  );
}
