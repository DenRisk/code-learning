'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { useSystemReducedMotion } from '@/components/react/demos/bewegung/useReducedMotion';
import '../../../../styles/demos/anim-perf.css';

// Zwei kleine Demos zur Lektion „Performante Animationen“.

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

const LOOK = `body { padding: 10px 16px; }
small { display: block; margin-bottom: 4px; font: 13px/1.4 ui-monospace, monospace; color: #5b4a63; }
.row { display: flex; gap: 8px; }
.row + small { margin-top: 8px; }
.box, .sibling { flex: none; box-sizing: border-box; width: 64px; height: 38px; display: grid; place-items: center; border-radius: 10px; font: 600 14px/1.2 system-ui, sans-serif; }
.box { background: #6d28d9; color: #fff; }
.sibling { width: 74px; background: #fde7c8; color: #1e1226; border: 2px dashed #b45309; }
`;

/* ---------- 1. Bild oder Layout ---------- */

type Prop = 'translate' | 'left' | 'margin' | 'width' | 'scale';

interface PropInfo {
  label: string;
  /** Regeln, die schon vorher gelten */
  base?: string;
  transition: string;
  moved: string;
  /** Schritte pro Frame nach dem Modell der Lektion, nicht gemessen */
  steps: string;
  text: ReactNode;
}

const ALL_STEPS = 'Style, Layout, Paint, Composite';

const PROPS: Record<Prop, PropInfo> = {
  translate: {
    label: 'transform: translateX(90px)',
    transition: 'transform',
    moved: 'transform: translateX(90px);',
    steps: 'Style, Composite',
    text: 'Nur das gemalte Bild wandert. Es liegt jetzt über dem Nachbarn.',
  },
  left: {
    label: 'left: 90px',
    base: 'position: relative;\n  left: 0;',
    transition: 'left',
    moved: 'left: 90px;',
    steps: ALL_STEPS,
    text: 'Die Layout-Box wandert mit. Ihr alter Platz bleibt reserviert, deshalb rückt der Nachbar nicht.',
  },
  margin: {
    label: 'margin-left: 90px',
    base: 'margin-left: 0;',
    transition: 'margin-left',
    moved: 'margin-left: 90px;',
    steps: ALL_STEPS,
    text: 'Die Box braucht mehr Platz im Fluss. Der Nachbar rückt in jedem Frame mit.',
  },
  width: {
    label: 'width: 154px',
    transition: 'width',
    moved: 'width: 154px;',
    steps: ALL_STEPS,
    text: 'Die Layout-Box wird breiter, und der Nachbar rückt weiter. Die Schrift bleibt unverzerrt.',
  },
  scale: {
    label: 'transform: scaleX(2.4)',
    base: 'transform-origin: left;',
    transition: 'transform',
    moved: 'transform: scaleX(2.4);',
    steps: 'Style, Composite',
    text: 'Nur das Bild wird breiter, samt Schrift. Im Layout ist die Box schmal wie vorher.',
  },
};

const PROP_OPTIONS = (Object.keys(PROPS) as Prop[]).map((value) => ({ value, label: PROPS[value].label }));

interface Shift {
  sibling: number;
  layout: string | null;
  rect: string | null;
}

/** Unterschied zwischen der unteren Reihe und der unveränderten Reihe darüber */
function compare(doc: Document): Shift | null {
  const [ref, box] = Array.from(doc.querySelectorAll<HTMLElement>('.box'));
  const [refSib, sib] = Array.from(doc.querySelectorAll<HTMLElement>('.sibling'));
  if (!ref || !box || !refSib || !sib) return null;
  const a = ref.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const say = (name: string, d: number) => (Math.abs(d) > 0.5 ? `${name} +${fmt(d)} px` : null);
  return {
    sibling: sib.getBoundingClientRect().left - refSib.getBoundingClientRect().left,
    layout: say('offsetLeft', box.offsetLeft - ref.offsetLeft) ?? say('offsetWidth', box.offsetWidth - ref.offsetWidth),
    rect: say('links', b.left - a.left) ?? say('Breite', b.width - a.width),
  };
}

export function AnimLayoutDemo() {
  const [prop, setProp] = useState<Prop>('translate');
  const [moved, setMoved] = useState(false);
  const [m, setM] = useState<Shift | null>(null);
  const listened = useRef(new WeakSet<Document>());
  const info = PROPS[prop];

  const css = `${info.base ? `.box {\n  ${info.base}\n}\n` : ''}.box.moved {
  ${info.moved}
}

@media (prefers-reduced-motion: no-preference) {
  .box {
    transition: ${info.transition} 0.6s;
  }
}`;

  const onRender = useCallback((doc: Document) => {
    if (!listened.current.has(doc)) {
      listened.current.add(doc);
      // Am Ende der Transition noch einmal messen
      doc.addEventListener('transitionend', () => setM(compare(doc)));
    }
    // Klasse von außen setzen: Ein Austausch des HTML würde die Transition verhindern
    setM(compare(doc));
  }, []);

  return (
    <MiniPlayground
      title="Rückt der Nachbar mit?"
      task="Schalte jede Änderung ein und vergleiche beide Reihen."
      onReset={() => {
        setProp('translate');
        setMoved(false);
      }}
      controls={
        <>
          <Select label="Eigenschaft" value={prop} options={PROP_OPTIONS} onChange={setProp} />
          <Toggle label="Änderung einschalten" checked={moved} onChange={setMoved} />
        </>
      }
      result={moved ? info.text : 'Beide Reihen sind noch gleich.'}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'Schritte pro Frame',
          content: (
            <p>
              Beim Animieren laufen in jedem Frame: <strong>{info.steps}</strong>. Das folgt aus dem Modell oben und ist nicht gemessen.
            </p>
          ),
        },
      ]}
    >
      <MovedPreview css={`${LOOK}${css}`} moved={moved} onRender={onRender} />
      <Facts
        items={[
          { label: 'Nachbar', value: m ? (Math.abs(m.sibling) > 0.5 ? `rückt ${fmt(m.sibling)} px` : 'bleibt stehen') : '…' },
          { label: 'Layout-Box', value: m ? (m.layout ?? 'unverändert') : '…' },
          { label: 'Gemaltes Rechteck', value: m ? (m.rect ?? 'unverändert') : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

const ROWS_HTML = `<small>vorher</small>
<div class="row"><div class="box">Box</div><div class="sibling">Nachbar</div></div>
<small>nachher</small>
<div class="row"><div class="box" id="ziel">Box</div><div class="sibling">Nachbar</div></div>`;

/** Setzt nur die Klasse um, statt das HTML zu ersetzen. Sonst gäbe es keine Transition. */
function MovedPreview({ css, moved, onRender }: { css: string; moved: boolean; onRender: (doc: Document) => void }) {
  const docRef = useRef<Document | null>(null);
  const movedRef = useRef(moved);
  movedRef.current = moved;

  const sync = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      doc.getElementById('ziel')?.classList.toggle('moved', movedRef.current);
      onRender(doc);
    },
    [onRender],
  );
  useEffect(() => {
    if (docRef.current) sync(docRef.current);
  }, [moved, sync]);

  return <LivePreview title="Vorschau: zwei Reihen mit Box und Nachbar" html={ROWS_HTML} css={css} minHeight={148} onRender={sync} />;
}

/* ---------- 2. Hauptthread belasten ---------- */

type Pair = 'move' | 'shadow';

const RUN_MS = 2000;
const LOAD_MS = 100;
const SHADOW = '0 8px 16px rgba(30, 18, 38, 0.7)';

const PAIR_ROWS: Record<Pair, [string, string]> = {
  move: ['transform', 'left'],
  shadow: ['opacity auf ::after', 'box-shadow'],
};

const PAIR_CSS: Record<Pair, string> = {
  move: `.two { position: relative; }

@media (prefers-reduced-motion: no-preference) {
  .run .one { animation: a 1s linear 2 alternate; }
  .run .two { animation: b 1s linear 2 alternate; }
}
@keyframes a { to { transform: translateX(150px); } }
@keyframes b { to { left: 150px; } }`,
  shadow: `.one { position: relative; }
.one::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: ${SHADOW};
  opacity: 0;
}
.run .one::after { animation: a 1s linear 2 alternate; }
.run .two { animation: b 1s linear 2 alternate; }

@keyframes a { to { opacity: 1; } }
@keyframes b { to { box-shadow: ${SHADOW}; } }`,
};

interface FrameStats {
  fps: number;
  longest: number;
  load: boolean;
}

export function AnimMainThreadDemo() {
  const [pair, setPair] = useState<Pair>('move');
  const [busy, setBusy] = useState(false);
  const [runId, setRunId] = useState(0);
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState<FrameStats | null>(null);
  const reduce = useSystemReducedMotion();
  // Bewegung bleibt bei „Bewegung reduzieren“ aus. Der Schatten bewegt nichts und darf laufen.
  const blocked = pair === 'move' && reduce === true;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let start = 0;
    let last = 0;
    let count = 0;
    let longest = 0;
    const finish = (now: number) => {
      cancelAnimationFrame(raf);
      window.clearTimeout(guard);
      if (count > 0) setStats({ fps: (count / (now - start)) * 1000, longest, load: busy });
      setRunning(false);
    };
    // Im Hintergrund pausiert requestAnimationFrame. Dann spätestens nach 4 s aufhören.
    const guard = window.setTimeout(() => finish(performance.now()), RUN_MS + 2000);
    const tick = (now: number) => {
      if (!start) start = now;
      else {
        count++;
        longest = Math.max(longest, now - last);
      }
      last = now;
      if (now - start >= RUN_MS) {
        finish(now);
        return;
      }
      if (busy) {
        // Absichtliche Last: blockiert den Hauptthread, den sich diese Seite und die Vorschau teilen
        const t = performance.now();
        while (performance.now() - t < LOAD_MS) {
          /* absichtlich leer */
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(guard);
    };
  }, [running, runId, busy]);

  const change = (fn: () => void) => {
    setRunning(false);
    setStats(null);
    fn();
  };
  const play = () => {
    if (running || blocked) return;
    setStats(null);
    setRunId((n) => n + 1);
    setRunning(true);
  };

  const [one, two] = PAIR_ROWS[pair];
  const html = `<div class="stage${running ? ' run' : ''}" data-run="${runId}">
  <small>${one}</small>
  <div class="row"><div class="box one">Box</div></div>
  <small>${two}</small>
  <div class="row"><div class="box two">Box</div></div>
</div>`;

  return (
    <MiniPlayground
      title="Was ruckelt unter Last?"
      task="Spiel es ohne und mit Last ab: Was springt?"
      onReset={() =>
        change(() => {
          setPair('move');
          setBusy(false);
        })
      }
      controls={
        <>
          <Segmented
            label="Vergleich"
            value={pair}
            options={[
              { value: 'move', label: 'Verschieben' },
              { value: 'shadow', label: 'Schatten' },
            ]}
            onChange={(v) => change(() => setPair(v))}
          />
          <Toggle label={`Last: ${LOAD_MS} ms pro Frame`} checked={busy} onChange={(v) => change(() => setBusy(v))} />
          <button type="button" className="btn btn-primary ap-btn" onClick={play} aria-disabled={running || blocked}>
            {running ? 'Läuft …' : 'Abspielen (2 s)'}
          </button>
        </>
      }
      result={
        blocked ? (
          'Dein System wünscht weniger Bewegung. Nimm den Vergleich „Schatten“.'
        ) : running ? (
          'Schau auf beide Boxen.'
        ) : !stats ? (
          'Noch nicht abgespielt.'
        ) : stats.load ? (
          'Unten wartet die Box auf den Hauptthread und springt. Oben läuft sie in Chrome weiter.'
        ) : (
          'Ohne Last siehst du kaum einen Unterschied. Schalte jetzt die Last ein.'
        )
      }
      details={[{ label: 'CSS', content: <MiniCode lang="css" code={PAIR_CSS[pair]} /> }]}
    >
      <LivePreview title="Vorschau: zwei animierte Boxen" html={html} css={`${LOOK}${PAIR_CSS[pair]}`} minHeight={148} />
      <Facts
        items={[
          { label: 'Frames/s im Hauptthread', value: stats ? fmt(stats.fps) : '–' },
          { label: 'Längster Abstand', value: stats ? `${fmt(stats.longest)} ms` : '–' },
        ]}
      />
    </MiniPlayground>
  );
}
