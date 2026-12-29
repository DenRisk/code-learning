import type { TopicGroup } from '../types';

// Kursplan React (Stand: React 19.3, Dezember 2026). Reihenfolge = Lernreihenfolge.
// Eine Lektion gilt erst als verfügbar, wenn src/content/lessons/react/<slug>.mdx existiert.
// Status: npm run status -- react
// Inhalte je Lektion und Regeln: docs/REACT.md
//
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - Performance: Hydration, SSR/SSG, Streaming, Code Splitting
// - JavaScript: Closures, Immutability, Promises, Event Loop
// - TypeScript: Discriminated Unions, typsicherer State, Formulardaten
// - HTML/CSS/Accessibility: Host-Element, View Transitions, Dialoge, Live-Regionen, Fokus
const t = (slug: string, title: string, ...priority: ('interview' | 'praxis' | 'vertiefung')[]) => ({ slug, title, priority });

export const reactGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'React-Grundlagen',
    description: 'Was React macht, JSX, Komponenten und Props, Bedingungen und Listen',
    outline: [
      t('was-ist-react', 'Was ist React?', 'interview'),
      t('jsx', 'JSX verstehen', 'interview', 'praxis'),
      t('komponenten-props', 'Komponenten und Props', 'interview', 'praxis'),
      t('bedingungen-listen', 'Bedingungen und Listen', 'interview', 'praxis'),
    ],
  },
  {
    id: 'state',
    title: 'Events und State',
    description: 'Auf Eingaben reagieren, State speichern, richtig ändern und gut strukturieren',
    outline: [
      t('events', 'Events in React', 'praxis'),
      t('use-state', 'useState', 'interview', 'praxis'),
      t('state-snapshot-batching', 'State als Snapshot und Batching', 'interview'),
      t('objekte-arrays-state', 'Objekte und Arrays im State', 'interview', 'praxis'),
      t('state-struktur', 'State gut strukturieren', 'interview', 'praxis'),
    ],
  },
  {
    id: 'rendering',
    title: 'Wie React rendert',
    description: 'Render und Commit, Reconciliation, Keys und reine Komponenten',
    outline: [
      t('render-commit', 'Render und Commit', 'interview'),
      t('reconciliation-key', 'Reconciliation und key', 'interview'),
      t('reine-komponenten-strictmode', 'Reine Komponenten und StrictMode', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'refs-effects',
    title: 'Refs und Effects',
    description: 'Mit dem DOM und der Welt außerhalb von React arbeiten',
    outline: [
      t('refs-dom', 'Refs und der DOM', 'interview', 'praxis'),
      t('use-effect', 'useEffect verstehen', 'interview', 'praxis'),
      t('effect-abhaengigkeiten', 'Effect-Abhängigkeiten im Griff', 'interview', 'praxis'),
      t('kein-effect', 'Wann du keinen Effect brauchst', 'interview', 'praxis'),
      t('use-layout-effect', 'useLayoutEffect und Timing', 'vertiefung'),
    ],
  },
  {
    id: 'hooks',
    title: 'Hooks und Logik teilen',
    description: 'Eigene Hooks, useReducer, Context und React mit TypeScript',
    outline: [
      t('eigene-hooks', 'Regeln der Hooks und eigene Hooks', 'interview', 'praxis'),
      t('use-reducer', 'useReducer', 'interview', 'praxis'),
      t('context', 'Context', 'interview', 'praxis'),
      t('react-typescript', 'React mit TypeScript', 'interview', 'praxis'),
    ],
  },
  {
    id: 'muster',
    title: 'Komponentenmuster',
    description: 'Komposition, Portale, Error Boundaries und Klassenkomponenten',
    outline: [
      t('komposition-muster', 'Komposition und Muster', 'interview', 'praxis'),
      t('portale-dialoge', 'Portale und Dialoge', 'praxis'),
      t('fehler-abfangen', 'Fehler abfangen', 'interview', 'praxis'),
      t('klassenkomponenten', 'Klassenkomponenten lesen', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'formulare',
    title: 'Formulare',
    description: 'Eingaben kontrollieren, Actions, optimistische Updates und Validierung',
    outline: [
      t('formulare', 'Formulare: kontrolliert und unkontrolliert', 'interview', 'praxis'),
      t('actions', 'Actions und optimistische Updates', 'interview', 'praxis'),
      t('formulare-praxis', 'Formulare in der Praxis', 'praxis'),
    ],
  },
  {
    id: 'daten',
    title: 'Daten laden',
    description: 'Laden mit Effects, Suspense und use und Server State mit TanStack Query',
    outline: [
      t('daten-laden', 'Daten laden mit Effects', 'interview', 'praxis'),
      t('suspense-use', 'Suspense und use', 'interview'),
      t('tanstack-query', 'Server State mit TanStack Query', 'interview', 'praxis'),
    ],
  },
  {
    id: 'performance',
    title: 'React-Performance',
    description: 'Memoization, React Compiler, Concurrent Rendering, Messen und animierte Übergänge',
    outline: [
      t('memo', 'memo, useMemo und useCallback', 'interview', 'praxis'),
      t('react-compiler', 'React Compiler', 'interview', 'praxis'),
      t('concurrent-rendering', 'Concurrent Rendering', 'interview', 'vertiefung'),
      t('messen-verbessern', 'Messen und verbessern', 'praxis'),
      t('view-transition-activity', 'ViewTransition und Activity', 'vertiefung'),
    ],
  },
  {
    id: 'state-routing',
    title: 'State und Routing',
    description: 'Wohin welcher State gehört, State-Bibliotheken und React Router',
    outline: [
      t('state-strategie', 'State-Strategie', 'interview', 'praxis'),
      t('zustand-redux-toolkit', 'Zustand und Redux Toolkit', 'interview', 'praxis'),
      t('react-router', 'React Router', 'praxis'),
    ],
  },
  {
    id: 'server',
    title: 'React auf dem Server',
    description: 'SSR und Hydration, Server Components, Server Functions und Next.js',
    outline: [
      t('ssr-hydration', 'SSR und Hydration', 'interview', 'praxis'),
      t('server-components', 'Server Components', 'interview'),
      t('server-functions', 'Server Functions und Sicherheit', 'interview', 'praxis'),
      t('nextjs', 'Next.js im Überblick', 'interview', 'praxis'),
    ],
  },
  {
    id: 'qualitaet',
    title: 'Qualität',
    description: 'Komponenten testen, Projekte strukturieren und stylen',
    outline: [
      t('react-testen', 'React testen', 'interview', 'praxis'),
      t('architektur-styling', 'Architektur und Styling', 'interview', 'praxis'),
    ],
  },
  {
    id: 'interview',
    title: 'Interview',
    description: 'Typische Fehler, Coding Challenges und Abschlusstest',
    outline: [
      t('typische-fehler', 'Typische Fehler und Debugging', 'interview', 'praxis'),
      t('interviewvorbereitung', 'Interviewvorbereitung und Coding Challenges', 'interview'),
      t('abschlusstest', 'Abschlusstest', 'interview'),
    ],
  },
];
