'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-tanstack-query.css';

// Drei kleine Demos zur Lektion „Server State mit TanStack Query“. Die Bibliothek ist nicht installiert:
// Der Cache unten ist ein vereinfachtes Modell nach der Doku von TanStack Query 5. Timer ersetzen das Netz, es geht keine
// Anfrage hinaus. Die Komponenten darüber sind echtes React.

/* ---------- Modell des Caches ---------- */

type QueryKey = readonly (string | number)[];
/** Gleicher Inhalt, gleicher Eintrag */
const hashKey = (key: QueryKey) => JSON.stringify(key);

interface EntryView<T> {
  hash: string;
  data: T | undefined;
  /** Zählt gelungene Antworten */
  version: number;
  fetching: boolean;
  stale: boolean;
  observers: number;
}
interface Snapshot<T> {
  entries: readonly EntryView<T>[];
  requests: number;
}
interface Timers {
  request?: ReturnType<typeof setTimeout>;
  stale?: ReturnType<typeof setTimeout>;
  gc?: ReturnType<typeof setTimeout>;
  /** Die queryFn der letzten Anfrage, für das erneute Laden */
  queryFn?: () => unknown;
  onSettled: (() => void)[];
}
interface ModelOptions {
  /** Millisekunden, wie in der Bibliothek */
  staleTime: number;
  gcTime: number;
  /** Dauer jeder nachgestellten Anfrage */
  delay: number;
}

class QueryModel<T> {
  private readonly initial: Snapshot<T>;
  private snapshot: Snapshot<T>;
  private listeners = new Set<() => void>();
  private timers = new Map<string, Timers>();

  constructor(
    private readonly options: ModelOptions,
    seed?: { queryKey: QueryKey; data: T },
  ) {
    this.initial = {
      requests: 0,
      entries: seed ? [{ hash: hashKey(seed.queryKey), data: seed.data, version: 1, fetching: false, stale: false, observers: 0 }] : [],
    };
    this.snapshot = this.initial;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  getSnapshot = () => this.snapshot;

  private publish(next: Snapshot<T>) {
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
  }
  private find(hash: string) {
    return this.snapshot.entries.find((entry) => entry.hash === hash);
  }
  private patch(hash: string, change: Partial<EntryView<T>>) {
    this.publish({ ...this.snapshot, entries: this.snapshot.entries.map((entry) => (entry.hash === hash ? { ...entry, ...change } : entry)) });
  }
  private timersOf(hash: string): Timers {
    let timers = this.timers.get(hash);
    if (!timers) {
      timers = { onSettled: [] };
      this.timers.set(hash, timers);
    }
    return timers;
  }

  /** Eine Komponente mit useQuery erscheint. Die Rückgabe meldet sie wieder ab. */
  observe(queryKey: QueryKey, queryFn: () => T): () => void {
    const hash = hashKey(queryKey);
    const timers = this.timersOf(hash);
    clearTimeout(timers.gc);
    const entry = this.find(hash);
    if (entry) this.patch(hash, { observers: entry.observers + 1 });
    else {
      const created: EntryView<T> = { hash, data: undefined, version: 0, fetching: false, stale: true, observers: 1 };
      this.publish({ ...this.snapshot, entries: [...this.snapshot.entries, created] });
    }
    // Beim Einhängen: laden, wenn Daten fehlen oder veraltet sind
    if (!entry || entry.data === undefined || entry.stale) this.fetch(hash, queryFn);
    else timers.queryFn ??= queryFn;

    return () => {
      const current = this.find(hash);
      if (!current) return;
      this.patch(hash, { observers: Math.max(0, current.observers - 1) });
      this.scheduleGc(hash);
    };
  }

  /** Läuft schon eine Anfrage für den Eintrag, wird sie geteilt. */
  private fetch(hash: string, queryFn: () => T) {
    const timers = this.timersOf(hash);
    if (this.find(hash)?.fetching) return;
    timers.queryFn = queryFn;
    this.publish({ ...this.snapshot, requests: this.snapshot.requests + 1 });
    this.patch(hash, { fetching: true });
    timers.request = setTimeout(() => {
      const version = (this.find(hash)?.version ?? 0) + 1;
      this.patch(hash, { data: queryFn(), version, fetching: false, stale: this.options.staleTime === 0 });
      if (this.options.staleTime > 0 && Number.isFinite(this.options.staleTime)) {
        clearTimeout(timers.stale);
        timers.stale = setTimeout(() => this.patch(hash, { stale: true }), this.options.staleTime);
      }
      this.scheduleGc(hash);
      timers.onSettled.splice(0).forEach((done) => done());
    }, this.options.delay);
  }

  /** gcTime läuft erst, wenn keine Komponente den Eintrag mehr benutzt. */
  private scheduleGc(hash: string) {
    const timers = this.timersOf(hash);
    clearTimeout(timers.gc);
    if (this.find(hash)?.observers !== 0) return;
    if (!Number.isFinite(this.options.gcTime)) return;
    timers.gc = setTimeout(() => {
      const entry = this.find(hash);
      if (!entry || entry.observers > 0 || entry.fetching) return;
      clearTimeout(timers.stale);
      this.timers.delete(hash);
      this.publish({ ...this.snapshot, entries: this.snapshot.entries.filter((other) => other.hash !== hash) });
    }, this.options.gcTime);
  }

  /** Das Fenster bekommt wieder den Fokus: benutzte, veraltete Einträge laden neu. */
  focus() {
    for (const entry of this.snapshot.entries) {
      const queryFn = this.timers.get(entry.hash)?.queryFn;
      if (entry.observers > 0 && entry.stale && queryFn) this.fetch(entry.hash, queryFn as () => T);
    }
  }

  /** Markiert den Eintrag als veraltet. Wird er gerade benutzt, lädt er sofort neu. */
  invalidate(queryKey: QueryKey): Promise<void> {
    const hash = hashKey(queryKey);
    const entry = this.find(hash);
    if (!entry) return Promise.resolve();
    const timers = this.timersOf(hash);
    clearTimeout(timers.stale);
    this.patch(hash, { stale: true });
    const { queryFn } = timers;
    if (entry.observers === 0 || !queryFn) return Promise.resolve();
    return new Promise((resolve) => {
      timers.onSettled.push(resolve);
      this.fetch(hash, queryFn as () => T);
    });
  }

  /** Beendet alle Timer und beginnt von vorn. */
  reset() {
    for (const timers of this.timers.values()) {
      clearTimeout(timers.request);
      clearTimeout(timers.stale);
      clearTimeout(timers.gc);
    }
    this.timers.clear();
    this.publish(this.initial);
  }
}

function useModelSnapshot<T>(client: QueryModel<T>) {
  return useSyncExternalStore(client.subscribe, client.getSnapshot, client.getSnapshot);
}

/** Entspricht useQuery, nur mit dem Modell statt der Bibliothek. queryFn muss stabil sein. */
function useModelQuery<T>(client: QueryModel<T>, hash: string, queryFn: () => T) {
  const snapshot = useModelSnapshot(client);
  useEffect(() => client.observe(JSON.parse(hash) as QueryKey, queryFn), [client, hash, queryFn]);
  const entry = snapshot.entries.find((e) => e.hash === hash);
  return { data: entry?.data, isPending: entry?.data === undefined, isFetching: entry?.fetching ?? false };
}

/** Räumt die Timer eines Modells auf, wenn die Demo ein neues bekommt oder verschwindet. */
function useCleanupModel<T>(client: QueryModel<T>) {
  useEffect(() => () => client.reset(), [client]);
}

const formatPrice = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

/* ---------- 1. Zustände eines Eintrags ---------- */

type Stale = '0' | '5';
const GC_SECONDS = 6;
const STOCK_HASH = hashKey(['stock', 1]);

/** Auf dem Server sinkt der Bestand mit jeder Antwort um eins. So sind neue Daten zu erkennen. */
function createStock(stale: Stale) {
  let stock = 13;
  return {
    client: new QueryModel<number>({ staleTime: Number(stale) * 1000, gcTime: GC_SECONDS * 1000, delay: 1500 }),
    loadStock: () => (stock = stock > 1 ? stock - 1 : 12),
  };
}

function StockPage({ client, loadStock }: ReturnType<typeof createStock>) {
  const { data, isPending, isFetching } = useModelQuery(client, STOCK_HASH, loadStock);
  if (isPending) return <p className="rtq-value">Lädt …</p>;
  return (
    <>
      <p className="rtq-value">Noch {data} Stück</p>
      {isFetching && <p>Wird aktualisiert …</p>}
    </>
  );
}

interface LampsProps {
  label: string;
  options: readonly string[];
  value: string;
  /** Restzeit des leuchtenden Felds, als ablaufender Balken */
  seconds?: number;
  /** Zusatz hinter den Feldern */
  extra?: string;
}

function Lamps({ label, options, value, seconds, extra }: LampsProps) {
  return (
    <div className="rtq-lamps">
      <dt>{label}</dt>
      <dd>
        <span className="sr-only">{value}</span>
        {options.map((option) => (
          <span key={option} aria-hidden="true" className="rtq-lamp" data-on={option === value}>
            {option}
            {option === value && seconds !== undefined && <span className="rtq-drain" style={{ animationDuration: `${seconds}s` }} />}
          </span>
        ))}
        {extra && <span className="rtq-count">{extra}</span>}
      </dd>
    </div>
  );
}

const STATES_CODE = `const { data, isPending, isFetching } =
  useQuery({
    queryKey: ['stock', 1],
    queryFn: () => loadStock(1),
    staleTime: 0, // oder 5_000
    gcTime: 6_000,
  });

if (isPending) return <p>Lädt …</p>;
return (
  <>
    <p>Noch {data} Stück</p>
    {isFetching && <p>Wird aktualisiert …</p>}
  </>
);`;

export function CacheZustaendeDemo() {
  const [stale, setStale] = useState<Stale>('0');
  const [open, setOpen] = useState(false);
  const [model, setModel] = useState(() => createStock('0'));
  const { client, loadStock } = model;
  const { entries, requests } = useModelSnapshot(client);
  useCleanupModel(client);
  const entry = entries[0];

  function restart(next: Stale) {
    setStale(next);
    setOpen(false);
    setModel(createStock(next));
  }

  return (
    <MiniPlayground
      title="Ein Eintrag im Cache"
      task={
        <>
          Vereinfachtes Modell, <code>gcTime</code>: {GC_SECONDS} Sekunden. Öffne die Seite, verlasse sie und komm zurück.
        </>
      }
      onReset={() => restart('0')}
      controls={
        <Segmented
          label="staleTime"
          value={stale}
          onChange={restart}
          options={[
            { value: '0', label: '0 (Standard)' },
            { value: '5', label: '5 Sekunden' },
          ]}
        />
      }
      result={
        !entry ? (
          requests === 0 ? (
            <>Der Cache ist leer. Der erste Besuch muss laden.</>
          ) : (
            <>
              Die <code>gcTime</code> ist um, der Eintrag ist gelöscht. Der nächste Besuch beginnt mit „Lädt …“.
            </>
          )
        ) : entry.observers === 0 ? (
          <>Niemand benutzt den Eintrag. Er bleibt noch kurz liegen, ob frisch oder veraltet.</>
        ) : entry.data === undefined ? (
          <>
            Noch keine Daten: <code>isPending</code> und <code>isFetching</code> sind <code>true</code>.
          </>
        ) : entry.fetching ? (
          <>
            Alte Daten sofort, neue im Hintergrund: Nur <code>isFetching</code> ist <code>true</code>.
          </>
        ) : entry.stale ? (
          <>Veraltet heißt nicht gelöscht. Erst der nächste Anlass lädt neu.</>
        ) : (
          <>Frisch: Weder Zurückkehren noch Tab-Wechsel startet einen Request.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={STATES_CODE} label="Derselbe Ablauf mit TanStack Query" /> }]}
    >
      <div className="rtq-pair">
        <button type="button" className="rtq-btn" onClick={() => setOpen(!open)}>
          {open ? 'Seite verlassen' : 'Seite öffnen'}
        </button>
        <button type="button" className="rtq-btn" onClick={() => client.focus()}>
          Zum Tab zurück
        </button>
      </div>
      <div className="rtq-card rtq-page" data-closed={!open}>
        <p className="rtq-label">{open ? 'Produktseite: Keyboard' : 'Andere Seite'}</p>
        {open ? <StockPage client={client} loadStock={loadStock} /> : <p>Der Bestand wird hier nicht gebraucht.</p>}
      </div>
      <dl className="rtq-state">
        <Lamps
          label="Eintrag"
          options={['fehlt', 'aktiv', 'inaktiv']}
          value={!entry ? 'fehlt' : entry.observers > 0 ? 'aktiv' : 'inaktiv'}
          seconds={entry?.observers === 0 && !entry.fetching ? GC_SECONDS : undefined}
        />
        <Lamps
          label="Daten"
          options={['keine', 'frisch', 'veraltet']}
          value={entry?.data === undefined ? 'keine' : entry.stale ? 'veraltet' : 'frisch'}
          seconds={entry?.data !== undefined && !entry.stale ? 5 : undefined}
        />
        <Lamps label="Request" options={['ruht', 'läuft']} value={entry?.fetching ? 'läuft' : 'ruht'} extra={`bisher ${requests}`} />
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 2. Der Key bestimmt den Eintrag ---------- */

type KeyMode = 'id' | 'noId';
type Second = '1' | '2';
const NAMES: Record<number, string> = { 1: 'Keyboard', 2: 'Mouse' };
// Feste Funktionen je ID, damit der Effect nicht bei jedem Render neu läuft
const LOAD_NAME: Record<number, () => string> = { 1: () => NAMES[1], 2: () => NAMES[2] };
const createNames = () => new QueryModel<string>({ staleTime: 60_000, gcTime: Infinity, delay: 900 });
const productKey = (mode: KeyMode, id: number): QueryKey => (mode === 'id' ? ['product', id] : ['product']);
const showKey = (hash: string) => hash.replaceAll('"', "'").replaceAll(',', ', ');

function ProductCard({ client, place, id, mode }: { client: QueryModel<string>; place: string; id: number; mode: KeyMode }) {
  const { data } = useModelQuery(client, hashKey(productKey(mode, id)), LOAD_NAME[id]);
  return (
    <div className="rtq-card" data-wrong={data !== undefined && data !== NAMES[id]}>
      <p className="rtq-label">
        {place}, ID {id}
      </p>
      <p className="rtq-value">{data ?? 'Lädt …'}</p>
    </div>
  );
}

const KEY_CODE: Record<KeyMode, string> = {
  id: `useQuery({
  queryKey: ['product', id],
  queryFn: () => loadProduct(id),
});`,
  noId: `useQuery({
  queryKey: ['product'], // id fehlt
  queryFn: () => loadProduct(id),
});`,
};

export function QueryKeyDemo() {
  const [mode, setMode] = useState<KeyMode>('id');
  const [second, setSecond] = useState<Second>('1');
  const [client, setClient] = useState(createNames);
  const { entries, requests } = useModelSnapshot(client);
  useCleanupModel(client);
  const done = entries.length > 0 && entries.every((entry) => entry.data !== undefined);

  function restart(nextMode: KeyMode, nextSecond: Second) {
    setMode(nextMode);
    setSecond(nextSecond);
    setClient(createNames());
  }

  return (
    <MiniPlayground
      title="Ein Key, ein Eintrag"
      task="Vereinfachtes Modell. Jede Wahl beginnt mit leerem Cache."
      onReset={() => restart('id', '1')}
      controls={
        <>
          <Segmented
            label="queryKey"
            value={mode}
            onChange={(next) => restart(next, second)}
            options={[
              { value: 'id', label: "['product', id]" },
              { value: 'noId', label: "['product']" },
            ]}
          />
          <Segmented
            label="Die Seitenleiste zeigt"
            value={second}
            onChange={(next) => restart(mode, next)}
            options={[
              { value: '1', label: 'auch ID 1' },
              { value: '2', label: 'ID 2' },
            ]}
          />
        </>
      }
      result={
        !done ? (
          <>Beide Komponenten fragen gleichzeitig.</>
        ) : mode === 'id' && second === '1' ? (
          <>Zwei Komponenten, ein Key: Sie teilen sich Request und Daten.</>
        ) : mode === 'id' ? (
          <>Zwei Keys: Jedes Produkt hat einen eigenen Eintrag.</>
        ) : second === '1' ? (
          <>Das klappt nur, weil beide zufällig dasselbe Produkt zeigen. Wähle jetzt ID 2.</>
        ) : (
          <>
            <strong>Falsch:</strong> Der Cache kennt die ID nicht. Die Seitenleiste bekommt das Keyboard statt der Mouse.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={KEY_CODE[mode]} label="Derselbe Key mit TanStack Query" /> }]}
    >
      <div className="rtq-pair">
        <ProductCard client={client} place="Seite" id={1} mode={mode} />
        <ProductCard client={client} place="Leiste" id={Number(second)} mode={mode} />
      </div>
      <Facts
        items={[
          ...entries.map((entry) => ({ label: <code>{showKey(entry.hash)}</code>, value: entry.data ?? 'lädt …' })),
          { label: 'Requests', value: requests },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Speichern und invalidieren ---------- */

type AfterSave = 'nothing' | 'invalidate';
const PRICES = [4999, 4499, 3999];
const PRICE_KEY: QueryKey = ['product', 1];
const PRICE_HASH = hashKey(PRICE_KEY);

/** Die Seite hat ihren Preis schon geladen. staleTime ist so lang, dass von selbst nichts passiert. */
function createShop() {
  let price = PRICES[0];
  return {
    client: new QueryModel<number>({ staleTime: Infinity, gcTime: Infinity, delay: 1200 }, { queryKey: PRICE_KEY, data: price }),
    loadPrice: () => price,
    savePrice: (next: number) => {
      price = next;
    },
  };
}

function PriceView({ client, loadPrice }: Pick<ReturnType<typeof createShop>, 'client' | 'loadPrice'>) {
  const { data, isFetching } = useModelQuery(client, PRICE_HASH, loadPrice);
  return (
    <>
      <p className="rtq-value">{data === undefined ? 'Lädt …' : formatPrice(data)}</p>
      <p className="rtq-label">{isFetching ? 'Wird aktualisiert …' : 'aus dem Cache'}</p>
    </>
  );
}

const SAVE_CODE: Record<AfterSave, string> = {
  nothing: `const mutation = useMutation({
  mutationFn: savePrice,
});`,
  invalidate: `const queryClient = useQueryClient();
const mutation = useMutation({
  mutationFn: savePrice,
  onSuccess: () =>
    queryClient.invalidateQueries({
      queryKey: ['product', 1],
    }),
});`,
};

export function InvalidierenDemo() {
  const [after, setAfter] = useState<AfterSave>('nothing');
  const [shop, setShop] = useState(createShop);
  const [serverPrice, setServerPrice] = useState(PRICES[0]);
  const [isPending, setIsPending] = useState(false);
  const { client, loadPrice, savePrice } = shop;
  const { entries, requests } = useModelSnapshot(client);
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useCleanupModel(client);
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const next = PRICES[(PRICES.indexOf(serverPrice) + 1) % PRICES.length];
  const shown = entries[0]?.data;
  const fetching = entries[0]?.fetching ?? false;

  function restart(nextAfter: AfterSave) {
    clearTimeout(saveTimer.current);
    setAfter(nextAfter);
    setShop(createShop());
    setServerPrice(PRICES[0]);
    setIsPending(false);
  }

  function handleSave() {
    if (isPending) return;
    setIsPending(true);
    saveTimer.current = setTimeout(() => {
      savePrice(next);
      setServerPrice(next);
      if (after === 'nothing') setIsPending(false);
      // Wie in der Bibliothek: Gibt onSuccess das Promise zurück, wartet die Mutation auf das Neuladen
      else void client.invalidate(PRICE_KEY).then(() => setIsPending(false));
    }, 900);
  }

  return (
    <MiniPlayground
      title="Nach dem Speichern"
      task="Vereinfachtes Modell. Speichere den neuen Preis mit beiden Einstellungen."
      onReset={() => restart('nothing')}
      controls={
        <Segmented
          label="Wenn das Speichern gelingt"
          value={after}
          onChange={restart}
          options={[
            { value: 'nothing', label: 'nichts tun' },
            { value: 'invalidate', label: 'invalidieren' },
          ]}
        />
      }
      result={
        fetching ? (
          <>Gespeichert. Der Eintrag gilt als veraltet und lädt sofort neu.</>
        ) : isPending ? (
          <>Der neue Preis geht an den nachgestellten Server.</>
        ) : shown !== serverPrice ? (
          <>
            <strong>Falsch:</strong> Der Server hat den neuen Preis, die Seite zeigt den alten. Niemand hat dem Cache Bescheid gesagt.
          </>
        ) : requests > 0 ? (
          <>
            <strong>Richtig:</strong> Die Seite hat den Preis nach dem Speichern neu geladen.
          </>
        ) : (
          <>
            Der Preis ist geladen und bleibt frisch, denn <code>staleTime</code> ist hier sehr lang.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={SAVE_CODE[after]} label="Derselbe Ablauf mit TanStack Query" /> }]}
    >
      <button type="button" className="rtq-btn" aria-disabled={isPending} onClick={handleSave}>
        {isPending ? 'Speichert …' : `Preis auf ${formatPrice(next)} ändern`}
      </button>
      <div className="rtq-pair">
        <div className="rtq-card">
          <p className="rtq-label">Auf dem Server</p>
          <p className="rtq-value">{formatPrice(serverPrice)}</p>
        </div>
        <div className="rtq-card" data-wrong={!isPending && shown !== serverPrice}>
          <p className="rtq-label">Auf der Seite</p>
          <PriceView client={client} loadPrice={loadPrice} />
        </div>
      </div>
    </MiniPlayground>
  );
}
