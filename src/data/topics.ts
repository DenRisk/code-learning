import type { IconName } from '@/lib/icons';
import { accessibilityGroups } from './curriculum/accessibility';
import { angularGroups } from './curriculum/angular';
import { cssGroups } from './curriculum/css';
import { htmlGroups } from './curriculum/html';
import { javascriptGroups } from './curriculum/javascript';
import { performanceGroups } from './curriculum/performance';
import { reactGroups } from './curriculum/react';
import { testingGroups } from './curriculum/testing';
import { typescriptGroups } from './curriculum/typescript';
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
    groups: accessibilityGroups,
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
    description: 'JavaScript wirklich verstehen: Typumwandlung, Referenzen, Scope, Closures, this, Event Loop und Promises, mit echten Konsolenausgaben und Schritt-für-Schritt-Visualisierungen.',
    short: 'Interaktive Webanwendungen und moderne Sprachfeatures.',
    icon: 'braces',
    status: 'active',
    groups: javascriptGroups,
  },
  {
    id: 'typescript',
    title: 'TypeScript',
    subtitle: 'Typen, die helfen',
    description:
      'Das Typsystem von Grund auf und in der Tiefe: Inferenz, Unions, Narrowing, Generics, Utility Types, Mapped und Conditional Types, Klassen, Module, tsconfig und typsichere Frontend-Praxis. Frameworkunabhängig, mit echten Compilerergebnissen.',
    short: 'Typsicherer Code: vom Typsystem bis zur Frontend-Praxis.',
    icon: 'ts',
    status: 'active',
    groups: typescriptGroups,
  },
  {
    id: 'angular',
    title: 'Angular',
    subtitle: 'Komponenten, Signals und RxJS',
    description:
      'Angular 22 von Grund auf und in der Tiefe: Komponenten, Templates, Dependency Injection, Signals, RxJS, Change Detection, Routing, Forms, HTTP, State, SSR, Testing und Architektur. Moderne APIs zuerst, klassische Ansätze für bestehende Projekte.',
    short: 'Modernes Angular mit Signals, RxJS und klarer Architektur.',
    icon: 'angular',
    status: 'active',
    groups: angularGroups,
  },
  {
    id: 'react',
    title: 'React',
    subtitle: 'Komponenten & Zustand',
    description:
      'React 19 von Grund auf und in der Tiefe: Komponenten, State, Rendering, Effects, eigene Hooks, Formulare, Daten laden, Performance und Server Components. Mit Demos in echtem React.',
    short: 'Komponentenbasierte UI-Entwicklung mit Hooks.',
    icon: 'atom',
    status: 'active',
    groups: reactGroups,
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
    description:
      'Tests schreiben, die Fehler finden und Umbauten überstehen: Grundlagen, Unit-Tests, Mocks und Oberflächen mit Vitest, dazu APIs, End-to-End-Tests mit Playwright, Coverage, CI und alter Code.',
    short: 'Zuverlässiger Code mit modernen Test-Methoden.',
    icon: 'flask',
    status: 'active',
    groups: testingGroups,
  },
];

export const getTopic = (id: string) => topics.find((t) => t.id === id);
