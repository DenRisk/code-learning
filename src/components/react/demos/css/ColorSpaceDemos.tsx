'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/farben.css';

// Drei kleine Demos zur Lektion „Farben und Farbräume“.
// Gemessen: Pixel aus einer 1×1-Canvas (sRGB) und getComputedStyle in der Vorschau.
// Berechnet: OKLCH → sRGB und Display P3, Clipping und Gamut-Mapping mit dem Beispielcode aus CSS Color 4.

const fmt = (n: number, d = 3) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const fmtF = (n: number, d = 2) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });

/* ---------- Umrechnung: Beispielcode aus CSS Color 4 (conversions.js) ---------- */

type V3 = [number, number, number];
type M3 = [V3, V3, V3];
const mm = (M: M3, v: V3): V3 => [
  M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
  M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
  M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
];
const map3 = (v: V3, f: (x: number) => number): V3 => [f(v[0]), f(v[1]), f(v[2])];

/** sRGB- und Display-P3-Transferfunktion (beide identisch), erweitert auf negative Werte */
const gam = (v: V3) =>
  map3(v, (x) => {
    const a = Math.abs(x);
    return a > 0.0031308 ? Math.sign(x) * (1.055 * Math.pow(a, 1 / 2.4) - 0.055) : 12.92 * x;
  });
const lin = (v: V3) =>
  map3(v, (x) => {
    const a = Math.abs(x);
    return a <= 0.04045 ? x / 12.92 : Math.sign(x) * Math.pow((a + 0.055) / 1.055, 2.4);
  });

const XYZ_TO_LIN_SRGB: M3 = [
  [12831 / 3959, -329 / 214, -1974 / 3959],
  [-851781 / 878810, 1648619 / 878810, 36519 / 878810],
  [705 / 12673, -2585 / 12673, 705 / 667],
];
const LIN_SRGB_TO_XYZ: M3 = [
  [506752 / 1228815, 87881 / 245763, 12673 / 70218],
  [87098 / 409605, 175762 / 245763, 12673 / 175545],
  [7918 / 409605, 87881 / 737289, 1001167 / 1053270],
];
const XYZ_TO_LIN_P3: M3 = [
  [446124 / 178915, -333277 / 357830, -72051 / 178915],
  [-14852 / 17905, 63121 / 35810, 423 / 17905],
  [11844 / 330415, -50337 / 660830, 316169 / 330415],
];
const OKLAB_TO_LMS: M3 = [
  [1, 0.3963377773761749, 0.2158037573099136],
  [1, -0.1055613458156586, -0.0638541728258133],
  [1, -0.0894841775298119, -1.2914855480194092],
];
const LMS_TO_XYZ: M3 = [
  [1.2268798758459243, -0.5578149944602171, 0.2813910456659647],
  [-0.0405757452148008, 1.112286803280317, -0.0717110580655164],
  [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816],
];
const XYZ_TO_LMS: M3 = [
  [0.819022437996703, 0.3619062600528904, -0.1288737815209879],
  [0.0329836539323885, 0.9292868615863434, 0.0361446663506424],
  [0.0481771893596242, 0.2642395317527308, 0.6335478284694309],
];
const LMS_TO_OKLAB: M3 = [
  [0.210454268309314, 0.7936177747023054, -0.0040720430116193],
  [1.9779985324311684, -2.4285922420485799, 0.450593709617411],
  [0.0259040424655478, 0.7827717124575296, -0.8086757549230774],
];

/** OKLCH (L 0–1, C, H in Grad) → OKLab */
const oklchToOklab = ([L, C, H]: V3): V3 => [L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180)];
const oklchToXyz = (c: V3) => mm(LMS_TO_XYZ, map3(mm(OKLAB_TO_LMS, oklchToOklab(c)), (x) => x ** 3));
/** Ungeklippt: Werte außerhalb von 0–1 heißen „außerhalb des Gamuts“ */
const oklchToSrgb = (c: V3) => gam(mm(XYZ_TO_LIN_SRGB, oklchToXyz(c)));
const oklchToP3 = (c: V3) => gam(mm(XYZ_TO_LIN_P3, oklchToXyz(c)));
const srgbToOklab = (rgb: V3) => mm(LMS_TO_OKLAB, map3(mm(XYZ_TO_LMS, mm(LIN_SRGB_TO_XYZ, lin(rgb))), Math.cbrt));

// Toleranz für den Gamut-Test: Eingaben sind gerundet und landen sonst um 0,0001 neben dem Würfel
const EPS = 5e-4;
const inGamut = (v: V3) => v.every((x) => x >= -EPS && x <= 1 + EPS);
const clip = (v: V3) => map3(v, (x) => Math.min(1, Math.max(0, x)));
const deltaEOK = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const to255 = (v: V3) => map3(v, (x) => Math.round(x * 255));

/** CSS Color 4, 14.2.2: Binary Search Gamut Mapping with Local MINDE, Ziel sRGB */
function gamutMapSrgb(c: V3): V3 {
  const [L, C, H] = c;
  if (L >= 1) return [1, 1, 1];
  if (L <= 0) return [0, 0, 0];
  if (inGamut(oklchToSrgb(c))) return clip(oklchToSrgb(c));
  const JND = 0.02;
  const epsilon = 0.0001;
  const clipOf = (cur: V3) => clip(oklchToSrgb(cur));
  const delta = (clipped: V3, cur: V3) => deltaEOK(srgbToOklab(clipped), oklchToOklab(cur));
  let current: V3 = [L, C, H];
  let clipped = clipOf(current);
  if (delta(clipped, current) < JND) return clipped;
  let min = 0;
  let max = C;
  let minInGamut = true;
  while (max - min > epsilon) {
    const chroma = (min + max) / 2;
    current = [L, chroma, H];
    if (minInGamut && inGamut(oklchToSrgb(current))) {
      min = chroma;
      continue;
    }
    clipped = clipOf(current);
    const E = delta(clipped, current);
    if (E < JND) {
      if (JND - E < epsilon) return clipped;
      minInGamut = false;
      min = chroma;
    } else {
      max = chroma;
    }
  }
  return clipped;
}

/** Relative Luminanz Y aus sRGB 0–255 */
const luminance = (rgb: V3) => {
  const l = lin(map3(rgb, (x) => x / 255));
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
/** Grau mit derselben Luminanz */
const grayCss = (Y: number) => {
  const g = Math.round(gam([Y, Y, Y])[0] * 255);
  return `rgb(${g} ${g} ${g})`;
};
const near = (a: V3, b: V3, tol = 1) => a.every((x, i) => Math.abs(x - b[i]) <= tol);
const rgbCss = (v: V3) => `rgb(${v[0]}, ${v[1]}, ${v[2]})`;

/* ---------- Pixel messen ---------- */

/** Malt jede Farbe in eine 1×1-Canvas (sRGB) und liest das Pixel zurück */
function useCanvasPixels(colors: string[]): V3[] | null {
  const key = colors.join('|');
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const [m, setM] = useState<{ key: string; px: V3[] } | null>(null);
  useEffect(() => {
    if (!ctxRef.current) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 1;
      ctxRef.current = cv.getContext('2d', { willReadFrequently: true });
    }
    const ctx = ctxRef.current;
    if (!ctx) return;
    const px = key.split('|').map((color): V3 => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
    });
    setM({ key, px });
  }, [key]);
  return m && m.key === key ? m.px : null;
}

/* ---------- 1. Gleiche Lightness, gleich hell? ---------- */

type Space = 'hsl' | 'oklch';
const HUES = Array.from({ length: 12 }, (_, i) => i * 30);
const L_START = { L: 50, S: 100, C: 0.12 };

export function ColorLightnessDemo() {
  const [space, setSpace] = useState<Space>('hsl');
  const [L, setL] = useState(L_START.L);
  const [S, setS] = useState(L_START.S);
  const [C, setC] = useState(L_START.C);

  const colorOf = (h: number | string) => (space === 'hsl' ? `hsl(${h} ${S}% ${L}%)` : `oklch(${L}% ${C} ${h})`);
  const colors = HUES.map(colorOf);
  const px = useCanvasPixels(colors);
  const ys = px?.map(luminance) ?? null;
  const out = space === 'oklch' ? HUES.filter((h) => !inGamut(oklchToSrgb([L / 100, C, h]))).length : 0;
  const colorless = space === 'hsl' ? S === 0 : C === 0;

  let result: ReactNode = 'Die Helligkeit wird gemessen …';
  if (ys) {
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    const hMin = HUES[ys.indexOf(min)];
    const hMax = HUES[ys.indexOf(max)];
    result = colorless ? (
      <>
        Ohne {space === 'hsl' ? 'Sättigung' : 'Chroma'} hat der Farbton keine Wirkung. Alle zwölf Felder sind gleich.
      </>
    ) : (
      <>
        Gemessene Luminanz: <strong>{fmtF(min)}</strong> bei {hMin}° bis <strong>{fmtF(max)}</strong> bei {hMax}°. {max < min * 1.5 ? 'Die Farben sind fast gleich hell.' : 'Dabei ist L überall gleich.'}
        {out > 0 && ` ${out} von 12 Farbtönen passen nicht in sRGB und werden abgeschnitten.`}
      </>
    );
  }

  return (
    <MiniPlayground
      title="Gleiche L, gleich hell?"
      task="Vergleich die Grautöne bei HSL und OKLCH. Jedes Grau ist so hell wie die Farbe darüber."
      onReset={() => {
        setSpace('hsl');
        setL(L_START.L);
        setS(L_START.S);
        setC(L_START.C);
      }}
      controls={
        <>
          <Segmented
            label="Schreibweise"
            value={space}
            options={[
              { value: 'hsl', label: 'hsl()' },
              { value: 'oklch', label: 'oklch()' },
            ]}
            onChange={(v) => {
              setSpace(v);
              // Startwerte wie in der Grafik der Lektion
              setL(v === 'hsl' ? 50 : 70);
            }}
          />
          <Slider label="L (Lightness)" value={L} min={10} max={90} unit="%" onChange={setL} />
          {space === 'hsl' ? (
            <Slider label="S (Sättigung)" value={S} min={0} max={100} unit="%" onChange={setS} />
          ) : (
            <Slider label="C (Chroma)" value={C} min={0} max={0.3} step={0.01} onChange={setC} />
          )}
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: ys ? (
            <>
              <ul className="frb-values">
                {HUES.map((h, i) => (
                  <li key={h}>
                    {h}°: <strong>{fmtF(ys[i])}</strong>
                  </li>
                ))}
              </ul>
              <p>
                Relative Luminanz je Farbton, 0 ist Schwarz und 1 ist Weiß. Berechnet aus Pixeln, die der Browser in eine Canvas gemalt
                hat.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={`/* --h läuft von 0 bis 330 */\n.feld {\n  background-color: ${colorOf('var(--h)')};\n}`} /> },
      ]}
    >
      <div className="frb-rows">
        <p className="frb-cap">Farbton 0° bis 330°</p>
        <div className="frb-row" role="img" aria-label={`Zwölf Farbtöne: ${colorOf('h')}`}>
          {colors.map((c, i) => (
            <span key={HUES[i]} style={{ backgroundColor: c }} />
          ))}
        </div>
        <p className="frb-cap">Grau mit derselben Helligkeit</p>
        <div className="frb-row" role="img" aria-label="Zwölf Grautöne mit der Luminanz der Farben darüber">
          {HUES.map((h, i) => (
            <span key={h} style={{ backgroundColor: ys ? grayCss(ys[i]) : undefined }} />
          ))}
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Passt die Farbe in sRGB? ---------- */

const G_START = { L: 70, C: 0.12, H: 350 };

function Swatch({ label, color, value }: { label: string; color?: string; value: string }) {
  const style: CSSProperties = { backgroundColor: color };
  return (
    <div className="frb-swatch">
      <span className="frb-field" style={style} />
      <span className="frb-name">{label}</span>
      <span className="frb-val">{value}</span>
    </div>
  );
}

export function ColorGamutDemo() {
  const [{ L, C, H }, setC] = useState(G_START);
  const [gamut, setGamut] = useState('');
  const css = `oklch(${L}% ${C} ${H})`;
  const px = useCanvasPixels([css])?.[0] ?? null;

  useEffect(() => {
    const mq = (q: string) => window.matchMedia(`(color-gamut: ${q})`).matches;
    setGamut(mq('rec2020') ? 'rec2020' : mq('p3') ? 'p3' : mq('srgb') ? 'srgb' : 'kleiner als srgb');
  }, []);

  const c: V3 = [L / 100, C, H];
  const raw = oklchToSrgb(c);
  const rawP3 = oklchToP3(c);
  const inS = inGamut(raw);
  const clipped = clip(raw);
  const mapped = gamutMapSrgb(c);
  const clip255 = to255(clipped);
  const map255 = to255(mapped);
  const lab = oklchToOklab(c);
  const same = near(clip255, map255);

  const where = inGamut(rawP3) ? 'außerhalb von sRGB, passt aber in Display P3' : 'außerhalb von sRGB und auch von Display P3';
  let result: ReactNode;
  if (L >= 100) {
    result = (
      <>
        Bei L = 100 % soll Weiß herauskommen.{' '}
        {px && !near(px, [255, 255, 255]) ? 'Die Canvas hat die Farbe nur abgeschnitten. Übrig bleibt ein getönter Wert.' : 'Die Canvas zeigt ebenfalls Weiß.'}
      </>
    );
  } else if (inS) {
    result = 'Die Farbe liegt in sRGB. Niemand muss sie anpassen, alle drei Felder sind gleich.';
  } else if (same) {
    result = <>Die Farbe liegt {where}. Abschneiden ist noch nah genug am Original, deshalb sind beide Verfahren gleich.</>;
  } else {
    result = (
      <>
        Die Farbe liegt {where}.{' '}
        {px && near(px, clip255)
          ? 'Die Canvas hat sie abgeschnitten. Gamut-Mapping nimmt stattdessen Chroma weg.'
          : px && near(px, map255)
            ? 'Die Canvas hat Gamut-Mapping benutzt.'
            : 'Die Canvas passt zu keinem der beiden Verfahren.'}
      </>
    );
  }

  return (
    <MiniPlayground
      title="Passt die Farbe noch in sRGB?"
      task="Zieh die Chroma hoch, bis die Felder verschieden aussehen."
      onReset={() => setC(G_START)}
      controls={
        <>
          <Slider label="L (Lightness)" value={L} min={20} max={100} unit="%" onChange={(v) => setC((p) => ({ ...p, L: v }))} />
          <Slider label="C (Chroma)" value={C} min={0} max={0.4} step={0.01} onChange={(v) => setC((p) => ({ ...p, C: v }))} />
          <Slider label="H (Farbton)" value={H} min={0} max={360} step={5} unit="°" onChange={(v) => setC((p) => ({ ...p, H: v }))} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: 'In sRGB, nicht angepasst', value: raw.map((x) => fmt(x * 255, 0)).join(' · '), tone: inS ? 'good' : 'bad' },
                  { label: 'In Display P3', value: rawP3.map((x) => fmtF(x)).join(' · ') },
                  { label: 'Abstand nach Abschneiden', value: fmtF(deltaEOK(srgbToOklab(clipped), lab), 3) },
                  { label: 'Abstand nach Gamut-Mapping', value: fmtF(deltaEOK(srgbToOklab(mapped), lab), 3) },
                  { label: 'Relative Luminanz (Canvas)', value: px ? fmtF(luminance(px), 3) : '…' },
                  { label: 'Dein Bildschirm kann ungefähr', value: gamut || '…' },
                ]}
              />
              <p>
                In sRGB passt eine Farbe, wenn alle drei Zahlen zwischen 0 und 255 liegen, in P3 zwischen 0 und 1. Der Abstand ist ΔEOK zum
                Original. Unter 0,02 sieht man fast keinen Unterschied.
              </p>
              <p>Nur die Canvas und die Luminanz daraus sind gemessen. Abschneiden und Gamut-Mapping rechnet die Seite selbst.</p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={`.feld {\n  background-color: ${css};\n}`} /> },
      ]}
    >
      <div className="frb-swatches">
        <Swatch label="Canvas, gemessen" color={px ? rgbCss(px) : undefined} value={px ? px.join(' ') : '…'} />
        <Swatch label="Abschneiden (Clipping)" color={rgbCss(clip255)} value={clip255.join(' ')} />
        <Swatch label="Gamut-Mapping" color={rgbCss(map255)} value={map255.join(' ')} />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Was gibt getComputedStyle zurück? ---------- */

type Kind = 'srgb' | 'keep' | 'none' | 'current' | 'transparent' | 'system';
const FORMATS = [
  { value: 'hsl', css: 'hsl(240 100% 50%)', kind: 'srgb' },
  { value: 'hex', css: '#00f8', kind: 'srgb' },
  { value: 'rgb', css: 'rgb(0 0 255 / 50%)', kind: 'srgb' },
  { value: 'hwb', css: 'hwb(240 0% 0%)', kind: 'srgb' },
  { value: 'oklch', css: 'oklch(45.2% 0.313 264.1)', kind: 'keep' },
  { value: 'p3', css: 'color(display-p3 1 0.23 0.7)', kind: 'keep' },
  { value: 'none', css: 'rgb(none 0 255)', kind: 'none' },
  { value: 'current', css: 'currentColor', kind: 'current' },
  { value: 'transparent', css: 'transparent', kind: 'transparent' },
  { value: 'system', css: 'Canvas', kind: 'system' },
] as const satisfies readonly { value: string; css: string; kind: Kind }[];
type FormatId = (typeof FORMATS)[number]['value'];
const FORMAT_OPTIONS = FORMATS.map((f) => ({ value: f.value, label: f.css }));

function formatResult(kind: Kind, measured: string): ReactNode {
  switch (kind) {
    case 'srgb':
      return 'Jede sRGB-Schreibweise kommt als rgb() oder rgba() mit Kommas zurück, egal wie du sie geschrieben hast.';
    case 'keep':
      return 'Die Funktion bleibt erhalten, sonst ginge der Teil außerhalb von sRGB verloren. Aus Prozent werden Zahlen.';
    case 'none':
      return measured.includes('none')
        ? 'none bleibt erhalten. So sieht es der aktuelle Entwurf vor.'
        : 'Aus none ist 0 geworden. Der aktuelle Entwurf will none erhalten, dein Browser setzt das noch nicht um.';
    case 'current':
      return 'Das Schlüsselwort ist aufgelöst. Zurück kommt die Farbe aus color.';
    case 'transparent':
      return 'transparent ist durchsichtiges Schwarz. Die letzte 0 ist die Deckkraft.';
    case 'system':
      return 'Eine Systemfarbe kommt als fertiger rgb()-Wert zurück. In der Vorschau gilt color-scheme: light.';
  }
}

export function ColorSerializeDemo() {
  const [id, setId] = useState<FormatId>('hsl');
  const [m, setM] = useState<{ css: string; bg: string } | null>(null);
  const f = FORMATS.find((x) => x.value === id)!;
  const css = `.feld {
  color: crimson;
  background-color: ${f.css};
}`;
  const layout = `body { padding: 10px; }
.feld { height: 56px; border: 1px solid #5b4a63; border-radius: 8px; }
`;
  const full = layout + css;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.feld');
    const win = doc.defaultView;
    if (!el || !win) return;
    setM({ css: doc.getElementById('pg-css')?.textContent ?? '', bg: win.getComputedStyle(el).backgroundColor });
  }, []);
  const bg = m && m.css === full ? m.bg : null;

  return (
    <MiniPlayground
      title="Was gibt getComputedStyle zurück?"
      task="Wähl eine Schreibweise. Rate erst, welcher Text zurückkommt."
      onReset={() => setId('hsl')}
      controls={<Select label="background-color" value={id} options={FORMAT_OPTIONS} onChange={setId} />}
      result={bg ? formatResult(f.kind, bg) : 'Der Wert wird gelesen …'}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Feld mit der gewählten Farbe" html={'<div class="feld"></div>'} css={full} minHeight={78} onRender={onRender} />
      <Facts
        items={[
          { label: 'Du schreibst', value: <code>{f.css}</code> },
          { label: 'Zurück kommt', value: <code>{bg ?? '…'}</code> },
        ]}
      />
    </MiniPlayground>
  );
}
