'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-react-testen.css';

// Drei kleine Demos zur Lektion „React testen“. Die ersten beiden durchsuchen den echten DOM echter Komponenten,
// die Zeitleiste ist ein Modell. Vitest und Testing Library laufen hier nicht.

/* ---------- 1. Zwei Teststile gegen drei Fassungen ---------- */

type Version = 'original' | 'umbau' | 'fehler';
type Outcome = { ok: boolean; text: string };

const BUTTON_TEXT = 'In den Warenkorb';

function Original() {
  const [count, setCount] = useState(0);
  return (
    <div className="rte-shop">
      <button type="button" className="btn-add rte-btn" onClick={() => setCount(count + 1)}>
        {BUTTON_TEXT}
      </button>
      <p>{count} im Warenkorb</p>
    </div>
  );
}

/** Andere Klasse, anderer State. Für den Nutzer ändert sich nichts. */
function Umgebaut() {
  const [items, setItems] = useState<string[]>([]);
  return (
    <div className="rte-shop">
      <button type="button" className="cart-button rte-btn" onClick={() => setItems([...items, 'Keyboard'])}>
        {BUTTON_TEXT}
      </button>
      <p>{items.length} im Warenkorb</p>
    </div>
  );
}

/** Beim Umbau ging onClick verloren. */
function Kaputt() {
  const [count] = useState(0);
  return (
    <div className="rte-shop">
      <button type="button" className="btn-add rte-btn">
        {BUTTON_TEXT}
      </button>
      <p>{count} im Warenkorb</p>
    </div>
  );
}

const VERSIONS: Record<Version, { Component: () => ReactNode; code: string }> = {
  original: {
    Component: Original,
    code: `const [count, setCount] = useState(0);

<button
  className="btn-add"
  onClick={() => setCount(count + 1)}
>
  In den Warenkorb
</button>
<p>{count} im Warenkorb</p>`,
  },
  umbau: {
    Component: Umgebaut,
    code: `const [items, setItems] = useState<string[]>([]);

<button
  className="cart-button"
  onClick={() => setItems([...items, 'Keyboard'])}
>
  In den Warenkorb
</button>
<p>{items.length} im Warenkorb</p>`,
  },
  fehler: {
    Component: Kaputt,
    code: `const [count, setCount] = useState(0);

<button className="btn-add">
  In den Warenkorb
</button>
<p>{count} im Warenkorb</p>`,
  },
};

const TEST_CODE = `// 1. Klasse prüfen
const button = container.querySelector('.btn-add');
expect(button).toBeInTheDocument();

// 2. Klicken und lesen
await user.click(
  screen.getByRole('button', { name: 'In den Warenkorb' }),
);
expect(screen.getByText('1 im Warenkorb')).toBeInTheDocument();`;

const VERSION_RESULT: Record<Version, ReactNode> = {
  original: <>Alles funktioniert, und beide Tests sind grün.</>,
  umbau: <>Die App funktioniert, trotzdem ist der Klassen-Test rot. Ein Fehlalarm.</>,
  fehler: <>Der Knopf tut nichts mehr. Nur der Test mit dem Klick merkt es.</>,
};

function checkClass(root: HTMLElement): Outcome {
  const ok = root.querySelector('.btn-add') !== null;
  return { ok, text: ok ? '.btn-add gefunden' : '.btn-add fehlt' };
}

function checkClick(root: HTMLElement): Outcome {
  const button = [...root.querySelectorAll('button')].find((el) => el.textContent === BUTTON_TEXT);
  if (!button) return { ok: false, text: 'Knopf nicht gefunden' };
  flushSync(() => button.click());
  const text = root.querySelector('p')?.textContent ?? '';
  return { ok: text === '1 im Warenkorb', text: `danach „${text}“` };
}

function TestRow({ label, outcome }: { label: string; outcome?: Outcome }) {
  return (
    <li data-state={outcome ? (outcome.ok ? 'ok' : 'bad') : undefined}>
      <span>{label}</span>
      <strong>{outcome ? (outcome.ok ? '✓ grün' : '✗ rot') : 'noch nicht gestartet'}</strong>
      <span className="rte-detail">{outcome?.text ?? '–'}</span>
    </li>
  );
}

export function TeststilDemo() {
  const [version, setVersion] = useState<Version>('original');
  const [run, setRun] = useState(0);
  const [outcomes, setOutcomes] = useState<{ byClass: Outcome; byClick: Outcome } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const { Component, code } = VERSIONS[version];

  const restart = (next: Version) => {
    setVersion(next);
    setRun(run + 1);
    setOutcomes(null);
  };

  function runTests() {
    // Wie jeder Test: mit einer frischen Komponente anfangen
    flushSync(() => setRun(run + 1));
    const root = rootRef.current;
    if (!root) return;
    setOutcomes({ byClass: checkClass(root), byClick: checkClick(root) });
  }

  return (
    <MiniPlayground
      title="Welcher Test merkt es?"
      task="Starte die Tests für alle drei Fassungen."
      onReset={() => restart('original')}
      controls={
        <Segmented
          label="Fassung"
          value={version}
          onChange={restart}
          options={[
            { value: 'original', label: 'Original' },
            { value: 'umbau', label: 'Umbau' },
            { value: 'fehler', label: 'Fehler' },
          ]}
        />
      }
      result={outcomes ? VERSION_RESULT[version] : <>Klick auch selbst auf „{BUTTON_TEXT}“. Vor den Tests beginnt die Komponente neu.</>}
      details={[
        { label: 'Komponente', content: <MiniCode lang="text" code={code} label="Diese Fassung" /> },
        { label: 'Tests', content: <MiniCode lang="text" code={TEST_CODE} label="Die beiden Tests" /> },
      ]}
    >
      <div ref={rootRef}>
        <Component key={run} />
      </div>
      <button type="button" className="rte-run" onClick={runTests}>
        Beide Tests starten
      </button>
      <div role="status">
        <ul className="rte-tests">
          <TestRow label="Klasse prüfen" outcome={outcomes?.byClass} />
          <TestRow label="Klicken und lesen" outcome={outcomes?.byClick} />
        </ul>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Welche Abfrage passt? ---------- */

type Kind = 'getBy' | 'queryBy';
type Target = 'save' | 'buttons' | 'deleteRole' | 'deleteText' | 'label' | 'alert';

/** Sehr kleine Suche: Tag statt vollständiger Rollenberechnung, Text statt vollständiger Namensberechnung */
const byRole = (root: HTMLElement, selector: string, name?: string) =>
  [...root.querySelectorAll<HTMLElement>(selector)].filter((el) => name === undefined || el.textContent === name);
const byText = (root: HTMLElement, text: string) => [...root.querySelectorAll<HTMLElement>('*')].filter((el) => el.children.length === 0 && el.textContent === text);
const byLabel = (root: HTMLElement, text: string) => [...root.querySelectorAll('input')].filter((el) => [...(el.labels ?? [])].some((l) => l.textContent === text));

const TARGETS: Record<Target, { label: string; call: string; find: (root: HTMLElement) => HTMLElement[]; note: ReactNode }> = {
  save: {
    label: 'Rolle button, Name „Speichern“',
    call: "ByRole('button', { name: 'Speichern' })",
    find: (root) => byRole(root, 'button', 'Speichern'),
    note: <>Genau ein Treffer. Rolle und Name sind die beste Wahl.</>,
  },
  buttons: {
    label: 'Rolle button, ohne Namen',
    call: "ByRole('button')",
    find: (root) => byRole(root, 'button'),
    note: <>Zwei Treffer, die Abfrage wirft. Ein Name macht es eindeutig.</>,
  },
  deleteRole: {
    label: 'Rolle button, Name „Löschen“',
    call: "ByRole('button', { name: 'Löschen' })",
    find: (root) => byRole(root, 'button', 'Löschen'),
    note: <>„Löschen“ ist nur ein div. Die Suche zeigt dir also ein Problem im Markup.</>,
  },
  deleteText: {
    label: 'Text „Löschen“',
    call: "ByText('Löschen')",
    find: (root) => byText(root, 'Löschen'),
    note: <>Gefunden. Dass das div nicht per Tastatur geht, merkst du so nicht.</>,
  },
  label: {
    label: 'Label „E-Mail“',
    call: "ByLabelText('E-Mail')",
    find: (root) => byLabel(root, 'E-Mail'),
    note: <>Gefunden über das Label, so wie es auch ein Nutzer findet.</>,
  },
  alert: {
    label: 'Rolle alert',
    call: "ByRole('alert')",
    find: (root) => byRole(root, '[role="alert"]'),
    note: <>Es gibt keine Fehlermeldung. Genau das prüfst du mit queryBy.</>,
  },
};
const TARGET_OPTIONS = (Object.keys(TARGETS) as Target[]).map((value) => ({ value, label: TARGETS[value].label }));

function answer(kind: Kind, count: number): { value: string; tone?: 'good' | 'bad' } {
  if (count === 1) return { value: 'gibt das Element zurück', tone: 'good' };
  if (count > 1) return { value: 'wirft: mehrere gefunden', tone: 'bad' };
  return kind === 'getBy' ? { value: 'wirft: nicht gefunden', tone: 'bad' } : { value: 'gibt null zurück' };
}

export function AbfrageDemo() {
  const [kind, setKind] = useState<Kind>('getBy');
  const [target, setTarget] = useState<Target>('save');
  const [hits, setHits] = useState<string[]>(['save']);
  const formRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { call, find, note } = TARGETS[target];

  // Nach dem Commit im echten DOM suchen
  useEffect(() => {
    if (formRef.current) setHits(find(formRef.current).map((el) => el.dataset.el ?? ''));
  }, [find]);

  const mark = (id: string) => ({ 'data-el': id, 'data-hit': hits.includes(id) || undefined });
  const { value, tone } = answer(kind, hits.length);

  return (
    <MiniPlayground
      title="Welche Abfrage passt?"
      task="Wähle eine Suche. Treffer werden umrahmt."
      onReset={() => {
        setKind('getBy');
        setTarget('save');
      }}
      controls={
        <>
          <Select label="Suche" value={target} onChange={setTarget} options={TARGET_OPTIONS} />
          <Segmented
            label="Variante"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'getBy', label: 'getBy' },
              { value: 'queryBy', label: 'queryBy' },
            ]}
          />
        </>
      }
      result={note}
    >
      <div ref={formRef} className="rte-form" data-a11y-demo="bad">
        <label htmlFor="rte-email">E-Mail</label>
        <input id="rte-email" ref={inputRef} type="email" autoComplete="off" defaultValue="ada@example.com" {...mark('email')} />
        <div className="rte-actions">
          <button type="button" className="rte-btn" {...mark('save')}>
            Speichern
          </button>
          <button type="button" className="rte-btn" {...mark('cancel')}>
            Abbrechen
          </button>
          {/* Absichtlich falsch: sieht aus wie ein Knopf, ist aber keiner */}
          <div
            className="rte-btn"
            onClick={() => {
              if (inputRef.current) inputRef.current.value = '';
            }}
            {...mark('delete')}
          >
            Löschen
          </div>
        </div>
      </div>
      <p className="rte-call">
        <span>Vereinfachtes Modell der Suche</span>
        <code>
          screen.{kind.replace('By', '')}
          {call}
        </code>
      </p>
      <Facts items={[{ label: 'Treffer: ' + hits.length, value, tone }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Einmal schauen oder warten ---------- */

type Wait = 'getBy' | 'findBy';
const LIMIT = 1000;
const STEP = 50;
const x = (ms: number) => 10 + (ms / 1600) * 300;

export function WartenDemo() {
  const [kind, setKind] = useState<Wait>('getBy');
  const [delay, setDelay] = useState(700);

  const end = kind === 'getBy' ? 0 : Math.min(delay, LIMIT);
  const ok = kind === 'findBy' && delay < LIMIT;
  const looks = Array.from({ length: Math.floor(end / STEP) + 1 }, (_, i) => i * STEP);

  let result: ReactNode;
  if (kind === 'getBy') result = <>Beim Start steht nur „Lädt …“ da. getBy schaut einmal und wirft sofort.</>;
  else if (ok) result = <>findBy schaut immer wieder nach und ist fertig, sobald die Liste da ist.</>;
  else result = <>Die Antwort kommt zu spät. Nach 1000 ms gibt findBy auf und der Test ist rot.</>;

  return (
    <MiniPlayground
      title="Schauen oder warten?"
      task="Wechsle die Abfrage und lass die Antwort später kommen."
      onReset={() => {
        setKind('getBy');
        setDelay(700);
      }}
      controls={
        <>
          <Segmented
            label="Abfrage"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'getBy', label: 'getBy' },
              { value: 'findBy', label: 'await findBy' },
            ]}
          />
          <Slider label="Antwort kommt nach" value={delay} min={100} max={1500} step={200} unit=" ms" onChange={setDelay} />
        </>
      }
      result={result}
    >
      <figure className="rte-time">
        <figcaption>Vereinfachtes Modell, Zeit in Millisekunden</figcaption>
        <svg
          viewBox="0 0 320 138"
          role="img"
          aria-label={`Die Liste erscheint nach ${delay} Millisekunden. ${kind} schaut ${kind === 'getBy' ? 'einmal beim Start' : `von 0 bis ${end} Millisekunden immer wieder`}. Der Test ist ${ok ? 'grün' : 'rot'}.`}
        >
          <text x="10" y="16">
            Seite
          </text>
          <rect className="rte-loading" x={x(0)} y="24" width={x(delay) - x(0)} height="26" />
          <rect className="rte-list" x={x(delay)} y="24" width={x(1600) - x(delay)} height="26" />
          {delay >= 500 && (
            <text x={x(0) + 6} y="42">
              Lädt …
            </text>
          )}
          {delay <= 1300 && (
            <text className="rte-strong" x={x(delay) + 6} y="42">
              Liste
            </text>
          )}
          <text x="10" y="74">
            {kind} schaut nach
          </text>
          {looks.map((ms) => (
            <line key={ms} className="rte-look" x1={x(ms)} x2={x(ms)} y1="82" y2="102" />
          ))}
          <text className={ok ? 'rte-ok' : 'rte-bad'} x={x(end) + 8} y="98">
            {ok ? '✓ gefunden' : '✗ wirft'}
          </text>
          <line className="rte-axis" x1={x(0)} x2={x(1600)} y1="112" y2="112" />
          {[0, 500, 1000, 1500].map((ms) => (
            <g key={ms}>
              <line className="rte-axis" x1={x(ms)} x2={x(ms)} y1="112" y2="117" />
              <text x={x(ms)} y="132" textAnchor={ms === 0 ? 'start' : 'middle'}>
                {ms}
              </text>
            </g>
          ))}
        </svg>
      </figure>
      <Facts items={[{ label: 'Test', value: ok ? `✓ grün nach ${end} ms` : `✗ rot nach ${end} ms`, tone: ok ? 'good' : 'bad' }]} />
    </MiniPlayground>
  );
}
