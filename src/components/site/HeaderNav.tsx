'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Hauptnavigation in der Kopfzeile. „Alle Themen“ bleibt markiert,
// solange man in einem Thema oder einer seiner Lektionen ist.
export function HeaderNav() {
  const path = usePathname() ?? '/';
  const isHome = path === '/';
  const isQuiz = path.startsWith('/wissenstest');
  const isCards = path.startsWith('/karteikarten');
  const inTopics = !isHome && !isQuiz && !isCards;

  const items = [
    { href: '/', label: 'Start', active: isHome, exact: isHome },
    { href: '/themen/', label: 'Alle Themen', active: inTopics, exact: path.startsWith('/themen') },
    { href: '/wissenstest/', label: 'Daily Quiz', active: isQuiz, exact: path === '/wissenstest/' },
    { href: '/karteikarten/', label: 'Karteikarten', active: isCards, exact: path === '/karteikarten/' },
  ];

  return (
    <nav aria-label="Hauptnavigation" className="main-nav hidden md:block">
      <ul className="flex items-center gap-[clamp(16px,2.4vw,36px)]">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="main-nav-link"
              aria-current={item.exact ? 'page' : item.active ? 'true' : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
