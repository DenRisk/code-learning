import type { TopicGroup } from '../types';

// Kursplan Testing (Stand: Vitest 5.1, Playwright 1.66, Dezember 2026). Reihenfolge = Lernreihenfolge.
// Eine Lektion gilt erst als verfügbar, wenn src/content/lessons/testing/<slug>.mdx existiert.
// Status: npm run status -- testing
// Inhalte je Lektion und Regeln: docs/TESTING.md
//
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - React: react-testen. Angular: testing-grundlagen, komponenten-tests, async-tests, http-router-tests, e2e-tests
// - Accessibility: testen, debugging-audits
const t = (slug: string, title: string, ...priority: ('interview' | 'praxis' | 'vertiefung')[]) => ({ slug, title, priority });

export const testingGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen des Testens',
    description: 'Warum Tests sich lohnen, welche Arten es gibt und wie ein guter Test aussieht',
    outline: [
      t('warum-testen', 'Warum testen?', 'interview'),
      t('testarten', 'Testarten und Testpyramide', 'interview', 'praxis'),
      t('erster-test', 'Der erste Test mit Vitest', 'interview', 'praxis'),
      t('matcher', 'Erwartungen und Matcher', 'interview', 'praxis'),
      t('gute-tests', 'Was einen guten Test ausmacht', 'interview', 'praxis'),
    ],
  },
  {
    id: 'unit',
    title: 'Unit-Tests',
    description: 'Testfälle finden, Daten vorbereiten, mit Zeit und asynchronem Code umgehen',
    outline: [
      t('testfaelle', 'Die richtigen Testfälle finden', 'interview', 'praxis'),
      t('setup-testdaten', 'Aufräumen und Testdaten', 'interview', 'praxis'),
      t('async-testen', 'Asynchronen Code testen', 'interview', 'praxis'),
      t('zeit-zufall', 'Zeit und Zufall kontrollieren', 'interview', 'praxis'),
      t('tdd', 'Testgetrieben entwickeln', 'interview'),
    ],
  },
  {
    id: 'doubles',
    title: 'Abhängigkeiten ersetzen',
    description: 'Stubs, Mocks und Fakes gezielt einsetzen und Code so schneiden, dass man wenige braucht',
    outline: [
      t('test-doubles', 'Stub, Spy, Mock und Fake', 'interview'),
      t('mocks-vitest', 'Mocks mit Vitest', 'interview', 'praxis'),
      t('testbarer-code', 'Testbaren Code schreiben', 'interview', 'praxis'),
      t('requests-msw', 'Requests ersetzen mit MSW', 'interview', 'praxis'),
    ],
  },
  {
    id: 'oberflaeche',
    title: 'Oberfläche testen',
    description: 'Den DOM wie ein Nutzer bedienen, im Testlauf und im echten Browser',
    outline: [
      t('dom-testen', 'Den DOM testen', 'interview', 'praxis'),
      t('elemente-bedienen', 'Elemente finden und bedienen', 'interview', 'praxis'),
      t('browser-mode', 'Tests im echten Browser', 'praxis', 'vertiefung'),
      t('snapshots', 'Snapshots und Bildvergleiche', 'interview', 'praxis'),
      t('a11y-automatisch', 'Barrierefreiheit automatisch prüfen', 'praxis'),
    ],
  },
  {
    id: 'integration',
    title: 'Zusammenspiel testen',
    description: 'API, Datenbank und die Absprache zwischen Frontend und Backend',
    outline: [
      t('integrationstests', 'Integrationstests für APIs', 'interview', 'praxis'),
      t('contract-tests', 'Verträge zwischen Frontend und Backend', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'e2e',
    title: 'End-to-End mit Playwright',
    description: 'Ganze Wege im Browser testen, stabil und ohne Raten beim Warten',
    outline: [
      t('playwright-start', 'Der erste End-to-End-Test', 'interview', 'praxis'),
      t('locators-warten', 'Locators und automatisches Warten', 'interview', 'praxis'),
      t('e2e-struktur', 'Login, Testdaten und Struktur', 'interview', 'praxis'),
      t('flaky-tests', 'Flaky Tests finden und beheben', 'interview', 'praxis'),
    ],
  },
  {
    id: 'alltag',
    title: 'Tests im Alltag',
    description: 'Coverage, CI, alter Code und eine Strategie für das ganze Projekt',
    outline: [
      t('coverage', 'Coverage richtig lesen', 'interview', 'praxis'),
      t('mutation-property', 'Tests testen: Mutation und Property-based Testing', 'vertiefung'),
      t('tests-in-ci', 'Tests in der CI', 'interview', 'praxis'),
      t('legacy-code', 'Alten Code absichern', 'interview', 'praxis'),
      t('teststrategie', 'Teststrategie für ein Projekt', 'interview', 'praxis'),
    ],
  },
  {
    id: 'interview',
    title: 'Interview',
    description: 'Typische Fragen und Aufgaben, dazu der Abschlusstest',
    outline: [
      t('interviewvorbereitung', 'Interviewvorbereitung', 'interview'),
      t('abschlusstest', 'Abschlusstest', 'interview'),
    ],
  },
];
