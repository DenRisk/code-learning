'use client';

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/demos/combobox-listbox.css';

/*
 * Demos für accessibility/combobox-listbox.
 * 1. ComboboxLab: eine Stadt-Combobox schlecht (input + div-Liste, nur Maus, Fokus springt in die Liste)
 *    und gut (APG-Combobox nach ARIA 1.2 mit aria-autocomplete="list" und aria-activedescendant).
 *    Messwerte kommen aus dem echten DOM: document.activeElement und die Attribute am Eingabefeld.
 *    Die Screenreader-Zeilen sind eine vereinfachte Ausgabe, kein echter Screenreader.
 * 2. ElementFinder: drei Fragen, eine Empfehlung. Das empfohlene native Element steht echt in der Vorschau,
 *    Rolle (vereinfacht nach HTML-AAM) und FormData werden daraus gelesen.
 * Kein Fokus wird festgehalten: Tab und Shift + Tab führen immer aus den Demos hinaus.
 */

const CITIES = [
  'Aachen', 'Augsburg', 'Berlin', 'Bielefeld', 'Bochum', 'Bonn', 'Braunschweig', 'Bremen', 'Chemnitz', 'Darmstadt',
  'Dortmund', 'Dresden', 'Duisburg', 'Düsseldorf', 'Erfurt', 'Essen', 'Frankfurt am Main', 'Freiburg', 'Göttingen', 'Halle',
  'Hamburg', 'Hannover', 'Heidelberg', 'Karlsruhe', 'Kassel', 'Kiel', 'Köln', 'Leipzig', 'Lübeck', 'Magdeburg',
  'Mainz', 'Mannheim', 'München', 'Münster', 'Nürnberg', 'Oldenburg', 'Potsdam', 'Rostock', 'Stuttgart', 'Wiesbaden',
];

/** Feste ids je Stadt: Die id hängt an der Stadt, nicht an der Position in der gefilterten Liste. */
const optId = (city: string) => `cbx-opt-${CITIES.indexOf(city)}`;

function filterCities(text: string): string[] {
  const t = text.trim().toLowerCase();
  if (!t) return CITIES;
  return CITIES.filter((c) => c.toLowerCase().startsWith(t));
}

type Variant = 'bad' | 'good';
interface Line {
  id: number;
  text: string;
}

/* ================================================================ 1. Combobox-Labor */

export function ComboboxLab() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [run, setRun] = useState(0);
  const [computed, setComputed] = useState<ComputedValue[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const counter = useRef(0);

  const push = useCallback((text: string) => {
    setLines((l) => (l.length && l[l.length - 1].text === text ? l : [{ id: ++counter.current, text }]));
  }, []);

  // Messen: liest alles aus dem DOM der Vorschau
  useEffect(() => {
    setLines([]);
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    let lastStatus = '';
    const measure = () => {
      const input = root.querySelector('input');
      if (!input) return;
      const ae = document.activeElement;
      let focus = 'außerhalb der Demo';
      if (ae === input) focus = input.getAttribute('role') === 'combobox' ? 'input (combobox)' : 'input (ohne Rolle)';
      else if (ae && root.contains(ae)) focus = `${ae.tagName.toLowerCase()} „${(ae.textContent ?? '').trim()}“`;
      const ad = input.getAttribute('aria-activedescendant');
      const target = ad ? document.getElementById(ad) : null;
      setComputed([
        { label: 'activeElement', value: focus },
        { label: 'aria-expanded', value: input.getAttribute('aria-expanded') ?? 'nicht gesetzt' },
        {
          label: 'aria-activedescendant',
          value: ad ? (target ? `${ad} → ${target.textContent?.trim()}` : `${ad} → kein Element!`) : 'nicht gesetzt',
        },
        { label: 'value', value: input.value ? `„${input.value}“` : 'leer' },
      ]);
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    later();

    // Vereinfachte Ausgabe: beim Fokus, bei neuer aktiver Option und bei neuer Statusmeldung
    const onFocusIn = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'INPUT') {
        const input = el as HTMLInputElement;
        if (input.getAttribute('role') === 'combobox') {
          const exp = input.getAttribute('aria-expanded') === 'true' ? 'ausgeklappt' : 'eingeklappt';
          push(`Stadt, Kombinationsfeld, ${exp}${input.value ? `, ${input.value}` : ''}`);
        } else {
          push(`Eingabefeld${input.value ? `, ${input.value}` : ''} (kein Name)`);
        }
      } else if (root.contains(el)) {
        push(`${(el.textContent ?? '').trim()} (keine Rolle, keine Position)`);
      }
      later();
    };
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === 'attributes' && r.attributeName === 'aria-activedescendant') {
          const input = r.target as HTMLInputElement;
          const ad = input.getAttribute('aria-activedescendant');
          const opt = ad ? document.getElementById(ad) : null;
          if (opt && document.activeElement === input) {
            const all = Array.from(opt.parentElement?.querySelectorAll('[role="option"]') ?? []);
            push(`${opt.textContent?.trim()}, ${all.indexOf(opt) + 1} von ${all.length}`);
          }
        }
      }
      // Live-Region: Jede neue, nicht leere Meldung wird „angesagt“
      const status = root.querySelector('[role="status"]')?.textContent?.trim() ?? '';
      if (status !== lastStatus) {
        lastStatus = status;
        if (status) push(status);
      }
      later();
    });
    mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-activedescendant', 'aria-expanded', 'hidden'] });
    root.addEventListener('focusin', onFocusIn);
    root.addEventListener('focusout', later);
    root.addEventListener('input', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      root.removeEventListener('focusin', onFocusIn);
      root.removeEventListener('focusout', later);
      root.removeEventListener('input', later);
    };
  }, [variant, run, push]);

  const good = variant === 'good';

  return (
    <div className="cbx-mini">
      <Playground
        title="Combobox-Labor"
        task={
          <p>
            Tippe „b“, dann <kbd>↓</kbd> <kbd>↓</kbd> <kbd>Enter</kbd>, dann <kbd>Esc</kbd>.
          </p>
        }
        controls={
          <Segmented<Variant>
            label="Variante"
            value={variant}
            options={[
              { value: 'bad', label: 'Schlecht' },
              { value: 'good', label: 'Gut (APG)' },
            ]}
            onChange={setVariant}
          />
        }
        preview={
          <div ref={rootRef} className="cbx-preview">
            {good ? <GoodCombo key={`g${run}`} /> : <div data-a11y-demo="bad"><BadCombo key={`b${run}`} /></div>}
          </div>
        }
        computed={computed}
        result={
          <div>
            <p className="cbx-say-title">Zuletzt angesagt (vereinfachte Ausgabe)</p>
            {lines.length === 0 ? (
              <p className="cbx-say-empty">Noch nichts. Klick ins Feld.</p>
            ) : (
              <p key={lines[0].id} className="cbx-say">
                „{lines[0].text}“
              </p>
            )}
          </div>
        }
        onReset={() => {
          setRun((r) => r + 1);
          setVariant('bad');
        }}
      />
    </div>
  );
}

/** Schlecht: input ohne Label, Liste aus divs, nur Klick. ↓ setzt den Fokus auf das erste div. */
function BadCombo() {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const hits = filterCities(value);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && open) {
      e.preventDefault();
      // Typischer Fehler: der echte Fokus springt aus dem Feld in die Liste
      listRef.current?.querySelector<HTMLDivElement>('.cbx-bad-opt')?.focus();
    }
  };

  return (
    <div className="cbx-field">
      <p className="cbx-lbl" aria-hidden="true">
        Stadt
      </p>
      <input
        className="cbx-input"
        value={value}
        autoComplete="off"
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(e.target.value.trim() !== '' && filterCities(e.target.value).length > 0);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <div ref={listRef} className="cbx-list">
          {hits.map((c) => (
            <div
              key={c}
              className="cbx-opt cbx-bad-opt"
              tabIndex={-1}
              onClick={() => {
                setValue(c);
                setOpen(false);
              }}
            >
              {c}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Gut: Combobox nach APG (ARIA 1.2), Autovervollständigung als Liste mit manueller Auswahl. */
function GoodCombo() {
  const uid = useId();
  const labelId = `${uid}-label`;
  const listId = `${uid}-list`;
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hits = filterCities(value);
  const activeCity = active >= 0 ? hits[active] : undefined;

  useEffect(() => () => clearTimeout(timer.current), []);

  // Aktive Option im Bild halten, ohne die Seite zu scrollen
  useEffect(() => {
    if (!activeCity) return;
    const list = listRef.current;
    const opt = document.getElementById(optId(activeCity));
    if (!list || !opt) return;
    if (opt.offsetTop < list.scrollTop) list.scrollTop = opt.offsetTop;
    else if (opt.offsetTop + opt.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = opt.offsetTop + opt.offsetHeight - list.clientHeight;
  }, [activeCity]);

  const choose = (city: string) => {
    setValue(city);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = hits.length;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!n) return;
        if (e.altKey) {
          setOpen(true); // nur öffnen, Fokus und Auswahl bleiben
          return;
        }
        if (!open) {
          setOpen(true);
          setActive(0);
        } else setActive((a) => (a + 1) % n);
        return;
      case 'ArrowUp':
        e.preventDefault();
        if (!n) return;
        if (!open) {
          setOpen(true);
          setActive(n - 1);
        } else setActive((a) => (a <= 0 ? n - 1 : a - 1));
        return;
      case 'Enter':
        if (open && activeCity) {
          e.preventDefault();
          choose(activeCity);
        } else if (open) {
          e.preventDefault();
          setOpen(false);
        }
        return;
      case 'Escape':
        e.preventDefault();
        if (open) {
          setOpen(false);
          setActive(-1);
        } else {
          setValue(''); // Liste schon zu: Feld leeren
          setStatus('');
        }
        return;
      case 'ArrowLeft':
      case 'ArrowRight':
      case 'Home':
      case 'End':
        setActive(-1); // zurück ins Feld, der Cursor bewegt sich normal
        return;
    }
  };

  return (
    <div className="cbx-field">
      <label id={labelId} htmlFor={`${uid}-input`} className="cbx-lbl">
        Stadt
      </label>
      <input
        ref={inputRef}
        id={`${uid}-input`}
        className="cbx-input"
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeCity ? optId(activeCity) : undefined}
        value={value}
        onChange={(e) => {
          const v = e.target.value;
          const found = filterCities(v);
          setValue(v);
          setActive(-1);
          setOpen(v.trim() !== '' && found.length > 0);
          // Ansage erst, wenn eine halbe Sekunde keine Taste kam
          clearTimeout(timer.current);
          timer.current = setTimeout(() => {
            setStatus(v.trim() === '' ? '' : found.length === 0 ? 'Keine Vorschläge' : `${found.length} Vorschläge`);
          }, 500);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setOpen(false);
          setActive(-1);
        }}
      />
      <p role="status" className="cbx-status">
        {status}
      </p>
      <ul ref={listRef} id={listId} role="listbox" aria-labelledby={labelId} className="cbx-list" hidden={!open}>
        {hits.map((c, i) => (
          <li
            key={c}
            id={optId(c)}
            role="option"
            aria-selected={i === active}
            className={`cbx-opt ${i === active ? 'is-active' : ''}`}
            // mousedown verhindern: der Fokus bleibt im Eingabefeld
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              choose(c);
              inputRef.current?.focus();
            }}
          >
            {c}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ================================================================ 2. Welches Element? */

type Input = 'fest' | 'frei';
type ListMode = 'auf' | 'sichtbar' | 'filter';
type Count = 'eine' | 'mehrere';
type Outcome = 'select' | 'checkboxes' | 'select-size' | 'select-multiple' | 'datalist' | 'combobox' | 'chips';

function decide(input: Input, list: ListMode, count: Count): Outcome {
  if (count === 'mehrere') {
    if (list === 'filter' || input === 'frei') return 'chips';
    return list === 'sichtbar' ? 'select-multiple' : 'checkboxes';
  }
  if (input === 'frei') return list === 'filter' ? 'combobox' : 'datalist';
  if (list === 'filter') return 'combobox';
  return list === 'sichtbar' ? 'select-size' : 'select';
}

const OUTCOMES: Record<Outcome, { title: string; reason: string; code?: string }> = {
  select: {
    title: 'Natives <select>',
    reason: 'Bringt alles mit: Tastatur, Springen per Tippen, die Auswahl des Systems auf dem Handy, den Formularwert. Aussehen: base-select.',
  },
  checkboxes: {
    title: 'Checkbox-Gruppe',
    reason: 'Ein aufklappendes select multiple ist laut MDN in manchen Browsern schlecht bedienbar. Bei sehr vielen Optionen: Combobox mit Chips.',
  },
  'select-size': {
    title: '<select size="3">',
    reason: 'Mit size über 1 ist die Liste offen, die Rolle wird listbox. Eine eigene Listbox lohnt sich nur für Extras wie Umsortieren.',
  },
  'select-multiple': {
    title: '<select multiple>',
    reason: 'Nativ, aber mit der Maus braucht man Strg, Cmd oder Shift. MDN rät: Schreib dazu, dass mehrere Werte gehen.',
  },
  datalist: {
    title: '<input> + <datalist>',
    reason: 'Nur Vorschläge, jede Eingabe bleibt erlaubt. Laut MDN zoomen sie nicht mit und werden nicht überall angesagt.',
  },
  combobox: {
    title: 'Eigene Combobox (APG)',
    reason: 'Filtern beim Tippen kann kein natives Element. Bau die Combobox nach APG.',
    code: `<input role="combobox"
  aria-expanded="false"
  aria-controls="list">`,
  },
  chips: {
    title: 'Combobox mit Chips',
    reason: 'Kein natives Element, kein APG-Muster. Jeder Wert wird ein Chip mit Button zum Entfernen.',
    code: `<li>Berlin <button type="button"
  aria-label="Berlin entfernen">
  ×</button></li>`,
  },
};

/** Rolle wie in HTML-AAM, stark vereinfacht: nur für die Elemente dieser Demo */
function simpleRole(el: Element | null): string {
  if (!el) return '–';
  if (el instanceof HTMLSelectElement) return el.multiple || el.size > 1 ? 'listbox' : 'combobox';
  if (el instanceof HTMLInputElement) return el.list ? 'combobox' : 'textbox';
  if (el instanceof HTMLFieldSetElement) return 'group (mit checkbox)';
  return '–';
}

export function ElementFinder() {
  const [input, setInput] = useState<Input>('fest');
  const [list, setList] = useState<ListMode>('auf');
  const [count, setCount] = useState<Count>('eine');
  const [role, setRole] = useState('–');
  const [sent, setSent] = useState('–');
  const formRef = useRef<HTMLFormElement>(null);
  const uid = useId();
  const outcome = decide(input, list, count);
  const o = OUTCOMES[outcome];
  const native = outcome !== 'combobox' && outcome !== 'chips';

  const measure = useCallback(() => {
    const form = formRef.current;
    if (!form) {
      setRole('–');
      setSent('–');
      return;
    }
    setRole(simpleRole(form.querySelector('[data-probe]')));
    const entries = Array.from(new FormData(form).entries()).map(([k, v]) => `${k}=${String(v)}`);
    setSent(entries.length ? entries.join(', ') : 'nichts');
  }, []);

  useEffect(() => {
    measure();
  }, [outcome, measure]);

  return (
    <div className="cbx-mini">
      <Playground
        title="Welches Element passt?"
        task={<p>Drei Fragen, eine Empfehlung.</p>}
        controls={
          <>
            <Segmented<Input>
              label="Eingabe"
              value={input}
              options={[
                { value: 'fest', label: 'nur Liste' },
                { value: 'frei', label: 'auch eigene' },
              ]}
              onChange={setInput}
            />
            <Segmented<ListMode>
              label="Liste"
              value={list}
              options={[
                { value: 'auf', label: 'Dropdown' },
                { value: 'sichtbar', label: 'offen' },
                { value: 'filter', label: 'Filter' },
              ]}
              onChange={setList}
            />
            <Segmented<Count>
              label="Werte"
              value={count}
              options={[
                { value: 'eine', label: 'einer' },
                { value: 'mehrere', label: 'mehrere' },
              ]}
              onChange={setCount}
            />
          </>
        }
        preview={
          <div className="cbx-preview">
            <p className="cbx-rec">{o.title}</p>
            {native ? (
              <form ref={formRef} className="cbx-form" onSubmit={(e) => e.preventDefault()} onChange={measure} onInput={measure}>
                <NativeSample outcome={outcome} uid={uid} />
              </form>
            ) : (
              <>
                <pre className="cbx-pre">
                  <code>{o.code}</code>
                </pre>
                <p className="cbx-hint">
                  Kein natives Element. Zum Ausprobieren:{' '}
                  <Link href="/accessibility/combobox-listbox/#combobox-labor">Combobox-Labor</Link>.
                </p>
              </>
            )}
          </div>
        }
        computed={[
          { label: 'Rolle', value: native ? role : 'combobox (ARIA)', hint: native ? 'vereinfacht (HTML-AAM)' : undefined },
          { label: 'FormData', value: native ? sent : 'eigener Code', hint: native ? 'gemessen' : undefined },
        ]}
        result={<p>{o.reason}</p>}
        onReset={() => {
          setInput('fest');
          setList('auf');
          setCount('eine');
        }}
      />
    </div>
  );
}

function NativeSample({ outcome, uid }: { outcome: Outcome; uid: string }) {
  const id = `${uid}-probe`;
  switch (outcome) {
    case 'select':
      return (
        <>
          <label htmlFor={id}>Land</label>
          <select id={id} name="land" data-probe="" className="cbx-native">
            <option>Deutschland</option>
            <option>Österreich</option>
            <option>Schweiz</option>
          </select>
        </>
      );
    case 'select-size':
      return (
        <>
          <label htmlFor={id}>Farbe</label>
          <select id={id} name="farbe" size={3} data-probe="" className="cbx-native">
            <option>Rot</option>
            <option>Grün</option>
            <option>Blau</option>
          </select>
        </>
      );
    case 'select-multiple':
      return (
        <>
          <label htmlFor={id}>Obst (mehrere möglich)</label>
          <select id={id} name="obst" multiple size={3} data-probe="" className="cbx-native">
            <option>Apfel</option>
            <option>Kiwi</option>
            <option>Mango</option>
          </select>
        </>
      );
    case 'checkboxes':
      return (
        <fieldset data-probe="" className="cbx-fieldset">
          <legend>Extras</legend>
          <label>
            <input type="checkbox" name="extra" value="kaese" /> Käse
          </label>
          <label>
            <input type="checkbox" name="extra" value="oliven" /> Oliven
          </label>
        </fieldset>
      );
    case 'datalist':
      return (
        <>
          <label htmlFor={id}>Stadt</label>
          <input id={id} name="stadt" list={`${uid}-dl`} data-probe="" className="cbx-native" />
          <datalist id={`${uid}-dl`}>
            <option value="Berlin" />
            <option value="Bonn" />
            <option value="Bremen" />
          </datalist>
        </>
      );
    default:
      return null;
  }
}
