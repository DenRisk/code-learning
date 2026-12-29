'use client';

import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-state-snapshot-batching.css';

// Vier kleine Demos zur Lektion „State als Snapshot und Batching“. Alle Handler laufen in echtem React.

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/* ---------- 1. Der Handler behält den Wert aus seinem Render ---------- */

const ORDER_CODE = `const [count, setCount] = useState(1);
const [ordered, setOrdered] =
  useState<number | null>(null);

async function handleOrder() {
  await wait(4000);
  setOrdered(count); // Wert vom Klick
}`;

function OrderSnapshot({ onReset }: { onReset: () => void }) {
  const [count, setCount] = useState(1);
  const [ordered, setOrdered] = useState<number | null>(null);
  const [waiting, setWaiting] = useState(false);

  async function handleOrder() {
    if (waiting) return;
    setWaiting(true);
    setOrdered(null);
    await wait(4000);
    setOrdered(count);
    setWaiting(false);
  }

  return (
    <MiniPlayground
      title="Bestellen und weiterklicken"
      task="Tippe auf „Bestellen“ und in den nächsten vier Sekunden ein paar Mal auf „+1“."
      onReset={onReset}
      result={
        waiting ? (
          <>Der Handler wartet vier Sekunden. Tippe jetzt auf „+1“.</>
        ) : ordered === null ? (
          <>Welche Menge wird bestellt: die vom Klick oder die aktuelle?</>
        ) : ordered === count ? (
          <>Der Handler hat {ordered} gelesen. Du hast die Menge nicht geändert, probiere es noch einmal.</>
        ) : (
          <>
            Der Handler hat <strong>{ordered}</strong> gelesen, obwohl die Anzeige schon <strong>{count}</strong> zeigt. Er gehört zum Render, in dem du „Bestellen“ getippt hast.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={ORDER_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rsb-card">
        <p className="rsb-shown">
          <span>Menge (aktueller State)</span> <output>{count}</output>
        </p>
        <div className="rsb-pair">
          <button type="button" className="rsb-btn" aria-label="Menge +1" onClick={() => setCount((c) => c + 1)}>
            +1
          </button>
          <button type="button" className="rsb-btn" aria-disabled={waiting} onClick={handleOrder}>
            {waiting ? 'Wartet …' : 'Bestellen'}
          </button>
        </div>
      </div>
      <Facts
        items={[
          {
            label: (
              <>
                <code>count</code> im Handler nach <code>await</code>
              </>
            ),
            value: ordered ?? '–',
          },
        ]}
      />
    </MiniPlayground>
  );
}

export function SnapshotDemo() {
  const [run, setRun] = useState(0);
  return <OrderSnapshot key={run} onReset={() => setRun(run + 1)} />;
}

/* ---------- 2. Warteschlange: ersetzen oder weiterrechnen ---------- */

type Op = 'plus' | 'updater' | 'ten';
const OPS: { value: Op; label: string }[] = [
  { value: 'plus', label: 'count + 1' },
  { value: 'updater', label: 'c => c + 1' },
  { value: 'ten', label: '10' },
];
const START_OPS: Op[] = ['plus', 'plus', 'plus'];

/** Rechnet die Warteschlange zur Erklärung nach. Die Anzeige oben kommt aus dem echten State. */
function explainQueue(count: number, ops: Op[]): string[] {
  let current = count;
  return ops.map((op) => {
    if (op === 'updater') {
      current += 1;
      return `${current - 1} + 1 = ${current}`;
    }
    current = op === 'ten' ? 10 : count + 1;
    return `ersetzt: ${current}`;
  });
}

export function WarteschlangeDemo() {
  const [count, setCount] = useState(0);
  const [ops, setOps] = useState<Op[]>(START_OPS);
  const [last, setLast] = useState<{ from: number; rows: string[] } | null>(null);

  function handleClick() {
    for (const op of ops) {
      if (op === 'plus') setCount(count + 1);
      else if (op === 'updater') setCount((c) => c + 1);
      else setCount(10);
    }
    setLast({ from: count, rows: explainQueue(count, ops) });
  }

  function handleChange(index: number, op: Op) {
    setOps(ops.map((old, i) => (i === index ? op : old)));
    setCount(0);
    setLast(null);
  }

  return (
    <MiniPlayground
      title="Drei Setter in einem Klick"
      task="Stelle den Handler zusammen, sage das Ergebnis voraus und tippe dann auf „Handler ausführen“."
      onReset={() => {
        setOps(START_OPS);
        setCount(0);
        setLast(null);
      }}
      result={
        last === null ? (
          <>
            Der Handler sieht <code>count</code> = 0. Welche Zahl steht danach da?
          </>
        ) : (
          <>
            Der Handler lief mit <code>count</code> = {last.from}. React arbeitet die Einträge der Reihe nach ab und zeigt <strong>{count}</strong>.
          </>
        )
      }
    >
      <div className="rsb-card">
        <p className="rsb-shown">
          <span>Artikel im Warenkorb</span> <output>{count}</output>
        </p>
        <ol className="rsb-queue">
          {ops.map((op, i) => (
            <li key={i}>
              <code aria-hidden="true">setCount(</code>
              <select className="rsb-select" aria-label={`${i + 1}. Aufruf: setCount mit`} value={op} onChange={(e) => handleChange(i, e.target.value as Op)}>
                {OPS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <code aria-hidden="true">)</code>
              <span className="rsb-step">{last ? last.rows[i] : '?'}</span>
            </li>
          ))}
        </ol>
        <button type="button" className="rsb-btn" onClick={handleClick}>
          Handler ausführen
        </button>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Batching: wie viele Renders? ---------- */

type Mode = 'direct' | 'await' | 'flush';
interface Snapshot {
  count: number;
  item: string;
}

interface CartProps {
  mode: Mode;
  onStart: () => void;
  onRender: (snapshot: Snapshot) => void;
}

// memo: Nur die eigenen Setter lösen hier einen Render aus, nicht das Protokoll außen herum.
const Cart = memo(function Cart({ mode, onStart, onRender }: CartProps) {
  const [count, setCount] = useState(1);
  const [item, setItem] = useState('Keyboard');

  // Meldet jeden Render, der wirklich angezeigt wurde. Zählt auch im StrictMode nur einmal pro Update.
  useEffect(() => {
    onRender({ count, item });
  });

  async function handleAdd() {
    const nextItem = item === 'Keyboard' ? 'Mouse' : 'Keyboard';
    onStart();
    if (mode === 'await') await wait(300);
    if (mode === 'flush') {
      flushSync(() => setCount(count + 1));
      flushSync(() => setItem(nextItem));
    } else {
      setCount(count + 1);
      setItem(nextItem);
    }
  }

  return (
    <div className="rsb-card">
      <p className="rsb-shown">
        <span>Zuletzt: {item}</span> <output>{count}</output>
      </p>
      <button type="button" className="rsb-btn" onClick={handleAdd}>
        In den Warenkorb
      </button>
    </div>
  );
});

const BATCH_CODE: Record<Mode, string> = {
  direct: `function handleAdd() {
  setCount(count + 1);
  setItem(nextItem);
}`,
  await: `async function handleAdd() {
  await wait(300);
  setCount(count + 1);
  setItem(nextItem);
}`,
  flush: `function handleAdd() {
  flushSync(() => setCount(count + 1));
  flushSync(() => setItem(nextItem));
}`,
};

export function BatchingDemo() {
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<Mode>('direct');
  const [log, setLog] = useState<Snapshot[] | null>(null);
  const started = useRef(false);

  const handleStart = useCallback(() => {
    started.current = true;
    setLog([]);
  }, []);
  const handleRender = useCallback((snapshot: Snapshot) => {
    // Der erste Render vor dem Klick zählt nicht mit
    if (started.current) setLog((l) => [...(l ?? []), snapshot]);
  }, []);
  const restart = (nextMode: Mode) => {
    started.current = false;
    setLog(null);
    setMode(nextMode);
    setRun((r) => r + 1);
  };

  return (
    <MiniPlayground
      title="Wie viele Renders?"
      task="Lege etwas in den Warenkorb. Wechsle dann die Variante und vergleiche das Protokoll."
      onReset={() => restart('direct')}
      controls={
        <Segmented
          label="Die zwei Setter laufen"
          value={mode}
          onChange={restart}
          options={[
            { value: 'direct', label: 'direkt' },
            { value: 'await', label: 'nach await' },
            { value: 'flush', label: 'flushSync' },
          ]}
        />
      }
      result={
        log === null ? (
          <>Der Handler ändert die Anzahl und den letzten Artikel.</>
        ) : log.length === 0 ? (
          <>Der Handler wartet kurz …</>
        ) : mode === 'flush' ? (
          <>
            Renders: <strong>{log.length}</strong>. Der erste zeigt die neue Anzahl noch mit dem alten Artikel.
          </>
        ) : (
          <>
            Renders: <strong>{log.length}</strong>. Anzahl und Artikel ändern sich gemeinsam.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={BATCH_CODE[mode]} label="Handler der Demo" /> }]}
    >
      <Cart key={run} mode={mode} onStart={handleStart} onRender={handleRender} />
      <div className="rsb-log">
        <p>Renders nach dem Klick</p>
        <ol>
          {(log ?? []).map((s, i) => (
            <li key={i}>
              Anzahl {s.count}, zuletzt {s.item}
            </li>
          ))}
        </ol>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 4. flushSync: nach dem Einfügen scrollen ---------- */

const FIRST_ORDERS = [101, 102, 103, 104, 105, 106];

const SCROLL_CODE = `function handleAdd() {
  // ohne flushSync: nur setOrders(…)
  flushSync(() => {
    setOrders([...orders, nextId]);
  });
  const list = listRef.current;
  if (list) list.scrollTop = list.scrollHeight;
}`;

export function FlushSyncDemo() {
  const [orders, setOrders] = useState(FIRST_ORDERS);
  const [sync, setSync] = useState(false);
  const [visible, setVisible] = useState<boolean | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const newest = orders[orders.length - 1];

  function handleAdd() {
    const next = [...orders, newest + 1];
    if (sync) flushSync(() => setOrders(next));
    else setOrders(next);

    const list = listRef.current;
    if (!list) return;
    list.scrollTop = list.scrollHeight;
    // Nur für die Anzeige: nach dem Render messen, ob der letzte Eintrag zu sehen ist
    requestAnimationFrame(() => setVisible(list.scrollHeight - list.scrollTop - list.clientHeight < 4));
  }

  function restart(nextSync: boolean) {
    setSync(nextSync);
    setOrders(FIRST_ORDERS);
    setVisible(null);
    if (listRef.current) listRef.current.scrollTop = 0;
  }

  return (
    <MiniPlayground
      title="Ans Ende scrollen"
      task="Füge eine Bestellung hinzu. Schalte dann flushSync ein und vergleiche."
      onReset={() => restart(false)}
      controls={<Toggle label="flushSync verwenden" checked={sync} onChange={restart} />}
      result={
        visible === null ? (
          <>Der Handler fügt eine Bestellung an und scrollt ans Ende der Liste.</>
        ) : visible ? (
          <>
            Bestellung <strong>{newest}</strong> ist zu sehen. Beim Scrollen stand sie schon im DOM.
          </>
        ) : (
          <>
            Bestellung <strong>{newest}</strong> liegt unter dem Rand. Beim Scrollen stand sie noch nicht im DOM.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SCROLL_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ul className="rsb-orders" ref={listRef} tabIndex={0} aria-label="Bestellungen">
        {orders.map((id) => (
          <li key={id}>
            Bestellung {id}
            {id > 106 && id === newest && <strong> neu</strong>}
          </li>
        ))}
      </ul>
      <button type="button" className="rsb-btn" onClick={handleAdd}>
        Bestellung hinzufügen
      </button>
    </MiniPlayground>
  );
}
