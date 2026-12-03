'use client';

import { useId, useState } from 'react';
import { DemoFrame } from './DemoFrame';

/**
 * Lektion „:has()“: Drei Eltern reagieren auf ihre Kinder, ohne dass JavaScript eine Klasse setzt.
 * React schaltet nur das Bild ein und aus. Alles andere (Layout, Markierung, Fehlermeldung) ist reines CSS.
 */
export default function HasDemo() {
  const [withImage, setWithImage] = useState(true);
  const id = useId();

  return (
    <DemoFrame
      title="Eltern, die auf ihre Kinder reagieren"
      task={
        <p>
          Schalte das Bild aus, hake die Checkbox an und tipp eine ungültige E-Mail-Adresse ein. Dann klick daneben. Keine der
          drei Boxen bekommt dafür eine Klasse, sie fragen mit <code>:has()</code> ihren Inhalt ab.
        </p>
      }
    >
      <div className="hc-has-grid">
        <div>
          <p className="hc-label">1. Karte mit oder ohne Bild</p>
          <label className="hc-toggle">
            <input type="checkbox" checked={withImage} onChange={(e) => setWithImage(e.target.checked)} />
            Bild in der Karte
          </label>
          <article className="hc-has-card">
            {withImage && <figure className="hc-has-figure" aria-hidden="true" />}
            <div>
              <h4 className="hc-card-title">Workshop Barrierefreiheit</h4>
              <p className="hc-card-desc">Mit Bild: zwei Spalten. Ohne Bild: eine Spalte, der Text nutzt die ganze Breite.</p>
            </div>
          </article>
        </div>

        <div>
          <p className="hc-label">2. Auswahl markieren</p>
          <label className="hc-choice">
            <input type="checkbox" />
            <span>
              <strong>Newsletter abonnieren</strong>
              <span className="hc-card-desc block">Die ganze Box wird markiert, sobald der Haken sitzt.</span>
            </span>
          </label>
        </div>

        <div>
          <p className="hc-label">3. Fehler am Feld</p>
          <div className="hc-field">
            <label htmlFor={`${id}-mail`}>E-Mail-Adresse</label>
            <input id={`${id}-mail`} type="email" placeholder="name@beispiel.de" aria-describedby={`${id}-err`} />
            <p id={`${id}-err`} className="hc-field-error">
              Bitte gib eine E-Mail-Adresse mit @ ein.
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
