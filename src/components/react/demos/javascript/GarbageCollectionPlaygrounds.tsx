'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-garbage-collection.css';

/*
 * Demo für javascript/garbage-collection: Mark-and-Sweep an vorgegebenen Objektgraphen.
 * Sicherheit: Es wird keine Eingabe ausgeführt. Der Besucher wählt nur einen fest eingebauten Graphen
 * und eine Phase. Welche Objekte erreichbar sind (Markieren) und wie viele Verweise auf jedes zeigen
 * (zum Vergleich mit Referenzzählung), rechnet echtes JavaScript im Browser aus dem Graphen aus.
 * Modell: Echte Engines arbeiten generationell, inkrementell und nebenläufig; das Prinzip bleibt.
 */

type GraphId = 'reassign' | 'cycle' | 'listener' | 'removed';
type Phase = 'start' | 'mark' | 'sweep';

interface GraphNode {
  id: string;
  /** Anzeige, kurz */
  label: string;
  /** Wurzel: Startpunkt der Markierung */
  root?: boolean;
  /** Auf welche Knoten dieser Knoten zeigt */
  refs: string[];
}

interface Graph {
  label: string;
  code: string;
  nodes: GraphNode[];
  /** Ein kurzer Satz nach dem Fegen, warum das Ergebnis so ist */
  lesson: string;
}

const GRAPHS: Record<GraphId, Graph> = {
  reassign: {
    label: 'Neuzuweisung',
    code: `let cart = { item: keyboard };
cart = { item: null };`,
    nodes: [
      { id: 'global', label: 'global', root: true, refs: ['keyboard', 'cartNew'] },
      { id: 'keyboard', label: 'keyboard', refs: [] },
      { id: 'cartOld', label: 'cart alt', refs: ['keyboard'] },
      { id: 'cartNew', label: 'cart neu', refs: [] },
    ],
    lesson: 'Ein Pfeil aus dem Müll zählt nicht: keyboard bleibt nur wegen global.',
  },
  cycle: {
    label: 'Zyklus',
    code: `const shop = { name: 'Shop' };
checkout(); // order ↔ customer`,
    nodes: [
      { id: 'global', label: 'global', root: true, refs: ['shop'] },
      { id: 'shop', label: 'shop', refs: [] },
      { id: 'order', label: 'order', refs: ['customer'] },
      { id: 'customer', label: 'customer', refs: ['order'] },
    ],
    lesson: 'Je 1 Verweis, trotzdem frei. Referenzzählung behielte den Zyklus.',
  },
  listener: {
    label: 'Listener',
    code: `window.onresize = onResize;
// Dialog zu, onResize nutzt ihn`,
    nodes: [
      { id: 'window', label: 'window', root: true, refs: ['onResize'] },
      { id: 'onResize', label: 'onResize', refs: ['dialog', 'report'] },
      { id: 'dialog', label: 'dialog', refs: [] },
      { id: 'report', label: 'report', refs: [] },
    ],
    lesson: 'window hält den Listener, er hält den Rest: ein Leck.',
  },
  removed: {
    label: 'Abgemeldet',
    code: `window.onresize = null;
// beim Schließen des Dialogs`,
    nodes: [
      { id: 'window', label: 'window', root: true, refs: [] },
      { id: 'onResize', label: 'onResize', refs: ['dialog', 'report'] },
      { id: 'dialog', label: 'dialog', refs: [] },
      { id: 'report', label: 'report', refs: [] },
    ],
    lesson: 'Von window führt kein Weg mehr hin.',
  },
};

const GRAPH_OPTIONS = (Object.keys(GRAPHS) as GraphId[]).map((id) => ({ value: id, label: GRAPHS[id].label }));
const PHASE_OPTIONS: { value: Phase; label: string }[] = [
  { value: 'start', label: 'Start' },
  { value: 'mark', label: 'Markieren' },
  { value: 'sweep', label: 'Fegen' },
];

/** Markieren: von den Wurzeln aus allen Pfeilen folgen (Breitensuche) */
function markReachable(nodes: GraphNode[]): Set<string> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const marked = new Set<string>();
  const todo = nodes.filter((n) => n.root).map((n) => n.id);
  while (todo.length > 0) {
    const id = todo.shift() as string;
    if (marked.has(id)) continue;
    marked.add(id);
    for (const ref of byId.get(id)?.refs ?? []) todo.push(ref);
  }
  return marked;
}

/** Wie viele Pfeile zeigen auf jeden Knoten (das, was Referenzzählung sähe) */
function countIncoming(nodes: GraphNode[]): Map<string, number> {
  const counts = new Map(nodes.map((n) => [n.id, 0]));
  for (const n of nodes) for (const ref of n.refs) counts.set(ref, (counts.get(ref) ?? 0) + 1);
  return counts;
}

export function MarkSweepPlayground() {
  const [graphId, setGraphId] = useState<GraphId>('reassign');
  const [phase, setPhase] = useState<Phase>('start');
  const graph = GRAPHS[graphId];
  const marked = markReachable(graph.nodes);
  const incoming = countIncoming(graph.nodes);
  const freed = graph.nodes.filter((n) => !marked.has(n.id)).map((n) => n.label);
  const objects = graph.nodes.filter((n) => !n.root).length;
  const markedObjects = graph.nodes.filter((n) => !n.root && marked.has(n.id)).length;
  const labelOf = (id: string) => graph.nodes.find((x) => x.id === id)?.label ?? id;

  const status = (n: GraphNode): { state: string; text: string } => {
    if (n.root) return { state: 'root', text: 'Wurzel' };
    if (phase === 'start') return { state: 'idle', text: `${incoming.get(n.id)} Verweis${incoming.get(n.id) === 1 ? '' : 'e'}` };
    if (marked.has(n.id)) return { state: 'marked', text: phase === 'mark' ? 'markiert' : 'bleibt' };
    return phase === 'mark' ? { state: 'unmarked', text: 'nicht markiert' } : { state: 'freed', text: 'frei' };
  };

  let result: string;
  if (phase === 'start') result = 'Die GC kennt nur Pfeile, nicht deine Absicht.';
  else if (phase === 'mark') result = `Erreichbar: ${markedObjects} von ${objects} Objekten.`;
  else result = `${freed.length === 0 ? 'Nichts frei.' : `Frei: ${freed.join(', ')}.`} ${graph.lesson}`;

  const reset = () => {
    setGraphId('reassign');
    setPhase('start');
  };

  return (
    <div className="jsgc-mini">
      <Playground
        title="Mark-and-Sweep"
        task={null}
        onReset={reset}
        controls={
          <>
            <Select
              label="Graph"
              value={graphId}
              options={GRAPH_OPTIONS}
              onChange={(id) => {
                setGraphId(id);
                setPhase('start');
              }}
            />
            <Segmented label="Phase" value={phase} options={PHASE_OPTIONS} onChange={setPhase} />
          </>
        }
        previewLabel="Objektgraph"
        preview={
          <div className="jsgc-stage">
            <pre className="jsgc-code" aria-label="Code" tabIndex={0}>
              <code>{graph.code}</code>
            </pre>
            <ul className="jsgc-nodes" aria-label="Objekte und ihre Verweise">
              {graph.nodes.map((n) => {
                const s = status(n);
                return (
                  <li key={n.id} className="jsgc-node" data-state={s.state}>
                    <span className="jsgc-name">{n.label}</span>
                    {n.refs.length > 0 && <span className="jsgc-refs">→ {n.refs.map(labelOf).join(', ')}</span>}
                    <span className="jsgc-chip">{s.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        }
        result={
          <div role="status" className="jsgc-result">
            <p>{result}</p>
          </div>
        }
        note={<>Feste Graphen, live berechnet. Vereinfachtes Modell.</>}
      />
    </div>
  );
}
