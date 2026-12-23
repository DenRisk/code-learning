'use client';

import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { KeyButtons } from '@/components/playground/MiniGoodBad';
import '../../../../styles/demos/slider-datum.css';

/*
 * Demos für accessibility/slider-datum.
 * Messwerte kommen aus dem echten DOM (tabIndex, Attribute, value, validity, position, :indeterminate).
 * Rolle und Ansage sind eine eigene, vereinfachte Berechnung und so beschriftet.
 * Kein Fokus wird festgehalten. Tastatur-Handler hängen nur an der Demo, nie an document.
 */

/* ================================================================ 1. Slider-Labor */

type SliderVariant = 'native' | 'bad' | 'apg';
const MIN = 1;
const MAX = 5;
const stars = (v: number) => `${v} von 5 Sternen`;
const clamp = (v: number) => Math.min(MAX, Math.max(MIN, v));

/** Wert aus der Zeigerposition auf der Spur */
function valueFromPointer(track: HTMLElement, clientX: number): number {
  const r = track.getBoundingClientRect();
  const ratio = r.width > 0 ? (clientX - r.left) / r.width : 0;
  return clamp(Math.round(MIN + ratio * (MAX - MIN)));
}

function StarRow({ value }: { value: number }) {
  return (
    <span className="sld-stars" aria-hidden="true">
      {'★'.repeat(value)}
      <span className="sld-stars-off">{'★'.repeat(MAX - value)}</span>
    </span>
  );
}

function NativeRating({ value, setValue, valuetext, uid }: { value: number; setValue: (v: number) => void; valuetext: boolean; uid: string }) {
  return (
    <div className="sld-field">
      <div className="sld-head">
        <label htmlFor={`${uid}-in`}>Bewertung</label>
        <StarRow value={value} />
      </div>
      <input
        id={`${uid}-in`}
        data-sld-control
        className="sld-range"
        type="range"
        min={MIN}
        max={MAX}
        step={1}
        list={`${uid}-ticks`}
        value={value}
        aria-valuetext={valuetext ? stars(value) : undefined}
        onChange={(e) => setValue(Number(e.target.value))}
      />
      <datalist id={`${uid}-ticks`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
    </div>
  );
}

/** Absichtlich schlecht: nur mit der Maus ziehbar, keine Rolle, kein Tab-Stopp, kein Name */
function BadRating({ value, setValue }: { value: number; setValue: (v: number) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current && trackRef.current) setValue(valueFromPointer(trackRef.current, e.clientX));
  };
  const stop = () => {
    dragging.current = false;
  };
  const pct = ((value - MIN) / (MAX - MIN)) * 100;
  return (
    <div className="sld-field" data-a11y-demo="bad">
      <div className="sld-head">
        <span>Bewertung</span>
        <StarRow value={value} />
      </div>
      <div ref={trackRef} className="sld-track" data-sld-control>
        <div className="sld-fill" style={{ width: `${pct}%` }} />
        <div
          className="sld-thumb sld-thumb--bad"
          style={{ left: `${pct}%` }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={stop}
          onPointerCancel={stop}
        />
      </div>
    </div>
  );
}

/** Nach APG: role="slider" am Griff, Werte als ARIA, Pfeiltasten, Pos1/Ende, Klick auf die Spur, Buttons */
function ApgRating({ value, setValue, valuetext, uid }: { value: number; setValue: (v: number) => void; valuetext: boolean; uid: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next: number;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = value + 1;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = value - 1;
    else if (e.key === 'Home') next = MIN;
    else if (e.key === 'End') next = MAX;
    else return; // Bild auf/ab: laut APG optional, bei fünf Stufen weggelassen
    e.preventDefault();
    setValue(clamp(next));
  };
  // Ein Klick auf die Spur setzt den Wert: Alternative zum Ziehen (2.5.7)
  const onTrackDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!trackRef.current) return;
    setValue(valueFromPointer(trackRef.current, e.clientX));
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    thumbRef.current?.focus();
    e.preventDefault();
  };
  const onTrackMove = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging.current && trackRef.current) setValue(valueFromPointer(trackRef.current, e.clientX));
  };
  const stop = () => {
    dragging.current = false;
  };
  const pct = ((value - MIN) / (MAX - MIN)) * 100;
  return (
    <div className="sld-field">
      <div className="sld-head">
        <span id={`${uid}-lbl`}>Bewertung</span>
        <StarRow value={value} />
      </div>
      <div className="sld-row">
        <button type="button" className="sld-step" aria-label="Bewertung verringern" disabled={value <= MIN} onClick={() => setValue(clamp(value - 1))}>
          −
        </button>
        <div
          ref={trackRef}
          className="sld-track sld-track--click"
          onPointerDown={onTrackDown}
          onPointerMove={onTrackMove}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <div className="sld-fill" style={{ width: `${pct}%` }} />
          <div
            ref={thumbRef}
            data-sld-control
            className="sld-thumb"
            style={{ left: `${pct}%` }}
            role="slider"
            tabIndex={0}
            aria-labelledby={`${uid}-lbl`}
            aria-valuemin={MIN}
            aria-valuemax={MAX}
            aria-valuenow={value}
            aria-valuetext={valuetext ? stars(value) : undefined}
            onKeyDown={onKeyDown}
          />
        </div>
        <button type="button" className="sld-step" aria-label="Bewertung erhöhen" disabled={value >= MAX} onClick={() => setValue(clamp(value + 1))}>
          +
        </button>
      </div>
    </div>
  );
}

interface SliderMeasure {
  stop: string;
  role: string;
  now: string;
  text: string;
}

function measureSlider(root: HTMLElement | null): SliderMeasure {
  const el = root?.querySelector<HTMLElement>('[data-sld-control]');
  if (!el) return { stop: '–', role: '–', now: '–', text: '–' };
  const isInput = el instanceof HTMLInputElement;
  return {
    stop: el.tabIndex >= 0 ? 'ja' : 'nein',
    role: isInput ? 'slider (implizit)' : (el.getAttribute('role') ?? 'keine (generic)'),
    now: isInput ? el.value : (el.getAttribute('aria-valuenow') ?? 'fehlt'),
    text: el.getAttribute('aria-valuetext') ?? 'fehlt',
  };
}

/** Vereinfachte Ansage: Name, Rolle, Wert (aria-valuetext hat Vorrang) */
function sayFor(el: HTMLElement): string {
  const isInput = el instanceof HTMLInputElement;
  const role = isInput ? 'slider' : el.getAttribute('role');
  if (role !== 'slider') return '';
  const name = isInput ? (el.labels?.[0]?.textContent ?? '') : (document.getElementById(el.getAttribute('aria-labelledby') ?? '')?.textContent ?? '');
  const value = el.getAttribute('aria-valuetext') ?? (isInput ? el.value : el.getAttribute('aria-valuenow'));
  return `${name || 'unbeschriftet'}, Schieberegler, ${value}`;
}

const SLIDER_KEYS = [
  { key: 'ArrowLeft', label: '←', name: 'Pfeil links' },
  { key: 'ArrowRight', label: '→', name: 'Pfeil rechts' },
  { key: 'Home', label: 'Pos1', name: undefined },
  { key: 'End', label: 'Ende', name: undefined },
] as const;

/**
 * Schickt eine Taste an das Element. Ein künstlicher Tastendruck bewegt einen nativen Regler nicht,
 * das macht der Browser nur bei echten Tasten. Darum setzt die Demo dort den Wert selbst.
 */
function pressSliderKey(el: HTMLElement, key: (typeof SLIDER_KEYS)[number]['key']) {
  const go = el.dispatchEvent(new window.KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }));
  if (go && el instanceof HTMLInputElement && el.type === 'range') {
    const v = Number(el.value);
    if (key === 'ArrowLeft') el.stepDown();
    else if (key === 'ArrowRight') el.stepUp();
    else if (key === 'Home' && v > MIN) el.stepDown(v - MIN);
    else if (key === 'End' && v < MAX) el.stepUp(MAX - v);
    if (Number(el.value) !== v) el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  el.dispatchEvent(new window.KeyboardEvent('keyup', { key, code: key, bubbles: true, cancelable: true }));
}

export function SliderLab() {
  const uid = useId().replace(/:/g, '');
  const [variant, setVariant] = useState<SliderVariant>('bad');
  const [valuetext, setValuetext] = useState(true);
  const [value, setValue] = useState(3);
  const [lastKey, setLastKey] = useState<string>('–');
  const [m, setM] = useState<SliderMeasure>({ stop: '–', role: '–', now: '–', text: '–' });
  const [said, setSaid] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  // Messen nach jedem Rendern, das Wert oder Variante ändert
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setM(measureSlider(rootRef.current));
      const el = rootRef.current?.querySelector<HTMLElement>('[data-sld-control]');
      if (el && document.activeElement === el) setSaid(sayFor(el));
    });
    return () => cancelAnimationFrame(frame);
  }, [value, variant, valuetext]);

  const readValue = () => {
    const el = rootRef.current?.querySelector<HTMLElement>('[data-sld-control]');
    if (!el) return null;
    return el instanceof HTMLInputElement ? el.value : el.getAttribute('aria-valuenow');
  };

  const onKeyDownCapture = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab' || e.key === 'Shift') return;
    const before = readValue();
    const key = e.key === ' ' ? 'Leertaste' : e.key;
    requestAnimationFrame(() => {
      const after = readValue();
      setLastKey(`${key}: ${before === after ? 'Wert gleich' : `${before} → ${after}`}`);
    });
  };

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.matches('[data-sld-control]')) setSaid(sayFor(t));
    else if (t instanceof HTMLButtonElement) setSaid(`${t.getAttribute('aria-label') ?? t.textContent}, Schalter${t.disabled ? ', nicht verfügbar' : ''}`);
  };

  const pressKey = (k: (typeof SLIDER_KEYS)[number]) => {
    const el = document.activeElement;
    if (el instanceof HTMLElement && rootRef.current?.contains(el)) pressSliderKey(el, k.key);
    else setLastKey(`${k.key}: kein Fokus`);
  };

  const dragAlt =
    variant === 'native'
      ? 'ja, Klick auf die Spur'
      : variant === 'apg'
        ? 'ja, Klick auf die Spur und − / +'
        : 'nein, nur Ziehen am Griff';

  const computed: ComputedValue[] = [
    { label: 'Rolle · Tab', value: `${m.role} · ${m.stop}` },
    { label: 'Wert · valuetext', value: `${m.now} · ${m.text}` },
    { label: 'Letzte Taste', value: lastKey },
  ];

  return (
    <div className="sld-lab sld-ohne-legende">
      <Playground
        title="Slider-Labor"
        task={
          <p>
            Geh mit Tab zum Regler, dann die Pfeile.
          </p>
        }
        controls={
          <>
            <Segmented<SliderVariant>
              label="Variante"
              value={variant}
              options={[
                { value: 'bad', label: 'Nur Maus' },
                { value: 'native', label: 'Nativ' },
                { value: 'apg', label: 'APG' },
              ]}
              onChange={(v) => {
                setVariant(v);
                setSaid('');
                setLastKey('–');
              }}
            />
            <Toggle label="aria-valuetext setzen" checked={valuetext} onChange={setValuetext} />
          </>
        }
        preview={
          <>
          <div ref={rootRef} className="sld-preview" onKeyDownCapture={onKeyDownCapture} onFocus={onFocus}>
            {variant === 'native' && <NativeRating value={value} setValue={setValue} valuetext={valuetext} uid={uid} />}
            {variant === 'bad' && <BadRating value={value} setValue={setValue} />}
            {variant === 'apg' && <ApgRating value={value} setValue={setValue} valuetext={valuetext} uid={uid} />}
          </div>
          <div className="sld-keys">
            <KeyButtons key={variant} stageRef={rootRef} enter={false} onNoStop={() => setLastKey('Tab: kein Tab-Stopp')} />
            {SLIDER_KEYS.map((k) => (
              <button key={k.key} type="button" className="mgb-key" aria-label={k.name} onMouseDown={(e) => e.preventDefault()} onClick={() => pressKey(k)}>
                {k.label}
              </button>
            ))}
          </div>
          </>
        }
        computed={computed}
        result={
          <div>
            <p className="sld-say-title">Screenreader, vereinfachte Ausgabe</p>
            {variant === 'bad' ? (
              <p className="sld-say-empty">Nichts: kein Tab-Stopp, keine Rolle, kein Name.</p>
            ) : said ? (
              <p className="sld-say">„{said}“</p>
            ) : (
              <p className="sld-say-empty">Noch nichts. Drück Tab.</p>
            )}
            <p className="sld-drag">
              <strong>Ohne Ziehen bedienbar?</strong> {dragAlt}
            </p>
          </div>
        }
        onReset={() => {
          setVariant('bad');
          setValuetext(true);
          setValue(3);
          setSaid('');
          setLastKey('–');
        }}
      />
    </div>
  );
}

/* ================================================================ 2. Datum eingeben */

type DateWay = 'native' | 'fields' | 'text';

const MONTHS: Record<string, number> = {
  jan: 1, januar: 1, feb: 2, februar: 2, 'mär': 3, mar: 3, 'märz': 3, maerz: 3, apr: 4, april: 4, mai: 5,
  jun: 6, juni: 6, jul: 7, juli: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, okt: 10, oktober: 10,
  nov: 11, november: 11, dez: 12, dezember: 12,
};

const pad = (n: number, len = 2) => String(n).padStart(len, '0');
const iso = (y: number, mo: number, d: number) => `${pad(y, 4)}-${pad(mo)}-${pad(d)}`;
/** Gibt es den Tag wirklich? (31. April oder 29. Februar 2025 nicht) */
function isRealDate(y: number, mo: number, d: number): boolean {
  if (mo < 1 || mo > 12 || d < 1) return false;
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return d <= last;
}
function todayIso(): string {
  const t = new Date();
  return iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
}
/** Gestern: spätestes erlaubtes Geburtsdatum */
function yesterdayIso(): string {
  const t = new Date();
  t.setDate(t.getDate() - 1);
  return iso(t.getFullYear(), t.getMonth() + 1, t.getDate());
}

interface DateError {
  /** Welche Felder rot werden: 'all' oder Teilfeld */
  fields: ('all' | 'day' | 'month' | 'year')[];
  text: string;
}

function checkParts(dRaw: string, mRaw: string, yRaw: string): { ok: string } | DateError {
  const d = dRaw.trim();
  const mo = mRaw.trim().toLowerCase().replace(/\.$/, '');
  const y = yRaw.trim();
  if (!d && !mo && !y) return { fields: ['all'], text: 'Gib dein Geburtsdatum ein.' };
  const missing: ('day' | 'month' | 'year')[] = [];
  if (!d) missing.push('day');
  if (!mo) missing.push('month');
  if (!y) missing.push('year');
  if (missing.length) {
    const words = { day: 'einen Tag', month: 'einen Monat', year: 'ein Jahr' };
    return { fields: missing, text: `Das Geburtsdatum muss ${missing.map((k) => words[k]).join(' und ')} enthalten.` };
  }
  const month = /^\d{1,2}$/.test(mo) ? Number(mo) : (MONTHS[mo] ?? 0);
  // Wie bei GOV.UK: nur das falsche Feld markieren, wenn klar ist, welches es ist
  const wrong: ('day' | 'month' | 'year')[] = [];
  if (!/^\d{1,2}$/.test(d) || Number(d) < 1 || Number(d) > 31) wrong.push('day');
  if (month < 1 || month > 12) wrong.push('month');
  if (!/^\d{4}$/.test(y)) {
    if (/^\d+$/.test(y) && wrong.length === 0) return { fields: ['year'], text: 'Das Jahr muss vier Ziffern haben, z.B. 2007.' };
    wrong.push('year');
  }
  const real = 'Das Geburtsdatum muss ein echtes Datum sein.';
  if (wrong.length === 1) return { fields: wrong, text: real };
  if (wrong.length > 1 || !isRealDate(Number(y), month, Number(d))) return { fields: ['all'], text: real };
  const value = iso(Number(y), month, Number(d));
  if (value >= todayIso()) return { fields: ['all'], text: 'Das Geburtsdatum muss in der Vergangenheit liegen.' };
  return { ok: value };
}

function checkText(raw: string): { ok: string } | DateError {
  const s = raw.trim();
  if (!s) return { fields: ['all'], text: 'Gib dein Geburtsdatum ein.' };
  // Erlaubt: Punkt, Schrägstrich, Bindestrich oder Leerzeichen als Trenner
  const m = /^(\d{1,2})[.\s/-]+(\d{1,2})[.\s/-]+(\d+)$/.exec(s);
  if (!m) return { fields: ['all'], text: 'Gib das Datum im Format TT.MM.JJJJ ein, z.B. 27.03.2007.' };
  if (m[3].length !== 4) return { fields: ['all'], text: 'Gib das Jahr mit vier Ziffern ein, z.B. 27.03.2007.' };
  return checkParts(m[1], m[2], m[3]);
}

const PROS_CONS: Record<DateWay, { pro: string; con: string }> = {
  native: {
    pro: 'Wert ist immer JJJJ-MM-TT.',
    con: 'Je nach Browser anders.',
  },
  fields: {
    pro: 'Ideal für bekannte Daten.',
    con: 'Drei Tab-Stopps, kein Kalender.',
  },
  text: {
    pro: 'Schnell getippt, auch per Sprache.',
    con: 'Der Formathinweis ist Pflicht.',
  },
};

export function DateLab() {
  const uid = useId().replace(/:/g, '');
  const [way, setWay] = useState<DateWay>('fields');
  const [error, setError] = useState<DateError | null>(null);
  const [result, setResult] = useState('');
  const [sent, setSent] = useState('–');
  const [focusInfo, setFocusInfo] = useState('–');
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const latest = yesterdayIso();

  const errId = `${uid}-err`;
  const hintId = `${uid}-hint`;
  const isBad = (f: 'day' | 'month' | 'year' | 'single') => !!error && (error.fields.includes('all') || (f !== 'single' && error.fields.includes(f)));
  const describedBy = (f: 'day' | 'month' | 'year' | 'single') => (isBad(f) ? `${hintId} ${errId}` : hintId);

  const describeFocus = useCallback(() => {
    const el = document.activeElement;
    if (!(el instanceof HTMLInputElement) || !formRef.current?.contains(el)) {
      setFocusInfo('–');
      return;
    }
    const name = el.labels?.[0]?.textContent ?? '';
    const desc = (el.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id))
      .filter((d): d is HTMLElement => !!d)
      .map((d) => (d.classList.contains('sld-error') ? 'Fehler' : 'Hinweis'))
      .join(' + ');
    setFocusInfo(`„${name}“${el.getAttribute('aria-invalid') === 'true' ? ', ungültig' : ''}; ${desc || 'keine'}`);
  }, []);

  useEffect(() => {
    const f = requestAnimationFrame(describeFocus);
    return () => cancelAnimationFrame(f);
  }, [error, describeFocus]);

  const reset = (w: DateWay = way) => {
    setWay(w);
    setError(null);
    setResult('');
    setSent('–');
    setFocusInfo('–');
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    let r: { ok: string } | DateError;
    if (way === 'native') {
      const input = form.elements.namedItem('bday') as HTMLInputElement;
      setSent(`bday=${input.value === '' ? '""' : input.value}`);
      if (input.validity.badInput) r = { fields: ['all'], text: 'Das Geburtsdatum ist unvollständig oder kein echtes Datum.' };
      else if (input.value === '') r = { fields: ['all'], text: 'Gib dein Geburtsdatum ein.' };
      else if (input.validity.rangeOverflow) r = { fields: ['all'], text: 'Das Geburtsdatum muss in der Vergangenheit liegen.' };
      else r = { ok: input.value };
    } else if (way === 'fields') {
      const get = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value;
      setSent(`day=${get('day') || '""'}, month=${get('month') || '""'}, year=${get('year') || '""'}`);
      r = checkParts(get('day'), get('month'), get('year'));
    } else {
      const v = (form.elements.namedItem('bday-text') as HTMLInputElement).value;
      setSent(`bday=${v === '' ? '""' : v.length > 12 ? `${v.slice(0, 11)}…` : v}`);
      r = checkText(v);
    }
    if ('ok' in r) {
      setError(null);
      setResult(r.ok);
      if (statusRef.current) statusRef.current.textContent = `Geburtsdatum gespeichert: ${r.ok.split('-').reverse().join('.')}.`;
      return;
    }
    setError(r);
    setResult('');
    if (statusRef.current) statusRef.current.textContent = '';
    // Fokus auf das erste fehlerhafte Feld
    requestAnimationFrame(() => {
      const target = form.querySelector<HTMLInputElement>('[aria-invalid="true"]');
      target?.focus();
      describeFocus();
    });
  };

  const pc = PROS_CONS[way];
  const computed: ComputedValue[] = [
    { label: 'Gesendet → erkannt', value: `${sent} → ${result || '–'}` },
    { label: 'Fokus: Name; Beschreibung', value: focusInfo },
  ];

  return (
    <div className="sld-lab sld-ohne-legende">
      <Playground
        title="Datum: drei Wege"
        task={
          <p>
            Tipp z.B. 31.4.2000 und drück „Prüfen“.
          </p>
        }
        controls={
          <Segmented<DateWay>
            label="Weg"
            value={way}
            options={[
              { value: 'native', label: 'date' },
              { value: 'fields', label: '3 Felder' },
              { value: 'text', label: 'Text' },
            ]}
            onChange={(w) => reset(w)}
          />
        }
        preview={
          <form ref={formRef} key={way} className="sld-preview sld-date" noValidate onSubmit={onSubmit} onFocus={describeFocus}>
            {way === 'native' && (
              <div className="sld-dfield">
                <label htmlFor={`${uid}-n`}>Geburtsdatum</label>
                <p id={hintId} className="sld-hint">
                  Das Format zeigt dein Browser.
                </p>
                <input
                  id={`${uid}-n`}
                  name="bday"
                  type="date"
                  max={latest}
                  autoComplete="bday"
                  className={`sld-input${isBad('single') ? ' is-bad' : ''}`}
                  aria-invalid={isBad('single') || undefined}
                  aria-describedby={describedBy('single')}
                />
              </div>
            )}
            {way === 'fields' && (
              <fieldset className="sld-dfield sld-fs" aria-describedby={hintId}>
                <legend>Geburtsdatum</legend>
                <p id={hintId} className="sld-hint">
                  Zum Beispiel 27 3 2007
                </p>
                <div className="sld-parts">
                  {(
                    [
                      ['day', 'Tag', 'bday-day', 'sld-w2'],
                      ['month', 'Monat', 'bday-month', 'sld-w2'],
                      ['year', 'Jahr', 'bday-year', 'sld-w4'],
                    ] as const
                  ).map(([n, label, ac, w]) => (
                    <div key={n} className="sld-part">
                      <label htmlFor={`${uid}-${n}`}>{label}</label>
                      <input
                        id={`${uid}-${n}`}
                        name={n}
                        type="text"
                        inputMode="numeric"
                        autoComplete={ac}
                        className={`sld-input ${w}${isBad(n) ? ' is-bad' : ''}`}
                        aria-invalid={isBad(n) || undefined}
                        aria-describedby={isBad(n) ? errId : undefined}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>
            )}
            {way === 'text' && (
              <div className="sld-dfield">
                <label htmlFor={`${uid}-t`}>Geburtsdatum</label>
                <p id={hintId} className="sld-hint">
                  Format: TT.MM.JJJJ, zum Beispiel 27.03.2007
                </p>
                <input
                  id={`${uid}-t`}
                  name="bday-text"
                  type="text"
                  autoComplete="bday"
                  className={`sld-input sld-w10${isBad('single') ? ' is-bad' : ''}`}
                  aria-invalid={isBad('single') || undefined}
                  aria-describedby={describedBy('single')}
                />
              </div>
            )}
            {error && (
              <p id={errId} className="sld-error">
                <span className="sld-sr">Fehler: </span>
                {error.text}
              </p>
            )}
            <div className="sld-actions">
              <button type="submit" className="sld-btn">
                Prüfen
              </button>
              <p ref={statusRef} role="status" className="sld-ok" />
            </div>
          </form>
        }
        computed={computed}
        result={
          <div className="sld-pc">
            <p>
              <strong>Pro:</strong> {pc.pro}
            </p>
            <p>
              <strong>Contra:</strong> {pc.con}
            </p>
          </div>
        }
        onReset={() => reset('fields')}
      />
    </div>
  );
}

/* ================================================================ 3. progress oder meter */

type PmMode = 'progress' | 'indet' | 'meter';

export function ProgressMeterLab() {
  const uid = useId().replace(/:/g, '');
  const [mode, setMode] = useState<PmMode>('progress');
  const [value, setValue] = useState(40);
  const [m, setM] = useState<ComputedValue[]>([]);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const elRef = useRef<HTMLProgressElement | HTMLMeterElement | null>(null);

  // Fertig-Meldung nur einmal, wenn der Fortschritt 100 erreicht (Live-Region steht schon im DOM)
  useEffect(() => {
    if (!statusRef.current) return;
    statusRef.current.textContent = mode === 'progress' && value >= 100 ? 'Upload fertig.' : '';
  }, [mode, value]);

  useEffect(() => {
    const f = requestAnimationFrame(() => {
      const el = elRef.current;
      if (!el) return;
      const isProgress = el instanceof HTMLProgressElement;
      setM([
        { label: 'Rolle (implizit)', value: isProgress ? 'progressbar' : 'meter' },
        isProgress
          ? { label: 'position (-1 = unbestimmt)', value: String(Math.round(el.position * 100) / 100) }
          : { label: 'value / low / high', value: `${el.value} / ${el.low} / ${el.high}` },
        { label: ':indeterminate', value: el.matches(':indeterminate') ? 'ja' : 'nein' },
      ]);
    });
    return () => cancelAnimationFrame(f);
  }, [mode, value]);

  return (
    <div className="sld-lab">
      <Playground
        title="progress oder meter?"
        task={<p>Wechsel die Art und zieh den Wert auf 100. Achte auf Rolle und position.</p>}
        controls={
          <>
            <Segmented<PmMode>
              label="Element"
              value={mode}
              options={[
                { value: 'progress', label: 'Fortschritt' },
                { value: 'indet', label: 'unbestimmt' },
                { value: 'meter', label: 'Messwert' },
              ]}
              onChange={setMode}
            />
            {mode !== 'indet' && <Slider label="Wert" value={value} min={0} max={100} step={10} unit=" %" onChange={setValue} />}
          </>
        }
        preview={
          <div className="sld-preview sld-pm">
            {mode === 'meter' ? (
              <>
                <label htmlFor={`${uid}-m`}>Akku</label>
                <meter
                  id={`${uid}-m`}
                  ref={(el) => {
                    elRef.current = el;
                  }}
                  min={0}
                  max={100}
                  low={20}
                  high={80}
                  optimum={100}
                  value={value}
                >
                  {value} %
                </meter>
              </>
            ) : (
              <>
                <label htmlFor={`${uid}-p`}>Upload</label>
                <progress
                  key={mode}
                  id={`${uid}-p`}
                  ref={(el) => {
                    elRef.current = el;
                  }}
                  max={100}
                  {...(mode === 'progress' ? { value } : {})}
                >
                  {mode === 'progress' ? `${value} %` : 'läuft …'}
                </progress>
              </>
            )}
            <p ref={statusRef} role="status" className="sld-ok" />
          </div>
        }
        computed={m}
        result={<p>Die Statuszeile meldet nur das Ende, nicht jeden Schritt.</p>}
        onReset={() => {
          setMode('progress');
          setValue(40);
        }}
      />
    </div>
  );
}
