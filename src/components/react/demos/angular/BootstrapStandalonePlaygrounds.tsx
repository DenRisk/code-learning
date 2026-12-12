'use client';

import { useId, useState, type ReactNode } from 'react';
import { Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-bootstrap-standalone.css';

/*
 * Drei kleine Modelle für angular/bootstrap-standalone. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Startablauf: index.html → main.ts → Plattform → Root Injector → Initializer → App → erste Change Detection.
 * 2. Provider-Baukasten: provide-Funktionen an/aus, daraus app.config.ts und was verfügbar ist.
 * 3. Standalone-Import-Check: Welche imports braucht ein kleines Template? Meldungen des Compilers als Modell.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngbs-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Startablauf                                                                              */
/* ------------------------------------------------------------------------------------------ */

type FileId = 'index' | 'main' | 'config' | 'app';

const FILES: Record<FileId, { name: string; lines: string[] }> = {
  index: {
    name: 'src/index.html',
    lines: ['<body>', '  <app-root></app-root>', '</body>'],
  },
  main: {
    name: 'src/main.ts',
    lines: ["import { bootstrapApplication } from '@angular/platform-browser';", '', 'bootstrapApplication(App, appConfig)', '  .catch((err) => console.error(err));'],
  },
  config: {
    name: 'src/app/app.config.ts',
    lines: [
      'appConfig = { providers: [',
      '  provideBrowserGlobalErrorListeners(),',
      '  provideRouter(routes),',
      '  provideAppInitializer(() => inject(Settings).load()),',
      ']};',
    ],
  },
  app: {
    name: 'src/app/app.ts',
    lines: ['@Component({', "  selector: 'app-root',", '  template: `<h1>Hallo, {{ title() }}</h1>`,', '})', "export class App { title = signal('Shop'); }"],
  },
};

interface Step {
  title: string;
  text: string;
  file: FileId;
  /** hervorgehobene Zeilen (0-basiert) */
  mark: number[];
}

const STEPS: Step[] = [
  {
    title: 'index.html ist da',
    text: 'Der Browser lädt index.html. Darin steht nur ein leeres <app-root>.',
    file: 'index',
    mark: [1],
  },
  {
    title: 'main.ts startet',
    text: 'Das Bundle lädt, main.ts läuft und ruft bootstrapApplication(App, appConfig) auf.',
    file: 'main',
    mark: [2],
  },
  {
    title: 'Plattform',
    text: 'Angular erstellt die Plattform mit einem Injector für die ganze Seite.',
    file: 'main',
    mark: [2],
  },
  {
    title: 'Root Injector',
    text: 'Aus appConfig.providers baut Angular den Root Injector. Ab jetzt geht inject() für alles darin.',
    file: 'config',
    mark: [1, 2, 3],
  },
  {
    title: 'Initializer',
    text: 'Die App-Initializer laufen. Gibt einer ein Promise zurück, wartet der Start.',
    file: 'config',
    mark: [3],
  },
  {
    title: 'App erstellen',
    text: 'Angular erstellt App und rendert sie in das Element, das zum Selector passt.',
    file: 'app',
    mark: [1],
  },
  {
    title: 'Erste Change Detection',
    text: 'Die erste Change Detection füllt {{ title() }} mit „Shop“. Das Promise löst mit dem ApplicationRef auf.',
    file: 'app',
    mark: [2, 4],
  },
];

const ROOT_PROVIDERS = ['ErrorListeners', 'Router', 'Initializer'];

export function StartablaufPlayground() {
  const [step, setStep] = useState(0);
  const [typo, setTypo] = useState(false);
  const headingId = useId();

  // Mit Tippfehler endet der Ablauf bei Schritt 6 (Index 5)
  const failed = typo && step >= 5;
  const last = failed ? 5 : STEPS.length - 1;
  const s = STEPS[step];
  const file = FILES[s.file];
  const lines = file.lines.map((l) => (typo && s.file === 'app' && l.includes("'app-root'") ? l.replace("'app-root'", "'app-rot'") : l));

  const injReady = step >= 3;
  const platformReady = step >= 2;
  const rendered = step >= 5 && !failed;
  const filled = step >= 6 && !failed;

  const dom = !rendered ? '<app-root></app-root>' : filled ? '<app-root>\n  <h1>Hallo, Shop</h1>\n</app-root>' : '<app-root>\n  <h1>Hallo, </h1>\n</app-root>';

  return (
    <Mini>
      <Playground
        title="Startablauf"
        task={<p>„Weiter“ klicken, dann den Tippfehler an.</p>}
        onReset={() => {
          setStep(0);
          setTypo(false);
        }}
        controls={
          <div className="ngbs-ctl-row">
            <div className="ngbs-stepper">
              <button type="button" className="btn btn-ghost ngbs-btn" onClick={() => setStep((n) => Math.max(0, n - 1))} disabled={step === 0}>
                Zurück
              </button>
              <button type="button" className="btn btn-primary ngbs-btn" onClick={() => setStep((n) => Math.min(last, n + 1))} disabled={step >= last}>
                Weiter
              </button>
            </div>
            <Toggle
              label="Tippfehler"
              checked={typo}
              onChange={(v) => {
                setTypo(v);
                if (v && step > 5) setStep(5);
              }}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbs-start">
            <p className="ngbs-step-head" id={headingId}>
              <span className="ngbs-step-num">
                Schritt {step + 1} von {STEPS.length}
              </span>{' '}
              {s.title}
            </p>
            <div className="ngbs-file" role="group" aria-labelledby={headingId}>
              <p className="ngbs-file-name">{file.name}</p>
              <pre className="ngbs-lines" tabIndex={0}>
                {lines.map((l, i) => (
                  <span key={i} className="ngbs-line" data-mark={s.mark.includes(i) || undefined}>
                    {l || ' '}
                    {'\n'}
                  </span>
                ))}
              </pre>
            </div>
            <div className="ngbs-boxes">
              <div className="ngbs-inj">
                <p className="ngbs-box-title">Injectoren</p>
                <div className="ngbs-layer" data-on={platformReady || undefined}>
                  Plattform{!platformReady && <span className="ngbs-visually-hidden"> (noch nicht)</span>}
                </div>
                <div className="ngbs-layer" data-on={injReady || undefined}>
                  Root Injector{!injReady && <span className="ngbs-visually-hidden"> (noch nicht)</span>}
                  {injReady && <span className="ngbs-chips">{ROOT_PROVIDERS.length} Provider</span>}
                </div>
              </div>
              <div className="ngbs-dom">
                <p className="ngbs-box-title">DOM</p>
                <pre className="ngbs-dom-code" data-error={failed || undefined}>
                  {dom}
                </pre>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status" className="ngbs-result">
            {failed ? (
              <p className="ngbs-err">
                <strong>NG05104: Root element was not found.</strong> Kein &lt;app-rot&gt; im DOM. Das Promise wird abgelehnt, die Seite bleibt leer.
              </p>
            ) : (
              <p>{s.text}</p>
            )}
          </div>
        }
        note={<>Modell, vereinfacht nach der Angular-Doku.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Provider-Baukasten                                                                       */
/* ------------------------------------------------------------------------------------------ */

export function ProviderBaukastenPlayground() {
  const [router, setRouter] = useState(true);
  const [interceptor, setInterceptor] = useState(false);
  const [token, setToken] = useState(false);

  const providers = [
    '    provideBrowserGlobalErrorListeners(),',
    router && '    provideRouter(routes),',
    interceptor && '    provideHttpClient(',
    interceptor && '      withInterceptors([authInterceptor])),',
    token && "    { provide: API_URL, useValue: '/api' },",
  ].filter(Boolean) as string[];
  const entries = 1 + Number(router) + Number(interceptor) + Number(token);

  const code = ['providers: [', ...providers.map((p) => p.slice(2)), '],'].join('\n');

  const features: { label: string; ok: boolean; note: string }[] = [
    { label: 'Routen', ok: router, note: router ? 'provideRouter registriert sie.' : 'Router kennt deine Routen nicht.' },
    { label: 'inject(HttpClient)', ok: true, note: 'geht seit v21 ohne Provider.' },
    { label: 'Interceptor', ok: interceptor, note: interceptor ? 'läuft bei jeder Anfrage.' : 'läuft nie.' },
    { label: 'inject(API_URL)', ok: token, note: token ? 'Wert aus dem Root Injector.' : 'NG0201, sobald ApiService entsteht.' },
  ];
  const okCount = features.filter((f) => f.ok).length;

  return (
    <Mini>
      <Playground
        title="Provider-Baukasten"
        task={<p>Provider schalten: Was kann die App?</p>}
        onReset={() => {
          setRouter(true);
          setInterceptor(false);
          setToken(false);
        }}
        controls={
          <div className="ngbs-toggles">
            <Toggle label="provideRouter(routes)" checked={router} onChange={setRouter} />
            <Toggle label="HTTP mit Interceptor" checked={interceptor} onChange={setInterceptor} />
            <Toggle label="API_URL bereitstellen" checked={token} onChange={setToken} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbs-kit">
            <div className="ngbs-file">
              <p className="ngbs-file-name">app.config.ts</p>
              <pre className="ngbs-lines ngbs-plain" tabIndex={0}>
                {code}
              </pre>
            </div>
            <ul className="ngbs-feats" aria-label="Was die App kann">
              {features.map((f) => (
                <li key={f.label} data-ok={f.ok || undefined}>
                  <span className="ngbs-mark" aria-hidden="true">
                    {f.ok ? '✓' : '✕'}
                  </span>
                  <span>
                    <strong>{f.label}</strong>
                    <span className="ngbs-visually-hidden">{f.ok ? ' geht' : ' geht nicht'}</span>: {f.note}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <p role="status">
            {entries} Provider, {okCount} von {features.length} Funktionen da.
            {!token && ' NG0201 erst zur Laufzeit.'}
          </p>
        }
        note={<>Modell nach der Angular-Doku (v22).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Standalone-Import-Check                                                                  */
/* ------------------------------------------------------------------------------------------ */

type ImportId = 'Avatar' | 'DatePipe' | 'NgIf' | 'CommonModule';

const IMPORTS: ImportId[] = ['Avatar', 'DatePipe', 'NgIf', 'CommonModule'];

const TEMPLATE = `@if (user(); as u) {
  <app-avatar [user]="u" />
  <p>Seit {{ u.joined | date }}</p>
}`;

interface Msg {
  kind: 'Fehler' | 'Warnung' | 'Hinweis';
  text: string;
}

export function ImportCheckPlayground() {
  const [picked, setPicked] = useState<Set<ImportId>>(new Set());
  const legendId = useId();

  const has = (id: ImportId) => picked.has(id);
  const toggle = (id: ImportId) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const msgs: Msg[] = [];
  if (!has('Avatar')) {
    msgs.push({ kind: 'Fehler', text: "NG8001 'app-avatar' is not a known element, dazu NG8002 für [user]" });
  }
  if (!has('DatePipe') && !has('CommonModule')) {
    msgs.push({ kind: 'Fehler', text: "NG8004 No pipe found with name 'date'" });
  }
  if (has('NgIf')) {
    msgs.push({ kind: 'Warnung', text: 'NG8113 NgIf is not used within the template …' });
  }
  if (has('CommonModule')) {
    msgs.push({
      kind: 'Hinweis',
      text: has('DatePipe') ? 'date doppelt da, DatePipe reicht.' : 'Läuft, holt aber ganz CommonModule.',
    });
  }

  const errors = msgs.filter((m) => m.kind === 'Fehler').length;
  const warnings = msgs.filter((m) => m.kind === 'Warnung').length;
  const ideal = has('Avatar') && has('DatePipe') && !has('NgIf') && !has('CommonModule');

  return (
    <Mini>
      <Playground
        title="Welche imports?"
        task={<p>Was gehört in imports von UserCard?</p>}
        onReset={() => setPicked(new Set())}
        controls={
          <fieldset className="ngbs-picks" aria-labelledby={legendId}>
            <legend id={legendId} className="pg-field-head">
              imports
            </legend>
            {IMPORTS.map((id) => (
              <label key={id} className="ngbs-pick">
                <input type="checkbox" checked={has(id)} onChange={() => toggle(id)} />
                <code>{id}</code>
              </label>
            ))}
          </fieldset>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbs-check">
            <div className="ngbs-file">
              <p className="ngbs-file-name">Template von UserCard</p>
              <pre className="ngbs-lines ngbs-plain" tabIndex={0}>
                {TEMPLATE}
              </pre>
            </div>
            <ul className="ngbs-msgs" aria-label="Meldungen des Compilers">
              {msgs.length === 0 && (
                <li data-kind="ok">
                  <strong>Build läuft.</strong> Keine Meldung.
                </li>
              )}
              {msgs.map((m, i) => (
                <li key={i} data-kind={m.kind}>
                  <strong>{m.kind}:</strong> {m.text}
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <p role="status">
            {errors} Fehler, {warnings} Warnungen. {errors > 0 ? 'Der Build bricht ab.' : ideal ? 'Genau richtig. @if braucht keinen Import.' : 'Der Build läuft.'}
          </p>
        }
        note={<>Modell. Codes aus dem Compiler (v22), Texte gekürzt.</>}
      />
    </Mini>
  );
}
