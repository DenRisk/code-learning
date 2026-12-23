'use client';

import { useCallback, useEffect, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { LadeZeitleiste, type TimeBar, type TimeRow } from './LadeZeitleiste';
import '../../../../styles/demos/resource-hints.css';

// Fünf kleine Demos zu html/resource-hints.
// PreloadKeyDemo vergleicht nach festen Regeln. ModulePreloadDemo, PreconnectDemo und FetchPriorityDemo rechnen
// mit einem einfachen Modell ohne Netzwerk. PageHintsDemo liest echte Hinweise dieser Seite.
// Keine Demo lädt etwas von einer fremden Herkunft.

/* ---------- 1. Preload-Schlüssel ---------- */

type ConsumerId = 'font' | 'image' | 'script' | 'fetch';
const CONSUMERS: Record<ConsumerId, { label: string; as: string; url: string; mode: string; cred: string }> = {
  font: { label: 'Schrift aus @font-face', as: 'font', url: '/brand.woff2', mode: 'cors', cred: 'same-origin' },
  image: { label: '<img> ohne crossorigin', as: 'image', url: '/hero.avif', mode: 'no-cors', cred: 'include' },
  script: { label: 'klassisches <script>', as: 'script', url: '/app.js', mode: 'no-cors', cred: 'include' },
  fetch: { label: 'fetch(url)', as: 'fetch', url: '/menu.json', mode: 'cors', cred: 'same-origin' },
};
const CONSUMER_OPTIONS = (Object.keys(CONSUMERS) as ConsumerId[]).map((value) => ({ value, label: CONSUMERS[value].label }));

type Cors = 'none' | 'anonymous' | 'use-credentials';
const CORS_OPTIONS: { value: Cors; label: string }[] = [
  { value: 'none', label: 'ohne crossorigin' },
  { value: 'anonymous', label: 'crossorigin' },
  { value: 'use-credentials', label: 'crossorigin="use-credentials"' },
];
const CORS_ATTR: Record<Cors, string> = { none: '', anonymous: ' crossorigin', 'use-credentials': '\n      crossorigin="use-credentials"' };

export function PreloadKeyDemo() {
  const [who, setWho] = useState<ConsumerId>('font');
  const [cors, setCors] = useState<Cors>('none');
  const c = CONSUMERS[who];
  const mode = cors === 'none' ? 'no-cors' : 'cors';
  const cred = cors === 'anonymous' ? 'same-origin' : 'include';
  const rows = [
    { name: 'URL', hint: c.url, page: c.url },
    { name: 'as', hint: c.as, page: c.as },
    { name: 'Modus', hint: mode, page: c.mode },
    { name: 'Credentials', hint: cred, page: c.cred },
  ];
  const wrong = rows.filter((r) => r.hint !== r.page).map((r) => r.name);
  return (
    <MiniPlayground
      title="Passt der Preload zur Anfrage?"
      task="Repariere den Preload der Schrift. Prüf danach das Bild."
      onReset={() => {
        setWho('font');
        setCors('none');
      }}
      controls={
        <>
          <Select label="Die Seite lädt" value={who} options={CONSUMER_OPTIONS} onChange={setWho} />
          <Select label="Am Preload steht" value={cors} options={CORS_OPTIONS} onChange={setCors} />
        </>
      }
      result={
        wrong.length === 0 ? (
          <>
            <strong>Eine Anfrage.</strong> Alle vier Angaben sind gleich, die Seite nutzt den Preload.
          </>
        ) : (
          <>
            <strong>Zwei Anfragen.</strong> Verschieden: {wrong.join(' und ')}. Der Preload bleibt ungenutzt.
          </>
        )
      }
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="html" code={`<link rel="preload" href="${c.url}"\n      as="${c.as}"${CORS_ATTR[cors]}>`} />,
        },
        {
          label: 'Wie verglichen wird',
          content: (
            <p>
              Die Tabelle folgt festen Regeln und misst nichts im Netzwerk. Die Credentials regeln, ob Cookies mitgehen:{' '}
              <code>include</code> schickt sie immer mit, <code>same-origin</code> nur an die eigene Herkunft.
            </p>
          ),
        },
      ]}
    >
      <table className="rh-key">
        <thead>
          <tr>
            <td />
            <th scope="col">Preload</th>
            <th scope="col">
              <span className="sr-only">Vergleich</span>
            </th>
            <th scope="col">Seite</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} data-same={r.hint === r.page}>
              <th scope="row">{r.name}</th>
              <td>
                <code>{r.hint}</code>
              </td>
              <td className="rh-cmp">
                <span aria-hidden="true">{r.hint === r.page ? '=' : '≠'}</span>
                <span className="sr-only">{r.hint === r.page ? 'gleich' : 'verschieden'}</span>
              </td>
              <td>
                <code>{r.page}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </MiniPlayground>
  );
}

/* ---------- 2. modulepreload (Modell) ---------- */

export function ModulePreloadDemo() {
  const [chart, setChart] = useState(false);
  const [format, setFormat] = useState(false);
  const html = 100;
  const dl = 150;
  const mainEnd = html + dl;
  const chartStart = chart ? html : mainEnd;
  // format.js entdeckt der Browser erst, wenn er chart.js gelesen hat
  const formatStart = format ? html : chartStart + dl;
  const done = Math.max(mainEnd, chartStart + dl, formatStart + dl);
  const load = (from: number): TimeBar[] => [{ kind: 'laden', from, to: from + dl }];
  return (
    <MiniPlayground
      title="Drei Module, eine Kette"
      task="Schalte erst einen Hinweis ein, dann beide."
      onReset={() => {
        setChart(false);
        setFormat(false);
      }}
      controls={
        <>
          <Toggle label="modulepreload für chart.js" checked={chart} onChange={setChart} />
          <Toggle label="modulepreload für format.js" checked={format} onChange={setFormat} />
        </>
      }
      result={
        chart && format
          ? 'Alle drei laden gleichzeitig. Die Kette ist weg.'
          : chart
            ? 'chart.js startet früh. format.js findet der Browser trotzdem erst danach.'
            : format
              ? 'format.js ist früh da. main.js muss trotzdem auf chart.js warten.'
              : 'Jede Datei startet erst, wenn die davor gelesen ist.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`${chart ? '<link rel="modulepreload"\n      href="/js/chart.js">\n' : ''}${format ? '<link rel="modulepreload"\n      href="/js/format.js">\n' : ''}<script type="module"\n        src="/js/main.js"></script>`}
            />
          ),
        },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: Das HTML braucht {html} ms, jedes Modul {dl} ms. Manche Browser laden die Importe eines
              vorgeladenen Moduls gleich mit. Das Modell tut das nicht, denn verlassen kannst du dich darauf nicht.
            </p>
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: main.js, chart.js und format.js"
        max={600}
        rows={[
          { name: 'main.js', bars: load(html) },
          { name: 'chart.js', bars: load(chartStart) },
          { name: 'format.js', bars: load(formatStart) },
        ]}
        marks={[{ label: 'main.js kann laufen', at: done }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. preconnect (Modell) ---------- */

type ConnHint = 'none' | 'dns' | 'pre' | 'precors';
const CONN_OPTIONS: { value: ConnHint; label: string }[] = [
  { value: 'none', label: 'kein Hinweis' },
  { value: 'dns', label: 'dns-prefetch' },
  { value: 'pre', label: 'preconnect' },
  { value: 'precors', label: 'preconnect crossorigin' },
];
const CONN_CODE: Record<ConnHint, string> = {
  none: '<!-- kein Hinweis -->',
  dns: '<link rel="dns-prefetch"\n      href="https://cdn.example">',
  pre: '<link rel="preconnect"\n      href="https://cdn.example">',
  precors: '<link rel="preconnect"\n      href="https://cdn.example"\n      crossorigin>',
};

export function PreconnectDemo() {
  const [file, setFile] = useState<'font' | 'image'>('font');
  const [hint, setHint] = useState<ConnHint>('pre');
  const html = 100;
  const need = 300; // app.css ist da, erst jetzt kennt der Browser die Datei
  const opens = hint === 'pre' || hint === 'precors';
  const fits = opens && (hint === 'precors') === (file === 'font');
  const dnsStart = hint === 'none' ? need : html;
  const connStart = fits ? dnsStart + 40 : Math.max(need, dnsStart + 40);
  const fileStart = Math.max(need, connStart + 80);
  const what = file === 'font' ? 'Die Schrift' : 'Das Bild';
  const conn: TimeRow = {
    name: 'TCP + TLS',
    bars: [
      ...(opens && !fits ? [{ kind: 'umsonst' as const, from: dnsStart + 40, to: dnsStart + 120 }] : []),
      { kind: 'verbinden', from: connStart, to: connStart + 80 },
    ],
  };
  return (
    <MiniPlayground
      title="Ist die Verbindung schon offen?"
      task="Finde für die Schrift und für das Bild den passenden Hinweis."
      onReset={() => {
        setFile('font');
        setHint('pre');
      }}
      controls={
        <>
          <Segmented
            label="Datei von cdn.example, steht in app.css"
            value={file}
            options={[
              { value: 'font', label: 'Schrift' },
              { value: 'image', label: 'Bild' },
            ]}
            onChange={setFile}
          />
          <Select label="Hinweis" value={hint} options={CONN_OPTIONS} onChange={setHint} />
        </>
      }
      result={
        hint === 'none'
          ? 'Erst wenn die Datei gebraucht wird, schlägt der Browser die Adresse nach und verbindet sich.'
          : hint === 'dns'
            ? 'Die Adresse ist schon nachgeschlagen. Verbinden muss sich der Browser noch.'
            : fits
              ? `Passt. ${what} kann sofort laden, die Verbindung steht schon.`
              : `Falsche Verbindung. ${what} braucht eine ${file === 'font' ? 'ohne' : 'mit'} Credentials. Gespart ist nur DNS.`
      }
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={CONN_CODE[hint]} /> },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: app.css ist nach {need} ms da. DNS dauert 40 ms, TCP und TLS zusammen 80 ms, die Datei 60
              ms. Echte Zeiten hängen von Netz und Server ab.
            </p>
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: DNS, Verbindung und Datei"
        max={500}
        rows={[
          { name: 'app.css', bars: [{ kind: 'laden', from: html, to: need }] },
          { name: 'DNS', bars: [{ kind: 'verbinden', from: dnsStart, to: dnsStart + 40 }] },
          conn,
          { name: file === 'font' ? 'Schrift' : 'Bild', bars: [{ kind: 'laden', from: fileStart, to: fileStart + 60 }] },
        ]}
        marks={[{ label: 'Datei da', at: fileStart + 60 }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. fetchpriority (Modell) ---------- */

type Prio = 'high' | 'auto' | 'low';
const PRIO_OPTIONS: { value: Prio; label: string }[] = [
  { value: 'high', label: 'high' },
  { value: 'auto', label: 'auto' },
  { value: 'low', label: 'low' },
];
const RANK: Record<Prio, number> = { high: 0, auto: 1, low: 2 };

export function FetchPriorityDemo() {
  const [first, setFirst] = useState<Prio>('auto');
  const [rest, setRest] = useState<Prio>('auto');
  const one = 100; // Zeit für ein Bild, wenn es die Leitung für sich hat
  const all = 4 * one;
  const cmp = RANK[first] - RANK[rest];
  // Wichtigere Bilder kommen zuerst dran, gleich wichtige teilen sich die Leitung
  const [a, b] = cmp < 0 ? [[0, one], [one, all]] : cmp > 0 ? [[3 * one, all], [0, 3 * one]] : [[0, all], [0, all]];
  const row = (name: string, [from, to]: number[]): TimeRow => ({
    name,
    bars: [
      { kind: 'warten', from: 0, to: from },
      { kind: 'laden', from, to },
    ],
  });
  const attr = (p: Prio) => (p === 'auto' ? '' : `\n     fetchpriority="${p}"`);
  return (
    <MiniPlayground
      title="Welches Bild bekommt Vorrang?"
      task="Hol Folie 1 nach vorn. Stell danach alles auf high."
      onReset={() => {
        setFirst('auto');
        setRest('auto');
      }}
      controls={
        <>
          <Segmented label="Folie 1 (sichtbar)" value={first} options={PRIO_OPTIONS} onChange={setFirst} />
          <Segmented label="Folien 2 bis 4 (unsichtbar)" value={rest} options={PRIO_OPTIONS} onChange={setRest} />
        </>
      }
      result={
        cmp < 0
          ? 'Folie 1 ist wichtiger als die anderen und zuerst fertig.'
          : cmp > 0
            ? 'Verkehrt herum: Die unsichtbaren Folien laden vor dem sichtbaren Bild.'
            : `Alle vier stehen auf ${first}. Sie sind gleich wichtig und teilen sich die Leitung.`
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<img src="/img/slide-1.avif" alt="…"${attr(first)}>\n<img src="/img/slide-2.avif" alt="…"${attr(rest)}>\n<!-- slide-3 und slide-4 ebenso -->`}
            />
          ),
        },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: vier gleich große Bilder an einer Leitung. Allein bräuchte jedes {one} ms. Wichtigere
              Bilder laden ganz vor den anderen. In echt ist die Angabe nur ein Hinweis, und der Browser mischt stärker.
            </p>
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: vier Folien"
        max={450}
        rows={[row('Folie 1', a), row('Folien 2–4', b)]}
        marks={[{ label: 'Folie 1 da', at: a[1] }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 5. Hinweise dieser Seite (echt gelesen) ---------- */

const HINT_RELS = ['preload', 'modulepreload', 'prefetch', 'preconnect', 'dns-prefetch'] as const;
const SHOWN = 4;

interface HintRow {
  key: string;
  tag: string;
  name: string;
  extra: string;
  status: 'genutzt' | 'nicht genutzt' | 'nicht prüfbar' | 'mehrfach geladen';
}
interface HintSnapshot {
  rows: HintRow[];
  support: { label: string; ok: boolean }[];
}

function fileName(raw: string): string {
  try {
    const u = new URL(raw, location.href);
    const file = u.pathname.split('/').filter(Boolean).pop() ?? u.host;
    return file.length > 28 ? `${file.slice(0, 12)}…${file.slice(-13)}` : file;
  } catch {
    return raw.slice(0, 28);
  }
}

function walkRules(rules: CSSRuleList, visit: (r: CSSRule) => void) {
  for (const r of Array.from(rules)) {
    visit(r);
    if ('cssRules' in r && (r as CSSGroupingRule).cssRules) walkRules((r as CSSGroupingRule).cssRules, visit);
  }
}

const cleanFamily = (f: string) => f.replace(/["']/g, '').trim();

/** Gibt es eine @font-face-Regel mit dieser Datei, und ist die Schrift geladen? */
function fontLoaded(url: string): boolean {
  const file = new URL(url).pathname.split('/').pop();
  if (!file) return false;
  const families = new Set<string>();
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      walkRules(sheet.cssRules, (r) => {
        if (r instanceof CSSFontFaceRule && r.style.getPropertyValue('src').includes(file)) {
          families.add(cleanFamily(r.style.getPropertyValue('font-family')));
        }
      });
    } catch {
      /* fremde Stylesheets ohne CORS sind nicht lesbar */
    }
  }
  return Array.from(document.fonts).some((f) => f.status === 'loaded' && families.has(cleanFamily(f.family)));
}

function hintStatus(rel: string, as: string, href: string, resources: PerformanceEntry[]): HintRow['status'] {
  if (rel === 'preconnect' || rel === 'dns-prefetch') {
    const origin = new URL(href).origin;
    return origin !== location.origin && resources.some((e) => new URL(e.name).origin === origin) ? 'genutzt' : 'nicht genutzt';
  }
  if (resources.filter((e) => e.name === href).length > 1) return 'mehrfach geladen';
  const script = Array.from(document.scripts).some((s) => s.src === href);
  if (rel === 'modulepreload') return script ? 'genutzt' : 'nicht prüfbar';
  if (rel === 'preload') {
    if (as === 'font') return fontLoaded(href) ? 'genutzt' : 'nicht genutzt';
    if (as === 'script') return script ? 'genutzt' : 'nicht genutzt';
    if (as === 'style') return Array.from(document.styleSheets).some((s) => s.href === href) ? 'genutzt' : 'nicht genutzt';
    if (as === 'image' && Array.from(document.images).some((i) => i.currentSrc === href)) return 'genutzt';
  }
  return 'nicht prüfbar';
}

function readHints(): HintSnapshot {
  const resources = performance.getEntriesByType('resource');
  const rows: HintRow[] = [];
  document.querySelectorAll<HTMLLinkElement>('link[rel][href]').forEach((l, i) => {
    const rel = HINT_RELS.find((r) => l.relList.contains(r));
    if (!rel) return;
    const as = l.getAttribute('as') ?? '';
    const prio = l.getAttribute('fetchpriority');
    let status: HintRow['status'] = 'nicht prüfbar';
    try {
      status = hintStatus(rel, as, l.href, resources);
    } catch {
      /* ungültige URL */
    }
    rows.push({
      key: `${i}-${l.href}`,
      tag: as ? `${rel} as="${as}"` : rel,
      name: fileName(l.href),
      extra: [l.hasAttribute('crossorigin') ? 'crossorigin' : '', prio ? `fetchpriority="${prio}"` : ''].filter(Boolean).join(', '),
      status,
    });
  });
  const probe = document.createElement('link');
  return {
    rows,
    support: [
      ...HINT_RELS.map((rel) => ({ label: rel as string, ok: probe.relList.supports(rel) })),
      { label: 'fetchpriority', ok: 'fetchPriority' in HTMLImageElement.prototype },
      {
        label: 'Speculation Rules',
        ok: typeof HTMLScriptElement.supports === 'function' && HTMLScriptElement.supports('speculationrules'),
      },
    ],
  };
}

export function PageHintsDemo() {
  const [snap, setSnap] = useState<HintSnapshot | null>(null);
  const refresh = useCallback(() => setSnap(readHints()), []);

  useEffect(() => {
    // Erst nach dem load-Event lesen, sonst fehlen Einträge
    let t = 0;
    const run = () => {
      t = window.setTimeout(refresh, 300);
    };
    if (document.readyState === 'complete') run();
    else window.addEventListener('load', run, { once: true });
    return () => {
      window.removeEventListener('load', run);
      window.clearTimeout(t);
    };
  }, [refresh]);

  const rows = snap?.rows ?? [];
  const used = rows.filter((r) => r.status === 'genutzt').length;
  return (
    <MiniPlayground
      title="Hinweise im DOM dieser Seite"
      task="Echte Werte aus deinem Browser. Such die Schriften und ihr crossorigin."
      onReset={refresh}
      result={
        !snap
          ? 'Liest …'
          : rows.length === 0
            ? 'Auf dieser Seite steht gerade kein Hinweis.'
            : `${rows.length} ${rows.length === 1 ? 'Hinweis' : 'Hinweise'} gefunden, bei ${used} davon nutzt die Seite die Datei.`
      }
      details={[
        {
          label: 'Wie geprüft wird',
          content: (
            <p>
              „Genutzt“ heißt: Es gibt ein Skript, Stylesheet oder Bild mit derselben URL oder eine geladene Schrift dazu. Ob die
              Datei wirklich aus dem Preload kam, zeigt nur das Netzwerk-Panel der DevTools.
            </p>
          ),
        },
        {
          label: 'Dein Browser',
          content: snap ? <Facts items={snap.support.map((s) => ({ label: s.label, value: s.ok ? 'ja' : 'nein' }))} /> : null,
        },
      ]}
    >
      <ul className="rh-list" aria-label="Hinweise dieser Seite">
        {rows.slice(0, SHOWN).map((r) => (
          <li key={r.key}>
            <code className="rh-tag">{r.tag}</code>
            <span className="rh-status" data-used={r.status === 'genutzt'}>
              {r.status}
            </span>
            <span className="rh-file">
              {r.name}
              {r.extra && `, ${r.extra}`}
            </span>
          </li>
        ))}
        {rows.length === 0 && <li>{snap ? 'Keine Hinweise.' : 'Liest nach dem Laden der Seite …'}</li>}
        {rows.length > SHOWN && <li>und {rows.length - SHOWN} weitere</li>}
      </ul>
    </MiniPlayground>
  );
}
