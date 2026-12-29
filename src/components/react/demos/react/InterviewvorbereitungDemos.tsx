'use client';

import Link from 'next/link';
import { memo, useEffect, useRef, useState, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Select } from '@/components/playground/controls';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-interviewvorbereitung.css';

// Zwei Demos zur Lektion „Interviewvorbereitung und Coding Challenges“.

/* ---------- 1. Ausgabe vorhersagen ----------
 * Fünf feste Komponenten. Nach der Wahl laufen sie wirklich, in einem eigenen React-Root neben der Seite.
 * Dieses Root steht nicht unter dem StrictMode der Entwicklungsumgebung, das Protokoll ist also überall gleich.
 * Statt console.log sammelt `log` die Zeilen. Ob die Wahl stimmt, entscheidet der Vergleich mit dem Protokoll. */

interface LogProps {
  log: (...values: (string | number)[]) => void;
}

function SnapshotApp({ log }: LogProps) {
  const [n, setN] = useState(0);
  log('Render', n);
  function add() {
    setN(n + 1);
    setN((x) => x + 10);
    log('Klick', n);
  }
  return <button onClick={add}>{n}</button>;
}

function OrderChild({ log }: LogProps) {
  log('Render B');
  useEffect(() => {
    log('Effect B');
  }, [log]);
  return null;
}
function OrderApp({ log }: LogProps) {
  log('Render A');
  useEffect(() => {
    log('Effect A');
  }, [log]);
  return <OrderChild log={log} />;
}

function Box({ id, log }: LogProps & { id: number }) {
  const [first] = useState(id);
  log(id, first);
  return null;
}
function KeyApp({ log }: LogProps) {
  const [id, setId] = useState(1);
  return (
    <button onClick={() => setId(2)}>
      <Box id={id} log={log} />
      <Box id={id} key={id} log={log} />
    </button>
  );
}

const Row = memo(function Row({ name, log }: LogProps & { name: string; tags?: string[] }) {
  log(name);
  return <b>{name}</b>;
});
function MemoApp({ log }: LogProps) {
  const [n, setN] = useState(0);
  log('App');
  return (
    <button onClick={() => setN(n + 1)}>
      <Row name="A" log={log} />
      <Row name="B" tags={['neu']} log={log} />
    </button>
  );
}

const TIMER_MS = 300;
function TimerApp({ log }: LogProps) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => {
      log('Timer', n);
    }, TIMER_MS);
    return () => clearTimeout(id);
  }, [n, log]);
  return <button onClick={() => setN(n + 1)}>{n}</button>;
}

interface Snippet {
  value: string;
  label: string;
  App: ComponentType<LogProps>;
  /** Mit Klick: Es zählen nur die Zeilen nach dem Klick. Ohne: die Zeilen beim Erscheinen. */
  click: boolean;
  waitMs: number;
  question: string;
  /** Angezeigter Code, gleich wie die Komponente oben, nur mit console.log */
  code: string;
  options: [string, string, string];
  why: string;
  link: { href: string; text: string };
}

const SNIPPETS: Snippet[] = [
  {
    value: 'snapshot',
    label: 'State im Handler',
    App: SnapshotApp,
    click: true,
    waitMs: 30,
    question: 'Was kommt nach einem Klick dazu?',
    code: `function App() {
  const [n, setN] = useState(0);
  console.log('Render', n);
  function add() {
    setN(n + 1);
    setN((x) => x + 10);
    console.log('Klick', n);
  }
  return (
    <button onClick={add}>{n}</button>
  );
}`,
    options: ['Klick 11, Render 11', 'Klick 0, Render 11', 'Klick 0, Render 10'],
    why: 'Der Handler sieht n = 0. In der Warteschlange wird 0 durch 1 ersetzt, dann kommen 10 dazu.',
    link: { href: '/react/state-snapshot-batching/', text: 'Mehr zu Snapshots' },
  },
  {
    value: 'effects',
    label: 'Eltern, Kind und Effects',
    App: OrderApp,
    click: false,
    waitMs: 30,
    question: 'Was steht nach dem Erscheinen da?',
    code: `function Child() {
  console.log('Render B');
  useEffect(() => {
    console.log('Effect B');
  }, []);
  return null;
}
function App() {
  console.log('Render A');
  useEffect(() => {
    console.log('Effect A');
  }, []);
  return <Child />;
}`,
    options: ['Render A, Effect A, Render B, Effect B', 'Render A, Render B, Effect A, Effect B', 'Render A, Render B, Effect B, Effect A'],
    why: 'Erst rendert der ganze Baum von oben nach unten. Bei den Effects sind die Kinder zuerst dran.',
    link: { href: '/react/use-effect/', text: 'Mehr zu Effects' },
  },
  {
    value: 'key',
    label: 'Position und key',
    App: KeyApp,
    click: true,
    waitMs: 30,
    question: 'Was kommt nach einem Klick dazu?',
    code: `function Box({ id }) {
  const [first] = useState(id);
  console.log(id, first);
  return null;
}
function App() {
  const [id, setId] = useState(1);
  return (
    <button onClick={() => setId(2)}>
      <Box id={id} />
      <Box id={id} key={id} />
    </button>
  );
}`,
    options: ['2 1, 2 2', '2 2, 2 2', '2 1, 2 1'],
    why: 'Die erste Box behält ihren State mit der 1. Die zweite bekommt einen anderen key und beginnt neu.',
    link: { href: '/react/reconciliation-key/', text: 'Mehr zum key' },
  },
  {
    value: 'memo',
    label: 'Wer rendert mit?',
    App: MemoApp,
    click: true,
    waitMs: 30,
    question: 'Was kommt nach einem Klick dazu?',
    code: `const Row = memo(({ name, tags }) => {
  console.log(name);
  return <b>{name}</b>;
});
function App() {
  const [n, setN] = useState(0);
  console.log('App');
  return (
    <button onClick={() => setN(n + 1)}>
      <Row name="A" />
      <Row name="B" tags={['neu']} />
    </button>
  );
}`,
    options: ['App', 'App, A, B', 'App, B'],
    why: 'memo vergleicht jede Prop. Bei A ist alles gleich. B bekommt bei jedem Render ein neues Array.',
    link: { href: '/react/memo/', text: 'Mehr zu memo' },
  },
  {
    value: 'timer',
    label: 'Cleanup und Timer',
    App: TimerApp,
    click: true,
    waitMs: TIMER_MS * 2,
    question: 'Du klickst sofort einmal. Was steht am Ende da?',
    code: `function App() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => {
      console.log('Timer', n);
    }, 300);
    return () => clearTimeout(id);
  }, [n]);
  return (
    <button onClick={() => setN(n + 1)}>
      {n}
    </button>
  );
}`,
    options: ['Timer 0, Timer 1', 'Timer 1', 'Timer 0'],
    why: 'Der Klick ändert n. Das Cleanup löscht den ersten Timer, bevor er abläuft. Nur der zweite kommt an.',
    link: { href: '/react/use-effect/', text: 'Mehr zu Effects' },
  },
];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function execute({ App, click, waitMs }: Snippet): Promise<string> {
  let lines: string[] = [];
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(<App log={(...values) => lines.push(values.join(' '))} />));
  if (click) {
    lines = [];
    host.querySelector('button')?.click();
  }
  await pause(waitMs);
  const output = lines.join(', ');
  root.unmount();
  return output;
}

export function VorhersageDemo() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [output, setOutput] = useState<string | null>(null);
  const runRef = useRef(0);
  const verdictRef = useRef<HTMLParagraphElement>(null);
  const codeRef = useRef<HTMLPreElement>(null);
  const snippet = SNIPPETS[index];

  function handleSelect(next: number) {
    runRef.current += 1; // ein laufendes Ergebnis zählt nicht mehr
    setIndex(next);
    setChoice(null);
    setOutput(null);
  }

  function handleNext() {
    // Auch dieser Knopf verschwindet: weiter beim neuen Code
    flushSync(() => handleSelect((index + 1) % SNIPPETS.length));
    codeRef.current?.focus({ preventScroll: true });
  }

  async function handleChoice(option: string) {
    runRef.current += 1;
    const run = runRef.current;
    setChoice(option);
    const lines = await execute(snippet);
    if (run !== runRef.current) return;
    // Die Antwortknöpfe sind weg: Fokus auf das Ergebnis setzen, damit er nicht verloren geht
    flushSync(() => setOutput(lines));
    verdictRef.current?.focus({ preventScroll: true });
  }

  return (
    <MiniPlayground
      title="Ausgabe vorhersagen"
      onReset={() => handleSelect(0)}
      controls={
        <Select
          label="Beispiel"
          value={snippet.value}
          options={SNIPPETS}
          onChange={(value) => handleSelect(SNIPPETS.findIndex((s) => s.value === value))}
        />
      }
    >
      <pre ref={codeRef} className="riv-code" aria-label="Code" tabIndex={0}>
        <code>{snippet.code}</code>
      </pre>
      {choice === null && (
        <div className="riv-choices" role="group" aria-label={snippet.question}>
          <p className="riv-ask">{snippet.question}</p>
          {snippet.options.map((option) => (
            <button key={option} type="button" className="riv-choice" onClick={() => handleChoice(option)}>
              {option}
            </button>
          ))}
        </div>
      )}
      {choice !== null && output === null && <p className="riv-text">Läuft …</p>}
      {choice !== null && output !== null && (
        <div className="riv-answer">
          <p ref={verdictRef} tabIndex={-1} className="riv-text">
            <strong>{choice === output ? 'Richtig.' : 'Nicht ganz.'}</strong> React meldet:
          </p>
          <p className="riv-out">{output}</p>
          <p className="riv-text">{snippet.why}</p>
          <div className="riv-next">
            <button type="button" className="riv-btn" onClick={handleNext}>
              Nächstes Beispiel
            </button>
            <Link href={snippet.link.href}>{snippet.link.text}</Link>
          </div>
        </div>
      )}
    </MiniPlayground>
  );
}

/* ---------- 2. Tic-Tac-Toe mit Verlauf ---------- */

type Cell = 'X' | 'O' | null;

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function getWinner(board: Cell[]): Cell {
  for (const [a, b, c] of LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

const START: Cell[][] = [Array(9).fill(null)];

export function TicTacToeDemo() {
  const [history, setHistory] = useState(START);
  const [move, setMove] = useState(0);

  const board = history[move];
  const player = move % 2 === 0 ? 'X' : 'O';
  const winner = getWinner(board);

  function handlePlay(index: number) {
    if (board[index] || winner) return;
    const next = [...board];
    next[index] = player;
    setHistory([...history.slice(0, move + 1), next]);
    setMove(move + 1);
  }

  return (
    <MiniPlayground
      title="Tic-Tac-Toe mit Verlauf"
      task="Spiele ein paar Züge, springe zurück und setze dann anders weiter."
      onReset={() => {
        setHistory(START);
        setMove(0);
      }}
      result={
        <>
          <strong>{winner ? `${winner} gewinnt.` : move === 9 ? 'Unentschieden.' : `${player} ist am Zug.`}</strong> Im State: {history.length} {history.length === 1 ? 'Brett' : 'Bretter'}, angezeigter Zug {move}. Der
          Rest ist berechnet.
        </>
      }
    >
      <div className="riv-board" role="group" aria-label="Spielfeld">
        {board.map((cell, i) => (
          <button key={i} type="button" className="riv-cell" data-cell={cell ?? undefined} aria-label={`Feld ${i + 1}, ${cell ?? 'leer'}`} onClick={() => handlePlay(i)}>
            {cell}
          </button>
        ))}
      </div>
      <div className="riv-moves" role="group" aria-label="Verlauf">
        {history.map((_, i) => (
          <button key={i} type="button" className="riv-move" aria-label={i === 0 ? 'Zum Start' : `Zu Zug ${i}`} aria-current={i === move ? 'step' : undefined} onClick={() => setMove(i)}>
            {i === 0 ? 'Start' : i}
          </button>
        ))}
      </div>
    </MiniPlayground>
  );
}
