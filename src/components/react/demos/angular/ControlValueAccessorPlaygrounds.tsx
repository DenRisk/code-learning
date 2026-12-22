'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-control-value-accessor.css';

/*
 * Zwei kleine Modelle für angular/control-value-accessor (Buchungsformular einer Ferienwohnung).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von Angular 22.3:
 * - setUpControlValueAccessor: writeValue(startwert), setDisabledState (Standard 'always'),
 *   dann registerOnChange und registerOnTouched.
 * - onChange-Callback: _pendingDirty, setValue(v, { emitModelToViewChange: false }) → markAsDirty,
 *   kein writeValue zurück. onTouched-Callback: markAsTouched (updateOn 'change').
 * - FormControl.reset: markAsPristine, markAsUntouched, setValue(default) → writeValue.
 * - FormArray.push/removeAt; das FormGroup entsteht in computed() neu, wenn die Konfiguration wechselt.
 */

type LogKind = 'setup' | 'down' | 'up';

interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

function Log({ entries, label }: { entries: LogEntry[]; label: string }) {
  return (
    <ol className="ngcva-log" aria-label={label}>
      {entries.slice(-5).map((e) => (
        <li key={e.id} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Die Brücke: wer ruft wann was auf?                                                       */
/* ------------------------------------------------------------------------------------------ */

const START_WERT = 2;
const MAX_WERT = 9;

interface Bruecke {
  value: number;
  wert: number;
  dirty: boolean;
  touched: boolean;
  log: LogEntry[];
  seq: number;
}

function makeBruecke(): Bruecke {
  return {
    value: START_WERT,
    wert: START_WERT,
    dirty: false,
    touched: false,
    log: [
      { id: 1, text: `writeValue(${START_WERT})`, kind: 'down' },
      { id: 2, text: 'setDisabledState(false)', kind: 'down' },
      { id: 3, text: 'registerOnChange(fn)', kind: 'setup' },
      { id: 4, text: 'registerOnTouched(fn)', kind: 'setup' },
    ],
    seq: 4,
  };
}

type BrueckeAktion = 'plus' | 'blur' | 'reset';

function stepBruecke(s: Bruecke, a: BrueckeAktion): { next: Bruecke; msg: string } {
  let seq = s.seq;
  const log = [...s.log];
  const push = (text: string, kind: LogKind) => log.push({ id: ++seq, text, kind });
  if (a === 'plus') {
    if (s.wert >= MAX_WERT) return { next: s, msg: `Im Modell ist ${MAX_WERT} das Maximum.` };
    const n = s.wert + 1;
    push(`Zähler: onChange(${n})`, 'up');
    push(`Control: value ${n}, dirty`, 'up');
    return {
      next: { ...s, value: n, wert: n, dirty: true, log, seq },
      msg: `Eingabe: onChange(${n}) setzt den Wert und macht das Control dirty. writeValue läuft nicht zurück.`,
    };
  }
  if (a === 'blur') {
    push('Zähler: onTouched()', 'up');
    push('Control: touched', 'up');
    return {
      next: { ...s, touched: true, log, seq },
      msg: 'Fokus weg: onTouched() macht das Control touched. Fehler, die auf touched warten, erscheinen jetzt.',
    };
  }
  push('reset(): pristine, untouched', 'down');
  push(`setValue(${START_WERT}) → writeValue(${START_WERT})`, 'down');
  return {
    next: { ...s, value: START_WERT, wert: START_WERT, dirty: false, touched: false, log, seq },
    msg: `writeValue(${START_WERT}) zeigt nur an und ruft kein onChange. Darum bleibt das Formular pristine.`,
  };
}

const BRUECKE_START = 'Klicke Plus, nimm den Fokus weg oder setze das Formular zurück.';

const yesNo = (b: boolean) => (b ? 'true' : 'false');

export function CvaBrueckePlayground() {
  const [s, setS] = useState<Bruecke>(makeBruecke);
  const [msg, setMsg] = useState(BRUECKE_START);
  const run = (a: BrueckeAktion) => {
    const r = stepBruecke(s, a);
    setS(r.next);
    setMsg(r.msg);
  };

  return (
    <div className="ngcva-mini">
      <Playground
        title="Wer ruft wann was auf?"
        task={<p>FormControl naechte und der Zähler, verbunden über den Accessor.</p>}
        onReset={() => {
          setS(makeBruecke());
          setMsg(BRUECKE_START);
        }}
        controls={
          <div className="ngcva-ctl-row">
            <button type="button" className="btn btn-ghost ngcva-btn" onClick={() => run('plus')}>
              Plus klicken
            </button>
            <button type="button" className="btn btn-ghost ngcva-btn" onClick={() => run('blur')}>
              Fokus weg
            </button>
            <button type="button" className="btn btn-ghost ngcva-btn" onClick={() => run('reset')}>
              <code>reset()</code>
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcva-stack">
            <div className="ngcva-pair">
              <div className="ngcva-card">
                <p className="ngcva-card-head">FormControl</p>
                <dl className="ngcva-state">
                  <div>
                    <dt>value</dt>
                    <dd>{s.value}</dd>
                  </div>
                  <div data-on={s.dirty || undefined}>
                    <dt>dirty</dt>
                    <dd>{yesNo(s.dirty)}</dd>
                  </div>
                  <div data-on={s.touched || undefined}>
                    <dt>touched</dt>
                    <dd>{yesNo(s.touched)}</dd>
                  </div>
                </dl>
              </div>
              <div className="ngcva-card">
                <p className="ngcva-card-head">Zähler</p>
                <p className="ngcva-counter" aria-hidden="true">
                  <span>−</span>
                  <strong>{s.wert}</strong>
                  <span>+</span>
                </p>
                <p className="ngcva-sig">
                  <code>wert()</code> = {s.wert}
                </p>
              </div>
            </div>
            <Log entries={s.log} label="Aufrufe, letzte fünf" />
          </div>
        }
        result={
          <p role="status" className="ngcva-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Konfiguration → FormGroup                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Unterkunft = 'stadt' | 'strand' | 'berg';

interface Feld {
  key: string;
  typ: 'text' | 'checkbox' | 'zaehler';
  pflicht?: boolean;
}

const KONFIG: Record<Unterkunft, Feld[]> = {
  stadt: [
    { key: 'ankunft', typ: 'text', pflicht: true },
    { key: 'parken', typ: 'checkbox' },
  ],
  strand: [
    { key: 'ankunft', typ: 'text', pflicht: true },
    { key: 'strandkorb', typ: 'checkbox' },
  ],
  berg: [
    { key: 'ankunft', typ: 'text' },
    { key: 'skipaesse', typ: 'zaehler' },
  ],
};

const UNTERKUNFT_OPTIONS = [
  { value: 'stadt', label: 'Stadt' },
  { value: 'strand', label: 'Strand' },
  { value: 'berg', label: 'Berg' },
] as const;

const MAX_GAESTE = 4;

const startwert = (f: Feld) => (f.typ === 'checkbox' ? 'false' : f.typ === 'zaehler' ? '1' : "''");

function konfigZeile(f: Feld) {
  return `{ key: '${f.key}', typ: '${f.typ}'${f.pflicht ? ', pflicht: true' : ''} }`;
}

function formValue(felder: Feld[], gaeste: number) {
  const extras = felder.map((f) => `${f.key}: ${startwert(f)}`).join(', ');
  const liste = Array.from({ length: gaeste }, () => "''").join(', ');
  return `{\n  extras: { ${extras} },\n  gaeste: [${liste}]\n}`;
}

const DYN_START = 'Wechsle die Unterkunft oder ändere die Zahl der Gäste.';

export function DynamischesFormularPlayground() {
  const [unterkunft, setUnterkunft] = useState<Unterkunft>('stadt');
  const [gaeste, setGaeste] = useState(1);
  const [msg, setMsg] = useState(DYN_START);
  const felder = KONFIG[unterkunft];

  const wechseln = (u: Unterkunft) => {
    setUnterkunft(u);
    setGaeste(1);
    setMsg(`computed() baut ein neues FormGroup aus ${KONFIG[u].length} Feldern. Auch die Gäste starten wieder mit einem Eintrag.`);
  };
  const plus = () => {
    if (gaeste >= MAX_GAESTE) {
      setMsg(`Im Modell sind höchstens ${MAX_GAESTE} Gäste vorgesehen.`);
      return;
    }
    const n = gaeste + 1;
    setGaeste(n);
    setMsg(`push(): gaeste hat jetzt ${n} Controls mit Index 0 bis ${n - 1}.`);
  };
  const minus = () => {
    if (gaeste <= 1) {
      setMsg('Im Modell bleibt mindestens ein Gast.');
      return;
    }
    const n = gaeste - 1;
    setGaeste(n);
    setMsg(`removeAt(${n}): gaeste hat jetzt ${n} ${n === 1 ? 'Control' : 'Controls'}.`);
  };

  return (
    <div className="ngcva-mini">
      <Playground
        title="Konfiguration wird Formular"
        task={<p>Die Unterkunft liefert die Felder, die Gäste sind ein FormArray.</p>}
        onReset={() => {
          setUnterkunft('stadt');
          setGaeste(1);
          setMsg(DYN_START);
        }}
        controls={
          <div className="ngcva-ctl">
            <Segmented label="Unterkunft" value={unterkunft} options={UNTERKUNFT_OPTIONS} onChange={wechseln} />
            <div className="ngcva-ctl-row">
              <button type="button" className="btn btn-ghost ngcva-btn" onClick={plus}>
                Gast +
              </button>
              <button type="button" className="btn btn-ghost ngcva-btn" onClick={minus}>
                Gast −
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcva-stack">
            <p className="ngcva-label">Konfiguration</p>
            <pre className="ngcva-code">{felder.map(konfigZeile).join('\n')}</pre>
            <p className="ngcva-label">
              <code>form().value</code>
            </p>
            <pre className="ngcva-code" data-out="true">
              {formValue(felder, gaeste)}
            </pre>
          </div>
        }
        result={
          <p role="status" className="ngcva-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
