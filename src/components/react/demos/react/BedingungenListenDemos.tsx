'use client';

import { useId, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-bedingungen-listen.css';

// Zwei Demos zur Lektion „Bedingungen und Listen“. Beide rendern mit echtem React:
// Die Werte links von && und die Keys der Liste sind genau die, die im Schalter stehen.

/* ---------- && mit verschiedenen Werten ---------- */

const VALUES = [
  { value: '3', data: 3, text: '3 ist truthy. Beide Varianten zeigen das Badge.' },
  { value: '0', data: 0, text: '0 ist falsy, also liefert && die 0 selbst. React zeigt Zahlen an, auch diese.' },
  { value: 'NaN', data: NaN, text: 'NaN ist falsy und eine Zahl. && liefert NaN, und React zeigt es an.' },
  { value: "''", data: '', text: '&& liefert den leeren String. Er enthält keine Zeichen, also siehst du nichts.' },
  { value: 'null', data: null, text: '&& liefert null. Dafür zeigt React nichts an.' },
  { value: 'false', data: false, text: '&& liefert false. Dafür zeigt React nichts an.' },
] as const;

type ValueName = (typeof VALUES)[number]['value'];

const Badge = () => <span className="rbl-badge">Badge</span>;

export function AndOperatorDemo() {
  const [name, setName] = useState<ValueName>('0');
  const { data: value, text } = VALUES.find((v) => v.value === name)!;
  return (
    <MiniPlayground
      title="Was steht auf der Seite?"
      task="Wähle einen Wert für value und vergleiche die beiden Varianten."
      controls={<Segmented label="value" value={name} options={VALUES.map((v) => ({ value: v.value, label: v.value }))} onChange={setName} />}
      result={text}
      onReset={() => setName('0')}
    >
      <div className="rbl-case">
        <code>{'{value && <Badge />}'}</code>
        <p className="rbl-page">Cart {value && <Badge />}</p>
      </div>
      <div className="rbl-case">
        <code>{'{value ? <Badge /> : null}'}</code>
        <p className="rbl-page">Cart {value ? <Badge /> : null}</p>
      </div>
    </MiniPlayground>
  );
}

/* ---------- Index, ID oder Zufallswert als key ---------- */

type Product = { id: number; name: string };
type KeyMode = 'index' | 'product.id' | 'Math.random()';
type Action = 'start' | 'insert' | 'remove' | 'reverse';

const START: Product[] = [
  { id: 1, name: 'Keyboard' },
  { id: 2, name: 'Mouse' },
];
const MONITOR: Product = { id: 3, name: 'Monitor' };
const noteFor = (p: Product) => `für ${p.name}`;
const ALL_NOTES = [...START, MONITOR].map(noteFor);

const RESULTS: Record<KeyMode, Record<Action, string>> = {
  index: {
    start: 'Jeder Text steht beim richtigen Produkt. Ändere jetzt die Liste.',
    insert: 'Die Texte sind an ihrer Position geblieben, die Produkte sind nach unten gerutscht. Neu ist für React nur die letzte Zeile.',
    remove: 'React hat die letzte Zeile entfernt, samt ihrem Text. Die übrigen Texte blieben an ihrer Position.',
    reverse: 'Nur die Namen haben die Plätze getauscht. Die Texte sind an ihrer Position geblieben.',
  },
  'product.id': {
    start: 'Jeder Text steht beim richtigen Produkt. Ändere jetzt die Liste.',
    insert: 'Jeder Text ist bei seinem Produkt geblieben. Neu ist nur die Zeile für Monitor.',
    remove: 'React hat genau die Zeile für Monitor entfernt.',
    reverse: 'React hat die Zeilen samt Text verschoben.',
  },
  'Math.random()': {
    start: 'Jeder Text steht beim richtigen Produkt. Ändere jetzt die Liste.',
    insert: 'Alle Texte sind weg. Kein Key kam wieder vor, also hat React jede Zeile neu gebaut.',
    remove: 'Alle Zeilen sind wieder neu gebaut, mit leeren Feldern.',
    reverse: 'Alle Texte sind weg. Kein Key kam wieder vor, also hat React jede Zeile neu gebaut.',
  },
};

/** Der Text lebt im State der Zeile. initialNote zählt nur, wenn die Zeile neu entsteht. */
function ProductRow({ product, initialNote }: { product: Product; initialNote: string }) {
  const id = useId();
  const [note, setNote] = useState(initialNote);
  const wrong = ALL_NOTES.includes(note) && note !== noteFor(product);
  return (
    <li className="rbl-row" data-wrong={wrong || undefined}>
      <label htmlFor={id}>{product.name}</label>
      <input id={id} type="text" autoComplete="off" value={note} placeholder="Notiz" onChange={(e) => setNote(e.target.value)} />
    </li>
  );
}

function ProductRows({ products, mode, fresh }: { products: Product[]; mode: KeyMode; fresh: boolean }) {
  return (
    <ul className="rbl-list">
      {products.map((product, index) => (
        <ProductRow
          key={mode === 'index' ? index : mode === 'product.id' ? product.id : Math.random()}
          product={product}
          initialNote={fresh ? noteFor(product) : ''}
        />
      ))}
    </ul>
  );
}

const rowsCode = (mode: KeyMode) => `<ul>
  {products.map((product${mode === 'index' ? ', index' : ''}) => (
    <ProductRow
      key={${mode}}
      product={product}
    />
  ))}
</ul>`;

export function ListKeyDemo() {
  const [mode, setMode] = useState<KeyMode>('index');
  const [products, setProducts] = useState(START);
  const [action, setAction] = useState<Action>('start');
  const [run, setRun] = useState(0);

  const restart = (next: KeyMode) => {
    setMode(next);
    setProducts(START);
    setAction('start');
    setRun(run + 1);
  };
  const hasMonitor = products.includes(MONITOR);
  const toggleMonitor = () => {
    setProducts(hasMonitor ? products.filter((p) => p !== MONITOR) : [MONITOR, ...products]);
    setAction(hasMonitor ? 'remove' : 'insert');
  };
  const reverse = () => {
    setProducts([...products].reverse());
    setAction('reverse');
  };

  return (
    <MiniPlayground
      title="Wohin gehört der Text?"
      task="Ändere die Liste und achte auf die Notizen. Wechsle dann den key."
      controls={
        <Segmented
          label="key"
          value={mode}
          options={[
            { value: 'index', label: 'index' },
            { value: 'product.id', label: 'product.id' },
            { value: 'Math.random()', label: 'Math.random()' },
          ]}
          onChange={restart}
        />
      }
      result={RESULTS[mode][action]}
      details={[{ label: 'Code', content: <MiniCode code={rowsCode(mode)} lang="text" label="Die Liste" /> }]}
      onReset={() => restart('index')}
    >
      <div className="rbl-actions">
        <button type="button" onClick={toggleMonitor}>
          {hasMonitor ? 'Monitor entfernen' : 'Monitor oben einfügen'}
        </button>
        <button type="button" onClick={reverse}>
          Umdrehen
        </button>
      </div>
      {/* Neuer key bei jedem Neustart: Die ganze Liste beginnt von vorn */}
      <ProductRows key={run} products={products} mode={mode} fresh={action === 'start'} />
    </MiniPlayground>
  );
}
