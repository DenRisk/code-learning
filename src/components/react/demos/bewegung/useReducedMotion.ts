import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Liest die echte Systemeinstellung „Bewegung reduzieren“ und reagiert live auf Änderungen.
 * null heißt: noch unbekannt (vor dem ersten Effekt, z.B. beim Server-Rendering).
 */
export function useSystemReducedMotion(): boolean | null {
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return reduced;
}
