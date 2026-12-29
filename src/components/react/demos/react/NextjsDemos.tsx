'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-nextjs.css';

// Drei kleine Demos zur Lektion „Next.js im Überblick“. Die Seite ist ein statischer Export ohne Next.js-Server:
// Alle drei sind Modelle. Die Regeln stehen in der Next.js-Doku 16.5 (Layouts and Pages, Caching, fetch, updateTag).

/* ---------- 1. Welche Dateien ergeben die Seite? ---------- */

const FILES = [
  'layout.tsx',
  'page.tsx',
  'not-found.tsx',
  '(shop)/layout.tsx',
  '(shop)/cart/page.tsx',
  '(shop)/products/page.tsx',
  '(shop)/products/[slug]/page.tsx',
  'reports/Chart.tsx',
];

type Address = '/' | '/products' | '/products/keyboard' | '/cart' | '/shop' | '/reports';
const ADDRESSES: readonly { value: Address; label: string }[] = (['/', '/products', '/products/keyboard', '/cart', '/shop', '/reports'] as const).map((a) => ({
  value: a,
  label: a,
}));

const CONTENT: Record<string, string> = {
  'layout.tsx': 'Kopfzeile',
  '(shop)/layout.tsx': 'Leiste mit Warenkorb',
  'page.tsx': 'Startseite',
  '(shop)/cart/page.tsx': 'Warenkorb',
  '(shop)/products/page.tsx': 'Alle Produkte',
  'not-found.tsx': 'Seite nicht gefunden',
};

const EXPLAIN: Record<Address, string> = {
  '/': 'Die page.tsx direkt in app ist die Startseite. Nur ein Layout liegt darum.',
  '/products': 'Der Ordner in Klammern fehlt in der Adresse. Sein Layout gilt trotzdem.',
  '/products/keyboard': 'Der Ordner [slug] passt auf jeden Wert. Hier ist slug „keyboard“.',
  '/cart': 'Dieselben Layouts wie bei /products. Sie bleiben beim Wechsel stehen.',
  '/shop': '(shop) steht in Klammern und zählt nicht. /shop gibt es also nicht.',
  '/reports': 'Den Ordner gibt es, aber ohne page.tsx hat er keine Adresse.',
};

/** Sucht wie der App Router die passende page.tsx und alle Layouts darüber. Von außen nach innen sortiert. */
function matchFiles(address: Address): { files: string[]; slug?: string } {
  const url = address.split('/').filter(Boolean);
  for (const file of FILES.filter((f) => f.endsWith('page.tsx'))) {
    const folders = file.split('/').slice(0, -1);
    const segments = folders.filter((f) => !f.startsWith('('));
    if (segments.length !== url.length || !segments.every((s, i) => s === url[i] || s.startsWith('['))) continue;
    const layouts = FILES.filter((f) => f.endsWith('layout.tsx') && f.split('/').slice(0, -1).every((part, i) => part === folders[i]));
    const dynamic = segments.findIndex((s) => s.startsWith('['));
    return { files: [...layouts, file], slug: dynamic >= 0 ? url[dynamic] : undefined };
  }
  return { files: ['layout.tsx', 'not-found.tsx'] };
}

function Nested({ files, slug }: { files: string[]; slug?: string }) {
  const [file, ...rest] = files;
  return (
    <div className="rnx-nest" data-page={rest.length === 0}>
      <p>
        <code>{file.split('/').at(-1)}</code>
        <span>{slug && rest.length === 0 ? `Produkt ${slug}` : CONTENT[file]}</span>
      </p>
      {rest.length > 0 && <Nested files={rest} slug={slug} />}
    </div>
  );
}

export function OrdnerDemo() {
  const [address, setAddress] = useState<Address>('/products');
  const { files, slug } = matchFiles(address);
  return (
    <MiniPlayground
      title="Von Ordnern zu Seiten"
      task="Vereinfachtes Modell. Wähle eine Adresse, auch die letzten beiden."
      onReset={() => setAddress('/products')}
      controls={<Select label="Adresse" value={address} options={ADDRESSES} onChange={setAddress} />}
      result={EXPLAIN[address]}
    >
      <div>
        <p className="rnx-cap">Ordner app</p>
        <ul className="rnx-files">
          {FILES.map((f) => (
            <li key={f} data-used={files.includes(f)}>
              <span aria-hidden="true">{files.includes(f) ? '✓' : ''}</span>
              <code>{f}</code>
              {files.includes(f) && <span className="sr-only"> (benutzt)</span>}
            </li>
          ))}
        </ul>
      </div>
      <div role="group" aria-label="So stecken die Dateien ineinander">
        <Nested files={files} slug={slug} />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Wann entsteht was? ---------- */

type Model = 'without' | 'with';
type When = 'build' | 'request' | 'cached';

const MODEL_OPTIONS = [
  { value: 'without' as const, label: 'aus' },
  { value: 'with' as const, label: 'an' },
];
const WHEN_TEXT: Record<When, string> = {
  build: '■ beim Build',
  request: '↻ bei der Anfrage',
  cached: '↻ Anfrage, Daten aus Cache',
};

function plan(model: Model, cached: boolean, cookies: boolean): { heading: When; products: When; greeting: When } {
  const greeting: When = cookies ? 'request' : 'build';
  // Mit Cache Components entscheidet jeder Teil für sich.
  if (model === 'with') return { heading: 'build', products: cached ? 'build' : 'request', greeting };
  // Ohne: Ein Zugriff auf die Anfrage macht die ganze Seite dynamisch.
  if (!cookies) return { heading: 'build', products: 'build', greeting };
  return { heading: 'request', products: cached ? 'cached' : 'request', greeting };
}

function explain(model: Model, cached: boolean, cookies: boolean): string {
  if (model === 'without') {
    if (cookies) {
      return cached
        ? 'cookies() macht die ganze Seite dynamisch. Nur die Produktdaten kommen noch aus dem Cache.'
        : 'Ein cookies(), und die ganze Seite entsteht bei jeder Anfrage neu.';
    }
    return cached ? 'Statische Seite: einmal gerendert, für alle gleich.' : 'Statische Seite. Auch der fetch ohne Option läuft nur einmal, beim Build.';
  }
  if (cached && !cookies) return 'Alles steht in der statischen Hülle und ist sofort da.';
  if (cached) return 'Die Hülle mit den Produkten ist sofort da. Nur die Begrüßung kommt nach.';
  return cookies ? 'Die Überschrift ist sofort da. Produkte und Begrüßung kommen nach.' : 'Überschrift und Begrüßung sind sofort da. Die Produkte kommen nach.';
}

function pageCode(model: Model, cached: boolean, cookies: boolean): string {
  const greeting = cookies
    ? `async function Greeting() {
  const store = await cookies();
  return <p>Hallo, {store.get('name')?.value}</p>;
}`
    : `function Greeting() {
  return <p>Hallo!</p>;
}`;
  const isWith = model === 'with';
  const directive = isWith && cached ? `  'use cache';\n  cacheLife('hours');\n` : '';
  const option = !isWith && cached ? `, {\n    cache: 'force-cache',\n  }` : '';
  const wrap = (name: string, wait: boolean) =>
    isWith && wait
      ? `      <Suspense fallback={<p>Lädt …</p>}>
        <${name} />
      </Suspense>`
      : `      <${name} />`;
  return `export default function Page() {
  return (
    <main>
      <h1>Produkte</h1>
${wrap('Greeting', cookies)}
${wrap('ProductList', !cached)}
    </main>
  );
}

${greeting}

async function ProductList() {
${directive}  const res = await fetch(API_URL${option});
  // …
}`;
}

export function RenderzeitDemo() {
  const [model, setModel] = useState<Model>('without');
  const [cached, setCached] = useState(false);
  const [cookies, setCookies] = useState(false);
  const when = plan(model, cached, cookies);
  const rows = [
    { name: 'Überschrift', from: 'fester Text', when: when.heading },
    { name: 'Begrüßung', from: cookies ? 'liest cookies()' : 'fester Text', when: when.greeting },
    { name: 'Produkte', from: cached ? (model === 'with' ? "fetch in 'use cache'" : 'fetch mit force-cache') : 'fetch ohne Cache-Angabe', when: when.products },
  ];
  return (
    <MiniPlayground
      title="Wann entsteht was?"
      task="Vereinfachtes Modell für Next.js 16.5. Schalte zuerst cookies() ein, dann Cache Components."
      onReset={() => {
        setModel('without');
        setCached(false);
        setCookies(false);
      }}
      controls={
        <>
          <Segmented label="Cache Components" value={model} options={MODEL_OPTIONS} onChange={setModel} />
          <Toggle label="Begrüßung liest cookies()" checked={cookies} onChange={setCookies} />
          <Toggle label={model === 'with' ? "Produkte mit 'use cache'" : 'Produkte mit force-cache'} checked={cached} onChange={setCached} />
        </>
      }
      result={explain(model, cached, cookies)}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={pageCode(model, cached, cookies)} /> }]}
    >
      <ul className="rnx-rows">
        {rows.map((r) => (
          <li key={r.name} data-when={r.when}>
            <span>
              <strong>{r.name}</strong>
              <small>{r.from}</small>
            </span>
            <b>{WHEN_TEXT[r.when]}</b>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}

/* ---------- 3. Was siehst du nach dem Speichern? ---------- */

type Call = 'nothing' | 'refresh' | 'revalidateTag' | 'updateTag';
const CALL_OPTIONS: readonly { value: Call; label: string }[] = [
  { value: 'nothing', label: 'nichts' },
  { value: 'refresh', label: 'refresh()' },
  { value: 'revalidateTag', label: "revalidateTag('products', 'max')" },
  { value: 'updateTag', label: "updateTag('products')" },
];

const OLD = '49,99 €';
const NEW = '39,99 €';

interface Shop {
  db: string;
  cache: string;
  /** Mit revalidateTag markiert: Der nächste Besuch bekommt noch den alten Wert und stößt das Neuladen an. */
  stale: boolean;
  page: string;
  message: string;
}
const START: Shop = { db: OLD, cache: OLD, stale: false, page: OLD, message: 'Der Preis ist gecacht. Senke ihn jetzt auf 39,99 €.' };

const AFTER_SAVE: Record<Call, string> = {
  nothing: 'Gespeichert, aber niemand hat dem Cache etwas gesagt.',
  refresh: 'Die Seite wurde neu gerendert, aber mit dem alten Wert aus dem Cache.',
  revalidateTag: 'Der Eintrag gilt jetzt als veraltet. Zu sehen ist das noch nicht.',
  updateTag: 'Der Eintrag ist sofort ungültig. Du siehst deine Änderung direkt.',
};

function save(call: Call): Shop {
  const isFresh = call === 'updateTag';
  return { db: NEW, cache: isFresh ? NEW : OLD, stale: call === 'revalidateTag', page: isFresh ? NEW : OLD, message: AFTER_SAVE[call] };
}

function visit(shop: Shop): Shop {
  if (shop.stale) {
    return { ...shop, stale: false, cache: shop.db, page: shop.cache, message: 'Noch der alte Preis. Im Hintergrund wurde der Cache erneuert. Lade noch einmal.' };
  }
  const isOld = shop.cache !== shop.db;
  return {
    ...shop,
    page: shop.cache,
    message: isOld ? 'Weiter der alte Preis. So bleibt es, bis die Zeit aus cacheLife abläuft.' : 'Der neue Preis kommt jetzt aus dem Cache.',
  };
}

export function SpeichernDemo() {
  const [call, setCall] = useState<Call>('nothing');
  const [shop, setShop] = useState(START);
  const isSaved = shop.db === NEW;
  return (
    <MiniPlayground
      title="Nach dem Speichern"
      task="Vereinfachtes Modell. Speichere den Preis und lade danach zweimal neu."
      onReset={() => {
        setCall('nothing');
        setShop(START);
      }}
      controls={
        <Select
          label="Am Ende der Server Function"
          value={call}
          options={CALL_OPTIONS}
          onChange={(next) => {
            setCall(next);
            setShop(START);
          }}
        />
      }
      result={shop.message}
    >
      <dl className="rnx-state">
        <div>
          <dt>Datenbank</dt>
          <dd>{shop.db}</dd>
        </div>
        <div>
          <dt>Cache</dt>
          <dd>
            {shop.cache}
            {shop.stale && <small>veraltet</small>}
          </dd>
        </div>
        <div data-page="true">
          <dt>Deine Seite</dt>
          <dd>{shop.page}</dd>
        </div>
      </dl>
      <div className="rnx-row">
        <button type="button" className="rnx-btn" aria-disabled={isSaved} onClick={() => !isSaved && setShop(save(call))}>
          Speichern
        </button>
        <button type="button" className="rnx-btn rnx-btn--quiet" aria-disabled={!isSaved} onClick={() => isSaved && setShop(visit(shop))}>
          Neu laden
        </button>
      </div>
    </MiniPlayground>
  );
}
