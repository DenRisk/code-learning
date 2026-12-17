'use client';

import { useSyncExternalStore, useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-type-guards.css';

/*
 * Drei kleine Demos für typescript/type-guards (Shop-Admin: API-Antworten prüfen).
 * Hier läuft kein Compiler. Alle angezeigten Typen sind vorher mit dem echten Compiler erzeugt
 * (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, Stichproben mit tsc 7.0.2, strict,
 * Dezember 2026). Typen per Quick Info (wie `// ^?`).
 * Demo 3 ruft zur Laufzeit echte JavaScript-Funktionen auf festen Beispieldaten auf (keine Eingaben).
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Was bleibt in welchem Zweig?                                                             */
/* ------------------------------------------------------------------------------------------ */

type InputCase = 'unknown' | 'userOrder' | 'userOrderNull' | 'orderProduct';
type GuardName = 'isUser' | 'isOrder';

const INPUT_OPTIONS: { value: InputCase; label: string }[] = [
  { value: 'unknown', label: 'unknown' },
  { value: 'userOrder', label: 'User | Order' },
  { value: 'userOrderNull', label: 'User | Order | null' },
  { value: 'orderProduct', label: 'Order | Product' },
];

const GUARD_OPTIONS: { value: GuardName; label: string }[] = [
  { value: 'isUser', label: 'isUser' },
  { value: 'isOrder', label: 'isOrder' },
];

/** Quick Info im if- und else-Zweig, geprüft mit dem Compiler */
const BRANCHES: Record<GuardName, Record<InputCase, [string, string]>> = {
  isUser: {
    unknown: ['User', 'unknown'],
    userOrder: ['User', 'Order'],
    userOrderNull: ['User', 'Order | null'],
    orderProduct: ['(Order | Product) & User', 'Order | Product'],
  },
  isOrder: {
    unknown: ['Order', 'unknown'],
    userOrder: ['Order', 'User'],
    userOrderNull: ['Order', 'User | null'],
    orderProduct: ['Order', 'Product'],
  },
};

function branchWhy(input: InputCase, guard: GuardName): string {
  const t = guard === 'isUser' ? 'User' : 'Order';
  if (input === 'unknown') return 'unknown ist keine Union. Nach true weiß der Compiler mehr, nach false weiß er nichts Neues.';
  if (input === 'orderProduct' && guard === 'isUser')
    return 'Kein Mitglied passt zu User. Statt eines Fehlers bildet der Compiler im if-Zweig eine Schnittmenge.';
  if (input === 'userOrderNull') return `${t} wandert in den if-Zweig. null passt nicht zu ${t} und bleibt im else-Zweig: Der Guard sagt nichts darüber, ob ein Wert da ist.`;
  return `Das Mitglied ${t} wandert in den if-Zweig, der Rest bleibt im else-Zweig.`;
}

export function ZweigePlayground() {
  const [input, setInput] = useState<InputCase>('userOrderNull');
  const [guard, setGuard] = useState<GuardName>('isUser');
  const [yes, no] = BRANCHES[guard][input];
  const declared = INPUT_OPTIONS.find((o) => o.value === input)!.label;

  return (
    <div className="tsg-mini">
      <Playground
        title="Was bleibt in welchem Zweig?"
        task={<p>Wohin wandern die Mitglieder der Union?</p>}
        onReset={() => {
          setInput('userOrderNull');
          setGuard('isUser');
        }}
        controls={
          <>
            <Select label="Typ von value" value={input} options={INPUT_OPTIONS} onChange={setInput} />
            <Segmented label="Guard" value={guard} options={GUARD_OPTIONS} onChange={setGuard} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tsg-stack">
            <pre className="tsg-code" aria-label="Code" tabIndex={0}>
              <code>{`declare const value: ${declared};\nif (${guard}(value)) value; // if-Zweig\nelse value;               // else-Zweig`}</code>
            </pre>
            <div className="tsg-branches">
              <div className="tsg-branch" data-kind="yes">
                <p className="tsg-branch-head">if-Zweig (true)</p>
                <code className="tsg-type">{yes}</code>
              </div>
              <div className="tsg-branch" data-kind="no">
                <p className="tsg-branch-head">else-Zweig (false)</p>
                <code className="tsg-type">{no}</code>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status" className="tsg-result">
            <p>
              <span className="sr-only">{`if-Zweig: ${yes}, else-Zweig: ${no}. `}</span>
              {branchWhy(input, guard)}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wann wird filter schmaler?                                                               */
/* ------------------------------------------------------------------------------------------ */

type FilterCase = 'undef' | 'bangObj' | 'boolean' | 'identity' | 'annotated' | 'twoReturns' | 'paid' | 'bangNum' | 'undefNum';

/** Die vier Bedingungen aus den Release Notes zu 5.5 */
const CONDITIONS = ['kein Rückgabetyp annotiert', 'genau ein return', 'Parameter nicht verändert', 'boolean, grenzt den Parameter eindeutig ein'] as const;

interface FilterInfo {
  label: string;
  array: 'found' | 'discounts';
  callback: string;
  /** Quick Info des Callbacks (geprüft) */
  callbackType: string;
  /** Ergebnis von filter (geprüft) */
  result: string;
  /** Erfüllte Bedingungen; null = keine eigene Funktion (Boolean) */
  ok: [boolean, boolean, boolean, boolean] | null;
  why: string;
}

const FILTER_CASES: Record<FilterCase, FilterInfo> = {
  undef: {
    label: '(order) => order !== undefined',
    array: 'found',
    callback: '(order) => order !== undefined',
    callbackType: '(order: Order | undefined) => order is Order',
    result: 'Order[]',
    ok: [true, true, true, true],
    why: 'true heißt Order, false heißt undefined. Daraus wird ein Predicate.',
  },
  bangObj: {
    label: '(order) => !!order',
    array: 'found',
    callback: '(order) => !!order',
    callbackType: '(order: Order | undefined) => order is Order',
    result: 'Order[]',
    ok: [true, true, true, true],
    why: 'Jedes Objekt ist wahr. Bei Order | undefined ist !! deshalb eindeutig.',
  },
  boolean: {
    label: 'Boolean',
    array: 'found',
    callback: 'Boolean',
    callbackType: 'BooleanConstructor',
    result: '(Order | undefined)[]',
    ok: null,
    why: 'Boolean ist als Funktion mit Rückgabetyp boolean deklariert, ohne Predicate. Es wird nichts abgeleitet.',
  },
  identity: {
    label: '(order) => order',
    array: 'found',
    callback: '(order) => order',
    callbackType: '(order: Order | undefined) => Order | undefined',
    result: '(Order | undefined)[]',
    ok: [true, true, true, false],
    why: 'Der Callback liefert kein boolean. Zur Laufzeit filtert er genauso, der Typ bleibt aber breit.',
  },
  annotated: {
    label: '(order): boolean => order !== undefined',
    array: 'found',
    callback: '(order): boolean =>\n    order !== undefined',
    callbackType: '(order: Order | undefined) => boolean',
    result: '(Order | undefined)[]',
    ok: [false, true, true, true],
    why: 'Der annotierte Rückgabetyp boolean gewinnt. Ein Predicate wird nur ohne Annotation abgeleitet.',
  },
  twoReturns: {
    label: '(order) => { if … return false; return true; }',
    array: 'found',
    callback: '(order) => {\n    if (order === undefined) return false;\n    return true;\n  }',
    callbackType: '(order: Order | undefined) => boolean',
    result: '(Order | undefined)[]',
    ok: [true, false, true, true],
    why: 'Zwei return-Anweisungen. Abgeleitet wird nur bei genau einer.',
  },
  paid: {
    label: "(order) => order !== undefined && order.status === 'paid'",
    array: 'found',
    callback: "(order) =>\n    order !== undefined && order.status === 'paid'",
    callbackType: '(order: Order | undefined) => boolean',
    result: '(Order | undefined)[]',
    ok: [true, true, true, false],
    why: 'false heißt nicht „undefined“: Auch eine offene Bestellung ergibt false. Kein Predicate.',
  },
  bangNum: {
    label: 'Rabatte: (d) => !!d',
    array: 'discounts',
    callback: '(d) => !!d',
    callbackType: '(d: number | undefined) => boolean',
    result: '(number | undefined)[]',
    ok: [true, true, true, false],
    why: '!!0 ist false. Aus false folgt nicht „undefined“, also kein Predicate. Rabatte von 0 fallen still heraus.',
  },
  undefNum: {
    label: 'Rabatte: (d) => d !== undefined',
    array: 'discounts',
    callback: '(d) => d !== undefined',
    callbackType: '(d: number | undefined) => d is number',
    result: 'number[]',
    ok: [true, true, true, true],
    why: 'Genau die fehlenden Werte fallen weg, 0 bleibt. Daraus wird d is number.',
  },
};

const FILTER_OPTIONS = (Object.keys(FILTER_CASES) as FilterCase[]).map((id) => ({ value: id, label: FILTER_CASES[id].label }));

export function FilterPlayground() {
  const [id, setId] = useState<FilterCase>('undef');
  const c = FILTER_CASES[id];
  const narrowed = c.callbackType.includes(' is ');
  const decl = c.array === 'found' ? 'found: (Order | undefined)[]' : 'discounts: (number | undefined)[]';

  return (
    <div className="tsg-mini">
      <Playground
        title="Wann wird filter schmaler?"
        task={<p>Seit 5.5 leitet TypeScript Type Predicates aus Callbacks ab, wenn alle vier Bedingungen gelten.</p>}
        onReset={() => setId('undef')}
        controls={<Select label="Callback" value={id} options={FILTER_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tsg-stack">
            <pre className="tsg-code" aria-label="Code" tabIndex={0}>
              <code>{`// ${decl}\nconst result = ${c.array}.filter(\n  ${c.callback}\n);`}</code>
            </pre>
            {c.ok ? (
              <ul className="tsg-conds" aria-label="Bedingungen für ein abgeleitetes Predicate">
                {CONDITIONS.map((text, i) => (
                  <li key={text} data-ok={c.ok![i] ? 'true' : 'false'}>
                    <span aria-hidden="true" className="tsg-mark">
                      {c.ok![i] ? '✓' : '✗'}
                    </span>
                    <span>
                      {text}
                      <span className="sr-only">{c.ok![i] ? ': erfüllt' : ': nicht erfüllt'}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tsg-conds-none">Keine eigene Funktion: Es zählt nur die deklarierte Signatur von <code>Boolean</code>.</p>
            )}
          </div>
        }
        result={
          <div role="status" className="tsg-result">
            <p className="tsg-verdict" data-ok={narrowed ? 'true' : 'false'}>
              result: <code className="tsg-type">{c.result}</code>
            </p>
            <p className="tsg-small">
              Callback: <code className="tsg-type">{c.callbackType}</code>
            </p>
            <p>{c.why}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Der Compiler glaubt dem Guard, die Laufzeit nicht                                        */
/* ------------------------------------------------------------------------------------------ */

type GuardVersion = 'lax' | 'strict';
type SampleId = 'user' | 'order' | 'error' | 'nullName';

const VERSION_OPTIONS: { value: GuardVersion; label: string }[] = [
  { value: 'lax', label: 'prüft nur id' },
  { value: 'strict', label: 'prüft alle Felder' },
];

const SAMPLES: Record<SampleId, { label: string; json: string }> = {
  user: { label: 'Kunde', json: '{"id": 3, "fullName": "Ada Lovelace", "email": "ada@example.com", "role": "customer"}' },
  order: { label: 'Bestellung', json: '{"id": 1042, "subtotal": 4999}' },
  error: { label: 'Fehlerantwort', json: '{"error": "not found"}' },
  nullName: { label: 'Kunde ohne Namen', json: '{"id": 3, "fullName": null, "email": "ada@example.com", "role": "customer"}' },
};

const SAMPLE_OPTIONS = (Object.keys(SAMPLES) as SampleId[]).map((id) => ({ value: id, label: SAMPLES[id].label }));

const GUARD_CODE: Record<GuardVersion, string> = {
  lax: `function isUser(value: unknown): value is User {\n  return typeof value === 'object' && value !== null\n    && 'id' in value;\n}`,
  strict: `function isUser(value: unknown): value is User {\n  return isRecord(value) && …; // alle Felder, Schritt 4\n}`,
};

/* Dieselben Prüfungen als echtes JavaScript (die Ausgabe von tsc ohne Typen) */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
const RUNTIME_GUARDS: Record<GuardVersion, (value: unknown) => boolean> = {
  lax: (value) => typeof value === 'object' && value !== null && 'id' in value,
  strict: (value) =>
    isRecord(value) &&
    typeof value.id === 'number' &&
    typeof value.fullName === 'string' &&
    typeof value.email === 'string' &&
    (value.role === 'admin' || value.role === 'customer'),
};

interface RunResult {
  guard: boolean;
  ok: boolean;
  output: string;
}

/** Führt die feste Zeile `data.fullName.toUpperCase()` wirklich aus und fängt den Fehler */
function run(version: GuardVersion, sample: SampleId): RunResult {
  const data: unknown = JSON.parse(SAMPLES[sample].json);
  if (!RUNTIME_GUARDS[version](data)) return { guard: false, ok: true, output: 'else-Zweig: „Unerwartete Antwort“ anzeigen' };
  try {
    // Absichtlich ungeprüft: genau das erlaubt der Compiler nach dem Guard
    const name = (data as { fullName: string }).fullName.toUpperCase();
    return { guard: true, ok: true, output: `"${name}"` };
  } catch (e) {
    const err = e as Error;
    return { guard: true, ok: false, output: `${err.name}: ${err.message}` };
  }
}

const subscribe = () => () => {};

export function GuardLaufzeitPlayground() {
  const [version, setVersion] = useState<GuardVersion>('lax');
  const [sample, setSample] = useState<SampleId>('order');
  // Fehlermeldungen unterscheiden sich je Browser: erst im Browser ausführen, nicht beim Rendern auf dem Server
  const inBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  const r = inBrowser ? run(version, sample) : null;

  return (
    <div className="tsg-mini">
      <Playground
        title="Compiler gegen Laufzeit"
        task={<p>Der Compiler sieht nur <code>value is User</code>.</p>}
        onReset={() => {
          setVersion('lax');
          setSample('order');
        }}
        controls={
          <>
            <Segmented label="Guard" value={version} options={VERSION_OPTIONS} onChange={setVersion} />
            <Select label="Antwort vom Server" value={sample} options={SAMPLE_OPTIONS} onChange={setSample} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tsg-stack">
            <p className="tsg-json">
              <span>data =</span> <code>{SAMPLES[sample].json}</code>
            </p>
            <pre className="tsg-code" aria-label="Code" tabIndex={0}>
              <code>{`${GUARD_CODE[version]}\nif (isUser(data)) data.fullName.toUpperCase();`}</code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="tsg-result">
            {r ? (
              <>
                <p className="tsg-verdict" data-ok={r.ok ? 'true' : 'false'}>
                  <code className={r.ok ? 'tsg-type' : 'tsg-err'}>{r.output}</code>
                </p>
                <p className="tsg-small">
                  Laufzeit: <code>isUser(data)</code> → <code>{String(r.guard)}</code>. Compiler: <code>data: {r.guard ? 'User' : 'unknown'}</code>
                </p>
                <p>
                  {!r.guard
                    ? 'Der Guard lehnt die Daten ab. Der else-Zweig behandelt den Fall.'
                    : r.ok
                      ? 'Die Daten passen wirklich zu User.'
                      : 'Der Compiler glaubte dem Guard. Meldung deines Browsers.'}
                </p>
              </>
            ) : (
              <p>Wird im Browser ausgeführt …</p>
            )}
          </div>
        }
        note={<>Modell: Typen mit dem Compiler geprüft, Laufzeit echt ausgeführt (feste Daten).</>}
      />
    </div>
  );
}
