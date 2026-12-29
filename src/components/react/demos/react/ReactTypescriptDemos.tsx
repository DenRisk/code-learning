'use client';

import { useId, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-react-typescript.css';

// Demos zur Lektion „React mit TypeScript“. Im Browser läuft kein Compiler: Alle Typen und Meldungen
// in STATE_CASES und BUGS stammen vom installierten TypeScript 6.0 mit @types/react 19.3 (mit Twoslash geprüft).

/** Meldung des Compilers. Der Text ist nie nur an der Farbe erkennbar. */
function Verdict({ error }: { error?: string }) {
  return (
    <p className="rtsx-verdict" data-tone={error ? 'bad' : 'good'}>
      <strong>{error ? '✗ TypeScript meldet:' : '✓ Kein Typfehler'}</strong>
      {error && <span lang="en">{error}</span>}
    </p>
  );
}

/* ---------- 1. Welcher Typ kommt heraus? ---------- */

interface StateCase {
  /** Code ohne und mit Typargument */
  start: string;
  typed: string;
  /** Typ, der nur mit Typargument im Code steht */
  decl?: string;
  call: string;
  type: [inferred: string, typed: string];
  error: [inferred?: string, typed?: string];
  text: [inferred: ReactNode, typed: ReactNode];
}

// verify:state
const STATE_CASES = {
  number: {
    start: 'useState(1)',
    typed: 'useState<number>(1)',
    call: 'setValue(2)',
    type: ['number', 'number'],
    error: [],
    text: ['Der Startwert sagt alles. Mehr brauchst du nicht.', 'Richtig, aber überflüssig: Derselbe Typ kommt auch ohne Angabe heraus.'],
  },
  string: {
    start: "useState('idle')",
    typed: "useState<Status>('idle')",
    decl: "type Status = 'idle' | 'loading';",
    call: "setValue('laoding')",
    type: ['string', 'Status'],
    error: [undefined, `Argument of type '"laoding"' is not assignable to parameter of type 'SetStateAction<Status>'.`],
    text: ['Jeder Text ist erlaubt. Der Tippfehler „laoding“ bleibt unbemerkt.', 'Nur noch zwei Werte sind erlaubt. Der Tippfehler fällt auf.'],
  },
  null: {
    start: 'useState(null)',
    typed: 'useState<Product | null>(null)',
    call: 'setValue(keyboard)',
    type: ['null', 'Product | null'],
    error: ["Argument of type 'Product' is not assignable to parameter of type 'SetStateAction<null>'. …"],
    text: ['TypeScript kennt nur null. Ein Produkt passt nicht hinein.', 'Jetzt ist beides erlaubt: noch nichts oder ein Produkt.'],
  },
  array: {
    start: 'useState([])',
    typed: 'useState<Product[]>([])',
    call: 'setValue([keyboard])',
    type: ['never[]', 'Product[]'],
    error: ["Type 'Product' is not assignable to type 'never'."],
    text: ['never[] ist eine Liste, in die nichts hineinpasst.', 'Eine leere Liste, in die Produkte gehören.'],
  },
} satisfies Record<string, StateCase>;
// verify:end

type StateId = keyof typeof STATE_CASES;
const STATE_OPTIONS = [
  { value: 'number' as const, label: '1' },
  { value: 'string' as const, label: "'idle'" },
  { value: 'null' as const, label: 'null' },
  { value: 'array' as const, label: '[ ]' },
];

export function StateTypeDemo() {
  const [id, setId] = useState<StateId>('null');
  const [typed, setTyped] = useState(false);
  const c: StateCase = STATE_CASES[id];
  const i = typed ? 1 : 0;

  return (
    <MiniPlayground
      title="Welcher Typ kommt heraus?"
      task="Wähle einen Startwert und rate den Typ. Gib den Typ danach selbst an."
      onReset={() => {
        setId('null');
        setTyped(false);
      }}
      controls={
        <>
          <Segmented label="Startwert" value={id} options={STATE_OPTIONS} onChange={setId} />
          <Toggle label="Typ selbst angeben" checked={typed} onChange={setTyped} />
        </>
      }
      result={c.text[i]}
    >
      <pre className="rtsx-code rtsx-code--state">
        <code>
          {typed && c.decl ? `${c.decl}\n` : ''}
          {'const [value, setValue] =\n  '}
          <mark>{typed ? c.typed : c.start}</mark>
          {`;\n${c.call};`}
        </code>
      </pre>
      <Facts items={[{ label: 'Typ von value', value: <code>{c.type[i]}</code> }]} />
      <Verdict error={c.error[i]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Typfehler finden ---------- */

interface Fix {
  code: string;
  /** Meldung, die mit dieser Änderung noch kommt. Fehlt sie, ist die Lösung richtig. */
  error?: string;
  text: string;
}

interface Bug {
  before: string;
  broken: string;
  after: string;
  error: string;
  hint: string;
  fixes: Fix[];
}

// verify:bugs
const BUGS = {
  event: {
    before: 'function handleChange(',
    broken: 'e',
    after: ') {\n  setQuery(e.target.value);\n}\n<input onChange={handleChange} />',
    error: "Parameter 'e' implicitly has an 'any' type.",
    hint: 'Der Handler steht nicht in der Zeile mit onChange. Welchen Typ braucht e?',
    fixes: [
      {
        code: 'e: HTMLInputElement',
        error: "Property 'target' does not exist on type 'HTMLInputElement'.",
        text: 'Das ist der Typ des Feldes. React übergibt aber ein Event.',
      },
      { code: 'e: ChangeEvent<HTMLInputElement>', text: 'Der Typ des Events, dazu das Element, an dem der Handler hängt.' },
      {
        code: 'e: MouseEvent<HTMLInputElement>',
        error: "Property 'value' does not exist on type 'EventTarget'.",
        text: 'Falsches Event. Bei der Maus ist auch nicht sicher, welches Element target ist.',
      },
    ],
  },
  ref: {
    before: 'const inputRef =\n  useRef<HTMLInputElement>(null);\n\nfunction handleClick() {\n  ',
    broken: 'inputRef.current.focus()',
    after: ';\n}',
    error: "'inputRef.current' is possibly 'null'.",
    hint: 'Vor dem Einhängen gibt es noch keinen Knoten. Wie gehst du damit um?',
    fixes: [
      {
        code: 'inputRef?.current.focus()',
        error: "'inputRef.current' is possibly 'null'.",
        text: 'Das Fragezeichen steht an der falschen Stelle: Das Ref-Objekt gibt es immer.',
      },
      {
        code: 'inputRef.focus()',
        error: "Property 'focus' does not exist on type 'RefObject<HTMLInputElement | null>'.",
        text: 'Der Knoten steckt in current, nicht im Ref-Objekt selbst.',
      },
      { code: 'inputRef.current?.focus()', text: 'Ist current noch null, passiert nichts. Sonst bekommt das Feld den Fokus.' },
    ],
  },
  children: {
    before: 'type PanelProps = {\n  title: string;\n',
    broken: '',
    after: '};\n<Panel title="Versand">\n  Ab 50 € gratis\n</Panel>',
    error: "… Property 'children' does not exist on type 'IntrinsicAttributes & PanelProps'.",
    hint: 'Der Inhalt landet in children. Welcher Typ erlaubt den Text?',
    fixes: [
      { code: 'children: ReactNode', text: 'ReactNode erlaubt alles, was React anzeigen kann, also auch Text.' },
      {
        code: 'children: ReactElement',
        error: "'Panel' components don't accept text as child elements. …",
        text: 'ReactElement erlaubt nur JSX-Elemente wie <p>…</p>. Reiner Text fällt durch.',
      },
      {
        code: 'children: () => ReactNode',
        error: "'Panel' components don't accept text as child elements. …",
        text: 'So müsste jemand eine Funktion übergeben.',
      },
    ],
  },
} satisfies Record<string, Bug>;
// verify:end

type BugId = keyof typeof BUGS;
const BUG_OPTIONS = [
  { value: 'event' as const, label: 'Event' },
  { value: 'ref' as const, label: 'Ref' },
  { value: 'children' as const, label: 'children' },
];

export function FindTypeErrorDemo() {
  const name = useId();
  const [id, setId] = useState<BugId>('event');
  const [picked, setPicked] = useState<number | null>(null);
  const bug: Bug = BUGS[id];
  const fix = picked === null ? null : bug.fixes[picked];

  const show = (next: BugId) => {
    setId(next);
    setPicked(null);
  };

  return (
    <MiniPlayground
      title="Typfehler finden"
      task="Lies die Meldung und wähle eine Korrektur."
      onReset={() => show('event')}
      controls={<Segmented label="Aufgabe" value={id} options={BUG_OPTIONS} onChange={show} />}
      result={fix ? fix.text : bug.hint}
    >
      <pre className="rtsx-code rtsx-code--bug">
        <code>
          {bug.before}
          <Broken bug={bug} fix={fix} />
          {bug.after}
        </code>
      </pre>
      <Verdict error={fix ? fix.error : bug.error} />
      <fieldset className="rtsx-fixes">
        <legend className="sr-only">Korrektur</legend>
        {bug.fixes.map((f, i) => (
          <label key={f.code}>
            <input type="radio" name={name} value={`${id}-${i}`} checked={picked === i} onChange={() => setPicked(i)} />
            <code>{f.code}</code>
          </label>
        ))}
      </fieldset>
    </MiniPlayground>
  );
}

/** Die fehlerhafte Stelle. Fehlt dort Code (children), entsteht mit der Korrektur eine neue Zeile. */
function Broken({ bug, fix }: { bug: Bug; fix: Fix | null }) {
  const text = fix ? fix.code : bug.broken;
  if (bug.broken) return <mark>{text}</mark>;
  return fix ? (
    <>
      {'  '}
      <mark>{text}</mark>
      {';\n'}
    </>
  ) : null;
}

/* ---------- 3. Typen enden beim Bauen ---------- */

type Product = { name: string; price: number };

const ANSWERS = {
  number: '{ "name": "Keyboard", "price": 4999 }',
  text: '{ "name": "Keyboard", "price": "4999" }',
};
const ANSWER_OPTIONS = [
  { value: 'number' as const, label: '4999' },
  { value: 'text' as const, label: '"4999"' },
];

function isProduct(data: unknown): data is Product {
  return (
    typeof data === 'object' &&
    data !== null &&
    'name' in data &&
    typeof data.name === 'string' &&
    'price' in data &&
    typeof data.price === 'number'
  );
}

/** Rechnet wirklich mit dem, was ankommt. Der Typ Product ist hier nur eine Behauptung. */
function Total({ product }: { product: Product }) {
  return (
    <p className="rtsx-total">
      <span>{product.name} mit Versand</span>
      <strong>{product.price + 490} Cent</strong>
    </p>
  );
}

export function RuntimeDataDemo() {
  const [answer, setAnswer] = useState<keyof typeof ANSWERS>('number');
  const [check, setCheck] = useState(false);
  const data: unknown = JSON.parse(ANSWERS[answer]);
  const valid = isProduct(data);

  const result = valid
    ? 'Typ und Daten passen zusammen: 4999 + 490 ergibt 5489.'
    : check
      ? 'Die Prüfung läuft im Browser und stoppt falsche Daten, bevor sie jemand benutzt.'
      : 'Aus dem Text "4999" und der Zahl 490 wird aneinandergehängter Text. TypeScript hat davon nichts gemerkt.';

  return (
    <MiniPlayground
      title="Falsche Daten vom Server"
      task="Der Typ sagt price: number. Lass den Server Text schicken."
      onReset={() => {
        setAnswer('number');
        setCheck(false);
      }}
      controls={
        <>
          <Segmented label="price in der Antwort" value={answer} options={ANSWER_OPTIONS} onChange={setAnswer} />
          <Toggle label="Zur Laufzeit prüfen" checked={check} onChange={setCheck} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={
                check
                  ? `const data: unknown = JSON.parse(text);
if (isProduct(data)) {
  show(<Total product={data} />);
} else {
  show(<p>Ungültige Antwort</p>);
}`
                  : `const product = JSON.parse(text) as Product;
show(<Total product={product} />);`
              }
            />
          ),
        },
      ]}
    >
      {check && !valid ? <p className="rtsx-total">Ungültige Antwort: price ist keine Zahl.</p> : <Total product={data as Product} />}
      <Facts
        items={[
          { label: 'Fehler beim Bauen', value: 'keine' },
          { label: 'Angezeigter Preis', value: valid ? 'richtig' : check ? 'keiner' : 'falsch', tone: valid || check ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}
