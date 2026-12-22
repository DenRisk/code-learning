'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-auth.css';

/*
 * Zwei kleine Modelle für angular/auth (Kundenportal der Stadtwerke).
 * Hier läuft kein Angular, es gibt keine echten Cookies, keinen Speicher und kein Netzwerk.
 * Alles ist im Arbeitsspeicher nachgebaut.
 * Nachgebautes Verhalten, geprüft Dezember 2026 (Quelltext xsrf.ts 22.3.x, angular.dev Best Practices „Security“):
 * - Der XSRF-Interceptor überspringt GET und HEAD und Requests an eine andere Origin.
 * - Sonst liest er das Cookie XSRF-TOKEN und setzt den Header X-XSRF-TOKEN, aber nur, wenn es ein Token gibt.
 * - Der Server vergleicht Header und Cookie und lehnt ab, wenn eins fehlt (Antwortcode im Modell: 403).
 * Refresh-Modell: gängiges Muster, keine Angular-API. Server im Modell rotiert Refresh-Tokens,
 * darum gilt bei parallelen Refreshs nur der erste.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wann setzt HttpClient den XSRF-Header?                                                   */
/* ------------------------------------------------------------------------------------------ */

type Methode = 'GET' | 'POST' | 'DELETE';

const METHODEN: { value: Methode; label: string }[] = [
  { value: 'GET', label: 'GET' },
  { value: 'POST', label: 'POST' },
  { value: 'DELETE', label: 'DELETE' },
];

const TOKEN = 'k9f2';

export function XsrfPlayground() {
  const [methode, setMethode] = useState<Methode>('POST');
  const [fremd, setFremd] = useState(false);
  const [cookie, setCookie] = useState(true);

  const pfad = methode === 'DELETE' ? '/zaehlerstaende/7' : '/zaehlerstaende';
  const url = fremd ? `https://partner.example${pfad}` : `/api${pfad}`;
  const lesend = methode === 'GET';
  const header = !lesend && !fremd && cookie;

  let cookieZeile: string;
  if (fremd) cookieZeile = 'Cookie: (keins, andere Origin)';
  else cookieZeile = cookie ? `Cookie: session=…; XSRF-TOKEN=${TOKEN}` : 'Cookie: session=…';

  let verdict: { text: string; kind: 'ok' | 'bad' | 'neutral' };
  let msg: string;
  if (lesend) {
    verdict = fremd ? { text: 'Partner-API antwortet', kind: 'neutral' } : { text: '200 OK, keine Prüfung', kind: 'ok' };
    msg = 'GET und HEAD ändern nichts. Dort hängt HttpClient keinen XSRF-Header an.';
  } else if (fremd) {
    verdict = { text: 'Partner-API: kein Header', kind: 'neutral' };
    msg = 'Andere Origin: kein Header. So geht dein Token nie an einen fremden Server.';
  } else if (!cookie) {
    verdict = { text: '403: Header fehlt', kind: 'bad' };
    msg = 'Ohne Cookie setzt HttpClient keinen Header. Der Server muss das Cookie vorher setzen.';
  } else {
    verdict = { text: methode === 'POST' ? '201: Header = Cookie' : '204: Header = Cookie', kind: 'ok' };
    msg = 'Eigene Origin, ändernde Methode, Cookie da: HttpClient kopiert den Wert in den Header.';
  }

  const reset = () => {
    setMethode('POST');
    setFremd(false);
    setCookie(true);
  };

  return (
    <div className="ngau-mini">
      <Playground
        title="Kommt der Header mit?"
        task={<p>Ändere Methode, Ziel und Cookie. Wann setzt HttpClient den Header?</p>}
        onReset={reset}
        controls={
          <div className="ngau-ctl">
            <Segmented label="Methode" value={methode} options={METHODEN} onChange={setMethode} />
            <div className="ngau-ctl-row">
              <Toggle label="fremde API" checked={fremd} onChange={setFremd} />
              <Toggle label="XSRF-Cookie" checked={cookie} onChange={setCookie} />
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngau-stack">
            <pre className="ngau-req" aria-label="Request, wie er rausgeht">
              <code>
                {`${methode} ${url}\n${cookieZeile}\n`}
                {header ? (
                  <mark>{`X-XSRF-TOKEN: ${TOKEN}`}</mark>
                ) : (
                  <span className="ngau-miss">X-XSRF-TOKEN</span>
                )}
              </code>
            </pre>
            <p className="ngau-verdict" data-kind={verdict.kind}>
              {fremd ? verdict.text : `Server: ${verdict.text}`}
            </p>
          </div>
        }
        result={
          <p role="status" className="ngau-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Keine echten Cookies, kein Netzwerk.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ein Refresh für alle                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Modus = 'einzeln' | 'geteilt';

const MODI: { value: Modus; label: string }[] = [
  { value: 'einzeln', label: 'je Request' },
  { value: 'geteilt', label: 'geteilt' },
];

interface Zeile {
  text: string;
  kind: 'send' | 'ok' | 'bad';
}

interface Ablauf {
  log: Zeile[];
  refreshs: number;
  angemeldet: boolean;
  msg: string;
}

function ablauf(modus: Modus, sitzungWeg: boolean): Ablauf {
  const start: Zeile = { text: '3 GETs → 401, Token abgelaufen', kind: 'send' };
  if (modus === 'geteilt') {
    const refresh: Zeile = { text: '1× POST /api/auth/refresh', kind: 'send' };
    if (sitzungWeg) {
      return {
        log: [
          start,
          refresh,
          { text: 'Refresh: 401, Sitzung vorbei', kind: 'bad' },
          { text: 'abmelden() einmal, /login', kind: 'bad' },
          { text: '3 GETs: Fehler an Aufrufer', kind: 'bad' },
        ],
        refreshs: 1,
        angemeldet: false,
        msg: 'Der Refresh scheitert: einmal abmelden, und alle drei Requests enden mit dem Fehler.',
      };
    }
    return {
      log: [
        start,
        refresh,
        { text: 'neuer Token, alle 3 warten', kind: 'ok' },
        { text: '3 GETs wiederholt → 200', kind: 'ok' },
      ],
      refreshs: 1,
      angemeldet: true,
      msg: 'Alle Requests warten auf denselben Refresh und wiederholen dann mit dem neuen Token.',
    };
  }
  const refresh: Zeile = { text: '3× POST /api/auth/refresh', kind: 'send' };
  if (sitzungWeg) {
    return {
      log: [
        start,
        refresh,
        { text: 'alle 3 Refreshs: 401', kind: 'bad' },
        { text: 'abmelden() dreimal, /login', kind: 'bad' },
      ],
      refreshs: 3,
      angemeldet: false,
      msg: 'Die Sitzung ist vorbei. Ohne Teilen wird dreimal erneuert und dreimal abgemeldet.',
    };
  }
  return {
    log: [
      start,
      refresh,
      { text: 'Refresh 1: neuer Token', kind: 'ok' },
      { text: 'Refresh 2, 3: 401 (rotiert)', kind: 'bad' },
      { text: 'abmelden(), obwohl 1 klappte', kind: 'bad' },
    ],
    refreshs: 3,
    angemeldet: false,
    msg: 'Jeder 401 startet einen eigenen Refresh. Rotiert der Server Refresh-Tokens, gilt nur der erste.',
  };
}

const CODE: Record<Modus, string> = {
  einzeln: 'return this.http.post(url, null);',
  geteilt: 'this.laufend ??= this.http\n  .post(url, null).pipe(…, shareReplay(1));',
};

export function RefreshPlayground() {
  const [modus, setModus] = useState<Modus>('einzeln');
  const [sitzungWeg, setSitzungWeg] = useState(false);
  const a = ablauf(modus, sitzungWeg);

  return (
    <div className="ngau-mini">
      <Playground
        title="Ein Refresh für alle"
        task={<p>Drei Requests treffen gleichzeitig auf einen abgelaufenen Token.</p>}
        onReset={() => {
          setModus('einzeln');
          setSitzungWeg(false);
        }}
        controls={
          <div className="ngau-ctl">
            <Segmented label="Refresh" value={modus} options={MODI} onChange={setModus} />
            <Toggle label="Sitzung weg" checked={sitzungWeg} onChange={setSitzungWeg} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngau-stack">
            <pre className="ngau-req">
              <code>{CODE[modus]}</code>
            </pre>
            <p className="ngau-chips">
              <span className="ngau-chip" data-on={a.refreshs === 1 || undefined}>
                Refreshs: {a.refreshs}
              </span>
              <span className="ngau-chip">{a.angemeldet ? 'angemeldet' : 'abgemeldet'}</span>
            </p>
            <ol className="ngau-log" aria-label="Ablauf im Modell">
              {a.log.map((z, i) => (
                <li key={i} data-kind={z.kind}>
                  {z.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngau-result">
            {a.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Der Server rotiert im Modell Refresh-Tokens.</>}
      />
    </div>
  );
}
