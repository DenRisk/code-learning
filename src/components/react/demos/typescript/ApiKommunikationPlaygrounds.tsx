'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-api-kommunikation.css';

/*
 * Zwei kleine Demos für typescript/api-kommunikation (Shop: Produkt laden, unvollständige Daten).
 * Es gibt keine echten Netzwerkaufrufe: Der „Server“ ist eine feste Tabelle in dieser Datei.
 * Alle Ergebnisse wurden vorher wirklich ausgeführt: Node 24.16 mit fetch gegen einen lokalen
 * Testserver und Zod 4.6.7 (Dezember 2026). Die angezeigten Typen sind mit dem Compiler geprüft
 * (Twoslash-Blöcke in der Lektion, TypeScript 6.0.3 und tsc 7.1.2). Keine Eingaben werden ausgeführt.
 */

const MODEL_NOTE = <>Modell: simulierter Server, Ergebnisse in Node 24 und mit Zod 4.6 ausgeführt, Typen mit dem Compiler geprüft.</>;

type Tone = 'ok' | 'bad';

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Ebene fängt den Fehler?                                                           */
/* ------------------------------------------------------------------------------------------ */

type ReplyId = 'ok' | 'notFound' | 'serverError' | 'html' | 'shape' | 'network';
type ClientId = 'naive' | 'checked';
/** pass = durchlaufen, stop = hier bleibt der Fehler hängen, skip = gibt es in diesem Client nicht, idle = nicht erreicht */
type StepState = 'pass' | 'stop' | 'skip' | 'idle';

const REPLIES: { value: ReplyId; label: string }[] = [
  { value: 'ok', label: '200 mit Produkt' },
  { value: 'notFound', label: '404 {"error": …}' },
  { value: 'serverError', label: '500 mit HTML-Seite' },
  { value: 'html', label: '200 mit HTML statt JSON' },
  { value: 'shape', label: '200, id als String, ohne price' },
  { value: 'network', label: 'Netzwerkfehler' },
];

const CLIENTS: { value: ClientId; label: string }[] = [
  { value: 'naive', label: 'get<T>' },
  { value: 'checked', label: 'fetchJson' },
];

const CLIENT_CODE: Record<ClientId, string> = {
  naive: "const p = await get<Product>('/api/products/3');",
  checked: "const r = await fetchJson('/api/products/3', ProductSchema);",
};

const CLIENT_TYPE: Record<ClientId, string> = {
  naive: 'Product',
  checked: 'ApiResult<Product>',
};

const STEPS = ['fetch', 'res.ok', 'json()', 'Schema'] as const;

interface Outcome {
  tone: Tone;
  steps: [StepState, StepState, StepState, StepState];
  value: string;
  why: string;
}

const OUTCOMES: Record<ClientId, Record<ReplyId, Outcome>> = {
  naive: {
    ok: { tone: 'ok', steps: ['pass', 'skip', 'pass', 'skip'], value: "{ id: 3, name: 'Kaffeetasse', price: 1299 }", why: 'Passt, weil der Server richtig geantwortet hat.' },
    notFound: { tone: 'bad', steps: ['pass', 'skip', 'pass', 'skip'], value: "{ error: 'not found' }", why: 'Gilt als Product. p.name.toUpperCase() wirft später einen TypeError.' },
    serverError: { tone: 'bad', steps: ['pass', 'skip', 'stop', 'idle'], value: "wirft SyntaxError: Unexpected token '<' …", why: 'Der Status 500 geht verloren.' },
    html: { tone: 'bad', steps: ['pass', 'skip', 'stop', 'idle'], value: "wirft SyntaxError: Unexpected token '<' …", why: 'Der Aufrufer muss wissen, dass get wirft.' },
    shape: { tone: 'bad', steps: ['pass', 'skip', 'pass', 'skip'], value: "{ id: '3', name: 'Kaffeetasse' }", why: 'Gilt als Product. price ist undefined, id ist ein String.' },
    network: { tone: 'bad', steps: ['stop', 'idle', 'idle', 'idle'], value: 'wirft TypeError: fetch failed', why: 'Text aus Node 24, Browser formulieren ihn anders.' },
  },
  checked: {
    ok: { tone: 'ok', steps: ['pass', 'pass', 'pass', 'pass'], value: "{ ok: true, data: { id: 3, name: 'Kaffeetasse', price: 1299 } }", why: 'Alle vier Ebenen bestanden.' },
    notFound: { tone: 'ok', steps: ['pass', 'stop', 'idle', 'idle'], value: "{ ok: false, error: { kind: 'http', status: 404 } }", why: 'res.ok ist false, der Body wird gar nicht gelesen.' },
    serverError: { tone: 'ok', steps: ['pass', 'stop', 'idle', 'idle'], value: "{ ok: false, error: { kind: 'http', status: 500 } }", why: 'Erst res.ok, dann json(): Der Status bleibt erhalten.' },
    html: { tone: 'ok', steps: ['pass', 'pass', 'stop', 'idle'], value: "{ ok: false, error: { kind: 'parse' } }", why: 'res.json() lehnt mit SyntaxError ab, das catch macht daraus parse.' },
    shape: { tone: 'ok', steps: ['pass', 'pass', 'pass', 'stop'], value: "{ ok: false, error: { kind: 'validation', issues: [2 Meldungen] } }", why: 'safeParse: expected number, received string (id) und received undefined (price).' },
    network: { tone: 'ok', steps: ['stop', 'idle', 'idle', 'idle'], value: "{ ok: false, error: { kind: 'network', message: 'fetch failed' } }", why: 'fetch lehnt ab, das erste catch fängt es.' },
  },
};

const STEP_TEXT: Record<StepState, string> = {
  pass: 'bestanden',
  stop: 'hier gestoppt',
  skip: 'fehlt in diesem Client',
  idle: 'nicht erreicht',
};

export function SchichtenPlayground() {
  const [reply, setReply] = useState<ReplyId>('notFound');
  const [client, setClient] = useState<ClientId>('naive');
  const o = OUTCOMES[client][reply];

  return (
    <div className="tak-mini">
      <Playground
        title="Welche Ebene fängt den Fehler?"
        task={<p>Wähle eine Antwort des simulierten Servers.</p>}
        onReset={() => {
          setReply('notFound');
          setClient('naive');
        }}
        controls={
          <>
            <Select label="Antwort vom Server" value={reply} options={REPLIES} onChange={setReply} />
            <Segmented label="Client" value={client} options={CLIENTS} onChange={setClient} />
          </>
        }
        previewLabel="Modell"
        preview={
          <>
            <pre className="tak-code" aria-label="Code" tabIndex={0}>
              <code>{CLIENT_CODE[client]}</code>
            </pre>
            <ol className="tak-steps" aria-label="Ebenen">
              {STEPS.map((name, i) => (
                <li key={name} className="tak-step" data-state={o.steps[i]}>
                  <code>{name}</code>
                  <span className="sr-only">: {STEP_TEXT[o.steps[i]]}</span>
                </li>
              ))}
            </ol>
          </>
        }
        result={
          <div role="status" className="tak-result">
            <p>
              Typ: <code className="tak-type">{CLIENT_TYPE[client]}</code>
            </p>
            <p className="tak-verdict" data-tone={o.tone}>
              <span className="sr-only">{o.tone === 'ok' ? 'Sicher behandelt: ' : 'Problem: '}</span>
              <code className="tak-type">{o.value}</code>
            </p>
            <p className="tak-small">{o.why}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Fehlt, null oder Text?                                                                    */
/* ------------------------------------------------------------------------------------------ */

type JsonId = 'text' | 'missing' | 'null';
type VariantId = 'optional' | 'nullable' | 'nullish' | 'default' | 'nullishDefault';

const JSON_OPTIONS: { value: JsonId; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'missing', label: 'fehlt' },
  { value: 'null', label: 'null' },
];

const JSON_CODE: Record<JsonId, string> = {
  text: '{ "id": 3, "description": "Aus Steinzeug" }',
  missing: '{ "id": 3 }',
  null: '{ "id": 3, "description": null }',
};

const VARIANTS: Record<VariantId, { label: string; code: string; type: string }> = {
  optional: { label: '.optional()', code: 'z.string().optional()', type: 'description?: string | undefined' },
  nullable: { label: '.nullable()', code: 'z.string().nullable()', type: 'description: string | null' },
  nullish: { label: '.nullish()', code: 'z.string().nullish()', type: 'description?: string | null | undefined' },
  default: { label: ".default('')", code: "z.string().default('')", type: 'description: string' },
  nullishDefault: { label: ".nullish() + v ?? ''", code: "z.string().nullish()\n  .transform((v) => v ?? '')", type: 'description: string' },
};

const VARIANT_OPTIONS = (Object.keys(VARIANTS) as VariantId[]).map((id) => ({ value: id, label: VARIANTS[id].label }));

/** safeParse-Ergebnisse, ausgeführt mit Zod 4.6.7 */
const FIELD_RESULTS: Record<VariantId, Record<JsonId, { tone: Tone; out: string }>> = {
  optional: {
    text: { tone: 'ok', out: "success: true, description: 'Aus Steinzeug'" },
    missing: { tone: 'ok', out: 'success: true, Feld fehlt (undefined)' },
    null: { tone: 'bad', out: 'success: false: expected string, received null' },
  },
  nullable: {
    text: { tone: 'ok', out: "success: true, description: 'Aus Steinzeug'" },
    missing: { tone: 'bad', out: 'success: false: expected string, received undefined' },
    null: { tone: 'ok', out: 'success: true, description: null' },
  },
  nullish: {
    text: { tone: 'ok', out: "success: true, description: 'Aus Steinzeug'" },
    missing: { tone: 'ok', out: 'success: true, Feld fehlt (undefined)' },
    null: { tone: 'ok', out: 'success: true, description: null' },
  },
  default: {
    text: { tone: 'ok', out: "success: true, description: 'Aus Steinzeug'" },
    missing: { tone: 'ok', out: "success: true, description: ''" },
    null: { tone: 'bad', out: 'success: false: expected string, received null' },
  },
  nullishDefault: {
    text: { tone: 'ok', out: "success: true, description: 'Aus Steinzeug'" },
    missing: { tone: 'ok', out: "success: true, description: ''" },
    null: { tone: 'ok', out: "success: true, description: ''" },
  },
};

export function FeldPlayground() {
  const [variant, setVariant] = useState<VariantId>('optional');
  const [json, setJson] = useState<JsonId>('null');
  const v = VARIANTS[variant];
  const r = FIELD_RESULTS[variant][json];

  return (
    <div className="tak-mini">
      <Playground
        title="Fehlt, null oder Text?"
        task={<p>Was macht das Schema aus dem Feld description?</p>}
        onReset={() => {
          setVariant('optional');
          setJson('null');
        }}
        controls={
          <>
            <Select label="Schema" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
            <Segmented label="Im JSON" value={json} options={JSON_OPTIONS} onChange={setJson} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tak-code" aria-label="Code" tabIndex={0}>
            <code>{`// Antwort: ${JSON_CODE[json]}\ndescription: ${v.code},`}</code>
          </pre>
        }
        result={
          <div role="status" className="tak-result">
            <p>
              Typ: <code className="tak-type">{v.type}</code>
            </p>
            <p className="tak-verdict" data-tone={r.tone}>
              <span className="sr-only">{r.tone === 'ok' ? 'Angenommen: ' : 'Abgelehnt: '}</span>
              <code className="tak-type">{r.out}</code>
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
