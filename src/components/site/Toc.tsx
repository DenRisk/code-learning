'use client';

import { useEffect, useRef } from 'react';
import type { Heading } from '@/lib/content';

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
      {items.map((h) => (
        <li key={h.slug}>
          <a href={`#${h.slug}`} data-toc={h.slug}>
            {h.text}
          </a>
        </li>
      ))}
    </ul>
  );
}
