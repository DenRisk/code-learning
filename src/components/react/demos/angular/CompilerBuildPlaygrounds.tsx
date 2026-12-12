'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-compiler-build.css';

/*
 * Zwei kleine Modelle für angular/compiler-build. Hier läuft kein Angular-Compiler.
 * 1. Vom Template zum Code: ein kleines Template und vereinfachte Ivy-Anweisungen.
 *    Form nach den Compiler-Testfällen von Angular 22.3 (packages/compiler-cli/test/compliance):
 *    Block 1 (rf & 1) erstellt die Knoten, Block 2 (rf & 2) aktualisiert die Bindungen.
 *    @if wird zu ɵɵconditionalCreate + ɵɵconditional, der Inhalt zu einer eigenen Template-Funktion.
 * 2. Build oder Laufzeit? Sechs Fehler, Antwort hängt teils von strictTemplates ab.
 *    Codes aus angular.dev/errors, angular.dev/extended-diagnostics und dem Compiler-Quelltext.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngc-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Vom Template zum Code                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Part = 'h1' | 'if' | 'p' | 'btn';
type Phase = 'create' | 'update';

const TEMPLATE: { part: Part; code: string; indent?: boolean; plain?: boolean }[] = [
  { part: 'h1', code: '<h1>{{ title() }}</h1>' },
  { part: 'if', code: '@if (count() > 0) {' },
  { part: 'p', code: '<p>{{ count() }} im Korb</p>', indent: true },
  { part: 'if', code: '}', plain: true },
  { part: 'btn', code: '<button (click)="add()">Mehr</button>' },
];

const PART_LABEL: Record<Part, string> = {
  h1: 'Überschrift mit {{ title() }}',
  if: '@if-Block',
  p: 'Absatz im @if',
  btn: 'Button mit (click)',
};

interface Line {
  code: string;
  part?: Part;
  /** Kommentarzeile */
  note?: boolean;
}

const CODE: Record<Phase, Line[]> = {
  create: [
    { code: 'ɵɵelementStart(0, "h1");', part: 'h1' },
    { code: 'ɵɵtext(1);', part: 'h1' },
    { code: 'ɵɵelementEnd();', part: 'h1' },
    { code: 'ɵɵconditionalCreate(2, Cond_2, 2, 1, "p");', part: 'if' },
    { code: 'ɵɵelementStart(3, "button");', part: 'btn' },
    { code: 'ɵɵlistener("click", () => ctx.add());', part: 'btn' },
    { code: 'ɵɵtext(4, "Mehr");', part: 'btn' },
    { code: 'ɵɵelementEnd();', part: 'btn' },
    { code: '// Cond_2: Inhalt von @if', note: true },
    { code: 'ɵɵelementStart(0, "p");', part: 'p' },
    { code: 'ɵɵtext(1);', part: 'p' },
    { code: 'ɵɵelementEnd();', part: 'p' },
  ],
  update: [
    { code: 'ɵɵadvance();', part: 'h1' },
    { code: 'ɵɵtextInterpolate(ctx.title());', part: 'h1' },
    { code: 'ɵɵadvance();', part: 'if' },
    { code: 'ɵɵconditional(ctx.count() > 0 ? 2 : -1);', part: 'if' },
    { code: '// Cond_2: Inhalt von @if', note: true },
    { code: 'const c = ɵɵnextContext();', part: 'p' },
    { code: 'ɵɵadvance();', part: 'p' },
    { code: 'ɵɵtextInterpolate1("", c.count(), " im Korb");', part: 'p' },
  ],
};

const EXPLAIN: Record<Part, Record<Phase, string>> = {
  h1: {
    create: 'Einmal beim ersten Rendern: Element h1 in Slot 0, ein leerer Textknoten in Slot 1.',
    update:
      'Bei jedem Durchlauf: einen Slot weiter (advance), dann title() lesen. Ins DOM schreibt Angular nur bei einem neuen Wert.',
  },
  if: {
    create:
      'Slot 2 wird ein Platzhalter. Der Inhalt steckt in einer eigenen Funktion (Cond_2) mit 2 Slots und 1 Bindung.',
    update:
      'Die Bedingung läuft bei jedem Durchlauf. 2 heißt: Block zeigen, -1: nichts zeigen. Knoten entstehen oder gehen nur beim Wechsel.',
  },
  p: {
    create: 'Läuft erst, wenn die Bedingung wahr wird. Die Slots zählen in der eingebetteten View wieder ab 0.',
    update: 'nextContext() holt die Komponente aus der äußeren View. Der Text ist Wert plus fester Rest.',
  },
  btn: {
    create: 'Der Listener wird einmal angehängt. Der feste Text „Mehr“ steht gleich im Code.',
    update: 'Keine Zeile: Der Button hat keine Bindung, die sich ändern kann.',
  },
};

const PHASES = [
  { value: 'create' as const, label: 'Erstellen' },
  { value: 'update' as const, label: 'Aktualisieren' },
];

export function TemplateCodePlayground() {
  const [part, setPart] = useState<Part>('if');
  const [phase, setPhase] = useState<Phase>('create');
  const lines = CODE[phase];
  const marked = lines.filter((l) => l.part === part).length;
  const phaseName = phase === 'create' ? 'Erstellen' : 'Aktualisieren';

  return (
    <Mini>
      <Playground
        title="Vom Template zum Code"
        task={<p>Tipp einen Teil des Templates an.</p>}
        onReset={() => {
          setPart('if');
          setPhase('create');
        }}
        controls={
          <div className="ngc-hide-legend">
            <Segmented label="Block der Template-Funktion" value={phase} options={PHASES} onChange={setPhase} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngc-split">
            <div className="ngc-pane">
              <ul className="ngc-tpl" aria-label="Teile des Templates">
                {TEMPLATE.map((t, i) => (
                  <li key={i} className={t.indent ? 'ngc-in' : undefined}>
                    {t.plain ? (
                      <code className="ngc-tpl-plain" data-on={part === t.part || undefined}>
                        {t.code}
                      </code>
                    ) : (
                      <button
                        type="button"
                        className="ngc-tpl-btn"
                        aria-pressed={part === t.part}
                        aria-label={`${t.code} (${PART_LABEL[t.part]})`}
                        onClick={() => setPart(t.part)}
                      >
                        <code>{t.code}</code>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="ngc-pane">
              <p className="ngc-pane-head">Modell (vereinfacht, nicht 1:1 der Output)</p>
              <pre
                className="ngc-code"
                aria-label={`Erzeugte Anweisungen, Block ${phaseName}, nach Compiler-Testfällen von Angular 22.3`}
              >
                {lines.map((l, i) => (
                  <span
                    key={i}
                    className={l.note ? 'ngc-line ngc-note' : 'ngc-line'}
                    data-on={l.part === part || undefined}
                  >
                    {l.part === part && <span className="sr-only">markiert: </span>}
                    {l.code}
                    {'\n'}
                  </span>
                ))}
              </pre>
            </div>
          </div>
        }
        result={
          <p role="status">
            <strong>
              {marked} {marked === 1 ? 'Zeile' : 'Zeilen'}.
            </strong>{' '}
            {EXPLAIN[part][phase]}
          </p>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Build oder Laufzeit?                                                                     */
/* ------------------------------------------------------------------------------------------ */

type When = 'build' | 'runtime';

interface Case {
  title: string;
  code: string;
  /** Antwort mit strictTemplates an / aus */
  strict: { when: When; code: string; why: string };
  basic?: { when: When; code: string; why: string };
}

const CASES: Case[] = [
  {
    title: 'Tippfehler im Selector',
    code: '<app-avtar [user]="user()" />',
    strict: {
      when: 'build',
      code: 'NG8001 (Fehler)',
      why: 'Der Compiler kennt jeden Selector aus imports. app-avtar passt auf nichts: unbekanntes Element.',
    },
  },
  {
    title: 'Signal ohne Klammern',
    code: '<h1>{{ title }}</h1>  <!-- title = signal(…) -->',
    strict: {
      when: 'build',
      code: 'NG8109 (Warnung)',
      why: 'Extended Diagnostic interpolatedSignalNotInvoked. Es ist eine Warnung, der Build läuft weiter.',
    },
    basic: {
      when: 'runtime',
      code: 'kein Code',
      why: 'Extended Diagnostics laufen nur mit strictTemplates. Im Browser steht ein falscher Text (im Dev-Modus [Signal: …]).',
    },
  },
  {
    title: 'String in Zahl-Input',
    code: '<app-counter [count]="\'5\'" />  <!-- count = input<number>(0) -->',
    strict: {
      when: 'build',
      code: 'TS2322 (Fehler)',
      why: 'Strict prüft, ob der Wert zum Input-Typ passt. string passt nicht zu number.',
    },
    basic: {
      when: 'runtime',
      code: 'kein Code',
      why: 'Der Basis-Modus prüft nicht, ob der Wert zum Input passt. Die Komponente bekommt still einen String.',
    },
  },
  {
    title: 'Tippfehler im @if',
    code: '@if (user(); as u) { <p>{{ u.nmae }}</p> }',
    strict: {
      when: 'build',
      code: 'TS2339 (Fehler)',
      why: 'Strict prüft auch eingebettete Views wie @if. nmae gibt es auf User nicht.',
    },
    basic: {
      when: 'runtime',
      code: 'kein Code',
      why: 'Der Basis-Modus prüft Inhalte von @if, @for und ng-template nicht. Im Browser bleibt der Absatz leer.',
    },
  },
  {
    title: 'inject() im Klick-Handler',
    code: 'onSave() { const log = inject(Logger); }',
    strict: {
      when: 'runtime',
      code: 'NG0203',
      why: 'Für TypeScript ist der Aufruf gültig. Erst beim Klick merkt Angular: kein Injection Context.',
    },
  },
  {
    title: 'Doppelte track-Schlüssel',
    code: '@for (p of products(); track p.name) { … }',
    strict: {
      when: 'runtime',
      code: 'NG0955 (Warnung)',
      why: 'Ob zwei Produkte gleich heißen, steht erst in den Daten. Angular warnt im Dev-Modus in der Konsole.',
    },
  },
];

export function BuildOderLaufzeitPlayground() {
  const [idx, setIdx] = useState(0);
  const [strict, setStrict] = useState(true);
  const [guess, setGuess] = useState<When | null>(null);

  const c = CASES[idx];
  const answer = !strict && c.basic ? c.basic : c.strict;
  const correct = guess === answer.when;

  const go = (i: number) => {
    setIdx(i);
    setGuess(null);
  };

  return (
    <Mini>
      <Playground
        title="Build oder Laufzeit?"
        task={<p>Wann fällt der Fehler auf? Danach strictTemplates aus.</p>}
        onReset={() => {
          setIdx(0);
          setStrict(true);
          setGuess(null);
        }}
        controls={
          <div className="ngc-ctl">
            <Toggle
              label="strictTemplates"
              hint={strict ? 'an (Standard in v22)' : 'aus (Basis-Modus)'}
              checked={strict}
              onChange={setStrict}
            />
            <nav className="ngc-cases" aria-label="Fälle">
              {CASES.map((k, i) => (
                <button
                  key={k.title}
                  type="button"
                  className="ngc-case"
                  aria-current={i === idx ? 'step' : undefined}
                  aria-label={`Fall ${i + 1}: ${k.title}`}
                  onClick={() => go(i)}
                >
                  {i + 1}
                </button>
              ))}
            </nav>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngc-quiz">
            <p className="ngc-case-title">
              Fall {idx + 1} von {CASES.length}: <strong>{c.title}</strong>
            </p>
            <pre className="ngc-snippet">
              <code>{c.code}</code>
            </pre>
            <div className="ngc-choices" role="group" aria-label="Wann fällt es auf?">
              <button
                type="button"
                className="ngc-choice"
                aria-pressed={guess === 'build'}
                onClick={() => setGuess('build')}
              >
                Beim Build
              </button>
              <button
                type="button"
                className="ngc-choice"
                aria-pressed={guess === 'runtime'}
                onClick={() => setGuess('runtime')}
              >
                Erst zur Laufzeit
              </button>
            </div>
          </div>
        }
        result={
          <div role="status" className="ngc-verdict" data-state={guess === null ? 'open' : correct ? 'ok' : 'no'}>
            {guess === null ? (
              <p>Wähl eine Antwort.</p>
            ) : (
              <p>
                <strong>
                  {correct ? 'Stimmt.' : 'Nicht ganz.'} {answer.when === 'build' ? 'Beim Build' : 'Erst zur Laufzeit'},{' '}
                  {answer.code}.
                </strong>{' '}
                {answer.why}
              </p>
            )}
          </div>
        }
        note={<>Modell nach angular.dev (Fehlerliste, Diagnostics), Angular 22.3.</>}
      />
    </Mini>
  );
}
