import { QUESTIONS, type Level, type TopicId } from './questions';
import { LessonLinks, renderInline } from './inline';
import '../../../../styles/demos/a11y-interviewfragen.css';

/*
 * Fragenliste eines Bereichs für accessibility/a11y-interviewfragen. Präfix: aif-
 * Kein Client-Code: natives <details>, per Klick, Enter oder Leertaste bedienbar.
 * Steht im Lektionstext (nicht in einer demo-island), damit die Suche die Fragen findet.
 */

export function LevelBadge({ level }: { level: Level }) {
  return <span className={`aif-level aif-level-${level.toLowerCase()}`}>{level}</span>;
}

export function QuestionList({ topic }: { topic: TopicId }) {
  const items = QUESTIONS.filter((q) => q.topic === topic);
  return (
    <div className="aif-list">
      {items.map((q) => (
        <details key={q.id} className="aif-q" id={`frage-${q.id}`}>
          <summary>
            <LevelBadge level={q.level} /> {renderInline(q.q)}
          </summary>
          <div className="aif-body">
            {q.code && (
              <pre className="aif-code">
                <code>{q.code}</code>
              </pre>
            )}
            <p className="aif-sub">Das gehört in die Antwort</p>
            <ul className="aif-points">
              {q.points.map((p, i) => (
                <li key={i}>{renderInline(p)}</li>
              ))}
            </ul>
            <div className="aif-follow">
              <p>
                <strong>Typische Nachfrage:</strong> {renderInline(q.follow)}
              </p>
              <p>
                <span className="aif-follow-a">Kurz:</span> {renderInline(q.followAnswer)}
              </p>
            </div>
            <div className="aif-flag">
              <p className="aif-sub">Das solltest du nicht sagen</p>
              <ul>
                {q.flags.map((f, i) => (
                  <li key={i}>{renderInline(f)}</li>
                ))}
              </ul>
            </div>
            <p className="aif-more">
              {q.lessons.length > 1 ? 'Lektionen' : 'Lektion'}: <LessonLinks slugs={q.lessons} />
            </p>
          </div>
        </details>
      ))}
    </div>
  );
}

export default QuestionList;
