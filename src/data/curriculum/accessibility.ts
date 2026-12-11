import type { TopicGroup } from '../types';

// Kursplan Accessibility. Reihenfolge = Lernreihenfolge. Eine Lektion gilt erst als verfügbar,
// wenn src/content/lessons/accessibility/<slug>.mdx existiert. Status: npm run status -- accessibility
//
// Inhalte sind frameworkunabhängig (HTML, CSS, JavaScript). Angular und React kommen in eigene Themen.
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - HTML: semantik, seitenstruktur, links-buttons, labels-gruppen, validierung, auswahlfelder,
//   dialog, details-summary (geplant), native-statt-js
// - CSS: fokus-stile und Media Queries (prefers-*) in den CSS-Lektionen
// - Performance: gefuehlte-performance (Skeletons), grosse-datenmengen (Virtualisierung technisch)
export const accessibilityGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen und Standards',
    description: 'Wer betroffen ist, was WCAG verlangt und wie du Erfolgskriterien liest',
    outline: [
      { slug: 'grundlagen', title: 'Grundlagen der Barrierefreiheit', priority: ['interview'] },
      { slug: 'wcag-verstehen', title: 'WCAG-Erfolgskriterien lesen und anwenden', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'semantik',
    title: 'Semantik und assistive Technologien',
    description: 'Accessibility Tree, Screenreader, ARIA und was verstecken wirklich bedeutet',
    outline: [
      { slug: 'semantic-html', title: 'Semantisches HTML', priority: ['interview', 'praxis'] },
      { slug: 'screenreader-accessibility-tree', title: 'Screenreader und der Accessibility Tree', priority: ['interview'] },
      { slug: 'aria', title: 'ARIA richtig einsetzen', priority: ['interview', 'praxis'] },
      { slug: 'verstecken', title: 'hidden, inert, aria-hidden und visuell versteckt', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'tastatur',
    title: 'Tastatur und Fokus',
    description: 'Tab-Reihenfolge, Fokus-Management und Tastaturmuster komplexer Widgets',
    outline: [
      { slug: 'tastatur-fokus', title: 'Tastatur und Fokus', priority: ['interview', 'praxis'] },
      { slug: 'roving-tabindex', title: 'Roving Tabindex, aria-activedescendant und Tastenkürzel', priority: ['interview', 'vertiefung'] },
    ],
  },
  {
    id: 'wahrnehmung',
    title: 'Wahrnehmung und Darstellung',
    description: 'Kontrast, Bilder, Zoom, Bewegung und Medien',
    outline: [
      { slug: 'farbe-kontrast', title: 'Farbe und Kontrast', priority: ['interview', 'praxis'] },
      { slug: 'bilder-alt-texte', title: 'Bilder, Icons und Alt-Texte', priority: ['praxis'] },
      { slug: 'zoom-reflow', title: 'Zoom, Reflow, Textabstände und Typografie', priority: ['praxis'] },
      { slug: 'bewegung', title: 'Bewegung und Animation', priority: ['praxis'] },
      { slug: 'audio-video', title: 'Audio und Video: Untertitel, Transkripte, Audiodeskription', priority: ['praxis'] },
    ],
  },
  {
    id: 'formulare',
    title: 'Formulare und Eingaben',
    description: 'Labels, Fehler, mehrstufige Formulare und barrierefreie Anmeldung',
    outline: [
      { slug: 'formulare', title: 'Barrierefreie Formulare', priority: ['interview', 'praxis'] },
      { slug: 'formulare-vertiefung', title: 'Fehlermeldungen, mehrstufige Formulare und Anmeldung', priority: ['praxis', 'vertiefung'] },
    ],
  },
  {
    id: 'dynamik',
    title: 'Dynamische Inhalte und Navigation',
    description: 'Live-Regionen, Seitenwechsel, Navigation und lange Listen',
    outline: [
      { slug: 'live-regionen', title: 'Dynamische Inhalte und Live-Regionen', priority: ['interview', 'praxis'] },
      { slug: 'navigation-seitentitel', title: 'Navigation, Seitentitel und Single-Page-Apps', priority: ['interview', 'praxis'] },
      { slug: 'lange-listen', title: 'Suchergebnisse, Infinite Scrolling und virtuelle Listen', priority: ['praxis', 'vertiefung'] },
    ],
  },
  {
    id: 'komponenten',
    title: 'Barrierefreie UI-Komponenten',
    description: 'Semantik, Tastatur, Fokus und Screenreader-Ausgabe nach den ARIA Authoring Practices',
    outline: [
      { slug: 'native-oder-eigen', title: 'Native Elemente oder eigene Komponente? Buttons, Checkboxen und Switches', priority: ['interview', 'praxis'] },
      { slug: 'dialoge-popover', title: 'Dialoge, Popover und Tooltips', priority: ['interview', 'praxis'] },
      { slug: 'tabs-carousel', title: 'Tabs und Carousels', priority: ['praxis'] },
      { slug: 'menues', title: 'Navigationsmenüs und Menu Buttons', priority: ['interview', 'praxis'] },
      { slug: 'combobox-listbox', title: 'Select, Listbox und Combobox', priority: ['interview', 'vertiefung'] },
      { slug: 'tabellen-grids', title: 'Tabellen und Data Grids', priority: ['praxis', 'vertiefung'] },
      { slug: 'slider-datum', title: 'Slider, Fortschritt und Datumsauswahl', priority: ['praxis'] },
      { slug: 'tree-drag-drop', title: 'Tree View, Drag-and-drop und Alternativen', priority: ['vertiefung'] },
    ],
  },
  {
    id: 'mobil',
    title: 'Mobile Accessibility',
    description: 'Touch, Gesten, Ausrichtung und mobile Screenreader',
    outline: [
      { slug: 'touch-gesten', title: 'Touch, Gesten und Zielgrößen', priority: ['interview', 'praxis'] },
      { slug: 'mobile-screenreader', title: 'VoiceOver, TalkBack und externe Tastaturen', priority: ['praxis'] },
    ],
  },
  {
    id: 'kognitiv',
    title: 'Kognitive Barrierefreiheit',
    description: 'Verständlich, vorhersehbar und fehlertolerant',
    outline: [
      { slug: 'kognitive-barrierefreiheit', title: 'Verständlich, vorhersehbar und fehlertolerant', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'testen',
    title: 'Testen und Debugging',
    description: 'Automatisch und von Hand prüfen, debuggen, Audits und CI',
    outline: [
      { slug: 'testen', title: 'Barrierefreiheit testen', priority: ['interview', 'praxis'] },
      { slug: 'debugging-audits', title: 'DevTools, Audits und Tests in CI', priority: ['praxis'] },
    ],
  },
  {
    id: 'recht',
    title: 'Recht und Standards',
    description: 'Gesetze, Normen, ARIA-Standards und Barrierefreiheit im Entwicklungsprozess',
    outline: [
      { slug: 'recht-bewerbung', title: 'Recht und Bewerbung', priority: ['interview'] },
      { slug: 'standards-prozess', title: 'WAI-ARIA, APG und Barrierefreiheit im Entwicklungsprozess', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'praxis',
    title: 'Best Practices und Interview',
    description: 'Gute Muster, typische Fehler, Interviewfragen und ein Praxis-Audit',
    outline: [
      { slug: 'best-practices', title: 'Best Practices für Barrierefreiheit', priority: ['praxis', 'interview'] },
      { slug: 'a11y-antipatterns', title: 'Antipatterns, Overlays und Mythen', priority: ['interview'] },
      { slug: 'a11y-interviewfragen', title: 'Typische Accessibility-Interviewfragen', priority: ['interview'] },
      { slug: 'praxis-audit', title: 'Praxis-Audit: eine fehlerhafte Seite prüfen', priority: ['praxis', 'interview'] },
      { slug: 'a11y-abschlusstest', title: 'Abschließender Wissenstest', priority: ['interview'] },
    ],
  },
];
