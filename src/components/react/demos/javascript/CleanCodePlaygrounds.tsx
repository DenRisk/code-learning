'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-clean-code.css';

/*
 * Demos für javascript/clean-code.
 *
 * NestingDepth: dieselbe Prüffunktion verschachtelt und mit Guard Clauses. Für den gewählten Fall laufen
 * beide Versionen echt. Angezeigt werden das Ergebnis, die Zeile, in der die Funktion endet, und ihre
 * Einrückungsebene. Zeile und Ebene werden aus dem angezeigten Code berechnet.
 *
 * RefactoringSteps: die Funktion chk aus der Lektion in fünf Versionen. Jede Version läuft echt mit den
 * vier festen Aufrufen aus der Lektion. Geänderte Zeilen werden aus dem Vergleich mit der vorigen Version
 * berechnet, „gleich wie beim Start“ aus dem Vergleich mit den Ergebnissen von Version 0.
 *
 * Der angezeigte Code jeder Version entspricht ihrer run-Funktion. Geprüft im Scratchpad: Der Code-Text
 * wurde in Node ausgeführt und mit run verglichen. Besucher geben nichts ein, es wird kein Code-Text ausgeführt.
 */

/* <clean-code-data> */

type Item = { price: number; quantity: number };
type Cart = { items: Item[] };
type User = { isPremium?: boolean; isVerified?: boolean } | null;

/* ---------- Verschachtelung ---------- */

type NestVersion = 'nested' | 'flat';
type NestCase = 'guest' | 'unverified' | 'empty' | 'ok';

const NEST_CODE: Record<NestVersion, string> = {
  nested: [
    'function checkoutError(cart, user) {',
    '  if (user) {',
    '    if (user.isVerified) {',
    '      if (cart.items.length > 0) {',
    '        return null;',
    '      } else {',
    "        return 'Warenkorb leer';",
    '      }',
    '    } else {',
    "      return 'E-Mail nicht bestätigt';",
    '    }',
    '  } else {',
    "    return 'Bitte anmelden';",
    '  }',
    '}',
  ].join('\n'),
  flat: [
    'function checkoutError(cart, user) {',
    "  if (!user) return 'Bitte anmelden';",
    "  if (!user.isVerified) return 'E-Mail nicht bestätigt';",
    "  if (cart.items.length === 0) return 'Warenkorb leer';",
    '  return null;',
    '}',
  ].join('\n'),
};

const NEST_RUN: Record<NestVersion, (cart: Cart, user: User) => string | null> = {
  nested(cart, user) {
    if (user) {
      if (user.isVerified) {
        if (cart.items.length > 0) {
          return null;
        } else {
          return 'Warenkorb leer';
        }
      } else {
        return 'E-Mail nicht bestätigt';
      }
    } else {
      return 'Bitte anmelden';
    }
  },
  flat(cart, user) {
    if (!user) return 'Bitte anmelden';
    if (!user.isVerified) return 'E-Mail nicht bestätigt';
    if (cart.items.length === 0) return 'Warenkorb leer';
    return null;
  },
};

const KEYBOARD: Item = { price: 4999, quantity: 1 };

const NEST_CASES: Record<NestCase, { label: string; cart: Cart; user: User }> = {
  guest: { label: 'Gast', cart: { items: [KEYBOARD] }, user: null },
  unverified: { label: 'Nicht bestätigt', cart: { items: [KEYBOARD] }, user: { isVerified: false } },
  empty: { label: 'Leerer Warenkorb', cart: { items: [] }, user: { isVerified: true } },
  ok: { label: 'Alles in Ordnung', cart: { items: [KEYBOARD] }, user: { isVerified: true } },
};

/* ---------- Refactoring in Schritten ---------- */

type Version = { title: string; why: string; code: string; run: (cart: Cart, user: User) => string };

const VERSIONS: Version[] = [
  {
    title: 'Start',
    why: 'Der Code aus der Einstiegsfrage. Seine vier Ausgaben sind der Maßstab für alle Schritte.',
    code: [
      'function chk(c, u) {',
      '  if (c.items.length > 0) {',
      '    if (u) {',
      '      let t = c.items.reduce((a, i) => a + i.price * i.quantity, 0);',
      '      if (u.isPremium) t = Math.round(t * 0.9);',
      '      const s = t < 5000 ? 499 : 0;',
      "      return 'Summe ' + ((t + s) / 100).toFixed(2) + ' €, ' +",
      "        'Versand ' + (s / 100).toFixed(2) + ' €';",
      '    } else {',
      "      return 'Bitte anmelden';",
      '    }',
      '  } else {',
      "    return 'Warenkorb leer';",
      '  }',
      '}',
    ].join('\n'),
    run(c, u) {
      if (c.items.length > 0) {
        if (u) {
          let t = c.items.reduce((a, i) => a + i.price * i.quantity, 0);
          if (u.isPremium) t = Math.round(t * 0.9);
          const s = t < 5000 ? 499 : 0;
          return 'Summe ' + ((t + s) / 100).toFixed(2) + ' €, ' +
            'Versand ' + (s / 100).toFixed(2) + ' €';
        } else {
          return 'Bitte anmelden';
        }
      } else {
        return 'Warenkorb leer';
      }
    },
  },
  {
    title: 'Guard Clauses',
    why: 'Sonderfälle zuerst, mit sofortigem return. Die else-Zweige fallen weg, alles rückt nach links.',
    code: [
      'function chk(c, u) {',
      "  if (c.items.length === 0) return 'Warenkorb leer';",
      "  if (!u) return 'Bitte anmelden';",
      '  let t = c.items.reduce((a, i) => a + i.price * i.quantity, 0);',
      '  if (u.isPremium) t = Math.round(t * 0.9);',
      '  const s = t < 5000 ? 499 : 0;',
      "  return 'Summe ' + ((t + s) / 100).toFixed(2) + ' €, ' +",
      "    'Versand ' + (s / 100).toFixed(2) + ' €';",
      '}',
    ].join('\n'),
    run(c, u) {
      if (c.items.length === 0) return 'Warenkorb leer';
      if (!u) return 'Bitte anmelden';
      let t = c.items.reduce((a, i) => a + i.price * i.quantity, 0);
      if (u.isPremium) t = Math.round(t * 0.9);
      const s = t < 5000 ? 499 : 0;
      return 'Summe ' + ((t + s) / 100).toFixed(2) + ' €, ' +
        'Versand ' + (s / 100).toFixed(2) + ' €';
    },
  },
  {
    title: 'Funktion extrahieren',
    why: 'Die Preisberechnung zieht unverändert in eine eigene Funktion. chk muss nur noch zusammensetzen.',
    code: [
      'function total(c, u) {',
      '  let t = c.items.reduce((a, i) => a + i.price * i.quantity, 0);',
      '  if (u.isPremium) t = Math.round(t * 0.9);',
      '  return t;',
      '}',
      'function chk(c, u) {',
      "  if (c.items.length === 0) return 'Warenkorb leer';",
      "  if (!u) return 'Bitte anmelden';",
      '  const t = total(c, u);',
      '  const s = t < 5000 ? 499 : 0;',
      "  return 'Summe ' + ((t + s) / 100).toFixed(2) + ' €, ' +",
      "    'Versand ' + (s / 100).toFixed(2) + ' €';",
      '}',
    ].join('\n'),
    run(c, u) {
      const total = (cart: Cart, user: NonNullable<User>) => {
        let t = cart.items.reduce((a, i) => a + i.price * i.quantity, 0);
        if (user.isPremium) t = Math.round(t * 0.9);
        return t;
      };
      if (c.items.length === 0) return 'Warenkorb leer';
      if (!u) return 'Bitte anmelden';
      const t = total(c, u);
      const s = t < 5000 ? 499 : 0;
      return 'Summe ' + ((t + s) / 100).toFixed(2) + ' €, ' +
        'Versand ' + (s / 100).toFixed(2) + ' €';
    },
  },
  {
    title: 'Umbenennen',
    why: 'Sprechende Namen mit Einheit, die Zahlen 499 und 5000 werden benannte Konstanten.',
    code: [
      'const SHIPPING_CENTS = 499;',
      'const FREE_SHIPPING_FROM_CENTS = 5000;',
      'function cartTotalCents(cart, user) {',
      '  let totalCents = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);',
      '  if (user.isPremium) totalCents = Math.round(totalCents * 0.9);',
      '  return totalCents;',
      '}',
      'function checkoutSummary(cart, user) {',
      "  if (cart.items.length === 0) return 'Warenkorb leer';",
      "  if (!user) return 'Bitte anmelden';",
      '  const totalCents = cartTotalCents(cart, user);',
      '  const shippingCents = totalCents < FREE_SHIPPING_FROM_CENTS ? SHIPPING_CENTS : 0;',
      "  return 'Summe ' + ((totalCents + shippingCents) / 100).toFixed(2) + ' €, ' +",
      "    'Versand ' + (shippingCents / 100).toFixed(2) + ' €';",
      '}',
    ].join('\n'),
    run(cart, user) {
      const SHIPPING_CENTS = 499;
      const FREE_SHIPPING_FROM_CENTS = 5000;
      const cartTotalCents = (c: Cart, u: NonNullable<User>) => {
        let totalCents = c.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        if (u.isPremium) totalCents = Math.round(totalCents * 0.9);
        return totalCents;
      };
      if (cart.items.length === 0) return 'Warenkorb leer';
      if (!user) return 'Bitte anmelden';
      const totalCents = cartTotalCents(cart, user);
      const shippingCents = totalCents < FREE_SHIPPING_FROM_CENTS ? SHIPPING_CENTS : 0;
      return 'Summe ' + ((totalCents + shippingCents) / 100).toFixed(2) + ' €, ' +
        'Versand ' + (shippingCents / 100).toFixed(2) + ' €';
    },
  },
  {
    title: 'Doppeltes entfernen',
    why: 'Die Euro-Formatierung stand zweimal da. Jetzt kennt nur formatEuro das Format.',
    code: [
      'const SHIPPING_CENTS = 499;',
      'const FREE_SHIPPING_FROM_CENTS = 5000;',
      "const formatEuro = (cents) => (cents / 100).toFixed(2) + ' €';",
      'function cartTotalCents(cart, user) {',
      '  let totalCents = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);',
      '  if (user.isPremium) totalCents = Math.round(totalCents * 0.9);',
      '  return totalCents;',
      '}',
      'function checkoutSummary(cart, user) {',
      "  if (cart.items.length === 0) return 'Warenkorb leer';",
      "  if (!user) return 'Bitte anmelden';",
      '  const totalCents = cartTotalCents(cart, user);',
      '  const shippingCents = totalCents < FREE_SHIPPING_FROM_CENTS ? SHIPPING_CENTS : 0;',
      '  return `Summe ${formatEuro(totalCents + shippingCents)}, Versand ${formatEuro(shippingCents)}`;',
      '}',
    ].join('\n'),
    run(cart, user) {
      const SHIPPING_CENTS = 499;
      const FREE_SHIPPING_FROM_CENTS = 5000;
      const formatEuro = (cents: number) => (cents / 100).toFixed(2) + ' €';
      const cartTotalCents = (c: Cart, u: NonNullable<User>) => {
        let totalCents = c.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        if (u.isPremium) totalCents = Math.round(totalCents * 0.9);
        return totalCents;
      };
      if (cart.items.length === 0) return 'Warenkorb leer';
      if (!user) return 'Bitte anmelden';
      const totalCents = cartTotalCents(cart, user);
      const shippingCents = totalCents < FREE_SHIPPING_FROM_CENTS ? SHIPPING_CENTS : 0;
      return `Summe ${formatEuro(totalCents + shippingCents)}, Versand ${formatEuro(shippingCents)}`;
    },
  },
];

/** Die vier Aufrufe aus der Einstiegsfrage der Lektion */
const ITEMS: Item[] = [{ price: 4999, quantity: 1 }, { price: 899, quantity: 1 }];
const CHECKS: { label: string; cart: Cart; user: User }[] = [
  { label: 'Premium', cart: { items: ITEMS }, user: { isPremium: true } },
  { label: 'Standard', cart: { items: [{ price: 1999, quantity: 2 }] }, user: { isPremium: false } },
  { label: 'Gast', cart: { items: ITEMS }, user: null },
  { label: 'Leer', cart: { items: [] }, user: null },
];

/* </clean-code-data> */

const indentOf = (line: string) => line.length - line.trimStart().length;

/* ------------------------------------------------------------------------------------------ */
/* Demo 1: Verschachtelung                                                                     */
/* ------------------------------------------------------------------------------------------ */

const NEST_VERSION_OPTIONS = [
  { value: 'nested' as const, label: 'Verschachtelt' },
  { value: 'flat' as const, label: 'Guard Clauses' },
];
const NEST_CASE_OPTIONS = (Object.keys(NEST_CASES) as NestCase[]).map((value) => ({ value, label: NEST_CASES[value].label }));

const NEST_WHY: Record<NestVersion, string> = {
  nested: 'Jede Bedingung schiebt den Rest eine Ebene tiefer. Die Meldung steht weit weg von ihrer Prüfung.',
  flat: 'Jeder Sonderfall endet sofort in seiner eigenen Zeile. Der Normalfall steht ganz unten auf Ebene 1.',
};

const show = (value: string | null) => (value === null ? 'null' : `'${value}'`);

export function NestingDepth() {
  const [version, setVersion] = useState<NestVersion>('nested');
  const [caseKey, setCaseKey] = useState<NestCase>('unverified');

  const { cart, user } = NEST_CASES[caseKey];
  const result = NEST_RUN[version](cart, user);
  const other = NEST_RUN[version === 'nested' ? 'flat' : 'nested'](cart, user);

  const lines = NEST_CODE[version].split('\n');
  // Die Zeile, die das Ergebnis zurückgibt: return mit genau diesem Wert
  const exitIndex = lines.findIndex((line) => line.includes(`return ${show(result)};`));
  const exitLevel = indentOf(lines[exitIndex]) / 2;
  const maxLevel = Math.max(...lines.map((line) => indentOf(line) / 2));

  return (
    <div className="jsclean-mini">
      <Playground
        title="Wie tief liegt der Ausgang?"
        task={null}
        onReset={() => {
          setVersion('nested');
          setCaseKey('unverified');
        }}
        controls={
          <div className="jsclean-selects">
            <Select label="Version" value={version} options={NEST_VERSION_OPTIONS} onChange={setVersion} />
            <Select label="Fall" value={caseKey} options={NEST_CASE_OPTIONS} onChange={setCaseKey} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="jsclean-code jsclean-code--nest" aria-label={`Code, Version ${version === 'nested' ? 'verschachtelt' : 'mit Guard Clauses'}`} tabIndex={0}>
            <code>
              {lines.map((line, index) => {
                const level = indentOf(line) / 2;
                const isExit = index === exitIndex;
                return (
                  <span key={index} className="jsclean-line" data-exit={isExit ? 'true' : undefined}>
                    {Array.from({ length: level }, (_, guide) => (
                      <span key={guide} className="jsclean-guide" data-level={guide + 1} aria-hidden="true">
                        {'  '}
                      </span>
                    ))}
                    {line.trimStart()}
                    {isExit ? <span className="sr-only"> (hier endet die Funktion)</span> : null}
                    {'\n'}
                  </span>
                );
              })}
            </code>
          </pre>
        }
        result={
          <div role="status" className="jsclean-result">
            <p>
              <strong>Ergebnis:</strong> <code>{show(result)}</code>, Ausgang in Zeile {exitIndex + 1} auf Ebene {exitLevel}.
              Tiefste Ebene im Code: {maxLevel}.
            </p>
            <p>{NEST_WHY[version]}</p>
            <p className="jsclean-same">
              Andere Version, gleicher Fall: <code>{show(other)}</code> {other === result ? '(gleich)' : '(anders!)'}
            </p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Demo 2: Refactoring in Schritten                                                            */
/* ------------------------------------------------------------------------------------------ */

const START_RESULTS = CHECKS.map(({ cart, user }) => VERSIONS[0].run(cart, user));
const LAST = VERSIONS.length - 1;

export function RefactoringSteps() {
  const [step, setStep] = useState(0);
  const version = VERSIONS[step];
  const lines = version.code.split('\n');
  const previous = step > 0 ? VERSIONS[step - 1].code.split('\n').map((line) => line.trim()) : null;
  const currentTrimmed = new Set(lines.map((line) => line.trim()));
  const isNew = (line: string) => previous !== null && !previous.includes(line.trim());
  const changedCount = previous ? lines.filter(isNew).length : 0;
  const removedCount = previous ? previous.filter((line) => !currentTrimmed.has(line)).length : 0;

  const results = CHECKS.map(({ cart, user }) => version.run(cart, user));
  const sameCount = results.filter((value, index) => value === START_RESULTS[index]).length;

  return (
    <div className="jsclean-mini">
      <Playground
        title="Refactoring in Schritten"
        task={null}
        onReset={() => setStep(0)}
        controls={
          <div className="jsclean-nav">
            <button type="button" className="btn btn-ghost jsclean-btn" onClick={() => setStep(step - 1)} disabled={step === 0}>
              Zurück
            </button>
            <p className="jsclean-pos" aria-live="polite">
              Schritt {step} von {LAST}
            </p>
            <button type="button" className="btn btn-ghost jsclean-btn" onClick={() => setStep(step + 1)} disabled={step === LAST}>
              Weiter
            </button>
          </div>
        }
        previewLabel="Code"
        preview={
          <>
            <p className="jsclean-steptitle">
              {step === 0 ? 'Start' : `${step}. ${version.title}`}
              {previous ? (
                <span className="jsclean-diff">
                  {' '}
                  · {changedCount} neu/geändert, {removedCount} entfernt
                </span>
              ) : null}
            </p>
            <pre className="jsclean-code jsclean-code--steps" aria-label={`Code nach Schritt ${step}`} tabIndex={0}>
              <code>
                {lines.map((line, index) => {
                  const fresh = isNew(line);
                  return (
                    <span key={index} className="jsclean-line" data-new={fresh ? 'true' : undefined}>
                      {line}
                      {fresh ? <span className="sr-only"> (neu oder geändert)</span> : null}
                      {'\n'}
                    </span>
                  );
                })}
              </code>
            </pre>
          </>
        }
        result={
          <div role="status" className="jsclean-result">
            <p>{version.why}</p>
            <p className="sr-only">
              {sameCount} von {CHECKS.length} Ausgaben gleich wie beim Start.
            </p>
            <dl className="jsclean-checks">
              {CHECKS.map((check, index) => (
                <div key={check.label} data-same={results[index] === START_RESULTS[index] ? 'true' : 'false'}>
                  <dt>{check.label}</dt>
                  <dd>
                    <span aria-hidden="true">{results[index] === START_RESULTS[index] ? '✓ ' : '✗ '}</span>
                    {results[index]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        }
      />
    </div>
  );
}
