'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-arrow-functions-this.css';

/*
 * Demo für javascript/arrow-functions-this: „Arrow oder normal?“
 * Fünf feste Situationen, jeweils als reguläre Funktion und als Arrow Function. Keine Eingaben der
 * Besucher, nichts wird aus Text ausgeführt. Das Ergebnis berechnet der fest eingebaute Code unten,
 * der genau dem angezeigten Code entspricht. Jede Szene läuft in einer Funktion mit 'use strict',
 * die ohne this-Wert aufgerufen wird: so wie die oberste Ebene eines ES-Moduls (this ist undefined).
 * Alle zehn Fälle sind zusätzlich mit Node.js als Modul nachgeprüft.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type Ctx = any;

type Situation = 'method' | 'callback' | 'field' | 'ctor' | 'proto';
type Kind = 'normal' | 'arrow';

interface Case {
  code: string[];
  /** Zeile (0-basiert), in der die Funktion steht */
  mark: number;
  run: () => unknown;
  /** Kurze Begründung, höchstens 120 Zeichen */
  why: string;
}

const CASES: Record<Situation, Record<Kind, Case>> = {
  method: {
    normal: {
      code: ['const cart = {', '  total: 4999,', '  getTotal() {', '    return this.total;', '  },', '};', 'cart.getTotal();'],
      mark: 2,
      run: function (this: Ctx) {
        'use strict';
        const cart = {
          total: 4999,
          getTotal() {
            return this.total;
          },
        };
        return cart.getTotal();
      },
      why: 'Methodenaufruf: `this` ist das Objekt vor dem Punkt, also `cart`.',
    },
    arrow: {
      code: ['const cart = {', '  total: 4999,', '  getTotal: () => this.total,', '};', 'cart.getTotal();'],
      mark: 2,
      run: function (this: Ctx) {
        'use strict';
        const cart = { total: 4999, getTotal: () => this.total };
        return cart.getTotal();
      },
      why: 'Ein Objektliteral ist kein Scope. `this` kommt von außen, und dort ist es im Modul `undefined`.',
    },
  },
  callback: {
    normal: {
      code: [
        'const cart = {',
        "  currency: 'EUR',",
        '  prices: [4999, 1299],',
        '  format() {',
        '    return this.prices.map(function (p) {',
        '      return `${p / 100} ${this.currency}`;',
        '    });',
        '  },',
        '};',
        'cart.format();',
      ],
      mark: 4,
      run: function (this: Ctx) {
        'use strict';
        const cart = {
          currency: 'EUR',
          prices: [4999, 1299],
          format() {
            return this.prices.map(function (this: Ctx, p: number) {
              return `${p / 100} ${this.currency}`;
            });
          },
        };
        return cart.format();
      },
      why: '`map` ruft die Funktion ohne Objekt auf. Ihr eigenes `this` ist im Strict Mode `undefined`.',
    },
    arrow: {
      code: [
        'const cart = {',
        "  currency: 'EUR',",
        '  prices: [4999, 1299],',
        '  format() {',
        '    return this.prices.map(',
        '      (p) => `${p / 100} ${this.currency}`,',
        '    );',
        '  },',
        '};',
        'cart.format();',
      ],
      mark: 5,
      run: function (this: Ctx) {
        'use strict';
        const cart = {
          currency: 'EUR',
          prices: [4999, 1299],
          format() {
            return this.prices.map((p: number) => `${p / 100} ${this.currency}`);
          },
        };
        return cart.format();
      },
      why: 'Die Arrow Function hat kein eigenes `this`. Sie nimmt das von `format`, also `cart`.',
    },
  },
  field: {
    normal: {
      code: [
        'class SearchBox {',
        "  query = 'keyboard';",
        '  onSubmit() {',
        '    return this.query;',
        '  }',
        '}',
        'const box = new SearchBox();',
        'const handler = box.onSubmit;',
        'handler();',
      ],
      mark: 2,
      run: function (this: Ctx) {
        'use strict';
        class SearchBox {
          query = 'keyboard';
          onSubmit() {
            return this.query;
          }
        }
        const box = new SearchBox();
        const handler = box.onSubmit;
        return (handler as Ctx)();
      },
      why: '`handler()` hat kein Objekt vor dem Punkt. Klassen sind strict, `this` ist `undefined`.',
    },
    arrow: {
      code: [
        'class SearchBox {',
        "  query = 'keyboard';",
        '  onSubmit = () => this.query;',
        '}',
        'const box = new SearchBox();',
        'const handler = box.onSubmit;',
        'handler();',
      ],
      mark: 2,
      run: function (this: Ctx) {
        'use strict';
        class SearchBox {
          query = 'keyboard';
          onSubmit = () => this.query;
        }
        const box = new SearchBox();
        const handler = box.onSubmit;
        return handler();
      },
      why: 'Das Feld entsteht beim Erzeugen der Instanz. Die Arrow Function nimmt dieses `this`: die Instanz.',
    },
  },
  ctor: {
    normal: {
      code: ['function Product(name) {', '  this.name = name;', '}', "const p = new Product('Keyboard');", 'p.name;'],
      mark: 0,
      run: function (this: Ctx) {
        'use strict';
        function Product(this: Ctx, name: string) {
          this.name = name;
        }
        const p = new (Product as Ctx)('Keyboard');
        return p.name;
      },
      why: '`new` legt ein neues Objekt an und übergibt es der Funktion als `this`.',
    },
    arrow: {
      code: ['const Product = (name) => {', '  this.name = name;', '};', "const p = new Product('Keyboard');", 'p.name;'],
      mark: 0,
      run: function (this: Ctx) {
        'use strict';
        const Product = (name: string) => {
          this.name = name;
        };
        const p = new (Product as Ctx)('Keyboard');
        return p.name;
      },
      why: 'Arrow Functions sind keine Konstruktoren. `new` wirft sofort, der Rumpf läuft nie.',
    },
  },
  proto: {
    normal: {
      code: [
        'function Product(price) {',
        '  this.price = price;',
        '}',
        'Product.prototype.format = function () {',
        '  return `${this.price / 100} €`;',
        '};',
        'new Product(4999).format();',
      ],
      mark: 3,
      run: function (this: Ctx) {
        'use strict';
        function Product(this: Ctx, price: number) {
          this.price = price;
        }
        Product.prototype.format = function (this: Ctx) {
          return `${this.price / 100} €`;
        };
        return new (Product as Ctx)(4999).format();
      },
      why: 'Aufruf über die Instanz: `this` ist das neue Produkt, auch wenn die Methode im Prototyp liegt.',
    },
    arrow: {
      code: [
        'function Product(price) {',
        '  this.price = price;',
        '}',
        'Product.prototype.format = () =>',
        '  `${this.price / 100} €`;',
        'new Product(4999).format();',
      ],
      mark: 3,
      run: function (this: Ctx) {
        'use strict';
        function Product(this: Ctx, price: number) {
          this.price = price;
        }
        Product.prototype.format = () => `${this.price / 100} €`;
        return new (Product as Ctx)(4999).format();
      },
      why: 'Die Arrow Function steht auf oberster Ebene. Ihr `this` kommt von dort: im Modul `undefined`.',
    },
  },
};

const SITUATIONS: { value: Situation; label: string }[] = [
  { value: 'method', label: 'Objektmethode' },
  { value: 'callback', label: 'Callback in Methode' },
  { value: 'field', label: 'Klassenfeld als Handler' },
  { value: 'ctor', label: 'Konstruktor mit new' },
  { value: 'proto', label: 'Prototyp-Methode' },
];

const KINDS: { value: Kind; label: string }[] = [
  { value: 'normal', label: 'regulär' },
  { value: 'arrow', label: 'Arrow' },
];

/** Wert so anzeigen, wie die Konsole ihn zeigt */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return `[${v.map(show).join(', ')}]`;
  return String(v);
}

interface Outcome {
  ok: boolean;
  text: string;
}

function evaluate(c: Case): Outcome {
  try {
    // Aufruf ohne this-Wert: im Strict Mode ist this dann undefined (wie oben im Modul)
    const value = c.run.call(undefined);
    return { ok: true, text: show(value) };
  } catch (e) {
    return { ok: false, text: e instanceof Error ? e.name : 'Fehler' };
  }
}

/** `code` in Erklärungen als <code> */
function rich(s: string) {
  return s.split('`').map((part, i) => (i % 2 === 1 ? <code key={i}>{part}</code> : part));
}

export function ArrowOrNormalPlayground() {
  const [situation, setSituation] = useState<Situation>('callback');
  const [kind, setKind] = useState<Kind>('normal');
  const c = CASES[situation][kind];
  const out = evaluate(c);
  return (
    <div className="jsaf-mini">
      <Playground
        title="Arrow oder normal?"
        onReset={() => {
          setSituation('callback');
          setKind('normal');
        }}
        controls={
          <>
            <Select label="Situation" value={situation} options={SITUATIONS} onChange={setSituation} />
            <Segmented label="Funktion" value={kind} options={KINDS} onChange={setKind} />
          </>
        }
        previewLabel="Code"
        preview={
          <pre className="jsaf-code" aria-label="Beispielcode, läuft als Modul">
            {c.code.map((line, i) => (
              <code key={i} className="jsaf-line" data-mark={i === c.mark ? 'true' : undefined}>
                {line}
              </code>
            ))}
          </pre>
        }
        result={
          <div className="jsaf-result" role="status">
            <p>
              <span className="jsaf-out" data-ok={out.ok ? 'true' : 'false'}>
                {out.ok ? 'Ergebnis' : 'Fehler'}: <code>{out.text}</code>
              </span>{' '}
              <span className="jsaf-verdict">{out.ok ? '(passt)' : '(passt nicht)'}</span>
            </p>
            <p>{rich(c.why)}</p>
          </div>
        }
        note="Läuft als Modul (Strict Mode). In einem klassischen Skript gäbe es teils undefined oder NaN statt TypeError."
      />
    </div>
  );
}
