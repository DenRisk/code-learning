'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-reine-komponenten-strictmode.css';

// Drei kleine Demos zur Lektion „Reine Komponenten und StrictMode“.
// 1 und 2 sind echtes React mit bewusst unreinen Komponenten. 3 ist ein Modell des doppelten Aufrufs.
// Beide echten Demos starten mit der reinen Fassung, damit Server-HTML und erster Render sicher gleich sind.

/* ---------- 1. Zähler außerhalb der Komponente ---------- */

type Source = 'prop' | 'outside';

// Bewusst falsch: Die Komponente ändert beim Rendern eine Variable, die ihr nicht gehört.
let position = 0;
function CountingLine({ name }: { name: string }) {
  position = position + 1;
  return (
    <li>
      <strong>{position}.</strong> {name}
    </li>
  );
}

function PureLine({ position, name }: { position: number; name: string }) {
  return (
    <li>
      <strong>{position}.</strong> {name}
    </li>
  );
}

const CART = ['Keyboard', 'Mouse', 'Monitor'];

const LINE_CODE: Record<Source, string> = {
  prop: `function ReceiptLine({ position, name }: Props) {
  return <li>{position}. {name}</li>;
}

{cart.map((name, index) => (
  <ReceiptLine
    key={name}
    position={index + 1}
    name={name}
  />
))}`,
  outside: `let position = 0;

function ReceiptLine({ name }: Props) {
  position = position + 1; // falsch
  return <li>{position}. {name}</li>;
}

{cart.map((name) => (
  <ReceiptLine key={name} name={name} />
))}`,
};

export function UnreinerZaehlerDemo() {
  const [source, setSource] = useState<Source>('prop');
  const [renders, setRenders] = useState(0);

  const restart = (next: Source) => {
    position = 0; // im Handler erlaubt
    setSource(next);
    setRenders(0);
  };

  return (
    <MiniPlayground
      title="Der Zähler neben der Komponente"
      task="Rendere neu. Wechsle dann zur Variable und rendere noch einmal neu."
      onReset={() => restart('prop')}
      controls={
        <Segmented
          label="Die Nummer kommt aus"
          value={source}
          onChange={restart}
          options={[
            { value: 'prop', label: 'einer Prop' },
            { value: 'outside', label: 'einer Variable außen' },
          ]}
        />
      }
      result={
        source === 'prop' ? (
          <>Gleiche Props, gleiche Nummern. Die Komponente ist rein, du kannst beliebig oft neu rendern.</>
        ) : renders === 0 ? (
          <>Die Komponente zählt jetzt selbst mit. Rendere neu und achte auf die Nummern.</>
        ) : (
          <>
            Gleiche Props, <strong>andere Nummern</strong>. Die Variable behält ihren Stand, und jeder Render zählt weiter.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LINE_CODE[source]} label="Gekürzter Code der Demo" /> }]}
    >
      <ul className="rksm-list">
        {CART.map((name, index) => (source === 'prop' ? <PureLine key={name} position={index + 1} name={name} /> : <CountingLine key={name} name={name} />))}
      </ul>
      <button type="button" className="rksm-btn" onClick={() => setRenders(renders + 1)}>
        Neu rendern
      </button>
      <Facts items={[{ label: 'Neu gerendert', value: `${renders}-mal` }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. sort auf einer Prop ---------- */

interface Product {
  name: string;
  price: number;
}
type SortMode = 'copy' | 'sort';

const createProducts = (): Product[] => [
  { name: 'Monitor', price: 19999 },
  { name: 'Mouse', price: 1999 },
  { name: 'Keyboard', price: 4999 },
];

const euro = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

function ProductList({ products }: { products: Product[] }) {
  return (
    <ol className="rksm-list">
      {products.map((p) => (
        <li key={p.name}>
          <span>{p.name}</span> <small>{euro(p.price)}</small>
        </li>
      ))}
    </ol>
  );
}

function CheapList({ products, mode }: { products: Product[]; mode: SortMode }) {
  // Bewusst falsch bei 'sort': verändert das Array der Elternkomponente
  const list = mode === 'sort' ? products : [...products];
  return <ProductList products={list.sort((a, b) => a.price - b.price)} />;
}

const SORT_CODE: Record<SortMode, string> = {
  copy: `function CheapList({ products }: Props) {
  const sorted = [...products].sort(byPrice);
  return <ProductList products={sorted} />;
}

<ProductList products={products} />
<CheapList products={products} />`,
  sort: `function CheapList({ products }: Props) {
  const sorted = products.sort(byPrice); // falsch
  return <ProductList products={sorted} />;
}

<ProductList products={products} />
<CheapList products={products} />`,
};

export function SortiertePropDemo() {
  const [mode, setMode] = useState<SortMode>('copy');
  const [products, setProducts] = useState(createProducts);
  const [renders, setRenders] = useState(0);

  const restart = (next: SortMode) => {
    setMode(next);
    setProducts(createProducts());
    setRenders(0);
  };

  return (
    <MiniPlayground
      title="Zwei Listen, ein Array"
      task="Wechsle zu products.sort und rendere einmal neu. Beobachte die linke Liste."
      onReset={() => restart('copy')}
      controls={
        <Segmented
          label="Die rechte Liste sortiert mit"
          value={mode}
          onChange={restart}
          options={[
            { value: 'copy', label: '[...products].sort' },
            { value: 'sort', label: 'products.sort' },
          ]}
        />
      }
      result={
        mode === 'copy' ? (
          <>Die rechte Liste sortiert eine Kopie. Die linke behält ihre Reihenfolge, egal wie oft du renderst.</>
        ) : renders === 0 ? (
          <>Noch sieht alles richtig aus. Das gemeinsame Array ist aber schon umsortiert.</>
        ) : (
          <>
            Jetzt ist auch die linke Liste nach Preis sortiert. <strong>Die rechte hat ihr Array verändert.</strong>
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SORT_CODE[mode]} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rksm-pair">
        <div>
          <p className="rksm-name">Neu im Shop</p>
          <ProductList products={products} />
        </div>
        <div>
          <p className="rksm-name">Günstig zuerst</p>
          <CheapList products={products} mode={mode} />
        </div>
      </div>
      <button type="button" className="rksm-btn" onClick={() => setRenders(renders + 1)}>
        Neu rendern
      </button>
    </MiniPlayground>
  );
}

/* ---------- 3. Modell: dieselbe Funktion zweimal aufrufen ---------- */

type CaseId = 'local' | 'counter' | 'random' | 'sort';

interface Outcome {
  first: string;
  second: string;
  /** Wurde etwas verändert, das es vor dem Aufruf schon gab? */
  changed: boolean;
}

const CASES: Record<CaseId, { label: string; code: string; run: () => Outcome }> = {
  local: {
    label: 'Neues Array füllen',
    code: `function CartText({ names }) {
  const parts = [];
  for (const n of names) parts.push(n);
  return <p>{parts.join(', ')}</p>;
}`,
    run: () => {
      const names = ['Keyboard', 'Mouse'];
      const before = names.join();
      const call = () => {
        const parts: string[] = [];
        for (const name of names) parts.push(name);
        return parts.join(', ');
      };
      return { first: call(), second: call(), changed: names.join() !== before };
    },
  },
  counter: {
    label: 'Zähler außerhalb',
    code: `let position = 0;
function ReceiptLine({ name }) {
  position = position + 1;
  return <p>{position}. {name}</p>;
}`,
    run: () => {
      let outside = 0;
      const call = () => {
        outside = outside + 1;
        return `${outside}. Keyboard`;
      };
      return { first: call(), second: call(), changed: outside !== 0 };
    },
  },
  random: {
    label: 'Math.random()',
    code: `function OrderNumber() {
  const id = Math.random();
  return <p>{id.toFixed(6)}</p>;
}`,
    run: () => {
      const call = () => Math.random().toFixed(6);
      return { first: call(), second: call(), changed: false };
    },
  },
  sort: {
    label: 'Prop sortieren',
    code: `function CartText({ names }) {
  names.sort();
  return <p>{names.join(', ')}</p>;
}`,
    run: () => {
      const names = ['Mouse', 'Keyboard'];
      const before = names.join();
      const call = () => {
        names.sort();
        return names.join(', ');
      };
      return { first: call(), second: call(), changed: names.join() !== before };
    },
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((value) => ({ value, label: CASES[value].label }));

export function ZweiterAufrufDemo() {
  const [id, setId] = useState<CaseId>('local');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const current = CASES[id];
  const same = outcome !== null && outcome.first === outcome.second;

  const choose = (next: CaseId) => {
    setId(next);
    setOutcome(null);
  };

  return (
    <MiniPlayground
      title="Was der zweite Aufruf verrät"
      task="Vereinfachtes Modell: Rate erst, ob die Komponente rein ist. Rufe sie dann zweimal auf."
      onReset={() => choose('local')}
      controls={<Select label="Komponente" value={id} onChange={choose} options={CASE_OPTIONS} />}
      result={
        outcome === null ? (
          <>Beide Aufrufe bekommen dieselben Props.</>
        ) : !same ? (
          <>
            <strong>Unrein.</strong> Dieselben Props ergeben zwei verschiedene Ergebnisse.
          </>
        ) : outcome.changed ? (
          <>
            <strong>Unrein.</strong> Das Ergebnis ist gleich, aber die Prop ist umsortiert. Der zweite Aufruf allein verrät das nicht.
          </>
        ) : (
          <>
            <strong>Rein.</strong> Gleiches Ergebnis, und außerhalb hat sich nichts geändert.
          </>
        )
      }
    >
      <pre className="rksm-code" tabIndex={0} role="region" aria-label="Code der Komponente">
        <code>{current.code}</code>
      </pre>
      <button type="button" className="rksm-btn" onClick={() => setOutcome(current.run())}>
        Zweimal aufrufen
      </button>
      <Facts
        items={[
          { label: '1. Aufruf', value: outcome?.first ?? '–' },
          { label: '2. Aufruf', value: outcome?.second ?? '–', tone: outcome === null ? undefined : same ? 'good' : 'bad' },
          {
            label: 'Außerhalb verändert',
            value: outcome === null ? '–' : outcome.changed ? 'ja' : 'nein',
            tone: outcome === null ? undefined : outcome.changed ? 'bad' : 'good',
          },
        ]}
      />
    </MiniPlayground>
  );
}
