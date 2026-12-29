'use client';

import { memo, useEffect, useEffectEvent, useReducer, useState, type Dispatch, type SetStateAction } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-effect-abhaengigkeiten.css';

// Drei kleine Demos zur Lektion „Effect-Abhängigkeiten im Griff“. Timer und Effects sind echt,
// nur die Verbindung und das Speichern sind nachgestellt (keine Requests).

/* ---------- 1. Was liest das Intervall? ---------- */

function QuantityReaders({ onAdd }: { onAdd: () => void }) {
  const [quantity, setQuantity] = useState(1);
  const [staleValue, setStaleValue] = useState(1);
  const [freshValue, setFreshValue] = useState(1);
  const [freshStarts, setFreshStarts] = useState(0);

  // Bewusst falsch: quantity fehlt in der Liste. Genau das zeigt die Demo.
  useEffect(() => {
    const id = setInterval(() => setStaleValue(quantity), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setFreshStarts((count) => count + 1); // nur für die Anzeige
    const id = setInterval(() => setFreshValue(quantity), 500);
    return () => clearInterval(id);
  }, [quantity]);

  return (
    <>
      <button
        type="button"
        className="rea-btn"
        onClick={() => {
          setQuantity(quantity + 1);
          onAdd();
        }}
      >
        Menge +1 (jetzt {quantity})
      </button>
      <div className="rea-pair">
        <div className="rea-card">
          <p className="rea-name">
            Liste <code>[]</code>
          </p>
          <p className="rea-line">
            <span>liest</span> <strong className="rea-big">{staleValue}</strong>
          </p>
          <p className="rea-line">nie neu gestartet</p>
        </div>
        <div className="rea-card">
          <p className="rea-name">
            Liste <code>[quantity]</code>
          </p>
          <p className="rea-line">
            <span>liest</span> <strong className="rea-big">{freshValue}</strong>
          </p>
          <p className="rea-line">
            <span>gestartet</span> <strong>{freshStarts}×</strong>
          </p>
        </div>
      </div>
    </>
  );
}

const READER_CODE = `const [quantity, setQuantity] = useState(1);

// links, bewusst falsch
useEffect(() => {
  const id = setInterval(() => {
    show(quantity);
  }, 500);
  return () => clearInterval(id);
}, []);

// rechts
useEffect(() => {
  const id = setInterval(() => {
    show(quantity);
  }, 500);
  return () => clearInterval(id);
}, [quantity]);`;

export function AlterWertDemo() {
  const [run, setRun] = useState(0);
  const [touched, setTouched] = useState(false);
  return (
    <MiniPlayground
      title="Was liest das Intervall?"
      task="Erhöhe die Menge und warte kurz. Beide Intervalle lesen sie zweimal pro Sekunde."
      onReset={() => {
        setRun(run + 1);
        setTouched(false);
      }}
      result={
        touched ? (
          <>Links läuft noch das Intervall aus dem ersten Render, es kennt nur die 1. Rechts startet jede Änderung ein neues Intervall mit dem neuen Wert.</>
        ) : (
          <>Noch lesen beide Intervalle dieselbe Menge.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={READER_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <QuantityReaders key={run} onAdd={() => setTouched(true)} />
    </MiniPlayground>
  );
}

/* ---------- 2. Autosave: [], [quantity] oder useEffectEvent ---------- */

type SaveMode = 'empty' | 'list' | 'event';
interface SaveView {
  saved: number | null;
  count: number;
  /** 0 bis 1: Anteil der Zeit bis zum nächsten Speichern */
  progress: number;
}
const SAVE_MS = 3000;
const START_VIEW: SaveView = { saved: null, count: 0, progress: 0 };

/** Startet das echte Intervall und die Anzeige der Wartezeit. Gibt das Aufräumen zurück. */
function startAutosave(readQuantity: () => number, setView: Dispatch<SetStateAction<SaveView>>) {
  let last = performance.now();
  setView((view) => ({ ...view, progress: 0 }));
  const save = setInterval(() => {
    last = performance.now();
    const saved = readQuantity();
    setView((view) => ({ saved, count: view.count + 1, progress: 0 }));
  }, SAVE_MS);
  const show = setInterval(() => {
    const progress = Math.min(1, (performance.now() - last) / SAVE_MS);
    setView((view) => ({ ...view, progress }));
  }, 100);
  return () => {
    clearInterval(save);
    clearInterval(show);
  };
}

function AutosaveView({ view }: { view: SaveView }) {
  return (
    <>
      <div className="rea-card">
        <p className="rea-line">Zeit bis zum nächsten Speichern</p>
        <div className="rea-track" aria-hidden="true">
          <div className="rea-fill" style={{ width: `${Math.round(view.progress * 100)}%` }} />
        </div>
      </div>
      <Facts
        items={[
          { label: 'Zuletzt gespeicherte Menge', value: view.saved ?? 'noch keine' },
          { label: 'Gespeichert', value: `${view.count}×` },
        ]}
      />
    </>
  );
}

function AutosaveEmpty({ quantity }: { quantity: number }) {
  const [view, setView] = useState(START_VIEW);
  // Bewusst falsch: quantity fehlt in der Liste.
  useEffect(() => startAutosave(() => quantity, setView), []);
  return <AutosaveView view={view} />;
}

function AutosaveList({ quantity }: { quantity: number }) {
  const [view, setView] = useState(START_VIEW);
  useEffect(() => startAutosave(() => quantity, setView), [quantity]);
  return <AutosaveView view={view} />;
}

function AutosaveEvent({ quantity }: { quantity: number }) {
  const [view, setView] = useState(START_VIEW);
  const readLatest = useEffectEvent(() => quantity);
  useEffect(() => startAutosave(() => readLatest(), setView), []);
  return <AutosaveView view={view} />;
}

const AUTOSAVE = { empty: AutosaveEmpty, list: AutosaveList, event: AutosaveEvent };

const SAVE_RESULT: Record<SaveMode, string> = {
  empty: 'Das Intervall läuft durch, speichert aber immer die Menge vom Start.',
  list: 'Jede Änderung startet die drei Sekunden neu. Solange du schnell tippst, wird nichts gespeichert.',
  event: 'Das Intervall läuft durch und speichert die aktuelle Menge.',
};

export function AutosaveDemo() {
  const [mode, setMode] = useState<SaveMode>('list');
  const [quantity, setQuantity] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const Autosave = AUTOSAVE[mode];
  return (
    <MiniPlayground
      title="Autosave alle drei Sekunden"
      task="Starte den Autosave und tippe dann mehrmals schnell auf „Menge +1“. Vergleiche die drei Varianten."
      onReset={() => {
        setMode('list');
        setQuantity(1);
        setIsRunning(false);
      }}
      controls={
        <Segmented
          label="Variante"
          value={mode}
          onChange={(next) => {
            setMode(next);
            setQuantity(1);
          }}
          options={[
            { value: 'empty', label: '[]' },
            { value: 'list', label: '[quantity]' },
            { value: 'event', label: 'Effect Event' },
          ]}
        />
      }
      result={isRunning ? SAVE_RESULT[mode] : 'Der Autosave steht. Gespeichert wird hier nur zum Schein.'}
    >
      <div className="rea-pair">
        <button type="button" className="rea-btn" onClick={() => setIsRunning(!isRunning)}>
          {isRunning ? 'Autosave anhalten' : 'Autosave starten'}
        </button>
        <button type="button" className="rea-btn" onClick={() => setQuantity(quantity + 1)}>
          Menge +1 (jetzt {quantity})
        </button>
      </div>
      {isRunning ? <Autosave key={mode} quantity={quantity} /> : <AutosaveView view={START_VIEW} />}
    </MiniPlayground>
  );
}

/* ---------- 3. Objekt in der Liste ---------- */

type Place = 'render' | 'effect';
type Product = 'Keyboard' | 'Mouse';
interface StockOptions {
  product: Product;
}
interface LogState {
  session: number;
  connects: number;
  lines: string[];
}
type LogAction = { type: 'reset' } | { type: 'connect' | 'close'; session: number; product: Product };

// Einträge einer alten Sitzung (Abbau nach dem Umschalten) zählen nicht mehr.
function logReducer(state: LogState, action: LogAction): LogState {
  if (action.type === 'reset') return { session: state.session + 1, connects: 0, lines: [] };
  if (action.session !== state.session) return state;
  const isConnect = action.type === 'connect';
  return {
    ...state,
    connects: state.connects + (isConnect ? 1 : 0),
    lines: [...state.lines, `${action.product} ${isConnect ? 'verbunden' : 'getrennt'}`].slice(-2),
  };
}

interface StockProps {
  product: Product;
  session: number;
  dispatch: Dispatch<LogAction>;
}

/** Nachgestellte Verbindung: schreibt nur ins Protokoll. */
function connectStock(options: StockOptions, session: number, dispatch: Dispatch<LogAction>) {
  dispatch({ type: 'connect', session, product: options.product });
  return () => dispatch({ type: 'close', session, product: options.product });
}

function NoteField({ note, onNote }: { note: string; onNote: (note: string) => void }) {
  return (
    <label className="rea-field">
      Notiz zur Bestellung
      <input className="rea-input" type="text" autoComplete="off" value={note} onChange={(e) => onNote(e.target.value)} />
    </label>
  );
}

// memo ist hier wichtig: Das Protokoll liegt außen. Ohne memo würde jeder Eintrag diese Komponente
// neu rendern, und mit dem Objekt in der Liste entstünde eine Endlosschleife.
const StockInRender = memo(function StockInRender({ product, session, dispatch }: StockProps) {
  const [note, setNote] = useState('');
  const options = { product }; // bei jedem Render ein neues Objekt
  useEffect(() => connectStock(options, session, dispatch), [options, session, dispatch]);
  return <NoteField note={note} onNote={setNote} />;
});

const StockInEffect = memo(function StockInEffect({ product, session, dispatch }: StockProps) {
  const [note, setNote] = useState('');
  useEffect(() => {
    const options = { product };
    return connectStock(options, session, dispatch);
  }, [product, session, dispatch]);
  return <NoteField note={note} onNote={setNote} />;
});

const STOCK_CODE: Record<Place, string> = {
  render: `const [note, setNote] = useState('');
const options = { product };

useEffect(() => {
  return connectStock(options);
}, [options]);`,
  effect: `const [note, setNote] = useState('');

useEffect(() => {
  const options = { product };
  return connectStock(options);
}, [product]);`,
};

export function ObjektInListeDemo() {
  const [place, setPlace] = useState<Place>('render');
  const [product, setProduct] = useState<Product>('Keyboard');
  const [log, dispatch] = useReducer(logReducer, { session: 0, connects: 0, lines: [] });
  const Stock = place === 'render' ? StockInRender : StockInEffect;
  return (
    <MiniPlayground
      title="Neustart beim Tippen"
      task="Tippe in die Notiz, stelle um und tippe noch einmal."
      onReset={() => {
        setPlace('render');
        setProduct('Keyboard');
        dispatch({ type: 'reset' });
      }}
      controls={
        <>
          <Segmented
            label="options entsteht"
            value={place}
            onChange={(next) => {
              setPlace(next);
              dispatch({ type: 'reset' });
            }}
            options={[
              { value: 'render', label: 'beim Rendern' },
              { value: 'effect', label: 'im Effect' },
            ]}
          />
          <Segmented
            label="Bestand live für"
            value={product}
            onChange={setProduct}
            options={[
              { value: 'Keyboard', label: 'Keyboard' },
              { value: 'Mouse', label: 'Mouse' },
            ]}
          />
        </>
      }
      result={
        place === 'render' ? (
          <>
            Jeder Buchstabe rendert neu und erzeugt neue <code>options</code>. Der Effect trennt und verbindet wieder.
          </>
        ) : (
          <>
            In der Liste steht nur <code>product</code>. Tippen ändert daran nichts, ein anderes Produkt schon.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={STOCK_CODE[place]} label="Gekürzter Code der Demo" /> }]}
    >
      <Stock key={log.session} product={product} session={log.session} dispatch={dispatch} />
      <Facts items={[{ label: 'Verbindung aufgebaut (nachgestellt)', value: `${log.connects}×` }]} />
      <ul className="rea-log" aria-label="Letzte Einträge im Protokoll">
        {log.lines.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    </MiniPlayground>
  );
}
