'use client';

import { useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import { LEVELS, QUESTIONS, TOPICS, type Level, type TopicId } from './questions';
import { LessonLinks, renderInline } from './inline';
import { LevelBadge } from './QuestionList';
import '../../../../styles/demos/a11y-interviewfragen.css';

/*
 * Zwei kleine Playgrounds für accessibility/a11y-interviewfragen. Präfix: aif-
 * 1. Fragen-Trainer: nach Bereich und Stufe filtern, Frage lesen, „Antwort zeigen“ klappt die Kernpunkte auf.
 *    „kann ich“ / „üben“ steht nur im Zustand der Komponente: nichts wird gespeichert, keine Punkte.
 * 2. Code-Review: Zeilen eines Snippets ankreuzen, dann auflösen. Der Code wird nur als Text gezeigt,
 *    nichts davon wird gerendert oder ausgeführt.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="aif-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Fragen-Trainer                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Mark = 'offen' | 'kann' | 'ueben';
type TopicFilter = 'alle' | TopicId;
type LevelFilter = 'alle' | Level;

const TOPIC_OPTIONS = [{ value: 'alle', label: 'Alle Bereiche' }, ...TOPICS.map((t) => ({ value: t.id, label: t.label }))] as { value: TopicFilter; label: string }[];
const LEVEL_OPTIONS = [{ value: 'alle', label: 'Alle Stufen' }, ...LEVELS.map((l) => ({ value: l, label: l }))] as { value: LevelFilter; label: string }[];
const MARK_OPTIONS = [
  { value: 'offen', label: 'offen' },
  { value: 'kann', label: 'kann ich' },
  { value: 'ueben', label: 'üben' },
] as const;

export function QuestionTrainer() {
  const [topic, setTopic] = useState<TopicFilter>('alle');
  const [level, setLevel] = useState<LevelFilter>('alle');
  const [onlyPractice, setOnlyPractice] = useState(false);
  // Beim Einschalten von „Nur üben“ festgehaltene Liste: Wer dann „kann ich“ wählt, verliert die Frage nicht unter dem Fokus.
  const [practiceIds, setPracticeIds] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const answerId = useId();

  const list = QUESTIONS.filter(
    (q) => (topic === 'alle' || q.topic === topic) && (level === 'alle' || q.level === level) && (!onlyPractice || practiceIds.includes(q.id)),
  );
  const i = Math.min(index, Math.max(0, list.length - 1));
  const q = list[i];
  const topicLabel = q ? TOPICS.find((t) => t.id === q.topic)?.label : '';
  const practiceCount = Object.values(marks).filter((m) => m === 'ueben').length;

  const go = (next: number) => {
    setIndex(next);
    setOpen(false);
  };
  const filter = (fn: () => void) => {
    fn();
    setIndex(0);
    setOpen(false);
  };

  return (
    <Mini>
      <Playground
        title="Fragen-Trainer"
        task={<>Frage laut beantworten, dann aufklappen. Markierungen werden nicht gespeichert.</>}
        controls={
          <>
            <div className="aif-filters">
              <Select label="Bereich" value={topic} options={TOPIC_OPTIONS} onChange={(v) => filter(() => setTopic(v))} />
              <Select label="Stufe" value={level} options={LEVEL_OPTIONS} onChange={(v) => filter(() => setLevel(v))} />
            </div>
            <Toggle
              label={`Nur Fragen mit „üben“ (${practiceCount})`}
              checked={onlyPractice}
              onChange={(v) =>
                filter(() => {
                  setOnlyPractice(v);
                  setPracticeIds(Object.keys(marks).filter((k) => marks[k] === 'ueben'));
                })
              }
            />
          </>
        }
        previewLabel="Frage"
        preview={
          <div className="aif-card">
            <div className="aif-card-head" aria-live="polite" aria-atomic="true">
              {q ? (
                <>
                  <p className="aif-count">
                    Frage {i + 1} von {list.length} · {topicLabel}
                  </p>
                  <p className="aif-card-q">
                    <LevelBadge level={q.level} /> {renderInline(q.q)}
                  </p>
                </>
              ) : (
                <p className="aif-card-q">{onlyPractice ? 'Noch keine Frage mit „üben“ markiert.' : 'Keine Frage passt zu dieser Auswahl.'}</p>
              )}
            </div>
            {q?.code && (
              <pre className="aif-card-code">
                <code>{q.code}</code>
              </pre>
            )}
            {q && (
              <>
                <div className="aif-card-nav">
                  <button type="button" className="aif-btn aif-btn-icon" onClick={() => go((i - 1 + list.length) % list.length)} aria-label="Vorherige Frage">
                    <span aria-hidden="true">←</span>
                  </button>
                  <button type="button" className="aif-btn aif-btn-main" aria-expanded={open} aria-controls={answerId} onClick={() => setOpen((o) => !o)}>
                    Antwort zeigen <span className="aif-chev" aria-hidden="true" />
                  </button>
                  <button type="button" className="aif-btn aif-btn-icon" onClick={() => go((i + 1) % list.length)} aria-label="Nächste Frage">
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
                <div id={answerId} className="aif-answer" hidden={!open} role="region" aria-label="Antwort" tabIndex={0}>
                  <ul>
                    {q.points.map((p, n) => (
                      <li key={n}>{renderInline(p)}</li>
                    ))}
                  </ul>
                  <p className="aif-answer-more">
                    Mehr: <LessonLinks slugs={q.lessons} />
                  </p>
                </div>
                <div className="aif-mark">
                  <Segmented
                    label="Deine Einschätzung"
                    value={marks[q.id] ?? 'offen'}
                    options={MARK_OPTIONS}
                    onChange={(v) => setMarks((m) => ({ ...m, [q.id]: v }))}
                  />
                </div>
              </>
            )}
          </div>
        }
        onReset={() => {
          setTopic('alle');
          setLevel('alle');
          setOnlyPractice(false);
          setPracticeIds([]);
          setMarks({});
          go(0);
        }}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Code-Review                                                                              */
/* ------------------------------------------------------------------------------------------ */

type SnippetId = 'karte' | 'login';

interface Snippet {
  lines: string[];
  /** Zeilennummer (ab 1) -> Erklärung. Nur Zeilen mit Fehler. */
  bugs: Record<number, string>;
}

const SNIPPETS: Record<SnippetId, Snippet> = {
  karte: {
    lines: [
      '<article class="card">',
      '  <img src="schuh.jpg">',
      '  <h3>Laufschuh Pace</h3>',
      '  <button class="fav">',
      '    <svg aria-hidden="true">…</svg>',
      '  </button>',
      '  <div onclick="buy()">Kaufen</div>',
      '</article>',
    ],
    bugs: {
      2: 'Kein `alt` (F65). Als Deko: `alt=""`.',
      4: 'Button ohne Namen (4.1.2): `aria-label="Merken"`.',
      7: '`div` mit Klick: kein Tab-Stopp. Besser `<button>`.',
    },
  },
  login: {
    lines: ['<form>', '  <input placeholder="E-Mail">', '  <label>Passwort</label>', '  <input type="password"', '    onpaste="return false">', '  <button>Anmelden</button>', '</form>'],
    bugs: {
      2: 'Placeholder statt Label, verschwindet beim Tippen.',
      3: 'Label ohne `for`: Passwortfeld ohne Namen.',
      5: 'Einfügen gesperrt, stört Passwortmanager (3.3.8).',
    },
  },
};

const SNIPPET_OPTIONS = [
  { value: 'karte', label: 'Karte' },
  { value: 'login', label: 'Login' },
] as const;

export function CodeReviewPlayground() {
  const [snippetId, setSnippetId] = useState<SnippetId>('karte');
  const [picked, setPicked] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const snippet = SNIPPETS[snippetId];
  const bugLines = Object.keys(snippet.bugs).map(Number);

  const toggle = (n: number) => setPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]));
  const choose = (id: SnippetId) => {
    setSnippetId(id);
    setPicked([]);
    setShown(false);
  };

  const status = (n: number) => {
    const isBug = bugLines.includes(n);
    const isPicked = picked.includes(n);
    if (isBug && isPicked) return { cls: 'aif-hit', sign: '✓', text: 'Fehler, erkannt' };
    if (isBug) return { cls: 'aif-miss', sign: '!', text: 'Fehler, übersehen' };
    if (isPicked) return { cls: 'aif-extra', sign: '–', text: 'kein Fehler' };
    return null;
  };

  return (
    <Mini>
      <div className="aif-mini-review">
        <Playground
          title="Code-Review"
          task={<>Zeilen mit Problem ankreuzen, dann auflösen. Je drei Fehler. Danach heißt ✓ erkannt, ! übersehen, – kein Fehler.</>}
          controls={
            <div className="aif-review-controls">
              <Segmented label="Snippet" value={snippetId} options={SNIPPET_OPTIONS} onChange={choose} />
              <button type="button" className="aif-btn aif-btn-main" onClick={() => setShown(true)}>
                Auflösen
              </button>
            </div>
          }
          previewLabel="Code"
          preview={
            <div className="aif-review">
              <fieldset className="aif-lines">
                <legend className="sr-only">Zeilen mit Fehler auswählen</legend>
                {snippet.lines.map((line, idx) => {
                  const n = idx + 1;
                  const st = shown ? status(n) : null;
                  return (
                    <label key={`${snippetId}-${n}`} className={`aif-line ${st?.cls ?? ''}`}>
                      <input type="checkbox" checked={picked.includes(n)} onChange={() => toggle(n)} />
                      <span className="aif-ln" aria-hidden="true">
                        {n}
                      </span>
                      <span className="sr-only">Zeile {n}: </span>
                      <code className="aif-src">{line}</code>
                      <span className="aif-sign" aria-hidden="true">
                        {st?.sign ?? ''}
                      </span>
                      {st && <span className="sr-only">, {st.text}</span>}
                    </label>
                  );
                })}
              </fieldset>
              <p className="sr-only" role="status">
                {shown ? 'Aufgelöst. Die Erklärungen stehen unter dem Code.' : ''}
              </p>
            </div>
          }
          result={
            shown ? (
              <ul className="aif-explain">
                  {bugLines.map((n) => (
                    <li key={n}>
                      <strong>
                        <span aria-hidden="true">{picked.includes(n) ? '✓' : '!'} </span>Zeile {n}
                        <span className="sr-only">{picked.includes(n) ? ', erkannt' : ', übersehen'}</span>:
                      </strong>{' '}
                      {renderInline(snippet.bugs[n])}
                    </li>
                  ))}
                </ul>
            ) : undefined
          }
          onReset={() => choose('karte')}
        />
      </div>
    </Mini>
  );
}
