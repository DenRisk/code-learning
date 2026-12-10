'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/speicher-memory-leaks.css';

/*
 * Drei kleine Playgrounds für performance/speicher-memory-leaks.
 * Ehrlich: Wann der Garbage Collector läuft, lässt sich aus einer Seite nicht zuverlässig beobachten.
 * Deshalb zeigen alle drei nur, was dein eigener Code noch erreichen kann (eigene Buchführung,
 * Set.size, Array-Länge, isConnected), nie geschätzte Heap-Zahlen.
 * 1. Leck-Modell: Eine Mini-Komponente registriert echte Listener (window resize), Intervalle und ein Store-Abo.
 *    Mit und ohne Aufräumen 10× ein- und aushängen. Alles wird beim Zurücksetzen und beim Verlassen entfernt.
 * 2. Abgehängte DOM-Knoten: 1000 li erzeugen, einhängen, entfernen, optional in einem Array behalten.
 * 3. Map gegen WeakMap als Cache: Schlüssel freigeben, dann zeigen, was der Code noch sieht.
 */

const fmt = (n: number) => n.toLocaleString('de-DE');

function Mini({ children }: { children: ReactNode }) {
  return <div className="sml-mini">{children}</div>;
}

/** Eigene Werteliste: Die Zahlen stammen aus deinem Code, nicht aus einer Messung des Browsers */
function Stats({ title, items }: { title?: string; items: { label: string; value: string; bad?: boolean }[] }) {
  return (
    <div className="sml-stats">
      {title && <p className="sml-stats-title">{title}</p>}
      <dl>
        {items.map((it) => (
          <div key={it.label} data-bad={it.bad ? '' : undefined}>
            <dt>{it.label}</dt>
            <dd>{it.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Leck-Modell: ein- und aushängen mit und ohne Aufräumen                                   */
/* ------------------------------------------------------------------------------------------ */

const NODES_PER_COMPONENT = 51; // 1 div + 50 span
const MAX_MOUNTS = 100;
const BATCH = 10;

interface Leftover {
  el: HTMLElement;
  onResize: () => void;
  intervalId: number;
  onChange: () => void;
}

interface Counts {
  mounts: number;
  listeners: number;
  intervals: number;
  subs: number;
  detached: number;
  history: boolean[]; // pro Durchlauf: true = etwas blieb zurück
}

const EMPTY: Counts = { mounts: 0, listeners: 0, intervals: 0, subs: 0, detached: 0, history: [] };

export function LeakModelPlayground() {
  const [cleanup, setCleanup] = useState(false);
  const [counts, setCounts] = useState<Counts>(EMPTY);
  const hostRef = useRef<HTMLDivElement>(null);
  // Echter Store wie in einer App: eine Menge von Abonnenten
  const store = useRef(new Set<() => void>());
  const leftovers = useRef<Leftover[]>([]);
  const book = useRef({ listeners: 0, intervals: 0 });
  const history = useRef<boolean[]>([]);

  const releaseAll = () => {
    for (const l of leftovers.current) {
      window.removeEventListener('resize', l.onResize);
      window.clearInterval(l.intervalId);
      store.current.delete(l.onChange);
    }
    leftovers.current = [];
    book.current = { listeners: 0, intervals: 0 };
    history.current = [];
  };

  // Beim Verlassen der Seite alles entfernen, was die Demo registriert hat
  useEffect(() => releaseAll, []);

  const read = (): Counts => ({
    mounts: history.current.length,
    listeners: book.current.listeners,
    intervals: book.current.intervals,
    subs: store.current.size,
    detached: leftovers.current.filter((l) => !l.el.isConnected).length * NODES_PER_COMPONENT,
    history: [...history.current],
  });

  /** Die Mini-Komponente: registriert drei Dinge und gibt ihre Aufräumfunktion zurück */
  const mount = (host: HTMLElement, withCleanup: boolean) => {
    const el = document.createElement('div');
    for (let i = 0; i < NODES_PER_COMPONENT - 1; i++) el.append(document.createElement('span'));
    host.append(el);

    const onResize = () => {
      el.dataset.width = String(window.innerWidth);
    };
    window.addEventListener('resize', onResize);
    book.current.listeners++;

    const intervalId = window.setInterval(() => {
      el.dataset.tick = String(Date.now());
    }, 60_000);
    book.current.intervals++;

    const onChange = () => {
      el.dataset.changed = '';
    };
    store.current.add(onChange);

    return () => {
      el.remove();
      if (withCleanup) {
        window.removeEventListener('resize', onResize);
        book.current.listeners--;
        window.clearInterval(intervalId);
        book.current.intervals--;
        store.current.delete(onChange);
        history.current.push(false);
      } else {
        leftovers.current.push({ el, onResize, intervalId, onChange });
        history.current.push(true);
      }
    };
  };

  const run = () => {
    const host = hostRef.current;
    if (!host) return;
    const n = Math.min(BATCH, MAX_MOUNTS - history.current.length);
    for (let i = 0; i < n; i++) {
      const unmount = mount(host, cleanup);
      unmount();
    }
    setCounts(read());
  };

  const full = counts.mounts >= MAX_MOUNTS;
  const leaked = counts.history.filter(Boolean).length;

  return (
    <Mini>
      <Playground
        title="Was bleibt zurück?"
        task={<p>Häng eine Komponente 10× ein und wieder aus. Was bleibt registriert?</p>}
        onReset={() => {
          releaseAll();
          setCleanup(false);
          setCounts(read());
        }}
        controls={
          <div className="sml-row">
            <Toggle label="Mit Aufräumen" checked={cleanup} onChange={setCleanup} />
            <button type="button" className="btn btn-primary sml-btn" onClick={run} disabled={full}>
              {full ? 'Grenze: 100' : '10× ein und aus'}
            </button>
          </div>
        }
        preview={
          <div className="sml-box">
            <div ref={hostRef} hidden />
            <div className="sml-grid" role="img" aria-label={`${counts.mounts} Durchläufe, davon ${leaked} mit Resten`}>
              {Array.from({ length: Math.max(BATCH, counts.mounts) }, (_, i) => {
                const h = counts.history[i];
                return <span key={i} className="sml-cell" data-state={h === undefined ? 'empty' : h ? 'leak' : 'clean'} />;
              })}
            </div>
            <p className="sml-legend" aria-hidden="true">
              <span className="sml-cell" data-state="leak" /> Reste bleiben <span className="sml-cell" data-state="clean" /> sauber
            </p>
            <Stats
              title="Gezählt vom Code der Demo"
              items={[
                {
                  label: 'Listener, Intervalle, Abos',
                  value: `${counts.listeners} / ${counts.intervals} / ${counts.subs}`,
                  bad: counts.listeners > 0,
                },
                { label: 'Abgehängt, noch erreichbar', value: fmt(counts.detached), bad: counts.detached > 0 },
              ]}
            />
          </div>
        }
        result={
          counts.mounts === 0 ? (
            <p>Noch kein Durchlauf, alle Zähler stehen auf 0.</p>
          ) : leaked === 0 ? (
            <p>{counts.mounts} Durchläufe, nichts bleibt zurück. Das Cleanup nimmt alles wieder weg.</p>
          ) : (
            <p>
              {leaked} ausgehängte Komponenten hängen noch an <code>window</code>, Timern und Store. Deren Closures halten {fmt(counts.detached)}{' '}
              Knoten fest.{cleanup ? ' Späteres Aufräumen repariert alte Reste nicht.' : ''}
            </p>
          )
        }
        note="Echte Listener und Intervalle. Zurücksetzen oder Verlassen der Seite entfernt alle."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Abgehängte DOM-Knoten                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Keep = 'array' | 'none';
const NODE_BATCH = 1000;
const MAX_KEPT = 10_000;

interface DetachedState {
  keep: Keep;
  inDoc: number;
  inDocWhileMounted: number;
  kept: number;
  keptConnected: number;
  runs: number;
}

export function DetachedNodesPlayground() {
  const [keep, setKeep] = useState<Keep>('array');
  const [state, setState] = useState<DetachedState | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const kept = useRef<HTMLElement[]>([]);
  const runs = useRef(0);

  useEffect(() => {
    const list = kept.current;
    return () => {
      list.length = 0;
    };
  }, []);

  const snapshot = (k: Keep, whileMounted: number): DetachedState => {
    const host = hostRef.current;
    return {
      keep: k,
      inDoc: host ? host.querySelectorAll('li').length : 0,
      inDocWhileMounted: whileMounted,
      kept: kept.current.length,
      keptConnected: kept.current.filter((n) => n.isConnected).length,
      runs: runs.current,
    };
  };

  const create = () => {
    const host = hostRef.current;
    if (!host) return;
    const ul = document.createElement('ul');
    for (let i = 0; i < NODE_BATCH; i++) {
      const li = document.createElement('li');
      li.textContent = `Zeile ${i}`;
      ul.append(li);
    }
    host.append(ul);
    const whileMounted = host.querySelectorAll('li').length;
    if (keep === 'array' && kept.current.length < MAX_KEPT) kept.current.push(...(Array.from(ul.children) as HTMLElement[]));
    ul.remove();
    runs.current++;
    setState(snapshot(keep, whileMounted));
  };

  const clearArray = () => {
    kept.current.length = 0;
    setState(snapshot(keep, state?.inDocWhileMounted ?? 0));
  };

  const s = state;
  const computed: ComputedValue[] = s
    ? [
        { label: 'li im Dokument', value: fmt(s.inDoc) },
        { label: 'kept.length', value: fmt(s.kept) },
      ]
    : [];
  const max = Math.max(s?.kept ?? 0, NODE_BATCH);

  return (
    <Mini>
      <Playground
        title="Entfernt, aber erreichbar?"
        task={<p>Ein Klick hängt 1000 li ein und entfernt sie sofort. Behält dein Code sie?</p>}
        onReset={() => {
          kept.current.length = 0;
          runs.current = 0;
          setKeep('array');
          setState(null);
        }}
        controls={
          <>
            <Segmented
              label="Nach dem Entfernen"
              value={keep}
              options={[
                { value: 'array', label: 'In kept behalten' },
                { value: 'none', label: 'Nichts behalten' },
              ]}
              onChange={setKeep}
            />
            <div className="sml-row">
              <button type="button" className="btn btn-primary sml-btn" onClick={create} disabled={keep === 'array' && (s?.kept ?? 0) >= MAX_KEPT}>
                1000 erzeugen
              </button>
              <button type="button" className="btn btn-ghost sml-btn" onClick={clearArray} disabled={!s || s.kept === 0}>
                kept leeren
              </button>
            </div>
          </>
        }
        preview={
          <div className="sml-box">
            <div ref={hostRef} className="sml-host" aria-hidden="true" />
            <div className="sml-bars" role="img" aria-label={s ? `Im Dokument ${s.inDoc}, im Array kept ${s.kept}` : 'Noch nichts erzeugt'}>
              <span className="sml-bar-label">Dokument</span>
              <span className="sml-bar-track">
                <span className="sml-bar sml-bar-doc" style={{ width: `${((s?.inDoc ?? 0) / max) * 100}%` }} />
              </span>
              <span className="sml-bar-val">{fmt(s?.inDoc ?? 0)}</span>
              <span className="sml-bar-label">kept</span>
              <span className="sml-bar-track">
                <span className="sml-bar sml-bar-kept" style={{ width: `${((s?.kept ?? 0) / max) * 100}%` }} />
              </span>
              <span className="sml-bar-val">{fmt(s?.kept ?? 0)}</span>
            </div>
          </div>
        }
        computed={computed}
        result={
          !s ? (
            <p>Noch nichts erzeugt.</p>
          ) : s.kept > 0 ? (
            <p>
              {fmt(s.kept)} li sind abgehängt ({fmt(s.keptConnected)} mit <code>isConnected</code> true), aber über <code>kept</code> erreichbar:
              im Heap Snapshot als <code>Detached</code>.
            </p>
          ) : (
            <p>Kein Verweis bleibt. Der Garbage Collector darf die Knoten freigeben, wann, entscheidet die Engine.</p>
          )
        }
        note="Echte Knoten in einem versteckten Container. Keine Heap-Zahlen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Map gegen WeakMap als Cache                                                              */
/* ------------------------------------------------------------------------------------------ */

type CacheKind = 'map' | 'weakmap';
const KEY_BATCH = 3;

interface User {
  id: number;
}

export function WeakCachePlayground() {
  const [kind, setKind] = useState<CacheKind>('map');
  const [, force] = useState(0);
  const map = useRef(new Map<User, string>());
  const weak = useRef(new WeakMap<User, string>());
  const users = useRef<User[]>([]); // die Referenzen deines Codes
  const created = useRef(0);
  const released = useRef(0);

  const resetAll = () => {
    map.current = new Map();
    weak.current = new WeakMap();
    users.current = [];
    created.current = 0;
    released.current = 0;
  };

  const add = () => {
    for (let i = 0; i < KEY_BATCH; i++) {
      const user: User = { id: ++created.current };
      const value = `Profil ${user.id}`;
      if (kind === 'map') map.current.set(user, value);
      else weak.current.set(user, value);
      users.current.push(user);
    }
    force((n) => n + 1);
  };

  const release = () => {
    released.current += users.current.length;
    users.current = [];
    force((n) => n + 1);
  };

  const switchKind = (k: CacheKind) => {
    resetAll();
    setKind(k);
  };

  const cache: Map<User, string> | WeakMap<User, string> = kind === 'map' ? map.current : weak.current;
  const hasSize = 'size' in cache;
  const reachableByCode = users.current.filter((u) => cache.has(u)).length;
  const mapKeys = kind === 'map' ? [...map.current.keys()] : [];
  const heldOnlyByCache = mapKeys.filter((k) => !users.current.includes(k)).length;

  const chips = Array.from({ length: created.current }, (_, i) => {
    const id = i + 1;
    const mine = users.current.some((u) => u.id === id);
    return { id, mine };
  });

  return (
    <Mini>
      <Playground
        title="Map oder WeakMap?"
        task={<p>Cache Objekte, dann lösch deine Referenzen. Was sieht dein Code noch?</p>}
        onReset={() => {
          resetAll();
          setKind('map');
          force((n) => n + 1);
        }}
        controls={
          <>
            <Segmented
              label="Cache"
              value={kind}
              options={[
                { value: 'map', label: 'Map' },
                { value: 'weakmap', label: 'WeakMap' },
              ]}
              onChange={switchKind}
            />
            <div className="sml-row">
              <button type="button" className="btn btn-primary sml-btn" onClick={add} disabled={created.current >= 6}>
                3 Objekte cachen
              </button>
              <button type="button" className="btn btn-ghost sml-btn" onClick={release} disabled={users.current.length === 0}>
                users = []
              </button>
            </div>
          </>
        }
        preview={
          <div className="sml-box">
            <div className="sml-chips" role="list" aria-label="Erzeugte Nutzerobjekte">
              {chips.length === 0 ? (
                <span role="listitem" className="sml-small">Noch keine Objekte.</span>
              ) : (
                chips.map((c) => (
                  <span key={c.id} role="listitem" className="sml-chip" data-mine={c.mine ? '' : undefined}>
                    {`{ id: ${c.id} }`}
                  </span>
                ))
              )}
            </div>
            <p className="sml-legend" aria-hidden="true">
              <span className="sml-chip sml-chip-key" data-mine="" /> in users <span className="sml-chip sml-chip-key" />{' '}
              {kind === 'map' ? 'nur im Cache' : 'kein Verweis mehr'}
            </p>
            <Stats
              items={[
                { label: 'cache.size', value: hasSize ? String((cache as Map<User, string>).size) : 'undefined' },
                { label: 'Noch abfragbar', value: String(reachableByCode) },
                kind === 'map'
                  ? { label: 'Nur vom Cache gehalten', value: String(heldOnlyByCache), bad: heldOnlyByCache > 0 }
                  : { label: 'Iterierbar?', value: 'nein' },
              ]}
            />
          </div>
        }
        result={
          created.current === 0 ? (
            <p>Cache ein paar Objekte.</p>
          ) : kind === 'map' ? (
            heldOnlyByCache > 0 ? (
              <p>
                Die <code>Map</code> hält {heldOnlyByCache} Objekte fest, die dein Code nicht mehr braucht. <code>map.keys()</code> liefert sie noch.
              </p>
            ) : (
              <p>Jeder Schlüssel ist noch in users. Noch kein Unterschied.</p>
            )
          ) : released.current > 0 ? (
            <p>
              Die <code>WeakMap</code> hält die {released.current} Schlüssel nicht fest, ihre Einträge dürfen verschwinden. Beobachten kannst du das
              nicht.
            </p>
          ) : (
            <p>Lösch jetzt deine Referenzen mit users = [].</p>
          )
        }
        note="Werte aus dem Code, keine Speichermessung."
      />
    </Mini>
  );
}
