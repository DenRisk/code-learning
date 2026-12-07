import type { Metadata } from 'next';
import { toQuizItem } from '@/components/lesson/LessonQuiz';
import { DailyQuiz, type DailyQuestion } from '@/components/site/DailyQuiz';
import { getLessons, lessonHref } from '@/lib/content';
import { DAILY_COUNT, questionId } from '@/lib/daily-quiz';

export const metadata: Metadata = {
  title: 'Täglicher Wissenstest',
  description: `Jeden Tag bis zu ${DAILY_COUNT} Fragen aus den Lektionen, die du schon gelesen hast.`,
};

export default async function DailyQuizPage() {
  // Alle Quizfragen aller Lektionen. Welche davon heute drankommen, entscheidet der Browser.
  const pool: DailyQuestion[] = [];
  for (const lesson of getLessons()) {
    const source = {
      title: lesson.data.navTitle ?? lesson.data.title,
      href: lessonHref(lesson),
    };
    for (const [i, q] of lesson.data.quiz.entries()) {
      pool.push({ id: questionId(lesson.id, i), lessonId: lesson.id, item: { ...(await toQuizItem(q)), source } });
    }
  }

  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[900px] px-[var(--gutter)] pt-12 pb-16 outline-none lg:pt-20">
      <header>
        <h1 className="text-[clamp(40px,4.6vw,68px)] leading-[1.02] tracking-[-0.03em]">
          Täglicher Wissenstest
          <span className="text-accent" aria-hidden="true">
            .
          </span>
        </h1>
        <p className="mt-5 max-w-[56ch] text-[clamp(17px,1.3vw,19px)] leading-[1.55] text-fg-soft">
          Jeden Tag bis zu {DAILY_COUNT} Fragen aus den Lektionen, die du als gelesen markiert hast. Fragen, die du falsch
          beantwortest, kommen bald wieder. Alles bleibt nur in diesem Browser.
        </p>
      </header>
      <div className="mt-10" data-pagefind-ignore>
        <DailyQuiz pool={pool} />
      </div>
    </main>
  );
}
