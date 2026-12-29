'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-komponenten-props.css';

// Drei kleine Demos zur Lektion „Komponenten und Props“. Alles ist echtes React, kein Nachbau.

const euro = (cents: number) => `${(cents / 100).toFixed(2)} €`;

/* ---------- 1. Props ändern, Karte ändert sich ---------- */

interface CardProps {
  name: string;
  price: number;
  inStock: boolean;
  badge?: string | null;
}

function ProductCard({ name, price, inStock, badge = 'New' }: CardProps) {
  return (
    <article className="rkp-card" lang="en">
      <p className="rkp-card-head">
        <strong>{name}</strong>
        {badge && <span className="rkp-badge">{badge}</span>}
      </p>
      <p className="rkp-card-row">
        <span>{euro(price)}</span>
        <span className="rkp-stock">{inStock ? 'In stock' : 'Sold out'}</span>
      </p>
    </article>
  );
}

type Badge = 'fehlt' | 'null' | 'sale';
const BADGES = [
  { value: 'fehlt' as const, label: 'weglassen' },
  { value: 'null' as const, label: 'null' },
  { value: 'sale' as const, label: '"Sale"' },
];
const BADGE_RESULT: Record<Badge, ReactNode> = {
  fehlt: (
    <>
      <code>badge</code> fehlt. Der Standardwert <code>&apos;New&apos;</code> greift.
    </>
  ),
  null: (
    <>
      <code>null</code> ist ein übergebener Wert. Der Standard greift nicht, das Schild fehlt.
    </>
  ),
  sale: (
    <>
      <code>badge</code> ist übergeben. Der Standardwert wird nicht gebraucht.
    </>
  ),
};

const CARD_CODE = `function ProductCard({
  name, price, inStock, badge = 'New',
}: ProductCardProps) {
  return (
    <article>
      <strong>{name}</strong>
      {badge && <span>{badge}</span>}
      <p>
        <span>{(price / 100).toFixed(2)} €</span>
        <span>{inStock ? 'In stock' : 'Sold out'}</span>
      </p>
    </article>
  );
}`;

export function PropsCardDemo() {
  const [price, setPrice] = useState(4999);
  const [inStock, setInStock] = useState(true);
  const [badge, setBadge] = useState<Badge>('fehlt');
  // Beim Weglassen steht hier undefined: Für den Standardwert ist beides gleich.
  const badgeProp = badge === 'fehlt' ? undefined : badge === 'null' ? null : 'Sale';
  const call = [
    '<ProductCard name="Keyboard"',
    `  price={${price}}`,
    `  inStock={${inStock}}`,
    badge === 'fehlt' ? '' : badge === 'null' ? '  badge={null}' : '  badge="Sale"',
    '/>',
  ].filter(Boolean);

  return (
    <MiniPlayground
      title="Props rein, Karte raus"
      task="Ändere die Props. Was macht die Karte?"
      controls={
        <>
          <Slider label="price (in Cent)" value={price} min={999} max={9999} step={500} onChange={setPrice} />
          <Toggle label="inStock" checked={inStock} onChange={setInStock} />
          <Segmented label="badge" value={badge} options={BADGES} onChange={setBadge} />
        </>
      }
      result={BADGE_RESULT[badge]}
      details={[{ label: 'Code der Karte', content: <MiniCode lang="text" code={CARD_CODE} /> }]}
      onReset={() => {
        setPrice(4999);
        setInStock(true);
        setBadge('fehlt');
      }}
    >
      <pre className="rkp-call" tabIndex={0} role="group" aria-label="Aufruf der Komponente">
        <code>{call.join('\n')}</code>
      </pre>
      <ProductCard name="Keyboard" price={price} inStock={inStock} badge={badgeProp} />
    </MiniPlayground>
  );
}

/* ---------- 2. Daten nach unten, Änderung nach oben ---------- */

interface Product {
  id: number;
  name: string;
}
const products: Product[] = [
  { id: 1, name: 'Keyboard' },
  { id: 2, name: 'Mouse' },
];

function FlowCard({ product, quantity, onAdd }: { product: Product; quantity: number; onAdd: (id: number) => void }) {
  return (
    <div className="rkp-box rkp-child">
      <p className="rkp-tag">ProductCard</p>
      <p lang="en">
        <strong>{product.name}</strong>
      </p>
      <p className="rkp-prop">quantity: {quantity}</p>
      <button type="button" className="rkp-btn" lang="en" onClick={() => onAdd(product.id)}>
        Add<span className="sr-only"> {product.name}</span>
      </button>
    </div>
  );
}

const FLOW_CODE = `function Shop() {
  const [cart, setCart] = useState<number[]>([]);

  function handleAdd(id: number) {
    setCart([...cart, id]);
  }

  return products.map((p) => (
    <ProductCard
      key={p.id}
      product={p}
      quantity={cart.filter((id) => id === p.id).length}
      onAdd={handleAdd}
    />
  ));
}

function ProductCard({ product, quantity, onAdd }: Props) {
  return (
    <div>
      <strong>{product.name}</strong>
      <p>quantity: {quantity}</p>
      <button type="button" onClick={() => onAdd(product.id)}>
        Add
      </button>
    </div>
  );
}`;

export function DataFlowDemo() {
  const [cart, setCart] = useState<number[]>([]);
  const last = cart.at(-1);
  const count = (id: number) => cart.filter((x) => x === id).length;

  function handleAdd(id: number) {
    setCart([...cart, id]);
  }

  return (
    <MiniPlayground
      title="Nach unten und nach oben"
      task="Tippe in einer Karte auf „Add“. Wer ändert die Zahl?"
      result={
        last === undefined ? (
          <>
            Der Shop gibt jeder Karte ihre <code>quantity</code> und die Funktion <code>onAdd</code>.
          </>
        ) : (
          <>
            Die Karte ruft <code>onAdd({last})</code> auf. Der Shop ändert <code>cart</code> und gibt <code>{`quantity={${count(last)}}`}</code> wieder
            nach unten.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FLOW_CODE} /> }]}
      onReset={() => setCart([])}
    >
      <div className="rkp-box rkp-parent">
        <p className="rkp-tag">Shop</p>
        <p className="rkp-prop">cart: {cart.length} Artikel</p>
        <p className="rkp-dirs">
          <span>↓ product, quantity</span>
          <span>↑ onAdd(id)</span>
        </p>
        <div className="rkp-children">
          {products.map((p) => (
            <FlowCard key={p.id} product={p} quantity={count(p.id)} onAdd={handleAdd} />
          ))}
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Komponente in einer Komponente ---------- */

function GiftOption({ label }: { label: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <label className="rkp-check">
      <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

const NESTED_CODE = `function GiftOption() { /* Checkbox mit State */ }

function Cart() {
  const [quantity, setQuantity] = useState(1);

  // Falsch: neue Funktion bei jedem Render
  function InnerGiftOption() { /* dieselbe Checkbox */ }

  return (
    <>
      <InnerGiftOption />
      <GiftOption />
      <button onClick={() => setQuantity(quantity + 1)}>
        Menge erhöhen
      </button>
    </>
  );
}`;

function NestedCart({ onReset }: { onReset: () => void }) {
  const [quantity, setQuantity] = useState(1);

  // Absichtlich falsch, genau das zeigt die Demo: Bei jedem Render entsteht eine neue Komponente.
  function InnerGiftOption() {
    const [checked, setChecked] = useState(false);
    return (
      <label className="rkp-check">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        <span>Geschenk (innen definiert)</span>
      </label>
    );
  }

  return (
    <MiniPlayground
      title="Das Häkchen verschwindet"
      task="Setze beide Häkchen. Erhöhe danach die Menge."
      result={
        quantity === 1 ? (
          <>Beide Checkboxen haben denselben Code. Nur der Ort der Definition ist anders.</>
        ) : (
          <>
            Menge {quantity}: <code>Cart</code> hat neu gerendert. Innen beginnt die Checkbox wieder leer, außen behält sie ihren Zustand.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={NESTED_CODE} /> }]}
      onReset={onReset}
    >
      <div className="rkp-box rkp-parent">
        <p className="rkp-tag">Cart</p>
        <InnerGiftOption />
        <GiftOption label="Geschenk (außen definiert)" />
        <p className="rkp-qty">
          <span>Menge: {quantity}</span>
          <button type="button" className="rkp-btn" onClick={() => setQuantity(quantity + 1)}>
            Menge erhöhen
          </button>
        </p>
      </div>
    </MiniPlayground>
  );
}

export function NestedComponentDemo() {
  const [round, setRound] = useState(0);
  return <NestedCart key={round} onReset={() => setRound(round + 1)} />;
}
