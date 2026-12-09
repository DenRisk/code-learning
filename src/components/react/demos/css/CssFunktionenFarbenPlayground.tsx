'use client';

import { useCallback, useState } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/css-funktionen-farben.css';

/* ------------------------------------------------------------------------------------------ */
/* Farbmathematik nach dem Beispielcode aus CSS Color 4 (§18, Matrizen von dort übernommen)    */
/* ------------------------------------------------------------------------------------------ */

type V3 = [number, number, number];
const mul = (m: number[][], v: V3): V3 => [0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]) as V3;
const toLin = (c: number) => {
  const a = Math.abs(c);
  return a <= 0.04045 ? c / 12.92 : Math.sign(c) * ((a + 0.055) / 1.055) ** 2.4;
};
const LIN_TO_XYZ = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_TO_LMS = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_TO_OKLAB = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.42859224204858, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];

const srgbToOklab = (rgb: V3): V3 =>
  mul(LMS_TO_OKLAB, mul(XYZ_TO_LMS, mul(LIN_TO_XYZ, rgb.map(toLin) as V3)).map(Math.cbrt) as V3);
const labToLch = ([l, a, b]: V3): V3 => {
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [l, Math.hypot(a, b), h];
};
const mod360 = (h: number) => ((h % 360) + 360) % 360;

/** sRGB (0–1) nach HSL (h in Grad, s und l 0–100), wie im Beispielcode von CSS Color 4 */
function srgbToHsl([r, g, b]: V3): V3 {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (min + max) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l === 0 || l === 1 ? 0 : (max - l) / Math.min(l, 1 - l);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}
function hslToSrgb([h, s, l]: V3): V3 {
  const hue = mod360(h);
  const sat = s / 100;
  const light = l / 100;
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const a = sat * Math.min(light, 1 - light);
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
const hexToSrgb = (hex: string): V3 => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Zahlen so kurz wie Chrome sie ausgibt: höchstens 6 gültige Stellen */
const fmt4 = (n: number) => (Math.abs(n) < 5e-5 ? '0' : String(Number(n.toPrecision(4))));
const fmt = (n: number) => (Math.abs(n) < 5e-7 ? '0' : String(Number(n.toPrecision(6))));

interface ParsedColor {
  fn: string;
  c: V3;
  alpha: number;
}
/** Liest die Serialisierung aus getComputedStyle: color(srgb …), color(srgb-linear …), oklab(), oklch(), rgb() */
function parseColor(s: string): ParsedColor | null {
  const t = s.trim();
  const m = /^(?:color\((srgb|srgb-linear)\s+|(oklab|oklch)\()([^)]*)\)$/.exec(t);
  if (m) {
    const [ch, al] = m[3].split('/');
    const n = ch.trim().split(/\s+/).map(Number);
    return { fn: m[1] ?? m[2], c: [n[0], n[1], n[2]], alpha: al ? Number(al) : 1 };
  }
  const r = /^rgba?\(([^)]*)\)$/.exec(t);
  if (r) {
    const n = r[1].split(',').map(Number);
    return { fn: 'srgb', c: [n[0] / 255, n[1] / 255, n[2] / 255], alpha: n.length > 3 ? n[3] : 1 };
  }
  return null;
}
const serialize = ({ fn, c, alpha }: ParsedColor) => {
  const body = c.map(fmt).join(' ');
  const a = alpha < 1 ? ` / ${fmt(alpha)}` : '';
  return fn === 'oklab' || fn === 'oklch' ? `${fn}(${body}${a})` : `color(${fn} ${body}${a})`;
};
/** Vergleich mit Toleranz. Farbton modulo 360, bei Chroma fast 0 egal. */
function sameColor(a: ParsedColor, b: ParsedColor) {
  if (a.fn !== b.fn || Math.abs(a.alpha - b.alpha) > 0.003) return false;
  return a.c.every((v, i) => {
    if (a.fn === 'oklch' && i === 2) {
      const d = Math.abs(mod360(v - b.c[2] + 180) - 180);
      return d < 0.3 || b.c[1] < 1e-4;
    }
    return Math.abs(v - b.c[i]) < 0.002;
  });
}

const CHECKER = `.chk{background:conic-gradient(#d9cde0 25%,#fff 0 50%,#d9cde0 0 75%,#fff 0) 0 0/14px 14px;border-radius:10px}`;
const SWATCHES = `.row{display:flex;gap:10px;flex-wrap:wrap}
figure{margin:0;flex:1 1 70px;min-width:70px}
figcaption{margin-top:4px;font:12px/1.3 ui-monospace,monospace;color:#5b4a63}
.sw{height:64px;border-radius:10px;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .12)}
${CHECKER}`;

/* ------------------------------------------------------------------------------------------ */
/* 1. color-mix(): Prozente, Normalisierung, Farbraum, Farbton-Weg                            */
/* ------------------------------------------------------------------------------------------ */

type Pair = 'by' | 'pb';
type Space = 'srgb' | 'srgb-linear' | 'oklab' | 'oklch' | 'hsl';
type HueM = 'shorter' | 'longer' | 'increasing' | 'decreasing';

const PAIRS: Record<Pair, { label: string; a: string; b: string; ha: string; hb: string }> = {
  by: { label: 'blue und yellow', a: 'blue', b: 'yellow', ha: '#0000ff', hb: '#ffff00' },
  pb: { label: '#c21366 und #2f5fb3', a: '#c21366', b: '#2f5fb3', ha: '#c21366', hb: '#2f5fb3' },
};
const SPACES: { value: Space; label: string }[] = [
  { value: 'srgb', label: 'in srgb' },
  { value: 'srgb-linear', label: 'in srgb-linear' },
  { value: 'oklab', label: 'in oklab' },
  { value: 'oklch', label: 'in oklch' },
  { value: 'hsl', label: 'in hsl' },
];
const HUES: { value: HueM; label: string }[] = [
  { value: 'shorter', label: 'shorter (Standard)' },
  { value: 'longer', label: 'longer hue' },
  { value: 'increasing', label: 'increasing hue' },
  { value: 'decreasing', label: 'decreasing hue' },
];
const HUE_INDEX: Partial<Record<Space, number>> = { oklch: 2, hsl: 0 };

function toSpace(rgb: V3, s: Space): V3 {
  if (s === 'srgb') return rgb;
  if (s === 'srgb-linear') return rgb.map(toLin) as V3;
  if (s === 'oklab') return srgbToOklab(rgb);
  if (s === 'oklch') return labToLch(srgbToOklab(rgb));
  return srgbToHsl(rgb);
}
/** Farbton-Korrektur vor dem Mischen, CSS Color 4 §13.6 */
function fixHue(h1: number, h2: number, m: HueM): [number, number] {
  const d = h2 - h1;
  if (m === 'shorter') {
    if (d > 180) h1 += 360;
    else if (d < -180) h2 += 360;
  } else if (m === 'longer') {
    if (d > 0 && d < 180) h1 += 360;
    else if (d > -180 && d <= 0) h2 += 360;
  } else if (m === 'increasing') {
    if (h2 < h1) h2 += 360;
  } else if (h1 < h2) h1 += 360;
  return [h1, h2];
}
/** Prozentangaben normalisieren (CSS Color 5 §3.2/§3.3, MDN) */
function normalize(p1: number | null, p2: number | null) {
  const a = p1 ?? (p2 === null ? 50 : 100 - p2);
  const b = p2 ?? (p1 === null ? 50 : 100 - p1);
  const sum = a + b;
  if (sum === 0) return { a: 0.5, b: 0.5, alpha: 0, sum };
  return { a: a / sum, b: b / sum, alpha: Math.min(1, sum / 100), sum };
}
function expectedMix(pair: Pair, space: Space, hue: HueM, wa: number, wb: number, alpha: number): ParsedColor {
  const ca = toSpace(hexToSrgb(PAIRS[pair].ha), space);
  const cb = toSpace(hexToSrgb(PAIRS[pair].hb), space);
  const hi = HUE_INDEX[space];
  if (hi !== undefined) [ca[hi], cb[hi]] = fixHue(ca[hi], cb[hi], hue);
  const mix = ca.map((v, i) => v * wa + cb[i] * wb) as V3;
  if (hi !== undefined) mix[hi] = mod360(mix[hi]);
  if (space === 'hsl') return { fn: 'srgb', c: hslToSrgb(mix), alpha };
  return { fn: space, c: mix, alpha };
}

const pct = (x: number) => `${fmt(x * 100)} %`;
const MIX_HTML = `<div class="row">
  <figure><div class="sw c1"></div><figcaption>Farbe 1</figcaption></figure>
  <figure><div class="chk"><div class="sw result"></div></div><figcaption>Ergebnis</figcaption></figure>
  <figure><div class="sw c2"></div><figcaption>Farbe 2</figcaption></figure>
</div>
<div class="strip"><span class="mark"></span></div>
<p class="cap">Verlauf von Farbe 1 nach Farbe 2 im selben Farbraum. Der Strich zeigt den Anteil von Farbe 2.</p>`;

interface MixMeasured {
  css: string;
  value: string;
  valid: boolean;
}

export function ColorMixPlayground() {
  const [pair, setPair] = useState<Pair>('by');
  const [space, setSpace] = useState<Space>('srgb');
  const [hue, setHue] = useState<HueM>('shorter');
  const [useP1, setUseP1] = useState(false);
  const [p1, setP1] = useState(30);
  const [useP2, setUseP2] = useState(false);
  const [p2, setP2] = useState(30);
  const [m, setM] = useState<MixMeasured | null>(null);

  const polar = HUE_INDEX[space] !== undefined;
  const hm = polar ? hue : 'shorter';
  const method = `in ${space}${hm !== 'shorter' ? ` ${hm} hue` : ''}`;
  const P = PAIRS[pair];
  const expr = `color-mix(${method}, ${P.a}${useP1 ? ` ${p1}%` : ''}, ${P.b}${useP2 ? ` ${p2}%` : ''})`;
  const n = normalize(useP1 ? p1 : null, useP2 ? p2 : null);
  const css = `.result {
  background-color: ${expr};
}`;
  const visual = `${SWATCHES}
.c1{background:${P.a}}.c2{background:${P.b}}
.strip{position:relative;height:26px;margin-top:12px;border-radius:8px;background:linear-gradient(to right ${method},${P.a},${P.b})}
.mark{position:absolute;top:-4px;bottom:-4px;left:${fmt(n.b * 100)}%;width:3px;margin-left:-1.5px;background:#1e1226;box-shadow:0 0 0 1.5px #fff}
.cap{margin:6px 0 0;font-size:12px;color:#5b4a63}`;
  const fullCss = `${visual}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('.result');
    if (!win || !el) return;
    const text = doc.getElementById('pg-css')?.textContent ?? '';
    const decl = /background-color: (.*);\n\}$/.exec(text)?.[1] ?? '';
    setM({ css: text, value: win.getComputedStyle(el).backgroundColor, valid: win.CSS.supports('color', decl) });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const exp = expectedMix(pair, space, hm, n.a, n.b, n.alpha);
  const got = fresh ? parseColor(fresh.value) : null;
  const match = !!got && sameColor(got, exp);

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'background-color (gemessen)', value: fresh.valid ? fresh.value : 'ungültig, verworfen' },
        { label: 'eigene Rechnung', value: serialize(exp), hint: 'nach CSS Color 4/5' },
        { label: 'Anteile nach Normalisierung', value: `${pct(n.a)} + ${pct(n.b)}` },
        {
          label: 'Alpha-Faktor',
          value: fmt(n.alpha),
          hint: n.sum < 100 ? 'Summe unter 100 %' : 'Summe mindestens 100 %',
        },
      ]
    : [];

  let why: string;
  if (!useP1 && !useP2) why = 'Ohne Prozentangaben bekommt jede Farbe 50 %.';
  else if (useP1 !== useP2) why = 'Fehlt eine Angabe, ist sie 100 % minus die andere. Die Summe ist damit immer 100 %.';
  else if (n.sum === 0)
    why =
      'Beide 0 %: Laut Editor’s Draft von CSS Color 5 wird 50 zu 50 gemischt und Alpha ist 0, das Ergebnis ist durchsichtig. MDN nennt den Fall noch ungültig. Was dein Browser macht, steht oben.';
  else if (n.sum === 100) why = 'Die Summe ist genau 100 %. Nichts wird umgerechnet.';
  else if (n.sum > 100)
    why = `Summe ${n.sum} %: Beide Anteile werden auf 100 % skaliert (Anteil geteilt durch Summe). Das Ergebnis bleibt deckend.`;
  else
    why = `Summe ${n.sum} %: Die Anteile werden auf 100 % skaliert, und das Ergebnis bekommt Alpha ${fmt(n.alpha)}. Das wirkt wie zusätzlich ${100 - n.sum} % transparent.`;
  const spaceWhy: Record<Space, string> = {
    srgb: 'In srgb mischt der Browser die gamma-kodierten Kanäle. Blau und Gelb ergeben dort Grau, und die Mitte ist oft dunkler als erwartet.',
    'srgb-linear': 'In srgb-linear mischt der Browser physikalisches Licht. Die Mitte wird heller als in srgb.',
    oklab:
      'In oklab (Standard, wenn du keinen Raum angibst) ist die Helligkeit wahrnehmungsnah verteilt. Kein Farbton wird übersprungen, Buntheit kann in der Mitte etwas sinken.',
    oklch:
      'In oklch werden Helligkeit, Chroma und Farbton getrennt gemischt. Der Farbton wandert über den Farbkreis, deshalb kann ein ganz neuer Ton entstehen.',
    hsl: 'In hsl wird der Farbton wie in oklch über den Farbkreis gemischt, aber mit der ungleichmäßigen HSL-Helligkeit. Ausgegeben wird das Ergebnis als color(srgb …).',
  };

  return (
    <Playground
      title="color-mix() nachgerechnet"
      task={
        <p>
          Schalte Prozentangaben ein und such die Fälle „Summe über 100 %“, „Summe unter 100 %“ und „beide 0 %“. Wechsle
          dann den Farbraum. Bei <code>oklch</code> und <code>hsl</code> kannst du den Weg über den Farbkreis wählen.
        </p>
      }
      onReset={() => {
        setPair('by');
        setSpace('srgb');
        setHue('shorter');
        setUseP1(false);
        setUseP2(false);
        setP1(30);
        setP2(30);
      }}
      controls={
        <>
          <Select
            label="Farben"
            value={pair}
            options={(Object.keys(PAIRS) as Pair[]).map((v) => ({ value: v, label: PAIRS[v].label }))}
            onChange={setPair}
          />
          <Select label="Farbraum" value={space} options={SPACES} onChange={setSpace} />
          {polar && <Select label="Farbton-Weg" value={hue} options={HUES} onChange={setHue} />}
          <Toggle label="Prozent für Farbe 1" checked={useP1} onChange={setUseP1} />
          {useP1 && <Slider label="Anteil Farbe 1" value={p1} min={0} max={100} step={5} unit="%" onChange={setP1} />}
          <Toggle label="Prozent für Farbe 2" checked={useP2} onChange={setUseP2} />
          {useP2 && <Slider label="Anteil Farbe 2" value={p2} min={0} max={100} step={5} unit="%" onChange={setP2} />}
        </>
      }
      preview={
        <LivePreview title="Vorschau: color-mix()" html={MIX_HTML} css={fullCss} minHeight={170} onRender={onRender} />
      }
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="cfn-verdict">{why}</p>
            <p className="cfn-verdict">{spaceWhy[space]}</p>
            {fresh.valid && (
              <p className="cfn-verdict">
                {match ? (
                  <span className="cfn-ok">Messung und eigene Rechnung stimmen überein.</span>
                ) : (
                  <span className="cfn-warn" role="status">
                    Messung und eigene Rechnung weichen ab. Maßgeblich ist, was dein Browser misst.
                  </span>
                )}
              </p>
            )}
          </>
        ) : null
      }
      code={[{ lang: 'css', code: css }]}
      note={
        <>
          Gemessen mit <code>getComputedStyle(el).backgroundColor</code> in der Vorschau. Die eigene Rechnung nutzt die
          Umrechnungen aus dem Beispielcode von CSS Color 4 und vergleicht mit einer Toleranz von 0,002 je Kanal. Der
          Verlauf darunter ist ein echter <code>linear-gradient()</code> im selben Farbraum.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Relative Farben: Kanäle als Zahlen, calc() darauf                                       */
/* ------------------------------------------------------------------------------------------ */

type Origin = 'pink' | 'purple' | 'hsl';
type Fn = 'rgb' | 'hsl' | 'oklch';
type Op = 'same' | 'lighter' | 'alpha' | 'turn' | 'grey' | 'double' | 'percent';

const ORIGINS: Record<Origin, { css: string; rgb: V3 }> = {
  pink: { css: '#c21366', rgb: hexToSrgb('#c21366') },
  purple: { css: 'rebeccapurple', rgb: hexToSrgb('#663399') },
  hsl: { css: 'hsl(200 80% 40%)', rgb: hslToSrgb([200, 80, 40]) },
};
const CHANNELS: Record<Fn, [string, string, string]> = {
  rgb: ['r', 'g', 'b'],
  hsl: ['h', 's', 'l'],
  oklch: ['l', 'c', 'h'],
};
const RANGES: Record<Fn, string> = {
  rgb: 'r, g und b sind Zahlen von 0 bis 255',
  hsl: 'h ist eine Zahl in Grad, s und l sind Zahlen von 0 bis 100',
  oklch: 'l ist eine Zahl von 0 bis 1, c meist 0 bis 0.4, h eine Zahl in Grad',
};

interface OpDef {
  label: string;
  expr: Record<Fn, string>;
  /** null: Ausdruck ungültig */
  calc: (ch: V3, fn: Fn) => V3 | null;
  alpha?: number;
}
const OPS: Record<Op, OpDef> = {
  same: { label: 'Unverändert', expr: { rgb: 'r g b', hsl: 'h s l', oklch: 'l c h' }, calc: (c) => c },
  lighter: {
    label: 'Heller',
    expr: { rgb: 'calc(r + 40) calc(g + 40) calc(b + 40)', hsl: 'h s calc(l + 15)', oklch: 'calc(l + 0.15) c h' },
    calc: ([a, b, c], fn) =>
      fn === 'rgb' ? [a + 40, b + 40, c + 40] : fn === 'hsl' ? [a, b, c + 15] : [a + 0.15, b, c],
  },
  alpha: {
    label: 'Halbe Deckkraft',
    expr: { rgb: 'r g b / calc(alpha / 2)', hsl: 'h s l / calc(alpha / 2)', oklch: 'l c h / calc(alpha / 2)' },
    calc: (c) => c,
    alpha: 0.5,
  },
  turn: {
    label: 'Gegenfarbe (rgb: invertiert)',
    expr: { rgb: 'calc(255 - r) calc(255 - g) calc(255 - b)', hsl: 'calc(h + 180) s l', oklch: 'l c calc(h + 180)' },
    calc: ([a, b, c], fn) =>
      fn === 'rgb' ? [255 - a, 255 - b, 255 - c] : fn === 'hsl' ? [a + 180, b, c] : [a, b, c + 180],
  },
  grey: {
    label: 'Ohne Farbigkeit',
    expr: {
      rgb: 'calc((r + g + b) / 3) calc((r + g + b) / 3) calc((r + g + b) / 3)',
      hsl: 'h 0 l',
      oklch: 'l 0 h',
    },
    calc: ([a, b, c], fn) => {
      if (fn === 'rgb') {
        const avg = (a + b + c) / 3;
        return [avg, avg, avg];
      }
      return fn === 'hsl' ? [a, 0, c] : [a, 0, c];
    },
  },
  double: {
    label: 'Kanal verdoppeln (über den Bereich)',
    expr: { rgb: 'calc(r * 2) g b', hsl: 'h calc(s * 2) l', oklch: 'calc(l * 2) c h' },
    calc: ([a, b, c], fn) => (fn === 'hsl' ? [a, b * 2, c] : [a * 2, b, c]),
  },
  percent: {
    label: 'Prozent statt Zahl (Fehler)',
    expr: { rgb: 'calc(r + 10%) g b', hsl: 'h s calc(l + 10%)', oklch: 'calc(l + 10%) c h' },
    calc: () => null,
  },
};

function channelsOf(rgb: V3, fn: Fn): V3 {
  if (fn === 'rgb') return rgb.map((v) => v * 255) as V3;
  if (fn === 'hsl') return srgbToHsl(rgb);
  return labToLch(srgbToOklab(rgb));
}
/** Was getComputedStyle laut CSS Color 5 §11.3 liefern sollte: rgb und hsl als color(srgb …), oklch als oklch() */
function expectedRelative(ch: V3, fn: Fn, alpha: number): ParsedColor {
  if (fn === 'rgb') return { fn: 'srgb', c: ch.map((v) => v / 255) as V3, alpha };
  if (fn === 'hsl') return { fn: 'srgb', c: hslToSrgb(ch), alpha };
  // oklch: Lightness wird laut CSS Color 4 auf 0 bis 1 begrenzt
  return { fn: 'oklch', c: [Math.min(1, Math.max(0, ch[0])), Math.max(0, ch[1]), mod360(ch[2])], alpha };
}

const REL_HTML = `<div class="row">
  <figure><div class="sw origin"></div><figcaption>Ursprung</figcaption></figure>
  <figure><div class="chk"><div class="sw result"></div></div><figcaption>Ergebnis</figcaption></figure>
</div>`;

interface RelMeasured {
  css: string;
  value: string;
  valid: boolean;
}

export function RelativeColorPlayground() {
  const [origin, setOrigin] = useState<Origin>('pink');
  const [fn, setFn] = useState<Fn>('oklch');
  const [op, setOp] = useState<Op>('lighter');
  const [m, setM] = useState<RelMeasured | null>(null);

  const O = ORIGINS[origin];
  const D = OPS[op];
  const expr = `${fn}(from ${O.css} ${D.expr[fn]})`;
  const css = `.result {
  background-color: ${expr};
}`;
  const fullCss = `${SWATCHES}\n.origin{background:${O.css}}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('.result');
    if (!win || !el) return;
    const text = doc.getElementById('pg-css')?.textContent ?? '';
    const decl = /background-color: (.*);\n\}$/.exec(text)?.[1] ?? '';
    setM({ css: text, value: win.getComputedStyle(el).backgroundColor, valid: win.CSS.supports('color', decl) });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const src = channelsOf(O.rgb, fn);
  const out = D.calc([...src] as V3, fn);
  const alpha = D.alpha ?? 1;
  const exp = out ? expectedRelative(out, fn, alpha) : null;
  const got = fresh && fresh.valid ? parseColor(fresh.value) : null;
  const match = exp && got ? sameColor(got, exp) : !exp && fresh ? !fresh.valid : false;
  const names = CHANNELS[fn];

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'background-color (gemessen)', value: fresh.valid ? fresh.value : 'ungültig, verworfen' },
        { label: 'eigene Rechnung', value: exp ? serialize(exp) : 'ungültig' },
        { label: 'CSS.supports(…)', value: String(fresh.valid), hint: 'Parst der Browser den Ausdruck?' },
      ]
    : [];

  return (
    <Playground
      title="Relative Farben: Kanäle lesen und ändern"
      task={
        <p>
          Wähle Ursprungsfarbe, Funktion und Änderung. Die Tabelle zeigt, welche Zahlen hinter <code>r</code>,{' '}
          <code>l</code> oder <code>h</code> stecken. Probier auch „Prozent statt Zahl“ und „Kanal verdoppeln“.
        </p>
      }
      onReset={() => {
        setOrigin('pink');
        setFn('oklch');
        setOp('lighter');
      }}
      controls={
        <>
          <Select
            label="Ursprungsfarbe (from)"
            value={origin}
            options={(Object.keys(ORIGINS) as Origin[]).map((v) => ({ value: v, label: ORIGINS[v].css }))}
            onChange={setOrigin}
          />
          <Select
            label="Funktion"
            value={fn}
            options={[
              { value: 'rgb', label: 'rgb(from …)' },
              { value: 'hsl', label: 'hsl(from …)' },
              { value: 'oklch', label: 'oklch(from …)' },
            ]}
            onChange={setFn}
          />
          <Select
            label="Änderung"
            value={op}
            options={(Object.keys(OPS) as Op[]).map((v) => ({ value: v, label: OPS[v].label }))}
            onChange={setOp}
          />
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: relative Farbe"
          html={REL_HTML}
          css={fullCss}
          minHeight={110}
          onRender={onRender}
        />
      }
      aside={
        <>
          <p className="cfn-range">{RANGES[fn]}.</p>
          <div className="cfn-table-wrap" tabIndex={0} role="region" aria-label="Kanalwerte als Tabelle">
            <table className="cfn-table">
              <caption>Kanalwerte (eigene Rechnung, gerundet)</caption>
              <thead>
                <tr>
                  <th scope="col">Farbe</th>
                  {names.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                  <th scope="col">alpha</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Ursprung</th>
                  {src.map((v, i) => (
                    <td key={i}>{fmt4(v)}</td>
                  ))}
                  <td>1</td>
                </tr>
                <tr>
                  <th scope="row">Ergebnis</th>
                  {out ? (
                    <>
                      {out.map((v, i) => (
                        <td key={i}>{fmt4(v)}</td>
                      ))}
                      <td>{fmt(alpha)}</td>
                    </>
                  ) : (
                    <td colSpan={4}>ungültig</td>
                  )}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      }
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="cfn-verdict">
              {op === 'percent' ? (
                <>
                  Die Kanal-Schlüsselwörter sind <strong>Zahlen</strong>. Eine Zahl plus Prozent geht in{' '}
                  <code>calc()</code> nicht, der Browser verwirft die ganze Deklaration beim Parsen. Richtig wäre z.B.{' '}
                  <code>{fn === 'oklch' ? 'calc(l + 0.1)' : fn === 'hsl' ? 'calc(l + 10)' : 'calc(r + 25.5)'}</code>.
                </>
              ) : op === 'double' ? (
                fn === 'oklch' ? (
                  <>
                    <code>calc(l * 2)</code> ergäbe mehr als 1. Die Lightness von <code>oklch()</code> wird laut CSS
                    Color 4 auf 0 bis 1 begrenzt, das Ergebnis ist Weiß mit Restchroma.
                  </>
                ) : (
                  <>
                    Laut CSS Color 5 werden Kanäle relativer Farben nicht begrenzt. Der berechnete Wert enthält einen
                    Kanal über 1 {fn === 'hsl' ? 'oder unter 0 ' : ''}(außerhalb von sRGB). Erst beim Anzeigen wird er
                    in den darstellbaren Bereich gebracht.
                  </>
                )
              ) : op === 'turn' && fn === 'rgb' ? (
                <>In rgb gibt es keinen Farbton. 255 minus Kanal invertiert die Farbe.</>
              ) : op === 'alpha' ? (
                <>
                  <code>alpha</code> ist der Alphakanal des Ursprungs als Zahl (hier 1). Lässt du ihn weg, übernimmt das
                  Ergebnis den Alpha des Ursprungs.
                </>
              ) : (
                <>
                  Der Browser rechnet die Ursprungsfarbe in den Raum der Funktion um und setzt die Kanäle als Zahlen
                  ein.{' '}
                  {fn === 'oklch'
                    ? 'In oklch ändert eine Lightness-Verschiebung die wahrgenommene Helligkeit für jeden Farbton ähnlich stark.'
                    : fn === 'hsl'
                      ? 'In hsl wirkt dieselbe Änderung je nach Farbton verschieden stark.'
                      : 'In rgb ändert +40 jeden Kanal gleich, die wahrgenommene Helligkeit aber nicht gleichmäßig.'}
                </>
              )}
            </p>
            <p className="cfn-verdict">
              {match ? (
                <span className="cfn-ok">Messung und eigene Rechnung stimmen überein.</span>
              ) : (
                <span className="cfn-warn" role="status">
                  Messung und eigene Rechnung weichen ab. Maßgeblich ist, was dein Browser misst.
                </span>
              )}
            </p>
          </>
        ) : null
      }
      code={[{ lang: 'css', code: css }]}
      note={
        <>
          Gemessen mit <code>getComputedStyle()</code> und <code>CSS.supports()</code> im Fenster der Vorschau. Die
          Kanalwerte rechnet die Demo selbst mit dem Beispielcode aus CSS Color 4 aus und vergleicht mit einer Toleranz
          von 0,002 je Kanal. rgb und hsl liefern laut CSS Color 5 (§11.3) <code>color(srgb …)</code>, oklch liefert{' '}
          <code>oklch(…)</code>.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. light-dark() und color-scheme                                                           */
/* ------------------------------------------------------------------------------------------ */

type Outer = 'normal' | 'light' | 'dark' | 'light dark';
type Inner = 'inherit' | 'light' | 'dark';
const LD_HTML = `<div class="outer">
  <p class="inner">.inner: light-dark()</p>
  <p class="system">.system: Canvas und CanvasText</p>
</div>`;
const LD_VISUAL = `.outer{padding:10px;border:2px dashed #b9a5c4;border-radius:10px}
.outer p{margin:0;padding:10px 12px;border-radius:8px;font:13px/1.4 ui-monospace,monospace}
.outer p + p{margin-top:8px;box-shadow:inset 0 0 0 1px #b9a5c4}`;
const LIGHT_TEXT = 'rgb(30, 18, 38)';
const DARK_TEXT = 'rgb(244, 238, 247)';

interface LdMeasured {
  css: string;
  scheme: string;
  color: string;
  bg: string;
  canvas: string;
  prefersDark: boolean;
}

export function LightDarkPlayground() {
  const [outer, setOuter] = useState<Outer>('light dark');
  const [inner, setInner] = useState<Inner>('inherit');
  const [m, setM] = useState<LdMeasured | null>(null);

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
  const fullCss = `${LD_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const i = doc.querySelector('.inner');
    const s = doc.querySelector('.system');
    if (!win || !i || !s) return;
    const cs = win.getComputedStyle(i);
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      scheme: cs.colorScheme,
      color: cs.color,
      bg: cs.backgroundColor,
      canvas: win.getComputedStyle(s).backgroundColor,
      prefersDark: win.matchMedia('(prefers-color-scheme: dark)').matches,
    });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  let expectDark = false;
  let why = '';
  if (fresh) {
    const tokens = fresh.scheme.split(/\s+/);
    const hasL = tokens.includes('light');
    const hasD = tokens.includes('dark');
    if (hasL && hasD) {
      expectDark = fresh.prefersDark;
      why = `Das Element unterstützt beide Schemata. Dann entscheidet die Einstellung von System oder Browser: gemessen ${fresh.prefersDark ? 'dunkel' : 'hell'}.`;
    } else if (hasD) {
      expectDark = true;
      why = 'Nur dark ist erlaubt, also gilt dark, egal was das System sagt.';
    } else if (hasL) {
      why = 'Nur light ist erlaubt, also gilt light.';
    } else {
      why =
        'normal heißt laut CSS Color Adjust: Das Element folgt dem Farbschema der Seite. Die Vorschau setzt an :root color-scheme: light, also gilt hell.';
    }
  }
  const expectColor = expectDark ? DARK_TEXT : LIGHT_TEXT;
  const usedDark = fresh ? fresh.color === DARK_TEXT : false;

  const computed: ComputedValue[] = fresh
    ? [
        {
          label: 'color-scheme (.inner)',
          value: fresh.scheme,
          hint: inner === 'inherit' ? 'geerbt von .outer' : 'eigener Wert',
        },
        { label: 'color (.inner)', value: fresh.color },
        { label: 'background-color (.inner)', value: fresh.bg },
        { label: 'Canvas (.system)', value: fresh.canvas },
        {
          label: 'prefers-color-scheme: dark',
          value: String(fresh.prefersDark),
          hint: 'matchMedia im Vorschau-Fenster',
        },
      ]
    : [];

  return (
    <Playground
      title="light-dark() hängt am color-scheme"
      task={
        <p>
          Stell <code>color-scheme</code> am äußeren und am inneren Element ein. Beobachte, welche der beiden Farben{' '}
          <code>light-dark()</code> liefert und wie sich die Systemfarbe <code>Canvas</code> mitändert.
        </p>
      }
      onReset={() => {
        setOuter('light dark');
        setInner('inherit');
      }}
      controls={
        <>
          <Select
            label="color-scheme an .outer"
            value={outer}
            options={(['normal', 'light', 'dark', 'light dark'] as Outer[]).map((v) => ({ value: v, label: v }))}
            onChange={setOuter}
          />
          <Select
            label="color-scheme an .inner"
            value={inner}
            options={[
              { value: 'inherit', label: 'nichts (erbt)' },
              { value: 'light', label: 'light' },
              { value: 'dark', label: 'dark' },
            ]}
            onChange={setInner}
          />
        </>
      }
      preview={
        <LivePreview title="Vorschau: light-dark()" html={LD_HTML} css={fullCss} minHeight={150} onRender={onRender} />
      }
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="cfn-verdict">
              <strong>Gemessen: {usedDark ? 'zweite Farbe (dunkel)' : 'erste Farbe (hell)'}.</strong> {why}
            </p>
            {fresh.color !== expectColor && (
              <p className="cfn-warn" role="status">
                Erwartet war die {expectDark ? 'zweite' : 'erste'} Farbe. Dein Browser verhält sich anders. Maßgeblich
                ist, was er misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: LD_HTML },
      ]}
      note={
        <>
          Gemessen mit <code>getComputedStyle()</code> und <code>matchMedia()</code> im Fenster der Vorschau. Die
          Vorschau folgt deiner System- bzw. Browsereinstellung, nicht dem Hell/Dunkel-Schalter dieser Seite. Die
          Vorschau selbst setzt{' '}
          <code>
            :root {'{'} color-scheme: light {'}'}
          </code>
          .
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 4. round(), mod(), rem(), abs(), sign() auf dem Zahlenstrahl                               */
/* ------------------------------------------------------------------------------------------ */

type MathFn = 'nearest' | 'up' | 'down' | 'to-zero' | 'mod' | 'rem' | 'abs' | 'sign';
const MATH: Record<MathFn, { label: string; expr: string; usesB: boolean; calc: (a: number, b: number) => number }> = {
  nearest: {
    label: 'round() (nearest)',
    expr: 'round(var(--a), var(--b))',
    usesB: true,
    calc: (a, b) => Math.floor(a / b + 0.5) * b,
  },
  up: {
    label: 'round(up, …)',
    expr: 'round(up, var(--a), var(--b))',
    usesB: true,
    calc: (a, b) => Math.ceil(a / b) * b,
  },
  down: {
    label: 'round(down, …)',
    expr: 'round(down, var(--a), var(--b))',
    usesB: true,
    calc: (a, b) => Math.floor(a / b) * b,
  },
  'to-zero': {
    label: 'round(to-zero, …)',
    expr: 'round(to-zero, var(--a), var(--b))',
    usesB: true,
    calc: (a, b) => Math.trunc(a / b) * b,
  },
  mod: { label: 'mod()', expr: 'mod(var(--a), var(--b))', usesB: true, calc: (a, b) => a - b * Math.floor(a / b) },
  rem: { label: 'rem()', expr: 'rem(var(--a), var(--b))', usesB: true, calc: (a, b) => a - b * Math.trunc(a / b) },
  abs: { label: 'abs()', expr: 'abs(var(--a))', usesB: false, calc: (a) => Math.abs(a) },
  sign: { label: 'sign() × 10px', expr: 'calc(sign(var(--a)) * 10px)', usesB: false, calc: (a) => Math.sign(a) * 10 },
};
const SCALE = 5;
const ZERO = 130;
const MATH_HTML = `<div class="line">
  <div class="ruler"></div>
  <span class="tick" style="left:${ZERO - 20 * SCALE}px">-20</span><span class="tick" style="left:${ZERO - 10 * SCALE}px">-10</span><span class="tick" style="left:${ZERO}px">0</span><span class="tick" style="left:${ZERO + 10 * SCALE}px">10</span><span class="tick" style="left:${ZERO + 20 * SCALE}px">20</span>
  <span class="dot dot-a" title="A"></span>
  <span class="dot dot-r" title="Ergebnis"></span>
  <div class="result"></div>
</div>`;

export function MathFunctionsPlayground() {
  const [fn, setFn] = useState<MathFn>('nearest');
  const [a, setA] = useState(-7.5);
  const [b, setB] = useState(5);
  const [m, setM] = useState<{ css: string; value: string } | null>(null);

  const F = MATH[fn];
  const css = `.line {
  --a: ${a}px;${F.usesB ? `\n  --b: ${b}px;` : ''}
}
.result {
  margin-left: ${F.expr};
}`;
  const visual = `.line{position:relative;width:${2 * ZERO}px;height:74px;margin:4px auto 0}
.ruler{position:absolute;left:0;right:0;top:20px;height:14px;border-bottom:2px solid #5b4a63;${
    F.usesB
      ? `background:linear-gradient(to right,#8a7a92 1px,transparent 1px) ${ZERO}px 0/calc(var(--b) * ${SCALE}) 100%`
      : ''
  }}
.tick{position:absolute;top:40px;transform:translateX(-50%);font:11px/1 ui-monospace,monospace;color:#5b4a63}
.dot{position:absolute;width:12px;height:12px;margin-left:-6px;border-radius:50%}
.dot-a{top:2px;left:calc(${ZERO}px + var(--a) * ${SCALE});background:#c21366}
.dot-r{top:56px;left:calc(${ZERO}px + ${F.expr} * ${SCALE});background:#2f5fb3}
.result{height:0}`;
  const fullCss = `${visual}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const el = doc.querySelector('.result');
    if (!win || !el) return;
    setM({ css: doc.getElementById('pg-css')?.textContent ?? '', value: win.getComputedStyle(el).marginLeft });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const own = F.calc(a, b);
  const measured = fresh ? parseFloat(fresh.value) : NaN;
  const match = Math.abs(measured - own) < 0.01;
  const q = a / b;
  const tie =
    F.usesB && fn === 'nearest' && Math.abs(q - Math.round(q)) !== 0 && Math.abs(Math.abs(q % 1) - 0.5) < 1e-9;

  let why = '';
  if (fn === 'nearest')
    why = tie
      ? `A liegt genau zwischen zwei Vielfachen von B. Dann nimmt round() laut CSS Values 4 das obere (Richtung +∞), auch bei negativen Zahlen.`
      : 'round() ohne Strategie heißt nearest: das nächste Vielfache von B.';
  else if (fn === 'up') why = 'up: das nächste Vielfache von B Richtung +∞.';
  else if (fn === 'down') why = 'down: das nächste Vielfache von B Richtung −∞.';
  else if (fn === 'to-zero')
    why = 'to-zero: das nächste Vielfache von B Richtung 0. Bei negativen Zahlen ist das wie up.';
  else if (fn === 'mod')
    why = 'mod(): Der Rest hat das Vorzeichen von B. Er ist A minus das nächstkleinere Vielfache von B.';
  else if (fn === 'rem') why = 'rem(): Der Rest hat das Vorzeichen von A, wie % in JavaScript.';
  else if (fn === 'abs') why = 'abs(): Betrag, der Typ bleibt eine Länge.';
  else why = 'sign() liefert -1, 0 oder 1 als Zahl. Mal 10px wird daraus eine Länge, z.B. um eine Richtung umzudrehen.';

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'margin-left (gemessen)', value: fresh.value },
        { label: 'eigene Rechnung', value: `${fmt(own)}px` },
      ]
    : [];

  return (
    <Playground
      title="round(), mod() und rem() auf dem Zahlenstrahl"
      task={
        <p>
          Verschiebe A und B. Der pinke Punkt ist A, der blaue das Ergebnis. Vergleiche <code>mod()</code> und{' '}
          <code>rem()</code> bei negativem A, und such bei <code>round()</code> einen Fall, in dem A genau in der Mitte
          liegt.
        </p>
      }
      onReset={() => {
        setFn('nearest');
        setA(-7.5);
        setB(5);
      }}
      controls={
        <>
          <Select
            label="Funktion"
            value={fn}
            options={(Object.keys(MATH) as MathFn[]).map((v) => ({ value: v, label: MATH[v].label }))}
            onChange={setFn}
          />
          <Slider label="A (--a)" value={a} min={-20} max={20} step={0.5} unit="px" onChange={setA} />
          {F.usesB && <Slider label="B (--b)" value={b} min={1} max={8} step={1} unit="px" onChange={setB} />}
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Zahlenstrahl"
          html={MATH_HTML}
          css={fullCss}
          minHeight={110}
          onRender={onRender}
        />
      }
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="cfn-verdict">{why}</p>
            <p className="cfn-verdict">
              {match ? (
                <span className="cfn-ok">Messung und eigene Rechnung stimmen überein.</span>
              ) : (
                <span className="cfn-warn" role="status">
                  Messung und eigene Rechnung weichen ab. Maßgeblich ist, was dein Browser misst.
                </span>
              )}
            </p>
          </>
        ) : null
      }
      code={[{ lang: 'css', code: css }]}
      note={
        <>
          Gemessen mit <code>getComputedStyle(el).marginLeft</code> in der Vorschau. Die Punkte stehen mit demselben
          Ausdruck an ihrer Stelle (mal {SCALE}, damit man etwas sieht), die Striche sind die Vielfachen von B. Der
          Strahl reicht von −26 bis 26 px.
        </>
      }
    />
  );
}
