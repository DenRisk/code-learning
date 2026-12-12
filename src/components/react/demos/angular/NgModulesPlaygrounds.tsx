'use client';

import { useId, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-ngmodules.css';

/*
 * Zwei kleine Modelle für angular/ngmodules. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Template-Scope-Prüfer: Was darf ein Template einer Modul-Komponente nutzen?
 *    Regel: eigene declarations + exports der importierten Module (Re-Exporte eingeschlossen).
 *    Imports sind nicht transitiv. Fehlercodes aus dem Compiler: NG8001, NG8004.
 * 2. Instanzen zählen: CounterService über providedIn: 'root', AppModule.providers oder
 *    zusätzlich in den providers eines lazy geladenen AdminModule. Ein lazy Modul bekommt
 *    einen eigenen Child Injector, der nach dem ersten Laden bestehen bleibt.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngm-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Template-Scope-Prüfer                                                                    */
/* ------------------------------------------------------------------------------------------ */

type HostId = 'app' | 'admin';
type ItemId = 'button' | 'date' | 'table' | 'header';
type ModId = 'AppModule' | 'SharedModule' | 'AdminModule';

const HOSTS: { value: HostId; label: string }[] = [
  { value: 'app', label: 'AppComponent' },
  { value: 'admin', label: 'AdminPage' },
];

const ITEMS: { value: ItemId; label: string }[] = [
  { value: 'button', label: '<app-button>' },
  { value: 'date', label: '{{ d | date }}' },
  { value: 'table', label: '<app-user-table>' },
  { value: 'header', label: '<app-header>' },
];

/** Woher kommt das, was im Template steht? */
const SOURCE: Record<ItemId, { name: string; mod: ModId | 'CommonModule' }> = {
  button: { name: 'Button', mod: 'SharedModule' },
  date: { name: 'DatePipe', mod: 'CommonModule' },
  table: { name: 'UserTable', mod: 'AdminModule' },
  header: { name: 'Header', mod: 'AppModule' },
};

interface Verdict {
  ok: boolean;
  code?: string;
  why: string;
}

function check(host: HostId, item: ItemId, expButton: boolean, expCommon: boolean): Verdict {
  if (host === 'app') {
    switch (item) {
      case 'button':
        return expButton
          ? { ok: true, why: 'SharedModule ist importiert und exportiert Button.' }
          : { ok: false, code: "NG8001: 'app-button' is not a known element", why: 'SharedModule deklariert Button, exportiert es aber nicht.' };
      case 'date':
        return { ok: true, why: 'BrowserModule re-exportiert CommonModule.' };
      case 'table':
        return { ok: false, code: "NG8001: 'app-user-table' is not a known element", why: 'Gehört zu AdminModule. Das ist lazy und nicht importiert.' };
      case 'header':
        return { ok: true, why: 'Eigene Deklaration von AppModule.' };
    }
  }
  switch (item) {
    case 'button':
      return expButton
        ? { ok: true, why: 'SharedModule ist importiert und exportiert Button.' }
        : { ok: false, code: "NG8001: 'app-button' is not a known element", why: 'SharedModule deklariert Button, exportiert es aber nicht.' };
    case 'date':
      return expCommon
        ? { ok: true, why: 'SharedModule re-exportiert CommonModule mit DatePipe.' }
        : { ok: false, code: "NG8004: No pipe found with name 'date'", why: 'SharedModule importiert CommonModule nur für sich. Imports werden nicht weitergegeben.' };
    case 'table':
      return { ok: true, why: 'Eigene Deklaration von AdminModule.' };
    case 'header':
      return { ok: false, code: "NG8001: 'app-header' is not a known element", why: 'Gehört zu AppModule. Feature-Module sehen das nie. Besser: in SharedModule oder standalone.' };
  }
}

/** Was liegt im Template-Scope der Komponente? */
function scopeOf(host: HostId, expButton: boolean, expCommon: boolean): string[] {
  const shared = [...(expButton ? ['Button'] : []), ...(expCommon ? ['DatePipe …'] : [])];
  if (host === 'app') return ['AppComponent', 'Header', 'DatePipe …', ...shared.filter((s) => s !== 'DatePipe …')];
  return ['AdminPage', 'UserTable', ...shared];
}

interface ModCard {
  id: ModId;
  lazy?: boolean;
  decl: string[];
  imports: string[];
}

const MODS: ModCard[] = [
  { id: 'AppModule', decl: ['AppComponent', 'Header'], imports: ['BrowserModule', 'SharedModule'] },
  { id: 'SharedModule', decl: ['Button'], imports: ['CommonModule'] },
  { id: 'AdminModule', lazy: true, decl: ['AdminPage', 'UserTable'], imports: ['SharedModule'] },
];

export function TemplateScopePlayground() {
  const [host, setHost] = useState<HostId>('admin');
  const [item, setItem] = useState<ItemId>('button');
  const [expButton, setExpButton] = useState(false);
  const [expCommon, setExpCommon] = useState(false);
  const legendId = useId();

  const v = check(host, item, expButton, expCommon);
  const hostMod: ModId = host === 'app' ? 'AppModule' : 'AdminModule';
  const src = SOURCE[item];
  const scope = scopeOf(host, expButton, expCommon);
  const hostName = host === 'app' ? 'AppComponent' : 'AdminPage';

  return (
    <Mini>
      <Playground
        title="Template-Scope-Prüfer"
        task={<p>Prüfe den Scope. Hake Exporte an.</p>}
        onReset={() => {
          setHost('admin');
          setItem('button');
          setExpButton(false);
          setExpCommon(false);
        }}
        controls={
          <div className="ngm-ctl-row">
              <Select label="Komponente" value={host} options={HOSTS} onChange={setHost} />
              <Select label="Im Template" value={item} options={ITEMS} onChange={setItem} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngm-scope">
            <ul className="ngm-mods" aria-label="Module">
              {MODS.map((m) => {
                const isHost = m.id === hostMod;
                const isSrc = m.id === src.mod;
                return (
                  <li key={m.id} className="ngm-mod" data-host={isHost || undefined} data-src={isSrc || undefined}>
                    <p className="ngm-mod-head">
                      <strong>{m.id}</strong>
                      {m.lazy && <span className="ngm-tag">lazy</span>}
                      {isHost && <span className="ngm-tag ngm-tag-host">{hostName}</span>}
                      {isSrc && <span className="ngm-tag ngm-tag-src">{src.name}</span>}
                    </p>
                    <p className="ngm-mod-row">
                      <span className="ngm-key">declarations</span> {m.decl.join(', ')}
                    </p>
                    <p className="ngm-mod-row">
                      <span className="ngm-key">imports</span> {m.imports.join(', ')}
                    </p>
                    {m.id === 'SharedModule' && (
                      <fieldset className="ngm-picks" aria-labelledby={legendId}>
                        <legend id={legendId} className="ngm-key">
                          exports
                        </legend>
                        <label className="ngm-pick">
                          <input type="checkbox" checked={expButton} onChange={(e) => setExpButton(e.target.checked)} />
                          <code>Button</code>
                        </label>
                        <label className="ngm-pick">
                          <input type="checkbox" checked={expCommon} onChange={(e) => setExpCommon(e.target.checked)} />
                          <code>CommonModule</code>
                        </label>
                      </fieldset>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="ngm-scope-line">
              <span className="ngm-key">Scope von {hostName}</span> {scope.join(', ')}
            </p>
          </div>
        }
        result={
          <div role="status" className="ngm-verdict" data-ok={v.ok || undefined}>
            <p>
              <strong>{v.ok ? 'Kompiliert.' : v.code}</strong> {v.why}
            </p>
          </div>
        }
        note={<>Modell nach der Angular-Doku (v22).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Instanzen zählen                                                                         */
/* ------------------------------------------------------------------------------------------ */

type ProvMode = 'root' | 'app' | 'lazy';
type Route = 'home' | 'admin';

const MODES: { value: ProvMode; label: string }[] = [
  { value: 'root', label: "providedIn: 'root'" },
  { value: 'app', label: 'AppModule' },
  { value: 'lazy', label: 'root + AdminModule' },
];

interface AppState {
  route: Route;
  adminLoaded: boolean;
  /** Wert der Instanz im Root Injector */
  rootValue: number;
  /** Wert der Instanz im Child Injector des AdminModule, null = noch keine */
  adminValue: number | null;
}

const START: AppState = { route: 'home', adminLoaded: false, rootValue: 0, adminValue: null };

export function InstanzenPlayground() {
  const [mode, setMode] = useState<ProvMode>('lazy');
  const [s, setS] = useState<AppState>(START);
  const navId = useId();

  const lazyOwn = mode === 'lazy';
  // Welche Instanz bekommt AdminPage?
  const adminUsesOwn = lazyOwn && s.adminValue !== null;

  const go = (route: Route) =>
    setS((p) => {
      if (route === 'home') return { ...p, route };
      // Erstes Öffnen von /admin: Chunk laden, Child Injector anlegen.
      // Hat AdminModule eigene providers, entsteht dort beim ersten inject() eine zweite Instanz.
      return { ...p, route, adminLoaded: true, adminValue: lazyOwn ? (p.adminValue ?? 0) : null };
    });

  const incRoot = () => setS((p) => ({ ...p, rootValue: p.rootValue + 1 }));
  const incAdmin = () => setS((p) => (adminUsesOwn ? { ...p, adminValue: (p.adminValue ?? 0) + 1 } : { ...p, rootValue: p.rootValue + 1 }));

  const instances = 1 + (adminUsesOwn ? 1 : 0);
  const pageName = s.route === 'home' ? 'HomePage' : 'AdminPage';
  const pageValue = s.route === 'admin' && adminUsesOwn ? (s.adminValue ?? 0) : s.rootValue;
  const pageInst = s.route === 'admin' && adminUsesOwn ? 2 : 1;
  const rootSource = mode === 'app' ? 'aus AppModule.providers' : "aus providedIn: 'root'";

  return (
    <Mini>
      <Playground
        title="Instanzen zählen"
        task={<p>Zähle hoch, dann öffne /admin.</p>}
        onReset={() => {
          setMode('lazy');
          setS(START);
        }}
        controls={
          <Segmented
            label="CounterService steckt in"
            value={mode}
            options={MODES}
            onChange={(m) => {
              setMode(m);
              setS(START);
            }}
          />
        }
        previewLabel="Modell"
        preview={
          <div className="ngm-inst">
            <div className="ngm-nav" role="group" aria-labelledby={navId}>
              <span id={navId} className="ngm-key">
                Route
              </span>
              {(['home', 'admin'] as Route[]).map((r) => (
                <button key={r} type="button" className="btn btn-ghost ngm-navbtn" aria-current={s.route === r ? 'page' : undefined} onClick={() => go(r)}>
                  /{r}
                </button>
              ))}
            </div>
            <div className="ngm-tree">
              <div className="ngm-inj">
                <p className="ngm-inj-head">Root Injector</p>
                <span className="ngm-chip">
                  #1 Wert {s.rootValue} <span className="ngm-soft">{rootSource}</span>
                </span>
              </div>
              <div className="ngm-inj ngm-inj-child" data-on={s.adminLoaded || undefined}>
                <p className="ngm-inj-head">AdminModule-Injector {s.adminLoaded ? '(geladen)' : '(noch nicht geladen)'}</p>
                {adminUsesOwn ? (
                  <span className="ngm-chip ngm-chip-2">#2 Wert {s.adminValue}</span>
                ) : (
                  <span className="ngm-soft">{s.adminLoaded ? 'kein eigener CounterService, fragt den Root Injector' : 'entsteht beim ersten Öffnen von /admin'}</span>
                )}
              </div>
            </div>
            <ul className="ngm-comps" aria-label="Komponenten auf der Seite">
              <li>
                <span>
                  <strong>Header</strong> (immer da) sieht <strong>#1</strong>: {s.rootValue}
                </span>
                <button type="button" className="btn btn-ghost ngm-inc" onClick={incRoot} aria-label="Header: plus 1">
                  +1
                </button>
              </li>
              <li>
                <span>
                  <strong>{pageName}</strong> sieht <strong>#{pageInst}</strong>: {pageValue}
                </span>
                <button type="button" className="btn btn-ghost ngm-inc" onClick={s.route === 'admin' ? incAdmin : incRoot} aria-label={`${pageName}: plus 1`}>
                  +1
                </button>
              </li>
            </ul>
          </div>
        }
        result={
          <p role="status">
            <strong>
              {instances} {instances === 1 ? 'Instanz' : 'Instanzen'}.
            </strong>{' '}
            {instances === 2
              ? `Header zeigt ${s.rootValue}, AdminPage zeigt ${s.adminValue}. Zwei getrennte Zähler.`
              : lazyOwn && !s.adminLoaded
                ? 'Bisher eine. Öffne /admin.'
                : 'Alle Komponenten teilen sich denselben Zähler.'}
          </p>
        }
        note={<>Modell nach der Angular-Doku (v22).</>}
      />
    </Mini>
  );
}
