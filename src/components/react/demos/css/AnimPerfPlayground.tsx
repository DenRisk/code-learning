'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { useSystemReducedMotion } from '@/components/react/demos/bewegung/useReducedMotion';
import '../../../../styles/demos/anim-perf.css';

// "Was kostet diese Animation?" Die Box in der Vorschau wird 2 s lang per CSS-Animation bewegt.
// Diese Seite misst währenddessen mit requestAnimationFrame:
// - Frame-Abstände ihres EIGENEN Hauptthreads (keine Compositor-Frames, die sieht JavaScript nicht),
// - ob sich der Nachbar verschiebt (getBoundingClientRect) → Layout wirkt auf andere Elemente,
// - ob sich die Layout-Box der Box ändert (offsetLeft/offsetWidth) oder nur das gezeichnete Rechteck.
// Die Vorschau ist ein same-origin-iframe ohne Skripte. Es teilt sich den Hauptthread mit dieser Seite,
// deshalb bremst die künstliche Last hier auch die Animationen im iframe, die den Hauptthread brauchen.

type Group = 'move' | 'fade' | 'shadow' | 'size';
type Variant = 'translate' | 'left' | 'margin' | 'opacity' | 'bg' | 'shadow' | 'pseudo' | 'width' | 'scale';
type Stage = 'Style' | 'Layout' | 'Paint' | 'Composite';

const RUN_MS = 2000;
const STAGES: Stage[] = ['Style', 'Layout', 'Paint', 'Composite'];

const GROUPS = [
  { value: 'move', label: 'Verschieben' },
  { value: 'fade', label: 'Ausblenden und Farbe' },
  { value: 'shadow', label: 'Schatten' },
  { value: 'size', label: 'Größe ändern' },
] as const satisfies readonly { value: Group; label: string }[];

const VARIANTS: Record<Group, { value: Variant; label: string }[]> = {
  move: [
    { value: 'translate', label: 'transform' },
    { value: 'left', label: 'left' },
    { value: 'margin', label: 'margin-left' },
  ],
  fade: [
    { value: 'opacity', label: 'opacity' },
    { value: 'bg', label: 'background-color' },
  ],
  shadow: [
    { value: 'shadow', label: 'box-shadow' },
    { value: 'pseudo', label: '::after + opacity' },
  ],
  size: [
    { value: 'width', label: 'width' },
    { value: 'scale', label: 'transform: scaleX' },
  ],
};

interface Info {
  /** Zusätzliche Regeln für .box (ohne Animation) */
  boxCss: string[];
  /** Zusätzliche Regel(n) außerhalb von .box, z.B. ::after */
  extraCss?: string;
  /** Selektor, auf dem die Animation läuft */
  target: string;
  from: string;
  to: string;
  /** Schritte der Pipeline, die pro Frame laufen (laut Quelle) */
  stages: Stage[];
  source: ReactNode;
  /** Was die Messung zeigen sollte */
  expect: { sibling: boolean; layoutBox: boolean; rect: boolean };
  /** Läuft laut Chrome-Doku typischerweise auf dem Compositor-Thread */
  compositor: boolean;
  explain: ReactNode;
}

const SHADOW_BIG = '0 14px 28px rgba(30, 18, 38, 0.45)';

const INFO: Record<Variant, Info> = {
  translate: {
    boxCss: [],
    target: '.box',
    from: 'transform: translateX(0);',
    to: 'transform: translateX(90px);',
    stages: ['Style', 'Composite'],
    source: <>web.dev: <code>transform</code> und <code>opacity</code> braucht nur der Compositor, wenn das Element eine eigene Ebene hat.</>,
    expect: { sibling: false, layoutBox: false, rect: true },
    compositor: true,
    explain: (
      <>
        <code>transform</code> verschiebt nur das gezeichnete Bild der Box. Ihre Layout-Box (<code>offsetLeft</code>) bleibt, wo sie war. Der
        Nachbar merkt nichts, die Box gleitet über ihn hinweg.
      </>
    ),
  },
  left: {
    boxCss: ['position: relative;'],
    target: '.box',
    from: 'left: 0;',
    to: 'left: 90px;',
    stages: STAGES,
    source: <>web.dev: Änderungen an „geometrischen“ Eigenschaften wie <code>width</code>, <code>height</code>, <code>left</code> oder <code>top</code> brauchen Layout.</>,
    expect: { sibling: false, layoutBox: true, rect: true },
    compositor: false,
    explain: (
      <>
        <code>left</code> bei <code>position: relative</code> ändert die Position der Layout-Box: <code>offsetLeft</code> wächst mit. Der Browser muss pro
        Frame Layout rechnen. Der Nachbar bleibt trotzdem stehen, weil ein relativ verschobenes Element seinen alten Platz im Fluss behält.
      </>
    ),
  },
  margin: {
    boxCss: [],
    target: '.box',
    from: 'margin-left: 0;',
    to: 'margin-left: 90px;',
    stages: STAGES,
    source: <>web.dev: Eigenschaften, die Größe oder Position ändern, lösen Layout, Paint und Composite aus.</>,
    expect: { sibling: true, layoutBox: true, rect: true },
    compositor: false,
    explain: (
      <>
        <code>margin-left</code> ändert den Platz, den die Box im Fluss belegt. Der Nachbar rückt in jedem Frame mit. Das ist der teuerste Fall: Layout
        betrifft hier mehr als ein Element.
      </>
    ),
  },
  opacity: {
    boxCss: [],
    target: '.box',
    from: 'opacity: 1;',
    to: 'opacity: 0.25;',
    stages: ['Style', 'Composite'],
    source: <>web.dev: <code>opacity</code> ist neben <code>transform</code> die Eigenschaft, die nur Compositing braucht.</>,
    expect: { sibling: false, layoutBox: false, rect: false },
    compositor: true,
    explain: (
      <>
        <code>opacity</code> ändert weder Größe noch Position. Der Compositor kann die fertig gemalte Ebene einfach durchsichtiger zusammensetzen.
      </>
    ),
  },
  bg: {
    boxCss: [],
    target: '.box',
    from: 'background-color: #6d28d9;',
    to: 'background-color: #db2777;',
    stages: ['Style', 'Paint', 'Composite'],
    source: (
      <>
        web.dev: Jede Eigenschaft außer <code>transform</code> und <code>opacity</code> löst Paint aus. In der Praxis animieren Firefox (ab Version 77)
        und aktuelles Chrome <code>background-color</code> trotzdem auf dem Compositor.
      </>
    ),
    expect: { sibling: false, layoutBox: false, rect: false },
    compositor: false,
    explain: (
      <>
        Nach dem Modell von web.dev heißt eine neue Farbe neue Pixel: Die Box wird neu gemalt. Layout ist nicht nötig, die Geometrie bleibt gleich. Paint kann diese Seite nicht messen,
        dafür brauchst du Paint flashing in den DevTools.
      </>
    ),
  },
  shadow: {
    boxCss: [],
    target: '.box',
    from: 'box-shadow: 0 1px 2px rgba(30, 18, 38, 0.2);',
    to: `box-shadow: ${SHADOW_BIG};`,
    stages: ['Style', 'Paint', 'Composite'],
    source: <>web.dev nennt <code>box-shadow</code> ausdrücklich als Eigenschaft ohne Layout, aber mit Paint.</>,
    expect: { sibling: false, layoutBox: false, rect: false },
    compositor: false,
    explain: (
      <>
        Der Schatten ändert die Geometrie nicht, muss aber in jedem Frame neu gemalt werden. Unscharfe Schatten mit großem Radius gehören zu den teuren
        Malvorgängen.
      </>
    ),
  },
  pseudo: {
    boxCss: ['position: relative;'],
    extraCss: `.box::after {\n  content: "";\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  box-shadow: ${SHADOW_BIG};\n  opacity: 0;\n}`,
    target: '.box::after',
    from: 'opacity: 0;',
    to: 'opacity: 1;',
    stages: ['Style', 'Composite'],
    source: <>Technik nach Tobias Ahlin: Der große Schatten wird einmal gemalt, animiert wird nur seine <code>opacity</code>.</>,
    expect: { sibling: false, layoutBox: false, rect: false },
    compositor: true,
    explain: (
      <>
        Der große Schatten sitzt fertig auf einem Pseudo-Element. Animiert wird nur dessen <code>opacity</code>. Das Ergebnis sieht fast gleich aus, braucht
        aber kein Paint pro Frame.
      </>
    ),
  },
  width: {
    boxCss: [],
    target: '.box',
    from: 'width: 72px;',
    to: 'width: 162px;',
    stages: STAGES,
    source: <>web.dev: Änderungen an <code>width</code> brauchen Layout, danach Paint und Composite.</>,
    expect: { sibling: true, layoutBox: true, rect: true },
    compositor: false,
    explain: (
      <>
        <code>width</code> ändert die Layout-Box (<code>offsetWidth</code>), der Text wird neu umbrochen und der Nachbar rückt weiter. Der Inhalt bleibt
        scharf und unverzerrt.
      </>
    ),
  },
  scale: {
    boxCss: ['transform-origin: left center;'],
    target: '.box',
    from: 'transform: scaleX(1);',
    to: 'transform: scaleX(2.25);',
    stages: ['Style', 'Composite'],
    source: <>web.dev: <code>transform</code> braucht nur Compositing. <code>scaleX(2.25)</code> entspricht 72px → 162px.</>,
    expect: { sibling: false, layoutBox: false, rect: true },
    compositor: true,
    explain: (
      <>
        <code>scaleX</code> zieht das fertige Bild in die Breite: Die Schrift wird verzerrt, der Nachbar bleibt stehen, <code>offsetWidth</code> bleibt 72px.
        Billig, aber nicht dasselbe wie <code>width</code>. Für echte Größenwechsel gibt es FLIP (siehe unten im Text).
      </>
    ),
  },
};

const BASE_CSS = `.track {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 18px 0 26px;
}
.box, .sibling {
  flex: none;
  box-sizing: border-box;
  width: 72px;
  height: 72px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  font: 600 14px/1.2 system-ui, sans-serif;
}
.box {
  background-color: #6d28d9;
  color: #fff;
  box-shadow: 0 1px 2px rgba(30, 18, 38, 0.2);
}
.sibling {
  background: #fde7c8;
  color: #1e1226;
  border: 2px dashed #b45309;
}`;

function variantCss(v: Variant, wrap: boolean): string {
  const info = INFO[v];
  const box = info.boxCss.length ? `.box {\n${info.boxCss.map((d) => `  ${d}`).join('\n')}\n}\n` : '';
  const extra = info.extraCss ? `${info.extraCss}\n` : '';
  const rule = `.run ${info.target} {\n  animation: demo 1s linear 2 alternate;\n}`;
  const anim = wrap ? `@media (prefers-reduced-motion: no-preference) {\n${rule.replace(/^/gm, '  ')}\n}` : rule;
  return `${box}${extra}${anim}\n@keyframes demo {\n  from {\n    ${info.from}\n  }\n  to {\n    ${info.to}\n  }\n}`;
}

const html = (running: boolean, runId: number) =>
  `<div class="stage${running ? ' run' : ''}" data-run="${runId}">\n  <div class="track">\n    <div class="box">Box</div>\n    <div class="sibling">Nachbar</div>\n  </div>\n</div>`;

interface RunResult {
  variant: Variant;
  load: number;
  deltas: number[];
  duration: number;
  sibling: number;
  offsetLeft: number;
  offsetWidth: number;
  rectLeft: number;
  rectWidth: number;
  samples: number;
}

interface State {
  group: Group;
  variant: Variant;
  busy: boolean;
  load: number;
}

const INITIAL: State = { group: 'move', variant: 'translate', busy: false, load: 60 };

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const px = (n: number) => `${fmt(n, n % 1 === 0 ? 0 : 1)}px`;
const range = (xs: number[]) => (xs.length ? Math.max(...xs) - Math.min(...xs) : 0);
const moved = (n: number) => n > 0.5;

export default function AnimPerfPlayground() {
  const [s, setS] = useState<State>(INITIAL);
  const [running, setRunning] = useState(false);
  const [runId, setRunId] = useState(0);
  const [result, setResult] = useState<RunResult | null>(null);
  const docRef = useRef<Document | null>(null);
  const reduce = useSystemReducedMotion();

  const info = INFO[s.variant];
  const shownCss = `${BASE_CSS}\n${variantCss(s.variant, true)}`;
  // Bei "Bewegung reduzieren" spielt die Box nur nach ausdrücklichem Klick ("Trotzdem abspielen").
  // Dann darf die Media Query im iframe die Animation nicht wieder abschalten.
  const css = `${BASE_CSS}\n${variantCss(s.variant, !reduce)}`;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
  }, []);

  // Messschleife: läuft nur während eines Durchlaufs
  useEffect(() => {
    if (!running) return;
    const variant = s.variant;
    const load = s.busy ? s.load : 0;
    const deltas: number[] = [];
    const sib: number[] = [];
    const offL: number[] = [];
    const offW: number[] = [];
    const recL: number[] = [];
    const recW: number[] = [];
    let start = 0;
    let last = 0;
    let raf = 0;
    let done = false;

    const finish = (now: number) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      setResult({
        variant,
        load,
        deltas,
        duration: start ? now - start : 0,
        sibling: range(sib),
        offsetLeft: range(offL),
        offsetWidth: range(offW),
        rectLeft: range(recL),
        rectWidth: range(recW),
        samples: recL.length,
      });
      setRunning(false);
    };
    // Notbremse: In Hintergrund-Tabs pausiert requestAnimationFrame. Dann nach spätestens 4 s auswerten, was bis dahin gemessen wurde.
    const guard = window.setTimeout(() => finish(performance.now()), RUN_MS + 2000);

    const tick = (now: number) => {
      const doc = docRef.current;
      const stage = doc?.querySelector<HTMLElement>(`.stage.run[data-run="${runId}"]`);
      const box = stage?.querySelector<HTMLElement>('.box');
      const sibling = stage?.querySelector<HTMLElement>('.sibling');
      if (box && sibling) {
        if (!start) start = now;
        else deltas.push(now - last);
        last = now;
        const r = box.getBoundingClientRect();
        sib.push(sibling.getBoundingClientRect().left);
        offL.push(box.offsetLeft);
        offW.push(box.offsetWidth);
        recL.push(r.left);
        recW.push(r.width);
        if (now - start >= RUN_MS) {
          finish(now);
          return;
        }
        // Künstliche Last: blockiert den Hauptthread dieser Seite (und damit auch den des iframes)
        if (load > 0) {
          const t = performance.now();
          while (performance.now() - t < load) {
            /* absichtlich leer */
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      done = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(guard);
    };
  }, [running, runId, s.variant, s.busy, s.load]);

  const update = (patch: Partial<State>) => {
    setRunning(false);
    setS((cur) => ({ ...cur, ...patch }));
  };

  const play = () => {
    setResult(null);
    setRunId((n) => n + 1);
    setRunning(true);
  };

  const reset = () => {
    setRunning(false);
    setResult(null);
    setS(INITIAL);
  };

  // Auswertung des letzten Durchlaufs
  const r = result && result.variant === s.variant ? result : null;
  const computed: ComputedValue[] = [];
  let mismatch: string[] = [];
  if (r) {
    const n = r.deltas.length;
    const avg = n ? r.deltas.reduce((a, b) => a + b, 0) / n : 0;
    const max = n ? Math.max(...r.deltas) : 0;
    const long = r.deltas.filter((d) => d > 50).length;
    const fps = n ? (n / r.duration) * 1000 : 0;
    const sibMoved = moved(r.sibling);
    const boxLayout = moved(r.offsetLeft) || moved(r.offsetWidth);
    const rectMoved = moved(r.rectLeft) || moved(r.rectWidth);
    computed.push(
      {
        label: 'Hauptthread-Frames dieser Seite',
        value: `${fmt(fps, 0)} pro Sekunde`,
        hint: `${n} Abstände in ${fmt(r.duration / 1000, 2)} s, Ø ${fmt(avg)} ms, längster ${fmt(max)} ms${r.load ? `, Last ${r.load} ms pro Frame` : ''}`,
      },
      { label: 'Lange Frames (> 50 ms)', value: String(long), hint: 'requestAnimationFrame-Abstände, keine Compositor-Frames' },
      {
        label: 'Nachbar verschoben (getBoundingClientRect)',
        value: sibMoved ? `ja, um ${px(r.sibling)}` : 'nein',
        hint: sibMoved ? 'Layout wirkt auf andere Elemente' : 'left des Nachbarn blieb gleich',
      },
      {
        label: 'Layout-Box der Box (offsetLeft / offsetWidth)',
        value: boxLayout ? `geändert: ${moved(r.offsetLeft) ? `offsetLeft um ${px(r.offsetLeft)}` : `offsetWidth um ${px(r.offsetWidth)}`}` : 'unverändert',
        hint: 'ganzzahlige Layout-Werte',
      },
      {
        label: 'Gezeichnetes Rechteck (getBoundingClientRect)',
        value: rectMoved ? `geändert: ${moved(r.rectLeft) ? `left um ${px(r.rectLeft)}` : `width um ${px(r.rectWidth)}`}` : 'unverändert',
        hint: 'enthält transform',
      },
    );
    mismatch = [
      sibMoved !== info.expect.sibling && `Nachbar: erwartet ${info.expect.sibling ? 'verschoben' : 'fest'}, gemessen ${sibMoved ? 'verschoben' : 'fest'}.`,
      boxLayout !== info.expect.layoutBox && `Layout-Box: erwartet ${info.expect.layoutBox ? 'geändert' : 'fest'}, gemessen ${boxLayout ? 'geändert' : 'fest'}.`,
      rectMoved !== info.expect.rect && `Rechteck: erwartet ${info.expect.rect ? 'geändert' : 'fest'}, gemessen ${rectMoved ? 'geändert' : 'fest'}.`,
    ].filter((x): x is string => Boolean(x));
    // Zu wenige Messpunkte: Vergleich mit der Erwartung wäre Zufall
    if (r.samples < 10) mismatch = [`Nur ${r.samples} Messpunkte. War der Tab im Hintergrund? Dann pausiert requestAnimationFrame. Spiel die Animation noch einmal ab.`];
  }

  const options = VARIANTS[s.group];

  const controls = (
    <>
      <Select
        label="Was soll sich ändern?"
        value={s.group}
        options={GROUPS}
        onChange={(group) => update({ group, variant: VARIANTS[group][0].value })}
      />
      <Segmented label="Animierte Eigenschaft" value={s.variant} options={options} onChange={(variant) => update({ variant })} />
      <Toggle
        label="Hauptthread künstlich belasten"
        hint="Eine Schleife in dieser Seite blockiert in jedem Frame"
        checked={s.busy}
        onChange={(busy) => update({ busy })}
      />
      {s.busy && <Slider label="Last pro Frame" value={s.load} min={10} max={150} step={10} unit=" ms" onChange={(load) => update({ load })} />}
      <div className="ap-run">
        {reduce && (
          <p className="ap-rm">
            Dein System wünscht weniger Bewegung. Die Box bewegt sich deshalb erst, wenn du sie ausdrücklich startest. Der Durchlauf dauert 2 Sekunden.
          </p>
        )}
        <button type="button" className="btn btn-primary" onClick={play} disabled={running}>
          {running ? 'Läuft …' : reduce ? 'Trotzdem abspielen' : 'Abspielen (2 s)'}
        </button>
        <p className="ap-run-note" aria-live="polite">
          {running ? 'Messe 2 Sekunden lang …' : r ? 'Messung fertig, Ergebnis unten.' : 'Noch keine Messung.'}
        </p>
      </div>
    </>
  );

  const aside = (
    <div className="pg-diagram">
      <ul className="ap-pipe" aria-label={`Pipeline pro Frame laut Quelle: ${info.stages.join(', ')}`}>
        {STAGES.map((st) => (
          <li key={st} className={info.stages.includes(st) ? undefined : 'ap-skip'}>
            {st}
            {!info.stages.includes(st) && <span className="sr-only"> (übersprungen)</span>}
          </li>
        ))}
      </ul>
      <p className="ap-pipe-src">{info.source}</p>
      {r ? <FrameChart deltas={r.deltas} /> : <p className="ap-chart-empty">Nach dem Abspielen erscheinen hier die Frame-Abstände.</p>}
    </div>
  );

  const result_ = (
    <>
      <p>{info.explain}</p>
      {r && r.load > 0 && (
        <p>
          {info.compositor ? (
            <>
              Mit {r.load} ms Last zeigt die Messung wenige Hauptthread-Frames. Die Box sollte laut web.dev und Chrome-Doku trotzdem gleichmäßig laufen, weil
              CSS-Animationen von <code>transform</code> und <code>opacity</code> meist auf dem Compositor-Thread laufen. Das misst diese Seite nicht, das
              siehst du nur. Vergleiche mit <code>left</code> oder <code>width</code>.
            </>
          ) : s.variant === 'bg' ? (
            <>
              Mit {r.load} ms Last kommt der Hauptthread nur selten zum Rendern. Nach dem Modell von web.dev müsste die Farbe deshalb springen. Firefox (ab
              Version 77) und aktuelles Chrome (getestet mit Version 156) animieren <code>background-color</code> aber auf dem Compositor. Dort wechselt die
              Farbe trotz Last gleichmäßig. Das ist eine Optimierung der Browser, keine Regel.
            </>
          ) : (
            <>
              Mit {r.load} ms Last kommt der Hauptthread nur selten zum Rendern. Diese Animation braucht ihn laut web.dev für jeden Frame, deshalb ruckelt die Box
              sichtbar.
            </>
          )}
        </p>
      )}
      {mismatch.length > 0 && (
        <div className="ap-warn" role="status">
          <strong>Messung weicht ab:</strong> {mismatch.join(' ')}
        </div>
      )}
    </>
  );

  return (
    <Playground
      title="Was kostet diese Animation?"
      task={
        <p>
          Wähle eine Eigenschaft und spiele die Animation ab. Die Seite misst 2 Sekunden lang, ob sich der Nachbar oder die Layout-Box verschiebt. Schalte dann
          die Last ein und vergleiche <code>transform</code> mit <code>left</code>: Welche Box ruckelt?
        </p>
      }
      controls={controls}
      preview={<LivePreview title="Vorschau: animierte Box und Nachbar" html={html(running, runId)} css={css} minHeight={130} onRender={onRender} />}
      aside={aside}
      computed={computed}
      result={result_}
      code={[{ lang: 'css', code: shownCss }]}
      onReset={reset}
      note={
        <>
          Gemessen werden nur Frames des Hauptthreads dieser Seite (Abstände zwischen <code>requestAnimationFrame</code>-Aufrufen). Frames, die der
          Compositor allein erzeugt, sieht JavaScript nicht. Welche Schritte eine Eigenschaft auslöst, stammt aus web.dev und der Chrome-Doku, nicht aus
          einer Messung. Paint sichtbar machen kannst du mit Paint flashing in den DevTools. Mehr zur Pipeline in{' '}
          <Link href="/css/rendering-pipeline/">Style, Layout, Paint und Composite</Link>.
        </>
      }
    />
  );
}

/** Balken pro Frame-Abstand. Die Linie markiert 16,7 ms (60 Hz). */
function FrameChart({ deltas }: { deltas: number[] }) {
  const W = 320;
  const H = 90;
  const top = Math.max(50, ...deltas);
  const bw = deltas.length ? W / deltas.length : W;
  const y = (v: number) => H - (v / top) * (H - 6);
  const avg = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : 0;
  return (
    <figure>
      <p className="ap-chart-title">Abstände zwischen Hauptthread-Frames</p>
      <svg viewBox={`0 0 ${W} ${H + 14}`} role="img" aria-labelledby="ap-chart-t">
        <title id="ap-chart-t">{`${deltas.length} Frame-Abstände, Durchschnitt ${fmt(avg)} ms, längster ${fmt(Math.max(0, ...deltas))} ms. Die Linie markiert 16,7 ms.`}</title>
        <rect x="0" y="0" width={W} height={H} fill="#faf7fc" />
        {deltas.map((d, i) => (
          <rect
            key={i}
            x={i * bw + bw * 0.1}
            y={y(d)}
            width={Math.max(0.8, bw * 0.8)}
            height={H - y(d)}
            fill={d > 50 ? '#b00d4a' : '#7c3aed'}
          />
        ))}
        <line x1="0" x2={W} y1={y(16.7)} y2={y(16.7)} stroke="#1e1226" strokeDasharray="4 3" strokeWidth="1" />
        <rect x={W - 42} y={y(16.7) - 13} width="42" height="12" fill="#ffffff" opacity="0.9" />
        <text x={W - 2} y={y(16.7) - 3} fontSize="10" textAnchor="end" fill="#1e1226" fontFamily="system-ui, sans-serif">
          16,7 ms
        </text>
        <text x="0" y={H + 12} fontSize="10" fill="#5b4a63" fontFamily="system-ui, sans-serif">
          {`Skala bis ${fmt(top, 0)} ms · rot: länger als 50 ms`}
        </text>
      </svg>
    </figure>
  );
}
