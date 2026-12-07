'use client';

import { useEffect } from 'react';
import { rememberLesson, type LastLesson } from '../../lib/progress';

/** Merkt sich beim Öffnen einer Lektion, dass sie zuletzt gelesen wurde. Zeigt nichts an. */
export function RememberLesson(props: Omit<LastLesson, 'at'>) {
  const { id, href, title, topicTitle } = props;
  useEffect(() => {
    rememberLesson({ id, href, title, topicTitle });
  }, [id, href, title, topicTitle]);
  return null;
}
