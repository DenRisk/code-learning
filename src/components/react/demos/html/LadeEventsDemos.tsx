'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/lade-events.css';

// Vier kleine Demos zu html/lade-events. Alles ist gemessen:
// 1–3: Eine Testseite im iframe meldet jedes Ereignis mit document.readyState und performance.now().
// 4: Navigation Timing der Lektionsseite selbst.
//
// Sicherheitsregeln für die Testseiten:
// - Es laufen nur die festen Skripte unten. Die Regler wählen nur zwischen festen Bausteinen.
// - sandbox="allow-scripts" OHNE allow-same-origin: opake Herkunft, kein Zugriff auf diese Seite.
// - Angenommen werden nur Nachrichten, deren event.source das contentWindow genau dieses iframes ist.
// - Skripte und Bilder sind data:-URLs: kein Netz, keine Anfragen, keine künstliche Verzögerung.

const ms = (v: number) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false })} ms`;

/* ---------- Testseite im iframe ---------- */

interface Entry {
  id: string;
  /** document.readyState bei der Meldung */
  rs: string;
  t: number;
}

const IDS = ['inline', 'menu', 'init', 'dcl', 'bild', 'load', 'pageshow'];

const LOGGER = `(function () {
  var PARENT = __PARENT__, RUN = __RUN__;
  function log(id) {
    parent.postMessage({ lab: 'lev', run: RUN, id: id, rs: document.readyState, t: performance.now() }, PARENT);
  }
  window.__log = log;
  document.addEventListener('DOMContentLoaded', function () { log('dcl'); });
  // load am Bild blubbert nicht, ein Capture-Listener am document sieht es trotzdem
  document.addEventListener('load', function (e) { if (e.target.id === 'bild') log('bild'); }, true);
  window.addEventListener('load', function () { log('load'); });
  window.addEventListener('pageshow', function () { log('pageshow'); });
})();`;

function testPage(origin: string, run: string, css: string, head: string, body: string) {
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><title>Testseite</title>
<style>
:root{color-scheme:light;font:15px/1.4 system-ui,sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:10px 12px}
button{font:inherit;font-weight:600;min-height:36px;padding:4px 14px;border:1px solid #6b5a73;border-radius:8px;background:#f4f1f5;color:#1e1226;cursor:pointer}
:focus-visible{outline:3px solid #2f6fbf;outline-offset:2px}
${css}
</style>
<script>${LOGGER.replace('__PARENT__', JSON.stringify(origin)).replace('__RUN__', JSON.stringify(run))}</script>
${head}
</head><body>${body}</body></html>`;
}

const dataUrl = (mime: string, text: string) => `data:${mime},${encodeURIComponent(text)}`;
/** Jeder Lauf bekommt eine eigene URL. Ein Bild, das schon im Speicher liegt, lädt Chromium auch mit lazy sofort. */
const bildUrl = (key: string) =>
  dataUrl(
    'image/svg+xml',
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="44"><!--${key}--><rect width="120" height="44" rx="6" fill="#bfe0ff"/><text x="60" y="28" font-family="system-ui,sans-serif" font-size="15" text-anchor="middle" fill="#1e1226">Bild</text></svg>`,
  );

/** Sammelt die Meldungen einer Testseite. Jeder Lauf braucht einen neuen key, dann baut React das iframe neu auf. */
function useTestPage(key: string) {
  const frame = useRef<HTMLIFrameElement>(null);
  // Erst nach dem Einhängen gesetzt: Das iframe entsteht, wenn der Listener unten schon hängt.
  const [origin, setOrigin] = useState('');
  const [log, setLog] = useState<{ key: string; entries: Entry[]; done: boolean }>({ key: '', entries: [], done: false });
  const [failedKey, setFailedKey] = useState('');

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const d = event.data as Record<string, unknown> | null;
      if (!d || d.lab !== 'lev' || typeof d.run !== 'string' || typeof d.id !== 'string' || typeof d.t !== 'number' || !IDS.includes(d.id)) return;
      const { run, id, t } = d as { run: string; id: string; t: number };
      const rs = String(d.rs).slice(0, 12);
      setLog((cur) => {
        const base = cur.key === run ? cur : { key: run, entries: [], done: false };
        return base.entries.length > 20 ? base : { ...base, entries: [...base.entries, { id, rs, t }] };
      });
      // pageshow ist das letzte Ereignis beim Laden. Kurz warten, ob noch etwas nachkommt.
      if (id === 'pageshow') window.setTimeout(() => setLog((cur) => (cur.key === run ? { ...cur, done: true } : cur)), 300);
    };
    window.addEventListener('message', onMessage);
    setOrigin(window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const done = log.key === key && log.done;
  useEffect(() => {
    if (done) return;
    const timer = window.setTimeout(() => setFailedKey(key), 6000);
    return () => window.clearTimeout(timer);
  }, [key, done]);

  const entries = log.key === key ? log.entries : [];
  return { frame, origin, entries, done, failed: !done && failedKey === key, find: (id: string) => entries.find((e) => e.id === id) };
}

const Result = ({ children }: { children: ReactNode }) => <div className="lev-result">{children}</div>;
const waitText = (failed: boolean) => (failed ? 'Die Testseite hat sich nicht gemeldet. Lade sie noch einmal.' : 'Die Testseite lädt …');

/* ---------- 1. Wann läuft menu.js? ---------- */

type Mode = 'classic' | 'defer' | 'module' | 'async';
const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'classic', label: 'ohne Attribut' },
  { value: 'defer', label: 'defer' },
  { value: 'module', label: 'type="module"' },
  { value: 'async', label: 'async' },
];
const MODE_ATTR: Record<Mode, string> = { classic: '', defer: ' defer', module: ' type="module"', async: ' async' };

const STEP: Record<string, string> = {
  inline: 'Inline-Skript',
  menu: 'menu.js',
  dcl: 'DOMContentLoaded',
  bild: 'Bild fertig',
  load: 'load',
  pageshow: 'pageshow',
};
const PHASES = ['loading', 'interactive', 'complete'];

/** So viele Absätze, dass der Parser eine Weile zu tun hat */
const LONG_LINES = 10000;

export function LadePhasenDemo() {
  const [mode, setMode] = useState<Mode>('defer');
  const [long, setLong] = useState(false);
  const [run, setRun] = useState(0);
  const key = `p${run}`;
  const { frame, origin, entries, done, failed, find } = useTestPage(key);
  const change = (v: Mode, l: boolean) => {
    setMode(v);
    setLong(l);
    setRun((r) => r + 1);
  };
  const menu = find('menu');
  const dcl = find('dcl');
  const beforeDcl = !!menu && !!dcl && entries.indexOf(menu) < entries.indexOf(dcl);
  const fits =
    mode === 'async' || (!!menu && beforeDcl && menu.rs === (mode === 'classic' ? 'loading' : 'interactive'));

  const doc = testPage(
    origin,
    key,
    '',
    `<script src="${dataUrl('text/javascript', "__log('menu')")}"${MODE_ATTR[mode]}></script>`,
    `<img id="bild" src="${bildUrl(key)}" width="120" height="44" alt="Testbild">${long ? '<p>Text</p>'.repeat(LONG_LINES) : ''}<script>__log('inline')</script>`,
  );

  return (
    <MiniPlayground
      title="Wann läuft menu.js?"
      task="Ändere, wie menu.js eingebunden ist. In welcher Phase landet es?"
      onReset={() => change('defer', false)}
      controls={
        <>
          <Select label="menu.js im head" value={mode} options={MODE_OPTIONS} onChange={(v) => change(v, long)} />
          <Toggle label={`Langes HTML (${LONG_LINES} Absätze)`} checked={long} onChange={(v) => change(mode, v)} />
        </>
      }
      result={
        <Result>
          {!done || !menu || !dcl ? (
            waitText(failed)
          ) : !fits ? (
            'Dein Browser weicht von der erwarteten Reihenfolge ab.'
          ) : mode === 'async' ? (
            <>
              Diesmal lief <code>menu.js</code> {beforeDcl ? 'vor' : 'nach'} <code>DOMContentLoaded</code>. Sicher ist nur: vor <code>load</code>.
            </>
          ) : mode === 'classic' ? (
            <>
              Der Parser hält an und führt <code>menu.js</code> sofort aus. Das HTML darunter fehlt noch.
            </>
          ) : (
            <>
              Das HTML ist gelesen, dann läuft <code>menu.js</code>. <code>DOMContentLoaded</code> wartet darauf.
            </>
          )}
        </Result>
      }
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts items={entries.map((e) => ({ label: STEP[e.id] ?? e.id, value: ms(e.t) }))} />
              <p>
                Reihenfolge und Zeiten misst dein Browser. Die Dateien stecken als <code>data:</code>-URLs in der Testseite und brauchen kein Netz.
                Darum sind die Zeiten sehr kurz.
              </p>
            </>
          ),
        },
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<head>
  <script src="menu.js"${MODE_ATTR[mode]}></script>
</head>
<body>
  <img src="bild.svg" alt="Testbild">${long ? `\n  <!-- ${LONG_LINES} Absätze -->` : ''}
  <script>
    console.log('Inline-Skript');
  </script>
</body>`}
            />
          ),
        },
      ]}
    >
      <div className="lev-phases" role="group" aria-label="Gemessene Reihenfolge nach readyState">
        {PHASES.map((p) => (
          <div key={p} className="lev-phase" data-phase={p}>
            <p className="lev-phase-name">{p}</p>
            <ul>
              {entries.map((e, i) =>
                e.rs === p ? (
                  <li key={e.id} className="lev-chip" data-me={e.id === 'menu'}>
                    {i + 1}. {STEP[e.id] ?? e.id}
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        ))}
      </div>
      <div className="lev-hidden" inert>
        {origin && <iframe key={key} ref={frame} title="Testseite mit menu.js und einem Bild" sandbox="allow-scripts" srcDoc={doc} />}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Zu spät registriert ---------- */

type When = 'head' | 'spaet';
const WHEN_OPTIONS = [
  { value: 'head' as const, label: 'sofort' },
  { value: 'spaet' as const, label: 'erst nach load' },
];

export function LadeZuSpaetDemo() {
  const [when, setWhen] = useState<When>('head');
  const [check, setCheck] = useState(false);
  const [run, setRun] = useState(0);
  const key = `s${run}`;
  const { frame, origin, done, failed, find } = useTestPage(key);
  const menu = find('menu');
  const init = find('init');
  const set = (w: When, c: boolean) => {
    setWhen(w);
    setCheck(c);
    setRun((r) => r + 1);
  };

  const start = check
    ? `if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMenu); else initMenu();`
    : `document.addEventListener('DOMContentLoaded', initMenu);`;
  const menuJs = `(function () {
  function initMenu() {
    __log('init');
    var b = document.getElementById('menu'), l = document.getElementById('links');
    b.addEventListener('click', function () { l.hidden = !l.hidden; b.setAttribute('aria-expanded', String(!l.hidden)); });
  }
  __log('menu');
  ${start}
})();`;
  const doc = testPage(
    origin,
    key,
    'span{margin-left:12px}',
    when === 'head' ? `<script>${menuJs}</script>` : `<script>window.addEventListener('pageshow', function () { ${menuJs} });</script>`,
    '<button type="button" id="menu" aria-expanded="false">Menü</button><span id="links" hidden>Preise · Kontakt</span>',
  );

  return (
    <MiniPlayground
      title="Startet das Menü?"
      task="Lass menu.js zu spät laufen und tipp auf „Menü“. Schalte dann die Prüfung ein."
      onReset={() => set('head', false)}
      controls={
        <>
          <Segmented label="menu.js läuft" value={when} options={WHEN_OPTIONS} onChange={(v) => set(v, check)} />
          <Toggle label="Erst readyState prüfen" checked={check} onChange={(v) => set(when, v)} />
        </>
      }
      result={
        <Result>
          {!done || !menu ? (
            waitText(failed)
          ) : !init ? (
            <>
              <code>DOMContentLoaded</code> ist schon vorbei. <code>initMenu()</code> läuft nie, und eine Fehlermeldung gibt es nicht.
            </>
          ) : menu.rs === 'loading' ? (
            <>
              Der Parser liest noch. <code>DOMContentLoaded</code> kommt also noch und startet das Menü.
            </>
          ) : (
            <>
              Das HTML ist schon gelesen. Der Code wartet nicht auf das Event und ruft <code>initMenu()</code> sofort auf.
            </>
          )}
        </Result>
      }
      details={[
        {
          label: 'menu.js',
          content: (
            <>
              <MiniCode
                lang="text"
                label="menu.js"
                code={
                  check
                    ? `if (document.readyState === 'loading') {
  document.addEventListener(
    'DOMContentLoaded', initMenu
  );
} else {
  initMenu();
}`
                    : `document.addEventListener(
  'DOMContentLoaded', initMenu
);`
                }
              />
              <p>Das langsame Netz ist nachgestellt: „erst nach load“ startet diesen Code absichtlich nach dem Event.</p>
            </>
          ),
        },
      ]}
    >
      <div className="lev-frame-box">
        {origin && <iframe key={key} ref={frame} className="pg-frame" title="Testseite mit einem Menü" sandbox="allow-scripts" srcDoc={doc} />}
      </div>
      <Facts
        items={[
          { label: 'readyState bei menu.js', value: menu?.rs ?? '…' },
          { label: 'initMenu() gelaufen', value: init ? 'ja' : done ? 'nein' : '…', tone: init ? 'good' : done ? 'bad' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Bild weit unten: eager oder lazy ---------- */

type Loading = 'eager' | 'lazy';
const LOADING_OPTIONS = [
  { value: 'eager' as const, label: 'eager' },
  { value: 'lazy' as const, label: 'lazy' },
];

export function LadeLazyDemo() {
  const [loading, setLoading] = useState<Loading>('eager');
  const [run, setRun] = useState(0);
  const key = `l${run}`;
  const { frame, origin, entries, done, failed, find } = useTestPage(key);
  const change = (v: Loading) => {
    setLoading(v);
    setRun((r) => r + 1);
  };
  const bild = find('bild');
  const load = find('load');
  const imgFirst = !!bild && !!load && entries.indexOf(bild) < entries.indexOf(load);

  const doc = testPage(
    origin,
    key,
    // Gescrollt wird nur mit dem Knopf. So gibt es keinen Scrollbereich im Scrollbereich.
    'html{overflow:hidden}button{position:fixed;top:10px;left:12px}.weg{height:4000px;padding-top:44px}img{display:block;margin-bottom:12px}',
    '',
    `<button type="button" id="hin">Zum Bild springen</button><div class="weg">Ganz oben auf der Seite</div>
<img id="bild" src="${bildUrl(key)}" loading="${loading}" width="120" height="44" alt="Testbild weit unten">
<script>
var unten = false, hin = document.getElementById('hin');
hin.addEventListener('click', function () {
  unten = !unten;
  window.scrollTo(0, unten ? document.documentElement.scrollHeight : 0);
  hin.textContent = unten ? 'Nach oben' : 'Zum Bild springen';
});
</script>`,
  );

  const steps = entries.filter((e) => e.id !== 'pageshow');
  return (
    <MiniPlayground
      title="Wartet load auf das Bild?"
      task="Das Bild steht weit unten. Stell lazy ein und spring danach zum Bild."
      onReset={() => change('eager')}
      controls={<Segmented label="loading am Bild" value={loading} options={LOADING_OPTIONS} onChange={change} />}
      result={
        <Result>
          {!done || !load ? (
            waitText(failed)
          ) : !bild ? (
            <>
              <code>load</code> hat nicht gewartet. Das Bild lädt erst, wenn du in seine Nähe kommst.
            </>
          ) : loading === 'eager' ? (
            imgFirst ? (
              <>
                <code>load</code> hat auf das Bild gewartet, obwohl es niemand sieht.
              </>
            ) : (
              'Dein Browser weicht von der erwarteten Reihenfolge ab.'
            )
          ) : imgFirst ? (
            'Dein Browser hat das Bild schon vorher geladen. Wie weit er vorausschaut, entscheidet er selbst.'
          ) : (
            <>
              Das Bild kam erst {ms(bild.t - load.t)} nach <code>load</code>.
            </>
          )}
        </Result>
      }
      details={[
        { label: 'Messwerte', content: <Facts items={steps.map((e) => ({ label: STEP[e.id] ?? e.id, value: ms(e.t) }))} /> },
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<div style="height: 4000px">…</div>
<img src="bild.svg" loading="${loading}"
     width="120" height="44" alt="…">`}
            />
          ),
        },
      ]}
    >
      <div className="lev-frame-box lev-frame-box--hoch">
        {origin && <iframe key={key} ref={frame} className="pg-frame" title="Testseite mit einem Bild weit unten" sandbox="allow-scripts" srcDoc={doc} />}
      </div>
      <ol className="lev-steps" aria-label="Gemessene Reihenfolge">
        {steps.map((e, i) => (
          <li key={e.id} className="lev-chip" data-me={e.id === 'bild'}>
            {i + 1}. {STEP[e.id] ?? e.id}
          </li>
        ))}
        {done && !bild && (
          <li className="lev-chip" data-open="true">
            Bild fehlt noch
          </li>
        )}
      </ol>
    </MiniPlayground>
  );
}

/* ---------- 4. Navigation Timing dieser Seite ---------- */

const FIELDS = [
  'responseStart',
  'responseEnd',
  'domInteractive',
  'domContentLoadedEventStart',
  'domContentLoadedEventEnd',
  'domComplete',
  'loadEventStart',
  'loadEventEnd',
] as const;
type FieldKey = (typeof FIELDS)[number];

const BARS: { key: FieldKey; label: string }[] = [
  { key: 'responseEnd', label: 'HTML empfangen' },
  { key: 'domInteractive', label: 'Parser fertig' },
  { key: 'domContentLoadedEventStart', label: 'DOMContentLoaded beginnt' },
  { key: 'loadEventStart', label: 'load beginnt' },
];

/** Skripte dieser Seite nach Art zählen, so wie Next.js sie ausliefert */
function countScripts() {
  const c = { async: 0, defer: 0, module: 0, blockierend: 0 };
  for (const s of document.querySelectorAll('script')) {
    const type = (s.getAttribute('type') ?? '').trim().toLowerCase();
    if (type === 'module') c.module++;
    else if ((type && !['text/javascript', 'application/javascript'].includes(type)) || s.hasAttribute('nomodule') || !s.hasAttribute('src')) continue;
    else if (s.async) c.async++;
    else if (s.defer) c.defer++;
    else c.blockierend++;
  }
  return c;
}

interface NavRead {
  fields: Record<FieldKey, number>;
  type: string;
  path: string;
  samePage: boolean;
  scripts: ReturnType<typeof countScripts>;
}

function readNav(): NavRead | null {
  const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!entry) return null;
  let path = entry.name;
  try {
    path = new URL(entry.name).pathname;
  } catch {
    // Name ohne gültige URL: so anzeigen, wie er ist
  }
  const norm = (p: string) => p.replace(/\/+$/, '');
  return {
    fields: Object.fromEntries(FIELDS.map((k) => [k, entry[k]])) as Record<FieldKey, number>,
    type: entry.type,
    path,
    samePage: norm(path) === norm(location.pathname),
    scripts: countScripts(),
  };
}

/** Wurde die Demo in diesem Dokument schon einmal eingehängt? Bleibt bei Client-Navigation erhalten. */
let firstMount: object | null = null;

export function LadeMessungDemo() {
  const [nav, setNav] = useState<NavRead | null | 'offen'>('offen');
  const [clientNav, setClientNav] = useState(false);
  const [restored, setRestored] = useState(false);
  const mount = useRef<object | null>(null);

  const readLater = useCallback(() => window.setTimeout(() => setNav(readNav()), 0), []);

  useEffect(() => {
    // Dasselbe Objekt auch beim doppelten Effekt im StrictMode
    mount.current ??= {};
    firstMount ??= mount.current;
    setClientNav(firstMount !== mount.current);
    // Das readyState-Muster aus der Lektion. loadEventEnd steht erst einen Task nach load fest.
    let timer = 0;
    const onLoad = () => {
      timer = readLater();
    };
    if (document.readyState === 'complete') onLoad();
    else window.addEventListener('load', onLoad, { once: true });
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setRestored(true);
    };
    window.addEventListener('pageshow', onShow);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('pageshow', onShow);
    };
  }, [readLater]);

  const n = nav === 'offen' ? null : nav;
  const f = n?.fields;
  const max = f ? Math.max(1, f.loadEventStart, f.domContentLoadedEventStart) : 1;

  return (
    <MiniPlayground
      title="Wann war diese Seite fertig?"
      task="Dein Browser hat beim Laden dieser Lektion mitgeschrieben. Lade die Seite neu und vergleiche."
      result={
        <Result>
          {nav === 'offen' ? (
            'Die Messung läuft bis nach load …'
          ) : !n || !f ? (
            'Dein Browser liefert keine Werte dazu.'
          ) : restored ? (
            'Die Seite kam gerade aus dem bfcache zurück. Die Werte stammen vom ersten Laden.'
          ) : !n.samePage ? (
            <>
              Die Werte gehören zu <code>{n.path}</code>. Du bist per Link hierher gekommen, dabei entsteht kein neues Dokument.
            </>
          ) : clientNav ? (
            'Du bist per Link auf diese Lektion zurückgekommen. Die Werte stammen vom ersten Laden.'
          ) : (
            <>
              Zwischen „Parser fertig“ und <code>DOMContentLoaded</code> lagen {ms(f.domContentLoadedEventStart - f.domInteractive)}. In dieser Zeit
              laufen <code>defer</code>-Skripte und Module.
            </>
          )}
        </Result>
      }
      details={[
        {
          label: 'Alle Werte',
          content: f ? (
            <>
              <Facts items={FIELDS.map((k) => ({ label: <code>{k}</code>, value: ms(f[k]) }))} />
              <p>Millisekunden seit dem Start der Navigation. Netz, Cache und Gerät verändern jede Zahl.</p>
            </>
          ) : null,
        },
        {
          label: 'Skripte der Seite',
          content: n ? (
            <Facts
              items={[
                { label: 'mit async', value: n.scripts.async },
                { label: 'mit defer', value: n.scripts.defer },
                { label: 'Module', value: n.scripts.module },
                { label: 'blockierend', value: n.scripts.blockierend },
              ]}
            />
          ) : null,
        },
      ]}
    >
      <ul className="lev-bars" aria-label="Zeitpunkte seit dem Start der Navigation">
        {BARS.map((b) => (
          <li key={b.key}>
            <span>{b.label}</span>
            <strong>{f ? ms(f[b.key]) : '…'}</strong>
            <span className="lev-track" aria-hidden="true">
              <span style={{ width: `${f ? (f[b.key] / max) * 100 : 0}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}
