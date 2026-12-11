'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/performance-best-practices.css';

/*
 * Zwei kleine Playgrounds für performance/performance-best-practices.
 * 1. Regel-Finder: Situation wählen, die passenden Regeln mit Link zur Lektion sehen.
 * 2. Vorher/Nachher: Beispiel wählen, „besser“ einschalten, Ergebnis und gerechneten Wert sehen.
 * Alles fester Inhalt. Die Zahlen sind Rechnungen mit Beispielwerten, keine Messung.
 */

function Mini({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`pbp-mini ${className}`}>{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Regel-Finder                                                                            */
/* ------------------------------------------------------------------------------------------ */

interface Rule {
  n: number;
  text: string;
  why: string;
  href: string;
  link: string;
}

const R = {
  feld: { n: 1, text: 'Erst Felddaten ansehen', href: '/performance/metriken-lab-feld/', link: 'Labor und Feld' },
  labor: { n: 2, text: 'Im Labor gebremst messen', href: '/performance/devtools-performance/', link: 'Performance-Panel' },
  parallel: { n: 3, text: 'Ketten flach machen', href: '/performance/waterfalls-prioritaeten/', link: 'Waterfalls' },
  cache: { n: 4, text: 'Hash im Namen, lange cachen', href: '/performance/cache-busting/', link: 'Cache Busting' },
  lcp: { n: 5, text: 'Das LCP-Bild früh laden', href: '/performance/lcp-bild-layout-shifts/', link: 'LCP-Bild' },
  platz: { n: 6, text: 'Platz reservieren', href: '/performance/lcp-bild-layout-shifts/', link: 'Layout Shifts' },
  bytes: { n: 7, text: 'Nur nötige Bytes', href: '/performance/bildformate/', link: 'Bildformate' },
  yield: { n: 8, text: 'Rückmeldung zuerst, dann yielden', href: '/performance/inp-verbessern/', link: 'INP verbessern' },
  fremd: { n: 9, text: 'Fremde Skripte später laden', href: '/performance/third-party-skripte/', link: 'Drittanbieter' },
  budget: { n: 11, text: 'Kleines Startpaket mit Budget', href: '/performance/bundle-groesse/', link: 'Bundle-Größe' },
  split: { n: 12, text: 'Unsichtbares später laden', href: '/performance/code-splitting/', link: 'Code Splitting' },
  render: { n: 13, text: 'Rendering pro Route wählen', href: '/performance/csr-ssr-ssg/', link: 'CSR, SSR, SSG' },
  hydr: { n: 13, text: 'Wenig hydrieren', href: '/performance/hydration-streaming/', link: 'Hydration' },
  abort: { n: 14, text: 'Alte Requests abbrechen', href: '/performance/requests-planen/', link: 'Requests planen' },
  liste: { n: 15, text: 'Nur zeigen, was sichtbar ist', href: '/performance/grosse-datenmengen/', link: 'Große Listen' },
  warten: { n: 16, text: 'Wartezeit gestalten', href: '/performance/gefuehlte-performance/', link: 'Gefühlte Performance' },
} as const;

type RuleKey = keyof typeof R;

interface Situation {
  id: string;
  label: string;
  rules: [RuleKey, string][];
}

const SITUATIONS: Situation[] = [
  {
    id: 'produkt',
    label: 'Produktseite mit großem Bild',
    rules: [
      ['lcp', 'Das große Bild oben ist meist das LCP-Element: im HTML, nicht lazy, fetchpriority="high".'],
      ['platz', 'width und height an jedes Bild, damit beim Laden nichts springt.'],
      ['bytes', 'Bild so groß wie angezeigt, als AVIF oder WebP.'],
      ['render', 'Inhalt für alle gleich? Dann statisch erzeugen.'],
    ],
  },
  {
    id: 'suche',
    label: 'Suchfeld mit Vorschlägen',
    rules: [
      ['abort', 'Debounce spart Requests. Die alte Suche trotzdem abbrechen, sonst überschreibt sie die neue.'],
      ['yield', 'Das Feld zeigt jede Taste sofort. Teure Arbeit kommt danach.'],
      ['warten', 'Dauert es länger, einen kleinen Spinner neben dem Feld zeigen.'],
    ],
  },
  {
    id: 'liste',
    label: 'Liste mit 5000 Einträgen',
    rules: [
      ['liste', 'Filtern und Seiten auf dem Server. Mehr-laden-Button oder Virtualisierung statt 5000 Zeilen im DOM.'],
      ['yield', 'Muss doch viel gerechnet werden: in Häppchen von etwa 50 ms.'],
      ['warten', 'Beim Nachladen einen Skeleton in der Höhe der neuen Zeilen zeigen.'],
    ],
  },
  {
    id: 'deploy',
    label: 'Neue Version ausliefern',
    rules: [
      ['cache', 'Neue Dateien bekommen neue Namen. HTML mit no-cache zeigt sofort darauf.'],
      ['budget', 'Ein Budget im Build meldet, wenn das Startpaket wächst.'],
      ['feld', 'Nach dem Deploy in den Felddaten prüfen, ob es wirklich besser wurde.'],
    ],
  },
  {
    id: 'widget',
    label: 'Chat oder Video einbinden',
    rules: [
      ['fremd', 'Eine Fassade zeigt erst ein Bild mit Button. Der Klick lädt den echten Player.'],
      ['platz', 'Platz mit aspect-ratio reservieren, sonst springt der Inhalt.'],
      ['split', 'Den Code dafür per import() erst beim Klick laden.'],
    ],
  },
  {
    id: 'traege',
    label: 'Ein Button reagiert träge',
    rules: [
      ['labor', 'Mit gedrosselter CPU aufnehmen und die größte Self Time suchen.'],
      ['yield', 'Erst die sichtbare Rückmeldung, dann den Rest in neuen Tasks.'],
      ['hydr', 'Bei SSR: Vor der Hydration reagiert der Button noch gar nicht.'],
    ],
  },
  {
    id: 'spa',
    label: 'Neue App mit vielen Seiten',
    rules: [
      ['render', 'Pro Route entscheiden: statisch, Server oder Browser.'],
      ['split', 'Nach Route teilen, Dialoge und Editoren erst bei Bedarf.'],
      ['budget', 'ES-Module und gezielte Importe, damit Tree Shaking wirkt.'],
      ['feld', 'Von Anfang an Felddaten sammeln, z.B. mit web-vitals.'],
    ],
  },
];

export function RuleFinderPlayground() {
  const [id, setId] = useState(SITUATIONS[0].id);
  const sit = SITUATIONS.find((s) => s.id === id) ?? SITUATIONS[0];
  const rules: (Rule & { key: string })[] = sit.rules.map(([k, why]) => ({ ...R[k], why, key: k }));

  return (
    <Mini>
      <Playground
        title="Welche Regeln zählen hier?"
        task={<p>Wähl eine Situation. Du siehst die Regeln dieser Seite, die dort am meisten bringen.</p>}
        onReset={() => setId(SITUATIONS[0].id)}
        controls={
          <Select
            label="Situation"
            value={id}
            options={SITUATIONS.map((s) => ({ value: s.id, label: s.label }))}
            onChange={setId}
          />
        }
        previewLabel="Regeln"
        preview={
          <ol className="pbp-rules" aria-live="polite">
            {rules.map((r) => (
              <li key={`${sit.id}-${r.key}`} className="pbp-rule">
                <span className="pbp-num" aria-hidden="true">
                  {r.n}
                </span>
                <div>
                  <p className="pbp-rule-title">
                    <span className="pbp-sr">Regel {r.n}: </span>
                    {r.text}
                  </p>
                  <p className="pbp-rule-why">
                    {r.why} <Link href={r.href}>{r.link}</Link>
                  </p>
                </div>
              </li>
            ))}
          </ol>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Vorher/Nachher                                                                          */
/* ------------------------------------------------------------------------------------------ */

type CaseId = 'requests' | 'longtask' | 'cache' | 'image';

const CASES: { value: CaseId; label: string }[] = [
  { value: 'requests', label: 'Requests' },
  { value: 'longtask', label: 'Lange Schleife' },
  { value: 'cache', label: 'Zweiter Besuch' },
  { value: 'image', label: 'Bild ohne Maße' },
];

const CODE: Record<CaseId, [string, string]> = {
  requests: [
    'for (const id of ids) {\n  items.push(await get(id));\n}',
    'const items = await Promise.all(\n  ids.map((id) => get(id)));',
  ],
  longtask: [
    'for (const item of items) process(item);',
    'for (const item of items) {\n  process(item);\n  await yieldEvery50ms(); // neue Task\n}',
  ],
  cache: [
    'index.html, app.js, styles.css, …\n→ no-cache',
    'index.html → no-cache\napp.3f2a9c.js, styles.8c1e2a.css, …\n→ max-age=31536000, immutable',
  ],
  image: [
    '<img src="schuh.avif" alt="Roter Wanderschuh">',
    '<img src="schuh.avif" alt="Roter Wanderschuh"\n     width="800" height="600">',
  ],
};

const RTT = 300;
const N_REQ = 4;
const WORK = 300;
const CLICK = 20;
const SLICE = 50;
const COL = 320;
const IMG_W = 800;
const IMG_H = 600;
const FILES: [string, string][] = [
  ['index.html', 'index.html'],
  ['app.js', 'app.3f2a9c.js'],
  ['styles.css', 'styles.8c1e2a.css'],
  ['logo.svg', 'logo.5d0b7e.svg'],
  ['inter.woff2', 'inter.91c4aa.woff2'],
];

function Bar({ from, to, total, label, tone }: { from: number; to: number; total: number; label: string; tone: 'a' | 'b' | 'c' }) {
  return (
    <div className="pbp-track">
      <span
        className="pbp-bar"
        data-tone={tone}
        style={{ left: `${(from / total) * 100}%`, width: `${((to - from) / total) * 100}%` }}
      >
        {label}
      </span>
    </div>
  );
}

function RequestsVisual({ better }: { better: boolean }) {
  const total = RTT * N_REQ;
  return (
    <div className="pbp-vis" role="img" aria-label={better ? 'Vier Balken starten gleichzeitig und enden nach 300 ms.' : 'Vier Balken als Treppe: Jeder startet erst, wenn der vorige fertig ist. Ende nach 1200 ms.'}>
      {Array.from({ length: N_REQ }, (_, i) => {
        const from = better ? 0 : i * RTT;
        return <Bar key={i} from={from} to={from + RTT} total={total} label={`get(${i + 1})`} tone="a" />;
      })}
      <div className="pbp-axis" aria-hidden="true">
        <span>0</span>
        <span>{total} ms</span>
      </div>
    </div>
  );
}

function LongTaskVisual({ better }: { better: boolean }) {
  const total = WORK + 60;
  const handled = better ? SLICE : WORK;
  const slices = better ? Array.from({ length: WORK / SLICE }, (_, i) => i) : [0];
  return (
    <div
      className="pbp-vis"
      role="img"
      aria-label={
        better
          ? 'Sechs kurze Tasks zu je 50 ms. Der Klick bei 20 ms kommt nach dem ersten Häppchen dran, bei 50 ms.'
          : 'Eine Task von 300 ms. Der Klick bei 20 ms muss warten, bis sie bei 300 ms fertig ist.'
      }
    >
      <div className="pbp-track">
        {slices.map((i) => {
          const from = better ? i * SLICE + (i >= 1 ? 10 : 0) : 0;
          const to = better ? from + SLICE : WORK;
          return (
            <span
              key={i}
              className="pbp-bar"
              data-tone="b"
              style={{ left: `${(from / total) * 100}%`, width: `${((to - from) / total) * 100}%` }}
            >
              {better ? '' : 'eine Task, 300 ms'}
            </span>
          );
        })}
        {better && (
          <span className="pbp-bar" data-tone="c" style={{ left: `${(SLICE / total) * 100}%`, width: `${(10 / total) * 100}%` }} />
        )}
        <span className="pbp-click" style={{ left: `${(CLICK / total) * 100}%` }} aria-hidden="true" />
        <span className="pbp-handled" style={{ left: `${(handled / total) * 100}%` }} aria-hidden="true" />
      </div>
      <div className="pbp-legend" aria-hidden="true">
        <span><i className="pbp-key-click" /> Klick bei {CLICK} ms</span>
        <span><i className="pbp-key-handled" /> Klick kommt dran bei {handled} ms</span>
      </div>
    </div>
  );
}

function CacheVisual({ better }: { better: boolean }) {
  return (
    <ul className="pbp-files" aria-label="Dateien beim zweiten Besuch">
      {FILES.map(([plain, hashed], i) => {
        const fresh = better && i > 0;
        return (
          <li key={plain} data-fresh={fresh ? '' : undefined}>
            <code>{better ? hashed : plain}</code>
            <span>{fresh ? 'aus dem Cache' : 'nachfragen (304)'}</span>
          </li>
        );
      })}
    </ul>
  );
}

function ImageVisual({ better }: { better: boolean }) {
  const h = Math.round((COL * IMG_H) / IMG_W);
  return (
    <div className="pbp-frames" role="img" aria-label={better ? `Vor und nach dem Laden ist der Platz fürs Bild gleich groß. Der Text bleibt stehen.` : `Vor dem Laden ist das Bild 0 px hoch, der Text steht oben. Nach dem Laden ist es ${h} px hoch, der Text springt nach unten.`}>
      {(['vor dem Laden', 'nach dem Laden'] as const).map((t, i) => {
        const loaded = i === 1;
        const showBox = loaded || better;
        return (
          <div key={t} className="pbp-frame">
            <span className="pbp-frame-label" aria-hidden="true">{t}</span>
            <div className="pbp-page" aria-hidden="true">
              {showBox && <div className="pbp-img" data-loaded={loaded ? '' : undefined} />}
              <div className="pbp-text" data-moved={!better && loaded ? '' : undefined}>
                Text
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function BeforeAfterPlayground() {
  const [id, setId] = useState<CaseId>('requests');
  const [better, setBetter] = useState(false);

  const reset = () => {
    setId('requests');
    setBetter(false);
  };

  let value = '';
  let explain: ReactNode = null;
  let href = '';
  let link = '';
  if (id === 'requests') {
    const t = better ? RTT : RTT * N_REQ;
    value = `${t} ms`;
    explain = better
      ? 'Alle vier fetch() starten sofort. Die Gesamtzeit ist der längste Request, nicht die Summe.'
      : 'Jeder Request wartet auf den vorigen, obwohl sie unabhängig sind. Vier Stufen, vier Rundreisen.';
    href = '/performance/requests-planen/';
    link = 'Requests planen';
  } else if (id === 'longtask') {
    const wait = (better ? SLICE : WORK) - CLICK;
    value = `${wait} ms`;
    explain = better
      ? 'Nach etwa 50 ms gibt die Schleife den Hauptthread frei. Dann ist der Klick dran.'
      : 'Der Hauptthread ist 300 ms am Stück belegt. Der Klick wartet, bis die ganze Schleife fertig ist.';
    href = '/performance/inp-verbessern/';
    link = 'INP verbessern';
  } else if (id === 'cache') {
    const n = better ? 1 : FILES.length;
    value = `${n} ${n === 1 ? 'Anfrage' : 'Anfragen'}`;
    explain = better
      ? 'Die Dateien mit Hash sind noch frisch und kommen ohne Anfrage aus dem Cache. Nur das HTML wird nachgefragt.'
      : 'Jede Datei wird nachgefragt. Ein 304 spart den Inhalt, aber nicht die Rundreise.';
    href = '/performance/http-caching/';
    link = 'HTTP-Caching';
  } else {
    const h = Math.round((COL * IMG_H) / IMG_W);
    value = `${better ? 0 : h} px`;
    explain = better
      ? `Aus width und height wird aspect-ratio 800 / 600. Bei ${COL} px Breite steht der Platz (${h} px) schon vor dem Laden fest.`
      : `Vor dem Laden kennt der Browser die Höhe nicht. Kommt das Bild, schiebt es den Text um ${h} px nach unten.`;
    href = '/performance/lcp-bild-layout-shifts/';
    link = 'Layout Shifts';
  }

  const valueLabel: Record<CaseId, string> = {
    requests: 'Gesamtzeit (mindestens)',
    longtask: 'Klick wartet',
    cache: 'Anfragen übers Netz',
    image: 'Text springt um',
  };

  return (
    <Mini className="pbp-ba">
      <Playground
        title="Vorher und nachher"
        task={<p>Beispiel wählen, „besser“ einschalten, Zahl vergleichen.</p>}
        onReset={reset}
        controls={
          <>
            <Select label="Beispiel" value={id} options={CASES} onChange={setId} />
            <Toggle label="besser" checked={better} onChange={setBetter} />
          </>
        }
        previewLabel="Ergebnis"
        preview={
          <div className="pbp-stage">
            {id === 'requests' && <RequestsVisual better={better} />}
            {id === 'longtask' && <LongTaskVisual better={better} />}
            {id === 'cache' && <CacheVisual better={better} />}
            {id === 'image' && <ImageVisual better={better} />}
            <div aria-live="polite" className="pbp-out">
              <p className="pbp-value" data-better={better ? '' : undefined}>
                <span>{valueLabel[id]}:</span> <strong>{value}</strong>
              </p>
              <p className="pbp-explain">
                {explain} <Link href={href}>{link}</Link>
              </p>
            </div>
          </div>
        }
        aside={
          <div className="pbp-code">
            <span className="pbp-code-label">{better ? 'Nachher' : 'Vorher'}</span>
            <pre tabIndex={0} aria-label={`Code ${better ? 'nachher' : 'vorher'}`}>
              <code>{CODE[id][better ? 1 : 0]}</code>
            </pre>
          </div>
        }
        note="Rechnung mit Beispielwerten im vereinfachten Modell, keine Messung."
      />
    </Mini>
  );
}
