// Die 9 neuen Erfolgskriterien in WCAG 2.2 plus das entfernte 4.1.1, als Karten.
import '@/styles/figures/new-in-wcag22.css';

const items = [
  { id: '2.4.11', name: 'Fokus nicht verdeckt (Minimum)', level: 'AA', text: 'Das fokussierte Element verschwindet nicht komplett hinter Sticky-Header oder Cookie-Banner.' },
  { id: '2.4.12', name: 'Fokus nicht verdeckt (Erweitert)', level: 'AAA', text: 'Wie 2.4.11, aber gar nichts davon darf verdeckt sein.' },
  { id: '2.4.13', name: 'Fokus-Erscheinungsbild', level: 'AAA', text: 'Fokusrahmen mindestens so groß wie ein 2 px dicker Rand, 3:1 Kontrast zum unfokussierten Zustand.' },
  { id: '2.5.7', name: 'Ziehbewegungen', level: 'AA', text: 'Alles, was per Ziehen geht, geht auch mit einfachem Klick oder Tippen.' },
  { id: '2.5.8', name: 'Zielgröße (Minimum)', level: 'AA', text: 'Klickziele mindestens 24 × 24 CSS-Pixel oder genug Abstand zu Nachbarn.' },
  { id: '3.2.6', name: 'Konsistente Hilfe', level: 'A', text: 'Kontakt, Chat oder FAQ stehen auf allen Seiten an derselben Stelle.' },
  { id: '3.3.7', name: 'Redundante Eingabe', level: 'A', text: 'Schon Eingegebenes musst du im selben Ablauf nicht noch mal tippen.' },
  { id: '3.3.8', name: 'Barrierefreie Anmeldung (Minimum)', level: 'AA', text: 'Kein Denk-Test beim Login ohne Hilfe: Einfügen und Passwort-Manager müssen gehen.' },
  { id: '3.3.9', name: 'Barrierefreie Anmeldung (Erweitert)', level: 'AAA', text: 'Wie 3.3.8, ohne die Ausnahme fürs Erkennen von Objekten.' },
];

export function NewInWcag22() {
  return (
    <figure className="figure">
      <ul className="new22" aria-label="Neue Erfolgskriterien in WCAG 2.2">
        {items.map((it) => (
          <li key={it.id} className="new22-card">
            <span className="flex items-baseline justify-between gap-2">
              <span className="new22-id">{it.id}</span>
              <span className={`new22-level lvl-${it.level}`}>Stufe {it.level}</span>
            </span>
            <span className="new22-name">{it.name}</span>
            <span className="new22-text">{it.text}</span>
          </li>
        ))}
        <li className="new22-card new22-removed">
          <span className="flex items-baseline justify-between gap-2">
            <span className="new22-id">
              <s>4.1.1</s>
            </span>
            <span className="new22-level">entfernt</span>
          </span>
          <span className="new22-name">Syntaxanalyse (Parsing)</span>
          <span className="new22-text">Gestrichen, weil Browser und Hilfsmittel Markup-Fehler heute selbst ausgleichen.</span>
        </li>
      </ul>
      <figcaption>
        WCAG 2.2 ergänzt neun Kriterien, vor allem für Tastatur, Motorik und Gedächtnis. Alles andere aus 2.0 und 2.1
        bleibt gleich. Die deutschen Namen sind sinngemäß übersetzt.
      </figcaption>
    </figure>
  );
}

export default NewInWcag22;
