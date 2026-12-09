import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/react/Icon';
import { topics } from '@/data/topics';
import { getLessons } from '@/lib/content';
import { countFlashcards, flashcardsHref } from '@/lib/flashcards';

export const metadata: Metadata = {
  title: 'Karteikarten',
  description: 'Das Wichtigste jeder Lektion als Karteikarten: Merksätze, Fachbegriffe, Interviewfragen und Übungen mit Code.',
};

export default function FlashcardsOverviewPage() {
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
        Das Wichtigste jeder Lektion zum Wiederholen, ohne alles neu zu lesen: Merksätze als Lückentext, Fachbegriffe,
        Interviewfragen und Übungen mit Code und Live-Ergebnis. Ein Haken zeigt Lektionen, die du schon gelesen hast.
      </p>

      <div className="mt-8 flex flex-col gap-3" data-pagefind-ignore>
        {active.map((t) => {
          const lessons = getLessons(t.id)
            .map((l) => ({ l, count: countFlashcards(l) }))
            .filter((x) => x.count > 0);
          if (lessons.length === 0) return null;
          return (
            <details key={t.id} className="fc-topic">
              <summary>
                <Icon name={t.icon} size={22} strokeWidth={t.icon === 'ts' ? 2.4 : 1.8} />
                {t.title}
                <span className="fc-topic-count">{lessons.length} Lektionen</span>
                <Icon name="chevronDown" size={18} className="fc-chev" />
              </summary>
              <ul className="fc-lessons">
                {lessons.map(({ l, count }) => (
                  <li key={l.id}>
                    <Link href={flashcardsHref(l)} className="fc-lesson" data-lesson-id={l.id}>
                      <span className="min-w-0 flex-1">{l.data.navTitle ?? l.data.title}</span>
                      <span className="fc-read" aria-hidden="true">
                        <Icon name="check" size={16} strokeWidth={2.5} />
                      </span>
                      <span className="sr-only" data-done-label />
                      <span className="text-[13px] text-fg-soft tabular-nums">{count} Karten</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>
    </main>
  );
}
