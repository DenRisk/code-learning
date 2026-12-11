'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/csr-ssr-ssg.css';

/*
 * Drei kleine Playgrounds für performance/csr-ssr-ssg. Präfix: rstr-
 * 1. Zeitleisten-Modell: CSR, SSR, SSG, ISR (frisch/abgelaufen), Netz und Serverzeit.
 *    Reine Rechnung mit ausgedachten Modellwerten, keine Messung.
 * 2. Was steht im HTML? Holt das HTML dieser Seite per fetch(location.href) (gleicher Ursprung,
 *    nur lesen) und zählt Text und Überschriften in <main>. Vergleich mit einer festen CSR-Hülle.
 * 3. Entscheidungshilfe: feste Zuordnung von vier Antworten zu einer Faustregel.
 * Keine Anfragen an fremde Server, keine Eingaben werden ausgeführt.
 */

const fmt = (n: number) => Math.round(n).toLocaleString('de-DE');

function Mini({ children }: { children: ReactNode }) {
  return <div className="rstr-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Zeitleisten-Modell                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Strategy = 'csr' | 'ssr' | 'ssg' | 'isr-fresh' | 'isr-stale';
type Net = 'fast' | 'slow';

const STRATEGIES: { value: Strategy; label: string }[] = [
  { value: 'csr', label: 'CSR: leere Hülle + JavaScript' },
  { value: 'ssr', label: 'SSR: HTML pro Request' },
  { value: 'ssg', label: 'SSG: HTML beim Build' },
  { value: 'isr-fresh', label: 'ISR: Cache noch frisch' },
  { value: 'isr-stale', label: 'ISR: Cache abgelaufen' },
];

/** Ausgedachte Modellwerte in ms. rtt: eine Rundreise, html/js: Übertragung der Datei. */
const NET: Record<Net, { rtt: number; html: number; js: number }> = {
  fast: { rtt: 40, html: 20, js: 80 },
  slow: { rtt: 300, html: 150, js: 600 },
};
/** JavaScript ausführen: bei CSR erstes Rendern, bei den anderen Hydration (Modellwert) */
const EXEC = 150;
/** Rendern, nachdem die Daten im Browser angekommen sind (nur CSR, Modellwert) */
const RENDER_AFTER_DATA = 30;

interface Times {
  ttfb: number;
  fcp: number;
  lcp: number;
  interactive: number;
}

function modelTimes(strategy: Strategy, net: Net, server: number): Times {
  const { rtt, html, js } = NET[net];
  if (strategy === 'csr') {
    // Statische Hülle, dann JS holen und ausführen, erst dann Daten anfragen
    const ttfb = rtt;
    const appReady = ttfb + html + rtt + js + EXEC; // „Lädt …“ erscheint
    const lcp = appReady + rtt + server + RENDER_AFTER_DATA;
    return { ttfb, fcp: appReady, lcp, interactive: appReady };
  }
  // SSR rechnet pro Request, SSG und ISR liefern eine fertige Datei aus dem Cache
  const ttfb = strategy === 'ssr' ? rtt + server : rtt;
  const fcp = ttfb + html; // Inhalt steht im HTML
  const interactive = fcp + rtt + js + EXEC; // JS laden und hydrieren
  return { ttfb, fcp, lcp: fcp, interactive };
}

const SERVER_WORK: Record<Strategy, string> = {
  csr: 'nur die Daten-API',
  ssr: 'Daten holen und rendern',
  ssg: 'nichts, lief beim Build',
  'isr-fresh': 'nichts, Seite aus dem Cache',
  'isr-stale': 'einmal neu, im Hintergrund',
};

const FRESHNESS: Record<Strategy, string> = {
  csr: 'live',
  ssr: 'live',
  ssg: 'Stand des letzten Builds',
  'isr-fresh': 'max. ein Intervall alt',
  'isr-stale': 'veraltet, beim nächsten Besuch neu',
};

export function RenderTimelinePlayground() {
  const [strategy, setStrategy] = useState<Strategy>('csr');
  const [net, setNet] = useState<Net>('slow');
  const [server, setServer] = useState(200);

  const t = modelTimes(strategy, net, server);
  // Gemeinsamer Maßstab über alle Strategien, damit der Vergleich ehrlich bleibt
  const max = Math.max(...STRATEGIES.map((s) => modelTimes(s.value, net, server).lcp), ...STRATEGIES.map((s) => modelTimes(s.value, net, server).interactive));
  const rows: { key: keyof Times; label: string; cls: string }[] = [
    { key: 'ttfb', label: 'TTFB', cls: 'rstr-b-ttfb' },
    { key: 'fcp', label: 'FCP', cls: 'rstr-b-fcp' },
    { key: 'lcp', label: 'LCP', cls: 'rstr-b-lcp' },
    { key: 'interactive', label: 'Interaktiv ab', cls: 'rstr-b-int' },
  ];
  const contentBeforeJs = strategy !== 'csr';

  return (
    <Mini>
      <Playground
        title="Wann ist was da?"
        task={<p>Die Zeiten sind berechnet, nicht gemessen.</p>}
        onReset={() => {
          setStrategy('csr');
          setNet('slow');
          setServer(200);
        }}
        controls={
          <>
            <Select label="Strategie" value={strategy} options={STRATEGIES} onChange={setStrategy} />
            <div className="rstr-two">
              <Select
                label="Netz"
                value={net}
                options={[
                  { value: 'fast', label: 'schnell' },
                  { value: 'slow', label: 'langsam' },
                ]}
                onChange={setNet}
              />
              <Slider label="Serverzeit" value={server} min={0} max={1000} step={50} unit=" ms" onChange={setServer} />
            </div>
          </>
        }
        preview={
          <div className="rstr-tl">
            <div className="rstr-tl-bars" role="img" aria-label={`Modell: TTFB ${fmt(t.ttfb)} ms, FCP ${fmt(t.fcp)} ms, LCP ${fmt(t.lcp)} ms, interaktiv ab ${fmt(t.interactive)} ms`}>
              {rows.map((r) => (
                <div key={r.key} className="rstr-tl-row">
                  <span className="rstr-tl-label">{r.label}</span>
                  <span className="rstr-tl-track">
                    <span className={`rstr-tl-bar ${r.cls}`} style={{ width: `${(t[r.key] / max) * 100}%` }} />
                  </span>
                  <span className="rstr-tl-val">{fmt(t[r.key])} ms</span>
                </div>
              ))}
            </div>
            <dl className="rstr-tl-facts">
              <div>
                <dt>Server je Request:</dt>
                <dd>{SERVER_WORK[strategy]}</dd>
              </div>
              <div>
                <dt>Daten:</dt>
                <dd>{FRESHNESS[strategy]}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <p>
            {contentBeforeJs
              ? 'Der Inhalt steht im HTML: FCP = LCP. Bedienbar erst nach JS und Hydration.'
              : 'HTML fast leer. Nach dem JS erscheint „Lädt …“, der Inhalt (LCP) erst nach dem Daten-Request.'}
            {strategy === 'ssr' && ' Die Serverzeit steckt in der TTFB.'}
          </p>
        }
        note="Modell mit ausgedachten Werten, ohne CSS und Bilder."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was steht im HTML?                                                                       */
/* ------------------------------------------------------------------------------------------ */

/** Feste Beispiel-Hülle einer clientseitig gerenderten App (kein echter Abruf) */
const CSR_SHELL = `<!doctype html>
<html lang="de">
<head>
  <title>Shop</title>
  <script type="module" src="/assets/main.js"></script>
</head>
<body>
  <main id="root"></main>
</body>
</html>`;

interface HtmlStats {
  bytes: number;
  chars: number;
  headings: number;
  scripts: number;
  firstHeading: string;
}

/** Zählt sichtbaren Text in <main>, ohne Skripte, Styles und Templates */
function analyze(html: string): HtmlStats {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const main = doc.querySelector('main');
  const scripts = doc.querySelectorAll('script').length;
  const bytes = new Blob([html]).size;
  if (!main) return { bytes, chars: 0, headings: 0, scripts, firstHeading: '' };
  main.querySelectorAll('script, style, template, noscript').forEach((n) => n.remove());
  const text = (main.textContent ?? '').replace(/\s+/g, ' ').trim();
  const h = main.querySelector('h1');
  return {
    bytes,
    chars: text.length,
    headings: main.querySelectorAll('h1, h2, h3').length,
    scripts,
    firstHeading: (h?.textContent ?? '').trim().replace(/[.\s]+$/, ''),
  };
}

const kb = (bytes: number) => `${(bytes / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kB`;

export function HtmlContentPlayground() {
  const [shell, setShell] = useState<HtmlStats | null>(null);
  const [page, setPage] = useState<HtmlStats | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(false);

  useEffect(() => {
    alive.current = true;
    if (typeof DOMParser !== 'undefined') setShell(analyze(CSR_SHELL));
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      // Gleicher Ursprung, nur lesen: das rohe HTML dieser Seite, bevor JavaScript läuft
      const res = await fetch(location.href, { cache: 'no-store' });
      const html = await res.text();
      if (!alive.current) return;
      setPage(analyze(html));
    } catch (e) {
      if (alive.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (alive.current) setBusy(false);
    }
  }, []);

  const rows: { label: string; get: (x: HtmlStats) => string }[] = [
    { label: 'Zeichen Text', get: (x) => fmt(x.chars) },
    { label: 'h1 bis h3', get: (x) => String(x.headings) },
    { label: 'script-Tags', get: (x) => String(x.scripts) },
    { label: 'Größe', get: (x) => kb(x.bytes) },
  ];

  return (
    <Mini>
      <Playground
        title="Was steht im HTML?"
        task={<p>Hol das rohe HTML dieser Seite und vergleich es mit einer typischen CSR-Hülle.</p>}
        onReset={() => {
          setPage(null);
          setError(null);
        }}
        controls={
          <button type="button" className="btn btn-primary rstr-btn" onClick={load} disabled={busy}>
            {busy ? 'Lädt …' : page ? 'Noch einmal holen' : 'HTML dieser Seite holen'}
          </button>
        }
        preview={
          <table className="rstr-cmp">
            <thead>
              <tr>
                <th scope="col">In main</th>
                <th scope="col">CSR-Hülle</th>
                <th scope="col">Diese Seite</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td>{shell ? r.get(shell) : '…'}</td>
                  <td>{page ? r.get(page) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        result={
          error ? (
            <p>Abruf fehlgeschlagen: {error}</p>
          ) : page ? (
            <p>
              Schon im HTML: {fmt(page.chars)} Zeichen Text und {page.headings} Überschriften
              {page.firstHeading ? ` wie „${page.firstHeading}“` : ''}. Das sieht auch ein Bot ohne JavaScript.
            </p>
          ) : (
            <p>Die CSR-Hülle (festes Beispiel) hat ein leeres main. Den Text baut erst JavaScript.</p>
          )
        }
        note="Gezählt mit DOMParser, der keine Skripte ausführt."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Entscheidungshilfe                                                                       */
/* ------------------------------------------------------------------------------------------ */

type YesNo = 'ja' | 'nein';
type Change = 'deploy' | 'minuten' | 'staendig';
type Interactivity = 'wenig' | 'viel';

interface Advice {
  strategy: string;
  reason: string;
  example: string;
}

function advise(personal: YesNo, change: Change, seo: YesNo, interactivity: Interactivity): Advice {
  if (personal === 'ja') {
    if (interactivity === 'viel') {
      return {
        strategy: 'CSR-Hülle mit Skeleton',
        reason: 'Die Hülle ist für alle gleich und kommt statisch vom CDN. Die Daten jeder Person lädt der Browser nach.',
        example: 'Web-App hinter dem Login, z.B. Mail oder Editor',
      };
    }
    return {
      strategy: 'SSR, oder CSR mit Skeleton',
      reason: 'Personalisiertes HTML lässt sich nicht vorab bauen und nicht für alle cachen. SSR bringt den Inhalt im ersten HTML, kostet aber Server pro Request.',
      example: 'Persönliches Dashboard, Kontoübersicht',
    };
  }
  if (seo === 'nein' && interactivity === 'viel') {
    return {
      strategy: 'CSR-Hülle',
      reason: 'Kein Suchtreffer nötig, die Seite lebt von Interaktion. Eine statische Hülle plus JavaScript reicht.',
      example: 'Öffentliches Werkzeug, z.B. Bildbearbeitung im Browser',
    };
  }
  if (change === 'deploy') {
    return {
      strategy: 'SSG',
      reason: 'Alle sehen dasselbe, und es ändert sich nur mit einem neuen Deploy. Fertiges HTML vom CDN ist am schnellsten und billigsten.',
      example: 'Marketing-Seite, Doku, Blog, diese Lernseite',
    };
  }
  if (change === 'minuten') {
    return {
      strategy: 'ISR / Revalidierung',
      reason: 'Statisch und cachebar, wird aber nach einem Intervall oder auf Signal neu erzeugt. Kurz veraltete Daten sind hier in Ordnung.',
      example: 'Produktliste mit Preisen, Nachrichtenübersicht',
    };
  }
  return seo === 'ja'
    ? {
        strategy: 'SSR',
        reason: 'Jeder Request braucht den aktuellen Stand, und der soll im HTML stehen. Ein CDN kann das HTML höchstens sehr kurz cachen.',
        example: 'Suchergebnisse, Seite mit Live-Verfügbarkeit',
      }
    : {
        strategy: 'SSG + Live-Daten im Client',
        reason: 'Der Rahmen ist für alle gleich und statisch. Nur der Teil, der sich ständig ändert, kommt per fetch im Browser.',
        example: 'Statusseite, Spielstand-Ticker',
      };
}

export function StrategyHelperPlayground() {
  const [personal, setPersonal] = useState<YesNo>('nein');
  const [change, setChange] = useState<Change>('deploy');
  const [seo, setSeo] = useState<YesNo>('ja');
  const [interactivity, setInteractivity] = useState<Interactivity>('wenig');
  const a = useMemo(() => advise(personal, change, seo, interactivity), [personal, change, seo, interactivity]);
  const yesNo = [
    { value: 'ja', label: 'ja' },
    { value: 'nein', label: 'nein' },
  ] as const;

  return (
    <Mini>
      <Playground
        title="Welche Strategie passt?"
        task={<p>Beantworte vier Fragen zu einer Seite. Das Ergebnis ist eine Faustregel.</p>}
        onReset={() => {
          setPersonal('nein');
          setChange('deploy');
          setSeo('ja');
          setInteractivity('wenig');
        }}
        controls={
          <div className="rstr-two">
            <Segmented label="Pro Person?" value={personal} options={yesNo} onChange={setPersonal} />
            <Segmented label="SEO wichtig?" value={seo} options={yesNo} onChange={setSeo} />
            <Select
              label="Änderungen"
              value={change}
              options={[
                { value: 'deploy', label: 'beim Deploy' },
                { value: 'minuten', label: 'alle paar Min.' },
                { value: 'staendig', label: 'ständig' },
              ]}
              onChange={setChange}
            />
            <Segmented
              label="Interaktivität"
              value={interactivity}
              options={[
                { value: 'wenig', label: 'wenig' },
                { value: 'viel', label: 'viel' },
              ]}
              onChange={setInteractivity}
            />
          </div>
        }
        preview={
          <div className="rstr-advice" aria-live="polite">
            <p className="rstr-advice-kicker">Faustregel</p>
            <p className="rstr-advice-name">{a.strategy}</p>
            <p className="rstr-advice-ex">Typisch für: {a.example}</p>
          </div>
        }
        result={<p>{a.reason}</p>}
      />
    </Mini>
  );
}
