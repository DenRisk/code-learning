'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Segmented } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-memo.css';

// Drei kleine Demos zur Lektion „memo, useMemo und useCallback“. Alle Zahlen kommen aus echten Renders.

/**
 * Zählt jeden Aufruf der Komponente. Beim Rendern in eine Ref zu schreiben ist nur für diese Anzeige in Ordnung.
 * Unter StrictMode in der Entwicklung zählen die doppelten Aufrufe mit.
 */
function useRenderCount() {
  const count = useRef(0);
  count.current += 1;
  return count.current;
}

function Box({ name, tag, renders, inner, children }: { name: string; tag?: string; renders: number; inner?: boolean; children?: ReactNode }) {
  return (
    <div className="rmm-box" data-inner={inner || undefined}>
      <div className="rmm-head">
        <span>
          <code>{name}</code>
          {tag && <span className="rmm-tag">{tag}</span>}
        </span>
        <span className="rmm-count">
          Renders: <output>{renders}</output>
        </span>
      </div>
      {children}
    </div>
  );
}

/* ---------- 1. Wo liegt der State? ---------- */

type Place = 'top' | 'down' | 'children';

function QueryInput({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  return (
    <div className="rmm-field">
      <label>
        Suche
        <input type="text" value={query} maxLength={20} autoComplete="off" onChange={(e) => onQuery(e.target.value)} />
      </label>
      <button type="button" className="rmm-btn" onClick={() => onQuery(query.length >= 8 ? '' : 'keyboard'.slice(0, query.length + 1))}>
        Tippen
      </button>
    </div>
  );
}

function ProductList() {
  return (
    <Box name="ProductList" renders={useRenderCount()} inner>
      <p className="rmm-note">Keyboard, Mouse, Monitor …</p>
    </Box>
  );
}

function useQuery(onType: () => void) {
  const [query, setQuery] = useState('');
  const handleQuery = (next: string) => {
    setQuery(next);
    onType();
  };
  return <QueryInput query={query} onQuery={handleQuery} />;
}

function ShopTop({ onType }: { onType: () => void }) {
  const field = useQuery(onType);
  return (
    <Box name="Shop" tag="State" renders={useRenderCount()}>
      {field}
      <ProductList />
    </Box>
  );
}

function SearchField({ onType }: { onType: () => void }) {
  const field = useQuery(onType);
  return (
    <Box name="SearchField" tag="State" renders={useRenderCount()} inner>
      {field}
    </Box>
  );
}

function ShopDown({ onType }: { onType: () => void }) {
  return (
    <Box name="Shop" renders={useRenderCount()}>
      <SearchField onType={onType} />
      <ProductList />
    </Box>
  );
}

function SearchArea({ onType, children }: { onType: () => void; children: ReactNode }) {
  const field = useQuery(onType);
  return (
    <Box name="SearchArea" tag="State" renders={useRenderCount()} inner>
      {field}
      {children}
    </Box>
  );
}

function ShopChildren({ onType }: { onType: () => void }) {
  return (
    <Box name="Shop" renders={useRenderCount()}>
      <SearchArea onType={onType}>
        <ProductList />
      </SearchArea>
    </Box>
  );
}

const SHOPS = { top: ShopTop, down: ShopDown, children: ShopChildren };

// memo hält den Rahmen der Demo aus der Zählung heraus.
const PlaceStage = memo(function PlaceStage({ place, onType }: { place: Place; onType: () => void }) {
  const Shop = SHOPS[place];
  return <Shop onType={onType} />;
});

const PLACE_TEXT: Record<Place, ReactNode> = {
  top: (
    <>
      <strong>Die Liste rendert mit.</strong> Der State liegt in <code>Shop</code>, und <code>ProductList</code> ist sein Kind.
    </>
  ),
  down: (
    <>
      <strong>Die Liste rendert nicht.</strong> Nur <code>SearchField</code> hat neuen State. <code>Shop</code> läuft gar nicht.
    </>
  ),
  children: (
    <>
      <strong>Die Liste rendert nicht.</strong> <code>SearchArea</code> bekommt in <code>children</code> dasselbe Element wie vorher.
    </>
  ),
};

const PLACE_CODE: Record<Place, string> = {
  top: `function Shop() {
  const [query, setQuery] = useState('');
  return (
    <>
      <input value={query} … />
      <ProductList />
    </>
  );
}`,
  down: `function SearchField() {
  const [query, setQuery] = useState('');
  return <input value={query} … />;
}

function Shop() {
  return <><SearchField /><ProductList /></>;
}`,
  children: `function SearchArea({ children }) {
  const [query, setQuery] = useState('');
  return (
    <section>
      <input value={query} … />
      {children}
    </section>
  );
}

function Shop() {
  return <SearchArea><ProductList /></SearchArea>;
}`,
};

export function StateOrtDemo() {
  const [run, setRun] = useState(0);
  const [place, setPlace] = useState<Place>('top');
  const [typed, setTyped] = useState(false);
  const handleType = useCallback(() => setTyped(true), []);
  return (
    <MiniPlayground
      title="Wo liegt der State?"
      task="Gib ein paar Zeichen ein. Wechsle dann den Aufbau und vergleiche die Zähler."
      onReset={() => {
        setRun(run + 1);
        setPlace('top');
        setTyped(false);
      }}
      controls={
        <Segmented
          label="State mit dem Suchtext"
          value={place}
          onChange={(next) => {
            setPlace(next);
            setTyped(false);
          }}
          options={[
            { value: 'top', label: 'oben' },
            { value: 'down', label: 'unten' },
            { value: 'children', label: 'children' },
          ]}
        />
      }
      result={typed ? PLACE_TEXT[place] : <>An der Liste ändert sich nichts. Steigt ihr Zähler trotzdem?</>}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PLACE_CODE[place]} label="Gekürzter Code der Variante" /> }]}
    >
      <PlaceStage key={`${run}-${place}`} place={place} onType={handleType} />
    </MiniPlayground>
  );
}

/* ---------- 2. Greift memo? ---------- */

type PropKind = 'number' | 'object' | 'memo';
type Offer = number | { price: number };

const OfferCard = memo(function OfferCard({ offer }: { offer: Offer }) {
  const price = typeof offer === 'number' ? offer : offer.price;
  return (
    <Box name="OfferCard" tag="memo" renders={useRenderCount()} inner>
      <p className="rmm-note">Keyboard, {(price / 100).toFixed(2).replace('.', ',')} €</p>
    </Box>
  );
});

const PROP_LABEL: Record<PropKind, string> = { number: 'price', object: 'offer', memo: 'offer' };

function MenuShop({ kind, onToggle }: { kind: PropKind; onToggle: () => void }) {
  const [open, setOpen] = useState(false);
  const renders = useRenderCount();
  const fresh = { price: 4999 };
  const stable = useMemo(() => ({ price: 4999 }), []);
  const offer: Offer = kind === 'number' ? 4999 : kind === 'object' ? fresh : stable;

  // Nur für die Anzeige: die Prop des vorigen Renders, verglichen wie in memo.
  const previous = useRef<Offer | null>(null);
  const same = previous.current === null ? null : Object.is(previous.current, offer);
  useEffect(() => {
    previous.current = offer;
  });

  return (
    <Box name="Shop" renders={renders}>
      <button
        type="button"
        className="rmm-btn"
        onClick={() => {
          setOpen(!open);
          onToggle();
        }}
      >
        Menü: {open ? 'auf' : 'zu'}
      </button>
      <p className="rmm-compare">
        <span>
          <code>{PROP_LABEL[kind]}</code> wie beim letzten Render?
        </span>
        <strong>{same === null ? 'noch offen' : same ? 'gleich' : 'neu'}</strong>
      </p>
      <OfferCard offer={offer} />
    </Box>
  );
}

const PropStage = memo(MenuShop);

const PROP_TEXT: Record<PropKind, ReactNode> = {
  number: (
    <>
      <strong>Übersprungen.</strong> Zahlen vergleicht <code>Object.is</code> nach dem Wert, und 4999 bleibt 4999.
    </>
  ),
  object: (
    <>
      <strong>memo wirkt nicht.</strong> Der Inhalt ist gleich, aber <code>{'{ price: 4999 }'}</code> entsteht bei jedem Render neu.
    </>
  ),
  memo: (
    <>
      <strong>Übersprungen.</strong> <code>useMemo</code> gibt dasselbe Objekt zurück wie beim letzten Render.
    </>
  ),
};

const PROP_CODE: Record<PropKind, string> = {
  number: `<OfferCard price={4999} />`,
  object: `<OfferCard offer={{ price: 4999 }} />`,
  memo: `const offer = useMemo(() => ({ price: 4999 }), []);

<OfferCard offer={offer} />`,
};

export function MemoPropDemo() {
  const [run, setRun] = useState(0);
  const [kind, setKind] = useState<PropKind>('number');
  const [toggled, setToggled] = useState(false);
  const handleToggle = useCallback(() => setToggled(true), []);
  return (
    <MiniPlayground
      title="Greift memo?"
      task="Das Menü gehört zu Shop. Klicke es ein paar Mal und wechsle dann die Prop."
      onReset={() => {
        setRun(run + 1);
        setKind('number');
        setToggled(false);
      }}
      controls={
        <Segmented
          label="OfferCard bekommt"
          value={kind}
          onChange={(next) => {
            setKind(next);
            setToggled(false);
          }}
          options={[
            { value: 'number', label: 'Zahl' },
            { value: 'object', label: 'Objekt' },
            { value: 'memo', label: 'useMemo' },
          ]}
        />
      }
      result={toggled ? PROP_TEXT[kind] : <>Sag vorher: Rendert <code>OfferCard</code> mit, wenn sich nur das Menü ändert?</>}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PROP_CODE[kind]} label="Gekürzter Code der Variante" /> }]}
    >
      <PropStage key={`${run}-${kind}`} kind={kind} onToggle={handleToggle} />
    </MiniPlayground>
  );
}

/* ---------- 3. Teure Berechnung ---------- */

type Mode = 'plain' | 'memo';
type Action = 'theme' | 'filter';
interface Measured {
  action: Action;
  ms: number;
}
interface Item {
  name: string;
  inStock: boolean;
}

const ITEMS: Item[] = [
  { name: 'Keyboard', inStock: true },
  { name: 'Mouse', inStock: false },
  { name: 'Monitor', inStock: true },
];

/** Künstlich langsam: wartet 50 ms, wie eine Berechnung über sehr viele Einträge. */
function filterSlowly(items: Item[], onlyInStock: boolean) {
  const start = performance.now();
  while (performance.now() - start < 50) {
    // absichtlich beschäftigt
  }
  return onlyInStock ? items.filter((item) => item.inStock) : items;
}

interface SlowProps {
  onMeasured: (measured: Measured) => void;
}

/** State und gemessene Klicks. flushSync rendert sofort, so misst die Uhr das ganze Update. */
function useSlowShop(onMeasured: SlowProps['onMeasured']) {
  const [dark, setDark] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const measure = (action: Action, update: () => void) => {
    const start = performance.now();
    flushSync(update);
    onMeasured({ action, ms: Math.round(performance.now() - start) });
  };
  return {
    dark,
    onlyInStock,
    toggleDark: () => measure('theme', () => setDark(!dark)),
    toggleStock: () => measure('filter', () => setOnlyInStock(!onlyInStock)),
  };
}

function SlowView({ shop, visible, runs }: { shop: ReturnType<typeof useSlowShop>; visible: Item[]; runs: number }) {
  return (
    <>
      <div className="rmm-row">
        <button type="button" className="rmm-btn" onClick={shop.toggleDark}>
          Theme: {shop.dark ? 'dunkel' : 'hell'}
        </button>
        <button type="button" className="rmm-btn" onClick={shop.toggleStock}>
          Nur lieferbar: {shop.onlyInStock ? 'an' : 'aus'}
        </button>
      </div>
      <div className="rmm-theme" data-dark={shop.dark}>
        <p>{visible.map((item) => item.name).join(', ')}</p>
        <p>
          Berechnungen: <output>{runs}</output>
        </p>
      </div>
    </>
  );
}

function PlainShop({ onMeasured }: SlowProps) {
  const shop = useSlowShop(onMeasured);
  const runs = useRef(0);
  runs.current += 1;
  const visible = filterSlowly(ITEMS, shop.onlyInStock);
  return <SlowView shop={shop} visible={visible} runs={runs.current} />;
}

function MemoShop({ onMeasured }: SlowProps) {
  const shop = useSlowShop(onMeasured);
  const runs = useRef(0);
  const { onlyInStock } = shop;
  const visible = useMemo(() => {
    runs.current += 1; // nur für die Anzeige, sonst bleibt die Berechnung rein
    return filterSlowly(ITEMS, onlyInStock);
  }, [onlyInStock]);
  return <SlowView shop={shop} visible={visible} runs={runs.current} />;
}

const SlowStage = memo(function SlowStage({ mode, onMeasured }: SlowProps & { mode: Mode }) {
  return mode === 'plain' ? <PlainShop onMeasured={onMeasured} /> : <MemoShop onMeasured={onMeasured} />;
});

const SLOW_CODE: Record<Mode, string> = {
  plain: `const visible = filterSlowly(products, onlyInStock);`,
  memo: `const visible = useMemo(
  () => filterSlowly(products, onlyInStock),
  [products, onlyInStock]
);`,
};

function slowText(mode: Mode, action: Action): ReactNode {
  if (action === 'filter') return <>Der Filter hat sich geändert, also muss die Liste neu berechnet werden, mit und ohne <code>useMemo</code>.</>;
  if (mode === 'plain') return <>Das Theme ändert die Liste nicht. Gefiltert wurde trotzdem noch einmal.</>;
  return <>Der Filter ist gleich geblieben. <code>useMemo</code> gibt das alte Ergebnis zurück.</>;
}

export function TeureBerechnungDemo() {
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<Mode>('plain');
  const [measured, setMeasured] = useState<Measured | null>(null);
  return (
    <MiniPlayground
      title="Teure Berechnung"
      task="Das Filtern dauert hier künstlich 50 ms. Wechsle erst das Theme, dann den Filter."
      onReset={() => {
        setRun(run + 1);
        setMode('plain');
        setMeasured(null);
      }}
      controls={
        <Segmented
          label="Gefiltert wird"
          value={mode}
          onChange={(next) => {
            setMode(next);
            setMeasured(null);
          }}
          options={[
            { value: 'plain', label: 'direkt' },
            { value: 'memo', label: 'mit useMemo' },
          ]}
        />
      }
      result={
        measured ? (
          <>
            <strong>Update: {measured.ms} ms.</strong> {slowText(mode, measured.action)}
          </>
        ) : (
          <>Welcher der beiden Knöpfe muss die Liste wirklich neu berechnen?</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SLOW_CODE[mode]} label="Gekürzter Code der Variante" /> }]}
    >
      <SlowStage key={`${run}-${mode}`} mode={mode} onMeasured={setMeasured} />
    </MiniPlayground>
  );
}
