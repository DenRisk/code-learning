// Animierte Grafik: Die 4 POUR-Prinzipien als Ring, Bogenlänge = Anzahl der Richtlinien (4/5/3/1 von 13).
import type { CSSProperties } from 'react';
import '@/styles/figures/pour-ring.css';

const parts = [
  { key: 'P', name: 'Wahrnehmbar', en: 'Perceivable', count: 4, color: '#d6186f', text: 'Inhalte über mindestens einen Sinn erfassbar' },
  { key: 'O', name: 'Bedienbar', en: 'Operable', count: 5, color: '#ff8a5b', text: 'Mit Maus, Tastatur, Touch und Sprache bedienbar' },
  { key: 'U', name: 'Verständlich', en: 'Understandable', count: 3, color: '#6b2a8c', text: 'Inhalt und Bedienung nachvollziehbar' },
  { key: 'R', name: 'Robust', en: 'Robust', count: 1, color: '#e8407a', text: 'Sauberer Code, den Hilfsmittel auslesen können' },
];
const total = 13;
const r = 92;
const c = 2 * Math.PI * r;
const gap = 6;
let offset = 0;
const arcs = parts.map((p, i) => {
  const len = (p.count / total) * c - gap;
  const arc = { ...p, len, offset, delay: 150 + i * 160 };
  offset += (p.count / total) * c;
  return arc;
});

export function PourRing() {
  return (
    <figure className="figure pour">
      <div className="pour-grid">
        <svg viewBox="0 0 240 240" className="pour-ring" role="img" aria-labelledby="pour-title">
          <title id="pour-title">
            Ring aus vier Teilen: Wahrnehmbar 4, Bedienbar 5, Verständlich 3, Robust 1 Richtlinie, zusammen 13.
          </title>
          <circle cx="120" cy="120" r={r} fill="none" stroke="var(--line)" strokeWidth="22"></circle>
          {arcs.map((a) => (
            <circle
              key={a.key}
              cx="120"
              cy="120"
              r={r}
              fill="none"
              stroke={a.color}
              strokeWidth="22"
              strokeLinecap="butt"
              strokeDasharray={`${a.len} ${c}`}
              strokeDashoffset={-a.offset}
              transform="rotate(-90 120 120)"
              className="pour-arc"
              style={{ '--len': `${a.len}px`, '--delay': `${a.delay}ms` } as CSSProperties}
            />
          ))}
          <text x="120" y="112" textAnchor="middle" className="pour-num">
            13
          </text>
          <text x="120" y="138" textAnchor="middle" className="pour-label">
            Richtlinien
          </text>
        </svg>
        <ul className="pour-list">
          {parts.map((p, i) => (
            <li key={p.key} style={{ '--delay': `${300 + i * 160}ms` } as CSSProperties}>
              <span className="pour-key" style={{ background: p.color }} aria-hidden="true">
                {p.key}
              </span>
              <span>
                <span className="pour-name">
                  {p.name} <span className="pour-en" lang="en">{p.en}</span>
                </span>
                <span className="pour-text">
                  {p.text}. {p.count} {p.count === 1 ? 'Richtlinie' : 'Richtlinien'}.
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption>
        Die vier Prinzipien heißen nach ihren englischen Anfangsbuchstaben POUR. Jedes Prinzip enthält Richtlinien, und
        jede Richtlinie enthält prüfbare Erfolgskriterien.
      </figcaption>
    </figure>
  );
}

export default PourRing;
