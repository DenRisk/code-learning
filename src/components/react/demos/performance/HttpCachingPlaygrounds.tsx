'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/http-caching.css';

/*
 * Drei kleine Playgrounds für performance/http-caching.
 * 1. Ist es frisch? Reine Rechnung nach RFC 9111 (4.2.1 Reihenfolge, 4.2.2 Heuristik, 5.2.2 Direktiven),
 *    RFC 5861 (stale-while-revalidate) und RFC 8246 (immutable). Modell, keine Messung.
 * 2. Revalidierung: bedingte Anfrage mit If-None-Match / If-Modified-Since, Antwort 304 oder 200 (RFC 9110, Modell).
 * 3. Echte Resource-Timing-Einträge dieses Tabs, eingeteilt nach transferSize.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="hca-mini">{children}</div>;
}

const YEAR = 31536000;

/** Sekunden lesbar: 45 s, 10 min, 1 h 30 min, 1 Jahr */
function fmtDur(s: number): string {
  if (s >= YEAR) return s === YEAR ? '1 Jahr' : `${Math.round(s / YEAR)} Jahre`;
  if (s < 60) return `${s} s`;
  if (s < 3600) return s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)} min ${s % 60} s`;
  if (s >= 86400) {
    const d = s / 86400;
    return Number.isInteger(d) ? `${d} ${d === 1 ? 'Tag' : 'Tage'}` : `≈ ${Math.round(d)} Tage`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

const nf = new Intl.NumberFormat('de-DE');

/* ------------------------------------------------------------------------------------------ */
/* 1. Ist es frisch?                                                                          */
/* ------------------------------------------------------------------------------------------ */

type PresetId = 'max600' | 'nocache' | 'nostore' | 'must' | 'swr' | 'private' | 'smaxage' | 'expires' | 'expmax' | 'heur' | 'immutable';
type CacheKind = 'private' | 'shared';

interface Preset {
  label: string;
  headers: string[];
}

const DATE = 'Date: Thu, 10 Dec 2026 12:00:00 GMT';

const PRESETS: Record<PresetId, Preset> = {
  max600: { label: 'max-age=600', headers: ['Cache-Control: max-age=600', 'ETag: "a1"'] },
  nocache: { label: 'no-cache', headers: ['Cache-Control: no-cache', 'ETag: "a1"'] },
  nostore: { label: 'no-store', headers: ['Cache-Control: no-store'] },
  must: { label: 'max-age=300, must-revalidate', headers: ['Cache-Control: max-age=300, must-revalidate', 'ETag: "a1"'] },
  swr: { label: 'max-age=300, stale-while-revalidate=600', headers: ['Cache-Control: max-age=300,', '  stale-while-revalidate=600', 'ETag: "a1"'] },
  private: { label: 'private, max-age=600', headers: ['Cache-Control: private, max-age=600', 'ETag: "a1"'] },
  smaxage: { label: 'max-age=60, s-maxage=900', headers: ['Cache-Control: max-age=60, s-maxage=900', 'ETag: "a1"'] },
  expires: { label: 'nur Expires (20 min nach Date)', headers: [DATE, 'Expires: Thu, 10 Dec 2026 12:20:00 GMT'] },
  expmax: { label: 'max-age=120 und Expires (20 min)', headers: ['Cache-Control: max-age=120', DATE, 'Expires: Thu, 10 Dec 2026 12:20:00 GMT'] },
  heur: { label: 'nur Last-Modified (2 h vor Date)', headers: [DATE, 'Last-Modified: Thu, 10 Dec 2026 10:00:00 GMT'] },
  immutable: { label: 'max-age=31536000, immutable', headers: ['Cache-Control: max-age=31536000, immutable'] },
};

interface Freshness {
  stored: boolean;
  /** Lebensdauer in Sekunden, null bei no-cache (vor jeder Nutzung fragen) */
  lifetime: number | null;
  rule: string;
  swr: number;
  mustRevalidate: boolean;
  immutable: boolean;
  heuristic: boolean;
  why?: string;
}

/** Lebensdauer nach RFC 9111, Abschnitt 4.2.1: s-maxage (geteilt), max-age, Expires − Date, Heuristik */
function freshness(id: PresetId, kind: CacheKind): Freshness {
  const base = { stored: true, swr: 0, mustRevalidate: false, immutable: false, heuristic: false };
  switch (id) {
    case 'max600':
      return { ...base, lifetime: 600, rule: 'max-age' };
    case 'nocache':
      return { ...base, lifetime: null, rule: 'no-cache' };
    case 'nostore':
      return { ...base, stored: false, lifetime: null, rule: 'no-store', why: 'no-store verbietet jedem Cache das Speichern.' };
    case 'must':
      return { ...base, lifetime: 300, rule: 'max-age', mustRevalidate: true };
    case 'swr':
      return { ...base, lifetime: 300, rule: 'max-age', swr: 600 };
    case 'private':
      return kind === 'shared'
        ? { ...base, stored: false, lifetime: null, rule: 'private', why: 'private verbietet geteilten Caches wie einem CDN das Speichern.' }
        : { ...base, lifetime: 600, rule: 'max-age (private erlaubt den Browser-Cache)' };
    case 'smaxage':
      // s-maxage enthält für geteilte Caches die Bedeutung von proxy-revalidate (RFC 9111, 5.2.2.10)
      return kind === 'shared'
        ? { ...base, lifetime: 900, rule: 's-maxage (nur für geteilte Caches)', mustRevalidate: true }
        : { ...base, lifetime: 60, rule: 'max-age (s-maxage gilt hier nicht)' };
    case 'expires':
      return { ...base, lifetime: 1200, rule: 'Expires − Date' };
    case 'expmax':
      return { ...base, lifetime: 120, rule: 'max-age (Expires wird ignoriert)' };
    case 'heur':
      // RFC 9111, 4.2.2: "A typical setting of this fraction might be 10%."
      return { ...base, lifetime: 720, rule: 'Heuristik: 10 % von 2 h', heuristic: true };
    case 'immutable':
      return { ...base, lifetime: YEAR, rule: 'max-age', immutable: true };
  }
}

type Verdict = 'none' | 'always' | 'fresh' | 'swr' | 'revalidate';

const VERDICT_TEXT: Record<Verdict, string> = {
  none: 'Nicht gespeichert',
  always: 'Gespeichert, aber erst fragen',
  fresh: 'Frisch: direkt aus dem Cache',
  swr: 'Alt, aber sofort ausgeliefert',
  revalidate: 'Abgelaufen: erst fragen',
};

const AXIS = 1800; // 30 Minuten

export function FreshnessPlayground() {
  const [preset, setPreset] = useState<PresetId>('max600');
  const [minutes, setMinutes] = useState(5);
  const [kind, setKind] = useState<CacheKind>('private');

  const f = freshness(preset, kind);
  const age = minutes * 60;
  const L = f.lifetime;
  const verdict: Verdict = !f.stored ? 'none' : L === null ? 'always' : L > age ? 'fresh' : age < L + f.swr ? 'swr' : 'revalidate';

  const pct = (s: number) => `${(Math.min(s, AXIS) / AXIS) * 100}%`;
  const freshEnd = L === null ? 0 : Math.min(L, AXIS);
  const swrEnd = L === null ? 0 : Math.min(L + f.swr, AXIS);

  let text: string;
  switch (verdict) {
    case 'none':
      text = `${f.why} Jede Anfrage lädt die ganze Antwort.`;
      break;
    case 'always':
      text = 'Jede Nutzung braucht eine bedingte Anfrage. Kommt 304, spart das den Body.';
      break;
    case 'fresh':
      text = f.immutable
        ? 'Kein Byte übers Netz. immutable: auch beim Neuladen nicht nachfragen.'
        : `Alter unter der Lebensdauer: kein Byte übers Netz.${f.heuristic ? ' Die Lebensdauer ist vom Cache geschätzt.' : ''}`;
      break;
    case 'swr':
      text = 'Im Fenster von stale-while-revalidate: alte Antwort sofort, Nachfrage im Hintergrund.';
      break;
    case 'revalidate':
      text = f.mustRevalidate
        ? 'Bedingte Anfrage nötig. Ohne Server: Fehler (meist 504), keine alte Antwort.'
        : 'Bedingte Anfrage nötig (304 oder 200). Nur ohne Verbindung darf der Cache die alte zeigen.';
      break;
  }

  return (
    <Mini>
      <Playground
        title="Ist es frisch?"
        task={<p>Darf der Cache sie ohne Anfrage nutzen? Gerechnet nach RFC 9111.</p>}
        onReset={() => {
          setPreset('max600');
          setMinutes(5);
          setKind('private');
        }}
        controls={
          <>
            <Select label="Antwort-Header" value={preset} options={(Object.keys(PRESETS) as PresetId[]).map((k) => ({ value: k, label: PRESETS[k].label }))} onChange={setPreset} />
            <Slider label="Alter der Antwort" value={minutes} min={0} max={30} unit=" min" onChange={setMinutes} />
            <Segmented
              label="Cache"
              value={kind}
              options={[
                { value: 'private', label: 'Browser' },
                { value: 'shared', label: 'CDN' },
              ]}
              onChange={setKind}
            />
          </>
        }
        preview={
          <div className="hca-box">
            <pre className="hca-headers" aria-label="Gespeicherte Antwort-Header">
              {PRESETS[preset].headers.join('\n')}
            </pre>
            <div className="hca-tl" aria-hidden="true">
              {!f.stored ? (
                <span className="hca-seg hca-seg-none" style={{ left: 0, width: '100%' }} />
              ) : L === null ? (
                <span className="hca-seg hca-seg-stale" style={{ left: 0, width: '100%' }} />
              ) : (
                <>
                  <span className="hca-seg hca-seg-fresh" style={{ left: 0, width: pct(freshEnd) }} />
                  {f.swr > 0 && swrEnd > freshEnd && <span className="hca-seg hca-seg-swr" style={{ left: pct(freshEnd), width: `calc(${pct(swrEnd)} - ${pct(freshEnd)})` }} />}
                  {swrEnd < AXIS && <span className="hca-seg hca-seg-stale" style={{ left: pct(swrEnd), width: `calc(100% - ${pct(swrEnd)})` }} />}
                </>
              )}
              <span className="hca-marker" style={{ left: pct(age) }} />
            </div>
            <div className="hca-axis" aria-hidden="true">
              <span>0</span>
              <span>10 min</span>
              <span>20 min</span>
              <span>30 min</span>
            </div>
            <div className="hca-verdict" data-v={verdict} role="status">
              <b>{VERDICT_TEXT[verdict]}</b>
              <span className="hca-why">
                {text} Regel: {f.rule}.
              </span>
            </div>
            <dl className="hca-vals">
              <div>
                <dt>Lebensdauer</dt>
                <dd>{L === null ? '–' : fmtDur(L)}</dd>
              </div>
              <div>
                <dt>Alter</dt>
                <dd>{fmtDur(age)}</dd>
              </div>
              <div>
                <dt>{L !== null && L > age ? 'Noch frisch' : 'Abgelaufen seit'}</dt>
                <dd>{L === null ? '–' : fmtDur(Math.abs(L - age))}</dd>
              </div>
            </dl>
          </div>
        }
        note="Modell ohne Uhrabweichung. Grün frisch, gelb stale-while-revalidate, grau abgelaufen."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Revalidierung mit 304                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Validator = 'etag' | 'lm' | 'both';
type Change = 'same' | 'touch' | 'changed';

const LM_OLD = 'Mon, 07 Dec 2026 09:00:00 GMT';
const LM_NEW = 'Thu, 10 Dec 2026 08:00:00 GMT';
const BODY_OLD = 48000;
const BODY_NEW = 51200;

export function RevalidationPlayground() {
  const [validator, setValidator] = useState<Validator>('etag');
  const [change, setChange] = useState<Change>('same');

  const useEtag = validator !== 'lm';
  const useLm = validator !== 'etag';
  // ETag als Hash des Inhalts: neu speichern ohne Änderung lässt ihn gleich. Last-Modified ändert sich.
  const etagMatch = change !== 'changed';
  const lmMatch = change === 'same';
  const notModified = useEtag ? etagMatch : lmMatch;
  const newEtag = change === 'changed' ? '"v2"' : '"v1"';
  const newLm = change === 'same' ? LM_OLD : LM_NEW;
  const body = change === 'changed' ? BODY_NEW : BODY_OLD;

  const request = ['GET /app.css', ...(useEtag ? ['If-None-Match: "v1"'] : []), ...(useLm ? [`If-Modified-Since: ${LM_OLD}`] : [])];
  const response = notModified
    ? ['304 Not Modified', ...(useEtag ? [`ETag: ${newEtag}`] : []), '(kein Body)']
    : ['200 OK', ...(useEtag ? [`ETag: ${newEtag}`] : []), ...(useLm ? [`Last-Modified: ${newLm}`] : []), `(Body: ${nf.format(body)} Bytes)`];

  const bodyBytes = notModified ? 0 : body;
  const transfer = bodyBytes + 300;

  let text: string;
  if (useEtag && useLm) {
    text = `Laut RFC 9110 zählt nur If-None-Match, If-Modified-Since wird ignoriert. ${notModified ? 'Der ETag passt: 304.' : 'Der ETag passt nicht: 200.'}`;
  } else if (useEtag) {
    text = notModified
      ? `Der ETag passt${change === 'touch' ? ', der Inhalt ist ja gleich' : ''}. 304 ohne Body, der Browser nutzt seine Kopie.`
      : 'Neuer Inhalt, neuer ETag: 200 mit neuem Body.';
  } else {
    text = notModified
      ? 'Das Datum passt: 304 ohne Body.'
      : change === 'touch'
        ? 'Gleicher Inhalt, aber neueres Datum: Der Browser lädt alles noch einmal.'
        : 'Die Datei ist neuer: 200 mit neuem Body.';
  }

  return (
    <Mini>
      <Playground
        title="Nachfragen mit 304"
        task={<p>Kommt 304 oder 200? „Neu gespeichert“: gleicher Inhalt, neues Datum.</p>}
        onReset={() => {
          setValidator('etag');
          setChange('same');
        }}
        controls={
          <>
            <Segmented
              label="Validator"
              value={validator}
              options={[
                { value: 'etag', label: 'ETag' },
                { value: 'lm', label: 'Last-Modified' },
                { value: 'both', label: 'beide' },
              ]}
              onChange={setValidator}
            />
            <Segmented
              label="Datei auf dem Server"
              value={change}
              options={[
                { value: 'same', label: 'gleich' },
                { value: 'touch', label: 'neu gespeichert' },
                { value: 'changed', label: 'geändert' },
              ]}
              onChange={setChange}
            />
          </>
        }
        preview={
          <div className="hca-box">
            <ol className="hca-steps">
              <li>
                <span className="hca-step-l">1 · Anfrage mit den Werten der Kopie</span>
                <pre className="hca-headers">{request.join('\n')}</pre>
              </li>
              <li>
                <span className="hca-step-l">2 · Antwort</span>
                <pre className="hca-headers" data-status={notModified ? '304' : '200'}>
                  {response.join('\n')}
                </pre>
              </li>
            </ol>
            <p className="hca-small" role="status">
              {text}
            </p>
            <dl className="hca-vals">
              <div>
                <dt>Rundreisen</dt>
                <dd>1</dd>
              </div>
              <div>
                <dt>Body übers Netz</dt>
                <dd>{nf.format(bodyBytes)} B</dd>
              </div>
              <div>
                <dt>transferSize</dt>
                <dd>{nf.format(transfer)}</dd>
              </div>
            </dl>
          </div>
        }
        note="Modell, ETag als Hash des Inhalts. transferSize wie in Resource Timing: Body plus 300."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Woher kamen die Dateien dieser Seite?                                                   */
/* ------------------------------------------------------------------------------------------ */

type Origin = 'net' | 'reval' | 'cache' | 'hidden';

const ORIGIN_TEXT: Record<Origin, string> = {
  net: 'übers Netz (200)',
  reval: 'revalidiert (304)',
  cache: 'aus dem Cache',
  hidden: 'keine Angabe',
};
const ORDER: Origin[] = ['net', 'reval', 'cache', 'hidden'];

interface Entry {
  name: string;
  origin: Origin;
  transfer: number;
}

function classify(e: PerformanceResourceTiming): Origin {
  // Laut Resource Timing: 0 = lokaler Cache, 300 = 304 (nur Header), sonst Body + 300.
  if (e.transferSize === 0) return e.decodedBodySize > 0 ? 'cache' : 'hidden';
  if (e.transferSize === 300 && e.decodedBodySize > 0) return 'reval';
  return 'net';
}

function shortName(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split('/').filter(Boolean).pop() ?? u.pathname;
    return (u.pathname.endsWith('/') ? u.pathname : last) || '/';
  } catch {
    return url;
  }
}

function readEntries(): Entry[] {
  const nav = performance.getEntriesByType('navigation') as PerformanceResourceTiming[];
  const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return [...nav, ...res].map((e) => ({ name: shortName(e.name), origin: classify(e), transfer: e.transferSize }));
}

type Host = 'local' | 'pages' | 'other';

export function PageCachePlayground() {
  const [entries, setEntries] = useState<Entry[] | 'unsupported' | null>(null);
  const [show, setShow] = useState<Origin>('net');
  const [host, setHost] = useState<Host>('other');

  const read = useCallback(() => {
    if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
      setEntries('unsupported');
      return;
    }
    setEntries(readEntries());
  }, []);

  useEffect(() => {
    const h = location.hostname;
    setHost(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(h) ? 'local' : h === 'denrisk.github.io' ? 'pages' : 'other');
    read();
    // Nachgeladene Dateien kommen noch dazu
    const t = window.setTimeout(read, 2500);
    return () => window.clearTimeout(t);
  }, [read]);

  const list = Array.isArray(entries) ? entries : null;
  const count = (o: Origin) => (list ? list.filter((e) => e.origin === o).length : 0);
  const max = Math.max(1, ...ORDER.map(count));
  const shown = list ? list.filter((e) => e.origin === show).slice(0, 3) : [];
  const bytes = list ? list.reduce((s, e) => s + e.transfer, 0) : 0;


  const hostText =
    host === 'local'
      ? 'Dev-Server: HTML mit no-store, Dateien mit no-cache und ETag. Nach dem Neuladen kommen die meisten als 304.'
      : host === 'pages'
        ? 'GitHub Pages: max-age=600 für alles. Lädst du binnen 10 Minuten neu, kommen die Dateien aus dem Cache.'
        : 'Lade die Seite neu und vergleiche.';

  return (
    <Mini>
      <Playground
        title="Woher kamen die Dateien?"
        task={<p>Echte Einträge dieses Tabs nach transferSize. Lade neu und vergleiche.</p>}
        onReset={() => {
          setShow('net');
          read();
        }}
        controls={
          <Segmented
            label="Liste zeigt"
            value={show}
            options={[
              { value: 'net', label: 'Netz' },
              { value: 'reval', label: '304' },
              { value: 'cache', label: 'Cache' },
              { value: 'hidden', label: 'unklar' },
            ]}
            onChange={(v) => {
              setShow(v);
              read();
            }}
          />
        }
        preview={
          entries === 'unsupported' ? (
            <p className="hca-warn">Dein Browser liefert keine Timing-Einträge.</p>
          ) : !list ? (
            <p className="hca-soft">Lese Einträge …</p>
          ) : (
            <div className="hca-box">
              <div className="hca-bars" role="table" aria-label="Einträge je Herkunft">
                {ORDER.map((o) => (
                  <div className="hca-bar-row" role="row" key={o} data-o={o}>
                    <span className="hca-bar-label" role="rowheader">
                      {ORIGIN_TEXT[o]}
                    </span>
                    <span className="hca-bar-track" role="cell" aria-label={`${count(o)} Einträge`}>
                      <span className="hca-bar" style={{ width: `${(count(o) / max) * 100}%` }} />
                    </span>
                    <span className="hca-bar-n" role="cell">
                      {count(o)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="hca-small">
                <b>{list.length}</b> Einträge, <b>{nf.format(Math.round(bytes / 1024))} KB</b> übertragen
              </p>
              {shown.length > 0 ? (
                <ul className="hca-files" aria-label={`Beispiele: ${ORIGIN_TEXT[show]}`}>
                  {shown.map((e, i) => (
                    <li key={i}>
                      <code>{e.name}</code>
                      <span className="hca-soft"> {nf.format(e.transfer)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hca-small hca-soft">Keine Einträge in „{ORIGIN_TEXT[show]}“.</p>
              )}
            </div>
          )
        }
        result={list ? <p>{hostText}</p> : null}
        note={
          <>
            Auf diesem Gerät gemessen. „Keine Angabe“: z.B. fremd ohne Timing-Allow-Origin, siehe{' '}
            <Link href="/performance/performance-apis/">Performance-APIs</Link>.
          </>
        }
      />
    </Mini>
  );
}
