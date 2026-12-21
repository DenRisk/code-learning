'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-sync-async.css';

/*
 * Demo für javascript/sync-async.
 * Vorgegebenes Szenario: 6 Produkte werden gerendert, während Produkt 3 (Monitor) klickt der
 * Nutzer. Die Task-Reihenfolge wird mit einer kleinen Warteschlange in echtem JavaScript
 * berechnet (ein Task nach dem anderen, neue Tasks hinten anstellen). Mit echten Timern in
 * Node.js nachgeprüft: Der Klick landet direkt hinter dem Stück, in dem er passiert.
 * Keine Zeitmessung, keine Eingaben der Besucher.
 */

const PRODUCTS = ['Keyboard', 'Mouse', 'Monitor', 'Cable', 'Headset', 'Webcam'];
const CLICK_AT = 2; // Index von 'Monitor': Während dieses Produkts kommt der Klick

type Mode = '6' | '2' | '1';

const MODE_OPTIONS = [
  { value: '6' as const, label: 'Am Stück' },
  { value: '2' as const, label: 'Je 2' },
  { value: '1' as const, label: 'Je 1' },
];

type Task = { kind: 'render'; items: string[]; clickHere: boolean } | { kind: 'click' };

type QueueEntry = { kind: 'render'; start: number } | { kind: 'click' };

/** Spielt die Task Queue durch: Jeder Task läuft bis zum Ende, neue Tasks kommen hinten dran. */
function simulate(size: number) {
  const queue: QueueEntry[] = [{ kind: 'render', start: 0 }];
  const tasks: Task[] = [];
  let waited = 0;
  let clickPending = false;

  while (queue.length > 0) {
    const entry = queue.shift()!;
    if (entry.kind === 'click') {
      tasks.push({ kind: 'click' });
      clickPending = false;
      continue;
    }
    const indices = PRODUCTS.map((_, i) => i).slice(entry.start, entry.start + size);
    let clickHere = false;
    for (const i of indices) {
      // Der Klick kommt während dieses Produkts: Der Host stellt den Handler in die Queue
      if (i === CLICK_AT) {
        queue.push({ kind: 'click' });
        clickPending = true;
        clickHere = true;
      }
      if (clickPending) waited++;
    }
    tasks.push({ kind: 'render', items: indices.map((i) => PRODUCTS[i]), clickHere });
    // Am Ende des Stücks: nächstes Stück per setTimeout(…, 0) hinten anstellen
    const next = entry.start + size;
    if (next < PRODUCTS.length) queue.push({ kind: 'render', start: next });
  }
  return { tasks, waited };
}

function codeFor(mode: Mode): string {
  if (mode === '6') {
    return [
      'function renderAll() {',
      '  // alle 6 in einem Task',
      '  products.forEach(render);',
      '}',
      'renderAll();',
    ].join('\n');
  }
  return [
    'function renderChunk(start) {',
    `  const end = start + ${mode};`,
    '  products.slice(start, end)',
    '    .forEach(render);',
    '  if (end < products.length) {',
    '    setTimeout(() => renderChunk(end), 0);',
    '  }',
    '}',
    'renderChunk(0);',
  ].join('\n');
}

export function ChunkedRenderPlayground() {
  const [mode, setMode] = useState<Mode>('6');
  const { tasks, waited } = simulate(Number(mode));

  return (
    <div className="jssa-mini">
      <Playground
        title="Blockieren oder in Stücken?"
        task={null}
        onReset={() => setMode('6')}
        controls={<Segmented label="Produkte pro Task" value={mode} options={MODE_OPTIONS} onChange={setMode} />}
        previewLabel="Reihenfolge der Tasks"
        preview={
          <div className="jssa-stage">
            <pre className="jssa-code" aria-label="Code" tabIndex={0}>
              <code>{codeFor(mode)}</code>
            </pre>
            <ol className="jssa-tasks" aria-label="Tasks in der Reihenfolge, in der sie laufen">
              {tasks.map((t, i) => (
                <li key={i} className="jssa-task" data-kind={t.kind}>
                  <span className="jssa-task-nr">{`Task ${i + 1}`}</span>
                  {t.kind === 'click' ? (
                    <span>Klick-Handler</span>
                  ) : (
                    <span>
                      {t.items.join(', ')}
                      {t.clickHere ? <em className="jssa-arrive"> (Klick kommt)</em> : null}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <div role="status" className="jssa-result">
            <p>
              <strong>{`Der Klick wartet auf ${waited} ${waited === 1 ? 'Produkt' : 'Produkte'}.`}</strong>
              <br />
              Zwischen zwei Tasks ist der Thread frei für Klicks und Neuzeichnen.
            </p>
          </div>
        }
      />
    </div>
  );
}
