'use client';

import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  BehaviorSubject,
  Observable,
  Subject,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  switchMap,
  timer,
  type Subscription,
} from 'rxjs';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-signals-und-rxjs.css';

/*
 * Drei kleine Modelle für angular/signals-und-rxjs. Hier läuft kein Angular
 * (geprüft Dezember 2026, Angular 22.3).
 * 1. toSignal-Labor: Quellen sind echtes RxJS 7.8. toSignal ist ein vereinfachtes Modell nach
 *    packages/core/rxjs-interop/src/to_signal.ts: abonniert sofort, Startzustand initialValue
 *    (sonst undefined) oder „kein Wert“ bei requireSync (dann NG0601, wenn nichts synchron kommt),
 *    Fehler wird beim Lesen geworfen, complete behält den letzten Wert, Zerstören meldet ab.
 * 2. Brücken-Labor (Produktsuche): debounceTime, distinctUntilChanged und switchMap sind echtes RxJS.
 *    Das Subject steht für toObservable(query): Jeder Tastendruck ist eine eigene Aufgabe,
 *    darum kommt dort jeder Wert an. Der „Server“ ist ein Timer mit zufälliger Dauer.
 * 3. Signal oder Observable: eigene Empfehlung, keine offizielle Regel.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngsr-mini">{children}</div>;
}

function Code({ children }: { children: ReactNode }) {
  return <pre className="ngsr-code">{children}</pre>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. toSignal-Labor                                                                           */
/* ------------------------------------------------------------------------------------------ */

type SourceKey = 'behavior' | 'of' | 'timer' | 'error';
type OptKey = 'none' | 'initial' | 'sync';

const SOURCES: Record<SourceKey, { label: string; code: string; make: () => Observable<number> }> = {
  timer: {
    label: 'Request: Anzahl Produkte',
    code: 'api.count() // Modell: Antwort 24 nach 1 s',
    make: () => timer(1000).pipe(map(() => 24)),
  },
  behavior: {
    label: 'Warenkorb: BehaviorSubject',
    code: 'cartCount$ // new BehaviorSubject(5)',
    make: () => new BehaviorSubject(5),
  },
  error: {
    label: 'Request mit Fehler 500',
    code: 'api.count() // Modell: Fehler nach 1 s',
    make: () =>
      timer(1000).pipe(
        map((): number => {
          throw new Error('HTTP 500');
        }),
      ),
  },
  of: { label: 'of(1, 2, 3)', code: 'of(1, 2, 3) // drei Werte, synchron', make: () => of(1, 2, 3) },
};

const OPTS: Record<OptKey, { code: string; type: string }> = {
  none: { code: 'toSignal(source$)', type: 'Signal<number | undefined>' },
  initial: { code: 'toSignal(source$, { initialValue: 0 })', type: 'Signal<number>' },
  sync: { code: 'toSignal(source$, { requireSync: true })', type: 'Signal<number>' },
};

type ModelState = { kind: 'none' } | { kind: 'value'; value: number | undefined } | { kind: 'error'; error: unknown };

/** Vereinfachtes Modell von toSignal(): gleiche Zustände wie im Angular-Quellcode */
function modelToSignal(source: Observable<number>, opt: OptKey, onEvent: (text: string) => void) {
  let state: ModelState = opt === 'sync' ? { kind: 'none' } : { kind: 'value', value: opt === 'initial' ? 0 : undefined };
  onEvent('abonniert (sofort beim Erzeugen)');
  const sub = source.subscribe({
    next: (v) => {
      state = { kind: 'value', value: v };
      onEvent(`next(${v})`);
    },
    error: (e: unknown) => {
      state = { kind: 'error', error: e };
      onEvent('error: ' + (e instanceof Error ? e.message : String(e)));
    },
    complete: () => onEvent('complete, letzter Wert bleibt'),
  });
  if (opt === 'sync' && state.kind === 'none') {
    // Im Modell melden wir uns hier ab, damit kein Timer weiterläuft.
    sub.unsubscribe();
    throw new Error('NG0601: toSignal() called with requireSync but Observable did not emit synchronously.');
  }
  return {
    read(): string {
      if (state.kind === 'error') throw state.error;
      if (state.kind === 'none') return '–';
      return state.value === undefined ? 'undefined' : String(state.value);
    },
    destroy() {
      if (!sub.closed) onEvent('abgemeldet (DestroyRef)');
      sub.unsubscribe();
    },
    get active() {
      return !sub.closed;
    },
  };
}

type Model = ReturnType<typeof modelToSignal>;

function safeRead(m: Model | null): string {
  if (!m) return '–';
  try {
    return m.read();
  } catch (e) {
    return 'wirft ' + (e instanceof Error ? e.message : String(e));
  }
}

export function ToSignalLabPlayground() {
  const [source, setSource] = useState<SourceKey>('timer');
  const [opt, setOpt] = useState<OptKey>('none');
  const [alive, setAlive] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [firstRead, setFirstRead] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const model = useRef<Model | null>(null);
  const t0 = useRef(0);

  const stop = () => {
    model.current?.destroy();
    model.current = null;
  };
  useEffect(() => () => stop(), []);

  const reset = (s: SourceKey = source, o: OptKey = opt) => {
    stop();
    setSource(s);
    setOpt(o);
    setAlive(false);
    setCreateError(null);
    setFirstRead(null);
    setLog([]);
  };

  const create = () => {
    stop();
    setCreateError(null);
    const lines: string[] = [];
    t0.current = performance.now();
    const add = (text: string) => {
      const ms = Math.round(performance.now() - t0.current);
      lines.push(`${ms < 20 ? 0 : Math.round(ms / 100) * 100} ms: ${text}`);
      setLog([...lines]);
      bump();
    };
    try {
      model.current = modelToSignal(SOURCES[source].make(), opt, add);
      setFirstRead(safeRead(model.current));
      setAlive(true);
    } catch (e) {
      model.current = null;
      setAlive(false);
      setFirstRead(null);
      setCreateError(e instanceof Error ? e.message : String(e));
      add('NG0601 beim Erzeugen');
    }
  };

  const destroy = () => {
    model.current?.destroy();
    setAlive(false);
    bump();
  };

  const now = safeRead(model.current);
  const active = model.current?.active ?? false;

  let text: string;
  if (createError) text = 'NG0601: Mit requireSync muss die Quelle beim Abonnieren sofort senden. Ein Request antwortet erst später.';
  else if (!alive && log.length === 0) text = 'Wähle Quelle und Option, dann „Erzeugen“.';
  else if (!alive) text = 'Zerstört: Das Abo ist beendet. Das Signal behält seinen letzten Wert.';
  else if (now.startsWith('wirft')) text = 'Die Quelle hat einen Fehler gesendet. Jedes Lesen von s() wirft ihn jetzt, auch im Template.';
  else if (firstRead === 'undefined')
    text = 'Bis zum ersten Wert liefert s() undefined. Darum steht undefined im Typ.';
  else if (source === 'of') text = 'of() sendet 1, 2, 3 synchron. s() zeigt nur den letzten Wert, 3. Danach ist die Quelle fertig.';
  else if (opt === 'initial' && source !== 'behavior') text = 'Bis der erste Wert kommt, liefert s() den Startwert 0. Darum fehlt undefined im Typ.';
  else text = 'Die Quelle hat synchron gesendet, s() hat sofort einen Wert.';

  return (
    <Mini>
      <Playground
        title="toSignal-Labor"
        task={<p>Erzeuge die Komponente. Lies s() sofort und später.</p>}
        onReset={() => reset('timer', 'none')}
        controls={
          <>
            <div className="ngsr-row">
              <Select
                label="Quelle"
                value={source}
                options={(Object.keys(SOURCES) as SourceKey[]).map((k) => ({ value: k, label: SOURCES[k].label }))}
                onChange={(s) => reset(s, opt)}
              />
              <Select
                label="Option"
                value={opt}
                options={[
                  { value: 'none', label: 'keine' },
                  { value: 'initial', label: 'initialValue' },
                  { value: 'sync', label: 'requireSync' },
                ]}
                onChange={(o) => reset(source, o)}
              />
            </div>
            <div className="ngsr-row">
              <button type="button" className="btn btn-ghost ngsr-btn" onClick={create}>
                Erzeugen
              </button>
              <button type="button" className="btn btn-ghost ngsr-btn" onClick={destroy}>
                Zerstören
              </button>
            </div>
          </>
        }
        preview={
          <div className="ngsr-lab">
            <Code>
              {`const source$ = ${SOURCES[source].code};\nreadonly s = ${OPTS[opt].code};\n// Typ: ${OPTS[opt].type}`}
            </Code>
            <ol className="ngsr-log" aria-label="Ereignisse der Quelle">
              {log.length === 0 ? <li className="ngsr-log-empty">noch nichts</li> : log.slice(-4).map((l, i) => <li key={i}>{l}</li>)}
            </ol>
          </div>
        }
        computed={[
          { label: 's() sofort', value: createError ? 'NG0601' : (firstRead ?? '–') },
          { label: 's() jetzt', value: createError ? '–' : now },
          { label: 'Abo', value: active ? 'aktiv' : log.length ? 'beendet' : '–' },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Modell: toSignal vereinfacht nachgebaut, kein echtes Angular. Quellen: echtes RxJS."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Brücken-Labor: Typeahead                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'effect' | 'rxjs';

const PRODUCTS = [
  'Tee Assam',
  'Tee Darjeeling',
  'Teekanne Glas',
  'Teekanne Ton',
  'Teesieb',
  'Teebeutel',
  'Teelicht',
  'Tasse',
  'Thermoskanne',
  'Tablett',
];

function search(q: string): string[] {
  const s = q.trim().toLowerCase();
  return PRODUCTS.filter((p) => p.toLowerCase().replace(' ', '').includes(s));
}

interface Req {
  id: number;
  q: string;
  start: number;
  end?: number;
  status: 'pending' | 'done' | 'cancelled';
  row: number;
}
interface Mark {
  t: number;
  q: string;
  stale?: boolean;
}
interface Lab {
  keys: number[];
  values: Mark[];
  reqs: Req[];
  shows: Mark[];
  shown: { q: string; hits: string[] } | null;
}

const emptyLab = (): Lab => ({ keys: [], values: [], reqs: [], shows: [], shown: null });

// „teekanne“ mit zwei Pausen: schnelle Tasten (110 ms) und Pausen über 300 ms
const WORD = 'teekanne';
const AUTO = [0, 110, 560, 670, 780, 1230, 1340, 1450].map((at, i) => ({ ch: WORD[i], at }));

export function BrueckenLaborPlayground() {
  const [variant, setVariant] = useState<Variant>('effect');
  const [value, setValue] = useState('');
  const [typing, setTyping] = useState(false);
  const [gen, setGen] = useState(0);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const lab = useRef<Lab>(emptyLab());
  const t0 = useRef<number | null>(null);
  const valueRef = useRef('');
  const seq = useRef(0);
  const input$ = useRef(new Subject<string>());
  const subs = useRef<Subscription[]>([]);
  const autoTimers = useRef<number[]>([]);
  const autoPending = useRef(false);

  const now = () => {
    if (t0.current === null) t0.current = performance.now();
    return performance.now() - t0.current;
  };

  // Gefälschter Server: zufällige Dauer 600 bis 1200 ms. Abmelden bricht ab (wie HttpClient).
  const fakeFetch = (q: string) =>
    new Observable<string[]>((sub) => {
      const L = lab.current;
      const start = now();
      // freie Zeile suchen, damit sich Balken nicht überdecken
      let row = 0;
      while (L.reqs.some((r) => r.row === row && (r.end === undefined || r.end > start)) && row < 5) row++;
      const req: Req = { id: ++seq.current, q, start, status: 'pending', row };
      L.reqs.push(req);
      bump();
      const h = window.setTimeout(
        () => {
          req.status = 'done';
          req.end = now();
          sub.next(search(q));
          sub.complete();
        },
        600 + Math.random() * 600,
      );
      return () => {
        window.clearTimeout(h);
        if (req.status === 'pending') {
          req.status = 'cancelled';
          req.end = now();
          bump();
        }
      };
    });

  const show = (q: string, hits: string[]) => {
    const L = lab.current;
    L.shows.push({ t: now(), q, stale: q !== valueRef.current.trim() });
    L.shown = { q, hits };
    bump();
  };

  // Aufbau je Variante und Durchgang. Aufräumen: alle Abos und Timer beenden.
  useEffect(() => {
    lab.current = emptyLab();
    t0.current = null;
    const subject = new Subject<string>();
    input$.current = subject;
    if (variant === 'rxjs') {
      subs.current.push(
        subject
          .pipe(
            debounceTime(300),
            distinctUntilChanged(),
            switchMap((q) => {
              lab.current.values.push({ t: now(), q });
              bump();
              return q.trim() ? fakeFetch(q) : of<string[]>([]);
            }),
          )
          .subscribe((hits) => {
            const last = lab.current.values[lab.current.values.length - 1];
            show(last?.q ?? '', hits);
          }),
      );
    }
    if (autoPending.current) {
      autoPending.current = false;
      AUTO.forEach(({ at }, i) => {
        autoTimers.current.push(
          window.setTimeout(() => {
            onQueryRef.current(WORD.slice(0, i + 1));
            if (i === AUTO.length - 1) setTyping(false);
          }, at),
        );
      });
    }
    bump();
    return () => {
      autoTimers.current.forEach((h) => window.clearTimeout(h));
      autoTimers.current = [];
      subs.current.forEach((s) => s.unsubscribe());
      subs.current = [];
      subject.complete();
    };
    // fakeFetch/show/now lesen nur Refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, gen]);

  const onQuery = (v: string) => {
    valueRef.current = v;
    setValue(v);
    const L = lab.current;
    L.keys.push(now());
    if (variant === 'effect') {
      // Modell: Der Effect läuft nach jeder Änderung und startet einen Request. Nichts bricht ab.
      L.values.push({ t: now(), q: v });
      if (!v.trim()) {
        L.shown = null;
      } else {
        subs.current.push(fakeFetch(v).subscribe((hits) => show(v, hits)));
      }
      bump();
    } else {
      input$.current.next(v);
      bump();
    }
  };

  const restart = (v: Variant) => {
    valueRef.current = '';
    setValue('');
    setTyping(false);
    setVariant(v);
    setGen((g) => g + 1);
  };

  const autoType = () => {
    autoPending.current = true;
    restart(variant);
    setTyping(true);
  };
  const onQueryRef = useRef(onQuery);
  onQueryRef.current = onQuery;

  const L = lab.current;
  const nowT = t0.current === null ? 0 : performance.now() - t0.current;
  const lastT = Math.max(
    0,
    ...L.keys,
    ...L.values.map((m) => m.t),
    ...L.shows.map((m) => m.t),
    ...L.reqs.map((r) => r.end ?? nowT),
  );
  const total = Math.max(2500, lastT + 300);
  const pct = (t: number) => `${Math.min(100, (t / total) * 100)}%`;
  const cancelled = L.reqs.filter((r) => r.status === 'cancelled').length;
  const pending = L.reqs.filter((r) => r.status === 'pending').length;
  const rows = Math.max(1, ...L.reqs.map((r) => r.row + 1));
  const match = !L.shown ? (pending ? 'lädt …' : '–') : L.shown.q === value.trim() ? 'ja' : pending ? 'lädt …' : 'nein';

  let text: string;
  if (L.keys.length === 0) text = 'Tippe ins Feld oder lass „teekanne“ tippen.';
  else if (variant === 'effect')
    text =
      match === 'nein'
        ? `Anzeige „${L.shown?.q}“, Feld „${value}“: Eine ältere Antwort kam zuletzt an (Race Condition).`
        : 'Jede Taste ein Request, keiner wird abgebrochen.';
  else
    text = 'debounceTime wartet Ruhe ab, switchMap bricht alte Requests ab.';

  const summary = `Zeitleiste: ${L.keys.length} Tasten, ${L.values.length} Werte weitergegeben, ${L.reqs.length} Requests, davon ${cancelled} abgebrochen, ${L.shows.length} Anzeigen.`;

  return (
    <Mini>
      <Playground
        title="Brücken-Labor"
        task={<p>Lass je Variante „teekanne“ tippen.</p>}
        onReset={() => restart('effect')}
        controls={
            <Segmented
              label="Variante"
              value={variant}
              options={[
                { value: 'effect', label: 'A: effect' },
                { value: 'rxjs', label: 'B: RxJS' },
              ]}
              onChange={restart}
            />
        }
        preview={
          <div className="ngsr-lab">
            <div className="ngsr-search">
              <label htmlFor={`ngsr-q-${variant}`}>Suche</label>
              <input
                id={`ngsr-q-${variant}`}
                className="ngsr-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={value}
                onChange={(e) => onQuery(e.target.value)}
              />
              <button type="button" className="btn btn-ghost ngsr-btn" onClick={autoType}>
                {typing ? 'Tippt …' : 'Auto-Tippen'}
              </button>
            </div>
            <div className="ngsr-tl" role="img" aria-label={summary}>
              <div className="ngsr-lane">
                <span className="ngsr-lane-name">Taste</span>
                <span className="ngsr-track">
                  {L.keys.map((t, i) => (
                    <i key={i} className="ngsr-key" style={{ left: pct(t) }} />
                  ))}
                </span>
              </div>
              <div className="ngsr-lane">
                <span className="ngsr-lane-name">{variant === 'rxjs' ? 'Debounce' : 'Effect'}</span>
                <span className="ngsr-track">
                  {L.values.map((m, i) => (
                    <i key={i} className="ngsr-dot" style={{ left: pct(m.t) }} />
                  ))}
                </span>
              </div>
              <div className="ngsr-lane">
                <span className="ngsr-lane-name">Request</span>
                <span className="ngsr-track ngsr-track--reqs" style={{ height: `${rows * 5 + 6}px` }}>
                  {L.reqs.map((r) => (
                    <i
                      key={r.id}
                      className="ngsr-bar"
                      data-status={r.status}
                      style={{
                        left: pct(r.start),
                        width: `calc(${pct(Math.max(0, (r.end ?? nowT) - r.start))} + 3px)`,
                        top: `${3 + r.row * 5}px`,
                      }}
                    />
                  ))}
                </span>
              </div>
              <div className="ngsr-lane">
                <span className="ngsr-lane-name">Anzeige</span>
                <span className="ngsr-track">
                  {L.shows.map((m, i) => (
                    <i key={i} className="ngsr-show" data-stale={m.stale ? 'true' : undefined} style={{ left: pct(m.t) }} />
                  ))}
                </span>
              </div>
              <p className="ngsr-legend" aria-hidden="true">
                <span><i className="ngsr-sw" data-status="done" /> fertig</span>
                <span><i className="ngsr-sw" data-status="cancelled" /> abgebrochen</span>
                <span><i className="ngsr-sw" data-status="pending" /> läuft</span>
                <span><i className="ngsr-sw ngsr-sw--stale" /> veraltet</span>
              </p>
            </div>
            <p className="ngsr-results">
              {L.shown ? (
                <>
                  „{L.shown.q}“: {L.shown.hits.length ? L.shown.hits.join(', ') : 'keine Treffer'}
                </>
              ) : (
                'Anzeige: leer'
              )}
            </p>
          </div>
        }
        computed={[
          { label: 'Tasten', value: String(L.keys.length) },
          { label: 'Requests', value: String(L.reqs.length) },
          { label: 'abgebrochen', value: String(cancelled) },
          { label: 'Anzeige passt', value: match },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Modell: vereinfacht nachgebaut. Operatoren: echtes RxJS."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Signal oder Observable?                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'signal' | 'observable' | 'both';

const KIND_LABEL: Record<Kind, string> = { signal: 'Signal', observable: 'Observable', both: 'Beides' };

const CASES: { id: string; text: string; answer: Kind; why: string; code: string }[] = [
  {
    id: 'user',
    text: 'Der angemeldete Kunde im Shop-Header',
    answer: 'signal',
    why: 'Es gibt immer einen aktuellen Wert (oder null), und viele Stellen lesen ihn. Kommt er aus einem Observable, reicht toSignal() am Rand.',
    code: 'readonly user = this._user.asReadonly();',
  },
  {
    id: 'zoom',
    text: 'Jede Mausbewegung für den Bildzoom',
    answer: 'observable',
    why: 'Viele Ereignisse pro Sekunde, die du drosseln willst. Ein Signal hält nur den letzten Stand, Zwischenwerte gehen verloren.',
    code: "fromEvent<PointerEvent>(img, 'pointermove')\n  .pipe(sampleTime(16))",
  },
  {
    id: 'review',
    text: 'Bewertungsformular: „noch 120 Zeichen“',
    answer: 'signal',
    why: 'Ein Wert, abgeleitet aus dem aktuellen Text. computed() rechnet ihn. Mit Reactive Forms kommt der Text als valueChanges, dann einmal toSignal().',
    code: 'readonly left = computed(() => 500 - this.text().length);',
  },
  {
    id: 'stock',
    text: 'Live-Lagerbestand per WebSocket',
    answer: 'both',
    why: 'Der Strom (jede Nachricht, Neuverbinden mit retry) ist RxJS. Was das Template zeigt, ist Zustand: am Ende toSignal().',
    code: 'toSignal(webSocket<Msg>(URL).pipe(retry({ delay: 2000 }),\n  scan(merge, {})), { initialValue: {} })',
  },
  {
    id: 'category',
    text: 'Die ausgewählte Kategorie',
    answer: 'signal',
    why: 'Reiner UI-Zustand mit genau einem aktuellen Wert. Kein Ablauf über die Zeit.',
    code: "readonly category = signal<'tee' | 'zubehoer'>('tee');",
  },
  {
    id: 'search',
    text: 'Produktsuche, die nach 300 ms Pause lädt',
    answer: 'both',
    why: 'Der Ablauf (warten, alten Request abbrechen) ist RxJS. Das Ergebnis ist Zustand: am Ende toSignal(). Ohne RxJS: debounced() (experimentell) plus httpResource().',
    code: 'toSignal(toObservable(query).pipe(\n  debounceTime(300), switchMap(search)))',
  },
  {
    id: 'add',
    text: 'Klick auf „In den Warenkorb“ soll einen Toast zeigen',
    answer: 'observable',
    why: 'Ein Ereignis, bei dem jedes zählt, auch zweimal dasselbe Produkt. Ein Signal würde den zweiten gleichen Wert verschlucken. Output, Subject oder direkte Methode.',
    code: 'private readonly added = new Subject<string>();\nreadonly added$ = this.added.asObservable();',
  },
  {
    id: 'total',
    text: 'Gesamtpreis aus Warenkorb und Rabatt',
    answer: 'signal',
    why: 'Abgeleitet aus zwei aktuellen Werten. computed() rechnet nur bei Bedarf neu und sieht nie einen halben Zwischenstand.',
    code: 'readonly total = computed(() =>\n  sum(this.items()) * (1 - this.discount()));',
  },
];

export function SignalOderObservablePlayground() {
  const [index, setIndex] = useState(0);
  const [choices, setChoices] = useState<Record<string, Kind>>({});
  const c = CASES[index];
  const choice = choices[c.id];

  const pick = (k: Kind) => setChoices((prev) => ({ ...prev, [c.id]: k }));

  let text = 'Wähle Signal, Observable oder Beides.';
  if (choice) {
    text = (choice === c.answer ? 'Passt. ' : `Empfehlung: ${KIND_LABEL[c.answer]}. `) + c.why;
  }

  return (
    <Mini>
      <Playground
        title="Signal oder Observable?"
        task={<p>Was passt zu diesem Fall?</p>}
        onReset={() => {
          setIndex(0);
          setChoices({});
        }}
        controls={
          <div className="ngsr-row">
            <Select
              label={`Fall ${index + 1} von ${CASES.length}`}
              value={c.id}
              options={CASES.map((x, i) => ({ value: x.id, label: `${i + 1}. ${x.text}` }))}
              onChange={(id) => setIndex(CASES.findIndex((x) => x.id === id))}
            />
            <button type="button" className="btn btn-ghost ngsr-btn" onClick={() => setIndex((i) => (i + 1) % CASES.length)}>
              Nächster Fall
            </button>
          </div>
        }
        preview={
          <div className="ngsr-sort">
            <p className="ngsr-case">{c.text}</p>
            <div className="ngsr-choices" role="group" aria-label="Deine Wahl">
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className="btn btn-ghost ngsr-btn ngsr-choice"
                  aria-pressed={choice === k}
                  data-verdict={choice === k ? (k === c.answer ? 'ok' : 'other') : undefined}
                  onClick={() => pick(k)}
                >
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
            {choice && <Code>{c.code}</Code>}
          </div>
        }
        result={<p aria-live="polite">{text}</p>}
        note="Eigene Empfehlung nach dem Muster: Zustand → Signal, Ablauf über die Zeit → Observable."
      />
    </Mini>
  );
}
