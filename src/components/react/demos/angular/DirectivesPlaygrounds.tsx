'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-directives.css';

/*
 * Drei kleine Modelle für angular/directives. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Desugaring-Viewer: Regeln aus angular.dev „Structural directives“: Der Stern wird zu einem
 *    <ng-template>, das die Direktive trägt. Schlüssel der Mikrosyntax werden zu Inputs
 *    (Selector + Schlüssel in PascalCase), `let x` liest $implicit, `… as x` liest einen Kontext-Schlüssel.
 *    Andere Attribute bleiben am Element.
 * 2. Directive-Komposition: angular.dev „Directive composition API“: Inputs/Outputs einer Host
 *    Directive sind ohne Freigabe nicht sichtbar. Host Directives laufen vor dem Host: erst alle
 *    Konstruktoren, dann Inputs, dann Host-Bindings. Reihenfolge innerhalb der Liste laut Quellcode
 *    (host_directives_feature.ts) in Listen-Reihenfolge.
 * 3. Embedded Views zählen: ViewContainerRef.createEmbeddedView() hängt ohne Index hinten an,
 *    clear() zerstört alle Views (API-Doku). Ohne clear() bleiben alte Views stehen.
 */

function Mini({ children, variant }: { children: ReactNode; variant?: string }) {
  return <div className={variant ? `ngdi-mini ngdi-mini--${variant}` : 'ngdi-mini'}>{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Desugaring-Viewer                                                                        */
/* ------------------------------------------------------------------------------------------ */

type SnipId = 'ifAs' | 'repeat' | 'ifElse' | 'role';

interface Snippet {
  label: string;
  short: string;
  long: string;
  inputs: { name: string; value: string; from: string }[];
  lets: { local: string; key: string }[];
  context: string;
  note: string;
}

const SNIPPETS: Record<SnipId, Snippet> = {
  ifAs: {
    label: '*appIf mit as',
    short: '<p *appIf="user() as u" class="hi">\n  Hallo {{ u.name }}\n</p>',
    long: '<ng-template [appIf]="user()"\n  let-u="appIf">\n  <p class="hi">Hallo {{ u.name }}</p>\n</ng-template>',
    inputs: [{ name: 'appIf', value: 'user()', from: 'Ausdruck nach dem Stern' }],
    lets: [{ local: 'u', key: 'appIf' }],
    context: '{ $implicit: user, appIf: user }',
    note: '„as u“ liest context.appIf. class bleibt am p.',
  },
  repeat: {
    label: '*appRepeat mit Index',
    short: '<li *appRepeat="let item of items();\n  index as i">\n  {{ i + 1 }}. {{ item }}\n</li>',
    long: '<ng-template appRepeat let-item\n  [appRepeatOf]="items()" let-i="index">\n  <li>{{ i + 1 }}. {{ item }}</li>\n</ng-template>',
    inputs: [{ name: 'appRepeatOf', value: 'items()', from: 'Schlüssel „of“ + Präfix' }],
    lets: [
      { local: 'item', key: '$implicit' },
      { local: 'i', key: 'index' },
    ],
    context: "je View, z.B. { $implicit: 'Tee', index: 0 }",
    note: 'Aus „of“ wird der Input appRepeatOf.',
  },
  ifElse: {
    label: '*appIf mit else',
    short: '<p *appIf="loaded(); else loading">Fertig</p>\n<ng-template #loading>Lädt …</ng-template>',
    long: '<ng-template [appIf]="loaded()"\n  [appIfElse]="loading">\n  <p>Fertig</p>\n</ng-template>\n<ng-template #loading>Lädt …</ng-template>',
    inputs: [
      { name: 'appIf', value: 'loaded()', from: 'Ausdruck nach dem Stern' },
      { name: 'appIfElse', value: 'loading', from: 'Schlüssel „else“ + Präfix' },
    ],
    lets: [],
    context: 'wird nicht gelesen',
    note: 'appIfElse ist ein eigener Input und bekommt ein TemplateRef.',
  },
  role: {
    label: "*appHasRole=\"'admin'\"",
    short: "<button *appHasRole=\"'admin'\">\n  Löschen\n</button>",
    long: "<ng-template [appHasRole]=\"'admin'\">\n  <button>Löschen</button>\n</ng-template>",
    inputs: [{ name: 'appHasRole', value: "'admin'", from: 'String-Literal nach dem Stern' }],
    lets: [],
    context: 'wird nicht gelesen',
    note: 'Nur Anzeige: Der Server muss die Rolle bei jeder Anfrage selbst prüfen.',
  },
};

export function DesugaringPlayground() {
  const [snip, setSnip] = useState<SnipId>('repeat');
  const s = SNIPPETS[snip];

  return (
    <Mini>
      <Playground
        title="Desugaring-Viewer"
        task={<p>Was macht Angular aus dem Stern?</p>}
        onReset={() => setSnip('repeat')}
        controls={
          <Select
            label="Kurzform mit Stern"
            value={snip}
            options={(Object.keys(SNIPPETS) as SnipId[]).map((k) => ({ value: k, label: SNIPPETS[k].label }))}
            onChange={setSnip}
          />
        }
        previewLabel="Modell"
        preview={
          <div className="ngdi-stack">
            <pre className="ngdi-code" tabIndex={0} aria-label="Kurzform">
              {s.short}
            </pre>
            <pre className="ngdi-code ngdi-code--long" tabIndex={0} aria-label="Langform mit ng-template">
              {s.long}
            </pre>
            <table className="ngdi-table">
              <caption className="ngdi-sr">Inputs, let-Variablen und Kontext der Direktive</caption>
              <tbody>
                {s.inputs.map((i) => (
                  <tr key={i.name}>
                    <th scope="row">
                      Input <code>{i.name}</code>
                    </th>
                    <td>
                      <code>{i.value}</code> <span className="ngdi-soft">({i.from})</span>
                    </td>
                  </tr>
                ))}
                {s.lets.map((l) => (
                  <tr key={l.local}>
                    <th scope="row">
                      Variable <code>{l.local}</code>
                    </th>
                    <td>
                      liest <code>context.{l.key}</code>
                    </td>
                  </tr>
                ))}
                <tr>
                  <th scope="row">Kontext</th>
                  <td>
                    <code className="ngdi-pre">{s.context}</code>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="ngdi-result">
            {s.note}
          </p>
        }
        note={<>Modell nach angular.dev.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Directive-Komposition                                                                    */
/* ------------------------------------------------------------------------------------------ */

type DirId = 'tooltip' | 'focus' | 'disabled' | 'analytics';

interface DirDef {
  cls: string;
  /** Eintrag in hostDirectives, wenn Inputs/Outputs freigegeben sind */
  exposed: string;
  /** Bindung im Eltern-Template */
  parent?: string;
  /** Was mit der Bindung passiert, wenn sie nicht freigegeben ist */
  parentWithout?: string;
}

const DIRS: Record<DirId, DirDef> = {
  tooltip: {
    cls: 'Tooltip',
    exposed: "{ directive: Tooltip, inputs: ['appTooltip: tooltip'] }",
    parent: 'tooltip="Speichern"',
    parentWithout: 'nur HTML-Attribut, Tooltip ohne Text',
  },
  focus: { cls: 'FocusRing', exposed: 'FocusRing' },
  disabled: {
    cls: 'DisabledState',
    exposed: "{ directive: DisabledState, inputs: ['locked'] }",
    parent: '[locked]="true"',
    parentWithout: 'Build-Fehler: unbekannte Property',
  },
  analytics: {
    cls: 'AnalyticsClick',
    exposed: "{ directive: AnalyticsClick, inputs: ['trackId'], outputs: ['tracked'] }",
    parent: 'trackId="save" (tracked)="log($event)"',
    parentWithout: 'nur Attribut, (tracked) kommt nie',
  },
};

const DIR_ORDER: DirId[] = ['tooltip', 'focus', 'disabled', 'analytics'];
const START_DIRS: Record<DirId, boolean> = { tooltip: true, focus: false, disabled: false, analytics: true };

type CompView = 'config' | 'parent' | 'order' | 'dom';

export function KompositionPlayground() {
  const [on, setOn] = useState<Record<DirId, boolean>>(START_DIRS);
  const [expose, setExpose] = useState(true);
  const [view, setView] = useState<CompView>('config');
  const [tipOpen, setTipOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [log, setLog] = useState('Fahre über „Speichern“, fokussiere oder klick es.');
  const legendId = useId();
  const tipId = useId();

  const active = DIR_ORDER.filter((d) => on[d]);
  const tipText = on.tooltip && expose ? 'Speichern' : '';
  const locked = on.disabled && expose;
  const trackId = on.analytics && expose ? 'save' : '';

  const configLines = active.length
    ? ['hostDirectives: [', ...active.map((d) => `  ${expose ? DIRS[d].exposed : DIRS[d].cls},`), '],']
    : ['// keine hostDirectives'];
  const config = ['// in @Component von AppButton', ...configLines].join('\n');

  const attrs = [
    'app-button',
    'type="button"',
    on.focus && focused && 'class="ring"',
    locked && 'aria-disabled="true"',
    on.analytics && trackId && 'data-track="save"',
    on.tooltip && tipOpen && tipText && 'aria-describedby="tt-1"',
  ].filter(Boolean) as string[];
  const dom = `<button ${attrs.join(' ')}>\n  Speichern\n</button>\n<!-- Listener stehen nicht im DOM -->`;

  const names = [...active.map((d) => DIRS[d].cls), 'AppButton'];

  const set = (id: DirId, v: boolean) => {
    setOn((prev) => ({ ...prev, [id]: v }));
    if (id === 'tooltip' && !v) setTipOpen(false);
  };

  const show = (via: string) => {
    if (!on.tooltip) return;
    if (!tipText) {
      setLog(`${via}: Tooltip.show(), aber kein Text, also nichts zu zeigen.`);
      return;
    }
    setTipOpen(true);
    setLog(`${via}: Tooltip zeigt „${tipText}“.`);
  };
  const hide = () => setTipOpen(false);

  return (
    <Mini variant="comp">
      <Playground
        title="Directive-Komposition"
        task={<p>Was landet am Host-Element?</p>}
        onReset={() => {
          setOn(START_DIRS);
          setExpose(true);
          setView('config');
          setTipOpen(false);
          setFocused(false);
          setLog('Fahre über „Speichern“, fokussiere oder klick es.');
        }}
        controls={
          <div className="ngdi-ctl">
            <fieldset className="ngdi-picks" aria-labelledby={legendId}>
              <legend id={legendId} className="pg-field-head">
                Host Directives
              </legend>
              {DIR_ORDER.map((d) => (
                <label key={d} className="ngdi-pick">
                  <input type="checkbox" checked={on[d]} onChange={(e) => set(d, e.target.checked)} />
                  <code>{DIRS[d].cls}</code>
                </label>
              ))}
            </fieldset>
            <Toggle label="Inputs und Outputs freigeben" checked={expose} onChange={setExpose} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdi-stack">
            <div className="ngdi-live">
              <button
                type="button"
                className="btn ngdi-host"
                data-ring={(on.focus && focused) || undefined}
                data-locked={locked || undefined}
                aria-disabled={locked || undefined}
                aria-describedby={on.tooltip && tipOpen && tipText ? tipId : undefined}
                onMouseEnter={() => show('mouseenter')}
                onMouseLeave={hide}
                onFocus={() => {
                  setFocused(true);
                  show('focusin');
                }}
                onBlur={() => {
                  setFocused(false);
                  hide();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') hide();
                }}
                onClick={() => {
                  if (on.analytics && trackId) setLog(`(click) → AnalyticsClick: tracked.emit('save') → log('save')`);
                  else if (on.analytics) setLog('(click) → AnalyticsClick: kein trackId, (tracked) kommt nicht beim Eltern-Template an.');
                  else setLog('Klick: keine Direktive hört zu.');
                }}
              >
                Speichern
              </button>
              {on.tooltip && tipOpen && tipText && (
                <span id={tipId} role="tooltip" className="ngdi-tip">
                  {tipText}
                </span>
              )}
            </div>
            <Segmented
              label="Ansicht"
              value={view}
              options={[
                { value: 'config', label: 'Config' },
                { value: 'parent', label: 'Eltern' },
                { value: 'order', label: 'Ablauf' },
                { value: 'dom', label: 'DOM' },
              ]}
              onChange={setView}
            />
            {view === 'config' && (
              <pre className="ngdi-code" tabIndex={0} aria-label="Komponente mit hostDirectives">
                {config}
              </pre>
            )}
            {view === 'parent' && (
              <ul className="ngdi-checks" aria-label="Bindungen im Eltern-Template">
                {active.filter((d) => DIRS[d].parent).length === 0 && <li data-ok>Keine Bindungen nötig.</li>}
                {active
                  .filter((d) => DIRS[d].parent)
                  .map((d) => (
                    <li key={d} data-ok={expose || undefined}>
                      <code>{DIRS[d].parent}</code>
                      <span className="ngdi-mark" aria-hidden="true">
                        {expose ? ' ✓' : ' ✕'}
                      </span>
                      <span className="ngdi-soft"> {expose ? 'landet in der Direktive' : DIRS[d].parentWithout}</span>
                    </li>
                  ))}
              </ul>
            )}
            {view === 'order' && (
              <ol className="ngdi-phases" aria-label="Reihenfolge laut angular.dev">
                {['Konstruktor', 'Inputs, ngOnInit', 'Host-Bindings'].map((phase) => (
                  <li key={phase}>
                    <strong>{phase}:</strong> {names.join(' → ')}
                  </li>
                ))}
              </ol>
            )}
            {view === 'dom' && (
              <pre className="ngdi-code" tabIndex={0} aria-label="Host-Element im DOM">
                {dom}
              </pre>
            )}
          </div>
        }
        result={
          <p role="status" className="ngdi-result">
            {log}
          </p>
        }
        note={<>Modell nach angular.dev und Quellcode.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Embedded Views zählen                                                                    */
/* ------------------------------------------------------------------------------------------ */

interface ViewBox {
  id: number;
}

const CODE_OK = `// in effect(): show = this.appIf()
if (show && !this.view) {
  this.view = vcr.createEmbeddedView(tpl);
} else if (!show && this.view) {
  vcr.clear(); this.view = null;
}`;

const CODE_BUG = `// in effect(): show = this.appIf()
if (show) {
  vcr.createEmbeddedView(tpl);
}
// kein clear(): alte Views bleiben`;

export function EmbeddedViewsPlayground() {
  const [cond, setCond] = useState(false);
  const [bug, setBug] = useState(false);
  const [views, setViews] = useState<ViewBox[]>([]);
  const [creates, setCreates] = useState(0);
  const [clears, setClears] = useState(0);
  const [msg, setMsg] = useState('Bedingung ist false. Noch keine View.');
  const nextId = useRef(1);

  const reset = (keepBug = false) => {
    setCond(false);
    if (!keepBug) setBug(false);
    setViews([]);
    setCreates(0);
    setClears(0);
    nextId.current = 1;
    setMsg('Bedingung ist false. Noch keine View.');
  };

  const flip = () => {
    const next = !cond;
    setCond(next);
    if (bug) {
      if (next) {
        const id = nextId.current++;
        setViews((v) => [...v, { id }]);
        setCreates((n) => n + 1);
        setMsg(`true: createEmbeddedView() hängt View ${id} an. Jetzt ${views.length + 1} im Container.`);
      } else {
        setMsg(`false: Nichts passiert. ${views.length === 1 ? '1 View bleibt' : `${views.length} Views bleiben`} sichtbar.`);
      }
      return;
    }
    if (next && views.length === 0) {
      const id = nextId.current++;
      setViews([{ id }]);
      setCreates((n) => n + 1);
      setMsg(`true: createEmbeddedView() erstellt View ${id}.`);
    } else if (!next && views.length > 0) {
      setViews([]);
      setClears((n) => n + 1);
      setMsg('false: clear() zerstört die View. Container leer.');
    }
  };

  return (
    <Mini variant="views">
      <Playground
        title="Embedded Views zählen"
        task={<p>Mehrmals umschalten, dann mit Bug.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngdi-ctl ngdi-ctl--row">
            <button type="button" className="btn btn-ghost ngdi-btn" onClick={flip}>
              appIf auf <code>{cond ? 'false' : 'true'}</code> setzen
            </button>
            <Toggle
              label="Bug: clear() vergessen"
              checked={bug}
              onChange={(v) => {
                setBug(v);
                reset(true);
              }}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdi-stack">
            <div className="ngdi-container" aria-label="ViewContainer" role="group">
              <p className="ngdi-anchor">
                <code>{'<!--container-->'}</code> appIf = <code>{String(cond)}</code>
              </p>
              {views.length === 0 ? (
                <p className="ngdi-empty">leer</p>
              ) : (
                <ul className="ngdi-views">
                  {views.map((v) => (
                    <li key={v.id} data-stale={(bug && (!cond || v.id !== views[views.length - 1].id)) || undefined}>
                      View {v.id}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <pre className="ngdi-code" tabIndex={0} aria-label="Code der Direktive">
              {bug ? CODE_BUG : CODE_OK}
            </pre>
          </div>
        }
        computed={[
          { label: 'Views', value: String(views.length), hint: 'im Container' },
          { label: 'create', value: String(creates), hint: 'Aufrufe' },
          { label: 'clear', value: String(clears), hint: 'Aufrufe' },
        ]}
        result={
          <p role="status" className="ngdi-result">
            {msg}
          </p>
        }
        note={<>Modell nach der API-Doku.</>}
      />
    </Mini>
  );
}
