'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { angularGroups } from '@/data/curriculum/angular';
import '../../../../styles/demos/ng-angular-abschlusstest.css';

/*
 * Abschließender Wissenstest Angular (Lektion angular/angular-abschlusstest).
 * Eine Frage pro Seite, Zurück/Weiter, am Ende eine Auswertung pro Bereich („x von y“).
 * Keine Punkte darüber hinaus, kein Timer, nichts wird gespeichert. Eingaben werden nie ausgeführt.
 * Jede Frage nennt in `lesson` die Lektion (Slug in src/content/lessons/angular/), aus der ihre Fakten stammen.
 * Die Fragen sind neu und wiederholen nicht die Quizfragen der Lektionen.
 */

type Kind = 'Einfachauswahl' | 'Mehrfachauswahl' | 'Richtig oder falsch' | 'Vorhersage' | 'Fehlersuche';

interface Question {
  id: string;
  /** Slug der Lektion, die die Antwort erklärt */
  lesson: string;
  kind: Kind;
  q: string;
  code?: string;
  options: string[];
  /** Indizes der richtigen Optionen (vor dem Rotieren) */
  answer: number[];
  explain: string;
}

interface Area {
  id: string;
  title: string;
  questions: Question[];
}

const TRUE_FALSE = ['Richtig', 'Falsch'];

/** Kurze Namen für die Auswertung, damit jede Lektion in eine Zeile passt */
const SHORT: Record<string, string> = {
  'bootstrap-standalone': 'Bootstrap und Standalone',
  ngmodules: 'NgModules',
  'template-bindings': 'Bindings',
  'content-projection': 'Content Projection',
  'control-flow': 'Control Flow',
  'inputs-outputs': 'Inputs und Outputs',
  'kommunikation-strategien': 'Kommunikation',
  'lifecycle-hooks': 'Lifecycle Hooks',
  'render-hooks-cleanup': 'Render-Hooks',
  'di-grundlagen': 'DI-Grundlagen',
  'provider-arten': 'Provider',
  'signals-grundlagen': 'Signals',
  'effects-linked-signal': 'effect und linkedSignal',
  resource: 'resource()',
  'subjects': 'Subjects',
  'higher-order-mapping': 'switchMap und Co.',
  'rxjs-fehler-cleanup': 'RxJS-Fehler',
  'rxjs-kombinieren': 'Kombinieren',
  'zone-zoneless': 'Zoneless',
  'cdref-fehler': 'ChangeDetectorRef',
  'angular-performance': 'Gezielte Updates',
  'defer-views': '@defer',
  'router-grundlagen': 'Router',
  'route-daten': 'Route-Daten',
  'guards-resolver': 'Guards',
  'reactive-forms': 'Reactive Forms',
  'forms-validierung': 'Validatoren',
  'template-driven-forms': 'Template-driven',
  'control-value-accessor': 'ControlValueAccessor',
  'signal-forms': 'Signal Forms',
  httpclient: 'HttpClient',
  interceptors: 'Interceptors',
  'ngrx-store': 'NgRx Store',
  'signal-store': 'SignalStore',
  'ssr-grundlagen': 'SSR-Grundlagen',
  hydration: 'Hydration',
  'ssr-praxis': 'SSR in der Praxis',
  'cdk-scroll-dnd': 'Virtual Scroll und DnD',
  'cdk-a11y': 'CDK a11y',
  'angular-security': 'Sicherheitsmodell',
  auth: 'Authentifizierung',
  'testing-grundlagen': 'Testing-Grundlagen',
  'async-tests': 'Asynchrone Tests',
  'error-handling': 'Error Handling',
  debugging: 'Debugging',
  'design-patterns': 'Design Patterns',
  migrationen: 'Migrationen',
  i18n: 'i18n',
  'angular-best-practices': 'Best Practices',
};

/** Volle Titel aus dem Kursplan */
const TITLES: Record<string, string> = Object.fromEntries(
  angularGroups.flatMap((g) => (g.outline ?? []).map((l) => [l.slug, l.title] as const)),
);

const AREAS: Area[] = [
  {
    id: 'grundlagen',
    title: 'Grundlagen und Templates',
    questions: [
      {
        id: 'imports-fehlen',
        lesson: 'bootstrap-standalone',
        kind: 'Fehlersuche',
        q: 'Das Template nutzt `<app-badge>`. Was meldet der Build?',
        code: `@Component({
  selector: 'app-order',
  imports: [],
  template: \`<app-badge />\`,
})
export class Order {}`,
        options: ['NG8001: unbekanntes Element', 'Nichts, Komponenten sind global', 'Nur die Warnung NG8113', 'NG0201: kein Provider'],
        answer: [0],
        explain:
          'Eine Standalone-Komponente listet in `imports`, was ihr Template nutzt. Fehlt `Badge`, kennt der Compiler `<app-badge>` nicht. NG8113 meldet dagegen einen *unnötigen* Import.',
      },
      {
        id: 'lazy-modul-provider',
        lesson: 'ngmodules',
        kind: 'Richtig oder falsch',
        q: 'Steht ein Service in den `providers` eines lazy geladenen NgModules, nutzt es dieselbe Instanz wie der Rest der App.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          "Falsch. Ein lazy Modul bekommt einen eigenen Child Injector, dort entsteht eine zweite Instanz, ohne Fehlermeldung. Lösung: `providedIn: 'root'` und den Eintrag in `providers` entfernen.",
      },
      {
        id: 'attr-disabled',
        lesson: 'template-bindings',
        kind: 'Vorhersage',
        q: '`saving()` ist `false`. Lässt sich der Button klicken?',
        code: `<button [attr.disabled]="saving()">
  Speichern
</button>`,
        options: ['Nein, er bleibt gesperrt', 'Ja, Angular entfernt das Attribut', 'Ja, nach dem nächsten Lauf', 'Nein, der Build bricht ab'],
        answer: [0],
        explain:
          'Mit `attr.` steht im DOM `disabled="false"`, und schon das Attribut sperrt den Button. Nur `null` entfernt ein `attr.`-Attribut. Für boolesche Zustände nimmst du die Property `[disabled]`.',
      },
      {
        id: 'projektion-lazy',
        lesson: 'content-projection',
        kind: 'Vorhersage',
        q: '`open()` ist `false`. Erstellt Angular die Komponente `app-chart`?',
        code: `<!-- Template von app-panel -->
@if (open()) { <ng-content /> }

<!-- Eltern-Template -->
<app-panel><app-chart /></app-panel>`,
        options: ['Ja, sie wird trotzdem erstellt', 'Nein, erst wenn `open()` true ist', 'Nein, nie', 'Nur, wenn sie OnPush nutzt'],
        answer: [0],
        explain:
          'Projizierten Inhalt erstellt Angular immer, auch wenn der Platzhalter nicht gerendert wird. Er gehört der Komponente, die ihn deklariert. Lazy geht nur mit `<ng-template>`.',
      },
    ],
  },
  {
    id: 'kommunikation',
    title: 'Control Flow, Kommunikation',
    questions: [
      {
        id: 'if-null-wert',
        lesson: 'control-flow',
        kind: 'Vorhersage',
        q: 'Der Warenkorb ist leer, `count()` ist `0`. Was zeigt das Template?',
        code: `@if (count(); as n) {
  <p>{{ n }} Artikel</p>
} @else {
  <p>Lädt …</p>
}`,
        options: ['„Lädt …“', '„0 Artikel“', 'Nichts', 'Einen Compilerfehler'],
        answer: [0],
        explain:
          '`0` ist falsy, darum läuft der `@else`-Zweig, auch mit `as`. Soll 0 ein gültiger Wert sein, prüf ausdrücklich, etwa mit `@if (count() !== null)`.',
      },
      {
        id: 'output-eigenschaften',
        lesson: 'inputs-outputs',
        kind: 'Mehrfachauswahl',
        q: 'Was stimmt für ein Output, das mit `output()` angelegt ist?',
        options: ['Es bubbelt nicht nach oben', 'Es hat keinen aktuellen Wert', 'Jeder Vorfahr kann es hören', 'Der Name `click` ist üblich'],
        answer: [0, 1],
        explain:
          'Ein Output ist kein Signal und hat keinen Wert. Er erreicht nur das Template, in dem das Kind steht. Ein DOM-Name wie `click` lässt den Handler doppelt laufen: für den Output und für das gebubbelte Event.',
      },
      {
        id: 'input-set',
        lesson: 'inputs-outputs',
        kind: 'Fehlersuche',
        q: 'Was ist an dieser Bewertungs-Komponente falsch?',
        code: `export class Rating {
  readonly stars = input(0);

  clear() {
    this.stars.set(0);
  }
}`,
        options: ['Input-Signals haben kein `set()`', '`input(0)` braucht `required`', '`clear()` braucht `effect()`', 'Nichts, das geht'],
        answer: [0],
        explain:
          'Ein Input-Signal ist nur lesbar. Soll das Kind den Wert ändern und melden, nimm `model()`. Für eine änderbare lokale Kopie gibt es `linkedSignal()`.',
      },
      {
        id: 'zwei-instanzen',
        lesson: 'kommunikation-strategien',
        kind: 'Fehlersuche',
        q: 'Der Zähler im Header bleibt bei 0, obwohl der Button Artikel hinzufügt.',
        code: `@Injectable({ providedIn: 'root' })
export class Cart { /* … */ }
@Component({
  selector: 'app-add-button',
  providers: [Cart],`,
        options: ['Der Button hat eine eigene Instanz', '`providedIn` gilt nur in Tests', 'Root-Services sind schreibgeschützt', 'Der Header braucht OnPush'],
        answer: [0],
        explain:
          'Root plus `providers` der Komponente ergibt zwei Instanzen. Der Button schreibt in seine, der Header liest die aus root. `providers` muss weg.',
      },
    ],
  },
  {
    id: 'lifecycle-di',
    title: 'Lifecycle und DI',
    questions: [
      {
        id: 'hook-reihenfolge',
        lesson: 'lifecycle-hooks',
        kind: 'Vorhersage',
        q: 'Eltern `P` hat ein Kind `C`. Beide loggen `ngOnInit` und `ngAfterViewInit`. Welche Reihenfolge beim ersten Rendern?',
        options: [
          'P OnInit, C OnInit, C AfterViewInit, P AfterViewInit',
          'P OnInit, P AfterViewInit, C OnInit, C AfterViewInit',
          'C OnInit, P OnInit, C AfterViewInit, P AfterViewInit',
          'C OnInit, C AfterViewInit, P OnInit, P AfterViewInit',
        ],
        answer: [0],
        explain:
          'Die Eltern laufen bis `ngAfterContentChecked`, dann jedes Kind komplett, dann die Eltern `ngAfterViewInit`. Die View der Eltern ist erst fertig, wenn ihre Kinder fertig sind.',
      },
      {
        id: 'after-next-render',
        lesson: 'render-hooks-cleanup',
        kind: 'Einfachauswahl',
        q: 'Du musst einmal nach dem ersten Rendern eine Breite im DOM messen. Die App nutzt SSR. Wohin damit?',
        options: ['`afterNextRender()` im Konstruktor', 'In `ngOnInit`', '`afterEveryRender()` im Konstruktor', 'Direkt in den Konstruktor'],
        answer: [0],
        explain:
          '`afterNextRender` läuft einmal nach dem nächsten Rendern und nur im Browser. Konstruktor und `ngOnInit` laufen auch auf dem Server, wo es kein DOM gibt. `afterEveryRender` liefe nach jedem Rendern.',
      },
      {
        id: 'inject-methode',
        lesson: 'di-grundlagen',
        kind: 'Fehlersuche',
        q: 'Ein Klick auf Speichern ruft `save()` auf und wirft einen Fehler. Welchen?',
        code: `export class OrderPage {
  save() {
    const api = inject(OrderApi);
    api.save(this.draft());
  }
}`,
        options: ['NG0203: kein Injection Context', 'NG0201: kein Provider', 'NG0200: Kreis von Abhängigkeiten', 'Keinen'],
        answer: [0],
        explain:
          'Methoden und Event-Handler sind kein Injection Context. Hol den Service als Feld: `private readonly api = inject(OrderApi)`.',
      },
      {
        id: 'token-objekt',
        lesson: 'provider-arten',
        kind: 'Vorhersage',
        q: 'Nur `A` hat einen Provider. Was liefert `inject(B)` im Feld?',
        code: `const A = new InjectionToken('url');
const B = new InjectionToken('url');
// providers: [{ provide: A,
//   useValue: '/api' }]
url = inject(B); // Feld`,
        options: ['Fehler NG0201', "`'/api'`", '`undefined`', "`'url'`"],
        answer: [0],
        explain:
          'Die Beschreibung im Token dient nur zum Debuggen. Angular erkennt ein Token am Objekt: `A` und `B` sind zwei Tokens, und für `B` gibt es keinen Provider.',
      },
    ],
  },
  {
    id: 'signals',
    title: 'Signals',
    questions: [
      {
        id: 'push',
        lesson: 'signals-grundlagen',
        kind: 'Vorhersage',
        q: 'Nach `add()` zeigt das Template `{{ count() }}`. Welcher Wert steht da?',
        code: `items = signal(['Brot']);
count = computed(() =>
  this.items().length);

add() { this.items().push('Milch'); }`,
        options: ['1', '2', '0', 'Ein Fehler'],
        answer: [0],
        explain:
          "`push()` ändert dasselbe Array. Das Signal vergleicht mit `Object.is`, sieht dieselbe Referenz und meldet nichts. Richtig: `update((l) => [...l, 'Milch'])`.",
      },
      {
        id: 'effect-laeufe',
        lesson: 'effects-linked-signal',
        kind: 'Vorhersage',
        q: "`q` ist `signal('')`. Was loggt der Effect nach seinem ersten Lauf bei `search()`?",
        code: `constructor() {
  effect(() => console.log(this.q()));
}
search() {
  this.q.set('ng');
  this.q.set('angular');
}`,
        options: ['Nur „angular“', '„ng“, dann „angular“', 'Nichts', '„angular“ zweimal'],
        answer: [0],
        explain:
          'Ein Effect läuft asynchron in der Change Detection, nie direkt nach `set()`. Zwei `set()` hintereinander ergeben einen Lauf mit dem letzten Wert.',
      },
      {
        id: 'linked-signal',
        lesson: 'effects-linked-signal',
        kind: 'Einfachauswahl',
        q: 'Eine Auswahl startet mit dem ersten Listeneintrag, ist änderbar und startet bei neuer Liste neu. Was passt?',
        options: ['`linkedSignal()`', '`computed()`', '`effect()`, der ein `signal()` setzt', '`toSignal()`'],
        answer: [0],
        explain:
          '`linkedSignal(() => list()[0])` ist änderbar und rechnet neu, sobald sich die Quelle ändert. `computed()` ist nicht änderbar. Ein Effect, der kopiert, erzeugt Zwischenzustände und extra Läufe.',
      },
      {
        id: 'resource-regeln',
        lesson: 'resource',
        kind: 'Mehrfachauswahl',
        q: 'Was stimmt für eine Ressource wie `resource()` in Angular 22?',
        options: ['params `undefined`: kein Load', 'Neuer Load bricht den alten ab', 'Bei `error`: `value()` undefined', 'Gut für POST und DELETE'],
        answer: [0, 1],
        explain:
          'Ohne params bleibt der Status `idle`. Neue params brechen den alten Load ab. Bei `error` wirft `value()`, darum zuerst `hasValue()`. Schreiben geht mit `HttpClient`.',
      },
    ],
  },
  {
    id: 'rxjs',
    title: 'RxJS',
    questions: [
      {
        id: 'behavior-complete',
        lesson: 'subjects',
        kind: 'Vorhersage',
        q: 'Was loggt der späte Abonnent?',
        code: `const s = new BehaviorSubject(0);
s.next(1);
s.complete();
s.subscribe({
  next: (v) => console.log(v),
  complete: () => console.log('fertig'),
});`,
        options: ['Nur „fertig“', '1, dann „fertig“', '0, 1, dann „fertig“', 'Nichts'],
        answer: [0],
        explain:
          'Nach `complete` geben `Subject` und `BehaviorSubject` Späten nur `complete`, keinen Wert. Ein `ReplaySubject` würde vorher noch seinen Puffer abspielen.',
      },
      {
        id: 'exhaust',
        lesson: 'higher-order-mapping',
        kind: 'Einfachauswahl',
        q: 'Ein Klick auf „Buchen“ startet einen Request. Ein Doppelklick darf nicht doppelt buchen. Welcher Operator?',
        options: ['`exhaustMap`', '`switchMap`', '`mergeMap`', '`concatMap`'],
        answer: [0],
        explain:
          '`exhaustMap` ignoriert neue Klicks, solange der Request läuft, und startet für sie keinen. `switchMap` bricht nur ab, was der Server vielleicht schon hat. `mergeMap` und `concatMap` würden zweimal buchen.',
      },
      {
        id: 'catch-polling',
        lesson: 'rxjs-fehler-cleanup',
        kind: 'Fehlersuche',
        q: 'Nach dem ersten Serverfehler steht das Polling. Warum?',
        code: `timer(0, 5000).pipe(
  switchMap(() => this.api.status()),
  catchError(() => of(null)),
)`,
        options: ['`catchError` steht außen', '`timer` endet bei Fehlern', 'Es fehlt `finalize`', '`switchMap` bricht ab'],
        answer: [0],
        explain:
          'Außen ersetzt `catchError` den Fehler und beendet danach den ganzen Strom. Im inneren Observable, also in `switchMap`, fängt es nur den einen Request ab, und der Timer läuft weiter.',
      },
      {
        id: 'forkjoin',
        lesson: 'rxjs-kombinieren',
        kind: 'Vorhersage',
        q: 'Wann gibt diese Kombination zum ersten Mal einen Wert aus?',
        code: `forkJoin([
  this.form.valueChanges,
  this.http.get('/api/tags'),
]).subscribe(render);`,
        options: ['Nie', 'Bei der ersten Eingabe', 'Nach der Antwort', 'Bei jeder Eingabe'],
        answer: [0],
        explain:
          '`forkJoin` gibt einmal aus, wenn alle Quellen fertig sind. `valueChanges` endet nie. Für „bei jeder Änderung“ passt `combineLatest`, mit `startWith()` für den Startwert.',
      },
    ],
  },
  {
    id: 'change-detection',
    title: 'Change Detection, Performance',
    questions: [
      {
        id: 'settimeout-feld',
        lesson: 'zone-zoneless',
        kind: 'Vorhersage',
        q: 'Neue Angular-22-App, sonst passiert nichts. Was steht nach 2 Sekunden da?',
        code: `status = 'wartet';
constructor() {
  setTimeout(() =>
    (this.status = 'fertig'), 1000);
}
// Template: <p>{{ status }}</p>`,
        options: ['„wartet“', '„fertig“', 'Nichts', 'Fehler NG0100'],
        answer: [0],
        explain:
          'Angular 22 ist zoneless. Ein Feld, das ein Timer setzt, meldet nichts, also plant Angular keinen Lauf. Als Signal mit `set()` käme die Änderung an.',
      },
      {
        id: 'ng0100-onpush',
        lesson: 'cdref-fehler',
        kind: 'Einfachauswahl',
        q: 'Eine OnPush-Komponente hat einen NG0100-Bug, doch im Dev-Modus kommt keine Meldung. Warum?',
        options: ['Die zweite Runde prüft nur Eager', 'NG0100 gibt es nicht mehr', 'OnPush verhindert den Bug', 'Der Bug braucht Zone.js'],
        answer: [0],
        explain:
          'Die zweite Runde prüft standardmäßig nur Eager-Komponenten, mit OnPush bleibt derselbe Bug stumm. `provideCheckNoChangesConfig({ exhaustive: true })` (Developer Preview) macht ihn sichtbar.',
      },
      {
        id: 'methode-template',
        lesson: 'angular-performance',
        kind: 'Fehlersuche',
        q: 'Eine Uhr in derselben Komponente tickt jede Sekunde. Was kostet unnötig Zeit?',
        code: `<p>{{ now() }}</p>
@for (o of orders(); track o.id) {
  <li>{{ formatTotal(o) }}</li>
}`,
        options: ['`formatTotal()` bei jedem Tick', '`track o.id` baut alles neu', 'Das fehlende `@empty`', 'Nichts davon'],
        answer: [0],
        explain:
          'Eine Prüfung wertet alle Ausdrücke im Template aus, auch die Methode in jeder Zeile. Besser: eine reine Pipe pro Zeile und die Uhr als eigene kleine Komponente.',
      },
      {
        id: 'defer-eager',
        lesson: 'defer-views',
        kind: 'Fehlersuche',
        q: '`@defer` lädt `MapView` nicht nach, sie steckt im Startpaket. Warum?',
        code: `// in derselben Komponente:
map = viewChild(MapView);

// im Template:
@defer { <app-map-view /> }`,
        options: ['`MapView` steht auch in `viewChild()`', '`@defer` braucht einen Auslöser', '`@defer` braucht `@loading`', '`MapView` ist standalone'],
        answer: [0],
        explain:
          'Verzögerbar ist nur, was in der Datei nirgends außerhalb von `@defer` vorkommt, auch nicht in `viewChild()`. Sonst lädt Angular es eager, ohne Fehler.',
      },
    ],
  },
  {
    id: 'routing',
    title: 'Routing',
    questions: [
      {
        id: 'pathmatch',
        lesson: 'router-grundlagen',
        kind: 'Fehlersuche',
        q: 'Was fehlt in diesen Routen?',
        code: `export const routes: Routes = [
  { path: '', redirectTo: 'start' },
  { path: 'start', component: Start },
  { path: '**', component: NotFound },
];`,
        options: ["`pathMatch: 'full'`", '`**` muss nach oben', 'Ein `title` pro Route', 'Nichts'],
        answer: [0],
        explain:
          'Ohne `pathMatch` meldet Angular im Dev-Modus NG04014. Mit `prefix` würde jede URL umgeleitet, weil der leere Pfad Anfang jeder URL ist. `**` steht richtig am Ende.',
      },
      {
        id: 'snapshot',
        lesson: 'route-daten',
        kind: 'Vorhersage',
        q: 'Gleiche Route, ein Link führt von `/produkte/7` zu `/produkte/12`. Was steht in `id`?',
        code: `// route = inject(ActivatedRoute)
id = '';
ngOnInit() {
  this.id = this.route.snapshot
    .paramMap.get('id') ?? '';
}`,
        options: ['Weiter „7“', '„12“', 'Ein leerer String', '`undefined`'],
        answer: [0],
        explain:
          'Die Komponente bleibt, `ngOnInit` läuft nicht noch einmal, der `snapshot`-Wert veraltet. Modern: `withComponentInputBinding()` und `id = input.required<string>()`.',
      },
      {
        id: 'guard-reihenfolge',
        lesson: 'guards-resolver',
        kind: 'Einfachauswahl',
        q: 'In welcher Reihenfolge laufen Guards und Resolver bei einer Navigation?',
        options: [
          'canMatch, canDeactivate, canActivate, Resolver',
          'canActivate, canMatch, Resolver, canDeactivate',
          'Resolver, canMatch, canActivate, canDeactivate',
          'canDeactivate, Resolver, canMatch, canActivate',
        ],
        answer: [0],
        explain:
          'Erst der Abgleich mit `canMatch`, noch vor `loadChildren`. Dann `canDeactivate` der alten Route, dann `canActivateChild` und `canActivate` von Eltern zu Kind, dann die Resolver.',
      },
      {
        id: 'guard-urltree',
        lesson: 'guards-resolver',
        kind: 'Fehlersuche',
        q: 'Dieser Guard funktioniert meistens. Was ist trotzdem der falsche Weg?',
        code: `const auth = inject(Auth);
const router = inject(Router);
if (auth.loggedIn()) return true;
router.navigate(['/login']);
return false;`,
        options: ['`false` plus `navigate()`', 'Zweimal `inject()`', '`return true` zu früh', '`/login` muss relativ sein'],
        answer: [0],
        explain:
          "Der Guard bricht ab und startet selbst eine zweite Navigation. Richtig ist `return router.createUrlTree(['/login'])`. Dann leitet der Router selbst um.",
      },
    ],
  },
  {
    id: 'forms',
    title: 'Forms',
    questions: [
      {
        id: 'setvalue-gruppe',
        lesson: 'reactive-forms',
        kind: 'Vorhersage',
        q: 'Was passiert in der letzten Zeile?',
        code: `const form = new FormGroup({
  name: new FormControl(''),
  city: new FormControl(''),
});
form.setValue({ name: 'Ada' });`,
        options: ['Fehler, `city` fehlt', 'Nur `name` wird gesetzt', '`city` wird `null`', 'Nichts'],
        answer: [0],
        explain:
          '`setValue()` verlangt bei einer Gruppe jeden Schlüssel und wirft sonst einen Fehler (NG01002). `patchValue()` setzt nur, was du übergibst.',
      },
      {
        id: 'pending',
        lesson: 'forms-validierung',
        kind: 'Fehlersuche',
        q: 'Der Name hat einen Async-Validator. Warum sendet `save()` manchmal ungeprüft?',
        code: `save() {
  if (!this.form.invalid) {
    this.api.send(this.form.value);
  }
}`,
        options: ['Bei `PENDING` ist `invalid` false', '`value` ist immer leer', 'Async-Validatoren laufen nie', '`save()` läuft doppelt'],
        answer: [0],
        explain:
          'Während ein Async-Validator läuft, ist der Status `PENDING`: `valid` und `invalid` sind beide `false`. Prüf darum `form.valid`.',
      },
      {
        id: 'ngmodel-name',
        lesson: 'template-driven-forms',
        kind: 'Fehlersuche',
        q: 'Was ist an diesem Formular falsch?',
        code: `<form #f="ngForm" (ngSubmit)="send(f)">
  <input [(ngModel)]="email" required>
  <button>Senden</button>
</form>`,
        options: ['Das `input` hat kein `name`', '`#f` braucht `ngModel`', '`required` geht nur reaktiv', 'Der Button braucht `(click)`'],
        answer: [0],
        explain:
          'Jedes `ngModel` in einem Formular braucht ein `name`. Es ist der Schlüssel in `f.value`. Ohne `name` wirft Angular im Dev-Modus NG01352.',
      },
      {
        id: 'writevalue',
        lesson: 'control-value-accessor',
        kind: 'Fehlersuche',
        q: 'Nach `form.reset()` ist das Formular sofort wieder dirty. Warum?',
        code: `writeValue(v: number) {
  this.value.set(v);
  this.onChange(v);
}`,
        options: ['`writeValue` ruft `onChange` auf', '`value` darf kein Signal sein', '`reset()` macht immer dirty', 'Es fehlt `setDisabledState`'],
        answer: [0],
        explain:
          '`writeValue` schreibt vom Formular in die Komponente und macht nichts dirty. Nur die Callbacks tun das. Ruft `writeValue` selbst `onChange` auf, sieht das wie eine Eingabe aus.',
      },
      {
        id: 'signal-forms-hidden',
        lesson: 'signal-forms',
        kind: 'Richtig oder falsch',
        q: 'Bei Signal Forms blendet `hidden()` ein Feld im Template automatisch aus.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. `hidden()` ist nur ein Zustand, das Template braucht `@if (!feld().hidden())`. Versteckte Felder werden aber nicht validiert.',
      },
    ],
  },
  {
    id: 'http-state',
    title: 'HTTP und State',
    questions: [
      {
        id: 'httpclient-provider',
        lesson: 'httpclient',
        kind: 'Richtig oder falsch',
        q: 'In einer neuen v22-App musst du `provideHttpClient()` eintragen, bevor du `HttpClient` injizieren kannst.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Seit v21 ist `HttpClient` ohne Provider injizierbar. `provideHttpClient(...)` brauchst du nur für Features wie `withInterceptors([...])`. Seit v22 nutzt es standardmäßig `fetch`.',
      },
      {
        id: 'interceptor-reihenfolge',
        lesson: 'interceptors',
        kind: 'Vorhersage',
        q: 'Welcher Interceptor sieht die Antwort des Servers zuletzt?',
        code: `provideHttpClient(
  withInterceptors([logging, auth]),
)`,
        options: ['`logging`', '`auth`', 'Beide gleichzeitig', 'Keiner, sie sehen nur Requests'],
        answer: [0],
        explain:
          'Die Reihenfolge im Array ist die Reihenfolge der Kette. Der erste Interceptor sieht den Request zuerst und die Antwort zuletzt.',
      },
      {
        id: 'ngrx-reihenfolge',
        lesson: 'ngrx-store',
        kind: 'Richtig oder falsch',
        q: 'In NgRx bekommt ein Effect eine Action, bevor die Reducer sie verarbeitet haben.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Jede Action läuft zuerst durch die Reducer, erst danach bekommen die Effects sie. Der State ist also schon aktualisiert, wenn ein Effect reagiert.',
      },
      {
        id: 'patchstate-push',
        lesson: 'signal-store',
        kind: 'Fehlersuche',
        q: 'Die Favoriten im Template ändern sich nicht. Warum?',
        code: `patchState(store, (s) => {
  s.favs.push(id);
  return { favs: s.favs };
});`,
        options: ['Gleiche Array-Referenz', '`patchState` braucht `await`', 'Updater gehen nur außen', 'Es fehlt `withHooks`'],
        answer: [0],
        explain:
          '`patchState()` setzt einen Slice nur bei neuer Referenz. Richtig: `patchState(store, (s) => ({ favs: [...s.favs, id] }))`.',
      },
    ],
  },
  {
    id: 'ssr',
    title: 'SSR und Hydration',
    questions: [
      {
        id: 'render-mode',
        lesson: 'ssr-grundlagen',
        kind: 'Einfachauswahl',
        q: 'Die Route `/konto` zeigt persönliche Daten. Welcher Render Mode passt nicht?',
        options: ['`RenderMode.Prerender`', '`RenderMode.Server`', '`RenderMode.Client`', 'Alle passen'],
        answer: [0],
        explain:
          'Vorgerenderte Seiten entstehen einmal beim Build und sind für alle gleich, `REQUEST` ist dabei `null`. Persönliche Seiten gehören zu `Server` oder `Client`.',
      },
      {
        id: 'ungueltiges-html',
        lesson: 'hydration',
        kind: 'Fehlersuche',
        q: 'Mit SSR meldet die Konsole im Dev-Modus NG0500. Woran liegt es?',
        code: `<p class="intro">
  <div>{{ greeting() }}</div>
</p>`,
        options: ['`<div>` in `<p>` ist ungültig', '`greeting()` ist ein Signal', 'SSR kennt keine Klassen', 'Event Replay ist aus'],
        answer: [0],
        explain:
          'Der Parser des Browsers schließt das `<p>` vor dem `<div>`. Angular sucht das `<div>` im `<p>` und findet es nicht. Server- und Browser-DOM müssen gleich sein.',
      },
      {
        id: 'transfer-state',
        lesson: 'ssr-praxis',
        kind: 'Einfachauswahl',
        q: 'Daten kommen aus einem SDK mit Promises, nicht über HttpClient. Wie lädt der Browser sie nach SSR nicht doppelt?',
        options: ['`TransferState` mit `makeStateKey<T>()`', '`provideClientHydration()` reicht', 'Den Wert in `localStorage` legen', '`REQUEST` im Browser lesen'],
        answer: [0],
        explain:
          'Der Transfer Cache gilt nur für HttpClient. Sonst setzt der Server den Wert mit `set()`, der Browser liest ihn mit `get()`. Nur JSON-Werte kommen unverändert an.',
      },
    ],
  },
  {
    id: 'cdk-security',
    title: 'CDK und Security',
    questions: [
      {
        id: 'virtual-suche',
        lesson: 'cdk-scroll-dnd',
        kind: 'Einfachauswahl',
        q: 'Eine Liste mit 5.000 Zeilen nutzt CDK Virtual Scroll. Was findet Strg+F im Browser?',
        options: ['Nur die gerenderten Zeilen', 'Alle 5.000 Zeilen', 'Gar nichts', 'Nur die erste Zeile'],
        answer: [0],
        explain:
          'Virtual Scroll rendert nur die sichtbaren Zeilen plus Puffer. Screenreader, Tab und Strg+F erreichen nur diese. Darum `aria-setsize` und `aria-posinset` setzen und eine eigene Suche anbieten.',
      },
      {
        id: 'live-region',
        lesson: 'cdk-a11y',
        kind: 'Einfachauswahl',
        q: 'Nach dem Speichern erscheint per `@if` ein neuer Bereich mit `aria-live` und Text. Was passiert oft?',
        options: ['Der Screenreader bleibt still', 'Er liest es zweimal vor', 'Der Fokus springt dorthin', 'Angular meldet einen Fehler'],
        answer: [0],
        explain:
          'Eine Region, die mit Text neu entsteht, bleibt oft still. `LiveAnnouncer.announce(text)` nutzt ein einziges verstecktes `aria-live`-Element und sagt auch gleiche Meldungen erneut an.',
      },
      {
        id: 'innerhtml',
        lesson: 'angular-security',
        kind: 'Vorhersage',
        q: 'Was rendert `<p [innerHTML]="note">`?',
        code: `note = '<i>Neu</i>' +
  '<img src="a.png" onerror="track()">';`,
        options: ['*Neu* kursiv, Bild ohne `onerror`', 'Alles als reinen Text', 'Alles, `track()` läuft', 'Nichts, Fehler NG0904'],
        answer: [0],
        explain:
          'Bindings an HTML werden bereinigt: Sicheres HTML bleibt, `<script>` und Attribute wie `onerror` fliegen raus. NG0904 kommt bei einem String als Resource URL, etwa für `<iframe [src]>`.',
      },
      {
        id: 'token-ort',
        lesson: 'auth',
        kind: 'Mehrfachauswahl',
        q: 'Wo darf die Anmeldung laut Lektion liegen?',
        options: ['Sitzung im `HttpOnly`-Cookie', 'Token nur im Speicher der App', 'Token in `localStorage`', 'Token in `sessionStorage`'],
        answer: [0, 1],
        explain:
          'Jedes Skript der Seite kann `localStorage` und `sessionStorage` lesen, auch eins aus einer XSS-Lücke. Besser: Sitzung im `HttpOnly`-Cookie, Tokens beim Server (BFF). Sonst nur im Speicher.',
      },
    ],
  },
  {
    id: 'testing',
    title: 'Testing und Fehler',
    questions: [
      {
        id: 'component-provider-test',
        lesson: 'testing-grundlagen',
        kind: 'Fehlersuche',
        q: 'Die Komponente hat `providers: [StockStore]`. Warum nutzt der Test trotzdem den echten Store?',
        code: `const stub = { provide: StockStore,
  useValue: fake };
TestBed.configureTestingModule({
  providers: [stub],
});`,
        options: ['Die Komponente hat eigene `providers`', '`fake` muss eine Klasse sein', '`fake` braucht `inject()`', 'TestBed ignoriert `providers`'],
        answer: [0],
        explain:
          'Die Komponente holt den Store aus ihren eigenen `providers`, ein Stub im Testmodul erreicht sie nicht. Dafür gibt es `TestBed.overrideComponent(…, { set: { providers } })`.',
      },
      {
        id: 'expect-subscribe',
        lesson: 'async-tests',
        kind: 'Fehlersuche',
        q: '`tags$` liefert asynchron. Warum ist dieser Test immer grün?',
        code: `it('lädt drei Tags', () => {
  service.tags$.subscribe((tags) => {
    expect(tags.length).toBe(3);
  });
});`,
        options: ['`expect` läuft nach dem Ende', '`toBe` vergleicht falsch', '`subscribe` läuft nie', 'Es fehlt `TestBed`'],
        answer: [0],
        explain:
          'Der Runner wartet nur auf eine Promise. Das `expect` läuft nach dem Ende des Tests oder nie. Besser: Testfunktion `async`, dann `await firstValueFrom(service.tags$)`.',
      },
      {
        id: 'resource-errorhandler',
        lesson: 'error-handling',
        kind: 'Richtig oder falsch',
        q: 'Scheitert eine `httpResource()`, landet der Fehler beim globalen `ErrorHandler`.',
        options: TRUE_FALSE,
        answer: [1],
        explain:
          'Falsch. Ressourcen melden Fehler über `status()` und `error()`, nicht an den `ErrorHandler`. Die Komponente zeigt den Fehler und bietet `reload()` an.',
      },
      {
        id: 'ng8109',
        lesson: 'debugging',
        kind: 'Einfachauswahl',
        q: 'Der Build warnt mit NG8109. Was ist wahrscheinlich passiert?',
        options: [
          'Ein Signal steht ohne `()` in `{{ }}`',
          'Zur Laufzeit fehlt ein Provider',
          'Ein `track` hat doppelte Schlüssel',
          'Server- und Browser-DOM passen nicht',
        ],
        answer: [0],
        explain:
          'NG81xx sind Extended Diagnostics des Compilers, NG8109 meldet ein Signal in `{{ }}` ohne Aufruf. Codes mit NG0 kommen zur Laufzeit, etwa NG0201 oder NG0955.',
      },
    ],
  },
  {
    id: 'praxis',
    title: 'Architektur, Build, Praxis',
    questions: [
      {
        id: 'interface-token',
        lesson: 'design-patterns',
        kind: 'Fehlersuche',
        q: 'Warum funktioniert dieser Provider nicht?',
        code: `export interface OrderRepo {
  load(): Observable<Order[]>;
}
providers: [{
  provide: OrderRepo, useClass: ApiRepo,
}]`,
        options: ['Interfaces gibt es zur Laufzeit nicht', '`useClass` braucht `multi: true`', 'Repositories brauchen NgModules', 'Es fehlt `@Service()`'],
        answer: [0],
        explain:
          'TypeScript löscht Interfaces beim Kompilieren, sie können kein Token sein. Nimm eine abstrakte Klasse als Token und Vertrag.',
      },
      {
        id: 'eager-nach-update',
        lesson: 'migrationen',
        kind: 'Einfachauswahl',
        q: 'Nach `ng update` auf v22 steht in alten Komponenten `ChangeDetectionStrategy.Eager`. Warum?',
        options: ['Es hält das alte Verhalten fest', 'Eager ist der neue Standard', 'Die Migration ist fehlerhaft', 'Es schaltet Zone.js ein'],
        answer: [0],
        explain:
          'Seit v22 ist OnPush Standard. Die Migration schreibt `Eager` in Komponenten ohne Angabe, damit sie sich wie vorher verhalten. Entfernen erst, wenn die Komponente Signals nutzt.',
      },
      {
        id: 'currency',
        lesson: 'i18n',
        kind: 'Vorhersage',
        q: 'Die App läuft mit `LOCALE_ID` `de`. Was zeigt `{{ 12.5 | currency }}`?',
        options: ['12,50 $', '12,50 €', '$12.50', '12.5'],
        answer: [0],
        explain:
          "Die Locale bestimmt nur das Format. Die Währung ohne Code kommt aus `DEFAULT_CURRENCY_CODE`, ohne Einstellung immer `USD`. Gib `currency:'EUR'` an oder stell den Code einmal ein.",
      },
      {
        id: 'review',
        lesson: 'angular-best-practices',
        kind: 'Mehrfachauswahl',
        q: 'Welche Zeilen merkst du im Review einer neuen v22-Komponente an?',
        options: ['`standalone: true`', '`imports: [CommonModule]`', '`api = inject(Api)`', '`track o.id` im `@for`'],
        answer: [0, 1],
        explain:
          '`standalone: true` ist Standard und überflüssig. Statt `CommonModule` importierst du nur die Pipes und Direktiven, die das Template nutzt. `inject()` und `track o.id` sind modern.',
      },
    ],
  },
];

/**
 * Im Quelltext steht die richtige Antwort zuerst. Für die Anzeige wird jede Liste fest
 * (nicht zufällig, also gleich auf Server und Client) rotiert, damit die Position nichts verrät.
 * Richtig oder falsch behält seine Reihenfolge.
 */
let rotateIndex = 0;
for (const area of AREAS) {
  area.questions = area.questions.map((q) => {
    const shift = (rotateIndex++ * 3 + 1) % q.options.length;
    if (q.options === TRUE_FALSE || shift === 0) return q;
    const n = q.options.length;
    const to = (i: number) => (i + shift) % n;
    const options: string[] = new Array(n);
    q.options.forEach((opt, i) => {
      options[to(i)] = opt;
    });
    return { ...q, options, answer: q.answer.map(to).sort((a, b) => a - b) };
  });
}

const ALL = AREAS.flatMap((a) => a.questions.map((q) => ({ ...q, areaId: a.id, areaTitle: a.title })));
const FIRST_OF_AREA: Record<string, number> = Object.fromEntries(AREAS.map((a) => [a.id, ALL.findIndex((q) => q.areaId === a.id)]));
const SUMMARY = ALL.length;
const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));
const href = (lesson: string) => `/angular/${lesson}/`;

/** Mini-Markdown: `code` und *kursiv*. Nur für die festen Texte in dieser Datei. */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*[^*\s][^*]*\*)/).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 1) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function AngularFinalTest() {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [openArea, setOpenArea] = useState<string | null>(null);
  const posRef = useRef<HTMLParagraphElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  const isRight = (q: Question) => sameSet(picked[q.id] ?? [], q.answer);
  const focusLater = (el: () => HTMLElement | null) => window.setTimeout(() => el()?.focus(), 0);

  const go = (next: number, focus = true) => {
    const target = Math.max(0, Math.min(SUMMARY, next));
    setIndex(target);
    if (focus) focusLater(() => (target === SUMMARY ? summaryRef.current : posRef.current));
  };

  const choose = (q: Question, oi: number) => {
    const multiple = q.kind === 'Mehrfachauswahl';
    setPicked((p) => {
      const sel = p[q.id] ?? [];
      const next = !multiple ? [oi] : sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      return { ...p, [q.id]: next };
    });
  };

  const check = (q: Question) => {
    setChecked((c) => ({ ...c, [q.id]: true }));
    focusLater(() => feedbackRef.current);
  };

  const restart = () => {
    setPicked({});
    setChecked({});
    setOpenArea(null);
    go(0);
  };

  const checkedCount = ALL.filter((q) => checked[q.id]).length;
  const rightCount = ALL.filter((q) => checked[q.id] && isRight(q)).length;
  const current = index < SUMMARY ? ALL[index] : null;
  const selectId = `${baseId}-area`;

  return (
    <section className="card aft not-prose" aria-label="Abschlusstest Angular">
      <div className="aft-top">
        <label htmlFor={selectId} className="sr-only">
          Bereich wählen
        </label>
        <select
          id={selectId}
          className="aft-select"
          value={current ? current.areaId : 'summary'}
          onChange={(e) => go(e.target.value === 'summary' ? SUMMARY : FIRST_OF_AREA[e.target.value], false)}
        >
          {AREAS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
          <option value="summary">Auswertung</option>
        </select>
        <p ref={posRef} tabIndex={-1} className="aft-pos">
          {current ? (
            <>
              <span aria-hidden="true">
                {index + 1}/{ALL.length}
              </span>
              <span className="sr-only">
                Frage {index + 1} von {ALL.length}
              </span>
            </>
          ) : null}
        </p>
      </div>

      {current ? (
        <Fragment key={current.id}>
          <fieldset className="aft-fieldset">
            <legend className="aft-q">
              <span className="aft-kind">{current.kind}:</span> {rich(current.q)}
            </legend>
            {current.code && (
              <pre className="aft-code" tabIndex={0}>
                <code>{current.code}</code>
              </pre>
            )}
            <div className="aft-options">
              {current.options.map((opt, oi) => {
                const id = `${baseId}-${current.id}-o${oi}`;
                const sel = picked[current.id] ?? [];
                const isChecked = Boolean(checked[current.id]);
                const isPicked = sel.includes(oi);
                const isAnswer = current.answer.includes(oi);
                const state = !isChecked ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                // Nach dem Prüfen bleiben nur die eigene Wahl und die richtige Antwort sichtbar
                if (isChecked && !state) return null;
                return (
                  <label key={oi} htmlFor={id} className="quiz-option aft-option" data-state={state || undefined}>
                    <input
                      id={id}
                      type={current.kind === 'Mehrfachauswahl' ? 'checkbox' : 'radio'}
                      name={`${baseId}-${current.id}`}
                      checked={isPicked}
                      disabled={isChecked}
                      onChange={() => choose(current, oi)}
                    />
                    <span className="aft-opt">{rich(opt)}</span>
                    {state === 'right' && (
                      <span className="aft-mark aft-mark-good">
                        <Icon name="check" size={16} strokeWidth={2.5} />
                        <span className="sr-only">{isPicked ? 'richtig gewählt' : 'wäre richtig'}</span>
                      </span>
                    )}
                    {state === 'wrong' && (
                      <span className="aft-mark aft-mark-bad">
                        <Icon name="cross" size={16} strokeWidth={2.5} />
                        <span className="sr-only">deine Wahl, falsch</span>
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>

          {checked[current.id] && (
            <div ref={feedbackRef} tabIndex={-1} className={`quiz-feedback aft-feedback ${isRight(current) ? 'is-right' : 'is-wrong'}`}>
              <p>
                <strong>{isRight(current) ? 'Richtig.' : 'Nicht ganz.'}</strong> {rich(current.explain)}
              </p>
              <p className="aft-lesson">
                Lektion:{' '}
                <Link href={href(current.lesson)} title={TITLES[current.lesson]}>
                  {SHORT[current.lesson] ?? current.lesson}
                </Link>
              </p>
            </div>
          )}

          <div className="aft-nav">
            <button type="button" className="btn btn-ghost aft-btn" disabled={index === 0} onClick={() => go(index - 1)}>
              Zurück
            </button>
            {!checked[current.id] && (
              <button
                type="button"
                className="btn btn-primary aft-btn"
                disabled={(picked[current.id]?.length ?? 0) === 0}
                onClick={() => check(current)}
              >
                Prüfen
              </button>
            )}
            <button
              type="button"
              className={`btn aft-btn ${checked[current.id] ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => go(index + 1)}
            >
              {index === ALL.length - 1 ? 'Auswertung' : 'Weiter'}
            </button>
          </div>
        </Fragment>
      ) : (
        <div className="aft-summary">
          <h3 ref={summaryRef} tabIndex={-1} className="aft-summary-title">
            Auswertung
          </h3>
          <p className="aft-total" aria-live="polite">
            {checkedCount === 0 ? 'Noch keine Antwort geprüft.' : `${rightCount} von ${checkedCount} geprüften Fragen richtig.`}
          </p>
          <ul className="aft-areas">
            {AREAS.map((area) => {
              const done = area.questions.filter((q) => checked[q.id]);
              const ok = done.filter(isRight).length;
              const repeat = [...new Set(done.filter((q) => !isRight(q)).map((q) => q.lesson))];
              const score = done.length === 0 ? 'offen' : `${ok} von ${done.length}`;
              const listId = `${baseId}-rep-${area.id}`;
              const expanded = openArea === area.id;
              return (
                <li key={area.id} className="aft-area">
                  {repeat.length > 0 ? (
                    <button
                      type="button"
                      className="aft-row aft-row-btn"
                      aria-expanded={expanded}
                      aria-controls={expanded ? listId : undefined}
                      onClick={() => setOpenArea(expanded ? null : area.id)}
                    >
                      <span className="aft-area-name">{area.title}</span>
                      <span className="aft-score">{score}</span>
                      <Icon name="chevronDown" size={16} className={expanded ? 'aft-chev is-open' : 'aft-chev'} />
                    </button>
                  ) : (
                    <p className="aft-row">
                      <span className="aft-area-name">{area.title}</span>
                      <span className="aft-score">{score}</span>
                    </p>
                  )}
                  {repeat.length > 0 && expanded && (
                    <p id={listId} className="aft-repeat-box">
                      <span className="aft-repeat-label">Wiederholen:</span>{' '}
                      {repeat.map((l, i) => (
                        <Fragment key={l}>
                          {i > 0 && ' · '}
                          <Link href={href(l)} className="aft-repeat-link">
                            {SHORT[l] ?? TITLES[l] ?? l}
                          </Link>
                        </Fragment>
                      ))}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="aft-nav">
            <button type="button" className="btn btn-ghost aft-btn" onClick={() => go(ALL.length - 1)}>
              Zurück
            </button>
            <button type="button" className="btn btn-ghost aft-btn" disabled={checkedCount === 0} onClick={restart}>
              <Icon name="reset" size={16} /> Neu starten
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
