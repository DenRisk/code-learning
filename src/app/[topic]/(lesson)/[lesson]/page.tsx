import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/react/Icon';
import ProgressButton from '@/components/react/ProgressButton';
import { Exercises } from '@/components/lesson/Exercises';
import { InterviewQuestions } from '@/components/lesson/InterviewQuestions';
import { LessonQuiz } from '@/components/lesson/LessonQuiz';
import { LessonSummary } from '@/components/lesson/LessonSummary';
import { PriorityBadges } from '@/components/lesson/PriorityBadges';
import { RememberLesson } from '@/components/site/RememberLesson';
import { Toc } from '@/components/site/Toc';
import { getTopic } from '@/data/topics';
import { getLesson, getLessons, lessonHref, lessonPriority } from '@/lib/content';

interface Params {
  topic: string;
  lesson: string;
}

// Nur die Lektionen, die es gibt. Alles andere ist 404.
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getLessons().map((l) => ({ topic: l.data.topic, lesson: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { topic, lesson } = await params;
  const l = getLesson(topic, lesson);
  return l ? { title: l.data.title, description: l.data.summary } : {};
}

const levelLabel = { A: 'Stufe A', AA: 'Stufe AA', AAA: 'Stufe AAA' } as const;

/** Überschrift eines festen Abschnitts am Ende der Lektion */
function SectionHead({ id, title, intro }: { id: string; title: string; intro?: string }) {
  return (
    <>
      <h2 id={id} className="text-[clamp(28px,2.4vw,38px)] leading-tight">
        {title}
      </h2>
      {intro && <p className="mt-2 max-w-[60ch] text-fg-soft">{intro}</p>}
    </>
  );
}

export default async function LessonPage({ params }: { params: Promise<Params> }) {
  const { topic: topicId, lesson: slug } = await params;
  const lesson = getLesson(topicId, slug);
  const topic = getTopic(topicId);
  if (!lesson || !topic) notFound();

  const { default: Content } = await import(`@/content/lessons/${topicId}/${slug}.mdx`);
  const { data } = lesson;
  const siblings = getLessons(topicId);
  const index = siblings.findIndex((l) => l.id === lesson.id);
  const prev = siblings[index - 1];
  const next = siblings[index + 1];
  const priority = lessonPriority(lesson);
  const group = topic.groups.find((g) => g.id === data.group);
  // Feste Abschnitte nach dem Inhalt. Leere Abschnitte erscheinen nicht.
  const tail = [
    data.interview.length > 0 && { depth: 2, slug: 'interviewfragen', text: 'Interviewfragen' },
    data.exercises.length > 0 && { depth: 2, slug: 'uebungen', text: 'Übungen' },
    data.quiz.length > 0 && { depth: 2, slug: 'wissenstest', text: 'Wissenstest' },
    { depth: 2, slug: 'zusammenfassung', text: 'Zusammenfassung' },
    { depth: 2, slug: 'quellen', text: 'Quellen' },
  ].filter((x) => x !== false);
  const toc = [...lesson.headings, ...tail];

  return (
    <>
      <main id="inhalt" tabIndex={-1} className="min-w-0 pt-8 pb-10 outline-none lg:pt-12">
        <RememberLesson id={lesson.id} href={lessonHref(lesson)} title={data.title} topicTitle={topic.title} />
        <nav aria-label="Brotkrumen" className="mb-8 text-[14px]">
          <ol className="flex flex-wrap items-center gap-2 text-fg-soft">
            <li>
              <Link href="/" className="text-fg-soft hover:text-accent">
                Start
              </Link>
            </li>
            <li aria-hidden="true">
              <Icon name="chevronRight" size={14} />
            </li>
            <li>
              <Link href={`/${topic.id}/`} className="text-fg-soft hover:text-accent">
                {topic.title}
              </Link>
            </li>
            <li aria-hidden="true">
              <Icon name="chevronRight" size={14} />
            </li>
            <li>
              <Link href={lessonHref(lesson)} aria-current="page" className="font-semibold text-fg no-underline">
                {data.navTitle ?? data.title}
              </Link>
            </li>
          </ol>
        </nav>

        <article data-pagefind-body>
          <header className="mb-12 max-w-[68ch]">
            <p className="eyebrow">{group?.title ?? `Lektion ${index + 1} von ${siblings.length}`}</p>
            <h1
              className="mt-4 text-[clamp(38px,4.4vw,58px)] leading-[1.04] tracking-[-0.025em]"
              data-pagefind-meta={`title:${data.title}`}
            >
              {data.title}
              <span className="text-accent" aria-hidden="true">
                .
              </span>
            </h1>
            <p className="mt-5 text-[clamp(18px,1.4vw,21px)] leading-[1.5] text-fg-soft">{data.summary}</p>
            <dl data-pagefind-ignore className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-[14px]">
              <div className="flex gap-2">
                <dt className="text-fg-soft">Niveau</dt>
                <dd className="font-semibold">{data.level}</dd>
              </div>
              {priority.length > 0 && (
                <div className="flex flex-wrap items-baseline gap-2">
                  <dt className="text-fg-soft">Einordnung</dt>
                  <dd>
                    <PriorityBadges priority={priority} label={false} />
                  </dd>
                </div>
              )}
              <div className="flex w-full flex-wrap items-baseline gap-2">
                <dt className="text-fg-soft">Darum geht es</dt>
                <dd className="tag-list">
                  {data.tags.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </dd>
              </div>
              {data.wcag.length > 0 && (
                <div className="flex w-full flex-wrap items-baseline gap-2">
                  <dt className="text-fg-soft">WCAG 2.2</dt>
                  <dd className="flex flex-wrap gap-2">
                    {data.wcag.map((c) => {
                      const label = (
                        <>
                          {c.id} {c.name} <span className="text-fg-soft">· {levelLabel[c.level]}</span>
                        </>
                      );
                      return c.slug ? (
                        <a
                          key={c.id}
                          className="chip no-underline hover:text-accent"
                          href={`https://www.w3.org/WAI/WCAG22/Understanding/${c.slug}.html`}
                        >
                          {label}
                        </a>
                      ) : (
                        <span key={c.id} className="chip">
                          {label}
                        </span>
                      );
                    })}
                  </dd>
                </div>
              )}
            </dl>
          </header>

          <div className="prose">
            <Content />
          </div>

          {data.interview.length > 0 && (
            <section aria-labelledby="interviewfragen" className="mt-20">
              <SectionHead
                id="interviewfragen"
                title="Interviewfragen"
                intro="Erst selbst antworten, dann aufklappen. Die kurze Antwort passt in ein Gespräch, die lange erklärt den Hintergrund."
              />
              <InterviewQuestions questions={data.interview} />
            </section>
          )}

          {data.exercises.length > 0 && (
            <section aria-labelledby="uebungen" className="mt-20">
              <SectionHead
                id="uebungen"
                title="Übungen"
                intro="Kopiere den Ausgangscode in deinen Editor oder in die DevTools und löse die Aufgabe dort."
              />
              <Exercises exercises={data.exercises} />
            </section>
          )}
        </article>

        {data.quiz.length > 0 && (
          <section aria-labelledby="wissenstest" className="mt-20" data-pagefind-ignore>
            <SectionHead id="wissenstest" title="Wissenstest" intro="Prüfe dein Verständnis. Nichts wird gespeichert oder bewertet." />
            <div className="mt-6">
              <LessonQuiz questions={data.quiz} />
            </div>
          </section>
        )}

        <section aria-labelledby="zusammenfassung" className="mt-20" data-pagefind-ignore>
          <SectionHead id="zusammenfassung" title="Zusammenfassung" intro="Das Wichtigste in Kürze, zum Wiederholen vor einem Gespräch." />
          <div className="mt-8">
            <LessonSummary data={data} />
          </div>
        </section>

        <section aria-labelledby="quellen" className="mt-20" data-pagefind-ignore>
          <h2 id="quellen" className="text-[clamp(28px,2.4vw,38px)] leading-tight">
            Quellen
          </h2>
          <ul className="mt-5 flex max-w-[68ch] flex-col gap-2">
            {data.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} className="inline-flex max-w-full items-start gap-2">
                  <Icon name="external" size={16} className="mt-1 flex-none" />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{s.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-16 flex flex-col gap-8 border-t border-line pt-10" data-pagefind-ignore>
          <div className="flex flex-wrap items-center gap-4">
            <ProgressButton lessonId={lesson.id} />
            <p className="text-[14px] text-fg-soft">Wird nur in diesem Browser gespeichert.</p>
            <Link href={`/karteikarten/${topic.id}/${lesson.slug}/`} className="btn btn-ghost">
              <Icon name="layers" size={18} />
              Das Wichtigste auf einen Blick
            </Link>
          </div>
          <nav aria-label="Lektionen blättern" className="pager grid gap-4 sm:grid-cols-2">
            {prev ? (
              <Link href={lessonHref(prev)} className="pager-link">
                <span className="pager-label">
                  <Icon name="arrowLeft" size={16} /> Vorherige Lektion
                </span>
                <span className="pager-title">{prev.data.navTitle ?? prev.data.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={lessonHref(next)} className="pager-link sm:text-right">
                <span className="pager-label sm:justify-end">
                  Nächste Lektion <Icon name="arrowRight" size={16} />
                </span>
                <span className="pager-title">{next.data.navTitle ?? next.data.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </main>

      <aside className="hidden xl:block" aria-labelledby="toc-title">
        <div className="sticky top-[calc(var(--header-h)+32px)] pt-12">
          <p id="toc-title" className="mb-3 text-[12px] font-bold tracking-[0.2em] text-fg-soft uppercase">
            Auf dieser Seite
          </p>
          <Toc items={toc} />
        </div>
      </aside>
    </>
  );
}
