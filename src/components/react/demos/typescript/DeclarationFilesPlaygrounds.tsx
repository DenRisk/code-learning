'use client';

import { useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-declaration-files.css';

/*
 * Drei kleine Demos für typescript/declaration-files (Shop: cart.ts, Bibliothek price-format, window.shopConfig).
 * Hier läuft kein Compiler. Alle angezeigten Ausgaben, Typen und Meldungen stammen aus echten Läufen von
 * tsc 7.1.2 (gegengeprüft mit TypeScript 6.0.3, strict, Dezember 2026) in kleinen Testprojekten.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Was landet in .js, was in .d.ts?                                                         */
/* ------------------------------------------------------------------------------------------ */

type Piece = 'interface' | 'internal' | 'constLit' | 'letStr' | 'fnInferred' | 'fnAnnotated' | 'typeAlias';

interface Split {
  label: string;
  source: string;
  /** Ausgabe in cart.js, null = nichts */
  js: string | null;
  /** Ausgabe in cart.d.ts, null = nichts */
  dts: string | null;
  why: string;
}

/** Ausgaben von tsc 7.1.2 mit declaration: true (Funktionsrümpfe mit … gekürzt) */
const PIECES: Record<Piece, Split> = {
  interface: {
    label: 'export interface Product',
    source: 'export interface Product {\n  id: number; name: string; price: number;\n}',
    js: null,
    dts: 'export interface Product { … }',
    why: 'Ein Interface ist reiner Typ. Im JavaScript bleibt nichts, in der .d.ts steht es vollständig.',
  },
  internal: {
    label: 'const ohne export',
    source: 'const FREE_SHIPPING_FROM = 5000;',
    js: 'const FREE_SHIPPING_FROM = 5000;',
    dts: null,
    why: 'Code ohne export braucht kein anderes Modul. Er landet nur im JavaScript.',
  },
  constLit: {
    label: "export const currency = 'EUR'",
    source: "export const currency = 'EUR';",
    js: "export const currency = 'EUR';",
    dts: 'export declare const currency = "EUR";',
    why: 'Der Wert steht im JavaScript. Die .d.ts behält nur den Literal-Typ, in einer erlaubten Kurzform mit =.',
  },
  letStr: {
    label: "export let defaultCurrency = 'EUR'",
    source: "export let defaultCurrency = 'EUR';",
    js: "export let defaultCurrency = 'EUR';",
    dts: 'export declare let defaultCurrency: string;',
    why: 'Eine let-Variable kann sich ändern. Deshalb steht in der .d.ts der allgemeine Typ string.',
  },
  fnInferred: {
    label: 'function ohne Rückgabetyp',
    source: 'export function shippingCost(subtotal: number) {\n  return subtotal >= 5000 ? 0 : 495;\n}',
    js: 'export function shippingCost(subtotal) { … }',
    dts: 'export declare function shippingCost(subtotal: number): 0 | 495;',
    why: 'Der Rumpf bleibt im JavaScript. In der .d.ts steht nur die Signatur, mit dem abgeleiteten Typ 0 | 495.',
  },
  fnAnnotated: {
    label: 'function mit : number',
    source: 'export function shippingFee(subtotal: number): number {\n  return subtotal >= 5000 ? 0 : 495;\n}',
    js: 'export function shippingFee(subtotal) { … }',
    dts: 'export declare function shippingFee(subtotal: number): number;',
    why: 'Mit Rückgabetyp übernimmt tsc deine Angabe. Die öffentliche Signatur hängt nicht mehr am Rumpf.',
  },
  typeAlias: {
    label: 'export type OrderStatus',
    source: "export type OrderStatus = 'open' | 'paid' | …;",
    js: null,
    dts: "export type OrderStatus = 'open' | 'paid' | …;",
    why: 'Ein Type Alias ist wie ein Interface nur Typ: im JavaScript weg, in der .d.ts unverändert.',
  },
};

const PIECE_OPTIONS = (Object.keys(PIECES) as Piece[]).map((id) => ({ value: id, label: PIECES[id].label }));

export function DtsSplitPlayground() {
  const [id, setId] = useState<Piece>('fnInferred');
  const p = PIECES[id];
  const NONE = '(nichts)';

  return (
    <div className="tdf-mini">
      <Playground
        title="Was landet in .js, was in .d.ts?"
        task={<p>Wähle eine Zeile aus cart.ts und vergleiche beide Ausgaben von tsc.</p>}
        onReset={() => setId('fnInferred')}
        controls={<Select label="Zeile in cart.ts" value={id} options={PIECE_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tdf-stack">
            <pre className="tdf-code" aria-label="Quelle cart.ts" tabIndex={0}>
              <code>{p.source}</code>
            </pre>
            <dl className="tdf-outs" aria-label="Ausgabe von tsc 7.1">
              <div className="tdf-out" data-empty={p.js === null}>
                <dt>cart.js</dt>
                <dd>
                  <code>{p.js ?? NONE}</code>
                </dd>
              </div>
              <div className="tdf-out" data-empty={p.dts === null}>
                <dt>cart.d.ts</dt>
                <dd>
                  <code>{p.dts ?? NONE}</code>
                </dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status" className="tdf-result">
            <p>
              <span className="sr-only">{`cart.js: ${p.js ?? NONE}. cart.d.ts: ${p.dts ?? NONE}. `}</span>
              {p.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Woher kommen die Typen für import 'price-format'?                                        */
/* ------------------------------------------------------------------------------------------ */

type Setup = 'jsOnly' | 'bundled' | 'atTypes' | 'own' | 'missing';
type StepState = 'hit' | 'miss' | 'skip';

interface Scenario {
  label: string;
  /** Zustand der drei Fundorte in der Reihenfolge, in der der Compiler sucht */
  steps: [StepState, StepState, StepState];
  /** Ergebnis für import { formatPrice } from 'price-format' */
  result: string;
  ok: boolean;
  why: string;
}

const STEP_LABELS = [
  'eigene .d.ts (declare module)',
  'Typen im Paket',
  '@types/price-format',
] as const;

const STEP_TEXT: Record<StepState, string> = { hit: 'gefunden', miss: 'fehlt', skip: 'übersprungen' };

/** Geprüft mit tsc 7.1.2 und 6.0.3 im Testprojekt (strict) */
const SCENARIOS: Record<Setup, Scenario> = {
  jsOnly: {
    label: 'nur das JavaScript-Paket',
    steps: ['miss', 'miss', 'miss'],
    result: "TS7016: Could not find a declaration file for module 'price-format'. …",
    ok: false,
    why: 'Das Paket ist da, aber ohne Typen. Mit strict ein Fehler, sonst still any.',
  },
  bundled: {
    label: 'Paket bringt index.d.ts mit',
    steps: ['miss', 'hit', 'skip'],
    result: 'formatPrice(cents: number, currency?: Currency): string',
    ok: true,
    why: 'Der beste Fall: Die Typen passen immer zur installierten Version.',
  },
  atTypes: {
    label: '+ @types/price-format',
    steps: ['miss', 'miss', 'hit'],
    result: 'function formatPrice(cents: number, currency?: Currency): string',
    ok: true,
    why: 'Typen von DefinitelyTyped. Für Importe gilt das auch mit "types": [].',
  },
  own: {
    label: '+ eigene price-format.d.ts',
    steps: ['hit', 'skip', 'skip'],
    result: 'function formatPrice(cents: number, currency?: Currency): string',
    ok: true,
    why: 'Deine Ambient-Deklaration kommt zuerst und gewinnt sogar gegen @types.',
  },
  missing: {
    label: 'Paket nicht installiert',
    steps: ['miss', 'miss', 'miss'],
    result: "TS2307: Cannot find module 'price-format' …",
    ok: false,
    why: 'Weder JavaScript noch Typen: Erst npm install hilft.',
  },
};

const SETUP_OPTIONS = (Object.keys(SCENARIOS) as Setup[]).map((id) => ({ value: id, label: SCENARIOS[id].label }));

export function TypenQuellePlayground() {
  const [setup, setSetup] = useState<Setup>('jsOnly');
  const s = SCENARIOS[setup];

  return (
    <div className="tdf-mini">
      <Playground
        title="Woher kommen die Typen?"
        task={<p>Wo findet TypeScript die Typen?</p>}
        onReset={() => setSetup('jsOnly')}
        controls={<Select label="Im Projekt" value={setup} options={SETUP_OPTIONS} onChange={setSetup} />}
        previewLabel="Modell"
        preview={
          <div className="tdf-stack">
            <pre className="tdf-code" aria-label="Code" tabIndex={0}>
              <code>{"import { formatPrice } from 'price-format';"}</code>
            </pre>
            <ol className="tdf-steps" aria-label="Suchreihenfolge">
              {s.steps.map((st, i) => (
                <li key={STEP_LABELS[i]} className="tdf-step" data-state={st}>
                  <span className="tdf-step-name">{STEP_LABELS[i]}</span>
                  <span className="tdf-step-state">{STEP_TEXT[st]}</span>
                </li>
              ))}
            </ol>
            <p className="tdf-verdict" data-ok={s.ok}>
              <span className="tdf-verdict-head">{s.ok ? 'Signatur:' : 'Compiler:'}</span> <code>{s.result}</code>
            </p>
          </div>
        }
        result={
          <div role="status" className="tdf-result">
            <p>
              <span className="sr-only">{`${s.ok ? 'Signatur' : 'Fehler'}: ${s.result}. `}</span>
              {s.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. global.d.ts: Skript oder Modul?                                                          */
/* ------------------------------------------------------------------------------------------ */

interface GlobalCase {
  result: string;
  ok: boolean;
  why: string;
}

/** key: `${isModule}-${withGlobal}`, geprüft mit tsc 7.1.2 und 6.0.3 */
const GLOBAL_CASES: Record<string, GlobalCase> = {
  'false-false': {
    result: '"EUR" | "USD"',
    ok: true,
    why: 'Ohne import und export ist die Datei ein Skript. Ihr Window ist das globale und verschmilzt.',
  },
  'false-true': {
    result: 'TS2669 in global.d.ts, TS2339 bei window.shopConfig',
    ok: false,
    why: 'declare global ist nur in einem Modul erlaubt. In einem Skript ist ohnehin alles global.',
  },
  'true-false': {
    result: "TS2339: Property 'shopConfig' does not exist on type 'Window & …'.",
    ok: false,
    why: 'Im Modul ist dieses Window ein neues, lokales Interface. In der Datei selbst meldet tsc nichts.',
  },
  'true-true': {
    result: '"EUR" | "USD"',
    ok: true,
    why: 'Modul plus declare global: Die Deklaration landet im globalen Scope und verschmilzt mit Window.',
  },
};

export function GlobalModulPlayground() {
  const [isModule, setIsModule] = useState(true);
  const [withGlobal, setWithGlobal] = useState(false);
  const c = GLOBAL_CASES[`${isModule}-${withGlobal}`];

  const body = withGlobal
    ? 'declare global {\n  interface Window { shopConfig: { currency: … } }\n}'
    : 'interface Window { shopConfig: { currency: … } }';
  const code = `// global.d.ts\n${isModule ? 'export {};\n' : ''}${body}`;

  return (
    <div className="tdf-mini">
      <Playground
        title="global.d.ts: Skript oder Modul?"
        task={<p>Kennt window danach shopConfig?</p>}
        onReset={() => {
          setIsModule(true);
          setWithGlobal(false);
        }}
        controls={
          <>
            <Toggle label="export {} (Modul)" checked={isModule} onChange={setIsModule} />
            <Toggle label="declare global" checked={withGlobal} onChange={setWithGlobal} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tdf-stack">
            <pre className="tdf-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <p className="tdf-verdict" data-ok={c.ok}>
              <span className="tdf-verdict-head">window.shopConfig.currency:</span> <code>{c.result}</code>
            </p>
          </div>
        }
        result={
          <div role="status" className="tdf-result">
            <p>
              <span className="sr-only">{`Ergebnis: ${c.result}. `}</span>
              {c.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
