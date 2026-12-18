'use client';

import { useState } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-async-funktionen.css';

/*
 * Drei kleine Demos für typescript/async-funktionen (Shop: Bestelldetailseite).
 * Hier läuft kein Compiler, kein Netzwerk und kein Besuchercode. Die Zeiten sind frei gewählt
 * (Modell). Alle angezeigten Typen sind vorher mit dem echten Compiler erzeugt (TypeScript 6.0.3
 * mit stableTypeOrdering über Twoslash in der Lektion, dieselben Fälle mit tsc 7.0.2 und 7.1.2, strict,
 * Dezember 2026). Das Laufzeitverhalten von Promise.all / Promise.allSettled folgt MDN.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Ladeplan: nacheinander oder mit Promise.all                                              */
/* ------------------------------------------------------------------------------------------ */

type Strategy = 'seq' | 'all';

const STRATEGY_OPTIONS = [
  { value: 'seq', label: 'nacheinander' },
  { value: 'all', label: 'Promise.all' },
] as const;

const ORDER_MS = 300;
const USER_MS = 400;
const SCALE_MS = 1800;

const STRATEGY_CODE: Record<Strategy, string> = {
  seq: [
    'const order = await loadOrder(orderId);',
    'const user = await loadUser(order.userId);',
    'const products = await loadProducts(ids);',
  ].join('\n'),
  all: [
    'const order = await loadOrder(orderId);',
    'const [user, products] = await Promise.all([',
    '  loadUser(order.userId), loadProducts(ids),',
    ']);',
  ].join('\n'),
};

interface Bar {
  name: string;
  start: number;
  end: number;
}

export function LadeplanPlayground() {
  const [strategy, setStrategy] = useState<Strategy>('seq');
  const [productsMs, setProductsMs] = useState(600);

  const bars: Bar[] =
    strategy === 'seq'
      ? [
          { name: 'loadOrder', start: 0, end: ORDER_MS },
          { name: 'loadUser', start: ORDER_MS, end: ORDER_MS + USER_MS },
          { name: 'loadProducts', start: ORDER_MS + USER_MS, end: ORDER_MS + USER_MS + productsMs },
        ]
      : [
          { name: 'loadOrder', start: 0, end: ORDER_MS },
          { name: 'loadUser', start: ORDER_MS, end: ORDER_MS + USER_MS },
          { name: 'loadProducts', start: ORDER_MS, end: ORDER_MS + productsMs },
        ];
  const total = Math.max(...bars.map((b) => b.end));
  const seqTotal = ORDER_MS + USER_MS + productsMs;
  const saved = seqTotal - total;

  return (
    <div className="tsaf-mini">
      <Playground
        title="Wann ist die Seite fertig?"
        task={<p>Vergleiche die Gesamtzeit beider Varianten.</p>}
        onReset={() => {
          setStrategy('seq');
          setProductsMs(600);
        }}
        controls={
          <>
            <Segmented label="Laden" value={strategy} options={STRATEGY_OPTIONS} onChange={setStrategy} />
            <Slider label="loadProducts dauert" value={productsMs} min={100} max={1000} step={100} unit=" ms" onChange={setProductsMs} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tsaf-stack">
            <pre className="tsaf-code" aria-label="Code" tabIndex={0}>
              <code>{STRATEGY_CODE[strategy]}</code>
            </pre>
            <ol className="tsaf-timeline" aria-label="Zeitleiste der Anfragen">
              {bars.map((b) => (
                <li key={b.name}>
                  <code className="tsaf-tl-name">{b.name}</code>
                  <span className="tsaf-tl-track" aria-hidden="true">
                    <span className="tsaf-tl-bar" style={{ left: `${(b.start / SCALE_MS) * 100}%`, width: `${((b.end - b.start) / SCALE_MS) * 100}%` }} />
                    <span className="tsaf-tl-end" style={{ left: `${(total / SCALE_MS) * 100}%` }} />
                  </span>
                  <span className="tsaf-small tsaf-tl-range">{`${b.start}–${b.end} ms`}</span>
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <div role="status" className="tsaf-result">
            <p className="tsaf-row" data-ok={strategy === 'all' ? 'true' : 'warn'}>
              <strong>Laufzeit:</strong> Seite fertig nach <strong>{total} ms</strong>
              {strategy === 'all' ? ` (${saved} ms gespart)` : ' (Summe aller Anfragen)'}
            </p>
            <p className="tsaf-row" data-ok="true">
              <strong>Compiler:</strong> beide Male <code>user: User</code>, <code>products: Product[]</code>
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Zeiten frei gewählt, Typen mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Promise.all oder Promise.allSettled, wenn eine Anfrage scheitert                          */
/* ------------------------------------------------------------------------------------------ */

type Combinator = 'all' | 'allSettled';
type ProductsOutcome = 'ok' | 'fail';

const COMBINATOR_OPTIONS = [
  { value: 'all', label: 'Promise.all' },
  { value: 'allSettled', label: 'Promise.allSettled' },
] as const;

const OUTCOME_OPTIONS = [
  { value: 'ok', label: 'erfüllt' },
  { value: 'fail', label: 'abgelehnt (503)' },
] as const;

/** Geprüft mit Twoslash (Lektion: „Ein Tuple als Ergebnis“ und „Ein Ergebnis pro Position“) */
const RESULT_TYPE: Record<Combinator, string> = {
  all: '[User, Product[]]',
  allSettled: '[PromiseSettledResult<User>, PromiseSettledResult<Product[]>]',
};

interface LogLine {
  ms: number;
  text: string;
  kind: 'ok' | 'bad' | 'muted' | 'final';
}

function settleLog(combinator: Combinator, outcome: ProductsOutcome): { log: LogLine[]; value: string; page: string; ok: 'true' | 'false' | 'warn' } {
  if (outcome === 'ok') {
    const log: LogLine[] = [
      { ms: 400, text: 'loadUser erfüllt', kind: 'ok' },
      { ms: 600, text: 'loadProducts erfüllt', kind: 'ok' },
      { ms: 600, text: `${combinator === 'all' ? 'Promise.all' : 'Promise.allSettled'} erfüllt`, kind: 'final' },
    ];
    return combinator === 'all'
      ? { log, value: '[user, products]', page: 'Kunde und Produkte werden angezeigt.', ok: 'true' }
      : {
          log,
          value: "[{ status: 'fulfilled', value }, { status: 'fulfilled', value }]",
          page: 'Kunde und Produkte werden angezeigt.',
          ok: 'true',
        };
  }
  if (combinator === 'all') {
    return {
      log: [
        { ms: 200, text: 'loadProducts abgelehnt: HttpError 503', kind: 'bad' },
        { ms: 200, text: 'Promise.all abgelehnt → catch (error: unknown)', kind: 'final' },
        { ms: 400, text: 'loadUser erfüllt, Ergebnis wird ignoriert', kind: 'muted' },
      ],
      value: 'keiner, await wirft den HttpError',
      page: 'Fehlerseite, obwohl der Kunde geladen wurde.',
      ok: 'false',
    };
  }
  return {
    log: [
      { ms: 200, text: 'loadProducts abgelehnt: HttpError 503', kind: 'bad' },
      { ms: 400, text: 'loadUser erfüllt', kind: 'ok' },
      { ms: 400, text: 'Promise.allSettled erfüllt', kind: 'final' },
    ],
    value: "[{ status: 'fulfilled', value }, { status: 'rejected', reason }]",
    page: 'Kunde wird angezeigt, Positionen nur mit Produkt-ID.',
    ok: 'warn',
  };
}

export function AllSettledPlayground() {
  const [combinator, setCombinator] = useState<Combinator>('all');
  const [outcome, setOutcome] = useState<ProductsOutcome>('fail');
  const r = settleLog(combinator, outcome);

  return (
    <div className="tsaf-mini">
      <Playground
        title="Eine Anfrage scheitert"
        task={<p>Was liefert <code>await</code>, wenn die Produkt-API ausfällt?</p>}
        onReset={() => {
          setCombinator('all');
          setOutcome('fail');
        }}
        controls={
          <div className="tsaf-two">
            <Select label="Kombinator" value={combinator} options={COMBINATOR_OPTIONS} onChange={setCombinator} />
            <Select label="loadProducts" value={outcome} options={OUTCOME_OPTIONS} onChange={setOutcome} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsaf-stack">
            <pre className="tsaf-code" aria-label="Code" tabIndex={0}>
              <code>{`const results = await ${combinator === 'all' ? 'Promise.all' : 'Promise.allSettled'}(\n  [loadUser(7), loadProducts(ids)]);`}</code>
            </pre>
            <ol className="tsaf-log" aria-label="Ereignisse in zeitlicher Reihenfolge">
              {r.log.map((l, i) => (
                <li key={i} data-kind={l.kind}>
                  <span className="tsaf-log-ms">{`${l.ms} ms`}</span>
                  <span>{l.text}</span>
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <div role="status" className="tsaf-result">
            <p className="tsaf-row" data-ok={r.ok}>
              <strong>Wert von results:</strong> <code className="tsaf-wrap">{r.value}</code>
              <br />
              {r.page}
            </p>
            <p className="tsaf-row" data-ok="true">
              <strong>Compiler:</strong> <code className="tsaf-wrap">{RESULT_TYPE[combinator]}</code>
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Zeiten frei gewählt, Typen mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Was landet im catch? getErrorMessage gegen as Error                                       */
/* ------------------------------------------------------------------------------------------ */

type Thrown = 'http404' | 'typeError' | 'string' | 'object';
type Handler = 'guard' | 'cast';

const THROWN_OPTIONS = [
  { value: 'http404', label: "new HttpError(404, 'Not Found')" },
  { value: 'typeError', label: "new TypeError('Failed to fetch')" },
  { value: 'string', label: "'Timeout' (ein String)" },
  { value: 'object', label: "{ code: 'ABORTED' } (ein Objekt)" },
] as const;

const HANDLER_OPTIONS = [
  { value: 'guard', label: 'getErrorMessage' },
  { value: 'cast', label: 'as Error' },
] as const;

const GUARD_LINES = [
  'function getErrorMessage(error: unknown): string {',
  '  if (error instanceof HttpError) return …404…;',
  '  if (error instanceof Error) return error.message;',
  "  if (typeof error === 'string') return error;",
  "  return 'Unbekannter Fehler';",
  '}',
];

/** Zeile in GUARD_LINES, Typ von error dort (Twoslash, Lektion: „Praxis: eine Funktion für Fehlermeldungen“), angezeigter Text */
const GUARD_RESULT: Record<Thrown, { line: number; type: string; shown: string }> = {
  http404: { line: 1, type: 'HttpError', shown: 'Bestellung nicht gefunden' },
  typeError: { line: 2, type: 'Error', shown: 'Failed to fetch' },
  string: { line: 3, type: 'string', shown: 'Timeout' },
  object: { line: 4, type: 'unknown', shown: 'Unbekannter Fehler' },
};

/** (error as Error).message zur Laufzeit */
const CAST_RESULT: Record<Thrown, string | undefined> = {
  http404: 'Not Found',
  typeError: 'Failed to fetch',
  string: undefined,
  object: undefined,
};

export function CatchPlayground() {
  const [thrown, setThrown] = useState<Thrown>('string');
  const [handler, setHandler] = useState<Handler>('cast');
  const g = GUARD_RESULT[thrown];
  const castShown = CAST_RESULT[thrown];

  return (
    <div className="tsaf-mini">
      <Playground
        title="Was landet im catch?"
        task={<p>Welche Meldung sieht der Kunde?</p>}
        onReset={() => {
          setThrown('string');
          setHandler('cast');
        }}
        controls={
          <>
            <Select label="Geworfen wird" value={thrown} options={THROWN_OPTIONS} onChange={setThrown} />
            <Segmented label="Auswertung im catch" value={handler} options={HANDLER_OPTIONS} onChange={setHandler} />
          </>
        }
        previewLabel="Modell"
        preview={
          handler === 'guard' ? (
            <ol className="tsaf-lines" aria-label="Code, die ausgeführte Zeile ist markiert">
              {GUARD_LINES.map((l, i) => (
                <li key={i} data-active={i === g.line ? 'true' : 'false'}>
                  <code>{l}</code>
                  {i === g.line && <span className="sr-only"> (wird ausgeführt)</span>}
                </li>
              ))}
            </ol>
          ) : (
            <pre className="tsaf-code" aria-label="Code" tabIndex={0}>
              <code>{'} catch (error) {\n  showError((error as Error).message);\n}'}</code>
            </pre>
          )
        }
        result={
          <div role="status" className="tsaf-result">
            {handler === 'guard' ? (
              <>
                <p className="tsaf-row" data-ok="true">
                  <strong>Compiler:</strong> in dieser Zeile ist <code>error</code> vom Typ <code>{g.type}</code>.
                </p>
                <p className="tsaf-row" data-ok="true">
                  <strong>Anzeige:</strong> „{g.shown}“
                </p>
              </>
            ) : (
              <>
                <p className="tsaf-row" data-ok="warn">
                  <strong>Compiler:</strong> kein Fehler. <code>as Error</code> behauptet nur, geprüft wird nichts.
                </p>
                <p className="tsaf-row" data-ok={castShown === undefined ? 'false' : 'true'}>
                  <strong>Anzeige:</strong>{' '}
                  {castShown === undefined ? (
                    <>
                      leer, <code>message</code> ist <code>undefined</code>
                    </>
                  ) : (
                    <>„{castShown}“{thrown === 'http404' ? ' (englisch, ohne Sonderfall für 404)' : ''}</>
                  )}
                </p>
              </>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
