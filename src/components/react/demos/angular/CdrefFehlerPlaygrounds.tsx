'use client';

import { useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-cdref-fehler.css';

/*
 * Zwei kleine Modelle für angular/cdref-fehler (Produktseite eines Shops).
 * Hier läuft kein Angular. Nachgebaut ist das Verhalten von Angular 22.3, zoneless
 * (geprüft Dezember 2026 im Quelltext, Branch main):
 * - ApplicationRef.tick(): erst synchronize(), danach im Dev-Modus view.checkNoChanges() für alle Views
 *   (application_ref.ts).
 * - Zweite Runde: detectChangesInView() prüft Eager-Views (CheckAlways), Dirty wird ignoriert
 *   (change_detection.ts). OnPush-Views ohne Signal-Änderung werden übersprungen.
 * - bindingUpdated(): Object.is gegen den gemerkten Wert. In der zweiten Runde wirft ein Unterschied
 *   NG0100 (bindings.ts, errors.ts).
 * - markForCheck(): markViewDirty() markiert View und Vorfahren und benachrichtigt den Scheduler.
 *   detectChanges(): prüft nur diese View und ihre Kinder, sofort (view_ref.ts).
 * - Signal im Template: Template-Consumer dirty, Vorfahren bekommen HasChildViewsToRefresh.
 * Vereinfacht: nur die Views und Bindings, die für die Kernaussage nötig sind.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Woher kommt NG0100?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'eager' | 'onpush' | 'computed';

const VARIANTS: { value: Variant; label: string }[] = [
  { value: 'eager', label: 'Eager' },
  { value: 'onpush', label: 'OnPush' },
  { value: 'computed', label: 'computed' },
];

const OLD = 'Produkte';
const NEW = 'Produkte (2)';

interface AStep {
  log: string;
  msg: string;
  /** Wert im Feld der Klasse */
  cls: string;
  /** Was im DOM steht (Überschrift) */
  dom: string;
  /** Gemerkter Wert aus Runde 1 */
  stored: string | null;
  /** Ergebnis der zweiten Runde */
  verdict?: 'same' | 'diff' | 'skipped' | 'none';
  active: 'dom' | 'cls' | 'check' | 'end';
}

function stepsFor(v: Variant, dev: boolean): AStep[] {
  const broken = v !== 'computed';
  const first = broken ? OLD : NEW;
  const s: AStep[] = [
    {
      log: `Lauf: {{ title }} → '${first}' gemerkt`,
      msg: broken
        ? `Die Seite wertet {{ title }} aus: '${OLD}'. Angular schreibt das ins DOM und merkt es sich.`
        : `title() rechnet aus den Produkten: '${NEW}'. Angular schreibt das ins DOM und merkt es sich.`,
      cls: first,
      dom: first,
      stored: first,
      active: 'dom',
    },
    {
      log: 'Lauf: ProductList geprüft',
      msg: 'Danach ist das Kind dran: Die Liste zeigt Kaffee und Tee. Eltern kommen immer vor den Kindern.',
      cls: first,
      dom: first,
      stored: first,
      active: 'dom',
    },
    {
      log: broken ? `ngAfterViewInit: title = '${NEW}'` : 'ngAfterViewInit: nichts zu tun',
      msg: broken
        ? `ngAfterViewInit setzt title auf '${NEW}'. Das Binding war schon dran: Die Daten fließen rückwärts.`
        : 'Kein Hook schreibt etwas nach. Der Titel war schon beim Rendern richtig.',
      cls: NEW,
      dom: first,
      stored: first,
      active: 'cls',
    },
  ];
  if (!dev) {
    s.push({ log: 'Produktion: keine zweite Runde', msg: 'In Produktion gibt es keine zweite Runde. Nichts wird verglichen, nichts gemeldet.', cls: NEW, dom: first, stored: first, verdict: 'none', active: 'check' });
  } else if (v === 'onpush') {
    s.push({ log: 'Runde 2: OnPush übersprungen', msg: 'Zweite Runde: Sie prüft nur Eager-Views. Die OnPush-Seite ist nicht markiert, also kein Vergleich.', cls: NEW, dom: OLD, stored: OLD, verdict: 'skipped', active: 'check' });
  } else if (broken) {
    s.push({ log: `Runde 2: '${NEW}' ≠ '${OLD}' → NG0100`, msg: `Zweite Runde: {{ title }} liefert jetzt '${NEW}', gemerkt ist '${OLD}'. NG0100. Ins DOM schreibt sie nichts.`, cls: NEW, dom: OLD, stored: OLD, verdict: 'diff', active: 'check' });
  } else {
    s.push({ log: 'Runde 2: gleicher Wert → ok', msg: 'Zweite Runde: gleicher Wert wie gemerkt. Kein Fehler.', cls: NEW, dom: NEW, stored: NEW, verdict: 'same', active: 'check' });
  }
  const last = s[s.length - 1];
  s.push({
    ...last,
    log: broken ? (last.verdict === 'diff' ? 'Ende: Fehler und alter Titel' : 'Ende: kein Fehler, alter Titel') : 'Ende: Titel stimmt',
    msg: broken
      ? last.verdict === 'diff'
        ? `Ergebnis: NG0100, und die Überschrift zeigt '${OLD}'. Der Fehler ist nur das Symptom.`
        : `Ergebnis: keine Meldung, aber die Überschrift zeigt '${OLD}'. Derselbe Bug, nur stumm.`
      : `Ergebnis: '${NEW}' von Anfang an, in jeder Variante. Der Wert entsteht dort, wo die Daten liegen.`,
    active: 'end',
  });
  return s;
}

const A_START = 'Geh den ersten Lauf der Seite Schritt für Schritt durch.';

function codeA(v: Variant): string {
  if (v === 'computed') return 'title = computed(() =>\n  `Produkte (${this.available().length})`);';
  return `changeDetection: ${v === 'eager' ? 'Eager' : 'OnPush'}\nngAfterViewInit() { this.title = …; }`;
}

function verdictText(st: AStep | null): string {
  if (!st?.verdict) return '–';
  if (st.verdict === 'skipped') return 'übersprungen';
  if (st.verdict === 'none') return 'gibt es nicht';
  if (st.verdict === 'same') return `'${NEW}' = gemerkt, ok`;
  return `'${NEW}' ≠ gemerkt → NG0100`;
}

export function Ng0100Playground() {
  const [variant, setVariant] = useState<Variant>('eager');
  const [dev, setDev] = useState(true);
  const [step, setStep] = useState(0);

  const steps = stepsFor(variant, dev);
  const cur = step > 0 ? steps[step - 1] : null;
  const done = step >= steps.length;

  const reset = (v: Variant, d: boolean) => {
    setVariant(v);
    setDev(d);
    setStep(0);
  };

  const stale = cur ? cur.dom !== cur.cls : false;
  const log = steps.slice(Math.max(0, step - 2), step);
  const label = step === 0 ? 'Lauf starten' : done ? 'Neu starten' : `Schritt ${step + 1} von ${steps.length}`;

  return (
    <div className="ngcr-mini">
      <Playground
        title="Woher kommt NG0100?"
        task={<p>Modell: vereinfacht nachgebaut, kein echtes Angular.</p>}
        onReset={() => reset('eager', true)}
        controls={
          <div className="ngcr-ctl">
            <Segmented label="Variante" value={variant} options={VARIANTS} onChange={(v) => reset(v, dev)} />
            <Toggle label="Dev-Modus" checked={dev} onChange={(d) => reset(variant, d)} />
            <div className="ngcr-ctl-row">
              <button type="button" className="btn btn-primary ngcr-btn" onClick={() => setStep(done ? 0 : step + 1)}>
                {label}
              </button>
              <button type="button" className="btn btn-ghost ngcr-btn" disabled={step === 0 || done} onClick={() => setStep(steps.length)}>
                Bis zum Ende
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcr-stack">
            <pre className="ngcr-code">
              <code>{codeA(variant)}</code>
            </pre>
            <table className="ngcr-tab">
              <caption className="sr-only">Überschrift im DOM und Wert von title: in der Klasse, gemerkt im Lauf, in der zweiten Runde</caption>
              <tbody>
                <tr data-active={cur?.active === 'dom' || undefined}>
                  <th scope="row">DOM</th>
                  <td>
                    {cur ? cur.dom : '–'}
                    {stale && <span className="ngcr-badge">veraltet</span>}
                  </td>
                </tr>
                <tr data-active={cur?.active === 'cls' || undefined}>
                  <th scope="row">Klasse</th>
                  <td>{cur ? `'${cur.cls}'` : '–'}</td>
                </tr>
                <tr>
                  <th scope="row">gemerkt</th>
                  <td>{cur?.stored ? `'${cur.stored}'` : '–'}</td>
                </tr>
                <tr data-verdict={cur?.verdict} data-active={cur?.active === 'check' || undefined}>
                  <th scope="row">Runde 2</th>
                  <td>{verdictText(cur)}</td>
                </tr>
              </tbody>
            </table>
            <ol className="ngcr-log" aria-label="Protokoll, letzte Schritte">
              {log.length === 0 && <li className="ngcr-log-empty">noch kein Lauf</li>}
              {log.map((e, i) => (
                <li key={`${step}-${i}`} data-kind={e.verdict === 'diff' ? 'bad' : undefined}>
                  {e.log}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngcr-result">
            {cur ? cur.msg : A_START}
          </p>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. markForCheck oder detectChanges?                                                         */
/* ------------------------------------------------------------------------------------------ */

type Id = 'A' | 'P' | 'L' | 'B' | 'S';
type Method = 'none' | 'mfc' | 'dc' | 'signal';

const NODES: { id: Id; name: string; depth: number }[] = [
  { id: 'A', name: 'App', depth: 0 },
  { id: 'P', name: 'ProductPage', depth: 1 },
  { id: 'L', name: 'ProductList', depth: 2 },
  { id: 'B', name: 'StockBadge', depth: 2 },
  { id: 'S', name: 'StockLight', depth: 3 },
];
const NAME: Record<Id, string> = { A: 'App', P: 'ProductPage', L: 'ProductList', B: 'StockBadge', S: 'StockLight' };

const METHODS: { value: Method; label: string }[] = [
  { value: 'none', label: 'nichts' },
  { value: 'mfc', label: 'markForCheck' },
  { value: 'dc', label: 'detectChanges' },
  { value: 'signal', label: 'Signal' },
];

const VALUES = [3, 8, 2, 12];
const level = (n: number) => (n < 5 ? 'knapp' : 'ok');

type Kind = 'checked' | 'traversed' | 'skipped';
interface BEv {
  id: Id;
  kind: Kind;
  text: string;
}
type Mark = 'marked' | 'sig' | 'traverse';

interface BRun {
  method: Method;
  value: number;
  marks: Partial<Record<Id, Mark>>;
  events: BEv[];
  step: number;
}

function codeB(m: Method): string {
  if (m === 'signal') return 'stockSvc.stock.set(read(e));';
  const call = m === 'mfc' ? '\nthis.cdr.markForCheck();' : m === 'dc' ? '\nthis.cdr.detectChanges();' : '';
  return `stockSvc.stock = read(e);${call}`;
}

function eventsFor(m: Method): { marks: BRun['marks']; events: BEv[]; intro: string } {
  if (m === 'none') return { marks: {}, events: [], intro: 'Nur ein Feld gesetzt. Niemand sagt Angular Bescheid: kein Lauf.' };
  if (m === 'dc')
    return {
      marks: {},
      intro: 'detectChanges() prüft sofort Badge und Kind. Kein Lauf, keine Vorfahren.',
      events: [
        { id: 'B', kind: 'checked', text: 'StockBadge: sofort geprüft.' },
        { id: 'S', kind: 'checked', text: 'StockLight: geprüft, [level] ist neu.' },
      ],
    };
  if (m === 'mfc')
    return {
      marks: { B: 'marked', P: 'marked', A: 'marked' },
      intro: 'markForCheck() prüft nichts. Es markiert Badge und alle Vorfahren und plant einen Lauf.',
      events: [
        { id: 'A', kind: 'checked', text: 'Lauf. App: geprüft, markiert.' },
        { id: 'P', kind: 'checked', text: 'ProductPage: geprüft, markiert. Hinweis neu.' },
        { id: 'L', kind: 'skipped', text: 'ProductList: übersprungen, nicht markiert.' },
        { id: 'B', kind: 'checked', text: 'StockBadge: geprüft, markiert.' },
        { id: 'S', kind: 'checked', text: 'StockLight: geprüft, [level] ist neu.' },
      ],
    };
  return {
    marks: { P: 'sig', B: 'sig', A: 'traverse' },
    intro: 'set() betrifft jede View, die stock() liest: Seite und Badge. App merkt sich nur den Weg. Ein Lauf ist geplant.',
    events: [
      { id: 'A', kind: 'traversed', text: 'Lauf. App: nur durchlaufen, liest das Signal nicht.' },
      { id: 'P', kind: 'checked', text: 'ProductPage: geprüft, liest stock().' },
      { id: 'L', kind: 'skipped', text: 'ProductList: übersprungen, nicht betroffen.' },
      { id: 'B', kind: 'checked', text: 'StockBadge: geprüft, liest stock().' },
      { id: 'S', kind: 'checked', text: 'StockLight: geprüft, [level] ist neu.' },
    ],
  };
}

const MARK_TEXT: Record<Mark, string> = { marked: 'markiert', sig: 'Signal neu', traverse: 'Weg merken' };
const STATUS_TEXT: Record<Kind, string> = { checked: '✓ geprüft', traversed: '↓ durchlaufen', skipped: '– übersprungen' };
const B_START = 'Wähle, was der Callback nach dem Setzen tut, und lass eine Nachricht kommen.';

interface LogItem {
  n: number;
  text: string;
  when: 'sync' | 'run' | 'none';
}

export function MarkOderDetectPlayground() {
  const [method, setMethod] = useState<Method>('mfc');
  const [stock, setStock] = useState(12); // Wert im Service
  const [dom, setDom] = useState<{ P: number; B: number; S: string }>({ P: 12, B: 12, S: 'ok' });
  const [vi, setVi] = useState(0);
  const [run, setRun] = useState<BRun | null>(null);
  const [log, setLog] = useState<LogItem[]>([]);
  const [msg, setMsg] = useState(B_START);
  const seq = useRef(0);

  const addLog = (items: Omit<LogItem, 'n'>[]) => {
    const withN = items.map((i) => ({ ...i, n: ++seq.current }));
    setLog((l) => [...l, ...withN].slice(-2));
  };

  const applyEvent = (ev: BEv, value: number, d: typeof dom) => {
    if (ev.kind !== 'checked') return d;
    if (ev.id === 'P') return { ...d, P: value };
    if (ev.id === 'B') return { ...d, B: value };
    if (ev.id === 'S') return { ...d, S: level(value) };
    return d;
  };

  const message = () => {
    const value = VALUES[vi % VALUES.length];
    setVi(vi + 1);
    setStock(value);
    const { marks, events, intro } = eventsFor(method);
    if (method === 'none') {
      setRun(null);
      addLog([{ text: `${value}: Feld gesetzt, kein Lauf`, when: 'none' }]);
      setMsg(`${intro} Im Service steht ${value}, im DOM ${dom.B}.`);
      return;
    }
    if (method === 'dc') {
      let d = dom;
      events.forEach((e) => (d = applyEvent(e, value, d)));
      setDom(d);
      setRun({ method, value, marks, events, step: events.length });
      addLog([
        { text: `${value} → detectChanges()`, when: 'sync' },
        { text: 'Badge + Light geprüft', when: 'sync' },
      ]);
      setMsg(`${intro} Der Hinweis der Seite zeigt weiter ${dom.P}.`);
      return;
    }
    setRun({ method, value, marks, events, step: 0 });
    addLog([{ text: `${value} → ${method === 'mfc' ? 'markForCheck()' : 'set()'}, nur markiert`, when: 'sync' }]);
    setMsg(`${intro} Im DOM steht noch überall ${dom.B}.`);
  };

  const next = () => {
    if (!run) return;
    const ev = run.events[run.step];
    if (!ev) return;
    setDom((d) => applyEvent(ev, run.value, d));
    const stepN = run.step + 1;
    setRun({ ...run, step: stepN });
    addLog([{ text: `${NAME[ev.id]} ${STATUS_TEXT[ev.kind].slice(2)}`, when: 'run' }]);
    setMsg(stepN === run.events.length ? `Fertig: Alles zeigt ${run.value}. Geprüft wurde erst im Lauf nach dem Callback.` : ev.text);
  };

  const inRun = !!run && run.method !== 'dc' && run.step < run.events.length;
  const status: Partial<Record<Id, Kind>> = {};
  run?.events.slice(0, run.step).forEach((e) => (status[e.id] = e.kind));
  const current = run && run.step > 0 ? run.events[run.step - 1].id : null;

  const domText = (id: Id): string | null => {
    if (id === 'P') return `Hinweis: ${dom.P}`;
    if (id === 'B') return `Lager: ${dom.B}`;
    if (id === 'S') return `Ampel: ${dom.S}`;
    return null;
  };
  const isStale = (id: Id) => (id === 'P' ? dom.P !== stock : id === 'B' ? dom.B !== stock : id === 'S' ? dom.S !== level(stock) : false);

  return (
    <div className="ngcr-mini">
      <Playground
        title="Markieren oder sofort prüfen?"
        task={<p>Modell: vereinfacht nachgebaut, kein echtes Angular. Alles ist OnPush.</p>}
        onReset={() => {
          setMethod('mfc');
          setStock(12);
          setDom({ P: 12, B: 12, S: 'ok' });
          setVi(0);
          setRun(null);
          setLog([]);
          setMsg(B_START);
        }}
        controls={
          <div className="ngcr-ctl">
            <Segmented
              label="Im Callback danach"
              value={method}
              options={METHODS}
              onChange={(m) => {
                setMethod(m);
                setRun(null);
                setMsg(`Jetzt: ${METHODS.find((x) => x.value === m)!.label}. Lass eine Nachricht kommen.`);
              }}
            />
            <div className="ngcr-ctl-row">
              <button type="button" className="btn btn-primary ngcr-btn" disabled={inRun} onClick={message}>
                Nachricht kommt
              </button>
              <button type="button" className="btn btn-ghost ngcr-btn" disabled={!inRun} onClick={next}>
                {inRun ? `Lauf ${run!.step + 1}/${run!.events.length}` : 'Lauf'}
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcr-stack">
            <pre className="ngcr-code">
              <code>{codeB(method)}</code>
            </pre>
            <ul className="ngcr-tree" aria-label="Komponentenbaum mit Markierung, Ergebnis und DOM">
              {NODES.map((n) => {
                const st = status[n.id];
                const mark = run?.marks[n.id];
                const t = domText(n.id);
                const stale = isStale(n.id);
                return (
                  <li key={n.id} className="ngcr-node" data-depth={n.depth} data-status={st ?? 'idle'} data-current={current === n.id || undefined}>
                    <span className="ngcr-node-name">{n.name}</span>
                    {st && <span className="ngcr-node-status">{STATUS_TEXT[st]}</span>}
                    {mark && !st && (
                      <span className="ngcr-mark" data-m={mark}>
                        {MARK_TEXT[mark]}
                      </span>
                    )}
                    {t && (
                      <span className="ngcr-dom" data-stale={stale || undefined}>
                        {t}
                        {stale && ' alt'}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <ol className="ngcr-log" aria-label="Protokoll, letzte Einträge">
              {log.length === 0 && <li className="ngcr-log-empty">noch keine Nachricht</li>}
              {log.map((e) => (
                <li key={e.n} data-when={e.when}>
                  <span className="ngcr-when">{e.when === 'sync' ? 'Callback:' : e.when === 'run' ? 'Lauf:' : '–'}</span> {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngcr-result">
            {msg}
          </p>
        }
      />
    </div>
  );
}
