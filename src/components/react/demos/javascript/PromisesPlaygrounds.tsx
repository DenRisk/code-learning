'use client';

import { useEffect, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-promises.css';

/*
 * Demo für javascript/promises: Promise-Kombinatoren.
 * Drei vorgegebene „Anfragen“ (echte Promises mit setTimeout 20, 30 und 40 ms) und ein
 * vorgegebenes Szenario. Bei jeder Auswahl laufen echtes Promise.all / allSettled / race / any.
 * Angezeigt werden die echte Reihenfolge der Antworten, der Moment, in dem das Ergebnis
 * feststeht, und das echte Ergebnis. Nichts ist hart verdrahtet, Besucher geben nichts ein.
 */

type Combinator = 'all' | 'allSettled' | 'race' | 'any';
type Scenario = 'ok' | 'one' | 'none';

const COMBINATORS = [
  { value: 'all' as const, label: 'Promise.all' },
  { value: 'allSettled' as const, label: 'Promise.allSettled' },
  { value: 'race' as const, label: 'Promise.race' },
  { value: 'any' as const, label: 'Promise.any' },
];

const SCENARIOS = [
  { value: 'ok' as const, label: 'Alle klappen' },
  { value: 'one' as const, label: 'reviews scheitert' },
  { value: 'none' as const, label: 'Alle scheitern' },
];

const REQUESTS = [
  { name: 'products', ms: 40, value: '12 Produkte' },
  { name: 'reviews', ms: 20, value: '4,5 Sterne' },
  { name: 'stock', ms: 30, value: '3 auf Lager' },
];

const fails = (scenario: Scenario, name: string) => scenario === 'none' || (scenario === 'one' && name === 'reviews');

type Event = { kind: 'request'; name: string; ms: number; ok: boolean } | { kind: 'result' };
type Outcome = { ok: true; value: unknown } | { ok: false; reason: unknown };

/** Startet die drei Anfragen und den Kombinator echt und sammelt, was in welcher Reihenfolge passiert. */
function runScenario(combinator: Combinator, scenario: Scenario): Promise<{ events: Event[]; outcome: Outcome }> {
  const events: Event[] = [];
  const promises = REQUESTS.map(
    (r) =>
      new Promise<string>((resolve, reject) => {
        setTimeout(() => {
          const ok = !fails(scenario, r.name);
          events.push({ kind: 'request', name: r.name, ms: r.ms, ok });
          if (ok) resolve(r.value);
          else reject(new Error(`${r.name} 503`));
        }, r.ms);
      }),
  );
  const combined: Promise<unknown> =
    combinator === 'all'
      ? Promise.all(promises)
      : combinator === 'allSettled'
        ? Promise.allSettled(promises)
        : combinator === 'race'
          ? Promise.race(promises)
          : Promise.any(promises);

  let outcome: Outcome = { ok: false, reason: null };
  const settled = combined.then(
    (value) => {
      outcome = { ok: true, value };
      events.push({ kind: 'result' });
    },
    (reason) => {
      outcome = { ok: false, reason };
      events.push({ kind: 'result' });
    },
  );
  // Erst fertig, wenn alle Anfragen beantwortet sind und das Ergebnis feststeht
  return Promise.allSettled([...promises, settled]).then(() => ({ events, outcome }));
}

function formatValue(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return `[${v.map(formatValue).join(', ')}]`;
  return String(v);
}

function formatReason(r: unknown): string {
  // Bei AggregateError nur Typ und Anzahl: Die Meldung formuliert jeder Browser anders
  if (r instanceof AggregateError) return `AggregateError (${r.errors.length} Fehler in err.errors)`;
  if (r instanceof Error) return `Error: ${r.message}`;
  return String(r);
}

function whyText(combinator: Combinator, outcome: Outcome): string {
  switch (combinator) {
    case 'all':
      return outcome.ok
        ? 'Alle erfüllt. Die Werte stehen in der Reihenfolge des Arrays, nicht in der Reihenfolge der Antworten.'
        : 'Der erste Fehler entscheidet sofort. Die übrigen Anfragen laufen trotzdem weiter.';
    case 'allSettled':
      return 'Wartet auf alle und wird nie abgelehnt. Jeder Eintrag sagt, ob er geklappt hat.';
    case 'race':
      return 'Das erste fertige Promise entscheidet, egal ob Erfolg oder Fehler.';
    case 'any':
      return outcome.ok
        ? 'Der erste Erfolg entscheidet. Fehler davor werden übergangen.'
        : 'Alle abgelehnt. Erst dann lehnt any ab, mit allen Fehlern gesammelt.';
  }
}

function codeFor(combinator: Combinator): string {
  return [
    'const requests = [',
    "  load('products'), // 40 ms",
    "  load('reviews'),  // 20 ms",
    "  load('stock'),    // 30 ms",
    '];',
    `Promise.${combinator}(requests)`,
  ].join('\n');
}

export function CombinatorPlayground() {
  const [combinator, setCombinator] = useState<Combinator>('all');
  const [scenario, setScenario] = useState<Scenario>('one');
  const key = `${combinator}/${scenario}`;
  const [run, setRun] = useState<{ key: string; events: Event[]; outcome: Outcome } | null>(null);

  useEffect(() => {
    let cancelled = false;
    runScenario(combinator, scenario).then((r) => {
      if (!cancelled) setRun({ key, ...r });
    });
    return () => {
      cancelled = true;
    };
  }, [combinator, scenario, key]);

  const current = run && run.key === key ? run : null;

  return (
    <div className="jspr-mini">
      <Playground
        title="Promise-Kombinatoren"
        task={null}
        onReset={() => {
          setCombinator('all');
          setScenario('one');
        }}
        controls={
          <div className="jspr-controls">
            <Select label="Kombinator" value={combinator} options={COMBINATORS} onChange={setCombinator} />
            <Select label="Szenario" value={scenario} options={SCENARIOS} onChange={setScenario} />
          </div>
        }
        previewLabel="Code und Ablauf"
        preview={
          <div className="jspr-stage">
            <pre className="jspr-code" aria-label="Code" tabIndex={0}>
              <code>{codeFor(combinator)}</code>
            </pre>
            <ol className="jspr-events" aria-label="Ablauf in der echten Reihenfolge">
              {current
                ? current.events.map((e, i) =>
                    e.kind === 'result' ? (
                      <li key={i} className="jspr-event" data-kind="result">
                        Ergebnis steht fest
                      </li>
                    ) : (
                      <li key={i} className="jspr-event" data-ok={e.ok ? 'true' : 'false'}>
                        <span className="jspr-ms">{`${e.ms} ms`}</span>
                        <span>{`${e.name}: ${e.ok ? 'erfüllt' : 'abgelehnt'}`}</span>
                      </li>
                    ),
                  )
                : null}
            </ol>
          </div>
        }
        result={
          <div role="status" className="jspr-result">
            {current ? (
              <>
                <p>
                  <strong>{current.outcome.ok ? 'Erfüllt mit: ' : 'Abgelehnt mit: '}</strong>
                  {current.outcome.ok && combinator === 'allSettled' ? null : (
                    <code>{current.outcome.ok ? formatValue(current.outcome.value) : formatReason(current.outcome.reason)}</code>
                  )}
                </p>
                {current.outcome.ok && combinator === 'allSettled' ? (
                  <ul className="jspr-settled">
                    {(current.outcome.value as PromiseSettledResult<string>[]).map((r, i) => (
                      <li key={REQUESTS[i].name}>
                        <code>
                          {r.status === 'fulfilled' ? `fulfilled: ${formatValue(r.value)}` : `rejected: ${formatReason(r.reason)}`}
                        </code>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p>{whyText(combinator, current.outcome)}</p>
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
