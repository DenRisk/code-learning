'use client';

import '../../../../styles/demos/lade-zeitleiste.css';

// Gemeinsame Zeitleiste für die Lade-Modelle in script-laden, ressourcen-laden und resource-hints.
// Sie zeichnet nur. Alle Zeiten rechnet die jeweilige Demo aus, nichts davon ist gemessen.

export type BarKind = 'lesen' | 'laden' | 'importe' | 'verbinden' | 'warten' | 'laufen' | 'umsonst';

export interface TimeBar {
  kind: BarKind;
  from: number;
  to: number;
}
export interface TimeRow {
  name: string;
  bars: TimeBar[];
}
export interface TimeMark {
  label: string;
  at: number;
}

const KIND_LABEL: Record<BarKind, string> = {
  lesen: 'HTML lesen',
  laden: 'lädt',
  importe: 'Importe laden',
  verbinden: 'verbindet',
  warten: 'wartet',
  laufen: 'läuft',
  umsonst: 'umsonst',
};

export const ms = (v: number) => `${Math.round(v).toLocaleString('de-DE')} ms`;

interface Props {
  /** Beschriftung für Screenreader */
  label: string;
  /** Ende der Skala. Fest pro Demo, damit sich nur die Balken bewegen. */
  max: number;
  rows: TimeRow[];
  marks?: TimeMark[];
  /** Andere Namen für einzelne Balkenarten */
  names?: Partial<Record<BarKind, string>>;
}

export function LadeZeitleiste({ label, max, rows, marks = [], names = {} }: Props) {
  const pct = (v: number) => `${(Math.min(v, max) / max) * 100}%`;
  const nameOf = (k: BarKind) => names[k] ?? KIND_LABEL[k];
  const shift = (at: number) => (at > max * 0.7 ? '-100%' : at < max * 0.2 ? '0' : '-50%');
  const kinds = [...new Set(rows.flatMap((r) => r.bars.filter((b) => b.to > b.from).map((b) => b.kind)))];
  return (
    <figure className="lz" aria-label={label}>
      <ul className="lz-grid">
        {marks.map((m, i) => (
          <li key={m.label} className="lz-head" data-nr={i + 1}>
            <span className="lz-head-label" style={{ left: pct(m.at), transform: `translateX(${shift(m.at)})` }}>
              {m.label}: {ms(m.at)}
            </span>
          </li>
        ))}
        {rows.map((r) => (
          <li key={r.name} className="lz-row">
            <span className="lz-name">{r.name}</span>
            <span className="lz-track">
              <span className="sr-only">
                {r.bars
                  .filter((b) => b.to > b.from)
                  .map((b) => `${nameOf(b.kind)} von ${Math.round(b.from)} bis ${ms(b.to)}`)
                  .join(', ')}
              </span>
              {r.bars
                .filter((b) => b.to > b.from)
                .map((b, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={`lz-bar lz-k-${b.kind}`}
                    style={{ left: pct(b.from), width: `calc(${pct(b.to)} - ${pct(b.from)})` }}
                  />
                ))}
              {marks.map((m, i) => (
                <span key={m.label} aria-hidden="true" className="lz-mark" data-nr={i + 1} style={{ left: pct(m.at) }} />
              ))}
            </span>
          </li>
        ))}
        <li className="lz-axis" aria-hidden="true">
          <span>0</span>
          <span>{ms(max)} (Modell)</span>
        </li>
      </ul>
      <div className="lz-legend" aria-hidden="true">
        {kinds.map((k) => (
          <span key={k}>
            <span className="lz-key">
              <span className={`lz-bar lz-k-${k}`} />
            </span>
            {nameOf(k)}
          </span>
        ))}
      </div>
    </figure>
  );
}
