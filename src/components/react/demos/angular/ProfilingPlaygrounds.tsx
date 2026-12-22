'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-profiling.css';

/*
 * Ein kleines Modell für angular/profiling (Bestandsliste eines Lagers, 400 Artikel).
 * Hier läuft kein Angular und nichts wird gemessen. Die Millisekunden sind erfundene Modellwerte.
 * Nachgebaut ist nur das dokumentierte Verhalten (geprüft Dezember 2026, Angular 22.3):
 * - Der Profiler der Angular DevTools zeigt pro Change-Detection-Zyklus einen Balken und pro
 *   Zyklus die Zeit je Komponente; nicht geprüfte Komponenten erscheinen grau
 *   (angular.dev/tools/devtools/profiler).
 * - Eine Methode im Template läuft bei jeder Prüfung der Komponente, computed() nur nach einer
 *   Änderung seiner Signals (angular.dev/guide/signals).
 * - Ein Signal, das ein Template liest, markiert nur diese View (Lektion change-detection).
 */

type Mode = 'methode' | 'computed' | 'eigen';
type Trigger = 'tick' | 'tipp';

interface Part {
  name: string;
  ms: number | null; // null = nicht geprüft
}

interface Cycle {
  n: number;
  trigger: Trigger;
  parts: Part[];
  total: number;
}

/* Modellwerte in ms, keine Messung */
const FILTER = 22; // filter + sort über 400 Artikel
const BINDINGS = 4; // Bindings der Tabelle prüfen
const ROWS = 6; // Zeilen mit neuem Input
const CLOCK = 0.1; // kleine Uhr-Komponente
const BUDGET = 16;
const MAX_MS = 32;

function makeCycle(mode: Mode, trigger: Trigger, n: number): Cycle {
  let table: number | null;
  let rows: number | null = null;
  let clock: number | null = null;
  if (trigger === 'tipp') {
    table = FILTER + BINDINGS;
    rows = ROWS;
  } else if (mode === 'methode') {
    table = FILTER + BINDINGS;
  } else if (mode === 'computed') {
    table = BINDINGS;
  } else {
    table = null;
    clock = CLOCK;
  }
  const parts: Part[] = [{ name: 'StockTable', ms: table }];
  if (mode === 'eigen') parts.push({ name: 'LastUpdated', ms: clock });
  parts.push({ name: 'StockRow ×400', ms: rows });
  const total = parts.reduce((s, p) => s + (p.ms ?? 0), 0);
  return { n, trigger, parts, total };
}

const CODE: Record<Mode, string> = {
  methode: `visible() { filter + sort }  // Methode
StockTable-Template liest now()`,
  computed: `visible = computed(…)       // gemerkt
StockTable-Template liest now()`,
  eigen: `visible = computed(…)
<app-last-updated /> liest now()`,
};

const START = 'Drück „Uhr tickt“ und „Tippen“ und vergleich die Balken.';

function message(mode: Mode, c: Cycle): string {
  if (c.trigger === 'tipp') return `Tippen: Suche ändert sich, visible() filtert zu Recht neu. ${c.total} ms.`;
  if (mode === 'methode') return `Uhr tickt: StockTable wird geprüft, visible() filtert 400 Artikel neu. ${c.total} ms für eine Uhrzeit.`;
  if (mode === 'computed') return `Uhr tickt: StockTable wird geprüft, computed() liefert das gemerkte Ergebnis. ${c.total} ms.`;
  return 'Uhr tickt: Nur LastUpdated wird geprüft. StockTable bleibt grau, unter 1 ms.';
}

const fmt = (ms: number) => (ms < 1 ? '<1 ms' : `${ms} ms`);

export function ProfilerModellPlayground() {
  const [mode, setMode] = useState<Mode>('methode');
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [msg, setMsg] = useState(START);

  const reset = (m: Mode = mode) => {
    setMode(m);
    setCycles([]);
    setMsg(START);
  };

  const run = (t: Trigger) => {
    const n = (cycles.at(-1)?.n ?? 0) + 1;
    const c = makeCycle(mode, t, n);
    setCycles((list) => [...list, c].slice(-6));
    setMsg(message(mode, c));
  };

  const last = cycles.at(-1);

  return (
    <div className="ngprof-mini">
      <Playground
        title="Profiler: Wer kostet die Zeit?"
        task={<p>Die Uhr in der Liste tickt jede Sekunde.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngprof-ctl">
            <Segmented
              label="Aufbau"
              value={mode}
              options={[
                { value: 'methode', label: 'Methode' },
                { value: 'computed', label: 'computed()' },
                { value: 'eigen', label: 'Uhr extra' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngprof-row">
              <button type="button" className="btn btn-ghost ngprof-btn" onClick={() => run('tick')}>
                Uhr tickt
              </button>
              <button type="button" className="btn btn-ghost ngprof-btn" onClick={() => run('tipp')}>
                Tippen
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngprof-stack">
            <pre className="ngprof-code">
              <code>{CODE[mode]}</code>
            </pre>
            <div className="ngprof-chart" role="img" aria-label={cycles.length === 0 ? 'Noch keine Zyklen aufgezeichnet.' : `Zyklen: ${cycles.map((c) => `${c.trigger === 'tick' ? 'Uhr' : 'Tippen'} ${fmt(c.total)}`).join(', ')}.`}>
              <span className="ngprof-budget" style={{ bottom: `calc(18px + ${BUDGET / MAX_MS} * (100% - 18px))` }}>
                <span>16 ms</span>
              </span>
              {cycles.length === 0 ? <span className="ngprof-empty">noch keine Zyklen</span> : null}
              {cycles.map((c) => (
                <span key={c.n} className="ngprof-bar" data-last={c === last || undefined} data-over={c.total > BUDGET || undefined}>
                  <span className="ngprof-fill" style={{ height: `${Math.max(3, (c.total / MAX_MS) * 100)}%` }} />
                  <span className="ngprof-lbl">{c.trigger === 'tick' ? 'Uhr' : 'Tipp'}</span>
                </span>
              ))}
            </div>
            <div className="ngprof-detail">
              <p className="ngprof-dh">{last ? `Zyklus ${last.n}: ${fmt(last.total)}` : 'Gewählter Zyklus: –'}</p>
              <ul className="ngprof-parts">
                {(last?.parts ?? makeCycle(mode, 'tick', 0).parts.map((p) => ({ ...p, ms: null }))).map((p) => (
                  <li key={p.name} data-off={p.ms === null || undefined}>
                    <span className="ngprof-pn">{p.name}</span>
                    <span className="ngprof-track">
                      {p.ms !== null ? <span className="ngprof-pbar" style={{ width: `${Math.max(2, (p.ms / MAX_MS) * 100)}%` }} /> : null}
                    </span>
                    <span className="ngprof-ms">{p.ms === null ? 'grau' : fmt(p.ms)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
        result={
          <p role="status" className="ngprof-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Die Zeiten sind Modellwerte, keine Messung. Grau: nicht geprüft.</>}
      />
    </div>
  );
}
