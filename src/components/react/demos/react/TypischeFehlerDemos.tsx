'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-typische-fehler.css';

// Zwei kleine Demos zur Lektion „Typische Fehler und Debugging“.
// 1. Meldungen sind Text: Sie würden die Seite sonst wirklich abstürzen lassen. Wortlaut geprüft mit React 19.3.1.
// 2. Die vier Komponenten mit Fehler sind echtes React und ohne Absturz bedienbar.

/* ---------- 1. Welche Zeile löst die Meldung aus? ---------- */

type MessageId = 'renders' | 'object' | 'input' | 'hooks';

interface Line {
  code: string;
  /** Nur wählbare Zeilen haben eine Rückmeldung */
  reply?: ReactNode;
  right?: boolean;
}

const MESSAGES: Record<MessageId, { label: string; text: string; lines: Line[] }> = {
  renders: {
    label: 'Zu viele Renders',
    text: 'Too many re-renders. React limits the number of renders to prevent an infinite loop.',
    lines: [
      { code: "const [hint, setHint] = useState('');", reply: <>Der Startwert zählt nur beim ersten Render. Er löst nichts aus.</> },
      { code: "if (items.length === 0) setHint('Leer');", right: true, reply: <>Der Setter läuft beim Rendern und löst den nächsten Render aus. Berechne den Hinweis stattdessen.</> },
      { code: 'return (' },
      { code: "  <button onClick={() => setHint('')}>", reply: <>Diese Funktion läuft erst beim Klick, nicht beim Rendern.</> },
    ],
  },
  object: {
    label: 'Objekt im JSX',
    text: 'Objects are not valid as a React child (found: object with keys {city, zip}). …',
    lines: [
      { code: '<h2>{order.id}</h2>', reply: <>Die ID ist eine Zahl. Zahlen zeigt React an.</> },
      { code: '<p>{order.address}</p>', right: true, reply: <><code>city</code> und <code>zip</code> sind Schlüssel einer Adresse. Zeig einzelne Felder an, etwa <code>order.address.city</code>.</> },
      { code: '<p>{order.items.length} Artikel</p>', reply: <>Die Länge ist eine Zahl. Die Schlüssel in der Meldung zeigen auf ein Objekt.</> },
    ],
  },
  input: {
    label: 'Eingabefeld',
    text: 'A component is changing an uncontrolled input to be controlled. …',
    lines: [
      { code: "const [name, setName] = useState('');", reply: <>Der leere Text ist ein Wert. Dieses Feld ist von Anfang an kontrolliert.</> },
      { code: 'const [city, setCity] = useState<string>();', right: true, reply: <><code>city</code> startet mit <code>undefined</code> und wird beim Tippen ein Text. Starte mit <code>{"''"}</code>.</> },
      { code: 'return (' },
      { code: '  <input value={name} … />' },
      { code: '  <input value={city} … />' },
    ],
  },
  hooks: {
    label: 'Ein Hook zu viel',
    text: 'Rendered more hooks than during the previous render.',
    lines: [
      { code: 'const [quantity] = useState(1);', reply: <>Dieser Hook läuft bei jedem Render. So soll es sein.</> },
      { code: "const note = isGift ? useNote() : '';", right: true, reply: <>Der Hook läuft nur bei Geschenken. Ruf ihn immer auf und prüfe <code>isGift</code> danach.</> },
      { code: 'const isMany = quantity > 5;', reply: <>Hier steht kein Hook, nur ein Vergleich.</> },
    ],
  },
};

const MESSAGE_OPTIONS = (Object.keys(MESSAGES) as MessageId[]).map((id) => ({ value: id, label: MESSAGES[id].label }));

export function MeldungZuordnenDemo() {
  const name = useId();
  const [id, setId] = useState<MessageId>('renders');
  const [picked, setPicked] = useState<number | null>(null);
  const { text, lines } = MESSAGES[id];
  const line = picked === null ? null : lines[picked];

  function choose(next: MessageId) {
    setId(next);
    setPicked(null);
  }

  return (
    <MiniPlayground
      title="Welche Zeile ist schuld?"
      task="Lies die Meldung und tippe auf die Zeile, die sie auslöst."
      onReset={() => choose('renders')}
      controls={<Select label="Meldung" value={id} onChange={choose} options={MESSAGE_OPTIONS} />}
      result={
        line ? (
          <>
            <strong>{line.right ? 'Richtig.' : 'Diese Zeile nicht.'}</strong> {line.reply}
          </>
        ) : (
          <>Noch keine Zeile gewählt.</>
        )
      }
    >
      <p className="rty-message" lang="en">
        {text}
      </p>
      <fieldset className="rty-lines">
        <legend className="sr-only">Zeile, die die Meldung auslöst</legend>
        {lines.map((l, i) =>
          l.reply ? (
            <label key={`${id}-${i}`} className="rty-line">
              <input type="radio" name={name} value={i} checked={picked === i} onChange={() => setPicked(i)} />
              <code>{l.code}</code>
            </label>
          ) : (
            <code key={`${id}-${i}`} className="rty-context">
              {l.code}
            </code>
          ),
        )}
      </fieldset>
    </MiniPlayground>
  );
}

/* ---------- 2. Fehler ohne Meldung ---------- */

type CaseId = 'counter' | 'add' | 'rows' | 'switch';
type Cause = 'stale' | 'mutation' | 'index' | 'nested';

const CAUSES: { value: Cause; label: string }[] = [
  { value: 'stale', label: 'Handler mit altem Wert' },
  { value: 'mutation', label: 'Array direkt verändert' },
  { value: 'index', label: 'Index als key' },
  { value: 'nested', label: 'Komponente in Komponente' },
];

function BrokenCounter() {
  const [count, setCount] = useState(0);
  // Bewusst falsch: Die leere Liste hält den Handler aus dem ersten Render fest
  const handleAdd = useCallback(() => setCount(count + 1), []);
  return <CounterView count={count} onAdd={handleAdd} />;
}

function FixedCounter() {
  const [count, setCount] = useState(0);
  const handleAdd = useCallback(() => setCount((prev) => prev + 1), []);
  return <CounterView count={count} onAdd={handleAdd} />;
}

function CounterView({ count, onAdd }: { count: number; onAdd: () => void }) {
  return (
    <div className="rty-row">
      <span>
        Merkliste: <strong>{count}</strong>
      </span>
      <button type="button" className="rty-btn" onClick={onAdd}>
        Merken
      </button>
    </div>
  );
}

const NAMES = ['Keyboard', 'Mouse', 'Headset', 'Webcam'];

function AddList({ fixed }: { fixed: boolean }) {
  const [items, setItems] = useState(() => ['Keyboard']);
  function handleAdd() {
    if (items.length >= NAMES.length) return;
    const next = NAMES[items.length]!;
    if (fixed) {
      setItems([...items, next]);
    } else {
      items.push(next); // Bewusst falsch: dasselbe Array
      setItems(items);
    }
  }
  return (
    <div className="rty-row">
      <span>{items.join(', ')}</span>
      <button type="button" className="rty-btn" onClick={handleAdd}>
        Artikel dazu
      </button>
    </div>
  );
}

const LINES = [
  { id: 1, name: 'Keyboard' },
  { id: 2, name: 'Mouse' },
];

function QuantityLine({ name, onRemove }: { name: string; onRemove: () => void }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <li className="rty-row">
      <span>
        {name}: <strong>{quantity}</strong>
      </span>
      <span className="rty-btns">
        <button type="button" className="rty-btn" onClick={() => setQuantity(quantity + 1)} aria-label={`${name} +1`}>
          +1
        </button>
        <button type="button" className="rty-btn" onClick={onRemove} aria-label={`${name} entfernen`}>
          Entfernen
        </button>
      </span>
    </li>
  );
}

function RemoveFirst({ fixed }: { fixed: boolean }) {
  const [lines, setLines] = useState(LINES);
  if (lines.length === 0) return <p>Der Warenkorb ist leer.</p>;
  return (
    <ul className="rty-list">
      {lines.map((line, index) => (
        <QuantityLine
          key={fixed ? line.id : index}
          name={line.name}
          onRemove={() => setLines(lines.filter((l) => l.id !== line.id))}
        />
      ))}
    </ul>
  );
}

function OuterQuantity() {
  const [quantity, setQuantity] = useState(1);
  return <QuantityView quantity={quantity} onAdd={() => setQuantity(quantity + 1)} />;
}

function QuantityView({ quantity, onAdd }: { quantity: number; onAdd: () => void }) {
  return (
    <div className="rty-row">
      <span>
        Menge: <strong>{quantity}</strong>
      </span>
      <button type="button" className="rty-btn" onClick={onAdd} aria-label="Menge +1">
        +1
      </button>
    </div>
  );
}

function ExpressRow({ express, onChange }: { express: boolean; onChange: (express: boolean) => void }) {
  return (
    <label className="rty-check">
      <input type="checkbox" checked={express} onChange={(e) => onChange(e.target.checked)} />
      Express-Versand
    </label>
  );
}

function BrokenCheckout() {
  const [express, setExpress] = useState(false);
  // Bewusst falsch: Bei jedem Render entsteht eine neue Komponente
  function InnerQuantity() {
    const [quantity, setQuantity] = useState(1);
    return <QuantityView quantity={quantity} onAdd={() => setQuantity(quantity + 1)} />;
  }
  return (
    <>
      <InnerQuantity />
      <ExpressRow express={express} onChange={setExpress} />
    </>
  );
}

function FixedCheckout() {
  const [express, setExpress] = useState(false);
  return (
    <>
      <OuterQuantity />
      <ExpressRow express={express} onChange={setExpress} />
    </>
  );
}

interface Case {
  label: string;
  todo: string;
  cause: Cause;
  hint: string;
  why: ReactNode;
  fix: ReactNode;
  href: string;
  lesson: string;
  bad: string;
  good: string;
}

const CASES: Record<CaseId, Case> = {
  counter: {
    label: 'Der Zähler bleibt stehen',
    todo: 'Tippe dreimal auf „Merken“.',
    cause: 'stale',
    hint: 'Der erste Klick wirkt, die weiteren nicht.',
    why: <>Der Handler stammt aus dem ersten Render und rechnet immer 0 + 1.</>,
    fix: <>Die Updater-Funktion bekommt von React den aktuellen Wert.</>,
    href: '/react/effect-abhaengigkeiten/#stale-closure-der-veraltete-wert',
    lesson: 'Stale Closure',
    bad: `const handleAdd = useCallback(
  () => setCount(count + 1),
  [], // count fehlt
);`,
    good: `const handleAdd = useCallback(
  () => setCount((prev) => prev + 1),
  [],
);`,
  },
  add: {
    label: 'Der neue Artikel fehlt',
    todo: 'Tippe auf „Artikel dazu“.',
    cause: 'mutation',
    hint: 'Kein einziger Klick ändert die Anzeige.',
    why: <><code>push</code> ändert das alte Array. Der Setter bekommt dieselbe Referenz, React rendert nicht.</>,
    fix: <>Der Setter bekommt ein neues Array, und React rendert.</>,
    href: '/react/objekte-arrays-state/#warum-die-änderung-nicht-zu-sehen-ist',
    lesson: 'Objekte und Arrays im State',
    bad: `function handleAdd() {
  items.push(next);
  setItems(items);
}`,
    good: `function handleAdd() {
  setItems([...items, next]);
}`,
  },
  rows: {
    label: 'Die Menge wandert',
    todo: 'Erhöhe Keyboard, dann entferne es.',
    cause: 'index',
    hint: 'Schau, welche Menge Mouse nach dem Entfernen hat.',
    why: <>Mouse rückt auf Platz 0 und übernimmt den State, der dort liegt.</>,
    fix: <>Mit der ID als <code>key</code> behält Mouse ihre eigene Menge.</>,
    href: '/react/bedingungen-listen/#typischer-fehler-der-index-als-key',
    lesson: 'Bedingungen und Listen',
    bad: `{lines.map((line, index) => (
  <QuantityLine key={index} name={line.name} />
))}`,
    good: `{lines.map((line) => (
  <QuantityLine key={line.id} name={line.name} />
))}`,
  },
  switch: {
    label: 'Die Menge ist weg',
    todo: 'Erhöhe die Menge, dann wähle Express.',
    cause: 'nested',
    hint: 'Das Kästchen rendert die äußere Komponente neu.',
    why: <>Jeder Render erzeugt eine neue Komponente. React verwirft die alte samt State.</>,
    fix: <>Die Komponente steht jetzt außerhalb. Ihr State bleibt.</>,
    href: '/react/komponenten-props/#eine-komponente-in-einer-komponente-definieren',
    lesson: 'Komponenten und Props',
    bad: `function Checkout() {
  function Quantity() {
    const [quantity, setQuantity] = useState(1);
    …
  }
  return <Quantity />;
}`,
    good: `function Quantity() {
  const [quantity, setQuantity] = useState(1);
  …
}
function Checkout() {
  return <Quantity />;
}`,
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));

function Specimen({ id, fixed }: { id: CaseId; fixed: boolean }) {
  if (id === 'counter') return fixed ? <FixedCounter /> : <BrokenCounter />;
  if (id === 'add') return <AddList fixed={fixed} />;
  if (id === 'rows') return <RemoveFirst fixed={fixed} />;
  return fixed ? <FixedCheckout /> : <BrokenCheckout />;
}

export function SymptomDemo() {
  const name = useId();
  const [round, setRound] = useState(0);
  const [id, setId] = useState<CaseId>('counter');
  const [guess, setGuess] = useState<Cause | null>(null);
  const [fixed, setFixed] = useState(false);
  const current = CASES[id];

  function choose(next: CaseId) {
    setId(next);
    setGuess(null);
    setFixed(false);
  }

  return (
    <MiniPlayground
      title="Finde die Ursache"
      task={current.todo}
      onReset={() => {
        choose('counter');
        setRound(round + 1);
      }}
      controls={<Select label="Symptom" value={id} onChange={choose} options={CASE_OPTIONS} />}
      result={
        fixed ? (
          <>
            <strong>Behoben.</strong> {current.fix} Mehr: <Link href={current.href}>{current.lesson}</Link>
          </>
        ) : guess === null ? (
          <>{current.hint}</>
        ) : guess === current.cause ? (
          <>
            <strong>Richtig.</strong> {current.why}
          </>
        ) : (
          <>
            <strong>Das ist es nicht.</strong> {current.hint}
          </>
        )
      }
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="text" code={fixed ? current.good : current.bad} label={fixed ? 'Richtige Fassung' : 'Fassung mit Fehler'} />,
        },
      ]}
    >
      <div className="rty-app" key={`${id}-${fixed}-${round}`}>
        <Specimen id={id} fixed={fixed} />
      </div>
      <fieldset className="rty-causes">
        <legend>Deine Vermutung</legend>
        {CAUSES.map((c) => (
          <label key={c.value}>
            <input type="radio" name={name} value={c.value} checked={guess === c.value} onChange={() => setGuess(c.value)} />
            <span>{c.label}</span>
          </label>
        ))}
      </fieldset>
      <Toggle label="Fehler beheben" checked={fixed} onChange={setFixed} />
    </MiniPlayground>
  );
}
