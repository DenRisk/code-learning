'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-klassen-oop.css';

/*
 * Demos für javascript/klassen-oop.
 * 1. „Wo liegt was?“: Wohin eine Klasse Felder, private Felder, Methoden und statische Teile legt.
 * 2. „Welche Methode läuft?“: Polymorphismus, derselbe Aufruf item.getPrice() auf vier Objekten.
 * Beide Demos benutzen echte Klassen, die genau dem angezeigten Code entsprechen. Alle angezeigten
 * Prüfergebnisse (Object.hasOwn, typeof, JSON.stringify, Suchweg, Rückgabewert) werden hier zur
 * Laufzeit berechnet. Besucher wählen nur aus festen Optionen, es wird keine Eingabe ausgeführt.
 */

/** Wert so anzeigen, wie die Konsole ihn zeigt: Strings in einfachen Anführungszeichen */
function show(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (Array.isArray(value)) return `[${value.map(show).join(', ')}]`;
  return String(value);
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Wo liegt was?                                                                             */
/* ------------------------------------------------------------------------------------------ */

class Product {
  static currency = 'EUR';
  #price: number;
  name: string;
  constructor(name: string, price: number) {
    this.name = name;
    this.#price = price;
  }
  getPrice() {
    return this.#price;
  }
  static create(name: string, price: number) {
    return new this(name, price);
  }
}
const keyboard = new Product('Keyboard', 4999);

const WHERE_CODE = [
  'class Product {',
  "  static currency = 'EUR';",
  '  #price;',
  '  constructor(name, price) {',
  '    this.name = name;',
  '    this.#price = price;',
  '  }',
  '  getPrice() { return this.#price; }',
  '  static create(n, p) { return new this(n, p); }',
  '}',
  "const keyboard = new Product('Keyboard', 4999);",
];

type Member = 'name' | 'price' | 'getPrice' | 'currency' | 'create';
type Place = 'instance' | 'proto' | 'class';

const MEMBERS: { value: Member; label: string }[] = [
  { value: 'name', label: 'name (im Konstruktor gesetzt)' },
  { value: 'price', label: '#price (privates Feld)' },
  { value: 'getPrice', label: 'getPrice (Methode)' },
  { value: 'currency', label: 'currency (static Feld)' },
  { value: 'create', label: 'create (static Methode)' },
];

interface WhereCase {
  place: Place;
  /** Zeilen im Code (0-basiert) */
  lines: number[];
  /** Prüfausdruck und sein echtes Ergebnis */
  checks: [string, unknown][];
  why: string;
}

const WHERE: Record<Member, WhereCase> = {
  name: {
    place: 'instance',
    lines: [4],
    checks: [["Object.hasOwn(keyboard, 'name')", Object.hasOwn(keyboard, 'name')]],
    why: 'Liegt auf der Instanz: Der Konstruktor setzt es über `this`, jede Instanz hat ihr eigenes.',
  },
  price: {
    place: 'instance',
    lines: [2, 5],
    checks: [
      ['JSON.stringify(keyboard)', JSON.stringify(keyboard)],
    ],
    why: 'Steckt in der Instanz, ist aber keine Eigenschaft. `Object.keys` und JSON sehen es nicht.',
  },
  getPrice: {
    place: 'proto',
    lines: [7],
    checks: [
      ["Object.hasOwn(keyboard, 'getPrice')", Object.hasOwn(keyboard, 'getPrice')],
    ],
    why: 'Liegt einmal auf `Product.prototype`. Die Instanz hat keine eigene Kopie, alle teilen sie.',
  },
  currency: {
    place: 'class',
    lines: [1],
    checks: [
      ['Product.currency', Product.currency],
      ['keyboard.currency', (keyboard as unknown as Record<string, unknown>).currency],
    ],
    why: '`static` liegt auf der Klasse `Product`. Über die Instanz ist es nicht erreichbar.',
  },
  create: {
    place: 'class',
    lines: [8],
    checks: [
      ['typeof Product.create', typeof Product.create],
      ['typeof keyboard.create', typeof (keyboard as unknown as Record<string, unknown>).create],
    ],
    why: 'Statische Methode: liegt auf der Klasse `Product`, nicht auf dem Prototyp der Instanzen.',
  },
};

/** Was in den drei Kästen steht: echte eigene Eigenschaften, ergänzt um das private Feld */
const BOXES: { place: Place; title: string; items: { key: string; member?: Member; isPrivate?: boolean }[] }[] = [
  {
    place: 'instance',
    title: 'keyboard',
    items: [
      ...Object.keys(keyboard).map((key) => ({ key, member: key as Member })),
      { key: '#price', member: 'price' as Member, isPrivate: true },
    ],
  },
  {
    place: 'proto',
    title: 'Product.prototype',
    items: Object.getOwnPropertyNames(Product.prototype).map((key) => ({ key, member: key === 'getPrice' ? ('getPrice' as Member) : undefined })),
  },
  {
    place: 'class',
    title: 'Product',
    items: Object.getOwnPropertyNames(Product)
      .filter((key) => key === 'currency' || key === 'create' || key === 'prototype')
      .map((key) => ({ key, member: key === 'prototype' ? undefined : (key as Member) })),
  },
];

function Code({ lines, marked, label }: { lines: string[]; marked: number[]; label: string }) {
  return (
    <pre className="jskl-code" aria-label={label} tabIndex={0}>
      <code>
        {lines.map((line, i) => (
          <span key={i} className={marked.includes(i) ? 'jskl-line jskl-mark' : 'jskl-line'}>
            {line || ' '}
          </span>
        ))}
      </code>
    </pre>
  );
}

/** Text mit `code` in Backticks als <code> darstellen (nur feste Texte aus dieser Datei) */
function Ticks({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : <span key={i}>{part}</span>))}
    </>
  );
}

export function WoLiegtWasPlayground() {
  const [member, setMember] = useState<Member>('getPrice');
  const c = WHERE[member];

  return (
    <div className="jskl-mini">
      <Playground
        title="Wo liegt was?"
        onReset={() => setMember('getPrice')}
        controls={<Select label="Teil der Klasse" value={member} options={MEMBERS} onChange={setMember} />}
        previewLabel="Code und Objekte"
        preview={
          <>
            <Code lines={WHERE_CODE} marked={c.lines} label="Code der Klasse" />
            <ul className="jskl-boxes" aria-label="Wo die Teile liegen">
              {BOXES.map((b) => (
                <li key={b.place} className="jskl-box" data-active={b.place === c.place ? 'true' : undefined}>
                  <p className="jskl-box-title">{b.title}</p>
                  <ul>
                    {b.items.map((it) => (
                      <li key={it.key} className={it.isPrivate ? 'jskl-private' : undefined} data-active={it.member === member ? 'true' : undefined}>
                        {it.key}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </>
        }
        result={
          <div role="status" className="jskl-result">
            <ul className="jskl-checks">
              {c.checks.map(([expr, value]) => (
                <li key={expr}>
                  <code>{expr}</code> → <code>{show(value)}</code>
                </li>
              ))}
            </ul>
            <p>
              <Ticks text={c.why} />
            </p>
          </div>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welche Methode läuft?                                                                     */
/* ------------------------------------------------------------------------------------------ */

class Item {
  price: number;
  constructor(p: number) {
    this.price = p;
  }
  getPrice() {
    return this.price;
  }
}
class Sale extends Item {
  getPrice() {
    return super.getPrice() - 500;
  }
}
class EBook extends Item {}
const gift = {
  getPrice() {
    return 2500;
  },
};

const POLY_TOP = [
  'class Product {',
  '  constructor(p) { this.price = p; }',
  '  getPrice() { return this.price; }',
  '}',
  'class Sale extends Product {',
  '  getPrice() { return super.getPrice() - 500; }',
  '}',
  'class EBook extends Product {}',
  'const gift = { getPrice() { return 2500; } };',
  '',
];

type Kind = 'product' | 'sale' | 'ebook' | 'gift';

const KINDS: { value: Kind; label: string }[] = [
  { value: 'product', label: 'new Product(4999)' },
  { value: 'sale', label: 'new Sale(1299)' },
  { value: 'ebook', label: 'new EBook(1999)' },
  { value: 'gift', label: 'gift (Objektliteral)' },
];

interface PolyCase {
  make: () => { getPrice(): number };
  line: string;
  why: string;
}

const POLY: Record<Kind, PolyCase> = {
  product: {
    make: () => new Item(4999),
    line: 'const item = new Product(4999);',
    why: '`Product.prototype` hat `getPrice`. Die Methode liefert einfach `this.price`.',
  },
  sale: {
    make: () => new Sale(1299),
    line: 'const item = new Sale(1299);',
    why: '`Sale` überschreibt `getPrice`. Über `super` ruft sie die Version von `Product` und zieht 500 ab.',
  },
  ebook: {
    make: () => new EBook(1999),
    line: 'const item = new EBook(1999);',
    why: '`EBook` hat keine eigene `getPrice`. Die Suche geht weiter zu `Product.prototype`.',
  },
  gift: {
    make: () => gift,
    line: 'const item = gift;',
    why: 'Keine Klasse, keine Vererbung. Das Objekt hat selbst ein `getPrice`, und mehr braucht der Aufruf nicht.',
  },
};

/** Namen für die Objekte auf dem Suchweg */
const NAMES = new Map<object, string>([
  [Item.prototype, 'Product.prototype'],
  [Sale.prototype, 'Sale.prototype'],
  [EBook.prototype, 'EBook.prototype'],
]);

/** Zeile (0-basiert in POLY_TOP), in der die gefundene Methode steht */
const METHOD_LINE = new Map<object, number[]>([
  [Item.prototype, [2]],
  [Sale.prototype, [5, 2]],
  [gift, [8]],
]);

/** Echte Suche: vom Objekt die Prototype Chain entlang bis zur ersten eigenen Eigenschaft getPrice */
function searchPath(item: object): { names: string[]; owner: object | null } {
  const names: string[] = [];
  let current: object | null = item;
  while (current) {
    names.push(current === item ? 'item' : (NAMES.get(current) ?? '?'));
    if (Object.hasOwn(current, 'getPrice')) return { names, owner: current };
    current = Object.getPrototypeOf(current);
  }
  return { names, owner: null };
}

export function WelcheMethodePlayground() {
  const [kind, setKind] = useState<Kind>('sale');
  const c = POLY[kind];
  const item = c.make();
  const { names, owner } = searchPath(item);
  const result = item.getPrice();
  const marked = owner ? (METHOD_LINE.get(owner) ?? []) : [];
  const lines = [...POLY_TOP, c.line, 'item.getPrice();'];

  return (
    <div className="jskl-mini">
      <Playground
        title="Welche Methode läuft?"
        onReset={() => setKind('sale')}
        controls={<Select label="Was steckt in item?" value={kind} options={KINDS} onChange={setKind} />}
        previewLabel="Code"
        preview={
          <>
            <Code lines={lines} marked={[...marked, lines.length - 1]} label="Code mit dem Aufruf item.getPrice()" />
            <ol className="jskl-path" aria-label="Suchweg für getPrice">
              {names.map((n, i) => (
                <li key={n} data-active={i === names.length - 1 ? 'true' : undefined}>
                  {n}
                  {i === names.length - 1 ? ' ✓' : ''}
                </li>
              ))}
            </ol>
          </>
        }
        result={
          <div role="status" className="jskl-result">
            <p className="jskl-answer">
              item.getPrice() → <code>{show(result)}</code>
            </p>
            <p>
              <Ticks text={c.why} />
            </p>
          </div>
        }
      />
    </div>
  );
}
