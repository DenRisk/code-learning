'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-injector-hierarchie.css';

/*
 * Zwei kleine Modelle für angular/injector-hierarchie. Hier läuft kein Angular.
 * Geprüft Dezember 2026, Angular 22.3.
 *
 * 1. Auflösungs-Pfad: bildet die Suche nach, wie sie angular.dev („Hierarchical injectors“) beschreibt
 *    und wie sie im Quellcode steht (packages/core/src/render3/di.ts):
 *    - Start am Element-Injector des anfragenden Elements. Mit skipSelf beim Eltern-Element.
 *    - viewProviders eines Elements sind nur sichtbar, wenn die Anfrage aus seiner eigenen View kommt
 *      (Quellcode: canAccessViewProviders) oder die Komponente selbst anfragt.
 *    - host: Die Suche endet am Host-Element der Komponente, in deren Template der Anfrager steht.
 *      Auf diesem Grenz-Element zählen nur die viewProviders (Quellcode: isHostSpecialCase).
 *    - self: nur das eigene Element.
 *    - Mit self oder host fragt Angular danach keinen Environment Injector mehr
 *      (lookupTokenUsingModuleInjector). Sonst: Environment-Kette ab dem Injector des Anfragers.
 *    - Ende: NullInjector. optional → null, sonst NG0201.
 *    - Layout ist die Komponente der Route 'admin' und steckt im <router-outlet> von App. Der Router
 *      erstellt sie mit einem OutletInjector, der an das Outlet weiterreicht
 *      (packages/router/src/directives/router_outlet.ts). Darum geht die Element-Suche weiter zu App,
 *      danach kommt der Environment Injector der Route.
 * 2. Widget-Zustand: Component-providers geben jeder Komponenten-Instanz eine eigene Service-Instanz,
 *    die mit der Komponente zerstört wird (angular.dev, „Hierarchical injectors“; OnDestroy-API:
 *    „called when a directive, pipe, or service is destroyed“). Root: eine Instanz für die App.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngih-mini">{children}</div>;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Auflösungs-Pfad                                                                          */
/* ------------------------------------------------------------------------------------------ */

type ElId = 'app' | 'layout' | 'panel' | 'widget' | 'badge' | 'child';
type EnvId = 'route' | 'root' | 'platform' | 'null';
type Token = 'Logger' | 'PanelState' | 'WidgetState' | 'WidgetTheme' | 'AdminApi' | 'PlatformBridge' | 'Analytics';
type Mod = 'none' | 'self' | 'skipSelf' | 'host';

interface El {
  id: ElId;
  name: string;
  tag: string;
  depth: number;
  /** Eltern-Element für die Suche */
  parent: ElId | null;
  /** In wessen Template steht das Element? (für viewProviders) */
  inViewOf: ElId | null;
  /** Host-Grenze für host: Host-Element der Komponente, in deren Template es steht */
  hostBoundary: ElId | null;
  /** Environment Injector, den das Element nutzt */
  env: EnvId;
  providers: Token[];
  viewProviders: Token[];
  note?: string;
}

const ELS: El[] = [
  { id: 'app', name: 'App', tag: 'app-root', depth: 0, parent: null, inViewOf: null, hostBoundary: null, env: 'root', providers: [], viewProviders: [] },
  { id: 'layout', name: 'Layout', tag: 'app-layout', depth: 1, parent: 'app', inViewOf: 'app', hostBoundary: null, env: 'route', providers: [], viewProviders: [], note: 'Route admin' },
  { id: 'panel', name: 'Panel', tag: 'app-panel', depth: 2, parent: 'layout', inViewOf: 'layout', hostBoundary: 'layout', env: 'route', providers: ['Logger', 'PanelState'], viewProviders: [] },
  { id: 'widget', name: 'Widget', tag: 'app-widget', depth: 3, parent: 'panel', inViewOf: 'panel', hostBoundary: 'panel', env: 'route', providers: ['WidgetState'], viewProviders: ['WidgetTheme'] },
  { id: 'badge', name: 'Badge', tag: 'app-badge', depth: 4, parent: 'widget', inViewOf: 'widget', hostBoundary: 'widget', env: 'route', providers: [], viewProviders: [], note: 'View von Widget' },
  { id: 'child', name: 'Child', tag: 'app-child', depth: 4, parent: 'widget', inViewOf: 'panel', hostBoundary: 'panel', env: 'route', providers: [], viewProviders: [], note: 'projiziert aus Panel' },
];

const ENVS: { id: EnvId; name: string; providers: Token[] }[] = [
  { id: 'route', name: "Route 'admin'", providers: ['AdminApi'] },
  { id: 'root', name: 'Root', providers: ['Logger'] },
  { id: 'platform', name: 'Platform', providers: ['PlatformBridge'] },
  { id: 'null', name: 'NullInjector', providers: [] },
];

const ENV_PARENT: Record<EnvId, EnvId | null> = { route: 'root', root: 'platform', platform: 'null', null: null };

const el = (id: ElId) => ELS.find((e) => e.id === id)!;

type StepKind = 'found' | 'miss' | 'error' | 'null';

interface Step {
  at: ElId | EnvId;
  env: boolean;
  kind: StepKind;
  /** viewProviders dieses Elements waren für diese Suche sichtbar */
  vpVisible?: boolean;
  /** providers dieses Elements zählten (nicht beim host-Sonderfall) */
  provVisible?: boolean;
  boundary?: boolean;
  short: string;
}

interface Outcome {
  steps: Step[];
  found: ElId | EnvId | null;
  result: 'found' | 'null' | 'NG0201';
  why: string;
}

function resolve(reqId: ElId, token: Token, mod: Mod, optional: boolean): Outcome {
  const req = el(reqId);
  const steps: Step[] = [];
  const boundary = mod === 'host' ? req.hostBoundary : null;

  let cur: El | null = mod === 'skipSelf' ? (req.parent ? el(req.parent) : null) : req;
  let prev: El | null = mod === 'skipSelf' ? req : null;

  while (cur) {
    // Start: die Komponente selbst sieht ihre viewProviders. Beim Hochlaufen nur aus der eigenen View.
    const vpVisible = prev === null ? true : prev.inViewOf === cur.id;
    const hostSpecial = mod === 'host' && boundary === cur.id;
    const provVisible = !hostSpecial;
    const visible = [...(vpVisible ? cur.viewProviders : []), ...(provVisible ? cur.providers : [])];
    const isBoundary = hostSpecial || (mod === 'host' && boundary === null && cur.id === req.id);
    if (visible.includes(token)) {
      const via = cur.viewProviders.includes(token) ? 'viewProviders' : 'providers';
      steps.push({ at: cur.id, env: false, kind: 'found', vpVisible, provVisible, boundary: isBoundary, short: `gefunden in ${via}` });
      return { steps, found: cur.id, result: 'found', why: `aus den ${via}.` };
    }
    let short = 'nicht hier';
    if (!vpVisible && cur.viewProviders.includes(token)) short = 'viewProviders unsichtbar';
    else if (hostSpecial && cur.providers.includes(token)) short = 'an der Grenze zählen providers nicht';
    else if (isBoundary) short = 'Host-Grenze';
    steps.push({ at: cur.id, env: false, kind: 'miss', vpVisible, provVisible, boundary: isBoundary, short });

    if (mod === 'self' || isBoundary) break;
    prev = cur;
    cur = cur.parent ? el(cur.parent) : null;
  }

  // self und host: kein Environment Injector
  if (mod === 'self' || mod === 'host') {
    const what = mod === 'self' ? 'self sucht nur am eigenen Element' : 'host endet an der Host-Grenze';
    if (optional) return { steps, found: null, result: 'null', why: `${what}, kein Environment Injector.` };
    return { steps, found: null, result: 'NG0201', why: `${what}, kein Environment Injector.` };
  }

  let env: EnvId | null = req.env;
  while (env) {
    const e = ENVS.find((x) => x.id === env)!;
    if (env === 'null') {
      steps.push({ at: 'null', env: true, kind: optional ? 'null' : 'error', short: optional ? 'liefert null' : 'wirft NG0201' });
      return {
        steps,
        found: null,
        result: optional ? 'null' : 'NG0201',
        why: 'kein Injector hat einen Provider.',
      };
    }
    if (e.providers.includes(token)) {
      steps.push({ at: env, env: true, kind: 'found', short: 'gefunden' });
      return { steps, found: env, result: 'found', why: `(kein Element hat ${token}).` };
    }
    steps.push({ at: env, env: true, kind: 'miss', short: 'nicht hier' });
    env = ENV_PARENT[env];
  }
  return { steps, found: null, result: 'NG0201', why: '' };
}

const REQ_OPTIONS: { value: ElId; label: string }[] = [
  { value: 'app', label: 'App' },
  { value: 'layout', label: 'Layout' },
  { value: 'panel', label: 'Panel' },
  { value: 'widget', label: 'Widget' },
  { value: 'badge', label: 'Badge' },
  { value: 'child', label: 'Child' },
];

const TOKEN_OPTIONS: { value: Token; label: string }[] = [
  { value: 'Logger', label: 'Logger' },
  { value: 'PanelState', label: 'PanelState' },
  { value: 'WidgetState', label: 'WidgetState' },
  { value: 'WidgetTheme', label: 'WidgetTheme' },
  { value: 'AdminApi', label: 'AdminApi' },
  { value: 'PlatformBridge', label: 'PlatformBridge' },
  { value: 'Analytics', label: 'Analytics' },
];

const MOD_OPTIONS: { value: Mod; label: string }[] = [
  { value: 'none', label: 'keine' },
  { value: 'self', label: 'self' },
  { value: 'skipSelf', label: 'skipSelf' },
  { value: 'host', label: 'host' },
];

function nameOf(at: ElId | EnvId, env: boolean) {
  return env ? ENVS.find((e) => e.id === at)!.name : el(at as ElId).name;
}

function callCode(token: Token, mod: Mod, optional: boolean) {
  const opts = [mod !== 'none' ? `${mod}: true` : '', optional ? 'optional: true' : ''].filter(Boolean).join(', ');
  return opts ? `inject(${token}, { ${opts} })` : `inject(${token})`;
}

const STEP_MS = 520;

export function AufloesungsPfadPlayground() {
  const reduced = useReducedMotion();
  const [req, setReq] = useState<ElId>('child');
  const [token, setToken] = useState<Token>('WidgetTheme');
  const [mod, setMod] = useState<Mod>('none');
  const [optional, setOptional] = useState(false);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<number | null>(null);

  const outcome = resolve(req, token, mod, optional);
  const total = outcome.steps.length;
  const done = shown >= total && total > 0;

  const stop = () => {
    if (timer.current !== null) window.clearInterval(timer.current);
    timer.current = null;
    setRunning(false);
  };
  useEffect(() => stop, []);

  const resetRun = () => {
    stop();
    setShown(0);
  };

  const run = () => {
    stop();
    if (reduced) {
      setShown(total);
      return;
    }
    setShown(1);
    setRunning(true);
    let n = 1;
    timer.current = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= total) stop();
    }, STEP_MS);
  };

  const visibleSteps = outcome.steps.slice(0, shown);
  const stepFor = (id: ElId | EnvId, env: boolean) => {
    const i = visibleSteps.findIndex((s) => s.at === id && s.env === env);
    return i === -1 ? null : { ...visibleSteps[i], n: i + 1 };
  };

  const pathText = outcome.steps.map((s) => `${nameOf(s.at, s.env)}${s.kind === 'found' ? ' ✓' : ''}`).join(' → ');
  const resultLabel = outcome.result === 'found' ? `gefunden bei ${nameOf(outcome.found!, ENVS.some((e) => e.id === outcome.found))}` : outcome.result === 'null' ? 'null:' : 'NG0201:';
  // Besondere Stellen unterwegs (unsichtbare viewProviders, Host-Grenze)
  const remarks = outcome.steps
    .filter((s) => !s.env && s.kind === 'miss' && s.short !== 'nicht hier')
    .map((s) => `${nameOf(s.at, false)}: ${s.short}`)
    .join('. ');

  return (
    <Mini>
      <Playground
        title="Auflösungs-Pfad"
        task={<p>Wählen, dann „Suchen“.</p>}
        onReset={() => {
          resetRun();
          setReq('child');
          setToken('WidgetTheme');
          setMod('none');
          setOptional(false);
        }}
        controls={
          <div className="ngih-ctl">
            <div className="ngih-ctl-row ngih-ctl-row--3">
              <Select label="Wer fragt?" value={req} options={REQ_OPTIONS} onChange={(v) => { setReq(v); resetRun(); }} />
              <Select label="Token" value={token} options={TOKEN_OPTIONS} onChange={(v) => { setToken(v); resetRun(); }} />
              <Select label="Modifier" value={mod} options={MOD_OPTIONS} onChange={(v) => { setMod(v); resetRun(); }} />
            </div>
            <Toggle label="optional" checked={optional} onChange={(v) => { setOptional(v); resetRun(); }} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngih-stage">
            <div className="ngih-callrow">
              <code className="ngih-call">
                {el(req).name}: {callCode(token, mod, optional)}
              </code>
              <button type="button" className="btn ngih-run" onClick={run} disabled={running}>
                {running ? 'Sucht …' : 'Suchen'}
              </button>
            </div>
            <ul className="ngih-tree" aria-label="Element-Injectoren (Komponentenbaum)">
              {ELS.map((e) => {
                const s = stepFor(e.id, false);
                return (
                  <li
                    key={e.id}
                    className="ngih-el"
                    style={{ marginLeft: `${e.depth * 12}px` }}
                    data-req={e.id === req || undefined}
                    data-state={s?.kind}
                    data-boundary={s?.boundary || undefined}
                  >
                    <span className="ngih-el-head">
                      {s && <span className="ngih-n" aria-hidden="true">{s.n}</span>}
                      <b>{e.name}</b>
                      {e.id === req && <span className="ngih-tag">fragt</span>}
                      {e.note && <span className="ngih-note">{e.note}</span>}
                    </span>
                    {(e.providers.length > 0 || e.viewProviders.length > 0) && (
                      <span className="ngih-chips">
                        {e.providers.map((t) => (
                          <span key={t} className="ngih-chip" data-kind="p" data-off={(s && s.provVisible === false) || undefined} data-hit={(s?.kind === 'found' && t === token) || undefined}>
                            {t}
                          </span>
                        ))}
                        {e.viewProviders.map((t) => (
                          <span key={t} className="ngih-chip" data-kind="vp" data-off={(s && s.vpVisible === false) || undefined} data-hit={(s?.kind === 'found' && t === token) || undefined}>
                            vp: {t}
                          </span>
                        ))}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <ol className="ngih-env" aria-label="Environment-Injectoren">
              {ENVS.map((e) => {
                const s = stepFor(e.id, true);
                return (
                  <li key={e.id} className="ngih-envbox" data-state={s?.kind} data-start={e.id === el(req).env || undefined}>
                    {s && <span className="ngih-n" aria-hidden="true">{s.n}</span>}
                    <b>{e.name}</b>
                    {e.providers.map((t) => (
                      <span key={t} className="ngih-chip" data-kind="env" data-hit={(s?.kind === 'found' && t === token) || undefined}>
                        {t}
                      </span>
                    ))}
                    {s?.kind === 'error' && <span className="ngih-err">NG0201</span>}
                  </li>
                );
              })}
            </ol>
          </div>
        }
        result={
          <p aria-live="polite" className="ngih-result">
            {done ? (
              <>
                <strong>{resultLabel}</strong> {outcome.why} {remarks && <>{remarks}. </>}
                <span className="ngih-sr">Weg: {pathText}</span>
              </>
            ) : running ? (
              <>Suche läuft …</>
            ) : (
              <>Noch nicht gesucht.</>
            )}
          </p>
        }
        note="Modell nach Angular 22.3. vp = viewProviders"
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Widget-Zustand: root oder Component-providers                                            */
/* ------------------------------------------------------------------------------------------ */

type Where = 'root' | 'component';

interface Widget {
  key: number;
  label: string;
  inst: number;
}
interface Inst {
  n: number;
  count: number;
}
interface WState {
  where: Where;
  widgets: Widget[];
  insts: Inst[];
  nextInst: number;
  nextKey: number;
  destroyed: number[];
  log: string;
}

function startW(where: Where): WState {
  if (where === 'root') {
    return {
      where,
      widgets: [
        { key: 1, label: 'Chart A', inst: 1 },
        { key: 2, label: 'Chart B', inst: 1 },
      ],
      insts: [{ n: 1, count: 0 }],
      nextInst: 2,
      nextKey: 3,
      destroyed: [],
      log: '',
    };
  }
  return {
    where,
    widgets: [
      { key: 1, label: 'Chart A', inst: 1 },
      { key: 2, label: 'Chart B', inst: 2 },
    ],
    insts: [
      { n: 1, count: 0 },
      { n: 2, count: 0 },
    ],
    nextInst: 3,
    nextKey: 3,
    destroyed: [],
    log: '',
  };
}

function zoom(s: WState, key: number): WState {
  const w = s.widgets.find((x) => x.key === key)!;
  return {
    ...s,
    insts: s.insts.map((i) => (i.n === w.inst ? { ...i, count: i.count + 1 } : i)),
    log: s.where === 'root' ? `Zoom in ${w.label}: Instanz #${w.inst} ändert sich, alle Charts zoomen mit.` : `Zoom in ${w.label}: nur Instanz #${w.inst} ändert sich.`,
  };
}

function closeW(s: WState, key: number): WState {
  const w = s.widgets.find((x) => x.key === key)!;
  const widgets = s.widgets.filter((x) => x.key !== key);
  if (s.where === 'root') {
    return { ...s, widgets, log: `${w.label} zerstört. ZoomState #1 lebt weiter, er gehört zum Root Injector.` };
  }
  return {
    ...s,
    widgets,
    insts: s.insts.filter((i) => i.n !== w.inst),
    destroyed: [...s.destroyed, w.inst],
    log: `${w.label} zerstört. ngOnDestroy() von ZoomState #${w.inst} läuft.`,
  };
}

function addW(s: WState): WState {
  const label = `Chart ${String.fromCharCode(64 + s.nextKey)}`;
  if (s.where === 'root') {
    return { ...s, widgets: [...s.widgets, { key: s.nextKey, label, inst: 1 }], nextKey: s.nextKey + 1, log: `${label} erstellt. Er bekommt die vorhandene Instanz #1.` };
  }
  return {
    ...s,
    widgets: [...s.widgets, { key: s.nextKey, label, inst: s.nextInst }],
    insts: [...s.insts, { n: s.nextInst, count: 0 }],
    nextInst: s.nextInst + 1,
    nextKey: s.nextKey + 1,
    log: `${label} erstellt. Sein Element-Injector baut ZoomState #${s.nextInst}.`,
  };
}

const WHERE_CODE: Record<Where, string> = {
  root: `@Service() // root
export class ZoomState { … }`,
  component: `@Component({ selector: 'app-chart',
  providers: [ZoomState] })`,
};

export function WidgetZustandPlayground() {
  const [s, setS] = useState<WState>(() => startW('component'));
  const zoomOf = (w: Widget) => s.insts.find((i) => i.n === w.inst)?.count ?? 0;

  return (
    <Mini>
      <Playground
        title="Ein Zustand pro Widget?"
        task={<p>Zoomen, Chart schließen, neuen öffnen.</p>}
        onReset={() => setS(startW('component'))}
        controls={
          <Segmented
            label="ZoomState bereitgestellt in"
            value={s.where}
            options={[
              { value: 'component', label: 'Chart (providers)' },
              { value: 'root', label: 'root' },
            ]}
            onChange={(w) => setS(startW(w))}
          />
        }
        previewLabel="Modell"
        preview={
          <div className="ngih-stage">
            <code className="ngih-call ngih-call--pre">{WHERE_CODE[s.where]}</code>
            <ul className="ngih-widgets" aria-label="Charts">
              {s.widgets.map((w) => (
                <li key={w.key} className="ngih-widget">
                  <span className="ngih-el-head">
                    <b>{w.label}</b>
                    <span className="ngih-inst" data-c={((w.inst - 1) % 4) + 1}>
                      #{w.inst}
                    </span>
                  </span>
                  <span className="ngih-zoom">Stufe {zoomOf(w)}</span>
                  <span className="ngih-wbtns">
                    <button type="button" className="btn btn-ghost ngih-sbtn" onClick={() => setS((x) => zoom(x, w.key))} aria-label={`Zoom in ${w.label}`}>
                      + Zoom
                    </button>
                    <button type="button" className="btn btn-ghost ngih-sbtn" onClick={() => setS((x) => closeW(x, w.key))} aria-label={`${w.label} schließen`}>
                      ✕
                    </button>
                  </span>
                </li>
              ))}
              {s.widgets.length < 3 && (
                <li className="ngih-widget ngih-widget--add">
                  <button type="button" className="btn btn-ghost ngih-sbtn" onClick={() => setS(addW)}>
                    + Chart öffnen
                  </button>
                </li>
              )}
            </ul>
          </div>
        }
        computed={[
          { label: 'Lebende ZoomState-Instanzen', value: String(s.insts.length) },
          { label: 'ngOnDestroy() im Service', value: s.destroyed.length ? s.destroyed.map((n) => `#${n}`).join(', ') : '–' },
        ]}
        result={
          <p aria-live="polite">
            {s.log ||
              (s.where === 'component'
                ? 'Jeder Chart hat seine eigene Instanz.'
                : 'Alle Charts teilen Instanz #1.')}
          </p>
        }
        note="Modell, kein Angular im Browser."
      />
    </Mini>
  );
}
