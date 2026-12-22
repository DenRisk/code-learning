'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-ngrx-store.css';

/*
 * Modell für angular/ngrx-store (Störungsmeldungen einer Smart-City-App).
 * Hier läuft kein NgRx. Nachgebautes Verhalten, geprüft Dezember 2026 (NgRx 22, Doku und Quelltext):
 * - Jede Action läuft zuerst durch die Reducer, erst danach bekommt der Actions-Strom der Effects sie
 *   (ngrx.io/guide/store, Hinweis "processed by the Reducers before being handled by the Effects").
 * - createSelector merkt sich die letzten Argumente und vergleicht mit === (defaultMemoize, isEqualCheck).
 *   Gleiche Eingaben → gespeichertes Ergebnis, der Projector läuft nicht.
 * - exhaustMap ignoriert neue Werte, solange der innere Strom (der Request) läuft.
 * - Der Request antwortet hier erst auf Klick, damit man die Schritte einzeln sieht.
 */

interface Disruption {
  id: number;
  line: string;
  text: string;
}

/* Erfundene Meldungen, nur für die Anzeige */
const SERVER: Disruption[] = [
  { id: 1, line: 'U3', text: 'Weichenstörung' },
  { id: 2, line: 'Bus 5', text: 'Umleitung' },
  { id: 3, line: 'U3', text: 'Aufzug defekt' },
];
const EMPTY: Disruption[] = [];

type Kind = 'action' | 'reducer' | 'calc' | 'cache' | 'effect' | 'idle';
interface LogEntry {
  id: number;
  text: string;
  kind: Kind;
}

interface Memo {
  items: Disruption[];
  line: string | null;
  result: Disruption[];
}

interface S {
  items: Disruption[];
  loading: boolean;
  line: string | null;
  /** läuft gerade ein Request im Effect? */
  pending: boolean;
  memo: Memo;
  calc: number;
  cache: number;
  log: LogEntry[];
  seq: number;
}

const project = (items: Disruption[], line: string | null) => (line ? items.filter((d) => d.line === line) : items);

function makeS(): S {
  return {
    items: EMPTY,
    loading: false,
    line: null,
    pending: false,
    memo: { items: EMPTY, line: null, result: project(EMPTY, null) },
    calc: 1,
    cache: 0,
    log: [{ id: 1, text: 'Start: selectVisible einmal berechnet', kind: 'calc' }],
    seq: 1,
  };
}

/** selectVisible nach einem neuen State: === auf beiden Eingaben wie defaultMemoize */
function select(s: S, items: Disruption[], line: string | null) {
  if (s.memo.items === items && s.memo.line === line) {
    return { memo: s.memo, calc: s.calc, cache: s.cache + 1, hit: true };
  }
  return { memo: { items, line, result: project(items, line) }, calc: s.calc + 1, cache: s.cache, hit: false };
}

type Act = { a: 'open' } | { a: 'answer' } | { a: 'line'; line: string | null };

function step(s: S, act: Act): { next: S; msg: string } {
  let seq = s.seq;
  const log: LogEntry[] = [];
  const push = (text: string, kind: Kind) => log.push({ id: ++seq, text, kind });

  if (act.a === 'answer' && !s.pending) {
    push('kein Request offen, keine Action', 'idle');
    return { next: { ...s, log, seq }, msg: 'Kein Request offen. Öffne zuerst die Seite.' };
  }

  // 1. Action
  let items = s.items;
  let loading = s.loading;
  let line = s.line;
  if (act.a === 'open') {
    push('dispatch [Disruptions Page] Opened', 'action');
    loading = true;
    push(s.loading ? 'Reducer: loading bleibt true' : 'Reducer: loading = true', 'reducer');
  } else if (act.a === 'answer') {
    push('Effect: Load Succeeded', 'action');
    items = [...SERVER]; // neues Array, wie jede Antwort vom Server
    loading = false;
    push(`Reducer: neue items (${items.length}), loading false`, 'reducer');
  } else {
    push('dispatch [Disruptions Page] Line Selected', 'action');
    line = act.line;
    push(`Reducer: line = ${line === null ? 'null' : `'${line}'`}`, 'reducer');
  }

  // 2. Selektor
  const sel = select(s, items, line);
  push(sel.hit ? 'selectVisible: aus dem Speicher' : 'selectVisible: neu berechnet', sel.hit ? 'cache' : 'calc');

  // 3. Effects, erst nach dem Reducer
  let pending = s.pending;
  let msg: string;
  if (act.a === 'open') {
    if (s.pending) {
      push('Effect: Request läuft, exhaustMap ignoriert', 'effect');
      msg = 'exhaustMap ignoriert das zweite Opened, solange der Request läuft. Der Reducer lief trotzdem.';
    } else {
      pending = true;
      push('Effect: ofType passt, Request startet', 'effect');
      msg = 'Erst der Reducer, dann das Effect. Der Filter rechnet nicht: items und line sind gleich geblieben.';
    }
  } else {
    push('Effects: kein ofType passt', 'effect');
    msg =
      act.a === 'answer'
        ? 'Neue items: Der Filter rechnet neu. Kein Effect hört auf Load Succeeded.'
        : 'Neue Linie: Der Filter rechnet neu. Auf Line Selected hört kein Effect.';
    if (act.a === 'answer') pending = false;
  }

  return {
    next: { items, loading, line, pending, memo: sel.memo, calc: sel.calc, cache: sel.cache, log, seq },
    msg,
  };
}

const LINE_OPTIONS: { value: 'alle' | 'U3'; label: string }[] = [
  { value: 'alle', label: 'alle' },
  { value: 'U3', label: 'U3' },
];

const START = 'Öffne die Seite, lass den Server antworten, wähle eine Linie.';

export function ActionWegPlayground() {
  const [s, setS] = useState<S>(makeS);
  const [msg, setMsg] = useState(START);
  const run = (act: Act) => {
    const r = step(s, act);
    setS(r.next);
    setMsg(r.msg);
  };
  const visible = s.memo.result;
  const lineText = s.line === null ? 'null' : `'${s.line}'`;

  return (
    <div className="ngst-mini">
      <Playground
        title="Der Weg einer Action"
        task={<p>In welcher Reihenfolge arbeiten Reducer, Selektor und Effect?</p>}
        onReset={() => {
          setS(makeS());
          setMsg(START);
        }}
        controls={
          <div className="ngst-ctl">
            <div className="ngst-ctl-row">
              <button type="button" className="btn btn-ghost ngst-btn" onClick={() => run({ a: 'open' })}>
                Seite öffnen
              </button>
              <button type="button" className="btn btn-ghost ngst-btn" onClick={() => run({ a: 'answer' })}>
                Server antwortet
              </button>
            </div>
            <Segmented
              label="Linie"
              value={s.line === null ? 'alle' : 'U3'}
              options={LINE_OPTIONS}
              onChange={(v) => run({ a: 'line', line: v === 'alle' ? null : 'U3' })}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngst-stack">
            <p className="ngst-state">
              <span className="ngst-tag">State</span>
              <code>
                items: {s.items.length} · loading: {String(s.loading)} · line: {lineText}
              </code>
            </p>
            <div className="ngst-out">
              <p className="ngst-out-head">
                <code>selectVisible</code>
                {s.loading && <span className="ngst-chip">lädt …</span>}
              </p>
              {visible.length === 0 ? (
                <p className="ngst-empty">leere Liste</p>
              ) : (
                <ul className="ngst-list" aria-label="Sichtbare Störungen">
                  {visible.map((d) => (
                    <li key={d.id}>
                      <strong>{d.line}</strong> {d.text}
                    </li>
                  ))}
                </ul>
              )}
              <p className="ngst-count">
                Filter gerechnet: <strong>{s.calc}×</strong> · aus dem Speicher: <strong>{s.cache}×</strong>
              </p>
            </div>
            <ol className="ngst-log" aria-label="Ablauf der letzten Action">
              {s.log.map((e) => (
                <li key={e.id} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngst-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular und kein echtes NgRx.</>}
      />
    </div>
  );
}
