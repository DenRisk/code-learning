'use client';

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type SubmitEvent } from 'react';
import { flushSync } from 'react-dom';
import { z } from 'zod';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-formulare-praxis.css';

// Drei kleine Demos zur Lektion „Formulare in der Praxis“. Echte Formulare mit echtem zod-Schema, nichts wird gesendet.

const AddressSchema = z.object({
  email: z.email('Gib deine E-Mail-Adresse mit @ ein.'),
  zip: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Die Postleitzahl hat 5 Ziffern.'),
});
type FieldName = keyof z.infer<typeof AddressSchema>;
type Errors = Partial<Record<FieldName, string>>;

const LABELS: Record<FieldName, string> = { email: 'E-Mail', zip: 'Postleitzahl' };

function checkForm(form: HTMLFormElement): Errors {
  const result = AddressSchema.safeParse(Object.fromEntries(new FormData(form)));
  if (result.success) return {};
  const { fieldErrors } = z.flattenError(result.error);
  return { email: fieldErrors.email?.[0], zip: fieldErrors.zip?.[0] };
}

const hasErrors = (errors: Errors) => Boolean(errors.email || errors.zip);

type FieldProps = ComponentProps<'input'> & {
  label: string;
  error?: string;
  /** Nur für die erste Demo: Attribute weglassen */
  markInvalid?: boolean;
  describe?: boolean;
};

function Field({ label, error, markInvalid = true, describe = true, ...rest }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="rfp-field" data-error={error ? 'true' : undefined}>
      <label htmlFor={id}>{label}</label>
      <input
        {...rest}
        id={id}
        autoComplete="off"
        aria-invalid={error && markInvalid ? true : undefined}
        aria-describedby={error && describe ? errorId : undefined}
      />
      {error && (
        <p id={errorId} className="rfp-error">
          <span aria-hidden="true">✗ </span>
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- 1. Was ein Screenreader zum Feld hört (Modell) ---------- */

/** Liest nur, was wirklich im DOM steht. Reihenfolge und Wortlaut sind ein Modell. */
function readField(input: HTMLInputElement): string {
  const describedBy = input.getAttribute('aria-describedby')?.split(' ') ?? [];
  const description = describedBy
    .map((id) => document.getElementById(id))
    .map((el) => [...(el?.childNodes ?? [])].filter((n) => !(n instanceof Element && n.getAttribute('aria-hidden') === 'true')))
    .map((nodes) => nodes.map((n) => n.textContent).join(''));
  return [
    input.labels?.[0]?.textContent,
    'Eingabefeld',
    input.getAttribute('aria-invalid') === 'true' && 'ungültig',
    input.value,
    ...description,
  ]
    .filter(Boolean)
    .join(', ');
}

export function ScreenreaderDemo() {
  const [run, setRun] = useState(0);
  const [markInvalid, setMarkInvalid] = useState(false);
  const [describe, setDescribe] = useState(false);
  const [heard, setHeard] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Nach dem Commit aus dem echten DOM lesen
  useEffect(() => {
    if (inputRef.current) setHeard(readField(inputRef.current));
  }, [markInvalid, describe, run]);

  let result: ReactNode;
  if (markInvalid && describe) result = <>Jetzt kommt alles an: dass etwas falsch ist und was zu tun ist.</>;
  else if (markInvalid) result = <>„Ungültig“ kommt an, der Grund fehlt. Der Text steht nur daneben.</>;
  else if (describe) result = <>Der Grund kommt an. Dass der Wert abgelehnt wurde, sagt das Feld selbst noch nicht.</>;
  else result = <>Auf dem Bildschirm steht ein Fehler. Im Feld selbst ist davon nichts zu hören.</>;

  return (
    <MiniPlayground
      title="Was hört man im Feld?"
      task="Schalte die beiden Attribute ein und lies die Ansage."
      onReset={() => {
        setRun(run + 1);
        setMarkInvalid(false);
        setDescribe(false);
      }}
      controls={
        <>
          <Toggle label="aria-invalid" checked={markInvalid} onChange={setMarkInvalid} />
          <Toggle label="aria-describedby" checked={describe} onChange={setDescribe} />
        </>
      }
      result={result}
    >
      <div className="rfp-card" data-a11y-demo={markInvalid && describe ? undefined : 'bad'}>
        <Field
          key={run}
          ref={inputRef}
          label={LABELS.zip}
          name="zip"
          inputMode="numeric"
          defaultValue="1011"
          error="Die Postleitzahl hat 5 Ziffern."
          markInvalid={markInvalid}
          describe={describe}
          onChange={(e) => setHeard(readField(e.currentTarget))}
        />
      </div>
      <p className="rfp-heard">
        <strong>Ansage (vereinfachtes Modell)</strong>
        <span>„{heard}“</span>
      </p>
    </MiniPlayground>
  );
}

/* ---------- 2. Fokus nach dem Absenden ---------- */

type FocusMode = 'none' | 'focus';

const FOCUS_CODE = `function showErrors(form: HTMLFormElement, next: Errors) {
  flushSync(() => setErrors(next));
  form
    .querySelector<HTMLElement>('[aria-invalid="true"]')
    ?.focus();
}`;

function nameOfActive(form: HTMLFormElement): string {
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && form.contains(active)) return `Feld „${active.labels?.[0]?.textContent}“`;
  if (active instanceof HTMLButtonElement && form.contains(active)) return `Knopf „${active.textContent}“`;
  return 'nicht im Formular';
}

export function FokusDemo() {
  const [run, setRun] = useState(0);
  const [mode, setMode] = useState<FocusMode>('none');
  const [errors, setErrors] = useState<Errors>({});
  const [focus, setFocus] = useState<string | null>(null);

  const restart = (next: FocusMode) => {
    setRun(run + 1);
    setMode(next);
    setErrors({});
    setFocus(null);
  };

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const next = checkForm(form);
    flushSync(() => setErrors(next));
    if (mode === 'focus') form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    setFocus(nameOfActive(form));
  }

  let result: ReactNode;
  if (focus === null) result = <>Die E-Mail stimmt, der Postleitzahl fehlt eine Ziffer.</>;
  else if (!hasErrors(errors)) result = <>Alles richtig, also gibt es kein Feld zum Anspringen.</>;
  else if (mode === 'none') result = <>Der Fokus hat sich nicht bewegt. Wer nicht hinsieht, merkt nichts vom Fehler.</>;
  else result = <>Der Fokus steht im falschen Feld. Du kannst sofort tippen und hörst den Fehler.</>;

  return (
    <MiniPlayground
      title="Wo steht der Fokus?"
      task="Speichere die Adresse in beiden Varianten."
      onReset={() => restart('none')}
      controls={
        <Segmented
          label="Nach dem Absenden"
          value={mode}
          onChange={restart}
          options={[
            { value: 'none', label: 'nur Text zeigen' },
            { value: 'focus', label: 'Fokus setzen' },
          ]}
        />
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={FOCUS_CODE} label="Code für „Fokus setzen“" /> }]}
    >
      <form key={run} className="rfp-card" onSubmit={handleSubmit} noValidate>
        <Field label={LABELS.email} name="email" type="email" defaultValue="ada@example.com" error={errors.email} />
        <Field label={LABELS.zip} name="zip" inputMode="numeric" defaultValue="1011" error={errors.zip} />
        <button type="submit" className="rfp-btn">
          Speichern
        </button>
      </form>
      <Facts items={[{ label: 'Fokus nach dem Absenden', value: focus ?? 'noch nicht abgesendet' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Wann prüfen? ---------- */

type Timing = 'submit' | 'blur' | 'change';

const TIMING_START: Record<Timing, ReactNode> = {
  submit: <>Tippe in Ruhe. Geprüft wird erst beim Speichern.</>,
  blur: <>Tippe ins erste Feld und geh dann weiter ins zweite.</>,
  change: <>Tippe den ersten Buchstaben deiner E-Mail.</>,
};
const TIMING_ERROR: Record<Timing, ReactNode> = {
  submit: <>Alle Fehler kommen auf einmal. Beim Verbessern verschwindet jeder, sobald sein Feld stimmt.</>,
  blur: <>Der Fehler erscheint, während du schon im nächsten Feld bist.</>,
  change: <>Du bist noch nicht fertig und siehst schon einen Fehler.</>,
};

export function ZeitpunktDemo() {
  const [run, setRun] = useState(0);
  const [timing, setTiming] = useState<Timing>('submit');
  const [errors, setErrors] = useState<Errors>({});
  const [first, setFirst] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const restart = (next: Timing) => {
    setRun(run + 1);
    setTiming(next);
    setErrors({});
    setFirst(null);
    setSaved(false);
  };

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const next = checkForm(form);
    flushSync(() => {
      setErrors(next);
      setSaved(!hasErrors(next));
      if (hasErrors(next)) setFirst(first ?? 'beim Speichern');
    });
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  function checkField(name: FieldName, input: HTMLInputElement, trigger: 'blur' | 'change') {
    if (trigger === 'change') setSaved(false);
    // Ein sichtbarer Fehler wird in jeder Variante beim Tippen neu geprüft
    if (trigger !== timing && !(trigger === 'change' && errors[name])) return;
    if (!input.form) return;
    const message = checkForm(input.form)[name];
    setErrors({ ...errors, [name]: message });
    if (message && first === null) {
      const count = input.value.length;
      setFirst(trigger === 'blur' ? `beim Verlassen von „${LABELS[name]}“` : `nach ${count} Zeichen`);
    }
  }

  const field = (name: FieldName) => ({
    label: LABELS[name],
    name,
    error: errors[name],
    onChange: (e: { currentTarget: HTMLInputElement }) => checkField(name, e.currentTarget, 'change'),
    onBlur: (e: { currentTarget: HTMLInputElement }) => checkField(name, e.currentTarget, 'blur'),
  });

  let result: ReactNode;
  if (saved) result = <>Alles richtig. In dieser Demo wird nichts gesendet.</>;
  else if (hasErrors(errors)) result = TIMING_ERROR[timing];
  else if (first !== null) result = <>Der sichtbare Fehler ist weg, sobald das Feld stimmt.</>;
  else result = TIMING_START[timing];

  return (
    <MiniPlayground
      title="Wann soll der Fehler kommen?"
      task="Fülle das Formular aus, wie du es sonst tust. Vergleiche die drei Zeitpunkte."
      onReset={() => restart('submit')}
      controls={
        <Segmented
          label="Zuerst prüfen beim"
          value={timing}
          onChange={restart}
          options={[
            { value: 'submit', label: 'Speichern' },
            { value: 'blur', label: 'Verlassen' },
            { value: 'change', label: 'Tippen' },
          ]}
        />
      }
      result={result}
    >
      <form key={run} className="rfp-card rfp-card--steady" onSubmit={handleSubmit} noValidate>
        <Field {...field('email')} type="email" />
        <Field {...field('zip')} inputMode="numeric" />
        <button type="submit" className="rfp-btn">
          Speichern
        </button>
      </form>
      <Facts items={[{ label: 'Erster Fehler', value: first ?? 'noch keiner' }]} />
    </MiniPlayground>
  );
}
