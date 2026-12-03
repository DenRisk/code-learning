import Link from 'next/link';
import { Icon } from '@/components/react/Icon';
import { PriorityBadges } from '@/components/lesson/PriorityBadges';
import { lessonHref, lessonPriority, type Lesson } from '@/lib/content';

/** Karte einer Lektion auf der Themenseite. Der Gelesen-Haken kommt vom ProgressPainter. */
export function LessonCard({ lesson, number }: { lesson: Lesson; number: number }) {
  return (
    <Link href={lessonHref(lesson)} className="lesson-card" data-lesson-id={lesson.id}>
      <span className="flex items-center justify-between gap-3">
        <span className="flex items-baseline gap-3">
          <span className="lesson-num" aria-hidden="true">
            {String(number).padStart(2, '0')}
          </span>
          <span className="text-[13px] text-fg-soft">{lesson.data.level}</span>
        </span>
        <span className="done-badge" aria-hidden="true">
          <Icon name="check" size={14} strokeWidth={3} /> Gelesen
        </span>
      </span>
      <span className="lesson-title">
        <span className="sr-only">Lektion {number}: </span>
        {lesson.data.title}
        <span className="sr-only" data-done-label />
      </span>
      <span className="text-[15px] leading-[1.5] text-fg-soft">{lesson.data.summary}</span>
      <PriorityBadges priority={lessonPriority(lesson)} />
      <span className="tag-list mt-auto pt-2">
        <span className="sr-only">Stichworte: </span>
        {lesson.data.tags.map((t) => (
          <span key={t} className="tag">
            {t}
          </span>
        ))}
      </span>
    </Link>
  );
}
