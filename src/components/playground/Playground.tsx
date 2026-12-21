'use client';

import { useId, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { CodeView } from './CodeView';
import '../../styles/playground.css';

export interface ComputedValue {
  label: string;
  value: string;
  /** Kurze Erklärung, woher der Wert kommt */
  hint?: string;
}

interface Props {
  title: string;
  /** Was du ausprobieren sollst */
  task?: ReactNode;
  controls: ReactNode;
  /** Meist eine <LivePreview>, manchmal eine eigene Visualisierung */
  preview: ReactNode;
  /** Der Code, der gerade wirkt */
  code?: { lang: 'css' | 'html'; code: string; label?: string }[];
  /** Vom Browser berechnete Werte */
  computed?: ComputedValue[];
  /** Erklärt das aktuelle Ergebnis in Worten */
  result?: ReactNode;
  /** Hinweis, falls ein Teil vereinfacht oder simuliert ist */
  note?: ReactNode;
  onReset: () => void;
  /** Zusätzliche Visualisierung unter der Vorschau (z.B. ein Diagramm) */
  aside?: ReactNode;
  /** Überschrift über der Vorschau, z.B. „DOM-Baum“ (Standard: „Vorschau“) */
  previewLabel?: string;
}

/**
 * Rahmen für alle Playgrounds: Aufgabe, Regler, Live-Vorschau, aktueller Code, berechnete Werte
 * und eine Erklärung des Ergebnisses. Die Inhalte liefert die jeweilige Demo.
 */
export function Playground({ title, task, controls, preview, code = [], computed = [], result, note, onReset, aside, previewLabel = 'Vorschau' }: Props) {
  const id = useId();
  return (
    <section className="gb pg not-prose" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">
            <Icon name="play" size={14} className="fill-current" /> Playground
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            {title}
          </h3>
        </div>
        <button type="button" className="btn btn-ghost pg-reset" onClick={onReset}>
          <Icon name="reset" size={16} /> Zurücksetzen
        </button>
      </header>
      {task ? <div className="gb-task">{task}</div> : null}

      <div className="pg-body">
        <div className="pg-controls" role="group" aria-label="Einstellungen">
          {controls}
        </div>
        <div className="pg-stage">
          <p className="pg-stage-label" aria-hidden="true">
            {previewLabel}
          </p>
          {preview}
          {aside}
        </div>
      </div>

      {(result || computed.length > 0) && (
        <div className="pg-out">
          {computed.length > 0 && (
            <div>
              <h4 className="pg-sub">Vom Browser berechnet</h4>
              <dl className="pg-computed">
                {computed.map((c) => (
                  <div key={c.label}>
                    <dt>{c.label}</dt>
                    <dd>
                      <span className="pg-num">{c.value}</span>
                      {c.hint && <span className="pg-hint">{c.hint}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          {result && (
            <div>
              <h4 className="pg-sub">Was passiert gerade?</h4>
              <div className="pg-result">{result}</div>
            </div>
          )}
        </div>
      )}

      {code.length > 0 && (
        <div className="pg-code-list">
          {code.map((c, i) => (
            <CodeView key={i} code={c.code} lang={c.lang} label={c.label ?? (c.lang === 'css' ? 'Aktuelles CSS' : 'Aktuelles HTML')} />
          ))}
        </div>
      )}
      {note && <p className="pg-note">{note}</p>}
    </section>
  );
}
