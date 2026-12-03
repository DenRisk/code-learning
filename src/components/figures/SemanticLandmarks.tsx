// Animierte Grafik: Seiten-Wireframe, in dem die fünf typischen Landmarks nacheinander beschriftet erscheinen.
import type { CSSProperties } from 'react';
import '@/styles/figures/semantic-landmarks.css';

const items = [
  { el: 'header', role: 'banner', name: 'Kopfbereich', color: '#d6186f', text: 'Logo, Suche, Hauptmenü. Nur auf oberster Ebene ein Landmark.' },
  { el: 'nav', role: 'navigation', name: 'Navigation', color: '#ff8a5b', text: 'Gruppe von Links. Mehrere davon bekommen je einen Namen per aria-label.' },
  { el: 'main', role: 'main', name: 'Hauptinhalt', color: '#6b2a8c', text: 'Das Eigentliche der Seite. Genau einmal pro Seite.' },
  { el: 'aside', role: 'complementary', name: 'Ergänzung', color: '#e8407a', text: 'Ergänzt den Inhalt, ergibt aber auch für sich allein Sinn.' },
  { el: 'footer', role: 'contentinfo', name: 'Fußbereich', color: '#5b4a63', text: 'Impressum, Kontakt, Copyright. Wie header nur auf oberster Ebene.' },
];
const boxes = [
  { x: 16, y: 34, w: 328, h: 40, i: 0, lx: 26, ly: 58 },
  { x: 176, y: 41, w: 158, h: 26, i: 1, lx: 186, ly: 58 },
  { x: 16, y: 84, w: 218, h: 132, i: 2, lx: 26, ly: 104 },
  { x: 244, y: 84, w: 100, h: 132, i: 3, lx: 252, ly: 104 },
  { x: 16, y: 226, w: 328, h: 30, i: 4, lx: 26, ly: 245 },
];

export function SemanticLandmarks() {
  return (
    <figure className="figure lm">
      <div className="lm-grid">
        <svg viewBox="0 0 360 270" className="lm-svg" role="img" aria-labelledby="lm-title">
          <title id="lm-title">
            Wireframe einer Webseite mit fünf Landmarks: oben banner aus header mit navigation aus nav, links main, rechts
            complementary aus aside, unten contentinfo aus footer.
          </title>
          <rect x="1" y="1" width="358" height="268" rx="14" fill="none" stroke="var(--line-strong)" strokeWidth="1.5"></rect>
          <line x1="1" y1="24" x2="359" y2="24" stroke="var(--line)" strokeWidth="1.5"></line>
          <circle cx="16" cy="12.5" r="4" fill="var(--line-strong)"></circle>
          <circle cx="30" cy="12.5" r="4" fill="var(--line-strong)"></circle>
          <circle cx="44" cy="12.5" r="4" fill="var(--line-strong)"></circle>

          {boxes.map((b) => {
            const it = items[b.i];
            return (
              <g key={b.i} className="lm-box" style={{ '--delay': `${200 + b.i * 380}ms`, '--i': b.i } as CSSProperties}>
                <rect
                  x={b.x}
                  y={b.y}
                  width={b.w}
                  height={b.h}
                  rx="8"
                  fill={it.color}
                  fillOpacity="0.1"
                  stroke={it.color}
                  strokeWidth="2"
                />
                <text x={b.lx} y={b.ly} className="lm-role">
                  {it.role}
                </text>
              </g>
            );
          })}

          {/* Angedeuteter Inhalt im main */}
          <g className="lm-content" style={{ '--delay': '1100ms', '--i': 3 } as CSSProperties}>
            <rect x="26" y="114" width="120" height="12" rx="3" fill="var(--fg)" fillOpacity="0.75"></rect>
            <rect x="26" y="136" width="190" height="6" rx="3" fill="var(--line-strong)"></rect>
            <rect x="26" y="148" width="176" height="6" rx="3" fill="var(--line-strong)"></rect>
            <rect x="26" y="160" width="184" height="6" rx="3" fill="var(--line-strong)"></rect>
            <rect x="26" y="180" width="84" height="24" rx="12" fill="#d6186f" fillOpacity="0.85"></rect>
            <rect x="252" y="114" width="70" height="8" rx="3" fill="var(--fg)" fillOpacity="0.6"></rect>
            <rect x="252" y="130" width="82" height="6" rx="3" fill="var(--line-strong)"></rect>
            <rect x="252" y="142" width="74" height="6" rx="3" fill="var(--line-strong)"></rect>
          </g>
        </svg>

        <ul className="lm-list">
          {items.map((it, i) => (
            <li key={it.el} style={{ '--delay': `${300 + i * 380}ms`, '--i': i } as CSSProperties}>
              <span className="lm-swatch" style={{ background: it.color }} aria-hidden="true" />
              <span>
                <span className="lm-name">
                  <code>&lt;{it.el}&gt;</code> wird zu <strong>{it.role}</strong>
                </span>
                <span className="lm-text">
                  {it.name}. {it.text}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption>
        Landmarks sind die Landkarte einer Seite. Screenreader listen sie auf und springen direkt hin. Die Rollen
        entstehen von selbst, wenn du die passenden HTML-Elemente nimmst.
      </figcaption>
    </figure>
  );
}

export default SemanticLandmarks;
