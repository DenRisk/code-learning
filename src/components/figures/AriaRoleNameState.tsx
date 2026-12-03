// Animierte Grafik: Aus HTML + ARIA wird im Accessibility Tree Rolle, Name und Zustand.
// Beim Scrollen (oder einmal nach dem Laden) springt aria-expanded von false auf true.
import '@/styles/figures/aria-role-name-state.css';

const rows = [
  { key: 'Rolle', from: 'aus <button>', y: 70 },
  { key: 'Name', from: 'aus dem Inhalt', y: 118 },
  { key: 'Zustand', from: 'aus aria-expanded', y: 166 },
];

export function AriaRoleNameState() {
  return (
    <figure className="figure rns">
      {/* Auf schmalen Screens seitlich scrollbar statt winziger Schrift. tabindex, damit das auch per Tastatur geht. */}
      <div
        className="rns-scroll"
        tabIndex={0}
        role="group"
        aria-label="Grafik Rolle, Name, Zustand, auf schmalen Bildschirmen seitlich scrollbar"
      >
        <svg viewBox="0 0 640 212" className="rns-svg" role="img" aria-labelledby="rns-title">
          <title id="rns-title">
            Ein button-Element mit aria-expanded wird im Accessibility Tree zu drei Angaben: Rolle Schalter, Name
            „Versand“ und Zustand eingeklappt. Wechselt aria-expanded auf true, lautet der Zustand ausgeklappt.
          </title>

          {/* Links: der Code */}
          <rect x="2" y="16" width="262" height="180" rx="14" fill="#241431"></rect>
          <text x="20" y="42" className="rns-cap">
            HTML
          </text>
          <text x="20" y="76" className="rns-code">
            <tspan className="rns-tag">&lt;button</tspan>
          </text>
          <text x="20" y="100" className="rns-code">
            <tspan dx="16" className="rns-attr">aria-expanded</tspan><tspan>=</tspan>
          </text>
          <text x="140" y="100" className="rns-code rns-val rns-off">
            "false"
          </text>
          <text x="140" y="100" className="rns-code rns-val rns-on-abs">
            "true"
          </text>
          <text x="20" y="124" className="rns-code">
            <tspan dx="16" className="rns-attr">aria-controls</tspan><tspan>=</tspan><tspan className="rns-val">"versand"</tspan><tspan className="rns-tag">&gt;</tspan>
          </text>
          <text x="36" y="148" className="rns-code rns-plain">
            Versand
          </text>
          <text x="20" y="172" className="rns-code">
            <tspan className="rns-tag">&lt;/button&gt;</tspan>
          </text>

          {/* Mitte: Pfeil */}
          <g className="rns-arrow">
            <path d="M 278 106 H 352" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round"></path>
            <path
              d="M 342 96 L 354 106 L 342 116"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            ></path>
            <text x="316" y="86" textAnchor="middle" className="rns-mid">
              Browser
            </text>
            <text x="316" y="136" textAnchor="middle" className="rns-mid-soft">
              baut den
            </text>
            <text x="316" y="152" textAnchor="middle" className="rns-mid-soft">
              Baum
            </text>
          </g>

          {/* Rechts: der Knoten im Accessibility Tree */}
          <rect x="368" y="16" width="270" height="180" rx="14" fill="var(--bg)" stroke="var(--line-strong)"></rect>
          <text x="386" y="42" className="rns-cap-tree">
            Accessibility Tree
          </text>
          {rows.map((r) => (
            <g key={r.key}>
              <text x="386" y={r.y} className="rns-key">
                {r.key}
              </text>
              <text x="386" y={r.y + 17} className="rns-from">
                {r.from}
              </text>
            </g>
          ))}
          <text x="476" y="70" className="rns-value">
            Schalter
          </text>
          <text x="476" y="118" className="rns-value">
            „Versand“
          </text>
          <text x="476" y="166" className="rns-value rns-state rns-off">
            eingeklappt
          </text>
          <text x="476" y="166" className="rns-value rns-state rns-on-abs">
            ausgeklappt
          </text>
        </svg>
      </div>
      <figcaption>
        ARIA ändert nur diese Beschreibung, nicht das Verhalten. Die Rolle kommt hier gratis vom{' '}
        <code>&lt;button&gt;</code>, der Name aus seinem Text. Den Zustand musst du per <code>aria-expanded</code>{' '}
        selbst pflegen. Ändert sich der Wert, meldet der Screenreader „ausgeklappt“.
      </figcaption>
    </figure>
  );
}

export default AriaRoleNameState;
