'use client';

import { useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-utility-objekte.css';

/*
 * Drei kleine Modelle für typescript/utility-objekte. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Meldung wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering) und mit `tsc` 7.1.2 (strict, gleiche Meldungen), Dezember 2026.
 * 1. Was ändert ein Utility Type an Product? (hinzugefügt, entfernt, geändert)
 * 2. PublicUser mit Pick oder Omit, wenn User ein neues Feld bekommt
 * 3. Statustabelle mit Record, wenn OrderStatus einen neuen Wert bekommt
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Utility-Explorer                                                                         */
/* ------------------------------------------------------------------------------------------ */

type Change = 'same' | 'optAdd' | 'optRemove' | 'roAdd' | 'removed';

const CHANGE_LABEL: Record<Change, string> = {
  same: 'gleich',
  optAdd: '? dazu',
  optRemove: '? weg',
  roAdd: 'readonly dazu',
  removed: 'entfernt',
};

type Row = { decl: string; change: Change };

const BASE: Row[] = [
  { decl: 'readonly id: number', change: 'same' },
  { decl: 'name: string', change: 'same' },
  { decl: 'price: number', change: 'same' },
  { decl: 'description?: string', change: 'same' },
];

type UtilId = 'partial' | 'required' | 'readonly' | 'pick' | 'omit' | 'partialOmit' | 'omitTypo';

interface Util {
  label: string;
  expr: string;
  rows: Row[];
  summary: string;
}

const removed = (i: number): Row => ({ decl: BASE[i].decl, change: 'removed' });

const UTILS: Record<UtilId, Util> = {
  partial: {
    label: 'Partial',
    expr: 'Partial<Product>',
    rows: [
      { decl: 'readonly id?: number | undefined', change: 'optAdd' },
      { decl: 'name?: string | undefined', change: 'optAdd' },
      { decl: 'price?: number | undefined', change: 'optAdd' },
      { decl: 'description?: string | undefined', change: 'same' },
    ],
    summary: 'Jede Eigenschaft wird optional. readonly an id bleibt erhalten.',
  },
  required: {
    label: 'Required',
    expr: 'Required<Product>',
    rows: [BASE[0], BASE[1], BASE[2], { decl: 'description: string', change: 'optRemove' }],
    summary: 'Nur description ändert sich: Das Fragezeichen fällt weg, und mit ihm das undefined.',
  },
  readonly: {
    label: 'Readonly',
    expr: 'Readonly<Product>',
    rows: [
      BASE[0],
      { decl: 'readonly name: string', change: 'roAdd' },
      { decl: 'readonly price: number', change: 'roAdd' },
      { decl: 'readonly description?: string | undefined', change: 'roAdd' },
    ],
    summary: 'Alle Eigenschaften werden readonly. Optional bleibt optional.',
  },
  pick: {
    label: "Pick: 'name' | 'price'",
    expr: "Pick<Product, 'name' | 'price'>",
    rows: [removed(0), BASE[1], BASE[2], removed(3)],
    summary: 'Pick behält nur die genannten Schlüssel. Alles andere fällt weg.',
  },
  omit: {
    label: "Omit: 'id'",
    expr: "Omit<Product, 'id'>",
    rows: [removed(0), BASE[1], BASE[2], { decl: 'description?: string | undefined', change: 'same' }],
    summary: 'Omit entfernt die genannten Schlüssel und behält den Rest mit seinen Modifikatoren.',
  },
  partialOmit: {
    label: "Partial<Omit<…, 'id'>>",
    expr: "Partial<Omit<Product, 'id'>>",
    rows: [
      removed(0),
      { decl: 'name?: string | undefined', change: 'optAdd' },
      { decl: 'price?: number | undefined', change: 'optAdd' },
      { decl: 'description?: string | undefined', change: 'same' },
    ],
    summary: 'Von innen nach außen: Omit entfernt id, Partial macht den Rest optional.',
  },
  omitTypo: {
    label: "Omit: 'idd' (Tippfehler)",
    expr: "Omit<Product, 'idd'>",
    rows: [BASE[0], BASE[1], BASE[2], { decl: 'description?: string | undefined', change: 'same' }],
    summary: "Kein Fehler, aber auch nichts entfernt: 'idd' gibt es nicht, also fehlt nichts.",
  },
};

const UTIL_OPTIONS = (Object.keys(UTILS) as UtilId[]).map((id) => ({ value: id, label: UTILS[id].label }));

export function UtilityExplorerPlayground() {
  const [utilId, setUtilId] = useState<UtilId>('partial');
  const util = UTILS[utilId];

  return (
    <div className="tsuo-mini">
      <Playground
        title="Was ändert der Utility Type?"
        task={<p>Utility Type wählen: Was kommt dazu, was fällt weg, was ändert sich?</p>}
        onReset={() => setUtilId('partial')}
        controls={
          <div className="tsuo-ctl">
            <Select label="Utility Type" value={utilId} options={UTIL_OPTIONS} onChange={setUtilId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsuo-split">
            <pre className="tsuo-code" aria-label="Code">
              <code>
                <span className="tsuo-kw">interface</span> Product {'{'} readonly id: number; name: string; price: number; description?: string {'}'}
                {'\n'}
                <span className="tsuo-kw">type</span> Result = <span className="tsuo-new">{util.expr}</span>;
              </code>
            </pre>
            <ul className="tsuo-rows" aria-label="Eigenschaften von Result">
              {util.rows.map((row, i) => (
                <li key={i} className="tsuo-row" data-change={row.change}>
                  <code className="tsuo-decl">{row.change === 'removed' ? <s>{row.decl}</s> : row.decl}</code>
                  <span className="tsuo-tag">{CHANGE_LABEL[row.change]}</span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p>{util.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. PublicUser: Pick oder Omit                                                               */
/* ------------------------------------------------------------------------------------------ */

type VariantId = 'pick' | 'omit' | 'typo';

const VARIANTS: Record<VariantId, { label: string; expr: string }> = {
  pick: { label: 'Pick', expr: "Pick<User, 'id' | 'fullName' | 'email' | 'role'>" },
  omit: { label: 'Omit', expr: "Omit<User, 'passwordHash'>" },
  typo: { label: 'Omit, Tippfehler', expr: "Omit<User, 'passwordHsh'>" },
};

const VARIANT_OPTIONS = (Object.keys(VARIANTS) as VariantId[]).map((id) => ({ value: id, label: VARIANTS[id].label }));

const SECRET = new Set(['passwordHash', 'resetToken']);

function publicKeys(variant: VariantId, withToken: boolean): string[] {
  const keys = ['id', 'fullName', 'email', 'role'];
  if (variant === 'pick') return keys;
  if (variant === 'typo') keys.push('passwordHash');
  if (withToken) keys.push('resetToken');
  return keys;
}

function publicSummary(variant: VariantId, withToken: boolean): string {
  if (variant === 'pick') {
    return withToken
      ? 'Pick ist eine Positivliste: resetToken bleibt draußen, bis du ihn ausdrücklich aufnimmst.'
      : 'Pick nimmt genau die vier genannten Felder.';
  }
  if (variant === 'omit') {
    return withToken
      ? 'Omit ist eine Negativliste: Jedes neue Feld kommt automatisch mit, auch resetToken.'
      : 'Omit nimmt alles außer passwordHash. Passt, solange User so bleibt.';
  }
  return "Kein Fehler: 'passwordHsh' gibt es nicht, Omit entfernt nichts. Der Hash bleibt im Typ.";
}

export function PublicUserPlayground() {
  const [variant, setVariant] = useState<VariantId>('omit');
  const [withToken, setWithToken] = useState(false);
  const keys = publicKeys(variant, withToken);
  const leaks = keys.filter((k) => SECRET.has(k));

  return (
    <div className="tsuo-mini">
      <Playground
        title="Pick oder Omit?"
        task={<p>Variante wählen, Feld ergänzen: Was steht in PublicUser?</p>}
        onReset={() => {
          setVariant('omit');
          setWithToken(false);
        }}
        controls={
          <div className="tsuo-ctl">
            <Segmented label="PublicUser mit" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
            <Toggle label="User bekommt resetToken" checked={withToken} onChange={setWithToken} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsuo-split">
            <pre className="tsuo-code" aria-label="Code">
              <code>
                <span className="tsuo-kw">interface</span> User {'{'} id: number; fullName: string; email: string; role: Role; passwordHash: string;
                {withToken ? (
                  <>
                    {' '}
                    <span className="tsuo-new">resetToken: string;</span>
                  </>
                ) : null}
                {' }'}
                {'\n'}
                <span className="tsuo-kw">type</span> PublicUser = <span className="tsuo-new">{VARIANTS[variant].expr}</span>;
              </code>
            </pre>
            <div className="tsuo-pane" data-state={leaks.length ? 'bad' : 'ok'}>
              <p className="tsuo-pane-head">Eigenschaften von PublicUser</p>
              <ul className="tsuo-keys">
                {keys.map((k) => (
                  <li key={k} className="tsuo-key" data-secret={SECRET.has(k) ? 'yes' : undefined}>
                    <code>{k}</code>
                    {SECRET.has(k) ? <span className="tsuo-tag">geheim</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{publicSummary(variant, withToken)}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Statustabelle mit Record                                                                 */
/* ------------------------------------------------------------------------------------------ */

type TableId = 'record' | 'partial' | 'string';

const TABLES: Record<TableId, { label: string; expr: string }> = {
  record: { label: 'Record<OrderStatus, string>', expr: 'Record<OrderStatus, string>' },
  partial: { label: 'Partial<Record<…>>', expr: 'Partial<Record<OrderStatus, string>>' },
  string: { label: 'Record<string, string>', expr: 'Record<string, string>' },
};

const TABLE_OPTIONS = (Object.keys(TABLES) as TableId[]).map((id) => ({ value: id, label: TABLES[id].label }));

const MISSING_REFUNDED =
  "TS2741: Property 'refunded' is missing in type '{ open: string; … }' but required in type 'Record<OrderStatus, string>'.";

function tableSummary(table: TableId, refunded: boolean): string {
  if (table === 'record') {
    return refunded
      ? 'Der Compiler zeigt die Tabelle, der der neue Status fehlt.'
      : 'Jeder Status hat einen Eintrag, das Lesen liefert immer string.';
  }
  if (table === 'partial') {
    return refunded
      ? 'Kein Fehler: Einträge dürfen fehlen. Dafür musst du undefined behandeln.'
      : 'Einträge dürfen fehlen, deshalb liefert das Lesen string | undefined.';
  }
  return refunded
    ? "Kein Fehler, Typ string. Zur Laufzeit ist labels['refunded'] aber undefined."
    : 'Jeder String ist als Schlüssel erlaubt. Ob ein Status fehlt, prüft niemand.';
}

export function StatusTablePlayground() {
  const [table, setTable] = useState<TableId>('record');
  const [refunded, setRefunded] = useState(false);
  const err = table === 'record' && refunded ? MISSING_REFUNDED : null;
  const labelType = table === 'partial' ? 'string | undefined' : 'string';

  return (
    <div className="tsuo-mini">
      <Playground
        title="Fehlt ein Status?"
        task={<p>Tabelle wählen, Status ergänzen: Wer bemerkt die Lücke?</p>}
        onReset={() => {
          setTable('record');
          setRefunded(false);
        }}
        controls={
          <div className="tsuo-ctl">
            <Select label="Tabellentyp" value={table} options={TABLE_OPTIONS} onChange={setTable} />
            <Toggle label="Neuer Status 'refunded'" checked={refunded} onChange={setRefunded} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsuo-split">
            <pre className="tsuo-code" aria-label="Code">
              <code>
                <span className="tsuo-kw">type</span> OrderStatus = &apos;open&apos; | &apos;paid&apos; | &apos;shipped&apos; | &apos;cancelled&apos;
                {refunded ? (
                  <>
                    {' '}
                    <span className="tsuo-new">| &apos;refunded&apos;</span>
                  </>
                ) : null}
                ;{'\n'}
                <span className="tsuo-kw">const</span> labels: <span className="tsuo-new">{TABLES[table].expr}</span> = {'{'} open: &apos;…&apos;, paid: &apos;…&apos;, shipped: &apos;…&apos;, cancelled: &apos;…&apos; {'}'};
              </code>
            </pre>
            <div className="tsuo-pane" data-state={err ? 'bad' : 'ok'}>
              <p className="tsuo-pane-head">Compile Time (tsc)</p>
              <p className="tsuo-msg">
                {err ?? 'kein Fehler'}
                {' · Lesen: '}
                <code>{labelType}</code>
              </p>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{tableSummary(table, refunded)}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
