'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-einfuehrung.css';

/*
 * Zwei kleine Modelle für typescript/einfuehrung (Shop-Beispiel: User, Order).
 * Hier läuft kein Compiler. Alle angezeigten Compilerergebnisse sind geprüft (Dezember 2026):
 * - TS2339 "Property 'name' does not exist on type 'User'." (Twoslash in der Lektion und tsc 7.0.2)
 * - res.json() hat den Typ any (Twoslash in der Lektion, „Die Grenzen von TypeScript“), darum meldet tsc beim
 *   API-Fall nichts.
 * - Die JavaScript-Ausgabe ist wörtlich die von tsc 7.0.2 mit Standardoptionen (Modul-Datei),
 *   auch mit Typfehler (noEmitOnError ist standardmäßig aus, tsc endet mit Code 2).
 * - Laufzeitwerte mit Node geprüft: 'Hallo ' + undefined = 'Hallo undefined';
 *   (('1999' + 490) / 100).toFixed(2) = '19994.90'.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wann fällt der Fehler auf?                                                               */
/* ------------------------------------------------------------------------------------------ */

type Lang = 'js' | 'ts';
type Bug = 'rename' | 'api';
type StationState = 'quiet' | 'found' | 'customer' | 'skipped';

interface Station {
  name: string;
  state: StationState;
  text: string;
}

const LANG_OPTIONS: { value: Lang; label: string }[] = [
  { value: 'js', label: 'JavaScript' },
  { value: 'ts', label: 'TypeScript' },
];
const BUG_OPTIONS: { value: Bug; label: string }[] = [
  { value: 'rename', label: 'Umbenannt' },
  { value: 'api', label: 'API-Daten' },
];

const ERR_2339 = "TS2339: Property 'name' does not exist on type 'User'.";

function codeFor(lang: Lang, bug: Bug): ReactNode {
  if (bug === 'rename') {
    return lang === 'js' ? (
      <>
        {'// header.js\nfunction greeting(user) {\n  return \'Hallo \' + user.'}
        <span className="tse-hot">name</span>
        {';\n}'}
      </>
    ) : (
      <>
        {'// header.ts\nfunction greeting(user: User): string {\n  return \'Hallo \' + user.'}
        <span className="tse-squiggle">name</span>
        {';\n}'}
      </>
    );
  }
  return (
    <>
      {lang === 'js' ? 'const order = await res.json();\n' : 'const order: Order = await res.json();\n'}
      {'formatPrice(order.subtotal + order.shipping);\n'}
      <span className="tse-com">{'// Server: "subtotal": "1999"'}</span>
    </>
  );
}

function stationsFor(lang: Lang, bug: Bug): Station[] {
  if (bug === 'rename' && lang === 'ts') {
    return [
      { name: 'Editor', state: 'found', text: ERR_2339 },
      { name: 'Build', state: 'found', text: 'tsc meldet denselben Fehler.' },
      { name: 'Browser', state: 'skipped', text: 'Fehler ist vorher behoben.' },
      { name: 'Kunde', state: 'skipped', text: 'sieht „Hallo Ada Lovelace“.' },
    ];
  }
  if (bug === 'rename') {
    return [
      { name: 'Editor', state: 'quiet', text: 'nichts gemeldet' },
      { name: 'Build', state: 'quiet', text: 'nichts gemeldet, kein Typprüfer' },
      { name: 'Browser', state: 'quiet', text: 'läuft ohne Fehlermeldung' },
      { name: 'Kunde', state: 'customer', text: 'sieht „Hallo undefined“' },
    ];
  }
  return [
    { name: 'Editor', state: 'quiet', text: lang === 'ts' ? 'nichts, res.json() ist any' : 'nichts gemeldet' },
    { name: 'Build', state: 'quiet', text: lang === 'ts' ? 'tsc: 0 Fehler' : 'nichts gemeldet' },
    { name: 'Browser', state: 'quiet', text: 'kein Absturz, falscher Wert' },
    { name: 'Kunde', state: 'customer', text: 'sieht „Gesamt: 19994.90 €“' },
  ];
}

function resultFor(lang: Lang, bug: Bug): string {
  if (bug === 'rename' && lang === 'ts') return 'Gefunden im Editor, beim Tippen. Der Compiler kennt die Form von User und meldet jede Stelle mit user.name.';
  if (bug === 'rename') return 'Gefunden beim Kunden. In JavaScript ist eine fehlende Eigenschaft einfach undefined, kein Fehler.';
  if (lang === 'ts') return 'Auch mit TypeScript erst beim Kunden: Der Compiler prüft deinen Code, nicht die Daten zur Laufzeit.';
  return 'Gefunden beim Kunden. Aus "1999" + 490 wird Text: "1999490", geteilt durch 100 also 19994.9.';
}

const STATE_LABEL: Record<StationState, string> = {
  quiet: 'still',
  found: 'Fehler gemeldet',
  customer: 'Fehler sichtbar',
  skipped: 'nicht erreicht',
};

export function FehlerZeitpunktPlayground() {
  const [lang, setLang] = useState<Lang>('js');
  const [bug, setBug] = useState<Bug>('rename');
  const stations = stationsFor(lang, bug);

  return (
    <div className="tse-mini">
      <Playground
        title="Wann fällt der Fehler auf?"
        task={<p>Wo wird derselbe Fehler zuerst sichtbar?</p>}
        onReset={() => {
          setLang('js');
          setBug('rename');
        }}
        controls={
          <div className="tse-ctl tse-ctl-inline">
            <Segmented label="Code" value={lang} options={LANG_OPTIONS} onChange={setLang} />
            <Segmented label="Fehler" value={bug} options={BUG_OPTIONS} onChange={setBug} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tse-stack">
            <pre className="tse-code" aria-label="Code an der fehlerhaften Stelle">
              <code>{codeFor(lang, bug)}</code>
            </pre>
            <ol className="tse-timeline" aria-label="Ablauf vom Schreiben bis zum Kunden">
              {stations.map((s) => (
                <li key={s.name} data-state={s.state}>
                  <span className="tse-st-name">{s.name}</span>
                  <span className="tse-st-text">
                    <span className="sr-only">{STATE_LABEL[s.state]}: </span>
                    {s.text}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="tse-result">
            {resultFor(lang, bug)}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Was bleibt nach dem Kompilieren?                                                         */
/* ------------------------------------------------------------------------------------------ */


/** Ein Stück einer Zeile. erase = verschwindet beim Kompilieren */
type Seg = string | { erase: string };

/** Quelltext user.ts als Zeilen. Eine Zeile ohne Text (leer) verschwindet in der Ausgabe ebenfalls. */
function tsLines(bug: boolean): { segs: Seg[]; whole?: boolean; error?: string }[] {
  return [
    { segs: [{ erase: 'export interface User {' }], whole: true },
    { segs: [{ erase: '  id: number;' }], whole: true },
    { segs: [{ erase: '  fullName: string;' }], whole: true },
    { segs: [{ erase: "  role: 'admin' | 'customer';" }], whole: true },
    { segs: [{ erase: '}' }], whole: true },
    { segs: [], whole: true },
    { segs: ['export function greeting(user', { erase: ': User' }, ')', { erase: ': string' }, ' {'] },
    bug
      ? { segs: ["  return 'Hallo ' + user.name;"], error: ERR_2339 }
      : { segs: ["  return 'Hallo ' + user.fullName;"] },
    { segs: ['}'] },
    { segs: [], whole: true },
    { segs: ['const admin', { erase: ': User' }, " = { id: 1, fullName: 'Ada Lovelace', role: 'admin' };"] },
    { segs: ['console.log(greeting(admin));'] },
  ];
}

/** Wörtliche Ausgabe von tsc 7.0.2 (Standardoptionen) */
function jsOutput(bug: boolean): string {
  return [
    'export function greeting(user) {',
    bug ? "    return 'Hallo ' + user.name;" : "    return 'Hallo ' + user.fullName;",
    '}',
    "const admin = { id: 1, fullName: 'Ada Lovelace', role: 'admin' };",
    'console.log(greeting(admin));',
  ].join('\n');
}

function erasureResult(js: boolean, bug: boolean): string {
  if (!js) {
    return bug
      ? 'TS2339 in Zeile 8. Was gibt tsc trotzdem aus?'
      : 'Durchgestrichen ist, was nur für den Prüfer da ist: das Interface und drei Annotationen.';
  }
  return bug
    ? 'tsc meldet den Fehler und schreibt user.js trotzdem (noEmitOnError ist aus). Im Browser: „Hallo undefined“.'
    : '12 Zeilen werden zu 5. Keine Typen mehr, also nichts, was zur Laufzeit prüfen könnte.';
}

export function TypeErasurePlayground() {
  const [js, setJs] = useState(false);
  const [bug, setBug] = useState(false);
  const lines = tsLines(bug);

  return (
    <div className="tse-mini">
      <Playground
        title="Was bleibt nach dem Kompilieren?"
        task={<p>Was fällt beim Kompilieren weg?</p>}
        onReset={() => {
          setJs(false);
          setBug(false);
        }}
        controls={
          <div className="tse-ctl">
            <Toggle label="Als JavaScript ausgeben" checked={js} onChange={setJs} />
            <Toggle label="Typfehler einbauen" checked={bug} onChange={setBug} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="tse-stack">
            {js ? (
              <pre className="tse-code" aria-label="Ausgabe user.js, erzeugt von tsc">
                <code>{jsOutput(bug)}</code>
              </pre>
            ) : (
              <pre className="tse-code tse-numbered" aria-label="user.ts, entfernte Teile durchgestrichen">
                <code>
                  {lines.map((l, i) => (
                    <span key={i} className="tse-line" data-whole={l.whole ? '' : undefined}>
                      <span className="tse-ln" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="tse-lc">
                        {l.segs.map((s, j) =>
                          typeof s === 'string' ? (
                            <span key={j}>{s}</span>
                          ) : (
                            <del key={j} className="tse-erase">
                              {s.erase}
                            </del>
                          ),
                        )}
                        {l.segs.length === 0 && ' '}
                      </span>
                      {l.error && <span className="tse-err">✗ {l.error}</span>}
                    </span>
                  ))}
                </code>
              </pre>
            )}
          </div>
        }
        result={
          <p role="status" className="tse-result">
            {erasureResult(js, bug)}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, Ergebnisse mit dem Compiler geprüft.</>}
      />
    </div>
  );
}
