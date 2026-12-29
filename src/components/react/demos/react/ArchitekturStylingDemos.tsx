'use client';

import { memo, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-architektur-styling.css';

// Drei kleine Demos zur Lektion „Architektur und Styling“.
// 1. Produktseite zerlegen: echte Komponenten, echte Render-Zähler.
// 2. Ordner: feste Dateiliste, Zahl der Dateien und Ordner wird daraus berechnet.
// 3. Klassennamen: echte <style>-Elemente. Nur die Modulnamen und Utilities stehen fest im Code, statt aus einem Build zu kommen.

/* ---------- 1. Eine Seite zerlegen ---------- */

type Cut = 'one' | 'parts' | 'state';
type Action = 'type' | 'buy' | 'size';

/**
 * Zählt jeden Aufruf der Komponente. Beim Rendern in eine Ref zu schreiben ist nur für diese Anzeige in Ordnung.
 * Unter StrictMode in der Entwicklung zählen die doppelten Aufrufe mit.
 */
function useRenderCount() {
  const count = useRef(0);
  count.current += 1;
  return count.current;
}

const NAMES = ['Keyboard', 'Mouse', 'Monitor'];

/** Ohne `renders` ist es nur ein Bereich im JSX, keine eigene Komponente. */
function Box({ name, state, renders, inner, children }: { name: string; state?: string; renders?: number; inner?: boolean; children?: ReactNode }) {
  return (
    <div className="ras-box" data-inner={inner || undefined} data-plain={renders === undefined || undefined}>
      <div className="ras-head">
        {renders === undefined ? <span>{name}</span> : <code>{name}</code>}
        {renders !== undefined && (
          <span className="ras-count">
            <span className="sr-only">Renders: </span>
            <output>{renders}</output>
            <span aria-hidden="true">×</span>
          </span>
        )}
        {state && (
          <span className="ras-state">
            State: <code>{state}</code>
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

function CatalogFields({ query, onQuery, onAdd }: { query: string; onQuery: (query: string) => void; onAdd: () => void }) {
  const hits = NAMES.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <div className="ras-field">
        <label>
          Suche
          <input type="text" value={query} maxLength={20} autoComplete="off" onChange={(e) => onQuery(e.target.value)} />
        </label>
        <button type="button" className="ras-btn" onClick={() => onQuery(query.length >= 5 ? '' : 'mouse'.slice(0, query.length + 1))}>
          Tippen
        </button>
      </div>
      <div className="ras-hits">
        <span>{hits.length > 0 ? hits.join(', ') : 'Keine Treffer'}</span>
        <button type="button" className="ras-btn" disabled={hits.length === 0} onClick={onAdd}>
          Kaufen
        </button>
      </div>
    </>
  );
}

function SizeButton({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="ras-btn" aria-expanded={isOpen} onClick={onToggle}>
      {isOpen ? '44 × 13 cm' : 'Zeigen'}
    </button>
  );
}

const cartText = (count: number) => <p className="ras-cart">{count} Artikel</p>;

type PageProps = { onAction: (action: Action) => void };

/** Fassung 1: alles in einer Funktion. Suchfeld und Knöpfe gehören gedanklich zu ProductPage und haben keinen eigenen Zähler. */
function PageOne({ onAction }: PageProps) {
  const renders = useRenderCount();
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Box name="ProductPage" state="query, cart, isOpen" renders={renders}>
      <Box name="Bereich Katalog" inner>
        <CatalogFields
          query={query}
          onQuery={(next) => {
            setQuery(next);
            onAction('type');
          }}
          onAdd={() => {
            setCart(cart + 1);
            onAction('buy');
          }}
        />
      </Box>
      <div className="ras-pair">
        <Box name="Bereich Korb" inner>
          {cartText(cart)}
        </Box>
        <Box name="Bereich Maße" inner>
          <SizeButton
            isOpen={isOpen}
            onToggle={() => {
              setIsOpen(!isOpen);
              onAction('size');
            }}
          />
        </Box>
      </div>
    </Box>
  );
}

function CatalogView(props: { query: string; onQuery: (query: string) => void; onAdd: () => void }) {
  return (
    <Box name="Catalog" renders={useRenderCount()} inner>
      <CatalogFields {...props} />
    </Box>
  );
}

function Cart({ count }: { count: number }) {
  return (
    <Box name="Cart" renders={useRenderCount()} inner>
      {cartText(count)}
    </Box>
  );
}

function SizeHelpView(props: { isOpen: boolean; onToggle: () => void }) {
  return (
    <Box name="SizeHelp" renders={useRenderCount()} inner>
      <SizeButton {...props} />
    </Box>
  );
}

/** Fassung 2: eigene Komponenten, aber der ganze State liegt noch oben. */
function PageParts({ onAction }: PageProps) {
  const renders = useRenderCount();
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Box name="ProductPage" state="query, cart, isOpen" renders={renders}>
      <CatalogView
        query={query}
        onQuery={(next) => {
          setQuery(next);
          onAction('type');
        }}
        onAdd={() => {
          setCart(cart + 1);
          onAction('buy');
        }}
      />
      <div className="ras-pair">
        <Cart count={cart} />
        <SizeHelpView
          isOpen={isOpen}
          onToggle={() => {
            setIsOpen(!isOpen);
            onAction('size');
          }}
        />
      </div>
    </Box>
  );
}

function Catalog({ onAdd, onAction }: PageProps & { onAdd: () => void }) {
  const renders = useRenderCount();
  const [query, setQuery] = useState('');
  return (
    <Box name="Catalog" state="query" renders={renders} inner>
      <CatalogFields
        query={query}
        onQuery={(next) => {
          setQuery(next);
          onAction('type');
        }}
        onAdd={onAdd}
      />
    </Box>
  );
}

function SizeHelp({ onAction }: PageProps) {
  const renders = useRenderCount();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Box name="SizeHelp" state="isOpen" renders={renders} inner>
      <SizeButton
        isOpen={isOpen}
        onToggle={() => {
          setIsOpen(!isOpen);
          onAction('size');
        }}
      />
    </Box>
  );
}

/** Fassung 3: Der State ist mit umgezogen. Nur der Warenkorb bleibt oben, weil zwei Teile ihn brauchen. */
function PageState({ onAction }: PageProps) {
  const renders = useRenderCount();
  const [cart, setCart] = useState(0);
  return (
    <Box name="ProductPage" state="cart" renders={renders}>
      <Catalog
        onAdd={() => {
          setCart(cart + 1);
          onAction('buy');
        }}
        onAction={onAction}
      />
      <div className="ras-pair">
        <Cart count={cart} />
        <SizeHelp onAction={onAction} />
      </div>
    </Box>
  );
}

const PAGES = { one: PageOne, parts: PageParts, state: PageState };

// memo hält den Rahmen der Demo aus der Zählung heraus.
const PageStage = memo(function PageStage({ cut, onAction }: PageProps & { cut: Cut }) {
  const Page = PAGES[cut];
  return <Page onAction={onAction} />;
});

const CUT_TEXT: Record<Cut, Record<Action | 'start', ReactNode>> = {
  one: {
    start: <>Eine Funktion für alles. Tippe einen Buchstaben.</>,
    type: <>Die ganze Seite rendert, auch Korb und Maße.</>,
    buy: <>Auch hier läuft die ganze Funktion noch einmal.</>,
    size: <>Für einen aufgeklappten Hinweis rendert die ganze Seite.</>,
  },
  parts: {
    start: <>Die Teile haben Namen. Der State liegt noch oben.</>,
    type: <>Alle Zähler steigen. Schneiden allein spart keinen Render.</>,
    buy: <>Alle Zähler steigen, weil sich oben etwas ändert.</>,
    size: <>Alle Zähler steigen, obwohl nur die Maße betroffen sind.</>,
  },
  state: {
    start: <>Jeder Teil hat den State, den nur er braucht.</>,
    type: (
      <>
        Nur <code>Catalog</code> zählt hoch. <code>query</code> ist mit umgezogen.
      </>
    ),
    buy: (
      <>
        Alles rendert. <code>cart</code> bleibt oben, weil zwei Teile ihn brauchen.
      </>
    ),
    size: (
      <>
        Nur <code>SizeHelp</code> zählt hoch.
      </>
    ),
  },
};

const CUT_CODE: Record<Cut, string> = {
  one: `function ProductPage() {
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  return <main>{/* alles */}</main>;
}`,
  parts: `function ProductPage() {
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <main>
      <Catalog query={query} onQuery={setQuery}
        onAdd={() => setCart(cart + 1)} />
      <Cart count={cart} />
      <SizeHelp isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)} />
    </main>
  );
}`,
  state: `function ProductPage() {
  const [cart, setCart] = useState(0);
  return (
    <main>
      <Catalog onAdd={() => setCart(cart + 1)} />
      <Cart count={cart} />
      <SizeHelp />
    </main>
  );
}`,
};

export function SeiteZerlegenDemo() {
  const [cut, setCut] = useState<Cut>('one');
  const [run, setRun] = useState(0);
  const [last, setLast] = useState<Action | 'start'>('start');
  return (
    <MiniPlayground
      title="Eine große Seite zerlegen"
      task="Tippe in jeder Fassung einen Buchstaben. Rechts oben zählen die Renders."
      controls={
        <Segmented
          label="So ist die Seite geschnitten"
          value={cut}
          options={[
            { value: 'one', label: 'Gar nicht' },
            { value: 'parts', label: 'Teile' },
            { value: 'state', label: 'Teile + State' },
          ]}
          onChange={(next) => {
            setCut(next);
            setLast('start');
          }}
        />
      }
      onReset={() => {
        setCut('one');
        setRun(run + 1);
        setLast('start');
      }}
      result={CUT_TEXT[cut][last]}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CUT_CODE[cut]} label="Gekürzter Code dieser Fassung" /> }]}
    >
      <PageStage key={run} cut={cut} onAction={setLast} />
    </MiniPlayground>
  );
}

/* ---------- 2. Ordner nach Typ oder nach Feature ---------- */

type Layout = 'type' | 'feature';
type Change = 'coupon' | 'price' | 'button';

interface SourceFile {
  name: string;
  byType: string;
  byFeature: string;
  /** Welche Änderung diese Datei betrifft. „new“ = die Datei entsteht dabei. */
  touched: Partial<Record<Change, 'edit' | 'new'>>;
}

const FILES: readonly SourceFile[] = [
  { name: 'Cart.tsx', byType: 'components', byFeature: 'features/cart', touched: { coupon: 'edit' } },
  { name: 'CouponField.tsx', byType: 'components', byFeature: 'features/cart', touched: { coupon: 'new' } },
  { name: 'useCart.ts', byType: 'hooks', byFeature: 'features/cart', touched: { coupon: 'edit' } },
  { name: 'cartTotal.ts', byType: 'utils', byFeature: 'features/cart', touched: { coupon: 'edit' } },
  { name: 'Catalog.tsx', byType: 'components', byFeature: 'features/catalog', touched: { price: 'edit' } },
  { name: 'useProducts.ts', byType: 'hooks', byFeature: 'features/catalog', touched: {} },
  { name: 'filterProducts.ts', byType: 'utils', byFeature: 'features/catalog', touched: { price: 'edit' } },
  { name: 'Button.tsx', byType: 'components', byFeature: 'ui', touched: { button: 'edit' } },
];

const FOLDERS: Record<Layout, readonly string[]> = {
  type: ['components', 'hooks', 'utils'],
  feature: ['features/cart', 'features/catalog', 'ui'],
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function OrdnerDemo() {
  const [layout, setLayout] = useState<Layout>('type');
  const [change, setChange] = useState<Change>('coupon');
  const folderOf = (file: SourceFile) => (layout === 'type' ? file.byType : file.byFeature);
  const files = FILES.filter((file) => file.touched.coupon !== 'new' || change === 'coupon');
  const touched = files.filter((file) => file.touched[change]);
  const folders = new Set(touched.map(folderOf)).size;

  return (
    <MiniPlayground
      title="Welche Ordner fasst du an?"
      task="Wähle eine Änderung, dann die Ordnung."
      controls={
        <>
          <Segmented
            label="Änderung"
            value={change}
            options={[
              { value: 'coupon', label: 'Gutschein' },
              { value: 'price', label: 'Preisfilter' },
              { value: 'button', label: 'Knopfform' },
            ]}
            onChange={setChange}
          />
          <Segmented
            label="Ordner"
            value={layout}
            options={[
              { value: 'type', label: 'nach Dateityp' },
              { value: 'feature', label: 'nach Feature' },
            ]}
            onChange={setLayout}
          />
        </>
      }
      onReset={() => {
        setLayout('type');
        setChange('coupon');
      }}
      result={
        <>
          <strong>
            {plural(touched.length, 'Datei', 'Dateien')} in {plural(folders, 'Ordner', 'Ordnern')}.
          </strong>{' '}
          {change === 'button'
            ? layout === 'type'
              ? 'Der Knopf liegt zwischen allen anderen Komponenten.'
              : 'Gemeinsame Bausteine liegen in ui.'
            : layout === 'type'
              ? 'Was zusammen geändert wird, liegt verstreut.'
              : 'Was zusammen geändert wird, liegt beisammen.'}
        </>
      }
    >
      <ul className="ras-tree">
        {FOLDERS[layout].map((folder) => (
          <li key={folder}>
            <span className="ras-folder">{folder}/</span>
            <ul>
              {files
                .filter((file) => folderOf(file) === folder)
                .map((file) => {
                  const mark = file.touched[change];
                  return (
                    <li key={file.name} className="ras-file" data-touched={mark ? true : undefined}>
                      <span>{file.name}</span>
                      {mark && <span className="ras-mark">{mark === 'new' ? 'neu' : 'ändern'}</span>}
                    </li>
                  );
                })}
            </ul>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Globale Klasse, CSS Module, Utilities ---------- */

type Kind = 'global' | 'module' | 'utility';

// Alle Selektoren beginnen mit .ras-shop, damit sie auf dieser Seite nur die Demo treffen.
const STYLES: Record<Kind, { buy: string; remove: string; catalogCss: string; cartCss: string }> = {
  global: {
    buy: 'button',
    remove: 'button',
    catalogCss: '.button { background: #0e5c4b; }',
    cartCss: '.button { background: #a32020; }',
  },
  module: {
    buy: 'Catalog_button__x7Kq2',
    remove: 'Cart_button__m2Tc9',
    catalogCss: '.Catalog_button__x7Kq2 { background: #0e5c4b; }',
    cartCss: '.Cart_button__m2Tc9 { background: #a32020; }',
  },
  utility: {
    buy: 'bg-brand',
    remove: 'bg-danger',
    catalogCss: '.bg-brand { background: #0e5c4b; }',
    cartCss: '.bg-danger { background: #a32020; }',
  },
};

const KIND_TEXT: Record<Kind, ReactNode> = {
  global: (
    <>
      „Kaufen“ ist jetzt auch rot. Beide Dateien meinen <code>.button</code>, und die später geladene gewinnt.
    </>
  ),
  module: <>Jeder Knopf behält seine Farbe. Der Build hat aus einem Namen zwei gemacht.</>,
  utility: <>Jeder Knopf behält seine Farbe. Eine Klasse bedeutet überall dasselbe.</>,
};

function StyledButton({ label, className }: { label: string; className: string }) {
  return (
    <div className="ras-sample">
      <button type="button" className={className}>
        {label}
      </button>
      <code>class=&quot;{className}&quot;</code>
    </div>
  );
}

export function KlassennamenDemo() {
  const [kind, setKind] = useState<Kind>('global');
  const [hasCart, setHasCart] = useState(false);
  const { buy, remove, catalogCss, cartCss } = STYLES[kind];

  return (
    <MiniPlayground
      title="Zwei Knöpfe, ein Name"
      task="Lade den Warenkorb dazu und achte auf den Knopf „Kaufen“."
      controls={
        <>
          <Segmented
            label="Styling"
            value={kind}
            options={[
              { value: 'global', label: 'Global' },
              { value: 'module', label: 'Module' },
              { value: 'utility', label: 'Utilities' },
            ]}
            onChange={setKind}
          />
          <Toggle label="Warenkorb mit seinem CSS laden" checked={hasCart} onChange={setHasCart} />
        </>
      }
      onReset={() => {
        setKind('global');
        setHasCart(false);
      }}
      result={hasCart ? KIND_TEXT[kind] : <>Noch ist nur das CSS des Katalogs da. „Kaufen“ ist grün.</>}
      details={[
        {
          label: 'CSS',
          content: <MiniCode lang="css" code={`/* Katalog */\n${catalogCss}${hasCart ? `\n\n/* Warenkorb, später geladen */\n${cartCss}` : ''}`} />,
        },
      ]}
    >
      <div className="ras-shop">
        <style>{`.ras-shop ${catalogCss}`}</style>
        <StyledButton label="Kaufen" className={buy} />
        {hasCart && (
          <>
            <style>{`.ras-shop ${cartCss}`}</style>
            <StyledButton label="Entfernen" className={remove} />
          </>
        )}
      </div>
      <p className="ras-model">Vereinfachtes Modell: Modulnamen und Utilities stehen hier fest im Code. Sonst erzeugt sie der Build.</p>
    </MiniPlayground>
  );
}
