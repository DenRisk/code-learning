'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from '@/components/react/Icon';
import type { NavTopic } from '@/lib/content';

interface Props {
  tree: NavTopic[];
  /** Eindeutige ids, weil die Navigation zweimal im DOM steht (Seitenleiste und mobiles Menü) */
  idPrefix?: string;
}

/**
 * Themen und Lektionen (nur verfügbare Themen, geplante stehen auf der Startseite).
 * Nur das Thema, in dem du gerade bist, zeigt seine Lektionen. Die anderen stehen als Link darunter.
 * Die aktuelle Seite kommt aus der URL, der Lesefortschritt von ProgressPainter.
 */
export function Sidebar({ tree, idPrefix = 'nav' }: Props) {
  const pathname = usePathname();
  const active = tree.filter((t) => t.status === 'active');
  const current = active.find((t) => pathname?.startsWith(t.href)) ?? active[0];

  return (
    <nav aria-label="Themen" className="sidebar text-[15px]">
      <ul className="flex flex-col gap-6">
        {active.map((topic) => (
          <li key={topic.id}>
            <Link
              href={topic.href}
              className="topic-link flex items-baseline gap-2 font-display text-[17px] font-extrabold tracking-tight text-fg no-underline"
              aria-current={pathname === topic.href ? 'page' : undefined}
            >
              {topic.title}
              <span className="font-sans text-[13px] font-medium tracking-normal text-fg-soft">{topic.subtitle}</span>
            </Link>
            {topic.id === current?.id && (
              <ul className="mt-3 flex flex-col gap-4">
                {/* Nur Kategorien mit fertigen Lektionen. Der ganze Kursplan steht auf der Themenseite. */}
                {topic.groups.filter((g) => g.lessons.length > 0).map((group) => {
                  const labelId = `${idPrefix}-g-${topic.id}-${group.id}`;
                  return (
                    <li key={group.id}>
                      <p className="mb-1 text-[12px] font-bold tracking-[0.2em] text-fg-soft uppercase" id={labelId}>
                        {group.title}
                      </p>
                      <ul aria-labelledby={labelId} className="lesson-list flex flex-col">
                        {group.lessons.map((lesson) => (
                          <li key={lesson.id}>
                            <Link
                              href={lesson.href}
                              className="lesson-link"
                              data-lesson-id={lesson.id}
                              aria-current={pathname === lesson.href ? 'page' : undefined}
                            >
                              <span className="nav-dot" aria-hidden="true">
                                <Icon name="check" size={10} strokeWidth={3.5} />
                              </span>
                              <span>
                                {lesson.title}
                                <span className="sr-only" data-done-label />
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
