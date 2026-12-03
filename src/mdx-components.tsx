import type { MDXComponents } from 'mdx/types';
import Link from 'next/link';
import type { AnchorHTMLAttributes } from 'react';
import { MdxPre } from '@/components/site/CodeFrame';
import { ScrollTable } from '@/components/site/ScrollTable';
import { getLesson } from '@/lib/content';
import { topics } from '@/data/topics';

// Interne Links in Lektionen laufen über next/link: kein Neuladen, basePath wird ergänzt.
// Zeigt ein Link auf eine Lektion, die erst geplant ist, wird daraus Text mit Hinweis statt eines 404-Links.
// Sobald die Lektion existiert, wird der Link beim nächsten Build automatisch aktiv.
function MdxLink({ href = '', children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  if (href.startsWith('/')) {
    const m = /^\/([a-z0-9-]+)\/([a-z0-9-]+)\/?(?:#.*)?$/.exec(href);
    if (m && topics.some((t) => t.id === m[1]) && !getLesson(m[1], m[2])) {
      return (
        <span className="link-planned">
          {children} <span className="related-soon">geplant</span>
        </span>
      );
    }
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} {...rest}>
      {children}
    </a>
  );
}

// Jeder ```-Codeblock bekommt einen Kopier-Button
const components: MDXComponents = { a: MdxLink, pre: MdxPre, table: ScrollTable };

export function useMDXComponents(): MDXComponents {
  return components;
}
