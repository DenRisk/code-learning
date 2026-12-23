'use client';

import { useCallback, useEffect, useState } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { LadeZeitleiste, ms } from './LadeZeitleiste';
import '../../../../styles/demos/ressourcen-laden.css';

// Vier kleine Demos zu html/ressourcen-laden.
// Die ersten drei rechnen mit einem einfachen Modell: Das HTML kommt auf einmal an, Lesen, Layout und Malen
// kosten keine Zeit, Downloads teilen sich keine Bandbreite. PageFilesDemo liest echte Messwerte dieser Seite.

const EXEC = 50;

/* ---------- 1. Was hält das erste Bild auf? (Modell) ---------- */

type StatsMode = 'classic' | 'end' | 'defer' | 'async';
const STATS_OPTIONS: { value: StatsMode; label: string }[] = [
  { value: 'classic', label: 'im head, ohne Attribut' },
  { value: 'end', label: 'am Ende des body, ohne Attribut' },
  { value: 'defer', label: 'im head, defer' },
  { value: 'async', label: 'im head, async' },
];
const SHOP_HTML = 100;

export function RenderBlockDemo() {
  const [mode, setMode] = useState<StatsMode>('classic');
  const [cssDl, setCssDl] = useState(200);
  const [jsDl, setJsDl] = useState(3000);

  const cssEnd = SHOP_HTML + cssDl;
  const loaded = SHOP_HTML + jsDl;
  // Nur async wartet nicht auf das Stylesheet davor
  const run = mode === 'async' ? loaded : Math.max(loaded, cssEnd);
  const render = mode === 'classic' ? run + EXEC : cssEnd;
  const waits = run > loaded;

  const attr = mode === 'defer' || mode === 'async' ? ` ${mode}` : '';
  const tag = `  <script src="stats.js"${attr}></script>\n`;
  return (
    <MiniPlayground
      title="Wann erscheint der Teeladen?"
      task="Hol die Überschrift nach vorn, ohne stats.js schneller zu machen."
      onReset={() => {
        setMode('classic');
        setCssDl(200);
        setJsDl(3000);
      }}
      controls={
        <>
          <Select label="stats.js steht" value={mode} options={STATS_OPTIONS} onChange={setMode} />
          <Slider label="app.css lädt" value={cssDl} min={100} max={1500} step={100} unit=" ms" onChange={setCssDl} />
          <Slider label="stats.js lädt" value={jsDl} min={100} max={3000} step={100} unit=" ms" onChange={setJsDl} />
        </>
      }
      result={
        mode === 'classic'
          ? waits
            ? 'stats.js ist schon da, wartet aber auf app.css. So lange bleibt die Seite weiß.'
            : 'Der Parser wartet auf stats.js. Ohne body gibt es nichts zu malen.'
          : mode === 'end'
            ? 'Die Überschrift steht vor dem Skript. Sie wartet nur auf app.css.'
            : 'Der Parser läuft weiter. Das erste Bild wartet nur noch auf app.css.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<head>\n  <link rel="stylesheet" href="app.css">\n${mode === 'end' ? '' : tag}</head>\n<body>\n  <h1>Teeladen</h1>\n${mode === 'end' ? tag : ''}</body>`}
            />
          ),
        },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: Das HTML ist nach {SHOP_HTML} ms komplett da, stats.js läuft {EXEC} ms. Echte Browser
              lesen schon ab dem ersten Datenblock, und Downloads teilen sich die Leitung.
            </p>
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: HTML, app.css und stats.js"
        max={3400}
        rows={[
          { name: 'HTML', bars: [{ kind: 'laden', from: 0, to: SHOP_HTML }] },
          { name: 'app.css', bars: [{ kind: 'laden', from: SHOP_HTML, to: cssEnd }] },
          {
            name: 'stats.js',
            bars: [
              { kind: 'laden', from: SHOP_HTML, to: loaded },
              { kind: 'warten', from: loaded, to: run },
              { kind: 'laufen', from: run, to: run + EXEC },
            ],
          },
        ]}
        marks={[{ label: 'Erstes Bild', at: render }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. blocking="render" (Modell) ---------- */

const THEME_CSS = 300;
const THEME_LOADED = 600;
const THEME_DONE = THEME_LOADED + EXEC;

export function BlockingRenderDemo() {
  const [blocking, setBlocking] = useState(false);
  const [time, setTime] = useState(400);
  const render = blocking ? THEME_DONE : THEME_CSS;
  const state = time < render ? 'leer' : time < THEME_DONE ? 'hell' : 'dunkel';
  return (
    <MiniPlayground
      title="Blitzt die Seite hell auf?"
      task="Zieh die Zeit von links nach rechts. Schalte dann blocking ein und zieh noch einmal."
      onReset={() => {
        setBlocking(false);
        setTime(400);
      }}
      controls={
        <>
          <Toggle label='theme.js mit blocking="render"' checked={blocking} onChange={setBlocking} />
          <Slider label="Zeit" value={time} min={0} max={1000} step={50} unit=" ms" onChange={setTime} />
        </>
      }
      result={
        blocking
          ? 'Kein Aufblitzen. Dafür bleibt die Seite länger weiß.'
          : 'Die Seite erscheint früh, aber zuerst hell. Erst theme.js macht sie dunkel.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<head>\n  <link rel="stylesheet" href="app.css">\n  <script src="theme.js" defer${blocking ? '\n          blocking="render"' : ''}></script>\n</head>`}
            />
          ),
        },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: HTML nach 100 ms, app.css nach {THEME_CSS} ms, theme.js nach {THEME_LOADED} ms geladen
              und {EXEC} ms später fertig. Der Parser läuft in beiden Fällen durch.
            </p>
          ),
        },
      ]}
    >
      <div className="rl-page" data-state={state}>
        {state === 'leer' ? <span className="rl-page-note">(weiße Seite)</span> : <strong>Teeladen</strong>}
      </div>
      <LadeZeitleiste
        label="Zeitleiste: app.css und theme.js"
        max={1000}
        rows={[
          { name: 'app.css', bars: [{ kind: 'laden', from: 100, to: THEME_CSS }] },
          {
            name: 'theme.js',
            bars: [
              { kind: 'laden', from: 100, to: THEME_LOADED },
              { kind: 'laufen', from: THEME_LOADED, to: THEME_DONE },
            ],
          },
        ]}
        marks={[
          { label: 'Erstes Bild', at: render },
          { label: 'Zeit', at: time },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Das LCP-Bild finden (Modell) ---------- */

type HeroMode = 'html' | 'lazy' | 'css' | 'js';
const HERO_OPTIONS: { value: HeroMode; label: string }[] = [
  { value: 'html', label: '<img src> im HTML' },
  { value: 'lazy', label: '<img loading="lazy">' },
  { value: 'css', label: 'CSS-Hintergrund in app.css' },
  { value: 'js', label: 'von app.js eingefügt' },
];
const HERO_RESULT: Record<HeroMode, string> = {
  html: 'Der Browser findet das Bild im HTML. Es lädt neben dem CSS.',
  lazy: 'Das Bild startet erst, wenn das Layout steht. Der FCP bleibt gleich, der LCP kommt später.',
  css: 'Das Bild steht im CSS. Es startet erst, wenn die Styles da sind.',
  js: 'Das Bild startet erst, wenn app.js gelaufen ist. Der FCP bleibt gleich, der LCP kommt am spätesten.',
};
const HERO_CODE: Record<HeroMode, string> = {
  html: '  <img src="hero.jpg" alt="Teeschale">',
  lazy: '  <img src="hero.jpg" alt="Teeschale"\n       loading="lazy">',
  css: '  <!-- app.css: url(hero.jpg) -->\n  <div class="hero"></div>',
  js: '  <!-- app.js fügt das Bild ein -->\n  <div id="hero-slot"></div>',
};

export function LcpImageDemo() {
  const [mode, setMode] = useState<HeroMode>('html');
  const [imp, setImp] = useState(false);
  const html = 300;
  const cssEnd = html + 400;
  // Ein Stylesheet mit @import gilt erst, wenn auch die importierte Datei da ist
  const styles = imp ? cssEnd + 300 : cssEnd;
  const jsDone = styles + EXEC;
  const start = { html, lazy: styles, css: styles, js: jsDone }[mode];
  const end = start + 600;
  const lcp = Math.max(styles, end);
  return (
    <MiniPlayground
      title="Wann ist das große Bild da?"
      task="Wähl, wo hero.jpg steht. Rate vorher: Ändert sich FCP, LCP oder beides?"
      onReset={() => {
        setMode('html');
        setImp(false);
      }}
      controls={
        <>
          <Select label="hero.jpg" value={mode} options={HERO_OPTIONS} onChange={setMode} />
          <Toggle label="app.css lädt base.css per @import" checked={imp} onChange={setImp} />
        </>
      }
      result={`${HERO_RESULT[mode]}${imp ? ' Durch @import kommt der FCP 300 ms später.' : ''}`}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={`<head>\n  <link rel="stylesheet" href="app.css">\n  <script src="app.js" defer></script>\n</head>\n<body>\n  <h1>Teeladen</h1>\n${HERO_CODE[mode]}\n</body>`}
            />
          ),
        },
        {
          label: 'Modell',
          content: (
            <p>
              Gerechnet, nicht gemessen: HTML 300 ms, app.css und app.js je 400 ms, base.css 300 ms, hero.jpg 600 ms, Ausführung{' '}
              {EXEC} ms. Als LCP zählt hier immer das Bild. Bandbreite und Prioritäten fehlen.
            </p>
          ),
        },
      ]}
    >
      <LadeZeitleiste
        label="Zeitleiste: CSS, app.js und hero.jpg"
        max={1800}
        rows={[
          { name: 'app.css', bars: [{ kind: 'laden', from: html, to: cssEnd }] },
          ...(imp ? [{ name: 'base.css', bars: [{ kind: 'laden' as const, from: cssEnd, to: styles }] }] : []),
          {
            name: 'app.js',
            bars: [
              { kind: 'laden', from: html, to: html + 400 },
              { kind: 'warten', from: html + 400, to: styles },
              { kind: 'laufen', from: styles, to: jsDone },
            ],
          },
          { name: 'hero.jpg', bars: [{ kind: 'laden', from: start, to: end }] },
        ]}
        marks={[
          { label: 'FCP', at: styles },
          { label: 'LCP', at: lcp },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Dateien dieser Seite (echt gemessen) ---------- */

type Sort = 'blocking' | 'size' | 'duration';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'blocking', label: 'blocking' },
  { value: 'size', label: 'größte' },
  { value: 'duration', label: 'längste' },
];
const SHOWN = 4;

interface FileRow {
  key: string;
  name: string;
  type: string;
  blocking: boolean;
  transfer: number;
  decoded: number;
  duration: number;
  end: number;
}
interface Snapshot {
  rows: FileRow[];
  supported: boolean;
  fcp: number | null;
  softNav: boolean;
}

function bytes(v: number) {
  if (v < 1000) return `${v} B`;
  return `${(v / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} kB`;
}

function shortName(url: string) {
  try {
    const u = new URL(url);
    const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '') || u.host;
    return last.length > 28 ? `${last.slice(0, 12)}…${last.slice(-13)}` : last;
  } catch {
    return url.slice(0, 28);
  }
}

function readFiles(): Snapshot {
  const nav = performance.getEntriesByType('navigation')[0];
  const res = performance.getEntriesByType('resource') as (PerformanceResourceTiming & { renderBlockingStatus?: string })[];
  const fcp = performance.getEntriesByType('paint').find((p) => p.name === 'first-contentful-paint');
  return {
    rows: res.map((e, i) => ({
      key: `${i}-${e.name}`,
      name: shortName(e.name),
      type: e.initiatorType || 'other',
      blocking: e.renderBlockingStatus === 'blocking',
      transfer: e.transferSize,
      decoded: e.decodedBodySize,
      duration: e.duration,
      end: e.responseEnd,
    })),
    supported: 'renderBlockingStatus' in PerformanceResourceTiming.prototype,
    fcp: fcp ? fcp.startTime : null,
    softNav: !!nav && nav.name.split('#')[0] !== location.href.split('#')[0],
  };
}

export function PageFilesDemo() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [lcp, setLcp] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>('blocking');
  const refresh = useCallback(() => setSnap(readFiles()), []);

  useEffect(() => {
    refresh();
    // Kurz nach dem Laden noch einmal lesen: Bis dahin kommen weitere Einträge dazu
    const t = window.setTimeout(refresh, 2500);
    return () => window.clearTimeout(t);
  }, [refresh]);

  useEffect(() => {
    if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('largest-contentful-paint')) return;
    const po = new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      if (last) setLcp(last.startTime);
    });
    po.observe({ type: 'largest-contentful-paint', buffered: true });
    return () => po.disconnect();
  }, []);

  const rows = snap?.rows ?? [];
  const blocking = rows.filter((r) => r.blocking);
  const list = sort === 'blocking' ? blocking : [...rows].sort((a, b) => (sort === 'size' ? b.decoded - a.decoded : b.duration - a.duration));
  const lastEnd = blocking.length ? Math.max(...blocking.map((r) => r.end)) : null;
  const cached = rows.filter((r) => r.transfer === 0 && r.decoded > 0).length;

  return (
    <MiniPlayground
      title="Welche Dateien hat diese Seite geladen?"
      task="Echte Messwerte aus deinem Browser. Schau zuerst, was blockieren kann."
      onReset={() => {
        setSort('blocking');
        refresh();
      }}
      controls={<Segmented label="Dateien zeigen" value={sort} options={SORTS} onChange={setSort} />}
      result={
        !snap
          ? 'Liest …'
          : snap.softNav
            ? 'Du bist über einen Link hier. FCP und LCP gehören noch zur ersten Seite. Lade diese Seite neu.'
            : !snap.supported
              ? 'Dein Browser kennt renderBlockingStatus nicht. Welche Dateien blockieren, verrät er nicht.'
              : lastEnd === null || snap.fcp === null
                ? `${blocking.length} von ${rows.length} Dateien sind als blocking gemeldet.`
                : snap.fcp + 1 >= lastEnd
                  ? 'Das erste Bild (FCP) kam erst, als die letzte blockierende Datei da war.'
                  : 'Eine blocking-Datei kam nach dem FCP. Das Wort heißt nur: Sie kann blockieren.'
      }
      details={[
        {
          label: 'Mehr Zahlen',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Dateien', value: rows.length },
                  { label: 'davon blocking', value: snap?.supported ? blocking.length : 'unbekannt' },
                  { label: 'Übers Netz', value: bytes(rows.reduce((s, r) => s + r.transfer, 0)) },
                  { label: 'Entpackt', value: bytes(rows.reduce((s, r) => s + r.decoded, 0)) },
                  { label: 'Aus dem Cache', value: cached },
                ]}
              />
              <p>Das HTML selbst zählt hier nicht mit.</p>
            </>
          ),
        },
      ]}
    >
      <ul className="rl-files" aria-label="Dateien dieser Seite">
        {list.slice(0, SHOWN).map((r) => (
          <li key={r.key}>
            <code>{r.name}</code>
            <span>
              {r.type}, {ms(r.duration)}, {bytes(r.decoded)}
              {r.blocking && sort !== 'blocking' ? ', blocking' : ''}
            </span>
          </li>
        ))}
        {snap && list.length === 0 && <li>{snap.supported ? 'Keine Datei gemeldet.' : 'Für diesen Browser nicht lesbar.'}</li>}
        {list.length > SHOWN && <li className="rl-files-more">und {list.length - SHOWN} weitere</li>}
      </ul>
      <Facts
        items={[
          { label: 'Letzte blocking-Datei da', value: lastEnd === null ? '–' : ms(lastEnd) },
          { label: 'FCP', value: snap?.fcp ? ms(snap.fcp) : 'kein Wert' },
          { label: 'LCP', value: lcp ? ms(lcp) : 'kein Wert' },
        ]}
      />
    </MiniPlayground>
  );
}
