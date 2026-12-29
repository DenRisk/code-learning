'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-server-components.css';

// Drei kleine Demos zur Lektion „Server Components“. Die Seite ist ein statischer Export, deshalb sind es Modelle.
// Payload-Zeilen und Fehlermeldungen in PropsDemo stammen aus dem echten Server-Renderer (Fassung aus Next.js 16.5).

/* ---------- 1. Die Grenze im Modulbaum verschieben ---------- */

type Boundary = 'page' | 'buybox' | 'quantity';
const BOUNDARY_OPTIONS = [
  { value: 'page' as const, label: 'ProductPage' },
  { value: 'buybox' as const, label: 'BuyBox' },
  { value: 'quantity' as const, label: 'QuantityPicker' },
];

interface Mod {
  id: string;
  file: string;
  note?: string;
  imports?: Mod[];
}
const TREE: Mod = {
  id: 'page',
  file: 'ProductPage.tsx',
  imports: [
    { id: 'info', file: 'ProductInfo.tsx', imports: [{ id: 'markdown', file: 'markdown.ts', note: 'Bibliotheken' }] },
    {
      id: 'buybox',
      file: 'BuyBox.tsx',
      imports: [
        { id: 'price', file: 'PriceTag.tsx', imports: [{ id: 'format', file: 'format-price.ts' }] },
        { id: 'quantity', file: 'QuantityPicker.tsx', note: 'useState' },
      ],
    },
  ],
};

interface FlatMod extends Mod {
  depth: number;
  client: boolean;
}
/** Geht den Importen nach: Ab der Datei mit 'use client' gehört alles darunter zum Client-Code. */
function flatten(mod: Mod, boundary: Boundary, depth = 0, parentIsClient = false): FlatMod[] {
  const client = parentIsClient || mod.id === boundary;
  return [{ ...mod, depth, client }, ...(mod.imports ?? []).flatMap((m) => flatten(m, boundary, depth + 1, client))];
}

const BOUNDARY_RESULT: Record<Boundary, ReactNode> = {
  page: 'Auch die Markdown-Bibliotheken müssen mit. Und ProductPage darf nicht mehr async sein.',
  buybox: 'Markdown bleibt auf dem Server. PriceTag und format-price gehen mit, obwohl sie keinen State haben.',
  quantity: 'Nur die Datei mit State geht in den Browser. Alle anderen liefern ihr fertiges Ergebnis.',
};

export function GrenzeDemo() {
  const [boundary, setBoundary] = useState<Boundary>('page');
  const mods = flatten(TREE, boundary);
  const count = mods.filter((m) => m.client).length;
  return (
    <MiniPlayground
      title="Wo liegt die Grenze?"
      task="Vereinfachtes Modell. Verschiebe die Grenze nach unten."
      onReset={() => setBoundary('page')}
      controls={<Segmented label="'use client' steht in" value={boundary} options={BOUNDARY_OPTIONS} onChange={setBoundary} />}
      result={
        <>
          <strong>
            {count} von {mods.length} Modulen im Browser.
          </strong>{' '}
          {BOUNDARY_RESULT[boundary]}
        </>
      }
    >
      <ul className="rsv-tree">
        {mods.map((m) => (
          <li key={m.id} className="rsv-mod" data-client={m.client} data-depth={m.depth}>
            <span className="rsv-file">
              <code>{m.file}</code>
              {m.id === boundary ? <small>&apos;use client&apos;</small> : m.note && <small>{m.note}</small>}
            </span>
            <span className="rsv-place">{m.client ? 'Browser' : 'nur Server'}</span>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 2. Server oder Client? ---------- */

type Side = 'server' | 'client';
type Guess = Side | 'none';
const SIDE_OPTIONS: { value: Guess; label: string }[] = [
  { value: 'server', label: 'Server' },
  { value: 'client', label: 'Client' },
];

const PARTS: { name: string; job: string; code: string; side: Side; why: string }[] = [
  {
    name: 'ProductInfo',
    job: 'Holt Markdown aus der Datenbank und zeigt den Text.',
    code: 'renderMarkdown(await db.getInfo(id))',
    side: 'server',
    why: 'Die Datenbank erreicht nur der Server. Auch die Markdown-Bibliotheken bleiben dort.',
  },
  {
    name: 'QuantityPicker',
    job: 'Plus und Minus ändern die Menge.',
    code: 'const [quantity, setQuantity] = useState(1)',
    side: 'client',
    why: 'State und Klick-Handler brauchen Code, der im Browser läuft.',
  },
  {
    name: 'ShippingInfo',
    job: 'Ein Klick klappt die Versandkosten auf.',
    code: '<details><summary>Versand</summary>…',
    side: 'server',
    why: 'Das Aufklappen erledigt der Browser bei <details> selbst. Dafür braucht es keinen React-Code.',
  },
  {
    name: 'RecentlyViewed',
    job: 'Zeigt die zuletzt angesehenen Produkte.',
    code: "localStorage.getItem('recent')",
    side: 'client',
    why: 'localStorage gibt es nur im Browser. Gelesen wird es dort zum Beispiel in einem Effect.',
  },
  {
    name: 'StockInfo',
    job: 'Fragt das Lager mit einem geheimen Schlüssel ab.',
    code: 'await getStock(process.env.STOCK_KEY)',
    side: 'server',
    why: 'Der Schlüssel bleibt auf dem Server. Der Browser bekommt nur die fertige Zahl.',
  },
  {
    name: 'SpecTable',
    job: 'Zeigt Maße und Gewicht aus ihren Props.',
    code: 'specs.map((s) => <li key={s.id}>…</li>)',
    side: 'server',
    why: 'Kein State, kein Klick, also genügt das Ergebnis. Eine Direktive braucht sie nicht.',
  },
];

export function SortierenDemo() {
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState<Guess>('none');
  const part = PARTS[index];
  const next = (i: number) => {
    setIndex(i);
    setGuess('none');
  };
  return (
    <MiniPlayground
      title="Server oder Client?"
      task="Client nur, wo es nötig ist. Wo läuft dieser Teil der Produktseite am besten?"
      onReset={() => next(0)}
      result={
        <div className="rsv-why">
          {guess === 'none' ? (
            'Tippe auf eine Antwort.'
          ) : (
            <>
              <strong>{guess === part.side ? 'Richtig: ' : 'Besser: '}</strong>
              {part.side === 'server' ? 'Server Component. ' : 'Client Component. '}
              {part.why}
            </>
          )}
        </div>
      }
    >
      <div className="rsv-card">
        <span className="rsv-count">
          {index + 1} von {PARTS.length}
        </span>
        <strong>{part.name}</strong>
        <span>{part.job}</span>
        <code>{part.code}</code>
      </div>
      <Segmented label="Läuft als" value={guess} options={SIDE_OPTIONS} onChange={setGuess} />
      <button type="button" className="rsv-btn" onClick={() => next((index + 1) % PARTS.length)}>
        {index === PARTS.length - 1 ? 'Von vorn' : 'Nächste Komponente'}
      </button>
    </MiniPlayground>
  );
}

/* ---------- 3. Darf diese Prop über die Grenze? ---------- */

type PropId = 'price' | 'since' | 'stock' | 'badge' | 'reviews' | 'onAdd' | 'cart' | 'save' | 'user';
interface PropCase {
  label: string;
  code: string;
  ok: 'yes' | 'no' | 'careful';
  /** Zeile im Payload oder die Fehlermeldung */
  wire: string;
  why: string;
}
const PROPS: Record<PropId, PropCase> = {
  price: { label: 'Zahl', code: 'price={4999}', ok: 'yes', wire: '"price":4999', why: 'Zahlen, Strings und Booleans gehen immer.' },
  since: {
    label: 'Date',
    code: "since={new Date('2026-03-01')}",
    ok: 'yes',
    wire: '"since":"$D2026-03-01T00:00:00.000Z"',
    why: 'React merkt sich mit $D, dass es ein Datum war. Im Browser kommt wieder ein Date an.',
  },
  stock: {
    label: 'Map',
    code: "stock={new Map([['black', 3]])}",
    ok: 'yes',
    wire: '2:[["black",3]]\n"stock":"$Q2"',
    why: 'Map und Set gehen auch. JSON.stringify könnte das nicht.',
  },
  badge: {
    label: 'JSX',
    code: 'badge={<strong>Neu</strong>}',
    ok: 'yes',
    wire: '"badge":["$","strong",null,{"children":"Neu"}]',
    why: 'JSX ist eine Beschreibung aus Daten. So kommen auch children über die Grenze.',
  },
  reviews: {
    label: 'Promise',
    code: 'reviews={loadReviews()}',
    ok: 'yes',
    wire: '"reviews":"$@2"\n2:["Super","Leise"]',
    why: 'Erst reist ein Platzhalter, die Daten folgen, wenn sie fertig sind. Der Client liest sie mit use.',
  },
  onAdd: {
    label: 'Funktion',
    code: 'onAdd={(id) => addToCart(id)}',
    ok: 'no',
    wire: 'Event handlers cannot be passed to Client Component props. …',
    why: 'Eine Funktion ist Code, keine Daten. Schreib den Handler in die Client Component.',
  },
  cart: {
    label: 'Klasseninstanz',
    code: 'cart={new Cart()}',
    ok: 'no',
    wire: 'Only plain objects, and a few built-ins, can be passed to Client Components …',
    why: 'Methoden und Klasse gingen verloren. Gib ein normales Objekt mit den Daten weiter.',
  },
  save: {
    label: 'Server Function',
    code: 'save={saveCart}',
    ok: 'yes',
    wire: '2:{"id":"a1b2#saveCart","bound":null}\n"save":"$h2"',
    why: "Nur ein Verweis reist mit. saveCart ist mit 'use server' markiert und läuft weiter auf dem Server.",
  },
  user: {
    label: 'Ganzes User-Objekt',
    code: 'user={user}',
    ok: 'careful',
    wire: '"user":{"name":"Ada","passwordHash":"x9f"}',
    why: 'React meldet nichts, aber jeder kann den Hash im Browser lesen. Gib nur user.name weiter.',
  },
};
const PROP_OPTIONS = (Object.keys(PROPS) as PropId[]).map((id) => ({ value: id, label: PROPS[id].label }));
const VERDICT = {
  yes: { value: 'Ja', tone: 'good' as const },
  no: { value: 'Nein, Fehler', tone: 'bad' as const },
  careful: { value: 'Ja, aber gefährlich', tone: 'bad' as const },
};

export function PropsDemo() {
  const [id, setId] = useState<PropId>('since');
  const p = PROPS[id];
  return (
    <MiniPlayground
      title="Darf die Prop rüber?"
      task="Vereinfachtes Modell. BuyBox ist eine Client Component. Was darf der Server ihr geben?"
      onReset={() => setId('since')}
      controls={<Select label="Prop" value={id} options={PROP_OPTIONS} onChange={setId} />}
      result={<div className="rsv-why rsv-why--short">{p.why}</div>}
      details={[
        {
          label: 'Zeichen im Payload',
          content: (
            <p>
              So schreibt es der Server-Renderer aus Next.js 16.5 auf. Das Format ist intern und kann sich ändern. Mit <code>2:</code> beginnt eine eigene Zeile, auf die
              zum Beispiel <code>$Q2</code> verweist. <code>$D</code> steht für ein Datum, <code>$Q</code> für eine Map, <code>$@</code> für ein Promise.
            </p>
          ),
        },
      ]}
    >
      <p className="rsv-line">
        <code>{`<BuyBox ${p.code} />`}</code>
      </p>
      <Facts items={[{ label: 'Darf rüber?', ...VERDICT[p.ok] }]} />
      <div className="rsv-wire">
        <span>{p.ok === 'no' ? 'Meldung in der Entwicklung (gekürzt)' : 'Das kommt im Browser an (gekürzt)'}</span>
        <code>{p.wire}</code>
      </div>
    </MiniPlayground>
  );
}
