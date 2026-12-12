'use client';

import { useId, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-queries.css';

/*
 * Zwei kleine Modelle für angular/queries. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Query-Finder: Regeln aus angular.dev „Referencing component children with queries“, den
 *    API-Seiten von viewChild/contentChild/contentChildren und dem Quelltext (query.ts):
 *    - View Queries suchen nur im eigenen Template, Content Queries nur im Inhalt zwischen den Tags
 *      im Eltern-Template. Keine Query geht in das Template einer anderen Komponente.
 *    - contentChild sucht standardmäßig in allen Nachfahren, contentChildren nur in direkten Kindern.
 *      Elemente in @if-Blöcken zählen als direkte Kinder (query.ts: parent === null).
 *    - String-Locator: Name einer Template-Variable. Auf einer Komponente liefert er die Instanz,
 *      auf einem Element ein ElementRef. `read` liefert einen anderen Wert vom gefundenen Element.
 *    - Kein Treffer: undefined (bzw. []). required ohne Treffer: Fehler NG0951 beim Lesen.
 * 2. Timing: Decorator-Queries sind laut Guide vor ngAfterViewInit (View) bzw. ngAfterContentInit
 *    (Content) gesetzt, mit static: true schon in ngOnInit, und static aktualisiert sich nie.
 *    Signal Queries: vor den ersten Ergebnissen undefined, required wirft. Laut Quelltext
 *    (query_reactive.ts) liefern sie leer, solange die View im ersten Erstellungsdurchlauf ist.
 *    Für ngOnInit sichert die Doku nichts zu, darum zeigt das Modell dort „nicht zugesichert“.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngq-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Query-Finder                                                                             */
/* ------------------------------------------------------------------------------------------ */

type Area = 'view' | 'content';
type Cls = 'Item' | 'Tab' | 'Panel';

interface TreeNode {
  id: string;
  area: Area;
  /** Einrückung im Template */
  depth: number;
  /** Zeile, wie sie im Template steht */
  code: string;
  tag: string;
  cls?: Cls;
  /** Name für Anzeige, z.B. „Tab A“ */
  name?: string;
  ref?: string;
  /** Steht in einem @if-Block, der vom Schalter abhängt */
  inIf?: boolean;
  /** Direktes Kind von <app-tabs> im Eltern-Template (für descendants: false) */
  direct?: boolean;
  /** Steht im Template einer anderen Komponente: nie durchsucht */
  foreign?: boolean;
  /** Nur Beschriftung, kein Element */
  deco?: boolean;
}

const NODES: TreeNode[] = [
  // Template von Tabs (eigene View)
  { id: 'v-search', area: 'view', depth: 0, code: '<input #search />', tag: 'input', ref: 'search' },
  { id: 'v-item1', area: 'view', depth: 0, code: '<app-item />', tag: 'app-item', cls: 'Item', name: 'Item 1' },
  { id: 'v-item1-in', area: 'view', depth: 1, code: 'Template von Item: <span #search>', tag: 'span', ref: 'search', foreign: true },
  { id: 'v-item2', area: 'view', depth: 0, code: '<app-item />', tag: 'app-item', cls: 'Item', name: 'Item 2' },
  { id: 'v-hint', area: 'view', depth: 0, code: '@if (show()) { <p #hint> }', tag: 'p', ref: 'hint', inIf: true },
  { id: 'v-slot', area: 'view', depth: 0, code: '<ng-container #slot />', tag: 'ng-container', ref: 'slot' },
  { id: 'v-content', area: 'view', depth: 0, code: '<ng-content />', tag: '', deco: true },
  // Eltern-Template: Inhalt zwischen <app-tabs> und </app-tabs>
  { id: 'c-intro', area: 'content', depth: 0, code: '<div><app-tab>Intro</app-tab></div>', tag: 'app-tab', cls: 'Tab', name: 'Tab Intro' },
  { id: 'c-a', area: 'content', depth: 0, code: '<app-tab #first>A</app-tab>', tag: 'app-tab', cls: 'Tab', name: 'Tab A', ref: 'first', direct: true },
  { id: 'c-b', area: 'content', depth: 0, code: '<app-tab>B</app-tab>', tag: 'app-tab', cls: 'Tab', name: 'Tab B', direct: true },
  { id: 'c-panel', area: 'content', depth: 0, code: '<app-panel />', tag: 'app-panel', cls: 'Panel', name: 'Panel', direct: true },
  { id: 'c-panel-in', area: 'content', depth: 1, code: 'Template von Panel: <app-tab>D', tag: 'app-tab', cls: 'Tab', name: 'Tab D', foreign: true },
];

interface QueryDef {
  id: string;
  code: string;
  area: Area;
  many: boolean;
  required?: boolean;
  locator: { cls: Cls } | { ref: string };
  read?: 'ElementRef' | 'ViewContainerRef';
  descendants?: boolean;
  type: string;
}

const QUERIES: QueryDef[] = [
  { id: 'search', code: "viewChild<ElementRef<HTMLInputElement>>('search')", area: 'view', many: false, locator: { ref: 'search' }, type: 'Signal<ElementRef<HTMLInputElement> | undefined>' },
  { id: 'items', code: 'viewChildren(Item)', area: 'view', many: true, locator: { cls: 'Item' }, type: 'Signal<readonly Item[]>' },
  { id: 'hint', code: "viewChild<ElementRef>('hint')", area: 'view', many: false, locator: { ref: 'hint' }, type: 'Signal<ElementRef | undefined>' },
  { id: 'hint-req', code: "viewChild.required<ElementRef>('hint')", area: 'view', many: false, required: true, locator: { ref: 'hint' }, type: 'Signal<ElementRef>' },
  { id: 'slot', code: "viewChild('slot', { read: ViewContainerRef })", area: 'view', many: false, locator: { ref: 'slot' }, read: 'ViewContainerRef', type: 'Signal<ViewContainerRef | undefined>' },
  { id: 'first-view', code: "viewChild<Tab>('first')", area: 'view', many: false, locator: { ref: 'first' }, type: 'Signal<Tab | undefined>' },
  { id: 'first-content', code: "contentChild<Tab>('first')", area: 'content', many: false, locator: { ref: 'first' }, type: 'Signal<Tab | undefined>' },
  { id: 'tab', code: 'contentChild(Tab)', area: 'content', many: false, locator: { cls: 'Tab' }, type: 'Signal<Tab | undefined>' },
  { id: 'tabs', code: 'contentChildren(Tab)', area: 'content', many: true, locator: { cls: 'Tab' }, type: 'Signal<readonly Tab[]>' },
  { id: 'tabs-desc', code: 'contentChildren(Tab, { descendants: true })', area: 'content', many: true, locator: { cls: 'Tab' }, descendants: true, type: 'Signal<readonly Tab[]>' },
  { id: 'tabs-el', code: 'contentChildren(Tab, { read: ElementRef })', area: 'content', many: true, locator: { cls: 'Tab' }, read: 'ElementRef', type: 'Signal<readonly ElementRef[]>' },
];

type Verdict = { kind: 'hit'; order: number } | { kind: 'miss'; why: string } | null;

function locatorMatches(q: QueryDef, n: TreeNode) {
  if (n.deco) return false;
  return 'cls' in q.locator ? n.cls === q.locator.cls : n.ref === q.locator.ref;
}

/** Wert, den die Query für einen Treffer liefert */
function valueOf(q: QueryDef, n: TreeNode) {
  if (q.read) return q.read;
  if ('cls' in q.locator) return n.name ?? n.cls ?? n.tag;
  // String-Locator: Komponente → Instanz, sonst ElementRef (auch bei ng-container)
  return n.cls ? `${n.name} (Instanz)` : `ElementRef(<${n.tag}>)`;
}

function evaluate(q: QueryDef, show: boolean) {
  // contentChild: descendants standardmäßig true, contentChildren: false. View Queries: immer alle.
  const descendants = q.area === 'view' ? true : (q.descendants ?? !q.many);
  const verdicts = new Map<string, Verdict>();
  const hits: TreeNode[] = [];
  for (const n of NODES) {
    if (!locatorMatches(q, n)) continue;
    if (n.area !== q.area) {
      verdicts.set(n.id, { kind: 'miss', why: q.area === 'view' ? 'Content, nicht View' : 'View, nicht Content' });
      continue;
    }
    if (n.foreign) {
      verdicts.set(n.id, { kind: 'miss', why: 'fremdes Template' });
      continue;
    }
    if (n.inIf && !show) {
      verdicts.set(n.id, { kind: 'miss', why: '@if ist false' });
      continue;
    }
    if (!descendants && !n.direct) {
      verdicts.set(n.id, { kind: 'miss', why: 'kein direktes Kind' });
      continue;
    }
    hits.push(n);
  }
  const used = q.many ? hits : hits.slice(0, 1);
  used.forEach((n, i) => verdicts.set(n.id, { kind: 'hit', order: i + 1 }));
  if (!q.many && hits.length > 1) {
    hits.slice(1).forEach((n) => verdicts.set(n.id, { kind: 'miss', why: 'nur der erste zählt' }));
  }
  const error = !!q.required && used.length === 0;
  const value = q.many ? `[${used.map((n) => valueOf(q, n)).join(', ')}]` : used[0] ? valueOf(q, used[0]) : 'undefined';
  return { verdicts, used, error, value, descendants };
}

function explain(q: QueryDef, show: boolean, r: ReturnType<typeof evaluate>) {
  if (r.error) return 'Kein Treffer, aber required: Lesen wirft.';
  switch (q.id) {
    case 'search':
      return 'Das #search in Item zählt nicht.';
    case 'items':
      return 'Alle Treffer als Array, in Template-Reihenfolge.';
    case 'hint':
    case 'hint-req':
      return show ? 'Das @if ist true. Klick auf show().' : 'Das @if ist false: kein <p>.';
    case 'slot':
      return 'read liefert die Stelle für Views per Code.';
    case 'first-view':
      return '#first steht im Content. viewChild sieht es nie.';
    case 'first-content':
      return 'Name auf einer Komponente: liefert die Instanz.';
    case 'tab':
      return 'Einzahl sucht tief: Der erste Tab ist der im <div>.';
    case 'tabs':
      return 'Nur direkte Kinder: Intro fehlt.';
    case 'tabs-desc':
      return 'Jetzt mit Intro. Tab D nie.';
    case 'tabs-el':
      return 'Treffer per Tab, Wert per read.';
    default:
      return '';
  }
}

export function QueryFinderPlayground() {
  const [qid, setQid] = useState('tabs');
  const [show, setShow] = useState(true);
  const q = QUERIES.find((x) => x.id === qid)!;
  const r = evaluate(q, show);
  const ids = { view: useId(), content: useId() };

  const line = (n: TreeNode) => {
    const v = r.verdicts.get(n.id) ?? null;
    const hidden = n.inIf && !show;
    return (
      <li
        key={n.id}
        className="ngq-line"
        style={{ paddingLeft: `${8 + n.depth * 14}px` }}
        data-hit={v?.kind === 'hit' || undefined}
        data-miss={v?.kind === 'miss' || undefined}
        data-foreign={n.foreign || undefined}
        data-off={hidden || undefined}
      >
        {v?.kind === 'hit' && (
          <span className="ngq-badge" aria-hidden="true">
            {v.order}
          </span>
        )}
        <code>{n.code}</code>
        {v?.kind === 'hit' && <span className="ngq-sr"> (Treffer {v.order})</span>}
        {v?.kind === 'miss' && <span className="ngq-why">{v.why}</span>}
        {n.inIf && (
          <button type="button" className="ngq-mini-btn" aria-pressed={show} onClick={() => setShow(!show)}>
            show(): {String(show)}
          </button>
        )}
      </li>
    );
  };

  return (
    <Mini>
      <Playground
        title="Query-Finder"
        task={<p>Was findet die Query in der Klasse Tabs?</p>}
        onReset={() => {
          setQid('tabs');
          setShow(true);
        }}
        controls={
          <div className="ngq-ctl">
            <Select label="Query" value={qid} options={QUERIES.map((x) => ({ value: x.id, label: x.code }))} onChange={setQid} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngq-trees">
            <section className="ngq-tree" data-area="view" data-active={q.area === 'view' || undefined} aria-labelledby={ids.view}>
              <p id={ids.view} className="ngq-tree-head">
                View: Template von <code>Tabs</code>
              </p>
              <ul>{NODES.filter((n) => n.area === 'view').map(line)}</ul>
            </section>
            <section className="ngq-tree" data-area="content" data-active={q.area === 'content' || undefined} aria-labelledby={ids.content}>
              <p id={ids.content} className="ngq-tree-head">
                Content: Eltern-Template in <code>&lt;app-tabs&gt;</code>
              </p>
              <ul>{NODES.filter((n) => n.area === 'content').map(line)}</ul>
            </section>
          </div>
        }
        result={
          <div role="status" className="ngq-result">
            <p className="ngq-val">
              <code>{q.type}</code> → <code>{r.error ? 'Fehler NG0951' : r.value}</code>
            </p>
            <p>{explain(q, show, r)}</p>
          </div>
        }
        note={<>Modell nach angular.dev und Quelltext (v22).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Timing-Leiste                                                                            */
/* ------------------------------------------------------------------------------------------ */

type Target = 'always' | 'if';
type Cell = 'value' | 'undef' | 'open';

const PHASES = [
  { short: 'ctor', long: 'constructor' },
  { short: 'Init', long: 'ngOnInit' },
  { short: 'Content', long: 'ngAfterContentInit' },
  { short: 'View', long: 'ngAfterViewInit' },
  { short: 'Render', long: 'afterNextRender' },
  { short: 'später', long: 'später, nach Änderung von show()' },
] as const;

interface Row {
  key: string;
  code: string;
  cells: (t: Target, showLater: boolean) => Cell[];
}

const ROWS: Row[] = [
  {
    key: 'A',
    code: "@ViewChild('hint', { static: true })",
    // Laut Guide: static → schon in ngOnInit, aktualisiert sich nie. Ziel in @if: zur Erstellung nicht da → bleibt undefined.
    cells: (t) => (t === 'always' ? ['undef', 'value', 'value', 'value', 'value', 'value'] : ['undef', 'undef', 'undef', 'undef', 'undef', 'undef']),
  },
  {
    key: 'B',
    code: "@ViewChild('hint')",
    // static: false → gesetzt vor ngAfterViewInit, folgt danach @if.
    cells: (t, later) => ['undef', 'undef', 'undef', 'value', 'value', t === 'if' && !later ? 'undef' : 'value'],
  },
  {
    key: 'C',
    code: '@ContentChild(Tab)',
    // Content Queries: gesetzt vor ngAfterContentInit. Der Tab steht immer im Inhalt.
    cells: () => ['undef', 'undef', 'value', 'value', 'value', 'value'],
  },
  {
    key: 'D',
    code: "viewChild<ElementRef>('hint')",
    // Signal: vorher undefined, ngOnInit/ngAfterContentInit nicht zugesichert, folgt @if.
    cells: (t, later) => ['undef', 'open', 'open', 'value', 'value', t === 'if' && !later ? 'undef' : 'value'],
  },
];

const CELL_TEXT: Record<Cell, { sym: string; sr: string }> = {
  value: { sym: '✓', sr: 'Wert' },
  undef: { sym: '–', sr: 'undefined' },
  open: { sym: '?', sr: 'nicht zugesichert' },
};

function phaseText(phase: number, t: Target, later: boolean) {
  switch (phase) {
    case 0:
      return 'constructor: Alle Queries sind undefined. viewChild.required würde NG0951 werfen.';
    case 1:
      return t === 'always'
        ? 'ngOnInit: Nur static: true (A) hat den Wert. Für D sichert die Doku nichts zu.'
        : 'ngOnInit: Auch A ist undefined: Bei der Erstellung gibt es das <p> im @if noch nicht.';
    case 2:
      return 'ngAfterContentInit: Die Content Query C ist gesetzt.';
    case 3:
      return t === 'always'
        ? 'ngAfterViewInit: Jetzt haben alle View Queries ihren Wert.'
        : 'ngAfterViewInit: B und D haben den Wert. A bleibt undefined: static wird nie aktualisiert.';
    case 4:
      return 'afterNextRender: DOM fertig. Guter Ort für focus().';
    default:
      if (t === 'always') return 'Später: Das Ziel bleibt, nichts ändert sich.';
      return later
        ? 'Später: show() ist true. B und D zeigen auf das <p>.'
        : 'Später: show() ist false. B und D werden undefined, D meldet das selbst.';
  }
}

export function QueryTimingPlayground() {
  const [target, setTarget] = useState<Target>('always');
  const [phase, setPhase] = useState(0);
  const [later, setLater] = useState(true);
  const capId = useId();

  return (
    <Mini>
      <Playground
        title="Timing-Leiste"
        task={<p>Wann hat welche Query ihren Wert?</p>}
        onReset={() => {
          setTarget('always');
          setPhase(0);
          setLater(true);
        }}
        controls={
          <div className="ngq-ctl">
            <Segmented
              label="Ziel <p #hint>"
              value={target}
              options={[
                { value: 'always', label: 'immer da' },
                { value: 'if', label: 'in @if (show())' },
              ]}
              onChange={setTarget}
            />
            <div className="ngq-btns">
              <button type="button" className="btn btn-ghost ngq-btn" onClick={() => setPhase((p) => (p + 1) % PHASES.length)}>
                Nächste Phase
              </button>
              {target === 'if' && (
                <button type="button" className="btn btn-ghost ngq-btn" aria-pressed={later} onClick={() => setLater(!later)}>
                  show(): {String(later)}
                </button>
              )}
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngq-timing">
            <ol className="ngq-legend" aria-label="Zeilen">
              {ROWS.map((r) => (
                <li key={r.key}>
                  <strong>{r.key}</strong> <code>{r.code}</code>
                </li>
              ))}
            </ol>
            <table className="ngq-table" aria-labelledby={capId}>
              <caption id={capId} className="ngq-sr">
                Wert der Queries je Phase
              </caption>
              <thead>
                <tr>
                  <td />
                  {PHASES.map((p, i) => (
                    <th key={p.short} scope="col" data-now={i === phase || undefined} data-future={i > phase || undefined}>
                      <abbr title={p.long}>{p.short}</abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => {
                  const cells = r.cells(target, later);
                  return (
                    <tr key={r.key}>
                      <th scope="row">{r.key}</th>
                      {cells.map((c, i) => {
                        const future = i > phase;
                        return (
                          <td key={i} data-cell={future ? 'future' : c} data-now={i === phase || undefined}>
                            {future ? (
                              <span className="ngq-sr">noch nicht erreicht</span>
                            ) : (
                              <>
                                <span aria-hidden="true">{CELL_TEXT[c].sym}</span>
                                <span className="ngq-sr">{CELL_TEXT[c].sr}</span>
                              </>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="ngq-result">
<strong>{phase + 1}/6:</strong> {phaseText(phase, target, later)}
          </p>
        }
        note={<>Modell. ✓ Wert, – undefined, ? nicht zugesichert</>}
      />
    </Mini>
  );
}
