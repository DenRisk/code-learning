import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PriorityBadges } from '@/components/lesson/PriorityBadges';
import { LessonCard } from '@/components/site/LessonCard';
import { getTopic, topics } from '@/data/topics';
import { getLessons, lessonHref } from '@/lib/content';

interface Params {
  topic: string;
}

export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return topics.filter((t) => t.status === 'active').map((t) => ({ topic: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const topic = getTopic((await params).topic);
  return topic ? { title: topic.title, description: topic.description } : {};
}

export default async function TopicPage({ params }: { params: Promise<Params> }) {
  const topic = getTopic((await params).topic);
  if (!topic || topic.status !== 'active') notFound();

  const lessons = getLessons(topic.id);
  const ids = lessons.map((l) => l.id).join(',');
  // Nummern folgen dem Kursplan, damit sie gleich bleiben, wenn neue Lektionen dazukommen.
  // Kategorien ohne Kursplan (Accessibility) zählen einfach die geschriebenen Lektionen.
  let n = 0;
  const groups = topic.groups.map((g) => {
    const written = lessons.filter((l) => l.data.group === g.id);
    if (!g.outline) return { ...g, total: written.length, lessons: written.map((l) => ({ lesson: l, number: ++n })), planned: [] };
    const items = g.outline.map((o) => ({ o, number: ++n, lesson: written.find((l) => l.slug === o.slug) }));
    return {
      ...g,
      total: items.length,
      lessons: items.filter((i) => i.lesson).map((i) => ({ lesson: i.lesson!, number: i.number })),
      planned: items.filter((i) => !i.lesson).map((i) => ({ ...i.o, number: i.number })),
    };
  });
  const total = groups.reduce((sum, g) => sum + g.total, 0);

  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[1440px] px-[var(--gutter)] pt-12 outline-none lg:pt-20">
      <header className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-end">
        <div>
          <p className="eyebrow">Thema</p>
          <h1 className="mt-4 text-[clamp(46px,6vw,96px)] leading-[0.98] tracking-[-0.03em]">
            {topic.title}
            <span className="text-accent" aria-hidden="true">
              .
            </span>
          </h1>
          <p className="mt-6 max-w-[52ch] text-[clamp(18px,1.4vw,21px)] leading-[1.5] text-fg-soft">
            {topic.description}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {lessons[0] && (
              <Link href={lessonHref(lessons[0])} className="btn btn-primary">
                Kurs starten
              </Link>
            )}
            <Link href="/themen/" className="btn btn-ghost">
              Alle Themen
            </Link>
          </div>
        </div>
        <div className="card p-6" data-progress>
          <p className="text-[14px] text-fg-soft">Dein Fortschritt</p>
          <p className="mt-1 font-display text-[40px] leading-none font-extrabold tabular-nums">
            <span data-progress-count={ids}>0</span>
            <span className="text-fg-soft"> / {lessons.length}</span>
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-accent-wash" aria-hidden="true">
            <div data-progress-bar className="progress-bar h-full origin-left rounded-full" />
          </div>
          <p className="mt-4 text-[14px] text-fg-soft">
            {total > lessons.length
              ? `${lessons.length} von ${total} geplanten Lektionen sind fertig, in ${topic.groups.length} Kategorien.`
              : `${lessons.length} Lektionen in ${topic.groups.length} Bereichen.`}
          </p>
        </div>
      </header>

      <div className="mt-20 flex flex-col gap-16">
        {groups.map((g) => (
          <section
            key={g.id}
            aria-labelledby={`g-${g.id}`}
            className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12"
          >
            <div>
              <h2 id={`g-${g.id}`} className="text-[28px] leading-tight">
                {g.title}
              </h2>
              <p className="mt-2 text-fg-soft">{g.description}</p>
              {g.planned.length > 0 && (
                <p className="mt-3 text-[14px] text-fg-soft">
                  {g.lessons.length} von {g.total} Lektionen fertig
                </p>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-6">
              {g.lessons.length > 0 && (
                <ol className="lesson-grid-cards">
                  {g.lessons.map(({ lesson, number }) => (
                    <li key={lesson.id}>
                      <LessonCard lesson={lesson} number={number} />
                    </li>
                  ))}
                </ol>
              )}
              {g.planned.length > 0 && (
                <div>
                  <h3 className="outline-title">{g.lessons.length > 0 ? 'Noch in Arbeit' : 'Geplante Lektionen'}</h3>
                  <ol className="outline-list">
                    {g.planned.map((o) => (
                      <li key={o.slug}>
                        <span className="lesson-num" aria-hidden="true">
                          {String(o.number).padStart(2, '0')}
                        </span>
                        <span className="outline-name">{o.title}</span>
                        <PriorityBadges priority={o.priority} />
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
