'use client';

import { useEffect, useReducer, useRef, useState } from 'react';
import { Subject, map, type Subscription } from 'rxjs';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-signal-store.css';

/*
 * Zwei kleine Modelle für angular/signal-store (Support-Tool mit Tickets).
 * Hier läuft kein Angular und kein NgRx. Nachgebaut ist nur dokumentiertes Verhalten
 * (ngrx.io/guide/signals, Quellcode modules/signals, geprüft Dezember 2026, NgRx 22):
 * - patchState() setzt einen Slice nur, wenn der neue Wert eine andere Referenz hat (!==).
 *   Ein Updater, der das Array mit push() verändert, meldet darum nichts.
 * - rxMethod() hat ein Abo auf seine RxJS-Kette. Ein Wert läuft einmal hindurch,
 *   ein Signal läuft sofort und danach bei jeder Änderung erneut.
 * Die RxJS-Kette im zweiten Modell ist echtes RxJS (Subject + map).
 */

type Status = 'offen' | 'erledigt';

interface Ticket {
  id: number;
  status: Status;
}

/* Erfundene Tickets, nur für die Anzeige */
const START: Ticket[] = [
  { id: 101, status: 'offen' },
  { id: 102, status: 'offen' },
  { id: 103, status: 'erledigt' },
  { id: 104, status: 'offen' },
];
const NEW_IDS = [105, 106, 107];

const openOf = (list: Ticket[]) => list.filter((t) => t.status === 'offen').length;

function Chips({ list, label }: { list: Ticket[]; label: string }) {
  return (
    <ul className="ngss-chips" aria-label={label}>
      {list.map((t) => (
        <li key={t.id} data-status={t.status}>
          #{t.id}
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. patchState: neues Array oder push()?                                                     */
/* ------------------------------------------------------------------------------------------ */

type Updater = 'neu' | 'push';

const P_CODE: Record<Updater, string> = {
  neu: `patchState(store, (s) => ({
  tickets: [...s.tickets, t],
}));`,
  push: `patchState(store, (s) => {
  s.tickets.push(t);
  return { tickets: s.tickets };
});`,
};

const P_START = 'Melde ein neues Ticket und vergleiche Speicher und Anzeige.';

export function PatchStatePlayground() {
  const [mode, setMode] = useState<Updater>('neu');
  const [memory, setMemory] = useState<Ticket[]>(START);
  const [signalValue, setSignalValue] = useState<Ticket[]>(START);
  const [msg, setMsg] = useState(P_START);

  const reset = (m: Updater = mode) => {
    setMode(m);
    setMemory(START);
    setSignalValue(START);
    setMsg(P_START);
  };

  const add = () => {
    const id = NEW_IDS[memory.length - START.length];
    if (id === undefined) {
      setMsg('Keine weiteren Beispiel-Tickets. Setz das Modell zurück.');
      return;
    }
    const next = [...memory, { id, status: 'offen' as const }];
    setMemory(next);
    if (mode === 'neu') {
      setSignalValue(next);
      setMsg(`#${id} gemeldet. Neue Referenz: patchState setzt tickets, openCount() zeigt ${openOf(next)}.`);
    } else {
      setMsg(`#${id} steckt im Array, aber die Referenz ist gleich: patchState setzt nichts. openCount() bleibt ${openOf(signalValue)}.`);
    }
  };

  const stale = memory.length !== signalValue.length;

  return (
    <div className="ngss-mini">
      <Playground
        title="Neues Array oder push()?"
        task={<p>Ein Updater fügt ein Ticket hinzu. Was sieht das Template?</p>}
        onReset={() => reset()}
        controls={
          <div className="ngss-ctl">
            <Segmented
              label="Updater"
              value={mode}
              options={[
                { value: 'neu', label: 'Neues Array' },
                { value: 'push', label: 'push()' },
              ]}
              onChange={(v) => reset(v)}
            />
            <button type="button" className="btn btn-ghost ngss-btn" onClick={add}>
              Ticket melden
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngss-stack">
            <pre className="ngss-code">{P_CODE[mode]}</pre>
            <div className="ngss-card">
              <p className="ngss-head">
                <strong>Array im Speicher</strong>
                <span className="ngss-badge">{memory.length} Tickets</span>
              </p>
              <Chips list={memory} label="Tickets im Speicher" />
            </div>
            <div className="ngss-card" data-stale={stale || undefined}>
              <p className="ngss-head">
                <strong>Template</strong>
                <span className="ngss-badge">{openOf(signalValue)} offen</span>
                {stale && <span className="ngss-warn">veraltet</span>}
              </p>
              <Chips list={signalValue} label="Tickets im Template" />
            </div>
          </div>
        }
        result={
          <p role="status" className="ngss-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. rxMethod: Wert oder Signal?                                                              */
/* ------------------------------------------------------------------------------------------ */

type Aufruf = 'wert' | 'signal';

const R_CODE: Record<Aufruf, string> = {
  wert: `onInit(store) {
  store.search(store.query()); // Wert
}`,
  signal: `onInit(store) {
  store.search(store.query); // Signal
}`,
};

const QUERIES = ['login', 'rechnung', 'export'];

interface RxState {
  mode: Aufruf;
  input$: Subject<string>;
  sub: Subscription;
  query: string;
  step: number;
  runs: number;
  log: string[];
}

const pushLog = (s: RxState, line: string) => {
  s.log = [...s.log, line].slice(-5);
};

/** Baut die Kette mit echtem RxJS auf und ruft search() wie in onInit einmal auf. */
function createRx(mode: Aufruf): RxState {
  const input$ = new Subject<string>();
  const s: RxState = { mode, input$, sub: undefined as unknown as Subscription, query: '', step: 0, runs: 0, log: [] };
  s.sub = input$.pipe(map((q) => (q === '' ? 'alle' : `'${q}'`))).subscribe((q) => {
    s.runs++;
    pushLog(s, `Kette läuft: Suche ${q}`);
  });
  // onInit: search() wird einmal aufgerufen. Wert und Signal laufen sofort mit dem aktuellen Wert.
  input$.next(s.query);
  return s;
}

export function RxMethodPlayground() {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const st = useRef<RxState | null>(null);

  const dispose = () => {
    st.current?.sub.unsubscribe();
    st.current = null;
  };
  const start = (mode: Aufruf) => {
    dispose();
    st.current = createRx(mode);
    bump();
  };
  useEffect(() => {
    st.current = createRx('wert');
    bump();
    return dispose;
  }, []);

  const s = st.current;
  const mode: Aufruf = s?.mode ?? 'wert';

  const type = () => {
    const cur = st.current;
    if (!cur) return;
    cur.query = QUERIES[cur.step % QUERIES.length];
    cur.step++;
    pushLog(cur, `setQuery('${cur.query}')`);
    // Modell für den effect() in rxMethod: Nur ein übergebenes Signal meldet die Änderung weiter.
    if (cur.mode === 'signal') cur.input$.next(cur.query);
    bump();
  };

  const status = !s
    ? ''
    : s.runs === 1 && s.step > 0
      ? 'search() bekam einen Wert. Die Kette lief einmal beim Start und hört Änderungen nicht.'
      : s.mode === 'signal' && s.step > 0
        ? 'search() bekam das Signal. Jede Änderung von query schickt den neuen Wert durch die Kette.'
        : 'Die Kette lief beim Start einmal. Ändere jetzt die Suche.';

  return (
    <div className="ngss-mini">
      <Playground
        title="Wert oder Signal?"
        task={<p>onInit ruft search() auf. Danach tippt jemand eine Suche.</p>}
        onReset={() => start(mode)}
        controls={
          <div className="ngss-ctl">
            <Segmented
              label="Übergabe"
              value={mode}
              options={[
                { value: 'wert', label: 'Wert' },
                { value: 'signal', label: 'Signal' },
              ]}
              onChange={(v) => start(v)}
            />
            <button type="button" className="btn btn-ghost ngss-btn" onClick={type}>
              Suche ändern
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngss-stack">
            <pre className="ngss-code">{R_CODE[mode]}</pre>
            <p className="ngss-head">
              <span>
                query(): <code>{s && s.query !== '' ? `'${s.query}'` : "''"}</code>
              </span>
              <span className="ngss-badge">{s?.runs ?? 0} Läufe</span>
            </p>
            <ol className="ngss-log" aria-label="Ereignisse">
              {(s?.log ?? []).map((line, i) => (
                <li key={`${i}-${line}`} data-run={line.startsWith('Kette') || undefined}>
                  {line}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngss-result">
            {status}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Die Kette ist echtes RxJS.</>}
      />
    </div>
  );
}
