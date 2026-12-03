'use client';

import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import GoodBadStage from '../../GoodBadStage';
import '../../../../styles/demos/formulare.css';

type Shipping = 'standard' | 'express';
type Field = 'name' | 'email' | 'terms';
type Errors = Partial<Record<Field, string>>;

interface Values {
  name: string;
  email: string;
  shipping: Shipping;
  terms: boolean;
}

const EMPTY: Values = { name: '', email: '', shipping: 'standard', terms: false };
const FIELDS: Field[] = ['name', 'email', 'terms'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SHIPPING: { value: Shipping; label: string }[] = [
  { value: 'standard', label: 'Standard (3 bis 5 Werktage)' },
  { value: 'express', label: 'Express (1 Werktag)' },
];

/** Dieselben Regeln für beide Varianten. Nur die Rückmeldung unterscheidet sich. */
function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = 'Bitte gib deinen Namen ein.';
  if (!v.email.trim()) e.email = 'Bitte gib deine E-Mail-Adresse ein.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Die E-Mail-Adresse braucht ein @ und eine Domain, z.B. name@example.com.';
  if (!v.terms) e.terms = 'Bitte akzeptiere die AGB, sonst können wir nicht liefern.';
  return e;
}

/**
 * Lektion Formulare: dasselbe Bestellformular, schlecht und gut gebaut.
 * Mit dem Inspector sieht man beim Tabben, was ein Screenreader vorlesen würde.
 */
export default function FormLab() {
  return (
    <GoodBadStage
      title="Formular-Labor: dieselbe Bestellung, zwei Bauweisen"
      inspector="announce"
      task={
        <p>
          Klicke ins erste Feld und gehe mit <kbd>Tab</kbd> durch das Formular. Tippe etwas ein und schicke es dann
          mit einem Fehler ab, zum Beispiel ohne <code>@</code> in der E-Mail. Vergleiche, was rechts angesagt wird.
        </p>
      }
      bad={<BadForm />}
      good={<GoodForm />}
      badNote={
        <>
          Die Felder haben nur Platzhalter. Sobald du tippst, ist die Beschriftung weg. Der Inspector nutzt den Platzhalter
          als Notlösung, nicht jeder Screenreader tut das. Die Optionsfelder und die Checkbox sind unbeschriftet, weil der
          Text daneben nicht mit ihnen verknüpft ist. Fehler sind nur ein roter Rahmen, und „Absenden“ ist ein{' '}
          <code>&lt;div&gt;</code>: Mit der Tastatur kommst du gar nicht hin.
        </>
      }
      goodNote={
        <>
          Jedes Feld hat ein sichtbares <code>&lt;label&gt;</code>, die Lieferart steckt in <code>fieldset</code> und{' '}
          <code>legend</code>. <code>autocomplete</code> hilft beim Ausfüllen. Nach dem Absenden landet der Fokus auf der
          Fehlerliste. Jedes fehlerhafte Feld meldet „ungültige Eingabe“ und liest den Fehlertext über{' '}
          <code>aria-describedby</code> mit vor.
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------- Schlecht */

function BadForm() {
  const radioName = useId();
  const [v, setV] = useState<Values>(EMPTY);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);
  const errors = tried ? validate(v) : {};

  const update = (patch: Partial<Values>) => {
    setV((old) => ({ ...old, ...patch }));
    setDone(false);
  };

  const submit = () => {
    setTried(true);
    setDone(Object.keys(validate(v)).length === 0);
  };

  return (
    <div className="fo-form fo-form--bad">
      <input
        className={`fo-bad-input ${errors.name ? 'is-red' : ''}`}
        type="text"
        placeholder="Name"
        value={v.name}
        onChange={(e) => update({ name: e.target.value })}
      />
      <input
        className={`fo-bad-input ${errors.email ? 'is-red' : ''}`}
        type="text"
        placeholder="E-Mail"
        value={v.email}
        onChange={(e) => update({ email: e.target.value })}
      />
      <div className="fo-bad-question">Lieferart</div>
      <div className="fo-bad-options">
        {SHIPPING.map((s) => (
          <span key={s.value} className="fo-bad-option">
            <input
              type="radio"
              name={radioName}
              value={s.value}
              checked={v.shipping === s.value}
              onChange={() => update({ shipping: s.value })}
            />{' '}
            {s.label}
          </span>
        ))}
      </div>
      <div className={`fo-bad-option ${errors.terms ? 'is-red' : ''}`}>
        <input type="checkbox" checked={v.terms} onChange={(e) => update({ terms: e.target.checked })} /> Ich akzeptiere die AGB
      </div>
      <div className="fo-fakebtn" onClick={submit}>
        Absenden
      </div>
      {done && <div className="fo-bad-done">Danke!</div>}
    </div>
  );
}

/* ---------------------------------------------------------------- Gut */

function GoodForm() {
  const id = useId();
  const ids: Record<Field, string> = { name: `${id}-name`, email: `${id}-email`, terms: `${id}-terms` };
  const errId = (f: Field) => `${ids[f]}-error`;
  const hintId = `${id}-email-hint`;
  const summaryTitleId = `${id}-summary-title`;

  const [v, setV] = useState<Values>(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [focusTick, setFocusTick] = useState(0);
  const summaryRef = useRef<HTMLDivElement>(null);

  // Fehler erst nach dem ersten Absenden zeigen, danach bei jeder Änderung neu prüfen
  const errors = submitted ? validate(v) : {};
  const errorFields = FIELDS.filter((f) => errors[f]);

  // Nach dem Absenden mit Fehlern: Fokus auf die Zusammenfassung (bleibt in der Bühne)
  useEffect(() => {
    if (focusTick > 0) summaryRef.current?.focus();
  }, [focusTick]);

  const update = (patch: Partial<Values>) => {
    setV((old) => ({ ...old, ...patch }));
    setDone(false);
  };

  const onSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(v);
    if (Object.keys(errs).length > 0) {
      setDone(false);
      setFocusTick((n) => n + 1);
    } else {
      setDone(true);
    }
  };

  const invalid = (f: Field) => (errors[f] ? true : undefined);

  return (
    <form className="fo-form" noValidate onSubmit={onSubmit}>
      <p className="fo-req">Alle Felder sind Pflichtfelder.</p>

      {errorFields.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} role="group" aria-labelledby={summaryTitleId} className="fo-summary">
          <h4 id={summaryTitleId} className="fo-summary-title">
            {errorFields.length === 1 ? '1 Fehler' : `${errorFields.length} Fehler`} im Formular
          </h4>
          <ul className="fo-summary-list">
            {errorFields.map((f) => (
              <li key={f}>
                <a
                  href={`#${ids[f]}`}
                  onClick={(e) => {
                    // Kein Sprung in der URL, nur Fokus aufs Feld
                    e.preventDefault();
                    document.getElementById(ids[f])?.focus();
                  }}
                >
                  {errors[f]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="fo-field">
        <label htmlFor={ids.name} className="fo-label">
          Name
        </label>
        <input
          id={ids.name}
          className="fo-input"
          type="text"
          autoComplete="name"
          required
          aria-invalid={invalid('name')}
          aria-describedby={errors.name ? errId('name') : undefined}
          value={v.name}
          onChange={(e) => update({ name: e.target.value })}
        />
        {errors.name && <ErrorText id={errId('name')} text={errors.name} />}
      </div>

      <div className="fo-field">
        <label htmlFor={ids.email} className="fo-label">
          E-Mail-Adresse
        </label>
        <p id={hintId} className="fo-hint">
          Für die Bestellbestätigung.
        </p>
        <input
          id={ids.email}
          className="fo-input"
          type="email"
          autoComplete="email"
          placeholder="z.B. name@example.com"
          required
          aria-invalid={invalid('email')}
          aria-describedby={errors.email ? `${hintId} ${errId('email')}` : hintId}
          value={v.email}
          onChange={(e) => update({ email: e.target.value })}
        />
        {errors.email && <ErrorText id={errId('email')} text={errors.email} />}
      </div>

      <fieldset className="fo-fieldset">
        <legend className="fo-label">Lieferart</legend>
        {SHIPPING.map((s) => (
          <div key={s.value} className="fo-option">
            <input
              id={`${id}-ship-${s.value}`}
              type="radio"
              name={`${id}-shipping`}
              value={s.value}
              checked={v.shipping === s.value}
              onChange={() => update({ shipping: s.value })}
            />
            <label htmlFor={`${id}-ship-${s.value}`}>{s.label}</label>
          </div>
        ))}
      </fieldset>

      <div className="fo-field">
        <div className="fo-option">
          <input
            id={ids.terms}
            type="checkbox"
            required
            aria-invalid={invalid('terms')}
            aria-describedby={errors.terms ? errId('terms') : undefined}
            checked={v.terms}
            onChange={(e) => update({ terms: e.target.checked })}
          />
          <label htmlFor={ids.terms}>Ich akzeptiere die AGB</label>
        </div>
        {errors.terms && <ErrorText id={errId('terms')} text={errors.terms} />}
      </div>

      <button type="submit" className="fo-submit">
        Absenden
      </button>
      {/* Kurze Erfolgsmeldung, nur nach eigenem Klick. Die Region steht von Anfang an im DOM. */}
      <p role="status" className="fo-success">
        {done ? 'Danke! Deine Bestellung ist angekommen.' : ''}
      </p>
    </form>
  );
}

function ErrorText({ id, text }: { id: string; text: string }) {
  return (
    <p id={id} className="fo-error">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3 2.5 20h19L12 3Z" />
        <path d="M12 10v4M12 17v.5" />
      </svg>
      <span>{text}</span>
    </p>
  );
}
