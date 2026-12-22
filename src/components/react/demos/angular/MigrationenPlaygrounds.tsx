'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-migrationen.css';

/*
 * Zwei kleine Modelle für angular/migrationen (Kundenportal, Update von v20 auf v22).
 * Hier läuft kein Angular und keine CLI. Nachgebaut ist nur dokumentiertes Verhalten
 * (geprüft Dezember 2026, Angular 22.3):
 * - ng update führt die Migrationen aller Versionen zwischen alter und neuer Version aus.
 *   Pflicht-Migrationen laufen ohne Frage, optionale werden zur Auswahl angeboten, empfohlene
 *   sind vorausgewählt. Mehrere Major-Versionen auf einmal lehnt die CLI ab.
 *   Quellen: angular-cli 22.3.x packages/angular/cli/src/commands/update (cli.ts, migration.ts),
 *   migrations.json von @angular/core (21.0.x, 22.3.x) und migration-collection.json der CLI.
 * - Eager prüft eine Komponente bei jedem Lauf, OnPush nur, wenn sie markiert wurde.
 *   Ein Feld, das in subscribe() gesetzt wird, markiert nichts. signal.set() markiert.
 *   Quellen: angular.dev/guide/components/advanced-configuration, angular.dev/guide/zoneless,
 *   CHANGELOG 22.0.0 (OnPush als Standard, Migration trägt Eager ein).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was ng update ausführt                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Step = '20-21' | '21-22' | '20-22';

interface Row {
  kind: 'pflicht' | 'optional';
  text: string;
  preselected?: boolean;
}

interface StepInfo {
  cmd: string;
  rows: Row[];
  error?: string;
  msg: string;
}

/* Auswahl aus den Listen der Branches 21.0.x und 22.3.x (gekürzt auf je fünf Einträge) */
const STEPS: Record<Step, StepInfo> = {
  '20-21': {
    cmd: 'ng update @angular/core@21 @angular/cli@21',
    rows: [
      { kind: 'pflicht', text: '*ngIf, *ngFor → @if, @for' },
      { kind: 'pflicht', text: 'provideZoneChangeDetection() rein' },
      { kind: 'pflicht', text: 'ApplicationConfig aus @angular/core' },
      { kind: 'pflicht', text: "tsconfig: moduleResolution 'bundler'" },
      { kind: 'optional', text: 'neuer Build (application)', preselected: true },
    ],
    msg: 'Pflicht-Migrationen laufen ohne Frage. Optionale bietet die CLI zur Auswahl an.',
  },
  '21-22': {
    cmd: 'ng update @angular/core@22 @angular/cli@22',
    rows: [
      { kind: 'pflicht', text: 'Eager in Komponenten ohne Angabe' },
      { kind: 'pflicht', text: 'strictTemplates: false, falls leer' },
      { kind: 'pflicht', text: 'withXhr(), wo das XHR-Backend läuft' },
      { kind: 'optional', text: 'neuer Build (application)', preselected: true },
      { kind: 'optional', text: 'Karma → Vitest' },
    ],
    msg: 'Die Pflicht-Migrationen halten das alte Verhalten fest. Modernisieren ist ein eigener Schritt.',
  },
  '20-22': {
    cmd: 'ng update @angular/core@22 @angular/cli@22',
    rows: [],
    error: "Updating multiple major versions of '@angular/core' at once is not supported.",
    msg: 'Die CLI bricht ab und nennt den Zwischenschritt: erst ng update @angular/core@21.',
  },
};

export function UpdateSchrittePlayground() {
  const [step, setStep] = useState<Step>('20-21');
  const info = STEPS[step];
  const required = info.rows.filter((r) => r.kind === 'pflicht').length;
  const optional = info.rows.length - required;

  return (
    <div className="ngmg-mini">
      <Playground
        title="Was ng update ausführt"
        task={<p>Das Kundenportal steht auf 20.3. Wähl einen Schritt.</p>}
        onReset={() => setStep('20-21')}
        controls={
          <div className="ngmg-ctl">
            <Segmented
              label="Schritt"
              value={step}
              options={[
                { value: '20-21', label: '20→21' },
                { value: '21-22', label: '21→22' },
                { value: '20-22', label: '20→22' },
              ]}
              onChange={setStep}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngmg-stack">
            <pre className="ngmg-cmd" data-error={info.error ? true : undefined}>
              {info.error ? `${info.cmd}\n✗ ${info.error}` : info.cmd}
            </pre>
            {info.rows.length > 0 && (
              <ul className="ngmg-list" aria-label="Migrationen dieses Schritts (Auswahl)">
                {info.rows.map((r) => (
                  <li key={r.text} data-kind={r.kind}>
                    <span className="ngmg-tag">{r.kind === 'pflicht' ? 'Pflicht' : r.preselected ? 'optional ✓' : 'optional'}</span>
                    <span className="ngmg-txt">{r.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        }
        result={
          <p role="status" className="ngmg-result">
            {info.error ? info.msg : `${required} Pflicht, ${optional} optional. ${info.msg}`}
          </p>
        }
        note={<>Modell, keine echte CLI. ✓ = vorausgewählt. Gekürzte Auswahl.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Eager nach dem Update                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Strategy = 'eager' | 'onpush';

const E_START = 'Klick auf Laden. Die Antwort kommt asynchron in subscribe().';

function codeFor(strategy: Strategy, asSignal: boolean): string {
  const cd = strategy === 'eager' ? 'changeDetection: Eager' : '// keine Angabe: OnPush';
  return asSignal
    ? `${cd}\norders = signal<Order[]>([]);\n…subscribe((o) => this.orders.set(o));`
    : `${cd}\norders: Order[] = [];\n…subscribe((o) => (this.orders = o));`;
}

export function EagerNachUpdatePlayground() {
  const [strategy, setStrategy] = useState<Strategy>('eager');
  const [asSignal, setAsSignal] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const change = (s: Strategy, sig: boolean) => {
    setStrategy(s);
    setAsSignal(sig);
    setLoaded(false);
  };

  const visible = loaded && (strategy === 'eager' || asSignal) ? 3 : 0;
  const stale = loaded && visible === 0;

  let msg = E_START;
  if (loaded && asSignal) msg = 'set() markiert die Komponente. Das wirkt mit Eager und OnPush, auch ohne Zone.js.';
  else if (loaded && strategy === 'eager') msg = 'Zone.js startet nach dem Callback einen Lauf. Eager prüft die Komponente immer: 3 sichtbar.';
  else if (stale) msg = 'Zone.js startet einen Lauf, aber OnPush überspringt die Komponente. Niemand hat sie markiert.';

  return (
    <div className="ngmg-mini">
      <Playground
        title="Eager nach dem Update"
        task={<p>Die Bestellliste nach dem Update auf v22. Zone.js ist noch an.</p>}
        onReset={() => change('eager', false)}
        controls={
          <div className="ngmg-ctl">
            <Segmented
              label="Strategie"
              value={strategy}
              options={[
                { value: 'eager', label: 'Eager' },
                { value: 'onpush', label: 'OnPush' },
              ]}
              onChange={(v) => change(v, asSignal)}
            />
            <Toggle label="Als Signal" checked={asSignal} onChange={(v) => change(strategy, v)} />
            <button type="button" className="btn btn-ghost ngmg-btn" onClick={() => setLoaded(true)} disabled={loaded}>
              Laden
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngmg-stack">
            <pre className="ngmg-code">{codeFor(strategy, asSignal)}</pre>
            <p className="ngmg-view" data-stale={stale || undefined}>
              <strong>Anzeige</strong>
              <span className="ngmg-badge">{visible} Bestellungen</span>
              {stale && <span className="ngmg-warn">veraltet</span>}
            </p>
          </div>
        }
        result={
          <p role="status" className="ngmg-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
