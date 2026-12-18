'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-varianz.css';

/*
 * Drei kleine Modelle für typescript/varianz (Shop: User und Admin). Hier läuft kein Compiler.
 * Jedes angezeigte Ergebnis wurde geprüft: mit Twoslash (TypeScript 6.0.3, strict) und mit
 * `tsc` 7.1.2 (strict), gleiche Fehlercodes, Dezember 2026.
 * 1. Typ und Richtung wählen: kovariant, kontravariant, invariant, bivariant
 * 2. Admin[] als User[]: push und der TypeError, mit readonly als Schutz
 * 3. Welcher Handler passt zu addEventListener('click')?
 */

const MODEL_NOTE = <>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>;

/* ------------------------------------------------------------------------------------------ */
/* 1. Typ und Richtung                                                                         */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'getter' | 'handler' | 'state' | 'listener';
type Dir = 'down' | 'up';

const KINDS: Record<Kind, { label: string; name: string; decl: string; variance: string }> = {
  getter: { label: 'Getter: () => T', name: 'Getter', decl: 'type Getter<T> = () => T;', variance: 'kovariant' },
  handler: {
    label: 'Handler: (value: T) => void',
    name: 'Handler',
    decl: 'type Handler<T> = (value: T) => void;',
    variance: 'kontravariant',
  },
  state: {
    label: 'State: get und set',
    name: 'State',
    decl: 'interface State<T> { get: () => T; set: (value: T) => void }',
    variance: 'invariant',
  },
  listener: {
    label: 'Listener: Methode handle(value: T)',
    name: 'Listener',
    decl: 'interface Listener<T> { handle(value: T): void }',
    variance: 'bivariant',
  },
};

const KIND_OPTIONS = (Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k].label }));
const DIR_OPTIONS = [
  { value: 'down' as const, label: 'Admin → User' },
  { value: 'up' as const, label: 'User → Admin' },
];

/* Geprüft: ok = kein Fehler, sonst TS2322 */
const RESULTS: Record<Kind, Record<Dir, { ok: boolean; why: string }>> = {
  getter: {
    down: { ok: true, why: 'Wer einen User erwartet, bekommt einen Admin. Passt.' },
    up: { ok: false, why: 'Erwartet wird ein Admin, heraus käme ein User ohne permissions.' },
  },
  handler: {
    down: { ok: false, why: 'Der Handler braucht permissions, bekäme aber jeden User.' },
    up: { ok: true, why: 'Ein Handler für alle User verträgt auch Admins.' },
  },
  state: {
    down: { ok: false, why: 'Über set käme ein beliebiger User in den Admin-Speicher.' },
    up: { ok: false, why: 'get() liefert nur User, erwartet werden Admins.' },
  },
  listener: {
    down: { ok: true, why: 'Methoden-Syntax wird bivariant geprüft. Kein Fehler, aber unsicher.' },
    up: { ok: true, why: 'Die sichere Richtung, wie beim Handler.' },
  },
};

export function VarianzRichtungPlayground() {
  const [kind, setKind] = useState<Kind>('getter');
  const [dir, setDir] = useState<Dir>('down');
  const k = KINDS[kind];
  const from = dir === 'down' ? 'Admin' : 'User';
  const to = dir === 'down' ? 'User' : 'Admin';
  const r = RESULTS[kind][dir];

  return (
    <div className="tsvar-mini">
      <Playground
        title="Passt der Typ drumherum?"
        task={<p>Typ und Richtung wählen.</p>}
        onReset={() => {
          setKind('getter');
          setDir('down');
        }}
        controls={
          <div className="tsvar-ctl">
            <Select label="Typ" value={kind} options={KIND_OPTIONS} onChange={setKind} />
            <Segmented label="Richtung" value={dir} options={DIR_OPTIONS} onChange={setDir} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <pre className="tsvar-code" aria-label="Code">
            <code>
              {k.decl}
              {'\n'}
              <span className="tsvar-kw">declare const</span> source: {k.name}&lt;{from}&gt;;{'\n'}
              <span className="tsvar-kw">const</span> target: {k.name}&lt;{to}&gt; = source;
            </code>
          </pre>
        }
        result={
          <div role="status">
            <p>
              <strong className="tsvar-verdict" data-ok={r.ok ? 'yes' : 'no'}>
                {r.ok ? 'Kein Fehler' : 'TS2322'}
              </strong>{' '}
              <span className="tsvar-badge">{k.variance}</span> {r.why}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Admin[] als User[]                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Param = 'mutable' | 'readonly';
type Step = '1' | '2' | '3';

const PARAM_OPTIONS = [
  { value: 'mutable' as const, label: 'User[]' },
  { value: 'readonly' as const, label: 'readonly User[]' },
];
const STEP_OPTIONS = [
  { value: '1' as const, label: '1 Aufruf' },
  { value: '2' as const, label: '2 push' },
  { value: '3' as const, label: '3 Lesen' },
];

/* Zeile im Code, die zum Schritt gehört (0-basiert) */
const STEP_LINE: Record<Step, number> = { '1': 3, '2': 1, '3': 4 };

const PUSH_RESULT: Record<Param, Record<Step, { verdict: string; bad: boolean; text: string }>> = {
  mutable: {
    '1': { verdict: 'Kein Fehler', bad: false, text: 'Admin[] passt zu User[]. list und admins sind dasselbe Array.' },
    '2': { verdict: 'Kein Fehler', bad: false, text: 'Für User[] ist push(guest) erlaubt. Der Gast landet in admins.' },
    '3': { verdict: 'TypeError', bad: true, text: 'Kompiliert, aber im Browser: permissions des Gasts ist undefined.' },
  },
  readonly: {
    '1': { verdict: 'Kein Fehler', bad: false, text: 'Admin[] passt auch zu readonly User[]: nur lesen ist sicher.' },
    '2': { verdict: 'TS2339', bad: true, text: 'push gibt es auf readonly User[] nicht. Gut so.' },
    '3': { verdict: 'Kein Fehler', bad: false, text: 'Mit dem Fix bleibt admins sauber, forEach läuft durch.' },
  },
};

export function ArrayPushPlayground() {
  const [param, setParam] = useState<Param>('mutable');
  const [step, setStep] = useState<Step>('1');
  const r = PUSH_RESULT[param][step];
  const guestInside = param === 'mutable' && step !== '1';
  const lines = [
    <>
      <span className="tsvar-kw">function</span> addGuest(list: <span className="tsvar-new">{PARAM_OPTIONS.find((o) => o.value === param)?.label}</span>) {'{'}
    </>,
    <>{'  '}list.push(guest); <span className="tsvar-cm">{'// guest: User'}</span></>,
    <>{'}'}</>,
    <>addGuest(admins);</>,
    <>admins.forEach((a) =&gt; a.permissions.join());</>,
  ];

  return (
    <div className="tsvar-mini">
      <Playground
        title="Ein Gast in der Admin-Liste"
        task={<p>Parametertyp wählen, Schritte durchgehen.</p>}
        onReset={() => {
          setParam('mutable');
          setStep('1');
        }}
        controls={
          <div className="tsvar-ctl">
            <Segmented label="Parameter" value={param} options={PARAM_OPTIONS} onChange={setParam} />
            <Segmented label="Schritt" value={step} options={STEP_OPTIONS} onChange={setStep} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsvar-split">
            <pre className="tsvar-code" aria-label="Code">
              <code>
                {lines.map((l, i) => (
                  <span key={i} className="tsvar-line" data-active={i === STEP_LINE[step] ? 'yes' : undefined}>
                    {l}
                    {'\n'}
                  </span>
                ))}
              </code>
            </pre>
            <ul className="tsvar-chips" aria-label="Inhalt von admins zur Laufzeit">
              <li className="tsvar-chip">
                <code>Ada</code> <span>Admin</span>
              </li>
              {guestInside && (
                <li className="tsvar-chip" data-bad="yes">
                  <code>Gast</code> <span>ohne permissions</span>
                </li>
              )}
            </ul>
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong className="tsvar-verdict" data-ok={r.bad ? 'no' : 'yes'}>
                {r.verdict}
              </strong>{' '}
              {r.text}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Event-Handler für click                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Ev = 'Event' | 'MouseEvent' | 'PointerEvent' | 'KeyboardEvent';

const EV_OPTIONS = (['Event', 'MouseEvent', 'PointerEvent', 'KeyboardEvent'] as const).map((e) => ({ value: e, label: e }));
const CHAIN: readonly Ev[] = ['Event', 'MouseEvent', 'PointerEvent'];

const EV_RESULT: Record<Ev, { ok: boolean; text: string }> = {
  Event: { ok: true, text: 'Allgemeiner als PointerEvent. Der Handler verträgt jeden Klick.' },
  MouseEvent: { ok: true, text: 'Ebenfalls ein Supertyp von PointerEvent. Passt.' },
  PointerEvent: { ok: true, text: 'Genau der Typ, den click laut lib.dom.d.ts liefert.' },
  KeyboardEvent: { ok: false, text: 'Kein Supertyp von PointerEvent: einem Klick fehlen key und code.' },
};

export function EventHandlerPlayground() {
  const [ev, setEv] = useState<Ev>('Event');
  const r = EV_RESULT[ev];

  return (
    <div className="tsvar-mini">
      <Playground
        title="Welcher Handler passt zu click?"
        task={<p>Parametertyp des Handlers wählen.</p>}
        onReset={() => setEv('Event')}
        controls={
          <div className="tsvar-ctl">
            <Select label="Parametertyp" value={ev} options={EV_OPTIONS} onChange={setEv} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tsvar-split">
            <pre className="tsvar-code" aria-label="Code">
              <code>
                button.addEventListener(<span className="tsvar-str">&apos;click&apos;</span>,{'\n'}
                {'  '}(event: <span className="tsvar-new">{ev}</span>) =&gt; {'{}'});
              </code>
            </pre>
            <ol className="tsvar-chain" aria-label="Vom allgemeinen zum speziellen Typ">
              {CHAIN.map((c) => (
                <li key={c} data-active={c === ev ? 'yes' : undefined}>
                  <code>{c}</code>
                </li>
              ))}
              <li className="tsvar-off" data-active={ev === 'KeyboardEvent' ? 'yes' : undefined}>
                <code>KeyboardEvent</code> <span>anderer Zweig</span>
              </li>
            </ol>
          </div>
        }
        result={
          <div role="status">
            <p>
              <strong className="tsvar-verdict" data-ok={r.ok ? 'yes' : 'no'}>
                {r.ok ? 'Kein Fehler' : 'TS2769'}
              </strong>{' '}
              {r.text}
            </p>
          </div>
        }
        note={MODEL_NOTE}
      />
    </div>
  );
}
