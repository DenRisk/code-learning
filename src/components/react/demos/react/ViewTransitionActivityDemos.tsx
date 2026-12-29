'use client';

import { Activity, ViewTransition, startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-view-transition-activity.css';

// Drei kleine Demos zur Lektion „ViewTransition und Activity“. Activity, ViewTransition und startTransition sind echt.
// Nur die Chat-Verbindung ist nachgestellt: Der Effect meldet Aufbau und Abbau, es gibt keinen Server.
// Alle Animationen haben default="none" und eine eigene Klasse, damit nur die Demo selbst animiert.

/* ---------- 1. Tabs: bedingt, CSS oder Activity ---------- */

type HideMode = 'if' | 'css' | 'activity';
type Tab = 'chat' | 'product';

const HIDE_OPTIONS = [
  { value: 'if' as const, label: 'Bedingt' },
  { value: 'css' as const, label: 'CSS' },
  { value: 'activity' as const, label: 'Activity' },
];

interface ConnectionEvent {
  run: number;
  open: boolean;
}

function Chat({ run, onConnection }: { run: number; onConnection: (event: ConnectionEvent) => void }) {
  const [draft, setDraft] = useState('');
  useEffect(() => {
    onConnection({ run, open: true });
    return () => onConnection({ run, open: false });
  }, [run, onConnection]);
  return (
    <div className="rva-pane">
      <label>
        Deine Frage
        <input value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" />
      </label>
    </div>
  );
}

const HIDE_CODE: Record<HideMode, string> = {
  if: `{tab === 'chat' && <Chat />}
{tab === 'product' && <Product />}`,
  css: `<div className={tab === 'chat' ? '' : 'hidden'}>
  <Chat />
</div>
{tab === 'product' && <Product />}`,
  activity: `<Activity
  mode={tab === 'chat' ? 'visible' : 'hidden'}
>
  <Chat />
</Activity>
{tab === 'product' && <Product />}`,
};

const HIDE_AWAY: Record<HideMode, ReactNode> = {
  if: <>React hat den Chat entfernt. Die Verbindung ist zu, aber der Text ist verloren.</>,
  css: <>Der Text bleibt erhalten. Die Verbindung läuft aber weiter, obwohl niemand den Chat sieht.</>,
  activity: <>Der Text bleibt erhalten, und React hat den Effect abgebaut: Die Verbindung ist zu.</>,
};
const HIDE_BACK: Record<HideMode, ReactNode> = {
  if: <>Der Chat beginnt neu, das Feld ist leer.</>,
  css: <>Der Text ist noch da. Die Verbindung war nie getrennt.</>,
  activity: <>Der Text ist noch da, und der Effect hat die Verbindung neu aufgebaut.</>,
};

export function TabsDemo() {
  const [mode, setMode] = useState<HideMode>('if');
  const [tab, setTab] = useState<Tab>('chat');
  const [visited, setVisited] = useState(false);
  const [run, setRun] = useState(1);
  const [events, setEvents] = useState<ConnectionEvent[]>([]);
  const onConnection = useCallback((event: ConnectionEvent) => setEvents((list) => [...list, event].slice(-40)), []);

  const start = (next: HideMode) => {
    setMode(next);
    setTab('chat');
    setVisited(false);
    setRun(run + 1);
  };
  const show = (next: Tab) => {
    setTab(next);
    if (next === 'product') setVisited(true);
  };

  const current = events.filter((e) => e.run === run);
  const open = current.at(-1)?.open ?? false;
  const inChat = tab === 'chat';
  const chat = <Chat key={run} run={run} onConnection={onConnection} />;

  return (
    <MiniPlayground
      title="Den Chat verstecken"
      task="Schreib etwas ins Feld. Wechsle zu „Produkt“ und zurück."
      onReset={() => start('if')}
      controls={<Segmented label="Verstecken mit" value={mode} options={HIDE_OPTIONS} onChange={start} />}
      result={!inChat ? HIDE_AWAY[mode] : visited ? HIDE_BACK[mode] : <>Der Chat ist offen und verbunden.</>}
      details={[
        {
          label: 'Protokoll',
          content: (
            <ol className="rva-log">
              {current.map((e, i) => (
                <li key={i}>{e.open ? 'Effect: Verbindung aufgebaut' : 'Cleanup: Verbindung getrennt'}</li>
              ))}
            </ol>
          ),
        },
        { label: 'Code', content: <MiniCode lang="text" code={HIDE_CODE[mode]} label="TSX" /> },
      ]}
    >
      <div className="rva-page">
        <div className="rva-tabs" role="group" aria-label="Ansicht">
          <button type="button" className="rva-tab" aria-pressed={inChat} onClick={() => show('chat')}>
            Chat
          </button>
          <button type="button" className="rva-tab" aria-pressed={!inChat} onClick={() => show('product')}>
            Produkt
          </button>
        </div>
        {mode === 'if' && inChat && chat}
        {mode === 'css' && <div className={inChat ? undefined : 'rva-css-hidden'}>{chat}</div>}
        {mode === 'activity' && <Activity mode={inChat ? 'visible' : 'hidden'}>{chat}</Activity>}
        {!inChat && (
          <div className="rva-pane">
            <p>
              <strong>Keyboard</strong>
            </p>
            <p>49,99 €, auf Lager</p>
          </div>
        )}
      </div>
      <Facts items={[{ label: 'Chat-Verbindung', value: open ? 'offen' : 'getrennt', tone: open === inChat ? 'good' : 'bad' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Liste sortieren ---------- */

// Alphabetisch sortiert. Nach Preis steht jede Zeile an einem anderen Platz.
const PRODUCTS = [
  { id: 1, name: 'Headset', price: 2999 },
  { id: 2, name: 'Keyboard', price: 4999 },
  { id: 3, name: 'Mouse', price: 1999 },
  { id: 4, name: 'Webcam', price: 3999 },
];
type Product = (typeof PRODUCTS)[number];
type SortKey = 'name' | 'price';

const euro = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;
const sortBy = (key: SortKey) => [...PRODUCTS].sort((a, b) => (key === 'price' ? a.price - b.price : a.id - b.id));
const wantsLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function Row({ product, animated, onAnimate }: { product: Product; animated: boolean; onAnimate: () => void }) {
  const row = (
    <li className="rva-row">
      <strong>{product.name}</strong>
      <span>{euro(product.price)}</span>
    </li>
  );
  if (!animated) return row;
  return (
    <ViewTransition default="none" update="rva-gleiten" onUpdate={onAnimate}>
      {row}
    </ViewTransition>
  );
}

type SortState = 'start' | 'jump' | 'waiting' | 'animated' | 'reduced';

const sortCode = (wrapped: boolean, transition: boolean) => `function handleSort() {
${transition ? '  startTransition(() => setSortKey(next));' : '  setSortKey(next);'}
}

${
  wrapped
    ? `sorted.map((product) => (
  <ViewTransition key={product.id}>
    <li>{product.name}</li>
  </ViewTransition>
))`
    : `sorted.map((product) => (
  <li key={product.id}>{product.name}</li>
))`
}`;

export function SortierenDemo() {
  const [wrapped, setWrapped] = useState(true);
  const [transition, setTransition] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [state, setState] = useState<SortState>('start');

  const handleSort = () => {
    const next = sortKey === 'name' ? 'price' : 'name';
    setState(wrapped && transition ? 'waiting' : 'jump');
    if (transition) startTransition(() => setSortKey(next));
    else setSortKey(next);
  };
  const reset = () => {
    setWrapped(true);
    setTransition(false);
    setSortKey('name');
    setState('start');
  };

  let result: ReactNode;
  if (state === 'start') result = <>Sortiere die Liste und achte darauf, wie die Zeilen wechseln.</>;
  else if (state === 'animated') result = <>Jede Zeile gleitet an ihren neuen Platz.</>;
  else if (state === 'reduced') result = <>React hat den Übergang gestartet. Dein System wünscht weniger Bewegung, deshalb schaltet unser CSS die Animation ab.</>;
  else if (state === 'waiting') result = <>Neu sortiert. Bewegt sich nichts, kann dein Browser diese Übergänge noch nicht.</>;
  else if (wrapped) result = <>Die Zeilen springen. Ein normales Update ohne startTransition animiert React nicht.</>;
  else result = <>Die Zeilen springen. Ohne ViewTransition weiß React nicht, was es animieren soll.</>;

  return (
    <MiniPlayground
      title="Eine Liste sortieren"
      task="Sortiere, schalte startTransition dazu und sortiere noch einmal."
      onReset={reset}
      controls={
        <>
          <Toggle
            label="ViewTransition um jede Zeile"
            checked={wrapped}
            onChange={(on) => {
              setWrapped(on);
              setState('start');
            }}
          />
          <Toggle
            label="Update in startTransition"
            checked={transition}
            onChange={(on) => {
              setTransition(on);
              setState('start');
            }}
          />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={sortCode(wrapped, transition)} label="TSX" /> }]}
    >
      <button type="button" className="rva-btn" onClick={handleSort}>
        {sortKey === 'name' ? 'Nach Preis sortieren' : 'Nach Name sortieren'}
      </button>
      <ul className="rva-list">
        {sortBy(sortKey).map((product) => (
          <Row key={product.id} product={product} animated={wrapped} onAnimate={() => setState(wantsLessMotion() ? 'reduced' : 'animated')} />
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Gemeinsames Element ---------- */

const SHAPES: Record<number, ReactNode> = {
  2: (
    <g fill="currentColor">
      <rect x="10" y="24" width="60" height="26" rx="4" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M17 31h6v5h-6zM27 31h6v5h-6zM37 31h6v5h-6zM47 31h6v5h-6zM57 31h6v5h-6zM22 40h36v5H22z" />
    </g>
  ),
  3: (
    <g fill="none" stroke="currentColor" strokeWidth="3">
      <rect x="27" y="10" width="26" height="42" rx="13" />
      <path d="M40 18v9" strokeLinecap="round" />
    </g>
  ),
  4: (
    <g fill="none" stroke="currentColor" strokeWidth="3">
      <circle cx="40" cy="25" r="15" />
      <circle cx="40" cy="25" r="6" />
      <path d="M40 40v8M28 50h24" strokeLinecap="round" />
    </g>
  ),
};
const FILLS: Record<number, string> = { 2: '#fbd3e4', 3: '#d9efe8', 4: '#fde7c8' };
const TILES = PRODUCTS.filter((p) => p.id in SHAPES);

/** Dasselbe Bild klein in der Liste und groß im Detail. Mit name verbindet React die beiden. */
function Picture({ id, large, shared }: { id: number; large?: boolean; shared: boolean }) {
  const picture = (
    <span className="rva-pic" data-large={large ? '' : undefined}>
      <svg viewBox="0 0 80 60" aria-hidden="true">
        <rect width="80" height="60" rx="8" fill={FILLS[id]} />
        {SHAPES[id]}
      </svg>
    </span>
  );
  if (!shared) return picture;
  return (
    <ViewTransition name={`rva-product-${id}`} default="none" share="rva-gleiten">
      {picture}
    </ViewTransition>
  );
}

/** Der angeklickte Knopf verschwindet beim Wechsel. Deshalb bekommt der passende neue Knopf den Fokus. */
function FocusButton({ focus, className, onClick, children }: { focus: boolean; className: string; onClick: () => void; children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  const focusAtStart = useRef(focus);
  useLayoutEffect(() => {
    if (focusAtStart.current) ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <button ref={ref} type="button" className={className} onClick={onClick}>
      {children}
    </button>
  );
}

const sharedCode = (shared: boolean) => {
  const [open, close] = shared ? ['<ViewTransition name={`product-${id}`}>\n    ', '\n  </ViewTransition>'] : ['', ''];
  return `// in der Liste
<button onClick={() => startTransition(() => setOpenId(id))}>
  ${open}<Picture id={id} />${close}
</button>

// im Detail
<section>
  ${open}<Picture id={id} large />${close}
</section>`;
};

export function GemeinsamesBildDemo() {
  const [shared, setShared] = useState(true);
  const [openId, setOpenId] = useState<number | null>(null);
  const [lastId, setLastId] = useState<number | null>(null);
  const product = TILES.find((p) => p.id === openId);

  const go = (id: number | null) =>
    startTransition(() => {
      setOpenId(id);
      if (id !== null) setLastId(id);
    });
  const reset = () => {
    setShared(true);
    setOpenId(null);
    setLastId(null);
  };

  return (
    <MiniPlayground
      title="Von der Liste ins Detail"
      task="Tippe auf ein Produkt und geh wieder zurück. Dann ohne Namen."
      onReset={reset}
      controls={<Toggle label="Beide Bilder mit gleichem Namen" checked={shared} onChange={setShared} />}
      result={
        shared ? (
          <>
            Beide Bilder haben denselben <code>name</code>. React lässt das eine in das andere übergehen.
          </>
        ) : (
          <>Ohne gemeinsamen Namen sind es für React zwei fremde Bilder. Die Ansicht wechselt sofort.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={sharedCode(shared)} label="TSX" /> }]}
    >
      <div className="rva-shop">
        {product ? (
          <div className="rva-detail">
            <Picture id={product.id} large shared={shared} />
            <p>
              <strong>{product.name}</strong>, {euro(product.price)}
            </p>
            <FocusButton key="back" focus className="rva-btn" onClick={() => go(null)}>
              Zurück zur Liste
            </FocusButton>
          </div>
        ) : (
          <div className="rva-tiles">
            {TILES.map((p) => (
              <FocusButton key={p.id} focus={lastId === p.id} className="rva-tile" onClick={() => go(p.id)}>
                <Picture id={p.id} shared={shared} />
                {p.name}
              </FocusButton>
            ))}
          </div>
        )}
      </div>
    </MiniPlayground>
  );
}
