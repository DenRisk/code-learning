'use client';

import { useRef, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-change-detection.css';

/*
 * Zwei kleine Modelle für angular/change-detection (Dashboard mit Header, Liste, Eintrag, Wetter).
 * Hier läuft kein Angular. Nachgebaut ist das Verhalten von Angular 22.3, zoneless
 * (geprüft Dezember 2026 im Quelltext, Branch 22.3.x):
 * - Event-Listener im Template, markForCheck(), setInput(): markViewDirty() setzt Dirty und RefreshView
 *   auf die View und alle Vorfahren und benachrichtigt den Scheduler (mark_view_dirty.ts).
 * - Signal im Template geändert: Der Template-Consumer wird dirty, markAncestorsForTraversal() setzt
 *   bei den Vorfahren nur HasChildViewsToRefresh (reactive_lview_consumer.ts, view_utils.ts).
 * - detectChangesInView(): geprüft wird bei RefreshView oder geändertem Signal immer, bei Eager
 *   (CheckAlways) oder Dirty nur im Global-Modus. Sonst nur durchlaufen (HasChildViewsToRefresh)
 *   oder übersprungen. Kinder einer geprüften View laufen im Global-Modus (change_detection.ts).
 * - Zoneless startet jeder Lauf im Targeted-Modus (application_ref.ts).
 * - Ein Input-Binding mit neuem Wert (Object.is) markiert ein OnPush-Kind als Dirty (markDirtyIfOnPush).
 * Vereinfacht: @for-Views und der zweite Prüflauf im Dev-Modus sind weggelassen.
 */

type Id = 'D' | 'H' | 'L' | 'E' | 'W';
type Strat = 'onpush' | 'eager';
type Mode = 'G' | 'T';

const NODES: { id: Id; name: string; depth: number }[] = [
  { id: 'D', name: 'Dashboard', depth: 0 },
  { id: 'H', name: 'Header', depth: 1 },
  { id: 'L', name: 'Liste', depth: 1 },
  { id: 'E', name: 'Eintrag', depth: 2 },
  { id: 'W', name: 'Wetter', depth: 1 },
];
const NAME: Record<Id, string> = { D: 'Dashboard', H: 'Header', L: 'Liste', E: 'Eintrag', W: 'Wetter' };
const CHILDREN: Record<Id, Id[]> = { D: ['H', 'L', 'W'], H: [], L: ['E'], E: [], W: [] };

function descendants(id: Id): Id[] {
  return CHILDREN[id].flatMap((c) => [c, ...descendants(c)]);
}

/** Daten in den Klassen (State) */
interface Data {
  stand: number; // Minuten nach 10:00, Feld in Liste
  qty: number; // Menge im Objekt item, das Dashboard → Liste → Eintrag weitergeben
  itemsRef: number; // Version der Referenz des Arrays items
  itemRef: number; // Version der Referenz des Objekts items[0]
  temp: number; // Temperatur im Wetter-Widget
}

/** Was im DOM steht, und welche Referenzen die Bindings zuletzt gesehen haben */
interface Dom {
  stand: number;
  qty: number;
  temp: number;
  seenItemsRef: number;
  seenItemRef: number;
}

interface Flags {
  marked: boolean; // Dirty + RefreshView (Event, markForCheck)
  traverse: boolean; // HasChildViewsToRefresh
  sig: boolean; // Template-Consumer dirty
}

type Trigger = 'klick' | 'signal' | 'mutation' | 'neu' | 'timeout';

const TRIGGERS: { value: Trigger; label: string }[] = [
  { value: 'klick', label: 'Klick in Liste (Feld ändern)' },
  { value: 'signal', label: 'Wetter: temp.set() (Signal)' },
  { value: 'mutation', label: 'Dashboard: item.qty++ (mutiert)' },
  { value: 'neu', label: 'Dashboard: neues item-Objekt' },
  { value: 'timeout', label: 'Wetter: setTimeout setzt Feld' },
];

type EvKind = 'checked' | 'traversed' | 'skipped';
interface Ev {
  id: Id;
  kind: EvKind;
  text: string;
  dom?: Partial<Dom>;
  unreached: Id[];
  newInput?: Id;
}

const fmtStand = (m: number) => `${10 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

function domText(id: Id, d: { stand: number; qty: number; temp: number }): string {
    if (id === 'L') return `Stand ${fmtStand(d.stand)}`;
  if (id === 'E') return `Milch × ${d.qty}`;
  if (id === 'W') return `${d.temp} °C`;
  return '';
}

function isStale(id: Id, data: Data, dom: Dom): boolean {
  if (id === 'L') return data.stand !== dom.stand;
  if (id === 'E') return data.qty !== dom.qty;
  if (id === 'W') return data.temp !== dom.temp;
  return false;
}

const NO_FLAGS: Flags = { marked: false, traverse: false, sig: false };
const emptyFlags = (): Record<Id, Flags> => ({ D: { ...NO_FLAGS }, H: { ...NO_FLAGS }, L: { ...NO_FLAGS }, E: { ...NO_FLAGS }, W: { ...NO_FLAGS } });

/** Ein Lauf der Change Detection, wie detectChangesInView() ihn macht */
function simulate(strat: Record<Id, Strat>, flags: Record<Id, Flags>, data: Data, dom0: Dom): { events: Ev[]; dom: Dom } {
  const dom = { ...dom0 };
  const inputDirty: Partial<Record<Id, boolean>> = {};
  const events: Ev[] = [];

  const visit = (id: Id, mode: Mode) => {
    const f = flags[id];
    const eager = strat[id] === 'eager';
    const refresh = f.marked || f.sig || (mode === 'G' && (eager || !!inputDirty[id]));
    if (refresh) {
      const why = f.marked
        ? 'markiert (Event oder markForCheck)'
        : f.sig
          ? 'ein Signal im Template hat sich geändert'
          : inputDirty[id]
            ? 'OnPush mit neuem Input-Wert'
            : 'Eager: geprüft, sobald der Lauf sie erreicht';
      const patch: Partial<Dom> = {};
      if (id === 'L') patch.stand = data.stand;
      if (id === 'E') patch.qty = data.qty;
      if (id === 'W') patch.temp = data.temp;
      let newInput: Id | undefined;
      let extra = '';
      // Bindings an Kinder: [items]="items" in Dashboard, [item]="items()[0]" in Liste
      if (id === 'D') {
        if (data.itemsRef !== dom.seenItemsRef) {
          patch.seenItemsRef = data.itemsRef;
          if (strat.L === 'onpush') {
            inputDirty.L = true;
            newInput = 'L';
          }
          extra = ' [items] ist ein neues Array.';
        } else {
          extra = ' [items] ist dasselbe Array wie vorher.';
        }
      }
      if (id === 'L') {
        if (data.itemRef !== dom.seenItemRef) {
          patch.seenItemRef = data.itemRef;
          if (strat.E === 'onpush') {
            inputDirty.E = true;
            newInput = 'E';
          }
          extra = ' [item] ist ein neues Objekt.';
        } else {
          extra = ' [item] ist dasselbe Objekt wie vorher.';
        }
      }
      Object.assign(dom, patch);
      events.push({ id, kind: 'checked', text: `${NAME[id]}: geprüft, ${why}.${extra}`, dom: patch, unreached: [], newInput });
      CHILDREN[id].forEach((c) => visit(c, 'G'));
    } else if (f.traverse) {
      events.push({
        id,
        kind: 'traversed',
        text: `${NAME[id]}: nur durchlaufen. Nicht markiert, aber darunter liegt eine View mit geändertem Signal.`,
        unreached: [],
      });
      CHILDREN[id].forEach((c) => visit(c, 'T'));
    } else {
      const unreached = descendants(id);
      const why =
        mode === 'T'
          ? 'nicht markiert, kein geändertes Signal'
          : 'OnPush, nicht markiert, kein neuer Input';
      const sameItem = id === 'E' && data.itemRef === dom0.seenItemRef && data.qty !== dom0.qty ? ' Das Objekt wurde verändert, die Referenz ist gleich (Object.is).' : '';
      const rest = unreached.length ? ` ${unreached.map((u) => NAME[u]).join(', ')} darunter: nicht erreicht.` : '';
      events.push({ id, kind: 'skipped', text: `${NAME[id]}: übersprungen, ${why}.${sameItem}${rest}`, unreached });
    }
  };

  const anyMarked = Object.values(flags).some((f) => f.marked);
  visit('D', anyMarked ? 'G' : 'T');
  return { events, dom };
}

interface Run {
  trigger: Trigger;
  flags: Record<Id, Flags>;
  events: Ev[];
  step: number; // 0 = Auslöser, 1..n = events
  finalDom: Dom;
}

interface AState {
  strat: Record<Id, Strat>;
  data: Data;
  dom: Dom;
  run: Run | null;
  last: Run | null; // zuletzt beendeter Lauf, bleibt sichtbar
  log: { n: number; text: string; kind: EvKind | 'trigger' | 'none' }[];
  seq: number;
}

const START_DATA: Data = { stand: 0, qty: 1, itemsRef: 1, itemRef: 1, temp: 12 };
const START_DOM: Dom = { stand: 0, qty: 1, temp: 12, seenItemsRef: 1, seenItemRef: 1 };
const ALL_ONPUSH: Record<Id, Strat> = { D: 'onpush', H: 'onpush', L: 'onpush', E: 'onpush', W: 'onpush' };

function makeA(): AState {
  return { strat: { ...ALL_ONPUSH }, data: { ...START_DATA }, dom: { ...START_DOM }, run: null, last: null, log: [], seq: 0 };
}

const TRIGGER_TEXT: Record<Trigger, string> = {
  klick: '(click) in Liste: Liste und alle Vorfahren sind markiert. Ein Lauf ist geplant.',
  signal: 'temp.set(): Wetter hat ein geändertes Signal. Vorfahren bekommen nur „Kinder prüfen“. Ein Lauf ist geplant.',
  mutation: '(click) in Dashboard ändert item.qty im selben Objekt. Dashboard ist markiert. Ein Lauf ist geplant.',
  neu: '(click) in Dashboard ersetzt item und items durch neue Objekte. Dashboard ist markiert. Ein Lauf ist geplant.',
  timeout: '',
};

const A_START = 'Tippe auf OnPush oder Eager, um die Strategie zu wechseln. Dann Auslöser wählen und Schritt für Schritt durchgehen.';

export function WelcheKomponentenPlayground() {
  const [s, setS] = useState<AState>(makeA);
  const [trigger, setTrigger] = useState<Trigger>('klick');
  const [msg, setMsg] = useState(A_START);
  const stepRef = useRef<HTMLButtonElement>(null);

  const pushLog = (st: AState, items: { text: string; kind: AState['log'][number]['kind'] }[]) => {
    let seq = st.seq;
    const log = [...st.log, ...items.map((i) => ({ ...i, n: ++seq }))].slice(-6);
    return { log, seq };
  };

  const start = () => {
    const data = { ...s.data };
    const flags = emptyFlags();
    if (trigger === 'klick') {
      data.stand += 5;
      flags.L.marked = true;
      flags.D.marked = true;
    } else if (trigger === 'signal') {
      data.temp += 1;
      flags.W.sig = true;
      flags.D.traverse = true;
    } else if (trigger === 'mutation') {
      data.qty += 1;
      flags.D.marked = true;
    } else if (trigger === 'neu') {
      data.qty += 1;
      data.itemsRef += 1;
      data.itemRef += 1;
      flags.D.marked = true;
    } else {
      data.temp += 1;
      const text = 'setTimeout: this.temp = ' + data.temp + '. Keine Benachrichtigung, kein Lauf.';
      setS({ ...s, data, last: null, ...pushLog(s, [{ text, kind: 'none' }]) });
      setMsg(
        `Kein Lauf: Das Feld meldet nichts (zoneless). DOM ${s.dom.temp} °C, Klasse ${data.temp}. Erst ein späterer Lauf, der Wetter prüft, zeigt den Wert.`,
      );
      return;
    }
    const { events, dom } = simulate(s.strat, flags, data, s.dom);
    const short = TRIGGERS.find((t) => t.value === trigger)!.label;
    setS({ ...s, data, last: null, run: { trigger, flags, events, step: 0, finalDom: dom }, ...pushLog(s, [{ text: short, kind: 'trigger' }]) });
    setMsg(TRIGGER_TEXT[trigger]);
  };

  const finish = (st: AState, run: Run, extraLog: { text: string; kind: EvKind }[]) => {
    const checked = run.events.filter((e) => e.kind === 'checked').length;
    const stale = NODES.filter((n) => isStale(n.id, st.data, run.finalDom)).map((n) => n.name);
    setS({ ...st, dom: run.finalDom, run: null, last: { ...run, step: run.events.length }, ...pushLog(st, [...extraLog, { text: `Ende: ${checked} von 5 geprüft`, kind: 'checked' }]) });
    setMsg(
      `Fertig: ${checked} von 5 Komponenten geprüft. ${stale.length ? `Veraltet: ${stale.join(', ')}.` : 'Das DOM passt überall zu den Daten.'}`,
    );
    requestAnimationFrame(() => stepRef.current?.focus());
  };

  const step = () => {
    if (!s.run) return start();
    const run = s.run;
    const next = run.step + 1;
    const ev = run.events[next - 1];
    if (!ev) return finish(s, run, []);
    setS({ ...s, run: { ...run, step: next }, ...pushLog(s, [{ text: NAME[ev.id] + ': ' + label(ev.kind), kind: ev.kind }]) });
    setMsg(ev.text);
  };

  const all = () => {
    if (!s.run) return;
    const run = s.run;
    const rest = run.events.slice(run.step).map((e) => ({ text: `${NAME[e.id]}: ${label(e.kind)}`, kind: e.kind }));
    finish(s, run, rest);
  };

  const toggleStrat = (id: Id) => {
    if (s.run) return;
    const strat = { ...s.strat, [id]: s.strat[id] === 'onpush' ? 'eager' : 'onpush' } as Record<Id, Strat>;
    setS({ ...s, strat, last: null });
    setMsg(`${NAME[id]} ist jetzt ${strat[id] === 'eager' ? 'Eager' : 'OnPush'}.`);
  };

  // Was gerade angezeigt wird
  const run = s.run;
  const view = run ?? s.last;
  const shown: Dom = { ...s.dom };
  const status: Partial<Record<Id, EvKind | 'unreached'>> = {};
  const newInput: Partial<Record<Id, boolean>> = {};
  const current: Id | null = run && run.step > 0 ? run.events[run.step - 1].id : null;
  if (view) {
    view.events.slice(0, view.step).forEach((e) => {
      if (e.dom) Object.assign(shown, e.dom);
      status[e.id] = e.kind;
      e.unreached.forEach((u) => (status[u] = 'unreached'));
      if (e.newInput) newInput[e.newInput] = true;
    });
  }
  const total = run ? run.events.length : 0;
  const stepLabel = !run ? 'Auslösen' : run.step < total ? `Schritt ${run.step + 1} von ${total}` : 'Lauf beenden';

  return (
    <div className="ngcd-mini">
      <Playground
        title="Wer wird geprüft?"
        task={null}
        onReset={() => {
          setS(makeA());
          setTrigger('klick');
          setMsg(A_START);
        }}
        controls={
          <div className="ngcd-ctl">
            <Select label="Auslöser" value={trigger} options={TRIGGERS} onChange={setTrigger} />
            <div className="ngcd-ctl-row">
              <button ref={stepRef} type="button" className="btn btn-primary ngcd-btn" onClick={step}>
                {stepLabel}
              </button>
              <button type="button" className="btn btn-ghost ngcd-btn" disabled={!run} onClick={all}>
                Ganzer Lauf
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcd-stack">
            <ul className="ngcd-tree" aria-label="Komponentenbaum mit Strategie, Markierung, Ergebnis und DOM">
              {NODES.map((n) => {
                const f = view?.flags[n.id];
                const st = status[n.id];
                const stale = isStale(n.id, s.data, shown);
                const text = domText(n.id, shown);
                return (
                  <li
                    key={n.id}
                    className="ngcd-node"
                    data-depth={n.depth}
                    data-status={st ?? 'idle'}
                    data-current={current === n.id || undefined}
                  >
                    <span className="ngcd-node-head">
                      <span className="ngcd-node-name">{n.name}</span>
                      {st && <span className="ngcd-node-status">{STATUS_TEXT[st]}</span>}
                    </span>
                    <button
                      type="button"
                      className="ngcd-strat"
                      data-strat={s.strat[n.id]}
                      disabled={!!run}
                      aria-label={`${n.name}: ${s.strat[n.id] === 'eager' ? 'Eager' : 'OnPush'}, umschalten`}
                      onClick={() => toggleStrat(n.id)}
                    >
                      {s.strat[n.id] === 'eager' ? 'Eager' : 'OnPush'}
                    </button>
                    <span className="ngcd-node-marks">
                      {f?.marked && <span className="ngcd-mark" data-m="marked">markiert</span>}
                      {f?.traverse && <span className="ngcd-mark" data-m="traverse">Kinder prüfen</span>}
                      {f?.sig && <span className="ngcd-mark" data-m="sig">Signal neu</span>}
                      {newInput[n.id] && <span className="ngcd-mark" data-m="input">neuer Input</span>}
                      {text && (
                        <span className="ngcd-dom" data-stale={stale || undefined}>
                          DOM: {text}
                          {stale && ' (veraltet)'}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            <ol className="ngcd-log" aria-label="Protokoll, letzte Einträge">
              {s.log.length === 0 && <li className="ngcd-log-empty">noch kein Lauf</li>}
              {s.log.slice(-2).map((e) => (
                <li key={e.n} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngcd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

const STATUS_TEXT: Record<EvKind | 'unreached', string> = {
  checked: '✓ geprüft',
  traversed: '↓ durchlaufen',
  skipped: '– übersprungen',
  unreached: '· nicht erreicht',
};

function label(k: EvKind): string {
  return k === 'checked' ? 'geprüft' : k === 'traversed' ? 'durchlaufen' : 'übersprungen';
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Warum wird meine Änderung nicht angezeigt?                                               */
/* ------------------------------------------------------------------------------------------ */

type Change = 'field' | 'signal' | 'mfc';

const CHANGE_OPTIONS: { value: Change; label: string }[] = [
  { value: 'field', label: 'Feld' },
  { value: 'signal', label: 'Signal' },
  { value: 'mfc', label: 'markForCheck' },
];

interface Verdict {
  scheduled: boolean;
  why1: string;
  checked: boolean | null;
  why2: string;
}

function verdict(change: Change, strat: Strat, zone: boolean): Verdict {
  if (change === 'signal')
    return { scheduled: true, why1: 'Das Signal meldet sich beim Scheduler.', checked: true, why2: 'Sie liest ein geändertes Signal.' };
  if (change === 'mfc')
    return { scheduled: true, why1: 'markForCheck() meldet sich beim Scheduler.', checked: true, why2: 'Markiert, mit allen Vorfahren.' };
  if (!zone) return { scheduled: false, why1: 'Ein Feld meldet nichts, ohne Zone.js schaut niemand hin.', checked: null, why2: '' };
  if (strat === 'eager') return { scheduled: true, why1: 'Zone.js startet nach dem Timer einen Lauf ab der Wurzel.', checked: true, why2: 'Eager: in jedem Lauf, der es erreicht.' };
  return { scheduled: true, why1: 'Zone.js startet nach dem Timer einen Lauf ab der Wurzel.', checked: false, why2: 'OnPush und nicht markiert.' };
}

function codeFor(change: Change): string {
  if (change === 'signal') return `template: \`{{ temp() }} °C\`\ntemp = signal(12);\nsetTimeout(() => this.temp.set(13));`;
  if (change === 'mfc') return `template: \`{{ temp }} °C\`\ntemp = 12;\nsetTimeout(() => {\n  this.temp = 13; this.cdr.markForCheck();\n});`;
  return `template: \`{{ temp }} °C\`\ntemp = 12;\nsetTimeout(() => { this.temp = 13; });`;
}

const B_START = 'Stell ein, wie das Wetter-Widget gebaut ist, und lass den Timer feuern. Zwei Fragen entscheiden: Gibt es einen Lauf? Wird Wetter geprüft?';

export function AenderungSichtbarPlayground() {
  const [change, setChange] = useState<Change>('field');
  const [strat, setStrat] = useState<Strat>('onpush');
  const [zone, setZone] = useState(false);
  const [temp, setTemp] = useState(12);
  const [dom, setDom] = useState(12);
  const [fired, setFired] = useState(false);
  const [msg, setMsg] = useState(B_START);

  const resetValues = (text: string) => {
    setTemp(12);
    setDom(12);
    setFired(false);
    setMsg(text);
  };

  const fire = () => {
    const v = verdict(change, strat, zone);
    const t = temp + 1;
    setTemp(t);
    setFired(true);
    const shows = v.scheduled && v.checked;
    if (shows) setDom(t);
    setMsg(
      shows
        ? `Angezeigt: ${t} °C. Lauf und Prüfung haben stattgefunden.`
        : `Nicht angezeigt: Klasse ${t}, DOM ${dom} °C. ${v.scheduled ? 'Lauf ja, aber Wetter übersprungen.' : 'Es gab gar keinen Lauf.'}`,
    );
  };

  const v = verdict(change, strat, zone);
  const stale = temp !== dom;

  return (
    <div className="ngcd-mini">
      <Playground
        title="Wird es angezeigt?"
        task={null}
        onReset={() => {
          setChange('field');
          setStrat('onpush');
          setZone(false);
          resetValues(B_START);
        }}
        controls={
          <div className="ngcd-ctl">
            <Segmented label="Im Timer" value={change} options={CHANGE_OPTIONS} onChange={(c) => { setChange(c); resetValues('Neu gestartet mit 12 °C.'); }} />
            <div className="ngcd-ctl-row">
              <Toggle label="Alle Eager" checked={strat === 'eager'} onChange={(e) => { setStrat(e ? 'eager' : 'onpush'); resetValues('Neu gestartet mit 12 °C.'); }} />
              <Toggle label="Zone.js" checked={zone} onChange={(z) => { setZone(z); resetValues('Neu gestartet mit 12 °C.'); }} />
            </div>
            <button type="button" className="btn btn-primary ngcd-btn" onClick={fire}>
              Timer feuert
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcd-stack">
            <pre className="ngcd-code" aria-label="Wetter-Widget, vereinfacht">
              <code>{codeFor(change)}</code>
            </pre>
            <ol className="ngcd-gates" aria-label="Die zwei Fragen nach dem Timer">
              <li data-ok={fired ? String(v.scheduled) : undefined}>
                <strong>1 Lauf geplant?</strong> {fired ? (v.scheduled ? 'ja' : 'nein') : '…'}
                {fired && <span className="ngcd-soft"> {v.why1}</span>}
              </li>
              <li data-ok={fired && v.checked !== null ? String(v.checked) : undefined}>
                <strong>2 Wetter geprüft?</strong> {fired ? (v.checked === null ? '–' : v.checked ? 'ja' : 'nein') : '…'}
                {fired && <span className="ngcd-soft"> {v.why2}</span>}
              </li>
            </ol>
            <p className="ngcd-tile" data-stale={stale || undefined}>
              <strong>DOM: {dom} °C</strong> <span className="ngcd-soft">Klasse: {temp}</span>
              {stale && <span className="ngcd-badge">veraltet</span>}
            </p>
          </div>
        }
        result={
          <p role="status" className="ngcd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
