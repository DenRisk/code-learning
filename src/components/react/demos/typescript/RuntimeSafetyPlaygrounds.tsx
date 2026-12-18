'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-runtime-safety.css';

/*
 * Drei kleine Demos für typescript/runtime-safety (Shop: Daten von außen prüfen).
 * Hier läuft weder ein Compiler noch Zod. Alle angezeigten Typen sind mit dem echten Compiler erzeugt
 * (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, strict, Dezember 2026; dieselben Blöcke stehen
 * in der Lektion). Alle Zod-Ergebnisse und Meldungen sind mit Zod 4.6.7 in Node ausgeführt und hier
 * fest eingetragen. Keine Eingaben der Besucher werden ausgeführt.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Typen mit dem Compiler und Zod-Ergebnisse mit Zod 4.6 geprüft.</>;

type Tone = 'ok' | 'bad';

/* ------------------------------------------------------------------------------------------ */
/* 1. Was der Typ sagt und was ankommt                                                         */
/* ------------------------------------------------------------------------------------------ */

type SourceId = 'api' | 'storage' | 'url' | 'form';

interface SourceInfo {
  label: string;
  code: string;
  /** Quick Info, geprüft mit dem Compiler */
  type: string;
  arrives: string;
  risk: string;
}

const SOURCES: Record<SourceId, SourceInfo> = {
  api: {
    label: 'API-Antwort',
    code: 'const body = response.json();',
    type: 'Promise<any>',
    arrives: 'jedes JSON, auch {"error": "not found"}',
    risk: 'any passt in jeden Typ. Der Compiler schweigt.',
  },
  storage: {
    label: 'localStorage',
    code: "const saved = localStorage.getItem('cart');",
    type: 'string | null',
    arrives: 'ein alter Stand, kaputtes JSON oder null',
    risk: 'JSON.parse macht daraus wieder any.',
  },
  url: {
    label: 'URL-Parameter',
    code: "const page = params.get('page');",
    type: 'string | null',
    arrives: "'2', 'abc', '-5' oder null",
    risk: "Number('abc') ist NaN, der Typ trotzdem number.",
  },
  form: {
    label: 'Formular',
    code: "const quantity = formData.get('quantity');",
    type: 'FormDataEntryValue | null',
    arrives: "ein String wie '3', eine Datei oder null",
    risk: 'Auch ein Zahlenfeld liefert einen String.',
  },
};

const SOURCE_OPTIONS = (Object.keys(SOURCES) as SourceId[]).map((id) => ({ value: id, label: SOURCES[id].label }));

export function QuellenPlayground() {
  const [id, setId] = useState<SourceId>('api');
  const s = SOURCES[id];

  return (
    <div className="trs-mini">
      <Playground
        title="Was der Typ sagt, was ankommt"
        task={<p>Wähle eine Quelle von außen.</p>}
        onReset={() => setId('api')}
        controls={<Select label="Quelle" value={id} options={SOURCE_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <pre className="trs-code" aria-label="Code" tabIndex={0}>
            <code>{s.code}</code>
          </pre>
        }
        result={
          <div role="status" className="trs-result">
            <p>
              Typ: <code className="trs-type">{s.type}</code>
            </p>
            <p className="trs-verdict" data-tone="bad">
              Kann ankommen: <span className="trs-plain">{s.arrives}</span>
            </p>
            <p className="trs-small">{s.risk}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Annotation, Guard oder Schema                                                            */
/* ------------------------------------------------------------------------------------------ */

type WayId = 'annotation' | 'guard' | 'zod';
type PayloadId = 'valid' | 'error' | 'idString' | 'extra';

const WAY_OPTIONS: { value: WayId; label: string }[] = [
  { value: 'annotation', label: 'Annotation' },
  { value: 'guard', label: 'Guard' },
  { value: 'zod', label: 'Zod' },
];

const PAYLOAD_OPTIONS: { value: PayloadId; label: string }[] = [
  { value: 'valid', label: 'gültiger Kunde' },
  { value: 'error', label: '{"error": "not found"}' },
  { value: 'idString', label: 'id als String "3"' },
  { value: 'extra', label: 'mit passwordHash' },
];

const WAY_CODE: Record<WayId, string> = {
  annotation: 'const user: User = body;\nshow(user.fullName.toUpperCase());',
  guard: 'const data: unknown = body;\nif (isUser(data)) show(data.fullName…);\nelse showNotice();',
  zod: 'const r = UserSchema.safeParse(body);\nif (r.success) show(r.data.fullName…);\nelse log(z.prettifyError(r.error));',
};

interface Outcome {
  tone: Tone;
  /** Erste Zeile: was passiert */
  out: string;
  why: string;
}

/** Laufzeitverhalten. Zod-Meldungen wörtlich aus Zod 4.6.7 (prettifyError, erste Meldung). */
const OUTCOMES: Record<WayId, Record<PayloadId, Outcome>> = {
  annotation: {
    valid: { tone: 'ok', out: 'zeigt "ADA LOVELACE"', why: 'Passt, aber nur weil der Server richtig geantwortet hat.' },
    error: { tone: 'bad', out: 'TypeError: fullName ist undefined', why: 'Der Compiler hielt user für einen User. Es kracht beim Zugriff.' },
    idString: { tone: 'bad', out: 'zeigt "ADA LOVELACE"', why: "Unbemerkt: user.id ist der String '3', user.id === 3 ist false." },
    extra: { tone: 'bad', out: 'zeigt "ADA LOVELACE"', why: 'passwordHash bleibt im Objekt und wird weitergereicht.' },
  },
  guard: {
    valid: { tone: 'ok', out: 'zeigt "ADA LOVELACE"', why: 'isUser liefert true, jedes Feld ist geprüft.' },
    error: { tone: 'ok', out: 'else-Zweig: Hinweis', why: 'isUser liefert false. Welches Feld fehlt, sagt der Guard nicht.' },
    idString: { tone: 'ok', out: 'else-Zweig: Hinweis', why: "typeof id === 'number' scheitert. Der Grund bleibt unbekannt." },
    extra: { tone: 'bad', out: 'zeigt "ADA LOVELACE"', why: 'isUser liefert true. passwordHash bleibt drin, ein Guard ändert nichts.' },
  },
  zod: {
    valid: { tone: 'ok', out: 'zeigt "ADA LOVELACE"', why: 'success: true, data ist eine geprüfte Kopie.' },
    error: { tone: 'ok', out: '✖ Invalid input: expected number, received undefined → at id', why: 'success: false, 4 Meldungen: id, fullName, email, role.' },
    idString: { tone: 'ok', out: '✖ Invalid input: expected number, received string → at id', why: 'success: false, genau eine Meldung mit Pfad.' },
    extra: { tone: 'ok', out: 'zeigt "ADA LOVELACE"', why: 'success: true. z.object hat passwordHash aus data entfernt.' },
  },
};

export function DreiWegePlayground() {
  const [way, setWay] = useState<WayId>('annotation');
  const [payload, setPayload] = useState<PayloadId>('error');
  const o = OUTCOMES[way][payload];

  return (
    <div className="trs-mini">
      <Playground
        title="Annotation, Guard oder Schema?"
        task={
          <p>
            <code>body = await res.json()</code>. Der Build meldet nichts.
          </p>
        }
        onReset={() => {
          setWay('annotation');
          setPayload('error');
        }}
        controls={
          <>
            <Segmented label="Weg" value={way} options={WAY_OPTIONS} onChange={setWay} />
            <Select label="Antwort vom Server" value={payload} options={PAYLOAD_OPTIONS} onChange={setPayload} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="trs-code" aria-label="Code" tabIndex={0}>
            <code>{WAY_CODE[way]}</code>
          </pre>
        }
        result={
          <div role="status" className="trs-result">
            <p className="trs-verdict" data-tone={o.tone}>
              <span className="sr-only">{o.tone === 'ok' ? 'Sicher behandelt: ' : 'Problem: '}</span>
              <code className="trs-type">{o.out}</code>
            </p>
            <p className="trs-small">{o.why}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Seitenzahl aus der URL                                                                    */
/* ------------------------------------------------------------------------------------------ */

type SchemaId = 'number' | 'coerce' | 'page';
type UrlId = 'two' | 'empty' | 'abc' | 'dec' | 'missing';

const SCHEMA_OPTIONS: { value: SchemaId; label: string }[] = [
  { value: 'number', label: 'number()' },
  { value: 'coerce', label: 'coerce' },
  { value: 'page', label: '+ int().min(1)' },
];

const SCHEMA_CODE: Record<SchemaId, string> = {
  number: 'z.number()',
  coerce: 'z.coerce.number()',
  page: 'z.coerce.number().int().min(1)',
};

const URLS: Record<UrlId, { label: string; raw: string }> = {
  two: { label: '?page=2', raw: "'2'" },
  empty: { label: '?page=', raw: "''" },
  abc: { label: '?page=abc', raw: "'abc'" },
  dec: { label: '?page=2.5', raw: "'2.5'" },
  missing: { label: 'ohne page', raw: 'null' },
};

const URL_OPTIONS = (Object.keys(URLS) as UrlId[]).map((id) => ({ value: id, label: URLS[id].label }));

/** safeParse-Ergebnisse, ausgeführt mit Zod 4.6.7 */
const PARSED: Record<SchemaId, Record<UrlId, Outcome>> = {
  number: {
    two: { tone: 'bad', out: 'expected number, received string', why: 'URL-Werte sind Strings. z.number() wandelt nicht um.' },
    empty: { tone: 'bad', out: 'expected number, received string', why: 'Jeder Wert aus der URL scheitert so.' },
    abc: { tone: 'bad', out: 'expected number, received string', why: 'Jeder Wert aus der URL scheitert so.' },
    dec: { tone: 'bad', out: 'expected number, received string', why: 'Jeder Wert aus der URL scheitert so.' },
    missing: { tone: 'bad', out: 'expected number, received null', why: 'get liefert null, wenn page fehlt.' },
  },
  coerce: {
    two: { tone: 'ok', out: 'success: true, data: 2', why: "Number('2') ist 2." },
    empty: { tone: 'bad', out: 'success: true, data: 0', why: "Number('') ist 0. Seite 0 gibt es nicht." },
    abc: { tone: 'ok', out: 'expected number, received NaN', why: "Number('abc') ist NaN, das lehnt Zod ab." },
    dec: { tone: 'bad', out: 'success: true, data: 2.5', why: 'Eine halbe Seite. Ohne .int() geht das durch.' },
    missing: { tone: 'bad', out: 'success: true, data: 0', why: 'Number(null) ist 0.' },
  },
  page: {
    two: { tone: 'ok', out: 'success: true, data: 2', why: 'Umgewandelt und geprüft.' },
    empty: { tone: 'ok', out: 'Too small: expected number to be >=1', why: "Number('') ist 0, .min(1) lehnt ab." },
    abc: { tone: 'ok', out: 'expected number, received NaN', why: "Number('abc') ist NaN." },
    dec: { tone: 'ok', out: 'expected int, received number', why: '.int() verlangt eine ganze Zahl.' },
    missing: { tone: 'ok', out: 'Too small: expected number to be >=1', why: "Number(null) ist 0. Besser: ?? '1' für Seite 1." },
  },
};

export function CoercePlayground() {
  const [schema, setSchema] = useState<SchemaId>('coerce');
  const [url, setUrl] = useState<UrlId>('empty');
  const o = PARSED[schema][url];

  return (
    <div className="trs-mini">
      <Playground
        title="Seitenzahl aus der URL"
        task={<p>Was macht das Schema aus dem String?</p>}
        onReset={() => {
          setSchema('coerce');
          setUrl('empty');
        }}
        controls={
          <>
            <Segmented label="Schema" value={schema} options={SCHEMA_OPTIONS} onChange={setSchema} />
            <Select label="Adresse" value={url} options={URL_OPTIONS} onChange={setUrl} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="trs-code" aria-label="Code" tabIndex={0}>
            <code>{`const raw = params.get('page'); // ${URLS[url].raw}\n${SCHEMA_CODE[schema]}\n  .safeParse(raw);`}</code>
          </pre>
        }
        result={
          <div role="status" className="trs-result">
            <p className="trs-verdict" data-tone={o.tone}>
              <span className="sr-only">{o.tone === 'ok' ? 'Sinnvoll: ' : 'Problem: '}</span>
              <code className="trs-type">{o.out}</code>
            </p>
            <p className="trs-small">{o.why}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
