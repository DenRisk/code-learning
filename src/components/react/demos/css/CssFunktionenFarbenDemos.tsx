'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „CSS-Funktionen und Farben“. Farben und Längen misst der Browser in der Vorschau.

type V3 = [number, number, number];
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';
/** Zahlen kurz, mit Punkt wie im CSS */
const num = (n: number) => (Math.abs(n) < 5e-5 ? '0' : String(Number(n.toPrecision(4))));
const de = (n: number, digits = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });

// Nur zur Darstellung, steht nicht im gezeigten Code
const SWATCHES = `.row{display:flex;gap:10px}
figure{margin:0;flex:1 1 0;min-width:0}
figcaption{margin-top:4px;font:12px/1.3 ui-monospace,monospace;color:#5b4a63}
.sw{height:52px;border-radius:10px;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .12)}
.chk{background:conic-gradient(#d9cde0 25%,#fff 0 50%,#d9cde0 0 75%,#fff 0) 0 0/14px 14px;border-radius:10px}`;

interface ColorMeasured {
  value: string;
  /** Berechnete Farbe von .origin, falls vorhanden */
  origin: string;
  valid: boolean;
}

/** Liest die berechnete Farbe von .result und ob der Browser den Ausdruck überhaupt annimmt */
function useColorMeasure() {
  const [m, setM] = useState<ColorMeasured | null>(null);
  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('.result');
    if (!win || !el) return;
    const text = doc.getElementById('pg-css')?.textContent ?? '';
    const decl = /background-color:\s*([^;]*);\n\}$/.exec(text)?.[1] ?? '';
    const origin = doc.querySelector('.origin');
    setM({
      value: win.getComputedStyle(el).backgroundColor,
      origin: origin ? win.getComputedStyle(origin).backgroundColor : '',
      valid: win.CSS.supports('color', decl),
    });
  }, []);
  return { m, onRender };
}

/* ---------- 1. color-mix() ---------- */

type Mix = 'srgb' | 'oklab' | 'oklch' | 'oklch longer hue';
const MIXES: { value: Mix; label: string }[] = [
  { value: 'srgb', label: 'in srgb' },
  { value: 'oklab', label: 'in oklab' },
  { value: 'oklch', label: 'in oklch' },
  { value: 'oklch longer hue', label: 'in oklch longer hue' },
];
const MIX_HTML = `<div class="row">
  <figure><div class="sw c1"></div><figcaption>blue</figcaption></figure>
  <figure><div class="chk"><div class="sw result"></div></div><figcaption>Ergebnis</figcaption></figure>
  <figure><div class="sw c2"></div><figcaption>yellow</figcaption></figure>
</div>
<div class="strip"><span class="mark"></span></div>`;

export function ColorMixDemo() {
  const [mix, setMix] = useState<Mix>('srgb');
  const [p1, setP1] = useState(50);
  const [p2, setP2] = useState(50);
  const { m, onRender } = useColorMeasure();

  const sum = p1 + p2;
  const share = sum === 0 ? 50 : (p2 / sum) * 100;
  const css = `.result {
  background-color: color-mix(
    in ${mix},
    blue ${p1}%,
    yellow ${p2}%
  );
}`;
  const visual = `${SWATCHES}
.c1{background:blue}.c2{background:yellow}
.strip{position:relative;height:18px;margin-top:12px;border-radius:6px;background:linear-gradient(to right in ${mix},blue,yellow)}
.mark{position:absolute;top:-4px;bottom:-4px;left:${share}%;width:3px;margin-left:-1.5px;background:#1e1226;box-shadow:0 0 0 1.5px #fff}`;

  let result: ReactNode;
  if (m && !m.valid) result = 'Dein Browser verwirft diese Angabe. Es gibt keine Hintergrundfarbe.';
  else if (sum === 0) result = 'Beide 0 %: Dein Browser mischt 50 zu 50, das Ergebnis ist ganz durchsichtig.';
  else if (sum === 100) result = 'Die Summe ist 100 %. Das Ergebnis ist deckend.';
  else
    result = `Summe ${sum} %: Der Browser rechnet auf ${de(100 - share)} % zu ${de(share)} % um. ${
      sum > 100 ? 'Das Ergebnis bleibt deckend.' : `Alpha sinkt auf ${de(sum / 100, 2)}, das Karo scheint durch.`
    }`;

  return (
    <MiniPlayground
      title="Blau und Gelb mischen"
      task="Bring die Summe unter 100 %. Wechsle dann den Farbraum."
      onReset={() => {
        setMix('srgb');
        setP1(50);
        setP2(50);
      }}
      controls={
        <>
          <Slider label="Anteil blue" value={p1} min={0} max={100} step={10} unit="%" onChange={setP1} />
          <Slider label="Anteil yellow" value={p2} min={0} max={100} step={10} unit="%" onChange={setP2} />
          <Select label="Farbraum" value={mix} options={MIXES} onChange={setMix} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwert',
          content: (
            <p>
              Berechnete Farbe: <code>{m ? (m.valid ? m.value : 'ungültig') : '…'}</code>. Der Streifen in der Vorschau ist ein Verlauf
              im selben Farbraum, der Strich zeigt den Anteil von <code>yellow</code>.
            </p>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: color-mix() mit Blau und Gelb" html={MIX_HTML} css={`${visual}\n${css}`} minHeight={130} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. Relative Farben ---------- */

type Fn = 'oklch' | 'hsl' | 'rgb';
type Op = 'lighter' | 'turn' | 'grey' | 'alpha' | 'percent';
const FNS = [
  { value: 'oklch' as const, label: 'oklch' },
  { value: 'hsl' as const, label: 'hsl' },
  { value: 'rgb' as const, label: 'rgb' },
];
const OP_OPTIONS: { value: Op; label: string }[] = [
  { value: 'lighter', label: 'Heller' },
  { value: 'turn', label: 'Gegenfarbe' },
  { value: 'grey', label: 'Ohne Farbigkeit' },
  { value: 'alpha', label: 'Halbe Deckkraft' },
  { value: 'percent', label: 'Heller mit 10% (Fehler)' },
];
const EXPR: Record<Op, Record<Fn, string>> = {
  lighter: { oklch: 'calc(l + 0.15) c h', hsl: 'h s calc(l + 15)', rgb: 'calc(r + 40) calc(g + 40) calc(b + 40)' },
  turn: { oklch: 'l c calc(h + 180)', hsl: 'calc(h + 180) s l', rgb: 'calc(255 - r) calc(255 - g) calc(255 - b)' },
  grey: {
    oklch: 'l 0 h',
    hsl: 'h 0 l',
    rgb: 'calc((r + g + b) / 3) calc((r + g + b) / 3) calc((r + g + b) / 3)',
  },
  alpha: { oklch: 'l c h / calc(alpha / 2)', hsl: 'h s l / calc(alpha / 2)', rgb: 'r g b / calc(alpha / 2)' },
  percent: { oklch: 'calc(l + 10%) c h', hsl: 'h s calc(l + 10%)', rgb: 'calc(r + 10%) g b' },
};
/** Kurzform für die Anzeige, wenn in rgb alle drei Kanäle gleich gerechnet werden */
const SHORT_RGB: Partial<Record<Op, string>> = {
  lighter: 'jeder Kanal + 40',
  turn: '255 − jeder Kanal',
  grey: 'dreimal (r + g + b) / 3',
};
const FIX: Record<Fn, string> = { oklch: 'calc(l + 0.1)', hsl: 'calc(l + 10)', rgb: 'calc(r + 25.5)' };
const CHANNELS: Record<Fn, string[]> = { oklch: ['l', 'c', 'h'], hsl: ['h', 's', 'l'], rgb: ['r', 'g', 'b'] };
const RANGES: Record<Fn, ReactNode> = {
  oklch: (
    <>
      <code>l</code> geht von 0 bis 1, <code>c</code> meist bis 0.4, <code>h</code> ist ein Winkel in Grad.
    </>
  ),
  hsl: (
    <>
      <code>h</code> ist ein Winkel in Grad, <code>s</code> und <code>l</code> gehen von 0 bis 100.
    </>
  ),
  rgb: (
    <>
      <code>r</code>, <code>g</code> und <code>b</code> gehen von 0 bis 255.
    </>
  ),
};
const ORIGIN = '#c21366';
const ORIGIN_RGB: V3 = [194, 19, 102];
/** Kanäle von #c21366. rgb und hsl folgen aus dem Hex-Wert, oklch rechnet der Browser in der Vorschau aus. */
function originChannels(fn: Fn, measured: string): number[] | null {
  if (fn === 'rgb') return ORIGIN_RGB;
  if (fn === 'hsl') return rgbToHsl(ORIGIN_RGB);
  const m = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(measured);
  return m ? m.slice(1).map(Number) : null;
}

function rgbToHsl(rgb: V3): V3 {
  const [r, g, b] = rgb.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l * 100];
  const s = (max - l) / Math.min(l, 1 - l);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

const REL_HTML = `<div class="row">
  <figure><div class="sw origin"></div><figcaption>${ORIGIN}</figcaption></figure>
  <figure><div class="chk"><div class="sw result"></div></div><figcaption>Ergebnis</figcaption></figure>
</div>`;

export function RelativeColorDemo() {
  const [fn, setFn] = useState<Fn>('oklch');
  const [op, setOp] = useState<Op>('lighter');
  const { m, onRender } = useColorMeasure();
  const css = `.result {
  background-color: ${fn}(
    from ${ORIGIN}
    ${EXPR[op][fn]}
  );
}`;

  const channels = originChannels(fn, m?.origin ?? '');

  let result: ReactNode;
  if (op === 'percent')
    result = (
      <>
        Zahl plus Prozent geht nicht, die Zeile ist ungültig. Richtig: <code>{FIX[fn]}</code>.
      </>
    );
  else if (m && !m.valid) result = 'Dein Browser kennt relative Farben noch nicht und verwirft die Zeile.';
  else if (op === 'alpha')
    result = (
      <>
        <code>alpha</code> ist die Deckkraft der Ausgangsfarbe als Zahl, bei <code>{ORIGIN}</code> also 1.
      </>
    );
  else if (op === 'turn')
    result = fn === 'rgb' ? 'In rgb gibt es keinen Farbton. 255 minus Kanal kehrt die Farbe um.' : 'Der Farbton dreht sich um 180 Grad, der Rest bleibt.';
  else if (op === 'grey')
    result =
      fn === 'rgb'
        ? 'In rgb gibt es keinen Kanal für Farbigkeit. Du musst selbst einen Mittelwert bilden.'
        : 'Ein Kanal wird durch 0 ersetzt. Die Helligkeit bleibt, die Farbe ist grau.';
  else
    result =
      fn === 'oklch'
        ? 'Derselbe Schritt wirkt in oklch bei jedem Farbton ähnlich stark.'
        : fn === 'hsl'
          ? 'Derselbe Schritt wirkt in hsl je nach Farbton verschieden stark.'
          : 'Jeder Kanal steigt um 40. Wie viel heller das wirkt, hängt von der Farbe ab.';

  return (
    <MiniPlayground
      title="Welche Zahl steckt hinter l, h oder r?"
      task="Wähle eine Änderung und vergleich die Funktionen."
      onReset={() => {
        setFn('oklch');
        setOp('lighter');
      }}
      controls={
        <>
          <Segmented label="Funktion" value={fn} options={FNS} onChange={setFn} />
          <Select label="Änderung" value={op} options={OP_OPTIONS} onChange={setOp} />
        </>
      }
      result={result}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'Messwert',
          content: (
            <>
              <p>
                Berechnete Farbe: <code>{m ? (m.valid ? m.value : 'ungültig, verworfen') : '…'}</code>
              </p>
              <p>{RANGES[fn]}</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Ausgangsfarbe und Ergebnis"
        html={REL_HTML}
        css={`${SWATCHES}\n.origin{background:${ORIGIN};background:oklch(from ${ORIGIN} l c h)}\n${css}`}
        minHeight={104}
        onRender={onRender}
      />
      <Facts
        items={[
          {
            label: <>Kanäle von {ORIGIN}</>,
            value: channels ? CHANNELS[fn].map((c, i) => `${c} = ${num(channels[i])}`).join(', ') : '…',
          },
          { label: 'Eingesetzt', value: fn === 'rgb' && SHORT_RGB[op] ? SHORT_RGB[op] : <code>{EXPR[op][fn]}</code> },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. light-dark() und color-scheme ---------- */

type Outer = 'normal' | 'light' | 'dark' | 'light dark';
type Inner = 'inherit' | 'light' | 'dark';
const OUTER_OPTIONS = (['light dark', 'light', 'dark', 'normal'] as const).map((v) => ({ value: v, label: v }));
const INNER_OPTIONS = [
  { value: 'inherit' as const, label: 'nichts (erbt)' },
  { value: 'light' as const, label: 'light' },
  { value: 'dark' as const, label: 'dark' },
];
const LD_HTML = `<div class="outer">
  <p class="inner">.inner: light-dark()</p>
  <p class="system">.system: Canvas</p>
</div>`;
const LD_VISUAL = `.outer{padding:8px;border:2px dashed #b9a5c4;border-radius:10px}
.outer p{margin:0;padding:8px 12px;border-radius:8px;font:13px/1.4 ui-monospace,monospace}
.outer p+p{margin-top:8px}
.outer p{box-shadow:inset 0 0 0 1px #b9a5c4}`;
const DARK_TEXT = 'rgb(244, 238, 247)';

export function LightDarkDemo() {
  const [outer, setOuter] = useState<Outer>('light dark');
  const [inner, setInner] = useState<Inner>('inherit');
  const [m, setM] = useState<{ scheme: string; color: string; canvas: string; prefersDark: boolean } | null>(null);
  const css = `.outer {
  color-scheme: ${outer};
}

.inner {${inner !== 'inherit' ? `\n  color-scheme: ${inner};` : ''}
  color: light-dark(#1e1226, #f4eef7);
  background-color: light-dark(#ffffff, #2a1a35);
}

.system {
  color: CanvasText;
  background-color: Canvas;
}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const i = doc.querySelector('.inner');
    const s = doc.querySelector('.system');
    if (!win || !i || !s) return;
    const cs = win.getComputedStyle(i);
    setM({
      scheme: cs.colorScheme,
      color: cs.color,
      canvas: win.getComputedStyle(s).backgroundColor,
      prefersDark: win.matchMedia('(prefers-color-scheme: dark)').matches,
    });
  }, []);

  let result: ReactNode = WAIT;
  if (m) {
    const scheme = inner === 'inherit' ? outer : inner;
    const why: Record<Outer, string> = {
      'light dark': `Beide Schemata sind erlaubt. Dein System entscheidet, es steht auf ${m.prefersDark ? 'dunkel' : 'hell'}.`,
      dark: 'Nur dark ist erlaubt, egal was dein System sagt.',
      light: 'Nur light ist erlaubt, egal was dein System sagt.',
      normal: 'Bei normal gilt das Schema der Seite. Die Vorschau steht auf light.',
    };
    result = (
      <>
        <code>.inner</code> nimmt die {m.color === DARK_TEXT ? 'zweite, dunkle' : 'erste, helle'} Variante. {why[scheme]}
      </>
    );
  }

  return (
    <MiniPlayground
      title="light-dark() hängt am color-scheme"
      task="Stell .outer auf dark. Hol .inner danach allein auf light zurück."
      onReset={() => {
        setOuter('light dark');
        setInner('inherit');
      }}
      controls={
        <>
          <Select label="color-scheme an .outer" value={outer} options={OUTER_OPTIONS} onChange={setOuter} />
          <Segmented label="color-scheme an .inner" value={inner} options={INNER_OPTIONS} onChange={setInner} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: 'color-scheme von .inner', value: m.scheme },
                { label: 'color von .inner', value: m.color },
                { label: 'Canvas in .system', value: m.canvas },
                { label: 'System bevorzugt dunkel', value: m.prefersDark ? 'ja' : 'nein' },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: light-dark() und Canvas" html={LD_HTML} css={`${LD_VISUAL}\n${css}`} minHeight={130} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. round(), mod() und rem() ---------- */

type MathFn = 'nearest' | 'up' | 'down' | 'to-zero' | 'mod' | 'rem';
const MATH: Record<MathFn, { label: string; call: string }> = {
  mod: { label: 'mod(A, B)', call: 'mod(' },
  rem: { label: 'rem(A, B)', call: 'rem(' },
  nearest: { label: 'round(A, B)', call: 'round(' },
  up: { label: 'round(up, A, B)', call: 'round(up, ' },
  down: { label: 'round(down, A, B)', call: 'round(down, ' },
  'to-zero': { label: 'round(to-zero, A, B)', call: 'round(to-zero, ' },
};
const MATH_OPTIONS = (Object.keys(MATH) as MathFn[]).map((v) => ({ value: v, label: MATH[v].label }));
// Darstellung: 1px im Ausdruck sind 5px auf dem Strahl
const SCALE = 5;
const ZERO = 130;
const MATH_HTML = `<div class="line">
  <div class="ruler"></div>
  ${[-20, -10, 0, 10, 20].map((n) => `<span class="tick" style="left:${ZERO + n * SCALE}px">${n}</span>`).join('')}
  <span class="dot dot-a">A</span>
  <span class="dot dot-r">=</span>
  <div class="result"></div>
</div>`;

export function MathFunctionsDemo() {
  const [fn, setFn] = useState<MathFn>('mod');
  const [a, setA] = useState(-18);
  const [b, setB] = useState(5);
  const [value, setValue] = useState<string | null>(null);
  const expr = `${MATH[fn].call}${a}px, ${b}px)`;
  const css = `.result {
  margin-left: ${expr};
}`;
  const visual = `body{padding:8px 0}
.line{position:relative;width:${2 * ZERO}px;height:88px;margin:0 auto}
.ruler{position:absolute;left:0;right:0;top:25px;height:14px;border-bottom:2px solid #5b4a63;background:linear-gradient(to right,#8a7a92 1px,transparent 1px) ${ZERO}px 0/${b * SCALE}px 100%}
.tick{position:absolute;top:46px;transform:translateX(-50%);font:12px/1 ui-monospace,monospace;color:#5b4a63}
.dot{position:absolute;width:22px;height:22px;margin-left:-11px;border-radius:50%;font:700 13px/22px system-ui,sans-serif;text-align:center;color:#fff}
.dot-a{top:0;left:${ZERO + a * SCALE}px;background:#c21366}
.dot-r{top:64px;left:calc(${ZERO}px + ${expr} * ${SCALE});background:#2f5fb3}
.result{height:0}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('.result');
    if (win && el) setValue(win.getComputedStyle(el).marginLeft);
  }, []);

  const q = a / b;
  const tie = Math.abs(Math.abs(q % 1) - 0.5) < 1e-9;
  const why: Record<MathFn, string> = {
    nearest: tie ? 'A liegt genau in der Mitte. Dann gewinnt das obere Vielfache.' : 'Das ist das nächste Vielfache von B.',
    up: 'Das ist das nächste Vielfache von B nach rechts.',
    down: 'Das ist das nächste Vielfache von B nach links.',
    'to-zero': 'Das ist das nächste Vielfache von B in Richtung 0.',
    mod: 'Der Rest hat das Vorzeichen von B.',
    rem: 'Der Rest hat das Vorzeichen von A, wie % in JavaScript.',
  };

  return (
    <MiniPlayground
      title="Runden und Reste auf dem Zahlenstrahl"
      task="Lass A im Minus und vergleich mod() mit rem()."
      onReset={() => {
        setFn('mod');
        setA(-18);
        setB(5);
      }}
      controls={
        <>
          <Select label="Funktion" value={fn} options={MATH_OPTIONS} onChange={setFn} />
          <Slider label="A" value={a} min={-20} max={20} step={0.5} unit="px" onChange={setA} />
          <Slider label="B (Abstand der Striche)" value={b} min={1} max={8} unit="px" onChange={setB} />
        </>
      }
      result={
        <>
          <code>{expr}</code> ergibt <strong>{value ?? '…'}</strong>. {why[fn]}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Zahlenstrahl mit A und dem Ergebnis" html={MATH_HTML} css={`${visual}\n${css}`} minHeight={104} onRender={onRender} />
    </MiniPlayground>
  );
}
