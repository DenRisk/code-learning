'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/ts-dom-events.css';

/*
 * Drei Demos für typescript/dom-events (Warenkorb).
 * 1. Was liefert die Abfrage? (Modell, Typen geprüft)
 * 2. Welcher Event-Typ kommt im Handler an? (Modell, Typen geprüft)
 * 3. Event-Labor: echte Events in einem kleinen DOM nur innerhalb der Demo.
 * Alle Typen in 1 und 2 wurden mit Twoslash (TypeScript 6.0.3, strict, lib dom) und mit
 * `tsc` 7.1.2 (strict, lib esnext + dom) geprüft, identisch, Dezember 2026.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

function Chain({ items, active, label }: { items: readonly string[]; active: number; label: string }) {
  return (
    <ol className="tsdom-chain" aria-label={label}>
      {items.map((c, i) => (
        <li key={c} data-active={i === active ? 'yes' : undefined}>
          <code>{c}</code>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Was liefert die Abfrage?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type QueryKey = 'tag' | 'class' | 'tagclass' | 'id' | 'arg' | 'argwrong' | 'all' | 'svg';

const HTML_CHAIN = ['EventTarget', 'Node', 'Element', 'HTMLElement'] as const;

const QUERIES: Record<QueryKey, { label: string; call: string; type: string; chain: readonly string[]; active: number; bad?: boolean; why: string }> = {
  tag: {
    label: "querySelector('input')",
    call: "document.querySelector('input')",
    type: 'HTMLInputElement | null',
    chain: [...HTML_CHAIN, 'HTMLInputElement'],
    active: 4,
    why: 'Tag-Name: Der Overload mit HTMLElementTagNameMap liefert den genauen Typ.',
  },
  class: {
    label: "querySelector('.cart-qty')",
    call: "document.querySelector('.cart-qty')",
    type: 'Element | null',
    chain: [...HTML_CHAIN, 'HTMLInputElement'],
    active: 2,
    why: 'CSS-Selektor: allgemeiner Overload, Standardwert Element.',
  },
  tagclass: {
    label: "querySelector('input.cart-qty')",
    call: "document.querySelector('input.cart-qty')",
    type: 'Element | null',
    chain: [...HTML_CHAIN, 'HTMLInputElement'],
    active: 2,
    why: 'Auch mit input vorne: TypeScript zerlegt keine Selektoren.',
  },
  id: {
    label: "getElementById('checkout')",
    call: "document.getElementById('checkout')",
    type: 'HTMLElement | null',
    chain: [...HTML_CHAIN, 'HTMLFormElement'],
    active: 3,
    why: 'So deklariert. Die ID verrät nicht, welche Art Element es ist.',
  },
  arg: {
    label: "querySelector<HTMLInputElement>('.cart-qty')",
    call: "document.querySelector<HTMLInputElement>('.cart-qty')",
    type: 'HTMLInputElement | null',
    chain: [...HTML_CHAIN, 'HTMLInputElement'],
    active: 4,
    why: 'Typargument: eine Behauptung. null bleibt, geprüft wird nichts.',
  },
  argwrong: {
    label: "querySelector<HTMLInputElement>('button')",
    call: "document.querySelector<HTMLInputElement>('button')",
    type: 'HTMLInputElement | null',
    chain: [...HTML_CHAIN, 'HTMLInputElement'],
    active: 4,
    bad: true,
    why: 'Kein Fehler, obwohl falsch: Das Typargument ist kein Tag-Name, der allgemeine Overload greift.',
  },
  all: {
    label: "querySelectorAll('li')",
    call: "document.querySelectorAll('li')",
    type: 'NodeListOf<HTMLLIElement>',
    chain: [...HTML_CHAIN, 'HTMLLIElement'],
    active: 4,
    why: 'Eine Liste, nie null. Findet sie nichts, ist sie leer.',
  },
  svg: {
    label: "querySelector('svg')",
    call: "document.querySelector('svg')",
    type: 'SVGSVGElement | null',
    chain: ['EventTarget', 'Node', 'Element', 'SVGElement', 'SVGSVGElement'],
    active: 4,
    why: 'SVG-Tag: eigene Tabelle SVGElementTagNameMap, kein HTMLElement.',
  },
};

const QUERY_OPTIONS = (Object.keys(QUERIES) as QueryKey[]).map((k) => ({ value: k, label: QUERIES[k].label }));

export function QueryTypPlayground() {
  const [key, setKey] = useState<QueryKey>('tag');
  const q = QUERIES[key];

  return (
    <div className="tsdom-mini">
      <Playground
        title="Was liefert die Abfrage?"
        task={<p>Abfrage wählen, Typ und Stufe ablesen.</p>}
        onReset={() => setKey('tag')}
        controls={
          <div className="tsdom-ctl">
            <Select label="Abfrage" value={key} options={QUERY_OPTIONS} onChange={setKey} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsdom-split">
            <pre className="tsdom-code" aria-label="Code">
              <code>
                <span className="tsdom-kw">const</span> el = {q.call};
              </code>
            </pre>
            <Chain items={q.chain} active={q.active} label="Vererbung, die Stufe des Ergebnisses ist markiert" />
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong className="tsdom-type" data-bad={q.bad ? 'yes' : undefined}>
                {q.type}
              </strong>{' '}
              {q.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welcher Event-Typ kommt an?                                                              */
/* ------------------------------------------------------------------------------------------ */

type EvKey = 'click' | 'dblclick' | 'keydown' | 'input' | 'change' | 'submit' | 'focus' | 'custom' | 'customMap' | 'string';

const EVENTS: Record<EvKey, { label: string; target: string; name: string; type: string; member: string; chain: readonly string[]; why: string }> = {
  click: {
    label: "button: 'click'",
    target: 'removeButton',
    name: "'click'",
    type: 'PointerEvent',
    member: 'event.pointerType: string',
    chain: ['Event', 'UIEvent', 'MouseEvent', 'PointerEvent'],
    why: 'Seit 5.9 PointerEvent, vorher MouseEvent.',
  },
  dblclick: {
    label: "button: 'dblclick'",
    target: 'removeButton',
    name: "'dblclick'",
    type: 'MouseEvent',
    member: 'event.clientX: number',
    chain: ['Event', 'UIEvent', 'MouseEvent'],
    why: 'Doppelklick ist weiter ein MouseEvent.',
  },
  keydown: {
    label: "input: 'keydown'",
    target: 'qty',
    name: "'keydown'",
    type: 'KeyboardEvent',
    member: 'event.key: string',
    chain: ['Event', 'UIEvent', 'KeyboardEvent'],
    why: 'Tastendruck mit key und code.',
  },
  input: {
    label: "input: 'input'",
    target: 'qty',
    name: "'input'",
    type: 'InputEvent',
    member: 'event.data: string | null',
    chain: ['Event', 'UIEvent', 'InputEvent'],
    why: 'Seit 6.0. Laut MDN bei Checkbox und Co. zur Laufzeit nur Event.',
  },
  change: {
    label: "input: 'change'",
    target: 'qty',
    name: "'change'",
    type: 'Event',
    member: 'event.target: EventTarget | null',
    chain: ['Event'],
    why: 'Kein eigener Typ, nur das Allgemeine.',
  },
  submit: {
    label: "form: 'submit'",
    target: 'checkoutForm',
    name: "'submit'",
    type: 'SubmitEvent',
    member: 'event.submitter: HTMLElement | null',
    chain: ['Event', 'SubmitEvent'],
    why: 'submitter ist der Button, der abgeschickt hat.',
  },
  focus: {
    label: "input: 'focus'",
    target: 'qty',
    name: "'focus'",
    type: 'FocusEvent',
    member: 'event.relatedTarget: EventTarget | null',
    chain: ['Event', 'UIEvent', 'FocusEvent'],
    why: 'relatedTarget: das Element, das den Fokus abgibt.',
  },
  custom: {
    label: "ul: 'cart:change' (ohne Map)",
    target: 'cart',
    name: "'cart:change'",
    type: 'Event',
    member: 'event.detail → TS2339',
    chain: ['Event', 'CustomEvent<…>'],
    why: 'Unbekannter Name: allgemeiner Overload, also nur Event.',
  },
  customMap: {
    label: "ul: 'cart:change' (Map erweitert)",
    target: 'cart',
    name: "'cart:change'",
    type: 'CustomEvent<CartChange>',
    member: 'event.detail: CartChange',
    chain: ['Event', 'CustomEvent<…>'],
    why: 'Mit declare global in HTMLElementEventMap eingetragen.',
  },
  string: {
    label: "input: eventName (string)",
    target: 'qty',
    name: 'eventName',
    type: 'Event',
    member: 'event.key → TS2339',
    chain: ['Event', 'UIEvent', 'KeyboardEvent'],
    why: "let eventName = 'keydown' ist nur string: allgemeiner Overload.",
  },
};

const EV_OPTIONS = (Object.keys(EVENTS) as EvKey[]).map((k) => ({ value: k, label: EVENTS[k].label }));

export function EventMapPlayground() {
  const [key, setKey] = useState<EvKey>('click');
  const e = EVENTS[key];
  const active = e.chain.findIndex((c) => c === e.type || (e.type.startsWith('CustomEvent') && c.startsWith('CustomEvent')));
  const fallback = key === 'custom' || key === 'string';

  return (
    <div className="tsdom-mini">
      <Playground
        title="Welcher Event-Typ kommt an?"
        task={<p>Element und Ereignis wählen.</p>}
        onReset={() => setKey('click')}
        controls={
          <div className="tsdom-ctl">
            <Select label="Ereignis" value={key} options={EV_OPTIONS} onChange={setKey} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsdom-split">
            <pre className="tsdom-code" aria-label="Code">
              <code>
                {e.target}.addEventListener(<span className="tsdom-str">{e.name}</span>, (event) =&gt; …);
              </code>
            </pre>
            <Chain items={e.chain} active={fallback ? 0 : active} label="Vererbung der Event-Typen, der Typ von event ist markiert" />
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong className="tsdom-type" data-bad={fallback ? 'yes' : undefined}>
                event: {e.type}
              </strong>{' '}
              <code className="tsdom-member">{e.member}</code> {e.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Event-Labor: echtes DOM, nur in dieser Demo                                              */
/* ------------------------------------------------------------------------------------------ */

interface Row {
  id: number;
  name: string;
  qty: number;
}

const START_ROWS: readonly Row[] = [
  { id: 3, name: 'Kaffeetasse', qty: 2 },
  { id: 7, name: 'Notizbuch', qty: 1 },
];

/* Typ von event laut HTMLElementEventMap (6.0 und 7.1) für die Events, auf die die Demo hört */
const LIB_TYPE: Record<string, string> = { click: 'PointerEvent', input: 'InputEvent' };

interface Seen {
  type: string;
  runtime: string;
  lib: string;
  target: string;
  current: string;
  row: string;
}

function describe(node: EventTarget | null): string {
  if (!(node instanceof Element)) return node === null ? 'null' : 'kein Element';
  const tag = node.tagName.toLowerCase();
  const action = node.getAttribute('data-action');
  const pid = node.getAttribute('data-product-id');
  if (action) return `<${tag} data-action="${action}">`;
  if (pid) return `<${tag} data-product-id="${pid}">`;
  if (node.classList.contains('cart-qty')) return `<${tag} class="cart-qty">`;
  const type = node.getAttribute('type');
  if (tag === 'input' && type) return `<${tag} type="${type}">`;
  return `<${tag}>`;
}

export function EventLaborPlayground() {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [rows, setRows] = useState<readonly Row[]>(START_ROWS);
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState<Seen | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const handler = (event: Event) => {
      const t = event.target;
      const row = t instanceof Element ? t.closest('li') : null;
      setSeen({
        type: event.type,
        runtime: event.constructor.name,
        lib: LIB_TYPE[event.type] ?? 'Event',
        target: describe(t),
        current: describe(event.currentTarget),
        row: describe(row),
      });
      // Event Delegation: ein Listener für alle Entfernen-Buttons
      if (event.type === 'click' && t instanceof Element) {
        const remove = t.closest('[data-action="remove"]');
        const pid = row?.getAttribute('data-product-id');
        if (remove && pid) setRows((rs) => rs.filter((r) => String(r.id) !== pid));
      }
    };
    const types = ['click', 'input'] as const;
    types.forEach((type) => list.addEventListener(type, handler));
    return () => types.forEach((type) => list.removeEventListener(type, handler));
  }, [round]);

  const reset = () => {
    setRows(START_ROWS);
    setSeen(null);
    setRound((r) => r + 1);
  };

  return (
    <div className="tsdom-mini">
    <section className="gb pg not-prose tsdom-lab" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <h3 id={`${id}-t`} className="gb-title">
          Event-Labor: target und currentTarget
        </h3>
        <button type="button" className="btn btn-ghost pg-reset" onClick={reset}>
          <Icon name="reset" size={16} /> Zurücksetzen
        </button>
      </header>
      <div className="gb-task">
        <p>Klick oder tippe im Warenkorb. Der Listener hängt an der Liste.</p>
      </div>

      <ul key={round} ref={listRef} className="tsdom-cart" aria-label="Warenkorb (Übungsbereich)">
        {rows.map((r) => (
          <li key={r.id} className="tsdom-row" data-product-id={r.id}>
            <span className="tsdom-name">{r.name}</span>
            <input className="cart-qty tsdom-qty" type="number" min={1} defaultValue={r.qty} aria-label={`Menge ${r.name}`} />
            <button type="button" className="tsdom-remove" data-action="remove">
              <span aria-hidden="true">✕</span> Entfernen
            </button>
          </li>
        ))}
        {rows.length === 0 && <li className="tsdom-empty">Leer. Zurücksetzen holt die Zeilen zurück.</li>}
        <li className="tsdom-row tsdom-gift">
          <label>
            <input type="checkbox" /> Geschenkverpackung
          </label>
        </li>
      </ul>

      <div className="pg-out">
        <div className="pg-result" role="status">
          {seen ? (
            <dl className="tsdom-log">
              <div>
                <dt>Ereignis</dt>
                <dd>
                  <code>{seen.type}</code>
                </dd>
              </div>
              <div>
                <dt>Typ</dt>
                <dd>
                  Browser <code>{seen.runtime}</code>, lib.dom <code>{seen.lib}</code>
                </dd>
              </div>
              <div>
                <dt>target</dt>
                <dd>
                  <code>{seen.target}</code>
                </dd>
              </div>
              <div>
                <dt>currentTarget</dt>
                <dd>
                  <code>{seen.current}</code>
                </dd>
              </div>
              <div>
                <dt>closest(&apos;li&apos;)</dt>
                <dd>
                  <code>{seen.row}</code>
                </dd>
              </div>
            </dl>
          ) : (
            <p>Noch kein Ereignis.</p>
          )}
        </div>
      </div>
      <p className="pg-note">Echte Events aus deinem Browser, nur innerhalb dieses Kastens.</p>
    </section>
    </div>
  );
}
