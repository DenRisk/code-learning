'use client';

import { createContext, memo, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-render-commit.css';

// Zwei kleine Demos zur Lektion „Render und Commit“. Alle Zahlen kommen aus echten Renders.

/**
 * Zählt jeden Aufruf der Komponente. Beim Rendern in ein Ref zu schreiben ist nur für diese Anzeige in Ordnung.
 * Unter StrictMode in der Entwicklung zählen die doppelten Aufrufe mit.
 */
function useRenderCount() {
  const count = useRef(0);
  count.current += 1;
  return count.current;
}

/* ---------- 1. Wer rendert neu? ---------- */

type NodeId = 'CurrencyProvider' | 'Shop' | 'Header' | 'Cart' | 'CartItem';
type Source = 'start' | 'CurrencyProvider' | 'Shop' | 'Cart';
interface TreeProps {
  onSource: (source: Source) => void;
  onRendered: (id: NodeId) => void;
}

const Currency = createContext('EUR');

function Row({ id, level, onRendered, children }: { id: NodeId; level: number; onRendered: (id: NodeId) => void; children?: ReactNode }) {
  const renders = useRenderCount();
  // Läuft nur, wenn diese Komponente wirklich gerendert wurde, und meldet das dem Rahmen.
  useEffect(() => {
    onRendered(id);
  });
  return (
    <li className="rrc-row" data-id={id} data-level={level}>
      <div>
        <code>{id}</code>
        <p className="rrc-meta">
          Renders: {renders} <span className="rrc-new">neu</span>
        </p>
      </div>
      {children}
    </li>
  );
}

function CurrencyProvider({ onSource, onRendered, children }: TreeProps & { children: ReactNode }) {
  const [currency, setCurrency] = useState('EUR');
  return (
    <Currency value={currency}>
      <Row id="CurrencyProvider" level={0} onRendered={onRendered}>
        <button
          type="button"
          className="rrc-btn"
          onClick={() => {
            onSource('CurrencyProvider');
            setCurrency(currency === 'EUR' ? 'USD' : 'EUR');
          }}
        >
          Währung: {currency}
        </button>
      </Row>
      {children}
    </Currency>
  );
}

function Shop({ onSource, onRendered }: TreeProps) {
  const [sale, setSale] = useState(false);
  return (
    <>
      <Row id="Shop" level={1} onRendered={onRendered}>
        <button
          type="button"
          className="rrc-btn"
          onClick={() => {
            onSource('Shop');
            setSale(!sale);
          }}
        >
          Rabatt: {sale ? 'an' : 'aus'}
        </button>
      </Row>
      <Header onRendered={onRendered} />
      <Cart onSource={onSource} onRendered={onRendered} />
    </>
  );
}

function Header({ onRendered }: Pick<TreeProps, 'onRendered'>) {
  return <Row id="Header" level={2} onRendered={onRendered} />;
}

function Cart({ onSource, onRendered }: TreeProps) {
  const [quantity, setQuantity] = useState(1);
  return (
    <>
      <Row id="Cart" level={2} onRendered={onRendered}>
        <button
          type="button"
          className="rrc-btn"
          onClick={() => {
            onSource('Cart');
            setQuantity(quantity + 1);
          }}
        >
          Menge: {quantity}
        </button>
      </Row>
      <CartItem onRendered={onRendered} />
    </>
  );
}

function CartItem({ onRendered }: Pick<TreeProps, 'onRendered'>) {
  const currency = useContext(Currency);
  return (
    <Row id="CartItem" level={3} onRendered={onRendered}>
      <span className="rrc-value">liest {currency}</span>
    </Row>
  );
}

// memo trennt den Baum vom Rahmen der Demo: Dessen Anzeige soll keine Renders im Baum auslösen.
const Tree = memo(function Tree(props: TreeProps) {
  return (
    <CurrencyProvider {...props}>
      <Shop {...props} />
    </CurrencyProvider>
  );
});

const ORDER: NodeId[] = ['CurrencyProvider', 'Shop', 'Header', 'Cart', 'CartItem'];

const WHY: Record<Source, ReactNode> = {
  start: <>Das war der erste Render. Dabei ruft React jede Komponente auf.</>,
  CurrencyProvider: (
    <>
      Der Provider wegen seines States, <code>CartItem</code> wegen des Context. Die Komponenten dazwischen nicht.
    </>
  ),
  Shop: (
    <>
      <code>Shop</code> und alles darunter. Auch <code>Header</code>, für den sich nichts geändert hat.
    </>
  ),
  Cart: (
    <>
      <code>Cart</code> und sein Kind. <code>Shop</code> darüber und <code>Header</code> daneben nicht.
    </>
  ),
};

const TREE_CODE = `<CurrencyProvider>
  <Shop />
</CurrencyProvider>

function Shop() {
  const [sale, setSale] = useState(false);
  return <><Header /><Cart /></>;
}

function Cart() {
  const [quantity, setQuantity] = useState(1);
  return <CartItem />;
}

function CartItem() {
  const currency = useContext(Currency);
  return <p>{currency}</p>;
}`;

export function RenderBaumDemo() {
  const [run, setRun] = useState(0);
  const [source, setSource] = useState<Source>('start');
  const [rendered, setRendered] = useState<NodeId[]>([]);
  // Beide Funktionen bleiben gleich, damit memo greift.
  const [handleSource] = useState(() => (next: Source) => {
    setSource(next);
    setRendered([]);
  });
  const [handleRendered] = useState(() => (id: NodeId) => {
    setRendered((prev) => (prev.includes(id) ? prev : [...prev, id]));
  });
  return (
    <MiniPlayground
      title="Wer rendert neu?"
      task="Jeder Knopf ändert einen State. Sag vorher, welche Komponenten rendern."
      onReset={() => {
        handleSource('start');
        setRun(run + 1);
      }}
      result={
        <>
          <strong>Gerendert: {rendered.length === ORDER.length ? 'alle' : ORDER.filter((id) => rendered.includes(id)).join(', ')}.</strong> {WHY[source]}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={TREE_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ul className="rrc-tree" data-rendered={rendered.join(' ')} aria-label="Komponentenbaum">
        <Tree key={run} onSource={handleSource} onRendered={handleRendered} />
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Im Panel erzeugt oder als children ---------- */

type Variant = 'inside' | 'children';

function ProductList() {
  const renders = useRenderCount();
  return (
    <div className="rrc-inner">
      <code>ProductList</code>
      <p className="rrc-count">
        Renders: <output>{renders}</output>
      </p>
    </div>
  );
}

function Panel({ onToggle, children }: { onToggle: () => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const renders = useRenderCount();
  return (
    <div className="rrc-panel">
      <div className="rrc-panel-head">
        <div>
          <code>Panel</code>
          <p className="rrc-count">
            Renders: <output>{renders}</output>
          </p>
        </div>
        <button
          type="button"
          className="rrc-btn"
          onClick={() => {
            setOpen(!open);
            onToggle();
          }}
        >
          Filter: {open ? 'auf' : 'zu'}
        </button>
      </div>
      {children ?? <ProductList />}
    </div>
  );
}

// memo hält die Anzeige der Demo aus der Zählung heraus. Das Element <ProductList /> entsteht hier, außerhalb von Panel.
const PanelStage = memo(function PanelStage({ variant, onToggle }: { variant: Variant; onToggle: () => void }) {
  return variant === 'inside' ? (
    <Panel onToggle={onToggle} />
  ) : (
    <Panel onToggle={onToggle}>
      <ProductList />
    </Panel>
  );
});

const PANEL_CODE: Record<Variant, string> = {
  inside: `function Panel() {
  const [open, setOpen] = useState(false);
  return <div>… <ProductList /></div>;
}

<Panel />`,
  children: `function Panel({ children }) {
  const [open, setOpen] = useState(false);
  return <div>… {children}</div>;
}

<Panel><ProductList /></Panel>`,
};

export function ChildrenRenderDemo() {
  const [run, setRun] = useState(0);
  const [variant, setVariant] = useState<Variant>('inside');
  const [toggled, setToggled] = useState(false);
  const [handleToggle] = useState(() => () => setToggled(true));
  return (
    <MiniPlayground
      title="Rendert die Liste mit?"
      task="Tippe ein paar Mal auf „Filter“. Wechsle dann die Variante und vergleiche."
      onReset={() => {
        setRun(run + 1);
        setVariant('inside');
        setToggled(false);
      }}
      controls={
        <Segmented
          label="ProductList kommt"
          value={variant}
          onChange={(next) => {
            setVariant(next);
            setToggled(false);
          }}
          options={[
            { value: 'inside', label: 'aus Panel' },
            { value: 'children', label: 'als children' },
          ]}
        />
      }
      result={
        !toggled ? (
          <>Der Filter ist State in <code>Panel</code>. Welche Zahl steigt beim Klick?</>
        ) : variant === 'inside' ? (
          <>
            <strong>Beide rendern.</strong> <code>Panel</code> erzeugt bei jedem Render ein neues Element <code>{'<ProductList />'}</code>.
          </>
        ) : (
          <>
            <strong>Nur Panel rendert.</strong> In <code>children</code> steckt dasselbe Element wie vorher, also überspringt React die Liste.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PANEL_CODE[variant]} label="Gekürzter Code der Variante" /> }]}
    >
      <PanelStage key={`${run}-${variant}`} variant={variant} onToggle={handleToggle} />
    </MiniPlayground>
  );
}
