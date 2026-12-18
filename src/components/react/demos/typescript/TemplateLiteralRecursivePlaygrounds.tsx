'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-template-literal-recursive.css';

/*
 * Drei kleine Modelle für typescript/template-literal-recursive. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Meldung wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering) und mit `tsc` 7.1.2 (strict, gleiche Meldungen), Dezember 2026.
 * 1. Welche Strings erzeugt ein Template Literal Type?
 * 2. Route zerlegen: ohne und mit Rekursion
 * 3. Readonly oder DeepReadonly: welche Zuweisung meldet der Compiler?
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Strings entstehen?                                                                */
/* ------------------------------------------------------------------------------------------ */

type PatternId = 'single' | 'cross' | 'cap' | 'number';

const PATTERNS: Record<PatternId, { label: string; expr: string }> = {
  single: { label: 'cart/${CartAction}', expr: '`cart/${CartAction}`' },
  cross: { label: '${Entity}/${CartAction}', expr: '`${Entity}/${CartAction}`' },
  cap: { label: 'on${Capitalize<CartAction>}', expr: '`on${Capitalize<CartAction>}`' },
  number: { label: '${number}px', expr: '`${number}px`' },
};

const PATTERN_OPTIONS = (Object.keys(PATTERNS) as PatternId[]).map((id) => ({ value: id, label: PATTERNS[id].label }));

/** Reihenfolge wie in der Compilerausgabe (stableTypeOrdering) */
function members(pattern: PatternId, update: boolean): string[] {
  const actions = update ? ['add', 'clear', 'remove', 'update'] : ['add', 'clear', 'remove'];
  if (pattern === 'single') return actions.map((a) => `cart/${a}`);
  if (pattern === 'cross') return ['cart', 'order'].flatMap((e) => actions.map((a) => `${e}/${a}`));
  if (pattern === 'cap') return actions.map((a) => `on${a[0].toUpperCase()}${a.slice(1)}`);
  return [];
}

/** Beispiele für das Muster `${number}px` (geprüft) */
const PX_SAMPLES: { value: string; ok: boolean }[] = [
  { value: '16px', ok: true },
  { value: '1.5px', ok: true },
  { value: '16 px', ok: true },
  { value: '16', ok: false },
  { value: 'px', ok: false },
];

function unionSummary(pattern: PatternId, update: boolean): string {
  const n = update ? 4 : 3;
  if (pattern === 'single') return `${n} Strings: einer pro Aktion.`;
  if (pattern === 'cross') return `2 × ${n} = ${2 * n} Strings: jeder Bereich mit jeder Aktion.`;
  if (pattern === 'cap') return `${n} Strings: Capitalize wirkt auf jedes Mitglied, dann kommt on davor.`;
  return 'Keine Liste: unendlich viele Strings. Der Compiler prüft jeden Wert gegen das Muster, auch 16 px passt.';
}

export function TemplateUnionPlayground() {
  const [pattern, setPattern] = useState<PatternId>('single');
  const [update, setUpdate] = useState(false);
  const list = members(pattern, update);

  return (
    <div className="tslr-mini">
      <Playground
        title="Welche Strings entstehen?"
        task={<p>Wie viele Strings erlaubt das Muster?</p>}
        onReset={() => {
          setPattern('single');
          setUpdate(false);
        }}
        controls={
          <div className="tslr-ctl">
            <Select label="Muster" value={pattern} options={PATTERN_OPTIONS} onChange={setPattern} />
            <Toggle label="CartAction bekommt 'update'" checked={update} onChange={setUpdate} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tslr-split">
            <pre className="tslr-code" aria-label="Code">
              <code>
                <span className="tslr-kw">type</span> CartAction = &apos;add&apos; | &apos;remove&apos; | &apos;clear&apos;
                {update ? (
                  <>
                    {' '}
                    <span className="tslr-new">| &apos;update&apos;</span>
                  </>
                ) : null}
                ;
                {pattern === 'cross' ? (
                  <>
                    {'\n'}
                    <span className="tslr-kw">type</span> Entity = &apos;cart&apos; | &apos;order&apos;;
                  </>
                ) : null}
                {'\n'}
                <span className="tslr-kw">type</span> T = <span className="tslr-new">{PATTERNS[pattern].expr}</span>;
              </code>
            </pre>
            {pattern === 'number' ? (
              <div className="tslr-pane" data-state="ok">
                <p className="tslr-msg">
                  passt: <code>{PX_SAMPLES.filter((x) => x.ok).map((x) => `'${x.value}'`).join(', ')}</code>
                </p>
                <p className="tslr-msg">
                  Fehler: <code>{PX_SAMPLES.filter((x) => !x.ok).map((x) => `'${x.value}'`).join(', ')}</code>
                </p>
              </div>
            ) : (
              <div className="tslr-pane" data-state="ok">
                <p className="tslr-msg">
                  T = <code>{list.map((m) => `"${m}"`).join(' | ')}</code>
                </p>
              </div>
            )}
          </div>
        }
        result={
          <div role="status">
            <p>{unionSummary(pattern, update)}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Route zerlegen                                                                           */
/* ------------------------------------------------------------------------------------------ */

type RouteId = 'products' | 'one' | 'two' | 'three';
type Version = 'flat' | 'rec';

const ROUTES: Record<RouteId, string> = {
  products: '/products',
  one: '/orders/:id',
  two: '/orders/:orderId/items/:itemId',
  three: '/users/:userId/orders/:orderId/items/:itemId',
};

const ROUTE_OPTIONS = (Object.keys(ROUTES) as RouteId[]).map((id) => ({ value: id, label: ROUTES[id] }));

const VERSION_OPTIONS: { value: Version; label: string }[] = [
  { value: 'flat', label: 'ohne Rekursion' },
  { value: 'rec', label: 'rekursiv' },
];

interface RouteCase {
  /** Schritte des Modells: Name und Rest pro Durchlauf */
  steps: string[];
  /** Ergebnis von RouteParams<…> laut Compiler */
  result: string;
  ok: boolean;
}

const ROUTE_CASES: Record<Version, Record<RouteId, RouteCase>> = {
  flat: {
    products: { steps: ['kein Doppelpunkt: never'], result: '{}', ok: true },
    one: { steps: ['Name: id'], result: '{ id: string }', ok: true },
    two: { steps: ['Name: alles nach dem ersten Doppelpunkt'], result: '{ "orderId/items/:itemId": string }', ok: false },
    three: { steps: ['Name: alles nach dem ersten Doppelpunkt'], result: '{ "userId/orders/:orderId/items/:itemId": string }', ok: false },
  },
  rec: {
    products: { steps: ['kein Doppelpunkt: never'], result: '{}', ok: true },
    one: { steps: ['Name: id, kein / danach: Ende'], result: '{ id: string }', ok: true },
    two: {
      steps: ['Name: orderId, Rest: items/:itemId', 'Name: itemId, Ende'],
      result: '{ itemId: string; orderId: string }',
      ok: true,
    },
    three: {
      steps: ['Name: userId, Rest: orders/:orderId/…', 'Name: orderId, Rest: items/:itemId', 'Name: itemId, Ende'],
      result: '{ itemId: string; orderId: string; userId: string }',
      ok: true,
    },
  },
};

function routeSummary(version: Version, route: RouteId): string {
  const c = ROUTE_CASES[version][route];
  if (route === 'products') return 'Keine Parameter: Das Objekt ist leer.';
  if (!c.ok) return 'Falsch: infer nimmt den ganzen Rest. Ein Durchlauf reicht nicht.';
  if (version === 'flat') return 'Ein Parameter: Dafür reicht ein Durchlauf.';
  return `${c.steps.length} Durchläufe: Der Typ ruft sich für den Rest selbst auf.`;
}

export function RouteParamsPlayground() {
  const [route, setRoute] = useState<RouteId>('two');
  const [version, setVersion] = useState<Version>('flat');
  const c = ROUTE_CASES[version][route];

  return (
    <div className="tslr-mini">
      <Playground
        title="Welche Parameter hat die Route?"
        task={<p>Was liest der Typ aus der Route?</p>}
        onReset={() => {
          setRoute('two');
          setVersion('flat');
        }}
        controls={
          <div className="tslr-ctl">
            <Select label="Route" value={route} options={ROUTE_OPTIONS} onChange={setRoute} />
            <Segmented label="Fassung" value={version} options={VERSION_OPTIONS} onChange={setVersion} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tslr-split">
            <pre className="tslr-code" aria-label="Code">
              <code>
                <span className="tslr-kw">type</span> P = RouteParams&lt;<span className="tslr-new">&apos;{ROUTES[route]}&apos;</span>&gt;;
              </code>
            </pre>
            <ol className="tslr-steps" aria-label="Durchläufe">
              {c.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <div className="tslr-pane" data-state={c.ok ? 'ok' : 'bad'}>
              <p className="tslr-msg">
                P = <code>{c.result}</code>
              </p>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{routeSummary(version, route)}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Readonly oder DeepReadonly                                                               */
/* ------------------------------------------------------------------------------------------ */

type Wrapper = 'readonly' | 'deep';
type OpId = 'currency' | 'freeFrom' | 'push' | 'tags';

const WRAPPER_OPTIONS: { value: Wrapper; label: string }[] = [
  { value: 'readonly', label: 'Readonly' },
  { value: 'deep', label: 'DeepReadonly' },
];

const OPS: Record<OpId, string> = {
  currency: "settings.currency = 'USD';",
  freeFrom: 'settings.shipping.freeFrom = 0;',
  push: "settings.tags.push('sale');",
  tags: 'settings.tags = [];',
};

const OP_OPTIONS = (Object.keys(OPS) as OpId[]).map((id) => ({ value: id, label: OPS[id] }));

/** Meldungen laut Compiler, null = kein Fehler */
const RO_RESULTS: Record<Wrapper, Record<OpId, string | null>> = {
  readonly: {
    currency: "TS2540: Cannot assign to 'currency' because it is a read-only property.",
    freeFrom: null,
    push: null,
    tags: "TS2540: Cannot assign to 'tags' because it is a read-only property.",
  },
  deep: {
    currency: "TS2540: Cannot assign to 'currency' because it is a read-only property.",
    freeFrom: "TS2540: Cannot assign to 'freeFrom' because it is a read-only property.",
    push: "TS2339: Property 'push' does not exist on type 'readonly string[]'.",
    tags: "TS2540: Cannot assign to 'tags' because it is a read-only property.",
  },
};

function roSummary(wrapper: Wrapper, op: OpId): string {
  const err = RO_RESULTS[wrapper][op];
  if (!err) {
    return op === 'push'
      ? 'Kein Fehler: tags selbst ist readonly, das Array darin nicht.'
      : 'Kein Fehler: Readonly schützt nur die erste Ebene.';
  }
  if (op === 'push') return 'Fehler: DeepReadonly macht aus string[] ein readonly string[] ohne push.';
  if (op === 'freeFrom') return 'Fehler: DeepReadonly wirkt auch im verschachtelten Objekt.';
  return 'Fehler: Die erste Ebene schützen beide Fassungen.';
}

export function DeepReadonlyPlayground() {
  const [wrapper, setWrapper] = useState<Wrapper>('readonly');
  const [op, setOp] = useState<OpId>('freeFrom');
  const err = RO_RESULTS[wrapper][op];

  return (
    <div className="tslr-mini">
      <Playground
        title="Readonly oder DeepReadonly?"
        task={<p>Meldet der Compiler einen Fehler?</p>}
        onReset={() => {
          setWrapper('readonly');
          setOp('freeFrom');
        }}
        controls={
          <div className="tslr-ctl">
            <Segmented label="Typ von settings" value={wrapper} options={WRAPPER_OPTIONS} onChange={setWrapper} />
            <Select label="Zuweisung" value={op} options={OP_OPTIONS} onChange={setOp} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tslr-split">
            <pre className="tslr-code" aria-label="Code">
              <code>
                <span className="tslr-kw">interface</span> ShopSettings {'{'} currency: string; shipping: {'{'} freeFrom: number {'}'}; tags: string[] {'}'}
                {'\n'}
                <span className="tslr-kw">declare const</span> settings: <span className="tslr-new">{wrapper === 'deep' ? 'DeepReadonly' : 'Readonly'}</span>&lt;ShopSettings&gt;;
                {'\n'}
                <span className="tslr-new">{OPS[op]}</span>
              </code>
            </pre>
            <div className="tslr-pane" data-state={err ? 'bad' : 'ok'}>
              <p className="tslr-pane-head">Compile Time (tsc)</p>
              <p className="tslr-msg">{err ?? 'kein Fehler'}</p>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{roSummary(wrapper, op)}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
