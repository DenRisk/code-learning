'use client';

import { useMemo, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-debugging.css';

/*
 * Demo für javascript/debugging: Welches Werkzeug passt zu welchem Symptom?
 * Fünf vorgegebene Symptome. Zu jedem ein kleiner Beleg-Code, dessen Ergebnis hier mit echtem
 * JavaScript berechnet wird (EventTarget, Response, Map – nichts geht ins Netz, nichts wird
 * gespeichert). Werkzeugnamen und Bezeichnungen wie in den Chrome-DevTools-Dokumenten
 * (developer.chrome.com/docs/devtools). Besucher geben nichts ein.
 */

type SymptomId = 'total' | 'never' | 'http' | 'changed' | 'memory';

interface Symptom {
  value: SymptomId;
  label: string;
  code: string;
  /** Berechnet das Ergebnis des Beleg-Codes mit echtem JavaScript */
  evidence: () => string;
  tool: string;
  where: string;
  why: string;
}

const SYMPTOMS: Symptom[] = [
  {
    value: 'total',
    label: 'Summe falsch',
    code: "let total = 0;\ntotal += '4999'; // aus einem Formularfeld\ntypeof total;",
    evidence: () => {
      // total += '4999' mit total = 0: Zahl plus String
      const add = (a: number, b: string) => a + b;
      const total = add(0, '4999');
      return `total: '${total}', typeof: '${typeof total}'`;
    },
    tool: 'Breakpoint + Watch',
    where: 'Sources, Bereich Watch: typeof total',
    why: 'Du siehst Wert und Typ genau in dem Moment, in dem gerechnet wird. Hier ist total ein String.',
  },
  {
    value: 'never',
    label: 'Funktion läuft nie',
    code: "button.addEventListener('clik', addToCart);\n// Klick auf den Button …",
    evidence: () => {
      const button = new EventTarget();
      let calls = 0;
      button.addEventListener('clik', () => calls++);
      button.dispatchEvent(new Event('click'));
      return `Aufrufe von addToCart: ${calls}`;
    },
    tool: 'Logpoint oder Breakpoint',
    where: 'Sources: Logpoint in addToCart, oder Event Listener Breakpoints',
    why: 'Erscheint der Logpoint beim Klick nie, kommt der Aufruf nicht an. Hier: Tippfehler im Event-Namen.',
  },
  {
    value: 'http',
    label: 'Request: 404',
    code: "const res = await fetch('/api/products/99');\nres.status; res.ok;",
    evidence: () => {
      // Echte Response, aber ohne Netzwerk erzeugt
      const res = new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
      return `status: ${res.status}, ok: ${res.ok}`;
    },
    tool: 'Network-Panel',
    where: 'Network: Spalte Status, Tabs Response und Timing',
    why: 'Zeigt, was wirklich gesendet und geantwortet wurde. 404 ist eine Antwort, fetch lehnt nicht ab.',
  },
  {
    value: 'changed',
    label: 'Wert ändert sich',
    code: "const draft = order;\ndraft.status = 'cancelled';\norder.status;",
    evidence: () => {
      const order = { id: 101, status: 'open' };
      const draft = order;
      draft.status = 'cancelled';
      return `order.status: '${order.status}'`;
    },
    tool: 'Conditional Breakpoint',
    where: "Sources: Add conditional breakpoint, Bedingung order.status !== 'open'",
    why: 'Hält nur im falschen Fall. Zeile und Call Stack zeigen den Weg dorthin: hier über draft, dasselbe Objekt.',
  },
  {
    value: 'memory',
    label: 'Speicher wächst',
    code: 'const cache = new Map();\n// bei jedem Seitenwechsel:\ncache.set(id, bigData);',
    evidence: () => {
      const cache = new Map<number, number[]>();
      for (const id of [1, 2, 3]) cache.set(id, [id]);
      return `nach 3 Seitenwechseln: cache.size ${cache.size}`;
    },
    tool: 'Heap Snapshots vergleichen',
    where: 'Memory: Heap snapshot, zwei Snapshots, Ansicht Comparison',
    why: 'Comparison zeigt, was zwischen den Snapshots dazukam. Retainers zeigt, wer es festhält: die Map.',
  },
];

export function WerkzeugWahl() {
  const [id, setId] = useState<SymptomId>('total');
  const s = SYMPTOMS.find((x) => x.value === id) ?? SYMPTOMS[0];
  const evidence = useMemo(() => s.evidence(), [s]);

  return (
    <div className="jsdbg-mini">
      <Playground
        title="Welches Werkzeug?"
        task={null}
        onReset={() => setId('total')}
        controls={<Select label="Symptom" value={id} options={SYMPTOMS} onChange={setId} />}
        previewLabel="Beleg"
        preview={
          <div className="jsdbg-stage">
            <pre className="jsdbg-pre" tabIndex={0} aria-label="Code mit dem Fehler">
              <code>{s.code}</code>
            </pre>
            <p className="jsdbg-evidence">
              <span className="jsdbg-label">Ergebnis</span> <code>{evidence}</code>
            </p>
          </div>
        }
        result={
          <div role="status" className="jsdbg-result">
            <p>
              <strong>{s.tool}</strong>
            </p>
            <p className="jsdbg-where">{s.where}</p>
            <p>{s.why}</p>
          </div>
        }
      />
    </div>
  );
}
