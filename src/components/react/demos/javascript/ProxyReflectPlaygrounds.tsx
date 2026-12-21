'use client';

import { useMemo, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-proxy-reflect.css';

/*
 * Demo für javascript/proxy-reflect: Proxy-Werkstatt.
 * Drei vorgegebene Handler (Logging, Validierung, Standardwert) und sechs vorgegebene Operationen.
 * Bei jeder Auswahl entsteht ein frisches Ziel und ein echter Proxy. Die Operation läuft echt;
 * angezeigt werden die Traps, die wirklich aufgerufen wurden, das echte Ergebnis (oder der Fehlername),
 * die Logzeilen und das Ziel danach. Besucher geben nichts ein, es wird kein fremder Code ausgeführt.
 */

type HandlerId = 'logging' | 'validation' | 'defaults';
type OpId = 'readPrice' | 'readStock' | 'writeValid' | 'writeInvalid' | 'hasStock' | 'deleteName';
type Target = Record<string | symbol, unknown>;

const HANDLERS = [
  { value: 'logging' as const, label: 'Logging' },
  { value: 'validation' as const, label: 'Validierung' },
  { value: 'defaults' as const, label: 'Standardwert' },
];

const OPS = [
  { value: 'readPrice' as const, label: 'price lesen' },
  { value: 'readStock' as const, label: 'stock lesen' },
  { value: 'writeValid' as const, label: 'price = 3999' },
  { value: 'writeInvalid' as const, label: 'price = -500' },
  { value: 'hasStock' as const, label: "'stock' in" },
  { value: 'deleteName' as const, label: 'delete name' },
];

/** Welche Trap zu welcher Operation gehört */
const TRAP_OF: Record<OpId, string> = {
  readPrice: 'get',
  readStock: 'get',
  writeValid: 'set',
  writeInvalid: 'set',
  hasStock: 'has',
  deleteName: 'deleteProperty',
};

const OP_CODE: Record<OpId, string> = {
  readPrice: 'proxy.price;',
  readStock: 'proxy.stock;',
  writeValid: 'proxy.price = 3999;',
  writeInvalid: 'proxy.price = -500;',
  hasStock: "'stock' in proxy;",
  deleteName: 'delete proxy.name;',
};

const HANDLER_CODE: Record<HandlerId, string> = {
  logging: [
    'const handler = {',
    '  get(t, k, r) {',
    "    console.log('get', k);",
    '    return Reflect.get(t, k, r);',
    '  },',
    '  // set, has, deleteProperty: genauso',
    '};',
  ].join('\n'),
  validation: [
    'const handler = {',
    '  set(t, k, v, r) {',
    "    if (k === 'price' && v < 0)",
    "      throw new RangeError('price < 0');",
    '    return Reflect.set(t, k, v, r);',
    '  },',
    '};',
  ].join('\n'),
  defaults: [
    'const handler = {',
    '  get(t, k, r) {',
    '    // fehlt die Property? dann 0',
    '    return k in t ? Reflect.get(t, k, r) : 0;',
    '  },',
    '};',
  ].join('\n'),
};

/** Baut den echten Handler. `log` sammelt die Zeilen, die console.log ausgeben würde. */
function buildHandler(id: HandlerId, log: string[]): ProxyHandler<Target> {
  switch (id) {
    case 'logging':
      return {
        get(t, k, r) {
          log.push(`get ${String(k)}`);
          return Reflect.get(t, k, r);
        },
        set(t, k, v, r) {
          log.push(`set ${String(k)}`);
          return Reflect.set(t, k, v, r);
        },
        has(t, k) {
          log.push(`has ${String(k)}`);
          return Reflect.has(t, k);
        },
        deleteProperty(t, k) {
          log.push(`deleteProperty ${String(k)}`);
          return Reflect.deleteProperty(t, k);
        },
      };
    case 'validation':
      return {
        set(t, k, v, r) {
          if (k === 'price' && (v as number) < 0) throw new RangeError('price < 0');
          return Reflect.set(t, k, v, r);
        },
      };
    case 'defaults':
      return {
        get(t, k, r) {
          return k in t ? Reflect.get(t, k, r) : 0;
        },
      };
  }
}

/** Zeichnet auf, welche Traps des Handlers aufgerufen wurden. */
function traced(handler: ProxyHandler<Target>, calls: string[]): ProxyHandler<Target> {
  const out: Record<string, unknown> = {};
  for (const [name, fn] of Object.entries(handler)) {
    out[name] = (...args: unknown[]) => {
      calls.push(name);
      return (fn as (...a: unknown[]) => unknown)(...args);
    };
  }
  return out as ProxyHandler<Target>;
}

function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  return String(v);
}

function showTarget(t: Target): string {
  const parts = Object.entries(t).map(([k, v]) => `${k}: ${show(v)}`);
  return `{ ${parts.join(', ')} }`;
}

interface Outcome {
  calls: string[];
  result: string;
  threw: boolean;
  log: string[];
  target: string;
}

function runOp(handlerId: HandlerId, op: OpId): Outcome {
  const target: Target = { name: 'Keyboard', price: 4999 };
  const log: string[] = [];
  const calls: string[] = [];
  const proxy = new Proxy(target, traced(buildHandler(handlerId, log), calls));
  let result: unknown;
  let threw = false;
  try {
    switch (op) {
      case 'readPrice':
        result = proxy.price;
        break;
      case 'readStock':
        result = proxy.stock;
        break;
      case 'writeValid':
        result = proxy.price = 3999;
        break;
      case 'writeInvalid':
        result = proxy.price = -500;
        break;
      case 'hasStock':
        result = 'stock' in proxy;
        break;
      case 'deleteName':
        result = delete proxy.name;
        break;
    }
  } catch (err) {
    threw = true;
    result = err instanceof Error ? err.name : String(err);
  }
  return { calls, result: threw ? String(result) : show(result), threw, log, target: showTarget(target) };
}

function why(handlerId: HandlerId, op: OpId, o: Outcome): string {
  const trap = TRAP_OF[op];
  if (o.calls.length === 0) {
    if (op === 'hasStock') return 'in fragt die has-Trap, nicht get. Ohne has-Trap prüft der Proxy direkt das Ziel.';
    return `Der Handler hat keine ${trap}-Trap. Der Proxy leitet die Operation unverändert ans Ziel weiter.`;
  }
  if (handlerId === 'logging') return 'Die Trap loggt und leitet mit Reflect weiter. Das Ergebnis ist dasselbe wie ohne Proxy.';
  if (handlerId === 'validation') {
    return o.threw
      ? 'Die Trap wirft, bevor Reflect.set läuft. Das Ziel bleibt unverändert.'
      : 'Der Wert ist gültig. Reflect.set schreibt ins Ziel und gibt true zurück.';
  }
  return op === 'readStock'
    ? 'stock fehlt im Ziel. Statt undefined liefert die Trap den Standardwert 0.'
    : 'price gibt es im Ziel. Die Trap liefert den echten Wert.';
}

export function ProxyWorkshop() {
  const [handlerId, setHandlerId] = useState<HandlerId>('validation');
  const [op, setOp] = useState<OpId>('writeInvalid');
  const outcome = useMemo(() => runOp(handlerId, op), [handlerId, op]);

  const code = [
    HANDLER_CODE[handlerId],
    "const target = { name: 'Keyboard', price: 4999 };",
    'const proxy = new Proxy(target, handler);',
    OP_CODE[op],
  ].join('\n');

  return (
    <div className="jsprx-mini">
      <Playground
        title="Proxy-Werkstatt"
        onReset={() => {
          setHandlerId('validation');
          setOp('writeInvalid');
        }}
        controls={
          <div className="jsprx-controls">
            <Select label="Handler" value={handlerId} options={HANDLERS} onChange={setHandlerId} />
            <Select label="Operation" value={op} options={OPS} onChange={setOp} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="jsprx-code" aria-label="Handler und Operation" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="jsprx-result">
            <dl className="jsprx-facts">
              <dt>Trap</dt>
              <dd>{outcome.calls.length ? <code>{outcome.calls.join(', ')}</code> : 'keine, direkt ans Ziel'}</dd>
              <dt>{outcome.threw ? 'Fehler' : 'Ergebnis'}</dt>
              <dd>
                <code data-threw={outcome.threw ? 'true' : 'false'}>{outcome.result}</code>
              </dd>
              <dt>Konsole</dt>
              <dd>{outcome.log.length ? <code>{outcome.log.join(' · ')}</code> : '–'}</dd>
              <dt>Ziel</dt>
              <dd>
                <code>{outcome.target}</code>
              </dd>
            </dl>
            <p>{why(handlerId, op, outcome)}</p>
          </div>
        }
      />
    </div>
  );
}
