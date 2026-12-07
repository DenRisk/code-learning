'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '../react/Icon';
import { readLastLesson, type LastLesson } from '../../lib/progress';

const rtf = new Intl.RelativeTimeFormat('de', { numeric: 'auto' });

/** „vor 5 Minuten“, „gestern“, „vor 3 Tagen“ … */
function ago(at: number, now = Date.now()): string {
  const min = Math.round((at - now) / 60000);
  if (min > -1) return 'gerade eben';
  if (min > -60) return rtf.format(min, 'minute');
  const h = Math.round(min / 60);
  if (h > -24) return rtf.format(h, 'hour');
  const d = Math.round(h / 24);
  if (d > -30) return rtf.format(d, 'day');
  return `am ${new Date(at).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

/**
 * Karte „Weiter, wo du aufgehört hast“. Ohne gespeicherte Lektion erscheint nichts.
 * Den Platz reserviert ein Skript in layout.tsx vor dem ersten Zeichnen (html[data-resume]).
 */
export function ResumeCard() {
  const [last, setLast] = useState<LastLesson | null>(null);

  useEffect(() => {
    const entry = readLastLesson();
    // Das Skript in layout.tsx läuft nur beim ersten Laden. Nach Client-Navigation
    // (Lektion geöffnet, zurück zur Startseite) den Platz hier freischalten bzw. freigeben.
    if (entry) document.documentElement.dataset.resume = '';
    else delete document.documentElement.dataset.resume;
    setLast(entry);
  }, []);

  return (
    <div className="resume-slot">
      {last && (
        <Link href={last.href} className="resume-card">
          <span className="resume-icon" aria-hidden="true">
            <Icon name="play" size={16} className="fill-current" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-[13px] text-fg-soft">Weiter, wo du aufgehört hast</span>
            <span className="resume-title">{last.title}</span>
            <span className="text-[13px] text-fg-soft">
              {last.topicTitle} · <span className="sr-only">zuletzt geöffnet </span>
              <time dateTime={new Date(last.at).toISOString()}>{ago(last.at)}</time>
            </span>
          </span>
          <span className="topic-chevron" aria-hidden="true">
            <Icon name="chevronRight" size={16} strokeWidth={2.4} />
          </span>
        </Link>
      )}
    </div>
  );
}
