'use client';

import { Fragment, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-jsx.css';

// Drei kleine Demos zur Lektion „JSX verstehen“. Alles ist echtes React: Die Element-Objekte und das HTML
// werden zur Laufzeit gelesen. Nur die Compiler-Ausgabe ist vorab mit TypeScript 6.0 erzeugt.

function Part({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rjx-part">
      <p className="rjx-label">{label}</p>
      {children}
    </div>
  );
}

/* ---------- 1. JSX, Element-Objekt, Ergebnis ---------- */

function Price({ cents }: { cents: number }) {
  return <b>{(cents / 100).toFixed(2)} €</b>;
}

type AnyElement = ReactElement<Record<string, unknown>>;
type ExampleId = 'tag' | 'expression' | 'nested' | 'component' | 'fragment';

const userName = 'Ada';

const EXAMPLES: Record<ExampleId, { jsx: string; element: AnyElement; compiled: string; result: ReactNode }> = {
  tag: {
    jsx: '<p className="big">Mouse</p>',
    element: <p className="big">Mouse</p>,
    compiled: '_jsx("p", { className: "big", children: "Mouse" })',
    result: (
      <>
        Der Tag steht in <code>type</code>, Attribute und Inhalt in <code>props</code>.
      </>
    ),
  },
  expression: {
    jsx: '<p>Hello, {userName}!</p>',
    element: <p>Hello, {userName}!</p>,
    compiled: '_jsxs("p", { children: ["Hello, ", userName, "!"] })',
    result: (
      <>
        Im Objekt steht der Wert <code>&apos;Ada&apos;</code>, nicht die Variable.
      </>
    ),
  },
  nested: {
    jsx: '<p>Price: <b>49 €</b></p>',
    element: (
      <p>
        Price: <b>49 €</b>
      </p>
    ),
    compiled: '_jsxs("p", { children: ["Price: ", _jsx("b", { children: "49 €" })] })',
    result: (
      <>
        In <code>children</code> liegt ein zweites Element.
      </>
    ),
  },
  component: {
    jsx: '<Price cents={4999} />',
    element: <Price cents={4999} />,
    compiled: '_jsx(Price, { cents: 4999 })',
    result: (
      <>
        <code>type</code> ist die Funktion. Ihr Ergebnis steht nicht im Objekt.
      </>
    ),
  },
  fragment: {
    jsx: '<><b>Mouse</b> (new)</>',
    element: (
      <>
        <b>Mouse</b> (new)
      </>
    ),
    compiled: '_jsxs(_Fragment, { children: [_jsx("b", { children: "Mouse" }), " (new)"] })',
    result: 'Im DOM bleibt nur der Inhalt.',
  },
};

const EXAMPLE_OPTIONS = (Object.keys(EXAMPLES) as ExampleId[]).map((value) => ({ value, label: EXAMPLES[value].jsx }));

const isElement = (v: unknown): v is AnyElement => typeof v === 'object' && v !== null && 'type' in v && 'props' in v;

/** Name für type. Im fertigen Build sind Funktionsnamen gekürzt, deshalb der Vergleich mit der Funktion selbst. */
function typeText(type: unknown): string {
  if (type === Price) return 'Price';
  if (type === Fragment) return 'Fragment';
  return `'${String(type)}'`;
}

/** So viele Zeichen passen bei 375 px in eine Zeile */
const LINE = 37;

/** Schreibt den gelesenen Wert als Text auf: in einer Zeile, wenn er passt, sonst eingerückt */
function show(value: unknown, pad = '', used = 0): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value !== 'object' || value === null) return String(value);
  const inner = `${pad}  `;
  const list = Array.isArray(value);
  const [open, close] = list ? ['[', ']'] : ['{ ', ' }'];
  const entries: [prefix: string, text: (p: string, u: number) => string][] = list
    ? value.map((v) => ['', (p, u) => show(v, p, u)])
    : isElement(value)
      ? [
          ['type: ', () => typeText(value.type)],
          ['props: ', (p, u) => show(value.props, p, u)],
        ]
      : Object.entries(value).map(([k, v]) => [`${k}: `, (p, u) => show(v, p, u)]);
  const flat = open + entries.map(([k, t]) => k + t('', -Infinity)).join(', ') + close;
  if (pad.length + used + flat.length <= LINE) return flat;
  return `${open.trim()}\n${entries.map(([k, t]) => inner + k + t(inner, k.length)).join(',\n')}\n${pad}${close.trim()}`;
}

export function JsxElementDemo() {
  const [id, setId] = useState<ExampleId>('tag');
  const example = EXAMPLES[id];
  return (
    <MiniPlayground
      title="Vom JSX zum Element"
      task="Welches Objekt entsteht aus welchem JSX?"
      onReset={() => setId('tag')}
      controls={<Select label="JSX" value={id} options={EXAMPLE_OPTIONS} onChange={setId} />}
      result={example.result}
      details={[
        {
          label: 'Compiler-Ausgabe',
          content: (
            <>
              <MiniCode lang="text" code={example.compiled} />
              <p>Vorab mit TypeScript 6.0 erzeugt, ohne die Import-Zeile.</p>
            </>
          ),
        },
      ]}
    >
      <div className="rjx-grid rjx-grid--two">
        <Part label="React-Element (nur type und props)">
          <pre className="rjx-code">{show(example.element)}</pre>
        </Part>
        <Part label="Ergebnis im Browser">
          <div className="rjx-out">{example.element}</div>
        </Part>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Welche Werte erscheinen? ---------- */

type ValueId = 'string' | 'number' | 'zero' | 'true' | 'null' | 'undefined' | 'array' | 'object';

const VALUES: Record<ValueId, { label: string; value: unknown; result: ReactNode }> = {
  string: { label: "'Mouse'", value: 'Mouse', result: 'Ein String erscheint als Text.' },
  number: { label: '42', value: 42, result: 'Eine Zahl erscheint als Text.' },
  zero: { label: '0', value: 0, result: 'Auch die 0 ist eine Zahl und erscheint.' },
  true: {
    label: 'true',
    value: true,
    result: (
      <>
        Nichts. Bei <code>false</code> ist es genauso.
      </>
    ),
  },
  null: { label: 'null', value: null, result: 'Nichts. Der Absatz ist da, aber leer.' },
  undefined: { label: 'undefined', value: undefined, result: 'Nichts, wie bei null.' },
  array: { label: "['A', 'B']", value: ['A', 'B'], result: 'React zeigt jeden Eintrag, ohne Komma und ohne Leerzeichen.' },
  object: {
    label: "{ name: 'Mouse' }",
    value: { name: 'Mouse' },
    result: (
      <>
        React wirft einen Fehler, und es erscheint gar nichts. Gemeint war <code>value.name</code>.
      </>
    ),
  },
};

const VALUE_OPTIONS = (Object.keys(VALUES) as ValueId[]).map((value) => ({ value, label: VALUES[value].label }));

/**
 * Rendert <p>{value}</p> in einer eigenen React-Wurzel. So reißt der Fehler beim Objekt nicht die Seite mit,
 * und er landet hier statt in der Konsole.
 */
function ValueStage({ value, onHtml }: { value: unknown; onHtml: (html: string | null) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let active = true;
    const host = document.createElement('div');
    box.append(host);
    const root = createRoot(host, {
      onUncaughtError: () => {
        if (active) onHtml(null);
      },
    });
    const report = (p: HTMLParagraphElement | null) => {
      if (active && p) onHtml(p.outerHTML);
    };
    root.render(<p ref={report}>{value as ReactNode}</p>);
    return () => {
      active = false;
      host.remove();
      // Nicht während React noch arbeitet
      setTimeout(() => root.unmount());
    };
  }, [value, onHtml]);
  return <div ref={boxRef} className="rjx-out" />;
}

export function JsxValuesDemo() {
  const [id, setId] = useState<ValueId>('string');
  const [html, setHtml] = useState<string | null>('…');
  const { label, value, result } = VALUES[id];
  return (
    <MiniPlayground
      title="Was erscheint auf der Seite?"
      task={
        <>
          Rate zuerst: Was zeigt <code>{'<p>{value}</p>'}</code>?
        </>
      }
      onReset={() => setId('string')}
      controls={<Select label="value" value={id} options={VALUE_OPTIONS} onChange={setId} />}
      result={result}
      details={[
        {
          label: 'Fehlermeldung beim Objekt',
          content: (
            <>
              <MiniCode lang="text" code={'Objects are not valid as a React child\n(found: object with keys {name}). …'} />
              <p>So steht es in der Entwicklung in der Konsole. Der fertige Build zeigt nur eine Fehlernummer (#31).</p>
            </>
          ),
        },
      ]}
    >
      <Part label={`Ergebnis mit value = ${label}`}>
        <ValueStage value={value} onHtml={setHtml} />
      </Part>
      <Facts items={[{ label: 'HTML im DOM', value: html === null ? 'nichts, Fehler' : <code>{html}</code>, tone: html === null ? 'bad' : undefined }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Text oder HTML ---------- */

type InsertMode = 'text' | 'html';
const INSERT_OPTIONS = [
  { value: 'text' as const, label: '{review}' },
  { value: 'html' as const, label: '__html: review' },
];
const REVIEW = 'Very <b>good</b> keyboard';

export function JsxEscapeDemo() {
  const [mode, setMode] = useState<InsertMode>('text');
  const [count, setCount] = useState<number | null>(null);
  const outRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setCount(outRef.current?.querySelectorAll('b').length ?? null);
  }, [mode]);
  return (
    <MiniPlayground
      title="Text oder HTML?"
      task="Derselbe String, zwei Wege. Wann entsteht ein <b>-Element?"
      onReset={() => setMode('text')}
      controls={<Segmented label="Einfügen mit" value={mode} options={INSERT_OPTIONS} onChange={setMode} />}
      result={
        mode === 'text'
          ? 'React fügt den String als Text ein. Die Tags stehen lesbar da und bewirken nichts.'
          : 'Mit dangerouslySetInnerHTML liest der Browser den String als HTML. Bei fremden Daten wäre das eine Lücke.'
      }
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="text" code={mode === 'text' ? '<p>{review}</p>' : '<p dangerouslySetInnerHTML={{ __html: review }} />'} />,
        },
      ]}
    >
      <Part label="Der String in review">
        <pre className="rjx-code">{REVIEW}</pre>
      </Part>
      <Part label="Ergebnis im Browser">
        <div className="rjx-out" ref={outRef}>
          {mode === 'text' ? <p>{REVIEW}</p> : <p dangerouslySetInnerHTML={{ __html: REVIEW }} />}
        </div>
      </Part>
      <Facts items={[{ label: '<b>-Elemente im DOM (gezählt)', value: count ?? '…' }]} />
    </MiniPlayground>
  );
}
