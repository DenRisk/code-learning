// Lernfortschritt im Browser (localStorage). Alle Zugriffe sind abgesichert,
// weil localStorage im privaten Modus fehlen oder werfen kann.

const KEY = 'cl-progress-v1';
export const PROGRESS_EVENT = 'cl-progress';

/**
 * Umbenannte Themen: alte Lektions-IDs werden beim Lesen auf die neuen abgebildet,
 * damit gespeicherter Fortschritt nach einer Umstrukturierung erhalten bleibt.
 * (Dezember 2026: „HTML & CSS“ wurde in „HTML“ und „CSS“ getrennt.)
 */
const RENAMED_PREFIXES: [from: string, to: string][] = [['html-css/', 'css/']];

const migrateId = (id: string) => {
  for (const [from, to] of RENAMED_PREFIXES) if (id.startsWith(from)) return to + id.slice(from.length);
  return id;
};

export function readProgress(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((x): x is string => typeof x === 'string');
    const migrated = [...new Set(ids.map(migrateId))];
    // Einmal umschreiben, danach ist der Speicher auf dem neuen Stand
    if (migrated.length !== ids.length || migrated.some((id, i) => id !== ids[i])) {
      localStorage.setItem(KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return [];
  }
}

export function isDone(id: string): boolean {
  return readProgress().includes(id);
}

export function setDone(id: string, done: boolean): void {
  const current = new Set(readProgress());
  if (done) current.add(id);
  else current.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...current]));
  } catch {
    /* Speichern nicht möglich: Fortschritt gilt nur für diese Sitzung */
  }
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: [...current] }));
}

/** Markiert alle Elemente mit data-lesson-id als erledigt (data-done) und füllt Zähler. */
export function paintProgress(root: ParentNode = document): void {
  const done = new Set(readProgress());
  root.querySelectorAll<HTMLElement>('[data-lesson-id]').forEach((el) => {
    const isDoneNow = done.has(el.dataset.lessonId ?? '');
    el.toggleAttribute('data-done', isDoneNow);
    const sr = el.querySelector<HTMLElement>('[data-done-label]');
    if (sr) sr.textContent = isDoneNow ? ' (gelesen)' : '';
  });
  root.querySelectorAll<HTMLElement>('[data-progress-count]').forEach((el) => {
    const ids = (el.dataset.progressCount ?? '').split(',').filter(Boolean);
    const count = ids.filter((id) => done.has(id)).length;
    el.textContent = String(count);
    const bar = el.closest('[data-progress]')?.querySelector<HTMLElement>('[data-progress-bar]');
    if (bar) bar.style.transform = `scaleX(${ids.length ? count / ids.length : 0})`;
  });
}
