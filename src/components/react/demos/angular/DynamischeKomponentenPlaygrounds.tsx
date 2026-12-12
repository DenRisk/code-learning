'use client';

import { useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-dynamische-komponenten.css';

/*
 * Drei kleine Modelle für angular/dynamische-komponenten. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Widget-Dashboard: @for (track w.id) mit NgComponentOutlet und Registry.
 *    Laut Quelltext von NgComponentOutlet (ng_component_outlet.ts): Ändert sich der Typ, ruft
 *    ngOnChanges viewContainerRef.clear() (alte Instanz zerstört) und createComponent() auf.
 *    Inputs setzt ngDoCheck per ComponentRef.setInput(). @for mit track verschiebt Views beim
 *    Umsortieren, statt sie neu zu erstellen. Ohne Registry-Eintrag wird nichts erstellt.
 * 2. Toast-Leck: standalone createComponent() + ApplicationRef.attachView() wie im Guide
 *    „Programmatically rendering components“. Wer nur das DOM-Element entfernt, lässt
 *    ComponentRef und View in der ApplicationRef zurück (sie läuft weiter in der Change Detection).
 * 3. Template als Input: NgTemplateOutlet mit Kontext. let-x liest $implicit, let-x="key" context.key.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngdc-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Widget-Dashboard                                                                         */
/* ------------------------------------------------------------------------------------------ */

type WType = 'kpi' | 'chart' | 'news' | 'map';

const TYPES: { value: WType; label: string }[] = [
  { value: 'kpi', label: "'kpi'" },
  { value: 'chart', label: "'chart'" },
  { value: 'news', label: "'news'" },
  { value: 'map', label: "'map' (fehlt)" },
];

/** Registry: Konfigurations-String → Komponentenklasse. 'map' fehlt absichtlich. */
const REGISTRY: Partial<Record<WType, { cls: string; inputs: [string, string][] }>> = {
  kpi: { cls: 'KpiWidget', inputs: [['value', '1200']] },
  chart: { cls: 'ChartWidget', inputs: [['range', "'7d'"]] },
  news: { cls: 'NewsWidget', inputs: [['max', '3']] },
};

interface Widget {
  id: number;
  type: WType;
  /** Nummer der lebenden Instanz (null: nichts erstellt) */
  inst: number | null;
}

interface LogEntry {
  id: number;
  text: string;
  kind: 'create' | 'input' | 'destroy' | 'move' | 'skip';
}

interface Dash {
  widgets: Widget[];
  nextWidget: number;
  nextInst: number;
  created: number;
  destroyed: number;
  log: LogEntry[];
  logSeq: number;
}

type DashAction =
  | { a: 'add' }
  | { a: 'type'; id: number; type: WType }
  | { a: 'up'; id: number }
  | { a: 'remove'; id: number };

/** Startzustand: zwei Widgets, beide schon erstellt, Protokoll leer */
function makeDash(): Dash {
  return {
    widgets: [
      { id: 1, type: 'kpi', inst: 1 },
      { id: 2, type: 'chart', inst: 2 },
    ],
    nextWidget: 3,
    nextInst: 3,
    created: 2,
    destroyed: 0,
    log: [],
    logSeq: 0,
  };
}

function dashStep(d: Dash, act: DashAction): Dash {
  let { nextInst, created, destroyed, logSeq } = d;
  const log = [...d.log];
  const push = (text: string, kind: LogEntry['kind']) => log.push({ id: ++logSeq, text, kind });

  /** Erstellt eine Instanz laut Registry, wie NgComponentOutlet: createComponent, dann setInput */
  const create = (type: WType): number | null => {
    const entry = REGISTRY[type];
    if (!entry) {
      push(`'${type}': nicht in der Registry`, 'skip');
      return null;
    }
    const n = nextInst++;
    created++;
    push(`createComponent(${entry.cls}) → #${n}`, 'create');
    push(`#${n}: ${entry.inputs.map(([k, v]) => `setInput('${k}', ${v})`).join(', ')}`, 'input');
    return n;
  };
  const destroy = (w: Widget) => {
    if (w.inst === null) return;
    destroyed++;
    push(`${REGISTRY[w.type]!.cls} #${w.inst}: ngOnDestroy`, 'destroy');
  };

  let widgets = d.widgets;
  let nextWidget = d.nextWidget;
  if (act.a === 'add') {
    const type: WType = 'kpi';
    widgets = [...widgets, { id: nextWidget, type, inst: create(type) }];
    nextWidget++;
  } else if (act.a === 'type') {
    widgets = widgets.map((w) => {
      if (w.id !== act.id || w.type === act.type) return w;
      // NgComponentOutlet: neuer Typ → clear() zerstört die alte Instanz, dann neu erstellen
      destroy(w);
      return { ...w, type: act.type, inst: create(act.type) };
    });
  } else if (act.a === 'up') {
    const i = widgets.findIndex((w) => w.id === act.id);
    if (i > 0) {
      const next = [...widgets];
      [next[i - 1], next[i]] = [next[i], next[i - 1]];
      widgets = next;
      push(`Widget ${act.id} verschoben, keine Hooks`, 'move');
    }
  } else {
    const w = widgets.find((x) => x.id === act.id);
    if (w) {
      if (w.inst === null) push(`Widget ${w.id} entfernt, keine Instanz`, 'skip');
      else destroy(w);
      widgets = widgets.filter((x) => x.id !== act.id);
    }
  }
  return { widgets, nextWidget, nextInst, created, destroyed, log, logSeq };
}

const MAX_WIDGETS = 3;

export function WidgetDashboardPlayground() {
  const [d, setD] = useState<Dash>(makeDash);
  const [msg, setMsg] = useState('Ändere Typen, sortiere, entferne.');
  const addRef = useRef<HTMLButtonElement>(null);

  const live = d.widgets.filter((w) => w.inst !== null).length;

  const run = (act: DashAction, text: string) => {
    setD((prev) => dashStep(prev, act));
    setMsg(text);
  };

  return (
    <Mini>
      <Playground
        title="Widget-Dashboard"
        task={<p>Daten wählen den Typ, die Registry die Komponente.</p>}
        onReset={() => {
          setD(makeDash());
          setMsg('Ändere Typen, sortiere, entferne.');
        }}
        controls={
          <div className="ngdc-cfg">
            <div className="ngdc-cfg-head">
              <code>widgets[i].type</code>
              <button
                ref={addRef}
                type="button"
                className="btn btn-ghost ngdc-btn"
                disabled={d.widgets.length >= MAX_WIDGETS}
                onClick={() => run({ a: 'add' }, 'Neu: KpiWidget erstellt, Input gesetzt.')}
              >
                + Widget (&apos;kpi&apos;)
              </button>
            </div>
            <ul className="ngdc-rows" aria-label="Konfiguration der Widgets">
              {d.widgets.map((w, i) => (
                <li key={w.id} className="ngdc-row">
                  <code className="ngdc-row-id">{`id ${w.id}:`}</code>
                  <select
                    className="pg-select ngdc-sel"
                    aria-label={`Typ von Widget ${w.id}`}
                    value={w.type}
                    onChange={(e) => {
                      const type = e.target.value as WType;
                      const entry = REGISTRY[type];
                      run(
                        { a: 'type', id: w.id, type },
                        entry
                          ? `Neuer Typ: alt zerstört, ${entry.cls} neu.`
                          : `'${type}' fehlt: nichts erstellt, Fallback.`,
                      );
                    }}
                  >
                    {TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <span className="ngdc-row-btns">
                    <button
                      type="button"
                      className="btn btn-ghost ngdc-icon"
                      aria-label={`Widget ${w.id} nach oben`}
                      disabled={i === 0}
                      onClick={() => run({ a: 'up', id: w.id }, 'Verschoben: keine neue Instanz.')}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost ngdc-icon"
                      aria-label={`Widget ${w.id} entfernen`}
                      onClick={() => {
                        run({ a: 'remove', id: w.id }, 'Entfernt: View und Komponente zerstört.');
                        requestAnimationFrame(() => addRef.current?.focus());
                      }}
                    >
                      ✕
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdc-dash-wrap">
            <ul className="ngdc-dash" aria-label="Gerendertes Dashboard">
              {d.widgets.map((w) => {
                const entry = REGISTRY[w.type];
                return entry && w.inst !== null ? (
                  <li key={w.id} className="ngdc-card" data-type={w.type}>
                    <strong>
                      {entry.cls} <span className="ngdc-soft">#{w.inst}</span>
                    </strong>
                    <code>{`{ ${entry.inputs.map(([k, v]) => `${k}: ${v}`).join(', ')} }`}</code>
                  </li>
                ) : (
                  <li key={w.id} className="ngdc-card ngdc-card-none">
                    <strong>Unbekannter Typ</strong>
                    <code>@else-Zweig, keine Komponente</code>
                  </li>
                );
              })}
              {d.widgets.length === 0 && <li className="ngdc-card ngdc-card-none">Keine Widgets</li>}
            </ul>
            <ol className="ngdc-log" aria-label="Lifecycle-Protokoll, letzte drei Einträge">
              {d.log.length === 0 && <li className="ngdc-log-empty">noch nichts passiert</li>}
              {d.log.slice(-3).map((e) => (
                <li key={e.id} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        computed={[{ label: 'Lebend · erstellt · zerstört', value: `${live} · ${d.created} · ${d.destroyed}` }]}
        result={
          <p role="status" className="ngdc-result">
            {msg}
          </p>
        }
        note={<>Modell nach NgComponentOutlet (v22).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Toast-Leck                                                                               */
/* ------------------------------------------------------------------------------------------ */

interface Toast {
  id: number;
  visible: boolean;
}

const MAX_VISIBLE = 2;
const MAX_SQUARES = 24;

export function ToastLeckPlayground() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [seq, setSeq] = useState(0);
  const [forget, setForget] = useState(false);
  const [msg, setMsg] = useState('Zeig ein paar Toasts und schließ sie wieder.');
  const showRef = useRef<HTMLButtonElement>(null);

  const visible = toasts.filter((t) => t.visible);
  const live = toasts.length; // jede ComponentRef, die noch nicht zerstört ist
  const ghosts = live - visible.length;

  const show = () => {
    const id = seq + 1;
    setSeq(id);
    setToasts((prev) => [...prev, { id, visible: true }]);
    setMsg(`createComponent(Toast) → #${id}, attachView: wird jetzt geprüft.`);
  };

  const close = (id: number) => {
    if (forget) {
      // Nur das DOM-Element entfernt: ComponentRef und View bleiben in der ApplicationRef
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, visible: false } : t)));
      setMsg(`#${id} unsichtbar, aber nicht zerstört: wird weiter geprüft.`);
    } else {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      setMsg(`#${id} zerstört: ngOnDestroy läuft, nichts bleibt zurück.`);
    }
    requestAnimationFrame(() => showRef.current?.focus());
  };

  const code = forget
    ? `closed: () => host.remove()\n// ref.destroy() vergessen`
    : `closed: () => { host.remove(); ref.destroy(); }\n// destroy() hängt auch aus appRef aus`;

  const squares = Array.from({ length: Math.min(live, MAX_SQUARES) }, (_, i) => toasts[i]);

  return (
    <Mini>
      <Playground
        title="Vergessen zu zerstören"
        task={<p>Toasts hängen am body. Wie viele leben wirklich?</p>}
        onReset={() => {
          setToasts([]);
          setSeq(0);
          setForget(false);
          setMsg('Zeig ein paar Toasts und schließ sie wieder.');
        }}
        controls={
          <div className="ngdc-ctl">
            <button ref={showRef} type="button" className="btn btn-ghost ngdc-btn" onClick={show} disabled={visible.length >= MAX_VISIBLE}>
              Toast zeigen
            </button>
            <Toggle label="Vergessen zu zerstören" checked={forget} onChange={setForget} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdc-toast-stage">
            <pre className="ngdc-code" aria-label="Close-Handler im Toast-Service">
              <code>{code}</code>
            </pre>
            <div className="ngdc-body" aria-label="document.body" role="group">
              <p className="ngdc-body-label">
                <code>&lt;body&gt;</code>
              </p>
              {visible.length === 0 ? (
                <p className="ngdc-soft ngdc-body-empty">kein Toast sichtbar</p>
              ) : (
                <ul className="ngdc-toasts">
                  {visible.map((t) => (
                    <li key={t.id} className="ngdc-toast">
                      <span>Gespeichert (#{t.id})</span>
                      <button type="button" className="btn btn-ghost ngdc-icon" aria-label={`Toast ${t.id} schließen`} onClick={() => close(t.id)}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="ngdc-refs">
              <p className="ngdc-refs-label">In der ApplicationRef:</p>
              <ul className="ngdc-squares" aria-hidden="true">
                {squares.map((t) => (
                  <li key={t.id} data-ghost={!t.visible || undefined} />
                ))}
                {live === 0 && <li className="ngdc-sq-empty" />}
              </ul>
            </div>
          </div>
        }
        computed={[{ label: 'Sichtbar · lebende ComponentRefs', value: `${visible.length} · ${live}`, hint: ghosts > 0 ? `${ghosts} nicht zerstört` : undefined }]}
        result={
          <p role="status" className="ngdc-result">
            {msg}
          </p>
        }
        note={<>Modell (v22). Rot: nicht zerstört.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Template als Input                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Tpl = 'name' | 'index' | 'status' | 'none';

const TPLS: { value: Tpl; label: string }[] = [
  { value: 'name', label: 'name' },
  { value: 'index', label: 'num' },
  { value: 'status', label: 'status' },
  { value: 'none', label: 'keins' },
];

const TPL_CODE: Record<Tpl, string> = {
  name: '<ng-template #nameTpl let-user>\n  {{ user.name }}\n</ng-template>',
  index: '<ng-template #numTpl let-user let-i="index">\n  {{ i + 1 }}. {{ user.name }}\n</ng-template>',
  status: '<ng-template #statusTpl let-user let-last="last">\n  {{ user.name }}: {{ user.status }} @if (last) { (Ende) }\n</ng-template>',
  none: '<!-- kein itemTemplate: @else-Zweig der Liste -->\n<app-user-list [items]="users()" />',
};

const READS: Record<Tpl, string[]> = {
  name: ['$implicit'],
  index: ['$implicit', 'index'],
  status: ['$implicit', 'last'],
  none: [],
};

const USERS = [
  { name: 'Ada', status: 'online' },
  { name: 'Linus', status: 'offline' },
  { name: 'Grace', status: 'online' },
];

function renderRow(t: Tpl, u: (typeof USERS)[number], i: number, last: boolean) {
  if (t === 'name' || t === 'none') return u.name;
  if (t === 'index') return `${i + 1}. ${u.name}`;
  return `${u.name}: ${u.status}${last ? ' (Ende)' : ''}`;
}

export function TemplateInputPlayground() {
  const [tpl, setTpl] = useState<Tpl>('index');
  const reads = READS[tpl];

  const key = (k: string, text: string) => (reads.includes(k) ? <mark className="ngdc-read">{text}</mark> : <span className="ngdc-soft">{text}</span>);

  return (
    <Mini>
      <Playground
        title="Template als Input"
        task={<p>Die Liste rendert jede Zeile mit deiner Vorlage.</p>}
        onReset={() => setTpl('index')}
        controls={<Segmented label="[itemTemplate]" value={tpl} options={TPLS} onChange={setTpl} />}
        previewLabel="Modell"
        preview={
          <div className="ngdc-tpl">
            <pre className="ngdc-code" aria-label="Vorlage der Eltern">
              <code>{TPL_CODE[tpl]}</code>
            </pre>
            <ol className="ngdc-list" aria-label="Gerenderte Liste mit Kontext pro Zeile">
              {USERS.map((u, i) => {
                const last = i === USERS.length - 1;
                return (
                  <li key={u.name} className="ngdc-item">
                    <span className="ngdc-item-out">{renderRow(tpl, u, i, last)}</span>
                    {tpl === 'none' ? (
                      <code className="ngdc-ctx">kein Kontext, {'{{ item.name }}'}</code>
                    ) : (
                      <code className="ngdc-ctx">
                        {'{ '}
                        {key('$implicit', `$implicit: ${u.name}`)}
                        {', '}
                        {key('index', `index: ${i}`)}
                        {', '}
                        {key('last', `last: ${last}`)}
                        {' }'}
                      </code>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngdc-result">
            {tpl === 'none'
              ? 'Ohne Vorlage zeigt der @else-Zweig nur den Namen.'
              : `Gleicher Kontext, die Vorlage liest nur ${reads.join(' und ')}.`}
          </p>
        }
        note={<>Modell (v22). Markiert: gelesen.</>}
      />
    </Mini>
  );
}
