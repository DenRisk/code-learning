import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import { accessibilityGroups } from '@/data/curriculum/accessibility';

/** Mini-Markup der Fragensammlung: `code` und **fett**. Mehr braucht es nicht. */
export function renderInline(text: string): ReactNode {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith('`') && p.endsWith('`') && p.length > 1) return <code key={i}>{p.slice(1, -1)}</code>;
    if (p.startsWith('**') && p.endsWith('**') && p.length > 3) return <strong key={i}>{renderInline(p.slice(2, -2))}</strong>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

const TITLES = new Map(accessibilityGroups.flatMap((g) => g.outline?.map((l) => [l.slug, l.title] as const) ?? []));

/** Links auf die Lektionen mit den Details, getrennt durch Kommas */
export function LessonLinks({ slugs }: { slugs: string[] }) {
  return (
    <>
      {slugs.map((slug, i) => (
        <Fragment key={slug}>
          {i > 0 && ', '}
          <Link href={`/accessibility/${slug}/`}>{TITLES.get(slug) ?? slug}</Link>
        </Fragment>
      ))}
    </>
  );
}
