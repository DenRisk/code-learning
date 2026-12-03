'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Hauptnavigation in der Kopfzeile. „Alle Themen“ bleibt markiert,
// solange man in einem Thema oder einer seiner Lektionen ist.
export function HeaderNav() {
  const path = usePathname() ?? '/';
  const isHome = path === '/';

  const items = [
    { href: '/', label: 'Start', active: isHome, exact: isHome },
    { href: '/themen/', label: 'Alle Themen', active: !isHome, exact: path.startsWith('/themen') },
  ];

  return (
    <nav aria-label="Hauptnavigation" className="main-nav hidden md:block">
      <ul className="flex items-center gap-[clamp(20px,3vw,44px)]">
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
