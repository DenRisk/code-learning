'use client';

import { lazy, Suspense, use, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { browser, flushSync } from 'react-dom';
import { hydrateRoot, type Root } from 'react-dom/client';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-ssr-hydration.css';

// Drei Demos zur Lektion „SSR und Hydration“. Jede hydriert mit echtem hydrateRoot einen kleinen eigenen Container.
// Die HTML-Texte hat renderToString (React 19.3.1) vorab aus denselben Komponenten erzeugt.
// Wer eine Komponente ändert, muss ihr HTML neu erzeugen, sonst entsteht ein echter Hydration-Fehler.

interface Island {
  box: RefObject<HTMLDivElement | null>;
  /** Wechselt bei jedem Neustart. Als key gesetzt, entsteht ein frischer Container mit dem Server-HTML. */
  run: number;
  /** Der Container, den React übernimmt. Er gehört nicht zum JSX der Demo. */
  container: () => Element | null;
  isHydrated: () => boolean;
  hydrate: (app: ReactNode, onRecoverableError: () => void) => void;
  restart: () => void;
}

function useIsland(): Island {
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<Root | null>(null);
  const [run, setRun] = useState(0);

  // Verlässt der Leser die Seite, wird auch die innere Root abgebaut. Erst danach, weil React hier noch arbeitet.
  useEffect(
    () => () => {
      const old = root.current;
      root.current = null;
      if (old) setTimeout(() => old.unmount(), 0);
    },
    [],
  );

  const container = () => box.current?.firstElementChild ?? null;

  return {
    box,
    run,
    container,
    isHydrated: () => root.current !== null,
    hydrate: (app, onRecoverableError) => {
      const target = container();
      if (target) root.current = hydrateRoot(target, app, { onRecoverableError });
    },
    restart: () => {
      root.current?.unmount();
      root.current = null;
      // Der neue Container muss sofort da sein, falls direkt wieder hydriert wird
      flushSync(() => setRun((n) => n + 1));
    },
  };
}

const inContainer = (html: string) => ({ __html: `<div>${html}</div>` });

/* ---------- 1. Klicks vor und nach der Hydration ---------- */

function BuyButton() {
  const [count, setCount] = useState(0);
  return (
    <div className="rhy-card">
      <p className="rhy-name">Keyboard, 49,99 €</p>
      <button type="button" className="rhy-btn" onClick={() => setCount(count + 1)}>
        Im Warenkorb: {count}
      </button>
    </div>
  );
}

const BUY_HTML =
  '<div class="rhy-card"><p class="rhy-name">Keyboard, 49,99 €</p><button type="button" class="rhy-btn">Im Warenkorb: <!-- -->0</button></div>';

const BUY_CODE = `function BuyButton() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      Im Warenkorb: {count}
    </button>
  );
}

// main.js, läuft beim Umschalten auf „Hydriert“
hydrateRoot(container, <BuyButton />);`;

export function FruehKlickenDemo() {
  const island = useIsland();
  const [state, setState] = useState<'html' | 'hydrated'>('html');
  const [early, setEarly] = useState(0);
  const [late, setLate] = useState(0);

  const reset = () => {
    island.restart();
    setState('html');
    setEarly(0);
    setLate(0);
  };

  return (
    <MiniPlayground
      title="Ab wann reagiert der Knopf?"
      task="Tippe erst auf „Im Warenkorb“. Hydriere dann und tippe noch einmal."
      onReset={reset}
      controls={
        <Segmented
          label="Stand der Seite"
          value={state}
          options={[
            { value: 'html', label: 'Nur HTML' },
            { value: 'hydrated', label: 'Hydriert' },
          ]}
          onChange={(next) => {
            if (next === 'html') return reset();
            island.hydrate(<BuyButton />, () => {});
            setState('hydrated');
          }}
        />
      }
      result={
        state === 'html' ? (
          early === 0 ? (
            <>Der Knopf kommt fertig aus dem Server-HTML. Er sieht schon richtig aus.</>
          ) : (
            <>Der Klick kommt im Browser an, aber es gibt noch keinen Handler. Der Zähler bleibt bei 0.</>
          )
        ) : late === 0 ? (
          <>React hat den vorhandenen Knopf übernommen. Der Zähler beginnt bei 0, frühe Klicks holt React nicht nach.</>
        ) : (
          <>Jetzt läuft der Handler, und der State ändert sich.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={BUY_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      {/* Zählt nur mit, ob ein Klick auf den Knopf ankam. Die innere React-App weiß davon nichts. */}
      <div
        onClickCapture={(e) => {
          if (!(e.target as HTMLElement).closest('button')) return;
          if (state === 'html') setEarly(early + 1);
          else setLate(late + 1);
        }}
      >
        <div key={island.run} ref={island.box} dangerouslySetInnerHTML={inContainer(BUY_HTML)} />
      </div>
      <Facts
        items={[
          { label: 'Klicks vor der Hydration', value: early },
          { label: 'Klicks danach', value: late },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Hydration-Fehler und drei Auswege ---------- */

type Fix = 'direct' | 'effect' | 'browser' | 'suppress';

const ORDERED_AT = '2026-09-09T08:15:00Z';

// Feste Zeitzone statt der echten, damit die Demo überall denselben Unterschied zeigt.
// Der Server hat mit UTC gerechnet, dort war es 08:15.
const formatTime = () =>
  new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' }).format(new Date(ORDERED_AT));

interface TimeProps {
  onReady: () => void;
}

function DirectTime({ onReady }: TimeProps) {
  useEffect(onReady, [onReady]);
  return <p className="rhy-time">{formatTime()}</p>;
}

function EffectTime({ onReady }: TimeProps) {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    setTime(formatTime());
    onReady();
  }, [onReady]);
  return <p className="rhy-time">{time ?? '–'}</p>;
}

function BrowserTime({ onReady }: TimeProps) {
  use(browser());
  return <DirectTime onReady={onReady} />;
}

function SuppressTime({ onReady }: TimeProps) {
  useEffect(onReady, [onReady]);
  return (
    <p className="rhy-time" suppressHydrationWarning>
      {formatTime()}
    </p>
  );
}

function OrderCard({ fix, onReady }: TimeProps & { fix: Fix }) {
  return (
    <div className="rhy-card">
      <p className="rhy-name">Bestellt um</p>
      {fix === 'direct' && <DirectTime onReady={onReady} />}
      {fix === 'effect' && <EffectTime onReady={onReady} />}
      {fix === 'browser' && (
        <Suspense fallback={<p className="rhy-time">lädt …</p>}>
          <BrowserTime onReady={onReady} />
        </Suspense>
      )}
      {fix === 'suppress' && <SuppressTime onReady={onReady} />}
    </div>
  );
}

const orderHtml = (time: string) => `<div class="rhy-card"><p class="rhy-name">Bestellt um</p>${time}</div>`;
const ORDER_HTML: Record<Fix, string> = {
  direct: orderHtml('<p class="rhy-time">08:15</p>'),
  effect: orderHtml('<p class="rhy-time">–</p>'),
  browser: orderHtml('<!--$!--><template data-dgst=""></template><p class="rhy-time">lädt …</p><!--/$-->'),
  suppress: orderHtml('<p class="rhy-time">08:15</p>'),
};

const BEFORE: Record<Fix, string> = {
  direct: 'Der Server hat in UTC gerechnet. Der Browser rechnet gleich mit Berliner Zeit.',
  effect: 'Der Server kennt die Zeitzone nicht und schickt einen Platzhalter.',
  browser: 'Der Server hat diese Komponente übersprungen und den Fallback geschickt.',
  suppress: 'Der Server hat in UTC gerechnet. Der Unterschied soll nur keine Meldung auslösen.',
};
const AFTER: Record<Fix, string> = {
  direct: 'Die Zeit stimmt, aber React hat das Server-HTML verworfen und die Karte neu gebaut.',
  effect: 'Der erste Render war gleich. Danach hat der Effect die richtige Zeit gesetzt.',
  browser: 'React hat nur den Fallback durch die richtige Zeit ersetzt.',
  suppress: 'Keine Meldung, aber die falsche Zeit vom Server bleibt stehen.',
};

const FIX_CODE: Record<Fix, string> = {
  direct: `// bewusst falsch
<p>{formatTime()}</p>`,
  effect: `const [time, setTime] = useState<string | null>(null);
useEffect(() => { setTime(formatTime()); }, []);

<p>{time ?? '–'}</p>`,
  browser: `function OrderTime() {
  use(browser());
  return <p>{formatTime()}</p>;
}

<Suspense fallback={<p>lädt …</p>}>
  <OrderTime />
</Suspense>`,
  suppress: `<p suppressHydrationWarning>{formatTime()}</p>`,
};

interface Outcome {
  kept: boolean | null;
  reported: boolean;
}
const NO_OUTCOME: Outcome = { kept: null, reported: false };

export function HydrationFehlerDemo() {
  const island = useIsland();
  const [fix, setFix] = useState<Fix>('direct');
  const [state, setState] = useState<'html' | 'hydrated'>('html');
  const [outcome, setOutcome] = useState<Outcome>(NO_OUTCOME);

  const backTo = (next: Fix) => {
    island.restart();
    setFix(next);
    setState('html');
    setOutcome(NO_OUTCOME);
  };

  const hydrate = () => {
    const box = island.container();
    const serverCard = box?.firstElementChild ?? null;
    island.hydrate(
      <OrderCard fix={fix} onReady={() => setOutcome((o) => ({ ...o, kept: box?.firstElementChild === serverCard }))} />,
      () => setOutcome((o) => ({ ...o, reported: true })),
    );
    setState('hydrated');
  };

  return (
    <MiniPlayground
      title="Server 08:15, Browser 10:15"
      task="Hydriere die Karte mit jeder der vier Fassungen."
      onReset={() => backTo('direct')}
      controls={
        <>
          <Select
            label="Fassung"
            value={fix}
            options={[
              { value: 'direct', label: 'Zeit direkt rendern (falsch)' },
              { value: 'effect', label: 'Im Effect umschalten' },
              { value: 'browser', label: 'use(browser())' },
              { value: 'suppress', label: 'suppressHydrationWarning' },
            ]}
            onChange={backTo}
          />
          <Segmented
            label="Stand der Seite"
            value={state}
            options={[
              { value: 'html', label: 'Server-HTML' },
              { value: 'hydrated', label: 'Hydriert' },
            ]}
            onChange={(next) => (next === 'html' ? backTo(fix) : hydrate())}
          />
        </>
      }
      result={state === 'html' ? BEFORE[fix] : AFTER[fix]}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FIX_CODE[fix]} label="Gekürzter Code der Fassung" /> }]}
    >
      <div key={`${fix}-${island.run}`} ref={island.box} dangerouslySetInnerHTML={inContainer(ORDER_HTML[fix])} />
      <Facts
        items={[
          {
            label: 'Karte vom Server',
            value: outcome.kept === null ? 'noch nicht hydriert' : outcome.kept ? 'übernommen' : 'neu gebaut',
            tone: outcome.kept === null ? undefined : outcome.kept ? 'good' : 'bad',
          },
          {
            label: 'Fehler gemeldet',
            value: outcome.kept === null ? '–' : outcome.reported ? 'ja' : 'nein',
            tone: outcome.kept === null ? undefined : outcome.reported ? 'bad' : 'good',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Jede Grenze hydriert für sich ---------- */

type Part = 'cart' | 'reviews';
type Level = 'html' | 'main' | 'all';

function PartButton({ part, label, onReady }: { part: Part; label: string; onReady: (part: Part) => void }) {
  const [count, setCount] = useState(0);
  useEffect(() => onReady(part), [part, onReady]);
  return (
    <button type="button" className="rhy-btn" onClick={() => setCount(count + 1)}>
      {label}: {count}
    </button>
  );
}

const PARTS_HTML =
  '<div class="rhy-card"><button type="button" class="rhy-btn">Im Warenkorb<!-- -->: <!-- -->0</button><!--$--><button type="button" class="rhy-btn">Bewertung hilfreich<!-- -->: <!-- -->0</button><!--/$--></div>';

const PARTS_CODE = `const Reviews = lazy(() => import('./Reviews'));

function ProductPage() {
  return (
    <>
      <CartButton />
      <Suspense fallback={<p>lädt …</p>}>
        <Reviews />
      </Suspense>
    </>
  );
}`;

export function ZweiGrenzenDemo() {
  const island = useIsland();
  const [level, setLevel] = useState<Level>('html');
  const [ready, setReady] = useState<Part[]>([]);
  const deliverReviews = useRef<() => void>(() => {});

  const goTo = (next: Level) => {
    const forward = level === 'html' || (level === 'main' && next === 'all');
    if (!forward || next === 'html') {
      island.restart();
      setReady([]);
    }
    if (next !== 'html' && !island.isHydrated()) {
      const onReady = (part: Part) => setReady((list) => (list.includes(part) ? list : [...list, part]));
      // Statt einer echten Datei: ein Promise, das die Demo selbst erfüllt
      const file = new Promise<{ default: typeof PartButton }>((resolve) => {
        deliverReviews.current = () => resolve({ default: PartButton });
      });
      const Reviews = lazy(() => file);
      island.hydrate(
        <div className="rhy-card">
          <PartButton part="cart" label="Im Warenkorb" onReady={onReady} />
          <Suspense fallback={<p className="rhy-name">lädt …</p>}>
            <Reviews part="reviews" label="Bewertung hilfreich" onReady={onReady} />
          </Suspense>
        </div>,
        () => {},
      );
    }
    if (next === 'all') deliverReviews.current();
    setLevel(next);
  };

  const status = (part: Part) => (ready.includes(part) ? 'hydriert' : 'nur HTML');

  return (
    <MiniPlayground
      title="Jede Grenze hydriert für sich"
      task="Tippe in jedem Stand auf beide Knöpfe."
      onReset={() => goTo('html')}
      controls={
        <Segmented
          label="Geladenes JavaScript"
          value={level}
          options={[
            { value: 'html', label: 'Keins' },
            { value: 'main', label: 'main.js' },
            { value: 'all', label: '+ reviews.js' },
          ]}
          onChange={goTo}
        />
      }
      result={
        level === 'html' ? (
          <>Beide Knöpfe sind sichtbar, keiner reagiert.</>
        ) : level === 'main' ? (
          <>Der Warenkorb reagiert schon. Der Code der Bewertungen fehlt noch, ihr HTML bleibt solange stehen.</>
        ) : (
          <>Der Code ist da, und React hat auch die Grenze um die Bewertungen hydriert.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PARTS_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div key={island.run} ref={island.box} dangerouslySetInnerHTML={inContainer(PARTS_HTML)} />
      <Facts
        items={[
          { label: 'Warenkorb', value: status('cart') },
          { label: 'Bewertungen', value: status('reviews') },
        ]}
      />
    </MiniPlayground>
  );
}
