'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-design-patterns.css';

/*
 * Zwei kleine Modelle für angular/design-patterns (Bestellübersicht eines Online-Shops).
 * Hier läuft kein Angular. Nachgebaut ist nur dokumentiertes Verhalten der DI
 * (angular.dev/guide/di/defining-dependency-providers, Quelltext 22.3.x, geprüft Dezember 2026):
 * - Eine abstrakte Klasse ist ein Token. Welche Umsetzung inject() liefert, entscheidet der Provider.
 * - multi: true sammelt alle Provider eines Tokens in einem Array (Reihenfolge = Registrierung).
 *   Ohne multi gewinnt im Environment Injector der zuletzt eingetragene Provider.
 *   Gemischt wirft der Injector im Dev-Modus „Cannot mix multi providers and regular providers“
 *   (r3_injector.ts). @for über ein einzelnes Objekt wirft NG0957 (list_reconciliation.ts).
 */

interface Order {
  id: string;
  total: string;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Repository tauschen                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Quelle = 'http' | 'memory' | 'fail';

const QUELLEN: Record<
  Quelle,
  { provider: string; orders: Order[]; log: string[]; msg: string; error?: boolean }
> = {
  http: {
    provider: '// app.config.ts\n{ provide: OrderRepository,\n  useClass: HttpOrderRepository }',
    orders: [
      { id: '#1001', total: '49,90 €' },
      { id: '#1002', total: '12,00 €' },
      { id: '#1003', total: '89,00 €' },
    ],
    log: ['inject → HttpOrderRepository', 'GET /api/orders → toOrder() × 3', 'orders(): 3 Bestellungen'],
    msg: 'app.config.ts nennt die HTTP-Umsetzung: Die Daten kommen vom Server.',
  },
  memory: {
    provider: '// TestBed\n{ provide: OrderRepository,\n  useClass: InMemoryOrderRepository }',
    orders: [
      { id: '#T-1', total: '1,00 €' },
      { id: '#T-2', total: '2,00 €' },
    ],
    log: ['inject → InMemoryOrderRepository', 'kein Request: Daten im Speicher', 'orders(): 2 Bestellungen'],
    msg: 'Im Test nennt TestBed eine andere Klasse. Facade und Seite bleiben gleich.',
  },
  fail: {
    provider: '// TestBed\n{ provide: OrderRepository,\n  useClass: FailingOrderRepository }',
    orders: [],
    log: ['inject → FailingOrderRepository', 'getAll() meldet einen Fehler', 'error() gesetzt, orders(): []'],
    msg: 'Ein Fake für den Fehlerfall: So testest du die Fehleranzeige ohne Server.',
    error: true,
  },
};

export function RepositoryTauschPlayground() {
  const [q, setQ] = useState<Quelle>('http');
  const cur = QUELLEN[q];

  return (
    <div className="ngdp-mini">
      <Playground
        title="Woher kommen die Daten?"
        task={<p>Wähl den Provider für das Token OrderRepository.</p>}
        onReset={() => setQ('http')}
        controls={
          <div className="ngdp-ctl">
            <Segmented
              label="Provider"
              value={q}
              options={[
                { value: 'http', label: 'HTTP' },
                { value: 'memory', label: 'Fake' },
                { value: 'fail', label: 'Fehler' },
              ]}
              onChange={(v) => setQ(v)}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdp-stack">
            <div className="ngdp-card" data-kind="same">
              <p className="ngdp-head">
                <strong>OrderPage, OrdersFacade</strong>
                <span className="ngdp-tag">unverändert</span>
              </p>
              <code className="ngdp-c">inject(OrderRepository)</code>
            </div>
            <div className="ngdp-card" data-kind="changed">
              <p className="ngdp-head">
                <strong>Provider</strong>
                <span className="ngdp-tag">gewählt</span>
              </p>
              <pre className="ngdp-code">
                <code>{cur.provider}</code>
              </pre>
            </div>
            <div className="ngdp-card" data-kind={cur.error ? 'error' : 'out'}>
              <p className="ngdp-head">
                <strong>Anzeige</strong>
              </p>
              {cur.error ? (
                <p className="ngdp-err">Bestellungen konnten nicht geladen werden.</p>
              ) : (
                <ul className="ngdp-list" aria-label="Angezeigte Bestellungen">
                  {cur.orders.map((o) => (
                    <li key={o.id}>
                      <span className="ngdp-id">{o.id}</span>
                      <span>{o.total}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <ol className="ngdp-log" aria-label="Ablauf">
              {cur.log.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngdp-result">
            {cur.msg}
          </p>
        }
        note={<>Modell, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Strategien per multi-Provider                                                             */
/* ------------------------------------------------------------------------------------------ */

type Art = 'multi' | 'ohne' | 'gemischt';

interface Exporter {
  cls: string;
  label: string;
}

const CSV: Exporter = { cls: 'CsvExporter', label: 'CSV' };
const PDF: Exporter = { cls: 'PdfExporter', label: 'PDF' };
const XLS: Exporter = { cls: 'ExcelExporter', label: 'Excel' };

const START_MSG = 'Klick auf ein Format. Die Seite kennt nur das Token.';

function providerLines(art: Art, list: Exporter[]): string {
  return list
    .map((e, i) => {
      const multi = art === 'multi' || (art === 'gemischt' && i !== 1);
      return `{ …, useClass: ${e.cls}${multi ? ', multi: true' : ''} }`;
    })
    .join('\n');
}

export function ExportStrategienPlayground() {
  const [art, setArt] = useState<Art>('multi');
  const [excel, setExcel] = useState(false);
  const [msg, setMsg] = useState(START_MSG);

  const list = excel ? [CSV, PDF, XLS] : [CSV, PDF];
  const last = list[list.length - 1];

  const reset = () => {
    setArt('multi');
    setExcel(false);
    setMsg(START_MSG);
  };

  let injected: string;
  let error: string | null = null;
  if (art === 'multi') {
    injected = `[${list.map((e) => e.cls).join(', ')}]`;
  } else if (art === 'ohne') {
    injected = `${last.cls} (ein Objekt, kein Array)`;
    error = 'NG0957: @for expected an array or an iterable, but got object.';
  } else {
    injected = 'nichts: Der Injector bricht ab';
    error = 'Cannot mix multi providers and regular providers (Dev-Modus)';
  }

  return (
    <div className="ngdp-mini">
      <Playground
        title="Strategien per multi"
        task={<p>Drei Provider-Varianten für ORDER_EXPORTERS.</p>}
        onReset={reset}
        controls={
          <div className="ngdp-ctl">
            <Segmented
              label="Provider"
              value={art}
              options={[
                { value: 'multi', label: 'multi' },
                { value: 'ohne', label: 'ohne' },
                { value: 'gemischt', label: 'gemischt' },
              ]}
              onChange={(v) => {
                setArt(v);
                setMsg(START_MSG);
              }}
            />
            <Toggle
              label="Excel dazu"
              checked={excel}
              onChange={(v) => {
                setExcel(v);
                setMsg(v ? 'Eine Klasse und eine Provider-Zeile mehr. Die Seite bleibt gleich.' : START_MSG);
              }}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdp-stack">
            <pre className="ngdp-code" aria-label="Provider der Route">
              <code>{providerLines(art, list)}</code>
            </pre>
            <p className="ngdp-line">
              <code>inject(ORDER_EXPORTERS)</code> → <code>{injected}</code>
            </p>
            <div className="ngdp-card" data-kind={error ? 'error' : 'out'}>
              <p className="ngdp-head">
                <strong>OrderPage</strong>
                <code className="ngdp-c">@for (e of exporters)</code>
              </p>
              {error ? (
                <p className="ngdp-err">{error}</p>
              ) : (
                <div className="ngdp-row">
                  {list.map((e) => (
                    <button
                      key={e.cls}
                      type="button"
                      className="btn btn-ghost ngdp-btn"
                      onClick={() => setMsg(`${e.cls}.export() erzeugt eine ${e.label}-Datei mit 3 Bestellungen.`)}
                    >
                      {e.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        }
        result={
          <p role="status" className="ngdp-result">
            {error
              ? art === 'ohne'
                ? `Ohne multi gewinnt der letzte Provider. inject() liefert nur ${last.cls}, die Schleife scheitert.`
                : 'Ein Eintrag ohne multi: true neben anderen mit: Im Dev-Modus wirft der Injector.'
              : msg}
          </p>
        }
        note={<>Modell, kein echtes Angular.</>}
      />
    </div>
  );
}
