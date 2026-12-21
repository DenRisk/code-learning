'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-async-praxis.css';

/*
 * Demo für javascript/async-praxis: Debounce und Throttle auf einer Zeitleiste.
 * Vorgegebene Ereignisfolgen mit festen Zeitpunkten (kein echtes Timing). Welche Ereignisse
 * einen Aufruf auslösen, rechnet eine reine Simulation aus. Sie folgt genau den Implementierungen
 * der Lektion: debounce = Timer bei jedem Ereignis neu starten (Aufruf nach ms Ruhe),
 * throttle = Aufruf nur, wenn seit dem letzten Aufruf mindestens ms vergangen sind (ohne
 * Trailing-Aufruf). Geprüft im Scratchpad gegen die echten Funktionen mit einer simulierten Uhr.
 * Besucher geben nichts ein.
 */

export type Mode = 'none' | 'debounce' | 'throttle';
type Scenario = 'typing' | 'scroll';

const MODES = [
  { value: 'none' as const, label: 'Ohne' },
  { value: 'debounce' as const, label: 'Debounce' },
  { value: 'throttle' as const, label: 'Throttle' },
];
const SCENARIOS = [
  { value: 'typing' as const, label: 'Tippen' },
  { value: 'scroll' as const, label: 'Scrollen' },
];
const DELAYS = [
  { value: '200' as const, label: '200 ms' },
  { value: '400' as const, label: '400 ms' },
];

interface Ev {
  at: number;
  value: string;
}

// Tippen: „keyboard“, vier Buchstaben, kurze Pause, vier Buchstaben
const TYPED = [0, 120, 240, 360, 900, 1020, 1140, 1260];
const EVENTS: Record<Scenario, Ev[]> = {
  typing: TYPED.map((at, i) => ({ at, value: `'${'keyboard'.slice(0, i + 1)}'` })),
  // Scrollen: alle 75 ms ein Ereignis, Position steigt um 50 px
  scroll: Array.from({ length: 20 }, (_, i) => ({ at: i * 75, value: `${i * 50} px` })),
};

const RANGE = 2000; // angezeigte Zeit in ms

export interface Call {
  at: number;
  event: number;
}

/** Reine Simulation: Wann wird die Funktion aufgerufen, und mit welchem Ereignis? */
export function simulate(mode: Mode, times: number[], ms: number): Call[] {
  if (mode === 'none') return times.map((at, event) => ({ at, event }));
  if (mode === 'debounce') {
    // Jedes Ereignis startet den Timer neu. Er läuft nur ab, wenn das nächste Ereignis später kommt.
    return times.flatMap((at, event) => {
      const next = times[event + 1];
      return next === undefined || next - at >= ms ? [{ at: at + ms, event }] : [];
    });
  }
  const calls: Call[] = [];
  let last = -Infinity;
  times.forEach((at, event) => {
    if (at - last < ms) return; // zu früh: ignorieren
    last = at;
    calls.push({ at, event });
  });
  return calls;
}

function codeFor(mode: Mode, scenario: Scenario, ms: number) {
  const [name, handler] = scenario === 'typing' ? ['onInput', 'search'] : ['onScroll', 'update'];
  return mode === 'none' ? `const ${name} = ${handler};` : `const ${name} = ${mode}(${handler}, ${ms});`;
}

function explain(mode: Mode, scenario: Scenario, ms: number, lastLost: boolean): string {
  if (mode === 'none') {
    return scenario === 'typing'
      ? 'Jedes Ereignis ruft die Funktion auf. Bei der Suche wäre das eine Anfrage pro Buchstabe.'
      : 'Jedes Ereignis ruft die Funktion auf, auch wenn sich seit dem letzten Mal kaum etwas geändert hat.';
  }
  if (mode === 'debounce') {
    return scenario === 'typing'
      ? `Aufruf erst nach ${ms} ms Ruhe. Die Pause beim Tippen reicht, der letzte Stand kommt immer an.`
      : `Beim Dauer-Scrollen gibt es keine Pause. Der einzige Aufruf kommt ${ms} ms nach dem Ende.`;
  }
  return lastLost
    ? `Höchstens ein Aufruf pro ${ms} ms, auch während es weitergeht. Aber der letzte Stand fehlt.`
    : `Höchstens ein Aufruf pro ${ms} ms, auch während es weitergeht.`;
}

// Zeitleiste in SVG-Koordinaten
const X0 = 8;
const X1 = 312;
const x = (ms: number) => X0 + ((X1 - X0) * ms) / RANGE;

export function DebounceThrottleTimeline() {
  const [mode, setMode] = useState<Mode>('debounce');
  const [scenario, setScenario] = useState<Scenario>('typing');
  const [delay, setDelay] = useState<'200' | '400'>('200');
  const ms = Number(delay);

  const events = EVENTS[scenario];
  const times = events.map((e) => e.at);
  const calls = simulate(mode, times, ms);
  const lastLost = calls.length > 0 && calls[calls.length - 1].event !== events.length - 1;

  // Balken: bei Debounce der laufende Timer nach jedem Ereignis, bei Throttle die Sperrzeit
  const bars =
    mode === 'debounce'
      ? times.map((at, i) => ({ from: at, to: Math.min(times[i + 1] ?? Infinity, at + ms) }))
      : mode === 'throttle'
        ? calls.map((c) => ({ from: c.at, to: c.at + ms }))
        : [];
  const barLabel = mode === 'debounce' ? 'Timer läuft' : mode === 'throttle' ? 'gesperrt' : '';

  const summary = `${events.length} Ereignisse, ${calls.length} ${calls.length === 1 ? 'Aufruf' : 'Aufrufe'}`;
  const callList = calls.map((c) => `${events[c.event].value} bei ${c.at} ms`).join(', ');

  return (
    <div className="jsap-mini">
      <Playground
        title="Debounce und Throttle"
        task={null}
        onReset={() => {
          setMode('debounce');
          setScenario('typing');
          setDelay('200');
        }}
        controls={
          <div className="jsap-controls">
            <Segmented label="Modus" value={mode} options={MODES} onChange={setMode} />
            <div className="jsap-selects">
              <Select label="Ereignisse" value={scenario} options={SCENARIOS} onChange={setScenario} />
              <Select label="Wartezeit" value={delay} options={DELAYS} onChange={setDelay} />
            </div>
          </div>
        }
        previewLabel="Zeitleiste"
        preview={
          <div className="jsap-stage">
            <pre className="jsap-code" aria-label="Code" tabIndex={0}>
              <code>{codeFor(mode, scenario, ms)}</code>
            </pre>
            <svg
              className="jsap-timeline"
              viewBox="0 0 320 100"
              role="img"
              aria-label={`Zeitleiste: ${summary}. Aufrufe: ${callList || 'keine'}.`}
            >
              <text x={X0} y="10" className="jsap-row-label">
                Ereignisse
              </text>
              {events.map((e) => (
                <line key={e.at} x1={x(e.at)} x2={x(e.at)} y1="16" y2="30" className="jsap-tick" />
              ))}
              {bars.length ? (
                <text x={X0} y="44" className="jsap-row-label">
                  {barLabel}
                </text>
              ) : null}
              {bars.map((b) => (
                <rect
                  key={`${b.from}`}
                  x={x(b.from)}
                  y="48"
                  width={Math.max(1, x(b.to) - x(b.from))}
                  height="6"
                  rx="2"
                  className={mode === 'throttle' ? 'jsap-bar jsap-bar-block' : 'jsap-bar'}
                />
              ))}
              <text x={X0} y="70" className="jsap-row-label">
                Aufrufe
              </text>
              {calls.map((c) => (
                <circle key={`${c.at}-${c.event}`} cx={x(c.at)} cy="80" r="4.5" className="jsap-call" />
              ))}
              <line x1={X0} x2={X1} y1="89" y2="89" className="jsap-axis" />
              <text x={X0} y="99" className="jsap-axis-label" textAnchor="start">
                0 s
              </text>
              <text x={x(1000)} y="99" className="jsap-axis-label" textAnchor="middle">
                1 s
              </text>
              <text x={X1} y="99" className="jsap-axis-label" textAnchor="end">
                2 s
              </text>
            </svg>
          </div>
        }
        result={
          <div role="status" className="jsap-result">
            <p>
              <strong>{summary}</strong>
            </p>
            {calls.length <= 8 ? (
              <ul className="jsap-calls" aria-label="Aufrufe mit Wert">
                {calls.map((c) => (
                  <li key={`${c.at}-${c.event}`} data-last={c.event === events.length - 1 ? 'true' : undefined}>
                    <code>{events[c.event].value}</code>
                  </li>
                ))}
              </ul>
            ) : null}
            <p>{explain(mode, scenario, ms, lastLost)}</p>
          </div>
        }
      />
    </div>
  );
}
