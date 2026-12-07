'use client';

import Link from 'next/link';
import { useEffect, useId, useState } from 'react';
import { CodeFrame } from '@/components/site/CodeFrame';
import { Icon } from './Icon';

/** Eine Quizfrage, schon beim Build zu HTML aufbereitet (siehe components/lesson/LessonQuiz) */
export interface QuizItem {
  questionHtml: string;
  /** z.B. „Vorhersage“, „Fehlersuche“, „Mehrfachauswahl“ */
  kind?: string;
  codeHtml?: string;
  optionsHtml: string[];
  /** Indizes der richtigen Antworten */
  answers: number[];
  multiple: boolean;
  explanationHtml: string;
  /** Lektion, aus der die Frage stammt (täglicher Wissenstest). Erscheint nach dem Prüfen. */
  source?: { title: string; href: string };
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

/**
 * Wissenstest ohne Punkte und ohne Speichern.
 * Einfachauswahl = Radio-Buttons, Mehrfachauswahl = Checkboxen. Nach dem Prüfen erscheint die Erklärung.
 */
export default function Quiz({
  items,
  initial,
  onResult,
  onStateChange,
}: {
  items: QuizItem[];
  /** Gespeicherter Stand (täglicher Wissenstest), gleiche Reihenfolge wie items */
  initial?: { picked: number[]; checked: boolean }[];
  /** Wird beim Prüfen einer Antwort aufgerufen */
  onResult?: (index: number, right: boolean) => void;
  /** Wird nach jeder Änderung aufgerufen, z.B. zum Speichern */
  onStateChange?: (picked: number[][], checked: boolean[]) => void;
}) {
  const baseId = useId();
  const [picked, setPicked] = useState<number[][]>(() => items.map((_, i) => initial?.[i]?.picked ?? []));
  const [checked, setChecked] = useState<boolean[]>(() => items.map((_, i) => initial?.[i]?.checked ?? false));

  useEffect(() => {
    onStateChange?.(picked, checked);
  }, [picked, checked, onStateChange]);

  const correct = items.filter((q, i) => checked[i] && sameSet(picked[i], q.answers)).length;
  const answered = checked.filter(Boolean).length;

  const choose = (qi: number, oi: number, multiple: boolean) =>
    setPicked((p) =>
      p.map((sel, i) => {
        if (i !== qi) return sel;
        if (!multiple) return [oi];
        return sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      }),
    );

  const reset = () => {
    setPicked(items.map(() => []));
    setChecked(items.map(() => false));
  };

  return (
    <div className="quiz">
      <ol className="flex flex-col gap-5">
        {items.map((q, qi) => {
          const name = `${baseId}-q${qi}`;
          const isChecked = checked[qi];
          const isRight = sameSet(picked[qi], q.answers);
          return (
            <li key={qi} className="card p-5 sm:p-6">
              <fieldset>
                <legend className="mb-3 w-full text-[17px] leading-snug font-bold">
                  {q.kind && <span className="quiz-kind">{q.kind}</span>}
                  <span className="mr-2 text-fg-soft tabular-nums">{qi + 1}.</span>
                  <span className="quiz-q" dangerouslySetInnerHTML={{ __html: q.questionHtml }} />
                  {q.multiple && <span className="mt-1 block text-[14px] font-normal text-fg-soft">Mehrere Antworten können richtig sein.</span>}
                </legend>
                {q.codeHtml && (
                  <div className="mb-4">
                    <CodeFrame>
                      <div dangerouslySetInnerHTML={{ __html: q.codeHtml }} />
                    </CodeFrame>
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  {q.optionsHtml.map((opt, oi) => {
                    const id = `${name}-o${oi}`;
                    const isPicked = picked[qi].includes(oi);
                    const isAnswer = q.answers.includes(oi);
                    const state = !isChecked ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                    return (
                      <label key={oi} htmlFor={id} className="quiz-option" data-state={state || undefined}>
                        <input
                          id={id}
                          type={q.multiple ? 'checkbox' : 'radio'}
                          name={name}
                          checked={isPicked}
                          disabled={isChecked}
                          onChange={() => choose(qi, oi, q.multiple)}
                        />
                        <span className="quiz-opt flex-1" dangerouslySetInnerHTML={{ __html: opt }} />
                        {state === 'right' && (
                          <span className="verdict verdict-good">
                            <Icon name="check" size={16} strokeWidth={2.5} /> {isPicked ? 'Richtig' : 'Wäre richtig'}
                          </span>
                        )}
                        {state === 'wrong' && (
                          <span className="verdict verdict-bad">
                            <Icon name="cross" size={16} strokeWidth={2.5} /> Deine Wahl
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {!isChecked && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={picked[qi].length === 0}
                      onClick={() => {
                        setChecked((c) => c.map((v, i) => (i === qi ? true : v)));
                        onResult?.(qi, isRight);
                      }}
                    >
                      Antwort prüfen
                    </button>
                  )}
                  <div role="status" className="w-full">
                    {isChecked && (
                      <div className={`quiz-feedback rich ${isRight ? 'is-right' : 'is-wrong'}`}>
                        <p>
                          <strong>{isRight ? 'Richtig.' : 'Nicht ganz.'}</strong>
                        </p>
                        <div dangerouslySetInnerHTML={{ __html: q.explanationHtml }} />
                        {q.source && (
                          <p>
                            Mehr dazu in der Lektion <Link href={q.source.href}>{q.source.title}</Link>.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </fieldset>
            </li>
          );
        })}
      </ol>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[15px] text-fg-soft" aria-live="polite">
          {answered === 0
            ? `${items.length} Fragen. Wähle eine Antwort und prüfe sie.`
            : `${correct} von ${answered} geprüften Fragen richtig.`}
        </p>
        {answered > 0 && (
          <button type="button" className="btn btn-ghost" onClick={reset}>
            <Icon name="reset" size={16} /> Test zurücksetzen
          </button>
        )}
      </div>
    </div>
  );
}
