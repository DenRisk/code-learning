'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/scroll-driven.css';

// Vier kleine Demos zur Lektion „Scroll-driven Animations“.
// Du scrollst in der Vorschau. Diese Seite liest danach Position, Timeline und Fortschritt aus dem iframe.

/* ---------- Messen ---------- */

interface Reading {
  /** Scroll-Position und größte Scroll-Position der Box */
  pos: number;
  max: number;
  /** getComputedTiming().progress, null = kein Effekt */
  progress: number | null;
  duration: string;
  /** Berechneter Wert von animation-timeline */
  timelineCss: string;
  /** Name des Timeline-Objekts, null = keine Timeline */
  timelineKind: string | null;
  /** Karte: Abstand zum Anfang des Inhalts, Höhe. Dazu die Höhe der Box. */
  card: { top: number; height: number; port: number } | null;
}

const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

function unitText(v: unknown): string {
  if (typeof v === 'object' && v !== null && 'value' in v && 'unit' in v) {
    const u = v as { value: number; unit: string };
    return `${fmt(u.value, 1)} ${u.unit === 'percent' ? '%' : u.unit}`;
  }
  return typeof v === 'number' ? `${fmt(v)} ms` : '–';
}

function read(doc: Document, selector: string): Reading | null {
  const sc = doc.querySelector<HTMLElement>('.box');
  const el = doc.querySelector<HTMLElement>(selector);
  const win = doc.defaultView;
  if (!sc || !el || !win) return null;
  const anim = el.getAnimations()[0];
  const timing = anim?.effect?.getComputedTiming();
  const card = doc.querySelector<HTMLElement>('.card');
  return {
    pos: sc.scrollTop,
    max: sc.scrollHeight - sc.clientHeight,
    progress: typeof timing?.progress === 'number' ? timing.progress : null,
    duration: unitText(timing?.duration),
    timelineCss: win.getComputedStyle(el).getPropertyValue('animation-timeline') || '–',
    timelineKind: anim?.timeline?.constructor.name ?? null,
    // offsetTop zählt translate nicht mit, genau wie die View-Timeline
    card: card ? { top: card.offsetTop, height: card.offsetHeight, port: sc.clientHeight } : null,
  };
}

/** Scroll-Timelines werden nur beim Zeichnen eines Frames neu berechnet. Deshalb zwei Frames abwarten. */
function afterFrames(fn: () => void) {
  let done = false;
  const once = () => {
    if (done) return;
    done = true;
    window.clearTimeout(timer);
    fn();
  };
  const timer = window.setTimeout(once, 700);
  requestAnimationFrame(() => requestAnimationFrame(once));
}

function useReading(selector: string) {
  const [reading, setReading] = useState<Reading | null>(null);
  const docRef = useRef<Document | null>(null);
  const alive = useRef(false);
  const pending = useRef(false);
  const again = useRef(false);
  const listened = useRef(new WeakSet<Document>());

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const readSoon = useCallback(() => {
    if (pending.current) {
      again.current = true;
      return;
    }
    pending.current = true;
    const run = () =>
      afterFrames(() => {
        if (again.current && alive.current) {
          again.current = false;
          if (docRef.current) setReading(read(docRef.current, selector));
          run();
          return;
        }
        pending.current = false;
        if (alive.current && docRef.current) setReading(read(docRef.current, selector));
      });
    run();
  }, [selector]);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!listened.current.has(doc)) {
        listened.current.add(doc);
        // scroll steigt nicht auf. In der Capture-Phase kommt das Event trotzdem am Dokument vorbei.
        doc.addEventListener('scroll', readSoon, { capture: true, passive: true });
      }
      readSoon();
    },
    [readSoon],
  );

  /** Vorschau an den Anfang scrollen (für „Zurücksetzen“) */
  const toTop = useCallback(() => {
    docRef.current?.querySelector('.box')?.scrollTo(0, 0);
  }, []);

  return { reading, onRender, toTop };
}

const NO_SUPPORT = (
  <>
    Dein Browser kennt <code>animation-timeline</code> nicht. Die Vorschau reagiert deshalb nicht auf das Scrollen.
  </>
);

function useSupported(): boolean {
  const [ok, setOk] = useState(true);
  useEffect(() => setOk(CSS.supports('animation-timeline: scroll()')), []);
  return ok;
}

const percent = (r: Reading | null) => (r ? (r.progress === null ? 'keiner (null)' : `${fmt(r.progress * 100)} %`) : '…');
const position = (r: Reading | null) => (r ? `${fmt(r.pos)} von ${fmt(r.max)} px` : '…');

/* ---------- Vorschau ---------- */

// Nur Aussehen. Steht nicht im gezeigten Code.
const LOOK = `body { padding: 10px; }
.box { position: relative; box-sizing: border-box; height: 144px; overflow: auto; border: 2px solid #5b4a63; border-radius: 10px; }
.box:focus-visible { outline: 3px solid #c21366; outline-offset: 2px; }
.bar { position: sticky; top: 0; z-index: 1; height: 8px; background: #c21366; transform-origin: left; }
p, .card { box-sizing: border-box; height: 60px; margin: 10px; padding: 8px 10px; border-radius: 8px; font-size: 14px; }
p { background: #f3eef6; color: #5b4a63; }
.card { border: 2px solid #a8380b; background: #fde7c8; color: #1e1226; font-weight: 600; }
`;

const GROW = `@keyframes grow {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}`;

const paras = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `  <p>Absatz ${from + i}</p>`).join('\n');

const BAR_HTML = `<div class="box" tabindex="0" role="region" aria-label="Scroll-Box">
  <div class="bar"></div>
${paras(1, 7)}
</div>`;

const CARD_HTML = `<div class="box" tabindex="0" role="region" aria-label="Scroll-Box">
${paras(1, 3)}
  <div class="card">Karte</div>
${paras(4, 8)}
</div>`;

const SCOPE_HTML = `<div class="reader">
  <div class="bar"></div>
  <div class="box" tabindex="0" role="region" aria-label="Scroll-Box">
${paras(1, 3)}
    <div class="card">Karte</div>
${paras(4, 8)}
  </div>
</div>`;

/* ---------- 1. scroll() und die Achse ---------- */

type Axis = 'block' | 'inline';

export function ScrollProgressDemo() {
  const [axis, setAxis] = useState<Axis>('block');
  const { reading: r, onRender, toTop } = useReading('.bar');
  const supported = useSupported();
  const css = `.bar {
  transform: scaleX(0);
  animation: grow linear both;
  animation-timeline: scroll(${axis});
}

${GROW}`;

  return (
    <MiniPlayground
      title="Die Leiste folgt dem Scrollen"
      task="Scroll in der Box. Wechsle dann die Achse und scroll noch einmal."
      onReset={() => {
        setAxis('block');
        toTop();
      }}
      controls={
        <Segmented
          label="Achse in scroll()"
          value={axis}
          options={[
            { value: 'block', label: 'block' },
            { value: 'inline', label: 'inline' },
          ]}
          onChange={setAxis}
        />
      }
      result={
        !supported
          ? NO_SUPPORT
          : axis === 'block'
            ? 'Der Fortschritt ist die Scroll-Position geteilt durch den ganzen Scrollweg.'
            : 'Waagerecht gibt es nichts zu scrollen. Die Timeline ist inaktiv, und die Leiste bleibt leer.'
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={BAR_HTML} /> },
      ]}
    >
      <LivePreview title="Vorschau: Scroll-Box mit Fortschrittsleiste" html={BAR_HTML} css={`${LOOK}${css}`} minHeight={164} onRender={onRender} />
      <Facts
        items={[
          { label: 'Scroll-Position', value: position(r) },
          { label: 'Fortschritt der Animation', value: percent(r) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. animation-range ---------- */

type RangeName = 'cover' | 'entry' | 'contain' | 'exit';
type RangeId = RangeName | 'reveal';

const RANGES: { value: RangeId; label: string }[] = [
  { value: 'cover', label: 'cover' },
  { value: 'entry', label: 'entry' },
  { value: 'contain', label: 'contain' },
  { value: 'exit', label: 'exit' },
  { value: 'reveal', label: 'entry 25% cover 50%' },
];

/** Grenzen eines Bereichs als Scroll-Position in px. Selbst gerechnet aus Lage und Größe der Karte. */
function rangeOf(id: RangeId, c: NonNullable<Reading['card']>): [number, number] {
  const cover: [number, number] = [c.top - c.port, c.top + c.height];
  // Zwei Kanten: Oberkante der Karte oben, Unterkante der Karte unten. Bei einer großen Karte dreht sich die Reihenfolge um.
  const a = Math.min(c.top, c.top + c.height - c.port);
  const b = Math.max(c.top, c.top + c.height - c.port);
  switch (id) {
    case 'cover':
      return cover;
    case 'entry':
      return [cover[0], a];
    case 'contain':
      return [a, b];
    case 'exit':
      return [b, cover[1]];
    case 'reveal':
      return [cover[0] + (a - cover[0]) * 0.25, (cover[0] + cover[1]) / 2];
  }
}

function rangeMeaning(id: RangeId, big: boolean): string {
  switch (id) {
    case 'cover':
      return 'Von der ersten sichtbaren Kante bis zur letzten: der ganze Weg der Karte.';
    case 'entry':
      return big ? 'Die Karte kommt herein, bis sie die Box ganz ausfüllt.' : 'Die Karte kommt herein, bis sie ganz zu sehen ist.';
    case 'contain':
      return big ? 'Die Karte ist größer als die Box und füllt sie ganz aus.' : 'Die Karte ist ganz zu sehen.';
    case 'exit':
      return 'Die Karte verlässt die Box, bis nichts mehr von ihr zu sehen ist.';
    case 'reveal':
      return 'Start nach einem Viertel von entry, Ende in der Mitte von cover.';
  }
}

export function ScrollRangeDemo() {
  const [range, setRange] = useState<RangeId>('cover');
  const [big, setBig] = useState(false);
  const { reading: r, onRender, toTop } = useReading('.card');
  const supported = useSupported();
  const css = `.card {${big ? '\n  height: 230px;' : ''}
  animation: fade linear both;
  animation-timeline: view();
  animation-range: ${RANGES.find((x) => x.value === range)?.label};
}

/* Bewegung nur, wenn erwünscht */
@media (prefers-reduced-motion: no-preference) {
  .card {
    animation-name: fade, slide;
  }
}

@keyframes fade {
  from { opacity: 0.2; }
}
@keyframes slide {
  from { translate: 0 24px; }
}`;

  const span = r?.card ? rangeOf(range, r.card) : null;
  const pct = (x: number) => (r && r.max > 0 ? Math.min(100, Math.max(0, (x / r.max) * 100)) : 0);

  return (
    <MiniPlayground
      title="Wo läuft die Animation?"
      task="Wähl einen Bereich und scroll langsam. Wann ändert sich die Karte?"
      onReset={() => {
        setRange('cover');
        setBig(false);
        toTop();
      }}
      controls={
        <>
          <Select label="animation-range" value={range} options={RANGES} onChange={setRange} />
          <Toggle label="Karte höher als die Box" checked={big} onChange={setBig} />
        </>
      }
      result={supported ? rangeMeaning(range, big) : NO_SUPPORT}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Scroll-Position', value: position(r) },
                  { label: 'Karte ab', value: r?.card ? `${fmt(r.card.top)} px` : '…' },
                  { label: 'Höhe der Karte', value: r?.card ? `${fmt(r.card.height)} px` : '…' },
                  { label: 'Höhe des Scrollports', value: r?.card ? `${fmt(r.card.port)} px` : '…' },
                ]}
              />
              <p>Den Bereich rechnet die Demo aus diesen Maßen aus. Der Fortschritt kommt vom Browser.</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Karte in einer Scroll-Box" html={CARD_HTML} css={`${LOOK}${css}`} minHeight={164} onRender={onRender} />
      <div className="sda-strip">
        <div
          className="sda-track"
          role="img"
          aria-label={
            span && r
              ? `Scrollweg von 0 bis ${fmt(r.max)} px. Die Animation läuft von ${fmt(span[0])} bis ${fmt(span[1])} px.`
              : 'Scrollweg, noch nicht gemessen'
          }
        >
          {span && <span className="sda-band" style={{ left: `${pct(span[0])}%`, width: `${pct(span[1]) - pct(span[0])}%` }} />}
          <span className="sda-pos" style={{ left: `${pct(r?.pos ?? 0)}%` }} />
        </div>
        <p>
          Fläche: Animation läuft{span ? ` (${fmt(span[0])} bis ${fmt(span[1])} px)` : ''}. Strich: deine Position.
        </p>
      </div>
      <Facts items={[{ label: 'Fortschritt der Animation', value: percent(r) }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Reihenfolge und Dauer ---------- */

type TrapId = 'ok' | 'before' | '1s' | '0s';

const TRAPS: { value: TrapId; label: string }[] = [
  { value: 'ok', label: 'erst animation, dann timeline' },
  { value: 'before', label: 'erst timeline, dann animation' },
  { value: '1s', label: 'Dauer 1s dazu' },
  { value: '0s', label: 'Dauer 0s dazu' },
];

const TRAP_DECL: Record<TrapId, string> = {
  ok: `  animation: grow linear both;
  animation-timeline: scroll();`,
  before: `  animation-timeline: scroll();
  animation: grow linear both;`,
  '1s': `  animation: grow 1s linear both;
  animation-timeline: scroll();`,
  '0s': `  animation: grow 0s linear both;
  animation-timeline: scroll();`,
};

function trapResult(id: TrapId, r: Reading | null): ReactNode {
  if (!r) return 'Die Messung läuft gleich los.';
  switch (id) {
    case 'ok':
      return 'Die Leiste folgt dem Scrollen. Die Dauer füllt die ganze Timeline.';
    case 'before':
      return r.timelineCss === 'auto' ? (
        <>
          <code>animation</code> hat die Timeline auf <code>auto</code> zurückgesetzt. Die Animation hängt an der Uhr und ist sofort fertig.
        </>
      ) : (
        <>
          Dein Browser setzt die Timeline nicht zurück. In Chrome ist die Leiste sofort voll. Schreib <code>animation</code> deshalb immer zuerst.
        </>
      );
    case '1s':
      return 'Kein Unterschied: Die Sekunde wird auf die ganze Timeline umgerechnet.';
    case '0s':
      return r.duration.startsWith('0 ')
        ? 'Die Dauer ist wirklich null. Die Leiste steht sofort am Ende.'
        : 'Dein Browser behandelt 0s wie auto. In Chrome steht die Leiste sofort am Ende.';
  }
}

export function ScrollTrapsDemo() {
  const [trap, setTrap] = useState<TrapId>('ok');
  const { reading: r, onRender, toTop } = useReading('.bar');
  const supported = useSupported();
  const css = `.bar {
${TRAP_DECL[trap]}
}

${GROW}`;

  return (
    <MiniPlayground
      title="Warum ist die Leiste sofort voll?"
      task="Probier die vier Schreibweisen. Scroll jedes Mal ein Stück."
      onReset={() => {
        setTrap('ok');
        toTop();
      }}
      controls={<Select label="Schreibweise" value={trap} options={TRAPS} onChange={setTrap} />}
      result={supported ? trapResult(trap, r) : NO_SUPPORT}
      details={[{ label: 'CSS', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        // Neues Dokument je Fall: Eine schon fertige Animation soll die nächste Messung nicht beeinflussen.
        key={trap}
        title="Vorschau: Scroll-Box mit Fortschrittsleiste"
        html={BAR_HTML}
        css={`${LOOK}${css}`}
        minHeight={164}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'animation-timeline', value: r ? <code>{r.timelineCss}</code> : '…' },
          { label: 'Dauer (gemessen)', value: r?.duration ?? '…' },
          { label: 'Fortschritt', value: percent(r) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. timeline-scope ---------- */

export function ScrollScopeDemo() {
  const [scope, setScope] = useState(false);
  const { reading: r, onRender, toTop } = useReading('.bar');
  const supported = useSupported();
  const css = `.card {
  view-timeline: --card;
}
.bar {
  animation: grow linear both;
  animation-timeline: --card;
}${
    scope
      ? `
/* Vorfahre von Leiste und Karte */
.reader {
  timeline-scope: --card;
}`
      : ''
  }

${GROW}`;
  const found = r?.timelineKind === 'ViewTimeline';

  return (
    <MiniPlayground
      title="Findet die Leiste die Karte?"
      task="Die Leiste steht über der Box und soll der Karte folgen. Scroll einmal ohne und einmal mit timeline-scope."
      onReset={() => {
        setScope(false);
        toTop();
      }}
      controls={<Toggle label="timeline-scope: --card" hint="am gemeinsamen Vorfahren .reader" checked={scope} onChange={setScope} />}
      result={
        !supported
          ? NO_SUPPORT
          : !r
            ? 'Die Messung läuft gleich los.'
            : found
              ? scope
                ? 'Der Name gilt jetzt in ganz .reader. Die Leiste wächst, während die Karte durch die Box läuft.'
                : 'Dein Browser findet den Namen auch ohne timeline-scope. Andere Versionen tun das nicht.'
              : 'Die Leiste liegt nicht in der Karte und findet den Namen nicht. Ohne Timeline ist die Animation sofort fertig.'
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={SCOPE_HTML} /> },
      ]}
    >
      <LivePreview
        // Neues Dokument je Zustand: In Chrome 153 blieb eine Animation, die einmal ohne Timeline war, danach bei 0 stehen.
        key={String(scope)}
        title="Vorschau: Leiste über einer Scroll-Box mit Karte"
        html={SCOPE_HTML}
        css={`${LOOK}.bar { position: static; margin-bottom: 6px; }\n${css}`}
        minHeight={178}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Timeline der Leiste', value: r ? (r.timelineKind ?? 'keine') : '…', tone: r ? (found ? 'good' : 'bad') : undefined },
          { label: 'Fortschritt', value: percent(r) },
        ]}
      />
    </MiniPlayground>
  );
}
