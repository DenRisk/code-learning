import Link from 'next/link';
import { Icon } from '@/components/react/Icon';
import { DailyQuizCard } from '@/components/site/DailyQuizCard';
import { ResumeCard } from '@/components/site/ResumeCard';
import { topics } from '@/data/topics';
import { getLessons } from '@/lib/content';

export default function HomePage() {
  // Anzahl Quizfragen je Lektion, für die Karte „Täglicher Wissenstest“
  const quizCounts = Object.fromEntries(getLessons().map((l) => [l.id, l.data.quiz.length]));
  return (
    <main id="inhalt" tabIndex={-1} className="outline-none">
      <section className="hero" aria-labelledby="hero-title">
        {/* Dekorativer Schwung hinter der Grafik, läuft bis zum rechten Fensterrand */}
        <svg className="hero-swoosh" viewBox="0 0 800 560" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
          <defs>
            <linearGradient id="sw-a" x1="1" y1="0" x2="0.2" y2="1">
              <stop offset="0" stopColor="#4a1d6b" />
              <stop offset="0.55" stopColor="#9b1f78" />
              <stop offset="1" stopColor="#e8407a" />
            </linearGradient>
            <linearGradient id="sw-b" x1="1" y1="0.2" x2="0" y2="1">
              <stop offset="0" stopColor="#d6186f" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ff8ab8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path className="sw-back" d="M800 0v560H120c250-40 420-170 510-330C690 120 730 40 760 0h40Z" fill="url(#sw-b)" />
          <path className="sw-main" d="M800 0v560H380c150-70 260-190 320-350C730 120 760 50 790 0h10Z" fill="url(#sw-a)" />
        </svg>

        <div className="relative mx-auto max-w-[1440px] px-[var(--gutter)] pt-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <ResumeCard />
            <DailyQuizCard quizCounts={quizCounts} />
            <Link href="/karteikarten/" className="resume-card">
              <span className="resume-icon" aria-hidden="true">
                <Icon name="layers" size={20} strokeWidth={2} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[13px] text-fg-soft">Karteikarten</span>
                <span className="resume-title">Das Wichtigste lernen</span>
                <span className="text-[13px] text-fg-soft">Merksätze mit Code und Beispielen</span>
              </span>
              <span className="topic-chevron" aria-hidden="true">
                <Icon name="chevronRight" size={16} strokeWidth={2.4} />
              </span>
            </Link>
          </div>
        </div>

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-6 px-[var(--gutter)] pt-12 pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pt-20">
          <div>
            <p className="hero-kicker">Lernen • Verstehen • Anwenden</p>
            <h1 id="hero-title" className="mt-5 text-[clamp(44px,5.4vw,80px)] leading-[1.02] tracking-[-0.035em]">
              <span className="block">Dein Wissen.</span>{' '}
              <span className="block">
                Dein Tempo<span className="text-magenta">.</span>
              </span>
            </h1>
            <p className="mt-6 max-w-[44ch] text-[clamp(17px,1.35vw,20px)] leading-[1.55] text-fg-soft">
              Webentwicklung strukturiert lernen – mit klaren Themen, verständlichen Erklärungen und praxisnahen
              Beispielen.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href="#themen" className="btn btn-primary">
                <Icon name="play" size={16} className="fill-current" />
                Themen entdecken
              </a>
              <Link href="/themen/" className="btn btn-ghost">
                <Icon name="book" size={18} />
                Alle Themen
              </Link>
            </div>
          </div>

          <HeroArt />
        </div>
      </section>

      <section
        className="mx-auto mt-10 max-w-[1440px] px-[var(--gutter)] lg:mt-6"
        aria-labelledby="themen"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
          <h2 id="themen" className="library-title text-[clamp(26px,2.4vw,32px)] leading-tight">
            Themenbibliothek
          </h2>
          <p className="text-[15px] text-fg-soft">Wähle ein Thema und vertiefe dein Wissen.</p>
        </div>
        <ul className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {topics.map((t) => {
            const inner = (
              <>
                <span className="topic-icon" aria-hidden="true">
                  {/* Accessibility-Figur und TS-Monogramm brauchen etwas mehr Strich */}
                  <Icon name={t.icon} size={28} strokeWidth={t.icon === 'ts' ? 2.4 : 1.8} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="topic-card-title">{t.title}</span>
                  <span className="text-[14px] leading-[1.45] text-fg-soft">{t.short}</span>
                  {t.status !== 'active' && <span className="topic-soon">geplant</span>}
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
      </section>
    </main>
  );
}

/** Drei schräg gestellte Glaskarten: Code, Lektion, Abschluss. Rein dekorativ. */
function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-stack">
        <div className="glass glass-3">
          <Icon name="cap" size={64} strokeWidth={1.6} className="glass-icon" />
        </div>
        <div className="glass glass-2">
          <Icon name="book" size={60} strokeWidth={1.6} className="glass-icon" />
        </div>
        <div className="glass glass-1">
          <span className="glass-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="glass-body">
            <Icon name="code" size={72} strokeWidth={2.2} className="glass-code" />
            <span className="glass-lines">
              <i style={{ width: '78%' }} />
              <i style={{ width: '58%' }} />
              <i style={{ width: '70%' }} />
            </span>
          </span>
          <span className="glass-lines glass-lines-bottom">
            <i style={{ width: '82%' }} />
            <i style={{ width: '64%' }} />
          </span>
        </div>
      </div>
    </div>
  );
}
