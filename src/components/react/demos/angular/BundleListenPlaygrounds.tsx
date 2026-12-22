'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-bundle-listen.css';

/*
 * Zwei kleine Modelle für angular/bundle-listen (Eventportal einer Stadt).
 * Hier läuft kein Angular und kein Build. Die Größen sind Beispielwerte.
 * Nachgebautes Verhalten, geprüft Dezember 2026:
 * - Initial ist, was main.ts statisch erreicht; import() in loadChildren schneidet einen Lazy Chunk ab.
 *   Ein statischer Import aus einer eager geladenen Datei zieht das Modul zurück in den Start.
 * - Budget type "initial" misst laut angular.dev das „Initial Total“ der Build-Ausgabe.
 *   Neue Projekte (strict): Warnung ab 500kB, Fehler ab 1MB (Schematic application, angular-cli 22.0.x).
 * - NgOptimizedImage (Quelltext ng_optimized_image.ts, 22.3.x): loading = priority ? eager : lazy,
 *   fetchpriority = priority ? high : auto, decoding = priority ? sync : (decoding ?? auto),
 *   fill → style.position absolute; Preload-Link nur mit priority beim Server-Rendering (Guide).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was landet im Start-Paket?                                                               */
/* ------------------------------------------------------------------------------------------ */

type Fall = 'eager' | 'lazy' | 'falle';

interface Chunk {
  name: string;
  kb: number;
}

interface FallInfo {
  code: string;
  initial: Chunk[];
  lazy: Chunk[];
  msg: string;
}

const FAELLE: Record<Fall, FallInfo> = {
  eager: {
    code: "import { Admin } from './admin/admin';\n{ path: 'admin', component: Admin }",
    initial: [
      { name: 'Kern + Start', kb: 320 },
      { name: 'Eventliste', kb: 90 },
      { name: 'Admin', kb: 150 },
      { name: 'Chart-Lib', kb: 560 },
    ],
    lazy: [],
    msg: 'Alles hängt an main.ts. Jeder Besucher lädt Admin und Charts mit, das Budget meldet einen Fehler.',
  },
  lazy: {
    code: "{ path: 'admin',\n  loadChildren: () => import('./admin/admin.routes') }",
    initial: [
      { name: 'Kern + Start', kb: 320 },
      { name: 'Eventliste', kb: 90 },
    ],
    lazy: [
      { name: 'Admin', kb: 150 },
      { name: 'Chart-Lib', kb: 560 },
    ],
    msg: 'import() schneidet den Admin-Bereich ab. Er lädt erst, wenn jemand /admin öffnet.',
  },
  falle: {
    code: "// event-liste.ts (eager)\nimport { kurzStatistik } from '../admin/charts';",
    initial: [
      { name: 'Kern + Start', kb: 320 },
      { name: 'Eventliste', kb: 90 },
      { name: 'Chart-Lib', kb: 560 },
    ],
    lazy: [{ name: 'Admin', kb: 150 }],
    msg: 'Ein statischer Import aus der Eventliste holt die Chart-Lib zurück in den Start. Die Route bleibt lazy.',
  },
};

const FALL_OPTIONS: { value: Fall; label: string }[] = [
  { value: 'eager', label: 'eager' },
  { value: 'lazy', label: 'lazy' },
  { value: 'falle', label: 'Falle' },
];

const WARN_KB = 500;
const ERROR_KB = 1024;
const SCALE_KB = 1200;

function budgetStatus(total: number): { label: string; kind: 'ok' | 'warn' | 'error' } {
  if (total >= ERROR_KB) return { label: 'Fehler: über 1MB', kind: 'error' };
  if (total >= WARN_KB) return { label: 'Warnung: über 500kB', kind: 'warn' };
  return { label: 'im Budget', kind: 'ok' };
}

function ChunkRows({ chunks, label }: { chunks: Chunk[]; label: string }) {
  return (
    <ul className="ngbl-rows" aria-label={label}>
      {chunks.map((c) => (
        <li key={c.name}>
          <span className="ngbl-row-name">{c.name}</span>
          <span className="ngbl-bar" aria-hidden="true">
            <span style={{ width: `${(c.kb / SCALE_KB) * 100}%` }} />
          </span>
          <span className="ngbl-row-kb">{c.kb} kB</span>
        </li>
      ))}
    </ul>
  );
}

export function StartPaketPlayground() {
  const [fall, setFall] = useState<Fall>('eager');
  const f = FAELLE[fall];
  const total = f.initial.reduce((s, c) => s + c.kb, 0);
  const status = budgetStatus(total);

  return (
    <div className="ngbl-mini">
      <Playground
        title="Was landet im Start-Paket?"
        task={<p>Achte auf „Initial total“ und das Budget.</p>}
        onReset={() => setFall('eager')}
        controls={
          <div className="ngbl-ctl">
            <Segmented label="Admin-Route" value={fall} options={FALL_OPTIONS} onChange={setFall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbl-stack">
            <pre className="ngbl-code">
              <code>{f.code}</code>
            </pre>
            <p className="ngbl-head">Initial chunk files</p>
            <ChunkRows chunks={f.initial} label="Initial, lädt beim Start" />
            <p className="ngbl-total" data-kind={status.kind}>
              <span>Initial total: {total} kB</span>
              <span className="ngbl-chip">{status.label}</span>
            </p>
            <p className="ngbl-head">Lazy chunk files</p>
            {f.lazy.length > 0 ? (
              <ChunkRows chunks={f.lazy} label="Lazy, lädt bei Bedarf" />
            ) : (
              <p className="ngbl-empty">keine</p>
            )}
          </div>
        }
        result={
          <p role="status" className="ngbl-result">
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Größen sind Beispielwerte, Budget wie in neuen Projekten.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was macht NgOptimizedImage aus dem img?                                                  */
/* ------------------------------------------------------------------------------------------ */

type Bild = 'standard' | 'priority' | 'fill';

interface BildInfo {
  code: string;
  rows: { attr: string; wert: string; neu?: boolean }[];
  msg: string;
}

const BILDER: Record<Bild, BildInfo> = {
  standard: {
    code: '<img ngSrc="markt.jpg" width="800" height="450" alt="…">',
    rows: [
      { attr: 'loading', wert: 'lazy' },
      { attr: 'fetchpriority', wert: 'auto' },
      { attr: 'decoding', wert: 'auto' },
      { attr: 'Preload (SSR)', wert: 'nein' },
    ],
    msg: 'Ohne priority lädt das Bild lazy. Richtig für Eventkarten weiter unten, falsch für das Titelbild.',
  },
  priority: {
    code: '<img ngSrc="stadtfest.jpg" width="1600" height="900" priority alt="…">',
    rows: [
      { attr: 'loading', wert: 'eager', neu: true },
      { attr: 'fetchpriority', wert: 'high', neu: true },
      { attr: 'decoding', wert: 'sync', neu: true },
      { attr: 'Preload (SSR)', wert: 'ja', neu: true },
    ],
    msg: 'priority macht das Bild zum Kandidaten für LCP: sofort laden, hohe Priorität, beim SSR ein Preload.',
  },
  fill: {
    code: '<div class="foto"> <!-- position: relative -->\n  <img ngSrc="markt.jpg" fill alt="…">\n</div>',
    rows: [
      { attr: 'loading', wert: 'lazy' },
      { attr: 'fetchpriority', wert: 'auto' },
      { attr: 'style', wert: 'position: absolute', neu: true },
      { attr: 'width/height', wert: 'nicht nötig', neu: true },
    ],
    msg: 'fill füllt den Elternblock. Der braucht eine Position, sonst sitzt das Bild an der falschen Stelle.',
  },
};

const BILD_OPTIONS: { value: Bild; label: string }[] = [
  { value: 'standard', label: 'Standard' },
  { value: 'priority', label: 'priority' },
  { value: 'fill', label: 'fill' },
];

export function NgImagePlayground() {
  const [bild, setBild] = useState<Bild>('standard');
  const b = BILDER[bild];

  return (
    <div className="ngbl-mini">
      <Playground
        title="Was setzt die Direktive?"
        task={<p>Vergleiche, welche Attribute NgOptimizedImage am img setzt.</p>}
        onReset={() => setBild('standard')}
        controls={
          <div className="ngbl-ctl">
            <Segmented label="Bild" value={bild} options={BILD_OPTIONS} onChange={setBild} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbl-stack">
            <pre className="ngbl-code">
              <code>{b.code}</code>
            </pre>
            <table className="ngbl-map">
              <caption className="sr-only">Was im DOM am img ankommt</caption>
              <thead>
                <tr>
                  <th scope="col">Attribut</th>
                  <th scope="col">Wert</th>
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r) => (
                  <tr key={r.attr} data-neu={r.neu || undefined}>
                    <th scope="row">
                      <code>{r.attr}</code>
                    </th>
                    <td>
                      <code>{r.wert}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="ngbl-result">
            {b.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Werte laut Quelltext 22.3.x.</>}
      />
    </div>
  );
}
