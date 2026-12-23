'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { entriesOf, useLiveField, type El } from './useLiveField';
import '../../../../styles/demos/choice.css';

// Vier kleine Demos zur Lektion „Auswahlfelder“. Alle Werte kommen aus echten Feldern in der Vorschau:
// new FormData(form), validity, checked, selectedIndex. Abgeschickt wird nie etwas.

const PREVIEW_CSS = `form{margin:0}
label{display:flex;align-items:center;gap:8px;min-height:32px}
input{width:20px;height:20px;margin:0;accent-color:#c21366}
:focus-visible{outline:3px solid #4f8fcf;outline-offset:2px}`;

function Entries({ list }: { list: string[] | undefined }) {
  if (!list) return <>…</>;
  if (!list.length) return <>kein Eintrag</>;
  return <code className="ch-entry">{list.join(', ')}</code>;
}

/* ---------- 1. Checkbox ---------- */

const BOX_HTML = `<form><label><input type="checkbox" id="box" name="newsletter"> Newsletter abonnieren</label></form>`;

export function ChoiceCheckboxDemo() {
  const [checked, setChecked] = useState(false);
  const [value, setValue] = useState(false);
  const [disabled, setDisabled] = useState(false);

  const { measured, update, onRender } = useLiveField(
    (doc) => {
      const box: El = doc.getElementById('box');
      if (!box?.form) return null;
      box.checked = checked;
      box.disabled = disabled;
      if (value) box.setAttribute('value', 'ja');
      else box.removeAttribute('value');
      return entriesOf(box.form);
    },
    (e) => {
      if (e.type === 'change') setChecked((e.target as El).checked);
    },
  );
  useEffect(update, [checked, value, disabled, update]);

  let result: ReactNode;
  if (disabled) {
    result = (
      <>
        Felder mit <code>disabled</code> lässt der Browser weg, {checked ? 'auch wenn ein Haken sitzt' : 'mit und ohne Haken'}.
      </>
    );
  } else if (!checked) {
    result = 'Kein Haken: Der Eintrag fehlt ganz. Es kommt weder „off“ noch ein leerer Wert an.';
  } else if (value) {
    result = (
      <>
        Der Wert kommt aus dem Attribut <code>value</code>.
      </>
    );
  } else {
    result = (
      <>
        Es gibt kein <code>value</code>-Attribut. Dann schickt der Browser den Text <code>&quot;on&quot;</code>.
      </>
    );
  }

  const attrs = ['type="checkbox"', 'name="newsletter"', value && 'value="ja"', disabled && 'disabled'].filter(Boolean);
  return (
    <MiniPlayground
      title="Was schickt die Checkbox ab?"
      task="Setz und entferne den Haken. Achte auf die Eintragsliste."
      onReset={() => {
        setChecked(false);
        setValue(false);
        setDisabled(false);
      }}
      controls={
        <>
          <Toggle label="Haken gesetzt" checked={checked} onChange={setChecked} />
          <Toggle label='Attribut value="ja"' checked={value} onChange={setValue} />
          <Toggle label="Attribut disabled" checked={disabled} onChange={setDisabled} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={`<input ${attrs.join('\n  ')}>`} /> }]}
    >
      <LivePreview title="Vorschau: Formular mit einer Checkbox" html={BOX_HTML} css={PREVIEW_CSS} minHeight={64} onRender={onRender} />
      <Facts items={[{ label: 'Eintragsliste', value: <Entries list={measured ?? undefined} /> }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. indeterminate ---------- */

const ALL_HTML = `<form><label><input type="checkbox" id="box" name="alle"> Alle auswählen</label></form>`;

export function ChoiceIndeterminateDemo() {
  const [dash, setDash] = useState(false);
  const [checked, setChecked] = useState(false);
  const [clicked, setClicked] = useState(false);

  const { measured, update, onRender } = useLiveField(
    (doc) => {
      const box: El = doc.getElementById('box');
      if (!box?.form) return null;
      box.checked = checked;
      box.indeterminate = dash;
      return { checked: box.checked as boolean, dash: box.indeterminate as boolean, entries: entriesOf(box.form) };
    },
    (e) => {
      if (e.type !== 'change') return;
      const box = e.target as El;
      setClicked(dash && !box.indeterminate);
      setChecked(box.checked);
      setDash(box.indeterminate);
    },
  );
  useEffect(update, [dash, checked, update]);

  return (
    <MiniPlayground
      title="Der Strich ist kein dritter Wert"
      task="Schalte den Strich ein und klick dann in der Vorschau auf die Box."
      onReset={() => {
        setDash(false);
        setChecked(false);
        setClicked(false);
      }}
      controls={
        <>
          <Toggle
            label="box.indeterminate"
            checked={dash}
            onChange={(v) => {
              setDash(v);
              setClicked(false);
            }}
          />
          <Toggle
            label="box.checked"
            checked={checked}
            onChange={(v) => {
              setChecked(v);
              setClicked(false);
            }}
          />
        </>
      }
      result={
        clicked ? (
          <>
            Dein Klick hat <code>checked</code> umgeschaltet und den Strich entfernt.
          </>
        ) : dash ? (
          <>
            Du siehst einen Strich. Abgeschickt wird trotzdem nach <code>checked</code>, also {checked ? 'ein' : 'kein'} Eintrag.
          </>
        ) : (
          <>
            Ohne Strich zeigt die Box, was in <code>checked</code> steht.
          </>
        )
      }
    >
      <LivePreview title="Vorschau: Checkbox „Alle auswählen“" html={ALL_HTML} css={PREVIEW_CSS} minHeight={64} onRender={onRender} />
      <Facts
        items={[
          { label: 'box.indeterminate', value: measured ? String(measured.dash) : '…' },
          { label: 'box.checked', value: measured ? String(measured.checked) : '…' },
          { label: 'Eintragsliste', value: <Entries list={measured?.entries} /> },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Radio-Gruppen ---------- */

type RadioName = 'versand' | 'tempo';
const NAME_OPTIONS = [
  { value: 'versand' as const, label: 'versand' },
  { value: 'tempo' as const, label: 'tempo' },
];

const RADIO_CSS = `${PREVIEW_CSS}
body{display:flex;gap:10px}
form{flex:1;display:flex;gap:10px;padding:6px 8px 10px;border:2px dashed #8a7895;border-radius:8px;flex-wrap:wrap}
form>p{width:100%;margin:0;font-size:13px;font-weight:700;color:#5b4a63}
fieldset{flex:1;min-width:0;margin:0;padding:0 8px 4px;border:1px solid #b9a5c4;border-radius:8px}
legend{padding:0 4px;font-size:14px}`;

function radioHtml(name: RadioName, two: boolean) {
  const post = `<fieldset><legend>Normal</legend><label><input type="radio" id="post" name="versand" value="post"> Post</label></fieldset>`;
  const express = `<fieldset><legend>Schnell</legend><label><input type="radio" id="express" name="${name}" value="express"> Express</label></fieldset>`;
  return two
    ? `<form id="f1"><p>Formular 1</p>${post}</form><form id="f2"><p>Formular 2</p>${express}</form>`
    : `<form id="f1"><p>Formular 1</p>${post}${express}</form>`;
}

export function ChoiceRadioDemo() {
  const [name, setName] = useState<RadioName>('versand');
  const [two, setTwo] = useState(false);
  const [required, setRequired] = useState(false);
  const html = radioHtml(name, two);

  const { measured, update, onRender, docRef } = useLiveField((doc) => {
    const post: El = doc.getElementById('post');
    const express: El = doc.getElementById('express');
    const f1: El = doc.getElementById('f1');
    const f2: El = doc.getElementById('f2');
    if (!post || !express || !f1) return null;
    post.required = required;
    return {
      first: entriesOf(f1),
      second: f2 ? entriesOf(f2) : null,
      missing: [post.validity.valueMissing && 'Post', express.validity.valueMissing && 'Express'].filter(Boolean).join(', '),
    };
  });
  useEffect(update, [required, update]);

  const oneGroup = name === 'versand' && !two;
  return (
    <MiniPlayground
      title="Eine Gruppe oder zwei?"
      task="Wähl in der Vorschau erst Post, dann Express. Bleibt Post gewählt?"
      onReset={() => {
        setName('versand');
        setTwo(false);
        setRequired(false);
        if (docRef.current) {
          docRef.current.body.innerHTML = radioHtml('versand', false);
          update();
        }
      }}
      controls={
        <>
          <Segmented label="name von Express" value={name} options={NAME_OPTIONS} onChange={setName} />
          <Toggle label="Express in ein zweites Formular" checked={two} onChange={setTwo} />
          <Toggle label="required nur an Post" checked={required} onChange={setRequired} />
        </>
      }
      result={
        <>
          {oneGroup
            ? 'Eine Gruppe: Wählst du ein Radio, wird das andere abgewählt.'
            : `Zwei Gruppen, denn ${two ? 'es sind zwei Formulare' : 'die Namen sind verschieden'}. Beide Radios können gewählt sein.`}
          {required && (oneGroup ? ' Die Pflicht gilt für beide.' : ' Die Pflicht gilt nur für Post.')}
        </>
      }
    >
      <LivePreview title="Vorschau: zwei Radio Buttons in getrennten fieldsets" html={html} css={RADIO_CSS} minHeight={132} onRender={onRender} />
      <Facts
        items={[
          { label: 'Formular 1 schickt', value: <Entries list={measured?.first} /> },
          ...(measured?.second ? [{ label: 'Formular 2 schickt', value: <Entries list={measured.second} /> }] : []),
          { label: 'Ungültig (valueMissing)', value: measured ? measured.missing || 'keins' : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. „Bitte wählen“ ---------- */

type First = 'text' | 'leer' | 'keine';
const FIRST_OPTIONS = [
  { value: 'text' as const, label: '„Bitte wählen“ ohne value' },
  { value: 'leer' as const, label: '„Bitte wählen“ mit value=""' },
  { value: 'keine' as const, label: 'gleich Deutschland' },
];

const SELECT_CSS = `form{margin:0}
label{display:block;margin-bottom:4px;font-weight:700}
select{width:100%;max-width:260px;padding:4px 8px;border:2px solid #8a7895;border-radius:6px;font:inherit;color:#1e1226;background:#fff}
select:focus-visible{outline:3px solid #4f8fcf;outline-offset:2px}`;

function selectHtml(open: boolean, first: First) {
  const placeholder = first === 'keine' ? '' : `\n    <option${first === 'leer' ? ' value=""' : ''}>Bitte wählen</option>`;
  return `<form>
  <label for="land">Land</label>
  <select id="land" name="land"${open ? ' size="3"' : ''}>${placeholder}
    <option value="de">Deutschland</option>
    <option value="at">Österreich</option>
  </select>
</form>`;
}

export function ChoicePlaceholderDemo() {
  const [open, setOpen] = useState(false);
  const [first, setFirst] = useState<First>('text');
  const [required, setRequired] = useState(true);
  const html = selectHtml(open, first);

  const { measured, update, onRender, docRef } = useLiveField((doc) => {
    const sel: El = doc.getElementById('land');
    if (!sel?.form) return null;
    sel.required = required;
    return {
      index: sel.selectedIndex as number,
      text: (sel.selectedOptions[0]?.text as string) ?? '',
      value: sel.value as string,
      missing: sel.validity.valueMissing as boolean,
      entries: entriesOf(sel.form),
    };
  });
  useEffect(update, [required, update]);

  let result: ReactNode = null;
  if (!measured) result = null;
  else if (measured.index < 0) {
    result = `In einer offenen Liste ist am Anfang nichts gewählt. Das Feld fehlt in der Eintragsliste${required ? ' und ist ungültig' : ''}.`;
  } else if (measured.value === '') {
    if (measured.missing) result = 'Jetzt ist es ein echter Platzhalter. Das Feld ist ungültig, bis jemand ein Land wählt.';
    else if (required) result = 'In einer offenen Liste ist das kein Platzhalter. Das Feld gilt als ausgefüllt, mit leerem Wert.';
    else
      result = (
        <>
          Ohne <code>required</code> ist „Bitte wählen“ eine normale Option. Der leere Wert wird mitgeschickt.
        </>
      );
  } else if (measured.value === 'Bitte wählen') {
    result = (
      <>
        Ohne <code>value</code> ist der Text der Wert.{' '}
        {required && (
          <>
            Für <code>required</code> ist das Feld damit ausgefüllt.
          </>
        )}
      </>
    );
  } else if (first === 'keine' && !open && measured.index === 0) {
    result = `Der Browser wählt die erste Option von selbst.${required ? ' Die Pflicht ist damit immer erfüllt.' : ''}`;
  } else {
    result = `${measured.text} ist gewählt. Das Feld ist gültig.`;
  }

  return (
    <MiniPlayground
      title="„Bitte wählen“ als Pflicht"
      task="Stell alles so ein, dass das Feld ungültig ist, bis jemand ein Land wählt."
      onReset={() => {
        setOpen(false);
        setFirst('text');
        setRequired(true);
        if (docRef.current) {
          docRef.current.body.innerHTML = selectHtml(false, 'text');
          update();
        }
      }}
      controls={
        <>
          <Select label="Erste Option" value={first} options={FIRST_OPTIONS} onChange={setFirst} />
          <Toggle label='Offene Liste mit size="3"' checked={open} onChange={setOpen} />
          <Toggle label="required" checked={required} onChange={setRequired} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="html" code={required ? html.replace('name="land"', 'name="land" required') : html} />,
        },
      ]}
    >
      <LivePreview title="Vorschau: select für das Land" html={html} css={SELECT_CSS} minHeight={96} onRender={onRender} />
      <Facts
        items={[
          { label: 'Eintragsliste', value: <Entries list={measured?.entries} /> },
          { label: 'valueMissing', value: measured ? String(measured.missing) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
