'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-use-effect.css';

// Drei kleine Demos zur Lektion „useEffect verstehen“. Alle Effects sind echt, es gibt aber keine echte Verbindung.
// Unter StrictMode in der Entwicklung kommt ein zusätzlicher Durchgang dazu. Kein Text nennt deshalb feste Zahlen.

type Warehouse = 'Berlin' | 'Hamburg';

/* ---------- 1. Vergessenes Cleanup ---------- */

const STOCK_EVENT = 'rue-stock-change';
const MAX_NOTICES = 6;

/** Meldet Listener am window an und merkt sie sich, damit die Demo auch die vergessenen wieder entfernen kann. */
function createRegistry() {
  const handlers = new Set<() => void>();
  return {
    size: () => handlers.size,
    add(handler: () => void) {
      handlers.add(handler);
      window.addEventListener(STOCK_EVENT, handler);
    },
    remove(handler: () => void) {
      handlers.delete(handler);
      window.removeEventListener(STOCK_EVENT, handler);
    },
    clear() {
      handlers.forEach((handler) => window.removeEventListener(STOCK_EVENT, handler));
      handlers.clear();
    },
  };
}
type Registry = ReturnType<typeof createRegistry>;

interface StockAlertProps {
  withCleanup: boolean;
  registry: Registry;
  onNotice: () => void;
  onCount: (count: number) => void;
}

const StockAlert = memo(function StockAlert({ withCleanup, registry, onNotice, onCount }: StockAlertProps) {
  useEffect(() => {
    // Jeder Aufbau legt eine neue Funktion an, wie im gezeigten Code
    const handleStock = () => onNotice();
    registry.add(handleStock);
    onCount(registry.size());
    if (!withCleanup) return; // bewusst falsch: Der Listener bleibt am window
    return () => {
      registry.remove(handleStock);
      onCount(registry.size());
    };
  }, [withCleanup, registry, onNotice, onCount]);
  return <p className="rue-value">offen</p>;
});

const ALERT_CODE = {
  without: `useEffect(() => {
  function handleStock() {
    showNotice('Bestand neu');
  }
  window.addEventListener('stock', handleStock);
  // Bewusst falsch: Das Cleanup fehlt
}, []);`,
  with: `useEffect(() => {
  function handleStock() {
    showNotice('Bestand neu');
  }
  window.addEventListener('stock', handleStock);
  return () => {
    window.removeEventListener('stock', handleStock);
  };
}, []);`,
};

export function CleanupDemo() {
  const [registry] = useState(createRegistry);
  const [variant, setVariant] = useState<'without' | 'with'>('without');
  const [run, setRun] = useState(0);
  const [open, setOpen] = useState(true);
  const [count, setCount] = useState(0);
  const [notices, setNotices] = useState<number | null>(null);
  const addNotice = useCallback(() => setNotices((prev) => (prev ?? 0) + 1), []);

  // Verlässt der Leser die Seite, verschwinden auch die vergessenen Listener
  useEffect(() => () => registry.clear(), [registry]);

  function restart(next: 'without' | 'with') {
    registry.clear();
    setCount(0);
    setVariant(next);
    setRun(run + 1);
    setOpen(true);
    setNotices(null);
  }

  const expected = open ? 1 : 0;
  return (
    <MiniPlayground
      title="Listener ohne Cleanup"
      task="Schließe und öffne die Anzeige ein paar Mal. Sende dann eine Meldung."
      onReset={() => restart('without')}
      controls={
        <Segmented
          label="Effect"
          value={variant}
          onChange={restart}
          options={[
            { value: 'without', label: 'ohne Cleanup' },
            { value: 'with', label: 'mit Cleanup' },
          ]}
        />
      }
      result={
        count > expected ? (
          <>
            Die Anzeige ist {open ? 'einmal offen' : 'geschlossen'}, am <code>window</code> {count === 1 ? 'hängt aber noch 1 Listener' : `hängen aber ${count} Listener`}. Jeder reagiert auf eine Meldung.
          </>
        ) : open ? (
          <>Anzeige und Listener passen zusammen: eine Anzeige, ein Listener.</>
        ) : (
          <>Die Anzeige ist geschlossen, und kein Listener ist übrig.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={ALERT_CODE[variant]} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rue-pair">
        <div className="rue-card">
          <p className="rue-label">Anzeige</p>
          {open ? (
            <StockAlert key={run} withCleanup={variant === 'with'} registry={registry} onNotice={addNotice} onCount={setCount} />
          ) : (
            <p className="rue-value">geschlossen</p>
          )}
        </div>
        <div className="rue-card">
          <p className="rue-label">Listener am window</p>
          <p className="rue-value">{count}</p>
        </div>
      </div>
      <div className="rue-row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="rue-btn"
          onClick={() => {
            setOpen(!open);
            setNotices(null);
          }}
        >
          {open ? 'Schließen' : 'Öffnen'}
        </button>
        <button
          type="button"
          className="rue-btn"
          onClick={() => {
            setNotices(0);
            window.dispatchEvent(new Event(STOCK_EVENT));
          }}
        >
          Meldung senden
        </button>
      </div>
      <ul className="rue-notices" aria-label="Angezeigte Meldungen">
        {notices === null ? (
          <li className="rue-empty">Noch keine Meldung gesendet.</li>
        ) : notices === 0 ? (
          <li className="rue-empty">Kein Listener hat reagiert.</li>
        ) : (
          Array.from({ length: Math.min(notices, MAX_NOTICES) }, (_, i) => (
            <li key={i}>{i === MAX_NOTICES - 1 && notices > MAX_NOTICES ? `und ${notices - MAX_NOTICES + 1} weitere` : 'Bestand neu'}</li>
          ))
        )}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Drei Formen der Abhängigkeiten ---------- */

type Form = 'none' | 'empty' | 'list';
type Runs = Record<Form, number>;
const NO_RUNS: Runs = { none: 0, empty: 0, list: 0 };

interface FormsProps {
  warehouse: Warehouse;
  quantity: number;
  onRun: (form: Form) => void;
}

// memo: Die Zähler liegen im Rahmen. Ihre Anzeige soll hier keinen neuen Render auslösen.
const ThreeEffects = memo(function ThreeEffects({ warehouse, quantity, onRun }: FormsProps) {
  // onRun ist stabil und ändert sich nie. Es steht nur der Vollständigkeit halber in den Listen.
  useEffect(() => {
    onRun('none');
  });
  useEffect(() => {
    onRun('empty');
  }, [onRun]);
  useEffect(() => {
    onRun('list');
  }, [onRun, warehouse]);
  return <Facts items={[{ label: 'Lager', value: warehouse }, { label: 'Menge', value: quantity }]} />;
});

const FORMS: { id: Form; code: string }[] = [
  { id: 'none', code: 'useEffect(fn)' },
  { id: 'empty', code: 'useEffect(fn, [])' },
  { id: 'list', code: 'useEffect(fn, [warehouse])' },
];

export function AbhaengigkeitenDemo() {
  const [run, setRun] = useState(0);
  const [warehouse, setWarehouse] = useState<Warehouse>('Berlin');
  const [quantity, setQuantity] = useState(1);
  const [step, setStep] = useState<'start' | 'warehouse' | 'quantity'>('start');
  const [runs, setRuns] = useState<Runs>(NO_RUNS);
  const [ran, setRan] = useState<Form[]>([]);
  const handleRun = useCallback((form: Form) => {
    setRuns((prev) => ({ ...prev, [form]: prev[form] + 1 }));
    setRan((prev) => [...prev, form]);
  }, []);
  return (
    <MiniPlayground
      title="Welcher Effect läuft?"
      task="Ändere zuerst die Menge, dann das Lager. Beides löst einen Render aus."
      onReset={() => {
        setRun(run + 1);
        setWarehouse('Berlin');
        setQuantity(1);
        setStep('start');
        setRuns(NO_RUNS);
        setRan([]);
      }}
      result={
        step === 'start' ? (
          <>Beim Erscheinen der Komponente laufen alle drei.</>
        ) : step === 'quantity' ? (
          <>
            Nur der Effect ohne Liste lief. <code>warehouse</code> ist gleich geblieben.
          </>
        ) : (
          <>
            <code>warehouse</code> hat sich geändert, also lief auch der dritte Effect. Der mit <code>[]</code> nicht.
          </>
        )
      }
    >
      <ThreeEffects key={run} warehouse={warehouse} quantity={quantity} onRun={handleRun} />
      <div className="rue-row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="rue-btn"
          onClick={() => {
            setRan([]);
            setStep('quantity');
            setQuantity(quantity + 1);
          }}
        >
          Menge +1
        </button>
        <button
          type="button"
          className="rue-btn"
          onClick={() => {
            setRan([]);
            setStep('warehouse');
            setWarehouse(warehouse === 'Berlin' ? 'Hamburg' : 'Berlin');
          }}
        >
          Lager wechseln
        </button>
      </div>
      <ul className="rue-forms">
        {FORMS.map((form) => (
          <li key={form.id} data-ran={ran.includes(form.id)}>
            <code>{form.code}</code>
            <span className="rue-runs">
              <span>Läufe: {runs[form.id]}</span>
              <span>{ran.includes(form.id) ? 'lief gerade' : 'übersprungen'}</span>
            </span>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Reihenfolge im Protokoll ---------- */

interface Line {
  step: 'Render' | 'Commit' | 'Cleanup' | 'Aufbau';
  text: string;
}
interface Snapshot {
  lines: Line[];
  connected: Warehouse | null;
}

/** Steht für den Dienst außerhalb von React und schreibt mit, was in welcher Reihenfolge passiert. */
function createLog() {
  let lines: Line[] = [];
  let connected: Warehouse | null = null;
  return {
    add(step: Line['step'], text: string) {
      const last = lines[lines.length - 1];
      // StrictMode ruft die Komponente in der Entwicklung doppelt auf, eine Zeile genügt
      if (last?.step === step && last.text === text) return;
      lines = [...lines, { step, text }];
    },
    open(warehouse: Warehouse) {
      connected = warehouse;
      this.add('Aufbau', `verbindet mit ${warehouse}`);
    },
    close(warehouse: Warehouse) {
      connected = null;
      this.add('Cleanup', `trennt ${warehouse}`);
    },
    clear() {
      lines = [];
    },
    snapshot: (): Snapshot => ({ lines, connected }),
  };
}
type Log = ReturnType<typeof createLog>;

interface StockFeedProps {
  warehouse: Warehouse;
  /** Ändert sich nur, um einen Render ohne neues Lager auszulösen */
  tick: number;
  log: Log;
  onSync: (snapshot: Snapshot) => void;
}

const StockFeed = memo(function StockFeed({ warehouse, log, onSync }: StockFeedProps) {
  // Beim Rendern mitzuschreiben ist eine Nebenwirkung und nur für dieses Protokoll in Ordnung.
  log.add('Render', `StockFeed mit ${warehouse}`);

  // Läuft im Commit, direkt nach der Änderung im DOM
  useLayoutEffect(() => {
    log.add('Commit', `im DOM steht ${warehouse}`);
  });

  useEffect(() => {
    log.open(warehouse);
    return () => {
      log.close(warehouse);
      onSync(log.snapshot());
    };
  }, [warehouse, log, onSync]);

  // Zeigt das Protokoll nach jedem Render an
  useEffect(() => {
    onSync(log.snapshot());
  });

  return <p className="rue-value">{warehouse}</p>;
});

const FEED_CODE = `function StockFeed({ warehouse }: Props) {
  useEffect(() => {
    const feed = openStockFeed(warehouse);
    return () => feed.close();
  }, [warehouse]);

  return <p>{warehouse}</p>;
}`;

type FeedAction = 'start' | 'warehouse' | 'render' | 'removed' | 'added';

export function ReihenfolgeDemo() {
  const [run, setRun] = useState(0);
  const [log, setLog] = useState(createLog);
  const [warehouse, setWarehouse] = useState<Warehouse>('Berlin');
  const [tick, setTick] = useState(0);
  const [show, setShow] = useState(true);
  const [action, setAction] = useState<FeedAction>('start');
  const [view, setView] = useState<Snapshot>({ lines: [], connected: null });

  function begin(next: FeedAction) {
    log.clear();
    setView(log.snapshot());
    setAction(next);
  }

  return (
    <MiniPlayground
      title="Verbinden und trennen"
      task="Wechsle das Lager und lies das Protokoll von oben nach unten."
      onReset={() => {
        setLog(createLog());
        setRun(run + 1);
        setWarehouse('Berlin');
        setShow(true);
        setAction('start');
      }}
      controls={
        <Segmented
          label="Lager"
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
            <>Beim Entfernen läuft nur noch das Cleanup.</>
          ) : (
            <>
              <code>StockFeed</code> ist nicht auf der Seite. Es läuft kein Effect.
            </>
          )
        ) : action === 'warehouse' ? (
          <>Das Cleanup trennt das alte Lager, dann verbindet der Aufbau das neue.</>
        ) : action === 'render' ? (
          <>Gleiches Lager: React rendert, lässt den Effect aber in Ruhe. Die Verbindung bleibt.</>
        ) : (
          <>Die Komponente ist neu auf der Seite. Der Aufbau läuft nach dem Commit.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FEED_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rue-pair">
        <div className="rue-card">
          <p className="rue-label">React zeigt</p>
          {show ? <StockFeed key={run} warehouse={warehouse} tick={tick} log={log} onSync={setView} /> : <p className="rue-value">nichts</p>}
        </div>
        <div className="rue-card">
          <p className="rue-label">Verbunden mit</p>
          <p className="rue-value">{view.connected ?? 'nichts'}</p>
        </div>
      </div>
      <div className="rue-row" style={{ marginTop: 10 }}>
        <button
          type="button"
          className="rue-btn"
          onClick={() => {
            begin('render');
            setTick(tick + 1);
          }}
        >
          Neu rendern
        </button>
        <button
          type="button"
          className="rue-btn"
          onClick={() => {
            begin(show ? 'removed' : 'added');
            setShow(!show);
          }}
        >
          {show ? 'Entfernen' : 'Einsetzen'}
        </button>
      </div>
      <ol className="rue-log" aria-label="Protokoll der letzten Aktion">
        {view.lines.map((line, i) => (
          <li key={i} data-effect={line.step === 'Cleanup' || line.step === 'Aufbau'}>
            <strong>{line.step}</strong>
            <span>{line.text}</span>
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}
