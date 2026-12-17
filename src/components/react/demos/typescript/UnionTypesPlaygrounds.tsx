'use client';

import { useId, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-union-types.css';

/*
 * Zwei kleine Demos für typescript/union-types (Shop-Admin: Suche und Bestellabfrage).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Fehlermeldungen sind vorher mit dem echten
 * Compiler erzeugt (TypeScript 6.0.3 mit stableTypeOrdering über Twoslash, Stichproben mit tsc 7.0.2,
 * strict, Dezember 2026). Typen per Quick Info (wie `// ^?`), Fehler per Diagnose (erste Zeile).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Eigenschaften darf ich lesen?                                                      */
/* ------------------------------------------------------------------------------------------ */

type Member = 'Order' | 'User' | 'Product';
type Prop = 'id' | 'status' | 'subtotal' | 'fullName' | 'email' | 'name' | 'price';

const MEMBERS: Member[] = ['Order', 'User', 'Product'];
const PROPS: Prop[] = ['id', 'status', 'subtotal', 'fullName', 'email', 'name', 'price'];

/** Eigenschaften und Typen je Mitglied, wie im Lektionstext deklariert */
const FIELDS: Record<Member, Partial<Record<Prop, string>>> = {
  Order: { id: 'number', status: 'OrderStatus', subtotal: 'number' },
  User: { id: 'number', fullName: 'string', email: 'string' },
  Product: { id: 'number', name: 'string', price: 'number', status: '"draft" | "published"' },
};

/** Wie der Compiler die Union in Meldungen schreibt (feste Reihenfolge wie in TypeScript 7) */
const UNION_NAME: Record<string, string> = {
  Order: 'Order',
  User: 'User',
  Product: 'Product',
  'Order|User': 'Order | User',
  'Order|Product': 'Order | Product',
  'User|Product': 'Product | User',
  'Order|User|Product': 'Order | Product | User',
};

/** Typen, die der Compiler für Eigenschaften in mehreren Mitgliedern zeigt (Quick Info, geprüft) */
const MERGED: Record<string, string> = {
  'Order|Product:status': '"draft" | "published" | OrderStatus',
};

function readResult(selected: Member[], prop: Prop): { ok: true; type: string } | { ok: false; message: string } {
  const key = selected.join('|');
  const has = selected.every((m) => FIELDS[m][prop] !== undefined);
  if (!has) return { ok: false, message: `Property '${prop}' does not exist on type '${UNION_NAME[key]}'.` };
  const type = MERGED[`${key}:${prop}`] ?? FIELDS[selected[0]][prop]!;
  return { ok: true, type };
}

const START_MEMBERS: Member[] = ['Order', 'User'];

export function GemeinsameEigenschaftenPlayground() {
  const [selected, setSelected] = useState<Member[]>(START_MEMBERS);
  const [prop, setProp] = useState<Prop>('status');
  const legendId = useId();
  const propName = useId();

  const toggle = (m: Member) =>
    setSelected((cur) => {
      if (cur.includes(m)) return cur.length > 1 ? cur.filter((x) => x !== m) : cur;
      return MEMBERS.filter((x) => x === m || cur.includes(x));
    });

  const union = selected.join(' | ');
  const r = readResult(selected, prop);
  const missingIn = selected.filter((m) => FIELDS[m][prop] === undefined);

  return (
    <div className="tsun-mini">
      <Playground
        title="Was darf ich lesen?"
        task={
          <p>
            Lesbar ist nur, was <strong>jedes</strong> Mitglied der Union hat.
          </p>
        }
        onReset={() => {
          setSelected(START_MEMBERS);
          setProp('status');
        }}
        controls={
          <fieldset className="pg-field tsun-field">
            <legend className="pg-field-head">Mitglieder der Union</legend>
            <div className="pg-seg tsun-checks">
              {MEMBERS.map((m) => {
                const on = selected.includes(m);
                const locked = on && selected.length === 1;
                return (
                  <label key={m} className="pg-seg-opt">
                    <input type="checkbox" checked={on} disabled={locked} onChange={() => toggle(m)} aria-describedby={locked ? `${legendId}-hint` : undefined} />
                    <span>{m}</span>
                  </label>
                );
              })}
            </div>
            <p id={`${legendId}-hint`} className="sr-only">
              Mindestens ein Mitglied bleibt gewählt.
            </p>
          </fieldset>
        }
        previewLabel="Modell"
        preview={
          <div className="tsun-stack">
            <pre className="tsun-code" aria-label="Code" tabIndex={0}>
              <code>{`function render(hit: ${union}) {\n  return hit.${prop};\n}`}</code>
            </pre>
            <fieldset className="tsun-props">
              <legend id={legendId}>Eigenschaft lesen</legend>
              <div className="tsun-chips">
                {PROPS.map((p) => {
                  const ok = selected.every((m) => FIELDS[m][p] !== undefined);
                  return (
                    <label key={p} className="tsun-chip" data-ok={ok ? 'true' : 'false'}>
                      <input type="radio" name={propName} value={p} checked={prop === p} onChange={() => setProp(p)} />
                      <span>
                        <span aria-hidden="true" className="tsun-mark">
                          {ok ? '✓' : '✗'}
                        </span>
                        <code>{p}</code>
                        <span className="sr-only">{ok ? ', in allen Mitgliedern' : ', fehlt in mindestens einem Mitglied'}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        }
        result={
          <div role="status" className="tsun-result">
            {r.ok ? (
              <>
                <p className="tsun-verdict" data-ok="true">
                  Kompiliert. Typ von <code>hit.{prop}</code>: <code className="tsun-type">{r.type}</code>
                </p>
                <p>
                  {selected.length === 1
                    ? 'Ein Mitglied ist noch keine Union.'
                    : r.type.includes('|')
                      ? 'In allen Mitgliedern, mit verschiedenen Typen: Der Typ ist ihre Union.'
                      : 'In allen Mitgliedern, mit demselben Typ.'}
                </p>
              </>
            ) : (
              <>
                <p className="tsun-verdict" data-ok="false">
                  <code className="tsun-err">TS2339: {r.message}</code>
                </p>
                <p>
                  <code>{prop}</code> fehlt in <code>{missingIn.join(', ')}</code>, und <code>hit</code> könnte so ein Objekt sein.
                </p>
              </>
            )}
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Objekt-Union: Welche Objekte passen?                                                      */
/* ------------------------------------------------------------------------------------------ */

type QueryCase = 'status' | 'user' | 'both' | 'refunded' | 'empty';
/** Wo liegt der Wert im Mengenbild? */
type Spot = 'left' | 'right' | 'both' | 'none';

interface QueryInfo {
  label: string;
  value: string;
  spot: Spot;
  inStatus: boolean;
  inUser: boolean;
  /** Echte Meldung des Compilers (erste Zeile) oder null */
  error: string | null;
  why: string;
}

const QUERY_CASES: Record<QueryCase, QueryInfo> = {
  status: {
    label: "{ status: 'open' }",
    value: "{ status: 'open' }",
    spot: 'left',
    inStatus: true,
    inUser: false,
    error: null,
    why: 'Passt zum ersten Mitglied, eines reicht.',
  },
  user: {
    label: '{ userId: 7 }',
    value: '{ userId: 7 }',
    spot: 'right',
    inStatus: false,
    inUser: true,
    error: null,
    why: 'Passt zum zweiten Mitglied, eines reicht.',
  },
  both: {
    label: "{ status: 'open', userId: 7 }",
    value: "{ status: 'open', userId: 7 }",
    spot: 'both',
    inStatus: true,
    inUser: true,
    error: null,
    why: 'Passt zu beiden: mindestens eins, nicht genau eins.',
  },
  refunded: {
    label: "{ status: 'refunded' }",
    value: "{ status: 'refunded' }",
    spot: 'none',
    inStatus: false,
    inUser: false,
    error: `TS2322: Type '"refunded"' is not assignable to type 'StatusFilter'.`,
    why: "'refunded' ist kein StatusFilter.",
  },
  empty: {
    label: '{}',
    value: '{}',
    spot: 'none',
    inStatus: false,
    inUser: false,
    error: "TS2322: Type '{}' is not assignable to type 'OrderQuery'.",
    why: 'Beiden fehlt ihr Pflichtfeld.',
  },
};

const QUERY_OPTIONS = (Object.keys(QUERY_CASES) as QueryCase[]).map((id) => ({ value: id, label: QUERY_CASES[id].label }));

const SPOT_XY: Record<Spot, [number, number]> = {
  left: [76, 72],
  both: [160, 72],
  right: [244, 72],
  none: [306, 118],
};

const SPOT_TEXT: Record<Spot, string> = {
  left: 'nur im Kreis status',
  right: 'nur im Kreis userId',
  both: 'in der Überschneidung beider Kreise',
  none: 'außerhalb beider Kreise',
};

function Venn({ spot }: { spot: Spot }) {
  const [x, y] = SPOT_XY[spot];
  const label = `Mengenbild: Kreis links status: StatusFilter, Kreis rechts userId: number. Der Wert liegt ${SPOT_TEXT[spot]}.`;
  return (
    <svg className="tsun-venn" viewBox="0 0 320 132" role="img" aria-label={label}>
      <ellipse cx="118" cy="70" rx="100" ry="54" className="tsun-set" data-on={spot === 'left' || spot === 'both' ? 'true' : undefined} />
      <ellipse cx="202" cy="70" rx="100" ry="54" className="tsun-set" data-on={spot === 'right' || spot === 'both' ? 'true' : undefined} />
      <text x="40" y="26" className="tsun-venn-label">
        status
      </text>
      <text x="280" y="26" textAnchor="end" className="tsun-venn-label">
        userId
      </text>
      <text x="160" y="128" textAnchor="middle" className="tsun-venn-small">
        beide
      </text>
      <circle cx={x} cy={y} r="9" className="tsun-dot" data-ok={spot === 'none' ? 'false' : 'true'} />
    </svg>
  );
}

export function ObjektUnionPlayground() {
  const [id, setId] = useState<QueryCase>('both');
  const c = QUERY_CASES[id];
  return (
    <div className="tsun-mini">
      <Playground
        title="Passt das Objekt?"
        task={<p>Ein Wert passt, wenn er zu mindestens einem Mitglied passt.</p>}
        onReset={() => setId('both')}
        controls={<Select label="Objekt" value={id} options={QUERY_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tsun-stack">
            <pre className="tsun-code" aria-label="Code" tabIndex={0}>
              <code>{`type OrderQuery =\n  | { status: StatusFilter }\n  | { userId: number };\nconst query: OrderQuery = ${c.value};`}</code>
            </pre>
            <Venn spot={c.spot} />
          </div>
        }
        result={
          <div role="status" className="tsun-result">
            <p className="tsun-verdict" data-ok={c.error ? 'false' : 'true'}>
              {c.error ? <code className="tsun-err">{c.error}</code> : 'Kompiliert.'}
            </p>
            <p className="tsun-fit">
              <span>
                <code>{'{ status }'}</code>: <strong data-ok={c.inStatus ? 'true' : 'false'}>{c.inStatus ? 'passt' : 'passt nicht'}</strong>
              </span>
              <span>
                <code>{'{ userId }'}</code>: <strong data-ok={c.inUser ? 'true' : 'false'}>{c.inUser ? 'passt' : 'passt nicht'}</strong>
              </span>
            </p>
            <p>{c.why}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
