import type { ReactNode } from 'react';

/**
 * Zuklappbarer Block „Genauer hingeschaut“ für Sonderfälle, Normen und Interview-Tiefe.
 * Der Haupttext bleibt so kurz und verständlich; wer mehr will, klappt auf.
 * Natives <details>: per Klick, Enter oder Leertaste bedienbar, ohne Skript.
 * Pagefind indexiert den Inhalt trotzdem (er steht im HTML).
 */
export function Deeper({ title = 'Genauer hingeschaut', children }: { title?: string; children: ReactNode }) {
  return (
    <details className="deeper">
      <summary>{title}</summary>
      <div className="deeper-body">{children}</div>
    </details>
  );
}

export default Deeper;
