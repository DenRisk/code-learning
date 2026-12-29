'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-use-state.css';

// Drei kleine Demos zur Lektion „useState“. Alle Werte stammen aus echten React-Komponenten.

/* ---------- 1. Lokale Variable und State ---------- */

type LastStep = 'start' | 'local' | 'state';

interface PickerProps {
  /** Meldet den Wert der lokalen Variablen nach außen. Stabil (setState), damit memo greift. */
  onLocal: (value: number) => void;
  onStep: (step: LastStep) => void;
}

// Bewusst falscher Code: localQuantity wird im Handler verändert. Genau das zeigt die Demo.
// memo verhindert, dass die Anzeige außen herum diese Komponente neu rendert und die Variable zurücksetzt.
const Picker = memo(function Picker({ onLocal, onStep }: PickerProps) {
  let localQuantity = 1;
  const [quantity, setQuantity] = useState(1);

  // Nach jedem Render den tatsächlichen Wert der neuen Variablen melden
  useEffect(() => {
    onLocal(localQuantity);
  });

  return (
    <div className="rus-pair">
      <div className="rus-card">
        <p className="rus-name">
          <code>let</code>-Variable
        </p>
        <p className="rus-shown">
          <span>Anzeige</span> <output>{localQuantity}</output>
        </p>
        <button
          type="button"
          className="rus-btn"
          onClick={() => {
            localQuantity = localQuantity + 1;
            onLocal(localQuantity);
            onStep('local');
          }}
        >
          Variable +1
        </button>
      </div>
      <div className="rus-card">
        <p className="rus-name">
          <code>useState</code>
        </p>
        <p className="rus-shown">
          <span>Anzeige</span> <output>{quantity}</output>
        </p>
        <button
          type="button"
          className="rus-btn"
          onClick={() => {
            setQuantity(quantity + 1);
            onStep('state');
          }}
        >
          State +1
        </button>
      </div>
    </div>
  );
});

const PICKER_CODE = `function QuantityPicker() {
  // Bewusst falsch: im Handler verändert
  let localQuantity = 1;
  const [quantity, setQuantity] = useState(1);

  return (
    <>
      <p>{localQuantity}</p>
      <button onClick={() => {
        localQuantity = localQuantity + 1;
      }}>Variable +1</button>

      <p>{quantity}</p>
      <button onClick={() => {
        setQuantity(quantity + 1);
      }}>State +1</button>
    </>
  );
}`;

export function VariableOderStateDemo() {
  const [run, setRun] = useState(0);
  const [local, setLocal] = useState(1);
  const [step, setStep] = useState<LastStep>('start');
  return (
    <MiniPlayground
      title="Variable oder State?"
      task="Tippe dreimal auf „Variable +1“ und danach einmal auf „State +1“."
      onReset={() => {
        setRun(run + 1);
        setStep('start');
      }}
      result={
        step === 'start' ? (
          <>Beide Werte beginnen bei 1.</>
        ) : step === 'local' ? (
          <>
            Die Variable steht jetzt auf <strong>{local}</strong>, die Anzeige links zeigt weiter 1. React weiß nichts von der Änderung.
          </>
        ) : (
          <>
            <code>setQuantity</code> hat einen Render ausgelöst. Rechts steht der neue Wert, links hat die Variable wieder mit <strong>{local}</strong> begonnen.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PICKER_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <Picker key={run} onLocal={setLocal} onStep={setStep} />
      <Facts items={[{ label: <>Aktueller Wert von localQuantity</>, value: local }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Zwei Instanzen, zwei States ---------- */

function QuantityCard({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="rus-card">
      <p className="rus-name">{name}</p>
      <p className="rus-shown">
        <span>Menge</span> <output>{quantity}</output>
      </p>
      <button
        type="button"
        className="rus-btn"
        aria-label={`${name}: Menge +1`}
        onClick={() => {
          setQuantity(quantity + 1);
          onChange(name);
        }}
      >
        +1
      </button>
    </div>
  );
}

const CARD_CODE = `function QuantityCard({ name }: { name: string }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div>
      <p>{name}: {quantity}</p>
      <button onClick={() => setQuantity(quantity + 1)}>
        +1
      </button>
    </div>
  );
}

<QuantityCard name="Keyboard" />
<QuantityCard name="Mouse" />`;

export function ZweiInstanzenDemo() {
  const [run, setRun] = useState(0);
  const [last, setLast] = useState<string | null>(null);
  return (
    <MiniPlayground
      title="Eine Komponente, zwei Instanzen"
      task="Erhöhe die Menge in einer Karte und achte auf die andere."
      onReset={() => {
        setRun(run + 1);
        setLast(null);
      }}
      result={
        last === null ? (
          <>Beide Karten sind dieselbe Komponente. Jede beginnt mit ihrem eigenen State.</>
        ) : (
          <>
            Nur der State von <strong>{last}</strong> hat sich geändert. Die andere Karte behält ihren Wert.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CARD_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rus-pair" key={run}>
        <QuantityCard name="Keyboard" onChange={setLast} />
        <QuantityCard name="Mouse" onChange={setLast} />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Startwert als Ergebnis oder als Funktion ---------- */

type Variant = 'call' | 'fn';
interface Counts {
  renders: number;
  calls: number;
}

// Der Zähler liegt in einem Ref und wird beim Rendern erhöht. Das ist nur für diese Anzeige in Ordnung.
// Er zählt jeden echten Aufruf, also auch die doppelten Aufrufe unter StrictMode in der Entwicklung.
const Cart = memo(function Cart({ variant, onCounts }: { variant: Variant; onCounts: (counts: Counts) => void }) {
  const counts = useRef<Counts>({ renders: 0, calls: 0 });
  counts.current.renders += 1;
  const createCart = () => {
    counts.current.calls += 1;
    return ['Keyboard', 'Mouse'];
  };
  const [cart] = useState<string[]>(variant === 'call' ? createCart() : createCart);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    onCounts({ ...counts.current });
  }, [onCounts, quantity]);

  return (
    <div className="rus-card">
      <p className="rus-shown">
        <span>{cart[0]}, Menge</span> <output>{quantity}</output>
      </p>
      <button type="button" className="rus-btn" onClick={() => setQuantity(quantity + 1)}>
        Menge +1 (neuer Render)
      </button>
    </div>
  );
});

export function StartwertDemo() {
  const [run, setRun] = useState(0);
  const [variant, setVariant] = useState<Variant>('call');
  const [counts, setCounts] = useState<Counts | null>(null);
  const start = counts === null || counts.renders <= 2;
  return (
    <MiniPlayground
      title="Wie oft läuft createCart?"
      task="Erhöhe die Menge ein paar Mal. Wechsle dann die Schreibweise und vergleiche."
      onReset={() => {
        setRun(run + 1);
        setVariant('call');
      }}
      controls={
        <Segmented
          label="Startwert"
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'call', label: 'createCart()' },
            { value: 'fn', label: 'createCart' },
          ]}
        />
      }
      result={
        variant === 'call' ? (
          <>
            Mit Klammern läuft <code>createCart</code> bei <strong>jedem</strong> Render. {start ? 'Klicke und zähle mit.' : 'React benutzt aber nur das erste Ergebnis.'}
          </>
        ) : (
          <>
            Ohne Klammern ruft React die Funktion nur für den ersten Render auf. {start ? 'Klicke und zähle mit.' : 'Danach kommt kein Aufruf mehr dazu.'}
          </>
        )
      }
    >
      <Cart key={`${run}-${variant}`} variant={variant} onCounts={setCounts} />
      <Facts
        items={[
          { label: 'Renders der Komponente', value: counts?.renders ?? '–' },
          { label: 'Aufrufe von createCart', value: counts?.calls ?? '–', tone: variant === 'fn' ? 'good' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
