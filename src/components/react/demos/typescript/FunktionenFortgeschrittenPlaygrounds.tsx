'use client';

import { useState, useSyncExternalStore } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-funktionen-fortgeschritten.css';

/*
 * Drei kleine Demos für typescript/funktionen-fortgeschritten (Bestellliste im Admin-Dashboard).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Meldungen sind vorher mit dem echten
 * Compiler erzeugt (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, Fehlercodes zusätzlich
 * mit tsc 7.0.2 und 7.1.2, strict, Dezember 2026).
 * Laufzeitergebnisse: Die gezeigten Callbacks bzw. Aufrufe sind fester Code in dieser Datei und
 * werden auf festen Beispieldaten wirklich ausgeführt (keine Eingaben der Besucher).
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

const subscribe = () => () => {};
/** true erst im Browser (Laufzeitergebnisse nicht beim Rendern auf dem Server berechnen) */
const useInBrowser = () => useSyncExternalStore(subscribe, () => true, () => false);

/* ------------------------------------------------------------------------------------------ */
/* 1. Passt der Callback zum Vertrag?                                                          */
/* ------------------------------------------------------------------------------------------ */

interface DemoOrder {
  id: number;
  subtotal: number;
}

const SAMPLE_ORDERS: DemoOrder[] = [
  { id: 1041, subtotal: 4999 },
  { id: 1042, subtotal: 1299 },
  { id: 1043, subtotal: 12999 },
];

type Slot = 'sort' | 'listener';

const SLOT_OPTIONS: { value: Slot; label: string }[] = [
  { value: 'sort', label: 'sortOrders' },
  { value: 'listener', label: 'onOrderUpdated' },
];

const SLOT_CODE: Record<Slot, string> = {
  sort: 'type CompareOrders = (a: Order, b: Order) => number;',
  listener: 'type OrderListener = (order: Order) => void;',
};

interface CallbackCase {
  label: string;
  call: string;
  /** null = kompiliert; sonst Code, Kopfzeile und optional Detailzeile (geprüft) */
  error: { code: string; head: string; detail?: string } | null;
  /** Laufzeit: echte Ausführung (nur bei error === null) */
  run?: () => string;
  why: string;
}

const CALLBACKS: Record<Slot, CallbackCase[]> = {
  sort: [
    {
      label: '(a, b) => a.subtotal - b.subtotal',
      call: 'sortOrders(orders, (a, b) => a.subtotal - b.subtotal);',
      error: null,
      run: () =>
        [...SAMPLE_ORDERS]
          .sort((a, b) => a.subtotal - b.subtotal)
          .map((o) => `#${o.id}`)
          .join(', '),
      why: 'Zwei Parameter, eine Zahl zurück: genau der Vertrag.',
    },
    {
      label: '() => 0',
      call: 'sortOrders(orders, () => 0);',
      error: null,
      run: () =>
        [...SAMPLE_ORDERS]
          .sort(() => 0)
          .map((o) => `#${o.id}`)
          .join(', '),
      why: 'Weniger Parameter sind erlaubt. 0 heißt „gleich“, die Reihenfolge bleibt (sort ist stabil).',
    },
    {
      label: '(a, b) => a.subtotal > b.subtotal',
      call: 'sortOrders(orders, (a, b) => a.subtotal > b.subtotal);',
      error: { code: 'TS2322', head: "Type 'boolean' is not assignable to type 'number'." },
      why: 'Der Vertrag verlangt eine Zahl. false würde zur Laufzeit als 0 („gleich“) gelten, die Sortierung wäre unzuverlässig.',
    },
    {
      label: '(a: Order, b: Order, c: Order) => 0',
      call: 'sortOrders(orders, (a: Order, b: Order, c: Order) => 0);',
      error: {
        code: 'TS2345',
        head: "Argument of type '(a: Order, b: Order, c: Order) => number' is not assignable to parameter of type 'CompareOrders'.",
        detail: 'Target signature provides too few arguments. Expected 3 or more, but got 2.',
      },
      why: 'Der Callback verlangt ein drittes Argument, sortOrders liefert nur zwei.',
    },
  ],
  listener: [
    {
      label: '(order) => updatedIds.push(order.id)',
      call: 'onOrderUpdated((order) => updatedIds.push(order.id));',
      error: null,
      run: () => {
        const updatedIds: number[] = [];
        const listener = (order: DemoOrder) => updatedIds.push(order.id);
        const returned = listener(SAMPLE_ORDERS[1]);
        return `Rückgabe ${returned} (ignoriert), updatedIds = [${updatedIds.join(', ')}]`;
      },
      why: 'push liefert eine Zahl. void im Callback-Typ heißt: Die Rückgabe wird ignoriert.',
    },
    {
      label: 'async (order) => { await saveOrder(order); }',
      call: 'onOrderUpdated(async (order) => {\n  await saveOrder(order);\n});',
      error: null,
      run: () => {
        const listener = async (order: DemoOrder) => order.id;
        const returned = listener(SAMPLE_ORDERS[1]);
        return `Rückgabe: ${returned instanceof Promise ? 'ein Promise' : String(returned)} (ignoriert)`;
      },
      why: 'Kompiliert, auch ein Promise ist „irgendein Wert“. Aber niemand wartet darauf: Ein Fehler darin bleibt unbehandelt.',
    },
    {
      label: '(order): void => updatedIds.push(order.id)',
      call: 'onOrderUpdated((order): void =>\n  updatedIds.push(order.id));',
      error: { code: 'TS2322', head: "Type 'number' is not assignable to type 'void'." },
      why: 'Hier steht void am Pfeil selbst. Eine Funktion, die du selbst mit void annotierst, darf nichts zurückgeben.',
    },
    {
      label: '(order: Order, source: string) => {}',
      call: 'onOrderUpdated((order: Order, source: string) => {});',
      error: {
        code: 'TS2345',
        head: "Argument of type '(order: Order, source: string) => void' is not assignable to parameter of type 'OrderListener'.",
        detail: 'Target signature provides too few arguments. Expected 2 or more, but got 1.',
      },
      why: 'Der Listener verlangt ein zweites Argument, das nie übergeben wird.',
    },
  ],
};

export function CallbackVertragPlayground() {
  const [slot, setSlot] = useState<Slot>('sort');
  const [index, setIndex] = useState('0');
  const inBrowser = useInBrowser();
  const c = CALLBACKS[slot][Number(index)];
  const options = CALLBACKS[slot].map((cb, i) => ({ value: String(i), label: cb.label }));
  const runtime = c.error ? null : inBrowser && c.run ? c.run() : null;

  return (
    <div className="tff-mini">
      <Playground
        title="Passt der Callback?"
        task={<p>Der Callback-Typ ist der Vertrag der aufrufenden Funktion.</p>}
        onReset={() => {
          setSlot('sort');
          setIndex('0');
        }}
        controls={
          <>
            <Segmented
              label="Funktion"
              value={slot}
              options={SLOT_OPTIONS}
              onChange={(s) => {
                setSlot(s);
                setIndex('0');
              }}
            />
            <Select label="Callback" value={index} options={options} onChange={setIndex} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tff-code" aria-label="Code" tabIndex={0}>
            <code>{`${SLOT_CODE[slot]}\n\n${c.call}`}</code>
          </pre>
        }
        result={
          <div role="status" className="tff-result">
            {c.error ? (
              <>
                <p className="tff-verdict" data-ok="false">
                  Compiler: {c.error.code}
                </p>
                <p className="tff-msg">
                  <code>{c.error.head}</code>
                  {c.error.detail ? (
                    <>
                      <br />
                      <code>{c.error.detail}</code>
                    </>
                  ) : null}
                </p>
              </>
            ) : (
              <>
                <p className="tff-verdict" data-ok="true">
                  Compiler: kein Fehler
                </p>
                <p className="tff-small">
                  Laufzeit: <code>{runtime ?? '…'}</code>
                </p>
              </>
            )}
            <p>{c.why}</p>
          </div>
        }
        note={<>Modell: Meldungen mit dem Compiler geprüft, Laufzeit echt (feste Daten).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welche Overload gewinnt?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type SigId = 'id' | 'ids' | 'any';
type OrderingId = 'specific' | 'generalLast' | 'generalFirst';
type ArgId = 'one' | 'many' | 'selection' | 'text';

const SIGNATURES: Record<SigId, { text: string; returns: string }> = {
  id: { text: '(id: number): Order | undefined', returns: 'Order | undefined' },
  ids: { text: '(ids: number[]): Order[]', returns: 'Order[]' },
  // Anzeige des Ergebnisses in der festen Typ-Reihenfolge von TypeScript 7 (geprüft)
  any: { text: '(query: number | number[]): Order | Order[] | undefined', returns: 'Order[] | Order | undefined' },
};

const ORDERINGS: Record<OrderingId, SigId[]> = {
  specific: ['id', 'ids'],
  generalLast: ['id', 'ids', 'any'],
  generalFirst: ['any', 'id', 'ids'],
};

const ORDERING_OPTIONS: { value: OrderingId; label: string }[] = [
  { value: 'specific', label: 'nur die zwei genauen' },
  { value: 'generalLast', label: 'allgemeine Overload unten' },
  { value: 'generalFirst', label: 'allgemeine Overload oben' },
];

const ARGS: Record<ArgId, { label: string; call: string; fits: Record<SigId, boolean> }> = {
  one: { label: '1042', call: 'findOrder(1042)', fits: { id: true, ids: false, any: true } },
  many: { label: '[1042, 1043]', call: 'findOrder([1042, 1043])', fits: { id: false, ids: true, any: true } },
  selection: {
    label: 'selection: number | number[]',
    call: 'findOrder(selection)',
    fits: { id: false, ids: false, any: true },
  },
  text: { label: "'1042' (Text)", call: "findOrder('1042')", fits: { id: false, ids: false, any: false } },
};

const ARG_OPTIONS = (Object.keys(ARGS) as ArgId[]).map((id) => ({ value: id, label: ARGS[id].label }));

type Mark = 'no' | 'chosen' | 'skipped';
const MARK_TEXT: Record<Mark, string> = { no: 'passt nicht', chosen: 'gewählt', skipped: 'nicht mehr geprüft' };
const MARK_ICON: Record<Mark, string> = { no: '✗', chosen: '✓', skipped: '–' };

export function OverloadAuswahlPlayground() {
  const [ordering, setOrdering] = useState<OrderingId>('generalLast');
  const [arg, setArg] = useState<ArgId>('one');
  const sigs = ORDERINGS[ordering];
  const a = ARGS[arg];
  const chosenIndex = sigs.findIndex((s) => a.fits[s]);
  const marks: Mark[] = sigs.map((_, i) => (chosenIndex === -1 || i < chosenIndex ? 'no' : i === chosenIndex ? 'chosen' : 'skipped'));
  const chosen = chosenIndex === -1 ? null : sigs[chosenIndex];

  let why: string;
  if (!chosen) {
    why = a.fits.any
      ? 'Keine einzelne Overload nimmt eine Union. Die Implementierungssignatur zählt nicht, sie ist von außen unsichtbar.'
      : 'Ein String passt zu keiner Overload.';
  } else if (chosen === 'any' && arg !== 'selection') {
    why = 'Die allgemeine Overload oben passt schon. Die genaue darunter wird nie erreicht.';
  } else if (chosen === 'any') {
    why = 'Nur die allgemeine Overload passt. Der breite Typ ist ehrlich: Auch der Aufrufer weiß nicht, was zurückkommt.';
  } else {
    why = 'Die erste passende Overload gewinnt. Der Rückgabetyp ist genau.';
  }

  return (
    <div className="tff-mini">
      <Playground
        title="Welche Overload?"
        task={<p>Die erste passende Overload gewinnt.</p>}
        onReset={() => {
          setOrdering('generalLast');
          setArg('one');
        }}
        controls={
          <>
            <Select label="Overloads" value={ordering} options={ORDERING_OPTIONS} onChange={setOrdering} />
            <Select label="Argument" value={arg} options={ARG_OPTIONS} onChange={setArg} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tff-stack">
            <ol className="tff-sigs" aria-label="Overloads von findOrder, von oben nach unten">
              {sigs.map((s, i) => (
                <li key={s} data-mark={marks[i]}>
                  <span aria-hidden="true" className="tff-mark">
                    {MARK_ICON[marks[i]]}
                  </span>
                  <code>{SIGNATURES[s].text}</code>
                  <span className="sr-only">{`: ${MARK_TEXT[marks[i]]}`}</span>
                </li>
              ))}
            </ol>
            <p className="tff-impl">
              Implementierung: für Aufrufer unsichtbar
            </p>
            <pre className="tff-code" aria-label="Aufruf" tabIndex={0}>
              <code>{`const result = ${a.call};`}</code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="tff-result">
            {chosen ? (
              <p className="tff-verdict" data-ok={chosen === 'any' && arg !== 'selection' ? 'false' : 'true'}>
                <span className="sr-only">{`Overload ${chosenIndex + 1} gewählt. `}</span>
                <code>{`result: ${SIGNATURES[chosen].returns}`}</code>
              </p>
            ) : (
              <p className="tff-verdict" data-ok="false">
                TS2769: <code>No overload matches this call.</code>
              </p>
            )}
            <p>{why}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wer setzt this?                                                                          */
/* ------------------------------------------------------------------------------------------ */

type CallId = 'method' | 'detached' | 'mapDirect' | 'mapArrow' | 'mapBind';

interface PriceFormatterDemo {
  currency: string;
  format(this: PriceFormatterDemo, cents: number): string;
}

/* Echtes Objekt: Diese Datei ist ein ES-Modul, also gilt strict mode. Ohne Objekt ist this undefined. */
const priceFormatter: PriceFormatterDemo = {
  currency: 'EUR',
  format(cents) {
    return `${(cents / 100).toFixed(2)} ${this.currency}`;
  },
};

/* Bewusst wie im gezeigten Code. Der Cast unterdrückt nur in DIESER Datei die Prüfung (TS2684). */
const detachedFormat = priceFormatter.format as unknown as (cents: number) => string;
const unboundForMap = priceFormatter.format as unknown as (cents: number) => string;

interface CallCase {
  label: string;
  code: string;
  /** null = kein Compilerfehler (geprüft) */
  error: { code: string; head: string } | null;
  run: () => string;
  why: string;
}

const show = (v: string | string[]) => (Array.isArray(v) ? `[${v.map((s) => `"${s}"`).join(', ')}]` : `"${v}"`);

const CALLS: Record<CallId, CallCase> = {
  method: {
    label: 'priceFormatter.format(1299)',
    code: 'priceFormatter.format(1299);',
    error: null,
    run: () => show(priceFormatter.format(1299)),
    why: 'Aufruf als Methode: this ist priceFormatter.',
  },
  detached: {
    label: 'const format = …; format(1299)',
    code: 'const format = priceFormatter.format;\nformat(1299);',
    error: {
      code: 'TS2684',
      head: "The 'this' context of type 'void' is not assignable to method's 'this' of type 'PriceFormatter'.",
    },
    run: () => show(detachedFormat(1299)),
    why: 'Ohne Objekt aufgerufen. Direkte Aufrufe prüft der Compiler immer.',
  },
  mapDirect: {
    label: '[…].map(priceFormatter.format)',
    code: '[1299, 4999].map(priceFormatter.format);',
    error: null,
    run: () => show([1299, 4999].map(unboundForMap)),
    why: 'Der Compiler schweigt: Der Callback-Typ von map deklariert kein this. Zur Laufzeit ruft map die Funktion ohne Objekt auf.',
  },
  mapArrow: {
    label: '[…].map((cents) => priceFormatter.format(cents))',
    code: '[1299, 4999].map(\n  (cents) => priceFormatter.format(cents)\n);',
    error: null,
    run: () => show([1299, 4999].map((cents) => priceFormatter.format(cents))),
    why: 'Der Pfeil ruft format als Methode auf. this stimmt.',
  },
  mapBind: {
    label: '[…].map(priceFormatter.format.bind(priceFormatter))',
    code: '[1299, 4999].map(\n  priceFormatter.format.bind(priceFormatter)\n);',
    error: null,
    run: () => show([1299, 4999].map(priceFormatter.format.bind(priceFormatter))),
    why: 'bind legt this fest. Typ der gebundenen Funktion: (cents: number) => string.',
  },
};

const CALL_OPTIONS = (Object.keys(CALLS) as CallId[]).map((id) => ({ value: id, label: CALLS[id].label }));

function runSafely(fn: () => string): { ok: boolean; text: string } {
  try {
    return { ok: true, text: fn() };
  } catch (e) {
    const err = e as Error;
    return { ok: false, text: `${err.name}: ${err.message}` };
  }
}

export function ThisKontextPlayground() {
  const [id, setId] = useState<CallId>('mapDirect');
  const inBrowser = useInBrowser();
  const c = CALLS[id];
  // Fehlermeldungen unterscheiden sich je Browser: erst im Browser ausführen
  const r = inBrowser ? runSafely(c.run) : null;

  return (
    <div className="tff-mini">
      <Playground
        title="Wer setzt this?"
        task={<p>Gleiche Methode, verschiedene Aufrufe. Was sagt der Compiler, was passiert wirklich?</p>}
        onReset={() => setId('mapDirect')}
        controls={<Select label="Aufruf" value={id} options={CALL_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <pre className="tff-code" aria-label="Code" tabIndex={0}>
            <code>{`// format(this: PriceFormatter, cents: number)\n// liest this.currency\n${c.code}`}</code>
          </pre>
        }
        result={
          <div role="status" className="tff-result">
            <div className="tff-pair">
              <div className="tff-cell" data-ok={c.error ? 'false' : 'true'}>
                <p className="tff-cell-head">Compiler</p>
                {c.error ? (
                  <p className="tff-msg">
                    <strong>{c.error.code}</strong> <code>{c.error.head}</code>
                  </p>
                ) : (
                  <p className="tff-msg">kein Fehler</p>
                )}
              </div>
              <div className="tff-cell" data-ok={r ? (r.ok ? 'true' : 'false') : 'true'}>
                <p className="tff-cell-head">Laufzeit</p>
                <p className="tff-msg">
                  <code>{r ? r.text : 'wird im Browser ausgeführt …'}</code>
                </p>
              </div>
            </div>
            <p>{c.why}</p>
          </div>
        }
        note={<>Modell: Compilermeldungen geprüft, Laufzeit echt ausgeführt (feste Daten, Meldung deines Browsers).</>}
      />
    </div>
  );
}
