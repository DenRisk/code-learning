'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/validation.css';

// Constraint Validation live: Die Lern-Seite setzt Attribute, .value und setCustomValidity() auf einem
// echten <input> im Vorschau-iframe (sandbox ohne allow-scripts und ohne allow-forms) und liest danach
// ValidityState, validationMessage, willValidate, checkValidity() und Selektor-Treffer aus.
// Eingaben bleiben im Browser: kein fetch, kein Speichern, kein Logging.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

type FieldType = 'text' | 'email' | 'number' | 'url';
type PatternId = 'none' | 'plz' | 'code' | 'firma' | 'kaputt';

interface Settings {
  type: FieldType;
  required: boolean;
  minlength: '' | '3' | '5';
  maxlength: '' | '5' | '10';
  pattern: PatternId;
  min: '' | '0' | '10';
  max: '' | '20' | '100';
  step: '' | '0.5' | '5' | 'any';
  custom: boolean;
  novalidate: boolean;
  disabled: boolean;
  readonly: boolean;
}

const DEFAULTS: Settings = {
  type: 'text',
  required: true,
  minlength: '5',
  maxlength: '',
  pattern: 'none',
  min: '',
  max: '',
  step: '',
  custom: false,
  novalidate: false,
  disabled: false,
  readonly: false,
};

const PATTERNS: { id: PatternId; label: string; value: string }[] = [
  { id: 'none', label: 'kein pattern', value: '' },
  { id: 'plz', label: '[0-9]{5} (Postleitzahl)', value: '[0-9]{5}' },
  { id: 'code', label: '[A-Z]{2}[0-9]{3} (z.B. AB123)', value: '[A-Z]{2}[0-9]{3}' },
  { id: 'firma', label: '.+@firma\\.de', value: '.+@firma\\.de' },
  { id: 'kaputt', label: '[a-z0-9-]+ (Falle mit v-Flag)', value: '[a-z0-9-]+' },
];

const CUSTOM_MSG = 'Dieser Name ist schon vergeben.';
const DEFAULT_DRAFT = 'abc';

const FLAGS: { key: string; hint: string }[] = [
  { key: 'valueMissing', hint: 'required, aber leer' },
  { key: 'typeMismatch', hint: 'Syntax von email/url' },
  { key: 'patternMismatch', hint: 'passt nicht auf pattern' },
  { key: 'tooLong', hint: 'länger als maxlength' },
  { key: 'tooShort', hint: 'kürzer als minlength' },
  { key: 'rangeUnderflow', hint: 'kleiner als min' },
  { key: 'rangeOverflow', hint: 'größer als max' },
  { key: 'stepMismatch', hint: 'passt nicht ins step-Raster' },
  { key: 'badInput', hint: 'Eingabe nicht umwandelbar' },
  { key: 'customError', hint: 'setCustomValidity(…)' },
  { key: 'valid', hint: 'keines der Flags oben' },
];

const SELECTORS = [':invalid', ':user-invalid', ':valid', ':required', ':read-only', ':disabled'] as const;

const BASE_HTML = `<form id="f" action="/anmelden" method="post">
<label for="feld">Eingabe</label>
<input id="feld" name="feld" type="text">
<button id="senden">Senden</button>
</form>
<p class="leg">Hintergrund rosa = :invalid · roter Rahmen = :user-invalid · grüner Rahmen = :valid · gestrichelt = :read-only</p>`;

const PREVIEW_CSS = `form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
label{width:100%;font-weight:600}
input{flex:1 1 160px;min-width:0;font:inherit;padding:6px 10px;border:2px solid #8a7895;border-radius:8px;background:#fff}
input:valid{border-color:#2e7d5b}
input:invalid{background:#fff0f3}
input:user-invalid{border-color:#b3261e}
input:read-only{border-style:dashed;background:#f3f0f5}
button{font:inherit;padding:6px 14px}
.leg{margin:12px 0 0;font-size:13px;line-height:1.4;color:#5b4a63}`;

interface View {
  value: string;
  flags: Record<string, boolean>;
  willValidate: boolean;
  check: boolean;
  message: string;
  matches: { sel: string; ok: boolean | null }[];
  noValidate: boolean;
}

interface Last {
  code: string;
  body: ReactNode;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

const isNumber = (s: Settings) => s.type === 'number';

function patternOf(s: Settings): string {
  if (isNumber(s)) return '';
  return PATTERNS.find((p) => p.id === s.pattern)?.value ?? '';
}

/** Überträgt die Einstellungen auf das echte Feld im iframe */
function apply(doc: Document, s: Settings) {
  const form = doc.getElementById('f') as El;
  const input = doc.getElementById('feld') as El;
  if (!form || !input) return;
  const set = (name: string, v: string | null) => {
    if (v === null) input.removeAttribute(name);
    else if (input.getAttribute(name) !== v) input.setAttribute(name, v);
  };
  set('type', s.type);
  const text = !isNumber(s);
  set('required', s.required ? '' : null);
  set('minlength', text && s.minlength ? s.minlength : null);
  set('maxlength', text && s.maxlength ? s.maxlength : null);
  set('pattern', patternOf(s) || null);
  set('min', !text && s.min ? s.min : null);
  set('max', !text && s.max ? s.max : null);
  set('step', !text && s.step ? s.step : null);
  set('readonly', s.readonly ? '' : null);
  set('disabled', s.disabled ? '' : null);
  input.setCustomValidity(s.custom ? CUSTOM_MSG : '');
  form.noValidate = s.novalidate;
}

/** Das Markup in fester Attribut-Reihenfolge (entspricht den Attributen im iframe) */
function codeOf(s: Settings): string {
  const a: string[] = ['id="feld"', 'name="feld"', `type="${s.type}"`];
  const text = !isNumber(s);
  if (s.required) a.push('required');
  if (text && s.minlength) a.push(`minlength="${s.minlength}"`);
  if (text && s.maxlength) a.push(`maxlength="${s.maxlength}"`);
  const pat = patternOf(s);
  if (pat) a.push(`pattern="${pat}"`);
  if (!text && s.min) a.push(`min="${s.min}"`);
  if (!text && s.max) a.push(`max="${s.max}"`);
  if (!text && s.step) a.push(`step="${s.step}"`);
  if (s.readonly) a.push('readonly');
  if (s.disabled) a.push('disabled');
  const lines = [
    `<form action="/anmelden" method="post"${s.novalidate ? ' novalidate' : ''}>`,
    '  <label for="feld">Eingabe</label>',
    `  <input ${a.join(' ')}>`,
    '  <button>Senden</button>',
    '</form>',
  ];
  if (s.custom) lines.push(`<!-- per Skript: feld.setCustomValidity(${q(CUSTOM_MSG)}) -->`);
  return lines.join('\n');
}

function matchesSafe(el: El, sel: string): boolean | null {
  try {
    return el.matches(sel) as boolean;
  } catch {
    return null;
  }
}

function measureDoc(doc: Document): View | null {
  const input = doc.getElementById('feld') as El;
  const form = doc.getElementById('f') as El;
  if (!input || !form) return null;
  const flags: Record<string, boolean> = {};
  for (const f of FLAGS) flags[f.key] = Boolean(input.validity[f.key]);
  return {
    value: input.value as string,
    flags,
    willValidate: input.willValidate as boolean,
    // checkValidity() feuert bei false ein invalid-Event. Das zählen wir nur während einer Aktion.
    check: input.checkValidity() as boolean,
    message: input.validationMessage as string,
    matches: SELECTORS.map((sel) => ({ sel, ok: matchesSafe(input, sel) })),
    noValidate: form.noValidate as boolean,
  };
}

/** Was würde der Browser senden? Echte FormData aus dem iframe-Formular. */
function entriesOf(form: El, submitter: El): string {
  let fd: FormData;
  try {
    fd = new FormData(form, submitter);
  } catch {
    fd = new FormData(form);
  }
  const params = new URLSearchParams();
  fd.forEach((v, k) => params.append(k, typeof v === 'string' ? v : '[Datei]'));
  return params.toString();
}

/** Erklärt den aktuellen Zustand aus den gemessenen Werten */
function explainState(v: View, s: Settings, lastChange: 'script' | 'user' | null): ReactNode[] {
  const out: ReactNode[] = [];
  const f = v.flags;
  const len = v.value.length;
  const m = (sel: string) => v.matches.find((x) => x.sel === sel)?.ok;
  const raised = FLAGS.filter((x) => x.key !== 'valid' && f[x.key]).map((x) => x.key);

  if (!v.willValidate) {
    const why = s.disabled ? 'disabled' : 'readonly';
    out.push(
      <>
        <strong>Ausgeschlossen:</strong> Wegen <C>{why}</C> ist das Feld laut Spezifikation „barred from constraint
        validation“. Gemessen: <C>willValidate</C> ist <C>false</C>, <C>checkValidity()</C> liefert{' '}
        <C>{String(v.check)}</C>, <C>:invalid</C> {m(':invalid') ? 'trifft trotzdem' : 'trifft nicht'},{' '}
        <C>:valid</C> {m(':valid') ? 'trifft' : 'trifft auch nicht'}.
      </>,
    );
    if (raised.length > 0)
      out.push(
        <>
          Trotzdem steht {raised.map((r, i) => (
            <span key={r}>
              {i > 0 ? ', ' : ''}
              <C>{r}</C>
            </span>
          ))}{' '}
          auf <C>true</C> und <C>valid</C> auf <C>false</C>. Die Spezifikation erlaubt das ausdrücklich: Die Zustände
          existieren, beim Absenden zählen sie nur nicht.
        </>,
      );
    if (s.required && v.value === '')
      out.push(
        <>
          <C>valueMissing</C> bleibt <C>false</C>: Bei <C>input</C> greift <C>required</C> laut Spezifikation nur, wenn
          das Feld <strong>mutable</strong> (veränderbar) ist. <C>disabled</C> und <C>readonly</C> machen es unveränderbar.
        </>,
      );
  }
  if (f.valueMissing) out.push(<><C>valueMissing</C>: <C>required</C> ist gesetzt und der Wert ist leer.</>);
  if (f.typeMismatch)
    out.push(
      s.type === 'email' ? (
        <><C>typeMismatch</C>: Der Wert ist keine gültige E-Mail-Adresse im Sinne der Spezifikation.</>
      ) : (
        <><C>typeMismatch</C>: Der Wert ist keine gültige absolute URL. Ohne Schema (<C>https://</C>) klappt es nicht.</>
      ),
    );
  if (s.type !== 'number' && s.type !== 'text' && v.value === '' && s.required === false)
    out.push(<>Ein leeres, optionales Feld ist immer gültig: <C>typeMismatch</C> prüft nur nicht leere Werte.</>);
  const pat = patternOf(s);
  if (f.patternMismatch)
    out.push(
      <>
        <C>patternMismatch</C>: Der Browser prüft <C>{`^(?:${pat})$`}</C> mit dem <C>v</C>-Flag. Das Muster muss den{' '}
        <strong>ganzen</strong> Wert treffen, nicht nur einen Teil.
      </>,
    );
  if (s.pattern === 'kaputt' && !isNumber(s)) {
    const wouldFail = v.value !== '' && !/^[a-z0-9-]+$/.test(v.value);
    out.push(
      wouldFail && !f.patternMismatch ? (
        <>
          <strong>Muster ignoriert (gemessen):</strong> <C>{v.value}</C> passt nicht auf <C>[a-z0-9-]+</C>, trotzdem ist{' '}
          <C>patternMismatch</C> <C>false</C>. Mit dem <C>v</C>-Flag ist ein unescapter Bindestrich in einer
          Zeichenklasse ein Syntaxfehler. Ein ungültiges Muster prüft der Browser laut Spezifikation gar nicht. Richtig:{' '}
          <C>[a-z0-9\-]+</C>.
        </>
      ) : wouldFail && f.patternMismatch ? (
        <>
          Dein Browser kompiliert <C>pattern</C> offenbar noch ohne <C>v</C>-Flag: Dort ist <C>[a-z0-9-]+</C> gültig und
          prüft.
        </>
      ) : (
        <>
          <C>[a-z0-9-]+</C> ist mit dem <C>v</C>-Flag ein Syntaxfehler. Setz einen Wert mit Großbuchstaben, z.B.{' '}
          <C>ABC</C>, und schau, ob <C>patternMismatch</C> reagiert.
        </>
      ),
    );
  }
  const minL = !isNumber(s) && s.minlength ? Number(s.minlength) : 0;
  if (minL && len > 0 && len < minL)
    out.push(
      f.tooShort ? (
        <>
          <C>tooShort</C>: {len} Zeichen, <C>minlength</C> ist {minL}. Der Wert stammt aus einer Nutzereingabe, darum
          zählt er.
        </>
      ) : (
        <>
          <strong>
            <C>tooShort</C> bleibt <C>false</C>,
          </strong>{' '}
          obwohl {len} &lt; {minL}: Der Wert wurde {lastChange === 'user' ? 'zuletzt nicht durch Tippen' : 'per Skript'}{' '}
          gesetzt. Laut Spezifikation gilt <C>tooShort</C> nur, wenn das dirty value flag gesetzt ist{' '}
          <strong>und</strong> die letzte Änderung eine Nutzereingabe war. Tipp direkt ins Feld der Vorschau.
        </>
      ),
    );
  const maxL = !isNumber(s) && s.maxlength ? Number(s.maxlength) : 0;
  if (maxL && len > maxL)
    out.push(
      f.tooLong ? (
        <><C>tooLong</C>: {len} Zeichen, <C>maxlength</C> ist {maxL}.</>
      ) : (
        <>
          <C>tooLong</C> bleibt <C>false</C>, obwohl {len} &gt; {maxL}: Ein Skript darf längere Werte setzen. Als
          Nutzer kannst du nicht über {maxL} Zeichen hinaus tippen, der Browser blockt das (laut Spezifikation darf er
          das).
        </>
      ),
    );
  if (f.rangeUnderflow) out.push(<><C>rangeUnderflow</C>: Der Wert ist kleiner als <C>min=&quot;{s.min}&quot;</C>.</>);
  if (f.rangeOverflow) out.push(<><C>rangeOverflow</C>: Der Wert ist größer als <C>max=&quot;{s.max}&quot;</C>.</>);
  if (f.stepMismatch) {
    const stepNum = s.step ? Number(s.step) : 1;
    const base = s.min ? Number(s.min) : 0;
    out.push(
      <>
        <C>stepMismatch</C>: Erlaubt sind nur {base}, {base + stepNum}, {base + 2 * stepNum} … (Schrittweite{' '}
        {s.step ? stepNum : '1, der Standard bei number'}, Basis {s.min ? <>aus <C>min</C></> : '0'}).
      </>,
    );
  }
  if (isNumber(s) && s.step === 'any' && v.value !== '')
    out.push(<><C>step=&quot;any&quot;</C>: Es gibt kein Raster, jede Zahl ist erlaubt.</>);
  if (f.badInput)
    out.push(
      <>
        <C>badInput</C>: Du hast etwas getippt, das der Browser nicht in eine Zahl umwandeln kann. <C>.value</C> ist dann
        leer.
      </>,
    );
  if (f.customError)
    out.push(
      <>
        <C>customError</C>: <C>setCustomValidity()</C> hat eine Meldung gesetzt. Sie bleibt, egal was im Feld steht, bis
        du <C>setCustomValidity(&apos;&apos;)</C> aufrufst.
      </>,
    );
  if (v.willValidate && f.valid)
    out.push(
      <>
        <strong>Gültig:</strong> Kein Flag ist gesetzt, <C>checkValidity()</C> liefert <C>true</C>,{' '}
        <C>validationMessage</C> ist leer.
      </>,
    );
  if (m(':invalid') && m(':user-invalid') === false)
    out.push(
      <>
        <C>:invalid</C> trifft schon, <C>:user-invalid</C> noch nicht: Dafür braucht das Feld eine Nutzerinteraktion
        (tippen und das Feld verlassen) oder einen Absende-Versuch. Ein Skript zählt nicht.
      </>,
    );
  if (m(':user-invalid') === null)
    out.push(<>Dein Browser kennt <C>:user-invalid</C> nicht. <C>matches()</C> wirft dort einen Syntaxfehler.</>);
  if (v.noValidate)
    out.push(
      <>
        <C>novalidate</C> ändert nur das <strong>Absenden</strong>. Flags, <C>checkValidity()</C> und <C>:invalid</C>{' '}
        bleiben gleich.
      </>,
    );
  return out;
}

/** Playground: Constraint Validation API live an einem echten Feld */
export default function ValidationPlayground() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [draft, setDraft] = useState(DEFAULT_DRAFT);
  const [view, setView] = useState<View | null>(null);
  const [last, setLast] = useState<Last | null>(null);
  const [lastChange, setLastChange] = useState<'script' | 'user' | null>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  const docRef = useRef<Document | null>(null);
  const sRef = useRef(s);
  sRef.current = s;
  const counting = useRef<{ invalid: number; submit: number } | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const draftId = useId();
  const actionsId = useId();

  const measure = useCallback(() => {
    const d = docRef.current;
    if (!d) return null;
    const v = measureDoc(d);
    setView(v);
    return v;
  }, []);

  const upd = <K extends keyof Settings>(k: K) => (val: Settings[K]) => setS((p) => ({ ...p, [k]: val }));

  // Einstellungen aufs Feld übertragen, dann neu messen
  useEffect(() => {
    if (!doc) return;
    apply(doc, s);
    measure();
  }, [doc, s, measure]);

  /** Ein Absende-Versuch im iframe: Was ist passiert (gemessen), was würde ohne Sandbox passieren? */
  const explainSubmit = (d: Document, events: { invalid: number; submit: number }, uBefore: boolean | null): ReactNode => {
    const form = d.getElementById('f') as El;
    const input = d.getElementById('feld') as El;
    const button = d.getElementById('senden') as El;
    const uAfter = matchesSafe(input, ':user-invalid');
    const noValidate = form.noValidate as boolean;
    // Statische Prüfung des ganzen Formulars (feuert eigene invalid-Events, die zählen wir nicht mehr)
    const formValid = form.checkValidity() as boolean;
    const sent = entriesOf(form, button);
    const blocked = !noValidate && !formValid;
    return (
      <>
        <p>
          <strong>Gemessen:</strong> {events.submit} <C>submit</C>-Event(s), {events.invalid} <C>invalid</C>-Event(s).{' '}
          {uBefore !== null && (
            <>
              <C>:user-invalid</C> vorher <C>{String(uBefore)}</C>, nachher <C>{String(uAfter)}</C>.
            </>
          )}
        </p>
        {events.submit === 0 && events.invalid === 0 ? (
          <p>
            Der Absende-Algorithmus bricht im Sandbox-iframe ohne <C>allow-forms</C> ganz früh ab: Laut Spezifikation
            kommt der Sandbox-Check <strong>vor</strong> der interaktiven Validierung und vor dem <C>submit</C>-Event.
            Deshalb gibt es hier keine Fehlerblase und kein Event, und der Versuch setzt keine user validity.
          </p>
        ) : (
          <p>
            Dein Browser hat Events gefeuert. Die Lern-Seite hat das <C>submit</C>-Event mit <C>preventDefault()</C>{' '}
            gestoppt, gesendet wurde nichts.
          </p>
        )}
        <p>
          <strong>Ohne Sandbox (berechnet):</strong>{' '}
          {noValidate ? (
            <>
              <C>novalidate</C> ist gesetzt: keine interaktive Validierung. Der Browser feuert <C>submit</C> und sendet,
              auch wenn das Feld ungültig ist.
            </>
          ) : blocked ? (
            <>
              <C>form.checkValidity()</C> ist <C>false</C>. Die interaktive Validierung bricht ab, meldet den Fehler (
              {input.validationMessage ? <>Text: „{input.validationMessage}“</> : 'Text vom Browser'}) und darf
              dabei das Feld fokussieren. Es gibt <strong>kein</strong> <C>submit</C>-Event.{' '}
              {uAfter ? (
                <>
                  <C>:user-invalid</C> trifft schon, wegen deiner Eingabe.
                </>
              ) : (
                <>
                  <C>:user-invalid</C> würde jetzt greifen.
                </>
              )}
            </>
          ) : (
            <>
              Alles gültig (oder das Feld ist ausgeschlossen). Der Browser feuert <C>submit</C> und sendet per POST an{' '}
              <C>/anmelden</C>.
            </>
          )}
        </p>
        {!blocked && (
          <p>
            Body laut <C>new FormData(form, button)</C>: <C>{sent || '(leer)'}</C>
            {sent === '' && sRef.current.disabled ? (
              <>. Das Feld fehlt, weil <C>disabled</C>-Felder nicht übermittelt werden.</>
            ) : sRef.current.readonly ? (
              <>. <C>readonly</C>-Felder werden übermittelt.</>
            ) : (
              '.'
            )}
          </p>
        )}
      </>
    );
  };

  const onRender = useCallback(
    (d: Document) => {
      if (!hooked.current.has(d)) {
        hooked.current.add(d);
        // Listener hängt die Lern-Seite an, im iframe selbst läuft kein Skript
        d.addEventListener(
          'invalid',
          () => {
            if (counting.current) counting.current.invalid++;
          },
          true,
        );
        d.addEventListener('submit', (e) => {
          if (counting.current) counting.current.submit++;
          // Sicherheitsnetz: Selbst wenn ein Browser bis hierher käme, verlässt nichts das iframe
          e.preventDefault();
        });
        d.addEventListener('input', (e) => {
          if ((e.target as El)?.id !== 'feld') return;
          setLastChange('user');
          setLast(null);
          measure();
        });
        const later = () => window.setTimeout(measure, 0);
        d.addEventListener('change', later);
        d.addEventListener('focusout', later);
        d.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter' || (e.target as El)?.id !== 'feld') return;
          const input = d.getElementById('feld') as El;
          const uBefore = matchesSafe(input, ':user-invalid');
          const ev = { invalid: 0, submit: 0 };
          counting.current = ev;
          // Der Browser startet das implizite Absenden selbst. Danach zählen wir nach.
          window.setTimeout(() => {
            counting.current = null;
            setLast({ code: 'Enter im Feld (implizites Absenden)', body: explainSubmit(d, ev, uBefore) });
            measure();
          }, 0);
        });
      }
      if (docRef.current !== d) {
        docRef.current = d;
        setDoc(d);
      }
      measure();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [measure],
  );

  const getEls = () => {
    const d = docRef.current;
    if (!d) return null;
    return { d, form: d.getElementById('f') as El, input: d.getElementById('feld') as El, button: d.getElementById('senden') as El };
  };

  const setValue = () => {
    const els = getEls();
    if (!els) return;
    els.input.value = draft;
    setLastChange('script');
    const now = els.input.value as string;
    setLast({
      code: `feld.value = ${q(draft)}`,
      body:
        now !== draft ? (
          <p>
            Gemessen: <C>.value</C> ist jetzt <C>{JSON.stringify(now)}</C>. Bei <C>type=&quot;number&quot;</C> ersetzt die{' '}
            <strong>value sanitization</strong> alles, was keine gültige Gleitkommazahl ist, durch den leeren String. Darum
            kann ein Skript kein <C>badInput</C> erzeugen.
          </p>
        ) : isNumber(sRef.current) ? (
          <p>
            Der Setter setzt den Wert und das dirty value flag. Die value sanitization lässt gültige Zahlen und den leeren
            String unverändert. Alle Flags reagieren auf den neuen Wert.
          </p>
        ) : (
          <p>
            Der Setter setzt den Wert und das dirty value flag. Die letzte Änderung gilt aber als <strong>Skript</strong>,
            nicht als Nutzereingabe. Für <C>tooShort</C> und <C>tooLong</C> macht das einen Unterschied, für alle anderen
            Flags nicht.
          </p>
        ),
    });
    measure();
  };

  const report = () => {
    const els = getEls();
    if (!els) return;
    const ev = { invalid: 0, submit: 0 };
    counting.current = ev;
    const r = els.input.reportValidity() as boolean;
    counting.current = null;
    const focused = els.d.activeElement === els.input;
    setLast({
      code: 'feld.reportValidity()',
      body: r ? (
        <p>
          Rückgabe <C>true</C>, {ev.invalid} <C>invalid</C>-Event(s).{' '}
          {els.input.willValidate
            ? 'Das Feld erfüllt alle Bedingungen. Der Browser zeigt nichts an.'
            : 'Das Feld ist von der Validierung ausgeschlossen. Dann liefert reportValidity() immer true.'}
        </p>
      ) : (
        <>
          <p>
            Rückgabe <C>false</C>, {ev.invalid} <C>invalid</C>-Event(s), Fokus im Feld: <C>{String(focused)}</C>{' '}
            (gemessen). Laut Spezifikation feuert <C>reportValidity()</C> erst <C>invalid</C>. Wird das Event nicht
            abgebrochen, meldet der Browser das Problem und darf das Feld fokussieren.
          </p>
          <p>
            <C>reportValidity()</C> gehört nicht zum Absende-Algorithmus und hat keinen Sandbox-Check. In unserem Test (Chromium-Browser,
            Dezember 2026) erschien die Fehlerblase auch im Sandbox-iframe, mit dem Text aus <C>validationMessage</C>.
            Aussehen und Anzeigedauer sind nicht standardisiert.
          </p>
        </>
      ),
    });
    measure();
  };

  const clickSubmit = () => {
    const els = getEls();
    if (!els) return;
    const uBefore = matchesSafe(els.input, ':user-invalid');
    const ev = { invalid: 0, submit: 0 };
    counting.current = ev;
    els.button.click();
    counting.current = null;
    setLast({ code: 'senden.click()', body: explainSubmit(els.d, ev, uBefore) });
    measure();
  };

  const resetForm = () => {
    const els = getEls();
    if (!els) return;
    els.form.reset();
    setLastChange(null);
    setLast({
      code: 'form.reset()',
      body: (
        <p>
          Reset setzt laut Spezifikation den Wert auf das <C>value</C>-Attribut (hier keins, also leer) und dirty value
          flag und user validity auf <C>false</C>. <C>:user-invalid</C> trifft danach nicht mehr.{' '}
          {els.input.validity.customError ? (
            <>
              Gemessen: <C>customError</C> ist weiter <C>true</C>. Reset löscht die Meldung aus{' '}
              <C>setCustomValidity()</C> nicht.
            </>
          ) : null}
        </p>
      ),
    });
    measure();
  };

  const reset = () => {
    setS(DEFAULTS);
    setDraft(DEFAULT_DRAFT);
    setLast(null);
    setLastChange(null);
    const d = docRef.current;
    if (d) {
      // Frisches Element: dirty value flag, user validity und Custom-Meldung sind wieder leer
      d.body.innerHTML = BASE_HTML;
      apply(d, DEFAULTS);
      measure();
    }
  };

  const v = view;
  const text = !isNumber(s);
  const state = v ? explainState(v, s, lastChange) : [];

  return (
    <div className="cv">
      <Playground
        title="Constraint Validation live"
        previewLabel="Echtes Formular in der Vorschau"
        task={
          <p>
            Stell Regeln ein und setz einen Wert per Skript. Tipp danach direkt ins Feld der Vorschau und verlass es mit Tab.
            Vergleiche <C>tooShort</C> und <C>:user-invalid</C> vorher und nachher. Probier dann <C>disabled</C> und{' '}
            <C>readonly</C>.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Segmented
              label="type"
              value={s.type}
              options={[
                { value: 'text', label: 'text' },
                { value: 'email', label: 'email' },
                { value: 'number', label: 'number' },
                { value: 'url', label: 'url' },
              ]}
              onChange={upd('type')}
            />
            <Toggle label="required" checked={s.required} onChange={upd('required')} />
            {text ? (
              <>
                <Select
                  label="minlength"
                  value={s.minlength}
                  options={[
                    { value: '', label: 'keins' },
                    { value: '3', label: '3' },
                    { value: '5', label: '5' },
                  ]}
                  onChange={upd('minlength')}
                />
                <Select
                  label="maxlength"
                  value={s.maxlength}
                  options={[
                    { value: '', label: 'keins' },
                    { value: '5', label: '5' },
                    { value: '10', label: '10' },
                  ]}
                  onChange={upd('maxlength')}
                />
                <Select
                  label="pattern"
                  value={s.pattern}
                  options={PATTERNS.map((p) => ({ value: p.id, label: p.label }))}
                  onChange={upd('pattern')}
                />
              </>
            ) : (
              <>
                <Select
                  label="min"
                  value={s.min}
                  options={[
                    { value: '', label: 'keins' },
                    { value: '0', label: '0' },
                    { value: '10', label: '10' },
                  ]}
                  onChange={upd('min')}
                />
                <Select
                  label="max"
                  value={s.max}
                  options={[
                    { value: '', label: 'keins' },
                    { value: '20', label: '20' },
                    { value: '100', label: '100' },
                  ]}
                  onChange={upd('max')}
                />
                <Select
                  label="step"
                  value={s.step}
                  options={[
                    { value: '', label: 'keins (Standard 1)' },
                    { value: '0.5', label: '0.5' },
                    { value: '5', label: '5' },
                    { value: 'any', label: 'any' },
                  ]}
                  onChange={upd('step')}
                />
              </>
            )}
            <Toggle
              label="Eigener Fehler"
              hint={`setCustomValidity('${CUSTOM_MSG}')`}
              checked={s.custom}
              onChange={upd('custom')}
            />
            <Toggle label="novalidate am form" checked={s.novalidate} onChange={upd('novalidate')} />
            <Toggle label="disabled" checked={s.disabled} onChange={upd('disabled')} />
            <Toggle label="readonly" checked={s.readonly} onChange={upd('readonly')} />

            <div className="pg-field">
              <label htmlFor={draftId} className="pg-field-head">
                <span>
                  Wert für <code>.value</code>
                </span>
              </label>
              <input
                id={draftId}
                className="pg-select cv-draft"
                type="text"
                value={draft}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => setDraft(e.target.value)}
              />
            </div>
            <fieldset className="pg-field cv-actions" aria-describedby={`${actionsId}-hint`}>
              <legend className="pg-field-head">Aktion ausführen</legend>
              <p id={`${actionsId}-hint`} className="cv-hint">
                Jeder Button führt genau diesen Code von der Lern-Seite aus aus.
              </p>
              <button type="button" className="cv-act" onClick={setValue}>
                <code>feld.value = {q(draft)}</code>
              </button>
              <button type="button" className="cv-act" onClick={report}>
                <code>feld.reportValidity()</code>
              </button>
              <button type="button" className="cv-act" onClick={clickSubmit}>
                <code>senden.click()</code>
              </button>
              <button type="button" className="cv-act" onClick={resetForm}>
                <code>form.reset()</code>
              </button>
            </fieldset>
          </>
        }
        preview={<LivePreview title="Vorschau: Formular mit einem Feld" html={BASE_HTML} css={PREVIEW_CSS} minHeight={120} onRender={onRender} />}
        aside={
          <div className="cv-measure">
            <h4 className="pg-sub">feld.validity (live gemessen)</h4>
            {v ? (
              <>
                <ul className="cv-flags">
                  {FLAGS.map((f) => (
                    <li key={f.key} className={`cv-flag${v.flags[f.key] ? ' is-on' : ''}${f.key === 'valid' ? ' is-valid' : ''}`}>
                      <code className="cv-k">{f.key}</code>
                      <code className="cv-v">{String(v.flags[f.key])}</code>
                      <span className="cv-h">{f.hint}</span>
                    </li>
                  ))}
                </ul>
                <h4 className="pg-sub">feld.matches(…)</h4>
                <ul className="cv-sels">
                  {v.matches.map((m) => (
                    <li key={m.sel} className={`cv-sel${m.ok ? ' is-on' : ''}`}>
                      <code>{m.sel}</code>
                      <span>{m.ok === null ? 'unbekannt' : m.ok ? 'trifft' : 'trifft nicht'}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="cv-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
            )}
          </div>
        }
        computed={
          v
            ? [
                { label: 'feld.value', value: JSON.stringify(v.value), hint: `${v.value.length} Zeichen` },
                {
                  label: 'feld.willValidate',
                  value: String(v.willValidate),
                  hint: v.willValidate ? 'wird beim Absenden geprüft' : 'barred from constraint validation',
                },
                { label: 'feld.checkValidity()', value: String(v.check), hint: 'feuert bei false ein invalid-Event' },
                {
                  label: 'feld.validationMessage',
                  value: v.message ? `"${v.message}"` : '""',
                  hint: 'Text und Sprache legt der Browser fest',
                },
                {
                  label: 'Letzte Wertänderung',
                  value: lastChange === 'user' ? 'Nutzer' : lastChange === 'script' ? 'Skript' : '–',
                  hint: 'abgeleitet aus deinen Aktionen, nicht messbar',
                },
              ]
            : []
        }
        result={
          <div className="cv-result">
            <div aria-live="polite">
              {last && (
                <div className="cv-last">
                  <p>
                    <strong>Letzte Aktion:</strong> <C>{last.code}</C>
                  </p>
                  {last.body}
                </div>
              )}
            </div>
            {state.length > 0 && (
              <ul className="cv-state">
                {state.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        }
        code={[{ lang: 'html', code: codeOf(s), label: 'Aktuelles HTML (gleiche Attribute wie im iframe)' }]}
        note={
          <>
            Alle Werte liest die Lern-Seite live aus dem iframe. Die Vorschau ist ein Sandbox-iframe ohne{' '}
            <code>allow-forms</code>: Ein echtes Absenden findet nie statt, und nichts verlässt deinen Browser. Was beim
            Absenden ohne Sandbox passieren würde, berechnet die Seite mit <code>form.checkValidity()</code> und{' '}
            <code>new FormData(form, button)</code>. Ob die letzte Änderung vom Skript oder von dir kam, kann JavaScript
            nicht lesen. Das leiten wir aus deinen Aktionen ab.
          </>
        }
      />
    </div>
  );
}
