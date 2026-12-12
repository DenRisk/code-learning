'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-di-grundlagen.css';

/*
 * Zwei kleine Modelle für angular/di-grundlagen. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026, 22.3).
 * 1. Abhängigkeitsgraph: CartPage und Header → CartService → ApiService → HttpClient, dazu Logger.
 *    Mit DI: @Service()/providedIn: 'root' liefert eine Instanz pro Root-Injector (angular.dev,
 *    „Creating and using services“). Ein Tausch ist ein Provider-Eintrag an einer Stelle
 *    (app.config.ts oder TestBed-providers, angular.dev „Testing services“).
 *    Ohne DI: Jede Klasse baut ihre Abhängigkeiten mit `new` selbst. Darum gibt es pro Aufrufer
 *    eigene Instanzen, und ein Tausch ändert jede Datei, in der `new` steht.
 * 2. Injection-Context-Prüfer: Regeln aus angular.dev „Injection context“, der Fehlerseite NG0203,
 *    der API-Seite von inject() und runInInjectionContext („inject is only usable synchronously,
 *    and cannot be used in any asynchronous callbacks or after any await points“) und dem
 *    Interceptor-Guide („run in the injection context of the injector which registered them“).
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngdg-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Abhängigkeitsgraph                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Wiring = 'di' | 'new';
type Swap = 'none' | 'logger' | 'api';

type NodeId = 'page' | 'header' | 'cart' | 'api' | 'log' | 'http';

interface GNode {
  id: NodeId;
  x: number;
  y: number;
  w: number;
  kind: 'Component' | 'Service';
}

const NODES: GNode[] = [
  { id: 'page', x: 8, y: 8, w: 140, kind: 'Component' },
  { id: 'header', x: 172, y: 8, w: 140, kind: 'Component' },
  { id: 'cart', x: 90, y: 58, w: 140, kind: 'Service' },
  { id: 'api', x: 8, y: 108, w: 140, kind: 'Service' },
  { id: 'log', x: 172, y: 108, w: 140, kind: 'Service' },
  { id: 'http', x: 8, y: 158, w: 140, kind: 'Service' },
];

const EDGES: [NodeId, NodeId][] = [
  ['page', 'cart'],
  ['header', 'cart'],
  ['cart', 'api'],
  ['cart', 'log'],
  ['api', 'http'],
  ['api', 'log'],
];

const NODE_H = 36;

function label(id: NodeId, swap: Swap) {
  switch (id) {
    case 'page':
      return 'CartPage';
    case 'header':
      return 'Header';
    case 'cart':
      return 'CartService';
    case 'api':
      return swap === 'api' ? 'FakeApiService' : 'ApiService';
    case 'log':
      return swap === 'logger' ? 'RemoteLogger' : 'ConsoleLogger';
    case 'http':
      return 'HttpClient';
  }
}

/** Instanzen im Modell. Ohne DI baut jede CartService-Instanz ihre eigene Kette. */
function instances(id: NodeId, wiring: Wiring, swap: Swap) {
  if (id === 'http' && swap === 'api') return 0; // der Fake braucht kein HttpClient
  if (wiring === 'di') return 1;
  switch (id) {
    case 'page':
    case 'header':
      return 1;
    case 'cart':
    case 'api':
    case 'http':
      return 2;
    case 'log':
      return 4; // je CartService eine, je ApiService eine
  }
}

/** Dateien, deren Code sich für den Tausch ändern muss */
function changedFiles(wiring: Wiring, swap: Swap): { file: string; node?: NodeId; prod: boolean }[] {
  if (swap === 'none') return [];
  if (wiring === 'di') {
    return swap === 'logger'
      ? [{ file: 'app.config.ts', prod: true }]
      : [{ file: 'cart-page.spec.ts', prod: false }];
  }
  return swap === 'logger'
    ? [
        { file: 'cart-service.ts', node: 'cart', prod: true },
        { file: 'api.ts', node: 'api', prod: true },
      ]
    : [{ file: 'cart-service.ts', node: 'cart', prod: true }];
}

function edgePath(a: GNode, b: GNode) {
  const x1 = a.x + a.w / 2;
  const y1 = a.y + NODE_H;
  const x2 = b.x + b.w / 2;
  const y2 = b.y;
  // gleiche Zeile (api → log): seitlich verbinden
  if (Math.abs(a.y - b.y) < 2) {
    return `M${a.x + a.w} ${a.y + NODE_H / 2} L${b.x - 4} ${b.y + NODE_H / 2}`;
  }
  return `M${x1} ${y1} L${x2} ${y2 - 4}`;
}

export function AbhaengigkeitsGraphPlayground() {
  const [wiring, setWiring] = useState<Wiring>('di');
  const [swap, setSwap] = useState<Swap>('none');

  const files = changedFiles(wiring, swap);
  const changedNodes = new Set(files.map((f) => f.node).filter(Boolean));
  const swapped: NodeId | null = swap === 'logger' ? 'log' : swap === 'api' ? 'api' : null;
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n])) as Record<NodeId, GNode>;

  const summary =
    swap === 'none'
      ? wiring === 'di'
        ? 'Je Klasse eine Instanz, von allen geteilt.'
        : 'Instanzen ×2 und ×4. Zwei Warenkörbe: Der Header sieht die Artikel der Seite nicht.'
      : wiring === 'di'
        ? swap === 'logger'
          ? 'Ein Provider-Eintrag. Die Consumer bleiben gleich.'
          : 'Nur der Test bekommt den Fake. Produktionscode bleibt.'
        : swap === 'logger'
          ? 'Jedes new ConsoleLogger() musst du ändern.'
          : 'Für den Test änderst du Produktionscode.';

  return (
    <Mini>
      <Playground
        title="Wer baut was?"
        task={<p>Tausch eine Klasse. Was musst du ändern?</p>}
        onReset={() => {
          setWiring('di');
          setSwap('none');
        }}
        controls={
          <div className="ngdg-ctl">
            <Segmented
              label="Verdrahtung"
              value={wiring}
              options={[
                { value: 'di', label: 'mit DI' },
                { value: 'new', label: 'ohne DI (new)' },
              ]}
              onChange={setWiring}
            />
            <Select
              label="Tausch"
              value={swap}
              options={[
                { value: 'none', label: 'nichts tauschen' },
                { value: 'logger', label: 'Logger → RemoteLogger' },
                { value: 'api', label: 'Api → FakeApiService (Test)' },
              ]}
              onChange={setSwap}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <figure className="ngdg-graph">
            <svg viewBox="0 0 320 198" role="img" aria-labelledby="ngdg-graph-title">
              <title id="ngdg-graph-title">
                {`Abhängigkeiten ${wiring === 'di' ? 'mit DI' : 'ohne DI'}. ` +
                  NODES.map((n) => {
                    const c = instances(n.id, wiring, swap);
                    const parts = [`${label(n.id, swap)}: ${c === 0 ? 'nicht gebraucht' : `${c} Instanz${c === 1 ? '' : 'en'}`}`];
                    if (changedNodes.has(n.id)) parts.push('Code ändern');
                    if (swapped === n.id) parts.push('getauscht');
                    return parts.join(', ');
                  }).join('. ')}
              </title>
              <defs>
                <marker id="ngdg-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" className="ngdg-arrhead" />
                </marker>
              </defs>
              {EDGES.map(([a, b]) => (
                <path
                  key={a + b}
                  d={edgePath(byId[a], byId[b])}
                  className="ngdg-edge"
                  data-off={(b === 'http' && swap === 'api') || undefined}
                  markerEnd="url(#ngdg-arr)"
                />
              ))}
              {NODES.map((n) => {
                const count = instances(n.id, wiring, swap);
                return (
                  <g
                    key={n.id}
                    className="ngdg-node"
                    data-kind={n.kind}
                    data-changed={changedNodes.has(n.id) || undefined}
                    data-swapped={swapped === n.id || undefined}
                    data-off={count === 0 || undefined}
                  >
                    <rect x={n.x} y={n.y} width={n.w} height={NODE_H} rx="8" />
                    <text x={n.x + 10} y={n.y + 15} className="ngdg-name">
                      {label(n.id, swap)}
                    </text>
                    <text x={n.x + 10} y={n.y + 29} className="ngdg-sub">
                      {count === 0
                        ? 'nicht gebraucht'
                        : changedNodes.has(n.id)
                          ? 'Code ändern ✎'
                          : swapped === n.id
                            ? 'getauscht'
                            : n.kind}
                    </text>
                    {count > 1 && (
                      <g className="ngdg-count">
                        <rect x={n.x + n.w - 34} y={n.y - 8} width="30" height="18" rx="9" />
                        <text x={n.x + n.w - 19} y={n.y + 5} textAnchor="middle">
                          ×{count}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </figure>
        }
        computed={[
          {
            label: 'Zu ändern',
            value: files.length === 0 ? '0' : files.map((f) => f.file).join(', '),
          },
        ]}
        result={
          <p role="status" className="ngdg-result">
            {summary}
          </p>
        }
        note={<>Modell nach angular.dev, Angular 22.3.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Injection-Context-Prüfer                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Verdict = 'ok' | 'ng0203';

interface Case {
  title: string;
  code: string;
  answer: Verdict;
  /** Wo der inject()-Aufruf zeitlich läuft */
  where: string;
  /** Position im Zeitstrahl: im Context oder danach */
  zone: 'ctx' | 'later' | 'borrowed';
  why: string;
}

const CASES: Case[] = [
  {
    title: 'Feld-Initialisierer',
    code: `export class CartPage {
  private cart = inject(CartService);
}`,
    answer: 'ok',
    where: 'beim Erstellen',
    zone: 'ctx',
    why: 'Felder bekommen ihren Wert beim Erstellen der Instanz.',
  },
  {
    title: 'Konstruktor',
    code: `private cart: CartService;
constructor() {
  this.cart = inject(CartService);
}`,
    answer: 'ok',
    where: 'beim Erstellen',
    zone: 'ctx',
    why: 'Der Konstruktor läuft beim Erstellen.',
  },
  {
    title: 'ngOnInit',
    code: `ngOnInit() {
  const cart = inject(CartService);
}`,
    answer: 'ng0203',
    where: 'im Hook, danach',
    zone: 'later',
    why: 'Hooks laufen nach dem Erstellen: zu spät. Hol den Service als Feld.',
  },
  {
    title: 'setTimeout-Callback',
    code: `constructor() {
  setTimeout(() => {
    const log = inject(Logger);
  });
}`,
    answer: 'ng0203',
    where: 'im Callback, später',
    zone: 'later',
    why: 'Der Callback läuft, wenn der Konstruktor längst fertig ist.',
  },
  {
    title: 'Funktionaler Guard',
    code: `const authGuard: CanActivateFn = () => {
  return inject(AuthService).isLoggedIn();
};`,
    answer: 'ok',
    where: 'vom Router gerufen',
    zone: 'borrowed',
    why: 'Der Router ruft Guards im Injection Context auf.',
  },
  {
    title: 'Guard mit await',
    code: `const authGuard: CanActivateFn = async () => {
  await loadConfig();
  return inject(AuthService).isLoggedIn();
};`,
    answer: 'ng0203',
    where: 'nach dem await',
    zone: 'later',
    why: 'Nach dem await läuft der Rest später, ohne Context. Erst injizieren, dann await.',
  },
  {
    title: 'runInInjectionContext',
    code: `injector = inject(Injector);
print() {
  runInInjectionContext(this.injector, () => {
    inject(Logger).info('Druck');
  });
}`,
    answer: 'ok',
    where: 'geliehener Context',
    zone: 'borrowed',
    why: 'Die Funktion öffnet einen Context, solange fn synchron läuft.',
  },
  {
    title: 'Funktionaler Interceptor',
    code: `const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  return next(req);
};`,
    answer: 'ok',
    where: 'von HttpClient gerufen',
    zone: 'borrowed',
    why: 'Interceptors laufen im Context des Injectors, der sie registriert.',
  },
];

const VERDICT_TEXT: Record<Verdict, string> = { ok: 'geht', ng0203: 'NG0203' };

export function InjectionContextPlayground() {
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState<Verdict | null>(null);
  const c = CASES[idx];
  const correct = guess === c.answer;

  const go = (i: number) => {
    setIdx(i);
    setGuess(null);
  };

  return (
    <Mini>
      <Playground
        title="Injection-Context-Prüfer"
        task={<p>Geht inject() hier, oder kommt NG0203?</p>}
        onReset={() => go(0)}
        controls={
          <nav className="ngdg-cases" aria-label="Codebeispiele">
            {CASES.map((k, i) => (
              <button
                key={k.title}
                type="button"
                className="ngdg-case"
                aria-current={i === idx ? 'step' : undefined}
                aria-label={`Beispiel ${i + 1}: ${k.title}`}
                onClick={() => go(i)}
              >
                {i + 1}
              </button>
            ))}
          </nav>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdg-quiz">
            <p className="ngdg-case-title">
              {idx + 1} von {CASES.length}: <strong>{c.title}</strong>
            </p>
            <pre className="ngdg-snippet" tabIndex={0} aria-label={`Code: ${c.title}`}>
              <code>{c.code}</code>
            </pre>
            <div className="ngdg-choices" role="group" aria-label="Deine Antwort">
              {(['ok', 'ng0203'] as const).map((v) => (
                <button key={v} type="button" className="ngdg-choice" aria-pressed={guess === v} onClick={() => setGuess(v)}>
                  {v === 'ok' ? 'geht' : 'NG0203'}
                </button>
              ))}
            </div>
            <div className="ngdg-strip" aria-hidden="true" data-open={guess === null || undefined}>
              <span className="ngdg-zone" data-zone="ctx" data-here={(guess !== null && c.zone !== 'later') || undefined}>
                {guess !== null && c.zone !== 'later' ? c.where : 'Injection Context'}
              </span>
              <span className="ngdg-zone" data-zone="later" data-here={(guess !== null && c.zone === 'later') || undefined}>
                {guess !== null && c.zone === 'later' ? c.where : 'kein Context'}
              </span>
            </div>
          </div>
        }
        result={
          <div role="status" className="ngdg-verdict" data-state={guess === null ? 'open' : correct ? 'ok' : 'no'}>
            {guess === null ? (
              <p>Wähl „geht“ oder „NG0203“.</p>
            ) : (
              <p>
                <strong>
                  {correct ? 'Stimmt:' : 'Nicht ganz:'} {VERDICT_TEXT[c.answer]}.
                </strong>{' '}
                <span className="ngdg-sr">Ort: {c.where}. </span>
                {c.why}
              </p>
            )}
          </div>
        }
        note={<>Modell nach angular.dev, Angular 22.3.</>}
      />
    </Mini>
  );
}
