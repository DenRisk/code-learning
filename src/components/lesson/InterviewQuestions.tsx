import { CodeBlock } from '@/components/site/CodeBlock';
import type { LessonData } from '@/lib/content';
import { md, mdInline } from '@/lib/mini-md';

type Question = LessonData['interview'][number];

/**
 * Interviewfragen: Die Frage ist sichtbar, die Antwort liegt in einem nativen <details>.
 * So geht Aufklappen auch ohne JavaScript und mit der Tastatur (Enter/Leertaste).
 */
export function InterviewQuestions({ questions }: { questions: Question[] }) {
  return (
    <ol className="iq-list">
      {questions.map((q, i) => (
        <li key={i} className="iq card">
          <div className="iq-meta">
            <span className="iq-kind">{q.kind}</span>
            <span className="iq-level" data-level={q.level}>
              <span aria-hidden="true" className="iq-dots">
                <i />
                <i />
                <i />
              </span>
              {q.level}
            </span>
          </div>
          <h3 className="iq-question">
            <span className="iq-num" aria-hidden="true">
              {i + 1}.
            </span>{' '}
            <span dangerouslySetInnerHTML={{ __html: mdInline(q.question) }} />
          </h3>
          {q.code && <CodeBlock code={q.code.code} lang={q.code.lang} twoslash={q.code.twoslash} />}
          <details className="reveal">
            <summary>
              <span className="reveal-open">Antwort anzeigen</span>
              <span className="reveal-close">Antwort verbergen</span>
            </summary>
            <div className="reveal-body">
              <p className="iq-label">Kurz gesagt</p>
              <div className="rich iq-short" dangerouslySetInnerHTML={{ __html: md(q.short) }} />
              <p className="iq-label">Genauer</p>
              <div className="rich" dangerouslySetInnerHTML={{ __html: md(q.detail) }} />
              {q.example && (
                <>
                  <p className="iq-label">Beispiel</p>
                  <CodeBlock code={q.example.code} lang={q.example.lang} twoslash={q.example.twoslash} />
                </>
              )}
              {q.pitfalls.length > 0 && (
                <>
                  <p className="iq-label">Häufige Missverständnisse</p>
                  <ul className="rich pitfalls">
                    {q.pitfalls.map((p) => (
                      <li key={p} dangerouslySetInnerHTML={{ __html: mdInline(p) }} />
                    ))}
                  </ul>
                </>
              )}
              {q.followups.length > 0 && (
                <>
                  <p className="iq-label">Mögliche Rückfragen</p>
                  <ul className="rich pitfalls">
                    {q.followups.map((p) => (
                      <li key={p} dangerouslySetInnerHTML={{ __html: mdInline(p) }} />
                    ))}
                  </ul>
                </>
              )}
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}
