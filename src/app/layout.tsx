import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import SearchDialog from '@/components/react/SearchDialog';
import { HeaderNav } from '@/components/site/HeaderNav';
import { MobileNav } from '@/components/site/MobileNav';
import { ProgressPainter } from '@/components/site/ProgressPainter';
import { ThemeToggle } from '@/components/site/ThemeToggle';
import { getTopic } from '@/data/topics';
import { getLessons, getNavTree, lessonHref } from '@/lib/content';
import { montserrat, schibsted } from './fonts';
import '@/styles/global.css';
import '@/styles/site.css';

export const metadata: Metadata = {
  title: { default: 'code learning', template: '%s | code learning' },
  description: 'Web-Entwicklung zum Nachschlagen: verständlich erklärt, mit Demos zum Ausprobieren.',
};

export const viewport: Viewport = {
  themeColor: '#fbf3f1',
};

// Farbschema vor dem ersten Zeichnen setzen, damit nichts hell aufblitzt
const themeInit = `(() => {
  let stored = null;
  try { stored = localStorage.getItem('cl-theme'); } catch {}
  const dark = stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1a0f22' : '#fbf3f1');
  // Platz für „Weiter, wo du aufgehört hast“ auf der Startseite reservieren (siehe ResumeCard)
  try { if (localStorage.getItem('cl-last-lesson-v1')) document.documentElement.dataset.resume = ''; } catch {}
})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const tree = getNavTree();
  const searchEntries = getLessons().map((l) => ({
    title: l.data.title,
    summary: l.data.summary,
    href: lessonHref(l),
    topic: getTopic(l.data.topic)?.title ?? l.data.topic,
  }));

  return (
    // data-theme setzt das Skript vor React, deshalb weicht <html> beim Hydrieren absichtlich ab
    <html lang="de" className={`${montserrat.variable} ${schibsted.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-dvh">
        <a href="#inhalt" className="skip-link">
          Zum Inhalt springen
        </a>

        <header className="site-header">
          <div className="mx-auto flex h-full max-w-[1440px] items-center gap-3 px-[var(--gutter)]">
            <MobileNav tree={tree} />
            <Link href="/" className="logo">
              code learning<span aria-hidden="true" className="text-accent">.</span>
            </Link>
            <div className="ml-[clamp(24px,8vw,136px)] flex h-full items-center">
              <HeaderNav />
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <SearchDialog entries={searchEntries} basePath={process.env.NEXT_PUBLIC_BASE_PATH ?? ''} />
              <span aria-hidden="true" className="mx-2 hidden h-8 w-px bg-line sm:block" />
              <ThemeToggle />
            </div>
          </div>
        </header>

        {children}

        <footer className="mt-24 border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-[var(--gutter)] py-8 text-[13px] text-fg-soft">
            <p>code learning. Ein persönliches Nachschlagewerk für Web-Entwicklung.</p>
            <p>Inhalte recherchiert aus W3C WAI, MDN und web.dev. Stand Dezember 2026.</p>
          </div>
        </footer>

        <ProgressPainter />
      </body>
    </html>
  );
}
