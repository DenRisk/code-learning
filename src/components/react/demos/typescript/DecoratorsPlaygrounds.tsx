'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-decorators.css';

/*
 * Drei kleine Modelle für typescript/decorators. Hier läuft kein Compiler und kein Decorator.
 * Alle Argumente, Meldungen und Ausgaben wurden geprüft: Code mit tsc 7.1.2 (strict, Standard-target
 * es2026, mit und ohne experimentalDecorators) übersetzt und in Node 24.16 ausgeführt, Meldungen
 * zusätzlich mit TypeScript 6.0.3 (gleiche Codes und Texte), Dezember 2026.
 * 1. Was bekommt der Decorator? (Art × modern/Legacy)
 * 2. Reihenfolge: auswerten von oben, anwenden von unten
 * 3. readonly (Compiler) oder @readonly (Laufzeit)
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was bekommt der Decorator?                                                                */
/* ------------------------------------------------------------------------------------------ */

type KindId = 'class' | 'method' | 'getter' | 'field' | 'accessor' | 'param';
type Mode = 'modern' | 'legacy';

const KIND_OPTIONS: { value: KindId; label: string }[] = [
  { value: 'class', label: 'Klasse' },
  { value: 'method', label: 'Methode' },
  { value: 'getter', label: 'Getter' },
  { value: 'field', label: 'Feld' },
  { value: 'accessor', label: 'accessor-Feld' },
  { value: 'param', label: 'Konstruktorparameter' },
];

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'modern', label: 'Modern' },
  { value: 'legacy', label: 'Legacy' },
];

/** Code mit markierter Zeile (Index `mark`) */
const KIND_CODE: Record<KindId, { lines: string[]; mark: number }> = {
  class: { lines: ['@deco', 'class CartLine { … }'], mark: 0 },
  method: { lines: ['class CartLine {', '  @deco add(n: number) { … }', '}'], mark: 1 },
  getter: { lines: ['class CartLine {', '  @deco get total() { … }', '}'], mark: 1 },
  field: { lines: ['class CartLine {', '  @deco quantity = 1;', '}'], mark: 1 },
  accessor: { lines: ['class CartLine {', "  @deco accessor note = '';", '}'], mark: 1 },
  param: { lines: ['class CartLine {', '  constructor(@deco n: number) {}', '}'], mark: 1 },
};

interface KindResult {
  ok: boolean;
  /** Aufruf durch die Laufzeit oder Compilermeldung */
  call: string;
  /** Was die Rückgabe bewirkt */
  ret: string;
}

const KIND_RESULT: Record<Mode, Record<KindId, KindResult>> = {
  modern: {
    class: { ok: true, call: 'deco(CartLine, context)', ret: "kind: 'class' · Rückgabe ersetzt die Klasse" },
    method: { ok: true, call: 'deco(add, context)', ret: "kind: 'method' · Rückgabe ersetzt die Methode" },
    getter: { ok: true, call: 'deco(get total, context)', ret: "kind: 'getter' · Rückgabe ersetzt den Getter" },
    field: { ok: true, call: 'deco(undefined, context)', ret: "kind: 'field' · Rückgabe formt den Startwert" },
    accessor: { ok: true, call: 'deco({ get, set }, context)', ret: "kind: 'accessor' · Rückgabe { get, set, init }" },
    param: { ok: false, call: 'TS1206: Decorators are not valid here.', ret: 'Parameter-Decorators gibt es nur in Legacy.' },
  },
  legacy: {
    class: { ok: true, call: 'deco(CartLine)', ret: 'Rückgabe ersetzt die Klasse' },
    method: { ok: true, call: "deco(CartLine.prototype, 'add', descriptor)", ret: 'descriptor: { value, writable, … } · Rückgabe: neuer Descriptor' },
    getter: { ok: true, call: "deco(CartLine.prototype, 'total', descriptor)", ret: 'descriptor: { get, set, … } · Rückgabe: neuer Descriptor' },
    field: { ok: true, call: "deco(CartLine.prototype, 'quantity')", ret: 'kein Descriptor · Rückgabe wird ignoriert' },
    accessor: { ok: true, call: "deco(CartLine.prototype, 'note', descriptor)", ret: 'descriptor: { get, set, … } · Rückgabe: neuer Descriptor' },
    param: { ok: true, call: 'deco(CartLine, undefined, 0)', ret: 'Klasse, kein Name, Position 0 · Rückgabe wird ignoriert' },
  },
};

export function DecoratorArtenPlayground() {
  const [kind, setKind] = useState<KindId>('method');
  const [mode, setMode] = useState<Mode>('modern');
  const code = KIND_CODE[kind];
  const res = KIND_RESULT[mode][kind];

  return (
    <div className="tsdec-mini">
      <Playground
        title="Was bekommt der Decorator?"
        task={<p>Art und Variante wählen.</p>}
        onReset={() => {
          setKind('method');
          setMode('modern');
        }}
        controls={
          <div className="tsdec-ctl">
            <Select label="@deco steht an" value={kind} options={KIND_OPTIONS} onChange={setKind} />
            <Segmented label="Variante" value={mode} options={MODE_OPTIONS} onChange={setMode} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsdec-code" aria-label="Code">
            <code>
              {code.lines.map((line, i) => (
                <span key={i}>
                  {i > 0 ? '\n' : null}
                  {i === code.mark ? <span className="tsdec-new">{line}</span> : line}
                </span>
              ))}
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsdec-res" data-state={res.ok ? 'ok' : 'bad'}>
              <strong>{res.ok ? 'Aufruf: ' : 'Compiler: '}</strong>
              <code>{res.call}</code>
            </p>
            <p className="tsdec-small">{res.ret}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, mit tsc 7.1 und Node geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Reihenfolge mehrerer Decorators                                                           */
/* ------------------------------------------------------------------------------------------ */

const ORDER_CODE = [
  'class CheckoutService {',
  "  @trace('A')",
  "  @trace('B')",
  '  placeOrder(): void {}',
  '}',
  "console.log('Klasse fertig');",
];

interface OrderStep {
  /** 1-basierte Zeile im Code */
  line: number;
  log: string;
  text: string;
}

const ORDER_STEPS: OrderStep[] = [
  { line: 2, log: 'werte aus: A', text: "Ausdrücke von oben nach unten: trace('A') läuft zuerst." },
  { line: 3, log: 'werte aus: B', text: "Dann trace('B'). Jetzt gibt es zwei Decorators." },
  { line: 3, log: 'wende an: B', text: 'Anwenden von unten: B bekommt die Originalmethode.' },
  { line: 2, log: 'wende an: A', text: 'A bekommt das Ergebnis von B und ist die äußere Hülle.' },
  { line: 6, log: 'Klasse fertig', text: 'Alles lief beim Definieren der Klasse, ohne Aufruf.' },
];

export function ReihenfolgePlayground() {
  const [i, setI] = useState(0);
  const step = ORDER_STEPS[i];
  const last = ORDER_STEPS.length - 1;
  const go = (d: number) => setI((cur) => Math.min(last, Math.max(0, cur + d)));

  return (
    <div className="tsdec-mini">
      <Playground
        title="Wer läuft wann?"
        task={<p>Schritt für Schritt durch die Ausgabe.</p>}
        onReset={() => setI(0)}
        controls={
          <div className="tsdec-stepper">
            <button type="button" className="btn btn-ghost tsdec-step" aria-disabled={i === 0} onClick={() => go(-1)}>
              ← Zurück
            </button>
            <span className="tsdec-pos">
              Schritt {i + 1} von {ORDER_STEPS.length}
            </span>
            <button type="button" className="btn btn-ghost tsdec-step" aria-disabled={i === last} onClick={() => go(1)}>
              Weiter →
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsdec-code" aria-label="Code" tabIndex={0}>
            <code>
              {ORDER_CODE.map((l, n) => (
                <span key={n} className="tsdec-line" data-current={n + 1 === step.line ? 'true' : undefined}>
                  {l}
                  {n + 1 === step.line && <span className="sr-only"> (aktuelle Zeile)</span>}
                  {n < ORDER_CODE.length - 1 ? '\n' : null}
                </span>
              ))}
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsdec-label">Konsole</p>
            <pre className="tsdec-log">
              <code>
                {ORDER_STEPS.slice(0, i + 1).map((s, n) => (
                  <span key={n} data-last={n === i ? 'true' : undefined}>
                    {n > 0 ? '\n' : null}
                    {s.log}
                  </span>
                ))}
              </code>
            </pre>
            <p className="tsdec-small">{step.text}</p>
          </div>
        }
        note={<>Modell: Ausgabe von tsc 7.1, in Node 24 ausgeführt.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. readonly oder @readonly                                                                   */
/* ------------------------------------------------------------------------------------------ */

type RoId = 'keyword' | 'decorator' | 'both';

const RO_OPTIONS: { value: RoId; label: string }[] = [
  { value: 'keyword', label: 'readonly' },
  { value: 'decorator', label: '@readonly' },
  { value: 'both', label: 'beides' },
];

const RO_FIELD: Record<RoId, string> = {
  keyword: "  readonly currency = 'EUR';",
  decorator: "  @readonly currency = 'EUR';",
  both: "  @readonly readonly currency = 'EUR';",
};

const TS2540 = "TS2540: Cannot assign to 'currency' because it is a read-only property.";
const TYPE_ERROR = "TypeError: Cannot assign to read only property 'currency' of object '#<Product>'";

const RO_RESULT: Record<RoId, { compileOk: boolean; compile: string; runtimeOk: boolean; runtime: string }> = {
  keyword: { compileOk: false, compile: TS2540, runtimeOk: true, runtime: "läuft trotzdem, cup.currency ist 'USD'" },
  decorator: { compileOk: true, compile: 'kein Fehler', runtimeOk: false, runtime: TYPE_ERROR },
  both: { compileOk: false, compile: TS2540, runtimeOk: false, runtime: TYPE_ERROR },
};

export function ReadonlyVergleichPlayground() {
  const [id, setId] = useState<RoId>('decorator');
  const r = RO_RESULT[id];

  return (
    <div className="tsdec-mini">
      <Playground
        title="readonly oder @readonly?"
        task={<p>Wer meldet die Zuweisung: Compiler oder Laufzeit?</p>}
        onReset={() => setId('decorator')}
        controls={
          <div className="tsdec-ctl">
            <Segmented label="Schreibschutz durch" value={id} options={RO_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsdec-code" aria-label="Code">
            <code>
              {'class Product {\n'}
              <span className="tsdec-new">{RO_FIELD[id]}</span>
              {'\n}\nconst cup = new Product();\n'}
              <span className="tsdec-new">{"cup.currency = 'USD';"}</span>
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsdec-res" data-state={r.compileOk ? 'warn' : 'bad'}>
              <strong>Compiler: </strong>
              <code>{r.compile}</code>
            </p>
            <p className="tsdec-res" data-state={r.runtimeOk ? 'warn' : 'bad'}>
              <strong>Laufzeit: </strong>
              <code>{r.runtime}</code>
            </p>
          </div>
        }
        note={<>Modell: mit tsc 7.1 übersetzt (JavaScript entsteht auch bei Fehlern) und in Node ausgeführt.</>}
      />
    </div>
  );
}
