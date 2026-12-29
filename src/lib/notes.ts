// Karteikarten-Ansicht: das Wichtigste einer Lektion zum Lesen. Läuft beim Build.
// Hat die Lektion ausführliche `notes`, kommen Erklärung, Code und Vorschau von dort.
// Sonst wird automatisch zusammengestellt: Merksätze, Fachbegriffe und Codebeispiele
// aus Interviewfragen und Übungen (HTML mit Live-Ergebnis).
import type { Lesson, LessonData } from './content';
import { highlight } from './highlight';
import { md, mdInline } from './mini-md';
import { withPlaceholders } from './preview-media';

type Code = NonNullable<LessonData['interview'][number]['code']>;

export interface NoteCode {
  html: string;
  label: string;
}
export interface NotePreview {
  html: string;
  css: string;
}
export interface NotePoint {
  html: string;
  explainHtml?: string;
  code?: NoteCode;
  preview?: NotePreview;
}
export interface NoteExample {
  titleHtml: string;
  code: NoteCode;
  preview?: NotePreview;
}
export interface LessonNotes {
  /** true: ausführlich geschrieben (notes), false: automatisch aus den Merksätzen */
  authored: boolean;
  points: NotePoint[];
  terms: { term: string; definitionHtml: string }[];
  examples: NoteExample[];
}

const langLabel: Record<string, string> = {
  html: 'HTML', css: 'CSS', js: 'JavaScript', ts: 'TypeScript', tsx: 'TSX', jsx: 'JSX', bash: 'Terminal', json: 'JSON', text: 'Text',
};

async function code(c: Code): Promise<NoteCode> {
  // twoslash: TypeScript-Code wie in der Lektion mit dem Compiler prüfen und Typen/Fehler zeigen
  return { html: await highlight(c.code, c.lang, { twoslash: c.twoslash }), label: langLabel[c.lang] ?? c.lang };
}

/** Nur sichtbares Markup lohnt eine Vorschau (kein Dokumentkopf, keine Skripte) */
const showable = (html: string) => !/<(script|head|meta|link|html|!doctype)\b/i.test(html) && /<[a-z]/i.test(html);
const stripStyles = (html: string) => html.replace(/<style[\s\S]*?<\/style>/gi, '').trim();

function previewFor(...candidates: { html?: Code; css?: Code }[]): NotePreview | undefined {
  for (const { html, css } of candidates) {
    if (!html || html.lang !== 'html') continue;
    if (css && css.lang !== 'css') continue;
    const markup = css ? stripStyles(html.code) : html.code;
    if (showable(markup)) return safePreview({ html: markup, css: css?.code ?? '' });
  }
  return undefined;
}

/** Ohne eigenes CSS passt sich ein Platzhalterbild der Breite an. Sonst entscheidet das CSS des Beispiels. */
function safePreview({ html, css }: NotePreview): NotePreview {
  const markup = withPlaceholders(html);
  const plain = markup !== html && !css && !/<style|\sstyle=/i.test(html);
  return { html: markup, css: plain ? 'img, video { max-width: 100%; height: auto; }\naudio, iframe { max-width: 100%; }' : css };
}

export async function lessonNotes(lesson: Lesson): Promise<LessonNotes> {
  const { data } = lesson;
  const authored = data.notes.length > 0;

  const points: NotePoint[] = authored
    ? await Promise.all(
        data.notes.map(async (n) => ({
          html: mdInline(n.point),
          explainHtml: md(n.explain),
          code: n.code ? await code(n.code) : undefined,
          preview: n.preview && safePreview(n.preview),
        })),
      )
    : data.cheatsheet.map((c) => ({ html: mdInline(c) }));

  const examples: NoteExample[] = [];
  for (const q of data.interview) {
    const c = q.example ?? q.code;
    if (!c) continue;
    examples.push({ titleHtml: mdInline(q.question), code: await code(c), preview: previewFor({ html: q.example }, { html: q.code }) });
  }
  for (const e of data.exercises) {
    examples.push({
      titleHtml: mdInline(e.title),
      code: await code(e.solution),
      preview: previewFor({ html: e.solution }, { html: e.start, css: e.solution }),
    });
  }

  return {
    authored,
    points,
    terms: data.terms.map((t) => ({ term: mdInline(t.term), definitionHtml: mdInline(t.definition) })),
    examples,
  };
}

export const notesHref = (lesson: Lesson) => `/karteikarten/${lesson.data.topic}/${lesson.slug}/`;
