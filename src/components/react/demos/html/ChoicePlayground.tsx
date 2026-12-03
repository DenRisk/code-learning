'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/choice.css';

// „Was landet im Formular?“: Checkbox, Radio-Gruppe und select als echte Elemente im Vorschau-iframe
// (sandbox ohne allow-scripts und ohne allow-forms, im iframe läuft kein Skript, nichts wird abgeschickt).
// Die Lern-Seite liest von außen echte DOM-APIs aus: new FormData(form), validity, selectedOptions,
// RadioNodeList.value. Eingaben verlassen den Browser nicht: kein fetch, kein Speichern, kein Logging.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;
type Part = 'checkbox' | 'radio' | 'select';
type Entry = [string, string];

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Werte so anzeigen, wie die Konsole sie zeigt */
function fmt(v: unknown): string {
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  return String(v);
}

/** Eintragsliste wie beim Abschicken: new FormData(form, submitter) */
function entriesOf(form: El, submitter?: El): Entry[] {
  let fd: FormData;
  try {
    fd = submitter ? new FormData(form, submitter) : new FormData(form);
  } catch {
    // Fallback: Konstruktor aus dem iframe-Fenster
    const W = form.ownerDocument.defaultView;
    fd = submitter ? new W.FormData(form, submitter) : new W.FormData(form);
  }
  return Array.from(fd.entries()).map(([k, v]) => [k, typeof v === 'string' ? v : '(Datei)'] as Entry);
}

const queryOf = (entries: Entry[]) => new URLSearchParams(entries).toString();

const PREVIEW_CSS = `form{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin:0}
form+form{margin-top:14px;padding-top:12px;border-top:1px dashed #b9a5c4}
fieldset{display:flex;flex-direction:column;gap:2px;margin:0;padding:6px 12px 10px;border:1px solid #b9a5c4;border-radius:8px}
legend{padding:0 4px;font-weight:700}
label{display:flex;align-items:center;gap:8px;min-height:36px}
input{width:20px;height:20px;margin:0;accent-color:#c21366}
select{max-width:100%;min-width:200px;padding:4px 8px;border:1px solid #8a7895;border-radius:6px;font:inherit;color:#1e1226;background:#fff}
button{min-height:40px;padding:6px 14px;border:1px solid #8a7895;border-radius:8px;font:inherit;color:#1e1226;background:#f7f2f9;cursor:pointer}
.cap{margin:0;font-size:14px;font-weight:700;color:#5b4a63}
.field{display:flex;flex-direction:column;gap:4px;max-width:100%}
.field>label{min-height:0;font-weight:700}
:focus-visible{outline:3px solid #4f8fcf;outline-offset:2px}`;

/* ------------------------------------------------------------------ Checkbox */

interface CbOpts {
  checked: boolean;
  value: boolean;
  indeterminate: boolean;
  disabled: boolean;
  required: boolean;
}
const CB_DEFAULT: CbOpts = { checked: false, value: false, indeterminate: false, disabled: false, required: false };

function checkboxHtml(o: CbOpts): string {
  const attrs = [
    'type="checkbox"',
    'id="box"',
    'name="newsletter"',
    o.value ? 'value="ja"' : '',
    o.checked ? 'checked' : '',
    o.disabled ? 'disabled' : '',
    o.required ? 'required' : '',
  ].filter(Boolean);
  return `<form id="anmeldung">
  <label>
    <input ${attrs.join(' ')}>
    Newsletter abonnieren
  </label>
  <button type="submit">Absenden</button>
</form>`;
}

interface CbSnap {
  checked: boolean;
  defaultChecked: boolean;
  attrChecked: string | null;
  indeterminate: boolean;
  matchesIndet: boolean;
  value: string;
  valueAttr: string | null;
  disabled: boolean;
  required: boolean;
  willValidate: boolean;
  valueMissing: boolean;
  entries: Entry[];
}

function measureCheckbox(doc: Document): CbSnap | null {
  const el: El = doc.getElementById('box');
  if (!el?.form) return null;
  return {
    checked: el.checked,
    defaultChecked: el.defaultChecked,
    attrChecked: el.getAttribute('checked'),
    indeterminate: el.indeterminate,
    matchesIndet: el.matches(':indeterminate'),
    value: el.value,
    valueAttr: el.getAttribute('value'),
    disabled: el.disabled,
    required: el.required,
    willValidate: el.willValidate,
    valueMissing: el.validity.valueMissing,
    entries: entriesOf(el.form),
  };
}

function explainCheckbox(s: CbSnap): ReactNode {
  return (
    <>
      {s.entries.length === 0 ? (
        s.disabled ? (
          <p>
            Die Checkbox ist <C>disabled</C>. Deaktivierte Felder überspringt der Browser beim Bauen der Eintragsliste,{' '}
            {s.checked ? 'auch wenn sie angehakt sind.' : 'angehakt oder nicht.'}
          </p>
        ) : (
          <p>
            <strong>Nicht angehakt:</strong> Die Checkbox fehlt in der Eintragsliste komplett. Es kommt weder{' '}
            <C>newsletter=off</C> noch ein leerer Wert an. Der Server sieht nur: Der Name fehlt.
          </p>
        )
      ) : (
        <p>
          <strong>Angehakt:</strong> Eintrag <C>newsletter={s.entries[0][1]}</C>.{' '}
          {s.valueAttr === null ? (
            <>
              Es gibt kein <C>value</C>-Attribut. Dann schickt der Browser laut Spezifikation den String{' '}
              <C>&quot;on&quot;</C>.
            </>
          ) : (
            <>
              Der Wert kommt aus dem <C>value</C>-Attribut.
            </>
          )}
        </p>
      )}
      {s.indeterminate && (
        <p>
          <C>indeterminate</C> ist <C>true</C>: Die Checkbox sieht „gemischt“ aus. Das ist nur Darstellung. Es gibt kein
          Attribut dafür, und für die Übermittlung zählt allein <C>checked</C> (gerade <C>{String(s.checked)}</C>).
        </p>
      )}
      {s.checked !== s.defaultChecked && (
        <p>
          <C>.checked</C> (aktuell) und <C>.defaultChecked</C> (das Attribut) laufen auseinander. <C>form.reset()</C> würde
          auf <C>{String(s.defaultChecked)}</C> zurücksetzen.
        </p>
      )}
      {s.required &&
        (s.disabled ? (
          <p>
            <C>required</C> plus <C>disabled</C>: <C>willValidate</C> ist <C>false</C>. Deaktivierte Felder prüft der
            Browser beim Abschicken gar nicht.{' '}
            {s.valueMissing ? (
              <>
                <C>validity.valueMissing</C> ist trotzdem <C>true</C>: Der Zustand wird berechnet, zählt aber nicht.
              </>
            ) : null}
          </p>
        ) : s.valueMissing ? (
          <p>
            <C>required</C> und nicht angehakt: <C>validity.valueMissing</C> ist <C>true</C>. Der Browser würde das Abschicken
            stoppen. Typischer Einsatz: „AGB gelesen“.
          </p>
        ) : (
          <p>
            <C>required</C> ist erfüllt, weil die Checkbox angehakt ist.
          </p>
        ))}
    </>
  );
}

function checkboxComputed(s: CbSnap): ComputedValue[] {
  return [
    { label: '.checked', value: fmt(s.checked), hint: 'aktueller Zustand' },
    { label: '.defaultChecked', value: fmt(s.defaultChecked), hint: 'spiegelt das Attribut' },
    { label: "getAttribute('checked')", value: fmt(s.attrChecked), hint: 'Startzustand im HTML' },
    { label: '.indeterminate', value: fmt(s.indeterminate), hint: 'nur per Property' },
    { label: "matches(':indeterminate')", value: fmt(s.matchesIndet) },
    { label: '.value', value: fmt(s.value), hint: s.valueAttr === null ? 'kein Attribut: "on"' : 'aus dem Attribut' },
    { label: '.willValidate', value: fmt(s.willValidate) },
    { label: '.validity.valueMissing', value: fmt(s.valueMissing) },
  ];
}

/* ------------------------------------------------------------------ Radio */

interface RdOpts {
  checked: boolean;
  required: boolean;
  giftSameName: boolean;
}
const RD_DEFAULT: RdOpts = { checked: false, required: false, giftSameName: false };

const RADIOS = [
  { id: 'r-standard', label: 'Standard' },
  { id: 'r-express', label: 'Express' },
  { id: 'r-abholung', label: 'Abholung' },
  { id: 'r-geschenk', label: 'Geschenk' },
  { id: 'r2-standard', label: 'Standard (2. Formular)' },
  { id: 'r2-express', label: 'Express (2. Formular)' },
] as const;
const radioLabel = (id: string) => RADIOS.find((r) => r.id === id)?.label ?? id;

function radioHtml(o: RdOpts): string {
  return `<form id="bestellung">
  <fieldset>
    <legend>Versand</legend>
    <label><input type="radio" id="r-standard" name="versand" value="standard"${o.required ? ' required' : ''}> Standard</label>
    <label><input type="radio" id="r-express" name="versand" value="express"${o.checked ? ' checked' : ''}> Express</label>
    <label><input type="radio" id="r-abholung" name="versand" value="abholung"> Abholung</label>
  </fieldset>
  <label><input type="radio" id="r-geschenk" name="${o.giftSameName ? 'versand' : 'geschenk'}" value="ja"> Als Geschenk verpacken</label>
  <button type="submit">Bestellen</button>
</form>
<form id="zweites">
  <p class="cap">Zweites Formular, gleicher name</p>
  <label><input type="radio" id="r2-standard" name="versand" value="standard"> Standard</label>
  <label><input type="radio" id="r2-express" name="versand" value="express"> Express</label>
  <button type="submit">Absenden</button>
</form>`;
}

interface RadioRow {
  id: string;
  label: string;
  name: string;
  form: string;
  checked: boolean;
  valueMissing: boolean;
  indet: boolean;
}
interface RdSnap {
  rows: RadioRow[];
  entries1: Entry[];
  entries2: Entry[];
  rnl1: string;
  rnl2: string;
  focus: string | null;
}

function measureRadio(doc: Document): RdSnap | null {
  const f1: El = doc.getElementById('bestellung');
  const f2: El = doc.getElementById('zweites');
  if (!f1 || !f2) return null;
  const rows: RadioRow[] = [];
  for (const r of RADIOS) {
    const el: El = doc.getElementById(r.id);
    if (!el) return null;
    rows.push({
      id: r.id,
      label: r.label,
      name: el.name,
      form: el.form?.id ?? '(keins)',
      checked: el.checked,
      valueMissing: el.validity.valueMissing,
      indet: el.matches(':indeterminate'),
    });
  }
  const active: El = doc.activeElement;
  return {
    rows,
    entries1: entriesOf(f1),
    entries2: entriesOf(f2),
    rnl1: f1.elements.namedItem('versand')?.value ?? '',
    rnl2: f2.elements.namedItem('versand')?.value ?? '',
    focus: active && active !== doc.body && active.id ? active.id : null,
  };
}

/** Welche Radios haben sich zwischen zwei Messungen geändert? */
function radioDiff(before: RdSnap | null, after: RdSnap | null) {
  const on: string[] = [];
  const off: string[] = [];
  if (!before || !after) return { on, off };
  for (const r of after.rows) {
    const b = before.rows.find((x) => x.id === r.id);
    if (!b) continue;
    if (!b.checked && r.checked) on.push(r.label);
    if (b.checked && !r.checked) off.push(r.label);
  }
  return { on, off };
}

/** Liste aus Code-Schnipseln, mit Komma getrennt (auch für Screenreader) */
function CodeList({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <>{empty}</>;
  return (
    <>
      {items.map((l, i) => (
        <span key={i}>
          {i > 0 && ', '}
          <code>{l}</code>
        </span>
      ))}
    </>
  );
}

function DiffText({ before, after, events }: { before: RdSnap | null; after: RdSnap | null; events?: string[] }) {
  const d = radioDiff(before, after);
  return (
    <p className="ch-diff">
      <strong>Gemessen:</strong> ausgewählt <CodeList items={d.on} empty="nichts Neues" />, abgewählt{' '}
      <CodeList items={d.off} empty="nichts" />.
      {events && (
        <>
          {' '}
          <code>change</code>-Event bekam: <CodeList items={events} empty="kein Element" />.
        </>
      )}
    </p>
  );
}

function explainRadio(s: RdSnap, o: RdOpts): ReactNode {
  const group = s.rows.filter((r) => r.form === 'bestellung' && r.name === 'versand');
  const chosen = group.find((r) => r.checked);
  const missing = s.rows.filter((r) => r.valueMissing).map((r) => r.label);
  const gift = s.rows.find((r) => r.id === 'r-geschenk')!;
  return (
    <>
      <p>
        <strong>Gruppe „versand“ im ersten Formular</strong> ({group.map((r) => r.label).join(', ')}):{' '}
        {chosen ? (
          <>
            Gewählt ist {chosen.label}. Es gibt genau einen Eintrag <C>versand</C>.
          </>
        ) : (
          <>
            Nichts gewählt. Dann gibt es <strong>keinen</strong> Eintrag <C>versand</C>, und{' '}
            <C>form.elements.versand.value</C> ist <C>&quot;&quot;</C>. Alle Radios der Gruppe treffen{' '}
            <C>:indeterminate</C>.
          </>
        )}
      </p>
      {o.required && (
        <p>
          <C>required</C> steht nur auf „Standard“.{' '}
          {missing.length ? (
            <>
              Trotzdem melden {missing.length} Radios <C>valueMissing</C>: {missing.join(', ')}. Ein Pflicht-Radio macht die
              ganze Gruppe zur Pflicht.
            </>
          ) : (
            <>Weil ein Radio der Gruppe gewählt ist, meldet keins <C>valueMissing</C>.</>
          )}
        </p>
      )}
      {o.giftSameName ? (
        <p>
          „Geschenk“ hat jetzt <C>name=&quot;versand&quot;</C> und gehört damit zur selben Gruppe. Wählst du es, fliegt die
          Versandart raus.
        </p>
      ) : (
        <p>
          „Geschenk“ hat einen eigenen <C>name</C> und ist allein in seiner Gruppe.{' '}
          {gift.checked ? 'Einmal gewählt, kannst du es per Klick nicht mehr abwählen. ' : 'Klick es an und versuch, es wieder abzuwählen. '}
          Laut Spezifikation darf eine Gruppe nicht aus nur einem Radio bestehen. Hier gehört eine Checkbox hin.
        </p>
      )}
      <p>
        Das <strong>zweite Formular</strong> nutzt auch <C>name=&quot;versand&quot;</C>, hat aber einen anderen Form-Owner.
        Es bildet eine eigene Gruppe: Eine Wahl dort ändert oben nichts.
      </p>
    </>
  );
}

function radioComputed(s: RdSnap): ComputedValue[] {
  return [
    { label: 'bestellung.elements.versand.value', value: fmt(s.rnl1), hint: 'RadioNodeList: Wert des gewählten Radios' },
    { label: 'zweites.elements.versand.value', value: fmt(s.rnl2) },
    {
      label: 'document.activeElement',
      value: s.focus ? radioLabel(s.focus) : '(nichts im Formular)',
      hint: 'Fokus im iframe, live',
    },
  ];
}

/* ------------------------------------------------------------------ select */

type SelMode = 'single' | 'size' | 'multiple';
type SelSelected = 'none' | 'birne' | 'beide';
interface SelOpts {
  mode: SelMode;
  required: boolean;
  placeholder: boolean;
  selected: SelSelected;
}
const SEL_DEFAULT: SelOpts = { mode: 'single', required: false, placeholder: false, selected: 'none' };

function selectHtml(o: SelOpts): string {
  const attrs = ['id="obst"', 'name="obst"', o.mode === 'size' ? 'size="3"' : '', o.mode === 'multiple' ? 'multiple' : '', o.required ? 'required' : ''].filter(Boolean);
  const sel = (v: 'apfel' | 'birne') => (o.selected === 'beide' || (o.selected === 'birne' && v === 'birne') ? ' selected' : '');
  return `<form id="bestellung">
  <div class="field">
    <label for="obst">Obst</label>
    <select ${attrs.join(' ')}>${o.placeholder ? '\n      <option value="">Bitte wählen</option>' : ''}
      <option value="apfel"${sel('apfel')}>Apfel</option>
      <option value="birne"${sel('birne')}>Birne</option>
      <optgroup label="Exotisch">
        <option value="mango" disabled>Mango (ausverkauft)</option>
        <option>  Kiwi  </option>
      </optgroup>
    </select>
  </div>
  <button type="submit">Bestellen</button>
</form>`;
}

interface OptRow {
  text: string;
  valueAttr: string | null;
  value: string;
  selected: boolean;
  defaultSelected: boolean;
  disabled: boolean;
}
interface SelSnap {
  type: string;
  value: string;
  selectedIndex: number;
  selectedValues: string[];
  sizeProp: number;
  displaySize: number;
  multiple: boolean;
  required: boolean;
  placeholder: boolean;
  valueMissing: boolean;
  opts: OptRow[];
  entries: Entry[];
}

/** Anzeigegröße laut Spezifikation: size-Attribut, sonst 4 bei multiple, sonst 1 */
function displaySizeOf(el: El): number {
  const raw = el.getAttribute('size');
  const m = raw === null ? null : /^\s*\+?(\d+)/.exec(raw);
  if (m) return Number(m[1]);
  return el.multiple ? 4 : 1;
}

function measureSelect(doc: Document): SelSnap | null {
  const el: El = doc.getElementById('obst');
  if (!el?.form) return null;
  const options: El[] = Array.from(el.options);
  const displaySize = displaySizeOf(el);
  const first = options[0];
  // Regel „placeholder label option“, von dieser Seite nach dem Wortlaut der Spezifikation geprüft
  const placeholder = !!(el.required && displaySize === 1 && first && first.value === '' && first.parentElement === el);
  return {
    type: el.type,
    value: el.value,
    selectedIndex: el.selectedIndex,
    selectedValues: Array.from(el.selectedOptions as ArrayLike<El>).map((o) => o.value as string),
    sizeProp: el.size,
    displaySize,
    multiple: el.multiple,
    required: el.required,
    placeholder,
    valueMissing: el.validity.valueMissing,
    opts: options.map((o) => ({
      text: o.text,
      valueAttr: o.getAttribute('value'),
      value: o.value,
      selected: o.selected,
      defaultSelected: o.defaultSelected,
      disabled: o.disabled,
    })),
    entries: entriesOf(el.form),
  };
}

function explainSelect(s: SelSnap, o: SelOpts, touched: boolean): ReactNode {
  const hasSelectedAttr = s.opts.some((x) => x.defaultSelected);
  const firstEnabled = s.opts.findIndex((x) => !x.disabled);
  const selectedDisabled = s.opts.filter((x) => x.selected && x.disabled);
  return (
    <>
      <p>
        <C>select.type</C> ist <C>{fmt(s.type)}</C>, die Anzeigegröße {s.displaySize}
        {s.multiple ? ' (multiple ohne size: 4)' : o.mode === 'size' ? ' (aus size="3")' : ' (ohne size: 1)'}.
        {o.mode !== 'size' && (
          <>
            {' '}
            Die Property <C>size</C> liefert trotzdem <C>{s.sizeProp}</C>: Laut Spezifikation spiegelt sie aus historischen
            Gründen nur das Attribut.
          </>
        )}
      </p>
      {s.selectedIndex === -1 ? (
        <p>
          <strong>Keine Option ausgewählt:</strong> <C>selectedIndex</C> ist <C>-1</C>, <C>value</C> ist{' '}
          <C>&quot;&quot;</C>, und in der Eintragsliste fehlt <C>obst</C>.{' '}
          {!s.multiple && s.displaySize > 1
            ? 'Bei einer Anzeigegröße über 1 wählt der Browser nicht automatisch eine Option.'
            : !s.multiple
              ? 'Das geht bei Anzeigegröße 1 nur per Skript (selectedIndex = -1 oder ein value ohne Treffer).'
              : ''}
        </p>
      ) : !s.multiple && s.displaySize === 1 && !hasSelectedAttr && !touched && s.selectedIndex === firstEnabled ? (
        <p>
          <strong>Kein selected-Attribut:</strong> Bei Anzeigegröße 1 ohne <C>multiple</C> wählt der Browser die erste
          nicht deaktivierte Option ({s.opts[firstEnabled].text}). Das regelt der „selectedness setting algorithm“.
        </p>
      ) : null}
      {o.selected === 'beide' && !touched && (
        <p>
          {s.multiple ? (
            <>
              <C>multiple</C>: Beide Optionen mit <C>selected</C> sind ausgewählt. Die Eintragsliste hat dann zwei Einträge
              mit demselben Namen.
            </>
          ) : (
            <>
              Zwei <C>selected</C>-Attribute ohne <C>multiple</C>: Es gewinnt die <strong>letzte</strong> ausgewählte Option.{' '}
              <C>defaultSelected</C> bleibt trotzdem bei beiden <C>true</C>.
            </>
          )}
        </p>
      )}
      {s.multiple && s.entries.length > 1 && (
        <p>
          {s.entries.length} Einträge mit dem Namen <C>obst</C>. Auf dem Server bzw. mit <C>formData.getAll(&apos;obst&apos;)</C>{' '}
          bekommst du alle. <C>formData.get(&apos;obst&apos;)</C> liefert nur den ersten, genau wie <C>select.value</C>.
        </p>
      )}
      {selectedDisabled.length > 0 && (
        <p>
          {selectedDisabled.map((x) => x.text).join(', ')} ist ausgewählt, aber <C>disabled</C>. <C>select.value</C> zeigt den
          Wert trotzdem, die Eintragsliste lässt ihn weg.
        </p>
      )}
      {o.placeholder &&
        (s.placeholder ? (
          <p>
            „Bitte wählen“ ist laut Regel die <strong>Platzhalter-Option</strong>: <C>required</C>, Anzeigegröße 1, erste
            Option mit leerem <C>value</C>, nicht in einer <C>optgroup</C>.{' '}
            {s.valueMissing
              ? 'Solange sie gewählt ist, meldet das Feld valueMissing.'
              : 'Eine echte Option ist gewählt, das Feld ist gültig.'}
          </p>
        ) : (
          <p>
            „Bitte wählen“ ist hier <strong>keine</strong> Platzhalter-Option
            {!s.required ? ' (es fehlt required)' : s.displaySize !== 1 ? ` (Anzeigegröße ${s.displaySize}, nicht 1)` : ''}. Sie
            ist eine normale Option{s.entries.some(([, v]) => v === '') ? ': Der leere Wert wird mitgeschickt (obst=).' : '.'}
          </p>
        ))}
      {o.required && !o.placeholder && !s.multiple && s.displaySize === 1 && (
        <p>
          <C>required</C> ohne Platzhalter-Option: Die erste Option ist automatisch gewählt, das Feld ist also praktisch immer
          gültig. Die Spezifikation verlangt in diesem Fall eine Platzhalter-Option.
        </p>
      )}
      {s.required && (
        <p>
          <C>validity.valueMissing</C>: <C>{String(s.valueMissing)}</C>
          {s.valueMissing ? ' (keine echte Option gewählt).' : '.'}
        </p>
      )}
    </>
  );
}

function selectComputed(s: SelSnap): ComputedValue[] {
  return [
    { label: 'select.value', value: fmt(s.value), hint: 'Wert der ersten ausgewählten Option' },
    { label: 'select.selectedIndex', value: String(s.selectedIndex) },
    { label: 'selectedOptions', value: JSON.stringify(s.selectedValues), hint: 'als Werte' },
    { label: 'select.type', value: fmt(s.type) },
    { label: 'select.size', value: String(s.sizeProp), hint: `Anzeigegröße laut Spezifikation: ${s.displaySize}` },
    { label: 'Platzhalter-Option?', value: s.placeholder ? 'ja' : 'nein', hint: 'Regel der Spezifikation, von dieser Seite geprüft' },
    { label: '.validity.valueMissing', value: fmt(s.valueMissing) },
  ];
}

/* ------------------------------------------------------------------ Aktionen */

type Snap = { part: 'checkbox'; s: CbSnap } | { part: 'radio'; s: RdSnap } | { part: 'select'; s: SelSnap };

interface Action {
  id: string;
  code: string;
  run: (doc: Document) => void;
  explain: (before: Snap | null, after: Snap | null) => ReactNode;
}

const byId = (doc: Document, id: string): El => doc.getElementById(id);

const ACTIONS: Record<Part, Action[]> = {
  checkbox: [
    {
      id: 'toggle',
      code: 'box.checked = !box.checked',
      run: (d) => {
        const el = byId(d, 'box');
        el.checked = !el.checked;
      },
      explain: (b) => (
        <p>
          Der Setter ändert nur den aktuellen Zustand. Das Attribut bleibt.{' '}
          {b?.part === 'checkbox' && b.s.indeterminate
            ? 'indeterminate bleibt true: Der Setter fasst es nicht an.'
            : ''}
        </p>
      ),
    },
    {
      id: 'click',
      code: 'box.click()',
      run: (d) => byId(d, 'box').click(),
      explain: (b) =>
        b?.part === 'checkbox' && b.s.disabled ? (
          <p>Die Checkbox ist deaktiviert. Ein Klick bewirkt nichts.</p>
        ) : (
          <p>
            <C>click()</C> löst wie ein echter Klick die Aktivierung aus: <C>checked</C> kippt, <C>indeterminate</C> wird{' '}
            <C>false</C>, danach feuern <C>input</C> und <C>change</C>.
          </p>
        ),
    },
    {
      id: 'reset',
      code: 'box.form.reset()',
      run: (d) => byId(d, 'box').form.reset(),
      explain: (_b, a) => (
        <p>
          Reset setzt <C>checked</C> auf den Startzustand aus dem Attribut zurück.{' '}
          {a?.part === 'checkbox' && a.s.indeterminate ? (
            <>
              <C>indeterminate</C> bleibt <C>true</C>: Reset fasst es laut Spezifikation nicht an.
            </>
          ) : null}
        </p>
      ),
    },
  ],
  radio: [
    {
      id: 'express',
      code: 'express.checked = true',
      run: (d) => {
        byId(d, 'r-express').checked = true;
      },
      explain: (b, a) => (
        <>
          <p>Wird ein Radio per Skript gewählt, wählt der Browser die anderen derselben Gruppe ab. Ein Event feuert dabei nicht.</p>
          {b?.part === 'radio' && a?.part === 'radio' && <DiffText before={b.s} after={a.s} />}
        </>
      ),
    },
    {
      id: 'uncheck',
      code: 'express.checked = false',
      run: (d) => {
        byId(d, 'r-express').checked = false;
      },
      explain: (b, a) => (
        <>
          <p>Per Skript lässt sich ein Radio abwählen. Dann ist in der Gruppe eventuell gar nichts mehr gewählt.</p>
          {b?.part === 'radio' && a?.part === 'radio' && <DiffText before={b.s} after={a.s} />}
        </>
      ),
    },
    {
      id: 'rnl',
      code: "bestellung.elements.versand.value = 'abholung'",
      run: (d) => {
        byId(d, 'bestellung').elements.namedItem('versand').value = 'abholung';
      },
      explain: (b, a) => (
        <>
          <p>
            <C>elements.versand</C> ist eine <C>RadioNodeList</C>. Ihr <C>value</C>-Setter wählt das erste Radio mit diesem
            Wert.
          </p>
          {b?.part === 'radio' && a?.part === 'radio' && <DiffText before={b.s} after={a.s} />}
        </>
      ),
    },
    {
      id: 'second',
      code: "zweites.elements.versand.value = 'express'",
      run: (d) => {
        byId(d, 'zweites').elements.namedItem('versand').value = 'express';
      },
      explain: (b, a) => (
        <>
          <p>Gleicher Name, anderes Formular: Die Wahl im zweiten Formular lässt das erste in Ruhe.</p>
          {b?.part === 'radio' && a?.part === 'radio' && <DiffText before={b.s} after={a.s} />}
        </>
      ),
    },
    {
      id: 'reset',
      code: 'bestellung.reset()',
      run: (d) => byId(d, 'bestellung').reset(),
      explain: (b, a) => (
        <>
          <p>Reset stellt den Startzustand aus den <C>checked</C>-Attributen wieder her, nur im ersten Formular.</p>
          {b?.part === 'radio' && a?.part === 'radio' && <DiffText before={b.s} after={a.s} />}
        </>
      ),
    },
  ],
  select: [
    {
      id: 'kiwi',
      code: "select.value = 'Kiwi'",
      run: (d) => {
        byId(d, 'obst').value = 'Kiwi';
      },
      explain: () => (
        <p>
          Kiwi hat kein <C>value</C>-Attribut. Sein Wert ist der Text, ohne Leerraum am Rand: <C>&quot;Kiwi&quot;</C>. Der
          Setter wählt die erste Option mit genau diesem Wert und alle anderen ab.
        </p>
      ),
    },
    {
      id: 'none',
      code: "select.value = 'gibtsnicht'",
      run: (d) => {
        byId(d, 'obst').value = 'gibtsnicht';
      },
      explain: () => (
        <p>
          Kein Treffer: Der Setter wählt erst alles ab und findet dann nichts. Laut Spezifikation bleibt das so, auch bei einem
          einfachen Klapp-select.
        </p>
      ),
    },
    {
      id: 'index',
      code: 'select.selectedIndex = -1',
      run: (d) => {
        byId(d, 'obst').selectedIndex = -1;
      },
      explain: () => (
        <p>
          <C>-1</C> heißt „nichts ausgewählt“. <C>value</C> wird <C>&quot;&quot;</C>, und der Name fehlt in der
          Eintragsliste.
        </p>
      ),
    },
    {
      id: 'mango',
      code: 'mango.selected = true',
      run: (d) => {
        const sel = byId(d, 'obst');
        const m = Array.from(sel.options as ArrayLike<El>).find((o) => o.value === 'mango');
        m.selected = true;
      },
      explain: () => (
        <p>
          <C>disabled</C> verhindert nur die Auswahl durch den Nutzer. Per Skript lässt sich die Option wählen. Abgeschickt wird
          sie trotzdem nicht.
        </p>
      ),
    },
    {
      id: 'reset',
      code: 'select.form.reset()',
      run: (d) => byId(d, 'obst').form.reset(),
      explain: () => (
        <p>
          Reset wählt wieder die Optionen mit <C>selected</C>-Attribut. Ohne solche Option greift die Standardauswahl.
        </p>
      ),
    },
  ],
};

/* ------------------------------------------------------------------ Anzeige */

function Entries({ title, entries }: { title: string; entries: Entry[] }) {
  const q = queryOf(entries);
  return (
    <div className="ch-entries">
      <h4 className="pg-sub">{title}</h4>
      {entries.length ? (
        <ul className="ch-entry-list">
          {entries.map(([k, v], i) => (
            <li key={i}>
              <code>{k}</code> <span aria-hidden="true">→</span>
              <span className="sr-only">hat den Wert</span> <code>{fmt(v)}</code>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ch-empty">Keine Einträge. Das Feld fehlt in der Übermittlung komplett.</p>
      )}
      <p className="ch-query">
        URL-kodiert: <code>{q || '(leer)'}</code>
      </p>
    </div>
  );
}

function RadioTable({ s }: { s: RdSnap }) {
  const id = useId();
  return (
    <div className="ch-table-wrap">
      <h4 className="pg-sub" id={id}>
        Alle Radios (live gemessen)
      </h4>
      <div className="ch-scroll" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="ch-table">
          <thead>
            <tr>
              <th scope="col">Radio</th>
              <th scope="col">Gruppe (form · name)</th>
              <th scope="col">.checked</th>
              <th scope="col">valueMissing</th>
              <th scope="col">:indeterminate</th>
            </tr>
          </thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={r.id} className={r.checked ? 'is-on' : undefined}>
                <th scope="row">
                  {r.label}
                  {s.focus === r.id && <span className="ch-focus">Fokus</span>}
                </th>
                <td>
                  <code>
                    {r.form} · {r.name}
                  </code>
                </td>
                <td>
                  <code>{String(r.checked)}</code>
                </td>
                <td>
                  <code>{String(r.valueMissing)}</code>
                </td>
                <td>
                  <code>{String(r.indet)}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OptionTable({ s }: { s: SelSnap }) {
  const id = useId();
  return (
    <div className="ch-table-wrap">
      <h4 className="pg-sub" id={id}>
        Optionen (live gemessen)
      </h4>
      <div className="ch-scroll" role="region" aria-labelledby={id} tabIndex={0}>
        <table className="ch-table">
          <thead>
            <tr>
              <th scope="col">Option (.text)</th>
              <th scope="col">value-Attribut</th>
              <th scope="col">.value</th>
              <th scope="col">.selected</th>
              <th scope="col">.defaultSelected</th>
              <th scope="col">.disabled</th>
            </tr>
          </thead>
          <tbody>
            {s.opts.map((o, i) => (
              <tr key={i} className={o.selected ? 'is-on' : undefined}>
                <th scope="row">{o.text}</th>
                <td>
                  <code>{fmt(o.valueAttr)}</code>
                </td>
                <td>
                  <code>{fmt(o.value)}</code>
                </td>
                <td>
                  <code>{String(o.selected)}</code>
                </td>
                <td>
                  <code>{String(o.defaultSelected)}</code>
                </td>
                <td>
                  <code>{String(o.disabled)}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface Last {
  title: string;
  explain: ReactNode;
}

interface SubmitSim {
  form: string;
  ok: boolean;
  query: string;
  invalid: { label: string; message: string }[];
}

const PART_LABEL: Record<Part, string> = { checkbox: 'Checkbox', radio: 'Radio-Gruppe', select: 'select' };

/** Playground: Was landet aus Checkbox, Radio-Gruppe und select in der Eintragsliste? */
export default function ChoicePlayground() {
  const [part, setPart] = useState<Part>('checkbox');
  const [cb, setCb] = useState<CbOpts>(CB_DEFAULT);
  const [rd, setRd] = useState<RdOpts>(RD_DEFAULT);
  const [sel, setSel] = useState<SelOpts>(SEL_DEFAULT);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [last, setLast] = useState<Last | null>(null);
  const [submit, setSubmit] = useState<SubmitSim | null>(null);
  const actionsId = useId();

  const docRef = useRef<Document | null>(null);
  const partRef = useRef(part);
  partRef.current = part;
  const cbRef = useRef(cb);
  cbRef.current = cb;
  const snapRef = useRef<Snap | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  /** Hat der Nutzer oder ein Skript die Auswahl im select geändert? (für die Erklärung der Standardauswahl) */
  const selTouched = useRef(false);
  /** Gesammelte change-Events einer Interaktion (Radio) */
  const pendingEvents = useRef<{ before: Snap | null; labels: string[]; key: string | null } | null>(null);
  const lastKey = useRef<string | null>(null);

  const html = part === 'checkbox' ? checkboxHtml(cb) : part === 'radio' ? radioHtml(rd) : selectHtml(sel);

  /** Liest alle Werte neu aus dem iframe */
  const measure = useCallback((): Snap | null => {
    const doc = docRef.current;
    if (!doc) return null;
    const p = partRef.current;
    let next: Snap | null = null;
    if (p === 'checkbox') {
      const s = measureCheckbox(doc);
      if (s) next = { part: p, s };
    } else if (p === 'radio') {
      const s = measureRadio(doc);
      if (s) next = { part: p, s };
    } else {
      const s = measureSelect(doc);
      if (s) next = { part: p, s };
    }
    snapRef.current = next;
    setSnap(next);
    return next;
  }, []);

  /** indeterminate gibt es nur als Property: nach jedem Neuaufbau wieder setzen */
  const applyIndeterminate = useCallback(() => {
    const doc = docRef.current;
    if (!doc || partRef.current !== 'checkbox') return;
    const el: El = doc.getElementById('box');
    if (el) el.indeterminate = cbRef.current.indeterminate;
  }, []);

  const simulateSubmit = useCallback((form: El, submitter: El) => {
    const controls: El[] = Array.from(form.elements);
    const invalid = controls
      .filter((c) => c.willValidate && !c.validity.valid)
      .map((c) => ({
        label: c.id ? (c.type === 'radio' ? radioLabel(c.id) : c.id === 'box' ? 'Newsletter-Checkbox' : 'select „Obst“') : c.name,
        message: c.validationMessage as string,
      }));
    setSubmit({ form: form.id, ok: invalid.length === 0, query: queryOf(entriesOf(form, submitter)), invalid });
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        // Echte Eingaben im iframe. Die Listener hängt die Lern-Seite an, im iframe selbst läuft kein Skript.
        doc.addEventListener('keydown', (e) => {
          lastKey.current = e.key;
        });
        doc.addEventListener('pointerdown', () => {
          lastKey.current = null;
        });
        doc.addEventListener('change', (e) => {
          const t = e.target as El;
          const p = partRef.current;
          if (p === 'checkbox' && t?.id === 'box') {
            const wasIndet = cbRef.current.indeterminate;
            if (wasIndet && !t.indeterminate) {
              cbRef.current = { ...cbRef.current, indeterminate: false };
              setCb((o) => ({ ...o, indeterminate: false }));
            }
            measure();
            setLast({
              title: 'Klick auf die Checkbox',
              explain: (
                <p>
                  Der Klick hat <C>checked</C> umgeschaltet (jetzt <C>{String(t.checked)}</C>).{' '}
                  {wasIndet ? 'Dabei hat der Browser indeterminate auf false gesetzt. ' : ''}Das Attribut bleibt, wie es war.
                </p>
              ),
            });
          } else if (p === 'radio' && t?.type === 'radio') {
            // Alle change-Events dieser Interaktion sammeln, dann einmal auswerten
            if (!pendingEvents.current) {
              pendingEvents.current = { before: snapRef.current, labels: [], key: lastKey.current };
              window.setTimeout(() => {
                const pe = pendingEvents.current;
                pendingEvents.current = null;
                if (!pe) return;
                const after = measure();
                const arrow = pe.key?.startsWith('Arrow');
                setLast({
                  title: pe.key ? `Taste ${pe.key === ' ' ? 'Leertaste' : pe.key}` : 'Klick auf ein Radio',
                  explain: (
                    <>
                      {arrow && (
                        <p>
                          Die Pfeiltaste hat Fokus <strong>und</strong> Auswahl zum nächsten Radio der Gruppe bewegt. Das ist
                          Verhalten des Browsers, nicht der Spezifikation.
                        </p>
                      )}
                      {pe.before?.part === 'radio' && after?.part === 'radio' && (
                        <DiffText before={pe.before.s} after={after.s} events={pe.labels} />
                      )}
                    </>
                  ),
                });
              }, 0);
            }
            pendingEvents.current.labels.push(radioLabel(t.id));
          } else if (p === 'select' && t?.id === 'obst') {
            selTouched.current = true;
            measure();
            setLast({
              title: 'Auswahl im select geändert',
              explain: <p>Du hast die Auswahl geändert. Die Werte rechts sind neu gemessen.</p>,
            });
          }
        });
        doc.addEventListener('focusin', () => {
          if (partRef.current === 'radio') measure();
        });
        doc.addEventListener('focusout', () => {
          if (partRef.current === 'radio') window.setTimeout(measure, 0);
        });
        // Absenden simulieren: Die Sandbox (ohne allow-forms) bricht das echte Abschicken ab.
        doc.addEventListener('click', (e) => {
          const btn = (e.target as El)?.closest?.('button');
          if (btn && btn.type === 'submit' && btn.form) {
            // Echten Versuch gar nicht erst starten (sonst meldet der Browser in der Konsole die blockierte Übermittlung)
            e.preventDefault();
            simulateSubmit(btn.form, btn);
          }
        });
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      applyIndeterminate();
      measure();
    },
    [measure, applyIndeterminate, simulateSubmit],
  );

  // indeterminate ändert kein HTML: direkt am Element setzen
  useEffect(() => {
    applyIndeterminate();
    measure();
  }, [cb.indeterminate, applyIndeterminate, measure]);

  // Neues HTML: alte Meldungen passen nicht mehr
  useEffect(() => {
    selTouched.current = false;
    setLast(null);
    setSubmit(null);
  }, [html]);

  const runAction = (a: Action) => {
    const doc = docRef.current;
    if (!doc) return;
    const before = snapRef.current;
    try {
      a.run(doc);
    } catch {
      return;
    }
    if (partRef.current === 'select') selTouched.current = a.id !== 'reset';
    const after = measure();
    setSubmit(null);
    setLast({ title: a.code, explain: a.explain(before, after) });
  };

  const reset = () => {
    setCb(CB_DEFAULT);
    setRd(RD_DEFAULT);
    setSel(SEL_DEFAULT);
    cbRef.current = CB_DEFAULT;
    selTouched.current = false;
    setLast(null);
    setSubmit(null);
    const doc = docRef.current;
    const fresh = part === 'checkbox' ? checkboxHtml(CB_DEFAULT) : part === 'radio' ? radioHtml(RD_DEFAULT) : selectHtml(SEL_DEFAULT);
    if (doc) {
      doc.body.innerHTML = fresh;
      applyIndeterminate();
      measure();
    }
  };

  const s = snap && snap.part === part ? snap : null;

  const controls = (
    <>
      <Segmented
        label="Teil"
        value={part}
        options={[
          { value: 'checkbox', label: 'Checkbox' },
          { value: 'radio', label: 'Radio' },
          { value: 'select', label: 'select' },
        ]}
        onChange={setPart}
      />
      {part === 'checkbox' && (
        <>
          <Toggle label="checked-Attribut" hint="Startzustand im HTML" checked={cb.checked} onChange={(v) => setCb({ ...cb, checked: v })} />
          <Toggle label='value="ja"' hint='ohne: Wert "on"' checked={cb.value} onChange={(v) => setCb({ ...cb, value: v })} />
          <Toggle
            label="indeterminate (Property)"
            hint="per JavaScript, kein Attribut"
            checked={cb.indeterminate}
            onChange={(v) => setCb({ ...cb, indeterminate: v })}
          />
          <Toggle label="disabled" checked={cb.disabled} onChange={(v) => setCb({ ...cb, disabled: v })} />
          <Toggle label="required" checked={cb.required} onChange={(v) => setCb({ ...cb, required: v })} />
        </>
      )}
      {part === 'radio' && (
        <>
          <Toggle label="checked auf Express" hint="Startzustand im HTML" checked={rd.checked} onChange={(v) => setRd({ ...rd, checked: v })} />
          <Toggle label="required auf Standard" hint="nur auf einem Radio" checked={rd.required} onChange={(v) => setRd({ ...rd, required: v })} />
          <Toggle
            label='Geschenk mit name="versand"'
            hint='sonst name="geschenk"'
            checked={rd.giftSameName}
            onChange={(v) => setRd({ ...rd, giftSameName: v })}
          />
        </>
      )}
      {part === 'select' && (
        <>
          <Select
            label="Variante"
            value={sel.mode}
            options={[
              { value: 'single', label: 'Klappliste (ohne size)' },
              { value: 'size', label: 'Liste mit size="3"' },
              { value: 'multiple', label: 'multiple' },
            ]}
            onChange={(v) => setSel({ ...sel, mode: v })}
          />
          <Select
            label="selected-Attribut auf"
            value={sel.selected}
            options={[
              { value: 'none', label: 'keiner Option' },
              { value: 'birne', label: 'Birne' },
              { value: 'beide', label: 'Apfel und Birne' },
            ]}
            onChange={(v) => setSel({ ...sel, selected: v })}
          />
          <Toggle label="required" checked={sel.required} onChange={(v) => setSel({ ...sel, required: v })} />
          <Toggle
            label='Option „Bitte wählen“ mit value=""'
            hint="als erste Option"
            checked={sel.placeholder}
            onChange={(v) => setSel({ ...sel, placeholder: v })}
          />
        </>
      )}
      <fieldset className="pg-field ch-actions" aria-describedby={`${actionsId}-hint`}>
        <legend className="pg-field-head">Skript ausführen</legend>
        <p id={`${actionsId}-hint`} className="ch-hint">
          Jeder Button führt genau diesen Code im Vorschau-Dokument aus.
        </p>
        {ACTIONS[part].map((a) => (
          <button key={a.id} type="button" className="ch-act" onClick={() => runAction(a)}>
            <code>{a.code}</code>
          </button>
        ))}
      </fieldset>
    </>
  );

  let computed: ComputedValue[] = [];
  let aside: ReactNode = <p className="ch-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>;
  let state: ReactNode = null;
  if (s?.part === 'checkbox') {
    computed = checkboxComputed(s.s);
    aside = <Entries title="new FormData(anmeldung)" entries={s.s.entries} />;
    state = explainCheckbox(s.s);
  } else if (s?.part === 'radio') {
    computed = radioComputed(s.s);
    aside = (
      <>
        <div className="ch-entry-grid">
          <Entries title="new FormData(bestellung)" entries={s.s.entries1} />
          <Entries title="new FormData(zweites)" entries={s.s.entries2} />
        </div>
        <RadioTable s={s.s} />
      </>
    );
    state = explainRadio(s.s, rd);
  } else if (s?.part === 'select') {
    computed = selectComputed(s.s);
    aside = (
      <>
        <Entries title="new FormData(bestellung)" entries={s.s.entries} />
        <OptionTable s={s.s} />
      </>
    );
    state = explainSelect(s.s, sel, selTouched.current);
  }

  const task =
    part === 'radio' ? (
      <p>
        Klick in der Vorschau auf die Radios, schalte die Optionen um oder führ ein Skript aus. Probier auch die Tastatur: Tab
        in die Gruppe, dann Pfeiltasten. Die Tabelle zeigt, welches Radio den Fokus hat.
      </p>
    ) : part === 'select' ? (
      <p>
        Wähle in der Vorschau Optionen aus (bei <C>multiple</C> mit Strg/Cmd oder Shift) und vergleiche <C>value</C>,{' '}
        <C>selectedOptions</C> und die Einträge. Was passiert mit der leeren Option, mit Mango und mit Kiwi?
      </p>
    ) : (
      <p>
        Schalte die Attribute um und klick die Checkbox in der Vorschau an. Rechts siehst du, was <C>new FormData(form)</C>{' '}
        daraus macht und wie <C>checked</C>, <C>defaultChecked</C> und das Attribut zusammenhängen.
      </p>
    );

  const codeLines = part === 'checkbox' && cb.indeterminate ? `${html}\n<!-- per JavaScript: box.indeterminate = true -->` : html;

  return (
    <div className="ch-pg">
      <Playground
        title="Was landet im Formular?"
        previewLabel={`Echtes Formular: ${PART_LABEL[part]}`}
        task={task}
        onReset={reset}
        controls={controls}
        preview={<LivePreview title={`Vorschau: ${PART_LABEL[part]}`} html={html} css={PREVIEW_CSS} minHeight={120} onRender={onRender} />}
        aside={<div className="ch-aside">{aside}</div>}
        computed={computed}
        result={
          <div className="ch-result">
            <div aria-live="polite">
              {last && (
                <div className="ch-last">
                  <p>
                    <strong>Letzte Aktion:</strong> <C>{last.title}</C>
                  </p>
                  {last.explain}
                </div>
              )}
              {submit && (
                <div className={`ch-submit ${submit.ok ? 'is-ok' : 'is-bad'}`}>
                  <p>
                    <strong>Absenden simuliert ({submit.form}):</strong>{' '}
                    {submit.ok ? (
                      <>
                        alle Felder gültig. Der Browser würde senden: <C>{submit.query ? `?${submit.query}` : '(keine Daten)'}</C>
                      </>
                    ) : (
                      <>
                        ungültig. Der Browser würde vorher stoppen und die erste Meldung zeigen. Ungültig:{' '}
                        {submit.invalid.map((i) => i.label).join(', ')}.
                      </>
                    )}
                  </p>
                  {!submit.ok && submit.invalid[0]?.message && (
                    <p className="ch-hint">Meldung deines Browsers: „{submit.invalid[0].message}“</p>
                  )}
                </div>
              )}
            </div>
            {state}
          </div>
        }
        code={[{ lang: 'html', code: codeLines, label: 'Aktuelles HTML der Vorschau' }]}
        note={
          <>
            Die Vorschau schickt nie etwas ab: Das iframe ist ohne <C>allow-forms</C> gesandboxt, und laut Spezifikation bricht
            das Abschicken dann ab, noch vor Validierung und <C>submit</C>-Event. Beim Klick auf den Absende-Button unterdrückt die
            Lern-Seite den Versuch und berechnet selbst, was gesendet würde: mit <C>new FormData(form, submitter)</C> und <C>validity</C>. Deine Eingaben
            verlassen den Browser nicht. Schaltest du eine Option um, baut die Vorschau das HTML neu auf, und deine Auswahl ist
            weg. Die Spalte „Gruppe“ und die Platzhalter-Regel berechnet diese Seite nach der Spezifikation, alle anderen Werte
            sind gemessen.
          </>
        }
      />
    </div>
  );
}
