'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { Icon } from '../react/Icon';
import type { IconName } from '../../lib/icons';

export interface LibraryTopic {
  id: string;
  title: string;
  short: string;
  icon: IconName;
  active: boolean;
}

/** Themenbibliothek der Startseite mit Filterfeld. Gefiltert wird nur nach Titel und Kurzbeschreibung. */
export function TopicLibrary({ topics }: { topics: LibraryTopic[] }) {
  const [query, setQuery] = useState('');
  const statusId = useId();
  const q = query.trim().toLocaleLowerCase('de');
  const shown = q ? topics.filter((t) => `${t.title} ${t.short}`.toLocaleLowerCase('de').includes(q)) : topics;

  return (
    <section className="mx-auto mt-14 max-w-[1200px] px-[var(--gutter)] lg:mt-16" aria-labelledby="themen">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2 id="themen" className="text-[clamp(26px,2.4vw,32px)] leading-tight">
          Themenbibliothek
        </h2>
        <label className="library-filter">
          <Icon name="search" size={18} />
          <span className="sr-only">Themen filtern</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Themen filtern"
            aria-describedby={statusId}
          />
        </label>
      </div>
      <p id={statusId} role="status" className="sr-only">
        {q ? `${shown.length} ${shown.length === 1 ? 'Thema' : 'Themen'} gefunden` : ''}
      </p>
      {shown.length === 0 ? (
        <p className="mt-7 text-[15px] text-fg-soft">Kein Thema passt zu „{query.trim()}“.</p>
      ) : (
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => {
            const inner = (
              <>
                <span className="topic-icon" aria-hidden="true">
                  {/* Accessibility-Figur und TS-Monogramm brauchen etwas mehr Strich */}
                  <Icon name={t.icon} size={22} strokeWidth={t.icon === 'ts' ? 2.4 : 1.8} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="topic-card-title">{t.title}</span>
                  <span className="text-[14px] leading-[1.45] text-fg-soft">{t.short}</span>
                  {!t.active && <span className="topic-soon">geplant</span>}
                </span>
              </>
            );
            return (
              <li key={t.id}>
                {t.active ? (
                  <Link href={`/${t.id}/`} className="topic-card">
                    {inner}
                  </Link>
                ) : (
                  <div className="topic-card" data-planned>
                    {inner}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
