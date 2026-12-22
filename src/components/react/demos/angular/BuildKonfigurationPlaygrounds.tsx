'use client';

import { useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-build-konfiguration.css';

/*
 * Zwei kleine Modelle für angular/build-konfiguration (Kundenportal der Stadtwerke).
 * Hier läuft kein Angular und keine CLI. Nachgebaut ist nur dokumentiertes Verhalten
 * (geprüft Dezember 2026, Angular 22.3):
 * - Standardwerte des Application-Builders laut schema.json (angular-cli, Zweig 22.3.x):
 *   optimization true, sourceMap false, outputHashing "none", budgets [].
 * - angular.json wie ng new sie anlegt: production = budgets + outputHashing "all",
 *   development = optimization false, extractLicenses false, sourceMap true;
 *   defaultConfiguration "production", ng serve nutzt "development".
 * - Mehrere Configurations mit Komma: bei Konflikten gewinnt die letzte (angular.dev/tools/cli/environments).
 * - Werkzeuge: Template-Typprüfung (strictTemplates, Standard seit v22), TypeScript mit
 *   noImplicitReturns (ng new --strict), angular-eslint component-selector, Prettier singleQuote.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Werte gelten?                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Befehl = 'build' | 'serve' | 'staging' | 'prodStaging';
type Quelle = 'Standard' | 'production' | 'development' | 'staging';

interface Zeile {
  key: string;
  value: string;
  from: Quelle;
  warn?: boolean;
}

const BEFEHLE: Record<Befehl, { cmd: string; layers: string; rows: Zeile[]; msg: string }> = {
  build: {
    cmd: 'ng build',
    layers: 'Standard → options → production',
    rows: [
      { key: 'optimization', value: 'true', from: 'Standard' },
      { key: 'sourceMap', value: 'false', from: 'Standard' },
      { key: 'outputHashing', value: '"all"', from: 'production' },
      { key: 'budgets', value: '2 Grenzen', from: 'production' },
      { key: 'Datei', value: 'environment.ts', from: 'Standard' },
    ],
    msg: 'Ohne -c gilt defaultConfiguration: production.',
  },
  serve: {
    cmd: 'ng serve',
    layers: 'Standard → options → development',
    rows: [
      { key: 'optimization', value: 'false', from: 'development' },
      { key: 'sourceMap', value: 'true', from: 'development' },
      { key: 'outputHashing', value: '"none"', from: 'Standard' },
      { key: 'budgets', value: 'keine', from: 'Standard' },
      { key: 'Datei', value: 'environment.development.ts', from: 'development' },
    ],
    msg: 'ng serve baut per buildTarget mit build:development.',
  },
  staging: {
    cmd: 'ng build -c staging',
    layers: 'Standard → options → staging',
    rows: [
      { key: 'optimization', value: 'true', from: 'Standard' },
      { key: 'sourceMap', value: 'false', from: 'Standard' },
      { key: 'outputHashing', value: '"none"', from: 'Standard', warn: true },
      { key: 'budgets', value: 'keine', from: 'Standard', warn: true },
      { key: 'Datei', value: 'environment.staging.ts', from: 'staging' },
    ],
    msg: 'staging erbt nicht von production: Hashes und Budgets fehlen.',
  },
  prodStaging: {
    cmd: 'ng build -c production,staging',
    layers: 'Standard → options → production → staging',
    rows: [
      { key: 'optimization', value: 'true', from: 'Standard' },
      { key: 'sourceMap', value: 'false', from: 'Standard' },
      { key: 'outputHashing', value: '"all"', from: 'production' },
      { key: 'budgets', value: '2 Grenzen', from: 'production' },
      { key: 'Datei', value: 'environment.staging.ts', from: 'staging' },
    ],
    msg: 'Erst production, dann staging. Bei Konflikten gewinnt die letzte.',
  },
};

const BEFEHL_OPTIONS: { value: Befehl; label: string }[] = [
  { value: 'build', label: 'ng build' },
  { value: 'serve', label: 'ng serve' },
  { value: 'staging', label: '-c staging' },
  { value: 'prodStaging', label: '-c prod,stg' },
];

export function WelcheWerteGeltenPlayground() {
  const [befehl, setBefehl] = useState<Befehl>('build');
  const b = BEFEHLE[befehl];

  return (
    <div className="ngbk-mini">
      <Playground
        title="Welche Werte gelten?"
        task={<p>Wähl einen Befehl: Woher kommt jeder Wert?</p>}
        onReset={() => setBefehl('build')}
        controls={
          <div className="ngbk-ctl">
            <Select label="Befehl" value={befehl} options={BEFEHL_OPTIONS} onChange={setBefehl} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbk-stack">
            <p className="ngbk-cmd">
              <code>{b.cmd}</code>
            </p>
            <p className="ngbk-layers">{b.layers}</p>
            <ul className="ngbk-rows" aria-label="Wirksame Optionen">
              {b.rows.map((r) => (
                <li key={r.key} data-warn={r.warn || undefined}>
                  <code className="ngbk-key">{r.key}</code>
                  <code className="ngbk-val">{r.value}</code>
                  <span className="ngbk-from" data-from={r.from}>
                    {r.from}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <p role="status" className="ngbk-result">
            {b.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wer meldet den Fehler?                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Fall = 'template' | 'selector' | 'rueckgabe' | 'format';
type Tool = 'ts' | 'tpl' | 'eslint' | 'prettier';

const TOOLS: { id: Tool; name: string; when: string }[] = [
  { id: 'ts', name: 'TypeScript', when: 'ng build' },
  { id: 'tpl', name: 'Templates', when: 'ng build' },
  { id: 'eslint', name: 'ESLint', when: 'ng lint' },
  { id: 'prettier', name: 'Prettier', when: 'Editor, CI' },
];

const FAELLE: Record<Fall, { file: string; code: string; tool: Tool; msg: string }> = {
  template: {
    file: 'kunde.html',
    code: `<p>{{ kunde().nmae }}</p>`,
    tool: 'tpl',
    msg: 'TS2339: nmae gibt es nicht. Strenge Templates sind seit v22 Standard.',
  },
  selector: {
    file: 'kunden-card.ts',
    code: `@Component({
  selector: 'kunden-card',
  templateUrl: './kunden-card.html',
})`,
    tool: 'eslint',
    msg: 'ESLint-Regel component-selector: Präfix app- fehlt. Der Build läuft.',
  },
  rueckgabe: {
    file: 'tarif.ts',
    code: `tarif(kwh: number) {
  if (kwh > 3000) {
    return 'Familie';
  }
}`,
    tool: 'ts',
    msg: 'TS7030: Nicht jeder Zweig gibt etwas zurück (noImplicitReturns).',
  },
  format: {
    file: 'tarif.ts',
    code: `const name = "Grundversorgung";`,
    tool: 'prettier',
    msg: 'Kein Fehler. Prettier setzt einfache Anführungszeichen (singleQuote).',
  },
};

const FALL_OPTIONS: { value: Fall; label: string }[] = [
  { value: 'template', label: 'Tippfehler' },
  { value: 'selector', label: 'Selektor' },
  { value: 'rueckgabe', label: 'Rückgabe' },
  { value: 'format', label: 'Format' },
];

export function WerMeldetWasPlayground() {
  const [fall, setFall] = useState<Fall>('template');
  const f = FAELLE[fall];

  return (
    <div className="ngbk-mini">
      <Playground
        title="Wer meldet das?"
        task={<p>Wähl ein Problem im Kundenportal.</p>}
        onReset={() => setFall('template')}
        controls={
          <div className="ngbk-ctl">
            <Select label="Problem" value={fall} options={FALL_OPTIONS} onChange={setFall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngbk-stack">
            <pre className="ngbk-code">
              <code>{`// ${f.file}\n${f.code}`}</code>
            </pre>
            <ul className="ngbk-tools" aria-label="Werkzeuge">
              {TOOLS.map((t) => {
                const hit = t.id === f.tool;
                return (
                  <li key={t.id} data-hit={hit || undefined}>
                    <strong>{t.name}</strong>
                    <span>{hit ? `meldet (${t.when})` : 'still'}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <p role="status" className="ngbk-result">
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
