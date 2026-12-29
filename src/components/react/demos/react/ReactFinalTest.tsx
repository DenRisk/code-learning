'use client';

import {
  Activity,
  Component,
  Suspense,
  createContext,
  memo,
  startTransition,
  use,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { FinalTest, TextMeasure, rich, type FinalArea, type FinalKind } from '@/components/react/FinalTest';
import { reactGroups } from '@/data/curriculum/react';

/*
 * Abschließender Wissenstest React (Lektion react/abschlusstest).
 * Hier stehen nur die Fragen, die Bedienung liefert components/react/FinalTest.tsx.
 * Keine Punkte außer „x von y“, kein Timer, nichts wird gespeichert.
 *
 * Viele Vorhersage-Fragen haben eine Messung: Fester Code aus dieser Datei läuft nach dem Prüfen
 * mit echtem React in einem eigenen, unsichtbaren Root und wird danach abgebaut (LiveMeasure).
 * Der eigene Root hat kein StrictMode, die Ergebnisse sind also in Entwicklung und Produktion gleich.
 *
 * Neue Fragen: in AREAS beim passenden Bereich ergänzen (oder einen neuen Bereich anhängen),
 * in SHORT den Kurznamen der Lektion eintragen und die Zahlen in abschlusstest.mdx anpassen.
 */

interface Question {
  id: string;
  /** Slug der Lektion ohne „react/“ */
  lesson: string;
  kind: FinalKind;
  q: string;
  /** Höchstens 14 Zeilen mit je 41 Zeichen, sonst scrollt der Code am Handy seitlich */
  code?: string;
  options: string[];
  answer: number[];
  explain: string;
  /** Echte Messung nach dem Prüfen */
  measure?: ReactNode;
}

interface Area {
  id: string;
  title: string;
  questions: Question[];
}

/** Titel der Lektionen aus dem Kursplan */
const TITLES = new Map(reactGroups.flatMap((g) => g.outline ?? []).map((l) => [l.slug, l.title]));

/** Kurze Namen für die Auswertung, dieselben wie in der Tabelle der Lektion */
const SHORT: Record<string, string> = {
  'was-ist-react': 'Was ist React?',
  jsx: 'JSX',
  'komponenten-props': 'Props',
  'bedingungen-listen': 'Listen',
  events: 'Events',
  'use-state': 'useState',
  'state-snapshot-batching': 'Snapshot und Batching',
  'objekte-arrays-state': 'Objekte im State',
  'state-struktur': 'State-Struktur',
  'render-commit': 'Render und Commit',
  'reconciliation-key': 'key',
  'reine-komponenten-strictmode': 'Reine Komponenten',
  'refs-dom': 'Refs',
  'use-effect': 'useEffect',
  'effect-abhaengigkeiten': 'Abhängigkeiten',
  'kein-effect': 'Ohne Effect',
  'use-layout-effect': 'useLayoutEffect',
  'eigene-hooks': 'Eigene Hooks',
  'use-reducer': 'useReducer',
  context: 'Context',
  'react-typescript': 'TypeScript',
  'komposition-muster': 'Komposition',
  'portale-dialoge': 'Portale',
  'fehler-abfangen': 'Error Boundaries',
  klassenkomponenten: 'Klassen',
  formulare: 'Formulare',
  actions: 'Actions',
  'formulare-praxis': 'Formular-Praxis',
  'daten-laden': 'Daten laden',
  'suspense-use': 'Suspense',
  'tanstack-query': 'TanStack Query',
  memo: 'memo',
  'react-compiler': 'Compiler',
  'concurrent-rendering': 'Concurrent Rendering',
  'messen-verbessern': 'Messen',
  'view-transition-activity': 'Activity',
  'state-strategie': 'State-Strategie',
  'zustand-redux-toolkit': 'Zustand und Redux',
  'react-router': 'React Router',
  'ssr-hydration': 'Hydration',
  'server-components': 'Server Components',
  'server-functions': 'Server Functions',
  nextjs: 'Next.js',
  'react-testen': 'Testen',
  'architektur-styling': 'Architektur und Styling',
  'typische-fehler': 'Debugging',
};

const TRUE_FALSE = ['Richtig', 'Falsch'];

/* ------------------------------------------------------------------ Messung mit echtem React */

type Log = (text: string) => void;
type Tools = { host: HTMLElement; log: Log; click: (label: string) => Promise<void>; text: () => string };

const pause = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Rendert festen Code in einen eigenen Root, spielt die Klicks nach und räumt wieder auf */
async function runLive(render: (log: Log) => ReactNode, play?: (tools: Tools) => Promise<void>): Promise<string> {
  const lines: string[] = [];
  const log: Log = (t) => lines.push(t);
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;width:300px;visibility:hidden;';
  document.body.append(host);
  // Fehler gehören hier zum Versuch, sie sollen nicht in die Konsole der Seite
  const root = createRoot(host, { onCaughtError: () => {} });
  try {
    root.render(render(log));
    await pause(40);
    await play?.({
      host,
      log,
      text: () => (host.textContent ?? '').trim(),
      click: async (label) => {
        const button = [...host.querySelectorAll<HTMLElement>('button, a')].find((b) => b.dataset.t === label || b.textContent === label);
        if (!button) throw new Error(`Knopf „${label}“ fehlt`);
        button.click();
        await pause(40);
      },
    });
    return lines.join('\n');
  } finally {
    root.unmount();
    host.remove();
  }
}

function LiveMeasure({ render, play }: { render: (log: Log) => ReactNode; play?: (tools: Tools) => Promise<void> }) {
  const [result, setResult] = useState<string | null>(null);
  useEffect(() => {
    let ignore = false;
    // Erst nach dem Effect starten, damit die beiden Roots sich nicht in die Quere kommen
    const id = window.setTimeout(() => {
      runLive(render, play)
        .catch((err: unknown) => `Messung nicht möglich: ${err instanceof Error ? err.message : String(err)}`)
        .then((text) => {
          if (!ignore) setResult(text);
        });
    }, 0);
    return () => {
      ignore = true;
      window.clearTimeout(id);
    };
  }, [render, play]);
  return (
    <div className="ftest-measure" role="status">
      <p className="ftest-measure-label">Gerade in deinem Browser mit React ausgeführt:</p>
      <pre>{result ?? 'läuft …'}</pre>
    </div>
  );
}

/* Die Komponenten der Messungen: derselbe Code wie in der Frage, nur mit log statt console.log */

function LinkCard({ log }: { log: Log }) {
  return (
    <div onClick={() => log('Karte')}>
      <a
        href="/kb"
        onClick={(e) => {
          e.preventDefault();
          log('Link');
        }}
      >
        Keyboard
      </a>
    </div>
  );
}

function TagButton() {
  const [tags, setTags] = useState(['A']);
  function handleClick() {
    setTags([...tags, 'B']);
    setTags([...tags, 'C']);
    setTags((prev) => [...prev, 'D']);
  }
  return (
    <button data-t="los" onClick={handleClick}>
      {tags.join(' ')}
    </button>
  );
}

function FlushOrder({ log }: { log: Log }) {
  const [count, setCount] = useState(0);
  const [status, setStatus] = useState('');
  const [hint, setHint] = useState('');
  log(`Render: ${count} ${status} ${hint}`.trim());
  function handleClick() {
    log('Klick');
    flushSync(() => setCount(1));
    setStatus('ok');
    setHint('Fertig');
  }
  return <button onClick={handleClick}>Los</button>;
}

function Left({ log }: { log: Log }) {
  const [n, setN] = useState(0);
  log('Left');
  return (
    <button data-t="links" onClick={() => setN(n + 1)}>
      {n}
    </button>
  );
}
function Right({ log }: { log: Log }) {
  log('Right');
  return <p>Rechts</p>;
}
function Neighbours({ log }: { log: Log }) {
  log('App');
  return (
    <>
      <Left log={log} />
      <Right log={log} />
    </>
  );
}

function Counter({ name = '' }: { name?: string }) {
  const [n, setN] = useState(0);
  return (
    <button data-t={`plus${name}`} onClick={() => setN(n + 1)}>
      {name}
      {n}
    </button>
  );
}
function HideShow() {
  const [show, setShow] = useState(true);
  return (
    <>
      <button data-t="um" onClick={() => setShow(!show)} />
      {show && <Counter />}
    </>
  );
}
function Swap() {
  const [flip, setFlip] = useState(false);
  const a = <Counter key="a" name="A" />;
  const b = <Counter key="b" name="B" />;
  return (
    <>
      <button data-t="um" onClick={() => setFlip(!flip)} />
      <p>{flip ? [b, a] : [a, b]}</p>
    </>
  );
}

let sharedTimer = 0;
function AddButton({ name }: { name: string }) {
  const [on, setOn] = useState(false);
  function handleClick() {
    setOn(true);
    clearTimeout(sharedTimer);
    sharedTimer = window.setTimeout(() => setOn(false), 200);
  }
  return (
    <button data-t={name} onClick={handleClick}>
      {name}
      {on && ' ✓'}
    </button>
  );
}

function TwoEffects({ log }: { log: Log }) {
  const [page, setPage] = useState(1);
  useEffect(() => {
    log('A an');
    return () => log('A aus');
  }, [log]);
  useEffect(() => {
    log('B an');
    return () => log('B aus');
  }, [page, log]);
  return (
    <button
      onClick={() => {
        log('Wechsel auf Seite 2');
        setPage(2);
      }}
    >
      Weiter
    </button>
  );
}

function EffectOrder({ log }: { log: Log }) {
  useEffect(() => {
    log('Effect');
  });
  useLayoutEffect(() => {
    log('Layout');
  });
  log('Render');
  return <p>Box</p>;
}

function stepReducer(n: number, action: 'add' | 'double') {
  return action === 'add' ? n + 1 : n * 2;
}
function Steps() {
  const [n, dispatch] = useReducer(stepReducer, 1);
  function handleClick() {
    dispatch('add');
    dispatch('double');
    dispatch('add');
  }
  return (
    <button data-t="los" onClick={handleClick}>
      {n}
    </button>
  );
}

const ThemeContext = createContext('system');
const ThemeLabel = () => <i>{useContext(ThemeContext)} </i>;

function Repeat({ n, render }: { n: number; render: (i: number) => ReactNode }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < n; i++) out.push(render(i));
  return <p>{out}</p>;
}

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <p>Ups</p> : this.props.children;
  }
}

class Profile extends Component<{ log: Log }, { count: number; user: { name: string; city?: string } }> {
  state = { count: 1, user: { name: 'Mia', city: 'Berlin' } };
  rename = () => this.setState({ user: { name: 'Bo' } });
  render() {
    this.props.log(JSON.stringify(this.state, null, 1).replace(/\s+/g, ' '));
    return <button onClick={this.rename}>Umbenennen</button>;
  }
}

function TwoFields() {
  const [b, setB] = useState('');
  return (
    <form action={async () => {}}>
      <input name="a" aria-label="a" />
      <input name="b" aria-label="b" value={b} onChange={(e) => setB(e.target.value)} />
      <button>Senden</button>
    </form>
  );
}
const typeInto = (input: HTMLInputElement, text: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

const NEVER = new Promise<string>(() => {});
const Reviews = () => <p>{use(NEVER)}</p>;

const SIZES = ['S', 'M'];
const Row = memo(function Row({ name, log }: { name: string; sizes: string[]; log: Log }) {
  log(name);
  return <li>{name}</li>;
});
function MemoShop({ log }: { log: Log }) {
  const [on, setOn] = useState(false);
  return (
    <>
      <button
        data-t="neu"
        onClick={() => {
          log('Shop rendert neu');
          setOn(!on);
        }}
      />
      <Row name="A" sizes={SIZES} log={log} />
      <Row name="B" sizes={['S', 'M']} log={log} />
      <Row name="C" sizes={SIZES} log={log} />
    </>
  );
}

function TabButton({ log }: { log: Log }) {
  const [tab, setTab] = useState('a');
  function handleClick() {
    log('1');
    startTransition(() => {
      log('2');
      setTab('b');
    });
    log('3');
  }
  return (
    <button data-t="tab" onClick={handleClick}>
      {tab}
    </button>
  );
}

function NoisyCounter({ log }: { log: Log }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    log('an');
    return () => log('aus');
  }, [log]);
  return (
    <button data-t="plus" onClick={() => setN(n + 1)}>
      {n}
    </button>
  );
}
function HiddenArea({ log }: { log: Log }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button data-t="um" onClick={() => setOpen(!open)} />
      <Activity mode={open ? 'visible' : 'hidden'}>
        <NoisyCounter log={log} />
      </Activity>
    </>
  );
}

function StaleLabel({ log }: { log: Log }) {
  const [count, setCount] = useState(0);
  // Bewusst falsch wie in der Frage: Die leere Liste behält den ersten Text
  const label = useMemo(() => `${count} Artikel`, []);
  log(`State: ${count}, Anzeige: ${label}`);
  return (
    <button data-t="plus" onClick={() => setCount(count + 1)}>
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ Fragen */

const AREAS: Area[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen',
    questions: [
      {
        id: 'knopf-weg',
        lesson: 'was-ist-react',
        kind: 'Einfachauswahl',
        q: '`status` wechselt von `open` auf `sent`. Wer entfernt den Knopf aus dem DOM?',
        code: `function Order({ status }: Props) {
  if (status === 'sent') {
    return <p>Danke!</p>;
  }
  return <button>Bestellen</button>;
}`,
        options: [
          'React, denn im neuen Ergebnis kommt kein Knopf mehr vor.',
          'Niemand. Es fehlt ein Aufruf von `button.remove()`.',
          'Du selbst, in einem Effect nach dem Wechsel.',
          'Der Browser, sobald `Order` zu Ende gelaufen ist.',
        ],
        answer: [0],
        explain:
          'Du beschreibst nur, wie die Seite für `sent` aussieht. React vergleicht das mit dem vorigen Ergebnis und ändert den DOM. Verlockend ist die Suche nach dem fehlenden Befehl, denn mit reinen DOM-Methoden müsstest du ihn wirklich selbst schreiben.',
      },
      {
        id: 'jsx-werte',
        lesson: 'jsx',
        kind: 'Vorhersage',
        q: 'Welcher Text steht auf der Seite?',
        code: `<p>
  {['A', 'B']}
  {false}
  {0}
  {'!'}
</p>`,
        options: ['`AB0!`', '`AB!`', '`A,B0!`', '`ABfalse0!`'],
        answer: [0],
        explain:
          'React zeigt die Einträge eines Arrays nacheinander an, ohne Komma. `false` zeigt nichts, die Zahl `0` dagegen schon. Verlockend ist `AB!`, weil `0` in JavaScript auch als falsch gilt. Leer bleiben aber nur `true`, `false`, `null` und `undefined`.',
        measure: (
          <LiveMeasure
            render={() => (
              <p>
                {['A', 'B']}
                {false}
                {0}
                {'!'}
              </p>
            )}
            play={async ({ log, text }) => log(`Text: ${text()}`)}
          />
        ),
      },
      {
        id: 'style-string',
        lesson: 'jsx',
        kind: 'Fehlersuche',
        q: 'Eine dieser Angaben lässt React beim Rendern abbrechen. Welche?',
        code: `<label
  for="mail"
  class="field"
  style="color: red"
>
  E-Mail
</label>`,
        options: ['`style="color: red"`', '`for="mail"`', '`class="field"`', 'Keine. So schreibt man es auch in HTML.'],
        answer: [0],
        explain:
          '`style` braucht ein Objekt: `style={{ color: \'red\' }}`. Bei einem Text wirft React einen Fehler. `class` und `for` sind zwar auch falsch, denn sie heißen `className` und `htmlFor`. Dafür gibt es in der Entwicklung aber nur eine Warnung.',
      },
      {
        id: 'prop-text',
        lesson: 'komponenten-props',
        kind: 'Vorhersage',
        q: 'Eine JavaScript-Datei ohne Typen. Was zeigt die Seite?',
        code: `function Cart({ quantity }) {
  return <p>{quantity + 1}</p>;
}

<Cart quantity="2" />`,
        options: ['`21`', '`3`', '`NaN`', '`2`'],
        answer: [0],
        explain:
          'In Anführungszeichen ist eine Prop immer ein Text. `\'2\' + 1` hängt die 1 deshalb an. Eine Zahl gehört in geschweifte Klammern: `quantity={2}`. Die `3` ist verlockend, weil HTML-Attribute genauso aussehen. Mit `quantity: number` hätte TypeScript den Fehler gemeldet.',
      },
      {
        id: 'key-innen',
        lesson: 'bedingungen-listen',
        kind: 'Fehlersuche',
        q: 'React warnt, dass jedes Kind einer Liste einen eindeutigen `key` braucht. Warum?',
        code: `function Row({ name }: Props) {
  return <li key={name}>{name}</li>;
}

const rows = names.map((name) => (
  <Row name={name} />
));`,
        options: [
          'Der `key` steht am `<li>`, er gehört an `<Row>`.',
          'Ein Name darf kein `key` sein, nur eine Zahl.',
          '`Row` muss den `key` als Prop annehmen und weitergeben.',
          'Um die Liste fehlt ein Fragment.',
        ],
        answer: [0],
        explain:
          'React braucht den `key` am Element, das direkt in `map` entsteht: `<Row key={name} name={name} />`. Am `<li>` in der Komponente bewirkt er nichts. Weitergeben geht auch nicht, denn `key` kommt nicht als Prop an. Ein Text ist als `key` in Ordnung, solange er eindeutig ist.',
      },
    ],
  },
  {
    id: 'state',
    title: 'Events und State',
    questions: [
      {
        id: 'link-in-karte',
        lesson: 'events',
        kind: 'Vorhersage',
        q: 'Der Nutzer klickt auf den Link. Was passiert?',
        code: `<article
  onClick={() => console.log('Karte')}
>
  <a href="/kb" onClick={(e) => {
    e.preventDefault();
    console.log('Link');
  }}>
    Keyboard
  </a>
</article>`,
        options: [
          '`Link`, dann `Karte`. Die Seite wechselt nicht.',
          'Nur `Link`. Die Seite wechselt nicht.',
          '`Karte`, dann `Link`. Die Seite wechselt nicht.',
          '`Link`, dann `Karte`. Danach öffnet sich `/kb`.',
        ],
        answer: [0],
        explain:
          '`preventDefault()` verhindert nur, dass der Browser dem Link folgt. Das Event steigt trotzdem zur Karte auf. Verlockend ist „Nur `Link`“, aber dafür bräuchtest du `stopPropagation()`. Die beiden Methoden haben nichts miteinander zu tun.',
        measure: (
          <LiveMeasure
            render={(log) => <LinkCard log={log} />}
            play={async ({ click }) => click('Keyboard')}
          />
        ),
      },
      {
        id: 'falsche-klammern',
        lesson: 'use-state',
        kind: 'Fehlersuche',
        q: 'In JavaScript fehlt im Knopf die Zahl. Beim Klick kommt der Fehler `setCount is not a function`. Warum?',
        code: `const { count, setCount } = useState(0);

return (
  <button onClick={() => setCount(1)}>
    Artikel: {count}
  </button>
);`,
        options: [
          '`useState` gibt ein Array zurück und kein Objekt.',
          'Der Startwert `0` ist falsch, es muss `null` sein.',
          '`setCount` darf nicht direkt im `onClick` stehen.',
          'Der Name muss `updateCount` heißen, `set` ist reserviert.',
        ],
        answer: [0],
        explain:
          'Es fehlen die eckigen Klammern: `const [count, setCount] = useState(0)`. Ein Array hat keine Eigenschaft `count` oder `setCount`, beide Variablen sind `undefined`. Der Verdacht fällt leicht auf den Startwert, aber eine `0` würde React anzeigen.',
      },
      {
        id: 'drei-setter',
        lesson: 'state-snapshot-batching',
        kind: 'Vorhersage',
        q: 'Der Nutzer klickt einmal. Was steht danach in `tags`?',
        code: `const [tags, setTags] = useState(['A']);

function handleClick() {
  setTags([...tags, 'B']);
  setTags([...tags, 'C']);
  setTags((prev) => [...prev, 'D']);
}`,
        options: ['`A`, `C`, `D`', '`A`, `B`, `C`, `D`', '`A`, `D`', '`A`, `C`'],
        answer: [0],
        explain:
          '`tags` ist im ganzen Handler das Array mit `A`. Die zweite Zeile baut darauf auf und überschreibt damit das Ergebnis der ersten. Der Updater bekommt dagegen den vorgemerkten Stand `A`, `C` und hängt `D` an. Alle vier Buchstaben sind verlockend, dafür müssten aber alle Zeilen Updater sein.',
        measure: (
          <LiveMeasure
            render={() => <TagButton />}
            play={async ({ click, log, text }) => {
              log(`vorher: ${text()}`);
              await click('los');
              log(`nachher: ${text()}`);
            }}
          />
        ),
      },
      {
        id: 'flushsync-render',
        lesson: 'state-snapshot-batching',
        kind: 'Vorhersage',
        q: 'Jeder Setter bekommt einen neuen Wert. Wie oft rendert die Komponente nach einem Klick?',
        code: `function handleClick() {
  flushSync(() => setCount(1));
  setStatus('ok');
  setHint('Fertig');
}`,
        options: ['Zweimal', 'Einmal', 'Dreimal', 'Viermal'],
        answer: [0],
        explain:
          '`flushSync` rendert sofort, das ist der erste Render. Die beiden anderen Setter fasst React danach zu einem zweiten zusammen. „Einmal“ ist verlockend, weil React sonst alles in einem Handler bündelt. `flushSync` ist die Ausnahme.',
        measure: (
          <LiveMeasure
            render={(log) => <FlushOrder log={log} />}
            play={async ({ click }) => click('Los')}
          />
        ),
      },
      {
        id: 'with-minus-eins',
        lesson: 'objekte-arrays-state',
        kind: 'Vorhersage',
        q: 'Was steht in `next`?',
        code: `const cart = ['Mouse', 'Cable'];
const index = cart.indexOf('Monitor');
const next = cart.with(index, 'Stand');`,
        options: ["`['Mouse', 'Stand']`", "`['Mouse', 'Cable']`", "`['Mouse', 'Cable', 'Stand']`", 'Nichts, es gibt einen Fehler.'],
        answer: [0],
        explain:
          '`indexOf` findet nichts und gibt `-1` zurück. `with` zählt negative Zahlen von hinten und ersetzt darum den letzten Eintrag. Verlockend ist, dass ohne Treffer nichts passiert. Prüfe den Index vorher oder nimm `map`, dann bleibt die Liste ohne Treffer gleich.',
        measure: (
          <TextMeasure
            run={() => {
              const cart = ['Mouse', 'Cable'];
              const index = cart.indexOf('Monitor');
              return `index: ${index}\nnext: ${JSON.stringify(cart.with(index, 'Stand'))}`;
            }}
          />
        ),
      },
      {
        id: 'akkordeon',
        lesson: 'state-struktur',
        kind: 'Einfachauswahl',
        q: 'Eine Seite hat drei aufklappbare Bereiche. Höchstens einer darf offen sein. Welcher State passt?',
        options: [
          '`openId` im gemeinsamen Elternteil: die ID des offenen Bereichs oder `null`',
          '`isOpen` in jedem Bereich',
          '`isOpen` in jedem Bereich, dazu ein Effect, der die anderen schließt',
          'Drei Booleans im gemeinsamen Elternteil',
        ],
        answer: [0],
        explain:
          'Mit einer ID können nie zwei Bereiche zugleich offen sein. Drei Booleans im Elternteil sind verlockend, erlauben aber genau diesen verbotenen Zustand, und jeder Handler muss ihn verhindern. State im Bereich selbst kennt die Nachbarn nicht.',
      },
    ],
  },
  {
    id: 'rendern',
    title: 'Wie React rendert',
    questions: [
      {
        id: 'nachbar',
        lesson: 'render-commit',
        kind: 'Vorhersage',
        q: 'Was loggt ein Klick?',
        code: `function Left() {
  const [n, setN] = useState(0);
  console.log('Left');
  return <button onClick={
    () => setN(n + 1)}>{n}</button>;
}
function Right() {
  console.log('Right');
  return <p>Rechts</p>;
}
function App() {
  console.log('App');
  return <><Left /><Right /></>;
}`,
        options: ['`Left`', '`Left`, `Right`', '`App`, `Left`, `Right`', '`App`, `Left`'],
        answer: [0],
        explain:
          'Der State gehört `Left`. Ein Update rendert die Komponente mit dem State und alles darunter, hier also nur `Left`. Elternteil und Nachbarn laufen nicht. Verlockend ist die Vorstellung, React rendere bei jeder Änderung die ganze App. Mit StrictMode stünde `Left` in der Entwicklung zweimal da.',
        measure: (
          <LiveMeasure
            render={(log) => <Neighbours log={log} />}
            play={async ({ click, log }) => {
              log('Klick');
              await click('links');
            }}
          />
        ),
      },
      {
        id: 'aus-und-ein',
        lesson: 'reconciliation-key',
        kind: 'Vorhersage',
        q: '`Counter` zählt in eigenem State und steht auf 3. `show` wechselt auf `false` und wieder auf `true`. Was zeigt `Counter`?',
        code: `<div>
  {show && <Counter />}
</div>`,
        options: ['`0`, der State beginnt neu', '`3`, der Platz im Baum ist derselbe', '`4`, weil `Counter` noch einmal rendert', 'Nichts, bis der Nutzer klickt'],
        answer: [0],
        explain:
          'Bei `false` steht dort kein `Counter` mehr. React entfernt ihn samt State. Danach entsteht ein neuer mit dem Startwert. Gleicher Platz allein reicht nicht, die Komponente muss in jedem Render dort stehen. Soll der Wert bleiben, hebst du ihn nach oben oder nimmst `<Activity>`.',
        measure: (
          <LiveMeasure
            render={() => <HideShow />}
            play={async ({ click, log, text }) => {
              for (let i = 0; i < 3; i++) await click('plus');
              log(`nach drei Klicks: ${text()}`);
              await click('um');
              log(`ausgeblendet: ${text() || '(leer)'}`);
              await click('um');
              log(`wieder da: ${text()}`);
            }}
          />
        ),
      },
      {
        id: 'key-tausch',
        lesson: 'reconciliation-key',
        kind: 'Vorhersage',
        q: 'Jeder `Counter` zeigt seinen Namen und einen eigenen Zähler. A steht auf 2, B auf 0. Dann wird `flip` zu `true`. Was steht da?',
        code: `const a = <Counter key="a" name="A" />;
const b = <Counter key="b" name="B" />;

return <p>{flip ? [b, a] : [a, b]}</p>;`,
        options: ['`B0 A2`', '`B2 A0`', '`B0 A0`', '`A2 B0`'],
        answer: [0],
        explain:
          'Der `key` sagt React, wer wer ist. Beide Zähler wandern mit ihrem State an den neuen Platz. `B2 A0` ist verlockend, denn State hängt sonst an der Position. So käme es ohne `key` heraus: Der State bliebe am Platz, nur die Namen würden wechseln.',
        measure: (
          <LiveMeasure
            render={() => <Swap />}
            play={async ({ click, log, host }) => {
              const show = () => [...host.querySelectorAll('p button')].map((b) => b.textContent).join(' ');
              await click('plusA');
              await click('plusA');
              log(`vorher: ${show()}`);
              await click('um');
              log(`nachher: ${show()}`);
            }}
          />
        ),
      },
      {
        id: 'als-funktion',
        lesson: 'reine-komponenten-strictmode',
        kind: 'Fehlersuche',
        q: 'Kommt ein Produkt dazu, bricht React ab: `Rendered more hooks than during the previous render.` Warum?',
        code: `function Row(product: Product) {
  const [on, setOn] = useState(false);
  return <li key={product.id}>…</li>;
}

function List({ products }: Props) {
  return products.map((p) => Row(p));
}`,
        options: [
          '`Row(p)` ist ein normaler Aufruf. Seine Hooks zählen zu `List`.',
          'In den Zeilen einer Liste ist `useState` verboten.',
          'Der `key` steht an der falschen Stelle.',
          '`List` muss ein einzelnes Element zurückgeben.',
        ],
        answer: [0],
        explain:
          'Für React ist `Row` hier nur ein Teil von `List`. Mit jedem Produkt ruft `List` einen Hook mehr auf. Mit `<Row key={p.id} … />` bekommt jede Zeile ihren eigenen State. Das Verbot ist verlockend, gilt aber nur für Hooks direkt in Schleifen. In einer eigenen Komponente ist `useState` erlaubt.',
      },
    ],
  },
  {
    id: 'refs-effects',
    title: 'Refs und Effects',
    questions: [
      {
        id: 'timer-aussen',
        lesson: 'refs-dom',
        kind: 'Vorhersage',
        q: 'Der Nutzer klickt schnell nacheinander auf Maus und Kabel. Was steht nach 5 Sekunden da?',
        code: `let timer = 0;
function AddButton({ name }: Props) {
  const [on, setOn] = useState(false);
  const hide = () => setOn(false);
  function handleClick() {
    setOn(true);
    clearTimeout(timer);
    timer = setTimeout(hide, 2000);
  }
  return <button onClick={handleClick}>
    {name}{on && ' ✓'}</button>;
}`,
        options: ['„Maus ✓“ und „Kabel“', '„Maus“ und „Kabel“', '„Maus ✓“ und „Kabel ✓“', '„Maus“ und „Kabel ✓“'],
        answer: [0],
        explain:
          'Eine Variable außerhalb der Komponente gibt es nur einmal. Der Klick auf Kabel löscht deshalb den Timer von Maus, und ihr Haken bleibt. Die Variable nach außen zu ziehen ist verlockend, weil sie dort den Render überlebt. Mit `useRef` hat jeder Knopf seine eigene Timer-ID.',
        measure: (
          <LiveMeasure
            render={() => (
              <p>
                <AddButton name="Maus" />
                <AddButton name="Kabel" />
              </p>
            )}
            play={async ({ click, log, host }) => {
              const show = () => [...host.querySelectorAll('button')].map((b) => b.textContent).join(' | ');
              await click('Maus');
              await click('Kabel');
              log(`nach den Klicks: ${show()}`);
              await pause(500);
              log(`später (Timer hier 0,2 s): ${show()}`);
            }}
          />
        ),
      },
      {
        id: 'zwei-effects',
        lesson: 'use-effect',
        kind: 'Vorhersage',
        q: '`page` wechselt von 1 auf 2. Was kommt in der Konsole dazu?',
        code: `useEffect(() => {
  console.log('A an');
  return () => console.log('A aus');
}, []);

useEffect(() => {
  console.log('B an');
  return () => console.log('B aus');
}, [page]);`,
        options: ['`B aus`, `B an`', '`A aus`, `B aus`, `A an`, `B an`', '`B an`', '`B an`, `B aus`'],
        answer: [0],
        explain:
          'Jeder Effect schaut nur auf seine eigene Liste. A hat nichts, was sich ändern kann. Bei B räumt React erst den alten Durchgang auf und startet dann den neuen. „Nur `B an`“ ist verlockend, wenn man das Cleanup erst beim Entfernen erwartet. Es läuft aber vor jedem neuen Aufbau.',
        measure: (
          <LiveMeasure
            render={(log) => <TwoEffects log={log} />}
            play={async ({ click }) => click('Weiter')}
          />
        ),
      },
      {
        id: 'cleanup-sofort',
        lesson: 'use-effect',
        kind: 'Fehlersuche',
        q: '`tick` läuft nie. Warum?',
        code: `useEffect(() => {
  const id = setInterval(tick, 1000);
  return clearInterval(id);
}, []);`,
        options: [
          'Das Intervall wird sofort wieder gelöscht. Vor `clearInterval` fehlt `() =>`.',
          'Mit einer leeren Liste startet der Effect nicht.',
          '`tick` fehlt in der Liste, deshalb kennt der Effect die Funktion nicht.',
          '`setInterval` geht nur in Event-Handlern.',
        ],
        answer: [0],
        explain:
          'Ein Cleanup ist eine Funktion, die React später aufruft: `return () => clearInterval(id)`. Hier läuft `clearInterval` direkt beim Aufbau, und der Effect gibt `undefined` zurück. Es gibt keine Fehlermeldung. Der Verdacht fällt leicht auf die Liste, aber die entscheidet nur, wann der Effect noch einmal läuft.',
      },
      {
        id: 'autosave',
        lesson: 'effect-abhaengigkeiten',
        kind: 'Vorhersage',
        q: 'Der Nutzer ändert die Menge 10 Sekunden lang alle 2 Sekunden. Wie oft läuft `save` in dieser Zeit?',
        code: `useEffect(() => {
  const id = setInterval(() => {
    save(quantity);
  }, 5000);
  return () => clearInterval(id);
}, [quantity]);`,
        options: ['Gar nicht', 'Zweimal, nach 5 und nach 10 Sekunden', 'Fünfmal, bei jeder Änderung', 'Einmal, nach 5 Sekunden'],
        answer: [0],
        explain:
          'Jede neue Menge räumt das Intervall auf und startet ein neues. Die fünf Sekunden beginnen also alle zwei Sekunden von vorn. „Zweimal“ ist verlockend, weil die Liste ja stimmt. Soll das Intervall durchlaufen und trotzdem die neueste Menge lesen, hilft `useEffectEvent`.',
      },
      {
        id: 'seite-eins',
        lesson: 'kein-effect',
        kind: 'Einfachauswahl',
        q: 'Eine Liste hat die States `query` und `page`. Ändert der Nutzer die Suche, soll wieder Seite 1 erscheinen. Was ist am besten?',
        options: [
          'Im `onChange` des Suchfelds beide Setter aufrufen',
          'Ein Effect mit `[query]`, der `setPage(1)` aufruft',
          '`page` in eine Ref legen und beim Rendern auf 1 setzen',
          'Dem Suchfeld `key={query}` geben',
        ],
        answer: [0],
        explain:
          'Der Anlass ist die Eingabe, also gehört beides in den Handler. React rendert dann einmal mit den passenden Werten. Der Effect ist verlockend, rendert aber erst die neue Suche mit der alten Seite und danach noch einmal. `key={query}` baut das Feld nach jedem Zeichen neu, und der Fokus geht verloren.',
      },
      {
        id: 'layout-reihenfolge',
        lesson: 'use-layout-effect',
        kind: 'Vorhersage',
        q: '`Box` erscheint zum ersten Mal. In welcher Reihenfolge stehen die Zeilen in der Konsole?',
        code: `function Box() {
  useEffect(() => {
    console.log('Effect');
  });
  useLayoutEffect(() => {
    console.log('Layout');
  });
  console.log('Render');
  return <p>Box</p>;
}`,
        options: ['`Render`, `Layout`, `Effect`', '`Render`, `Effect`, `Layout`', '`Effect`, `Layout`, `Render`', '`Layout`, `Render`, `Effect`'],
        answer: [0],
        explain:
          'Erst läuft die Komponente, dann ändert React den DOM. Layout Effects laufen noch in diesem Schritt, normale Effects danach. `Render`, `Effect`, `Layout` ist verlockend, weil `useEffect` im Code zuerst steht. Diese Reihenfolge zählt aber nur unter Effects derselben Art.',
        measure: <LiveMeasure render={(log) => <EffectOrder log={log} />} />,
      },
    ],
  },
  {
    id: 'hooks',
    title: 'Hooks und Context',
    questions: [
      {
        id: 'hook-im-handler',
        lesson: 'eigene-hooks',
        kind: 'Vorhersage',
        q: 'Was passiert beim Klick?',
        code: `function BuyButton() {
  function handleClick() {
    const [count] = useState(1);
    buy(count);
  }
  return (
    <button onClick={handleClick}>
      Kaufen
    </button>
  );
}`,
        options: [
          'React wirft einen Fehler, `buy` läuft nicht.',
          '`buy(1)` läuft, der State entsteht beim Klick.',
          '`buy(undefined)` läuft.',
          'Beim ersten Klick läuft `buy(1)`, danach kommt ein Fehler.',
        ],
        answer: [0],
        explain:
          'Beim Klick rendert gerade keine Komponente. React weiß nicht, wem der State gehören soll, und meldet in der Entwicklung `Invalid hook call. …`. Dass die Funktion *in* der Komponente steht, hilft nicht. Hooks gehören auf die oberste Ebene, der Handler benutzt dann nur ihren Wert.',
      },
      {
        id: 'reducer-kette',
        lesson: 'use-reducer',
        kind: 'Vorhersage',
        q: 'Der State ist 1. Der Nutzer klickt einmal. Was zeigt die Seite?',
        code: `function reducer(n: number, a: string) {
  if (a === 'add') return n + 1;
  if (a === 'double') return n * 2;
  return n;
}

function handleClick() {
  dispatch('add');
  dispatch('double');
  dispatch('add');
}`,
        options: ['`5`', '`2`', '`4`', '`3`'],
        answer: [0],
        explain:
          'React arbeitet die Aktionen der Reihe nach ab: 1 + 1 = 2, mal 2 = 4, plus 1 = 5. Jede rechnet mit dem Ergebnis der vorigen. Die `2` ist verlockend, wenn man an `setN(n + 1)` denkt. Dort liest der Handler den alten Wert, der Reducer bekommt dagegen immer den neuesten.',
        measure: (
          <LiveMeasure
            render={() => <Steps />}
            play={async ({ click, log, text }) => {
              log(`vorher: ${text()}`);
              await click('los');
              log(`nachher: ${text()}`);
            }}
          />
        ),
      },
      {
        id: 'drei-labels',
        lesson: 'context',
        kind: 'Vorhersage',
        q: 'Welche drei Texte stehen nacheinander auf der Seite?',
        code: `const Theme = createContext('system');
function Label() {
  return <i>{useContext(Theme)}</i>;
}
// im JSX der Seite:
<Theme value="dark">
  <Label />
  <Theme value="light">
    <Label />
  </Theme>
</Theme>
<Label />`,
        options: ['`dark`, `light`, `system`', '`dark`, `dark`, `system`', '`light`, `light`, `system`', '`dark`, `light`, `dark`'],
        answer: [0],
        explain:
          'Es gilt der nächste Provider *über* der Komponente. Über dem dritten `Label` steht keiner, also gilt der Standardwert. `dark` an dritter Stelle ist verlockend, weil der Provider davor steht. Er wirkt aber nur auf das, was in ihm liegt.',
        measure: (
          <LiveMeasure
            render={() => (
              <>
                <ThemeContext value="dark">
                  <ThemeLabel />
                  <ThemeContext value="light">
                    <ThemeLabel />
                  </ThemeContext>
                </ThemeContext>
                <ThemeLabel />
              </>
            )}
            play={async ({ log, text }) => log(text())}
          />
        ),
      },
      {
        id: 'never-liste',
        lesson: 'react-typescript',
        kind: 'Fehlersuche',
        q: "TypeScript meldet: `Type 'string' is not assignable to type 'never'.` Was hilft?",
        code: `const [names, setNames] = useState([]);

function handleAdd() {
  setNames([...names, 'Mouse']);
}`,
        options: ['`useState<string[]>([])`', '`useState([] as const)`', '`setNames(names.concat(String(\'Mouse\')))`', '`const names: string[] = useState([])`'],
        answer: [0],
        explain:
          'Aus `[]` allein kann TypeScript nicht ablesen, was später hineinkommt, und nimmt `never[]` an. Das Typargument sagt es. Verlockend ist, an der Zeile mit dem Fehler zu arbeiten, aber `\'Mouse\'` ist schon ein Text. Die Ursache steht beim Startwert.',
      },
    ],
  },
  {
    id: 'muster',
    title: 'Komponentenmuster',
    questions: [
      {
        id: 'render-prop',
        lesson: 'komposition-muster',
        kind: 'Vorhersage',
        q: 'Was zeigt die Seite?',
        code: `function Repeat({ n, render }: Props) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(render(i));
  }
  return <p>{out}</p>;
}

<Repeat n={3} render={(i) => i * 2} />`,
        options: ['`024`', '`6`', '`246`', 'Nichts, denn niemand ruft `render` auf.'],
        answer: [0],
        explain:
          '`render` ist eine normale Funktion als Prop. `Repeat` ruft sie mit 0, 1 und 2 auf und zeigt die Ergebnisse nebeneinander. `246` ist verlockend, aber die Schleife beginnt bei 0. React ruft die Prop nicht von selbst auf, das tut hier `Repeat`.',
        measure: (
          <LiveMeasure
            render={() => <Repeat n={3} render={(i) => i * 2} />}
            play={async ({ log, text }) => log(`Text: ${text()}`)}
          />
        ),
      },
      {
        id: 'dialog-portal',
        lesson: 'portale-dialoge',
        kind: 'Richtig oder falsch',
        q: 'Ein `<dialog>` steckt in einer Karte mit `overflow: hidden`. Du öffnest ihn mit `showModal()`. Damit die Karte ihn nicht abschneidet, brauchst du `createPortal`.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. `showModal()` legt den Dialog in den Top Layer, eine Ebene über der ganzen Seite. `overflow` und `z-index` der Eltern spielen dort keine Rolle. Das Portal ist verlockend, weil eigene Menüs aus `div` in so einer Karte wirklich abgeschnitten werden.',
      },
      {
        id: 'boundary-innen',
        lesson: 'fehler-abfangen',
        kind: 'Fehlersuche',
        q: 'Das ist die einzige Error Boundary der App. Warum erscheint „Ups“ nicht?',
        code: `function ReviewPage() {
  const review = getReview(); // wirft
  return (
    <ErrorBoundary fallback={<p>Ups</p>}>
      <h1>{review.title}</h1>
    </ErrorBoundary>
  );
}`,
        options: [
          'Der Fehler entsteht in `ReviewPage`, also oberhalb der Boundary.',
          '`fallback` muss eine Funktion sein.',
          'Boundaries fangen nur Fehler aus Effects.',
          '`getReview` müsste `async` sein.',
        ],
        answer: [0],
        explain:
          'Eine Boundary fängt nur Fehler aus Komponenten, die in ihr stehen. `ReviewPage` wirft, bevor sie die Boundary überhaupt zurückgibt. Verlockend ist der Blick aufs JSX, denn dort steht alles richtig. Setz die Boundary um `<ReviewPage />` oder ruf `getReview` in einem Kind auf.',
      },
      {
        id: 'boundary-klick',
        lesson: 'fehler-abfangen',
        kind: 'Vorhersage',
        q: 'Der Nutzer klickt auf „Kaufen“. Was sieht er danach?',
        code: `<ErrorBoundary fallback={<p>Ups</p>}>
  <button onClick={() => {
    throw new Error('Kein Lager');
  }}>
    Kaufen
  </button>
</ErrorBoundary>`,
        options: ['Weiter den Knopf', '„Ups“ statt des Knopfs', 'Eine leere Seite', 'Den Knopf und darunter „Ups“'],
        answer: [0],
        explain:
          'Der Handler läuft beim Klick und nicht beim Rendern. Die Boundary bekommt davon nichts mit, der Fehler steht nur in der Konsole. „Ups“ ist verlockend, weil der Knopf in der Boundary steckt. Im Handler brauchst du `try`/`catch` und eine Meldung im State.',
      },
      {
        id: 'setstate-flach',
        lesson: 'klassenkomponenten',
        kind: 'Vorhersage',
        q: 'Was steht nach dem Aufruf von `rename()` im State?',
        code: `state = {
  count: 1,
  user: { name: 'Mia', city: 'Berlin' },
};

rename = () => {
  this.setState({ user: { name: 'Bo' } });
};`,
        options: [
          '`count` ist 1, in `user` steht nur noch `name`.',
          '`count` ist 1, `user` hat den neuen Namen und weiter `city`.',
          'Nur noch `user`, denn `count` fehlt im Aufruf.',
          'Alles wie vorher, denn `user` wurde nicht kopiert.',
        ],
        answer: [0],
        explain:
          '`setState` mischt nur die oberste Ebene. `count` bleibt deshalb, das Objekt `user` wird ganz ersetzt. Verlockend ist die Annahme, es mische auch tiefer. Willst du `city` behalten, kopierst du das alte `user` mit Spread. Der Setter von `useState` mischt gar nichts.',
        measure: (
          <LiveMeasure
            render={(log) => <Profile log={log} />}
            play={async ({ click }) => click('Umbenennen')}
          />
        ),
      },
    ],
  },
  {
    id: 'formulare-daten',
    title: 'Formulare und Daten',
    questions: [
      {
        id: 'name-fehlt',
        lesson: 'formulare',
        kind: 'Fehlersuche',
        q: 'Im Feld steht eine Adresse. Beim Absenden erscheint trotzdem `null`. Warum?',
        code: `<form onSubmit={(e) => {
  e.preventDefault();
  const data =
    new FormData(e.currentTarget);
  console.log(data.get('mail'));
}}>
  <label htmlFor="mail">E-Mail</label>
  <input id="mail" type="email" />
  <button>Senden</button>
</form>`,
        options: [
          'Dem Feld fehlt `name="mail"`.',
          'Dem Feld fehlen `value` und `onChange`.',
          '`preventDefault()` leert die Felder.',
          '`e.target` wäre richtig statt `e.currentTarget`.',
        ],
        answer: [0],
        explain:
          '`FormData` benutzt das `name` der Felder als Schlüssel. Felder ohne `name` fehlen darin. Die `id` ist verlockend, weil sie genauso heißt. Sie verbindet aber nur Label und Feld. `value` und `onChange` sind nicht nötig, `FormData` liest auch unkontrollierte Felder.',
      },
      {
        id: 'action-parameter',
        lesson: 'actions',
        kind: 'Fehlersuche',
        q: 'Beim Absenden kommt der Fehler `data.get is not a function`. Warum?',
        code: `async function save(data: FormData) {
  await send(data.get('text'));
  return 'Gespeichert';
}

// in der Komponente
const [message, action] =
  useActionState(save, '');

<form action={action}>…</form>`,
        options: [
          'Zuerst kommt der alte State, `FormData` ist der zweite Parameter.',
          'Eine Action darf nicht `async` sein.',
          'Der Startwert muss ein `FormData` sein.',
          '`action` gehört an den Knopf und nicht ans Formular.',
        ],
        answer: [0],
        explain:
          '`useActionState` ruft deine Funktion mit altem State und `FormData` auf. In `data` steckt hier also der Startwert, ein leerer Text. Die Schreibweise mit einem Parameter ist verlockend, denn direkt an `<form action={save}>` wäre sie richtig. Hier hilft `save(prev: string, data: FormData)`.',
      },
      {
        id: 'zwei-felder',
        lesson: 'actions',
        kind: 'Vorhersage',
        q: 'Der Nutzer tippt in beide Felder „X“ und sendet. `save` endet ohne Fehler. Was steht danach in den Feldern?',
        code: `const [b, setB] = useState('');

<form action={save}>
  <input name="a" />
  <input name="b" value={b}
    onChange={(e) =>
      setB(e.target.value)} />
  <button>Senden</button>
</form>`,
        options: ['`a` ist leer, in `b` steht „X“.', 'Beide sind leer.', 'In beiden steht „X“.', 'In `a` steht „X“, `b` ist leer.'],
        answer: [0],
        explain:
          'Nach einer Action ohne geworfenen Fehler setzt React die unkontrollierten Felder zurück, also `a`. Das Feld `b` zeigt, was im State steht, und den hat niemand geändert. „Beide leer“ ist verlockend. Für `b` musst du `setB(\'\')` selbst aufrufen.',
        measure: (
          <LiveMeasure
            render={() => <TwoFields />}
            play={async ({ host, click, log }) => {
              const [a, b] = [...host.querySelectorAll('input')];
              typeInto(a, 'X');
              typeInto(b, 'X');
              await pause(40);
              log(`vorher: a = „${a.value}“, b = „${b.value}“`);
              await click('Senden');
              await pause(120);
              log(`danach: a = „${a.value}“, b = „${b.value}“`);
            }}
          />
        ),
      },
      {
        id: 'mail-vergeben',
        lesson: 'formulare-praxis',
        kind: 'Mehrfachauswahl',
        q: 'Der Server antwortet: „Diese E-Mail ist schon vergeben.“ Was gehört zu einer guten Anzeige?',
        options: [
          'Der Text steht beim E-Mail-Feld.',
          'Alle Felder werden geleert.',
          'Das Feld verweist mit `aria-describedby` auf den Text.',
          'Ein roter Rahmen, der Text ist dann nicht nötig.',
        ],
        answer: [0, 2],
        explain:
          'Fehler vom Server zeigst du genauso an wie eigene: als Text am Feld, mit `aria-invalid` und `aria-describedby` verbunden. Der rote Rahmen allein ist verlockend, sagt aber nicht, was falsch ist, und ist mit einem Screenreader nicht wahrnehmbar. Geleerte Felder machen nur Arbeit.',
      },
      {
        id: 'fetch-catch',
        lesson: 'daten-laden',
        kind: 'Mehrfachauswahl',
        q: '`showProducts` selbst wirft nie einen Fehler. Wann läuft `showError`?',
        code: `fetch('/api/products')
  .then((res) => res.json())
  .then(showProducts)
  .catch(showError);`,
        options: [
          'Das Gerät hat keine Verbindung.',
          'Der Server antwortet mit 500 und gültigem JSON.',
          'Der Server antwortet mit 200, aber der Body ist kein JSON.',
          'Der Server antwortet mit 404 und gültigem JSON.',
        ],
        answer: [0, 2],
        explain:
          '`fetch` lehnt nur ab, wenn gar keine Antwort kommt. `res.json()` lehnt ab, wenn sich der Body nicht als JSON lesen lässt. 404 und 500 sind verlockend, aber für `fetch` normale Antworten. Ihr JSON landet als „Produkte“ auf der Seite. Dagegen hilft die Prüfung von `res.ok`.',
      },
      {
        id: 'zwei-grenzen',
        lesson: 'suspense-use',
        kind: 'Vorhersage',
        q: '`Reviews` wartet mit `use` noch auf Daten. Was sieht der Nutzer solange?',
        code: `<Suspense fallback={<p>Seite …</p>}>
  <h1>Keyboard</h1>
  <Suspense fallback={<p>Texte …</p>}>
    <Reviews />
  </Suspense>
</Suspense>`,
        options: ['„Keyboard“ und „Texte …“', 'Nur „Seite …“', '„Seite …“ und „Texte …“', 'Nur „Keyboard“'],
        answer: [0],
        explain:
          'Zuständig ist die nächste Grenze über der wartenden Komponente. Nur ihr Inhalt wird ersetzt. Die äußere Grenze sieht einen fertigen Inhalt und zeigt ihn. „Nur Seite …“ ist verlockend und käme heraus, wenn es die innere Grenze nicht gäbe.',
        measure: (
          <LiveMeasure
            render={() => (
              <Suspense fallback={<p>Seite …</p>}>
                <h1>Keyboard</h1>
                <Suspense fallback={<p>Texte …</p>}>
                  <Reviews />
                </Suspense>
              </Suspense>
            )}
            play={async ({ log, host }) => {
              await pause(400);
              log([...host.querySelectorAll('h1, p')].map((e) => e.textContent).join('\n'));
            }}
          />
        ),
      },
      {
        id: 'stale-time',
        lesson: 'tanstack-query',
        kind: 'Vorhersage',
        q: 'Die Produkte sind geladen. Der Nutzer wechselt die Seite und kommt nach 30 Sekunden zurück. Was passiert?',
        code: `useQuery({
  queryKey: ['products'],
  queryFn: loadProducts,
  staleTime: 60_000,
});`,
        options: [
          'Die Produkte sind sofort da. Es startet kein Request.',
          'Die Produkte sind sofort da. Im Hintergrund startet ein Request.',
          'Die Ladeanzeige erscheint, denn der Cache ist leer.',
          'Die alten Produkte bleiben, bis der Nutzer die Seite neu lädt.',
        ],
        answer: [0],
        explain:
          'Mit `staleTime: 60_000` gelten die Daten 60 Sekunden als frisch, und frische Daten lädt TanStack Query beim Erscheinen nicht neu. Der Request im Hintergrund ist verlockend, weil er beim Standardwert 0 stimmt. Nach Ablauf der Minute käme er auch hier.',
      },
    ],
  },
  {
    id: 'performance',
    title: 'Performance',
    questions: [
      {
        id: 'memo-zeilen',
        lesson: 'memo',
        kind: 'Vorhersage',
        q: '`Shop` rendert neu, weil sich sein eigener State ändert. Was kommt in der Konsole dazu?',
        code: `const Row = memo(function Row(p: Props) {
  console.log(p.name);
  return <li>{p.name}</li>;
});
const SIZES = ['S', 'M'];

// im JSX von Shop:
<Row name="A" sizes={SIZES} />
<Row name="B" sizes={['S', 'M']} />
<Row name="C" sizes={SIZES} />`,
        options: ['`B`', 'Nichts', '`A`, `B`, `C`', '`A`, `C`'],
        answer: [0],
        explain:
          '`memo` vergleicht jede Prop mit `Object.is`. `SIZES` ist immer dasselbe Array, das Array bei B entsteht bei jedem Render neu. „Nichts“ ist verlockend, weil der Inhalt gleich ist. In Arrays und Objekte sieht der Vergleich aber nicht hinein.',
        measure: (
          <LiveMeasure
            render={(log) => <MemoShop log={log} />}
            play={async ({ click }) => click('neu')}
          />
        ),
      },
      {
        id: 'compiler-return',
        lesson: 'react-compiler',
        kind: 'Einfachauswahl',
        q: 'Der React Compiler ist aktiv. Im Review steht: „Pack `cheap` in `useMemo`.“ Was antwortest du?',
        code: `function Cart({ items }: Props) {
  if (items.length === 0) {
    return <p>Leer</p>;
  }
  const cheap = items.filter(isCheap);
  return <List items={cheap} />;
}`,
        options: [
          'Nicht nötig. Und ein Hook dürfte hier gar nicht stehen.',
          'Gute Idee, nach einem `return` merkt der Compiler nichts mehr.',
          'Gute Idee, aber mit leerer Liste als Abhängigkeit.',
          'Nur nötig, wenn `List` in `memo` steckt.',
        ],
        answer: [0],
        explain:
          'Der Compiler merkt `cheap` von selbst, auch nach dem frühen `return`. Ein `useMemo` an dieser Stelle verletzt die Regeln der Hooks, denn bei leerem Warenkorb würde es nicht aufgerufen. Verlockend ist, die Grenze von `useMemo` auf den Compiler zu übertragen. Er fügt aber keine Hooks an dieser Stelle ein.',
      },
      {
        id: 'transition-sofort',
        lesson: 'concurrent-rendering',
        kind: 'Vorhersage',
        q: 'Was steht nach einem Klick in der Konsole?',
        code: `function handleClick() {
  console.log('1');
  startTransition(() => {
    console.log('2');
    setTab('reviews');
  });
  console.log('3');
}`,
        options: ['`1`, `2`, `3`', '`1`, `3`, `2`', '`1`, `3`', '`2`, `1`, `3`'],
        answer: [0],
        explain:
          'React ruft die Funktion in `startTransition` sofort auf. Aufgeschoben ist nur der Render, den `setTab` auslöst. `1`, `3`, `2` ist verlockend, weil es an `setTimeout` erinnert. React wartet hier aber nicht, es merkt sich nur, welche Setter aufgerufen wurden.',
        measure: (
          <LiveMeasure
            render={(log) => <TabButton log={log} />}
            play={async ({ click }) => click('tab')}
          />
        ),
      },
      {
        id: 'deferred-requests',
        lesson: 'concurrent-rendering',
        kind: 'Richtig oder falsch',
        q: 'Die Suche fragt bei jeder Eingabe den Server. Mit `useDeferredValue` statt Debounce gehen beim schnellen Tippen weniger Requests hinaus.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. `useDeferredValue` macht nur den Render weniger dringend, es wartet keine feste Zeit und spart von sich aus keine Requests. Der Tausch ist verlockend, weil beides das Tippen flüssiger machen kann. Für weniger Requests bleibt Debounce richtig.',
      },
      {
        id: 'profiler-zeile',
        lesson: 'messen-verbessern',
        kind: 'Einfachauswahl',
        q: 'Diese Zeile kommt aus `onRender` von einem `<Profiler>`. Was sagt sie?',
        code: `// actualDuration: 2 ms
// baseDuration:  40 ms
Shop  update  2  40`,
        options: [
          'React hat bei diesem Update den größten Teil übersprungen.',
          'Das Update hat zusammen 42 ms gedauert.',
          'Der erste Render dauerte 2 ms, dieses Update 40 ms.',
          'Das Update ist 38 ms langsamer als erwartet.',
        ],
        answer: [0],
        explain:
          '`actualDuration` ist die gemessene Zeit dieses Updates. `baseDuration` schätzt, was es kosten würde, wenn alles darin rendern müsste. Ein großer Abstand heißt: `memo` oder State weiter unten wirkt. Verlockend ist, die hohe Zahl für die echte Dauer zu halten.',
      },
      {
        id: 'activity-zaehler',
        lesson: 'view-transition-activity',
        kind: 'Vorhersage',
        q: '`Counter` steckt in `<Activity>` und zeigt 3. Der Bereich wird versteckt und wieder gezeigt. Welche Zahl steht da, und was kam in der Konsole dazu?',
        code: `function Counter() {
  const [n, setN] = useState(0);
  useEffect(() => {
    console.log('an');
    return () => console.log('aus');
  }, []);
  return <PlusButton n={n} setN={setN} />;
}`,
        options: [
          '`3`, dazu kamen `aus` und `an`',
          '`3`, in der Konsole nichts',
          '`0`, dazu kamen `aus` und `an`',
          '`0`, in der Konsole nichts',
        ],
        answer: [0],
        explain:
          '`<Activity>` behält State und DOM, baut die Effects beim Verstecken aber ab und beim Zeigen neu auf. „Nichts“ in der Konsole ist verlockend und stimmt, wenn du nur mit CSS versteckst. Die 0 käme bei `{open && <Counter />}` heraus.',
        measure: (
          <LiveMeasure
            render={(log) => <HiddenArea log={log} />}
            play={async ({ click, log, text }) => {
              for (let i = 0; i < 3; i++) await click('plus');
              log(`Anzeige: ${text()}`);
              log('verstecken und wieder zeigen');
              await click('um');
              await pause(200);
              await click('um');
              await pause(100);
              log(`Anzeige: ${text()}`);
            }}
          />
        ),
      },
    ],
  },
  {
    id: 'state-server',
    title: 'State, Routing und Server',
    questions: [
      {
        id: 'farbschema',
        lesson: 'state-strategie',
        kind: 'Einfachauswahl',
        q: 'Das Farbschema wählt der Nutzer selbst. Viele Komponenten an verschiedenen Stellen lesen es, es wechselt selten. Was passt am besten?',
        options: [
          'Ein Context',
          'Ein eigener `useState` in jeder Komponente',
          'Ein Cache wie TanStack Query',
          'Ein Suchparameter in der URL',
        ],
        answer: [0],
        explain:
          'Viele entfernte Leser und seltene Änderungen sind der typische Fall für Context. In die URL gehört, was eine Ansicht beschreibt, die man teilen will. Wer einen Link öffnet, soll aber nicht das Farbschema des Absenders bekommen. TanStack Query ist für Daten vom Server da.',
      },
      {
        id: 'ganzer-store',
        lesson: 'zustand-redux-toolkit',
        kind: 'Fehlersuche',
        q: 'Der Store enthält `items` und den Suchtext `query`. Beim Tippen in der Suche rendert `CartBadge` mit. Was hilft?',
        code: `function CartBadge() {
  const shop = useShop((s) => s);
  return <b>{shop.items.length}</b>;
}`,
        options: [
          'Nur `(s) => s.items.length` auswählen',
          '`CartBadge` in `memo` packen',
          'Den Selektor in `useCallback` packen',
          '`query` nicht mehr anzeigen',
        ],
        answer: [0],
        explain:
          'Der Selektor holt den ganzen State, und der ist nach jeder Änderung ein neues Objekt. Die Anzahl bleibt beim Tippen gleich, also rendert `CartBadge` nicht. `memo` ist verlockend, vergleicht aber nur Props und wirkt nicht gegen Änderungen aus dem Store.',
      },
      {
        id: 'param-text',
        lesson: 'react-router',
        kind: 'Fehlersuche',
        q: 'Es gibt ein Produkt mit der ID 2. Trotzdem ist `product` bei `/products/2` immer `undefined`. Warum?',
        code: `// Route: /products/:id
// p.id ist eine Zahl
const { id } = useParams();
const product = products.find(
  (p) => p.id === id
);`,
        options: [
          '`id` ist der Text `\'2\'` und nicht die Zahl 2.',
          '`useParams` liefert beim ersten Render nichts.',
          '`find` gibt ein Array zurück.',
          'Der Name muss `productId` sein.',
        ],
        answer: [0],
        explain:
          'Eine Adresse besteht aus Text, und `useParams` wandelt nichts um. `2 === \'2\'` ist `false`. Verlockend ist ein Problem beim Laden, aber der Wert ist schon im ersten Render da. Wandle ihn mit `Number(id)` um und prüfe das Ergebnis, denn jeder kann die Adresse ändern.',
      },
      {
        id: 'server-konsole',
        lesson: 'ssr-hydration',
        kind: 'Vorhersage',
        q: 'Ein Server macht aus dieser Komponente HTML. Was steht in der Konsole des *Servers*?',
        code: `function Cart() {
  console.log('A');
  const [n] = useState(() => {
    console.log('B');
    return 1;
  });
  useEffect(() => {
    console.log('C');
  });
  return <p>{n}</p>;
}`,
        options: ['`A`, `B`', '`A`', '`A`, `B`, `C`', 'Nichts, Hooks laufen nur im Browser.'],
        answer: [0],
        explain:
          'Der Server ruft die Komponente auf und braucht den Startwert für das HTML. Effects laufen erst im Browser. „Nur `A`“ ist verlockend, wenn man Hooks für Browser-Code hält. Deshalb bricht auch `useState(() => window.innerWidth)` auf dem Server ab.',
      },
      {
        id: 'use-client-wer',
        lesson: 'server-components',
        kind: 'Mehrfachauswahl',
        q: 'Diese Komponenten stehen direkt in einer Seite, die eine Server Component ist. Welche brauchen `\'use client\'`?',
        options: [
          'Ein Mengenwähler mit `useState`',
          'Eine Produktliste, die mit `await` die Datenbank liest',
          'Ein Knopf, dessen `onClick` einen Text kopiert',
          'Eine Karte, die nur Name und Preis zeigt',
        ],
        answer: [0, 2],
        explain:
          'State und Event-Handler brauchen Code im Browser. Die Liste muss sogar auf dem Server bleiben, denn dort liegt die Datenbank. Bei der Karte ist `\'use client\'` verlockend, weil man an „Komponente im Browser“ denkt. Sie braucht aber keinen eigenen Code dort, das fertige Ergebnis reicht.',
      },
      {
        id: 'fremde-bestellung',
        lesson: 'server-functions',
        kind: 'Fehlersuche',
        q: '`requireUser` wirft, wenn niemand angemeldet ist. Welche Prüfung fehlt hier?',
        code: `'use server';
const Id = z.number().int().positive();

export async function deleteOrder(
  input: unknown,
) {
  const user = await requireUser();
  const id = Id.parse(input);
  await db.orders.delete(id);
}`,
        options: [
          'Ob die Bestellung diesem Nutzer gehört',
          'Ob `input` wirklich eine Zahl ist',
          'Ob der Knopf auf der Seite sichtbar war',
          'Keine. Anmeldung und Eingabe sind geprüft.',
        ],
        answer: [0],
        explain:
          'Jeder angemeldete Nutzer könnte hier die Nummer einer fremden Bestellung schicken. `user` wird zwar geladen, aber nie mit der Bestellung verglichen. „Keine“ ist verlockend, weil das Schema vorhanden ist. Es prüft aber nur die Form des Werts und nicht das Recht daran.',
      },
      {
        id: 'rueckgabetyp',
        lesson: 'server-functions',
        kind: 'Richtig oder falsch',
        q: 'Eine Server Function hat den Rückgabetyp `Promise<{ name: string }>` und gibt den ganzen Nutzer aus der Datenbank zurück. In den Browser gelangt deshalb nur `name`.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Typen gibt es zur Laufzeit nicht, sie entfernen keine Felder. Das ganze Objekt geht über die Leitung, auch der `passwordHash`. Der Typ ist verlockend, weil TypeScript den Zugriff auf andere Felder im Code verbietet. Bau stattdessen ein neues Objekt: `{ name: user.name }`.',
      },
      {
        id: 'layout-wirft',
        lesson: 'nextjs',
        kind: 'Vorhersage',
        q: 'Next.js, App Router: `app/shop/layout.tsx` wirft beim Rendern einen Fehler. Welche Datei zeigt die Meldung?',
        code: `app/layout.tsx
app/error.tsx
app/shop/layout.tsx     wirft
app/shop/error.tsx
app/shop/page.tsx`,
        options: ['`app/error.tsx`', '`app/shop/error.tsx`', '`app/shop/page.tsx`', 'Keine, die Seite bleibt immer leer.'],
        answer: [0],
        explain:
          '`error.tsx` umschließt die Seite in ihrem Ordner, aber nicht das Layout daneben. Dieses liegt außen herum, also ist erst die nächste `error.tsx` weiter oben zuständig. `app/shop/error.tsx` ist verlockend, weil sie im selben Ordner liegt.',
      },
      {
        id: 'layout-suche',
        lesson: 'nextjs',
        kind: 'Einfachauswahl',
        q: 'Eine Seite im App Router bekommt `searchParams`, ein Layout nicht. Warum?',
        options: [
          'Das Layout rendert beim Seitenwechsel nicht neu, die Werte wären veraltet.',
          'Ein Layout ist immer eine Client Component.',
          'Ein Layout darf keine Props bekommen.',
          'Die Suchparameter gibt es nur im Browser.',
        ],
        answer: [0],
        explain:
          'Ein Layout bleibt beim Wechsel zwischen seinen Seiten stehen. Es würde also weiter die Werte der alten Adresse zeigen. Verlockend ist „nur im Browser“, aber der Server kennt die Adresse aus der Anfrage. Deshalb kann die Seite sie über `searchParams` lesen.',
      },
    ],
  },
  {
    id: 'qualitaet',
    title: 'Tests, Aufbau und Debugging',
    questions: [
      {
        id: 'klick-in-waitfor',
        lesson: 'react-testen',
        kind: 'Fehlersuche',
        q: 'Der Server antwortet mal schnell, mal langsam. Manchmal ist der Test rot, weil zwei Artikel im Korb liegen. Warum?',
        code: `await waitFor(async () => {
  await user.click(addButton);
  expect(
    screen.getByText('1 im Warenkorb')
  ).toBeInTheDocument();
});`,
        options: [
          '`waitFor` wiederholt die ganze Funktion, auch den Klick.',
          '`user.click` löst immer zwei Klicks aus.',
          'Vor `getByText` fehlt ein `await`.',
          '`waitFor` wartet nur auf Timer und nicht auf den Server.',
        ],
        answer: [0],
        explain:
          'Solange die Prüfung scheitert, führt `waitFor` die Funktion noch einmal aus und klickt dabei erneut. Der Klick gehört davor. Danach reicht `await screen.findByText(…)`. Ein `await` vor `getByText` ist verlockend, bewirkt aber nichts, denn `getBy` sucht nur einmal.',
      },
      {
        id: 'cache-im-test',
        lesson: 'react-testen',
        kind: 'Fehlersuche',
        q: 'Der zweite Test erwartet zuerst „Lädt …“. Allein ist er grün, nach dem ersten Test rot: Die Produkte stehen sofort da. Warum?',
        code: `const client = new QueryClient();
function renderShop() {
  return render(
    <QueryClientProvider client={client}>
      <Shop />
    </QueryClientProvider>
  );
}`,
        options: [
          'Beide Tests teilen sich einen Cache.',
          'Vor `render` fehlt `await`.',
          'Der Provider darf im Test nicht vorkommen.',
          '`render` zeigt immer noch die Komponente aus dem ersten Test.',
        ],
        answer: [0],
        explain:
          '`client` entsteht einmal für die ganze Datei und behält die Produkte aus dem ersten Test. Leg ihn in `renderShop` an, dann bekommt jeder Test einen neuen Cache. Verlockend ist der Verdacht auf Reste im DOM. Der Cache liegt aber außerhalb der Komponente und überlebt, auch wenn sie entfernt ist.',
      },
      {
        id: 'zwei-booleans',
        lesson: 'architektur-styling',
        kind: 'Einfachauswahl',
        q: 'Ein Knopf ist entweder normal oder gefährlich. Trotzdem erlaubt TypeScript diese Zeile. Was schlägst du im Review vor?',
        code: `type Props = {
  isPrimary?: boolean;
  isDanger?: boolean;
};

<Button isPrimary isDanger />`,
        options: [
          "Eine Prop `variant: 'primary' | 'danger'`",
          'Einen Kommentar, dass nur eine der beiden erlaubt ist',
          'Eine Prop `variant: string`',
          'Eine Prüfung in `Button`, bei der `isDanger` gewinnt',
        ],
        answer: [0],
        explain:
          'Eine Prop hat immer genau einen Wert, die unmögliche Kombination lässt sich nicht mehr schreiben. Die Prüfung in `Button` ist verlockend, versteckt den Fehler des Aufrufers aber nur. Mit `string` geht auch jeder Tippfehler durch.',
      },
      {
        id: 'devtools-label',
        lesson: 'typische-fehler',
        kind: 'Fehlersuche',
        q: 'Nach drei Klicks zeigen die React DevTools `count` mit dem Wert 3. Im Knopf steht weiter „0 Artikel“. Wo liegt der Fehler?',
        code: `const [count, setCount] = useState(0);
const label = useMemo(
  () => \`\${count} Artikel\`, []);
const add = () => setCount(count + 1);

<button onClick={add}>{label}</button>`,
        options: [
          'Bei `label`: Die leere Liste behält den ersten Text.',
          'Bei `add`: Die Funktion rechnet mit einem alten `count`.',
          'Beim Rendern: Die Komponente rendert nach dem Klick nicht.',
          'In der Elternkomponente: Sie gibt einen alten Wert weiter.',
        ],
        answer: [0],
        explain:
          'Der State stimmt, also arbeitet `add` richtig. Der Fehler liegt zwischen State und Anzeige. `label` berechnet React nur beim ersten Mal. `add` ist verlockend, weil der Handler bei alten Werten oft schuld ist, doch dann stünde in den DevTools eine 1. Hier reicht der Text ohne `useMemo`.',
        measure: (
          <LiveMeasure
            render={(log) => <StaleLabel log={log} />}
            play={async ({ click }) => {
              for (let i = 0; i < 3; i++) await click('plus');
            }}
          />
        ),
      },
      {
        id: 'lint-hooks',
        lesson: 'typische-fehler',
        kind: 'Mehrfachauswahl',
        q: 'Welche Fehler meldet `eslint-plugin-react-hooks` mit dem Preset `recommended` schon beim Schreiben?',
        options: [
          'Ein `useState` nach einem frühen `return`',
          'Der Index als `key` in einer Liste',
          'Ein fehlender Eintrag in der Liste eines Effects',
          'Ein `fetch` ohne Prüfung von `res.ok`',
        ],
        answer: [0, 2],
        explain:
          'Dafür gibt es die Regeln `rules-of-hooks` und `exhaustive-deps`. Der Index als `key` ist verlockend, weil er ein so bekannter Fehler ist. Dieses Plugin hat dafür aber keine Regel, darauf achtest du im Review. Um `fetch` kümmert es sich auch nicht.',
      },
    ],
  },
];

/**
 * Im Quelltext steht die richtige Antwort meist zuerst. Für die Anzeige wird jede Liste fest
 * (nicht zufällig, also gleich auf Server und Client) rotiert, damit die Position nichts verrät.
 * Richtig oder falsch behält seine Reihenfolge.
 */
function arrange(q: Question, index: number): Question {
  const n = q.options.length;
  const shift = (index * 3 + 1) % n;
  if (q.options === TRUE_FALSE || shift === 0) return q;
  const to = (i: number) => (i + shift) % n;
  const options: string[] = new Array(n);
  q.options.forEach((opt, i) => {
    options[to(i)] = opt;
  });
  return { ...q, options, answer: q.answer.map(to).sort((a, b) => a - b) };
}

const ORDER = AREAS.flatMap((a) => a.questions.map((q) => q.id));

const TEST: FinalArea[] = AREAS.map((a) => ({
  id: a.id,
  title: a.title,
  questions: a.questions.map((raw) => {
    const q = arrange(raw, ORDER.indexOf(raw.id));
    return {
      id: q.id,
      kind: q.kind,
      q: rich(q.q),
      code: q.code ? [q.code] : undefined,
      options: q.options.map((o) => rich(o)),
      answer: q.answer,
      explain: <p>{rich(q.explain)}</p>,
      lessons: [{ href: `/react/${q.lesson}/`, title: TITLES.get(q.lesson) ?? q.lesson, short: SHORT[q.lesson] }],
      measure: q.measure,
    };
  }),
}));

export default function ReactFinalTest() {
  return <FinalTest name="React" areas={TEST} />;
}
