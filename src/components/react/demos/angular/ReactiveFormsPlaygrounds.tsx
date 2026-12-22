'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-reactive-forms.css';

/*
 * Zwei kleine Modelle für angular/reactive-forms (Checkout eines Shops).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von
 * @angular/forms 22.3.x (packages/forms/src/model):
 * - FormGroup.setValue: assertAllValuesPresent prüft zuerst jedes Kind-Control. Fehlt ein Wert,
 *   wirft es RuntimeError -1002 („NG01002: Must supply a value for form control with name: 'email'“)
 *   und ändert nichts.
 * - FormGroup.patchValue: setzt nur die übergebenen Schlüssel, Rest bleibt.
 * - FormControl.reset: setzt defaultValue (= Startwert bei nonNullable, sonst null), pristine, untouched.
 * - updateValueAndValidity: erst eigener Wert und valueChanges, danach parent.updateValueAndValidity().
 *   Im valueChanges-Callback eines Kindes ist der Wert der Eltern darum noch alt.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. setValue, patchValue oder reset                                                          */
/* ------------------------------------------------------------------------------------------ */

type V = { email: string | null; plz: string | null };
type Act = 'tippen' | 'set' | 'patch' | 'reset';

const START: V = { email: '', plz: '' };
const GETIPPT: V = { email: 'ana@example.org', plz: '10115' };

const CODE: Record<Act, string> = {
  tippen: "// Nutzer tippt E-Mail und PLZ",
  set: "checkout.setValue({ plz: '20095' })",
  patch: "checkout.patchValue({ plz: '20095' })",
  reset: 'checkout.reset()',
};

const show = (v: string | null) => (v === null ? 'null' : `'${v}'`);

interface S1 {
  value: V;
  dirty: boolean;
  log: { id: number; text: string; bad?: boolean }[];
  seq: number;
  last: Act;
}

const s1Start = (): S1 => ({ value: GETIPPT, dirty: true, log: [], seq: 0, last: 'tippen' });

export function WerteSetzenPlayground() {
  const [nn, setNn] = useState(true);
  const [s, setS] = useState<S1>(s1Start);
  const [msg, setMsg] = useState('Der Nutzer hat schon getippt. Probier die drei Methoden aus.');

  const run = (act: Act) => {
    let value = s.value;
    let dirty = s.dirty;
    let line: { text: string; bad?: boolean };
    let m: string;
    if (act === 'tippen') {
      value = GETIPPT;
      dirty = true;
      line = { text: `valueChanges: plz ${show(value.plz)}` };
      m = 'Der Nutzer hat E-Mail und PLZ eingegeben. Das Formular ist dirty.';
    } else if (act === 'set') {
      line = { text: "Fehler NG01002: … name: 'email'", bad: true };
      m = 'setValue() verlangt einen Wert für jedes Feld. email fehlt: Angular wirft einen Fehler und ändert nichts.';
    } else if (act === 'patch') {
      value = { ...s.value, plz: '20095' };
      line = { text: "valueChanges: plz '20095'" };
      m = 'patchValue() setzt nur plz. email bleibt, wie es war.';
    } else {
      value = nn ? START : { email: null, plz: null };
      dirty = false;
      line = { text: `valueChanges: plz ${show(value.plz)}` };
      m = nn
        ? 'reset() mit nonNullable: zurück auf den Startwert, hier leere Strings. Das Formular ist wieder pristine.'
        : 'reset() ohne nonNullable: Jedes Feld wird null. Darum ist der Typ string | null.';
    }
    const seq = s.seq + 1;
    setS({ value, dirty, log: [...s.log, { id: seq, ...line }].slice(-3), seq, last: act });
    setMsg(m);
  };

  return (
    <div className="ngrfo-mini">
      <Playground
        title="setValue, patchValue oder reset?"
        task={<p>Was landet im Modell des Checkouts?</p>}
        onReset={() => {
          setNn(true);
          setS(s1Start());
          setMsg('Der Nutzer hat schon getippt. Probier die drei Methoden aus.');
        }}
        controls={
          <div className="ngrfo-ctl">
            <div className="ngrfo-row">
              <button type="button" className="btn btn-ghost ngrfo-btn" onClick={() => run('set')}>
                setValue
              </button>
              <button type="button" className="btn btn-ghost ngrfo-btn" onClick={() => run('patch')}>
                patchValue
              </button>
              <button type="button" className="btn btn-ghost ngrfo-btn" onClick={() => run('reset')}>
                reset
              </button>
              <button type="button" className="btn btn-ghost ngrfo-btn" onClick={() => run('tippen')}>
                Tippen
              </button>
            </div>
            <Toggle label="nonNullable" checked={nn} onChange={setNn} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrfo-stack">
            <code className="ngrfo-code">{CODE[s.last]}</code>
            <p className="ngrfo-type">
              Typ je Feld: <code>{nn ? 'FormControl<string>' : 'FormControl<string | null>'}</code>
            </p>
            <table className="ngrfo-map">
              <caption className="sr-only">Aktueller Wert von checkout.value</caption>
              <tbody>
                <tr>
                  <th scope="row">email</th>
                  <td>
                    <code data-null={s.value.email === null || undefined}>{show(s.value.email)}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">plz</th>
                  <td>
                    <code data-null={s.value.plz === null || undefined}>{show(s.value.plz)}</code>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Zustand</th>
                  <td>{s.dirty ? 'dirty' : 'pristine'}</td>
                </tr>
              </tbody>
            </table>
            {s.log.length > 0 && (
              <ol className="ngrfo-log" aria-label="Protokoll, letzte drei Einträge">
                {s.log.map((l) => (
                  <li key={l.id} data-bad={l.bad || undefined}>
                    {l.text}
                  </li>
                ))}
              </ol>
            )}
          </div>
        }
        result={
          <p role="status" className="ngrfo-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Kind vor Eltern: Wer kennt den neuen Wert schon?                                         */
/* ------------------------------------------------------------------------------------------ */

type Abo = 'plz' | 'checkout';
const ABO_OPTIONS: { value: Abo; label: string }[] = [
  { value: 'plz', label: 'plz' },
  { value: 'checkout', label: 'checkout' },
];
const ZIFFERN = '10115';

export function KindVorElternPlayground() {
  const [abo, setAbo] = useState<Abo>('plz');
  /** PLZ vor und nach dem letzten Tastendruck */
  const [plz, setPlz] = useState({ alt: '', neu: '' });

  const tippen = () => {
    const alt = plz.neu.length >= ZIFFERN.length ? '' : plz.neu;
    setPlz({ alt, neu: alt + ZIFFERN[alt.length] });
  };
  const getippt = plz.neu !== '';
  // Was der Callback liest: Beim Abo auf plz sind Gruppe und Formular noch nicht aktualisiert
  const gelesen = (ebene: 'plz' | 'adresse' | 'checkout') =>
    ebene === 'plz' || abo === 'checkout' ? plz.neu : plz.alt;

  const schritte = getippt
    ? [
        { t: `1. plz.value = '${plz.neu}'`, cb: false },
        ...(abo === 'plz' ? [{ t: '2. plz.valueChanges → Callback', cb: true }] : []),
        { t: `${abo === 'plz' ? 3 : 2}. adresse.value aktualisiert`, cb: false },
        { t: `${abo === 'plz' ? 4 : 3}. checkout.value aktualisiert`, cb: false },
        ...(abo === 'checkout' ? [{ t: '4. checkout.valueChanges → Callback', cb: true }] : []),
      ]
    : [];

  const msg = !getippt
    ? 'Drück auf „Taste in PLZ“.'
    : abo === 'plz'
      ? 'Der Callback von plz läuft, bevor adresse und checkout neu rechnen. Er liest dort noch den alten Wert.'
      : 'Der Callback von checkout läuft zuletzt. Jetzt sind alle Ebenen aktuell.';

  return (
    <div className="ngrfo-mini">
      <Playground
        title="Wer kennt den neuen Wert schon?"
        task={<p>Ein Callback liest im Moment der Meldung alle drei Ebenen.</p>}
        onReset={() => {
          setAbo('plz');
          setPlz({ alt: '', neu: '' });
        }}
        controls={
          <div className="ngrfo-ctl">
            <Segmented label="Abo auf" value={abo} options={ABO_OPTIONS} onChange={setAbo} />
            <div className="ngrfo-row">
              <button type="button" className="btn btn-ghost ngrfo-btn" onClick={tippen}>
                Taste in PLZ
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrfo-stack">
            <code className="ngrfo-code">{`${abo}.valueChanges.subscribe(() =>\n  log(checkout.value.adresse.plz))`}</code>
            <table className="ngrfo-map">
              <caption className="sr-only">Werte, die der Callback liest</caption>
              <tbody>
                {(['plz', 'adresse', 'checkout'] as const).map((e) => {
                  const v = gelesen(e);
                  const alt = getippt && v !== plz.neu;
                  return (
                    <tr key={e}>
                      <th scope="row">{e === 'plz' ? 'plz.value' : e === 'adresse' ? 'adresse…plz' : 'checkout…plz'}</th>
                      <td>
                        <code>{`'${v}'`}</code> {alt && <span className="ngrfo-warn">veraltet</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {schritte.length > 0 && (
              <ol className="ngrfo-log" aria-label="Ablauf beim letzten Tastendruck">
                {schritte.map((s) => (
                  <li key={s.t} data-cb={s.cb || undefined}>
                    {s.t}
                  </li>
                ))}
              </ol>
            )}
          </div>
        }
        result={
          <p role="status" className="ngrfo-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
