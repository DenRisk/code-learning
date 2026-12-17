'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-effects-linked-signal.css';

/*
 * Drei kleine Demos für angular/effects-linked-signal, alle am durchgehenden Beispiel (Shop-Katalog). Hier läuft kein Angular.
 * 1. Auswahl-Labor und 2. Effect-Schleife nutzen eine eigene Mini-Implementierung von Signals (vereinfacht):
 *    signal, linkedSignal, effect und untracked. Lesen ist „pull“ (abgeleitete Werte rechnen beim Lesen neu),
 *    Effects werden beim Schreiben nur vorgemerkt und laufen erst in flush(). flush() steht für die
 *    Change Detection, in der Angular Effects ausführt (angular.dev, Effects-Guide, geprüft Dezember 2026, Angular 22.3).
 * 3. Wofür was? Entscheidungshilfe mit festen Szenarien.
 */

function Mini({ children, cols3 = false }: { children: ReactNode; cols3?: boolean }) {
  return <div className={cols3 ? 'ngel-mini ngel-cols3' : 'ngel-mini'}>{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* Mini-Runtime (eigene Mini-Implementierung, vereinfacht)                                     */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'signal' | 'linked' | 'effect';

interface RNode {
  kind: Kind;
  value: unknown;
  version: number;
  deps: Map<RNode, number>;
  consumers: Set<RNode>;
  dirty: boolean;
  fresh: boolean;
  compute?: () => unknown;
  run?: () => void;
}

interface Sig<T> {
  (): T;
  set(v: T): void;
  update(fn: (v: T) => T): void;
}

interface Hooks {
  onWrite?: (name: string) => void;
  onRun?: () => void;
}

function createRuntime(hooks: Hooks = {}) {
  let active: RNode | null = null;
  const queue: RNode[] = [];
  const node = (kind: Kind): RNode => ({ kind, value: undefined, version: 0, deps: new Map(), consumers: new Set(), dirty: false, fresh: true });

  const track = (n: RNode) => {
    if (!active) return;
    active.deps.set(n, n.version);
    n.consumers.add(active);
  };
  // Schreiben: Abhängige nur markieren. Effects kommen in die Warteschlange, laufen aber noch nicht.
  const notify = (n: RNode) => {
    for (const c of n.consumers) {
      if (c.dirty) continue;
      c.dirty = true;
      if (c.kind === 'effect') queue.push(c);
      else notify(c);
    }
  };
  const depsChanged = (n: RNode): boolean => {
    for (const [d, v] of n.deps) {
      if (d.kind === 'linked') refresh(d);
      if (d.version !== v) return true;
    }
    return false;
  };
  const clearDeps = (n: RNode) => {
    for (const d of n.deps.keys()) d.consumers.delete(n);
    n.deps.clear();
  };
  // Lesen: Abgeleitetes rechnet erst jetzt neu, und nur, wenn sich eine Quelle geändert hat
  const refresh = (n: RNode) => {
    if (!n.fresh && !n.dirty) return;
    if (!n.fresh && !depsChanged(n)) {
      n.dirty = false;
      return;
    }
    clearDeps(n);
    const prev = active;
    active = n;
    let v: unknown;
    try {
      v = n.compute!();
    } finally {
      active = prev;
    }
    if (n.fresh || !Object.is(v, n.value)) {
      n.value = v;
      n.version++;
    }
    n.fresh = false;
    n.dirty = false;
  };

  function signal<T>(initial: T, name: string): Sig<T> {
    const n = node('signal');
    n.value = initial;
    n.fresh = false;
    const get = (() => {
      track(n);
      return n.value as T;
    }) as Sig<T>;
    get.set = (v: T) => {
      if (Object.is(v, n.value)) return;
      n.value = v;
      n.version++;
      hooks.onWrite?.(name);
      notify(n);
    };
    // wie in Angular: update() liest den alten Wert ohne Tracking
    get.update = (fn) => get.set(fn(n.value as T));
    return get;
  }

  function linkedWith<T>(compute: (n: RNode) => T, name: string): Sig<T> {
    const n = node('linked');
    n.compute = () => compute(n);
    const get = (() => {
      refresh(n);
      track(n);
      return n.value as T;
    }) as Sig<T>;
    get.set = (v: T) => {
      refresh(n);
      if (Object.is(v, n.value)) return;
      n.value = v;
      n.version++;
      hooks.onWrite?.(name);
      notify(n);
    };
    get.update = (fn) => {
      refresh(n);
      get.set(fn(n.value as T));
    };
    return get;
  }

  /** linkedSignal(() => …) */
  const linkedShort = <T,>(fn: () => T, name: string) => linkedWith(() => fn(), name);

  /** linkedSignal({ source, computation }) */
  function linkedLong<S, T>(
    opts: { source: () => S; computation: (s: S, prev?: { source: S; value: T }) => T },
    name: string,
  ): Sig<T> {
    let srcVal: S;
    let has = false;
    return linkedWith<T>((n) => {
      const s = opts.source();
      const v = opts.computation(s, has ? { source: srcVal, value: n.value as T } : undefined);
      srcVal = s;
      has = true;
      return v;
    }, name);
  }

  function effect(fn: () => void) {
    const n = node('effect');
    n.run = () => {
      clearDeps(n);
      n.dirty = false;
      n.fresh = false;
      const prev = active;
      active = n;
      try {
        fn();
      } finally {
        active = prev;
      }
      hooks.onRun?.();
    };
    // Ein Effect läuft mindestens einmal
    n.dirty = true;
    queue.push(n);
  }

  function untracked<T>(read: () => T): T {
    const prev = active;
    active = null;
    try {
      return read();
    } finally {
      active = prev;
    }
  }

  /** Steht für die Change Detection: vorgemerkte Effects ausführen */
  function flush(max = 50) {
    let runs = 0;
    while (queue.length) {
      const e = queue.shift()!;
      if (e.fresh || depsChanged(e)) {
        e.run!();
        runs++;
        if (runs >= max) {
          for (const q of queue) q.dirty = false;
          queue.length = 0;
          e.dirty = false;
          return { runs, stopped: true };
        }
      } else {
        e.dirty = false;
      }
    }
    return { runs, stopped: false };
  }

  return { signal, linkedShort, linkedLong, effect, untracked, flush };
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Auswahl-Labor                                                                            */
/* ------------------------------------------------------------------------------------------ */

// Vereinfacht: Produkte als Namen statt als Objekte mit id
const START = ['Jacke', 'Mütze', 'Schal', 'Stiefel'];
const POOL = ['Socken', 'Gürtel', 'Weste'];
const VARIANTS = [
  { id: 'A', name: 'effect' },
  { id: 'B', name: 'linkedSignal kurz' },
  { id: 'C', name: 'linkedSignal lang' },
] as const;

function buildLab() {
  const stats = { runs: 0 };
  const rt = createRuntime({ onRun: () => stats.runs++ });
  const items = rt.signal<string[]>(START, 'visible');

  // A: Auswahl als eigenes Signal, ein Effect repariert sie
  const selA = rt.signal(START[0], 'selA');
  rt.effect(() => {
    const list = items();
    const current = rt.untracked(selA);
    if (!list.includes(current)) selA.set(list[0]);
  });
  // B: Kurzform, setzt bei jeder Änderung von items zurück
  const selB = rt.linkedShort(() => items()[0], 'selB');
  // C: Langform, behält die Auswahl, wenn es sie noch gibt
  const selC = rt.linkedLong<string[], string>(
    {
      source: items,
      computation: (list, previous) => (previous && list.includes(previous.value) ? previous.value : list[0]),
    },
    'selC',
  );
  rt.flush(); // erstes Rendern: der Effect läuft einmal
  return { rt, stats, items, sels: [selA, selB, selC] as const };
}

type LabAction = 'start' | 'pick' | 'sort' | 'add' | 'remove';

interface LabSnap {
  items: string[];
  before: string[];
  direct: string[];
  after: string[];
  action: LabAction;
  arg: string;
  runsNow: number;
  runs: number;
  stale: number;
  lost: number;
  pool: number;
}

function snapStart(lab: ReturnType<typeof buildLab>): LabSnap {
  const v = lab.sels.map((s) => s());
  return { items: lab.items(), before: v, direct: v, after: v, action: 'start', arg: '', runsNow: lab.stats.runs, runs: lab.stats.runs, stale: 0, lost: 0, pool: 0 };
}

const q = (s: string) => `„${s}“`;

function cellState(value: string, before: string, list: string[], beforeList: string[]) {
  if (!list.includes(value)) return 'invalid' as const;
  if (value !== before && list.includes(before) && beforeList.includes(before)) return 'lost' as const;
  return 'ok' as const;
}

function labText(s: LabSnap, beforeList: string[]): string {
  if (s.action === 'start') return `Alle drei wählen ${q(s.after[0])}. Der Effect von A lief einmal.`;
  if (s.action === 'pick') return `Alle drei übernehmen ${q(s.arg)} sofort. Der Effect läuft nicht, er liest nur visible.`;
  const parts: string[] = [];
  // A
  if (!s.items.includes(s.direct[0])) parts.push(`A zeigt kurz ${q(s.direct[0])}, das fehlt. Erst der Effect repariert.`);
  else parts.push('A: Effect lief, ohne Änderung.');
  // B
  const b = cellState(s.after[1], s.before[1], s.items, beforeList);
  if (b === 'lost') parts.push(`B verliert ${q(s.before[1])}, obwohl es noch da ist.`);
  else if (s.after[1] !== s.before[1]) parts.push(`B: neu ${q(s.after[1])}.`);
  else parts.push(`B bleibt zufällig.`);
  // C
  if (s.after[2] === s.before[2]) parts.push(`C behält ${q(s.after[2])}.`);
  else parts.push(`C nimmt ${q(s.after[2])}.`);
  return parts.join(' ');
}

export function AuswahlLaborPlayground() {
  const labRef = useRef<ReturnType<typeof buildLab> | null>(null);
  if (!labRef.current) labRef.current = buildLab();
  const [snap, setSnap] = useState<LabSnap>(() => snapStart(labRef.current!));
  const [beforeList, setBeforeList] = useState<string[]>(START);

  const lab = labRef.current;

  const change = (action: Exclude<LabAction, 'start' | 'pick'>) => {
    const before = lab.sels.map((s) => s());
    const oldList = lab.items();
    const runs0 = lab.stats.runs;
    let arg = '';
    let pool = snap.pool;
    let next: string[];
    if (action === 'sort') next = [...oldList].reverse();
    else if (action === 'add') {
      arg = POOL[pool];
      pool++;
      next = [arg, ...oldList];
    } else {
      arg = before[2];
      next = oldList.filter((x) => x !== arg);
    }
    // Event-Handler: Liste setzen und sofort lesen
    lab.items.set(next);
    const direct = lab.sels.map((s) => s());
    // Change Detection: vorgemerkte Effects laufen
    lab.rt.flush();
    const after = lab.sels.map((s) => s());
    const staleNow = next.includes(direct[0]) ? 0 : 1;
    const lostNow = cellState(after[1], before[1], next, oldList) === 'lost' ? 1 : 0;
    setBeforeList(oldList);
    setSnap({
      items: next,
      before,
      direct,
      after,
      action,
      arg,
      runsNow: lab.stats.runs - runs0,
      runs: lab.stats.runs,
      stale: snap.stale + staleNow,
      lost: snap.lost + lostNow,
      pool,
    });
  };

  const pick = (item: string) => {
    const before = lab.sels.map((s) => s());
    const runs0 = lab.stats.runs;
    lab.sels.forEach((s) => s.set(item));
    const direct = lab.sels.map((s) => s());
    lab.rt.flush();
    const after = lab.sels.map((s) => s());
    setBeforeList(lab.items());
    setSnap({ ...snap, items: lab.items(), before, direct, after, action: 'pick', arg: item, runsNow: lab.stats.runs - runs0, runs: lab.stats.runs });
  };

  const reset = () => {
    labRef.current = buildLab();
    setBeforeList(START);
    setSnap(snapStart(labRef.current));
  };

  const removeTarget = snap.after[2];
  const listChanged = snap.action !== 'start' && snap.action !== 'pick';

  return (
    <Mini cols3>
      <Playground
        title="Auswahl-Labor"
        task={
          <p>
            Wähl den <strong>Schal</strong>, dann ändere die Liste. Wer behält die Wahl?
          </p>
        }
        onReset={reset}
        controls={
          <div className="ngel-btns">
            <button type="button" className="btn btn-ghost ngel-btn" onClick={() => change('sort')}>
              Umsortieren
            </button>
            <button type="button" className="btn btn-ghost ngel-btn" disabled={snap.pool >= POOL.length} onClick={() => change('add')}>
              {snap.pool < POOL.length ? `+ ${POOL[snap.pool]}` : 'voll'}
            </button>
            <button type="button" className="btn btn-ghost ngel-btn" disabled={snap.items.length <= 1} onClick={() => change('remove')}>
              <span aria-hidden="true">− {removeTarget}</span>
              <span className="ngel-visually-hidden">{removeTarget} ausverkauft, entfernen</span>
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngel-lab">
            <div className="ngel-items" role="group" aria-label="visible: sichtbare Produkte, antippen zum Auswählen">
              {snap.items.map((it) => {
                const by = VARIANTS.filter((_, i) => snap.after[i] === it).map((v) => v.id);
                return (
                  <button
                    key={it}
                    type="button"
                    className="ngel-item"
                    data-sel={by.length > 0 || undefined}
                    onClick={() => pick(it)}
                  >
                    {it}
                    {by.length > 0 && (
                      <span className="ngel-tags" aria-hidden="true">
                        {by.join('')}
                      </span>
                    )}
                    {by.length > 0 && <span className="ngel-visually-hidden">, gewählt in {by.join(', ')}</span>}
                  </button>
                );
              })}
            </div>
            <table className="ngel-table">
              <caption className="ngel-visually-hidden">Auswahl der drei Varianten direkt nach set() und nach der Change Detection</caption>
              <thead>
                <tr>
                  <th scope="col">Variante</th>
                  <th scope="col">nach set()</th>
                  <th scope="col">nach CD</th>
                </tr>
              </thead>
              <tbody>
                {VARIANTS.map((v, i) => {
                  const d = listChanged ? cellState(snap.direct[i], snap.before[i], snap.items, beforeList) : 'ok';
                  const a = listChanged ? cellState(snap.after[i], snap.before[i], snap.items, beforeList) : 'ok';
                  return (
                    <tr key={v.id}>
                      <th scope="row">
                        {v.id} <span className="ngel-vname">{v.name}</span>
                      </th>
                      {([
                        [snap.direct[i], d],
                        [snap.after[i], a],
                      ] as const).map(([val, st], k) => (
                        <td key={k} data-st={st}>
                          {val}
                          {st === 'invalid' && <span className="ngel-flag"> fehlt</span>}
                          {st === 'lost' && <span className="ngel-flag"> zurück</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        }
        computed={[
          { label: 'A: Effect-Läufe', value: `${snap.runs}×` },
          { label: 'A: ungültig gelesen', value: `${snap.stale}×` },
          { label: 'B: Wahl verloren', value: `${snap.lost}×` },
        ]}
        result={
          <p role="status" className="ngel-result">
            {labText(snap, beforeList)}
          </p>
        }
        note={<>Modell: eigene Mini-Implementierung, vereinfacht. CD = Change Detection.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Effect-Schleife                                                                          */
/* ------------------------------------------------------------------------------------------ */

type LoopMode = 'tracked' | 'untracked' | 'update';
const MAX_RUNS = 10;
const PRODUCTS = ['Jacke', 'Mütze', 'Schal', 'Stiefel'];

const LOOP_CODE: Record<LoopMode, string> = {
  tracked: 'this.recent.set([...this.recent(), p]);',
  untracked: 'this.recent.set([...untracked(this.recent), p]);',
  update: 'this.recent.update((r) => [...r, p]);',
};

function buildLoop(mode: LoopMode) {
  const stats = { runs: 0 };
  const rt = createRuntime({ onRun: () => stats.runs++ });
  const query = rt.signal(PRODUCTS[0], 'selected');
  const history = rt.signal<string[]>([], 'recent');
  rt.effect(() => {
    const p = query();
    if (mode === 'tracked') history.set([...history(), p]);
    else if (mode === 'untracked') history.set([...rt.untracked(history), p]);
    else history.update((h) => [...h, p]);
  });
  const first = rt.flush(MAX_RUNS);
  return { rt, stats, query, history, first };
}

interface LoopSnap {
  history: string[];
  query: string;
  lastRuns: number;
  stopped: boolean;
  total: number;
  step: number;
}

export function EffectSchleifePlayground() {
  const [mode, setMode] = useState<LoopMode>('tracked');
  const ref = useRef<ReturnType<typeof buildLoop> | null>(null);
  const make = (m: LoopMode): LoopSnap => {
    ref.current = buildLoop(m);
    const r = ref.current;
    return { history: r.history(), query: r.query(), lastRuns: r.first.runs, stopped: r.first.stopped, total: r.stats.runs, step: 0 };
  };
  const [snap, setSnap] = useState<LoopSnap>(() => make('tracked'));

  const switchMode = (m: LoopMode) => {
    setMode(m);
    setSnap(make(m));
  };

  const changeQuery = () => {
    const r = ref.current!;
    const step = snap.step + 1;
    r.query.set(PRODUCTS[step % PRODUCTS.length]);
    const res = r.rt.flush(MAX_RUNS);
    setSnap({ history: r.history(), query: r.query(), lastRuns: res.runs, stopped: res.stopped, total: r.stats.runs, step });
  };

  const shown = snap.history.slice(-4);
  const hidden = snap.history.length - shown.length;

  let text: string;
  if (mode === 'tracked') {
    text = `Er liest und schreibt recent. Jeder Schreibvorgang startet ihn neu. Abbruch nach ${MAX_RUNS} Läufen.`;
  } else if (mode === 'untracked') {
    text = 'untracked() liest ohne Abhängigkeit. Ein Lauf pro neuem Produkt.';
  } else {
    text = 'update() liest den alten Wert ohne Tracking. Ein Lauf pro neuem Produkt.';
  }

  return (
    <Mini>
      <Playground
        title="Effect-Schleife"
        task={<p>Ein Effect merkt sich jedes gewählte Produkt in recent. Wie liest er recent?</p>}
        onReset={() => switchMode('tracked')}
        controls={
          <div className="ngel-ctl">
            <Segmented<LoopMode>
              label="recent lesen mit"
              value={mode}
              options={[
                { value: 'tracked', label: 'recent()' },
                { value: 'untracked', label: 'untracked' },
                { value: 'update', label: 'update()' },
              ]}
              onChange={switchMode}
            />
            <button type="button" className="btn btn-ghost ngel-btn" onClick={changeQuery}>
              Anderes Produkt
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngel-loop">
            <pre className="ngel-code" tabIndex={0} aria-label="Code des Effects">
              {['effect(() => {', '  const p = this.selected();', `  ${LOOP_CODE[mode]}`, '});'].join('\n')}
            </pre>
            <div className="ngel-runs" data-stopped={snap.stopped || undefined} aria-hidden="true">
              {Array.from({ length: MAX_RUNS }, (_, i) => (
                <span key={i} className="ngel-run" data-on={i < snap.lastRuns || undefined} />
              ))}
              <span className="ngel-runs-label">{snap.stopped ? 'abgebrochen' : `${snap.lastRuns} Lauf`}</span>
            </div>
            <p className="ngel-hist">
              <span className="ngel-hist-label">recent ({snap.history.length}):</span>{' '}
              {hidden > 0 && <span className="ngel-more">+{hidden} </span>}
              {shown.map((h, i) => (
                <span key={i} className="ngel-letter">
                  {h}
                </span>
              ))}
            </p>
          </div>
        }
        computed={[
          { label: 'Läufe in der letzten CD', value: snap.stopped ? `${snap.lastRuns}+` : `${snap.lastRuns}×` },
        ]}
        result={
          <p role="status" className="ngel-result">
            {text}
          </p>
        }
        note={<>Modell: eigene Mini-Implementierung, vereinfacht. Stopp nach {MAX_RUNS} Läufen.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wofür was?                                                                               */
/* ------------------------------------------------------------------------------------------ */

type Tool = 'computed' | 'linkedSignal' | 'effect' | 'resource';

const SCENARIOS: { text: string; best: Tool; why: string }[] = [
  {
    text: 'Der Warenkorb zeigt den Gesamtpreis aller Positionen.',
    best: 'computed',
    why: 'Reine Ableitung, nur lesen. computed() rechnet neu, wenn sich eine Position ändert, und ist nie veraltet.',
  },
  {
    text: 'Das gewählte Produkt soll auf das erste sichtbare springen, wenn der Filter wechselt. Der Nutzer darf klicken.',
    best: 'linkedSignal',
    why: 'Abgeleiteter Startwert, aber änderbar. Mit previous bleibt ein Produkt gewählt, das noch sichtbar ist.',
  },
  {
    text: 'Die gewählte Kategorie soll beim nächsten Besuch wieder da sein (localStorage).',
    best: 'effect',
    why: 'localStorage kennt keine Signals. Genau dafür ist effect() da: Signal-Werte nach draußen spiegeln.',
  },
  {
    text: 'Die Details des gewählten Produkts kommen vom Server, sobald sich die Auswahl ändert.',
    best: 'resource',
    why: 'Asynchrone Daten, die von einem Signal abhängen: httpResource() oder resource(). Ladezustand, Fehler und Abbruch alter Anfragen sind eingebaut.',
  },
  {
    text: 'Die Menge im Bestellfeld startet bei 1. Der Nutzer tippt, ein anderes Produkt setzt sie zurück.',
    best: 'linkedSignal',
    why: 'quantity = linkedSignal(() => { this.selected(); return 1; }). Neues Produkt setzt zurück, Tippen schreibt mit set().',
  },
  {
    text: 'Die sichtbaren Produkte ergeben sich aus Liste und Kategorie.',
    best: 'computed',
    why: 'Filtern ist Ableitung. Kein Effect, der eine zweite Liste setzt.',
  },
  {
    text: 'Eine Bildergalerie-Bibliothek soll die Bilder des gewählten Produkts bekommen.',
    best: 'effect',
    why: 'Imperatives Fremd-API. Arbeitet der Code am fertigen DOM, ist afterRenderEffect() die genauere Wahl.',
  },
  {
    text: 'Beim Tippen ins Suchfeld sollen Treffer vom Server kommen.',
    best: 'resource',
    why: 'Asynchron und abhängig vom Suchbegriff. Für Debounce und komplexe Ströme kann RxJS dazukommen.',
  },
];

const TOOL_OPTIONS: { value: Tool; label: string }[] = [
  { value: 'computed', label: 'computed' },
  { value: 'linkedSignal', label: 'linked' },
  { value: 'effect', label: 'effect' },
  { value: 'resource', label: 'resource' },
];

export function WofuerWasPlayground() {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(Tool | null)[]>(() => SCENARIOS.map(() => null));
  const sc = SCENARIOS[idx];
  const chosen = answers[idx];

  let feedback: ReactNode;
  if (!chosen) feedback = 'Wähl ein Werkzeug.';
  else if (chosen === sc.best) feedback = <>Passt: <code>{sc.best}</code>. {sc.why}</>;
  else
    feedback = (
      <>
        Eher <code>{sc.best}</code>, nicht <code>{chosen}</code>. {sc.why}
      </>
    );

  return (
    <Mini>
      <Playground
        title="Wofür was?"
        task={<p>Acht Anforderungen an den Katalog. Welches Werkzeug passt?</p>}
        onReset={() => {
          setIdx(0);
          setAnswers(SCENARIOS.map(() => null));
        }}
        controls={
          <div className="ngel-ctl">
            <Segmented<Tool>
              key={idx}
              label="Werkzeug"
              value={chosen ?? ('' as Tool)}
              options={TOOL_OPTIONS}
              onChange={(t) => setAnswers((a) => a.map((x, i) => (i === idx ? t : x)))}
            />
            <div className="ngel-nav">
              <button type="button" className="btn btn-ghost ngel-btn" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                Zurück
              </button>
              <span className="ngel-count">
                Fall {idx + 1} von {SCENARIOS.length}
              </span>
              <button type="button" className="btn btn-ghost ngel-btn" disabled={idx === SCENARIOS.length - 1} onClick={() => setIdx(idx + 1)}>
                Weiter
              </button>
            </div>
          </div>
        }
        previewLabel="Fall"
        preview={
          <div className="ngel-case">
            <p className="ngel-case-text">{sc.text}</p>
            <ol className="ngel-dots" aria-label="Fälle">
              {SCENARIOS.map((s, i) => (
                <li key={i} data-cur={i === idx || undefined} data-done={answers[i] !== null || undefined}>
                  <span className="ngel-visually-hidden">
                    Fall {i + 1}
                    {i === idx ? ', aktuell' : ''}
                    {answers[i] !== null ? ', beantwortet' : ''}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngel-result" data-ok={chosen ? chosen === sc.best : undefined}>
            {feedback}
          </p>
        }
        note={<>„linked“ = linkedSignal. resource steht auch für httpResource und rxResource.</>}
      />
    </Mini>
  );
}
