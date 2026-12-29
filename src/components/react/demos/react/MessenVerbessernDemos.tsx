'use client';

import { Suspense, lazy, memo, useLayoutEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react';
import { flushSync } from 'react-dom';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-messen-verbessern.css';

// Drei kleine Demos zur Lektion „Messen und verbessern“.
// Alle Zeiten misst performance.now() live im Browser. <Profiler> meldet im normalen Produktions-Build nichts.

const formatMs = (ms: number) =>
  ms < 0.1 ? '< 0,1 ms' : `${ms.toLocaleString('de-DE', { maximumFractionDigits: ms < 10 ? 1 : 0 })} ms`;

/* ---------- 1. Welche Komponente ist langsam? ---------- */

type Part = 'ProductPage' | 'Reviews' | 'SimilarItems';
type Times = Map<Part, number>;
type Fix = 'none' | 'Reviews' | 'SimilarItems';
interface Run {
  total: number;
  times: { part: Part; ms: number | null }[];
}

const WORDS = ['quiet', 'compact', 'wireless', 'solid', 'fast', 'light', 'loud', 'cheap'];
const REVIEWS = Array.from({ length: 4000 }, (_, i) => ({
  stars: 3 + (i % 3),
  text: `${WORDS[i % 8]} ${WORDS[(i * 3 + 1) % 8]} ${WORDS[(i * 5 + 2) % 8]} keyboard`,
}));
const PRODUCTS = Array.from({ length: 700 }, (_, i) => ({
  name: ['Mouse', 'Headset', 'Desk Mat', 'Webcam', 'Monitor'][i % 5],
  tags: [WORDS[i % 8], WORDS[(i * 3 + 1) % 8], WORDS[(i * 7 + 5) % 8]],
}));

// Jede Komponente notiert die Dauer ihres eigenen Funktionsaufrufs. Beim Rendern in ein fremdes Objekt
// zu schreiben ist nur für diese Anzeige in Ordnung. Unter StrictMode zählt der letzte Aufruf.
function Reviews({ times }: { times: Times }) {
  const start = performance.now();
  const counts = new Map<string, number>();
  let stars = 0;
  for (const review of REVIEWS) {
    stars += review.stars;
    for (const word of review.text.toLowerCase().split(' ')) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const average = (stars / REVIEWS.length).toLocaleString('de-DE', { minimumFractionDigits: 1 });
  times.set('Reviews', performance.now() - start);
  return (
    <p>
      {average} Sterne aus {REVIEWS.length.toLocaleString('de-DE')} Bewertungen
    </p>
  );
}

// Vergleicht bewusst jedes Produkt mit jedem anderen: viel Arbeit bei jedem Render
function SimilarItems({ times }: { times: Times }) {
  const start = performance.now();
  const best = new Map<string, number>();
  for (const a of PRODUCTS) {
    let score = 0;
    for (const b of PRODUCTS) if (a !== b) score += a.tags.filter((tag) => b.tags.includes(tag)).length;
    best.set(a.name, Math.max(best.get(a.name) ?? 0, score));
  }
  const names = [...best].sort((a, b) => b[1] - a[1]).slice(0, 3);
  times.set('SimilarItems', performance.now() - start);
  return <p>Ähnlich: {names.map(([name]) => name).join(', ')}</p>;
}

const MemoReviews = memo(Reviews);
const MemoSimilarItems = memo(SimilarItems);

interface PageProps {
  fix: Fix;
  onMeasure: (run: Run) => void;
}

// memo hält die Anzeige außen herum fern: Nur der Klick auf +1 rendert die Seite neu.
const ProductPage = memo(function ProductPage({ fix, onMeasure }: PageProps) {
  const start = performance.now();
  const [times] = useState<Times>(() => new Map());
  const [quantity, setQuantity] = useState(1);
  const ReviewsPart = fix === 'Reviews' ? MemoReviews : Reviews;
  const SimilarPart = fix === 'SimilarItems' ? MemoSimilarItems : SimilarItems;

  function handleAdd() {
    times.clear();
    const clicked = performance.now();
    // flushSync: React rendert und ändert den DOM sofort, damit sich die Dauer messen lässt
    flushSync(() => setQuantity(quantity + 1));
    const total = performance.now() - clicked;
    const parts: Part[] = ['ProductPage', 'Reviews', 'SimilarItems'];
    const rows = parts.map((part) => ({ part, ms: times.get(part) ?? null }));
    onMeasure({ total, times: rows.sort((a, b) => (b.ms ?? -1) - (a.ms ?? -1)) });
  }

  const page = (
    <div className="rmv-page">
      <div className="rmv-buy">
        <p>
          <strong>Keyboard</strong>, Menge: <output>{quantity}</output>
        </p>
        <button type="button" className="rmv-btn" onClick={handleAdd}>
          +1 und messen
        </button>
      </div>
      <ReviewsPart times={times} />
      <SimilarPart times={times} />
    </div>
  );
  times.set('ProductPage', performance.now() - start);
  return page;
});

const PAGE_CODE = `function ProductPage() {
  const [quantity, setQuantity] = useState(1);
  return (
    <>
      <button onClick={() => setQuantity(quantity + 1)}>
        +1
      </button>
      <Reviews />
      <SimilarItems />
    </>
  );
}

// „memo um SimilarItems“:
const MemoSimilarItems = memo(SimilarItems);`;

const NO_TOTALS: Record<Fix, number | null> = { none: null, Reviews: null, SimilarItems: null };

export function LangsameKomponenteDemo() {
  const [round, setRound] = useState(0);
  const [fix, setFix] = useState<Fix>('none');
  const [run, setRun] = useState<Run | null>(null);
  const [totals, setTotals] = useState(NO_TOTALS);
  // Stabil je Variante, damit memo um ProductPage greift
  const [handlers] = useState(() => {
    const create = (key: Fix) => (next: Run) => {
      setRun(next);
      setTotals((prev) => ({ ...prev, [key]: next.total }));
    };
    return { none: create('none'), Reviews: create('Reviews'), SimilarItems: create('SimilarItems') };
  });
  const max = Math.max(0.1, ...(run?.times.map((t) => t.ms ?? 0) ?? []));
  const slowest = run?.times[0];

  return (
    <MiniPlayground
      title="Was bremst den Klick?"
      task="Miss den Klick, setze memo, miss erneut."
      onReset={() => {
        setRound(round + 1);
        setFix('none');
        setRun(null);
        setTotals(NO_TOTALS);
      }}
      controls={
        <Segmented
          label="memo um"
          value={fix}
          onChange={(next) => {
            setFix(next);
            setRun(null);
          }}
          options={[
            { value: 'none', label: 'nichts' },
            { value: 'Reviews', label: 'Reviews' },
            { value: 'SimilarItems', label: 'SimilarItems' },
          ]}
        />
      }
      result={
        !run || !slowest ? (
          <>Noch keine Messung für diese Variante. Tippe auf „+1 und messen“.</>
        ) : fix === 'SimilarItems' ? (
          <>
            <code>SimilarItems</code> rendert beim Klick nicht mehr mit. Vergleiche die Zeiten.
          </>
        ) : fix === 'Reviews' ? (
          <>
            <code>Reviews</code> rendert nicht mehr mit. Am längsten braucht weiter <code>{slowest.part}</code>.
          </>
        ) : (
          <>
            Am längsten braucht <code>{slowest.part}</code>, obwohl sich nur die Menge geändert hat.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PAGE_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <ProductPage key={round} fix={fix} onMeasure={handlers[fix]} />
      <div className="rmv-ranked">
        <p className="rmv-caption">Eigene Dauer (Modell von „Ranked“)</p>
        <ul>
          {(run?.times ?? [{ part: 'ProductPage' }, { part: 'Reviews' }, { part: 'SimilarItems' }]).map((t) => {
            const ms = 'ms' in t ? t.ms : undefined;
            return (
              <li key={t.part}>
                <code>{t.part}</code>
                <span className="rmv-bar" aria-hidden="true">
                  <span style={{ width: ms ? `${Math.max(2, (ms / max) * 100)}%` : 0 }} />
                </span>
                <span>{ms === undefined ? '–' : ms === null ? 'kein Render' : formatMs(ms)}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <Facts
        items={[
          { label: 'Klick ohne memo', value: totals.none === null ? '–' : formatMs(totals.none) },
          { label: 'memo um Reviews', value: totals.Reviews === null ? '–' : formatMs(totals.Reviews) },
          { label: 'memo um SimilarItems', value: totals.SimilarItems === null ? '–' : formatMs(totals.SimilarItems) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Lange Liste: alles oder nur der Ausschnitt ---------- */

const COUNT = 2000;
const ROW = 36;
const VIEW = 180;
const OVERSCAN = 3;
const ORDERS = Array.from({ length: COUNT }, (_, i) => ({ id: i + 1, total: 1999 + ((i * 731) % 9000) }));

type ListMode = 'all' | 'window';
interface Build {
  ms: number;
  nodes: number;
}

const LIST_CODE = `const first = Math.floor(scrollTop / ROW);
const last = Math.ceil((scrollTop + VIEW) / ROW);
const start = Math.max(0, first - OVERSCAN);
const visible = orders.slice(start, last + OVERSCAN);

<div onScroll={(e) =>
  setScrollTop(e.currentTarget.scrollTop)}>
  <ul style={{ height: orders.length * ROW }}>
    {visible.map((order, i) => (
      <li key={order.id}
          style={{ top: (start + i) * ROW }}>
        Bestellung {order.id}
      </li>
    ))}
  </ul>
</div>`;

export function LangeListeDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ListMode>('window');
  const [empty, setEmpty] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [builds, setBuilds] = useState<Record<ListMode, Build | null>>({ all: null, window: null });

  const start = mode === 'all' ? 0 : Math.max(0, Math.floor(scrollTop / ROW) - OVERSCAN);
  const end = mode === 'all' ? COUNT : Math.min(COUNT, Math.ceil((scrollTop + VIEW) / ROW) + OVERSCAN);
  const rows = empty ? [] : ORDERS.slice(start, end);

  function handleMode(next: ListMode) {
    const box = scroller.current;
    if (!box) return;
    // Erst leeren, damit das Entfernen der alten Zeilen nicht mitgemessen wird
    flushSync(() => {
      setMode(next);
      setEmpty(true);
      setScrollTop(0);
    });
    box.scrollTop = 0;
    const begin = performance.now();
    flushSync(() => setEmpty(false));
    box.querySelector('li')?.getBoundingClientRect(); // erzwingt das Layout, damit es mitzählt
    const ms = performance.now() - begin;
    const nodes = box.querySelectorAll('li, li *').length;
    setBuilds((prev) => ({ ...prev, [next]: { ms, nodes } }));
  }

  const show = (b: Build | null) => (b ? `${b.nodes.toLocaleString('de-DE')} Elemente, ${formatMs(b.ms)}` : '–');
  return (
    <MiniPlayground
      title="2.000 Bestellungen"
      task="Wechsle zu „Alle Zeilen“ und wieder zurück. Scrolle danach in der Liste."
      onReset={() => {
        setMode('window');
        setScrollTop(0);
        if (scroller.current) scroller.current.scrollTop = 0;
        setBuilds({ all: null, window: null });
      }}
      controls={
        <Segmented
          label="Im DOM"
          value={mode}
          onChange={handleMode}
          options={[
            { value: 'window', label: 'Nur Ausschnitt' },
            { value: 'all', label: 'Alle Zeilen' },
          ]}
        />
      }
      result={
        builds.all && builds.window ? (
          <>Beide Listen sehen gleich aus. Beim Ausschnitt legt React viel weniger Elemente an.</>
        ) : (
          <>Gemessen wird beim Wechsel: Rendern, DOM-Änderung und Layout.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LIST_CODE} label="Gekürzter Code für den Ausschnitt" /> }]}
    >
      <p className="rmv-caption">
        Gerade im DOM: Zeile {(start + 1).toLocaleString('de-DE')} bis {end.toLocaleString('de-DE')}
      </p>
      <div
        ref={scroller}
        className="rmv-scroll"
        style={{ height: VIEW }}
        tabIndex={0}
        role="region"
        aria-label="Liste der Bestellungen, scrollbar"
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        <ul className="rmv-list" style={{ height: COUNT * ROW }}>
          {rows.map((order, i) => (
            <li key={order.id} aria-setsize={COUNT} aria-posinset={order.id} style={{ top: (start + i) * ROW, height: ROW }}>
              <span>Bestellung {order.id}</span>
              <span>{(order.total / 100).toLocaleString('de-DE', { minimumFractionDigits: 2 })} €</span>
            </li>
          ))}
        </ul>
      </div>
      <Facts
        items={[
          { label: 'Alle Zeilen', value: show(builds.all) },
          { label: 'Nur Ausschnitt', value: show(builds.window) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. lazy: Code erst beim Öffnen laden ---------- */

type SpecsProps = { onShown: () => void };

function TechSpecs({ onShown }: SpecsProps) {
  useLayoutEffect(() => {
    onShown();
  }, [onShown]);
  return (
    <dl className="rmv-specs">
      <div>
        <dt>Tasten</dt>
        <dd>87</dd>
      </div>
      <div>
        <dt>Gewicht</dt>
        <dd>740 g</dd>
      </div>
      <div>
        <dt>Anschluss</dt>
        <dd>USB-C</dd>
      </div>
    </dl>
  );
}

// Nachgestellt: Ein Timer ersetzt den Download, den sonst import() auslöst.
// lazy ist echt. Jeder Durchlauf der Demo braucht eine frische lazy-Komponente, deshalb entsteht sie hier.
function createLazySpecs(onRequest: () => void): LazyExoticComponent<ComponentType<SpecsProps>> {
  return lazy(() => {
    setTimeout(onRequest, 0); // load läuft beim Rendern, dort darf kein State gesetzt werden
    return new Promise<{ default: ComponentType<SpecsProps> }>((resolve) => {
      setTimeout(() => resolve({ default: TechSpecs }), 1200);
    });
  });
}

const LAZY_CODE = `// außerhalb jeder Komponente
const TechSpecs = lazy(() => import('./TechSpecs'));

function ProductDetails() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(!open)}>
        Technische Daten
      </button>
      {open && (
        <Suspense fallback={<p>Lädt …</p>}>
          <TechSpecs />
        </Suspense>
      )}
    </>
  );
}`;

function LazyDetails({ onReset }: { onReset: () => void }) {
  const [requests, setRequests] = useState(0);
  const [LazySpecs] = useState(() => createLazySpecs(() => setRequests((n) => n + 1)));
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);
  const [wait, setWait] = useState<number | null>(null);
  const clickedAt = useRef(0);
  const [handleShown] = useState(() => () => setWait(performance.now() - clickedAt.current));

  function handleToggle() {
    if (!open) {
      clickedAt.current = performance.now();
      setWait(null);
      setOpened(opened + 1);
    }
    setOpen(!open);
  }

  return (
    <MiniPlayground
      title="Code bei Bedarf laden"
      task="Öffne die technischen Daten, schließe sie und öffne sie noch einmal."
      onReset={onReset}
      result={
        opened === 0 ? (
          <>Der Code der Tabelle ist noch nicht geladen. Die Seite braucht ihn auch nicht.</>
        ) : opened === 1 ? (
          <>Beim ersten Öffnen fordert React den Code an. Bis er da ist, steht der Fallback an seiner Stelle.</>
        ) : (
          <>Der Code war schon da. React fordert ihn kein zweites Mal an.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LAZY_CODE} label="Code mit echtem import()" /> }]}
    >
      <button type="button" className="rmv-btn" aria-expanded={open} onClick={handleToggle}>
        Technische Daten {open ? 'schließen' : 'öffnen'}
      </button>
      <div className="rmv-slot">
        {open ? (
          <Suspense fallback={<p className="rmv-loading">Lädt …</p>}>
            <LazySpecs onShown={handleShown} />
          </Suspense>
        ) : (
          <p className="rmv-loading">Zugeklappt</p>
        )}
      </div>
      <Facts
        items={[
          { label: 'Code angefordert', value: `${requests}-mal` },
          { label: 'Wartezeit beim letzten Öffnen', value: wait === null ? '–' : formatMs(wait) },
        ]}
      />
      <p className="rmv-caption">Nachgestellt: Ein Timer ersetzt den Download.</p>
    </MiniPlayground>
  );
}

export function LazyDemo() {
  const [round, setRound] = useState(0);
  return <LazyDetails key={round} onReset={() => setRound(round + 1)} />;
}
