'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { paintProgress, PROGRESS_EVENT } from '@/lib/progress';

/**
 * Markiert gelesene Lektionen überall auf der Seite (Navigation, Lernpfad, Themenübersicht).
 * Läuft nach jedem Seitenwechsel und wenn sich der Fortschritt ändert, auch in anderen Tabs.
 */
export function ProgressPainter() {
  const pathname = usePathname();

  useEffect(() => {
    paintProgress();
  }, [pathname]);

  useEffect(() => {
    const repaint = () => paintProgress();
    window.addEventListener(PROGRESS_EVENT, repaint);
    window.addEventListener('storage', repaint);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, repaint);
      window.removeEventListener('storage', repaint);
    };
  }, []);

  return null;
}
