'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-lifecycle-hooks.css';

/*
 * Drei kleine Modelle für angular/lifecycle-hooks. Hier läuft kein Angular:
 * Die Demos bilden das Verhalten von Angular 22 nach (geprüft Dezember 2026).
 *
 * 1. Input-Zeitpunkt: NG0950-Fehlerseite („Inputs are guaranteed to be available in the ngOnInit
 *    lifecycle hook and afterwards“), input_signal.ts (Startwert direkt gespeichert, required wirft).
 *    computed() rechnet lazy beim ersten Lesen im Template; ein @Input-Feld ist kein Signal.
 * 2. Puzzle: Reihenfolge für eine Komponente laut angular.dev „Component Lifecycle“ und hooks.ts.
 * 3. Simulator: Reihenfolge nach dem Quelltext von Angular (packages/core/src/render3):
 *    - render.ts: Beim Erstellen rendert Angular alle Komponenten-Views im Creation Mode,
 *      bevor eine Prüfung läuft. Konstruktoren laufen also zuerst. Views in @if-Blöcken entstehen
 *      erst, wenn der Block beim Prüfen des Eltern-Templates erreicht wird.
 *    - change_detection.ts, refreshView(): 1. Template (Pre-Order-Hooks der Kinder: OnChanges,
 *      OnInit, DoCheck), 2. eingebettete Views (@if), 3. Content-Hooks der Kinder,
 *      4. Views der Kind-Komponenten, 5. View-Hooks der Kinder.
 *    - hooks.ts: Content-, View- und Destroy-Hooks werden bei elementEnd registriert. Projizierte
 *      Komponenten kommen darum vor ihrem Host („must be called before their hosts“).
 *    - ngOnChanges nur, wenn sich ein gebundener Input geändert hat (OnChanges-API).
 *    - mark_view_dirty.ts: Ein Event markiert die View und alle Vorfahren. Ein Signal, das nur ein
 *      Template liest, frischt im Targeted Mode nur diese View auf. Die Hooks einer Komponente
 *      ruft aber die View der Eltern auf. Darum läuft dann kein Hook.
 *    - node_manipulation.ts, destroyViewTree(): Zerstören von unten nach oben, Kinder vor Eltern.
 *    Template von Eltern im Modell:
 *      <app-karte [title]="user().name"><app-badge /></app-karte>
 *      @if (showList()) { <app-liste [items]="items()" /> }
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="nglc-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Was liest du wann?                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'req' | 'opt' | 'dec' | 'decreq';
type Moment = 'ctor' | 'init' | 'computed';

const KINDS: { value: Kind; label: string; decl: string; read: string }[] = [
  { value: 'req', label: 'input.required()', decl: 'readonly name = input.required<string>();', read: 'this.name()' },
  { value: 'opt', label: "input('Gast')", decl: "readonly name = input('Gast');", read: 'this.name()' },
  { value: 'dec', label: "@Input() name = 'Gast'", decl: "@Input() name = 'Gast';", read: 'this.name' },
  { value: 'decreq', label: '@Input({ required: true })', decl: '@Input({ required: true }) name!: string;', read: 'this.name' },
];

function snippet(kind: Kind, moment: Moment) {
  const k = KINDS.find((x) => x.value === kind)!;
  const body =
    moment === 'ctor'
      ? `constructor() {\n  console.log(${k.read});\n}`
      : moment === 'init'
        ? `ngOnInit() {\n  console.log(${k.read});\n}`
        : `greeting = computed(() => ${k.read});\n// Template: {{ greeting() }}`;
  return `// Eltern: <app-greeting name="Anna" />\n${k.decl}\n${body}`;
}

function readResult(kind: Kind, moment: Moment): { value: string; error?: boolean; text: string } {
  if (moment === 'init') {
    return { value: "'Anna'", text: 'Ab ngOnInit sind alle Inputs gesetzt. Das sichert die Doku zu.' };
  }
  if (moment === 'ctor') {
    switch (kind) {
      case 'req':
        return { value: 'Fehler NG0950', error: true, text: 'Der Pflicht-Input hat noch keinen Wert. Angular wirft beim Lesen.' };
      case 'decreq':
        return { value: 'undefined', error: true, text: 'Kein Fehler, aber leer. Das ! beruhigt nur TypeScript.' };
      default:
        return { value: "'Gast'", text: 'Nur der Startwert. Das Binding „Anna“ setzt Angular erst nach dem Konstruktor.' };
    }
  }
  if (kind === 'req' || kind === 'opt') {
    return { value: "'Anna'", text: 'computed() rechnet erst, wenn das Template liest. Ändert sich name, rechnet es neu.' };
  }
  return {
    value: "'Anna'",
    error: true,
    text: 'Stimmt beim ersten Lesen. Aber this.name ist kein Signal: Ändert das Eltern den Namen, bleibt der Wert alt.',
  };
}

export function InputZeitpunktPlayground() {
  const [kind, setKind] = useState<Kind>('req');
  const [moment, setMoment] = useState<Moment>('ctor');
  const r = readResult(kind, moment);

  return (
    <Mini>
      <Playground
        title="Was liest du wann?"
        task={<p>Das Eltern bindet „Anna“. Was steht im Input?</p>}
        onReset={() => {
          setKind('req');
          setMoment('ctor');
        }}
        controls={
          <div className="nglc-ctl">
            <Select label="Input" value={kind} options={KINDS.map(({ value, label }) => ({ value, label }))} onChange={setKind} />
            <Segmented
              label="Gelesen in"
              value={moment}
              options={[
                { value: 'ctor', label: 'Konstruktor' },
                { value: 'init', label: 'ngOnInit' },
                { value: 'computed', label: 'computed()' },
              ]}
              onChange={setMoment}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nglc-read">
            <pre className="nglc-code">
              <code>{snippet(kind, moment)}</code>
            </pre>
            <p className="nglc-read-out" data-error={r.error || undefined}>
              <span className="nglc-read-label">Ergebnis</span> <code>{r.value}</code>
            </p>
          </div>
        }
        result={
          <p role="status">
            <strong>{r.value}:</strong> {r.text}
          </p>
        }
        note={<>Modell nach der NG0950-Fehlerseite und der Inputs-Doku (v22).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Reihenfolge-Puzzle                                                                       */
/* ------------------------------------------------------------------------------------------ */

const ORDER = [
  'ngOnChanges',
  'ngOnInit',
  'ngDoCheck',
  'ngAfterContentInit',
  'ngAfterContentChecked',
  'ngAfterViewInit',
  'ngAfterViewChecked',
  'ngOnDestroy',
] as const;
type HookName = (typeof ORDER)[number];

const ROLE: Record<HookName, string> = {
  ngOnChanges: 'zuerst, sobald Inputs Werte haben',
  ngOnInit: 'einmal, Inputs sind gesetzt',
  ngDoCheck: 'bei jeder Prüfung',
  ngAfterContentInit: 'einmal, projizierter Inhalt fertig',
  ngAfterContentChecked: 'nach jeder Prüfung des Inhalts',
  ngAfterViewInit: 'einmal, eigene View fertig',
  ngAfterViewChecked: 'nach jeder Prüfung der View',
  ngOnDestroy: 'einmal, ganz am Ende',
};

const START: HookName[] = [
  'ngAfterViewInit',
  'ngOnInit',
  'ngAfterContentChecked',
  'ngOnDestroy',
  'ngOnChanges',
  'ngAfterViewChecked',
  'ngDoCheck',
  'ngAfterContentInit',
];

export function HookPuzzlePlayground() {
  const [items, setItems] = useState<HookName[]>(START);
  const [checked, setChecked] = useState(false);
  const [msg, setMsg] = useState('Ordne die Hooks mit den Pfeilen. Dann „Prüfen“.');
  const btns = useRef(new Map<string, HTMLButtonElement | null>());
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (pendingFocus.current) {
      btns.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  }, [items]);

  const move = (hook: HookName, dir: -1 | 1) => {
    const i = items.indexOf(hook);
    const j = i + dir;
    if (j < 0 || j >= items.length) {
      setMsg(`${hook} steht schon ${dir < 0 ? 'ganz oben' : 'ganz unten'}.`);
      return;
    }
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    pendingFocus.current = `${hook}${dir < 0 ? '-up' : '-down'}`;
    setItems(next);
    setChecked(false);
    setMsg(`${hook} steht jetzt an Stelle ${j + 1}.`);
  };

  const wrong = items.filter((h, i) => ORDER[i] !== h).length;

  const check = () => {
    setChecked(true);
    setMsg(
      wrong === 0
        ? 'Richtig. Erst die Inputs (ngOnChanges), dann Init, dann Content vor View, jeweils Init vor Checked. ngOnDestroy zum Schluss.'
        : `Noch nicht: ${wrong} Hooks stehen an der falschen Stelle (rot). Tipp: Content kommt vor View, Init vor Checked.`,
    );
  };

  return (
    <Mini>
      <Playground
        title="Reihenfolge-Puzzle"
        task={<p>Ordne die acht Hooks einer Komponente.</p>}
        onReset={() => {
          setItems(START);
          setChecked(false);
          setMsg('Ordne die Hooks mit den Pfeilen. Dann „Prüfen“.');
        }}
        controls={
          <div className="nglc-btns">
            <button type="button" className="btn btn-ghost nglc-btn" onClick={check}>
              Prüfen
            </button>
            <button
              type="button"
              className="btn btn-ghost nglc-btn"
              onClick={() => {
                setItems([...ORDER]);
                setChecked(true);
                setMsg('Das ist die Lösung, von oben nach unten.');
              }}
            >
              Lösung zeigen
            </button>
          </div>
        }
        previewLabel="Puzzle"
        preview={
          <ol className="nglc-puzzle" aria-label="Hooks in deiner Reihenfolge">
            {items.map((h, i) => {
              const ok = ORDER[i] === h;
              return (
                <li key={h} className="nglc-pz-item" data-state={checked ? (ok ? 'ok' : 'bad') : undefined}>
                  <span className="nglc-pz-pos" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span className="nglc-pz-name">
                    <code>{h}</code>
                    {checked && (
                      <span className="nglc-pz-mark">
                        <span aria-hidden="true">{ok ? '✓' : '✗'}</span>
                        <span className="nglc-sr">{ok ? `richtig: ${ROLE[h]}` : `falsch, gehört an Stelle ${ORDER.indexOf(h) + 1}`}</span>
                      </span>
                    )}
                  </span>
                  <span className="nglc-pz-arrows">
                    <button
                      type="button"
                      className="nglc-arrow"
                      aria-label={`${h} nach oben`}
                      aria-disabled={i === 0 || undefined}
                      ref={(el) => {
                        btns.current.set(`${h}-up`, el);
                      }}
                      onClick={() => move(h, -1)}
                    >
                      <span aria-hidden="true">↑</span>
                    </button>
                    <button
                      type="button"
                      className="nglc-arrow"
                      aria-label={`${h} nach unten`}
                      aria-disabled={i === items.length - 1 || undefined}
                      ref={(el) => {
                        btns.current.set(`${h}-down`, el);
                      }}
                      onClick={() => move(h, 1)}
                    >
                      <span aria-hidden="true">↓</span>
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
        }
        result={<p role="status">{msg}</p>}
        note={<>Reihenfolge laut angular.dev für eine einzelne Komponente.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Hook-Reihenfolge-Simulator                                                               */
/* ------------------------------------------------------------------------------------------ */

type Comp = 'Eltern' | 'Karte' | 'Badge' | 'Liste';
type SimHook = 'constructor' | HookName;
type Entry = { comp: Comp; hook: SimHook } | { info: string };
type Ev = 'create' | 'input' | 'click' | 'signal' | 'list' | 'destroy';

const DEPTH: Record<Comp, number> = { Eltern: 0, Karte: 1, Badge: 2, Liste: 1 };

function freq(h: SimHook): { text: string; kind: 'once' | 'each' | 'change' } {
  if (h === 'ngDoCheck' || h === 'ngAfterContentChecked' || h === 'ngAfterViewChecked') return { text: 'jedes Mal', kind: 'each' };
  if (h === 'ngOnChanges') return { text: 'bei neuem Input', kind: 'change' };
  return { text: 'einmal', kind: 'once' };
}

/** Folge der Einträge für ein Ereignis. oc = Komponenten implementieren ngOnChanges (@Input-Variante). */
function simulate(ev: Ev, listBefore: boolean, oc: boolean): Entry[] {
  const out: Entry[] = [];
  const h = (comp: Comp, ...hooks: (SimHook | false)[]) => {
    for (const hook of hooks) if (hook) out.push({ comp, hook });
  };
  const listFirst = () => {
    h('Liste', 'constructor');
    h('Liste', oc && 'ngOnChanges', 'ngOnInit', 'ngDoCheck', 'ngAfterContentInit', 'ngAfterContentChecked', 'ngAfterViewInit', 'ngAfterViewChecked');
  };

  if (ev === 'create') {
    h('Eltern', 'constructor');
    h('Karte', 'constructor');
    h('Badge', 'constructor');
    h('Eltern', oc && 'ngOnChanges', 'ngOnInit', 'ngDoCheck', 'ngAfterContentInit', 'ngAfterContentChecked');
    h('Karte', oc && 'ngOnChanges', 'ngOnInit', 'ngDoCheck');
    h('Badge', 'ngOnInit', 'ngDoCheck');
    if (listBefore) listFirst();
    h('Badge', 'ngAfterContentInit', 'ngAfterContentChecked');
    h('Karte', 'ngAfterContentInit', 'ngAfterContentChecked');
    h('Badge', 'ngAfterViewInit', 'ngAfterViewChecked');
    h('Karte', 'ngAfterViewInit', 'ngAfterViewChecked');
    h('Eltern', 'ngAfterViewInit', 'ngAfterViewChecked');
    out.push({ info: 'Rendern fertig: afterNextRender, afterEveryRender' });
    return out;
  }
  if (ev === 'signal') {
    out.push({ info: 'Nur die View von Karte wird neu gerendert. Kein Lifecycle Hook läuft.' });
    out.push({ info: 'Rendern fertig: afterEveryRender' });
    return out;
  }
  if (ev === 'destroy') {
    if (listBefore) h('Liste', 'ngOnDestroy');
    h('Badge', 'ngOnDestroy');
    h('Karte', 'ngOnDestroy');
    h('Eltern', 'ngOnDestroy');
    return out;
  }
  // input, click, list: die View von Eltern und ihre Vorfahren werden geprüft
  const inp = ev === 'input' && oc;
  h('Eltern', inp && 'ngOnChanges', 'ngDoCheck', 'ngAfterContentChecked');
  h('Karte', inp && 'ngOnChanges', 'ngDoCheck');
  h('Badge', 'ngDoCheck');
  if (ev === 'list') {
    if (listBefore) h('Liste', 'ngOnDestroy');
    else listFirst();
  } else if (listBefore) {
    h('Liste', 'ngDoCheck', 'ngAfterContentChecked', 'ngAfterViewChecked');
  }
  h('Badge', 'ngAfterContentChecked');
  h('Karte', 'ngAfterContentChecked');
  h('Badge', 'ngAfterViewChecked');
  h('Karte', 'ngAfterViewChecked');
  h('Eltern', 'ngAfterViewChecked');
  out.push({ info: 'Rendern fertig: afterEveryRender' });
  return out;
}

const EV_LABEL: Record<Ev, string> = {
  create: 'Erstellen',
  input: 'Input ändern',
  click: 'Klick in Eltern',
  signal: 'Signal in Karte',
  list: 'Liste',
  destroy: 'Zerstören',
};

function explainEv(ev: Ev, listBefore: boolean, oc: boolean, n: number) {
  switch (ev) {
    case 'create':
      return `Erst Konstruktoren, dann Eltern bis AfterContent, Kinder komplett, Eltern AfterView.${
        listBefore ? ' Liste (in @if) entsteht erst beim Prüfen.' : ''
      }`;
    case 'input':
      return oc
        ? 'Neuer user für Eltern, neuer title für Karte: ngOnChanges nur dort. Alle Kinder bekommen ngDoCheck und die Checked-Hooks.'
        : 'Ohne ngOnChanges: computed() rechnet beim Lesen neu. Die Checked-Hooks laufen trotzdem.';
    case 'click':
      return 'Der Klick markiert Eltern und alle Vorfahren. Nichts hat sich geändert, trotzdem laufen ngDoCheck und alle Checked-Hooks.';
    case 'signal':
      return 'Ein Timer setzt ein Signal, das nur Karte liest. Nur diese View wird neu gerendert. Ihre Hooks ruft aber die View von Eltern auf.';
    case 'list':
      return listBefore
        ? '@if wird false: Liste bekommt sofort ngOnDestroy, mitten im Prüfen des Eltern-Templates.'
        : '@if wird true: Liste entsteht neu und läuft ihren ganzen Init-Ablauf durch.';
    case 'destroy':
      return 'Von unten nach oben: erst die Kinder, dann Eltern.';
  }
}

export function HookSimulatorPlayground() {
  const [created, setCreated] = useState(false);
  const [list, setList] = useState(true);
  const [oc, setOc] = useState(true);
  const [last, setLast] = useState<{ ev: Ev; listBefore: boolean } | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const entries = last ? simulate(last.ev, last.listBefore, oc) : [];
  const hookCount = entries.filter((e) => 'comp' in e).length;

  const run = (ev: Ev) => {
    setLast({ ev, listBefore: list });
    if (ev === 'create') setCreated(true);
    if (ev === 'destroy') setCreated(false);
    if (ev === 'list') setList(!list);
  };

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0;
  }, [last]);

  const btn = (ev: Ev, enabled: boolean, label = EV_LABEL[ev]) => (
    <button type="button" className="btn btn-ghost nglc-btn" aria-disabled={!enabled || undefined} onClick={() => enabled && run(ev)}>
      {label}
    </button>
  );

  return (
    <Mini>
      <Playground
        title="Hook-Reihenfolge-Simulator"
        task={<p>Modell: Welche Hooks laufen bei welchem Ereignis?</p>}
        onReset={() => {
          setCreated(false);
          setList(true);
          setOc(true);
          setLast(null);
        }}
        controls={
          <div className="nglc-ctl">
            <div className="nglc-btns nglc-sim-btns">
              {btn('create', !created)}
              {btn('input', created)}
              {btn('click', created)}
              {btn('signal', created)}
              {btn('list', created, list ? 'Liste entfernen' : 'Liste einfügen')}
              {btn('destroy', created)}
            </div>
            <Toggle label="input() + computed(), ohne ngOnChanges" checked={!oc} onChange={(v) => setOc(!v)} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nglc-log" ref={logRef} tabIndex={0} role="region" aria-label="Protokoll der Hooks">
            {last ? (
              <>
                <p className="nglc-log-head">
                  {last.ev === 'list' ? (last.listBefore ? 'Liste entfernen' : 'Liste einfügen') : EV_LABEL[last.ev]}: {hookCount} Aufrufe
                </p>
                <ol className="nglc-log-list">
                  {entries.map((e, i) =>
                    'info' in e ? (
                      <li key={i} className="nglc-log-info">
                        {e.info}
                      </li>
                    ) : (
                      <li key={i} className="nglc-log-line" data-comp={e.comp} style={{ paddingLeft: `${6 + DEPTH[e.comp] * 14}px` }}>
                        <span className="nglc-comp">{e.comp}</span> <code>{e.hook}</code>{' '}
                        <span className="nglc-freq" data-kind={freq(e.hook).kind}>
                          {freq(e.hook).text}
                        </span>
                      </li>
                    ),
                  )}
                </ol>
              </>
            ) : (
              <p className="nglc-log-empty">Noch nichts passiert. Klick auf „Erstellen“.</p>
            )}
          </div>
        }
        result={
          <p role="status">
            {last ? (
              <>
                <strong>{hookCount} Aufrufe.</strong> {explainEv(last.ev, last.listBefore, oc, hookCount)}
              </>
            ) : (
              'Eltern ist noch nicht erstellt.'
            )}
          </p>
        }
      />
    </Mini>
  );
}
