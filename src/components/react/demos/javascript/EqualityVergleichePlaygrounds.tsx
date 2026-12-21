'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-equality-vergleiche.css';

/*
 * Zwei kleine Demos für javascript/equality-vergleiche.
 * Alle Ergebnisse rechnet echtes JavaScript im Browser aus (==, ===, Object.is, includes,
 * JSON.stringify). Besucher wählen nur aus vorgegebenen Werten, es wird keine Eingabe ausgeführt.
 * Die Erklärung zu == folgt IsLooselyEqual (ECMAScript 7.2.13) und wird gegen das echte == geprüft.
 */

/* ------------------------------------------------------------------------------------------ */
/* Hilfen                                                                                       */
/* ------------------------------------------------------------------------------------------ */

const PRODUCT = { id: 7 };

/** So, wie der Wert im Code steht */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (typeof v === 'number' && Object.is(v, -0)) return '-0';
  if (Array.isArray(v)) return v.length === 0 ? '[]' : `[${v.map(show).join(', ')}]`;
  if (v === PRODUCT) return 'product';
  if (v !== null && typeof v === 'object') return Object.keys(v).length === 0 ? '{}' : '{ ...product }';
  return String(v);
}

type Kind = 'undefined' | 'null' | 'boolean' | 'number' | 'string' | 'object';
const kind = (v: unknown): Kind => (v === null ? 'null' : (typeof v as Kind));

/**
 * Nachbau von IsLooselyEqual für die Werte dieser Demo (nur Primitive, Arrays und einfache Objekte).
 * Liefert die Umwandlungen in Worten und das Ergebnis.
 */
function looseTrace(a: unknown, b: unknown): { steps: string[]; result: boolean; last?: string } {
  const steps: string[] = [];
  let x = a;
  let y = b;
  for (let guard = 0; guard < 6; guard++) {
    const kx = kind(x);
    const ky = kind(y);
    if (kx === ky) return { steps, result: x === y, last: `${show(x)} === ${show(y)}` };
    if ((kx === 'null' && ky === 'undefined') || (kx === 'undefined' && ky === 'null')) {
      steps.push('Sonderregel `null == undefined`');
      return { steps, result: true };
    }
    if (kx === 'null' || kx === 'undefined' || ky === 'null' || ky === 'undefined') {
      steps.push(`\`${show(kx === 'null' || kx === 'undefined' ? x : y)}\` wird nicht umgewandelt`);
      return { steps, result: false };
    }
    if (kx === 'boolean') {
      const n = Number(x);
      steps.push(`\`${show(x)}\` → \`${show(n)}\``);
      x = n;
    } else if (ky === 'boolean') {
      const n = Number(y);
      steps.push(`\`${show(y)}\` → \`${show(n)}\``);
      y = n;
    } else if (kx === 'object') {
      const p = String(x);
      steps.push(`\`${show(x)}\` → \`${show(p)}\``);
      x = p;
    } else if (ky === 'object') {
      const p = String(y);
      steps.push(`\`${show(y)}\` → \`${show(p)}\``);
      y = p;
    } else if (kx === 'string') {
      const n = Number(x);
      steps.push(`\`${show(x)}\` → \`${show(n)}\``);
      x = n;
    } else {
      const n = Number(y);
      steps.push(`\`${show(y)}\` → \`${show(n)}\``);
      y = n;
    }
  }
  return { steps, result: a == b };
}

/** `code` im Text als <code> darstellen */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/g).map((part, i) =>
        part.startsWith('`') && part.endsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Vergleichsmatrix: ==, ===, Object.is, includes                                            */
/* ------------------------------------------------------------------------------------------ */

type ValueId = 'zero' | 'negzero' | 'one' | 'strzero' | 'strone' | 'empty' | 'nan' | 'null' | 'undef' | 'false' | 'true' | 'arr' | 'obj' | 'product' | 'copy';

/** Jede Auswahl erzeugt ihren Wert neu: Zwei Literale [] sind zwei verschiedene Arrays, wie im echten Code. */
const VALUES: Record<ValueId, { label: string; make: () => unknown }> = {
  zero: { label: '0', make: () => 0 },
  negzero: { label: '-0', make: () => -0 },
  one: { label: '1', make: () => 1 },
  strzero: { label: "'0'", make: () => '0' },
  strone: { label: "'1'", make: () => '1' },
  empty: { label: "''", make: () => '' },
  nan: { label: 'NaN', make: () => NaN },
  null: { label: 'null', make: () => null },
  undef: { label: 'undefined', make: () => undefined },
  false: { label: 'false', make: () => false },
  true: { label: 'true', make: () => true },
  arr: { label: '[]', make: () => [] },
  obj: { label: '{}', make: () => ({}) },
  product: { label: 'product', make: () => PRODUCT },
  copy: { label: '{ ...product }', make: () => ({ ...PRODUCT }) },
};

const VALUE_OPTIONS = (Object.keys(VALUES) as ValueId[]).map((id) => ({ value: id, label: VALUES[id].label }));

function matrixReason(a: unknown, b: unknown, ids: [ValueId, ValueId]): string {
  const ka = kind(a);
  const kb = kind(b);
  if (ka === 'object' && kb === 'object') {
    return a === b
      ? 'Dieselbe Referenz: Beide Seiten zeigen auf dasselbe Objekt. Alle vier sagen `true`.'
      : 'Zwei verschiedene Objekte. Alle vier vergleichen nur die Referenz, der Inhalt zählt nicht.';
  }
  if (Number.isNaN(a) && Number.isNaN(b)) return '`NaN` ist für `==` und `===` mit nichts gleich, auch nicht mit sich selbst. `Object.is` und `includes` erkennen es.';
  if (ka === 'number' && kb === 'number' && a === 0 && b === 0 && !Object.is(a, b)) {
    return '`+0` und `-0` sind für `==`, `===` und `includes` gleich. Nur `Object.is` unterscheidet sie.';
  }
  if (ka === kb) return a === b ? 'Gleicher Typ, gleicher Wert: Alle vier sagen `true`.' : 'Gleicher Typ, anderer Wert: Alle vier sagen `false`.';
  const t = looseTrace(a, b);
  const strict = 'Typen verschieden, also sagen `===`, `Object.is` und `includes` sofort `false`. ';
  if (ids.includes('null') || ids.includes('undef')) return strict + `\`==\`: ${t.steps.join(', ')}.`;
  return strict + `\`==\` wandelt um: ${t.steps.join(', ')}, dann \`${t.last}\`.`;
}

export function VergleichsMatrixPlayground() {
  const [aId, setA] = useState<ValueId>('nan');
  const [bId, setB] = useState<ValueId>('nan');
  // Werte bei jedem Rendern neu erzeugen, wie zwei Ausdrücke im Code
  const a = VALUES[aId].make();
  const b = VALUES[bId].make();
  const sa = VALUES[aId].label;
  const sb = VALUES[bId].label;

  const rows: [string, boolean][] = [
    ['a == b', a == b],
    ['a === b', a === b],
    ['Object.is(a, b)', Object.is(a, b)],
    ['[a].includes(b)', [a].includes(b)],
  ];
  const width = 16;
  const needsProduct = aId === 'product' || aId === 'copy' || bId === 'product' || bId === 'copy';
  const summary = `Doppelt gleich: ${rows[0][1]}, dreifach gleich: ${rows[1][1]}, Object.is: ${rows[2][1]}, includes: ${rows[3][1]}.`;

  return (
    <div className="jseq-mini">
      <Playground
        title="Vier Arten, gleich zu sein"
        task={<p>Wähle zwei Werte. Wo weichen die vier Vergleiche voneinander ab?</p>}
        onReset={() => {
          setA('nan');
          setB('nan');
        }}
        controls={
          <div className="jseq-pair">
            <Select label="Wert a" value={aId} options={VALUE_OPTIONS} onChange={setA} />
            <Select label="Wert b" value={bId} options={VALUE_OPTIONS} onChange={setB} />
          </div>
        }
        previewLabel="Ergebnis"
        preview={
          <pre className="jseq-code" aria-label="Code mit Ergebnissen" tabIndex={0}>
            <code>
              <span className="jseq-com">{`${needsProduct ? 'const product = { id: 7 };\n' : ''}const a = ${sa};\nconst b = ${sb};\n`}</span>
              {rows.map(([c, r]) => (
                <span key={c} className="jseq-line">
                  {c.padEnd(width)}{' '}
                  <span className="jseq-res" data-ok={r ? 'true' : 'false'}>
                    {'// '}
                    {String(r)}
                  </span>
                  {'\n'}
                </span>
              ))}
            </code>
          </pre>
        }
        result={
          <div role="status" className="jseq-result">
            <p>
              <Rich text={matrixReason(a, b, [aId, bId])} />
            </p>
            <span className="sr-only">{summary}</span>
          </div>
        }
        note={<>Echtes JavaScript im Browser. Jede Auswahl erzeugt ihren Wert neu, so wie ein Literal im Code.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Inhalt vergleichen: ===, shallowEqual, JSON.stringify                                     */
/* ------------------------------------------------------------------------------------------ */

function shallowEqual(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => Object.hasOwn(b, key) && Object.is(a[key], b[key]));
}

const ITEM: Record<string, unknown> = { id: 7, price: 4999, tags: ['usb'] };

type CaseId = 'same' | 'spread' | 'newtags' | 'order' | 'undef' | 'price';

const CASES: Record<CaseId, { code: string; make: () => Record<string, unknown>; why: string; lines?: string }> = {
  same: { code: 'item', make: () => ITEM, why: 'Dieselbe Referenz. Alle drei Prüfungen sagen `true`.' },
  spread: {
    code: '{ ...item }',
    make: () => ({ ...ITEM }),
    why: 'Neues Objekt, also `===` falsch. Die Eigenschaften sind gleich, `tags` ist sogar dasselbe Array.',
  },
  newtags: {
    code: "{ ...item, tags: ['usb'] }",
    make: () => ({ ...ITEM, tags: ['usb'] }),
    why: '`tags` ist ein neues Array. Der flache Vergleich prüft nur die Referenz, JSON den Inhalt.',
  },
  order: {
    code: '{ tags: item.tags, price: 4999, id: 7 }',
    lines: 'const other = {\n  tags: item.tags, price: 4999, id: 7,\n};\n',
    make: () => ({ tags: ITEM.tags, price: 4999, id: 7 }),
    why: 'Gleicher Inhalt, andere Reihenfolge der Schlüssel. JSON-Strings sind dann verschieden.',
  },
  undef: {
    code: '{ ...item, note: undefined }',
    make: () => ({ ...ITEM, note: undefined }),
    why: 'Ein Schlüssel mehr. `JSON.stringify` lässt `undefined` weg und übersieht ihn.',
  },
  price: {
    code: '{ ...item, price: 5999 }',
    make: () => ({ ...ITEM, price: 5999 }),
    why: 'Ein anderer Preis. Alle drei Prüfungen sagen `false`.',
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].code }));

export function InhaltVergleichPlayground() {
  const [id, setId] = useState<CaseId>('spread');
  const c = CASES[id];
  const b = c.make();
  const rows: [string, boolean][] = [
    ['item === other', ITEM === b],
    ['shallowEqual(item, other)', shallowEqual(ITEM, b)],
    ['sameJson(item, other)', JSON.stringify(ITEM) === JSON.stringify(b)],
  ];

  return (
    <div className="jseq-mini">
      <Playground
        title="Gleicher Inhalt?"
        task={<p>Wähle das zweite Objekt. Welche Prüfung erkennt, dass der Inhalt gleich ist?</p>}
        onReset={() => setId('spread')}
        controls={<Select label="other =" value={id} options={CASE_OPTIONS} onChange={setId} />}
        previewLabel="Ergebnis"
        preview={
          <pre className="jseq-code" aria-label="Code mit Ergebnissen" tabIndex={0}>
            <code>
              <span className="jseq-com">{"const item = {\n  id: 7, price: 4999, tags: ['usb'],\n};\n"}</span>
              <span className="jseq-com">{c.lines ?? (c.code.length > 24 ? `const other =\n  ${c.code};\n` : `const other = ${c.code};\n`)}</span>
              {rows.map(([code, r]) => (
                <span key={code} className="jseq-line">
                  {code}{' '}
                  <span className="jseq-res" data-ok={r ? 'true' : 'false'}>
                    {'// '}
                    {String(r)}
                  </span>
                  {'\n'}
                </span>
              ))}
            </code>
          </pre>
        }
        result={
          <div role="status" className="jseq-result">
            <p>
              <Rich text={c.why} />
            </p>
          </div>
        }
        note={
          <>
            Echtes JavaScript im Browser. <code>shallowEqual</code> und <code>sameJson</code> sind die Funktionen aus dem Lektionstext.
          </>
        }
      />
    </div>
  );
}
