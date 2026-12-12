'use client';

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import GoodBadStage, { type Variant } from '../../GoodBadStage';
import { Playground } from '@/components/playground/Playground';
import { Segmented } from '@/components/playground/controls';
import { announce, getName } from '@/lib/a11y';
import '../../../../styles/demos/formulare-vertiefung.css';

/*
 * Demos für accessibility/formulare-vertiefung.
 * Messwerte (aria-invalid, document.activeElement, aria-current, input.type) liest die Seite aus dem echten DOM.
 * Die „Ausgabe“ ist eine vereinfachte Simulation (lib/a11y), kein echter Screenreader.
 * Nichts wird gesendet, nichts gespeichert. Kein Fokus wird festgehalten: Tab führt immer hinaus.
 */

/* ================================================================ Hilfen */

/** Kurze Beschreibung eines Elements für die Messwerte, z.B. button „Weiter“ */
function short(el: Element | null): string {
  if (!el || el === document.body || el === document.documentElement) return 'body';
  const tag = el.tagName.toLowerCase();
  let name = getName(el).name.replace(/\s+/g, ' ').trim();
  if (name.length > 34) name = `${name.slice(0, 32)}…`;
  return name ? `${tag} „${name}“` : tag;
}

type Line = { id: number; text: string };

function useLog(max = 3) {
  const [lines, setLines] = useState<Line[]>([]);
  const counter = useRef(0);
  const add = useCallback(
    (text: string) => setLines((l) => [...(max > 1 ? l.slice(-(max - 1)) : []), { id: ++counter.current, text }]),
    [max],
  );
  const clear = useCallback(() => setLines([]), []);
  return { lines, add, clear };
}

function LogView({ lines, empty, extra }: { lines: Line[]; empty: ReactNode; extra?: ReactNode }) {
  const titleId = useId();
  return (
    <div className="fvt-log">
      <p className="fvt-log-title">
        <span id={titleId}>Ausgabe (vereinfacht)</span>
        {extra}
      </p>
      {/* Feste Höhe, scrollbar und per Tab erreichbar. aria-live="off": die Simulation soll echte Screenreader nicht zuquatschen. */}
      <div className="fvt-log-box" role="log" aria-live="off" aria-labelledby={titleId} tabIndex={0}>
        {lines.length === 0 ? (
          <p className="fvt-log-empty">{empty}</p>
        ) : (
          <ol>
            {lines.map((l, i) => (
              <li key={l.id} data-latest={i === lines.length - 1 || undefined}>
                {l.text}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

/* ================================================================ 1. Fehler-Timing */

type Mode = 'input' | 'blur' | 'submit';
type Field = 'email' | 'zip';

const MODES = [
  { value: 'input', label: 'Tippen' },
  { value: 'blur', label: 'Verlassen' },
  { value: 'submit', label: 'Absenden' },
] as const satisfies readonly { value: Mode; label: string }[];

function checkEmail(raw: string): string {
  const v = raw.trim();
  if (!v) return 'Gib deine E-Mail-Adresse ein.';
  const at = v.lastIndexOf('@');
  if (at === -1) return 'Die E-Mail-Adresse braucht ein @.';
  if (at === 0) return 'Vor dem @ fehlt dein Name.';
  const domain = v.slice(at + 1);
  if (!domain) return 'Nach dem @ fehlt die Domain.';
  if (!/^[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(domain)) return 'Nach dem @ fehlt die Endung, z.B. .de.';
  return '';
}

function checkZip(raw: string): string {
  const v = raw.trim();
  if (!v) return 'Gib deine Postleitzahl ein.';
  if (!/^\d+$/.test(v)) return 'Die PLZ darf nur Ziffern enthalten.';
  if (v.length !== 5) return `Die PLZ hat ${v.length} statt 5 Ziffern.`;
  return '';
}

const CHECK: Record<Field, (v: string) => string> = { email: checkEmail, zip: checkZip };
const EMPTY = { email: '', zip: '' };

const idsFor = (uid: string) => ({
  email: `fvt-${uid}-email`,
  zip: `fvt-${uid}-zip`,
  summary: `fvt-${uid}-sum`,
  sumTitle: `fvt-${uid}-sumt`,
});

export function ErrorTimingPlayground() {
  const uid = useId().replace(/:/g, '');
  const ids = idsFor(uid);
  const [mode, setMode] = useState<Mode>('input');
  const [values, setValues] = useState<Record<Field, string>>(EMPTY);
  // '' = kein Fehler sichtbar
  const [errors, setErrors] = useState<Record<Field, string>>(EMPTY);
  const [summary, setSummary] = useState<{ field: Field; message: string }[]>([]);
  const [status, setStatus] = useState('');
  const [typingAnnouncements, setTypingAnnouncements] = useState(0);
  const [measure, setMeasure] = useState({ email: '', zip: '', focus: '' });
  const formRef = useRef<HTMLFormElement>(null);
  const { lines, add, clear } = useLog(1);

  const reset = (next: Mode = mode) => {
    setMode(next);
    setValues(EMPTY);
    setErrors(EMPTY);
    setSummary([]);
    setStatus('');
    setTypingAnnouncements(0);
    clear();
  };

  const remeasure = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    const attr = (f: Field) => document.getElementById(idsFor(uid)[f])?.getAttribute('aria-invalid') ?? '–';
    const ae = document.activeElement;
    setMeasure({ email: attr('email'), zip: attr('zip'), focus: ae && form.contains(ae) ? short(ae) : `außerhalb: ${short(ae)}` });
  }, [uid]);

  // Nach jedem Rendern neu messen, dazu bei Fokuswechseln
  useEffect(() => {
    const frame = requestAnimationFrame(remeasure);
    return () => cancelAnimationFrame(frame);
  });
  useEffect(() => {
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(remeasure);
    };
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [remeasure]);

  const onChange = (field: Field, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setStatus('');
    const err = CHECK[field](value);
    if (mode === 'input') {
      // Schlecht: prüft bei jedem Zeichen, die Meldung steckt in role="alert"
      if (err && err !== errors[field]) {
        add(`Ansage (alert): ${err}`);
        setTypingAnnouncements((n) => n + 1);
      }
      setErrors((e) => ({ ...e, [field]: err }));
    } else if (errors[field] && !err) {
      // Ein sichtbarer Fehler verschwindet still, sobald er behoben ist
      setErrors((e) => ({ ...e, [field]: '' }));
      setSummary((s) => s.filter((x) => x.field !== field));
    }
  };

  const onBlur = (field: Field) => {
    if (mode !== 'blur' || !values[field]) return;
    setErrors((e) => ({ ...e, [field]: CHECK[field](values[field]) }));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next = { email: checkEmail(values.email), zip: checkZip(values.zip) };
    setErrors(next);
    const list = (['email', 'zip'] as const).filter((f) => next[f]).map((f) => ({ field: f, message: next[f] }));
    if (list.length === 0) {
      setSummary([]);
      setStatus('Alles korrekt. In der Demo wird nichts gesendet.');
      add('Ansage (status): Alles korrekt.');
      return;
    }
    // Erst das DOM aktualisieren (Zusammenfassung sichtbar), dann sofort den Fokus setzen
    flushSync(() => {
      setStatus('');
      setSummary(mode === 'submit' ? list : []);
    });
    const ids = idsFor(uid);
    document.getElementById(mode === 'submit' ? ids.summary : ids[list[0].field])?.focus();
  };

  // Simulierte Ausgabe beim Fokus (nur innerhalb des Formulars)
  const onFocus = (e: React.FocusEvent<HTMLFormElement>) => {
    const el = e.target as Element;
    if (el === e.currentTarget) return;
    add(`Fokus: ${announce(el)}`);
  };

  const field = (f: Field, label: string, hint: string, extra: Record<string, string>) => {
    const err = errors[f];
    return (
      <div className="fvt-field">
        <div className="fvt-lrow">
          <label htmlFor={ids[f]}>{label}</label>
          <span id={`${ids[f]}-hint`} className="fvt-hint">
            {hint}
          </span>
        </div>
        <input
          id={ids[f]}
          name={f}
          required
          value={values[f]}
          aria-invalid={err ? true : undefined}
          aria-describedby={`${ids[f]}-hint ${ids[f]}-err`}
          onChange={(e) => onChange(f, e.target.value)}
          onBlur={() => onBlur(f)}
          {...extra}
        />
        {/* Immer im DOM. Nur in der schlechten Variante eine Live-Region. */}
        <p id={`${ids[f]}-err`} className="fvt-error" role={mode === 'input' ? 'alert' : undefined}>
          {err}
        </p>
      </div>
    );
  };

  return (
    <div className="fvt-mini">
      <Playground
        title="Fehler-Timing"
        // Die Aufgabe steht im Lektionstext direkt darüber, das spart Höhe am Handy
        task={null}
        onReset={() => reset()}
        controls={<Segmented label="Prüfen beim …" value={mode} options={MODES} onChange={(m) => reset(m)} />}
        preview={
          <div className="fvt-stage" data-a11y-demo={mode === 'input' ? 'bad' : undefined}>
            <form ref={formRef} noValidate onSubmit={onSubmit} onFocus={onFocus} className="fvt-form">
              <div id={ids.summary} tabIndex={-1} role="group" aria-labelledby={ids.sumTitle} className="fvt-summary" hidden={summary.length === 0}>
                <h4 id={ids.sumTitle}>{summary.length === 1 ? '1 Fehler im Formular' : `${summary.length} Fehler im Formular`}</h4>
                <ul>
                  {summary.map((s) => (
                    <li key={s.field}>
                      <a
                        href={`#${ids[s.field]}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(ids[s.field])?.focus();
                        }}
                      >
                        {s.message}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              {field('email', 'E-Mail-Adresse', 'z.B. name@example.com', { type: 'email', autoComplete: 'email', spellCheck: 'false' })}
              {field('zip', 'PLZ', '5 Ziffern', { inputMode: 'numeric', autoComplete: 'postal-code' })}
              <div className="fvt-row">
                <button type="submit" className="fvt-btn fvt-btn--dark">
                  Absenden
                </button>
                <p role="status" className="fvt-status">
                  {status}
                </p>
              </div>
            </form>
            <LogView
              lines={lines}
              empty="Klick in ein Feld."
              extra={<span>Ansagen beim Tippen: {typingAnnouncements}</span>}
            />
          </div>
        }
        computed={[
          { label: 'aria-invalid', value: `E-Mail ${measure.email} · PLZ ${measure.zip}` },
          { label: 'Fokus', value: measure.focus || '…' },
        ]}
      />
    </div>
  );
}

/* ================================================================ 2. Assistent mit drei Schritten */

const STEPS = ['Kontakt', 'Adresse', 'Prüfen'] as const;

function Wizard({ variant, rootId }: { variant: Variant; rootId: string }) {
  const good = variant === 'good';
  const uid = useId().replace(/:/g, '');
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [data, setData] = useState({ email: '', zip: '' });
  const [error, setError] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const moveFocus = useRef<'heading' | 'field' | null>(null);

  useEffect(() => {
    const target = moveFocus.current;
    if (!target) return;
    moveFocus.current = null;
    if (target === 'heading') headingRef.current?.focus();
    else fieldRef.current?.focus();
  });

  const key = step === 0 ? 'email' : 'zip';
  const go = (next: number) => {
    setError('');
    setStep(next);
    if (good) moveFocus.current = 'heading';
  };

  const onNext = () => {
    if (step < 2) {
      const err = step === 0 ? checkEmail(data.email) : checkZip(data.zip);
      if (err) {
        setError(good ? err : 'Ungültig');
        if (good) moveFocus.current = 'field';
        return;
      }
      go(step + 1);
      return;
    }
    setDone(true);
    if (good) moveFocus.current = 'heading';
  };

  const onBack = () => {
    // Schlecht: Zurück verwirft die Eingaben
    if (!good) setData({ email: '', zip: '' });
    go(step - 1);
  };

  const restart = () => {
    setDone(false);
    setData({ email: '', zip: '' });
    go(0);
  };

  const fieldId = `fvt-${uid}-f`;
  const errId = `fvt-${uid}-e`;

  return (
    <div id={rootId} className="fvt-wiz">
      {good ? (
        <ol className="fvt-steps" aria-label="Fortschritt">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={!done && i === step ? 'step' : undefined} className={i < step || done ? 'is-done' : undefined}>
              {(i < step || done) && <span className="sr-only">abgeschlossen: </span>}
              {i + 1}. {s}
            </li>
          ))}
        </ol>
      ) : (
        <div className="fvt-dots">
          {STEPS.map((s, i) => (
            <span key={s} className={i <= step ? 'is-on' : undefined} />
          ))}
        </div>
      )}

      <h4 ref={headingRef} tabIndex={good ? -1 : undefined} className="fvt-wiz-h">
        {good ? (done ? 'Danke, Bestellung eingegangen (Demo)' : `Schritt ${step + 1} von 3: ${STEPS[step]}`) : 'Bestellung'}
      </h4>

      {done ? (
        <p className="fvt-wiz-text">{good ? 'Nichts wurde gesendet.' : 'Fertig.'}</p>
      ) : step < 2 ? (
        <div className="fvt-field">
          <label htmlFor={fieldId}>{step === 0 ? 'E-Mail-Adresse' : 'PLZ'}</label>
          <input
            ref={fieldRef}
            id={fieldId}
            key={step}
            value={data[key]}
            autoComplete={step === 0 ? 'email' : 'postal-code'}
            inputMode={step === 0 ? 'email' : 'numeric'}
            aria-invalid={good && error ? true : undefined}
            aria-describedby={good ? errId : undefined}
            className={error ? 'is-wrong' : undefined}
            onChange={(e) => {
              setData((d) => ({ ...d, [key]: e.target.value }));
              if (error && !(step === 0 ? checkEmail : checkZip)(e.target.value)) setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onNext();
              }
            }}
          />
          <p id={errId} className="fvt-error">
            {error}
          </p>
        </div>
      ) : (
        <dl className="fvt-review">
          <div>
            <dt>E-Mail-Adresse</dt>
            <dd>
              {data.email}
              {good && (
                <button type="button" className="fvt-link" onClick={() => go(0)}>
                  Ändern<span className="sr-only"> E-Mail-Adresse</span>
                </button>
              )}
            </dd>
          </div>
          <div>
            <dt>PLZ</dt>
            <dd>
              {data.zip}
              {good && (
                <button type="button" className="fvt-link" onClick={() => go(1)}>
                  Ändern<span className="sr-only"> PLZ</span>
                </button>
              )}
            </dd>
          </div>
        </dl>
      )}

      <div className="fvt-row">
        {done ? (
          <button type="button" className="fvt-btn" onClick={restart}>
            Neu starten
          </button>
        ) : (
          <>
            {step > 0 && (
              <button type="button" className="fvt-btn" onClick={onBack}>
                Zurück
              </button>
            )}
            <button type="button" className="fvt-btn fvt-btn--dark" onClick={onNext}>
              {step < 2 ? 'Weiter' : 'Kostenpflichtig bestellen'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function WizardInspector({ rootId, variant }: { rootId: string; variant: Variant }) {
  const [focus, setFocus] = useState('');
  const [current, setCurrent] = useState('');
  const [said, setSaid] = useState('');

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const root = document.getElementById(rootId);
      if (!root) return;
      const ae = document.activeElement;
      const inside = !!ae && root.contains(ae);
      setFocus(inside ? short(ae) : `außerhalb: ${short(ae)}`);
      const cur = root.querySelector('[aria-current="step"]');
      setCurrent(cur ? `„${cur.textContent?.trim()}“` : 'fehlt');
      setSaid(inside && ae ? announce(ae) : '');
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const root = document.getElementById(rootId);
    const mo = new MutationObserver(later);
    if (root) mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [rootId, variant]);

  return (
    <dl className="fvt-measure">
      <div>
        <dt>document.activeElement</dt>
        <dd>{focus}</dd>
      </div>
      <div>
        <dt>aria-current=&quot;step&quot;</dt>
        <dd>{current}</dd>
      </div>
      <div>
        <dt>Ausgabe (vereinfacht)</dt>
        <dd>{said ? `„${said}“` : '–'}</dd>
      </div>
    </dl>
  );
}

export function WizardDemo() {
  const rootId = 'fvt-wizard-demo';
  return (
    <div className="fvt-mini">
      <GoodBadStage
        title="Assistent mit 3 Schritten"
        inspector="none"
        task={
          <p>
            Drück „Weiter“. Wo landet der Fokus?
          </p>
        }
        bad={<Wizard variant="bad" rootId={rootId} />}
        good={<Wizard variant="good" rootId={rootId} />}
        badNote={
          <>
            Der Fokus bleibt auf „Weiter“, der neue Schritt wird nicht vorgelesen. Punkte statt Text, Fehler ohne Verknüpfung, „Zurück“
            löscht die Eingaben.
          </>
        }
        goodNote={
          <>
            Fokus auf die neue Überschrift, <code>aria-current=&quot;step&quot;</code> in der Liste. Fehler führen ins Feld, „Zurück“
            behält die Daten.
          </>
        }
        footer={(v) => <WizardInspector rootId={rootId} variant={v} />}
      />
    </div>
  );
}

/* ================================================================ 3. Passwort anzeigen */

function PasswordField({ variant, rootId }: { variant: Variant; rootId: string }) {
  const good = variant === 'good';
  const uid = useId().replace(/:/g, '');
  const [shown, setShown] = useState(false);
  const [sent, setSent] = useState('');
  const pwId = `fvt-${uid}-pw`;

  const eye = (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
      {shown && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2" />}
    </svg>
  );

  return (
    <form
      id={rootId}
      className="fvt-pw"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        // Vor dem Absenden wieder verbergen (wie im GOV.UK Design System)
        setShown(false);
        setSent('Gesendet (Demo), verborgen.');
      }}
    >
      <label htmlFor={pwId}>Passwort</label>
      <div className="fvt-pw-row">
        <input
          id={pwId}
          type={shown ? 'text' : 'password'}
          autoComplete={good ? 'current-password' : 'off'}
          spellCheck={false}
          autoCapitalize="off"
          onPaste={good ? undefined : (e) => e.preventDefault()}
          onChange={() => setSent('')}
        />
        {good ? (
          <button type="button" className="fvt-eye" aria-pressed={shown} aria-controls={pwId} onClick={() => setShown((s) => !s)}>
            {eye}
            <span>Passwort anzeigen</span>
          </button>
        ) : (
          <span className="fvt-eye fvt-eye--bad" onClick={() => setShown((s) => !s)}>
            {eye}
          </span>
        )}
      </div>
      <div className="fvt-row">
        <button type="submit" className="fvt-btn fvt-btn--dark">
          Anmelden
        </button>
        <p role="status" className="fvt-status">
          {sent}
        </p>
      </div>
    </form>
  );
}

function PasswordInspector({ rootId, variant }: { rootId: string; variant: Variant }) {
  const [m, setM] = useState({ type: '', toggle: '', tab: '' });
  const [paste, setPaste] = useState('noch nicht probiert');

  useEffect(() => {
    setPaste('noch nicht probiert');
    let frame = 0;
    const measure = () => {
      const root = document.getElementById(rootId);
      const input = root?.querySelector('input');
      const toggle = root?.querySelector('.fvt-eye');
      if (!input || !toggle) return;
      setM({
        type: input.type,
        toggle: announce(toggle),
        tab: (toggle as HTMLElement).tabIndex >= 0 ? 'erreichbar' : 'nicht erreichbar',
      });
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    // Läuft nach dem Handler der Demo: Wurde das Einfügen verhindert?
    const onPaste = (e: ClipboardEvent) => {
      const root = document.getElementById(rootId);
      if (root && e.target instanceof Node && root.contains(e.target)) setPaste(e.defaultPrevented ? 'blockiert' : 'erlaubt');
    };
    measure();
    const root = document.getElementById(rootId);
    const mo = new MutationObserver(later);
    if (root) mo.observe(root, { subtree: true, attributes: true });
    document.addEventListener('paste', onPaste);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('paste', onPaste);
    };
  }, [rootId, variant]);

  return (
    <dl className="fvt-measure">
      <div>
        <dt>input.type</dt>
        <dd>{m.type}</dd>
      </div>
      <div>
        <dt>Umschalter per Tab</dt>
        <dd>{m.tab}</dd>
      </div>
      <div>
        <dt>Umschalter (vereinfacht)</dt>
        <dd>„{m.toggle}“</dd>
      </div>
      <div>
        <dt>Letztes Einfügen</dt>
        <dd>{paste}</dd>
      </div>
    </dl>
  );
}

export function PasswordToggleDemo() {
  const rootId = 'fvt-password-demo';
  return (
    <div className="fvt-mini">
      <GoodBadStage
        title="Passwort anzeigen"
        inspector="none"
        task={
          <p>
            Tab zum Auge, schalte um. Probier <kbd>Strg</kbd>+<kbd>V</kbd>.
          </p>
        }
        bad={<PasswordField variant="bad" rootId={rootId} />}
        good={<PasswordField variant="good" rootId={rootId} />}
        badNote={
          <>
            Das Auge ist ein <code>span</code>: kein Tab-Stopp, keine Rolle, kein Name. Einfügen blockiert,{' '}
            <code>autocomplete=&quot;off&quot;</code> stört Passwortmanager.
          </>
        }
        goodNote={
          <>
            Ein <code>button</code> mit festem Namen und <code>aria-pressed</code>. Einfügen geht,{' '}
            <code>autocomplete=&quot;current-password&quot;</code> hilft Passwortmanagern.
          </>
        }
        footer={(v) => <PasswordInspector rootId={rootId} variant={v} />}
      />
    </div>
  );
}
