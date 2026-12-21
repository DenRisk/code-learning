'use client';

import { useState } from 'react';
import { Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-operatoren-kontrollstrukturen.css';

/*
 * Zwei kleine Demos für javascript/operatoren-kontrollstrukturen.
 * Alle Ergebnisse rechnet der Browser mit fest eingebautem JavaScript aus vorgegebenen Werten aus.
 * Eingaben der Besucher werden nie ausgeführt (nur Auswahl aus festen Optionen).
 */

/** Wert so anzeigen, wie die Konsole ihn zeigt */
function show(value: unknown): string {
  if (typeof value === 'string') return `'${value}'`;
  if (typeof value === 'number' && Object.is(value, -0)) return '-0';
  if (value === null) return 'null';
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return '{}';
    return `{ ${entries.map(([k, v]) => `${k}: ${show(v)}`).join(', ')} }`;
  }
  return String(value);
}

/* ------------------------------------------------------------------------------------------ */
/* 1. ||, ?? und ?. an derselben Bestellung                                                     */
/* ------------------------------------------------------------------------------------------ */

interface Order {
  shipping?: number;
  note?: string;
  address?: { city: string } | null;
}

type CaseId = 'complete' | 'free' | 'emptyNote' | 'pickup' | 'empty';

const CASES: Record<CaseId, { label: string; order: Order; why: string }> = {
  complete: {
    label: 'Vollständig',
    order: { shipping: 499, note: 'Ring twice', address: { city: 'Berlin' } },
    why: 'Alle Felder haben echte Werte. `||` und `??` liefern dasselbe, `?.` liest einfach weiter.',
  },
  free: {
    label: 'Gratisversand (shipping: 0)',
    order: { shipping: 0, note: 'Ring twice', address: { city: 'Berlin' } },
    why: '`0` ist falsy, aber nicht `null` oder `undefined`. `||` ersetzt den Gratisversand durch `499`, `??` behält die `0`.',
  },
  emptyNote: {
    label: "Notiz leer (note: '')",
    order: { shipping: 499, note: '', address: { city: 'Berlin' } },
    why: "`''` ist falsy, aber nicht nullish. `||` ersetzt die leere Notiz, `??` lässt sie stehen.",
  },
  pickup: {
    label: 'Abholung (address: null)',
    order: { shipping: 499, note: 'Ring twice', address: null },
    why: '`address` ist `null`: `?.` bricht ab und liefert `undefined`. Ohne `?.` wirft `.city` einen TypeError.',
  },
  empty: {
    label: 'Felder fehlen ({})',
    order: {},
    why: 'Alles ist `undefined`. Dann sind `||` und `??` gleich. Nur `?.` schützt vor dem TypeError.',
  },
};

const CASE_IDS = Object.keys(CASES) as CaseId[];

interface Expr {
  code: string;
  /** Paar aus ||- und ??-Variante, die verglichen werden */
  pair?: 'shipping' | 'note';
  run: (order: Order) => unknown;
}

const EXPRS: Expr[] = [
  { code: 'order.shipping || 499', pair: 'shipping', run: (o) => o.shipping || 499 },
  { code: 'order.shipping ?? 499', pair: 'shipping', run: (o) => o.shipping ?? 499 },
  { code: "order.note || 'none'", pair: 'note', run: (o) => o.note || 'none' },
  { code: "order.note ?? 'none'", pair: 'note', run: (o) => o.note ?? 'none' },
  { code: 'order.address?.city', run: (o) => o.address?.city },
  // Absichtlich ohne ?.: wirft bei null/undefined, das Ergebnis zeigt den echten Fehlertyp
  { code: 'order.address.city', run: (o) => (o.address as { city: string }).city },
];

function evaluate(expr: Expr, order: Order): { text: string; error: boolean } {
  try {
    return { text: show(expr.run(order)), error: false };
  } catch (e) {
    const err = e as Error;
    return { text: `${err.name} (Fehler)`, error: true };
  }
}

/** Objektliteral in einer Zeile (bricht am Handy um), wie die Konsole es zeigt */
function literal(order: Order): string {
  return `const order = ${show(order)};`;
}

/** `code` im Erklärtext als <code> darstellen */
function rich(text: string) {
  return text.split(/(`[^`]+`)/).map((part, i) => (part.startsWith('`') ? <code key={i}>{part.slice(1, -1)}</code> : part));
}

export function FallbackPlayground() {
  const [caseId, setCaseId] = useState<CaseId>('free');
  const c = CASES[caseId];
  const results = EXPRS.map((e) => ({ ...e, ...evaluate(e, c.order) }));
  const differs = (pair: Expr['pair']) => {
    const [a, b] = results.filter((r) => r.pair === pair);
    return a.text !== b.text;
  };

  return (
    <div className="jsop-mini">
      <Playground
        title="||, ?? und ?. an einer Bestellung"
        task={
          <p>
            Wähle eine Bestellung. Wo liefern <code>||</code> und <code>??</code> Verschiedenes?
          </p>
        }
        onReset={() => setCaseId('free')}
        controls={
          <Select
            label="Bestellung"
            value={caseId}
            options={CASE_IDS.map((id) => ({ value: id, label: CASES[id].label }))}
            onChange={setCaseId}
          />
        }
        previewLabel="Ausgabe"
        preview={
          <div className="jsop-stack">
            <pre className="jsop-code">
              <code>{literal(c.order)}</code>
            </pre>
            <ul className="jsop-out" aria-label="Ausdrücke und Ergebnisse">
              {results.map((r) => {
                const diff = r.pair ? differs(r.pair) : false;
                return (
                  <li key={r.code} data-diff={diff ? 'true' : undefined} data-error={r.error ? 'true' : undefined}>
                    <code className="jsop-expr">{r.code}</code>
                    <code className="jsop-val">
                      <span aria-hidden="true">→ </span>
                      <span className="sr-only">ergibt </span>
                      {r.text}
                    </code>
                    {diff && <span className="sr-only"> (unterscheidet sich)</span>}
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <div role="status" className="jsop-result">
            <p>{rich(c.why)}</p>
          </div>
        }
        note={<>Vom Browser mit echtem JavaScript berechnet.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Rest (%) gegen Modulo im Karussell                                                         */
/* ------------------------------------------------------------------------------------------ */

const SLIDES = ['Keyboard', 'Mouse', 'Monitor', 'Headset'];
const START_INDEX = -1;

export function RestModuloPlayground() {
  const [index, setIndex] = useState(START_INDEX);
  const n = SLIDES.length;
  const rest = index % n;
  const modulo = ((index % n) + n) % n;
  const restSlide: string | undefined = SLIDES[rest];
  const moduloSlide: string | undefined = SLIDES[modulo];

  const row = (label: string, value: number, slide: string | undefined) => (
    <div className="jsop-row" data-miss={slide === undefined ? 'true' : undefined}>
      <p className="jsop-row-head">
        <code>{label}</code> <span aria-hidden="true">→</span>
        <span className="sr-only">ergibt</span> <code className="jsop-val">{show(value)}</code>
      </p>
      <ol className="jsop-slides" aria-label={`Bilder, gewählt: ${slide ?? 'keins'}`}>
        {SLIDES.map((s, i) => (
          <li key={s} data-on={slide !== undefined && i === Number(value) ? 'true' : undefined}>
            <span className="jsop-slide-i">{i}</span>
            <span className="jsop-slide-n">{s}</span>
          </li>
        ))}
      </ol>
      <p className="jsop-row-foot">
        <code>slides[{show(value)}]</code> <span aria-hidden="true">→</span>
        <span className="sr-only">ergibt</span> <code className="jsop-val">{show(slide)}</code>
      </p>
    </div>
  );

  return (
    <div className="jsop-mini">
      <Playground
        title="Rest oder Modulo: Karussell mit 4 Bildern"
        task={<p>Zieh den Index unter 0. Welche Formel findet noch ein Bild?</p>}
        onReset={() => setIndex(START_INDEX)}
        controls={<Slider label="index" value={index} min={-6} max={6} onChange={setIndex} />}
        previewLabel="Ergebnis"
        preview={
          <div className="jsop-stack">
            {row('index % 4', rest, restSlide)}
            {row('((index % 4) + 4) % 4', modulo, moduloSlide)}
          </div>
        }
        result={
          <div role="status" className="jsop-result">
            <p>
              {index >= 0
                ? 'Für Indizes ab 0 sind beide Formeln gleich.'
                : rest === 0
                  ? `${index} % 4 ist -0. Als Schlüssel wird daraus '0', deshalb klappt es hier zufällig.`
                  : `${index} % 4 ist ${rest}: Der Rest hat das Vorzeichen des linken Operanden. slides[${rest}] gibt es nicht.`}
            </p>
          </div>
        }
        note={<>Vom Browser berechnet.</>}
      />
    </div>
  );
}
