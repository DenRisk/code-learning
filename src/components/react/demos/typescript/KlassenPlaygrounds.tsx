'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-klassen.css';

/*
 * Zwei kleine Modelle für typescript/klassen. Hier läuft kein Compiler.
 * Jede angezeigte Meldung und jeder Typ wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict)
 * und mit `tsc` 7.1.2 (strict, gleiche Codes und Texte), Dezember 2026.
 * Die Laufzeitergebnisse wurden mit Node 24 (V8) ausgeführt.
 * 1. Woher bekommt das Feld seinen Wert? (strictPropertyInitialization, TS2564)
 * 2. private oder #: Was sieht der Compiler, was die Laufzeit?
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Woher bekommt das Feld seinen Wert?                                                       */
/* ------------------------------------------------------------------------------------------ */

type WayId = 'none' | 'init' | 'ctor' | 'method' | 'optional' | 'bang';

interface Way {
  label: string;
  /** Codezeilen; die Zeile mit Index `mark` wird hervorgehoben */
  lines: string[];
  mark: number[];
  state: 'ok' | 'bad' | 'warn';
  result: string;
  summary: string;
}

const TS2564 = "TS2564: Property 'couponCode' has no initializer and is not definitely assigned in the constructor.";

const WAYS: Record<WayId, Way> = {
  none: {
    label: 'ohne Wert',
    lines: ['class Cart {', '  couponCode: string;', '}'],
    mark: [1],
    state: 'bad',
    result: TS2564,
    summary: 'Kein Startwert, keine Zuweisung im Konstruktor.',
  },
  init: {
    label: 'mit Startwert',
    lines: ['class Cart {', "  couponCode = '';", '}'],
    mark: [1],
    state: 'ok',
    result: 'kein Fehler · cart.couponCode: string',
    summary: 'Der Startwert zählt. Den Typ leitet TypeScript daraus ab.',
  },
  ctor: {
    label: 'im Konstruktor',
    lines: ['class Cart {', '  couponCode: string;', "  constructor() { this.couponCode = ''; }", '}'],
    mark: [2],
    state: 'ok',
    result: 'kein Fehler · cart.couponCode: string',
    summary: 'Eine Zuweisung direkt im Konstruktor zählt.',
  },
  method: {
    label: 'in einer Methode',
    lines: [
      'class Cart {',
      '  couponCode: string;',
      '  constructor() { this.reset(); }',
      "  reset() { this.couponCode = ''; }",
      '}',
    ],
    mark: [2, 3],
    state: 'bad',
    result: TS2564,
    summary: 'Der Compiler schaut nicht in reset() hinein.',
  },
  optional: {
    label: 'optional mit ?',
    lines: ['class Cart {', '  couponCode?: string;', '}'],
    mark: [1],
    state: 'ok',
    result: 'kein Fehler · cart.couponCode: string | undefined',
    summary: 'Ehrlich: Beim Lesen musst du undefined behandeln.',
  },
  bang: {
    label: 'mit ! behauptet',
    lines: ['class Cart {', '  couponCode!: string;', '}'],
    mark: [1],
    state: 'warn',
    result: 'kein Fehler · cart.couponCode: string',
    summary: 'Nur eine Behauptung: Zur Laufzeit steht dort undefined.',
  },
};

const WAY_OPTIONS = (Object.keys(WAYS) as WayId[]).map((id) => ({ value: id, label: WAYS[id].label }));

export function FeldWertPlayground() {
  const [id, setId] = useState<WayId>('none');
  const way = WAYS[id];

  return (
    <div className="tskl-mini">
      <Playground
        title="Woher bekommt das Feld seinen Wert?"
        task={<p>Weg wählen: Was sagt der Compiler?</p>}
        onReset={() => setId('none')}
        controls={
          <div className="tskl-ctl">
            <Select label="couponCode bekommt seinen Wert" value={id} options={WAY_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tskl-code" aria-label="Code">
            <code>
              {way.lines.map((line, i) => (
                <span key={i}>
                  {i > 0 ? '\n' : null}
                  {way.mark.includes(i) ? <span className="tskl-new">{line}</span> : line}
                </span>
              ))}
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tskl-res" data-state={way.state}>
              <code>{way.result}</code>
            </p>
            <p>{way.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft (strict).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. private oder #: Compiler und Laufzeit                                                     */
/* ------------------------------------------------------------------------------------------ */

type FieldId = 'private' | 'hash';
type AccessId = 'dot' | 'bracket' | 'json';

const FIELD_OPTIONS: { value: FieldId; label: string }[] = [
  { value: 'private', label: 'private items' },
  { value: 'hash', label: '#items' },
];

const ACCESS_LABELS: Record<AccessId, string> = {
  dot: 'mit Punkt lesen',
  bracket: 'mit eckigen Klammern',
  json: 'JSON.stringify',
};

const ACCESS_OPTIONS = (Object.keys(ACCESS_LABELS) as AccessId[]).map((id) => ({ value: id, label: ACCESS_LABELS[id] }));

interface Access {
  line: string;
  compileOk: boolean;
  compile: string;
  runtime: string;
}

const ACCESS: Record<FieldId, Record<AccessId, Access>> = {
  private: {
    dot: {
      line: 'cart.items;',
      compileOk: false,
      compile: "TS2341: Property 'items' is private and only accessible within class 'Cart'.",
      runtime: 'liefert das Array, denn tsc erzeugt trotzdem JavaScript',
    },
    bracket: {
      line: "cart['items'];",
      compileOk: true,
      compile: 'kein Fehler',
      runtime: 'liefert das Array',
    },
    json: {
      line: 'JSON.stringify(cart);',
      compileOk: true,
      compile: 'kein Fehler',
      runtime: '\'{"items":[{"productId":3,"quantity":2}]}\'',
    },
  },
  hash: {
    dot: {
      line: 'cart.#items;',
      compileOk: false,
      compile: "TS18013: Property '#items' is not accessible outside class 'Cart' because it has a private identifier.",
      runtime: 'SyntaxError, die Datei startet gar nicht',
    },
    bracket: {
      line: "cart['#items'];",
      compileOk: false,
      compile: "TS7053: Element implicitly has an 'any' type because expression of type '\"#items\"' can't be used to index type 'Cart'.",
      runtime: 'undefined',
    },
    json: {
      line: 'JSON.stringify(cart);',
      compileOk: true,
      compile: 'kein Fehler',
      runtime: "'{}'",
    },
  },
};

export function PrivateHashPlayground() {
  const [field, setField] = useState<FieldId>('private');
  const [access, setAccess] = useState<AccessId>('dot');
  const entry = ACCESS[field][access];

  return (
    <div className="tskl-mini">
      <Playground
        title="private oder #: Wer kommt an items?"
        task={<p>Feldart und Zugriff von außen wählen.</p>}
        onReset={() => {
          setField('private');
          setAccess('dot');
        }}
        controls={
          <div className="tskl-ctl">
            <Segmented label="Feldart" value={field} options={FIELD_OPTIONS} onChange={setField} />
            <Select label="Zugriff von außen" value={access} options={ACCESS_OPTIONS} onChange={setAccess} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tskl-code" aria-label="Code">
            <code>
              <span className="tskl-kw">class</span> Cart {'{ '}
              <span className="tskl-new">{field === 'private' ? 'private items' : '#items'}</span>
              {' = [cup]; }'}
              {'\n'}
              <span className="tskl-kw">const</span> cart = <span className="tskl-kw">new</span> Cart();
              {'\n'}
              <span className="tskl-new">{entry.line}</span>
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tskl-res" data-state={entry.compileOk ? 'ok' : 'bad'}>
              <strong>Compiler: </strong>
              <code>{entry.compile}</code>
            </p>
            <p className="tskl-res">
              <strong>Laufzeit: </strong>
              <code>{entry.runtime}</code>
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, mit tsc und Node geprüft. cup ist ein CartItem.</>}
      />
    </div>
  );
}
