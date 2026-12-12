'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-provider-arten.css';

/*
 * Drei kleine Modelle für angular/provider-arten. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026, Angular 22.3).
 * Grundlage: angular.dev „Defining dependency providers“, Fehlerseiten NG0201/NG0207 und der Quellcode
 * von r3_injector.ts / errors_di.ts (Branch 22.3.x).
 * 1. Rezept-Labor: Token + Rezept + multi → Provider-Code, was inject() liefert, Fehler.
 * 2. useClass oder useExisting: eine oder zwei Instanzen, mit Zählern.
 * 3. Wohin darf der Provider? Environment Injector oder Element Injector.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngpa-mini">{children}</div>;
}

function Inst({ n, children }: { n: number; children: ReactNode }) {
  return (
    <span className="ngpa-inst" data-i={n}>
      <span className="ngpa-inst-n">#{n}</span> {children}
    </span>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Provider-Rezept-Labor                                                                    */
/* ------------------------------------------------------------------------------------------ */

type TokenId = 'Logger' | 'API_URL' | 'CLOCK' | 'HTTP_INTERCEPTORS';
type Recipe = 'useClass' | 'useValue' | 'useFactory' | 'useExisting';

const TOKEN_OPTIONS = [
  { value: 'Logger', label: 'Logger' },
  { value: 'API_URL', label: 'API_URL' },
  { value: 'CLOCK', label: 'CLOCK' },
  { value: 'HTTP_INTERCEPTORS', label: 'HTTP_INTERCEPTORS' },
] as const;

const TOKEN_KIND: Record<TokenId, string> = {
  Logger: 'abstrakte Klasse',
  API_URL: 'InjectionToken<string>',
  CLOCK: 'InjectionToken<Clock>',
  HTTP_INTERCEPTORS: 'Liste, klassisch',
};

const RECIPE_OPTIONS = [
  { value: 'useClass', label: 'useClass' },
  { value: 'useValue', label: 'useValue' },
  { value: 'useFactory', label: 'useFactory' },
  { value: 'useExisting', label: 'useExisting' },
] as const;

interface Part {
  text: string;
  inst?: number;
}
interface Lookup {
  where: string;
  expr: string;
  parts: Part[];
  array?: boolean;
}
type ErrKind = 'NG-Fehler' | 'Dev-Fehler' | 'Laufzeitfehler' | 'Typ-Falle';
interface Outcome {
  /** Zeilen in providers: [ … ] */
  lines: string[];
  lookups: Lookup[];
  error?: { kind: ErrKind; text: string };
  note: string;
}

function recipeLine(token: TokenId, recipe: Recipe, multi: boolean): string {
  const m = multi ? ', multi: true' : '';
  const map: Record<TokenId, Record<Recipe, string>> = {
    Logger: {
      useClass: `{ provide: Logger, useClass: ConsoleLogger${m} },`,
      useValue: `{ provide: Logger, useValue: { log: (t: string) => console.log(t) }${m} },`,
      useFactory: `{ provide: Logger, useFactory: () => isDevMode() ? new ConsoleLogger() : new NoopLogger()${m} },`,
      useExisting: `{ provide: Logger, useExisting: ConsoleLogger${m} },`,
    },
    API_URL: {
      useClass: `{ provide: API_URL, useClass: ApiConfig${m} },`,
      useValue: `{ provide: API_URL, useValue: '/api'${m} },`,
      useFactory: `{ provide: API_URL, useFactory: () => isDevMode() ? 'http://localhost:8080/api' : '/api'${m} },`,
      useExisting: `{ provide: API_URL, useExisting: BASE_URL${m} },`,
    },
    CLOCK: {
      useClass: `{ provide: CLOCK, useClass: SystemClock${m} },`,
      useValue: `{ provide: CLOCK, useValue: { now: () => 0 }${m} },`,
      useFactory: `{ provide: CLOCK, useFactory: (start: number) => new FakeClock(start), deps: [START_TIME]${m} },`,
      useExisting: `{ provide: CLOCK, useExisting: SystemClock${m} },`,
    },
    HTTP_INTERCEPTORS: {
      useClass: `{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor${m} },`,
      useValue: `{ provide: HTTP_INTERCEPTORS, useValue: { intercept: (req, next) => next.handle(req) }${m} },`,
      useFactory: `{ provide: HTTP_INTERCEPTORS, useFactory: () => new RetryInterceptor(3)${m} },`,
      useExisting: `{ provide: HTTP_INTERCEPTORS, useExisting: AuthInterceptor${m} },`,
    },
  };
  return map[token][recipe];
}

function computeOutcome(token: TokenId, recipe: Recipe, multi: boolean): Outcome {
  const line = recipeLine(token, recipe, multi);

  if (token === 'HTTP_INTERCEPTORS') {
    const lines = [
      'provideHttpClient(withInterceptorsFromDi()),',
      '{ provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true }, // Bibliothek',
      ...(recipe === 'useExisting' ? ['AuthInterceptor,'] : []),
      line,
    ];
    if (!multi) {
      return {
        lines,
        lookups: [],
        error: { kind: 'Dev-Fehler', text: 'Cannot mix multi providers and regular providers' },
        note: 'Ein Token ist entweder eine Liste (multi) oder ein Einzelwert. Mischen meldet Angular im Dev-Modus schon beim Aufbau des Injectors.',
      };
    }
    const second: Record<Recipe, string> = {
      useClass: 'AuthInterceptor',
      useValue: 'Objekt mit intercept()',
      useFactory: 'RetryInterceptor',
      useExisting: 'AuthInterceptor',
    };
    const lookups: Lookup[] = [
      {
        where: 'HttpClient intern',
        expr: 'inject(HTTP_INTERCEPTORS)',
        parts: [{ text: 'LoggingInterceptor', inst: 1 }, { text: second[recipe], inst: 2 }],
        array: true,
      },
    ];
    if (recipe === 'useExisting') {
      lookups.push({ where: 'AuthStatus', expr: 'inject(AuthInterceptor)', parts: [{ text: 'AuthInterceptor', inst: 2 }] });
    }
    return {
      lines,
      lookups,
      note:
        recipe === 'useExisting'
          ? 'Die Liste enthält dieselbe Instanz wie inject(AuthInterceptor).'
          : 'Jeder multi-Provider hängt einen Eintrag an. Die Reihenfolge ist die Reihenfolge der Registrierung.',
    };
  }

  if (token === 'Logger') {
    const lines = ['ConsoleLogger,', line];
    const firstText: Record<Recipe, string> = {
      useClass: 'ConsoleLogger',
      useValue: 'Objekt mit log()',
      useFactory: 'ConsoleLogger (Dev-Modus)',
      useExisting: 'ConsoleLogger',
    };
    const loggerInst = 1;
    const consoleInst = recipe === 'useExisting' ? 1 : 2;
    const lookups: Lookup[] = [
      { where: 'Header, Footer', expr: 'inject(Logger)', parts: [{ text: firstText[recipe], inst: loggerInst }], array: multi },
      { where: 'Settings', expr: 'inject(ConsoleLogger)', parts: [{ text: 'ConsoleLogger', inst: consoleInst }] },
    ];
    const notes: Record<Recipe, string> = {
      useClass: 'useClass baut für das Token Logger eine eigene Instanz. inject(ConsoleLogger) bekommt eine zweite.',
      useValue: 'Der Wert steht schon fest. Angular gibt genau dieses Objekt heraus, für alle dasselbe.',
      useFactory: 'Die Factory läuft beim ersten inject(Logger). Angular merkt sich das Ergebnis.',
      useExisting: 'Alias: Logger zeigt auf den Eintrag von ConsoleLogger. Es gibt nur eine Instanz.',
    };
    return {
      lines,
      lookups,
      error: multi ? { kind: 'Laufzeitfehler', text: 'TypeError: logger.log is not a function' } : undefined,
      note: multi ? 'multi macht aus dem Token eine Liste. Laut Typ ist inject(Logger) ein Logger, du bekommst aber ein Array.' : notes[recipe],
    };
  }

  if (token === 'API_URL') {
    const lines = [...(recipe === 'useExisting' ? ["{ provide: BASE_URL, useValue: '/api' },"] : []), line];
    const value: Record<Recipe, Part> = {
      useClass: { text: 'ApiConfig', inst: 1 },
      useValue: { text: "'/api'" },
      useFactory: { text: "'http://localhost:8080/api'" },
      useExisting: { text: "'/api'" },
    };
    const lookups: Lookup[] = [
      { where: 'OrderApi, UserApi', expr: 'inject(API_URL)', parts: [value[recipe]], array: multi },
    ];
    const notes: Record<Recipe, string> = {
      useClass: 'Das Provider-Objekt ist nicht an den Token-Typ gebunden. Statt eines Strings kommt ein Objekt: die Anfrage geht an „[object Object]/orders“.',
      useValue: 'Ein fester Wert. Typisch für Konfiguration und Konstanten.',
      useFactory: 'Die Factory rechnet den Wert beim ersten inject() aus (hier im Dev-Modus).',
      useExisting: 'API_URL ist ein zweiter Name für BASE_URL. Praktisch, wenn ein Token umbenannt wird.',
    };
    let error: Outcome['error'];
    if (multi) error = { kind: 'Typ-Falle', text: "Array statt string: ['…']. TypeScript merkt es nicht." };
    else if (recipe === 'useClass') error = { kind: 'Typ-Falle', text: 'Objekt statt string. TypeScript merkt es nicht.' };
    return {
      lines,
      lookups,
      error,
      note: multi ? 'Mit multi ist der Wert eine Liste, der Typ InjectionToken<string> bleibt aber gleich.' : notes[recipe],
    };
  }

  // CLOCK
  const lines = [...(recipe === 'useFactory' ? ['{ provide: START_TIME, useValue: 0 },'] : []), line];
  if (recipe === 'useExisting') {
    return {
      lines,
      lookups: [],
      error: { kind: 'NG-Fehler', text: 'NG0201: No provider for SystemClock found' },
      note: 'Der Alias zeigt ins Leere: SystemClock steht in keinem providers und hat kein providedIn. Lösung: SystemClock zusätzlich eintragen.',
    };
  }
  const value: Record<Exclude<Recipe, 'useExisting'>, Part> = {
    useClass: { text: 'SystemClock', inst: 1 },
    useValue: { text: 'Objekt mit now() → 0', inst: 1 },
    useFactory: { text: 'FakeClock(0)', inst: 1 },
  };
  const notes: Record<Exclude<Recipe, 'useExisting'>, string> = {
    useClass: 'Ein Interface gibt es zur Laufzeit nicht. Das InjectionToken CLOCK ist der Schlüssel, SystemClock die Umsetzung.',
    useValue: 'Eine feste Uhr, zum Beispiel für Tests. Jeder bekommt dasselbe Objekt.',
    useFactory: 'Klassische Form: deps nennt die Abhängigkeiten in der Reihenfolge der Parameter. Modern: inject(START_TIME) in der Factory.',
  };
  return {
    lines,
    lookups: [
      { where: 'Timer, Uhr', expr: 'inject(CLOCK)', parts: [value[recipe]], array: multi },
    ],
    error: multi ? { kind: 'Laufzeitfehler', text: 'TypeError: clock.now is not a function' } : undefined,
    note: multi ? 'multi macht aus dem Token eine Liste. Laut Typ ist inject(CLOCK) eine Clock, du bekommst aber ein Array.' : notes[recipe],
  };
}

export function RezeptLaborPlayground() {
  const [token, setToken] = useState<TokenId>('Logger');
  const [recipe, setRecipe] = useState<Recipe>('useClass');
  const [multi, setMulti] = useState(false);

  const out = computeOutcome(token, recipe, multi);
  const code = out.lines.join('\n');
  const insts = new Set(out.lookups.flatMap((l) => l.parts.map((p) => p.inst).filter((n): n is number => n !== undefined)));

  return (
    <Mini>
      <Playground
        title="Provider-Rezept-Labor"
        task={<p>Was liefert inject()?</p>}
        onReset={() => {
          setToken('Logger');
          setRecipe('useClass');
          setMulti(false);
        }}
        controls={
          <div className="ngpa-ctl">
            <div className="ngpa-two">
              <Select label="Token" value={token} options={TOKEN_OPTIONS} onChange={setToken} />
              <Select label="Rezept" value={recipe} options={RECIPE_OPTIONS} onChange={setRecipe} />
            </div>
            <Toggle label="multi: true" checked={multi} onChange={setMulti} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngpa-lab">
            <div className="ngpa-file">
              <p className="ngpa-file-name">
                providers · {token}: {TOKEN_KIND[token]}
              </p>
              <pre className="ngpa-code" tabIndex={0} aria-label="Provider-Code">
                {code}
              </pre>
            </div>
            {out.lookups.length > 0 ? (
              <ul className="ngpa-lookups" aria-label="Was inject() liefert">
                {out.lookups.map((l, i) => (
                  <li key={i}>
                    <span className="ngpa-where">
                      {l.where}: <code>{l.expr}</code>
                    </span>
                    <span className="ngpa-val">
                      {l.array && <span className="ngpa-brk">[</span>}
                      {l.parts.map((p, j) =>
                        p.inst !== undefined ? (
                          <Inst key={j} n={p.inst}>
                            {p.text}
                          </Inst>
                        ) : (
                          <code key={j} className="ngpa-lit">
                            {p.text}
                          </code>
                        ),
                      )}
                      {l.array && <span className="ngpa-brk">]</span>}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ngpa-none">inject() kommt nicht so weit.</p>
            )}
          </div>
        }
        result={
          <p role="status">
            {out.error && (
              <span className="ngpa-err" data-kind={out.error.kind}>
                <strong>{out.error.kind}:</strong> <code>{out.error.text}</code>
              </span>
            )}
            {out.lookups.length > 0 && insts.size > 0 && <strong>{insts.size === 1 ? '1 Instanz. ' : `${insts.size} Instanzen. `}</strong>}
            {out.note}
          </p>
        }
        note={<>Modell (v22.3), Fehlertexte gekürzt.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. useClass oder useExisting                                                                */
/* ------------------------------------------------------------------------------------------ */

type AliasRecipe = 'useClass' | 'useExisting';

const ALIAS_OPTIONS = [
  { value: 'useClass', label: 'useClass' },
  { value: 'useExisting', label: 'useExisting' },
] as const;

export function InstanzenPlayground() {
  const [recipe, setRecipe] = useState<AliasRecipe>('useClass');
  const [counts, setCounts] = useState<[number, number]>([0, 0]);

  const shared = recipe === 'useExisting';
  // Header nutzt inject(Logger), Footer nutzt inject(ConsoleLogger)
  const headerInst = 1;
  const footerInst = shared ? 1 : 2;

  const log = (inst: number) =>
    setCounts(([a, b]) => (inst === 1 ? [a + 1, b] : [a, b + 1]));

  const code = ['ConsoleLogger,', `{ provide: Logger, ${recipe}: ConsoleLogger },`].join('\n');
  const total = counts[0] + counts[1];

  return (
    <Mini>
      <Playground
        title="Eine oder zwei Instanzen?"
        task={<p>Rezept wählen, dann beide „log()“ klicken.</p>}
        onReset={() => {
          setRecipe('useClass');
          setCounts([0, 0]);
        }}
        controls={
          <Segmented
            label="Rezept für Logger"
            value={recipe}
            options={ALIAS_OPTIONS}
            onChange={(r) => {
              setRecipe(r);
              setCounts([0, 0]);
            }}
          />
        }
        previewLabel="Modell"
        preview={
          <div className="ngpa-alias">
            <pre className="ngpa-code ngpa-code-sm" tabIndex={0} aria-label="Provider-Code">
              {code}
            </pre>
            <div className="ngpa-consumers">
              <div className="ngpa-consumer">
                <p>
                  <strong>Header</strong>
                  <br />
                  <code>inject(Logger)</code>
                </p>
                <button type="button" className="btn btn-primary ngpa-btn" onClick={() => log(headerInst)}>
                  Header: log()
                </button>
              </div>
              <div className="ngpa-consumer">
                <p>
                  <strong>Footer</strong>
                  <br />
                  <code>inject(ConsoleLogger)</code>
                </p>
                <button type="button" className="btn btn-primary ngpa-btn" onClick={() => log(footerInst)}>
                  Footer: log()
                </button>
              </div>
            </div>
            <ul className="ngpa-instances" aria-label="Instanzen im Injector">
              <li className="ngpa-ibox" data-i="1" data-wide={shared || undefined}>
                <Inst n={1}>ConsoleLogger</Inst>
                <span className="ngpa-count">
                  {counts[0]} {counts[0] === 1 ? 'Eintrag' : 'Einträge'}
                </span>
                <span className="ngpa-users">{shared ? 'Header und Footer' : 'nur Header'}</span>
              </li>
              {!shared && (
                <li className="ngpa-ibox" data-i="2">
                  <Inst n={2}>ConsoleLogger</Inst>
                  <span className="ngpa-count">
                    {counts[1]} {counts[1] === 1 ? 'Eintrag' : 'Einträge'}
                  </span>
                  <span className="ngpa-users">nur Footer</span>
                </li>
              )}
            </ul>
          </div>
        }
        result={
          <p role="status">
            <strong>{shared ? '1 Instanz.' : '2 Instanzen.'}</strong>{' '}
            {total === 0
              ? shared
                ? 'Logger ist nur ein zweiter Name für ConsoleLogger.'
                : 'Logger und ConsoleLogger sind zwei getrennte Einträge im Injector.'
              : shared
                ? `Beide schreiben in denselben Log: ${counts[0]} Einträge.`
                : `Getrennte Logs: Header sieht ${counts[0]}, Footer sieht ${counts[1]}.`}
          </p>
        }
        note={<>Modell. Rezept wechseln startet die App neu.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wohin darf der Provider?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type ItemId = 'value' | 'fnArray' | 'fnEnv' | 'import';
type Target = 'app' | 'route' | 'component';

const ITEM_OPTIONS = [
  { value: 'value', label: "{ provide: API_URL, useValue: '/api' }" },
  { value: 'fnArray', label: 'provideAnalytics() → Provider[]' },
  { value: 'fnEnv', label: 'provideAnalytics() → EnvironmentProviders' },
  { value: 'import', label: 'importProvidersFrom(ChartsModule)' },
] as const;

const TARGET_OPTIONS = [
  { value: 'app', label: 'App' },
  { value: 'route', label: 'Route' },
  { value: 'component', label: 'Komponente' },
] as const;

const ITEM_CODE: Record<ItemId, string> = {
  value: "{ provide: API_URL, useValue: '/api' }",
  fnArray: "provideAnalytics({ id: 'G-1' })",
  fnEnv: "provideAnalytics({ id: 'G-1' })",
  import: 'importProvidersFrom(ChartsModule)',
};

const TARGET_CODE: Record<Target, string[]> = {
  app: ['// app.config.ts', 'appConfig = { providers: [ITEM] }'],
  route: ['// admin.routes.ts', "{ path: 'admin', providers: [ITEM] }"],
  component: ['// chart-card.ts', '@Component({ providers: [ITEM] })'],
};

export function OrtPlayground() {
  const [item, setItem] = useState<ItemId>('fnEnv');
  const [target, setTarget] = useState<Target>('component');

  const isEnv = item === 'fnEnv' || item === 'import';
  const isComp = target === 'component';
  const typeName = item === 'value' ? 'Provider' : item === 'fnArray' ? 'Provider[]' : 'EnvironmentProviders';

  let status: 'ok' | 'warn' | 'err' = 'ok';
  let message: ReactNode;
  if (isComp && isEnv) {
    status = 'err';
    message = (
      <>
        Typfehler beim Build. Sonst im Dev-Modus{' '}
        <code>
          NG0207:{' '}
          {item === 'import'
            ? "Invalid providers from 'importProvidersFrom' present in a non-environment injector."
            : 'Invalid providers present in a non-environment injector.'}
        </code>
      </>
    );
  } else if (isComp && item === 'fnArray') {
    status = 'warn';
    message = <>Läuft ohne Warnung. Aber jede ChartCard bekommt ein eigenes AnalyticsService. Davor schützt EnvironmentProviders.</>;
  } else if (isComp) {
    message = <>Erlaubt. ChartCard und ihre Kinder sehen diesen Wert, der Rest der App nicht.</>;
  } else if (target === 'route') {
    message = <>Erlaubt. Die Route hat einen eigenen Environment Injector. Alles darunter sieht die Provider.</>;
  } else {
    message = <>Erlaubt. Der Root Injector ist ein Environment Injector. Die ganze App sieht die Provider.</>;
  }

  const code = TARGET_CODE[target].map((l) => l.replace('ITEM', ITEM_CODE[item])).join('\n');
  const layers: { id: Target; label: string; kind: string }[] = [
    { id: 'app', label: 'Root', kind: 'Environment Injector' },
    { id: 'route', label: 'Route admin', kind: 'Environment Injector' },
    { id: 'component', label: 'ChartCard', kind: 'Element Injector' },
  ];

  return (
    <Mini>
      <Playground
        title="Wohin darf der Provider?"
        task={<p>Provider und Ort wählen.</p>}
        onReset={() => {
          setItem('fnEnv');
          setTarget('component');
        }}
        controls={
          <div className="ngpa-ctl">
            <Select label="Provider" value={item} options={ITEM_OPTIONS} onChange={setItem} />
            <Segmented label="Eintragen in" value={target} options={TARGET_OPTIONS} onChange={setTarget} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngpa-where-box">
            <pre className="ngpa-code ngpa-code-sm" tabIndex={0} aria-label="Code">
              {code}
            </pre>
            <ol className="ngpa-layers" aria-label="Injectoren von außen nach innen">
              {layers.map((l, i) => (
                <li key={l.id} className="ngpa-layer" data-on={l.id === target || undefined} data-status={l.id === target ? status : undefined} style={{ marginLeft: `${i * 14}px` }}>
                  <span className="ngpa-layer-name">{l.label}</span>
                  <span className="ngpa-layer-kind">{l.kind}</span>
                  {l.id === target && (
                    <span className="ngpa-chip">
                      {status === 'err' ? '✕' : status === 'warn' ? '!' : '✓'} {typeName}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngpa-ort-result" data-status={status}>
            {message}
          </p>
        }
        note={<>Modell nach angular.dev und Quellcode (v22.3).</>}
      />
    </Mini>
  );
}
