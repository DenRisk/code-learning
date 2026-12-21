'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-async-await.css';

/*
 * Demo für javascript/async-await: Nacheinander oder gleichzeitig?
 * Drei vorgegebene Fake-Anfragen (echte Promises mit setTimeout 30, 10 und 20 ms, kein Netzwerk).
 * Bei jeder Auswahl laufen die echten Varianten for…of + await, Promise.all und forEach mit
 * async-Callback. Angezeigt wird die echte Reihenfolge der Start- und Ende-Ereignisse und der
 * Moment, in dem die Funktion „Fertig“ meldet. Nichts ist hart verdrahtet, Besucher geben nichts ein.
 */

type Mode = 'seq' | 'all' | 'forEach';

const MODES = [
  { value: 'seq' as const, label: 'for…of' },
  { value: 'all' as const, label: 'Promise.all' },
  { value: 'forEach' as const, label: 'forEach' },
];

const REQUESTS = [
  { name: 'user', ms: 30 },
  { name: 'products', ms: 10 },
  { name: 'reviews', ms: 20 },
];

type Event = { kind: 'start' | 'end'; name: string } | { kind: 'done' };

/** Führt die gewählte Variante echt aus und sammelt die Ereignisse in ihrer echten Reihenfolge. */
async function runMode(mode: Mode): Promise<Event[]> {
  const events: Event[] = [];
  const pending: Promise<string>[] = [];

  function request(name: string): Promise<string> {
    const ms = REQUESTS.find((r) => r.name === name)?.ms ?? 10;
    events.push({ kind: 'start', name });
    const p = new Promise<string>((resolve) =>
      setTimeout(() => {
        events.push({ kind: 'end', name });
        resolve(name);
      }, ms),
    );
    pending.push(p);
    return p;
  }

  const names = REQUESTS.map((r) => r.name);

  async function loadPage() {
    if (mode === 'seq') {
      for (const name of names) {
        await request(name);
      }
    } else if (mode === 'all') {
      await Promise.all(names.map((name) => request(name)));
    } else {
      names.forEach(async (name) => {
        await request(name);
      });
    }
    events.push({ kind: 'done' });
  }

  await loadPage();
  // Bei forEach laufen die Anfragen nach „Fertig“ weiter: auf alle warten, bevor angezeigt wird
  await Promise.all(pending);
  return events;
}

const CODE: Record<Mode, string> = {
  seq: [
    'async function loadPage() {',
    '  for (const name of names) {',
    '    await request(name);',
    '  }',
    "  console.log('Fertig');",
    '}',
  ].join('\n'),
  all: [
    'async function loadPage() {',
    '  await Promise.all(',
    '    names.map((name) => request(name)),',
    '  );',
    "  console.log('Fertig');",
    '}',
  ].join('\n'),
  forEach: [
    'async function loadPage() {',
    '  names.forEach(async (name) => {',
    '    await request(name);',
    '  });',
    "  console.log('Fertig');",
    '}',
  ].join('\n'),
};

const WHY: Record<Mode, string> = {
  seq: 'Jede Anfrage startet erst, wenn die vorige fertig ist. Die Wartezeiten addieren sich.',
  all: 'Alle starten sofort, Promise.all wartet auf die letzte. Dauert so lange wie die langsamste.',
  forEach: 'forEach wartet nicht auf die async-Callbacks. „Fertig“ kommt, bevor eine Anfrage fertig ist.',
};

export function SequentialOrConcurrentPlayground() {
  const [mode, setMode] = useState<Mode>('seq');
  const [run, setRun] = useState<{ mode: Mode; events: Event[] } | null>(null);

  useEffect(() => {
    let cancelled = false;
    runMode(mode).then((events) => {
      if (!cancelled) setRun({ mode, events });
    });
    return () => {
      cancelled = true;
    };
  }, [mode]);

  const current = run && run.mode === mode ? run : null;

  return (
    <div className="jsaw-mini">
      <Playground
        title="Nacheinander oder gleichzeitig?"
        task={null}
        onReset={() => setMode('seq')}
        controls={<Segmented label="Variante" value={mode} options={MODES} onChange={setMode} />}
        previewLabel="Code und Ablauf"
        preview={
          <div className="jsaw-stage">
            <pre className="jsaw-code" aria-label="Code" tabIndex={0}>
              <code>{CODE[mode]}</code>
            </pre>
            <p className="jsaw-legend">user 30 ms · products 10 ms · reviews 20 ms</p>
            <ol className="jsaw-events" aria-label="Ablauf in der echten Reihenfolge">
              {current
                ? current.events.map((e, i) =>
                    e.kind === 'done' ? (
                      <li key={i} className="jsaw-event" data-kind="done">
                        Fertig
                      </li>
                    ) : (
                      <li key={i} className="jsaw-event" data-kind={e.kind}>
                        <span className="jsaw-tag">{e.kind === 'start' ? 'Start' : 'Ende'}</span>
                        <span>{e.name}</span>
                      </li>
                    ),
                  )
                : null}
            </ol>
          </div>
        }
        result={
          <div role="status" className="jsaw-result">
            <p>{current ? WHY[mode] : 'Läuft …'}</p>
          </div>
        }
      />
    </div>
  );
}
