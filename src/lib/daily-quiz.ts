// Täglicher Wissenstest: wählt jeden Tag bis zu 50 Fragen aus den gelesenen Lektionen.
// Alles lokal im Browser (localStorage), abgesichert wie in progress.ts.
//
// Reihenfolge der Auswahl:
// 1. Fragen, die du zuletzt falsch beantwortet hast
// 2. Fragen, die du noch nie bekommen hast
// 3. Fragen, die am längsten zurückliegen
// Innerhalb einer Stufe entscheidet ein Zufall, der für denselben Tag gleich bleibt.

const KEY = 'cl-daily-quiz-v1';
export const DAILY_COUNT = 50;

interface Store {
  /** Tag der aktuellen Auswahl, z.B. "2026-12-07" */
  day: string;
  ids: string[];
  /** Frage-ID → Tag, an dem sie zuletzt dran war */
  seen: Record<string, string>;
  /** Zuletzt falsch beantwortete Fragen */
  wrong: string[];
  /** Antworten des aktuellen Tags: Frage-ID → gewählte Optionen und ob schon geprüft */
  answers: Record<string, SavedAnswer>;
}

export interface SavedAnswer {
  picked: number[];
  checked: boolean;
}

const empty = (): Store => ({ day: '', ids: [], seen: {}, wrong: [], answers: {} });

/** ID einer Quizfrage: Lektion plus Position, z.B. "css/grid#2" */
export const questionId = (lessonId: string, index: number) => `${lessonId}#${index}`;

export function todayKey(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : null;
    if (!v || typeof v !== 'object') return empty();
    const s = v as Partial<Store>;
    return {
      day: typeof s.day === 'string' ? s.day : '',
      ids: Array.isArray(s.ids) ? s.ids.filter((x): x is string => typeof x === 'string') : [],
      seen: s.seen && typeof s.seen === 'object' ? (s.seen as Record<string, string>) : {},
      wrong: Array.isArray(s.wrong) ? s.wrong.filter((x): x is string => typeof x === 'string') : [],
      answers: s.answers && typeof s.answers === 'object' ? (s.answers as Record<string, SavedAnswer>) : {},
    };
  } catch {
    return empty();
  }
}

function write(s: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* Speichern nicht möglich: die Auswahl gilt nur bis zum Neuladen */
  }
}

/** Kleiner Zufallsgenerator mit Startwert (mulberry32), damit ein Tag immer dieselbe Mischung ergibt */
function seeded(text: string): () => number {
  let a = 0;
  for (let i = 0; i < text.length; i++) a = (Math.imul(31, a) + text.charCodeAt(i)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Liefert die Fragen für heute. Die Auswahl bleibt den ganzen Tag gleich.
 * Kommen im Lauf des Tages neue gelesene Lektionen dazu, wird bis 50 aufgefüllt.
 */
export function pickDaily(available: string[], day = todayKey()): string[] {
  const s = read();
  const avail = new Set(available);
  const target = Math.min(DAILY_COUNT, available.length);
  let ids = s.day === day ? s.ids.filter((id) => avail.has(id)) : [];
  if (ids.length >= target) return ids;

  const rand = seeded(day);
  const wrong = new Set(s.wrong);
  const taken = new Set(ids);
  const extra = available
    .filter((id) => !taken.has(id))
    .map((id) => ({ id, w: wrong.has(id) ? 0 : 1, seen: s.seen[id] ?? '', r: rand() }))
    .sort((a, b) => a.w - b.w || a.seen.localeCompare(b.seen) || a.r - b.r)
    .slice(0, target - ids.length)
    .map((x) => x.id);

  // Neu dazugekommene Fragen mischen, damit falsch beantwortete nicht alle vorn stehen
  for (let i = extra.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [extra[i], extra[j]] = [extra[j], extra[i]];
  }
  ids = [...ids, ...extra];
  for (const id of extra) s.seen[id] = day;
  // Neuer Tag: Antworten von gestern verwerfen
  write({ ...s, day, ids, answers: s.day === day ? s.answers : {} });
  return ids;
}

/** Merkt sich falsche Antworten, damit die Frage bald wiederkommt. Richtig beantwortet: wieder normal. */
export function recordResult(id: string, right: boolean): void {
  const s = read();
  const wrong = new Set(s.wrong);
  if (right) wrong.delete(id);
  else wrong.add(id);
  write({ ...s, wrong: [...wrong] });
}

/** Gespeicherte Antworten für heute (nach dem Neuladen wiederherstellen) */
export function readAnswers(day = todayKey()): Record<string, SavedAnswer> {
  const s = read();
  if (s.day !== day) return {};
  const out: Record<string, SavedAnswer> = {};
  for (const [id, a] of Object.entries(s.answers)) {
    if (a && Array.isArray(a.picked) && a.picked.every((n) => Number.isInteger(n))) {
      out[id] = { picked: a.picked, checked: a.checked === true };
    }
  }
  return out;
}

/** Speichert die Antworten von heute. Leere Antworten werden weggelassen. */
export function saveAnswers(day: string, answers: Record<string, SavedAnswer>): void {
  const s = read();
  if (s.day !== day) return;
  const kept = Object.fromEntries(Object.entries(answers).filter(([, a]) => a.picked.length > 0 || a.checked));
  write({ ...s, answers: kept });
}
