'use client';

import { useEffect, useState } from 'react';
import { isDone, PROGRESS_EVENT, setDone } from '../../lib/progress';
import { Icon } from './Icon';

interface Props {
  lessonId: string;
}

/** Umschalter „Als gelesen markieren“. Speichert lokal im Browser. */
export default function ProgressButton({ lessonId }: Props) {
  const [done, setDoneState] = useState(false);

  useEffect(() => {
    setDoneState(isDone(lessonId));
    const sync = () => setDoneState(isDone(lessonId));
    window.addEventListener(PROGRESS_EVENT, sync);
    return () => window.removeEventListener(PROGRESS_EVENT, sync);
  }, [lessonId]);

  return (
    // Kein aria-pressed: die Beschriftung selbst sagt, was ein Klick tut.
    <button type="button" onClick={() => setDone(lessonId, !done)} className={`btn ${done ? 'btn-done' : 'btn-primary'}`}>
      <Icon name="check" size={18} strokeWidth={2.5} />
      {done ? (
        <>
          Gelesen<span className="sr-only">. Markierung entfernen</span>
        </>
      ) : (
        'Als gelesen markieren'
      )}
    </button>
  );
}
