'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-assertion-nullability.css';

/*
 * Drei kleine Demos für typescript/assertion-nullability (Shop: Checkout-Seite).
 * Hier läuft kein Compiler und kein Besuchercode. Alle angezeigten Typen und Meldungen sind vorher
 * mit dem echten Compiler erzeugt (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, dieselben
 * Fälle mit tsc 7.0.2 und 7.1.2, strict, Dezember 2026). Die Laufzeitwerte folgen den JavaScript-Regeln für
 * ?. und ?? (MDN); die TypeError-Texte sind die von Chrome (V8).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Kette mit Lücken: user.address.city, ?. und ??                                            */
/* ------------------------------------------------------------------------------------------ */

type DataCase = 'full' | 'noCity' | 'noAddress' | 'noUser';
type Expr = 'plain' | 'chain' | 'nullish';

const DATA_OPTIONS = [
  { value: 'full', label: 'User, alles da' },
  { value: 'noCity', label: 'User, city: null' },
  { value: 'noAddress', label: 'User ohne address' },
  { value: 'noUser', label: 'undefined (kein User)' },
] as const;

const EXPR_OPTIONS = [
  { value: 'plain', label: 'user.address.city' },
  { value: 'chain', label: 'user?.address?.city' },
  { value: 'nullish', label: "user?.address?.city ?? 'unbekannt'" },
] as const;

const DATA_CODE: Record<DataCase, string> = {
  full: "{ id: 7, address: { city: 'Berlin' } }",
  noCity: '{ id: 7, address: { city: null } }',
  noAddress: '{ id: 7 }',
  noUser: 'undefined (kein Treffer)',
};

/** Typ von `city` laut Compiler (Quick Info) bzw. Fehler (geprüft, siehe Lektion Schritt 1, 3, 4) */
const COMPILE: Record<Expr, { ok: true; type: string } | { ok: false; errors: string[] }> = {
  plain: { ok: false, errors: ["TS18048: 'user' is possibly 'undefined'.", "TS18048: 'user.address' is possibly 'undefined'."] },
  chain: { ok: true, type: 'string | null | undefined' },
  nullish: { ok: true, type: 'string' },
};

type LinkState = 'value' | 'gap' | 'skipped' | 'crash' | 'unused';
interface Link {
  code: string;
  state: LinkState;
  text: string;
}

function evaluate(data: DataCase, expr: Expr): { links: Link[]; value: string; crash: string | null } {
  const optional = expr !== 'plain';
  const links: Link[] = [];
  // Schritt 1: user
  if (data === 'noUser') {
    links.push({ code: 'user', state: 'gap', text: 'undefined' });
    if (!optional) {
      links.push({ code: '.address', state: 'crash', text: 'TypeError' });
      links.push({ code: '.city', state: 'skipped', text: 'nicht erreicht' });
      return { links, value: '', crash: "TypeError: Cannot read properties of undefined (reading 'address')" };
    }
    links.push({ code: '?.address', state: 'skipped', text: 'übersprungen' });
    links.push({ code: '?.city', state: 'skipped', text: 'übersprungen' });
    return finish(links, expr, 'undefined');
  }
  links.push({ code: 'user', state: 'value', text: 'User-Objekt' });
  // Schritt 2: address
  if (data === 'noAddress') {
    links.push({ code: optional ? '?.address' : '.address', state: 'gap', text: 'undefined' });
    if (!optional) {
      links.push({ code: '.city', state: 'crash', text: 'TypeError' });
      return { links, value: '', crash: "TypeError: Cannot read properties of undefined (reading 'city')" };
    }
    links.push({ code: '?.city', state: 'skipped', text: 'übersprungen' });
    return finish(links, expr, 'undefined');
  }
  links.push({ code: optional ? '?.address' : '.address', state: 'value', text: 'Address-Objekt' });
  // Schritt 3: city
  if (data === 'noCity') {
    links.push({ code: optional ? '?.city' : '.city', state: 'gap', text: 'null' });
    return finish(links, expr, 'null');
  }
  links.push({ code: optional ? '?.city' : '.city', state: 'value', text: "'Berlin'" });
  return finish(links, expr, "'Berlin'");
}

function finish(links: Link[], expr: Expr, value: string) {
  if (expr === 'nullish') {
    const fills = value === 'undefined' || value === 'null';
    links.push({ code: "?? 'unbekannt'", state: fills ? 'value' : 'unused', text: fills ? 'füllt die Lücke' : 'nicht gebraucht' });
    return { links, value: fills ? "'unbekannt'" : value, crash: null };
  }
  return { links, value, crash: null };
}

const LINK_MARK: Record<LinkState, string> = { value: '✓', gap: '○', skipped: '–', crash: '✗', unused: '–' };

export function KettePlayground() {
  const [data, setData] = useState<DataCase>('noAddress');
  const [expr, setExpr] = useState<Expr>('plain');
  const r = evaluate(data, expr);
  const c = COMPILE[expr];
  const exprCode = EXPR_OPTIONS.find((o) => o.value === expr)!.label;

  return (
    <div className="tsan-mini">
      <Playground
        title="Wo stoppt die Kette?"
        task={<p>Wo ist die Lücke, und was kommt heraus?</p>}
        onReset={() => {
          setData('noAddress');
          setExpr('plain');
        }}
        controls={
          <div className="tsan-two">
            <Select label="find liefert" value={data} options={DATA_OPTIONS} onChange={setData} />
            <Select label="Ausdruck" value={expr} options={EXPR_OPTIONS} onChange={setExpr} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsan-stack">
            <pre className="tsan-code" aria-label="Code" tabIndex={0}>
              <code>{`const user = users.find((u) => u.id === 7); // ${DATA_CODE[data]}\nconst city = ${exprCode};`}</code>
            </pre>
            <ol className="tsan-chain" aria-label="Auswertung der Kette, Schritt für Schritt">
              {r.links.map((l, i) => (
                <li key={i} data-state={l.state}>
                  <span className="tsan-mark" aria-hidden="true">
                    {LINK_MARK[l.state]}
                  </span>
                  <code>{l.code}</code>
                  <span className="tsan-link-text">{l.text}</span>
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <div role="status" className="tsan-result">
            <p className="tsan-row">
              <strong>Compiler:</strong>{' '}
              {c.ok ? (
                <>
                  Typ von <code>city</code>: <code className="tsan-type">{c.type}</code>
                </>
              ) : (
                <>
                  zwei Fehler
                  {c.errors.map((e) => (
                    <code key={e} className="tsan-err">
                      {e}
                    </code>
                  ))}
                </>
              )}
            </p>
            <p className="tsan-row" data-ok={r.crash ? 'false' : 'true'}>
              <strong>Laufzeit:</strong>{' '}
              {r.crash ? (
                <code className="tsan-err">{r.crash}</code>
              ) : (
                <>
                  <code>city</code> ist <code>{r.value}</code>
                </>
              )}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. ?? oder || bei den Versandkosten                                                          */
/* ------------------------------------------------------------------------------------------ */

type Shipping = 'zero' | 'paid' | 'null' | 'missing';
type Op = '??' | '||';

const SHIPPING_OPTIONS = [
  { value: 'zero', label: '0' },
  { value: 'paid', label: '399' },
  { value: 'null', label: 'null' },
  { value: 'missing', label: 'fehlt' },
] as const;

const OP_OPTIONS = [
  { value: '??', label: '??' },
  { value: '||', label: '||' },
] as const;

const SHIPPING_INFO: Record<Shipping, { literal: string; value: number | null | undefined; meaning: string }> = {
  zero: { literal: 'shipping: 0', value: 0, meaning: 'Gratisversand ab 50 €' },
  paid: { literal: 'shipping: 399', value: 399, meaning: 'Versand kostet 3,99 €' },
  null: { literal: 'shipping: null', value: null, meaning: 'Noch nicht berechnet' },
  missing: { literal: 'kein Feld shipping', value: undefined, meaning: 'Feld fehlt in der Antwort' },
};

const euro = (cent: number) => `${(cent / 100).toFixed(2).replace('.', ',')} €`;

export function VersandPlayground() {
  const [shipping, setShipping] = useState<Shipping>('zero');
  const [op, setOp] = useState<Op>('||');
  const info = SHIPPING_INFO[shipping];
  const v = info.value;
  const nullish = v === null || v === undefined;
  const falsy = !v;
  const takesRight = op === '??' ? nullish : falsy;
  const result = takesRight ? 499 : (v as number);
  const bug = shipping === 'zero' && op === '||';

  return (
    <div className="tsan-mini">
      <Playground
        title="?? oder ||?"
        task={<p>Wann nimmt der Checkout die Standardkosten von 4,99 €?</p>}
        onReset={() => {
          setShipping('zero');
          setOp('||');
        }}
        controls={
          <>
            <Segmented label="order.shipping (Cent)" value={shipping} options={SHIPPING_OPTIONS} onChange={setShipping} />
            <Segmented label="Operator" value={op} options={OP_OPTIONS} onChange={setOp} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tsan-stack">
            <pre className="tsan-code" aria-label="Code" tabIndex={0}>
              <code>{`// order: Order, aus der API: ${info.literal}\nconst shipping = order.shipping ${op} 499;`}</code>
            </pre>
            <table className="tsan-table">
              <caption className="sr-only">Prüfung des linken Werts</caption>
              <tbody>
                <tr data-active={op === '??' ? 'true' : 'false'}>
                  <th scope="row">
                    nullish? <span className="tsan-small">(zählt für ??)</span>
                  </th>
                  <td>{nullish ? 'ja' : 'nein'}</td>
                </tr>
                <tr data-active={op === '||' ? 'true' : 'false'}>
                  <th scope="row">
                    falsy? <span className="tsan-small">(zählt für ||)</span>
                  </th>
                  <td>{falsy ? 'ja' : 'nein'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        }
        result={
          <div role="status" className="tsan-result">
            <p className="tsan-row" data-ok={bug ? 'false' : 'true'}>
              <strong>Laufzeit:</strong> <code>shipping</code> ist <code>{result}</code> ({euro(result)})
              {takesRight ? ', die rechte Seite.' : ', der Wert aus der Bestellung.'}
            </p>
            <p>
              {bug
                ? 'Fehler: Der Gratisversand ist weg. || hält die 0 für „fehlt“.'
                : `${info.meaning}: ${takesRight ? 'Standardkosten sind hier richtig.' : 'der Wert bleibt erhalten.'}`}
            </p>
            <p className="tsan-small">
              Compiler: Typ <code>number</code> bei <code>??</code> und bei <code>||</code>. Er sieht den Unterschied nicht.
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Prüfung vor dem Formular: was weiß der Compiler, was passiert im Browser?                 */
/* ------------------------------------------------------------------------------------------ */

type Check = 'none' | 'ifThrow' | 'assert' | 'guard' | 'bang' | 'arrow';

const CHECK_OPTIONS = [
  { value: 'none', label: 'keine Prüfung' },
  { value: 'ifThrow', label: 'if (!form) throw …' },
  { value: 'assert', label: 'assertDefined(form, …)' },
  { value: 'guard', label: 'isDefined(form) ohne if' },
  { value: 'bang', label: 'querySelector(…)!' },
  { value: 'arrow', label: 'Assertion als Arrow ohne Typ' },
] as const;

const Q = "document.querySelector<HTMLFormElement>('#checkout')";

interface CheckInfo {
  code: string;
  /** Fehler des Compilers (erste Zeile, geprüft) oder Typ von form in der letzten Zeile */
  errors: string[];
  type: string | null;
  /** Was passiert, wenn das Element fehlt */
  missing: { kind: 'own' | 'typeError'; text: string };
  why: string;
}

const CHECKS: Record<Check, CheckInfo> = {
  none: {
    code: `const form = ${Q};\nform.reset();`,
    errors: ["TS18047: 'form' is possibly 'null'."],
    type: null,
    missing: { kind: 'typeError', text: "TypeError: Cannot read properties of null (reading 'reset')" },
    why: 'Der Compiler warnt, der Browser stürzt in der letzten Zeile ab.',
  },
  ifThrow: {
    code: `const form = ${Q};\nif (!form) throw new Error('#checkout fehlt');\nform.reset();`,
    errors: [],
    type: 'HTMLFormElement',
    missing: { kind: 'own', text: 'Error: #checkout fehlt' },
    why: 'Echte Prüfung: Der Compiler grenzt ein, der Browser bricht mit klarer Meldung ab.',
  },
  assert: {
    code: `const form = ${Q};\nassertDefined(form, '#checkout fehlt');\nform.reset();`,
    errors: [],
    type: 'HTMLFormElement',
    missing: { kind: 'own', text: 'Error: #checkout fehlt' },
    why: 'Wie if … throw, nur wiederverwendbar. Eingegrenzt für den Rest des Blocks.',
  },
  guard: {
    code: `const form = ${Q};\nisDefined(form);\nform.reset();`,
    errors: ["TS18047: 'form' is possibly 'null'."],
    type: null,
    missing: { kind: 'typeError', text: "TypeError: Cannot read properties of null (reading 'reset')" },
    why: 'Ein Type Guard liefert nur true/false. Ohne if wird das Ergebnis weggeworfen.',
  },
  bang: {
    code: `const form = ${Q}!;\nform.reset();`,
    errors: [],
    type: 'HTMLFormElement',
    missing: { kind: 'typeError', text: "TypeError: Cannot read properties of null (reading 'reset')" },
    why: 'Der Compiler glaubt dem !, geprüft wird nichts. Der Fehler kommt später.',
  },
  arrow: {
    code: `const assertDefined = <T,>(v: T, msg: string):\n  asserts v is NonNullable<T> => { /* wirft */ };\nconst form = ${Q};\nassertDefined(form, '#checkout fehlt');\nform.reset();`,
    errors: [
      'TS2775: Assertions require every name in the call target to be declared with an explicit type annotation.',
      "TS18047: 'form' is possibly 'null'.",
    ],
    type: null,
    missing: { kind: 'own', text: 'Error: #checkout fehlt' },
    why: 'Die Funktion wirft richtig, aber ohne Typangabe grenzt der Compiler nicht ein.',
  },
};

export function FormularPruefungPlayground() {
  const [check, setCheck] = useState<Check>('none');
  const [present, setPresent] = useState(false);
  const info = CHECKS[check];
  const runtimeOk = present;

  return (
    <div className="tsan-mini">
      <Playground
        title="Compiler und Browser"
        task={<p>Was meldet der Compiler, was passiert im Browser?</p>}
        onReset={() => {
          setCheck('none');
          setPresent(false);
        }}
        controls={
          <div className="tsan-two tsan-two-toggle">
            <Select label="Prüfung" value={check} options={CHECK_OPTIONS} onChange={setCheck} />
            <Toggle label="#checkout im HTML" checked={present} onChange={setPresent} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsan-code" aria-label="Code" tabIndex={0}>
            <code>{info.code}</code>
          </pre>
        }
        result={
          <div role="status" className="tsan-result">
            <p className="tsan-row" data-ok={info.errors.length ? 'false' : 'true'}>
              <strong>Compiler:</strong>{' '}
              {info.errors.length ? (
                info.errors.map((e) => (
                  <code key={e} className="tsan-err">
                    {e}
                  </code>
                ))
              ) : (
                <>
                  kein Fehler, <code>form</code> ist in der letzten Zeile <code>{info.type}</code>
                </>
              )}
            </p>
            <p className="tsan-row" data-ok={runtimeOk ? 'true' : info.missing.kind === 'own' ? 'warn' : 'false'}>
              <strong>Browser:</strong>{' '}
              {runtimeOk ? (
                <>
                  Element da, <code>form.reset()</code> läuft.
                </>
              ) : (
                <>
                  <code className="tsan-err">{info.missing.text}</code>
                  {info.missing.kind === 'own' ? ' Abbruch an der Prüfung.' : ' Absturz erst in der letzten Zeile.'}
                </>
              )}
            </p>
            <p>{present ? 'Mit Element laufen alle Varianten gleich. Der Unterschied zeigt sich, wenn es fehlt.' : info.why}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
