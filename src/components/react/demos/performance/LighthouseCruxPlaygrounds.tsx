'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/lighthouse-crux.css';

/*
 * Drei kleine Playgrounds für performance/lighthouse-crux. Alle drei sind reine Rechnungen
 * bzw. Zuordnungen mit festen Werten, keine Messungen. Deshalb kein `computed`-Prop
 * (das wäre als „Vom Browser berechnet“ beschriftet), sondern eigene Ergebniszeilen.
 * 1. Score-Rechner: Lighthouse-Formel (log-normale Kurven, Gewichte) für Mobil.
 * 2. Schwankung: feste, erfundene Läufe, Median aus 1, 3 oder 5 Läufen.
 * 3. Labor oder Feld: Frage → Werkzeug und Datenart.
 */

const de = (n: number, digits = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });

function Mini({ children }: { children: ReactNode }) {
  return <div className="lhc-mini">{children}</div>;
}

function Stats({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="lhc-stats">
      {items.map((it) => (
        <div key={it.label}>
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Score-Rechner                                                                           */
/* ------------------------------------------------------------------------------------------ */

/*
 * Nachgebaut aus dem Lighthouse-Quellcode (GoogleChrome/lighthouse, Branch main, geprüft Dezember 2026):
 * shared/statistics.js (getLogNormalScore), shared/util.js (computeLogNormalScore mit Bonus über 0,9
 * und Abrunden auf zwei Stellen), core/scoring.js (gewichteter Mittelwert, auf zwei Stellen gerundet).
 * Kontrollpunkte für Mobil aus core/audits/metrics/*.js.
 */

/** Gauß'sche Fehlerfunktion, Näherung nach Abramowitz und Stegun 7.1.26 (wie in Lighthouse) */
function erf(x: number) {
  const sign = Math.sign(x);
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return sign * (1 - y * Math.exp(-ax * ax));
}

interface Curve {
  p10: number;
  median: number;
}

function logNormalScore({ p10, median }: Curve, value: number) {
  if (value <= 0) return 1;
  const INVERSE_ERFC_ONE_FIFTH = 0.9061938024368232;
  const xLogRatio = Math.log(Math.max(Number.MIN_VALUE, value / median));
  const p10LogRatio = -Math.log(Math.max(Number.MIN_VALUE, p10 / median));
  const standardizedX = (xLogRatio * INVERSE_ERFC_ONE_FIFTH) / p10LogRatio;
  const cp = (1 - erf(standardizedX)) / 2;
  let score: number;
  if (value <= p10) score = Math.max(0.9, Math.min(1, cp));
  else if (value <= median) score = Math.max(0.5, Math.min(0.8999999999999999, cp));
  else score = Math.max(0, Math.min(0.49999999999999994, cp));
  return score;
}

/** Metrik-Score wie in Lighthouse: Bonus über 0,9, dann auf zwei Stellen abrunden */
function metricScore(curve: Curve, value: number) {
  let s = logNormalScore(curve, value);
  if (s > 0.9) s += 0.05 * (s - 0.9);
  return Math.floor(s * 100) / 100;
}

type MetricId = 'fcp' | 'si' | 'lcp' | 'tbt' | 'cls';

/** Mobil-Kontrollpunkte und Gewichte (Lighthouse 10 und neuer) */
const METRICS: Record<MetricId, { label: string; weight: number; curve: Curve }> = {
  fcp: { label: 'FCP', weight: 10, curve: { p10: 1800, median: 3000 } },
  si: { label: 'SI', weight: 10, curve: { p10: 3387, median: 5800 } },
  lcp: { label: 'LCP', weight: 25, curve: { p10: 2500, median: 4000 } },
  tbt: { label: 'TBT', weight: 30, curve: { p10: 200, median: 600 } },
  cls: { label: 'CLS', weight: 25, curve: { p10: 0.1, median: 0.25 } },
};
const ORDER: MetricId[] = ['lcp', 'tbt', 'cls', 'fcp', 'si'];

/** Feste Werte für die beiden Metriken ohne Regler */
const FIXED = { fcp: 1800, si: 3300 };

function performanceScore(values: Record<MetricId, number>) {
  let sum = 0;
  let weight = 0;
  for (const id of ORDER) {
    sum += metricScore(METRICS[id].curve, values[id]) * METRICS[id].weight;
    weight += METRICS[id].weight;
  }
  const category = Math.round((sum / weight) * 100) / 100;
  return Math.round(category * 100);
}

const band = (s: number) => (s >= 90 ? 'good' : s >= 50 ? 'mid' : 'bad');
const bandLabel = { good: 'grün', mid: 'orange', bad: 'rot' } as const;

export function ScoreRechnerPlayground() {
  const [lcp, setLcp] = useState(3000);
  const [tbt, setTbt] = useState(400);
  const [cls, setCls] = useState(0.05);
  const values: Record<MetricId, number> = { lcp, tbt, cls, ...FIXED };
  const score = performanceScore(values);
  const rows = ORDER.map((id) => {
    const m = METRICS[id];
    const s = metricScore(m.curve, values[id]);
    return { id, label: m.label, weight: m.weight, s, pts: s * m.weight, lost: (1 - s) * m.weight };
  });
  const worst = rows.reduce((a, b) => (b.lost > a.lost ? b : a));
  const b = band(score);

  return (
    <Mini>
      <Playground
        title="Vom Messwert zum Score"
        task={<p>Gerechnet, nicht gemessen: Welche Metrik kostet die meisten Punkte?</p>}
        onReset={() => {
          setLcp(3000);
          setTbt(400);
          setCls(0.05);
        }}
        controls={
          <>
            <Slider label="LCP" value={lcp} min={1000} max={8000} step={100} unit=" ms" onChange={setLcp} />
            <Slider label="TBT" value={tbt} min={0} max={1500} step={50} unit=" ms" onChange={setTbt} />
            <Slider label="CLS" value={cls} min={0} max={0.5} step={0.01} unit="" onChange={(v) => setCls(Math.round(v * 100) / 100)} />
          </>
        }
        preview={
          <div className="lhc-box lhc-score-grid">
            <div className="lhc-score" data-band={b}>
              <span className="lhc-score-num">{score}</span>
              <span className="lhc-score-label">Score {bandLabel[b]}</span>
            </div>
            <div className="lhc-bars" role="table" aria-label="Punkte je Metrik: erreicht von möglich">
              {rows.map((r) => (
                <div className="lhc-bar-row" role="row" key={r.id} data-worst={r.id === worst.id && r.lost > 0 ? '' : undefined}>
                  <span role="rowheader" className="lhc-bar-label">
                    {r.label}
                  </span>
                  <span role="cell" className="lhc-bar-track" style={{ width: `${r.weight * 3}%` }} aria-label={`Metrik-Score ${de(r.s, 2)}`}>
                    <span className="lhc-bar-fill" style={{ width: `${r.s * 100}%` }} />
                  </span>
                  <span role="cell" className="lhc-bar-pts">
                    {de(r.pts)}/{r.weight}
                  </span>
                </div>
              ))}
            </div>
          </div>
        }
        result={
          <p>
            {`${worst.label} kostet am meisten: ${de(worst.lost)} von ${worst.weight} Punkten.`}
            {tbt > 600 ? ' TBT über 600 ms: Metrik-Score unter 0,5.' : cls > 0.25 ? ' CLS über 0,25: Metrik-Score unter 0,5.' : ''}
          </p>
        }
        note={`Lighthouse-Formel, Mobil. Fest: FCP ${de(FIXED.fcp / 1000)} s, Speed Index (SI) ${de(FIXED.si / 1000)} s.`}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Warum schwankt der Score?                                                               */
/* ------------------------------------------------------------------------------------------ */

/** Erfundene Beispielwerte: dreimal fünf Läufe derselben Seite, ohne Codeänderung dazwischen */
const SAMPLE_RUNS = {
  A: [66, 81, 79, 84, 77],
  B: [88, 74, 80, 78, 83],
  C: [75, 86, 71, 82, 78],
} as const;
type SeriesId = keyof typeof SAMPLE_RUNS;
const SERIES_IDS: SeriesId[] = ['A', 'B', 'C'];
const AXIS_MIN = 60;
const AXIS_MAX = 95;

function median(values: readonly number[]) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

type RunCount = '1' | '3' | '5';

export function SchwankungPlayground() {
  const [runs, setRuns] = useState<RunCount>('1');
  const n = Number(runs);
  const medians = SERIES_IDS.map((id) => median(SAMPLE_RUNS[id].slice(0, n)));
  const gap = Math.max(...medians) - Math.min(...medians);
  const pos = (v: number) => `${((v - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * 100}%`;

  return (
    <Mini>
      <Playground
        title="Ein Lauf oder fünf?"
        task={<p>Dieselbe Seite, dreimal gemessen. Wie weit liegen die Ergebnisse auseinander?</p>}
        onReset={() => setRuns('1')}
        controls={
          <Segmented
            label="Läufe je Messung (Median)"
            value={runs}
            options={[
              { value: '1', label: '1' },
              { value: '3', label: '3' },
              { value: '5', label: '5' },
            ]}
            onChange={setRuns}
          />
        }
        preview={
          <div className="lhc-box">
            <div className="lhc-runs" role="table" aria-label={`Drei Messungen mit je ${n} Lauf oder Läufen auf einer Skala von ${AXIS_MIN} bis ${AXIS_MAX} Punkten`}>
              {SERIES_IDS.map((id, i) => (
                <div className="lhc-run-row" role="row" key={id}>
                  <span role="rowheader" className="lhc-run-label">
                    Messung {id}
                  </span>
                  <span role="cell" className="lhc-run-track" aria-label={`Läufe ${SAMPLE_RUNS[id].slice(0, n).join(', ')}, Median ${medians[i]}`}>
                    {SAMPLE_RUNS[id].slice(0, n).map((v, j) => (
                      <span key={j} className="lhc-dot" style={{ left: pos(v) }} />
                    ))}
                    <span className="lhc-med" style={{ left: pos(medians[i]) }} />
                  </span>
                  <span role="cell" className="lhc-run-val">
                    {medians[i]}
                  </span>
                </div>
              ))}
              <div className="lhc-axis" aria-hidden="true">
                <span>{AXIS_MIN}</span>
                <span>{AXIS_MAX}</span>
              </div>
            </div>
            <Stats
              items={[
                { label: n === 1 ? 'Ergebnisse' : 'Mediane', value: medians.join(' · ') },
                { label: 'Abstand größtes zu kleinstem', value: `${gap} Punkte` },
              ]}
            />
          </div>
        }
        result={
          <p>
            {n === 1
              ? `Mit einem Lauf liegen die drei Messungen ${gap} Punkte auseinander. Eine „Verbesserung“ um 10 Punkte kann reiner Zufall sein.`
              : `Mit dem Median aus ${n} Läufen schrumpft der Abstand auf ${gap} Punkte. Ausreißer wie 66 oder 88 bestimmen das Ergebnis nicht mehr.`}
          </p>
        }
        note="Erfundene Beispielwerte, keine Messung. Punkt: ein Lauf, Strich: Median."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Labor oder Feld?                                                                        */
/* ------------------------------------------------------------------------------------------ */

type ToolId = 'lh' | 'psi' | 'crux' | 'wpt' | 'rum';
const TOOLS: { id: ToolId; label: string }[] = [
  { id: 'lh', label: 'Lighthouse' },
  { id: 'psi', label: 'PSI' },
  { id: 'crux', label: 'CrUX' },
  { id: 'wpt', label: 'WebPageTest' },
  { id: 'rum', label: 'eigenes RUM' },
];

type QuestionId = 'p75' | 'blocker' | 'pr' | 'film' | 'trend' | 'safari';
const QUESTIONS: Record<QuestionId, { q: string; tools: ToolId[]; kind: 'Labor' | 'Feld'; why: string }> = {
  p75: {
    q: 'Wie erleben Nutzer die Seite?',
    tools: ['psi', 'crux'],
    kind: 'Feld',
    why: 'Die p75-Werte echter Chrome-Nutzer der letzten 28 Tage stehen in CrUX. PSI zeigt sie oben im Bericht.',
  },
  blocker: {
    q: 'Welches Skript blockiert?',
    tools: ['lh'],
    kind: 'Labor',
    why: 'Lighthouse nennt Diagnosen zu einem Lauf, z.B. lange Tasks und blockierende Skripte. Felddaten zeigen nur Werte, keine Ursachen.',
  },
  pr: {
    q: 'Bremst mein Pull Request?',
    tools: ['lh'],
    kind: 'Labor',
    why: 'Lighthouse CI misst vor dem Merge, mit mehreren Läufen. Felddaten gibt es erst, wenn der Code live ist.',
  },
  film: {
    q: 'Was ist wann sichtbar?',
    tools: ['wpt'],
    kind: 'Labor',
    why: 'WebPageTest zeigt einen Filmstreifen mit Bildern des Ladevorgangs und den Wasserfall aller Requests.',
  },
  trend: {
    q: 'INP-Verlauf über Monate?',
    tools: ['crux'],
    kind: 'Feld',
    why: 'Die CrUX History API und CrUX Vis zeigen wöchentliche Werte der letzten 40 Wochen.',
  },
  safari: {
    q: 'Wie schnell in Safari?',
    tools: ['rum'],
    kind: 'Feld',
    why: 'CrUX enthält nur Chrome auf Desktop und Android. Für Safari brauchst du eigene Messung bei echten Besuchen (RUM).',
  },
};
const Q_IDS = Object.keys(QUESTIONS) as QuestionId[];

export function LaborOderFeldPlayground() {
  const [qid, setQid] = useState<QuestionId>('p75');
  const q = QUESTIONS[qid];

  return (
    <Mini>
      <Playground
        title="Labor oder Feld?"
        task={<p>Wähl eine Frage. Welches Werkzeug beantwortet sie?</p>}
        onReset={() => setQid('p75')}
        controls={<Select label="Frage" value={qid} options={Q_IDS.map((id) => ({ value: id, label: QUESTIONS[id].q }))} onChange={setQid} />}
        preview={
          <div className="lhc-box">
            <ul className="lhc-tools" aria-label="Werkzeuge">
              {TOOLS.map((t) => {
                const on = q.tools.includes(t.id);
                return (
                  <li key={t.id} data-on={on ? '' : undefined}>
                    {t.label}
                    {on && <span className="sr-only"> (passt)</span>}
                  </li>
                );
              })}
            </ul>
            <Stats
              items={[
                { label: 'Datenart', value: q.kind === 'Feld' ? 'Felddaten (echte Nutzer)' : 'Labordaten (Testlauf)' },
                { label: 'Werkzeug', value: q.tools.map((id) => TOOLS.find((t) => t.id === id)!.label).join(' oder ') },
              ]}
            />
          </div>
        }
        result={<p>{q.why}</p>}
        note="Feste Zuordnung nach der Doku der Werkzeuge, keine Messung."
      />
    </Mini>
  );
}
