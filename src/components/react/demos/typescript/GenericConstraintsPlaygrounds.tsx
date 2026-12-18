'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-generic-constraints.css';

/*
 * Zwei kleine Demos für typescript/generic-constraints (Shop-Admin).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Meldungen sind vorher mit dem echten Compiler
 * erzeugt: TypeScript 6.0.3 (Twoslash, stableTypeOrdering) und tsc 7.1.2, strict, Dezember 2026.
 * Wo 7.1 einen anderen Fehlercode meldet als 6.0, steht der 6.0-Code dabei.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Wer passt durch den Constraint?                                                          */
/* ------------------------------------------------------------------------------------------ */

type Constraint = 'length' | 'id' | 'idName';
type Arg = 'searchTerm' | 'cartItems' | 'product' | 'user' | 'cartCount';

const CONSTRAINT_TEXT: Record<Constraint, string> = {
  length: '{ length: number }',
  id: '{ id: number }',
  idName: '{ id: number; name: string }',
};

const CONSTRAINT_OPTIONS: { value: Constraint; label: string }[] = [
  { value: 'length', label: 'length' },
  { value: 'id', label: 'id' },
  { value: 'idName', label: 'id + name' },
];

const ARG_TYPE: Record<Arg, string> = {
  searchTerm: 'string',
  cartItems: 'CartItem[]',
  product: 'Product',
  user: 'User',
  cartCount: 'number',
};

const ARG_OPTIONS: { value: Arg; label: string }[] = (Object.keys(ARG_TYPE) as Arg[]).map((a) => ({
  value: a,
  label: `${a}: ${ARG_TYPE[a]}`,
}));

interface PassResult {
  /** Fehlercode in 7.1, fehlt bei Erfolg */
  code?: string;
  /** Fehlercode in 6.0, nur wenn er abweicht */
  code60?: string;
  message?: string;
  why: string;
}

const notAssignable = (from: string, c: Constraint) =>
  `Argument of type '${from}' is not assignable to parameter of type '${CONSTRAINT_TEXT[c]}'.`;

/** Geprüft mit Twoslash (6.0.3) und tsc 7.1.2 */
const PASS: Record<Constraint, Record<Arg, PassResult>> = {
  length: {
    searchTerm: { why: 'Ein String hat length. T wird string, die Rückgabe auch.' },
    cartItems: { why: 'Arrays haben length. T bleibt CartItem[].' },
    product: {
      code: 'TS2741',
      code60: 'TS2345',
      message: "Property 'length' is missing in type 'Product' but required in type '{ length: number; }'.",
      why: 'Ein Produkt hat kein length. Der Aufruf wird abgelehnt.',
    },
    user: {
      code: 'TS2741',
      code60: 'TS2345',
      message: "Property 'length' is missing in type 'User' but required in type '{ length: number; }'.",
      why: 'Auch ein Kunde hat kein length.',
    },
    cartCount: { code: 'TS2345', message: notAssignable('number', 'length'), why: 'Zahlen haben kein length.' },
  },
  id: {
    searchTerm: { code: 'TS2345', message: notAssignable('string', 'id'), why: 'Ein String hat kein id.' },
    cartItems: {
      code: 'TS2741',
      code60: 'TS2345',
      message: "Property 'id' is missing in type 'CartItem[]' but required in type '{ id: number; }'.",
      why: 'Das Array selbst hat kein id.',
    },
    product: { why: 'Product hat id. T wird Product, mit allen Feldern.' },
    user: { why: 'User hat id. Weitere Felder stören nicht.' },
    cartCount: { code: 'TS2345', message: notAssignable('number', 'id'), why: 'Eine Zahl hat kein id.' },
  },
  idName: {
    searchTerm: { code: 'TS2345', message: notAssignable('string', 'idName'), why: 'Ein String hat weder id noch name.' },
    cartItems: {
      code: 'TS2739',
      code60: 'TS2345',
      message: "Type 'CartItem[]' is missing the following properties from type '{ id: number; name: string; }': id, name",
      why: 'Dem Array fehlen beide Eigenschaften.',
    },
    product: { why: 'Product hat id und name. T wird Product.' },
    user: {
      code: 'TS2741',
      code60: 'TS2345',
      message: "Property 'name' is missing in type 'User' but required in type '{ id: number; name: string; }'.",
      why: 'User hat fullName, nicht name.',
    },
    cartCount: { code: 'TS2345', message: notAssignable('number', 'idName'), why: 'Eine Zahl hat weder id noch name.' },
  },
};

export function ConstraintPassPlayground() {
  const [constraint, setConstraint] = useState<Constraint>('id');
  const [arg, setArg] = useState<Arg>('user');
  const r = PASS[constraint][arg];
  const ok = !r.code;

  const code = `function accept<\n  T extends ${CONSTRAINT_TEXT[constraint]},\n>(value: T): T\nconst result = accept(${arg});`;
  const head = ok ? `Passt: T = ${ARG_TYPE[arg]}` : `Fehler ${r.code}${r.code60 ? ` (6.0: ${r.code60})` : ''}`;

  return (
    <div className="tgc-mini">
      <Playground
        title="Wer passt durch den Constraint?"
        task={<p>Passt das Argument, und was wird T?</p>}
        onReset={() => {
          setConstraint('id');
          setArg('user');
        }}
        controls={
          <>
            <Segmented label="T extends" value={constraint} options={CONSTRAINT_OPTIONS} onChange={setConstraint} />
            <Select label="Argument" value={arg} options={ARG_OPTIONS} onChange={setArg} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tgc-stack">
            <pre className="tgc-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <div className="tgc-verdict" data-kind={ok ? 'good' : 'bad'}>
              <code>{head}</code>
              {!ok && <span className="tgc-msg">{r.message}</span>}
            </div>
          </div>
        }
        result={
          <div role="status" className="tgc-result">
            <p>
              <span className="sr-only">{`${head}. `}</span>
              {r.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was liefert getProperty?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Obj = 'product' | 'user' | 'order';
type Sig = 'keyof' | 'K';

interface KeyInfo {
  /** Rückgabe mit K extends keyof T */
  ret: string;
  /** Tippfehler: Schlüssel existiert nicht */
  typo?: boolean;
}

const OBJ_TYPE: Record<Obj, string> = { product: 'Product', user: 'User', order: 'Order' };

/** Rückgabe mit key: keyof T (für alle gültigen Schlüssel gleich), geprüft */
const UNION_RET: Record<Obj, string> = {
  product: 'string | number',
  user: 'string | number',
  order: 'number | CartItem[] | OrderStatus',
};

/** Geprüft mit Twoslash (6.0.3) und tsc 7.1.2 */
const KEYS: Record<Obj, Record<string, KeyInfo>> = {
  product: { id: { ret: 'number' }, name: { ret: 'string' }, price: { ret: 'number' }, prize: { ret: '', typo: true } },
  user: {
    id: { ret: 'number' },
    fullName: { ret: 'string' },
    role: { ret: '"admin" | "customer"' },
    name: { ret: '', typo: true },
  },
  order: {
    id: { ret: 'number' },
    items: { ret: 'CartItem[]' },
    status: { ret: 'OrderStatus' },
    total: { ret: '', typo: true },
  },
};

const OBJ_OPTIONS: { value: Obj; label: string }[] = (Object.keys(OBJ_TYPE) as Obj[]).map((o) => ({ value: o, label: o }));

const SIG_OPTIONS: { value: Sig; label: string }[] = [
  { value: 'keyof', label: 'key: keyof T' },
  { value: 'K', label: 'K extends keyof T' },
];

export function KeyofPlayground() {
  const [obj, setObj] = useState<Obj>('product');
  const [key, setKey] = useState<string>('price');
  const [sig, setSig] = useState<Sig>('keyof');

  const keys = KEYS[obj];
  const info = keys[key] ?? keys[Object.keys(keys)[0]];
  const T = OBJ_TYPE[obj];
  const keyOptions = Object.keys(keys).map((k) => ({ value: k, label: keys[k].typo ? `'${k}' (falsch)` : `'${k}'` }));

  const signature =
    sig === 'keyof'
      ? 'function getProperty<T>(\n  item: T, key: keyof T): T[keyof T]'
      : 'function getProperty<T, K extends keyof T>(\n  item: T, key: K): T[K]';
  const code = `${signature}\nconst value = getProperty(${obj}, '${key}');`;

  const keySlot = sig === 'keyof' ? `keyof ${T}` : info.typo ? '–' : `"${key}"`;
  const ret = info.typo ? 'Fehler' : sig === 'keyof' ? UNION_RET[obj] : info.ret;
  const message = `Argument of type '"${key}"' is not assignable to parameter of type 'keyof ${T}'.`;

  let why: string;
  if (info.typo) {
    why = `TS2345: ${message} Beide Fassungen melden das schon beim Aufruf.`;
  } else if (sig === 'keyof') {
    why = `key ist nur „irgendein Schlüssel von ${T}“. Welcher, vergisst TypeScript, die Rückgabe ist die Union aller Werte.`;
  } else {
    why = `K merkt sich den genauen Schlüssel "${key}". T[K] ist der Typ genau dieser Eigenschaft.`;
  }

  return (
    <div className="tgc-mini">
      <Playground
        title="Was liefert getProperty?"
        task={<p>Wähle Objekt, Schlüssel und Signatur. Wie genau ist die Rückgabe?</p>}
        onReset={() => {
          setObj('product');
          setKey('price');
          setSig('keyof');
        }}
        controls={
          <>
            <Select
              label="Objekt"
              value={obj}
              options={OBJ_OPTIONS}
              onChange={(o) => {
                setObj(o);
                setKey(Object.keys(KEYS[o])[0]);
              }}
            />
            <Select label="Schlüssel" value={key in keys ? key : Object.keys(keys)[0]} options={keyOptions} onChange={setKey} />
            <Segmented label="Signatur" value={sig} options={SIG_OPTIONS} onChange={setSig} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tgc-stack">
            <pre className="tgc-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <dl className="tgc-slots" aria-label="Abgeleitete Typen">
              <div className="tgc-slot">
                <dt>T</dt>
                <dd>{T}</dd>
              </div>
              <div className="tgc-slot">
                <dt>{sig === 'keyof' ? 'key' : 'K'}</dt>
                <dd>{keySlot}</dd>
              </div>
              <div className="tgc-slot" data-kind={info.typo ? 'bad' : sig === 'keyof' ? 'wide' : 'good'}>
                <dt>Rückgabe</dt>
                <dd>{ret}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status" className="tgc-result">
            <p>
              <span className="sr-only">{`T: ${T}, Schlüssel: ${keySlot}, Rückgabe: ${ret}. `}</span>
              {why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
