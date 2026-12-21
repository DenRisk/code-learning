'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-prototypen-vererbung.css';

/*
 * Demo für javascript/prototypen-vererbung: „Wo wird die Eigenschaft gefunden?“
 * Drei fest vorgegebene Objekte (Object.create mit Prototyp, Konstruktorfunktion mit new, Objekt ohne
 * Prototyp) und sechs fest vorgegebene Eigenschaftsnamen. Keine Eingaben der Besucher, nichts wird aus
 * Text ausgeführt. Die Kette wird mit Object.getPrototypeOf und Object.hasOwn an den echten Objekten
 * abgelaufen, das Ergebnis ist der echte Zugriff obj[prop]. Alle 18 Fälle sind zusätzlich mit Node.js
 * nachgeprüft.
 */

/* ---------- Die drei Objekte, genau wie im angezeigten Code ---------- */

const productBase = {
  currency: 'EUR',
  format(this: { name: string; currency: string }) {
    return `${this.name}: ${this.currency}`;
  },
};
const keyboard = Object.create(productBase) as Record<string, unknown>;
keyboard.name = 'Keyboard';
keyboard.currency = 'USD';

interface ProductLike {
  name: string;
}
function Product(this: ProductLike, name: string) {
  this.name = name;
}
Product.prototype.format = function (this: ProductLike) {
  return this.name;
};
const ProductCtor = Product as unknown as new (name: string) => ProductLike;
const ebook = new ProductCtor('JS Guide');

const filters = Object.create(null) as Record<string, unknown>;
filters.category = 'keyboards';

type Target = 'keyboard' | 'ebook' | 'filters';
type Prop = 'name' | 'currency' | 'format' | 'toString' | 'constructor' | 'color';

const TARGETS: Record<Target, object> = { keyboard, ebook, filters };

const NAMES = new Map<object, string>([
  [keyboard, 'keyboard'],
  [productBase, 'productBase'],
  [ebook, 'ebook'],
  [Product.prototype, 'Product.prototype'],
  [filters, 'filters'],
  [Object.prototype, 'Object.prototype'],
]);

const CODE: Record<Target, string> = {
  keyboard: `// productBase = { currency: 'EUR', format }
const keyboard = Object.create(productBase);
keyboard.name = 'Keyboard';
keyboard.currency = 'USD';`,
  ebook: `function Product(name) { this.name = name; }
Product.prototype.format = function () { … };
const ebook = new Product('JS Guide');`,
  filters: `const filters = Object.create(null);
filters.category = 'keyboards';`,
};

const TARGET_OPTIONS: { value: Target; label: string }[] = [
  { value: 'keyboard', label: 'keyboard' },
  { value: 'ebook', label: 'ebook' },
  { value: 'filters', label: 'filters' },
];
const PROPS: Prop[] = ['name', 'currency', 'format', 'toString', 'constructor', 'color'];
const PROP_OPTIONS = PROPS.map((p) => ({ value: p, label: p }));

type Status = 'found' | 'miss' | 'shadowed' | 'skipped';
interface Level {
  name: string;
  keys: string;
  status: Status;
}

/** Eigene Eigenschaften eines Glieds; bei vielen nur die gesuchte (falls vorhanden) plus Anzahl */
function ownKeys(level: object, prop: Prop): string {
  const names = Object.getOwnPropertyNames(level);
  if (names.length <= 3) return names.length ? names.join(', ') : '(keine)';
  return names.includes(prop) ? `${prop}, … (${names.length})` : `… (${names.length})`;
}

/** Die Kette ablaufen, wie der Property Lookup es tut */
function walk(obj: object, prop: Prop) {
  const levels: Level[] = [];
  let foundAt: string | null = null;
  for (let level: object | null = obj; level !== null; level = Object.getPrototypeOf(level) as object | null) {
    const own = Object.hasOwn(level, prop);
    let status: Status;
    if (foundAt === null) status = own ? 'found' : 'miss';
    else status = own ? 'shadowed' : 'skipped';
    if (own && foundAt === null) foundAt = NAMES.get(level) ?? '?';
    levels.push({ name: NAMES.get(level) ?? '?', keys: ownKeys(level, prop), status });
  }
  // Der echte Zugriff, unabhängig von der Anzeige oben
  const value = (obj as Record<string, unknown>)[prop];
  return { levels, foundAt, value };
}

/** Werte so anzeigen, wie die Konsole sie ungefähr zeigt */
function show(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'function') return value.name ? `ƒ ${value.name}` : 'ƒ (Funktion)';
  return String(value);
}

const TAG: Record<Status, string> = {
  found: 'gefunden',
  miss: 'nicht hier',
  shadowed: 'überdeckt',
  skipped: '',
};

export function PrototypeLookupPlayground() {
  const [target, setTarget] = useState<Target>('keyboard');
  const [prop, setProp] = useState<Prop>('currency');

  const { levels, foundAt, value } = walk(TARGETS[target], prop);
  const steps = levels.findIndex((l) => l.status === 'found');
  const shadowed = levels.find((l) => l.status === 'shadowed');

  let why: string;
  if (foundAt === null) why = 'In keinem Glied, die Suche endet bei null. Kein Fehler.';
  else if (steps === 0) why = 'Eigene Eigenschaft, die Suche stoppt sofort.';
  else why = `Geerbt, gefunden ${steps} ${steps === 1 ? 'Glied' : 'Glieder'} weiter oben.`;
  if (shadowed) why += ` In ${shadowed.name} überdeckt.`;

  return (
    <div className="jsproto-mini">
      <Playground
        title="Wo wird die Eigenschaft gefunden?"
        onReset={() => {
          setTarget('keyboard');
          setProp('currency');
        }}
        controls={
          <div className="jsproto-selects">
            <Select label="Objekt" value={target} options={TARGET_OPTIONS} onChange={setTarget} />
            <Select label="Eigenschaft" value={prop} options={PROP_OPTIONS} onChange={setProp} />
          </div>
        }
        previewLabel="Code und Prototype Chain"
        preview={
          <div className="jsproto-stage">
            <pre className="jsproto-code" aria-label="Code" tabIndex={0}>
              <code>
                {CODE[target]}
                {'\n'}
                <mark className="jsproto-line">{`${target}.${prop};`}</mark>
              </code>
            </pre>
            <ol className="jsproto-chain" aria-label={`Prototype Chain von ${target}`}>
              {levels.map((l, i) => (
                <li key={l.name} className="jsproto-level" data-status={l.status}>
                  {i > 0 && (
                    <span className="jsproto-arrow" aria-hidden="true">
                      ↓ [[Prototype]]
                    </span>
                  )}
                  <p className="jsproto-box">
                    <code className="jsproto-name">{l.name}</code>
                    <code className="jsproto-keys">{l.keys}</code>
                    {TAG[l.status] && <span className="jsproto-tag">{TAG[l.status]}</span>}
                  </p>
                </li>
              ))}
              <li className="jsproto-level" data-status={foundAt === null ? 'end' : 'skipped'}>
                <span className="jsproto-arrow" aria-hidden="true">
                  ↓ [[Prototype]]
                </span>
                <p className="jsproto-end">
                  <code>null</code>
                  {foundAt === null && <span className="jsproto-tag">Ende der Suche</span>}
                </p>
              </li>
            </ol>
          </div>
        }
        result={
          <div role="status" className="jsproto-result">
            <p>
              <code>
                {target}.{prop}
              </code>{' '}
              → <code className="jsproto-value">{show(value)}</code>. {why}
            </p>
          </div>
        }
      />
    </div>
  );
}
