'use client';

import { useId } from 'react';

// Bedienelemente für Playgrounds. Alles native Formularelemente: Tastatur, Screenreader
// und Touch funktionieren ohne Extra-Code.

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Einheit für die Anzeige, z.B. "px" */
  unit?: string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step = 1, unit = '', onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="pg-field">
      <div className="pg-field-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="pg-value">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="pg-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value}${unit}`}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

interface Option<T extends string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}

export function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  const id = useId();
  return (
    <div className="pg-field">
      <label htmlFor={id} className="pg-field-head">
        {label}
      </label>
      <select id={id} className="pg-select" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Auswahl aus 2–4 Werten als Segment-Schalter (Radio-Gruppe) */
export function Segmented<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  const name = useId();
  return (
    <fieldset className="pg-field">
      <legend className="pg-field-head">{label}</legend>
      <div className="pg-seg">
        {options.map((o) => (
          <label key={o.value} className="pg-seg-opt">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Kurzer Zusatz unter dem Label */
  hint?: string;
}

/** Ein/Aus-Schalter. Technisch eine Checkbox mit role="switch". */
export function Toggle({ label, checked, onChange, hint }: ToggleProps) {
  const id = useId();
  return (
    <div className="pg-field pg-toggle">
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <label htmlFor={id}>
        <span className="pg-switch" aria-hidden="true" />
        <span>
          {label}
          {hint && <span className="pg-hint">{hint}</span>}
        </span>
      </label>
    </div>
  );
}
