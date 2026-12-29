'use client';

import { createContext, memo, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-zustand-redux-toolkit.css';

// Drei kleine Demos zur Lektion „Zustand und Redux Toolkit“. Der Store ist selbst gebaut und hängt mit
// useSyncExternalStore an echtem React. Alle Renders sind echt.

interface Item {
  id: number;
  name: string;
  quantity: number;
}
interface Shop {
  items: Item[];
  query: string;
}

const START: Shop = { items: [{ id: 1, name: 'Keyboard', quantity: 1 }], query: '' };

/* ---------- Der Mini-Store aus der Lektion ---------- */

function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    getState: () => state,
    getInitialState: () => initial,
    setState(change: Partial<T>) {
      state = { ...state, ...change };
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
type ShopStore = ReturnType<typeof createStore<Shop>>;

function useStore<U>(store: ShopStore, selector: (state: Shop) => U): U {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    // Für das HTML vom Server und die Hydration
    () => selector(store.getInitialState()),
  );
}

const addItem = (items: Item[]): Item[] => {
  const id = items.length + 1;
  return [...items, { id, name: `Produkt ${id}`, quantity: 1 }];
};
const addQuantity = (items: Item[]): Item[] => items.map((item) => (item.id === 1 ? { ...item, quantity: item.quantity + 1 } : item));

/* ---------- Zeilen mit Render-Zähler ---------- */

type Report = (id: string) => void;

/**
 * Zählt jeden Aufruf der Zeile. Beim Rendern in eine Ref zu schreiben ist nur für diese Anzeige in Ordnung.
 * Unter StrictMode in der Entwicklung zählen die doppelten Aufrufe mit.
 */
function Row({ id, name, note, onRendered, children }: { id: string; name: string; note: string; onRendered: Report; children?: ReactNode }) {
  const renders = useRef(0);
  renders.current += 1;
  // Läuft nur, wenn diese Zeile wirklich gerendert wurde, und meldet das dem Rahmen.
  useEffect(() => {
    onRendered(id);
  });
  return (
    <li className="rzr-row" data-id={id}>
      <div>
        <code>{name}</code> <span className="rzr-note">{note}</span>
        <p className="rzr-meta">
          Renders: {renders.current} <span className="rzr-new">neu</span>
        </p>
      </div>
      {children}
    </li>
  );
}

/** Merkt sich, welche Zeilen seit der letzten Aktion gerendert haben. Beide Funktionen bleiben gleich, damit memo greift. */
function useRenderLog<A extends string>() {
  const [action, setAction] = useState<A | null>(null);
  const [rendered, setRendered] = useState<string[]>([]);
  const [start] = useState(() => (next: A | null) => {
    setAction(next);
    setRendered([]);
  });
  const [report] = useState<Report>(() => (id: string) => {
    setRendered((prev) => (prev.includes(id) ? prev : [...prev, id]));
  });
  return { action, rendered, start, report };
}

/* ---------- 1. Context oder Store ---------- */

type Source = 'context' | 'store';
type ShopAction = 'search' | 'buy';

interface RowProps {
  onAction: (action: ShopAction) => void;
  onRendered: Report;
}

function SearchRow({ query, onQuery, onRendered }: { query: string; onQuery: (query: string) => void; onRendered: Report }) {
  return (
    <Row id="search" name="SearchInput" note="query" onRendered={onRendered}>
      <input className="rzr-input" type="text" aria-label="Suche" placeholder="Suche" autoComplete="off" maxLength={20} value={query} onChange={(e) => onQuery(e.target.value)} />
    </Row>
  );
}
function BadgeRow({ count, onRendered }: { count: number; onRendered: Report }) {
  return (
    <Row id="badge" name="CartBadge" note="items" onRendered={onRendered}>
      <output className="rzr-count">{count} Artikel</output>
    </Row>
  );
}
function BuyRow({ onBuy, onRendered }: { onBuy: () => void; onRendered: Report }) {
  return (
    <Row id="buy" name="BuyButton" note="ändert nur" onRendered={onRendered}>
      <button type="button" className="rzr-btn" onClick={onBuy}>
        Kaufen
      </button>
    </Row>
  );
}

const ShopContext = createContext<{ shop: Shop; setShop: (shop: Shop) => void } | null>(null);

function ContextProvider({ children }: { children: ReactNode }) {
  const [shop, setShop] = useState(START);
  return <ShopContext value={{ shop, setShop }}>{children}</ShopContext>;
}
function ContextSearch({ onAction, onRendered }: RowProps) {
  const { shop, setShop } = useContext(ShopContext)!;
  return (
    <SearchRow
      query={shop.query}
      onRendered={onRendered}
      onQuery={(query) => {
        onAction('search');
        setShop({ ...shop, query });
      }}
    />
  );
}
function ContextBadge({ onRendered }: { onRendered: Report }) {
  return <BadgeRow count={useContext(ShopContext)!.shop.items.length} onRendered={onRendered} />;
}
function ContextBuy({ onAction, onRendered }: RowProps) {
  const { shop, setShop } = useContext(ShopContext)!;
  return (
    <BuyRow
      onRendered={onRendered}
      onBuy={() => {
        onAction('buy');
        setShop({ ...shop, items: addItem(shop.items) });
      }}
    />
  );
}

function StoreSearch({ store, onAction, onRendered }: RowProps & { store: ShopStore }) {
  const query = useStore(store, (s) => s.query);
  return (
    <SearchRow
      query={query}
      onRendered={onRendered}
      onQuery={(next) => {
        onAction('search');
        store.setState({ query: next });
      }}
    />
  );
}
function StoreBadge({ store, onRendered }: { store: ShopStore; onRendered: Report }) {
  return <BadgeRow count={useStore(store, (s) => s.items.length)} onRendered={onRendered} />;
}
function StoreBuy({ store, onAction, onRendered }: RowProps & { store: ShopStore }) {
  return (
    <BuyRow
      onRendered={onRendered}
      onBuy={() => {
        onAction('buy');
        store.setState({ items: addItem(store.getState().items) });
      }}
    />
  );
}

// memo trennt den Baum vom Rahmen der Demo: Dessen Anzeige soll keine Renders im Baum auslösen.
const SourceStage = memo(function SourceStage({ source, onAction, onRendered }: RowProps & { source: Source }) {
  const [store] = useState(() => createStore(START));
  const props = { onAction, onRendered };
  if (source === 'context') {
    return (
      <ContextProvider>
        <ContextSearch {...props} />
        <ContextBadge onRendered={onRendered} />
        <ContextBuy {...props} />
      </ContextProvider>
    );
  }
  return (
    <>
      <StoreSearch store={store} {...props} />
      <StoreBadge store={store} onRendered={onRendered} />
      <StoreBuy store={store} {...props} />
    </>
  );
});

const SOURCE_NAMES: [string, string][] = [
  ['search', 'SearchInput'],
  ['badge', 'CartBadge'],
  ['buy', 'BuyButton'],
];

const SOURCE_CODE: Record<Source, string> = {
  context: `// jede der drei Komponenten
const { shop, setShop } = useContext(ShopContext);`,
  store: `// SearchInput
const query = useShop((s) => s.query);

// CartBadge
const count = useShop((s) => s.items.length);

// BuyButton liest nichts, ändert nur
shopStore.setState({ items: […] });`,
};

export function ContextOderStoreDemo() {
  const [run, setRun] = useState(0);
  const [source, setSource] = useState<Source>('context');
  const { action, rendered, start, report } = useRenderLog<ShopAction>();
  const names = SOURCE_NAMES.filter(([id]) => rendered.includes(id))
    .map(([, name]) => name)
    .join(', ');
  return (
    <MiniPlayground
      title="Wer rendert mit?"
      task="Tippe etwas in die Suche und dann auf „Kaufen“. Wechsle danach zum Store."
      onReset={() => {
        start(null);
        setSource('context');
        setRun(run + 1);
      }}
      controls={
        <Segmented
          label="items und query liegen in"
          value={source}
          onChange={(next) => {
            start(null);
            setSource(next);
          }}
          options={[
            { value: 'context', label: 'einem Context' },
            { value: 'store', label: 'einem Store' },
          ]}
        />
      }
      result={
        action === null ? (
          <>Beim Start rendern alle drei. Wer rendert nach der ersten Änderung?</>
        ) : (
          <>
            <strong>Neu: {names}.</strong>{' '}
            {source === 'context'
              ? 'Jeder Leser bekommt den ganzen Wert und rendert mit.'
              : action === 'search'
                ? 'Die Anzahl ist gleich geblieben, also bleibt CartBadge außen vor.'
                : 'Die Suche ist gleich geblieben, und BuyButton liest nichts.'}
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SOURCE_CODE[source]} label="Gekürzter Code der Variante" /> }]}
    >
      <ul className="rzr-rows" data-rendered={rendered.join(' ')} aria-label="Komponenten">
        <SourceStage key={`${run}-${source}`} source={source} onAction={start} onRendered={report} />
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Drei Selektoren für dieselbe Anzeige ---------- */

type SelectorAction = 'query' | 'quantity' | 'item';

function LengthReader({ store, onRendered }: { store: ShopStore; onRendered: Report }) {
  const count = useStore(store, (s) => s.items.length);
  return <SelectorRow id="length" selector="s => s.items.length" count={count} onRendered={onRendered} />;
}
function ItemsReader({ store, onRendered }: { store: ShopStore; onRendered: Report }) {
  const items = useStore(store, (s) => s.items);
  return <SelectorRow id="items" selector="s => s.items" count={items.length} onRendered={onRendered} />;
}
function AllReader({ store, onRendered }: { store: ShopStore; onRendered: Report }) {
  const state = useStore(store, (s) => s);
  return <SelectorRow id="all" selector="s => s" count={state.items.length} onRendered={onRendered} />;
}
function SelectorRow({ id, selector, count, onRendered }: { id: string; selector: string; count: number; onRendered: Report }) {
  return (
    <Row id={id} name={selector} note="" onRendered={onRendered}>
      <output className="rzr-count">{count} Artikel</output>
    </Row>
  );
}

const SelectorStage = memo(function SelectorStage({ store, onRendered }: { store: ShopStore; onRendered: Report }) {
  return (
    <>
      <LengthReader store={store} onRendered={onRendered} />
      <ItemsReader store={store} onRendered={onRendered} />
      <AllReader store={store} onRendered={onRendered} />
    </>
  );
});

const SELECTOR_ACTIONS: { id: SelectorAction; label: string; result: string; change: (state: Shop) => Partial<Shop> }[] = [
  {
    id: 'query',
    label: 'Suche ändern',
    result: 'Nur wer den ganzen State liest, rendert. An der Anzahl hat sich nichts geändert.',
    change: (s) => ({ query: `${s.query}k` }),
  },
  {
    id: 'quantity',
    label: 'Menge +1',
    result: 'Das Array ist neu, seine Länge nicht. Der schmalste Selektor merkt nichts davon.',
    change: (s) => ({ items: addQuantity(s.items) }),
  },
  {
    id: 'item',
    label: 'Artikel dazu',
    result: 'Die angezeigte Zahl ändert sich. Hier müssen alle drei rendern.',
    change: (s) => ({ items: addItem(s.items) }),
  },
];

export function SelektorDemo() {
  const [store, setStore] = useState(() => createStore(START));
  const [run, setRun] = useState(0);
  const { action, rendered, start, report } = useRenderLog<SelectorAction>();
  return (
    <MiniPlayground
      title="Drei Selektoren"
      task="Alle drei zeigen dieselbe Zahl. Welche rendern bei welcher Änderung?"
      onReset={() => {
        start(null);
        setStore(createStore(START));
        setRun(run + 1);
      }}
      controls={
        <div className="rzr-actions">
          {SELECTOR_ACTIONS.map(({ id, label, change }) => (
            <button
              key={id}
              type="button"
              className="rzr-btn"
              onClick={() => {
                start(id);
                store.setState(change(store.getState()));
              }}
            >
              {label}
            </button>
          ))}
        </div>
      }
      result={SELECTOR_ACTIONS.find(({ id }) => id === action)?.result ?? 'Beim Start rendern alle drei.'}
    >
      <ul className="rzr-rows" data-rendered={rendered.join(' ')} aria-label="Komponenten mit ihrem Selektor">
        <SelectorStage key={run} store={store} onRendered={report} />
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Der Weg einer Action ---------- */

type FlowAction = { type: 'cart/itemAdded'; payload: string } | { type: 'search/queryChanged'; payload: string };
interface FlowState {
  cart: string[];
  query: string;
}

// Derselbe Ablauf wie in Redux: alter State und Action hinein, neuer State heraus.
function flowReducer(state: FlowState, action: FlowAction): FlowState {
  switch (action.type) {
    case 'cart/itemAdded':
      return { ...state, cart: [...state.cart, action.payload] };
    case 'search/queryChanged':
      return { ...state, query: action.payload };
  }
}

const FLOW_START: FlowState = { cart: ['Keyboard'], query: '' };
const FLOW_ACTIONS: Record<FlowAction['type'], FlowAction> = {
  'cart/itemAdded': { type: 'cart/itemAdded', payload: 'Mouse' },
  'search/queryChanged': { type: 'search/queryChanged', payload: 'key' },
};
const FLOW_READERS: { name: string; selector: string; select: (state: FlowState) => string | number }[] = [
  { name: 'CartBadge', selector: 's.cart.length', select: (s) => s.cart.length },
  { name: 'SearchTitle', selector: 's.query', select: (s) => s.query },
];
const FLOW_STEPS = ['Action abschicken', 'Reducer rechnet', 'Store speichert', 'Selektoren prüfen'];

const text = (value: unknown) => (typeof value === 'string' ? `'${value}'` : String(value));
const stateText = (state: FlowState) => `cart:  [${state.cart.map(text).join(', ')}]\nquery: ${text(state.query)}`;

export function ActionWegDemo() {
  const [type, setType] = useState<FlowAction['type']>('cart/itemAdded');
  const [step, setStep] = useState(0);
  const action = FLOW_ACTIONS[type];
  const next = flowReducer(FLOW_START, action);
  const last = FLOW_STEPS.length - 1;
  const changed = FLOW_READERS.filter(({ select }) => !Object.is(select(FLOW_START), select(next))).map(({ name }) => name);

  return (
    <MiniPlayground
      title="Der Weg einer Action"
      task="Geh die vier Schritte durch. Nimm dann die andere Action."
      onReset={() => {
        setType('cart/itemAdded');
        setStep(0);
      }}
      controls={
        <Segmented
          label="Was ist passiert?"
          value={type}
          onChange={(value) => {
            setType(value);
            setStep(0);
          }}
          options={[
            { value: 'cart/itemAdded', label: 'Artikel gekauft' },
            { value: 'search/queryChanged', label: 'Suche getippt' },
          ]}
        />
      }
      result={
        step === 0 ? (
          <>Die Komponente ändert nichts selbst. Sie meldet nur, was passiert ist.</>
        ) : step === 1 ? (
          <>
            Der Reducer bekommt den alten State und die Action. Er gibt einen <strong>neuen</strong> State zurück.
          </>
        ) : step === 2 ? (
          <>Der Store merkt sich das Ergebnis und benachrichtigt alle, die ihn abonniert haben.</>
        ) : (
          <>
            Nur <strong>{changed.join(', ')}</strong> rendert neu, denn nur dort ist das Ergebnis des Selektors anders.
          </>
        )
      }
    >
      <div className="rzr-flow">
        <p className="rzr-step">
          <span>
            Schritt {step + 1} von {FLOW_STEPS.length}
          </span>
          <strong>{FLOW_STEPS[step]}</strong>
        </p>
        <div className="rzr-panel">
          {step === 0 && <pre>{`dispatch({\n  type: ${text(action.type)},\n  payload: ${text(action.payload)},\n})`}</pre>}
          {step === 1 && (
            <>
              <p>Vorher</p>
              <pre>{stateText(FLOW_START)}</pre>
              <p>Nachher</p>
              <pre>{stateText(next)}</pre>
            </>
          )}
          {step === 2 && (
            <>
              <p>State im Store</p>
              <pre>{stateText(next)}</pre>
            </>
          )}
          {step === 3 && (
            <ul>
              {FLOW_READERS.map(({ name, selector, select }) => (
                <li key={name}>
                  <strong>{name}</strong>
                  <code>
                    {selector}: {text(select(FLOW_START))} → {text(select(next))}
                  </code>
                  <span>{changed.includes(name) ? 'anders: rendert' : 'gleich: rendert nicht'}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rzr-nav">
          <button type="button" className="rzr-btn" aria-disabled={step === 0} onClick={() => setStep(Math.max(0, step - 1))}>
            Zurück
          </button>
          <button type="button" className="rzr-btn" aria-disabled={step === last} onClick={() => setStep(Math.min(last, step + 1))}>
            Weiter
          </button>
        </div>
      </div>
    </MiniPlayground>
  );
}
