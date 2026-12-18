'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-objekte-typisieren.css';

/*
 * Zwei kleine Modelle für typescript/objekte-typisieren. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Fehlermeldung wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering) und mit `tsc` 7.1.2 (strict, alle Meldungen gleich), Dezember 2026.
 * Die Laufzeitwerte mit Node.js.
 * 1. Modifikatoren: Was erlauben `salePrice: number`, `salePrice?: number`, `| undefined` und `readonly`?
 * 2. Index Signature: Lagerbestand per SKU nachschlagen, Compiler und Laufzeit nebeneinander.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Modifikatoren                                                                            */
/* ------------------------------------------------------------------------------------------ */

type DeclId = 'req' | 'opt' | 'und' | 'ro';
type OpId = 'missing' | 'undef' | 'read' | 'write';

const DECLS: Record<DeclId, { label: string; code: string }> = {
  req: { label: 'Pflicht', code: 'salePrice: number;' },
  opt: { label: 'optional (?)', code: 'salePrice?: number;' },
  und: { label: '| undefined', code: 'salePrice: number | undefined;' },
  ro: { label: 'readonly', code: 'readonly salePrice: number;' },
};

const MISSING = "TS2741: Property 'salePrice' is missing in type '{ id: number; price: number; }' but required in type 'Product'.";
const UNDEF = "TS2322: Type 'undefined' is not assignable to type 'number'.";
const RO = "TS2540: Cannot assign to 'salePrice' because it is a read-only property.";

interface ModOp {
  label: string;
  code: string;
  needsDeclare: boolean;
  compile: Record<DeclId, string | null>;
  type?: Record<DeclId, string>;
  runtime: string;
}

const MOD_OPS: Record<OpId, ModOp> = {
  missing: {
    label: 'Objekt ohne salePrice',
    code: 'const mug: Product = { id: 1, price: 1299 };',
    needsDeclare: false,
    compile: { req: MISSING, opt: null, und: MISSING, ro: MISSING },
    runtime: "'salePrice' in mug → false",
  },
  undef: {
    label: 'salePrice: undefined',
    code: 'const mug: Product = { id: 1, price: 1299, salePrice: undefined };',
    needsDeclare: false,
    compile: { req: UNDEF, opt: null, und: null, ro: UNDEF },
    runtime: "'salePrice' in mug → true, Wert undefined",
  },
  read: {
    label: 'mug.salePrice lesen',
    code: 'const sale = mug.salePrice;',
    needsDeclare: true,
    compile: { req: null, opt: null, und: null, ro: null },
    type: { req: 'number', opt: 'number | undefined', und: 'number | undefined', ro: 'number' },
    runtime: 'der Wert im Objekt, undefined wenn er fehlt',
  },
  write: {
    label: 'mug.salePrice = 999',
    code: 'mug.salePrice = 999;',
    needsDeclare: true,
    compile: { req: null, opt: null, und: null, ro: RO },
    runtime: 'mug.salePrice → 999',
  },
};

const DECL_OPTIONS = (Object.keys(DECLS) as DeclId[]).map((id) => ({ value: id, label: DECLS[id].label }));
const MOD_OP_OPTIONS = (Object.keys(MOD_OPS) as OpId[]).map((id) => ({ value: id, label: MOD_OPS[id].label }));

function modSummary(decl: DeclId, op: OpId, err: string | null): string {
  if (op === 'missing') {
    return err
      ? 'Der Schlüssel muss dastehen. Auch | undefined ändert daran nichts.'
      : 'Nur das Fragezeichen erlaubt, dass der Schlüssel fehlt.';
  }
  if (op === 'undef') {
    return err
      ? 'undefined gehört nicht zum Typ number.'
      : decl === 'opt'
        ? 'Erlaubt: Unter strict nimmt ? auch undefined an (nicht mit exactOptionalPropertyTypes).'
        : 'Erlaubt: Die Eigenschaft steht da, ihr Wert ist undefined.';
  }
  if (op === 'read') {
    return decl === 'opt' || decl === 'und'
      ? 'Beim Lesen kommt undefined dazu: vor dem Rechnen prüfen oder ?? nutzen.'
      : 'Der Compiler geht davon aus, dass immer eine Zahl drinsteht.';
  }
  return err
    ? 'Nur der Compiler verbietet das. Im JavaScript ist readonly gelöscht.'
    : 'Erlaubt, der Wert wird gegen number geprüft.';
}

export function ModifierPlayground() {
  const [decl, setDecl] = useState<DeclId>('opt');
  const [opId, setOpId] = useState<OpId>('missing');
  const op = MOD_OPS[opId];
  const err = op.compile[decl];

  return (
    <div className="tsot-mini">
      <Playground
        title="salePrice: vier Varianten"
        task={<p>Deklaration und Aktion wählen: Was sagt der Compiler, was tut JavaScript?</p>}
        onReset={() => {
          setDecl('opt');
          setOpId('missing');
        }}
        controls={
          <div className="tsot-ctl tsot-ctl-2">
            <Select label="Deklaration" value={decl} options={DECL_OPTIONS} onChange={setDecl} />
            <Select label="Aktion" value={opId} options={MOD_OP_OPTIONS} onChange={setOpId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsot-split">
            <pre className="tsot-code" aria-label="Code">
              <code>
                <span className="tsot-kw">type</span> Product = {'{'} id: number; price: number;{'\n'}
                {'  '}
                <span className="tsot-new">{DECLS[decl].code}</span>
                {' }'}
                {'\n'}
                {op.needsDeclare ? (
                  <>
                    <span className="tsot-kw">declare const</span> mug: Product;{'\n'}
                  </>
                ) : null}
                <span className="tsot-new">{op.code}</span>
              </code>
            </pre>
            <div className="tsot-panes">
              <div className="tsot-pane" data-state={err ? 'bad' : 'ok'}>
                <p className="tsot-pane-head">Compile Time (tsc)</p>
                <p className="tsot-msg">
                  {err ?? (
                    <>
                      kein Fehler
                      {op.type ? (
                        <>
                          {' · sale: '}
                          <code>{op.type[decl]}</code>
                        </>
                      ) : null}
                    </>
                  )}
                </p>
              </div>
              <div className="tsot-pane" data-state="run">
                <p className="tsot-pane-head">Runtime (JavaScript)</p>
                <p className="tsot-msg">{op.runtime}</p>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{modSummary(decl, opId, err)}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Index Signature                                                                          */
/* ------------------------------------------------------------------------------------------ */

type StockTypeId = 'fixed' | 'index' | 'nuia';
type AccessId = 'known' | 'unknown' | 'variable' | 'write';

const STOCK_TYPES: Record<StockTypeId, { label: string; code: string }> = {
  fixed: { label: 'feste Schlüssel', code: "type Stock = { 'A-100': number; 'B-200': number };" },
  index: { label: 'Index Signature', code: 'type Stock = { [sku: string]: number };' },
  nuia: {
    label: 'Index Signature + noUncheckedIndexedAccess',
    code: '// noUncheckedIndexedAccess: true\ntype Stock = { [sku: string]: number };',
  },
};

const noIndex = (expr: string) =>
  `TS7053: Element implicitly has an 'any' type because expression of type '${expr}' can't be used to index type 'Stock'.`;

interface Access {
  label: string;
  code: string;
  compile: Record<StockTypeId, string | null>;
  type?: Record<StockTypeId, string>;
  runtime: string;
}

const ACCESS: Record<AccessId, Access> = {
  known: {
    label: "stock['A-100']",
    code: "const n = stock['A-100'];",
    compile: { fixed: null, index: null, nuia: null },
    type: { fixed: 'number', index: 'number', nuia: 'number | undefined' },
    runtime: 'n → 12',
  },
  unknown: {
    label: "stock['Z-999']",
    code: "const n = stock['Z-999'];",
    compile: { fixed: noIndex('"Z-999"'), index: null, nuia: null },
    type: { fixed: 'any', index: 'number', nuia: 'number | undefined' },
    runtime: 'n → undefined',
  },
  variable: {
    label: 'stock[sku] (Suchfeld)',
    code: "const n = stock[sku]; // sku = 'a-100'",
    compile: { fixed: noIndex('string'), index: null, nuia: null },
    type: { fixed: 'any', index: 'number', nuia: 'number | undefined' },
    runtime: "n → undefined (Schlüssel klein geschrieben)",
  },
  write: {
    label: "stock['C-300'] = 5",
    code: "stock['C-300'] = 5;",
    compile: { fixed: noIndex('"C-300"'), index: null, nuia: null },
    runtime: "stock → { 'A-100': 12, 'B-200': 0, 'C-300': 5 }",
  },
};

const STOCK_OPTIONS = (Object.keys(STOCK_TYPES) as StockTypeId[]).map((id) => ({ value: id, label: STOCK_TYPES[id].label }));
const ACCESS_OPTIONS = (Object.keys(ACCESS) as AccessId[]).map((id) => ({ value: id, label: ACCESS[id].label }));

function indexSummary(t: StockTypeId, a: AccessId): string {
  if (t === 'fixed') {
    return a === 'known'
      ? 'Bekannter Schlüssel, genauer Typ. Tippfehler fallen auf.'
      : 'Feste Schlüssel: Unbekannte SKUs sind ein Fehler.';
  }
  if (a === 'write') return 'Jeder String-Schlüssel ist erlaubt, der Wert muss eine Zahl sein.';
  if (t === 'index') {
    return a === 'known'
      ? 'Jeder Schlüssel liefert number. Hier stimmt das.'
      : 'Compiler: number, Laufzeit: undefined. Die Signatur verspricht jeden Schlüssel.';
  }
  return 'Jeder Zugriff ist number | undefined, auch bei vorhandenen Schlüsseln: ehrlich, aber immer prüfen.';
}

export function IndexSignaturePlayground() {
  const [typeId, setTypeId] = useState<StockTypeId>('index');
  const [accessId, setAccessId] = useState<AccessId>('unknown');
  const a = ACCESS[accessId];
  const err = a.compile[typeId];

  return (
    <div className="tsot-mini">
      <Playground
        title="Lagerbestand nachschlagen"
        task={<p>Typ und Zugriff wählen: Stimmen Compiler und Laufzeit überein?</p>}
        onReset={() => {
          setTypeId('index');
          setAccessId('unknown');
        }}
        controls={
          <div className="tsot-ctl tsot-ctl-2">
            <Select label="Typ" value={typeId} options={STOCK_OPTIONS} onChange={setTypeId} />
            <Select label="Zugriff" value={accessId} options={ACCESS_OPTIONS} onChange={setAccessId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsot-split">
            <pre className="tsot-code" aria-label="Code">
              <code>
                {STOCK_TYPES[typeId].code}
                {'\n'}
                <span className="tsot-kw">const</span> stock: Stock = {"{ 'A-100': 12, 'B-200': 0 };"}
                {'\n'}
                <span className="tsot-new">{a.code}</span>
              </code>
            </pre>
            <div className="tsot-panes">
              <div className="tsot-pane" data-state={err ? 'bad' : 'ok'}>
                <p className="tsot-pane-head">Compile Time (tsc)</p>
                <p className="tsot-msg">
                  {err ? <>{err}</> : 'kein Fehler'}
                  {a.type ? (
                    <>
                      {' · n: '}
                      <code>{a.type[typeId]}</code>
                    </>
                  ) : null}
                </p>
              </div>
              <div className="tsot-pane" data-state="run">
                <p className="tsot-pane-head">Runtime (JavaScript, läuft auch bei Fehler)</p>
                <p className="tsot-msg">{a.runtime}</p>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{indexSummary(typeId, accessId)}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
