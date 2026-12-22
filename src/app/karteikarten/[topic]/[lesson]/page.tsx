import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/react/Icon';
import { NoteCodeBlock, NotePreviewBlock } from '@/components/site/NoteBlocks';
import { getTopic } from '@/data/topics';
import { getLesson, getLessons, lessonHref } from '@/lib/content';
import { lessonNotes, notesHref, type NoteExample } from '@/lib/notes';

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

function Examples({ examples }: { examples: NoteExample[] }) {
  return (
    <ul className="flex flex-col gap-4">
      {examples.map((ex, i) => (
        <li key={i} className="note-card">
          <p className="note-example-title" dangerouslySetInnerHTML={{ __html: ex.titleHtml }} />
          <NoteCodeBlock code={ex.code} />
          {ex.preview && <NotePreviewBlock preview={ex.preview} title={`Ergebnis: Beispiel ${i + 1}`} />}
        </li>
      ))}
    </ul>
  );
}

export default async function LessonNotesPage({ params }: { params: Promise<Params> }) {
  const { topic: topicId, lesson: slug } = await params;
  const lesson = getLesson(topicId, slug);
  const topic = getTopic(topicId);
  if (!lesson || !topic) notFound();
  const notes = await lessonNotes(lesson);

  // Blättern wie im Kurs: gleiche Reihenfolge wie die Lektionen des Themas.
  const siblings = getLessons(topicId);
  const index = siblings.findIndex((l) => l.id === lesson.id);
  const prev = siblings[index - 1];
  const next = siblings[index + 1];
  const titleOf = (l: (typeof siblings)[number]) => l.data.navTitle ?? l.data.title;

  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[760px] px-[var(--gutter)] pt-6 pb-16 outline-none lg:pt-10">
      <nav aria-label="Karteikarten blättern (oben)" className="fc-topnav" data-pagefind-ignore>
        <Link href="/karteikarten/" className="fc-topnav-link">
          <Icon name="layers" size={16} /> Alle Karteikarten
        </Link>
        <span className="fc-topnav-steps">
          {prev ? (
            <Link href={notesHref(prev)} className="fc-topnav-link" aria-label={`Zurück: ${titleOf(prev)}`}>
              <Icon name="arrowLeft" size={16} /> Zurück
            </Link>
          ) : null}
          {next ? (
            <Link href={notesHref(next)} className="fc-topnav-link fc-topnav-next" aria-label={`Weiter: ${titleOf(next)}`}>
              Weiter <Icon name="arrowRight" size={16} />
            </Link>
          ) : null}
        </span>
      </nav>
      <p className="mt-4 text-[13px] font-semibold text-fg-soft">
        {topic.title} · Lektion {index + 1} von {siblings.length}
      </p>
      <h1 className="mt-1 text-[clamp(26px,3.4vw,40px)] leading-[1.1] tracking-[-0.02em]">{lesson.data.title}</h1>
      <p className="mt-2 text-[14px] text-fg-soft">
        {notes.points.length} Merksätze · <Link href={lessonHref(lesson)}>ganze Lektion lesen</Link>
      </p>

      <section aria-labelledby="wichtig" className="mt-8">
        <h2 id="wichtig" className="note-h2">
          Das Wichtigste
        </h2>
        {!notes.authored && (
          <p className="mt-1 text-[14px] text-fg-soft">
            Kurzfassung. Ausführliche Erklärungen mit eigenem Code kommen nach und nach dazu.
          </p>
        )}
        <ol className="mt-4 flex flex-col gap-4">
          {notes.points.map((p, i) => (
            <li key={i} className="note-card">
              <div className="note-point">
                <span className="note-num" aria-hidden="true">
                  {i + 1}
                </span>
                <p dangerouslySetInnerHTML={{ __html: p.html }} />
              </div>
              {p.explainHtml && <div className="note-explain rich" dangerouslySetInnerHTML={{ __html: p.explainHtml }} />}
              {p.code && <NoteCodeBlock code={p.code} />}
              {p.preview && <NotePreviewBlock preview={p.preview} title={`Ergebnis zu Merksatz ${i + 1}`} />}
            </li>
          ))}
        </ol>
      </section>

      {notes.terms.length > 0 && (
        <section aria-labelledby="begriffe" className="mt-10">
          <h2 id="begriffe" className="note-h2">
            Fachbegriffe
          </h2>
          <dl className="terms mt-4">
            {notes.terms.map((t) => (
              <div key={t.term}>
                <dt dangerouslySetInnerHTML={{ __html: t.term }} />
                <dd dangerouslySetInnerHTML={{ __html: t.definitionHtml }} />
              </div>
            ))}
          </dl>
        </section>
      )}

      {notes.examples.length > 0 &&
        (notes.authored ? (
          <details className="fc-topic mt-10">
            <summary>
              Weitere Beispiele aus der Lektion
              <Icon name="chevronDown" size={18} className="fc-chev" />
            </summary>
            <div className="px-3 pb-3">
              <Examples examples={notes.examples} />
            </div>
          </details>
        ) : (
          <section aria-labelledby="beispiele" className="mt-10">
            <h2 id="beispiele" className="note-h2">
              Codebeispiele
            </h2>
            <div className="mt-4">
              <Examples examples={notes.examples} />
            </div>
          </section>
        ))}

      <nav aria-label="Karteikarten blättern" className="pager mt-12 grid gap-4 border-t border-line pt-8 sm:grid-cols-2" data-pagefind-ignore>
        {prev ? (
          <Link href={notesHref(prev)} className="pager-link">
            <span className="pager-label">
              <Icon name="arrowLeft" size={16} /> Zurück · Lektion {index}
            </span>
            <span className="pager-title">{titleOf(prev)}</span>
          </Link>
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? (
          <Link href={notesHref(next)} className="pager-link sm:text-right">
            <span className="pager-label sm:justify-end">
              Weiter · Lektion {index + 2} <Icon name="arrowRight" size={16} />
            </span>
            <span className="pager-title">{titleOf(next)}</span>
          </Link>
        ) : (
          <Link href="/karteikarten/" className="pager-link sm:text-right">
            <span className="pager-label sm:justify-end">
              Geschafft: letzte Lektion <Icon name="check" size={16} />
            </span>
            <span className="pager-title">Zur Übersicht</span>
          </Link>
        )}
      </nav>
    </main>
  );
}
