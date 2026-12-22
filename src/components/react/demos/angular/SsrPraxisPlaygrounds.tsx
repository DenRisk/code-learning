'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-ssr-praxis.css';

/*
 * Zwei kleine Modelle für angular/ssr-praxis (Termine-Seite einer Smart-City-App).
 * Hier läuft kein Angular, kein Server und kein Request.
 * Nachgebautes Verhalten, geprüft Dezember 2026, Angular 22.3:
 * - angular.dev/guide/ssr: Render-Hooks laufen nur im Browser; Konstruktor und Lifecycle-Hooks auch auf dem Server.
 * - angular.dev/guide/ssr: Transfer Cache speichert standardmäßig GET/HEAD/QUERY ohne Authorization-,
 *   Proxy-Authorization- oder Cookie-Header; POST nur mit includePostRequests. Im Browser genutzt, bis die App stabil ist.
 * - Quelltext platform-browser/hydration.ts 22.3.x: withNoHttpTransferCache() schaltet den Cache ab.
 * - Ein direktes fetch() mit relativer URL geht an HttpClient vorbei; Node kann die URL nicht auflösen.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wo läuft der Code?                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Ort = 'ctor' | 'init' | 'plat' | 'hook' | 'klick';
type Lauf = 'laeuft' | 'fehler' | 'nie';

interface OrtInfo {
  code: string;
  server: { lauf: Lauf; text: string };
  browser: { lauf: Lauf; text: string };
  msg: string;
}

const ORTE: Record<Ort, OrtInfo> = {
  ctor: {
    code: "constructor() {\n  this.stadtteil.set(\n    localStorage.getItem('stadtteil'));\n}",
    server: { lauf: 'fehler', text: 'läuft: Fehler, kein Speicher' },
    browser: { lauf: 'laeuft', text: 'läuft vor dem Rendern' },
    msg: 'Der Konstruktor läuft auch auf dem Server. Dort fehlt der Speicher des Besuchers.',
  },
  init: {
    code: "ngOnInit() {\n  this.stadtteil.set(\n    localStorage.getItem('stadtteil'));\n}",
    server: { lauf: 'fehler', text: 'läuft: Fehler, kein Speicher' },
    browser: { lauf: 'laeuft', text: 'läuft vor dem Rendern' },
    msg: 'Lifecycle-Hooks laufen wie der Konstruktor auf beiden Seiten.',
  },
  plat: {
    code: 'if (isPlatformBrowser(this.platformId)) {\n  this.stadtteil.set(\n    localStorage.getItem(\'stadtteil\'));\n}',
    server: { lauf: 'nie', text: 'Bedingung false, übersprungen' },
    browser: { lauf: 'laeuft', text: 'läuft vor dem Rendern' },
    msg: 'Geht, prüft aber zur Laufzeit. Für Startcode empfiehlt der Guide afterNextRender.',
  },
  hook: {
    code: "afterNextRender(() => {\n  this.stadtteil.set(\n    localStorage.getItem('stadtteil'));\n});",
    server: { lauf: 'nie', text: 'übersprungen' },
    browser: { lauf: 'laeuft', text: 'läuft einmal nach dem Rendern' },
    msg: 'Render-Hooks laufen nur im Browser. Server und Browser rendern zuerst dasselbe HTML.',
  },
  klick: {
    code: "merken(s: string) {\n  localStorage.setItem('stadtteil', s);\n}",
    server: { lauf: 'nie', text: 'nie, dort klickt niemand' },
    browser: { lauf: 'laeuft', text: 'läuft beim Klick' },
    msg: 'Event-Handler laufen nur im Browser. Hier ist localStorage sicher.',
  },
};

const ORT_OPTIONS: { value: Ort; label: string }[] = [
  { value: 'ctor', label: 'Konstruktor' },
  { value: 'init', label: 'ngOnInit' },
  { value: 'plat', label: 'isPlatformBrowser' },
  { value: 'hook', label: 'afterNextRender' },
  { value: 'klick', label: 'Klick-Handler' },
];

const LAUF_LABEL: Record<Lauf, string> = { laeuft: 'läuft', fehler: 'Fehler', nie: 'läuft nicht' };

function Spur({ name, lauf, text }: { name: string; lauf: Lauf; text: string }) {
  return (
    <div className="ngsp-lane" data-lauf={lauf}>
      <span className="ngsp-lane-name">{name}</span>
      <span className="ngsp-lane-text">
        <strong>{LAUF_LABEL[lauf]}</strong>
        <span className="sr-only">: </span>
        <span className="ngsp-lane-sub">{text}</span>
      </span>
    </div>
  );
}

export function WoLaeuftPlayground() {
  const [ort, setOrt] = useState<Ort>('ctor');
  const o = ORTE[ort];

  return (
    <div className="ngsp-mini">
      <Playground
        title="Wo läuft der Code?"
        task={<p>Wähle, wo der Code mit localStorage steht.</p>}
        onReset={() => setOrt('ctor')}
        controls={
          <div className="ngsp-ctl">
            <Select label="Stelle im Code" value={ort} options={ORT_OPTIONS} onChange={setOrt} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsp-stack">
            <pre className="ngsp-code">
              <code>{o.code}</code>
            </pre>
            <Spur name="Server" lauf={o.server.lauf} text={o.server.text} />
            <Spur name="Browser" lauf={o.browser.lauf} text={o.browser.text} />
          </div>
        }
        result={
          <p role="status" className="ngsp-result">
            {o.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Lädt der Browser neu? Transfer Cache                                                     */
/* ------------------------------------------------------------------------------------------ */

type Req = 'get' | 'token' | 'post' | 'fetch';

interface ReqInfo {
  code: string;
  server: string;
  html: boolean;
  browserCache: string;
  msg: string;
}

const REQS: Record<Req, ReqInfo> = {
  get: {
    code: "http.get<Termin[]>('/api/termine')",
    server: 'lädt, Antwort in den Cache',
    html: true,
    browserCache: 'aus dem HTML, kein Request',
    msg: 'GET ohne Auth-Header: Der Browser nimmt die Antwort aus dem HTML.',
  },
  token: {
    code: "http.get('/api/termine', {\n  headers: { Authorization: token } })",
    server: 'lädt, speichert nicht',
    html: false,
    browserCache: 'lädt noch einmal',
    msg: 'Mit Authorization-Header speichert der Cache standardmäßig nichts.',
  },
  post: {
    code: "http.post('/api/suche', filter)",
    server: 'lädt, speichert nicht',
    html: false,
    browserCache: 'lädt noch einmal',
    msg: 'POST speichert der Cache nur mit includePostRequests: true.',
  },
  fetch: {
    code: "fetch('/api/termine')",
    server: 'Fehler: relative URL',
    html: false,
    browserCache: 'lädt, HTML war leer',
    msg: 'fetch() geht an HttpClient vorbei: kein Cache, und Node kann /api/… nicht auflösen.',
  },
};

const REQ_OPTIONS: { value: Req; label: string }[] = [
  { value: 'get', label: 'GET' },
  { value: 'token', label: 'GET+Token' },
  { value: 'post', label: 'POST' },
  { value: 'fetch', label: 'fetch()' },
];

export function TransferCachePlayground() {
  const [req, setReq] = useState<Req>('get');
  const [aus, setAus] = useState(false);
  const r = REQS[req];

  // withNoHttpTransferCache() betrifft nur HttpClient-Requests
  const cacheAus = aus && req !== 'fetch';
  const html = r.html && !cacheAus;
  const serverText = cacheAus ? 'lädt, speichert nicht' : r.server;
  const browser = cacheAus ? 'lädt noch einmal' : r.browserCache;
  const serverReq = req === 'fetch' ? 0 : 1;
  const browserReq = html ? 0 : 1;
  const msg = cacheAus
    ? 'Cache abgeschaltet: Jeder Request läuft zweimal, einmal auf dem Server, einmal im Browser.'
    : r.msg;

  return (
    <div className="ngsp-mini">
      <Playground
        title="Lädt der Browser neu?"
        task={<p>Wähle einen Request beim Start der Seite.</p>}
        onReset={() => {
          setReq('get');
          setAus(false);
        }}
        controls={
          <div className="ngsp-ctl">
            <Segmented label="Request" value={req} options={REQ_OPTIONS} onChange={setReq} />
            <Toggle label="Cache aus" hint="withNoHttpTransferCache()" checked={aus} onChange={setAus} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsp-stack">
            <pre className="ngsp-code">
              <code>{r.code}</code>
            </pre>
            <ol className="ngsp-flow" aria-label="Ablauf">
              <li>
                <span className="ngsp-lane-name">Server</span> {serverText}
              </li>
              <li data-on={html || undefined}>
                <span className="ngsp-lane-name">HTML</span> {html ? 'enthält die Antwort' : 'ohne Antwort'}
              </li>
              <li data-bad={browserReq > 0 || undefined}>
                <span className="ngsp-lane-name">Browser</span> {browser}
              </li>
            </ol>
            <p className="ngsp-chips">
              <span className="ngsp-chip">Server-Requests: {serverReq}</span>
              <span className="ngsp-chip" data-bad={browserReq > 0 || undefined}>
                Browser-Requests: {browserReq}
              </span>
            </p>
          </div>
        }
        result={
          <p role="status" className="ngsp-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
