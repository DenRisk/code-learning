'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { MotionChart, PlayBar, RESTART_CSS, fmt, readShift, seekAnimation, timeGrid, useMeasuredCurve } from './motionDemo';
import '../../../../styles/demos/keyframes.css';

// Vier kleine Demos zur Lektion „Keyframe-Animationen“.
// Die Animation ist angehalten. Jede Linie ist aus der echten CSS-Animation in der Vorschau gemessen.

/* ---------- 1. Die Kurve gilt pro Abschnitt ---------- */

type DropEase = 'ease' | 'steps' | 'keyframe';

const DROP_OPTIONS = [
  { value: 'ease' as const, label: 'ease am Element' },
  { value: 'steps' as const, label: 'steps(4) am Element' },
  { value: 'keyframe' as const, label: 'eigene Kurve je Keyframe' },
];

const DROP_TEXT: Record<DropEase, ReactNode> = {
  ease: 'Der Ball bremst schon vor dem Boden ab. Dort endet nämlich ein Abschnitt.',
  steps: 'Jeder Abschnitt hat seine eigenen vier Stufen, zusammen sind es acht.',
  keyframe: 'Der Ball wird bis zum Boden schneller und beim Hochfedern langsamer. So wirkt es echt.',
};

const DROP_MS = 1000;
/** Fallhöhe in px */
const DROP_PX = 100;

function dropCss(kind: DropEase) {
  const own = (value: string) => (kind === 'keyframe' ? `\n    animation-timing-function: ${value};` : '');
  const element = kind === 'steps' ? 'steps(4)' : 'ease';
  return `@keyframes drop {
  0% {
    transform: translateY(0);${own('ease-in')}
  }
  70% {
    transform: translateY(${DROP_PX}px);${own('ease-out')}
  }
  100% {
    transform: translateY(${DROP_PX * 0.8}px);
  }
}

.box {
  animation: drop ${DROP_MS}ms ${element} both;
}`;
}

const DROP_VISUAL = `body{padding:8px 0 0}
.box{width:28px;height:28px;margin:0 auto;border-radius:50%;background:#c21366}
.floor{height:4px;margin-top:${DROP_PX}px;background:#5b4a63}
${RESTART_CSS}`;

export function KeyframesSectionDemo() {
  const [kind, setKind] = useState<DropEase>('ease');
  const [t, setT] = useState(600);
  const css = dropCss(kind);
  const seek = (doc: Document, at: number) => {
    const box = seekAnimation(doc, at);
    return box ? readShift(box).y / DROP_PX : null;
  };
  const jumps = kind === 'steps' ? [175, 350, 525, 700, 775, 850, 925, 1000] : [700];
  const { points, now, onRender } = useMeasuredCurve(seek, timeGrid(DROP_MS, jumps), t);

  return (
    <MiniPlayground
      title="Eine Kurve pro Abschnitt"
      task="Je steiler die Linie, desto schneller fällt der Ball."
      onReset={() => {
        setKind('ease');
        setT(600);
      }}
      controls={<Select label="animation-timing-function" value={kind} options={DROP_OPTIONS} onChange={setKind} />}
      result={DROP_TEXT[kind]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <div className="kfa-drop">
        <LivePreview
          title="Vorschau: fallender Ball"
          html={'<div class="box"></div><div class="floor"></div>'}
          css={`${DROP_VISUAL}\n${css}`}
          minHeight={150}
          onRender={onRender}
        />
        <MotionChart
          label={`Höhe des Balls über der Zeit. Bei 700 ms erreicht er den Boden, danach federt er ein Stück hoch.`}
          points={points}
          end={DROP_MS}
          now={{ t, y: now }}
          names={['oben', 'Boden']}
          down
          marks={[
            { t: 0, label: '0 %' },
            { t: 700, label: '70' },
            { t: 1000, label: '100 %' },
          ]}
          width={216}
          height={150}
        />
      </div>
      <PlayBar t={t} end={DROP_MS} onTime={setT} />
    </MiniPlayground>
  );
}

/* ---------- 2. Füllmodus ---------- */

type Fill = 'none' | 'backwards' | 'forwards' | 'both';
type Phase = 'vor' | 'lauf' | 'nach';

const FILL_DELAY = 600;
const FILL_MS = 1000;
const FILL_END = 2200;
const FROM_X = 100;
const TO_X = 200;

const FILL_TEXT: Record<Fill, ReactNode> = {
  none: 'Vor dem Start und nach dem Ende gilt der normale Stil. Die Box springt zweimal.',
  backwards: 'Die Box wartet schon beim ersten Keyframe. Nach dem Ende springt sie zurück.',
  forwards: 'Die Box springt beim Start. Nach dem Ende bleibt sie beim letzten Keyframe.',
  both: 'Die Box wartet beim ersten Keyframe und bleibt beim letzten. Nichts springt.',
};

const PHASE_NAMES: Record<Phase, string> = { vor: 'wartet (Verzögerung)', lauf: 'läuft', nach: 'ist vorbei' };

const TRACK_HTML = '<div class="track"><i class="home"></i><div class="box"></div></div>';
/** Nur zur Darstellung: gestrichelter Rahmen am normalen Platz. Steht nicht im gezeigten Code. */
const TRACK_CSS = `body{padding:10px 12px}
.track{position:relative;height:40px}
.home{position:absolute;left:0;top:0;width:40px;height:40px;box-sizing:border-box;border:2px dashed #8a7a93;border-radius:10px}
.box{position:relative;top:5px;left:5px;width:30px;height:30px;border-radius:7px;background:#c21366}
${RESTART_CSS}`;

export function KeyframesFillDemo() {
  const [fill, setFill] = useState<Fill>('none');
  const [t, setT] = useState(300);
  const css = `@keyframes slide {
  from { transform: translateX(${FROM_X}px); }
  to { transform: translateX(${TO_X}px); }
}

.box {
  animation: ${FILL_MS}ms ${FILL_DELAY}ms ${fill} slide;
}`;
  const seek = (doc: Document, at: number) => {
    const box = seekAnimation(doc, at);
    return box ? readShift(box).x / TO_X : null;
  };
  const end = FILL_DELAY + FILL_MS;
  const { points, now, onRender } = useMeasuredCurve(seek, timeGrid(FILL_END, [FILL_DELAY, end]), t);
  const phase: Phase = t < FILL_DELAY ? 'vor' : t < end ? 'lauf' : 'nach';

  return (
    <MiniPlayground
      title="Vorher und nachher"
      task="Der gestrichelte Rahmen ist der normale Platz. Wann steht die Box dort?"
      onReset={() => {
        setFill('none');
        setT(300);
      }}
      controls={
        <Segmented
          label="animation-fill-mode"
          value={fill}
          options={(['none', 'backwards', 'forwards', 'both'] as const).map((v) => ({ value: v, label: v }))}
          onChange={setFill}
        />
      }
      result={FILL_TEXT[fill]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Box mit verzögerter Animation" html={TRACK_HTML} css={`${TRACK_CSS}\n${css}`} minHeight={60} onRender={onRender} />
      <PlayBar t={t} end={FILL_END} onTime={setT} />
      <MotionChart
        label={`Platz der Box über der Zeit mit ${fill}. Bei ${fmt(t)} ms: Die Animation ${PHASE_NAMES[phase]}.`}
        points={points}
        end={FILL_END}
        now={{ t, y: now }}
        names={['normal', 'to']}
        zones={[
          { from: 0, to: FILL_DELAY, label: 'wartet' },
          { from: FILL_DELAY, to: end, label: 'läuft', plain: true },
          { from: end, to: FILL_END, label: 'vorbei' },
        ]}
        height={124}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Wiederholen und umdrehen ---------- */

type Count = '1' | '1.5' | '2' | '3';
type Direction = 'normal' | 'reverse' | 'alternate';

const RUN_MS = 800;
const RUN_X = 180;

export function KeyframesRepeatDemo() {
  const [count, setCount] = useState<Count>('2');
  const [dir, setDir] = useState<Direction>('alternate');
  const runs = Number(count);
  const end = RUN_MS * runs;
  const [time, setTime] = useState(end);
  const t = Math.min(time, end);
  const css = `@keyframes slide {
  to { transform: translateX(${RUN_X}px); }
}

.box {
  animation: ${RUN_MS}ms linear ${count} ${dir} forwards slide;
}`;
  const seek = (doc: Document, at: number) => {
    const box = seekAnimation(doc, at);
    return box ? readShift(box).x / RUN_X : null;
  };
  const bounds = Array.from({ length: Math.ceil(runs) }, (_, i) => Math.min(end, RUN_MS * (i + 1)));
  const { points, now, onRender } = useMeasuredCurve(seek, timeGrid(end, bounds), t);
  const last = points[points.length - 1]?.y;
  const place = last === undefined ? '…' : last < 0.02 ? 'am Start' : last > 0.98 ? 'am Ziel' : 'auf halbem Weg';

  return (
    <MiniPlayground
      title="Wo endet die Animation?"
      task={
        <>
          <code>forwards</code> hält den letzten Wert fest. Wo steht die Box dann?
        </>
      }
      onReset={() => {
        setCount('2');
        setDir('alternate');
        setTime(RUN_MS * 2);
      }}
      controls={
        <>
          <Segmented
            label="Durchläufe"
            value={count}
            options={(['1', '1.5', '2', '3'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => {
              setCount(v);
              setTime(RUN_MS * Number(v));
            }}
          />
          <Segmented
            label="animation-direction"
            value={dir}
            options={(['normal', 'reverse', 'alternate'] as const).map((v) => ({ value: v, label: v }))}
            onChange={(v) => {
              setDir(v);
              setTime(end);
            }}
          />
        </>
      }
      result={
        <>
          Die Box bleibt <strong>{place}</strong> stehen.
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Box mit wiederholter Animation" html={TRACK_HTML} css={`${TRACK_CSS}\n${css}`} minHeight={60} onRender={onRender} />
      <PlayBar t={t} end={end} onTime={setTime} />
      <MotionChart
        label={`Platz der Box über der Zeit: ${count} Durchläufe, Richtung ${dir}. Am Ende steht sie ${place}.`}
        points={points}
        end={end}
        now={{ t, y: now }}
        names={['Start', 'Ziel']}
        marks={bounds.map((b, i) => ({ t: b, label: `Ende ${i + 1}` }))}
        height={116}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Vorrang in der Kaskade ---------- */

export function KeyframesCascadeDemo() {
  const [inline, setInline] = useState(false);
  const [rule, setRule] = useState(false);
  const [inKeyframe, setInKeyframe] = useState(false);
  const [opacity, setOpacity] = useState<string | null>(null);

  const css = `@keyframes fade-out {
  to { opacity: 0${inKeyframe ? ' !important' : ''}; }
}

.box {
  opacity: 1${rule ? ' !important' : ''};
  animation: 1s forwards fade-out;
}`;
  const visual = `body{padding:12px}
.place{border:2px dashed #8a7a93;border-radius:10px}
.box{padding:8px 12px;border-radius:8px;background:#fbe3ee;color:#1e1226;font-weight:700;text-align:center}
${RESTART_CSS}`;
  const html = `<div class="place"><div class="box"${inline ? ' style="opacity: 1"' : ''}>Gespeichert</div></div>`;

  // Die Animation ist schon fertig: ans Ende setzen und den Wert lesen
  const onRender = useCallback((doc: Document) => {
    const box = seekAnimation(doc, 1000);
    if (box) setOpacity(doc.defaultView?.getComputedStyle(box).opacity ?? null);
  }, []);

  let result: ReactNode = 'Die Animation ist fertig. forwards hält die Meldung bei opacity: 0.';
  if (inKeyframe)
    result = (
      <>
        Der Browser ignoriert die Zeile mit <code>!important</code> im Keyframe. Die Meldung blendet gar nicht erst aus.
      </>
    );
  else if (rule)
    result = (
      <>
        <code>!important</code> in einer normalen Regel schlägt die Animation. Die Meldung ist da.
      </>
    );
  else if (inline) result = 'Der Inline-Style verliert gegen die Animation. Die Meldung bleibt weg.';

  return (
    <MiniPlayground
      title="Was schlägt die Animation?"
      task="Die Meldung ist mit forwards ausgeblendet. Der Rahmen zeigt ihren Platz."
      onReset={() => {
        setInline(false);
        setRule(false);
        setInKeyframe(false);
      }}
      controls={
        <>
          <Toggle label="Inline-Style: opacity: 1" checked={inline} onChange={setInline} />
          <Toggle label="Regel: opacity: 1 !important" checked={rule} onChange={setRule} />
          <Toggle label="Im Keyframe: opacity: 0 !important" checked={inKeyframe} onChange={setInKeyframe} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={`<div class="box"${inline ? ' style="opacity: 1"' : ''}>\n  Gespeichert\n</div>`} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Platz der Meldung" html={html} css={`${visual}\n${css}`} minHeight={68} onRender={onRender} />
      <Facts items={[{ label: 'opacity nach dem Ende (gemessen)', value: opacity ?? '…' }]} />
    </MiniPlayground>
  );
}
