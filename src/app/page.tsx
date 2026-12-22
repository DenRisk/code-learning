import Link from 'next/link';
import { Icon } from '@/components/react/Icon';
import { QuickBar, QuizStats, ResumeButton } from '@/components/site/HomeClient';
import { TopicLibrary } from '@/components/site/TopicLibrary';
import { topics } from '@/data/topics';
import { getLessons } from '@/lib/content';

export default function HomePage() {
  // Anzahl Quizfragen je Lektion, für den Daily Quiz
  const quizCounts = Object.fromEntries(getLessons().map((l) => [l.id, l.data.quiz.length]));
  // Karteikarten: ausführliche Karten (notes), sonst die Merksätze des Spickzettels (wie /karteikarten/)
  const cardTopics = topics.filter((t) => t.status === 'active' && getLessons(t.id).length > 0);
  const cardCount = cardTopics.reduce(
    (sum, t) =>
      sum + getLessons(t.id).reduce((n, l) => n + (l.data.notes.length > 0 ? l.data.notes.length : l.data.cheatsheet.length), 0),
    0,
  );
  const library = topics.map((t) => ({ id: t.id, title: t.title, short: t.short, icon: t.icon, active: t.status === 'active' }));

  return (
    <main id="inhalt" tabIndex={-1} className="home outline-none">
      <div className="mx-auto max-w-[1200px] px-[var(--gutter)] pt-5">
        <QuickBar quizCounts={quizCounts} cardCount={cardCount} cardTopics={cardTopics.length} />
      </div>

      <section className="hero" aria-labelledby="hero-title">
        <div className="mx-auto grid max-w-[1200px] items-center gap-6 px-[var(--gutter)] pt-10 pb-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-14">
          <div>
            <p className="hero-kicker">Lernen • Verstehen • Anwenden</p>
            <h1 id="hero-title" className="mt-5 text-[clamp(42px,5vw,72px)] leading-[1.02] tracking-[-0.035em]">
              <span className="block">Dein Wissen.</span>{' '}
              <span className="block">
                Dein Tempo<span className="text-magenta">.</span>
              </span>
            </h1>
            <p className="mt-5 max-w-[42ch] text-[clamp(16px,1.3vw,19px)] leading-[1.55] text-fg-soft">
              Lerne Webentwicklung mit verständlichen Erklärungen, praktischen Beispielen und kurzen Übungen.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#themen" className="btn btn-primary">
                <Icon name="grid" size={17} />
                Themen entdecken
              </a>
              <ResumeButton />
            </div>
          </div>

          <HeroArt />
        </div>
      </section>

      <div className="mx-auto grid max-w-[1200px] gap-5 px-[var(--gutter)] md:grid-cols-2">
        <section className="feature-card feature-quiz" aria-labelledby="feature-quiz">
          <div className="feature-text">
            <h2 id="feature-quiz" className="feature-title">
              Daily Quiz
            </h2>
            <p className="feature-desc">Teste dein Wissen mit Fragen aus den Lektionen, die du gelesen hast.</p>
            <p className="feature-stats">
              <QuizStats quizCounts={quizCounts} />
            </p>
            <Link href="/wissenstest/" className="feature-btn">
              <Icon name="play" size={14} className="fill-current" />
              Quiz starten
            </Link>
          </div>
          <QuizArt />
        </section>

        <section className="feature-card feature-cards" aria-labelledby="feature-cards">
          <div className="feature-text">
            <h2 id="feature-cards" className="feature-title">
              Karteikarten
            </h2>
            <p className="feature-desc">Wiederhole das Wichtigste jeder Lektion mit kurzen Codebeispielen.</p>
            <p className="feature-stats">
              <span className="feature-stat">
                <Icon name="layers" size={16} />
                {cardCount.toLocaleString('de-DE')} Karten
              </span>
              <span className="feature-sep" aria-hidden="true" />
              <span className="feature-stat">
                <Icon name="grid" size={16} />
                {cardTopics.length} Themen
              </span>
            </p>
            <Link href="/karteikarten/" className="feature-btn">
              <Icon name="layers" size={16} />
              Karten lernen
            </Link>
          </div>
          <CardsArt />
        </section>
      </div>

      <TopicLibrary topics={library} />
    </main>
  );
}

/** Fragezeichen-Kreis mit Häkchen. Rein dekorativ. */
function QuizArt() {
  return (
    <div className="feature-art quiz-art" aria-hidden="true">
      <span className="qa-back" />
      <span className="qa-main">?</span>
      <span className="qa-check">
        <Icon name="check" size={22} strokeWidth={3} />
      </span>
    </div>
  );
}

/** Drei gestapelte Karten, vorne geschweifte Klammern. Rein dekorativ. */
function CardsArt() {
  return (
    <div className="feature-art cards-art" aria-hidden="true">
      <span className="ca-card ca-3" />
      <span className="ca-card ca-2" />
      <span className="ca-card ca-1">
        <Icon name="braces" size={40} strokeWidth={2.2} />
        <i />
        <i />
      </span>
    </div>
  );
}

/** Drei schräg gestellte Glaskarten: Code, Lektion, Abschluss. Rein dekorativ. */
function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <span className="hero-orb hero-orb-1" />
      <span className="hero-orb hero-orb-2" />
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
