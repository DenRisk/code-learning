'use client';

import { Component, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-fehler-abfangen.css';

// Drei kleine Demos zur Lektion „Fehler abfangen“. Die Fehler und die Error Boundaries sind echt.
// Jede Vorschau hat einen eigenen React-Root. So kann ein ungefangener Fehler nur die Vorschau leeren,
// nie die Seite, und die Fehler landen in der Demo statt in der Konsole.

interface OwnRootProps {
  /** Muss stabil sein (useMemo). Ein neues Element rendert den Root neu. */
  view: ReactNode;
  onCaught?: () => void;
  onUncaught?: () => void;
}

function OwnRoot({ view, onCaught, onUncaught }: OwnRootProps) {
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<Root | null>(null);
  const handlers = useRef({ onCaught, onUncaught });

  useEffect(() => {
    handlers.current = { onCaught, onUncaught };
  }, [onCaught, onUncaught]);

  useEffect(() => {
    const el = document.createElement('div');
    host.current?.append(el);
    const own = createRoot(el, {
      onCaughtError: () => handlers.current.onCaught?.(),
      onUncaughtError: () => handlers.current.onUncaught?.(),
    });
    root.current = own;
    return () => {
      root.current = null;
      el.remove();
      // Ein Root darf nicht abgebaut werden, während React noch rendert
      setTimeout(() => own.unmount());
    };
  }, []);

  useEffect(() => {
    root.current?.render(view);
  }, [view]);

  return <div ref={host} />;
}

interface BoundaryProps {
  fallback: (reset: () => void) => ReactNode;
  children: ReactNode;
}

class ErrorBoundary extends Component<BoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  reset = () => this.setState({ hasError: false });

  render() {
    return this.state.hasError ? this.props.fallback(this.reset) : this.props.children;
  }
}

/* ---------- 1. Ein Widget stürzt ab ---------- */

type Mode = 'none' | 'outer' | 'each';
const MODE_OPTIONS = [
  { value: 'none' as const, label: 'Keine' },
  { value: 'outer' as const, label: 'Eine außen' },
  { value: 'each' as const, label: 'Je Bereich' },
];

function Products() {
  return (
    <div className="rfa-widget">
      <strong>Produkte</strong>
      <span>Keyboard, Mouse, Monitor</span>
    </div>
  );
}

function Recommendations({ product }: { product?: { name: string } }) {
  // Bei kaputten Daten fehlt product: echter TypeError beim Rendern
  const { name } = product as { name: string };
  return (
    <div className="rfa-widget">
      <strong>Empfehlung</strong>
      <span>{name}</span>
    </div>
  );
}

function Cart() {
  const [count, setCount] = useState(2);
  return (
    <div className="rfa-widget">
      <strong>Warenkorb</strong>
      <span>{count} Artikel</span>
      <button type="button" className="rfa-btn rfa-btn--quiet" onClick={() => setCount(count + 1)}>
        +1 Artikel
      </button>
    </div>
  );
}

function Fallback({ children }: { children: ReactNode }) {
  return (
    <p className="rfa-fallback" role="alert">
      {children}
    </p>
  );
}

const LAMP = { name: 'Lamp' };

function Shop({ mode, broken }: { mode: Mode; broken: boolean }) {
  const recommendations = <Recommendations product={broken ? undefined : LAMP} />;
  const content = (
    <div className="rfa-shop">
      <Products />
      {mode === 'each' ? (
        <ErrorBoundary fallback={() => <Fallback>Gerade keine Empfehlung.</Fallback>}>{recommendations}</ErrorBoundary>
      ) : (
        recommendations
      )}
      <Cart />
    </div>
  );
  return mode === 'outer' ? (
    <ErrorBoundary fallback={() => <Fallback>Der Shop ist gerade gestört.</Fallback>}>{content}</ErrorBoundary>
  ) : (
    content
  );
}

const CRASH_RESULT: Record<Mode, ReactNode> = {
  none: 'Niemand fängt den Fehler. React entfernt den ganzen Shop.',
  outer: 'Die Boundary ersetzt alles, was in ihr steht. Auch Produkte und Warenkorb sind weg.',
  each: 'Nur die Empfehlung fehlt. Der Warenkorb zählt weiter.',
};

const CRASH_CODE: Record<Mode, string> = {
  none: `<Products />
<Recommendations />
<Cart />`,
  outer: `<ErrorBoundary fallback={<ShopError />}>
  <Products />
  <Recommendations />
  <Cart />
</ErrorBoundary>`,
  each: `<Products />
<ErrorBoundary fallback={<NoRecommendation />}>
  <Recommendations />
</ErrorBoundary>
<Cart />
// Products und Cart bekommen im echten Shop
// auch eine eigene Boundary`,
};

export function AbsturzDemo() {
  const [mode, setMode] = useState<Mode>('none');
  const [round, setRound] = useState(0);
  const [broken, setBroken] = useState(false);
  const [crashed, setCrashed] = useState(false);

  const restart = (next: Mode) => {
    setMode(next);
    setBroken(false);
    setCrashed(false);
    setRound(round + 1);
  };
  const view = useMemo(() => <Shop mode={mode} broken={broken} />, [mode, broken]);
  const onError = () => setCrashed(true);

  return (
    <MiniPlayground
      title="Ein Bereich stürzt ab"
      task="Löse den Fehler aus. Probiere danach die anderen Grenzen."
      onReset={() => restart('none')}
      controls={<Segmented label="Error Boundary" value={mode} options={MODE_OPTIONS} onChange={restart} />}
      result={crashed ? CRASH_RESULT[mode] : 'Alles läuft. Die Empfehlung bekommt gleich kaputte Daten.'}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CRASH_CODE[mode]} /> }]}
    >
      <div className="rfa-frame rfa-frame--shop">
        <OwnRoot key={round} view={view} onCaught={onError} onUncaught={onError} />
      </div>
      <button type="button" className="rfa-btn" onClick={() => (broken ? restart(mode) : setBroken(true))}>
        {broken ? 'Shop neu starten' : 'Fehler auslösen'}
      </button>
    </MiniPlayground>
  );
}

/* ---------- 2. Fängt die Boundary das? ---------- */

/** Eigene Klasse, damit der Listener am window nur Fehler dieser Demo anhält */
class DemoError extends Error {}

type Source = 'render' | 'effect' | 'handler' | 'timer' | 'transition';
const SOURCE_OPTIONS = [
  { value: 'render' as const, label: 'beim Rendern' },
  { value: 'effect' as const, label: 'im useEffect' },
  { value: 'handler' as const, label: 'im Klick-Handler' },
  { value: 'timer' as const, label: 'im Timer' },
  { value: 'transition' as const, label: 'in startTransition' },
];

function Risky({ source }: { source: Source }) {
  const [broken, setBroken] = useState(false);
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  if (source === 'render' && broken) throw new DemoError('render');

  useEffect(() => {
    if (source === 'effect' && broken) throw new DemoError('effect');
  }, [source, broken]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function handleClick() {
    if (source === 'handler') throw new DemoError('handler');
    if (source === 'timer') {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        throw new DemoError('timer');
      }, 50);
    } else if (source === 'transition') {
      startTransition(() => {
        throw new DemoError('transition');
      });
    } else setBroken(true);
  }

  return (
    <button type="button" className="rfa-btn" onClick={handleClick}>
      Fehler auslösen
    </button>
  );
}

const SOURCE_RESULT: Record<Source, ReactNode> = {
  render: 'React ruft die Komponente auf und bemerkt den Fehler selbst.',
  effect: 'Auch den Effect ruft React auf. Der Fehler geht an die Boundary.',
  handler: 'Beim Klick rendert React nicht. Die Oberfläche bleibt stehen, der Fehler geht an window.',
  timer: 'Den Timer ruft der Browser auf. React erfährt nichts davon.',
  transition: 'Fehler aus dem startTransition von useTransition gibt React an die Boundary.',
};

const SOURCE_CODE: Record<Source, string> = {
  render: `if (broken) throw new Error('…');
return <button onClick={() => setBroken(true)}>…`,
  effect: `useEffect(() => {
  if (broken) throw new Error('…');
}, [broken]);`,
  handler: `function handleClick() {
  throw new Error('…');
}`,
  timer: `function handleClick() {
  setTimeout(() => {
    throw new Error('…');
  }, 50);
}`,
  transition: `const [isPending, startTransition] = useTransition();

function handleClick() {
  startTransition(() => {
    throw new Error('…');
  });
}`,
};

export function FaengtSieDasDemo() {
  const [source, setSource] = useState<Source>('render');
  const [round, setRound] = useState(0);
  const [landed, setLanded] = useState<'none' | 'boundary' | 'window'>('none');

  useEffect(() => {
    const onWindowError = (e: ErrorEvent) => {
      if (!(e.error instanceof DemoError)) return;
      // Nur für die Demo: Sonst stünde der Fehler zusätzlich in der Konsole
      e.preventDefault();
      e.stopImmediatePropagation();
      setLanded('window');
    };
    window.addEventListener('error', onWindowError, true);
    return () => window.removeEventListener('error', onWindowError, true);
  }, []);

  const restart = (next: Source) => {
    setSource(next);
    setLanded('none');
    setRound((n) => n + 1);
  };

  const view = useMemo(
    () => (
      <ErrorBoundary
        fallback={(reset) => (
          <div className="rfa-row">
            <Fallback>Dieser Bereich ist gestört.</Fallback>
            <button
              type="button"
              className="rfa-btn rfa-btn--quiet"
              onClick={() => {
                reset();
                setLanded('none');
              }}
            >
              Zurück
            </button>
          </div>
        )}
      >
        <Risky source={source} />
      </ErrorBoundary>
    ),
    [source],
  );

  return (
    <MiniPlayground
      title="Fängt die Boundary das?"
      task="Wähle einen Ort, überlege kurz und löse dann den Fehler aus."
      onReset={() => restart('render')}
      controls={<Select label="Der Fehler entsteht" value={source} options={SOURCE_OPTIONS} onChange={restart} />}
      result={landed === 'none' ? 'Noch kein Fehler.' : SOURCE_RESULT[source]}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SOURCE_CODE[source]} /> }]}
    >
      <div className="rfa-frame rfa-frame--risky">
        <span className="rfa-label">Error Boundary</span>
        <OwnRoot key={round} view={view} onCaught={() => setLanded('boundary')} />
      </div>
      <Facts
        items={[
          {
            label: 'Boundary fängt ihn',
            value: landed === 'none' ? 'offen' : landed === 'boundary' ? 'ja' : 'nein',
            tone: landed === 'none' ? undefined : landed === 'boundary' ? 'good' : 'bad',
          },
          {
            label: 'Gemeldet an',
            value: landed === 'none' ? 'offen' : landed === 'boundary' ? <code>onCaughtError</code> : <code>window</code>,
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Zurücksetzen ---------- */

interface Product {
  id: number;
  name: string;
  price: number;
}
const KEYBOARD: Product = { id: 1, name: 'Keyboard', price: 4999 };
// Kaputte Daten: Der Preis fehlt, obwohl der Typ ihn verspricht
const MOUSE = { id: 2, name: 'Mouse' } as Product;

type ProductName = 'keyboard' | 'mouse';
const PRODUCT_OPTIONS = [
  { value: 'keyboard' as const, label: 'Keyboard' },
  { value: 'mouse' as const, label: 'Mouse (kaputt)' },
];

type Shown = 'product' | 'fallback';

function ProductPrice({ product, onShown }: { product: Product; onShown: (shown: Shown) => void }) {
  const price = product.price.toFixed(0);
  useEffect(() => onShown('product'), [onShown, product]);
  return (
    <p className="rfa-price">
      <strong>{product.name}</strong> kostet {price} Cent.
    </p>
  );
}

function RetryFallback({ onRetry, onShown }: { onRetry: () => void; onShown: (shown: Shown) => void }) {
  useEffect(() => onShown('fallback'), [onShown]);
  return (
    <div className="rfa-row">
      <Fallback>Preis nicht verfügbar.</Fallback>
      <button type="button" className="rfa-btn" onClick={onRetry}>
        Erneut versuchen
      </button>
    </div>
  );
}

export function ZuruecksetzenDemo() {
  const [name, setName] = useState<ProductName>('keyboard');
  const [withKey, setWithKey] = useState(false);
  const [shown, setShown] = useState<Shown>('product');
  const [caught, setCaught] = useState(0);
  const [round, setRound] = useState(0);
  const product = name === 'mouse' ? MOUSE : KEYBOARD;

  const view = useMemo(
    () => (
      <ErrorBoundary
        key={withKey ? product.id : 'fixed'}
        fallback={(reset) => <RetryFallback onRetry={reset} onShown={setShown} />}
      >
        <ProductPrice product={product} onShown={setShown} />
      </ErrorBoundary>
    ),
    [product, withKey],
  );

  let result: ReactNode = 'Der Preis ist da, die Boundary hat nichts zu tun.';
  if (shown === 'fallback') {
    if (name === 'keyboard') {
      result = (
        <>
          Das Keyboard ist in Ordnung. In der Boundary steht aber noch <code>hasError: true</code>.
        </>
      );
    } else {
      result = caught > 1 ? 'Gleiche Daten, gleicher Fehler. Erst andere Daten helfen.' : 'Der Preis fehlt, die Boundary zeigt den Fallback.';
    }
  }

  return (
    <MiniPlayground
      title="Die Boundary zurücksetzen"
      task="Wähle Mouse und wechsle zurück zu Keyboard. Einmal ohne, einmal mit key."
      onReset={() => {
        setName('keyboard');
        setWithKey(false);
        setShown('product');
        setCaught(0);
        setRound(round + 1);
      }}
      controls={
        <>
          <Segmented label="Produkt" value={name} options={PRODUCT_OPTIONS} onChange={setName} />
          <Toggle label="key={product.id} an der Boundary" checked={withKey} onChange={setWithKey} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              code={`<ErrorBoundary${withKey ? '\n  key={product.id}' : ''}
  fallback={(reset) => (
    <button onClick={reset}>Erneut versuchen</button>
  )}
>
  <ProductPrice product={product} />
</ErrorBoundary>`}
            />
          ),
        },
      ]}
    >
      <div className="rfa-frame rfa-frame--risky">
        <span className="rfa-label">Error Boundary</span>
        <OwnRoot key={round} view={view} onCaught={() => setCaught((n) => n + 1)} />
      </div>
      <Facts items={[{ label: 'Gefangene Fehler', value: String(caught) }]} />
    </MiniPlayground>
  );
}
