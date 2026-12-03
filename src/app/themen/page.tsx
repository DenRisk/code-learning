import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/react/Icon';
import { topics } from '@/data/topics';
import { getLessons } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Alle Themen',
  description: 'Alle Themen auf einen Blick. Wähle ein Thema und sieh dir seine Lektionen an.',
};

export default function AllTopicsPage() {
  const active = topics.filter((t) => t.status === 'active').length;

  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[1440px] px-[var(--gutter)] pt-12 outline-none lg:pt-20">
      <header>
        <h1 className="text-[clamp(44px,5.2vw,80px)] leading-[0.98] tracking-[-0.03em]">
          Alle Themen
          <span className="text-accent" aria-hidden="true">
            .
          </span>
        </h1>
        <p className="mt-6 max-w-[52ch] text-[clamp(18px,1.4vw,21px)] leading-[1.5] text-fg-soft">
          {active === 1 ? 'Ein Thema ist' : `${active} Themen sind`} schon da, die anderen folgen nach und nach. Wähle
          ein Thema, um seine Lektionen zu sehen.
        </p>
      </header>

      <ul className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2">
        {topics.map((t) => {
          const lessons = t.status === 'active' ? getLessons(t.id) : [];
          const planned = t.groups.reduce((sum, g) => sum + (g.outline?.length ?? 0), 0);
          const inner = (
            <>
              <span className="topic-icon" aria-hidden="true">
                <Icon name={t.icon} size={28} strokeWidth={t.icon === 'ts' ? 2.4 : 1.8} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="topic-card-title text-[23px]">{t.title}</span>
                <span className="text-[15px] leading-[1.5] text-fg-soft">{t.description}</span>
                {t.status === 'active' ? (
                  <span className="mt-1 text-[14px] font-semibold text-accent">
                    {planned > lessons.length ? `${lessons.length} von ${planned} Lektionen fertig` : `${lessons.length} Lektionen`}
                  </span>
                ) : (
                  <span className="topic-soon">geplant</span>
                )}
              </span>
              {t.status === 'active' && (
                <span className="topic-chevron" aria-hidden="true">
                  <Icon name="chevronRight" size={16} strokeWidth={2.4} />
                </span>
              )}
            </>
          );
          return (
            <li key={t.id}>
              {t.status === 'active' ? (
                <Link href={`/${t.id}/`} className="topic-card topic-card-lg">
                  {inner}
                </Link>
              ) : (
                <div className="topic-card topic-card-lg" data-planned>
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
