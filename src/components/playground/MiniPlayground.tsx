'use client';

import { useId, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { CodeView } from './CodeView';
import '../../styles/playground.css';
import '../../styles/mini-playground.css';

/** Zuklappbarer Teil unter dem Ergebnis: Messwerte, Code oder eine längere Erklärung */
export interface MiniDetail {
  label: string;
  content: ReactNode;
}

interface Props {
  title: string;
  /** Ein Satz: was du ausprobieren sollst */
  task?: ReactNode;
  /** 1–3 Bedienelemente */
  controls?: ReactNode;
  /** Vorschau oder Grafik */
  children: ReactNode;
  /** Ein bis zwei kurze Sätze: was gerade passiert. Immer sichtbar, ändert sich mit den Reglern. */
  result?: ReactNode;
  /** Zugeklappte Zusätze. Höchstens drei, sonst bricht die Zeile am Handy um. */
  details?: MiniDetail[];
  onReset?: () => void;
}

/**
 * Kompakter Rahmen für kleine Demos: eine Kernaussage, passt bei 375 px Breite auf einen Bildschirm (≤ 640 px).
 * Regler, Vorschau und Ergebnis stehen direkt zusammen. Alles Weitere ist zugeklappt.
 */
export function MiniPlayground({ title, task, controls, children, result, details = [], onReset }: Props) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section className="gb pg mp not-prose" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="mp-head">
        <h3 id={`${id}-t`} className="mp-title">
          {title}
        </h3>
        {onReset && (
          <button type="button" className="mp-reset" onClick={onReset} aria-label={`Zurücksetzen: ${title}`} title="Zurücksetzen">
            <Icon name="reset" size={18} />
          </button>
        )}
      </header>
      {task && <div className="mp-task">{task}</div>}
      <div className="mp-body">
        {controls && (
          <div className="mp-controls" role="group" aria-label="Einstellungen">
            {controls}
          </div>
        )}
        <div className="mp-main">
          <div className="mp-stage">{children}</div>
          {result && (
            <div className="mp-result" role="status">
              {result}
            </div>
          )}
        </div>
      </div>
      {details.length > 0 && (
        <div className="mp-more">
          <div className="mp-more-row">
            {details.map((d, i) => (
              <button
                key={d.label}
                type="button"
                className="mp-more-btn"
                aria-expanded={open === i}
                aria-controls={open === i ? `${id}-p` : undefined}
                onClick={() => setOpen(open === i ? null : i)}
              >
                {d.label}
              </button>
            ))}
          </div>
          {open !== null && details[open] && (
            <div id={`${id}-p`} className="mp-panel" role="region" aria-label={details[open].label}>
              {details[open].content}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Code für den zuklappbaren Teil */
export function MiniCode({ code, lang, label }: { code: string; lang: 'css' | 'html' | 'text'; label?: string }) {
  return <CodeView code={code} lang={lang} label={label ?? (lang === 'css' ? 'Aktuelles CSS' : lang === 'html' ? 'Aktuelles HTML' : undefined)} />;
}

export interface Fact {
  label: ReactNode;
  value: ReactNode;
  /** Färbt den Wert. Der Text muss auch ohne Farbe verständlich sein. */
  tone?: 'good' | 'bad';
}

/** Kurze Liste „Name: Wert“, für Messwerte und Vergleiche */
export function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className="mp-facts">
      {items.map((f, i) => (
        <div key={i}>
          <dt>{f.label}</dt>
          <dd data-tone={f.tone}>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface View<T extends string> {
  id: T;
  label: string;
  content: ReactNode;
}

/**
 * Umschalter zwischen zwei bis drei Ansichten am selben Platz, z.B. Vorschau und Baum.
 * Verdeckte Ansichten behalten ihr Layout (Höhe 0, nicht display: none). Nur so kann eine LivePreview
 * darin weiter gemessen werden.
 */
export function MiniViews<T extends string>({ label, views, value, onChange }: { label: string; views: View<T>[]; value: T; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <div className="mp-views">
      <fieldset className="mp-view-switch">
        <legend className="sr-only">{label}</legend>
        {views.map((v) => (
          <label key={v.id} className="mp-view-opt">
            <input type="radio" name={name} value={v.id} checked={value === v.id} onChange={() => onChange(v.id)} />
            <span>{v.label}</span>
          </label>
        ))}
      </fieldset>
      {views.map((v) => (
        <div key={v.id} className="mp-view" data-active={value === v.id} inert={value !== v.id}>
          {v.content}
        </div>
      ))}
    </div>
  );
}
