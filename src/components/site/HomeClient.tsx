'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '../react/Icon';
import { DAILY_COUNT } from '../../lib/daily-quiz';
import { PROGRESS_EVENT, readLastLesson, readProgress, type LastLesson } from '../../lib/progress';

// Bausteine der Startseite, die den Lernstand aus diesem Browser lesen.
// Alles ist sofort sichtbar (kein Layout-Sprung); nur Texte und Ziele hängen vom Lernstand ab.

/** Zuletzt geöffnete Lektion, null solange noch nichts gelesen wurde (auch beim Server-Rendern). */
function useLastLesson(): LastLesson | null {
  const [last, setLast] = useState<LastLesson | null>(null);
  useEffect(() => setLast(readLastLesson()), []);
  return last;
}

/** Fragen für den heutigen Daily Quiz: höchstens DAILY_COUNT, nur aus gelesenen Lektionen. */
function useQuizInfo(quizCounts: Record<string, number>) {
  const [info, setInfo] = useState<{ questions: number; lessons: number } | null>(null);
  useEffect(() => {
    const update = () => {
      const done = readProgress().filter((id) => (quizCounts[id] ?? 0) > 0);
      const total = done.reduce((sum, id) => sum + quizCounts[id], 0);
      setInfo({ questions: Math.min(DAILY_COUNT, total), lessons: done.length });
    };
    update();
    window.addEventListener(PROGRESS_EVENT, update);
    return () => window.removeEventListener(PROGRESS_EVENT, update);
  }, [quizCounts]);
  return info;
}

/** Schmale Leiste oben: Weiterlernen · Daily Quiz · Karteikarten */
export function QuickBar({
  quizCounts,
  cardCount,
  cardTopics,
}: {
  quizCounts: Record<string, number>;
  cardCount: number;
  cardTopics: number;
}) {
  const last = useLastLesson();
  const quiz = useQuizInfo(quizCounts);

  let quizMeta = 'Fragen aus deinen Lektionen';
  if (quiz && quiz.questions === 0) quizMeta = 'Markiere zuerst Lektionen';
  else if (quiz) quizMeta = `${quiz.questions} Fragen für heute`;

  return (
    <nav aria-label="Schnellzugriff" className="quickbar">
      <Link href={last ? last.href : '/themen/'} className="quick-item">
        <span className="quick-icon" aria-hidden="true">
          <Icon name="play" size={16} className="fill-current" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="quick-title">Weiterlernen</span>
          <span className="quick-meta">{last ? last.title : 'Noch keine Lektion geöffnet'}</span>
        </span>
      </Link>
      <Link href="/wissenstest/" className="quick-item">
        <span className="quick-icon" aria-hidden="true">
          <Icon name="calendarCheck" size={20} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="quick-title">Daily Quiz</span>
          <span className="quick-meta">{quizMeta}</span>
        </span>
      </Link>
      <Link href="/karteikarten/" className="quick-item">
        <span className="quick-icon" aria-hidden="true">
          <Icon name="layers" size={20} />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="quick-title">Karteikarten</span>
          <span className="quick-meta">
            {cardCount.toLocaleString('de-DE')} Karten aus {cardTopics} Themen
          </span>
        </span>
      </Link>
    </nav>
  );
}

/** Zweiter Knopf im Hero: zur zuletzt geöffneten Lektion, sonst zur Themenübersicht. */
export function ResumeButton() {
  const last = useLastLesson();
  return (
    <Link href={last ? last.href : '/themen/'} className="btn btn-ghost">
      <Icon name="play" size={15} className="fill-current" />
      Weiterlernen
    </Link>
  );
}

/** Kennzahlen der Daily-Quiz-Karte: Anzahl Fragen und aus wie vielen Lektionen. */
export function QuizStats({ quizCounts }: { quizCounts: Record<string, number> }) {
  const quiz = useQuizInfo(quizCounts);
  if (quiz && quiz.questions === 0) {
    return (
      <span className="feature-stat">
        <Icon name="help" size={16} />
        Markiere zuerst Lektionen als gelesen
      </span>
    );
  }
  return (
    <>
      <span className="feature-stat">
        <Icon name="help" size={16} />
        {quiz ? `${quiz.questions} Fragen` : `bis zu ${DAILY_COUNT} Fragen`}
      </span>
      {quiz && (
        <>
          <span className="feature-sep" aria-hidden="true" />
          <span className="feature-stat">
            <Icon name="book" size={16} />
            {quiz.lessons} {quiz.lessons === 1 ? 'Lektion' : 'Lektionen'}
          </span>
        </>
      )}
    </>
  );
}
