'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/performance-audit.css';

/*
 * Drei kleine Playgrounds für performance/performance-audit. Alles reine Zuordnung oder Rechnung,
 * hier wird nichts gemessen und keine Arbeit auf dem Hauptthread erzeugt.
 * 1. Audit-Fahrplan: Symptom → Kennzahl, Feld, Labor, typische Ursachen mit Links.
 * 2. CPU-Modell: dieselbe Aufgabe mal Drosselfaktor, gegen 50 ms und die INP-Grenzen.
 * 3. Vorher/nachher: drei Änderungen der Beispiel-Produktseite einzeln einschalten.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="pau-mini">{children}</div>;
}

const fmt = (n: number, digits = 0) => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/* ------------------------------------------------------------------------------------------ */
/* 1. Audit-Fahrplan                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Symptom = 'late' | 'click' | 'jump' | 'first' | 'scroll';

interface Cause {
  text: string;
  href: string;
  label: string;
}

const ROUTES: Record<Symptom, { metric: string; field: string; lab: string; causes: Cause[] }> = {
  late: {
    metric: 'LCP, dazu TTFB und FCP',
    field: 'PageSpeed Insights oder CrUX: LCP am 75. Perzentil, Handy',
    lab: '„Record and reload“, Insight „LCP breakdown“ ansehen',
    causes: [
      { text: 'LCP-Bild spät entdeckt oder lazy', href: '/performance/lcp-bild-layout-shifts/', label: 'LCP-Bild' },
      { text: 'Requests warten aufeinander', href: '/performance/waterfalls-prioritaeten/', label: 'Waterfalls' },
      { text: 'Server antwortet spät', href: '/performance/metriken-lab-feld/', label: 'TTFB' },
    ],
  },
  click: {
    metric: 'INP',
    field: 'CrUX: INP am 75. Perzentil. Eigenes RUM verrät das Element.',
    lab: 'CPU drosseln, „Record“, klicken, Long Task suchen',
    causes: [
      { text: 'Event-Handler rechnet zu lange', href: '/performance/inp-verbessern/', label: 'INP verbessern' },
      { text: 'Sehr viele Elemente im DOM', href: '/performance/grosse-datenmengen/', label: 'Große Listen' },
      { text: 'Fremde Skripte blockieren', href: '/performance/third-party-skripte/', label: 'Drittanbieter' },
    ],
  },
  jump: {
    metric: 'CLS',
    field: 'CrUX: CLS am 75. Perzentil. RUM nennt das Element, das sprang.',
    lab: 'Performance-Panel: Spur „Layout shifts“, langsam scrollen',
    causes: [
      { text: 'Bilder ohne width und height', href: '/performance/lcp-bild-layout-shifts/', label: 'Layout Shifts' },
      { text: 'Banner oder Werbung schiebt', href: '/performance/lcp-bild-layout-shifts/', label: 'Layout Shifts' },
      { text: 'Schrift wechselt die Größe', href: '/performance/schrift-performance/', label: 'Schriften' },
    ],
  },
  first: {
    metric: 'TTFB, FCP und LCP beim ersten Besuch',
    field: 'RUM: neue und wiederkehrende Besuche getrennt auswerten',
    lab: 'Network-Panel mit „Disable cache“. Lighthouse lädt mit leerem Cache.',
    causes: [
      { text: 'Zu viel JavaScript', href: '/performance/bundle-groesse/', label: 'Bundle-Größe' },
      { text: 'Alles auf einmal geladen', href: '/performance/code-splitting/', label: 'Code Splitting' },
      { text: 'Große Bilder', href: '/performance/bildformate/', label: 'Bildformate' },
    ],
  },
  scroll: {
    metric: 'keine Core Web Vital: lange Frames',
    field: 'RUM mit Long Animation Frames',
    lab: '„Record“, scrollen, lange Tasks im Main-Track suchen',
    causes: [
      { text: 'Scroll-Listener ohne passive', href: '/performance/events-effizient/', label: 'Events' },
      { text: 'Layout-Eigenschaften animiert', href: '/css/performante-animationen/', label: 'Animationen' },
      { text: 'Lesen und Schreiben im Wechsel', href: '/css/layout-thrashing/', label: 'Layout Thrashing' },
    ],
  },
};

export function AuditRoutePlayground() {
  const [symptom, setSymptom] = useState<Symptom>('late');
  const r = ROUTES[symptom];
  return (
    <Mini>
      <Playground
        title="Audit-Fahrplan"
        task={<p>Wähle, was dir auffällt. Der Plan zeigt, was du misst und wo du suchst.</p>}
        onReset={() => setSymptom('late')}
        controls={
          <Select
            label="Was fällt dir auf?"
            value={symptom}
            options={[
              { value: 'late', label: 'Seite erscheint spät' },
              { value: 'click', label: 'Klicks reagieren träge' },
              { value: 'jump', label: 'Inhalt springt' },
              { value: 'first', label: 'Erster Besuch langsam, zweiter schnell' },
              { value: 'scroll', label: 'Scrollen ruckelt' },
            ]}
            onChange={setSymptom}
          />
        }
        preview={
          <ol className="pau-route">
            <li>
              <span className="pau-route-step">Kennzahl</span>
              <span className="pau-route-text pau-strong">{r.metric}</span>
            </li>
            <li>
              <span className="pau-route-step">Feld</span>
              <span className="pau-route-text">{r.field}</span>
            </li>
            <li>
              <span className="pau-route-step">Labor</span>
              <span className="pau-route-text">{r.lab}</span>
            </li>
            <li>
              <span className="pau-route-step">Ursache</span>
              <ul className="pau-causes">
                {r.causes.map((c) => (
                  <li key={c.text}>
                    {c.text}: <Link href={c.href}>{c.label}</Link>
                  </li>
                ))}
              </ul>
            </li>
          </ol>
        }
        note={<>Eine Zuordnung, keine Messung. Typische Ursachen, nicht alle.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. CPU-Modell: dieselbe Aufgabe, verschiedene Geräte                                        */
/* ------------------------------------------------------------------------------------------ */

type TaskMs = '20' | '60' | '120';

const FACTORS = [1, 4, 6, 20];

const AXIS_MAX = 600;
const pct = (ms: number) => `${(Math.min(ms, AXIS_MAX) / AXIS_MAX) * 100}%`;

function inpRating(ms: number) {
  if (ms <= 200) return { text: 'unter 200 ms', cls: 'pau-good' };
  if (ms <= 500) return { text: 'mind. verbesserungswürdig', cls: 'pau-mid' };
  return { text: 'schlecht', cls: 'pau-bad' };
}

export function CpuSlowdownPlayground() {
  const [task, setTask] = useState<TaskMs>('60');
  const base = Number(task);
  const at4 = base * 4;
  const laptopBudget = 50 / 4;
  return (
    <Mini>
      <Playground
        title="Langsamere CPU"
        task={<p>Wie lange rechnet ein Klick auf dem Laptop (1×)? Gerechnet: Dauer mal Faktor.</p>}
        onReset={() => setTask('60')}
        controls={
          <Segmented
            label="Aufgabe auf dem Laptop"
            value={task}
            options={[
              { value: '20', label: '20 ms' },
              { value: '60', label: '60 ms' },
              { value: '120', label: '120 ms' },
            ]}
            onChange={setTask}
          />
        }
        preview={
          <div className="pau-cpu">
            <div className="pau-cpu-axis" aria-hidden="true">
              <span style={{ left: pct(50) }}>50</span>
              <span style={{ left: pct(200) }}>200</span>
              <span style={{ left: pct(500) }}>500 ms</span>
            </div>
            <ul className="pau-cpu-rows">
              {FACTORS.map((f) => {
                const ms = base * f;
                const rating = inpRating(ms);
                const clipped = ms > AXIS_MAX;
                return (
                  <li key={f} className="pau-cpu-row">
                    <span className="pau-cpu-label">{f}×</span>
                    <span className="pau-cpu-track">
                      <span className="pau-cpu-line pau-cpu-line-50" style={{ left: pct(50) }} />
                      <span className="pau-cpu-line" style={{ left: pct(200) }} />
                      <span className="pau-cpu-line" style={{ left: pct(500) }} />
                      <span className={`pau-cpu-bar ${ms > 50 ? 'pau-cpu-long' : ''}`} style={{ width: pct(ms) }} />
                    </span>
                    <span className="pau-cpu-val">
                      <b>
                        {fmt(ms)}
                        {'\u00A0'}ms{clipped ? ' ›' : ''}
                      </b>
                      <span className={rating.cls}>INP: {rating.text}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="pau-cpu-legend">Rot: 50{'\u00A0'}ms (Long Task). Gestrichelt: INP-Grenzen.</p>
          </div>
        }
        result={
          <p>
            Bei 4× sind es {fmt(at4)}{'\u00A0'}ms.
            Für unter 50{'\u00A0'}ms bei 4× darf es am Laptop höchstens {fmt(laptopBudget, 1)}{'\u00A0'}ms dauern.
          </p>
        }
        note={<>Vereinfachtes Modell. Echter INP ist größer: Wartezeit und Darstellung kommen dazu.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Vorher und nachher: die Beispiel-Produktseite                                            */
/* ------------------------------------------------------------------------------------------ */

type Rating = 'gut' | 'verbesserungswürdig' | 'schlecht';

function rate(value: number, good: number, poor: number): Rating {
  if (value <= good) return 'gut';
  if (value <= poor) return 'verbesserungswürdig';
  return 'schlecht';
}

const RATING_CLS: Record<Rating, string> = { gut: 'pau-good', verbesserungswürdig: 'pau-mid', schlecht: 'pau-bad' };

const ROWS = [
  { key: 'lcp', name: 'LCP', before: 4.1, after: 2.3, good: 2.5, poor: 4, show: (v: number) => `${fmt(v, 1)}\u00A0s` },
  { key: 'inp', name: 'INP', before: 380, after: 160, good: 200, poor: 500, show: (v: number) => `${fmt(v)}\u00A0ms` },
  { key: 'cls', name: 'CLS', before: 0.24, after: 0.02, good: 0.1, poor: 0.25, show: (v: number) => fmt(v, 2) },
] as const;

type FixKey = (typeof ROWS)[number]['key'];

export function BeforeAfterPlayground() {
  const [fixes, setFixes] = useState<Record<FixKey, boolean>>({ lcp: false, inp: false, cls: false });
  const set = (k: FixKey) => (v: boolean) => setFixes((s) => ({ ...s, [k]: v }));
  const ratings = ROWS.map((r) => rate(fixes[r.key] ? r.after : r.before, r.good, r.poor));
  const passed = ratings.every((x) => x === 'gut');
  const count = Object.values(fixes).filter(Boolean).length;
  return (
    <Mini>
      <Playground
        title="Vorher und nachher"
        task={<p>Schalte die drei Änderungen nacheinander ein. Jede bewegt genau eine Kennzahl.</p>}
        onReset={() => setFixes({ lcp: false, inp: false, cls: false })}
        controls={
          <div className="pau-toggles">
            <Toggle label="Produktfoto früh laden" checked={fixes.lcp} onChange={set('lcp')} />
            <Toggle label="Filter: erst zeigen, dann rechnen" checked={fixes.inp} onChange={set('inp')} />
            <Toggle label="Platz für den Banner" checked={fixes.cls} onChange={set('cls')} />
          </div>
        }
        preview={
          <table className="pau-table">
            <caption className="pau-sr">Beispielwerte der Produktseite, 75. Perzentil am Handy</caption>
            <thead>
              <tr>
                <th scope="col">Kennzahl</th>
                <th scope="col">Vorher</th>
                <th scope="col">Jetzt</th>
                <th scope="col">Bewertung</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, i) => {
                const now = fixes[r.key] ? r.after : r.before;
                return (
                  <tr key={r.key} className={fixes[r.key] ? 'pau-changed' : undefined}>
                    <th scope="row">{r.name}</th>
                    <td>{r.show(r.before)}</td>
                    <td>
                      <b>{r.show(now)}</b>
                    </td>
                    <td className={RATING_CLS[ratings[i]]}>{ratings[i]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        }
        result={
          <p>
            {count === 0 && 'Noch keine Änderung. LCP ist schlecht, INP und CLS sind verbesserungswürdig.'}
            {count > 0 && !passed && `${count} von 3 Änderungen. Bestanden ist erst, wenn alle drei „gut“ sind.`}
            {passed && 'Alle drei sind „gut“: Core Web Vitals bestanden. Jetzt im Feld bestätigen.'}
          </p>
        }
        note={<>Erfundene Beispielwerte. Grenzen wie in Core Web Vitals: gut bis 2,5 s, 200 ms, 0,1.</>}
      />
    </Mini>
  );
}
