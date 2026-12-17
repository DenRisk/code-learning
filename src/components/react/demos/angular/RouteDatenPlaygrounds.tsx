'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-route-daten.css';

/*
 * Zwei kleine Modelle für angular/route-daten (Smart-City-App, Haltestellen).
 * Hier läuft kein Angular und die echte Adresse der Seite ändert sich nicht.
 * Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von Angular 22.3:
 * - BaseRouteReuseStrategy.shouldReuseRoute: future.routeConfig === curr.routeConfig.
 *   /haltestellen/42 → /haltestellen/43 trifft dieselbe Route: Die Komponente bleibt.
 * - advanceActivatedRoute: route.snapshot wird bei jeder Navigation ersetzt, params/queryParams/data
 *   senden nur, wenn sich der Wert geändert hat (shallowEqual).
 * - RoutedComponentInputBinder (withComponentInputBinding): Rangfolge query < params < data,
 *   Inputs ohne passenden Schlüssel werden auf undefined gesetzt ('alwaysUndefined', Standard).
 *   ComponentRef.setInput ignoriert gleiche Werte (Object.is).
 * - Router.createUrlTree: 'merge' = { ...aktuell, ...neu }, null/undefined entfernt den Parameter.
 *   Ohne queryParamsHandling ('replace') fallen die alten Query-Parameter weg.
 */

type LogKind = 'create' | 'input' | 'destroy' | 'nav' | 'stale';

interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

function Log({ entries, label, max }: { entries: LogEntry[]; label: string; max: number }) {
  return (
    <ol className="ngrd-log" aria-label={label}>
      {entries.slice(-max).map((e) => (
        <li key={e.id} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* Erfundene Haltestellen, nur für die Anzeige */
const STOPS: Record<string, string> = { '42': 'Hauptbahnhof', '43': 'Rathausmarkt', '44': 'Stadtpark' };
const fmt = (v: string | undefined) => (v === undefined ? 'undefined' : `'${v}'`);

/* ------------------------------------------------------------------------------------------ */
/* 1. snapshot oder Input-Binding                                                              */
/* ------------------------------------------------------------------------------------------ */

interface B {
  /** aktuelle id in der URL, null = Liste */
  url: string;
  /** Nummer der lebenden Instanz der Detail-Komponente */
  inst: number;
  /** Wert, den Variante A beim Erstellen aus dem Snapshot gelesen und gespeichert hat */
  saved: string;
  log: LogEntry[];
  seq: number;
}

function makeB(): B {
  return {
    url: '42',
    inst: 1,
    saved: '42',
    log: [
      { id: 1, text: '/haltestellen/42: #1 erstellt', kind: 'create' },
      { id: 2, text: "A: id = '42' · B: id() = '42'", kind: 'input' },
    ],
    seq: 2,
  };
}

const NEXT: Record<string, string> = { '42': '43', '43': '44', '44': '42' };

function stepB(s: B, act: 'next' | 'list'): { next: B; msg: string } {
  let seq = s.seq;
  const log = [...s.log];
  const push = (text: string, kind: LogKind) => log.push({ id: ++seq, text, kind });
  if (act === 'next') {
    const id = NEXT[s.url];
    push(`→ /${id}: gleiche Route, #${s.inst} bleibt`, 'nav');
    push(`B: setInput('id', '${id}') · A: unverändert`, 'stale');
    return {
      next: { ...s, url: id, log, seq },
      msg: `Wiederverwendet: B zeigt ${id}. A bleibt bei '${s.saved}', obwohl route.snapshot schon '${id}' enthält.`,
    };
  }
  const inst = s.inst + 1;
  const id = s.url;
  push(`→ Liste: #${s.inst} zerstört`, 'destroy');
  push(`→ /${id}: #${inst} erstellt, beide '${id}'`, 'create');
  return {
    next: { url: id, inst, saved: id, log, seq },
    msg: `Neue Instanz #${inst}: Der Konstruktor liest den Snapshot neu, beide stimmen. Der Fehler zeigt sich nur beim direkten Wechsel.`,
  };
}

const B_START = 'Wechsle direkt zur nächsten Haltestelle.';

export function SnapshotVsInputPlayground() {
  const [s, setS] = useState<B>(makeB);
  const [msg, setMsg] = useState(B_START);
  const run = (act: 'next' | 'list') => {
    const r = stepB(s, act);
    setS(r.next);
    setMsg(r.msg);
  };
  const stale = s.saved !== s.url;

  return (
    <div className="ngrd-mini">
      <Playground
        title="snapshot oder Input-Binding?"
        task={<p>Zwei Varianten in derselben Detail-Komponente.</p>}
        onReset={() => {
          setS(makeB());
          setMsg(B_START);
        }}
        controls={
          <div className="ngrd-ctl-row">
            <button type="button" className="btn btn-ghost ngrd-btn" onClick={() => run('next')}>
              Nächste Haltestelle
            </button>
            <button type="button" className="btn btn-ghost ngrd-btn" onClick={() => run('list')}>
              Über die Liste
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrd-stack">
            <div className="ngrd-urlrow">
              <p className="ngrd-url">
                <span className="sr-only">Adresse im Modell: /haltestellen/{s.url}</span>
                <span aria-hidden="true">
                  /haltestellen/
                  <span className="ngrd-part" data-part="path">
                    {s.url}
                  </span>
                </span>
              </p>
              <span className="ngrd-chip">Instanz #{s.inst}</span>
            </div>
            <div className="ngrd-pair">
              <div className="ngrd-card" data-stale={stale || undefined}>
                <p className="ngrd-card-head">
                  <strong>A</strong> snapshot, einmal gelesen
                </p>
                <code className="ngrd-c">{"snapshot.paramMap.get('id')"}</code>
                <p className="ngrd-val">
                  <code>id</code> = <strong>{fmt(s.saved)}</strong>
                </p>
                <p className="ngrd-card-out">
                  {STOPS[s.saved]} {stale && <span className="ngrd-warn">veraltet</span>}
                </p>
              </div>
              <div className="ngrd-card" data-ok="true">
                <p className="ngrd-card-head">
                  <strong>B</strong> Input Binding
                </p>
                <code className="ngrd-c">{'input.required<string>()'}</code>
                <p className="ngrd-val">
                  <code>id()</code> = <strong>{fmt(s.url)}</strong>
                </p>
                <p className="ngrd-card-out">{STOPS[s.url]}</p>
              </div>
            </div>
            <Log entries={s.log} label="Protokoll, letzte zwei Einträge" max={2} />
          </div>
        }
        result={
          <p role="status" className="ngrd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Eine URL, drei Arten von Daten                                                           */
/* ------------------------------------------------------------------------------------------ */

type Id = '42' | '43' | '44';
type Linie = 'alle' | 'U3' | '5';
type Seite = '1' | '2' | '3';

interface Url {
  id: Id;
  linie?: string;
  seite?: string;
}

interface A {
  url: Url;
  /** zuletzt gesetzte Input-Werte der Komponente */
  inputs: Record<string, string | undefined>;
  code: string;
  log: LogEntry[];
  seq: number;
}

/** Route data der Route 'haltestellen/:id' (statisch) */
const DATA = { breadcrumb: 'Haltestelle' };

/** Was der Router der Komponente gibt: query < path params < data. Fehlende Inputs: undefined. */
function inputsFor(url: Url): Record<string, string | undefined> {
  const query: Record<string, string> = {};
  if (url.linie !== undefined) query.linie = url.linie;
  if (url.seite !== undefined) query.seite = url.seite;
  const merged: Record<string, string> = { ...query, id: url.id, ...DATA }; // Rangfolge wie im Router
  return { id: merged.id, linie: merged.linie, seite: merged.seite, breadcrumb: merged.breadcrumb };
}

function urlText(url: Url): string {
  const q = [url.linie !== undefined ? `linie=${url.linie}` : '', url.seite !== undefined ? `seite=${url.seite}` : ''].filter(Boolean).join('&');
  return `/haltestellen/${url.id}${q ? `?${q}` : ''}`;
}

function makeA(): A {
  const url: Url = { id: '42' };
  return {
    url,
    inputs: inputsFor(url),
    code: "routerLink=\"/haltestellen/42\"",
    log: [{ id: 1, text: 'Detail-Komponente neu erstellt (#1)', kind: 'create' }],
    seq: 1,
  };
}

type AAction = { a: 'id'; id: Id } | { a: 'linie'; linie: Linie } | { a: 'seite'; seite: Seite };

function stepA(s: A, act: AAction): { next: A; msg: string } {
  let url: Url;
  let code: string;
  if (act.a === 'id') {
    // routerLink ohne queryParamsHandling: Query-Parameter fallen weg
    url = { id: act.id };
    code = `routerLink="/haltestellen/${act.id}"`;
  } else if (act.a === 'linie') {
    // Filter neu: Linie setzen, Seite zurück auf 1 (= Parameter entfernen)
    const linie = act.linie === 'alle' ? undefined : act.linie;
    url = { id: s.url.id, linie };
    code = `navigate([], { queryParams: { linie: ${linie ? `'${linie}'` : 'null'}, seite: null }, queryParamsHandling: 'merge' })`;
  } else {
    const seite = act.seite === '1' ? undefined : act.seite;
    url = { ...s.url, seite };
    code = `navigate([], { queryParams: { seite: ${seite ?? 'null'} }, queryParamsHandling: 'merge' })`;
  }
  if (urlText(url) === urlText(s.url)) return { next: s, msg: 'Gleiche URL: Der Router navigiert nicht (Standard: gleiche URL ignorieren).' };

  const inputs = inputsFor(url);
  const changed = Object.keys(inputs).filter((k) => !Object.is(inputs[k], s.inputs[k]));
  let seq = s.seq;
  const log = [...s.log];
  const push = (text: string, kind: LogKind) => log.push({ id: ++seq, text, kind });
  push(`wiederverwendet · ${changed.map((k) => `${k} = ${fmt(inputs[k])}`).join(', ')}`, 'input');

  let msg = `Nur ${changed.length === 1 ? 'ein Input ändert' : `${changed.length} Inputs ändern`} sich. Die Instanz bleibt.`;
  if (act.a === 'id' && (s.url.linie !== undefined || s.url.seite !== undefined))
    msg = 'Link ohne Query-Parameter: Linie und Seite fallen weg.';
  else if (act.a === 'seite')
    msg = url.seite
      ? `seite() ist der String '${url.seite}', keine Zahl.`
      : 'seite: null entfernt den Parameter, seite() ist wieder undefined.';
  else if (act.a === 'linie') msg = 'Neuer Filter: seite: null setzt die Seite zurück.';

  return { next: { url, inputs, code, log, seq }, msg };
}

const ID_OPTIONS: { value: Id; label: string }[] = [
  { value: '42', label: '42' },
  { value: '43', label: '43' },
  { value: '44', label: '44' },
];
const LINIE_OPTIONS: { value: Linie; label: string }[] = [
  { value: 'alle', label: 'alle' },
  { value: 'U3', label: 'U3' },
  { value: '5', label: 'Bus 5' },
];
const SEITE_OPTIONS: { value: Seite; label: string }[] = [
  { value: '1', label: '1' },
  { value: '2', label: '2' },
  { value: '3', label: '3' },
];

const A_START = 'Ändere Haltestelle, Linie und Seite.';

export function UrlTeilePlayground() {
  const [s, setS] = useState<A>(makeA);
  const [msg, setMsg] = useState(A_START);
  const run = (act: AAction) => {
    const r = stepA(s, act);
    setS(r.next);
    setMsg(r.msg);
  };
  const { url, inputs } = s;
  const hasQ = url.linie !== undefined || url.seite !== undefined;

  const rows: { key: string; part: 'path' | 'query' | 'data'; src: string }[] = [
    { key: 'id', part: 'path', src: 'Pfad' },
    { key: 'linie', part: 'query', src: 'Query' },
    { key: 'seite', part: 'query', src: 'Query' },
    { key: 'breadcrumb', part: 'data', src: 'Route data' },
  ];

  return (
    <div className="ngrd-mini">
      <Playground
        title="Eine URL, drei Arten von Daten"
        task={<p>Woher bekommt jedes Input seinen Wert?</p>}
        onReset={() => {
          setS(makeA());
          setMsg(A_START);
        }}
        controls={
          <div className="ngrd-ctl">
            <Segmented label="Haltestelle" value={url.id} options={ID_OPTIONS} onChange={(id) => run({ a: 'id', id })} />
            <Segmented label="Linie" value={(url.linie ?? 'alle') as Linie} options={LINIE_OPTIONS} onChange={(linie) => run({ a: 'linie', linie })} />
            <Segmented label="Seite" value={(url.seite ?? '1') as Seite} options={SEITE_OPTIONS} onChange={(seite) => run({ a: 'seite', seite })} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrd-stack">
            <p className="ngrd-url">
              <span className="sr-only">Adresse im Modell: {urlText(url)}</span>
              <span aria-hidden="true">
                /haltestellen/
                <span className="ngrd-part" data-part="path">
                  {url.id}
                </span>
                {hasQ && '?'}
                {url.linie !== undefined && (
                  <span className="ngrd-part" data-part="query">
                    linie={url.linie}
                  </span>
                )}
                {url.linie !== undefined && url.seite !== undefined && '&'}
                {url.seite !== undefined && (
                  <span className="ngrd-part" data-part="query">
                    seite={url.seite}
                  </span>
                )}
              </span>
            </p>
            <pre className="ngrd-code" aria-label="Letzte Navigation im Code">
              <code>{s.code}</code>
            </pre>
            <table className="ngrd-map">
              <caption className="sr-only">Inputs der Detail-Komponente und ihre Quelle</caption>
              <thead>
                <tr>
                  <th scope="col">Input</th>
                  <th scope="col">Wert</th>
                  <th scope="col">Quelle</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} data-part={r.part}>
                    <th scope="row">
                      <code>{r.key}()</code>
                    </th>
                    <td>
                      <code data-undef={inputs[r.key] === undefined || undefined}>{fmt(inputs[r.key])}</code>
                    </td>
                    <td>
                      <span className="ngrd-part" data-part={r.part}>
                        {r.src}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Log entries={s.log} label="Protokoll, letzte zwei Einträge" max={2} />
          </div>
        }
        result={
          <p role="status" className="ngrd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. <code>data</code> steht in der Route, nicht in der URL.</>}
      />
    </div>
  );
}
