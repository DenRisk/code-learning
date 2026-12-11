import type { TopicGroup } from '../types';

// Kursplan HTML. Reihenfolge = Lernreihenfolge. Eine Lektion gilt erst als verfügbar,
// wenn src/content/lessons/html/<slug>.mdx existiert. Status: npm run status
export const htmlGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen und Dokumentstruktur',
    description: 'Was der Browser aus HTML macht und wie ein Dokument aufgebaut ist',
    outline: [
      { slug: 'html-im-browser', title: 'HTML und seine Rolle im Browser', priority: ['praxis'] },
      { slug: 'dokumentaufbau', title: 'Aufbau eines Dokuments, DOCTYPE und Rendering-Modi', priority: ['interview'] },
      { slug: 'elemente-attribute', title: 'Elemente, Attribute, globale und data-Attribute', priority: ['interview', 'praxis'] },
      { slug: 'content-modelle', title: 'Verschachtelung und Content-Modelle', priority: ['interview', 'vertiefung'] },
      { slug: 'entities', title: 'Entities und Sonderzeichen', priority: ['praxis'] },
    ],
  },
  {
    id: 'semantik',
    title: 'Semantisches HTML',
    description: 'Bedeutung statt Optik: Struktur, Text, Listen, Links und Buttons',
    outline: [
      { slug: 'semantik', title: 'Was Semantik bedeutet: div-Struktur gegen semantisches HTML', priority: ['interview'] },
      { slug: 'seitenstruktur', title: 'header, nav, main, section, article, aside und footer', priority: ['interview', 'praxis'] },
      { slug: 'ueberschriften', title: 'Überschriftenhierarchie', priority: ['praxis'] },
      { slug: 'textauszeichnung', title: 'Textauszeichnung: strong, em, b, i, mark und mehr', priority: ['interview'] },
      { slug: 'listen', title: 'Listen und ihre Typen', priority: ['praxis'] },
      { slug: 'links-buttons', title: 'Links und Buttons', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'formulare',
    title: 'Formulare',
    description: 'Vom form-Element bis FormData: was der Browser schon kann',
    outline: [
      { slug: 'formular-grundlagen', title: 'Aufbau und Übermittlung: form, GET und POST', priority: ['interview'] },
      { slug: 'input-typen', title: 'Input-Typen, autocomplete und inputmode', priority: ['praxis'] },
      { slug: 'labels-gruppen', title: 'Labels, fieldset und legend', priority: ['praxis'] },
      { slug: 'auswahlfelder', title: 'Checkboxen, Radio Buttons und select', priority: ['praxis'] },
      { slug: 'validierung', title: 'Native Validierung, required, disabled und readonly', priority: ['interview', 'praxis'] },
      { slug: 'formdata-buttons', title: 'FormData und Button-Typen', priority: ['interview', 'praxis'] },
    ],
  },
  {
    id: 'medien',
    title: 'Bilder und Medien',
    description: 'Bilder, responsive Quellen, Video, Audio, iframes und SVG',
    outline: [
      { slug: 'bilder', title: 'Bilder, ihre Attribute und Lazy Loading', priority: ['praxis'] },
      { slug: 'responsive-bilder', title: 'Responsive Bilder mit srcset und sizes', priority: ['interview', 'praxis'] },
      { slug: 'picture-formate', title: 'picture, Art Direction und Bildformate', priority: ['praxis'] },
      { slug: 'audio-video', title: 'Audio und Video', priority: ['praxis'] },
      { slug: 'iframes', title: 'iframes und ihre Sicherheitsattribute', priority: ['interview', 'vertiefung'] },
      { slug: 'svg', title: 'SVG oder Rastergrafik?', priority: ['praxis'] },
    ],
  },
  {
    id: 'native-elemente',
    title: 'Native interaktive Elemente',
    description: 'Was der Browser ohne eigenes JavaScript mitbringt',
    outline: [
      { slug: 'details-summary', title: 'details und summary', priority: ['praxis'] },
      { slug: 'dialog', title: 'dialog und modale Dialoge', priority: ['interview', 'praxis'] },
      { slug: 'popover', title: 'Popover API', priority: ['vertiefung'] },
      { slug: 'progress-meter', title: 'progress und meter', priority: ['praxis'] },
      { slug: 'template-slot', title: 'template und slot', priority: ['vertiefung'] },
      { slug: 'contenteditable', title: 'contenteditable und seine Tücken', priority: ['vertiefung'] },
    ],
  },
  {
    id: 'browser',
    title: 'HTML und der Browser',
    description: 'Parsing, DOM, Skripte und das Laden von Ressourcen',
    outline: [
      { slug: 'parsing-dom', title: 'Parsing, DOM und die Fehlerkorrektur des Browsers', priority: ['interview'] },
      { slug: 'lade-events', title: 'DOMContentLoaded und load', priority: ['interview'] },
      { slug: 'script-laden', title: 'script, async, defer und Module', priority: ['interview'] },
      { slug: 'ressourcen-laden', title: 'Ressourcen, Prioritäten und der Critical Rendering Path', priority: ['interview', 'vertiefung'] },
    ],
  },
  {
    id: 'metadaten',
    title: 'Metadaten, SEO und Performance',
    description: 'Was im head steht und wie Ressourcen-Hinweise wirken',
    outline: [
      { slug: 'title-meta-viewport', title: 'title, Meta Description und Viewport', priority: ['praxis'] },
      { slug: 'canonical-open-graph', title: 'Canonical URLs und Open Graph', priority: ['praxis'] },
      { slug: 'strukturierte-daten', title: 'Strukturierte Daten', priority: ['vertiefung'] },
      { slug: 'resource-hints', title: 'preload, prefetch, preconnect und fetchpriority', priority: ['interview', 'vertiefung'] },
    ],
  },
  {
    id: 'praxis-interview',
    title: 'Best Practices und Interviewwissen',
    description: 'Wartbares HTML, Frameworks und Vorbereitung aufs Gespräch',
    outline: [
      { slug: 'valides-html', title: 'Valides HTML und häufige Antipatterns', priority: ['praxis'] },
      { slug: 'native-statt-js', title: 'Native Elemente statt eigener JavaScript-Lösungen', priority: ['interview'] },
      { slug: 'html-in-frameworks', title: 'HTML in Angular und React', priority: ['interview', 'praxis'] },
      { slug: 'html-best-practices', title: 'Best Practices für HTML', priority: ['praxis', 'interview'] },
      { slug: 'html-interviewfragen', title: 'Typische Interviewfragen und Aufgaben', priority: ['interview'] },
      { slug: 'html-abschlusstest', title: 'Abschließender Wissenstest', priority: ['interview'] },
    ],
  },
];
