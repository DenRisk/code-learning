'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/resource-hints.css';

// Zwei Demos für html/resource-hints:
// 1. PageHintsInspector: liest ECHT die <link>-Hinweise und fetchpriority-Attribute DIESER Seite,
//    so wie Next.js sie ausgeliefert hat, und gleicht sie mit Resource Timing ab.
// 2. HintBuilderPlayground: „Hint-Baukasten“. Markup und Fehlerprüfung werden nach den Regeln aus
//    WHATWG HTML (Preload-Schlüssel, potential-CORS request, preconnect) und MDN BERECHNET.
//    Was der Browser vom Markup versteht, misst DOMParser (lädt nichts). Die Wasserfälle sind ein
//    vereinfachtes MODELL ohne echtes Netzwerk. Es wird keine fremde Herkunft geladen.

// ---------------------------------------------------------------------------------------------
// Teil 1: echte Inspektion dieser Seite
// ---------------------------------------------------------------------------------------------

const HINT_RELS = ['preload', 'modulepreload', 'prefetch', 'preconnect', 'dns-prefetch'] as const;
type HintRel = (typeof HINT_RELS)[number];

type UseStatus = 'used' | 'unused' | 'open' | 'double';

interface LinkRow {
  key: string;
  rel: HintRel;
  as: string;
  href: string;
  short: string;
  cross: string;
  prio: string;
  timing: string;
  status: UseStatus;
  statusText: string;
}

interface PrioRow {
  key: string;
  tag: string;
  value: string;
  target: string;
}

interface Snapshot {
  rows: LinkRow[];
  prios: PrioRow[];
  resourceCount: number;
  bufferFull: boolean;
  support: { rel: HintRel; ok: boolean }[];
  fetchPrioritySupported: boolean;
  speculationSupported: boolean;
  speculationScripts: number;
  readyState: string;
  time: string;
}

/** URL kürzen: eigene Herkunft weglassen, lange Pfade auf den Dateinamen zusammenziehen */
function shortUrl(raw: string): string {
  try {
    const u = new URL(raw, location.href);
    const own = u.origin === location.origin;
    const path = u.pathname + u.search;
    const base = own ? '' : u.origin;
    if (path.length <= 40) return base + path;
    const parts = u.pathname.split('/').filter(Boolean);
    const file = parts.pop() ?? '';
    const head = parts.length ? `/${parts[0]}/…/` : '/';
    const name = file.length > 30 ? `${file.slice(0, 14)}…${file.slice(-12)}` : file;
    return base + head + name;
  } catch {
    return raw.slice(0, 40);
  }
}

function originOf(raw: string): string | null {
  try {
    return new URL(raw, location.href).origin;
  } catch {
    return null;
  }
}

/** Alle CSS-Regeln (auch in @media, @layer, @supports) durchlaufen */
function walkRules(rules: CSSRuleList, visit: (r: CSSRule) => void) {
  for (const r of Array.from(rules)) {
    visit(r);
    if ('cssRules' in r && (r as CSSGroupingRule).cssRules) walkRules((r as CSSGroupingRule).cssRules, visit);
  }
}

const cleanFamily = (f: string) => f.replace(/["']/g, '').trim();

/** Gibt es eine @font-face-Regel mit dieser Datei, und ist die Schrift geladen? */
function fontUse(url: string): { status: UseStatus; text: string } {
  let file = '';
  try {
    file = new URL(url).pathname.split('/').pop() ?? '';
  } catch {
    /* ungültige URL */
  }
  if (!file) return { status: 'open', text: 'Datei nicht erkennbar' };
  const families = new Set<string>();
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // fremde Stylesheets ohne CORS sind nicht lesbar
    }
    walkRules(rules, (r) => {
      if (r instanceof CSSFontFaceRule && r.style.getPropertyValue('src').includes(file)) {
        families.add(cleanFamily(r.style.getPropertyValue('font-family')));
      }
    });
  }
  if (families.size === 0) return { status: 'unused', text: 'keine @font-face-Regel mit dieser Datei gefunden' };
  let loaded = false;
  let known = false;
  document.fonts.forEach((face) => {
    if (families.has(cleanFamily(face.family))) {
      known = true;
      if (face.status === 'loaded') loaded = true;
    }
  });
  const fam = Array.from(families).join(', ');
  if (loaded) return { status: 'used', text: `@font-face „${fam}“, Schrift geladen` };
  if (known) return { status: 'unused', text: `@font-face „${fam}“, Schrift (noch) nicht geladen` };
  return { status: 'unused', text: `@font-face „${fam}“, nicht in document.fonts` };
}

function readSnapshot(): Snapshot {
  const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const byUrl = new Map<string, PerformanceResourceTiming[]>();
  for (const e of resources) {
    const list = byUrl.get(e.name) ?? [];
    list.push(e);
    byUrl.set(e.name, list);
  }
  const scripts = Array.from(document.scripts);
  const sheets = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]'));
  const images = Array.from(document.images);

  const rows: LinkRow[] = [];
  Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel]')).forEach((l, i) => {
    const rel = HINT_RELS.find((r) => l.relList.contains(r));
    if (!rel) return;
    const href = l.href;
    const entries = byUrl.get(href) ?? [];
    const kinds = Array.from(new Set(entries.map((e) => e.initiatorType || '?'))).join(', ');
    const bytes = entries.reduce((s, e) => s + (e.transferSize || 0), 0);
    let timing = entries.length ? `${entries.length}× (${kinds})` : 'kein Eintrag';
    if (bytes > 0) timing += `, ${(bytes / 1024).toFixed(1)} kB übertragen`;
    else if (entries.length) timing += ', 0 B übertragen (Cache?)';

    let status: UseStatus = 'open';
    let statusText = '';
    const as = l.getAttribute('as') ?? '';
    if (rel === 'preconnect' || rel === 'dns-prefetch') {
      const origin = originOf(href);
      const n = resources.filter((e) => originOf(e.name) === origin).length;
      timing = `${n} Anfrage${n === 1 ? '' : 'n'} an diese Herkunft`;
      if (origin === location.origin) {
        status = 'unused';
        statusText = 'eigene Herkunft: Verbindung besteht schon';
      } else {
        status = n > 0 ? 'used' : 'unused';
        statusText = n > 0 ? 'Herkunft wurde genutzt' : 'keine Anfrage an diese Herkunft';
      }
    } else if (rel === 'prefetch') {
      status = 'open';
      statusText = 'für eine spätere Navigation, hier nicht prüfbar';
    } else if (rel === 'modulepreload') {
      const used = scripts.some((s) => s.src === href);
      status = used ? 'used' : 'open';
      statusText = used ? 'Modul-Skript mit dieser URL im DOM' : 'evtl. per import geladen, nicht prüfbar';
    } else if (as === 'font') {
      const f = fontUse(href);
      status = f.status;
      statusText = f.text;
    } else if (as === 'style') {
      const used = sheets.some((s) => s.href === href);
      status = used ? 'used' : 'unused';
      statusText = used ? 'Stylesheet mit dieser URL im DOM' : 'kein Stylesheet mit dieser URL';
    } else if (as === 'script') {
      const used = scripts.some((s) => s.src === href);
      status = used ? 'used' : 'unused';
      statusText = used ? '<script> mit dieser URL im DOM' : 'kein <script> mit dieser URL';
    } else if (as === 'image') {
      const used = images.some((img) => img.currentSrc === href || img.src === href);
      status = used ? 'used' : 'open';
      statusText = used ? '<img> zeigt diese URL' : 'kein <img>, evtl. CSS-Hintergrund';
    } else {
      status = 'open';
      statusText = as ? `as="${as}": Verbraucher nicht prüfbar` : 'ohne as';
    }
    // Zwei oder mehr Einträge für dieselbe URL können ein doppelter Download sein
    if (rel !== 'preconnect' && rel !== 'dns-prefetch' && entries.length >= 2) {
      status = 'double';
      statusText += '. Mehrere Einträge: doppelt geladen? as und crossorigin prüfen';
    }
    rows.push({
      key: `${i}-${href}`,
      rel,
      as,
      href,
      short: shortUrl(href),
      cross: l.hasAttribute('crossorigin') ? l.crossOrigin ?? '' : '–',
      prio: l.getAttribute('fetchpriority') ?? '–',
      timing,
      status,
      statusText,
    });
  });

  const prios: PrioRow[] = Array.from(document.querySelectorAll('[fetchpriority]')).map((el, i) => {
    const tag = el.tagName.toLowerCase();
    const target = el.getAttribute('src') ?? el.getAttribute('href') ?? '';
    return { key: `${i}-${tag}`, tag, value: el.getAttribute('fetchpriority') ?? '', target: target ? shortUrl(target) : '(inline)' };
  });

  const probe = document.createElement('link');
  const support = HINT_RELS.map((rel) => ({ rel, ok: probe.relList.supports(rel) }));
  const speculationSupported = typeof HTMLScriptElement.supports === 'function' && HTMLScriptElement.supports('speculationrules');

  return {
    rows,
    prios,
    resourceCount: resources.length,
    bufferFull: resources.length >= 250,
    support,
    fetchPrioritySupported: 'fetchPriority' in HTMLImageElement.prototype,
    speculationSupported,
    speculationScripts: document.querySelectorAll('script[type="speculationrules"]').length,
    readyState: document.readyState,
    time: new Date().toLocaleTimeString('de-DE'),
  };
}

const STATUS_LABEL: Record<UseStatus, string> = {
  used: 'genutzt',
  unused: 'nicht genutzt',
  open: 'offen',
  double: 'doppelt?',
};

type RelFilter = 'alle' | HintRel;

const FILTER_OPTIONS: { value: RelFilter; label: string }[] = [
  { value: 'alle', label: 'alle Hinweise' },
  ...HINT_RELS.map((r) => ({ value: r as RelFilter, label: `rel="${r}"` })),
];

const IS_DEV = process.env.NODE_ENV !== 'production';

export function PageHintsInspector() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [filter, setFilter] = useState<RelFilter>('alle');
  const tableId = useId();

  const refresh = useCallback(() => setSnap(readSnapshot()), []);

  useEffect(() => {
    // Erst nach dem load-Event lesen, sonst fehlen Einträge. Timer als Rückfall (Hintergrund-Tabs).
    let t = 0;
    const run = () => {
      t = window.setTimeout(refresh, 300);
    };
    if (document.readyState === 'complete') run();
    else window.addEventListener('load', run, { once: true });
    return () => {
      window.removeEventListener('load', run);
      window.clearTimeout(t);
    };
  }, [refresh]);

  const rows = useMemo(() => (snap ? snap.rows.filter((r) => filter === 'alle' || r.rel === filter) : []), [snap, filter]);

  const computed: ComputedValue[] = snap
    ? [
        {
          label: 'Hinweis-Links im DOM',
          value: String(snap.rows.length),
          hint: HINT_RELS.map((r) => `${r}: ${snap.rows.filter((x) => x.rel === r).length}`).join(' · '),
        },
        { label: 'Elemente mit fetchpriority', value: String(snap.prios.length), hint: 'document.querySelectorAll("[fetchpriority]")' },
        {
          label: 'Resource-Timing-Einträge',
          value: String(snap.resourceCount),
          hint: snap.bufferFull ? 'Puffer evtl. voll (Standard laut Spezifikation: 250), ältere Einträge fehlen dann' : 'performance.getEntriesByType("resource")',
        },
        {
          label: 'Dein Browser kennt (relList.supports)',
          value: snap.support.filter((s) => s.ok).length + ' von 5',
          hint: snap.support.map((s) => `${s.rel} ${s.ok ? 'ja' : 'nein'}`).join(' · '),
        },
        {
          label: 'fetchpriority / Speculation Rules',
          value: `${snap.fetchPrioritySupported ? 'ja' : 'nein'} / ${snap.speculationSupported ? 'ja' : 'nein'}`,
          hint: `'fetchPriority' in HTMLImageElement.prototype · HTMLScriptElement.supports('speculationrules'). Regeln auf dieser Seite: ${snap.speculationScripts}`,
        },
        { label: 'Gelesen', value: snap.time, hint: `document.readyState: ${snap.readyState}` },
      ]
    : [];

  const counts = snap
    ? {
        used: snap.rows.filter((r) => r.status === 'used').length,
        unused: snap.rows.filter((r) => r.status === 'unused').length,
        double: snap.rows.filter((r) => r.status === 'double').length,
      }
    : null;

  return (
    <Playground
      title="Welche Hinweise hat Next.js dieser Seite gegeben?"
      previewLabel="Gemessen auf dieser Seite"
      task={
        <p>
          Die Tabelle liest die echten <code>&lt;link&gt;</code>-Hinweise dieser Lektionsseite aus dem DOM. Zu jeder URL sucht
          sie Einträge in Resource Timing und einen Verbraucher: ein Stylesheet, ein Skript, eine geladene Schrift. Lade
          zum Vergleich die Seite neu oder öffne eine andere Lektion und lies erneut.
        </p>
      }
      controls={
        <>
          <Select label="Filter" value={filter} options={FILTER_OPTIONS} onChange={setFilter} />
          <button type="button" className="btn btn-ghost rh-btn" onClick={refresh}>
            Neu einlesen
          </button>
          <p className="rh-env">
            Umgebung: <strong>{IS_DEV ? 'Entwicklungsserver (next dev)' : 'Produktions-Build (statischer Export)'}</strong>
            <span>
              {IS_DEV
                ? 'Im Dev-Server sehen die Hinweise anders aus als im Build: andere Chunks, Hot-Reload-Skripte.'
                : 'Diese Werte gelten für den statischen Export, so wie er ausgeliefert wird.'}
            </span>
          </p>
        </>
      }
      preview={
        !snap ? (
          <p className="rh-wait">Wird nach dem load-Event gelesen …</p>
        ) : (
          <div className="rh-stack">
            <div className="rh-scroll" tabIndex={0} role="region" aria-labelledby={`${tableId}-cap`}>
              <table className="rh-table">
                <caption id={`${tableId}-cap`}>
                  {rows.length} {rows.length === 1 ? 'Hinweis' : 'Hinweise'} im DOM dieser Seite
                  {filter !== 'alle' ? ` (rel="${filter}")` : ''}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">rel</th>
                    <th scope="col">as</th>
                    <th scope="col">URL (gekürzt)</th>
                    <th scope="col">crossorigin</th>
                    <th scope="col">fetchpriority</th>
                    <th scope="col">Resource Timing</th>
                    <th scope="col">Verbraucher</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={7}>Keine Hinweise dieser Art auf dieser Seite.</td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.key}>
                        <td>
                          <code>{r.rel}</code>
                        </td>
                        <td>{r.as ? <code>{r.as}</code> : '–'}</td>
                        <td>
                          <code className="rh-url" title={r.href}>
                            {r.short}
                          </code>
                        </td>
                        <td>{r.cross === '–' ? '–' : <code>{r.cross || '""'}</code>}</td>
                        <td>{r.prio === '–' ? '–' : <code>{r.prio}</code>}</td>
                        <td>{r.timing}</td>
                        <td>
                          <span className={`rh-badge rh-badge-${r.status}`}>{STATUS_LABEL[r.status]}</span> {r.statusText}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="rh-scroll" tabIndex={0} role="region" aria-labelledby={`${tableId}-cap2`}>
              <table className="rh-table">
                <caption id={`${tableId}-cap2`}>Elemente mit fetchpriority-Attribut</caption>
                <thead>
                  <tr>
                    <th scope="col">Element</th>
                    <th scope="col">fetchpriority</th>
                    <th scope="col">src / href</th>
                  </tr>
                </thead>
                <tbody>
                  {snap.prios.length === 0 ? (
                    <tr>
                      <td colSpan={3}>Kein Element mit fetchpriority.</td>
                    </tr>
                  ) : (
                    snap.prios.map((p) => (
                      <tr key={p.key}>
                        <td>
                          <code>&lt;{p.tag}&gt;</code>
                        </td>
                        <td>
                          <code>{p.value}</code>
                        </td>
                        <td>
                          <code className="rh-url">{p.target}</code>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )
      }
      computed={computed}
      result={
        snap && counts ? (
          <>
            <p>
              {counts.used} {counts.used === 1 ? 'Hinweis hat' : 'Hinweise haben'} einen Verbraucher gefunden, {counts.unused}{' '}
              nicht{counts.double ? `, ${counts.double} URL${counts.double === 1 ? '' : 's'} mit mehreren Einträgen` : ''}.
              „Offen“ heißt: Die Seite kann es nicht prüfen, z.B. bei <code>prefetch</code> für spätere Navigationen.
            </p>
            <p>
              Im Produktions-Build preloadet <code>next/font</code> die beiden Schriften dieser Seite mit{' '}
              <code>as=&quot;font&quot;</code> und <code>crossorigin</code>. Achte in der Spalte „Verbraucher“ darauf, ob die
              Schrift geladen ist. Ein Eintrag mit Initiator <code>link</code> heißt: Der Hinweis hat den Download gestartet.
            </p>
          </>
        ) : undefined
      }
      note={
        <>
          Gemessen in deinem Browser auf dieser Lektionsseite, so wie Next.js sie gebaut hat. Werte im Dev-Server unterscheiden
          sich vom Produktions-Build. „Genutzt“ ist eine Heuristik: gleiche URL bei einem Stylesheet, Skript oder Bild, bei
          Schriften eine passende <code>@font-face</code>-Regel mit Status <code>loaded</code>. Ob ein Preload wirklich aus dem
          Preload-Speicher bedient wurde, zeigt nur das Netzwerk-Panel der DevTools. Mehr zum Ablauf in{' '}
          <Link href="/html/ressourcen-laden/">Ressourcen und der Critical Rendering Path</Link>.
        </>
      }
      onReset={() => {
        setFilter('alle');
        refresh();
      }}
    />
  );
}

// ---------------------------------------------------------------------------------------------
// Teil 2: Hint-Baukasten (berechnet + simuliert)
// ---------------------------------------------------------------------------------------------

type ScenarioId = 'hero' | 'font' | 'api' | 'next' | 'carousel' | 'module';
type HintId = 'none' | 'preload' | 'modulepreload' | 'prefetch' | 'preconnect' | 'dns-prefetch' | 'fetchpriority' | 'speculation';
type AsValue = 'none' | 'image' | 'font' | 'style' | 'script' | 'fetch' | 'document';
type Cors = 'none' | 'anonymous' | 'use-credentials';
type Prio = 'auto' | 'high' | 'low';
type Dest = 'image' | 'font' | 'script' | 'style' | 'fetch' | 'track';
type Mode = 'no-cors' | 'cors';
type Cred = 'include' | 'same-origin';

interface Key {
  destination: Dest | 'document';
  mode: Mode | 'navigate';
  credentials: Cred;
}

interface Scenario {
  id: ScenarioId;
  label: string;
  /** Kurzbeschreibung */
  text: string;
  /** URL der Ressource (relativ = eigene Herkunft https://shop.example) */
  url: string;
  /** Herkunft der Ressource */
  origin: string;
  /** Wie die Seite die Ressource anfordert (Preload-Schlüssel des Verbrauchers) */
  consumer: Key;
  /** Wo die Ressource im Code steht */
  usage: string;
  usageLang: 'html' | 'css';
  goal: string;
}

const OWN_ORIGIN = 'https://shop.example';

const SCENARIOS: Scenario[] = [
  {
    id: 'hero',
    label: 'LCP-Hero-Bild, erst über CSS entdeckt',
    text: 'Das größte Element oben ist ein CSS-Hintergrundbild. Der Browser findet die URL erst, wenn app.css geladen und angewendet ist.',
    url: '/img/hero.avif',
    origin: OWN_ORIGIN,
    consumer: { destination: 'image', mode: 'no-cors', credentials: 'include' },
    usage: `/* app.css */\n.hero {\n  background-image: url(/img/hero.avif);\n}`,
    usageLang: 'css',
    goal: 'LCP',
  },
  {
    id: 'font',
    label: 'Webfont aus @font-face (eigene Domain)',
    text: 'Die Schrift steht nur in app.css. Der Browser lädt sie erst, wenn Text sie braucht, also nach dem CSS.',
    url: '/fonts/brand.woff2',
    origin: OWN_ORIGIN,
    consumer: { destination: 'font', mode: 'cors', credentials: 'same-origin' },
    usage: `/* app.css */\n@font-face {\n  font-family: Brand;\n  src: url(/fonts/brand.woff2) format("woff2");\n}`,
    usageLang: 'css',
    goal: 'Text in Webfont',
  },
  {
    id: 'api',
    label: 'API einer fremden Herkunft (fetch)',
    text: 'app.js ruft nach dem Start eine API auf einer anderen Herkunft auf, ohne Cookies (Standard von fetch).',
    url: 'https://api.example/v1/preise',
    origin: 'https://api.example',
    consumer: { destination: 'fetch', mode: 'cors', credentials: 'same-origin' },
    usage: `<script src="/js/app.js" defer></script>\n<!-- in app.js: -->\n<!-- const res = await fetch('https://api.example/v1/preise'); -->`,
    usageLang: 'html',
    goal: 'Preise da',
  },
  {
    id: 'next',
    label: 'Nächste Seite (/checkout/)',
    text: 'Viele Nutzer klicken nach dem Warenkorb auf „Zur Kasse“. Die Seite /checkout/ ist eine künftige Navigation.',
    url: '/checkout/',
    origin: OWN_ORIGIN,
    consumer: { destination: 'document', mode: 'navigate', credentials: 'include' },
    usage: `<a href="/checkout/">Zur Kasse</a>`,
    usageLang: 'html',
    goal: 'Kasse geladen',
  },
  {
    id: 'carousel',
    label: 'Karussell: Folie 1 ist LCP, Folien 2–4 unsichtbar',
    text: 'Vier Bilder stehen im HTML. Nur Folie 1 ist sichtbar und das LCP-Element. Die anderen konkurrieren um Bandbreite.',
    url: '/img/slide-2.avif',
    origin: OWN_ORIGIN,
    consumer: { destination: 'image', mode: 'no-cors', credentials: 'include' },
    usage: `<img src="/img/slide-1.avif" alt="…">  <!-- LCP -->\n<img src="/img/slide-2.avif" alt="…">\n<img src="/img/slide-3.avif" alt="…">\n<img src="/img/slide-4.avif" alt="…">`,
    usageLang: 'html',
    goal: 'LCP',
  },
  {
    id: 'module',
    label: 'Modul-Abhängigkeit (import)',
    text: 'main.js ist ein Modul und importiert chart.js. Ohne Hinweis entdeckt der Browser chart.js erst, wenn main.js geladen und geparst ist.',
    url: '/js/chart.js',
    origin: OWN_ORIGIN,
    consumer: { destination: 'script', mode: 'cors', credentials: 'same-origin' },
    usage: `<script type="module" src="/js/main.js"></script>\n<!-- in main.js: import { draw } from './chart.js'; -->`,
    usageLang: 'html',
    goal: 'Diagramm-Code läuft',
  },
];

const SCENARIO_OPTIONS = SCENARIOS.map((s) => ({ value: s.id, label: s.label }));

const HINT_OPTIONS: { value: HintId; label: string }[] = [
  { value: 'none', label: 'kein Hinweis' },
  { value: 'preload', label: '<link rel="preload">' },
  { value: 'modulepreload', label: '<link rel="modulepreload">' },
  { value: 'prefetch', label: '<link rel="prefetch">' },
  { value: 'preconnect', label: '<link rel="preconnect">' },
  { value: 'dns-prefetch', label: '<link rel="dns-prefetch">' },
  { value: 'fetchpriority', label: 'fetchpriority am Verbraucher' },
  { value: 'speculation', label: 'Speculation Rules (prefetch)' },
];

const AS_OPTIONS: { value: AsValue; label: string }[] = [
  { value: 'none', label: '(kein as)' },
  { value: 'image', label: 'image' },
  { value: 'font', label: 'font' },
  { value: 'style', label: 'style' },
  { value: 'script', label: 'script' },
  { value: 'fetch', label: 'fetch' },
  { value: 'document', label: 'document' },
];

const CORS_OPTIONS: { value: Cors; label: string }[] = [
  { value: 'none', label: 'ohne' },
  { value: 'anonymous', label: 'crossorigin' },
  { value: 'use-credentials', label: 'use-credentials' },
];

const PRIO_OPTIONS: { value: Prio; label: string }[] = [
  { value: 'auto', label: 'auto' },
  { value: 'high', label: 'high' },
  { value: 'low', label: 'low' },
];

const PRELOAD_DESTS: Dest[] = ['fetch', 'font', 'image', 'script', 'style', 'track'];

/** Laut Spezifikation „create a potential-CORS request“: crossorigin bestimmt mode und credentials mode */
function corsKey(c: Cors): { mode: Mode; credentials: Cred } {
  return { mode: c === 'none' ? 'no-cors' : 'cors', credentials: c === 'anonymous' ? 'same-origin' : 'include' };
}

const corsAttr = (c: Cors) => (c === 'none' ? '' : c === 'anonymous' ? ' crossorigin' : ' crossorigin="use-credentials"');
const prioAttr = (p: Prio) => (p === 'auto' ? '' : ` fetchpriority="${p}"`);
// as="fetch" wird laut Fetch-Standard zur leeren Destination, wie bei fetch()
const keyText = (k: Key) => `${k.destination === 'fetch' ? '"" (fetch)' : k.destination} / ${k.mode} / ${k.credentials}`;

type Level = 'ok' | 'warn' | 'error' | 'info';
interface Finding {
  level: Level;
  text: ReactNode;
  source: string;
}

type Outcome =
  | 'baseline'
  | 'early'
  | 'double'
  | 'wasted'
  | 'late'
  | 'dns'
  | 'connect'
  | 'nav-prefetch'
  | 'slides-low'
  | 'slides-high';

interface Evaluation {
  markup: string;
  /** Wo der Hinweis steht (head, Verbraucher, …) */
  markupLabel: string;
  findings: Finding[];
  outcome: Outcome;
  /** Preload-Schlüssel von Hinweis und Verbraucher, falls relevant */
  keys?: { hint: Key | null; consumer: Key };
}

const LEVEL_LABEL: Record<Level, string> = { ok: 'Passt', warn: 'Warnung', error: 'Fehler', info: 'Hinweis' };

function evaluate(sc: Scenario, hint: HintId, as: AsValue, cors: Cors, prio: Prio): Evaluation {
  const f: Finding[] = [];
  const sameOrigin = sc.origin === OWN_ORIGIN;
  const isNav = sc.id === 'next';
  const inCss = sc.id === 'hero' || sc.id === 'font';

  switch (hint) {
    case 'none': {
      f.push({
        level: 'info',
        text:
          sc.id === 'hero' || sc.id === 'font' || sc.id === 'module'
            ? 'Ohne Hinweis entdeckt der Browser die Ressource spät. Der Preload Scanner sieht nur, was im HTML steht.'
            : sc.id === 'api'
              ? 'Ohne Hinweis baut der Browser die Verbindung zu api.example erst auf, wenn fetch() läuft.'
              : sc.id === 'next'
                ? 'Ohne Hinweis startet die Anfrage für /checkout/ erst beim Klick.'
                : 'Ohne Hinweis laden alle vier Bilder mit ähnlicher Priorität und teilen sich die Bandbreite.',
        source: 'MDN, web.dev',
      });
      return { markup: '<!-- kein Hinweis -->', markupLabel: 'im <head>', findings: f, outcome: 'baseline' };
    }

    case 'preload': {
      const asAttr = as === 'none' ? '' : ` as="${as}"`;
      const typeAttr = as === 'font' ? ' type="font/woff2"' : '';
      let markup = `<link rel="preload" href="${sc.url}"${asAttr}${typeAttr}${corsAttr(cors)}${prioAttr(prio)}>`;
      if (sc.id === 'carousel') markup += '\n<!-- dasselbe für slide-3 und slide-4 -->';
      const dest = as === 'none' || as === 'document' ? null : (as as Dest);
      if (!dest || !PRELOAD_DESTS.includes(dest)) {
        f.push({
          level: 'error',
          text: (
            <>
              {as === 'none' ? 'Ohne as' : <>as=&quot;{as}&quot; ist kein Preload-Ziel</>}: Laut Spezifikation ist die
              Destination dann <code>null</code>, und der Browser lädt <strong>nichts</strong>. Erlaubt sind fetch, font,
              image, script, style und track. (web.dev beschreibt für ein fehlendes as, dass der Browser wie bei einer
              XHR-Anfrage lädt. Wiederverwendbar ist das Ergebnis dann nicht.)
            </>
          ),
          source: 'WHATWG HTML, web.dev',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'baseline', keys: { hint: null, consumer: sc.consumer } };
      }
      const hintKey: Key = { destination: dest, ...corsKey(cors) };
      if (isNav) {
        f.push({
          level: 'error',
          text: (
            <>
              preload ist laut Spezifikation für die <strong>aktuelle</strong> Navigation. Eine Navigation hat die Destination{' '}
              <code>document</code> und nutzt keinen Preload dieser Seite. Die Datei lädt mit hoher Priorität umsonst. Chrome
              meldet laut web.dev etwa 3 Sekunden nach <code>load</code> eine Warnung für ungenutzte Preloads.
            </>
          ),
          source: 'WHATWG HTML, web.dev',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'wasted', keys: { hint: hintKey, consumer: sc.consumer } };
      }
      if (sc.id === 'api' && dest === 'fetch' && cors === 'none') {
        f.push({
          level: 'error',
          text: 'MDN: Für as="fetch" ist crossorigin Pflicht. fetch() fragt im Modus cors an, der Preload ohne crossorigin im Modus no-cors.',
          source: 'MDN',
        });
      }
      const mismatch: string[] = [];
      if (hintKey.destination !== sc.consumer.destination) mismatch.push(`Destination (as="${dest}", gebraucht: ${sc.consumer.destination})`);
      if (hintKey.mode !== sc.consumer.mode) mismatch.push(`Modus (${hintKey.mode}, gebraucht: ${sc.consumer.mode})`);
      if (hintKey.credentials !== sc.consumer.credentials)
        mismatch.push(`Credentials (${hintKey.credentials}, gebraucht: ${sc.consumer.credentials})`);
      if (mismatch.length) {
        f.push({
          level: 'error',
          text: (
            <>
              Der Preload-Schlüssel passt nicht zur späteren Anfrage: {mismatch.join(', ')}. Laut Spezifikation sucht der
              Browser einen Preload nur mit gleicher URL, Destination, Modus und Credentials-Modus. Folge: Die Datei wird{' '}
              <strong>zweimal geladen</strong>.
              {sc.id === 'font' && cors === 'none' && (
                <> Schriften lädt CSS immer im Modus cors, auch von der eigenen Domain. Deshalb braucht der Font-Preload crossorigin.</>
              )}
              {sc.id === 'module' && cors === 'none' && (
                <> Module laden im Modus cors. Nimm modulepreload, dann passt es automatisch.</>
              )}
            </>
          ),
          source: 'WHATWG HTML, MDN, web.dev',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'double', keys: { hint: hintKey, consumer: sc.consumer } };
      }
      f.push({
        level: 'ok',
        text: (
          <>
            Der Preload-Schlüssel ({keyText(hintKey)}) passt zur Anfrage der Seite. Die Datei lädt früh und wird nur einmal
            geladen.
          </>
        ),
        source: 'WHATWG HTML',
      });
      if (sc.id === 'carousel') {
        f.push({
          level: 'warn',
          text: 'Technisch korrekt, aber die Folien 2–4 sind nicht kritisch. Ein Preload macht sie früh und wichtig. Sie konkurrieren dann mit dem LCP-Bild. Besser: fetchpriority="low" an den Folien.',
          source: 'web.dev',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'slides-high', keys: { hint: hintKey, consumer: sc.consumer } };
      }
      if (sc.id === 'module') {
        f.push({
          level: 'info',
          text: 'preload lädt das Modul nur herunter. modulepreload parst und kompiliert es zusätzlich und legt es in die Module Map (MDN).',
          source: 'MDN',
        });
      }
      if (sc.id === 'api') {
        f.push({
          level: 'info',
          text: 'Geht nur, wenn die URL beim Rendern feststeht. Kennst du nur die Herkunft, nimm preconnect mit crossorigin.',
          source: 'MDN',
        });
      }
      if (sc.id === 'hero' && prio !== 'high') {
        f.push({
          level: 'info',
          text: 'Für ein LCP-Bild empfiehlt web.dev zusätzlich fetchpriority="high" am Preload.',
          source: 'web.dev',
        });
      }
      if (prio === 'low' && (sc.id === 'hero' || sc.id === 'font')) {
        f.push({ level: 'warn', text: 'fetchpriority="low" an einer kritischen Ressource bremst sie wieder.', source: 'MDN' });
      }
      if (cors === 'use-credentials' && sc.id !== 'api') {
        f.push({ level: 'warn', text: 'use-credentials schickt Cookies mit. Das braucht nur, wer es serverseitig verlangt.', source: 'MDN' });
      }
      return { markup, markupLabel: 'im <head>', findings: f, outcome: 'early', keys: { hint: hintKey, consumer: sc.consumer } };
    }

    case 'modulepreload': {
      const markup = `<link rel="modulepreload" href="${sc.url}"${as === 'none' ? '' : ` as="${as}"`}${corsAttr(cors)}${prioAttr(prio)}>`;
      const dest = as === 'none' ? 'script' : as;
      const allowed = dest === 'script' || dest === 'style';
      if (!allowed) {
        f.push({
          level: 'error',
          text: (
            <>
              as=&quot;{as}&quot; ist kein Ziel für modulepreload. Erlaubt sind laut Spezifikation json, style, text und
              Skript-Ziele. Der Browser feuert <code>error</code> und lädt nichts.
            </>
          ),
          source: 'WHATWG HTML',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'baseline' };
      }
      if (sc.id === 'module' && dest === 'style') {
        f.push({
          level: 'error',
          text: 'as="style" ist für CSS-Module. chart.js ist JavaScript. Der Browser würde es als CSS-Modul laden und scheitern. Lass as weg (Standard: script).',
          source: 'WHATWG HTML, MDN',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'wasted' };
      }
      if (sc.id !== 'module') {
        f.push({
          level: 'error',
          text: 'modulepreload ist nur für Module (JavaScript-Module, JSON- oder CSS-Module). Diese Ressource ist keins. Der Browser lädt sie im Modus cors als Modul und kann sie nicht verwenden.',
          source: 'WHATWG HTML, MDN',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'wasted' };
      }
      f.push({
        level: 'ok',
        text: 'Richtig für eine Modul-Abhängigkeit: Der Browser lädt chart.js parallel zu main.js, parst es und legt es in die Module Map. Laut MDN ist der Modus immer cors, crossorigin regelt nur die Credentials.',
        source: 'MDN, WHATWG HTML',
      });
      f.push({
        level: 'info',
        text: 'Abhängigkeiten von chart.js lädt der Browser laut MDN nur vielleicht mit. Sicher ist nur, jede Datei einzeln anzugeben.',
        source: 'MDN',
      });
      return { markup, markupLabel: 'im <head>', findings: f, outcome: 'early' };
    }

    case 'prefetch': {
      const markup = `<link rel="prefetch" href="${sc.url}"${corsAttr(cors)}>`;
      if (isNav) {
        f.push({
          level: 'ok',
          text: 'prefetch ist für künftige Navigationen. Der Browser lädt /checkout/ mit niedriger Priorität und legt die Antwort in den HTTP-Cache (MDN).',
          source: 'WHATWG HTML, MDN',
        });
        f.push({
          level: 'warn',
          text: 'Laut MDN-Kompatibilitätsdaten (geprüft Dezember 2026) unterstützt Safari rel="prefetch" nur hinter einem Flag. MDN rät für Dokumente zu Speculation Rules, wo verfügbar. Cache-Control: no-store kann den Prefetch verhindern.',
          source: 'MDN, BCD',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'nav-prefetch' };
      }
      f.push({
        level: 'error',
        text: (
          <>
            prefetch ist für <strong>künftige</strong> Navigationen. Laut Spezifikation darf der Browser die Anfrage verschieben,
            um Anfragen der aktuellen Seite vorzuziehen. Für diese Seite bringt das nichts Verlässliches. Für die aktuelle Seite
            ist preload da.
          </>
        ),
        source: 'WHATWG HTML, MDN',
      });
      return { markup, markupLabel: 'im <head>', findings: f, outcome: 'late' };
    }

    case 'preconnect': {
      const markup = `<link rel="preconnect" href="${sc.origin}"${corsAttr(cors)}>`;
      if (sameOrigin) {
        f.push({
          level: 'error',
          text: 'Die Ressource liegt auf der eigenen Herkunft. Laut MDN bringt preconnect dann nichts, die Verbindung ist schon offen.',
          source: 'MDN',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'baseline' };
      }
      if (cors === 'anonymous') {
        f.push({
          level: 'ok',
          text: 'Passt: fetch() ohne Cookies zu einer fremden Herkunft braucht eine Verbindung ohne Credentials. Laut Spezifikation öffnet preconnect genau so eine nur mit crossorigin.',
          source: 'WHATWG HTML, Fetch',
        });
        f.push({
          level: 'info',
          text: 'Laut web.dev schließt der Browser eine ungenutzte Verbindung nach etwa 10 Sekunden wieder. Nur für Herkünfte, die du sicher und bald brauchst.',
          source: 'web.dev',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'connect' };
      }
      f.push({
        level: 'warn',
        text: (
          <>
            {cors === 'none' ? 'Ohne crossorigin' : 'Mit use-credentials'} öffnet preconnect laut Spezifikation eine Verbindung{' '}
            <strong>mit</strong> Credentials. fetch() ohne Cookies zu einer fremden Herkunft braucht eine ohne. Verbindungen sind
            laut Fetch-Standard nach Credentials getrennt. Nützlich bleibt nur die DNS-Auflösung.
          </>
        ),
        source: 'WHATWG HTML, Fetch, web.dev',
      });
      return { markup, markupLabel: 'im <head>', findings: f, outcome: 'dns' };
    }

    case 'dns-prefetch': {
      const markup = `<link rel="dns-prefetch" href="${sc.origin}">`;
      if (sameOrigin) {
        f.push({
          level: 'error',
          text: 'Eigene Herkunft: Den Namen hat der Browser für das HTML schon aufgelöst.',
          source: 'WHATWG HTML',
        });
        return { markup, markupLabel: 'im <head>', findings: f, outcome: 'baseline' };
      }
      if (cors !== 'none') {
        f.push({ level: 'info', text: 'crossorigin spielt bei dns-prefetch keine Rolle. Aufgelöst wird nur der Name.', source: 'WHATWG HTML' });
      }
      f.push({
        level: 'ok',
        text: 'Spart die DNS-Auflösung, nicht TCP und TLS. Laut MDN gut für weniger wichtige Herkünfte und als Rückfall neben preconnect, in einem eigenen link-Element.',
        source: 'MDN, web.dev',
      });
      return { markup, markupLabel: 'im <head>', findings: f, outcome: 'dns' };
    }

    case 'fetchpriority': {
      const p = prio === 'auto' ? 'auto' : prio;
      if (inCss) {
        f.push({
          level: 'error',
          text: 'Die Ressource steht in CSS. Dort gibt es kein fetchpriority-Attribut, und an der Entdeckung ändert eine Priorität nichts. Nimm preload (für das LCP-Bild mit fetchpriority="high").',
          source: 'web.dev, MDN',
        });
        return {
          markup: `/* in CSS gibt es kein fetchpriority */\n${sc.usage}`,
          markupLabel: 'am Verbraucher',
          findings: f,
          outcome: 'baseline',
        };
      }
      if (isNav) {
        f.push({
          level: 'error',
          text: 'Auf dieser Seite lädt kein Element die nächste Seite. fetchpriority wirkt nur auf Anfragen der aktuellen Seite.',
          source: 'WHATWG HTML',
        });
        return { markup: `<a href="/checkout/">Zur Kasse</a>  <!-- a hat kein fetchpriority -->`, markupLabel: 'am Verbraucher', findings: f, outcome: 'baseline' };
      }
      if (sc.id === 'api') {
        f.push({
          level: prio === 'low' ? 'warn' : 'info',
          text: (
            <>
              Das Gegenstück in JavaScript ist die Option <code>priority</code> von <code>fetch()</code>. Sie ändert die
              Priorität, nicht den Verbindungsaufbau. Laut web.dev ist <code>fetch()</code> in Chrome ohnehin hoch priorisiert.
              Das eigentliche Problem hier ist die Verbindung: preconnect.
            </>
          ),
          source: 'web.dev, Fetch',
        });
        return {
          markup: `const res = await fetch('${sc.url}', { priority: '${p}' });`,
          markupLabel: 'in app.js',
          findings: f,
          outcome: 'baseline',
        };
      }
      if (sc.id === 'module') {
        f.push({
          level: 'error',
          text: 'chart.js hat kein eigenes Element. fetchpriority am Modul-Skript gilt nur für main.js: Laut Spezifikation bekommen importierte Module die Priorität auto. Nimm modulepreload (das kennt selbst fetchpriority).',
          source: 'WHATWG HTML',
        });
        return {
          markup: `<script type="module" src="/js/main.js"${prioAttr(prio)}></script>`,
          markupLabel: 'am Verbraucher',
          findings: f,
          outcome: 'baseline',
        };
      }
      // Karussell
      const markup = `<img src="/img/slide-1.avif" alt="…">  <!-- LCP -->\n<img src="/img/slide-2.avif" alt="…"${prioAttr(prio)}>\n<img src="/img/slide-3.avif" alt="…"${prioAttr(prio)}>\n<img src="/img/slide-4.avif" alt="…"${prioAttr(prio)}>`;
      if (prio === 'low') {
        f.push({
          level: 'ok',
          text: 'Genau das empfiehlt web.dev: Die unsichtbaren Folien bekommen low, damit das sichtbare LCP-Bild die Bandbreite bekommt. Es ist ein Hinweis, kein Befehl.',
          source: 'web.dev',
        });
        return { markup, markupLabel: 'am Verbraucher', findings: f, outcome: 'slides-low' };
      }
      if (prio === 'high') {
        f.push({
          level: 'error',
          text: 'high an den unsichtbaren Folien zieht sie vor. Das LCP-Bild wird langsamer. Wenn überhaupt, gehört high an Folie 1.',
          source: 'web.dev',
        });
        return { markup, markupLabel: 'am Verbraucher', findings: f, outcome: 'slides-high' };
      }
      f.push({ level: 'info', text: 'auto ist der Standard. Es ändert nichts. Wähle low oder high.', source: 'WHATWG HTML' });
      return { markup, markupLabel: 'am Verbraucher', findings: f, outcome: 'baseline' };
    }

    case 'speculation': {
      const markup = `<script type="speculationrules">\n{\n  "prefetch": [{ "urls": ["${sc.url}"] }]\n}\n</script>`;
      if (!isNav) {
        f.push({
          level: 'error',
          text: 'Speculation Rules sind für Navigationen, also ganze Dokumente. Für Ressourcen der aktuellen Seite nimm preload oder fetchpriority.',
          source: 'MDN, Chrome for Developers',
        });
        return { markup, markupLabel: 'im HTML', findings: f, outcome: 'baseline' };
      }
      f.push({
        level: 'ok',
        text: 'Lädt /checkout/ vorab in einen Cache pro Dokument (nicht in den HTTP-Cache). Laut MDN geht das anders als rel="prefetch" auch für fremde Seiten, dort aber nur ohne Cookies für das Ziel.',
        source: 'MDN',
      });
      f.push({
        level: 'warn',
        text: 'Laut MDN-Kompatibilitätsdaten (geprüft Dezember 2026): Chrome und Edge ab 109 (prefetch ab 110), Safari ab 27.3, Firefox nur in der Vorschau mit Teilunterstützung. prerender gibt es nur in Chromium. Ohne Unterstützung passiert nichts, die Seite lädt normal.',
        source: 'BCD',
      });
      return { markup, markupLabel: 'im HTML', findings: f, outcome: 'nav-prefetch' };
    }
  }
}

// ---------- Simulation (Modell, keine Messung) ----------

type BarKind = 'html' | 'css' | 'js' | 'res' | 'conn' | 'waste' | 'doc';
interface Bar {
  label: string;
  start: number;
  end: number;
  kind: BarKind;
}
interface Sim {
  bars: Bar[];
  goal: number;
  /** Zeitpunkt, ab dem gemessen wird (Klick bei Navigationen) */
  from: number;
}

const HTML: Bar = { label: 'HTML', start: 0, end: 100, kind: 'html' };

function simulate(sc: Scenario, outcome: Outcome, prio: Prio): Sim {
  // Priorität verschiebt das Ende eines früh geladenen Preloads (Modell)
  const pf = prio === 'high' ? -30 : prio === 'low' ? 40 : 0;
  switch (sc.id) {
    case 'hero': {
      const css: Bar = { label: 'app.css', start: 100, end: 200, kind: 'css' };
      if (outcome === 'early') {
        const end = 300 + pf;
        return { bars: [HTML, css, { label: 'hero.avif (Preload)', start: 105, end, kind: 'res' }], goal: Math.max(end, 200) + 10, from: 0 };
      }
      if (outcome === 'double')
        return {
          bars: [
            HTML,
            css,
            { label: 'hero.avif (Preload, ungenutzt)', start: 105, end: 300 + pf, kind: 'waste' },
            { label: 'hero.avif (zweiter Download)', start: 230, end: 400, kind: 'res' },
          ],
          goal: 410,
          from: 0,
        };
      const bars = [HTML, css, { label: 'hero.avif (aus CSS entdeckt)', start: 230, end: 380, kind: 'res' as BarKind }];
      if (outcome === 'late') bars.push({ label: 'hero.avif (prefetch, niedrige Priorität)', start: 400, end: 480, kind: 'waste' });
      if (outcome === 'wasted') bars.push({ label: 'zusätzlicher Download', start: 105, end: 220, kind: 'waste' });
      return { bars, goal: outcome === 'wasted' ? 400 : 390, from: 0 };
    }
    case 'font': {
      const css: Bar = { label: 'app.css', start: 100, end: 200, kind: 'css' };
      if (outcome === 'early') {
        const end = 230 + pf;
        return { bars: [HTML, css, { label: 'brand.woff2 (Preload)', start: 105, end, kind: 'res' }], goal: Math.max(end, 200) + 10, from: 0 };
      }
      if (outcome === 'double')
        return {
          bars: [
            HTML,
            css,
            { label: 'brand.woff2 (Preload, ungenutzt)', start: 105, end: 230 + pf, kind: 'waste' },
            { label: 'brand.woff2 (zweiter Download)', start: 230, end: 330, kind: 'res' },
          ],
          goal: 340,
          from: 0,
        };
      const bars = [HTML, css, { label: 'brand.woff2 (aus CSS entdeckt)', start: 230, end: 320, kind: 'res' as BarKind }];
      if (outcome === 'late') bars.push({ label: 'brand.woff2 (prefetch, niedrige Priorität)', start: 400, end: 460, kind: 'waste' });
      if (outcome === 'wasted') bars.push({ label: 'zusätzlicher Download', start: 105, end: 200, kind: 'waste' });
      return { bars, goal: outcome === 'wasted' ? 340 : 330, from: 0 };
    }
    case 'api': {
      const js: Bar = { label: 'app.js (defer)', start: 100, end: 220, kind: 'js' };
      switch (outcome) {
        case 'connect':
          return {
            bars: [HTML, js, { label: 'Verbindung api.example (preconnect)', start: 105, end: 225, kind: 'conn' }, { label: 'GET /v1/preise', start: 230, end: 290, kind: 'res' }],
            goal: 300,
            from: 0,
          };
        case 'dns':
          return {
            bars: [
              HTML,
              js,
              { label: 'DNS api.example (vorab)', start: 105, end: 145, kind: 'conn' },
              { label: 'TCP + TLS', start: 230, end: 310, kind: 'conn' },
              { label: 'GET /v1/preise', start: 310, end: 370, kind: 'res' },
            ],
            goal: 380,
            from: 0,
          };
        case 'early':
          return {
            bars: [
              HTML,
              js,
              { label: 'Verbindung api.example', start: 105, end: 225, kind: 'conn' },
              { label: 'GET /v1/preise (Preload)', start: 225, end: 285 + pf, kind: 'res' },
            ],
            goal: Math.max(285 + pf, 230) + 10,
            from: 0,
          };
        case 'double':
          return {
            bars: [
              HTML,
              js,
              { label: 'Verbindung + GET (Preload, ungenutzt)', start: 105, end: 285, kind: 'waste' },
              { label: 'TCP + TLS (zweite Verbindung)', start: 230, end: 310, kind: 'conn' },
              { label: 'GET /v1/preise (zweiter Download)', start: 310, end: 370, kind: 'res' },
            ],
            goal: 380,
            from: 0,
          };
        default: {
          const bars: Bar[] = [HTML, js, { label: 'Verbindung api.example (DNS, TCP, TLS)', start: 230, end: 350, kind: 'conn' }, { label: 'GET /v1/preise', start: 350, end: 410, kind: 'res' }];
          if (outcome === 'late') bars.push({ label: 'prefetch (niedrige Priorität)', start: 420, end: 500, kind: 'waste' });
          if (outcome === 'wasted') bars.push({ label: 'zusätzlicher Download', start: 105, end: 220, kind: 'waste' });
          return { bars, goal: 420, from: 0 };
        }
      }
    }
    case 'next': {
      const page: Bar = { label: 'Warenkorb: restliche Ressourcen', start: 100, end: 300, kind: 'css' };
      if (outcome === 'nav-prefetch')
        return {
          bars: [HTML, page, { label: '/checkout/ (Prefetch, niedrige Priorität)', start: 320, end: 420, kind: 'doc' }, { label: 'Klick: /checkout/ aus dem Vorab-Cache', start: 600, end: 615, kind: 'doc' }],
          goal: 625,
          from: 600,
        };
      const bars: Bar[] = [HTML, page];
      if (outcome === 'wasted') bars.push({ label: '/checkout/ (Preload, ungenutzt)', start: 105, end: 230, kind: 'waste' });
      bars.push({ label: 'Klick: /checkout/ vom Server', start: 600, end: 720, kind: 'doc' });
      return { bars, goal: 730, from: 600 };
    }
    case 'carousel': {
      if (outcome === 'slides-low')
        return {
          bars: [HTML, { label: 'slide-1 (LCP)', start: 110, end: 220, kind: 'res' }, { label: 'slide-2 bis 4 (low)', start: 120, end: 380, kind: 'waste' }],
          goal: 230,
          from: 0,
        };
      if (outcome === 'slides-high')
        return {
          bars: [HTML, { label: 'slide-2 bis 4 (vorgezogen)', start: 105, end: 260, kind: 'waste' }, { label: 'slide-1 (LCP)', start: 110, end: 340, kind: 'res' }],
          goal: 350,
          from: 0,
        };
      const bars: Bar[] = [HTML, { label: 'slide-1 (LCP)', start: 110, end: 300, kind: 'res' }, { label: 'slide-2 bis 4', start: 110, end: 300, kind: 'waste' }];
      if (outcome === 'late') bars.push({ label: 'prefetch (niedrige Priorität)', start: 400, end: 470, kind: 'waste' });
      if (outcome === 'wasted' || outcome === 'double')
        bars.push({ label: outcome === 'double' ? 'slide-2 bis 4 (Preload, ungenutzt)' : 'zusätzlicher Download', start: 105, end: 220, kind: 'waste' });
      return { bars, goal: outcome === 'wasted' || outcome === 'double' ? 320 : 310, from: 0 };
    }
    case 'module': {
      const main: Bar = { label: 'main.js', start: 110, end: 200, kind: 'js' };
      if (outcome === 'early') {
        const end = 210 + pf;
        return { bars: [HTML, main, { label: 'chart.js (vorab)', start: 110, end, kind: 'js' }], goal: Math.max(end, 200) + 10, from: 0 };
      }
      if (outcome === 'double')
        return {
          bars: [HTML, main, { label: 'chart.js (Preload, ungenutzt)', start: 110, end: 210, kind: 'waste' }, { label: 'chart.js (zweiter Download)', start: 210, end: 310, kind: 'js' }],
          goal: 320,
          from: 0,
        };
      const bars: Bar[] = [HTML, main, { label: 'chart.js (beim Parsen von main.js entdeckt)', start: 210, end: 300, kind: 'js' }];
      if (outcome === 'late') bars.push({ label: 'chart.js (prefetch, niedrige Priorität)', start: 400, end: 460, kind: 'waste' });
      if (outcome === 'wasted') bars.push({ label: 'zusätzlicher Download', start: 105, end: 200, kind: 'waste' });
      return { bars, goal: outcome === 'wasted' ? 320 : 310, from: 0 };
    }
  }
}

function Waterfall({ title, sim, max, goalLabel }: { title: string; sim: Sim; max: number; goalLabel: string }) {
  const pct = (v: number) => `${(v / max) * 100}%`;
  return (
    <figure className="rh-wf">
      <figcaption className="rh-wf-title">
        {title}: <strong>{goalLabel} nach {sim.goal - sim.from} Modell-ms</strong>
        {sim.from > 0 ? ' (ab dem Klick)' : ''}
      </figcaption>
      <ol className="rh-wf-rows">
        {sim.bars.map((b, i) => (
          <li key={i} className="rh-wf-row">
            <span className="rh-wf-label">
              {b.label} <span className="rh-wf-time">{b.start}–{b.end}</span>
            </span>
            <span className="rh-wf-track" aria-hidden="true">
              <span className={`rh-wf-bar rh-k-${b.kind}`} style={{ left: pct(b.start), width: pct(Math.max(b.end - b.start, 4)) }} />
              <span className="rh-wf-goal" style={{ left: pct(sim.goal) }} />
              {sim.from > 0 && <span className="rh-wf-click" style={{ left: pct(sim.from) }} />}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

// ---------- Messung: Was versteht der Browser vom erzeugten Markup? ----------

interface Parsed {
  rel: string;
  relSupported: boolean | null;
  as: string;
  crossOrigin: string;
  fetchPriority: string;
  speculation: boolean | null;
}

/** Markup mit DOMParser lesen. DOMParser führt keine Skripte aus und lädt nichts. */
function parseMarkup(markup: string): Parsed | null {
  if (typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><head>${markup}</head><body>${markup}</body></html>`, 'text/html');
  const link = doc.querySelector('link');
  const probe = document.createElement('link');
  if (link) {
    const rel = link.getAttribute('rel') ?? '';
    return {
      rel,
      relSupported: probe.relList.supports(rel),
      as: link.as,
      crossOrigin: link.crossOrigin === null ? 'null' : link.crossOrigin,
      fetchPriority: (link as HTMLLinkElement & { fetchPriority?: string }).fetchPriority ?? '(unbekannt)',
      speculation: null,
    };
  }
  const el = doc.querySelector('img[fetchpriority], script[fetchpriority], script[type="speculationrules"]') as
    | (HTMLElement & { fetchPriority?: string })
    | null;
  if (!el) return null;
  const isSpec = el.getAttribute('type') === 'speculationrules';
  return {
    rel: '',
    relSupported: null,
    as: '',
    crossOrigin: '',
    fetchPriority: isSpec ? '' : el.fetchPriority ?? '(unbekannt)',
    speculation: isSpec ? typeof HTMLScriptElement.supports === 'function' && HTMLScriptElement.supports('speculationrules') : null,
  };
}

const DEFAULTS = { scenario: 'font' as ScenarioId, hint: 'preload' as HintId, as: 'font' as AsValue, cors: 'none' as Cors, prio: 'auto' as Prio };

export function HintBuilderPlayground() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>(DEFAULTS.scenario);
  const [hint, setHint] = useState<HintId>(DEFAULTS.hint);
  const [as, setAs] = useState<AsValue>(DEFAULTS.as);
  const [cors, setCors] = useState<Cors>(DEFAULTS.cors);
  const [prio, setPrio] = useState<Prio>(DEFAULTS.prio);
  const [parsed, setParsed] = useState<Parsed | null>(null);

  const sc = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const ev = useMemo(() => evaluate(sc, hint, as, cors, prio), [sc, hint, as, cors, prio]);
  const before = useMemo(() => simulate(sc, 'baseline', 'auto'), [sc]);
  const after = useMemo(() => simulate(sc, ev.outcome, prio), [sc, ev.outcome, prio]);
  const max = Math.max(...before.bars.map((b) => b.end), ...after.bars.map((b) => b.end), before.goal, after.goal) + 20;

  useEffect(() => {
    setParsed(parseMarkup(ev.markup));
  }, [ev.markup]);

  const usesAs = hint === 'preload' || hint === 'modulepreload';
  const usesCors = hint === 'preload' || hint === 'modulepreload' || hint === 'prefetch' || hint === 'preconnect';
  const usesPrio = hint === 'preload' || hint === 'modulepreload' || hint === 'fetchpriority';

  // Berechnete Erwartung für die IDL-Werte am erzeugten <link>, zum Vergleich mit der Messung
  const expected =
    parsed && parsed.rel
      ? {
          crossOrigin: !usesCors || cors === 'none' ? 'null' : cors,
          fetchPriority: usesPrio ? prio : 'auto',
          // "document" ist laut Spezifikation kein Schlüsselwort von as, link.as liefert dann ""
          as: usesAs && as !== 'none' && as !== 'document' ? as : '',
        }
      : null;
  const disagree =
    expected &&
    parsed &&
    (expected.crossOrigin !== parsed.crossOrigin ||
      (parsed.fetchPriority !== '(unbekannt)' && expected.fetchPriority !== parsed.fetchPriority) ||
      expected.as !== parsed.as);

  const delta = after.goal - after.from - (before.goal - before.from);
  const errors = ev.findings.filter((x) => x.level === 'error').length;
  const warns = ev.findings.filter((x) => x.level === 'warn').length;

  const computed: ComputedValue[] = [];
  if (parsed) {
    if (parsed.rel) {
      computed.push({
        label: `relList.supports('${parsed.rel}')`,
        value: parsed.relSupported === null ? '–' : parsed.relSupported ? 'ja' : 'nein',
        hint: 'Kennt dein Browser diesen Link-Typ?',
      });
      computed.push({
        label: 'link.as',
        value: parsed.as === '' ? '"" (leer)' : `"${parsed.as}"`,
        hint: 'IDL-Attribut, nur bekannte Werte. Leer = Attribut fehlt oder Wert unbekannt',
      });
      computed.push({ label: 'link.crossOrigin', value: parsed.crossOrigin, hint: 'null = Attribut fehlt (No CORS)' });
      computed.push({ label: 'link.fetchPriority', value: parsed.fetchPriority, hint: 'fehlt das Attribut, gilt auto' });
    } else if (parsed.speculation !== null) {
      computed.push({
        label: "HTMLScriptElement.supports('speculationrules')",
        value: parsed.speculation ? 'ja' : 'nein',
        hint: 'Feature-Erkennung laut MDN',
      });
    } else {
      computed.push({ label: 'element.fetchPriority', value: parsed.fetchPriority, hint: 'IDL-Attribut des Elements' });
    }
  }

  return (
    <Playground
      title="Hint-Baukasten"
      previewLabel="Prüfung und Wasserfall"
      task={
        <p>
          Wähle eine Ressource und einen Hinweis. Der Baukasten erzeugt das Markup, prüft es auf typische Fehler und zeigt
          einen <strong>simulierten</strong> Wasserfall vorher und nachher. Start: ein Font-Preload ohne{' '}
          <code>crossorigin</code>. Schalte <code>crossorigin</code> an und schau, was mit dem zweiten Download passiert.
        </p>
      }
      controls={
        <>
          <Select label="Ressource" value={scenarioId} options={SCENARIO_OPTIONS} onChange={setScenarioId} />
          <Select label="Hinweis" value={hint} options={HINT_OPTIONS} onChange={setHint} />
          <Select label={`as${usesAs ? '' : ' (hier ohne Wirkung)'}`} value={as} options={AS_OPTIONS} onChange={setAs} />
          <Segmented label={`crossorigin${usesCors ? '' : ' (hier ohne Wirkung)'}`} value={cors} options={CORS_OPTIONS} onChange={setCors} />
          <Segmented label={`fetchpriority${usesPrio ? '' : ' (hier ohne Wirkung)'}`} value={prio} options={PRIO_OPTIONS} onChange={setPrio} />
        </>
      }
      preview={
        <div className="rh-stack">
          <p className="rh-scn">{sc.text}</p>
          <div>
            <h4 className="pg-sub">Prüfung (berechnet nach Spezifikation und MDN)</h4>
            <ul className="rh-findings">
              {ev.findings.map((x, i) => (
                <li key={i} className={`rh-finding rh-f-${x.level}`}>
                  <span className="rh-f-label">{LEVEL_LABEL[x.level]}</span>
                  <span>
                    {x.text} <span className="rh-f-src">Quelle: {x.source}</span>
                  </span>
                </li>
              ))}
            </ul>
            {ev.keys && (
              <p className="rh-keys">
                Preload-Schlüssel (Destination / Modus / Credentials): Hinweis{' '}
                <code>{ev.keys.hint ? keyText(ev.keys.hint) : 'keiner, nichts geladen'}</code>, Seite <code>{keyText(ev.keys.consumer)}</code>
              </p>
            )}
          </div>
          <div className="rh-sim" role="group" aria-label="Simulierter Wasserfall, kein echtes Netzwerk">
            <p className="rh-sim-badge">Simulation: vereinfachtes Modell in Modell-Millisekunden, keine Messung</p>
            <Waterfall title="Ohne Hinweis" sim={before} max={max} goalLabel={sc.goal} />
            <Waterfall title="Mit deiner Auswahl" sim={after} max={max} goalLabel={sc.goal} />
            <p className="rh-legend" aria-hidden="true">
              <span className="rh-lg rh-k-html" /> HTML <span className="rh-lg rh-k-css" /> CSS/Seite <span className="rh-lg rh-k-js" /> JS{' '}
              <span className="rh-lg rh-k-conn" /> Verbindung <span className="rh-lg rh-k-res" /> Ressource <span className="rh-lg rh-k-doc" /> Dokument{' '}
              <span className="rh-lg rh-k-waste" /> umsonst oder unwichtig <span className="rh-lg rh-lg-goal" /> Ziel
            </p>
          </div>
        </div>
      }
      code={[
        { lang: sc.usageLang, code: sc.usage, label: 'So nutzt die Seite die Ressource' },
        { lang: 'html', code: ev.markup, label: `Dein Hinweis (${ev.markupLabel})` },
      ]}
      computed={computed}
      result={
        <>
          <p>
            {errors > 0 ? (
              <>
                <strong>
                  {errors} {errors === 1 ? 'Fehler' : 'Fehler'}
                </strong>
                {warns ? ` und ${warns} ${warns === 1 ? 'Warnung' : 'Warnungen'}` : ''}.{' '}
              </>
            ) : warns > 0 ? (
              <>
                <strong>
                  {warns} {warns === 1 ? 'Warnung' : 'Warnungen'}
                </strong>
                .{' '}
              </>
            ) : (
              <>
                <strong>Keine Fehler.</strong>{' '}
              </>
            )}
            Im Modell ist „{sc.goal}“{' '}
            {delta < 0 ? `${-delta} Modell-ms früher` : delta > 0 ? `${delta} Modell-ms später` : 'genauso schnell wie ohne Hinweis'}.
          </p>
          {disagree && (
            <p>
              Achtung: Erwartet waren as=&quot;{expected?.as}&quot;, crossOrigin {expected?.crossOrigin} und fetchPriority{' '}
              {expected?.fetchPriority}. Dein Browser liest das Markup anders als das Modell, siehe „Vom Browser berechnet“.
            </p>
          )}
          <p>
            Unter „Vom Browser berechnet“ misst dein Browser mit <code>DOMParser</code>, wie er das erzeugte Markup versteht. Dabei lädt er nichts.
          </p>
        </>
      }
      note={
        <>
          Die Prüfung ist nach den Regeln aus WHATWG HTML (Preload-Schlüssel, crossorigin, preconnect) und MDN berechnet, nicht
          im Netzwerk gemessen. Der Wasserfall ist ein Modell mit festen Zahlen ohne echtes Netzwerk. Echte Zeiten hängen von
          Netz, Server, Browser und Gerät ab. Es wird keine fremde Herkunft geladen. Zum Preload Scanner siehe{' '}
          <Link href="/html/ressourcen-laden/">Ressourcen und der Critical Rendering Path</Link>, zu Modulen{' '}
          <Link href="/html/script-laden/">script, async, defer und Module</Link>.
        </>
      }
      onReset={() => {
        setScenarioId(DEFAULTS.scenario);
        setHint(DEFAULTS.hint);
        setAs(DEFAULTS.as);
        setCors(DEFAULTS.cors);
        setPrio(DEFAULTS.prio);
      }}
    />
  );
}
