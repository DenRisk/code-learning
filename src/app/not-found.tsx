import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="inhalt" tabIndex={-1} className="mx-auto max-w-[1440px] px-[var(--gutter)] pt-20 outline-none">
      <p className="eyebrow">Fehler 404</p>
      <h1 className="mt-4 text-[clamp(40px,5vw,72px)] leading-[1] tracking-[-0.03em]">
        Diese Seite gibt es nicht
        <span className="text-accent" aria-hidden="true">
          .
        </span>
      </h1>
      <p className="mt-6 max-w-[52ch] text-[clamp(18px,1.4vw,21px)] leading-[1.5] text-fg-soft">
        Vielleicht hat sich die Adresse geändert. Über die Startseite oder die Suche (Strg K) findest du die Lektion
        wieder.
      </p>
      <Link href="/" className="btn btn-primary mt-8">
        Zur Startseite
      </Link>
    </main>
  );
}
