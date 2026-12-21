'use client';

// Schritt-für-Schritt-Ausführung eines Codeabschnitts: aktuelle Zeile, Erklärung und je nach Daten
// Call Stack, Scopes, Speicher (Variablen und Objekte), Queues, Ketten, Tabellen und Konsole.
// Die Schritte kommen aus *.steps.ts-Dateien (Format: ./types.ts); scripts/check-js.mjs prüft,
// dass die Konsolenzeilen der Schritte der echten Ausgabe des Codes entsprechen.
import { Fragment, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import type { Step, StepEntry, StepMark, StepScript } from './types';
import '../../../styles/code-stepper.css';

const SPEEDS = { slow: 2600, normal: 1600, fast: 800 } as const;
type Speed = keyof typeof SPEEDS;
const SPEED_LABEL: Record<Speed, [string, string]> = { slow: ['½×', 'langsam'], normal: ['1×', 'normal'], fast: ['2×', 'schnell'] };
const NEXT_SPEED: Record<Speed, Speed> = { slow: 'normal', normal: 'fast', fast: 'slow' };

const markLabel: Record<StepMark, string> = {
  new: 'neu',
  changed: 'geändert',
  tdz: 'TDZ',
  uninitialized: 'nicht initialisiert',
  gone: 'entfernt',
};

/* ---------------------------------------------------------------- Text und Code */

/** Erklärtext: `code` und **fett** */
function rich(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

const KEYWORDS = new Set(
  'await break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield async'.split(' '),
);

/** Kleiner Highlighter für JavaScript (Kommentare, Strings, Zahlen, Schlüsselwörter, Funktionsnamen) */
function highlightLine(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\/\/.*$)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`)|(\b\d[\d_.]*n?\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)|(\s+|[^\sA-Za-z_$\d'"`/]+|\/)/g;
  let k = 0;
  for (const m of line.matchAll(re)) {
    const [t] = m;
    let cls = '';
    if (m[1]) cls = 'tk-com';
    else if (m[2]) cls = 'tk-str';
    else if (m[3]) cls = 'tk-num';
    else if (m[4]) cls = KEYWORDS.has(t) ? 'tk-kw' : 'tk-fn';
    else if (m[5]) cls = KEYWORDS.has(t) ? 'tk-kw' : '';
    out.push(cls ? <span key={k++} className={cls}>{t}</span> : <Fragment key={k++}>{t}</Fragment>);
  }
  return out;
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === 'left' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} />
    </svg>
  );
}

/* ---------------------------------------------------------------- Werte und Referenzen */

function Value({ v, refs }: { v: string; refs: Map<string, number> }) {
  if (v.startsWith('@')) {
    const id = v.slice(1);
    const n = refs.get(id) ?? 0;
    return (
      <span className="cs-ref" data-c={n % 6}>
        <span aria-hidden="true">→ </span>
        {id}
        <span className="sr-only"> (Referenz auf Objekt {id})</span>
      </span>
    );
  }
  return <span className="cs-val">{v}</span>;
}

function Mark({ m }: { m?: StepMark }) {
  return m ? <span className={`cs-mark cs-mark-${m}`}>{markLabel[m]}</span> : null;
}

function Entries({ entries, refs, marks }: { entries: StepEntry[]; refs: Map<string, number>; marks?: (StepMark | undefined)[] }) {
  if (!entries.length) return <p className="cs-empty">keine Einträge</p>;
  return (
    <dl className="cs-entries">
      {entries.map(([k, v], i) => (
        <div key={`${k}-${i}`} data-mark={marks?.[i]}>
          <dt>{k}</dt>
          <dd>
            <Value v={v} refs={refs} />
            <Mark m={marks?.[i]} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Panel({ title, children, wide, memory }: { title: string; children: ReactNode; wide?: boolean; memory?: boolean }) {
  return (
    <section className="cs-panel" data-wide={wide ? 'true' : undefined} data-memory={memory ? 'true' : undefined}>
      <h4 className="cs-panel-title">{title}</h4>
      {children}
    </section>
  );
}

/* ---------------------------------------------------------------- Panels */

function Panels({ step, log, newFrom, refs, title }: { step: Step; log: string[]; newFrom: number; refs: Map<string, number>; title: string }) {
  const consoleRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = consoleRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log.length]);
  const consolePanel = (
    <Panel key="console" title="Konsole" wide={!step.stack}>
      {log.length === 0 ? (
        <p className="cs-empty">noch keine Ausgabe</p>
      ) : (
        <ol className="cs-console" ref={consoleRef}>
          {log.map((l, i) => (
            <li key={i} data-new={i >= newFrom ? 'true' : undefined}>
              {l}
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
  const p: ReactNode[] = [];
  if (step.stack) {
    p.push(
      <Panel key="stack" title="Call Stack">
        {step.stack.length === 0 ? (
          <p className="cs-empty">leer</p>
        ) : (
          <ol className="cs-stack" aria-label="Call Stack, oberster Aufruf zuerst">
            {[...step.stack].reverse().map((f, i) => (
              <li key={`${f.name}-${i}`} data-top={i === 0 ? 'true' : undefined}>
                <p className="cs-frame-name">
                  {f.name}
                  {i === 0 && <span className="cs-tag">läuft</span>}
                </p>
                {f.vars && f.vars.length > 0 && <Entries entries={f.vars} refs={refs} />}
                {f.note && <p className="cs-frame-note">{rich(f.note)}</p>}
              </li>
            ))}
          </ol>
        )}
      </Panel>,
    );
  }
  if (step.stack) p.push(consolePanel);
  if (step.scopes) {
    p.push(
      <Panel key="scopes" title="Scopes" wide>
        <ol className="cs-scopes">
          {step.scopes.map((s) => (
            <li key={s.name} data-active={s.active ? 'true' : undefined}>
              <p className="cs-frame-name">
                {s.name}
                {s.parent && <span className="cs-parent">außen: {s.parent}</span>}
                {s.vars.length === 0 && <span className="cs-parent">(leer)</span>}
              </p>
              {s.vars.length > 0 && <Entries entries={s.vars} refs={refs} marks={s.marks} />}
            </li>
          ))}
        </ol>
      </Panel>,
    );
  }
  if (step.memory) {
    const { bindings, objects = [] } = step.memory;
    p.push(
      <Panel key="memory" title="Speicher (vereinfacht)" wide={objects.length > 0} memory>
        <div className="cs-memory">
          <div>
            <p className="cs-sub">Variablen</p>
            {bindings.length === 0 ? (
              <p className="cs-empty">keine</p>
            ) : (
              <dl className="cs-entries">
                {bindings.map((b, i) => (
                  <div key={`${b.scope ?? ''}${b.name}-${i}`} data-mark={b.mark}>
                    <dt>
                      {b.name}
                      {b.scope && <span className="cs-scope-tag">{b.scope}</span>}
                    </dt>
                    <dd>
                      <Value v={b.value} refs={refs} />
                      <Mark m={b.mark} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {objects.length > 0 && (
            <div>
              <p className="cs-sub">Objekte</p>
              <ul className="cs-objects">
                {objects.map((o) => (
                  <li key={o.id} className="cs-object" data-c={(refs.get(o.id) ?? 0) % 6} data-unreachable={o.unreachable ? 'true' : undefined} data-mark={o.mark}>
                    <p className="cs-object-head">
                      <span className="cs-object-id">{o.id}</span>
                      {o.label && <span className="cs-object-label">{o.label}</span>}
                      {o.unreachable && o.mark !== 'gone' && <span className="cs-tag cs-tag-muted">nicht erreichbar</span>}
                      <Mark m={o.mark} />
                    </p>
                    {o.props && o.props.length > 0 && <Entries entries={o.props} refs={refs} />}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Panel>,
    );
  }
  if (step.chain) {
    const c = step.chain;
    p.push(
      <Panel key="chain" title={c.caption} wide>
        <ol className="cs-chain">
          {c.items.map((it, i) => (
            <li key={`${it.label}-${i}`}>
              {i > 0 && <p className="cs-link">↓ [[Prototype]]</p>}
              <div className="cs-chain-box" data-active={it.active ? 'true' : undefined}>
                <p className="cs-frame-name">{it.label}</p>
                {it.props && it.props.length > 0 && <Entries entries={it.props} refs={refs} />}
              </div>
            </li>
          ))}
          {c.end && (
            <li>
              <p className="cs-link">↓ [[Prototype]]</p>
              <p className="cs-chain-end">{c.end}</p>
            </li>
          )}
        </ol>
      </Panel>,
    );
  }
  if (step.queues) {
    p.push(
      <Panel key="queues" title="Warteschlangen" wide>
        <div className="cs-queues">
          {step.queues.map((q) => (
            <div key={q.name} className="cs-queue">
              <p className="cs-sub">{q.name}</p>
              {q.items.length === 0 ? (
                <p className="cs-empty">leer</p>
              ) : (
                <ol aria-label={q.name}>
                  {q.items.map((it, i) => (
                    <li key={`${it}-${i}`}>{rich(it)}</li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>
      </Panel>,
    );
  }
  if (step.table) {
    const t = step.table;
    p.push(
      <Panel key="table" title={t.caption} wide>
        <div className="cs-table-wrap" tabIndex={0} role="region" aria-label={`${t.caption} (${title})`}>
          <table className="cs-table">
            <thead>
              <tr>
                {t.columns.map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r, i) => (
                <tr key={i} data-current={i === t.current ? 'true' : undefined}>
                  {r.map((cell, j) => (
                    <td key={j}>{rich(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>,
    );
  }
  if (!step.stack) p.push(consolePanel);
  return <div className="cs-panels">{p}</div>;
}

/* ---------------------------------------------------------------- Stepper */

export function CodeStepper({ script }: { script: StepScript }) {
  const id = useId();
  const { steps } = script;
  const last = steps.length - 1;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const codeRef = useRef<HTMLPreElement>(null);
  const step = steps[i];

  const lines = useMemo(() => script.code.split('\n'), [script.code]);
  const current = new Set(step.line === undefined ? [] : ([] as number[]).concat(step.line));
  const log = useMemo(() => steps.slice(0, i + 1).flatMap((s) => s.log ?? []), [steps, i]);
  const newFrom = log.length - (step.log?.length ?? 0);

  // Farben für Objekte: Reihenfolge des ersten Auftretens über alle Schritte (stabil beim Blättern)
  const refs = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of steps) for (const o of s.memory?.objects ?? []) if (!m.has(o.id)) m.set(o.id, m.size);
    return m;
  }, [steps]);

  useEffect(() => {
    if (!playing) return;
    if (i >= last) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setI((n) => Math.min(n + 1, last)), SPEEDS[speed]);
    return () => window.clearTimeout(t);
  }, [playing, i, last, speed]);

  // Aktuelle Zeile im Codefenster sichtbar halten, ohne die Seite zu scrollen
  useEffect(() => {
    const pre = codeRef.current;
    const first = Math.min(...current);
    if (!pre || !Number.isFinite(first)) return;
    const el = pre.querySelector<HTMLElement>(`[data-ln="${first}"]`);
    if (!el) return;
    const top = el.offsetTop - pre.offsetTop;
    if (top < pre.scrollTop || top + el.offsetHeight > pre.scrollTop + pre.clientHeight) pre.scrollTop = Math.max(0, top - 24);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  const go = (d: number) => {
    setPlaying(false);
    setI((n) => Math.max(0, Math.min(last, n + d)));
  };
  const reset = () => {
    setPlaying(false);
    setI(0);
  };
  const toggle = () => {
    if (i >= last) setI(0);
    setPlaying((p) => !p);
  };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag !== 'BUTTON' && e.target !== e.currentTarget) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    }
  };

  return (
    <section className="gb cs not-prose" aria-labelledby={`${id}-t`} data-pagefind-ignore onKeyDown={onKey}>
      <header className="gb-head cs-head">
        <h3 id={`${id}-t`} className="gb-title">
          {script.title}
          <span className="sr-only"> (Schritt für Schritt)</span>
        </h3>
        {script.note && (
          <details className="cs-note">
            <summary>Vereinfachtes Modell</summary>
            <p>{rich(script.note)}</p>
          </details>
        )}
      </header>

      <div className="cs-main">
        <div className="cs-left">
          <pre ref={codeRef} className="cs-code" tabIndex={0} aria-label="Code">
            <code>
              {lines.map((l, n) => {
                const ln = n + 1;
                const on = current.has(ln);
                return (
                  <span key={n} className="cs-line" data-ln={ln} data-current={on ? 'true' : undefined}>
                    <span className="cs-ln" aria-hidden="true">
                      {ln}
                    </span>
                    {highlightLine(l)}
                    {on && <span className="sr-only"> (aktuelle Zeile)</span>}
                    {'\n'}
                  </span>
                );
              })}
            </code>
          </pre>

          <div className="cs-controls" role="group" aria-label="Ausführung steuern">
            <button type="button" className="btn btn-ghost cs-btn" aria-disabled={i === 0} onClick={() => go(-1)} title="Zurück (Pfeil links)">
              <Chevron dir="left" />
              <span className="sr-only">Zurück</span>
            </button>
            <button type="button" className="btn btn-primary cs-btn" onClick={toggle} title={playing ? 'Pause' : 'Abspielen'}>
              <Icon name={playing ? 'pause' : 'play'} size={16} className="fill-current" />
              <span className="sr-only">{playing ? 'Pause' : i >= last ? 'Von vorn abspielen' : 'Abspielen'}</span>
            </button>
            <button type="button" className="btn btn-ghost cs-btn" aria-disabled={i === last} onClick={() => go(1)} title="Weiter (Pfeil rechts)">
              <Chevron dir="right" />
              <span className="sr-only">Weiter</span>
            </button>
            <button type="button" className="btn btn-ghost cs-btn" onClick={reset} title="Zurücksetzen">
              <Icon name="reset" size={16} />
              <span className="sr-only">Zurücksetzen</span>
            </button>
            <button type="button" className="btn btn-ghost cs-btn cs-speed" onClick={() => setSpeed(NEXT_SPEED[speed])} title="Tempo ändern">
              <span aria-hidden="true">{SPEED_LABEL[speed][0]}</span>
              <span className="sr-only">Tempo: {SPEED_LABEL[speed][1]}, ändern</span>
            </button>
            <p className="cs-pos" aria-hidden="true">
              {i + 1} / {steps.length}
            </p>
          </div>

          <div className="cs-explain" aria-live="polite">
            <span className="sr-only">
              Schritt {i + 1} von {steps.length}
              {current.size > 0 && <>, Zeile {[...current].join(', ')}</>}:{' '}
            </span>
            {i === 0 && script.task && <p className="cs-task">{rich(script.task)}</p>}
            <p>{rich(step.text)}</p>
          </div>
        </div>

        <Panels step={step} log={log} newFrom={newFrom} refs={refs} title={script.title} />
      </div>

    </section>
  );
}

export default CodeStepper;
