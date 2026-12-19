'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-state-management.css';

/*
 * Zwei kleine Modelle für typescript/state-management. Hier läuft kein Compiler.
 * Alle Compilerergebnisse sind vorab geprüft: tsc 7.1.2 und 6.0.3, strict, Dezember 2026.
 * 1. Was ist nach dem Update neu? Drei Arten, die Menge der Tasse zu ändern.
 * 2. Actions an den Warenkorb schicken: dispatch nimmt je Zustand nur bestimmte Actions an.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was ist nach dem Update neu?                                                             */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'mutate' | 'outer' | 'every';
type Ref = 'gleich' | 'neu' | 'verändert';

const VARIANTS = [
  { value: 'mutate' as const, label: 'mutieren' },
  { value: 'outer' as const, label: 'nur außen' },
  { value: 'every' as const, label: 'jede Ebene' },
];

const CODE: Record<Variant, string> = {
  mutate: `state.items[0].quantity = 2;
return state;`,
  outer: `state.items[0].quantity = 2;
return { ...state,
  items: [...state.items] };`,
  every: `return { ...state, items: state.items.map(
  (i) => i.productId !== 3 ? i
    : { ...i, quantity: 2 }) };`,
};

const REF_NAMES = ['state', 'items', 'Tasse', 'Shirt'] as const;

const REFS: Record<Variant, Ref[]> = {
  mutate: ['gleich', 'gleich', 'verändert', 'gleich'],
  outer: ['neu', 'neu', 'verändert', 'gleich'],
  every: ['neu', 'neu', 'neu', 'gleich'],
};

/** Geprüft mit items: readonly CartItem[] (kompiliert) und readonly Readonly<CartItem>[] (TS2540 oder ok) */
const VERDICT: Record<Variant, { ok: boolean; text: string }> = {
  mutate: {
    ok: false,
    text: 'prev === next: Die Anzeige merkt nichts, der alte Zustand ist verändert. Mit Readonly<CartItem>: TS2540.',
  },
  outer: {
    ok: false,
    text: 'Die Anzeige merkt es, aber auch die alte Tasse hat jetzt Menge 2. Mit Readonly<CartItem>: TS2540.',
  },
  every: {
    ok: true,
    text: 'Neu ist nur der Weg zur Änderung, das Shirt wird geteilt. Kompiliert auch mit Readonly<CartItem>.',
  },
};

export function ReferenzPlayground() {
  const [variant, setVariant] = useState<Variant>('mutate');
  const verdict = VERDICT[variant];

  return (
    <div className="tssm-mini">
      <Playground
        title="Was ist nach dem Update neu?"
        task={<p>Die Tasse soll Menge 2 statt 1 bekommen.</p>}
        onReset={() => setVariant('mutate')}
        controls={<Segmented label="Update" value={variant} options={VARIANTS} onChange={setVariant} />}
        previewLabel="Modell"
        preview={
          <div className="tssm-stack">
            <pre className="tssm-code" aria-label="Code im Reducer">
              <code>{CODE[variant]}</code>
            </pre>
            <ul className="tssm-refs" aria-label="Referenzen nach dem Update">
              {REF_NAMES.map((name, i) => (
                <li key={name} data-ref={REFS[variant][i]}>
                  <code>{name}</code>
                  <span>{REFS[variant][i]}</span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p className="tssm-res" data-ok={verdict.ok ? 'true' : 'false'}>
              {verdict.text}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Actions an den Warenkorb schicken                                                        */
/* ------------------------------------------------------------------------------------------ */

type Status = 'empty' | 'filled' | 'ordered';
type ActionType = 'AddItem' | 'RemoveItem' | 'Clear' | 'Checkout' | 'Reset';
interface Item {
  productId: number;
  quantity: number;
}
interface Cart {
  status: Status;
  items: Item[];
  orderId: number;
}
interface Btn {
  id: string;
  label: string;
  type: ActionType;
  productId: number;
}
interface Last {
  label: string;
  type: ActionType;
  from: Status;
  ok: boolean;
  unchanged: boolean;
  to: Status;
}

const BUTTONS: Btn[] = [
  { id: 'add3', label: 'addItem(3)', type: 'AddItem', productId: 3 },
  { id: 'add7', label: 'addItem(7)', type: 'AddItem', productId: 7 },
  { id: 'rem3', label: 'removeItem(3)', type: 'RemoveItem', productId: 3 },
  { id: 'clear', label: 'clear()', type: 'Clear', productId: 0 },
  { id: 'checkout', label: 'checkout(1042)', type: 'Checkout', productId: 0 },
  { id: 'reset', label: 'reset()', type: 'Reset', productId: 0 },
];

/** ActionsByStatus aus der Lektion */
const ALLOWED: Record<Status, ActionType[]> = {
  empty: ['AddItem'],
  filled: ['AddItem', 'RemoveItem', 'Clear', 'Checkout'],
  ordered: ['Reset'],
};
/** Parametertyp von action nach dem Narrowing, Reihenfolge wie in der Compilermeldung */
const PARAM: Record<Status, string> = {
  empty: 'AddItem',
  filled: 'AddItem | Checkout | Clear | RemoveItem',
  ordered: 'Reset',
};
const TYPE_NAME: Record<Status, string> = {
  empty: 'EmptyCart',
  filled: 'FilledCart',
  ordered: 'OrderedCart',
};

const START: Cart = { status: 'empty', items: [], orderId: 0 };

/** Nachbau von cartReducer aus der Lektion (gleiches Verhalten, auch bei unpassenden Actions) */
function reduce(cart: Cart, btn: Btn): Cart {
  switch (btn.type) {
    case 'AddItem': {
      if (cart.status === 'empty') return { ...cart, status: 'filled', items: [{ productId: btn.productId, quantity: 1 }] };
      if (cart.status !== 'filled') return cart;
      const found = cart.items.some((i) => i.productId === btn.productId);
      const items = found
        ? cart.items.map((i) => (i.productId === btn.productId ? { ...i, quantity: i.quantity + 1 } : i))
        : [...cart.items, { productId: btn.productId, quantity: 1 }];
      return { ...cart, items };
    }
    case 'RemoveItem': {
      if (cart.status !== 'filled') return cart;
      const rest = cart.items.filter((i) => i.productId !== btn.productId);
      if (rest.length === cart.items.length) return cart;
      return rest.length > 0 ? { ...cart, items: rest } : START;
    }
    case 'Clear':
      return cart.status === 'filled' ? START : cart;
    case 'Checkout':
      return cart.status === 'filled' ? { status: 'ordered', items: [], orderId: 1042 } : cart;
    case 'Reset':
      return cart.status === 'ordered' ? START : cart;
  }
}

function show(cart: Cart): string {
  const head = `// cart: ${TYPE_NAME[cart.status]}\n`;
  if (cart.status === 'empty') return `${head}{ status: 'empty' }`;
  if (cart.status === 'ordered') return `${head}{ status: 'ordered', orderId: ${cart.orderId} }`;
  const lines = cart.items.map((i) => `  { productId: ${i.productId}, quantity: ${i.quantity} }`);
  return `${head}{ status: 'filled', items: [\n${lines.join(',\n')} ] }`;
}

function resultText(last: Last): string {
  if (!last.ok) {
    return `Compilerfehler: Im Zustand ${last.from} erwartet dispatch ${PARAM[last.from]}, nicht ${last.type}. Zur Laufzeit würde der Reducer die Action ignorieren.`;
  }
  if (last.unchanged) return `Kompiliert. Produkt 3 liegt nicht im Warenkorb, der Reducer gibt denselben Zustand zurück.`;
  return `Kompiliert. Neuer Zustand: ${last.to}.`;
}

export function WarenkorbPlayground() {
  const [cart, setCart] = useState<Cart>(START);
  const [last, setLast] = useState<Last | null>(null);

  const send = (btn: Btn) => {
    const ok = ALLOWED[cart.status].includes(btn.type);
    const next = ok ? reduce(cart, btn) : cart;
    setLast({ label: btn.label, type: btn.type, from: cart.status, ok, unchanged: ok && next === cart, to: next.status });
    setCart(next);
  };

  return (
    <div className="tssm-mini">
      <Playground
        title="Welche Actions nimmt dispatch an?"
        task={<p>Schick Actions an den Warenkorb.</p>}
        onReset={() => {
          setCart(START);
          setLast(null);
        }}
        controls={
          <fieldset className="pg-field tssm-actions">
            <legend className="pg-field-head">
              <code>dispatch(cart, …)</code>, ✓ kompiliert, ✗ Fehler
            </legend>
            <div className="tssm-btns">
              {BUTTONS.map((btn) => {
                const ok = ALLOWED[cart.status].includes(btn.type);
                return (
                  <button key={btn.id} type="button" className="tssm-btn" data-ok={ok ? 'true' : 'false'} onClick={() => send(btn)}>
                    <span>{btn.label}</span>
                    <span className="tssm-mark" aria-hidden="true">
                      {ok ? '✓' : '✗'}
                    </span>
                    <span className="sr-only">{ok ? ', kompiliert' : ', Compilerfehler'}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        }
        previewLabel="Zustand"
        preview={
          <pre className="tssm-code" aria-label="Aktueller Zustand">
            <code>{show(cart)}</code>
          </pre>
        }
        result={
          <div role="status">
            {last ? (
              <p className="tssm-res" data-ok={last.ok ? 'true' : 'false'}>
                <code>{last.label}</code>: {resultText(last)}
              </p>
            ) : (
              <p>Noch keine Action. Der Warenkorb ist leer.</p>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
