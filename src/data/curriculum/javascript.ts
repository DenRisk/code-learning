import type { TopicGroup } from '../types';

// Kursplan JavaScript (Stand: ECMAScript 2026, Dezember 2026). Reihenfolge = Lernreihenfolge.
// Eine Lektion gilt erst als verfügbar, wenn src/content/lessons/javascript/<slug>.mdx existiert.
// Status: npm run status -- javascript
// Regeln für Lektionen: docs/JAVASCRIPT.md
//
// Nur JavaScript: TypeScript, Angular und React haben eigene Themen (dorthin verlinken).
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - Performance: Hauptthread, Long Tasks, Memory Leaks im Profiler, Code Splitting
// - HTML: DOM-Grundlagen, Formulare, Script-Laden (defer, async, type=module)
// - TypeScript: Typen für dieselben Konzepte (Klassen, Module, Promises, DOM-Events)
const t = (slug: string, title: string, ...priority: ('interview' | 'praxis' | 'vertiefung')[]) => ({ slug, title, priority });

export const javascriptGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'JavaScript-Grundlagen',
    description: 'Wie JavaScript ausgeführt wird, Variablen, Datentypen, Operatoren und Kontrollstrukturen',
    outline: [
      t('wie-javascript-funktioniert', 'Wie funktioniert JavaScript?', 'interview'),
      t('variablen-datentypen', 'Variablen und Datentypen', 'interview', 'praxis'),
      t('operatoren-kontrollstrukturen', 'Operatoren und Kontrollstrukturen', 'praxis'),
    ],
  },
  {
    id: 'typumwandlung',
    title: 'Typumwandlung und Vergleiche',
    description: 'Type Coercion, == und ===, Object.is() und Truthy- und Falsy-Werte',
    outline: [
      t('type-coercion', 'Type Conversion und Type Coercion', 'interview'),
      t('equality-vergleiche', 'Equality und Vergleiche', 'interview', 'praxis'),
      t('truthy-falsy', 'Truthy und Falsy Values', 'praxis'),
    ],
  },
  {
    id: 'referenzen',
    title: 'Referenzen und Speicherverwaltung',
    description: 'Werte und Referenzen, Mutation, Kopien und Garbage Collection',
    outline: [
      t('values-references', 'Values und References', 'interview'),
      t('mutability', 'Mutability und Immutability', 'interview', 'praxis'),
      t('garbage-collection', 'Speicherverwaltung und Garbage Collection', 'vertiefung', 'interview'),
    ],
  },
  {
    id: 'scope',
    title: 'Scope und Execution Context',
    description: 'Scopes, Lexical Environment, Hoisting, Temporal Dead Zone und Call Stack',
    outline: [
      t('scope-lexical-environment', 'Scope und Lexical Environment', 'interview'),
      t('hoisting-tdz', 'Hoisting und Temporal Dead Zone', 'interview'),
      t('execution-context-call-stack', 'Execution Context und Call Stack', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'funktionen',
    title: 'Funktionen und Closures',
    description: 'Funktionen, Callbacks, Higher-Order Functions und Closures',
    outline: [
      t('funktionen', 'Funktionen verstehen', 'praxis'),
      t('callbacks-higher-order', 'Callbacks und Higher-Order Functions', 'praxis', 'interview'),
      t('closures', 'Closures', 'interview'),
    ],
  },
  {
    id: 'this',
    title: 'this und Funktionskontext',
    description: 'Wie this bestimmt wird, Arrow Functions und call, apply und bind',
    outline: [
      t('this-keyword', 'Das this-Schlüsselwort', 'interview'),
      t('arrow-functions-this', 'Arrow Functions und Lexical this', 'interview', 'praxis'),
      t('call-apply-bind', 'call, apply und bind', 'interview'),
    ],
  },
  {
    id: 'objekte',
    title: 'Objekte und Prototypen',
    description: 'Objekte und Properties, Prototype Chain, Klassen und objektorientierte Programmierung',
    outline: [
      t('objekte-properties', 'Objekte und Properties', 'praxis'),
      t('prototypen-vererbung', 'Prototypen und Vererbung', 'interview'),
      t('klassen-oop', 'Klassen und objektorientierte Programmierung', 'praxis', 'interview'),
    ],
  },
  {
    id: 'arrays',
    title: 'Arrays und funktionale Programmierung',
    description: 'Array-Methoden, map, filter und reduce und funktionale Programmierung',
    outline: [
      t('arrays-grundlagen', 'Arrays und grundlegende Methoden', 'praxis'),
      t('map-filter-reduce', 'map, filter und reduce', 'praxis', 'interview'),
      t('funktionale-programmierung', 'Funktionale Programmierung', 'praxis'),
    ],
  },
  {
    id: 'datenstrukturen',
    title: 'Weitere Datenstrukturen und Built-ins',
    description: 'Map, Set, Weak Collections, Strings, Numbers, Date, Intl und reguläre Ausdrücke',
    outline: [
      t('map-set', 'Map, Set und Weak Collections', 'praxis', 'interview'),
      t('strings-numbers', 'Strings, Numbers und Math', 'praxis'),
      t('date-intl-regex', 'Date, Intl und Regular Expressions', 'praxis'),
    ],
  },
  {
    id: 'asynchronitaet',
    title: 'Asynchronität und Event Loop',
    description: 'Synchrone und asynchrone Ausführung, Event Loop, Tasks, Microtasks und Promises',
    outline: [
      t('sync-async', 'Synchrone und asynchrone Ausführung', 'interview'),
      t('event-loop', 'Event Loop', 'interview', 'vertiefung'),
      t('promises', 'Promises', 'interview', 'praxis'),
    ],
  },
  {
    id: 'async-await',
    title: 'Async/Await und API-Kommunikation',
    description: 'async und await, Fetch und HTTP und asynchrone Programmierung in der Praxis',
    outline: [
      t('async-await', 'Async und Await', 'interview', 'praxis'),
      t('fetch-http', 'Fetch und HTTP-Kommunikation', 'praxis'),
      t('async-praxis', 'Asynchrone Programmierung in der Praxis', 'praxis', 'interview'),
    ],
  },
  {
    id: 'dom-events',
    title: 'DOM und Events',
    description: 'DOM-Manipulation, Event Handling, Event Propagation und Event Delegation',
    outline: [
      t('dom-manipulation', 'DOM-Manipulation', 'praxis'),
      t('event-handling', 'Event Handling', 'praxis'),
      t('event-propagation', 'Event Propagation und Delegation', 'interview', 'praxis'),
    ],
  },
  {
    id: 'browser-apis',
    title: 'Browser APIs und Speicherung',
    description: 'Browser Storage, wichtige Browser APIs und Web Workers',
    outline: [
      t('browser-storage', 'Browser Storage', 'praxis', 'interview'),
      t('browser-apis', 'Browser APIs', 'praxis'),
      t('web-workers', 'Web Workers und Hintergrundverarbeitung', 'vertiefung'),
    ],
  },
  {
    id: 'module-fehler',
    title: 'Module und Fehlerbehandlung',
    description: 'ES Modules, Error Handling und Debugging mit den DevTools',
    outline: [
      t('module', 'JavaScript-Module', 'praxis', 'interview'),
      t('error-handling', 'Error Handling', 'praxis'),
      t('debugging', 'Debugging', 'praxis'),
    ],
  },
  {
    id: 'fortgeschritten',
    title: 'Fortgeschrittene JavaScript-Konzepte',
    description: 'Iterators und Generators, Proxy und Reflect und Design Patterns',
    outline: [
      t('iterators-generators', 'Iterators und Generators', 'vertiefung', 'interview'),
      t('proxy-reflect', 'Proxy, Reflect und Metaprogramming', 'vertiefung'),
      t('design-patterns', 'Design Patterns in JavaScript', 'praxis', 'interview'),
    ],
  },
  {
    id: 'best-practices',
    title: 'Best Practices und Interviewvorbereitung',
    description: 'Clean Code, typische Fehler und Interviewvorbereitung mit Coding Challenges',
    outline: [
      t('clean-code', 'Clean Code und Best Practices', 'praxis'),
      t('typische-fehler', 'Typische JavaScript-Fehler', 'interview', 'praxis'),
      t('interviewvorbereitung', 'Interviewvorbereitung und Coding Challenges', 'interview'),
    ],
  },
];
