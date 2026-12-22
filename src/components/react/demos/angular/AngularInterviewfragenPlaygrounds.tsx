'use client';

import Link from 'next/link';
import { Fragment, useId, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import { angularGroups } from '@/data/curriculum/angular';
import '../../../../styles/demos/ng-angular-interviewfragen.css';

/*
 * Fragenkatalog für angular/angular-interviewfragen.
 * Keine Simulation: feste Fragen mit kurzer Musterantwort, je eine pro Seite, mit Link zur Lektion,
 * die das Thema erklärt. Jede Antwort fasst die Interviewfrage oder den Abschnitt der verlinkten
 * Lektion zusammen (Stand der Lektionen: Dezember 2026, Angular 22.3). Nichts wird gespeichert,
 * es gibt keine Punkte, keinen Timer. Besucher geben nichts ein, was ausgeführt wird.
 */

type Level = 'leicht' | 'mittel' | 'schwer';

interface Frage {
  /** Gruppe aus src/data/curriculum/angular.ts */
  g: string;
  level: Level;
  q: string;
  a: string;
  /** Slug der Lektion, optional mit #Anker */
  lesson: string;
}

/** Kurze Namen der Kursgruppen für Auswahl und Kopfzeile */
const GROUP_LABEL: Record<string, string> = {
  grundlagen: 'Grundlagen',
  templates: 'Templates',
  'control-flow': 'Control Flow',
  kommunikation: 'Kommunikation',
  lifecycle: 'Lifecycle',
  di: 'DI',
  signals: 'Signals',
  rxjs: 'RxJS',
  'change-detection': 'Change Detection',
  routing: 'Routing',
  forms: 'Forms',
  http: 'HTTP',
  state: 'State',
  performance: 'Performance',
  ssr: 'SSR',
  cdk: 'CDK und UI',
  security: 'Security',
  testing: 'Testing',
  architektur: 'Architektur',
  fehler: 'Fehler',
  i18n: 'i18n',
  build: 'Build',
  praxis: 'Best Practices',
};

export const FRAGEN: Frage[] = [
  // Grundlagen
  {
    g: 'grundlagen',
    level: 'leicht',
    q: 'Was passiert, wenn eine Angular-App startet?',
    a: '`main.ts` ruft `bootstrapApplication(App, appConfig)` auf. Angular baut aus `appConfig.providers` den Root Injector, wartet auf die App-Initializer, erstellt die Root-Komponente und lässt die erste Change Detection laufen.',
    lesson: 'bootstrap-standalone#was-beim-start-passiert',
  },
  {
    g: 'grundlagen',
    level: 'mittel',
    q: 'AOT oder JIT: Was ist der Unterschied?',
    a: 'AOT übersetzt Templates beim Build, JIT erst im Browser. AOT ist seit v9 Standard: kein Compiler im Bundle, Template-Fehler schon beim Build. JIT triffst du heute vor allem in Tests.',
    lesson: 'compiler-build#aot-und-jit',
  },
  // Templates
  {
    g: 'templates',
    level: 'leicht',
    q: 'Welche Bindings gibt es, und in welche Richtung fließen die Daten?',
    a: 'Ins Template: Interpolation, `[prop]`, `[attr.x]`, Klassen und Styles. Zurück in die Komponente: `(event)`. In beide Richtungen: `[(x)]`, die Kurzform für Property- plus Event-Binding.',
    lesson: 'template-bindings',
  },
  {
    g: 'templates',
    level: 'mittel',
    q: 'ng-content, ng-template, ng-container: Was ist der Unterschied?',
    a: '`<ng-content>` ist ein Platzhalter für Inhalt der Eltern und wird immer erstellt. `<ng-template>` rendert nichts, bis ein Outlet es einsetzt. `<ng-container>` gruppiert ohne eigenes Element im DOM.',
    lesson: 'content-projection',
  },
  // Control Flow
  {
    g: 'control-flow',
    level: 'leicht',
    q: 'Warum ist `track` in `@for` Pflicht?',
    a: '`track` sagt Angular, woran es einen Eintrag wiedererkennt. Nur dann behält und verschiebt es Zeilen, statt sie neu zu bauen. Fehlendes `trackBy` bei `*ngFor` war eine häufige Ursache für langsame Listen.',
    lesson: 'control-flow#for-und-track',
  },
  {
    g: 'control-flow',
    level: 'mittel',
    q: 'Welche Arten von Direktiven gibt es?',
    a: 'Komponenten sind Direktiven mit eigenem Template. Attribut-Direktiven ändern Aussehen oder Verhalten eines Elements. Strukturdirektiven sitzen auf einem `ng-template` und fügen dessen Inhalt hinzu oder entfernen ihn.',
    lesson: 'directives',
  },
  // Kommunikation
  {
    g: 'kommunikation',
    level: 'mittel',
    q: '`input()` oder `@Input()`: Was ist der Unterschied?',
    a: '`input()` ist ein nur lesbares Signal, du baust `computed()` darauf. `@Input()` ist ein Feld, das Angular überschreibt, Änderungen siehst du nur über Setter oder `ngOnChanges`. Für neuen Code empfiehlt das Team `input()`.',
    lesson: 'inputs-outputs',
  },
  {
    g: 'kommunikation',
    level: 'mittel',
    q: 'Warum `model()` statt `input()` plus `output()`?',
    a: '`model()` ist Input und Output `xChange` in einem Feld. Das Kind ändert den Wert selbst mit `set()` und meldet ihn automatisch nach oben. Mit `input()` darf es nur melden und auf den neuen Wert von oben warten.',
    lesson: 'inputs-outputs#two-way-binding-mit-model',
  },
  // Lifecycle
  {
    g: 'lifecycle',
    level: 'leicht',
    q: 'Konstruktor oder `ngOnInit`: Was gehört wohin?',
    a: 'Was keine Inputs braucht, in Konstruktor oder Feld: `inject()`, Signals, `computed()`, `effect()`. Was von Inputs abhängt, in `computed()` oder klassisch in `ngOnInit`. Im Konstruktor sind Inputs noch nicht gesetzt.',
    lesson: 'lifecycle-hooks#konstruktor-oder-ngoninit',
  },
  {
    g: 'lifecycle',
    level: 'mittel',
    q: 'Wozu `afterNextRender`, wenn es `ngAfterViewInit` gibt?',
    a: '`ngAfterViewInit` meldet nur die View einer Komponente und läuft auch beim Server-Rendering. `afterNextRender` läuft erst, wenn alle Komponenten im DOM stehen, und nur im Browser. Für DOM-Arbeit ist das der sichere Ort.',
    lesson: 'render-hooks-cleanup',
  },
  // DI
  {
    g: 'di',
    level: 'mittel',
    q: '`useClass` oder `useExisting`?',
    a: '`useClass` baut für das Token eine neue, eigene Instanz. `useExisting` ist ein Alias und liefert dieselbe Instanz wie das Ziel-Token. Mit `useClass` gibt es zwei Objekte und zwei Zustände, mit `useExisting` eins.',
    lesson: 'provider-arten#useclass-oder-useexisting',
  },
  {
    g: 'di',
    level: 'mittel',
    q: 'Warum kann ein Interface kein DI-Token sein?',
    a: 'TypeScript löscht Interfaces beim Kompilieren. Zur Laufzeit gibt es nichts, was Angular als Schlüssel nehmen könnte. Stattdessen nimmst du ein `InjectionToken<T>` oder eine abstrakte Klasse.',
    lesson: 'provider-arten#das-token-der-schlüssel',
  },
  // Signals
  {
    g: 'signals',
    level: 'leicht',
    q: 'Wofür ist `effect()` da, und wofür nicht?',
    a: 'Ein Effect bringt Signal-Werte in die Welt ohne Signals: `localStorage`, Logging, eine Chart-Bibliothek. Neuen State abzuleiten ist Aufgabe von `computed()` oder `linkedSignal()`, Laden die von `resource()`.',
    lesson: 'effects-linked-signal',
  },
  {
    g: 'signals',
    level: 'mittel',
    q: '`computed()` oder `linkedSignal()`?',
    a: 'Beide leiten einen Wert aus anderen Signals ab und rechnen beim Lesen neu. `computed()` ist nur lesbar. `linkedSignal()` darfst du mit `set()` ändern, bis sich seine Quelle ändert. Dann rechnet es neu.',
    lesson: 'effects-linked-signal',
  },
  {
    g: 'signals',
    level: 'mittel',
    q: '`resource()`, `rxResource()` oder `httpResource()`?',
    a: '`httpResource()` für einfache GET-Requests, Interceptors gelten. `rxResource()`, wenn du schon ein Observable hast oder Operatoren wie `retry()` brauchst. `resource()` für Promise-APIs wie `fetch` oder ein fremdes SDK.',
    lesson: 'resource#welcher-weg-wann',
  },
  // RxJS
  {
    g: 'rxjs',
    level: 'mittel',
    q: 'Was bedeuten cold und hot?',
    a: 'Cold: Jedes Abo startet eine eigene Ausführung, zwei Abos auf `http.get()` sind zwei Requests. Hot: Die Werte entstehen unabhängig von den Abonnenten, alle hören dieselben, etwa bei einem Subject.',
    lesson: 'rxjs-grundlagen#cold-hot-und-geteilte-quellen',
  },
  {
    g: 'rxjs',
    level: 'schwer',
    q: 'Nach dem ersten Serverfehler sucht die Suche nicht mehr. Warum?',
    a: '`catchError` steht in der äußeren Kette. Der Fehler beendet den äußeren Strom, der Ersatzwert ist sofort fertig, neue Begriffe kommen nie an. `catchError` gehört in die innere `pipe` im `switchMap`.',
    lesson: 'higher-order-mapping#typische-fehler',
  },
  // Change Detection
  {
    g: 'change-detection',
    level: 'mittel',
    q: '`markForCheck()` oder `detectChanges()`?',
    a: '`markForCheck()` markiert die Komponente und alle Vorfahren und plant einen Lauf, geprüft wird später. `detectChanges()` prüft die Komponente und ihre Kinder sofort und synchron. Im Alltag reicht ein Signal.',
    lesson: 'cdref-fehler',
  },
  {
    g: 'change-detection',
    level: 'leicht',
    q: 'Was bedeutet der Fehler NG0100?',
    a: 'Ein Wert im Template hat sich geändert, nachdem Angular ihn im selben Lauf geprüft hat. Das merkt nur der Dev-Modus mit seiner zweiten Runde. Ursache ist meist Datenfluss rückwärts, etwa ein Feld, das `ngAfterViewInit` setzt.',
    lesson: 'cdref-fehler',
  },
  // Routing
  {
    g: 'routing',
    level: 'leicht',
    q: 'Welche Guard-Arten gibt es?',
    a: '`canActivate`: Darf man die Route betreten? `canActivateChild`: dasselbe für alle Kinder. `canDeactivate`: Darf man die Seite verlassen? `canMatch`: Passt die Route überhaupt, schon beim Abgleich?',
    lesson: 'guards-resolver',
  },
  {
    g: 'routing',
    level: 'mittel',
    q: 'Die URL wechselt von /haltestellen/42 auf /43, die Seite zeigt weiter 42. Warum?',
    a: 'Dieselbe Route, also behält der Router die Komponente. Ein Feld, das den Parameter einmal beim Erstellen gelesen hat, bleibt alt. Besser: Input Binding als `input()` oder `paramMap` statt `snapshot`.',
    lesson: 'route-daten',
  },
  // Forms
  {
    g: 'forms',
    level: 'mittel',
    q: 'Warum ist `new FormControl(\'\')` vom Typ `FormControl<string | null>`?',
    a: 'Weil `reset()` ohne gespeicherten Startwert auf `null` zurücksetzt. Mit `{ nonNullable: true }` merkt sich das Control den Startwert, und der Typ ist `FormControl<string>`.',
    lesson: 'reactive-forms#schritt-3-typen-und-nonnullable',
  },
  {
    g: 'forms',
    level: 'schwer',
    q: 'Trotz Async-Validator geht ein vergebener Name durch. Warum?',
    a: 'Während der Async-Validator läuft, ist der Status `PENDING`. Dann ist `invalid` `false`, und `if (form.invalid) return` lässt das Formular durch. Richtig ist `if (!form.valid)`.',
    lesson: 'forms-validierung',
  },
  // HTTP
  {
    g: 'http',
    level: 'leicht',
    q: 'Warum schickt `http.post(url, body)` allein keinen Request?',
    a: 'HttpClient gibt ein kaltes Observable zurück. Es beschreibt den Request nur. Erst `subscribe()` startet ihn, und jedes weitere Abo startet einen neuen.',
    lesson: 'httpclient#was-beim-abonnieren-passiert',
  },
  {
    g: 'http',
    level: 'mittel',
    q: 'In welcher Reihenfolge laufen mehrere Interceptors?',
    a: 'In der Reihenfolge des Arrays in `withInterceptors`. Der erste sieht den Request zuerst, der letzte gibt ihn ans Backend. Die Antwort läuft umgekehrt zurück, der erste sieht sie zuletzt.',
    lesson: 'interceptors#die-kette-hin-und-zurück',
  },
  // State
  {
    g: 'state',
    level: 'leicht',
    q: 'Welche Arten von State gibt es, und wohin gehören sie?',
    a: 'UI-State als Signal in der Komponente, Formular-State ins Formular, URL-State in Query-Parameter. Server-State als Kopie in einen Service oder eine Ressource, App-State wie die Sitzung in einen Service in root.',
    lesson: 'state-grundlagen#fünf-arten-von-state',
  },
  {
    g: 'state',
    level: 'schwer',
    q: 'Warum müssen NgRx-Reducer pur sein und neue Objekte liefern?',
    a: 'Selektoren merken sich ihre letzten Argumente und vergleichen mit `===`. Mutiert ein Reducer und gibt dasselbe Objekt zurück, liefert der Selektor das alte Ergebnis, und die Anzeige bleibt stehen.',
    lesson: 'ngrx-store#warum-der-state-unveränderlich-sein-muss',
  },
  // Performance
  {
    g: 'performance',
    level: 'mittel',
    q: '`@if` oder `@defer`: Was ist der Unterschied?',
    a: '`@if` entscheidet, ob ein Teil gerendert wird, der Code bleibt im Paket. `@defer` entscheidet, wann ein Teil geladen und gerendert wird, und legt den Code in einen eigenen Chunk. `@defer` ist zudem einmalig.',
    lesson: 'defer-views#defer-if-lazy-route-oder-import',
  },
  {
    g: 'performance',
    level: 'schwer',
    q: 'Eine Liste soll 5.000 Termine zeigen. Welche Wege gibt es?',
    a: 'Oft zuerst Pagination: Der Server liefert eine Seite, `httpResource()` lädt bei jedem Wechsel neu. Sind alle Daten im Browser und soll man flüssig scrollen, CDK Virtual Scroll. Dann brauchen die Zeilen eine feste Höhe.',
    lesson: 'bundle-listen',
  },
  // SSR
  {
    g: 'ssr',
    level: 'leicht',
    q: 'Welche Render Modes gibt es?',
    a: '`RenderMode.Prerender` erzeugt das HTML beim Build, `RenderMode.Server` bei jeder Anfrage, `RenderMode.Client` überlässt das Rendern dem Browser. Festgelegt wird das pro Route in `app.routes.server.ts`.',
    lesson: 'ssr-grundlagen',
  },
  {
    g: 'ssr',
    level: 'leicht',
    q: 'Ein Service liest im Konstruktor `localStorage`. Mit SSR bricht es. Warum?',
    a: 'Mit SSR läuft der Konstruktor zuerst auf dem Server in Node.js. Dort gibt es den Speicher des Besuchers nicht. Den Zugriff verschiebst du in `afterNextRender`, das nur im Browser läuft.',
    lesson: 'ssr-praxis',
  },
  {
    g: 'ssr',
    level: 'mittel',
    q: 'Jemand klickt vor der Hydration auf einen Button. Was passiert in v22?',
    a: 'Mit der Standard-Konfiguration hält Event Replay den Klick fest und spielt ihn nach der Hydration ab. Es ist an, weil `provideClientHydration()` seit v22 die inkrementelle Hydration einschaltet.',
    lesson: 'hydration#sichtbar-aber-nicht-bedienbar-event-replay',
  },
  // CDK
  {
    g: 'cdk',
    level: 'mittel',
    q: 'Warum schneidet `overflow: hidden` ein Menü ab, und was macht das CDK Overlay?',
    a: 'Ein absolut positioniertes Menü bleibt im DOM ein Kind der Karte, `overflow: hidden` schneidet es ab. Das CDK rendert es im Overlay-Container am `body` oder als Popover im Top Layer. Dort schneidet kein Vorfahre etwas ab.',
    lesson: 'cdk-overlay',
  },
  {
    g: 'cdk',
    level: 'leicht',
    q: 'Was ist ein Component Harness?',
    a: 'Eine Klasse, die Tests eine Bedien-API für eine Komponente gibt, ähnlich einem Page Object. Der Test ruft `await sw.toggle()` und hängt nicht mehr am inneren DOM. Baut die Bibliothek das DOM um, passt sie den Harness an.',
    lesson: 'ui-bibliothek',
  },
  // Security
  {
    g: 'security',
    level: 'leicht',
    q: 'Wie schützt Angular vor Cross-Site Scripting?',
    a: 'Angular behandelt jeden Wert als nicht vertrauenswürdig. Interpolation setzt immer Text ein. Bindest du an HTML wie `[innerHTML]` oder an eine URL wie `[href]`, bereinigt Angular den Wert vorher.',
    lesson: 'angular-security',
  },
  {
    g: 'security',
    level: 'mittel',
    q: 'Reicht ein Guard, um Admin-Daten zu schützen?',
    a: 'Nein. Ein Guard steuert nur, was der Browser zeigt. Jeder kann JavaScript im Browser ändern oder den Request direkt schicken. Verbindlich prüft der Server bei jedem Request, wer jemand ist und was er darf.',
    lesson: 'auth',
  },
  // Testing
  {
    g: 'testing',
    level: 'mittel',
    q: '`await fixture.whenStable()` oder `fixture.detectChanges()`?',
    a: 'In neuen Tests `whenStable()`: TestBed läuft in v22 zoneless, Signals und `setInput()` planen einen Lauf, und `whenStable()` wartet darauf. `detectChanges()` erzwingt sofort einen Lauf und ist in bestehenden Tests in Ordnung.',
    lesson: 'testing-grundlagen#wann-das-dom-aktuell-ist',
  },
  {
    g: 'testing',
    level: 'schwer',
    q: 'Ein Team hat 100 % Coverage. Ist der Code gut getestet?',
    a: 'Nein. Coverage misst, welcher Code beim Testen lief, nicht, ob ein Test das Ergebnis prüft. Ein Test ohne `expect` bringt volle Abdeckung. Coverage zeigt Lücken, sie beweist keine Qualität.',
    lesson: 'e2e-tests',
  },
  // Architektur
  {
    g: 'architektur',
    level: 'leicht',
    q: 'Ordnest du ein Projekt nach Feature oder nach Typ?',
    a: 'Nach Feature: Ein Ordner `kurse/` enthält Seiten, Komponenten, Services und Typen dieses Bereichs. Fachliche Änderungen bleiben so in einem Ordner. Der Style Guide rät von Ordnern wie `components` ab.',
    lesson: 'architektur-grundlagen',
  },
  {
    g: 'architektur',
    level: 'mittel',
    q: 'Was ist eine Facade, und welches Problem löst sie?',
    a: 'Ein Service, der einer Seite einen Einstieg in ein Feature gibt: Signals zum Lesen, fachliche Methoden wie `cancel(id)`. Darunter koordiniert er Repository, State und Meldungen. Die Komponente bleibt dünn.',
    lesson: 'design-patterns',
  },
  // Fehler
  {
    g: 'fehler',
    level: 'leicht',
    q: 'Woran erkennst du an einem NG-Code, woher der Fehler kommt?',
    a: 'Codes mit NG0 vorne wirft Angular zur Laufzeit im Browser. NG1xxx bis NG8xxx meldet der Compiler beim Build, etwa NG8001. NG81xx sind Extended Diagnostics, standardmäßig Warnungen.',
    lesson: 'debugging#die-codes-die-du-oft-siehst',
  },
  {
    g: 'fehler',
    level: 'mittel',
    q: 'Was macht der `ErrorHandler`, und was macht er nicht?',
    a: 'Angular meldet ihm unbehandelte Fehler, etwa aus Hooks, Templates und Listenern. Standardmäßig schreibt er sie in die Konsole, ein eigener schickt sie ans Monitoring. Er behandelt nichts: kein Fehlertext, kein neuer Versuch.',
    lesson: 'error-handling#melden-ist-nicht-behandeln',
  },
  // i18n
  {
    g: 'i18n',
    level: 'mittel',
    q: 'Wie funktioniert Übersetzen mit `@angular/localize`?',
    a: 'Du markierst Texte mit `i18n` im Template und `$localize` im Code. `ng extract-i18n` sammelt sie, pro Sprache gibt es eine übersetzte Datei. `ng build --localize` baut für jede Sprache eine eigene App.',
    lesson: 'i18n#vom-markierten-text-zur-übersetzten-app',
  },
  {
    g: 'i18n',
    level: 'mittel',
    q: 'Die deutsche Fassung zeigt „49,90 $“. Warum?',
    a: '`LOCALE_ID` bestimmt nur das Format. Die Währung ohne Code kommt aus `DEFAULT_CURRENCY_CODE`, und das ist immer `USD`. Gib die Währung an, etwa `currency:\'EUR\'`.',
    lesson: 'i18n#locale_id-und-die-pipes',
  },
  // Build
  {
    g: 'build',
    level: 'leicht',
    q: 'Nach einem Reload auf /medien/42 meldet der Server 404. Warum?',
    a: 'Beim Klick ändert der Router nur die URL im Browser. Beim Reload fragt der Browser den Server nach `/medien/42`, und die Datei gibt es nicht. Der Server braucht eine Fallback-Regel auf `index.html`.',
    lesson: 'deployment#was-bei-einem-deep-link-passiert',
  },
  {
    g: 'build',
    level: 'mittel',
    q: 'Was macht `ng update`, und warum Version für Version?',
    a: '`ng update` hebt die Angular-Pakete an und führt die Migrationen dazwischen aus. Eine Major-Version nach der anderen, weil angular.dev das so vorgibt und die CLI größere Sprünge ablehnt.',
    lesson: 'migrationen',
  },
  // Best Practices
  {
    g: 'praxis',
    level: 'leicht',
    q: 'Welche Best Practices gelten für eine neue Komponente in v22?',
    a: 'Kein `standalone: true`, in `imports` nur, was das Template nutzt. `inject()`, `input()` und `output()`, State in Signals, Abgeleitetes mit `computed()`, im Template `@for` mit `track item.id`.',
    lesson: 'angular-best-practices',
  },
  {
    g: 'praxis',
    level: 'mittel',
    q: 'Nach dem Umstieg auf zoneless bleibt eine Anzeige stehen. Wo suchst du?',
    a: 'Bei State, der Angular nichts meldet: Felder, die in `subscribe()`, `setTimeout()` oder Bibliotheks-Callbacks gesetzt werden, und Arrays, die mit `push()` geändert werden. Lösung: ein Signal mit neuer Referenz.',
    lesson: 'angular-best-practices',
  },
];

/** Lektionstitel aus dem Kursplan */
const TITLE: Record<string, string> = Object.fromEntries(
  angularGroups.flatMap((g) => (g.outline ?? []).map((l) => [l.slug, l.title])),
);

const href = (lesson: string) => {
  const [slug, anchor] = lesson.split('#');
  return `/angular/${slug}/${anchor ? `#${anchor}` : ''}`;
};

/** Mini-Markdown: nur `code`. Nur für die festen Texte in dieser Datei. */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 1 ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

type LevelFilter = 'alle' | Level;

const GROUP_OPTIONS = [
  { value: 'alle', label: 'Alle Bereiche' },
  ...angularGroups
    .filter((g) => FRAGEN.some((f) => f.g === g.id))
    .map((g) => ({ value: g.id, label: GROUP_LABEL[g.id] ?? g.title })),
];

const LEVEL_OPTIONS: { value: LevelFilter; label: string }[] = [
  { value: 'alle', label: 'Alle' },
  { value: 'leicht', label: 'leicht' },
  { value: 'mittel', label: 'mittel' },
  { value: 'schwer', label: 'schwer' },
];

/**
 * Interviewfragen nach Kursgruppe und Stufe filtern, eine pro Seite, Antwort auf Klick.
 */
export function InterviewFragenTrainer() {
  const id = useId();
  const [group, setGroup] = useState('alle');
  const [level, setLevel] = useState<LevelFilter>('alle');
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  const list = FRAGEN.filter((f) => (group === 'alle' || f.g === group) && (level === 'alle' || f.level === level));
  const i = Math.min(index, Math.max(list.length - 1, 0));
  const f = list[i];

  const go = (next: number) => {
    setIndex(next);
    setOpen(false);
  };
  const reset = () => {
    setGroup('alle');
    setLevel('alle');
    go(0);
  };

  return (
    <div className="ngiq-mini">
      <Playground
        title="Fragen laut beantworten"
        onReset={reset}
        controls={
          <div className="ngiq-ctl">
            <Select
              label="Bereich"
              value={group}
              options={GROUP_OPTIONS}
              onChange={(v) => {
                setGroup(v);
                go(0);
              }}
            />
            <Segmented
              label="Stufe"
              value={level}
              options={LEVEL_OPTIONS}
              onChange={(v) => {
                setLevel(v);
                go(0);
              }}
            />
          </div>
        }
        previewLabel="Frage"
        preview={
          f ? (
            <div className="ngiq-card">
              <div aria-live="polite" aria-atomic="true">
                <p className="ngiq-meta">
                  Frage {i + 1} von {list.length} · {GROUP_LABEL[f.g]} · {f.level}
                </p>
                <p className="ngiq-q">{rich(f.q)}</p>
              </div>
              <div className="ngiq-nav">
                <button type="button" className="btn btn-ghost ngiq-btn" disabled={i === 0} onClick={() => go(i - 1)}>
                  Zurück
                </button>
                <button
                  type="button"
                  className="btn btn-ghost ngiq-btn ngiq-reveal"
                  aria-expanded={open}
                  aria-controls={`${id}-a`}
                  onClick={() => setOpen((x) => !x)}
                >
                  {open ? 'Verbergen' : 'Antwort'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost ngiq-btn"
                  disabled={i === list.length - 1}
                  onClick={() => go(i + 1)}
                >
                  Weiter
                </button>
              </div>
              <div id={`${id}-a`} className="ngiq-a" hidden={!open}>
                <p>{rich(f.a)}</p>
                <p className="ngiq-link">
                  Mehr: <Link href={href(f.lesson)}>{TITLE[f.lesson.split('#')[0]] ?? f.lesson}</Link>
                </p>
              </div>
            </div>
          ) : (
            <p className="ngiq-empty" role="status">
              Keine Frage für diese Auswahl. Wähl eine andere Stufe.
            </p>
          )
        }
        note="Feste Fragen aus den Lektionen. Nichts wird gespeichert."
      />
    </div>
  );
}
