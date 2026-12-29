'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-kein-effect.css';

// Drei kleine Demos zur Lektion „Wann du keinen Effect brauchst“. Demo 1 und 2 enthalten die Effect-Variante
// bewusst als schlechtes Beispiel. Alle Protokolle stammen aus echten Renders und Effects.

/* ---------- 1. Gefilterte Liste mit und ohne Effect ---------- */

type Mode = 'effect' | 'derived';
type Limit = '60' | '40' | '10';

const PRODUCTS = [
  { id: 1, name: 'Keyboard', price: 4999 },
  { id: 2, name: 'Mouse', price: 1999 },
  { id: 3, name: 'Cable', price: 899 },
];
const filterBy = (limit: Limit) => PRODUCTS.filter((p) => p.price <= Number(limit) * 100);

interface Commit {
  limit: Limit;
  count: number;
}
interface ListProps {
  /** Leert das Protokoll vor einer Änderung */
  onStart: () => void;
  /** Meldet nach jedem Commit, was gerendert wurde. Stabil, damit memo greift. */
  onCommit: (commit: Commit) => void;
}

const LIMITS = [
  { value: '60', label: '60 €' },
  { value: '40', label: '40 €' },
  { value: '10', label: '10 €' },
] as const;

function ListView({ limit, visible, onLimit }: { limit: Limit; visible: typeof PRODUCTS; onLimit: (limit: Limit) => void }) {
  return (
    <>
      <Segmented<Limit> label="Preis bis" value={limit} onChange={onLimit} options={LIMITS} />
      <p className="rkeff-shown">
        <strong>{visible.length} Treffer:</strong> {visible.map((p) => p.name).join(', ')}
      </p>
    </>
  );
}

// Bewusst schlecht: Die Treffer liegen im State und werden von einem Effect nachgeführt.
const EffectList = memo(function EffectList({ onStart, onCommit }: ListProps) {
  const [limit, setLimit] = useState<Limit>('60');
  const [visible, setVisible] = useState(PRODUCTS);
  useEffect(() => {
    setVisible(filterBy(limit));
  }, [limit]);
  useEffect(() => {
    onCommit({ limit, count: visible.length });
  });
  return (
    <ListView
      limit={limit}
      visible={visible}
      onLimit={(next) => {
        onStart();
        setLimit(next);
      }}
    />
  );
});

const DerivedList = memo(function DerivedList({ onStart, onCommit }: ListProps) {
  const [limit, setLimit] = useState<Limit>('60');
  const visible = filterBy(limit);
  useEffect(() => {
    onCommit({ limit, count: visible.length });
  });
  return (
    <ListView
      limit={limit}
      visible={visible}
      onLimit={(next) => {
        onStart();
        setLimit(next);
      }}
    />
  );
});

const LIST_CODE: Record<Mode, string> = {
  effect: `// Bewusst schlecht
const [visible, setVisible] = useState(products);

useEffect(() => {
  setVisible(products.filter((p) => p.price <= maxPrice));
}, [maxPrice]);`,
  derived: `const visible = products.filter(
  (p) => p.price <= maxPrice
);`,
};

export function FilterProtokollDemo() {
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<Mode>('effect');
  const [touched, setTouched] = useState(false);
  const [log, setLog] = useState<Commit[]>([]);
  // Beide Funktionen bleiben über alle Renders gleich, sonst würde der Rahmen die Liste mitrendern.
  const [handlers] = useState<ListProps>(() => ({
    onStart: () => {
      setTouched(true);
      setLog([]);
    },
    onCommit: (commit) => setLog((prev) => [...prev, commit]),
  }));
  const List = mode === 'effect' ? EffectList : DerivedList;
  const restart = (next: Mode) => {
    setMode(next);
    setRun(run + 1);
    setTouched(false);
    setLog([]);
  };

  return (
    <MiniPlayground
      title="Wie oft rendert der Filter?"
      task="Ändere den Preis und lies das Protokoll. Wechsle dann die Variante."
      onReset={() => restart('effect')}
      controls={
        <Segmented<Mode>
          label="Treffer berechnen"
          value={mode}
          onChange={restart}
          options={[
            { value: 'effect', label: 'im Effect' },
            { value: 'derived', label: 'beim Rendern' },
          ]}
        />
      }
      result={
        !touched ? (
          <>Hier steht gleich, was nach deiner Änderung passiert ist.</>
        ) : mode === 'effect' ? (
          <>Zuerst rendert React den neuen Preis mit der alten Liste. Erst der Effect korrigiert sie, dafür rendert React noch einmal.</>
        ) : (
          <>Preis und Liste passen sofort zusammen. Ein zweiter Render ist nicht nötig.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LIST_CODE[mode]} label="Gekürzter Code der Demo" /> }]}
    >
      <List key={run} {...handlers} />
      <div className="rkeff-log">
        <p className="rkeff-log-title">Renders nach der Änderung</p>
        {touched ? (
          <ol>
            {log.map((entry, i) => {
              const fits = entry.count === filterBy(entry.limit).length;
              return (
                <li key={i}>
                  <span>
                    bis {entry.limit} €, {entry.count} Treffer
                  </span>
                  <strong data-tone={fits ? 'good' : 'bad'}>{fits ? 'passt' : 'veraltet'}</strong>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rkeff-empty">Noch nichts geändert.</p>
        )}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Meldung im Effect oder im Handler ---------- */

type NoticeMode = 'effect' | 'handler';
type Cause = 'click' | 'reload';

interface PageProps {
  mode: NoticeMode;
  inCart: boolean;
  onAdd: () => void;
  onNotice: () => void;
}

function ProductPage({ mode, inCart, onAdd, onNotice }: PageProps) {
  // Bewusst schlecht: Die Meldung hängt am Zustand statt am Klick.
  useEffect(() => {
    if (mode === 'effect' && inCart) onNotice();
  }, [mode, inCart, onNotice]);

  return (
    <button
      type="button"
      className="rkeff-btn"
      aria-disabled={inCart}
      onClick={() => {
        if (inCart) return;
        onAdd();
        if (mode === 'handler') onNotice();
      }}
    >
      {inCart ? 'Keyboard liegt im Warenkorb' : 'Keyboard in den Warenkorb'}
    </button>
  );
}

const NOTICE_CODE: Record<NoticeMode, string> = {
  effect: `// Bewusst schlecht
useEffect(() => {
  if (inCart) {
    showNotice('Keyboard hinzugefügt');
  }
}, [inCart]);

function handleAdd() {
  addToCart();
}`,
  handler: `function handleAdd() {
  addToCart();
  showNotice('Keyboard hinzugefügt');
}`,
};

export function MeldungDemo() {
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<NoticeMode>('effect');
  const [inCart, setInCart] = useState(false);
  const [cause, setCause] = useState<Cause | null>(null);
  const [notices, setNotices] = useState<Cause[]>([]);
  // Merkt sich, was der Nutzer zuletzt getan hat. Gelesen wird das nur in onNotice, nie beim Rendern.
  const lastCause = useRef<Cause>('click');
  // Es ist nur Platz für die letzten zwei Meldungen
  const firstNotice = Math.max(0, notices.length - 2);
  const [onNotice] = useState(() => () => {
    const from = lastCause.current;
    setNotices((prev) => [...prev, from]);
  });

  const act = (next: Cause) => {
    lastCause.current = next;
    setCause(next);
  };
  const restart = (next: NoticeMode) => {
    setMode(next);
    setInCart(false);
    setCause(null);
    setNotices([]);
    setRun(run + 1);
  };

  return (
    <MiniPlayground
      title="Die Meldung kommt wieder"
      task="Lege das Keyboard in den Warenkorb und lade dann die Seite neu. Der Warenkorb bleibt dabei gespeichert."
      onReset={() => restart('effect')}
      controls={
        <Segmented<NoticeMode>
          label="Meldung auslösen"
          value={mode}
          onChange={restart}
          options={[
            { value: 'effect', label: 'im Effect' },
            { value: 'handler', label: 'im Handler' },
          ]}
        />
      }
      result={
        cause === null ? (
          <>Der Warenkorb ist leer.</>
        ) : !inCart ? (
          <>Der Warenkorb ist noch leer, also gibt es nichts zu melden.</>
        ) : cause === 'click' ? (
          <>Du hast geklickt, und die Meldung erscheint. Lade jetzt die Seite neu.</>
        ) : mode === 'effect' ? (
          <>
            Die Meldung kommt wieder, obwohl niemand geklickt hat. Der Effect sieht nur, dass <code>inCart</code> wahr ist.
          </>
        ) : (
          <>Keine neue Meldung. Der Handler läuft nur beim Klick.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={NOTICE_CODE[mode]} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rkeff-actions">
        <ProductPage
          key={run}
          mode={mode}
          inCart={inCart}
          onNotice={onNotice}
          onAdd={() => {
            act('click');
            setInCart(true);
          }}
        />
        {/* Modell für das Neuladen: Der neue key baut die Produktseite neu auf, inCart bleibt erhalten. */}
        <button
          type="button"
          className="rkeff-btn"
          onClick={() => {
            act('reload');
            setRun(run + 1);
          }}
        >
          Seite neu laden (nachgestellt)
        </button>
      </div>
      <div className="rkeff-log">
        <p className="rkeff-log-title">Meldungen: {notices.length}</p>
        {notices.length === 0 && <p className="rkeff-empty">Noch keine Meldung.</p>}
        <ul hidden={notices.length === 0}>
          {notices.slice(firstNotice).map((from, i) => (
            <li key={firstNotice + i}>
              <span>Keyboard hinzugefügt</span>
              <strong data-tone={from === 'click' ? 'good' : 'bad'}>{from === 'click' ? 'nach Klick' : 'nach Neuladen'}</strong>
            </li>
          ))}
        </ul>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Wohin gehört der Code? ---------- */

type Place = 'render' | 'handler' | 'key' | 'effect';

const PLACES: { value: Place; label: string }[] = [
  { value: 'render', label: 'Beim Rendern' },
  { value: 'handler', label: 'Im Handler' },
  { value: 'key', label: 'Neuer key' },
  { value: 'effect', label: 'Im Effect' },
];

interface Case {
  text: string;
  place: Place;
  hint: string;
  why: string;
}

const CASES: Case[] = [
  {
    text: 'Über der Liste steht, wie viele Produkte zum Suchtext passen.',
    place: 'render',
    hint: 'Liste und Suchtext sind schon da. Was fehlt noch?',
    why: 'Die Anzahl folgt aus Liste und Suchtext. Du rechnest sie aus.',
  },
  {
    text: 'Nach dem Tippen auf „Bestellen“ geht die Bestellung an den Server.',
    place: 'handler',
    hint: 'Wer oder was löst den Request aus?',
    why: 'Der Nutzer hat etwas getan. Im Handler weißt du genau, was.',
  },
  {
    text: 'Solange der Support-Chat zu sehen ist, soll die Verbindung zum Server bestehen.',
    place: 'effect',
    hint: 'Es zählt, dass der Chat zu sehen ist, egal wodurch.',
    why: 'Der Server liegt außerhalb von React, und der Grund ist die Anzeige.',
  },
  {
    text: 'Wechselt das Produkt, soll das ganze Bewertungsformular leer beginnen.',
    place: 'key',
    hint: 'Eigentlich ist es für jedes Produkt ein anderes Formular.',
    why: 'Mit der Produkt-ID als key baut React ein neues Formular mit neuem State.',
  },
  {
    text: 'Tippt der Nutzer auf „+“, soll auch der Warenkorb die neue Menge erfahren.',
    place: 'handler',
    hint: 'Die neue Menge kennst du schon in dem Moment, in dem sie entsteht.',
    why: 'Du setzt den eigenen State und rufst onChange im selben Handler auf.',
  },
  {
    text: 'Eine Statistik zählt, wie oft die Angebotsseite angezeigt wird.',
    place: 'effect',
    hint: 'Hier gibt es keinen Knopf. Was ist der Grund für den Eintrag?',
    why: 'Der Eintrag entsteht, weil die Seite angezeigt wird.',
  },
];

export function WohinDemo() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Place | null>(null);
  const current = CASES[index];
  const isLast = index === CASES.length - 1;

  return (
    <MiniPlayground
      title={`Wohin damit? Fall ${index + 1} von ${CASES.length}`}
      task="Lies den Fall und wähle den passenden Ort."
      onReset={() => {
        setIndex(0);
        setChoice(null);
      }}
      result={
        choice === null ? (
          <>Frage dich: Folgt es aus vorhandenen Werten? Hat der Nutzer etwas getan? Oder zählt nur, dass etwas angezeigt wird?</>
        ) : choice === current.place ? (
          <>
            <strong>Richtig.</strong> {current.why}
          </>
        ) : (
          <>
            <strong>Noch nicht.</strong> {current.hint}
          </>
        )
      }
    >
      <p className="rkeff-case">{current.text}</p>
      <div className="rkeff-choices" role="group" aria-label="Ort für den Code">
        {PLACES.map((place) => (
          <button key={place.value} type="button" className="rkeff-btn" aria-pressed={choice === place.value} onClick={() => setChoice(place.value)}>
            {place.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="rkeff-next"
        onClick={() => {
          setIndex(isLast ? 0 : index + 1);
          setChoice(null);
        }}
      >
        {isLast ? 'Von vorn beginnen' : 'Nächster Fall'}
      </button>
    </MiniPlayground>
  );
}
