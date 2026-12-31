'use client';

import { useState, type ReactNode } from 'react';
import { z } from 'zod';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-contract-tests.css';

// Zwei Demos zur Lektion „Verträge zwischen Frontend und Backend“. Die Schemas laufen wirklich mit zod,
// auch die Meldungen kommen von dort. Nachgebaut sind nur die Testanzeige und das Backend.

const NOTE = {
  label: 'Hinweis',
  content: (
    <p className="tcon-note">
      Vereinfachtes Modell: Die Testanzeige ist nachgebaut, und es geht kein Request ins Netz. Das Schema prüft hier wirklich mit zod.
    </p>
  ),
};

type Fields = Record<string, unknown>;

/** Wie cartTotal im Shop, nur ohne geprüfte Typen: So rechnet die App mit dem, was ankommt */
const total = (items: Fields[], priceKey: string) => items.reduce((sum, item) => sum + Number(item[priceKey]) * Number(item.quantity), 0);

const euro = (cents: number) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;

/** Erster Befund von zod in einer Zeile, sonst undefined */
function firstIssue(schema: z.ZodType, data: unknown): string | undefined {
  const result = schema.safeParse(data);
  if (result.success) return undefined;
  const { message, path } = result.error.issues[0];
  const at = path.map((part) => (typeof part === 'number' ? `[${part}]` : `.${String(part)}`)).join('');
  return `${message} → at ${at}`;
}

const row = (name: string, message?: string): TestCase => ({ name, status: message ? 'fail' : 'pass', message });

/** Antwort als JSON ohne id und name, die sich nie ändern. Geänderte Felder sind unterstrichen. */
function Answer({ item, changed }: { item: Fields; changed: readonly string[] }) {
  const entries = Object.entries(item).filter(([key]) => key !== 'id' && key !== 'name');
  return (
    <pre className="tcon-json">
      <span className="tcon-label">Echte Antwort: </span>
      <code>
        {'[{ …, '}
        {entries.map(([key, value], i) => {
          const text = `"${key}": ${JSON.stringify(value)}`;
          return (
            <span key={key}>
              {changed.includes(key) ? <mark>{text}</mark> : text}
              {i < entries.length - 1 && ', '}
            </span>
          );
        })}
        {' }]'}
      </code>
    </pre>
  );
}

/* ---------- 1. Was merkt das Schema? ---------- */

const shape = { id: z.int(), name: z.string(), price: z.int(), quantity: z.int() };
const CartSchema = z.array(z.object(shape));
const StrictCartSchema = z.array(z.strictObject(shape));

const mug = { id: 7, name: 'Mug', price: 1299, quantity: 2 };
const EXPECTED = 2598;

type ChangeId = 'none' | 'renamed' | 'text' | 'extra' | 'net';

interface Change {
  label: string;
  item: Fields;
  changed: string[];
  text: ReactNode;
  /** Falls das strenge Schema anders urteilt */
  strictText?: ReactNode;
}

const CHANGES: Record<ChangeId, Change> = {
  none: { label: 'Nichts', item: mug, changed: [], text: <>Mock und echte Antwort sehen gleich aus. Beide Tests sind zu Recht grün.</> },
  renamed: {
    label: 'price heißt priceCents',
    item: { id: 7, name: 'Mug', priceCents: 1299, quantity: 2 },
    changed: ['priceCents'],
    text: <>Nur das Schema merkt es. Es nennt das fehlende Feld.</>,
  },
  text: {
    label: 'price kommt als Text',
    item: { ...mug, price: '12.99' },
    changed: ['price'],
    text: <>Die App rechnet mit 12,99 Cent weiter, ohne Fehlermeldung.</>,
  },
  extra: {
    label: 'Neues Feld currency',
    item: { ...mug, currency: 'EUR' },
    changed: ['currency'],
    text: <>Die App liest das Feld nicht, also stört es niemanden.</>,
    strictText: <>Fehlalarm: Die App liest das neue Feld gar nicht.</>,
  },
  net: {
    label: 'price jetzt ohne Steuer',
    item: { ...mug, price: 1092 },
    changed: ['price'],
    text: <>Die Form stimmt, die Bedeutung nicht. Das sieht kein Schema.</>,
  },
};

const CHANGE_OPTIONS = (Object.keys(CHANGES) as ChangeId[]).map((value) => ({ value, label: CHANGES[value].label }));

const SCHEMA_CODE = `const CartSchema = z.array(
  z.object({   // streng: z.strictObject
    id: z.int(),
    name: z.string(),
    price: z.int(),
    quantity: z.int(),
  }),
);`;

export function SchemaPruefungDemo() {
  const [id, setId] = useState<ChangeId>('none');
  const [strict, setStrict] = useState(false);
  const change = CHANGES[id];
  const sum = total([change.item], 'price');
  return (
    <MiniPlayground
      title="Was merkt das Schema?"
      task="Ändere die Antwort. Welcher Test merkt es?"
      onReset={() => {
        setId('none');
        setStrict(false);
      }}
      controls={
        <>
          <Select label="Änderung im Backend" value={id} options={CHANGE_OPTIONS} onChange={setId} />
          <Toggle label="Unbekannte Felder verbieten" checked={strict} onChange={setStrict} />
        </>
      }
      result={strict && change.strictText ? change.strictText : change.text}
      details={[{ label: 'Schema', content: <MiniCode lang="text" code={SCHEMA_CODE} label="Das Schema" /> }, NOTE]}
    >
      <Answer item={change.item} changed={change.changed} />
      <TestReport
        tests={[
          row('sums the cart (mock)', total([mug], 'price') === EXPECTED ? undefined : 'wrong sum'),
          row('real cart matches the schema', firstIssue(strict ? StrictCartSchema : CartSchema, [change.item])),
        ]}
      />
      <Facts items={[{ label: 'Summe in der App', value: `${euro(sum)}${sum === EXPECTED ? '' : ' (falsch)'}`, tone: sum === EXPECTED ? 'good' : 'bad' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Umbenennen, ohne dass etwas bricht ---------- */

type Backend = 'old' | 'both' | 'new';
type PriceKey = 'price' | 'priceCents';

const BACKENDS: Record<Backend, Fields> = {
  old: mug,
  both: { id: 7, name: 'Mug', price: 1299, priceCents: 1299, quantity: 2 },
  new: { id: 7, name: 'Mug', priceCents: 1299, quantity: 2 },
};

const BACKEND_OPTIONS = [
  { value: 'old', label: 'price' },
  { value: 'both', label: 'beide' },
  { value: 'new', label: 'priceCents' },
] as const;

const SCHEMAS: Record<PriceKey, z.ZodType> = {
  price: CartSchema,
  priceCents: z.array(z.object({ id: z.int(), name: z.string(), priceCents: z.int(), quantity: z.int() })),
};

const STEP_TEXT: Record<Backend, Record<PriceKey, ReactNode>> = {
  old: {
    price: <>Ausgangspunkt: Beide sagen price.</>,
    priceCents: <>Zu früh: Das Backend kennt priceCents noch nicht.</>,
  },
  both: {
    price: <>Das Backend schickt beide Namen. Das Frontend kann in Ruhe umstellen.</>,
    priceCents: <>Liest kein altes Frontend mehr price, darf das Feld weg.</>,
  },
  new: {
    price: <>Zu früh: Das Frontend sucht noch price.</>,
    priceCents: <>Fertig. Über den Zwischenschritt „beide“ war die App nie kaputt.</>,
  },
};

export function UmbenennungDemo() {
  const [backend, setBackend] = useState<Backend>('old');
  const [migrated, setMigrated] = useState(false);
  const key: PriceKey = migrated ? 'priceCents' : 'price';
  const item = BACKENDS[backend];
  const issue = firstIssue(SCHEMAS[key], [item]);
  const mockSum = total([{ id: 7, name: 'Mug', [key]: 1299, quantity: 2 }], key);
  return (
    <MiniPlayground
      title="Ein Feld umbenennen"
      task="Stell beide Seiten um, ohne dass ein Test rot wird."
      onReset={() => {
        setBackend('old');
        setMigrated(false);
      }}
      controls={
        <>
          <Segmented label="Backend schickt" value={backend} options={BACKEND_OPTIONS} onChange={setBackend} />
          <Toggle label="Frontend liest priceCents" checked={migrated} onChange={setMigrated} />
        </>
      }
      result={STEP_TEXT[backend][key]}
      details={[{ label: 'Frontend', content: <p className="tcon-note">Stellst du das Frontend um, ändern sich Code, Schema und Mock zusammen. Deshalb bleibt der Test mit Mock immer grün.</p> }, NOTE]}
    >
      <Answer item={item} changed={Object.keys(item).filter((name) => name.startsWith('price'))} />
      <TestReport tests={[row('sums the cart (mock)', mockSum === EXPECTED ? undefined : 'wrong sum'), row('real cart matches the schema', issue)]} />
      <Facts items={[{ label: 'In der App', value: issue ? 'Warenkorb lädt nicht' : `Summe ${euro(total([item], key))}`, tone: issue ? 'bad' : 'good' }]} />
    </MiniPlayground>
  );
}
