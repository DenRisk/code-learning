(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,90442,a=>{var b=a.i(43476),c=a.i(69028);function d(a){let b=[];for(let c of a.matchAll(/(#[0-9a-f]{3,8}\b)|(!important)|(-?\d*\.?\d+(?:[a-z%]+)?)|("[^"]*"|'[^']*')|([\w-]+(?=\())|([^\s\d!"'(),]+)|(\s+|[(),])/gi))c[1]?b.push(["tk-num",c[1]]):c[2]?b.push(["tk-at",c[2]]):c[3]?b.push(["tk-num",c[3]]):c[4]?b.push(["tk-str",c[4]]):c[5]?b.push(["tk-fn",c[5]]):c[6]?b.push(["tk-val",c[6]]):b.push(["tk-punct",c[0]]);return b}function e(a){let b=/^\s*/.exec(a)[0],c=a.slice(b.length),e=[["",b]];if(c.startsWith("/*"))return[...e,["tk-com",c]];if("}"===c||""===c)return[...e,["tk-punct",c]];let f=/^(@[\w-]+)(.*)$/.exec(c);if(f)return[...e,["tk-at",f[1]],...d(f[2])];if(c.endsWith("{")){let a=c.replace(/\s*\{$/,"");return[...e,["tk-sel",a],["tk-punct",c.slice(a.length)]]}let g=/^([\w-]+)(\s*:\s*)(.*?)(;?)(\s*\/\*.*\*\/)?$/.exec(c);return g?[...e,["tk-prop",g[1]],["tk-punct",g[2]],...d(g[3]),["tk-punct",g[4]],["tk-com",g[5]??""]]:[...e,["",c]]}function f(a){let b=[],c=!1;for(let d of a.matchAll(/(<!--.*?(?:-->|$)|<![^>]*>?)|(<\/?)([\w-]+)|([\w-:@]+)(=)("[^"]*")|([\w-]+)(?=[\s>/])|(\/?>)|([^<]+|<)/g))d[1]?b.push(["tk-com",d[1]]):d[2]?(b.push(["tk-punct",d[2]],["tk-tag",d[3]]),c=!0):d[4]&&c?b.push(["tk-attr",d[4]],["tk-punct",d[5]],["tk-str",d[6]]):d[7]&&c?b.push(["tk-attr",d[7]]):d[8]?(b.push(["tk-punct",d[8]]),c=!1):b.push(["",d[0]]);return b}a.s(["f",0,function({code:a,lang:d,label:g}){let h=a.replace(/\s+$/,"").split("\n"),i="css"===d?e:"html"===d?f:a=>[["",a]],j=h.map((a,c)=>(0,b.jsxs)("span",{className:"line",children:[i(a).map(([a,c],d)=>a?(0,b.jsx)("span",{className:a,children:c},d):c),c<h.length-1?"\n":""]},c));return(0,b.jsx)(c.CodeFrame,{label:g,children:(0,b.jsx)("pre",{className:"shiki pg-code",tabIndex:0,children:(0,b.jsx)("code",{children:j})})})}])},8709,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(46767),e=a.i(90442);a.s(["f",0,function({title:a,task:f,controls:g,preview:h,code:i=[],computed:j=[],result:k,note:l,onReset:m,aside:n,previewLabel:o="Vorschau"}){let p=(0,c.useId)();return(0,b.jsxs)("section",{className:"gb pg not-prose","aria-labelledby":`${p}-t`,"data-pagefind-ignore":!0,children:[(0,b.jsxs)("header",{className:"gb-head",children:[(0,b.jsxs)("div",{children:[(0,b.jsxs)("p",{className:"gb-kicker",children:[(0,b.jsx)(d.f,{name:"play",size:14,className:"fill-current"})," Playground"]}),(0,b.jsx)("h3",{id:`${p}-t`,className:"gb-title",children:a})]}),(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost pg-reset",onClick:m,children:[(0,b.jsx)(d.f,{name:"reset",size:16})," Zurücksetzen"]})]}),(0,b.jsx)("div",{className:"gb-task",children:f}),(0,b.jsxs)("div",{className:"pg-body",children:[(0,b.jsx)("div",{className:"pg-controls",role:"group","aria-label":"Einstellungen",children:g}),(0,b.jsxs)("div",{className:"pg-stage",children:[(0,b.jsx)("p",{className:"pg-stage-label","aria-hidden":"true",children:o}),h,n]})]}),(k||j.length>0)&&(0,b.jsxs)("div",{className:"pg-out",children:[j.length>0&&(0,b.jsxs)("div",{children:[(0,b.jsx)("h4",{className:"pg-sub",children:"Vom Browser berechnet"}),(0,b.jsx)("dl",{className:"pg-computed",children:j.map(a=>(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:a.label}),(0,b.jsxs)("dd",{children:[(0,b.jsx)("span",{className:"pg-num",children:a.value}),a.hint&&(0,b.jsx)("span",{className:"pg-hint",children:a.hint})]})]},a.label))})]}),k&&(0,b.jsxs)("div",{children:[(0,b.jsx)("h4",{className:"pg-sub",children:"Was passiert gerade?"}),(0,b.jsx)("div",{className:"pg-result",children:k})]})]}),i.length>0&&(0,b.jsx)("div",{className:"pg-code-list",children:i.map((a,c)=>(0,b.jsx)(e.f,{code:a.code,lang:a.lang,label:a.label??("css"===a.lang?"Aktuelles CSS":"Aktuelles HTML")},c))}),l&&(0,b.jsx)("p",{className:"pg-note",children:l})]})}])},30130,a=>{var b=a.i(43476),c=a.i(71645);a.s(["K",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("fieldset",{className:"pg-field",children:[(0,b.jsx)("legend",{className:"pg-field-head",children:a}),(0,b.jsx)("div",{className:"pg-seg",children:e.map(a=>(0,b.jsxs)("label",{className:"pg-seg-opt",children:[(0,b.jsx)("input",{type:"radio",name:g,value:a.value,checked:d===a.value,onChange:()=>f(a.value)}),(0,b.jsx)("span",{children:a.label})]},a.value))})]})},"d",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("label",{htmlFor:g,className:"pg-field-head",children:a}),(0,b.jsx)("select",{id:g,className:"pg-select",value:d,onChange:a=>f(a.target.value),children:e.map(a=>(0,b.jsx)("option",{value:a.value,children:a.label},a.value))})]})},"k",0,function({label:a,value:d,min:e,max:f,step:g=1,unit:h="",onChange:i}){let j=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsxs)("div",{className:"pg-field-head",children:[(0,b.jsx)("label",{htmlFor:j,children:a}),(0,b.jsxs)("output",{htmlFor:j,className:"pg-value",children:[d,h]})]}),(0,b.jsx)("input",{id:j,type:"range",className:"pg-range",min:e,max:f,step:g,value:d,"aria-valuetext":`${d}${h}`,onChange:a=>i(Number(a.target.value))})]})},"z",0,function({label:a,checked:d,onChange:e,hint:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field pg-toggle",children:[(0,b.jsx)("input",{id:g,type:"checkbox",role:"switch",checked:d,onChange:a=>e(a.target.checked)}),(0,b.jsxs)("label",{htmlFor:g,children:[(0,b.jsx)("span",{className:"pg-switch","aria-hidden":"true"}),(0,b.jsxs)("span",{children:[a,f&&(0,b.jsx)("span",{className:"pg-hint",children:f})]})]})]})}])},55855,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(95219),e=a.i(46767);a.s(["default",0,function({lessonId:a}){let[f,g]=(0,c.useState)(!1);return(0,c.useEffect)(()=>{g((0,d.c)(a));let b=()=>g((0,d.c)(a));return window.addEventListener(d.G,b),()=>window.removeEventListener(d.G,b)},[a]),(0,b.jsxs)("button",{type:"button",onClick:()=>(0,d.F)(a,!f),className:`btn ${f?"btn-done":"btn-primary"}`,children:[(0,b.jsx)(e.f,{name:"check",size:18,strokeWidth:2.5}),f?(0,b.jsxs)(b.Fragment,{children:["Gelesen",(0,b.jsx)("span",{className:"sr-only",children:". Markierung entfernen"})]}):"Als gelesen markieren"]})}])},99955,a=>{var b=a.i(43476),c=a.i(22016),d=a.i(71645),e=a.i(69028),f=a.i(46767);let g=(a,b)=>a.length===b.length&&a.every(a=>b.includes(a));a.s(["default",0,function({items:a,initial:h,onResult:i,onStateChange:j}){let k=(0,d.useId)(),[l,m]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.picked??[])),[n,o]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.checked??!1));(0,d.useEffect)(()=>{j?.(l,n)},[l,n,j]);let p=a.filter((a,b)=>n[b]&&g(l[b],a.answers)).length,q=n.filter(Boolean).length;return(0,b.jsxs)("div",{className:"quiz",children:[(0,b.jsx)("ol",{className:"flex flex-col gap-5",children:a.map((a,d)=>{let h=`${k}-q${d}`,j=n[d],p=g(l[d],a.answers);return(0,b.jsx)("li",{className:"card p-5 sm:p-6",children:(0,b.jsxs)("fieldset",{children:[(0,b.jsxs)("legend",{className:"mb-3 w-full text-[17px] leading-snug font-bold",children:[a.kind&&(0,b.jsx)("span",{className:"quiz-kind",children:a.kind}),(0,b.jsxs)("span",{className:"mr-2 text-fg-soft tabular-nums",children:[d+1,"."]}),(0,b.jsx)("span",{className:"quiz-q",dangerouslySetInnerHTML:{__html:a.questionHtml}}),a.multiple&&(0,b.jsx)("span",{className:"mt-1 block text-[14px] font-normal text-fg-soft",children:"Mehrere Antworten können richtig sein."})]}),a.codeHtml&&(0,b.jsx)("div",{className:"mb-4",children:(0,b.jsx)(e.CodeFrame,{children:(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.codeHtml}})})}),(0,b.jsx)("div",{className:"flex flex-col gap-2",children:a.optionsHtml.map((c,e)=>{let g=`${h}-o${e}`,i=l[d].includes(e),k=a.answers.includes(e),n=j?k?"right":i?"wrong":"":"";return(0,b.jsxs)("label",{htmlFor:g,className:"quiz-option","data-state":n||void 0,children:[(0,b.jsx)("input",{id:g,type:a.multiple?"checkbox":"radio",name:h,checked:i,disabled:j,onChange:()=>{let b;return b=a.multiple,m(a=>a.map((a,c)=>c!==d?a:b?a.includes(e)?a.filter(a=>a!==e):[...a,e]:[e]))}}),(0,b.jsx)("span",{className:"quiz-opt flex-1",dangerouslySetInnerHTML:{__html:c}}),"right"===n&&(0,b.jsxs)("span",{className:"verdict verdict-good",children:[(0,b.jsx)(f.f,{name:"check",size:16,strokeWidth:2.5})," ",i?"Richtig":"Wäre richtig"]}),"wrong"===n&&(0,b.jsxs)("span",{className:"verdict verdict-bad",children:[(0,b.jsx)(f.f,{name:"cross",size:16,strokeWidth:2.5})," Deine Wahl"]})]},e)})}),(0,b.jsxs)("div",{className:"mt-4 flex flex-wrap items-center gap-3",children:[!j&&(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",disabled:0===l[d].length,onClick:()=>{o(a=>a.map((a,b)=>b===d||a)),i?.(d,p)},children:"Antwort prüfen"}),(0,b.jsx)("div",{role:"status",className:"w-full",children:j&&(0,b.jsxs)("div",{className:`quiz-feedback rich ${p?"is-right":"is-wrong"}`,children:[(0,b.jsx)("p",{children:(0,b.jsx)("strong",{children:p?"Richtig.":"Nicht ganz."})}),(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.explanationHtml}}),a.source&&(0,b.jsxs)("p",{children:["Mehr dazu in der Lektion ",(0,b.jsx)(c.default,{href:a.source.href,children:a.source.title}),"."]})]})})]})]})},d)})}),(0,b.jsxs)("div",{className:"mt-5 flex flex-wrap items-center justify-between gap-3",children:[(0,b.jsx)("p",{className:"text-[15px] text-fg-soft","aria-live":"polite",children:0===q?`${a.length} Fragen. W\xe4hle eine Antwort und pr\xfcfe sie.`:`${p} von ${q} gepr\xfcften Fragen richtig.`}),q>0&&(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost",onClick:()=>{m(a.map(()=>[])),o(a.map(()=>!1))},children:[(0,b.jsx)(f.f,{name:"reset",size:16})," Test zurücksetzen"]})]})]})}])},54944,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(30130),e=a.i(8709),f=a.i(90442);function g({children:a}){return(0,b.jsx)("div",{className:"ngu-mini",children:a})}let h="Workspace (Wurzel)",i={v22:[{key:"angular-json",folder:h,name:"angular.json",tag:"geändert",change:"Neue Builder aus @angular/build (Standard seit v17, Paket seit v20 direkt).",purpose:"Die Konfiguration der CLI: welche Projekte es gibt und wie ng build, ng serve und ng test sie bauen.",code:`"architect": {
  "build": { "builder": "@angular/build:application" },
  "serve": { "builder": "@angular/build:dev-server" },
  "test":  { "builder": "@angular/build:unit-test" }
}`},{key:"package-json",folder:h,name:"package.json",tag:"geändert",change:"Kein zone.js mehr (zoneless seit v21), Vitest statt Karma.",purpose:"Die npm-Pakete und Skripte. npm start ruft ng serve auf.",code:`"scripts": {
  "start": "ng serve",
  "build": "ng build",
  "test": "ng test"
},
"dependencies": { "@angular/core": "…", "rxjs": "…" }`},{key:"tsconfig",folder:h,name:"tsconfig.json",purpose:"Die Basis-Einstellungen für TypeScript und den Angular-Compiler. Die anderen tsconfig-Dateien erben davon.",code:`"compilerOptions": { "target": "ES2022", "module": "preserve" },
"angularCompilerOptions": {
  "strictInjectionParameters": true,
  "strictInputAccessModifiers": true
}`},{key:"tsconfig-app",folder:h,name:"tsconfig.app.json",purpose:"TypeScript-Einstellungen für die App selbst. Tests (*.spec.ts) sind ausgeschlossen.",code:`{
  "extends": "./tsconfig.json",
  "include": ["src/**/*.ts"],
  "exclude": ["src/**/*.spec.ts"]
}`},{key:"tsconfig-spec",folder:h,name:"tsconfig.spec.json",tag:"geändert",change:"Typen von Vitest statt Jasmine.",purpose:"TypeScript-Einstellungen nur für die Unit-Tests.",code:`{
  "extends": "./tsconfig.json",
  "compilerOptions": { "types": ["vitest/globals"] },
  "include": ["src/**/*.d.ts", "src/**/*.spec.ts"]
}`},{key:"prettier",folder:h,name:".prettierrc",tag:"neu",change:"Kommt seit v21.2 in neue Workspaces.",purpose:"Einstellungen für den Code-Formatierer Prettier, mit eigenem Parser für Angular-Templates.",code:`{
  "printWidth": 100,
  "singleQuote": true,
  "overrides": [{ "files": "*.html", "options": { "parser": "angular" } }]
}`},{key:"favicon",folder:"public/",name:"favicon.ico",tag:"verschoben",change:"public/ ersetzt src/assets/ seit v18.",purpose:"Das Icon im Browser-Tab. Alles in public/ kopiert der Build unverändert in die Ausgabe. Im HTML schreibst du den Pfad ohne „public/“."},{key:"index",folder:"src/",name:"index.html",purpose:"Die einzige HTML-Seite. Die CLI fügt beim Bauen Skripte und CSS ein. <app-root> ist der Platz für die Wurzel-Komponente.",lang:"html",code:`<head>
  <base href="/">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <app-root></app-root>
</body>`},{key:"main",folder:"src/",name:"main.ts",tag:"geändert",change:"bootstrapApplication statt bootstrapModule.",purpose:"Der Einstiegspunkt. Er startet die App mit der Wurzel-Komponente und ihrer Konfiguration.",code:`import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));`},{key:"styles",folder:"src/",name:"styles.css",purpose:"Globale Styles für die ganze App. Komponenten-Styles stehen dagegen bei der Komponente.",code:"/* Globale Styles, z.B. Schrift und Farben */"},{key:"root-ts",folder:"src/app/",name:"app.ts",tag:"umbenannt",change:"Hieß app.component.ts. Kurze Namen erzeugt die CLI seit v20.",purpose:"Die Wurzel-Komponente App. Standalone: Sie importiert selbst, was ihr Template braucht.",code:`@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('my-app');
}`},{key:"root-html",folder:"src/app/",name:"app.html",tag:"umbenannt",change:"Hieß app.component.html.",purpose:"Das Template von App. Die CLI füllt es mit einer Platzhalterseite, die du ersetzt.",lang:"html",code:`<!-- Platzhalterseite der CLI … -->
<router-outlet />`},{key:"root-css",folder:"src/app/",name:"app.css",tag:"umbenannt",change:"Hieß app.component.css.",purpose:"Styles nur für App. Angular kapselt sie, sie wirken nicht auf andere Komponenten.",code:"/* leer: Styles nur für diese Komponente */"},{key:"root-spec",folder:"src/app/",name:"app.spec.ts",tag:"umbenannt",change:"Hieß app.component.spec.ts. Läuft jetzt mit Vitest.",purpose:"Ein Unit-Test für App. ng test führt ihn aus.",code:`describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App] })
      .compileComponents();
  });
  it('should create the app', () => { /* … */ });
});`},{key:"root-config",folder:"src/app/",name:"app.config.ts",tag:"ersetzt",change:"Ersetzt app.module.ts. Standalone ist bei ng new Standard seit v17.",purpose:"Die Konfiguration der App: eine Liste von Providern (Router, HTTP, …).",code:`export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
  ],
};`},{key:"routes",folder:"src/app/",name:"app.routes.ts",tag:"ersetzt",change:"Ersetzt app-routing.module.ts.",purpose:"Die Routen der App als einfaches Array.",code:`import { Routes } from '@angular/router';

export const routes: Routes = [];`}],v14:[{key:"angular-json",folder:h,name:"angular.json",tag:"geändert",change:"Builder aus @angular/build, webpack deprecated seit v22.",purpose:"Die Konfiguration der CLI, damals mit webpack-Buildern.",code:`"build": {
  "builder": "@angular-devkit/build-angular:browser",
  "options": { "main": "src/main.ts", "polyfills": "src/polyfills.ts" }
},
"test": { "builder": "@angular-devkit/build-angular:karma" }`},{key:"package-json",folder:h,name:"package.json",tag:"geändert",change:"Heute ohne zone.js und ohne Karma-Pakete.",purpose:"Die npm-Pakete und Skripte. Damals mit zone.js und Karma/Jasmine.",code:`"dependencies": { "@angular/core": "…", "zone.js": "…" },
"devDependencies": { "karma": "…", "jasmine-core": "…" }`},{key:"tsconfig",folder:h,name:"tsconfig.json",purpose:"Die Basis-Einstellungen für TypeScript und den Angular-Compiler.",code:`"compilerOptions": { "target": "es2020", … },
"angularCompilerOptions": { "strictTemplates": true, … }`},{key:"tsconfig-app",folder:h,name:"tsconfig.app.json",purpose:"TypeScript-Einstellungen für die App.",code:`{
  "extends": "./tsconfig.json",
  "files": ["src/main.ts", "src/polyfills.ts"]
}`},{key:"tsconfig-spec",folder:h,name:"tsconfig.spec.json",tag:"geändert",change:"Heute mit Vitest-Typen.",purpose:"TypeScript-Einstellungen für die Tests, damals mit Jasmine-Typen.",code:`"compilerOptions": { "types": ["jasmine"] },
"files": ["src/test.ts", "src/polyfills.ts"]`},{key:"browserslist",folder:h,name:".browserslistrc",tag:"entfällt",change:"Seit v15 nicht mehr in neuen Projekten.",purpose:"Für welche Browser der Build optimiert. Ohne die Datei gilt eine Standardliste der CLI.",code:`last 1 Chrome version
last 1 Firefox version
last 2 Safari major versions
Firefox ESR`},{key:"karma",folder:h,name:"karma.conf.js",tag:"entfällt",change:"Fehlt seit v15, seit v21 ist Vitest Standard.",purpose:"Konfiguration für Karma: Die Tests liefen in einem echten Chrome.",code:`module.exports = function (config) {
  config.set({
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    browsers: ['Chrome'],
  });
};`},{key:"favicon",folder:"src/",name:"favicon.ico",tag:"verschoben",change:"Liegt heute in public/.",purpose:"Das Icon im Browser-Tab. Damals direkt in src/ und einzeln in angular.json eingetragen."},{key:"index",folder:"src/",name:"index.html",purpose:"Die einzige HTML-Seite mit <app-root> als Platz für die Wurzel-Komponente.",lang:"html",code:`<body>
  <app-root></app-root>
</body>`},{key:"main",folder:"src/",name:"main.ts",tag:"geändert",change:"Heute bootstrapApplication mit einer Komponente.",purpose:"Der Einstiegspunkt. Er startet das Wurzel-Modul AppModule.",code:`if (environment.production) {
  enableProdMode();
}

platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.error(err));`},{key:"polyfills",folder:"src/",name:"polyfills.ts",tag:"entfällt",change:"Seit v15 weg. Zoneless (Standard seit v21) braucht gar kein zone.js.",purpose:"Lud zone.js. Zone.js meldete Angular jede asynchrone Aktion, damit es die Ansicht prüft.",code:"import 'zone.js';  // Included with Angular CLI."},{key:"test-ts",folder:"src/",name:"test.ts",tag:"entfällt",change:"Seit v15 nicht mehr in neuen Projekten.",purpose:"Startete die Testumgebung für Karma und suchte alle *.spec.ts-Dateien.",code:`getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);
const context = require.context('./', true, /\\.spec\\.ts$/);`},{key:"styles",folder:"src/",name:"styles.css",purpose:"Globale Styles für die ganze App.",code:"/* Globale Styles */"},{key:"root-ts",folder:"src/app/",name:"app.component.ts",tag:"umbenannt",change:"Heißt seit v20 in neuen Projekten app.ts, die Klasse App.",purpose:"Die Wurzel-Komponente. Damals nicht standalone: Sie gehörte zu AppModule.",code:`@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'my-app';
}`},{key:"root-html",folder:"src/app/",name:"app.component.html",tag:"umbenannt",change:"Heute app.html.",purpose:"Das Template der Wurzel-Komponente.",lang:"html",code:`<!-- Platzhalterseite der CLI … -->
<router-outlet></router-outlet>`},{key:"root-css",folder:"src/app/",name:"app.component.css",tag:"umbenannt",change:"Heute app.css.",purpose:"Styles nur für die Wurzel-Komponente."},{key:"root-spec",folder:"src/app/",name:"app.component.spec.ts",tag:"umbenannt",change:"Heute app.spec.ts mit Vitest.",purpose:"Unit-Test für die Wurzel-Komponente, damals mit Karma und Jasmine.",code:`beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [RouterTestingModule],
    declarations: [AppComponent],
  }).compileComponents();
});`},{key:"root-config",folder:"src/app/",name:"app.module.ts",tag:"ersetzt",change:"Heute app.config.ts. NgModules gibt es weiter, neue Projekte brauchen sie nicht.",purpose:"Das Wurzel-Modul. Es meldete Komponenten an (declarations) und lud andere Module (imports).",code:`@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }`},{key:"routes",folder:"src/app/",name:"app-routing.module.ts",tag:"ersetzt",change:"Heute app.routes.ts plus provideRouter().",purpose:"Ein eigenes Modul nur für die Routen.",code:`const routes: Routes = [];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }`},{key:"assets",folder:"src/assets/",name:".gitkeep",tag:"ersetzt",change:"Seit v18 legt die CLI public/ statt src/assets/ an.",purpose:"Eine leere Datei, damit Git den Ordner assets/ für Bilder und Dateien speichert."},{key:"env",folder:"src/environments/",name:"environment.ts",tag:"entfällt",change:"Seit v15 nicht mehr Standard. Bei Bedarf: ng generate environments.",purpose:"Werte für die Entwicklung. Beim Production-Build tauscht die CLI die Datei gegen environment.prod.ts.",code:`export const environment = {
  production: false
};`},{key:"env-prod",folder:"src/environments/",name:"environment.prod.ts",tag:"entfällt",change:"Seit v15 nicht mehr Standard.",purpose:"Werte für den Production-Build.",code:`export const environment = {
  production: true
};`}]},j={v22:[h,"public/","src/","src/app/"],v14:[h,"src/","src/app/","src/assets/","src/environments/"]},k=a=>a===h?"root":"src/app/"===a?"app":"src/"===a?"src":"more",l={neu:"ngu-tag-new",umbenannt:"ngu-tag-ren",ersetzt:"ngu-tag-ren",verschoben:"ngu-tag-ren",geändert:"ngu-tag-chg",entfällt:"ngu-tag-gone"},m="root-config",n={component:{name:"user-card",alias:"c",extraLabel:"Inline-Template",extraFlag:"--inline-template",extraHint:"kein eigenes .html",build:a=>({files:a?["user-card/user-card.ts","user-card/user-card.css"]:["user-card/user-card.ts","user-card/user-card.html","user-card/user-card.css"],spec:"user-card/user-card.spec.ts",kind:"standalone, OnPush",main:a?`@Component({
  imports: [],
  selector: 'app-user-card',
  styleUrl: './user-card.css',
  template: \`<p>user-card works!</p>\`,
})
export class UserCard {
}`:`@Component({
  imports: [],
  selector: 'app-user-card',
  styleUrl: './user-card.css',
  templateUrl: './user-card.html',
})
export class UserCard {
}`})},service:{name:"user",alias:"s",extraLabel:"@Injectable",extraFlag:"--injectable",extraHint:"die bekannte Schreibweise",build:a=>({files:["user.ts"],spec:"user.spec.ts",kind:a?"@Injectable":"@Service(), neu in v22",classic:a,main:a?`import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class User {
}`:`import { Service } from '@angular/core';

@Service()
export class User {
}`})},guard:{name:"auth",alias:"g",extraLabel:"Als Klasse",extraFlag:"--functional=false",extraHint:"statt Funktion",build:a=>({files:["auth-guard.ts"],spec:"auth-guard.spec.ts",kind:a?"Klasse, CanActivate":"Funktion, CanActivateFn",classic:a,main:a?`@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  canActivate(route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): MaybeAsync<GuardResult> {
    return true;
  }
}`:`import { CanActivateFn } from '@angular/router';

export const authGuard: CanActivateFn = (route, state) => {
  return true;
};`})},interceptor:{name:"auth",extraLabel:"Als Klasse",extraFlag:"--functional=false",extraHint:"statt Funktion",build:a=>({files:["auth-interceptor.ts"],spec:"auth-interceptor.spec.ts",kind:a?"Klasse, HttpInterceptor":"Funktion, HttpInterceptorFn",classic:a,main:a?`@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(request: HttpRequest<unknown>,
    next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request);
  }
}`:`import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req);
};`})},pipe:{name:"price",alias:"p",extraLabel:"Punkt im Namen",extraFlag:"--type-separator=.",extraHint:"price.pipe.ts",build:a=>({files:[a?"price.pipe.ts":"price-pipe.ts"],spec:a?"price.pipe.spec.ts":"price-pipe.spec.ts",kind:"standalone",main:`@Pipe({
  name: 'price',
})
export class PricePipe implements PipeTransform {
  transform(value: unknown, ...args: unknown[]): unknown {
    return null;
  }
}`})},directive:{name:"highlight",alias:"d",extraLabel:"Typ im Namen",extraFlag:"--type=directive",extraHint:"highlight.directive.ts",build:a=>({files:[a?"highlight.directive.ts":"highlight.ts"],spec:a?"highlight.directive.spec.ts":"highlight.spec.ts",kind:"standalone",main:`@Directive({
  selector: '[appHighlight]',
})
export class ${a?"HighlightDirective":"Highlight"} {
}`})}},o=[{value:"component",label:"component"},{value:"service",label:"service"},{value:"guard",label:"guard"},{value:"interceptor",label:"interceptor"},{value:"pipe",label:"pipe"},{value:"directive",label:"directive"}],p={20:{released:"28.05.2025",status:"kein Support mehr",activeUntil:"vorbei",ltsUntil:"vorbei",bar:null,text:"Laut angular.dev bekommen v2 bis v20 keine Updates mehr, auch keine Sicherheitsfixes. Zeit für ein Update."},21:{released:"19.11.2025",status:"LTS",activeUntil:"03.06.2026",ltsUntil:"Juni 2027",bar:[10,17,29],text:"v21 ist im Long-Term Support: nur noch kritische Fixes und Sicherheits-Patches, bis Juni 2027."},22:{released:"03.06.2026",status:"aktiv",activeUntil:"Juni 2027",ltsUntil:"Juni 2028",bar:[17,29,41],text:"v22 ist die aktuelle Major-Version: regelmäßige Updates bis Juni 2027, danach 12 Monate LTS."},23:{released:"~ Juni 2027 (geplant)",status:"noch nicht erschienen",activeUntil:"noch offen",ltsUntil:"noch offen",bar:null,text:"v23 ist für etwa Juni 2027 geplant. Laut angular.dev sind die Termine nur ein Richtwert."}},q=a=>(a-0)/42*100;a.s(["CliBaukasten",0,function(){let[a,h]=(0,c.useState)("component"),[i,j]=(0,c.useState)(!1),[k,l]=(0,c.useState)(!1),m=n[a],p=m.build(k),q=i?p.files:[...p.files,p.spec],r=[k?m.extraFlag:"",i?"--skip-tests":""].filter(Boolean).join(" "),s=`ng generate ${a} ${m.name}${r?" "+r:""}`;return(0,b.jsx)(g,{children:(0,b.jsx)(e.f,{title:"ng generate",task:(0,b.jsx)("p",{children:"Wähl, was die CLI erzeugen soll."}),onReset:()=>{h("component"),j(!1),l(!1)},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.d,{label:"Schematic",value:a,options:o,onChange:a=>{h(a),l(!1)}}),(0,b.jsxs)("div",{className:"ngu-toggles",children:[(0,b.jsx)(d.z,{label:m.extraLabel,checked:k,onChange:l}),(0,b.jsx)(d.z,{label:"Ohne Test",checked:i,onChange:j})]})]}),previewLabel:"Ergebnis",preview:(0,b.jsxs)("div",{className:"ngu-cli",children:[(0,b.jsxs)("p",{className:"ngu-cmd","aria-label":`Befehl: ${s}`,children:[(0,b.jsx)("span",{"aria-hidden":"true",children:"$ "}),(0,b.jsx)("code",{children:s})]}),(0,b.jsx)("ul",{className:"ngu-created",children:q.map(a=>(0,b.jsx)("li",{children:(0,b.jsx)("code",{children:a})},a))}),(0,b.jsxs)("p",{className:"ngu-small",role:"status",children:[q.length," ",1===q.length?"Datei":"Dateien"," · ",p.kind,p.classic?" · klassisch":""]})]}),aside:(0,b.jsx)(f.f,{code:p.main,lang:"text",label:`${q[0].split("/").pop()} (gek\xfcrzt)`}),note:(0,b.jsx)(b.Fragment,{children:"Modell (CLI-Vorlagen 22.3), es läuft nichts."})})})},"SupportStatus",0,function(){let[a,f]=(0,c.useState)("22"),h=p[a];return(0,b.jsx)(g,{children:(0,b.jsx)(e.f,{title:"Support-Status",task:(0,b.jsx)("p",{children:"Bekommt die Version noch Updates? Stand: Dezember 2026."}),onReset:()=>f("22"),controls:(0,b.jsx)(d.K,{label:"Angular-Version",value:a,options:[{value:"20",label:"v20"},{value:"21",label:"v21"},{value:"22",label:"v22"},{value:"23",label:"v23"}],onChange:f}),previewLabel:"Zeitachse",preview:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("div",{className:"ngu-time",role:"img","aria-label":`Zeitachse f\xfcr v${a}: ${h.status}. Aktiv bis ${h.activeUntil}, LTS bis ${h.ltsUntil}.`,children:[(0,b.jsxs)("div",{className:"ngu-track",children:[h.bar?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("span",{className:"ngu-seg ngu-seg-active",style:{left:`${q(h.bar[0])}%`,width:`${q(h.bar[1])-q(h.bar[0])}%`},children:"aktiv"}),(0,b.jsx)("span",{className:"ngu-seg ngu-seg-lts",style:{left:`${q(h.bar[1])}%`,width:`${q(h.bar[2])-q(h.bar[1])}%`},children:"LTS"})]}):(0,b.jsx)("span",{className:"ngu-seg-none",children:"20"===a?"Support vorbei":"geplant ~ Juni 2027"}),(0,b.jsx)("span",{className:"ngu-today",style:{left:`${q(23)}%`},children:(0,b.jsx)("span",{className:"ngu-today-label",children:"heute"})})]}),(0,b.jsxs)("div",{className:"ngu-axis","aria-hidden":"true",children:[(0,b.jsx)("span",{style:{left:"0%"},children:"2025"}),(0,b.jsx)("span",{style:{left:`${q(12)}%`},children:"2026"}),(0,b.jsx)("span",{style:{left:`${q(24)}%`},children:"2027"}),(0,b.jsx)("span",{style:{left:`${q(36)}%`},children:"2028"})]})]}),(0,b.jsxs)("dl",{className:"ngu-facts",children:[(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:"Status"}),(0,b.jsx)("dd",{children:h.status})]}),(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:"erschienen"}),(0,b.jsx)("dd",{children:h.released})]}),(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:"aktiv bis"}),(0,b.jsx)("dd",{children:h.activeUntil})]}),(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:"LTS bis"}),(0,b.jsx)("dd",{children:h.ltsUntil})]})]})]}),result:(0,b.jsx)("p",{role:"status",children:h.text}),note:(0,b.jsx)(b.Fragment,{children:"Daten: angular.dev, Releases. Balken auf Monate gerundet."})})})},"WorkspaceExplorer",0,function(){let[a,f]=(0,c.useState)("v22"),[h,n]=(0,c.useState)("app"),[o,p]=(0,c.useState)(m),q=i[a],r=q.filter(a=>k(a.folder)===h),s=r.find(a=>a.key===o)??r[0],t=q.filter(a=>a.tag).length,u=j[a].filter(a=>k(a)===h);return(0,b.jsx)(g,{children:(0,b.jsx)(e.f,{title:"Workspace",task:(0,b.jsx)("p",{children:"Datei wählen, dann v14 einschalten."}),onReset:()=>{f("v22"),n("app"),p(m)},controls:(0,b.jsx)(d.K,{label:"Bereich",value:h,options:[{value:"root",label:"Wurzel"},{value:"src",label:"src/"},{value:"app",label:"src/app/"},{value:"more",label:"weitere"}],onChange:a=>{n(a),p(q.find(b=>k(b.folder)===a).key)}}),previewLabel:"Dateien",preview:(0,b.jsxs)("div",{className:"ngu-tree",children:[(0,b.jsxs)("div",{className:"ngu-tree-head",children:[(0,b.jsx)(d.z,{label:"v14 (klassisch)",checked:"v14"===a,onChange:a=>{let b=a?"v14":"v22";f(b),i[b].some(a=>a.key===o)||p(i[b].find(a=>k(a.folder)===h).key)}}),(0,b.jsxs)("p",{className:"ngu-count",children:[(0,b.jsxs)("strong",{children:[q.length," Dateien"]}),", ",(0,b.jsxs)("strong",{children:[t," markiert"]})]})]}),j[a].filter(a=>k(a)===h).map(a=>(0,b.jsxs)("div",{className:"ngu-folder",children:[u.length>1&&(0,b.jsx)("p",{className:"ngu-folder-name",children:a}),(0,b.jsx)("ul",{className:"ngu-files","aria-label":a,children:q.filter(b=>b.folder===a).map(a=>(0,b.jsx)("li",{children:(0,b.jsxs)("button",{type:"button",className:"ngu-file","aria-pressed":a.key===s.key,onClick:()=>p(a.key),children:[(0,b.jsx)("span",{className:"ngu-file-name",children:a.name}),a.tag&&(0,b.jsx)("span",{className:`ngu-tag ${l[a.tag]}`,children:a.tag})]})},a.key))})]},a))]}),aside:(0,b.jsxs)("div",{className:"ngu-detail",children:[(0,b.jsxs)("div",{"aria-live":"polite",children:[(0,b.jsxs)("p",{className:"ngu-detail-head",children:[(0,b.jsx)("code",{children:s.name}),s.tag&&(0,b.jsx)("span",{className:`ngu-tag ${l[s.tag]}`,children:s.tag})]}),(0,b.jsxs)("p",{className:"ngu-detail-text",children:[s.purpose,s.change&&(0,b.jsxs)("span",{className:"ngu-soft",children:[" ","v22"===a?"Gegenüber v14: ":"Heute: ",s.change]})]})]}),s.code&&(0,b.jsx)("pre",{className:"shiki pg-code ngu-pre",tabIndex:0,role:"region","aria-label":`${s.name} (Auszug)`,children:(0,b.jsx)("code",{children:s.code})})]}),note:(0,b.jsx)(b.Fragment,{children:"Modell nach CLI-Vorlagen, ohne README & Co."})})})}])},69028,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(46767);function e({children:a,label:f}){let g=(0,c.useRef)(null),[h,i]=(0,c.useState)(!1);return(0,b.jsxs)("div",{ref:g,className:"code-frame",children:[(0,b.jsxs)("div",{className:"code-frame-bar",children:[f&&(0,b.jsx)("p",{className:"code-frame-label",children:f}),(0,b.jsxs)("button",{type:"button",className:"code-copy",onClick:async()=>{let a=g.current?.querySelector("pre")?.textContent??"";try{await navigator.clipboard.writeText(a),i(!0),window.setTimeout(()=>i(!1),1600)}catch{}},children:[(0,b.jsx)(d.f,{name:h?"check":"copy",size:14,strokeWidth:2.2}),h?"Kopiert":"Kopieren",f&&(0,b.jsxs)("span",{className:"sr-only",children:[" (",f,")"]})]}),(0,b.jsx)("span",{className:"sr-only",role:"status",children:h?"Code in die Zwischenablage kopiert":""})]}),a]})}a.s(["CodeFrame",0,e,"MdxPre",0,function(a){return(0,b.jsx)(e,{children:(0,b.jsx)("pre",{...a})})}])},43097,a=>{var b=a.i(71645),c=a.i(95219);a.s(["RememberLesson",0,function(a){let{id:d,href:e,title:f,topicTitle:g}=a;return(0,b.useEffect)(()=>{(0,c.J)({id:d,href:e,title:f,topicTitle:g})},[d,e,f,g]),null}])},22871,a=>{var b=a.i(43476),c=a.i(71645);a.s(["ScrollTable",0,function(a){let d=(0,c.useRef)(null),[e,f]=(0,c.useState)(!1),[g,h]=(0,c.useState)("Tabelle");return(0,c.useEffect)(()=>{let a=d.current;if(!a)return;let b=[...a.querySelectorAll("thead th")].map(a=>a.textContent?.trim()).filter(Boolean);b.length&&h(`Tabelle: ${b.join(", ")}`);let c=()=>f(a.scrollWidth>a.clientWidth+1);c();let e=new ResizeObserver(c);return e.observe(a),a.firstElementChild&&e.observe(a.firstElementChild),()=>e.disconnect()},[]),(0,b.jsx)("div",{ref:d,className:"table-scroll",...e?{tabIndex:0,role:"region","aria-label":`${g} (waagerecht scrollbar)`}:{},children:(0,b.jsx)("table",{...a})})}])},23438,a=>{var b=a.i(43476),c=a.i(71645);a.s(["Toc",0,function({items:a}){let d=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let a=[...d.current?.querySelectorAll("[data-toc]")??[]],b=a.map(a=>document.getElementById(a.dataset.toc??"")).filter(a=>!!a);if(!b.length)return;let c=new Map,e=new IntersectionObserver(d=>{d.forEach(a=>c.set(a.target.id,a.isIntersecting));let e=b.find(a=>c.get(a.id));e&&a.forEach(a=>{a.dataset.toc===e.id?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current")})},{rootMargin:"-80px 0px -65% 0px"});return b.forEach(a=>e.observe(a)),()=>e.disconnect()},[a]),(0,b.jsx)("ul",{ref:d,className:"toc flex flex-col text-[14px]",children:a.map(a=>(0,b.jsx)("li",{children:(0,b.jsx)("a",{href:`#${a.slug}`,"data-toc":a.slug,children:a.text})},a.slug))})}])}]);})()