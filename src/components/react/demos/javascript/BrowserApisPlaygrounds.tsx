'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-browser-apis.css';

/*
 * Demos für javascript/browser-apis. Präfix: jsba-
 *
 * UrlBaukastenPlayground: vorgegebene Filter (Kategorie, Höchstpreis, Sortierung, Suchbegriff).
 * Alle angezeigten Werte rechnet echter Code mit URL und URLSearchParams aus. Die Adresse der
 * Seite wird nie gelesen oder verändert (kein location, kein history), es wird nichts geladen.
 *
 * SichtbarkeitPlayground: eine echte IntersectionObserver-Instanz mit root = eigene Scroll-Box
 * (nie die Seite). Jedes Produkt meldet live „sichtbar“ oder „unsichtbar“. Ein Sentinel am
 * Listenende lädt vorgegebene Produkte nach (Infinite Scroll, höchstens zweimal). Keine Requests.
 */

const BASE = 'https://shop.example.com/products';

type Category = '' | 'keyboards' | 'mice';
type MaxPrice = '' | '50' | '100';
type Sort = '' | 'price' | '-price';
type Query = '' | 'usb c' | 'Tom & Jerry' | 'a+b';

const CATEGORIES = [
  { value: '' as const, label: '(keine)' },
  { value: 'keyboards' as const, label: 'keyboards' },
  { value: 'mice' as const, label: 'mice' },
];
const MAX_PRICES = [
  { value: '' as const, label: '(keiner)' },
  { value: '50' as const, label: '50' },
  { value: '100' as const, label: '100' },
];
const SORTS = [
  { value: '' as const, label: '(keine)' },
  { value: 'price' as const, label: 'price' },
  { value: '-price' as const, label: '-price' },
];
const QUERIES = [
  { value: '' as const, label: '(keiner)' },
  { value: 'usb c' as const, label: "'usb c'" },
  { value: 'Tom & Jerry' as const, label: "'Tom & Jerry'" },
  { value: 'a+b' as const, label: "'a+b'" },
];

/** Gleiche Logik wie im Lektionstext: nur gesetzte Filter kommen in die URL. */
function buildUrl(filters: Record<string, string>): URL {
  const url = new URL(BASE);
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '') url.searchParams.set(key, value);
  }
  return url;
}

const show = (v: string | null) => (v === null ? 'null' : `'${v}'`);

export function UrlBaukastenPlayground() {
  const [category, setCategory] = useState<Category>('keyboards');
  const [maxPrice, setMaxPrice] = useState<MaxPrice>('50');
  const [sort, setSort] = useState<Sort>('');
  const [q, setQ] = useState<Query>('Tom & Jerry');

  const r = useMemo(() => {
    const url = buildUrl({ category, maxPrice, sort, q });
    // Beim Lesen: aus dem fertigen String eine neue URL machen, wie beim Laden eines geteilten Links.
    const parsed = new URL(url.href);
    const object = Object.fromEntries(parsed.searchParams);
    // Der Fehler aus der Lektion: Strings ohne Kodierung zusammensetzen.
    const naive = q === '' ? null : `?q=${q}`;
    const naiveQ = naive === null ? null : new URLSearchParams(naive).get('q');
    return { search: url.search, object, naive, naiveQ };
  }, [category, maxPrice, sort, q]);

  const pairs = Object.entries(r.object).map(([k, v]) => `${k}: '${v}'`);
  const objectText = pairs.length === 0 ? '{}' : `{ ${pairs.join(', ')} }`;
  let result: string;
  if (q === '') result = 'Ohne Suchbegriff ist alles harmlos. Wähle einen Suchbegriff mit Leerzeichen, & oder +.';
  else if (r.naiveQ === q) result = 'Hier passt es zufällig auch ohne Kodierung. Bei & oder + geht es schief.';
  else result = `Von Hand zusammengesetzt liest get('q') ${show(r.naiveQ)} statt ${show(q)}. URLSearchParams kodiert richtig.`;

  return (
    <div className="jsba-mini">
      <Playground
        title="URL-Baukasten"
        onReset={() => {
          setCategory('keyboards');
          setMaxPrice('50');
          setSort('');
          setQ('Tom & Jerry');
        }}
        controls={
          <div className="jsba-grid">
            <Select label="category" value={category} options={CATEGORIES} onChange={setCategory} />
            <Select label="maxPrice" value={maxPrice} options={MAX_PRICES} onChange={setMaxPrice} />
            <Select label="sort" value={sort} options={SORTS} onChange={setSort} />
            <Select label="q (Suche)" value={q} options={QUERIES} onChange={setQ} />
          </div>
        }
        previewLabel="Ergebnis"
        preview={
          <dl className="jsba-out">
            <dt>url.search</dt>
            <dd>{r.search === '' ? "''" : r.search}</dd>
            <dt>Object.fromEntries(url.searchParams)</dt>
            <dd>{objectText}</dd>
            <dt>
              Von Hand: <code>&apos;?q=&apos; + q</code>
            </dt>
            <dd>{r.naive === null ? '–' : `${r.naive}  →  get('q'): ${show(r.naiveQ)}`}</dd>
          </dl>
        }
        result={
          <p role="status" className="jsba-result">
            {result}
          </p>
        }
      />
    </div>
  );
}

const PRODUCTS = ['Keyboard', 'Mouse', 'Monitor', 'Headset', 'Webcam', 'USB Hub', 'Desk Lamp', 'Mouse Pad', 'Dock', 'Speaker', 'Cable', 'Stand', 'Charger', 'Microphone'];
const START = 6;
const BATCH = 4;

type Margin = '0px' | '0px 0px 60px';
const MARGINS = [
  { value: '0px' as const, label: '0px' },
  { value: '0px 0px 60px' as const, label: '60px unten' },
];

export function SichtbarkeitPlayground() {
  const [margin, setMargin] = useState<Margin>('0px');
  const [count, setCount] = useState(START);
  const [visible, setVisible] = useState<Record<number, boolean>>({});
  const [calls, setCalls] = useState(0);
  const [gen, setGen] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Ein Observer pro rootMargin. root ist die Scroll-Box der Demo, nicht die Seite.
  useEffect(() => {
    const root = listRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setCalls((c) => c + 1);
        const updates: Record<number, boolean> = {};
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (!el.isConnected) {
            observer.unobserve(el);
            continue;
          }
          if (el.dataset.sentinel !== undefined) {
            if (entry.isIntersecting) setCount((c) => Math.min(c + BATCH, PRODUCTS.length));
          } else {
            updates[Number(el.dataset.idx)] = entry.isIntersecting;
          }
        }
        setVisible((v) => ({ ...v, ...updates }));
      },
      { root, rootMargin: margin },
    );
    observerRef.current = observer;
    root.querySelectorAll('[data-io]').forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      observerRef.current = null;
    };
  }, [margin, gen]);

  // Neue Produkte und der neue Sentinel werden beobachtet. Schon beobachtete Elemente ignoriert observe().
  useEffect(() => {
    const root = listRef.current;
    const observer = observerRef.current;
    if (!root || !observer) return;
    root.querySelectorAll('[data-io]').forEach((el) => observer.observe(el));
  }, [count]);

  const shown = PRODUCTS.slice(0, count)
    .map((_, i) => i)
    .filter((i) => visible[i]);
  const range = shown.length === 0 ? 'keins' : shown.length === 1 ? `Nr. ${shown[0] + 1}` : `Nr. ${shown[0] + 1} bis ${shown[shown.length - 1] + 1}`;
  const done = count >= PRODUCTS.length;
  const code = [
    'const observer = new IntersectionObserver((entries) => {',
    '  for (const e of entries) mark(e.target, e.isIntersecting);',
    `}, { root: list, rootMargin: '${margin}' });`,
  ].join('\n');

  return (
    <div className="jsba-mini">
      <Playground
        title="Intersection Observer"
        onReset={() => {
          setMargin('0px');
          setCount(START);
          setVisible({});
          setCalls(0);
          setGen((g) => g + 1);
          listRef.current?.scrollTo({ top: 0 });
        }}
        controls={<Segmented label="rootMargin" value={margin} options={MARGINS} onChange={setMargin} />}
        previewLabel="Scroll-Box mit Produkten"
        preview={
          <div className="jsba-stage">
            <pre className="jsba-code" aria-label="Code des Observers" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <div ref={listRef} className="jsba-list" role="region" aria-label="Produktliste zum Scrollen" tabIndex={0}>
              {PRODUCTS.slice(0, count).map((name, i) => (
                <div key={`${gen}-${i}`} data-io="" data-idx={i} className="jsba-item" data-on={visible[i] ? 'true' : 'false'}>
                  <span>
                    {i + 1}. {name}
                  </span>
                  <span className="jsba-badge">{visible[i] ? 'sichtbar' : 'unsichtbar'}</span>
                </div>
              ))}
              {done ? (
                <p className="jsba-end">Ende der Liste</p>
              ) : (
                <div key={`s-${gen}-${count}`} data-io="" data-sentinel="" className="jsba-sentinel">
                  Sentinel: lädt {BATCH} weitere …
                </div>
              )}
            </div>
          </div>
        }
        result={
          <p role="status" className="jsba-result">
            Sichtbar laut Observer: {range}. Callback-Aufrufe: {calls}. Geladen: {count} von {PRODUCTS.length}.
          </p>
        }
      />
    </div>
  );
}
