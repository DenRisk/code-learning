'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BehaviorSubject, Subject } from 'rxjs';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-kommunikation-strategien.css';

/*
 * Drei kleine Modelle für angular/kommunikation-strategien. Hier läuft kein Angular
 * (geprüft Dezember 2026, Angular 22.3).
 * 1. Wegweiser: eigene Empfehlung nach Abstand, Lebensdauer und URL. Keine offizielle Regel.
 * 2. Service-Scope: Route-providers erzeugen einen eigenen EnvironmentInjector je Route
 *    (angular.dev/api/router/Route). Komponenten-providers: jede Instanz der Komponente bekommt
 *    eine eigene Service-Instanz (Hierarchical DI Guide). Route-Injectors bleiben ohne
 *    withAutoCleanupInjectors() bestehen (router/src/provide_router.ts, 22.2). Fehlt ein Provider: NG0201.
 * 3. Später Abonnent: Subject und BehaviorSubject sind echtes RxJS, das Signal ist ein Modell.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngks-mini">{children}</div>;
}

function Code({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="ngks-code-wrap">
      {label && <span className="ngks-code-label">{label}</span>}
      <pre className="ngks-code">{children}</pre>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Kommunikations-Wegweiser                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Scenario = 'kind' | 'geschwister' | 'tief' | 'tabs' | 'routen';
type Life = 'ansicht' | 'navigation' | 'reload';

const TREE: { id: string; label: string; depth: number }[] = [
  { id: 'shop', label: 'ShopPage (/shop)', depth: 0 },
  { id: 'filter', label: 'Filter', depth: 1 },
  { id: 'list', label: 'ProductList', depth: 1 },
  { id: 'card', label: 'ProductCard', depth: 2 },
  { id: 'add', label: 'AddButton', depth: 3 },
  { id: 'tabs', label: 'Tabs', depth: 1 },
  { id: 'tab', label: 'Tab', depth: 2 },
  { id: 'checkout', label: 'CheckoutPage (/checkout)', depth: 0 },
];

const SCENARIOS: Record<Scenario, { label: string; a: string; b: string; distance: string; life: Life }> = {
  kind: { label: 'Liste und Karte (Eltern, Kind)', a: 'list', b: 'card', distance: 'direkt', life: 'ansicht' },
  geschwister: { label: 'Filter und Liste (Geschwister)', a: 'filter', b: 'list', distance: 'Geschwister', life: 'ansicht' },
  tief: { label: 'AddButton und ShopPage (weit weg)', a: 'add', b: 'shop', distance: '2 Ebenen dazwischen', life: 'ansicht' },
  tabs: { label: 'Tab und Tabs (gehören zusammen)', a: 'tab', b: 'tabs', distance: 'Kind im Content', life: 'ansicht' },
  routen: { label: 'Shop und Checkout (zwei Routen)', a: 'shop', b: 'checkout', distance: 'nie gleichzeitig da', life: 'navigation' },
};

const SCENARIO_OPTIONS = (Object.keys(SCENARIOS) as Scenario[]).map((value) => ({ value, label: SCENARIOS[value].label }));

const LIFE_OPTIONS: { value: Life; label: string }[] = [
  { value: 'ansicht', label: 'wie die Ansicht' },
  { value: 'navigation', label: 'über Navigation' },
  { value: 'reload', label: 'nach Neuladen' },
];

const URL_KEY: Record<Scenario, string> = { kind: 'product', geschwister: 'q', tief: 'view', tabs: 'tab', routen: 'coupon' };

interface Rec {
  title: string;
  why: string;
  code: string;
}

function recommend(s: Scenario, life: Life, url: boolean): Rec {
  if (url) {
    const key = URL_KEY[s];
    return {
      title: 'URL-Parameter',
      why:
        'Überlebt Neuladen, teilbar. ' +
        (s === 'routen' || s === 'tief' ? 'Input Binding macht es zum Input.' : 'Als Input nur in der gerouteten Komponente.'),
      code: `readonly ${key} = input<string>();
router.navigate([], { queryParams:
  { ${key}: 'neu' } });`,
    };
  }
  if (life === 'reload') {
    return {
      title: 'Service in root, der speichert',
      why: 'Ein Service lebt nur bis zum Neuladen. Darum speichert er: Server oder Browser.',
      code: `private items = signal(loadCart());
private persist = effect(() =>
  saveCart(this.items()));`,
    };
  }
  if (life === 'navigation') {
    return {
      title: 'Service in root',
      why: 'Lebt länger als die Seiten. Ein Service in root lebt so lange wie die App.' + (s === 'routen' ? ' Wird er groß: Store.' : ''),
      code: `@Service() export class CartStore {
  private items = signal<Item[]>([]);
  add(i: Item) { /* update() */ } }`,
    };
  }
  switch (s) {
    case 'kind':
      return {
        title: 'input() und output()',
        why: 'Direkte Nachbarn: Daten per Input hinunter, Ereignisse per Output hinauf. Sichtbar im Template, leicht zu testen.',
        code: `<app-product-card [product]="p"
  (selected)="open(p.id)" />`,
      };
    case 'geschwister':
      return {
        title: 'Zustand ins gemeinsame Eltern heben',
        why: 'ShopPage hält ein Signal und gibt es an beide. Bei vielen Ebenen dazwischen: Service in ShopPage.',
        code: `query = signal(''); // in ShopPage
<app-filter [(query)]="query" />
<app-list [query]="query()" />`,
      };
    case 'tief':
      return {
        title: 'Service in den providers von ShopPage',
        why: 'Die Ebenen dazwischen brauchen ihn nicht. Eine Instanz je ShopPage.',
        code: `@Component({ providers: [ShopState] })
export class ShopPage {}
shop = inject(ShopState); // AddButton`,
      };
    case 'tabs':
      return {
        title: 'Tab injiziert Tabs',
        why: 'Compound Component: Der Tab holt sich die Gruppe und liest ihr Signal. Kein Input, kein Output.',
        code: `tabs = inject(Tabs);
active = computed(() =>
  this.tabs.selected() === this.id());`,
      };
    case 'routen':
      return {
        title: 'Nichts teilen oder mitgeben',
        why: 'Zwei Routen sind nie gleichzeitig aktiv. Braucht Checkout einen Wert, gib ihn beim Navigieren mit.',
        code: `router.navigate(['/checkout'],
  { queryParams: { coupon: 'X' } });
coupon = input<string>(); // Checkout`,
      };
  }
}

export function WegweiserPlayground() {
  const [scenario, setScenario] = useState<Scenario>('kind');
  const [life, setLife] = useState<Life>('ansicht');
  const [url, setUrl] = useState<'nein' | 'ja'>('nein');
  const sc = SCENARIOS[scenario];
  const rec = recommend(scenario, life, url === 'ja');

  const pick = (s: Scenario) => {
    setScenario(s);
    setLife(SCENARIOS[s].life);
    setUrl('nein');
  };

  return (
    <Mini>
      <Playground
        title="Kommunikations-Wegweiser"
        task={<p>Wer redet mit wem? Dann zwei Fragen.</p>}
        onReset={() => pick('kind')}
        controls={
          <>
            <Select label="Szenario (A und B im Baum)" value={scenario} options={SCENARIO_OPTIONS} onChange={pick} />
            <div className="ngks-row ngks-row--pair">
              <Select label="Zustand lebt …" value={life} options={LIFE_OPTIONS} onChange={setLife} />
              <Select
                label="In die URL?"
                value={url}
                options={[
                  { value: 'nein', label: 'nein' },
                  { value: 'ja', label: 'ja, teilbar' },
                ]}
                onChange={setUrl}
              />
            </div>
          </>
        }
        preview={
          <ul className="ngks-tree" aria-label={`Komponentenbaum. A: ${TREE.find((n) => n.id === sc.a)?.label}, B: ${TREE.find((n) => n.id === sc.b)?.label}`}>
            {TREE.map((n) => {
              const mark = n.id === sc.a ? 'A' : n.id === sc.b ? 'B' : '';
              return (
                <li key={n.id} className="ngks-node" data-mark={mark || undefined} style={{ paddingInlineStart: `${n.depth * 16 + 6}px` }}>
                  <span className="ngks-node-name">{n.label}</span>
                  {mark && <b className="ngks-node-mark">{mark}</b>}
                </li>
              );
            })}
          </ul>
        }
        result={
          <div className="ngks-rec">
            <p aria-live="polite">
              <span className="ngks-dist">Abstand: {sc.distance} →</span> <strong>{rec.title}.</strong> {rec.why}
            </p>
            <Code>{rec.code}</Code>
          </div>
        }
        note="Modell, eigene Empfehlung."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Service-Scope-Simulator                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Where = 'root' | 'route' | 'component' | 'both';
type RouteName = 'shop' | 'merkliste';

interface Inst {
  key: string;
  n: number;
  count: number;
  label: string;
}

interface Sim {
  where: Where;
  route: RouteName;
  insts: Inst[];
  nextN: number;
  /** Zählt Seiten-Instanzen: Jede neue Seite ist eine neue Komponente */
  gen: number;
  log: string;
}

const WHERE_OPTIONS: { value: Where; label: string }[] = [
  { value: 'root', label: 'root (@Service())' },
  { value: 'route', label: 'providers der Routen' },
  { value: 'component', label: 'providers der Seiten' },
  { value: 'both', label: 'root + providers der Seiten' },
];

const PAGE: Record<RouteName, string> = { shop: 'ShopPage', merkliste: 'WishlistPage' };

const WHERE_CODE: Record<Where, string> = {
  root: `@Service() class CartService {}`,
  route: `{ path: 'shop', component: ShopPage,
  providers: [CartService] }`,
  component: `@Component({ providers: [CartService] })
class ShopPage {}`,
  both: `@Service() class CartService {}
@Component({ providers: [CartService] })`,
};

function keyFor(where: Where, place: 'header' | RouteName, gen: number): string | null {
  if (place === 'header') return where === 'root' || where === 'both' ? 'root' : null;
  if (where === 'root') return 'root';
  if (where === 'route') return `route:${place}`;
  return `cmp:${place}:${gen}`;
}

function labelFor(key: string): string {
  if (key === 'root') return 'root';
  const [kind, place] = key.split(':');
  return kind === 'route' ? `/${place}` : PAGE[place as RouteName];
}

/** Legt fehlende Instanzen für die sichtbaren Komponenten an (Angular erzeugt Services beim ersten inject) */
function ensure(s: Sim): Sim {
  let { insts, nextN } = s;
  for (const place of ['header', s.route] as const) {
    const key = keyFor(s.where, place, s.gen);
    if (key && !insts.some((i) => i.key === key)) {
      insts = [...insts, { key, n: nextN, count: 0, label: labelFor(key) }];
      nextN += 1;
    }
  }
  return { ...s, insts, nextN };
}

const startSim = (where: Where): Sim => ensure({ where, route: 'shop', insts: [], nextN: 1, gen: 1, log: '' });

function navigate(s: Sim, route: RouteName): Sim {
  if (route === s.route) return s;
  const oldKey = keyFor(s.where, s.route, s.gen);
  const destroys = s.where === 'component' || s.where === 'both';
  const insts = destroys ? s.insts.filter((i) => i.key !== oldKey) : s.insts;
  const log = destroys
    ? `${PAGE[s.route]} mit Instanz zerstört.`
    : s.where === 'route'
      ? `/${s.route} verlassen, ihr Injector bleibt.`
      : 'Route gewechselt, root bleibt.';
  return ensure({ ...s, route, insts, gen: destroys ? s.gen + 1 : s.gen, log });
}

function add(s: Sim): Sim {
  const key = keyFor(s.where, s.route, s.gen);
  const insts = s.insts.map((i) => (i.key === key ? { ...i, count: i.count + 1 } : i));
  const inst = insts.find((i) => i.key === key);
  return { ...s, insts, log: inst ? `+1 in #${inst.n}.` : '' };
}

function InstTag({ inst }: { inst: Inst }) {
  return (
    <span className="ngks-inst" data-c={((inst.n - 1) % 4) + 1}>
      #{inst.n}
    </span>
  );
}

const SCOPE_TEXT: Record<Where, string> = {
  root: 'Eine Instanz für alle.',
  route: 'Eine Instanz je Route, sie bleibt nach dem Verlassen. Header: kein Provider.',
  component: 'Eine Instanz je Seite, sie stirbt mit ihr. Header: kein Provider.',
  both: 'Zwei Instanzen: Header nutzt #1 aus root, die Seite ihre eigene. Der Badge bleibt stehen.',
};

export function ScopeSimulatorPlayground() {
  const [sim, setSim] = useState<Sim>(() => startSim('root'));

  const headerKey = keyFor(sim.where, 'header', sim.gen);
  const pageKey = keyFor(sim.where, sim.route, sim.gen);
  const headerInst = sim.insts.find((i) => i.key === headerKey);
  const pageInst = sim.insts.find((i) => i.key === pageKey);

  return (
    <Mini>
      <Playground
        title="Service-Scope-Simulator"
        task={<p>Ort wählen, +1, Route wechseln, +1.</p>}
        onReset={() => setSim(startSim('root'))}
        controls={
          <div className="ngks-row">
            <Select label="CartService bereitgestellt in" value={sim.where} options={WHERE_OPTIONS} onChange={(w) => setSim(startSim(w))} />
            <Segmented
              label="Aktive Route"
              value={sim.route}
              options={[
                { value: 'shop', label: '/shop' },
                { value: 'merkliste', label: '/merkliste' },
              ]}
              onChange={(r) => setSim((s) => navigate(s, r))}
            />
          </div>
        }
        preview={
          <div className="ngks-scope">
            <Code>{WHERE_CODE[sim.where]}</Code>
            <div className="ngks-app">
              <span className="ngks-app-label">App</span>
              <div className="ngks-cmp" data-error={headerInst ? undefined : 'true'}>
                <span>Header-Badge</span>
                {headerInst ? (
                  <>
                    <InstTag inst={headerInst} />
                    <b className="ngks-count">{headerInst.count}</b>
                  </>
                ) : (
                  <b className="ngks-err">NG0201: kein Provider</b>
                )}
              </div>
              <div className="ngks-outlet">
                <div className="ngks-cmp ngks-cmp--page">
                  <span>
                    {PAGE[sim.route]} <span className="ngks-app-label">/{sim.route}</span>
                  </span>
                  {pageInst && <InstTag inst={pageInst} />}
                  <b className="ngks-count">{pageInst?.count ?? 0}</b>
                  <button type="button" className="btn btn-ghost ngks-btn" onClick={() => setSim(add)}>
                    +1 Artikel
                  </button>
                </div>
              </div>
            </div>
            <ul className="ngks-insts" aria-label="Lebende Service-Instanzen">
              {sim.insts.map((i) => (
                <li key={i.key}>
                  <InstTag inst={i} /> {i.label}: {i.count}
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <p aria-live="polite">
            {sim.log && <>{sim.log} </>}
            {SCOPE_TEXT[sim.where]}
          </p>
        }
        note="Modell. Seiten liegen im router-outlet."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Später Abonnent: Subject, BehaviorSubject, Signal                                       */
/* ------------------------------------------------------------------------------------------ */

type Source = 'subject' | 'behavior' | 'signal';

const SOURCE_CODE: Record<Source, string> = {
  subject: `private readonly count$ = new Subject<number>();
readonly changes$ = this.count$.asObservable();`,
  behavior: `private readonly count$ = new BehaviorSubject(0);
readonly count = this.count$.asObservable();`,
  signal: `private readonly _count = signal(0);
readonly count = this._count.asReadonly();`,
};

export function LateSubscriberPlayground() {
  const [source, setSource] = useState<Source>('subject');
  const [value, setValue] = useState(0);
  const [shown, setShown] = useState(false);
  const [badge, setBadge] = useState<number | null>(null);
  const [gen, setGen] = useState(0);
  // Echte RxJS-Objekte. Je Durchgang neu, damit Zurücksetzen sauber startet.
  const subjects = useRef({ subject: new Subject<number>(), behavior: new BehaviorSubject<number>(0) });

  const restart = (s: Source) => {
    subjects.current.subject.complete();
    subjects.current.behavior.complete();
    subjects.current = { subject: new Subject<number>(), behavior: new BehaviorSubject<number>(0) };
    setSource(s);
    setValue(0);
    setShown(false);
    setBadge(null);
    setGen((g) => g + 1);
  };

  // Der Badge abonniert, solange er eingeblendet ist (wie async-Pipe oder toSignal)
  useEffect(() => {
    if (!shown || source === 'signal') return;
    setBadge(null);
    const src = source === 'subject' ? subjects.current.subject : subjects.current.behavior;
    const sub = src.subscribe((v) => setBadge(v));
    return () => sub.unsubscribe();
  }, [shown, source, gen]);

  const increment = () => {
    const next = value + 1;
    setValue(next);
    subjects.current.subject.next(next);
    subjects.current.behavior.next(next);
  };

  const badgeValue = !shown ? null : source === 'signal' ? value : badge;

  const text = !shown
    ? 'Der Badge ist noch nicht da. Erhöhe den Wert und blende ihn dann ein.'
    : badgeValue === null
      ? 'Der Badge kam zu spät: Ein Subject merkt sich keinen Wert. Er sieht erst das nächste next().'
      : badgeValue === value
        ? source === 'behavior'
          ? 'BehaviorSubject gibt jedem neuen Abonnenten sofort den aktuellen Wert.'
          : source === 'signal'
            ? 'Ein Signal hat immer einen aktuellen Wert. Wer es liest, bekommt ihn.'
            : 'Seit dem letzten next() stimmt der Badge.'
        : 'Der Badge zeigt einen alten Wert.';

  return (
    <Mini>
      <Playground
        title="Später Abonnent"
        task={<p>Zweimal +1, dann den Badge einblenden.</p>}
        onReset={() => restart('subject')}
        controls={
          <Segmented
            label="Zustand im Service"
            value={source}
            options={[
              { value: 'subject', label: 'Subject' },
              { value: 'behavior', label: 'BehaviorSubject' },
              { value: 'signal', label: 'signal' },
            ]}
            onChange={restart}
          />
        }
        preview={
          <div className="ngks-late">
            <Code label="CartService">{SOURCE_CODE[source]}</Code>
            <div className="ngks-late-row">
              <button type="button" className="btn btn-ghost ngks-btn" onClick={increment}>
                Service: +1
              </button>
              <button type="button" className="btn btn-ghost ngks-btn" onClick={() => setShown((v) => !v)}>
                {shown ? 'Badge ausblenden' : 'Badge einblenden'}
              </button>
            </div>
            <div className="ngks-late-row">
              <span className="ngks-cmp">
                Service <b className="ngks-count">{value}</b>
              </span>
              <span className="ngks-cmp" data-off={shown ? undefined : 'true'}>
                Badge <b className="ngks-count">{shown ? (badgeValue ?? '–') : 'aus'}</b>
              </span>
            </div>
          </div>
        }
        computed={[
          { label: 'Service-Wert', value: String(value) },
          { label: 'Badge zeigt', value: !shown ? 'nicht da' : badgeValue === null ? 'nichts' : String(badgeValue) },
        ]}
        result={<p aria-live="polite">{text}</p>}
        note="Subject und BehaviorSubject: echtes RxJS. Signal: Modell."
      />
    </Mini>
  );
}
