'use client';

import type { ReactNode } from 'react';

/**
 * Selbst gezeichnete Übungsbilder für den Alt-Text-Trainer.
 * Jedes Bild hat einen Namen über aria-label, damit auch Screenreader-Nutzer wissen,
 * worum es in der Übung geht.
 */

function Target({ children }: { children: ReactNode }) {
  return (
    <span className="alt-target">
      <span className="alt-target-tag" aria-hidden="true">
        Bild
      </span>
      {children}
    </span>
  );
}

export function LogoScene() {
  return (
    <div className="alt-mock">
      <div className="alt-mock-bar">
        <Target>
          <svg viewBox="0 0 150 40" width="150" height="40" role="img" aria-label="Übungsbild: Logo mit Rad-Symbol und dem Schriftzug Kiezrad">
            <circle cx="20" cy="20" r="14" fill="none" stroke="#6b2a8c" strokeWidth="4" />
            <circle cx="20" cy="20" r="3" fill="#6b2a8c" />
            <path d="M20 6v28M6 20h28M10 10l20 20M30 10 10 30" stroke="#6b2a8c" strokeWidth="1.5" />
            <text x="42" y="27" fontSize="21" fontWeight="800" fill="#1e1226" fontFamily="inherit">
              Kiezrad
            </text>
          </svg>
        </Target>
        <span className="alt-mock-nav" aria-hidden="true">
          <span>Räder</span>
          <span>Werkstatt</span>
          <span>Kontakt</span>
        </span>
      </div>
    </div>
  );
}

export function WaveScene() {
  return (
    <div className="alt-mock">
      <p className="alt-mock-h">Unsere Werkstatt</p>
      <p className="alt-mock-text">Wir reparieren Räder aller Marken, meist am selben Tag.</p>
      <div style={{ margin: '14px 0' }}>
        <Target>
          <svg viewBox="0 0 300 24" width="300" height="24" role="img" aria-label="Übungsbild: geschwungene Wellenlinie zwischen zwei Abschnitten">
            <path d="M2 12c25-14 50-14 75 0s50 14 75 0 50-14 75 0 50 14 71 0" fill="none" stroke="#ff8a5b" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </Target>
      </div>
      <p className="alt-mock-h">Öffnungszeiten</p>
      <p className="alt-mock-text">Montag bis Freitag, 9 bis 18 Uhr.</p>
    </div>
  );
}

export function SearchScene() {
  return (
    <div className="alt-mock">
      <div className="alt-mock-search">
        <span className="alt-mock-input" aria-hidden="true">
          Shop durchsuchen
        </span>
        <Target>
          <span className="alt-mock-btn">
            <svg viewBox="0 0 24 24" width="24" height="24" role="img" aria-label="Übungsbild: weiße Lupe auf einem Button">
              <circle cx="11" cy="11" r="7" fill="none" stroke="#fff" strokeWidth="2.5" />
              <path d="m20 20-3.5-3.5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </span>
        </Target>
      </div>
    </div>
  );
}

export function ProductScene() {
  return (
    <div className="alt-mock" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
      <Target>
        <svg viewBox="0 0 120 100" width="120" height="100" role="img" aria-label="Übungsbild: violetter Rucksack mit orangefarbener Fronttasche">
          <rect width="120" height="100" rx="10" fill="#fff1f5" />
          <rect x="34" y="22" width="52" height="66" rx="16" fill="#6b2a8c" />
          <rect x="42" y="50" width="36" height="28" rx="8" fill="#ff8a5b" />
          <path d="M48 22c0-9 24-9 24 0" fill="none" stroke="#2a1236" strokeWidth="5" strokeLinecap="round" />
          <rect x="54" y="57" width="12" height="4" rx="2" fill="#2a1236" />
        </svg>
      </Target>
      <div>
        <p className="alt-mock-h">Wanderrucksack 28 L</p>
        <p className="alt-mock-text">Wasserabweisend, 1,1 kg</p>
        <p style={{ fontWeight: 800, fontSize: 18 }}>89,00 €</p>
      </div>
    </div>
  );
}

const QUARTERS = [
  { q: 'Q1', v: 120 },
  { q: 'Q2', v: 135 },
  { q: 'Q3', v: 128 },
  { q: 'Q4', v: 180 },
];

export function ChartScene() {
  return (
    <div className="alt-mock">
      <p className="alt-mock-h">Umsatz 2026</p>
      <div style={{ marginTop: 10 }}>
        <Target>
          <svg viewBox="0 0 260 150" width="260" height="150" role="img" aria-label="Übungsbild: Balkendiagramm mit vier Balken für die Quartale, der vierte Balken ist am höchsten">
            <path d="M24 126h226" stroke="rgba(30,18,38,.35)" strokeWidth="1.5" />
            {QUARTERS.map((d, i) => {
              const h = (d.v / 180) * 100;
              const x = 40 + i * 54;
              return (
                <g key={d.q}>
                  <rect x={x} y={126 - h} width="34" height={h} rx="4" fill={i === 3 ? '#d6186f' : '#6b2a8c'} />
                  <text x={x + 17} y={120 - h} textAnchor="middle" fontSize="11" fill="#1e1226">
                    {d.v}
                  </text>
                  <text x={x + 17} y={142} textAnchor="middle" fontSize="11" fill="#5b4a63">
                    {d.q}
                  </text>
                </g>
              );
            })}
          </svg>
        </Target>
      </div>
      <table className="alt-mock-table">
        <caption className="sr-only">Umsatz pro Quartal 2026 in Tausend Euro</caption>
        <thead>
          <tr>
            <th scope="col">Quartal</th>
            {QUARTERS.map((d) => (
              <th key={d.q} scope="col">
                {d.q}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Tsd. €</th>
            {QUARTERS.map((d) => (
              <td key={d.q}>{d.v}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function SignScene() {
  return (
    <div className="alt-mock">
      <p className="alt-mock-h">Kiezrad Werkstatt</p>
      <p className="alt-mock-text">Komm einfach vorbei, ein Termin ist nicht nötig.</p>
      <div style={{ marginTop: 12 }}>
        <Target>
          <svg viewBox="0 0 220 110" width="220" height="110" role="img" aria-label="Übungsbild: Schild mit der Aufschrift Heute bis 20 Uhr geöffnet">
            <path d="M60 4 40 30M160 4l20 26" stroke="#5b4a63" strokeWidth="2" />
            <circle cx="60" cy="4" r="3" fill="#5b4a63" />
            <circle cx="160" cy="4" r="3" fill="#5b4a63" />
            <rect x="10" y="30" width="200" height="74" rx="12" fill="#1e1226" />
            <text x="110" y="62" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="inherit">
              Heute bis 20 Uhr
            </text>
            <text x="110" y="88" textAnchor="middle" fontSize="16" fontWeight="600" fill="#ffb38a" fontFamily="inherit">
              geöffnet
            </text>
          </svg>
        </Target>
      </div>
    </div>
  );
}
