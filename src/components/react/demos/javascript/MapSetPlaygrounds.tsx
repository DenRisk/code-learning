'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-map-set.css';

/*
 * Demo für javascript/map-set: „Map oder Object?“ und „Set oder Array?“.
 * Sicherheit: Hier wird keine Eingabe ausgeführt. Der Besucher wählt nur eine fest eingebaute
 * Operation. Beide Seiten laufen als echtes JavaScript im Browser (run), jedes Mal mit frischen
 * Daten; angezeigt wird das echte Ergebnis. Der Code-Text daneben entspricht genau dem, was run tut.
 */

type Mode = 'map' | 'set';

interface Side {
  label: string;
  code: string;
  run: () => unknown;
}

interface Op {
  label: string;
  left: Side;
  right: Side;
  why: string;
}

const ada = { id: 1 };
const bob = { id: 2 };

const MAP_OPS = {
  objKey: {
    label: 'Objekt als Schlüssel',
    left: {
      label: 'Map',
      code: "const m = new Map();\nm.set(ada, 'VIP').set(bob, 'new');\nm.size",
      run: () => {
        const m = new Map<object, string>();
        m.set(ada, 'VIP').set(bob, 'new');
        return m.size;
      },
    },
    right: {
      label: 'Object',
      code: "const o = {};\no[ada] = 'VIP'; o[bob] = 'new';\nObject.keys(o)",
      run: () => {
        const o: Record<string, string> = {};
        o[String(ada)] = 'VIP';
        o[String(bob)] = 'new';
        return Object.keys(o);
      },
    },
    why: "Object wandelt beide Objekt-Schlüssel in '[object Object]' um.",
  },
  numKey: {
    label: 'Zahl als Schlüssel',
    left: {
      label: 'Map',
      code: "const m = new Map();\nm.set(7, 'Keyboard');\n[...m.keys()]",
      run: () => {
        const m = new Map<number, string>();
        m.set(7, 'Keyboard');
        return [...m.keys()];
      },
    },
    right: {
      label: 'Object',
      code: "const o = {};\no[7] = 'Keyboard';\nObject.keys(o)",
      run: () => {
        const o: Record<number, string> = {};
        o[7] = 'Keyboard';
        return Object.keys(o);
      },
    },
    why: "Die Map behält die Zahl 7. Object speichert den String '7'.",
  },
  order: {
    label: 'Reihenfolge',
    left: {
      label: 'Map',
      code: "const m = new Map();\nm.set('L', 3).set('42', 1).set('38', 2);\n[...m.keys()]",
      run: () => {
        const m = new Map<string, number>();
        m.set('L', 3).set('42', 1).set('38', 2);
        return [...m.keys()];
      },
    },
    right: {
      label: 'Object',
      code: "const o = { L: 3, '42': 1, '38': 2 };\nObject.keys(o)",
      run: () => {
        const o = { L: 3, '42': 1, '38': 2 };
        return Object.keys(o);
      },
    },
    why: 'Map: Einfügereihenfolge. Object stellt Zahl-Schlüssel aufsteigend nach vorn.',
  },
  inherited: {
    label: 'Geerbte Schlüssel',
    left: {
      label: 'Map',
      code: "const m = new Map();\nm.has('constructor')",
      run: () => new Map().has('constructor'),
    },
    right: {
      label: 'Object',
      code: "const o = {};\n'constructor' in o",
      run: () => {
        const o = {};
        return 'constructor' in o;
      },
    },
    why: 'Ein leeres Object erbt constructor vom Prototyp. Eine leere Map ist leer.',
  },
  json: {
    label: 'Als JSON',
    left: {
      label: 'Map',
      code: "const m = new Map([['7', 2]]);\nJSON.stringify(m)",
      run: () => JSON.stringify(new Map([['7', 2]])),
    },
    right: {
      label: 'Object',
      code: "const o = { '7': 2 };\nJSON.stringify(o)",
      run: () => JSON.stringify({ '7': 2 }),
    },
    why: 'JSON kennt keine Map, es entsteht {}. Ein Object wird direkt zu JSON.',
  },
} satisfies Record<string, Op>;

const SET_OPS = {
  dupes: {
    label: 'Duplikate',
    left: {
      label: 'Set',
      code: "const s = new Set(['Keyboard']);\ns.add('Mouse').add('Mouse');\ns.size",
      run: () => {
        const s = new Set(['Keyboard']);
        s.add('Mouse').add('Mouse');
        return s.size;
      },
    },
    right: {
      label: 'Array',
      code: "const a = ['Keyboard'];\na.push('Mouse', 'Mouse');\na.length",
      run: () => {
        const a = ['Keyboard'];
        a.push('Mouse', 'Mouse');
        return a.length;
      },
    },
    why: 'Das Set ignoriert das zweite Mouse. Das Array speichert es zweimal.',
  },
  has: {
    label: 'Enthält?',
    left: {
      label: 'Set',
      code: "const s = new Set(['Keyboard', 'Mouse']);\ns.has('Mouse')",
      run: () => new Set(['Keyboard', 'Mouse']).has('Mouse'),
    },
    right: {
      label: 'Array',
      code: "const a = ['Keyboard', 'Mouse'];\na.includes('Mouse')",
      run: () => ['Keyboard', 'Mouse'].includes('Mouse'),
    },
    why: 'Gleiches Ergebnis. Laut MDN ist has im Schnitt schneller als includes.',
  },
  index: {
    label: 'Index',
    left: {
      label: 'Set',
      code: "const s = new Set(['Keyboard', 'Mouse']);\ns[0]",
      run: () => {
        const s = new Set(['Keyboard', 'Mouse']);
        return (s as unknown as Record<number, unknown>)[0];
      },
    },
    right: {
      label: 'Array',
      code: "const a = ['Keyboard', 'Mouse'];\na[0]",
      run: () => ['Keyboard', 'Mouse'][0],
    },
    why: 'Ein Set hat keine Positionen. Für einen Index brauchst du ein Array.',
  },
  objects: {
    label: 'Objekte',
    left: {
      label: 'Set',
      code: 'const s = new Set();\ns.add({ id: 7 }).add({ id: 7 });\ns.size',
      run: () => {
        const s = new Set<object>();
        s.add({ id: 7 }).add({ id: 7 });
        return s.size;
      },
    },
    right: {
      label: 'Array',
      code: 'const a = [];\na.push({ id: 7 }, { id: 7 });\na.length',
      run: () => {
        const a: object[] = [];
        a.push({ id: 7 }, { id: 7 });
        return a.length;
      },
    },
    why: 'Auch das Set vergleicht Objekte per Referenz: zwei Objekte, zwei Werte.',
  },
  map: {
    label: 'map()',
    left: {
      label: 'Set',
      code: "const s = new Set(['Keyboard', 'Mouse']);\ns.map((x) => x.length)",
      run: () => {
        const s = new Set(['Keyboard', 'Mouse']);
        return (s as unknown as { map: (f: (x: string) => number) => unknown }).map((x) => x.length);
      },
    },
    right: {
      label: 'Array',
      code: "const a = ['Keyboard', 'Mouse'];\na.map((x) => x.length)",
      run: () => ['Keyboard', 'Mouse'].map((x) => x.length),
    },
    why: 'Set hat keine Array-Methoden. Erst umwandeln: [...s].map(…).',
  },
} satisfies Record<string, Op>;

type MapOpId = keyof typeof MAP_OPS;
type SetOpId = keyof typeof SET_OPS;

const MODE_OPTIONS = [
  { value: 'map', label: 'Map/Object' },
  { value: 'set', label: 'Set/Array' },
] as const satisfies readonly { value: Mode; label: string }[];

const MAP_OPTIONS = (Object.keys(MAP_OPS) as MapOpId[]).map((id) => ({ value: id, label: MAP_OPS[id].label }));
const SET_OPTIONS = (Object.keys(SET_OPS) as SetOpId[]).map((id) => ({ value: id, label: SET_OPS[id].label }));

/** Wert so zeigen, wie ihn die Konsole zeigt */
function show(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (Array.isArray(v)) return v.length === 0 ? '[]' : `[ ${v.map(show).join(', ')} ]`;
  return String(v);
}

function runSide(side: Side): { text: string; error: boolean } {
  try {
    return { text: show(side.run()), error: false };
  } catch (e) {
    return { text: e instanceof Error ? e.name : 'Fehler', error: true };
  }
}

function SideCard({ side }: { side: Side }) {
  const r = runSide(side);
  return (
    <div className="jsmset-card">
      <p className="jsmset-card-head">
        <span>{side.label}</span>
        <span className="jsmset-out" data-error={r.error ? 'true' : undefined}>
          <span aria-hidden="true">→ </span>
          <span className="sr-only">Ergebnis: </span>
          <code>{r.text}</code>
        </span>
      </p>
      <pre className="jsmset-code" tabIndex={0} aria-label={`Code ${side.label}`}>
        <code>{side.code}</code>
      </pre>
    </div>
  );
}

export function MapOderObjectPlayground() {
  const [mode, setMode] = useState<Mode>('map');
  const [mapOp, setMapOp] = useState<MapOpId>('objKey');
  const [setOp, setSetOp] = useState<SetOpId>('dupes');
  const op: Op = mode === 'map' ? MAP_OPS[mapOp] : SET_OPS[setOp];
  return (
    <div className="jsmset-mini">
      <Playground
        title="Welche Struktur passt?"
        onReset={() => {
          setMode('map');
          setMapOp('objKey');
          setSetOp('dupes');
        }}
        controls={
          <>
            <Segmented label="Vergleich" value={mode} options={MODE_OPTIONS} onChange={setMode} />
            {mode === 'map' ? (
              <Select label="Operation" value={mapOp} options={MAP_OPTIONS} onChange={setMapOp} />
            ) : (
              <Select label="Operation" value={setOp} options={SET_OPTIONS} onChange={setSetOp} />
            )}
          </>
        }
        previewLabel="Code und Ergebnis, live im Browser berechnet"
        preview={
          <div className="jsmset-pair">
            {mode === 'map' && mapOp === 'objKey' && (
              <p className="jsmset-given">
                <code>{'const ada = { id: 1 }, bob = { id: 2 };'}</code>
              </p>
            )}
            <SideCard side={op.left} />
            <SideCard side={op.right} />
          </div>
        }
        result={
          <p role="status" className="jsmset-why">
            {op.left.label}: <code>{runSide(op.left).text}</code>, {op.right.label}: <code>{runSide(op.right).text}</code>. {op.why}
          </p>
        }
      />
    </div>
  );
}
