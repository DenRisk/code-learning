'use client';

import { useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-interfaces.css';

/*
 * Zwei kleine Modelle für typescript/interfaces. Hier läuft kein Compiler.
 * Jede angezeigte Eigenschaft und jede Fehlermeldung wurde geprüft: mit der Compiler-API
 * (TypeScript 6.0.3, strict, stableTypeOrdering) für alle Kombinationen und stichprobenartig
 * mit `tsc` 7.0.2 und 7.1.2 (strict), Dezember 2026. Die Kernfälle stehen zusätzlich als Twoslash in der Lektion.
 * 1. extends: Was erbt Admin, wann meldet der Compiler einen Konflikt?
 * 2. Declaration Merging: Mehrere Deklarationen von User werden zu einer.
 */

type Origin = 'User' | 'Timestamps' | 'LegacyRecord' | 'Admin';

interface Member {
  name: string;
  type: string;
  from: Origin;
  /** Eigenschaft ersetzt eine geerbte */
  overrides?: boolean;
  conflict?: boolean;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Was erbt Admin?                                                                          */
/* ------------------------------------------------------------------------------------------ */

type BaseId = 'u' | 'ut' | 'ul';
type OwnId = 'p' | 'ra' | 'rs';

const BASES: Record<BaseId, { label: string; list: string }> = {
  u: { label: 'User', list: 'User' },
  ut: { label: 'User, Timestamps', list: 'User, Timestamps' },
  ul: { label: 'User, LegacyRecord', list: 'User, LegacyRecord' },
};

const OWNS: Record<OwnId, { label: string; lines: string[] }> = {
  p: { label: 'nur permissions', lines: ['permissions: Permission[];'] },
  ra: { label: "+ role: 'admin'", lines: ["role: 'admin';", 'permissions: Permission[];'] },
  rs: { label: '+ role: string', lines: ['role: string;', 'permissions: Permission[];'] },
};

const USER_MEMBERS: Member[] = [
  { name: 'id', type: 'number', from: 'User' },
  { name: 'fullName', type: 'string', from: 'User' },
  { name: 'email', type: 'string', from: 'User' },
  { name: 'role', type: '"admin" | "customer"', from: 'User' },
];

const TS2430_ROLE = [
  "TS2430: Interface 'Admin' incorrectly extends interface 'User'.",
  "  Types of property 'role' are incompatible.",
  "    Type 'string' is not assignable to type '\"admin\" | \"customer\"'.",
];
const TS2320_ID = [
  "TS2320: Interface 'Admin' cannot simultaneously extend types 'User' and 'LegacyRecord'.",
  "  Named property 'id' of types 'User' and 'LegacyRecord' are not identical.",
];

function buildAdmin(base: BaseId, own: OwnId) {
  let members: Member[] = USER_MEMBERS.map((m) => ({ ...m }));
  if (base === 'ut') {
    members.push({ name: 'createdAt', type: 'Date', from: 'Timestamps' }, { name: 'updatedAt', type: 'Date', from: 'Timestamps' });
  }
  if (base === 'ul') {
    members = members.map((m) => (m.name === 'id' ? { ...m, conflict: true } : m));
    members.splice(1, 0, { name: 'id', type: 'string', from: 'LegacyRecord', conflict: true });
  }
  if (own === 'ra' || own === 'rs') {
    const type = own === 'ra' ? '"admin"' : 'string';
    members = members.map((m) =>
      m.name === 'role' ? { name: 'role', type, from: 'Admin', overrides: true, conflict: own === 'rs' && base !== 'ul' } : m,
    );
  }
  members.push({ name: 'permissions', type: 'Permission[]', from: 'Admin' });

  let error: string[] | null = null;
  let why: string;
  if (base === 'ul') {
    error = TS2320_ID;
    why =
      own === 'rs'
        ? 'id ist in User number, in LegacyRecord string. Solange das so ist, meldet der Compiler nur TS2320, role noch nicht.'
        : 'id ist in User number, in LegacyRecord string. Admin kann nicht beides sein.';
  } else if (own === 'rs') {
    error = TS2430_ROLE;
    why = 'string ist breiter als "admin" | "customer". Dann wäre ein Admin kein gültiger User mehr. Überschreiben darf nur enger machen.';
  } else if (own === 'ra') {
    why = '"admin" passt in "admin" | "customer". Das Überschreiben macht den Typ enger, jeder Admin bleibt ein gültiger User.';
  } else if (base === 'ut') {
    why = 'Admin erbt von beiden Interfaces. Die Eigenschaften kommen ohne Konflikt zusammen, dazu permissions.';
  } else {
    why = 'Admin erbt alle vier Eigenschaften von User und ergänzt permissions.';
  }
  return { members, error, why };
}

const BASE_OPTIONS = (Object.keys(BASES) as BaseId[]).map((id) => ({ value: id, label: BASES[id].label }));
const OWN_OPTIONS = (Object.keys(OWNS) as OwnId[]).map((id) => ({ value: id, label: OWNS[id].label }));

function MemberList({ members, label, compact }: { members: Member[]; label: string; compact?: boolean }) {
  if (compact) {
    return (
      <ul className="tsif-chips" aria-label={label}>
        {members.map((m) => (
          <li key={m.name} className="tsif-chip" data-conflict={m.conflict ? 'true' : undefined}>
            <code>
              {m.name}: {m.type}
            </code>
            {m.conflict ? <span className="tsif-chip-flag"> Konflikt</span> : null}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="tsif-members" aria-label={label}>
      {members.map((m, i) => (
        <li key={`${m.name}-${m.from}-${i}`} className="tsif-member" data-conflict={m.conflict ? 'true' : undefined}>
          <code className="tsif-member-sig">
            {m.name}: {m.type}
          </code>
          <span className="tsif-origin" data-from={m.from}>
            {m.conflict ? 'Konflikt · ' : ''}
            {m.overrides ? `${m.from}, überschreibt` : m.from}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ExtendsPlayground() {
  const [base, setBase] = useState<BaseId>('u');
  const [own, setOwn] = useState<OwnId>('p');
  const { members, error, why } = buildAdmin(base, own);

  return (
    <div className="tsif-mini">
      <Playground
        title="Was erbt Admin?"
        task={<p>Basen und Rumpf wählen: Was hat Admin, wann gibt es einen Konflikt?</p>}
        onReset={() => {
          setBase('u');
          setOwn('p');
        }}
        controls={
          <div className="tsif-ctl tsif-ctl-2">
            <Select label="extends" value={base} options={BASE_OPTIONS} onChange={setBase} />
            <Select label="Im Rumpf" value={own} options={OWN_OPTIONS} onChange={setOwn} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsif-stack">
            <pre className="tsif-code" aria-label="Deklaration von Admin">
              <code>
                <span className="tsif-kw">interface</span> Admin <span className="tsif-kw">extends</span>{' '}
                <span className="tsif-new">{BASES[base].list}</span> {'{ … }'}
              </code>
            </pre>
            <MemberList members={members} label="Eigenschaften von Admin mit Herkunft" />
            {error ? (
              <pre className="tsif-err" aria-label="Compilermeldung">
                <code>{error[0]} (…)</code>
              </pre>
            ) : null}
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong>{error ? `Fehler ${error[0].slice(0, 6)}:` : 'Kein Fehler.'}</strong> {why}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Declaration Merging                                                                      */
/* ------------------------------------------------------------------------------------------ */

const DECL_BASE = 'interface User {\n  id: number; fullName: string;\n  email: string;\n}';
const DECL_EXTRA = 'interface User { lastLoginAt?: Date }';
const DECL_CONFLICT = 'interface User { email: string[] }';
const DECL_ALIAS = 'type User = { id: number };';

const TS2717_SHORT = 'TS2717: Subsequent property declarations must have the same type. (…)';
// Vollständig: "... the same type.  Property 'email' must be of type 'string', but here has type 'string[]'." (in der Lektion als Twoslash)
const TS2300 = "TS2300: Duplicate identifier 'User'.";

export function MergingPlayground() {
  const [extra, setExtra] = useState(true);
  const [conflict, setConflict] = useState(false);
  const [alias, setAlias] = useState(false);

  const blocks: { id: string; code: string; on: boolean }[] = [
    { id: 'base', code: DECL_BASE, on: true },
    { id: 'extra', code: DECL_EXTRA, on: extra },
    { id: 'conflict', code: DECL_CONFLICT, on: conflict },
    { id: 'alias', code: DECL_ALIAS, on: alias },
  ];
  const active = blocks.filter((b) => b.on);
  const declCount = active.length;

  const errors: string[] = [];
  if (alias) errors.push(`${TS2300} (${declCount}×)`);
  if (conflict) errors.push(TS2717_SHORT);

  const members: Member[] = USER_MEMBERS.filter((m) => m.name !== 'role').map((m) => (m.name === 'email' && conflict ? { ...m, conflict: true } : { ...m }));
  if (extra) members.push({ name: 'lastLoginAt?', type: 'Date | undefined', from: 'User' });

  let summary: string;
  if (alias) {
    summary = 'Ein type verschmilzt nie. Doppelter Name, User ist unbrauchbar.';
  } else if (conflict) {
    summary =
      'Gleiche Eigenschaft, anderer Typ: TS2717. Es gilt email: string.';
  } else if (extra) {
    summary = 'Beide verschmelzen: User hat vier Eigenschaften, lastLoginAt ist optional.';
  } else {
    summary = 'Eine Deklaration, nichts zu verschmelzen: User hat drei Eigenschaften.';
  }

  return (
    <div className="tsif-mini">
      <Playground
        title="Declaration Merging"
        task={<p>Deklarationen dazuschalten: Was wird aus User?</p>}
        onReset={() => {
          setExtra(true);
          setConflict(false);
          setAlias(false);
        }}
        controls={
          <div className="tsif-ctl">
            <Toggle label="Deklaration 2: lastLoginAt?" checked={extra} onChange={setExtra} />
            <Toggle label="Deklaration 3: email als string[]" checked={conflict} onChange={setConflict} />
            <Toggle label="type User zusätzlich" checked={alias} onChange={setAlias} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsif-stack">
            <pre className="tsif-code" aria-label="Deklarationen im selben Scope">
              <code>
                {active.map((b, i) => (
                  <span key={b.id} className={b.id === 'base' ? undefined : 'tsif-new'}>
                    {b.code}
                    {i < active.length - 1 ? '\n' : ''}
                  </span>
                ))}
              </code>
            </pre>
            {alias ? null : <MemberList compact members={members} label="Ergebnis: Eigenschaften von User nach dem Verschmelzen" />}
            {errors.length > 0 ? (
              <pre className="tsif-err" aria-label="Compilermeldungen">
                <code>{errors.join('\n')}</code>
              </pre>
            ) : null}
          </div>
        }
        result={
          <div role="status">
            <p>{summary}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
