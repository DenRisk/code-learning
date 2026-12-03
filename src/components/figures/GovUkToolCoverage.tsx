// Grafik: GOV.UK-Studie 2017. 143 eingebaute Barrieren, 10 Tools.
// Punktraster: 101 Barrieren fand mindestens ein Tool, 42 fand keins. Darunter die Zahlen als Tabelle mit Balken.
import type { CSSProperties } from 'react';
import '@/styles/figures/gov-uk-tool-coverage.css';

const total = 143;
const none = 42;
const found = total - none; // 101, also rund 71 %
const cols = 26;
const step = 20;
const size = 16;
const cells = Array.from({ length: total }, (_, i) => ({
  x: (i % cols) * step,
  y: Math.floor(i / cols) * step,
  found: i < found,
  i,
}));
const rows = Math.ceil(total / cols);
const width = cols * step - (step - size);
const height = rows * step - (step - size);

const bars = [
  { label: 'Von mindestens einem der 10 Tools gefunden', pct: 71, extra: `${found} von ${total}`, kind: 'found' },
  { label: 'Vom besten einzelnen Tool gefunden', pct: 41, extra: 'Asqatasun, mit Hinweisen zur Handprüfung', kind: 'best' },
  { label: 'Von keinem Tool gefunden', pct: 29, extra: `${none} von ${total}`, kind: 'none' },
];

export function GovUkToolCoverage() {
  return (
    <figure className="figure govuk">
      <svg viewBox={`0 0 ${width} ${height}`} className="govuk-grid" role="img" aria-labelledby="govuk-title">
        <title id="govuk-title">
          143 Barrieren als Punkte: 101 davon fand mindestens eines der 10 Tools, 42 fand keines.
        </title>
        {cells.map((c) => (
          <rect
            key={c.i}
            x={c.x + (c.found ? 0 : 1)}
            y={c.y + (c.found ? 0 : 1)}
            width={c.found ? size : size - 2}
            height={c.found ? size : size - 2}
            rx="4"
            className={`govuk-cell ${c.found ? 'is-found' : 'is-none'}`}
            style={{ '--i': c.i } as CSSProperties}
          />
        ))}
      </svg>
      <ul className="govuk-legend">
        <li>
          <span className="govuk-swatch is-found" aria-hidden="true"></span> gefunden von mindestens einem Tool
        </li>
        <li>
          <span className="govuk-swatch is-none" aria-hidden="true"></span> von keinem Tool gefunden
        </li>
      </ul>

      <table className="govuk-table">
        <caption className="sr-only">Ergebnisse der GOV.UK-Studie 2017 in Prozent der 143 Barrieren</caption>
        <thead>
          <tr>
            <th scope="col">Messung</th>
            <th scope="col">Anteil</th>
            <th scope="col" className="govuk-barcell">
              <span className="sr-only">Balken</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {bars.map((b, i) => (
            <tr key={b.kind}>
              <th scope="row">
                {b.label}{' '}
                <span className="govuk-extra">{b.extra}</span>
              </th>
              <td className="govuk-pct">{b.pct} %</td>
              <td className="govuk-barcell">
                <svg viewBox="0 0 100 12" preserveAspectRatio="none" className="govuk-bar" aria-hidden="true">
                  <rect x="0" y="0" width="100" height="12" rx="6" className="govuk-track" />
                  <rect
                    x="0"
                    y="0"
                    width={b.pct}
                    height="12"
                    rx="6"
                    className={`govuk-fill is-${b.kind}`}
                    style={{ '--delay': `${300 + i * 160}ms` } as CSSProperties}
                  />
                </svg>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <figcaption>
        GOV.UK-Studie von 2017: Eine absichtlich schlechte Testseite mit 143 Barrieren, geprüft mit 10 Tools. Gezählt
        wurden verschiedene Arten von Barrieren, nicht wie oft sie vorkommen. Selbst alle Tools zusammen übersahen 29 %.
      </figcaption>
    </figure>
  );
}

export default GovUkToolCoverage;
