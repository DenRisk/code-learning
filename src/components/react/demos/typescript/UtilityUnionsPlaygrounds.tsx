'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-utility-unions.css';

/*
 * Drei kleine Modelle für typescript/utility-unions. Hier läuft kein Compiler.
 * Jedes angezeigte Ergebnis wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering) und mit `tsc` 7.1.2 (strict, gleiche Ergebnisse), Dezember 2026.
 * 1. Exclude oder Extract auf OrderStatus: Welche Mitglieder bleiben?
 * 2. Extract oder Exclude auf ShopEvent mit einem Objektmuster
 * 3. NonNullable auf einer Eigenschaft oder auf dem ganzen Objekttyp
 */

type Util = 'Exclude' | 'Extract';
const UTIL_OPTIONS = [
  { value: 'Exclude' as const, label: 'Exclude' },
  { value: 'Extract' as const, label: 'Extract' },
];

/* ------------------------------------------------------------------------------------------ */
/* 1. Exclude oder Extract auf OrderStatus                                                     */
/* ------------------------------------------------------------------------------------------ */

const STATUSES = ['open', 'paid', 'shipped', 'cancelled'] as const;
type Status = (typeof STATUSES)[number];

type FilterId = 'cancelled' | 'paidShipped' | 'string' | 'typo';

const FILTERS: Record<FilterId, { label: string; arg: string; matches: readonly Status[] }> = {
  cancelled: { label: "'cancelled'", arg: "'cancelled'", matches: ['cancelled'] },
  paidShipped: { label: "'paid' | 'shipped'", arg: "'paid' | 'shipped'", matches: ['paid', 'shipped'] },
  string: { label: 'string', arg: 'string', matches: STATUSES },
  typo: { label: "'canceled' (Tippfehler)", arg: "'canceled'", matches: [] },
};

const FILTER_OPTIONS = (Object.keys(FILTERS) as FilterId[]).map((id) => ({ value: id, label: FILTERS[id].label }));

/* Anzeige wie im Compiler (stableTypeOrdering): geprüft mit ^? */
const STATUS_RESULT: Record<Util, Record<FilterId, string>> = {
  Exclude: {
    cancelled: '"open" | "paid" | "shipped"',
    paidShipped: '"cancelled" | "open"',
    string: 'never',
    typo: '"cancelled" | "open" | "paid" | "shipped"',
  },
  Extract: {
    cancelled: '"cancelled"',
    paidShipped: '"paid" | "shipped"',
    string: '"cancelled" | "open" | "paid" | "shipped"',
    typo: 'never',
  },
};

const STATUS_SUMMARY: Record<Util, Record<FilterId, string>> = {
  Exclude: {
    cancelled: 'cancelled passt und fällt weg.',
    paidShipped: 'paid und shipped passen und fallen weg.',
    string: 'Jedes Mitglied ist ein string. Alle fallen weg.',
    typo: 'Kein Mitglied passt, nichts fällt weg. Kein Fehler.',
  },
  Extract: {
    cancelled: 'Nur cancelled passt und bleibt.',
    paidShipped: 'Nur paid und shipped passen und bleiben.',
    string: 'Jedes Mitglied ist ein string. Alle bleiben.',
    typo: 'Kein Mitglied passt, übrig bleibt never. Kein Fehler.',
  },
};

export function UnionFilterPlayground() {
  const [util, setUtil] = useState<Util>('Exclude');
  const [filter, setFilter] = useState<FilterId>('cancelled');
  const matches = FILTERS[filter].matches;

  return (
    <div className="tsuu-mini">
      <Playground
        title="Was bleibt übrig?"
        task={<p>Utility Type und Filter wählen.</p>}
        onReset={() => {
          setUtil('Exclude');
          setFilter('cancelled');
        }}
        controls={
          <div className="tsuu-ctl">
            <Segmented label="Utility Type" value={util} options={UTIL_OPTIONS} onChange={setUtil} />
            <Select label="Zweites Typargument" value={filter} options={FILTER_OPTIONS} onChange={setFilter} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsuu-split">
            <pre className="tsuu-code" aria-label="Code">
              <code>
                <span className="tsuu-kw">type</span> Result = <span className="tsuu-new">{util}</span>&lt;OrderStatus,{' '}
                <span className="tsuu-new">{FILTERS[filter].arg}</span>&gt;;
              </code>
            </pre>
            <ul className="tsuu-chips" aria-label="Mitglieder von OrderStatus">
              {STATUSES.map((s) => {
                const match = matches.includes(s);
                const keep = util === 'Exclude' ? !match : match;
                return (
                  <li key={s} className="tsuu-chip" data-keep={keep ? 'yes' : 'no'}>
                    <code>{keep ? s : <s>{s}</s>}</code>
                    <span className="tsuu-tag">{keep ? 'bleibt' : 'fällt weg'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p>
              <code className="tsuu-res">Result = {STATUS_RESULT[util][filter]}</code> {STATUS_SUMMARY[util][filter]}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ereignisse mit einem Objektmuster filtern                                                */
/* ------------------------------------------------------------------------------------------ */

const EVENTS = [
  { type: 'cart/add', fields: 'productId, quantity' },
  { type: 'cart/remove', fields: 'productId' },
  { type: 'checkout/start', fields: 'total' },
  { type: 'user/login', fields: 'userId' },
] as const;
type EventType = (typeof EVENTS)[number]['type'];

type PatternId = 'add' | 'cart' | 'productId' | 'typo';

const PATTERNS: Record<PatternId, { label: string; pattern: string; matches: readonly EventType[] }> = {
  add: { label: "{ type: 'cart/add' }", pattern: "{ type: 'cart/add' }", matches: ['cart/add'] },
  cart: {
    label: "{ type: 'cart/add' | 'cart/remove' }",
    pattern: "{ type: 'cart/add' | 'cart/remove' }",
    matches: ['cart/add', 'cart/remove'],
  },
  productId: { label: '{ productId: number }', pattern: '{ productId: number }', matches: ['cart/add', 'cart/remove'] },
  typo: { label: "{ type: 'cart/ad' } (Tippfehler)", pattern: "{ type: 'cart/ad' }", matches: [] },
};

const PATTERN_OPTIONS = (Object.keys(PATTERNS) as PatternId[]).map((id) => ({ value: id, label: PATTERNS[id].label }));

function eventSummary(util: Util, pattern: PatternId, kept: number): string {
  if (pattern === 'typo') {
    return util === 'Extract'
      ? "Kein Ereignis hat type 'cart/ad': never, aber kein Fehler."
      : 'Kein Ereignis passt, nichts fällt weg. Kein Fehler.';
  }
  if (pattern === 'productId') {
    return util === 'Extract'
      ? 'Gefiltert nach Form: Nur diese beiden haben productId.'
      : 'Übrig sind die Ereignisse ohne productId.';
  }
  return util === 'Extract'
    ? `${kept === 1 ? 'Ein Mitglied passt' : 'Zwei Mitglieder passen'}, mit allen Feldern.`
    : `Die übrigen ${kept} Ereignisse bleiben.`;
}

export function EventMatchPlayground() {
  const [util, setUtil] = useState<Util>('Extract');
  const [pattern, setPattern] = useState<PatternId>('add');
  const matches = PATTERNS[pattern].matches;
  const kept = EVENTS.filter((e) => (util === 'Extract' ? matches.includes(e.type) : !matches.includes(e.type)));

  return (
    <div className="tsuu-mini">
      <Playground
        title="Welche Ereignisse passen?"
        task={<p>Muster wählen: Was bleibt?</p>}
        onReset={() => {
          setUtil('Extract');
          setPattern('add');
        }}
        controls={
          <div className="tsuu-ctl">
            <Segmented label="Utility Type" value={util} options={UTIL_OPTIONS} onChange={setUtil} />
            <Select label="Muster" value={pattern} options={PATTERN_OPTIONS} onChange={setPattern} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsuu-split">
            <pre className="tsuu-code" aria-label="Code">
              <code>
                <span className="tsuu-kw">type</span> Result = <span className="tsuu-new">{util}</span>&lt;ShopEvent,{' '}
                <span className="tsuu-new">{PATTERNS[pattern].pattern}</span>&gt;;
              </code>
            </pre>
            <ul className="tsuu-events" aria-label="Mitglieder von ShopEvent">
              {EVENTS.map((e) => {
                const match = matches.includes(e.type);
                const keep = util === 'Extract' ? match : !match;
                return (
                  <li key={e.type} className="tsuu-event" data-keep={keep ? 'yes' : 'no'}>
                    <span className="tsuu-ev">
                      <code>{keep ? e.type : <s>{e.type}</s>}</code>
                      <span className="tsuu-fields">{e.fields}</span>
                    </span>
                    <span className="tsuu-tag">{keep ? 'bleibt' : 'fällt weg'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p>
              <code className="tsuu-res">
                Result = {kept.length === 0 ? 'never' : `${kept.length} von 4 Mitgliedern`}
              </code>{' '}
              {eventSummary(util, pattern, kept.length)}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. NonNullable: Eigenschaft oder ganzer Objekttyp                                           */
/* ------------------------------------------------------------------------------------------ */

type FieldId = 'description' | 'discountPrice' | 'name' | 'whole';

const FIELDS: Record<FieldId, { label: string; expr: string; before: string; after: string; summary: string }> = {
  description: {
    label: "ApiProduct['description']",
    expr: "NonNullable<ApiProduct['description']>",
    before: 'string | null',
    after: 'string',
    summary: 'null fällt weg, string bleibt.',
  },
  discountPrice: {
    label: "ApiProduct['discountPrice']",
    expr: "NonNullable<ApiProduct['discountPrice']>",
    before: 'number | null | undefined',
    after: 'number',
    summary: 'null und das undefined vom Fragezeichen fallen weg.',
  },
  name: {
    label: "ApiProduct['name']",
    expr: "NonNullable<ApiProduct['name']>",
    before: 'string',
    after: 'string',
    summary: 'Nichts zu entfernen, der Typ bleibt gleich.',
  },
  whole: {
    label: 'ApiProduct (ganzes Objekt)',
    expr: 'NonNullable<ApiProduct>',
    before: 'ApiProduct',
    after: 'ApiProduct',
    summary: 'Ein Objekttyp ist nie null. Die Felder darin bleiben nullable.',
  },
};

const FIELD_OPTIONS = (Object.keys(FIELDS) as FieldId[]).map((id) => ({ value: id, label: FIELDS[id].label }));

export function NonNullablePlayground() {
  const [field, setField] = useState<FieldId>('description');
  const f = FIELDS[field];
  const same = f.before === f.after;

  return (
    <div className="tsuu-mini">
      <Playground
        title="Was entfernt NonNullable?"
        task={<p>Typ wählen: Was fällt weg?</p>}
        onReset={() => setField('description')}
        controls={
          <div className="tsuu-ctl">
            <Select label="NonNullable auf" value={field} options={FIELD_OPTIONS} onChange={setField} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsuu-split">
            <pre className="tsuu-code" aria-label="Code">
              <code>
                <span className="tsuu-kw">interface</span> ApiProduct {'{'} name: string; description: string | null;
                discountPrice?: number | null {'}'}
                {'\n'}
                <span className="tsuu-kw">type</span> R = <span className="tsuu-new">{f.expr}</span>;
              </code>
            </pre>
            <dl className="tsuu-ba" data-same={same ? 'yes' : 'no'}>
              <div>
                <dt>vorher</dt>
                <dd>
                  <code>{f.before}</code>
                </dd>
              </div>
              <div>
                <dt>nachher</dt>
                <dd>
                  <code>{f.after}</code>
                </dd>
              </div>
            </dl>
          </div>
        }
        result={
          <div role="status">
            <p>{f.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
