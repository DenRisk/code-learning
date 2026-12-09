// Welche Karteikarten du schon gewusst hast. Lokal im Browser, abgesichert wie in progress.ts.

const KEY = 'cl-cards-v1';

export function readKnownCards(): Set<string> {
  try {
    const raw = localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function setCardKnown(id: string, known: boolean): Set<string> {
  const set = readKnownCards();
  if (known) set.add(id);
  else set.delete(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...set]));
  } catch {
    /* Speichern nicht möglich: gilt nur für diese Sitzung */
  }
  return set;
}
