'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-mutability.css';

/*
 * Demos für javascript/mutability.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Der Besucher wählt nur aus fest eingebauten
 * Varianten. Kopien, Schutz und Aktionen laufen als echtes JavaScript im Browser auf fest
 * vorgegebenen Objekten. Die Erklärtexte sind mit Node.js 24 gegen dieselben Objekte geprüft.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Vier Wege, eine Bestellung zu kopieren                                                    */
/* ------------------------------------------------------------------------------------------ */

type CopyId = 'spread' | 'assign' | 'json' | 'clone';

type Order = {
  id: number;
  createdAt: Date;
  note: string | undefined;
  address: { city: string };
  extras: Map<string, boolean>;
};

/** Dieselbe Bestellung wie im Codeblock der Lektion, bei jedem Aufruf frisch erzeugt */
function makeOrder(): Order {
  return {
    id: 101,
    createdAt: new Date('2026-12-20T10:00:00Z'),
    note: undefined,
    address: { city: 'Berlin' },
    extras: new Map([['gift', true]]),
  };
}

const COPIES: Record<CopyId, { label: string; code: string; copy: (o: Order) => Record<string, unknown>; why: string }> = {
  spread: {
    label: 'Spread',
    code: 'copy = { ...order };',
    copy: (o) => ({ ...o }),
    why: 'Flach: createdAt, address und extras teilt die Kopie mit dem Original.',
  },
  assign: {
    label: 'assign',
    code: 'copy = Object.assign({}, order);',
    copy: (o) => Object.assign({}, o),
    why: 'Wie Spread: oberste Ebene neu, verschachtelte Objekte geteilt.',
  },
  json: {
    label: 'JSON',
    code: 'copy = JSON.parse(JSON.stringify(order));',
    copy: (o) => JSON.parse(JSON.stringify(o)) as Record<string, unknown>,
    why: 'Alles neu, aber Date wird String, Map wird {}, und note fehlt.',
  },
  clone: {
    label: 'Clone',
    code: 'copy = structuredClone(order);',
    copy: (o) => structuredClone(o) as unknown as Record<string, unknown>,
    why: 'Tief: jede Ebene neu, Date und Map bleiben echt, note bleibt.',
  },
};

const COPY_ORDER: CopyId[] = ['spread', 'assign', 'json', 'clone'];
const COPY_OPTIONS = COPY_ORDER.map((id) => ({ value: id, label: COPIES[id].label }));

/** Kurzer Typname, wie man ihn beim Debuggen nennen würde */
function kind(v: unknown): string {
  if (v === null) return 'null';
  if (v instanceof Date) return 'Date';
  if (v instanceof Map) return `Map(${v.size})`;
  if (typeof v === 'object') return Object.keys(v as object).length > 0 ? 'Object' : '{}';
  return typeof v;
}

type Verdict = 'kopiert' | 'geteilt' | 'umgewandelt' | 'fehlt';

interface CopyRow {
  key: string;
  before: string;
  after: string;
  verdict: Verdict;
}

function compareCopy(id: CopyId): CopyRow[] {
  const order = makeOrder();
  const copy = COPIES[id].copy(order);
  return (Object.keys(order) as (keyof Order)[]).map((key) => {
    const before = order[key];
    const after = copy[key];
    const row = { key, before: kind(before) };
    if (!(key in copy)) return { ...row, after: '—', verdict: 'fehlt' };
    const isObject = before !== null && typeof before === 'object';
    if (!isObject) return { ...row, after: kind(after), verdict: 'kopiert' };
    if (after === before) return { ...row, after: kind(after), verdict: 'geteilt' };
    return { ...row, after: kind(after), verdict: kind(after) === kind(before) ? 'kopiert' : 'umgewandelt' };
  });
}

const VERDICT_TEXT: Record<Verdict, string> = {
  kopiert: 'kopiert',
  geteilt: 'geteilt',
  umgewandelt: 'umgewandelt',
  fehlt: 'fehlt',
};

export function KopierMethodenPlayground() {
  const [id, setId] = useState<CopyId>('spread');
  const c = COPIES[id];
  const rows = compareCopy(id);
  return (
    <div className="jsmu-mini">
      <Playground
        title="Vier Wege zu kopieren"
        task={null}
        onReset={() => setId('spread')}
        controls={<Segmented label="Methode" value={id} options={COPY_OPTIONS} onChange={setId} />}
        previewLabel="Code"
        preview={
          <pre className="jsmu-code" aria-label="Code" tabIndex={0}>
            <code>{c.code}</code>
          </pre>
        }
        result={
          <div role="status" className="jsmu-result">
            <table className="jsmu-table">
              <caption className="sr-only">Eigenschaften von order und ihre Kopie mit {c.label}</caption>
              <thead>
                <tr>
                  <th scope="col">Eigenschaft</th>
                  <th scope="col">In der Kopie</th>
                  <th scope="col">Ergebnis</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">
                      <code>{r.key}</code>
                    </th>
                    <td>
                      <code>{r.after}</code>
                    </td>
                    <td>
                      <span className="jsmu-tag" data-v={r.verdict}>
                        {VERDICT_TEXT[r.verdict]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="jsmu-why">{c.why}</p>
          </div>
        }
        note={<>Live im Browser kopiert, mit einer fest vorgegebenen Bestellung.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Object.freeze und Object.seal                                                             */
/* ------------------------------------------------------------------------------------------ */

type GuardId = 'none' | 'seal' | 'freeze';
type ActionId = 'change' | 'add' | 'delete' | 'push';

type Guarded = { status?: string; coupon?: string; items: string[] };

const GUARDS: Record<GuardId, { label: string; code: string; apply: (o: Guarded) => void }> = {
  none: { label: 'kein Schutz', code: '// kein Schutz', apply: () => {} },
  seal: { label: 'seal', code: 'Object.seal(order);', apply: (o) => void Object.seal(o) },
  freeze: { label: 'freeze', code: 'Object.freeze(order);', apply: (o) => void Object.freeze(o) },
};

/**
 * Jede Aktion zweimal: `sloppy` macht, was ein klassisches Skript ohne Strict Mode tut
 * (Reflect.set/deleteProperty liefern false statt zu werfen, genau wie die stille Zuweisung),
 * `strict` führt die Zeile normal aus. Diese Datei ist ein Modul und läuft deshalb im Strict Mode.
 */
const ACTIONS: Record<ActionId, { label: string; code: string; sloppy: (o: Guarded) => boolean; strict: (o: Guarded) => void }> = {
  change: {
    label: 'ändern',
    code: "order.status = 'paid';",
    sloppy: (o) => Reflect.set(o, 'status', 'paid'),
    strict: (o) => {
      o.status = 'paid';
    },
  },
  add: {
    label: 'hinzufügen',
    code: "order.coupon = 'SAVE10';",
    sloppy: (o) => Reflect.set(o, 'coupon', 'SAVE10'),
    strict: (o) => {
      o.coupon = 'SAVE10';
    },
  },
  delete: {
    label: 'löschen',
    code: 'delete order.status;',
    sloppy: (o) => Reflect.deleteProperty(o, 'status'),
    strict: (o) => {
      delete o.status;
    },
  },
  push: {
    label: 'push',
    code: "order.items.push('Mouse');",
    sloppy: (o) => {
      o.items.push('Mouse');
      return true;
    },
    strict: (o) => {
      o.items.push('Mouse');
    },
  },
};

const WHY: Record<`${GuardId}-${ActionId}`, string> = {
  'none-change': 'Ohne Schutz ändert die Zuweisung das Objekt an Ort und Stelle.',
  'none-add': 'Ohne Schutz kannst du jederzeit Eigenschaften hinzufügen.',
  'none-delete': 'Ohne Schutz lässt sich jede eigene Eigenschaft löschen.',
  'none-push': 'Das Array in items ist ein eigenes Objekt, ebenfalls veränderbar.',
  'seal-change': 'seal verbietet nur Hinzufügen und Löschen. Ändern bleibt erlaubt.',
  'seal-add': 'Versiegelt: Neue Eigenschaften sind verboten.',
  'seal-delete': 'Versiegelt: Löschen ist verboten.',
  'seal-push': 'seal wirkt nur auf order. Das Array in items bleibt offen.',
  'freeze-change': 'Eingefroren: Alle Eigenschaften sind schreibgeschützt.',
  'freeze-add': 'Eingefroren heißt auch versiegelt: nichts hinzufügen.',
  'freeze-delete': 'Eingefroren: Löschen ist verboten.',
  'freeze-push': 'freeze wirkt nur eine Ebene tief. Das Array in items ist offen.',
};

const GUARD_ORDER: GuardId[] = ['none', 'seal', 'freeze'];
const ACTION_ORDER: ActionId[] = ['change', 'add', 'delete', 'push'];
const GUARD_OPTIONS = GUARD_ORDER.map((id) => ({ value: id, label: GUARDS[id].label }));
const ACTION_OPTIONS = ACTION_ORDER.map((id) => ({ value: id, label: ACTIONS[id].label }));

const makeGuarded = (): Guarded => ({ status: 'open', items: ['Keyboard'] });

/** Objekt so zeigen, wie die Konsole es ungefähr zeigt */
function showGuarded(o: Guarded): string {
  const parts = Object.entries(o).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.map((x) => `'${x}'`).join(', ')}]` : `'${String(v)}'`}`);
  return `{ ${parts.join(', ')} }`;
}

function runGuard(guard: GuardId, action: ActionId) {
  const sloppyObj = makeGuarded();
  GUARDS[guard].apply(sloppyObj);
  const sloppyOk = ACTIONS[action].sloppy(sloppyObj);

  const strictObj = makeGuarded();
  GUARDS[guard].apply(strictObj);
  let strictError = '';
  try {
    ACTIONS[action].strict(strictObj);
  } catch (e) {
    strictError = e instanceof Error ? e.name : 'Fehler';
  }
  return { sloppyOk, strictError, after: showGuarded(sloppyObj) };
}

export function FreezeSealPlayground() {
  const [guard, setGuard] = useState<GuardId>('freeze');
  const [action, setAction] = useState<ActionId>('change');
  const r = runGuard(guard, action);
  return (
    <div className="jsmu-mini">
      <Playground
        title="freeze und seal"
        task={null}
        onReset={() => {
          setGuard('freeze');
          setAction('change');
        }}
        controls={
          <>
            <Segmented label="Schutz" value={guard} options={GUARD_OPTIONS} onChange={setGuard} />
            <Segmented label="Änderung" value={action} options={ACTION_OPTIONS} onChange={setAction} />
          </>
        }
        previewLabel="Code"
        preview={
          <pre className="jsmu-code" aria-label="Code" tabIndex={0}>
            <code>
              {GUARDS[guard].code}
              {'\n'}
              {ACTIONS[action].code}
            </code>
          </pre>
        }
        result={
          <div role="status" className="jsmu-result">
            <dl className="jsmu-rows">
              <div>
                <dt>Skript</dt>
                <dd data-ok={r.sloppyOk ? 'true' : 'false'}>{r.sloppyOk ? 'klappt' : 'still ignoriert'}</dd>
              </div>
              <div>
                <dt>Modul</dt>
                <dd data-ok={r.strictError ? 'false' : 'true'}>{r.strictError || 'klappt'}</dd>
              </div>
              <div>
                <dt>danach</dt>
                <dd>
                  <code>{r.after}</code>
                </dd>
              </div>
            </dl>
            <p className="jsmu-why">{WHY[`${guard}-${action}`]}</p>
          </div>
        }
        note={<>Live im Browser ausgeführt, auf einem fest vorgegebenen Objekt.</>}
      />
    </div>
  );
}
