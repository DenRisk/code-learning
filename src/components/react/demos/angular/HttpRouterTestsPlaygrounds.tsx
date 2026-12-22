'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-http-router-tests.css';

/*
 * Zwei kleine Modelle für angular/http-router-tests (Mängelmelder einer Smart-City-App).
 * Hier läuft kein Angular und kein Vitest. Nachgebautes Verhalten, geprüft Dezember 2026
 * (angular.dev Guide „Test requests“, Quelltext packages/common/http/testing 22.3.x, vitest.dev API):
 * - Das Test-Backend legt jeden Request in eine Liste offener Requests, nichts geht ins Netz.
 * - expectOne() nimmt passende Requests aus der Liste; 0 oder mehr als 1 Treffer → Fehler.
 * - flush() antwortet (2xx → next + complete, sonst error). verify() wirft, wenn noch Requests offen sind.
 * - vi.spyOn() zeichnet Aufrufe auf und ruft weiter die echte Methode auf, bis mockReturnValue() o. Ä. sie ersetzt.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Das Test-Backend Schritt für Schritt                                                     */
/* ------------------------------------------------------------------------------------------ */

type Szenario = 'gut' | 'ohne' | 'doppelt';

interface Zustand {
  offen: string[];
  p?: 'wartet' | 'erfüllt';
  urteil?: 'ok' | 'rot';
  msg: string;
}

interface SzenarioInfo {
  zeilen: string[];
  schritte: Zustand[];
}

const REQ1 = '#1 GET …?seite=1';
const REQ2 = '#2 GET …?seite=1';

const SZENARIEN: Record<Szenario, SzenarioInfo> = {
  gut: {
    zeilen: [
      'p = firstValueFrom(api.liste(null, 1));',
      "req = ctrl.expectOne('/api/meldungen?seite=1');",
      'req.flush(MELDUNGEN);',
      'ctrl.verify(); // afterEach',
    ],
    schritte: [
      { offen: [REQ1], p: 'wartet', msg: 'Abonniert: Der Request liegt offen im Test-Backend. Nichts geht ins Netz.' },
      { offen: [], p: 'wartet', msg: 'expectOne() nimmt genau diesen Request aus der Liste. Noch hat niemand geantwortet.' },
      { offen: [], p: 'erfüllt', msg: 'flush() antwortet mit Status 200: next(MELDUNGEN), dann complete. p ist erfüllt.' },
      { offen: [], p: 'erfüllt', urteil: 'ok', msg: 'verify(): keine offenen Requests. Der Test ist grün.' },
    ],
  },
  ohne: {
    zeilen: [
      'p = firstValueFrom(api.liste(null, 1));',
      '// expectOne() vergessen',
      '// flush() vergessen',
      'ctrl.verify(); // afterEach',
    ],
    schritte: [
      { offen: [REQ1], p: 'wartet', msg: 'Abonniert: Der Request liegt offen im Test-Backend.' },
      { offen: [REQ1], p: 'wartet', msg: 'Niemand holt den Request ab. Er bleibt in der Liste.' },
      { offen: [REQ1], p: 'wartet', msg: 'Keine Antwort: p bleibt offen. Ein await p würde bis zum Timeout warten.' },
      { offen: [REQ1], p: 'wartet', urteil: 'rot', msg: 'verify() wirft: „Expected no open requests, found 1“. Der Test ist rot.' },
    ],
  },
  doppelt: {
    zeilen: [
      'liste$ = api.liste(null, 1);',
      'liste$.subscribe(); liste$.subscribe();',
      "req = ctrl.expectOne('/api/meldungen?seite=1');",
    ],
    schritte: [
      { offen: [], msg: 'Nur gebaut. Das Observable ist kalt, es gibt noch keinen Request.' },
      { offen: [REQ1, REQ2], msg: 'Zwei Abos, zwei Requests an dieselbe URL.' },
      { offen: [], urteil: 'rot', msg: 'expectOne() wirft: „found 2 requests“. Der Test deckt das doppelte Laden auf.' },
    ],
  },
};

const SZENARIO_OPTIONS: { value: Szenario; label: string }[] = [
  { value: 'gut', label: 'richtig' },
  { value: 'ohne', label: 'ohne expect' },
  { value: 'doppelt', label: '2 Abos' },
];

const START_MSG = 'Noch ist keine Zeile gelaufen. Drück „Nächste Zeile“.';

export function TestBackendPlayground() {
  const [szenario, setSzenario] = useState<Szenario>('gut');
  const [schritt, setSchritt] = useState(0);
  const info = SZENARIEN[szenario];
  const z: Zustand | undefined = schritt > 0 ? info.schritte[schritt - 1] : undefined;
  const fertig = schritt >= info.zeilen.length;

  const wechseln = (s: Szenario) => {
    setSzenario(s);
    setSchritt(0);
  };

  return (
    <div className="nghrt-mini">
      <Playground
        title="Das Test-Backend"
        task={<p>Lass den Test Zeile für Zeile laufen. Wann wird er rot?</p>}
        onReset={() => wechseln('gut')}
        controls={
          <div className="nghrt-ctl">
            <Segmented label="Test" value={szenario} options={SZENARIO_OPTIONS} onChange={wechseln} />
            <button
              type="button"
              className="btn btn-ghost nghrt-btn"
              onClick={() => setSchritt((n) => Math.min(n + 1, info.zeilen.length))}
              disabled={fertig}
            >
              Nächste Zeile
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghrt-stack">
            <ol className="nghrt-code" aria-label="Testcode">
              {info.zeilen.map((zeile, i) => (
                <li
                  key={zeile}
                  data-state={i + 1 === schritt ? 'jetzt' : i + 1 < schritt ? 'fertig' : undefined}
                  aria-current={i + 1 === schritt ? 'step' : undefined}
                >
                  <code>{zeile}</code>
                </li>
              ))}
            </ol>
            <div className="nghrt-backend">
              <p className="nghrt-head">Offen im Test-Backend</p>
              {z && z.offen.length > 0 ? (
                <ul className="nghrt-list">
                  {z.offen.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p className="nghrt-leer">leer</p>
              )}
            </div>
            <p className="nghrt-chips">
              {z?.p && <span className="nghrt-chip" data-on={z.p === 'erfüllt' || undefined}>p: {z.p}</span>}
              {z?.urteil && (
                <span className="nghrt-chip" data-urteil={z.urteil}>
                  {z.urteil === 'ok' ? 'Test grün' : 'Test rot'}
                </span>
              )}
            </p>
          </div>
        }
        result={
          <p role="status" className="nghrt-result">
            {z ? z.msg : START_MSG}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. vi.spyOn: beobachten oder ersetzen?                                                      */
/* ------------------------------------------------------------------------------------------ */

type Variante = 'echt' | 'spy' | 'mock';

interface VarianteInfo {
  code: string;
  rows: { feld: string; wert: string }[];
  msg: string;
}

const VARIANTEN: Record<Variante, VarianteInfo> = {
  echt: {
    code: 'seite.melden(); // ruft api.anlegen()',
    rows: [
      { feld: 'echtes anlegen()', wert: 'läuft' },
      { feld: 'Test-Backend', wert: 'POST offen' },
      { feld: 'Aufrufe gezählt', wert: 'nein' },
      { feld: 'Antwort von', wert: 'flush() im Test' },
    ],
    msg: 'Alles läuft echt bis zum Test-Backend. Du brauchst expectOne() und flush().',
  },
  spy: {
    code: "const spy = vi.spyOn(api, 'anlegen');\nseite.melden();",
    rows: [
      { feld: 'echtes anlegen()', wert: 'läuft' },
      { feld: 'Test-Backend', wert: 'POST offen' },
      { feld: 'Aufrufe gezählt', wert: '1' },
      { feld: 'Antwort von', wert: 'flush() im Test' },
    ],
    msg: 'vi.spyOn() zählt mit, ruft aber weiter die echte Methode auf. Der POST ist trotzdem offen.',
  },
  mock: {
    code: "vi.spyOn(api, 'anlegen')\n  .mockReturnValue(of(MELDUNG));\nseite.melden();",
    rows: [
      { feld: 'echtes anlegen()', wert: 'ersetzt' },
      { feld: 'Test-Backend', wert: 'kein Request' },
      { feld: 'Aufrufe gezählt', wert: '1' },
      { feld: 'Antwort von', wert: 'of(MELDUNG)' },
    ],
    msg: 'Erst mockReturnValue() ersetzt die Methode. Es gibt keinen Request, die Antwort steht fest.',
  },
};

const VARIANTE_OPTIONS: { value: Variante; label: string }[] = [
  { value: 'echt', label: 'kein Spy' },
  { value: 'spy', label: 'spyOn' },
  { value: 'mock', label: 'spyOn+mock' },
];

export function SpyPlayground() {
  const [variante, setVariante] = useState<Variante>('spy');
  const v = VARIANTEN[variante];

  return (
    <div className="nghrt-mini">
      <Playground
        title="Spy oder echte Methode?"
        task={<p>Was passiert bei „Melden“ im Test?</p>}
        onReset={() => setVariante('spy')}
        controls={
          <div className="nghrt-ctl">
            <Segmented label="Test-Code" value={variante} options={VARIANTE_OPTIONS} onChange={setVariante} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghrt-stack">
            <pre className="nghrt-pre">
              <code>{v.code}</code>
            </pre>
            <table className="nghrt-map">
              <caption className="sr-only">Was im Test passiert</caption>
              <thead>
                <tr>
                  <th scope="col">Merkmal</th>
                  <th scope="col">Ergebnis</th>
                </tr>
              </thead>
              <tbody>
                {v.rows.map((r) => (
                  <tr key={r.feld}>
                    <th scope="row">{r.feld}</th>
                    <td>
                      <code>{r.wert}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="nghrt-result">
            {v.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular und kein Vitest.</>}
      />
    </div>
  );
}
