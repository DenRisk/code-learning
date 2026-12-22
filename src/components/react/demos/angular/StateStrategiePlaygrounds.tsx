'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-state-strategie.css';

/*
 * Zwei kleine Modelle für angular/state-strategie (Support-Tool mit Tickets).
 * Hier läuft kein Angular und kein Netzwerk. Nachgebaut ist nur das dokumentierte Verhalten
 * einer beschreibbaren Ressource (angular.dev/api/core/WritableResource, geprüft Dezember 2026,
 * Angular 22.3): update() setzt den Wert sofort und den Status auf 'local', reload() lädt neu
 * (Status 'reloading', der alte Wert bleibt sichtbar). Der "Server" ist ein Timer mit fester Antwort.
 */

type Status = 'offen' | 'erledigt';
type ResStatus = 'resolved' | 'local' | 'reloading';

interface Ticket {
  id: number;
  title: string;
  status: Status;
}

/* Erfundene Tickets, nur für die Anzeige */
const START: Ticket[] = [
  { id: 101, title: 'Login geht nicht', status: 'offen' },
  { id: 102, title: 'Rechnung fehlt', status: 'offen' },
  { id: 103, title: 'Export langsam', status: 'offen' },
];

const openOf = (list: Ticket[]) => list.filter((t) => t.status === 'offen').length;
const setStatus = (list: Ticket[], id: number, status: Status) =>
  list.map((t) => (t.id === id ? { ...t, status } : t));

/** Timer, die beim Zurücksetzen und beim Verlassen der Seite gestoppt werden */
function useTimers() {
  const ids = useRef<number[]>([]);
  const clear = () => {
    ids.current.forEach((i) => window.clearTimeout(i));
    ids.current = [];
  };
  useEffect(() => clear, []);
  const later = (ms: number, fn: () => void) => {
    ids.current.push(window.setTimeout(fn, ms));
  };
  return { later, clear };
}

function Rows({ tickets, label, pending, diff }: { tickets: Ticket[]; label: string; pending?: number | null; diff?: Ticket[] }) {
  return (
    <ul className="ngstr-list" aria-label={label}>
      {tickets.map((t) => {
        const wrong = diff ? diff.find((d) => d.id === t.id)?.status !== t.status : false;
        return (
          <li key={t.id} data-status={t.status} data-wrong={wrong || undefined}>
            <span className="ngstr-id">#{t.id}</span>
            <span className="ngstr-title">{t.title}</span>
            <span className="ngstr-chip">{pending === t.id ? 'speichert …' : t.status}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Log({ lines }: { lines: string[] }) {
  return (
    <ol className="ngstr-log" aria-label="Ablauf">
      {lines.length === 0 ? <li className="ngstr-empty">noch nichts passiert</li> : lines.map((l, i) => <li key={i}>{l}</li>)}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Warten oder optimistisch                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'warten' | 'opt';

const O_START = 'Schließ ein Ticket. Achte darauf, wann sich die Zahl im Header ändert.';

export function OptimistischPlayground() {
  const { later, clear } = useTimers();
  const [mode, setMode] = useState<Mode>('warten');
  const [fail, setFail] = useState(false);
  const [shown, setShown] = useState<Ticket[]>(START);
  const [server, setServer] = useState<Ticket[]>(START);
  const [res, setRes] = useState<ResStatus>('resolved');
  const [pending, setPending] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [msg, setMsg] = useState(O_START);

  const add = (line: string) => setLog((l) => [...l, line].slice(-4));

  const reset = (m: Mode = mode, f: boolean = fail) => {
    clear();
    setMode(m);
    setFail(f);
    setShown(START);
    setServer(START);
    setRes('resolved');
    setPending(null);
    setLog([]);
    setMsg(O_START);
  };

  const close = () => {
    const hit = shown.find((t) => t.status === 'offen');
    if (!hit) {
      setMsg('Alle Tickets sind erledigt. Setz das Modell zurück.');
      return;
    }
    const id = hit.id;
    setPending(id);
    if (mode === 'opt') {
      setShown((l) => setStatus(l, id, 'erledigt'));
      setRes('local');
      add(`update(): #${id} erledigt`);
      setMsg(`#${id} ist sofort erledigt. Der PATCH läuft noch im Hintergrund.`);
    } else {
      setMsg(`#${id}: Der PATCH läuft. Die Anzeige wartet auf den Server.`);
    }
    add(`PATCH #${id} gesendet`);
    later(1200, () => {
      if (fail) {
        add(`PATCH #${id}: Fehler 500`);
        setPending(null);
        if (mode === 'opt') {
          setShown((l) => setStatus(l, id, 'offen'));
          add(`Rollback: #${id} wieder offen`);
          setMsg(`Fehler: #${id} springt zurück auf offen. Die App muss das deutlich melden.`);
        } else {
          setMsg(`Fehler: Nichts hat sich geändert. Nach über einer Sekunde Warten kommt nur die Meldung.`);
        }
        return;
      }
      setServer((l) => setStatus(l, id, 'erledigt'));
      setPending(null);
      if (mode === 'opt') {
        add(`PATCH #${id} ok, Anzeige stimmt`);
        setMsg(`Der Server bestätigt. Die Anzeige stimmte schon, es gibt nichts zu tun.`);
        return;
      }
      add('PATCH ok → reload()');
      setRes('reloading');
      later(600, () => {
        setShown((l) => setStatus(l, id, 'erledigt'));
        setRes('resolved');
        add(`reload() fertig: #${id} erledigt`);
        setMsg(`Erst jetzt zeigt die Liste #${id} als erledigt: nach PATCH und reload().`);
      });
    });
  };

  return (
    <div className="ngstr-mini">
      <Playground
        title="Warten oder optimistisch?"
        task={<p>Ein Klick schließt das nächste offene Ticket. Der Server antwortet nach 1,2 s.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngstr-ctl">
            <Segmented
              label="Strategie"
              value={mode}
              options={[
                { value: 'warten', label: 'Warten' },
                { value: 'opt', label: 'Optimistisch' },
              ]}
              onChange={(v) => reset(v, fail)}
            />
            <div className="ngstr-row">
              <Toggle label="Fehler 500" checked={fail} onChange={(c) => reset(mode, c)} />
              <button type="button" className="btn btn-ghost ngstr-btn" onClick={close} disabled={pending !== null || res === 'reloading'}>
                Schließen
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngstr-stack">
            <p className="ngstr-head">
              <strong>Header</strong>
              <span className="ngstr-badge">{openOf(shown)} offen</span>
              <code>status(): {res}</code>
            </p>
            <Rows tickets={shown} label="Tickets in der Anzeige" pending={mode === 'warten' ? pending : null} />
            <p className="ngstr-server">Server: {openOf(server)} offen</p>
            <Log lines={log} />
          </div>
        }
        result={
          <p role="status" className="ngstr-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Rollback: ganze Liste oder nur das Ticket                                                */
/* ------------------------------------------------------------------------------------------ */

type Rollback = 'liste' | 'ticket';

const CODE: Record<Rollback, string> = {
  liste: `const before = this.res.value();
// … Fehler:
this.res.set(before);`,
  ticket: `// … Fehler:
this.setStatus(id, 'offen');`,
};

const R_START = 'Abspielen: #101 und #102 werden schnell nacheinander geschlossen. Nur #101 scheitert.';

export function RollbackPlayground() {
  const { later, clear } = useTimers();
  const [mode, setMode] = useState<Rollback>('liste');
  const [shown, setShown] = useState<Ticket[]>(START);
  const [server, setServer] = useState<Ticket[]>(START);
  const [log, setLog] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [msg, setMsg] = useState(R_START);

  const add = (line: string) => setLog((l) => [...l, line].slice(-4));

  const reset = (m: Rollback = mode) => {
    clear();
    setMode(m);
    setShown(START);
    setServer(START);
    setLog([]);
    setRunning(false);
    setMsg(R_START);
  };

  const play = () => {
    reset(mode);
    setRunning(true);
    /* Schnappschuss vor dem ersten Klick: so, wie der falsche Code ihn nimmt */
    const before101 = START;
    setShown((l) => setStatus(l, 101, 'erledigt'));
    add('update(): #101 erledigt');
    later(400, () => {
      setShown((l) => setStatus(l, 102, 'erledigt'));
      add('update(): #102 erledigt');
    });
    later(1100, () => {
      setServer((l) => setStatus(l, 102, 'erledigt'));
      add('PATCH #102 ok');
    });
    later(1800, () => {
      if (mode === 'liste') {
        setShown(before101);
        add('PATCH #101 Fehler → set(before)');
        setMsg('#102 ist wieder offen, auf dem Server aber erledigt. Der Rollback hat eine gelungene Änderung gelöscht.');
      } else {
        setShown((l) => setStatus(l, 101, 'offen'));
        add('PATCH #101 Fehler → nur #101 zurück');
        setMsg('Nur #101 ist zurück. Anzeige und Server stimmen überein.');
      }
      setRunning(false);
    });
  };

  const differs = shown.some((t, i) => t.status !== server[i].status);

  return (
    <div className="ngstr-mini">
      <Playground
        title="Rollback: was wird zurückgesetzt?"
        task={<p>Zwei optimistische Änderungen laufen gleichzeitig.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngstr-ctl">
            <Segmented
              label="Rollback"
              value={mode}
              options={[
                { value: 'liste', label: 'Liste davor' },
                { value: 'ticket', label: 'Nur Ticket' },
              ]}
              onChange={(v) => reset(v)}
            />
            <button type="button" className="btn btn-ghost ngstr-btn" onClick={play} disabled={running}>
              Abspielen
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngstr-stack">
            <pre className="ngstr-code">
              <code>{CODE[mode]}</code>
            </pre>
            <div className="ngstr-two">
              <div>
                <p className="ngstr-cap">Anzeige</p>
                <Rows tickets={shown} label="Tickets in der Anzeige" diff={running ? undefined : server} />
              </div>
              <div>
                <p className="ngstr-cap">Server</p>
                <Rows tickets={server} label="Tickets auf dem Server" />
              </div>
            </div>
            <Log lines={log} />
          </div>
        }
        result={
          <p role="status" className="ngstr-result" data-bad={(!running && differs) || undefined}>
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
