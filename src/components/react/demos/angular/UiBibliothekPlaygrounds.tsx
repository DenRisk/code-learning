'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-ui-bibliothek.css';

/*
 * Zwei kleine Modelle für angular/ui-bibliothek (Einstellungsseite mit dem Schalter ui-switch).
 * Hier läuft weder Angular noch Angular Material. Nachgebaut ist nur das dokumentierte Grundverhalten
 * (material.angular.dev/guide/theming und cdk/testing, geprüft Dezember 2026, Angular 22.3):
 * - mat.theme() erzeugt CSS-Variablen wie --mat-sys-primary. Wer sie liest, folgt Palette und
 *   color-scheme. Ein fest eingetragener Farbwert folgt nicht.
 * - Ein Harness kapselt die DOM-Details einer Komponente. Ein Test über interne CSS-Klassen bricht,
 *   sobald die Komponente ihr DOM umbaut.
 * Die Farbwerte sind vereinfachte Annäherungen, nicht die echten Werte der Material-Paletten.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Token oder Festwert                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Quelle = 'token' | 'fest';

interface Palette {
  name: string;
  sass: string;
  light: { primary: string; on: string };
  dark: { primary: string; on: string };
}

const PALETTES: Palette[] = [
  { name: 'Violett', sass: 'mat.$violet-palette', light: { primary: '#6b4fa8', on: '#ffffff' }, dark: { primary: '#d0bcff', on: '#381e72' } },
  { name: 'Cyan', sass: 'mat.$cyan-palette', light: { primary: '#00677f', on: '#ffffff' }, dark: { primary: '#5ad5f9', on: '#003544' } },
  { name: 'Orange', sass: 'mat.$orange-palette', light: { primary: '#8b5000', on: '#ffffff' }, dark: { primary: '#ffb870', on: '#4a2800' } },
];

const SURFACE = {
  light: { bg: '#fdf7ff', fg: '#1d1b20', off: '#79747e' },
  dark: { bg: '#141218', fg: '#e6e0e9', off: '#938f99' },
};

const FEST = '#6b4fa8';

export function ThemeTokenPlayground() {
  const [quelle, setQuelle] = useState<Quelle>('token');
  const [dark, setDark] = useState(false);
  const [pal, setPal] = useState(0);

  const p = PALETTES[pal];
  const scheme = dark ? p.dark : p.light;
  const surface = dark ? SURFACE.dark : SURFACE.light;
  const switchColor = quelle === 'token' ? scheme.primary : FEST;
  const passt = switchColor === scheme.primary;

  let msg: string;
  if (quelle === 'token') {
    msg = 'Button und Schalter lesen --mat-sys-primary. Beide wechseln mit Palette und Modus.';
  } else if (passt) {
    msg = 'Passt nur zufällig: Der Festwert ist die Farbe des Startthemes. Wechsle Modus oder Palette.';
  } else {
    msg = 'Der Schalter bleibt bei #6b4fa8, der Button folgt dem Theme. Sie passen nicht mehr zusammen.';
  }

  const reset = () => {
    setQuelle('token');
    setDark(false);
    setPal(0);
  };

  return (
    <div className="ngui-mini">
      <Playground
        title="Wer folgt dem Theme?"
        task={<p>Wechsle Palette und Modus. Was macht der Schalter?</p>}
        onReset={reset}
        controls={
          <div className="ngui-ctl">
            <Segmented
              label="Schalter"
              value={quelle}
              options={[
                { value: 'token', label: 'Token' },
                { value: 'fest', label: 'Festwert' },
              ]}
              onChange={setQuelle}
            />
            <div className="ngui-row">
              <Toggle label="Dunkel" checked={dark} onChange={setDark} />
              <button type="button" className="btn btn-ghost ngui-btn" onClick={() => setPal((i) => (i + 1) % PALETTES.length)}>
                Palette
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngui-stack">
            <code className="ngui-c">
              {`color-scheme: ${dark ? 'dark' : 'light'}; color: ${p.sass}`}
            </code>
            <div className="ngui-app" style={{ background: surface.bg, color: surface.fg }}>
              <p className="ngui-line">
                <span className="ngui-track" style={{ background: switchColor }} aria-hidden="true">
                  <span className="ngui-knob" />
                </span>
                <span>Newsletter (an)</span>
              </p>
              <p className="ngui-line">
                <span className="ngui-matbtn" style={{ background: scheme.primary, color: scheme.on }}>
                  Speichern
                </span>
                <span className="ngui-small">Material-Button</span>
              </p>
              <code className="ngui-c ngui-c-app">
                {quelle === 'token' ? 'ui-switch: var(--mat-sys-primary)' : `ui-switch: ${FEST}`}
              </code>
            </div>
          </div>
        }
        result={
          <p role="status" className="ngui-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Farben angenähert.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Harness oder CSS-Selektor                                                                */
/* ------------------------------------------------------------------------------------------ */

type Weg = 'harness' | 'selektor';

const DOM = {
  1: 'v1: <button class="sw-btn" role="switch">',
  2: 'v2: <div class="ui-switch__box"> <button class="ui-switch__control" role="switch">',
} as const;

const TEST: Record<Weg, string> = {
  harness: `const sw = await loader
  .getHarness(UiSwitchHarness);
await sw.toggle();
expect(await sw.isChecked()).toBe(true);`,
  selektor: `const btn = el.querySelector('.sw-btn');
btn.click();
fixture.detectChanges();
expect(btn.getAttribute('aria-checked'))…`,
};

export function HarnessRefactorPlayground() {
  const [weg, setWeg] = useState<Weg>('selektor');
  const [version, setVersion] = useState<1 | 2>(1);
  const [log, setLog] = useState<string[]>([]);
  const [runs, setRuns] = useState(0);
  const [msg, setMsg] = useState('Starte den Test, bau dann ui-switch um und starte ihn noch einmal.');

  const reset = () => {
    setWeg('selektor');
    setVersion(1);
    setLog([]);
    setRuns(0);
    setMsg('Starte den Test, bau dann ui-switch um und starte ihn noch einmal.');
  };

  const run = () => {
    const ok = weg === 'harness' || version === 1;
    const n = runs + 1;
    setRuns(n);
    const line = `Lauf ${n}: v${version}, ${weg === 'harness' ? 'Harness' : 'Selektor'} → ${ok ? 'grün' : 'rot'}`;
    setLog((l) => [line, ...l].slice(0, 3));
    if (weg === 'selektor') {
      setMsg(
        ok
          ? 'Grün. Der Test kennt aber die interne Klasse .sw-btn. Bau ui-switch um.'
          : 'Rot: .sw-btn gibt es in v2 nicht mehr. Am Verhalten hat sich nichts geändert.',
      );
    } else {
      setMsg(
        version === 1
          ? 'Grün. Der Test spricht nur mit dem Harness, nicht mit dem DOM. Bau ui-switch um.'
          : 'Grün. Der Harness kommt mit der Bibliothek und kennt das neue DOM. Der Test bleibt gleich.',
      );
    }
  };

  return (
    <div className="ngui-mini">
      <Playground
        title="Harness oder Selektor?"
        task={<p>Das Team baut das DOM von ui-switch um. Welcher Test hält?</p>}
        onReset={reset}
        controls={
          <div className="ngui-ctl">
            <Segmented
              label="Test nutzt"
              value={weg}
              options={[
                { value: 'harness', label: 'Harness' },
                { value: 'selektor', label: 'Selektor' },
              ]}
              onChange={(v) => {
                setWeg(v);
                setLog([]);
              }}
            />
            <div className="ngui-row">
              <button type="button" className="btn btn-ghost ngui-btn" onClick={() => setVersion((v) => (v === 1 ? 2 : 1))}>
                {version === 1 ? 'Umbauen' : 'Zurück zu v1'}
              </button>
              <button type="button" className="btn btn-primary ngui-btn" onClick={run}>
                Test starten
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngui-stack">
            <code className="ngui-c" data-new={version === 2 ? 'true' : undefined}>
              {DOM[version]}
            </code>
            <pre className="ngui-code">
              {TEST[weg]}
            </pre>
            <ol className="ngui-log" aria-label="Testläufe">
              {log.length === 0 ? (
                <li className="ngui-empty">noch kein Lauf</li>
              ) : (
                log.map((l) => (
                  <li key={l} data-ok={l.endsWith('grün') ? 'true' : 'false'}>
                    {l}
                  </li>
                ))
              )}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngui-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
