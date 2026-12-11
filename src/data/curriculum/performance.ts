import type { TopicGroup } from '../types';

// Kursplan Performance. Reihenfolge = Lernreihenfolge. Eine Lektion gilt erst als verfügbar,
// wenn src/content/lessons/performance/<slug>.mdx existiert. Status: npm run status -- performance
//
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - HTML: script-laden, lade-events, ressourcen-laden (Critical Rendering Path), resource-hints,
//   responsive-bilder, picture-formate
// - CSS: render-tree, rendering-pipeline, layout-thrashing, performante-animationen, webfonts,
//   containment (content-visibility), critical-css-devtools
// - Event Loop, Tasks und Microtasks, Closures, Big-O: gehören ins Thema JavaScript.
export const performanceGroups: TopicGroup[] = [
  {
    id: 'messen',
    title: 'Grundlagen und Messen',
    description: 'Was schnell bedeutet und wie du es misst, bevor du optimierst',
    outline: [
      { slug: 'performance-arten', title: 'Laden, Laufzeit, Rendering und gefühlte Geschwindigkeit', priority: ['interview'] },
      { slug: 'core-web-vitals', title: 'Core Web Vitals: LCP, INP und CLS', priority: ['interview', 'praxis'] },
      { slug: 'metriken-lab-feld', title: 'FCP, TTFB, TBT und Labor- gegen Felddaten', priority: ['interview'] },
      { slug: 'devtools-performance', title: 'Das Performance-Panel lesen: Flame Charts und Long Tasks', priority: ['praxis'] },
      { slug: 'lighthouse-crux', title: 'Lighthouse, PageSpeed Insights, CrUX und WebPageTest', priority: ['praxis'] },
      { slug: 'performance-apis', title: 'PerformanceObserver, Timing-APIs und Real User Monitoring', priority: ['praxis', 'vertiefung'] },
    ],
  },
  {
    id: 'netzwerk',
    title: 'Netzwerk und Caching',
    description: 'Weniger Wege, weniger Bytes und nichts zweimal laden',
    outline: [
      { slug: 'request-weg', title: 'Vom Request zur Antwort: DNS, TLS, HTTP/2, HTTP/3 und CDN', priority: ['interview'] },
      { slug: 'waterfalls-prioritaeten', title: 'Request-Waterfalls und Ressourcenpriorität', priority: ['interview', 'praxis'] },
      { slug: 'http-caching', title: 'HTTP-Caching: Cache-Control, ETag und 304', priority: ['interview', 'praxis'] },
      { slug: 'cache-busting', title: 'Cache Busting, Content Hashing und CDN-Caching', priority: ['praxis'] },
      { slug: 'service-worker-cache', title: 'Service Worker, Cache API und Caching-Strategien', priority: ['vertiefung'] },
    ],
  },
  {
    id: 'medien',
    title: 'Bilder und Schriften',
    description: 'Die größten Dateien einer Seite und die häufigsten Layout-Sprünge',
    outline: [
      { slug: 'bildformate', title: 'Bildformate, Kompression und Image CDNs', priority: ['praxis'] },
      { slug: 'lcp-bild-layout-shifts', title: 'Das LCP-Bild, Lazy Loading und Layout Shifts', priority: ['interview', 'praxis'] },
      { slug: 'schrift-performance', title: 'Schriften schnell laden: WOFF2, Subsetting und size-adjust', priority: ['praxis', 'vertiefung'] },
    ],
  },
  {
    id: 'javascript',
    title: 'JavaScript zur Laufzeit',
    description: 'Den Hauptthread frei halten, damit Klicks sofort wirken',
    outline: [
      { slug: 'hauptthread-long-tasks', title: 'Hauptthread, Long Tasks und die Kosten von JavaScript', priority: ['interview'] },
      { slug: 'inp-verbessern', title: 'INP verbessern: Yielding, scheduler.yield und Web Worker', priority: ['interview', 'praxis'] },
      { slug: 'events-effizient', title: 'Debounce, Throttle, passive Listener und requestAnimationFrame', priority: ['interview', 'praxis'] },
      { slug: 'speicher-memory-leaks', title: 'Speicher, Garbage Collection und Memory Leaks', priority: ['interview', 'vertiefung'] },
      { slug: 'third-party-skripte', title: 'Skripte von Drittanbietern', priority: ['praxis'] },
    ],
  },
  {
    id: 'bundle',
    title: 'Bundle und Build',
    description: 'Nur das JavaScript ausliefern, das die Seite wirklich braucht',
    outline: [
      { slug: 'bundle-groesse', title: 'Bundle-Größe: Tree Shaking, Side Effects und Analyse', priority: ['interview', 'praxis'] },
      { slug: 'code-splitting', title: 'Code Splitting, dynamische Imports und Lazy Loading', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'rendering-strategien',
    title: 'Rendering-Strategien',
    description: 'Wo und wann HTML entsteht und wie schnell die nächste Seite da ist',
    outline: [
      { slug: 'csr-ssr-ssg', title: 'CSR, SSR, SSG und ISR', priority: ['interview'] },
      { slug: 'hydration-streaming', title: 'Hydration, Streaming und Server Components', priority: ['interview', 'vertiefung'] },
      { slug: 'navigation-bfcache', title: 'Back/Forward Cache und Speculation Rules', priority: ['praxis', 'vertiefung'] },
    ],
  },
  {
    id: 'daten',
    title: 'Daten und gefühlte Performance',
    description: 'Requests klug planen, große Listen zeigen und Wartezeit überbrücken',
    outline: [
      { slug: 'requests-planen', title: 'Parallele Requests, Deduplizierung, Abbrechen und Prefetching', priority: ['interview', 'praxis'] },
      { slug: 'grosse-datenmengen', title: 'Pagination, Infinite Scrolling und Virtualisierung', priority: ['interview', 'praxis'] },
      { slug: 'gefuehlte-performance', title: 'Skeleton Screens, Optimistic UI und Fortschritt zeigen', priority: ['praxis'] },
    ],
  },
  {
    id: 'praxis',
    title: 'Praxis und Interview',
    description: 'Fehler vermeiden, echte Seiten prüfen und dein Wissen testen',
    outline: [
      { slug: 'performance-antipatterns', title: 'Antipatterns und Mythen', priority: ['interview'] },
      { slug: 'performance-audit', title: 'Eine Seite prüfen und verbessern, auch auf schwachen Geräten', priority: ['praxis'] },
      { slug: 'performance-best-practices', title: 'Best Practices für schnelle Seiten', priority: ['praxis', 'interview'] },
      { slug: 'performance-interviewfragen', title: 'Typische Performance-Interviewfragen', priority: ['interview'] },
      { slug: 'performance-abschlusstest', title: 'Abschließender Wissenstest', priority: ['interview'] },
    ],
  },
];
