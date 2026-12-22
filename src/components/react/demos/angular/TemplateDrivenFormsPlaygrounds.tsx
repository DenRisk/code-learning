'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-template-driven-forms.css';

/*
 * Zwei kleine Modelle für angular/template-driven-forms (Tischreservierung).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von @angular/forms:
 * - NgControlStatus: Klassen ng-touched/untouched, ng-dirty/pristine, ng-valid/invalid (ng-pending hier nicht gezeigt).
 *   NgControlStatusGroup am <form> setzt zusätzlich ng-submitted.
 * - RequiredValidator ({ required: true }), MinLengthValidator ({ minlength: { requiredLength, actualLength } }),
 *   ein leerer Wert besteht minlength.
 * - shared.ts: Tippen → updateControl → control.setValue + viewToModelUpdate (ngModelChange), synchron.
 *   Blur → markAsTouched (bei updateOn 'change').
 * - ng_model.ts: ngOnChanges → _updateValue → resolvedPromise.then(() => control.setValue(...)),
 *   setValue ruft writeValue des Value Accessors auf.
 */

type Kind = 'user' | 'code' | 'cd' | 'micro' | 'info';

interface LogEntry {
  id: number;
  text: string;
  kind: Kind;
}

function Log({ entries, label }: { entries: LogEntry[]; label: string }) {
  return (
    <ol className="ngtd-log" aria-label={label}>
      {entries.slice(-4).map((e) => (
        <li key={e.id} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Feldzustände: touched, dirty, valid                                                      */
/* ------------------------------------------------------------------------------------------ */

type Eingabe = 'leer' | 'A' | 'Ana';

const EINGABE_OPTIONS = [
  { value: 'leer', label: 'leer' },
  { value: 'A', label: '„A“' },
  { value: 'Ana', label: '„Ana“' },
] as const;

interface Z {
  eingabe: Eingabe;
  touched: boolean;
  dirty: boolean;
  submitted: boolean;
}

const Z_START: Z = { eingabe: 'leer', touched: false, dirty: false, submitted: false };
const Z_MSG = 'Das Feld ist leer und schon ungültig. Die Meldung bleibt trotzdem versteckt.';

function fehler(e: Eingabe): string | null {
  if (e === 'leer') return '{ required: true }';
  if (e === 'A') return '{ minlength: { requiredLength: 2, actualLength: 1 } }';
  return null;
}

function meldung(e: Eingabe): string {
  return e === 'leer' ? 'Bitte gib deinen Namen ein.' : 'Mindestens 2 Zeichen.';
}

function Flag({ on, yes, no }: { on: boolean; yes: string; no: string }) {
  return (
    <span className="ngtd-flag" data-on={on || undefined}>
      {on ? yes : no}
    </span>
  );
}

export function FeldZustandPlayground() {
  const [z, setZ] = useState<Z>(Z_START);
  const [msg, setMsg] = useState(Z_MSG);

  const err = fehler(z.eingabe);
  const valid = err === null;
  const zeigen = !valid && (z.touched || z.submitted);

  const tippen = (eingabe: Eingabe) => {
    const n = { ...z, eingabe, dirty: true };
    setZ(n);
    const ok = fehler(eingabe) === null;
    setMsg(
      ok
        ? 'Gültig. dirty bleibt true, auch wenn du den alten Wert wieder herstellst.'
        : n.touched || n.submitted
          ? 'Ungültig und schon verlassen oder abgeschickt: Die Meldung erscheint.'
          : 'Getippt: dirty ist true. Das Feld wurde aber noch nicht verlassen, die Meldung bleibt weg.',
    );
  };
  const verlassen = () => {
    setZ({ ...z, touched: true });
    setMsg(valid ? 'touched ist true. Der Wert ist gültig, es gibt nichts zu melden.' : 'blur setzt touched. Jetzt zeigt das Template die Meldung.');
  };
  const absenden = () => {
    setZ({ ...z, submitted: true });
    setMsg(
      valid
        ? 'ngSubmit feuert. Das Formular bekommt die Klasse ng-submitted.'
        : 'ngSubmit feuert trotz Fehler. f.submitted ist true, darum erscheint die Meldung jetzt auch ohne touched.',
    );
  };

  const klassen = [z.touched ? 'ng-touched' : 'ng-untouched', z.dirty ? 'ng-dirty' : 'ng-pristine', valid ? 'ng-valid' : 'ng-invalid'];

  return (
    <div className="ngtd-mini">
      <Playground
        title="touched, dirty, valid"
        task={
          <p>
            Feld mit <code>required minlength=&quot;2&quot;</code>. Die Meldung steht in <code>@if (invalid &amp;&amp; (touched || f.submitted))</code>.
          </p>
        }
        onReset={() => {
          setZ(Z_START);
          setMsg(Z_MSG);
        }}
        controls={
          <div className="ngtd-ctl">
            <Segmented label="Eingabe" value={z.eingabe} options={EINGABE_OPTIONS} onChange={tippen} />
            <div className="ngtd-ctl-row">
              <button type="button" className="btn btn-ghost ngtd-btn" onClick={verlassen}>
                Feld verlassen
              </button>
              <button type="button" className="btn btn-ghost ngtd-btn" onClick={absenden}>
                Absenden
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngtd-stack">
            <div className="ngtd-form" data-submitted={z.submitted || undefined}>
              <p className="ngtd-label">
                Name <span className="ngtd-cls">{z.submitted ? 'form.ng-submitted' : 'form'}</span>
              </p>
              <p className="ngtd-input" data-state={zeigen ? 'bad' : valid && z.dirty ? 'good' : undefined}>
                <span className="sr-only">Wert im Feld: </span>
                {z.eingabe === 'leer' ? <span className="ngtd-empty">(leer)</span> : z.eingabe}
              </p>
              {zeigen ? <p className="ngtd-error">{meldung(z.eingabe)}</p> : <p className="ngtd-noerror">keine Meldung sichtbar</p>}
            </div>
            <p className="ngtd-flags">
              <Flag on={z.touched} yes="touched" no="untouched" />
              <Flag on={z.dirty} yes="dirty" no="pristine" />
              <Flag on={valid} yes="valid" no="invalid" />
              <Flag on={z.submitted} yes="submitted" no="nicht gesendet" />
            </p>
            <p className="ngtd-code">
              <span className="ngtd-k">class</span> {klassen.join(' ')}
              <br />
              <span className="ngtd-k">errors</span> {err ?? 'null'}
            </p>
          </div>
        }
        result={
          <p role="status" className="ngtd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Datenfluss: Tippen ist synchron, Code → Feld läuft über eine Microtask                   */
/* ------------------------------------------------------------------------------------------ */

type Richtung = 'tippen' | 'code';

const RICHTUNG_OPTIONS = [
  { value: 'tippen', label: 'Nutzer tippt' },
  { value: 'code', label: 'Code setzt' },
] as const;

interface Werte {
  signal: string;
  control: string;
  feld: string;
}

interface Schritt {
  werte: Werte;
  log: string;
  kind: Kind;
  msg: string;
}

const START: Werte = { signal: 'Ana', control: 'Ana', feld: 'Ana' };

const SCHRITTE: Record<Richtung, Schritt[]> = {
  tippen: [
    {
      werte: { signal: 'Ana', control: 'Ana', feld: 'Bea' },
      log: "input-Event: Feld zeigt 'Bea'",
      kind: 'user',
      msg: 'Der Browser hat den Wert im Feld geändert. Der Value Accessor hört auf das input-Event.',
    },
    {
      werte: { signal: 'Ana', control: 'Bea', feld: 'Bea' },
      log: "Accessor: control.setValue('Bea')",
      kind: 'user',
      msg: 'Das FormControl bekommt den Wert sofort, im selben Event. Es wird dirty, die Validatoren laufen.',
    },
    {
      werte: { signal: 'Bea', control: 'Bea', feld: 'Bea' },
      log: "ngModelChange: name.set('Bea')",
      kind: 'user',
      msg: 'Fertig, alles im selben Event-Handler. Von der Ansicht zum Modell ist der Weg synchron.',
    },
  ],
  code: [
    {
      werte: { signal: 'Bea', control: 'Ana', feld: 'Ana' },
      log: "Code: name.set('Bea')",
      kind: 'code',
      msg: 'Das Signal ist neu, Control und Feld sind noch alt.',
    },
    {
      werte: { signal: 'Bea', control: 'Ana', feld: 'Ana' },
      log: 'Change Detection: ngOnChanges → Microtask',
      kind: 'cd',
      msg: 'NgModel sieht das neue Input, setzt das Control aber erst in einer Microtask. control.value ist noch Ana.',
    },
    {
      werte: { signal: 'Bea', control: 'Bea', feld: 'Bea' },
      log: "Microtask: setValue('Bea') → writeValue",
      kind: 'micro',
      msg: 'Erst jetzt stimmen alle drei. NgModel markiert die Komponente, eine zweite Prüfung zeigt valid & Co. aktuell.',
    },
  ],
};

const D_MSG = 'Drück „Nächster Schritt“. Neuer Wert ist Bea.';

export function DatenflussPlayground() {
  const [richtung, setRichtung] = useState<Richtung>('code');
  const [schritt, setSchritt] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [seq, setSeq] = useState(0);

  const steps = SCHRITTE[richtung];
  const werte = schritt === 0 ? START : steps[schritt - 1].werte;
  const msg = schritt === 0 ? D_MSG : steps[schritt - 1].msg;
  const fertig = schritt >= steps.length;

  const reset = (r: Richtung) => {
    setRichtung(r);
    setSchritt(0);
    setLog([]);
  };
  const weiter = () => {
    if (fertig) {
      reset(richtung);
      return;
    }
    const s = steps[schritt];
    const id = seq + 1;
    setSeq(id);
    setLog([...log, { id, text: `${schritt + 1}. ${s.log}`, kind: s.kind }]);
    setSchritt(schritt + 1);
  };

  const box = (label: string, code: string, wert: string) => (
    <div className="ngtd-box" data-new={wert === 'Bea' || undefined}>
      <p className="ngtd-box-head">{label}</p>
      <code className="ngtd-c">{code}</code>
      <p className="ngtd-box-val">&apos;{wert}&apos;</p>
    </div>
  );

  return (
    <div className="ngtd-mini">
      <Playground
        title="Wann kommt der Wert an?"
        task={
          <p>
            <code>[(ngModel)]=&quot;name&quot;</code> verbindet Signal, FormControl und Feld.
          </p>
        }
        onReset={() => reset('code')}
        controls={
          <div className="ngtd-ctl">
            <Segmented label="Richtung" value={richtung} options={RICHTUNG_OPTIONS} onChange={reset} />
            <div className="ngtd-ctl-row">
              <button type="button" className="btn btn-ghost ngtd-btn" onClick={weiter}>
                {fertig ? 'Von vorn' : 'Nächster Schritt'}
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngtd-stack">
            <div className="ngtd-boxes">
              {box('Signal', 'name()', werte.signal)}
              {box('FormControl', 'nameCtrl.value', werte.control)}
              {box('Feld (DOM)', 'input.value', werte.feld)}
            </div>
            {log.length > 0 ? <Log entries={log} label="Ablauf, letzte Schritte" /> : <p className="ngtd-noerror">Noch kein Schritt.</p>}
          </div>
        }
        result={
          <p role="status" className="ngtd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
