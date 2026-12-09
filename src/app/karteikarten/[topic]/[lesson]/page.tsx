import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/react/Icon';
import { FlashcardDeck } from '@/components/site/FlashcardDeck';
import { getTopic } from '@/data/topics';
import { getLesson, getLessons, lessonHref } from '@/lib/content';
import { lessonFlashcards } from '@/lib/flashcards';
import { mdInline } from '@/lib/mini-md';

interface Params {
  topic: string;
  lesson: string;
}

// Nur die Lektionen, die es gibt. Alles andere ist 404.
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return getLessons().map((l) => ({ topic: l.data.topic, lesson: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { topic, lesson } = await params;
  const l = getLesson(topic, lesson);
  return l ? { title: `Karteikarten: ${l.data.navTitle ?? l.data.title}`, description: l.data.summary } : {};
}

export default async function FlashcardDeckPage({ params }: { params: Promise<Params> }) {
  const { topic: topicId, lesson: slug } = await params;
  const lesson = getLesson(topicId, slug);
  const topic = getTopic(topicId);
  if (!lesson || !topic) notFound();
  const cards = await lessonFlashcards(lesson);

  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[760px] px-[var(--gutter)] pt-6 pb-16 outline-none lg:pt-10">
      <Link href="/karteikarten/" className="inline-flex items-center gap-1.5 text-[14px] text-fg-soft hover:text-accent">
        <Icon name="arrowLeft" size={16} /> Alle Karteikarten
      </Link>
      <h1 className="mt-3 text-[clamp(26px,3.4vw,40px)] leading-[1.1] tracking-[-0.02em]">{lesson.data.title}</h1>
      <p className="mt-2 text-[14px] text-fg-soft">
        {topic.title} · {cards.length} Karten · <Link href={lessonHref(lesson)}>zur Lektion</Link>
      </p>

      <div className="mt-6" data-pagefind-ignore>
        <FlashcardDeck cards={cards} />
      </div>

      <details className="fc-topic mt-8">
        <summary>
          Alle Merksätze auf einen Blick
          <Icon name="chevronDown" size={18} className="fc-chev" />
        </summary>
        <ul className="cheatsheet px-3 pb-3">
          {lesson.data.cheatsheet.map((item) => (
            <li key={item} dangerouslySetInnerHTML={{ __html: mdInline(item) }} />
          ))}
        </ul>
      </details>
    </main>
  );
}
