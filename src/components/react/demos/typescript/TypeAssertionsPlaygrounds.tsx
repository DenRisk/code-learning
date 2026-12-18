'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-type-assertions.css';

/*
 * Drei kleine Demos für typescript/type-assertions (Shop: Menge im Warenkorb, Kunden, Produkte).
 * Hier läuft kein Compiler. Alle angezeigten Ergebnisse sind vorher mit dem echten Compiler erzeugt
 * (TypeScript 6.0.3 über Twoslash und tsc 7.1.2, strict, Dezember 2026). Laufzeitwerte von Number,
 * parseInt und + sind mit Node auf denselben Eingaben ausgeführt.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Lässt TypeScript diese Assertion zu?                                                     */
/* ------------------------------------------------------------------------------------------ */

type OverlapCase = 'dom' | 'widen' | 'narrow' | 'typo' | 'partial' | 'unknown' | 'product' | 'number';
type Style = 'single' | 'double';

interface OverlapInfo {
  label: string;
  /** Typ der Quelle als Kommentar */
  decl: string;
  expr: string;
  target: string;
  /** Ist der Zieltyp ein Spezialfall der Quelle? */
  narrower: boolean;
  /** Ist die Quelle ein Spezialfall des Zieltyps? */
  wider: boolean;
  why: string;
}

/** Geprüft mit Twoslash (6.0.3) und tsc 7.1.2: nur product und number melden TS2352 */
const OVERLAP: Record<OverlapCase, OverlapInfo> = {
  dom: {
    label: 'el as HTMLInputElement',
    decl: '// el: Element | null',
    expr: 'el',
    target: 'HTMLInputElement',
    narrower: true,
    wider: false,
    why: 'Ein HTMLInputElement ist ein Spezialfall von Element. Das null verschwindet dabei mit.',
  },
  widen: {
    label: 'status as string',
    decl: '// status: OrderStatus',
    expr: 'status',
    target: 'string',
    narrower: false,
    wider: true,
    why: 'Jeder Status ist ein String. In diese Richtung ist as harmlos, aber meist überflüssig.',
  },
  narrow: {
    label: 'raw as OrderStatus',
    decl: '// raw: string',
    expr: 'raw',
    target: 'OrderStatus',
    narrower: true,
    wider: false,
    why: 'OrderStatus ist ein Spezialfall von string. Ob raw wirklich ein Status ist, prüft niemand.',
  },
  typo: {
    label: "'opne' as OrderStatus",
    decl: '// ein Tippfehler im Literal',
    expr: "'opne'",
    target: 'OrderStatus',
    narrower: true,
    wider: false,
    why: "Für den Vergleich wird 'opne' zu string. Und OrderStatus ist ein Spezialfall von string.",
  },
  partial: {
    label: '{ id: 7 } as User',
    decl: '// es fehlen fullName, email, role',
    expr: '{ id: 7 }',
    target: 'User',
    narrower: true,
    wider: false,
    why: 'Ein User hat auch eine id, ist also ein Spezialfall von { id: number }. Fehlende Felder fallen nicht auf.',
  },
  unknown: {
    label: 'data as Product',
    decl: '// data: unknown',
    expr: 'data',
    target: 'Product',
    narrower: true,
    wider: false,
    why: 'Aus unknown darfst du alles machen. Genau deshalb ist as hier gefährlich.',
  },
  product: {
    label: 'product as User',
    decl: '// product: Product',
    expr: 'product',
    target: 'User',
    narrower: false,
    wider: false,
    why: 'Product fehlen fullName, email und role. User fehlen name und price. Keine Richtung passt.',
  },
  number: {
    label: 'value as number',
    decl: '// value: string',
    expr: 'value',
    target: 'number',
    narrower: false,
    wider: false,
    why: 'string und number haben keinen gemeinsamen Wert. Das wäre eine Umwandlung, keine Assertion.',
  },
};

const OVERLAP_OPTIONS = (Object.keys(OVERLAP) as OverlapCase[]).map((id) => ({ value: id, label: OVERLAP[id].label }));

const STYLE_OPTIONS: { value: Style; label: string }[] = [
  { value: 'single', label: 'as T' },
  { value: 'double', label: 'as unknown as T' },
];

export function UeberschneidungPlayground() {
  const [id, setId] = useState<OverlapCase>('product');
  const [style, setStyle] = useState<Style>('single');
  const c = OVERLAP[id];
  const double = style === 'double';
  const allowedSingle = c.narrower || c.wider;
  const compiles = double || allowedSingle;

  const code = `${c.decl}\nconst x = ${c.expr} as ${double ? 'unknown as ' : ''}${c.target};`;
  const verdict = compiles ? `Kompiliert, x: ${c.target}` : 'Fehler TS2352';
  const why = double
    ? allowedSingle
      ? 'Kompiliert, ging aber auch ohne unknown. Der Umweg ist hier überflüssig.'
      : 'Kompiliert jetzt: erst alles zu unknown, dann unknown zu allem. Geprüft wird gar nichts mehr.'
    : c.why;

  return (
    <div className="tta-mini">
      <Playground
        title="Lässt TypeScript diese Assertion zu?"
        task={<p>Wähle eine Assertion. Passt eine der beiden Richtungen?</p>}
        onReset={() => {
          setId('product');
          setStyle('single');
        }}
        controls={
          <>
            <Select label="Assertion" value={id} options={OVERLAP_OPTIONS} onChange={setId} />
            <Segmented label="Schreibweise" value={style} options={STYLE_OPTIONS} onChange={setStyle} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tta-stack">
            <pre className="tta-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <ul className="tta-checks" aria-label="Die zwei Richtungen">
              <li data-ok={double ? 'skip' : String(c.narrower)}>
                <span>Ziel genauer?</span> <strong>{double ? '–' : c.narrower ? 'ja' : 'nein'}</strong>
              </li>
              <li data-ok={double ? 'skip' : String(c.wider)}>
                <span>Ziel allgemeiner?</span> <strong>{double ? '–' : c.wider ? 'ja' : 'nein'}</strong>
              </li>
            </ul>
          </div>
        }
        result={
          <div role="status" className="tta-result" data-ok={String(compiles)}>
            <p>
              <strong>{verdict}.</strong> {why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Annotation, as oder satisfies?                                                           */
/* ------------------------------------------------------------------------------------------ */

type ObjCase = 'complete' | 'missing' | 'typo' | 'role' | 'extra';
type Way = 'annotation' | 'as' | 'satisfies';

const OBJ: Record<ObjCase, { label: string; lines: string[] }> = {
  complete: { label: 'vollständig', lines: ["  id: 7, fullName: 'Ada',", "  email: 'ada@example.com',", "  role: 'admin',"] },
  missing: { label: 'email fehlt', lines: ["  id: 7, fullName: 'Ada',", "  role: 'admin',"] },
  typo: { label: 'Tippfehler emial', lines: ["  id: 7, fullName: 'Ada',", "  emial: 'ada@example.com',", "  role: 'admin',"] },
  role: { label: "role: 'superadmin'", lines: ["  id: 7, fullName: 'Ada',", "  email: 'ada@example.com',", "  role: 'superadmin',"] },
  extra: { label: 'Feld nickname zu viel', lines: ["  id: 7, fullName: 'Ada',", "  email: 'ada@example.com',", "  role: 'admin', nickname: 'ada',"] },
};

const OBJ_OPTIONS = (Object.keys(OBJ) as ObjCase[]).map((id) => ({ value: id, label: OBJ[id].label }));

const WAY_OPTIONS: { value: Way; label: string }[] = [
  { value: 'annotation', label: ': User' },
  { value: 'as', label: 'as User' },
  { value: 'satisfies', label: 'satisfies' },
];

/** Geprüft mit Twoslash (6.0.3) und tsc 7.1.2. Einziger Unterschied: satisfies bei fehlendem Feld. */
const OBJ_RESULT: Record<ObjCase, Record<Way, string | null>> = {
  complete: { annotation: null, as: null, satisfies: null },
  missing: { annotation: 'TS2741', as: null, satisfies: 'TS1360 (tsc 7.1: TS2741)' },
  typo: { annotation: 'TS2561', as: 'TS2352', satisfies: 'TS2561' },
  role: { annotation: 'TS2322', as: 'TS2352', satisfies: 'TS2322' },
  extra: { annotation: 'TS2353', as: null, satisfies: 'TS2353' },
};

const OBJ_WHY: Record<ObjCase, string> = {
  complete: 'Alles passt. Alle drei Schreibweisen kompilieren.',
  missing: 'Fehlendes Feld: Annotation und satisfies melden es, as nicht. user.email ist zur Laufzeit undefined.',
  typo: 'Ohne email und mit emial überschneiden sich die Typen nicht mehr. Hier meldet sich sogar as.',
  role: "'superadmin' passt zu keiner Rolle. Das meldet auch as, aber nur weil gar keine Überschneidung bleibt.",
  extra: 'Ein Feld zu viel: Annotation und satisfies melden es, as nicht.',
};

export function AnnotationOderAsPlayground() {
  const [obj, setObj] = useState<ObjCase>('missing');
  const [way, setWay] = useState<Way>('as');
  const err = OBJ_RESULT[obj][way];
  const head = way === 'annotation' ? 'const user: User = {' : 'const user = {';
  const tail = way === 'annotation' ? '};' : way === 'as' ? '} as User;' : '} satisfies User;';
  const code = [head, ...OBJ[obj].lines, tail].join('\n');
  const verdict = err ? `Fehler ${err}` : 'Kompiliert';

  return (
    <div className="tta-mini">
      <Playground
        title="Annotation, as oder satisfies?"
        task={<p>Wähle ein Objekt und eine Schreibweise. Wer meldet den Fehler?</p>}
        onReset={() => {
          setObj('missing');
          setWay('as');
        }}
        controls={
          <>
            <Select label="Objekt" value={obj} options={OBJ_OPTIONS} onChange={setObj} />
            <Segmented label="Schreibweise" value={way} options={WAY_OPTIONS} onChange={setWay} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tta-code" aria-label="Code" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="tta-result" data-ok={String(!err)}>
            <p>
              <strong>{verdict}.</strong> {OBJ_WHY[obj]}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. as number oder Number()?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type InputCase = 'three' | 'empty' | 'word' | 'comma';
type Method = 'as' | 'Number' | 'parseInt';

const INPUTS: Record<InputCase, { label: string; raw: string }> = {
  three: { label: "'3'", raw: "'3'" },
  empty: { label: "'' (leer)", raw: "''" },
  word: { label: "'drei'", raw: "'drei'" },
  comma: { label: "'3,5'", raw: "'3,5'" },
};

const INPUT_OPTIONS = (Object.keys(INPUTS) as InputCase[]).map((id) => ({ value: id, label: INPUTS[id].label }));

const METHOD_OPTIONS: { value: Method; label: string }[] = [
  { value: 'as', label: 'as … as number' },
  { value: 'Number', label: 'Number()' },
  { value: 'parseInt', label: 'parseInt()' },
];

const METHOD_EXPR: Record<Method, string> = {
  as: 'value as unknown as number',
  Number: 'Number(value)',
  parseInt: 'parseInt(value, 10)',
};

/** Mit Node ausgeführt: qty und qty + 1 */
const RUNTIME: Record<Method, Record<InputCase, { qty: string; next: string; why: string }>> = {
  as: {
    three: { qty: "'3'", next: "'31'", why: 'Der Compiler sagt number, im Browser ist es ein String. + hängt deshalb an.' },
    empty: { qty: "''", next: "'1'", why: 'Auch hier bleibt es ein String. Aus dem leeren Feld wird der Text 1.' },
    word: { qty: "'drei'", next: "'drei1'", why: 'as prüft nichts und wandelt nichts um. Der Text bleibt Text.' },
    comma: { qty: "'3,5'", next: "'3,51'", why: 'Der Typ number ist eine Behauptung. Gerechnet wird mit dem String.' },
  },
  Number: {
    three: { qty: '3', next: '4', why: 'Eine echte Umwandlung: Aus dem String wird die Zahl 3.' },
    empty: { qty: '0', next: '1', why: 'Achtung: Ein leeres Feld wird zu 0, nicht zu NaN. Prüfe leere Eingaben vorher.' },
    word: { qty: 'NaN', next: 'NaN', why: 'Keine Zahl ergibt NaN. Prüfe mit Number.isNaN, bevor du rechnest.' },
    comma: { qty: 'NaN', next: 'NaN', why: 'Number kennt nur den Punkt als Dezimaltrenner. Das Komma ergibt NaN.' },
  },
  parseInt: {
    three: { qty: '3', next: '4', why: 'Eine echte Umwandlung in eine ganze Zahl.' },
    empty: { qty: 'NaN', next: 'NaN', why: 'Anders als Number liefert parseInt bei leerem Text NaN.' },
    word: { qty: 'NaN', next: 'NaN', why: 'Keine Ziffer am Anfang ergibt NaN.' },
    comma: { qty: '3', next: '4', why: 'parseInt liest bis zum ersten Zeichen, das keine Ziffer ist. Die ,5 geht still verloren.' },
  },
};

export function UmwandlungPlayground() {
  const [input, setInput] = useState<InputCase>('three');
  const [method, setMethod] = useState<Method>('as');
  const r = RUNTIME[method][input];
  const code = `// value ist input.value, hier ${INPUTS[input].raw}\nconst qty = ${METHOD_EXPR[method]};\nconst next = qty + 1;`;
  const good = method !== 'as' && r.qty !== 'NaN' && input !== 'empty' && input !== 'comma';

  return (
    <div className="tta-mini">
      <Playground
        title="as number oder Number()?"
        task={<p>Wähle, was im Mengenfeld steht und wie du es zur Zahl machst.</p>}
        onReset={() => {
          setInput('three');
          setMethod('as');
        }}
        controls={
          <>
            <Select label="Eingabe" value={input} options={INPUT_OPTIONS} onChange={setInput} />
            <Segmented label="Weg" value={method} options={METHOD_OPTIONS} onChange={setMethod} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tta-stack">
            <pre className="tta-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <dl className="tta-values" aria-label="Typ und Werte">
              <div>
                <dt>Typ (Build)</dt>
                <dd>number</dd>
              </div>
              <div data-bad={String(method === 'as')}>
                <dt>qty (Browser)</dt>
                <dd>{r.qty}</dd>
              </div>
              <div data-bad={String(!good)}>
                <dt>next</dt>
                <dd>{r.next}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status" className="tta-result" data-ok={String(good)}>
            <p>
              <span className="sr-only">{`Typ number, qty ist ${r.qty}, next ist ${r.next}. `}</span>
              {r.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
