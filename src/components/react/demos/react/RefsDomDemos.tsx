'use client';

import { memo, useRef, useState } from 'react';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-refs-dom.css';

// Drei kleine Demos zur Lektion „Refs und der DOM“. Alles echtes React, keine nachgebauten Werte.

/* ---------- 1. Ref und State nebeneinander ---------- */

type LastStep = 'start' | 'ref' | 'state';

interface CountersProps {
  /** Meldet nach jedem Klick, was in der Ref steht. Stabil (setState), damit memo greift. */
  onRefValue: (value: number) => void;
  onStep: (step: LastStep) => void;
}

// Bewusst falscher Code: countRef.current wird beim Rendern gelesen. Genau das zeigt die Demo.
// memo verhindert, dass die Anzeige außen herum diese Komponente neu rendert.
const Counters = memo(function Counters({ onRefValue, onStep }: CountersProps) {
  const countRef = useRef(0);
  const [count, setCount] = useState(0);
  return (
    <div className="rrd-pair">
      <div className="rrd-card">
        <p className="rrd-name">
          <code>useRef</code>
        </p>
        <p className="rrd-shown">
          <span>Anzeige</span> <output>{countRef.current}</output>
        </p>
        <button
          type="button"
          className="rrd-btn"
          onClick={() => {
            countRef.current += 1;
            onRefValue(countRef.current);
            onStep('ref');
          }}
        >
          Ref +1
        </button>
      </div>
      <div className="rrd-card">
        <p className="rrd-name">
          <code>useState</code>
        </p>
        <p className="rrd-shown">
          <span>Anzeige</span> <output>{count}</output>
        </p>
        <button
          type="button"
          className="rrd-btn"
          onClick={() => {
            setCount(count + 1);
            onStep('state');
          }}
        >
          State +1
        </button>
      </div>
    </div>
  );
});

const COUNTERS_CODE = `function Counters() {
  const countRef = useRef(0);
  const [count, setCount] = useState(0);

  return (
    <>
      {/* Bewusst falsch: Ref beim Rendern gelesen */}
      <p>{countRef.current}</p>
      <button onClick={() => {
        countRef.current += 1;
      }}>Ref +1</button>

      <p>{count}</p>
      <button onClick={() => {
        setCount(count + 1);
      }}>State +1</button>
    </>
  );
}`;

export function RefUndStateDemo() {
  const [run, setRun] = useState(0);
  const [refValue, setRefValue] = useState(0);
  const [step, setStep] = useState<LastStep>('start');
  return (
    <MiniPlayground
      title="Ref und State"
      task="Tippe dreimal auf „Ref +1“ und danach einmal auf „State +1“."
      onReset={() => {
        setRun(run + 1);
        setRefValue(0);
        setStep('start');
      }}
      result={
        step === 'start' ? (
          <>Beide Werte beginnen bei 0.</>
        ) : step === 'ref' ? (
          <>
            In der Ref steht jetzt <strong>{refValue}</strong>. Die Anzeige links bleibt alt, denn eine Ref löst keinen Render aus.
          </>
        ) : (
          <>
            <code>setCount</code> hat einen Render ausgelöst. Dabei wurde auch die Ref neu gelesen. Sie hat ihren Wert <strong>{refValue}</strong> behalten.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={COUNTERS_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <Counters key={run} onRefValue={setRefValue} onStep={setStep} />
      <Facts items={[{ label: 'Aktueller Wert in countRef.current', value: refValue }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Fokus, Scrollen, Messen ---------- */

const PRODUCTS = ['Keyboard', 'Mouse', 'Monitor', 'Headset', 'Webcam', 'Laptop stand', 'USB hub', 'Desk lamp'];

type DomAction = { kind: 'start' } | { kind: 'focus' } | { kind: 'scroll' } | { kind: 'measure'; visible: number; total: number };

const DOM_CODE = `function ProductSearch() {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const lastRef = useRef<HTMLLIElement>(null);

  function handleFocus() {
    inputRef.current?.focus();
  }
  function handleScroll() {
    // scrollt nur die Liste, nicht die Seite
    const top = lastRef.current?.offsetTop;
    listRef.current?.scrollTo({ top });
  }
  function handleMeasure() {
    const list = listRef.current;
    if (!list) return;
    setSize([list.clientHeight, list.scrollHeight]);
  }
  // <input ref={inputRef} />, <ul ref={listRef}>
  // und <li ref={lastRef}> beim letzten Produkt
}`;

export function DomKnotenDemo() {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const lastRef = useRef<HTMLLIElement>(null);
  const [action, setAction] = useState<DomAction>({ kind: 'start' });

  function handleFocus() {
    inputRef.current?.focus();
    setAction({ kind: 'focus' });
  }
  function handleScroll() {
    // Nur die Liste scrollen, nicht die Seite
    listRef.current?.scrollTo({ top: lastRef.current?.offsetTop ?? 0 });
    setAction({ kind: 'scroll' });
  }
  function handleMeasure() {
    const list = listRef.current;
    if (!list) return;
    setAction({ kind: 'measure', visible: list.clientHeight, total: list.scrollHeight });
  }

  return (
    <MiniPlayground
      title="Drei Befehle an den DOM"
      task="Probiere die drei Knöpfe aus. Jeder holt sich einen DOM-Knoten aus einer Ref."
      onReset={() => {
        if (inputRef.current) inputRef.current.value = '';
        listRef.current?.scrollTo({ top: 0 });
        setAction({ kind: 'start' });
      }}
      controls={
        <div className="rrd-row">
          <button type="button" className="rrd-btn" onClick={handleFocus}>
            Suche fokussieren
          </button>
          <button type="button" className="rrd-btn" onClick={handleScroll}>
            Zum letzten Produkt
          </button>
          <button type="button" className="rrd-btn" onClick={handleMeasure}>
            Liste messen
          </button>
        </div>
      }
      result={
        action.kind === 'start' ? (
          <>Noch nichts passiert.</>
        ) : action.kind === 'focus' ? (
          <>
            <code>inputRef.current.focus()</code> hat den Cursor ins Suchfeld gesetzt. Du kannst direkt tippen.
          </>
        ) : action.kind === 'scroll' ? (
          <>
            <code>listRef.current.scrollTo(…)</code> hat die Liste bis zu <strong>{PRODUCTS[PRODUCTS.length - 1]}</strong> gescrollt.
          </>
        ) : (
          <>
            Der Browser meldet: Sichtbar sind <strong>{action.visible} px</strong>, der ganze Inhalt ist <strong>{action.total} px</strong> hoch.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={DOM_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <label className="rrd-field">
        Produkt suchen
        <input ref={inputRef} type="text" className="rrd-input" autoComplete="off" />
      </label>
      <ul ref={listRef} className="rrd-list" tabIndex={0} aria-label="Produkte">
        {PRODUCTS.map((name, i) => (
          <li key={name} ref={i === PRODUCTS.length - 1 ? lastRef : null}>
            {name}
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Einen Knoten ändern, den React verwaltet ---------- */

// Bewusst falscher Code: Der Handler ändert den Inhalt eines Absatzes, den React verwaltet.
// Das JSX „Menge: {quantity}“ erzeugt zwei Textknoten. textContent ersetzt beide, React ändert danach den alten.
function ManagedText({ onState, onDom }: { onState: (quantity: number) => void; onDom: () => void }) {
  const [quantity, setQuantity] = useState(1);
  const textRef = useRef<HTMLParagraphElement>(null);
  return (
    <>
      <div className="rrd-card rrd-managed">
        <p ref={textRef} className="rrd-text">
          Menge: {quantity}
        </p>
      </div>
      <div className="rrd-row">
        <button
          type="button"
          className="rrd-btn"
          onClick={() => {
            setQuantity(quantity + 1);
            onState(quantity + 1);
          }}
        >
          State: Menge +1
        </button>
        <button
          type="button"
          className="rrd-btn"
          onClick={() => {
            if (textRef.current) textRef.current.textContent = 'Ausverkauft';
            onDom();
          }}
        >
          DOM: Text ersetzen
        </button>
      </div>
    </>
  );
}

const MANAGED_CODE = `function Stock() {
  const [quantity, setQuantity] = useState(1);
  const textRef = useRef<HTMLParagraphElement>(null);

  function handleReplace() {
    if (!textRef.current) return;
    // Bewusst falsch: React verwaltet diesen Text
    textRef.current.textContent = 'Ausverkauft';
  }
  return (
    <>
      <p ref={textRef}>Menge: {quantity}</p>
      <button onClick={() => setQuantity(quantity + 1)}>
        State: Menge +1
      </button>
      <button onClick={handleReplace}>
        DOM: Text ersetzen
      </button>
    </>
  );
}`;

export function DomEingriffDemo() {
  const [run, setRun] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [touched, setTouched] = useState(false);
  return (
    <MiniPlayground
      title="React verliert den Text"
      task="Erhöhe die Menge, ersetze dann den Text im DOM und erhöhe die Menge noch einmal."
      onReset={() => {
        setRun(run + 1);
        setQuantity(1);
        setTouched(false);
      }}
      result={
        touched ? (
          <>
            Im State steht <strong>{quantity}</strong>, auf der Seite „Ausverkauft“. React ändert bei jedem Update einen Textknoten, der nicht mehr auf der Seite ist.
          </>
        ) : (
          <>State und Seite stimmen überein. React hält den Absatz aktuell.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={MANAGED_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ManagedText key={run} onState={setQuantity} onDom={() => setTouched(true)} />
      <Facts items={[{ label: 'quantity im State', value: quantity }]} />
    </MiniPlayground>
  );
}
