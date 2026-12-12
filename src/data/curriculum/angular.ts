import type { TopicGroup } from '../types';

// Kursplan Angular (Stand: Angular 22, Dezember 2026). Reihenfolge = Lernreihenfolge.
// Eine Lektion gilt erst als verfügbar, wenn src/content/lessons/angular/<slug>.mdx existiert.
// Status: npm run status -- angular
//
// Schon an anderer Stelle behandelt und von hier aus zu verlinken, nicht zu wiederholen:
// - CSS: scoping-ansaetze (View Encapsulation im Detail), custom-properties, view-transitions
// - HTML: html-in-frameworks, dialog, validierung, formular-grundlagen
// - Performance: code-splitting (loadComponent/@defer-Grundlagen), hydration-streaming, csr-ssr-ssg,
//   requests-planen (httpResource), speicher-memory-leaks, grosse-datenmengen, service-worker-cache
// - Accessibility: alle Muster (APG), live-regionen, navigation-seitentitel
const t = (slug: string, title: string, ...priority: ('interview' | 'praxis' | 'vertiefung')[]) => ({ slug, title, priority });

export const angularGroups: TopicGroup[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen und Architektur',
    description: 'CLI, Workspace, Bootstrap, Standalone und klassische NgModules',
    outline: [
      t('angular-ueberblick', 'Angular, CLI und Workspace', 'praxis'),
      t('bootstrap-standalone', 'Bootstrap, ApplicationConfig und Standalone Components', 'interview', 'praxis'),
      t('ngmodules', 'NgModules, Feature-, Core- und Shared-Module', 'interview'),
      t('compiler-build', 'Decorators, Compiler, AOT und JIT', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'templates',
    title: 'Components und Templates',
    description: 'Aufbau, Bindings, Host, Content Projection und dynamische Komponenten',
    outline: [
      t('komponenten-aufbau', 'Aufbau einer Komponente: Metadata, Selector und Templates', 'praxis'),
      t('template-bindings', 'Bindings: Interpolation, Property, Attribute, Event und Two-Way', 'interview', 'praxis'),
      t('host-bindings', 'Host Bindings, Host Listener und host-Metadata', 'praxis'),
      t('content-projection', 'Content Projection, ng-template und ng-container', 'interview', 'praxis'),
      t('dynamische-komponenten', 'Dynamische Komponenten und Template Outlets', 'vertiefung'),
    ],
  },
  {
    id: 'control-flow',
    title: 'Control Flow und Directives',
    description: '@if, @for, @switch, klassische Strukturdirektiven und eigene Directives',
    outline: [
      t('control-flow', 'Built-in Control Flow: @if, @for und @switch', 'interview', 'praxis'),
      t('directives', 'Eigene Directives, TemplateRef und Host Directives', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'kommunikation',
    title: 'Kommunikation zwischen Komponenten',
    description: 'Inputs, Outputs, Model, Queries und Kommunikation über Services',
    outline: [
      t('inputs-outputs', 'Inputs und Outputs: input(), output() und model()', 'interview', 'praxis'),
      t('queries', 'ViewChild, ContentChild und Signal Queries', 'interview'),
      t('kommunikation-strategien', 'Kommunikation über Services, Signals und Observables', 'interview', 'praxis'),
    ],
  },
  {
    id: 'lifecycle',
    title: 'Component Lifecycle',
    description: 'Hooks, Reihenfolge, Render-Hooks und Aufräumen',
    outline: [
      t('lifecycle-hooks', 'Lifecycle Hooks und ihre Reihenfolge', 'interview'),
      t('render-hooks-cleanup', 'afterNextRender, afterEveryRender, DestroyRef und Cleanup', 'praxis'),
    ],
  },
  {
    id: 'di',
    title: 'Dependency Injection',
    description: 'Services, Provider, Injector-Hierarchie und typische DI-Fehler',
    outline: [
      t('di-grundlagen', 'Dependency Injection: Services, inject() und Injection Context', 'interview', 'praxis'),
      t('provider-arten', 'Provider: useClass, useValue, useFactory, useExisting und InjectionToken', 'interview'),
      t('injector-hierarchie', 'Injector-Hierarchie, Scopes und DI-Fehler', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'signals',
    title: 'Angular Signals',
    description: 'signal, computed, effect, linkedSignal, resource und Signals im Einsatz',
    outline: [
      t('signals-grundlagen', 'Signals: signal(), computed() und Abhängigkeiten', 'interview', 'praxis'),
      t('effects-linked-signal', 'effect(), linkedSignal() und wann was', 'interview', 'praxis'),
      t('resource', 'Asynchrone Daten: resource(), rxResource() und httpResource()', 'praxis'),
      t('signals-und-rxjs', 'Signals im Einsatz: State, RxJS-Interop und Antipatterns', 'interview', 'praxis'),
    ],
  },
  {
    id: 'rxjs',
    title: 'RxJS und reaktive Programmierung',
    description: 'Observables, Subjects, Operatoren mit Marble-Diagrammen und Aufräumen',
    outline: [
      t('rxjs-grundlagen', 'Observables, Observer und Subscription', 'interview'),
      t('subjects', 'Subject, BehaviorSubject, ReplaySubject und Multicasting', 'interview'),
      t('rxjs-operatoren', 'Operatoren und Marble-Diagramme', 'praxis'),
      t('higher-order-mapping', 'switchMap, mergeMap, concatMap und exhaustMap', 'interview', 'praxis'),
      t('rxjs-kombinieren', 'combineLatest, forkJoin, zip, merge und withLatestFrom', 'interview'),
      t('rxjs-fehler-cleanup', 'Fehlerbehandlung, Subscription-Management und Race Conditions', 'interview', 'praxis'),
    ],
  },
  {
    id: 'change-detection',
    title: 'Change Detection und Rendering',
    description: 'OnPush, Zoneless, ChangeDetectorRef und was Angular intern tut',
    outline: [
      t('change-detection', 'Change Detection verstehen: Eager, OnPush und Auslöser', 'interview'),
      t('zone-zoneless', 'Zone.js, NgZone und Zoneless', 'interview', 'vertiefung'),
      t('cdref-fehler', 'ChangeDetectorRef, ExpressionChanged-Fehler und Ivy intern', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'routing',
    title: 'Routing und Navigation',
    description: 'Router, Parameter, Guards, Resolver und der Navigationsablauf',
    outline: [
      t('router-grundlagen', 'Router: Routen, Outlets, Links und Navigation', 'praxis'),
      t('route-daten', 'Parameter, Query-Parameter, Route Data und Input Binding', 'praxis'),
      t('guards-resolver', 'Guards, Resolver, UrlTree und Lazy Loading', 'interview', 'praxis'),
      t('navigation-ablauf', 'Router Events, Navigationsfehler, Scrollen und History', 'vertiefung'),
    ],
  },
  {
    id: 'forms',
    title: 'Angular Forms',
    description: 'Template-driven, Reactive und Signal Forms, Validierung und eigene Controls',
    outline: [
      t('template-driven-forms', 'Template-driven Forms: ngModel und NgForm', 'praxis'),
      t('reactive-forms', 'Reactive Forms: FormControl, FormGroup, FormArray und Typen', 'interview', 'praxis'),
      t('forms-validierung', 'Validatoren: eigene, asynchrone und feldübergreifende', 'interview', 'praxis'),
      t('control-value-accessor', 'Dynamische Formulare und ControlValueAccessor', 'interview', 'vertiefung'),
      t('signal-forms', 'Signal Forms und die richtige Formular-Strategie', 'praxis'),
    ],
  },
  {
    id: 'http',
    title: 'HTTP und API-Kommunikation',
    description: 'HttpClient, Interceptors und saubere API-Schichten',
    outline: [
      t('httpclient', 'HttpClient: Requests, Header, Params und Fehler', 'praxis'),
      t('interceptors', 'Interceptors und HttpContext', 'interview', 'praxis'),
      t('api-schicht', 'API-Services, DTOs und Request-Muster', 'praxis'),
    ],
  },
  {
    id: 'state',
    title: 'State Management',
    description: 'Arten von State, Services mit Signals, NgRx Store und SignalStore',
    outline: [
      t('state-grundlagen', 'Application State: Arten, Datenfluss und Services', 'interview'),
      t('ngrx-store', 'NgRx Store: Actions, Reducer, Selectors und Effects', 'interview'),
      t('signal-store', 'NgRx SignalStore', 'praxis'),
      t('state-strategie', 'State-Strategie: asynchron, optimistisch und ohne Overengineering', 'interview', 'praxis'),
    ],
  },
  {
    id: 'performance',
    title: 'Angular Performance',
    description: 'Angular-spezifische Optimierung: Updates, @defer, Bundles und Profiling',
    outline: [
      t('angular-performance', 'Gezielte Updates: OnPush, Signals, track und Pipes', 'interview', 'praxis'),
      t('defer-views', 'Deferrable Views: @defer und seine Trigger', 'interview', 'praxis'),
      t('bundle-listen', 'Bundles, Budgets, Bilder und große Listen', 'praxis'),
      t('profiling', 'Profiling mit Angular DevTools und Performance-Antipatterns', 'praxis'),
    ],
  },
  {
    id: 'ssr',
    title: 'SSR und Hydration',
    description: 'Render Modes, Hydration und SSR-taugliche Services',
    outline: [
      t('ssr-grundlagen', 'Angular SSR, Prerendering und Render Modes', 'interview', 'praxis'),
      t('hydration', 'Hydration, Incremental Hydration und Event Replay', 'interview'),
      t('ssr-praxis', 'SSR-taugliche Services: Plattform, TransferState und typische Fehler', 'praxis'),
    ],
  },
  {
    id: 'cdk',
    title: 'Angular CDK und UI-Entwicklung',
    description: 'Overlay, A11y-Werkzeuge, Drag and Drop und eigene UI-Bibliotheken',
    outline: [
      t('cdk-overlay', 'CDK Overlay, Portal und Dialog', 'praxis'),
      t('cdk-a11y', 'CDK a11y und Angular Aria: Fokus, Ansagen und Tastatur', 'praxis'),
      t('cdk-scroll-dnd', 'Virtual Scroll, Drag and Drop und Layout', 'praxis'),
      t('ui-bibliothek', 'Eigene UI-Komponenten, Material, Theming und Harnesses', 'praxis', 'vertiefung'),
    ],
  },
  {
    id: 'security',
    title: 'Angular Security',
    description: 'XSS-Schutz, Sanitization, XSRF und Authentifizierung',
    outline: [
      t('angular-security', 'Sicherheitsmodell: XSS, Sanitization und Trusted Types', 'interview'),
      t('auth', 'Authentifizierung, Tokens, XSRF und die Grenzen von Guards', 'interview', 'praxis'),
    ],
  },
  {
    id: 'testing',
    title: 'Testing',
    description: 'Vitest, TestBed, asynchrone Tests, HTTP, Router und E2E',
    outline: [
      t('testing-grundlagen', 'Testing in Angular: Vitest, TestBed und ComponentFixture', 'interview', 'praxis'),
      t('komponenten-tests', 'Komponenten, Directives und Pipes testen', 'praxis'),
      t('async-tests', 'Asynchrone Tests, Observables und Marble Testing', 'interview', 'vertiefung'),
      t('http-router-tests', 'HTTP, Router, Forms und Mocks testen', 'praxis'),
      t('e2e-tests', 'E2E mit Playwright und Cypress, Coverage und testbare Architektur', 'praxis'),
    ],
  },
  {
    id: 'architektur',
    title: 'Architektur und Design Patterns',
    description: 'Feature-Schnitt, Schichten, Patterns, Libraries und Micro Frontends',
    outline: [
      t('architektur-grundlagen', 'Feature-Architektur, Schichten und Komponentenrollen', 'interview'),
      t('design-patterns', 'Design Patterns in Angular: Facade, Repository, Adapter und mehr', 'interview'),
      t('libraries-monorepo', 'Libraries, Monorepos, Nx und Micro Frontends', 'interview', 'vertiefung'),
    ],
  },
  {
    id: 'fehler',
    title: 'Error Handling und Debugging',
    description: 'ErrorHandler, typische NG-Fehler und systematische Fehlersuche',
    outline: [
      t('error-handling', 'ErrorHandler und Fehlerbehandlung in allen Schichten', 'praxis'),
      t('debugging', 'Debugging: Diagnostics, NG-Fehlercodes und DevTools', 'interview', 'praxis'),
    ],
  },
  {
    id: 'i18n',
    title: 'Internationalisierung',
    description: '@angular/localize, ICU, Formatierung und Sprachwechsel',
    outline: [t('i18n', 'Internationalisierung mit @angular/localize', 'praxis')],
  },
  {
    id: 'build',
    title: 'Build, Deployment und Werkzeuge',
    description: 'Build-Konfiguration, Deployment, Qualität und Migrationen',
    outline: [
      t('build-konfiguration', 'Build, Konfigurationen, Umgebungen und Qualitätswerkzeuge', 'praxis'),
      t('deployment', 'Deployment, Routing-Fallbacks, Caching und Service Worker', 'praxis'),
      t('migrationen', 'Updates und Migrationen: Standalone, Signals, Control Flow, Zoneless', 'interview', 'praxis'),
    ],
  },
  {
    id: 'praxis',
    title: 'Best Practices und Interview',
    description: 'Antipatterns, Interviewfragen, Code lesen und Architektur begründen',
    outline: [
      t('angular-best-practices', 'Best Practices und Antipatterns', 'interview', 'praxis'),
      t('angular-interviewfragen', 'Typische Angular-Interviewfragen', 'interview'),
      t('angular-vorhersagen', 'Code lesen, Ergebnisse vorhersagen und Fehler korrigieren', 'interview'),
      t('angular-szenarien', 'Architekturentscheidungen begründen und Praxisszenarien', 'interview'),
      t('angular-abschlusstest', 'Abschließender Wissenstest', 'interview'),
    ],
  },
];
