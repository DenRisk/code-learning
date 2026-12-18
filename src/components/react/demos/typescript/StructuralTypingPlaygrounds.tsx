'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-structural-typing.css';

/*
 * Zwei kleine Modelle für typescript/structural-typing. Hier läuft kein Compiler.
 * Jede angezeigte Meldung wurde geprüft: mit `tsc` 6.0.3 (strict, stableTypeOrdering), `tsc` 7.0.2 und 7.1.2 (strict),
 * Dezember 2026, die Laufzeitausgabe mit Node.js. 7.0 und 7.1 melden gleich; wo 6.0 abweicht, stehen beide da.
 * 1. Passt das? Wert und Übergabe wählen, Eigenschaften und Compilermeldung ablesen.
 * 2. Was geht über die Leitung? Rückgabe als PublicUser: Compiler zufrieden, JSON trotzdem zu groß.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Passt das?                                                                               */
/* ------------------------------------------------------------------------------------------ */

type CaseId = 'product' | 'express' | 'typo' | 'missing' | 'wrongType' | 'exact';
type Mode = 'variable' | 'literal';
type PropState = 'ok' | 'missing' | 'wrong';

interface Case {
  label: string;
  literal: string;
  /** Prüfung der Zieleigenschaften name und price */
  target: { name: [PropState, string]; price: [PropState, string] };
  /** Eigenschaften, die PriceTag nicht kennt */
  extra: string[];
  /** Compilermeldung je Übergabe, null = kein Fehler */
  error: Record<Mode, string | null>;
  /** Abweichende Meldung von TypeScript 6.0, falls es eine gibt */
  error60?: Partial<Record<Mode, string>>;
}

const MISSING_71 = (src: string) => `TS2741: Property 'price' is missing in type '${src}' but required in type 'PriceTag'.`;
const MISSING_60 = `TS2345, diese Meldung als Detail`;

const CASES: Record<CaseId, Case> = {
  product: {
    label: 'Produkt',
    literal: "{ id: 1, name: 'Tasse', price: 1299, stock: 3 }",
    target: { name: ['ok', 'string'], price: ['ok', 'number'] },
    extra: ['id', 'stock'],
    error: {
      variable: null,
      literal: "TS2353: Object literal may only specify known properties, and 'id' does not exist in type 'PriceTag'.",
    },
  },
  express: {
    label: 'Versandart',
    literal: "{ name: 'Express', price: 490, days: 1 }",
    target: { name: ['ok', 'string'], price: ['ok', 'number'] },
    extra: ['days'],
    error: {
      variable: null,
      literal: "TS2353: Object literal may only specify known properties, and 'days' does not exist in type 'PriceTag'.",
    },
  },
  typo: {
    label: 'Tippfehler',
    literal: "{ name: 'Tasse', prise: 1299 }",
    target: { name: ['ok', 'string'], price: ['missing', 'fehlt'] },
    extra: ['prise'],
    error: {
      variable: MISSING_71('{ name: string; prise: number; }'),
      literal:
        "TS2561: Object literal may only specify known properties, but 'prise' does not exist in type 'PriceTag'. Did you mean to write 'price'?",
    },
    error60: { variable: MISSING_60 },
  },
  missing: {
    label: 'ohne price',
    literal: "{ name: 'Tasse' }",
    target: { name: ['ok', 'string'], price: ['missing', 'fehlt'] },
    extra: [],
    error: {
      variable: MISSING_71('{ name: string; }'),
      literal: MISSING_71('{ name: string; }'),
    },
    error60: { variable: MISSING_60, literal: MISSING_60 },
  },
  wrongType: {
    label: 'price: string',
    literal: "{ name: 'Tasse', price: '12,99' }",
    target: { name: ['ok', 'string'], price: ['wrong', 'string statt number'] },
    extra: [],
    error: {
      variable:
        "TS2345: Argument of type '{ name: string; price: string; }' is not assignable to parameter of type 'PriceTag'. Types of property 'price' are incompatible. Type 'string' is not assignable to type 'number'.",
      literal: "TS2322: Type 'string' is not assignable to type 'number'.",
    },
  },
  exact: {
    label: 'passt genau',
    literal: "{ name: 'Tasse', price: 1299 }",
    target: { name: ['ok', 'string'], price: ['ok', 'number'] },
    extra: [],
    error: { variable: null, literal: null },
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));
const MODE_OPTIONS = [
  { value: 'variable' as const, label: 'Variable' },
  { value: 'literal' as const, label: 'Literal' },
];

const STATE_TEXT: Record<PropState, string> = { ok: 'passt', missing: 'fehlt', wrong: 'falscher Typ' };

function summaryFor(c: Case, mode: Mode): string {
  const targetOk = c.target.name[0] === 'ok' && c.target.price[0] === 'ok';
  if (!targetOk) {
    return c.target.price[0] === 'missing'
      ? mode === 'literal' && c.extra.length > 0
        ? 'Fehler: Beim Literal findet der Excess Property Check den Tippfehler, mit Vorschlag.'
        : 'Fehler: price fehlt. Das gilt für Variable und Literal.'
      : 'Fehler: price hat den falschen Typ, egal wie übergeben.';
  }
  if (c.extra.length === 0) return 'Passt: name und price sind da, nichts ist zu viel.';
  if (mode === 'variable') {
    return `Passt: name und price sind da, ${c.extra.join(' und ')} ${c.extra.length > 1 ? 'stören' : 'stört'} über eine Variable nicht.`;
  }
  return 'Fehler: Ein frisches Literal darf nur bekannte Eigenschaften haben. Gemeldet wird die erste überzählige.';
}

export function PasstDasPlayground() {
  const [id, setId] = useState<CaseId>('product');
  const [mode, setMode] = useState<Mode>('variable');
  const c = CASES[id];
  const err = c.error[mode];
  const err60 = c.error60?.[mode];

  return (
    <div className="tsst-mini">
      <Playground
        title="Passt das?"
        task={<p>Welcher Wert passt zu <code>PriceTag {'{ name; price }'}</code>, als Variable oder als Literal?</p>}
        onReset={() => {
          setId('product');
          setMode('variable');
        }}
        controls={
          <div className="tsst-ctl">
            <Select label="Wert" value={id} options={CASE_OPTIONS} onChange={setId} />
            <Segmented label="Übergabe" value={mode} options={MODE_OPTIONS} onChange={setMode} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsst-stack">
            <pre className="tsst-code" aria-label="Code">
              <code>
                {mode === 'variable' ? (
                  <>
                    <span className="tsst-kw">const</span> value = {c.literal};{'\n'}formatPriceTag(
                    <span className="tsst-new">value</span>);
                  </>
                ) : (
                  <>
                    formatPriceTag(<span className="tsst-new">{c.literal}</span>);
                  </>
                )}
              </code>
            </pre>
            <ul className="tsst-props" aria-label="Prüfung Eigenschaft für Eigenschaft">
              {(['name', 'price'] as const).map((p) => (
                <li key={p} data-state={c.target[p][0]}>
                  <code>{p}</code>
                  <span>
                    {STATE_TEXT[c.target[p][0]]}
                    {c.target[p][0] === 'ok' ? ` (${c.target[p][1]})` : c.target[p][0] === 'wrong' ? ` (${c.target[p][1]})` : ''}
                  </span>
                </li>
              ))}
              {c.extra.map((p) => (
                <li key={p} data-state={mode === 'literal' ? 'extra-bad' : 'extra'}>
                  <code>{p}</code>
                  <span>{mode === 'literal' ? 'zu viel: geprüft' : 'zu viel: ignoriert'}</span>
                </li>
              ))}
            </ul>
            <div className="tsst-pane" data-state={err ? 'bad' : 'ok'}>
              <p className="tsst-pane-head">Compiler (TypeScript 7.1)</p>
              <p className="tsst-msg">{err ?? 'kein Fehler'}</p>
              {err60 ? <p className="tsst-msg tsst-muted">6.0: {err60}</p> : null}
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>{summaryFor(c, mode)}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft (6.0 und 7.1).</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was geht über die Leitung?                                                               */
/* ------------------------------------------------------------------------------------------ */

type VariantId = 'direct' | 'spread' | 'rest' | 'mapping';

interface Variant {
  label: string;
  body: string[];
  /** Schlüssel, die JSON.stringify ausgibt (geprüft mit Node.js) */
  keys: (keyof typeof USER)[];
}

const USER = {
  id: 7,
  fullName: 'Grace Hopper',
  email: 'grace@example.com',
  role: 'admin',
  passwordHash: '$2b$10$X9f',
} as const;

const PUBLIC_KEYS = new Set<string>(['id', 'fullName']);

const VARIANTS: Record<VariantId, Variant> = {
  direct: { label: 'return user', body: ['return user;'], keys: ['id', 'fullName', 'email', 'role', 'passwordHash'] },
  spread: { label: 'return { ...user }', body: ['return { ...user };'], keys: ['id', 'fullName', 'email', 'role', 'passwordHash'] },
  rest: {
    label: 'Rest ohne passwordHash',
    body: ['const { passwordHash, ...rest } = user;', 'return rest;'],
    keys: ['id', 'fullName', 'email', 'role'],
  },
  mapping: {
    label: 'Felder einzeln kopieren',
    body: ['return { id: user.id, fullName: user.fullName };'],
    keys: ['id', 'fullName'],
  },
};

const VARIANT_OPTIONS = (Object.keys(VARIANTS) as VariantId[]).map((id) => ({ value: id, label: VARIANTS[id].label }));

export function LeitungPlayground() {
  const [id, setId] = useState<VariantId>('direct');
  const v = VARIANTS[id];
  const leaked = v.keys.filter((k) => !PUBLIC_KEYS.has(k));

  return (
    <div className="tsst-mini">
      <Playground
        title="Was geht hinaus?"
        task={<p>Alle vier kompilieren. Was steht im JSON?</p>}
        onReset={() => setId('direct')}
        controls={
          <div className="tsst-ctl tsst-ctl-row">
            <Select label="Funktionskörper" value={id} options={VARIANT_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsst-stack">
            <pre className="tsst-code" aria-label="Code">
              <code>
                <span className="tsst-kw">function</span> toPublicUser(user: UserRecord): PublicUser {'{'}
                {'\n'}
                {v.body.map((line) => (
                  <span key={line} className="tsst-new">
                    {'  '}
                    {line}
                    {'\n'}
                  </span>
                ))}
                {'}'}
              </code>
            </pre>
            <div className="tsst-panes">
              <div className="tsst-pane" data-state="ok">
                <p className="tsst-pane-head tsst-inline">
                  Compile Time (tsc): <span className="tsst-msg">kein Fehler</span>
                </p>
              </div>
              <div className="tsst-pane" data-state={leaked.length ? 'bad' : 'run'}>
                <p className="tsst-pane-head">Runtime: JSON.stringify(…)</p>
                <pre className="tsst-json">
                  <code>
                    {'{\n'}
                    {v.keys.map((k, i) => (
                      <span key={k} className={PUBLIC_KEYS.has(k) ? undefined : 'tsst-leak'}>
                        {`  "${k}": ${JSON.stringify(USER[k])}${i < v.keys.length - 1 ? ',' : ''}`}
                        {PUBLIC_KEYS.has(k) ? '' : <span className="tsst-sr"> (zu viel)</span>}
                        {'\n'}
                      </span>
                    ))}
                    {'}'}
                  </code>
                </pre>
              </div>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>
              {leaked.length === 0
                ? 'Nur id und fullName: Das neue Objekt hat genau die kopierten Felder.'
                : `Zu viel: ${leaked.join(', ')}. Typen entfernen zur Laufzeit nichts.`}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler und Node.js geprüft.</>}
      />
    </div>
  );
}
