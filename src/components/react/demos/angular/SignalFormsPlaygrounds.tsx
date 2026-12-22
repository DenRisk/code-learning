'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-signal-forms.css';

/*
 * Zwei kleine Modelle für angular/signal-forms (Anmeldung zu einem Meetup).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026 (angular.dev, Angular 22.3):
 * - form() hält keine Kopie: Feldwert und Modell sind derselbe Wert (API form).
 * - Regeln laufen bei jeder Wertänderung, errors() ist sofort gefüllt; touched erst nach Blur
 *   (Guide field-state-management). email() meldet bei leerem Wert keinen Fehler (Quelltext email.ts).
 * - submit(): markiert bedienbare Felder als touched, startet die action nur ohne fehlgeschlagene
 *   Regel, liefert false bei Regel- oder Serverfehlern. Serverfehler mit fieldTree hängen am Feld
 *   und verschwinden, wenn der Nutzer das Feld ändert (Guide form-submission, API submit).
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // vereinfacht für das Modell

function regeln(email: string): string[] {
  if (email === '') return ['required'];
  if (!EMAIL_RE.test(email)) return ['email'];
  return [];
}

const MELDUNG: Record<string, string> = {
  required: 'Bitte gib deine E-Mail an.',
  email: 'Das ist keine gültige E-Mail.',
  vergeben: 'Diese E-Mail ist schon angemeldet.',
};

const liste = (e: string[]) => (e.length === 0 ? '[]' : `[${e.join(', ')}]`);

/* ------------------------------------------------------------------------------------------ */
/* 1. Ein Modell, abgeleiteter Zustand                                                         */
/* ------------------------------------------------------------------------------------------ */

type Akt1 = 'start' | 'tippen' | 'verlassen' | 'set';

const CODE1: Record<Akt1, string> = {
  start: "anmeldungModel = signal({ name: '', email: '' })",
  tippen: '// Nutzer tippt ins E-Mail-Feld',
  verlassen: '// Nutzer verlässt das Feld (Blur)',
  set: "anmeldungModel.update((m) => ({ ...m, email: '' }))",
};

interface S1 {
  email: string;
  touched: boolean;
  last: Akt1;
  msg: string;
}

const s1Start = (): S1 => ({
  email: '',
  touched: false,
  last: 'start',
  msg: 'Das Feld ist leer und unberührt. Tippe, verlasse das Feld oder setze das Modell per Code.',
});

export function EinModellPlayground() {
  const [s, setS] = useState<S1>(s1Start);

  const errors = regeln(s.email);
  const sichtbar = s.touched && errors.length > 0;

  const run = (akt: Akt1) => {
    if (akt === 'tippen') {
      const email = s.email === 'ana' ? 'ana@example.org' : 'ana';
      const fehler = regeln(email);
      setS({
        ...s,
        email,
        last: akt,
        msg:
          fehler.length > 0
            ? `errors() enthält sofort ${fehler[0]}. ${s.touched ? 'touched ist true, der Text erscheint.' : 'Angezeigt wird er erst nach dem Verlassen.'}`
            : 'Gültig: errors() ist leer. Modell und value() zeigen denselben Wert.',
      });
    } else if (akt === 'verlassen') {
      setS({
        ...s,
        touched: true,
        last: akt,
        msg:
          errors.length > 0
            ? 'FormField setzt touched. Jetzt zeigt das Template den Fehler.'
            : 'FormField setzt touched. Es gibt keinen Fehler zum Anzeigen.',
      });
    } else {
      setS({
        ...s,
        email: '',
        last: akt,
        msg: s.touched
          ? 'Code leert das Modell, das Feld zeigt sofort den neuen Wert. touched bleibt true, darum ist der Fehler sichtbar.'
          : 'Code leert das Modell, das Feld zeigt sofort den neuen Wert. touched ändert sich nicht.',
      });
    }
  };

  return (
    <div className="ngsf-mini">
      <Playground
        title="Ein Modell, abgeleiteter Zustand"
        task={<p>E-Mail-Feld mit required und email. Was steht wo?</p>}
        onReset={() => setS(s1Start())}
        controls={
          <div className="ngsf-row">
            <button type="button" className="btn btn-ghost ngsf-btn" onClick={() => run('tippen')}>
              Tippen
            </button>
            <button type="button" className="btn btn-ghost ngsf-btn" onClick={() => run('verlassen')}>
              Verlassen
            </button>
            <button type="button" className="btn btn-ghost ngsf-btn" onClick={() => run('set')}>
              model.update
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsf-stack">
            <code className="ngsf-code">{CODE1[s.last]}</code>
            <table className="ngsf-map">
              <caption className="sr-only">Modell und Zustand des Felds email</caption>
              <tbody>
                <tr>
                  <th scope="row">anmeldungModel().email</th>
                  <td>
                    <code>{`'${s.email}'`}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">email().value()</th>
                  <td>
                    <code>{`'${s.email}'`}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">touched()</th>
                  <td>
                    <code>{String(s.touched)}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">errors()</th>
                  <td>
                    <code data-bad={errors.length > 0 || undefined}>{liste(errors)}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Template zeigt</th>
                  <td>{sichtbar ? <span className="ngsf-warn">{MELDUNG[errors[0]]}</span> : 'nichts'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="ngsf-result">
            {s.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Absenden mit submit()                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Eingabe = 'leer' | 'gueltig' | 'vergeben';
type Phase = 'bereit' | 'abgelehnt' | 'ok' | 'server' | 'geaendert';

const EINGABE_OPTIONS: { value: Eingabe; label: string }[] = [
  { value: 'leer', label: 'leer' },
  { value: 'gueltig', label: 'gültig' },
  { value: 'vergeben', label: 'vergeben' },
];

const WERTE: Record<Eingabe, { name: string; email: string }> = {
  leer: { name: '', email: '' },
  gueltig: { name: 'Ana', email: 'ana@example.org' },
  vergeben: { name: 'Ben', email: 'ben@example.org' },
};

const LOG: Record<Exclude<Phase, 'bereit'>, { t: string; bad?: boolean }[]> = {
  abgelehnt: [
    { t: 'submit(): Felder → touched' },
    { t: 'Regeln: name, email fehlgeschlagen', bad: true },
    { t: 'action startet nicht' },
    { t: 'Ergebnis: false', bad: true },
  ],
  ok: [
    { t: 'submit(): Felder → touched' },
    { t: 'Regeln: alles gültig' },
    { t: 'action läuft, submitting() = true' },
    { t: "API: 'ok' → return undefined" },
    { t: 'Ergebnis: true' },
  ],
  server: [
    { t: 'submit(): Felder → touched' },
    { t: 'Regeln: alles gültig' },
    { t: 'action läuft, submitting() = true' },
    { t: "API: 'vergeben' → Fehler an f.email", bad: true },
    { t: 'Ergebnis: false', bad: true },
  ],
  geaendert: [
    { t: 'Nutzer tippt ins E-Mail-Feld' },
    { t: 'Serverfehler vergeben entfernt' },
  ],
};

const MSG2: Record<Phase, string> = {
  bereit: 'Wähle eine Eingabe und klicke „Absenden“.',
  abgelehnt: 'Alle Felder sind jetzt touched, die Fehler sichtbar. Die action läuft gar nicht erst.',
  ok: 'Alle Regeln bestehen, die action läuft und meldet Erfolg. submit() liefert true.',
  server: 'Die Regeln bestehen, aber der Server lehnt ab. Der Fehler hängt jetzt an email.',
  geaendert: 'Der Nutzer hat die E-Mail geändert. Der Serverfehler verschwindet von selbst.',
};

export function AbsendenPlayground() {
  const [eingabe, setEingabe] = useState<Eingabe>('leer');
  const [phase, setPhase] = useState<Phase>('bereit');

  const touched = phase !== 'bereit';
  const email = phase === 'geaendert' ? 'ben.k@example.org' : WERTE[eingabe].email;
  const name = WERTE[eingabe].name;
  const nameErr = name === '' ? ['required'] : [];
  const emailErr = phase === 'server' ? ['vergeben'] : regeln(email);

  const zeile = (feld: string, wert: string, err: string[]) => (
    <tr key={feld}>
      <th scope="row">{feld}</th>
      <td>
        <code>{`'${wert}'`}</code>
      </td>
      <td>
        <code data-bad={(touched && err.length > 0) || undefined}>{liste(err)}</code>
      </td>
    </tr>
  );

  return (
    <div className="ngsf-mini">
      <Playground
        title="Was macht submit()?"
        task={<p>Die Anmeldung wird mit [formRoot] abgeschickt.</p>}
        onReset={() => {
          setEingabe('leer');
          setPhase('bereit');
        }}
        controls={
          <div className="ngsf-ctl">
            <Segmented
              label="Eingabe"
              value={eingabe}
              options={EINGABE_OPTIONS}
              onChange={(v) => {
                setEingabe(v);
                setPhase('bereit');
              }}
            />
            <div className="ngsf-row">
              <button type="button" className="btn btn-ghost ngsf-btn" onClick={() => setPhase(eingabe === 'leer' ? 'abgelehnt' : eingabe === 'gueltig' ? 'ok' : 'server')}>
                Absenden
              </button>
              <button type="button" className="btn btn-ghost ngsf-btn" disabled={phase !== 'server'} onClick={() => setPhase('geaendert')}>
                E-Mail ändern
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsf-stack">
            <table className="ngsf-map ngsf-map3">
              <caption className="sr-only">Werte und Fehler der Felder</caption>
              <thead>
                <tr>
                  <th scope="col">Feld</th>
                  <th scope="col">value()</th>
                  <th scope="col">errors()</th>
                </tr>
              </thead>
              <tbody>
                {zeile('name', name, nameErr)}
                {zeile('email', email, emailErr)}
              </tbody>
            </table>
            {phase !== 'bereit' && (
              <ol className="ngsf-log" aria-label="Ablauf beim letzten Klick">
                {LOG[phase].map((l) => (
                  <li key={l.t} data-bad={l.bad || undefined}>
                    {l.t}
                  </li>
                ))}
              </ol>
            )}
          </div>
        }
        result={
          <p role="status" className="ngsf-result">
            {MSG2[phase]}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
