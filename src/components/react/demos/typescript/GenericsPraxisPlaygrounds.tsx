'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-generics-praxis.css';

/*
 * Zwei kleine Demos für typescript/generics-praxis (Shop-Admin: Listenhelfer und die Frage „Generic oder nicht?“).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Meldungen sind vorher mit dem echten Compiler erzeugt
 * (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, Fehlercodes gegengeprüft mit tsc 7.1.2, strict,
 * Dezember 2026). Die Sortierung selbst läuft hier wirklich, mit derselben Vergleichslogik wie sortBy.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Eine Funktion, drei Listen                                                               */
/* ------------------------------------------------------------------------------------------ */

type ListId = 'products' | 'users' | 'orders';

interface Item {
  label: string;
  [field: string]: string | number;
}

interface KeyOption {
  id: string;
  /** Schlüsselfunktion, wie sie im Aufruf steht */
  expr: string;
  /** Typ, den die Schlüsselfunktion liefert (geprüft) */
  keyType?: string;
  getKey?: (item: Item) => string | number;
  error?: { code: string; message: string };
  why: string;
}

interface ListInfo {
  variable: string;
  type: string;
  items: Item[];
  options: KeyOption[];
}

const LISTS: Record<ListId, ListInfo> = {
  products: {
    variable: 'products',
    type: 'Product',
    items: [
      { label: 'Kaffeetasse', name: 'Kaffeetasse', price: 1299 },
      { label: 'T-Shirt', name: 'T-Shirt', price: 1999 },
      { label: 'Notizbuch', name: 'Notizbuch', price: 899 },
    ],
    options: [
      {
        id: 'price',
        expr: '(p) => p.price',
        keyType: 'number',
        getKey: (i) => i.price,
        why: 'T = Product kommt aus der Liste. Der Schlüssel ist der Preis in Cent.',
      },
      {
        id: 'name',
        expr: '(p) => p.name',
        keyType: 'string',
        getKey: (i) => i.name,
        why: 'Anderer Schlüssel, gleiche Funktion. Strings: K vor N vor T.',
      },
      {
        id: 'typo',
        expr: '(p) => p.prcie',
        error: { code: 'TS2551', message: "Property 'prcie' does not exist on type 'Product'. Did you mean 'price'?" },
        why: 'p ist ein Product, der Tippfehler fällt beim Build auf.',
      },
    ],
  },
  users: {
    variable: 'users',
    type: 'User',
    items: [
      { label: 'Mara Schulz', fullName: 'Mara Schulz', role: 'admin' },
      { label: 'Jonas Becker', fullName: 'Jonas Becker', role: 'customer' },
      { label: 'Lea Wolf', fullName: 'Lea Wolf', role: 'customer' },
    ],
    options: [
      {
        id: 'fullName',
        expr: '(u) => u.fullName',
        keyType: 'string',
        getKey: (i) => i.fullName,
        why: 'T = User. Dieselbe Funktion, nur die Liste ist eine andere.',
      },
      {
        id: 'role',
        expr: '(u) => u.role',
        keyType: '"admin" | "customer"',
        getKey: (i) => i.role,
        why: 'Literal-Typen passen zu string. "admin" kommt vor "customer".',
      },
      {
        id: 'isAdmin',
        expr: "(u) => u.role === 'admin'",
        error: { code: 'TS2322', message: "Type 'boolean' is not assignable to type 'string | number'." },
        why: 'boolean ist kein string | number. Besser: eine Zahl als Schlüssel.',
      },
    ],
  },
  orders: {
    variable: 'orders',
    type: 'Order',
    items: [
      { label: '#1042', subtotal: 3298, shipping: 495, status: 'paid' },
      { label: '#1043', subtotal: 899, shipping: 495, status: 'open' },
      { label: '#1044', subtotal: 5997, shipping: 0, status: 'shipped' },
    ],
    options: [
      {
        id: 'total',
        expr: '(o) => o.subtotal + o.shipping',
        keyType: 'number',
        getKey: (i) => Number(i.subtotal) + Number(i.shipping),
        why: 'Die Schlüsselfunktion rechnet. Ein Feld für den Gesamtbetrag gibt es nicht.',
      },
      {
        id: 'status',
        expr: '(o) => o.status',
        keyType: 'OrderStatus',
        getKey: (i) => i.status,
        why: 'Eine Union aus Strings, alphabetisch: open, paid, shipped.',
      },
      {
        id: 'typo',
        expr: '(o) => o.total',
        error: { code: 'TS2339', message: "Property 'total' does not exist on type 'Order'." },
        why: 'Order hat kein Feld total. Der Build meldet es, nicht erst die Tabelle.',
      },
    ],
  },
};

const LIST_OPTIONS: { value: ListId; label: string }[] = [
  { value: 'products', label: 'Produkte' },
  { value: 'users', label: 'Kunden' },
  { value: 'orders', label: 'Bestellungen' },
];

/** Dieselbe Vergleichslogik wie sortBy in der Lektion (aufsteigend) */
function sortItems(items: readonly Item[], getKey: (item: Item) => string | number): Item[] {
  return [...items].sort((a, b) => {
    const keyA = getKey(a);
    const keyB = getKey(b);
    return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
  });
}

export function SortByPlayground() {
  const [listId, setListId] = useState<ListId>('products');
  const [keyId, setKeyId] = useState('price');
  const list = LISTS[listId];
  const option = list.options.find((o) => o.id === keyId) ?? list.options[0];
  const keyOptions = list.options.map((o) => ({ value: o.id, label: o.expr }));

  const code = `const sorted = sortBy(${list.variable}, ${option.expr});`;
  const error = option.error;
  const rows = option.getKey ? sortItems(list.items, option.getKey).map((item) => ({ label: item.label, key: option.getKey!(item) })) : [];

  const summary = error
    ? `T: ${list.type}. Fehler ${error.code}: ${error.message} `
    : `T: ${list.type}, Schlüssel: ${option.keyType}, sorted: ${list.type}[]. Reihenfolge: ${rows.map((r) => r.label).join(', ')}. `;

  return (
    <div className="tgp-mini">
      <Playground
        title="Eine Funktion, drei Listen"
        task={<p>Wähle Liste und Schlüssel. Was leitet TypeScript ab?</p>}
        onReset={() => {
          setListId('products');
          setKeyId('price');
        }}
        controls={
          <>
            <Segmented
              label="Liste"
              value={listId}
              options={LIST_OPTIONS}
              onChange={(id) => {
                setListId(id);
                setKeyId(LISTS[id].options[0].id);
              }}
            />
            <Select label="Schlüssel" value={option.id} options={keyOptions} onChange={setKeyId} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tgp-stack">
            <pre className="tgp-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <dl className="tgp-slots" aria-label="Abgeleitete Typen">
              <div className="tgp-slot">
                <dt>T</dt>
                <dd>{list.type}</dd>
              </div>
              <div className="tgp-slot" data-kind={error ? 'bad' : 'good'}>
                <dt>Schlüssel</dt>
                <dd>{error ? error.code : option.keyType}</dd>
              </div>
              <div className="tgp-slot" data-kind={error ? 'bad' : 'good'}>
                <dt>sorted</dt>
                <dd>{error ? '–' : `${list.type}[]`}</dd>
              </div>
            </dl>
            {error ? (
              <p className="tgp-error">
                <strong>{error.code}</strong> {error.message}
              </p>
            ) : (
              <ol className="tgp-rows" aria-label="Sortierte Liste">
                {rows.map((r) => (
                  <li key={r.label}>
                    {r.label} <code>{String(r.key)}</code>
                  </li>
                ))}
              </ol>
            )}
          </div>
        }
        result={
          <div role="status" className="tgp-result">
            <p>
              <span className="sr-only">{summary}</span>
              {option.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Generisch oder nicht?                                                                    */
/* ------------------------------------------------------------------------------------------ */

type CaseId = 'sort' | 'sum' | 'load' | 'format' | 'draft' | 'request';
type Answer = 'ja' | 'nein' | 'egal' | 'parser';
type VerdictKind = 'generic' | 'concrete' | 'union' | 'unknown';

interface Case {
  label: string;
  answers: [Answer, Answer, Answer];
  verdict: string;
  kind: VerdictKind;
  /** Signatur, mit dem Compiler geprüft */
  signature: string;
  why: string;
}

const QUESTIONS = ['Typ beim Build bekannt?', 'Mehrere Typen, gleiche Logik?', 'Verbindet der Typ Ein- und Ausgabe?'];

const ANSWER_TEXT: Record<Answer, string> = {
  ja: 'ja',
  nein: 'nein',
  egal: 'egal',
  parser: 'nach Prüfung',
};

const CASES: Record<CaseId, Case> = {
  sort: {
    label: 'Listen sortieren',
    answers: ['ja', 'ja', 'ja'],
    verdict: 'Generic',
    kind: 'generic',
    signature: 'sortBy<T>(items: readonly T[], getKey: (item: T) => string | number): T[]',
    why: 'Gleiche Logik für alle Listen, und T verbindet die Liste, die hineingeht, mit der, die herauskommt.',
  },
  sum: {
    label: 'Bestellwerte summieren',
    answers: ['ja', 'nein', 'egal'],
    verdict: 'Konkreter Typ',
    kind: 'concrete',
    signature: 'sumOrders(orders: readonly Order[]): number',
    why: 'Die Funktion braucht subtotal und shipping, kennt also nur Bestellungen. Ein T hätte nichts zu verbinden.',
  },
  load: {
    label: 'Produkte laden, ein Endpunkt',
    answers: ['parser', 'nein', 'egal'],
    verdict: 'Konkreter Typ',
    kind: 'concrete',
    signature: 'loadProducts(filter: ProductFilter): Promise<Product[]>',
    why: 'Es gibt nur eine Verwendung. Erst wenn weitere Listen dieselbe Ladelogik brauchen, lohnt sich ein Generic.',
  },
  format: {
    label: 'Zelle: Preis oder Name',
    answers: ['ja', 'ja', 'nein'],
    verdict: 'Union',
    kind: 'union',
    signature: 'formatCell(value: string | number): string',
    why: 'Die Funktion verzweigt nach typeof, und die Rückgabe ist immer string. Die Union sagt genau, was erlaubt ist.',
  },
  draft: {
    label: 'Entwurf aus JSON lesen',
    answers: ['nein', 'egal', 'egal'],
    verdict: 'unknown, dann prüfen',
    kind: 'unknown',
    signature: 'readDraft(json: string): unknown',
    why: 'Was im JSON steht, weiß beim Build niemand. Erst ein Type Guard macht daraus einen bekannten Typ.',
  },
  request: {
    label: 'Drei Endpunkte laden',
    answers: ['parser', 'ja', 'ja'],
    verdict: 'Generic mit Parser',
    kind: 'generic',
    signature: 'request<T>(url: string, parse: (data: unknown) => T): Promise<Result<T, ApiError>>',
    why: 'Gleiche Logik, und T kommt aus dem Parser, der die Daten zur Laufzeit prüft. Kein Typargument nötig.',
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));

export function GenerischOderNichtPlayground() {
  const [caseId, setCaseId] = useState<CaseId>('sort');
  const c = CASES[caseId];
  const summary = `${QUESTIONS.map((q, i) => `${q} ${ANSWER_TEXT[c.answers[i]]}`).join('. ')}. Ergebnis: ${c.verdict}. `;

  return (
    <div className="tgp-mini tgp-mini--prose">
      <Playground
        title="Generisch oder nicht?"
        task={<p>Wähle einen Fall aus dem Shop. Wie fallen die drei Fragen aus?</p>}
        onReset={() => setCaseId('sort')}
        controls={<Select label="Fall" value={caseId} options={CASE_OPTIONS} onChange={setCaseId} />}
        previewLabel="Modell"
        preview={
          <div className="tgp-stack">
            <ol className="tgp-questions" aria-label="Prüffragen">
              {QUESTIONS.map((q, i) => (
                <li key={q}>
                  <span>{q}</span>
                  <span className="tgp-answer" data-answer={c.answers[i]}>
                    {ANSWER_TEXT[c.answers[i]]}
                  </span>
                </li>
              ))}
            </ol>
            <div className="tgp-verdict" data-kind={c.kind}>
              <p className="tgp-verdict-head">{c.verdict}</p>
              <pre className="tgp-code" aria-label="Signatur" tabIndex={0}>
                <code>{c.signature}</code>
              </pre>
            </div>
          </div>
        }
        result={
          <div role="status" className="tgp-result">
            <p>
              <span className="sr-only">{summary}</span>
              {c.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
