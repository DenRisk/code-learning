'use client';

import { useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-dynamische-komponenten.css';

/*
 * Zwei kleine Modelle für angular/dynamische-komponenten (Smart-City-Dashboard).
 * Hier läuft kein Angular. Nachgebaut ist das Verhalten von NgComponentOutlet in Angular 22.3
 * (geprüft Dezember 2026 im Quelltext ng_component_outlet.ts und component_ref.ts):
 * - Neue Klasse (Input ngComponentOutlet): ngOnChanges ruft viewContainerRef.clear() auf
 *   (alte Instanz zerstört) und danach createComponent() (neue Instanz).
 * - ngDoCheck gibt jeden Schlüssel aus ngComponentOutletInputs per ComponentRef.setInput() weiter.
 *   setInput ignoriert Werte, die per Object.is gleich dem letzten sind. Die Instanz bleibt.
 * - Falsy-Klasse (null): Container wird geleert, die Komponente zerstört.
 * - Die Views im Container gehören zur View des Dashboards und sterben mit ihr.
 * - @for (…; track w.id): gleiche id = dieselbe View (verschoben, nicht neu erstellt).
 */

type LogKind = 'create' | 'input' | 'destroy' | 'move' | 'note';

interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

function Log({ entries, label, max }: { entries: LogEntry[]; label: string; max: number }) {
  return (
    <ol className="ngdc-log" aria-label={label}>
      {entries.length === 0 && <li className="ngdc-log-empty">noch nichts passiert</li>}
      {entries.slice(-max).map((e) => (
        <li key={e.id} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

function Counts({ live, created, destroyed }: { live: number; created: number; destroyed: number }) {
  return (
    <p className="ngdc-count">
      lebend <strong>{live}</strong> · erstellt <strong>{created}</strong> · zerstört <strong>{destroyed}</strong>
    </p>
  );
}

/* Erfundene Anzeige-Daten, nur damit die Widgets etwas zeigen */
const WEATHER: Record<string, string> = {
  Hamburg: '12 °C, bewölkt',
  München: '9 °C, sonnig',
  Köln: '11 °C, Regen',
  Leipzig: '10 °C, windig',
  Bremen: '12 °C, Schauer',
};
const TRAFFIC: Record<string, string> = {
  'Ring 1': 'zähfließend',
  B1: 'frei',
  A7: '4 km Stau',
  B96: 'frei',
};

/* ------------------------------------------------------------------------------------------ */
/* 1. Wann erstellt Angular eine Instanz?                                                      */
/* ------------------------------------------------------------------------------------------ */

type Cls = 'weather' | 'traffic' | 'none';
type Real = Exclude<Cls, 'none'>;

const CLS_NAME: Record<Real, string> = { weather: 'WeatherWidget', traffic: 'TrafficWidget' };
const CITIES = ['Hamburg', 'München', 'Köln'];
const STREETS = ['Ring 1', 'B1', 'A7'];

interface A {
  show: boolean;
  cls: Cls;
  city: number;
  street: number;
  inst: { n: number; cls: Real } | null;
  next: number;
  created: number;
  destroyed: number;
  log: LogEntry[];
  seq: number;
}

type AAction = { a: 'cls'; cls: Cls } | { a: 'input' } | { a: 'show'; show: boolean };

/** Das Inputs-Objekt, das das Dashboard dem Outlet gibt: pro Klasse ihre eigenen Inputs */
function inputsOf(s: Pick<A, 'cls' | 'city' | 'street'>): [string, string] | null {
  if (s.cls === 'weather') return ['city', CITIES[s.city]];
  if (s.cls === 'traffic') return ['street', STREETS[s.street]];
  return null;
}

/** Startzustand: Dashboard sichtbar, WeatherWidget #1 schon erstellt */
function makeA(): A {
  return {
    show: true,
    cls: 'weather',
    city: 0,
    street: 0,
    inst: { n: 1, cls: 'weather' },
    next: 2,
    created: 1,
    destroyed: 0,
    log: [
      { id: 1, text: 'createComponent(WeatherWidget) → Instanz #1', kind: 'create' },
      { id: 2, text: "#1: setInput('city', 'Hamburg')", kind: 'input' },
    ],
    seq: 2,
  };
}

function stepA(s: A, act: AAction): { next: A; msg: string } {
  let { inst, next, created, destroyed, seq } = s;
  const log = [...s.log];
  const push = (text: string, kind: LogKind) => log.push({ id: ++seq, text, kind });

  const destroy = (why: string) => {
    if (!inst) return;
    destroyed++;
    push(`${why}: #${inst.n} zerstört (ngOnDestroy)`, 'destroy');
    inst = null;
  };
  const create = (st: Pick<A, 'cls' | 'city' | 'street'>) => {
    if (st.cls === 'none') return;
    const n = next++;
    created++;
    inst = { n, cls: st.cls };
    push(`createComponent(${CLS_NAME[st.cls]}) → Instanz #${n}`, 'create');
    const inp = inputsOf(st);
    if (inp) push(`#${n}: setInput('${inp[0]}', '${inp[1]}')`, 'input');
  };

  let st = { cls: s.cls, city: s.city, street: s.street };
  let show = s.show;
  let msg = '';

  if (act.a === 'cls') {
    if (act.cls === s.cls) return { next: s, msg: 'Gleiche Klasse: Das Outlet tut nichts.' };
    st = { ...st, cls: act.cls };
    if (!show) {
      msg = 'Nur das Signal ändert sich. Ohne Dashboard gibt es kein Outlet, also auch keine Instanz.';
    } else {
      const old = inst;
      destroy('clear()');
      create(st);
      if (act.cls === 'none') msg = 'widget() ist null: Das Outlet leert seinen Container. Die alte Instanz ist zerstört.';
      else
        msg = old
          ? `Neue Klasse: Die alte Instanz ist weg (mit ihrem State), ${CLS_NAME[act.cls]} #${next - 1} ist neu.`
          : `${CLS_NAME[act.cls]} #${next - 1} erstellt, die Inputs gesetzt.`;
    }
  } else if (act.a === 'input') {
    if (st.cls === 'weather') st = { ...st, city: (st.city + 1) % CITIES.length };
    else if (st.cls === 'traffic') st = { ...st, street: (st.street + 1) % STREETS.length };
    const inp = inputsOf(st);
    if (inp && show && inst) {
      push(`#${inst.n}: setInput('${inp[0]}', '${inp[1]}')`, 'input');
      msg = `Neuer Wert, dieselbe Instanz #${inst.n}. Nichts wird neu erstellt.`;
    } else if (inp) {
      msg = 'Nur das Signal ändert sich. Ohne Dashboard gibt es niemanden, der den Wert weitergibt.';
    }
  } else {
    show = act.show;
    if (!show) {
      if (inst) {
        destroy('Dashboard weg');
        msg = 'Das Dashboard ist zerstört, mit ihm der Container und alles darin.';
      } else {
        push('Dashboard zerstört, Container leer', 'note');
        msg = 'Das Dashboard ist zerstört. Im Container war nichts.';
      }
    } else {
      push('Dashboard neu erstellt', 'note');
      create(st);
      msg = inst ? 'Neues Dashboard, neues Outlet, neue Instanz. Der alte State ist verloren.' : 'Neues Dashboard. widget() ist null, also bleibt der Container leer.';
    }
  }

  return { next: { show, ...st, inst, next, created, destroyed, log, seq }, msg };
}

const CLS_OPTIONS: { value: Cls; label: string }[] = [
  { value: 'weather', label: 'Weather' },
  { value: 'traffic', label: 'Traffic' },
  { value: 'none', label: 'null' },
];

const A_START = 'Wechsle die Klasse, ändere den Wert, entferne das Dashboard.';

export function OutletLebenszyklusPlayground() {
  const [s, setS] = useState<A>(makeA);
  const [msg, setMsg] = useState(A_START);

  const run = (act: AAction) => {
    const r = stepA(s, act);
    setS(r.next);
    setMsg(r.msg);
  };

  const inp = inputsOf(s);
  const live = s.inst ? 1 : 0;

  return (
    <div className="ngdc-mini">
      <Playground
        title="Neue Instanz oder nicht?"
        task={<p>Achte auf die Nummer der Instanz.</p>}
        onReset={() => {
          setS(makeA());
          setMsg(A_START);
        }}
        controls={
          <div className="ngdc-ctl">
            <Segmented label="widget()" value={s.cls} options={CLS_OPTIONS} onChange={(cls) => run({ a: 'cls', cls })} />
            <div className="ngdc-ctl-row">
              <button type="button" className="btn btn-ghost ngdc-btn" disabled={!inp} onClick={() => run({ a: 'input' })}>
                {inp ? `${inp[0]} ändern` : 'Input ändern'}
              </button>
              <Toggle label="Dashboard" checked={s.show} onChange={(show) => run({ a: 'show', show })} />
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdc-stack">
            <pre className="ngdc-code" aria-label="Template und aktueller Zustand im Dashboard">
              <code>
                {'<ng-container *ngComponentOutlet=\n  "widget(); inputs: inputs()" />\n'}
                <span className="ngdc-code-state">
                  {`widget() = ${s.cls === 'none' ? 'null' : CLS_NAME[s.cls]}\ninputs() = ${inp ? `{ ${inp[0]}: '${inp[1]}' }` : '{}'}`}
                </span>
              </code>
            </pre>
            <div className="ngdc-out" aria-label="Ausgabe">
              {!s.show ? (
                <p className="ngdc-out-empty">Dashboard nicht gerendert</p>
              ) : !s.inst ? (
                <p className="ngdc-out-empty">Container leer</p>
              ) : (
                <div className="ngdc-tile" data-cls={s.inst.cls}>
                  <p className="ngdc-tile-head">
                    <strong>{s.inst.cls === 'weather' ? `Wetter ${CITIES[s.city]}` : `Verkehr ${STREETS[s.street]}`}</strong>
                    <span className="ngdc-chip">Instanz #{s.inst.n}</span>
                  </p>
                  <p className="ngdc-tile-body">{s.inst.cls === 'weather' ? WEATHER[CITIES[s.city]] : TRAFFIC[STREETS[s.street]]}</p>
                </div>
              )}
            </div>
            <Counts live={live} created={s.created} destroyed={s.destroyed} />
            <Log entries={s.log} label="Protokoll, letzte drei Einträge" max={3} />
          </div>
        }
        result={
          <p role="status" className="ngdc-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Dashboard aus der Konfiguration                                                          */
/* ------------------------------------------------------------------------------------------ */

type WType = 'weather' | 'traffic' | 'unknown';

/** Ein Eintrag der geprüften Konfiguration. value ist der Wert des einen Inputs. */
interface Entry {
  id: number;
  type: WType;
  value: string;
}

const REGISTRY: Record<WType, { cls: string; key: string }> = {
  weather: { cls: 'WeatherWidget', key: 'city' },
  traffic: { cls: 'TrafficWidget', key: 'street' },
  unknown: { cls: 'UnknownWidget', key: 'type' },
};

/** Antwort des „Backends“: ungeprüfte Daten, wie sie über das Netz kommen */
const BACKEND_RAW: unknown = [
  { id: 1, type: 'weather', inputs: { city: 'Köln' } },
  { id: 2, type: 'traffic', inputs: { street: 'Ring 1' } },
  { id: 7, type: 'parking', inputs: { zone: 'Mitte' } },
  { type: 'weather' },
];

/** Wie parseConfig() in Schritt 9: ungültige Einträge weg, unbekannte Typen als Fallback */
function parseConfig(data: unknown): { entries: Entry[]; dropped: number } {
  if (!Array.isArray(data)) return { entries: [], dropped: 0 };
  const entries: Entry[] = [];
  let dropped = 0;
  for (const x of data) {
    const e = x as { id?: unknown; type?: unknown; inputs?: Record<string, unknown> } | null;
    if (typeof e?.id !== 'number' || typeof e.type !== 'string' || typeof e.inputs !== 'object' || e.inputs === null) {
      dropped++;
      continue;
    }
    if (e.type === 'weather' || e.type === 'traffic') {
      entries.push({ id: e.id, type: e.type, value: String(e.inputs[REGISTRY[e.type].key]) });
    } else {
      entries.push({ id: e.id, type: 'unknown', value: e.type });
    }
  }
  return { entries, dropped };
}

interface Inst {
  n: number;
  type: WType;
  value: string;
}

interface B {
  config: Entry[];
  insts: Record<number, Inst>;
  nextId: number;
  nextInst: number;
  created: number;
  destroyed: number;
  adds: number;
  log: LogEntry[];
  seq: number;
}

const START_CONFIG: Entry[] = [
  { id: 1, type: 'weather', value: 'Hamburg' },
  { id: 2, type: 'traffic', value: 'Ring 1' },
];

function makeB(): B {
  return {
    config: START_CONFIG,
    insts: { 1: { n: 1, type: 'weather', value: 'Hamburg' }, 2: { n: 2, type: 'traffic', value: 'Ring 1' } },
    nextId: 3,
    nextInst: 3,
    created: 2,
    destroyed: 0,
    adds: 0,
    log: [],
    seq: 0,
  };
}

/**
 * Gleicht die Instanzen mit der neuen Konfiguration ab, wie @for (track w.id) mit NgComponentOutlet:
 * fehlende ids zerstört, neue erstellt, gleiche id + gleiche Klasse nur setInput, gleiche id + neue Klasse neu.
 */
function reconcile(s: B, config: Entry[], extraLog: [string, LogKind][] = []): B {
  let { nextInst, created, destroyed, seq } = s;
  const log = [...s.log];
  const push = (text: string, kind: LogKind) => log.push({ id: ++seq, text, kind });
  extraLog.forEach(([t, k]) => push(t, k));

  const ids = new Set(config.map((e) => e.id));
  const insts: Record<number, Inst> = {};
  for (const [id, inst] of Object.entries(s.insts)) {
    if (!ids.has(Number(id))) {
      destroyed++;
      push(`id ${id}: #${inst.n} zerstört`, 'destroy');
    }
  }
  for (const e of config) {
    const old = s.insts[e.id];
    const reg = REGISTRY[e.type];
    if (old && old.type === e.type) {
      if (old.value !== e.value) push(`id ${e.id}: setInput('${reg.key}', '${e.value}')`, 'input');
      insts[e.id] = { ...old, value: e.value };
    } else {
      if (old) {
        destroyed++;
        push(`id ${e.id}: neue Klasse, #${old.n} zerstört`, 'destroy');
      }
      const n = nextInst++;
      created++;
      push(`id ${e.id}: '${e.type}' → ${reg.cls} #${n}`, 'create');
      insts[e.id] = { n, type: e.type, value: e.value };
    }
  }
  return { ...s, config, insts, nextInst, created, destroyed, log, seq };
}

const ADD_VALUES: Record<'weather' | 'traffic', string[]> = {
  weather: ['Leipzig', 'Bremen', 'München'],
  traffic: ['A7', 'B96', 'B1'],
};
const MAX_ENTRIES = 3;
const B_START = 'Füge Widgets hinzu, sortiere, entferne, lade die Antwort vom Backend.';

export function DashboardKonfigPlayground() {
  const [s, setS] = useState<B>(makeB);
  const [msg, setMsg] = useState(B_START);
  const addRef = useRef<HTMLButtonElement>(null);

  const add = (type: 'weather' | 'traffic') => {
    const value = ADD_VALUES[type][s.adds % ADD_VALUES[type].length];
    const entry: Entry = { id: s.nextId, type, value };
    const next = reconcile({ ...s, nextId: s.nextId + 1, adds: s.adds + 1 }, [...s.config, entry]);
    setS(next);
    setMsg(`Neuer Eintrag id ${entry.id}: Die Registry liefert ${REGISTRY[type].cls}, das Outlet erstellt eine Instanz.`);
  };

  const load = () => {
    const { entries, dropped } = parseConfig(BACKEND_RAW);
    const extra: [string, LogKind][] = dropped ? [[`parseConfig: ${dropped} Eintrag verworfen`, 'note']] : [];
    const next = reconcile(s, entries, extra);
    const changed = next.log.length > s.log.length + extra.length;
    setS({ ...next, nextId: Math.max(next.nextId, ...entries.map((e) => e.id + 1)) });
    setMsg(
      changed
        ? "Geprüft: 1 ungültiger Eintrag verworfen, 'parking' wird zum Fallback. Gleiche ids behalten ihre Instanz."
        : 'Gleiche Konfiguration wie vorher: Jeder Wert ist gleich, also erstellt und ändert das Outlet nichts.',
    );
  };

  const up = (id: number) => {
    const i = s.config.findIndex((e) => e.id === id);
    if (i <= 0) return;
    const config = [...s.config];
    [config[i - 1], config[i]] = [config[i], config[i - 1]];
    setS(reconcile(s, config, [[`id ${id} verschoben, keine Hooks`, 'move']]));
    setMsg('Verschoben: Wegen track w.id bleibt jede Instanz dieselbe.');
  };

  const remove = (id: number) => {
    setS(reconcile(s, s.config.filter((e) => e.id !== id)));
    setMsg(`id ${id} entfernt: Das Outlet in diesem Eintrag verschwindet, seine Instanz wird zerstört.`);
    requestAnimationFrame(() => addRef.current?.focus());
  };

  const live = Object.keys(s.insts).length;
  const full = s.config.length >= MAX_ENTRIES;

  return (
    <div className="ngdc-mini">
      <Playground
        title="Dashboard aus Daten"
        task={<p>Registry nachschlagen, Instanz erstellen oder behalten.</p>}
        onReset={() => {
          setS(makeB());
          setMsg(B_START);
        }}
        controls={
          <div className="ngdc-ctl-row">
            <button ref={addRef} type="button" className="btn btn-ghost ngdc-btn" disabled={full} onClick={() => add('weather')}>
              + Wetter
            </button>
            <button type="button" className="btn btn-ghost ngdc-btn" disabled={full} onClick={() => add('traffic')}>
              + Verkehr
            </button>
            <button type="button" className="btn btn-ghost ngdc-btn" onClick={load}>
              Backend
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdc-stack">
            <ul className="ngdc-ws" aria-label="Einträge in widgets() und was das Outlet daraus macht">
              {s.config.length === 0 && <li className="ngdc-out-empty">Keine Widgets</li>}
              {s.config.map((e, i) => {
                const reg = REGISTRY[e.type];
                const inst = s.insts[e.id];
                return (
                  <li key={e.id} className="ngdc-w" data-cls={e.type}>
                    <code className="ngdc-w-cfg">{`{ id: ${e.id}, type: '${e.type}', … }`}</code>
                    <span className="ngdc-w-out">
                      → <strong>{reg.cls}</strong> <span className="ngdc-chip">#{inst?.n}</span>{' '}
                      <code className="ngdc-soft">{`${reg.key}: '${e.value}'`}</code>
                    </span>
                    <span className="ngdc-w-btns">
                      <button type="button" className="btn btn-ghost ngdc-icon" aria-label={`id ${e.id} nach oben`} disabled={i === 0} onClick={() => up(e.id)}>
                        ↑
                      </button>
                      <button type="button" className="btn btn-ghost ngdc-icon" aria-label={`id ${e.id} entfernen`} onClick={() => remove(e.id)}>
                        ✕
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <Counts live={live} created={s.created} destroyed={s.destroyed} />
            <Log entries={s.log} label="Protokoll, letzte drei Einträge" max={3} />
          </div>
        }
        result={
          <p role="status" className="ngdc-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
