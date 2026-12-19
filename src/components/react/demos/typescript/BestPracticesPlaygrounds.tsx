'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-best-practices.css';

/*
 * Zwei kleine Modelle für typescript/best-practices. Hier läuft kein Compiler.
 * 1. Urteil: acht Ausschnitte aus dem Shop, je „zu clever“, „passt“ oder „zu lax“.
 *    Alle Typaussagen mit Twoslash (TS 6.0.3) und tsc 7.1.2 geprüft (z. B. first(products): unknown).
 * 2. Migration: derselbe JavaScript-Code in vier Stufen. Meldungen mit tsc 7.1.2 erzeugt
 *    (allowJs, checkJs/@ts-check mit strict false, mit strict, mit JSDoc-Typen), 6.0.3 meldet dieselben Codes.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Zu clever, passt oder zu lax?                                                            */
/* ------------------------------------------------------------------------------------------ */

type Verdict = 'clever' | 'ok' | 'lax';

const VERDICTS: { value: Verdict; label: string }[] = [
  { value: 'clever', label: 'zu clever' },
  { value: 'ok', label: 'passt' },
  { value: 'lax', label: 'zu lax' },
];

const LABEL: Record<Verdict, string> = { clever: 'zu clever', ok: 'passt', lax: 'zu lax' };

const SNIPPETS: { code: string; verdict: Verdict; why: string }[] = [
  {
    code: 'const cart = JSON.parse(raw) as Cart;',
    verdict: 'lax',
    why: 'JSON.parse liefert any, as Cart glaubt alles. Besser: unknown und ein Type Guard.',
  },
  {
    code: 'export function cartTotal(\n  lines: CartLine[],\n): number { /* … */ }',
    verdict: 'ok',
    why: 'Typen genau an der Grenze: Parameter und Rückgabe. Innen leitet TypeScript ab.',
  },
  {
    code: "type WithoutId<T> = T extends { id: unknown }\n  ? Omit<T, 'id'> : T;\ntype ProductDraft = WithoutId<Product>;",
    verdict: 'clever',
    why: "Ein Conditional Type für genau einen Fall. Omit<Product, 'id'> sagt dasselbe direkt.",
  },
  {
    code: 'function addToCart(cart: any, product: Product) {',
    verdict: 'lax',
    why: 'any schaltet die Prüfung für cart ab. Ein Tippfehler wie cart.itmes fällt erst im Browser auf.',
  },
  {
    code: "type ProductDraft = Omit<Product, 'id'>;",
    verdict: 'ok',
    why: 'Abgeleitet statt kopiert: Neue Felder von Product sind automatisch dabei.',
  },
  {
    code: 'function first<T, U extends T[]>(\n  items: U,\n): T | undefined',
    verdict: 'clever',
    why: 'T steht in keinem Parameter und wird zu unknown. first<T>(items: T[]) ist kürzer und genauer.',
  },
  {
    code: 'const selected =\n  createState<Product | null>(null);',
    verdict: 'ok',
    why: 'Der Startwert null verrät nichts. Ohne Typargument wäre T = null.',
  },
  {
    code: 'const line = items.find((i) => i.productId === id)!;\nline.quantity += 1;',
    verdict: 'lax',
    why: 'Das ! versteckt das undefined von find. Besser: if (!line) return;',
  },
];

export function UrteilPlayground() {
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<(Verdict | 'none')[]>(() => SNIPPETS.map(() => 'none'));
  const snippet = SNIPPETS[index];
  const choice = choices[index];
  const last = SNIPPETS.length - 1;

  const choose = (value: Verdict | 'none') => setChoices(choices.map((c, i) => (i === index ? value : c)));

  let result = 'Wähl ein Urteil, dann erscheint die Begründung.';
  let state: 'open' | 'ok' | 'bad' = 'open';
  if (choice !== 'none') {
    const right = choice === snippet.verdict;
    state = right ? 'ok' : 'bad';
    result = `${right ? 'Stimmt' : `Eher ${LABEL[snippet.verdict]}`}: ${snippet.why}`;
  }

  return (
    <div className="tsbp-mini">
      <Playground
        title="Zu clever, passt oder zu lax?"
        task={<p>Acht Ausschnitte aus dem Shop. Wie urteilst du?</p>}
        onReset={() => {
          setIndex(0);
          setChoices(SNIPPETS.map(() => 'none'));
        }}
        controls={
          <div className="tsbp-ctl">
            <div className="tsbp-nav">
              <button type="button" className="btn btn-ghost tsbp-step" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                Zurück
              </button>
              <span className="tsbp-count">
                Ausschnitt {index + 1} von {SNIPPETS.length}
              </span>
              <button type="button" className="btn btn-ghost tsbp-step" disabled={index === last} onClick={() => setIndex(index + 1)}>
                Weiter
              </button>
            </div>
            <Segmented<Verdict | 'none'> label="Urteil" value={choice} options={VERDICTS} onChange={choose} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="tsbp-pre" aria-label={`Ausschnitt ${index + 1}`}>
            <code>{snippet.code}</code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsbp-res" data-state={state}>
              {result}
            </p>
          </div>
        }
        note={<>Typaussagen mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Migration: Was findet welche Stufe?                                                      */
/* ------------------------------------------------------------------------------------------ */

type Stage = 'allowJs' | 'check' | 'strict' | 'jsdoc';

const STAGES: { value: Stage; label: string }[] = [
  { value: 'allowJs', label: 'allowJs' },
  { value: 'check', label: '@ts-check' },
  { value: 'strict', label: '+ strict' },
  { value: 'jsdoc', label: '+ JSDoc' },
];

const JS_LINES = [
  'const cart = { items: [] };',
  'const addToCart = (cart, productId, quantity) =>',
  '  cart.itmes.push({ productId, quantity });',
  "addToCart(cart, 3, '2');",
  'cart.items.lenght;',
];

/** Gemessen mit tsc 7.1.2 (6.0.3 gleich): Meldungen je Zeile */
const STAGE_ERRORS: Record<Stage, (string | null)[]> = {
  allowJs: [null, null, null, null, null],
  check: [null, null, null, null, 'TS2551'],
  strict: [null, 'TS7006', null, null, 'TS2551'],
  jsdoc: [null, null, 'TS2551', 'TS2345', 'TS2551'],
};

const STAGE_TEXT: Record<Stage, string> = {
  allowJs: 'Keine Meldung: allowJs nimmt die Datei auf, prüft sie aber nicht.',
  check: "Z. 5 TS2551 (lenght auf any[]). Die Parameter sind any, itmes und '2' bleiben unbemerkt.",
  strict: 'Z. 2 TS7006 für alle drei Parameter, Z. 5 TS2551 (jetzt never[]).',
  jsdoc: "Z. 3 TS2551 (itmes), Z. 4 TS2345 ('2' ist keine number), Z. 5 TS2551.",
};

export function MigrationsStufenPlayground() {
  const [stage, setStage] = useState<Stage>('allowJs');
  const errors = STAGE_ERRORS[stage];

  return (
    <div className="tsbp-mini">
      <Playground
        title="Was findet welche Stufe?"
        task={<p>Derselbe JavaScript-Code, immer strenger geprüft.</p>}
        onReset={() => setStage('allowJs')}
        controls={
          <div className="tsbp-ctl">
            <Segmented label="Stufe" value={stage} options={STAGES} onChange={setStage} />
          </div>
        }
        previewLabel="Code"
        preview={
          <>
            <ol className="tsbp-code" aria-label="Geprüfter Code, cart.js">
              {JS_LINES.map((line, i) => (
                <li key={line} data-state={errors[i] ? 'bad' : 'ok'}>
                  <code>{line}</code>
                  {errors[i] && <span className="sr-only"> (Fehler {errors[i]})</span>}
                </li>
              ))}
            </ol>
            {stage === 'jsdoc' && <p className="tsbp-hint">Dazu JSDoc: cart ist Cart, die Zahlen sind number.</p>}
          </>
        }
        result={
          <div role="status">
            <p className="tsbp-res" data-state={errors.some(Boolean) ? 'bad' : 'ok'}>
              {STAGE_TEXT[stage]}
            </p>
          </div>
        }
        note={<>Modell: Meldungen von tsc 7.1.2, vorab erzeugt.</>}
      />
    </div>
  );
}
