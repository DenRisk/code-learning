// Animierte Grafik: Kontrastskala 1:1 bis 21:1 (logarithmisch) mit den WCAG-Schwellen 3:1, 4,5:1 und 7:1.
// Der Streifen ist echt berechnet: An jeder Stelle steht das Grau, das auf Weiß genau diesen Kontrast hat.
import type { CSSProperties } from 'react';
import '@/styles/figures/contrast-scale.css';

const x0 = 40;
const width = 640;
const maxRatio = 21;
const xOf = (r: number) => x0 + (width * Math.log(r)) / Math.log(maxRatio);

// Kontrast r auf Weiß → relative Leuchtdichte L = 1,05 / r − 0,05 → sRGB-Kanal (Umkehrung der WCAG-Formel)
const grayFor = (r: number) => {
  const lum = Math.max(0, 1.05 / r - 0.05);
  const c = lum <= 0.0031308 ? lum * 12.92 : 1.055 * lum ** (1 / 2.4) - 0.055;
  const v = Math.round(Math.min(1, Math.max(0, c)) * 255);
  const hex = v.toString(16).padStart(2, '0');
  return `#${hex}${hex}${hex}`;
};

// Kontrast einer Farbe auf Weiß, exakt nach WCAG 2.2
const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const ratioOnWhite = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return 1.05 / (lum + 0.05);
};
const fmt = (r: number) =>
  (Math.floor(r * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const N = 64;
const segments = Array.from({ length: N }, (_, i) => {
  const r = maxRatio ** ((i + 0.5) / N);
  return { x: x0 + (width * i) / N, w: width / N + 0.6, color: grayFor(r), delay: 100 + i * 12 };
});

const marks = [
  { r: 3, top: 18, label: '3:1', sub: 'Großer Text, Bedienelemente', anchor: 'end' as const, ly: 30, delay: 900 },
  { r: 4.5, top: 18, label: '4,5:1', sub: 'Normaler Text, Stufe AA', anchor: 'start' as const, ly: 30, delay: 1050 },
  { r: 7, top: 60, label: '7:1', sub: 'Normaler Text, Stufe AAA', anchor: 'start' as const, ly: 74, delay: 1200 },
].map((m) => ({ ...m, x: xOf(m.r), tx: m.anchor === 'end' ? xOf(m.r) - 7 : xOf(m.r) + 7 }));

const samples = ['#aaaaaa', '#949494', '#767676', '#595959', '#000000'].map((hex, i) => {
  const r = ratioOnWhite(hex);
  return { hex, r, x: xOf(r), label: `${fmt(r)}:1`, delay: 1400 + i * 120 };
});
const stripY = 108;
const stripH = 30;

export function ContrastScale() {
  return (
    <figure className="figure cscale">
      {/* Auf schmalen Screens seitlich scrollbar statt winziger Schrift. tabindex, damit das auch per Tastatur geht. */}
      <div
        className="cscale-scroll"
        tabIndex={0}
        role="group"
        aria-label="Kontrastskala, auf schmalen Bildschirmen seitlich scrollbar"
      >
        <svg viewBox="0 0 720 262" className="cscale-svg" role="img" aria-labelledby="cscale-title">
          <title id="cscale-title">
            Kontrastskala von 1:1 bis 21:1, logarithmisch. Markiert sind 3:1 für großen Text und Bedienelemente, 4,5:1
            für normalen Text auf Stufe AA und 7:1 für normalen Text auf Stufe AAA. Beispiele auf Weiß: #aaaaaa mit
            2,32:1, #949494 mit 3,03:1, #767676 mit 4,54:1, #595959 mit 7,00:1 und Schwarz mit 21:1.
          </title>
          <rect x="0.5" y="0.5" width="719" height="261" rx="16" fill="#fff" stroke="rgba(30,18,38,.12)"></rect>

          {segments.map((s) => (
            <rect
              key={s.x}
              x={s.x}
              y={stripY}
              width={s.w}
              height={stripH}
              fill={s.color}
              className="cscale-seg"
              style={{ '--delay': `${s.delay}ms` } as CSSProperties}
            />
          ))}
          <rect x={x0} y={stripY} width={width} height={stripH} fill="none" stroke="rgba(30,18,38,.18)"></rect>

          <text x={x0} y={stripY + stripH + 18} className="cscale-axis">
            1:1
          </text>
          <text x={x0 + width} y={stripY + stripH + 18} textAnchor="end" className="cscale-axis">
            21:1
          </text>

          {marks.map((m) => (
            <g key={m.label} className="cscale-mark" style={{ '--delay': `${m.delay}ms` } as CSSProperties}>
              <line x1={m.x} x2={m.x} y1={m.top} y2={stripY + stripH + 6} stroke="#b8105c" strokeWidth="2" />
              <text x={m.tx} y={m.ly} textAnchor={m.anchor} className="cscale-mark-label">
                {m.label}
              </text>
              <text x={m.tx} y={m.ly + 18} textAnchor={m.anchor} className="cscale-mark-sub">
                {m.sub}
              </text>
            </g>
          ))}

          {samples.map((s) => (
            <g key={s.hex} className="cscale-sample" style={{ '--delay': `${s.delay}ms` } as CSSProperties}>
              <line
                x1={s.x}
                x2={s.x}
                y1={stripY + stripH}
                y2="176"
                stroke="#5b4a63"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <rect x={s.x - 26} y="176" width="52" height="36" rx="8" fill="#fff" stroke="rgba(30,18,38,.18)" />
              <text x={s.x} y="201" textAnchor="middle" className="cscale-aa" fill={s.hex}>
                Aa
              </text>
              <text x={s.x} y="229" textAnchor="middle" className="cscale-hex">
                {s.hex}
              </text>
              <text x={s.x} y="247" textAnchor="middle" className="cscale-ratio">
                {s.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <figcaption>
        Jede Stelle im Streifen zeigt das Grau, das auf Weiß genau diesen Kontrast hat. Die Skala ist logarithmisch, sonst
        würden sich alle wichtigen Schwellen ganz links drängen. #767676 ist das hellste Grau, das auf Weiß 4,5:1 noch
        schafft.
      </figcaption>
    </figure>
  );
}

export default ContrastScale;
