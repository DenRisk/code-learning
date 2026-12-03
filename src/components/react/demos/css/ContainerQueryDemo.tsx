'use client';

import { useId, useState } from 'react';
import { DemoFrame } from './DemoFrame';

/** Lektion „Container Queries“: Dieselbe Karte ändert ihr Layout, nur weil ihr Container breiter wird. */
export default function ContainerQueryDemo() {
  const [width, setWidth] = useState(300);
  const id = useId();
  const layout = width >= 520 ? 'breit: nebeneinander, mit Preisspalte' : width >= 360 ? 'mittel: Bild links, Text rechts' : 'schmal: alles untereinander';

  return (
    <DemoFrame
      title="Eine Karte, drei Layouts"
      task={
        <p>
          Zieh den Regler oder nutze die Pfeiltasten. Das Fenster bleibt gleich breit, nur der Container um die Karte ändert sich.
          Die Karte reagiert trotzdem.
        </p>
      }
    >
      <div className="hc-controls">
        <label htmlFor={`${id}-w`} className="font-semibold">
          Breite des Containers
        </label>
        <input
          id={`${id}-w`}
          type="range"
          min={220}
          max={640}
          step={10}
          value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
          aria-valuetext={`${width} Pixel, Layout ${layout}`}
        />
        <output htmlFor={`${id}-w`} className="hc-readout">
          {width} px · {layout}
        </output>
      </div>

      <div className="hc-cq" style={{ width }}>
        <article className="hc-card">
          <div className="hc-card-img" aria-hidden="true" />
          <div className="hc-card-text">
            <h4 className="hc-card-title">Sitzsack „Wolke“</h4>
            <p className="hc-card-desc">Weich, waschbar und groß genug für zwei.</p>
          </div>
          <div className="hc-card-buy">
            <p className="hc-card-price">89 €</p>
            <button type="button" className="hc-card-btn">
              In den Warenkorb
            </button>
          </div>
        </article>
      </div>
    </DemoFrame>
  );
}
