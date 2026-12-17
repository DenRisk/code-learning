'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-router-grundlagen.css';

/*
 * Zwei kleine Modelle für angular/router-grundlagen (Stadtinfo-App mit Haltestellen).
 * Hier läuft kein Angular, und die echte Adresse dieser Seite ändert sich nie.
 * Nachgebaut ist das dokumentierte Verhalten des Routers in Angular 22.3
 * (geprüft Dezember 2026, angular.dev und Quelltext packages/router/src):
 * - Matching: Routen der Reihe nach, die erste passende gewinnt (recognize.ts, processSegment).
 *   Eine Route passt nur, wenn auch ihre Kinder den Rest der URL aufbrauchen, sonst geht es mit
 *   der nächsten Route weiter. '**' passt immer.
 * - pathMatch: Standard 'prefix'. Leerer Pfad + redirectTo ohne pathMatch: NG04014 (Dev-Modus,
 *   utils/config.ts). Nach einer relativen Weiterleitung wird auf derselben Ebene nicht noch
 *   einmal weitergeleitet.
 * - Keine Route passt: NG04002 (Cannot match any routes).
 * - Wiederverwendung: BaseRouteReuseStrategy.shouldReuseRoute = gleiche Route-Konfiguration.
 *   Gleiche Route, anderer Parameter: Komponente bleibt, nur das Input ändert sich.
 * - Lazy: loadComponent lädt den Chunk bei der ersten Navigation dorthin, danach nicht noch einmal.
 * - Gleiche URL noch einmal: onSameUrlNavigation 'ignore' (Standard).
 * - URL: pushState erst nach erfolgreicher Navigation (urlUpdateStrategy 'deferred').
 * - Titel: DefaultTitleStrategy nimmt den title der tiefsten primären Route.
 */

/* ------------------------------------------------------------------------------------------ */
/* Gemeinsames Modell: Routen und Matching                                                     */
/* ------------------------------------------------------------------------------------------ */

type PathMatch = 'full' | 'prefix' | 'none';

interface RouteDef {
  key: string;
  path: string;
  component?: string;
  redirectTo?: string;
  pathMatch?: PathMatch;
  lazy?: boolean;
  title?: string;
  children?: RouteDef[];
}

interface Step {
  route: RouteDef;
  params: Record<string, string>;
}

type Status = 'match' | 'redirect' | 'no';

interface Ctx {
  status: Map<string, Status>;
  redirectTo: string[] | null;
}

function splitUrl(url: string): string[] {
  return url.split(/[?#]/)[0].split('/').filter((s) => s !== '');
}

function urlOf(segs: string[]): string {
  return '/' + segs.join('/');
}

/** Passt der Pfad einer Route auf den Anfang (prefix) oder auf alle Segmente (full)? */
function matchPath(path: string, segs: string[], full: boolean): { params: Record<string, string>; rest: string[] } | null {
  const p = path === '' ? [] : path.split('/');
  if (p.length > segs.length) return null;
  if (full && p.length !== segs.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = segs[i];
    else if (p[i] !== segs[i]) return null;
  }
  return { params, rest: segs.slice(p.length) };
}

/** Wie processSegment: der Reihe nach, erste passende Route gewinnt, Kinder müssen den Rest aufbrauchen */
function recognize(routes: RouteDef[], segs: string[], allowRedirects: boolean, ctx: Ctx): Step[] | null {
  for (const r of routes) {
    if (r.path === '**') {
      ctx.status.set(r.key, 'match');
      return [{ route: r, params: {} }];
    }
    if (r.redirectTo !== undefined) {
      if (!allowRedirects) continue;
      const m = matchPath(r.path, segs, r.pathMatch === 'full');
      if (!m) {
        ctx.status.set(r.key, 'no');
        continue;
      }
      const next = [...splitUrl(r.redirectTo), ...m.rest];
      ctx.status.set(r.key, 'redirect');
      const res = recognize(routes, next, false, ctx);
      if (res) {
        ctx.redirectTo = next;
        return res;
      }
      ctx.status.set(r.key, 'no');
      continue;
    }
    const m = matchPath(r.path, segs, r.pathMatch === 'full');
    if (!m) {
      ctx.status.set(r.key, 'no');
      continue;
    }
    if (r.children) {
      const c = recognize(r.children, m.rest, true, ctx);
      if (c) {
        ctx.status.set(r.key, 'match');
        return [{ route: r, params: m.params }, ...c];
      }
      ctx.status.set(r.key, 'no');
      continue;
    }
    if (m.rest.length === 0) {
      ctx.status.set(r.key, 'match');
      return [{ route: r, params: m.params }];
    }
    ctx.status.set(r.key, 'no');
  }
  return null;
}

/** Dev-Modus-Prüfung beim Start (utils/config.ts): leerer Pfad + redirectTo braucht pathMatch */
function configError(routes: RouteDef[]): string | null {
  for (const r of routes) {
    if (r.path === '' && r.redirectTo !== undefined && (r.pathMatch ?? 'none') === 'none') {
      return `NG04014: Invalid configuration of route '{path: "", redirectTo: "${r.redirectTo}"}': please provide 'pathMatch'.`;
    }
  }
  return null;
}

function compName(r: RouteDef): string {
  return r.component ?? '';
}

/* ------------------------------------------------------------------------------------------ */
/* 1. URL → Komponentenbaum                                                                    */
/* ------------------------------------------------------------------------------------------ */

const APP_ROUTES: RouteDef[] = [
  { key: 'redirect', path: '', redirectTo: 'start', pathMatch: 'full' },
  { key: 'start', path: 'start', component: 'Start', title: 'Start' },
  {
    key: 'hs',
    path: 'haltestellen',
    component: 'HaltestellenLayout',
    children: [
      { key: 'hs-leer', path: '', component: 'KeineAuswahl', title: 'Haltestellen' },
      { key: 'hs-id', path: ':id', component: 'HaltestelleDetail', title: 'Haltestelle' },
    ],
  },
  { key: 'ueber', path: 'ueber', component: 'Ueber', lazy: true, title: 'Über uns' },
  { key: 'nf', path: '**', component: 'NichtGefunden', title: 'Nicht gefunden' },
];

/** Konfiguration als kurze Zeilen, mit dem Schlüssel der Route zum Hervorheben */
const APP_LINES: { key: string; depth: number; text: string }[] = [
  { key: 'redirect', depth: 0, text: "''  ⇒ 'start' (full)" },
  { key: 'start', depth: 0, text: "'start'  → Start" },
  { key: 'hs', depth: 0, text: "'haltestellen'  → HaltestellenLayout" },
  { key: 'hs-leer', depth: 1, text: "''  → KeineAuswahl" },
  { key: 'hs-id', depth: 1, text: "':id'  → HaltestelleDetail" },
  { key: 'ueber', depth: 0, text: "'ueber'  → lazy: Ueber" },
  { key: 'nf', depth: 0, text: "'**'  → NichtGefunden" },
];

const LINKS = ['/start', '/haltestellen', '/ueber', '/haltestellen/7', '/haltestellen/12', '/xyz'];

type LogKind = 'create' | 'reuse' | 'destroy' | 'load' | 'url' | 'note';

interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

interface Inst {
  key: string;
  comp: string;
  n: number;
  params: Record<string, string>;
}

interface A {
  url: string;
  stack: string[];
  idx: number;
  tree: Inst[];
  app: number;
  chunk: boolean;
  next: number;
  log: LogEntry[];
  seq: number;
  matched: Set<string>;
  title: string;
}

function run(routes: RouteDef[], url: string) {
  const ctx: Ctx = { status: new Map(), redirectTo: null };
  const steps = recognize(routes, splitUrl(url), true, ctx);
  const matched = new Set([...ctx.status].filter(([, s]) => s === 'match' || s === 'redirect').map(([k]) => k));
  return { steps, matched, finalUrl: ctx.redirectTo ? urlOf(ctx.redirectTo) : urlOf(splitUrl(url)) };
}

function titleOf(steps: Step[]): string {
  let t = '';
  for (const s of steps) if (s.route.title) t = s.route.title;
  return t;
}

function makeA(): A {
  const { steps, matched } = run(APP_ROUTES, '/start');
  return {
    url: '/start',
    stack: ['/start'],
    idx: 0,
    tree: [{ key: 'start', comp: 'Start', n: 2, params: {} }],
    app: 1,
    chunk: false,
    next: 3,
    log: [
      { id: 1, text: 'App #1 erstellt (Bootstrap)', kind: 'create' },
      { id: 2, text: 'Start #2 erstellt', kind: 'create' },
    ],
    seq: 2,
    matched,
    title: titleOf(steps ?? []),
  };
}

type Mode = 'push' | 'back' | 'reload';

function navigateA(s: A, target: string, mode: Mode): { next: A; msg: string } {
  let { next, seq, chunk, app, stack, idx } = s;
  const log = [...s.log];
  const push = (text: string, kind: LogKind) => log.push({ id: ++seq, text, kind });

  const { steps, matched, finalUrl } = run(APP_ROUTES, target);
  if (!steps) return { next: s, msg: 'Keine Route passt.' };

  if (mode === 'push' && finalUrl === s.url) {
    push('gleiche URL: ignoriert', 'note');
    return {
      next: { ...s, log, seq },
      msg: 'Gleiche URL: Der Router ignoriert die Navigation (Standard onSameUrlNavigation: ignore).',
    };
  }

  let old = s.tree;
  if (mode === 'reload') {
    push('neu geladen: alles weg, ohne ngOnDestroy', 'note');
    old = [];
    chunk = false;
    app = next++;
    push(`App #${app} erstellt, Router liest ${finalUrl}`, 'create');
  }

  // Wie weit stimmen alte und neue Kette überein? (gleiche Route-Konfiguration = wiederverwenden)
  let same = 0;
  while (same < old.length && same < steps.length && old[same].key === steps[same].route.key) same++;

  const msgs: string[] = [];
  for (let i = old.length - 1; i >= same; i--) push(`${old[i].comp} #${old[i].n} zerstört`, 'destroy');

  const tree: Inst[] = [];
  for (let i = 0; i < steps.length; i++) {
    const st = steps[i];
    if (i < same) {
      const o = old[i];
      const changed = Object.keys(st.route.path.startsWith(':') ? st.params : {}).filter((k) => o.params[k] !== st.params[k]);
      if (changed.length) {
        push(`${o.comp} #${o.n} bleibt, ${changed[0]} = '${st.params[changed[0]]}'`, 'reuse');
        msgs.push(`Gleiche Route: #${o.n} bleibt, nur das Input ${changed[0]} ist neu. ngOnInit läuft nicht noch einmal.`);
      }
      tree.push({ ...o, params: st.params });
      continue;
    }
    if (st.route.lazy && !chunk) {
      push(`Chunk '${st.route.path}' geladen`, 'load');
      chunk = true;
      msgs.push('Der Chunk für Ueber kommt erst jetzt über das Netz.');
    } else if (st.route.lazy) {
      msgs.push('Chunk schon geladen, kein neuer Request. Ueber ist trotzdem eine neue Instanz.');
    }
    const n = next++;
    const p = st.route.path.startsWith(':') ? st.params : {};
    const pk = Object.keys(p)[0];
    push(`${compName(st.route)} #${n} erstellt${pk ? `, ${pk} = '${p[pk]}'` : ''}`, 'create');
    tree.push({ key: st.route.key, comp: compName(st.route), n, params: st.params });
  }

  if (mode === 'push') {
    stack = [...stack.slice(0, idx + 1), finalUrl];
    idx = stack.length - 1;
    push(`history.pushState: ${finalUrl}`, 'url');
  } else if (mode === 'back') {
    push(`popstate: ${finalUrl}`, 'url');
  }

  let msg = msgs.join(' ');
  if (!msg) {
    if (mode === 'reload') msg = 'Neu geladen: alle Instanzen neu, State weg. Aus derselben URL baut der Router denselben Baum.';
    else if (mode === 'back') msg = 'Zurück: Der Browser meldet die alte URL (popstate), der Router baut den Baum dazu. Kein neues Dokument.';
    else if (steps[steps.length - 1].route.key === 'nf') msg = "Keine andere Route passt, also die Wildcard '**': NichtGefunden.";
    else if (same > 0) msg = `Das Layout #${old[0].n} bleibt, nur sein inneres Outlet wechselt.`;
    else msg = 'Andere Route: alte Komponenten zerstört, neue erstellt.';
  }

  return {
    next: { url: finalUrl, stack, idx, tree, app, chunk, next, log, seq, matched, title: titleOf(steps) },
    msg,
  };
}

const A_START = 'Klick dich durch die App und achte auf die Nummern.';

export function UrlKomponentenbaumPlayground() {
  const [s, setS] = useState<A>(makeA);
  const [msg, setMsg] = useState(A_START);

  const go = (url: string, mode: Mode) => {
    const r = navigateA(s, url, mode);
    setS(r.next);
    setMsg(r.msg);
  };

  const back = () => {
    if (s.idx === 0) return;
    const r = navigateA(s, s.stack[s.idx - 1], 'back');
    setS({ ...r.next, stack: s.stack, idx: s.idx - 1 });
    setMsg(r.msg);
  };

  return (
    <div className="ngro-mini">
      <Playground
        title="URL → Baum"
        task={<p>Die Knöpfe sind Links der Stadtinfo-App.</p>}
        onReset={() => {
          setS(makeA());
          setMsg(A_START);
        }}
        controls={
          <div className="ngro-ctl">
            <div className="ngro-links" role="group" aria-label="Links der App und Browser-Knöpfe">
              {LINKS.map((l) => (
                <button key={l} type="button" className="btn btn-ghost ngro-link" aria-current={s.url === l ? 'page' : undefined} onClick={() => go(l, 'push')}>
                  {l}
                </button>
              ))}
              <button type="button" className="btn btn-ghost ngro-btn" disabled={s.idx === 0} onClick={back}>
                ← Zurück
              </button>
              <button type="button" className="btn btn-ghost ngro-btn" onClick={() => go(s.url, 'reload')}>
                Neu laden
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngro-stack">
            <p className="ngro-bar">
              <span className="ngro-bar-url">
                <span className="ngro-soft">Adresse </span>
                <strong>{s.url}</strong>
              </span>
              <span className="ngro-bar-title">Tab: {s.title}</span>
            </p>
            <div className="ngro-two">
              <div>
                <p className="ngro-h">Routen</p>
                <ul className="ngro-cfg" aria-label="Routen-Konfiguration, passende Routen markiert">
                  {APP_LINES.map((l) => {
                    const on = s.matched.has(l.key);
                    return (
                      <li key={l.key} data-depth={l.depth} data-on={on || undefined}>
                        {l.text}
                        {on && <span className="ngro-vh"> (passt)</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <p className="ngro-h">Komponentenbaum</p>
                <ul className="ngro-tree" aria-label="Komponentenbaum, von außen nach innen">
                  <li data-depth={0}>
                    App <span className="ngro-chip">#{s.app}</span>
                  </li>
                  {s.tree.map((t, i) => {
                    const pk = Object.keys(t.params)[0];
                    return (
                      <li key={t.key} data-depth={i + 1}>
                        <span className="ngro-soft">outlet → </span>
                        {t.comp} <span className="ngro-chip">#{t.n}</span>
                        {pk && t.key === 'hs-id' && <code className="ngro-soft"> {`${pk}: '${t.params[pk]}'`}</code>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            <ol className="ngro-log" aria-label="Protokoll, letzte drei Einträge">
              {s.log.slice(-3).map((e) => (
                <li key={e.id} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngro-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Routen-Reihenfolge                                                                       */
/* ------------------------------------------------------------------------------------------ */

const TOP_KEYS = ['redirect', 'start', 'hs', 'ueber', 'nf'] as const;
type TopKey = (typeof TOP_KEYS)[number];

const TOP_TEXT: Record<TopKey, string> = {
  redirect: "''  ⇒ 'start'",
  start: "'start'  → Start",
  hs: "'haltestellen'  → Layout",
  ueber: "'ueber'  → Ueber",
  nf: "'**'  → NichtGefunden",
};

const TOP_LABEL: Record<TopKey, string> = {
  redirect: "Weiterleitung ''",
  start: "Route 'start'",
  hs: "Route 'haltestellen'",
  ueber: "Route 'ueber'",
  nf: "Wildcard '**'",
};

const CHILD_LINES = [
  { key: 'hs-leer', text: "''  → KeineAuswahl" },
  { key: 'hs-id', text: "':id'  → HaltestelleDetail" },
];

const PM_OPTIONS: { value: PathMatch; label: string }[] = [
  { value: 'full', label: "'full'" },
  { value: 'prefix', label: "'prefix'" },
  { value: 'none', label: 'fehlt' },
];

const PRESETS = ['/', '/haltestellen/7', '/ueber', '/xyz'];

function buildRoutes(order: TopKey[], pm: PathMatch, wildcard: boolean): RouteDef[] {
  const byKey = Object.fromEntries(APP_ROUTES.map((r) => [r.key, r])) as Record<TopKey, RouteDef>;
  return order
    .filter((k) => wildcard || k !== 'nf')
    .map((k) => (k === 'redirect' ? { ...byKey.redirect, pathMatch: pm } : byKey[k]));
}

const STATUS_TEXT: Record<Status, string> = { match: 'passt', redirect: 'leitet um', no: 'passt nicht' };

export function RoutenReihenfolgePlayground() {
  const [order, setOrder] = useState<TopKey[]>([...TOP_KEYS]);
  const [pm, setPm] = useState<PathMatch>('full');
  const [wildcard, setWildcard] = useState(true);
  const [url, setUrl] = useState('/haltestellen/7');
  const btns = useRef<Record<string, HTMLButtonElement | null>>({});
  const inputId = useId();

  const routes = buildRoutes(order, pm, wildcard);
  const err = configError(routes);
  const ctx: Ctx = { status: new Map(), redirectTo: null };
  const steps = err ? null : recognize(routes, splitUrl(url), true, ctx);
  const finalUrl = ctx.redirectTo ? urlOf(ctx.redirectTo) : urlOf(splitUrl(url));

  const move = (k: TopKey, dir: -1 | 1) => {
    const i = order.indexOf(k);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    requestAnimationFrame(() => {
      const atEdge = (dir === -1 && j === 0) || (dir === 1 && j === next.length - 1);
      const id = `${k}:${atEdge ? -dir : dir}`;
      btns.current[id]?.focus();
    });
  };

  let result: ReactNode;
  if (err) {
    result = (
      <>
        <strong>NG04014</strong> beim Start (Dev-Modus): <code>please provide &apos;pathMatch&apos;</code>. Der Router navigiert gar nicht erst.
      </>
    );
  } else if (!steps) {
    result = (
      <>
        <strong>NG04002:</strong> Keine Route passt zu <code>{urlOf(splitUrl(url))}</code>. Die Navigation scheitert, die alte Seite bleibt.
      </>
    );
  } else {
    const comps = steps.map((st) => compName(st.route)).join(' › ');
    const id = steps.find((st) => st.params.id)?.params.id;
    result = (
      <>
        {ctx.redirectTo && (
          <>
            Weiterleitung, neue Adresse <code>{finalUrl}</code>.{' '}
          </>
        )}
        Gerendert: <strong>{comps}</strong>
        {id !== undefined && <> mit id = &apos;{id}&apos;</>}.
      </>
    );
  }

  const status = (k: string): Status | undefined => (err ? undefined : ctx.status.get(k));

  return (
    <div className="ngro-mini">
      <Playground
        title="Welche Route?"
        task={<p>Die erste passende Route gewinnt.</p>}
        onReset={() => {
          setOrder([...TOP_KEYS]);
          setPm('full');
          setWildcard(true);
          setUrl('/haltestellen/7');
        }}
        controls={
          <div className="ngro-ctl">
            <div className="ngro-url">
              <label htmlFor={inputId} className="ngro-url-label">
                Adresse
              </label>
              <input
                id={inputId}
                className="ngro-input"
                type="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={60}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <div className="ngro-presets" role="group" aria-label="Beispiel-Adressen">
                {PRESETS.map((p) => (
                  <button key={p} type="button" className="btn btn-ghost ngro-preset" aria-pressed={url === p} onClick={() => setUrl(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <Segmented label="pathMatch der Weiterleitung" value={pm} options={PM_OPTIONS} onChange={setPm} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <ol className="ngro-order" aria-label="Routen in ihrer Reihenfolge">
            {order.map((k, i) => {
              const off = k === 'nf' && !wildcard;
              const st = off ? undefined : status(k);
              return (
                <li key={k} className="ngro-r" data-status={st} data-off={off || undefined}>
                  <span className="ngro-r-text">
                    <code>{k === 'redirect' ? `${TOP_TEXT.redirect} · ${pm === 'none' ? 'ohne pathMatch' : pm}` : TOP_TEXT[k]}</code>
                    <span className="ngro-r-st">{off ? 'ausgeschaltet' : st ? STATUS_TEXT[st] : 'nicht geprüft'}</span>
                  </span>
                  <span className="ngro-r-btns">
                    {k === 'nf' && (
                      <button type="button" className="btn btn-ghost ngro-icon ngro-onoff" aria-pressed={wildcard} onClick={() => setWildcard(!wildcard)}>
                        <span className="ngro-vh">Wildcard aktiv</span>
                        <span aria-hidden="true">{wildcard ? 'an' : 'aus'}</span>
                      </button>
                    )}
                    <button
                      ref={(el) => {
                        btns.current[`${k}:-1`] = el;
                      }}
                      type="button"
                      className="btn btn-ghost ngro-icon"
                      aria-label={`${TOP_LABEL[k]} nach oben`}
                      disabled={i === 0}
                      onClick={() => move(k, -1)}
                    >
                      ↑
                    </button>
                    <button
                      ref={(el) => {
                        btns.current[`${k}:1`] = el;
                      }}
                      type="button"
                      className="btn btn-ghost ngro-icon"
                      aria-label={`${TOP_LABEL[k]} nach unten`}
                      disabled={i === order.length - 1}
                      onClick={() => move(k, 1)}
                    >
                      ↓
                    </button>
                  </span>
                  {k === 'hs' && (
                    <ul className="ngro-kids" aria-label="Kinder von haltestellen">
                      {CHILD_LINES.map((c) => {
                        const cs = status(c.key);
                        return (
                          <li key={c.key} data-status={cs}>
                            <code>{c.text}</code> <span className="ngro-r-st">{cs ? STATUS_TEXT[cs] : 'nicht geprüft'}</span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        }
        result={
          <p role="status" className="ngro-result">
            {result}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
