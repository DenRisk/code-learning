'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-interviewvorbereitung.css';

/*
 * Demo für javascript/interviewvorbereitung: Ausgabe vorhersagen.
 * Fünf vorgegebene Schnipsel (Coercion, Closure, this, Event Loop, Referenz). Der Besucher wählt
 * eine von drei Ausgaben. Danach läuft der fest eingebaute Code des Schnipsels wirklich im Browser
 * (nur reiner Code, Timer und Promises; kein DOM, kein Netzwerk, kein Storage). Statt console.log
 * sammelt `log` die Zeilen. Ob die Wahl stimmt, entscheidet der Vergleich mit der echten Ausgabe.
 * Besucher geben nichts ein; es wird nichts aus Eingaben ausgeführt.
 */

type Log = (...values: unknown[]) => void;

interface Snippet {
  value: string;
  label: string;
  /** Angezeigter Code (gleich wie `run`, nur console.log statt log) */
  code: string;
  /** Mögliche Ausgaben; mehrere Zeilen mit „, “ getrennt */
  options: [string, string, string];
  why: string;
  link: { href: string; text: string };
  run: (log: Log) => void;
}

/** Werte so formatieren, wie console.log sie zeigt (hier nur primitive Werte) */
const fmt = (value: unknown) => String(value);

/** Führt den Schnipsel aus, wartet auf Microtasks und Timer und liefert die Zeilen mit „, “ verbunden */
async function execute(fn: (log: Log) => void): Promise<string> {
  const lines: string[] = [];
  const log: Log = (...values) => lines.push(values.map(fmt).join(' '));
  try {
    fn(log);
  } catch (err) {
    lines.push(`Uncaught ${err instanceof Error ? err.name : typeof err}`);
  }
  // Timer mit 0 ms (Schnipsel „Event Loop“) laufen vor diesem Timer
  await new Promise((resolve) => setTimeout(resolve, 20));
  return lines.join(', ');
}

const SNIPPETS: Snippet[] = [
  {
    value: 'coercion',
    label: 'Coercion: Menge',
    code: ["const qty = '3'; // aus einem <input>", 'console.log(qty * 2, qty + 2);'].join('\n'),
    options: ['6 5', '6 32', '32 32'],
    why: 'Mal wandelt immer in Zahlen um. Plus verkettet, sobald ein Operand ein String ist.',
    link: { href: '/javascript/type-coercion/#plus-verketten-oder-addieren', text: 'Type Coercion' },
    run: (log) => {
      const qty = '3';
      // @ts-expect-error Absicht: String mal Zahl (implizite Umwandlung)
      log(qty * 2, qty + 2);
    },
  },
  {
    value: 'closure',
    label: 'Closure: Zähler',
    code: [
      'function createCounter() {',
      '  let count = 0;',
      '  return () => ++count;',
      '}',
      'const a = createCounter();',
      'const b = createCounter();',
      'a();',
      'console.log(a(), b());',
    ].join('\n'),
    options: ['2 2', '2 1', '1 1'],
    why: 'Jeder Aufruf von createCounter legt ein eigenes count an. a und b teilen nichts.',
    link: { href: '/javascript/closures/#zwei-zähler-zwei-scopes', text: 'Closures' },
    run: (log) => {
      function createCounter() {
        let count = 0;
        return () => ++count;
      }
      const a = createCounter();
      const b = createCounter();
      a();
      log(a(), b());
    },
  },
  {
    value: 'this',
    label: 'this: Methode',
    code: [
      'const keyboard = {',
      "  name: 'Keyboard',",
      '  label() { return this.name; },',
      '};',
      "const mouse = { name: 'Mouse' };",
      'mouse.label = keyboard.label;',
      'console.log(keyboard.label(), mouse.label());',
    ].join('\n'),
    options: ['Keyboard Keyboard', 'Keyboard Mouse', 'Keyboard undefined'],
    why: 'this hängt am Aufruf, nicht am Ort der Definition: Es ist das Objekt vor dem Punkt.',
    link: { href: '/javascript/this-keyword/#methodenaufrufe-das-objekt-vor-dem-punkt', text: 'this' },
    run: (log) => {
      const keyboard: { name: string; label(): string } = {
        name: 'Keyboard',
        label() {
          return this.name;
        },
      };
      const mouse: { name: string; label?: () => string } = { name: 'Mouse' };
      mouse.label = keyboard.label;
      log(keyboard.label(), mouse.label());
    },
  },
  {
    value: 'loop',
    label: 'Event Loop',
    code: [
      "console.log('A');",
      "setTimeout(() => console.log('B'), 0);",
      'Promise.resolve()',
      "  .then(() => console.log('C'))",
      "  .then(() => console.log('D'));",
      "queueMicrotask(() => console.log('E'));",
      "console.log('F');",
    ].join('\n'),
    options: ['A, F, C, D, E, B', 'A, F, C, E, D, B', 'A, F, B, C, E, D'],
    why: 'Erst synchron (A, F), dann alle Microtasks (C, E, dann D aus der Kette), zuletzt der Task B.',
    link: { href: '/javascript/event-loop/#reihenfolge-aufgaben-sicher-lösen', text: 'Event Loop' },
    run: (log) => {
      log('A');
      setTimeout(() => log('B'), 0);
      Promise.resolve()
        .then(() => log('C'))
        .then(() => log('D'));
      queueMicrotask(() => log('E'));
      log('F');
    },
  },
  {
    value: 'reference',
    label: 'Referenz: Parameter',
    code: [
      'function addItem(cart) {',
      "  cart.items.push('Mouse');",
      '  cart = { items: [] };',
      '  return cart.items.length;',
      '}',
      "const cart = { items: ['Keyboard'] };",
      'console.log(addItem(cart), cart.items.length);',
    ].join('\n'),
    options: ['0 1', '0 2', '2 2'],
    why: 'push ändert das geteilte Objekt. Die Neuzuweisung ändert nur den Parameter, nicht cart draußen.',
    link: { href: '/javascript/values-references/#typischer-fehler-den-parameter-neu-zuweisen', text: 'Werte und Referenzen' },
    run: (log) => {
      function addItem(cart: { items: string[] }) {
        cart.items.push('Mouse');
        cart = { items: [] };
        return cart.items.length;
      }
      const cart = { items: ['Keyboard'] };
      log(addItem(cart), cart.items.length);
    },
  },
];

const OPTIONS = SNIPPETS.map((s) => ({ value: s.value, label: s.label }));
const START = 'loop';

export function OutputPredictor() {
  const askId = useId();
  const [snippetId, setSnippetId] = useState(START);
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<{ snippetId: string; output: string } | null>(null);
  const s = SNIPPETS.find((x) => x.value === snippetId) ?? SNIPPETS[0];

  // Erst nach der Wahl wirklich ausführen
  useEffect(() => {
    if (choice === null) return;
    let cancelled = false;
    execute(s.run).then((output) => {
      if (!cancelled) setResult({ snippetId: s.value, output });
    });
    return () => {
      cancelled = true;
    };
  }, [s, choice]);

  const pick = (value: string) => {
    setSnippetId(value);
    setChoice(null);
    setResult(null);
  };
  const current = choice !== null && result?.snippetId === s.value ? result : null;
  const correct = current !== null && choice !== null && s.options[choice] === current.output;

  // Die Auswahl-Buttons verschwinden: Fokus auf das Ergebnis setzen, damit er nicht verloren geht
  const verdictRef = useRef<HTMLParagraphElement>(null);
  const shown = current !== null;
  useEffect(() => {
    if (shown) verdictRef.current?.focus({ preventScroll: true });
  }, [shown]);

  return (
    <div className="jsiv-mini">
      <Playground
        title="Ausgabe vorhersagen"
        onReset={() => pick(START)}
        controls={<Select label="Schnipsel" value={snippetId} options={OPTIONS} onChange={pick} />}
        previewLabel="Code"
        preview={
          <pre className="jsiv-code" aria-label="Code" tabIndex={0}>
            <code>{s.code}</code>
          </pre>
        }
        result={
          <div className="jsiv-result">
            {choice === null ? (
              <div className="jsiv-choices" role="group" aria-labelledby={askId}>
                <p className="jsiv-ask" id={askId}>
                  Was steht in der Konsole?
                </p>
                {s.options.map((option, i) => (
                  <button key={option} type="button" className="jsiv-choice" onClick={() => setChoice(i)}>
                    <code>{option}</code>
                  </button>
                ))}
              </div>
            ) : null}
            <div role="status">
              {choice === null ? null : current ? (
                <>
                  <p ref={verdictRef} tabIndex={-1} className="jsiv-verdict" data-ok={correct ? 'true' : 'false'}>
                    <strong>{correct ? 'Richtig.' : 'Nicht ganz.'}</strong> Deine Wahl: <code>{s.options[choice]}</code>
                  </p>
                  <p className="jsiv-out">
                    <span>Echte Ausgabe</span>
                    <code>{current.output}</code>
                  </p>
                  <p className="jsiv-why">{s.why}</p>
                  <p className="jsiv-more">
                    Mehr dazu: <a href={s.link.href}>{s.link.text}</a>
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
