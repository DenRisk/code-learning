'use client';

import { useEffect, useRef, useState } from 'react';
import { defer, finalize, interval, map, Observable, Subscription, switchMap, take, timer } from 'rxjs';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-forms-validierung.css';

/*
 * Zwei kleine Modelle für angular/forms-validierung (Shop: Konto anlegen, Feld Benutzername).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von Angular 22.3
 * (packages/forms/src/validators.ts und model/abstract_model.ts):
 * - Alle Sync-Validatoren laufen, ihre Fehler werden zu einem Objekt zusammengeführt (mergeErrors).
 * - minLength und pattern geben für leere Werte null zurück (optionale Felder).
 * - Async-Validatoren laufen nur, wenn der Status nach den Sync-Validatoren VALID ist; dann PENDING.
 * - Bei jedem neuen Wert wird eine laufende Async-Prüfung abgebrochen (unsubscribe).
 * - updateOn 'blur': Wert und Prüfung werden erst beim Verlassen des Feldes aktualisiert.
 * Die RxJS-Teile (timer, switchMap, finalize) sind echtes RxJS mit kurzen echten Timern.
 */

type Errors = Record<string, unknown> | null;
type Status = 'VALID' | 'INVALID' | 'PENDING';

const RESERVIERT = ['admin', 'support', 'root'];
const VERGEBEN = ['anna'];

function syncChecks(v: string): { key: string; label: string; err: Errors }[] {
  const empty = v.length === 0;
  return [
    { key: 'required', label: 'required', err: empty ? { required: true } : null },
    {
      key: 'minlength',
      label: 'minLength(3)',
      err: !empty && v.length < 3 ? { minlength: { requiredLength: 3, actualLength: v.length } } : null,
    },
    { key: 'pattern', label: 'pattern', err: !empty && !/^[a-z0-9_]+$/.test(v) ? { pattern: true } : null },
    { key: 'reserviert', label: 'reserviert', err: RESERVIERT.includes(v.toLowerCase()) ? { reserviert: true } : null },
  ];
}

function merge(list: Errors[]): Errors {
  const res = Object.assign({}, ...list.filter(Boolean));
  return Object.keys(res).length === 0 ? null : res;
}

const keys = (e: Errors) => (e ? `{ ${Object.keys(e).join(', ')} }` : 'null');

/* ------------------------------------------------------------------------------------------ */
/* 1. Wer prüft wann?                                                                          */
/* ------------------------------------------------------------------------------------------ */

type Eingabe = 'leer' | 'A!' | 'admin' | 'anna' | 'anna_k';
const EINGABEN: { value: Eingabe; label: string }[] = [
  { value: 'leer', label: 'leer' },
  { value: 'A!', label: 'A!' },
  { value: 'admin', label: 'admin' },
  { value: 'anna', label: 'anna' },
  { value: 'anna_k', label: 'anna_k' },
];
const toValue = (e: Eingabe) => (e === 'leer' ? '' : e);

const MSG_SYNC: Record<string, string> = {
  leer: 'Nur required meldet. minLength und pattern lassen leere Werte durch. Die Async-Prüfung startet nicht.',
  'A!': 'Zwei Fehler zugleich: Angular führt alle Sync-Fehler in einem Objekt zusammen. Async startet nicht.',
  admin: 'Die eingebauten Regeln passen, der eigene Validator meldet reserviert. Async startet nicht.',
};

export function PruefKettePlayground() {
  const [eingabe, setEingabe] = useState<Eingabe>('anna_k');
  const [asyncState, setAsyncState] = useState<'aus' | 'laeuft' | Errors>(null);
  const sub = useRef<Subscription | null>(null);

  const run = (e: Eingabe) => {
    sub.current?.unsubscribe(); // wie Angular: laufende Prüfung abbrechen
    const v = toValue(e);
    const syncErr = merge(syncChecks(v).map((c) => c.err));
    if (syncErr) {
      setAsyncState('aus');
      return;
    }
    setAsyncState('laeuft');
    sub.current = timer(900)
      .pipe(map(() => (VERGEBEN.includes(v) ? { nameVergeben: true } : null)))
      .subscribe((r) => setAsyncState(r));
  };

  useEffect(() => () => sub.current?.unsubscribe(), []);

  const v = toValue(eingabe);
  const checks = syncChecks(v);
  const syncErr = merge(checks.map((c) => c.err));
  const pending = asyncState === 'laeuft';
  const asyncErr = asyncState === 'aus' || asyncState === 'laeuft' ? null : asyncState;
  const errors = syncErr ?? asyncErr;
  const status: Status = pending ? 'PENDING' : errors ? 'INVALID' : 'VALID';

  let msg = MSG_SYNC[eingabe] ?? '';
  if (!syncErr) {
    if (pending) msg = 'Alle Sync-Regeln sind erfüllt: Status PENDING, der Server prüft den Namen.';
    else if (asyncErr) msg = 'Der Server meldet: Name vergeben. errors ist { nameVergeben }, Status INVALID.';
    else msg = 'Alles erfüllt: errors ist null, Status VALID.';
  }

  return (
    <div className="ngfv-mini">
      <Playground
        title="Wer prüft wann?"
        task={<p>Wähle einen Benutzernamen und sieh, welche Validatoren melden.</p>}
        onReset={() => {
          sub.current?.unsubscribe();
          setEingabe('anna_k');
          setAsyncState(null); // Startzustand: Prüfung schon fertig, Name frei
        }}
        controls={
          <div className="ngfv-ctl">
            <Segmented
              label="Eingabe"
              value={eingabe}
              options={EINGABEN}
              onChange={(e) => {
                setEingabe(e);
                run(e);
              }}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngfv-stack">
            <ol className="ngfv-chain" aria-label="Ergebnis je Validator">
              {checks.map((c) => (
                <li key={c.key} data-state={c.err ? 'bad' : 'ok'}>
                  <span className="ngfv-tag">sync</span>
                  <code>{c.label}</code>
                  <span className="ngfv-res">{c.err ? `{ ${c.key} }` : 'null'}</span>
                </li>
              ))}
              <li data-state={asyncState === 'aus' ? 'skip' : pending ? 'pending' : asyncErr ? 'bad' : 'ok'}>
                <span className="ngfv-tag" data-async="true">
                  async
                </span>
                <code>nameFrei</code>
                <span className="ngfv-res">
                  {asyncState === 'aus' ? 'startet nicht' : pending ? 'läuft …' : keys(asyncErr)}
                </span>
              </li>
            </ol>
            <p className="ngfv-statusline">
              <span className="ngfv-status" data-status={status}>
                {status}
              </span>
              <code className="ngfv-errors">errors: {pending ? 'null' : keys(errors)}</code>
            </p>
          </div>
        }
        result={
          <p role="status" className="ngfv-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Der Server ist ein Timer, vergeben ist nur „anna“.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Debounce im Async-Validator                                                              */
/* ------------------------------------------------------------------------------------------ */

type Variante = 'sofort' | 'timer' | 'blur';
const VARIANTEN: { value: Variante; label: string }[] = [
  { value: 'sofort', label: 'sofort' },
  { value: 'timer', label: 'timer(400)' },
  { value: 'blur', label: 'blur' },
];
const CODE: Record<Variante, string> = {
  sofort: 'return api.istVergeben(control.value).pipe(…)',
  timer: 'return timer(400).pipe(\n  switchMap(() => api.istVergeben(control.value)), …)',
  blur: "{ asyncValidators: [nameFrei(api)],\n  updateOn: 'blur' }",
};
const WORT = 'anna_k';

type LogKind = 'start' | 'cancel' | 'done' | 'info';

interface D {
  text: string;
  value: string;
  status: Status;
  started: number;
  cancelled: number;
  log: { id: number; text: string; kind: LogKind }[];
  running: boolean;
  seq: number;
}

const freshD = (): D => ({ text: '', value: '', status: 'INVALID', started: 0, cancelled: 0, log: [], running: false, seq: 0 });

export function DebouncePlayground() {
  const [variante, setVariante] = useState<Variante>('sofort');
  const [, setTick] = useState(0);
  /* Modellzustand in einem Ref: RxJS-Callbacks ändern ihn direkt, danach wird neu gezeichnet */
  const m = useRef<D>(freshD());
  const subs = useRef<Subscription[]>([]);
  const asyncSub = useRef<Subscription | null>(null);

  const render = () => setTick((t) => t + 1);
  const log = (text: string, kind: LogKind) => {
    const d = m.current;
    d.seq += 1;
    d.log = [...d.log, { id: d.seq, text, kind }].slice(-5);
  };

  const stopAll = () => {
    subs.current.forEach((s) => s.unsubscribe());
    subs.current = [];
    asyncSub.current?.unsubscribe();
    asyncSub.current = null;
  };

  useEffect(() => stopAll, []);

  /** Simulierter Request: echtes Observable, antwortet nach 500 ms, meldet Abbrüche */
  const request = (name: string): Observable<Errors> =>
    defer(() => {
      const d = m.current;
      d.started += 1;
      const nr = d.started;
      log(`'${name}': Request ${nr} startet`, 'start');
      render();
      let done = false;
      return timer(500).pipe(
        map(() => {
          done = true;
          return VERGEBEN.includes(name) ? { nameVergeben: true } : null;
        }),
        finalize(() => {
          if (done) return;
          m.current.cancelled += 1;
          log(`Request ${nr} abgebrochen`, 'cancel');
          render();
        }),
      );
    });

  const validator = (v: Variante, name: string): Observable<Errors> =>
    v === 'timer' ? timer(400).pipe(switchMap(() => request(name))) : request(name);

  /** Wie updateValueAndValidity: laufende Prüfung abbrechen, sync prüfen, dann async */
  const validate = (v: Variante, name: string) => {
    asyncSub.current?.unsubscribe();
    asyncSub.current = null;
    const d = m.current;
    d.value = name;
    if (name.length < 3) {
      d.status = 'INVALID'; // minLength(3) meldet, async startet nicht
      render();
      return;
    }
    d.status = 'PENDING';
    render();
    asyncSub.current = validator(v, name).subscribe((r) => {
      const cur = m.current;
      cur.status = r ? 'INVALID' : 'VALID';
      cur.running = false;
      log(`Antwort: ${r ? 'vergeben' : 'frei'} → ${cur.status}`, 'done');
      render();
    });
  };

  const tippen = () => {
    stopAll();
    m.current = { ...freshD(), running: true };
    render();
    const v = variante;
    subs.current.push(
      interval(160)
        .pipe(take(WORT.length))
        .subscribe({
          next: (i) => {
            m.current.text = WORT.slice(0, i + 1);
            if (v !== 'blur') validate(v, m.current.text);
            else render();
          },
          complete: () => {
            if (v !== 'blur') return;
            subs.current.push(
              timer(300).subscribe(() => {
                log('Feld verlassen (blur)', 'info');
                validate(v, WORT);
              }),
            );
          },
        }),
    );
  };

  const reset = (v: Variante = variante) => {
    stopAll();
    setVariante(v);
    m.current = freshD();
    render();
  };

  const d = m.current;
  const msg = d.running
    ? d.status === 'PENDING'
      ? 'Status PENDING, noch während getippt wird.'
      : 'Tippen läuft …'
    : d.started === 0
      ? 'Starte das Tippen und zähle die Requests.'
      : `${d.started} gestartet, ${d.cancelled} abgebrochen. ${
          d.cancelled > 0 ? 'Abgebrochene Requests kann der Server schon erhalten haben.' : 'Nur der letzte Wert wurde geprüft.'
        }`;

  return (
    <div className="ngfv-mini">
      <Playground
        title="Debounce im Async-Validator"
        task={<p>Wie viele Requests kostet das Tippen von „{WORT}“?</p>}
        onReset={() => reset()}
        controls={
          <div className="ngfv-ctl">
            <Segmented label="Variante" value={variante} options={VARIANTEN} onChange={(v) => reset(v)} />
            <div className="ngfv-ctl-row">
              <button type="button" className="btn btn-ghost ngfv-btn" onClick={tippen}>
                „{WORT}“ tippen
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngfv-stack">
            <pre className="ngfv-code" aria-label="Variante im Code">
              <code>{CODE[variante]}</code>
            </pre>
            <dl className="ngfv-vals">
              <div>
                <dt>Eingabe</dt>
                <dd>
                  <code>{`'${d.text}'`}</code>
                </dd>
              </div>
              <div>
                <dt>value</dt>
                <dd>
                  <code>{`'${d.value}'`}</code>
                </dd>
              </div>
              <div>
                <dt>status</dt>
                <dd>
                  <span className="ngfv-status" data-status={d.status}>
                    {d.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Requests</dt>
                <dd>
                  <code>
                    {d.started} gest. / {d.cancelled} abgebr.
                  </code>
                </dd>
              </div>
            </dl>
            <ol className="ngfv-log" aria-label="Protokoll, letzte fünf Einträge">
              {d.log.map((e) => (
                <li key={e.id} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngfv-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Echtes RxJS, der Server ist ein Timer (500 ms).</>}
      />
    </div>
  );
}
