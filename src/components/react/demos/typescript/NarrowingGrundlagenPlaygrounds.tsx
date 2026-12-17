'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-narrowing-grundlagen.css';

/*
 * Drei kleine Demos für typescript/narrowing-grundlagen (Shop-Admin: Bestelldetails).
 * Hier läuft kein Compiler. Alle angezeigten Typen sind vorher mit dem echten Compiler erzeugt
 * (TypeScript 6.0.3 mit stableTypeOrdering per Quick Info wie `// ^?`, Stichproben mit tsc 7.0.2,
 * strict, Dezember 2026). Die Laufzeitwerte in Demo 3 folgen den JavaScript-Regeln für falsy-Werte.
 */

type Member = 'string' | 'Date' | 'null';
const MEMBERS: Member[] = ['string', 'Date', 'null'];

function Chips({ members, label }: { members: readonly Member[]; label: string }) {
  return (
    <ul className="tsnar-chips" aria-label={label}>
      {MEMBERS.map((m) => {
        const on = members.includes(m);
        return (
          <li key={m} className="tsnar-chip" data-on={on ? 'true' : 'false'}>
            <code>{m}</code>
            <span className="sr-only">{on ? ': möglich' : ': ausgeschlossen'}</span>
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Zeile für Zeile: Was weiß der Compiler?                                                   */
/* ------------------------------------------------------------------------------------------ */

const FLOW_CODE = [
  'function formatShippedAt(shippedAt: Date | string | null): string {',
  '  if (shippedAt === null) {',
  "    return 'noch nicht versandt';",
  '  }',
  "  if (typeof shippedAt === 'string') {",
  '    shippedAt = new Date(shippedAt);',
  '  }',
  "  return shippedAt.toLocaleDateString('de-DE');",
  '}',
];

interface FlowStep {
  line: number;
  /** Typ an dieser Stelle, wie ihn Quick Info zeigt (geprüft) */
  type: string;
  members: Member[];
  where: string;
  text: string;
}

const FLOW: FlowStep[] = [
  { line: 1, type: 'string | Date | null', members: ['string', 'Date', 'null'], where: 'Start', text: 'Der Parameter hat seinen deklarierten Typ. Alle drei Fälle sind möglich.' },
  { line: 2, type: 'string | Date | null', members: ['string', 'Date', 'null'], where: 'in der Prüfung', text: 'Die Prüfung ändert noch nichts. Hier teilt sich der Weg: ja → Zeile 3, nein → Zeile 5.' },
  { line: 3, type: 'null', members: ['null'], where: 'im Ja-Zweig', text: 'Hier bleibt nur null. Das return beendet diesen Weg.' },
  { line: 5, type: 'string | Date', members: ['string', 'Date'], where: 'nach dem ersten if', text: 'Hier kommt nur der Nein-Weg an, denn der Ja-Weg endet in Zeile 3. null ist weg (Early Return).' },
  { line: 6, type: 'string', members: ['string'], where: 'rechts vom =', text: 'Im Ja-Zweig von typeof bleibt nur string. new Date(shippedAt) bekommt einen String.' },
  { line: 6, type: 'Date', members: ['Date'], where: 'nach der Zuweisung', text: 'Die Zuweisung ersetzt den Typ: Ab jetzt steckt ein Date in shippedAt.' },
  { line: 7, type: 'Date', members: ['Date'], where: 'Zusammenführung', text: 'Zwei Wege treffen sich: aus Zeile 6 kommt Date, am if vorbei (kein String) auch Date. Zusammen: Date.' },
  { line: 8, type: 'Date', members: ['Date'], where: 'vor dem Aufruf', text: 'Nur noch Date. toLocaleDateString ist erlaubt.' },
];

export function KontrollflussPlayground() {
  const [i, setI] = useState(0);
  const step = FLOW[i];
  const last = FLOW.length - 1;
  const go = (d: number) => setI((cur) => Math.min(last, Math.max(0, cur + d)));
  return (
    <div className="tsnar-mini">
      <Playground
        title="Zeile für Zeile"
        task={<p>Was weiß der Compiler an dieser Stelle über <code>shippedAt</code>?</p>}
        onReset={() => setI(0)}
        controls={
          <div className="tsnar-stepper">
            <button type="button" className="btn btn-ghost tsnar-step" aria-disabled={i === 0} onClick={() => go(-1)}>
              ← Zurück
            </button>
            <span className="tsnar-pos">
              Schritt {i + 1} von {FLOW.length}
            </span>
            <button type="button" className="btn btn-ghost tsnar-step" aria-disabled={i === last} onClick={() => go(1)}>
              Weiter →
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsnar-stack">
            <pre className="tsnar-code tsnar-lines" aria-label="Code" tabIndex={0}>
              <code>
                {FLOW_CODE.map((l, n) => (
                  <span key={n} className="tsnar-line" data-current={n + 1 === step.line ? 'true' : undefined}>
                    <span className="tsnar-ln" aria-hidden="true">
                      {n + 1}
                    </span>
                    {l}
                    {n + 1 === step.line && <span className="sr-only"> (aktuelle Zeile)</span>}
                    {'\n'}
                  </span>
                ))}
              </code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="tsnar-result">
            <p className="tsnar-verdict">
              Zeile {step.line}, {step.where}: <code className="tsnar-type">shippedAt: {step.type}</code>
            </p>
            <Chips members={step.members} label="Mitglieder der Union" />
            <p>{step.text}</p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welche Prüfung teilt wie?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type CheckId = 'eqNull' | 'looseNull' | 'typeofString' | 'typeofObject' | 'instanceofDate' | 'truthy' | 'falsy' | 'typeofNumber';

interface CheckInfo {
  code: string;
  yes: string;
  yesMembers: Member[];
  no: string;
  noMembers: Member[];
  trap: boolean;
  why: string;
}

const CHECKS: Record<CheckId, CheckInfo> = {
  eqNull: { code: 'shippedAt === null', yes: 'null', yesMembers: ['null'], no: 'string | Date', noMembers: ['string', 'Date'], trap: false, why: 'Genau ein Wert wird abgetrennt. Typisch für Early Returns.' },
  looseNull: { code: 'shippedAt == null', yes: 'null', yesMembers: ['null'], no: 'string | Date', noMembers: ['string', 'Date'], trap: false, why: 'Gleiche Teilung. == null fängt zusätzlich undefined, das hier nicht im Typ steht.' },
  typeofString: { code: "typeof shippedAt === 'string'", yes: 'string', yesMembers: ['string'], no: 'Date | null', noMembers: ['Date', 'null'], trap: false, why: 'typeof trennt primitive Typen sauber ab.' },
  typeofObject: { code: "typeof shippedAt === 'object'", yes: 'Date | null', yesMembers: ['Date', 'null'], no: 'string', noMembers: ['string'], trap: true, why: "Falle: typeof null ist 'object'. null bleibt im Ja-Zweig." },
  instanceofDate: { code: 'shippedAt instanceof Date', yes: 'Date', yesMembers: ['Date'], no: 'string | null', noMembers: ['string', 'null'], trap: false, why: 'Prüft die Prototypkette. Nur Date-Objekte kommen in den Ja-Zweig.' },
  truthy: { code: 'shippedAt', yes: 'string | Date', yesMembers: ['string', 'Date'], no: 'string | null', noMembers: ['string', 'null'], trap: true, why: "Falle: '' ist falsy. Darum steht string in beiden Zweigen." },
  falsy: { code: '!shippedAt', yes: 'string | null', yesMembers: ['string', 'null'], no: 'string | Date', noMembers: ['string', 'Date'], trap: true, why: "Umgekehrt: Der Ja-Zweig fängt null und den leeren String ''." },
  typeofNumber: { code: "typeof shippedAt === 'number'", yes: 'never', yesMembers: [], no: 'string | Date | null', noMembers: ['string', 'Date', 'null'], trap: false, why: 'Kein Mitglied passt. Im Ja-Zweig bleibt never, die leere Menge.' },
};

const CHECK_OPTIONS = (Object.keys(CHECKS) as CheckId[]).map((id) => ({ value: id, label: CHECKS[id].code }));

export function PruefungPlayground() {
  const [id, setId] = useState<CheckId>('typeofObject');
  const c = CHECKS[id];
  return (
    <div className="tsnar-mini">
      <Playground
        title="Welche Prüfung teilt wie?"
        task={<p>Eine Prüfung teilt die Union in zwei Teile: einen für den Ja-Zweig, einen für den Nein-Zweig.</p>}
        onReset={() => setId('typeofObject')}
        controls={<Select label="Prüfung im if" value={id} options={CHECK_OPTIONS} onChange={setId} />}
        previewLabel="Modell"
        preview={
          <div className="tsnar-stack">
            <pre className="tsnar-code" aria-label="Code" tabIndex={0}>
              <code>{`// shippedAt: Date | string | null\nif (${c.code}) {\n  // Ja-Zweig: ${c.yes}\n} else {\n  // Nein-Zweig: ${c.no}\n}`}</code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="tsnar-result">
            <div className="tsnar-lanes">
              <div className="tsnar-lane">
                <p className="tsnar-lane-head">
                  Ja-Zweig: <code className="tsnar-type">{c.yes}</code>
                </p>
                <Chips members={c.yesMembers} label="Ja-Zweig" />
              </div>
              <div className="tsnar-lane">
                <p className="tsnar-lane-head">
                  Nein-Zweig: <code className="tsnar-type">{c.no}</code>
                </p>
                <Chips members={c.noMembers} label="Nein-Zweig" />
              </div>
            </div>
            <p className="tsnar-why" data-trap={c.trap ? 'true' : 'false'}>
              {c.why}
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Truthiness: 0 ist auch falsy                                                              */
/* ------------------------------------------------------------------------------------------ */

type InputId = 'empty' | 'zero' | 'three';
type GuardId = 'falsy' | 'undef';

const INPUTS: Record<InputId, { label: string; value: number | undefined; js: string }> = {
  empty: { label: 'leer (undefined)', value: undefined, js: 'undefined' },
  zero: { label: '0 (stornieren)', value: 0, js: '0' },
  three: { label: '3', value: 3, js: '3' },
};
const INPUT_OPTIONS = (Object.keys(INPUTS) as InputId[]).map((id) => ({ value: id, label: INPUTS[id].label }));

const GUARDS: Record<GuardId, { label: string; code: string; test: (v: number | undefined) => boolean }> = {
  falsy: { label: '!newQuantity', code: '!newQuantity', test: (v) => !v },
  undef: { label: '=== undefined', code: 'newQuantity === undefined', test: (v) => v === undefined },
};
const GUARD_OPTIONS = (Object.keys(GUARDS) as GuardId[]).map((id) => ({ value: id, label: GUARDS[id].label }));

const OLD_QUANTITY = 2;

export function TruthinessPlayground() {
  const [input, setInput] = useState<InputId>('zero');
  const [guard, setGuard] = useState<GuardId>('falsy');
  const v = INPUTS[input];
  const g = GUARDS[guard];
  const unchanged = g.test(v.value);
  const quantity = unchanged ? OLD_QUANTITY : (v.value as number);
  const wanted = v.value === undefined ? OLD_QUANTITY : v.value;
  const ok = quantity === wanted;
  return (
    <div className="tsnar-mini">
      <Playground
        title="0 ist auch falsy"
        task={<p>Leeres Feld: nichts ändern. 0: Position stornieren.</p>}
        onReset={() => {
          setInput('zero');
          setGuard('falsy');
        }}
        controls={
          <>
            <Select label="Eingabe im Mengenfeld" value={input} options={INPUT_OPTIONS} onChange={setInput} />
            <Segmented label="Prüfung" value={guard} options={GUARD_OPTIONS} onChange={setGuard} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="tsnar-stack">
            <pre className="tsnar-code" aria-label="Code" tabIndex={0}>
              <code>{`// item = { productId: 7, quantity: 2 }\nfunction changeQuantity(item: CartItem,\n  newQuantity: number | undefined): CartItem {\n  if (${g.code}) return item;\n  return { ...item, quantity: newQuantity };\n}\nchangeQuantity(item, ${v.js});`}</code>
            </pre>
          </div>
        }
        result={
          <div role="status" className="tsnar-result">
            <p className="tsnar-verdict" data-ok={ok ? 'true' : 'false'}>
              Ergebnis: <code>quantity: {quantity}</code> {ok ? '(richtig)' : `(falsch, gewünscht: ${wanted})`}
            </p>
            <p>
              {unchanged ? `Prüfung bei ${v.js} wahr: Position bleibt unverändert.` : `Prüfung bei ${v.js} falsch: neue Menge wird übernommen.`}
            </p>
            <p className="tsnar-why">
              Compiler: In Zeile 5 ist <code>newQuantity</code> mit beiden Prüfungen <code>number</code>.
            </p>
          </div>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
