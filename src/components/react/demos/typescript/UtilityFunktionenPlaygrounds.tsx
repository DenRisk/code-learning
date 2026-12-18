'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-utility-funktionen.css';

/*
 * Drei kleine Modelle für typescript/utility-funktionen. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Meldung wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering) und mit `tsc` 7.1.2 (strict, gleiche Codes und Texte), Dezember 2026.
 * 1. Welcher Utility Type liefert was? (eine Quelle, ein Ausdruck, ein Ergebnis)
 * 2. typeof oder nicht? (was in ReturnType<…> stehen darf)
 * 3. Abgeleiteter oder eigener Typ: Wo meldet sich der Fehler, wenn sich buildStats ändert?
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Welcher Helfer liefert was?                                                              */
/* ------------------------------------------------------------------------------------------ */

const SRC_FETCH = 'declare function fetchOrders(page: number, status?: OrderStatus): Promise<Order[]>;';
const SRC_CLASS = 'class ApiClient { constructor(baseUrl: string, timeoutMs?: number) {} }';
const SRC_THIS = 'declare function format(this: PriceFormatter, cents: number): string;';

type PickId = 'ret' | 'awaited' | 'params' | 'param1' | 'ctor' | 'inst' | 'thisType' | 'omitThis';

interface PickEntry {
  label: string;
  src: string;
  expr: string;
  result: string;
  summary: string;
}

const PICKS: Record<PickId, PickEntry> = {
  ret: {
    label: 'ReturnType',
    src: SRC_FETCH,
    expr: 'ReturnType<typeof fetchOrders>',
    result: 'Promise<Order[]>',
    summary: 'Der Rückgabetyp, so wie er dasteht: noch das Promise.',
  },
  awaited: {
    label: 'Awaited<ReturnType<…>>',
    src: SRC_FETCH,
    expr: 'Awaited<ReturnType<typeof fetchOrders>>',
    result: 'Order[]',
    summary: 'Awaited packt das Promise aus, wie await.',
  },
  params: {
    label: 'Parameters',
    src: SRC_FETCH,
    expr: 'Parameters<typeof fetchOrders>',
    result: '[page: number, status?: OrderStatus | undefined]',
    summary: 'Alle Parameter als Tuple, mit Namen und Fragezeichen.',
  },
  param1: {
    label: 'Parameters<…>[1]',
    src: SRC_FETCH,
    expr: 'Parameters<typeof fetchOrders>[1]',
    result: 'OrderStatus | undefined',
    summary: 'Ein einzelner Parameter über seinen Index, gezählt ab 0.',
  },
  ctor: {
    label: 'ConstructorParameters',
    src: SRC_CLASS,
    expr: 'ConstructorParameters<typeof ApiClient>',
    result: '[baseUrl: string, timeoutMs?: number | undefined]',
    summary: 'Die Parameter von new ApiClient(…) als Tuple.',
  },
  inst: {
    label: 'InstanceType',
    src: SRC_CLASS,
    expr: 'InstanceType<typeof ApiClient>',
    result: 'ApiClient',
    summary: 'Was new liefert: eine Instanz, also der Typ ApiClient.',
  },
  thisType: {
    label: 'ThisParameterType',
    src: SRC_THIS,
    expr: 'ThisParameterType<typeof format>',
    result: 'PriceFormatter',
    summary: 'Der Typ, den format als this verlangt.',
  },
  omitThis: {
    label: 'OmitThisParameter',
    src: SRC_THIS,
    expr: 'OmitThisParameter<typeof format>',
    result: '(cents: number) => string',
    summary: 'Dieselbe Funktion ohne this-Anforderung.',
  },
};

const PICK_OPTIONS = (Object.keys(PICKS) as PickId[]).map((id) => ({ value: id, label: PICKS[id].label }));

export function UtilityPickerPlayground() {
  const [id, setId] = useState<PickId>('ret');
  const pick = PICKS[id];

  return (
    <div className="tsuf-mini">
      <Playground
        title="Welcher Helfer liefert was?"
        task={<p>Utility Type wählen und das Ergebnis lesen.</p>}
        onReset={() => setId('ret')}
        controls={
          <div className="tsuf-ctl">
            <Select label="Utility Type" value={id} options={PICK_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsuf-code" aria-label="Code">
            <code>
              {pick.src}
              {'\n'}
              <span className="tsuf-kw">type</span> R = <span className="tsuf-new">{pick.expr}</span>;
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsuf-res">
              <code>R = {pick.result}</code>
            </p>
            <p>{pick.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. typeof oder nicht?                                                                       */
/* ------------------------------------------------------------------------------------------ */

type ArgId = 'value' | 'typeofValue' | 'alias' | 'typeofAlias';

interface Arg {
  label: string;
  ok: boolean;
  result: string;
  summary: string;
}

const ARGS: Record<ArgId, Arg> = {
  value: {
    label: 'formatPrice',
    ok: false,
    result: "TS2749: 'formatPrice' refers to a value, but is being used as a type here. Did you mean 'typeof formatPrice'?",
    summary: 'formatPrice ist ein Wert. In spitzen Klammern braucht es einen Typ.',
  },
  typeofValue: {
    label: 'typeof formatPrice',
    ok: true,
    result: 'R = string',
    summary: 'typeof macht aus dem Wert seinen Funktionstyp. Richtig.',
  },
  alias: {
    label: 'Formatter',
    ok: true,
    result: 'R = string',
    summary: 'Formatter ist schon ein Typ. Kein typeof nötig.',
  },
  typeofAlias: {
    label: 'typeof Formatter',
    ok: false,
    result: "TS2693: 'Formatter' only refers to a type, but is being used as a value here.",
    summary: 'typeof erwartet einen Wert. Formatter gibt es nur als Typ.',
  },
};

const ARG_OPTIONS = (Object.keys(ARGS) as ArgId[]).map((id) => ({ value: id, label: ARGS[id].label }));

export function TypeofPickerPlayground() {
  const [id, setId] = useState<ArgId>('value');
  const arg = ARGS[id];

  return (
    <div className="tsuf-mini">
      <Playground
        title="typeof oder nicht?"
        task={<p>Was steht in den spitzen Klammern?</p>}
        onReset={() => setId('value')}
        controls={
          <div className="tsuf-ctl">
            <Select label="In ReturnType<…>" value={id} options={ARG_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsuf-code" aria-label="Code">
            <code>
              <span className="tsuf-kw">function</span> formatPrice(cents: number): string {'{ … }'}
              {'\n'}
              <span className="tsuf-kw">type</span> Formatter = (cents: number) =&gt; string;
              {'\n'}
              <span className="tsuf-kw">type</span> R = ReturnType&lt;<span className="tsuf-new">{arg.label}</span>&gt;;
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsuf-res" data-state={arg.ok ? 'ok' : 'bad'}>
              <code>{arg.result}</code>
            </p>
            <p>{arg.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Abgeleitet oder eigener Typ: Wo meldet sich der Fehler?                                  */
/* ------------------------------------------------------------------------------------------ */

type ModeId = 'derived' | 'own';
type ChangeId = 'none' | 'rename' | 'text' | 'extra';

const MODE_OPTIONS: { value: ModeId; label: string }[] = [
  { value: 'derived', label: 'ReturnType' },
  { value: 'own', label: 'eigener Typ' },
];

const CHANGES: Record<ChangeId, { label: string; ret: string }> = {
  none: { label: 'keine Änderung', ret: 'count: orders.length, revenue: sum' },
  rename: { label: 'count → orderCount', ret: 'orderCount: orders.length, revenue: sum' },
  text: { label: 'revenue als Text', ret: 'count: orders.length, revenue: (sum / 100).toFixed(2)' },
  extra: { label: 'neues Feld debug', ret: 'count: orders.length, revenue: sum, debug: true' },
};

const CHANGE_OPTIONS = (Object.keys(CHANGES) as ChangeId[]).map((id) => ({ value: id, label: CHANGES[id].label }));

interface Outcome {
  where: 'buildStats' | 'renderTile' | null;
  msg: string;
  summary: string;
}

const OUTCOMES: Record<ModeId, Record<ChangeId, Outcome>> = {
  derived: {
    none: { where: null, msg: 'kein Fehler', summary: 'Der Typ ist, was die Funktion liefert.' },
    rename: {
      where: 'renderTile',
      msg: "TS2339: Property 'count' does not exist on type '{ orderCount: number; revenue: number; }'.",
      summary: 'Der Typ ist mitgewandert. Der Fehler zeigt sich erst beim Verwender.',
    },
    text: {
      where: 'renderTile',
      msg: "TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.",
      summary: 'revenue ist jetzt string. Das fällt erst bei formatPrice auf.',
    },
    extra: {
      where: null,
      msg: 'kein Fehler',
      summary: 'debug landet still im Typ, auch wenn das niemand wollte.',
    },
  },
  own: {
    none: { where: null, msg: 'kein Fehler', summary: 'Die Funktion erfüllt den vereinbarten Typ.' },
    rename: {
      where: 'buildStats',
      msg: "TS2353: Object literal may only specify known properties, and 'orderCount' does not exist in type 'DashboardStats'.",
      summary: 'Der Fehler steht genau dort, wo geändert wurde.',
    },
    text: {
      where: 'buildStats',
      msg: "TS2322: Type 'string' is not assignable to type 'number'.",
      summary: 'Der Vertrag sagt number. Die Funktion muss sich daran halten.',
    },
    extra: {
      where: 'buildStats',
      msg: "TS2353: Object literal may only specify known properties, and 'debug' does not exist in type 'DashboardStats'.",
      summary: 'Ein Feld, das nicht im Typ steht, wird sofort gemeldet.',
    },
  },
};

export function DerivedOrOwnPlayground() {
  const [mode, setMode] = useState<ModeId>('derived');
  const [change, setChange] = useState<ChangeId>('none');
  const outcome = OUTCOMES[mode][change];

  return (
    <div className="tsuf-mini">
      <Playground
        title="Wo meldet sich der Fehler?"
        task={<p>Typ wählen, Funktion ändern: Wer merkt es?</p>}
        onReset={() => {
          setMode('derived');
          setChange('none');
        }}
        controls={
          <div className="tsuf-ctl">
            <Segmented label="DashboardStats als" value={mode} options={MODE_OPTIONS} onChange={setMode} />
            <Select label="Änderung an buildStats" value={change} options={CHANGE_OPTIONS} onChange={setChange} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsuf-code" aria-label="Code">
            <code>
              <span className="tsuf-kw">function</span> buildStats(orders: Order[])
              {mode === 'own' ? <span className="tsuf-new">: DashboardStats</span> : null} {'{'}
              {'\n  '}
              <span className="tsuf-kw">return</span> {'{ '}
              <span className={change === 'none' ? undefined : 'tsuf-new'}>{CHANGES[change].ret}</span>
              {' };\n}'}
              {mode === 'derived' ? (
                <>
                  {'\n'}
                  <span className="tsuf-kw">type</span> DashboardStats = <span className="tsuf-new">ReturnType&lt;typeof buildStats&gt;</span>;
                </>
              ) : null}
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsuf-res" data-state={outcome.where ? 'bad' : 'ok'}>
              <strong>{outcome.where ? `Fehler in ${outcome.where}: ` : 'tsc: '}</strong>
              <code>{outcome.msg}</code>
            </p>
            <p>{outcome.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
