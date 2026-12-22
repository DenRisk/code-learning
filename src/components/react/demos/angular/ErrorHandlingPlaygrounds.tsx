'use client';

import { useRef, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-error-handling.css';

/*
 * Zwei kleine Modelle für angular/error-handling (Rechnungsseite eines Kundenportals).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026, Angular 22.3:
 * - angular.dev „Unhandled errors in Angular“: Angular fängt Fehler aus Code, den es selbst aufruft
 *   (Konstruktor, Hooks), async-Pipe; resource zeigt Fehler in status()/error();
 *   provideBrowserGlobalErrorListeners() leitet window 'error' und 'unhandledrejection' an den ErrorHandler.
 * - CHANGELOG v20: Fehler in Event-Listenern gehen an den ErrorHandler.
 * - angular.dev „Error boundaries with @boundary“ (Developer Preview) und Quelltext boundary.ts 22.3.x:
 *   gefangener Fehler → @error-Block; Angular ruft onViewError() des Handlers, falls vorhanden, sonst handleError();
 *   $reset() rendert den Inhalt neu.
 * Modell für eine zonenlose App (Standard seit v21).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wohin geht der Fehler?                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Quelle = 'hook' | 'klick' | 'subscribe' | 'promise' | 'resource' | 'catch';

interface Weg {
  code: string;
  schritte: (listener: boolean) => [string, string, string];
  handler: (listener: boolean) => boolean;
  msg: (listener: boolean) => string;
}

const WEGE: Record<Quelle, Weg> = {
  hook: {
    code: "ngOnInit() { zeichneChart([]); } // wirft",
    schritte: () => ['Angular ruft ngOnInit', 'Angular fängt', 'handleError()'],
    handler: () => true,
    msg: () => 'Angular hat den Hook aufgerufen und fängt den Fehler. Die Listener spielen hier keine Rolle.',
  },
  klick: {
    code: '(click)="pdfLaden()" // pdfLaden wirft',
    schritte: () => ['Angular ruft den Listener', 'Rest von pdfLaden fällt aus', 'handleError()'],
    handler: () => true,
    msg: () => 'Angular fängt am Listener und meldet. Der Rest deines Handlers läuft nicht mehr.',
  },
  subscribe: {
    code: 'api.pdf(id).subscribe(next) // 500',
    schritte: (l) => ['RxJS wirft asynchron', "window: 'error'", l ? 'handleError()' : 'nur Browser-Konsole'],
    handler: (l) => l,
    msg: (l) =>
      l
        ? 'Die globalen Listener leiten das error-Event weiter. Das Team erfährt es, der Nutzer nicht.'
        : 'Ohne Listener sieht der ErrorHandler nichts. Nur die Browser-Konsole zeigt den Fehler.',
  },
  promise: {
    code: 'ladePdf(id); // async, ohne catch',
    schritte: (l) => ['Promise abgelehnt', "window: 'unhandledrejection'", l ? 'handleError()' : 'nur Browser-Konsole'],
    handler: (l) => l,
    msg: (l) =>
      l
        ? 'Die Listener leiten die Ablehnung weiter. Gemeldet, aber nicht behandelt.'
        : 'Ohne Listener erfährt der ErrorHandler nichts von der Ablehnung.',
  },
  resource: {
    code: "httpResource(() => '/api/rechnungen') // 500",
    schritte: () => ['Ressource fängt', "status(): 'error'", 'error() im Template'],
    handler: () => false,
    msg: () => 'Der Fehler steht im Zustand. Die Komponente zeigt ihn, der ErrorHandler bekommt nichts.',
  },
  catch: {
    code: 'liste$.pipe(catchError(() => of([])))',
    schritte: () => ['catchError fängt', 'Ersatzwert []', 'kein Fehler mehr'],
    handler: () => false,
    msg: () => 'Am Aufrufort behandelt. Soll er gemeldet werden, tu es im catchError selbst.',
  },
};

const QUELLEN: { value: Quelle; label: string }[] = [
  { value: 'hook', label: 'ngOnInit' },
  { value: 'klick', label: '(click)' },
  { value: 'subscribe', label: 'subscribe()' },
  { value: 'promise', label: 'Promise' },
  { value: 'resource', label: 'httpResource' },
  { value: 'catch', label: 'catchError' },
];

export function FehlerWegPlayground() {
  const [quelle, setQuelle] = useState<Quelle>('subscribe');
  const [listener, setListener] = useState(true);
  const w = WEGE[quelle];
  const schritte = w.schritte(listener);
  const handler = w.handler(listener);

  return (
    <div className="ngeh-mini">
      <Playground
        title="Wohin geht der Fehler?"
        task={<p>Wähle eine Quelle und schalte die globalen Listener aus.</p>}
        onReset={() => {
          setQuelle('subscribe');
          setListener(true);
        }}
        controls={
          <div className="ngeh-ctl">
            <Select label="Quelle" value={quelle} options={QUELLEN} onChange={setQuelle} />
            <Toggle label="Listener" hint="globale, an window" checked={listener} onChange={setListener} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngeh-stack">
            <pre className="ngeh-code">
              <code>{w.code}</code>
            </pre>
            <ol className="ngeh-path" aria-label="Weg des Fehlers">
              {schritte.map((s, i) => (
                <li key={i} data-end={i === 2 ? (handler ? 'handler' : 'other') : undefined}>
                  {s}
                </li>
              ))}
            </ol>
            <p className="ngeh-chips">
              <span className="ngeh-chip" data-on={handler || undefined}>
                ErrorHandler: {handler ? 'ja' : 'nein'}
              </span>
            </p>
          </div>
        }
        result={
          <p role="status" className="ngeh-result">
            {w.msg(listener)}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Zonenlose App (Standard seit v21).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ein Widget fällt aus                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Daten = 'voll' | 'leer';

const DATEN_OPTIONS: { value: Daten; label: string }[] = [
  { value: 'voll', label: 'gefüllt' },
  { value: 'leer', label: 'leer' },
];

const BALKEN = [40, 65, 52, 80, 58];

interface LogEntry {
  id: number;
  text: string;
}

export function BoundaryPlayground() {
  const [daten, setDaten] = useState<Daten>('voll');
  const [boundary, setBoundary] = useState(true);
  const [kaputt, setKaputt] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [msg, setMsg] = useState('Das Diagramm rendert. Stell die Daten auf „leer“.');
  const seq = useRef(0);

  const push = (text: string) => {
    const id = ++seq.current;
    setLog((l) => [...l, { id, text }].slice(-3));
  };

  const meldung = (mitBoundary: boolean) => (mitBoundary ? 'onViewError(Error)' : 'handleError(Error)');

  const neueDaten = (d: Daten) => {
    setDaten(d);
    if (kaputt) {
      if (boundary) {
        push(d === 'voll' ? 'Daten neu, @error bleibt' : 'Daten leer, @error bleibt');
        setMsg('Der @error-Block bleibt, bis du $reset() klickst. Erst dann rendert Angular den Inhalt neu.');
      } else {
        setMsg('Ohne Boundary gibt es keinen Ersatz und kein $reset(). Der Zustand bleibt unklar.');
      }
      return;
    }
    if (d === 'leer') {
      setKaputt(true);
      push('zeichneChart([]) wirft');
      push(meldung(boundary));
      setMsg(
        boundary
          ? 'Gefangen: Angular zeigt den @error-Block und ruft onViewError(). Die Liste läuft weiter.'
          : 'Kein @boundary: Angular meldet an handleError(). Wie die Seite danach aussieht, ist nicht festgelegt.',
      );
    } else {
      setMsg('Das Diagramm rendert.');
    }
  };

  const reset$ = () => {
    if (daten === 'leer') {
      push('$reset(): wirft wieder');
      push(meldung(true));
      setMsg('$reset() rendert neu, aber die Daten sind noch leer. Der Fehler kommt wieder.');
    } else {
      setKaputt(false);
      push('$reset(): Diagramm rendert');
      setMsg('$reset() hat den Inhalt neu gerendert, diesmal mit Daten. Der Ersatz ist weg.');
    }
  };

  const allesZurueck = (b: boolean) => {
    setBoundary(b);
    setDaten('voll');
    setKaputt(false);
    setLog([]);
    setMsg(b ? 'Das Diagramm rendert. Stell die Daten auf „leer“.' : 'Jetzt ohne @boundary. Stell die Daten auf „leer“.');
  };

  return (
    <div className="ngeh-mini">
      <Playground
        title="Ein Widget fällt aus"
        task={<p>Leere Daten lassen das Diagramm werfen. Vergleiche mit und ohne Boundary.</p>}
        onReset={() => allesZurueck(true)}
        controls={
          <div className="ngeh-ctl">
            <Segmented label="Daten" value={daten} options={DATEN_OPTIONS} onChange={neueDaten} />
            <Toggle label="@boundary" checked={boundary} onChange={allesZurueck} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngeh-stack">
            <div className="ngeh-page" data-unklar={(kaputt && !boundary) || undefined}>
              <div className="ngeh-widget" data-state={kaputt ? (boundary ? 'error' : 'unklar') : 'ok'}>
                {!kaputt && (
                  <div className="ngeh-bars" role="img" aria-label="Balkendiagramm mit fünf Monaten Verbrauch">
                    {BALKEN.map((h, i) => (
                      <span key={i} style={{ height: `${h}%` }} />
                    ))}
                  </div>
                )}
                {kaputt && boundary && (
                  <div className="ngeh-fallback">
                    <p>@error: Diagramm nicht verfügbar.</p>
                    <button type="button" className="btn btn-ghost ngeh-btn" onClick={reset$}>
                      $reset()
                    </button>
                  </div>
                )}
                {kaputt && !boundary && <p className="ngeh-unklar">? Zustand nicht festgelegt</p>}
              </div>
              <ul className="ngeh-list" aria-label="Rechnungsliste">
                <li>Rechnung Mai · 84 €</li>
                <li>Rechnung April · 91 €</li>
              </ul>
            </div>
            {log.length > 0 && (
              <ol className="ngeh-log" aria-label="Protokoll, letzte drei Einträge">
                {log.map((e) => (
                  <li key={e.id}>{e.text}</li>
                ))}
              </ol>
            )}
          </div>
        }
        result={
          <p role="status" className="ngeh-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. @boundary ist Developer Preview (v22.2).</>}
      />
    </div>
  );
}
