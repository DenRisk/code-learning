'use client';

import { memo, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-objekte-arrays-state.css';

// Drei kleine Demos zur Lektion „Objekte und Arrays im State“. Alle Werte stammen aus echten React-Komponenten.

const count = (n: number) => (n === 1 ? '1 Artikel' : `${n} Artikel`);

/* ---------- 1. Mutation bleibt unsichtbar und taucht später auf ---------- */

interface CartView {
  step: 'start' | 'mutate' | 'copy' | 'other';
  /** Einträge im Array */
  inArray: number;
  /** Einträge beim letzten Render */
  shown: number;
  /** Einträge, die vor dem letzten Schritt im Array, aber nicht auf dem Bildschirm standen */
  hidden: number;
}
const CART_START: CartView = { step: 'start', inArray: 1, shown: 1, hidden: 0 };

// Bewusst falscher Code im ersten Knopf: cart wird direkt verändert. Genau das zeigt die Demo.
// memo verhindert, dass die Anzeige außen herum diese Komponente neu rendert.
const Cart = memo(function Cart({ onView }: { onView: Dispatch<SetStateAction<CartView>> }) {
  const [cart, setCart] = useState(['Keyboard']);
  const [isGift, setIsGift] = useState(false);
  const shown = cart.length;

  // Nach jedem Render melden, was auf dem Bildschirm steht
  useEffect(() => {
    onView((v) => ({ ...v, inArray: shown, shown }));
  });

  const report = (step: CartView['step'], inArray: number) => onView((v) => ({ ...v, step, inArray, hidden: v.inArray - v.shown }));

  return (
    <div className="roa-card">
      <p className="roa-shown">
        <span>Warenkorb</span> <output>{count(shown)}</output>
      </p>
      <button
        type="button"
        className="roa-btn"
        onClick={() => {
          cart.push('Mouse');
          setCart(cart);
          report('mutate', cart.length);
        }}
      >
        Mit push ändern
      </button>
      <button
        type="button"
        className="roa-btn"
        onClick={() => {
          setIsGift(!isGift);
          report('other', cart.length);
        }}
      >
        Geschenk: {isGift ? 'ja' : 'nein'}
      </button>
      <button
        type="button"
        className="roa-btn"
        onClick={() => {
          const next = [...cart, 'Mouse'];
          setCart(next);
          report('copy', next.length);
        }}
      >
        Mit Kopie ändern
      </button>
    </div>
  );
});

const CART_CODE = `const [cart, setCart] = useState(['Keyboard']);
const [isGift, setIsGift] = useState(false);

// Mit push ändern (falsch)
cart.push('Mouse');
setCart(cart);

// Geschenk
setIsGift(!isGift);

// Mit Kopie ändern
setCart([...cart, 'Mouse']);`;

export function UnsichtbareMutationDemo() {
  const [run, setRun] = useState(0);
  const [view, setView] = useState<CartView>(CART_START);
  const { step, inArray, shown, hidden } = view;
  return (
    <MiniPlayground
      title="Wo ist der neue Artikel?"
      task="Tippe zweimal auf „Mit push ändern“ und danach auf „Geschenk“."
      onReset={() => {
        setRun(run + 1);
        setView(CART_START);
      }}
      result={
        step === 'start' ? (
          <>Array und Anzeige stimmen überein.</>
        ) : step === 'mutate' ? (
          <>Das Array ist gewachsen, die Anzeige nicht. React bekommt dasselbe Array wie vorher und rendert nicht.</>
        ) : step === 'other' ? (
          hidden > 0 ? (
            <>
              <code>setIsGift</code> hat einen Render ausgelöst. Dabei liest die Komponente das veränderte Array, und <strong>{count(hidden)}</strong> mehr {hidden === 1 ? 'taucht' : 'tauchen'} plötzlich auf.
            </>
          ) : (
            <>
              <code>setIsGift</code> hat einen Render ausgelöst. Am Warenkorb gab es nichts nachzuholen.
            </>
          )
        ) : (
          <>Neues Array, also rendert React sofort.{hidden > 0 && ' Die versteckten Artikel wurden mitkopiert und erscheinen auch.'}</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CART_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <Cart key={run} onView={setView} />
      <Facts
        items={[
          { label: 'Im Array', value: inArray },
          { label: 'Auf dem Bildschirm', value: shown, tone: inArray === shown ? undefined : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Arrays ersetzen: welche Objekte sind neu? ---------- */

interface Item {
  id: number;
  name: string;
  price: number;
  quantity: number;
}
const ITEMS: Item[] = [
  { id: 1, name: 'Keyboard', price: 4999, quantity: 1 },
  { id: 2, name: 'Mouse', price: 1999, quantity: 1 },
  { id: 3, name: 'Cable', price: 999, quantity: 1 },
];

type Op = 'add' | 'remove' | 'change' | 'sort';
const OPS: Record<Op, { label: string; code: (next: Item[]) => string; run: (cart: Item[]) => Item[]; result: ReactNode }> = {
  add: {
    label: 'Monitor dazu',
    code: () => `setCart([...cart, monitor]);`,
    run: (cart) => [...cart, { id: 4, name: 'Monitor', price: 19999, quantity: 1 }],
    result: <>Neues Array mit einem Objekt mehr. Alle anderen Objekte sind dieselben wie vorher.</>,
  },
  remove: {
    label: 'Cable entfernen',
    code: () => `setCart(cart.filter((item) =>
  item.id !== 3));`,
    run: (cart) => cart.filter((item) => item.id !== 3),
    result: <>Neues Array ohne Cable. Die übrigen Objekte sind dieselben wie vorher.</>,
  },
  change: {
    label: 'Mouse: Menge +1',
    code: (next) => `setCart(cart.map((item) =>
  item.id === 2
    ? { ...item, quantity: ${next.find((item) => item.id === 2)?.quantity} }
    : item));`,
    run: (cart) => cart.map((item) => (item.id === 2 ? { ...item, quantity: item.quantity + 1 } : item)),
    result: <>Neues Array, und nur Mouse ist ein neues Objekt. Die anderen gibt map unverändert zurück.</>,
  },
  sort: {
    label: 'Nach Preis',
    code: () => `setCart(cart.toSorted((a, b) =>
  a.price - b.price));`,
    run: (cart) => cart.toSorted((a, b) => a.price - b.price),
    result: <>Neues Array in sortierter Reihenfolge. Die Objekte darin sind dieselben wie vorher.</>,
  },
};
const OP_NAMES: Op[] = ['add', 'remove', 'change', 'sort'];

export function ArrayErsetzenDemo() {
  const [cart, setCart] = useState(ITEMS);
  const [previous, setPrevious] = useState(ITEMS);
  const [op, setOp] = useState<Op | null>(null);
  const has = (id: number) => cart.some((item) => item.id === id);
  return (
    <MiniPlayground
      title="Was ist neu, was bleibt?"
      task="Ändere den Warenkorb und achte darauf, welche Objekte React neu bekommt."
      onReset={() => {
        setCart(ITEMS);
        setPrevious(ITEMS);
        setOp(null);
      }}
      controls={
        <div className="roa-grid">
          {OP_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              className="roa-btn"
              disabled={(name === 'add' && has(4)) || (name === 'remove' && !has(3))}
              onClick={() => {
                setPrevious(cart);
                setCart(OPS[name].run(cart));
                setOp(name);
              }}
            >
              {OPS[name].label}
            </button>
          ))}
        </div>
      }
      result={op === null ? <>Drei Objekte in einem Array. Jeder Knopf ersetzt das Array durch ein neues.</> : OPS[op].result}
    >
      <ul className="roa-list">
        {cart.map((item) => {
          const isNew = !previous.includes(item);
          return (
            <li key={item.id}>
              <span>
                {item.quantity} × {item.name}
              </span>
              {op !== null && (
                <span className="roa-tag" data-new={isNew}>
                  {isNew ? 'neues Objekt' : 'dasselbe Objekt'}
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <pre className="roa-code">
        <code>{op === null ? 'const [cart, setCart] = useState(items);' : OPS[op].code(cart)}</code>
      </pre>
    </MiniPlayground>
  );
}

/* ---------- 3. Liste kopiert, Objekt geändert ---------- */

type Variant = 'mutate' | 'copy';

const UNDO_CODE = `const [cart, setCart] = useState(items);
const [history, setHistory] = useState<Item[][]>([]);

function handleAddOne() {
  // Falsch: Objekt ändern
  const next = [...cart];
  next[0].quantity += 1;

  // Richtig: Objekt kopieren
  const next = cart.with(0, {
    ...cart[0],
    quantity: cart[0].quantity + 1,
  });

  setHistory([...history, cart]);
  setCart(next);
}

function handleUndo() {
  setCart(history[history.length - 1]);
  setHistory(history.slice(0, -1));
}`;

const newCart = (): Item[] => [{ id: 1, name: 'Keyboard', price: 4999, quantity: 1 }];

export function RueckgaengigDemo() {
  const [variant, setVariant] = useState<Variant>('mutate');
  const [cart, setCart] = useState(newCart);
  const [history, setHistory] = useState<Item[][]>([]);
  const [last, setLast] = useState<'start' | 'add' | 'undo'>('start');
  const item = cart[0]!;

  function reset(nextVariant: Variant) {
    setVariant(nextVariant);
    setCart(newCart());
    setHistory([]);
    setLast('start');
  }

  function handleAddOne() {
    let next: Item[];
    if (variant === 'mutate') {
      // Bewusst falsch: next[0] ist dasselbe Objekt wie cart[0]
      next = [...cart];
      next[0]!.quantity += 1;
    } else {
      next = cart.with(0, { ...item, quantity: item.quantity + 1 });
    }
    // Vier Stände reichen für die Demo
    setHistory([...history, cart].slice(-4));
    setCart(next);
    setLast('add');
  }

  function handleUndo() {
    const before = history[history.length - 1];
    if (!before) return;
    setCart(before);
    setHistory(history.slice(0, -1));
    setLast('undo');
  }

  return (
    <MiniPlayground
      title="Klappt „Rückgängig“?"
      task="Erhöhe die Menge dreimal und tippe auf „Rückgängig“. Wechsle dann die Variante."
      onReset={() => reset('mutate')}
      controls={
        <Segmented
          label="Das Objekt in der kopierten Liste wird"
          value={variant}
          onChange={reset}
          options={[
            { value: 'mutate', label: 'geändert' },
            { value: 'copy', label: 'kopiert' },
          ]}
        />
      }
      result={
        last === 'start' ? (
          <>Vor jeder Änderung merkt sich die Komponente den alten Warenkorb.</>
        ) : variant === 'mutate' ? (
          last === 'add' ? (
            <>Die Anzeige stimmt. Aber alle Stände teilen sich ein Objekt, auch die alten haben jetzt die neue Menge.</>
          ) : (
            <>Der alte Warenkorb ist wieder im State, aber seine Menge wurde längst mitgeändert.</>
          )
        ) : last === 'add' ? (
          <>Jeder Stand hat sein eigenes Objekt und behält seine Menge.</>
        ) : (
          <>Die vorige Menge ist wieder da.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={UNDO_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="roa-card">
        <p className="roa-shown">
          <span>{item.name}, Menge</span> <output>{item.quantity}</output>
        </p>
        <div className="roa-grid">
          <button type="button" className="roa-btn" onClick={handleAddOne}>
            Menge +1
          </button>
          <button type="button" className="roa-btn" disabled={history.length === 0} onClick={handleUndo}>
            Rückgängig
          </button>
        </div>
      </div>
      <Facts items={[{ label: 'Mengen in den alten Ständen', value: history.length ? history.map((c) => c[0]!.quantity).join(', ') : 'noch keine' }]} />
    </MiniPlayground>
  );
}
