'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/view-transitions.css';

// View Transitions im Vorschau-iframe. Die Vorschau führt kein JavaScript aus.
// Die Lern-Seite ruft document.startViewTransition() auf dem Dokument der Vorschau auf,
// der Update-Callback ist eine Funktion dieser Seite (fester Code, keine Eingaben der Besucher).
// Gemessen in Chrome 153: Das funktioniert auch im sandbox-iframe ohne allow-scripts.

// ------------------------------------------------------------------ Typen und Startwerte

type Scenario = 'sort' | 'expand';
type Names = 'none' | 'unique' | 'dup' | 'match';
type Ease = 'ease' | 'linear' | 'ease-out' | 'overshoot';
type TypeOpt = 'none' | 'langsam';
type Mode = 'measure' | 'play' | 'skip';

interface Settings {
  scenario: Scenario;
  names: Names;
  useClass: boolean;
  duration: number;
  ease: Ease;
  type: TypeOpt;
  asyncCb: boolean;
}

const START: Settings = {
  scenario: 'sort',
  names: 'unique',
  useClass: false,
  duration: 600,
  ease: 'ease',
  type: 'none',
  asyncCb: false,
};

const EASE_CSS: Record<Ease, string> = {
  ease: 'ease',
  linear: 'linear',
  'ease-out': 'ease-out',
  overshoot: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

const ASYNC_MS = 400;
const META_KEYS = new Set(['offset', 'easing', 'composite', 'computedOffset']);

interface LogEntry {
  t: number;
  label: string;
  ok: boolean;
  msg?: string;
}

interface AnimRow {
  pe: string;
  /** Anzahl der Animationen (bei match-element teilen sich mehrere Gruppen denselben Text) */
  count: number;
  names: string[];
  duration: number;
  easing: string;
  props: string[];
}

interface Sample {
  frac: number;
  progress: number | null;
  measured: string | null;
  expected: string;
  width: string | null;
  height: string | null;
  expW: string;
  expH: string;
  oldOp: string | null;
  newOp: string | null;
  diff: number | null;
}

interface Geo {
  group: string;
  byName: boolean;
  before: Rect;
  after: Rect;
  from: { tx: number; ty: number; w: number; h: number };
  to: { tx: number; ty: number; w: number; h: number };
  easing: string;
  duration: number;
  samples: Sample[];
  isolation: string | null;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface RunResult {
  mode: Mode;
  log: LogEntry[];
  anims: AnimRow[];
  geo: Geo | null;
  typeMatch: string | null;
  typesSet: string | null;
  activeVT: string | null;
  activeAfter: string | null;
  domChanged: boolean | null;
  fallback: string | null;
  done: boolean;
  noReply: boolean;
}

// ------------------------------------------------------------------ Hilfen

const r1 = (n: number) => Math.round(n * 10) / 10;
const px = (n: number) => `${r1(n)}px`;

function rectOf(el: Element): Rect {
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
}

/** "matrix(1, 0, 0, 1, 146, 86)" → [146, 86]. Andere Formen: null */
function translateOf(m: string | undefined | null): [number, number] | null {
  if (!m) return null;
  const mm = /^matrix\(([^)]+)\)$/.exec(m.trim());
  if (!mm) return null;
  const v = mm[1].split(',').map(Number);
  if (v.length !== 6 || v.some(Number.isNaN)) return null;
  return [v[4], v[5]];
}

function bezierFor(easing: string): [number, number, number, number] | null {
  const k: Record<string, [number, number, number, number]> = {
    ease: [0.25, 0.1, 0.25, 1],
    linear: [0, 0, 1, 1],
    'ease-in': [0.42, 0, 1, 1],
    'ease-out': [0, 0, 0.58, 1],
    'ease-in-out': [0.42, 0, 0.58, 1],
  };
  if (k[easing]) return k[easing];
  const m = /^cubic-bezier\(([^)]+)\)$/.exec(easing.trim());
  if (!m) return null;
  const v = m[1].split(',').map(Number);
  return v.length === 4 && !v.some(Number.isNaN) ? [v[0], v[1], v[2], v[3]] : null;
}

/** Kubische Bézierkurve nach CSS Easing: x gegeben, y gesucht (Bisektion) */
function bezierY(b: [number, number, number, number], x: number): number {
  const [x1, y1, x2, y2] = b;
  const cx = (t: number) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t ** 2 * (1 - t) + t ** 3;
  const cy = (t: number) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t ** 2 * (1 - t) + t ** 3;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cx(mid) < x) lo = mid;
    else hi = mid;
  }
  return cy((lo + hi) / 2);
}

function pseudoName(pe: string): string {
  const m = /\(([^)]*)\)$/.exec(pe);
  return m ? m[1] : '';
}

function kfSummary(kf: ComputedKeyframe[]): string[] {
  if (kf.length === 0) return [];
  const first = kf[0];
  const last = kf[kf.length - 1];
  return Object.keys(first)
    .filter((k) => !META_KEYS.has(k))
    .map((k) => {
      const a = String((first as Record<string, unknown>)[k]);
      const b = String((last as Record<string, unknown>)[k]);
      const ta = translateOf(a);
      const tb = translateOf(b);
      if (ta && tb) return `${k}: translate(${r1(ta[0])}, ${r1(ta[1])}) → translate(${r1(tb[0])}, ${r1(tb[1])})`;
      return a === b ? `${k}: ${a}` : `${k}: ${a} → ${b}`;
    });
}

const wait = (ms: number) => new Promise<void>((res) => window.setTimeout(res, ms));

// ------------------------------------------------------------------ Code für die Vorschau

const HTML = `<div class="stage">
  <div class="grid">
    <div class="card c1">A</div>
    <div class="card c2">B</div>
    <div class="card c3">C</div>
    <div class="card c4">D</div>
  </div>
</div>`;

function buildCss(s: Settings): string {
  const after =
    s.scenario === 'sort'
      ? `/* Zustand nach dem Update: umgekehrte Reihenfolge */
.is-after .c1 { order: 4; }
.is-after .c2 { order: 3; }
.is-after .c3 { order: 2; }
.is-after .c4 { order: 1; }`
      : `/* Zustand nach dem Update: B klappt auf */
.is-after .c2 {
  order: -1;
  grid-column: 1 / -1;
  height: 150px;
}`;
  const names = {
    none: `/* Keine eigenen Namen: Nur :root hat view-transition-name: root (UA-Stylesheet) */`,
    unique: `.c1 { view-transition-name: karte-a; }
.c2 { view-transition-name: karte-b; }
.c3 { view-transition-name: karte-c; }
.c4 { view-transition-name: karte-d; }`,
    dup: `.c1 { view-transition-name: karte-a; }
/* Fehler: zwei Elemente mit demselben Namen */
.c2, .c3 { view-transition-name: karte-b; }
.c4 { view-transition-name: karte-d; }`,
    match: `/* Der Browser vergibt je Element einen internen Namen */
.card { view-transition-name: match-element; }`,
  }[s.names];
  const cls = s.useClass
    ? `
.card { view-transition-class: karte; }`
    : '';
  const target = s.useClass ? '*.karte' : '*';
  const typeRule =
    s.type === 'langsam'
      ? `

/* Nur bei Transitions mit dem Typ "langsam" */
:root:active-view-transition-type(langsam)::view-transition-group(${target}) {
  animation-duration: ${s.duration * 2}ms;
}`
      : '';
  return `.stage { height: 320px; }
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.card {
  display: grid;
  place-items: center;
  height: 70px;
  border-radius: 10px;
  font: 700 22px/1 system-ui, sans-serif;
  color: #fff;
}
.c1 { background: #c21366; }
.c2 { background: #5b2a86; outline: 3px dashed #1e1226; outline-offset: 2px; }
.c3 { background: #0f6e6e; }
.c4 { background: #a8380b; }

${after}

${names}${cls}

::view-transition-group(${target}) {
  animation-duration: ${s.duration}ms;
  animation-timing-function: ${EASE_CSS[s.ease]};
}${typeRule}`;
}

function buildJs(s: Settings, mode: Mode): string {
  const upd = s.asyncCb
    ? `// Callback wartet ${ASYNC_MS} ms (z.B. auf Daten), erst dann ändert er den DOM
const update = async () => {
  await new Promise((r) => setTimeout(r, ${ASYNC_MS}));
  document.documentElement.classList.toggle('is-after');
};`
    : `const update = () => document.documentElement.classList.toggle('is-after');`;
  const call =
    s.type === 'langsam'
      ? `const vt = document.startViewTransition({ update, types: ['langsam'] });`
      : `const vt = document.startViewTransition(update);`;
  const tail =
    mode === 'measure'
      ? `vt.ready.then(() => {
  const anims = document.getAnimations(); // alle Pseudo-Element-Animationen
  anims.forEach((a) => a.pause());
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
    anims.forEach((a) => (a.currentTime = t * ${s.type === 'langsam' ? s.duration * 2 : s.duration}));
    getComputedStyle(document.documentElement, '::view-transition-group(karte-b)').transform;
  }
  anims.forEach((a) => a.finish());
});`
      : mode === 'skip'
        ? `vt.skipTransition(); // Update läuft trotzdem, Animation entfällt`
        : `vt.ready.then(() => console.log('Animationen laufen'));`;
  return `// Fester Code der Lern-Seite, ausgeführt auf dem Dokument der Vorschau
if (!document.startViewTransition) {
  update(); // Fallback: DOM sofort ändern
}
${upd}
${call}
vt.updateCallbackDone.then(log, log);
vt.ready.then(log, log); // abgelehnt, wenn übersprungen
vt.finished.then(log, log);
${tail}`;
}

// ------------------------------------------------------------------ Komponente

export default function ViewTransitionPlayground() {
  const [s, setS] = useState<Settings>(START);
  const [flipped, setFlipped] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [allowMotion, setAllowMotion] = useState(false);
  const [support, setSupport] = useState<string | null>(null);
  const [lastMode, setLastMode] = useState<Mode>('measure');

  const docRef = useRef<Document | null>(null);
  const vtRef = useRef<ViewTransition | null>(null);
  const runningRef = useRef(false);
  const runId = useRef(0);

  const set =
    <K extends keyof Settings>(k: K) =>
    (v: Settings[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  // Systemeinstellung „Bewegung reduzieren“ beobachten
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Beim Verlassen: laufende Transition beenden
  useEffect(
    () => () => {
      try {
        vtRef.current?.skipTransition();
      } catch {
        /* schon fertig */
      }
    },
    [],
  );

  const css = buildCss(s);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    const w = doc.defaultView as (Window & typeof globalThis) | null;
    const parts = [
      `startViewTransition: ${typeof doc.startViewTransition === 'function' ? 'ja' : 'nein'}`,
      `match-element: ${w?.CSS.supports('view-transition-name', 'match-element') ? 'ja' : 'nein'}`,
      `view-transition-class: ${w?.CSS.supports('view-transition-class', 'karte') ? 'ja' : 'nein'}`,
    ];
    setSupport(parts.join(' · '));
  }, []);

  const finishRun = (id: number, html: HTMLElement, target: boolean, patch: Partial<RunResult>) => {
    if (id !== runId.current) return;
    setResult((r) => (r ? { ...r, ...patch, domChanged: html.classList.contains('is-after') === target, done: true } : r));
    setFlipped(html.classList.contains('is-after'));
    runningRef.current = false;
    vtRef.current = null;
    setRunning(false);
    setPaused(false);
  };

  const start = (mode: Mode) => {
    const d = docRef.current;
    if (!d || runningRef.current) return;
    const id = ++runId.current;
    const html = d.documentElement;
    const target = !html.classList.contains('is-after');
    const card = d.querySelector('.c2');
    if (!card) return;
    const before = rectOf(card);
    const settings = s;
    const log: LogEntry[] = [];
    const res: RunResult = {
      mode,
      log,
      anims: [],
      geo: null,
      typeMatch: null,
      typesSet: null,
      activeVT: null,
      activeAfter: null,
      domChanged: null,
      fallback: null,
      done: false,
      noReply: false,
    };
    setLastMode(mode);
    const push = (e: LogEntry) => {
      log.push(e);
      if (id === runId.current) setResult({ ...res, log: [...log] });
    };

    const update = async () => {
      push({ t: performance.now() - t0, label: 'Update-Callback startet', ok: true });
      if (settings.asyncCb) await wait(ASYNC_MS);
      html.classList.toggle('is-after', target);
    };

    const t0 = performance.now();
    // Fallback ohne API: DOM sofort ändern
    if (typeof d.startViewTransition !== 'function') {
      void update().then(() => finishRun(id, html, target, { fallback: 'document.startViewTransition fehlt: DOM direkt geändert, ohne Animation.' }));
      setResult(res);
      return;
    }

    let vt: ViewTransition;
    let typesFallback = false;
    try {
      vt = settings.type === 'langsam' ? d.startViewTransition({ update, types: ['langsam'] }) : d.startViewTransition(update);
    } catch {
      // Ältere Browser kennen nur die Callback-Form
      typesFallback = true;
      vt = d.startViewTransition(update);
    }
    vtRef.current = vt;
    runningRef.current = true;
    setRunning(true);
    setPaused(false);
    setResult(res);
    if (typesFallback) res.fallback = 'Die Options-Form { update, types } wirft hier einen Fehler. Ohne Typen gestartet.';

    let replied = false;
    const T = () => performance.now() - t0;
    vt.updateCallbackDone.then(
      () => push({ t: T(), label: 'updateCallbackDone erfüllt', ok: true }),
      (e: unknown) => push({ t: T(), label: 'updateCallbackDone abgelehnt', ok: false, msg: errText(e) }),
    );
    vt.ready.then(
      () => {
        replied = true;
        push({ t: T(), label: 'ready erfüllt', ok: true });
        if (id !== runId.current) return;
        onReady(d, vt, settings, mode, before, card, res);
        setResult({ ...res, log: [...log] });
      },
      (e: unknown) => {
        replied = true;
        push({ t: T(), label: 'ready abgelehnt', ok: false, msg: errText(e) });
      },
    );
    vt.finished.then(
      () => {
        push({ t: T(), label: 'finished erfüllt', ok: true });
        finishRun(id, html, target, { activeAfter: activeText(d, null) });
      },
      (e: unknown) => {
        push({ t: T(), label: 'finished abgelehnt', ok: false, msg: errText(e) });
        finishRun(id, html, target, { activeAfter: activeText(d, null) });
      },
    );
    if (mode === 'skip') vt.skipTransition();

    // Keine Antwort (z.B. Tab im Hintergrund: der Browser rendert dann keine Frames)
    window.setTimeout(
      () => {
        if (!replied && id === runId.current) {
          res.noReply = true;
          setResult({ ...res, log: [...log] });
        }
      },
      4000 + (settings.asyncCb ? ASYNC_MS : 0),
    );
  };

  const reset = () => {
    runId.current++;
    try {
      vtRef.current?.skipTransition();
    } catch {
      /* schon fertig */
    }
    vtRef.current = null;
    runningRef.current = false;
    docRef.current?.documentElement.classList.remove('is-after');
    setFlipped(false);
    setRunning(false);
    setPaused(false);
    setResult(null);
    setAllowMotion(false);
    setS(START);
  };

  const backToStart = () => {
    if (runningRef.current) return;
    docRef.current?.documentElement.classList.remove('is-after');
    setFlipped(false);
    setResult(null);
  };

  const togglePause = () => {
    const d = docRef.current;
    if (!d || !runningRef.current) return;
    const anims = d.getAnimations().filter((a) => vtPseudo(a));
    if (paused) anims.forEach((a) => a.play());
    else anims.forEach((a) => a.pause());
    setPaused(!paused);
  };

  const motionBlocked = reduce && !allowMotion;
  const js = buildJs(s, lastMode);

  // ---------------------------------------------------------------- Ausgabe
  const computed: ComputedValue[] = [];
  if (support) computed.push({ label: 'Unterstützung in der Vorschau', value: support, hint: 'typeof document.startViewTransition und CSS.supports() im iframe' });
  if (result) {
    const readyOk = result.log.find((l) => l.label === 'ready erfüllt');
    const readyErr = result.log.find((l) => l.label === 'ready abgelehnt');
    const ucd = result.log.find((l) => l.label.startsWith('updateCallbackDone'));
    const fin = result.log.find((l) => l.label.startsWith('finished'));
    computed.push({
      label: 'Ergebnis',
      value: result.fallback && !readyOk && !readyErr ? 'Fallback' : readyErr ? `übersprungen: ${readyErr.msg ?? ''}` : readyOk ? 'Transition gestartet' : 'wartet …',
      hint: 'aus den Promises des ViewTransition-Objekts',
    });
    computed.push({
      label: 'Zeitpunkte (ms ab Aufruf)',
      value: `updateCallbackDone ${ucd ? Math.round(ucd.t) : '–'} · ready ${readyOk ? Math.round(readyOk.t) : readyErr ? '✕' : '–'} · finished ${fin ? Math.round(fin.t) : '–'}`,
      hint: 'performance.now() auf diesem Gerät, schwankt von Lauf zu Lauf',
    });
    if (result.anims.length > 0) {
      const pes = new Set(result.anims.map((a) => a.pe));
      computed.push({
        label: 'document.getAnimations()',
        value: `${result.anims.reduce((n, a) => n + a.count, 0)} Animationen auf ${pes.size} Pseudo-Elementen`,
        hint: 'beim Erfüllen von ready, gefiltert nach effect.pseudoElement',
      });
    }
    if (result.typeMatch !== null)
      computed.push({ label: ':active-view-transition-type(langsam)', value: result.typeMatch, hint: `während der Transition auf :root geprüft. vt.types: ${result.typesSet ?? '–'}` });
    if (result.activeVT !== null)
      computed.push({ label: 'document.activeViewTransition', value: `${result.activeVT} · danach: ${result.activeAfter ?? '–'}`, hint: 'während ready und nach finished' });
    if (result.done && result.domChanged !== null)
      computed.push({ label: 'DOM geändert?', value: result.domChanged ? 'ja' : 'nein', hint: 'Klasse is-after nach dem Lauf, auch wenn die Animation übersprungen wurde' });
  }

  const g = result?.geo ?? null;

  return (
    <Playground
      title="View Transitions messen"
      task={
        <>
          Vier Karten wechseln die Reihenfolge, oder Karte B klappt auf. Die Seite ruft dafür{' '}
          <code>document.startViewTransition()</code> auf dem Dokument der Vorschau auf. <strong>Messen</strong> hält alle
          Animationen sofort an, springt zu festen Zeitpunkten und liest die Werte der Gruppe von Karte B. Danach ist die
          Transition sofort fertig, du siehst keine Bewegung. <strong>Abspielen</strong> zeigt sie in echter Zeit.
        </>
      }
      controls={
        <>
          <Segmented<Scenario>
            label="Änderung"
            value={s.scenario}
            options={[
              { value: 'sort', label: 'Umsortieren' },
              { value: 'expand', label: 'B aufklappen' },
            ]}
            onChange={set('scenario')}
          />
          <Select<Names>
            label="view-transition-name"
            value={s.names}
            options={[
              { value: 'unique', label: 'eindeutig: karte-a bis karte-d' },
              { value: 'none', label: 'keine (nur root)' },
              { value: 'dup', label: 'doppelt: B und C heißen karte-b' },
              { value: 'match', label: 'match-element' },
            ]}
            onChange={set('names')}
          />
          <Toggle label="view-transition-class: karte" hint="Regeln zielen dann auf *.karte statt *" checked={s.useClass} onChange={set('useClass')} />
          <Slider label="animation-duration der Gruppe" value={s.duration} min={100} max={2000} step={50} unit=" ms" onChange={set('duration')} />
          <Select<Ease>
            label="animation-timing-function"
            value={s.ease}
            options={[
              { value: 'ease', label: 'ease (Standard)' },
              { value: 'linear', label: 'linear' },
              { value: 'ease-out', label: 'ease-out' },
              { value: 'overshoot', label: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
            ]}
            onChange={set('ease')}
          />
          <Segmented<TypeOpt>
            label="types"
            value={s.type}
            options={[
              { value: 'none', label: 'keiner' },
              { value: 'langsam', label: "['langsam']" },
            ]}
            onChange={set('type')}
          />
          <Toggle label={`Update-Callback wartet ${ASYNC_MS} ms`} hint="async: Die Seite bleibt so lange eingefroren" checked={s.asyncCb} onChange={set('asyncCb')} />
        </>
      }
      preview={
        <>
          <div className="vtp-actions">
            <button type="button" className="btn btn-primary vtp-btn" onClick={() => start('measure')} disabled={running}>
              Messen (angehalten)
            </button>
            {motionBlocked ? null : (
              <button type="button" className="btn btn-ghost vtp-btn" onClick={() => start('play')} disabled={running}>
                Abspielen
              </button>
            )}
            <button type="button" className="btn btn-ghost vtp-btn" onClick={togglePause} disabled={!running || lastMode !== 'play'} aria-pressed={paused}>
              {paused ? 'Weiter' : 'Pause'}
            </button>
            <button type="button" className="btn btn-ghost vtp-btn" onClick={() => start('skip')} disabled={running}>
              Mit skipTransition()
            </button>
            <button type="button" className="btn btn-ghost vtp-btn" onClick={backToStart} disabled={running || !flipped}>
              Ohne Transition zurück
            </button>
          </div>
          {motionBlocked && (
            <div className="vtp-reduce" role="note">
              <p>
                Dein System wünscht <strong>weniger Bewegung</strong> (<code>prefers-reduced-motion: reduce</code>). Deshalb gibt
                es hier nur „Messen“: Es hält die Animationen an und zeigt keine Bewegung. Mehr dazu in{' '}
                <Link href="/accessibility/bewegung/">Bewegung und Animation</Link>.
              </p>
              <button type="button" className="btn btn-ghost vtp-btn" onClick={() => setAllowMotion(true)}>
                Trotzdem abspielen erlauben
              </button>
            </div>
          )}
          <p className="vtp-status" aria-live="polite">
            Zustand: {flipped ? 'nach dem Update (Klasse is-after)' : 'Start'}
            {running ? ' · Transition läuft' : ''}
            {paused ? ' · angehalten' : ''}
          </p>
          <LivePreview title="Vorschau: vier Karten mit View Transition" html={HTML} css={css} minHeight={352} onRender={onRender} />
        </>
      }
      aside={<Panel result={result} geo={g} js={js} />}
      computed={computed}
      result={<Explain s={s} result={result} />}
      code={[{ lang: 'css', code: css }]}
      note={
        <>
          Die Werte misst dein Browser live. Geprüft in Chrome 153 (headless): <code>startViewTransition()</code> lässt sich
          von der Lern-Seite aus auf dem Dokument der Vorschau aufrufen, obwohl dort kein JavaScript läuft. Zeiten in ms
          gelten nur für dieses Gerät. Stabil sind die Werte bei festen Zeitpunkten (angehaltene Animationen). Die Spalte
          „berechnet“ rechnet die Seite selbst aus den Keyframes und der Timing Function (vereinfacht: nur Verschiebung, Breite,
          Höhe).
        </>
      }
      onReset={reset}
    />
  );
}

// ------------------------------------------------------------------ Messung bei ready

function vtPseudo(a: Animation): string | null {
  const eff = a.effect as KeyframeEffect | null;
  const pe = eff?.pseudoElement ?? null;
  return pe && pe.startsWith('::view-transition') ? pe : null;
}

function errText(e: unknown): string {
  if (e && typeof e === 'object' && 'name' in e) {
    const err = e as { name: string; message?: string };
    return `${err.name}${err.message ? `: ${err.message}` : ''}`;
  }
  return String(e);
}

function activeText(d: Document, vt: ViewTransition | null): string | null {
  if (!('activeViewTransition' in d)) return 'nicht unterstützt';
  const cur = (d as Document & { activeViewTransition: ViewTransition | null }).activeViewTransition;
  if (vt) return cur === vt ? '=== vt' : cur ? 'anderes Objekt' : 'null';
  return cur === null ? 'null' : 'gesetzt';
}

function onReady(d: Document, vt: ViewTransition, s: Settings, mode: Mode, before: Rect, card: Element, res: RunResult) {
  const html = d.documentElement;
  const w = d.defaultView;
  if (!w) return;
  const anims = d.getAnimations().filter((a) => vtPseudo(a));

  // Liste der Pseudo-Elemente mit ihren Animationen
  const rows = new Map<string, AnimRow>();
  for (const a of anims) {
    const eff = a.effect as KeyframeEffect;
    const pe = eff.pseudoElement ?? '';
    const name = 'animationName' in a ? String((a as CSSAnimation).animationName) : '(WAAPI)';
    const kf = eff.getKeyframes();
    const row = rows.get(pe) ?? { pe, count: 0, names: [], duration: Number(eff.getComputedTiming().duration), easing: String(kf[0]?.easing ?? eff.getTiming().easing), props: [] };
    row.count++;
    if (!row.names.includes(name)) row.names.push(name);
    row.props.push(...kfSummary(kf));
    rows.set(pe, row);
  }
  res.anims = [...rows.values()];

  // Typen und activeViewTransition
  try {
    res.typeMatch = String(html.matches(':active-view-transition-type(langsam)'));
  } catch {
    res.typeMatch = 'Selektor unbekannt';
  }
  const types = (vt as ViewTransition & { types?: Set<string> }).types;
  res.typesSet = types ? `[${[...types].map((t) => `'${t}'`).join(', ')}]` : 'nicht unterstützt';
  res.activeVT = activeText(d, vt);

  // Gruppe von Karte B finden: über den Namen oder (match-element) über die Geometrie
  const after = rectOf(card);
  let group: Animation | undefined;
  let byName = false;
  if (s.names === 'unique') {
    group = anims.find((a) => vtPseudo(a) === '::view-transition-group(karte-b)');
    byName = true;
  } else if (s.names === 'match') {
    group = anims.find((a) => {
      const pe = vtPseudo(a);
      if (!pe || !pe.startsWith('::view-transition-group(') || pe.endsWith('(root)')) return false;
      const kf = (a.effect as KeyframeEffect).getKeyframes();
      const t = translateOf(kf[0]?.transform as string | undefined);
      return !!t && Math.abs(t[0] - before.x) < 1 && Math.abs(t[1] - before.y) < 1;
    });
  }

  if (group) {
    const eff = group.effect as KeyframeEffect;
    const kf = eff.getKeyframes();
    const k0 = kf[0] as Record<string, unknown>;
    const k1 = kf[kf.length - 1] as Record<string, unknown>;
    const t0 = translateOf(k0.transform as string) ?? [0, 0];
    const t1 = translateOf(k1.transform as string) ?? [0, 0];
    const from = { tx: t0[0], ty: t0[1], w: parseFloat(String(k0.width)), h: parseFloat(String(k0.height)) };
    const to = { tx: t1[0], ty: t1[1], w: parseFloat(String(k1.width)), h: parseFloat(String(k1.height)) };
    const easing = String(k0.easing ?? 'linear');
    const dur = Number(eff.getComputedTiming().duration);
    const bez = bezierFor(easing);
    const name = pseudoName(eff.pseudoElement ?? '');
    const samples: Sample[] = [];
    let isolation: string | null = null;

    if (mode === 'measure') {
      anims.forEach((a) => a.pause());
      for (const frac of [0, 0.25, 0.5, 0.75, 1]) {
        anims.forEach((a) => {
          a.currentTime = frac * dur;
        });
        const prog = eff.getComputedTiming().progress;
        const p = bez && prog !== null && prog !== undefined ? bezierY(bez, prog) : (prog ?? 0);
        const ex = { tx: from.tx + (to.tx - from.tx) * p, ty: from.ty + (to.ty - from.ty) * p, w: from.w + (to.w - from.w) * p, h: from.h + (to.h - from.h) * p };
        let measured: string | null = null;
        let width: string | null = null;
        let height: string | null = null;
        let oldOp: string | null = null;
        let newOp: string | null = null;
        let diff: number | null = null;
        if (byName) {
          const cs = w.getComputedStyle(html, `::view-transition-group(${name})`);
          const mt = translateOf(cs.transform);
          measured = mt ? `translate(${r1(mt[0])}, ${r1(mt[1])})` : cs.transform;
          width = cs.width;
          height = cs.height;
          oldOp = w.getComputedStyle(html, `::view-transition-old(${name})`).opacity;
          newOp = w.getComputedStyle(html, `::view-transition-new(${name})`).opacity;
          if (mt) diff = Math.max(Math.abs(mt[0] - ex.tx), Math.abs(mt[1] - ex.ty), Math.abs(parseFloat(width) - ex.w), Math.abs(parseFloat(height) - ex.h));
          if (frac === 0.5) isolation = w.getComputedStyle(html, `::view-transition-image-pair(${name})`).isolation;
        }
        samples.push({
          frac,
          progress: prog ?? null,
          measured,
          expected: `translate(${r1(ex.tx)}, ${r1(ex.ty)})`,
          width,
          height,
          expW: px(ex.w),
          expH: px(ex.h),
          oldOp,
          newOp,
          diff,
        });
      }
      anims.forEach((a) => a.finish());
    }
    res.geo = { group: eff.pseudoElement ?? '', byName, before, after, from, to, easing, duration: dur, samples, isolation };
  } else if (mode === 'measure') {
    anims.forEach((a) => a.finish());
  }
}

// ------------------------------------------------------------------ Ausgabe-Bausteine

function Panel({ result, geo, js }: { result: RunResult | null; geo: Geo | null; js: string }) {
  const tracked = geo ? geo.group : '';
  const anims = result?.anims ?? [];
  const main = anims.filter((a) => a.pe.endsWith('(root)') || (tracked && pseudoName(a.pe) === pseudoName(tracked) && pseudoName(tracked) !== 'match-element') || a.pe === tracked);
  const rest = anims.length - main.length;
  // Größte Abweichung zwischen Box (getBoundingClientRect) und Keyframe. Gemessen in Chrome 153:
  // Die Position im Keyframe ist auf ganze Pixel gerundet (277.5 → 278), Breite und Höhe nicht.
  const delta = (k: Geo['from'], r: Rect) => Math.max(Math.abs(k.tx - r.x), Math.abs(k.ty - r.y), Math.abs(k.w - r.w), Math.abs(k.h - r.h));
  const dBefore = geo ? delta(geo.from, geo.before) : 99;
  const dAfter = geo ? delta(geo.to, geo.after) : 99;
  const maxDiff = geo ? Math.max(0, ...geo.samples.map((x) => x.diff ?? 0)) : 0;

  return (
    <div className="pg-diagram vtp-panel">
      <div>
        <h4>Promise-Protokoll</h4>
        {result ? (
          <ol className="vtp-log" aria-label="Zeitpunkte der Promises in Millisekunden">
            {result.log.map((l, i) => (
              <li key={i}>
                <span className="vtp-t">{Math.round(l.t)} ms</span> <span className={l.ok ? 'vtp-ok' : 'vtp-bad'}>{l.label}</span>
                {l.msg ? ` (${l.msg})` : ''}
              </li>
            ))}
            {result.fallback && <li>{result.fallback}</li>}
            {result.noReply && (
              <li className="vtp-bad">Nach 4 s keine Antwort. Läuft der Tab im Hintergrund? Ohne Frames startet keine Transition.</li>
            )}
          </ol>
        ) : (
          <p>Noch kein Lauf. Starte mit „Messen“.</p>
        )}
      </div>

      {anims.length > 0 && (
        <div className="vtp-table-wrap" tabIndex={0} role="region" aria-label="Pseudo-Elemente und ihre Animationen, waagerecht scrollbar">
          <table className="vtp-table">
            <caption>Pseudo-Elemente aus document.getAnimations()</caption>
            <thead>
              <tr>
                <th scope="col">effect.pseudoElement</th>
                <th scope="col">animationName</th>
                <th scope="col">Dauer</th>
                <th scope="col">Keyframes (erster → letzter)</th>
              </tr>
            </thead>
            <tbody>
              {main.map((a) => (
                <tr key={a.pe}>
                  <td>
                    <code>{a.pe}</code>
                    {a.count > a.names.length ? ` (${a.count} Animationen)` : ''}
                  </td>
                  <td>
                    {a.names.map((n) => (
                      <code key={n} style={{ display: 'block' }}>
                        {n}
                      </code>
                    ))}
                  </td>
                  <td className="vtp-num">
                    {Math.round(a.duration)} ms
                    <br />
                    {a.easing}
                  </td>
                  <td>
                    {[...new Set(a.props)].map((p) => (
                      <code key={p} style={{ display: 'block' }}>
                        {p}
                      </code>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rest > 0 && <p>Dazu {rest} weitere Pseudo-Elemente der anderen Karten, gleich aufgebaut.</p>}
          <p>
            <code>::view-transition-image-pair()</code> taucht nicht auf: Es hat im Standard-Stylesheet keine eigene Animation.
          </p>
        </div>
      )}

      {result && result.anims.length > 0 && !geo && (
        <p>
          Für Karte B gibt es keine eigene Gruppe. Ohne <code>view-transition-name</code> ist sie Teil des Schnappschusses von{' '}
          <code>root</code>: Alt und Neu blenden als ganze Seite über, B bewegt sich nicht.
        </p>
      )}

      {geo && (
        <>
          <div>
            <h4>Geometrie von Karte B: getBoundingClientRect() und Keyframes</h4>
            <p>
              Vorher (vor dem Aufruf): x {r1(geo.before.x)}, y {r1(geo.before.y)}, {r1(geo.before.w)} × {r1(geo.before.h)}. Erster
              Keyframe von <code>{geo.group}</code>: translate({r1(geo.from.tx)}, {r1(geo.from.ty)}), {r1(geo.from.w)} × {r1(geo.from.h)}.{' '}
              <Match d={dBefore} />
            </p>
            <p>
              Nachher (bei ready): x {r1(geo.after.x)}, y {r1(geo.after.y)}, {r1(geo.after.w)} × {r1(geo.after.h)}. Letzter Keyframe:
              translate({r1(geo.to.tx)}, {r1(geo.to.ty)}), {r1(geo.to.w)} × {r1(geo.to.h)}.{' '}
              <Match d={dAfter} />
            </p>
            {!geo.byName && (
              <p>
                Bei <code>match-element</code> heißt jede Gruppe für die Seite nur <code>match-element</code>. Die Seite hat die Gruppe von B
                über ihren ersten Keyframe gefunden. <code>getComputedStyle()</code> kann sie nicht gezielt ansprechen, deshalb gibt es hier nur
                die berechneten Werte.
              </p>
            )}
          </div>
          {geo.samples.length > 0 && (
            <div className="vtp-table-wrap" tabIndex={0} role="region" aria-label="Werte der Gruppe von Karte B zu festen Zeitpunkten, waagerecht scrollbar">
              <table className="vtp-table">
                <caption>
                  Angehalten bei festen Zeiten ({Math.round(geo.duration)} ms, {geo.easing})
                </caption>
                <thead>
                  <tr>
                    <th scope="col">currentTime</th>
                    <th scope="col">progress</th>
                    <th scope="col">transform gemessen</th>
                    <th scope="col">berechnet</th>
                    <th scope="col">width × height gemessen</th>
                    <th scope="col">berechnet</th>
                    <th scope="col">opacity alt / neu</th>
                  </tr>
                </thead>
                <tbody>
                  {geo.samples.map((x) => (
                    <tr key={x.frac}>
                      <td className="vtp-num">{Math.round(x.frac * geo.duration)} ms</td>
                      <td className="vtp-num">{x.progress === null ? '–' : r1(x.progress * 100) + ' %'}</td>
                      <td>
                        <code>{x.measured ?? '–'}</code>
                      </td>
                      <td>
                        <code>{x.expected}</code>
                      </td>
                      <td className="vtp-num">{x.width ? `${x.width} × ${x.height}` : '–'}</td>
                      <td className="vtp-num">
                        {x.expW} × {x.expH}
                      </td>
                      <td className="vtp-num">{x.oldOp !== null ? `${x.oldOp} / ${x.newOp}` : '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {geo.byName && (
                <p>
                  {maxDiff <= 0.5 ? (
                    <span className="vtp-ok">Messung und eigene Rechnung stimmen überein</span>
                  ) : (
                    <span className="vtp-bad">Abweichung bis {r1(maxDiff)} px zwischen Messung und eigener Rechnung</span>
                  )}
                  {geo.isolation ? (
                    <>
                      {' '}
                      · <code>::view-transition-image-pair(karte-b)</code> hat <code>isolation: {geo.isolation}</code>
                    </>
                  ) : null}
                </p>
              )}
            </div>
          )}
        </>
      )}
      <CodeView code={js} lang="text" label="JavaScript (fester Code der Seite)" />
    </div>
  );
}

function Match({ d }: { d: number }) {
  if (d < 0.01) return <span className="vtp-ok">stimmt überein</span>;
  if (d <= 1) return <span className="vtp-ok">stimmt bis auf {r1(d)} px überein (die Position im Keyframe ist gerundet)</span>;
  return <span className="vtp-bad">weicht um {r1(d)} px ab</span>;
}

function Explain({ s, result }: { s: Settings; result: RunResult | null }) {
  if (!result) {
    return (
      <p>
        Noch nichts gestartet. Mit eindeutigen Namen bekommt jede Karte eine eigene <code>::view-transition-group()</code>, die von der
        alten zur neuen Position gleitet.
      </p>
    );
  }
  const readyErr = result.log.find((l) => l.label === 'ready abgelehnt');
  if (result.fallback && !result.log.some((l) => l.label.startsWith('ready'))) return <p>{result.fallback}</p>;
  if (readyErr) {
    if (readyErr.msg?.startsWith('AbortError'))
      return (
        <p>
          <code>skipTransition()</code> hat die Animation abgebrochen, bevor sie begann. <code>ready</code> ist mit <code>AbortError</code>{' '}
          abgelehnt. Der Update-Callback lief trotzdem, <code>finished</code> ist erfüllt: Der DOM ist im neuen Zustand.
        </p>
      );
    if (readyErr.msg?.startsWith('InvalidStateError'))
      return (
        <p>
          Zwei Elemente heißen gleichzeitig <code>karte-b</code>. Laut Spezifikation scheitert dann das Erfassen, und der Browser überspringt
          die ganze Transition mit <code>InvalidStateError</code>. Auch die anderen Karten animieren nicht. Der Update-Callback lief
          trotzdem, der DOM ist geändert.
        </p>
      );
    return <p>Die Transition wurde übersprungen: {readyErr.msg}</p>;
  }
  const parts: string[] = [];
  if (s.names === 'none') parts.push('Ohne eigene Namen gibt es nur die Gruppe root: Die ganze Vorschau blendet über, die Karten springen.');
  if (s.names === 'match') parts.push('match-element gibt jeder Karte einen internen Namen. Sie gleiten wie mit eindeutigen Namen, nur ohne CSS-Namen pro Karte.');
  if (s.names === 'unique') parts.push('Jede Karte hat eine eigene Gruppe. Sie animiert transform, width und height von der alten zur neuen Box, alt und neu blenden dabei über.');
  if (s.useClass) parts.push('Die Dauer gilt nur für Gruppen mit der Klasse karte. root behält die Standarddauer von 250 ms.');
  if (s.type === 'langsam') parts.push(':active-view-transition-type(langsam) passt nur während dieser Transition. Deshalb verdoppelt sich die Dauer.');
  if (s.asyncCb) parts.push(`ready kommt erst nach dem async Callback (rund ${ASYNC_MS} ms). So lange zeigt der Browser den eingefrorenen alten Zustand.`);
  if (s.ease === 'overshoot') parts.push('Mit Überschwingen läuft die Gruppe kurz über die Zielposition hinaus. progress ist der Zeitanteil, die Timing Function macht daraus einen Wert über 100 % des Wegs.');
  return (
    <>
      {parts.map((p) => (
        <p key={p}>{p}</p>
      ))}
    </>
  );
}
