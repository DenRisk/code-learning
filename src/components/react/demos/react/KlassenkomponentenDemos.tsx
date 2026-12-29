'use client';

import { Component, memo, useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-klassenkomponenten.css';

// Drei kleine Demos zur Lektion „Klassenkomponenten lesen“. Klassen, Lifecycle-Methoden und Effects sind echt.
// Unter StrictMode in der Entwicklung kommt beim Einhängen ein zusätzlicher Durchgang dazu. Kein Text nennt deshalb Zahlen.

/* ---------- 1. Verlorenes this ---------- */

type HandlerKind = 'method' | 'field' | 'bind';

interface ThisCounterProps {
  kind: HandlerKind;
  /** Meldet nach jedem Klick den Fehlertext oder null */
  onTry: (error: string | null) => void;
}

const addOne = (prev: { quantity: number }) => ({ quantity: prev.quantity + 1 });

class ThisCounter extends Component<ThisCounterProps, { quantity: number }> {
  constructor(props: ThisCounterProps) {
    super(props);
    this.state = { quantity: 1 };
    this.handleBound = this.handleBound.bind(this);
  }

  handleMethod() {
    this.setState(addOne);
  }

  handleBound() {
    this.setState(addOne);
  }

  handleField = () => {
    this.setState(addOne);
  };

  render() {
    const { kind, onTry } = this.props;
    const handler = kind === 'method' ? this.handleMethod : kind === 'bind' ? this.handleBound : this.handleField;
    return (
      <div className="rkl-counter">
        <p className="rkl-value">Menge: {this.state.quantity}</p>
        <button
          type="button"
          className="rkl-btn"
          onClick={() => {
            // Wie React: die Funktion ohne Objekt davor aufrufen. Der Fehler wird hier nur für die Anzeige gefangen.
            try {
              handler();
              onTry(null);
            } catch (error) {
              onTry(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
            }
          }}
        >
          Menge +1
        </button>
      </div>
    );
  }
}

const HANDLER_CODE: Record<HandlerKind, string> = {
  method: `handleAdd() {
  this.setState({ … });
}
// im JSX
<button onClick={this.handleAdd}>`,
  field: `handleAdd = () => {
  this.setState({ … });
};
// im JSX
<button onClick={this.handleAdd}>`,
  bind: `constructor(props) {
  super(props);
  this.handleAdd = this.handleAdd.bind(this);
}
handleAdd() {
  this.setState({ … });
}
// im JSX
<button onClick={this.handleAdd}>`,
};

export function VerlorenesThisDemo() {
  const [kind, setKind] = useState<HandlerKind>('method');
  const [run, setRun] = useState(0);
  const [tried, setTried] = useState<{ error: string | null } | null>(null);
  const handleTry = useCallback((error: string | null) => setTried({ error }), []);

  function restart(next: HandlerKind) {
    setKind(next);
    setRun(run + 1);
    setTried(null);
  }

  return (
    <MiniPlayground
      title="Wohin ist this?"
      task="Klicke bei jeder Schreibweise auf „Menge +1“."
      onReset={() => restart('method')}
      controls={
        <Segmented
          label="Handler"
          value={kind}
          onChange={restart}
          options={[
            { value: 'method', label: 'Methode' },
            { value: 'field', label: 'Pfeil' },
            { value: 'bind', label: 'bind' },
          ]}
        />
      }
      result={
        !tried ? (
          <>In jeder Variante steht im JSX <code>onClick={'{this.handleAdd}'}</code>.</>
        ) : tried.error ? (
          <>
            Die Menge bleibt. React hat nur die Funktion bekommen, das Objekt davor fehlt beim Aufruf.
          </>
        ) : kind === 'bind' ? (
          <>
            <code>bind</code> hat im Konstruktor eine Funktion mit festem <code>this</code> erzeugt.
          </>
        ) : (
          <>
            Die Pfeilfunktion hat kein eigenes <code>this</code>. Sie benutzt das der Instanz.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={HANDLER_CODE[kind]} label="Gekürzter Code der Demo" /> }]}
    >
      <ThisCounter key={run} kind={kind} onTry={handleTry} />
      <Facts
        items={[
          { label: <code>this</code>, value: !tried ? 'noch kein Klick' : tried.error ? 'undefined' : 'die Instanz' },
          { label: 'Fehler', value: !tried ? 'noch kein Klick' : (tried.error ?? 'keiner') },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Lifecycle neben Effect ---------- */

type Warehouse = 'Berlin' | 'Hamburg';
type Side = 'class' | 'effect';

interface Entry {
  name: string;
  text: string;
  idle?: boolean;
}
type Logs = Record<Side, Entry[]>;
const NO_LOGS: Logs = { class: [], effect: [] };

interface FeedProps {
  warehouse: Warehouse;
  /** Ändert sich nur, um einen Render ohne neues Lager auszulösen */
  tick: number;
  /** Nummer des Durchgangs, steigt beim Zurücksetzen */
  run: number;
  onLog: (side: Side, entry: Entry, run: number) => void;
}

// memo um beide: Das Protokoll liegt im Rahmen und soll hier keinen neuen Render auslösen.
const ClassFeed = memo(
  class extends Component<FeedProps> {
    componentDidMount() {
      this.log('componentDidMount', `verbindet ${this.props.warehouse}`);
    }

    componentDidUpdate(prevProps: FeedProps) {
      if (prevProps.warehouse === this.props.warehouse) {
        this.log('componentDidUpdate', 'vergleicht, fertig', true);
        return;
      }
      this.log('componentDidUpdate', `trennt ${prevProps.warehouse}`);
      this.log('componentDidUpdate', `verbindet ${this.props.warehouse}`);
    }

    componentWillUnmount() {
      this.log('componentWillUnmount', `trennt ${this.props.warehouse}`);
    }

    log(name: string, text: string, idle = false) {
      this.props.onLog('class', { name, text, idle }, this.props.run);
    }

    render() {
      return null;
    }
  },
);

const EffectFeed = memo(function EffectFeed({ warehouse, run, onLog }: FeedProps) {
  useEffect(() => {
    onLog('effect', { name: 'Aufbau', text: `verbindet ${warehouse}` }, run);
    return () => onLog('effect', { name: 'Cleanup', text: `trennt ${warehouse}` }, run);
  }, [warehouse, run, onLog]);
  return null;
});

const CLASS_CODE = `componentDidMount() {
  this.connect();
}
componentDidUpdate(prevProps) {
  if (prevProps.warehouse !== this.props.warehouse) {
    this.disconnect();
    this.connect();
  }
}
componentWillUnmount() {
  this.disconnect();
}`;
const EFFECT_CODE = `useEffect(() => {
  const feed = openStockFeed(warehouse);
  return () => feed.close();
}, [warehouse]);`;

type FeedAction = 'start' | 'warehouse' | 'render' | 'removed' | 'added';

function LogList({ title, entries, empty }: { title: string; entries: Entry[]; empty: string }) {
  return (
    <div className="rkl-card">
      <p className="rkl-label">{title}</p>
      <ol className="rkl-log" aria-label={`Protokoll: ${title}`}>
        {entries.length === 0 ? (
          <li data-idle="true">
            <span>{empty}</span>
          </li>
        ) : (
          entries.map((entry, i) => (
            <li key={i} data-idle={entry.idle ?? false}>
              <code>{entry.name}</code>
              <span>{entry.text}</span>
            </li>
          ))
        )}
      </ol>
    </div>
  );
}

export function LifecycleDemo() {
  const [run, setRun] = useState(0);
  const [warehouse, setWarehouse] = useState<Warehouse>('Berlin');
  const [tick, setTick] = useState(0);
  const [show, setShow] = useState(true);
  const [action, setAction] = useState<FeedAction>('start');
  const [logs, setLogs] = useState<Logs>(NO_LOGS);
  // Nach dem Zurücksetzen räumt noch die alte Instanz auf. Ihre Zeilen gehören nicht ins neue Protokoll.
  const currentRun = useRef(0);
  const handleLog = useCallback((side: Side, entry: Entry, from: number) => {
    if (from !== currentRun.current) return;
    setLogs((prev) => ({ ...prev, [side]: [...prev[side], entry] }));
  }, []);

  function begin(next: FeedAction) {
    setLogs(NO_LOGS);
    setAction(next);
  }

  return (
    <MiniPlayground
      title="Lifecycle neben Effect"
      task="Drücke jeden Knopf und vergleiche."
      onReset={() => {
        begin('start');
        setWarehouse('Berlin');
        setShow(true);
        currentRun.current = run + 1;
        setRun(run + 1);
      }}
      controls={
        <Segmented
          label="Lager (Prop)"
          value={warehouse}
          onChange={(next: Warehouse) => {
            begin('warehouse');
            setWarehouse(next);
          }}
          options={[
            { value: 'Berlin', label: 'Berlin' },
            { value: 'Hamburg', label: 'Hamburg' },
          ]}
        />
      }
      result={
        !show ? (
          action === 'removed' ? (
            <>Beide räumen beim Entfernen auf.</>
          ) : (
            <>Beide Komponenten sind nicht auf der Seite. Es läuft nichts.</>
          )
        ) : action === 'warehouse' ? (
          <>Die Klasse vergleicht selbst alt und neu. Beim Effect erledigt das die Liste.</>
        ) : action === 'render' ? (
          <>
            <code>componentDidUpdate</code> läuft nach jedem neuen Render, der Effect nur bei neuem Lager.
          </>
        ) : (
          <>Beim Einhängen verbinden beide.</>
        )
      }
      details={[
        { label: 'Klasse', content: <MiniCode lang="text" code={CLASS_CODE} label="Gekürzter Code der Klasse" /> },
        { label: 'Effect', content: <MiniCode lang="text" code={EFFECT_CODE} label="Gekürzter Code des Effects" /> },
      ]}
    >
      {show && (
        <>
          <ClassFeed key={`class-${run}`} warehouse={warehouse} tick={tick} run={run} onLog={handleLog} />
          <EffectFeed key={`effect-${run}`} warehouse={warehouse} tick={tick} run={run} onLog={handleLog} />
        </>
      )}
      <div className="rkl-row">
        <button
          type="button"
          className="rkl-btn"
          onClick={() => {
            begin('render');
            setTick(tick + 1);
          }}
        >
          Neu rendern
        </button>
        <button
          type="button"
          className="rkl-btn"
          onClick={() => {
            begin(show ? 'removed' : 'added');
            setShow(!show);
          }}
        >
          {show ? 'Entfernen' : 'Einsetzen'}
        </button>
      </div>
      <div className="rkl-logs">
        <LogList title="Klasse" entries={logs.class} empty="nichts" />
        <LogList title="Funktion mit useEffect" entries={logs.effect} empty="nichts" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Timer nach Prop-Wechsel ---------- */

type Product = 'Keyboard' | 'Mouse';
const DELAY = 3000;

interface SaveHandle {
  handleSave: () => void;
}
interface SaveProps {
  product: Product;
  onSaved: (side: Side, product: Product) => void;
}

class ClassSave extends Component<SaveProps> implements SaveHandle {
  timer: ReturnType<typeof setTimeout> | undefined;

  handleSave = () => {
    this.timer = setTimeout(() => {
      this.props.onSaved('class', this.props.product);
    }, DELAY);
  };

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  render() {
    return null;
  }
}

function FunctionSave({ product, onSaved, ref }: SaveProps & { ref: Ref<SaveHandle> }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function handleSave() {
    timer.current = setTimeout(() => {
      onSaved('effect', product);
    }, DELAY);
  }

  // Ein gemeinsamer Knopf soll beide Handler starten. Die Funktion bleibt die aus dem aktuellen Render.
  useImperativeHandle(ref, () => ({ handleSave }));
  useEffect(() => () => clearTimeout(timer.current), []);
  return null;
}

const SAVE_CODE = `// Klasse
handleSave = () => {
  setTimeout(() => {
    showSaved(this.props.product);
  }, 3000);
};

// Funktion
function handleSave() {
  setTimeout(() => {
    showSaved(product);
  }, 3000);
}`;

export function TimerDemo() {
  const [run, setRun] = useState(0);
  const [product, setProduct] = useState<Product>('Keyboard');
  const [clicked, setClicked] = useState<Product | null>(null);
  const [saved, setSaved] = useState<Partial<Record<Side, Product>>>({});
  const classRef = useRef<ClassSave>(null);
  const functionRef = useRef<SaveHandle>(null);
  const handleSaved = useCallback((side: Side, name: Product) => setSaved((prev) => ({ ...prev, [side]: name })), []);

  const done = saved.class !== undefined && saved.effect !== undefined;
  const waiting = clicked !== null && !done;
  const value = (side: Side) => saved[side] ?? (waiting ? 'wartet …' : 'noch nichts');

  return (
    <MiniPlayground
      title="Was wird gemerkt?"
      task="Klicke auf „Merken“ und wechsle das Produkt, bevor die 3 Sekunden um sind."
      onReset={() => {
        setRun(run + 1);
        setProduct('Keyboard');
        setClicked(null);
        setSaved({});
      }}
      controls={
        <Segmented
          label="Produkt (Prop)"
          value={product}
          onChange={setProduct}
          options={[
            { value: 'Keyboard', label: 'Keyboard' },
            { value: 'Mouse', label: 'Mouse' },
          ]}
        />
      }
      result={
        !clicked ? (
          <>Beide Komponenten bekommen dasselbe Produkt und starten denselben Timer.</>
        ) : waiting && product === clicked ? (
          <>Geklickt bei {clicked}. Jetzt das Produkt wechseln.</>
        ) : waiting ? (
          <>Gewechselt zu {product}. Gleich läuft der Timer ab.</>
        ) : saved.class !== saved.effect ? (
          <>
            Geklickt hast du bei {clicked}. Die Klasse hat <code>this.props</code> erst nach dem Wechsel gelesen.
          </>
        ) : (
          <>Beim Ablauf war dasselbe Produkt gewählt wie beim Klick, daher kein Unterschied. Versuch es noch einmal.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SAVE_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ClassSave key={`class-${run}`} ref={classRef} product={product} onSaved={handleSaved} />
      <FunctionSave key={`function-${run}`} ref={functionRef} product={product} onSaved={handleSaved} />
      <div className="rkl-pair">
        <div className="rkl-card">
          <p className="rkl-label">Klasse merkt</p>
          <p className="rkl-value">{value('class')}</p>
        </div>
        <div className="rkl-card">
          <p className="rkl-label">Funktion merkt</p>
          <p className="rkl-value">{value('effect')}</p>
        </div>
      </div>
      <div className="rkl-row" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <button
          type="button"
          className="rkl-btn"
          aria-disabled={waiting}
          onClick={() => {
            if (waiting) return;
            setClicked(product);
            setSaved({});
            classRef.current?.handleSave();
            functionRef.current?.handleSave();
          }}
        >
          Merken
        </button>
      </div>
    </MiniPlayground>
  );
}
