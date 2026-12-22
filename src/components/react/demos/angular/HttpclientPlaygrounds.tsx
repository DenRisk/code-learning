'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Observable, type Subscription } from 'rxjs';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-httpclient.css';

/*
 * Zwei kleine Modelle für angular/httpclient (Mängelmelder einer Smart-City-App).
 * Hier läuft kein Angular und es geht kein Request ins Netz.
 * Nachgebautes Verhalten, geprüft Dezember 2026 (angular.dev Guide „Making requests“, Quelltext fetch.ts 22.3.x):
 * - HttpClient liefert kalte Observables: kein Request ohne subscribe(), jedes Abo ein eigener Request.
 * - unsubscribe() vor der Antwort bricht den Request ab (FetchBackend: AbortController.abort() im Teardown).
 * - Nach der Antwort: next(body), dann complete.
 * - Status außer 2xx → error(HttpErrorResponse). error = Body (JSON als Objekt, sonst Text).
 *   Keine Antwort → status 0, error = Fehler des Browsers. 2xx mit nicht lesbarem JSON → status 200, error = SyntaxError.
 */

type LogKind = 'send' | 'ok' | 'abort' | 'info';

interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

function Log({ entries, label, max }: { entries: LogEntry[]; label: string; max: number }) {
  return (
    <ol className="nghc-log" aria-label={label}>
      {entries.slice(-max).map((e) => (
        <li key={e.id} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Kalt: kein Abo, kein Request                                                             */
/* ------------------------------------------------------------------------------------------ */

const ANTWORT_MS = 2000;
const START_MSG = 'Das Observable ist gebaut, aber noch ist kein Request unterwegs.';

export function AbonnierenPlayground() {
  const [log, setLog] = useState<LogEntry[]>([{ id: 1, text: 'meldungen$ gebaut, 0 Requests', kind: 'info' }]);
  const [open, setOpen] = useState(0);
  const [sent, setSent] = useState(0);
  const [msg, setMsg] = useState(START_MSG);

  const subs = useRef<Subscription[]>([]);
  const nr = useRef(0);
  const seq = useRef(1);
  const quiet = useRef(false);

  const meldungen$ = useMemo(() => {
    const push = (text: string, kind: LogKind) => {
      if (quiet.current) return;
      setLog((l) => [...l, { id: ++seq.current, text, kind }]);
    };
    // Modell eines HttpClient-GET: der Code hier läuft erst beim Abonnieren, für jedes Abo neu
    return new Observable<number>((sub) => {
      const n = ++nr.current;
      let done = false;
      push(`#${n} Request gesendet`, 'send');
      setSent((s) => s + 1);
      setOpen((o) => o + 1);
      const t = window.setTimeout(() => {
        done = true;
        push(`#${n} Antwort: 3 Meldungen, complete`, 'ok');
        setMsg('Antwort da: next(body), dann complete. Das Abo endet von selbst.');
        sub.next(3);
        sub.complete();
      }, ANTWORT_MS);
      return () => {
        window.clearTimeout(t);
        if (!done) push(`#${n} abgebrochen (abort)`, 'abort');
        if (!quiet.current) setOpen((o) => o - 1);
      };
    });
  }, []);

  const clearAll = () => {
    subs.current.forEach((s) => s.unsubscribe());
    subs.current = [];
  };

  useEffect(() => {
    quiet.current = false;
    return () => {
      quiet.current = true;
      subs.current.forEach((s) => s.unsubscribe());
      subs.current = [];
    };
  }, []);

  const subscribe = () => {
    const before = open;
    subs.current = subs.current.filter((s) => !s.closed);
    subs.current.push(meldungen$.subscribe());
    setMsg(
      before > 0
        ? 'Noch ein Abo: ein eigener Request. Das Ergebnis wird nicht geteilt.'
        : 'subscribe() startet den Request. Die Antwort kommt nach 2 Sekunden.',
    );
  };

  const unsubscribe = () => {
    const running = subs.current.filter((s) => !s.closed).length;
    clearAll();
    setMsg(
      running > 0
        ? 'unsubscribe() vor der Antwort bricht den Request ab. Kein Fehler, kein Wert.'
        : 'Nichts offen. Ein fertiger Request braucht kein unsubscribe().',
    );
  };

  const reset = () => {
    quiet.current = true;
    clearAll();
    quiet.current = false;
    nr.current = 0;
    seq.current = 1;
    setLog([{ id: 1, text: 'meldungen$ gebaut, 0 Requests', kind: 'info' }]);
    setOpen(0);
    setSent(0);
    setMsg(START_MSG);
  };

  return (
    <div className="nghc-mini">
      <Playground
        title="Kein Abo, kein Request"
        task={<p>Abonniere einmal, zweimal, und melde dich vor der Antwort ab.</p>}
        onReset={reset}
        controls={
          <div className="nghc-ctl-row">
            <button type="button" className="btn btn-ghost nghc-btn" onClick={subscribe}>
              subscribe()
            </button>
            <button type="button" className="btn btn-ghost nghc-btn" onClick={unsubscribe}>
              unsubscribe()
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghc-stack">
            <pre className="nghc-code">
              <code>{"meldungen$ = http.get<Meldung[]>('/api/meldungen');"}</code>
            </pre>
            <p className="nghc-chips">
              <span className="nghc-chip" data-on={open > 0 || undefined}>
                laufend: {open}
              </span>
              <span className="nghc-chip">gesendet: {sent}</span>
            </p>
            <Log entries={log} label="Netzwerk-Protokoll, letzte fünf Einträge" max={5} />
          </div>
        }
        result={
          <p role="status" className="nghc-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Läuft mit echtem RxJS, die Antwort ist simuliert.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welche Antwort wird zum Fehler?                                                          */
/* ------------------------------------------------------------------------------------------ */

type Fall = 'ok' | '404' | '502' | 'offline' | 'parse';

interface FallInfo {
  server: string;
  kanal: 'next' | 'error';
  rows: { feld: string; wert: string }[];
  msg: string;
}

const FAELLE: Record<Fall, FallInfo> = {
  ok: {
    server: '200 · [{"id":1,…},{"id":2,…}]',
    kanal: 'next',
    rows: [{ feld: 'body', wert: '[{ id: 1, … }, { id: 2, … }]' }],
    msg: '2xx und lesbares JSON: next mit dem Body, dann complete.',
  },
  '404': {
    server: '404 · {"fehler":"Gibt es nicht"}',
    kanal: 'error',
    rows: [
      { feld: 'status', wert: '404' },
      { feld: 'ok', wert: 'false' },
      { feld: 'error', wert: "{ fehler: 'Gibt es nicht' }" },
    ],
    msg: 'Jeder Status außer 2xx ist ein Fehler. Der JSON-Body steht als Objekt in error.',
  },
  '502': {
    server: '502 · <h1>Bad Gateway</h1>',
    kanal: 'error',
    rows: [
      { feld: 'status', wert: '502' },
      { feld: 'ok', wert: 'false' },
      { feld: 'error', wert: "'<h1>Bad Gateway</h1>'" },
    ],
    msg: 'Der Body ist kein JSON. Bei 4xx/5xx gibt HttpClient ihn als Text weiter.',
  },
  offline: {
    server: 'keine Antwort',
    kanal: 'error',
    rows: [
      { feld: 'status', wert: '0' },
      { feld: 'ok', wert: 'false' },
      { feld: 'error', wert: 'TypeError (vom Browser)' },
    ],
    msg: 'Status 0: Es kam keine Antwort, etwa ohne Netz oder nach einem Timeout.',
  },
  parse: {
    server: '200 · <html>Login</html>',
    kanal: 'error',
    rows: [
      { feld: 'status', wert: '200' },
      { feld: 'ok', wert: 'false' },
      { feld: 'error', wert: 'SyntaxError' },
    ],
    msg: 'Status 200, trotzdem ein Fehler: Erwartet war JSON, der Body ließ sich nicht lesen.',
  },
};

const FALL_OPTIONS: { value: Fall; label: string }[] = [
  { value: 'ok', label: '200 JSON' },
  { value: '404', label: '404 JSON' },
  { value: '502', label: '502 HTML' },
  { value: 'offline', label: 'offline' },
  { value: 'parse', label: '200 HTML' },
];

export function FehlerArtenPlayground() {
  const [fall, setFall] = useState<Fall>('404');
  const f = FAELLE[fall];

  return (
    <div className="nghc-mini">
      <Playground
        title="Wert oder Fehler?"
        task={<p>Was kommt bei dieser Antwort des Servers an?</p>}
        onReset={() => setFall('404')}
        controls={
          <div className="nghc-ctl">
            <Segmented label="Antwort" value={fall} options={FALL_OPTIONS} onChange={setFall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghc-stack">
            <p className="nghc-server">
              <span className="nghc-tag">Server</span> <code>{f.server}</code>
            </p>
            <p className="nghc-kanal" data-kanal={f.kanal}>
              {f.kanal === 'next' ? 'next(body)' : 'error(HttpErrorResponse)'}
            </p>
            <table className="nghc-map">
              <caption className="sr-only">Was beim Abonnenten ankommt</caption>
              <thead>
                <tr>
                  <th scope="col">Feld</th>
                  <th scope="col">Wert</th>
                </tr>
              </thead>
              <tbody>
                {f.rows.map((r) => (
                  <tr key={r.feld}>
                    <th scope="row">
                      <code>{f.kanal === 'next' ? r.feld : `err.${r.feld}`}</code>
                    </th>
                    <td>
                      <code>{r.wert}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="nghc-result">
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
