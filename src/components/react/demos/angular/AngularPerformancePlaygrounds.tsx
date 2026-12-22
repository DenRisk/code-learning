'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-angular-performance.css';

/*
 * Zwei kleine Modelle für angular/angular-performance (Lagerliste im Shop-Backoffice).
 * Hier läuft kein Angular. Nachgebaut ist nur dokumentiertes Verhalten
 * (geprüft Dezember 2026, Angular 22.3):
 * - Jede Prüfung einer Komponente wertet alle Ausdrücke ihres Templates aus, also auch
 *   Methodenaufrufe (angular.dev/best-practices/slow-computations).
 * - computed() rechnet nur neu, wenn sich ein gelesenes Signal geändert hat (angular.dev/guide/signals).
 * - Eine reine Pipe ruft transform() nur bei geänderten Eingabewerten auf. Eine Mutation am selben
 *   Objekt erkennt sie nicht (angular.dev/guide/templates/pipes, angular.dev/api/core/Pipe).
 */

interface Article {
  id: number;
  name: string;
  stock: number;
  /** Zählt neue Objekte: gleiche Version = gleiche Referenz */
  ver: number;
}

/* Erfundene Artikel, nur für die Anzeige */
const START: Article[] = [
  { id: 1, name: 'Schraube', stock: 120, ver: 0 },
  { id: 2, name: 'Schrauber', stock: 3, ver: 0 },
  { id: 3, name: 'Dübel', stock: 0, ver: 0 },
  { id: 4, name: 'Scharnier', stock: 5, ver: 0 },
];

const label = (stock: number) => (stock === 0 ? 'leer' : stock < 5 ? 'knapp' : 'da');

/* ------------------------------------------------------------------------------------------ */
/* 1. Methode oder computed: was ein Uhr-Tick kostet                                           */
/* ------------------------------------------------------------------------------------------ */

const QUERIES = ['', 'Schr'];
const ROWS = 500;

export function ComputedOderMethodePlayground() {
  const [q, setQ] = useState(0);
  const [secs, setSecs] = useState(0);
  const [method, setMethod] = useState(1);
  const [comp, setComp] = useState(1);
  const [log, setLog] = useState<string[]>(['Erstes Rendern: beide 1×']);

  const push = (line: string) => setLog((l) => [line, ...l].slice(0, 4));

  const reset = () => {
    setQ(0);
    setSecs(0);
    setMethod(1);
    setComp(1);
    setLog(['Erstes Rendern: beide 1×']);
  };

  const tick = () => {
    setSecs((s) => s + 1);
    setMethod((n) => n + 1);
    push('Uhr: Methode 1×, computed 0×');
  };

  const search = () => {
    const next = (q + 1) % QUERIES.length;
    setQ(next);
    setMethod((n) => n + 1);
    setComp((n) => n + 1);
    push(`Suche „${QUERIES[next]}“: beide 1×`);
  };

  const query = QUERIES[q];
  const visible = START.filter((a) => a.name.startsWith(query));

  return (
    <div className="ngpf-mini">
      <Playground
        title="Was kostet ein Uhr-Tick?"
        task={<p>Die Lagerliste zeigt „vor {secs} s aktualisiert“ und filtert 500 Artikel.</p>}
        onReset={reset}
        controls={
          <div className="ngpf-row">
            <button type="button" className="btn btn-ghost ngpf-btn" onClick={tick}>
              Uhr tickt
            </button>
            <button type="button" className="btn btn-ghost ngpf-btn" onClick={search}>
              Suche ändern
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngpf-stack">
            <div className="ngpf-cols">
              <div className="ngpf-card" data-hot={method > comp || undefined}>
                <code className="ngpf-c">{'visible() // Methode'}</code>
                <p className="ngpf-num">
                  <strong>{method}×</strong> gefiltert
                </p>
                <p className="ngpf-sub">≈ {(method * ROWS).toLocaleString('de-DE')} Zeilen angesehen</p>
              </div>
              <div className="ngpf-card">
                <code className="ngpf-c">{'visible = computed()'}</code>
                <p className="ngpf-num">
                  <strong>{comp}×</strong> gefiltert
                </p>
                <p className="ngpf-sub">≈ {(comp * ROWS).toLocaleString('de-DE')} Zeilen angesehen</p>
              </div>
            </div>
            <p className="ngpf-line">
              Suche: <code>{query === '' ? '(leer)' : `"${query}"`}</code> · sichtbar: {visible.map((a) => a.name).join(', ')}
            </p>
            <ol className="ngpf-log" aria-label="Protokoll, neueste zuerst">
              {log.map((l, i) => (
                <li key={`${log.length}-${i}`}>{l}</li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngpf-result">
            {method > comp
              ? `Die Methode lief ${method - comp}× öfter: Jeder Uhr-Tick prüft die Liste und ruft sie neu auf.`
              : 'Noch gleich oft. Lass die Uhr ticken.'}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Gezählt wird ein Lauf ohne Dev-Modus.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Methode oder reine Pipe pro Zeile                                                         */
/* ------------------------------------------------------------------------------------------ */

type Art = 'neu' | 'mutiert';

interface PipeCache {
  ver: number;
  value: string;
}

const initCache = (): PipeCache[] => START.map((a) => ({ ver: a.ver, value: label(a.stock) }));

export function PipeOderMethodePlayground() {
  const [art, setArt] = useState<Art>('neu');
  const [rows, setRows] = useState<Article[]>(START);
  const [cache, setCache] = useState<PipeCache[]>(initCache);
  const [method, setMethod] = useState(START.length);
  const [pipe, setPipe] = useState(START.length);
  const [log, setLog] = useState<string[]>(['Erstes Rendern: Methode 4×, Pipe 4×']);

  const push = (line: string) => setLog((l) => [line, ...l].slice(0, 4));

  const reset = (a: Art = art) => {
    setArt(a);
    setRows(START);
    setCache(initCache());
    setMethod(START.length);
    setPipe(START.length);
    setLog(['Erstes Rendern: Methode 4×, Pipe 4×']);
  };

  /* Ein Lauf prüft die Liste: Methode für jede Zeile, Pipe nur bei neuer Referenz */
  const check = (next: Article[]) => {
    let runs = 0;
    const nextCache = next.map((a, i) => {
      if (a.ver === cache[i].ver) return cache[i];
      runs++;
      return { ver: a.ver, value: label(a.stock) };
    });
    setCache(nextCache);
    setMethod((n) => n + next.length);
    setPipe((n) => n + runs);
    return runs;
  };

  const tick = () => {
    const runs = check(rows);
    push(`Uhr: Methode 4×, Pipe ${runs}×`);
  };

  const minus = () => {
    const target = rows[3];
    if (target.stock === 0) {
      push('Bestand ist 0. Setz zurück.');
      return;
    }
    const changed: Article =
      art === 'neu' ? { ...target, stock: target.stock - 1, ver: target.ver + 1 } : { ...target, stock: target.stock - 1 };
    const next = rows.map((a, i) => (i === 3 ? changed : a));
    setRows(next);
    const runs = check(next);
    push(`−1 ${art === 'neu' ? 'neu' : 'mutiert'}: Methode 4×, Pipe ${runs}×`);
  };

  const stale = rows.some((a, i) => label(a.stock) !== cache[i].value);

  return (
    <div className="ngpf-mini">
      <Playground
        title="Methode oder reine Pipe?"
        task={<p>Jede Zeile zeigt ein Etikett: leer, knapp oder da.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngpf-ctl">
            <Segmented
              label="Ändern als"
              value={art}
              options={[
                { value: 'neu', label: 'neues Objekt' },
                { value: 'mutiert', label: 'Mutation' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngpf-row">
              <button type="button" className="btn btn-ghost ngpf-btn" onClick={tick}>
                Uhr tickt
              </button>
              <button type="button" className="btn btn-ghost ngpf-btn" onClick={minus}>
                Scharnier −1
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngpf-stack">
            <table className="ngpf-table">
              <caption className="ngpf-sr">Etiketten je Artikel</caption>
              <thead>
                <tr>
                  <th scope="col">Artikel</th>
                  <th scope="col">Bestand</th>
                  <th scope="col">
                    <code>stockLabel(a)</code>
                  </th>
                  <th scope="col">
                    <code>a | stockLabel</code>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a, i) => {
                  const off = label(a.stock) !== cache[i].value;
                  return (
                    <tr key={a.id}>
                      <th scope="row">{a.name}</th>
                      <td>{a.stock}</td>
                      <td>{label(a.stock)}</td>
                      <td data-stale={off || undefined}>
                        {cache[i].value}
                        {off && <span className="ngpf-warn">alt</span>}
                      </td>
                    </tr>
                  );
                })}
                <tr className="ngpf-sum">
                  <th scope="row" colSpan={2}>
                    Aufrufe
                  </th>
                  <td>{method}×</td>
                  <td>{pipe}×</td>
                </tr>
              </tbody>
            </table>
            <ol className="ngpf-log" aria-label="Protokoll, neueste zuerst">
              {log.map((l, i) => (
                <li key={`${log.length}-${i}`}>{l}</li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngpf-result">
            {stale
              ? 'Die Pipe zeigt einen alten Wert: Das Objekt ist dasselbe, also ruft Angular transform() nicht auf.'
              : 'Die Methode läuft bei jeder Prüfung für jede Zeile, die Pipe nur für Zeilen mit neuem Objekt.'}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. 4 statt 500 Zeilen.</>}
      />
    </div>
  );
}
