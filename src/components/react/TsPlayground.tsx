'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { checkTs, downloadLabel, type TsCheckResult, type TsDiagnostic } from './ts-playground/client';
import { TS_RUNTIME } from './ts-playground/runtime-info.generated';
import '../../styles/demos/ts-playground.css';

/**
 * TypeScript-Code zeigen und auf Wunsch mit dem echten Compiler im Browser prüfen.
 * Anleitung für Lektionen: docs/TS-PLAYGROUND.md
 *
 * - Vor dem Start nur ein <pre>. Erst „Live prüfen“ lädt TypeScript (ca. 1,4 MB gzip, einmal pro Seite)
 *   in einen Web Worker. Der Code wird dort nur geprüft und übersetzt, nie ausgeführt.
 * - `//    ^?` unter einem Bezeichner zeigt dessen Typ (wie Twoslash).
 * - Geprüft wird mit TypeScript 6.0 (letzte Version mit JavaScript-API). TypeScript 7.0 (nativer
 *   Go-Compiler) hat laut TypeScript-Team eine Typprüfung, die „structurally identical“ zu 6.0 ist:
 *   Code, der mit 6.0 (Option `stableTypeOrdering` an, wie hier) fehlerfrei kompiliert, soll mit 7.0
 *   identisch kompilieren. Quelle: https://devblogs.microsoft.com/typescript/announcing-typescript-7-0-beta/
 *   Lektionen sollten trotzdem nicht behaupten, die Anzeige komme von TypeScript 7.
 */
export interface TsPlaygroundProps {
  /** Der TypeScript-Code. Gemeinsame Einrückung und Leerzeilen am Anfang/Ende werden entfernt. */
  code: string;
  /** Überschrift über dem Playground (h3) */
  title?: string;
  /** Zusätzlicher Tab „JavaScript-Ausgabe“ mit dem erzeugten JavaScript (Type Erasure zeigen) */
  showJs?: boolean;
  /** Überschreibt einzelne Standardoptionen, im tsconfig-Format, z. B. `{ strictNullChecks: false }` */
  compilerOptions?: Record<string, unknown>;
  /** 'dom' (Standard): DOM-Typen wie `document` sind bekannt. 'none': nur ECMAScript, lädt weniger. */
  libs?: 'dom' | 'none';
}

type Phase = 'idle' | 'loading' | 'ready' | 'error';

/** Leerzeilen am Rand und gemeinsame Einrückung entfernen (Code aus MDX-Template-Strings) */
function normalize(code: string): string {
  const lines = code.replace(/\r\n?/g, '\n').replace(/^\s*\n/, '').replace(/\s+$/, '').split('\n');
  const indents = lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)![0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join('\n');
}

/* ---------------------------------------------------------------- kleiner Highlighter für das <pre> */
const KEYWORDS =
  'abstract as asserts async await break case catch class const constructor continue declare default delete do else enum export extends false finally for from function get if implements import in infer instanceof interface is keyof let namespace new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined unique using var void while yield';
const TYPES = 'any bigint boolean never number object string symbol unknown';
const TOKEN = new RegExp(
  [
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\`(?:\\.|[^\`\\])*\`)`,
    String.raw`\b(${KEYWORDS.split(' ').join('|')})\b`,
    String.raw`\b(${TYPES.split(' ').join('|')}|[A-Z][\w$]*)\b`,
    String.raw`\b(\d[\d_]*(?:\.\d+)?n?)\b`,
    String.raw`([A-Za-z_$][\w$]*)(?=\s*\()`,
  ].join('|'),
  'g',
);
const TOKEN_CLASS = ['tk-com', 'tk-str', 'tk-kw', 'tk-type', 'tk-num', 'tk-fn'];

function highlightTs(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of code.matchAll(TOKEN)) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const group = m.slice(1).findIndex((g) => g !== undefined);
    out.push(
      <span key={m.index} className={TOKEN_CLASS[group]}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  out.push(code.slice(last));
  return out;
}

const CATEGORY_LABEL: Record<TsDiagnostic['category'], string> = {
  error: 'Fehler',
  warning: 'Warnung',
  suggestion: 'Hinweis',
  message: 'Hinweis',
};

function summaryText(r: TsCheckResult): string {
  const errors = r.diagnostics.filter((d) => d.category === 'error').length;
  return errors === 0 ? 'Keine Fehler' : `${errors} Fehler`;
}

/** Live-Prüfung mit dem echten TypeScript-Compiler (lädt erst auf Knopfdruck). */
export function TsPlayground({ code: rawCode, title, showJs = false, compilerOptions, libs = 'dom' }: TsPlaygroundProps) {
  const initial = useMemo(() => normalize(rawCode), [rawCode]);
  const optionsKey = JSON.stringify(compilerOptions ?? {});
  const id = useId();
  const [phase, setPhase] = useState<Phase>('idle');
  const [code, setCode] = useState(initial);
  const [result, setResult] = useState<TsCheckResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'check' | 'js'>('check');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const latest = useRef({ code, libs, optionsKey, showJs });
  latest.current = { code, libs, optionsKey, showJs };
  const running = useRef(false);
  const queued = useRef(false);
  const sentCode = useRef<string | null>(null);
  const focusOnReady = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Nur eine Anfrage pro Playground gleichzeitig; Änderungen währenddessen werden danach geprüft
  const runCheck = async () => {
    if (running.current) {
      queued.current = true;
      return;
    }
    running.current = true;
    setChecking(true);
    try {
      do {
        queued.current = false;
        const req = latest.current;
        sentCode.current = req.code;
        const r = await checkTs({
          code: req.code,
          libs: req.libs,
          compilerOptions: JSON.parse(req.optionsKey) as Record<string, unknown>,
          emitJs: req.showJs,
        });
        if (!alive.current) return;
        setResult(r);
        setError(null);
        setPhase('ready');
      } while (queued.current);
    } catch (err) {
      if (!alive.current) return;
      setError(err instanceof Error ? err.message : String(err));
      setPhase((p) => (p === 'loading' ? 'error' : p));
    } finally {
      running.current = false;
      if (alive.current) setChecking(false);
    }
  };

  // Nach Änderungen kurz warten, dann neu prüfen
  useEffect(() => {
    if (phase !== 'ready' || code === sentCode.current) return;
    const t = window.setTimeout(runCheck, 400);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, phase]);

  // Nach dem Laden in den Editor springen (der Start-Button verschwindet)
  useEffect(() => {
    if (phase === 'ready' && focusOnReady.current) {
      focusOnReady.current = false;
      textareaRef.current?.focus();
    }
  }, [phase]);

  const activate = () => {
    if (phase === 'loading') return;
    focusOnReady.current = true;
    setPhase('loading');
    setError(null);
    void runCheck();
  };

  const reset = () => {
    setCode(initial);
  };

  /** Klick auf „Zeile 3:7“: Stelle im Editor markieren */
  const showInEditor = (d: TsDiagnostic) => {
    const ta = textareaRef.current;
    if (!ta || d.start === undefined) return;
    ta.focus();
    ta.setSelectionRange(d.start, d.start + Math.max(d.length ?? 0, 1));
    const lineHeight = parseFloat(getComputedStyle(ta).lineHeight) || 20;
    ta.scrollTop = Math.max(0, ((d.line ?? 1) - 3) * lineHeight);
  };

  const errors = result?.diagnostics.filter((d) => d.category === 'error').length ?? 0;
  const lineCount = code.split('\n').length;
  const overrides = Object.entries(compilerOptions ?? {});
  const titleId = `${id}-title`;
  // Ohne Titel folgen die Zwischenüberschriften direkt auf das h2 der Lektion
  const Sub = title ? 'h4' : 'h3';
  const isLive = phase === 'ready' || (phase === 'error' && result !== null);

  /* ------------------------------------------------------------ Tabs (nur mit showJs) */
  const tabs = [
    { id: 'check' as const, label: 'Prüfung' },
    { id: 'js' as const, label: 'JavaScript-Ausgabe' },
  ];
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = tabs.findIndex((t) => t.id === tab);
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(tabs[next].id);
    document.getElementById(`${id}-tab-${tabs[next].id}`)?.focus();
  };

  const checkPanel = result && (
    <div className="tsp-results">
      {result.diagnostics.length > 0 && (
        <>
          <Sub className="tsp-sub">Meldungen des Compilers</Sub>
          <ul className="tsp-diags">
            {result.diagnostics.map((d, i) => (
              <li key={i} className="tsp-diag" data-cat={d.category}>
                <Icon name={d.category === 'error' ? 'cross' : 'info'} size={16} strokeWidth={2.4} className="tsp-diag-icon" />
                <div className="tsp-diag-body">
                  <p className="tsp-diag-head">
                    <strong>{CATEGORY_LABEL[d.category]}</strong> <code>TS{d.code}</code>
                    {d.line !== undefined && (
                      <>
                        {' · '}
                        <button type="button" className="tsp-pos" onClick={() => showInEditor(d)}>
                          Zeile {d.line}:{d.col}
                          <span className="sr-only">, im Code markieren</span>
                        </button>
                      </>
                    )}
                  </p>
                  <p className="tsp-msg" lang="en">
                    {d.message}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {result.queries.length > 0 && (
        <>
          <Sub className="tsp-sub">Typen an den Stellen mit ^?</Sub>
          <ul className="tsp-queries">
            {result.queries.map((q) => (
              <li key={q.line}>
                <span className="tsp-q-pos">Zeile {q.targetLine}</span>
                {q.text ? <code className="tsp-q-type">{q.text}</code> : <span className="tsp-q-none">Über dem ^ steht kein Bezeichner.</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      {result.diagnostics.length === 0 && result.queries.length === 0 && (
        <p className="tsp-empty">Der Compiler hat nichts zu beanstanden.</p>
      )}
    </div>
  );

  return (
    <section
      className="gb tsp not-prose"
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : 'TypeScript live prüfen'}
      data-pagefind-ignore
    >
      <header className="tsp-head">
        <div className="tsp-head-text">
          <p className="gb-kicker">
            <Icon name="ts" size={14} /> TypeScript live
          </p>
          {title && (
            <h3 id={titleId} className="gb-title tsp-title">
              {title}
            </h3>
          )}
        </div>
        {isLive && (
          <button type="button" className="btn btn-ghost tsp-small-btn" onClick={reset}>
            <Icon name="reset" size={16} /> Zurücksetzen
          </button>
        )}
      </header>

      {!isLive ? (
        <>
          <pre className="tsp-code tsp-pre" tabIndex={0} role="group" aria-label={title ? `Code: ${title}` : 'TypeScript-Code'}>
            <code>{highlightTs(code)}</code>
          </pre>
          <div className="tsp-start">
            <button
              type="button"
              className="btn btn-primary tsp-start-btn"
              onClick={activate}
              aria-disabled={phase === 'loading' || undefined}
              aria-describedby={`${id}-size`}
            >
              <Icon name="play" size={16} />
              {phase === 'loading' ? 'Compiler lädt …' : phase === 'error' ? 'Erneut versuchen' : 'Live prüfen'}
            </button>
            <p id={`${id}-size`} className="tsp-start-note">
              Lädt einmalig ca. {downloadLabel(libs)} (TypeScript {TS_RUNTIME.version}). Dein Code wird nur geprüft, nicht ausgeführt.
            </p>
          </div>
          {phase === 'error' && error && (
            <p className="tsp-error" role="alert">
              <Icon name="alert" size={16} /> Der Compiler konnte nicht geladen werden ({error}).
            </p>
          )}
        </>
      ) : (
        <>
          <label htmlFor={`${id}-code`} className="tsp-label">
            Code bearbeiten
            <span className="tsp-label-hint" id={`${id}-hint`}>
              Wird beim Tippen geprüft. Tab springt weiter.
            </span>
          </label>
          <textarea
            ref={textareaRef}
            id={`${id}-code`}
            className="tsp-code tsp-textarea"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={Math.min(Math.max(lineCount, 4), 14)}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-describedby={`${id}-hint`}
          />
        </>
      )}

      {/* Live-Region nur für die Zusammenfassung, immer im DOM, damit Änderungen angesagt werden */}
      <div className="tsp-status-row" data-live={isLive || undefined}>
        <p className="tsp-summary" data-state={result ? (errors ? 'bad' : 'good') : undefined}>
          {result && <Icon name={errors ? 'cross' : 'check'} size={16} strokeWidth={2.6} />}
          <span role="status">{isLive && result ? summaryText(result) : ''}</span>
        </p>
        <span className="tsp-busy" aria-hidden="true">
          {checking ? 'prüft …' : ''}
        </span>
      </div>

      {isLive && error && (
        <p className="tsp-error" role="alert">
          <Icon name="alert" size={16} /> Prüfung fehlgeschlagen ({error}).{' '}
          <button type="button" className="tsp-pos" onClick={() => void runCheck()}>
            Erneut versuchen
          </button>
        </p>
      )}

      {isLive &&
        (showJs ? (
          <div className="tsp-tabs">
            <div role="tablist" aria-label="Ergebnis" className="tsp-tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls={`${id}-panel-${t.id}`}
                  tabIndex={tab === t.id ? 0 : -1}
                  className="tsp-tab"
                  onClick={() => setTab(t.id)}
                  onKeyDown={onTabKey}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div
              role="tabpanel"
              id={`${id}-panel-check`}
              aria-labelledby={`${id}-tab-check`}
              hidden={tab !== 'check'}
              className="tsp-panel"
              tabIndex={0}
            >
              {checkPanel}
            </div>
            <div role="tabpanel" id={`${id}-panel-js`} aria-labelledby={`${id}-tab-js`} hidden={tab !== 'js'} className="tsp-panel tsp-panel-js">
              <p className="tsp-js-note">So sieht dein Code nach dem Kompilieren aus: Die Typen sind weg. JavaScript entsteht auch bei Typfehlern.</p>
              <pre className="tsp-code tsp-pre" tabIndex={0} role="group" aria-label="Erzeugtes JavaScript">
                <code>{highlightTs(result?.js?.replace(/\s+$/, '') ?? '')}</code>
              </pre>
            </div>
          </div>
        ) : (
          <div className="tsp-panel" tabIndex={0} role="group" aria-label="Ergebnis der Prüfung">
            {checkPanel}
          </div>
        ))}

      <p className="tsp-caption">
        {result ? `Geprüft mit TypeScript ${result.version}` : `TypeScript ${TS_RUNTIME.version}`}, strict
        {overrides.length > 0 && (
          <>
            {' · abweichend: '}
            {overrides.map(([k, v], i) => (
              <span key={k}>
                {i > 0 && ', '}
                <code>
                  {k}: {JSON.stringify(v)}
                </code>
              </span>
            ))}
          </>
        )}
        {libs === 'none' && ' · ohne DOM-Typen'}
      </p>
    </section>
  );
}

export default TsPlayground;
