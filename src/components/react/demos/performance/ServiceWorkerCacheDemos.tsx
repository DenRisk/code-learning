'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/service-worker-cache.css';

/*
 * Drei kleine Demos für performance/service-worker-cache.
 * Diese Seite registriert KEINEN Service Worker: Ein Worker auf dieser Origin würde jede Seite der Website abfangen.
 * 1. Lebenszyklus: Zustandsmodell nach web.dev „The service worker lifecycle“ und der Service-Workers-Spezifikation.
 * 2. Echte Cache API, nur im eigenen Cache „cl-demo-swc“ mit einer eigenen Datei. Wird beim Verlassen gelöscht.
 * 3. Strategien: reine Rechnung (Modell) mit angenommenen Zeiten.
 */

/* ---------- 1. Lebenszyklus: Wann wird v2 aktiv? ---------- */

type V = 1 | 2;
interface Tab {
  id: number;
  /** Version der Seite (HTML und JS), die im Tab läuft */
  page: V;
  /** Service Worker, der die Requests des Tabs beantwortet */
  ctrl: V;
}
interface Life {
  active: V;
  waiting: boolean;
  tabs: Tab[];
  nextId: number;
  log: string;
}

const MAX_TABS = 2;

const startLife = (): Life => ({
  active: 1,
  waiting: false,
  tabs: [
    { id: 1, page: 1, ctrl: 1 },
    { id: 2, page: 1, ctrl: 1 },
  ],
  nextId: 3,
  log: 'v1 ist aktiv. Auf dem Server liegt schon ein geändertes sw.js.',
});

/** v2 übernimmt: alle Tabs der Registrierung bekommen v2 als Controller */
function activateV2(l: Life): Life {
  return { ...l, active: 2, waiting: false, tabs: l.tabs.map((t) => ({ ...t, ctrl: 2 as V })) };
}

export function ServiceWorkerLifecycleDemo() {
  const [skip, setSkip] = useState(false);
  const [l, setL] = useState<Life>(startLife);

  const restart = (nextSkip: boolean) => {
    setSkip(nextSkip);
    setL(startLife());
  };

  const update = () =>
    setL((p) => {
      if (p.active !== 1 || p.waiting) return p;
      if (skip)
        return {
          ...activateV2(p),
          log: 'v2 wartet nicht, sondern übernimmt sofort und löscht app-v1. Braucht eine alte Seite noch eine Datei daraus, fehlt sie.',
        };
      return { ...p, waiting: true, log: 'v2 ist installiert und wartet. v1 steuert weiter alle Tabs.' };
    });

  const reload = () =>
    setL((p) => {
      if (p.tabs.length === 0) return p;
      const [first, ...rest] = p.tabs;
      return {
        ...p,
        tabs: [{ ...first, page: p.active, ctrl: p.active }, ...rest],
        log: p.waiting
          ? 'Neu laden reicht nicht: v1 steuert den Tab dabei weiter. v2 wartet.'
          : `Tab ${first.id} ist neu geladen und bekommt Seite v${p.active}.`,
      };
    });

  const close = () =>
    setL((p) => {
      if (p.tabs.length === 0) return p;
      const tabs = p.tabs.slice(0, -1);
      const closed = p.tabs[p.tabs.length - 1].id;
      if (tabs.length === 0 && p.waiting) return { ...activateV2({ ...p, tabs }), log: 'Kein Tab nutzt mehr v1. Jetzt wird v2 aktiv und löscht app-v1.' };
      return { ...p, tabs, log: p.waiting ? `Tab ${closed} ist zu. Ein Tab nutzt noch v1, also wartet v2 weiter.` : `Tab ${closed} ist zu.` };
    });

  const open = () =>
    setL((p) => {
      if (p.tabs.length >= MAX_TABS) return p;
      // Solange v2 wartet, beantwortet v1 auch neue Navigationen
      const tab: Tab = { id: p.nextId, page: p.active, ctrl: p.active };
      return { ...p, tabs: [...p.tabs, tab], nextId: p.nextId + 1, log: `Tab ${tab.id} ist offen und bekommt Seite v${p.active}${p.waiting ? ', denn v2 wartet noch' : ''}.` };
    });

  const v2 = l.active === 2 ? 'active' : l.waiting ? 'waiting' : 'none';

  return (
    <MiniPlayground
      title="Wann wird v2 aktiv?"
      task="Finde das Update. Lade dann neu oder schließ beide Tabs. Das ist ein Modell, kein echter Worker."
      onReset={() => restart(false)}
      controls={
        <>
          <Toggle label="Mit skipWaiting()" checked={skip} onChange={restart} />
          <div className="swc-actions">
            <button type="button" className="btn btn-primary swc-btn" onClick={update} disabled={l.active === 2 || l.waiting || l.tabs.length === 0}>
              Update finden
            </button>
            <button type="button" className="btn btn-ghost swc-btn" onClick={reload} disabled={l.tabs.length === 0}>
              Tab neu laden
            </button>
            <button type="button" className="btn btn-ghost swc-btn" onClick={close} disabled={l.tabs.length === 0}>
              Tab schließen
            </button>
            <button type="button" className="btn btn-ghost swc-btn" onClick={open} disabled={l.tabs.length >= MAX_TABS}>
              Tab öffnen
            </button>
          </div>
        </>
      }
      result={l.log}
    >
      <div className="swc-box">
        <div className="swc-workers">
          <div className="swc-worker" data-state={l.active === 1 ? 'active' : 'gone'}>
            <b>Worker v1</b>
            <span>{l.active === 1 ? 'aktiv' : 'ersetzt'}</span>
            <span>{l.active === 1 ? 'Cache app-v1' : 'Cache gelöscht'}</span>
          </div>
          <div className="swc-worker" data-state={v2}>
            <b>Worker v2</b>
            <span>{v2 === 'active' ? 'aktiv' : v2 === 'waiting' ? 'wartet' : 'noch nicht da'}</span>
            <span>{v2 === 'none' ? 'kein Cache' : 'Cache app-v2'}</span>
          </div>
        </div>
        <ul className="swc-tabs" aria-label="Offene Tabs">
          {l.tabs.length === 0 && <li className="swc-tab swc-tab-none">kein Tab offen</li>}
          {l.tabs.map((t) => (
            <li key={t.id} className="swc-tab" data-mixed={t.page !== t.ctrl}>
              <b>Tab {t.id}</b> Seite v{t.page}, Worker v{t.ctrl}
              {t.page !== t.ctrl && <span className="swc-flag">gemischt</span>}
            </li>
          ))}
        </ul>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Echte Cache API in einem eigenen Cache ---------- */

const DEMO_CACHE = 'cl-demo-swc';
const FILE = 'gruss.txt';

interface Entry {
  path: string;
  type: string;
  cc: string;
}
interface MatchResult {
  hit: boolean;
  body?: string;
  ms: number;
}

const demoBase = () => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/service-worker-cache/`;
const pathOf = (url: string) => {
  const u = new URL(url, location.href);
  return u.pathname.replace(demoBase(), '') + u.search;
};
const fmtMs = (ms: number) => `${ms.toLocaleString('de-DE', { maximumFractionDigits: 1 })} ms`;

export function CacheApiDemo() {
  const [query, setQuery] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(false);

  const refresh = useCallback(async () => {
    // caches.has legt keinen Cache an, caches.open schon
    let found: Entry | null = null;
    if (await caches.has(DEMO_CACHE)) {
      const cache = await caches.open(DEMO_CACHE);
      const [req] = await cache.keys();
      const res = req && (await cache.match(req));
      if (res) found = { path: pathOf(req.url), type: res.headers.get('content-type') ?? '(keiner)', cc: res.headers.get('cache-control') ?? '(keiner)' };
    }
    if (alive.current) setEntry(found);
  }, []);

  useEffect(() => {
    alive.current = true;
    const ok = window.isSecureContext && 'caches' in window;
    setSupported(ok);
    if (ok) refresh().catch(() => {});
    return () => {
      alive.current = false;
      // Aufräumen: nur der eigene Demo-Cache
      if (ok) caches.delete(DEMO_CACHE).catch(() => {});
    };
  }, [refresh]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      await fn();
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const put = () =>
    run(async () => {
      const url = demoBase() + FILE;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Server antwortet ${res.status}`);
      const cache = await caches.open(DEMO_CACHE);
      await cache.put(url, res);
      await refresh();
    });

  const match = () =>
    run(async () => {
      const url = demoBase() + FILE + (query ? '?v=2' : '');
      const t0 = performance.now();
      const res = await caches.match(url, { cacheName: DEMO_CACHE });
      const ms = performance.now() - t0;
      const body = await res?.text();
      if (alive.current) setResult({ hit: !!res, body, ms });
    });

  const clear = () =>
    run(async () => {
      await caches.delete(DEMO_CACHE);
      await refresh();
    });

  const wanted = FILE + (query ? '?v=2' : '');
  const off = busy || !supported;

  return (
    <MiniPlayground
      title="Die Cache API im Fenster"
      task="Speichere die Datei und lies sie wieder. Häng dann ?v=2 an und lies noch einmal."
      onReset={() => {
        setQuery(false);
        if (supported) clear();
      }}
      controls={
        <>
          <Toggle
            label="Beim Lesen ?v=2 anhängen"
            checked={query}
            onChange={(v) => {
              setQuery(v);
              setResult(null);
            }}
          />
          <div className="swc-actions">
            <button type="button" className="btn btn-primary swc-btn" onClick={put} disabled={off}>
              Speichern
            </button>
            <button type="button" className="btn btn-ghost swc-btn" onClick={match} disabled={off}>
              Lesen
            </button>
            <button type="button" className="btn btn-ghost swc-btn" onClick={clear} disabled={off}>
              Leeren
            </button>
          </div>
        </>
      }
      result={
        supported === false ? (
          'Dein Browser bietet die Cache API auf dieser Seite nicht an. Sie braucht HTTPS oder localhost.'
        ) : error ? (
          `Fehler: ${error}`
        ) : result?.hit ? (
          <>
            <b>Treffer.</b> Die Antwort kommt aus dem Cache, ohne Request.
          </>
        ) : result ? (
          <>
            <b>Kein Treffer.</b>{' '}
            {entry ? (
              <>
                Die Query gehört zum Schlüssel. Mit <code>ignoreSearch: true</code> gäbe es einen Treffer.
              </>
            ) : (
              <>
                Der Cache ist leer. <code>match()</code> liefert <code>undefined</code> und fragt nicht im Netz nach.
              </>
            )}
          </>
        ) : entry ? (
          'Die Antwort liegt im Cache. Lies sie jetzt.'
        ) : (
          'Der Cache ist leer.'
        )
      }
      details={[
        {
          label: 'Gespeicherte Antwort',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Content-Type', value: entry?.type ?? '–' },
                  { label: 'Cache-Control', value: entry?.cc ?? '–' },
                  { label: <>Dauer von match(), auf diesem Gerät</>, value: result ? fmtMs(result.ms) : '–' },
                ]}
              />
              <p>
                Der Header Cache-Control ändert nichts: <code>match()</code> liefert die Antwort trotzdem. Beim Verlassen der Seite löscht die Demo ihren Cache{' '}
                <code>{DEMO_CACHE}</code>.
              </p>
            </>
          ),
        },
      ]}
    >
      <div className="swc-box">
        <dl className="swc-keys">
          <div data-on={!!entry}>
            <dt>Im Cache</dt>
            <dd>{entry ? entry.path : 'nichts'}</dd>
          </div>
          <div data-on={!!result?.hit}>
            <dt>Gesucht</dt>
            <dd>{wanted}</dd>
          </div>
        </dl>
        <p className="swc-body">{result?.hit ? result.body : result ? 'undefined' : 'Noch nichts gelesen.'}</p>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Welche Antwort bekommt die Seite? ---------- */

type Strategy = 'cache-first' | 'network-first' | 'swr' | 'network-only' | 'cache-only';
type CacheState = 'empty' | 'old' | 'new';
type Net = 'online' | 'slow' | 'offline';

const STRATEGIES: { value: Strategy; label: string }[] = [
  { value: 'cache-first', label: 'Cache first' },
  { value: 'network-first', label: 'Network first' },
  { value: 'swr', label: 'Stale-while-revalidate' },
  { value: 'network-only', label: 'Network only' },
  { value: 'cache-only', label: 'Cache only' },
];

// Angenommene Zeiten im Modell, keine Messung
const T_CACHE = 10;
const T_NET: Record<Net, number> = { online: 300, slow: 3000, offline: 0 };

interface Outcome {
  answer: 'v1' | 'v2' | 'error';
  source: 'cache' | 'network' | 'none';
  ms: number | null;
  net: string;
  after: CacheState;
  text: string;
}

const CACHE_LABEL: Record<CacheState, string> = { empty: 'leer', old: 'v1 (alt)', new: 'v2 (aktuell)' };

/** Modell: was eine Strategie bei gegebenem Cache- und Netzzustand liefert. Der Server hat immer v2. */
function simulate(s: Strategy, c: CacheState, n: Net): Outcome {
  const cached = c === 'empty' ? null : c === 'old' ? 'v1' : 'v2';
  const online = n !== 'offline';
  const fail = (text: string): Outcome => ({ answer: 'error', source: 'none', ms: null, net: online ? 'nein' : 'versucht, scheitert', after: c, text });
  const fromNet = (after: CacheState, text: string): Outcome => ({ answer: 'v2', source: 'network', ms: T_NET[n], net: 'ja, Seite wartet', after, text });
  const fromCache = (net: string, after: CacheState, text: string): Outcome => ({ answer: cached ?? 'error', source: 'cache', ms: T_CACHE, net, after, text });

  switch (s) {
    case 'cache-first':
      if (cached) return fromCache('nein', c, cached === 'v1' ? 'Cache first fragt nie nach. Dass der Server v2 hat, merkt die Seite nicht.' : 'Ein Treffer genügt, es geht kein Request raus.');
      if (online) return fromNet('new', 'Der Cache ist leer. Die Antwort kommt aus dem Netz und liegt danach im Cache.');
      return fail('Kein Treffer und kein Netz. Du kannst dafür eine Offline-Seite liefern.');
    case 'network-first':
      if (online)
        return fromNet(
          'new',
          n === 'slow' ? c === 'empty' ? 'Das Netz ist langsam und der Cache leer. Die Seite muss warten.' : 'Ohne Timeout wartet die Seite die volle Zeit, obwohl der Cache etwas hätte.' : 'Danach liegt v2 auch im Cache.',
        );
      if (cached) return fromCache('versucht, scheitert', c, cached === 'v1' ? 'Das Netz scheitert, der Cache springt ein. v1 ist besser als nichts.' : 'Das Netz scheitert, der Cache springt ein.');
      return fail('Das Netz scheitert und der Cache ist leer. Du kannst dafür eine Offline-Seite liefern.');
    case 'swr':
      if (cached && online)
        return fromCache('im Hintergrund', 'new', cached === 'v1' ? 'Im Hintergrund kommt v2 in den Cache. Beim nächsten Mal ist die Antwort neu.' : 'Im Hintergrund frischt der Worker den Cache auf.');
      if (cached) return fromCache('versucht, scheitert', c, 'Das Auffrischen im Hintergrund scheitert, der Cache bleibt.');
      if (online) return fromNet('new', 'Der Cache ist leer, also wartet die Seite aufs Netz. Danach liegt die Antwort im Cache.');
      return fail('Der Cache ist leer und es gibt kein Netz.');
    case 'network-only':
      if (online) return { ...fromNet(c, 'Der Cache wird weder gelesen noch geschrieben.'), after: c };
      return fail('Ohne Netz gibt es keinen Rückfall auf den Cache.');
    case 'cache-only':
      if (cached) return fromCache('nein', c, cached === 'v1' ? 'Nur der Cache zählt. v1 bleibt, bis ein neuer Worker beim install neu speichert.' : 'Es geht kein Request raus.');
      return { ...fail('Die Datei fehlt im Cache. Cache only klappt nur, wenn sie beim install gespeichert wurde.'), net: 'nein' };
  }
}

export function CacheStrategyDemo() {
  const [s, setS] = useState<Strategy>('cache-first');
  const [c, setC] = useState<CacheState>('old');
  const [n, setN] = useState<Net>('online');
  const o = simulate(s, c, n);
  const time = o.ms === null ? '–' : `${o.ms.toLocaleString('de-DE')} ms`;

  return (
    <MiniPlayground
      title="Was bekommt die Seite?"
      task="Der Server hat schon v2. Wähl eine Strategie und ändere Cache und Netz. Alles ist berechnet."
      onReset={() => {
        setS('cache-first');
        setC('old');
        setN('online');
      }}
      controls={
        <>
          <Select label="Strategie" value={s} options={STRATEGIES} onChange={setS} />
          <Segmented
            label="Im Cache"
            value={c}
            options={[
              { value: 'empty', label: 'leer' },
              { value: 'old', label: 'v1' },
              { value: 'new', label: 'v2' },
            ]}
            onChange={setC}
          />
          <Segmented
            label="Netz"
            value={n}
            options={[
              { value: 'online', label: 'online' },
              { value: 'slow', label: 'langsam' },
              { value: 'offline', label: 'offline' },
            ]}
            onChange={setN}
          />
        </>
      }
      result={o.text}
      details={[
        {
          label: 'Netz und Cache danach',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Netz-Request', value: o.net },
                  { label: 'Cache danach', value: CACHE_LABEL[o.after] },
                ]}
              />
              <p>Angenommene Zeiten im Modell: Cache 10 ms, Netz 300 ms, langsames Netz 3 s.</p>
            </>
          ),
        },
      ]}
    >
      <dl className="swc-answer" data-a={o.answer === 'error' ? 'error' : o.answer === 'v1' ? 'old' : 'new'}>
        <div>
          <dt>Antwort</dt>
          <dd>{o.answer === 'error' ? 'Fehler' : o.answer === 'v1' ? 'v1 (alt)' : 'v2 (neu)'}</dd>
        </div>
        <div>
          <dt>Woher</dt>
          <dd>{o.source === 'cache' ? 'Cache' : o.source === 'network' ? 'Netz' : '–'}</dd>
        </div>
        <div>
          <dt>Zeit (Modell)</dt>
          <dd>{time}</dd>
        </div>
      </dl>
    </MiniPlayground>
  );
}
