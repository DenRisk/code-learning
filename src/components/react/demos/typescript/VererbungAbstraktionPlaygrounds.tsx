'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-vererbung-abstraktion.css';

/*
 * Drei kleine Modelle für typescript/vererbung-abstraktion. Hier läuft kein Compiler.
 * Jede angezeigte Meldung wurde mit Twoslash (TypeScript 6.0.3, strict) und mit `tsc` 7.1.2
 * (strict, gleiche Codes und Texte) geprüft, Dezember 2026. Die Laufzeitwerte in Modell 1
 * stammen aus dem kompilierten JavaScript, ausgeführt mit Node 24.
 * 1. Polymorphie: Welche shipping() läuft? (Das Objekt entscheidet, nicht der Typ der Variablen.)
 * 2. Abstrakte Klasse: Was meldet der Compiler? (TS2515, TS2654, TS2511, TS2513)
 * 3. Vererbung oder Komposition: Wie viele Klassen braucht der Checkout?
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Polymorphie: Welche shipping() läuft?                                                     */
/* ------------------------------------------------------------------------------------------ */

type CartKind = 'cart' | 'member';
type Qty = '1' | '4';

const CART_OPTIONS: { value: CartKind; label: string }[] = [
  { value: 'cart', label: 'new Cart()' },
  { value: 'member', label: 'new MemberCart(7)' },
];

const QTY_OPTIONS: { value: Qty; label: string }[] = [
  { value: '1', label: '1 Tasse' },
  { value: '4', label: '4 Tassen' },
];

/** Mit Node ausgeführt: Cart und MemberCart aus der Lektion, mug.price = 1299 */
const DISPATCH: Record<CartKind, Record<Qty, { shipping: number; total: number; why: string }>> = {
  cart: {
    '1': { shipping: 499, total: 1798, why: 'Unter 50 € kostet Versand 4,99 €.' },
    '4': { shipping: 0, total: 5196, why: 'Ab 50 € ist der Versand frei.' },
  },
  member: {
    '1': { shipping: 199, total: 1498, why: 'Math.min(super.shipping(), 199) = 199' },
    '4': { shipping: 0, total: 5196, why: 'super.shipping() ist 0, also 0.' },
  },
};

export function PolymorphiePlayground() {
  const [kind, setKind] = useState<CartKind>('member');
  const [qty, setQty] = useState<Qty>('1');
  const run = DISPATCH[kind][qty];
  const owner = kind === 'cart' ? 'Cart' : 'MemberCart';

  return (
    <div className="tsva-mini">
      <Playground
        title="Welche shipping() läuft?"
        task={<p>Für den Compiler ist cart immer ein Cart.</p>}
        onReset={() => {
          setKind('member');
          setQty('1');
        }}
        controls={
          <div className="tsva-ctl">
            <Segmented label="Objekt" value={kind} options={CART_OPTIONS} onChange={setKind} />
            <Segmented label="Menge" value={qty} options={QTY_OPTIONS} onChange={setQty} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsva-code" aria-label="Code">
            <code>
              <span className="tsva-kw">const</span> cart: Cart = <span className="tsva-new">{kind === 'cart' ? 'new Cart()' : 'new MemberCart(7)'}</span>;
              {'\n'}cart.add(mug, <span className="tsva-new">{qty}</span>);
              {'\n'}cart.total();
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsva-res" data-state="ok">
              <code>
                {owner}.shipping() → {run.shipping} · total() → {run.total}
              </code>
            </p>
            <p>{run.why}</p>
          </div>
        }
        note={<>Modell: mug kostet 1299 Cent. Werte mit Node ausgeführt.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Abstrakte Klasse: Was meldet der Compiler?                                                */
/* ------------------------------------------------------------------------------------------ */

type VariantId = 'ok' | 'missing' | 'empty' | 'new' | 'type' | 'super';

interface Variant {
  label: string;
  lines: string[];
  ok: boolean;
  result: string;
  summary: string;
}

const VARIANTS: Record<VariantId, Variant> = {
  ok: {
    label: 'alles umgesetzt',
    lines: ['class CardPayment extends PaymentMethod {', "  readonly label = 'Kreditkarte';", '  fee(amount: number) { return amount * 0.015; }', '}'],
    ok: true,
    result: 'kein Fehler',
    summary: 'label und fee sind umgesetzt, summary wird geerbt.',
  },
  missing: {
    label: 'fee fehlt',
    lines: ['class CardPayment extends PaymentMethod {', "  readonly label = 'Kreditkarte';", '}'],
    ok: false,
    result: "TS2515: Non-abstract class 'CardPayment' does not implement inherited abstract member fee from class 'PaymentMethod'.",
    summary: 'Der Fehler steht an der Unterklasse, nicht beim Aufruf.',
  },
  empty: {
    label: 'beides fehlt',
    lines: ['class CardPayment extends PaymentMethod {}'],
    ok: false,
    result: "TS2654: Non-abstract class 'CardPayment' is missing implementations for the following members of 'PaymentMethod': 'label', 'fee'.",
    summary: 'Fehlen mehrere Mitglieder, listet TS2654 alle auf.',
  },
  new: {
    label: 'new PaymentMethod()',
    lines: ['const method = new PaymentMethod();'],
    ok: false,
    result: 'TS2511: Cannot create an instance of an abstract class.',
    summary: 'Von einer abstrakten Klasse gibt es keine Objekte.',
  },
  type: {
    label: 'als Typ benutzen',
    lines: ['const methods: PaymentMethod[] = [', '  new CardPayment(),', '];'],
    ok: true,
    result: 'kein Fehler',
    summary: 'Als Typ ist die abstrakte Klasse erlaubt.',
  },
  super: {
    label: 'super.fee() aufrufen',
    lines: ['class CardPayment extends PaymentMethod {', "  readonly label = 'Kreditkarte';", '  fee(amount: number) { return super.fee(amount); }', '}'],
    ok: false,
    result: "TS2513: Abstract method 'fee' in class 'PaymentMethod' cannot be accessed via super expression.",
    summary: 'Eine abstrakte Methode hat keinen Rumpf zum Aufrufen.',
  },
};

const VARIANT_OPTIONS = (Object.keys(VARIANTS) as VariantId[]).map((id) => ({ value: id, label: VARIANTS[id].label }));

export function AbstraktPlayground() {
  const [id, setId] = useState<VariantId>('missing');
  const variant = VARIANTS[id];

  return (
    <div className="tsva-mini">
      <Playground
        title="Abstrakte Klasse: Was sagt der Compiler?"
        task={<p>Variante wählen. PaymentMethod ist wie oben.</p>}
        onReset={() => setId('missing')}
        controls={
          <div className="tsva-ctl">
            <Select label="Variante" value={id} options={VARIANT_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsva-code" aria-label="Code">
            <code>{variant.lines.join('\n')}</code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsva-res" data-state={variant.ok ? 'ok' : 'bad'}>
              <code>{variant.result}</code>
            </p>
            <p>{variant.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Meldungen mit dem Compiler geprüft (strict).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Vererbung oder Komposition: Wie viele Klassen?                                            */
/* ------------------------------------------------------------------------------------------ */

type PayCount = '2' | '3' | '4';
type ShipCount = '1' | '2' | '3';

const PAY_NAMES = ['Card', 'PayPal', 'Invoice', 'Debit'];
const SHIP_NAMES = ['Standard', 'Express', 'Pickup'];
const PAY_VAR = ['card', 'paypal', 'invoice', 'debit'];
const SHIP_VAR = ['standard', 'express', 'pickup'];

const PAY_OPTIONS: { value: PayCount; label: string }[] = [
  { value: '2', label: '2 Zahlarten' },
  { value: '3', label: '3' },
  { value: '4', label: '4' },
];

const SHIP_OPTIONS: { value: ShipCount; label: string }[] = [
  { value: '1', label: '1 Versandart' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
];

export function KompositionPlayground() {
  const [pay, setPay] = useState<PayCount>('3');
  const [ship, setShip] = useState<ShipCount>('2');
  const p = Number(pay);
  const s = Number(ship);
  const lastPay = PAY_NAMES[p - 1];
  const lastShip = SHIP_NAMES[s - 1];

  return (
    <div className="tsva-mini">
      <Playground
        title="Wie viele Klassen braucht der Checkout?"
        task={<p>Zahl der Zahl- und Versandarten wählen.</p>}
        onReset={() => {
          setPay('3');
          setShip('2');
        }}
        controls={
          <div className="tsva-ctl">
            <Segmented label="Zahlarten" value={pay} options={PAY_OPTIONS} onChange={setPay} />
            <Segmented label="Versandarten" value={ship} options={SHIP_OPTIONS} onChange={setShip} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsva-split">
            <div className="tsva-col">
              <p className="tsva-col-head">Vererbung</p>
              <div className="tsva-grid" style={{ gridTemplateColumns: `repeat(${s}, 14px)` }} aria-hidden="true">
                {Array.from({ length: p * s }, (_, i) => (
                  <span key={i} className="tsva-cell" data-kind="sub" />
                ))}
              </div>
              <p className="tsva-example">
                <code>{`${lastPay}${lastShip}Checkout`}</code>
              </p>
            </div>
            <div className="tsva-col">
              <p className="tsva-col-head">Komposition</p>
              <div className="tsva-grid" style={{ gridTemplateColumns: 'repeat(2, 14px)' }} aria-hidden="true">
                {Array.from({ length: Math.max(p, s) * 2 }, (_, i) => {
                  const row = Math.floor(i / 2);
                  const col = i % 2;
                  const filled = col === 0 ? row < p : row < s;
                  return <span key={i} className="tsva-cell" data-kind={filled ? (col === 0 ? 'pay' : 'ship') : 'empty'} />;
                })}
              </div>
              <p className="tsva-example">
                <code>{`new Checkout(${PAY_VAR[p - 1]}, ${SHIP_VAR[s - 1]})`}</code>
              </p>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p className="tsva-res" data-state={p * s > p + s ? 'bad' : 'ok'}>
              <code>
                Vererbung: {p * s} Unterklassen · Komposition: {p} + {s} Klassen, 1 Checkout
              </code>
            </p>
          </div>
        }
        note={<>Modell: Jedes Kästchen ist eine Klasse. Eine neue Zahlart kostet links {s}, rechts 1.</>}
      />
    </div>
  );
}
