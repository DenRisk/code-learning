// Gemeinsame Typen für Themen, Kategorien und den Kursplan.
// Bewusst ohne Imports, damit auch Node-Skripte (scripts/course-status.ts) die Daten lesen können.

/** Fachliche Einordnung einer Lektion. Eine Lektion kann mehrere haben. */
export type Priority = 'interview' | 'praxis' | 'vertiefung';

export const priorityLabel: Record<Priority, string> = {
  interview: 'Interviewrelevant',
  praxis: 'Praxisrelevant',
  vertiefung: 'Vertiefung',
};

/** Eine Lektion im Kursplan. Ob sie fertig ist, entscheidet allein, ob die MDX-Datei existiert. */
export interface OutlineLesson {
  slug: string;
  title: string;
  priority: Priority[];
}

export interface TopicGroup {
  id: string;
  title: string;
  description: string;
  /**
   * Vollständiger Plan der Kategorie in Lernreihenfolge.
   * Fehlt er, gelten nur die vorhandenen Lektionen (sortiert nach `order` im Frontmatter).
   */
  outline?: OutlineLesson[];
}
