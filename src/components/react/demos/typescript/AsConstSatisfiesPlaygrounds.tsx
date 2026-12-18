'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-as-const-satisfies.css';

/*
 * Zwei kleine Demos für typescript/as-const-satisfies (Shop-Admin: Routen, Rollen-Dropdown).
 * Hier läuft kein Compiler. Alle angezeigten Typen und Meldungen sind vorher mit dem echten
 * Compiler erzeugt: TypeScript 6.0.3 (stableTypeOrdering, über Twoslash) und tsc 7.1.2 (strict),
 * Dezember 2026. Wo die Fehlercodes abweichen, stehen beide da.
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Annotation, as, satisfies, as const satisfies                                           */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'ann' | 'as' | 'sat' | 'cs';
type CaseId = 'read' | 'typo' | 'write' | 'value';

const VARIANT_OPTIONS: { value: Variant; label: string }[] = [
  { value: 'ann', label: 'Annotation : Routes' },
  { value: 'as', label: 'as Routes' },
  { value: 'sat', label: 'satisfies Routes' },
  { value: 'cs', label: 'as const satisfies Routes' },
];

const CASES: Record<CaseId, { label: string; line: string }> = {
  read: { label: 'routes.cart lesen', line: 'const p = routes.cart;' },
  typo: { label: 'Tippfehler routes.krat', line: 'const p = routes.krat;' },
  write: { label: 'routes.cart ändern', line: "routes.cart = '/basket';" },
  value: { label: "Wert 'cart' ohne /", line: '' },
};

const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((id) => ({ value: id, label: CASES[id].label }));

interface Outcome {
  ok: boolean;
  /** Kurzform: Typ von p oder Fehlercode mit gekürzter Meldung */
  verdict: string;
  why: string;
}

/** Geprüft mit Twoslash 6.0.3 und tsc 7.1.2 (identische Codes und Texte) */
const OUTCOMES: Record<Variant, Record<CaseId, Outcome>> = {
  ann: {
    read: { ok: true, verdict: 'p: `/${string}`', why: 'Die Variable hat genau den Typ Routes. Der genaue Pfad ist vergessen.' },
    typo: { ok: true, verdict: 'p: `/${string}`, zur Laufzeit undefined', why: 'Routes erlaubt jeden String als Schlüssel. Der Tippfehler fällt nicht auf.' },
    write: { ok: true, verdict: 'kompiliert', why: 'Jeder Pfad mit / passt zu Routes.' },
    value: { ok: false, verdict: "TS2322: Type '\"cart\"' is not assignable to …", why: 'Die Annotation prüft jeden Wert gegen RoutePath.' },
  },
  as: {
    read: { ok: true, verdict: 'p: `/${string}`', why: 'as gibt der Variablen den behaupteten Typ Routes.' },
    typo: { ok: true, verdict: 'p: `/${string}`, zur Laufzeit undefined', why: 'Wie bei der Annotation: jeder Schlüssel ist erlaubt.' },
    write: { ok: true, verdict: 'kompiliert', why: 'Jeder Pfad mit / passt zu Routes.' },
    value: { ok: false, verdict: 'TS2352: Conversion of type … may be a mistake …', why: 'as meldet nur, wenn die Typen gar nicht zusammenpassen. Fehlende Schlüssel fielen nicht auf.' },
  },
  sat: {
    read: { ok: true, verdict: 'p: "/cart"', why: 'Der Typ bleibt der abgeleitete. RoutePath als Kontext hält den genauen Pfad.' },
    typo: { ok: false, verdict: "TS2339: Property 'krat' does not exist …", why: 'routes kennt genau zwei Schlüssel, krat gehört nicht dazu.' },
    write: { ok: false, verdict: "TS2322: Type '\"/basket\"' is not assignable to type '\"/cart\"'.", why: 'satisfies ist keine Annotation: cart hat den Typ "/cart".' },
    value: { ok: false, verdict: "TS2322: Type '\"cart\"' is not assignable to …", why: 'satisfies prüft jeden Wert wie die Annotation.' },
  },
  cs: {
    read: { ok: true, verdict: 'p: "/cart"', why: 'as const hält den genauen Pfad fest, satisfies prüft ihn.' },
    typo: { ok: false, verdict: "TS2339: Property 'krat' does not exist …", why: 'Die Schlüssel bleiben bekannt, der Tippfehler fällt auf.' },
    write: { ok: false, verdict: "TS2540: Cannot assign to 'cart' because it is a read-only property.", why: 'as const macht jede Eigenschaft readonly.' },
    value: { ok: false, verdict: "TS2322: Type '\"cart\"' is not assignable to …", why: 'Erst festhalten, dann prüfen: Der Pfad ohne / fällt auf.' },
  },
};

function declaration(variant: Variant, cart: string): string {
  const obj = `{ home: '/', cart: '${cart}' }`;
  switch (variant) {
    case 'ann':
      return `const routes: Routes =\n  ${obj};`;
    case 'as':
      return `const routes = ${obj}\n  as Routes;`;
    case 'sat':
      return `const routes = ${obj}\n  satisfies Routes;`;
    case 'cs':
      return `const routes = ${obj}\n  as const satisfies Routes;`;
  }
}

export function SchreibweisenPlayground() {
  const [variant, setVariant] = useState<Variant>('ann');
  const [caseId, setCaseId] = useState<CaseId>('typo');
  const o = OUTCOMES[variant][caseId];
  const c = CASES[caseId];
  const code = `type Routes = Record<string, RoutePath>;\n${declaration(variant, caseId === 'value' ? 'cart' : '/cart')}${c.line ? `\n${c.line}` : ''}`;
  const status = o.ok ? 'Kompiliert' : 'Compilerfehler';

  return (
    <div className="tacs-mini">
      <Playground
        title="Annotation, as oder satisfies?"
        task={<p>Was meldet der Compiler, welcher Typ bleibt?</p>}
        onReset={() => {
          setVariant('ann');
          setCaseId('typo');
        }}
        controls={
          <>
            <Select label="Schreibweise" value={variant} options={VARIANT_OPTIONS} onChange={setVariant} />
            <Select label="Danach" value={caseId} options={CASE_OPTIONS} onChange={setCaseId} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tacs-code" aria-label="Code" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="tacs-result">
            <p className="tacs-verdict" data-ok={o.ok}>
              <span className="tacs-badge">{status}</span> <span className="tacs-mono">{o.verdict}</span>
            </p>
            <p className="tacs-why">{o.why}</p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Welche Liste passt in welchen Parameter?                                                */
/* ------------------------------------------------------------------------------------------ */

type ListMode = 'plain' | 'const';
type ParamId = 'str' | 'roStr' | 'role' | 'roRole';

const LIST_OPTIONS: { value: ListMode; label: string }[] = [
  { value: 'plain', label: 'ohne as const' },
  { value: 'const', label: 'mit as const' },
];

const PARAMS: Record<ParamId, string> = {
  str: 'string[]',
  roStr: 'readonly string[]',
  role: 'Role[]',
  roRole: 'readonly Role[]',
};

const PARAM_OPTIONS = (Object.keys(PARAMS) as ParamId[]).map((id) => ({ value: id, label: PARAMS[id] }));

const LIST_TYPES: Record<ListMode, string> = {
  plain: 'string[]',
  const: 'readonly ["customer", "admin"]',
};

/** Geprüft mit Twoslash 6.0.3 und tsc 7.1.2 */
const FITS: Record<ListMode, Record<ParamId, Outcome>> = {
  plain: {
    str: { ok: true, verdict: 'passt', why: 'string[] in string[]: gleicher Typ.' },
    roStr: { ok: true, verdict: 'passt', why: 'Ein veränderbares Array darf überall hin, wo nur gelesen wird.' },
    role: { ok: false, verdict: 'TS2345', why: 'Die Elemente sind nur string. Nicht jeder String ist eine Role.' },
    roRole: { ok: false, verdict: 'TS2345', why: 'readonly hilft nicht: Die Elemente sind weiter nur string.' },
  },
  const: {
    str: { ok: false, verdict: 'TS2345 (tsc 7.1: TS4104)', why: 'Das Tuple ist readonly, der Parameter dürfte es ändern.' },
    roStr: { ok: true, verdict: 'passt', why: 'Der Parameter verspricht, nur zu lesen. Die Literale passen zu string.' },
    role: { ok: false, verdict: 'TS2345 (tsc 7.1: TS4104)', why: 'Die Werte passen zu Role, aber readonly passt nicht in Role[].' },
    roRole: { ok: true, verdict: 'passt', why: 'Genau richtig: nur lesen und nur die beiden Rollen.' },
  },
};

export function ReadonlyParameterPlayground() {
  const [mode, setMode] = useState<ListMode>('const');
  const [param, setParam] = useState<ParamId>('str');
  const o = FITS[mode][param];
  const code = `type Role = 'customer' | 'admin';\nconst ROLES = ['customer', 'admin']${mode === 'const' ? ' as const' : ''};\nfunction show(roles: ${PARAMS[param]}) {}\nshow(ROLES);`;
  const status = o.ok ? 'Kompiliert' : 'Compilerfehler';

  return (
    <div className="tacs-mini">
      <Playground
        title="Passt die Liste in den Parameter?"
        task={<p>Wann passt ROLES, und woran scheitert es sonst?</p>}
        onReset={() => {
          setMode('const');
          setParam('str');
        }}
        controls={
          <>
            <Segmented label="Liste" value={mode} options={LIST_OPTIONS} onChange={setMode} />
            <Select label="Parameter" value={param} options={PARAM_OPTIONS} onChange={setParam} />
          </>
        }
        previewLabel="Modell"
        preview={
          <pre className="tacs-code" aria-label="Code" tabIndex={0}>
            <code>{code}</code>
          </pre>
        }
        result={
          <div role="status" className="tacs-result">
            <p className="tacs-verdict" data-ok={o.ok}>
              <span className="tacs-badge">{status}</span> <span className="tacs-mono">{o.verdict}</span>
            </p>
            <p className="tacs-why">
              <span className="tacs-mono">{`ROLES: ${LIST_TYPES[mode]}`}</span>. {o.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
