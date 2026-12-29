'use client';

import { memo, useEffect, useReducer, useState, type Dispatch, type SetStateAction } from 'react';
import { flushSync } from 'react-dom';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-use-reducer.css';

// Drei kleine Demos zur Lektion „useReducer“. Alle Werte stammen aus echten React-Komponenten.

interface Item {
  id: number;
  name: string;
}
interface Cart {
  items: Item[];
  /** Zuletzt entfernter Artikel, den „zurückholen“ wieder einfügt */
  removed: Item | null;
}

const KEYBOARD: Item = { id: 1, name: 'Keyboard' };
const MOUSE: Item = { id: 2, name: 'Mouse' };

const names = (items: Item[]) => items.map((item) => item.name).join(', ');

interface ShopProps extends Cart {
  products: Item[];
  /** Inhalt als eigene Zeile zeigen. Entfällt, wenn ihn schon das Protokoll zeigt. */
  showCart?: boolean;
  onAdd: (item: Item) => void;
  onRemove: (item: Item) => void;
  onUndo: () => void;
}

/** Produktzeilen, Warenkorb und „zurückholen“. Die Knöpfe bleiben stehen, damit der Fokus nicht verloren geht. */
function Shop({ products, showCart = false, items, removed, onAdd, onRemove, onUndo }: ShopProps) {
  return (
    <div className="rred-card">
      {products.map((product) => {
        const inCart = items.some((item) => item.id === product.id);
        return (
          <div key={product.id} className="rred-row">
            <span>{product.name}</span>
            <button
              type="button"
              className="rred-btn"
              aria-label={`${product.name} ${inCart ? 'entfernen' : 'hinzufügen'}`}
              onClick={() => (inCart ? onRemove(product) : onAdd(product))}
            >
              {inCart ? 'Entfernen' : 'Hinzufügen'}
            </button>
          </div>
        );
      })}
      {showCart && (
        <p className="rred-shown">
          <span>Im Warenkorb</span> <output>{names(items) || 'leer'}</output>
        </p>
      )}
      <button
        type="button"
        className="rred-btn"
        aria-disabled={removed === null}
        onClick={() => {
          if (removed) onUndo();
        }}
      >
        {removed ? `${removed.name} zurückholen` : 'Nichts zurückzuholen'}
      </button>
    </div>
  );
}

/* ---------- 1. Ein vergessener Setter ---------- */

const SETTER_CODE = `const [items, setItems] = useState<Item[]>([mouse]);
const [removed, setRemoved] = useState<Item | null>(null);

function handleAdd(item: Item) {
  setItems([...items, item]);
  // setRemoved(null) fehlt
}
function handleRemove(item: Item) {
  setItems(items.filter((i) => i.id !== item.id));
  setRemoved(item);
}
function handleUndo() {
  if (!removed) return;
  setItems([...items, removed]);
  setRemoved(null);
}`;

type Step = 'start' | 'add' | 'remove' | 'undo';

export function VergessenerSetterDemo() {
  const [items, setItems] = useState<Item[]>([MOUSE]);
  const [removed, setRemoved] = useState<Item | null>(null);
  const [step, setStep] = useState<Step>('start');

  // Bewusst falsch: setRemoved(null) fehlt. Genau das zeigt die Demo.
  function handleAdd(item: Item) {
    setItems([...items, item]);
    setStep('add');
  }
  function handleRemove(item: Item) {
    setItems(items.filter((i) => i.id !== item.id));
    setRemoved(item);
    setStep('remove');
  }
  function handleUndo() {
    if (!removed) return;
    setItems([...items, removed]);
    setRemoved(null);
    setStep('undo');
  }

  return (
    <MiniPlayground
      title="Ein Setter zu wenig"
      task="Entferne „Mouse“, füge den Artikel wieder hinzu und tippe dann auf „Mouse zurückholen“."
      onReset={() => {
        setItems([MOUSE]);
        setRemoved(null);
        setStep('start');
      }}
      result={
        step === 'start' ? (
          <>Ein Artikel liegt im Warenkorb. Es gibt nichts zurückzuholen.</>
        ) : step === 'remove' ? (
          <>
            <code>handleRemove</code> ruft zwei Setter auf: Der Artikel ist weg, und du kannst ihn zurückholen.
          </>
        ) : step === 'add' ? (
          removed ? (
            <>
              Der Artikel ist wieder da, das Angebot zum Zurückholen aber auch noch. In <code>handleAdd</code> fehlt <code>setRemoved(null)</code>.
            </>
          ) : (
            <>Der Artikel liegt wieder im Warenkorb.</>
          )
        ) : items.length > 1 ? (
          <>
            Jetzt liegt der Artikel <strong>doppelt</strong> im Warenkorb. Der Fehler steckt in <code>handleAdd</code>, aufgefallen ist er erst hier.
          </>
        ) : (
          <>Zurückgeholt. Füge den Artikel beim nächsten Mal zuerst selbst wieder hinzu.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SETTER_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <Shop products={[MOUSE]} showCart items={items} removed={removed} onAdd={handleAdd} onRemove={handleRemove} onUndo={handleUndo} />
    </MiniPlayground>
  );
}

/* ---------- 2. Warenkorb mit Aktions-Protokoll ---------- */

type CartAction = { type: 'item_added'; item: Item } | { type: 'item_removed'; item: Item } | { type: 'removal_undone' };

function cartReducer(cart: Cart, action: CartAction): Cart {
  switch (action.type) {
    case 'item_added':
      return { items: [...cart.items, action.item], removed: null };
    case 'item_removed':
      return { items: cart.items.filter((i) => i.id !== action.item.id), removed: action.item };
    case 'removal_undone':
      if (!cart.removed) return cart;
      return { items: [...cart.items, cart.removed], removed: null };
    default:
      throw new Error('Unknown action: ' + JSON.stringify(action satisfies never));
  }
}

interface Entry {
  id: number;
  action: CartAction;
  before: Cart;
  after: Cart;
}
interface LogState {
  cart: Cart;
  log: Entry[];
}
const LOG_START: LogState = { cart: { items: [KEYBOARD], removed: null }, log: [] };

// Das Protokoll liegt mit im State. So bleibt der Reducer rein und stimmt auch, wenn StrictMode ihn doppelt aufruft.
function logReducer(state: LogState, action: CartAction | { type: 'demo_reset' }): LogState {
  if (action.type === 'demo_reset') return LOG_START;
  const after = cartReducer(state.cart, action);
  const id = (state.log.at(-1)?.id ?? 0) + 1;
  // Acht Einträge reichen für die Demo
  return { cart: after, log: [...state.log, { id, action, before: state.cart, after }].slice(-8) };
}

function actionText(action: CartAction) {
  return 'item' in action ? `${action.type} (${action.item.name})` : action.type;
}

function CartText({ cart }: { cart: Cart }) {
  return (
    <>
      <span>items: [{names(cart.items)}]</span>
      <span>removed: {cart.removed?.name ?? 'null'}</span>
    </>
  );
}

const ACTION_RESULT: Record<CartAction['type'], string> = {
  item_added: 'Ein Artikel kommt dazu, und removed ist danach null. Beides steht im Reducer.',
  item_removed: 'Eine Aktion ändert beide Felder: Der Artikel verlässt items und steht jetzt in removed.',
  removal_undone: 'Der Reducer holt den Artikel aus removed zurück in items.',
};

export function AktionsProtokollDemo() {
  const [{ cart, log }, dispatch] = useReducer(logReducer, LOG_START);
  const last = log.at(-1);
  return (
    <MiniPlayground
      title="Aktion, vorher, nachher"
      task="Füge Artikel hinzu, entferne sie und hole einen zurück. Vergleiche vorher und nachher."
      onReset={() => dispatch({ type: 'demo_reset' })}
      result={last ? ACTION_RESULT[last.action.type] : 'Noch keine Aktion. Der State ist der Startwert.'}
      details={[
        {
          label: 'Alle Aktionen',
          content:
            log.length === 0 ? (
              <p>Noch keine Aktion.</p>
            ) : (
              <ol className="rred-history" start={log[0]?.id}>
                {log.map((entry) => (
                  <li key={entry.id}>
                    <code>{actionText(entry.action)}</code>
                  </li>
                ))}
              </ol>
            ),
        },
      ]}
    >
      <Shop
        products={[KEYBOARD, MOUSE]}
        items={cart.items}
        removed={cart.removed}
        onAdd={(item) => dispatch({ type: 'item_added', item })}
        onRemove={(item) => dispatch({ type: 'item_removed', item })}
        onUndo={() => dispatch({ type: 'removal_undone' })}
      />
      <dl className="rred-log">
        <div>
          <dt>Aktion</dt>
          <dd>{last ? actionText(last.action) : 'noch keine'}</dd>
        </div>
        <div>
          <dt>Vorher</dt>
          <dd>
            <CartText cart={last?.before ?? cart} />
          </dd>
        </div>
        <div>
          <dt>Nachher</dt>
          <dd>
            <CartText cart={cart} />
          </dd>
        </div>
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 3. Reducer, der den alten State verändert ---------- */

type Variant = 'mutate' | 'copy';
interface AddAction {
  type: 'item_added';
  item: Item;
}

// Bewusst falsch: verändert den alten State und gibt dasselbe Objekt zurück. Genau das zeigt die Demo.
function mutatingReducer(cart: Cart, action: AddAction): Cart {
  cart.items.push(action.item);
  return cart;
}
function copyingReducer(cart: Cart, action: AddAction): Cart {
  return { ...cart, items: [...cart.items, action.item] };
}
const createCart = (): Cart => ({ items: [KEYBOARD], removed: null });

interface View {
  step: 'start' | 'dispatch' | 'other';
  inState: number;
  shown: number;
  /** Einträge, die vor dem letzten Schritt im State, aber nicht auf dem Bildschirm standen */
  hidden: number;
}
const VIEW_START: View = { step: 'start', inState: 1, shown: 1, hidden: 0 };

// memo verhindert, dass die Anzeige außen herum diese Komponente neu rendert.
const CartCard = memo(function CartCard({ variant, onView }: { variant: Variant; onView: Dispatch<SetStateAction<View>> }) {
  const [cart, dispatch] = useReducer(variant === 'mutate' ? mutatingReducer : copyingReducer, null, createCart);
  const [isGift, setIsGift] = useState(false);
  const shown = cart.items.length;

  // Nach jedem Render melden, was auf dem Bildschirm steht
  useEffect(() => {
    onView((v) => ({ ...v, inState: shown, shown }));
  });

  return (
    <div className="rred-card">
      <p className="rred-shown">
        <span>Warenkorb</span> <output>{shown === 1 ? '1 Artikel' : `${shown} Artikel`}</output>
      </p>
      <button
        type="button"
        className="rred-btn"
        onClick={() => {
          // Der Reducer läuft erst beim Rendern. flushSync zieht das vor, damit die Anzeige den veränderten State messen kann.
          flushSync(() => dispatch({ type: 'item_added', item: MOUSE }));
          onView((v) => ({ ...v, step: 'dispatch', inState: Math.max(v.inState, cart.items.length) }));
        }}
      >
        Mouse hinzufügen
      </button>
      <button
        type="button"
        className="rred-btn"
        onClick={() => {
          setIsGift(!isGift);
          onView((v) => ({ ...v, step: 'other', hidden: v.inState - v.shown }));
        }}
      >
        Geschenk: {isGift ? 'ja' : 'nein'}
      </button>
    </div>
  );
});

const MUTATE_CODE = `// verändert den alten State (falsch)
case 'item_added':
  cart.items.push(action.item);
  return cart;

// gibt einen neuen State zurück
case 'item_added':
  return {
    ...cart,
    items: [...cart.items, action.item],
  };`;

export function MutierenderReducerDemo() {
  const [run, setRun] = useState(0);
  const [variant, setVariant] = useState<Variant>('mutate');
  const [view, setView] = useState<View>(VIEW_START);
  const { step, inState, shown, hidden } = view;

  function reset(next: Variant) {
    setVariant(next);
    setRun(run + 1);
    setView(VIEW_START);
  }

  return (
    <MiniPlayground
      title="Warum passiert nichts?"
      task="Tippe auf „Mouse hinzufügen“ und danach auf „Geschenk“. Wechsle dann den Reducer."
      onReset={() => reset('mutate')}
      controls={
        <Segmented
          label="Der Reducer"
          value={variant}
          onChange={reset}
          options={[
            { value: 'mutate', label: 'ändert cart' },
            { value: 'copy', label: 'kopiert cart' },
          ]}
        />
      }
      result={
        step === 'start' ? (
          <>State und Anzeige stimmen überein.</>
        ) : step === 'dispatch' ? (
          variant === 'mutate' ? (
            <>Der State ist gewachsen, die Anzeige nicht. Der Reducer gibt dasselbe Objekt zurück, für React hat sich nichts geändert.</>
          ) : (
            <>Der Reducer gibt ein neues Objekt zurück. React zeigt den Artikel sofort.</>
          )
        ) : hidden > 0 ? (
          <>
            <code>setIsGift</code> hat einen Render ausgelöst. Erst jetzt erscheint, was schon im State stand.
          </>
        ) : (
          <>
            <code>setIsGift</code> hat einen Render ausgelöst. Am Warenkorb gab es nichts nachzuholen.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={MUTATE_CODE} label="Beide Reducer im Vergleich" /> }]}
    >
      <CartCard key={run} variant={variant} onView={setView} />
      <Facts
        items={[
          { label: 'Artikel im State', value: inState },
          { label: 'Auf dem Bildschirm', value: shown, tone: inState === shown ? undefined : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}
