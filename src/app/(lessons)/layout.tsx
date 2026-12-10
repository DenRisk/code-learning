import type { ReactNode } from 'react';
import { Sidebar } from '@/components/site/Sidebar';
import { getNavTree } from '@/lib/content';

/**
 * Rahmen für alle Lektionen: Seitennavigation links, Inhalt und Inhaltsverzeichnis daneben.
 * Weil das ein gemeinsames Layout ist, bleibt die Navigation beim Wechsel zwischen Lektionen stehen
 * (samt Scroll-Position), nur der Inhalt wird ausgetauscht.
 */
export default function LessonShell({ children }: { children: ReactNode }) {
  const tree = getNavTree();
  return (
    <div className="lesson-grid mx-auto max-w-[1440px] px-[var(--gutter)]">
      <aside className="lesson-sidebar hidden lg:block" aria-label="Seitennavigation">
        <div className="lesson-nav sticky top-[calc(var(--header-h)+32px)] max-h-[calc(100dvh-var(--header-h)-48px)] overflow-y-auto pr-4 pb-8">
          <Sidebar tree={tree} />
        </div>
      </aside>
      {children}
    </div>
  );
}
