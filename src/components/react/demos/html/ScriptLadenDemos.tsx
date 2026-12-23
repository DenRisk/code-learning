'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { LadeZeitleiste, ms, type TimeBar, type TimeRow } from './LadeZeitleiste';
import '../../../../styles/demos/script-laden.css';

// Fünf kleine Demos zu html/script-laden.
// ScriptOrderDemo misst echt in einem iframe. Die anderen vier rechnen mit einem einfachen Modell:
// Ein statischer Host kann keine langsamen Antworten erzeugen.

/* ---------- Das Modell ---------- */

type SimMode = 'classic' | 'defer' | 'async' | 'module' | 'moduleasync' | 'dynamic' | 'dynamicordered';

interface SimScript {
  id: string;
  mode: SimMode;
  /** Stelle im HTML, in Millisekunden Lesezeit. Reihenfolge im Array = Reihenfolge im HTML. */
  at: number;
  /** Downloadzeit. 0 = Inline-Skript */
  dl: number;
  /** Zusätzliche Zeit für Importe (nur Module) */
  imports?: number;
}
interface SimCfg {
  scripts: SimScript[];
  /** Zeit, um das ganze HTML zu lesen */
  parse: number;
  /** Ausführung je Skript */
  exec: number;
  /** Bis wann ein Stylesheet Skripte aufhält. 0 = gar nicht */
  cssEnd?: number;
  scanner?: boolean;
}
interface SimOutScript {
  start: number;
  loaded: number;
  /** Ende des eigenen Downloads, danach folgen die Importe */
  own: number;
  run: number;
  end: number;
}
interface SimOut {
  scripts: Record<string, SimOutScript>;
  /** Abschnitte, in denen der Parser liest */
  parsing: TimeBar[];
  parseEnd: number;
  dcl: number;
}

/** 1 Schritt = 1 ms. Ein Hauptthread, der entweder liest oder ein Skript ausführt. */
function simulate({ scripts, parse, exec, cssEnd = 0, scanner = true }: SimCfg): SimOut {
  const out = scripts.map(() => ({ start: -1, loaded: -1, own: -1, run: -1, end: -1 }));
  const fetchStart = (i: number, t: number) => {
    if (out[i].start >= 0) return;
    out[i].start = t;
    out[i].own = t + scripts[i].dl;
    out[i].loaded = out[i].own + (scripts[i].imports ?? 0);
  };
  const ready = (i: number, t: number) => out[i].start >= 0 && out[i].loaded <= t;
  const run = (i: number, t: number) => {
    out[i].run = t;
    out[i].end = t + exec;
    return t + exec;
  };
  const deferred: number[] = [];
  const asap: number[] = [];
  const ordered: number[] = [];
  const parsing: TimeBar[] = [];
  let progress = 0;
  let next = 0;
  let blockedOn = -1;
  let parseEnd = -1;
  let dcl = -1;
  let t = 0;
  while (t < 20000) {
    // async und eingefügte Skripte laufen, sobald sie da sind, auch mitten im Lesen
    const first = asap.filter((i) => ready(i, t)).sort((a, b) => out[a].loaded - out[b].loaded)[0];
    if (first !== undefined) {
      asap.splice(asap.indexOf(first), 1);
      t = run(first, t);
      continue;
    }
    if (ordered.length > 0 && ready(ordered[0], t)) {
      t = run(ordered.shift() as number, t);
      continue;
    }
    if (blockedOn >= 0) {
      if (ready(blockedOn, t) && t >= cssEnd) {
        t = run(blockedOn, t);
        blockedOn = -1;
      } else t += 1;
      continue;
    }
    if (parseEnd < 0) {
      while (next < scripts.length && scripts[next].at <= progress && blockedOn < 0) {
        const i = next;
        next += 1;
        const mode = scripts[i].mode;
        fetchStart(i, t);
        if (mode === 'classic') {
          blockedOn = i;
          // Der Preload Scanner liest voraus. Per JS eingefügte Skripte sieht er nicht.
          if (scanner) scripts.forEach((s, k) => k > i && !s.mode.startsWith('dynamic') && fetchStart(k, t));
        } else if (mode === 'defer' || mode === 'module') deferred.push(i);
        else if (mode === 'dynamicordered') ordered.push(i);
        else asap.push(i);
      }
      if (blockedOn >= 0) continue;
      if (progress >= parse) {
        parseEnd = t;
        continue;
      }
      const last = parsing[parsing.length - 1];
      if (last && last.to === t) last.to = t + 1;
      else parsing.push({ kind: 'lesen', from: t, to: t + 1 });
      progress += 1;
      t += 1;
      continue;
    }
    if (deferred.length > 0) {
      if (ready(deferred[0], t) && t >= cssEnd) t = run(deferred.shift() as number, t);
      else t += 1;
      continue;
    }
    if (dcl < 0) dcl = t;
    if (asap.length === 0 && ordered.length === 0) break;
    t += 1;
  }
  return { scripts: Object.fromEntries(scripts.map((s, i) => [s.id, out[i]])), parsing, parseEnd, dcl };
}

/** Zeile „Parser“: Abschnitte mit Lesen, dazwischen Warten */
function parserRow(sim: SimOut): TimeRow {
  const bars: TimeBar[] = [];
  let t = 0;
  for (const p of sim.parsing) {
    bars.push({ kind: 'warten', from: t, to: p.from }, p);
    t = p.to;
  }
  return { name: 'Parser', bars };
}
const parserIdle = (sim: SimOut) => sim.parseEnd - sim.parsing.reduce((s, p) => s + p.to - p.from, 0);

function scriptRow(name: string, s: SimOutScript): TimeRow {
  return {
    name,
    bars: [
      { kind: 'laden', from: s.start, to: s.own },
      { kind: 'importe', from: s.own, to: s.loaded },
      { kind: 'warten', from: s.loaded, to: s.run },
      { kind: 'laufen', from: s.run, to: s.end },
    ],
  };
}

const PARSE = 600;
const EXEC = 120;
const HEAD = 30;

const modelNote = (extra: ReactNode) => (
  <p>
    Gerechnet, nicht gemessen: Das ganze HTML zu lesen dauert {PARSE} ms, jedes Skript läuft {EXEC} ms. {extra} Echte Browser
    lesen in Häppchen, und Downloads teilen sich die Leitung.
  </p>
);

/* ---------- 1. Wann lädt, wann läuft es? (Modell) ---------- */

type LoadMode = 'classic' | 'defer' | 'async' | 'module' | 'moduleasync';
const LOAD_OPTIONS: { value: LoadMode; label: string }[] = [
  { value: 'classic', label: 'ohne Attribut' },
  { value: 'defer', label: 'defer' },
  { value: 'async', label: 'async' },
  { value: 'module', label: 'type="module"' },
  { value: 'moduleasync', label: 'type="module" async' },
];
const LOAD_ATTR: Record<LoadMode, string> = {
  classic: '',
  defer: ' defer',
  async: ' async',
  module: ' type="module"',
  moduleasync: ' type="module" async',
};
const BUTTON_AT = 300;
const IMPORTS = 200;

export function ScriptLoadDemo() {
  const [mode, setMode] = useState<LoadMode>('classic');
  const [dl, setDl] = useState(400);
  const isModule = mode === 'module' || mode === 'moduleasync';
  const sim = simulate({ parse: PARSE, exec: EXEC, scripts: [{ id: 'app', mode, at: HEAD, dl, imports: isModule ? IMPORTS : 0 }] });
  const app = sim.scripts.app;
  const read = sim.parsing.reduce((s, p) => s + Math.max(0, Math.min(p.to, app.run) - p.from), 0);
  const found = read >= BUTTON_AT;

  return (
    <MiniPlayground
      title="Findet app.js den Button?"
      task="Stell defer ein. Nimm danach async und ändere die Ladezeit."
      onReset={() => {
        setMode('classic');
        setDl(400);
      }}
      controls={
        <>
          <Select label="<script src> im head" value={mode} options={LOAD_OPTIONS} onChange={setMode} />
          <Slider label="app.js lädt" value={dl} min={100} max={1000} step={100} unit=" ms" onChange={setDl} />
        </>
      }
      result={
        mode === 'classic'
          ? 'Der Parser wartet auf app.js. Das Skript läuft, bevor der Button gelesen ist.'
          : mode === 'async' || mode === 'moduleasync'
            ? `Das Skript läuft, sobald es da ist. Diesmal ist der Button ${found ? 'schon' : 'noch nicht'} gelesen.`
            : 'Der Parser liest ohne Pause. Das Skript läuft danach und findet den Button immer.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<head>\n  <script src="app.js"${LOAD_ATTR[mode]}>\n  </script>\n</head>\n<body>\n  <button id="buy">Kaufen</button>\n</body>`}
            />
          ),
        },
        {
          label: 'Modell',
          content: modelNote(
            <>
              Den Button erreicht der Parser nach {BUTTON_AT} ms Lesezeit. Die Importe eines Moduls brauchen {IMPORTS} ms extra.
            </>,
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: Parser und app.js"
        max={1800}
        rows={[parserRow(sim), scriptRow('app.js', app)]}
        marks={[{ label: 'DOMContentLoaded', at: sim.dcl }]}
      />
      <Facts
        items={[
          { label: 'Parser steht still', value: ms(parserIdle(sim)) },
          { label: 'Button schon gelesen?', value: found ? 'ja' : 'nein: null', tone: found ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Reihenfolge (echt gemessen) ---------- */

// Sicherheitsregeln dieser Demo:
// - Im iframe laufen nur die festen Skripte unten. Der Regler wählt nur zwischen festen Bausteinen.
// - sandbox="allow-scripts" OHNE allow-same-origin: Das Dokument hat eine opake Herkunft und kommt
//   weder an diese Seite noch an ihren Speicher.
// - Die Seite nimmt nur Nachrichten an, deren event.source das contentWindow genau dieses iframes ist.
// - Externe Skripte sind data:-URLs. Module vom eigenen Server bräuchten aus einem opaken Dokument einen
//   CORS-Header, den der Dev-Server nicht schickt.

type OrderMode = 'module' | 'moduleasync' | 'async' | 'classic';
const ORDER_OPTIONS: { value: OrderMode; label: string }[] = [
  { value: 'module', label: 'type="module"' },
  { value: 'moduleasync', label: 'type="module" async' },
  { value: 'async', label: 'async' },
  { value: 'classic', label: 'ohne Attribut' },
];
const ORDER_ATTR: Record<OrderMode, string> = {
  module: ' type="module"',
  moduleasync: ' type="module" async',
  async: ' async',
  classic: '',
};
/** Was sicher ist. b fehlt, wenn sein Platz offen ist. */
const ORDER_EXPECT: Record<OrderMode, string[]> = {
  module: ['inline', 'a', 'b', 'c', 'dcl', 'load'],
  moduleasync: ['inline', 'a', 'c', 'dcl', 'load'],
  async: ['inline', 'a', 'c', 'dcl', 'load'],
  classic: ['b', 'inline', 'a', 'c', 'dcl', 'load'],
};
const STEP_NAME: Record<string, string> = {
  a: 'a.js',
  b: 'b.js',
  c: 'c.js',
  inline: 'inline',
  dcl: 'DOMContentLoaded',
  load: 'load',
};

interface Entry {
  id: string;
  rs: string;
  cs: boolean;
}

const HELPER = `(function () {
  var PARENT = __PARENT__;
  function send(id) {
    parent.postMessage({ lab: 'sl', id: id, rs: document.readyState, cs: !!document.currentScript }, PARENT);
  }
  window.__log = send;
  document.addEventListener('DOMContentLoaded', function () { send('dcl'); });
  window.addEventListener('load', function () { send('load'); });
})();`;

function orderDoc(mode: OrderMode, origin: string) {
  const tag = (id: string, attr: string) => `<script src="data:text/javascript,__log('${id}')"${attr}></script>`;
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Testseite</title>
<script>${HELPER.replace('__PARENT__', JSON.stringify(origin))}</script>
${tag('a', ' defer')}
${tag('b', ORDER_ATTR[mode])}
${tag('c', ' defer')}
<script>__log('inline')</script>
</head><body><p>Testseite</p></body></html>`;
}

export function ScriptOrderDemo() {
  const [mode, setMode] = useState<OrderMode>('module');
  const [run, setRun] = useState(0);
  const [origin, setOrigin] = useState('');
  const [result, setResult] = useState<{ mode: OrderMode; entries: Entry[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => setOrigin(window.location.origin), []);

  // Pro Lauf ein neues iframe. „load“ ist immer die letzte Meldung.
  useEffect(() => {
    if (!origin) return;
    let entries: Entry[] = [];
    setFailed(false);
    const timer = window.setTimeout(() => setFailed(true), 4000);
    const onMessage = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const d = event.data as Record<string, unknown> | null;
      if (!d || d.lab !== 'sl' || typeof d.id !== 'string' || !(d.id in STEP_NAME) || entries.length > 10) return;
      entries = [...entries, { id: d.id, rs: String(d.rs).slice(0, 12), cs: d.cs === true }];
      if (d.id === 'load') {
        window.clearTimeout(timer);
        setFailed(false);
        setResult({ mode, entries });
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
  }, [origin, mode, run]);

  const open = mode === 'async' || mode === 'moduleasync';
  const current = result?.mode === mode ? result : null;
  const fits = (entries: Entry[]) => {
    const seq = entries.map((e) => e.id);
    const fixed = open ? seq.filter((x) => x !== 'b') : seq;
    return fixed.join() === ORDER_EXPECT[mode].join() && seq.includes('b') && seq.indexOf('b') < seq.indexOf('load');
  };

  return (
    <MiniPlayground
      title="In welcher Reihenfolge laufen sie?"
      task="a.js und c.js haben defer. Ändere b.js und sag vorher, wo es landet."
      onReset={() => {
        setMode('module');
        setRun((r) => r + 1);
      }}
      controls={<Select label="b.js" value={mode} options={ORDER_OPTIONS} onChange={setMode} />}
      result={
        failed ? (
          'Die Testseite hat sich nicht gemeldet. Probier „Neu messen“.'
        ) : current && !fits(current.entries) ? (
          'Dein Browser weicht von der erwarteten Reihenfolge ab.'
        ) : open ? (
          <>
            <code>b.js</code> hat keinen festen Platz. Sicher ist nur: Es läuft vor <code>load</code>.
          </>
        ) : mode === 'classic' ? (
          <>
            Der Parser wartet auf <code>b.js</code>. Darum läuft es sogar vor dem Inline-Skript.
          </>
        ) : (
          <>
            Das Modul steht in derselben Liste wie <code>defer</code>. Die Reihenfolge ist immer a, b, c.
          </>
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: current ? (
            <>
              <Facts items={current.entries.map((e) => ({ label: STEP_NAME[e.id], value: e.rs }))} />
              <p>
                Rechts steht <code>document.readyState</code>. <code>document.currentScript</code> war bei{' '}
                {current.entries
                  .filter((e) => e.id !== 'dcl' && e.id !== 'load' && !e.cs)
                  .map((e) => STEP_NAME[e.id])
                  .join(', ') || 'keinem Skript'}{' '}
                <code>null</code>.
              </p>
            </>
          ) : (
            <p>Misst …</p>
          ),
        },
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<script src="a.js" defer></script>\n<script src="b.js"${ORDER_ATTR[mode]}></script>\n<script src="c.js" defer></script>\n<script>\n  console.log('inline');\n</script>`}
            />
          ),
        },
      ]}
    >
      <ol className="sl-steps" aria-label="Gemessene Reihenfolge">
        {current ? (
          current.entries.map((e) => (
            <li key={e.id} className="sl-step" data-event={e.id === 'dcl' || e.id === 'load'} data-open={open && e.id === 'b'}>
              {STEP_NAME[e.id]}
              {open && e.id === 'b' && <span className="sl-open">Platz offen</span>}
            </li>
          ))
        ) : (
          <li className="sl-step">Misst …</li>
        )}
      </ol>
      <button type="button" className="btn btn-ghost sl-btn" onClick={() => setRun((r) => r + 1)}>
        Neu messen
      </button>
      <div className="sl-frame" inert>
        {origin && (
          <iframe key={`${mode}-${run}`} ref={frame} title="Testseite mit vier festen Skripten" sandbox="allow-scripts" srcDoc={orderDoc(mode, origin)} />
        )}
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Per JavaScript eingefügt (Modell) ---------- */

export function ScriptInsertDemo() {
  const [ordered, setOrdered] = useState(false);
  const [lib, setLib] = useState(600);
  const mode = ordered ? 'dynamicordered' : 'dynamic';
  const sim = simulate({
    parse: 0,
    exec: EXEC,
    scripts: [
      { id: 'lib', mode, at: 0, dl: lib },
      { id: 'app', mode, at: 0, dl: 350 },
    ],
  });
  const ok = sim.scripts.lib.run < sim.scripts.app.run;
  const waits = sim.scripts.app.run - sim.scripts.app.loaded;
  return (
    <MiniPlayground
      title="Wer ist zuerst dran: lib.js oder app.js?"
      task="Mach lib.js schneller und wieder langsamer. Schalte danach async = false ein."
      onReset={() => {
        setOrdered(false);
        setLib(600);
      }}
      controls={
        <>
          <Slider label="lib.js lädt" value={lib} min={100} max={800} step={100} unit=" ms" onChange={setLib} />
          <Toggle label="s.async = false" checked={ordered} onChange={setOrdered} />
        </>
      }
      result={
        !ok
          ? 'app.js ist schneller geladen und läuft zuerst. Es findet lib.js nicht.'
          : ordered
            ? waits > 0
              ? 'Beide laden zugleich. app.js wartet, bis lib.js gelaufen ist.'
              : 'Beide laden zugleich und laufen in der Reihenfolge, in der du sie einfügst.'
            : 'Diesmal klappt es, weil lib.js schneller geladen ist. Verlassen kannst du dich darauf nicht.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="text"
              label="Aktuelles JavaScript"
              code={`for (const url of ['/lib.js', '/app.js']) {\n  const s =\n    document.createElement('script');\n  s.src = url;\n${ordered ? '  s.async = false;\n' : ''}  document.head.append(s);\n}`}
            />
          ),
        },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: <code>app.js</code> lädt immer 350 ms, jedes Skript läuft {EXEC} ms.
            </p>
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: lib.js und app.js"
        max={1100}
        rows={[scriptRow('lib.js', sim.scripts.lib), scriptRow('app.js', sim.scripts.app)]}
      />
      <Facts items={[{ label: 'app.js findet lib.js?', value: ok ? 'ja' : 'nein, Fehler', tone: ok ? 'good' : 'bad' }]} />
    </MiniPlayground>
  );
}

/* ---------- 4. Stylesheet hält Skripte auf (Modell) ---------- */

type CssMode = 'inline' | 'defer' | 'async';
const CSS_OPTIONS: { value: CssMode; label: string }[] = [
  { value: 'inline', label: 'inline' },
  { value: 'defer', label: 'defer' },
  { value: 'async', label: 'async' },
];
const CSS_DL = 800;

export function ScriptCssDemo() {
  const [mode, setMode] = useState<CssMode>('inline');
  const [print, setPrint] = useState(false);
  const sim = simulate({
    parse: PARSE,
    exec: EXEC,
    cssEnd: print ? 0 : CSS_DL,
    scripts: [{ id: 's', mode: mode === 'inline' ? 'classic' : mode, at: HEAD, dl: mode === 'inline' ? 0 : 200 }],
  });
  const s = sim.scripts.s;
  return (
    <MiniPlayground
      title="Wartet das Skript auf app.css?"
      task="Probier alle drei Arten. Schalte danach media auf print."
      onReset={() => {
        setMode('inline');
        setPrint(false);
      }}
      controls={
        <>
          <Segmented label="Skript nach dem Stylesheet" value={mode} options={CSS_OPTIONS} onChange={setMode} />
          <Toggle label='app.css mit media="print"' checked={print} onChange={setPrint} />
        </>
      }
      result={
        print
          ? 'Das Stylesheet gilt am Bildschirm nicht. Es lädt trotzdem, aber niemand wartet darauf.'
          : mode === 'inline'
            ? 'Das Skript muss nichts laden und wartet trotzdem auf app.css. Der Parser wartet mit.'
            : mode === 'defer'
              ? 'Der Parser liest durch. Das Skript ist längst da, wartet aber auf app.css.'
              : 'async wartet nicht auf das Stylesheet. Es läuft, sobald es geladen ist.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<link rel="stylesheet" href="app.css"${print ? '\n      media="print"' : ''}>\n${mode === 'inline' ? "<script>\n  console.log('läuft');\n</script>" : `<script src="app.js" ${mode}></script>`}`}
            />
          ),
        },
        { label: 'Modell', content: modelNote(<>app.css lädt {CSS_DL} ms, app.js 200 ms.</>) },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: Parser, Stylesheet und Skript"
        max={1600}
        rows={[parserRow(sim), { name: 'app.css', bars: [{ kind: 'laden', from: 0, to: CSS_DL }] }, scriptRow('Skript', s)]}
      />
      <Facts
        items={[
          { label: 'Skript wartet auf app.css', value: ms(s.run >= CSS_DL && !print ? s.run - Math.max(s.loaded, mode === 'defer' ? sim.parseEnd : 0) : 0) },
          { label: 'Parser steht still', value: ms(parserIdle(sim)) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 5. Preload Scanner (Modell) ---------- */

export function ScriptScannerDemo() {
  const [scanner, setScanner] = useState(true);
  const [where, setWhere] = useState<'html' | 'js'>('html');
  const sim = simulate({
    parse: PARSE,
    exec: EXEC,
    scanner,
    scripts: [
      { id: 'a', mode: 'classic', at: HEAD, dl: 500 },
      { id: 'b', mode: where === 'html' ? 'classic' : 'dynamic', at: 330, dl: 500 },
    ],
  });
  const early = scanner && where === 'html';
  return (
    <MiniPlayground
      title="Wann startet der Download von b.js?"
      task="a.js hält den Parser an. Schalte den Preload Scanner aus und wieder ein."
      onReset={() => {
        setScanner(true);
        setWhere('html');
      }}
      controls={
        <>
          <Toggle label="Preload Scanner" checked={scanner} onChange={setScanner} />
          <Segmented
            label="b.js steht"
            value={where}
            options={[
              { value: 'html', label: 'im HTML' },
              { value: 'js', label: 'per JS eingefügt' },
            ]}
            onChange={setWhere}
          />
        </>
      }
      result={
        early
          ? 'Der Scanner findet b.js im HTML. Es lädt schon, während der Parser noch auf a.js wartet.'
          : where === 'js'
            ? `Im HTML steht b.js nicht. Der Download beginnt erst, wenn dein Code läuft${scanner ? ', auch mit Scanner' : ''}.`
            : 'Ohne Scanner lädt b.js erst, wenn der Parser dort ankommt. Er wartet ein zweites Mal.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<head>\n  <script src="a.js"></script>\n</head>\n<body>\n  <h1>Shop</h1>\n${
                where === 'html'
                  ? '  <script src="b.js"></script>'
                  : "  <script>\n    const s =\n      document.createElement('script');\n    s.src = 'b.js';\n    document.head.append(s);\n  </script>"
              }\n</body>`}
            />
          ),
        },
        { label: 'Modell', content: modelNote(<>Beide Dateien laden je 500 ms.</>) },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: Parser, a.js und b.js"
        max={1900}
        rows={[parserRow(sim), scriptRow('a.js', sim.scripts.a), scriptRow('b.js', sim.scripts.b)]}
      />
      <Facts
        items={[
          { label: 'b.js startet nach', value: ms(sim.scripts.b.start) },
          { label: 'Parser fertig nach', value: ms(sim.parseEnd) },
        ]}
      />
    </MiniPlayground>
  );
}
