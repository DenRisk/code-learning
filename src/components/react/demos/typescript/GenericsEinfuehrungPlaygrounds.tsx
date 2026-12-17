'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-generics-einfuehrung.css';

/*
 * Zwei kleine Demos für typescript/generics-einfuehrung (Shop-Admin: erster Eintrag einer Liste).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Meldungen sind vorher mit dem echten Compiler
 * erzeugt (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, gegengeprüft mit tsc 7.0.2, strict,
 * Dezember 2026). Laufzeitwerte: mit Node auf denselben festen Beispieldaten ausgeführt.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Was wird aus T?                                                                          */
/* ------------------------------------------------------------------------------------------ */

type CallCase = 'searchTerms' | 'products' | 'statuses' | 'numbers' | 'literals' | 'mixed' | 'empty' | 'explicit';
type Version = 'generic' | 'any';

interface CallInfo {
  /** Argument, wie es im Aufruf steht */
  arg: string;
  /** Explizites Type Argument (nur generische Version) */
  typeArg?: string;
  /** Deklaration des Arguments, falls es eine Variable ist */
  decl?: string;
  /** Quick Info des Aufrufs (geprüft): T, Parameter, Rückgabe */
  t: string;
  param: string;
  ret: string;
  why: string;
}

const CALLS: Record<CallCase, CallInfo> = {
  searchTerms: {
    arg: 'searchTerms',
    decl: 'searchTerms: string[]',
    t: 'string',
    param: 'string[]',
    ret: 'string | undefined',
    why: 'searchTerms ist string[]. TypeScript legt string[] neben T[] und liest ab: T = string.',
  },
  products: {
    arg: 'products',
    decl: 'products: Product[]',
    t: 'Product',
    param: 'Product[]',
    ret: 'Product | undefined',
    why: 'Gleiche Funktion, anderes Argument: Jetzt ist T = Product, und die Rückgabe kennt name und price.',
  },
  statuses: {
    arg: 'statuses',
    decl: 'statuses: OrderStatus[]',
    t: 'OrderStatus',
    param: 'OrderStatus[]',
    ret: 'OrderStatus | undefined',
    why: 'Auch ein Union-Typ wird als Ganzes übernommen: T = OrderStatus.',
  },
  numbers: {
    arg: '[1042, 1043]',
    t: 'number',
    param: 'number[]',
    ret: 'number | undefined',
    why: 'Aus einem Array-Literal mit Zahlen leitet TypeScript number ab, nicht 1042 | 1043.',
  },
  literals: {
    arg: "['open', 'paid']",
    t: 'string',
    param: 'string[]',
    ret: 'string | undefined',
    why: 'Auch Strings im Array-Literal werden zum allgemeinen Typ string. Die Werte passen zwar zu OrderStatus, aber das weiß TypeScript hier nicht.',
  },
  mixed: {
    arg: "[1042, 'open']",
    t: 'string | number',
    param: '(string | number)[]',
    ret: 'string | number | undefined',
    why: 'Zahl und String im selben Array: Der Elementtyp ist die Union aus beiden, also auch T.',
  },
  empty: {
    arg: '[]',
    t: 'never',
    param: 'never[]',
    ret: 'undefined',
    why: 'Ein leeres Array liefert keinen Elementtyp. T wird never, und übrig bleibt undefined. Zur Laufzeit stimmt das sogar.',
  },
  explicit: {
    arg: "['open', 'paid']",
    typeArg: 'OrderStatus',
    t: 'OrderStatus',
    param: 'OrderStatus[]',
    ret: 'OrderStatus | undefined',
    why: 'Hier gibst du T selbst vor (Type Argument). TypeScript leitet nichts ab, sondern prüft die Elemente gegen OrderStatus.',
  },
};

const CALL_OPTIONS: { value: CallCase; label: string }[] = (Object.keys(CALLS) as CallCase[]).map((id) => {
  const c = CALLS[id];
  return { value: id, label: `firstItem${c.typeArg ? `<${c.typeArg}>` : ''}(${c.arg})` };
});

const VERSION_OPTIONS: { value: Version; label: string }[] = [
  { value: 'generic', label: 'firstItem<T>' },
  { value: 'any', label: 'firstAny' },
];

export function InferenzPickerPlayground() {
  const [id, setId] = useState<CallCase>('products');
  const [version, setVersion] = useState<Version>('generic');
  const c = CALLS[id];
  const generic = version === 'generic';

  const signature = generic ? 'function firstItem<T>(items: T[]): T | undefined' : 'function firstAny(items: any[]): any';
  const call = generic ? `firstItem${c.typeArg ? `<${c.typeArg}>` : ''}(${c.arg})` : `firstAny(${c.arg})`;
  const code = `${signature}\n${c.decl ? `// ${c.decl}\n` : ''}const first = ${call};`;

  const t = generic ? c.t : 'kein T';
  const param = generic ? c.param : 'any[]';
  const ret = generic ? c.ret : 'any';
  const why = generic
    ? c.why
    : `firstAny hat keinen Typparameter. Egal was du übergibst, die Rückgabe ist any.${c.typeArg ? ' Ein Type Argument wie <OrderStatus> gibt es hier nicht.' : ''}`;

  return (
    <div className="tge-mini">
      <Playground
        title="Was wird aus T?"
        task={<p>Wähle einen Aufruf. Welcher Typ landet in T, im Parameter und in der Rückgabe?</p>}
        onReset={() => {
          setId('products');
          setVersion('generic');
        }}
        controls={
          <>
            <Select label="Aufruf" value={id} options={CALL_OPTIONS} onChange={setId} />
            <Segmented label="Funktion" value={version} options={VERSION_OPTIONS} onChange={setVersion} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tge-stack">
            <pre className="tge-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <dl className="tge-slots" aria-label="Abgeleitete Typen">
              <div className="tge-slot" data-kind={generic ? 'generic' : 'any'}>
                <dt>T</dt>
                <dd>{t}</dd>
              </div>
              <div className="tge-slot" data-kind={generic ? 'generic' : 'any'}>
                <dt>items</dt>
                <dd>{param}</dd>
              </div>
              <div className="tge-slot" data-kind={generic ? 'generic' : 'any'}>
                <dt>Rückgabe</dt>
                <dd>{ret}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status" className="tge-result">
            <p>
              <span className="sr-only">{`T: ${t}, items: ${param}, Rückgabe: ${ret}. `}</span>
              {why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. any, unknown oder T: Wer findet den Fehler?                                              */
/* ------------------------------------------------------------------------------------------ */

type Impl = 'any' | 'unknown' | 'generic';
type Access = 'name' | 'typo' | 'toFixed' | 'toUpperCase';
type Kind = 'good' | 'bad' | 'blocked';

const IMPL_OPTIONS: { value: Impl; label: string }[] = [
  { value: 'any', label: 'any' },
  { value: 'unknown', label: 'unknown' },
  { value: 'generic', label: '<T>' },
];

const ACCESS: Record<Access, { expr: string; label: string; runtime: string }> = {
  name: { expr: 'first?.name', label: 'first?.name', runtime: "'Tasse'" },
  typo: { expr: 'first?.nmae', label: 'first?.nmae (Tippfehler)', runtime: 'undefined' },
  toFixed: { expr: 'first?.price.toFixed(2)', label: 'first?.price.toFixed(2)', runtime: "'1299.00'" },
  toUpperCase: {
    expr: 'first?.price.toUpperCase()',
    label: 'first?.price.toUpperCase()',
    runtime: 'TypeError: first?.price.toUpperCase is not a function',
  },
};

const ACCESS_OPTIONS = (Object.keys(ACCESS) as Access[]).map((id) => ({ value: id, label: ACCESS[id].label }));

interface Verdict {
  /** Typ (ohne Fehler) oder Fehlercode */
  compiler: string;
  /** Meldung des Compilers, falls Fehler */
  message?: string;
  why: string;
}

const PROP_ON_EMPTY = (p: string) => `Property '${p}' does not exist on type '{}'.`;

/** Geprüft mit Twoslash (6.0.3) und tsc 7.0.2 */
const VERDICTS: Record<Impl, Record<Access, Verdict>> = {
  any: {
    name: { compiler: 'any', why: 'Läuft, aber nur zufällig richtig: Der Compiler hat nichts geprüft.' },
    typo: { compiler: 'any', why: 'Kein Fehler beim Build. Zur Laufzeit steht undefined statt des Namens in der Kachel.' },
    toFixed: { compiler: 'any', why: 'Läuft. Ob price wirklich eine Zahl ist, hat niemand geprüft.' },
    toUpperCase: { compiler: 'any', why: 'Kein Fehler beim Build, aber ein Absturz im Browser: price ist eine Zahl.' },
  },
  unknown: {
    name: { compiler: 'TS2339', message: PROP_ON_EMPTY('name'), why: 'Sicher, aber unpraktisch: Auch richtiger Code scheitert. Nach ?. bleibt {}, ein Typ ohne bekannte Eigenschaften.' },
    typo: { compiler: 'TS2339', message: PROP_ON_EMPTY('nmae'), why: 'Gemeldet, aber nicht wegen des Tippfehlers: unknown sperrt jeden Zugriff.' },
    toFixed: { compiler: 'TS2339', message: PROP_ON_EMPTY('price'), why: 'Auch richtiger Code scheitert. Du müsstest erst prüfen.' },
    toUpperCase: { compiler: 'TS2339', message: PROP_ON_EMPTY('price'), why: 'Gemeldet, aber nur pauschal, wie jeder Zugriff.' },
  },
  generic: {
    name: { compiler: 'string | undefined', why: 'Geprüft und richtig: first ist Product | undefined, name ist ein string.' },
    typo: { compiler: 'TS2339', message: "Property 'nmae' does not exist on type 'Product'.", why: 'Der Tippfehler fällt beim Build auf, mit dem richtigen Typ in der Meldung.' },
    toFixed: { compiler: 'string | undefined', why: 'Geprüft: price ist number, toFixed liefert string.' },
    toUpperCase: { compiler: 'TS2339', message: "Property 'toUpperCase' does not exist on type 'number'.", why: 'Der Absturz wird zum Fehler beim Build.' },
  },
};

const FN_NAME: Record<Impl, string> = { any: 'firstAny', unknown: 'firstUnknown', generic: 'firstItem' };
const FN_TYPE: Record<Impl, string> = { any: 'any', unknown: 'unknown', generic: 'Product | undefined' };

export function AnyUnknownGenericPlayground() {
  const [impl, setImpl] = useState<Impl>('any');
  const [access, setAccess] = useState<Access>('typo');
  const v = VERDICTS[impl][access];
  const a = ACCESS[access];
  const isError = v.compiler.startsWith('TS');
  const compilerKind: Kind = impl === 'any' ? 'bad' : impl === 'unknown' ? 'blocked' : 'good';
  const runtimeKind: Kind = isError ? 'blocked' : a.runtime.startsWith('TypeError') || access === 'typo' ? 'bad' : 'good';

  const code = `// products = [{ id: 3, name: 'Tasse', price: 1299 }]\nconst first = ${FN_NAME[impl]}(products); // ${FN_TYPE[impl]}\nconst result = ${a.expr};`;
  const compilerText = isError ? `${v.compiler}: ${v.message}` : `Typ: ${v.compiler}`;
  const runtimeText = isError ? `${a.runtime} (wenn man den Fehler ignoriert)` : a.runtime;

  return (
    <div className="tge-mini">
      <Playground
        title="Wer findet den Fehler?"
        task={<p>Drei Fassungen von first: Fällt der Fehler beim Build auf, im Browser oder nie?</p>}
        onReset={() => {
          setImpl('any');
          setAccess('typo');
        }}
        controls={
          <>
            <Segmented label="Typ von first" value={impl} options={IMPL_OPTIONS} onChange={setImpl} />
            <Select label="Zugriff" value={access} options={ACCESS_OPTIONS} onChange={setAccess} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tge-stack">
            <pre className="tge-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <div className="tge-verdicts">
              <div className="tge-verdict" data-kind={compilerKind}>
                <p className="tge-verdict-head">Compiler (Build)</p>
                <code>{v.compiler}</code>
                {isError && <span className="tge-msg">{v.message}</span>}
              </div>
              <div className="tge-verdict" data-kind={runtimeKind}>
                <p className="tge-verdict-head">{isError ? 'Laufzeit (falls ignoriert)' : 'Laufzeit (Browser)'}</p>
                <code>{a.runtime}</code>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status" className="tge-result">
            <p>
              <span className="sr-only">{`Compiler: ${compilerText}. Laufzeit: ${runtimeText}. `}</span>
              {v.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
