'use client';

import { Fragment, useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-generische-typen.css';

/*
 * Drei kleine Modelle für typescript/generische-typen. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Meldung wurde geprüft: mit Twoslash in der Lektion (TypeScript 6.0.3,
 * strict, stableTypeOrdering) und mit `tsc` 7.0.2 und 7.1.2 (strict) im Prüfordner, Dezember 2026.
 * Die eingesetzten Formen (Paginated<User> usw.) sind per Equal-Prüfung mit dem Compiler verglichen.
 * 1. Vorlage und Typargument: Was entsteht aus Paginated<T>, ApiResponse<T>, Result<T, E = Error>?
 * 2. Typargumente und Defaults: Wie viele Argumente braucht Result?
 * 3. Generische Klasse: Welchen Typ hat eine MemoryCache-Instanz?
 */

/** Ersetzt {T} und {E} in einer Vorlage durch hervorgehobene Spans */
function fill(src: string, t: string, e: string, mark: boolean) {
  return src.split(/(\{T\}|\{E\})/).map((part, i) => {
    if (part === '{T}') {
      return (
        <span key={i} className={mark ? 'tsgt-arg' : 'tsgt-param'}>
          {t}
        </span>
      );
    }
    if (part === '{E}') {
      return (
        <span key={i} className={mark ? 'tsgt-default' : 'tsgt-param'}>
          {e}
        </span>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Vorlage und Typargument                                                                  */
/* ------------------------------------------------------------------------------------------ */

type TemplateId = 'paginated' | 'response' | 'result';
type ArgId = 'User' | 'Product' | 'Order';

interface Template {
  label: string;
  name: string;
  decl: string;
  body: string;
  access: string;
  accessType: (arg: string) => string;
  extra: string;
}

const TEMPLATES: Record<TemplateId, Template> = {
  paginated: {
    label: 'Paginated<T> (type)',
    name: 'Paginated',
    decl: 'type Paginated<{T}> = {\n  items: {T}[];\n  page: number; total: number;\n};',
    body: '{\n  items: {T}[];\n  page: number; total: number;\n}',
    access: 'page.items',
    accessType: (a) => `${a}[]`,
    extra: 'page und total hängen nicht von T ab.',
  },
  response: {
    label: 'ApiResponse<T> (interface)',
    name: 'ApiResponse',
    decl: 'interface ApiResponse<{T}> {\n  data: {T};\n  status: number;\n  receivedAt: string;\n}',
    body: '{\n  data: {T};\n  status: number;\n  receivedAt: string;\n}',
    access: 'res.data',
    accessType: (a) => a,
    extra: 'Ein generisches Interface wird genauso instanziiert wie ein generischer Type Alias.',
  },
  result: {
    label: 'Result<T, E = Error> (type)',
    name: 'Result',
    decl: 'type Result<{T}, {E} = Error> =\n  | { ok: true; value: {T} }\n  | { ok: false; error: {E} };',
    body: '  | { ok: true; value: {T} }\n  | { ok: false; error: {E} }',
    access: 'r.value (nach if (r.ok))',
    accessType: (a) => a,
    extra: 'Für E steht kein Argument da, also setzt der Compiler den Default Error ein.',
  },
};

const TEMPLATE_OPTIONS = (Object.keys(TEMPLATES) as TemplateId[]).map((id) => ({ value: id, label: TEMPLATES[id].label }));
const ARG_OPTIONS = [
  { value: 'User' as const, label: 'User' },
  { value: 'Product' as const, label: 'Product' },
  { value: 'Order' as const, label: 'Order' },
];

export function VorlagePlayground() {
  const [id, setId] = useState<TemplateId>('paginated');
  const [arg, setArg] = useState<ArgId>('User');
  const tpl = TEMPLATES[id];
  const usage = `${tpl.name}<${arg}>`;

  return (
    <div className="tsgt-mini">
      <Playground
        title="T einsetzen"
        task={<p>Was entsteht aus Vorlage und Typargument?</p>}
        onReset={() => {
          setId('paginated');
          setArg('User');
        }}
        controls={
          <div className="tsgt-ctl">
            <Select label="Generischer Typ" value={id} options={TEMPLATE_OPTIONS} onChange={setId} />
            <Segmented label="Typargument für T" value={arg} options={ARG_OPTIONS} onChange={setArg} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsgt-split">
            <div>
              <p className="tsgt-head">Vorlage</p>
              <pre className="tsgt-code" aria-label={`Vorlage ${tpl.label}`}>
                <code>{fill(tpl.decl, 'T', 'E', false)}</code>
              </pre>
            </div>
            <div>
              <p className="tsgt-head">
                <code>{usage}</code> entspricht
              </p>
              <pre className="tsgt-code" aria-label={`Eingesetzte Form von ${usage}`}>
                <code>{fill(tpl.body, arg, 'Error', true)}</code>
              </pre>
            </div>
          </div>
        }
        result={
          <div role="status" aria-live="polite">
            <p>
              <code>{tpl.access}</code> hat den Typ <code>{tpl.accessType(arg)}</code>. {tpl.extra}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Typargumente und Defaults                                                                */
/* ------------------------------------------------------------------------------------------ */

type DeclId = 'none' | 'def' | 'wrong';
type UseId = 'one' | 'two' | 'zero' | 'three';

const DECLS: Record<DeclId, { label: string; code: string; error: string | null }> = {
  none: { label: '<T, E>', code: 'type Result<T, E> = …;', error: null },
  def: { label: '<T, E = Error>', code: 'type Result<T, E = Error> = …;', error: null },
  wrong: {
    label: '<T = unknown, E>',
    code: 'type Result<T = unknown, E> = …;',
    error: 'TS2706: Required type parameters may not follow optional type parameters.',
  },
};

const USES: Record<UseId, string> = {
  one: 'Result<User>',
  two: 'Result<User, ApiError>',
  zero: 'Result',
  three: 'Result<User, ApiError, number>',
};

const TS2314 = "TS2314: Generic type 'Result' requires 2 type argument(s).";
const TS2707 = "TS2707: Generic type 'Result' requires between 1 and 2 type arguments.";

/** Meldung an der Verwendung (null = ok) und Ergebnis, mit tsc 6.0.3 und 7.0.2 geprüft */
const OUTCOME: Record<DeclId, Record<UseId, { error: string | null; result: string }>> = {
  none: {
    one: { error: TS2314, result: 'Ohne Default sind beide Parameter Pflicht. Ein Argument fehlt.' },
    two: { error: null, result: 'T = User, E = ApiError. Beide Argumente sind angegeben.' },
    zero: { error: TS2314, result: 'Ein generischer Typ ohne Default braucht alle Argumente.' },
    three: { error: TS2314, result: 'Ein Argument zu viel. Ohne Default verlangt Result genau 2.' },
  },
  def: {
    one: { error: null, result: 'T = User, E = Error (Default). error hat den Typ Error.' },
    two: { error: null, result: 'T = User, E = ApiError. Das Argument ersetzt den Default.' },
    zero: { error: TS2707, result: 'T hat keinen Default und bleibt Pflicht. Es fehlt mindestens ein Argument.' },
    three: { error: TS2707, result: 'Ein Argument zu viel. Erlaubt sind 1 oder 2.' },
  },
  wrong: {
    one: { error: TS2314, result: 'Die Deklaration ist schon falsch: Ein Pflichtparameter darf nicht hinter einem optionalen stehen.' },
    two: { error: null, result: 'Mit zwei Argumenten geht es, die Deklaration bleibt trotzdem ein Fehler.' },
    zero: { error: TS2314, result: 'Die Deklaration ist falsch, und Argumente fehlen.' },
    three: { error: TS2314, result: 'Die Deklaration ist falsch, und es ist ein Argument zu viel.' },
  },
};

const DECL_OPTIONS = (Object.keys(DECLS) as DeclId[]).map((id) => ({ value: id, label: DECLS[id].label }));
const USE_OPTIONS = (Object.keys(USES) as UseId[]).map((id) => ({ value: id, label: USES[id] }));

export function TypargumentePlayground() {
  const [decl, setDecl] = useState<DeclId>('def');
  const [use, setUse] = useState<UseId>('one');
  const d = DECLS[decl];
  const o = OUTCOME[decl][use];
  const errors = [d.error ? `Zeile 1 · ${d.error}` : null, o.error ? `Zeile 2 · ${o.error}` : null].filter(
    (x): x is string => x !== null,
  );

  return (
    <div className="tsgt-mini">
      <Playground
        title="Wie viele Typargumente?"
        task={<p>Wähl die Deklaration und die Verwendung. Was meldet der Compiler?</p>}
        onReset={() => {
          setDecl('def');
          setUse('one');
        }}
        controls={
          <div className="tsgt-ctl">
            <Segmented label="Type Parameters" value={decl} options={DECL_OPTIONS} onChange={setDecl} />
            <Select label="Verwendung" value={use} options={USE_OPTIONS} onChange={setUse} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsgt-split">
            <pre className="tsgt-code" aria-label="Code">
              <code>
                {d.code}
                {'\n'}
                declare const r: <span className="tsgt-arg">{USES[use]}</span>;
              </code>
            </pre>
            <div className="tsgt-pane" data-state={errors.length ? 'bad' : 'ok'}>
              <p className="tsgt-head">Compiler</p>
              <p className="tsgt-msg">{errors.length ? errors.join('\n') : 'kein Fehler'}</p>
            </div>
          </div>
        }
        result={
          <div role="status" aria-live="polite">
            <p>{o.result}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Generische Klasse                                                                        */
/* ------------------------------------------------------------------------------------------ */

type CreateId = 'explicit' | 'none' | 'annot';
type CallId = 'set' | 'setStr' | 'get';

const CREATES: Record<CreateId, { label: string; code: string; instance: string; note: string }> = {
  explicit: {
    label: 'mit Typargumenten',
    code: 'const cache = new MemoryCache<number, Product>();',
    instance: 'MemoryCache<number, Product>',
    note: 'Die Typargumente legen K und V für genau diese Instanz fest.',
  },
  none: {
    label: 'ohne Typargumente',
    code: 'const cache = new MemoryCache();',
    instance: 'MemoryCache<unknown, unknown>',
    note: 'Der Konstruktor hat keine Parameter, aus denen der Compiler K und V ableiten könnte. Also unknown.',
  },
  annot: {
    label: 'Variable annotiert',
    code: 'const cache: MemoryCache<number, Product> =\n  new MemoryCache();',
    instance: 'MemoryCache<number, Product>',
    note: 'Die Annotation an der Variablen gibt den Typ vor.',
  },
};

const CALLS: Record<CallId, { label: string; code: string }> = {
  set: { label: 'set(7, mug)', code: 'cache.set(7, mug);' },
  setStr: { label: "set('7', mug)", code: "cache.set('7', mug);" },
  get: { label: 'get(7)', code: 'const hit = cache.get(7);' },
};

const TS2345 = "TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.";

function callOutcome(create: CreateId, call: CallId): { error: string | null; text: string } {
  const typed = create !== 'none';
  if (call === 'set') {
    return { error: null, text: typed ? 'Passt: 7 ist eine number, mug ein Product.' : 'Passt, aber nur, weil unknown alles annimmt.' };
  }
  if (call === 'setStr') {
    return typed
      ? { error: TS2345, text: 'K ist number. Ein String als Schlüssel wird abgelehnt.' }
      : { error: null, text: 'Kein Fehler: Bei unknown prüft der Compiler die Schlüssel nicht mehr.' };
  }
  return typed
    ? { error: null, text: 'hit hat den Typ Product | undefined.' }
    : { error: null, text: 'hit hat den Typ unknown. Vor jeder Benutzung müsstest du prüfen, was es ist.' };
}

const CREATE_OPTIONS = (Object.keys(CREATES) as CreateId[]).map((id) => ({ value: id, label: CREATES[id].label }));
const CALL_OPTIONS = (Object.keys(CALLS) as CallId[]).map((id) => ({ value: id, label: CALLS[id].label }));

export function CacheKlassePlayground() {
  const [create, setCreate] = useState<CreateId>('explicit');
  const [call, setCall] = useState<CallId>('setStr');
  const c = CREATES[create];
  const out = callOutcome(create, call);

  return (
    <div className="tsgt-mini">
      <Playground
        title="Cache-Instanzen"
        task={<p>Wie entsteht die Instanz, was rufst du auf?</p>}
        onReset={() => {
          setCreate('explicit');
          setCall('setStr');
        }}
        controls={
          <div className="tsgt-ctl">
            <Select label="Instanz erzeugen" value={create} options={CREATE_OPTIONS} onChange={setCreate} />
            <Segmented label="Aufruf" value={call} options={CALL_OPTIONS} onChange={setCall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsgt-split">
            <pre className="tsgt-code" aria-label="Code">
              <code>
                <span className="tsgt-dim">{'class MemoryCache<K, V> { … }\n'}</span>
                {c.code}
                {'\n'}
                <span className="tsgt-arg">{CALLS[call].code}</span>
              </code>
            </pre>
            <div className="tsgt-panes">
              <div className="tsgt-pane">
                <p className="tsgt-msg">cache: {c.instance}</p>
              </div>
              <div className="tsgt-pane" data-state={out.error ? 'bad' : 'ok'}>
                <p className="tsgt-head">Compiler</p>
                <p className="tsgt-msg">{out.error ?? 'kein Fehler'}</p>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status" aria-live="polite">
            <p>
              {c.note} {out.text}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
