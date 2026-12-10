/*
 * Kleines Modul für performance/code-splitting.
 * Wird nur per import() geladen, nie statisch. Der Bundler legt es deshalb in einen eigenen Chunk.
 * Zähler auf Modulebene: Er zeigt, dass der Modulcode nur einmal ausgeführt wird.
 */

let evaluations = 0;
evaluations += 1;

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

/** Wie oft der Modulcode ausgeführt wurde (bleibt 1, solange die Seite nicht neu lädt) */
export function moduleEvaluations(): number {
  return evaluations;
}

/** Ein kleiner Bericht: Wochentag und Uhrzeit, deutsch formatiert */
export function makeGreeting(date: Date): string {
  const time = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  return `Hallo aus dem Chunk! Heute ist ${WEEKDAYS[(date.getDay() + 6) % 7]}, ${time} Uhr.`;
}
