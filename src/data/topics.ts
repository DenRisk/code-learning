import type { IconName } from '@/lib/icons';
import { cssGroups } from './curriculum/css';
import { htmlGroups } from './curriculum/html';
import { performanceGroups } from './curriculum/performance';
import type { TopicGroup } from './types';

export type { OutlineLesson, Priority, TopicGroup } from './types';
export { priorityLabel } from './types';

// Alle Themen der Lern-Seite. Ein neues Thema: Eintrag hier ergänzen
// und Lektionen unter src/content/lessons/<id>/ anlegen.

export type TopicStatus = 'active' | 'planned';

export interface Topic {
  id: string;
  title: string;
  /** Deutscher Untertitel, z.B. "Barrierefreiheit" */
  subtitle: string;
  description: string;
  /** Ein Satz für die Kachel auf der Startseite */
  short: string;
  icon: IconName;
  status: TopicStatus;
  /** Gruppen strukturieren die Lektionen in der Navigation */
  groups: TopicGroup[];
}

export const topics: Topic[] = [
  {
    id: 'accessibility',
    title: 'Accessibility',
    subtitle: 'Barrierefreiheit',
    description:
      'Websites, die alle nutzen können: mit Tastatur, Screenreader, Zoom oder müden Augen. Von semantischem HTML bis zum Barrierefreiheitsstärkungsgesetz.',
    short: 'Barrierefreie Webentwicklung für alle Nutzer.',
    icon: 'person',
    status: 'active',
    groups: [
      { id: 'kern', title: 'Kern', description: 'Das Fundament: Prinzipien, HTML, Tastatur, ARIA' },
      { id: 'wahrnehmung', title: 'Wahrnehmung', description: 'Sehen und Erkennen: Kontrast, Bilder, Bewegung' },
      { id: 'interaktion', title: 'Formulare & Dynamik', description: 'Eingaben und Inhalte, die sich ändern' },
      { id: 'praxis', title: 'Praxis', description: 'Prüfen, Recht und Bewerbung' },
    ],
  },
  {
    id: 'html',
    title: 'HTML',
    subtitle: 'Struktur und Bedeutung',
    description:
      'Wie der Browser HTML liest, warum Semantik zählt und was native Elemente schon können: von Dokumentstruktur und Formularen über Medien bis zu Parsing, Script-Laden und Metadaten.',
    short: 'Semantisches HTML, Formulare, Medien und wie der Browser HTML verarbeitet.',
    icon: 'code',
    status: 'active',
    groups: htmlGroups,
  },
  {
    id: 'css',
    title: 'CSS',
    subtitle: 'Layout und Gestaltung',
    description:
      'Wie CSS wirklich funktioniert: Box Model, Kaskade und Spezifität, Positionierung, Flexbox und Grid, responsive Layouts, modernes CSS, Architektur und was der Browser beim Rendern tut.',
    short: 'Box Model, Kaskade, Flexbox, Grid, responsive Layouts und modernes CSS.',
    icon: 'palette',
    status: 'active',
    groups: cssGroups,
  },
  {
    id: 'javascript',
    title: 'JavaScript',
    subtitle: 'Die Sprache des Browsers',
    description: 'Event Loop, Promises, Module, moderne Syntax und die Web-APIs, die man kennen sollte.',
    short: 'Interaktive Webanwendungen und moderne Sprachfeatures.',
    icon: 'braces',
    status: 'planned',
    groups: [],
  },
  {
    id: 'typescript',
    title: 'TypeScript',
    subtitle: 'Typen, die helfen',
    description: 'Generics, Narrowing, Utility Types und typsichere Komponenten.',
    short: 'Typsicherer Code für skalierbare Anwendungen.',
    icon: 'ts',
    status: 'planned',
    groups: [],
  },
  {
    id: 'react',
    title: 'React',
    subtitle: 'Komponenten & Zustand',
    description: 'Hooks, Rendering, Server Components und saubere Datenflüsse.',
    short: 'Komponentenbasierte UI-Entwicklung mit Hooks.',
    icon: 'atom',
    status: 'planned',
    groups: [],
  },
  {
    id: 'performance',
    title: 'Performance',
    subtitle: 'Schnelle Seiten',
    description:
      'Messen, laden, cachen, rendern: Core Web Vitals verstehen, Bilder, Schriften und JavaScript schlank halten und den Hauptthread frei machen. Von DevTools bis Memory Leaks.',
    short: 'Schnelle, effiziente und nutzerfreundliche Web-Apps.',
    icon: 'gauge',
    status: 'active',
    groups: performanceGroups,
  },
  {
    id: 'security',
    title: 'Web-Sicherheit',
    subtitle: 'Sicher bauen',
    description: 'XSS, CSRF, CORS, Content Security Policy und sichere Cookies.',
    short: 'Schutz vor gängigen Risiken wie XSS, CSRF und CORS.',
    icon: 'shield',
    status: 'planned',
    groups: [],
  },
  {
    id: 'testing',
    title: 'Testing',
    subtitle: 'Vertrauen in Code',
    description: 'Unit-, Komponenten- und End-to-End-Tests mit Vitest und Playwright.',
    short: 'Zuverlässiger Code mit modernen Test-Methoden.',
    icon: 'flask',
    status: 'planned',
    groups: [],
  },
];

export const getTopic = (id: string) => topics.find((t) => t.id === id);
