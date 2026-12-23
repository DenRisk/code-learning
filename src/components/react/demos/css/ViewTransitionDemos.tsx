'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { useSystemReducedMotion } from '@/components/react/demos/bewegung/useReducedMotion';
import '../../../../styles/demos/view-transitions.css';

// Drei kleine Demos zur Lektion „View Transitions“. In der Vorschau läuft kein JavaScript.
// Die Lern-Seite ruft document.startViewTransition() auf dem Dokument der Vorschau auf.

/* ---------- Gemeinsames ---------- */

const LOOK = `.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.card { display: grid; place-items: center; height: 44px; border-radius: 10px; font: 700 20px/1 system-ui, sans-serif; color: #fff; }
.c1 { background: #c21366; }
.c2 { background: #5b2a86; }
.c3 { background: #0f6e6e; }
.c4 { background: #a8380b; }
`;

/** Bei „Bewegung reduzieren“ gleitet nichts. Alt und Neu blenden nur über. */
const REDUCED = `@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*) {
    animation-name: none;
  }
}`;

function errorName(e: unknown): string {
  return typeof e === 'object' && e !== null && 'name' in e ? String((e as { name: unknown }).name) : String(e);
}

/** Alle Animationen auf Pseudo-Elementen der laufenden Transition */
function vtAnimations(doc: Document): Animation[] {
  return doc.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'));
}

type Settled = { ok: boolean; ms: number; error?: string };

interface Run {
  updated?: Settled;
  ready?: Settled;
  finished?: Settled;
  /** Anzahl der Gruppen, gezählt an den neuen Bildern, sobald ready erfüllt ist */
  groups: number;
  dom: boolean;
  noApi?: boolean;
}

interface RunOptions {
  /** Wartezeit im Update-Callback */
  delay?: number;
  skip?: boolean;
}

/** Ein neues Bild hat mehrere Animationen (Einblenden, Mischen). Gezählt wird deshalb nur eine Sorte davon. */
function countGroups(doc: Document): number {
  const names = vtAnimations(doc)
    .filter((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition-new('))
    .map((a) => (a as CSSAnimation).animationName);
  return names.filter((n) => n === names[0]).length;
}

/** Schaltet .is-after um, eingepackt in eine View Transition, und hält fest, wie die drei Promises ausgehen */
function useTransitionRun(docRef: RefObject<Document | null>) {
  const [run, setRun] = useState<Run | null>(null);
  const [running, setRunning] = useState(false);
  const current = useRef<ViewTransition | null>(null);
  const id = useRef(0);

  const stop = useCallback(() => {
    id.current++;
    current.current?.skipTransition();
    current.current = null;
    setRunning(false);
    setRun(null);
  }, []);

  useEffect(
    () => () => {
      id.current++;
      current.current?.skipTransition();
      current.current = null;
    },
    [],
  );

  const start = ({ delay = 0, skip = false }: RunOptions = {}) => {
    const doc = docRef.current;
    if (!doc || current.current) return;
    const mine = ++id.current;
    const root = doc.documentElement;
    const target = !root.classList.contains('is-after');
    const t0 = performance.now();
    const state: Run = { groups: 0, dom: false };
    const put = (patch: Partial<Run>) => {
      Object.assign(state, patch, { dom: root.classList.contains('is-after') === target });
      if (mine === id.current) setRun({ ...state });
    };
    const update = async () => {
      if (delay) await new Promise((r) => window.setTimeout(r, delay));
      // Nach dem Zurücksetzen nichts mehr ändern
      if (mine === id.current) root.classList.toggle('is-after', target);
    };
    if (typeof doc.startViewTransition !== 'function') {
      void update().then(() => put({ noApi: true }));
      return;
    }
    setRun(null);
    setRunning(true);
    const vt = doc.startViewTransition(update);
    current.current = vt;
    const ok = (): Settled => ({ ok: true, ms: performance.now() - t0 });
    const bad = (e: unknown): Settled => ({ ok: false, ms: performance.now() - t0, error: errorName(e) });
    vt.updateCallbackDone.then(
      () => put({ updated: ok() }),
      (e: unknown) => put({ updated: bad(e) }),
    );
    vt.ready.then(
      () => put({ ready: ok(), groups: countGroups(doc) }),
      (e: unknown) => put({ ready: bad(e) }),
    );
    const end = (finished: Settled) => {
      put({ finished });
      if (mine !== id.current) return;
      current.current = null;
      setRunning(false);
    };
    vt.finished.then(
      () => end(ok()),
      (e: unknown) => end(bad(e)),
    );
    if (skip) vt.skipTransition();
  };

  return { run, running, start, stop };
}

const NO_API = 'Dein Browser kennt startViewTransition() nicht. Die Änderung passiert deshalb ohne Animation.';

function RunButton({ children, running, onClick }: { children: ReactNode; running: boolean; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-primary vtp-btn" onClick={onClick} aria-disabled={running}>
      {children}
    </button>
  );
}

/* ---------- 1. Einen Übergang anhalten ---------- */

const SCRUB_MS = 1000;

const SCRUB_CSS = `/* neuer Zustand: B klappt auf */
.is-after .c2 {
  order: -1;
  grid-column: 1 / -1;
  height: 96px;
}

.c1 { view-transition-name: karte-a; }
.c2 { view-transition-name: karte-b; }
.c3 { view-transition-name: karte-c; }

::view-transition-group(*) {
  animation-duration: ${SCRUB_MS}ms;
}`;

const SCRUB_HTML = `<div class="stage"><div class="grid">
  <div class="card c1">A</div>
  <div class="card c2">B</div>
  <div class="card c3">C</div>
</div></div>`;

const SCRUB_JS = `const vt = document.startViewTransition(openB);
await vt.ready;

const anims = document.getAnimations();
for (const a of anims) {
  a.pause();
  // Wert des Reglers
  a.currentTime = time;
}`;

interface Snapshot {
  move: string;
  size: string;
  oldOpacity: string;
  newOpacity: string;
}

export function ViewTransitionScrubDemo() {
  const [time, setTime] = useState(0);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [noApi, setNoApi] = useState(false);
  const docRef = useRef<Document | null>(null);
  const vtRef = useRef<ViewTransition | null>(null);
  const ready = useRef(false);
  const timeRef = useRef(0);

  /** Angehaltene Animationen auf den Zeitpunkt des Reglers stellen und die Werte ablesen */
  const apply = useCallback(() => {
    const doc = docRef.current;
    const win = doc?.defaultView;
    if (!doc || !win || !ready.current) return;
    for (const a of vtAnimations(doc)) a.currentTime = (timeRef.current / 100) * SCRUB_MS;
    const style = (part: string) => win.getComputedStyle(doc.documentElement, `::view-transition-${part}(karte-b)`);
    const group = style('group');
    const m = /^matrix\(([^)]+)\)$/.exec(group.transform)?.[1].split(',').map(Number);
    const px = (v: string) => Math.round(parseFloat(v));
    const share = (v: string) => `${Math.round(parseFloat(v) * 100)} %`;
    setSnap({
      move: m ? `${Math.round(m[4])}, ${Math.round(m[5])} px` : '–',
      size: `${px(group.width)} × ${px(group.height)} px`,
      oldOpacity: share(style('old').opacity),
      newOpacity: share(style('new').opacity),
    });
  }, []);

  const show = (v: number) => {
    setTime(v);
    timeRef.current = v;
    const doc = docRef.current;
    if (!doc) return;
    const root = doc.documentElement;
    if (typeof doc.startViewTransition !== 'function') {
      root.classList.toggle('is-after', v >= 50);
      setNoApi(true);
      return;
    }
    if (vtRef.current) {
      apply();
      return;
    }
    // Erste Bewegung des Reglers, oder der Browser hat die alte Transition beendet (z.B. Fenstergröße geändert)
    root.classList.remove('is-after');
    const vt = doc.startViewTransition(() => {
      root.classList.add('is-after');
    });
    vtRef.current = vt;
    ready.current = false;
    vt.updateCallbackDone.catch(() => {});
    vt.ready.then(
      () => {
        if (vtRef.current !== vt) return;
        for (const a of vtAnimations(doc)) a.pause();
        ready.current = true;
        apply();
      },
      () => {},
    );
    const gone = () => {
      if (vtRef.current !== vt) return;
      vtRef.current = null;
      ready.current = false;
    };
    vt.finished.then(gone, gone);
  };

  const stop = useCallback(() => {
    const vt = vtRef.current;
    vtRef.current = null;
    ready.current = false;
    vt?.skipTransition();
    // Erst nach dem Update-Callback aufräumen, sonst setzt er die Klasse danach wieder
    const doc = docRef.current;
    const clean = () => {
      if (!vtRef.current) doc?.documentElement.classList.remove('is-after');
    };
    if (vt) vt.updateCallbackDone.then(clean, clean);
    else clean();
  }, []);
  useEffect(() => stop, [stop]);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
  }, []);

  return (
    <MiniPlayground
      title="Den Übergang anhalten"
      task="Zieh den Regler langsam nach rechts. Karte B klappt auf, und du bestimmst das Tempo."
      onReset={() => {
        stop();
        setTime(0);
        timeRef.current = 0;
        setSnap(null);
      }}
      controls={<Slider label="Zeitpunkt" value={time} min={0} max={100} step={5} unit=" %" onChange={show} />}
      result={
        noApi
          ? NO_API
          : !snap
            ? 'Noch läuft keine Transition. Du siehst die echte Seite.'
            : time === 0
              ? 'Die Gruppe liegt genau auf der alten Box. Zu sehen ist nur das alte Bild.'
              : time === 100
                ? 'Die Gruppe hat die neue Box erreicht. Zu sehen ist nur das neue Bild.'
                : 'Die Gruppe wandert und wächst. Darin blendet das alte Bild aus und das neue ein.'
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={SCRUB_CSS} /> },
        { label: 'JavaScript', content: <MiniCode lang="text" code={SCRUB_JS} label="So hält die Demo den Übergang an" /> },
      ]}
    >
      <LivePreview
        title="Vorschau: drei Karten, Karte B klappt auf"
        html={SCRUB_HTML}
        css={`body { padding: 12px; }\n.stage { height: 148px; }\n${LOOK}${SCRUB_CSS}`}
        minHeight={172}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Gruppe B, Position', value: snap?.move ?? '–' },
          { label: 'Gruppe B, Größe', value: snap?.size ?? '–' },
          { label: 'Deckkraft alt / neu', value: snap ? `${snap.oldOpacity} / ${snap.newOpacity}` : '–' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Namen ---------- */

type Names = 'none' | 'same' | 'match';

const NAME_OPTIONS: { value: Names; label: string }[] = [
  { value: 'none', label: 'keiner' },
  { value: 'same', label: 'card (alle gleich)' },
  { value: 'match', label: 'match-element' },
];

const CARDS_HTML = `<div class="grid">
  <div class="card c1">A</div>
  <div class="card c2">B</div>
  <div class="card c3">C</div>
  <div class="card c4">D</div>
</div>`;

const SORT_CSS = `/* neuer Zustand: umgekehrte Reihenfolge */
.is-after .c1 { order: 4; }
.is-after .c2 { order: 3; }
.is-after .c3 { order: 2; }
.is-after .c4 { order: 1; }`;

export function ViewTransitionNamesDemo() {
  const [names, setNames] = useState<Names>('none');
  const docRef = useRef<Document | null>(null);
  const { run, running, start, stop } = useTransitionRun(docRef);
  const reduce = useSystemReducedMotion();
  const css = `${SORT_CSS}
${
  names === 'none'
    ? ''
    : `
.card {
  view-transition-name: ${names === 'same' ? 'card' : 'match-element'};
}
`
}
::view-transition-group(*) {
  animation-duration: 900ms;
}

${REDUCED}`;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
  }, []);

  let result: ReactNode;
  if (run?.noApi) result = NO_API;
  else if (!run?.ready) result = 'Noch nicht gestartet.';
  else if (!run.ready.ok) {
    result =
      run.ready.error === 'InvalidStateError'
        ? 'Der Name ist doppelt. Der Browser überspringt die ganze Transition. Umsortiert ist trotzdem.'
        : `Die Transition ist ausgefallen (${run.ready.error}). Umsortiert ist trotzdem.`;
  } else if (run.groups <= 1) result = 'Es gibt nur ein Bild von der ganzen Vorschau. Alt und Neu blenden über, keine Karte bewegt sich.';
  else if (reduce) result = 'Jede Karte hat ein eigenes Bild. Dein System wünscht weniger Bewegung, deshalb blenden die Karten nur über.';
  else result = 'Jede Karte hat ein eigenes Bild und gleitet an ihren neuen Platz.';

  return (
    <MiniPlayground
      title="Wer gleitet einzeln?"
      task="Sortier die Karten mit jedem der drei Namen um."
      onReset={() => {
        stop();
        docRef.current?.documentElement.classList.remove('is-after');
        setNames('none');
      }}
      controls={
        <>
          <Select
            label="view-transition-name"
            value={names}
            options={NAME_OPTIONS}
            onChange={(v) => {
              stop();
              setNames(v);
            }}
          />
          <RunButton running={running} onClick={() => start()}>
            Umsortieren
          </RunButton>
        </>
      }
      result={result}
      details={[{ label: 'CSS', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: vier Karten" html={CARDS_HTML} css={`${LOOK}${css}`} minHeight={128} onRender={onRender} />
      <Facts
        items={[
          {
            label: 'Animation startet',
            value: run?.ready ? (run.ready.ok ? 'ja' : `nein (${run.ready.error})`) : '–',
            tone: run?.ready ? (run.ready.ok ? 'good' : 'bad') : undefined,
          },
          { label: 'Gruppen, mit root', value: run?.ready ? run.groups : '–' },
          { label: 'DOM geändert', value: run?.updated || run?.noApi ? (run.dom ? 'ja' : 'nein') : '–' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Die drei Promises ---------- */

type Case = 'normal' | 'wait' | 'skip';

const WAIT_MS = 400;

const CASES: { value: Case; label: string }[] = [
  { value: 'normal', label: 'alles läuft durch' },
  { value: 'wait', label: `Callback wartet ${WAIT_MS} ms` },
  { value: 'skip', label: 'skipTransition() sofort danach' },
];

const CASE_RESULT: Record<Case, string> = {
  normal: 'Erst ist der DOM geändert, dann startet die Animation. finished kommt, wenn sie vorbei ist.',
  wait: 'ready kommt erst nach dem Callback. So lange zeigt der Browser das eingefrorene alte Bild.',
  skip: 'ready lehnt ab, weil die Animation ausfällt. Der DOM ist trotzdem geändert, und finished erfüllt sich.',
};

const CASE_JS: Record<Case, string> = {
  normal: `const vt =
  document.startViewTransition(sort);`,
  wait: `const vt =
  document.startViewTransition(async () => {
    await wait(${WAIT_MS});
    sort();
  });`,
  skip: `const vt =
  document.startViewTransition(sort);
vt.ready.catch(() => {});
vt.skipTransition();`,
};

const PROMISE_CSS = `.grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.card { view-transition-name: match-element; }
::view-transition-group(*) { animation-duration: 600ms; }`;

const settledText = (s: Settled | undefined, waiting: boolean) =>
  s ? (s.ok ? `erfüllt nach ${Math.round(s.ms)} ms` : `abgelehnt (${s.error})`) : waiting ? 'wartet …' : '–';
const settledTone = (s: Settled | undefined) => (s ? (s.ok ? ('good' as const) : ('bad' as const)) : undefined);

export function ViewTransitionPromisesDemo() {
  const [which, setWhich] = useState<Case>('normal');
  const docRef = useRef<Document | null>(null);
  const { run, running, start, stop } = useTransitionRun(docRef);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
  }, []);

  return (
    <MiniPlayground
      title="Wann meldet sich welches Promise?"
      task="Starte alle drei Fälle und vergleiche die Zeiten."
      onReset={() => {
        stop();
        docRef.current?.documentElement.classList.remove('is-after');
        setWhich('normal');
      }}
      controls={
        <>
          <Select
            label="Fall"
            value={which}
            options={CASES}
            onChange={(v) => {
              stop();
              setWhich(v);
            }}
          />
          <RunButton running={running} onClick={() => start({ delay: which === 'wait' ? WAIT_MS : 0, skip: which === 'skip' })}>
            Starten
          </RunButton>
        </>
      }
      result={run?.noApi ? NO_API : run?.finished ? CASE_RESULT[which] : running ? 'Die Transition läuft.' : 'Noch nicht gestartet.'}
      details={[{ label: 'JavaScript', content: <MiniCode lang="text" code={CASE_JS[which]} label="Aufruf in diesem Fall" /> }]}
    >
      <LivePreview
        title="Vorschau: vier Karten in einer Reihe"
        html={CARDS_HTML}
        css={`${LOOK}${SORT_CSS}\n${PROMISE_CSS}\n${REDUCED}`}
        minHeight={76}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'updateCallbackDone', value: settledText(run?.updated, running), tone: settledTone(run?.updated) },
          { label: 'ready', value: settledText(run?.ready, running), tone: settledTone(run?.ready) },
          { label: 'finished', value: settledText(run?.finished, running), tone: settledTone(run?.finished) },
        ]}
      />
    </MiniPlayground>
  );
}
