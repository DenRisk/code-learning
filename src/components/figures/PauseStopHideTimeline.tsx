// Grafik: Zeitleiste zu WCAG 2.2.2 (Pausieren, Beenden, Ausblenden) mit der 5-Sekunden-Grenze.
import type { CSSProperties } from 'react';
import { RevealOnView } from '@/components/figures/RevealOnView';
import '@/styles/figures/pause-stop-hide-timeline.css';

const sx = (s: number) => 200 + s * 42; // 0 s bis 10 s auf 200 bis 620
const rows = [
  {
    y: 70,
    title: 'Animation, 3 s',
    sub: 'startet von selbst',
    bars: [{ from: 0, to: 3, kind: 'ok' }],
    note: 'Endet vor 5 s: Dafür braucht es keine Steuerung.',
  },
  {
    y: 142,
    title: 'Karussell, endlos',
    sub: 'neben anderem Inhalt',
    bars: [
      { from: 0, to: 5, kind: 'neutral' },
      { from: 5, to: 10, kind: 'must' },
    ],
    note: 'Länger als 5 s: Pausieren, Stoppen oder Ausblenden muss gehen.',
  },
  {
    y: 214,
    title: 'Ticker, Live-Feed',
    sub: 'aktualisiert sich selbst',
    bars: [{ from: 0, to: 10, kind: 'must' }],
    note: 'Immer steuerbar, ohne 5-s-Grenze. Auch die Häufigkeit einstellen zählt.',
  },
];

export function PauseStopHideTimeline() {
  return (
    // Die Balken wachsen erst, wenn die Grafik sichtbar wird. Ohne JavaScript sind sie sofort da.
    <RevealOnView threshold={0.3} className="figure pst" data-pst="">
      <svg viewBox="0 0 640 276" className="pst-svg" role="img" aria-labelledby="pst-title">
        <title id="pst-title">
          Zeitleiste von 0 bis 10 Sekunden mit einer Grenze bei 5 Sekunden. Eine Animation, die nach 3 Sekunden endet,
          braucht keine Steuerung. Ein endloses Karussell braucht ab 5 Sekunden Laufzeit eine Möglichkeit zum Pausieren,
          Stoppen oder Ausblenden. Ein Ticker, der sich selbst aktualisiert, muss immer steuerbar sein.
        </title>
        <text x={sx(0)} y="22" className="pst-axis">
          0 s
        </text>
        <text x={sx(10)} y="22" textAnchor="end" className="pst-axis">
          10 s …
        </text>
        <path d={`M${sx(0)} 32H${sx(10)}`} className="pst-axis-line"></path>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((s) => (
          <path key={s} d={`M${sx(s)} 28V36`} className="pst-axis-line" />
        ))}
        <path d={`M${sx(5)} 32V262`} className="pst-limit"></path>
        <text x={sx(5)} y="22" textAnchor="middle" className="pst-limit-label">
          5 Sekunden
        </text>
        {rows.map((row, r) => (
          <g key={row.title} style={{ '--i': r } as CSSProperties}>
            <text x="16" y={row.y + 10} className="pst-title">
              {row.title}
            </text>
            <text x="16" y={row.y + 28} className="pst-sub">
              {row.sub}
            </text>
            {row.bars.map((b) => (
              <rect
                key={b.from}
                x={sx(b.from)}
                y={row.y}
                width={sx(b.to) - sx(b.from)}
                height="22"
                rx="6"
                className={`pst-bar pst-bar--${b.kind}`}
              />
            ))}
            <text x={sx(0)} y={row.y + 42} className="pst-note">
              {row.note}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        WCAG 2.2.2 (Stufe A) gilt für alles, was von selbst startet und neben anderem Inhalt läuft. Bewegt, blinkt oder
        scrollt es länger als 5 Sekunden, muss man es pausieren, stoppen oder ausblenden können. Für automatische
        Aktualisierungen gibt es keine 5-Sekunden-Grenze.
      </figcaption>
    </RevealOnView>
  );
}

export default PauseStopHideTimeline;
