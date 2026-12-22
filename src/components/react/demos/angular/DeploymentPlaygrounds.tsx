'use client';

import { useRef, useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-deployment.css';

/*
 * Zwei kleine Modelle für angular/deployment (Ausleih-App einer Stadtbibliothek).
 * Hier läuft kein Angular, kein Server und kein Service Worker. Es wird nichts registriert,
 * nichts geladen und nichts gespeichert: Alles ist ein Zustand im Speicher dieser Komponente.
 * Nachgebautes Verhalten, geprüft Dezember 2026:
 * - angular.dev „Deployment“: Der Server muss für Pfade ohne Datei die index.html liefern.
 * - nginx try_files: erst die Datei, sonst die letzte Angabe (URI oder =404).
 * - angular.dev „Service worker getting started“ und „devops“: Beim Öffnen oder Neuladen prüft der
 *   Service Worker ngsw.json. Eine neue Version wird im Hintergrund geladen und beim nächsten Laden
 *   ausgeliefert. Ein laufender Tab bleibt bei seiner Version. SwUpdate meldet VERSION_READY.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Deep Link oder 404?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Pfad = 'start' | 'deep' | 'main' | 'alt';
type Regel = 'keine' | 'alles' | 'seiten';

const PFAD_OPTIONS: { value: Pfad; label: string }[] = [
  { value: 'deep', label: '/medien/42' },
  { value: 'start', label: '/' },
  { value: 'main', label: '/main-7F3A.js' },
  { value: 'alt', label: 'alter Chunk' },
];

const REGEL_OPTIONS: { value: Regel; label: string }[] = [
  { value: 'keine', label: 'keine' },
  { value: 'alles', label: 'alles' },
  { value: 'seiten', label: 'nur Seiten' },
];

const REGEL_TEXT: Record<Regel, string> = {
  keine: 'Datei oder 404',
  alles: 'Datei, sonst index.html',
  seiten: 'Datei; Seite → index.html; Rest → 404',
};

const PFAD_URL: Record<Pfad, string> = {
  start: '/',
  deep: '/medien/42',
  main: '/main-7F3A.js',
  alt: '/chunk-AB12.js',
};

type Ton = 'good' | 'bad' | 'warn';

interface Ausgang {
  datei: string;
  antwort: string;
  browser: string;
  ton: Ton;
  msg: string;
}

function ausgang(pfad: Pfad, regel: Regel): Ausgang {
  if (pfad === 'start') {
    return {
      datei: 'ja (index.html)',
      antwort: '200 index.html',
      browser: 'App startet, Startseite',
      ton: 'good',
      msg: 'Für / liefert der Server die index.html als Startdatei. Darum fällt der Fehler beim Test der Startseite nicht auf.',
    };
  }
  if (pfad === 'main') {
    return {
      datei: 'ja',
      antwort: '200 JavaScript',
      browser: 'Bundle läuft',
      ton: 'good',
      msg: 'Die Datei gibt es. Jede Regel liefert sie direkt aus, der Fallback greift nicht.',
    };
  }
  if (pfad === 'deep') {
    if (regel === 'keine') {
      return {
        datei: 'nein',
        antwort: '404',
        browser: 'Fehlerseite des Servers',
        ton: 'bad',
        msg: 'Ohne Fallback antwortet der Server mit 404. Angular startet gar nicht, der Router kommt nie zum Zug.',
      };
    }
    return {
      datei: 'nein',
      antwort: '200 index.html',
      browser: 'Router zeigt Medium 42',
      ton: 'good',
      msg: 'Der Fallback liefert die index.html. Die App startet und der Router liest /medien/42 aus der URL.',
    };
  }
  // alter Chunk, nach einem Deploy gelöscht
  if (regel === 'alles') {
    return {
      datei: 'nein',
      antwort: '200 index.html',
      browser: 'HTML statt JS: Ladefehler',
      ton: 'warn',
      msg: 'Der Fallback schickt HTML statt JavaScript, mit Status 200. Der Browser lehnt es ab, die Ursache ist schwer zu sehen.',
    };
  }
  return {
    datei: 'nein',
    antwort: '404',
    browser: 'Lazy Route: Ladefehler',
    ton: 'bad',
    msg: 'Ehrliches 404 für eine fehlende Datei. Der Fehler ist eindeutig und lässt sich abfangen.',
  };
}

export function FallbackPlayground() {
  const [pfad, setPfad] = useState<Pfad>('deep');
  const [regel, setRegel] = useState<Regel>('keine');
  const a = ausgang(pfad, regel);

  return (
    <div className="ngdpl-mini">
      <Playground
        title="Deep Link oder 404?"
        task={<p>Wähle eine Anfrage und die Regel des Servers.</p>}
        onReset={() => {
          setPfad('deep');
          setRegel('keine');
        }}
        controls={
          <div className="ngdpl-ctl">
            <Select label="Anfrage" value={pfad} options={PFAD_OPTIONS} onChange={setPfad} />
            <Segmented label="Fallback" value={regel} options={REGEL_OPTIONS} onChange={setRegel} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdpl-stack">
            <p className="ngdpl-rule">
              <span className="ngdpl-tag">Server</span> {REGEL_TEXT[regel]}
            </p>
            <table className="ngdpl-map">
              <caption className="sr-only">Ablauf der Anfrage</caption>
              <thead>
                <tr>
                  <th scope="col">Schritt</th>
                  <th scope="col">Ergebnis</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">GET</th>
                  <td>
                    <code>{PFAD_URL[pfad]}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Datei da?</th>
                  <td>{a.datei}</td>
                </tr>
                <tr>
                  <th scope="row">Antwort</th>
                  <td>
                    <code>{a.antwort}</code>
                  </td>
                </tr>
              </tbody>
            </table>
            <p className="ngdpl-out" data-ton={a.ton}>
              {a.browser}
            </p>
          </div>
        }
        result={
          <p role="status" className="ngdpl-result">
            {a.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wann kommt v2 beim Nutzer an?                                                            */
/* ------------------------------------------------------------------------------------------ */

type Modus = 'ohne' | 'mit';
type Version = 'v1' | 'v2';

interface LogEntry {
  id: number;
  text: string;
  kind: 'info' | 'load' | 'ready';
}

interface SwState {
  server: Version;
  tab: Version;
  /** Version, die der Service Worker beim nächsten Laden ausliefert */
  swAktiv: Version;
  /** VERSION_READY wurde für diese Version gemeldet */
  bereit: Version | null;
}

const START: SwState = { server: 'v1', tab: 'v1', swAktiv: 'v1', bereit: null };

const START_MSG: Record<Modus, string> = {
  ohne: 'Tab und Server zeigen v1. Deploye v2 und lade dann neu.',
  mit: 'Der Service Worker hat v1 im Cache. Deploye v2 und lade dann neu.',
};

const MODUS_OPTIONS: { value: Modus; label: string }[] = [
  { value: 'ohne', label: 'ohne SW' },
  { value: 'mit', label: 'mit SW' },
];

export function SwUpdatePlayground() {
  const [modus, setModus] = useState<Modus>('mit');
  const [s, setS] = useState<SwState>(START);
  const [log, setLog] = useState<LogEntry[]>([{ id: 1, text: 'Tab geöffnet: v1', kind: 'info' }]);
  const [msg, setMsg] = useState(START_MSG.mit);
  const seq = useRef(1);

  const push = (entries: Omit<LogEntry, 'id'>[]) =>
    setLog((l) => [...l, ...entries.map((e) => ({ ...e, id: ++seq.current }))]);

  const reset = (m: Modus = modus) => {
    seq.current = 1;
    setS(START);
    setLog([{ id: 1, text: 'Tab geöffnet: v1', kind: 'info' }]);
    setMsg(START_MSG[m]);
  };

  const deploy = () => {
    if (s.server === 'v2') {
      setMsg('v2 liegt schon auf dem Server. Lade den Tab neu.');
      return;
    }
    setS({ ...s, server: 'v2' });
    push([{ text: 'Server: v2 deployt', kind: 'info' }]);
    setMsg('Der offene Tab läuft weiter mit v1. Erst ein neues Laden fragt wieder nach.');
  };

  const neuLaden = () => {
    if (modus === 'ohne') {
      setS({ ...s, tab: s.server });
      push([{ text: `Laden: index.html vom Server → ${s.server}`, kind: 'load' }]);
      setMsg(
        s.server === 'v2'
          ? 'Ohne Service Worker holt das Neuladen die neue index.html, also sofort v2.'
          : 'Nichts Neues auf dem Server: Der Tab zeigt weiter v1.',
      );
      return;
    }
    // mit Service Worker: ausliefern, was bereitliegt, dann ngsw.json prüfen
    const geladen: Version = s.bereit ?? s.swAktiv;
    const entries: Omit<LogEntry, 'id'>[] = [{ text: `Laden: aus SW-Cache → ${geladen}`, kind: 'load' }];
    let bereit: Version | null = null;
    if (s.server !== geladen) {
      bereit = s.server;
      entries.push({ text: `ngsw.json neu: ${s.server} geladen`, kind: 'info' });
      entries.push({ text: 'SwUpdate: VERSION_READY', kind: 'ready' });
    } else {
      entries.push({ text: 'ngsw.json: keine neue Version', kind: 'info' });
    }
    setS({ ...s, tab: geladen, swAktiv: geladen, bereit });
    push(entries);
    if (bereit) {
      setMsg('Der Tab zeigt noch v1 aus dem Cache. v2 liegt jetzt bereit: VERSION_READY, Zeit für einen Hinweis.');
    } else if (geladen === 'v2') {
      setMsg('Zweites Laden: Der Service Worker liefert v2 aus. Alle Dateien wechseln zusammen.');
    } else {
      setMsg('Der Service Worker liefert v1 aus dem Cache und findet nichts Neues.');
    }
  };

  return (
    <div className="ngdpl-mini">
      <Playground
        title="Wann kommt v2 an?"
        task={<p>Deploye v2 und lade den Tab neu, ein- oder zweimal.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngdpl-ctl">
            <Segmented
              label="Service Worker"
              value={modus}
              options={MODUS_OPTIONS}
              onChange={(m) => {
                setModus(m);
                reset(m);
              }}
            />
            <div className="ngdpl-ctl-row">
              <button type="button" className="btn btn-ghost ngdpl-btn" onClick={deploy}>
                v2 deployen
              </button>
              <button type="button" className="btn btn-ghost ngdpl-btn" onClick={neuLaden}>
                Neu laden
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdpl-stack">
            <p className="ngdpl-chips">
              <span className="ngdpl-chip">Server: {s.server}</span>
              <span className="ngdpl-chip" data-on={s.tab === 'v2' || undefined}>
                Tab: {s.tab}
              </span>
              {modus === 'mit' && (
                <span className="ngdpl-chip" data-ready={s.bereit ? true : undefined}>
                  bereit: {s.bereit ?? '–'}
                </span>
              )}
            </p>
            <ol className="ngdpl-log" aria-label="Protokoll, letzte drei Einträge">
              {log.slice(-3).map((e) => (
                <li key={e.id} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngdpl-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular und kein echter Service Worker.</>}
      />
    </div>
  );
}
