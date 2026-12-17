'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-zone-zoneless.css';

/*
 * Zwei kleine Modelle für angular/zone-zoneless (Parkhaus-Anzeige).
 * Hier läuft kein Angular. Nachgebaut ist das dokumentierte Verhalten von Angular 22.3
 * (geprüft Dezember 2026: angular.dev/guide/zoneless, API NgZone, Quelltext 22.3.x
 * ng_zone_scheduling.ts und zoneless_scheduling_impl.ts):
 * - Mit Zone.js: Jede Aufgabe, die in der Angular-Zone läuft (Event-Listener, Timer, Promise/fetch),
 *   endet mit onMicrotaskEmpty, und NgZoneChangeDetectionScheduler ruft ApplicationRef.tick() auf.
 *   Der Lauf startet im Modus Global: Die Eager-Komponente wird geprüft, auch ohne Markierung.
 * - Zoneless: Nur Benachrichtigungen planen einen Lauf (Template-Listener, Signal im Template,
 *   markForCheck, setInput, angehängte View). Mehrere Benachrichtigungen ergeben einen Lauf.
 * - Seit v18 (Hybrid-Scheduler) plant auch in Zone-Apps eine Benachrichtigung außerhalb der
 *   Angular-Zone einen Lauf (z. B. signal.set() in runOutsideAngular). Innerhalb der Zone überlässt
 *   der Scheduler den Lauf der Zone.
 * - Zoneless ist NgZone ein NoopNgZone: run() und runOutsideAngular() rufen nur die Funktion auf.
 * Vereinfacht: Die Komponente ist Eager (wie früher Standard). Zeit spielt keine Rolle, jede Aktion
 * läuft sofort bis zum Ende.
 */

interface LogEntry {
  id: number;
  text: string;
  kind: 'run' | 'skip' | 'note';
}

function Log({ entries, label }: { entries: LogEntry[]; label: string }) {
  return (
    <ol className="ngzz-log" aria-label={label}>
      {entries.length === 0 && <li className="ngzz-log-empty">noch nichts passiert</li>}
      {entries.slice(-2).map((e) => (
        <li key={e.id} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Wer stößt die Prüfung an?                                                                */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'zone' | 'zoneless';
type Source = 'click' | 'timeoutField' | 'timeoutSignal' | 'timeoutNothing' | 'library' | 'fetch';

interface SourceInfo {
  label: string;
  code: string;
  /** Ändert die Quelle den Wert? */
  changes: boolean;
  /** Sagt die Quelle Angular ohne Zone.js Bescheid? */
  notifies: boolean;
  /** Was Zone.js dabei abfängt */
  zoneTask: string;
  zonelessWhy: string;
}

const SOURCES: Record<Source, SourceInfo> = {
  click: {
    label: '(click) setzt Feld',
    code: '<button (click)="belegen()">\nbelegen() { this.frei--; }',
    changes: true,
    notifies: true,
    zoneTask: 'Event-Listener (gepatcht)',
    zonelessWhy: 'Listener im Template: Angular markiert die Komponente und plant einen Lauf.',
  },
  timeoutField: {
    label: 'setTimeout setzt Feld',
    code: 'setTimeout(() => {\n  this.frei--;\n}, 1000);',
    changes: true,
    notifies: false,
    zoneTask: 'setTimeout (gepatcht)',
    zonelessWhy: 'Timer und Feld melden nichts. Kein Lauf, die Anzeige ist veraltet.',
  },
  timeoutSignal: {
    label: 'setTimeout setzt Signal',
    code: 'setTimeout(() => {\n  this.frei.update((n) => n - 1);\n}, 1000);',
    changes: true,
    notifies: true,
    zoneTask: 'setTimeout (gepatcht)',
    zonelessWhy: 'Das Signal meldet die Änderung, Angular plant einen Lauf.',
  },
  timeoutNothing: {
    label: 'setTimeout ohne Änderung',
    code: "setTimeout(() => {\n  console.log('Polling ok');\n}, 1000);",
    changes: false,
    notifies: false,
    zoneTask: 'setTimeout (gepatcht)',
    zonelessWhy: 'Niemand meldet etwas. Kein Lauf, und das ist richtig so.',
  },
  library: {
    label: 'Bibliothek-Callback setzt Feld',
    code: "sensor.on('einfahrt', () => {\n  this.frei--;\n});",
    changes: true,
    notifies: false,
    zoneTask: 'Listener der Bibliothek (gepatcht)',
    zonelessWhy: 'Fremder Callback, Feld meldet nichts. Kein Lauf, die Anzeige ist veraltet.',
  },
  fetch: {
    label: 'fetch setzt Feld',
    code: "fetch('/api/frei')\n  .then((r) => r.json())\n  .then((d) => (this.frei = d.frei));",
    changes: true,
    notifies: false,
    zoneTask: 'Promise von fetch (gepatcht)',
    zonelessWhy: 'Promise und Feld melden nichts. Kein Lauf, die Anzeige ist veraltet.',
  },
};

const SOURCE_OPTIONS = (Object.keys(SOURCES) as Source[]).map((value) => ({ value, label: SOURCES[value].label }));
const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'zone', label: 'Zone.js' },
  { value: 'zoneless', label: 'zoneless' },
];

const START_FREE = 42;

interface TState {
  /** Wert in der Klasse */
  model: number;
  /** Wert, der im DOM steht */
  view: number;
  runs: number;
  wasted: number;
  log: LogEntry[];
  seq: number;
}

function makeT(): TState {
  return { model: START_FREE, view: START_FREE, runs: 0, wasted: 0, log: [], seq: 0 };
}

function stepT(s: TState, mode: Mode, src: Source): { next: TState; msg: string } {
  const info = SOURCES[src];
  const model = info.changes ? s.model - 1 : s.model;
  let { view, runs, wasted, seq } = s;
  const log = [...s.log];
  const push = (text: string, kind: LogEntry['kind']) => log.push({ id: ++seq, text, kind });
  let msg: string;

  const runFromZone = mode === 'zone';
  const runFromNotification = mode === 'zoneless' && info.notifies;

  if (runFromZone || runFromNotification) {
    runs++;
    const changed = view !== model;
    view = model;
    if (!changed) wasted++;
    if (runFromZone) {
      push(`Lauf ${runs}: Aufgabe fertig → onMicrotaskEmpty → tick()`, 'run');
      msg = changed
        ? 'Zone.js hat die Aufgabe abgefangen und danach einen Lauf gestartet.'
        : 'Zone.js startet auch hier einen Lauf, obwohl sich nichts geändert hat.';
    } else {
      push(`Lauf ${runs}: Meldung → Scheduler → tick()`, 'run');
      msg = info.zonelessWhy;
    }
  } else {
    push(info.changes ? `Klasse: frei = ${model}, kein Lauf` : 'nichts geändert, kein Lauf', 'skip');
    msg = info.zonelessWhy;
  }

  return { next: { model, view, runs, wasted, log, seq }, msg };
}

const T_START = 'Wähle eine Quelle und löse sie aus.';

export function WerStoesstAnPlayground() {
  const [mode, setMode] = useState<Mode>('zone');
  const [src, setSrc] = useState<Source>('timeoutField');
  const [s, setS] = useState<TState>(makeT);
  const [msg, setMsg] = useState(T_START);

  const stale = s.view !== s.model;
  const info = SOURCES[src];

  return (
    <div className="ngzz-mini">
      <Playground
        title="Wer stößt die Prüfung an?"
        task={<p>Jede Quelle einmal mit Zone.js, einmal zoneless.</p>}
        onReset={() => {
          setS(makeT());
          setMsg(T_START);
        }}
        controls={
          <div className="ngzz-ctl">
            <Segmented
              label="Anwendung"
              value={mode}
              options={MODE_OPTIONS}
              onChange={(m) => {
                setMode(m);
                setS(makeT());
                setMsg(m === 'zone' ? 'Neue App mit Zone.js. Alles auf Anfang.' : 'Neue App, zoneless. Alles auf Anfang.');
              }}
            />
            <div className="ngzz-ctl-row">
              <Select label="Quelle" value={src} options={SOURCE_OPTIONS} onChange={setSrc} />
              <button
                type="button"
                className="btn btn-primary ngzz-btn"
                onClick={() => {
                  const r = stepT(s, mode, src);
                  setS(r.next);
                  setMsg(r.msg);
                }}
              >
                Auslösen
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngzz-stack">
            <pre className="ngzz-code" aria-label="Code der gewählten Quelle">
              <code>{info.code}</code>
            </pre>
            <div className="ngzz-state">
              <div className="ngzz-cell">
                <span className="ngzz-cell-k">Klasse</span>
                <span className="ngzz-cell-v">frei = {s.model}</span>
              </div>
              <div className="ngzz-cell" data-stale={stale ? 'true' : undefined}>
                <span className="ngzz-cell-k">Anzeige im DOM</span>
                <span className="ngzz-cell-v">
                  {s.view} frei {stale && <span className="ngzz-tag ngzz-tag-bad">veraltet</span>}
                </span>
              </div>
            </div>
            <p className="ngzz-count">
              Läufe <strong>{s.runs}</strong> · davon ohne Änderung <strong>{s.wasted}</strong>
            </p>
            <Log entries={s.log} label="Protokoll, letzte zwei Einträge" />
          </div>
        }
        result={
          <p role="status" className="ngzz-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Komponente: Eager.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. runOutsideAngular                                                                        */
/* ------------------------------------------------------------------------------------------ */

type Setup = 'zone' | 'outside' | 'zoneless';
type Update = 'field' | 'run' | 'signal';

const SETUP_OPTIONS: { value: Setup; label: string }[] = [
  { value: 'zone', label: 'Zone' },
  { value: 'outside', label: 'outside' },
  { value: 'zoneless', label: 'zoneless' },
];
const UPDATE_OPTIONS: { value: Update; label: string }[] = [
  { value: 'field', label: 'Feld' },
  { value: 'run', label: 'run()' },
  { value: 'signal', label: 'Signal' },
];

const EVENTS = 50;
/** Nach diesem Event zeigt die Maus auf ein anderes Parkhaus */
const CHANGE_AT = [17, 50];
const LOTS = ['P1', 'P2', 'P3'];

interface BurstResult {
  /** Index der Events, nach denen ein Lauf stattfand (1-basiert) */
  ticks: number[];
  /** Angezeigtes Parkhaus */
  shown: string;
  /** Parkhaus in der Klasse */
  model: string;
}

function codeFor(setup: Setup, update: Update): string {
  const set =
    update === 'signal'
      ? '  this.hover.set(map.lotAt(e));'
      : update === 'run'
        ? '  const p = map.lotAt(e);\n  if (p !== this.hover) this.zone.run(() => (this.hover = p));'
        : '  this.hover = map.lotAt(e);';
  const body = `map.on('mousemove', (e) => {\n${set}\n});`;
  if (setup === 'outside') return `this.zone.runOutsideAngular(() => {\n${body.replace(/^/gm, '  ')}\n});`;
  return body;
}

function simulate(setup: Setup, update: Update): BurstResult {
  const ticks: number[] = [];
  let model = LOTS[0];
  let shown = LOTS[0];
  for (let i = 1; i <= EVENTS; i++) {
    const changeIdx = CHANGE_AT.indexOf(i);
    const changes = changeIdx >= 0;
    if (changes) model = LOTS[changeIdx + 1];
    let tick = false;
    if (setup === 'zone') {
      // Jeder Listener läuft in der Angular-Zone: Nach jedem Event folgt ein Lauf.
      tick = true;
    } else if (setup === 'outside') {
      // Außerhalb der Zone: nur run() (zurück in die Zone) oder ein Signal (Hybrid-Scheduler) planen einen Lauf.
      tick = changes && (update === 'run' || update === 'signal');
    } else {
      // Zoneless: run() ruft nur die Funktion auf, nur das Signal meldet sich.
      tick = changes && update === 'signal';
    }
    if (tick) {
      ticks.push(i);
      shown = model;
    }
  }
  return { ticks, shown, model };
}

function explain(setup: Setup, update: Update, r: BurstResult): string {
  const n = r.ticks.length;
  const stale = r.shown !== r.model;
  if (setup === 'zone')
    return `Jedes Event läuft in der Angular-Zone, nach jedem startet Zone.js einen Lauf: ${n} Läufe für 2 Änderungen.`;
  if (setup === 'outside') {
    if (update === 'field')
      return `Außerhalb der Zone: 0 Läufe, aber auch die Änderung bleibt unbemerkt. In der Klasse steht ${r.model}.`;
    if (update === 'run')
      return `Nur bei einer Änderung zurück in die Zone mit run(): ${n} Läufe statt ${EVENTS}.`;
    return `Das Signal meldet sich auch außerhalb der Zone beim Scheduler (seit v18): ${n} Läufe.`;
  }
  if (update === 'signal') return `Ohne Zone.js lösen fremde Events nichts aus, nur das Signal meldet sich: ${n} Läufe.`;
  if (update === 'run')
    return `Zoneless ruft run() nur die Funktion auf und plant nichts: 0 Läufe${stale ? `, die Anzeige bleibt bei ${r.shown}` : ''}.`;
  return `Zoneless lösen die Events nichts aus, das Feld meldet nichts: 0 Läufe.`;
}

const B_START = 'Spiel die Events ab, dann Setup oder Update ändern.';

export function RunOutsideAngularPlayground() {
  const [setup, setSetup] = useState<Setup>('zone');
  const [update, setUpdate] = useState<Update>('field');
  const [result, setResult] = useState<BurstResult | null>(null);
  const [msg, setMsg] = useState(B_START);

  const reset = (msgText: string) => {
    setResult(null);
    setMsg(msgText);
  };

  const ticks = new Set(result?.ticks ?? []);
  const stale = result ? result.shown !== result.model : false;

  return (
    <div className="ngzz-mini">
      <Playground
        title="50 Events, wie viele Läufe?"
        task={<p>Die Karte feuert 50 mousemove-Events, das Parkhaus wechselt nur zweimal.</p>}
        onReset={() => {
          setSetup('zone');
          setUpdate('field');
          reset(B_START);
        }}
        controls={
          <div className="ngzz-ctl">
            <Segmented
              label="Setup (outside: runOutsideAngular)"
              value={setup}
              options={SETUP_OPTIONS}
              onChange={(v) => {
                setSetup(v);
                reset('Setup geändert. Spiel die Events ab.');
              }}
            />
            <Segmented
              label="Update im Callback"
              value={update}
              options={UPDATE_OPTIONS}
              onChange={(v) => {
                setUpdate(v);
                reset('Update geändert. Spiel die Events ab.');
              }}
            />
            <div className="ngzz-ctl-row">
              <button
                type="button"
                className="btn btn-primary ngzz-btn"
                onClick={() => {
                  const r = simulate(setup, update);
                  setResult(r);
                  setMsg(explain(setup, update, r));
                }}
              >
                50 Events abspielen
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngzz-stack">
            <pre className="ngzz-code" aria-label="Code für das gewählte Setup">
              <code>{codeFor(setup, update)}</code>
            </pre>
            <div className="ngzz-burst" role="img" aria-label={result ? `50 Events, ${result.ticks.length} davon mit anschließendem Lauf` : '50 Events, noch nicht abgespielt'}>
              {Array.from({ length: EVENTS }, (_, i) => (
                <span key={i} className="ngzz-ev" data-tick={ticks.has(i + 1) ? 'true' : undefined} data-change={CHANGE_AT.includes(i + 1) ? 'true' : undefined} />
              ))}
            </div>
            <p className="ngzz-legend">
              <span className="ngzz-ev ngzz-ev-key" data-tick="true" aria-hidden="true" /> Lauf nach dem Event
              <span className="ngzz-ev ngzz-ev-key" data-change="true" aria-hidden="true" /> Parkhaus wechselt
            </p>
            <p className="ngzz-count ngzz-sum">
              Läufe <strong>{result ? result.ticks.length : '–'}</strong> · Anzeige <strong>{result ? result.shown : LOTS[0]}</strong>{' '}
              {stale && <span className="ngzz-tag ngzz-tag-bad">veraltet</span>}
            </p>
          </div>
        }
        result={
          <p role="status" className="ngzz-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
