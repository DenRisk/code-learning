'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-module-imports.css';

/*
 * Drei kleine Modelle für typescript/module-imports. Hier läuft kein Compiler und kein Node.
 * Jede Meldung wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict) und mit `tsc` 7.1.2
 * (gleiche Codes und Texte), Dezember 2026. Die Laufzeitergebnisse stammen aus Node 24.16
 * (ES-Module, die erzeugten .js-Dateien bzw. .ts-Dateien mit Type Stripping).
 * 1. Passt der Import zum Export? (Named, Default, Namespace)
 * 2. Was bleibt vom Import im JavaScript? (import type, verbatimModuleSyntax)
 * 3. Zirkuläre Imports: Reihenfolge und TDZ
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Passt der Import zum Export?                                                              */
/* ------------------------------------------------------------------------------------------ */

type ExportId = 'named' | 'default';
type ImportId = 'braces' | 'default' | 'namespace';

const EXPORT_OPTIONS: { value: ExportId; label: string }[] = [
  { value: 'named', label: 'Named Export' },
  { value: 'default', label: 'Default Export' },
];

const EXPORT_LINE: Record<ExportId, string> = {
  named: 'export function formatPrice(cents: number) {…}',
  default: 'export default function formatPrice(cents: number) {…}',
};

const IMPORT_LINE: Record<ImportId, string> = {
  braces: "import { formatPrice } from './format';",
  default: "import formatPrice from './format';",
  namespace: "import * as format from './format';",
};

const IMPORT_OPTIONS = (Object.keys(IMPORT_LINE) as ImportId[]).map((id) => ({
  value: id,
  label: IMPORT_LINE[id].replace(" from './format';", ''),
}));

interface Match {
  ok: boolean;
  result: string;
  summary: string;
}

const MATCH: Record<ExportId, Record<ImportId, Match>> = {
  named: {
    braces: { ok: true, result: 'kein Fehler · formatPrice(1299)', summary: 'Der Name in den Klammern muss genau passen.' },
    default: {
      ok: false,
      result: "TS2613: Module '\"…/format\"' has no default export. Did you mean to use 'import { formatPrice } …' instead?",
      summary: 'Es gibt nur einen Named Export.',
    },
    namespace: { ok: true, result: 'kein Fehler · format.formatPrice(1299)', summary: 'Alle Exporte landen in einem Objekt.' },
  },
  default: {
    braces: {
      ok: false,
      result:
        "TS2614: Module '\"./format\"' has no exported member 'formatPrice'. Did you mean to use 'import formatPrice from \"./format\"' instead?",
      summary: 'Der Name der Funktion ist kein Export-Name.',
    },
    default: { ok: true, result: 'kein Fehler · formatPrice(1299)', summary: 'Den Namen wählt der Import, toEuro ginge auch.' },
    namespace: { ok: true, result: 'kein Fehler · format.default(1299)', summary: 'Der Default Export heißt dort default.' },
  },
};

export function ExportImportPlayground() {
  const [exp, setExp] = useState<ExportId>('named');
  const [imp, setImp] = useState<ImportId>('braces');
  const match = MATCH[exp][imp];

  return (
    <div className="tsmi-mini">
      <Playground
        title="Passt der Import zum Export?"
        task={<p>Export und Import wählen: Was sagt der Compiler?</p>}
        onReset={() => {
          setExp('named');
          setImp('braces');
        }}
        controls={
          <div className="tsmi-ctl">
            <Segmented label="format.ts exportiert" value={exp} options={EXPORT_OPTIONS} onChange={setExp} />
            <Select label="Import in cart.ts" value={imp} options={IMPORT_OPTIONS} onChange={setImp} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsmi-code" aria-label="Code">
            <code>
              <span className="tsmi-file">{'// format.ts'}</span>
              {'\n'}
              <span className="tsmi-new">{EXPORT_LINE[exp]}</span>
              {'\n'}
              <span className="tsmi-file">{'// cart.ts'}</span>
              {'\n'}
              <span className="tsmi-new">{IMPORT_LINE[imp]}</span>
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsmi-res" data-state={match.ok ? 'ok' : 'bad'}>
              <code>{match.result}</code>
            </p>
            <p>{match.summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was bleibt vom Import im JavaScript?                                                      */
/* ------------------------------------------------------------------------------------------ */

type LineId = 'plain' | 'importType' | 'mixed' | 'inlineOnly';
type ModeId = 'off' | 'on';

const LINE: Record<LineId, string> = {
  plain: "import { User } from './user.js';",
  importType: "import type { User } from './user.js';",
  mixed: "import { formatUser, type User } from './user.js';",
  inlineOnly: "import { type User } from './user.js';",
};

const LINE_OPTIONS = (Object.keys(LINE) as LineId[]).map((id) => ({
  value: id,
  label: LINE[id].replace(" from './user.js';", ''),
}));

const MODE_OPTIONS: { value: ModeId; label: string }[] = [
  { value: 'off', label: 'aus' },
  { value: 'on', label: 'an' },
];

interface Emit {
  state: 'ok' | 'bad' | 'warn';
  /** Zeile im erzeugten JavaScript, null = Zeile fehlt */
  js: string | null;
  compiler: string;
  runtime: string;
}

const NOT_LOADED = 'user.js wird nicht geladen';
const LOADED = 'user.js wird geladen';

const EMIT: Record<LineId, Record<ModeId, Emit>> = {
  plain: {
    off: { state: 'ok', js: null, compiler: 'kein Fehler', runtime: `Import gelöscht, ${NOT_LOADED}.` },
    on: {
      state: 'bad',
      js: "import { User } from './user.js';",
      compiler: "TS1484: 'User' is a type and must be imported using a type-only import …",
      runtime: "Node: SyntaxError: … does not provide an export named 'User'",
    },
  },
  importType: {
    off: { state: 'ok', js: null, compiler: 'kein Fehler', runtime: `Import gelöscht, ${NOT_LOADED}.` },
    on: { state: 'ok', js: null, compiler: 'kein Fehler', runtime: `Import gelöscht, ${NOT_LOADED}.` },
  },
  mixed: {
    off: { state: 'ok', js: "import { formatUser } from './user.js';", compiler: 'kein Fehler', runtime: `Nur User fällt weg, ${LOADED}.` },
    on: { state: 'ok', js: "import { formatUser } from './user.js';", compiler: 'kein Fehler', runtime: `Nur User fällt weg, ${LOADED}.` },
  },
  inlineOnly: {
    off: { state: 'warn', js: null, compiler: 'kein Fehler', runtime: `Import gelöscht, ${NOT_LOADED}.` },
    on: { state: 'ok', js: "import {} from './user.js';", compiler: 'kein Fehler', runtime: `Leerer Import bleibt, ${LOADED}.` },
  },
};

export function TypeImportPlayground() {
  const [line, setLine] = useState<LineId>('plain');
  const [mode, setMode] = useState<ModeId>('off');
  const emit = EMIT[line][mode];

  return (
    <div className="tsmi-mini">
      <Playground
        title="Was bleibt vom Import im JavaScript?"
        task={<p>Importzeile und Option wählen.</p>}
        onReset={() => {
          setLine('plain');
          setMode('off');
        }}
        controls={
          <div className="tsmi-ctl">
            <Select label="Importzeile (User ist ein Interface)" value={line} options={LINE_OPTIONS} onChange={setLine} />
            <Segmented label="verbatimModuleSyntax" value={mode} options={MODE_OPTIONS} onChange={setMode} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsmi-code" aria-label="TypeScript und erzeugtes JavaScript">
            <code>
              <span className="tsmi-file">{`// main.ts, verbatimModuleSyntax: ${mode}`}</span>
              {'\n'}
              {LINE[line]}
              {'\n'}
              <span className="tsmi-file">{'// main.js (Ausgabe)'}</span>
              {'\n'}
              {emit.js ? <span className="tsmi-new">{emit.js}</span> : <span className="tsmi-file">{'(Zeile fehlt)'}</span>}
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsmi-res" data-state={emit.state}>
              <code>{emit.compiler}</code>
            </p>
            <p>{emit.runtime}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, mit tsc 7.1 und Node geprüft. user.ts schreibt beim Laden eine Zeile ins Log.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Zirkuläre Imports: Reihenfolge und TDZ                                                    */
/* ------------------------------------------------------------------------------------------ */

type EntryId = 'cart' | 'shipping';
type ReadId = 'top' | 'lazy' | 'config';

const ENTRY_OPTIONS: { value: EntryId; label: string }[] = [
  { value: 'cart', label: 'cart.ts zuerst' },
  { value: 'shipping', label: 'shipping.ts zuerst' },
];

const READ_LABELS: Record<ReadId, string> = {
  top: 'oben in der Datei (beim Laden)',
  lazy: 'erst in der Funktion',
  config: 'aus shop-config.ts (kein Zyklus)',
};

const READ_OPTIONS = (Object.keys(READ_LABELS) as ReadId[]).map((id) => ({ value: id, label: READ_LABELS[id] }));

const SHIPPING_CODE: Record<ReadId, [string, string]> = {
  top: ["import { FREE_SHIPPING_FROM } from './cart.ts';", 'const limitText = `ab ${FREE_SHIPPING_FROM / 100} €`;'],
  lazy: ["import { FREE_SHIPPING_FROM } from './cart.ts';", 'function shippingHint(…) { … FREE_SHIPPING_FROM … }'],
  config: ["import { FREE_SHIPPING_FROM } from './shop-config.ts';", 'const limitText = `ab ${FREE_SHIPPING_FROM / 100} €`;'],
};

const OK_OUTPUT = 'Ausgabe: Versandkostenfrei ab 50 €';

function runResult(entry: EntryId, read: ReadId): { ok: boolean; order: string; output: string } {
  if (read === 'config') {
    return { ok: true, order: 'shop-config → shipping → cart → main', output: OK_OUTPUT };
  }
  const order = entry === 'cart' ? 'shipping → cart → main' : 'cart → shipping → main';
  if (read === 'top' && entry === 'cart') {
    return { ok: false, order, output: "ReferenceError: Cannot access 'FREE_SHIPPING_FROM' before initialization" };
  }
  return { ok: true, order, output: OK_OUTPUT };
}

export function ZyklusPlayground() {
  const [entry, setEntry] = useState<EntryId>('cart');
  const [read, setRead] = useState<ReadId>('top');
  const run = runResult(entry, read);
  const [line1, line2] = SHIPPING_CODE[read];

  return (
    <div className="tsmi-mini">
      <Playground
        title="Zyklus: Wer läuft zuerst?"
        task={<p>Importreihenfolge und Zugriff wählen.</p>}
        onReset={() => {
          setEntry('cart');
          setRead('top');
        }}
        controls={
          <div className="tsmi-ctl">
            <Segmented label="main.ts importiert" value={entry} options={ENTRY_OPTIONS} onChange={setEntry} />
            <Select label="shipping.ts liest FREE_SHIPPING_FROM" value={read} options={READ_OPTIONS} onChange={setRead} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsmi-code" aria-label="Code von shipping.ts">
            <code>
              <span className="tsmi-file">{'// shipping.ts'}</span>
              {'\n'}
              <span className="tsmi-new">{line1}</span>
              {'\n'}
              {line2}
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsmi-res" data-state={run.ok ? 'ok' : 'bad'}>
              <code>{run.output}</code>
            </p>
            <p>Fertig ausgeführt: {run.order}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, jede Variante in Node 24 ausgeführt. tsc meldet in keinem Fall einen Fehler.</>}
      />
    </div>
  );
}
