(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,255855,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(195219),e=a.i(946767);a.s(["default",0,function({lessonId:a}){let[f,g]=(0,c.useState)(!1);return(0,c.useEffect)(()=>{g((0,d.c)(a));let b=()=>g((0,d.c)(a));return window.addEventListener(d.G,b),()=>window.removeEventListener(d.G,b)},[a]),(0,b.jsxs)("button",{type:"button",onClick:()=>(0,d.F)(a,!f),className:`btn ${f?"btn-done":"btn-primary"}`,children:[(0,b.jsx)(e.f,{name:"check",size:18,strokeWidth:2.5}),f?(0,b.jsxs)(b.Fragment,{children:["Gelesen",(0,b.jsx)("span",{className:"sr-only",children:". Markierung entfernen"})]}):"Als gelesen markieren"]})}])},199955,a=>{var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(369028),f=a.i(946767);let g=(a,b)=>a.length===b.length&&a.every(a=>b.includes(a));a.s(["default",0,function({items:a,initial:h,onResult:i,onStateChange:j}){let k=(0,d.useId)(),[l,m]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.picked??[])),[n,o]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.checked??!1));(0,d.useEffect)(()=>{j?.(l,n)},[l,n,j]);let p=a.filter((a,b)=>n[b]&&g(l[b],a.answers)).length,q=n.filter(Boolean).length;return(0,b.jsxs)("div",{className:"quiz",children:[(0,b.jsx)("ol",{className:"flex flex-col gap-5",children:a.map((a,d)=>{let h=`${k}-q${d}`,j=n[d],p=g(l[d],a.answers);return(0,b.jsx)("li",{className:"card p-5 sm:p-6",children:(0,b.jsxs)("fieldset",{children:[(0,b.jsxs)("legend",{className:"mb-3 w-full text-[17px] leading-snug font-bold",children:[a.kind&&(0,b.jsx)("span",{className:"quiz-kind",children:a.kind}),(0,b.jsxs)("span",{className:"mr-2 text-fg-soft tabular-nums",children:[d+1,"."]}),(0,b.jsx)("span",{className:"quiz-q",dangerouslySetInnerHTML:{__html:a.questionHtml}}),a.multiple&&(0,b.jsx)("span",{className:"mt-1 block text-[14px] font-normal text-fg-soft",children:"Mehrere Antworten können richtig sein."})]}),a.codeHtml&&(0,b.jsx)("div",{className:"mb-4",children:(0,b.jsx)(e.CodeFrame,{children:(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.codeHtml}})})}),(0,b.jsx)("div",{className:"flex flex-col gap-2",children:a.optionsHtml.map((c,e)=>{let g=`${h}-o${e}`,i=l[d].includes(e),k=a.answers.includes(e),n=j?k?"right":i?"wrong":"":"";return(0,b.jsxs)("label",{htmlFor:g,className:"quiz-option","data-state":n||void 0,children:[(0,b.jsx)("input",{id:g,type:a.multiple?"checkbox":"radio",name:h,checked:i,disabled:j,onChange:()=>{let b;return b=a.multiple,m(a=>a.map((a,c)=>c!==d?a:b?a.includes(e)?a.filter(a=>a!==e):[...a,e]:[e]))}}),(0,b.jsx)("span",{className:"quiz-opt flex-1",dangerouslySetInnerHTML:{__html:c}}),"right"===n&&(0,b.jsxs)("span",{className:"verdict verdict-good",children:[(0,b.jsx)(f.f,{name:"check",size:16,strokeWidth:2.5})," ",i?"Richtig":"Wäre richtig"]}),"wrong"===n&&(0,b.jsxs)("span",{className:"verdict verdict-bad",children:[(0,b.jsx)(f.f,{name:"cross",size:16,strokeWidth:2.5})," Deine Wahl"]})]},e)})}),(0,b.jsxs)("div",{className:"mt-4 flex flex-wrap items-center gap-3",children:[!j&&(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",disabled:0===l[d].length,onClick:()=>{o(a=>a.map((a,b)=>b===d||a)),i?.(d,p)},children:"Antwort prüfen"}),(0,b.jsx)("div",{role:"status",className:"w-full",children:j&&(0,b.jsxs)("div",{className:`quiz-feedback rich ${p?"is-right":"is-wrong"}`,children:[(0,b.jsx)("p",{children:(0,b.jsx)("strong",{children:p?"Richtig.":"Nicht ganz."})}),(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.explanationHtml}}),a.source&&(0,b.jsxs)("p",{children:["Mehr dazu in der Lektion ",(0,b.jsx)(c.default,{href:a.source.href,children:a.source.title}),"."]})]})})]})]})},d)})}),(0,b.jsxs)("div",{className:"mt-5 flex flex-wrap items-center justify-between gap-3",children:[(0,b.jsx)("p",{className:"text-[15px] text-fg-soft","aria-live":"polite",children:0===q?`${a.length} Fragen. W\xe4hle eine Antwort und pr\xfcfe sie.`:`${p} von ${q} gepr\xfcften Fragen richtig.`}),q>0&&(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost",onClick:()=>{m(a.map(()=>[])),o(a.map(()=>!1))},children:[(0,b.jsx)(f.f,{name:"reset",size:16})," Test zurücksetzen"]})]})]})}])},126738,a=>{var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(946767);let f={"signals-grundlagen":"Signals: signal(), computed() und Abhängigkeiten","effects-linked-signal":"effect(), linkedSignal() und wann was","change-detection":"Change Detection verstehen: Eager, OnPush und Auslöser","control-flow":"Built-in Control Flow: @if, @for und @switch","inputs-outputs":"Inputs und Outputs: input(), output() und model()","injector-hierarchie":"Injector-Hierarchie, Scopes und DI-Fehler","render-hooks-cleanup":"afterNextRender, afterEveryRender, DestroyRef und Cleanup","higher-order-mapping":"switchMap, mergeMap, concatMap und exhaustMap",subjects:"Subject, BehaviorSubject, ReplaySubject und Multicasting","reactive-forms":"Reactive Forms: FormControl, FormGroup, FormArray und Typen","guards-resolver":"Guards, Resolver, UrlTree und Lazy Loading","defer-views":"Deferrable Views: @defer und seine Trigger"},g=[{id:"computed",topic:"computed",question:"Wie oft steht „rechne“ in der Konsole?",code:`count = signal(1);
double = computed(() => {
  console.log('rechne'); // nur zum Z\xe4hlen
  return this.count() * 2;
});
// bisher hat niemand double() gelesen
this.count.set(2);
this.count.set(3);
console.log(this.double(), this.double());`,options:["Gar nicht","Einmal","Zweimal","Viermal"],answer:1,explain:"`computed()` ist lazy und memoized: `set()` rechnet nichts. Das erste Lesen rechnet einmal (6), das zweite nimmt den gemerkten Wert.",lesson:"signals-grundlagen",anchor:"computed-abgeleitete-werte"},{id:"effect",topic:"effect",question:"Der Startlauf ist vorbei. Was loggt ein Klick auf pick()?",code:`filter = signal('alle');
constructor() {
  effect(() => console.log('E', this.filter()));
}
pick() { // (click)="pick()"
  this.filter.set('jacken');
  this.filter.set('schuhe');
  console.log('H', this.filter());
}`,options:["H schuhe, dann E schuhe","E jacken, E schuhe, H schuhe","H schuhe, E jacken, E schuhe","Nur H schuhe"],answer:0,explain:"`set()` ändert den Wert sofort, führt den Effect aber nicht aus. Er ist nur vorgemerkt und läuft später in der Change Detection, einmal mit dem letzten Wert.",lesson:"effects-linked-signal",anchor:"wann-läuft-ein-effect"},{id:"linked",topic:"linked",question:"Was zeigt das Template nach Schritt 2?",code:`list = signal(['Jacke', 'Schal', 'M\xfctze']);
selected = linkedSignal(() => this.list()[0]);
// Template: {{ selected() }}

// 1. Klick auf Schal
this.selected.set('Schal');
// 2. neuer Filter
this.list.set(['Mantel', 'Schal']);`,options:["Schal","Mantel","Jacke","Fehler: kein set() erlaubt"],answer:1,explain:"Die Kurzform rechnet neu, sobald die Quelle sich ändert, und überschreibt die eigene Wahl. Behalten geht mit der Langform: `source` und `computation(list, previous)`.",lesson:"effects-linked-signal",anchor:"schritt-6-die-wahl-behalten"},{id:"zoneless",topic:"Zoneless",question:"Angular 22, Standard-Setup. Was steht nach der Antwort da?",code:`@Component({
  selector: 'app-status',
  template: \`<p>Status: {{ status }}</p>\`,
})
export class Status {
  status = 'l\xe4dt';
  constructor() {
    fetch('/api/status')
      .then(() => (this.status = 'bereit'));
  }
}`,options:["Status: lädt","Status: bereit","Fehler NG0100","Erst lädt, dann bereit"],answer:0,explain:"Seit v21 zoneless: Ein Feld meldet nichts, also plant niemand einen Lauf. Fix: `status = signal('lädt')` und `status.set('bereit')`, im Template `status()`.",lesson:"change-detection",anchor:"schritt-2-ein-wert-aus-einem-timer"},{id:"onpush",topic:"OnPush",question:"Was zeigt der Eintrag nach dem Klick auf „+1 Milch“?",code:`// Template Dashboard:
// <button (click)="more()">+1 Milch</button>
// <app-liste [items]="items()" />
items = signal([{ name: 'Milch', qty: 1 }]);
more() {
  this.items()[0].qty++;
}
// Liste und Eintrag: OnPush
// Eintrag zeigt {{ item().qty }}`,options:["Weiter 1","2","Erst 1, dann 2","Fehler NG0100"],answer:0,explain:"Gleiches Array, gleiches Objekt: Per `Object.is` ist `[items]` nicht neu, die OnPush-Liste wird übersprungen. Fix: `items.update(l => l.map(…))` mit neuen Objekten.",lesson:"change-detection",anchor:"schritt-5-onpush-und-inputs-mutation-oder-neue-referenz"},{id:"track",topic:"@for track",question:"Zeile 1 hat die Notiz „dringend“. Wo steht sie nach dem Sortieren?",code:`@for (task of sorted(); track $index) {
  <li>
    {{ task.title }}
    <input placeholder="Notiz" />
  </li>
}
<!-- Zeile 1: „Bad putzen“, Notiz getippt.
     Dann wird umgekehrt sortiert. -->`,options:["Weiter bei „Bad putzen“","In Zeile 1, andere Aufgabe","Nirgends, sie ist weg","Build-Fehler"],answer:1,explain:"Der Schlüssel ist die Position: Zeile 1 bleibt Zeile 1 samt Eingabe, nur der Text wechselt. Fix: `track task.id`, dann wandert die Zeile mit ihrer Aufgabe.",lesson:"control-flow",anchor:"index-itemid-oder-item"},{id:"if-as",topic:"@if",question:"unread() ist geladen und liefert 0. Was steht da?",code:`@if (unread(); as n) {
  <span>{{ n }} neu</span>
} @else {
  <span>L\xe4dt …</span>
}`,options:["0 neu","Lädt …","Nichts","Fehler: as nur mit async"],answer:1,explain:"`@if` prüft auf truthy, und 0 ist falsy. `as` merkt sich nur das Ergebnis. Fix: ausdrücklich prüfen, z.B. `@if (unread() !== null)`.",lesson:"control-flow",anchor:"das-ergebnis-merken-mit-as"},{id:"required",topic:"input()",question:"Was passiert beim Erstellen der Komponente?",code:`export class PriceTag {
  readonly amount = input.required<number>();
  readonly label: string;

  constructor() {
    this.label = this.amount() + ' €';
  }
}
// Eltern: <app-price-tag [amount]="12" />`,options:["Label „12 €“","Label „undefined €“","Laufzeitfehler NG0950","Build-Fehler"],answer:2,explain:"Inputs setzt Angular erst nach dem Konstruktor. Liest du einen Pflicht-Input zu früh, wirft er NG0950. Fix: `label = computed(() => this.amount() + ' €')`.",lesson:"inputs-outputs",anchor:"signal-inputs-mit-input"},{id:"scope",topic:"DI-Scope",question:"Chart 1 ruft zoom.level.set(3) auf. Was zeigen beide Charts?",code:`@Component({
  selector: 'app-chart',
  providers: [ZoomState],
  template: \`Zoom {{ zoom.level() }}\`,
})
export class Chart {
  protected zoom = inject(ZoomState);
}
// ZoomState hat level = signal(1)
// Seite: <app-chart /> <app-chart />`,options:["Zoom 3 und Zoom 3","Zoom 3 und Zoom 1","Zoom 1 und Zoom 1","Fehler NG0201"],answer:1,explain:"Steht ein Service in `providers` der Komponente, bekommt jede Instanz ihren eigenen. Ohne diesen Eintrag (Service in root) teilten beide Charts einen Zoom.",lesson:"injector-hierarchie",anchor:"komponenten-scope-zustand-pro-widget"},{id:"context",topic:"inject()",question:"Was passiert beim Klick auf „Tracken“?",code:`export class Catalog {
  category = signal('alle');
  private analytics = inject(Analytics);

  startTracking() { // (click)="startTracking()"
    effect(() =>
      this.analytics.track(this.category()));
  }
}`,options:["Läuft bei jeder Änderung","Fehler NG0203","Läuft genau einmal","Nichts, ohne Fehler"],answer:1,explain:"`effect()` holt seinen Injector per `inject()`. In einer Methode gibt es keinen Injection Context. Fix: im Konstruktor anlegen oder `{ injector: this.injector }` mitgeben.",lesson:"effects-linked-signal",anchor:"effect-in-einer-methode"},{id:"ssr-hooks",topic:"Lifecycle",question:"Beim Server-Rendering: Was steht in der Konsole des Servers?",code:`export class MapView {
  constructor() {
    console.log('A');
    afterNextRender(() => console.log('B'));
  }
  ngOnInit() { console.log('C'); }
  ngAfterViewInit() { console.log('D'); }
}`,options:["A, C, D","A, C, D, B","A, B, C, D","Nur A"],answer:0,explain:"Lifecycle Hooks laufen auch auf dem Server, Render-Hooks nur im Browser. Im Browser käme B zuletzt: erst die Change Detection mit C und D, dann das Rendern.",lesson:"render-hooks-cleanup",anchor:"afternextrender-und-aftereveryrender"},{id:"search",topic:"RxJS",question:"Die Suche zeigt manchmal alte Treffer. Welche Korrektur passt am besten?",code:`results$ = this.query$.pipe(
  debounceTime(300),
  mergeMap((q) => this.api.search(q)),
);
// „an“: Antwort braucht 800 ms
// „ang“ kurz danach: Antwort nach 200 ms`,options:["switchMap statt mergeMap","concatMap statt mergeMap","exhaustMap statt mergeMap","debounceTime(1000)"],answer:0,explain:"mergeMap reicht jede Antwort weiter, die langsame alte kommt zuletzt. switchMap bricht den alten Request ab. concatMap zeigt erst die alten Treffer, exhaustMap ignoriert „ang“, längeres Warten macht den Fehler nur seltener.",lesson:"higher-order-mapping",anchor:"mergemap-für-die-suche"},{id:"async",topic:"async",question:"lots$ kommt aus http.get(). Wie viele Requests schickt die Seite?",code:`<h2>{{ (lots$ | async)?.length }} Parkh\xe4user</h2>
@if (lots$ | async; as lots) {
  <app-lot-list [lots]="lots" />
}`,options:["Einen","Zwei","Keinen, kein subscribe()","Einen pro Parkhaus"],answer:1,explain:"Jede `async`-Pipe ist ein eigenes Abo, und HttpClient ist cold: jedes Abo, ein Request. Fix: einmal lesen mit `@let lots = lots$ | async;` oder `toSignal()`.",lesson:"subjects",anchor:"schritt-7-im-template-nur-einmal-lesen"},{id:"forms",topic:"Forms",question:"Niemand hat getippt. Welche Werte haben dirty und valid?",code:`email = new FormControl('', {
  nonNullable: true,
  validators: [Validators.required],
});

ngOnInit() {
  // Wert aus dem Profil
  this.email.setValue('ana@example.org');
}`,options:["dirty true, valid true","dirty false, valid true","dirty false, valid false","dirty true, valid false"],answer:1,explain:"dirty heißt: vom Nutzer in der Oberfläche geändert, Code zählt nicht. Nach `setValue()` stehen Wert und Status sofort fest, `required` ist erfüllt.",lesson:"reactive-forms",anchor:"value-getrawvalue-und-der-status"},{id:"guards",topic:"Router",question:"adminMatch liefert false. Was passiert beim Aufruf von /admin?",code:`{
  path: 'admin',
  canMatch: [adminMatch],
  canActivate: [adminGuard],
  resolve: { stats: statsResolver },
  loadChildren: () => import('./admin.routes'),
},
{ path: '**', component: NotFound },`,options:["adminGuard läuft, dann Abbruch","Chunk lädt, dann Abbruch","Resolver läuft trotzdem","Nichts davon, NotFound"],answer:3,explain:"`canMatch` läuft beim Abgleich, vor `loadChildren`. Bei false prüft der Router die nächste Route. Guards und Resolver von admin laufen nicht, der Chunk lädt nicht.",lesson:"guards-resolver",anchor:"wo-guards-und-resolver-in-der-navigation-laufen"},{id:"defer",topic:"@defer",question:"Wann lädt der Code von SizeChart?",code:`<button #sizeBtn>Gr\xf6\xdfen</button>
@defer (on interaction(sizeBtn)) {
  <app-size-chart [sizes]="sizes()" />
}
<!-- weiter unten im selben Template -->
<app-size-chart [sizes]="sizes()" compact />`,options:["Beim Klick auf Größen","Im Leerlauf (on idle)","Sofort, mit der Seite","Gar nicht: Build-Fehler"],answer:2,explain:"Verzögerbar ist nur, was in derselben Datei nirgends außerhalb von `@defer` vorkommt. Sonst lädt Angular den Code eager mit der Seite, ohne Fehler. Der Block wartet trotzdem auf den Klick.",lesson:"defer-views",anchor:"die-komponente-kommt-auch-außerhalb-vor"}];function h(a){return a.split(/(`[^`]+`)/).map((a,c)=>a.startsWith("`")&&a.endsWith("`")&&a.length>1?(0,b.jsx)("code",{children:a.slice(1,-1)},c):(0,b.jsx)(d.Fragment,{children:a},c))}let i={picked:null,checked:!1};a.s(["VorhersageTrainer",0,function(){let a=(0,d.useId)(),[j,k]=(0,d.useState)(0),[l,m]=(0,d.useState)({}),n=(0,d.useRef)(null),o=(0,d.useRef)(null),p=g[j],q=l[p.id]??i,r=q.picked===p.answer,s=`${a}-${p.id}`,t=a=>m(b=>({...b,[p.id]:a}));return(0,b.jsxs)("section",{className:"ngvh card not-prose","aria-labelledby":`${a}-q`,"data-pagefind-ignore":!0,children:[(0,b.jsxs)("div",{className:"ngvh-head",children:[(0,b.jsxs)("label",{htmlFor:`${a}-sel`,className:"sr-only",children:["Aufgabe wählen (",g.length," Aufgaben)"]}),(0,b.jsx)("select",{id:`${a}-sel`,className:"ngvh-select",value:j,onChange:a=>k(Number(a.target.value)),children:g.map((a,c)=>(0,b.jsxs)("option",{value:c,children:[c+1,". ",a.topic]},a.id))}),(0,b.jsxs)("button",{type:"button",className:"ngvh-nav",disabled:0===j,onClick:()=>k(a=>a-1),children:[(0,b.jsx)(e.f,{name:"arrowLeft",size:16})," Zurück"]}),(0,b.jsxs)("button",{type:"button",className:"ngvh-nav",disabled:j===g.length-1,onClick:()=>k(a=>a+1),children:["Weiter ",(0,b.jsx)(e.f,{name:"arrowRight",size:16})]})]}),(0,b.jsxs)("h3",{id:`${a}-q`,className:"ngvh-q","aria-live":"polite",children:[(0,b.jsxs)("span",{className:"sr-only",children:["Aufgabe ",j+1," von ",g.length,":"," "]}),p.question]}),(0,b.jsx)("pre",{className:"ngvh-pre",tabIndex:0,children:(0,b.jsx)("code",{children:p.code})}),q.checked?(0,b.jsxs)("div",{ref:n,tabIndex:-1,className:`quiz-feedback ngvh-feedback ${r?"is-right":"is-wrong"}`,children:[(0,b.jsxs)("p",{className:"ngvh-verdict",children:[(0,b.jsxs)("span",{className:`verdict ${r?"verdict-good":"verdict-bad"}`,children:[(0,b.jsx)(e.f,{name:r?"check":"cross",size:16,strokeWidth:2.5})," ",r?"Richtig.":"Nicht ganz."]})," ","Antwort: ",(0,b.jsx)("strong",{children:h(p.options[p.answer])})]}),(0,b.jsx)("p",{children:h(p.explain)}),(0,b.jsxs)("p",{className:"ngvh-foot",children:[(0,b.jsxs)("span",{children:["Lektion: ",(0,b.jsx)(c.default,{href:`/angular/${p.lesson}/#${p.anchor}`,children:f[p.lesson]})]}),(0,b.jsxs)("button",{type:"button",className:"ngvh-retry",onClick:()=>{t(i),window.setTimeout(()=>o.current?.focus(),0)},children:[(0,b.jsx)(e.f,{name:"reset",size:14})," Nochmal"]})]})]}):(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("fieldset",{className:"ngvh-options",children:[(0,b.jsx)("legend",{className:"sr-only",children:"Deine Antwort"}),p.options.map((a,c)=>{let d=`${s}-o${c}`;return(0,b.jsxs)("label",{htmlFor:d,className:"quiz-option ngvh-option",children:[(0,b.jsx)("input",{ref:0===c?o:void 0,id:d,type:"radio",name:s,checked:q.picked===c,onChange:()=>t({picked:c,checked:!1})}),(0,b.jsx)("span",{children:h(a)})]},c)})]}),(0,b.jsx)("button",{type:"button",className:"btn btn-primary ngvh-check",disabled:null===q.picked,onClick:()=>{null!==q.picked&&(t({...q,checked:!0}),window.setTimeout(()=>n.current?.focus(),0))},children:"Antwort prüfen"})]})]})}])},369028,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767);function e({children:a,label:f}){let g=(0,c.useRef)(null),[h,i]=(0,c.useState)(!1);return(0,b.jsxs)("div",{ref:g,className:"code-frame",children:[(0,b.jsxs)("div",{className:"code-frame-bar",children:[f&&(0,b.jsx)("p",{className:"code-frame-label",children:f}),(0,b.jsxs)("button",{type:"button",className:"code-copy",onClick:async()=>{let a=g.current?.querySelector("pre"),b=a?.textContent??"";if(a?.querySelector(".twoslash-meta-line")){let c=a.cloneNode(!0);c.querySelectorAll(".twoslash-meta-line").forEach(a=>a.remove()),b=(c.textContent??"").replace(/\n{3,}/g,"\n\n")}try{await navigator.clipboard.writeText(b),i(!0),window.setTimeout(()=>i(!1),1600)}catch{}},children:[(0,b.jsx)(d.f,{name:h?"check":"copy",size:14,strokeWidth:2.2}),h?"Kopiert":"Kopieren",f&&(0,b.jsxs)("span",{className:"sr-only",children:[" (",f,")"]})]}),(0,b.jsx)("span",{className:"sr-only",role:"status",children:h?"Code in die Zwischenablage kopiert":""})]}),a]})}a.s(["CodeFrame",0,e,"MdxPre",0,function(a){return(0,b.jsx)(e,{children:(0,b.jsx)("pre",{...a})})}])},243097,a=>{var b=a.i(271645),c=a.i(195219);a.s(["RememberLesson",0,function(a){let{id:d,href:e,title:f,topicTitle:g}=a;return(0,b.useEffect)(()=>{(0,c.J)({id:d,href:e,title:f,topicTitle:g})},[d,e,f,g]),null}])},922871,a=>{var b=a.i(843476),c=a.i(271645);a.s(["ScrollTable",0,function(a){let d=(0,c.useRef)(null),[e,f]=(0,c.useState)(!1),[g,h]=(0,c.useState)("Tabelle");return(0,c.useEffect)(()=>{let a=d.current;if(!a)return;let b=a=>[...a.querySelectorAll("thead th")].map(a=>a.textContent?.trim()).filter(Boolean).join(", "),c=b(a);if(c){let d=[...document.querySelectorAll(".table-scroll")].filter(a=>b(a)===c),e=d.indexOf(a)+1;h(`Tabelle: ${c}${d.length>1?` (${e} von ${d.length})`:""}`)}let e=()=>f(a.scrollWidth>a.clientWidth+1);e();let g=new ResizeObserver(e);return g.observe(a),a.firstElementChild&&g.observe(a.firstElementChild),()=>g.disconnect()},[]),(0,b.jsx)("div",{ref:d,className:"table-scroll",...e?{tabIndex:0,role:"region","aria-label":`${g} (waagerecht scrollbar)`}:{},children:(0,b.jsx)("table",{...a})})}])},723438,a=>{var b=a.i(843476),c=a.i(271645);let d={1:{name:"Grundlagen",note:"Pflicht: Das musst du verstanden haben."},2:{name:"Vertiefung",note:"Wie es technisch funktioniert."},3:{name:"In der Praxis",note:"So setzt du es in echten Anwendungen ein."},4:{name:"Fortgeschritten",note:"Optional: Expertenwissen und Spezialfälle."}};a.s(["Toc",0,function({items:a}){let e=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let a=[...e.current?.querySelectorAll("[data-toc]")??[]],b=a.map(a=>document.getElementById(a.dataset.toc??"")).filter(a=>!!a);if(!b.length)return;let c=new Map,d=new IntersectionObserver(d=>{d.forEach(a=>c.set(a.target.id,a.isIntersecting));let e=b.find(a=>c.get(a.id));e&&a.forEach(a=>{a.dataset.toc===e.id?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current")})},{rootMargin:"-80px 0px -65% 0px"});return b.forEach(a=>d.observe(a)),()=>d.disconnect()},[a]),(0,b.jsx)("ul",{ref:e,className:"toc flex flex-col text-[14px]",children:a.map((c,e)=>{let f=c.stufe&&c.stufe!==a[e-1]?.stufe?c.stufe:null;return(0,b.jsxs)("li",{children:[f&&(0,b.jsxs)("span",{className:"toc-stufe","data-stufe":f,children:[f," ",d[f].name]}),(0,b.jsx)("a",{href:`#${c.slug}`,"data-toc":c.slug,children:c.text})]},c.slug)})})}],723438)}]);})()