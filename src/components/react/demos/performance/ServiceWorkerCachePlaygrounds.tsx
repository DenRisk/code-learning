'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/service-worker-cache.css';

/*
 * Drei kleine Playgrounds für performance/service-worker-cache.
 * Diese Seite registriert KEINEN Service Worker: Ein Worker auf dieser Origin würde jede Seite der Website abfangen.
 * 1. Strategien: reine Rechnung (Modell) mit angenommenen Zeiten.
 * 2. Lebenszyklus: Zustandsmodell nach web.dev „The service worker lifecycle“ und der Service-Workers-Spezifikation.
 * 3. Echte Cache API, nur im eigenen Cache „cl-demo-swc“ mit zwei eigenen Dateien. Wird beim Verlassen gelöscht.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="swc-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Antwort bekommt die Seite?                                                       */
/* ------------------------------------------------------------------------------------------ */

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
      if (cached) return fromCache('nein', c, cached === 'v1' ? 'Treffer im Cache: Die Seite bekommt v1, obwohl der Server v2 hat. Cache first fragt nie nach.' : 'Treffer im Cache, kein Request.');
      if (online) return fromNet('new', 'Kein Treffer: Antwort aus dem Netz, danach liegt sie im Cache.');
      return fail('Kein Treffer und kein Netz: Fehler, außer du lieferst eine Offline-Seite.');
    case 'network-first':
      if (online)
        return fromNet(
          'new',
          n === 'slow' ? 'Das Netz antwortet, aber langsam. Ohne Timeout wartet network first die volle Zeit, obwohl der Cache etwas hätte.' : 'Antwort aus dem Netz, der Cache wird aktualisiert.',
        );
      if (cached) return fromCache('versucht, scheitert', c, cached === 'v1' ? 'Netz scheitert, Rückfall auf den Cache: v1 ist besser als nichts.' : 'Netz scheitert, Rückfall auf den Cache.');
      return fail('Netz scheitert, Cache leer: Fehler, außer du lieferst eine Offline-Seite.');
    case 'swr':
      if (cached && online)
        return fromCache('im Hintergrund', 'new', cached === 'v1' ? 'Sofort v1 aus dem Cache. Im Hintergrund kommt v2 in den Cache: Beim nächsten Mal ist es neu.' : 'Sofort aus dem Cache, im Hintergrund wird aufgefrischt.');
      if (cached) return fromCache('versucht, scheitert', c, 'Sofort aus dem Cache. Das Auffrischen im Hintergrund scheitert, der Cache bleibt.');
      if (online) return fromNet('new', 'Cache leer: Die Seite wartet aufs Netz, danach liegt die Antwort im Cache.');
      return fail('Cache leer und kein Netz: Fehler.');
    case 'network-only':
      if (online) return { ...fromNet(c, 'Immer übers Netz. Der Cache wird nicht gelesen und nicht geschrieben.'), after: c };
      return fail('Kein Netz, kein Rückfall: Fehler.');
    case 'cache-only':
      if (cached) return fromCache('nein', c, cached === 'v1' ? 'Nur der Cache zählt. v1 bleibt, bis ein neuer Service Worker neu precacht.' : 'Aus dem Cache, kein Request.');
      return { ...fail('Nicht im Cache: Fehler. Cache only braucht Precaching beim install.'), net: 'nein' };
  }
}

export function StrategyPlayground() {
  const [s, setS] = useState<Strategy>('cache-first');
  const [c, setC] = useState<CacheState>('old');
  const [n, setN] = useState<Net>('online');
  const o = simulate(s, c, n);
  const netLabel = n === 'offline' ? 'offline' : `v2 · ${T_NET[n].toLocaleString('de-DE')} ms`;

  return (
    <Mini>
      <Playground
        title="Was bekommt die Seite?"
        task={<p>Der Server hat schon v2. Was liefert die Strategie? Berechnet, kein echter Request.</p>}
        onReset={() => {
          setS('cache-first');
          setC('old');
          setN('online');
        }}
        controls={
          <>
            <Select label="Strategie" value={s} options={STRATEGIES} onChange={setS} />
            <Segmented
              label="Cache"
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
        preview={
          <div className="swc-box">
            <div className="swc-flow" aria-hidden="true">
              <div className="swc-node" data-on={o.source === 'cache'}>
                <span>Cache API</span>
                <b>{CACHE_LABEL[c]}</b>
              </div>
              <div className="swc-node swc-node-sw">
                <span>Service Worker</span>
                <b>{STRATEGIES.find((x) => x.value === s)?.label}</b>
              </div>
              <div className="swc-node" data-on={o.source === 'network'} data-off={n === 'offline'}>
                <span>Netz</span>
                <b>{netLabel}</b>
              </div>
            </div>
            <p className="swc-answer" data-a={o.answer === 'error' ? 'error' : o.answer === 'v1' ? 'old' : 'new'} role="status">
              <b>{o.answer === 'error' ? 'Seite bekommt: Fehler' : `Seite bekommt: ${o.answer}${o.answer === 'v1' ? ' (alt)' : ''} aus ${o.source === 'cache' ? 'dem Cache' : 'dem Netz'}`}</b>
              <span>{o.text}</span>
            </p>
            <dl className="swc-vals">
              <div>
                <dt>Zeit (Modell)</dt>
                <dd>{o.ms === null ? '–' : `${o.ms.toLocaleString('de-DE')} ms`}</dd>
              </div>
              <div>
                <dt>Netz-Request</dt>
                <dd>{o.net}</dd>
              </div>
              <div>
                <dt>Cache danach</dt>
                <dd>{CACHE_LABEL[o.after]}</dd>
              </div>
            </dl>
          </div>
        }
        note="Modell mit angenommenen Zeiten: Cache 10 ms, Netz 300 ms, langsam 3 s."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Lebenszyklus: Wann wird v2 aktiv?                                                       */
/* ------------------------------------------------------------------------------------------ */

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
  caches: string[];
  tabs: Tab[];
  nextId: number;
  log: string;
}

const MAX_TABS = 3;

function startLife(tabs: number): Life {
  return {
    active: 1,
    waiting: false,
    caches: ['app-v1'],
    tabs: Array.from({ length: tabs }, (_, i) => ({ id: i + 1, page: 1 as V, ctrl: 1 as V })),
    nextId: tabs + 1,
    log: 'SW v1 ist aktiv. Auf dem Server liegt schon ein geändertes sw.js (v2).',
  };
}

/** v2 übernimmt: activate löscht app-v1, alle Tabs der Registrierung bekommen v2 als Controller */
function activateV2(l: Life): Life {
  return { ...l, active: 2, waiting: false, caches: ['app-v2'], tabs: l.tabs.map((t) => ({ ...t, ctrl: 2 as V })) };
}

export function LifecyclePlayground() {
  const [skip, setSkip] = useState(false);
  const [tabCount, setTabCount] = useState<'1' | '2'>('2');
  const [l, setL] = useState<Life>(() => startLife(2));

  const restart = (nextSkip: boolean, nextTabs: '1' | '2') => {
    setSkip(nextSkip);
    setTabCount(nextTabs);
    setL(startLife(Number(nextTabs)));
  };

  const canUpdate = l.active === 1 && !l.waiting && l.tabs.length > 0;

  const update = () =>
    setL((p) => {
      if (p.active !== 1 || p.waiting) return p;
      const installed = { ...p, caches: [...p.caches, 'app-v2'] };
      if (skip)
        return {
          ...activateV2(installed),
          log: 'Byte-Vergleich: sw.js ist neu. v2 installiert, skipWaiting() aktiviert sofort. activate löscht app-v1. Die offenen Tabs laufen noch mit Seite v1, ihre Requests beantwortet jetzt v2.',
        };
      return { ...installed, waiting: true, log: 'Byte-Vergleich: sw.js ist neu. v2 installiert (app-v2 gefüllt) und wartet. v1 steuert weiter alle Tabs.' };
    });

  const reload = () =>
    setL((p) => {
      if (p.tabs.length === 0) return p;
      const [first, ...rest] = p.tabs;
      if (p.waiting)
        return {
          ...p,
          tabs: [{ ...first, page: 1, ctrl: 1 }, ...rest],
          log: 'Neu laden reicht nicht: Während des Neuladens steuert v1 den Tab weiter. Die Seite kommt wieder als v1, v2 wartet.',
        };
      return { ...p, tabs: [{ ...first, page: p.active, ctrl: p.active }, ...rest], log: `Tab ${first.id} lädt neu und bekommt Seite v${p.active} von SW v${p.active}.` };
    });

  const close = () =>
    setL((p) => {
      if (p.tabs.length === 0) return p;
      const tabs = p.tabs.slice(0, -1);
      const closed = p.tabs[p.tabs.length - 1].id;
      if (tabs.length === 0 && p.waiting)
        return { ...activateV2({ ...p, tabs }), log: `Tab ${closed} geschlossen. Kein Tab nutzt mehr v1: v2 wird aktiv, activate löscht app-v1.` };
      return { ...p, tabs, log: p.waiting ? `Tab ${closed} geschlossen. Es gibt noch Tabs mit v1, v2 wartet weiter.` : `Tab ${closed} geschlossen.` };
    });

  const open = () =>
    setL((p) => {
      if (p.tabs.length >= MAX_TABS) return p;
      // Solange v2 wartet, beantwortet v1 auch neue Navigationen
      const tab: Tab = { id: p.nextId, page: p.active, ctrl: p.active };
      return { ...p, tabs: [...p.tabs, tab], nextId: p.nextId + 1, log: `Tab ${tab.id} geöffnet: Seite v${p.active} von SW v${p.active}.` };
    });

  const mixed = l.tabs.filter((t) => t.page !== t.ctrl).length;

  return (
    <Mini>
      <Playground
        title="Wann wird v2 aktiv?"
        task={<p>Finde das Update, dann lade neu oder schließ Tabs. Modell, kein echter Worker.</p>}
        onReset={() => restart(false, '2')}
        controls={
          <>
            <Toggle label="install ruft skipWaiting() auf" checked={skip} onChange={(v) => restart(v, tabCount)} />
            <Segmented
              label="Tabs"
              value={tabCount}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
              ]}
              onChange={(v) => restart(skip, v)}
            />
          </>
        }
        preview={
          <div className="swc-box">
            <div className="swc-workers">
              <div className="swc-worker" data-state={l.active === 1 ? 'active' : 'gone'}>
                <b>SW v1</b>
                <span>{l.active === 1 ? 'aktiv' : 'ersetzt'}</span>
              </div>
              <div className="swc-worker" data-state={l.active === 2 ? 'active' : l.waiting ? 'waiting' : 'none'}>
                <b>SW v2</b>
                <span>{l.active === 2 ? 'aktiv' : l.waiting ? 'wartet' : 'noch nicht da'}</span>
              </div>
            </div>
            <ul className="swc-tabs" aria-label="Offene Tabs">
              {l.tabs.length === 0 && <li className="swc-tab swc-tab-none">kein Tab offen</li>}
              {l.tabs.map((t) => (
                <li key={t.id} className="swc-tab" data-mixed={t.page !== t.ctrl}>
                  <b>Tab {t.id}</b> Seite v{t.page} · SW v{t.ctrl}
                  {t.page !== t.ctrl && <span className="swc-flag">gemischt</span>}
                </li>
              ))}
            </ul>
            <div className="swc-actions">
              <button type="button" className="btn btn-ghost swc-btn" onClick={update} disabled={!canUpdate}>
                Update finden
              </button>
              <button type="button" className="btn btn-ghost swc-btn" onClick={reload} disabled={l.tabs.length === 0}>
                Tab {l.tabs[0]?.id ?? ''} neu laden
              </button>
              <button type="button" className="btn btn-ghost swc-btn" onClick={close} disabled={l.tabs.length === 0}>
                Tab schließen
              </button>
              <button type="button" className="btn btn-ghost swc-btn" onClick={open} disabled={l.tabs.length >= MAX_TABS}>
                Tab öffnen
              </button>
            </div>
            <p className="swc-log" role="status">
              {l.log}
            </p>
            <dl className="swc-vals">
              <div>
                <dt>Aktiv</dt>
                <dd>SW v{l.active}</dd>
              </div>
              <div>
                <dt>Caches</dt>
                <dd>{l.caches.join(', ')}</dd>
              </div>
              <div>
                <dt>Tabs gemischt</dt>
                <dd>{mixed}</dd>
              </div>
            </dl>
          </div>
        }
        note={
          <>
            Modell. Gemischt: alte Seite, neuer Worker. Lädt sie eine Datei von v1 nach, fehlt die in app-v2.
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Echte Cache API in einem eigenen Cache                                                  */
/* ------------------------------------------------------------------------------------------ */

const DEMO_CACHE = 'cl-demo-swc';
type FileId = 'gruss.txt' | 'preise.json';

interface Entry {
  path: string;
  type: string;
  cc: string;
}
interface MatchResult {
  path: string;
  hit: boolean;
  status?: number;
  body?: string;
  cc?: string;
  ms: number;
}

const demoBase = () => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/service-worker-cache/`;
const pathOf = (url: string) => {
  const u = new URL(url, location.href);
  return u.pathname.replace(demoBase(), '') + u.search;
};

export function CacheApiPlayground() {
  const [file, setFile] = useState<FileId>('gruss.txt');
  const [query, setQuery] = useState(false);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(false);

  const refresh = useCallback(async () => {
    // caches.has legt keinen Cache an, caches.open schon
    if (!(await caches.has(DEMO_CACHE))) {
      if (alive.current) setEntries([]);
      return;
    }
    const cache = await caches.open(DEMO_CACHE);
    const list: Entry[] = [];
    for (const req of await cache.keys()) {
      const res = await cache.match(req);
      list.push({ path: pathOf(req.url), type: res?.headers.get('content-type') ?? '–', cc: res?.headers.get('cache-control') ?? '(keiner)' });
    }
    if (alive.current) setEntries(list);
  }, []);

  useEffect(() => {
    alive.current = true;
    const ok = typeof window !== 'undefined' && window.isSecureContext && 'caches' in window;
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
      const url = demoBase() + file;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error(`Server antwortet ${res.status}`);
      const cache = await caches.open(DEMO_CACHE);
      await cache.put(url, res);
      setResult(null);
      await refresh();
    });

  const match = () =>
    run(async () => {
      const url = demoBase() + file + (query ? '?v=2' : '');
      const t0 = performance.now();
      const res = await caches.match(url, { cacheName: DEMO_CACHE });
      const ms = performance.now() - t0;
      const path = pathOf(url);
      if (!res) {
        if (alive.current) setResult({ path, hit: false, ms });
        return;
      }
      const body = await res.text();
      if (alive.current) setResult({ path, hit: true, status: res.status, body: body.length > 90 ? `${body.slice(0, 90)} …` : body, cc: res.headers.get('cache-control') ?? '(keiner)', ms });
    });

  const clear = () =>
    run(async () => {
      await caches.delete(DEMO_CACHE);
      setResult(null);
      await refresh();
    });

  const fmtMs = (ms: number) => `${ms.toLocaleString('de-DE', { maximumFractionDigits: 1 })} ms`;

  return (
    <Mini>
      <Playground
        title="Die Cache API im Fenster"
        task={
          <p>
            Speichere eine Datei, dann lies sie mit <code>match()</code>. Echte Cache API, eigener Cache <code>{DEMO_CACHE}</code>.
          </p>
        }
        onReset={() => {
          setFile('gruss.txt');
          setQuery(false);
          if (supported) clear();
        }}
        controls={
          <>
            <Segmented
              label="Datei"
              value={file}
              options={[
                { value: 'gruss.txt', label: 'gruss.txt' },
                { value: 'preise.json', label: 'preise.json' },
              ]}
              onChange={(v) => {
                setFile(v);
                setResult(null);
              }}
            />
            <Toggle
              label="Beim Lesen ?v=2 anhängen"
              checked={query}
              onChange={(v) => {
                setQuery(v);
                setResult(null);
              }}
            />
          </>
        }
        preview={
          supported === false ? (
            <p className="swc-warn">Die Cache API gibt es hier nicht. Sie braucht einen sicheren Kontext (HTTPS oder localhost).</p>
          ) : (
            <div className="swc-box">
              <div className="swc-actions">
                <button type="button" className="btn btn-ghost swc-btn" onClick={put} disabled={busy || !supported}>
                  Speichern (put)
                </button>
                <button type="button" className="btn btn-ghost swc-btn" onClick={match} disabled={busy || !supported}>
                  Lesen (match)
                </button>
                <button type="button" className="btn btn-ghost swc-btn" onClick={clear} disabled={busy || !supported}>
                  Cache leeren
                </button>
              </div>
              <div>
                <p className="swc-small swc-soft">Einträge in {DEMO_CACHE}</p>
                {entries.length === 0 ? (
                  <p className="swc-small">keine</p>
                ) : (
                  <ul className="swc-entries">
                    {entries.map((e) => (
                      <li key={e.path}>
                        <code>{e.path}</code>
                        <span>
                          Content-Type: {e.type}
                          <br />
                          Cache-Control: {e.cc}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="swc-answer" data-a={result ? (result.hit ? 'new' : 'error') : 'none'} role="status">
                {result ? (
                  result.hit ? (
                    <>
                      <b>
                        Treffer für <code>{result.path}</code>, Status {result.status}
                      </b>
                      <span className="swc-body">{result.body}</span>
                    </>
                  ) : (
                    <>
                      <b>
                        Kein Treffer für <code>{result.path}</code>
                      </b>
                      <span>{query ? 'Die Query gehört zum Schlüssel. Mit { ignoreSearch: true } gäbe es einen Treffer.' : 'Nichts gespeichert: match() liefert undefined, kein Netz-Request.'}</span>
                    </>
                  )
                ) : (
                  <span>Noch nichts gelesen.</span>
                )}
              </div>
              {error && <p className="swc-warn">Fehler: {error}</p>}
              <dl className="swc-vals">
                <div>
                  <dt>Einträge</dt>
                  <dd>{entries.length}</dd>
                </div>
                <div>
                  <dt>match()</dt>
                  <dd>{result ? (result.hit ? 'Response' : 'undefined') : '–'}</dd>
                </div>
                <div>
                  <dt>Dauer, auf diesem Gerät</dt>
                  <dd>{result ? fmtMs(result.ms) : '–'}</dd>
                </div>
              </dl>
            </div>
          )
        }
        note="Kein Service Worker im Spiel: Die Cache API gibt es auch im Fenster. Der gespeicherte Cache-Control-Header ändert nichts, match() liefert die Antwort trotzdem. Der Cache wird beim Verlassen der Seite gelöscht."
      />
    </Mini>
  );
}
