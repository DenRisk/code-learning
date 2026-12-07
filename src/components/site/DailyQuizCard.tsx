'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '../react/Icon';
import { DAILY_COUNT } from '../../lib/daily-quiz';
import { PROGRESS_EVENT, readProgress } from '../../lib/progress';

/**
 * Karte „Täglicher Wissenstest“ auf der Startseite. Immer sichtbar (kein Layout-Sprung);
 * nur die Zeile mit der Anzahl hängt von den gelesenen Lektionen ab.
 */
export function DailyQuizCard({ quizCounts }: { quizCounts: Record<string, number> }) {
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

  let meta = 'Jeden Tag neue Fragen';
  if (info && info.questions === 0) meta = 'Markiere zuerst Lektionen';
  else if (info) meta = `${info.questions} Fragen aus ${info.lessons} ${info.lessons === 1 ? 'Lektion' : 'Lektionen'}`;

  return (
    <Link href="/wissenstest/" className="resume-card">
      <span className="resume-icon" aria-hidden="true">
        <Icon name="cap" size={20} strokeWidth={2} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[13px] text-fg-soft">Täglicher Wissenstest</span>
        <span className="resume-title">Frag dein Wissen ab</span>
        <span className="text-[13px] text-fg-soft">{meta}</span>
      </span>
      <span className="topic-chevron" aria-hidden="true">
        <Icon name="chevronRight" size={16} strokeWidth={2.4} />
      </span>
    </Link>
  );
}
