// Animierte Grafik: Anatomie eines guten Formularfelds.
// Label, Hinweis und Fehlertext hängen über ids am Feld. Die Linien zeichnen sich nacheinander.
import type { CSSProperties } from 'react';
import '@/styles/figures/form-field-anatomy.css';

const parts = [
  {
    n: 1,
    name: 'Label',
    code: '<label for="email">',
    text: 'zeigt auf id="email". Daraus wird der Name des Feldes.',
  },
  {
    n: 2,
    name: 'Hinweis',
    code: 'id="email-hint"',
    text: 'hängt per aria-describedby am Feld und wird als Beschreibung mitgelesen.',
  },
  {
    n: 3,
    name: 'Feld',
    code: 'type="email" autocomplete="email" required',
    text: 'Nach der Prüfung kommt aria-invalid="true" dazu.',
  },
  {
    n: 4,
    name: 'Fehlertext',
    code: 'id="email-error"',
    text: 'steht ebenfalls in aria-describedby und sagt, was zu tun ist.',
  },
];

export function FormFieldAnatomy() {
  return (
    <figure className="figure ffa">
      <div className="ffa-grid">
        <svg viewBox="0 0 440 170" className="ffa-svg" role="img" aria-labelledby="ffa-title">
          <title id="ffa-title">
            Ein Formularfeld mit vier Teilen: Label „E-Mail-Adresse“, Hinweis „Für die Bestellbestätigung.“, das
            Eingabefeld mit rotem Rahmen und der Fehlertext „Bitte gib eine gültige Adresse ein.“ Linien verbinden Label,
            Hinweis und Fehlertext mit dem Feld.
          </title>

          {/* Nummern */}
          <g className="ffa-badges">
            <circle cx="14" cy="25" r="10"></circle>
            <text x="14" y="29.5">
              1
            </text>
            <circle cx="14" cy="55" r="10"></circle>
            <text x="14" y="59.5">
              2
            </text>
            <circle cx="14" cy="96" r="10"></circle>
            <text x="14" y="100.5">
              3
            </text>
            <circle cx="14" cy="145" r="10"></circle>
            <text x="14" y="149.5">
              4
            </text>
          </g>

          {/* Das Feld selbst */}
          <text x="34" y="31" className="ffa-label">
            E-Mail-Adresse
          </text>
          <text x="34" y="60" className="ffa-hint">
            Für die Bestellbestätigung.
          </text>
          <rect x="34" y="74" width="282" height="44" rx="9" className="ffa-input"></rect>
          <text x="48" y="102" className="ffa-value">
            max@example
          </text>
          <path d="M41 137.5 34.5 149h13L41 137.5Z" className="ffa-warn"></path>
          <text x="54" y="150" className="ffa-error">
            Bitte gib eine gültige Adresse ein.
          </text>

          {/* Verknüpfungen über ids */}
          <path
            d="M184 25H400Q412 25 412 37V84Q412 96 400 96H320"
            pathLength="100"
            className="ffa-link ffa-link--label ffa-step-1"
            style={{ '--delay': '200ms' } as CSSProperties}
          ></path>
          <path
            d="M240 55H380Q392 55 392 67V72Q392 84 380 84H320"
            pathLength="100"
            className="ffa-link ffa-link--desc ffa-step-2"
            style={{ '--delay': '650ms' } as CSSProperties}
          ></path>
          <path
            d="M326 145H360Q372 145 372 133V120Q372 108 360 108H320"
            pathLength="100"
            className="ffa-link ffa-link--desc ffa-step-3"
            style={{ '--delay': '1100ms' } as CSSProperties}
          ></path>
          <circle
            cx="320"
            cy="96"
            r="4"
            className="ffa-dot ffa-dot--label ffa-step-1b"
            style={{ '--delay': '900ms' } as CSSProperties}
          ></circle>
          <circle
            cx="320"
            cy="84"
            r="4"
            className="ffa-dot ffa-dot--desc ffa-step-2b"
            style={{ '--delay': '1350ms' } as CSSProperties}
          ></circle>
          <circle
            cx="320"
            cy="108"
            r="4"
            className="ffa-dot ffa-dot--desc ffa-step-3b"
            style={{ '--delay': '1800ms' } as CSSProperties}
          ></circle>
        </svg>

        <div>
          <ol className="ffa-list">
            {parts.map((p, i) => (
              <li key={p.n} style={{ '--delay': `${250 + i * 160}ms` } as CSSProperties}>
                <span className="ffa-num" aria-hidden="true">
                  {p.n}
                </span>
                <span>
                  <span className="ffa-name">{p.name}</span>
                  <code className="ffa-code">{p.code}</code>
                  <span className="ffa-text">{p.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="ffa-legend">
            <span className="ffa-swatch ffa-swatch--label" aria-hidden="true"></span> Name über <code>for</code> und{' '}
            <code>id</code> <span className="ffa-swatch ffa-swatch--desc" aria-hidden="true"></span> Beschreibung über{' '}
            <code>aria-describedby</code>
          </p>
        </div>
      </div>
      <p className="ffa-speech">
        <span className="ffa-speech-head">Vorgelesen, ungefähr:</span> „E-Mail-Adresse, Eingabefeld, Pflichtfeld,
        ungültige Eingabe, Für die Bestellbestätigung. Bitte gib eine gültige Adresse ein.“
      </p>
      <figcaption>
        Ein gutes Feld besteht aus mehr als dem Eingabefeld. Label, Hinweis und Fehlertext sind sichtbar und zusätzlich
        über ids verknüpft. So kommen sie auch beim Screenreader an.
      </figcaption>
    </figure>
  );
}

export default FormFieldAnatomy;
