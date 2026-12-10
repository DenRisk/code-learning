'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/cache-busting.css';

/*
 * Drei kleine Playgrounds für performance/cache-busting.
 * 1. Hash als Dateiname: echte SHA-256-Berechnung mit crypto.subtle über einen Text.
 *    Der Text ist nur Daten, er wird nie ausgeführt.
 * 2. Deploy-Modell: welche Dateien der Browser vor und nach einem Deploy lädt (vereinfachtes Modell).
 * 3. Diese Seite: liest die echten Skript- und Stylesheet-URLs dieser Seite aus dem DOM.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="cbu-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Hash als Dateiname                                                                      */
/* ------------------------------------------------------------------------------------------ */

const START_TEXT = "export const price = 42;\nexport const label = 'Preis';";

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

const hasSubtle = () => typeof crypto !== 'undefined' && typeof crypto.subtle?.digest === 'function';

export function HashNamePlayground() {
  const id = useId();
  const [text, setText] = useState(START_TEXT);
  const [hex, setHex] = useState<string | null>(null);
  const [startHex, setStartHex] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!hasSubtle()) {
      setSupported(false);
      return;
    }
    let live = true;
    sha256Hex(START_TEXT).then((h) => live && setStartHex(h));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!hasSubtle()) return;
    let live = true;
    sha256Hex(text).then((h) => live && setHex(h));
    return () => {
      live = false;
    };
  }, [text]);

  const bytes = new TextEncoder().encode(text).length;
  const short = hex?.slice(0, 8);
  const startShort = startHex?.slice(0, 8);
  const same = hex !== null && hex === startHex;
  const diffChars = hex && startHex ? [...hex].filter((c, i) => c !== startHex[i]).length : 0;

  return (
    <Mini>
      <Playground
        title="Neuer Inhalt, neuer Name"
        task={<p>Ändere ein einziges Zeichen. Der Text wird nur gehasht, nie ausgeführt.</p>}
        onReset={() => setText(START_TEXT)}
        controls={
          <>
            <div className="pg-field">
              <label htmlFor={id}>Inhalt von app.js</label>
              <textarea
                id={id}
                className="cbu-text"
                rows={2}
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            <button type="button" className="btn btn-ghost cbu-btn" onClick={() => setText((t) => `${t} `)}>
              Leerzeichen anhängen
            </button>
          </>
        }
        preview={
          <div className="cbu-box">
            {!supported ? (
              <p className="cbu-muted">
                crypto.subtle fehlt hier. Es gibt die API nur in einem sicheren Kontext (HTTPS oder localhost).
              </p>
            ) : (
              <>
                <p className="cbu-file" aria-live="polite">
                  app.<mark className="cbu-hash">{short ?? '…'}</mark>.js
                </p>
                <p className="cbu-muted cbu-small">
                  Start: <code>app.{startShort ?? '…'}.js</code>
                </p>
              </>
            )}
          </div>
        }
        result={
          supported && hex ? (
            <>
              <dl className="cbu-stats" aria-label="Im Browser berechnet">
                <div>
                  <dt>Bytes</dt>
                  <dd>{bytes}</dd>
                </div>
                <div>
                  <dt>Name</dt>
                  <dd>{same ? 'gleich' : 'neu'}</dd>
                </div>
                <div>
                  <dt>Hex-Stellen anders</dt>
                  <dd>{diffChars} von 64</dd>
                </div>
              </dl>
              <p>
                {same
                  ? 'Gleicher Inhalt, gleicher Hash, gleicher Name. Der Browser darf die Datei aus dem Cache nehmen.'
                  : 'Anderer Inhalt, anderer Name. Für den Cache ist das eine neue Datei, die alte bleibt unangetastet.'}
              </p>
            </>
          ) : (
            <p>Hash wird berechnet …</p>
          )
        }
        note={
          <>
            Echt berechnet: SHA-256 per <code>crypto.subtle.digest</code>, erste 8 Hex-Zeichen.
          </>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Deploy-Modell                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Strategy = 'long' | 'nocache' | 'hash';
type Visit = 'first' | 'repeat' | 'deploy';
type Fetch = 'net' | '304' | 'cache';

interface ModelFile {
  key: 'html' | 'app' | 'vendor' | 'css';
  plain: string;
  /** Beispiel-Hashes vor und nach dem Deploy (ausgedacht) */
  hashed: [string, string];
  kb: number;
}

// Größen sind Modellwerte. Beim Deploy ändert sich nur app.js.
const FILES: ModelFile[] = [
  { key: 'html', plain: 'index.html', hashed: ['index.html', 'index.html'], kb: 20 },
  { key: 'app', plain: 'app.js', hashed: ['app.3f2a9c1d.js', 'app.7be41f02.js'], kb: 120 },
  { key: 'vendor', plain: 'vendor.js', hashed: ['vendor.a91c0e55.js', 'vendor.a91c0e55.js'], kb: 300 },
  { key: 'css', plain: 'style.css', hashed: ['style.5d02b7e4.css', 'style.5d02b7e4.css'], kb: 40 },
];

const HEADERS: Record<Strategy, string> = {
  long: 'HTML:   no-cache\nAssets: max-age=31536000',
  nocache: 'alle:   no-cache',
  hash: 'HTML:   no-cache\nAssets: max-age=31536000, immutable',
};

interface Row {
  file: ModelFile;
  name: string;
  how: Fetch;
  /** Version, die der Browser am Ende benutzt */
  version: 1 | 2;
  /** Version, die auf dem Server liegt */
  current: 1 | 2;
}

/** Vereinfachtes Modell: Der Cache stammt vom ersten Besuch, alle Antworten sind noch frisch (max-age nicht abgelaufen). */
function model(strategy: Strategy, visit: Visit): Row[] {
  const deployed = visit === 'deploy';
  return FILES.map((file) => {
    const name = strategy === 'hash' ? file.hashed[deployed ? 1 : 0] : file.plain;
    // Nur HTML und app.js ändern sich beim Deploy (v2), vendor.js und style.css bleiben v1
    const changed = deployed && (file.key === 'html' || file.key === 'app');
    const current = changed ? 2 : 1;
    let how: Fetch;
    if (visit === 'first') how = 'net';
    // no-cache: immer fragen, 304 wenn unverändert
    else if (file.key === 'html' || strategy === 'nocache') how = changed ? 'net' : '304';
    // Hash: neue URL ist noch nicht im Cache
    else if (strategy === 'hash') how = changed ? 'net' : 'cache';
    // lange max-age ohne Hash: gleiche URL, noch frisch, also aus dem Cache, auch wenn der Server Neues hat
    else how = 'cache';
    const version = how === 'cache' ? 1 : current;
    return { file, name, how, version, current };
  });
}

const HOW_LABEL: Record<Fetch, string> = { net: '200 geladen', '304': '304', cache: 'aus Cache' };

export function DeployModelPlayground() {
  const [strategy, setStrategy] = useState<Strategy>('long');
  const [visit, setVisit] = useState<Visit>('deploy');

  const rows = model(strategy, visit);
  const requests = rows.filter((r) => r.how !== 'cache').length;
  const kb = rows.filter((r) => r.how === 'net').reduce((s, r) => s + r.file.kb, 0);
  const stale = rows.filter((r) => r.version !== r.current);

  return (
    <Mini>
      <Playground
        title="Nach dem Deploy"
        task={<p>Berechnet, nicht gemessen. Der Deploy ändert nur app.js.</p>}
        onReset={() => {
          setStrategy('long');
          setVisit('deploy');
        }}
        controls={
          <>
            <Segmented
              label="Strategie"
              value={strategy}
              options={[
                { value: 'long', label: 'lange max-age' },
                { value: 'nocache', label: 'no-cache' },
                { value: 'hash', label: 'Hash' },
              ]}
              onChange={setStrategy}
            />
            <Segmented
              label="Besuch"
              value={visit}
              options={[
                { value: 'first', label: 'erster' },
                { value: 'repeat', label: 'wieder' },
                { value: 'deploy', label: 'nach Deploy' },
              ]}
              onChange={setVisit}
            />
          </>
        }
        preview={
          <div className="cbu-box">
            <pre className="cbu-code" aria-label="Cache-Control der Dateien">
              {HEADERS[strategy]}
            </pre>
            <ul className="cbu-rows" aria-label="Dateien bei diesem Besuch">
              {rows.map((r) => (
                <li key={r.file.key} className="cbu-row">
                  <span className="cbu-name">{r.name}</span>
                  <span className="cbu-badge" data-how={r.how}>
                    {HOW_LABEL[r.how]}
                  </span>
                  <span className="cbu-ver" data-stale={r.version !== r.current ? '' : undefined}>
                    v{r.version}
                    {r.version !== r.current && <span className="cbu-sr"> (veraltet)</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <>
            <dl className="cbu-stats" aria-label="Im Modell berechnet">
              <div>
                <dt>Requests</dt>
                <dd>{requests}</dd>
              </div>
              <div>
                <dt>Geladen</dt>
                <dd>{kb} KB</dd>
              </div>
              <div>
                <dt>Stand</dt>
                <dd>{stale.length ? 'gemischt' : 'aktuell'}</dd>
              </div>
            </dl>
            <p>
              {visit === 'first' && 'Leerer Cache: Alles kommt übers Netz.'}
              {visit === 'repeat' &&
                (strategy === 'nocache'
                  ? 'Vier Rundreisen für viermal „unverändert“ (304).'
                  : 'Nur das HTML wird nachgefragt (304), der Rest kommt ohne Request.')}
              {visit === 'deploy' &&
                (strategy === 'long'
                  ? 'app.js ist noch frisch im Cache: neues HTML trifft alten Code.'
                  : strategy === 'nocache'
                    ? 'Aktuell, aber jede unveränderte Datei kostet eine Rundreise.'
                    : 'Nur die neue URL app.7be41f02.js lädt, der Rest bleibt im Cache.')}
            </p>
          </>
        }
        note={<>Vereinfachtes Modell: Cache vom ersten Besuch, noch frisch. Größen und Hashes ausgedacht.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Diese Seite                                                                             */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'js' | 'css';

interface Asset {
  url: string;
  dir: string;
  before: string;
  hash: string;
  after: string;
  query: string;
}

/**
 * Sucht einen Hash im Dateinamen. Heuristik:
 * - webpack [contenthash]: mindestens 8 Hex-Zeichen nach - oder .
 * - Vite: 8 Zeichen aus A-Z, a-z, 0-9, _ und - nach einem -
 * - Turbopack (Next.js 16): 13 Zeichen aus a-z, 0-9, _ und - direkt vor .js/.css (im Dev-Server mit "._" davor)
 * Ein Hash braucht mindestens eine Ziffer und einen Buchstaben.
 */
const HASH_RULES = [
  /^(.*[.-])([0-9a-f]{8,})(\.(?:js|css|mjs))$/,
  /^(.*?)([0-9a-z_-]{13})((?:\._)?\.(?:js|css|mjs))$/,
  /^(.*-)([0-9A-Za-z_-]{8})(\.(?:js|css|mjs))$/,
];

function splitHash(file: string): { before: string; hash: string; after: string } {
  const mixed = (s: string) => /\d/.test(s) && /[a-z]/i.test(s);
  for (const rule of HASH_RULES) {
    const m = rule.exec(file);
    if (m && mixed(m[2])) return { before: m[1], hash: m[2], after: m[3] };
  }
  return { before: file, hash: '', after: '' };
}

function readAssets(kind: Kind): Asset[] {
  const urls =
    kind === 'js'
      ? Array.from(document.scripts, (s) => s.src)
      : Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), (l) => l.href);
  const seen = new Set<string>();
  const out: Asset[] = [];
  for (const raw of urls) {
    if (!raw || seen.has(raw)) continue;
    seen.add(raw);
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      continue;
    }
    if (u.origin !== window.location.origin) continue;
    const path = decodeURIComponent(u.pathname);
    const cut = path.lastIndexOf('/') + 1;
    const file = path.slice(cut);
    out.push({ url: raw, dir: path.slice(0, cut), ...splitHash(file), query: u.search });
  }
  return out;
}

export function ThisPageAssetsPlayground() {
  const [kind, setKind] = useState<Kind>('js');
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const listId = useId();
  const alive = useRef(true);

  const read = useCallback(() => {
    if (alive.current) setAssets(readAssets(kind));
  }, [kind]);

  useEffect(() => {
    // Strict Mode hängt doppelt ein: im Effect wieder auf true setzen
    alive.current = true;
    read();
    return () => {
      alive.current = false;
    };
  }, [read]);

  const total = assets?.length ?? 0;
  const hashed = assets?.filter((a) => a.hash).length ?? 0;
  const dirs = assets ? Array.from(new Set(assets.map((a) => a.dir))) : [];
  const withQuery = assets?.filter((a) => a.query).length ?? 0;

  return (
    <Mini>
      <Playground
        title="Diese Seite"
        task={<p>Echte Dateien dieser Seite, aus dem DOM gelesen. Markiert: der Hash.</p>}
        onReset={() => setKind('js')}
        controls={
          <>
            <Segmented
              label="Dateien"
              value={kind}
              options={[
                { value: 'js', label: 'Skripte' },
                { value: 'css', label: 'Stylesheets' },
              ]}
              onChange={setKind}
            />
            <button type="button" className="btn btn-ghost cbu-btn" onClick={read}>
              Neu einlesen
            </button>
          </>
        }
        preview={
          <div className="cbu-box">
            {assets === null ? (
              <p className="cbu-muted">Wird gelesen …</p>
            ) : total === 0 ? (
              <p className="cbu-muted">Keine Dateien dieser Art vom eigenen Ursprung gefunden.</p>
            ) : (
              <>
                <p className="cbu-muted cbu-small">
                  Ordner:{' '}
                  {dirs.map((d, i) => (
                    <span key={d}>
                      {i > 0 && ', '}
                      <code>{d}</code>
                    </span>
                  ))}
                </p>
                <div
                  id={listId}
                  className="cbu-list"
                  tabIndex={0}
                  role="region"
                  aria-label={kind === 'js' ? 'Skripte dieser Seite' : 'Stylesheets dieser Seite'}
                >
                  <ul className="cbu-ul">
                    {assets.map((a) => (
                      <li key={a.url} className="cbu-item">
                        {a.before}
                        {a.hash && <mark className="cbu-hash">{a.hash}</mark>}
                        {a.after}
                        {a.query && <span className="cbu-q">{a.query}</span>}
                        {!a.hash && <span className="cbu-sr"> (kein Hash erkannt)</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        }
        result={
          assets ? (
            <>
              <dl className="cbu-stats" aria-label="Aus dem DOM dieser Seite gelesen">
                <div>
                  <dt>Dateien</dt>
                  <dd>{total}</dd>
                </div>
                <div>
                  <dt>mit Hash</dt>
                  <dd>{hashed}</dd>
                </div>
                <div>
                  <dt>mit Query</dt>
                  <dd>{withQuery}</dd>
                </div>
              </dl>
              <p>
                {total > 0 && hashed === total
                  ? 'Jede Datei trägt einen Hash: neuer Inhalt, neue URL.'
                  : total > 0
                    ? `${total - hashed} ${total - hashed === 1 ? 'Datei hat' : 'Dateien haben'} keinen erkannten Hash, z.B. Polyfills im Dev-Server.`
                    : 'Nichts zu zählen.'}
              </p>
            </>
          ) : (
            <p>Noch nicht gelesen.</p>
          )
        }
        note={
          <>
            Echte URLs aus <code>document.scripts</code> und Stylesheet-Links. Den Hash erkennt eine einfache Regel.
          </>
        }
      />
    </Mini>
  );
}
