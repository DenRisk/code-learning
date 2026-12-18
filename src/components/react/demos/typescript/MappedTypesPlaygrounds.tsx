'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-mapped-types.css';

/*
 * Drei kleine Modelle für typescript/mapped-types. Hier läuft kein Compiler.
 * Jeder angezeigte Typ und jede Meldung wurde vorher erzeugt: mit Twoslash (TypeScript 6.0.3, strict,
 * stableTypeOrdering), Fehlercodes und Meldungen gegengeprüft mit tsc 7.1.2 (strict), Dezember 2026.
 * 1. Modifizierer und Werttyp: Was wird aus Product?
 * 2. Key Remapping mit as: Schlüssel umbenennen und filtern
 * 3. Homomorph oder nicht: Bleiben readonly und ? erhalten?
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;
const PRODUCT = '// Product: readonly id, name, description?';

/* ------------------------------------------------------------------------------------------ */
/* 1. Modifizierer und Werttyp                                                                 */
/* ------------------------------------------------------------------------------------------ */

type ModId = 'none' | 'opt' | 'ro' | 'minusOpt' | 'minusRo';
type ValId = 'same' | 'nul' | 'bool';

const MODS: Record<ModId, { label: string; pre: string; post: string; text: string }> = {
  none: { label: 'keiner', pre: '', post: '', text: 'Ohne Modifizierer bleiben readonly und ? von Product erhalten.' },
  opt: { label: '?', pre: '', post: '?', text: '? macht jede Eigenschaft optional. readonly an id bleibt.' },
  ro: { label: 'readonly', pre: 'readonly ', post: '', text: 'readonly kommt an jede Eigenschaft. Das ? an description bleibt.' },
  minusOpt: { label: '-?', pre: '', post: '-?', text: '-? entfernt das ? an description und damit auch das undefined.' },
  minusRo: { label: '-readonly', pre: '-readonly ', post: '', text: '-readonly entfernt readonly an id. Das ? bleibt.' },
};

const VALS: Record<ValId, { label: string; expr: string }> = {
  same: { label: 'Product[K]', expr: 'Product[K]' },
  nul: { label: '… | null', expr: 'Product[K] | null' },
  bool: { label: 'boolean', expr: 'boolean' },
};

/** Ergebnis je Kombination, Zeile für Zeile aus der ^?-Ausgabe des Compilers */
const D1: Record<ModId, Record<ValId, [string, string, string]>> = {
  none: {
    same: ['readonly id: number', 'name: string', 'description?: string | undefined'],
    nul: ['readonly id: number | null', 'name: string | null', 'description?: string | null | undefined'],
    bool: ['readonly id: boolean', 'name: boolean', 'description?: boolean | undefined'],
  },
  opt: {
    same: ['readonly id?: number | undefined', 'name?: string | undefined', 'description?: string | undefined'],
    nul: ['readonly id?: number | null | undefined', 'name?: string | null | undefined', 'description?: string | null | undefined'],
    bool: ['readonly id?: boolean | undefined', 'name?: boolean | undefined', 'description?: boolean | undefined'],
  },
  ro: {
    same: ['readonly id: number', 'readonly name: string', 'readonly description?: string | undefined'],
    nul: ['readonly id: number | null', 'readonly name: string | null', 'readonly description?: string | null | undefined'],
    bool: ['readonly id: boolean', 'readonly name: boolean', 'readonly description?: boolean | undefined'],
  },
  minusOpt: {
    same: ['readonly id: number', 'name: string', 'description: string'],
    nul: ['readonly id: number | null', 'name: string | null', 'description: string | null'],
    bool: ['readonly id: boolean', 'name: boolean', 'description: boolean'],
  },
  minusRo: {
    same: ['id: number', 'name: string', 'description?: string | undefined'],
    nul: ['id: number | null', 'name: string | null', 'description?: string | null | undefined'],
    bool: ['id: boolean', 'name: boolean', 'description?: boolean | undefined'],
  },
};

/** Ausgangslage in Product: [readonly, optional] */
const BASE_FLAGS: [boolean, boolean][] = [
  [true, false],
  [false, false],
  [false, true],
];

function changeTags(decl: string, i: number, valueChanged: boolean): string[] {
  const ro = decl.startsWith('readonly ');
  const opt = decl.includes('?:');
  const [baseRo, baseOpt] = BASE_FLAGS[i];
  const tags: string[] = [];
  if (ro && !baseRo) tags.push('+readonly');
  if (!ro && baseRo) tags.push('−readonly');
  if (opt && !baseOpt) tags.push('+?');
  if (!opt && baseOpt) tags.push('−?');
  if (valueChanged) tags.push('Typ neu');
  return tags;
}

const MOD_OPTIONS = (Object.keys(MODS) as ModId[]).map((id) => ({ value: id, label: MODS[id].label }));
const VAL_OPTIONS = (Object.keys(VALS) as ValId[]).map((id) => ({ value: id, label: VALS[id].label }));

export function ModifiziererPlayground() {
  const [mod, setMod] = useState<ModId>('opt');
  const [val, setVal] = useState<ValId>('same');
  const m = MODS[mod];
  const rows = D1[mod][val];
  const summary = m.text;

  return (
    <div className="tsmt-mini">
      <Playground
        title="Was wird aus Product?"
        task={<p>Was ändert sich an Product?</p>}
        onReset={() => {
          setMod('opt');
          setVal('same');
        }}
        controls={
          <div className="tsmt-ctl tsmt-ctl-2">
            <Select label="Modifizierer" value={mod} options={MOD_OPTIONS} onChange={setMod} />
            <Select label="Werttyp" value={val} options={VAL_OPTIONS} onChange={setVal} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsmt-split">
            <pre className="tsmt-code" aria-label="Code">
              <code>
                {PRODUCT}
                {'\n'}
                <span className="tsmt-kw">type</span> R = {'{ '}
                <span className="tsmt-new">{m.pre}</span>[K in keyof Product]<span className="tsmt-new">{m.post}</span>:{' '}
                <span className="tsmt-new">{VALS[val].expr}</span>
                {' };'}
              </code>
            </pre>
            <ul className="tsmt-rows" aria-label="Eigenschaften von R">
              {rows.map((decl, i) => {
                const tags = changeTags(decl, i, val !== 'same');
                return (
                  <li key={i} className="tsmt-row" data-changed={tags.length ? 'yes' : undefined}>
                    <code className="tsmt-decl">{decl}</code>
                    <span className="tsmt-tag">{tags.length ? tags.join(', ') : 'gleich'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p>{summary}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Key Remapping mit as                                                                     */
/* ------------------------------------------------------------------------------------------ */

type RemapId = 'none' | 'get' | 'on' | 'excl' | 'str' | 'generic';

interface Remap {
  label: string;
  code: string;
  /** Eigenschaften des Ergebnisses (leer bei Fehler) */
  rows: string[];
  error?: string;
  text: string;
}

const USER = '// User: id, email, passwordHash';

const REMAPS: Record<RemapId, Remap> = {
  none: {
    label: 'ohne as',
    code: 'type R = { [K in keyof User]: User[K] };',
    rows: ['id: number', 'email: string', 'passwordHash: string'],
    text: 'Ohne as bleibt jeder Schlüssel, wie er ist.',
  },
  get: {
    label: 'as `get${…}`',
    code: 'type R = { [K in keyof User\n  as `get${Capitalize<K>}`]: () => User[K] };',
    rows: ['getEmail: () => string', 'getId: () => number', 'getPasswordHash: () => string'],
    text: 'Aus jedem Schlüssel wird ein neuer Name, der Wert eine Funktion.',
  },
  on: {
    label: 'as `on${…}Change`',
    code: 'type R = { [K in keyof User\n  as `on${Capitalize<K>}Change`]: (value: User[K]) => void };',
    rows: ['onEmailChange: (value: string) => void', 'onIdChange: (value: number) => void', 'onPasswordHashChange: (value: string) => void'],
    text: 'Ein Handler pro Feld. Der Parameter hat den Typ des Felds.',
  },
  excl: {
    label: "as Exclude<K, 'passwordHash'>",
    code: "type R = { [K in keyof User\n  as Exclude<K, 'passwordHash'>]: User[K] };",
    rows: ['id: number', 'email: string'],
    text: 'Exclude macht aus passwordHash never, und never fällt weg.',
  },
  str: {
    label: 'as … ? K : never',
    code: 'type R = { [K in keyof User\n  as User[K] extends string ? K : never]: User[K] };',
    rows: ['email: string', 'passwordHash: string'],
    text: 'Nur Schlüssel mit string-Wert bleiben, id wird never.',
  },
  generic: {
    label: 'generisch ohne string &',
    code: 'type Getters<T> = { [K in keyof T\n  as `get${Capitalize<K>}`]: () => T[K] };',
    rows: [],
    error: "TS2344: Type 'K' does not satisfy the constraint 'string'.",
    text: 'keyof T kann auch number oder symbol sein. Lösung: Capitalize<string & K>.',
  },
};

const REMAP_OPTIONS = (Object.keys(REMAPS) as RemapId[]).map((id) => ({ value: id, label: REMAPS[id].label }));

export function KeyRemappingPlayground() {
  const [id, setId] = useState<RemapId>('get');
  const r = REMAPS[id];

  return (
    <div className="tsmt-mini">
      <Playground
        title="Schlüssel umbenennen und filtern"
        task={<p>as-Klausel wählen: Welche Schlüssel entstehen?</p>}
        onReset={() => setId('get')}
        controls={
          <div className="tsmt-ctl">
            <Select label="as-Klausel" value={id} options={REMAP_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsmt-split">
            <pre className="tsmt-code" aria-label="Code">
              <code>
                {id === 'generic' ? '// generisch, für jedes T' : USER}
                {'\n'}
                {r.code}
              </code>
            </pre>
            {r.error ? (
              <p className="tsmt-error">{r.error}</p>
            ) : (
              <ul className="tsmt-rows" aria-label="Eigenschaften von R">
                {r.rows.map((decl) => (
                  <li key={decl} className="tsmt-row">
                    <code className="tsmt-decl">{decl}</code>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        result={
          <div role="status">
            <p>
              {r.error ? <span className="sr-only">{`Compilerfehler ${r.error} `}</span> : null}
              {r.text}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Homomorph oder nicht                                                                     */
/* ------------------------------------------------------------------------------------------ */

type HomId = 'keyof' | 'pick' | 'list' | 'record';

const HOMS: Record<HomId, { label: string; code: string; rows: string[]; kept: boolean; text: string }> = {
  keyof: {
    label: 'keyof',
    code: 'type R = { [K in keyof Product]: Product[K] };',
    rows: ['readonly id: number', 'name: string', 'description?: string | undefined'],
    kept: true,
    text: 'in keyof Product: homomorph, readonly und ? bleiben.',
  },
  pick: {
    label: 'Pick',
    code: "type R = Pick<Product, 'id' | 'description'>;",
    rows: ['readonly id: number', 'description?: string | undefined'],
    kept: true,
    text: 'Pick läuft über K extends keyof T und gilt als homomorph.',
  },
  list: {
    label: 'Liste',
    code: "type R = { [K in 'id' | 'description']: Product[K] };",
    rows: ['description: string | undefined', 'id: number'],
    kept: false,
    text: 'Feste Liste: Modifizierer weg, description ist Pflicht.',
  },
  record: {
    label: 'Record',
    code: "type R = Record<'id' | 'description', string>;",
    rows: ['description: string', 'id: string'],
    kept: false,
    text: 'Record kennt Product nicht: keine Modifizierer, ein Werttyp.',
  },
};

const HOM_OPTIONS = (Object.keys(HOMS) as HomId[]).map((id) => ({ value: id, label: HOMS[id].label }));

export function HomomorphPlayground() {
  const [id, setId] = useState<HomId>('list');
  const h = HOMS[id];

  return (
    <div className="tsmt-mini">
      <Playground
        title="Bleiben readonly und ? erhalten?"
        task={<p>Welche Schreibweise behält die Modifizierer?</p>}
        onReset={() => setId('list')}
        controls={
          <div className="tsmt-ctl">
            <Segmented label="Schlüssel aus" value={id} options={HOM_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsmt-split">
            <pre className="tsmt-code" aria-label="Code">
              <code>
                {PRODUCT}
                {'\n'}
                <span className="tsmt-new">{h.code}</span>
              </code>
            </pre>
            <ul className="tsmt-rows" aria-label="Eigenschaften von R" data-kept={h.kept ? 'yes' : 'no'}>
              {h.rows.map((decl) => (
                <li key={decl} className="tsmt-row" data-changed={h.kept ? undefined : 'yes'}>
                  <code className="tsmt-decl">{decl}</code>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong className="tsmt-verdict" data-kept={h.kept ? 'yes' : 'no'}>
                {h.kept ? 'erhalten' : 'verloren'}
              </strong>{' '}
              {h.text}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
