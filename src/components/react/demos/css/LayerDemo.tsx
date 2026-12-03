'use client';

import { useState } from 'react';
import { DemoFrame } from './DemoFrame';

/**
 * Lektion „Cascade Layers“: Zwei Regeln färben denselben Button. Welche gewinnt, hängt nur an der Reihenfolge der Layer,
 * nicht an der Spezifität. Das erzeugte CSS steht als echtes <style> in der Seite und wird darunter angezeigt.
 * Die Layer-Namen beginnen mit "demo-", damit sie nicht mit den Layern von Tailwind kollidieren.
 */
export default function LayerDemo() {
  const [order, setOrder] = useState<'base-first' | 'components-first'>('base-first');
  const [strong, setStrong] = useState(false);

  const layers = order === 'base-first' ? 'demo-base, demo-components' : 'demo-components, demo-base';
  const baseSelector = strong ? '#demo-btn.hc-layer-btn' : '.hc-layer-btn';
  const css = `@layer ${layers};

@layer demo-base {
  ${baseSelector} { background: #6b2a8c; } /* Violett */
}

@layer demo-components {
  .hc-layer-btn { background: #d6186f; } /* Magenta */
}`;
  const winner = order === 'base-first' ? 'demo-components' : 'demo-base';

  return (
    <DemoFrame
      title="Wer gewinnt: Reihenfolge oder Spezifität?"
      task={
        <p>
          Zwei Regeln färben denselben Button. Tausch die Reihenfolge der Layer und mach den Selektor in <code>demo-base</code>{' '}
          spezifischer. Achte darauf, was die Farbe wirklich ändert.
        </p>
      }
    >
      <style>{css}</style>
      <div className="hc-layer-controls">
        <fieldset className="hc-fieldset">
          <legend className="font-semibold">Reihenfolge der Layer</legend>
          <label className="hc-toggle">
            <input type="radio" name="hc-layer-order" checked={order === 'base-first'} onChange={() => setOrder('base-first')} />
            base, dann components
          </label>
          <label className="hc-toggle">
            <input
              type="radio"
              name="hc-layer-order"
              checked={order === 'components-first'}
              onChange={() => setOrder('components-first')}
            />
            components, dann base
          </label>
        </fieldset>
        <label className="hc-toggle self-end">
          <input type="checkbox" checked={strong} onChange={(e) => setStrong(e.target.checked)} />
          Selektor in base mit ID verstärken
        </label>
      </div>

      <div className="hc-layer-result">
        <button type="button" id="demo-btn" className="hc-layer-btn">
          Jetzt buchen
        </button>
        <p role="status">
          Es gewinnt <strong>{winner}</strong> ({winner === 'demo-base' ? 'violett' : 'magenta'}), weil dieser Layer zuletzt
          deklariert ist.
          {strong && winner === 'demo-components' && ' Die ID in base hilft nicht: Spezifität zählt nur innerhalb eines Layers.'}
        </p>
      </div>
      {/* tabIndex: Auf schmalen Bildschirmen scrollt der Code waagerecht, dann muss er per Tastatur erreichbar sein */}
      <pre className="hc-pre" tabIndex={0} aria-label="Aktuelles CSS">
        <code>{css}</code>
      </pre>
    </DemoFrame>
  );
}
