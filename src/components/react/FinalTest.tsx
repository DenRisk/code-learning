'use client';

import Link from 'next/link';
import { Fragment, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import '../../styles/final-test.css';

/*
 * Gemeinsame Bedienung der Abschlusstests (HTML, CSS, Performance).
 * Eine Frage pro Seite, Zurück/Weiter, am Ende eine Auswertung pro Bereich („x von y“).
 * Nach dem Prüfen: umschaltbare Ansichten Aufgabe, Erklärung und (falls vorhanden) Messung,
 * so passt jede Ansicht auf einen Handy-Bildschirm (höchstens 640 px bei 375 px Breite).
 * Keine Punkte darüber hinaus, kein Timer, nichts wird gespeichert. Eingaben werden nie ausgeführt.
 */

export type FinalKind = 'Einfachauswahl' | 'Mehrfachauswahl' | 'Richtig oder falsch' | 'Vorhersage' | 'Fehlersuche';

export interface FinalLesson {
  href: string;
  title: string;
  /** Kurzer Name für die Auswertung */
  short?: string;
}

export interface FinalQuestion {
  id: string;
  kind: FinalKind;
  q: ReactNode;
  code?: string[];
  options: ReactNode[];
  /** Kurze Antworten zweispaltig */
  columns?: boolean;
  /** Indizes der richtigen Optionen */
  answer: number[];
  explain: ReactNode;
  lessons: FinalLesson[];
  /** Fester Messcode. Wird erst eingehängt, wenn die Ansicht „Messung“ offen ist, läuft also nur im Browser. */
  measure?: ReactNode;
}

export interface FinalArea {
  id: string;
  title: string;
  /** Kurzer Name für die Auswertung */
  short?: string;
  questions: FinalQuestion[];
}

type View = 'task' | 'explain' | 'measure';

const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((x) => b.includes(x));

/** Mini-Markdown: `code` und *kursiv*. Nur für die festen Texte der Tests. */
export function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 1) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Messung, die einen Text liefert. Misst einmal beim Öffnen der Ansicht. */
export function TextMeasure({ run, label = 'in deinem Browser gemessen' }: { run: () => string; label?: string }) {
  const [value] = useState(() => {
    try {
      return run();
    } catch (err) {
      return `Messung nicht möglich: ${err instanceof Error ? err.message : String(err)}`;
    }
  });
  return (
    <div className="ftest-measure">
      <p className="ftest-measure-label">Nachgeprüft ({label}):</p>
      <pre>{value}</pre>
    </div>
  );
}

export function FinalTest({ name, areas, measureName = 'Messung' }: { name: string; areas: FinalArea[]; /** Name der dritten Ansicht */ measureName?: string }) {
  const baseId = useId();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number[]>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [view, setView] = useState<View>('task');
  const [openArea, setOpenArea] = useState<string | null>(null);
  const posRef = useRef<HTMLParagraphElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);

  const all = areas.flatMap((a) => a.questions.map((q) => ({ ...q, areaId: a.id })));
  const summary = all.length;
  const isRight = (q: FinalQuestion) => sameSet(picked[q.id] ?? [], q.answer);
  const isMultiple = (q: FinalQuestion) => q.kind === 'Mehrfachauswahl' || q.answer.length > 1;
  // Fokus erst nach dem Rendern verschieben
  const focusLater = (el: () => HTMLElement | null) => window.setTimeout(() => el()?.focus(), 0);

  const go = (next: number, focus = true) => {
    const target = Math.max(0, Math.min(summary, next));
    setIndex(target);
    setView('task');
    if (focus) focusLater(() => (target === summary ? summaryRef.current : posRef.current));
  };

  const choose = (q: FinalQuestion, oi: number) =>
    setPicked((p) => {
      const sel = p[q.id] ?? [];
      const next = !isMultiple(q) ? [oi] : sel.includes(oi) ? sel.filter((x) => x !== oi) : [...sel, oi];
      return { ...p, [q.id]: next };
    });

  const check = (q: FinalQuestion) => {
    setChecked((c) => ({ ...c, [q.id]: true }));
    setView('explain');
    focusLater(() => feedbackRef.current);
  };

  const restart = () => {
    setPicked({});
    setChecked({});
    setOpenArea(null);
    go(0);
  };

  const checkedCount = all.filter((q) => checked[q.id]).length;
  const rightCount = all.filter((q) => checked[q.id] && isRight(q)).length;
  const current = index < summary ? all[index] : null;
  const multiple = current !== null && isMultiple(current);
  const isDone = current !== null && Boolean(checked[current.id]);
  const views: [View, string][] = [
    ['task', 'Aufgabe'],
    ['explain', 'Erklärung'],
    ...(current?.measure ? [['measure', measureName] as [View, string]] : []),
  ];
  const selectId = `${baseId}-area`;

  return (
    <section className="card ftest not-prose" aria-label={`Abschlusstest ${name}`}>
      <div className="ftest-top">
        <label htmlFor={selectId} className="sr-only">
          Bereich wählen
        </label>
        <select
          id={selectId}
          className="ftest-select"
          value={current ? current.areaId : 'summary'}
          onChange={(e) => go(e.target.value === 'summary' ? summary : all.findIndex((q) => q.areaId === e.target.value), false)}
        >
          {areas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
          <option value="summary">Auswertung</option>
        </select>
        <p ref={posRef} tabIndex={-1} className="ftest-pos">
          {current ? (
            <>
              <span aria-hidden="true">
                {index + 1}/{all.length}
              </span>
              <span className="sr-only">
                Frage {index + 1} von {all.length}
              </span>
            </>
          ) : null}
        </p>
      </div>

      {current ? (
        <Fragment key={current.id}>
          {isDone && (
            <div className="ftest-views" role="group" aria-label="Ansicht">
              {views.map(([v, label]) => (
                <button key={v} type="button" className="ftest-view" aria-pressed={view === v} onClick={() => setView(v)}>
                  {label}
                </button>
              ))}
            </div>
          )}

          {(!isDone || view === 'task') && (
            <fieldset className="ftest-fieldset">
              <legend className="ftest-q">
                <span className="ftest-kind">
                  {current.kind}
                  {multiple && current.kind !== 'Mehrfachauswahl' ? ' (mehrere Antworten)' : ''}:
                </span>{' '}
                {current.q}
              </legend>
              {current.code && (
                <div className="ftest-codes">
                  {current.code.map((code, i) => (
                    <pre key={i} className="ftest-code" tabIndex={0}>
                      <code>{code}</code>
                    </pre>
                  ))}
                </div>
              )}
              <div className={current.columns ? 'ftest-options ftest-options-2' : 'ftest-options'}>
                {current.options.map((opt, oi) => {
                  const id = `${baseId}-${current.id}-o${oi}`;
                  const isPicked = (picked[current.id] ?? []).includes(oi);
                  const isAnswer = current.answer.includes(oi);
                  const state = !isDone ? '' : isAnswer ? 'right' : isPicked ? 'wrong' : '';
                  // Nach dem Prüfen bleiben nur die eigene Wahl und die richtige Antwort sichtbar
                  if (isDone && !state) return null;
                  return (
                    <label key={oi} htmlFor={id} className="quiz-option ftest-option" data-state={state || undefined}>
                      <input
                        id={id}
                        type={multiple ? 'checkbox' : 'radio'}
                        name={`${baseId}-${current.id}`}
                        checked={isPicked}
                        disabled={isDone}
                        onChange={() => choose(current, oi)}
                      />
                      <span className="ftest-opt">{opt}</span>
                      {state === 'right' && (
                        <span className="ftest-mark ftest-mark-good">
                          <Icon name="check" size={16} strokeWidth={2.5} />
                          <span className="sr-only">{isPicked ? 'richtig gewählt' : 'wäre richtig'}</span>
                        </span>
                      )}
                      {state === 'wrong' && (
                        <span className="ftest-mark ftest-mark-bad">
                          <Icon name="cross" size={16} strokeWidth={2.5} />
                          <span className="sr-only">deine Wahl, falsch</span>
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {isDone && view === 'explain' && (
            <div
              ref={feedbackRef}
              tabIndex={-1}
              className={`quiz-feedback ftest-feedback ${isRight(current) ? 'is-right' : 'is-wrong'}`}
            >
              <p>
                <strong>{isRight(current) ? 'Richtig.' : 'Nicht ganz.'}</strong>{' '}
                {current.answer.length > 1 ? 'Diese Antworten stimmen:' : 'Diese Antwort stimmt:'}
              </p>
              <ul className="ftest-answers">
                {current.answer.map((oi) => (
                  <li key={oi}>{current.options[oi]}</li>
                ))}
              </ul>
              {current.explain}
              <p className="ftest-lesson">
                Lektion:{' '}
                {current.lessons.map((l, i) => (
                  <Fragment key={l.href}>
                    {i > 0 && ', '}
                    <Link href={l.href}>{l.title}</Link>
                  </Fragment>
                ))}
              </p>
            </div>
          )}

          {isDone && view === 'measure' && current.measure}

          <div className="ftest-nav">
            <button type="button" className="btn btn-ghost ftest-btn" disabled={index === 0} onClick={() => go(index - 1)}>
              Zurück
            </button>
            {!isDone && (
              <button
                type="button"
                className="btn btn-primary ftest-btn"
                disabled={(picked[current.id]?.length ?? 0) === 0}
                onClick={() => check(current)}
              >
                Prüfen
              </button>
            )}
            <button type="button" className={`btn ftest-btn ${isDone ? 'btn-primary' : 'btn-ghost'}`} onClick={() => go(index + 1)}>
              {index === all.length - 1 ? 'Auswertung' : 'Weiter'}
            </button>
          </div>
        </Fragment>
      ) : (
        <div className="ftest-summary">
          <h3 ref={summaryRef} tabIndex={-1} className="ftest-summary-title">
            Auswertung
          </h3>
          <p className="ftest-total" aria-live="polite">
            {checkedCount === 0
              ? 'Noch keine Antwort geprüft.'
              : `${rightCount} von ${checkedCount} geprüften richtig.${rightCount < checkedCount ? ' Tipp auf einen Bereich, um die Lektionen dazu zu sehen.' : ''}`}
          </p>
          <ul className="ftest-areas">
            {areas.map((area) => {
              const done = area.questions.filter((q) => checked[q.id]);
              const ok = done.filter(isRight).length;
              const repeat = [...new Map(done.filter((q) => !isRight(q)).flatMap((q) => q.lessons.map((l) => [l.href, l] as const))).values()];
              const score = done.length === 0 ? 'offen' : `${ok} von ${done.length}`;
              const listId = `${baseId}-rep-${area.id}`;
              const expanded = openArea === area.id;
              return (
                <li key={area.id} className="ftest-area">
                  {repeat.length > 0 ? (
                    <button
                      type="button"
                      className="ftest-row ftest-row-btn"
                      aria-expanded={expanded}
                      aria-controls={expanded ? listId : undefined}
                      onClick={() => setOpenArea(expanded ? null : area.id)}
                    >
                      <span className="ftest-area-name">{area.short ?? area.title}</span>
                      <span className="ftest-score">{score}</span>
                      <Icon name="chevronDown" size={16} className={expanded ? 'ftest-chev is-open' : 'ftest-chev'} />
                    </button>
                  ) : (
                    <p className="ftest-row">
                      <span className="ftest-area-name">{area.short ?? area.title}</span>
                      <span className="ftest-score">{score}</span>
                    </p>
                  )}
                  {repeat.length > 0 && expanded && (
                    <div id={listId} className="ftest-repeat-box">
                      {repeat.map((l, i) => (
                        <Fragment key={l.href}>
                          {i > 0 && ' · '}
                          <Link href={l.href}>{l.short ?? l.title}</Link>
                        </Fragment>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="ftest-nav">
            <button type="button" className="btn btn-ghost ftest-btn" onClick={() => go(all.length - 1)}>
              Zurück
            </button>
            <button type="button" className="btn btn-ghost ftest-btn" disabled={checkedCount === 0} onClick={restart}>
              <Icon name="reset" size={16} /> Neu starten
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
