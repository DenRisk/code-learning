'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { CodeView } from '@/components/playground/CodeView';
import '../../../../styles/demos/input-types.css';

// "Was macht der Typ?": Die Lern-Seite baut ein <input> im Vorschau-iframe (sandbox ohne allow-scripts),
// setzt den Testwert per input.value = … und liest danach echte DOM-Werte aus:
// value nach der Sanitization, valueAsNumber/valueAsDate, validity, input.type, input.list, FormData.
// Tippt man direkt in das Feld der Vorschau, misst sie den echten Zustand nach der Nutzereingabe.
// Eingegebene Werte verlassen den Browser nie: kein fetch, kein Speicher, kein Logging.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

const TYPES = [
  'text',
  'email',
  'url',
  'tel',
  'number',
  'range',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
  'color',
  'password',
  'search',
  'checkbox',
  'file',
  'hidden',
  'foobar',
] as const;
type InputType = (typeof TYPES)[number];

const TYPE_LABEL: Record<InputType, string> = {
  text: 'text',
  email: 'email',
  url: 'url',
  tel: 'tel',
  number: 'number',
  range: 'range',
  date: 'date',
  time: 'time',
  'datetime-local': 'datetime-local',
  month: 'month',
  week: 'week',
  color: 'color',
  password: 'password',
  search: 'search',
  checkbox: 'checkbox',
  file: 'file',
  hidden: 'hidden',
  foobar: 'foobar (unbekannter Typ)',
};

// Welche Attribute und IDL-Attribute laut WHATWG HTML für welchen Zustand gelten
const RANGE_TYPES = ['date', 'month', 'week', 'time', 'datetime-local', 'number', 'range'];
const DATE_TYPES = ['date', 'month', 'week', 'time'];
const PATTERN_TYPES = ['text', 'search', 'tel', 'url', 'email', 'password'];
const MULTIPLE_TYPES = ['email', 'file'];
const NO_LIST_TYPES = ['password', 'checkbox', 'file', 'hidden'];

const INPUTMODES = ['', 'none', 'text', 'decimal', 'numeric', 'tel', 'search', 'email', 'url'] as const;
const ENTERKEYHINTS = ['', 'enter', 'done', 'go', 'next', 'previous', 'search', 'send'] as const;

interface Preset {
  label: string;
  value: string;
  /** Vorlesbarer Name, falls das Label Sonderzeichen hat */
  aria?: string;
}

const COMMON_PRESETS: Preset[] = [
  { label: '1,5', value: '1,5' },
  { label: '1.5', value: '1.5' },
  { label: '1e3', value: '1e3' },
  { label: 'abc', value: 'abc' },
  { label: '2026-02-30', value: '2026-02-30' },
  { label: 'user@', value: 'user@' },
  { label: 'http//x', value: 'http//x' },
  { label: '(leer)', value: '', aria: 'leerer String' },
];

const TYPE_PRESETS: Partial<Record<InputType, Preset[]>> = {
  text: [{ label: 'a↵b', value: 'a\nb', aria: 'a, Zeilenumbruch, b' }, { label: '␣Leerzeichen␣', value: ' Leerzeichen ', aria: 'Leerzeichen am Rand' }],
  search: [{ label: 'a↵b', value: 'a\nb', aria: 'a, Zeilenumbruch, b' }],
  password: [{ label: '␣geheim␣', value: ' geheim ', aria: 'geheim mit Leerzeichen am Rand' }],
  tel: [{ label: 'kein Telefon', value: 'kein Telefon' }, { label: '+49 30 123456', value: '+49 30 123456' }],
  email: [{ label: '␣a@b.de␣', value: ' a@b.de ', aria: 'a@b.de mit Leerzeichen' }, { label: 'a@b', value: 'a@b' }, { label: 'a@b.de , c@d.de', value: ' a@b.de , c@d.de ' }],
  url: [{ label: '␣https://example.com␣', value: ' https://example.com ', aria: 'URL mit Leerzeichen' }, { label: '/pfad', value: '/pfad' }],
  number: [{ label: '.5', value: '.5' }, { label: '+5', value: '+5' }, { label: '␣5', value: ' 5', aria: 'Leerzeichen, 5' }, { label: '5', value: '5' }],
  range: [{ label: '150', value: '150' }, { label: '7.5', value: '7.5' }, { label: '-3', value: '-3' }],
  date: [{ label: '2026-02-28', value: '2026-02-28' }, { label: '2026-2-3', value: '2026-2-3' }, { label: '28.02.2026', value: '28.02.2026' }],
  time: [{ label: '14:30', value: '14:30' }, { label: '14:30:00', value: '14:30:00' }, { label: '9:30', value: '9:30' }],
  'datetime-local': [
    { label: '2026-02-28 14:30', value: '2026-02-28 14:30' },
    { label: '2026-02-28T14:30:00', value: '2026-02-28T14:30:00' },
  ],
  month: [{ label: '2026-02', value: '2026-02' }, { label: '2026-13', value: '2026-13' }],
  week: [{ label: '2026-W53', value: '2026-W53' }, { label: '2025-W53', value: '2025-W53' }, { label: '2026-W01', value: '2026-W01' }],
  color: [{ label: '#FF0000', value: '#FF0000' }, { label: '#f00', value: '#f00' }, { label: 'red', value: 'red' }],
  checkbox: [{ label: 'ja', value: 'ja' }],
  hidden: [{ label: '␣a↵b␣', value: ' a\nb ', aria: 'a, Zeilenumbruch, b, mit Leerzeichen' }],
};

const DATALIST: Record<string, string[]> = {
  email: ['anna@example.com', 'ben@example.com'],
  url: ['https://example.com/', 'https://developer.mozilla.org/'],
  tel: ['+49 30 123456'],
  number: ['10', '20', '50'],
  range: ['0', '25', '50', '75', '100'],
  date: ['2026-12-24', '2026-12-31'],
  month: ['2026-12'],
  week: ['2026-W52'],
  time: ['09:00', '12:30'],
  'datetime-local': ['2026-12-24T18:00'],
  color: ['#c21366', '#0e5c4b', '#ffffff'],
};

/** Regel der Value Sanitization (bzw. des value-Modus) laut Spezifikation, in einfachen Worten */
function ruleFor(type: string, multiple: boolean): ReactNode {
  switch (type) {
    case 'text':
    case 'search':
    case 'password':
      return <>Regel: Zeilenumbrüche werden entfernt. Alles andere bleibt, auch Leerzeichen am Rand.</>;
    case 'tel':
      return (
        <>
          Regel: Zeilenumbrüche werden entfernt. Ein Format prüft <C>type=&quot;tel&quot;</C> nicht, deshalb gibt es kein{' '}
          <C>typeMismatch</C>. Für ein Format brauchst du <C>pattern</C>.
        </>
      );
    case 'url':
      return (
        <>
          Regel: Zeilenumbrüche und Leerraum am Anfang und Ende werden entfernt. Ob es eine absolute URL ist, prüft erst die
          Validierung (<C>typeMismatch</C>).
        </>
      );
    case 'email':
      return multiple ? (
        <>
          Regel mit <C>multiple</C>: An Kommas trennen, jedes Stück trimmen, mit Komma ohne Leerzeichen wieder verbinden.
        </>
      ) : (
        <>
          Regel: Zeilenumbrüche und Leerraum am Anfang und Ende werden entfernt. Das Format prüft erst die Validierung (
          <C>typeMismatch</C>).
        </>
      );
    case 'number':
      return (
        <>
          Regel: Ist der Wert keine gültige Gleitkommazahl, wird er zu <C>&quot;&quot;</C>. Gültig sind z.B. <C>1.5</C>,{' '}
          <C>.5</C>, <C>-2</C> und <C>1e3</C>. Ungültig sind <C>1,5</C>, <C>+5</C>, <C>1.</C> und Leerzeichen.
        </>
      );
    case 'range':
      return (
        <>
          Regel: Ungültig oder leer → Standardwert (Mitte zwischen <C>min</C> und <C>max</C>, ohne Angaben 50, bei{' '}
          <C>max</C> kleiner <C>min</C> der Wert von <C>min</C>). Zu klein oder
          zu groß → <C>min</C> bzw. <C>max</C>. Nicht im <C>step</C>-Raster → nächster gültiger Wert, bei Gleichstand der
          größere. Ein <C>range</C> hat also immer einen Wert.
        </>
      );
    case 'date':
      return (
        <>
          Regel: Keine gültige Datumszeichenkette <C>YYYY-MM-DD</C> → <C>&quot;&quot;</C>. Der Tag muss im Monat existieren.
          Das Format ist fest, egal wie der Browser das Datum anzeigt.
        </>
      );
    case 'month':
      return (
        <>
          Regel: Keine gültige Monatszeichenkette <C>YYYY-MM</C> → <C>&quot;&quot;</C>.
        </>
      );
    case 'week':
      return (
        <>
          Regel: Keine gültige Wochenzeichenkette <C>YYYY-Www</C> → <C>&quot;&quot;</C>. Woche 53 gibt es nur in Jahren mit 53
          ISO-Wochen (2026 ja, 2025 nein).
        </>
      );
    case 'time':
      return (
        <>
          Regel: Keine gültige Zeit <C>HH:MM</C> (optional mit Sekunden) → <C>&quot;&quot;</C>. Die Stunde braucht zwei
          Ziffern.
        </>
      );
    case 'datetime-local':
      return (
        <>
          Regel: Gültige Werte werden normalisiert: <C>T</C> statt Leerzeichen, die kürzeste Zeitangabe (Sekunden fallen weg,
          wenn sie 0 sind). Ungültig → <C>&quot;&quot;</C>.
        </>
      );
    case 'color':
      return (
        <>
          Regel: Der Wert wird als Farbe geparst und ohne <C>alpha</C>-Attribut als <C>#rrggbb</C> in Kleinbuchstaben
          gespeichert. Lässt er sich nicht parsen: <C>#000000</C>. Welche Schreibweisen (<C>red</C>, <C>#f00</C>) ein Browser
          annimmt, ist noch nicht überall gleich.
        </>
      );
    case 'checkbox':
      return (
        <>
          Keine Sanitization. Bei <C>checkbox</C> ist <C>value</C> der Wert, der beim Absenden gesendet wird (Standard{' '}
          <C>&quot;on&quot;</C>), nicht der Zustand. Den Zustand liefert <C>checked</C>. <C>.value</C> schreibt hier das
          value-Attribut (Modus „default/on“).
        </>
      );
    case 'hidden':
      return (
        <>
          Keine Sanitization, auch Zeilenumbrüche bleiben. <C>.value</C> schreibt hier das value-Attribut (Modus „default“).
          Hidden-Felder sind von der Validierung ausgenommen.
        </>
      );
    case 'file':
      return (
        <>
          Modus „filename“: <C>.value</C> liefert <C>C:\fakepath\</C> plus den Namen der ersten gewählten Datei. Ein Skript
          darf <C>value</C> nur auf <C>&quot;&quot;</C> setzen. Dateien wählt nur der Nutzer.
        </>
      );
    default:
      return null;
  }
}

const FLAG_ORDER = [
  'valueMissing',
  'typeMismatch',
  'patternMismatch',
  'tooLong',
  'tooShort',
  'rangeUnderflow',
  'rangeOverflow',
  'stepMismatch',
  'badInput',
  'customError',
] as const;

function flagText(flag: string, type: string): ReactNode {
  switch (flag) {
    case 'typeMismatch':
      return type === 'email' ? (
        <>Der Wert ist keine gültige E-Mail-Adresse laut Spezifikation. Achtung: <C>a@b</C> gilt als gültig, einen Punkt in der Domain verlangt sie nicht.</>
      ) : (
        <>Der Wert ist keine gültige absolute URL. Bei <C>http//x</C> fehlt der Doppelpunkt nach dem Schema.</>
      );
    case 'stepMismatch':
      return type === 'number' ? (
        <>
          Der Wert passt nicht ins Schrittraster. Ohne <C>step</C> gilt bei <C>number</C> der Standard 1, also nur ganze
          Zahlen. <C>step=&quot;any&quot;</C> erlaubt jeden Wert.
        </>
      ) : (
        <>Der Wert passt nicht ins Raster aus <C>step</C> (Standard: 1 Tag, 1 Monat, 1 Woche bzw. 60 Sekunden).</>
      );
    case 'rangeUnderflow':
      return <>Der Wert ist kleiner als <C>min</C>. Er bleibt trotzdem stehen, nur <C>range</C> würde ihn klemmen.</>;
    case 'rangeOverflow':
      return <>Der Wert ist größer als <C>max</C>. Er bleibt trotzdem stehen, nur <C>range</C> würde ihn klemmen.</>;
    case 'patternMismatch':
      return <>Der Wert passt nicht vollständig auf <C>pattern</C>. Das Muster muss den ganzen Wert treffen.</>;
    case 'badInput':
      return (
        <>
          Im Feld steht etwas, das der Browser nicht in einen gültigen Wert umwandeln kann. <C>value</C> ist dann{' '}
          <C>&quot;&quot;</C>. Diesen Zustand gibt es nur nach echter Eingabe, nicht nach <C>input.value = …</C>.
        </>
      );
    default:
      return null;
  }
}

/** Werte so anzeigen, wie die Konsole sie zeigt */
function fmt(v: unknown): string {
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  return String(v);
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Attributwert für den HTML-Code maskieren */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const PREVIEW_CSS = `form{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
label{font-weight:600}
input{font:inherit;max-width:100%}
input:not([type=checkbox]):not([type=range]):not([type=color]):not([type=file]){padding:6px 8px;border:1px solid #8a7895;border-radius:6px;min-width:min(260px,100%)}
input[type=range]{width:min(260px,100%)}
input:invalid{border-color:#a8380b;outline:2px solid #a8380b;outline-offset:1px}
.cb{display:flex;gap:8px;align-items:center;font-weight:600}
p{margin:0;color:#5b4a63;font-size:14px}`;

interface Settings {
  type: InputType;
  min: string;
  max: string;
  step: string;
  pattern: string;
  multiple: boolean;
  list: boolean;
  inputmode: string;
  enterkeyhint: string;
}

function buildHtml(s: Settings): string {
  const attrs: string[] = ['id="t"', 'name="feld"', `type="${s.type}"`];
  if (s.min !== '') attrs.push(`min="${esc(s.min)}"`);
  if (s.max !== '') attrs.push(`max="${esc(s.max)}"`);
  if (s.step !== '') attrs.push(`step="${esc(s.step)}"`);
  if (s.pattern !== '') attrs.push(`pattern="${esc(s.pattern)}"`);
  if (s.multiple) attrs.push('multiple');
  if (s.list) attrs.push('list="vorschlaege"');
  if (s.inputmode) attrs.push(`inputmode="${s.inputmode}"`);
  if (s.enterkeyhint) attrs.push(`enterkeyhint="${s.enterkeyhint}"`);
  const input = `<input ${attrs.join(' ')}>`;
  let field: string;
  if (s.type === 'checkbox') field = `  <label class="cb">\n    ${input}\n    Testfeld\n  </label>`;
  else if (s.type === 'hidden') field = `  <p>Ein verstecktes Feld ist unsichtbar.</p>\n  ${input}`;
  else field = `  <label for="t">Testfeld</label>\n  ${input}`;
  const options = s.list ? (DATALIST[s.type] ?? ['Berlin', 'Hamburg', 'München']) : [];
  const datalist = s.list
    ? `\n  <datalist id="vorschlaege">\n${options.map((o) => `    <option value="${esc(o)}"></option>`).join('\n')}\n  </datalist>`
    : '';
  return `<form>\n${field}${datalist}\n</form>`;
}

interface Measurement {
  source: 'script' | 'user';
  applied: string;
  error: string | null;
  type: string;
  attrType: string | null;
  value: string;
  attrValue: string | null;
  vaN: number;
  vaD: string | null;
  flags: string[];
  valid: boolean;
  willValidate: boolean;
  message: string;
  inputMode: string;
  enterKeyHint: string;
  list: string | null;
  checked: boolean;
  formData: string[];
}

const DEFAULTS: Settings = {
  type: 'number',
  min: '',
  max: '',
  step: '',
  pattern: '',
  multiple: false,
  list: false,
  inputmode: '',
  enterkeyhint: '',
};
const DEFAULT_VALUE = '1,5';

/** Playground: Was macht der Typ mit dem Wert? */
export default function InputTypePlayground() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [testValue, setTestValue] = useState(DEFAULT_VALUE);
  const [m, setM] = useState<Measurement | null>(null);
  const docRef = useRef<Document | null>(null);
  const lastElRef = useRef<El>(null);
  const valueRef = useRef(testValue);
  valueRef.current = testValue;
  const sourceRef = useRef<{ source: 'script' | 'user'; applied: string; error: string | null }>({
    source: 'script',
    applied: DEFAULT_VALUE,
    error: null,
  });
  const hooked = useRef(new WeakSet<Document>());
  const ids = useId();

  const html = buildHtml(s);

  const measure = useCallback(() => {
    const doc = docRef.current;
    const el: El = doc?.getElementById('t');
    if (!doc || !el) return;
    const v = el.validity;
    let vaD: string | null = null;
    const d = el.valueAsDate as Date | null;
    if (d) vaD = Number.isNaN(d.getTime()) ? 'Invalid Date' : d.toISOString();
    const fd: string[] = [];
    if (el.form) {
      for (const [k, val] of new FormData(el.form).entries()) {
        fd.push(typeof val === 'string' ? `${k}=${JSON.stringify(val)}` : `${k}=File(${JSON.stringify((val as File).name)})`);
      }
    }
    const listEl = el.list as Element | null;
    setM({
      ...sourceRef.current,
      type: el.type,
      attrType: el.getAttribute('type'),
      value: el.value,
      attrValue: el.getAttribute('value'),
      vaN: el.valueAsNumber,
      vaD,
      flags: FLAG_ORDER.filter((f) => v[f]),
      valid: v.valid,
      willValidate: el.willValidate,
      message: el.validationMessage,
      inputMode: el.inputMode,
      enterKeyHint: el.enterKeyHint,
      list: listEl ? `<datalist id="${listEl.id}"> (${listEl.querySelectorAll('option').length} Optionen)` : null,
      checked: !!el.checked,
      formData: fd,
    });
  }, []);

  /** Testwert per Skript setzen, genau wie input.value = … */
  const apply = useCallback(() => {
    const el: El = docRef.current?.getElementById('t');
    if (!el) return;
    const value = valueRef.current;
    let error: string | null = null;
    try {
      el.value = value;
    } catch (e) {
      // DOMException aus dem iframe: instanceof greift über Realm-Grenzen nicht, deshalb nur der Name
      error = (e as { name?: string } | null)?.name ?? String(e);
    }
    sourceRef.current = { source: 'script', applied: value, error };
    measure();
  }, [measure]);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        // Echte Eingaben in der Vorschau messen. Die Listener hängt die Lern-Seite an, im iframe läuft kein Skript.
        const user = (e: Event) => {
          if ((e.target as El)?.id !== 't') return;
          sourceRef.current = { source: 'user', applied: '', error: null };
          measure();
        };
        doc.addEventListener('input', user);
        doc.addEventListener('change', user);
        // Die Sandbox ohne allow-forms bricht das Absenden ohnehin ab. Zur Sicherheit trotzdem verhindern.
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      const el = doc.getElementById('t');
      if (el && el !== lastElRef.current) {
        lastElRef.current = el;
        apply();
      } else {
        measure();
      }
    },
    [apply, measure],
  );

  // Neuer Testwert: sofort setzen und messen
  useEffect(() => {
    if (docRef.current?.getElementById('t')) apply();
  }, [testValue, apply]);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }));

  const reset = () => {
    setS(DEFAULTS);
    setTestValue(DEFAULT_VALUE);
    // Frisches Element, damit auch getippte Werte, checked und gewählte Dateien verschwinden
    const doc = docRef.current;
    if (doc) {
      doc.body.innerHTML = buildHtml(DEFAULTS);
      lastElRef.current = doc.getElementById('t');
      valueRef.current = DEFAULT_VALUE;
      apply();
    }
  };

  const presets = [...COMMON_PRESETS, ...(TYPE_PRESETS[s.type] ?? [])];

  // Effektiver Typ aus der Messung (foobar → text)
  const eff = m?.type ?? s.type;
  const computed: ComputedValue[] = [];
  const result: ReactNode[] = [];

  if (m) {
    computed.push({
      label: 'input.type',
      value: fmt(m.type),
      hint: m.attrType !== m.type ? `getAttribute('type') liefert ${fmt(m.attrType)}` : 'bekannter Typ',
    });
    computed.push({
      label: 'input.value',
      value: fmt(m.value),
      hint:
        m.source === 'user'
          ? 'nach deiner Eingabe in der Vorschau'
          : m.error
            ? 'Setzen ist fehlgeschlagen'
            : m.value === m.applied
              ? 'unverändert übernommen'
              : `bereinigt, gesetzt war ${fmt(m.applied)}`,
    });
    computed.push({
      label: "getAttribute('value')",
      value: fmt(m.attrValue),
      hint: ['checkbox', 'hidden'].includes(eff) ? '.value schreibt hier das Attribut' : 'Startwert, .value ändert es nicht',
    });
    computed.push({
      label: 'valueAsNumber',
      value: fmt(m.vaN),
      hint: RANGE_TYPES.includes(eff)
        ? eff === 'month'
          ? 'Monate seit Januar 1970'
          : eff === 'number' || eff === 'range'
            ? 'die Zahl'
            : 'Millisekunden (UTC)'
        : 'gilt für diesen Typ nicht, immer NaN',
    });
    computed.push({
      label: 'valueAsDate',
      value: m.vaD === null ? 'null' : m.vaD,
      hint: DATE_TYPES.includes(eff) ? 'Date in UTC (hier als toISOString)' : 'gilt für diesen Typ nicht, immer null',
    });
    computed.push({
      label: 'validity',
      value: m.flags.length ? m.flags.join(', ') : m.valid ? 'valid' : '–',
      hint: m.willValidate ? (m.valid ? 'keine Verletzung' : 'mindestens eine Verletzung') : 'willValidate: false, wird nicht geprüft',
    });
    computed.push({
      label: 'validationMessage',
      value: fmt(m.message),
      hint: 'Text des Browsers, Wortlaut und Sprache browserabhängig',
    });
    computed.push({ label: 'inputMode', value: fmt(m.inputMode), hint: 'nur reflektiert, ändert keinen Wert' });
    computed.push({ label: 'enterKeyHint', value: fmt(m.enterKeyHint), hint: 'nur reflektiert, ändert keinen Wert' });
    computed.push({
      label: 'input.list',
      value: m.list ?? 'null',
      hint: s.list ? (m.list ? 'Vorschläge verknüpft' : 'list gilt für diesen Typ nicht') : 'kein list-Attribut',
    });
    if (eff === 'checkbox') computed.push({ label: 'checked', value: String(m.checked), hint: 'der Zustand, klick die Checkbox an' });
    computed.push({
      label: 'new FormData(form)',
      value: m.formData.length ? m.formData.join(' & ') : '(nichts)',
      hint: 'was beim Absenden gesendet würde',
    });

    // Erklärung, abgeleitet aus den gemessenen Werten
    if (m.source === 'user') {
      result.push(
        <>
          Gemessen nach deiner <strong>Eingabe in der Vorschau</strong>. Der Browser hat den Text im Feld selbst umgewandelt.
          {m.flags.includes('badInput') ? (
            <>
              {' '}
              <C>value</C> ist <C>&quot;&quot;</C>, aber <C>badInput</C> ist <C>true</C>: Im Feld steht Text, den der Browser nicht
              umwandeln kann.
            </>
          ) : null}
        </>,
      );
    } else if (m.error) {
      result.push(
        <>
          <C>input.value = {fmt(m.applied)}</C> warf <C>{m.error}</C>. Bei <C>type=&quot;file&quot;</C> darf ein Skript den Wert
          nur auf <C>&quot;&quot;</C> setzen.
        </>,
      );
    } else if (m.value === m.applied) {
      result.push(
        <>
          <C>input.value = {fmt(m.applied)}</C>: Der Wert wurde <strong>unverändert</strong> übernommen.
        </>,
      );
    } else {
      result.push(
        <>
          <C>input.value = {fmt(m.applied)}</C>: Der Browser hat den Wert <strong>bereinigt</strong> zu <C>{fmt(m.value)}</C>.
        </>,
      );
    }
    if (m.attrType !== m.type) {
      result.push(
        <>
          <C>{fmt(m.attrType)}</C> ist kein bekannter Typ. Das Feld ist im Zustand <C>text</C>, <C>input.type</C> liefert{' '}
          <C>&quot;text&quot;</C>.
        </>,
      );
    }
    const rule = ruleFor(eff, s.multiple && eff === 'email');
    if (rule) result.push(rule);

    if (!m.willValidate) {
      result.push(<>Dieses Feld nimmt nicht an der Validierung teil (<C>willValidate</C> ist <C>false</C>).</>);
    } else if (m.valid) {
      result.push(
        <>
          <span className="it-flag-good">Gültig:</span> kein <C>validity</C>-Flag ist gesetzt.
          {m.value === '' && RANGE_TYPES.includes(eff) && m.source === 'script' && m.applied !== '' ? (
            <>
              {' '}
              Der ungültige Text ist einfach verschwunden. <C>badInput</C> bleibt <C>false</C>, weil per Skript nichts Ungültiges
              im Feld stehen bleibt.
            </>
          ) : null}
        </>,
      );
    } else {
      for (const f of m.flags) {
        const t = flagText(f, eff);
        result.push(
          <>
            <span className="it-flag-bad">{f}:</span> {t ?? 'gesetzt.'}
          </>,
        );
      }
    }

    // Attribute, die für den Typ nicht gelten
    const ignored: string[] = [];
    if (!RANGE_TYPES.includes(eff)) {
      if (s.min) ignored.push('min');
      if (s.max) ignored.push('max');
      if (s.step) ignored.push('step');
    }
    if (s.pattern && !PATTERN_TYPES.includes(eff)) ignored.push('pattern');
    if (s.multiple && !MULTIPLE_TYPES.includes(eff)) ignored.push('multiple');
    if (s.list && NO_LIST_TYPES.includes(eff)) ignored.push('list');
    if (ignored.length) {
      result.push(
        <>
          {ignored.map((a, i) => (
            <span key={a}>
              {i > 0 ? ', ' : ''}
              <C>{a}</C>
            </span>
          ))}{' '}
          {ignored.length === 1 ? 'gilt' : 'gelten'} laut Spezifikation nicht für <C>type=&quot;{eff}&quot;</C>. Der Browser
          lässt {ignored.length === 1 ? 'das Attribut' : 'die Attribute'} im DOM, wertet {ignored.length === 1 ? 'es' : 'sie'}{' '}
          aber nicht aus.
        </>,
      );
    }
    if (s.inputmode || s.enterkeyhint) {
      result.push(
        <>
          <C>inputmode</C> und <C>enterkeyhint</C> ändern weder <C>value</C> noch <C>validity</C>. Sie wirken nur auf virtuelle
          Tastaturen, und wie, entscheiden Browser und Betriebssystem. Hier siehst du nur die reflektierten Properties.
        </>,
      );
    }
  }

  const jsLine = m?.source === 'user' ? '// Wert aus deiner Eingabe in der Vorschau' : `input.value = ${fmt(testValue)};`;

  return (
    <div className="it-pg">
      <Playground
        title="Was macht der Typ?"
        previewLabel="Echtes input in der Vorschau"
        task={
          <p>
            Wähle einen Typ und einen Testwert. Die Lern-Seite setzt den Wert per <C>input.value = …</C> und liest danach aus,
            was der Browser daraus gemacht hat. Tipp auch direkt in das Feld der Vorschau: Nur so entsteht <C>badInput</C>.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Select
              label="type"
              value={s.type}
              options={TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))}
              onChange={(t) => set('type', t)}
            />
            <div className="pg-field">
              <label htmlFor={`${ids}-v`} className="pg-field-head">
                Testwert
              </label>
              <textarea
                id={`${ids}-v`}
                className="it-area"
                rows={2}
                spellCheck={false}
                autoComplete="off"
                aria-describedby={`${ids}-vh`}
                value={testValue}
                onChange={(e) => setTestValue(e.target.value)}
              />
              <p id={`${ids}-vh`} className="it-hint">
                Wird bei jeder Änderung per Skript gesetzt. Enter erzeugt einen Zeilenumbruch.
              </p>
            </div>
            <fieldset className="pg-field">
              <legend className="pg-field-head">Vorlagen</legend>
              <ul className="it-presets">
                {presets.map((p) => (
                  <li key={p.label}>
                    <button
                      type="button"
                      className="it-chip"
                      aria-pressed={testValue === p.value}
                      aria-label={p.aria}
                      onClick={() => setTestValue(p.value)}
                    >
                      {p.label}
                    </button>
                  </li>
                ))}
              </ul>
            </fieldset>
            <button type="button" className="it-btn" onClick={apply}>
              Erneut setzen: <code>{`input.value = ${fmt(testValue)}`}</code>
            </button>
            <fieldset className="pg-field">
              <legend className="pg-field-head">Attribute (leer = nicht gesetzt)</legend>
              <div className="it-attrs">
                {(['min', 'max', 'step', 'pattern'] as const).map((a) => (
                  <div className="pg-field" key={a}>
                    <label htmlFor={`${ids}-${a}`} className="pg-field-head">
                      {a}
                    </label>
                    <input
                      id={`${ids}-${a}`}
                      className="it-text"
                      type="text"
                      spellCheck={false}
                      autoComplete="off"
                      value={s[a]}
                      onChange={(e) => set(a, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
            <Toggle label="multiple" hint="gilt für email und file" checked={s.multiple} onChange={(v) => set('multiple', v)} />
            <Toggle label="list + datalist" hint="Vorschläge passend zum Typ" checked={s.list} onChange={(v) => set('list', v)} />
            <Select
              label="inputmode"
              value={s.inputmode}
              options={INPUTMODES.map((v) => ({ value: v, label: v || '(nicht gesetzt)' }))}
              onChange={(v) => set('inputmode', v)}
            />
            <Select
              label="enterkeyhint"
              value={s.enterkeyhint}
              options={ENTERKEYHINTS.map((v) => ({ value: v, label: v || '(nicht gesetzt)' }))}
              onChange={(v) => set('enterkeyhint', v)}
            />
          </>
        }
        preview={<LivePreview title={`Vorschau: input type ${s.type}`} html={html} css={PREVIEW_CSS} minHeight={110} onRender={onRender} />}
        aside={
          <div className="it-run">
            <p className="it-source">{m?.source === 'user' ? 'Quelle: deine Eingabe' : 'Quelle: Skript'}</p>
            <CodeView code={jsLine} lang="text" label="Zuletzt ausgeführt" />
          </div>
        }
        computed={computed}
        result={
          <div className="it-result" aria-live="polite">
            {result.length ? (
              <ul>
                {result.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            ) : (
              <p>Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
            )}
          </div>
        }
        code={[{ lang: 'html', code: html, label: 'HTML in der Vorschau' }]}
        note={
          <>
            Alle Werte misst die Lern-Seite live im echten Element. Per Skript gesetzte Werte durchlaufen die Sanitization,
            deshalb kann der Playground <code>badInput</code> nur zeigen, wenn du selbst in das Feld tippst (z.B. <code>1e</code>{' '}
            in ein <code>number</code>-Feld). Was beim Tippen erlaubt ist und wie Picker und Tastaturen aussehen, hängt vom
            Browser ab. Die Vorschau schickt nie etwas ab: Die Sandbox hat kein <code>allow-forms</code>, und der Wert verlässt
            deinen Browser nicht.
          </>
        }
      />
    </div>
  );
}
