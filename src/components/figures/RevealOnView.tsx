'use client';

import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';

type Props = ComponentPropsWithoutRef<'figure'> & {
  /** Anteil, der sichtbar sein muss, bevor die Animation startet */
  threshold?: number;
};

/**
 * <figure>, die ihre Aufbau-Animation erst startet, wenn sie ins Bild kommt.
 * Setzt `data-armed` (Startzustand verstecken) und dann `data-play` (Animation läuft).
 * Die eigentliche Animation steht im CSS der Grafik, nur unter
 * `prefers-reduced-motion: no-preference`. Ohne JavaScript ist die Grafik sofort komplett da.
 */
export function RevealOnView({ threshold = 0.3, children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const fig = ref.current;
    if (!fig || !('IntersectionObserver' in window)) return;
    fig.setAttribute('data-armed', '');
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          fig.setAttribute('data-play', '');
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(fig);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <figure ref={ref} {...rest}>
      {children}
    </figure>
  );
}
