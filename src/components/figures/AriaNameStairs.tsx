// Animierte Grafik: Rangfolge der Namensberechnung (vereinfacht nach APG) als Treppe.
// Die höchste Stufe links gewinnt zuerst. Die letzte Stufe ist gestrichelt: nur Notlösung.
import type { CSSProperties } from 'react';
import '@/styles/figures/aria-name-stairs.css';

const steps: { label: string; svgLabel?: string; short: string; color: string | null; text: string }[] = [
  { label: 'aria-labelledby', short: 'Verweis auf Text', color: '#d6186f', text: 'Verweist per ID auf sichtbaren Text anderer Elemente. Höchster Rang, darf auch versteckten Text nutzen.' },
  { label: 'aria-label', short: 'Unsichtbarer Text', color: '#b8105c', text: 'Ein String direkt am Element. Nur, wenn es keinen sichtbaren Text gibt.' },
  { label: 'native Quelle', short: 'label, alt …', color: '#6b2a8c', text: '<label> bei Formularfeldern, alt bei Bildern, <legend>, <caption> und <figcaption>.' },
  { label: 'Inhalt', short: 'Text im Element', color: '#5b4a63', text: 'Nur bei Rollen, die ihren Namen aus dem Inhalt holen: Button, Link, Überschrift, Tab, Option.' },
  { label: 'title, placeholder', svgLabel: 'title …', short: 'Notlösung', color: null, text: 'Fallbacks, wenn sonst nichts da ist. Schwache Namen, besser vermeiden.' },
];
const w = 116;
const stepX = 124;
const base = 268;
const stairs = steps.map((s, i) => ({ ...s, x: 6 + i * stepX, y: 22 + i * 42, delay: 120 + i * 140 }));

export function AriaNameStairs() {
  return (
    <figure className="figure stairs">
      <svg viewBox="0 0 632 276" className="stairs-svg" role="img" aria-labelledby="stairs-title">
        <title id="stairs-title">
          Treppe mit fünf Stufen für den zugänglichen Namen, von hoch nach niedrig: aria-labelledby, aria-label, native
          Quelle wie label oder alt, Inhalt des Elements und zuletzt title oder placeholder als Notlösung. Der erste
          Treffer gewinnt.
        </title>
        {stairs.map((s, i) => {
          const weak = s.color ? '' : ' is-weak';
          return (
            <g key={s.label} className="stairs-step" style={{ '--delay': `${s.delay}ms` } as CSSProperties}>
              <rect
                x={s.x}
                y={s.y}
                width={w}
                height={base - s.y}
                rx="12"
                fill={s.color ?? 'none'}
                stroke={s.color ? 'none' : 'var(--line-strong)'}
                strokeWidth="2"
                strokeDasharray={s.color ? undefined : '6 5'}
              />
              <text x={s.x + 12} y={s.y + 34} className={`stairs-num${weak}`}>
                {i + 1}
              </text>
              <text x={s.x + 12} y={s.y + 58} className={`stairs-label${weak}`}>
                {s.svgLabel ?? s.label}
              </text>
              <text x={s.x + 12} y={s.y + 76} className={`stairs-short${weak}`}>
                {s.short}
              </text>
            </g>
          );
        })}
        <g className="stairs-note">
          <text x="626" y="34" textAnchor="end" className="stairs-hint">
            Erster Treffer
          </text>
          <text x="626" y="54" textAnchor="end" className="stairs-hint">
            gewinnt.
          </text>
          <path
            d="M 520 70 C 470 70, 300 40, 150 30"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            className="stairs-arrow"
          ></path>
          <path
            d="M 158 24 L 146 30 L 158 37"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          ></path>
        </g>
      </svg>
      <ol className="stairs-list">
        {steps.map((s, i) => (
          <li key={s.label} style={{ '--delay': `${300 + i * 120}ms` } as CSSProperties}>
            <span
              className="stairs-key"
              style={s.color ? { background: s.color } : undefined}
              data-weak={s.color ? undefined : ''}
              aria-hidden="true"
            >
              {i + 1}
            </span>
            <span>
              <code className="stairs-code">{s.label}</code>
              <span className="stairs-text">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <figcaption>
        Vereinfachte Rangfolge nach der ARIA Authoring Practices Guide. Der Browser geht die Stufen von oben nach unten
        durch. Sobald eine Quelle Text liefert, ist der Name fertig. Alles darunter zählt nicht mehr.
      </figcaption>
    </figure>
  );
}

export default AriaNameStairs;
