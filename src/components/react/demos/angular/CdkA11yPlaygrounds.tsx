'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-cdk-a11y.css';

/*
 * Zwei kleine Modelle für angular/cdk-a11y (Kommandopalette in einem Projekt-Tool).
 * Hier läuft kein Angular und kein Screenreader. Nachgebaut ist dokumentiertes Verhalten,
 * geprüft Dezember 2026 (material.angular.dev/cdk/a11y, Quelltext angular/components 22.3.x):
 * - FocusKeyManager ruft focus() am aktiven Eintrag auf: der Browser-Fokus wandert.
 *   ActiveDescendantKeyManager ruft nur setActiveStyles()/setInactiveStyles() auf: der Fokus bleibt,
 *   die Komponente bindet die ID an aria-activedescendant. withWrap(): vom letzten zum ersten Eintrag.
 *   Bei activeItemIndex -1 springt Pfeil runter zum ersten, Pfeil hoch mit Wrap zum letzten.
 * - LiveAnnouncer: ein Element mit aria-live, bei jedem announce() leeren, 100 ms warten, Text setzen.
 *   Eine Region, die per @if mit Text neu entsteht, wird oft nicht angesagt (Lektion Live-Regionen).
 *   Angular schreibt bei unverändertem Bindungswert nichts ins DOM.
 */

const COMMANDS = [
  { id: 'cmd-1', label: 'Archivieren' },
  { id: 'cmd-2', label: 'Verschieben' },
  { id: 'cmd-3', label: 'Zuweisen' },
  { id: 'cmd-4', label: 'Löschen' },
];

/* ------------------------------------------------------------------------------------------ */
/* 1. FocusKeyManager oder ActiveDescendantKeyManager                                          */
/* ------------------------------------------------------------------------------------------ */

type Manager = 'focus' | 'active';

export function FokusOderZeigerPlayground() {
  const [mode, setMode] = useState<Manager>('active');
  const [index, setIndex] = useState(-1);

  const reset = (m: Manager = mode) => {
    setMode(m);
    setIndex(-1);
  };

  const last = COMMANDS.length - 1;
  const down = () => setIndex((i) => (i < 0 ? 0 : i === last ? 0 : i + 1));
  const up = () => setIndex((i) => (i <= 0 ? last : i - 1));

  const active = index >= 0 ? COMMANDS[index] : null;
  const inputFocused = mode === 'active' || !active;

  let msg = 'Drück Pfeil runter und sieh, wo der Browser-Fokus liegt.';
  if (active && mode === 'focus') {
    msg = `Der Fokus liegt auf „${active.label}“. Getippte Zeichen gehen nicht mehr ins Suchfeld.`;
  } else if (active) {
    msg = `Der Fokus bleibt im Suchfeld. Nur aria-activedescendant zeigt auf „${active.label}“.`;
  }

  return (
    <div className="ngay-mini">
      <Playground
        title="Fokus oder Zeiger?"
        task={<p>Die Palette mit beiden Managern, beide mit withWrap().</p>}
        onReset={() => reset()}
        controls={
          <div className="ngay-ctl">
            <Segmented
              label="Manager"
              value={mode}
              options={[
                { value: 'focus', label: 'FocusKey' },
                { value: 'active', label: 'ActiveDesc' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngay-row">
              <button type="button" className="btn btn-ghost ngay-btn" onClick={up}>
                ↑ hoch
              </button>
              <button type="button" className="btn btn-ghost ngay-btn" onClick={down}>
                ↓ runter
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngay-stack">
            <div className="ngay-input" data-focus={inputFocused || undefined}>
              <span>Befehl suchen …</span>
              {inputFocused && <span className="ngay-tag">Fokus</span>}
            </div>
            <ul className="ngay-list" aria-label="Befehle im Modell">
              {COMMANDS.map((c, i) => (
                <li key={c.id} data-active={i === index || undefined}>
                  <code className="ngay-id">#{c.id}</code>
                  <span className="ngay-label">{c.label}</span>
                  {i === index && mode === 'focus' && <span className="ngay-tag">Fokus</span>}
                </li>
              ))}
            </ul>
            <dl className="ngay-state">
              <div>
                <dt>activeElement</dt>
                <dd>{inputFocused ? 'input' : `li#${active?.id}`}</dd>
              </div>
              <div>
                <dt>aria-activedescendant</dt>
                <dd>{mode === 'active' && active ? active.id : '–'}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <p role="status" className="ngay-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wird die Meldung angesagt?                                                               */
/* ------------------------------------------------------------------------------------------ */

type Weg = 'if' | 'bind' | 'ann';

const CODE: Record<Weg, string> = {
  if: `@if (msg()) {
  <p aria-live="polite">{{ msg() }}</p>
}`,
  bind: `<p aria-live="polite">{{ msg() }}</p>`,
  ann: `announcer.announce('Aufgabe archiviert');`,
};

const RESULT: Record<Weg, string> = {
  if: 'Die Region entsteht mit dem Text: oft still. Danach ändert sich nichts mehr.',
  bind: 'Der erste Text wird angesagt. Bei gleichem Text schreibt Angular nichts ins DOM.',
  ann: 'Leeren, 100 ms warten, Text setzen: Jede Meldung wird angesagt, auch die gleiche.',
};

export function AnsagePlayground() {
  const [mode, setMode] = useState<Weg>('if');
  const [log, setLog] = useState<string[]>([]);
  const [count, setCount] = useState(0);

  const reset = (m: Weg = mode) => {
    setMode(m);
    setLog([]);
    setCount(0);
  };

  const archive = () => {
    const n = count + 1;
    setCount(n);
    let line: string;
    if (mode === 'ann') line = `${n}: leeren, 100 ms, Text → angesagt`;
    else if (n > 1) line = `${n}: gleicher Text, kein Update → still`;
    else if (mode === 'if') line = `${n}: Region neu samt Text → oft still`;
    else line = `${n}: Text in Region → angesagt`;
    setLog([...log, line].slice(-4));
  };

  return (
    <div className="ngay-mini">
      <Playground
        title="Wird es angesagt?"
        task={<p>Archivier zweimal hintereinander.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngay-ctl">
            <Segmented
              label="Weg"
              value={mode}
              options={[
                { value: 'if', label: '@if' },
                { value: 'bind', label: 'Bindung' },
                { value: 'ann', label: 'Announcer' },
              ]}
              onChange={(v) => reset(v)}
            />
            <button type="button" className="btn btn-ghost ngay-btn" onClick={archive}>
              Archivieren
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngay-stack">
            <pre className="ngay-code">
              <code>{CODE[mode]}</code>
            </pre>
            <ol className="ngay-log" aria-label="Was der Screenreader hört">
              {log.length === 0 ? <li className="ngay-empty">noch keine Meldung</li> : log.map((l) => <li key={l}>{l}</li>)}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngay-result">
            {log.length === 0 ? 'Klick auf Archivieren.' : RESULT[mode]}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular, kein Screenreader.</>}
      />
    </div>
  );
}
