'use client';

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-was-ist-react.css';

// Drei kleine Demos zur Lektion „Was ist React?“. Alle zeigen echtes DOM:
// 1. dieselbe Änderung mit DOM-Befehlen und mit React, 2. Zustand wählen und die UI dazu sehen,
// 3. welche DOM-Knoten React bei einer Änderung anfasst (gemessen mit einem MutationObserver).

const FREE_SHIPPING_FROM = 3;

/** Der kleine Shop aus der Lektion: drei Stellen hängen an einer Zahl. */
function Shop({ count }: { count: number }) {
  return (
    <div className="rwas-shop" lang="en">
      <p className="rwas-head">
        Cart <b data-place="Badge">{count}</b>
      </p>
      <p className="rwas-line">
        <span data-place="Text">Items in cart: {count}</span>
        <span className="rwas-ship" data-place="Free shipping" hidden={count < FREE_SHIPPING_FROM}>
          Free shipping
        </span>
      </p>
    </div>
  );
}

const SHOP_CODE = `function Shop({ count }: { count: number }) {
  return (
    <>
      <header>Cart <b>{count}</b></header>
      <p>Items in cart: {count}</p>
      <p hidden={count < 3}>Free shipping</p>
    </>
  );
}`;

/* ---------- 1. DOM-Befehle und React nebeneinander ---------- */

const DOM_CODE = `function add() {
  count++;
  badge.textContent = String(count);
  items.textContent = \`Items in cart: \${count}\`;
  shipping.hidden = count < 3;
}

function remove() {
  count--;
  items.textContent = \`Items in cart: \${count}\`;
  shipping.hidden = count < 3;
  // Der Badge fehlt.
}`;

const REACT_CODE = `const [count, setCount] = useState(0);

const add = () => setCount(count + 1);
const remove = () => setCount(count - 1);`;

export function WasIstReactCompareDemo() {
  const badge = useRef<HTMLElement>(null);
  const items = useRef<HTMLSpanElement>(null);
  const shipping = useRef<HTMLSpanElement>(null);
  const [count, setCount] = useState(0);
  /** Was nach dem letzten Klick wirklich im Badge der DOM-Variante steht */
  const [shown, setShown] = useState(0);

  // Die obere Variante ändert React nach dem ersten Rendern nie wieder: Ihr JSX ist konstant.
  // Alle Änderungen kommen aus diesen DOM-Befehlen, wie in der Lektion.
  const run = (next: number, withBadge: boolean) => {
    if (!badge.current || !items.current || !shipping.current) return;
    if (withBadge) badge.current.textContent = String(next);
    items.current.textContent = `Items in cart: ${next}`;
    shipping.current.hidden = next < FREE_SHIPPING_FROM;
    setShown(Number(badge.current.textContent));
    setCount(next);
  };

  const wrong = shown !== count;
  let result: ReactNode = 'Leg ein paar Artikel in den Warenkorb.';
  if (wrong) {
    result = (
      <>
        Der obere Badge zeigt noch {shown}, im Warenkorb {count === 1 ? 'liegt' : 'liegen'} {count}. In <code>remove()</code> fehlt der Befehl
        für den Badge.
      </>
    );
  } else if (count > 0) {
    result = <>Alle Stellen zeigen {count}. Nimm jetzt einen Artikel heraus und vergleiche die Badges.</>;
  }

  return (
    <MiniPlayground
      title="Eine Änderung, drei Stellen"
      task="Leg Artikel hinein und nimm einen heraus. Beide Shops bekommen denselben Klick."
      onReset={() => run(0, true)}
      controls={
        <div className="rwas-row">
          <button type="button" className="btn btn-ghost rwas-btn" onClick={() => run(count + 1, true)}>
            Hinzufügen
          </button>
          <button
            type="button"
            className="btn btn-ghost rwas-btn"
            aria-disabled={count === 0}
            onClick={() => {
              if (count > 0) run(count - 1, false);
            }}
          >
            Entfernen
          </button>
        </div>
      }
      result={result}
      details={[
        { label: 'DOM-Befehle', content: <MiniCode lang="text" code={DOM_CODE} label="DOM-Befehle" /> },
        {
          label: 'React',
          content: (
            <>
              <MiniCode lang="text" code={REACT_CODE} label="Zustand ändern" />
              <MiniCode lang="text" code={SHOP_CODE} label="UI beschreiben" />
            </>
          ),
        },
      ]}
    >
      <div>
        <p className="rwas-cap">
          Mit DOM-Befehlen <span data-tone={wrong ? 'bad' : 'good'}>{wrong ? 'Badge veraltet' : 'stimmt'}</span>
        </p>
        <div className="rwas-shop" lang="en">
          <p className="rwas-head">
            Cart <b ref={badge}>0</b>
          </p>
          <p className="rwas-line">
            <span ref={items}>Items in cart: 0</span>
            <span ref={shipping} className="rwas-ship" hidden>
              Free shipping
            </span>
          </p>
        </div>
      </div>
      <div>
        <p className="rwas-cap">
          Mit React <span data-tone="good">stimmt</span>
        </p>
        <Shop count={count} />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Zustand wählen, UI ansehen ---------- */

type Status = 'empty' | 'filled' | 'sending' | 'ordered';

const STATUS_OPTIONS: { value: Status; label: string }[] = [
  { value: 'empty', label: 'empty' },
  { value: 'filled', label: 'filled' },
  { value: 'sending', label: 'sending' },
  { value: 'ordered', label: 'ordered' },
];

const STATUS_RESULT: Record<Status, ReactNode> = {
  empty: 'Leerer Warenkorb: Es gibt nur den Hinweis, keinen Bestellknopf.',
  filled: 'Gefüllt: Der Bestellknopf ist da und aktiv. Du kannst ihn auch antippen.',
  sending: 'Die Bestellung läuft: derselbe Knopf, aber gesperrt und mit anderem Text.',
  ordered: 'Bestellt: Der Knopf ist weg. Niemand musste ihn ausblenden.',
};

function Cart({ status, onOrder }: { status: Status; onOrder: () => void }) {
  if (status === 'empty') return <p>Your cart is empty.</p>;
  if (status === 'ordered') return <p>Thank you!</p>;
  return (
    <button type="button" className="btn btn-ghost rwas-btn" disabled={status === 'sending'} onClick={onOrder}>
      {status === 'sending' ? 'Sending …' : 'Order now'}
    </button>
  );
}

const CART_CODE = `function Cart({ status }: { status: Status }) {
  if (status === 'empty') return <p>Your cart is empty.</p>;
  if (status === 'ordered') return <p>Thank you!</p>;
  return (
    <button disabled={status === 'sending'}>
      {status === 'sending' ? 'Sending …' : 'Order now'}
    </button>
  );
}`;

export function WasIstReactStateDemo() {
  const [status, setStatus] = useState<Status>('empty');
  return (
    <MiniPlayground
      title="Zustand wählen, UI ansehen"
      task="Wähle die Zustände in beliebiger Reihenfolge."
      onReset={() => setStatus('empty')}
      controls={<Segmented label="status" value={status} options={STATUS_OPTIONS} onChange={setStatus} />}
      result={STATUS_RESULT[status]}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CART_CODE} label="Cart.tsx" /> }]}
    >
      <div>
        <p className="rwas-cap">Das zeigt der Browser</p>
        <div className="rwas-shop rwas-cart" lang="en">
          <Cart status={status} onOrder={() => setStatus('sending')} />
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Was ändert React im DOM? ---------- */

function describe(r: MutationRecord): string {
  const el = r.target instanceof Element ? r.target : r.target.parentElement;
  const place = el?.closest('[data-place]')?.getAttribute('data-place') ?? 'Shop';
  if (r.type === 'characterData') return `${place}: „${r.oldValue}“ wird „${r.target.textContent}“`;
  if (r.type === 'attributes') return `${place}: ${r.attributeName} ${el?.hasAttribute(r.attributeName ?? '') ? 'gesetzt' : 'entfernt'}`;
  return `${place}: Knoten ausgetauscht`;
}

export function WasIstReactCommitDemo() {
  const [count, setCount] = useState(1);
  const [renders, setRenders] = useState(0);
  const [last, setLast] = useState<'start' | 'add' | 'same'>('start');
  const [changes, setChanges] = useState<string[]>([]);
  const stage = useRef<HTMLDivElement>(null);
  const observer = useRef<MutationObserver | null>(null);

  useLayoutEffect(() => {
    if (!stage.current) return;
    const o = new MutationObserver(() => {});
    o.observe(stage.current, { subtree: true, childList: true, attributes: true, characterData: true, characterDataOldValue: true });
    observer.current = o;
    return () => o.disconnect();
  }, []);

  // Läuft direkt nach dem Commit: Genau diese DOM-Änderungen hat React gerade gemacht.
  useLayoutEffect(() => {
    if (observer.current) setChanges(observer.current.takeRecords().map(describe));
  }, [count, renders]);

  let result: ReactNode = 'Der Shop steht im DOM. Jetzt kommt deine Änderung.';
  if (last === 'add') {
    result = (
      <>
        React hat <code>Shop</code> neu aufgerufen und {changes.length} Stellen im DOM geändert. Alles andere blieb unverändert.
      </>
    );
  } else if (last === 'same') {
    result = (
      <>
        React hat <code>Shop</code> neu aufgerufen. Das Ergebnis war dasselbe, also blieb der DOM, wie es war.
      </>
    );
  }

  return (
    <MiniPlayground
      title="Was ändert React im DOM?"
      task="Leg zwei Artikel dazu. Render danach einmal ohne Änderung."
      onReset={() => {
        setCount(1);
        setRenders(0);
        setLast('start');
      }}
      controls={
        <div className="rwas-row">
          <button
            type="button"
            className="btn btn-ghost rwas-btn"
            onClick={() => {
              setCount(count + 1);
              setLast('add');
            }}
          >
            Artikel dazu
          </button>
          <button
            type="button"
            className="btn btn-ghost rwas-btn"
            onClick={() => {
              setRenders(renders + 1);
              setLast('same');
            }}
          >
            Nur rendern
          </button>
        </div>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SHOP_CODE} label="Shop.tsx" /> }]}
    >
      <div ref={stage}>
        <Shop count={count} />
      </div>
      <div className="rwas-log">
        <p className="rwas-cap">Änderungen im DOM (gemessen)</p>
        {last === 'start' || changes.length === 0 ? (
          <p>{last === 'start' ? 'noch keine' : 'keine'}</p>
        ) : (
          <ul>
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
      </div>
    </MiniPlayground>
  );
}
