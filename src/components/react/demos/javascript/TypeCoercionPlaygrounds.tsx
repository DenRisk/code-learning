'use client';

import { Fragment, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-type-coercion.css';

/*
 * Zwei kleine Demos für javascript/type-coercion.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Alle Werte sind fest eingebaut, die Ergebnisse
 * rechnet echtes JavaScript mit genau diesen Werten aus. Die Schritte im Coercion-Rechner kommen aus
 * einer kleinen Regeltabelle nach der Spezifikation (ToPrimitive, ToNumber, ToString, IsLooselyEqual,
 * IsLessThan). Für alle 405 Kombinationen mit node geprüft: Regeltabelle und echtes Ergebnis stimmen überein.
 */

/** `code` in Backticks als <code> darstellen */
function rich(text: string): ReactNode {
  return text.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : <Fragment key={i}>{part}</Fragment>));
}

/* LOGIC START */

type ValKey = 'str5' | 'num2' | 'empty' | 'abc' | 'yes' | 'nul' | 'undef' | 'arr' | 'obj';
type Op = '+' | '-' | '*' | '==' | '<';
type Hint = 'default' | 'number';
type Prim = string | number | boolean | null | undefined;

/** Vorgegebene Werte. Objekte entstehen bei jedem Aufruf neu, wie zwei Literale im Code. */
const VALUES: Record<ValKey, { code: string; make: () => unknown }> = {
  str5: { code: "'5'", make: () => '5' },
  num2: { code: '2', make: () => 2 },
  empty: { code: "''", make: () => '' },
  abc: { code: "'abc'", make: () => 'abc' },
  yes: { code: 'true', make: () => true },
  nul: { code: 'null', make: () => null },
  undef: { code: 'undefined', make: () => undefined },
  arr: { code: '[]', make: () => [] },
  obj: { code: '{}', make: () => ({}) },
};
const VAL_KEYS = Object.keys(VALUES) as ValKey[];
const OPS: Op[] = ['+', '-', '*', '==', '<'];

const isObj = (v: unknown): v is object => typeof v === 'object' && v !== null;

/** Anzeige wie in der Konsole bei einem Ausdruck: Strings mit Anführungszeichen */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  if (isObj(v)) return '{}';
  return String(v);
}

/** Typ für die Regeln von == (null bekommt einen eigenen Namen) */
const typeOf = (v: unknown) => (v === null ? 'null' : typeof v);

/** ToPrimitive für [] und {}: valueOf liefert das Objekt selbst, also entscheidet toString */
function toPrimitive(v: unknown, hint: Hint, steps: string[]): Prim {
  if (!isObj(v)) return v as Prim;
  const s = v.toString();
  steps.push(`\`${show(v)}\` → \`${show(s)}\` (Hint \`'${hint}'\`, über \`toString()\`).`);
  return s;
}

function numberReason(p: Prim, n: number): string {
  if (typeof p !== 'string') return '';
  if (p.trim() === '') return ' (leerer String wird 0)';
  if (Number.isNaN(n)) return ' (keine gültige Zahl)';
  return '';
}

function toNumber(p: Prim, steps: string[]): number {
  if (typeof p === 'number') return p;
  const n = Number(p);
  steps.push(`\`${show(p)}\` → \`${show(n)}\`${numberReason(p, n)}.`);
  return n;
}

/** Für - und *: Objekt erst primitiv (Hint 'number'), dann Zahl, in einem Schritt */
function sideToNumber(v: unknown, steps: string[]): number {
  if (!isObj(v)) return toNumber(v as Prim, steps);
  const s = v.toString();
  const n = Number(s);
  steps.push(`\`${show(v)}\` → \`${show(s)}\` → \`${show(n)}\` (Objekt: erst \`toString()\`, dann Zahl).`);
  return n;
}

function toStr(p: Prim, steps: string[]): string {
  if (typeof p === 'string') return p;
  const s = String(p);
  steps.push(`\`${show(p)}\` → \`${show(s)}\`.`);
  return s;
}

function looseEqual(x: Prim | object, y: Prim | object, steps: string[]): boolean {
  const tx = typeOf(x);
  const ty = typeOf(y);
  if (tx === ty) {
    const res = x === y;
    if (tx === 'object') steps.push('Zwei Objekte: Verglichen wird die Referenz. Zwei verschiedene Objekte → `false`.');
    else steps.push(`Gleicher Typ → Vergleich wie \`===\`: \`${show(x)} === ${show(y)}\` → \`${res}\`.`);
    return res;
  }
  if ((x === null || x === undefined) && (y === null || y === undefined)) {
    steps.push('`null` und `undefined` sind lose gleich, ohne Umwandlung → `true`.');
    return true;
  }
  if (tx === 'number' && ty === 'string') {
    const n = Number(y);
    steps.push(`String → Number: \`${show(y)}\` wird \`${show(n)}\`, weiter mit \`${show(x)} == ${show(n)}\`.`);
    return looseEqual(x, n, steps);
  }
  if (tx === 'string' && ty === 'number') {
    const n = Number(x);
    steps.push(`String → Number: \`${show(x)}\` wird \`${show(n)}\`, weiter mit \`${show(n)} == ${show(y)}\`.`);
    return looseEqual(n, y, steps);
  }
  if (tx === 'boolean') {
    const n = Number(x);
    steps.push(`Boolean → Number: \`${show(x)}\` wird \`${n}\`, weiter mit \`${show(n)} == ${show(y)}\`.`);
    return looseEqual(n, y, steps);
  }
  if (ty === 'boolean') {
    const n = Number(y);
    steps.push(`Boolean → Number: \`${show(y)}\` wird \`${n}\`, weiter mit \`${show(x)} == ${show(n)}\`.`);
    return looseEqual(x, n, steps);
  }
  if ((tx === 'string' || tx === 'number') && ty === 'object') {
    const p = (y as object).toString();
    steps.push(`Objekt → primitiv (Hint \`'default'\`): \`${show(y)}\` wird \`${show(p)}\`, weiter mit \`${show(x)} == ${show(p)}\`.`);
    return looseEqual(x, p, steps);
  }
  if (tx === 'object' && (ty === 'string' || ty === 'number')) {
    const p = (x as object).toString();
    steps.push(`Objekt → primitiv (Hint \`'default'\`): \`${show(x)}\` wird \`${show(p)}\`, weiter mit \`${show(p)} == ${show(y)}\`.`);
    return looseEqual(p, y, steps);
  }
  steps.push('`null` und `undefined` sind nur einander lose gleich. Keine Umwandlung → `false`.');
  return false;
}

/** Schritte nach der Regeltabelle */
function simulate(l: unknown, op: Op, r: unknown): { steps: string[]; result: unknown } {
  const steps: string[] = [];
  if (op === '+') {
    const lp = toPrimitive(l, 'default', steps);
    const rp = toPrimitive(r, 'default', steps);
    if (typeof lp === 'string' || typeof rp === 'string') {
      steps.push('Mindestens eine Seite ist ein String → `+` verkettet.');
      const ls = toStr(lp, steps);
      const rs = toStr(rp, steps);
      const result = ls + rs;
      steps.push(`\`${show(ls)} + ${show(rs)}\` → \`${show(result)}\`.`);
      return { steps, result };
    }
    steps.push('Kein String dabei → `+` addiert Zahlen.');
    const ln = toNumber(lp, steps);
    const rn = toNumber(rp, steps);
    const result = ln + rn;
    steps.push(`\`${show(ln)} + ${show(rn)}\` → \`${show(result)}\`.`);
    return { steps, result };
  }
  if (op === '-' || op === '*') {
    steps.push(`\`${op}\` rechnet nur mit Zahlen: Beide Seiten werden zu Number.`);
    const ln = sideToNumber(l, steps);
    const rn = sideToNumber(r, steps);
    const result = op === '-' ? ln - rn : ln * rn;
    const nan = Number.isNaN(ln) || Number.isNaN(rn) ? ' (mit `NaN` wird alles `NaN`)' : '';
    steps.push(`\`${show(ln)} ${op} ${show(rn)}\` → \`${show(result)}\`${nan}.`);
    return { steps, result };
  }
  if (op === '<') {
    const lp = toPrimitive(l, 'number', steps);
    const rp = toPrimitive(r, 'number', steps);
    if (typeof lp === 'string' && typeof rp === 'string') {
      const result = lp < rp;
      steps.push('Beide Seiten sind Strings → Vergleich Zeichen für Zeichen, nicht als Zahl.');
      steps.push(`\`${show(lp)} < ${show(rp)}\` → \`${result}\`.`);
      return { steps, result };
    }
    steps.push('Nicht beide Strings → beide Seiten werden zu Number.');
    const ln = toNumber(lp, steps);
    const rn = toNumber(rp, steps);
    if (Number.isNaN(ln) || Number.isNaN(rn)) {
      steps.push('`NaN` ist weder kleiner noch größer als etwas → `false`.');
      return { steps, result: false };
    }
    const result = ln < rn;
    steps.push(`\`${show(ln)} < ${show(rn)}\` → \`${result}\`.`);
    return { steps, result };
  }
  const result = looseEqual(l as Prim | object, r as Prim | object, steps);
  return { steps, result };
}

/** Das echte Ergebnis: dieselben vorgegebenen Werte, echter Operator */
function compute(l: unknown, op: Op, r: unknown): unknown {
  // Die Typangabe gilt nur für den Compiler. Zur Laufzeit sind die Werte absichtlich gemischt.
  const a = l as number;
  const b = r as number;
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '*':
      return a * b;
    case '==':
      return a == b;
    case '<':
      return a < b;
  }
}

/* LOGIC END */

const VAL_OPTIONS = VAL_KEYS.map((k) => ({ value: k, label: VALUES[k].code }));
const OP_OPTIONS = OPS.map((o) => ({ value: o, label: o }));

/* ------------------------------------------------------------------------------------------ */
/* 1. Coercion-Rechner                                                                          */
/* ------------------------------------------------------------------------------------------ */

export function CoercionRechnerPlayground() {
  const [left, setLeft] = useState<ValKey>('str5');
  const [op, setOp] = useState<Op>('+');
  const [right, setRight] = useState<ValKey>('num2');

  const expr = `${VALUES[left].code} ${op} ${VALUES[right].code}`;
  const { steps } = simulate(VALUES[left].make(), op, VALUES[right].make());
  const result = compute(VALUES[left].make(), op, VALUES[right].make());

  return (
    <div className="jstc-mini">
      <Playground
        title="Coercion-Rechner"
        task={<p>Wähle zwei Werte und einen Operator. Welche Umwandlungen macht JavaScript?</p>}
        onReset={() => {
          setLeft('str5');
          setOp('+');
          setRight('num2');
        }}
        controls={
          <div className="jstc-row">
            <Select label="Links" value={left} options={VAL_OPTIONS} onChange={setLeft} />
            <Select label="Operator" value={op} options={OP_OPTIONS} onChange={setOp} />
            <Select label="Rechts" value={right} options={VAL_OPTIONS} onChange={setRight} />
          </div>
        }
        previewLabel="Schritte"
        preview={
          <div className="jstc-stack">
            <pre className="jstc-code" aria-label="Ausdruck" tabIndex={0}>
              <code>{expr}</code>
            </pre>
            <ol className="jstc-steps" aria-label="Umwandlungsschritte">
              {steps.map((s, i) => (
                <li key={`${expr}-${i}`}>{rich(s)}</li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="jstc-result">
            <code>{expr}</code> ergibt <code className="jstc-value">{show(result)}</code> <span className="jstc-type">{typeOf(result)}</span>
          </p>
        }
        note={<>Ergebnis mit echtem JavaScript berechnet. Die Schritte folgen den Regeln der Spezifikation, vereinfacht formuliert.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ein Wert, drei Ziele: Number(), String(), Boolean()                                       */
/* ------------------------------------------------------------------------------------------ */

type ConvKey = 's42' | 'spaced' | 'empty' | 'zero' | 'px' | 'yes' | 'nul' | 'undef' | 'arr' | 'arr7' | 'arr12' | 'obj';

interface ConvCase {
  code: string;
  make: () => unknown;
  /** Kurze Begründung je Ziel */
  num: string;
  str: string;
  bool: string;
}

const CONV: Record<ConvKey, ConvCase> = {
  s42: { code: "'42'", make: () => '42', num: 'nur Ziffern', str: 'ist schon ein String', bool: 'nicht leer' },
  spaced: { code: "' 12 '", make: () => ' 12 ', num: 'Leerzeichen am Rand zählen nicht', str: 'bleibt mit Leerzeichen', bool: 'nicht leer' },
  empty: { code: "''", make: () => '', num: 'leerer String wird 0', str: 'ist schon ein String', bool: 'leerer String ist falsy' },
  zero: { code: "'0'", make: () => '0', num: 'nur Ziffern', str: 'ist schon ein String', bool: 'nicht leer, also truthy' },
  px: { code: "'12px'", make: () => '12px', num: 'px ist keine Ziffer', str: 'ist schon ein String', bool: 'nicht leer' },
  yes: { code: 'true', make: () => true, num: 'true wird 1', str: 'das Wort true', bool: 'ist schon ein Boolean' },
  nul: { code: 'null', make: () => null, num: 'null wird 0', str: 'das Wort null', bool: 'null ist falsy' },
  undef: { code: 'undefined', make: () => undefined, num: 'undefined wird NaN', str: 'das Wort undefined', bool: 'undefined ist falsy' },
  arr: { code: '[]', make: () => [], num: "erst '' (toString), dann 0", str: 'keine Elemente, leerer String', bool: 'Objekte sind immer truthy' },
  arr7: { code: '[7]', make: () => [7], num: "erst '7' (toString), dann 7", str: 'ein Element', bool: 'Objekte sind immer truthy' },
  arr12: { code: '[1, 2]', make: () => [1, 2], num: "erst '1,2', das ist keine Zahl", str: 'Elemente mit Komma verbunden', bool: 'Objekte sind immer truthy' },
  obj: { code: '{}', make: () => ({}), num: "erst '[object Object]', keine Zahl", str: 'geerbtes toString kennt den Inhalt nicht', bool: 'Objekte sind immer truthy' },
};
const CONV_OPTIONS = (Object.keys(CONV) as ConvKey[]).map((k) => ({ value: k, label: CONV[k].code }));

export function UmwandlungPlayground() {
  const [key, setKey] = useState<ConvKey>('spaced');
  const c = CONV[key];
  const rows = [
    { fn: 'Number', value: show(Number(c.make())), why: c.num },
    { fn: 'String', value: show(String(c.make())), why: c.str },
    { fn: 'Boolean', value: show(Boolean(c.make())), why: c.bool },
  ];

  return (
    <div className="jstc-mini">
      <Playground
        title="Ein Wert, drei Ziele"
        task={<p>Wähle einen Wert und vergleiche, was die drei Umwandlungen daraus machen.</p>}
        onReset={() => setKey('spaced')}
        controls={<Select label="Wert" value={key} options={CONV_OPTIONS} onChange={setKey} />}
        previewLabel="Ergebnis"
        preview={
          <div role="status">
            <dl className="jstc-conv">
              {rows.map((r) => (
                <div key={r.fn}>
                  <dt>
                    <code>
                      {r.fn}({c.code})
                    </code>
                  </dt>
                  <dd>
                    <code className="jstc-value">{r.value}</code>
                    <span className="jstc-why">{r.why}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        }
        note={<>Werte mit echtem JavaScript berechnet. Strings stehen in Anführungszeichen.</>}
      />
    </div>
  );
}
