'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-design-patterns.css';

/*
 * Demos für javascript/design-patterns. Besucher wählen nur vorgegebene Optionen, nichts wird eingegeben
 * oder ausgeführt. Alle angezeigten Ergebnisse berechnet echter Code in dieser Datei:
 * - ObserverOrPubSub: echtes Subject (Liste von Funktionen) bzw. echter EventTarget-Bus mit CustomEvent.
 *   Das Protokoll sind die Zeilen, die die Abonnenten beim Benachrichtigen wirklich schreiben.
 * - StrategyPicker: echte Strategie-Funktionen auf einem festen Warenkorb.
 */

const euro = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

/* ------------------------------------------------------------------------------------------ */
/* Demo 1: Observer oder Pub/Sub?                                                               */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'observer' | 'bus';
type EventKey = 'price' | 'item';
type Item = { productId: number; price: number; quantity: number };
type Handler = (data: Item) => void;

const MODES = [
  { value: 'observer' as const, label: 'Observer' },
  { value: 'bus' as const, label: 'Event-Bus' },
];

const EVENTS = [
  { value: 'price' as const, label: 'Preis geändert' },
  { value: 'item' as const, label: 'Artikel hinzugefügt' },
];

const EVENT_NAME: Record<EventKey, string> = { price: 'price:changed', item: 'cart:item-added' };
const PAYLOAD: Record<EventKey, Item> = {
  price: { productId: 7, price: 3999, quantity: 1 },
  item: { productId: 9, price: 1299, quantity: 1 },
};

const CODE: Record<Mode, Record<EventKey, string>> = {
  observer: {
    price: 'product.subscribe(updateTotal);\nproduct.notify({ productId: 7, price: 3999 });',
    item: 'cart.subscribe(updateBadge);\ncart.notify({ productId: 9, quantity: 1 });',
  },
  bus: {
    price: "bus.addEventListener('price:changed', updateTotal);\nbus.dispatchEvent(new CustomEvent('price:changed', { detail }));",
    item: "bus.addEventListener('cart:item-added', updateBadge);\nbus.dispatchEvent(new CustomEvent('cart:item-added', { detail }));",
  },
};

const WHY: Record<Mode, string> = {
  observer: 'product und cart halten Referenzen auf ihre Observer und rufen sie direkt auf.',
  bus: 'Sender und Abonnenten kennen nur den Bus und den Eventnamen, aber einander nicht.',
};

function createSubject() {
  const observers: Handler[] = [];
  return {
    subscribe(fn: Handler) {
      observers.push(fn);
    },
    notify(data: Item) {
      for (const fn of observers) fn(data);
    },
  };
}

/** Baut die Abonnements echt auf, löst das Ereignis aus und gibt zurück, was die Abonnenten geschrieben haben. */
function runNotification(mode: Mode, event: EventKey): string[] {
  const log: string[] = [];
  const items: Item[] = [{ productId: 7, price: 4999, quantity: 1 }];
  const count = () => items.reduce((n, i) => n + i.quantity, 0);
  const total = () => items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const updateBadge: Handler = () => log.push(`Badge: ${count()} Artikel`);
  const updateTotal: Handler = () => log.push(`Summe: ${euro(total())}`);
  const track =
    (name: string): Handler =>
    (data) =>
      log.push(`Tracking: ${name} #${data.productId}`);

  // Der Sender ändert zuerst seinen Zustand und benachrichtigt dann.
  const apply = (data: Item) => {
    const existing = items.find((i) => i.productId === data.productId);
    if (event === 'price' && existing) existing.price = data.price;
    if (event === 'item') items.push({ ...data });
  };

  if (mode === 'observer') {
    const product = createSubject();
    const cart = createSubject();
    product.subscribe(updateTotal);
    product.subscribe(track('price:changed'));
    cart.subscribe(updateBadge);
    cart.subscribe(updateTotal);
    cart.subscribe(track('cart:item-added'));

    apply(PAYLOAD[event]);
    (event === 'price' ? product : cart).notify(PAYLOAD[event]);
  } else {
    const bus = new EventTarget();
    const on = (name: string, fn: Handler) => bus.addEventListener(name, (e) => fn((e as CustomEvent<Item>).detail));
    on('price:changed', updateTotal);
    on('price:changed', track('price:changed'));
    on('cart:item-added', updateBadge);
    on('cart:item-added', updateTotal);
    on('cart:item-added', track('cart:item-added'));

    apply(PAYLOAD[event]);
    bus.dispatchEvent(new CustomEvent(EVENT_NAME[event], { detail: PAYLOAD[event] }));
  }
  return log;
}

/* Graph: wer hält eine Referenz auf wen? Feste Daten, passend zum Code oben. */
type NodeId = 'product' | 'cart' | 'bus' | 'badge' | 'total' | 'tracking';
const NODES: Record<NodeId, { x: number; y: number; label: string }> = {
  product: { x: 48, y: 42, label: 'product' },
  cart: { x: 48, y: 112, label: 'cart' },
  bus: { x: 160, y: 77, label: 'Bus' },
  badge: { x: 272, y: 26, label: 'Badge' },
  total: { x: 272, y: 77, label: 'Summe' },
  tracking: { x: 272, y: 128, label: 'Tracking' },
};
const SUBSCRIBERS: Record<EventKey, NodeId[]> = { price: ['total', 'tracking'], item: ['badge', 'total', 'tracking'] };
const SENDER: Record<EventKey, NodeId> = { price: 'product', item: 'cart' };

type Edge = { from: NodeId; to: NodeId; active: boolean };

function edgesFor(mode: Mode, event: EventKey): Edge[] {
  const edges: Edge[] = [];
  const keys: EventKey[] = ['price', 'item'];
  if (mode === 'observer') {
    for (const k of keys) for (const s of SUBSCRIBERS[k]) edges.push({ from: SENDER[k], to: s, active: k === event });
  } else {
    for (const k of keys) edges.push({ from: SENDER[k], to: 'bus', active: k === event });
    for (const s of ['badge', 'total', 'tracking'] as NodeId[]) {
      edges.push({ from: 'bus', to: s, active: SUBSCRIBERS[event].includes(s) });
    }
  }
  return edges;
}

const NODE_W = 76;
const NODE_H = 26;

function KnowsGraph({ mode, event }: { mode: Mode; event: EventKey }) {
  const edges = edgesFor(mode, event);
  const visible: NodeId[] = mode === 'observer' ? ['product', 'cart', 'badge', 'total', 'tracking'] : ['product', 'cart', 'bus', 'badge', 'total', 'tracking'];
  const label =
    mode === 'observer'
      ? 'product kennt Summe und Tracking, cart kennt Badge, Summe und Tracking direkt.'
      : 'product und cart kennen nur den Bus. Der Bus kennt Badge, Summe und Tracking.';
  return (
    <svg className="jsdpt-graph" viewBox="0 0 320 154" role="img" aria-label={label}>
      <defs>
        <marker id="jsdpt-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="jsdpt-arrowhead" />
        </marker>
        <marker id="jsdpt-arrow-on" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L8,4 L0,8 z" className="jsdpt-arrowhead-on" />
        </marker>
      </defs>
      {edges.map((e) => {
        const a = NODES[e.from];
        const b = NODES[e.to];
        return (
          <line
            key={`${e.from}-${e.to}`}
            x1={a.x + NODE_W / 2}
            y1={a.y}
            x2={b.x - NODE_W / 2 - 2}
            y2={b.y}
            className={e.active ? 'jsdpt-edge jsdpt-edge-on' : 'jsdpt-edge'}
            markerEnd={`url(#${e.active ? 'jsdpt-arrow-on' : 'jsdpt-arrow'})`}
          />
        );
      })}
      {visible.map((id) => {
        const n = NODES[id];
        const on = id === SENDER[event] || SUBSCRIBERS[event].includes(id) || id === 'bus';
        return (
          <g key={id} className={on ? 'jsdpt-node jsdpt-node-on' : 'jsdpt-node'}>
            <rect x={n.x - NODE_W / 2} y={n.y - NODE_H / 2} width={NODE_W} height={NODE_H} rx="6" />
            <text x={n.x} y={n.y + 4} textAnchor="middle">
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function ObserverOrPubSub() {
  const [mode, setMode] = useState<Mode>('observer');
  const [event, setEvent] = useState<EventKey>('item');
  const log = runNotification(mode, event);

  return (
    <div className="jsdpt-mini">
      <Playground
        title="Observer oder Pub/Sub?"
        task={null}
        onReset={() => {
          setMode('observer');
          setEvent('item');
        }}
        controls={
          <>
            <Segmented label="Aufbau" value={mode} options={MODES} onChange={setMode} />
            <Select label="Ereignis" value={event} options={EVENTS} onChange={setEvent} />
          </>
        }
        previewLabel="Wer kennt wen?"
        preview={
          <>
            <KnowsGraph mode={mode} event={event} />
            <pre className="jsdpt-code" aria-label="Code für dieses Ereignis" tabIndex={0}>
              <code>{CODE[mode][event]}</code>
            </pre>
          </>
        }
        result={
          <div role="status" className="jsdpt-result">
            <ol className="jsdpt-log" aria-label="Protokoll der Benachrichtigungen">
              {log.map((line) => (
                <li key={line}>
                  <code>{line}</code>
                </li>
              ))}
            </ol>
            <p>{WHY[mode]}</p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Demo 2: Strategy                                                                             */
/* ------------------------------------------------------------------------------------------ */

type StrategyKey = 'none' | 'percent10' | 'buy3pay2';
type CartItem = { name: string; price: number; quantity: number };

const CART: CartItem[] = [
  { name: 'Keyboard', price: 4999, quantity: 1 },
  { name: 'Cable', price: 799, quantity: 3 },
];

const subtotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);

const strategies: Record<StrategyKey, (items: CartItem[]) => number> = {
  none: (items) => subtotal(items),
  percent10: (items) => Math.round(subtotal(items) * 0.9),
  buy3pay2: (items) => items.reduce((sum, i) => sum + i.price * (i.quantity - Math.floor(i.quantity / 3)), 0),
};

const checkout = (items: CartItem[], strategy: (items: CartItem[]) => number) => strategy(items);

const STRATEGY_OPTIONS = [
  { value: 'none' as const, label: 'Kein Rabatt' },
  { value: 'percent10' as const, label: '10 %' },
  { value: 'buy3pay2' as const, label: '3 für 2' },
];

const STRATEGY_CODE: Record<StrategyKey, string> = {
  none: 'none: (items) => subtotal(items),',
  percent10: 'percent10: (items) =>\n  Math.round(subtotal(items) * 0.9),',
  buy3pay2: 'buy3pay2: (items) => items.reduce(\n  (sum, i) => sum + i.price *\n    (i.quantity - Math.floor(i.quantity / 3)), 0),',
};

const STRATEGY_WHY: Record<StrategyKey, string> = {
  none: 'Die Strategie gibt die Zwischensumme unverändert zurück.',
  percent10: 'Zwischensumme mal 0,9, auf ganze Cent gerundet.',
  buy3pay2: 'Je drei gleiche Artikel ist einer gratis: Von 3 Kabeln zahlst du 2.',
};

export function StrategyPicker() {
  const [key, setKey] = useState<StrategyKey>('percent10');
  const before = subtotal(CART);
  const after = checkout(CART, strategies[key]);

  return (
    <div className="jsdpt-mini">
      <Playground
        title="Eine Strategie wählen"
        task={null}
        onReset={() => setKey('percent10')}
        controls={<Segmented label="Rabatt" value={key} options={STRATEGY_OPTIONS} onChange={setKey} />}
        previewLabel="Strategie"
        preview={
          <>
            <table className="jsdpt-cart">
              <caption>Warenkorb</caption>
              <thead>
                <tr>
                  <th scope="col">Artikel</th>
                  <th scope="col">Preis</th>
                  <th scope="col">Menge</th>
                </tr>
              </thead>
              <tbody>
                {CART.map((i) => (
                  <tr key={i.name}>
                    <td>{i.name}</td>
                    <td>{euro(i.price)}</td>
                    <td>{i.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <pre className="jsdpt-code" aria-label="Code der gewählten Strategie" tabIndex={0}>
              <code>{`${STRATEGY_CODE[key]}\n\ncheckout(cart, strategies.${key});`}</code>
            </pre>
          </>
        }
        result={
          <div role="status" className="jsdpt-result">
            <dl className="jsdpt-facts">
              <dt>Zwischensumme</dt>
              <dd>{euro(before)}</dd>
              <dt>Zu zahlen</dt>
              <dd>
                <strong>{euro(after)}</strong>
              </dd>
            </dl>
            <p>{STRATEGY_WHY[key]} checkout bleibt gleich.</p>
          </div>
        }
      />
    </div>
  );
}
