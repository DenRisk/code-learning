'use client';

import { useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-state-strategie.css';

// Zwei kleine Demos zur Lektion „State-Strategie“.
// Die Adresszeile der zweiten Demo ist ein Modell aus Text: Die echte URL und der echte Verlauf bleiben unberührt.
// Die Produktseite darin ist echtes React, einmal mit useState und einmal nur mit Werten aus der Adresse.

/* ---------- 1. Werte einsortieren ---------- */

type Place = 'compute' | 'cache' | 'url' | 'local' | 'lift' | 'context' | 'store';

const PLACES: readonly { id: Place; label: string }[] = [
  { id: 'compute', label: 'berechnen' },
  { id: 'cache', label: 'Server-Cache' },
  { id: 'url', label: 'URL' },
  { id: 'local', label: 'lokal' },
  { id: 'lift', label: 'nach oben heben' },
  { id: 'context', label: 'Context' },
  { id: 'store', label: 'Store' },
];

interface ShopValue {
  name: string;
  /** Was für diesen Wert gilt. Daraus folgt der Ort. */
  situation: string;
  place: Place;
  why: string;
  hint: string;
}

const VALUES: readonly ShopValue[] = [
  {
    name: 'Summe im Warenkorb',
    situation: 'Preis mal Menge, über alle Artikel',
    place: 'compute',
    why: 'Preise und Mengen sind schon da. Eine gespeicherte Summe könnte veralten.',
    hint: 'Steht alles Nötige schon in anderen Werten?',
  },
  {
    name: 'Produkte und Preise',
    situation: 'Kommen von der API des Shops',
    place: 'cache',
    why: 'Im Browser liegt nur eine Kopie. Der Cache lädt sie neu, wenn sie veraltet ist.',
    hint: 'Wem gehören diese Daten?',
  },
  {
    name: 'Gewählte Kategorie',
    situation: 'Ein geteilter Link soll dieselbe Liste öffnen',
    place: 'url',
    why: 'In der URL überlebt die Auswahl Link, Neuladen und Zurück-Taste.',
    hint: 'Was kommt bei der Kollegin an, wenn du ihr den Link schickst?',
  },
  {
    name: 'Menü „Mehr“ ist offen',
    situation: 'An einer einzelnen Produktkarte',
    place: 'local',
    why: 'Nur diese Karte braucht den Wert. So hat jede Karte ihren eigenen.',
    hint: 'Wie viele Komponenten interessieren sich dafür?',
  },
  {
    name: 'Hervorgehobenes Produkt',
    situation: 'Liste und Diagramm daneben zeigen es, teilen muss man es nicht',
    place: 'lift',
    why: 'Beide brauchen denselben Wert. Er gehört in ihren nächsten gemeinsamen Elternteil.',
    hint: 'Zwei Nachbarn brauchen den Wert. Wo treffen sie sich im Baum?',
  },
  {
    name: 'Helles oder dunkles Theme',
    situation: 'Viele Komponenten lesen es, selten ändert es jemand',
    place: 'context',
    why: 'Viele entfernte Leser und seltene Änderungen: Dafür passt Context.',
    hint: 'Wie viele lesen den Wert, und wie oft ändert er sich?',
  },
  {
    name: 'Warenkorb im Browser',
    situation: 'Überall sichtbar, ändert sich oft, Regeln für Mengen und Gutscheine',
    place: 'store',
    why: 'Viele Leser, häufige Änderungen, viel Logik. Im Store wählt jeder Leser nur seinen Teil.',
    hint: 'Viele lesen ihn, und er ändert sich ständig. Welcher Ort kommt damit zurecht?',
  },
  {
    name: 'Text im Suchfeld beim Tippen',
    situation: 'Gesucht wird erst nach dem Knopf „Suchen“',
    place: 'local',
    why: 'Der Entwurf gehört dem Suchfeld. Erst der abgeschickte Text kommt in die URL.',
    hint: 'Soll wirklich jeder Buchstabe im Link stehen?',
  },
];

export function EinsortierenDemo() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<Place | null>(null);
  const value = VALUES[index];
  const isRight = choice === value.place;
  const isLast = index === VALUES.length - 1;

  function show(next: number) {
    setIndex(next);
    setChoice(null);
  }

  return (
    <MiniPlayground
      title="Wohin gehört der Wert?"
      task="Tippe auf den passenden Ort. Nimm die erste Frage, die du mit Ja beantwortest."
      onReset={() => show(0)}
      result={
        choice === null ? (
          <>Lies zuerst die Situation. Sie entscheidet, nicht der Name.</>
        ) : isRight ? (
          <>
            <strong>Richtig.</strong> {value.why}
          </>
        ) : (
          <>
            <strong>Noch nicht.</strong> {value.hint}
          </>
        )
      }
    >
      <div className="rst-card rst-value" aria-live="polite">
        <p className="rst-label">
          Wert {index + 1} von {VALUES.length}
        </p>
        <p className="rst-name">{value.name}</p>
        <p>{value.situation}</p>
      </div>
      <div className="rst-places">
        <div className="rst-options" role="group" aria-label={`Ort für: ${value.name}`}>
          {PLACES.map((place) => {
            const chosen = choice === place.id;
            return (
              <button
                key={place.id}
                type="button"
                className="rst-btn"
                aria-pressed={chosen}
                data-state={chosen ? (isRight ? 'right' : 'wrong') : undefined}
                onClick={() => setChoice(place.id)}
              >
                {chosen && <span aria-hidden="true">{isRight ? '✓ ' : '✗ '}</span>}
                {place.label}
              </button>
            );
          })}
        </div>
        <button type="button" className="rst-btn rst-next" onClick={() => show(isLast ? 0 : index + 1)}>
          {isLast ? 'Von vorn' : 'Nächster Wert'} <span aria-hidden="true">→</span>
        </button>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Filter in useState oder in der URL ---------- */

const CATEGORIES = ['all', 'keyboards', 'mice'] as const;
type Category = (typeof CATEGORIES)[number];
const LABELS: Record<Category, string> = { all: 'Alle', keyboards: 'Keyboards', mice: 'Mice' };

const PRODUCTS: readonly { id: number; name: string; category: Category }[] = [
  { id: 1, name: 'Keyboard Pro', category: 'keyboards' },
  { id: 2, name: 'Keyboard Mini', category: 'keyboards' },
  { id: 3, name: 'Mouse Air', category: 'mice' },
  { id: 4, name: 'Mouse Go', category: 'mice' },
];

function readCategory(params: URLSearchParams): Category {
  const value = params.get('category');
  return CATEGORIES.find((c) => c === value) ?? 'all';
}

function withCategory(params: URLSearchParams, category: Category): URLSearchParams {
  const next = new URLSearchParams(params);
  if (category === 'all') next.delete('category');
  else next.set('category', category);
  return next;
}

const HOME = '/';
const LIST = '/products';
const searchOf = (address: string) => new URLSearchParams(address.split('?')[1] ?? '');
const addressOf = (params: URLSearchParams) => (params.size > 0 ? `${LIST}?${params}` : LIST);

type Mode = 'state' | 'url';
type RenderFilter = (category: Category, select: (next: Category) => void) => ReactNode;

interface FilterProps {
  address: string;
  onSelect: (next: Category) => void;
  children: RenderFilter;
}

/** Variante 1: Die Auswahl liegt nur im State dieser Instanz. */
function FilterInState({ onSelect, children }: FilterProps) {
  const [category, setCategory] = useState<Category>('all');
  return children(category, (next) => {
    setCategory(next);
    onSelect(next);
  });
}

/** Variante 2: Die Auswahl wird bei jedem Render aus der Adresse gelesen. */
function FilterInUrl({ address, onSelect, children }: FilterProps) {
  return children(readCategory(searchOf(address)), onSelect);
}

/** Der Browser-Tab als Modell: Verlauf, Stelle im Verlauf und wie oft geladen wurde */
interface Tab {
  entries: readonly string[];
  index: number;
  loads: number;
}
const START: Tab = { entries: [HOME, LIST], index: 1, loads: 0 };

type Step = 'start' | 'select' | 'reload' | 'share' | 'back' | 'open';

const FILTER_CODE: Record<Mode, string> = {
  state: `function ProductPage() {
  const [category, setCategory] =
    useState<Category>('all');

  return (
    <CategoryFilter
      category={category}
      onSelect={setCategory}
    />
  );
}`,
  url: `function ProductPage() {
  const [params, setParams] = useSearchParams();
  const category = readCategory(params);

  return (
    <CategoryFilter
      category={category}
      onSelect={(next) =>
        setParams(withCategory(params, next))
      }
    />
  );
}`,
};

function resultFor(step: Step, mode: Mode, address: string): ReactNode {
  const inUrl = mode === 'url';
  const isHome = address === HOME;
  const hasFilter = address.includes('?');
  switch (step) {
    case 'start':
      return <>Wähle eine Kategorie und achte auf die Adresse.</>;
    case 'select':
      if (!inUrl) return <>Die Adresse bleibt gleich. Der Browser weiß nichts von der Auswahl.</>;
      return hasFilter ? (
        <>Die Auswahl steht in der Adresse und ist ein neuer Schritt im Verlauf.</>
      ) : (
        <>„Alle“ ist der Standard. Dafür braucht die Adresse keinen Parameter.</>
      );
    case 'reload':
      if (isHome) return <>Die Startseite hat keinen Filter. Öffne wieder die Produkte.</>;
      if (!inUrl) return <>Der State ist weg. Die Liste beginnt wieder bei „Alle“.</>;
      return hasFilter ? <>Die Adresse ist geblieben, also auch der Filter.</> : <>Ohne Parameter zeigt die Seite alle Produkte.</>;
    case 'share':
      if (isHome) return <>Der Link führt nur zur Startseite. Öffne erst die Produkte.</>;
      if (!inUrl) return <>Im Link steht kein Filter. Die Kollegin sieht alle Produkte.</>;
      return hasFilter ? <>Der Filter reist im Link mit. Die Kollegin sieht dieselbe Liste.</> : <>Noch steht kein Filter im Link. Wähle erst eine Kategorie.</>;
    case 'back':
      if (!isHome) return <>Zurück führt zur vorigen Auswahl. Jede Auswahl war ein eigener Schritt.</>;
      return inUrl ? <>Im Verlauf gibt es keine frühere Auswahl mehr, nur noch die Startseite.</> : <>Zurück verlässt die Produkte. Eine frühere Auswahl kennt der Verlauf nicht.</>;
    case 'open':
      return inUrl ? <>Dieser Link hat keinen Parameter, also erscheinen alle Produkte.</> : <>Die Seite erscheint mit neuem State und beginnt bei „Alle“.</>;
  }
}

export function AdresszeileDemo() {
  const [mode, setMode] = useState<Mode>('state');
  const [run, setRun] = useState(0);
  const [tab, setTab] = useState(START);
  const [step, setStep] = useState<Step>('start');
  const [shared, setShared] = useState<string | null>(null);
  const address = tab.entries[tab.index];
  const isHome = address === HOME;
  const Filter = mode === 'url' ? FilterInUrl : FilterInState;

  function restart(next: Mode) {
    setMode(next);
    setRun(run + 1);
    setTab(START);
    setStep('start');
    setShared(null);
  }
  function act(next: Step, change?: Partial<Tab>) {
    if (change) setTab({ ...tab, ...change });
    setStep(next);
    setShared(next === 'share' ? address : null);
  }
  /** Wie pushState: Schritte nach der aktuellen Stelle fallen weg. */
  function push(next: Step, target: string) {
    const entries = [...tab.entries.slice(0, tab.index + 1), target];
    act(next, { entries, index: entries.length - 1 });
  }
  function handleSelect(next: Category) {
    const target = addressOf(withCategory(searchOf(address), next));
    if (mode === 'state') act('select');
    else if (target !== address) push('select', target);
  }

  return (
    <MiniPlayground
      title="Filter: State oder URL?"
      task="Nachgestellter Browser. Wähle „Mice“ und probiere dann die drei Knöpfe."
      onReset={() => restart('state')}
      controls={
        <Segmented
          label="Die Auswahl liegt in"
          value={mode}
          onChange={restart}
          options={[
            { value: 'state', label: 'useState' },
            { value: 'url', label: 'URL' },
          ]}
        />
      }
      result={resultFor(step, mode, address)}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FILTER_CODE[mode]} label="Gekürzter Code der Produktseite" /> }]}
    >
      <div className="rst-card rst-browser">
        <p className="rst-address">
          <span className="sr-only">Adresse: </span>
          {address}
        </p>
        {isHome ? (
          <div className="rst-page">
            <p className="rst-name">Startseite</p>
            <button type="button" className="rst-btn" onClick={() => push('open', LIST)}>
              Produkte öffnen
            </button>
          </div>
        ) : (
          <Filter key={`${run}-${tab.loads}`} address={address} onSelect={handleSelect}>
            {(category, select) => (
              <div className="rst-page">
                <div className="rst-chips" role="group" aria-label="Kategorie">
                  {CATEGORIES.map((c) => (
                    <button key={c} type="button" className="rst-btn" aria-pressed={c === category} onClick={() => select(c)}>
                      {LABELS[c]}
                    </button>
                  ))}
                </div>
                <ul className="rst-list">
                  {PRODUCTS.filter((p) => category === 'all' || p.category === category).map((p) => (
                    <li key={p.id}>{p.name}</li>
                  ))}
                </ul>
              </div>
            )}
          </Filter>
        )}
      </div>
      <div className="rst-actions">
        <button type="button" className="rst-btn" onClick={() => act('reload', { loads: tab.loads + 1 })}>
          Neu laden
        </button>
        <button type="button" className="rst-btn" onClick={() => act('share')}>
          Link teilen
        </button>
        <button
          type="button"
          className="rst-btn"
          aria-disabled={tab.index === 0}
          onClick={() => {
            if (tab.index > 0) act('back', { index: tab.index - 1 });
          }}
        >
          Zurück
        </button>
      </div>
      <p className="rst-friend">
        Kollegin sieht:{' '}
        {shared === null ? (
          'noch keinen Link'
        ) : shared === HOME ? (
          <strong>Startseite</strong>
        ) : (
          // Eigene Instanz derselben Logik: Sie bekommt nur die geteilte Adresse.
          <Filter address={shared} onSelect={() => {}}>
            {(category) => <strong>{category === 'all' ? 'Alle Produkte' : `Nur ${LABELS[category]}`}</strong>}
          </Filter>
        )}
      </p>
    </MiniPlayground>
  );
}
