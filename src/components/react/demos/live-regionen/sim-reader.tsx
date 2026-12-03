'use client';

import { useCallback, useEffect, useReducer, useRef, type RefObject } from 'react';
import { Icon } from '../../Icon';

/*
 * Ein simulierter Screenreader für die Demos dieser Lektion.
 * Er „spricht“ nicht wirklich, sondern zeigt Ansagen sichtbar in einem Log.
 * Das Log hat aria-live="off", damit echte Screenreader nichts doppelt vorlesen.
 * Bewusst vereinfacht: Echte Screenreader gehen mit Warteschlangen unterschiedlich um.
 */

export type Priority = 'polite' | 'assertive';
type Kind = 'reading' | 'message';

interface Utterance {
  id: number;
  text: string;
  priority: Priority;
  kind: Kind;
}

export type LogKind = 'action' | 'change' | 'speech' | 'interrupted' | 'silent' | 'missed';

interface LogEntry {
  id: number;
  at: number;
  kind: LogKind;
  text: string;
  priority?: Priority;
}

interface Speaking {
  u: Utterance;
  duration: number;
}

interface State {
  current: Speaking | null;
  queue: Utterance[];
  log: LogEntry[];
  t0: number | null;
  nextId: number;
}

type Action =
  | { type: 'log'; kind: LogKind; text: string; priority?: Priority; now: number }
  | { type: 'say'; text: string; priority: Priority; kind: Kind; now: number }
  | { type: 'done'; id: number; now: number }
  | { type: 'reset' };

const INITIAL: State = { current: null, queue: [], log: [], t0: null, nextId: 1 };
const MAX_LOG = 14;

/** Grobe Sprechdauer: etwa 18 Zeichen pro Sekunde */
const durationOf = (text: string) => Math.min(7000, Math.max(1300, text.length * 55));

function addLog(s: State, kind: LogKind, text: string, now: number, priority?: Priority): State {
  const t0 = s.t0 ?? now;
  const entry: LogEntry = { id: s.nextId, at: now - t0, kind, text, priority };
  return { ...s, t0, nextId: s.nextId + 1, log: [...s.log, entry].slice(-MAX_LOG) };
}

function start(s: State, u: Utterance, now: number): State {
  const next = addLog(s, 'speech', u.text, now, u.priority);
  return { ...next, current: { u, duration: durationOf(u.text) } };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'log':
      return addLog(s, a.kind, a.text, a.now, a.priority);
    case 'say': {
      const u: Utterance = { id: s.nextId, text: a.text, priority: a.priority, kind: a.kind };
      const base = { ...s, nextId: s.nextId + 1 };
      if (a.priority === 'assertive') {
        // Bestimmt: Was gerade gesprochen wird, bricht ab. Die Warteschlange bleibt (vereinfacht).
        const cut = base.current ? addLog(base, 'interrupted', base.current.u.text, a.now) : base;
        return start(cut, u, a.now);
      }
      // Höflich: sofort, wenn still. Sonst hinten anstellen.
      if (!base.current) return start(base, u, a.now);
      return { ...base, queue: [...base.queue, u] };
    }
    case 'done': {
      if (!s.current || s.current.u.id !== a.id) return s;
      const [next, ...rest] = s.queue;
      const idle = { ...s, current: null, queue: rest };
      return next ? start(idle, next, a.now) : idle;
    }
    case 'reset':
      return INITIAL;
  }
}

export function useSimReader() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const silenceTimer = useRef<number | undefined>(undefined);

  // Wenn die aktuelle Ansage „fertig gesprochen“ ist, kommt die nächste dran
  useEffect(() => {
    if (!state.current) return;
    const { id } = state.current.u;
    const t = window.setTimeout(() => dispatch({ type: 'done', id, now: performance.now() }), state.current.duration);
    return () => window.clearTimeout(t);
  }, [state.current]);

  useEffect(() => () => window.clearTimeout(silenceTimer.current), []);

  const say = useCallback((text: string, priority: Priority = 'polite', kind: Kind = 'message') => {
    window.clearTimeout(silenceTimer.current);
    dispatch({ type: 'say', text, priority, kind, now: performance.now() });
  }, []);

  const note = useCallback((kind: LogKind, text: string) => {
    dispatch({ type: 'log', kind, text, now: performance.now() });
  }, []);

  /** Eine Nutzeraktion. Kommt danach keine Ansage, wird „Stille“ protokolliert. */
  const action = useCallback((text: string) => {
    dispatch({ type: 'log', kind: 'action', text, now: performance.now() });
    window.clearTimeout(silenceTimer.current);
    silenceTimer.current = window.setTimeout(() => {
      dispatch({ type: 'log', kind: 'silent', text: 'Der Screenreader sagt nichts.', now: performance.now() });
    }, 900);
  }, []);

  const reset = useCallback(() => {
    window.clearTimeout(silenceTimer.current);
    dispatch({ type: 'reset' });
  }, []);

  return { state, say, note, action, reset };
}

export type SimReader = ReturnType<typeof useSimReader>;

/* ---------------------------------------------------------------- Live-Regionen beobachten */

const LIVE = '[aria-live], [role="status"], [role="alert"], [role="log"], [data-sim-live]';

function politeness(el: Element): Priority | 'off' {
  const live = el.getAttribute('aria-live') ?? el.getAttribute('data-sim-live');
  if (live === 'assertive' || live === 'polite' || live === 'off') return live;
  return el.getAttribute('role') === 'alert' ? 'assertive' : 'polite';
}

/** Wie die Region im Code heißt, für das Log */
export function describeRegion(el: Element): string {
  const label = el.getAttribute('data-sim-label');
  if (label) return label;
  const role = el.getAttribute('role');
  if (role) return `role="${role}"`;
  return `aria-live="${el.getAttribute('aria-live') ?? 'polite'}"`;
}

/** Sichtbarer Text ohne aria-hidden-Teile */
function spokenText(el: Element): string {
  let out = '';
  el.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? '';
    else if (n instanceof Element && n.getAttribute('aria-hidden') !== 'true') out += ` ${spokenText(n)} `;
  });
  return out.replace(/\s+/g, ' ').trim();
}

interface ObserverHandlers {
  /** Eine Region, die schon da war, hat neuen Inhalt */
  onChange: (region: Element, text: string, priority: Priority) => void;
  /** Eine Region kam samt Inhalt neu ins DOM */
  onInserted?: (region: Element, text: string) => void;
}

/**
 * Beobachtet einen Bereich und bildet die wichtigste Regel nach:
 * Angesagt wird eine Änderung in einer Region, die vorher schon da war.
 */
export function useLiveRegionObserver(rootRef: RefObject<HTMLElement | null>, handlers: ObserverHandlers) {
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mo = new MutationObserver((records) => {
      const inserted = new Set<Element>();
      for (const r of records) {
        r.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.matches(LIVE)) inserted.add(n);
          n.querySelectorAll(LIVE).forEach((x) => inserted.add(x));
        });
      }
      const changed = new Set<Element>();
      for (const r of records) {
        const el = r.target instanceof Element ? r.target : r.target.parentElement;
        const region = el?.closest(LIVE);
        if (!region || !root.contains(region)) continue;
        if ([...inserted].some((i) => i === region || i.contains(region))) continue;
        changed.add(region);
      }
      inserted.forEach((region) => {
        const text = spokenText(region);
        if (text && politeness(region) !== 'off') ref.current.onInserted?.(region, text);
      });
      changed.forEach((region) => {
        const p = politeness(region);
        const text = spokenText(region);
        if (p !== 'off' && text) ref.current.onChange(region, text, p);
      });
    });
    mo.observe(root, { subtree: true, childList: true, characterData: true });
    return () => mo.disconnect();
  }, [rootRef]);
}

/* ---------------------------------------------------------------- Anzeige */

const KIND_LABEL: Record<LogKind, string> = {
  action: 'Aktion',
  change: 'DOM',
  speech: 'Ansage',
  interrupted: 'Abgebrochen',
  silent: 'Stille',
  missed: 'Keine Ansage',
};

const PRIORITY_LABEL: Record<Priority, string> = { polite: 'höflich', assertive: 'sofort' };

const fmt = (ms: number) => `+${(ms / 1000).toFixed(1).replace('.', ',')} s`;

interface PanelProps {
  reader: SimReader;
  /** Warteschlange anzeigen (für die polite/assertive-Demo) */
  showQueue?: boolean;
  emptyHint?: string;
}

export function SimReaderPanel({ reader, showQueue = false, emptyHint }: PanelProps) {
  const { state } = reader;
  const cur = state.current;
  return (
    <div className="lr-reader" aria-live="off">
      <p className="lr-reader-title">
        <Icon name="speaker" size={16} /> Simulierter Screenreader
      </p>

      <div className="lr-now" data-speaking={cur ? cur.u.priority : undefined}>
        <span className="lr-now-label">{cur ? `Spricht gerade (${PRIORITY_LABEL[cur.u.priority]})` : 'Spricht gerade'}</span>
        <span className="lr-now-text">{cur ? `„${cur.u.text}“` : 'nichts'}</span>
        <span className="lr-bar" aria-hidden="true">
          {cur && <span key={cur.u.id} className="lr-bar-fill" style={{ animationDuration: `${cur.duration}ms` }} />}
        </span>
      </div>

      {showQueue && (
        <div className="lr-queue">
          <p className="lr-sub">Warteschlange</p>
          {state.queue.length === 0 ? (
            <p className="lr-muted">leer</p>
          ) : (
            <ol className="lr-queue-list">
              {state.queue.map((u) => (
                <li key={u.id}>
                  <span className="lr-tag" data-priority={u.priority}>
                    {u.kind === 'reading' ? 'Lesen' : PRIORITY_LABEL[u.priority]}
                  </span>
                  {u.text}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      <p className="lr-sub">Verlauf</p>
      {state.log.length === 0 ? (
        <p className="lr-muted">{emptyHint ?? 'Noch nichts passiert.'}</p>
      ) : (
        <ol className="lr-log">
          {state.log.map((e) => (
            <li key={e.id} data-kind={e.kind}>
              <span className="lr-time">{fmt(e.at)}</span>
              <span className="lr-kind">
                {KIND_LABEL[e.kind]}
                {e.kind === 'speech' && e.priority ? `, ${PRIORITY_LABEL[e.priority]}` : ''}
              </span>
              <span className="lr-entry">{e.kind === 'speech' || e.kind === 'interrupted' ? `„${e.text}“` : e.text}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="lr-foot">
        Nur eine Simulation. Diese Anzeige ist absichtlich keine Live-Region (<code>aria-live="off"</code>), damit dein
        echter Screenreader nichts doppelt vorliest.
      </p>
    </div>
  );
}
