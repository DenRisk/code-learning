'use client';

import { memo, useEffect, useRef, useState, type ReactElement } from 'react';
// @ts-expect-error -- gehört zu React 19, die Typen lassen den Export absichtlich weg (nur für Compiler-Ausgabe gedacht)
import { c as _c } from 'react/compiler-runtime';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-react-compiler.css';

// Drei kleine Demos zur Lektion „React Compiler“. Der Compiler ist im Projekt nicht installiert.
// CartPageCompiled ist die echte Ausgabe von https://playground.react.dev (29.12.2026) zu CartPage,
// ergänzt nur um Typen. Beide Fassungen laufen hier mit echtem React.

interface Product {
  id: number;
  name: string;
  inStock: boolean;
}
interface PageProps {
  products: Product[];
  quantity: number;
}

const LISTS: Product[][] = [
  [
    { id: 1, name: 'Keyboard', inStock: true },
    { id: 2, name: 'Mouse', inStock: false },
  ],
  [
    { id: 3, name: 'Monitor', inStock: true },
    { id: 4, name: 'Webcam', inStock: false },
  ],
];

// Der Zähler wird beim Rendern erhöht. Das ist nur für diese Anzeige in Ordnung.
// ProductList ist in beiden Fassungen dieselbe Komponente, ohne memo.
function ProductList({ products }: { products: Product[] }) {
  const renders = useRef(0);
  renders.current += 1;
  return (
    <div className="rcp-child">
      <p className="rcp-name">
        <code>ProductList</code>
      </p>
      <p>{products.map((product) => product.name).join(', ')}</p>
      <p className="rcp-count">
        <span>Renders</span> <output>{renders.current}</output>
      </p>
    </div>
  );
}

function CartPage({ products, quantity }: PageProps) {
  const inStock = products.filter((p) => p.inStock);
  return (
    <section>
      <p>Quantity: {quantity}</p>
      <ProductList products={inStock} />
    </section>
  );
}

/* Anfang der Compiler-Ausgabe */
function CartPageCompiled(t0: PageProps) {
  const $ = _c(9);
  const { products, quantity } = t0;
  let t1;
  if ($[0] !== products) {
    t1 = products.filter(_temp);
    $[0] = products;
    $[1] = t1;
  } else {
    t1 = $[1];
  }
  const inStock = t1;
  let t2;
  if ($[2] !== quantity) {
    t2 = <p>Quantity: {quantity}</p>;
    $[2] = quantity;
    $[3] = t2;
  } else {
    t2 = $[3];
  }
  let t3;
  if ($[4] !== inStock) {
    t3 = <ProductList products={inStock} />;
    $[4] = inStock;
    $[5] = t3;
  } else {
    t3 = $[5];
  }
  let t4;
  if ($[6] !== t2 || $[7] !== t3) {
    t4 = (
      <section>
        {t2}
        {t3}
      </section>
    );
    $[6] = t2;
    $[7] = t3;
    $[8] = t4;
  } else {
    t4 = $[8];
  }
  return t4;
}
function _temp(p: Product) {
  return p.inStock;
}
/* Ende der Compiler-Ausgabe */

const SOURCE_CODE = `function CartPage({ products, quantity }) {
  const inStock = products.filter((p) => p.inStock);
  return (
    <section>
      <p>Quantity: {quantity}</p>
      <ProductList products={inStock} />
    </section>
  );
}`;

const OUTPUT_CODE = `// Ausgabe von playground.react.dev, 29.12.2026
import { c as _c } from "react/compiler-runtime";
function CartPage(t0) {
  const $ = _c(9);
  const { products, quantity } = t0;
  let t1;
  if ($[0] !== products) {
    t1 = products.filter(_temp);
    $[0] = products;
    $[1] = t1;
  } else {
    t1 = $[1];
  }
  const inStock = t1;
  let t2;
  if ($[2] !== quantity) {
    t2 = <p>Quantity: {quantity}</p>;
    $[2] = quantity;
    $[3] = t2;
  } else {
    t2 = $[3];
  }
  let t3;
  if ($[4] !== inStock) {
    t3 = <ProductList products={inStock} />;
    $[4] = inStock;
    $[5] = t3;
  } else {
    t3 = $[5];
  }
  let t4;
  if ($[6] !== t2 || $[7] !== t3) {
    t4 = (
      <section>
        {t2}
        {t3}
      </section>
    );
    $[6] = t2;
    $[7] = t3;
    $[8] = t4;
  } else {
    t4 = $[8];
  }
  return t4;
}
function _temp(p) {
  return p.inStock;
}`;

type Action = 'start' | 'quantity' | 'products' | 'nothing';

/* ---------- 1. Dieselbe Komponente ohne und mit Compiler ---------- */

export function OhneMitCompilerDemo() {
  const [run, setRun] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [list, setList] = useState(0);
  const [action, setAction] = useState<Action>('start');
  const products = LISTS[list];
  return (
    <MiniPlayground
      title="Ohne und mit Compiler"
      task="Ändere ein paar Mal die Menge und achte auf die beiden Zähler. Tausche dann die Produkte."
      onReset={() => {
        setRun(run + 1);
        setQuantity(1);
        setList(0);
        setAction('start');
      }}
      result={
        action === 'quantity' ? (
          <>
            Nur die Menge ist neu. Links rendert <code>ProductList</code> trotzdem mit, rechts nicht: Ihr JSX ist gleich geblieben.
          </>
        ) : action === 'products' ? (
          <>
            Jetzt hat sich <code>products</code> geändert. Beide Listen müssen rendern, auch die mit Compiler.
          </>
        ) : (
          <>
            Links und rechts steht dieselbe Komponente <code>CartPage</code>. Beide bekommen dieselben Props.
          </>
        )
      }
      details={[
        { label: 'Dein Code', content: <MiniCode lang="text" code={SOURCE_CODE} label="Quelltext von CartPage" /> },
        { label: 'Nach dem Compiler', content: <MiniCode lang="text" code={OUTPUT_CODE} label="Ausgabe des Compilers für CartPage" /> },
      ]}
    >
      <div className="rcp-buttons">
        <button
          type="button"
          className="rcp-btn"
          onClick={() => {
            setQuantity(quantity + 1);
            setAction('quantity');
          }}
        >
          Menge +1
        </button>
        <button
          type="button"
          className="rcp-btn"
          onClick={() => {
            setList(1 - list);
            setAction('products');
          }}
        >
          Produkte tauschen
        </button>
      </div>
      <div className="rcp-pair" key={run}>
        <div className="rcp-card">
          <p className="rcp-title">Ohne Compiler</p>
          <CartPage products={products} quantity={quantity} />
        </div>
        <div className="rcp-card">
          <p className="rcp-title">Mit Compiler</p>
          <CartPageCompiled products={products} quantity={quantity} />
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Was wird neu berechnet? ---------- */

const PARTS = ['filter(…)', '<p>…</p>', '<ProductList />', '<section>'];
type Fresh = boolean[];

// Zerlegt das JSX von CartPage in die vier Teile aus PARTS.
function partsOf(tree: ReactElement): unknown[] {
  const [text, list] = (tree.props as { children: ReactElement[] }).children;
  return [(list.props as { products: Product[] }).products, text, list, tree];
}

/**
 * Ruft CartPage auf und vergleicht das Ergebnis mit dem vorigen Render (Object.is).
 * Der direkte Aufruf statt <CartPage /> ist nur für diese Demo: So kommen wir an das JSX heran.
 */
const Trace = memo(function Trace({
  page,
  products,
  quantity,
  step,
  onTrace,
}: PageProps & { page: (props: PageProps) => ReactElement; step: number; onTrace: (fresh: Fresh) => void }) {
  const tree = page({ products, quantity });
  const last = useRef<{ step: number; parts: unknown[] } | null>(null);
  useEffect(() => {
    if (last.current?.step === step) return; // zweiter Lauf im StrictMode
    const parts = partsOf(tree);
    const before = last.current?.parts;
    onTrace(parts.map((part, i) => !before || !Object.is(part, before[i])));
    last.current = { step, parts };
  });
  return null;
});

const ALL_NEW: Fresh = [true, true, true, true];

function Mark({ fresh }: { fresh: boolean }) {
  return (
    <span className="rcp-mark" data-fresh={fresh}>
      {fresh ? 'neu' : 'gemerkt'}
    </span>
  );
}

export function NeuBerechnetDemo() {
  const [run, setRun] = useState(0);
  const [state, setState] = useState({ step: 0, quantity: 1, list: 0, action: 'start' as Action });
  const [plain, setPlain] = useState<Fresh>(ALL_NEW);
  const [compiled, setCompiled] = useState<Fresh>(ALL_NEW);
  const products = LISTS[state.list];
  const next = (change: Partial<typeof state>) => setState({ ...state, ...change, step: state.step + 1 });
  return (
    <MiniPlayground
      title="Was entsteht neu?"
      task="Löse einen Render aus. Die Tabelle vergleicht jeden Teil von CartPage mit dem Render davor."
      onReset={() => {
        setRun(run + 1);
        setState({ step: 0, quantity: 1, list: 0, action: 'start' });
        setPlain(ALL_NEW);
        setCompiled(ALL_NEW);
      }}
      result={
        state.action === 'start' ? (
          <>Erster Render: Es gibt noch nichts Gemerktes, also entsteht in beiden Fassungen alles neu.</>
        ) : state.action === 'quantity' ? (
          <>
            Die Menge ist neu, also auch ihr Absatz und die <code>section</code> darum. Der Rest hängt nicht an ihr.
          </>
        ) : state.action === 'products' ? (
          <>
            <code>products</code> ist neu. Damit entstehen auch die gefilterte Liste und alles, was sie benutzt. Der Absatz mit der Menge bleibt.
          </>
        ) : (
          <>Gleiche Props, neuer Aufruf: Mit Compiler gibt die Komponente genau dasselbe JSX zurück wie vorher.</>
        )
      }
      details={[{ label: 'Nach dem Compiler', content: <MiniCode lang="text" code={OUTPUT_CODE} label="Ausgabe des Compilers für CartPage" /> }]}
    >
      <div className="rcp-buttons" data-three>
        <button type="button" className="rcp-btn" onClick={() => next({ quantity: state.quantity + 1, action: 'quantity' })}>
          Menge +1
        </button>
        <button type="button" className="rcp-btn" onClick={() => next({ list: 1 - state.list, action: 'products' })}>
          Produkte tauschen
        </button>
        <button type="button" className="rcp-btn" onClick={() => next({ action: 'nothing' })}>
          Gleiche Props
        </button>
      </div>
      <table className="rcp-table">
        <thead>
          <tr>
            <th scope="col">Teil</th>
            <th scope="col">Ohne Compiler</th>
            <th scope="col">Mit Compiler</th>
          </tr>
        </thead>
        <tbody>
          {PARTS.map((part, i) => (
            <tr key={part}>
              <th scope="row">
                <code>{part}</code>
              </th>
              <td>
                <Mark fresh={plain[i]} />
              </td>
              <td>
                <Mark fresh={compiled[i]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Trace key={`p${run}`} page={CartPage} products={products} quantity={state.quantity} step={state.step} onTrace={setPlain} />
      <Trace key={`c${run}`} page={CartPageCompiled} products={products} quantity={state.quantity} step={state.step} onTrace={setCompiled} />
    </MiniPlayground>
  );
}

/* ---------- 3. Optimiert oder ausgelassen? ---------- */

type Guess = 'yes' | 'no';
type CaseId = '1' | '2' | '3' | '4';

// Alle vier Ergebnisse stammen aus dem Playground (29.12.2026). Meldungen gekürzt.
const CASES: Record<CaseId, { code: string; answer: Guess; why: ReactElement }> = {
  '1': {
    code: `function Names({ products }) {
  const names = [];
  for (const p of products) {
    names.push(p.name);
  }
  return <p>{names.join(', ')}</p>;
}`,
    answer: 'yes',
    why: (
      <>
        Das Array <code>names</code> entsteht im selben Render. Es zu verändern ist erlaubt.
      </>
    ),
  },
  '2': {
    code: `function PriceTag({ product }) {
  product.price /= 100;
  return <p>{product.price} €</p>;
}`,
    answer: 'no',
    why: (
      <>
        Eine Prop wird verändert. Meldung: <code lang="en">This value cannot be modified</code>
      </>
    ),
  },
  '3': {
    code: `function RenderCount() {
  const renders = useRef(0);
  renders.current += 1;
  return <p>{renders.current}</p>;
}`,
    answer: 'no',
    why: (
      <>
        Eine Ref wird beim Rendern gelesen und geändert. Meldung: <code lang="en">Cannot access refs during render</code>
      </>
    ),
  },
  '4': {
    code: `function Cheapest({ items }) {
  items.sort(
    (a, b) => a.price - b.price
  );
  return <p>{items[0].name}</p>;
}`,
    answer: 'yes',
    why: (
      <>
        Vorsicht: <code>sort</code> verändert die Prop, das ist falsch. Der Compiler bemerkt es hier aber nicht und optimiert trotzdem.
      </>
    ),
  },
};

export function MachtErMitDemo() {
  const [id, setId] = useState<CaseId>('1');
  const [guesses, setGuesses] = useState<Partial<Record<CaseId, Guess>>>({});
  const current = CASES[id];
  const guess = guesses[id];
  const options: { value: Guess; label: string }[] = [
    { value: 'yes', label: 'Optimiert' },
    { value: 'no', label: 'Ausgelassen' },
  ];
  return (
    <MiniPlayground
      title="Macht der Compiler mit?"
      task="Rate bei jedem Beispiel: Optimiert der Compiler die Komponente, oder lässt er sie aus?"
      onReset={() => {
        setId('1');
        setGuesses({});
      }}
      controls={
        <Segmented
          label="Beispiel"
          value={id}
          onChange={setId}
          options={(['1', '2', '3', '4'] as const).map((value) => ({ value, label: value }))}
        />
      }
      result={
        guess ? (
          <>
            <strong>{guess === current.answer ? 'Richtig' : 'Nicht ganz'}: {current.answer === 'yes' ? 'optimiert' : 'ausgelassen'}.</strong> {current.why}
          </>
        ) : (
          <>Die Antworten stammen aus dem offiziellen Playground.</>
        )
      }
    >
      <MiniCode lang="text" code={current.code} label={`Beispiel ${id}`} />
      <div className="rcp-buttons">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="rcp-btn"
            aria-pressed={guess === o.value}
            onClick={() => setGuesses({ ...guesses, [id]: o.value })}
          >
            {o.label}
          </button>
        ))}
      </div>
    </MiniPlayground>
  );
}
