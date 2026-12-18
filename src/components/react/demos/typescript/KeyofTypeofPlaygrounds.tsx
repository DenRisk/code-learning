'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-keyof-typeof.css';

/*
 * Zwei kleine Demos für typescript/keyof-typeof (Shop-Admin: Filter-Startwerte, Status-Labels).
 * Hier läuft kein Compiler. Alle angezeigten Typen sind vorher mit dem echten Compiler erzeugt
 * (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash), die JavaScript-Ausgabe mit tsc 7.1.2
 * (strict, Dezember 2026). Laufzeitwerte von typeof: mit Node auf denselben Daten ausgeführt.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Welches typeof ist gemeint?                                                              */
/* ------------------------------------------------------------------------------------------ */

type LineId = 'ifPrice' | 'kind' | 'filters' | 'limit' | 'logMax' | 'priceType' | 'column';
type Level = 'runtime' | 'type';

interface LineInfo {
  line: string;
  level: Level;
  /** Ergebnis: Laufzeitwert (String) oder Typ */
  result: string;
  /** Was im JavaScript übrig bleibt (tsc 7.1.2), leer = Zeile fällt weg */
  js: string;
  why: string;
}

const LINES: Record<LineId, LineInfo> = {
  ifPrice: {
    line: "if (typeof price === 'number') { … }",
    level: 'runtime',
    result: "'number'",
    js: "if (typeof price === 'number') { … }",
    why: 'Eine if-Bedingung ist ein Wert. JavaScript liefert beim Ausführen den String number.',
  },
  kind: {
    line: 'const kind = typeof defaultFilters;',
    level: 'runtime',
    result: "'object'",
    js: 'const kind = typeof defaultFilters;',
    why: 'Rechts von const kind = steht ein Wert. Zur Laufzeit ist kind der String object.',
  },
  logMax: {
    line: 'console.log(typeof defaultFilters.maxPrice);',
    level: 'runtime',
    result: "'number'",
    js: 'console.log(typeof defaultFilters.maxPrice);',
    why: 'Ein Funktionsargument ist ein Wert. Die Konsole zeigt number.',
  },
  filters: {
    line: 'type Filters = typeof defaultFilters;',
    level: 'type',
    result: '{ search: string; category: string; maxPrice: number; }',
    js: '',
    why: 'Rechts von type … = steht ein Typ. Der Compiler liefert die ganze Form, nicht nur object.',
  },
  limit: {
    line: 'let limit: typeof defaultFilters.maxPrice;',
    level: 'type',
    result: 'number',
    js: 'let limit;',
    why: 'Hinter dem Doppelpunkt steht ein Typ. Derselbe Ausdruck wie bei console.log, aber der Compiler fragt.',
  },
  priceType: {
    line: 'type PriceType = typeof price;',
    level: 'type',
    result: '1299',
    js: '',
    why: 'price ist eine const mit dem Literal-Typ 1299. Genau diesen Typ liefert typeof, nicht nur number.',
  },
  column: {
    line: 'type Column = keyof typeof defaultFilters;',
    level: 'type',
    result: '"category" | "maxPrice" | "search"',
    js: '',
    why: 'Hinter keyof steht ein Typ. typeof holt den Objekttyp, keyof liest seine Schlüssel.',
  },
};

const LINE_OPTIONS = (Object.keys(LINES) as LineId[]).map((id) => ({ value: id, label: LINES[id].line }));

const CONTEXT = "const price = 1299;\nconst defaultFilters = { search: '', category: 'all', maxPrice: 5000 };";

export function TypeofWoPlayground() {
  const [id, setId] = useState<LineId>('kind');
  const c = LINES[id];
  const runtime = c.level === 'runtime';
  const levelText = runtime ? 'Laufzeit (JavaScript)' : 'Typebene (Compiler)';
  const jsText = c.js || '(Zeile fällt weg)';

  return (
    <div className="tkt-mini">
      <Playground
        title="Welches typeof ist gemeint?"
        task={<p>Wähle eine Zeile. Fragt sie den Browser oder den Compiler?</p>}
        onReset={() => setId('kind')}
        controls={<Select label="Zeile" value={id} options={LINE_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tkt-stack">
            <pre className="tkt-code" aria-label="Code" tabIndex={0}>
              <code>
                {CONTEXT}
                {'\n\n'}
                <mark className="tkt-line" data-level={c.level}>
                  {c.line}
                </mark>
              </code>
            </pre>
            <dl className="tkt-slots" aria-label="Auswertung">
              <div className="tkt-slot" data-level={c.level}>
                <dt>Ebene</dt>
                <dd>{levelText}</dd>
              </div>
              <div className="tkt-slot" data-level={c.level}>
                <dt>{runtime ? 'Wert' : 'Typ'}</dt>
                <dd className="tkt-mono">{c.result}</dd>
              </div>
              <div className="tkt-slot tkt-slot-wide" data-level={c.level}>
                <dt>Im JavaScript (tsc 7.1)</dt>
                <dd className="tkt-mono">{jsText}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status" className="tkt-result">
            <p>
              <span className="sr-only">{`${levelText}. ${runtime ? 'Wert' : 'Typ'}: ${c.result}. JavaScript: ${jsText}. `}</span>
              {c.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was ändert as const an den abgeleiteten Typen?                                          */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'plain' | 'const';
type ExprId = 'typeof' | 'keyof' | 'prop' | 'values';

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'plain', label: 'ohne as const' },
  { value: 'const', label: 'mit as const' },
];

const EXPRS: Record<ExprId, { expr: string }> = {
  typeof: { expr: 'typeof statusLabels' },
  keyof: { expr: 'keyof typeof statusLabels' },
  prop: { expr: 'typeof statusLabels.open' },
  values: { expr: '(typeof statusLabels)[keyof typeof statusLabels]' },
};

const EXPR_OPTIONS = (Object.keys(EXPRS) as ExprId[]).map((id) => ({ value: id, label: EXPRS[id].expr }));

/** Geprüft mit Twoslash (6.0.3, stableTypeOrdering) */
const DERIVED: Record<ExprId, Record<Mode, { type: string; why: string }>> = {
  typeof: {
    plain: {
      type: '{ open: string; paid: string;\n  shipped: string; cancelled: string; }',
      why: 'Ohne as const werden die Werte breiter: aus Offen wird string.',
    },
    const: {
      type: '{ readonly open: "Offen";\n  readonly paid: "Bezahlt";\n  readonly shipped: "Versendet";\n  readonly cancelled: "Storniert"; }',
      why: 'Mit as const bleibt jeder Wert genau erhalten, alles wird readonly.',
    },
  },
  keyof: {
    plain: {
      type: '"cancelled" | "open" | "paid" | "shipped"',
      why: 'Die Schlüssel sind immer genau bekannt, auch ohne as const. Für keyof typeof brauchst du es nicht.',
    },
    const: {
      type: '"cancelled" | "open" | "paid" | "shipped"',
      why: 'Gleiches Ergebnis wie ohne as const: as const ändert nur die Werte, nicht die Schlüssel.',
    },
  },
  prop: {
    plain: {
      type: 'string',
      why: 'typeof auf eine Eigenschaft liefert ihren Typ. Ohne as const ist das nur string.',
    },
    const: {
      type: '"Offen"',
      why: 'Mit as const ist der Typ der Eigenschaft genau der Text Offen.',
    },
  },
  values: {
    plain: {
      type: 'string',
      why: 'Alle Werte zusammen: viermal string ergibt string. Die einzelnen Texte sind verloren.',
    },
    const: {
      type: '"Bezahlt" | "Offen" | "Storniert" | "Versendet"',
      why: 'Mit as const kommt die Union aller vier Texte heraus.',
    },
  },
};

export function AsConstAbleitenPlayground() {
  const [mode, setMode] = useState<Mode>('plain');
  const [expr, setExpr] = useState<ExprId>('keyof');
  const d = DERIVED[expr][mode];
  const code = `const statusLabels = { open: 'Offen', paid: 'Bezahlt',\n  shipped: 'Versendet', cancelled: 'Storniert' }${mode === 'const' ? ' as const' : ''};\ntype T = ${EXPRS[expr].expr};`;

  return (
    <div className="tkt-mini">
      <Playground
        title="Was ändert as const?"
        task={<p>Was bleibt gleich, was wird genauer?</p>}
        onReset={() => {
          setMode('plain');
          setExpr('keyof');
        }}
        controls={
          <>
            <Segmented label="Objekt" value={mode} options={MODE_OPTIONS} onChange={setMode} />
            <Select label="Typ T" value={expr} options={EXPR_OPTIONS} onChange={setExpr} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tkt-stack">
            <pre className="tkt-code" aria-label="Code" tabIndex={0}>
              <code>{code}</code>
            </pre>
            <div className="tkt-type" data-mode={mode}>
              <p className="tkt-type-head">T ist</p>
              <pre className="tkt-type-body" tabIndex={0} aria-label="Abgeleiteter Typ">
                <code>{d.type}</code>
              </pre>
            </div>
          </div>
        }
        result={
          <div role="status" className="tkt-result">
            <p>
              <span className="sr-only">{`T ist ${d.type.replace(/\s+/g, ' ')}. `}</span>
              {d.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
