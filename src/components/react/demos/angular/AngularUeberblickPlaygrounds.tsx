'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import { CodeView } from '@/components/playground/CodeView';
import '../../../../styles/demos/ng-angular-ueberblick.css';

/*
 * Drei kleine Playgrounds für angular/angular-ueberblick. Alles sind Modelle: Die Seite führt kein Angular
 * und keine CLI aus. Die Inhalte stammen aus den Schematic-Vorlagen von @schematics/angular
 * (v14.2.13 und v22.3.1 auf GitHub) und aus angular.dev, geprüft Dezember 2026.
 * 1. Workspace-Explorer: frisches Projekt v14 (klassisch) gegen v22 (aktuell).
 * 2. CLI-Befehlsbaukasten: ng generate mit Optionen, welche Dateien entstehen.
 * 3. Support-Status: welche Major-Version im Dezember 2026 noch Updates bekommt.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngu-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Workspace-Explorer                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Ver = 'v14' | 'v22';
type Tag = 'neu' | 'umbenannt' | 'ersetzt' | 'verschoben' | 'geändert' | 'entfällt';

interface FileInfo {
  /** Gleicher key = „dieselbe Rolle“ im anderen Stand */
  key: string;
  folder: string;
  name: string;
  tag?: Tag;
  /** Was mit der Datei passiert ist (kurz) */
  change?: string;
  purpose: string;
  code?: string;
  lang?: 'html' | 'text';
}

const ROOT = 'Workspace (Wurzel)';

const FILES: Record<Ver, FileInfo[]> = {
  v22: [
    {
      key: 'angular-json',
      folder: ROOT,
      name: 'angular.json',
      tag: 'geändert',
      change: 'Neue Builder aus @angular/build (Standard seit v17, Paket seit v20 direkt).',
      purpose: 'Die Konfiguration der CLI: welche Projekte es gibt und wie ng build, ng serve und ng test sie bauen.',
      code: `"architect": {
  "build": { "builder": "@angular/build:application" },
  "serve": { "builder": "@angular/build:dev-server" },
  "test":  { "builder": "@angular/build:unit-test" }
}`,
    },
    {
      key: 'package-json',
      folder: ROOT,
      name: 'package.json',
      tag: 'geändert',
      change: 'Kein zone.js mehr (zoneless seit v21), Vitest statt Karma.',
      purpose: 'Die npm-Pakete und Skripte. npm start ruft ng serve auf.',
      code: `"scripts": {
  "start": "ng serve",
  "build": "ng build",
  "test": "ng test"
},
"dependencies": { "@angular/core": "…", "rxjs": "…" }`,
    },
    {
      key: 'tsconfig',
      folder: ROOT,
      name: 'tsconfig.json',
      purpose:
        'Die Basis-Einstellungen für TypeScript und den Angular-Compiler. Die anderen tsconfig-Dateien erben davon.',
      code: `"compilerOptions": { "target": "ES2022", "module": "preserve" },
"angularCompilerOptions": {
  "strictInjectionParameters": true,
  "strictInputAccessModifiers": true
}`,
    },
    {
      key: 'tsconfig-app',
      folder: ROOT,
      name: 'tsconfig.app.json',
      purpose: 'TypeScript-Einstellungen für die App selbst. Tests (*.spec.ts) sind ausgeschlossen.',
      code: `{
  "extends": "./tsconfig.json",
  "include": ["src/**/*.ts"],
  "exclude": ["src/**/*.spec.ts"]
}`,
    },
    {
      key: 'tsconfig-spec',
      folder: ROOT,
      name: 'tsconfig.spec.json',
      tag: 'geändert',
      change: 'Typen von Vitest statt Jasmine.',
      purpose: 'TypeScript-Einstellungen nur für die Unit-Tests.',
      code: `{
  "extends": "./tsconfig.json",
  "compilerOptions": { "types": ["vitest/globals"] },
  "include": ["src/**/*.d.ts", "src/**/*.spec.ts"]
}`,
    },
    {
      key: 'prettier',
      folder: ROOT,
      name: '.prettierrc',
      tag: 'neu',
      change: 'Kommt seit v21.2 in neue Workspaces.',
      purpose: 'Einstellungen für den Code-Formatierer Prettier, mit eigenem Parser für Angular-Templates.',
      code: `{
  "printWidth": 100,
  "singleQuote": true,
  "overrides": [{ "files": "*.html", "options": { "parser": "angular" } }]
}`,
    },
    {
      key: 'favicon',
      folder: 'public/',
      name: 'favicon.ico',
      tag: 'verschoben',
      change: 'public/ ersetzt src/assets/ seit v18.',
      purpose:
        'Das Icon im Browser-Tab. Alles in public/ kopiert der Build unverändert in die Ausgabe. Im HTML schreibst du den Pfad ohne „public/“.',
    },
    {
      key: 'index',
      folder: 'src/',
      name: 'index.html',
      purpose:
        'Die einzige HTML-Seite. Die CLI fügt beim Bauen Skripte und CSS ein. <app-root> ist der Platz für die Wurzel-Komponente.',
      lang: 'html',
      code: `<head>
  <base href="/">
  <link rel="icon" type="image/x-icon" href="favicon.ico">
</head>
<body>
  <app-root></app-root>
</body>`,
    },
    {
      key: 'main',
      folder: 'src/',
      name: 'main.ts',
      tag: 'geändert',
      change: 'bootstrapApplication statt bootstrapModule.',
      purpose: 'Der Einstiegspunkt. Er startet die App mit der Wurzel-Komponente und ihrer Konfiguration.',
      code: `import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));`,
    },
    {
      key: 'styles',
      folder: 'src/',
      name: 'styles.css',
      purpose: 'Globale Styles für die ganze App. Komponenten-Styles stehen dagegen bei der Komponente.',
      code: `/* Globale Styles, z.B. Schrift und Farben */`,
    },
    {
      key: 'root-ts',
      folder: 'src/app/',
      name: 'app.ts',
      tag: 'umbenannt',
      change: 'Hieß app.component.ts. Kurze Namen erzeugt die CLI seit v20.',
      purpose: 'Die Wurzel-Komponente App. Standalone: Sie importiert selbst, was ihr Template braucht.',
      code: `@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('my-app');
}`,
    },
    {
      key: 'root-html',
      folder: 'src/app/',
      name: 'app.html',
      tag: 'umbenannt',
      change: 'Hieß app.component.html.',
      purpose: 'Das Template von App. Die CLI füllt es mit einer Platzhalterseite, die du ersetzt.',
      lang: 'html',
      code: `<!-- Platzhalterseite der CLI … -->
<router-outlet />`,
    },
    {
      key: 'root-css',
      folder: 'src/app/',
      name: 'app.css',
      tag: 'umbenannt',
      change: 'Hieß app.component.css.',
      purpose: 'Styles nur für App. Angular kapselt sie, sie wirken nicht auf andere Komponenten.',
      code: `/* leer: Styles nur für diese Komponente */`,
    },
    {
      key: 'root-spec',
      folder: 'src/app/',
      name: 'app.spec.ts',
      tag: 'umbenannt',
      change: 'Hieß app.component.spec.ts. Läuft jetzt mit Vitest.',
      purpose: 'Ein Unit-Test für App. ng test führt ihn aus.',
      code: `describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [App] })
      .compileComponents();
  });
  it('should create the app', () => { /* … */ });
});`,
    },
    {
      key: 'root-config',
      folder: 'src/app/',
      name: 'app.config.ts',
      tag: 'ersetzt',
      change: 'Ersetzt app.module.ts. Standalone ist bei ng new Standard seit v17.',
      purpose: 'Die Konfiguration der App: eine Liste von Providern (Router, HTTP, …).',
      code: `export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
  ],
};`,
    },
    {
      key: 'routes',
      folder: 'src/app/',
      name: 'app.routes.ts',
      tag: 'ersetzt',
      change: 'Ersetzt app-routing.module.ts.',
      purpose: 'Die Routen der App als einfaches Array.',
      code: `import { Routes } from '@angular/router';

export const routes: Routes = [];`,
    },
  ],
  v14: [
    {
      key: 'angular-json',
      folder: ROOT,
      name: 'angular.json',
      tag: 'geändert',
      change: 'Builder aus @angular/build, webpack deprecated seit v22.',
      purpose: 'Die Konfiguration der CLI, damals mit webpack-Buildern.',
      code: `"build": {
  "builder": "@angular-devkit/build-angular:browser",
  "options": { "main": "src/main.ts", "polyfills": "src/polyfills.ts" }
},
"test": { "builder": "@angular-devkit/build-angular:karma" }`,
    },
    {
      key: 'package-json',
      folder: ROOT,
      name: 'package.json',
      tag: 'geändert',
      change: 'Heute ohne zone.js und ohne Karma-Pakete.',
      purpose: 'Die npm-Pakete und Skripte. Damals mit zone.js und Karma/Jasmine.',
      code: `"dependencies": { "@angular/core": "…", "zone.js": "…" },
"devDependencies": { "karma": "…", "jasmine-core": "…" }`,
    },
    {
      key: 'tsconfig',
      folder: ROOT,
      name: 'tsconfig.json',
      purpose: 'Die Basis-Einstellungen für TypeScript und den Angular-Compiler.',
      code: `"compilerOptions": { "target": "es2020", … },
"angularCompilerOptions": { "strictTemplates": true, … }`,
    },
    {
      key: 'tsconfig-app',
      folder: ROOT,
      name: 'tsconfig.app.json',
      purpose: 'TypeScript-Einstellungen für die App.',
      code: `{
  "extends": "./tsconfig.json",
  "files": ["src/main.ts", "src/polyfills.ts"]
}`,
    },
    {
      key: 'tsconfig-spec',
      folder: ROOT,
      name: 'tsconfig.spec.json',
      tag: 'geändert',
      change: 'Heute mit Vitest-Typen.',
      purpose: 'TypeScript-Einstellungen für die Tests, damals mit Jasmine-Typen.',
      code: `"compilerOptions": { "types": ["jasmine"] },
"files": ["src/test.ts", "src/polyfills.ts"]`,
    },
    {
      key: 'browserslist',
      folder: ROOT,
      name: '.browserslistrc',
      tag: 'entfällt',
      change: 'Seit v15 nicht mehr in neuen Projekten.',
      purpose: 'Für welche Browser der Build optimiert. Ohne die Datei gilt eine Standardliste der CLI.',
      code: `last 1 Chrome version
last 1 Firefox version
last 2 Safari major versions
Firefox ESR`,
    },
    {
      key: 'karma',
      folder: ROOT,
      name: 'karma.conf.js',
      tag: 'entfällt',
      change: 'Fehlt seit v15, seit v21 ist Vitest Standard.',
      purpose: 'Konfiguration für Karma: Die Tests liefen in einem echten Chrome.',
      code: `module.exports = function (config) {
  config.set({
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    browsers: ['Chrome'],
  });
};`,
    },
    {
      key: 'favicon',
      folder: 'src/',
      name: 'favicon.ico',
      tag: 'verschoben',
      change: 'Liegt heute in public/.',
      purpose: 'Das Icon im Browser-Tab. Damals direkt in src/ und einzeln in angular.json eingetragen.',
    },
    {
      key: 'index',
      folder: 'src/',
      name: 'index.html',
      purpose: 'Die einzige HTML-Seite mit <app-root> als Platz für die Wurzel-Komponente.',
      lang: 'html',
      code: `<body>
  <app-root></app-root>
</body>`,
    },
    {
      key: 'main',
      folder: 'src/',
      name: 'main.ts',
      tag: 'geändert',
      change: 'Heute bootstrapApplication mit einer Komponente.',
      purpose: 'Der Einstiegspunkt. Er startet das Wurzel-Modul AppModule.',
      code: `if (environment.production) {
  enableProdMode();
}

platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => console.error(err));`,
    },
    {
      key: 'polyfills',
      folder: 'src/',
      name: 'polyfills.ts',
      tag: 'entfällt',
      change: 'Seit v15 weg. Zoneless (Standard seit v21) braucht gar kein zone.js.',
      purpose: 'Lud zone.js. Zone.js meldete Angular jede asynchrone Aktion, damit es die Ansicht prüft.',
      code: `import 'zone.js';  // Included with Angular CLI.`,
    },
    {
      key: 'test-ts',
      folder: 'src/',
      name: 'test.ts',
      tag: 'entfällt',
      change: 'Seit v15 nicht mehr in neuen Projekten.',
      purpose: 'Startete die Testumgebung für Karma und suchte alle *.spec.ts-Dateien.',
      code: `getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);
const context = require.context('./', true, /\\.spec\\.ts$/);`,
    },
    {
      key: 'styles',
      folder: 'src/',
      name: 'styles.css',
      purpose: 'Globale Styles für die ganze App.',
      code: `/* Globale Styles */`,
    },
    {
      key: 'root-ts',
      folder: 'src/app/',
      name: 'app.component.ts',
      tag: 'umbenannt',
      change: 'Heißt seit v20 in neuen Projekten app.ts, die Klasse App.',
      purpose: 'Die Wurzel-Komponente. Damals nicht standalone: Sie gehörte zu AppModule.',
      code: `@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  title = 'my-app';
}`,
    },
    {
      key: 'root-html',
      folder: 'src/app/',
      name: 'app.component.html',
      tag: 'umbenannt',
      change: 'Heute app.html.',
      purpose: 'Das Template der Wurzel-Komponente.',
      lang: 'html',
      code: `<!-- Platzhalterseite der CLI … -->
<router-outlet></router-outlet>`,
    },
    {
      key: 'root-css',
      folder: 'src/app/',
      name: 'app.component.css',
      tag: 'umbenannt',
      change: 'Heute app.css.',
      purpose: 'Styles nur für die Wurzel-Komponente.',
    },
    {
      key: 'root-spec',
      folder: 'src/app/',
      name: 'app.component.spec.ts',
      tag: 'umbenannt',
      change: 'Heute app.spec.ts mit Vitest.',
      purpose: 'Unit-Test für die Wurzel-Komponente, damals mit Karma und Jasmine.',
      code: `beforeEach(async () => {
  await TestBed.configureTestingModule({
    imports: [RouterTestingModule],
    declarations: [AppComponent],
  }).compileComponents();
});`,
    },
    {
      key: 'root-config',
      folder: 'src/app/',
      name: 'app.module.ts',
      tag: 'ersetzt',
      change: 'Heute app.config.ts. NgModules gibt es weiter, neue Projekte brauchen sie nicht.',
      purpose: 'Das Wurzel-Modul. Es meldete Komponenten an (declarations) und lud andere Module (imports).',
      code: `@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }`,
    },
    {
      key: 'routes',
      folder: 'src/app/',
      name: 'app-routing.module.ts',
      tag: 'ersetzt',
      change: 'Heute app.routes.ts plus provideRouter().',
      purpose: 'Ein eigenes Modul nur für die Routen.',
      code: `const routes: Routes = [];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }`,
    },
    {
      key: 'assets',
      folder: 'src/assets/',
      name: '.gitkeep',
      tag: 'ersetzt',
      change: 'Seit v18 legt die CLI public/ statt src/assets/ an.',
      purpose: 'Eine leere Datei, damit Git den Ordner assets/ für Bilder und Dateien speichert.',
    },
    {
      key: 'env',
      folder: 'src/environments/',
      name: 'environment.ts',
      tag: 'entfällt',
      change: 'Seit v15 nicht mehr Standard. Bei Bedarf: ng generate environments.',
      purpose: 'Werte für die Entwicklung. Beim Production-Build tauscht die CLI die Datei gegen environment.prod.ts.',
      code: `export const environment = {
  production: false
};`,
    },
    {
      key: 'env-prod',
      folder: 'src/environments/',
      name: 'environment.prod.ts',
      tag: 'entfällt',
      change: 'Seit v15 nicht mehr Standard.',
      purpose: 'Werte für den Production-Build.',
      code: `export const environment = {
  production: true
};`,
    },
  ],
};

const FOLDERS: Record<Ver, string[]> = {
  v22: [ROOT, 'public/', 'src/', 'src/app/'],
  v14: [ROOT, 'src/', 'src/app/', 'src/assets/', 'src/environments/'],
};

type Area = 'root' | 'src' | 'app' | 'more';
const areaOf = (folder: string): Area =>
  folder === ROOT ? 'root' : folder === 'src/app/' ? 'app' : folder === 'src/' ? 'src' : 'more';

const TAG_CLASS: Record<Tag, string> = {
  neu: 'ngu-tag-new',
  umbenannt: 'ngu-tag-ren',
  ersetzt: 'ngu-tag-ren',
  verschoben: 'ngu-tag-ren',
  geändert: 'ngu-tag-chg',
  entfällt: 'ngu-tag-gone',
};

const DEFAULT_KEY = 'root-config';

export function WorkspaceExplorer() {
  const [ver, setVer] = useState<Ver>('v22');
  const [area, setArea] = useState<Area>('app');
  const [key, setKey] = useState(DEFAULT_KEY);

  const files = FILES[ver];
  const inArea = files.filter((f) => areaOf(f.folder) === area);
  const file = inArea.find((f) => f.key === key) ?? inArea[0];
  const marked = files.filter((f) => f.tag).length;
  const areaFolders = FOLDERS[ver].filter((folder) => areaOf(folder) === area);

  const changeVer = (classic: boolean) => {
    const v: Ver = classic ? 'v14' : 'v22';
    setVer(v);
    // Gleiche Rolle im anderen Stand behalten, sonst die erste Datei des Bereichs
    if (!FILES[v].some((f) => f.key === key)) setKey(FILES[v].find((f) => areaOf(f.folder) === area)!.key);
  };
  const changeArea = (a: Area) => {
    setArea(a);
    setKey(files.find((f) => areaOf(f.folder) === a)!.key);
  };

  return (
    <Mini>
      <Playground
        title="Workspace"
        task={<p>Datei wählen, dann v14 einschalten.</p>}
        onReset={() => {
          setVer('v22');
          setArea('app');
          setKey(DEFAULT_KEY);
        }}
        controls={
          <Segmented
            label="Bereich"
            value={area}
            options={[
              { value: 'root', label: 'Wurzel' },
              { value: 'src', label: 'src/' },
              { value: 'app', label: 'src/app/' },
              { value: 'more', label: 'weitere' },
            ]}
            onChange={changeArea}
          />
        }
        previewLabel="Dateien"
        preview={
          <div className="ngu-tree">
            <div className="ngu-tree-head">
              <Toggle label="v14 (klassisch)" checked={ver === 'v14'} onChange={changeVer} />
              <p className="ngu-count">
                <strong>{files.length} Dateien</strong>, <strong>{marked} markiert</strong>
              </p>
            </div>
            {FOLDERS[ver]
              .filter((folder) => areaOf(folder) === area)
              .map((folder) => (
                <div key={folder} className="ngu-folder">
                  {areaFolders.length > 1 && <p className="ngu-folder-name">{folder}</p>}
                  <ul className="ngu-files" aria-label={folder}>
                    {files
                      .filter((f) => f.folder === folder)
                      .map((f) => (
                        <li key={f.key}>
                          <button
                            type="button"
                            className="ngu-file"
                            aria-pressed={f.key === file.key}
                            onClick={() => setKey(f.key)}
                          >
                            <span className="ngu-file-name">{f.name}</span>
                            {f.tag && <span className={`ngu-tag ${TAG_CLASS[f.tag]}`}>{f.tag}</span>}
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
          </div>
        }
        aside={
          <div className="ngu-detail">
            <div aria-live="polite">
              <p className="ngu-detail-head">
                <code>{file.name}</code>
                {file.tag && <span className={`ngu-tag ${TAG_CLASS[file.tag]}`}>{file.tag}</span>}
              </p>
              <p className="ngu-detail-text">
                {file.purpose}
                {file.change && (
                  <span className="ngu-soft">
                    {' '}
                    {ver === 'v22' ? 'Gegenüber v14: ' : 'Heute: '}
                    {file.change}
                  </span>
                )}
              </p>
            </div>
            {file.code && (
              <pre className="shiki pg-code ngu-pre" tabIndex={0} role="region" aria-label={`${file.name} (Auszug)`}>
                <code>{file.code}</code>
              </pre>
            )}
          </div>
        }
        note={<>Modell nach CLI-Vorlagen, ohne README &amp; Co.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. CLI-Befehlsbaukasten                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Schematic = 'component' | 'service' | 'guard' | 'interceptor' | 'pipe' | 'directive';

interface SchematicInfo {
  name: string;
  alias?: string;
  extraLabel: string;
  extraFlag: string;
  extraHint: string;
  /** Erzeugte Dateien (ohne Test) und Inhalt der Hauptdatei, abhängig von der Zusatzoption */
  build: (extra: boolean) => { files: string[]; spec: string; main: string; kind: string; classic?: boolean };
}

const SCHEMATICS: Record<Schematic, SchematicInfo> = {
  component: {
    name: 'user-card',
    alias: 'c',
    extraLabel: 'Inline-Template',
    extraFlag: '--inline-template',
    extraHint: 'kein eigenes .html',
    build: (inline) => ({
      files: inline
        ? ['user-card/user-card.ts', 'user-card/user-card.css']
        : ['user-card/user-card.ts', 'user-card/user-card.html', 'user-card/user-card.css'],
      spec: 'user-card/user-card.spec.ts',
      kind: 'standalone, OnPush',
      main: inline
        ? `@Component({
  imports: [],
  selector: 'app-user-card',
  styleUrl: './user-card.css',
  template: \`<p>user-card works!</p>\`,
})
export class UserCard {
}`
        : `@Component({
  imports: [],
  selector: 'app-user-card',
  styleUrl: './user-card.css',
  templateUrl: './user-card.html',
})
export class UserCard {
}`,
    }),
  },
  service: {
    name: 'user',
    alias: 's',
    extraLabel: '@Injectable',
    extraFlag: '--injectable',
    extraHint: 'die bekannte Schreibweise',
    build: (injectable) => ({
      files: ['user.ts'],
      spec: 'user.spec.ts',
      kind: injectable ? '@Injectable' : '@Service(), neu in v22',
      classic: injectable,
      main: injectable
        ? `import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class User {
}`
        : `import { Service } from '@angular/core';

@Service()
export class User {
}`,
    }),
  },
  guard: {
    name: 'auth',
    alias: 'g',
    extraLabel: 'Als Klasse',
    extraFlag: '--functional=false',
    extraHint: 'statt Funktion',
    build: (asClass) => ({
      files: ['auth-guard.ts'],
      spec: 'auth-guard.spec.ts',
      kind: asClass ? 'Klasse, CanActivate' : 'Funktion, CanActivateFn',
      classic: asClass,
      main: asClass
        ? `@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  canActivate(route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot): MaybeAsync<GuardResult> {
    return true;
  }
}`
        : `import { CanActivateFn } from '@angular/router';

export const authGuard: CanActivateFn = (route, state) => {
  return true;
};`,
    }),
  },
  interceptor: {
    name: 'auth',
    extraLabel: 'Als Klasse',
    extraFlag: '--functional=false',
    extraHint: 'statt Funktion',
    build: (asClass) => ({
      files: ['auth-interceptor.ts'],
      spec: 'auth-interceptor.spec.ts',
      kind: asClass ? 'Klasse, HttpInterceptor' : 'Funktion, HttpInterceptorFn',
      classic: asClass,
      main: asClass
        ? `@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  intercept(request: HttpRequest<unknown>,
    next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request);
  }
}`
        : `import { HttpInterceptorFn } from '@angular/common/http';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req);
};`,
    }),
  },
  pipe: {
    name: 'price',
    alias: 'p',
    extraLabel: 'Punkt im Namen',
    extraFlag: '--type-separator=.',
    extraHint: 'price.pipe.ts',
    build: (dot) => ({
      files: [dot ? 'price.pipe.ts' : 'price-pipe.ts'],
      spec: dot ? 'price.pipe.spec.ts' : 'price-pipe.spec.ts',
      kind: 'standalone',
      main: `@Pipe({
  name: 'price',
})
export class PricePipe implements PipeTransform {
  transform(value: unknown, ...args: unknown[]): unknown {
    return null;
  }
}`,
    }),
  },
  directive: {
    name: 'highlight',
    alias: 'd',
    extraLabel: 'Typ im Namen',
    extraFlag: '--type=directive',
    extraHint: 'highlight.directive.ts',
    build: (typed) => ({
      files: [typed ? 'highlight.directive.ts' : 'highlight.ts'],
      spec: typed ? 'highlight.directive.spec.ts' : 'highlight.spec.ts',
      kind: 'standalone',
      main: `@Directive({
  selector: '[appHighlight]',
})
export class ${typed ? 'HighlightDirective' : 'Highlight'} {
}`,
    }),
  },
};

const SCHEMATIC_OPTIONS: { value: Schematic; label: string }[] = [
  { value: 'component', label: 'component' },
  { value: 'service', label: 'service' },
  { value: 'guard', label: 'guard' },
  { value: 'interceptor', label: 'interceptor' },
  { value: 'pipe', label: 'pipe' },
  { value: 'directive', label: 'directive' },
];

export function CliBaukasten() {
  const [schematic, setSchematic] = useState<Schematic>('component');
  const [skipTests, setSkipTests] = useState(false);
  const [extra, setExtra] = useState(false);

  const info = SCHEMATICS[schematic];
  const out = info.build(extra);
  const files = skipTests ? out.files : [...out.files, out.spec];
  const flags = [extra ? info.extraFlag : '', skipTests ? '--skip-tests' : ''].filter(Boolean).join(' ');
  const command = `ng generate ${schematic} ${info.name}${flags ? ' ' + flags : ''}`;

  return (
    <Mini>
      <Playground
        title="ng generate"
        task={<p>Wähl, was die CLI erzeugen soll.</p>}
        onReset={() => {
          setSchematic('component');
          setSkipTests(false);
          setExtra(false);
        }}
        controls={
          <>
            <Select
              label="Schematic"
              value={schematic}
              options={SCHEMATIC_OPTIONS}
              onChange={(v) => {
                setSchematic(v);
                setExtra(false);
              }}
            />
            <div className="ngu-toggles">
              <Toggle label={info.extraLabel} checked={extra} onChange={setExtra} />
              <Toggle label="Ohne Test" checked={skipTests} onChange={setSkipTests} />
            </div>
          </>
        }
        previewLabel="Ergebnis"
        preview={
          <div className="ngu-cli">
            <p className="ngu-cmd" aria-label={`Befehl: ${command}`}>
              <span aria-hidden="true">$ </span>
              <code>{command}</code>
            </p>

            <ul className="ngu-created">
              {files.map((f) => (
                <li key={f}>
                  <code>{f}</code>
                </li>
              ))}
            </ul>
            <p className="ngu-small" role="status">
              {files.length} {files.length === 1 ? 'Datei' : 'Dateien'} · {out.kind}
              {out.classic ? ' · klassisch' : ''}
            </p>
          </div>
        }
        aside={<CodeView code={out.main} lang="text" label={`${files[0].split('/').pop()} (gekürzt)`} />}
        note={<>Modell (CLI-Vorlagen 22.3), es läuft nichts.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Support-Status                                                                          */
/* ------------------------------------------------------------------------------------------ */

type Major = '20' | '21' | '22' | '23';

/** Monate seit Januar 2025 (0 = Jan 2025). Achse: Jan 2025 bis Jun 2028. */
const AXIS_START = 0;
const AXIS_END = 42;
const TODAY = 23; // Dezember 2026

interface MajorInfo {
  released: string;
  status: string;
  activeUntil: string;
  ltsUntil: string;
  /** Balken: Monat Start, Ende aktiv, Ende LTS (null = unbekannt/kein Balken) */
  bar: [number, number, number] | null;
  text: string;
}

const MAJORS: Record<Major, MajorInfo> = {
  '20': {
    released: '28.05.2025',
    status: 'kein Support mehr',
    activeUntil: 'vorbei',
    ltsUntil: 'vorbei',
    bar: null,
    text: 'Laut angular.dev bekommen v2 bis v20 keine Updates mehr, auch keine Sicherheitsfixes. Zeit für ein Update.',
  },
  '21': {
    released: '19.11.2025',
    status: 'LTS',
    activeUntil: '03.06.2026',
    ltsUntil: 'Juni 2027',
    bar: [10, 17, 29],
    text: 'v21 ist im Long-Term Support: nur noch kritische Fixes und Sicherheits-Patches, bis Juni 2027.',
  },
  '22': {
    released: '03.06.2026',
    status: 'aktiv',
    activeUntil: 'Juni 2027',
    ltsUntil: 'Juni 2028',
    bar: [17, 29, 41],
    text: 'v22 ist die aktuelle Major-Version: regelmäßige Updates bis Juni 2027, danach 12 Monate LTS.',
  },
  '23': {
    released: '~ Juni 2027 (geplant)',
    status: 'noch nicht erschienen',
    activeUntil: 'noch offen',
    ltsUntil: 'noch offen',
    bar: null,
    text: 'v23 ist für etwa Juni 2027 geplant. Laut angular.dev sind die Termine nur ein Richtwert.',
  },
};

const pct = (m: number) => ((m - AXIS_START) / (AXIS_END - AXIS_START)) * 100;

export function SupportStatus() {
  const [major, setMajor] = useState<Major>('22');
  const info = MAJORS[major];

  return (
    <Mini>
      <Playground
        title="Support-Status"
        task={<p>Bekommt die Version noch Updates? Stand: Dezember 2026.</p>}
        onReset={() => setMajor('22')}
        controls={
          <Segmented
            label="Angular-Version"
            value={major}
            options={[
              { value: '20', label: 'v20' },
              { value: '21', label: 'v21' },
              { value: '22', label: 'v22' },
              { value: '23', label: 'v23' },
            ]}
            onChange={setMajor}
          />
        }
        previewLabel="Zeitachse"
        preview={
          <>
            <div
              className="ngu-time"
              role="img"
              aria-label={`Zeitachse für v${major}: ${info.status}. Aktiv bis ${info.activeUntil}, LTS bis ${info.ltsUntil}.`}
            >
              <div className="ngu-track">
                {info.bar ? (
                  <>
                    <span
                      className="ngu-seg ngu-seg-active"
                      style={{ left: `${pct(info.bar[0])}%`, width: `${pct(info.bar[1]) - pct(info.bar[0])}%` }}
                    >
                      aktiv
                    </span>
                    <span
                      className="ngu-seg ngu-seg-lts"
                      style={{ left: `${pct(info.bar[1])}%`, width: `${pct(info.bar[2]) - pct(info.bar[1])}%` }}
                    >
                      LTS
                    </span>
                  </>
                ) : (
                  <span className="ngu-seg-none">{major === '20' ? 'Support vorbei' : 'geplant ~ Juni 2027'}</span>
                )}
                <span className="ngu-today" style={{ left: `${pct(TODAY)}%` }}>
                  <span className="ngu-today-label">heute</span>
                </span>
              </div>
              <div className="ngu-axis" aria-hidden="true">
                <span style={{ left: '0%' }}>2025</span>
                <span style={{ left: `${pct(12)}%` }}>2026</span>
                <span style={{ left: `${pct(24)}%` }}>2027</span>
                <span style={{ left: `${pct(36)}%` }}>2028</span>
              </div>
            </div>
            <dl className="ngu-facts">
              <div>
                <dt>Status</dt>
                <dd>{info.status}</dd>
              </div>
              <div>
                <dt>erschienen</dt>
                <dd>{info.released}</dd>
              </div>
              <div>
                <dt>aktiv bis</dt>
                <dd>{info.activeUntil}</dd>
              </div>
              <div>
                <dt>LTS bis</dt>
                <dd>{info.ltsUntil}</dd>
              </div>
            </dl>
          </>
        }
        result={<p role="status">{info.text}</p>}
        note={<>Daten: angular.dev, Releases. Balken auf Monate gerundet.</>}
      />
    </Mini>
  );
}
