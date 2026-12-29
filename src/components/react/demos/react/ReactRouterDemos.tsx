'use client';

import { createContext, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-react-router.css';

// Vier kleine Demos zur Lektion „React Router“. React Router ist nicht installiert: Adresse, History und Routen sind ein
// vereinfachtes Modell nach der Doku von React Router 8. Komponenten, State und Fokus sind echtes React.
// Die echte Adresse der Seite und ihre History werden nie verändert.

function Address({ children }: { children: string }) {
  return (
    <p className="rro-address">
      <span className="sr-only">Nachgestellte Adresse: </span>
      {children}
    </p>
  );
}

/** Sieht aus und verhält sich wie ein Link, ändert die echte Adresse aber nicht */
function FakeLink({ onFollow, children }: { onFollow: () => void; children: ReactNode }) {
  const follow = (e: MouseEvent) => {
    e.preventDefault();
    onFollow();
  };
  return (
    <a href="#seitenwechsel-für-alle" className="rro-link" onClick={follow}>
      {children}
    </a>
  );
}

/* ---------- 1. Zurück, Vor, Neu laden ---------- */

type Mode = 'state' | 'router';
const MODE_OPTIONS = [
  { value: 'state' as const, label: 'Nur useState' },
  { value: 'router' as const, label: 'Mit Router' },
];

const SEARCH = 'suche.example';
const LIST = 'shop.example/products';
const DETAIL = 'shop.example/products/1';

function ListView({ children }: { children: ReactNode }) {
  return (
    <>
      <strong>Alle Produkte</strong>
      {children}
    </>
  );
}

function DetailView() {
  return (
    <>
      <strong>Keyboard</strong>
      <span>49,99 €</span>
    </>
  );
}

/** Ohne Router: Die Ansicht steht nur im State */
function StateShop({ onOpen }: { onOpen: () => void }) {
  const [view, setView] = useState<'list' | 'detail'>('list');
  if (view === 'detail') return <DetailView />;
  return (
    <ListView>
      <button
        type="button"
        className="rro-btn"
        onClick={() => {
          setView('detail');
          onOpen();
        }}
      >
        Keyboard öffnen
      </button>
    </ListView>
  );
}

/** Mit Router: Die Ansicht folgt aus der Adresse */
function RouterShop({ url, onNavigate }: { url: string; onNavigate: (url: string) => void }) {
  if (url === DETAIL) return <DetailView />;
  return (
    <ListView>
      <FakeLink onFollow={() => onNavigate(DETAIL)}>Keyboard öffnen</FakeLink>
    </ListView>
  );
}

interface Tab {
  entries: string[];
  index: number;
  /** Zählt, wie oft der Shop neu geladen wurde */
  load: number;
}
const START_TAB: Tab = { entries: [SEARCH, LIST], index: 1, load: 0 };
const START_NOTE = 'Öffne das Keyboard. Drücke danach Zurück oder Neu laden.';

export function VerlaufDemo() {
  const [mode, setMode] = useState<Mode>('state');
  const [tab, setTab] = useState<Tab>(START_TAB);
  const [note, setNote] = useState(START_NOTE);
  const url = tab.entries[tab.index]!;
  const router = mode === 'router';

  const start = (next: Mode) => {
    setMode(next);
    setTab((t) => ({ ...START_TAB, load: t.load + 1 }));
    setNote(START_NOTE);
  };
  const go = (step: 1 | -1) => {
    const target = tab.entries[tab.index + step];
    if (!target) return;
    const crossesSite = target === SEARCH || url === SEARCH;
    setTab({ ...tab, index: tab.index + step, load: tab.load + (crossesSite ? 1 : 0) });
    if (target === SEARCH) {
      setNote(
        router
          ? 'Vor der Produktliste kam die Suchmaschine. Hier verlässt Zurück den Shop zu Recht.'
          : 'Zurück verlässt den Shop. Für den Browser gab es dort nur eine Adresse.',
      );
    } else if (url === SEARCH) setNote('Der Shop wird im Modell neu geladen und zeigt, was zur Adresse gehört.');
    else setNote(step === -1 ? 'Zurück führt zur Liste. Der Router zeigt, was zur Adresse gehört.' : 'Vor öffnet wieder das Keyboard.');
  };
  const reload = () => {
    setTab({ ...tab, load: tab.load + 1 });
    if (url === SEARCH) setNote('Die Suchmaschine lädt neu.');
    else if (router) setNote('Gleiche Adresse, gleiche Ansicht: Neu laden ändert nichts.');
    else setNote('Neu laden beginnt bei der Liste. Der State ist weg.');
  };

  return (
    <MiniPlayground
      title="Zurück und Neu laden"
      task="Vereinfachtes Modell eines Browser-Tabs. Vergleiche beide Fassungen."
      onReset={() => start('state')}
      controls={<Segmented label="Der Shop merkt sich die Ansicht" value={mode} options={MODE_OPTIONS} onChange={start} />}
      result={<span aria-live="polite">{note}</span>}
    >
      <div className="rro-browser" role="group" aria-label="Nachgestellter Browser-Tab">
        <div className="rro-bar">
          <button type="button" className="rro-btn" disabled={tab.index === 0} onClick={() => go(-1)}>
            Zurück
          </button>
          <button type="button" className="rro-btn" disabled={tab.index === tab.entries.length - 1} onClick={() => go(1)}>
            Vor
          </button>
          <button type="button" className="rro-btn" onClick={reload}>
            Neu laden
          </button>
        </div>
        <Address>{url}</Address>
        <div className="rro-view" key={`${mode}-${tab.load}`}>
          {url === SEARCH && <strong>Suchmaschine</strong>}
          {url !== SEARCH && !router && (
            <StateShop onOpen={() => setNote('Die Ansicht wechselt, die Adresse bleibt gleich. Drücke jetzt Zurück oder Neu laden.')} />
          )}
          {url !== SEARCH && router && (
            <RouterShop
              url={url}
              onNavigate={(next) => {
                setTab({ ...tab, entries: [...tab.entries.slice(0, tab.index + 1), next], index: tab.index + 1 });
                setNote('Die Adresse wechselt mit. Drücke jetzt Zurück oder Neu laden.');
              }}
            />
          )}
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Welche Komponenten stehen bleiben ---------- */

interface Match {
  name: string;
  path: string;
  /** key aus der Produktnummer, wenn der Schalter an ist */
  id?: string;
}

const ROOT: Match = { name: 'RootLayout', path: '/' };
const PRODUCTS: Match = { name: 'ProductsLayout', path: 'products' };
const ROUTES: Record<string, Match[]> = {
  '/products': [ROOT, PRODUCTS, { name: 'ProductList', path: 'index' }],
  '/products/1': [ROOT, PRODUCTS, { name: 'ProductPage', path: ':productId', id: '1' }],
  '/products/2': [ROOT, PRODUCTS, { name: 'ProductPage', path: ':productId', id: '2' }],
  '/cart': [ROOT, { name: 'CartPage', path: 'cart' }],
};
const URLS = Object.keys(ROUTES);

/** Nummer des laufenden Seitenwechsels. 0 = noch keiner. */
const StepContext = createContext(0);

/** Eine Komponente der Mini-App. Sie merkt sich, bei welchem Wechsel sie entstanden ist. */
function RouteBox({ match, children }: { match: Match; children?: ReactNode }) {
  const step = useContext(StepContext);
  const [bornAt] = useState(step);
  const [count, setCount] = useState(0);
  const fresh = bornAt === step;
  return (
    <div className="rro-box">
      <div className="rro-box-head">
        <span className="rro-box-name">
          <code>{match.name}</code>
          <span>
            {match.path}
            {match.id && ` = "${match.id}"`}
          </span>
        </span>
        {step > 0 && (
          <span className="rro-badge" data-fresh={fresh}>
            {fresh ? 'neu' : 'bleibt'}
          </span>
        )}
        <button type="button" className="rro-btn rro-count" onClick={() => setCount(count + 1)} aria-label={`Zähler ${count} in ${match.name} erhöhen`}>
          Zähler {count}
        </button>
      </div>
      {children}
    </div>
  );
}

// Jede Route bekommt ihre eigene Komponente, wie in einer echten App
const RootLayout = (p: { match: Match; children?: ReactNode }) => <RouteBox {...p} />;
const ProductsLayout = (p: { match: Match; children?: ReactNode }) => <RouteBox {...p} />;
const ProductList = (p: { match: Match; children?: ReactNode }) => <RouteBox {...p} />;
const ProductPage = (p: { match: Match; children?: ReactNode }) => <RouteBox {...p} />;
const CartPage = (p: { match: Match; children?: ReactNode }) => <RouteBox {...p} />;
const COMPONENTS: Record<string, typeof RootLayout> = { RootLayout, ProductsLayout, ProductList, ProductPage, CartPage };

/** Rendert die passenden Routen ineinander, wie <Outlet /> es tut */
function Matches({ matches, withKey }: { matches: Match[]; withKey: boolean }) {
  const [match, ...rest] = matches;
  if (!match) return null;
  const Component = COMPONENTS[match.name]!;
  return (
    <Component key={withKey ? match.id : undefined} match={match}>
      <Matches matches={rest} withKey={withKey} />
    </Component>
  );
}

function describe(from: string | null, to: string, withKey: boolean): ReactNode {
  if (from === null) return 'Erhöhe ein paar Zähler und wähle dann eine andere Adresse.';
  const isProduct = (url: string) => url.startsWith('/products/');
  if (isProduct(from) && isProduct(to)) {
    return withKey ? (
      <>
        Anderer <code>key</code>: React baut <code>ProductPage</code> neu auf, der Zähler beginnt bei 0.
      </>
    ) : (
      <>
        Gleiche Route, anderer Parameter: <code>ProductPage</code> bleibt, und ihr Zähler auch.
      </>
    );
  }
  if (from === '/cart' || to === '/cart') {
    return (
      <>
        Nur <code>RootLayout</code> gehört zu beiden Adressen. Alles darin wird ersetzt.
      </>
    );
  }
  return 'Beide Layouts bleiben stehen. Nur die innerste Komponente wechselt.';
}

const ROUTES_CODE = `{
  path: '/', Component: RootLayout,
  children: [
    {
      path: 'products', Component: ProductsLayout,
      children: [
        { index: true, Component: ProductList },
        { path: ':productId', Component: ProductPage },
      ],
    },
    { path: 'cart', Component: CartPage },
  ],
}`;

export function RoutenDemo() {
  const [nav, setNav] = useState<{ from: string | null; to: string; step: number }>({ from: null, to: '/products/1', step: 0 });
  const [withKey, setWithKey] = useState(false);
  const [run, setRun] = useState(0);

  const restart = (key: boolean) => {
    setWithKey(key);
    setNav({ from: null, to: '/products/1', step: 0 });
    setRun(run + 1);
  };

  return (
    <MiniPlayground
      title="Was bleibt stehen?"
      task="Vereinfachtes Modell: Jeder Kasten ist eine Komponente mit eigenem State."
      onReset={() => restart(false)}
      controls={<Toggle label="Produktseite bekommt die ID als key" checked={withKey} onChange={restart} />}
      result={describe(nav.from, nav.to, withKey)}
      details={[{ label: 'Routen', content: <MiniCode lang="text" code={ROUTES_CODE} /> }]}
    >
      <div className="rro-urls" role="group" aria-label="Adresse wählen">
        {URLS.map((url) => (
          <button
            key={url}
            type="button"
            className="rro-btn"
            aria-pressed={url === nav.to}
            onClick={() => url !== nav.to && setNav({ from: nav.to, to: url, step: nav.step + 1 })}
          >
            {url}
          </button>
        ))}
      </div>
      <div className="rro-tree">
        <StepContext value={nav.step}>
          <Matches key={run} matches={ROUTES[nav.to]!} withKey={withKey} />
        </StepContext>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Laden im Effect oder im Loader ---------- */

type Loading = 'effect' | 'loader';
const LOADING_OPTIONS = [
  { value: 'effect' as const, label: 'In Effects' },
  { value: 'loader' as const, label: 'In Loadern' },
];
const PARTS = ['Kategorien', 'Produkt', 'Bewertungen'];
const ANSWER_MS = 500;
const SCALE_MS = 1700;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

/** Lädt in seinem Effect und rendert die nächste Ebene erst danach, wie in „Daten laden mit Effects“ */
function EffectPart({ index, onStart, onDone }: { index: number; onStart: (index: number) => void; onDone: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const report = useRef({ onStart, onDone });
  useEffect(() => {
    report.current.onStart(index);
    const timer = setTimeout(() => {
      setLoaded(true);
      if (index === PARTS.length - 1) report.current.onDone();
    }, ANSWER_MS);
    return () => clearTimeout(timer);
  }, [index]);
  if (!loaded) return <p className="rro-part">Lädt …</p>;
  return (
    <>
      <p className="rro-part" data-done>
        {PARTS[index]}
      </p>
      {index + 1 < PARTS.length && <EffectPart index={index + 1} onStart={onStart} onDone={onDone} />}
    </>
  );
}

const LOADING_CODE: Record<Loading, string> = {
  effect: `// jede Ebene lädt für sich
function RootLayout() {
  const categories = useCategories(); // Effect
  if (!categories) return <p>Lädt …</p>;
  return <Outlet />; // erst jetzt startet die nächste
}`,
  loader: `{
  path: '/', loader: loadCategories, Component: RootLayout,
  children: [{
    path: 'products/:productId',
    loader: loadProduct, Component: ProductPage,
    children: [
      { index: true, loader: loadReviews, Component: Reviews },
    ],
  }],
}`,
};

export function LoaderDemo() {
  const [mode, setMode] = useState<Loading>('effect');
  const [run, setRun] = useState<{ id: number; startedAt: number } | null>(null);
  const [starts, setStarts] = useState<Record<number, number>>({});
  const [doneAt, setDoneAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const clear = (next: Loading) => {
    clearTimeout(timer.current);
    setMode(next);
    setStarts({});
    setDoneAt(null);
    setRun(null);
  };
  const open = () => {
    clear(mode);
    const startedAt = performance.now();
    setRun({ id: (run?.id ?? 0) + 1, startedAt });
    if (mode === 'loader') {
      setStarts({ 0: 0, 1: 0, 2: 0 });
      timer.current = setTimeout(() => setDoneAt(performance.now() - startedAt), ANSWER_MS);
    }
  };
  const oldPage = run === null || (mode === 'loader' && doneAt === null);

  return (
    <MiniPlayground
      title="Effects oder Loader"
      task="Vereinfachtes Modell: Drei Ebenen brauchen Daten, jede Antwort dauert gleich lang."
      onReset={() => clear('effect')}
      controls={<Segmented label="Laden" value={mode} options={LOADING_OPTIONS} onChange={clear} />}
      result={
        run === null ? (
          'Öffne die Produktseite und achte auf die Balken.'
        ) : (
          <>
            {doneAt !== null && <strong>Alles da nach {seconds(doneAt)}. </strong>}
            {mode === 'effect' ? 'Jede Ebene startet erst, wenn die darüber fertig ist.' : doneAt === null ? 'Alle Loader laufen gleichzeitig. Die alte Seite bleibt noch stehen.' : 'Alle Loader liefen gleichzeitig.'}
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={LOADING_CODE[mode]} /> }]}
    >
      <div className="rro-page">
        {oldPage && (
          <p className="rro-part rro-old">
            Startseite
            {run !== null && <span>Lädt …</span>}
          </p>
        )}
        {run !== null && mode === 'effect' && (
          <EffectPart
            key={run.id}
            index={0}
            onStart={(index) => setStarts((s) => ({ ...s, [index]: performance.now() - run.startedAt }))}
            onDone={() => setDoneAt(performance.now() - run.startedAt)}
          />
        )}
        {mode === 'loader' &&
          doneAt !== null &&
          PARTS.map((name) => (
            <p key={name} className="rro-part" data-done>
              {name}
            </p>
          ))}
      </div>
      <dl className="rro-lanes">
        {PARTS.map((name, i) => {
          const at = starts[i];
          return (
            <div key={name} className="rro-lane">
              <dt>{name}</dt>
              <dd>
                {at === undefined ? (
                  <span className="rro-wait">noch nicht gestartet</span>
                ) : (
                  <span className="rro-track">
                    <span
                      className="rro-line"
                      style={{ left: `${Math.min(at / SCALE_MS, 0.7) * 100}%`, width: `${(ANSWER_MS / SCALE_MS) * 100}%` }}
                    />
                    <span className="sr-only">Start nach {seconds(at)}</span>
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <button type="button" className="rro-btn rro-main" onClick={open}>
        Produktseite öffnen
      </button>
    </MiniPlayground>
  );
}

/* ---------- 4. Fokus nach dem Wechsel ---------- */

type FocusMode = 'none' | 'managed';
const FOCUS_OPTIONS = [
  { value: 'none' as const, label: 'Nur Router' },
  { value: 'managed' as const, label: 'Mit Titel und Fokus' },
];

const PAGES = {
  '/products': { heading: 'Alle Produkte', link: 'Keyboard ansehen', to: '/products/1' },
  '/products/1': { heading: 'Keyboard', link: 'Zurück zu allen Produkten', to: '/products' },
} as const;
type Path = keyof typeof PAGES;

const FOCUS_CODE: Record<FocusMode, string> = {
  none: `function RootLayout() {
  return <main><Outlet /></main>;
}`,
  managed: `// im RootLayout, nach jedem Wechsel des Pfads
document.querySelector('main h1')?.focus();

// in jeder Seite
<title>{\`\${heading} | Shop\`}</title>
<h1 tabIndex={-1}>{heading}</h1>`,
};

export function FokusDemo() {
  const [mode, setMode] = useState<FocusMode>('none');
  const [nav, setNav] = useState<{ path: Path; step: number }>({ path: '/products', step: 0 });
  const [focus, setFocus] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const page = PAGES[nav.path];

  // Setzt nach dem Wechsel den Fokus und liest danach vom Browser ab, wo er wirklich ist
  useEffect(() => {
    if (nav.step === 0) return;
    if (mode === 'managed') heading.current?.focus({ preventScroll: true });
    const active = document.activeElement;
    setFocus(active === heading.current ? 'Überschrift' : active === document.body ? 'body, also nirgends' : 'anderes Element');
  }, [nav, mode]);

  const start = (next: FocusMode) => {
    setMode(next);
    setNav({ path: '/products', step: 0 });
    setFocus(null);
  };
  const managed = mode === 'managed';

  return (
    <MiniPlayground
      title="Wo ist der Fokus?"
      task="Folge dem Link in beiden Fassungen. Adresse und Tab-Titel sind nachgestellt, der Fokus ist echt."
      onReset={() => start('none')}
      controls={<Segmented label="Nach dem Wechsel" value={mode} options={FOCUS_OPTIONS} onChange={start} />}
      result={
        nav.step === 0
          ? 'Noch kein Seitenwechsel.'
          : managed
            ? 'Der Fokus steht am Anfang der neuen Seite, und der Titel passt.'
            : 'Der geklickte Link ist weg, und mit ihm der Fokus. Den Titel ändert niemand.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FOCUS_CODE[mode]} /> }]}
    >
      <div className="rro-browser" role="group" aria-label="Nachgestellter Browser-Tab">
        <Address>{`shop.example${nav.path}`}</Address>
        <div className="rro-view" key={nav.path}>
          <h4 ref={heading} tabIndex={-1} className="rro-heading">
            {page.heading}
          </h4>
          <FakeLink onFollow={() => setNav({ path: page.to, step: nav.step + 1 })}>{page.link}</FakeLink>
        </div>
      </div>
      <Facts
        items={[
          { label: 'Tab-Titel', value: `${managed ? page.heading : PAGES['/products'].heading} | Shop` },
          { label: 'Fokus nach dem Wechsel', value: focus ?? '…', tone: focus === null ? undefined : managed ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}
