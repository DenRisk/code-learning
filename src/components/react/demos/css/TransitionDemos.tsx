'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { MotionChart, PlayBar, RESTART_CSS, fmt, pct, readShift, seekTransition, timeGrid, useMeasuredCurve, usePlayhead, useReducedMotion } from './motionDemo';
import '../../../../styles/demos/transition.css';

// Vier kleine Demos zur Lektion „Transitions und Timing Functions“.
// Jede Kurve ist aus der echten CSS-Transition in der Vorschau gemessen, nicht nachgerechnet.

const DIST = 180;
const DURATION = 1000;

const TRACK_HTML = '<div class="track"><i class="goal"></i><div class="box"></div></div>';
/** Nur zur Darstellung: Zielrahmen und Grundform. Steht nicht im gezeigten Code. */
const TRACK_CSS = `body{padding:10px 12px}
.track{position:relative;height:40px}
.goal{position:absolute;left:${DIST}px;top:0;width:40px;height:40px;box-sizing:border-box;border:2px dashed #8a7a93;border-radius:10px}
.box{position:relative;width:40px;height:40px;border-radius:10px;background:#c21366}
${RESTART_CSS}`;

const moveCss = (easing: string) => `.box {
  transition: transform ${DURATION}ms
    ${easing};
}

.is-on .box {
  transform: translateX(${DIST}px);
}`;

/** Fortschritt auf dem Weg: 0 = Start, 1 = Ziel */
const readWay = (box: Element | null) => (box ? readShift(box).x / DIST : null);

const TIME_MARKS = [
  { t: 0, label: '0 ms' },
  { t: 500, label: '500' },
  { t: 1000, label: '1000 ms' },
];

/** Vorschau, Abspielen und Grafik für eine Kurve */
function CurveStage({ easing, name, jumps, range, t, onTime }: { easing: string; name: string; jumps?: number[]; range?: [number, number]; t: number; onTime: (t: number) => void }) {
  const css = moveCss(easing);
  const seek = (doc: Document, at: number) => readWay(seekTransition(doc, at));
  const { points, now, onRender } = useMeasuredCurve(seek, timeGrid(DURATION, jumps), t);
  return (
    <>
      <LivePreview title="Vorschau: Box auf dem Weg zum Ziel" html={TRACK_HTML} css={`${TRACK_CSS}\n${css}`} minHeight={60} onRender={onRender} />
      <PlayBar t={t} end={DURATION} onTime={onTime} />
      <MotionChart
        label={`Verlauf mit ${name}. Nach ${fmt(t)} ms hat die Box ${now === null ? '…' : pct(now)} des Wegs geschafft.`}
        points={points}
        end={DURATION}
        now={{ t, y: now, label: now === null ? undefined : pct(now) }}
        names={['Start', 'Ziel']}
        range={range}
        marks={TIME_MARKS}
      />
    </>
  );
}

/* ---------- 1. Kurven vergleichen ---------- */

type CurveId = 'linear' | 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'over' | 'back';

const CURVES: Record<CurveId, { label: string; css: string; text: ReactNode }> = {
  ease: { label: 'ease (Standard)', css: 'ease', text: 'Schneller Anfang, langes Ausrollen. Zur Halbzeit sind schon 80 % geschafft.' },
  linear: { label: 'linear', css: 'linear', text: 'Gleichmäßiges Tempo. Die Kurve ist eine Gerade.' },
  'ease-in': { label: 'ease-in', css: 'ease-in', text: 'Langsamer Anfang, abruptes Ende. Zur Halbzeit fehlt noch der größte Teil.' },
  'ease-out': { label: 'ease-out', css: 'ease-out', text: 'Schneller Anfang, sanftes Ende.' },
  'ease-in-out': { label: 'ease-in-out', css: 'ease-in-out', text: 'Langsam am Anfang und am Ende, schnell in der Mitte.' },
  over: {
    label: 'Überschwingen (y1 = 1.56)',
    css: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    text: 'y1 liegt über 1. Die Box schießt über das Ziel hinaus und kommt zurück.',
  },
  back: {
    label: 'Ausholen (y1 = -0.6)',
    css: 'cubic-bezier(0.36, -0.6, 0.6, 1)',
    text: 'y1 liegt unter 0. Die Box holt erst nach hinten aus.',
  },
};

export function TransitionCurveDemo() {
  const [curve, setCurve] = useState<CurveId>('ease');
  const [t, setT] = useState(500);
  const c = CURVES[curve];
  return (
    <MiniPlayground
      title="Gleiche Dauer, andere Kurve"
      task="Wie weit ist die Box nach der halben Zeit? Vergleiche ease mit ease-in."
      onReset={() => {
        setCurve('ease');
        setT(500);
      }}
      controls={
        <Select
          label="Kurve"
          value={curve}
          options={(Object.keys(CURVES) as CurveId[]).map((v) => ({ value: v, label: CURVES[v].label }))}
          onChange={setCurve}
        />
      }
      result={c.text}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={moveCss(c.css)} /> }]}
    >
      <CurveStage easing={c.css} name={c.css} range={[-0.16, 1.16]} t={t} onTime={setT} />
    </MiniPlayground>
  );
}

/* ---------- 2. steps() ---------- */

type Jump = 'start' | 'end' | 'none' | 'both';

const JUMP_TEXT: Record<Jump, ReactNode> = {
  start: '4 Sprünge. Der erste kommt sofort, den Start siehst du nicht.',
  end: '4 Sprünge. Der letzte kommt erst ganz am Ende.',
  none: '3 Sprünge. Die Box steht am Start und am Ziel je ein ganzes Intervall lang.',
  both: '5 Sprünge. Der erste kommt sofort, der letzte ganz am Ende.',
};

export function TransitionStepsDemo() {
  const [jump, setJump] = useState<Jump>('end');
  const [t, setT] = useState(0);
  const easing = `steps(4, jump-${jump})`;
  return (
    <MiniPlayground
      title="Wo springt steps(4)?"
      task="Achte auf Anfang und Ende: Wie lange steht die Box dort?"
      onReset={() => {
        setJump('end');
        setT(0);
      }}
      controls={
        <Segmented
          label="steps(4, jump-…)"
          value={jump}
          options={(['start', 'end', 'none', 'both'] as const).map((v) => ({ value: v, label: v }))}
          onChange={setJump}
        />
      }
      result={JUMP_TEXT[jump]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={moveCss(easing)} /> }]}
    >
      <CurveStage easing={easing} name={easing} jumps={[250, 500, 750, 1000]} t={t} onTime={setT} />
    </MiniPlayground>
  );
}

/* ---------- 3. Umkehren mitten im Lauf ---------- */

type BackCurve = 'linear' | 'ease-in' | 'ease-out';

/** Hinweg bis `turn`, dann Klasse weg: Der Browser legt selbst die Transition für den Rückweg an. */
function seekReverse(doc: Document, turn: number, t: number): { box: HTMLElement; back: number } | null {
  const box = seekTransition(doc, Math.min(t, turn));
  if (!box) return null;
  if (t <= turn) return { box, back: 0 };
  void readShift(box);
  doc.documentElement.classList.remove('is-on');
  void readShift(box);
  const anim = box.getAnimations()[0];
  if (!anim) return { box, back: 0 };
  anim.pause();
  anim.currentTime = t - turn;
  return { box, back: Number(anim.effect?.getTiming().duration ?? 0) };
}

export function TransitionReverseDemo() {
  const [curve, setCurve] = useState<BackCurve>('ease-in');
  const [turn, setTurn] = useState(500);
  const [m, setM] = useState<{ way: number; back: number } | null>(null);
  // Zeit seit dem Start. null = Ruhelage am Umkehrpunkt
  const [t, setT] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const css = moveCss(curve);
  const axis = 2000;

  const seek = (doc: Document, at: number) => {
    const r = seekReverse(doc, turn, at);
    return r ? readWay(r.box) : null;
  };
  const { points, now, onRender } = useMeasuredCurve(seek, timeGrid(axis, [turn, turn + (m?.back ?? 0)]), t ?? turn, `${turn}|${m?.back}`);
  const measureBack = useCallback(
    (doc: Document) => {
      const way = readWay(seekTransition(doc, turn));
      const back = seekReverse(doc, turn, turn + 1)?.back;
      if (way !== null && back !== undefined) setM({ way, back });
      onRender(doc);
    },
    [turn, onRender],
  );
  const total = turn + (m?.back ?? 0);
  const { play, stop } = usePlayhead(total, setT);

  return (
    <MiniPlayground
      title="Rückweg: wie lange?"
      task="Der Hinweg dauert 1000 ms. Wie wirkt die Kurve auf den Rückweg?"
      onReset={() => {
        stop();
        setCurve('ease-in');
        setTurn(500);
        setT(null);
      }}
      controls={
        <>
          <Segmented
            label="Kurve"
            value={curve}
            options={(['linear', 'ease-in', 'ease-out'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => {
              stop();
              setT(null);
              setCurve(v);
            }}
          />
          <Slider
            label="Umkehr nach"
            value={turn}
            min={100}
            max={900}
            step={100}
            unit=" ms"
            onChange={(v) => {
              stop();
              setT(null);
              setTurn(v);
            }}
          />
        </>
      }
      result={
        m ? (
          <>
            Geschafft sind {pct(m.way)} des Wegs. Der Rückweg dauert deshalb <strong>{fmt(m.back)} ms</strong>.
          </>
        ) : (
          'Wird gemessen, sobald die Vorschau geladen ist.'
        )
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'So wird gemessen',
          content: (
            <p>
              Die Demo hält die Transition nach {fmt(turn)} ms an und nimmt die Klasse <code>is-on</code> weg. Der Browser legt dann selbst die
              Transition für den Rückweg an. Ihre Dauer steht in <code>getAnimations()[0].effect.getTiming().duration</code>.
            </p>
          ),
        },
      ]}
    >
      {/* Der Schlüssel im CSS-Kommentar lässt die Vorschau auch dann neu messen, wenn sich nur der Umkehrpunkt ändert */}
      <LivePreview
        title="Vorschau: Box kehrt auf dem Weg zum Ziel um"
        html={TRACK_HTML}
        css={`${TRACK_CSS}\n${css}\n/* Umkehr ${turn} */`}
        minHeight={60}
        onRender={measureBack}
      />
      {reduce ? (
        <p className="mot-note">Dein Gerät wünscht weniger Bewegung. Die Grafik zeigt Hinweg und Rückweg.</p>
      ) : (
        <button type="button" className="btn btn-primary tr-go" onClick={play}>
          Hin und zurück abspielen
        </button>
      )}
      <MotionChart
        label={`Weg der Box über der Zeit: Umkehr nach ${turn} ms, wieder am Start nach ${fmt(total)} ms.`}
        points={points}
        end={axis}
        now={{ t: t ?? turn, y: now }}
        names={['Start', 'Ziel']}
        marks={[
          { t: turn, label: 'Umkehr' },
          { t: axis, label: '2000 ms' },
        ]}
        height={124}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Events ---------- */

type EventCase = 'plain' | 'delay' | 'border' | 'zero';

const EVENT_CASES: Record<EventCase, { value: string; prop: 'background-color' | 'border-color'; text: ReactNode }> = {
  plain: {
    value: 'background-color 1500ms',
    prop: 'background-color',
    text: 'Ohne Verzögerung kommen transitionrun und transitionstart direkt nacheinander.',
  },
  delay: {
    value: 'background-color 1500ms 800ms',
    prop: 'background-color',
    text: 'transitionrun kommt sofort. transitionstart kommt erst nach der Verzögerung.',
  },
  border: {
    value: 'border-color 1500ms',
    prop: 'border-color',
    text: (
      <>
        <code>border-color</code> steht für vier Eigenschaften, eine pro Seite. Jedes Event kommt viermal.
      </>
    ),
  },
  zero: {
    value: 'background-color 0s',
    prop: 'background-color',
    text: 'Ohne Dauer gibt es keine Transition, also auch kein Event. Code, der darauf wartet, hängt.',
  },
};

const EVENT_TYPES = ['transitionrun', 'transitionstart', 'transitionend', 'transitioncancel'] as const;
const EVENT_HTML = '<div class="box">Meldung</div>';
const EVENT_VISUAL = `body{padding:10px 12px}
.box{padding:6px 0;border:6px solid #c21366;border-radius:10px;background:#fbe3ee;font-weight:700;text-align:center}
${RESTART_CSS}`;

interface LogRow {
  type: string;
  count: number;
  t: number;
}

export function TransitionEventsDemo() {
  const [kind, setKind] = useState<EventCase>('plain');
  const [rows, setRows] = useState<LogRow[]>([]);
  const [clicked, setClicked] = useState(false);
  const [on, setOn] = useState(false);
  const docRef = useRef<Document | null>(null);
  const listened = useRef(new WeakSet<Document>());
  const t0 = useRef(0);
  // Nach dem Aufräumen kommt noch ein transitioncancel für die alte Transition. Es gehört nicht ins neue Protokoll.
  const muted = useRef(true);
  const c = EVENT_CASES[kind];
  const css = `.box {
  transition: ${c.value};
}

.is-on .box {
  ${c.prop}: ${c.prop === 'border-color' ? '#1d5fb8' : '#bcd6f5'};
}`;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    if (listened.current.has(doc)) return;
    listened.current.add(doc);
    // Transition-Events steigen auf. Die Lern-Seite hört am Dokument der Vorschau mit.
    for (const type of EVENT_TYPES) {
      doc.addEventListener(type, () => {
        if (muted.current) return;
        const t = performance.now() - t0.current;
        setRows((old) => {
          // Gleiche Events zur selben Zeit werden zu einer Zeile, z.B. für die vier Seiten von border-color
          const same = old.find((r) => r.type === type && t - r.t < 60);
          if (same) return old.map((r) => (r === same ? { ...r, count: r.count + 1 } : r));
          return [...old, { type, count: 1, t }];
        });
      });
    }
  }, []);

  /** Ohne Transition zurück an den Start. Das Protokoll wird leer. */
  const clear = () => {
    muted.current = true;
    const root = docRef.current?.documentElement;
    const box = docRef.current?.querySelector('.box');
    t0.current = performance.now();
    if (root && box) {
      root.classList.add('pg-still');
      root.classList.remove('is-on');
      void readShift(box);
      root.classList.remove('pg-still');
    }
    setOn(false);
    setClicked(false);
    setRows([]);
  };

  const toggle = () => {
    const doc = docRef.current;
    const box = doc?.querySelector('.box');
    if (!doc || !box) return;
    muted.current = false;
    // Läuft gerade nichts, beginnt ein neues Protokoll
    if (box.getAnimations().length === 0) {
      setRows([]);
      t0.current = performance.now();
    }
    doc.documentElement.classList.toggle('is-on', !on);
    setOn(!on);
    setClicked(true);
  };

  const cancelled = rows.some((r) => r.type === 'transitioncancel');
  const shown = rows.slice(-6);

  return (
    <MiniPlayground
      title="Welche Events kommen?"
      task="Drück den Knopf einmal und warte ab. Drück danach zweimal kurz nacheinander."
      onReset={() => {
        clear();
        setKind('plain');
      }}
      controls={
        <Select
          label="transition"
          value={kind}
          options={(Object.keys(EVENT_CASES) as EventCase[]).map((v) => ({ value: v, label: EVENT_CASES[v].value }))}
          onChange={(v) => {
            clear();
            setKind(v);
          }}
        />
      }
      result={cancelled ? 'Mitten im Lauf umgekehrt: Für die alte Transition kommt transitioncancel statt transitionend.' : c.text}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Meldung, die ihre Farbe wechselt" html={EVENT_HTML} css={`${EVENT_VISUAL}\n${css}`} minHeight={68} onRender={onRender} />
      <button type="button" className="btn btn-primary tr-go" onClick={toggle}>
        {on ? 'Farbe zurück' : 'Farbe wechseln'}
      </button>
      <ol className="tr-log" aria-label="Protokoll der Events">
        {shown.length === 0 && <li className="tr-log-empty">{clicked ? 'Bisher kein Event.' : 'Noch kein Event. Drück den Knopf.'}</li>}
        {shown.map((r, i) => (
          <li key={i}>
            <span className="tr-log-t">{fmt(r.t)} ms</span>
            <code>{r.type}</code>
            {r.count > 1 && <strong>{r.count} ×</strong>}
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}
