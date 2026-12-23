'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { snapshot, type RGBA } from './snapshot';
import '../../../../styles/demos/verlaeufe-schatten.css';

// Drei kleine Demos zu Verläufen: Ecken-Richtung, Farbraum und Farbstopps.
// Die Vorschau zeichnet der Browser. Farben und Kanten misst snapshot() an einem gleichen Abbild.

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

/** Liest Pixel aus einem Abbild des Verlaufs. null, solange nicht gemessen ist. */
function useGradientPixels(background: string, W: number): RGBA[] | 'fehler' | null {
  const [m, setM] = useState<{ key: string; px: RGBA[] | 'fehler' } | null>(null);
  const key = `${background}|${W}`;
  useEffect(() => {
    let off = false;
    snapshot(`background-image:${background}`, W, 4)
      .then((pix) => Array.from({ length: W }, (_, x) => pix(x, 2)))
      .catch(() => 'fehler' as const)
      .then((px) => {
        if (!off) setM({ key, px });
      });
    return () => {
      off = true;
    };
  }, [key, background, W]);
  return m && m.key === key ? m.px : null;
}

/* ---------- 1. to top right ist kein fester Winkel ---------- */

type Dir = 'to top right' | '45deg';
const BOX_H = 90;
const PAD = 50;

export function GradientCornerDemo() {
  const [dir, setDir] = useState<Dir>('to top right');
  const [w, setW] = useState(240);
  const [bg, setBg] = useState('');

  // Rechnung: Bei Ecken steht die Linie senkrecht auf der Diagonale durch die Nachbarecken
  const angle = dir === '45deg' ? 45 : (Math.atan2(BOX_H, w) * 180) / Math.PI;
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const len = Math.abs(w * dx) + Math.abs(BOX_H * dy);
  const square = w === BOX_H;

  const shown = `.box {
  width: ${w}px;
  height: ${BOX_H}px;
  background-image: linear-gradient(
    ${dir},
    #f9c2d4 50%,
    #b9d3fb 50%
  );
}`;
  const css = `body { padding: 0; }
.buehne { position: relative; height: ${BOX_H + 2 * PAD}px; overflow: hidden; }
.box { position: absolute; left: 50%; top: ${PAD}px; translate: -50% 0; }
svg { position: absolute; left: 50%; top: 0; translate: -50% 0; }
${shown}`;

  const r = (n: number) => Math.round(n * 10) / 10;
  const end = (s: 1 | -1) => [r((s * dx * len) / 2), r((s * dy * len) / 2)];
  const [x0, y0] = end(-1);
  const [x1, y1] = end(1);
  const across = (x: number, y: number) => `<path d="M${r(x - dy * 300)} ${r(y + dx * 300)} L${r(x + dy * 300)} ${r(y - dx * 300)}" stroke="#5b4a63" stroke-dasharray="4 4"/>`;
  const H = BOX_H + 2 * PAD;
  const html = `<div class="buehne"><div class="box"></div><svg width="400" height="${H}" viewBox="-200 ${-H / 2} 400 ${H}" aria-hidden="true">${across(x0, y0)}${across(x1, y1)}<path d="M${x0} ${y0} L${x1} ${y1}" stroke="#1e1226" stroke-width="2"/><circle cx="${x0}" cy="${y0}" r="4" fill="#fff" stroke="#1e1226" stroke-width="2"/><circle cx="${x1}" cy="${y1}" r="5" fill="#1e1226"/><g fill="#c21366" stroke="#fff" stroke-width="2"><circle cx="${-w / 2}" cy="${-BOX_H / 2}" r="6"/><circle cx="${w / 2}" cy="${BOX_H / 2}" r="6"/></g></svg></div>`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.box');
    if (el && doc.defaultView) setBg(doc.defaultView.getComputedStyle(el).backgroundImage);
  }, []);

  return (
    <MiniPlayground
      title="Wohin zeigt to top right?"
      task="Mach die Box breiter. Läuft die Kante bei 50 % noch durch die beiden roten Ecken?"
      onReset={() => {
        setDir('to top right');
        setW(240);
      }}
      controls={
        <>
          <Segmented
            label="Richtung"
            value={dir}
            options={[
              { value: 'to top right', label: 'to top right' },
              { value: '45deg', label: '45deg' },
            ]}
            onChange={setDir}
          />
          <Slider label="Breite der Box" value={w} min={90} max={260} step={10} unit="px" onChange={setW} />
        </>
      }
      result={
        square
          ? 'Die Box ist ein Quadrat. Nur dann ergeben beide Angaben 45°.'
          : dir === '45deg'
            ? 'Der Winkel bleibt bei 45°. Die Kante verfehlt die roten Ecken.'
            : `Der Winkel ist jetzt ${fmt(angle)}°. Die Kante trifft genau die beiden roten Ecken.`
      }
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Winkel (berechnet)', value: `${fmt(angle)}°` },
                  { label: 'Länge der Linie (berechnet)', value: `${fmt(len)} px` },
                ]}
              />
              <p>
                Die schwarze Linie ist die Gradientenlinie. Der helle Punkt liegt bei 0 %, der dunkle bei 100 %. <code>getComputedStyle</code>{' '}
                liefert:
              </p>
              <MiniCode lang="text" code={bg || '…'} label="background-image, berechneter Wert" />
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={shown} /> },
      ]}
    >
      <LivePreview title="Vorschau: Verlauf mit harter Kante bei 50 Prozent und Gradientenlinie" html={html} css={css} minHeight={H} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. In welchem Farbraum wird gemischt? ---------- */

type Space = 'default' | 'srgb' | 'oklab' | 'oklch' | 'longer';
const SPACES: { value: Space; label: string; css: string }[] = [
  { value: 'default', label: 'nichts angegeben', css: '' },
  { value: 'srgb', label: 'in srgb', css: ' in srgb' },
  { value: 'oklab', label: 'in oklab', css: ' in oklab' },
  { value: 'oklch', label: 'in oklch', css: ' in oklch' },
  { value: 'longer', label: 'in oklch longer hue', css: ' in oklch longer hue' },
];

const SPACE_TEXT: Record<Exclude<Space, 'default'>, string> = {
  srgb: 'sRGB ist fest eingestellt. Blau und Gelb heben sich in der Mitte zu Grau auf.',
  oklab: 'In Oklab bleibt die Mitte farbig und wird nicht grau.',
  oklch: 'In OKLCH wandert der Farbton auf dem kurzen Weg um den Farbkreis. Die Mitte ist kräftig.',
  longer: 'Mit longer hue nimmt der Farbton den langen Weg um den Farbkreis.',
};

export function GradientSpaceDemo() {
  const [space, setSpace] = useState<Space>('default');
  const [modern, setModern] = useState(false);
  const blue = modern ? 'color(srgb 0 0 1)' : 'blue';
  const sp = SPACES.find((x) => x.value === space)!;
  const gradient = `linear-gradient(to right${sp.css}, ${blue}, yellow)`;
  const px = useGradientPixels(gradient, 300);
  const mid = px && px !== 'fehler' ? px[150] : null;
  const css = `body { padding: 10px; }
.bar { height: 60px; border-radius: 8px; background-image: ${gradient}; }`;

  return (
    <MiniPlayground
      title="Blau nach Gelb: grau oder nicht?"
      task="Schreib das Blau anders. Wähl danach selbst einen Farbraum."
      onReset={() => {
        setSpace('default');
        setModern(false);
      }}
      controls={
        <>
          <Select label="Farbraum im Verlauf" value={space} options={SPACES.map(({ value, label }) => ({ value, label }))} onChange={setSpace} />
          <Toggle label="Blau als color(srgb 0 0 1)" checked={modern} onChange={setModern} />
        </>
      }
      result={
        space !== 'default'
          ? SPACE_TEXT[space]
          : modern
            ? 'Eine Farbe steht in neuer Schreibweise. Jetzt mischt der Browser in Oklab, obwohl das Blau gleich ist.'
            : 'Beide Farben stehen in alter Schreibweise. Deshalb mischt der Browser in sRGB, und die Mitte ist grau.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={`.bar {\n  background-image: linear-gradient(\n    to right${sp.css},\n    ${blue},\n    yellow\n  );\n}`} />
              <p>Die Farbe der Mitte liest die Seite aus einem Abbild: Der Browser zeichnet denselben Verlauf noch einmal in eine Canvas.</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Verlauf von Blau nach Gelb" html={'<div class="bar"></div>'} css={css} minHeight={80} />
      <Facts
        items={[
          {
            label: 'Mitte (gemessen)',
            value: mid ? (
              <>
                <span className="vs-sw" style={{ backgroundColor: `rgb(${mid.slice(0, 3).join(' ')})` }} />
                {mid.slice(0, 3).join(' ')}
              </>
            ) : px === 'fehler' ? (
              'nicht messbar'
            ) : (
              '…'
            ),
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Wo liegen die Farbstopps? ---------- */

const STRIP_W = 200;

/** Stellen in Prozent, an denen die Farbe von einem Pixel zum nächsten springt */
function hardEdges(px: RGBA[]): number[] {
  const out: number[] = [];
  const jump = (i: number) => Math.abs(px[i][0] - px[i - 1][0]) + Math.abs(px[i][1] - px[i - 1][1]) + Math.abs(px[i][2] - px[i - 1][2]);
  for (let i = 1; i < px.length; i++) {
    const j = jump(i);
    if (j < 120 || (i > 1 && jump(i - 1) > j) || (i + 1 < px.length && jump(i + 1) >= j)) continue;
    out.push((i / px.length) * 100);
  }
  return out;
}

export function GradientStopsDemo() {
  const [a, setA] = useState(20);
  const [b, setB] = useState(80);
  const [repeat, setRepeat] = useState(false);
  const fn = `${repeat ? 'repeating-' : ''}linear-gradient`;
  const gradient = `${fn}(to right, #e11d48 ${a}%, #0ea5e9 ${b}%)`;
  const px = useGradientPixels(gradient, STRIP_W);
  const edges = px && px !== 'fehler' ? hardEdges(px) : null;
  const css = `body { padding: 10px; }
.bar { height: 56px; border-radius: 8px; background-image: ${gradient}; }
.skala { display: flex; justify-content: space-between; margin-top: 4px; font-size: 12px; line-height: 1.3; color: #5b4a63; }`;

  let result: ReactNode;
  if (repeat && a < b) {
    result = `Das Stück von ${a} % bis ${b} % wiederholt sich. ${a === 0 && b === 100 ? 'Es füllt schon die ganze Breite.' : 'Wo Blau auf das nächste Rot trifft, entsteht eine harte Kante.'}`;
  } else if (repeat) {
    result = 'Beide Stopps liegen an derselben Stelle. Es gibt kein Stück, das sich wiederholen kann.';
  } else if (a < b) {
    result = `Zwischen ${a} % und ${b} % gehen die Farben ineinander über. Außerhalb davon bleibt die Farbe gleich.`;
  } else if (a === b) {
    result =
      a === 0 || a === 100
        ? 'Beide Stopps liegen ganz am Rand. Die harte Kante ist dort, du siehst nur eine Farbe.'
        : 'Beide Stopps liegen an derselben Stelle. Ohne Strecke dazwischen entsteht eine harte Kante.';
  } else {
    result = `Blau kommt im Code nach Rot, darf also nicht davor liegen. Der Browser schiebt es auf ${a} %.`;
  }

  return (
    <MiniPlayground
      title="Wann entsteht eine harte Kante?"
      task="Schieb Blau auf dieselbe Stelle wie Rot und dann noch weiter nach links."
      onReset={() => {
        setA(20);
        setB(80);
        setRepeat(false);
      }}
      controls={
        <>
          <Slider label="Erster Stopp: Rot" value={a} min={0} max={100} step={5} unit="%" onChange={setA} />
          <Slider label="Zweiter Stopp: Blau" value={b} min={0} max={100} step={5} unit="%" onChange={setB} />
          <Toggle label="repeating-linear-gradient" checked={repeat} onChange={setRepeat} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={`.bar {\n  background-image: ${fn}(\n    to right,\n    #e11d48 ${a}%,\n    #0ea5e9 ${b}%\n  );\n}`} /> }]}
    >
      <LivePreview
        title="Vorschau: Verlauf mit zwei Farbstopps und Skala von 0 bis 100 Prozent"
        html={'<div class="bar"></div><div class="skala"><span>0 %</span><span>50 %</span><span>100 %</span></div>'}
        css={css}
        minHeight={96}
      />
      <Facts
        items={[
          {
            label: 'Harte Kante (gemessen)',
            value: edges ? (edges.length === 0 ? 'keine' : edges.length > 3 ? `${edges.length} Stück` : `bei ${edges.map((e) => `${fmt(e)} %`).join(', ')}`) : px === 'fehler' ? 'nicht messbar' : '…',
          },
        ]}
      />
    </MiniPlayground>
  );
}
