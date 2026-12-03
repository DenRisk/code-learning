import Quiz, { type QuizItem } from '@/components/react/Quiz';
import type { LessonData } from '@/lib/content';
import { highlight } from '@/lib/highlight';
import { md, mdInline } from '@/lib/mini-md';

/** Bereitet die Quizfragen beim Build auf (Markdown und Code-Highlighting) und gibt sie an das Client-Quiz. */
export async function LessonQuiz({ questions }: { questions: LessonData['quiz'] }) {
  const items: QuizItem[] = await Promise.all(
    questions.map(async (q) => {
      const answers = Array.isArray(q.answer) ? q.answer : [q.answer];
      return {
        questionHtml: mdInline(q.question),
        kind: q.kind ?? (Array.isArray(q.answer) ? 'Mehrfachauswahl' : undefined),
        codeHtml: q.code ? await highlight(q.code.code, q.code.lang) : undefined,
        optionsHtml: q.options.map((o) => mdInline(o)),
        answers,
        multiple: Array.isArray(q.answer),
        explanationHtml: md(q.explanation),
      };
    }),
  );
  return <Quiz items={items} />;
}
