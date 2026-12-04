'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/lade-events.css';

// Zwei Playgrounds für html/lade-events:
// 1. NavigationTimingPanel: liest PerformanceNavigationTiming DIESER Lektionsseite (echte Messung).
// 2. LadeEventsPlayground: Reihenfolge-Labor. Ein srcdoc-iframe mit sandbox="allow-scripts" (ohne
//    allow-same-origin) und FESTEN Skripten meldet readystatechange, DOMContentLoaded, load, pageshow,
//    defer/async/module und Element-loads per postMessage. Die Seite nimmt nur Nachrichten an, deren
//    event.source das contentWindow genau dieses iframes ist. Keine Eingabe der Besucher landet im iframe.

const IS_DEV = process.env.NODE_ENV === 'development';

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;
const ms = (v: number) => `${v.toFixed(1)} ms`;

/* ------------------------------------------------------------------ */
/* 1. Messung dieser Seite                                             */
/* ------------------------------------------------------------------ */

type FieldKey =
  | 'responseStart'
  | 'responseEnd'
  | 'domInteractive'
  | 'domContentLoadedEventStart'
  | 'domContentLoadedEventEnd'
  | 'domComplete'
  | 'loadEventStart'
  | 'loadEventEnd';

const FIELDS: { key: FieldKey; hint: string; net?: boolean }[] = [
  { key: 'responseStart', hint: 'erstes Byte der HTML-Antwort', net: true },
  { key: 'responseEnd', hint: 'HTML vollständig empfangen', net: true },
  { key: 'domInteractive', hint: 'Parser fertig, readyState wird „interactive“' },
  { key: 'domContentLoadedEventStart', hint: 'DOMContentLoaded beginnt' },
  { key: 'domContentLoadedEventEnd', hint: 'alle DOMContentLoaded-Listener fertig' },
  { key: 'domComplete', hint: 'readyState wird „complete“' },
  { key: 'loadEventStart', hint: 'load am window beginnt' },
  { key: 'loadEventEnd', hint: 'alle load-Listener fertig' },
];

/** Reihenfolge laut Spezifikation (The end): jeder Wert ≥ dem davor */
const CHAIN: FieldKey[] = ['domInteractive', 'domContentLoadedEventStart', 'domContentLoadedEventEnd', 'domComplete', 'loadEventStart', 'loadEventEnd'];

interface ScriptCount {
  async: number;
  defer: number;
  module: number;
  nomodule: number;
  blocking: number;
  inline: number;
}

interface NavRead {
  supported: boolean;
  readyState: DocumentReadyState;
  type: string;
  entryPath: string;
  samePage: boolean;
  fields: Record<FieldKey, number>;
  fcp: number | null;
  scripts: ScriptCount;
}

/** Skript-Elemente dieser Seite nach Art zählen (so, wie Next.js sie ausgeliefert bzw. eingefügt hat) */
function countScripts(): ScriptCount {
  const c: ScriptCount = { async: 0, defer: 0, module: 0, nomodule: 0, blocking: 0, inline: 0 };
  for (const s of document.querySelectorAll('script')) {
    const type = (s.getAttribute('type') ?? '').trim().toLowerCase();
    if (type === 'module') c.module++;
    else if (type && !['text/javascript', 'application/javascript'].includes(type)) continue; // Daten, kein Skript
    else if (s.hasAttribute('nomodule')) c.nomodule++;
    else if (!s.hasAttribute('src')) c.inline++;
    else if (s.async) c.async++;
    else if (s.defer) c.defer++;
    else c.blocking++;
  }
  return c;
}

function readNav(): NavRead {
  const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const fields = {} as Record<FieldKey, number>;
  for (const f of FIELDS) fields[f.key] = entry ? entry[f.key] : 0;
  let entryPath = '';
  try {
    entryPath = entry ? new URL(entry.name).pathname : '';
  } catch {
    entryPath = entry?.name ?? '';
  }
  const norm = (p: string) => p.replace(/\/+$/, '');
  const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
  return {
    supported: !!entry,
    readyState: document.readyState,
    type: entry?.type ?? '–',
    entryPath,
    samePage: !!entry && norm(entryPath) === norm(location.pathname),
    fields,
    fcp: fcpEntry ? fcpEntry.startTime : null,
    scripts: countScripts(),
  };
}

/** Erster Effekt eines Mess-Panels in diesem Dokument. Bleibt bei Client-Navigation erhalten (Modul-Variable). */
let firstMountInDocument: number | null = null;

export function NavigationTimingPanel() {
  const [nav, setNav] = useState<NavRead | null>(null);
  const [showNet, setShowNet] = useState(true);
  const [restored, setRestored] = useState(false);
  const mountedAt = useRef<number | null>(null);
  const [mountTime, setMountTime] = useState<number | null>(null);
  /** true: Dieses Panel ist nicht das erste in diesem Dokument, es kam per Client-Navigation */
  const [clientNav, setClientNav] = useState(false);

  useEffect(() => {
    // Zeitpunkt, zu dem React diesen Playground eingehängt hat (erster Effekt nach der Hydration)
    if (mountedAt.current === null) mountedAt.current = performance.now();
    if (firstMountInDocument === null) firstMountInDocument = mountedAt.current;
    setMountTime(mountedAt.current);
    setClientNav(firstMountInDocument !== mountedAt.current);
    let timer: number | undefined;
    const readLater = () => {
      // loadEventEnd setzt der Browser erst NACH allen load-Listenern. Darum ein Task später lesen.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setNav(readNav()), 0);
    };
    // Das readyState-Muster: Ist load schon vorbei, würde ein neuer Listener nie feuern.
    if (document.readyState === 'complete') readLater();
    else {
      setNav(readNav());
      window.addEventListener('load', readLater, { once: true });
    }
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setRestored(true);
        readLater();
      }
    };
    window.addEventListener('pageshow', onShow);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', readLater);
      window.removeEventListener('pageshow', onShow);
    };
  }, []);

  const reset = () => {
    setShowNet(true);
    setNav(readNav());
  };

  const f = nav?.fields;
  const rows = FIELDS.filter((x) => showNet || !x.net);
  const extra: { key: string; label: string; hint: string; value: number }[] = [];
  if (nav?.fcp != null) extra.push({ key: 'fcp', label: 'first-contentful-paint', hint: 'erster Inhalt gemalt (Paint Timing)', value: nav.fcp });
  if (mountTime !== null && nav?.samePage && !clientNav)
    extra.push({ key: 'mount', label: 'Playground eingehängt', hint: 'erster React-Effekt dieser Komponente (performance.now)', value: mountTime });

  const max = Math.max(1, ...(f ? FIELDS.map((x) => f[x.key]) : [1]), ...extra.map((e) => e.value));
  const pending = (k: FieldKey) => !f || f[k] === 0;

  // Prüfen: Halten die Messwerte die Reihenfolge der Spezifikation ein?
  const chainBroken =
    f && CHAIN.every((k) => f[k] > 0) ? CHAIN.slice(1).some((k, i) => f[k] < f[CHAIN[i]]) : false;
  const allSet = !!f && CHAIN.every((k) => f[k] > 0);

  const s = nav?.scripts;
  const gap = f && allSet ? f.domContentLoadedEventStart - f.domInteractive : null;
  const mountVsDcl =
    mountTime !== null && f && f.domContentLoadedEventStart > 0
      ? mountTime < f.domContentLoadedEventStart
        ? 'vor'
        : 'nach'
      : null;

  const preview = !nav ? (
    <p className="lev-wait">Messung läuft …</p>
  ) : !nav.supported ? (
    <p className="lev-wait">Dein Browser liefert keinen PerformanceNavigationTiming-Eintrag.</p>
  ) : (
    <div className="lev-nav">
      {!nav.samePage && (
        <p className="lev-warn" role="note">
          <strong>Achtung:</strong> Diese Werte gehören zum Dokument <C>{nav.entryPath || '?'}</C>. Du bist per Client-Navigation hierher gekommen.
          Dabei entsteht kein neues Dokument, also auch kein neues <C>DOMContentLoaded</C> und kein neues <C>load</C>. Lade die Seite neu, um Werte
          dieser Seite zu sehen.
        </p>
      )}
      {nav.samePage && clientNav && (
        <p className="lev-warn" role="note">
          Du bist per Client-Navigation auf diese Lektion zurückgekommen. Die Werte stammen vom ersten Laden dieses Dokuments. Für frische Werte lade
          die Seite neu.
        </p>
      )}
      {restored && (
        <p className="lev-warn" role="note">
          <C>pageshow</C> mit <C>persisted = true</C>: Die Seite kam gerade aus dem bfcache. Die Werte stammen vom ursprünglichen Laden.
        </p>
      )}
      <table className="lev-tl">
        <caption className="lev-sr">Meilensteine dieser Seite in Millisekunden seit Navigationsstart</caption>
        <thead>
          <tr>
            <th scope="col">Meilenstein</th>
            <th scope="col">Zeit</th>
            <th scope="col" className="lev-tl-barhead">
              Zeitachse
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className={r.net ? 'is-net' : undefined}>
              <th scope="row">
                <C>{r.key}</C>
                <span className="lev-tl-hint">{r.hint}</span>
              </th>
              <td className="lev-tl-val">{pending(r.key) ? 'noch 0' : ms(f![r.key])}</td>
              <td className="lev-tl-bar" aria-hidden="true">
                <span style={{ width: `${pending(r.key) ? 0 : (f![r.key] / max) * 100}%` }} />
              </td>
            </tr>
          ))}
          {extra.map((e) => (
            <tr key={e.key} className="is-extra">
              <th scope="row">
                <C>{e.label}</C>
                <span className="lev-tl-hint">{e.hint}</span>
              </th>
              <td className="lev-tl-val">{ms(e.value)}</td>
              <td className="lev-tl-bar" aria-hidden="true">
                <span style={{ width: `${(e.value / max) * 100}%` }} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {chainBroken && (
        <p className="lev-diff">
          <strong>Hinweis:</strong> Die Werte halten die Reihenfolge der Spezifikation nicht ein. Das kann an einer Browser-Eigenheit liegen.
        </p>
      )}
    </div>
  );

  return (
    <Playground
      title="Messung: diese Lektionsseite"
      previewLabel="PerformanceNavigationTiming dieser Seite"
      task={
        <p>
          Dein Browser hat beim Laden dieser Seite Zeitstempel für jeden Schritt aus „The end“ notiert. Der Playground liest sie mit{' '}
          <C>performance.getEntriesByType('navigation')</C>. Alle Zeiten sind Millisekunden seit dem Start der Navigation. Lade die Seite neu und vergleiche.
        </p>
      }
      controls={
        <>
          <Toggle label="Netzwerkphase zeigen" hint="responseStart und responseEnd" checked={showNet} onChange={setShowNet} />
          <button type="button" className="btn btn-ghost" onClick={() => setNav(readNav())}>
            Werte neu lesen
          </button>
        </>
      }
      preview={preview}
      computed={
        nav
          ? [
              { label: 'document.readyState jetzt', value: nav.readyState },
              { label: 'Navigationstyp (type)', value: nav.type, hint: 'navigate, reload oder back_forward' },
              {
                label: 'Skripte dieser Seite',
                value: s ? `${s.async}× async, ${s.defer}× defer, ${s.module}× module, ${s.blocking}× blockierend` : '–',
                hint: s ? `dazu ${s.nomodule}× nomodule und ${s.inline} Inline-Skripte` : undefined,
              },
              {
                label: 'domInteractive → DOMContentLoaded',
                value: gap !== null ? ms(gap) : 'noch offen',
                hint: 'hier laufen defer- und Modul-Skripte',
              },
              {
                label: 'Dauer der DOMContentLoaded-Listener',
                value: f && allSet ? ms(f.domContentLoadedEventEnd - f.domContentLoadedEventStart) : 'noch offen',
              },
              { label: 'Gemessen auf', value: IS_DEV ? 'Dev-Server (next dev)' : 'statischem Build (next build)' },
            ]
          : []
      }
      result={
        nav && nav.supported ? (
          <p>
            {!nav.samePage
              ? 'Die Tabelle zeigt das erste Dokument dieser Sitzung, nicht diese Lektion.'
              : allSet
                ? `Der Parser war nach ${ms(f!.domInteractive)} fertig, DOMContentLoaded begann nach ${ms(f!.domContentLoadedEventStart)}, load nach ${ms(f!.loadEventStart)}.`
                : 'Das Laden ist noch nicht ganz abgeschlossen. Die fehlenden Werte stehen noch auf 0.'}{' '}
            {s && s.defer === 0 && s.module === 0 && s.async > 0
              ? `Next.js liefert seine ${s.async} Chunks mit async aus. Deshalb liegt zwischen domInteractive und DOMContentLoaded kaum etwas.`
              : ''}{' '}
            {nav.samePage && !clientNav && mountVsDcl
              ? mountVsDcl === 'vor'
                ? 'Dieser Playground wurde sogar vor DOMContentLoaded eingehängt. Das geht, weil die Chunks async sind: Die Hydration wartet nicht auf dieses Event.'
                : 'Dieser Playground wurde nach DOMContentLoaded eingehängt. Gewartet hat er darauf nicht: Die async-Chunks waren einfach später fertig.'
              : ''}
          </p>
        ) : undefined
      }
      note={
        <>
          Echte Messung dieser Seite in deinem Browser. Die Seite ist ein statischer Export von Next.js. Im Dev-Server sind die Werte anders (mehr und
          unkomprimierte Skripte, Hot Reload). Netz, Cache, Gerät und Erweiterungen verändern jede Zahl.
        </>
      }
      onReset={reset}
    />
  );
}

/* ------------------------------------------------------------------ */
/* 2. Reihenfolge-Labor                                                */
/* ------------------------------------------------------------------ */

type Piece = 'css' | 'defer' | 'module' | 'async' | 'img' | 'lazy' | 'iframe' | 'late';
type Config = Record<Piece, boolean>;

const PIECES: { key: Piece; label: string; hint: string }[] = [
  { key: 'css', label: 'Stylesheet', hint: '<link rel="stylesheet"> im head' },
  { key: 'defer', label: 'defer-Skript', hint: '<script src defer> im head' },
  { key: 'module', label: 'Modul-Skript', hint: 'inline <script type="module"> im head' },
  { key: 'async', label: 'async-Skript', hint: '<script src async> im head' },
  { key: 'img', label: 'Bild', hint: '<img> im body' },
  { key: 'iframe', label: 'iframe', hint: 'inneres Dokument im body' },
  { key: 'lazy', label: 'Bild mit loading="lazy"', hint: 'weit unten, außerhalb des Sichtbereichs' },
  { key: 'late', label: 'Später Listener', hint: 'wird erst im load-Handler registriert' },
];

const DEFAULT_CONFIG: Config = { css: true, defer: true, module: true, async: true, img: true, iframe: false, lazy: false, late: true };

/** Ereignisse, die das Testdokument melden darf. Alles andere wird ignoriert. */
const EVENTS = [
  'head-inline',
  'body-end-inline',
  'readystatechange',
  'defer',
  'module',
  'async',
  'DOMContentLoaded',
  'element-load',
  'element-error',
  'load',
  'pageshow',
  'late-registered',
  'late-pattern',
  'late-naive',
  'done',
] as const;
type EventName = (typeof EVENTS)[number];

interface Entry {
  /** z.B. "rs:interactive", "el:img", "defer" */
  id: string;
  ev: EventName;
  detail: string;
  rs: string;
  t: number;
}

const LABELS: Record<string, string> = {
  'head-inline': 'Inline-Skript im head',
  'body-end-inline': 'Inline-Skript am Ende von body',
  'rs:interactive': 'readystatechange → interactive',
  'rs:complete': 'readystatechange → complete',
  defer: 'defer.js läuft',
  module: 'Modul-Skript läuft',
  async: 'async.js läuft',
  DOMContentLoaded: 'DOMContentLoaded am document',
  'el:css': 'load am link (Stylesheet)',
  'el:img': 'load am img',
  'el:iframe': 'load am iframe',
  'el:lazy': 'load am lazy img',
  load: 'load am window',
  pageshow: 'pageshow am window',
  'late-registered': 'Später Listener registriert',
  'late-pattern': 'readyState-Muster: init() läuft sofort',
  'late-naive': 'Später DOMContentLoaded-Listener aufgerufen',
};
const labelOf = (id: string) => LABELS[id] ?? (id.startsWith('err:') ? `Fehler beim Laden: ${id.slice(4)}` : id);

/** Das feste Logger-Skript im head des Testdokuments */
const LOGGER = `(function () {
  var PARENT = __PARENT__;
  var RUN = __RUN__;
  var LATE = __LATE__;
  // Jede Meldung geht sofort an die Lern-Seite. targetOrigin ist ihre Herkunft, nicht "*".
  function log(ev, detail) {
    parent.postMessage({ lab: 'lev', run: RUN, ev: ev, detail: String(detail || ''),
      rs: document.readyState, t: performance.now() }, PARENT);
  }
  window.__lab = { log: log };
  document.addEventListener('readystatechange', function () {
    log('readystatechange', document.readyState);
  });
  document.addEventListener('DOMContentLoaded', function () { log('DOMContentLoaded'); });
  // load an img, link und iframe blubbert nicht. Ein Capture-Listener am document sieht es trotzdem.
  document.addEventListener('load', function (e) {
    var name = e.target.getAttribute && e.target.getAttribute('data-lab');
    if (name) log('element-load', name);
  }, true);
  document.addEventListener('error', function (e) {
    var name = e.target.getAttribute && (e.target.getAttribute('data-lab') || e.target.getAttribute('data-name'));
    if (name) log('element-error', name);
  }, true);
  window.addEventListener('load', function () {
    log('load');
    if (LATE) {
      // Zu spät: DOMContentLoaded ist vorbei. Dieser Listener wird nie aufgerufen.
      document.addEventListener('DOMContentLoaded', function () { log('late-naive'); });
      log('late-registered');
      // Das robuste Muster: erst readyState prüfen
      var init = function () { log('late-pattern'); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();
    }
    setTimeout(function () { log('done'); }, 400);
  });
  window.addEventListener('pageshow', function (e) { log('pageshow', 'persisted=' + e.persisted); });
  log('head-inline');
})();`;

// Die externen Ressourcen des Testdokuments. Sie stecken als data:-URLs im Dokument: Das braucht kein Netz,
// keine Dateien auf dem Server und kein CORS. (Ein opakes iframe darf je nach Browser nicht einmal
// localhost anfragen. Das hat Chromium 156 im Test blockiert.)
const RES = {
  /** defer.js prüft, ob das Stylesheet davor beim Ausführen schon wirkt (lab.css setzt --lab-css: 1) */
  defer: `(function () {
  var css = getComputedStyle(document.documentElement).getPropertyValue('--lab-css').trim();
  window.__lab.log('defer', css === '1' ? 'CSS wirkt schon' : 'CSS wirkt nicht');
})();`,
  async: `window.__lab.log('async');`,
  css: `:root { --lab-css: 1; }
body { border-top: 4px solid #5fb58c; }`,
  img: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="48"><rect width="120" height="48" rx="6" fill="#bfe0ff" stroke="#4f8fcf"/><text x="60" y="30" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle" fill="#1e1226">Bild</text></svg>`,
  lazy: `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="48"><rect width="120" height="48" rx="6" fill="#fde7c8" stroke="#d9a35b"/><text x="60" y="30" font-family="system-ui,sans-serif" font-size="14" text-anchor="middle" fill="#1e1226">lazy Bild</text></svg>`,
  inner: `<!doctype html><html lang="de"><meta charset="utf-8"><title>Inneres Dokument</title><body style="margin:4px 8px;font:13px system-ui,sans-serif;color:#1e1226;background:#f3eef5">Inneres iframe</body></html>`,
};
const dataUrl = (mime: string, s: string) => `data:${mime},${encodeURIComponent(s)}`;

/** Testdokument aus den gewählten Bausteinen. Alle Skripte sind fest. readable: data:-URLs nur als Platzhalter (für die Code-Ansicht) */
function buildSrcdoc(cfg: Config, parentOrigin: string, run: string, readable = false) {
  const url = (key: keyof typeof RES, mime: string) => (readable ? `data:${mime},…(${key}, siehe unten)` : dataUrl(mime, RES[key]));
  const logger = LOGGER.replace('__PARENT__', JSON.stringify(parentOrigin))
    .replace('__RUN__', JSON.stringify(run))
    .replace('__LATE__', cfg.late ? 'true' : 'false');
  const head: string[] = [];
  if (cfg.css) head.push(`<link rel="stylesheet" href="${url('css', 'text/css')}" data-lab="css">`);
  if (cfg.defer) head.push(`<script src="${url('defer', 'text/javascript')}" defer data-name="defer"></script>`);
  if (cfg.module) head.push(`<script type="module">window.__lab.log('module');</script>`);
  if (cfg.async) head.push(`<script src="${url('async', 'text/javascript')}" async data-name="async"></script>`);
  const body: string[] = [];
  if (cfg.img) body.push(`<img src="${url('img', 'image/svg+xml')}" width="120" height="48" alt="Testbild" data-lab="img">`);
  if (cfg.iframe)
    body.push(`<iframe src="${url('inner', 'text/html')}" title="Inneres Testdokument" width="240" height="48" data-lab="iframe"></iframe>`);
  if (cfg.lazy)
    body.push(
      `<p><button type="button" id="tolazy">Zum lazy Bild scrollen</button></p>
<div class="spacer">3000px Abstand …</div>
<p><img src="${url('lazy', 'image/svg+xml')}" loading="lazy" width="120" height="48" alt="Lazy Testbild" data-lab="lazy"></p>
<p><button type="button" id="totop">Nach oben</button></p>`,
    );
  const endScript = cfg.lazy
    ? `window.__lab.log('body-end-inline');
document.getElementById('tolazy').addEventListener('click', function () {
  document.querySelector('[data-lab=lazy]').scrollIntoView({ block: 'center' });
});
document.getElementById('totop').addEventListener('click', function () { window.scrollTo(0, 0); });`
    : `window.__lab.log('body-end-inline');`;
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<title>Testdokument</title>
<style>
:root{color-scheme:light;font:14px/1.4 system-ui,sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:8px 12px}
p{margin:0 0 6px}
img,iframe{display:inline-block;vertical-align:middle;margin:0 8px 6px 0;border:0}
iframe{border:1px solid #9b8ba3;border-radius:6px}
.spacer{height:3000px;padding-top:8px;color:#5b4a63;border-left:3px dashed #d9a35b;padding-left:8px}
button{font:inherit;padding:4px 10px;border:1px solid #6b5a73;border-radius:8px;background:#f4f1f5;color:#1e1226;cursor:pointer}
:focus-visible{outline:3px solid #2f6fbf;outline-offset:2px}
</style>
<script>
${logger}
</script>
${head.join('\n')}
</head>
<body>
<p>Testdokument, Lauf ${run}</p>
${body.join('\n')}
<script>
${endScript}
</script>
</body>
</html>`;
}

type Status = 'ok' | 'fail' | 'wait' | 'info';
interface Rule {
  key: string;
  text: ReactNode;
  status: Status;
  detail?: string;
}

const STATUS_TEXT: Record<Status, string> = { ok: 'erfüllt', fail: 'verletzt', wait: 'offen', info: 'Beobachtung' };

interface Pred {
  id: string;
  note?: ReactNode;
}

/** Was die Spezifikation für die gewählten Bausteine festlegt (fest) und was nicht (frei) */
function predict(cfg: Config): { fixed: Pred[]; free: Pred[] } {
  const fixed: Pred[] = [
    { id: 'head-inline', note: 'readyState „loading“' },
    { id: 'body-end-inline', note: 'readyState „loading“' },
    { id: 'rs:interactive', note: 'Parser fertig' },
  ];
  if (cfg.defer) fixed.push({ id: 'defer', note: cfg.css ? 'wartet auch auf das Stylesheet davor' : 'Dokumentreihenfolge' });
  if (cfg.module) fixed.push({ id: 'module', note: 'wie defer, Dokumentreihenfolge' });
  fixed.push({ id: 'DOMContentLoaded', note: 'readyState „interactive“' }, { id: 'rs:complete' }, { id: 'load' });
  if (cfg.late) fixed.push({ id: 'late-registered', note: 'im load-Handler' }, { id: 'late-pattern', note: 'readyState „complete“' });
  fixed.push({ id: 'pageshow', note: 'persisted=false' });

  const free: Pred[] = [];
  if (cfg.async)
    free.push({ id: 'async', note: 'sobald geladen, vor „complete“. Ob vor oder nach DOMContentLoaded, legt die Spezifikation nicht fest.' });
  if (cfg.css) free.push({ id: 'el:css', note: 'vor „complete“. Relativ zu DOMContentLoaded nicht festgelegt.' });
  if (cfg.img) free.push({ id: 'el:img', note: 'vor „complete“. Relativ zu DOMContentLoaded nicht festgelegt.' });
  if (cfg.iframe) free.push({ id: 'el:iframe', note: 'vor „complete“. Relativ zu DOMContentLoaded nicht festgelegt.' });
  if (cfg.lazy) free.push({ id: 'el:lazy', note: 'verzögert load nicht. Lädt erst nahe am Sichtbereich, den Abstand wählt der Browser.' });
  if (cfg.late) free.push({ id: 'late-naive', note: 'wird nie aufgerufen' });
  return { fixed, free };
}

/** Regeln aus der Spezifikation gegen die gemessene Reihenfolge prüfen */
function checkRules(cfg: Config, entries: Entry[], done: boolean): Rule[] {
  const idx = (id: string) => entries.findIndex((e) => e.id === id);
  const get = (id: string) => entries.find((e) => e.id === id);
  const has = (id: string) => idx(id) >= 0;
  /** a vor b. Fehlt eins: offen, oder verletzt, wenn der Lauf fertig ist */
  const before = (a: string, b: string): Status => {
    if (!has(a) || !has(b)) return done ? 'fail' : 'wait';
    return idx(a) < idx(b) ? 'ok' : 'fail';
  };
  const all = (...s: Status[]): Status => (s.includes('fail') ? 'fail' : s.includes('wait') ? 'wait' : 'ok');
  const rules: Rule[] = [];

  rules.push({
    key: 'inline',
    text: 'Klassische Inline-Skripte laufen während des Parsens, also vor readystatechange → interactive.',
    status: all(before('head-inline', 'rs:interactive'), before('body-end-inline', 'rs:interactive')),
  });
  for (const k of ['defer', 'module'] as const) {
    if (!cfg[k]) continue;
    const e = get(k);
    rules.push({
      key: k,
      text: (
        <>
          {k === 'defer' ? 'defer.js' : 'Das Modul-Skript'} läuft nach dem Parsen und vor <C>DOMContentLoaded</C>, mit readyState „interactive“.
        </>
      ),
      status: all(before('rs:interactive', k), before(k, 'DOMContentLoaded'), e ? (e.rs === 'interactive' ? 'ok' : 'fail') : done ? 'fail' : 'wait'),
      detail: e ? `readyState beim Ausführen: ${e.rs}` : undefined,
    });
  }
  if (cfg.defer && cfg.module)
    rules.push({ key: 'order', text: 'defer- und Modul-Skripte laufen in Dokumentreihenfolge: erst defer.js, dann das Modul.', status: before('defer', 'module') });
  if (cfg.defer && cfg.css) {
    const e = get('defer');
    rules.push({
      key: 'cssdefer',
      text: 'defer.js läuft erst, wenn das Stylesheet davor geladen ist. defer.js liest dafür eine Custom Property aus lab.css.',
      status: e ? (e.detail === 'CSS wirkt schon' ? 'ok' : 'fail') : done ? 'fail' : 'wait',
      detail: e?.detail,
    });
  }
  const dcl = get('DOMContentLoaded');
  rules.push({
    key: 'dcl',
    text: (
      <>
        <C>DOMContentLoaded</C> kommt nach „interactive“ und vor „complete“.
      </>
    ),
    status: all(before('rs:interactive', 'DOMContentLoaded'), before('DOMContentLoaded', 'rs:complete')),
    detail: dcl ? `readyState im Handler: ${dcl.rs}` : undefined,
  });
  if (cfg.async) {
    const a = idx('async');
    const d = idx('DOMContentLoaded');
    rules.push({ key: 'async', text: 'async.js läuft vor „complete“ und vor load.', status: before('async', 'rs:complete') });
    rules.push({
      key: 'async-dcl',
      text: 'async.js und DOMContentLoaded: Reihenfolge nicht festgelegt.',
      status: a >= 0 && d >= 0 ? 'info' : done ? 'fail' : 'wait',
      detail: a >= 0 && d >= 0 ? `Diesmal ${a < d ? 'vor' : 'nach'} DOMContentLoaded.` : undefined,
    });
  }
  const elems = (['css', 'img', 'iframe'] as const).filter((k) => cfg[k]);
  if (elems.length) {
    const d = idx('DOMContentLoaded');
    const rel = elems
      .filter((k) => has(`el:${k}`) && d >= 0)
      .map((k) => `${k} ${idx(`el:${k}`) < d ? 'vor' : 'nach'} DOMContentLoaded`)
      .join(', ');
    rules.push({
      key: 'elems',
      text: `load an ${elems.map((k) => (k === 'css' ? 'link' : k)).join(', ')} kommt vor „complete“: Diese Ressourcen verzögern das load-Event.`,
      status: all(...elems.map((k) => before(`el:${k}`, 'rs:complete'))),
      detail: rel ? `Diesmal: ${rel}.` : undefined,
    });
  }
  const ps = get('pageshow');
  rules.push({
    key: 'end',
    text: 'readystatechange → complete, dann load am window, dann pageshow mit persisted=false.',
    status: all(before('rs:complete', 'load'), before('load', 'pageshow'), ps ? (ps.detail === 'persisted=false' ? 'ok' : 'fail') : done ? 'fail' : 'wait'),
    detail: ps?.detail,
  });
  if (cfg.late) {
    const p = get('late-pattern');
    rules.push({
      key: 'late',
      text: 'Ein DOMContentLoaded-Listener, der erst nach dem Event registriert wird, läuft nie. Das readyState-Muster ruft init() sofort auf.',
      status: has('late-naive') ? 'fail' : !p ? (done ? 'fail' : 'wait') : !done ? 'wait' : p.rs === 'complete' ? 'ok' : 'fail',
      detail: p ? `init() lief mit readyState „${p.rs}“` : undefined,
    });
  }
  if (cfg.lazy) {
    const l = idx('el:lazy');
    const ld = idx('load');
    rules.push({
      key: 'lazy',
      text: 'Das lazy Bild verzögert load nicht.',
      status: !done && l < 0 ? 'wait' : 'info',
      detail:
        l < 0
          ? 'Bis jetzt nicht geladen. Scroll im Testdokument nach unten.'
          : ld >= 0 && l > ld
            ? 'Erst nach load geladen.'
            : 'Dein Browser hat es schon vor load geladen. Wie weit er vorausschaut, entscheidet der Browser.',
    });
  }
  return rules;
}

interface LabState {
  key: string;
  entries: Entry[];
  done: boolean;
  timedOut: boolean;
}
const emptyLab = (key: string): LabState => ({ key, entries: [], done: false, timedOut: false });

export default function LadeEventsPlayground() {
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const [run, setRun] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [parentOrigin, setParentOrigin] = useState('');
  const [lab, setLab] = useState<LabState>(() => emptyLab(''));
  const [ignored, setIgnored] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const key = String(run);
  const keyRef = useRef(key);
  useEffect(() => {
    keyRef.current = key;
  }, [key]);

  // Erst nach dem Einhängen rendern: Das iframe könnte sonst melden, bevor der message-Listener hängt.
  useEffect(() => {
    setMounted(true);
    setParentOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current;
      const data = event.data as { lab?: unknown; run?: unknown; ev?: unknown; detail?: unknown; rs?: unknown; t?: unknown } | null;
      if (!data || data.lab !== 'lev') return;
      if (!frame || event.source !== frame.contentWindow) {
        setIgnored((n) => n + 1);
        return;
      }
      if (typeof data.run !== 'string' || typeof data.ev !== 'string' || typeof data.t !== 'number') return;
      if (!(EVENTS as readonly string[]).includes(data.ev)) return;
      const ev = data.ev as EventName;
      const detail = typeof data.detail === 'string' ? data.detail.slice(0, 60) : '';
      const rs = typeof data.rs === 'string' ? data.rs.slice(0, 12) : '';
      const runKey = data.run;
      if (runKey !== keyRef.current) return;
      setLab((cur) => {
        const base = cur.key === runKey ? cur : emptyLab(runKey);
        if (ev === 'done') return { ...base, done: true };
        const id =
          ev === 'readystatechange' ? `rs:${detail}` : ev === 'element-load' ? `el:${detail}` : ev === 'element-error' ? `err:${detail}` : ev;
        return { ...base, entries: [...base.entries, { id, ev, detail, rs, t: data.t as number }].slice(0, 40) };
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Rückfall: Kommt nach 8 s kein "done", gilt der Lauf als beendet (z.B. Skript lief nicht)
  useEffect(() => {
    if (!mounted) return;
    const t = window.setTimeout(() => {
      setLab((cur) => (cur.key === key && cur.done ? cur : { ...(cur.key === key ? cur : emptyLab(key)), done: true, timedOut: true }));
    }, 8000);
    return () => window.clearTimeout(t);
  }, [key, mounted]);

  const current = lab.key === key ? lab : emptyLab(key);
  const { entries, done, timedOut } = current;

  const set = (k: Piece) => (v: boolean) => {
    setCfg((c) => ({ ...c, [k]: v }));
    setRun((r) => r + 1);
  };
  const reset = () => {
    setCfg(DEFAULT_CONFIG);
    setRun((r) => r + 1);
    setIgnored(0);
  };

  const pred = predict(cfg);
  const rules = checkRules(cfg, entries, done);
  const fails = rules.filter((r) => r.status === 'fail').length;
  const measuredIds = new Set(entries.map((e) => e.id));
  const srcdoc = parentOrigin ? buildSrcdoc(cfg, parentOrigin, key) : '';
  const shownCode = buildSrcdoc(cfg, 'https://…', key, true);
  const resCode = (Object.keys(RES) as (keyof typeof RES)[])
    .filter((k) => (k === 'inner' ? cfg.iframe : cfg[k as Piece]))
    .map((k) => `<!-- ${k} -->\n${RES[k]}`)
    .join('\n\n');
  const t = (id: string) => entries.find((e) => e.id === id)?.t;
  const tDcl = t('DOMContentLoaded');
  const tLoad = t('load');
  const errors = entries.filter((e) => e.ev === 'element-error');

  const preview = (
    <div className="lev-stage">
      {mounted && srcdoc ? (
        <iframe
          key={key}
          ref={frameRef}
          className="pg-frame lev-frame"
          title="Lade-Labor: Testdokument"
          sandbox="allow-scripts"
          srcDoc={srcdoc}
        />
      ) : (
        <p className="lev-wait">Labor wird vorbereitet …</p>
      )}
      <button type="button" className="btn btn-ghost lev-rerun" onClick={() => setRun((r) => r + 1)}>
        Testdokument neu laden
      </button>
    </div>
  );

  const aside = (
    <div className="lev-results">
      <p className="lev-summary" role="status">
        {!done
          ? 'Misst …'
          : timedOut && entries.length === 0
            ? 'Keine Meldungen. Lief das Skript im Testdokument?'
            : fails === 0
              ? 'Alle festen Regeln der Spezifikation sind in dieser Messung erfüllt.'
              : `${fails} ${fails === 1 ? 'Regel ist' : 'Regeln sind'} in dieser Messung verletzt (siehe Hinweis).`}
      </p>
      <div className="lev-cols">
        <section className="lev-col" aria-labelledby="lev-measured-h">
          <h4 id="lev-measured-h" className="lev-col-head">
            Gemessen
          </h4>
          {entries.length === 0 ? (
            <p className="lev-empty">{done ? 'Keine Meldungen.' : 'Warte auf Meldungen …'}</p>
          ) : (
            <ol className="lev-log">
              {entries.map((e, i) => (
                <li key={i} className={e.ev === 'element-error' || e.id === 'late-naive' ? 'is-bad' : undefined}>
                  <span className="lev-t">{ms(e.t)}</span>
                  <span className="lev-ev">{labelOf(e.id)}</span>
                  <span className="lev-rs">{e.rs}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="lev-col" aria-labelledby="lev-pred-h">
          <h4 id="lev-pred-h" className="lev-col-head">
            Laut Spezifikation
          </h4>
          <ol className="lev-pred">
            {pred.fixed.map((p) => (
              <li key={p.id} className={measuredIds.has(p.id) ? 'is-seen' : undefined}>
                <span className="lev-ev">{labelOf(p.id)}</span>
                {p.note && <span className="lev-note">{p.note}</span>}
              </li>
            ))}
          </ol>
          {pred.free.length > 0 && (
            <>
              <p className="lev-free-head">Ohne feste Position:</p>
              <ul className="lev-pred lev-free">
                {pred.free.map((p) => (
                  <li key={p.id}>
                    <span className="lev-ev">{labelOf(p.id)}</span>
                    {p.note && <span className="lev-note">{p.note}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
      <h4 className="lev-col-head">Regeln geprüft</h4>
      <ul className="lev-rules">
        {rules.map((r) => (
          <li key={r.key} className={`lev-rule is-${r.status}`}>
            <span className="lev-badge">{STATUS_TEXT[r.status]}</span>
            <span>
              {r.text}
              {r.detail && <span className="lev-note">{r.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
      {fails > 0 && (
        <p className="lev-diff">
          <strong>Hinweis:</strong> Messung und Spezifikation passen hier nicht zusammen. Das kann an einer Browser-Eigenheit liegen, an einer
          Vereinfachung in dieser Demo oder an einer Datei, die nicht geladen wurde.
        </p>
      )}
      {errors.length > 0 && (
        <p className="lev-diff">
          <strong>Ladefehler:</strong> {errors.map((e) => e.detail).join(', ')}. Ohne die Datei fehlt auch ihre Meldung.
        </p>
      )}
      {ignored > 0 && (
        <p className="lev-note">
          {ignored} Meldung(en) mit falschem <C>event.source</C> ignoriert (z.B. von einem alten iframe).
        </p>
      )}
    </div>
  );

  return (
    <Playground
      title="Lade-Labor: Wer kommt wann?"
      previewLabel="Testdokument im sandboxed iframe"
      task={
        <p>
          Stell das Testdokument aus Bausteinen zusammen. Bei jeder Änderung lädt ein neues iframe. Feste Skripte darin melden jedes Ereignis mit
          Zeitstempel und <C>document.readyState</C>. Rechts steht, was die Spezifikation festlegt und was nicht. Unten prüft der Playground jede
          Regel gegen deine Messung.
        </p>
      }
      controls={
        <>
          {PIECES.map((p) => (
            <Toggle key={p.key} label={p.label} hint={p.hint} checked={cfg[p.key]} onChange={set(p.key)} />
          ))}
        </>
      }
      preview={preview}
      aside={aside}
      result={
        <p>
          {tDcl !== undefined ? `DOMContentLoaded nach ${ms(tDcl)}` : 'DOMContentLoaded noch nicht gemeldet'}
          {tLoad !== undefined ? `, load nach ${ms(tLoad)} (Zeit seit Start des Testdokuments). ` : '. '}
          {cfg.async && t('async') !== undefined && tDcl !== undefined
            ? `async.js lief diesmal ${t('async')! < tDcl ? 'vor' : 'nach'} DOMContentLoaded. Lade ein paar Mal neu: Das kann sich ändern. `
            : ''}
          {cfg.late && done && !measuredIds.has('late-naive') ? 'Der zu spät registrierte DOMContentLoaded-Listener lief nicht. ' : ''}
        </p>
      }
      code={[
        { lang: 'html', code: shownCode, label: 'Aktuelles Testdokument (feste Skripte)' },
        ...(resCode ? [{ lang: 'html' as const, code: resCode, label: 'Inhalt der data:-URLs (fest)' }] : []),
      ]}
      note={
        <>
          Gemessen in deinem Browser: srcdoc-iframe mit <C>sandbox="allow-scripts"</C>, also opake Herkunft. Zeiten sind <C>performance.now()</C> im
          Testdokument. Stylesheet, Skripte, Bilder und das innere iframe sind <C>data:</C>-URLs: kein Netz, keine künstliche Verzögerung. Die
          Ladezeiten sind deshalb sehr kurz und schwanken. Das Modul-Skript ist inline: Ein externes Modul wäre aus einer opaken Herkunft eine
          CORS-Anfrage.
        </>
      }
      onReset={reset}
    />
  );
}
