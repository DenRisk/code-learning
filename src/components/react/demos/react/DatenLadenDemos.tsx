'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-daten-laden.css';

// Drei kleine Demos zur Lektion „Daten laden mit Effects“. Effects, Cleanup, Response und AbortController sind echt.
// Nur der Server ist nachgestellt: Ein Timer ersetzt das Netz, es geht keine Anfrage hinaus.

/** Antwortet nach `ms` mit einer echten Response. `null` heißt: keine Antwort, wie bei einem Netzwerkfehler. */
function fakeFetch(ms: number, respond: () => Response | null, signal: AbortSignal): Promise<Response> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => {
      const res = respond();
      if (res) resolve(res);
      else reject(new TypeError('Failed to fetch'));
    }, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

interface Product {
  id: number;
  name: string;
  price: number;
}
const PRODUCTS: Product[] = [
  { id: 1, name: 'Keyboard', price: 4999 },
  { id: 2, name: 'Mouse', price: 1999 },
  { id: 3, name: 'Monitor', price: 18900 },
];
const productName = (id: number) => PRODUCTS.find((p) => p.id === id)?.name ?? '';
const formatPrice = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

async function loadProduct(id: number, ms: number, signal: AbortSignal): Promise<Product> {
  const res = await fakeFetch(ms, () => new Response(JSON.stringify(PRODUCTS.find((p) => p.id === id))), signal);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ---------- 1. Vier Antworten, drei Zustände ---------- */

type Answer = 'filled' | 'empty' | 'notFound' | 'offline';
interface Review {
  id: number;
  text: string;
}
type ReviewsState = { status: 'loading' } | { status: 'error' } | { status: 'success'; reviews: Review[] };
type Status = ReviewsState['status'];

const ANSWERS: Record<Answer, { respond: () => Response | null; server: string; promise: string }> = {
  filled: {
    respond: () =>
      new Response(
        JSON.stringify([
          { id: 1, text: 'Leise und stabil.' },
          { id: 2, text: 'Gutes Tippgefühl.' },
        ]),
      ),
    server: '200, zwei Einträge',
    promise: 'erfüllt, ok: true',
  },
  empty: { respond: () => new Response('[]'), server: '200, leere Liste []', promise: 'erfüllt, ok: true' },
  notFound: { respond: () => new Response('{"error":"Not found"}', { status: 404 }), server: '404 Not Found', promise: 'erfüllt, ok: false' },
  offline: { respond: () => null, server: 'keine Antwort', promise: 'abgelehnt' },
};

async function loadReviews(answer: Answer, signal: AbortSignal): Promise<Review[]> {
  const res = await fakeFetch(700, ANSWERS[answer].respond, signal);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function Reviews({ answer, onStatus }: { answer: Answer; onStatus: (status: Status) => void }) {
  const [state, setState] = useState<ReviewsState>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadReviews(answer, signal).then(
      (reviews) => {
        if (!signal.aborted) setState({ status: 'success', reviews });
      },
      () => {
        if (!signal.aborted) setState({ status: 'error' });
      },
    );
    return () => controller.abort();
  }, [answer]);

  // Nur für die Anzeige unter der Karte
  useEffect(() => onStatus(state.status), [state.status, onStatus]);

  if (state.status === 'loading') return <p>Lädt …</p>;
  if (state.status === 'error') return <p>Bewertungen konnten nicht geladen werden.</p>;
  if (state.reviews.length === 0) return <p>Noch keine Bewertungen.</p>;
  return (
    <ul>
      {state.reviews.map((review) => (
        <li key={review.id}>{review.text}</li>
      ))}
    </ul>
  );
}

const REVIEWS_CODE = `if (state.status === 'loading')
  return <p>Lädt …</p>;
if (state.status === 'error')
  return <p>Bewertungen konnten nicht …</p>;
if (state.reviews.length === 0)
  return <p>Noch keine Bewertungen.</p>;

return <ul>…</ul>;`;

const REVIEWS_RESULT: Record<Answer, string> = {
  filled: 'Der Normalfall: Die Antwort ist da und enthält Einträge.',
  empty: 'Eine leere Liste ist eine gelungene Antwort. Sie braucht nur einen eigenen Text.',
  notFound: 'Das Promise von fetch ist erfüllt. Erst die Prüfung von res.ok macht daraus einen Fehler.',
  offline: 'Ohne Antwort lehnt fetch selbst ab.',
};

export function LadezustaendeDemo() {
  const [answer, setAnswer] = useState<Answer>('filled');
  const [run, setRun] = useState(0);
  const [status, setStatus] = useState<Status>('loading');
  const done = status !== 'loading';

  function start(next: Answer) {
    setAnswer(next);
    setRun(run + 1);
    setStatus('loading');
  }

  return (
    <MiniPlayground
      title="Vier Antworten eines Servers"
      task="Wähle, was der nachgestellte Server antwortet. Jede Wahl lädt neu."
      onReset={() => start('filled')}
      controls={
        <Segmented
          label="Der Server schickt"
          value={answer}
          onChange={start}
          options={[
            { value: 'filled', label: 'Liste' },
            { value: 'empty', label: 'leer' },
            { value: 'notFound', label: '404' },
            { value: 'offline', label: 'nichts' },
          ]}
        />
      }
      result={done ? REVIEWS_RESULT[answer] : 'Die Anfrage läuft.'}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={REVIEWS_CODE} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rdl-card rdl-reviews">
        <p className="rdl-label">Bewertungen zu Keyboard</p>
        <Reviews key={run} answer={answer} onStatus={setStatus} />
      </div>
      <div className="rdl-facts">
        <Facts
          items={[
            { label: 'Server', value: done ? ANSWERS[answer].server : '…' },
            { label: 'Promise von fetch', value: done ? ANSWERS[answer].promise : 'offen' },
            { label: 'state.status', value: status },
          ]}
        />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Race Condition ---------- */

type Cleanup = 'none' | 'ignore' | 'abort';
type RequestStatus = 'waiting' | 'running' | 'shown' | 'ignored' | 'aborted';
interface RequestInfo {
  no: number;
  status: RequestStatus;
}
type Requests = Record<number, RequestInfo>;
type Report = (productId: number, no: number, status: RequestStatus) => void;

/** Beispielzeiten in Millisekunden. Die zweite Auswahl folgt kurz nach der ersten. */
const SECOND_CLICK = 300;
const DURATION: Record<number, number> = { 1: 1800, 2: 600 };
const NO_REQUESTS: Requests = {};

interface RaceDetailsProps {
  productId: number;
  cleanup: Cleanup;
  /** Beendet alles, wenn die Demo neu startet oder verschwindet. Gehört nicht zum gezeigten Code. */
  session: AbortSignal;
  report: Report;
  nextNo: () => number;
}

function RaceDetails({ productId, cleanup, session, report, nextNo }: RaceDetailsProps) {
  const [product, setProduct] = useState<Product | null>(null);
  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();
    const signal = cleanup === 'abort' ? AbortSignal.any([controller.signal, session]) : session;
    const no = nextNo();
    report(productId, no, 'running');

    loadProduct(productId, DURATION[productId], signal).then(
      (result) => {
        if (cleanup === 'ignore' && ignore) {
          report(productId, no, 'ignored');
          return;
        }
        setProduct(result); // ohne Cleanup darf hier auch eine alte Antwort schreiben
        report(productId, no, 'shown');
      },
      () => {
        if (!session.aborted) report(productId, no, 'aborted');
      },
    );
    return () => {
      ignore = true;
      controller.abort();
    };
  }, [productId, cleanup, session, report, nextNo]);
  return <p className="rdl-value">{product ? product.name : 'Lädt …'}</p>;
}

const RACE_CODE: Record<Cleanup, string> = {
  none: `useEffect(() => {
  loadProduct(productId).then(setProduct);
}, [productId]);`,
  ignore: `useEffect(() => {
  let ignore = false;
  loadProduct(productId).then((result) => {
    if (!ignore) setProduct(result);
  });
  return () => {
    ignore = true;
  };
}, [productId]);`,
  abort: `useEffect(() => {
  const controller = new AbortController();
  loadProduct(productId, controller.signal)
    .then(setProduct, () => {
      if (controller.signal.aborted) return;
      showError();
    });
  return () => controller.abort();
}, [productId]);`,
};

function requestText(id: number, info: RequestInfo | undefined, requests: Requests): string {
  switch (info?.status) {
    case 'running':
      return 'läuft';
    case 'shown':
      return id === 1 && requests[2]?.status === 'shown' ? 'überschreibt Mouse' : 'angezeigt';
    case 'ignored':
      return 'ignoriert';
    case 'aborted':
      return 'abgebrochen';
    default:
      return 'wartet';
  }
}

export function RaceConditionDemo() {
  const [cleanup, setCleanup] = useState<Cleanup>('none');
  const [productId, setProductId] = useState<number | null>(null);
  const [session, setSession] = useState<AbortController | null>(null);
  const [requests, setRequests] = useState<Requests>(NO_REQUESTS);
  const counter = useRef(0);
  const nextNo = useCallback(() => ++counter.current, []);

  // Es zählt nur die neueste Anfrage je Produkt: StrictMode startet in der Entwicklung zwei
  const report = useCallback<Report>((id, no, status) => {
    setRequests((prev) => (prev[id] && prev[id].no > no ? prev : { ...prev, [id]: { no, status } }));
  }, []);

  // Die zweite Auswahl. Das Cleanup beendet auch die Anfragen der alten Sitzung.
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => setProductId(2), SECOND_CLICK);
    return () => clearTimeout(timer);
  }, [session]);
  useEffect(() => () => session?.abort(), [session]);

  function restart(next: Cleanup, begin: boolean) {
    session?.abort();
    setCleanup(next);
    setRequests(NO_REQUESTS);
    setProductId(begin ? 1 : null);
    setSession(begin ? new AbortController() : null);
  }

  const first = requests[1]?.status;
  const finished = requests[2]?.status === 'shown' && first !== undefined && first !== 'running';

  return (
    <MiniPlayground
      title="Zwei Anfragen überholen sich"
      task="Starte den Ablauf mit jeder der drei Varianten."
      onReset={() => restart('none', false)}
      controls={
        <Segmented
          label="Cleanup im Effect"
          value={cleanup}
          onChange={(next) => restart(next, false)}
          options={[
            { value: 'none', label: 'keins' },
            { value: 'ignore', label: 'ignore' },
            { value: 'abort', label: 'abort()' },
          ]}
        />
      }
      result={
        productId === null ? (
          <>Keyboard braucht im nachgestellten Server dreimal so lange wie Mouse.</>
        ) : !finished ? (
          <>Die Anfragen laufen.</>
        ) : cleanup === 'none' ? (
          <>
            <strong>Falsch:</strong> Gewählt ist Mouse, angezeigt wird Keyboard. Die alte Antwort kam zuletzt.
          </>
        ) : cleanup === 'ignore' ? (
          <>
            <strong>Richtig:</strong> Die Antwort für Keyboard kam an, wurde aber verworfen.
          </>
        ) : (
          <>
            <strong>Richtig:</strong> Beim Wechsel wurde die Anfrage für Keyboard abgebrochen.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={RACE_CODE[cleanup]} label="Gekürzter Code der Demo" /> }]}
    >
      <button type="button" className="rdl-btn" onClick={() => restart(cleanup, true)}>
        Keyboard, dann schnell Mouse wählen
      </button>
      <div className="rdl-pair rdl-top">
        <div className="rdl-card">
          <p className="rdl-label">Gewählt</p>
          <p className="rdl-value">{productId === null ? 'nichts' : productName(productId)}</p>
        </div>
        <div className="rdl-card" data-wrong={finished && cleanup === 'none'}>
          <p className="rdl-label">Angezeigt</p>
          {session && productId !== null ? (
            <RaceDetails productId={productId} cleanup={cleanup} session={session.signal} report={report} nextNo={nextNo} />
          ) : (
            <p className="rdl-value">nichts</p>
          )}
        </div>
      </div>
      <ul className="rdl-requests" aria-label="Anfragen auf der Zeitachse">
        {[1, 2].map((id) => (
          <li key={id}>
            <span className="rdl-request">
              <span>Anfrage {productName(id)}</span>
              <strong>{requestText(id, requests[id], requests)}</strong>
            </span>
            <span className="rdl-track" aria-hidden="true">
              <span className="rdl-bar" data-id={id}>
                <span className="rdl-fill" data-status={requests[id]?.status ?? 'waiting'} />
              </span>
            </span>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Wechsel: alte Daten oder Ladeanzeige ---------- */

type Mode = 'old' | 'key' | 'stale';

function SwitchDetails({ productId, mode, onLoaded }: { productId: number; mode: Mode; onLoaded: (id: number) => void }) {
  const [product, setProduct] = useState<Product | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadProduct(productId, 1200, signal).then(
      (result) => {
        if (signal.aborted) return;
        setProduct(result);
        onLoaded(result.id);
      },
      () => {}, // Dieser Server antwortet immer, hier landet nur der Abbruch
    );
    return () => controller.abort();
  }, [productId, onLoaded]);

  if (!product) return <p className="rdl-value">Lädt …</p>;
  const isStale = mode === 'stale' && product.id !== productId;
  return (
    <div className="rdl-product" data-stale={isStale} aria-busy={isStale}>
      <p className="rdl-value">{product.name}</p>
      <p>{formatPrice(product.price)}</p>
      {isStale && <p className="rdl-hint">Wird aktualisiert …</p>}
    </div>
  );
}

const SWITCH_CODE: Record<Mode, string> = {
  old: `<ProductDetails productId={productId} />`,
  key: `<ProductDetails
  key={productId}
  productId={productId}
/>`,
  stale: `const isStale = product.id !== productId;

<article aria-busy={isStale}>
  <h2>{product.name}</h2>
  {isStale && <p>Wird aktualisiert …</p>}
</article>`,
};

export function WechselDemo() {
  const [productId, setProductId] = useState(1);
  const [mode, setMode] = useState<Mode>('old');
  const [run, setRun] = useState(0);
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const pending = loadedId !== productId;

  return (
    <MiniPlayground
      title="Was steht beim Wechsel da?"
      task="Wechsle das Produkt und achte auf die Karte."
      onReset={() => {
        setProductId(1);
        setMode('old');
        setRun(run + 1);
        setLoadedId(null);
      }}
      controls={
        <>
          <Segmented
            label="Während der Anfrage"
            value={mode}
            onChange={(next) => {
              setMode(next);
              setRun(run + 1);
              setLoadedId(null);
            }}
            options={[
              { value: 'old', label: 'nichts tun' },
              { value: 'key', label: 'mit key' },
              { value: 'stale', label: 'markieren' },
            ]}
          />
          <Segmented
            label="Produkt"
            value={String(productId)}
            onChange={(next) => setProductId(Number(next))}
            options={PRODUCTS.map((p) => ({ value: String(p.id), label: p.name }))}
          />
        </>
      }
      result={
        loadedId === null ? (
          <>Das erste Produkt lädt.</>
        ) : !pending ? (
          <>Gewählt und angezeigt ist {productName(productId)}. Wechsle jetzt das Produkt.</>
        ) : mode === 'old' ? (
          <>
            Gewählt ist {productName(productId)}, in der Karte steht noch {productName(loadedId)}. Niemand sieht, dass geladen wird.
          </>
        ) : mode === 'key' ? (
          <>Der neue key erzeugt eine neue Instanz. Sie beginnt mit der Ladeanzeige.</>
        ) : (
          <>{productName(loadedId)} bleibt lesbar, ist aber als veraltet erkennbar.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SWITCH_CODE[mode]} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rdl-card rdl-switch">
        <SwitchDetails key={mode === 'key' ? `${run}-${productId}` : run} productId={productId} mode={mode} onLoaded={setLoadedId} />
      </div>
    </MiniPlayground>
  );
}
