'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-formulare-datenmodelle.css';

/*
 * Zwei kleine Demos für typescript/formulare-datenmodelle (Shop: Checkout-Adresse, Produkt im Admin-Bereich).
 * Hier läuft weder ein Compiler noch Zod. Die Formularwerte liest die Demo mit einem echten FormData aus.
 * Die Prüfung ist in JavaScript nachgebaut und entspricht dem Schema der Lektion (trim + min 2, /^\d{4,5}$/,
 * DE | AT | CH, dieselben Meldungen; mit Zod 4.6.7 in Node gegengeprüft). Alle angezeigten Typen stammen aus
 * Twoslash-Blöcken der Lektion (TypeScript 6.0.3) und sind mit tsc 7.1.2 gegengeprüft.
 * Eingaben der Besucher werden nur als Text gelesen und angezeigt, nie ausgeführt.
 */

type Tone = 'ok' | 'bad' | 'info';

/* ------------------------------------------------------------------------------------------ */
/* 1. Vom Formular zum geprüften Objekt                                                         */
/* ------------------------------------------------------------------------------------------ */

type Field = 'fullName' | 'zip' | 'country';
type Raw = Record<Field, string>;
type Step = 'raw' | 'check' | 'result';

const FIELDS: Field[] = ['fullName', 'zip', 'country'];
const DEFAULT_RAW: Raw = { fullName: 'A', zip: '01067', country: 'FR' };

const MESSAGES: Record<Field, string> = {
  fullName: 'Bitte gib deinen Namen an.',
  zip: 'Die PLZ hat 4 oder 5 Ziffern.',
  country: 'Nur DE, AT oder CH.',
};

const RULES: Record<Field, string> = {
  fullName: 'min. 2 Zeichen  ',
  zip: '4 oder 5 Ziffern',
  country: 'DE, AT oder CH  ',
};

const STEP_OPTIONS: { value: Step; label: string }[] = [
  { value: 'raw', label: 'Roh' },
  { value: 'check', label: 'Prüfen' },
  { value: 'result', label: 'Ergebnis' },
];

function validity(raw: Raw): Record<Field, boolean> {
  return {
    fullName: raw.fullName.trim().length >= 2,
    zip: /^\d{4,5}$/.test(raw.zip),
    country: raw.country === 'DE' || raw.country === 'AT' || raw.country === 'CH',
  };
}

/** Lange Eingaben für die Anzeige kürzen, damit der Codebereich schmal bleibt */
function show(value: string): string {
  const short = value.length > 22 ? `${value.slice(0, 21)}…` : value;
  return JSON.stringify(short);
}

function readForm(form: HTMLFormElement): Raw {
  const formData = new FormData(form);
  const text = (name: Field) => {
    const value = formData.get(name);
    return typeof value === 'string' ? value : '';
  };
  return { fullName: text('fullName'), zip: text('zip'), country: text('country') };
}

export function FormularPruefungPlayground() {
  const [raw, setRaw] = useState<Raw>(DEFAULT_RAW);
  const [step, setStep] = useState<Step>('raw');
  const [formKey, setFormKey] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  const ok = validity(raw);
  const invalid = FIELDS.filter((f) => !ok[f]);
  const valid = invalid.length === 0;

  const update = () => {
    if (formRef.current) setRaw(readForm(formRef.current));
  };
  const onSubmit = (e: FormEvent) => e.preventDefault();

  let code: string;
  let tone: Tone;
  let summary: string;
  if (step === 'raw') {
    code = [
      `get('fullName') → ${show(raw.fullName)}`,
      `get('zip')      → ${show(raw.zip)}`,
      `get('country')  → ${show(raw.country)}`,
    ].join('\n');
    tone = 'info';
    summary = 'Nur Strings, Typ: FormDataEntryValue | null';
  } else if (step === 'check') {
    code = FIELDS.map((f) => `${f.padEnd(9)} ${RULES[f]}  ${ok[f] ? '✓' : '✗'}`).join('\n');
    tone = valid ? 'ok' : 'bad';
    summary = valid ? 'Alle 3 Felder gültig.' : `${invalid.length} von 3 Feldern ungültig.`;
  } else if (valid) {
    code = [
      'address: CheckoutAddress = {',
      `  fullName: ${show(raw.fullName.trim())},`,
      `  zip: ${show(raw.zip)},`,
      `  country: ${show(raw.country)},`,
      '}',
    ].join('\n');
    tone = 'ok';
    summary = 'success: true, Typ: CheckoutAddress';
  } else {
    code = ['errors: FormErrors<CheckoutAddress> = {', ...invalid.map((f) => `  ${f}: ${JSON.stringify(MESSAGES[f])},`), '}'].join('\n');
    tone = 'bad';
    summary = 'success: false, Typ: FormErrors<CheckoutAddress>';
  }

  return (
    <div className="tfd-mini">
      <Playground
        title="Vom Formular zum geprüften Objekt"
        task={<p>Füll die Felder aus und geh die drei Schritte durch.</p>}
        onReset={() => {
          setRaw(DEFAULT_RAW);
          setStep('raw');
          setFormKey((k) => k + 1);
        }}
        controls={
          <>
            <form key={formKey} ref={formRef} className="tfd-form" onChange={update} onSubmit={onSubmit} aria-label="Lieferadresse">
              <div className="tfd-wide">
                <label htmlFor={`${id}-n`}>Name</label>
                <input id={`${id}-n`} className="tfd-input" name="fullName" defaultValue={DEFAULT_RAW.fullName} autoComplete="off" />
              </div>
              <div>
                <label htmlFor={`${id}-z`}>PLZ</label>
                <input id={`${id}-z`} className="tfd-input" name="zip" inputMode="numeric" defaultValue={DEFAULT_RAW.zip} autoComplete="off" />
              </div>
              <div>
                <label htmlFor={`${id}-c`}>Land</label>
                <select id={`${id}-c`} className="tfd-input" name="country" defaultValue={DEFAULT_RAW.country}>
                  <option value="DE">DE</option>
                  <option value="AT">AT</option>
                  <option value="CH">CH</option>
                  <option value="FR">FR</option>
                </select>
              </div>
            </form>
            <Segmented label="Schritt" value={step} options={STEP_OPTIONS} onChange={setStep} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tfd-code" aria-label="Zwischenstand" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <p role="status" className="tfd-verdict" data-tone={tone}>
            {summary}
          </p>
        }
        note={<>Modell: Prüfung nachgebaut, Typen geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ein Produkt, drei Modelle                                                                 */
/* ------------------------------------------------------------------------------------------ */

type ModelId = 'form' | 'dto' | 'domain';
type FieldId = 'id' | 'price' | 'createdAt' | 'description';

const MODEL_OPTIONS: { value: ModelId; label: string }[] = [
  { value: 'form', label: 'Formular' },
  { value: 'dto', label: 'DTO' },
  { value: 'domain', label: 'Domain' },
];

const FIELD_OPTIONS: { value: FieldId; label: string }[] = [
  { value: 'price', label: 'Preis' },
  { value: 'createdAt', label: 'Erstellt am' },
  { value: 'description', label: 'Beschreibung (leer)' },
  { value: 'id', label: 'id' },
];

interface Cell {
  code: string;
  /** Typ der Eigenschaft im jeweiligen Modell (aus den Interfaces der Lektion) */
  type: string;
  why: string;
}

const CELLS: Record<FieldId, Record<ModelId, Cell>> = {
  price: {
    form: { code: 'price: "12.99"', type: 'string', why: 'So wie im Eingabefeld, in Euro.' },
    dto: { code: 'priceCents: 1299', type: 'number', why: 'Ganze Cent, keine Rundungsfehler.' },
    domain: { code: 'price: { cents: 1299, currency: "EUR" }', type: 'Money', why: 'Betrag mit Währung, angezeigt als 12,99 €.' },
  },
  createdAt: {
    form: { code: '// kein Feld', type: '–', why: 'Das Datum setzt der Server beim Anlegen.' },
    dto: { code: 'createdAt: "2026-12-01T09:30:00.000Z"', type: 'string', why: 'JSON kennt kein Date, also ein ISO-String.' },
    domain: { code: 'createdAt: new Date(\n  "2026-12-01T09:30:00.000Z")', type: 'Date', why: "toLocaleDateString('de-DE') ergibt 1.12.2026." },
  },
  description: {
    form: { code: 'description: ""', type: 'string', why: 'Ein leeres Feld liefert einen leeren String.' },
    dto: { code: 'description: null', type: 'string | null', why: 'JSON kennt kein undefined, also null.' },
    domain: { code: '// description fehlt', type: 'string | undefined', why: 'Optionales Feld, fehlt, wenn es leer ist.' },
  },
  id: {
    form: { code: '// kein Feld', type: '–', why: 'Ein neues Produkt hat noch keine id.' },
    dto: { code: 'id: 3', type: 'number', why: 'Vergibt der Server.' },
    domain: { code: 'id: 3', type: 'number', why: 'Unverändert aus dem DTO übernommen.' },
  },
};

const MAPPER: Record<ModelId, string> = {
  form: 'toProductCreateDto(form) → DTO',
  dto: 'JSON über die Leitung',
  domain: 'toProduct(dto) → Domain',
};

export function DreiModellePlayground() {
  const [model, setModel] = useState<ModelId>('dto');
  const [field, setField] = useState<FieldId>('price');
  const cell = CELLS[field][model];

  return (
    <div className="tfd-mini">
      <Playground
        title="Ein Produkt, drei Modelle"
        task={<p>Wähle ein Feld und ein Modell.</p>}
        onReset={() => {
          setModel('dto');
          setField('price');
        }}
        controls={
          <>
            <Segmented label="Modell" value={model} options={MODEL_OPTIONS} onChange={setModel} />
            <Select label="Feld" value={field} options={FIELD_OPTIONS} onChange={setField} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tfd-code" aria-label="Wert im Modell" tabIndex={0}>
            <code>{cell.code}</code>
          </pre>
        }
        result={
          <div role="status" className="tfd-result">
            <p>
              Typ: <code className="tfd-type">{cell.type}</code>
            </p>
            <p className="tfd-small">
              {cell.why} <span className="tfd-muted">({MAPPER[model]})</span>
            </p>
          </div>
        }
        note={<>Modell: Werte aus den Beispielen der Lektion, Typen aus den Interfaces mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
