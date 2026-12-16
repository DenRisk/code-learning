/**
 * Trenner für die vier Lernstufen einer Lektion (siehe docs/DIDAKTIK.md).
 * Zeigt, wo eine Stufe beginnt und ob ihr Inhalt Pflicht oder optionales Expertenwissen ist.
 * Bewusst keine Überschrift: Das Inhaltsverzeichnis listet weiter die ##-Abschnitte.
 */
export const STUFEN = {
  1: { name: 'Grundlagen', note: 'Pflicht: Das musst du verstanden haben.' },
  2: { name: 'Vertiefung', note: 'Wie es technisch funktioniert.' },
  3: { name: 'In der Praxis', note: 'So setzt du es in echten Anwendungen ein.' },
  4: { name: 'Fortgeschritten', note: 'Optional: Expertenwissen und Spezialfälle.' },
} as const;

export function Stufe({ nr, note }: { nr: 1 | 2 | 3 | 4; note?: string }) {
  const s = STUFEN[nr];
  return (
    <div className="not-prose stufe" data-stufe={nr}>
      <span className="stufe-nr" aria-hidden="true">
        {nr}
      </span>
      <p className="stufe-text">
        <span className="stufe-name">
          <span className="sr-only">Stufe {nr} von 4: </span>
          {s.name}
        </span>
        <span className="stufe-note">{note ?? s.note}</span>
      </p>
    </div>
  );
}

export default Stufe;
