import type { TopicGroup } from '../types';

// Kursplan TypeScript (Stand: TypeScript 7.0, Dezember 2026). Reihenfolge = Lernreihenfolge.
// Eine Lektion gilt erst als verfügbar, wenn src/content/lessons/typescript/<slug>.mdx existiert.
// Status: npm run status -- typescript
//
// Frameworkunabhängig: Angular und React haben eigene Themen. JavaScript ist als Thema geplant,
// aber noch ohne Lektionen. Nötiges JS-Wissen wird kurz erklärt, nicht vorausgesetzt verlinkt.
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - Angular: compiler-build (Decorators in Angular), signals-grundlagen, rxjs-grundlagen
// - HTML: formular-grundlagen, validierung, dom-grundlagen (falls vorhanden)
// - Performance: code-splitting, bundle-analyse (Barrel Files und Tree Shaking)
const t = (slug: string, title: string, ...priority: ('interview' | 'praxis' | 'vertiefung')[]) => ({ slug, title, priority });

export const typescriptGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'TypeScript-Grundlagen',
    description: 'Was TypeScript ist, was der Compiler tut und wie Typen abgeleitet werden',
    outline: [
      t('einfuehrung', 'Einführung in TypeScript', 'interview'),
      t('compiler-inferenz', 'Compiler und Typinferenz', 'interview', 'praxis'),
    ],
  },
  {
    id: 'datentypen',
    title: 'Datentypen',
    description: 'Primitive und Literal Types, besondere Typen, Arrays und Tuples',
    outline: [
      t('primitive-literal-types', 'Primitive Typen und Literal Types', 'interview', 'praxis'),
      t('besondere-typen', 'any, unknown, never, void und Co.', 'interview'),
      t('arrays-tuples', 'Arrays und Tuples', 'praxis'),
    ],
  },
  {
    id: 'objekte',
    title: 'Objects, Interfaces und Type Aliases',
    description: 'Objekte typisieren, Interfaces, Type Aliases und strukturelle Typisierung',
    outline: [
      t('objekte-typisieren', 'Objekte typisieren', 'praxis'),
      t('interfaces', 'Interfaces', 'praxis'),
      t('type-vs-interface', 'Type Aliases vs. Interfaces', 'interview'),
      t('structural-typing', 'Structural Typing', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'union-intersection',
    title: 'Union und Intersection Types',
    description: 'Typen vereinigen, kombinieren und Zustände sicher modellieren',
    outline: [
      t('union-types', 'Union Types', 'interview', 'praxis'),
      t('intersection-types', 'Intersection Types', 'interview'),
      t('discriminated-unions', 'Discriminated Unions', 'interview', 'praxis'),
    ],
  },
  {
    id: 'narrowing',
    title: 'Type Narrowing und Type Guards',
    description: 'Wie TypeScript Typen im Kontrollfluss eingrenzt und wie du dabei hilfst',
    outline: [
      t('narrowing-grundlagen', 'Grundlagen des Type Narrowings', 'interview', 'praxis'),
      t('type-guards', 'Benutzerdefinierte Type Guards', 'interview', 'praxis'),
      t('assertion-nullability', 'Assertion Functions und Nullability', 'praxis'),
    ],
  },
  {
    id: 'funktionen',
    title: 'Funktionen',
    description: 'Parameter, Rückgabewerte, Overloads, this und asynchrone Funktionen',
    outline: [
      t('funktionen-typisieren', 'Funktionen typisieren', 'praxis'),
      t('funktionen-fortgeschritten', 'Fortgeschrittene Funktionstypisierung', 'interview', 'vertiefung'),
      t('async-funktionen', 'Asynchrone Funktionen', 'praxis'),
    ],
  },
  {
    id: 'generics',
    title: 'Generics',
    description: 'Wiederverwendbare Typen ohne Verlust der Typsicherheit',
    outline: [
      t('generics-einfuehrung', 'Einführung in Generics', 'interview', 'praxis'),
      t('generische-typen', 'Generische Types, Interfaces und Klassen', 'praxis'),
      t('generic-constraints', 'Generic Constraints', 'interview', 'praxis'),
      t('generics-praxis', 'Generics in der Praxis', 'praxis'),
    ],
  },
  {
    id: 'type-operators',
    title: 'Type Operators',
    description: 'keyof, typeof und Indexed Access Types',
    outline: [
      t('keyof-typeof', 'keyof und typeof', 'interview', 'praxis'),
      t('indexed-access', 'Indexed Access Types', 'praxis'),
    ],
  },
  {
    id: 'utility-types',
    title: 'Utility Types',
    description: 'Eingebaute Helfer für Objekte, Unions, Funktionen und Klassen',
    outline: [
      t('utility-objekte', 'Utility Types für Objekte', 'interview', 'praxis'),
      t('utility-unions', 'Utility Types für Unions', 'interview'),
      t('utility-funktionen', 'Utility Types für Funktionen und Klassen', 'praxis'),
    ],
  },
  {
    id: 'typsicherheit',
    title: 'Type Assertions und Typsicherheit',
    description: 'Assertions, as const, satisfies und die Grenze zur Laufzeit',
    outline: [
      t('type-assertions', 'Type Assertions', 'interview'),
      t('as-const-satisfies', 'as const und satisfies', 'interview', 'praxis'),
      t('runtime-safety', 'Compile-Time und Runtime Safety', 'interview', 'praxis'),
    ],
  },
  {
    id: 'advanced',
    title: 'Advanced Types',
    description: 'Mapped, Conditional, Template Literal und rekursive Typen, Varianz',
    outline: [
      t('mapped-types', 'Mapped Types', 'interview', 'vertiefung'),
      t('conditional-types', 'Conditional Types und infer', 'interview', 'vertiefung'),
      t('template-literal-recursive', 'Template Literal Types und Recursive Types', 'vertiefung'),
      t('varianz', 'Type Compatibility und Variance', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'klassen',
    title: 'Klassen und objektorientierte Programmierung',
    description: 'Klassen, Vererbung, Abstraktion und Decorators',
    outline: [
      t('klassen', 'Klassen in TypeScript', 'praxis'),
      t('vererbung-abstraktion', 'Vererbung und Abstraktion', 'interview'),
      t('decorators', 'Decorators', 'vertiefung'),
    ],
  },
  {
    id: 'module',
    title: 'Module und Declaration Files',
    description: 'Imports, Exports, Modulauflösung und .d.ts-Dateien',
    outline: [
      t('module-imports', 'Module und Imports', 'praxis'),
      t('declaration-files', 'Declaration Files', 'praxis', 'vertiefung'),
    ],
  },
  {
    id: 'konfiguration',
    title: 'TypeScript-Konfiguration',
    description: 'tsconfig.json, Strict Mode und wichtige Compileroptionen',
    outline: [
      t('tsconfig', 'tsconfig.json', 'praxis'),
      t('strict-optionen', 'Strict Mode und Compileroptionen', 'interview', 'praxis'),
    ],
  },
  {
    id: 'frontend-praxis',
    title: 'TypeScript in der Frontend-Praxis',
    description: 'DOM, Formulare, API-Kommunikation und State Management',
    outline: [
      t('dom-events', 'DOM und Event Handling', 'praxis'),
      t('formulare-datenmodelle', 'Formulare und Datenmodelle', 'praxis'),
      t('api-kommunikation', 'Typsichere API-Kommunikation', 'interview', 'praxis'),
      t('state-management', 'Typsicheres State Management', 'praxis'),
    ],
  },
  {
    id: 'best-practices',
    title: 'Best Practices und Interviewvorbereitung',
    description: 'Gute Gewohnheiten, Fehler lesen und typische Interviewaufgaben',
    outline: [
      t('best-practices', 'TypeScript Best Practices', 'interview', 'praxis'),
      t('fehler-debugging', 'Typische Fehler und Debugging', 'praxis'),
      t('interviewvorbereitung', 'Interviewvorbereitung und Coding Challenges', 'interview'),
    ],
  },
];
