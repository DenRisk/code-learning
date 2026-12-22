'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-interceptors.css';

/*
 * Zwei kleine Modelle für angular/interceptors (Helpdesk-App mit Ticketliste).
 * Hier läuft kein Angular und kein echter Request.
 * Nachgebautes Verhalten, geprüft Dezember 2026 (angular.dev/guide/http/interceptors, Angular 22.3):
 * - Interceptors bilden eine Kette in der Reihenfolge von withInterceptors([...]). Der erste sieht den
 *   Request zuerst. Die Antwort läuft über die Observables in umgekehrter Reihenfolge zurück.
 * - Requests sind unveränderlich, auth reicht einen Klon mit Header weiter.
 * - HttpContextToken mit Standardwert, finalize läuft bei Erfolg, Fehler und Abmelden.
 */

interface LogEntry {
  text: string;
  kind: 'ok' | 'bad' | 'neutral';
}

function Log({ entries, label }: { entries: LogEntry[]; label: string }) {
  return (
    <ol className="ngic-log" aria-label={label}>
      {entries.map((e, i) => (
        <li key={i} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Reihenfolge der Kette                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Reihenfolge = 'log-auth' | 'auth-log';

const REIHENFOLGE_OPTIONS: { value: Reihenfolge; label: string }[] = [
  { value: 'log-auth', label: 'log, auth' },
  { value: 'auth-log', label: 'auth, log' },
];

const KETTE: Record<Reihenfolge, { namen: [string, string]; log: LogEntry[]; msg: string }> = {
  'log-auth': {
    namen: ['log', 'auth'],
    log: [
      { text: '→ log: GET /api/tickets, ohne Token', kind: 'bad' },
      { text: '→ auth: Klon mit Authorization', kind: 'neutral' },
      { text: 'Backend: 200 OK', kind: 'ok' },
      { text: '← auth: reicht Antwort weiter', kind: 'neutral' },
      { text: '← log: 200 OK', kind: 'neutral' },
    ],
    msg: 'log steht vorn: Er sieht den Request, bevor auth den Header setzt. Die Antwort sieht er zuletzt.',
  },
  'auth-log': {
    namen: ['auth', 'log'],
    log: [
      { text: '→ auth: Klon mit Authorization', kind: 'neutral' },
      { text: '→ log: GET /api/tickets, mit Token', kind: 'ok' },
      { text: 'Backend: 200 OK', kind: 'ok' },
      { text: '← log: 200 OK', kind: 'neutral' },
      { text: '← auth: reicht Antwort weiter', kind: 'neutral' },
    ],
    msg: 'Jetzt sieht log den Klon mit Header. Wer im Array zuerst steht, sieht den Request zuerst und die Antwort zuletzt.',
  },
};

export function KettePlayground() {
  const [r, setR] = useState<Reihenfolge>('log-auth');
  const k = KETTE[r];

  return (
    <div className="ngic-mini">
      <Playground
        title="Wer sieht den Request zuerst?"
        task={<p>Die Ticketliste lädt. Tausche die Reihenfolge im Array.</p>}
        onReset={() => setR('log-auth')}
        controls={<Segmented label="Reihenfolge" value={r} options={REIHENFOLGE_OPTIONS} onChange={setR} />}
        previewLabel="Modell"
        preview={
          <div className="ngic-stack">
            <pre className="ngic-code" aria-label="Konfiguration im Modell">
              <code>{`withInterceptors([\n  ${k.namen[0]}Interceptor,\n  ${k.namen[1]}Interceptor,\n])`}</code>
            </pre>
            <p className="ngic-chain" aria-label={`Kette: App, ${k.namen[0]}, ${k.namen[1]}, Backend`}>
              <span>App</span>
              <span aria-hidden="true">→</span>
              <span className="ngic-chip">1 {k.namen[0]}</span>
              <span aria-hidden="true">→</span>
              <span className="ngic-chip">2 {k.namen[1]}</span>
              <span aria-hidden="true">→</span>
              <span>Backend</span>
            </p>
            <Log entries={k.log} label="Weg von Request und Antwort" />
          </div>
        }
        result={
          <p role="status" className="ngic-result">
            {k.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ladebalken mit Zähler und HttpContext                                                    */
/* ------------------------------------------------------------------------------------------ */

type Art = 'liste' | 'polling';

const ART_OPTIONS: { value: Art; label: string }[] = [
  { value: 'liste', label: 'Ticketliste' },
  { value: 'polling', label: 'Polling' },
];

const CODE: Record<Art, string> = {
  liste: "http.get('/api/tickets')\n// LADEBALKEN: Standardwert true",
  polling: "http.get('/api/tickets/neu', {\n  context: new HttpContext()\n    .set(LADEBALKEN, false),\n})",
};

const MAX_AKTIV = 3;
const DAUER_MS = 1500;

export function LadebalkenPlayground() {
  const [art, setArt] = useState<Art>('liste');
  const [fehler, setFehler] = useState(false);
  const [aktiv, setAktiv] = useState(0);
  const [laufend, setLaufend] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [msg, setMsg] = useState('Noch kein Request. Wähle eine Art und klicke auf „Senden“.');
  const timers = useRef<number[]>([]);
  const nr = useRef(0);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const add = (e: LogEntry) => setLog((l) => [...l, e].slice(-5));

  const senden = () => {
    nr.current += 1;
    const n = nr.current;
    const zaehlt = art === 'liste';
    const mitFehler = fehler;
    setLaufend((x) => x + 1);
    if (zaehlt) {
      setAktiv((a) => a + 1);
      add({ text: `#${n} → lade: Zähler +1`, kind: 'neutral' });
      setMsg('Der Interceptor zählt hoch, der Ladebalken erscheint.');
    } else {
      add({ text: `#${n} → lade: LADEBALKEN false, übersprungen`, kind: 'neutral' });
      setMsg('Polling: Das Token sagt false, der Interceptor reicht nur weiter. Kein Ladebalken.');
    }
    const id = window.setTimeout(() => {
      timers.current = timers.current.filter((x) => x !== id);
      setLaufend((x) => x - 1);
      const antwort = mitFehler ? '500' : '200';
      if (zaehlt) {
        setAktiv((a) => a - 1);
        add({ text: `#${n} ← ${antwort}, finalize: Zähler −1`, kind: mitFehler ? 'bad' : 'ok' });
        setMsg(
          mitFehler
            ? 'Fehler 500: finalize läuft trotzdem, der Zähler sinkt. Der Fehler geht weiter an den Aufrufer.'
            : 'Antwort da: finalize zählt herunter. Bei 0 verschwindet der Ladebalken.',
        );
      } else {
        add({ text: `#${n} ← ${antwort} (Polling)`, kind: mitFehler ? 'bad' : 'ok' });
        setMsg('Polling fertig. Der Zähler war nie beteiligt.');
      }
    }, DAUER_MS);
    timers.current.push(id);
  };

  const reset = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    nr.current = 0;
    setArt('liste');
    setFehler(false);
    setAktiv(0);
    setLaufend(0);
    setLog([]);
    setMsg('Noch kein Request. Wähle eine Art und klicke auf „Senden“.');
  };

  return (
    <div className="ngic-mini">
      <Playground
        title="Ladebalken für alle Requests"
        task={<p>Sende Requests, auch mehrere schnell hintereinander.</p>}
        onReset={reset}
        controls={
          <div className="ngic-ctl">
            <Segmented label="Request" value={art} options={ART_OPTIONS} onChange={setArt} />
            <div className="ngic-ctlrow">
              <Toggle label="Fehler 500" checked={fehler} onChange={setFehler} />
              <button type="button" className="btn btn-ghost ngic-btn" onClick={senden} disabled={laufend >= MAX_AKTIV}>
                Senden
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngic-stack">
            <pre className="ngic-code" aria-label="Aufruf im Service">
              <code>{CODE[art]}</code>
            </pre>
            <div className="ngic-barrow">
              <div className="ngic-bar" data-on={aktiv > 0 || undefined} aria-hidden="true" />
              <p className="ngic-count">
                Zähler: <strong>{aktiv}</strong>, Ladebalken: <strong>{aktiv > 0 ? 'sichtbar' : 'aus'}</strong>
              </p>
            </div>
            {log.length > 0 ? <Log entries={log} label="Protokoll, letzte fünf Einträge" /> : null}
          </div>
        }
        result={
          <p role="status" className="ngic-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Jeder Request dauert 1,5 s.</>}
      />
    </div>
  );
}
