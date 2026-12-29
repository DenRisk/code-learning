'use client';

import { useEffect, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-eigene-hooks.css';

// Drei kleine Demos zur Lektion „Regeln der Hooks und eigene Hooks“.
// Nummer 1 ist ein Modell (echtes React würde die Komponente abbrechen), 2 und 3 sind echtes React.

/* ---------- 1. Modell: Die Hook-Liste verrutscht ---------- */

type Placement = 'condition' | 'top';
type HookName = 'quantity' | 'message' | 'coupon';

const START_VALUES: Record<HookName, string> = { quantity: '1', message: "'Alles Gute'", coupon: "'SAVE10'" };

/** Welche useState-Aufrufe die Komponente in diesem Render macht, in ihrer Reihenfolge */
const callsOf = (placement: Placement, isGift: boolean): HookName[] =>
  placement === 'top' || isGift ? ['quantity', 'message', 'coupon'] : ['quantity', 'coupon'];

const LIST_CODE = `// In der Bedingung (falsch)
const [quantity] = useState(1);
if (isGift) {
  const [message] = useState('Alles Gute');
}
const [coupon] = useState('SAVE10');

// Oben (richtig)
const [quantity] = useState(1);
const [message] = useState('Alles Gute');
const [coupon] = useState('SAVE10');`;

export function HookListeDemo() {
  const [placement, setPlacement] = useState<Placement>('condition');
  const [isGift, setIsGift] = useState(false);

  const saved = callsOf(placement, false); // erster Render: isGift ist false
  const calls = callsOf(placement, isGift); // aktueller Render
  const rows = [0, 1, 2].map((i) => ({ saved: saved[i], call: calls[i] }));
  const broken = saved.length !== calls.length;

  return (
    <MiniPlayground
      title="Wenn ein Hook dazukommt"
      task="Vereinfachtes Modell: Schalte isGift ein und lies die Tabelle Zeile für Zeile."
      onReset={() => {
        setPlacement('condition');
        setIsGift(false);
      }}
      controls={
        <>
          <Segmented
            label="useState für message steht"
            value={placement}
            onChange={setPlacement}
            options={[
              { value: 'condition', label: 'in if (isGift)' },
              { value: 'top', label: 'immer oben' },
            ]}
          />
          <Toggle label="isGift im nächsten Render" checked={isGift} onChange={setIsGift} />
        </>
      }
      result={
        broken ? (
          <>
            <code>message</code> bekommt den Gutschein, für <code>coupon</code> fehlt ein Platz. Echtes React bricht hier mit einem Fehler ab.
          </>
        ) : placement === 'top' ? (
          <>Drei Aufrufe in jedem Render, jeder bekommt seinen eigenen Wert. {isGift ? 'isGift ändert daran nichts.' : 'Schalte jetzt isGift ein.'}</>
        ) : (
          <>Gleich viele Aufrufe wie im ersten Render. Noch passt alles.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LIST_CODE} label="Beide Fassungen" /> }]}
    >
      <table className="reh-table">
        <caption className="sr-only">Gespeicherte Plätze und die Aufrufe im nächsten Render</caption>
        <thead>
          <tr>
            <th scope="col">Platz</th>
            <th scope="col">Erster Render</th>
            <th scope="col">Nächster Render</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const wrong = row.call !== undefined && row.call !== row.saved;
            return (
              <tr key={i} data-wrong={wrong}>
                <th scope="row">{i + 1}</th>
                <td>
                  {row.saved ? (
                    <>
                      {row.saved}
                      <b>{START_VALUES[row.saved]}</b>
                    </>
                  ) : (
                    <span className="reh-empty">leer</span>
                  )}
                </td>
                <td>
                  {row.call ? (
                    <>
                      {row.call}
                      <b>
                        {wrong && '✗ '}
                        {row.saved ? START_VALUES[row.saved] : 'kein Platz'}
                      </b>
                    </>
                  ) : (
                    <span className="reh-empty">kein Aufruf</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </MiniPlayground>
  );
}

/* ---------- 2. Ein Hook teilt Logik, nicht State ---------- */

function useCartCount() {
  const [count, setCount] = useState(0);
  const add = () => setCount((prev) => prev + 1);
  return { count, add };
}

function HeaderView({ count }: { count: number }) {
  return (
    <p className="reh-line">
      <span>Kopfzeile: Warenkorb</span> <output>{count}</output>
    </p>
  );
}

function ProductView({ count, onAdd }: { count: number; onAdd: () => void }) {
  return (
    <div className="reh-line">
      <span>
        Produkt: im Warenkorb <output>{count}</output>
      </span>
      <button type="button" className="reh-btn" onClick={onAdd}>
        Keyboard +1
      </button>
    </div>
  );
}

// Variante 1: Beide Komponenten rufen den Hook selbst auf.
function OwnHeader() {
  const { count } = useCartCount();
  return <HeaderView count={count} />;
}
function OwnProduct({ onClicked }: { onClicked: () => void }) {
  const { count, add } = useCartCount();
  return (
    <ProductView
      count={count}
      onAdd={() => {
        add();
        onClicked();
      }}
    />
  );
}

// Variante 2: Die Elternkomponente ruft den Hook einmal auf und gibt den Wert weiter.
function SharedShop({ onClicked }: { onClicked: () => void }) {
  const { count, add } = useCartCount();
  return (
    <>
      <HeaderView count={count} />
      <ProductView
        count={count}
        onAdd={() => {
          add();
          onClicked();
        }}
      />
    </>
  );
}

type Owner = 'each' | 'parent';

const CART_CODE = `function useCartCount() {
  const [count, setCount] = useState(0);
  const add = () => setCount((prev) => prev + 1);
  return { count, add };
}

// In jeder Komponente: zwei States
function Header() {
  const { count } = useCartCount();
  return <p>Warenkorb {count}</p>;
}
function Product() {
  const { count, add } = useCartCount();
  return <button onClick={add}>{count}</button>;
}

// In der Elternkomponente: ein State
function Shop() {
  const { count, add } = useCartCount();
  return (
    <>
      <Header count={count} />
      <Product count={count} onAdd={add} />
    </>
  );
}`;

export function ZweiAufrufeDemo() {
  const [run, setRun] = useState(0);
  const [owner, setOwner] = useState<Owner>('each');
  const [clicked, setClicked] = useState(false);
  return (
    <MiniPlayground
      title="Ein Hook, zwei Aufrufe"
      task="Lege ein Keyboard in den Warenkorb und achte auf die Kopfzeile. Wechsle dann die Fassung."
      onReset={() => {
        setRun(run + 1);
        setOwner('each');
        setClicked(false);
      }}
      controls={
        <Segmented
          label="useCartCount() steht"
          value={owner}
          onChange={(next) => {
            setOwner(next);
            setClicked(false);
          }}
          options={[
            { value: 'each', label: 'in beiden' },
            { value: 'parent', label: 'nur in Shop' },
          ]}
        />
      }
      result={
        !clicked ? (
          <>{owner === 'each' ? 'Kopfzeile und Produkt rufen den Hook beide selbst auf.' : 'Die Elternkomponente Shop ruft den Hook auf und gibt den Wert als Prop weiter.'}</>
        ) : owner === 'each' ? (
          <>Die Kopfzeile bleibt bei 0. Zwei Aufrufe ergeben zwei getrennte States.</>
        ) : (
          <>Beide zeigen dieselbe Zahl. Ein Aufruf ergibt einen State.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CART_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="reh-card" key={`${run}-${owner}`}>
        {owner === 'each' ? (
          <>
            <OwnHeader />
            <OwnProduct onClicked={() => setClicked(true)} />
          </>
        ) : (
          <SharedShop onClicked={() => setClicked(true)} />
        )}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. useDebounce live ---------- */

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

const PRODUCTS = ['Keyboard', 'Mouse', 'Mousepad', 'Monitor', 'Headset', 'Webcam'];
type Delay = '300' | '1500';

function ProductSearch({ delay }: { delay: number }) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, delay);
  const isWaiting = query !== debounced;
  const hits = PRODUCTS.filter((name) => name.toLowerCase().includes(debounced.trim().toLowerCase()));
  return (
    <>
      <label className="reh-search">
        <span>Produkt suchen</span>
        <input type="text" value={query} maxLength={12} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <Facts
        items={[
          { label: <>Getippt (query)</>, value: query === '' ? 'leer' : `„${query}“` },
          { label: <>Verzögert (debounced)</>, value: debounced === '' ? 'leer' : `„${debounced}“`, tone: isWaiting ? undefined : 'good' },
        ]}
      />
      <ul className="reh-hits" aria-label="Treffer">
        {hits.map((name) => (
          <li key={name}>{name}</li>
        ))}
        {hits.length === 0 && <li className="reh-none">Kein Treffer</li>}
      </ul>
      <p className="reh-state">{isWaiting ? 'Timer läuft, die Liste wartet noch.' : 'Beide Werte sind gleich, die Liste ist aktuell.'}</p>
    </>
  );
}

const DEBOUNCE_CODE = `function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(
      () => setDebounced(value), delay
    );
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}

function ProductSearch({ delay }: { delay: number }) {
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, delay);
  const hits = search(products, debounced);
  // …
}`;

export function DebounceDemo() {
  const [run, setRun] = useState(0);
  const [delay, setDelay] = useState<Delay>('1500');
  return (
    <MiniPlayground
      title="Suche mit useDebounce"
      task="Tippe zügig „mou“ und warte dann. Wann ändert sich die Liste?"
      onReset={() => {
        setRun(run + 1);
        setDelay('1500');
      }}
      controls={
        <Segmented
          label="Wartezeit"
          value={delay}
          onChange={setDelay}
          options={[
            { value: '1500', label: '1500 ms' },
            { value: '300', label: '300 ms' },
          ]}
        />
      }
      result={<>Jeder Buchstabe startet den Timer neu. Erst nach der Pause übernimmt der Hook den Wert.</>}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={DEBOUNCE_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ProductSearch key={run} delay={Number(delay)} />
    </MiniPlayground>
  );
}
