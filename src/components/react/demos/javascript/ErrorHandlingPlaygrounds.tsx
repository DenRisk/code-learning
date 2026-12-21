'use client';

import { useEffect, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-error-handling.css';

/*
 * Demo für javascript/error-handling: Wo wird der Fehler gefangen?
 * Fünf vorgegebene Szenarien. Bei jeder Auswahl läuft der passende Code echt: echtes throw, echter
 * setTimeout, echte async-Funktion, echte Klasse mit extends Error. Angezeigt werden, ob das umgebende
 * catch gegriffen hat, und das echte err.name und err.message. Besucher geben nichts ein.
 *
 * Damit die Seite keine echten ungefangenen Fehler meldet, fängt die Demo die zwei ungefangenen Fälle
 * selbst ab: den Fehler im Timer ganz oben im Callback (Stellvertreter für das error-Event) und die
 * Ablehnung mit einem nachträglich angehängten catch (Stellvertreter für unhandledrejection).
 * Ob das catch im Beispielcode gegriffen hat, wird trotzdem echt gemessen.
 */

type Scenario = 'sync' | 'timeout' | 'noawait' | 'await' | 'custom';
type CaughtBy = 'catch' | 'error-event' | 'unhandledrejection';
type Outcome = { caughtBy: CaughtBy; name: string; message: string; extra?: [string, string] };

const SCENARIOS = [
  { value: 'sync' as const, label: 'Synchrones throw' },
  { value: 'timeout' as const, label: 'throw in setTimeout' },
  { value: 'noawait' as const, label: 'Promise ohne await' },
  { value: 'await' as const, label: 'Promise mit await' },
  { value: 'custom' as const, label: 'Eigene ValidationError' },
];

const CODE: Record<Scenario, string> = {
  sync: [
    'function validateCart(items) {',
    '  if (items.length === 0)',
    "    throw new Error('Warenkorb ist leer');",
    '}',
    'try {',
    '  validateCart([]);',
    '} catch (err) { show(err); }',
  ].join('\n'),
  timeout: [
    'try {',
    '  setTimeout(() => {',
    "    throw new Error('Fehler im Timer');",
    '  }, 0);',
    '} catch (err) { show(err); }',
  ].join('\n'),
  noawait: [
    'async function loadProduct(id) {',
    '  throw new Error(`Produkt ${id} fehlt`);',
    '}',
    'try {',
    '  loadProduct(99); // ohne await',
    '} catch (err) { show(err); }',
  ].join('\n'),
  await: [
    'async function loadProduct(id) {',
    '  throw new Error(`Produkt ${id} fehlt`);',
    '}',
    '// in einer async-Funktion:',
    'try {',
    '  await loadProduct(99);',
    '} catch (err) { show(err); }',
  ].join('\n'),
  custom: [
    'try {',
    "  validateEmail('ada');",
    '} catch (err) {',
    '  if (!(err instanceof ValidationError)) throw err;',
    '  show(err);',
    '}',
  ].join('\n'),
};

const WHY: Record<Scenario, string> = {
  sync: 'Der Fehler entsteht, während try läuft. Er wandert zum Aufrufer, und das catch fängt ihn.',
  timeout: 'try ist längst fertig, wenn der Timer feuert. Der Fehler landet ungefangen beim globalen error-Event.',
  noawait: 'Ohne await wartet try nicht. Die Ablehnung kommt später und bleibt ungefangen.',
  await: 'await wirft die Ablehnung an dieser Stelle. Deshalb greift das normale catch.',
  custom: 'Das catch erkennt die eigene Klasse mit instanceof und behandelt nur sie. Alles andere würfe es weiter.',
};

const CAUGHT_LABEL: Record<CaughtBy, string> = {
  catch: 'vom catch im Beispiel',
  'error-event': 'von keinem catch: Uncaught, error-Event',
  unhandledrejection: 'von keinem catch: unhandledrejection',
};

class ValidationError extends Error {
  field: string;
  constructor(field: string, message: string) {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
  }
}

function validateCart(items: unknown[]) {
  if (items.length === 0) throw new Error('Warenkorb ist leer');
}

async function loadProduct(id: number): Promise<never> {
  throw new Error(`Produkt ${id} fehlt`);
}

function validateEmail(email: string) {
  if (!email.includes('@')) throw new ValidationError('email', 'E-Mail braucht ein @');
}

const describe = (err: unknown, caughtBy: CaughtBy, extra?: [string, string]): Outcome =>
  err instanceof Error
    ? { caughtBy, name: err.name, message: err.message, extra }
    : { caughtBy, name: typeof err, message: String(err), extra };

/** Führt das Szenario echt aus und meldet, wer den Fehler gefangen hat. */
function runScenario(scenario: Scenario): Promise<Outcome> {
  switch (scenario) {
    case 'sync':
      try {
        validateCart([]);
      } catch (err) {
        return Promise.resolve(describe(err, 'catch'));
      }
      return Promise.reject(new Error('unerwartet: kein Fehler'));

    case 'timeout':
      return new Promise((resolve) => {
        try {
          setTimeout(() => {
            // Stellvertreter für das globale error-Event (siehe Kommentar oben)
            try {
              throw new Error('Fehler im Timer');
            } catch (err) {
              resolve(describe(err, 'error-event'));
            }
          }, 0);
        } catch (err) {
          resolve(describe(err, 'catch'));
        }
      });

    case 'noawait':
      return new Promise((resolve) => {
        let caught = false;
        let promise: Promise<never> | undefined;
        try {
          promise = loadProduct(99); // ohne await
        } catch {
          caught = true;
        }
        // Stellvertreter für unhandledrejection (siehe Kommentar oben)
        promise?.catch((err: unknown) => resolve(describe(err, caught ? 'catch' : 'unhandledrejection')));
      });

    case 'await':
      return (async () => {
        try {
          await loadProduct(99);
        } catch (err) {
          return describe(err, 'catch');
        }
        throw new Error('unerwartet: kein Fehler');
      })();

    case 'custom':
      try {
        validateEmail('ada');
      } catch (err) {
        if (!(err instanceof ValidationError)) throw err;
        return Promise.resolve(describe(err, 'catch', ['err.field', `'${err.field}'`]));
      }
      return Promise.reject(new Error('unerwartet: kein Fehler'));
  }
}

export function CatchFinder() {
  const [scenario, setScenario] = useState<Scenario>('timeout');
  const [result, setResult] = useState<{ scenario: Scenario; outcome: Outcome } | null>(null);

  useEffect(() => {
    let cancelled = false;
    runScenario(scenario).then((outcome) => {
      if (!cancelled) setResult({ scenario, outcome });
    });
    return () => {
      cancelled = true;
    };
  }, [scenario]);

  const current = result && result.scenario === scenario ? result.outcome : null;

  return (
    <div className="jserr-mini">
      <Playground
        title="Wo wird der Fehler gefangen?"
        task={null}
        onReset={() => setScenario('timeout')}
        controls={<Select label="Szenario" value={scenario} options={SCENARIOS} onChange={setScenario} />}
        previewLabel="Code"
        preview={
          <pre className="jserr-code" aria-label="Code des Szenarios" tabIndex={0}>
            <code>{CODE[scenario]}</code>
          </pre>
        }
        result={
          <div role="status" className="jserr-result">
            {current ? (
              <>
                <p className="jserr-verdict" data-caught={current.caughtBy === 'catch' ? 'true' : 'false'}>
                  <strong>Gefangen: </strong>
                  {CAUGHT_LABEL[current.caughtBy]}
                </p>
                <dl className="jserr-facts">
                  <dt>err.name</dt>
                  <dd>
                    <code>{`'${current.name}'`}</code>
                  </dd>
                  <dt>err.message</dt>
                  <dd>
                    <code>{`'${current.message}'`}</code>
                  </dd>
                  {current.extra ? (
                    <>
                      <dt>{current.extra[0]}</dt>
                      <dd>
                        <code>{current.extra[1]}</code>
                      </dd>
                    </>
                  ) : null}
                </dl>
                <p>{WHY[scenario]}</p>
              </>
            ) : (
              <p>Läuft …</p>
            )}
          </div>
        }
      />
    </div>
  );
}
