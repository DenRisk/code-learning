'use client';

import { Suspense, use, useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-suspense-use.css';

// Drei kleine Demos zur Lektion „Suspense und use“. Suspense, use und startTransition sind echt.
// Nur die Antworten sind nachgestellt: Ein Timer erfüllt das Promise, es gibt keine Requests.

/** Ein Ladevorgang: merkt sich jedes Promise unter seinem Namen und räumt seine Timer auf. */
interface Run {
  id: number;
  startedAt: number;
  get: (name: string, ms: number) => Promise<number>;
  stop: () => void;
}

function createRun(id: number, onStart?: (name: string, at: number) => void): Run {
  const startedAt = performance.now();
  const cache = new Map<string, Promise<number>>();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    id,
    startedAt,
    get(name, ms) {
      const known = cache.get(name);
      if (known) return known;
      const at = performance.now() - startedAt;
      // get läuft auch beim Rendern. Die Anzeige erfährt den Start deshalb erst danach.
      timers.add(setTimeout(() => onStart?.(name, at)));
      const promise = new Promise<number>((resolve) => {
        timers.add(setTimeout(() => resolve(ms), ms));
      });
      cache.set(name, promise);
      return promise;
    },
    stop() {
      timers.forEach(clearTimeout);
      timers.clear();
    },
  };
}

/** Stoppt den alten Lauf, sobald ein neuer beginnt oder die Demo verschwindet */
function useStopOldRun(run: Run | null) {
  useEffect(() => () => run?.stop(), [run]);
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

function Loading({ children, rows = 1 }: { children: ReactNode; rows?: 1 | 2 | 3 }) {
  return (
    <p className="rsu-loading" data-rows={rows}>
      {children}
    </p>
  );
}

function Row({ label, children, onShown }: { label: string; children: ReactNode; onShown: () => void }) {
  const report = useRef(onShown);
  useEffect(() => report.current(), []);
  return (
    <div className="rsu-row">
      <strong>{label}</strong>
      <span>{children}</span>
    </div>
  );
}

/* ---------- 1. Eine große oder drei kleine Grenzen ---------- */

type Split = 'one' | 'three';
const SPLIT_OPTIONS = [
  { value: 'one' as const, label: 'Eine große' },
  { value: 'three' as const, label: 'Drei kleine' },
];

const PARTS = [
  { name: 'product', label: 'Keyboard', text: '49,99 €', loading: 'Produkt lädt …', ms: 400 },
  { name: 'stock', label: 'Lager', text: '12 Stück', loading: 'Lager lädt …', ms: 900 },
  { name: 'reviews', label: 'Bewertungen', text: '4,6 von 5', loading: 'Bewertungen laden …', ms: 1500 },
];
type Part = (typeof PARTS)[number];

function PartRow({ part, run, onShown }: { part: Part; run: Run; onShown: (name: string) => void }) {
  use(run.get(part.name, part.ms));
  return (
    <Row label={part.label} onShown={() => onShown(part.name)}>
      {part.text}
    </Row>
  );
}

const SPLIT_CODE: Record<Split, string> = {
  one: `<Suspense fallback={<PageSkeleton />}>
  <Product />
  <Stock />
  <Reviews />
</Suspense>`,
  three: `<Suspense fallback={<ProductSkeleton />}>
  <Product />
</Suspense>
<Suspense fallback={<StockSkeleton />}>
  <Stock />
</Suspense>
<Suspense fallback={<ReviewsSkeleton />}>
  <Reviews />
</Suspense>`,
};

export function GrenzenDemo() {
  const [split, setSplit] = useState<Split>('one');
  const [run, setRun] = useState<Run | null>(null);
  const [shown, setShown] = useState<Record<string, number>>({});
  useStopOldRun(run);

  const start = (next: Split) => {
    const fresh = createRun((run?.id ?? 0) + 1);
    // Alle drei Promises starten sofort, unabhängig von den Grenzen
    PARTS.forEach((p) => void fresh.get(p.name, p.ms));
    setSplit(next);
    setShown({});
    setRun(fresh);
  };
  const reset = () => {
    setSplit('one');
    setShown({});
    setRun(null);
  };

  const row = (part: Part, current: Run) => (
    <PartRow
      key={part.name}
      part={part}
      run={current}
      onShown={(name) => {
        const at = performance.now() - current.startedAt;
        setShown((s) => (name in s ? s : { ...s, [name]: at }));
      }}
    />
  );
  const times = Object.values(shown);
  const done = times.length === PARTS.length;

  return (
    <MiniPlayground
      title="Eine oder drei Grenzen"
      task="Lade beide Varianten. Die Antworten sind nachgestellt."
      onReset={reset}
      controls={<Segmented label="Suspense-Grenzen" value={split} options={SPLIT_OPTIONS} onChange={start} />}
      result={
        split === 'one'
          ? 'Alles erscheint gemeinsam, sobald der langsamste fertig ist.'
          : 'Jeder Bereich erscheint, sobald seine Daten da sind.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SPLIT_CODE[split]} /> }]}
    >
      <div className="rsu-page">
        {run === null && <Loading rows={3}>Noch nichts geladen</Loading>}
        {run !== null && split === 'one' && (
          <Suspense key={`one-${run.id}`} fallback={<Loading rows={3}>Seite lädt …</Loading>}>
            {PARTS.map((p) => row(p, run))}
          </Suspense>
        )}
        {run !== null &&
          split === 'three' &&
          PARTS.map((p) => (
            <Suspense key={`${p.name}-${run.id}`} fallback={<Loading>{p.loading}</Loading>}>
              {row(p, run)}
            </Suspense>
          ))}
      </div>
      <Facts
        items={[
          { label: 'Erster Inhalt nach', value: times.length ? seconds(Math.min(...times)) : '…' },
          { label: 'Alles da nach', value: done ? seconds(Math.max(...times)) : '…' },
        ]}
      />
      <button type="button" className="rsu-btn" onClick={() => start(split)}>
        {run ? 'Neu laden' : 'Seite laden'}
      </button>
    </MiniPlayground>
  );
}

/* ---------- 2. Wasserfall ---------- */

type Begin = 'render' | 'early';
const BEGIN_OPTIONS = [
  { value: 'render' as const, label: 'Beim Rendern' },
  { value: 'early' as const, label: 'Alle im Klick' },
];
const ANSWER_MS = 600;
/** Breite der Zeitleiste */
const SCALE_MS = 1300;

function Reviews({ run, onShown }: { run: Run; onShown: () => void }) {
  use(run.get('reviews', ANSWER_MS));
  return (
    <Row label="Bewertungen" onShown={onShown}>
      4,6 von 5
    </Row>
  );
}

function Product({ run, onShown }: { run: Run; onShown: () => void }) {
  use(run.get('product', ANSWER_MS));
  return (
    <>
      <Row label="Keyboard" onShown={() => {}}>
        49,99 €
      </Row>
      <Reviews run={run} onShown={onShown} />
    </>
  );
}

const BARS = [
  { name: 'product', label: 'Produkt' },
  { name: 'reviews', label: 'Bewertungen' },
];

const BEGIN_CODE: Record<Begin, string> = {
  render: `function handleClick() {
  setId(1); // startet noch keinen Request
}

function Product({ id }) {
  // Request 1 startet hier und hält Product an
  const product = use(getProduct(id));
  return <><h2>{product.name}</h2><Reviews id={id} /></>;
}

function Reviews({ id }) {
  // Request 2 startet erst danach
  const reviews = use(getReviews(id));
  // …
}`,
  early: `function handleClick() {
  getProduct(1); // beide starten sofort,
  getReviews(1); // der Cache merkt sich die Promises
  setId(1);
}

// Product und Reviews bleiben gleich`,
};

export function WasserfallDemo() {
  const [begin, setBegin] = useState<Begin>('render');
  const [run, setRun] = useState<Run | null>(null);
  const [starts, setStarts] = useState<Record<string, number>>({});
  const [doneAt, setDoneAt] = useState<number | null>(null);
  useStopOldRun(run);

  const start = (next: Begin) => {
    const fresh = createRun((run?.id ?? 0) + 1, (name, at) => setStarts((s) => ({ ...s, [name]: at })));
    if (next === 'early') BARS.forEach((b) => void fresh.get(b.name, ANSWER_MS));
    setBegin(next);
    setStarts({});
    setDoneAt(null);
    setRun(fresh);
  };
  const reset = () => {
    setBegin('render');
    setStarts({});
    setDoneAt(null);
    setRun(null);
  };

  return (
    <MiniPlayground
      title="Wasserfall oder parallel"
      task="Wann startet der zweite Request? Die Antworten sind nachgestellt."
      onReset={reset}
      controls={<Segmented label="Requests starten" value={begin} options={BEGIN_OPTIONS} onChange={start} />}
      result={
        begin === 'render'
          ? 'Der zweite Request startet erst, wenn das Produkt da ist.'
          : 'Beide Requests laufen gleichzeitig.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={BEGIN_CODE[begin]} /> }]}
    >
      <div className="rsu-page rsu-page--two">
        {run === null ? (
          <Loading rows={2}>Noch nichts geladen</Loading>
        ) : (
          <Suspense key={run.id} fallback={<Loading rows={2}>Produktseite lädt …</Loading>}>
            <Product run={run} onShown={() => setDoneAt((t) => t ?? performance.now() - run.startedAt)} />
          </Suspense>
        )}
      </div>
      <dl className="rsu-lanes">
        {BARS.map((b) => {
          const at = starts[b.name];
          return (
            <div key={b.name} className="rsu-lane">
              <dt>{b.label}</dt>
              <dd>
                {at === undefined ? (
                  <span className="rsu-wait">noch nicht gestartet</span>
                ) : (
                  <>
                    <span className="rsu-track">
                      <span
                        className="rsu-bar"
                        style={{ left: `${Math.min(at / SCALE_MS, 0.5) * 100}%`, width: `${(ANSWER_MS / SCALE_MS) * 100}%` }}
                      />
                    </span>
                    <span className="sr-only">Start nach {seconds(at)}</span>
                  </>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <Facts items={[{ label: 'Seite fertig nach', value: doneAt === null ? '…' : seconds(doneAt) }]} />
      <button type="button" className="rsu-btn" onClick={() => start(begin)}>
        {run ? 'Neu laden' : 'Seite laden'}
      </button>
    </MiniPlayground>
  );
}

/* ---------- 3. Wechsel mit und ohne startTransition ---------- */

interface Item {
  name: string;
  price: string;
  stock: string;
}
const ITEMS: Item[] = [
  { name: 'Keyboard', price: '49,99 €', stock: '12 Stück' },
  { name: 'Mouse', price: '19,99 €', stock: 'ausverkauft' },
  { name: 'Monitor', price: '199,00 €', stock: '3 Stück' },
];
const DETAILS_MS = 900;

type Switch = 'plain' | 'transition';
const SWITCH_OPTIONS = [
  { value: 'plain' as const, label: 'Ohne' },
  { value: 'transition' as const, label: 'Mit' },
];

/** Das erste Produkt ist schon da. use darf in einer Bedingung stehen, also liest es nur echte Promises. */
function Details({ source }: { source: Item | Promise<Item> }) {
  const item = source instanceof Promise ? use(source) : source;
  return (
    <div className="rsu-details">
      <strong>{item.name}</strong>
      <span>Preis: {item.price}</span>
      <span>Lager: {item.stock}</span>
    </div>
  );
}

const SWITCH_CODE: Record<Switch, string> = {
  plain: `function handleNext() {
  setDetails(loadDetails(nextId));
}

<Suspense fallback={<Skeleton />}>
  <Details detailsPromise={details} />
</Suspense>`,
  transition: `const [isPending, startTransition] = useTransition();

function handleNext() {
  startTransition(() => {
    setDetails(loadDetails(nextId));
  });
}

{isPending && <p>Lädt …</p>}
<Suspense fallback={<Skeleton />}>
  <Details detailsPromise={details} />
</Suspense>`,
};

export function WechselDemo() {
  const [mode, setMode] = useState<Switch>('plain');
  const [wanted, setWanted] = useState(0);
  const [source, setSource] = useState<Item | Promise<Item>>(ITEMS[0]!);
  const [isPending, startTransition] = useTransition();
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const open = timers.current;
    return () => open.forEach(clearTimeout);
  }, []);

  const next = (wanted + 1) % ITEMS.length;

  const handleNext = () => {
    const promise = new Promise<Item>((resolve) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        resolve(ITEMS[next]!);
      }, DETAILS_MS);
      timers.current.add(timer);
    });
    setWanted(next);
    if (mode === 'transition') startTransition(() => setSource(promise));
    else setSource(promise);
  };
  const reset = () => {
    setMode('plain');
    setWanted(0);
    setSource(ITEMS[0]!);
  };

  return (
    <MiniPlayground
      title="Wechsel mit startTransition"
      task="Wechsle das Produkt und achte auf das alte. Die Antwort ist nachgestellt."
      onReset={reset}
      controls={<Segmented label="startTransition" value={mode} options={SWITCH_OPTIONS} onChange={setMode} />}
      result={
        mode === 'plain'
          ? 'Der Fallback ersetzt das alte Produkt, bis das neue da ist.'
          : 'Das alte Produkt bleibt stehen, bis das neue fertig ist.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SWITCH_CODE[mode]} /> }]}
    >
      <div className="rsu-page rsu-page--details">
        <Suspense fallback={<Loading rows={2}>Fallback: Produkt lädt …</Loading>}>
          <Details source={source} />
        </Suspense>
      </div>
      <Facts items={[{ label: <code>isPending</code>, value: isPending ? `true, ${ITEMS[wanted]!.name} lädt` : 'false' }]} />
      <button type="button" className="rsu-btn" onClick={handleNext}>
        {ITEMS[next]!.name} zeigen
      </button>
    </MiniPlayground>
  );
}
