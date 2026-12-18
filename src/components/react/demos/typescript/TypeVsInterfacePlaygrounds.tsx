'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-type-vs-interface.css';

/*
 * Zwei kleine Modelle für typescript/type-vs-interface. Hier läuft kein Compiler.
 * Jede angezeigte Meldung und jeder Typ wurde geprüft: mit Twoslash in der Lektion (TypeScript 6.0.3,
 * strict, stableTypeOrdering) und mit `tsc` 7.0.2 und 7.1.2 (strict), Dezember 2026.
 * 1. type oder interface? Was lässt sich womit ausdrücken?
 * 2. extends oder &? Was passiert bei einem Konflikt?
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. type oder interface?                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Keyword = 'type' | 'interface';
type CaseId = 'object' | 'union' | 'fn' | 'extend' | 'reopen' | 'mapped';

interface Variant {
  code: string;
  /** null = kompiliert, sonst die Meldung des Compilers */
  error: string | null;
  note: string;
}

interface WhatCase {
  label: string;
  verdict: string;
  type: Variant;
  interface: Variant;
}

const CASES: Record<CaseId, WhatCase> = {
  object: {
    label: 'Objekt (User)',
    verdict: 'Geht mit beiden',
    type: {
      code: 'type User = {\n  id: number;\n  fullName: string;\n};',
      error: null,
      note: 'Ein Name für einen Objekttyp. Benutzt wird er genauso wie das Interface.',
    },
    interface: {
      code: 'interface User {\n  id: number;\n  fullName: string;\n}',
      error: null,
      note: 'Der klassische Fall für ein Interface: die Form eines Objekts.',
    },
  },
  union: {
    label: 'Union (Role)',
    verdict: 'Nur mit type',
    type: {
      code: "type Role = 'admin' | 'customer';",
      error: null,
      note: 'Ein Type Alias kann jedem Typ einen Namen geben, auch einer Union von Literal-Typen.',
    },
    interface: {
      code: "interface Role = 'admin' | 'customer';",
      error: "TS1005: '{' expected. (Syntaxfehler)",
      note: 'Diese Schreibweise gibt es nicht. Ein Interface beschreibt immer ein Objekt, nach dem Namen muss { kommen.',
    },
  },
  fn: {
    label: 'Funktionstyp (PriceFormatter)',
    verdict: 'Geht mit beiden',
    type: {
      code: 'type PriceFormatter =\n  (cents: number) => string;',
      error: null,
      note: 'Die übliche, kurze Schreibweise für einen Funktionstyp.',
    },
    interface: {
      code: 'interface PriceFormatter {\n  (cents: number): string;\n}',
      error: null,
      note: 'Geht mit einer Call Signature: ein Objekt, das man aufrufen kann. Länger, aber gleichwertig.',
    },
  },
  extend: {
    label: 'Erweitern (Admin)',
    verdict: 'Geht mit beiden, verschieden geschrieben',
    type: {
      code: 'type Admin = User & {\n  permissions: string[];\n};',
      error: null,
      note: 'Ein Type Alias erweitert mit & (Intersection). Das Ergebnis hat alle Eigenschaften von beiden Seiten.',
    },
    interface: {
      code: 'interface Admin extends User {\n  permissions: string[];\n}',
      error: null,
      note: 'Ein Interface erweitert mit extends. Konflikte meldet der Compiler sofort an dieser Stelle.',
    },
  },
  reopen: {
    label: 'Nachträglich ergänzen',
    verdict: 'Nur mit interface',
    type: {
      code: 'type User = { id: number };\ntype User = { email: string };',
      error: "TS2300: Duplicate identifier 'User'.",
      note: 'Ein Type Alias ist nach der Deklaration fertig. Ein zweiter mit demselben Namen ist ein Fehler.',
    },
    interface: {
      code: 'interface User { id: number }\ninterface User { email: string }',
      error: null,
      note: 'Declaration Merging: Beide Deklarationen verschmelzen, User hat jetzt id und email.',
    },
  },
  mapped: {
    label: 'Mapped Type (Permissions)',
    verdict: 'Nur mit type',
    type: {
      code: 'type Permissions = {\n  [K in Role]: boolean;\n};',
      error: null,
      note: 'Ergebnis: { admin: boolean; customer: boolean }. Ein Mapped Type ist eine Rechenvorschrift für Eigenschaften, kein Objekt mit festen Eigenschaften.',
    },
    interface: {
      code: 'interface Permissions {\n  [K in Role]: boolean;\n}',
      error: 'TS7061: A mapped type may not declare properties or methods.',
      note: 'Ein Interface darf nur feste Eigenschaften und Signaturen enthalten, kein „für jedes K in …“.',
    },
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));
const KEYWORD_OPTIONS = [
  { value: 'type' as const, label: 'type' },
  { value: 'interface' as const, label: 'interface' },
];

export function TypeOderInterfacePlayground() {
  const [id, setId] = useState<CaseId>('union');
  const [kw, setKw] = useState<Keyword>('interface');
  const c = CASES[id];
  const v = c[kw];

  return (
    <div className="tsti-mini">
      <Playground
        title="type oder interface?"
        task={<p>Wähl, was du beschreiben willst, und das Schlüsselwort. Was sagt der Compiler?</p>}
        onReset={() => {
          setId('union');
          setKw('interface');
        }}
        controls={
          <div className="tsti-ctl">
            <Select label="Was beschreiben?" value={id} options={CASE_OPTIONS} onChange={setId} />
            <Segmented label="Schlüsselwort" value={kw} options={KEYWORD_OPTIONS} onChange={setKw} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsti-split">
            <pre className="tsti-code" aria-label="Deklaration">
              <code>{v.code}</code>
            </pre>
            <div className="tsti-pane" data-state={v.error ? 'bad' : 'ok'}>
              <p className="tsti-pane-head">Compiler</p>
              <p className="tsti-msg">{v.error ?? 'kein Fehler'}</p>
            </div>
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong>{c.verdict}.</strong> {v.note}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. extends oder & bei einem Konflikt                                                        */
/* ------------------------------------------------------------------------------------------ */

type FieldId = 'roleAdmin' | 'roleString' | 'idString' | 'roleGuest';

interface ConflictCase {
  label: string;
  field: string;
  /** Meldung bei interface … extends (null = ok) */
  extendsError: string | null;
  /** Ergebnis bei type … = User & { … } */
  intersection: string;
  intersectionBad: boolean;
  summary: string;
}

/* Erste und letzte Zeile der Meldung, die mittlere („Types of property … are incompatible.“) ist gekürzt */
const EXTENDS_PREFIX = "TS2430: Interface 'Admin' incorrectly extends interface 'User'. …\n";

const FIELDS: Record<FieldId, ConflictCase> = {
  roleAdmin: {
    label: "role: 'admin'",
    field: "role: 'admin'",
    extendsError: null,
    intersection: 'Admin["role"] ist "admin"',
    intersectionBad: false,
    summary:
      "Kein Konflikt: 'admin' passt zur Rollen-Union. Beide Wege engen role auf \"admin\" ein.",
  },
  roleString: {
    label: 'role: string',
    field: 'role: string',
    extendsError:
      EXTENDS_PREFIX + "Type 'string' is not assignable to type '\"admin\" | \"customer\"'.",
    intersection: 'Admin["role"] ist "admin" | "customer"',
    intersectionBad: false,
    summary:
      'extends meldet: string ist breiter als die Rollen. & bildet still die Schnittmenge.',
  },
  idString: {
    label: 'id: string',
    field: 'id: string',
    extendsError:
      EXTENDS_PREFIX + "Type 'string' is not assignable to type 'number'.",
    intersection: 'Admin["id"] ist never',
    intersectionBad: true,
    summary:
      'extends meldet den Konflikt sofort. & bleibt still, aber id wird never.',
  },
  roleGuest: {
    label: "role: 'guest'",
    field: "role: 'guest'",
    extendsError:
      EXTENDS_PREFIX + "Type '\"guest\"' is not assignable to type '\"admin\" | \"customer\"'.",
    intersection: 'Admin ist never',
    intersectionBad: true,
    summary:
      'Widersprechen sich Literal-Eigenschaften, macht & den ganzen Typ zu never (seit 3.9).',
  },
};

const FIELD_OPTIONS = (Object.keys(FIELDS) as FieldId[]).map((id) => ({ value: id, label: FIELDS[id].label }));

export function ExtendsOderIntersectionPlayground() {
  const [id, setId] = useState<FieldId>('idString');
  const f = FIELDS[id];

  return (
    <div className="tsti-mini">
      <Playground
        title="extends oder & beim Konflikt"
        task={<p>Admin bekommt ein Feld, das User schon hat. Wer meldet was?</p>}
        onReset={() => setId('idString')}
        controls={
          <div className="tsti-ctl">
            <Select label="Feld in Admin" value={id} options={FIELD_OPTIONS} onChange={setId} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsti-split">
            <pre className="tsti-code tsti-base" aria-label="Basistyp">
              <code>
                <span className="tsti-kw">interface</span> User {'{'} id: number; role: &apos;admin&apos; | &apos;customer&apos; {'}'}
              </code>
            </pre>
            <div className="tsti-panes">
              <div className="tsti-pane" data-state={f.extendsError ? 'bad' : 'ok'}>
                <pre className="tsti-code tsti-small">
                  <code>
                    <span className="tsti-kw">interface</span> Admin extends User {'{ '}
                    <span className="tsti-new">{f.field}</span>
                    {' }'}
                  </code>
                </pre>
                <p className="tsti-msg">{f.extendsError ?? 'kein Fehler'}</p>
              </div>
              <div className="tsti-pane" data-state={f.intersectionBad ? 'warn' : 'ok'}>
                <pre className="tsti-code tsti-small">
                  <code>
                    <span className="tsti-kw">type</span> Admin = User &amp; {'{ '}
                    <span className="tsti-new">{f.field}</span>
                    {' }'};
                  </code>
                </pre>
                <p className="tsti-msg">kein Fehler · {f.intersection}</p>
              </div>
            </div>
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
