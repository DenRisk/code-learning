'use client';

import { useId, useState, type ReactNode } from 'react';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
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
        erreichbar, einzelne Kriterien schon.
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

/** Lektion „Recht & Bewerbung“: Interview-Training, eine Frage pro Ansicht mit Musterantwort zum Aufdecken. */
export default function InterviewCards() {
  const id = useId();
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const card = CARDS[index]!;

  const go = (i: number) => {
    setIndex((i + CARDS.length) % CARDS.length);
    setOpen(false);
  };

  return (
    <MiniPlayground
      title="Zehn typische Fragen im Bewerbungsgespräch"
      task="Antworte zuerst laut, in zwei bis drei Sätzen. Deck dann die Musterantwort auf."
    >
      <div className="rbw-pager">
        <button type="button" className="rbw-btn" onClick={() => go(index - 1)}>
          <Icon name="arrowLeft" size={16} />
          Zurück
        </button>
        <span>
          Frage {index + 1} von {CARDS.length}
        </span>
        <button type="button" className="rbw-btn" onClick={() => go(index + 1)}>
          Weiter
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
      <div className="rbw-card">
        <h4 className="rbw-h" aria-live="polite">
          „{card.q}“
        </h4>
        <button type="button" className="rbw-btn" aria-expanded={open} aria-controls={`${id}-a`} onClick={() => setOpen(!open)}>
          <Icon name="chevronDown" size={16} strokeWidth={2.5} />
          Musterantwort
        </button>
        <div id={`${id}-a`} className="rbw-answer" hidden={!open}>
          {card.a}
        </div>
      </div>
    </MiniPlayground>
  );
}
