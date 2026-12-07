import Quiz, { type QuizItem } from '@/components/react/Quiz';
import type { LessonData } from '@/lib/content';
import { highlight } from '@/lib/highlight';
import { md, mdInline } from '@/lib/mini-md';

/** Eine Quizfrage beim Build aufbereiten (Markdown und Code-Highlighting) */
export async function toQuizItem(q: LessonData['quiz'][number]): Promise<QuizItem> {
  return {
    questionHtml: mdInline(q.question),
    kind: q.kind ?? (Array.isArray(q.answer) ? 'Mehrfachauswahl' : undefined),
    codeHtml: q.code ? await highlight(q.code.code, q.code.lang) : undefined,
    optionsHtml: q.options.map((o) => mdInline(o)),
    answers: Array.isArray(q.answer) ? q.answer : [q.answer],
    multiple: Array.isArray(q.answer),
    explanationHtml: md(q.explanation),
  };
}

/** Gibt die aufbereiteten Quizfragen an das Client-Quiz. */
export async function LessonQuiz({ questions }: { questions: LessonData['quiz'] }) {
  const items = await Promise.all(questions.map(toQuizItem));
  return <Quiz items={items} />;
}
