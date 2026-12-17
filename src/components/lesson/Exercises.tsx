import { CodeBlock } from '@/components/site/CodeBlock';
import type { LessonData } from '@/lib/content';
import { md } from '@/lib/mini-md';

type Exercise = LessonData['exercises'][number];

/** Praktische Übungen: Aufgabe, Ausgangscode, Ziel, optionaler Tipp, aufklappbare Musterlösung. */
export function Exercises({ exercises }: { exercises: Exercise[] }) {
  return (
    <ol className="ex-list">
      {exercises.map((ex, i) => (
        <li key={i} className="ex card">
          <h3 className="ex-title">
            <span className="iq-num" aria-hidden="true">
              Übung {i + 1}
            </span>
            <span className="sr-only">Übung {i + 1}: </span>
            {ex.title}
          </h3>
          {ex.difficulty && (
            <p className="iq-meta">
              <span className="iq-kind">{ex.difficulty}</span>
            </p>
          )}
          <div className="rich" dangerouslySetInnerHTML={{ __html: md(ex.task) }} />
          {ex.start && <CodeBlock code={ex.start.code} lang={ex.start.lang} twoslash={ex.start.twoslash} label="Ausgangscode" />}
          <div className="ex-goal">
            <p className="iq-label">Ziel</p>
            <div className="rich" dangerouslySetInnerHTML={{ __html: md(ex.goal) }} />
          </div>
          <div className="ex-reveals">
            {ex.hint && (
              <details className="reveal">
                <summary>
                  <span className="reveal-open">Tipp anzeigen</span>
                  <span className="reveal-close">Tipp verbergen</span>
                </summary>
                <div className="reveal-body rich" dangerouslySetInnerHTML={{ __html: md(ex.hint) }} />
              </details>
            )}
            <details className="reveal">
              <summary>
                <span className="reveal-open">Musterlösung anzeigen</span>
                <span className="reveal-close">Musterlösung verbergen</span>
              </summary>
              <div className="reveal-body">
                <CodeBlock code={ex.solution.code} lang={ex.solution.lang} twoslash={ex.solution.twoslash} label="Lösung" />
                <p className="iq-label">Warum das funktioniert</p>
                <div className="rich" dangerouslySetInnerHTML={{ __html: md(ex.explanation) }} />
              </div>
            </details>
          </div>
        </li>
      ))}
    </ol>
  );
}
