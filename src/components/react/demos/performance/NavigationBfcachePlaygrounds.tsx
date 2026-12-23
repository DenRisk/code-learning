'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Select, Slider } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/navigation-bfcache.css';

/*
 * Drei kleine Playgrounds für performance/navigation-bfcache. Präfix: nbf-
 * 1. Kam diese Seite aus dem bfcache? Liest den Navigation-Eintrag dieses Dokuments
 *    (type, notRestoredReasons) und protokolliert pageshow/pagehide. pageshow- und pagehide-
 *    Listener blockieren den bfcache nicht. Es wird bewusst KEIN unload-Listener angelegt.
 * 2. Speculation-Rules-Baukasten: erzeugt JSON nur als Text. Die Regeln werden NICHT in die
 *    Seite eingefügt, damit kein Besucher ungefragt andere Seiten vorlädt. Gezählt werden nur
 *    Links im Artikel, auf die die Regel passen würde.
 * 3. Wie schnell ist Zurück? Reine Rechnung mit ausgedachten Modellwerten, keine Messung.
 * Keine Anfragen an fremde Server, keine Eingaben werden ausgeführt.
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const fmt = (n: number) => Math.round(n).toLocaleString('de-DE');

function Mini({ children }: { children: ReactNode }) {
  return <div className="nbf-mini">{children}</div>;
}

/** Pfad ohne basePath, z.B. /performance/csr-ssr-ssg/ */
function localPath(url: string): string {
  try {
    const p = new URL(url, location.href).pathname;
    return BASE && p.startsWith(BASE) ? p.slice(BASE.length) || '/' : p;
  } catch {
    return url;
  }
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Kam diese Seite aus dem bfcache?                                                         */
/* ------------------------------------------------------------------------------------------ */

interface NrrNode {
  reasons?: { reason: string }[] | null;
  children?: NrrNode[] | null;
}

type NrrState = { kind: 'unsupported' } | { kind: 'null' } | { kind: 'reasons'; reasons: string[] };

interface NavInfo {
  type: string;
  path: string;
  nrr: NrrState;
}

/** Sammelt alle Gründe, auch aus same-origin-iframes (children) */
function collectReasons(node: NrrNode | null | undefined, out: string[] = []): string[] {
  if (!node) return out;
  for (const r of node.reasons ?? []) out.push(r.reason);
  for (const c of node.children ?? []) collectReasons(c, out);
  return out;
}

function readNav(): NavInfo | null {
  const entry = performance.getEntriesByType('navigation')[0] as (PerformanceNavigationTiming & { notRestoredReasons?: NrrNode | null }) | undefined;
  if (!entry) return null;
  let nrr: NrrState;
  if (!('notRestoredReasons' in entry)) nrr = { kind: 'unsupported' };
  else if (entry.notRestoredReasons == null) nrr = { kind: 'null' };
  else nrr = { kind: 'reasons', reasons: collectReasons(entry.notRestoredReasons) };
  return { type: entry.type, path: localPath(entry.name), nrr };
}

interface LogLine {
  id: number;
  time: string;
  text: string;
  tone: 'good' | 'info';
}

const OTHER_LESSON = '/performance/csr-ssr-ssg/';

export function BfcacheCheckPlayground() {
  const [nav, setNav] = useState<NavInfo | null>(null);
  const [here, setHere] = useState('');
  const [log, setLog] = useState<LogLine[]>([]);
  const [restores, setRestores] = useState(0);
  const [counter, setCounter] = useState(0);
  const nextId = useRef(0);
  const mountLogged = useRef(false);

  useEffect(() => {
    const add = (text: string, tone: LogLine['tone'] = 'info') => {
      const time = new Date().toLocaleTimeString('de-DE');
      const id = nextId.current++;
      setLog((l) => [...l, { id, time, text, tone }].slice(-4));
    };
    setNav(readNav());
    setHere(localPath(location.href));
    // Strict Mode führt den Effekt zweimal aus: den Hinweis nur einmal schreiben
    if (!mountLogged.current) add('eingehängt, erstes pageshow lief davor');
    mountLogged.current = true;
    const onShow = (e: PageTransitionEvent) => {
      add(`pageshow, persisted: ${e.persisted}`, e.persisted ? 'good' : 'info');
      if (e.persisted) setRestores((n) => n + 1);
      // Nach einem normalen Neuladen gäbe es einen neuen Eintrag, hier also nur zur Sicherheit
      setNav(readNav());
    };
    const onHide = (e: PageTransitionEvent) => add(`pagehide, persisted: ${e.persisted}`);
    window.addEventListener('pageshow', onShow);
    window.addEventListener('pagehide', onHide);
    return () => {
      window.removeEventListener('pageshow', onShow);
      window.removeEventListener('pagehide', onHide);
    };
  }, []);

  const nrrText = !nav
    ? '…'
    : nav.nrr.kind === 'unsupported'
      ? 'nicht unterstützt'
      : nav.nrr.kind === 'null'
        ? 'null'
        : nav.nrr.reasons.length
          ? nav.nrr.reasons.join(', ')
          : 'keine Gründe';
  const softNav = nav && here && nav.path !== here;

  let result: ReactNode;
  if (restores > 0) {
    result = (
      <p>
        <strong>Aus dem bfcache.</strong> Der Zähler steht noch auf {counter}: Der JavaScript-Zustand lag im Speicher. Kein neues Laden, also kein neuer Navigation-Eintrag.
      </p>
    );
  } else if (nav?.type === 'back_forward') {
    result = (
      <p>
        <strong>Zurück, aber neu geladen.</strong> Kein <code>persisted: true</code>, der Zähler startet bei 0. Die Gründe stehen in <code>notRestoredReasons</code>.
      </p>
    );
  } else {
    result = (
      <p>
        Zähl hoch, öffne die andere Lektion und drück dort <strong>Zurück</strong>.
      </p>
    );
  }

  return (
    <Mini>
      <Playground
        title="Aus dem bfcache?"
        task={<p>Echte Werte dieser Seite. Der Link lädt ein neues Dokument.</p>}
        onReset={() => {
          setCounter(0);
          setRestores(0);
          setLog([]);
        }}
        controls={
          <div className="nbf-actions">
            <button type="button" className="btn btn-ghost nbf-btn" onClick={() => setCounter((c) => c + 1)}>
              Zähler: {counter}
            </button>
            {/* Bewusst ein normales <a> mit basePath statt next/link: Nur so entsteht eine echte
                Dokument-Navigation. Eine App-Navigation mit next/link würde den bfcache nie nutzen. */}
            <a className="btn btn-ghost nbf-btn" href={`${BASE}${OTHER_LESSON}`}>
              Andere Lektion
            </a>
          </div>
        }
        preview={
          <div className="nbf-box">
            <p className="nbf-box-kicker">Vom Browser gelesen</p>
            <dl className="nbf-facts">
              <div>
                <dt>
                  <code>type</code>
                </dt>
                <dd>{nav?.type ?? '…'}</dd>
              </div>
              <div>
                <dt>
                  <code>notRestoredReasons</code>
                </dt>
                <dd>{nrrText}</dd>
              </div>
              <div>
                <dt>
                  <code>persisted: true</code>
                </dt>
                <dd>{restores}×</dd>
              </div>
            </dl>
            <div className="nbf-log" role="log" aria-label="Protokoll der Page-Transition-Events">
              {log.length === 0 ? (
                <p className="nbf-log-empty">Noch keine Events.</p>
              ) : (
                <ol className="nbf-log-list">
                  {log.map((l) => (
                    <li key={l.id} className={l.tone === 'good' ? 'nbf-log-good' : undefined}>
                      <span className="nbf-log-time">{l.time}</span> {l.text}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        }
        result={
          <>
            {result}
            {softNav && (
              <p>
                Der Eintrag gehört zu <code>{nav.path}</code>: Du kamst per App-Navigation hierher.
              </p>
            )}
          </>
        }
        note="Im Dev-Server blockieren no-store und die Hot-Reload-Verbindung den bfcache."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Speculation-Rules-Baukasten                                                              */
/* ------------------------------------------------------------------------------------------ */

type RuleKind = 'list' | 'document';
type Action = 'prefetch' | 'prerender';
type Eagerness = 'default' | 'immediate' | 'eager' | 'moderate' | 'conservative';

const LIST_URLS = ['/performance/csr-ssr-ssg/', '/performance/http-caching/'];
const DOC_PATTERN = '/performance/*';

const EAGERNESS: { value: Eagerness; label: string }[] = [
  { value: 'default', label: 'nicht angegeben' },
  { value: 'immediate', label: 'immediate' },
  { value: 'eager', label: 'eager' },
  { value: 'moderate', label: 'moderate' },
  { value: 'conservative', label: 'conservative' },
];

/** Auslöser laut Chrome-Doku „Prerender pages in Chrome“ (Stand 13. November 2026) */
const TRIGGER: Record<Exclude<Eagerness, 'default'>, string> = {
  immediate: 'sofort',
  eager: '10 ms Hover, mobil 50 ms nach Sichtbarkeit',
  moderate: '200 ms Hover oder Drücken, mobil per Heuristik',
  conservative: 'beim Drücken auf den Link',
};

/** Kompakt formatiertes JSON, damit es am Handy kurz bleibt (gültiges JSON) */
function buildRules(kind: RuleKind, action: Action, eagerness: Eagerness): string {
  const body =
    kind === 'list'
      ? ['    "urls": [', LIST_URLS.map((u) => `      "${u}"`).join(',\n'), '    ]']
      : ['    "where": {', `      "href_matches": "${DOC_PATTERN}"`, '    }'];
  const lines = [...body];
  if (eagerness !== 'default') lines[lines.length - 1] += ',';
  if (eagerness !== 'default') lines.push(`    "eagerness": "${eagerness}"`);
  return ['{', `  "${action}": [{`, ...lines, '  }]', '}'].join('\n');
}

export function SpeculationRulesPlayground() {
  const [kind, setKind] = useState<RuleKind>('document');
  const [action, setAction] = useState<Action>('prefetch');
  const [eagerness, setEagerness] = useState<Eagerness>('moderate');
  const [links, setLinks] = useState<string[] | null>(null);

  useEffect(() => {
    // Nur lesen: Links im Artikeltext dieser Seite, gleicher Ursprung, nicht diese Seite selbst
    const here = localPath(location.href);
    const found: string[] = [];
    document.querySelectorAll<HTMLAnchorElement>('#inhalt .prose a[href]').forEach((a) => {
      if (a.closest('.demo-island')) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin) return;
      const path = localPath(url.href);
      if (path === here) return;
      found.push(path);
    });
    setLinks(found);
  }, []);

  const effective: Exclude<Eagerness, 'default'> = eagerness === 'default' ? (kind === 'list' ? 'immediate' : 'conservative') : eagerness;
  // href_matches mit * am Ende vereinfacht als Präfix-Vergleich
  const matches = (links ?? []).filter((p) => (kind === 'list' ? LIST_URLS.includes(p) : p.startsWith('/performance/')));
  const distinct = new Set(matches).size;
  const code = buildRules(kind, action, eagerness);

  const limit =
    effective === 'immediate'
      ? action === 'prerender'
        ? '10 Prerenders'
        : '50 Prefetches'
      : action === 'prerender'
        ? '2 Prerenders (FIFO)'
        : '2 Prefetches, mobil 6 (FIFO)';

  return (
    <MiniPlayground
      title="Regel bauen"
      task="Die Regel entsteht nur als Text. Diese Seite führt sie nicht aus."
      onReset={() => {
        setKind('document');
        setAction('prefetch');
        setEagerness('moderate');
      }}
      controls={
        <div className="nbf-grid">
          <Select
            label="Regel"
            value={kind}
            options={[
              { value: 'list', label: 'Liste' },
              { value: 'document', label: 'Dokument' },
            ]}
            onChange={setKind}
          />
          <Select
            label="Aktion"
            value={action}
            options={[
              { value: 'prefetch', label: 'prefetch' },
              { value: 'prerender', label: 'prerender' },
            ]}
            onChange={setAction}
          />
          <div className="nbf-span">
            <Select label="eagerness" value={eagerness} options={EAGERNESS} onChange={setEagerness} />
          </div>
        </div>
      }
      result={
        <>
          Chrome {action === 'prefetch' ? 'holt nur das Dokument' : 'rendert die Seite samt JS vorab'}. Auslöser
          {eagerness === 'default' ? ` (Standard: ${effective})` : ''}: {TRIGGER[effective]}.
        </>
      }
      details={[{ label: 'Regel als JSON', content: <MiniCode lang="text" label="JSON" code={code} /> }]}
    >
      <Facts
        items={[
          { label: 'Limit in Chrome', value: limit },
          { label: 'Passende Links im Artikel', value: links ? `${matches.length} (${distinct} ${distinct === 1 ? 'Seite' : 'Seiten'})` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wie schnell ist Zurück? (Modell)                                                         */
/* ------------------------------------------------------------------------------------------ */

type Seg = 'net' | 'render' | 'js' | 'restore';

const SEG_LABEL: Record<Seg, string> = {
  net: 'Netz',
  render: 'Parsen, Rendern',
  js: 'JavaScript',
  restore: 'Wiederherstellen',
};

/** Ausgedachte Modellwerte in ms */
const RENDER = 120;
const RESTORE = 20;
const MAX_RTT = 600;
const MAX_JS = 800;
const SCALE = 2 * MAX_RTT + RENDER + MAX_JS;

interface Row {
  key: string;
  label: string;
  segs: { seg: Seg; ms: number }[];
}

function speedRows(rtt: number, js: number): Row[] {
  return [
    { key: 'net', label: 'Neu laden', segs: [{ seg: 'net', ms: 2 * rtt }, { seg: 'render', ms: RENDER }, { seg: 'js', ms: js }] },
    { key: 'http', label: 'HTTP-Cache', segs: [{ seg: 'render', ms: RENDER }, { seg: 'js', ms: js }] },
    { key: 'bfc', label: 'bfcache', segs: [{ seg: 'restore', ms: RESTORE }] },
    { key: 'pre', label: 'Prerender', segs: [{ seg: 'restore', ms: RESTORE }] },
  ];
}

const total = (r: Row) => r.segs.reduce((s, x) => s + x.ms, 0);

export function BackSpeedPlayground() {
  const [rtt, setRtt] = useState(200);
  const [js, setJs] = useState(300);
  const rows = speedRows(rtt, js);
  const [net, http, bfc] = rows.map(total);

  return (
    <Mini>
      <Playground
        title="Wie schnell ist Zurück?"
        task={<p>Berechnete Zeiten nach dem Klick, keine Messung.</p>}
        onReset={() => {
          setRtt(200);
          setJs(300);
        }}
        controls={
          <div className="nbf-two">
            <Slider label="RTT" value={rtt} min={50} max={MAX_RTT} step={50} unit=" ms" onChange={setRtt} />
            <Slider label="JavaScript" value={js} min={0} max={MAX_JS} step={50} unit=" ms" onChange={setJs} />
          </div>
        }
        preview={
          <div className="nbf-tl">
            <div className="nbf-tl-rows" role="img" aria-label={`Modell: neu übers Netz ${fmt(net)} ms, zurück mit HTTP-Cache ${fmt(http)} ms, zurück aus dem bfcache ${fmt(bfc)} ms, vorgerenderte Seite ${fmt(RESTORE)} ms`}>
              {rows.map((r) => (
                <div key={r.key} className="nbf-tl-row">
                  <span className="nbf-tl-label">{r.label}</span>
                  <span className="nbf-tl-track">
                    {r.segs.map((s) => (
                      <span key={s.seg} className={`nbf-seg nbf-seg-${s.seg}`} style={{ width: `${(s.ms / SCALE) * 100}%` }} />
                    ))}
                  </span>
                  <span className="nbf-tl-val">{fmt(total(r))} ms</span>
                </div>
              ))}
            </div>
            <ul className="nbf-legend" aria-label="Legende">
              {(Object.keys(SEG_LABEL) as Seg[]).map((s) => (
                <li key={s}>
                  <span className={`nbf-dot nbf-seg-${s}`} aria-hidden="true" />
                  {SEG_LABEL[s]}
                </li>
              ))}
            </ul>
          </div>
        }
        previewLabel="Modell"
        result={
          <>
            <p>
              Der HTTP-Cache spart nur das Netz ({fmt(net - http)} ms), der Rest läuft neu. bfcache und Prerender haben die Arbeit schon vor dem Klick erledigt.
            </p>
          </>
        }
        note="Modell mit ausgedachten Werten: zwei Rundreisen, ohne Verbindungsaufbau und Bilder."
      />
    </Mini>
  );
}
