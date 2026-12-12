'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Subject, type Subscription } from 'rxjs';
import { Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-render-hooks-cleanup.css';

/*
 * Drei kleine Demos für angular/render-hooks-cleanup. Hier läuft kein Angular.
 * 1. Render-Phasen: Modell. Zählt erzwungene Layouts nach der Regel „Lesen nach Schreiben erzwingt Layout“.
 *    Die Phasen laufen wie im Angular-Quellcode (after_render/manager.ts): außen die Phase, innen alle Komponenten.
 * 2. Einmal, jedes Mal, bei Änderung: Modell von afterNextRender, afterEveryRender und afterRenderEffect (geprüft Dezember 2026, Angular 22.3).
 * 3. Leck-Detektor: echte Listener, Intervalle, ResizeObserver und RxJS-Abos im Browser.
 *    Alles, was die Demo anlegt, räumt sie beim Zurücksetzen und beim Aushängen wieder ab.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngrh-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Render-Phasen                                                                            */
/* ------------------------------------------------------------------------------------------ */

const PHASES = ['earlyRead', 'write', 'mixedReadWrite', 'read'] as const;
type Phase = (typeof PHASES)[number];
type Op = 'write' | 'read';

interface Step {
  phase: Phase;
  k: number;
  op: Op;
  forced: boolean;
  wrongPhase: boolean;
}

function simulate(writePhase: Phase, readPhase: Phase, count: number) {
  const steps: Step[] = [];
  let dirty = true; // Angular hat gerade den DOM geändert: Layout ist ungültig
  let forced = 0;
  for (const phase of PHASES) {
    for (let k = 1; k <= count; k++) {
      const ops: Op[] = [];
      // Beide Aufgaben in derselben Phase = ein Callback: erst Style setzen, dann messen
      if (writePhase === phase) ops.push('write');
      if (readPhase === phase) ops.push('read');
      for (const op of ops) {
        if (op === 'write') {
          dirty = true;
          steps.push({ phase, k, op, forced: false, wrongPhase: phase === 'earlyRead' || phase === 'read' });
        } else {
          const f = dirty;
          if (f) forced++;
          dirty = false;
          steps.push({ phase, k, op, forced: f, wrongPhase: phase === 'write' });
        }
      }
    }
  }
  // Ist das Layout am Ende ungültig, rechnet der Browser vor dem Malen noch einmal
  const total = forced + (dirty ? 1 : 0);
  return { steps, forced, total };
}

const PHASE_OPTIONS = PHASES.map((p) => ({ value: p, label: p }));

export function RenderPhasenPlayground() {
  const [writePhase, setWritePhase] = useState<Phase>('mixedReadWrite');
  const [readPhase, setReadPhase] = useState<Phase>('mixedReadWrite');
  const [count, setCount] = useState(4);

  const { steps, forced, total } = simulate(writePhase, readPhase, count);
  const broken = steps.some((s) => s.wrongPhase);
  const usesMixed = writePhase === 'mixedReadWrite' || readPhase === 'mixedReadWrite';
  const usesEarly = writePhase === 'earlyRead' || readPhase === 'earlyRead';

  let verdict: string;
  if (broken) verdict = 'Regel gebrochen: In earlyRead und read nie schreiben, in write nie lesen. Angular prüft das nicht.';
  else if (forced > 1) verdict = `Schreiben und Lesen im Wechsel: ${forced}-mal sofort Layout.`;
  else if (total === 1) verdict = 'Erst alle schreiben, dann alle lesen: ein einziges Layout.';
  else verdict = 'Erst lesen, dann schreiben: ein Layout beim Lesen, eines vor dem Malen.';
  if (!broken && usesMixed) verdict += ' mixedReadWrite laut Doku möglichst vermeiden.';
  else if (!broken && usesEarly) verdict += ' earlyRead laut Doku möglichst vermeiden.';

  return (
    <Mini>
      <Playground
        title="Render-Phasen"
        task={<p>Phasen zuordnen, Layouts zählen.</p>}
        onReset={() => {
          setWritePhase('mixedReadWrite');
          setReadPhase('mixedReadWrite');
          setCount(4);
        }}
        controls={
          <div className="ngrh-ctl">
            <div className="ngrh-ctl-2">
              <Select label="Style setzen in" value={writePhase} options={PHASE_OPTIONS} onChange={setWritePhase} />
              <Select label="Höhe messen in" value={readPhase} options={PHASE_OPTIONS} onChange={setReadPhase} />
            </div>
            <Slider label="Komponenten" value={count} min={1} max={6} onChange={setCount} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrh-phases">
            <ol className="ngrh-lanes" aria-label="Ablauf nach dem Rendern, Phase für Phase">
              {PHASES.map((p) => {
                const inPhase = steps.filter((s) => s.phase === p);
                return (
                  <li key={p} className="ngrh-lane" data-empty={inPhase.length === 0 || undefined}>
                    <code className="ngrh-lane-name">{p}</code>
                    <span className="ngrh-chips">
                      {inPhase.length === 0 && <span className="ngrh-none">leer</span>}
                      {inPhase.map((s, i) => (
                        <span
                          key={i}
                          className="ngrh-chip"
                          data-op={s.op}
                          data-forced={s.forced || undefined}
                          data-wrong={s.wrongPhase || undefined}
                        >
                          <span aria-hidden="true">
                            {s.op === 'write' ? '✎' : '⇲'}
                            {s.k}
                            {s.forced && '!'}
                          </span>
                          <span className="ngrh-visually-hidden">
                            K{s.k} {s.op === 'write' ? 'Style setzen' : 'Höhe messen'}
                            {s.forced ? ', erzwingt Layout' : ''}
                            {s.wrongPhase ? ', falsche Phase' : ''}
                          </span>
                        </span>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        }
        computed={[
          { label: 'Erzwungen', value: String(forced) },
          { label: 'Bis zum Malen', value: String(total), hint: 'min. 1' },
        ]}
        result={
          <p role="status" className="ngrh-result">
            {verdict}
          </p>
        }
        note={<>Modell. ✎ Style setzen, ⇲ Höhe messen, rot: erzwingt Layout.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Einmal, jedes Mal, bei Änderung                                                          */
/* ------------------------------------------------------------------------------------------ */

type Cause = 'start' | 'width' | 'other' | 'destroyed';

interface Tick {
  n: number;
  cause: Cause;
  next: boolean;
  every: boolean;
  effect: boolean;
}

const FIRST_TICK: Tick = { n: 1, cause: 'start', next: true, every: true, effect: true };

const CAUSE_TEXT: Record<Cause, string> = {
  start: 'erstes Rendern',
  width: 'width geändert',
  other: 'anderes Signal',
  destroyed: 'nach Zerstören',
};

export function RenderHookZaehlerPlayground() {
  const [ticks, setTicks] = useState<Tick[]>([FIRST_TICK]);
  const [alive, setAlive] = useState(true);
  const [width, setWidth] = useState(200);

  const render = (cause: Cause) => {
    setTicks((prev) => {
      const n = prev[prev.length - 1].n + 1;
      const isAlive = alive && cause !== 'destroyed';
      return [...prev, { n, cause, next: false, every: isAlive, effect: isAlive && cause === 'width' }];
    });
  };

  const sum = (key: 'next' | 'every' | 'effect') => ticks.filter((t) => t[key]).length;
  const last = ticks[ticks.length - 1];
  const shown = ticks.slice(-4);

  let text: string;
  if (last.cause === 'start') text = 'Erstes Rendern: Alle drei laufen einmal.';
  else if (!last.every) text = `Render ${last.n}: Die Komponente ist zerstört. Angular hat ihre Hooks über DestroyRef abgemeldet, keiner läuft.`;
  else if (last.cause === 'width') text = `Render ${last.n}: width hat sich geändert. afterEveryRender und afterRenderEffect laufen.`;
  else text = `Render ${last.n}: Nur etwas anderes in der App hat sich geändert. afterEveryRender läuft trotzdem, afterRenderEffect nicht.`;

  return (
    <Mini>
      <Playground
        title="Hook-Zähler"
        task={<p>Renders auslösen: Welcher Hook läuft?</p>}
        onReset={() => {
          setTicks([FIRST_TICK]);
          setAlive(true);
          setWidth(200);
        }}
        controls={
          <div className="ngrh-btns">
            <button
              type="button"
              className="btn btn-ghost ngrh-btn"
              disabled={!alive}
              onClick={() => {
                setWidth((w) => (w >= 320 ? 200 : w + 40));
                render('width');
              }}
            >
              <code>width</code> ändern
            </button>
            <button type="button" className="btn btn-ghost ngrh-btn" onClick={() => render(alive ? 'other' : 'destroyed')}>
              Anderes Signal
            </button>
            <button
              type="button"
              className="btn btn-ghost ngrh-btn"
              disabled={!alive}
              onClick={() => {
                setAlive(false);
                render('destroyed');
              }}
            >
              Zerstören
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrh-ticks">
            <pre className="ngrh-code" tabIndex={0} aria-label="Code der Komponente">
              {[
                `width = signal(${width});   // ${alive ? 'lebt' : 'zerstört'}`,
                'afterNextRender(() => …);',
                'afterEveryRender(() => …);',
                'afterRenderEffect(() => this.width());',
              ].join('\n')}
            </pre>
            <table className="ngrh-table">
              <caption className="ngrh-visually-hidden">Die letzten Renders und welche Hooks liefen</caption>
              <thead>
                <tr>
                  <th scope="col">Render</th>
                  <th scope="col">Next</th>
                  <th scope="col">Every</th>
                  <th scope="col">Effect</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t.n}>
                    <th scope="row">
                      {t.n} <span className="ngrh-cause">{CAUSE_TEXT[t.cause]}</span>
                    </th>
                    {(['next', 'every', 'effect'] as const).map((k) => (
                      <td key={k} data-ran={t[k] || undefined}>
                        <span aria-hidden="true">{t[k] ? '●' : '–'}</span>
                        <span className="ngrh-visually-hidden">{t[k] ? 'läuft' : 'läuft nicht'}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        computed={[
          { label: 'Next', value: `${sum('next')}×` },
          { label: 'Every', value: `${sum('every')}×` },
          { label: 'Effect', value: `${sum('effect')}×` },
        ]}
        result={
          <p role="status" className="ngrh-result">
            {text}
          </p>
        }
        note={<>Modell nach angular.dev. Render = ein Durchlauf der Change Detection für die ganze App.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Leck-Detektor (echte Ressourcen)                                                         */
/* ------------------------------------------------------------------------------------------ */

type CleanupId = 'listener' | 'interval' | 'observer' | 'sub';

const CLEANUPS: { id: CleanupId; label: string; code: string }[] = [
  { id: 'listener', label: 'Listener entfernen', code: 'ctrl.abort()' },
  { id: 'interval', label: 'Intervall stoppen', code: 'clearInterval(id)' },
  { id: 'observer', label: 'Observer trennen', code: 'ro.disconnect()' },
  { id: 'sub', label: 'Abo beenden', code: 'sub.unsubscribe()' },
];

const START_CLEAN: Record<CleanupId, boolean> = { listener: false, interval: true, observer: false, sub: false };
const MAX_ROUNDS = 4;
const PER_ROUND = 10;

interface Live {
  listeners: Set<AbortController>;
  intervals: Set<number>;
  observers: Set<ResizeObserver>;
  subs: Set<Subscription>;
}

interface Counts {
  listeners: number;
  intervals: number;
  observers: number;
  subs: number;
}

const ZERO: Counts = { listeners: 0, intervals: 0, observers: 0, subs: 0 };

export function LeckDetektorPlayground() {
  const [clean, setClean] = useState<Record<CleanupId, boolean>>(START_CLEAN);
  const [fakes, setFakes] = useState<boolean[]>([]); // true = hält noch etwas fest
  const [counts, setCounts] = useState<Counts>(ZERO);
  const [fired, setFired] = useState<{ resize: number; sub: number } | null>(null);
  const [perSecond, setPerSecond] = useState(0);
  const [log, setLog] = useState('Noch keine Komponente erstellt.');
  const legendId = useId();

  const live = useRef<Live>({ listeners: new Set(), intervals: new Set(), observers: new Set(), subs: new Set() });
  const service = useRef(new Subject<number>()); // wie ein Service, der länger lebt als die Komponente
  const calls = useRef({ resize: 0, tick: 0, sub: 0 });
  const stage = useRef<HTMLDivElement>(null);

  const readCounts = (): Counts => ({
    listeners: live.current.listeners.size,
    intervals: live.current.intervals.size,
    observers: live.current.observers.size,
    subs: live.current.subs.size,
  });

  const disposeAll = () => {
    const l = live.current;
    l.listeners.forEach((c) => c.abort());
    l.intervals.forEach((id) => window.clearInterval(id));
    l.observers.forEach((o) => o.disconnect());
    l.subs.forEach((s) => s.unsubscribe());
    l.listeners.clear();
    l.intervals.clear();
    l.observers.clear();
    l.subs.clear();
  };

  // Beim Aushängen der Demo alles abräumen, auch die absichtlichen Lecks
  useEffect(() => () => disposeAll(), []);

  // Timer-Aufrufe pro Sekunde messen, nur solange Intervalle laufen
  useEffect(() => {
    if (counts.intervals === 0) {
      setPerSecond(0);
      return;
    }
    let before = calls.current.tick;
    const sampler = window.setInterval(() => {
      setPerSecond(calls.current.tick - before);
      before = calls.current.tick;
    }, 1000);
    return () => window.clearInterval(sampler);
  }, [counts.intervals]);

  /** Eine „Komponente“ erstellen und sofort wieder zerstören. Gibt zurück, ob etwas übrig bleibt. */
  const mountAndDestroy = (): boolean => {
    const host = stage.current;
    if (!host) return false;
    const el = document.createElement('div');
    el.className = 'ngrh-fake';
    host.append(el);
    const onDestroy: (() => void)[] = []; // wie inject(DestroyRef).onDestroy(...)
    const l = live.current;

    // 1. Listener am window, die Handler halten el über die Closure fest
    const ctrl = new AbortController();
    window.addEventListener('resize', () => { calls.current.resize++; void el.isConnected; }, { signal: ctrl.signal });
    l.listeners.add(ctrl);
    if (clean.listener) onDestroy.push(() => { ctrl.abort(); l.listeners.delete(ctrl); });

    // 2. Intervall
    const id = window.setInterval(() => { calls.current.tick++; void el.isConnected; }, 1000);
    l.intervals.add(id);
    if (clean.interval) onDestroy.push(() => { window.clearInterval(id); l.intervals.delete(id); });

    // 3. ResizeObserver auf dem eigenen Element
    const ro = new ResizeObserver(() => {});
    ro.observe(el);
    l.observers.add(ro);
    if (clean.observer) onDestroy.push(() => { ro.disconnect(); l.observers.delete(ro); });

    // 4. Abo auf einen langlebigen Stream
    const sub = service.current.subscribe(() => { calls.current.sub++; void el.isConnected; });
    l.subs.add(sub);
    if (clean.sub) onDestroy.push(() => { sub.unsubscribe(); l.subs.delete(sub); });

    // Zerstören: Element raus, registrierte Aufräum-Funktionen laufen
    el.remove();
    onDestroy.forEach((fn) => fn());
    return !(clean.listener && clean.interval && clean.observer && clean.sub);
  };

  const rounds = fakes.length / PER_ROUND;

  const runRound = () => {
    if (rounds >= MAX_ROUNDS) return;
    const result: boolean[] = [];
    for (let i = 0; i < PER_ROUND; i++) result.push(mountAndDestroy());
    const next = readCounts();
    setFakes((f) => [...f, ...result]);
    setCounts(next);
    setFired(null);
    const leaking = result.filter(Boolean).length;
    setLog(
      leaking === 0
        ? `${PER_ROUND} erstellt und zerstört. Alles aufgeräumt.`
        : `${PER_ROUND} erstellt und zerstört. ${leaking} halten noch Ressourcen und ihr Element fest.`,
    );
  };

  const fire = () => {
    const before = { ...calls.current };
    window.dispatchEvent(new Event('resize'));
    service.current.next(Date.now());
    const r = { resize: calls.current.resize - before.resize, sub: calls.current.sub - before.sub };
    setFired(r);
    setLog(`Gesendet: ${r.resize} alte resize-Handler und ${r.sub} alte Abos reagieren.`);
  };

  const reset = () => {
    disposeAll();
    if (stage.current) stage.current.textContent = '';
    calls.current = { resize: 0, tick: 0, sub: 0 };
    setClean(START_CLEAN);
    setFakes([]);
    setCounts(ZERO);
    setFired(null);
    setLog('Alles abgeräumt. Noch keine Komponente erstellt.');
  };

  const meters: { label: string; value: number }[] = [
    { label: 'Listener an window', value: counts.listeners },
    { label: 'Intervalle', value: counts.intervals },
    { label: 'Observer', value: counts.observers },
    { label: 'Abos', value: counts.subs },
  ];
  const cleanupCode = CLEANUPS.filter((c) => clean[c.id]).map((c) => c.code);
  const held = fakes.filter(Boolean).length;

  return (
    <Mini>
      <Playground
        title="Leck-Detektor"
        task={<p>Aufräumen wählen, dann 10× erstellen.</p>}
        onReset={reset}
        controls={
          <div className="ngrh-ctl">
            <fieldset className="ngrh-picks" aria-labelledby={legendId}>
              <legend id={legendId} className="pg-field-head">
                Beim Zerstören
              </legend>
              {CLEANUPS.map((c) => (
                <label key={c.id} className="ngrh-pick">
                  <input type="checkbox" checked={clean[c.id]} onChange={(e) => setClean((p) => ({ ...p, [c.id]: e.target.checked }))} />
                  {c.label}
                </label>
              ))}
            </fieldset>
            <div className="ngrh-btns">
              <button type="button" className="btn btn-primary ngrh-btn" onClick={runRound} disabled={rounds >= MAX_ROUNDS}>
                10× erstellen
              </button>
              <button type="button" className="btn btn-ghost ngrh-btn" onClick={fire} disabled={fakes.length === 0}>
                Events senden
              </button>
            </div>
          </div>
        }
        previewLabel="Im Browser"
        preview={
          <div className="ngrh-leak">
            <ul className="ngrh-meters" aria-label="Noch aktive Ressourcen">
              {meters.map((m) => (
                <li key={m.label} data-leak={m.value > 0 || undefined}>
                  <span className="ngrh-meter-num">{m.value}</span>
                  <span className="ngrh-meter-label">{m.label}</span>
                </li>
              ))}
            </ul>
            <div className="ngrh-fakes" aria-label={`${fakes.length} zerstörte Komponenten, ${held} halten ihr Element noch fest`} role="img">
              {fakes.length === 0 && <span className="ngrh-none">noch keine</span>}
              {fakes.map((h, i) => (
                <span key={i} className="ngrh-dot" data-held={h || undefined} />
              ))}
            </div>
            <code className="ngrh-sig">
              {cleanupCode.length ? `destroyRef.onDestroy(() => { ${cleanupCode.join('; ')}; });` : '// kein Aufräumen'}
            </code>
            <div ref={stage} className="ngrh-stage" aria-hidden="true" />
          </div>
        }
        computed={[
          { label: 'Timer-Aufrufe/s', value: String(perSecond) },
          { label: 'Handler (resize + Abo)', value: fired ? `${fired.resize} + ${fired.sub}` : '–' },
        ]}
        result={
          <p role="status" className="ngrh-result">
            {log}
          </p>
        }
        note={
          <>
            Echt im Browser. Rot: hält ihr Element noch fest.
          </>
        }
      />
    </Mini>
  );
}
