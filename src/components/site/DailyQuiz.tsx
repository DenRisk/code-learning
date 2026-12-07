'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Quiz, { type QuizItem } from '../react/Quiz';
import { pickDaily, readAnswers, recordResult, saveAnswers, todayKey, type SavedAnswer } from '../../lib/daily-quiz';
import { readProgress } from '../../lib/progress';

export interface DailyQuestion {
  id: string;
  lessonId: string;
  item: QuizItem;
}

interface Today {
  day: string;
  questions: DailyQuestion[];
  lessonCount: number;
  /** Gespeicherte Antworten von heute, in Reihenfolge der Fragen */
  initial: SavedAnswer[];
}

/** Wählt im Browser die Fragen für heute aus den gelesenen Lektionen und zeigt sie als Quiz. */
export function DailyQuiz({ pool }: { pool: DailyQuestion[] }) {
  const [today, setToday] = useState<Today | null>(null);

  useEffect(() => {
    const done = new Set(readProgress());
    const available = pool.filter((q) => done.has(q.lessonId));
    const byId = new Map(available.map((q) => [q.id, q]));
    const day = todayKey();
    const questions = pickDaily(available.map((q) => q.id), day).flatMap((id) => byId.get(id) ?? []);
    const saved = readAnswers(day);
    const initial = questions.map((q) => saved[q.id] ?? { picked: [], checked: false });
    setToday({ day, questions, initial, lessonCount: new Set(available.map((q) => q.lessonId)).size });
  }, [pool]);

  // Vor dem Lesen von localStorage: nichts zeigen statt falscher Inhalte
  if (!today) return <p className="text-fg-soft">Fragen werden zusammengestellt …</p>;

  if (today.questions.length === 0) {
    return (
      <div className="card p-6">
        <p className="text-[17px] font-bold">Noch keine Fragen für dich.</p>
        <p className="mt-2 text-fg-soft">
          Lies eine Lektion und klick am Ende auf „Als gelesen markieren“. Ab dann bekommst du hier jeden Tag Fragen dazu.
        </p>
        <Link href="/themen/" className="btn btn-primary mt-5">
          Zu den Themen
        </Link>
      </div>
    );
  }

  const { questions, lessonCount, day, initial } = today;
  const date = new Date(`${day}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <p className="mb-6 text-[15px] text-fg-soft">
        {date}: {questions.length} {questions.length === 1 ? 'Frage' : 'Fragen'} aus {lessonCount}{' '}
        {lessonCount === 1 ? 'gelesenen Lektion' : 'gelesenen Lektionen'}. Deine Antworten bleiben bis morgen gespeichert, dann gibt es eine neue Auswahl.
      </p>
      <Quiz
        key={day}
        items={questions.map((q) => q.item)}
        initial={initial}
        onResult={(i, right) => recordResult(questions[i].id, right)}
        onStateChange={(picked, checked) =>
          saveAnswers(day, Object.fromEntries(questions.map((q, i) => [q.id, { picked: picked[i], checked: checked[i] }])))
        }
      />
    </>
  );
}
