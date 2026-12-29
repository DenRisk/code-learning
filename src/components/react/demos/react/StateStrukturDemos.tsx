'use client';

import { useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-state-struktur.css';

// Vier kleine Demos zur Lektion „State gut strukturieren“. Alle Werte stammen aus echtem React-State.

const euro = (cents: number) => `${(cents / 100).toFixed(2)} €`;

/* ---------- 1. Gespeicherte und berechnete Summe ---------- */

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

const START_CART: CartItem[] = [
  { id: 1, name: 'Keyboard', price: 4999, quantity: 1 },
  { id: 2, name: 'Mouse', price: 1999, quantity: 1 },
];
const sumOf = (items: CartItem[]) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);

const TOTAL_CODE = `const [items, setItems] = useState(startItems);
const [total, setTotal] = useState(6998);

function handleAdd(item: CartItem) {
  setItems(changeQuantity(items, item.id, 1));
  setTotal(total + item.price);
}

function handleRemove(item: CartItem) {
  setItems(changeQuantity(items, item.id, -1));
  // Fehler: setTotal wurde vergessen
}

// Beim Rendern berechnet, kein State:
const computed = items.reduce(
  (sum, item) => sum + item.price * item.quantity, 0
);`;

export function SummeDemo() {
  const [items, setItems] = useState(START_CART);
  const [total, setTotal] = useState(() => sumOf(START_CART));
  const computed = sumOf(items);

  const change = (id: number, by: number) => setItems(items.map((item) => (item.id === id ? { ...item, quantity: item.quantity + by } : item)));

  return (
    <MiniPlayground
      title="Zwei Summen, ein Warenkorb"
      task="Erhöhe eine Menge. Verringere sie dann wieder und vergleiche die Summen."
      onReset={() => {
        setItems(START_CART);
        setTotal(sumOf(START_CART));
      }}
      result={
        total === computed ? (
          <>Beide Summen stimmen überein.</>
        ) : (
          <>
            Der Handler für „−“ hat <code>setTotal</code> vergessen. Die gespeicherte Summe liegt um <strong>{euro(Math.abs(total - computed))}</strong> daneben.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={TOTAL_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ul className="rss-list">
        {items.map((item) => (
          <li key={item.id} className="rss-row">
            <span className="rss-grow">
              <strong>{item.name}</strong> <span className="rss-soft">{euro(item.price)}</span>
            </span>
            <button type="button" className="rss-btn rss-btn--round" aria-label={`${item.name}: Menge −1`} disabled={item.quantity === 0} onClick={() => change(item.id, -1)}>
              −
            </button>
            <output className="rss-qty" aria-label={`Menge ${item.name}`}>
              {item.quantity}
            </output>
            <button
              type="button"
              className="rss-btn rss-btn--round"
              aria-label={`${item.name}: Menge +1`}
              onClick={() => {
                change(item.id, 1);
                setTotal(total + item.price);
              }}
            >
              +
            </button>
          </li>
        ))}
      </ul>
      <Facts
        items={[
          { label: 'Summe im State gespeichert', value: euro(total), tone: total === computed ? undefined : 'bad' },
          { label: 'Summe beim Rendern berechnet', value: euro(computed), tone: 'good' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Auswahl: Objekt oder ID ---------- */

interface Product {
  id: number;
  name: string;
  price: number;
}

const START_PRODUCTS: Product[] = [
  { id: 1, name: 'Keyboard', price: 4999 },
  { id: 2, name: 'Mouse', price: 1999 },
];

const SELECT_CODE = `const [products, setProducts] = useState(startProducts);

// links: das ganze Objekt
const [selected, setSelected] =
  useState<Product | null>(null);

// rechts: nur die ID
const [selectedId, setSelectedId] =
  useState<number | null>(null);
const current = products.find((p) => p.id === selectedId);`;

export function AuswahlDemo() {
  const [products, setProducts] = useState(START_PRODUCTS);
  const [selected, setSelected] = useState<Product>(START_PRODUCTS[0]);
  const [selectedId, setSelectedId] = useState(1);
  const current = products.find((p) => p.id === selectedId) ?? products[0];
  const stale = selected.price !== current.price;

  return (
    <MiniPlayground
      title="Objekt oder ID merken?"
      task="Senke den Preis des gewählten Produkts. Welche Auswahl zeigt den neuen Preis?"
      onReset={() => {
        setProducts(START_PRODUCTS);
        setSelected(START_PRODUCTS[0]);
        setSelectedId(1);
      }}
      result={
        stale ? (
          <>
            In der Liste steht ein neues Objekt mit <strong>{euro(current.price)}</strong>. Links hält der State noch das alte.
          </>
        ) : (
          <>Beide Seiten zeigen denselben Preis wie die Liste.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SELECT_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rss-pair" role="group" aria-label="Produkt wählen">
        {products.map((p) => (
          <button
            key={p.id}
            type="button"
            className="rss-btn rss-pick"
            aria-pressed={p.id === selectedId}
            onClick={() => {
              setSelected(p);
              setSelectedId(p.id);
            }}
          >
            {p.name}
            <span>{euro(p.price)}</span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="rss-btn"
        disabled={current.price <= 500}
        onClick={() => setProducts(products.map((p) => (p.id === selectedId ? { ...p, price: p.price - 500 } : p)))}
      >
        {current.name} um 5 € senken
      </button>
      <div className="rss-pair">
        <div className="rss-card">
          <p className="rss-name">Objekt im State</p>
          <p>{selected.name}</p>
          <p className="rss-price" data-stale={stale}>
            {euro(selected.price)}
          </p>
          <p className="rss-soft">{stale ? '✗ veraltet' : '✓ aktuell'}</p>
        </div>
        <div className="rss-card">
          <p className="rss-name">ID im State</p>
          <p>{current.name}</p>
          <p className="rss-price">{euro(current.price)}</p>
          <p className="rss-soft">✓ aktuell</p>
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Drei Booleans oder ein Status ---------- */

type Status = 'editing' | 'sending' | 'sent' | 'error';

const STATUS_CODE = `// drei Booleans: 8 Kombinationen
{isSending && <p>Wird gesendet …</p>}
{isSent && <p>Danke für deine Bestellung!</p>}
{hasError && <p>Das hat nicht geklappt.</p>}

// ein Status: 4 Werte
const isSending = status === 'sending';
const isSent = status === 'sent';
const hasError = status === 'error';`;

export function StatusDemo() {
  const [model, setModel] = useState<'flags' | 'status'>('flags');
  const [flags, setFlags] = useState({ isSending: false, isSent: false, hasError: false });
  const [status, setStatus] = useState<Status>('editing');

  const shown = model === 'flags' ? flags : { isSending: status === 'sending', isSent: status === 'sent', hasError: status === 'error' };
  const active = [shown.isSending, shown.isSent, shown.hasError].filter(Boolean).length;

  return (
    <MiniPlayground
      title="Unmögliche Zustände"
      task="Schalte zwei Booleans gleichzeitig ein. Wechsle dann zum Status."
      onReset={() => {
        setModel('flags');
        setFlags({ isSending: false, isSent: false, hasError: false });
        setStatus('editing');
      }}
      controls={
        <>
          <Segmented
            label="State der Bestellung"
            value={model}
            onChange={setModel}
            options={[
              { value: 'flags', label: '3 Booleans' },
              { value: 'status', label: '1 Status' },
            ]}
          />
          {model === 'status' && (
            <Segmented
              label="status"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'editing', label: 'editing' },
                { value: 'sending', label: 'sending' },
                { value: 'sent', label: 'sent' },
                { value: 'error', label: 'error' },
              ]}
            />
          )}
        </>
      }
      result={
        model === 'status' ? (
          <>
            <code>status</code> hat immer genau einen Wert. Zwei Meldungen zugleich kann es nicht geben.
          </>
        ) : active > 1 ? (
          <>
            <strong>Unmöglicher Zustand:</strong> {active} Meldungen widersprechen sich, und nichts im Code verbietet das.
          </>
        ) : (
          <>Diese Kombination ergibt Sinn. Das gilt nur für 4 von 8.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={STATUS_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      {model === 'flags' && (
        <div className="rss-flags" role="group" aria-label="Booleans umschalten">
          {(['isSending', 'isSent', 'hasError'] as const).map((name) => (
            <button key={name} type="button" className="rss-btn rss-pick" aria-pressed={flags[name]} onClick={() => setFlags({ ...flags, [name]: !flags[name] })}>
              {name}
              <span>{String(flags[name])}</span>
            </button>
          ))}
        </div>
      )}
      <div className="rss-card rss-order">
        <p className="rss-name">Bestellung</p>
        {shown.isSending && <p>Wird gesendet …</p>}
        {shown.isSent && <p>Danke für deine Bestellung!</p>}
        {shown.hasError && <p>Das hat nicht geklappt.</p>}
        {active === 0 && <p>Noch nicht abgeschickt.</p>}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 4. State nach oben heben ---------- */

interface FilterProps {
  inStockOnly: boolean;
  onChange: (value: boolean) => void;
  /** Zeile, die zeigt, woher der Wert kommt */
  source: ReactNode;
}

const STOCK = [
  { id: 1, name: 'Keyboard', inStock: true },
  { id: 2, name: 'Mouse', inStock: false },
  { id: 3, name: 'Webcam', inStock: true },
];

function StockFilter({ inStockOnly, onChange, source }: FilterProps) {
  return (
    <div className="rss-card">
      <p className="rss-name">StockFilter</p>
      <p className="rss-source">{source}</p>
      <label className="rss-check">
        <input type="checkbox" checked={inStockOnly} onChange={(e) => onChange(e.target.checked)} />
        Nur lieferbare
      </label>
    </div>
  );
}

function ProductList({ inStockOnly, onChange, source }: FilterProps) {
  const visible = STOCK.filter((p) => !inStockOnly || p.inStock);
  return (
    <div className="rss-card">
      <p className="rss-name">ProductList</p>
      <p className="rss-source">{source}</p>
      <p className="rss-products">{visible.map((p) => p.name).join(', ')}</p>
      <button type="button" className="rss-btn" onClick={() => onChange(!inStockOnly)}>
        {inStockOnly ? 'Alle zeigen' : 'Ausverkaufte ausblenden'}
      </button>
    </div>
  );
}

function OwnStockFilter() {
  const [inStockOnly, setInStockOnly] = useState(false);
  return <StockFilter inStockOnly={inStockOnly} onChange={setInStockOnly} source={<>State: {String(inStockOnly)}</>} />;
}

function OwnProductList() {
  const [inStockOnly, setInStockOnly] = useState(false);
  return <ProductList inStockOnly={inStockOnly} onChange={setInStockOnly} source={<>State: {String(inStockOnly)}</>} />;
}

function ShopWithoutState() {
  return (
    <div className="rss-shop">
      <p className="rss-name">Shop</p>
      <p className="rss-source">kein State</p>
      <OwnStockFilter />
      <OwnProductList />
    </div>
  );
}

function ShopWithState() {
  const [inStockOnly, setInStockOnly] = useState(false);
  return (
    <div className="rss-shop">
      <p className="rss-name">Shop</p>
      <p className="rss-source">State: {String(inStockOnly)}</p>
      <StockFilter inStockOnly={inStockOnly} onChange={setInStockOnly} source={<>Prop: {String(inStockOnly)}</>} />
      <ProductList inStockOnly={inStockOnly} onChange={setInStockOnly} source={<>Prop: {String(inStockOnly)}</>} />
    </div>
  );
}

export function HebenDemo() {
  const [run, setRun] = useState(0);
  const [place, setPlace] = useState<'children' | 'parent'>('children');
  return (
    <MiniPlayground
      title="Wer besitzt inStockOnly?"
      task="Hake den Filter an und schau auf die Liste. Hebe den State dann in den Shop."
      onReset={() => {
        setRun(run + 1);
        setPlace('children');
      }}
      controls={
        <Segmented
          label="Der State liegt"
          value={place}
          onChange={setPlace}
          options={[
            { value: 'children', label: 'in den Kindern' },
            { value: 'parent', label: 'im Shop' },
          ]}
        />
      }
      result={
        place === 'children' ? (
          <>Zwei States für dieselbe Frage. Filter und Liste wissen nichts voneinander.</>
        ) : (
          <>Ein State, zwei Props. Egal wo du tippst, beide Kinder zeigen dasselbe.</>
        )
      }
    >
      {place === 'children' ? <ShopWithoutState key={`c${run}`} /> : <ShopWithState key={`p${run}`} />}
    </MiniPlayground>
  );
}
