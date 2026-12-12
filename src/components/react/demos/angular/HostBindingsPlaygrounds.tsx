'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-host-bindings.css';

/*
 * Drei kleine Modelle für angular/host-bindings. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Host-Inspektor: host-Einträge an/aus → host-Code, Markup am Host-Element, echtes Bedienelement.
 * 2. Wer gewinnt? Rangfolge für Style-Bindings laut angular.dev „Binding collisions“.
 * 3. Scroll-Listener oder IntersectionObserver: echte Zählung im Browser, Change Detection als Modell.
 */

function Mini({ children, variant }: { children: ReactNode; variant?: string }) {
  return <div className={variant ? `nghb-mini nghb-mini--${variant}` : 'nghb-mini'}>{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Host-Inspektor                                                                           */
/* ------------------------------------------------------------------------------------------ */

type EntryId = 'cls' | 'a11y' | 'aria' | 'click' | 'keys';

const ENTRIES: { id: EntryId; label: string }[] = [
  { id: 'cls', label: '[class.on]' },
  { id: 'a11y', label: 'role + tabindex' },
  { id: 'aria', label: '[attr.aria-pressed]' },
  { id: 'click', label: '(click)' },
  { id: 'keys', label: '(keydown.enter) / Leertaste' },
];

const START: Record<EntryId, boolean> = { cls: true, a11y: false, aria: false, click: true, keys: false };

export function HostInspektorPlayground() {
  const [on, setOn] = useState<Record<EntryId, boolean>>(START);
  const [pressed, setPressed] = useState(false);
  const [view, setView] = useState<'host' | 'dom'>('host');
  const [log, setLog] = useState('Klick auf „Fett“ oder Tab und Enter.');
  const legendId = useId();

  const set = (id: EntryId, v: boolean) => setOn((prev) => ({ ...prev, [id]: v }));

  const toggle = (via: string) => {
    const next = !pressed;
    setPressed(next);
    setLog(`${via} → toggle(): jetzt ${next ? 'gedrückt' : 'nicht gedrückt'}.`);
  };

  const onClick = () => {
    if (on.click) toggle('(click)');
    else setLog('Klick: kein (click)-Listener, nichts passiert.');
  };
  const onKeyDown = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (e.key === 'Enter') {
      if (on.keys) toggle('(keydown.enter)');
      else setLog('Enter: kein Listener, nichts passiert.');
    }
    // Leertaste: beim Drücken nur das Scrollen verhindern, auslösen beim Loslassen (wie ein <button>)
    if (e.key === ' ' && on.keys) e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent<HTMLSpanElement>) => {
    if (e.key !== ' ') return;
    if (on.keys) toggle('(keyup.space)');
    else setLog('Leertaste: kein Listener, nichts passiert.');
  };

  const hostLines = [
    on.cls && "  '[class.on]': 'pressed()',",
    on.a11y && "  role: 'button',",
    on.a11y && "  tabindex: '0',",
    on.aria && "  '[attr.aria-pressed]': 'pressed()',",
    on.click && "  '(click)': 'toggle()',",
    on.keys && "  '(keydown.enter)': 'toggle()',",
    on.keys && "  '(keydown.space)': '$event.preventDefault()',",
    on.keys && "  '(keyup.space)': 'toggle()',",
  ].filter(Boolean) as string[];
  const hostCode = hostLines.length ? ['host: {', ...hostLines, '},'].join('\n') : 'host: {},';

  const attrs = [
    on.cls && pressed && 'class="on"',
    on.a11y && 'role="button"',
    on.a11y && 'tabindex="0"',
    on.aria && `aria-pressed="${pressed}"`,
  ].filter(Boolean) as string[];
  const dom = `<app-toggle${attrs.length ? ' ' + attrs.join(' ') : ''}>\n  Fett\n</app-toggle>\n<!-- Listener stehen nicht im DOM -->`;

  const checks: { label: string; ok: boolean; text: string }[] = [
    { label: 'Rolle', ok: on.a11y, text: on.a11y ? 'button' : 'keine' },
    { label: 'Tab-Fokus', ok: on.a11y, text: on.a11y ? 'ja' : 'nein' },
    { label: 'Zustand', ok: on.aria, text: on.aria ? `pressed=${pressed}` : 'fehlt' },
    { label: 'Tastatur', ok: on.keys && on.a11y, text: on.keys ? (on.a11y ? 'Enter, Leertaste' : 'nicht fokussierbar') : 'kein Listener' },
  ];
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);

  return (
    <Mini>
      <Playground
        title="Host-Inspektor"
        task={<p>Einträge schalten, dann „Fett“ per Maus und Tastatur bedienen.</p>}
        onReset={() => {
          setOn(START);
          setPressed(false);
          setView('host');
          setLog('Klick auf „Fett“ oder Tab und Enter.');
        }}
        controls={
          <fieldset className="nghb-picks" aria-labelledby={legendId}>
            <legend id={legendId} className="pg-field-head">
              host-Einträge
            </legend>
            {ENTRIES.map((e) => (
              <label key={e.id} className="nghb-pick">
                <input type="checkbox" checked={on[e.id]} onChange={(ev) => set(e.id, ev.target.checked)} />
                <code>{e.label}</code>
              </label>
            ))}
          </fieldset>
        }
        previewLabel="Modell"
        preview={
          <div className="nghb-insp">
            <div className="nghb-live-row">
              <div className="nghb-live" data-a11y-demo="bad">
                <span
                  className="nghb-toggle"
                  data-on={(on.cls && pressed) || undefined}
                  role={on.a11y ? 'button' : undefined}
                  tabIndex={on.a11y ? 0 : undefined}
                  aria-pressed={on.aria ? pressed : undefined}
                  onClick={onClick}
                  onKeyDown={onKeyDown}
                  onKeyUp={onKeyUp}
                >
                  Fett
                </span>
              </div>
              <Segmented
                label="Ansicht"
                value={view}
                options={[
                  { value: 'host', label: 'host-Code' },
                  { value: 'dom', label: 'DOM' },
                ]}
                onChange={setView}
              />
            </div>
            <pre className="nghb-code" tabIndex={0}>
              {view === 'host' ? hostCode : dom}
            </pre>
            <ul className="nghb-checks" aria-label="Vereinfachte Prüfung">
              {checks.map((c) => (
                <li key={c.label} data-ok={c.ok || undefined}>
                  <span className="nghb-mark" aria-hidden="true">
                    {c.ok ? '✓' : '✕'}
                  </span>
                  <strong>{c.label}</strong>
                  <span className="nghb-visually-hidden">{c.ok ? ' erfüllt' : ' fehlt'}</span>: {c.text}
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <div role="status" className="nghb-result">
            <p>{log}</p>
            <p className="nghb-soft">
              {missing.length === 0 ? 'Alles da. Ein <button> hätte das ohne Code.' : `Fehlt: ${missing.join(', ')}.`}
            </p>
          </div>
        }
        note={<>Modell. Vereinfachte Prüfung, der Name kommt aus dem Text.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wer gewinnt?                                                                             */
/* ------------------------------------------------------------------------------------------ */

type ParentMode = 'none' | 'static' | 'dyn' | 'undef' | 'null';
type HostMode = 'none' | 'static' | 'dyn' | 'both';
type ColorName = 'rot' | 'grün' | 'blau' | 'lila' | 'grau';

const CSS_NAME: Record<ColorName, string> = { rot: 'red', grün: 'green', blau: 'blue', lila: 'purple', grau: 'gray' };

interface Level {
  n: number;
  label: string;
  active: boolean;
  /** undefined = fällt durch, null = entfernt, sonst Farbe */
  value: ColorName | null | undefined;
}

export function WerGewinntPlayground() {
  const [parent, setParent] = useState<ParentMode>('static');
  const [host, setHost] = useState<HostMode>('dyn');
  const [dir, setDir] = useState(false);

  const parentDyn = parent === 'dyn' || parent === 'undef' || parent === 'null';
  const levels: Level[] = [
    {
      n: 1,
      label: 'Eltern, Binding',
      active: parentDyn,
      value: parent === 'dyn' ? 'rot' : parent === 'null' ? null : undefined,
    },
    { n: 2, label: 'Eltern, statisch', active: parent === 'static', value: 'grün' },
    { n: 3, label: 'Host Directive', active: dir, value: 'blau' },
    { n: 4, label: 'Komponente, Binding', active: host === 'dyn' || host === 'both', value: 'lila' },
    { n: 5, label: 'Komponente, statisch', active: host === 'static' || host === 'both', value: 'grau' },
  ];

  let winner: Level | null = null;
  let removedBy: Level | null = null;
  for (const l of levels) {
    if (!l.active || l.value === undefined) continue;
    if (l.value === null) {
      removedBy = l;
      break;
    }
    winner = l;
    break;
  }
  const color = winner?.value ?? null;

  const dom = `<app-badge${color ? ` style="color: ${CSS_NAME[color]}"` : ''}>Neu</app-badge>`;

  const statusText = winner
    ? `Ebene ${winner.n} gewinnt (${winner.label}), Farbe ${winner.value}.`
    : removedBy
      ? 'null entfernt die Farbe, keine Ebene springt ein.'
      : 'Keine Ebene setzt eine Farbe, der Text erbt sie.';

  return (
    <Mini>
      <Playground
        title="Wer gewinnt?"
        task={<p>Wer setzt die Farbe von app-badge?</p>}
        onReset={() => {
          setParent('static');
          setHost('dyn');
          setDir(false);
        }}
        controls={
          <div className="nghb-ctl-grid">
            <Select
              label="Eltern-Template"
              value={parent}
              options={[
                { value: 'none', label: 'nichts' },
                { value: 'static', label: 'style="color: green"' },
                { value: 'dyn', label: '[style.color] = red' },
                { value: 'undef', label: '[style.color] = undefined' },
                { value: 'null', label: '[style.color] = null' },
              ]}
              onChange={setParent}
            />
            <Select
              label="host der Komponente"
              value={host}
              options={[
                { value: 'none', label: 'nichts' },
                { value: 'static', label: "style: 'color: gray'" },
                { value: 'dyn', label: "'[style.color]': 'purple'" },
                { value: 'both', label: 'beides' },
              ]}
              onChange={setHost}
            />
            <Toggle label="Host Directive (blue)" checked={dir} onChange={setDir} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghb-prec">
            <ol className="nghb-ladder" aria-label="Rangfolge, oben gewinnt">
              {levels.map((l) => {
                const state = !l.active ? 'aus' : l === winner ? 'gewinnt' : l === removedBy ? 'null, entfernt' : l.value === undefined ? 'undefined, weiter' : winner || removedBy ? 'verliert' : '';
                return (
                  <li key={l.n} data-active={l.active || undefined} data-win={l === winner || undefined} data-removed={l === removedBy || undefined}>
                    <span className="nghb-lvl">{l.n}</span>
                    <span className="nghb-lvl-label">{l.label}</span>
                    <span className="nghb-lvl-state">
                      {l.active && l.value && <span className="nghb-dot" data-color={l.value} aria-hidden="true" />}
                      {l.active && l.value ? `${l.value}, ` : ''}
                      {state}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="nghb-dom-row">
              <code className="nghb-dom">{dom}</code>
              <span className="nghb-badge" data-color={color ?? undefined}>
                Neu
              </span>
            </div>
          </div>
        }
        result={
          <p role="status" className="nghb-result">
            {statusText}
          </p>
        }
        note={<>Modell nach angular.dev, „Binding collisions“.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Scroll-Listener oder IntersectionObserver                                                */
/* ------------------------------------------------------------------------------------------ */

type Approach = 'listener' | 'observer';

export function ScrollListenerPlayground() {
  const [approach, setApproach] = useState<Approach>('listener');
  const [events, setEvents] = useState(0);
  const [calls, setCalls] = useState(0);
  const [cd, setCd] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrolledRef = useRef(false);

  const resetCounts = () => {
    setEvents(0);
    setCalls(0);
    setCd(0);
  };

  // Wie ein Signal: nur eine echte Änderung meldet Change Detection an
  const writeSignal = (v: boolean) => {
    if (scrolledRef.current === v) return false;
    scrolledRef.current = v;
    setScrolled(v);
    return true;
  };

  useEffect(() => {
    if (approach !== 'observer') return;
    const box = boxRef.current;
    const sentinel = sentinelRef.current;
    if (!box || !sentinel || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setCalls((n) => n + 1);
        if (writeSignal(!entry.isIntersecting)) setCd((n) => n + 1);
      },
      { root: box },
    );
    io.observe(sentinel);
    return () => io.disconnect(); // wie DestroyRef.onDestroy(() => io.disconnect())
  }, [approach]);

  const onScroll = () => {
    setEvents((n) => n + 1);
    if (approach !== 'listener') return;
    // Host-Listener: läuft bei jedem Event, jeder Aufruf meldet Change Detection an
    setCalls((n) => n + 1);
    setCd((n) => n + 1);
    writeSignal((boxRef.current?.scrollTop ?? 0) > 0);
  };

  const switchTo = (a: Approach) => {
    setApproach(a);
    resetCounts();
  };

  return (
    <Mini variant="scroll">
      <Playground
        title="Listener oder Observer?"
        task={<p>Scroll im Kasten. Vergleiche die Zahlen.</p>}
        onReset={() => {
          setApproach('listener');
          resetCounts();
          boxRef.current?.scrollTo({ top: 0 });
        }}
        controls={
          <Segmented
            label="Ansatz"
            value={approach}
            options={[
              { value: 'listener', label: 'window:scroll' },
              { value: 'observer', label: 'Observer' },
            ]}
            onChange={switchTo}
          />
        }
        previewLabel="Modell"
        preview={
          <div className="nghb-scroll-wrap">
            <div ref={boxRef} className="nghb-scroll" tabIndex={0} role="region" aria-label="Scrollbereich, steht für das Fenster" onScroll={onScroll}>
              <div ref={sentinelRef} className="nghb-sentinel" aria-hidden="true" />
              <div className="nghb-header" data-scrolled={scrolled || undefined}>
                <code>{'<app-header'}{scrolled ? ' class="scrolled"' : ''}{'>'}</code>
              </div>
              {Array.from({ length: 9 }, (_, i) => (
                <p key={i} className="nghb-filler">
                  Abschnitt {i + 1}: Text der Seite.
                </p>
              ))}
            </div>
          </div>
        }
        computed={[
          { label: 'Events', value: String(events), hint: 'gemessen' },
          { label: 'Handler', value: String(calls), hint: approach === 'listener' ? 'pro Event' : 'pro Wechsel' },
          { label: 'CD', value: String(cd), hint: 'Modell' },
        ]}
        result={
          <p role="status" className="nghb-result">
            {approach === 'listener'
              ? 'Läuft bei jedem Event, die Klasse wechselt nur an der Kante.'
              : 'Meldet sich nur, wenn die Kante oben kommt oder geht.'}
          </p>
        }
        note={<>CD: angemeldete Change Detection, als Modell.</>}
      />
    </Mini>
  );
}
