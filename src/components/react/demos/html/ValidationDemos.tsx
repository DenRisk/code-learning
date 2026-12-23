'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { entriesOf, useLiveField, type El } from './useLiveField';
import '../../../../styles/demos/validation.css';

// Vier kleine Demos zur Lektion „Native Validierung“. Die Flags, willValidate, checkValidity() und die Selektoren
// sind live an echten Feldern in der Vorschau gemessen. Abgeschickt wird nie etwas.

const FIELD_CSS = `form{margin:0}
label{display:block;margin-bottom:4px;font-weight:600}
input{box-sizing:border-box;width:100%;max-width:300px;padding:6px 10px;border:2px solid #8a7895;border-radius:8px;font:inherit;color:#1e1226;background:#fff}
input:focus-visible{outline:3px solid #4f8fcf;outline-offset:2px}`;
const INVALID_CSS = `${FIELD_CSS}
input:invalid{border-color:#b3261e;background:#fff0f3}`;

/* ---------- 1. pattern ---------- */

const BROKEN = '[a-z0-9-]+';
const PATTERN_OPTIONS = ['[0-9]{5}', BROKEN, '[a-z0-9\\-]+'].map((value) => ({ value, label: value }));
const VALUE_OPTIONS = ['12345', '12345abc', 'ABC!'].map((value) => ({ value, label: value }));
const PATTERN_HTML = '<label for="feld">Eingabe</label><input id="feld" autocomplete="off">';

export function ValidationPatternDemo() {
  const [pattern, setPattern] = useState('[0-9]{5}');
  const [value, setValue] = useState('12345');
  const { measured, update, onRender } = useLiveField(
    (doc) => {
      const field: El = doc.getElementById('feld');
      if (!field) return null;
      field.pattern = pattern;
      if (field.value !== value) field.value = value;
      return { mismatch: field.validity.patternMismatch as boolean };
    },
    (e) => setValue((e.target as El).value),
  );
  useEffect(update, [pattern, value, update]);

  // JavaScript ohne v-Flag nimmt auch das kaputte Muster an. So fällt auf, wenn der Browser es übergeht.
  const fits = value === '' || new RegExp(`^(?:${pattern})$`).test(value);
  let result: ReactNode = null;
  if (measured?.mismatch) result = 'Ungültig: Das Muster passt nicht auf den ganzen Wert.';
  else if (measured && !fits)
    result = 'Der Wert passt nicht, trotzdem gilt er als gültig. Das Muster selbst ist kaputt, darum prüft der Browser gar nicht.';
  else if (measured && value === '') result = 'Ein leeres Feld ist mit jedem Muster gültig.';
  else if (measured) result = 'Gültig: Das Muster passt auf den ganzen Wert.';

  return (
    <MiniPlayground
      title="Passt das Muster?"
      task="Mit welchem Muster geht auch „ABC!“ durch? Du kannst auch selbst tippen."
      onReset={() => {
        setPattern('[0-9]{5}');
        setValue('12345');
      }}
      controls={
        <>
          <Select label="pattern" value={pattern} options={PATTERN_OPTIONS} onChange={setPattern} />
          <Segmented label="Wert" value={value} options={VALUE_OPTIONS} onChange={setValue} />
        </>
      }
      result={result}
    >
      <LivePreview title="Vorschau: Feld mit pattern" html={PATTERN_HTML} css={INVALID_CSS} minHeight={92} onRender={onRender} />
      <Facts items={[{ label: 'patternMismatch', value: measured ? String(measured.mismatch) : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. minlength ---------- */

const NICK_HTML = '<label for="nick">Nickname</label><input id="nick" minlength="5" autocomplete="off">';

export function ValidationMinlengthDemo() {
  // Wer zuletzt geändert hat, kann JavaScript nicht auslesen. Das merkt sich die Demo selbst.
  const [by, setBy] = useState<'script' | 'user' | null>(null);
  const { measured, update, onRender, docRef } = useLiveField(
    (doc) => {
      const nick: El = doc.getElementById('nick');
      if (!nick) return null;
      return { value: nick.value as string, tooShort: nick.validity.tooShort as boolean };
    },
    (e) => {
      if (e.type === 'input') setBy('user');
    },
  );

  const setByScript = () => {
    const nick: El = docRef.current?.getElementById('nick');
    if (!nick) return;
    nick.value = 'ab';
    setBy('script');
    update();
  };

  const length = measured?.value.length ?? 0;
  let result: ReactNode = null;
  if (!measured || length === 0) result = 'Das Feld ist leer. Ein leeres Feld ist mit minlength gültig.';
  else if (measured.tooShort) result = `Zu kurz: ${length} von 5 Zeichen. Der Wert kommt von dir, darum zählt die Regel.`;
  else if (length < 5 && by === 'user') result = `Nur ${length} von 5 Zeichen. Dein Browser meldet trotzdem keinen Fehler.`;
  else if (length < 5) result = `Auch ${length} Zeichen sind zu wenig. Der Wert kommt aber aus dem Skript, darum gibt es keinen Fehler.`;
  else result = 'Lang genug. Das Feld ist gültig.';

  return (
    <MiniPlayground
      title="Wer hat „ab“ eingetragen?"
      task="Setz „ab“ erst per Skript. Lösch es dann und tipp selbst „ab“ in das Feld."
      onReset={() => {
        setBy(null);
        if (docRef.current) {
          // Neues Feld: Der Browser vergisst damit auch, wer zuletzt geändert hat
          docRef.current.body.innerHTML = NICK_HTML;
          update();
        }
      }}
      controls={
        <button type="button" className="cv-act" onClick={setByScript}>
          <code>nick.value = &apos;ab&apos;</code> ausführen
        </button>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={'<label for="nick">Nickname</label>\n<input id="nick" minlength="5">'} /> }]}
    >
      <LivePreview title="Vorschau: Feld Nickname mit minlength 5" html={NICK_HTML} css={INVALID_CSS} minHeight={92} onRender={onRender} />
      <Facts
        items={[
          { label: 'Letzte Änderung', value: by === 'user' ? 'du' : by === 'script' ? 'Skript' : 'keine' },
          { label: 'validity.tooShort', value: measured ? String(measured.tooShort) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. :invalid und :user-invalid ---------- */

type Selector = ':invalid' | ':user-invalid';
const SELECTOR_OPTIONS = [
  { value: ':invalid' as const, label: ':invalid' },
  { value: ':user-invalid' as const, label: ':user-invalid' },
];
const USER_HTML = `<label for="name">Name (Pflichtfeld)</label><input id="name" required autocomplete="off">
<label for="ort">Ort (freiwillig)</label><input id="ort" autocomplete="off">`;

function matches(el: El, selector: string): boolean | null {
  try {
    return el.matches(selector) as boolean;
  } catch {
    return null; // Der Browser kennt den Selektor nicht
  }
}

export function ValidationUserInvalidDemo() {
  const [selector, setSelector] = useState<Selector>(':invalid');
  const { measured, update, onRender, docRef } = useLiveField((doc) => {
    const name: El = doc.getElementById('name');
    if (!name) return null;
    return { empty: name.value === '', invalid: matches(name, ':invalid'), user: matches(name, ':user-invalid') };
  });
  const rule = `input${selector} {\n  border-color: #b3261e;\n  background: #fff0f3;\n}`;
  const show = (v: boolean | null | undefined) => (v === undefined ? '…' : v === null ? 'unbekannt' : v ? 'trifft' : 'trifft nicht');

  let result: ReactNode = null;
  if (measured) {
    if (!measured.invalid) result = 'Der Name ist ausgefüllt. Keiner der beiden Selektoren trifft.';
    else if (measured.user) result = 'Du hast das Feld geändert und leer verlassen. Jetzt treffen beide Selektoren.';
    else if (selector === ':invalid') result = 'Das leere Pflichtfeld ist rot, auch wenn du noch nichts getan hast.';
    else result = 'Das Feld ist schon ungültig, aber noch nicht rot. Der Browser wartet auf dich.';
  }

  return (
    <MiniPlayground
      title="Ab wann ist das Feld rot?"
      task={
        <>
          Nimm <code>:user-invalid</code>. Tipp einen Namen, lösch ihn wieder und geh ins Feld „Ort“.
        </>
      }
      onReset={() => {
        setSelector(':invalid');
        if (docRef.current) {
          docRef.current.body.innerHTML = USER_HTML;
          update();
        }
      }}
      controls={<Segmented label="Rot färben mit" value={selector} options={SELECTOR_OPTIONS} onChange={setSelector} />}
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={rule} /> }]}
    >
      <LivePreview
        title="Vorschau: Pflichtfeld Name und freiwilliges Feld Ort"
        html={USER_HTML}
        css={`${FIELD_CSS}\ninput+label{margin-top:10px}\n${rule}`}
        minHeight={164}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Name: :invalid', value: show(measured?.invalid) },
          { label: 'Name: :user-invalid', value: show(measured?.user) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. disabled und readonly ---------- */

type Lock = 'keins' | 'readonly' | 'disabled';
const LOCK_OPTIONS = [
  { value: 'keins' as const, label: 'keins' },
  { value: 'readonly' as const, label: 'readonly' },
  { value: 'disabled' as const, label: 'disabled' },
];
const LOCK_HTML = '<form><label for="kunde">Kundennummer</label><input id="kunde" name="kunde" required autocomplete="off"></form>';
const START = 'K-1042';

export function ValidationLockDemo() {
  const [lock, setLock] = useState<Lock>('keins');
  const [value, setValue] = useState(START);
  const { measured, update, onRender } = useLiveField(
    (doc) => {
      const field: El = doc.getElementById('kunde');
      if (!field?.form) return null;
      field.readOnly = lock === 'readonly';
      field.disabled = lock === 'disabled';
      if (field.value !== value) field.value = value;
      return { entries: entriesOf(field.form), checked: field.willValidate as boolean, ok: field.checkValidity() as boolean };
    },
    (e) => setValue((e.target as El).value),
  );
  useEffect(update, [lock, value, update]);

  let result: ReactNode;
  if (lock === 'keins') {
    result = value === '' ? 'Das Pflichtfeld ist leer. Der Browser würde das Absenden stoppen.' : 'Das Feld ist änderbar, wird geprüft und gesendet.';
  } else {
    result = (
      <>
        {lock === 'readonly' ? 'Der Wert ist gesperrt und wird trotzdem gesendet.' : 'Der Wert ist gesperrt und fehlt in den Daten.'}
        {value === '' && (
          <>
            {' '}
            <code>required</code> stört nicht mehr, denn das Feld wird nicht geprüft.
          </>
        )}
      </>
    );
  }

  return (
    <MiniPlayground
      title="Was geht beim Absenden mit?"
      task="Vergleich readonly und disabled. Leer dann das Pflichtfeld."
      onReset={() => {
        setLock('keins');
        setValue(START);
      }}
      controls={
        <>
          <Segmented label="Attribut am Feld" value={lock} options={LOCK_OPTIONS} onChange={setLock} />
          <Toggle label="Feld leeren" checked={value === ''} onChange={(empty) => setValue(empty ? '' : START)} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode lang="html" code={`<input name="kunde" required${value ? `\n  value="${value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"` : ''}${lock === 'keins' ? '' : `\n  ${lock}`}>`} />
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Pflichtfeld Kundennummer" html={LOCK_HTML} css={`${FIELD_CSS}\ninput:read-only{border-style:dashed;background:#f3f0f5}`} minHeight={92} onRender={onRender} />
      <Facts
        items={[
          { label: 'Gesendet wird', value: measured ? measured.entries.length ? <code>{measured.entries.join(', ')}</code> : 'nichts' : '…' },
          { label: 'Wird geprüft (willValidate)', value: measured ? (measured.checked ? 'ja' : 'nein') : '…' },
          { label: 'checkValidity()', value: measured ? String(measured.ok) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
