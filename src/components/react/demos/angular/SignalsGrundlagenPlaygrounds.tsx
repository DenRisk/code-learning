'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-signals-grundlagen.css';

/*
 * Zwei kleine Demos für angular/signals-grundlagen. Hier läuft kein Angular, sondern eine
 * eigene Mini-Implementierung von signal() und computed() (vereinfacht, aber echt ausgeführt).
 * Vorbild ist der Algorithmus aus packages/core/primitives/signals (README, graph.ts,
 * signal.ts, computed.ts), Stand Angular 22.3:
 * - Schreiben: Gleichheit mit Object.is prüfen, Version erhöhen, Leser als dirty markieren (push).
 * - Lesen: Ein computed rechnet nur neu, wenn es dirty ist UND sich die Version einer
 *   Abhängigkeit geändert hat (pull). Ergibt es einen gleichen Wert, bleibt seine Version.
 * - Abhängigkeiten werden bei jedem Lauf neu gesammelt (dynamisch).
 * Vereinfachung: Angular schiebt die dirty-Markierung nur zu „live“ Lesern (Template, effect).
 * Ein computed ohne solche Leser prüft beim Lesen die Versionen. Das sichtbare Verhalten ist gleich.
 */

/* ------------------------------------------------------------------------------------------ */
/* Mini-Laufzeit                                                                              */
/* ------------------------------------------------------------------------------------------ */

interface RNode {
  name: string;
  kind: 'signal' | 'computed';
  value: unknown;
  /** Steigt bei jedem neuen (nicht gleichen) Wert */
  version: number;
  dirty: boolean;
  /** Schon einmal berechnet? */
  init: boolean;
  /** Abhängigkeiten aus dem letzten Lauf, mit der Version beim Lesen */
  producers: { node: RNode; seen: number }[];
  consumers: Set<RNode>;
  fn?: () => unknown;
  equal: (a: unknown, b: unknown) => boolean;
  /** Wie oft die Rechenfunktion lief */
  runs: number;
}

function createRuntime() {
  let active: RNode | null = null;

  const track = (n: RNode) => {
    if (!active) return;
    if (!active.producers.some((p) => p.node === n)) active.producers.push({ node: n, seen: n.version });
    n.consumers.add(active);
  };

  const markDirty = (n: RNode, marked: RNode[]) => {
    for (const c of n.consumers) {
      if (!c.dirty) {
        c.dirty = true;
        marked.push(c);
        markDirty(c, marked);
      }
    }
  };

  /** Pull: neu rechnen, falls nötig. Gibt zurück, ob die Funktion lief. */
  const refresh = (n: RNode): boolean => {
    if (n.init && !n.dirty) return false;
    if (n.init) {
      const changed = n.producers.some((p) => {
        if (p.node.kind === 'computed') refresh(p.node);
        return p.node.version !== p.seen;
      });
      if (!changed) {
        n.dirty = false;
        return false;
      }
    }
    // Alte Kanten lösen, beim Lauf neu sammeln
    for (const p of n.producers) p.node.consumers.delete(n);
    n.producers = [];
    const prev = active;
    active = n;
    let v: unknown;
    try {
      v = n.fn!();
    } finally {
      active = prev;
    }
    n.runs++;
    if (!n.init || !n.equal(n.value, v)) {
      n.value = v;
      n.version++;
    }
    n.init = true;
    n.dirty = false;
    return true;
  };

  const base = (name: string, kind: RNode['kind']): RNode => ({
    name,
    kind,
    value: undefined,
    version: 0,
    dirty: false,
    init: kind === 'signal',
    producers: [],
    consumers: new Set(),
    equal: Object.is,
    runs: 0,
  });

  return {
    signal(name: string, value: unknown): RNode {
      return { ...base(name, 'signal'), value };
    },
    computed(name: string, fn: () => unknown): RNode {
      return { ...base(name, 'computed'), fn, dirty: true };
    },
    read(n: RNode): unknown {
      if (n.kind === 'computed') refresh(n);
      track(n);
      return n.value;
    },
    refresh,
    /** set(): bei gleichem Wert passiert nichts. Gibt die dirty markierten Leser zurück. */
    set(n: RNode, v: unknown): { changed: boolean; marked: string[] } {
      if (active) throw new Error('Schreiben während einer Berechnung ist nicht erlaubt (wie NG0600)');
      if (n.equal(n.value, v)) return { changed: false, marked: [] };
      n.value = v;
      n.version++;
      const marked: RNode[] = [];
      markDirty(n, marked);
      return { changed: true, marked: marked.map((m) => m.name) };
    },
  };
}

type Runtime = ReturnType<typeof createRuntime>;

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngsg-mini">{children}</div>;
}

const short = (s: string, max = 11) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

/* ------------------------------------------------------------------------------------------ */
/* 1. Abhängigkeitsgraph live                                                                 */
/* ------------------------------------------------------------------------------------------ */

interface GraphModel {
  rt: Runtime;
  first: RNode;
  last: RNode;
  show: RNode;
  full: RNode;
}

function createGraph(): GraphModel {
  const rt = createRuntime();
  const first = rt.signal('firstName', 'Ada');
  const last = rt.signal('lastName', 'Lovelace');
  const show = rt.signal('showFull', true);
  const full = rt.computed('fullName', () =>
    rt.read(show) ? `${rt.read(first) as string} ${rt.read(last) as string}` : rt.read(first),
  );
  return { rt, first, last, show, full };
}

type Flash = { names: string[]; kind: 'push' | 'pull' | 'none'; tick: number };

const SIG_POS: Record<string, number> = { firstName: 4, lastName: 118, showFull: 232 };

export function AbhaengigkeitsgraphPlayground() {
  const model = useRef<GraphModel | null>(null);
  if (!model.current) model.current = createGraph();
  const m = model.current;

  const [, setTick] = useState(0);
  const [first, setFirst] = useState('Ada');
  const [last, setLast] = useState('Lovelace');
  const [show, setShow] = useState(true);
  const [readValue, setReadValue] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [flash, setFlash] = useState<Flash>({ names: [], kind: 'none', tick: 0 });
  const firstId = useId();
  const lastId = useId();

  const push = (line: string) => setLog((l) => [line, ...l].slice(0, 1));
  const rerender = () => setTick((t) => t + 1);

  const write = (node: RNode, value: unknown, label: string) => {
    const wasDirty = m.full.dirty;
    const hasEdge = m.full.producers.some((p) => p.node === node);
    const res = m.rt.set(node, value);
    let line: string;
    if (!res.changed) line = `${label}: gleicher Wert, keine Meldung.`;
    else if (!m.full.init) line = `${label}: fullName wurde noch nie gelesen, es gibt keine Kante.`;
    else if (!hasEdge) line = `${label}: keine Kante zu fullName. fullName bleibt aktuell.`;
    else if (wasDirty) line = `${label}: fullName ist schon dirty. Es wird nichts berechnet.`;
    else line = `${label}: fullName wird dirty. Es wird noch nichts berechnet.`;
    push(line);
    setFlash((f) => ({ names: res.changed && hasEdge ? [node.name] : [], kind: 'push', tick: f.tick + 1 }));
    rerender();
  };

  const doRead = () => {
    const before = m.full.runs;
    const v = String(m.rt.read(m.full));
    const ran = m.full.runs > before;
    setReadValue(v);
    push(ran ? `fullName() lesen: neu berechnet → „${v}“.` : `fullName() lesen: Wert aus dem Cache → „${v}“.`);
    setFlash((f) => ({ names: ran ? m.full.producers.map((p) => p.node.name) : [], kind: 'pull', tick: f.tick + 1 }));
    rerender();
  };

  const reset = () => {
    model.current = createGraph();
    setFirst('Ada');
    setLast('Lovelace');
    setShow(true);
    setReadValue(null);
    setLog([]);
    setFlash((f) => ({ names: [], kind: 'none', tick: f.tick + 1 }));
  };

  const full = m.full;
  const deps = full.producers.map((p) => p.node.name);
  const state = !full.init ? 'noch nie berechnet' : full.dirty ? 'dirty' : 'aktuell';
  const stateKey = !full.init ? 'new' : full.dirty ? 'dirty' : 'clean';
  const sigs = [m.first, m.last, m.show];

  return (
    <Mini>
      <Playground
        title="Abhängigkeiten live"
        task={<p>Werte ändern, dann lesen. Schalte showFull aus und ändere den Nachnamen.</p>}
        onReset={reset}
        controls={
          <>
            <div className="ngsg-row">
              <div className="pg-field">
                <label htmlFor={firstId} className="pg-field-head">
                  firstName
                </label>
                <input
                  id={firstId}
                  className="ngsg-input"
                  type="text"
                  maxLength={12}
                  autoComplete="off"
                  spellCheck={false}
                  value={first}
                  onChange={(e) => {
                    setFirst(e.target.value);
                    write(m.first, e.target.value, `firstName.set('${short(e.target.value, 8)}')`);
                  }}
                />
              </div>
              <div className="pg-field">
                <label htmlFor={lastId} className="pg-field-head">
                  lastName
                </label>
                <input
                  id={lastId}
                  className="ngsg-input"
                  type="text"
                  maxLength={12}
                  autoComplete="off"
                  spellCheck={false}
                  value={last}
                  onChange={(e) => {
                    setLast(e.target.value);
                    write(m.last, e.target.value, `lastName.set('${short(e.target.value, 8)}')`);
                  }}
                />
              </div>
            </div>
            <div className="ngsg-row ngsg-row--end">
              <Toggle
                label="showFull"
                checked={show}
                onChange={(v) => {
                  setShow(v);
                  write(m.show, v, `showFull.set(${String(v)})`);
                }}
              />
              <button type="button" className="btn btn-ghost ngsg-btn ngsg-btn--read" onClick={doRead}>
                fullName() lesen
              </button>
            </div>
          </>
        }
        preview={
          <svg
            className="ngsg-graph"
            viewBox="0 0 340 150"
            role="img"
            aria-label={`Graph. Kanten von ${deps.length ? deps.join(', ') : 'keinem Signal'} zu fullName. fullName ist ${state}, ${full.runs} Berechnungen.`}
            key={flash.tick}
          >
            <defs>
              <marker id="ngsg-g-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" className="ngsg-arrowhead" />
              </marker>
            </defs>
            {sigs.map((s, i) => {
              const x = SIG_POS[s.name];
              const tracked = deps.includes(s.name);
              const lit = flash.names.includes(s.name);
              const tx = 120 + i * 50;
              return (
                <g key={s.name}>
                  <path
                    d={`M${x + 52} 46 L${tx} 92`}
                    className="ngsg-edge"
                    data-tracked={String(tracked)}
                    data-flash={lit ? flash.kind : 'none'}
                    markerEnd={tracked ? 'url(#ngsg-g-arr)' : undefined}
                  />
                  <rect x={x} y={4} width={104} height={42} rx={8} className="ngsg-node ngsg-node--sig" data-flash={lit && flash.kind === 'push' ? 'push' : 'none'} />
                  <text x={x + 52} y={21} textAnchor="middle" className="ngsg-t-name">
                    {s.name}
                  </text>
                  <text x={x + 52} y={38} textAnchor="middle" className="ngsg-t-val">
                    {typeof s.value === 'string' ? `'${short(s.value)}'` : String(s.value)}
                  </text>
                </g>
              );
            })}
            {!deps.includes('lastName') && full.init && (
              <text x={176} y={74} textAnchor="middle" className="ngsg-t-note">
                nicht verfolgt
              </text>
            )}
            <rect x={60} y={94} width={220} height={52} rx={10} className="ngsg-node ngsg-node--comp" data-state={stateKey} />
            <text x={74} y={113} className="ngsg-t-name">
              fullName
            </text>
            <text x={266} y={113} textAnchor="end" className="ngsg-t-badge" data-state={stateKey}>
              {state}
            </text>
            <text x={74} y={135} className="ngsg-t-val">
              {full.init ? `'${short(String(full.value), 20)}'` : '–'}
            </text>
            <text x={266} y={135} textAnchor="end" className="ngsg-t-runs">
              {full.runs}× gerechnet
            </text>
          </svg>
        }
        computed={[
          { label: 'Berechnungen', value: String(full.runs) },
          { label: 'Abhängigkeiten', value: `${deps.length} von 3` },
          { label: 'Gelesen', value: readValue === null ? '–' : `'${short(readValue, 16)}'` },
        ]}
        result={
          <>
            <p aria-live="polite" className="ngsg-result">
              {log[0] ?? 'fullName ist noch nie gelaufen. Erst das Lesen rechnet.'}
            </p>
          </>
        }
        note="Modell: eigene Mini-Implementierung, vereinfacht. Lesen, Versionen und Object.is laufen echt."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Gleichheits-Falle                                                                       */
/* ------------------------------------------------------------------------------------------ */

interface TrapModel {
  rt: Runtime;
  items: RNode;
  count: RNode;
  /** Das Template als Leser: rendert nur, wenn count eine neue Version hat */
  view: RNode;
}

const DRINKS = ['Saft', 'Mate', 'Wasser', 'Kakao', 'Limo', 'Chai'];
const MAX_ITEMS = 5;

function createTrap(): TrapModel {
  const rt = createRuntime();
  const items = rt.signal('items', ['Tee', 'Kaffee']);
  const count = rt.computed('count', () => (rt.read(items) as string[]).length);
  const view = rt.computed('Template', () => rt.read(count));
  rt.refresh(view); // erstes Rendern
  return { rt, items, count, view };
}

type TrapAction = 'push' | 'update' | 'same' | 'copy';

const ACTIONS: { id: TrapAction; code: string }[] = [
  { id: 'push', code: "items().push('…')" },
  { id: 'update', code: "items.update(a => [...a, '…'])" },
  { id: 'same', code: 'items.set(items())' },
  { id: 'copy', code: 'items.set([...items()])' },
];

interface TrapResult {
  action: TrapAction;
  notified: boolean;
  countRan: boolean;
  rendered: boolean;
}

export function GleichheitsFallePlayground() {
  const model = useRef<TrapModel | null>(null);
  if (!model.current) model.current = createTrap();
  const m = model.current;

  const [, setTick] = useState(0);
  const [last, setLast] = useState<TrapResult | null>(null);

  const arr = m.items.value as string[];
  const full = arr.length >= MAX_ITEMS;

  const run = (action: TrapAction) => {
    const current = m.items.value as string[];
    const next = DRINKS[(current.length - 2) % DRINKS.length];
    const countRuns = m.count.runs;
    const viewRuns = m.view.runs;
    let notified = false;
    if (action === 'push') {
      current.push(next); // Mutation: gleiche Referenz, kein set()
    } else if (action === 'update') {
      notified = m.rt.set(m.items, [...current, next]).changed;
    } else if (action === 'same') {
      notified = m.rt.set(m.items, current).changed;
    } else {
      notified = m.rt.set(m.items, [...current]).changed;
    }
    // Change Detection: Das Template prüft nur, wenn es dirty ist
    if (m.view.dirty) m.rt.refresh(m.view);
    setLast({ action, notified, countRan: m.count.runs > countRuns, rendered: m.view.runs > viewRuns });
    setTick((t) => t + 1);
  };

  const reset = () => {
    model.current = createTrap();
    setLast(null);
    setTick((t) => t + 1);
  };

  const shown = m.view.value as number;
  const stale = shown !== arr.length;

  const text = !last
    ? 'Das Template zeigt count(). Probier alle vier Wege.'
    : last.action === 'push'
      ? `Mutation ohne set(): niemand erfährt davon. Array: ${arr.length}, Template: ${shown}.`
      : last.action === 'update'
        ? 'Neues Array: items meldet sich, count rechnet neu, Template rendert.'
        : last.action === 'same'
          ? `Gleiche Referenz: Object.is ist true, set() meldet nichts.${stale ? ' Anzeige bleibt veraltet.' : ''}`
          : last.countRan && !last.rendered
            ? 'Kopie, gleicher Inhalt: count rechnet neu, bleibt aber gleich. Template rendert nicht.'
            : 'Kopie: items meldet sich, count hat einen neuen Wert, Template rendert.';

  return (
    <Mini>
      <Playground
        title="Gleichheits-Falle"
        task={<p>Ändere das Array auf vier Arten. Wer merkt etwas?</p>}
        onReset={reset}
        controls={
          <div className="ngsg-actions">
            {ACTIONS.map((a) => (
              <button
                key={a.id}
                type="button"
                className="btn btn-ghost ngsg-btn ngsg-act"
                data-kind={a.id === 'push' ? 'bad' : 'ok'}
                disabled={full && (a.id === 'push' || a.id === 'update')}
                onClick={() => run(a.id)}
              >
                <code>{a.code}</code>
              </button>
            ))}
          </div>
        }
        preview={
          <div className="ngsg-trap">
            <div className="ngsg-trap-row">
              <span className="ngsg-trap-label">Array im Speicher</span>
              <ul className="ngsg-chips" aria-label={`Array mit ${arr.length} Einträgen`}>
                {arr.map((d, i) => (
                  <li key={`${d}-${i}`}>{d}</li>
                ))}
              </ul>
            </div>
            <div className="ngsg-trap-row">
              <span className="ngsg-trap-label">Template</span>
              <span className="ngsg-view" data-stale={String(stale)}>
                <code>{'{{ count() }}'}</code> → <b>{shown}</b>
                {stale && <em className="ngsg-stale">veraltet</em>}
              </span>
            </div>
          </div>
        }
        computed={[
          { label: 'items gemeldet', value: last ? (last.notified ? 'ja' : 'nein') : '–' },
          { label: 'count gerechnet', value: `${m.count.runs}×` },
          { label: 'Template gerendert', value: `${m.view.runs}×` },
        ]}
        result={
          <p aria-live="polite" className="ngsg-result">
            {text}
            {full && ' Liste voll: Zurücksetzen zum Weitermachen.'}
          </p>
        }
        note="Modell: eigene Mini-Implementierung, Object.is wie in Angular."
      />
    </Mini>
  );
}
