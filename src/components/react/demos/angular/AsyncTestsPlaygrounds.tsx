'use client';

import { useEffect, useMemo, useState } from 'react';
import { defer, switchMap, tap, timer } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-async-tests.css';

/*
 * Zwei kleine Demos für angular/async-tests (Abfahrtsmonitor einer Smart-City-App).
 * Demo 1 ist ein Modell: Es läuft kein Angular und kein Test-Runner. Nachgebaut ist das
 * dokumentierte Verhalten: Der Runner wartet nur auf eine Promise; Vitest Fake Timer lassen
 * die Uhr springen (vitest.dev/api/vi, angular.dev/guide/testing/components-scenarios).
 * Demo 2 nutzt echtes RxJS 7.8.2 mit dem TestScheduler aus rxjs/testing (geprüft Dezember 2026).
 * Simuliert ist nur die Anfrage: ein cold()-Observable statt HTTP.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wann läuft das expect?                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Variante = 'ohne' | 'await' | 'fake';
type Runner = 'läuft' | 'grün' | 'rot';

interface Step {
  t: string;
  text: string;
  runner: Runner;
}

const VARIANTS: Record<Variante, { code: string; steps: Step[]; result: string }> = {
  ohne: {
    code: `it('…', () => {
  nextBus('hbf').subscribe((b) =>
    expect(b.line).toBe('Bus 99'));
});`,
    steps: [
      { t: '0 s', text: 'subscribe(), Funktion endet', runner: 'läuft' },
      { t: '0 s', text: 'Runner meldet: grün', runner: 'grün' },
      { t: '3 s', text: 'Wert kommt: Bus 7', runner: 'grün' },
      { t: '3 s', text: 'expect läuft, Test ist fertig', runner: 'grün' },
    ],
    result: 'Grün nach 0 s, obwohl Bus 99 falsch ist. Das expect lief erst nach dem Ende des Tests.',
  },
  await: {
    code: `it('…', async () => {
  const b = await firstValueFrom(
    nextBus('hbf'));
  expect(b.line).toBe('Bus 99');
});`,
    steps: [
      { t: '0 s', text: 'subscribe(), Test wartet', runner: 'läuft' },
      { t: '3 s', text: 'Wert kommt: Bus 7', runner: 'läuft' },
      { t: '3 s', text: 'expect: Bus 7 statt Bus 99', runner: 'läuft' },
      { t: '3 s', text: 'Runner meldet: rot', runner: 'rot' },
    ],
    result: 'Rot nach 3 s echter Wartezeit. Der Fehler ist gefunden, aber der Test ist langsam.',
  },
  fake: {
    code: `vi.useFakeTimers();
const p = firstValueFrom(nextBus('hbf'));
await vi.advanceTimersByTimeAsync(3000);
expect((await p).line).toBe('Bus 99');`,
    steps: [
      { t: '0 s', text: 'Uhr gefälscht, subscribe()', runner: 'läuft' },
      { t: '0 s', text: 'Uhr +3 s, Wert kommt: Bus 7', runner: 'läuft' },
      { t: '0 s', text: 'expect: Bus 7 statt Bus 99', runner: 'läuft' },
      { t: '0 s', text: 'Runner meldet: rot', runner: 'rot' },
    ],
    result: 'Rot nach wenigen Millisekunden. Die falsche Uhr sprang 3 s vor, ohne echt zu warten.',
  },
};

const START_MSG = 'Klick auf „Schritt“ und sieh, wann das expect läuft.';

export function WannLaeuftExpectPlayground() {
  const [v, setV] = useState<Variante>('ohne');
  const [n, setN] = useState(0);
  const conf = VARIANTS[v];
  const shown = conf.steps.slice(0, n);
  const done = n >= conf.steps.length;
  const runner: Runner = n === 0 ? 'läuft' : conf.steps[n - 1].runner;

  const reset = (next: Variante = v) => {
    setV(next);
    setN(0);
  };

  let msg = START_MSG;
  if (done) msg = conf.result;
  else if (n > 0) msg = `Echte Zeit: ${conf.steps[n - 1].t}. ${conf.steps[n - 1].text}.`;

  return (
    <div className="ngast-mini">
      <Playground
        title="Wann läuft das expect?"
        task={<p>Der Stub antwortet nach 3 s mit Bus 7. Der Test erwartet falsch Bus 99.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngast-ctl">
            <Segmented
              label="Test"
              value={v}
              options={[
                { value: 'ohne', label: 'ohne await' },
                { value: 'await', label: 'await' },
                { value: 'fake', label: 'Fake-Uhr' },
              ]}
              onChange={(x) => reset(x)}
            />
            <button type="button" className="btn btn-ghost ngast-btn" onClick={() => setN((x) => x + 1)} disabled={done}>
              Schritt
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngast-stack">
            <pre className="ngast-code">
              {conf.code}
            </pre>
            <p className="ngast-runner">
              Runner: <span className="ngast-badge" data-state={runner}>{runner === 'grün' ? 'grün ✓' : runner === 'rot' ? 'rot ✗' : 'läuft'}</span>
            </p>
            <ol className="ngast-log" aria-label="Ablauf">
              {shown.map((s, i) => (
                <li key={i}>
                  <span className="ngast-t">{s.t}</span>
                  <span>{s.text}</span>
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngast-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular und kein echter Test-Runner.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Polling als Marble-Test, mit echtem RxJS und TestScheduler                               */
/* ------------------------------------------------------------------------------------------ */

type Dauer = '1ms' | '10s' | '40s';

const LOAD: Record<Dauer, { ms: number; marble: string }> = {
  '1ms': { ms: 1, marble: '-a|' },
  '10s': { ms: 10_000, marble: '10s a|' },
  '40s': { ms: 40_000, marble: '40s a|' },
};

const PERIOD = 30_000;
const WINDOW = 90_000;

interface Load {
  start: number;
  end: number;
  done: boolean;
}

interface Run {
  frames: number[];
  loads: Load[];
}

/** Lässt live$ = timer(0, 30 s).pipe(switchMap(load)) mit dem echten TestScheduler laufen. */
function simulate(d: Dauer): Run {
  const ts = new TestScheduler(() => undefined);
  const frames: number[] = [];
  const loads: Load[] = [];
  ts.run(({ cold }) => {
    const load = () =>
      defer(() => {
        const entry: Load = { start: ts.now(), end: WINDOW, done: false };
        loads.push(entry);
        return cold(LOAD[d].marble, { a: 'LIST' }).pipe(
          tap({
            complete: () => {
              entry.done = true;
              entry.end = ts.now();
            },
            unsubscribe: () => {
              entry.end = ts.now();
            },
          }),
        );
      });
    const sub = timer(0, PERIOD)
      .pipe(switchMap(load))
      .subscribe(() => frames.push(ts.now()));
    ts.schedule(() => sub.unsubscribe(), WINDOW);
  });
  return { frames, loads };
}

const fmtGap = (ms: number) => (ms % 1000 === 0 ? `${ms / 1000}s` : `${ms}ms`);

/** Baut den erwarteten Marble-String aus den Frames der Werte. */
function toMarble(frames: number[]): string {
  let t = 0;
  const parts: string[] = [];
  for (const f of frames) {
    const gap = f - t;
    parts.push(gap === 0 ? 'a' : gap === 1 ? '-a' : `${fmtGap(gap)} a`);
    t = f + 1;
  }
  return parts.join(' ');
}

const RESULT: Record<Dauer, string> = {
  '1ms': 'Jede Antwort kommt 1 ms nach dem Takt: drei Werte, keine Anfrage wird abgebrochen.',
  '10s': 'Antwort 10 s nach jedem Takt: Werte bei 10, 40 und 70 s.',
  '40s': 'Kein einziger Wert! Jeder Takt bricht die laufende Anfrage per switchMap ab.',
};

/* Zeitachse: 0–90 s auf 284 px */
const X0 = 52;
const W = 284;
const x = (ms: number) => X0 + (ms / WINDOW) * W;

export function PollingMarblePlayground() {
  const [d, setD] = useState<Dauer>('10s');
  const run = useMemo(() => simulate(d), [d]);
  const expected = toMarble(run.frames);
  const [cost, setCost] = useState<string>('–');

  /* Echte Rechenzeit erst im Browser messen (beim Vorrendern gäbe es sonst andere Werte) */
  useEffect(() => {
    const t0 = performance.now();
    simulate(d);
    const ms = performance.now() - t0;
    setCost(`${ms.toLocaleString('de-DE', { maximumFractionDigits: 1 })} ms`);
  }, [d]);

  const code = `load: () => cold('${LOAD[d].marble}', { a: LIST })
expectObservable(live$, '^ 89999ms !')
  .toBe('${expected}')`;

  const desc = `Takte bei 0, 30 und 60 s. ${run.loads
    .map((l) => `Anfrage ab ${l.start / 1000} s ${l.done ? 'wird fertig' : `abgebrochen bei ${l.end / 1000} s`}`)
    .join('. ')}. Werte: ${run.frames.length}.`;

  return (
    <div className="ngast-mini">
      <Playground
        title="Polling als Marble-Test"
        task={<p>live$ lädt alle 30 s mit switchMap. Wie lange braucht eine Antwort?</p>}
        onReset={() => setD('10s')}
        controls={
          <div className="ngast-ctl">
            <Segmented
              label="Antwort"
              value={d}
              options={[
                { value: '1ms', label: '1 ms' },
                { value: '10s', label: '10 s' },
                { value: '40s', label: '40 s' },
              ]}
              onChange={setD}
            />
          </div>
        }
        previewLabel="Zeitachse"
        preview={
          <div className="ngast-stack">
            <svg className="ngast-tl" viewBox="0 0 350 110" role="img" aria-label={desc}>
              <text x="0" y="20" className="ngast-lbl">Takt</text>
              <text x="0" y="50" className="ngast-lbl">Anfrage</text>
              <text x="0" y="80" className="ngast-lbl">Wert</text>
              <line x1={x(0)} y1="96" x2={x(WINDOW)} y2="96" className="ngast-axis" />
              {[0, 30_000, 60_000, 90_000].map((t) => (
                <text key={t} x={x(t)} y="104" textAnchor="middle" className="ngast-tick">
                  {t / 1000} s
                </text>
              ))}
              {[0, 30_000, 60_000].map((t) => (
                <circle key={t} cx={x(t)} cy="16" r="5" className="ngast-takt" />
              ))}
              {run.loads.map((l, i) => (
                <g key={i}>
                  <rect
                    x={x(l.start)}
                    y={40 + (i % 2) * 6}
                    width={Math.max(3, x(l.end) - x(l.start))}
                    height="6"
                    rx="2"
                    className={l.done ? 'ngast-ok' : 'ngast-abort'}
                  />
                  {!l.done && (
                    <text x={x(l.end)} y={48 + (i % 2) * 6} textAnchor="middle" className="ngast-x">
                      ✕
                    </text>
                  )}
                </g>
              ))}
              {run.frames.map((f) => (
                <g key={f}>
                  <circle cx={x(f)} cy="76" r="7" className="ngast-val" />
                  <text x={x(f)} y="80" textAnchor="middle" className="ngast-valtxt">
                    a
                  </text>
                </g>
              ))}
              {run.frames.length === 0 && (
                <text x={x(45_000)} y="80" textAnchor="middle" className="ngast-none">
                  kein Wert
                </text>
              )}
            </svg>
            <pre className="ngast-code">
              {code}
            </pre>
          </div>
        }
        computed={[
          { label: 'Werte', value: String(run.frames.length) },
          { label: 'Rechenzeit', value: cost, hint: 'für 90 s virtuell' },
        ]}
        result={
          <p role="status" className="ngast-result">
            {RESULT[d]}
          </p>
        }
        note={<>Echtes RxJS 7.8.2 mit TestScheduler, kein Angular. Die Anfrage ist ein cold()-Stub.</>}
      />
    </div>
  );
}
