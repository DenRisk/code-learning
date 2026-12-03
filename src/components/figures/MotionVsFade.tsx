// Grafik: „Bewegung durch den Raum“ gegen „Überblenden“ als Filmstreifen mit fünf Einzelbildern.
// Die Grafik selbst animiert nur die Deckkraft, und das nur ohne „Bewegung reduzieren“.
import type { CSSProperties } from 'react';
import { RevealOnView } from '@/components/figures/RevealOnView';
import '@/styles/figures/motion-vs-fade.css';

const frameW = 108;
const frameH = 76;
const gap = 14;
const x0 = 16;
const times = ['0 ms', '75 ms', '150 ms', '225 ms', '300 ms'];
// Zoom + Verschieben: Karte startet klein unten links und landet groß in der Mitte
const moving = [
  { x: 8, y: 52, w: 18, h: 12 },
  { x: 18, y: 40, w: 32, h: 22 },
  { x: 26, y: 28, w: 48, h: 32 },
  { x: 22, y: 16, w: 66, h: 46 },
  { x: 24, y: 18, w: 60, h: 42 },
];
const fades = [0, 0.25, 0.5, 0.75, 1];
const final = moving[4];
const rows = [
  { y: 42, label: 'Bewegung durch den Raum: Zoom und Verschieben' },
  { y: 196, label: 'Überblenden: nur die Deckkraft ändert sich' },
];

export function MotionVsFade() {
  return (
    // Die Einzelbilder blenden nacheinander ein, sobald die Grafik sichtbar wird. Ohne JavaScript ist alles sofort da.
    <RevealOnView threshold={0.3} className="figure mvf" data-mvf="">
      <svg viewBox="0 0 640 330" className="mvf-svg" role="img" aria-labelledby="mvf-title">
        <title id="mvf-title">
          Zwei Filmstreifen mit je fünf Einzelbildern über 300 Millisekunden. Oben wächst eine Karte von klein unten links
          zu groß in der Mitte und schießt dabei kurz über das Ziel hinaus. Unten steht die Karte von Anfang an an ihrem
          Platz und wird nur von unsichtbar zu sichtbar.
        </title>
        {rows.map((row, r) => (
          <g key={row.label}>
            <text x={x0} y={row.y - 14} className="mvf-row-label">
              {row.label}
            </text>
            {times.map((t, i) => {
              const fx = x0 + i * (frameW + gap);
              const c = moving[i];
              return (
                <g key={t} className="mvf-frame" style={{ '--i': i + r * 5 } as CSSProperties}>
                  <rect x={fx} y={row.y} width={frameW} height={frameH} rx="10" className="mvf-box" />
                  {r === 0 ? (
                    <rect
                      x={fx + c.x}
                      y={row.y + c.y}
                      width={c.w}
                      height={c.h}
                      rx="6"
                      className="mvf-card mvf-card--move"
                    />
                  ) : (
                    <>
                      <rect
                        x={fx + final.x}
                        y={row.y + final.y}
                        width={final.w}
                        height={final.h}
                        rx="6"
                        className="mvf-ghost"
                      />
                      <rect
                        x={fx + final.x}
                        y={row.y + final.y}
                        width={final.w}
                        height={final.h}
                        rx="6"
                        className="mvf-card mvf-card--fade"
                        fillOpacity={fades[i]}
                      />
                    </>
                  )}
                  <text x={fx + frameW / 2} y={row.y + frameH + 20} textAnchor="middle" className="mvf-time">
                    {t}
                  </text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
      <figcaption>
        Oben ändern sich Größe und Position: Das ist Bewegung im Sinne von WCAG 2.3.3 und kann bei vestibulären Störungen
        Schwindel auslösen. Unten ändert sich nur die Deckkraft. Farbe und Deckkraft zählen laut WCAG 2.3.3 nicht als
        Bewegungsanimation. Unschärfe dagegen zählt laut einem Erratum inzwischen schon dazu.
      </figcaption>
    </RevealOnView>
  );
}

export default MotionVsFade;
