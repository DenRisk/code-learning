'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ts-tsconfig.css';

/*
 * Zwei kleine Modelle für typescript/tsconfig. Hier läuft kein Compiler.
 * Jede Ausgabe und jede Dateiliste wurde vorab mit `tsc` 7.1.2 erzeugt (Dezember 2026);
 * die Fehler (TS5011) meldet tsc 6.0.3 genauso.
 * 1. Was schreibt tsc? target und sourceMap ändern die JavaScript-Ausgabe.
 * 2. Wo landen die Dateien? outDir, rootDir und declaration.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Was schreibt tsc?                                                                        */
/* ------------------------------------------------------------------------------------------ */

type Target = 'es2019' | 'es2020' | 'es2026';

const TARGETS = [
  { value: 'es2019' as const, label: 'es2019' },
  { value: 'es2020' as const, label: 'es2020' },
  { value: 'es2026' as const, label: 'es2026' },
];

/** Ausgabe von tsc 7.1.2 für src/discount.ts (rootDir src, outDir dist, module esnext) */
const MODERN = `export function discount(order) {
    return order.coupon?.amount ?? 0;
}`;
const DOWNLEVEL = `export function discount(order) {
    var _a;
    var _b;
    return (_b = (_a = order.coupon) === null || _a === void 0 ? void 0 : _a.amount) !== null && _b !== void 0 ? _b : 0;
}`;
const MAP_COMMENT = '//# sourceMappingURL=discount.js.map';

const TARGET_TEXT: Record<Target, string> = {
  es2019: 'es2019 kennt ?. und ?? noch nicht. tsc schreibt beides mit Hilfsvariablen um.',
  es2020: 'Ab es2020 gibt es ?. und ??. Nur die Typen fallen weg.',
  es2026: 'Wie es2020: Die Syntax bleibt, nur die Typen fallen weg. es2026 ist der Standard in 7.1.',
};

export function AusgabePlayground() {
  const [target, setTarget] = useState<Target>('es2026');
  const [sourceMap, setSourceMap] = useState(false);
  const js = (target === 'es2019' ? DOWNLEVEL : MODERN) + (sourceMap ? `\n${MAP_COMMENT}` : '');

  return (
    <div className="tscf-mini">
      <Playground
        title="Was schreibt tsc?"
        task={<p>Wähl ein target und schalte sourceMap ein.</p>}
        onReset={() => {
          setTarget('es2026');
          setSourceMap(false);
        }}
        controls={
          <div className="tscf-ctl">
            <Segmented label="target" value={target} options={TARGETS} onChange={setTarget} />
            <Toggle label="sourceMap" checked={sourceMap} onChange={setSourceMap} />
          </div>
        }
        previewLabel="Ausgabe"
        preview={
          <pre className="tscf-code" aria-label="Ausgabe dist/discount.js">
            <code>{js}</code>
          </pre>
        }
        result={
          <div role="status">
            <p>
              {TARGET_TEXT[target]}
              {sourceMap ? ' Dazu kommt dist/discount.js.map.' : ''}
            </p>
          </div>
        }
        note={<>Modell: Ausgabe von tsc 7.1.2, vorab erzeugt.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wo landen die Dateien?                                                                   */
/* ------------------------------------------------------------------------------------------ */

type OutDir = 'none' | 'dist';
type RootDir = 'none' | 'src' | 'dot';

const OUT_OPTIONS = [
  { value: 'none' as const, label: 'fehlt' },
  { value: 'dist' as const, label: '"dist"' },
];
const ROOT_OPTIONS = [
  { value: 'none' as const, label: 'fehlt' },
  { value: 'src' as const, label: '"src"' },
  { value: 'dot' as const, label: '"."' },
];

const SOURCES = ['index', 'cart/total'];

/** Dateien, die tsc 7.1.2 schreibt (ohne Endung), und ob TS5011 gemeldet wird */
function layout(outDir: OutDir, rootDir: RootDir): { prefix: string; error: boolean } {
  if (outDir === 'none') return { prefix: 'src/', error: false };
  if (rootDir === 'src') return { prefix: 'dist/', error: false };
  return { prefix: 'dist/src/', error: rootDir === 'none' };
}

function explain(outDir: OutDir, rootDir: RootDir, error: boolean): string {
  if (outDir === 'none') return 'Ohne outDir liegt jede .js-Datei neben ihrer .ts-Datei. rootDir spielt keine Rolle.';
  if (error)
    return 'Fehler TS5011: rootDir fehlt. Seit 6.0 gilt der Ordner der tsconfig, darum entsteht dist/src/. Die Dateien schreibt tsc trotzdem.';
  if (rootDir === 'src') return 'rootDir "src": Was in src liegt, landet direkt in dist.';
  return 'rootDir ".": Der Unterordner src bleibt erhalten, bewusst gewählt, also kein Fehler.';
}

export function DateienPlayground() {
  const [outDir, setOutDir] = useState<OutDir>('dist');
  const [rootDir, setRootDir] = useState<RootDir>('none');
  const [declaration, setDeclaration] = useState(false);
  const { prefix, error } = layout(outDir, rootDir);
  const files = SOURCES.flatMap((s) => (declaration ? [`${prefix}${s}.js`, `${prefix}${s}.d.ts`] : [`${prefix}${s}.js`]));

  return (
    <div className="tscf-mini">
      <Playground
        title="Wo landen die Dateien?"
        task={<p>Quellen: src/index.ts und src/cart/total.ts</p>}
        onReset={() => {
          setOutDir('dist');
          setRootDir('none');
          setDeclaration(false);
        }}
        controls={
          <div className="tscf-ctl">
            <Segmented label="outDir" value={outDir} options={OUT_OPTIONS} onChange={setOutDir} />
            <Segmented label="rootDir" value={rootDir} options={ROOT_OPTIONS} onChange={setRootDir} />
            <Toggle label="declaration" checked={declaration} onChange={setDeclaration} />
          </div>
        }
        previewLabel="Ausgabe"
        preview={
          <ul className="tscf-files" aria-label="Geschriebene Dateien">
            {files.map((f) => (
              <li key={f}>
                <code>{f}</code>
              </li>
            ))}
          </ul>
        }
        result={
          <div role="status">
            <p className="tscf-res" data-state={error ? 'bad' : 'ok'}>
              {explain(outDir, rootDir, error)}
            </p>
          </div>
        }
        note={<>Modell: Dateilisten von tsc 7.1.2, vorab erzeugt.</>}
      />
    </div>
  );
}
