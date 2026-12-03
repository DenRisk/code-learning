// Animierte Grafik: drei WCAG-Kriterien rund um den Fokusrahmen, jeweils mit kleiner Skizze.
import '@/styles/figures/focus-ring-criteria.css';

export function FocusRingCriteria() {
  return (
    <figure className="figure fr">
      <ul className="fr-grid">
        <li className="fr-card">
          <svg viewBox="0 0 240 124" className="fr-svg" role="img" aria-labelledby="fr-t1">
            <title id="fr-t1">
              Zwei gleiche Knöpfe. Links ohne Fokusrahmen, weil outline none gesetzt ist. Rechts mit deutlich sichtbarem
              Rahmen.
            </title>
            <rect x="14" y="34" width="92" height="38" rx="19" className="fr-btn"></rect>
            <text x="60" y="58" textAnchor="middle" className="fr-btn-text">
              Senden
            </text>
            <text x="60" y="104" textAnchor="middle" className="fr-note fr-note--bad">
              outline: none
            </text>

            <rect x="134" y="34" width="92" height="38" rx="19" className="fr-btn"></rect>
            <text x="180" y="58" textAnchor="middle" className="fr-btn-text">
              Senden
            </text>
            <rect x="128" y="28" width="104" height="50" rx="25" className="fr-ring" pathLength="1"></rect>
            <text x="180" y="104" textAnchor="middle" className="fr-note fr-note--good">
              sichtbar
            </text>
          </svg>
          <p className="fr-head">
            <span className="fr-id">2.4.7</span> Fokus sichtbar <span className="fr-level">Stufe AA</span>
          </p>
          <p className="fr-text">
            Der Fokus muss sichtbar sein. Wie er aussieht, schreibt das Kriterium nicht vor. Der Standard-Rahmen des
            Browsers reicht. <code>outline: none</code> ohne Ersatz fällt durch.
          </p>
        </li>

        <li className="fr-card">
          <svg viewBox="0 0 240 124" className="fr-svg" role="img" aria-labelledby="fr-t2">
            <title id="fr-t2">
              Ein Sticky-Header schiebt sich über zwei fokussierte Knöpfe. Der linke ist nur zur Hälfte verdeckt, das ist
              auf Stufe AA erlaubt. Der rechte ist komplett verdeckt, das ist ein Verstoß.
            </title>
            <rect x="14" y="34" width="92" height="38" rx="19" className="fr-btn"></rect>
            <text x="60" y="58" textAnchor="middle" className="fr-btn-text">
              Senden
            </text>
            <rect x="9" y="29" width="102" height="48" rx="24" className="fr-ring fr-ring--static"></rect>

            <rect x="136" y="12" width="88" height="30" rx="15" className="fr-btn"></rect>
            <rect x="131" y="7" width="98" height="40" rx="20" className="fr-ring fr-ring--static"></rect>

            <g className="fr-sticky">
              <rect x="0" y="0" width="240" height="52" rx="8" className="fr-sticky-bar"></rect>
              <text x="60" y="22" textAnchor="middle" className="fr-sticky-text">
                Sticky-Header
              </text>
            </g>
            <rect x="131" y="7" width="98" height="40" rx="20" className="fr-ghost"></rect>

            <text x="60" y="104" textAnchor="middle" className="fr-note fr-note--good">
              teilweise: ok
            </text>
            <text x="180" y="104" textAnchor="middle" className="fr-note fr-note--bad">
              komplett: Verstoß
            </text>
          </svg>
          <p className="fr-head">
            <span className="fr-id">2.4.11</span> Fokus nicht verdeckt (Minimum) <span className="fr-level">Stufe AA</span>
          </p>
          <p className="fr-text">
            Sticky-Header, Cookie-Banner oder Chat-Widgets dürfen das fokussierte Element nicht komplett verdecken.
            Teilweise ist auf AA erlaubt. 2.4.12 (AAA) verlangt, dass gar nichts verdeckt ist.
          </p>
        </li>

        <li className="fr-card">
          <svg viewBox="0 0 240 124" className="fr-svg" role="img" aria-labelledby="fr-t3">
            <title id="fr-t3">
              Ein Knopf mit durchgehendem Rahmen, mindestens 2 Pixel dick. Darunter zwei Farbfelder für vorher und
              nachher mit mindestens 3 zu 1 Kontrast.
            </title>
            <rect x="40" y="22" width="140" height="40" rx="20" className="fr-btn"></rect>
            <text x="110" y="47" textAnchor="middle" className="fr-btn-text">
              Senden
            </text>
            <rect x="34" y="16" width="152" height="52" rx="26" className="fr-ring" pathLength="1"></rect>
            <g className="fr-measure">
              <line x1="188" y1="42" x2="202" y2="42" className="fr-leader"></line>
              <text x="206" y="46" className="fr-note">
                2 px
              </text>
              <rect x="52" y="88" width="20" height="20" rx="5" className="fr-swatch-before"></rect>
              <text x="86" y="103" textAnchor="middle" className="fr-note">
                →
              </text>
              <rect x="100" y="88" width="20" height="20" rx="5" className="fr-swatch-after"></rect>
              <text x="130" y="103" className="fr-note">
                mind. 3:1
              </text>
            </g>
          </svg>
          <p className="fr-head">
            <span className="fr-id">2.4.13</span> Fokus-Erscheinungsbild{' '}
            <span className="fr-level fr-level--aaa">Stufe AAA</span>
          </p>
          <p className="fr-text">
            Der Rahmen hat mindestens die Fläche eines 2 px dicken Rands um das Element. Und zwischen vorher und nachher
            liegt ein Kontrastunterschied von mindestens 3:1.
          </p>
        </li>
      </ul>
      <figcaption>
        Drei Kriterien, drei Fragen: Sieht man den Fokus überhaupt (2.4.7)? Ist er nicht hinter etwas versteckt (2.4.11)?
        Ist er groß und kräftig genug (2.4.13)? Ein durchgehender <code>outline</code> von 2 bis 3 px in kräftiger Farbe
        erfüllt meist alle drei.
      </figcaption>
    </figure>
  );
}

export default FocusRingCriteria;
