'use client';

import { useId, useState, type ReactNode } from 'react';
import { Icon } from '../../Icon';
import '../../../../styles/demos/recht-bewerbung.css';

interface Card {
  q: string;
  a: ReactNode;
}

const CARDS: Card[] = [
  {
    q: 'Was verstehst du unter digitaler Barrierefreiheit?',
    a: (
      <p>
        Dass alle Menschen eine Website oder App nutzen können, auch mit Seh-, Hör-, motorischen oder kognitiven
        Einschränkungen und mit Hilfsmitteln wie Screenreader, Tastatur oder Vergrößerung. Davon profitieren auch alle
        anderen, etwa bei Sonnenlicht auf dem Handy oder mit gebrochenem Arm.
      </p>
    ),
  },
  {
    q: 'Was bedeutet POUR?',
    a: (
      <p>
        Die vier Prinzipien der WCAG: wahrnehmbar (<span lang="en">Perceivable</span>), bedienbar (
        <span lang="en">Operable</span>), verständlich (<span lang="en">Understandable</span>), robust. Jedes
        Erfolgskriterium gehört zu einem davon. Alt-Texte gehören zum Beispiel zu „wahrnehmbar“, Tastaturbedienung zu
        „bedienbar“.
      </p>
    ),
  },
  {
    q: 'Welche Konformitätsstufe streben Projekte normalerweise an, und warum?',
    a: (
      <p>
        WCAG AA. Die Norm EN 301 549 übernimmt für Websites die Kriterien der Stufen A und AA. Für Behörden ist sie
        gelistet und bringt über die BITV 2.0 die Konformitätsvermutung. Für das BFSG ist sie die praktische Orientierung. Rechtlich ist WCAG AA nötig, aber nicht
        genug: Gesetz und Verordnung verlangen mehr, etwa Infos zur Barrierefreiheit. AAA ist für ganze Seiten oft nicht
        erreichbar. Einzelne AAA-Kriterien kann man aber gezielt umsetzen.
      </p>
    ),
  },
  {
    q: 'Was ist neu in WCAG 2.2?',
    a: (
      <p>
        Neun neue Kriterien, sechs davon auf A und AA. Zum Beispiel: Der Fokus darf nicht komplett verdeckt sein (2.4.11),
        Alternative zu Ziehbewegungen (2.5.7), Zielgröße mindestens 24 × 24 CSS-Pixel (2.5.8), Hilfe an gleicher Stelle
        (3.2.6), keine doppelte Eingabe (3.3.7) und Login ohne Gedächtnistest (3.3.8). Außerdem ist 4.1.1 Parsing entfallen.
      </p>
    ),
  },
  {
    q: 'Wann setzt du ARIA ein?',
    a: (
      <p>
        So wenig wie möglich. Zuerst natives HTML: Ein <code>&lt;button&gt;</code> bringt Rolle, Fokus und Tastaturbedienung
        gratis mit. ARIA nutze ich, wenn es kein passendes Element gibt, etwa für Tabs, oder für Zustände wie{' '}
        <code>aria-expanded</code> an einem Aufklapp-Menü. Falsches ARIA ist schlimmer als keins.
      </p>
    ),
  },
  {
    q: 'Wie baust du einen barrierefreien Modal-Dialog?',
    a: (
      <p>
        Am liebsten mit dem nativen <code>&lt;dialog&gt;</code> und <code>showModal()</code>. Wichtig: Fokus beim Öffnen in den
        Dialog setzen, Hintergrund inaktiv, <kbd>Esc</kbd> schließt, der Fokus geht danach zurück zum Auslöser. Und der
        Dialog bekommt über eine Überschrift einen zugänglichen Namen.
      </p>
    ),
  },
  {
    q: 'Wie testest du Barrierefreiheit?',
    a: (
      <p>
        In Schichten: Linter-Regeln für Barrierefreiheit im Editor, axe-core bzw. @axe-core/playwright in CI, dann von Hand mit Tastatur,
        Screenreader (NVDA oder VoiceOver) und 200 bzw. 400 % Zoom. Automatik findet nur einen Teil. In der GOV.UK-Studie
        fanden alle Tools zusammen 71 % der eingebauten Barrieren.
      </p>
    ),
  },
  {
    q: 'Was ist das BFSG, und betrifft es uns?',
    a: (
      <p>
        Die deutsche Umsetzung des European Accessibility Act, gültig seit dem 28. Juni 2025. Es betrifft Produkte und
        Dienstleistungen für Verbraucher, etwa Online-Shops, Banking oder Telekommunikation. Kleinstunternehmen mit
        Dienstleistungen sind ausgenommen. Ob es konkret für uns gilt, würde ich mit der Rechtsabteilung klären. Technisch
        orientieren wir uns an EN 301 549 bzw. WCAG AA.
      </p>
    ),
  },
  {
    q: 'Ein großes Altprojekt hat Hunderte Barrierefreiheitsfehler. Wo fängst du an?',
    a: (
      <p>
        Bei den wichtigsten Nutzerwegen, etwa Login, Suche und Checkout. Dort zuerst die Blocker: Tastaturfallen, Buttons ohne
        Namen, fehlende Labels, Kontrast. Parallel kommt axe in die CI, damit keine neuen Fehler dazukommen. Gemeinsame
        Komponenten repariere ich zuerst, das wirkt überall.
      </p>
    ),
  },
  {
    q: 'Wie bringst du einem Team ohne Erfahrung das Thema näher?',
    a: (
      <p>
        Mit einer kurzen Live-Demo: die eigene App fünf Minuten nur mit Tastatur und Screenreader bedienen. Dann kleine, feste
        Regeln: Linter an, ein axe-Test pro Seite, Tastatur-Check in der Definition of Done. Und barrierefreie
        Basis-Komponenten, damit das Richtige der einfache Weg ist.
      </p>
    ),
  },
];

/**
 * Lektion „Recht & Bewerbung“: Interview-Training mit Karten zum Aufdecken.
 */
export default function InterviewCards() {
  const id = useId();
  const [open, setOpen] = useState<Set<number>>(new Set());

  const toggle = (i: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="bulb" size={14} /> Interview-Training
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            Zehn typische Fragen im Bewerbungsgespräch
          </h3>
        </div>
      </header>
      <p className="gb-task">
        Lies die Frage und antworte zuerst laut, in zwei bis drei Sätzen. Deck dann die Musterantwort auf und vergleiche.
      </p>

      <div className="rbw-panel">
        <div className="rbw-toolbar">
          <p className="rbw-count">
            {open.size} von {CARDS.length} Antworten aufgedeckt
          </p>
          <div className="rbw-actions" style={{ marginTop: 0 }}>
            <button type="button" className="rbw-btn rbw-btn--primary" onClick={() => setOpen(new Set(CARDS.map((_, i) => i)))}>
              <Icon name="eye" size={16} />
              Alle aufdecken
            </button>
            <button type="button" className="rbw-btn rbw-btn--ghost" onClick={() => setOpen(new Set())}>
              <Icon name="reset" size={16} />
              Alle verdecken
            </button>
          </div>
        </div>

        <ol className="rbw-cards">
          {CARDS.map((card, i) => {
            const isOpen = open.has(i);
            const qId = `${id}-q-${i}`;
            const aId = `${id}-a-${i}`;
            return (
              <li key={i} className="rbw-card" data-open={isOpen || undefined}>
                <span className="rbw-card-num" aria-hidden="true">
                  Frage {i + 1}
                </span>
                <h4 id={qId}>„{card.q}“</h4>
                <button
                  type="button"
                  className="rbw-card-btn"
                  aria-expanded={isOpen}
                  aria-controls={aId}
                  aria-describedby={qId}
                  onClick={() => toggle(i)}
                >
                  <Icon name="chevronDown" size={16} strokeWidth={2.5} />
                  Musterantwort
                </button>
                <div id={aId} className="rbw-answer" hidden={!isOpen}>
                  {card.a}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
