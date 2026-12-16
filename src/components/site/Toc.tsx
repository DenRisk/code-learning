'use client';

import { useEffect, useRef } from 'react';
import type { Heading } from '@/lib/content';
import { STUFEN } from '@/components/site/Stufe';

/** "Auf dieser Seite": markiert den Abschnitt, der gerade im Bild ist (aria-current="location"). */
export function Toc({ items }: { items: Heading[] }) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const links = [...(list.current?.querySelectorAll<HTMLAnchorElement>('[data-toc]') ?? [])];
    const targets = links
      .map((l) => document.getElementById(l.dataset.toc ?? ''))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!targets.length) return;
    const visible = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => visible.set(e.target.id, e.isIntersecting));
        const current = targets.find((t) => visible.get(t.id));
        if (!current) return;
        links.forEach((l) => {
          if (l.dataset.toc === current.id) l.setAttribute('aria-current', 'location');
          else l.removeAttribute('aria-current');
        });
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [items]);

  return (
    <ul ref={list} className="toc flex flex-col text-[14px]">
      {items.map((h, i) => {
        // Bei Lektionen mit Lernstufen: Stufenname als Zwischentitel, sobald eine neue Stufe beginnt
        const neueStufe = h.stufe && h.stufe !== items[i - 1]?.stufe ? (h.stufe as 1 | 2 | 3 | 4) : null;
        return (
          <li key={h.slug}>
            {neueStufe && (
              <span className="toc-stufe" data-stufe={neueStufe}>
                {neueStufe} {STUFEN[neueStufe].name}
              </span>
            )}
            <a href={`#${h.slug}`} data-toc={h.slug}>
              {h.text}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
