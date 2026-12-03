import Link from 'next/link';
import { resolveLessonRef, type LessonData } from '@/lib/content';
import { mdInline } from '@/lib/mini-md';

/** Zusammenfassung: Merksätze, Fachbegriffe und verwandte Lektionen */
export function LessonSummary({ data }: { data: LessonData }) {
  const related = data.related.map((id) => ({ id, ...resolveLessonRef(id) }));
  return (
    <div className="flex flex-col gap-12">
      <div>
        <h3 className="summary-sub">Merksätze</h3>
        <ul className="cheatsheet mt-4">
          {data.cheatsheet.map((item) => (
            <li key={item} dangerouslySetInnerHTML={{ __html: mdInline(item) }} />
          ))}
        </ul>
      </div>

      {data.terms.length > 0 && (
        <div>
          <h3 className="summary-sub">Fachbegriffe</h3>
          <dl className="terms mt-4">
            {data.terms.map((t) => (
              <div key={t.term}>
                <dt>{t.term}</dt>
                <dd dangerouslySetInnerHTML={{ __html: mdInline(t.definition) }} />
              </div>
            ))}
          </dl>
        </div>
      )}

      {related.length > 0 && (
        <div>
          <h3 className="summary-sub">Verwandte Lektionen</h3>
          <ul className="related mt-4">
            {related.map((r) => (
              <li key={r.id}>
                {r.href ? (
                  <Link href={r.href}>{r.title}</Link>
                ) : (
                  <span>
                    {r.title} <span className="related-soon">geplant</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
