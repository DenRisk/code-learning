'use client';

import { createContext, memo, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-context.css';

// Drei kleine Demos zur Lektion „Context“. Alle Werte und Renders kommen aus echtem React.

/* ---------- 1. Welcher Provider gewinnt? ---------- */

type DemoTheme = 'light' | 'dark' | 'contrast';

const ThemeContext = createContext<DemoTheme>('light');

function ThemeChip({ theme }: { theme: DemoTheme }) {
  return (
    <output className="rctx-chip" data-theme-value={theme}>
      {theme}
    </output>
  );
}

function Reader({ name }: { name: string }) {
  const theme = useContext(ThemeContext);
  return (
    <p className="rctx-line">
      <span>
        <code>{name}</code> liest
      </span>
      <ThemeChip theme={theme} />
    </p>
  );
}

function ProviderBox({ isOn, value, children }: { isOn: boolean; value: DemoTheme; children: ReactNode }) {
  return (
    <div className="rctx-box" data-on={isOn}>
      <p className="rctx-box-label">{isOn ? <code>{`<ThemeContext value="${value}">`}</code> : 'kein Provider'}</p>
      {isOn ? <ThemeContext value={value}>{children}</ThemeContext> : children}
    </div>
  );
}

// Footer liest den Context und rendert selbst den inneren Provider.
function Footer({ hasProvider }: { hasProvider: boolean }) {
  const theme = useContext(ThemeContext);
  return (
    <>
      <p className="rctx-line">
        <span>
          <code>Footer</code> liest
        </span>
        <ThemeChip theme={theme} />
      </p>
      <ProviderBox isOn={hasProvider} value="contrast">
        <Reader name="FooterLink" />
      </ProviderBox>
    </>
  );
}

const NEAREST_CODE = `const ThemeContext = createContext('light');

function App() {
  return (
    <ThemeContext value="dark">
      <Header />
      <Footer />
    </ThemeContext>
  );
}

function Footer() {
  const theme = useContext(ThemeContext);
  return (
    <ThemeContext value="contrast">
      <FooterLink />
    </ThemeContext>
  );
}`;

export function NaechsterProviderDemo() {
  const [outer, setOuter] = useState(true);
  const [inner, setInner] = useState(true);
  return (
    <MiniPlayground
      title="Welcher Wert kommt an?"
      task={
        <>
          Der Standardwert ist <code>light</code>. Schalte die Provider einzeln aus.
        </>
      }
      onReset={() => {
        setOuter(true);
        setInner(true);
      }}
      controls={
        <>
          <Toggle label="Provider in App" checked={outer} onChange={setOuter} />
          <Toggle label="Provider in Footer" checked={inner} onChange={setInner} />
        </>
      }
      result={
        inner ? (
          <>
            <code>FooterLink</code> nimmt den Provider direkt darüber. <code>Footer</code> rendert ihn selbst und liest deshalb {outer ? 'den äußeren Wert' : 'den Standardwert'}.
          </>
        ) : outer ? (
          <>Alle drei finden als nächsten Provider den in App.</>
        ) : (
          <>Kein Provider darüber: Alle drei lesen den Standardwert.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={NEAREST_CODE} label="Code mit beiden Providern" /> }]}
    >
      <ProviderBox isOn={outer} value="dark">
        <Reader name="Header" />
        <Footer hasProvider={inner} />
      </ProviderBox>
    </MiniPlayground>
  );
}

/* ---------- Gemeinsam für 2 und 3: Zeilen mit Render-Zähler ---------- */

/**
 * Zählt jeden Aufruf der Komponente. Beim Rendern in eine Ref zu schreiben ist nur für diese Anzeige in Ordnung.
 * Unter StrictMode in der Entwicklung zählen die doppelten Aufrufe mit.
 */
function useRenderCount() {
  const count = useRef(0);
  count.current += 1;
  return count.current;
}

type Report = (id: string) => void;

function Row({ id, level, note, onRendered, children }: { id: string; level: number; note: string; onRendered: Report; children?: ReactNode }) {
  const renders = useRenderCount();
  // Läuft nur, wenn diese Zeile wirklich gerendert wurde, und meldet das dem Rahmen.
  useEffect(() => {
    onRendered(id);
  });
  return (
    <li className="rctx-row" data-id={id} data-level={level}>
      <div>
        <code>{id}</code> <span className="rctx-note">{note}</span>
        <p className="rctx-meta">
          Renders: {renders} <span className="rctx-new">neu</span>
        </p>
      </div>
      {children}
    </li>
  );
}

/** Merkt sich, welche Zeilen seit dem letzten Klick gerendert haben. Beide Funktionen bleiben gleich, damit memo greift. */
function useRenderLog() {
  const [clicked, setClicked] = useState(false);
  const [rendered, setRendered] = useState<string[]>([]);
  const [start] = useState(() => (isClick: boolean) => {
    setClicked(isClick);
    setRendered([]);
  });
  const [report] = useState<Report>(() => (id: string) => {
    setRendered((prev) => (prev.includes(id) ? prev : [...prev, id]));
  });
  return { clicked, rendered, start, report };
}

interface StageProps<V extends string> {
  variant: V;
  onClick: (isClick: boolean) => void;
  onRendered: Report;
}

const names = (order: string[], rendered: string[]) => order.filter((id) => rendered.includes(id)).join(', ');

/* ---------- 2. Ein Context oder zwei ---------- */

type SplitVariant = 'one' | 'two';
type SetCount = Dispatch<SetStateAction<number>>;

const CartContext = createContext<{ count: number; setCount: SetCount } | null>(null);
const CountContext = createContext(0);
const SetCountContext = createContext<SetCount | null>(null);

function CartProvider({ variant, onRendered, children }: { variant: SplitVariant; onRendered: Report; children: ReactNode }) {
  const [count, setCount] = useState(0);
  const row = <Row id="CartProvider" level={0} note="hat den State" onRendered={onRendered} />;
  if (variant === 'one') {
    return (
      <CartContext value={{ count, setCount }}>
        {row}
        {children}
      </CartContext>
    );
  }
  return (
    <CountContext value={count}>
      <SetCountContext value={setCount}>
        {row}
        {children}
      </SetCountContext>
    </CountContext>
  );
}

function BadgeRow({ count, onRendered }: { count: number; onRendered: Report }) {
  return (
    <Row id="CartBadge" level={2} note="liest count" onRendered={onRendered}>
      <output className="rctx-count">{count}</output>
    </Row>
  );
}

function BuyRow({ setCount, onClick, onRendered }: { setCount: SetCount; onClick: (isClick: boolean) => void; onRendered: Report }) {
  return (
    <Row id="BuyButton" level={2} note="nur setCount" onRendered={onRendered}>
      <button
        type="button"
        className="rctx-btn"
        onClick={() => {
          onClick(true);
          setCount((prev) => prev + 1);
        }}
      >
        Kaufen
      </button>
    </Row>
  );
}

function BadgeOne({ onRendered }: { onRendered: Report }) {
  return <BadgeRow count={useContext(CartContext)!.count} onRendered={onRendered} />;
}
function BuyOne(props: { onClick: (isClick: boolean) => void; onRendered: Report }) {
  return <BuyRow setCount={useContext(CartContext)!.setCount} {...props} />;
}
function BadgeTwo({ onRendered }: { onRendered: Report }) {
  return <BadgeRow count={useContext(CountContext)} onRendered={onRendered} />;
}
function BuyTwo(props: { onClick: (isClick: boolean) => void; onRendered: Report }) {
  return <BuyRow setCount={useContext(SetCountContext)!} {...props} />;
}

function SplitPage({ variant, onClick, onRendered }: StageProps<SplitVariant>) {
  const handlers = { onClick, onRendered };
  return (
    <>
      <Row id="Page" level={1} note="liest nichts" onRendered={onRendered} />
      {variant === 'one' ? <BadgeOne onRendered={onRendered} /> : <BadgeTwo onRendered={onRendered} />}
      {variant === 'one' ? <BuyOne {...handlers} /> : <BuyTwo {...handlers} />}
    </>
  );
}

// memo trennt den Baum vom Rahmen der Demo: Dessen Anzeige soll keine Renders im Baum auslösen.
const SplitStage = memo(function SplitStage(props: StageProps<SplitVariant>) {
  return (
    <CartProvider variant={props.variant} onRendered={props.onRendered}>
      <SplitPage {...props} />
    </CartProvider>
  );
});

const SPLIT_ORDER = ['CartProvider', 'Page', 'CartBadge', 'BuyButton'];

const SPLIT_CODE: Record<SplitVariant, string> = {
  one: `<CartContext value={{ count, setCount }}>
  {children}
</CartContext>

// CartBadge
const { count } = useContext(CartContext);
// BuyButton
const { setCount } = useContext(CartContext);`,
  two: `<CountContext value={count}>
  <SetCountContext value={setCount}>
    {children}
  </SetCountContext>
</CountContext>

// CartBadge
const count = useContext(CountContext);
// BuyButton
const setCount = useContext(SetCountContext);`,
};

export function ContextAufteilenDemo() {
  const [run, setRun] = useState(0);
  const [variant, setVariant] = useState<SplitVariant>('one');
  const { clicked, rendered, start, report } = useRenderLog();
  return (
    <MiniPlayground
      title="Ein Context oder zwei?"
      task="Tippe auf „Kaufen“. Wechsle dann auf zwei Contexts und vergleiche."
      onReset={() => {
        start(false);
        setVariant('one');
        setRun(run + 1);
      }}
      controls={
        <Segmented
          label="count und setCount liegen in"
          value={variant}
          onChange={(next) => {
            start(false);
            setVariant(next);
          }}
          options={[
            { value: 'one', label: 'einem Context' },
            { value: 'two', label: 'zwei Contexts' },
          ]}
        />
      }
      result={
        !clicked ? (
          <>Beim Start rendern alle. Wer rendert nach dem Klick neu?</>
        ) : (
          <>
            <strong>Neu: {names(SPLIT_ORDER, rendered)}.</strong>{' '}
            {variant === 'one' ? 'Der Knopf rendert mit, obwohl er count nicht anzeigt.' : 'Der Knopf nicht, denn setCount ist gleich geblieben.'}
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SPLIT_CODE[variant]} label="Gekürzter Code der Variante" /> }]}
    >
      <ul className="rctx-tree" data-rendered={rendered.join(' ')} aria-label="Komponentenbaum">
        <SplitStage key={`${run}-${variant}`} variant={variant} onClick={start} onRendered={report} />
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Ein neues Objekt als value ---------- */

type ValueVariant = 'text' | 'object' | 'memo';
type ObjectValue = { theme: string };

const TextContext = createContext('light');
const ObjectContext = createContext<ObjectValue>({ theme: 'light' });

function TextLabel({ onRendered }: { onRendered: Report }) {
  return <LabelRow theme={useContext(TextContext)} onRendered={onRendered} />;
}
function ObjectLabel({ onRendered }: { onRendered: Report }) {
  return <LabelRow theme={useContext(ObjectContext).theme} onRendered={onRendered} />;
}
function LabelRow({ theme, onRendered }: { theme: string; onRendered: Report }) {
  return (
    <Row id="ThemeLabel" level={2} note="liest den Context" onRendered={onRendered}>
      <output className="rctx-value">{theme}</output>
    </Row>
  );
}

// Diese memo-Komponente gehört zum Beispiel: Sie wird übersprungen, solange ihre Props gleich bleiben.
const MemoPage = memo(function MemoPage({ variant, onRendered }: { variant: ValueVariant; onRendered: Report }) {
  return (
    <>
      <Row id="Page" level={1} note="in memo" onRendered={onRendered} />
      {variant === 'text' ? <TextLabel onRendered={onRendered} /> : <ObjectLabel onRendered={onRendered} />}
    </>
  );
});

const ValueStage = memo(function ValueStage({ variant, onClick, onRendered }: StageProps<ValueVariant>) {
  const [open, setOpen] = useState(false);
  const theme = 'dark';
  const fresh = { theme };
  const kept = useMemo(() => ({ theme }), [theme]);
  const page = <MemoPage variant={variant} onRendered={onRendered} />;
  return (
    <>
      <Row id="App" level={0} note="rendert den Provider" onRendered={onRendered}>
        <button
          type="button"
          className="rctx-btn"
          onClick={() => {
            onClick(true);
            setOpen(!open);
          }}
        >
          Menü: {open ? 'auf' : 'zu'}
        </button>
      </Row>
      {variant === 'text' ? <TextContext value={theme}>{page}</TextContext> : <ObjectContext value={variant === 'object' ? fresh : kept}>{page}</ObjectContext>}
    </>
  );
});

const VALUE_ORDER = ['App', 'Page', 'ThemeLabel'];

const VALUE_WHY: Record<ValueVariant, string> = {
  text: 'Der Text "dark" ist gleich geblieben, also bleiben die Leser außen vor.',
  object: 'Das Objekt ist neu, obwohl dasselbe darin steht. Auch memo um Page hält das nicht auf.',
  memo: 'useMemo gibt dasselbe Objekt zurück, solange theme gleich bleibt.',
};

const VALUE_CODE: Record<ValueVariant, string> = {
  text: `<ThemeContext value={theme}>
  <Page />
</ThemeContext>`,
  object: `<ThemeContext value={{ theme }}>
  <Page />
</ThemeContext>`,
  memo: `const value = useMemo(() => ({ theme }), [theme]);

<ThemeContext value={value}>
  <Page />
</ThemeContext>`,
};

export function NeuesObjektDemo() {
  const [run, setRun] = useState(0);
  const [variant, setVariant] = useState<ValueVariant>('object');
  const { clicked, rendered, start, report } = useRenderLog();
  return (
    <MiniPlayground
      title="Neues Objekt als value"
      task="Das Menü hat mit dem Theme nichts zu tun. Öffne es mit jeder Art von value."
      onReset={() => {
        start(false);
        setVariant('object');
        setRun(run + 1);
      }}
      controls={
        <Segmented
          label="value ist"
          value={variant}
          onChange={(next) => {
            start(false);
            setVariant(next);
          }}
          options={[
            { value: 'object', label: '{ theme }' },
            { value: 'text', label: 'theme' },
            { value: 'memo', label: 'useMemo' },
          ]}
        />
      }
      result={
        !clicked ? (
          <>Das Theme bleibt die ganze Zeit dunkel. Rendert ThemeLabel trotzdem?</>
        ) : (
          <>
            <strong>Neu: {names(VALUE_ORDER, rendered)}.</strong> {VALUE_WHY[variant]}
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={VALUE_CODE[variant]} label="Der Provider in App" /> }]}
    >
      <ul className="rctx-tree" data-rendered={rendered.join(' ')} aria-label="Komponentenbaum">
        <ValueStage key={`${run}-${variant}`} variant={variant} onClick={start} onRendered={report} />
      </ul>
    </MiniPlayground>
  );
}
