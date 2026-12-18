'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-indexed-access.css';

/*
 * Drei kleine Demos für typescript/indexed-access (Shop-Admin: Bestellungen, CSV-Import).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Meldungen sind vorher mit dem echten Compiler
 * erzeugt (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, Fehlercodes und Meldungen
 * gegengeprüft mit tsc 7.1.2, strict, Dezember 2026). Laufzeitwerte: feste Beispieldaten.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;
const STATUS_UNION = '"cancelled" | "open" | "paid" | "shipped"';

/* ------------------------------------------------------------------------------------------ */
/* 1. Kopie oder Ableitung: Was passiert, wenn sich Order ändert?                              */
/* ------------------------------------------------------------------------------------------ */

type Source = 'copy' | 'derived';
type Change = 'none' | 'added' | 'removed';

const SOURCE_OPTIONS: { value: Source; label: string }[] = [
  { value: 'copy', label: 'Kopie' },
  { value: 'derived', label: "Order['status']" },
];

const CHANGE_OPTIONS: { value: Change; label: string }[] = [
  { value: 'none', label: 'keine' },
  { value: 'added', label: '+ returned' },
  { value: 'removed', label: '− cancelled' },
];

/** Was sich an Order ändert, als eine kurze Kommentarzeile */
const CHANGE_NOTE: Record<Change, string> = {
  none: '// Order: 4 Status, unverändert',
  added: "// Order: neu ist 'returned'",
  removed: "// Order: 'cancelled' fällt weg",
};

/** Der Aufruf, an dem sich die Änderung zeigt */
const CALL: Record<Change, string> = {
  none: 'filterByStatus(orders, selected.status);',
  added: 'filterByStatus(orders, selected.status);',
  removed: "filterByStatus(orders, 'cancelled');",
};

interface Combo {
  /** Meldung des Compilers (undefined = kompiliert) */
  error?: string;
  /** Sichtbares Ergebnis in einer Zeile */
  verdict: string;
  why: string;
  kind: 'good' | 'bad' | 'error';
}

/** Geprüft mit Twoslash (6.0.3) und tsc 7.1.2 */
const COMBOS: Record<Source, Record<Change, Combo>> = {
  copy: {
    none: { verdict: 'kompiliert', kind: 'good', why: 'Heute stimmt die Kopie.' },
    added: {
      error:
        'TS2345: Argument of type \'"cancelled" | "open" | "paid" | "returned" | "shipped"\' is not assignable to parameter of type \'"cancelled" | "open" | "paid" | "shipped"\'.',
      verdict: 'TS2345: "returned" fehlt in der Kopie',
      kind: 'error',
      why: 'Fehler am Aufruf, Ursache ist die Kopie. Jede Kopie musst du von Hand ergänzen.',
    },
    removed: {
      verdict: 'kompiliert, liefert aber immer []',
      kind: 'bad',
      why: 'Kein Fehler: Der Filter sucht einen Status, den es nicht mehr gibt.',
    },
  },
  derived: {
    none: { verdict: 'kompiliert', kind: 'good', why: 'Gleiche Prüfung wie mit der Kopie, nur aus Order gelesen.' },
    added: { verdict: 'kompiliert', kind: 'good', why: 'Der neue Status kommt automatisch an.' },
    removed: {
      error: 'TS2345: Argument of type \'"cancelled"\' is not assignable to parameter of type \'"open" | "paid" | "shipped"\'.',
      verdict: 'TS2345: "cancelled" gibt es nicht mehr',
      kind: 'good',
      why: 'Der Compiler zeigt die Stelle, die nicht mehr passt.',
    },
  },
};

export function KopieOderAbleitungPlayground() {
  const [source, setSource] = useState<Source>('copy');
  const [change, setChange] = useState<Change>('added');
  const c = COMBOS[source][change];
  const param = source === 'copy' ? "'open' | 'paid'\n    | 'shipped' | 'cancelled'" : "Order['status']";
  const code = `${CHANGE_NOTE[change]}\nfunction filterByStatus(orders: Order[],\n  status: ${param})\n${CALL[change]}`;

  return (
    <div className="tia-mini">
      <Playground
        title="Kopie oder Ableitung?"
        task={<p>Ändere Order. Wo meldet der Compiler etwas?</p>}
        onReset={() => {
          setSource('copy');
          setChange('added');
        }}
        controls={
          <>
            <Segmented label="Typ von status" value={source} options={SOURCE_OPTIONS} onChange={setSource} />
            <Segmented label="Änderung an Order" value={change} options={CHANGE_OPTIONS} onChange={setChange} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tia-code" aria-label="Code" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="tia-result">
            <p>
              <span className="sr-only">{`Ergebnis: ${c.error ?? c.verdict}. `}</span>
              <strong className="tia-verdict" data-kind={c.kind} aria-hidden="true">
                {c.verdict}
              </strong>{' '}
              {c.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Schritt für Schritt in den Typ                                                           */
/* ------------------------------------------------------------------------------------------ */

type PathId = 'status' | 'items' | 'item' | 'quantity' | 'union' | 'state';

interface PathInfo {
  /** Schritte: Klammer und Typ danach */
  steps: { seg: string; type: string }[];
  /** Fehler statt Ergebnis */
  error?: string;
  /** Zugriff zur Laufzeit (null = kein Gegenstück) */
  expr: string | null;
  value: string;
  why: string;
}

const PATHS: Record<PathId, PathInfo> = {
  status: {
    steps: [{ seg: "['status']", type: STATUS_UNION }],
    expr: 'order.status',
    value: "'paid'",
    why: 'Der Typ sind alle möglichen Status. Zur Laufzeit steht genau einer davon im Objekt.',
  },
  items: {
    steps: [{ seg: "['items']", type: 'CartItem[]' }],
    expr: 'order.items',
    value: '[{ productId: 3, … }, { … }]',
    why: 'Die Eigenschaft ist ein Array, also ist der Typ ein Array-Typ.',
  },
  item: {
    steps: [
      { seg: "['items']", type: 'CartItem[]' },
      { seg: '[number]', type: 'CartItem' },
    ],
    expr: 'order.items[0]',
    value: '{ productId: 3, quantity: 2 }',
    why: '[number] liest den Elementtyp. Zur Laufzeit nimmst du eine Position, etwa 0.',
  },
  quantity: {
    steps: [
      { seg: "['items']", type: 'CartItem[]' },
      { seg: '[number]', type: 'CartItem' },
      { seg: "['quantity']", type: 'number' },
    ],
    expr: 'order.items[0].quantity',
    value: '2',
    why: 'Jede Klammer liest aus dem Ergebnis der vorherigen. Von links nach rechts lesen.',
  },
  union: {
    steps: [{ seg: "['id' | 'status']", type: `number | ${STATUS_UNION}` }],
    expr: null,
    value: '',
    why: 'Eine Union als Schlüssel liefert die Union der Werttypen. Ein Zugriff im Code liest immer nur eine Eigenschaft.',
  },
  state: {
    steps: [{ seg: "['state']", type: '' }],
    error: "TS2339: Property 'state' does not exist on type 'Order'.",
    expr: 'order.state',
    value: 'undefined',
    why: 'Den Namen gibt es nicht: TS2339 im Typ und im Code. Reines JavaScript liefert still undefined.',
  },
};

const PATH_OPTIONS: { value: PathId; label: string }[] = (Object.keys(PATHS) as PathId[]).map((id) => ({
  value: id,
  label: `Order${PATHS[id].steps.map((s) => s.seg).join('')}`,
}));

export function TypPfadPlayground() {
  const [id, setId] = useState<PathId>('quantity');
  const p = PATHS[id];
  const path = `Order${p.steps.map((s) => s.seg).join('')}`;
  const typeText = p.error ?? p.steps[p.steps.length - 1].type;
  const runtimeText = p.expr ? `${p.expr} → ${p.value}` : 'kein Gegenstück';

  return (
    <div className="tia-mini">
      <Playground
        title="Schritt für Schritt in den Typ"
        task={<p>Wähle einen Pfad. Was liefert jeder Schritt?</p>}
        onReset={() => setId('quantity')}
        controls={<Select label="Pfad" value={id} options={PATH_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tia-stack">
            <ol className="tia-steps" aria-label="Schritte auf Typebene">
              {p.steps.map((s, i) => (
                <li key={s.seg} data-kind={p.error ? 'error' : undefined}>
                  <code>{i === 0 ? `Order${s.seg}` : s.seg}</code>
                  <span className="tia-arrow" aria-hidden="true">
                    →
                  </span>
                  <code className="tia-type">{p.error ?? s.type}</code>
                </li>
              ))}
            </ol>
            <p className="tia-runtime">
              <span>Laufzeit:</span> <code>{p.expr ? `${p.expr} → ${p.value}` : 'kein Gegenstück'}</code>
            </p>
          </div>
        }
        result={
          <div role="status" className="tia-result">
            <p>
              <span className="sr-only">{`${path}: ${typeText}. Laufzeit: ${runtimeText}. `}</span>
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
/* 3. Array oder Tuple: Was liefert der Index?                                                 */
/* ------------------------------------------------------------------------------------------ */

type Shape = 'array' | 'tuple';
type Index = '0' | '1' | '3' | 'number' | 'length';

const SHAPE_OPTIONS: { value: Shape; label: string }[] = [
  { value: 'array', label: 'Array' },
  { value: 'tuple', label: 'Tuple' },
];

const INDEX_OPTIONS: { value: Index; label: string }[] = [
  { value: '0', label: '[0]' },
  { value: '1', label: '[1]' },
  { value: '3', label: '[3]' },
  { value: 'number', label: '[number]' },
  { value: 'length', label: "['length']" },
];

const DECL: Record<Shape, string> = {
  array: 'type Row = (string | number)[];',
  tuple: 'type Row = [sku: string, quantity: number, price: number];',
};

const RUNTIME: Record<Index, { expr: string; value: string }> = {
  '0': { expr: 'row[0]', value: "'A-100'" },
  '1': { expr: 'row[1]', value: '2' },
  '3': { expr: 'row[3]', value: 'undefined' },
  number: { expr: 'row[i]', value: "'A-100', 2 oder 1299" },
  length: { expr: 'row.length', value: '3' },
};

/** Geprüft mit Twoslash (6.0.3) und tsc 7.1.2 */
const INDEX_RESULTS: Record<Shape, Record<Index, { type: string; error?: boolean; why: string }>> = {
  array: {
    '0': { type: 'string | number', why: 'Ein Array-Typ kennt keine Positionen. Jede Zahl liefert den Elementtyp.' },
    '1': { type: 'string | number', why: 'Dasselbe wie [0]: Alle Elemente haben denselben Typ.' },
    '3': { type: 'string | number', why: 'Kein Fehler: Ein Array-Typ kennt seine Länge nicht. Zur Laufzeit fehlt das Element trotzdem.' },
    number: { type: 'string | number', why: '[number] ist der übliche Weg zum Elementtyp: irgendein Element.' },
    length: { type: 'number', why: 'Die Länge steht erst zur Laufzeit fest, also nur number.' },
  },
  tuple: {
    '0': { type: 'string', why: 'Ein Tuple kennt jede Position: Position 0 ist die SKU.' },
    '1': { type: 'number', why: 'Position 1 ist die Menge, eine Zahl.' },
    '3': {
      type: "TS2493: Tuple type 'Row' of length '3' has no element at index '3'.",
      error: true,
      why: 'Die Positionen sind 0 bis 2. Der Compiler kennt die Länge und meldet den Fehler.',
    },
    number: { type: 'string | number', why: '[number] ist hier die Union aller Positionen.' },
    length: { type: '3', why: 'Die Länge steht fest, deshalb der Literal-Typ 3.' },
  },
};

export function ArrayTupleIndexPlayground() {
  const [shape, setShape] = useState<Shape>('tuple');
  const [index, setIndex] = useState<Index>('number');
  const r = INDEX_RESULTS[shape][index];
  const label = INDEX_OPTIONS.find((o) => o.value === index)?.label ?? '';
  const rt = RUNTIME[index];
  const code = `${DECL[shape]}\nconst row: Row = ['A-100', 2, 1299];\n\ntype Result = Row${label};`;

  return (
    <div className="tia-mini">
      <Playground
        title="Array oder Tuple: Was liefert der Index?"
        task={<p>Wähle Typ und Index. Wann kennt TypeScript die einzelne Position?</p>}
        onReset={() => {
          setShape('tuple');
          setIndex('number');
        }}
        controls={
          <>
            <Segmented label="Typ" value={shape} options={SHAPE_OPTIONS} onChange={setShape} />
            <Select label="Index" value={index} options={INDEX_OPTIONS} onChange={setIndex} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tia-stack">
            <pre className="tia-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <div className="tia-boxes">
              <div className="tia-box" data-kind={r.error ? 'error' : 'good'}>
                <p className="tia-box-head">{`Row${label}`}</p>
                <code>{r.error ? 'TS2493' : r.type}</code>
                {r.error && <span className="tia-msg">{r.type.slice(8)}</span>}
              </div>
              <div className="tia-box" data-kind="none">
                <p className="tia-box-head">Laufzeit</p>
                <code>{rt.expr}</code>
                <span className="tia-msg">{`→ ${rt.value}`}</span>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status" className="tia-result">
            <p>
              <span className="sr-only">{`Row${label}: ${r.type}. Laufzeit: ${rt.expr} ergibt ${rt.value}. `}</span>
              {r.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
