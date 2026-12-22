import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/react/Icon';
import { topics } from '@/data/topics';
import { getLessons } from '@/lib/content';
import { notesHref } from '@/lib/notes';

export const metadata: Metadata = {
  title: 'Karteikarten',
  description: 'Das Wichtigste jeder Lektion zum Lesen: Merksätze mit Erklärung, Codebeispielen und Live-Ergebnis.',
};

export default function NotesOverviewPage() {
  const active = topics.filter((t) => t.status === 'active');

  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[900px] px-[var(--gutter)] pt-10 pb-16 outline-none lg:pt-16">
      <h1 className="text-[clamp(38px,4.6vw,64px)] leading-[1.02] tracking-[-0.03em]">
        Karteikarten
        <span className="text-accent" aria-hidden="true">
          .
        </span>
      </h1>
      <p className="mt-4 max-w-[56ch] text-[17px] leading-[1.55] text-fg-soft">
        Das Wichtigste jeder Lektion zum Durchlesen, ohne die ganze Lektion: alle Merksätze mit Codebeispielen und
        Live-Ergebnis. „Ausführlich“ heißt: jeder Merksatz ist einzeln erklärt. Ein Haken zeigt gelesene Lektionen.
      </p>

      <div className="mt-8 flex flex-col gap-3" data-pagefind-ignore>
        {active.map((t) => {
          const lessons = getLessons(t.id);
          if (lessons.length === 0) return null;
          return (
            <details key={t.id} className="fc-topic">
              <summary>
                <Icon name={t.icon} size={22} strokeWidth={t.icon === 'ts' ? 2.4 : 1.8} />
                {t.title}
                <span className="fc-topic-count">{lessons.length} Lektionen</span>
                <Icon name="chevronDown" size={18} className="fc-chev" />
              </summary>
              <div className="px-[18px] pb-2">
                <Link href={notesHref(lessons[0])} className="fc-topnav-link fc-topnav-next">
                  Bei Lektion 1 starten <Icon name="arrowRight" size={16} />
                </Link>
              </div>
              <ol className="fc-lessons">
                {lessons.map((l, i) => (
                  <li key={l.id}>
                    <Link href={notesHref(l)} className="fc-lesson" data-lesson-id={l.id}>
                      <span className="fc-lesson-num" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">{l.data.navTitle ?? l.data.title}</span>
                      <span className="fc-read" aria-hidden="true">
                        <Icon name="check" size={16} strokeWidth={2.5} />
                      </span>
                      <span className="sr-only" data-done-label />
                      {l.data.notes.length > 0 ? (
                        <span className="note-badge">ausführlich</span>
                      ) : (
                        <span className="text-[13px] text-fg-soft tabular-nums">{l.data.cheatsheet.length} Merksätze</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
          );
        })}
      </div>
    </main>
  );
}
