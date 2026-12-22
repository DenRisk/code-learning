'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-e2e-tests.css';

/*
 * Zwei kleine Modelle für angular/e2e-tests (Bestellweg im Shop).
 * Hier läuft weder Angular noch Playwright noch ein Coverage-Werkzeug.
 * Nachgebautes Verhalten, geprüft Dezember 2026 (playwright.dev: Best Practices, Timeouts, Actionability, page.waitForTimeout):
 * - Eine feste Wartezeit prüft genau einmal, nach Ablauf der Zeit.
 * - Eine Web-First-Assertion (await expect(...).toBeVisible()) prüft wiederholt, bis die Bedingung gilt,
 *   höchstens bis zum Expect-Timeout (Standard 5 s).
 * - Coverage zählt, welche Anweisungen und Zweige liefen. Ob ein Test etwas prüft, misst sie nicht.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Feste Wartezeit oder Web-First-Assertion                                                  */
/* ------------------------------------------------------------------------------------------ */

type Strategie = 'fest1' | 'fest3' | 'web';

const STRATEGIEN: { value: Strategie; label: string }[] = [
  { value: 'fest1', label: '1 s fest' },
  { value: 'fest3', label: '3 s fest' },
  { value: 'web', label: 'web-first' },
];

const CODE: Record<Strategie, string> = {
  fest1: 'await page.waitForTimeout(1000);\nexpect(await danke.isVisible()).toBe(true);',
  fest3: 'await page.waitForTimeout(3000);\nexpect(await danke.isVisible()).toBe(true);',
  web: 'await expect(danke).toBeVisible();\n// prüft immer wieder, höchstens 5 s',
};

/** Antwortzeit des Servers in Sekunden, fünf Läufe */
const LAEUFE = [0.4, 0.9, 1.3, 0.6, 2.2];
const TIMEOUT = 5;
const SKALA = 5;

const fmt = (s: number) => s.toFixed(1).replace('.', ',');

export function WartenPlayground() {
  const [strategie, setStrategie] = useState<Strategie>('fest1');
  const [langsam, setLangsam] = useState(false);

  const faktor = langsam ? 2 : 1;
  const laeufe = LAEUFE.map((antwort0, i) => {
    const antwort = antwort0 * faktor;
    let pruefung: number;
    let gruen: boolean;
    if (strategie === 'web') {
      gruen = antwort <= TIMEOUT;
      pruefung = gruen ? antwort : TIMEOUT;
    } else {
      pruefung = strategie === 'fest1' ? 1 : 3;
      gruen = antwort <= pruefung;
    }
    return { nr: i + 1, antwort, pruefung, gruen };
  });

  const anzahlGruen = laeufe.filter((l) => l.gruen).length;
  const gesamt = laeufe.reduce((s, l) => s + l.pruefung, 0);

  let msg: string;
  if (strategie === 'web') {
    msg = 'Wartet nur so lange wie nötig. Immer grün, keine Zeit verschenkt.';
  } else if (anzahlGruen === 5) {
    msg = 'Alles grün, aber jeder Lauf wartet voll. Langsamer CI kippt es.';
  } else if (anzahlGruen === 0) {
    msg = 'Alles rot, obwohl die App läuft: Die Prüfung kommt zu früh.';
  } else {
    msg = `Nur ${anzahlGruen} von 5 grün, ohne Codeänderung: ein flackernder Test.`;
  }

  const reset = () => {
    setStrategie('fest1');
    setLangsam(false);
  };

  return (
    <div className="nge2e-mini">
      <Playground
        title="Warten oder raten?"
        task={<p>Fünf Läufe, verschieden schnelle Antworten.</p>}
        onReset={reset}
        controls={
          <div className="nge2e-ctl">
            <Segmented label="Prüfung" value={strategie} options={STRATEGIEN} onChange={setStrategie} />
            <Toggle label="CI langsam" checked={langsam} onChange={setLangsam} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nge2e-stack">
            <pre className="nge2e-code">
              <code>{CODE[strategie]}</code>
            </pre>
            <ol className="nge2e-runs" aria-label="Fünf Testläufe">
              {laeufe.map((l) => (
                <li
                  key={l.nr}
                  className="nge2e-run"
                  aria-label={`Lauf ${l.nr}: Antwort nach ${fmt(l.antwort)} s, geprüft bei ${fmt(l.pruefung)} s, ${l.gruen ? 'grün' : 'rot'}`}
                >
                  <span className="nge2e-run-nr" aria-hidden="true">
                    #{l.nr}
                  </span>
                  <span className="nge2e-track" aria-hidden="true">
                    <span className="nge2e-wait" style={{ width: `${(Math.min(l.pruefung, SKALA) / SKALA) * 100}%` }} />
                    <span className="nge2e-answer" style={{ left: `${(Math.min(l.antwort, SKALA) / SKALA) * 100}%` }} />
                  </span>
                  <span className="nge2e-verdict" data-ok={l.gruen || undefined} aria-hidden="true">
                    {l.gruen ? 'grün' : 'rot'}
                  </span>
                </li>
              ))}
            </ol>
            <p className="nge2e-legend" aria-hidden="true">
              <span className="nge2e-key nge2e-key-wait" /> gewartet
              <span className="nge2e-key nge2e-key-answer" /> Antwort da · Skala 0–5 s
            </p>
          </div>
        }
        computed={[
          { label: 'grün', value: `${anzahlGruen} von 5` },
          { label: 'gewartet', value: `${fmt(gesamt)} s` },
        ]}
        result={
          <p role="status" className="nge2e-result">
            {msg}
          </p>
        }
        note={<>Modell, kein echtes Playwright. Antwortzeiten fest vorgegeben.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Coverage misst, was lief, nicht was stimmt                                                */
/* ------------------------------------------------------------------------------------------ */

type Testfall = 'ohne' | 'zwanzig' | 'fuenfzig';

const FAELLE: { value: Testfall; label: string }[] = [
  { value: 'ohne', label: 'kein expect' },
  { value: 'zwanzig', label: '20 €' },
  { value: 'fuenfzig', label: '50 €' },
];

/** Zeilen der Funktion; anweisung = welche Anweisung dort steht, sonst null */
const FUNKTION: { text: string; anweisung: 'if' | 'frei' | 'kosten' | null }[] = [
  { text: 'export function versandkosten(summe: number) {', anweisung: null },
  { text: '  if (summe > 50) {', anweisung: 'if' },
  { text: '    return 0;', anweisung: 'frei' },
  { text: '  }', anweisung: null },
  { text: '  return 4.95;', anweisung: 'kosten' },
  { text: '}', anweisung: null },
];

interface FallInfo {
  test: string;
  gelaufen: ('if' | 'frei' | 'kosten')[];
  zweige: number;
  gruen: boolean;
  msg: string;
}

const FALL_INFO: Record<Testfall, FallInfo> = {
  ohne: {
    test: "it('rechnet', () => {\n  versandkosten(20);\n  versandkosten(80);\n});",
    gelaufen: ['if', 'frei', 'kosten'],
    zweige: 2,
    gruen: true,
    msg: '100 % Abdeckung, grün, aber nichts geprüft. Der Fehler bei genau 50 € bleibt.',
  },
  zwanzig: {
    test: "it('kostet unter 50 €', () => {\n  expect(versandkosten(20)).toBe(4.95);\n});",
    gelaufen: ['if', 'kosten'],
    zweige: 1,
    gruen: true,
    msg: 'Ein echter Test, grün. Die Grenze prüft er nicht, also findet er den Fehler nicht.',
  },
  fuenfzig: {
    test: "it('ist ab 50 € frei', () => {\n  expect(versandkosten(50)).toBe(0);\n});",
    gelaufen: ['if', 'kosten'],
    zweige: 1,
    gruen: false,
    msg: 'Weniger Abdeckung, aber rot: erwartet 0, erhalten 4.95. Der Grenzfall findet den Fehler.',
  },
};

export function CoveragePlayground() {
  const [fall, setFall] = useState<Testfall>('ohne');
  const f = FALL_INFO[fall];
  const zeilen = f.gelaufen.length;

  return (
    <div className="nge2e-mini">
      <Playground
        title="Abgedeckt ≠ geprüft"
        task={<p>Ab 50 € ist der Versand frei. Welcher Test findet den Fehler?</p>}
        onReset={() => setFall('ohne')}
        controls={
          <div className="nge2e-ctl">
            <Segmented label="Test" value={fall} options={FAELLE} onChange={setFall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nge2e-stack">
            <pre className="nge2e-code">
              <code>{f.test}</code>
            </pre>
            <ol className="nge2e-cov" aria-label="Funktion versandkosten mit Abdeckung je Zeile">
              {FUNKTION.map((z, i) => {
                const lief = z.anweisung ? f.gelaufen.includes(z.anweisung) : null;
                return (
                  <li key={i} data-cov={lief === null ? undefined : lief ? 'ja' : 'nein'}>
                    <code>{z.text}</code>
                    {lief === false && <span className="sr-only"> (nicht ausgeführt)</span>}
                    {lief === true && <span className="sr-only"> (ausgeführt)</span>}
                  </li>
                );
              })}
            </ol>
          </div>
        }
        computed={[
          { label: 'Anweisungen', value: `${zeilen} von 3` },
          { label: 'Zweige', value: `${f.zweige} von 2` },
          { label: 'Test', value: f.gruen ? 'grün' : 'rot' },
        ]}
        result={
          <p role="status" className="nge2e-result">
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular und keine echte Messung.</>}
      />
    </div>
  );
}
