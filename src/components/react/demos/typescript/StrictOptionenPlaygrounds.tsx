'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-strict-optionen.css';

/*
 * Zwei kleine Modelle für typescript/strict-optionen. Hier läuft kein Compiler.
 * Alle Ergebnisse wurden vorab mit `tsc` 7.1.2 erzeugt (Dezember 2026), tsc 6.0.3 meldet dieselben Codes.
 * 1. Welche Zeilen meldet der Compiler? Vier Prüfungen einzeln schalten (Basis: strict: false),
 *    alle 16 Kombinationen mit tsc gemessen.
 * 2. @ts-ignore oder @ts-expect-error: was passiert, wenn der Fehler behoben ist?
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Zeilen meldet der Compiler?                                                       */
/* ------------------------------------------------------------------------------------------ */

type Flag = 'noImplicitAny' | 'strictNullChecks' | 'useUnknownInCatchVariables' | 'noUncheckedIndexedAccess';
type Flags = Record<Flag, boolean>;

const FLAG_ORDER: Flag[] = ['noImplicitAny', 'strictNullChecks', 'useUnknownInCatchVariables', 'noUncheckedIndexedAccess'];
const ALL_OFF: Flags = {
  noImplicitAny: false,
  strictNullChecks: false,
  useUnknownInCatchVariables: false,
  noUncheckedIndexedAccess: false,
};

/** Versteckt davor: interface User, users: User[], isAdmin(user), prices: Record<string, number>, save() */
const LINES = [
  'const tag = (item) => item.name;',
  'users.find(isAdmin).email;',
  "prices['A-100'].toFixed(2);",
  'try { save(); } catch (e) { e.message; }',
];

/** Gemessen mit tsc 7.1.2, Basis strict: false, die vier Optionen ausdrücklich gesetzt */
function errorsFor(f: Flags): (string | null)[] {
  return [
    f.noImplicitAny ? 'TS7006' : null,
    f.strictNullChecks ? 'TS2532' : null,
    f.strictNullChecks && f.noUncheckedIndexedAccess ? 'TS2532' : null,
    f.useUnknownInCatchVariables ? (f.strictNullChecks ? 'TS18046' : 'TS2339') : null,
  ];
}

function summary(f: Flags, errors: (string | null)[]): string {
  const found = errors.map((code, i) => (code ? `Z. ${i + 1} ${code}` : null)).filter(Boolean);
  let text = found.length === 0 ? 'Keine Fehler.' : `Fehler: ${found.join(', ')}.`;
  if (f.noUncheckedIndexedAccess && !f.strictNullChecks) text += ' noUncheckedIndexedAccess wirkt erst mit strictNullChecks.';
  else if (f.useUnknownInCatchVariables && !f.strictNullChecks) text += ' Ohne strictNullChecks heißt der Fehler TS2339.';
  return text;
}

export function FlagZeilenPlayground() {
  const [flags, setFlags] = useState<Flags>(ALL_OFF);
  const errors = errorsFor(flags);

  return (
    <div className="tsso-mini">
      <Playground
        title="Welche Zeilen meldet der Compiler?"
        task={<p>Start: strict: false. Schalte Prüfungen einzeln ein.</p>}
        onReset={() => setFlags(ALL_OFF)}
        controls={
          <div className="tsso-ctl">
            {FLAG_ORDER.map((flag) => (
              <Toggle key={flag} label={flag} checked={flags[flag]} onChange={(on) => setFlags({ ...flags, [flag]: on })} />
            ))}
          </div>
        }
        previewLabel="Code"
        preview={
          <ol className="tsso-code" aria-label="Geprüfter Code">
            {LINES.map((line, i) => (
              <li key={line} data-state={errors[i] ? 'bad' : 'ok'}>
                <code>{line}</code>
                {errors[i] && <span className="sr-only"> (Fehler {errors[i]})</span>}
              </li>
            ))}
          </ol>
        }
        result={
          <div role="status">
            <p>{summary(flags, errors)}</p>
          </div>
        }
        note={<>Modell: Ergebnisse von tsc 7.1.2, vorab erzeugt.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. @ts-ignore oder @ts-expect-error                                                         */
/* ------------------------------------------------------------------------------------------ */

type Directive = 'ignore' | 'expect';

const DIRECTIVES = [
  { value: 'ignore' as const, label: '@ts-ignore' },
  { value: 'expect' as const, label: '@ts-expect-error' },
];

/** Gemessen mit tsc 7.1.2 und 6.0.3: nur expect + repariert meldet TS2578 */
const OUTCOME: Record<Directive, Record<'broken' | 'fixed', { bad: boolean; text: string }>> = {
  ignore: {
    broken: { bad: false, text: 'Kein Fehler: Der Kommentar verschluckt TS2345.' },
    fixed: { bad: false, text: 'Kein Fehler. Der Kommentar ist überflüssig, aber niemand merkt es.' },
  },
  expect: {
    broken: { bad: false, text: 'Kein Fehler: Der erwartete Fehler TS2345 ist da.' },
    fixed: { bad: true, text: "TS2578: Unused '@ts-expect-error' directive. Lösch den Kommentar." },
  },
};

export function ExpectErrorPlayground() {
  const [directive, setDirective] = useState<Directive>('ignore');
  const [fixed, setFixed] = useState(false);
  const outcome = OUTCOME[directive][fixed ? 'fixed' : 'broken'];
  const code = `// @ts-${directive === 'ignore' ? 'ignore' : 'expect-error'}\nformatPrice(${fixed ? '1299' : "'1299'"});`;

  return (
    <div className="tsso-mini">
      <Playground
        title="Was passiert nach der Reparatur?"
        task={<p>Wähl den Kommentar und repariere den Aufruf.</p>}
        onReset={() => {
          setDirective('ignore');
          setFixed(false);
        }}
        controls={
          <div className="tsso-ctl">
            <Segmented label="Kommentar" value={directive} options={DIRECTIVES} onChange={setDirective} />
            <Toggle label="Aufruf repariert" checked={fixed} onChange={setFixed} />
          </div>
        }
        previewLabel="Code"
        preview={
          <pre className="tsso-pre" aria-label="Code mit Kommentar">
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status">
            <p className="tsso-res" data-state={outcome.bad ? 'bad' : 'ok'}>
              {outcome.text}
            </p>
          </div>
        }
        note={<>Modell: Ergebnisse von tsc 7.1.2, vorab erzeugt.</>}
      />
    </div>
  );
}
