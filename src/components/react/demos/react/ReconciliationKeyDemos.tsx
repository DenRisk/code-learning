'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-reconciliation-key.css';

// Drei kleine Demos zur Lektion „Reconciliation und key“. State und DOM-Knoten sind echt, nichts ist nachgebaut.

/* ---------- 1. Was bleibt, was entsteht neu? ---------- */

type Change = 'prop' | 'parent' | 'key';

interface PickerProps {
  sale?: boolean;
  /** Meldet das echte DOM-Element nach dem Einhängen */
  onNode: (node: HTMLElement) => void;
  onQuantity: (quantity: number) => void;
}

function QuantityPicker({ sale = false, onNode, onQuantity }: PickerProps) {
  const [quantity, setQuantity] = useState(1);
  const box = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (box.current) onNode(box.current);
  }, [onNode]);
  return (
    <p className="rrk-picker" ref={box}>
      <span>
        Menge <output>{quantity}</output>
        {sale && <span className="rrk-sale">Angebot</span>}
      </span>
      <button
        type="button"
        className="rrk-btn"
        onClick={() => {
          setQuantity(quantity + 1);
          onQuantity(quantity + 1);
        }}
      >
        Menge +1
      </button>
    </p>
  );
}

const CHANGES: Record<Change, { off: string; on: string; code: string }> = {
  prop: {
    off: '<div><QuantityPicker /></div>',
    on: '<div><QuantityPicker sale /></div>',
    code: `<div>
  {on ? <QuantityPicker sale /> : <QuantityPicker />}
</div>`,
  },
  parent: {
    off: '<div><QuantityPicker /></div>',
    on: '<section><QuantityPicker /></section>',
    code: `{on ? (
  <section><QuantityPicker /></section>
) : (
  <div><QuantityPicker /></div>
)}`,
  },
  key: {
    off: '<QuantityPicker key="a" />',
    on: '<QuantityPicker key="b" />',
    code: `<div>
  <QuantityPicker key={on ? 'b' : 'a'} />
</div>`,
  },
};

export function BleibtOderNeuDemo() {
  const [run, setRun] = useState(0);
  const [change, setChange] = useState<Change>('prop');
  const [on, setOn] = useState(false);
  const [quantity, setQuantity] = useState(1);
  /** Menge direkt vor dem letzten Umschalten */
  const [before, setBefore] = useState<number | null>(null);
  const [nodeCount, setNodeCount] = useState(0);
  const lastNode = useRef<HTMLElement | null>(null);

  // Zählt nur wirklich neue Elemente. Ein zweiter Effect-Lauf im StrictMode meldet dasselbe Element.
  const handleNode = useCallback((node: HTMLElement) => {
    if (node === lastNode.current) return;
    lastNode.current = node;
    setNodeCount((n) => n + 1);
  }, []);

  const restart = (next: Change) => {
    setChange(next);
    setOn(false);
    setQuantity(1);
    setBefore(null);
    setNodeCount(0);
    setRun(run + 1);
  };
  const toggle = () => {
    setBefore(quantity);
    if (change !== 'prop') setQuantity(1);
    setOn(!on);
  };

  const picker = { onNode: handleNode, onQuantity: setQuantity };
  const lines = CHANGES[change];
  let view;
  if (change === 'prop') view = <div>{on ? <QuantityPicker sale {...picker} /> : <QuantityPicker {...picker} />}</div>;
  else if (change === 'parent')
    view = on ? (
      <section>
        <QuantityPicker {...picker} />
      </section>
    ) : (
      <div>
        <QuantityPicker {...picker} />
      </div>
    );
  else
    view = (
      <div>
        <QuantityPicker key={on ? 'b' : 'a'} {...picker} />
      </div>
    );

  let result;
  if (before === null) result = <>Erhöhe zuerst die Menge. Nach dem Umschalten siehst du, ob sie bleibt.</>;
  else if (change === 'prop')
    result = (
      <>
        Gleicher Typ, gleiche Stelle: Menge <strong>{quantity}</strong> und DOM-Knoten sind geblieben. Nur die Prop ist anders.
      </>
    );
  else {
    const why = change === 'parent' ? 'Das Elternelement hat einen anderen Typ' : 'Der key ist ein anderer';
    result = (
      <>
        {why}. React hat den alten Zähler{before > 1 && <> mit Menge <strong>{before}</strong></>} entfernt und einen neuen gebaut.
      </>
    );
  }

  return (
    <MiniPlayground
      title="Bleibt oder neu?"
      task="Erhöhe die Menge und schalte um. Wechsle dann, was sich ändert."
      onReset={() => restart('prop')}
      controls={
        <Segmented
          label="Beim Umschalten ändert sich"
          value={change}
          onChange={restart}
          options={[
            { value: 'prop', label: 'eine Prop' },
            { value: 'parent', label: 'der Eltern-Tag' },
            { value: 'key', label: 'der key' },
          ]}
        />
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={lines.code} label="Gekürzter Code der Demo" /> }]}
    >
      <p className="rrk-now">
        <span>Gerade gerendert</span>
        <code>{on ? lines.on : lines.off}</code>
      </p>
      <div className="rrk-card">
        <div key={run}>{view}</div>
        <button type="button" className="rrk-btn rrk-main" onClick={toggle}>
          Umschalten
        </button>
      </div>
      <Facts items={[{ label: 'DOM-Knoten des Zählers', value: nodeCount > 1 ? `Nr. ${nodeCount}` : 'Nr. 1, der erste' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Zwei Zweige, verrutschte Plätze ---------- */

type Shipping = 'standard' | 'express';
type Layout = 'branches' | 'and';

function ShippingForm({ onPick }: { onPick: (value: Shipping) => void }) {
  const [shipping, setShipping] = useState<Shipping>('standard');
  return (
    <Segmented
      label="Versand"
      value={shipping}
      onChange={(value) => {
        setShipping(value);
        onPick(value);
      }}
      options={[
        { value: 'standard', label: 'Standard' },
        { value: 'express', label: 'Express' },
      ]}
    />
  );
}

const HINT = <p className="rrk-hint">Heute dauert der Versand länger.</p>;

const LAYOUT_CODE: Record<Layout, string> = {
  branches: `if (showHint) {
  return (
    <div>
      <p>Heute dauert der Versand länger.</p>
      <ShippingForm />
    </div>
  );
}
return (
  <div>
    <ShippingForm />
  </div>
);`,
  and: `return (
  <div>
    {showHint && <p>Heute dauert der Versand länger.</p>}
    <ShippingForm />
  </div>
);`,
};

function Checkout({ layout, showHint, onPick }: { layout: Layout; showHint: boolean; onPick: (value: Shipping) => void }) {
  if (layout === 'and') {
    return (
      <div className="rrk-checkout">
        {showHint && HINT}
        <ShippingForm onPick={onPick} />
      </div>
    );
  }
  // Bewusst ungünstig: Mit Hinweis steht das Formular an Platz 2, ohne Hinweis an Platz 1
  if (showHint) {
    return (
      <div className="rrk-checkout">
        {HINT}
        <ShippingForm onPick={onPick} />
      </div>
    );
  }
  return (
    <div className="rrk-checkout">
      <ShippingForm onPick={onPick} />
    </div>
  );
}

export function VerrutschterPlatzDemo() {
  const [run, setRun] = useState(0);
  const [layout, setLayout] = useState<Layout>('branches');
  const [showHint, setShowHint] = useState(false);
  const [shipping, setShipping] = useState<Shipping>('standard');
  const [outcome, setOutcome] = useState<'start' | 'lost' | 'kept' | 'nothing'>('start');

  const restart = (next: Layout) => {
    setLayout(next);
    setShowHint(false);
    setShipping('standard');
    setOutcome('start');
    setRun(run + 1);
  };
  const toggle = () => {
    setShowHint(!showHint);
    if (shipping === 'standard') setOutcome('nothing');
    else if (layout === 'and') setOutcome('kept');
    else {
      setOutcome('lost');
      setShipping('standard');
    }
  };
  const slots =
    layout === 'and'
      ? [showHint ? '<p>' : 'false', '<ShippingForm>']
      : showHint
        ? ['<p>', '<ShippingForm>']
        : ['<ShippingForm>', 'leer'];

  return (
    <MiniPlayground
      title="Die Auswahl springt zurück"
      task="Wähle Express und zeige dann den Hinweis. Wechsle danach den Code."
      onReset={() => restart('branches')}
      controls={
        <Segmented
          label="Code"
          value={layout}
          onChange={restart}
          options={[
            { value: 'branches', label: 'zwei return' },
            { value: 'and', label: 'showHint &&' },
          ]}
        />
      }
      result={
        outcome === 'lost' ? (
          <>Express ist weg. Das Formular ist auf einen anderen Platz gerutscht, also hat React es neu gebaut.</>
        ) : outcome === 'kept' ? (
          <>Express bleibt. Das Formular steht mit und ohne Hinweis an Platz 2.</>
        ) : outcome === 'nothing' ? (
          <>Wähle zuerst Express. Sonst fällt nicht auf, ob die Auswahl verloren geht.</>
        ) : (
          <>Das Formular steht an Platz {layout === 'and' ? 2 : 1}. Ändert der Hinweis etwas daran?</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LAYOUT_CODE[layout]} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rrk-card">
        <button type="button" className="rrk-btn rrk-main" onClick={toggle}>
          {showHint ? 'Hinweis ausblenden' : 'Hinweis zeigen'}
        </button>
        <Checkout key={run} layout={layout} showHint={showHint} onPick={setShipping} />
      </div>
      <Facts
        items={[
          { label: 'Platz 1 im div', value: <code>{slots[0]}</code> },
          { label: 'Platz 2 im div', value: slots[1] === 'leer' ? 'leer' : <code>{slots[1]}</code> },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Bearbeiten-Formular je Produkt ---------- */

type Product = { id: number; name: string };
const PRODUCTS: Record<'1' | '2', Product> = {
  '1': { id: 1, name: 'Keyboard' },
  '2': { id: 2, name: 'Mouse' },
};
type Mode = 'none' | 'id';

function EditProduct({ product, onDraft }: { product: Product; onDraft: (draft: string) => void }) {
  const id = useId();
  const [name, setName] = useState(product.name);
  useEffect(() => {
    onDraft(name);
  }, [name, onDraft]);
  return (
    <div className="rrk-form">
      <p className="rrk-form-title">
        Produkt {product.id}: {product.name}
      </p>
      <label htmlFor={id}>Neuer Name</label>
      <input id={id} type="text" autoComplete="off" maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
    </div>
  );
}

const editCode = (mode: Mode) => `function EditProduct({ product }) {
  const [name, setName] = useState(product.name);
  return (
    <form>
      <h2>Produkt {product.id}: {product.name}</h2>
      <input value={name}
        onChange={(e) => setName(e.target.value)} />
    </form>
  );
}

<EditProduct${mode === 'id' ? ' key={selected.id}' : ''} product={selected} />`;

export function FormularKeyDemo() {
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<Mode>('none');
  const [selected, setSelected] = useState<'1' | '2'>('1');
  const [switched, setSwitched] = useState(false);
  const [draft, setDraft] = useState('Keyboard');
  const product = PRODUCTS[selected];
  // Ohne key ist das Formular immer für Produkt 1 entstanden
  const stale = mode === 'none' && selected !== '1';

  const restart = (next: Mode) => {
    setMode(next);
    setSelected('1');
    setSwitched(false);
    setRun(run + 1);
  };

  return (
    <MiniPlayground
      title="Formular je Produkt"
      task="Wähle Mouse und achte auf das Feld. Schalte dann den key ein."
      onReset={() => restart('none')}
      controls={
        <Segmented
          label="Formular"
          value={mode}
          onChange={restart}
          options={[
            { value: 'none', label: 'ohne key' },
            { value: 'id', label: 'key={selected.id}' },
          ]}
        />
      }
      result={
        !switched ? (
          <>Das Formular ist für Keyboard entstanden. Sein Startwert passt.</>
        ) : stale ? (
          <>Es ist noch dasselbe Formular. Die Überschrift kommt aus der Prop, der Text im Feld aus dem alten State.</>
        ) : mode === 'none' ? (
          <>Immer noch dasselbe Formular, seit Beginn. Nur die Prop hat gewechselt.</>
        ) : (
          <>Neuer key, neues Formular: Das Feld beginnt mit dem Namen von {product.name}. Ein alter Entwurf ist weg.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={editCode(mode)} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rrk-card">
        <Segmented
          label="Produkt"
          value={selected}
          onChange={(value) => {
            setSelected(value);
            setSwitched(true);
          }}
          options={[
            { value: '1', label: 'Keyboard' },
            { value: '2', label: 'Mouse' },
          ]}
        />
        <div key={run}>
          {mode === 'id' ? (
            <EditProduct key={product.id} product={product} onDraft={setDraft} />
          ) : (
            <EditProduct product={product} onDraft={setDraft} />
          )}
        </div>
      </div>
      <Facts
        items={[
          {
            label: 'Speichern würde senden',
            value: `Produkt ${product.id}, „${draft}“`,
            tone: stale ? 'bad' : undefined,
          },
        ]}
      />
    </MiniPlayground>
  );
}
