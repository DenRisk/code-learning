'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-typische-fehler.css';

/*
 * Demo für javascript/typische-fehler: Fehler-Detektiv.
 * Acht vorgegebene Fälle. Der Besucher wählt einen Fall, tippt auf eine von drei Ursachen und sieht
 * danach die echte Ausgabe. Dafür läuft der fest eingebaute Code des Falls (und seine Korrektur)
 * wirklich im Browser: nur reiner Code, kein DOM, kein Netzwerk, kein Storage. Statt console.log
 * sammelt `log` die Zeilen. Ungefangene Fehler fängt die Demo selbst und zeigt nur den Typ
 * („Uncaught TypeError“), weil der Meldungstext je nach Browser anders ist.
 * Besucher geben nichts ein; es wird nichts aus Eingaben ausgeführt.
 */

type Log = (...values: unknown[]) => void;
type Lines = string[];

interface Case {
  value: string;
  label: string;
  /** Angezeigter Code (identisch mit `run`, nur console.log statt log) */
  code: string;
  options: [string, string, string];
  answer: 0 | 1 | 2;
  why: string;
  fix: string;
  link: { href: string; text: string };
  run: (log: Log) => void | Promise<void>;
  runFix: (log: Log) => void | Promise<void>;
}

/** Werte so formatieren, wie console.log sie zeigt (Strings oben ohne Anführungszeichen) */
function fmt(value: unknown, nested = false): string {
  if (typeof value === 'string') return nested ? `'${value}'` : value;
  if (Array.isArray(value)) return `[${value.map((v) => fmt(v, true)).join(', ')}]`;
  return String(value);
}

/** Führt den Fall wirklich aus und sammelt die Ausgabe. Wartet kurz auf Timer und Promises. */
async function execute(fn: (log: Log) => void | Promise<void>): Promise<Lines> {
  const lines: Lines = [];
  const log: Log = (...values) => lines.push(values.map((v) => fmt(v)).join(' '));
  try {
    await fn(log);
  } catch (err) {
    lines.push(`Uncaught ${err instanceof Error ? err.name : typeof err}`);
  }
  // Timer mit 0 ms (Fall „Closure in Schleife“) laufen vor diesem Timer
  await new Promise((resolve) => setTimeout(resolve, 20));
  return lines;
}

const CASES: Case[] = [
  {
    value: 'coercion',
    label: 'Menge plus 1',
    code: ["const quantity = '2'; // aus <input>", 'console.log(quantity + 1);'].join('\n'),
    options: ['quantity ist NaN', 'Ein String wird verkettet', '+ rundet die Zahl'],
    answer: 1,
    why: 'Werte aus Formularen sind Strings. Plus verkettet, sobald ein Operand ein String ist.',
    fix: 'console.log(Number(quantity) + 1);',
    link: { href: '/javascript/type-coercion/#werte-aus-formularen-und-urls-sind-strings', text: 'Type Coercion' },
    run: (log) => {
      const quantity = '2';
      log(quantity + 1);
    },
    runFix: (log) => {
      const quantity = '2';
      log(Number(quantity) + 1);
    },
  },
  {
    value: 'compare',
    label: 'Produkt suchen',
    code: ['const items = [{ productId: 7 }];', 'console.log(items.includes({ productId: 7 }));'].join('\n'),
    options: ['Objekte zählen per Referenz', 'includes kennt keine Objekte', 'productId ist ein String'],
    answer: 0,
    why: 'Das Literal ist ein neues Objekt. includes vergleicht bei Objekten die Referenz, nicht den Inhalt.',
    fix: 'console.log(items.some((i) => i.productId === 7));',
    link: { href: '/javascript/equality-vergleiche/#typischer-fehler-ein-objekt-im-array-suchen', text: 'Equality' },
    run: (log) => {
      const items = [{ productId: 7 }];
      log(items.includes({ productId: 7 }));
    },
    runFix: (log) => {
      const items = [{ productId: 7 }];
      log(items.some((i) => i.productId === 7));
    },
  },
  {
    value: 'tdz',
    label: 'Summe lesen',
    code: ['function checkout() {', '  console.log(total);', '  let total = 4999;', '}', 'checkout();'].join('\n'),
    options: ['total ist undefined', 'Zugriff in der TDZ', 'checkout fehlt noch'],
    answer: 1,
    why: 'total existiert schon, ist vor seiner Zeile aber nicht initialisiert: Temporal Dead Zone.',
    fix: 'const total = 4999; // erst deklarieren\nconsole.log(total);',
    link: { href: '/javascript/hoisting-tdz/#let-const-und-die-temporal-dead-zone', text: 'Hoisting und TDZ' },
    run: (log) => {
      // Der Minifier macht aus `let` ein `var` und würde die TDZ entfernen.
      // Deshalb läuft hier genau der gezeigte, feste Code-Text (keine Eingabe des Lernenden).
      const code = ['function checkout() {', '  console.log(total);', '  let total = 4999;', '}', 'checkout();'].join('\n');
      new Function('console', code)({ log });
    },
    runFix: (log) => {
      function checkout() {
        const total = 4999;
        log(total);
      }
      checkout();
    },
  },
  {
    value: 'loop',
    label: 'var in Schleife',
    code: ['for (var i = 0; i < 3; i++) {', '  setTimeout(() => console.log(i), 0);', '}'].join('\n'),
    options: ['setTimeout ist zu langsam', 'Alle teilen ein einziges i', 'i++ läuft doppelt'],
    answer: 1,
    why: 'var erzeugt ein i für die ganze Schleife. Die Callbacks laufen danach und lesen alle die 3.',
    fix: 'for (let i = 0; i < 3; i++) { … }',
    link: { href: '/javascript/closures/#der-klassiker-var-und-settimeout', text: 'Closures' },
    run: (log) => {
      for (var i = 0; i < 3; i++) {
        setTimeout(() => log(i), 0);
      }
    },
    runFix: (log) => {
      for (let i = 0; i < 3; i++) {
        setTimeout(() => log(i), 0);
      }
    },
  },
  {
    value: 'mutation',
    label: 'Adresse kopieren',
    code: [
      "const user = { address: { city: 'Berlin' } };",
      'const copy = { ...user };',
      "copy.address.city = 'Bonn';",
      'console.log(user.address.city);',
    ].join('\n'),
    options: ['Spread kopiert nur flach', 'const teilt alle Objekte', 'copy ist dieselbe Variable'],
    answer: 0,
    why: 'Spread kopiert nur die oberste Ebene. copy.address und user.address sind dasselbe Objekt.',
    fix: 'const copy = structuredClone(user);',
    link: { href: '/javascript/mutability/#shallow-copy-nur-die-oberste-ebene', text: 'Mutability' },
    run: (log) => {
      const user = { address: { city: 'Berlin' } };
      const copy = { ...user };
      copy.address.city = 'Bonn';
      log(user.address.city);
    },
    runFix: (log) => {
      const user = { address: { city: 'Berlin' } };
      const copy = structuredClone(user);
      copy.address.city = 'Bonn';
      log(user.address.city);
    },
  },
  {
    value: 'this',
    label: 'Methode weitergeben',
    code: [
      'class Cart {',
      '  prices = [4999, 1299];',
      '  count() { return this.prices.length; }',
      '}',
      'const cart = new Cart();',
      'const getCount = cart.count;',
      'console.log(getCount());',
    ].join('\n'),
    options: ['prices ist privat', 'Klassen brauchen new', 'this ging verloren'],
    answer: 2,
    why: 'getCount() hat kein Objekt vor dem Punkt. In Klassen (strict) ist this dann undefined.',
    fix: 'const getCount = () => cart.count();',
    link: { href: '/javascript/this-keyword/#verlust-des-funktionskontexts', text: 'this' },
    run: (log) => {
      class Cart {
        prices = [4999, 1299];
        count() {
          return this.prices.length;
        }
      }
      const cart = new Cart();
      const getCount = cart.count;
      log(getCount());
    },
    runFix: (log) => {
      class Cart {
        prices = [4999, 1299];
        count() {
          return this.prices.length;
        }
      }
      const cart = new Cart();
      const getCount = () => cart.count();
      log(getCount());
    },
  },
  {
    value: 'await',
    label: 'Produkt laden',
    code: [
      'async function loadProduct(id) {',
      "  return { id, name: 'Keyboard' };",
      '}',
      '// in einer async-Funktion:',
      'const product = loadProduct(7);',
      'console.log(product.name);',
    ].join('\n'),
    options: ['await fehlt', 'name ist nicht gesetzt', 'id ist kein String'],
    answer: 0,
    why: 'Ohne await steht in product ein Promise. Ein Promise hat keine Eigenschaft name.',
    fix: 'const product = await loadProduct(7);',
    link: { href: '/javascript/async-await/#typischer-fehler-das-promise-wie-den-wert-benutzen', text: 'Async und Await' },
    run: async (log) => {
      async function loadProduct(id: number) {
        return { id, name: 'Keyboard' };
      }
      const product: unknown = loadProduct(7);
      log((product as { name?: string }).name);
    },
    runFix: async (log) => {
      async function loadProduct(id: number) {
        return { id, name: 'Keyboard' };
      }
      const product = await loadProduct(7);
      log(product.name);
    },
  },
  {
    value: 'sort',
    label: 'Preise sortieren',
    code: ['const prices = [4999, 999, 12999];', 'console.log(prices.sort());'].join('\n'),
    options: ['sort sortiert absteigend', 'sort sortiert nach Länge', 'sort vergleicht Strings'],
    answer: 2,
    why: "Ohne Vergleichsfunktion vergleicht sort Strings: '1' vor '4' vor '9'.",
    fix: 'console.log(prices.sort((a, b) => a - b));',
    link: { href: '/javascript/funktionale-programmierung/#eine-vergleichsfunktion-für-zahlen', text: 'sort' },
    run: (log) => {
      const prices = [4999, 999, 12999];
      log(prices.sort());
    },
    runFix: (log) => {
      const prices = [4999, 999, 12999];
      log(prices.sort((a, b) => a - b));
    },
  },
];

const OPTIONS = CASES.map((c) => ({ value: c.value, label: c.label }));
const START = 'loop';

export function BugDetective() {
  const askId = useId();
  const [caseId, setCaseId] = useState(START);
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<{ caseId: string; bug: Lines; fixed: Lines } | null>(null);
  const c = CASES.find((x) => x.value === caseId) ?? CASES[0];

  // Erst nach der Wahl wirklich ausführen
  useEffect(() => {
    if (choice === null) return;
    let cancelled = false;
    Promise.all([execute(c.run), execute(c.runFix)]).then(([bug, fixed]) => {
      if (!cancelled) setResult({ caseId: c.value, bug, fixed });
    });
    return () => {
      cancelled = true;
    };
  }, [c, choice]);

  const pick = (value: string) => {
    setCaseId(value);
    setChoice(null);
    setResult(null);
  };
  const current = choice !== null && result?.caseId === c.value ? result : null;
  const correct = choice === c.answer;

  // Die Auswahl-Buttons verschwinden: Fokus auf das Ergebnis setzen, damit er nicht verloren geht
  const verdictRef = useRef<HTMLParagraphElement>(null);
  const shown = current !== null;
  useEffect(() => {
    if (shown) verdictRef.current?.focus({ preventScroll: true });
  }, [shown]);

  return (
    <div className="jsdet-mini">
      <Playground
        title="Fehler-Detektiv"
        onReset={() => pick(START)}
        controls={<Select label="Fall" value={caseId} options={OPTIONS} onChange={pick} />}
        previewLabel="Code"
        preview={
          <pre className="jsdet-code" aria-label="Code mit Fehler" tabIndex={0}>
            <code>{c.code}</code>
          </pre>
        }
        result={
          <div className="jsdet-result">
            {choice === null ? (
              <div className="jsdet-choices" role="group" aria-labelledby={askId}>
                <p className="jsdet-ask" id={askId}>
                  Was ist die Ursache?
                </p>
                {c.options.map((option, i) => (
                  <button key={option} type="button" className="jsdet-choice" onClick={() => setChoice(i)}>
                    {option}
                  </button>
                ))}
              </div>
            ) : null}
            <div role="status">
            {choice === null ? null : current ? (
              <>
                <p ref={verdictRef} tabIndex={-1} className="jsdet-verdict" data-ok={correct ? 'true' : 'false'}>
                  <strong>{correct ? 'Richtig: ' : 'Nicht ganz. Ursache: '}</strong>
                  {c.options[c.answer]}
                </p>
                <p className="jsdet-out">
                  <span>Ausgabe</span>
                  <code>{current.bug.join(', ')}</code>
                </p>
                <p className="jsdet-why">{c.why}</p>
                <pre className="jsdet-fix" aria-label="Korrektur">
                  <code>{c.fix}</code>
                </pre>
                <p className="jsdet-out" data-fixed="true">
                  <span>Korrigiert</span>
                  <code>{current.fixed.join(', ')}</code>
                </p>
                <p className="jsdet-more">
                  Mehr dazu: <a href={c.link.href}>{c.link.text}</a>
                </p>
              </>
            ) : (
              <p>Läuft …</p>
            )}
            </div>
          </div>
        }
      />
    </div>
  );
}
