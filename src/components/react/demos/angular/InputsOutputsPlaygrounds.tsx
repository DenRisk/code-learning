'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-inputs-outputs.css';

/*
 * Drei kleine Modelle für angular/inputs-outputs. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026, Angular 22.3).
 * 1. Datenfluss: input + output, model() und „Objekt mutieren“. OnPush prüft Inputs mit Object.is
 *    (angular.dev, „Skipping component subtrees“). model() feuert xChange nur bei set()/update() im Kind.
 * 2. Transform-Tester: booleanAttribute und numberAttribute, wörtlich aus packages/core/src/util/coercion.ts.
 *    Der Startwert läuft nicht durch die Transform (createInputSignal setzt node.value = initialValue).
 * 3. Output-Name: Heißt ein Output wie ein DOM-Event, registriert Angular einen DOM-Listener am Host
 *    UND abonniert den Output (render3/instructions/listener.ts). Hier mit echten DOM-Listenern.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngio-mini">{children}</div>;
}

function Code({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="ngio-code-wrap">
      {label && <span className="ngio-code-label">{label}</span>}
      <pre className="ngio-code">{children}</pre>
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Datenfluss                                                                               */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'io' | 'model' | 'mutate';
type Arrow = 'down' | 'up';

const PRICE = 5;
const START_QTY = 2;

interface Flow {
  /** Was in den Daten steht (Signal bzw. Objekt) */
  data: number;
  /** Was das Eltern-Template gerade zeigt */
  parentShown: number;
  /** Was das Kind-Template gerade zeigt */
  childShown: number;
  /** Zuletzt berechneter Wert von total() */
  total: number;
  log: string[];
  arrows: Arrow[];
  /** Zählt Aktionen, damit die Pfeil-Animation neu startet */
  tick: number;
}

const startFlow = (): Flow => ({
  data: START_QTY,
  parentShown: START_QTY,
  childShown: START_QTY,
  total: START_QTY * PRICE,
  log: [],
  arrows: [],
  tick: 0,
});

const CODE: Record<Variant, { child: string; parent: string; down: string; up: string }> = {
  io: {
    child: `(click)="qtyChange.emit(qty() + 1)"`,
    parent: `[qty]="qty()" (qtyChange)="qty.set($event)"`,
    down: '[qty]',
    up: '(qtyChange)',
  },
  model: {
    child: `(click)="qty.update(v => v + 1)"`,
    parent: `[(qty)]="qty"`,
    down: '[(qty)]',
    up: 'qtyChange (automatisch)',
  },
  mutate: {
    child: `(click)="item().qty++"  // falsch`,
    parent: `[item]="item()"  // item = signal({ qty: 2 })`,
    down: '[item] (gleiche Referenz)',
    up: 'kein Output',
  },
};

const VARIANTS: { value: Variant; label: string }[] = [
  { value: 'io', label: 'input + output' },
  { value: 'model', label: 'model()' },
  { value: 'mutate', label: 'Objekt mutieren (falsch)' },
];

function step(f: Flow, variant: Variant, who: 'parent' | 'child'): Flow {
  const next = f.data + 1;
  const tick = f.tick + 1;
  const ok = { data: next, parentShown: next, childShown: next, total: next * PRICE, tick };
  if (variant === 'io') {
    return who === 'parent'
      ? {
          ...ok,
          arrows: ['down'],
          log: [`Eltern: qty.set(${next})`, `[qty] → Input-Signal qty() ist ${next}`, 'Kind wird geprüft, total() rechnet neu'],
        }
      : {
          ...ok,
          arrows: ['up', 'down'],
          log: [`Kind: qtyChange.emit(${next}), Input bleibt ${f.data}`, 'Eltern-Handler: qty.set($event)', `[qty] bringt ${next} zurück ins Kind`],
        };
  }
  if (variant === 'model') {
    return who === 'parent'
      ? {
          ...ok,
          arrows: ['down'],
          log: [`Eltern: qty.set(${next}) → Model ist ${next}`, 'Kein qtyChange (nur bei set() im Kind)'],
        }
      : {
          ...ok,
          arrows: ['up'],
          log: [`Kind: qty.update(…), zeigt sofort ${next}`, `model() feuert qtyChange(${next}) automatisch`, `[(qty)] schreibt ${next} ins Eltern-Signal`],
        };
  }
  // Mutation: Das Objekt ändert sich, die Referenz bleibt. Kein Signal meldet etwas.
  if (who === 'parent') {
    return {
      ...f,
      data: next,
      parentShown: next,
      tick,
      arrows: [],
      log: ['Eltern: item().qty++, gleiche Referenz', 'Signal meldet nichts → total() rechnet nicht neu', `Kind: Object.is gleich → zeigt ${f.childShown}`],
    };
  }
  return {
    ...f,
    data: next,
    parentShown: next,
    childShown: next,
    tick,
    arrows: [],
    log: ['Kind: item().qty++ ändert fremde Daten', `Event im Kind: Kind und Eltern zeigen ${next}`, `Signal meldet nichts → total() bleibt ${f.total}`],
  };
}

export function DatenflussPlayground() {
  const [variant, setVariant] = useState<Variant>('io');
  const [flow, setFlow] = useState<Flow>(startFlow);
  const code = CODE[variant];

  const restart = (v: Variant) => {
    setVariant(v);
    setFlow(startFlow());
  };

  const totalStale = flow.total !== flow.data * PRICE;
  const childStale = flow.childShown !== flow.data;
  const consistent = !totalStale && !childStale;

  const summary =
    flow.tick === 0
      ? 'Das Kind ist OnPush. Klick einen Button.'
      : consistent
        ? `Alles stimmt: Eltern, Kind und total() passen zu qty ${flow.data}.`
        : `Veraltet: ${[childStale ? `Kind zeigt ${flow.childShown}` : '', totalStale ? `total() zeigt ${flow.total} statt ${flow.data * PRICE}` : '']
            .filter(Boolean)
            .join(', ')}. Die Daten sind bei qty ${flow.data}.`;

  return (
    <Mini>
      <Playground
        title="Datenfluss"
        task={<p>Variante wählen, dann beide Buttons klicken.</p>}
        onReset={() => restart('io')}
        controls={
          <Select label="Variante" value={variant} options={VARIANTS} onChange={restart} />
        }
        preview={
          <div className="ngio-flow" data-variant={variant}>
            <div className="ngio-box ngio-box--parent">
              <div className="ngio-box-head">
                <strong>Eltern</strong>
                <span className="ngio-vals">
                  <span>
                    qty <b>{flow.parentShown}</b>
                  </span>
                  <span>
                    total() <b>{flow.total}</b>
                    {totalStale && <em className="ngio-stale">veraltet</em>}
                  </span>
                </span>
                <button type="button" className="btn btn-ghost ngio-btn" onClick={() => setFlow((f) => step(f, variant, 'parent'))}>
                  Eltern: +1
                </button>
              </div>
              <Code>{code.parent}</Code>
            </div>

            <div className="ngio-arrows" aria-hidden="true" key={flow.tick}>
              <span className="ngio-arrow" data-dir="down" data-on={String(flow.arrows.includes('down'))}>
                ↓ {code.down}
              </span>
              <span className="ngio-arrow" data-dir="up" data-on={String(flow.arrows.includes('up'))}>
                ↑ {code.up}
              </span>
            </div>

            <div className="ngio-box ngio-box--child">
              <div className="ngio-box-head">
                <strong>Kind</strong>
                <span className="ngio-vals">
                  <span>
                    zeigt <b>{flow.childShown}</b>
                    {childStale && <em className="ngio-stale">veraltet</em>}
                  </span>
                </span>
                <button type="button" className="btn btn-ghost ngio-btn" onClick={() => setFlow((f) => step(f, variant, 'child'))}>
                  Kind: +1
                </button>
              </div>
              <Code>{code.child}</Code>
            </div>

          </div>
        }
        result={
          <>
            <p aria-live="polite" className={flow.tick === 0 ? undefined : 'ngio-sr'}>
              {summary}
            </p>
            {flow.log.length > 0 && (
              <ol className="ngio-log" aria-label="Was Angular der Reihe nach tut">
                {flow.log.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ol>
            )}
          </>
        }
        note="Modell. OnPush vergleicht Inputs mit Object.is."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Transform-Tester                                                                         */
/* ------------------------------------------------------------------------------------------ */

// Wörtlich aus Angular (packages/core/src/util/coercion.ts), Stand Angular 22.3
function booleanAttribute(value: unknown): boolean {
  return typeof value === 'boolean' ? value : value != null && value !== 'false';
}
function numberAttribute(value: unknown, fallbackValue = NaN): number {
  const isNumberValue = !isNaN(parseFloat(value as string)) && !isNaN(Number(value));
  return isNumberValue ? Number(value) : fallbackValue;
}

type InputKind = 'bool' | 'num';
const ABSENT = Symbol('absent');

interface Form {
  value: string;
  label: string;
  /** Was Angular an den Input übergibt */
  raw: unknown;
}

const BOOL_FORMS: Form[] = [
  { value: 'flag', label: '<app-toggle disabled />', raw: '' },
  { value: 'empty', label: '<app-toggle disabled="" />', raw: '' },
  { value: 'false', label: '<app-toggle disabled="false" />', raw: 'false' },
  { value: 'word', label: '<app-toggle disabled="nein" />', raw: 'nein' },
  { value: 'bindFalse', label: '<app-toggle [disabled]="false" />', raw: false },
  { value: 'bindNull', label: '<app-toggle [disabled]="null" />', raw: null },
  { value: 'absent', label: '<app-toggle />', raw: ABSENT },
];

const NUM_FORMS: Form[] = [
  { value: 'three', label: '<app-rating size="3" />', raw: '3' },
  { value: 'empty', label: '<app-rating size="" />', raw: '' },
  { value: 'px', label: '<app-rating size="12px" />', raw: '12px' },
  { value: 'space', label: '<app-rating size=" 4 " />', raw: ' 4 ' },
  { value: 'bind', label: '<app-rating [size]="7" />', raw: 7 },
  { value: 'bindNull', label: '<app-rating [size]="null" />', raw: null },
  { value: 'absent', label: '<app-rating />', raw: ABSENT },
];

const DEFAULTS: Record<InputKind, boolean | number> = { bool: false, num: 1 };

const show = (v: unknown) =>
  typeof v === 'string' ? `'${v}' (string)` : v === null ? 'null' : typeof v === 'number' && Number.isNaN(v) ? 'NaN' : `${String(v)} (${typeof v})`;

export function TransformTesterPlayground() {
  const [kind, setKind] = useState<InputKind>('bool');
  const [formId, setFormId] = useState('flag');
  const [withTransform, setWithTransform] = useState(true);

  const forms = kind === 'bool' ? BOOL_FORMS : NUM_FORMS;
  const form = forms.find((f) => f.value === formId) ?? forms[0];
  const name = kind === 'bool' ? 'disabled' : 'size';
  const fn = kind === 'bool' ? 'booleanAttribute' : 'numberAttribute';
  const def = DEFAULTS[kind];

  const absent = form.raw === ABSENT;
  const expectedType = kind === 'bool' ? 'boolean' : 'number';
  const typeError = !withTransform && !absent && typeof form.raw !== expectedType;

  let value: unknown;
  if (absent) value = def;
  else if (withTransform) value = kind === 'bool' ? booleanAttribute(form.raw) : numberAttribute(form.raw);
  else value = typeError ? undefined : form.raw;

  const decl = withTransform
    ? `readonly ${name} = input(${String(def)}, {\n  transform: ${fn},\n});`
    : `readonly ${name} = input(${String(def)});`;

  const isNaNValue = typeof value === 'number' && Number.isNaN(value);

  const result = typeError
    ? `Typfehler im Build (strictTemplates): ${typeof form.raw === 'string' ? 'string' : 'null'} passt nicht zu ${expectedType}.`
    : absent
      ? `Kein Binding: Startwert ${String(def)}, die Transform läuft nicht.`
      : withTransform
        ? kind === 'bool'
          ? form.raw === 'false'
            ? 'Nur der String "false" wird zu false.'
            : form.raw === 'nein'
              ? 'Überraschung: "nein" ist nicht "false", also true.'
              : form.raw === null
                ? 'null wird zu false.'
                : typeof form.raw === 'boolean'
                  ? 'Ein echtes boolean geht unverändert durch.'
                  : 'Attribut ohne Wert = leerer String → true.'
          : isNaNValue
            ? 'Keine gültige Zahl → NaN (oder der Ersatzwert).'
            : typeof form.raw === 'number'
              ? 'Eine echte Zahl geht unverändert durch.'
              : 'Der String wird zur Zahl.'
        : 'Ohne Transform kommt der Wert unverändert an.';

  return (
    <Mini>
      <Playground
        title="Transform-Tester"
        task={<p>Schreibweise wählen, Transform umschalten.</p>}
        onReset={() => {
          setKind('bool');
          setFormId('flag');
          setWithTransform(true);
        }}
        controls={
          <>
            <Segmented
              label="Input"
              value={kind}
              options={[
                { value: 'bool', label: 'disabled' },
                { value: 'num', label: 'size' },
              ]}
              onChange={(k) => {
                setKind(k);
                setFormId(k === 'bool' ? 'flag' : 'three');
              }}
            />
            <div className="ngio-row">
              <Select label="Im Template" value={form.value} options={forms} onChange={setFormId} />
              <Toggle label="mit Transform" checked={withTransform} onChange={setWithTransform} />
            </div>
          </>
        }
        preview={
          <div className="ngio-tt">
            <Code label="Kind">{decl}</Code>
            <div className="ngio-tt-out" data-state={typeError ? 'error' : isNaNValue ? 'warn' : 'ok'}>
              {typeError ? (
                <span>✕ Build bricht ab</span>
              ) : kind === 'bool' ? (
                <span className="ngio-fake-btn" data-disabled={String(value === true)}>
                  {value === true ? 'Schalter gesperrt' : 'Schalter bedienbar'}
                </span>
              ) : isNaNValue ? (
                <span>⚠ NaN Sterne</span>
              ) : (
                <span aria-hidden="true" className="ngio-stars">
                  {'★'.repeat(Math.max(0, Math.min(10, Number(value))))}
                </span>
              )}
            </div>
          </div>
        }
        computed={[
          { label: 'Angular übergibt', value: absent ? 'nichts' : show(form.raw) },
          { label: `${name}()`, value: typeError ? 'Typfehler' : show(value) },
        ]}
        result={<p aria-live="polite">{result}</p>}
        note="Transforms laufen echt (Quelltext Angular 22.3)."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Output heißt wie ein DOM-Event                                                           */
/* ------------------------------------------------------------------------------------------ */

type OutName = 'click' | 'selected';

export function OutputNamePlayground() {
  const [name, setName] = useState<OutName>('click');
  const [log, setLog] = useState<string[]>([]);
  const [clicks, setClicks] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Echte DOM-Listener in der Reihenfolge, in der auch Angular sie auslöst:
  // erst der Listener am inneren Button (emit), dann das gebubbelte Event am Host.
  useEffect(() => {
    const host = hostRef.current;
    const btn = btnRef.current;
    if (!host || !btn) return;
    const handler = (evt: string) => setLog((l) => [...l, `onPick($event) mit $event = ${evt}`]);
    const onInner = () => {
      setClicks((c) => c + 1);
      // Kind: this.<name>.emit('p-42') → Angular ruft den abonnierten Eltern-Handler synchron auf
      handler(`'p-42' (Output ${name})`);
    };
    // Heißt der Output wie ein DOM-Event, hört Angular am Host zusätzlich auf das DOM-Event
    const onHost = (e: Event) => handler(`${e.constructor.name} (DOM-Event, gebubbelt)`);
    btn.addEventListener('click', onInner);
    if (name === 'click') host.addEventListener('click', onHost);
    return () => {
      btn.removeEventListener('click', onInner);
      host.removeEventListener('click', onHost);
    };
  }, [name]);

  const restart = (n: OutName) => {
    setName(n);
    setLog([]);
    setClicks(0);
  };

  const calls = log.length;

  return (
    <Mini>
      <Playground
        title="Output heißt click?"
        task={<p>Klick „Produkt wählen“ und zähl die Aufrufe.</p>}
        onReset={() => restart('click')}
        controls={
          <Segmented
            label="Name des Outputs"
            value={name}
            options={[
              { value: 'click', label: 'click' },
              { value: 'selected', label: 'selected' },
            ]}
            onChange={restart}
          />
        }
        preview={
          <div className="ngio-on">
            <Code label="Eltern-Template">{`<app-product (${name})="onPick($event)" />`}</Code>
            <div ref={hostRef} className="ngio-host">
              <span className="ngio-host-label">&lt;app-product&gt; (Host)</span>
              <button ref={btnRef} type="button" className="btn btn-primary ngio-btn">
                Produkt wählen
              </button>
            </div>
            {log.length > 0 && (
              <ol className="ngio-log">
                {log.slice(-2).map((l, i) => (
                  <li key={`${log.length}-${i}`}>{l}</li>
                ))}
              </ol>
            )}
          </div>
        }
        computed={[
          { label: 'Klicks', value: String(clicks) },
          { label: 'Aufrufe von onPick()', value: String(calls) },
        ]}
        result={
          <p aria-live="polite">
            {clicks === 0
              ? 'Noch kein Klick.'
              : name === 'click'
                ? `${calls} Aufrufe bei ${clicks} Klick${clicks === 1 ? '' : 's'}: einmal mit der ID, einmal mit dem Klick-Event des Browsers. Outputs bubbeln nicht, das DOM-Event schon.`
                : `${calls} Aufruf${calls === 1 ? '' : 'e'} bei ${clicks} Klick${clicks === 1 ? '' : 's'}: Nur der Output kommt an, mit der ID.`}
          </p>
        }
        note="Modell mit echten DOM-Listenern."
      />
    </Mini>
  );
}
