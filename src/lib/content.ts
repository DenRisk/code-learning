// Lädt die Lektionen aus src/content/lessons/<thema>/<slug>.mdx.
// Läuft nur beim Build bzw. auf dem Server (liest Dateien mit fs).
// Das Frontmatter wird mit zod geprüft: Ein Tippfehler bricht den Build mit klarer Meldung ab.
import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { topics, type Priority } from '@/data/topics';

const LESSONS_DIR = path.join(process.cwd(), 'src', 'content', 'lessons');

export const CODE_LANGS = ['html', 'css', 'js', 'ts', 'tsx', 'jsx', 'bash', 'json', 'yaml', 'text'] as const;
export type CodeLang = (typeof CODE_LANGS)[number];

/** Code in strukturierten Daten (Interviewfragen, Übungen, Quiz) */
const codeSchema = z.object({
  lang: z.enum(CODE_LANGS),
  code: z.string(),
  /**
   * Nur ts/tsx: Code beim Build mit dem echten TypeScript-Compiler prüfen (Twoslash).
   * `// ^?` zeigt den abgeleiteten Typ, erwartete Fehler stehen als `// @errors: 2322`.
   * Unerwartete Fehler brechen den Build ab. Siehe docs/TYPESCRIPT.md.
   */
  twoslash: z.boolean().optional(),
  /**
   * Nur js: Code mit scripts/check-js.mjs in Node ausführen und die Ausgabe-Kommentare prüfen
   * (`true` = klassisches Skript, `'module'` = ES-Modul). Ändert die Anzeige nicht. Siehe docs/JAVASCRIPT.md.
   */
  run: z.union([z.boolean(), z.literal('module')]).optional(),
});

const prioritySchema = z.enum(['interview', 'praxis', 'vertiefung']);

/**
 * Texte in Interviewfragen, Übungen und Quiz sind Mini-Markdown (siehe lib/mini-md.ts):
 * Absätze, Listen mit "- ", `code`, **fett**, *kursiv* und [Links](/pfad/).
 */
const lessonSchema = z.object({
  title: z.string(),
  /** Kurzer Titel für die Navigation */
  navTitle: z.string().optional(),
  topic: z.string(),
  group: z.string(),
  /** Nur nötig, wenn die Kategorie keinen Kursplan (outline) hat. Sonst gilt die Reihenfolge im Plan. */
  order: z.number().optional(),
  summary: z.string(),
  /** Schwierigkeitsgrad */
  level: z.enum(['Grundlagen', 'Fortgeschritten', 'Experte']),
  /** Überschreibt die Priorität aus dem Kursplan (selten nötig) */
  priority: z.array(prioritySchema).optional(),
  /** Stichworte: worum es in der Lektion geht (kurz, 3–5 Stück) */
  tags: z.array(z.string()).min(1),
  wcag: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        level: z.enum(['A', 'AA', 'AAA']),
        /** Slug der "Understanding"-Seite bei W3C, z.B. "info-and-relationships" */
        slug: z.string().optional(),
      }),
    )
    .default([]),
  /** Merksätze für die Zusammenfassung */
  cheatsheet: z.array(z.string()),
  /**
   * Ausführliche Merksätze für die Karteikarten-Ansicht (/karteikarten/…): pro Punkt eine
   * verständliche Erklärung, optional Code und eine Live-Vorschau (HTML + CSS, ohne Skripte).
   * Fehlt das Feld, zeigt die Ansicht automatisch Merksätze, Begriffe und Beispiele der Lektion.
   */
  notes: z
    .array(
      z.object({
        point: z.string(),
        explain: z.string(),
        code: codeSchema.optional(),
        preview: z.object({ html: z.string(), css: z.string().default('') }).optional(),
      }),
    )
    .default([]),
  /** Fachbegriffe mit kurzer Erklärung (Zusammenfassung) */
  terms: z.array(z.object({ term: z.string(), definition: z.string() })).default([]),
  /** Verwandte Lektionen als "thema/slug". Dürfen auch geplante Lektionen aus dem Kursplan sein. */
  related: z.array(z.string()).default([]),
  interview: z
    .array(
      z.object({
        question: z.string(),
        /** leicht/mittel/schwer (ältere Themen) oder Junior/Professional/Senior (JavaScript) */
        level: z.enum(['leicht', 'mittel', 'schwer', 'Junior', 'Professional', 'Senior']),
        kind: z.enum(['Definition', 'Vergleich', 'Zusammenhang', 'Codeanalyse', 'Vorhersage', 'Debugging', 'Architektur']),
        /** Code, der zur Frage gehört (z.B. „Was passiert hier?“) */
        code: codeSchema.optional(),
        /** Kurze, interviewtaugliche Antwort */
        short: z.string(),
        /** Ausführliche technische Erklärung */
        detail: z.string(),
        example: codeSchema.optional(),
        /** Typische Missverständnisse */
        pitfalls: z.array(z.string()).default([]),
        /** Mögliche Rückfragen im Gespräch, je mit kurzer Antwortrichtung */
        followups: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  exercises: z
    .array(
      z.object({
        title: z.string(),
        /** Schwierigkeit, wenn eine Lektion Übungen in Stufen anbietet */
        difficulty: z.enum(['Grundlagen', 'Fortgeschritten', 'Herausforderung', 'Einfach', 'Mittel', 'Anspruchsvoll']).optional(),
        task: z.string(),
        start: codeSchema.optional(),
        /** Woran du erkennst, dass die Aufgabe gelöst ist */
        goal: z.string(),
        hint: z.string().optional(),
        solution: codeSchema,
        explanation: z.string(),
      }),
    )
    .default([]),
  quiz: z.array(
    z.object({
      question: z.string(),
      /** Fragetyp, falls es nicht nur Auswahl ist (wird als kleines Label gezeigt) */
      kind: z.enum(['Vorhersage', 'Fehlersuche', 'Richtig oder falsch', 'Typinferenz', 'Compilerfehler', 'Codeverständnis', 'Reihenfolge', 'Mehrfachauswahl']).optional(),
      code: codeSchema.optional(),
      options: z.array(z.string()).min(2),
      /** Eine Zahl = eine richtige Antwort. Liste = Mehrfachauswahl. */
      answer: z.union([z.number().int().min(0), z.array(z.number().int().min(0)).min(1)]),
      explanation: z.string(),
    }),
  ),
  sources: z.array(z.object({ title: z.string(), url: z.url() })),
});

export type LessonData = z.infer<typeof lessonSchema>;
export interface Heading {
  depth: number;
  slug: string;
  text: string;
  /** Lernstufe (1–4), wenn die Lektion <Stufe nr={…} /> benutzt (siehe docs/DIDAKTIK.md) */
  stufe?: number;
}
export interface Lesson {
  /** z.B. "accessibility/aria" */
  id: string;
  /** z.B. "aria" */
  slug: string;
  data: LessonData;
  /** Überschriften der Ebene 2 für das Inhaltsverzeichnis */
  headings: Heading[];
}

/** Text einer Markdown-Überschrift ohne Formatierung (so wie rehype-slug ihn sieht) */
const plainText = (md: string) =>
  md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*]/g, '')
    // _betont_ ist Hervorhebung, LOCALE_ID bleibt ein Name
    .replace(/(^|[^\p{L}\p{N}_])_{1,2}(?=\S)(.+?)(?<=\S)_{1,2}(?![\p{L}\p{N}_])/gu, '$1$2')
    .trim();

/** Überschriften aus dem MDX-Text. Ids wie rehype-slug: github-slugger über alle Überschriften. */
function extractHeadings(body: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let inFence = false;
  let inTemplate = false;
  let stufe: number | undefined;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    // Code in Template-Literalen (bad={`…`}) ist kein Markdown
    const ticks = (line.match(/(?<!\\)`/g) ?? []).length;
    if (!inFence && /=\{`/.test(line) && ticks % 2 === 1) inTemplate = true;
    else if (inTemplate && ticks % 2 === 1) inTemplate = false;
    if (inFence || inTemplate) continue;
    const st = /^<Stufe\s+nr=\{([1-4])\}/.exec(line);
    if (st) stufe = Number(st[1]);
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const text = plainText(m[2]);
    const slug = slugger.slug(text);
    if (m[1].length === 2) headings.push({ depth: 2, slug, text, ...(stufe ? { stufe } : {}) });
  }
  return headings;
}

let cache: Lesson[] | null = null;

function loadAll(): Lesson[] {
  // Im Dev-Server neu einlesen, damit neue Lektionen ohne Neustart erscheinen
  if (cache && process.env.NODE_ENV === 'production') return cache;
  const lessons: Lesson[] = [];
  for (const topicDir of fs.readdirSync(LESSONS_DIR, { withFileTypes: true })) {
    if (!topicDir.isDirectory()) continue;
    const dir = path.join(LESSONS_DIR, topicDir.name);
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.mdx')) continue;
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
      if (!match) throw new Error(`Kein Frontmatter in ${topicDir.name}/${file}`);
      const parsed = lessonSchema.safeParse(parseYaml(match[1]));
      if (!parsed.success) {
        throw new Error(`Frontmatter in ${topicDir.name}/${file} ist ungültig:\n${z.prettifyError(parsed.error)}`);
      }
      const slug = file.replace(/\.mdx$/, '');
      lessons.push({ id: `${topicDir.name}/${slug}`, slug, data: parsed.data, headings: extractHeadings(match[2]) });
    }
  }
  validate(lessons);
  cache = lessons.sort((a, b) => sortKey(a) - sortKey(b));
  return cache;
}

/** Position im Kursplan, sonst `order` aus dem Frontmatter */
function sortKey(l: Lesson): number {
  const topic = topics.find((t) => t.id === l.data.topic);
  if (!topic) return 9999;
  let i = 0;
  for (const g of topic.groups) {
    for (const o of g.outline ?? []) {
      if (g.id === l.data.group && o.slug === l.slug) return i;
      i++;
    }
  }
  return 1000 + (l.data.order ?? 0);
}

/** Bricht den Build mit klarer Meldung ab, wenn Lektion und Kursplan nicht zusammenpassen */
function validate(lessons: Lesson[]) {
  const known = new Set(lessons.map((l) => l.id));
  for (const t of topics) for (const g of t.groups) for (const o of g.outline ?? []) known.add(`${t.id}/${o.slug}`);
  for (const l of lessons) {
    const topic = topics.find((t) => t.id === l.data.topic);
    if (!topic) throw new Error(`${l.id}: Thema "${l.data.topic}" gibt es nicht in src/data/topics.ts`);
    if (`${topic.id}/${l.slug}` !== l.id) throw new Error(`${l.id}: Ordner und topic im Frontmatter passen nicht zusammen`);
    const group = topic.groups.find((g) => g.id === l.data.group);
    if (!group) throw new Error(`${l.id}: Kategorie "${l.data.group}" gibt es im Thema ${topic.id} nicht`);
    if (group.outline && !group.outline.some((o) => o.slug === l.slug)) {
      throw new Error(`${l.id}: steht nicht im Kursplan der Kategorie "${group.id}" (src/data/curriculum)`);
    }
    for (const r of l.data.related) if (!known.has(r)) throw new Error(`${l.id}: verwandte Lektion "${r}" ist unbekannt`);
    l.data.quiz.forEach((q, i) => {
      const answers = Array.isArray(q.answer) ? q.answer : [q.answer];
      if (answers.some((a) => a >= q.options.length)) throw new Error(`${l.id}: Quizfrage ${i + 1} verweist auf eine Antwort, die es nicht gibt`);
    });
  }
}

/** Priorität einer Lektion: aus dem Frontmatter, sonst aus dem Kursplan */
export function lessonPriority(l: Lesson): Priority[] {
  if (l.data.priority) return l.data.priority;
  const topic = topics.find((t) => t.id === l.data.topic);
  const entry = topic?.groups.find((g) => g.id === l.data.group)?.outline?.find((o) => o.slug === l.slug);
  return entry?.priority ?? [];
}

/** Titel und Link (falls schon geschrieben) für eine Lektions-ID wie "css/box-model" */
export function resolveLessonRef(id: string): { title: string; href?: string } {
  const lesson = loadAll().find((l) => l.id === id);
  if (lesson) return { title: lesson.data.navTitle ?? lesson.data.title, href: lessonHref(lesson) };
  const [topicId, slug] = id.split('/');
  const topic = topics.find((t) => t.id === topicId);
  for (const g of topic?.groups ?? []) {
    const o = g.outline?.find((x) => x.slug === slug);
    if (o) return { title: o.title };
  }
  return { title: id };
}

export function getLessons(topicId?: string): Lesson[] {
  return loadAll().filter((l) => !topicId || l.data.topic === topicId);
}

export function getLesson(topicId: string, slug: string): Lesson | undefined {
  return loadAll().find((l) => l.data.topic === topicId && l.slug === slug);
}

/** Pfad einer Lektion (ohne basePath, den ergänzt Next.js selbst) */
export const lessonHref = (lesson: Lesson) => `/${lesson.data.topic}/${lesson.slug}/`;

export interface NavLesson {
  id: string;
  title: string;
  href: string;
}
export interface NavTopic {
  id: string;
  title: string;
  subtitle: string;
  status: 'active' | 'planned';
  href: string;
  groups: { id: string; title: string; lessons: NavLesson[] }[];
}

/** Daten für die Seitennavigation (wird an die Client-Komponente übergeben) */
export function getNavTree(): NavTopic[] {
  const lessons = loadAll();
  return topics.map((t) => ({
    id: t.id,
    title: t.title,
    subtitle: t.subtitle,
    status: t.status,
    href: `/${t.id}/`,
    groups: t.groups.map((g) => ({
      id: g.id,
      title: g.title,
      lessons: lessons
        .filter((l) => l.data.topic === t.id && l.data.group === g.id)
        .map((l) => ({ id: l.id, title: l.data.navTitle ?? l.data.title, href: lessonHref(l) })),
    })),
  }));
}
