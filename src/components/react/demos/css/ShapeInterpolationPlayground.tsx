'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/filter-clip-path.css';

// Interpolations-Labor: Die Lern-Seite legt mit der Web Animations API eine pausierte Animation auf ein Element
// in der Vorschau und springt zu festen Zeitpunkten. Gelesen wird der berechnete Wert (getComputedStyle im iframe).
// Es läuft nichts von selbst: keine Bewegung ohne Zutun, deshalb auch nichts für prefers-reduced-motion abzuschalten.

type Prop = 'clipPath' | 'filter' | 'maskImage';
interface Pair {
  value: string;
  label: string;
  prop: Prop;
  from: string;
  to: string;
  expect: 'interpoliert' | 'diskret';
  why: string;
}

const PAIRS: Pair[] = [
  { value: 'circle-pct', label: 'circle(20%) → circle(45%)', prop: 'clipPath', from: 'circle(20%)', to: 'circle(45%)', expect: 'interpoliert', why: 'Gleicher Typ, Radien als Länge oder Prozent: CSS Shapes 1 interpoliert jeden Wert.' },
  { value: 'circle-kw', label: 'circle() → circle(45%)', prop: 'clipPath', from: 'circle()', to: 'circle(45%)', expect: 'diskret', why: 'circle() heißt circle(closest-side). Mit einem Schlüsselwort als Radius ist laut CSS Shapes 1 keine Interpolation festgelegt.' },
  { value: 'poly-34', label: 'polygon(): 3 → 4 Ecken', prop: 'clipPath', from: 'polygon(50% 0%, 100% 100%, 0% 100%)', to: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', expect: 'diskret', why: 'Polygone interpolieren nur bei gleich vielen Ecken und gleicher fill-rule.' },
  { value: 'poly-44', label: 'polygon(): 4 → 4 Ecken (Spitze doppelt)', prop: 'clipPath', from: 'polygon(50% 0%, 50% 0%, 100% 100%, 0% 100%)', to: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', expect: 'interpoliert', why: 'Der Trick: Das Dreieck bekommt seine Spitze doppelt. Dann haben beide vier Ecken, und jede Ecke wandert für sich.' },
  { value: 'inset', label: 'inset(10%) → inset(25% round 40px)', prop: 'clipPath', from: 'inset(10% round 0px)', to: 'inset(25% round 40px)', expect: 'interpoliert', why: 'Zwei inset(): Abstände und Radien werden einzeln interpoliert.' },
  { value: 'inset-circle', label: 'inset(0) → circle(50%)', prop: 'clipPath', from: 'inset(0px)', to: 'circle(50%)', expect: 'diskret', why: 'Verschiedene Formtypen: keine Interpolation, der Wert springt bei 50 %.' },
  { value: 'box', label: 'circle(40%) border-box → content-box', prop: 'clipPath', from: 'circle(40%) border-box', to: 'circle(40%) content-box', expect: 'diskret', why: 'Beide Formen müssen dieselbe Referenzbox haben.' },
  { value: 'path-shape', label: 'path() → shape() mit gleichen Befehlen', prop: 'clipPath', from: 'path("M 90 0 L 180 60 L 90 120 L 0 60 Z")', to: 'shape(from 10% 10%, line to 90% 10%, line to 90% 90%, line to 10% 90%, close)', expect: 'interpoliert', why: 'path() und shape() interpolieren miteinander, wenn Anzahl und Art der Befehle gleich sind. Das Ergebnis ist dann shape().' },
  { value: 'filter-len', label: 'filter: blur(4px) → blur(0px) grayscale(1)', prop: 'filter', from: 'blur(4px)', to: 'blur(0px) grayscale(1)', expect: 'interpoliert', why: 'Filter Effects 1: Die kürzere Liste wird hinten mit den Anfangswerten für die Interpolation aufgefüllt (hier grayscale(0)).' },
  { value: 'filter-order', label: 'filter: grayscale(1) blur(2px) → blur(2px) grayscale(1)', prop: 'filter', from: 'grayscale(1) blur(2px)', to: 'blur(2px) grayscale(1)', expect: 'diskret', why: 'Gleiche Funktionen, andere Reihenfolge: Die Paare passen nicht zusammen, also diskret.' },
  { value: 'mask', label: 'mask-image: Verlauf nach unten → nach oben', prop: 'maskImage', from: 'linear-gradient(#000, transparent)', to: 'linear-gradient(transparent, #000)', expect: 'diskret', why: 'mask-image ist laut CSS Masking 1 diskret animierbar, auch zwischen zwei Verläufen.' },
];

const CSS_NAME: Record<Prop, string> = { clipPath: 'clip-path', filter: 'filter', maskImage: 'mask-image' };

interface Measured {
  pair: string;
  p: number;
  now: string;
  v0: string;
  v25: string;
  v75: string;
  v100: string;
}

export default function ShapeInterpolationPlayground() {
  const [pairId, setPairId] = useState('poly-44');
  const [p, setP] = useState(50);
  const [m, setM] = useState<Measured | null>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  const anim = useRef<Animation | null>(null);
  const pair = PAIRS.find((x) => x.value === pairId)!;

  const css = `.geist{position:absolute;inset:16px auto auto 16px;width:180px;height:120px;box-sizing:border-box;border:2px dashed #8a7894}
.form{box-sizing:border-box;width:180px;height:120px;padding:14px;border:4px solid #1e1226;background:linear-gradient(135deg,#c2410c,#0e7490);color:#fff;font:600 13px/1.2 system-ui,sans-serif}`;
  const html = '<div class="geist" aria-hidden="true"></div><div class="form">Form</div>';

  const onRender = useCallback((d: Document) => setDoc((cur) => (cur === d ? cur : d)), []);

  useEffect(() => {
    const win = doc?.defaultView;
    const el = doc?.querySelector('.form') as HTMLElement | null | undefined;
    if (!win || !el) return;
    anim.current?.cancel();
    const a = el.animate([{ [pair.prop]: pair.from }, { [pair.prop]: pair.to }], { duration: 1000, fill: 'both' });
    a.pause();
    const at = (t: number) => {
      a.currentTime = t;
      return win.getComputedStyle(el)[pair.prop];
    };
    const v0 = at(0);
    const v25 = at(250);
    const v75 = at(750);
    const v100 = at(1000);
    const now = at(p * 10);
    anim.current = a;
    setM({ pair: pair.value, p, now, v0, v25, v75, v100 });
  }, [doc, pair, p]);

  // Beim Verlassen die Animation entfernen
  useEffect(() => () => anim.current?.cancel(), []);

  const live = m && m.pair === pair.value && m.p === p ? m : null;
  const got = live ? (live.v25 === live.v0 && live.v75 === live.v100 && live.v0 !== live.v100 ? 'diskret' : 'interpoliert') : null;

  const computed: ComputedValue[] = [];
  if (live) {
    computed.push({ label: `${CSS_NAME[pair.prop]} bei ${p} %`, value: live.now, hint: 'getComputedStyle in der Vorschau, Animation pausiert' });
    computed.push({ label: 'bei 25 %', value: live.v25 });
    computed.push({ label: 'bei 75 %', value: live.v75 });
    computed.push({ label: 'Gemessen', value: got ?? '', hint: got === pair.expect ? `wie erwartet (${pair.expect})` : `erwartet: ${pair.expect}` });
  }

  return (
    <Playground
      title="Interpolations-Labor: Welche Formen lassen sich animieren?"
      task={
        <p>
          Wähle zwei Werte und schieb den Zeitpunkt. Das Labor legt eine pausierte Animation auf die Form und springt genau zu diesem Zeitpunkt.
          Vergleich „3 → 4 Ecken“ mit „4 → 4 Ecken“ und <code>circle()</code> mit <code>circle(20%)</code> als Start.
        </p>
      }
      onReset={() => {
        setPairId('poly-44');
        setP(50);
      }}
      controls={
        <>
          <Select label="Von → nach" value={pairId} options={PAIRS.map(({ value, label }) => ({ value, label }))} onChange={setPairId} />
          <Slider label="Zeitpunkt" value={p} min={0} max={100} step={5} unit="%" onChange={setP} />
        </>
      }
      preview={<LivePreview title="Vorschau: Form zu einem festen Zeitpunkt" html={html} css={css} minHeight={160} onRender={onRender} />}
      computed={computed}
      result={
        <>
          <p>{pair.why}</p>
          {got && got !== pair.expect && (
            <p className="fcp-bad">Gemessen: {got}. Das weicht von der Erwartung ab.</p>
          )}
          {got === 'diskret' && <p>Bei einer diskreten Animation springt der Wert in der Mitte. Schieb den Regler über 50 %.</p>}
        </>
      }
      code={[
        {
          lang: 'css',
          label: 'So sähe es als Keyframes aus',
          code: `@keyframes form {\n  from { ${CSS_NAME[pair.prop]}: ${pair.from}; }\n  to   { ${CSS_NAME[pair.prop]}: ${pair.to}; }\n}`,
        },
      ]}
      note={
        <>
          Gemessen mit der Web Animations API von außen: <code>element.animate()</code>, <code>pause()</code>, <code>currentTime</code> und{' '}
          <code>getComputedStyle</code> im iframe. „Diskret“ heißt hier: Bei 25 % steht noch der Startwert, bei 75 % schon der Endwert. Mehr zu
          Keyframes in <Link href="/css/keyframes/">Keyframe-Animationen</Link>, zur Performance in{' '}
          <Link href="/css/performante-animationen/">Performante Animationen</Link>.
        </>
      }
    />
  );
}
