import type { ReactNode } from 'react';

/**
 * Alltagsbild vor dem Fachbegriff: ein kurzer Vergleich aus dem Alltag,
 * optional mit kleiner Grafik (SVG als Kind). Steht am Anfang eines Abschnitts.
 * Bewusst kein <aside>: sonst entstehen viele gleichnamige Landmarks (axe landmark-unique).
 */
export function Analogy({ title = 'Stell dir vor', figure, children }: { title?: string; figure?: ReactNode; children: ReactNode }) {
  return (
    <div className="analogy">
      {figure && <div className="analogy-figure" aria-hidden="true">{figure}</div>}
      <div className="analogy-text">
        <p className="analogy-head">{title}</p>
        {children}
      </div>
    </div>
  );
}

export default Analogy;
