// Karteikarten aus dem Frontmatter einer Lektion. Läuft beim Build.
// Quellen: Merksätze mit **fettem Kern** (als Lückentext), Fachbegriffe, Interviewfragen
// (Kurzantwort, Code und Beispiel) und Übungen (Aufgabe, Lösung, Live-Ergebnis).
import type { Lesson, LessonData } from './content';
import { highlight } from './highlight';
import { md, mdInline } from './mini-md';

export interface CardCode {
  html: string;
  label: string;
}

export interface Flashcard {
  id: string;
  kind: 'Merksatz' | 'Begriff' | 'Interviewfrage' | 'Übung';
  frontHtml: string;
  frontCode?: CardCode;
  backHtml: string;
  backCode?: CardCode;
  /** Live-Ergebnis in einer Vorschau ohne Skripte */
  preview?: { html: string; css: string };
}

type Code = NonNullable<LessonData['interview'][number]['code']>;

const langLabel: Record<string, string> = {
  html: 'HTML', css: 'CSS', js: 'JavaScript', ts: 'TypeScript', tsx: 'TSX', jsx: 'JSX', bash: 'Terminal', json: 'JSON', text: 'Text',
};

const plainLength = (html: string) => html.replace(/<[^>]+>/g, '').length;

/** Fetten Kern verdecken: Die Lücke ist ungefähr so breit wie das verdeckte Wort. */
function cloze(html: string): string {
  return html.replace(
    /<strong>(.*?)<\/strong>/g,
    (_, inner: string) =>
      `<span class="cloze-gap" style="--n:${Math.min(Math.max(plainLength(inner), 3), 22)}"><span class="sr-only">Lücke</span></span>`,
  );
}

async function code(c: Code | undefined, label?: string): Promise<CardCode | undefined> {
  if (!c) return undefined;
  return { html: await highlight(c.code, c.lang), label: label ?? langLabel[c.lang] ?? c.lang };
}

/** Nur sichtbares Markup lohnt eine Vorschau (kein Dokumentkopf, keine Skripte) */
const showable = (html: string) => !/<(script|head|meta|link|html|!doctype)\b/i.test(html) && /<[a-z]/i.test(html);
const stripStyles = (html: string) => html.replace(/<style[\s\S]*?<\/style>/gi, '').trim();

function previewFor(...candidates: { html?: Code; css?: Code }[]) {
  for (const { html, css } of candidates) {
    if (!html || html.lang !== 'html') continue;
    if (css && css.lang !== 'css') continue;
    const markup = css ? stripStyles(html.code) : html.code;
    if (showable(markup)) return { html: markup, css: css?.code ?? '' };
  }
  return undefined;
}

/** Anzahl Karten ohne Code-Highlighting (für die Übersicht) */
export function countFlashcards(lesson: Lesson): number {
  const { data } = lesson;
  return (
    data.cheatsheet.filter((c) => /\*\*[^*]+\*\*/.test(c)).length +
    data.terms.length +
    data.interview.length +
    data.exercises.length
  );
}

export async function lessonFlashcards(lesson: Lesson): Promise<Flashcard[]> {
  const { data, id } = lesson;
  const cards: Flashcard[] = [];

  data.cheatsheet.forEach((item, i) => {
    if (!/\*\*[^*]+\*\*/.test(item)) return;
    const html = mdInline(item);
    cards.push({
      id: `${id}:m${i}`,
      kind: 'Merksatz',
      frontHtml: cloze(html),
      backHtml: html.replace(/<strong>/g, '<strong class="cloze-fill">'),
    });
  });

  data.terms.forEach((t, i) => {
    cards.push({
      id: `${id}:b${i}`,
      kind: 'Begriff',
      frontHtml: `<p class="fc-term">${mdInline(t.term)}</p>`,
      backHtml: mdInline(t.definition),
    });
  });

  for (const [i, q] of data.interview.entries()) {
    cards.push({
      id: `${id}:i${i}`,
      kind: 'Interviewfrage',
      frontHtml: mdInline(q.question),
      frontCode: await code(q.code),
      backHtml: md(q.short),
      backCode: await code(q.example, q.example && `Beispiel · ${langLabel[q.example.lang] ?? q.example.lang}`),
      preview: previewFor({ html: q.example }, { html: q.code }),
    });
  }

  for (const [i, e] of data.exercises.entries()) {
    cards.push({
      id: `${id}:u${i}`,
      kind: 'Übung',
      frontHtml: `<p class="fc-ex-title">${mdInline(e.title)}</p>${md(e.task)}`,
      frontCode: await code(e.start, e.start && `Start · ${langLabel[e.start.lang] ?? e.start.lang}`),
      backHtml: `<p><strong>Ziel:</strong> ${mdInline(e.goal)}</p>`,
      backCode: await code(e.solution, `Lösung · ${langLabel[e.solution.lang] ?? e.solution.lang}`),
      preview: previewFor({ html: e.solution }, { html: e.start, css: e.solution }),
    });
  }

  return cards;
}

export const flashcardsHref = (lesson: Lesson) => `/karteikarten/${lesson.data.topic}/${lesson.slug}/`;
