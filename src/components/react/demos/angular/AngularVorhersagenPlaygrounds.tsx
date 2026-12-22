'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/ng-angular-vorhersagen.css';

/*
 * Vorhersage-Training für angular/angular-vorhersagen.
 * Hier läuft kein Angular, und eingegebener Code wird nie ausgeführt: Die Aufgaben sind feste Daten.
 * Jedes erwartete Ergebnis steht in einer Lektion dieses Kurses (Kommentar „Quelle“ an jeder Aufgabe)
 * und dort mit der Primärquelle belegt (angular.dev, Angular-Quellcode 22.3, rxjs.dev).
 * Keine Punkte, kein Timer, nichts wird gespeichert.
 */

interface Task {
  id: string;
  /** Kurzes Thema für die Auswahlliste, höchstens 10 Zeichen */
  topic: string;
  question: string;
  code: string;
  options: string[];
  answer: number;
  /** Warum, und wie die Korrektur aussieht. Mini-Markdown: `code` */
  explain: string;
  lesson: string;
  anchor: string;
}

const LESSONS: Record<string, string> = {
  'signals-grundlagen': 'Signals: signal(), computed() und Abhängigkeiten',
  'effects-linked-signal': 'effect(), linkedSignal() und wann was',
  'change-detection': 'Change Detection verstehen: Eager, OnPush und Auslöser',
  'control-flow': 'Built-in Control Flow: @if, @for und @switch',
  'inputs-outputs': 'Inputs und Outputs: input(), output() und model()',
  'injector-hierarchie': 'Injector-Hierarchie, Scopes und DI-Fehler',
  'render-hooks-cleanup': 'afterNextRender, afterEveryRender, DestroyRef und Cleanup',
  'higher-order-mapping': 'switchMap, mergeMap, concatMap und exhaustMap',
  subjects: 'Subject, BehaviorSubject, ReplaySubject und Multicasting',
  'reactive-forms': 'Reactive Forms: FormControl, FormGroup, FormArray und Typen',
  'guards-resolver': 'Guards, Resolver, UrlTree und Lazy Loading',
  'defer-views': 'Deferrable Views: @defer und seine Trigger',
};

export const TASKS: Task[] = [
  {
    // Quelle: signals-grundlagen, „computed(): abgeleitete Werte“ (lazy und memoized, laut angular.dev/guide/signals)
    id: 'computed',
    topic: 'computed',
    question: 'Wie oft steht „rechne“ in der Konsole?',
    code: `count = signal(1);
double = computed(() => {
  console.log('rechne'); // nur zum Zählen
  return this.count() * 2;
});
// bisher hat niemand double() gelesen
this.count.set(2);
this.count.set(3);
console.log(this.double(), this.double());`,
    options: ['Gar nicht', 'Einmal', 'Zweimal', 'Viermal'],
    answer: 1,
    explain:
      '`computed()` ist lazy und memoized: `set()` rechnet nichts. Das erste Lesen rechnet einmal (6), das zweite nimmt den gemerkten Wert.',
    lesson: 'signals-grundlagen',
    anchor: 'computed-abgeleitete-werte',
  },
  {
    // Quelle: effects-linked-signal, „Wann läuft ein Effect?“ (asynchron, mehrere set() = ein Lauf; angular.dev/guide/signals/effect)
    id: 'effect',
    topic: 'effect',
    question: 'Der Startlauf ist vorbei. Was loggt ein Klick auf pick()?',
    code: `filter = signal('alle');
constructor() {
  effect(() => console.log('E', this.filter()));
}
pick() { // (click)="pick()"
  this.filter.set('jacken');
  this.filter.set('schuhe');
  console.log('H', this.filter());
}`,
    options: ['H schuhe, dann E schuhe', 'E jacken, E schuhe, H schuhe', 'H schuhe, E jacken, E schuhe', 'Nur H schuhe'],
    answer: 0,
    explain:
      '`set()` ändert den Wert sofort, führt den Effect aber nicht aus. Er ist nur vorgemerkt und läuft später in der Change Detection, einmal mit dem letzten Wert.',
    lesson: 'effects-linked-signal',
    anchor: 'wann-läuft-ein-effect',
  },
  {
    // Quelle: effects-linked-signal, Schritt 5 und 6 (Kurzform springt bei neuer Quelle zurück; angular.dev/guide/signals/linked-signal)
    id: 'linked',
    topic: 'linked',
    question: 'Was zeigt das Template nach Schritt 2?',
    code: `list = signal(['Jacke', 'Schal', 'Mütze']);
selected = linkedSignal(() => this.list()[0]);
// Template: {{ selected() }}

// 1. Klick auf Schal
this.selected.set('Schal');
// 2. neuer Filter
this.list.set(['Mantel', 'Schal']);`,
    options: ['Schal', 'Mantel', 'Jacke', 'Fehler: kein set() erlaubt'],
    answer: 1,
    explain:
      'Die Kurzform rechnet neu, sobald die Quelle sich ändert, und überschreibt die eigene Wahl. Behalten geht mit der Langform: `source` und `computation(list, previous)`.',
    lesson: 'effects-linked-signal',
    anchor: 'schritt-6-die-wahl-behalten',
  },
  {
    // Quelle: change-detection, Schritt 2 (Feld in Timer oder fetch().then() kommt zoneless nicht an; angular.dev/guide/zoneless)
    id: 'zoneless',
    topic: 'Zoneless',
    question: 'Angular 22, Standard-Setup. Was steht nach der Antwort da?',
    code: `@Component({
  selector: 'app-status',
  template: \`<p>Status: {{ status }}</p>\`,
})
export class Status {
  status = 'lädt';
  constructor() {
    fetch('/api/status')
      .then(() => (this.status = 'bereit'));
  }
}`,
    options: ['Status: lädt', 'Status: bereit', 'Fehler NG0100', 'Erst lädt, dann bereit'],
    answer: 0,
    explain:
      'Seit v21 zoneless: Ein Feld meldet nichts, also plant niemand einen Lauf. Fix: `status = signal(\'lädt\')` und `status.set(\'bereit\')`, im Template `status()`.',
    lesson: 'change-detection',
    anchor: 'schritt-2-ein-wert-aus-einem-timer',
  },
  {
    // Quelle: change-detection, Schritt 5 (Mutation: gleiche Referenz, OnPush-Liste übersprungen; angular.dev/best-practices/skipping-subtrees)
    id: 'onpush',
    topic: 'OnPush',
    question: 'Was zeigt der Eintrag nach dem Klick auf „+1 Milch“?',
    code: `// Template Dashboard:
// <button (click)="more()">+1 Milch</button>
// <app-liste [items]="items()" />
items = signal([{ name: 'Milch', qty: 1 }]);
more() {
  this.items()[0].qty++;
}
// Liste und Eintrag: OnPush
// Eintrag zeigt {{ item().qty }}`,
    options: ['Weiter 1', '2', 'Erst 1, dann 2', 'Fehler NG0100'],
    answer: 0,
    explain:
      'Gleiches Array, gleiches Objekt: Per `Object.is` ist `[items]` nicht neu, die OnPush-Liste wird übersprungen. Fix: `items.update(l => l.map(…))` mit neuen Objekten.',
    lesson: 'change-detection',
    anchor: 'schritt-5-onpush-und-inputs-mutation-oder-neue-referenz',
  },
  {
    // Quelle: control-flow, „$index, item.id oder item?“ (Zustand bleibt an der Position; angular.dev/guide/templates/control-flow)
    id: 'track',
    topic: '@for track',
    question: 'Zeile 1 hat die Notiz „dringend“. Wo steht sie nach dem Sortieren?',
    code: `@for (task of sorted(); track $index) {
  <li>
    {{ task.title }}
    <input placeholder="Notiz" />
  </li>
}
<!-- Zeile 1: „Bad putzen“, Notiz getippt.
     Dann wird umgekehrt sortiert. -->`,
    options: ['Weiter bei „Bad putzen“', 'In Zeile 1, andere Aufgabe', 'Nirgends, sie ist weg', 'Build-Fehler'],
    answer: 1,
    explain:
      'Der Schlüssel ist die Position: Zeile 1 bleibt Zeile 1 samt Eingabe, nur der Text wechselt. Fix: `track task.id`, dann wandert die Zeile mit ihrer Aufgabe.',
    lesson: 'control-flow',
    anchor: 'index-itemid-oder-item',
  },
  {
    // Quelle: control-flow, „Das Ergebnis merken mit as“ und Typische Fehler (0 ist falsy, @else erscheint)
    id: 'if-as',
    topic: '@if',
    question: 'unread() ist geladen und liefert 0. Was steht da?',
    code: `@if (unread(); as n) {
  <span>{{ n }} neu</span>
} @else {
  <span>Lädt …</span>
}`,
    options: ['0 neu', 'Lädt …', 'Nichts', 'Fehler: as nur mit async'],
    answer: 1,
    explain:
      '`@if` prüft auf truthy, und 0 ist falsy. `as` merkt sich nur das Ergebnis. Fix: ausdrücklich prüfen, z.B. `@if (unread() !== null)`.',
    lesson: 'control-flow',
    anchor: 'das-ergebnis-merken-mit-as',
  },
  {
    // Quelle: inputs-outputs, „Signal-Inputs mit input()“ (NG0950 beim Lesen im Konstruktor; Quellcode input_signal.ts)
    id: 'required',
    topic: 'input()',
    question: 'Was passiert beim Erstellen der Komponente?',
    code: `export class PriceTag {
  readonly amount = input.required<number>();
  readonly label: string;

  constructor() {
    this.label = this.amount() + ' €';
  }
}
// Eltern: <app-price-tag [amount]="12" />`,
    options: ['Label „12 €“', 'Label „undefined €“', 'Laufzeitfehler NG0950', 'Build-Fehler'],
    answer: 2,
    explain:
      'Inputs setzt Angular erst nach dem Konstruktor. Liest du einen Pflicht-Input zu früh, wirft er NG0950. Fix: `label = computed(() => this.amount() + \' €\')`.',
    lesson: 'inputs-outputs',
    anchor: 'signal-inputs-mit-input',
  },
  {
    // Quelle: injector-hierarchie, „Komponenten-Scope: Zustand pro Widget“ (jede Instanz eigene Service-Instanz)
    id: 'scope',
    topic: 'DI-Scope',
    question: 'Chart 1 ruft zoom.level.set(3) auf. Was zeigen beide Charts?',
    code: `@Component({
  selector: 'app-chart',
  providers: [ZoomState],
  template: \`Zoom {{ zoom.level() }}\`,
})
export class Chart {
  protected zoom = inject(ZoomState);
}
// ZoomState hat level = signal(1)
// Seite: <app-chart /> <app-chart />`,
    options: ['Zoom 3 und Zoom 3', 'Zoom 3 und Zoom 1', 'Zoom 1 und Zoom 1', 'Fehler NG0201'],
    answer: 1,
    explain:
      'Steht ein Service in `providers` der Komponente, bekommt jede Instanz ihren eigenen. Ohne diesen Eintrag (Service in root) teilten beide Charts einen Zoom.',
    lesson: 'injector-hierarchie',
    anchor: 'komponenten-scope-zustand-pro-widget',
  },
  {
    // Quelle: effects-linked-signal, Typische Fehler „effect() in einer Methode“ (NG0203; angular.dev/guide/di/dependency-injection-context)
    id: 'context',
    topic: 'inject()',
    question: 'Was passiert beim Klick auf „Tracken“?',
    code: `export class Catalog {
  category = signal('alle');
  private analytics = inject(Analytics);

  startTracking() { // (click)="startTracking()"
    effect(() =>
      this.analytics.track(this.category()));
  }
}`,
    options: ['Läuft bei jeder Änderung', 'Fehler NG0203', 'Läuft genau einmal', 'Nichts, ohne Fehler'],
    answer: 1,
    explain:
      '`effect()` holt seinen Injector per `inject()`. In einer Methode gibt es keinen Injection Context. Fix: im Konstruktor anlegen oder `{ injector: this.injector }` mitgeben.',
    lesson: 'effects-linked-signal',
    anchor: 'effect-in-einer-methode',
  },
  {
    // Quelle: render-hooks-cleanup, „afterNextRender und afterEveryRender“ (nur im Browser; Lifecycle Hooks auch auf dem Server)
    id: 'ssr-hooks',
    topic: 'Lifecycle',
    question: 'Beim Server-Rendering: Was steht in der Konsole des Servers?',
    code: `export class MapView {
  constructor() {
    console.log('A');
    afterNextRender(() => console.log('B'));
  }
  ngOnInit() { console.log('C'); }
  ngAfterViewInit() { console.log('D'); }
}`,
    options: ['A, C, D', 'A, C, D, B', 'A, B, C, D', 'Nur A'],
    answer: 0,
    explain:
      'Lifecycle Hooks laufen auch auf dem Server, Render-Hooks nur im Browser. Im Browser käme B zuletzt: erst die Change Detection mit C und D, dann das Rendern.',
    lesson: 'render-hooks-cleanup',
    anchor: 'afternextrender-und-aftereveryrender',
  },
  {
    // Quelle: higher-order-mapping, Typische Fehler „mergeMap für die Suche“ (+ exhaustMap/concatMap-Verhalten laut Cheatsheet; rxjs.dev)
    id: 'search',
    topic: 'RxJS',
    question: 'Die Suche zeigt manchmal alte Treffer. Welche Korrektur passt am besten?',
    code: `results$ = this.query$.pipe(
  debounceTime(300),
  mergeMap((q) => this.api.search(q)),
);
// „an“: Antwort braucht 800 ms
// „ang“ kurz danach: Antwort nach 200 ms`,
    options: ['switchMap statt mergeMap', 'concatMap statt mergeMap', 'exhaustMap statt mergeMap', 'debounceTime(1000)'],
    answer: 0,
    explain:
      'mergeMap reicht jede Antwort weiter, die langsame alte kommt zuletzt. switchMap bricht den alten Request ab. concatMap zeigt erst die alten Treffer, exhaustMap ignoriert „ang“, längeres Warten macht den Fehler nur seltener.',
    lesson: 'higher-order-mapping',
    anchor: 'mergemap-für-die-suche',
  },
  {
    // Quelle: subjects, Schritt 7 und httpclient „Zweimal abonniert, zweimal geladen“ (jedes Abo ein Request; angular.dev/guide/http/making-requests)
    id: 'async',
    topic: 'async',
    question: 'lots$ kommt aus http.get(). Wie viele Requests schickt die Seite?',
    code: `<h2>{{ (lots$ | async)?.length }} Parkhäuser</h2>
@if (lots$ | async; as lots) {
  <app-lot-list [lots]="lots" />
}`,
    options: ['Einen', 'Zwei', 'Keinen, kein subscribe()', 'Einen pro Parkhaus'],
    answer: 1,
    explain:
      'Jede `async`-Pipe ist ein eigenes Abo, und HttpClient ist cold: jedes Abo, ein Request. Fix: einmal lesen mit `@let lots = lots$ | async;` oder `toSignal()`.',
    lesson: 'subjects',
    anchor: 'schritt-7-im-template-nur-einmal-lesen',
  },
  {
    // Quelle: reactive-forms, „Was beim Tippen passiert“ (synchron) und „value, getRawValue und der Status“ (Code macht nicht dirty)
    id: 'forms',
    topic: 'Forms',
    question: 'Niemand hat getippt. Welche Werte haben dirty und valid?',
    code: `email = new FormControl('', {
  nonNullable: true,
  validators: [Validators.required],
});

ngOnInit() {
  // Wert aus dem Profil
  this.email.setValue('ana@example.org');
}`,
    options: ['dirty true, valid true', 'dirty false, valid true', 'dirty false, valid false', 'dirty true, valid false'],
    answer: 1,
    explain:
      'dirty heißt: vom Nutzer in der Oberfläche geändert, Code zählt nicht. Nach `setValue()` stehen Wert und Status sofort fest, `required` ist erfüllt.',
    lesson: 'reactive-forms',
    anchor: 'value-getrawvalue-und-der-status',
  },
  {
    // Quelle: guards-resolver, „Wo Guards und Resolver in der Navigation laufen“ und Schritt 6 (canMatch vor loadChildren)
    id: 'guards',
    topic: 'Router',
    question: 'adminMatch liefert false. Was passiert beim Aufruf von /admin?',
    code: `{
  path: 'admin',
  canMatch: [adminMatch],
  canActivate: [adminGuard],
  resolve: { stats: statsResolver },
  loadChildren: () => import('./admin.routes'),
},
{ path: '**', component: NotFound },`,
    options: ['adminGuard läuft, dann Abbruch', 'Chunk lädt, dann Abbruch', 'Resolver läuft trotzdem', 'Nichts davon, NotFound'],
    answer: 3,
    explain:
      '`canMatch` läuft beim Abgleich, vor `loadChildren`. Bei false prüft der Router die nächste Route. Guards und Resolver von admin laufen nicht, der Chunk lädt nicht.',
    lesson: 'guards-resolver',
    anchor: 'wo-guards-und-resolver-in-der-navigation-laufen',
  },
  {
    // Quelle: defer-views, Typische Fehler „Die Komponente kommt auch außerhalb vor“ (eager ohne Fehler; angular.dev/guide/templates/defer)
    id: 'defer',
    topic: '@defer',
    question: 'Wann lädt der Code von SizeChart?',
    code: `<button #sizeBtn>Größen</button>
@defer (on interaction(sizeBtn)) {
  <app-size-chart [sizes]="sizes()" />
}
<!-- weiter unten im selben Template -->
<app-size-chart [sizes]="sizes()" compact />`,
    options: ['Beim Klick auf Größen', 'Im Leerlauf (on idle)', 'Sofort, mit der Seite', 'Gar nicht: Build-Fehler'],
    answer: 2,
    explain:
      'Verzögerbar ist nur, was in derselben Datei nirgends außerhalb von `@defer` vorkommt. Sonst lädt Angular den Code eager mit der Seite, ohne Fehler. Der Block wartet trotzdem auf den Klick.',
    lesson: 'defer-views',
    anchor: 'die-komponente-kommt-auch-außerhalb-vor',
  },
];

/** Mini-Markdown: nur `code`. Nur für die festen Texte in dieser Datei. */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`)/).map((part, i) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 1 ? <code key={i}>{part.slice(1, -1)}</code> : <Fragment key={i}>{part}</Fragment>,
  );
}

interface State {
  picked: number | null;
  checked: boolean;
}

const EMPTY: State = { picked: null, checked: false };

/** Eine Aufgabe nach der anderen: Code lesen, Antwort wählen, prüfen, Begründung und Lektion sehen. */
export function VorhersageTrainer() {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [states, setStates] = useState<Record<string, State>>({});
  const feedbackRef = useRef<HTMLDivElement>(null);
  const firstOptionRef = useRef<HTMLInputElement>(null);

  const task = TASKS[index];
  const st = states[task.id] ?? EMPTY;
  const right = st.picked === task.answer;
  const name = `${baseId}-${task.id}`;

  const update = (next: State) => setStates((s) => ({ ...s, [task.id]: next }));

  const check = () => {
    if (st.picked === null) return;
    update({ ...st, checked: true });
    window.setTimeout(() => feedbackRef.current?.focus(), 0);
  };

  const retry = () => {
    update(EMPTY);
    window.setTimeout(() => firstOptionRef.current?.focus(), 0);
  };

  return (
    <section className="ngvh card not-prose" aria-labelledby={`${baseId}-q`} data-pagefind-ignore>
      <div className="ngvh-head">
        <label htmlFor={`${baseId}-sel`} className="sr-only">
          Aufgabe wählen ({TASKS.length} Aufgaben)
        </label>
        <select id={`${baseId}-sel`} className="ngvh-select" value={index} onChange={(e) => setIndex(Number(e.target.value))}>
          {TASKS.map((t, i) => (
            <option key={t.id} value={i}>
              {i + 1}. {t.topic}
            </option>
          ))}
        </select>
        <button type="button" className="ngvh-nav" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
          <Icon name="arrowLeft" size={16} /> Zurück
        </button>
        <button type="button" className="ngvh-nav" disabled={index === TASKS.length - 1} onClick={() => setIndex((i) => i + 1)}>
          Weiter <Icon name="arrowRight" size={16} />
        </button>
      </div>

      <h3 id={`${baseId}-q`} className="ngvh-q" aria-live="polite">
        <span className="sr-only">
          Aufgabe {index + 1} von {TASKS.length}:{' '}
        </span>
        {task.question}
      </h3>

      <pre className="ngvh-pre" tabIndex={0}>
        <code>{task.code}</code>
      </pre>

      {!st.checked ? (
        <>
          <fieldset className="ngvh-options">
            <legend className="sr-only">Deine Antwort</legend>
            {task.options.map((opt, oi) => {
              const id = `${name}-o${oi}`;
              return (
                <label key={oi} htmlFor={id} className="quiz-option ngvh-option">
                  <input
                    ref={oi === 0 ? firstOptionRef : undefined}
                    id={id}
                    type="radio"
                    name={name}
                    checked={st.picked === oi}
                    onChange={() => update({ picked: oi, checked: false })}
                  />
                  <span>{rich(opt)}</span>
                </label>
              );
            })}
          </fieldset>
          <button type="button" className="btn btn-primary ngvh-check" disabled={st.picked === null} onClick={check}>
            Antwort prüfen
          </button>
        </>
      ) : (
        <div ref={feedbackRef} tabIndex={-1} className={`quiz-feedback ngvh-feedback ${right ? 'is-right' : 'is-wrong'}`}>
          <p className="ngvh-verdict">
            <span className={`verdict ${right ? 'verdict-good' : 'verdict-bad'}`}>
              <Icon name={right ? 'check' : 'cross'} size={16} strokeWidth={2.5} /> {right ? 'Richtig.' : 'Nicht ganz.'}
            </span>{' '}
            Antwort: <strong>{rich(task.options[task.answer])}</strong>
          </p>
          <p>{rich(task.explain)}</p>
          <p className="ngvh-foot">
            <span>
              Lektion: <Link href={`/angular/${task.lesson}/#${task.anchor}`}>{LESSONS[task.lesson]}</Link>
            </span>
            <button type="button" className="ngvh-retry" onClick={retry}>
              <Icon name="reset" size={14} /> Nochmal
            </button>
          </p>
        </div>
      )}
    </section>
  );
}
