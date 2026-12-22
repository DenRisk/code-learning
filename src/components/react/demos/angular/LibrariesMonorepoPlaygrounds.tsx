'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-libraries-monorepo.css';

/*
 * Zwei kleine Modelle für angular/libraries-monorepo (Workspace "shop").
 * Hier läuft weder Angular noch Nx. Nachgebaut ist nur das dokumentierte Grundprinzip
 * (nx.dev, geprüft Dezember 2026):
 * - Affected: Eine Änderung erreicht das geänderte Projekt und alle, die es (auch indirekt)
 *   importieren. Vereinfacht auf Projekte, Nx wählt seit Version 24 einzelne Aufgaben.
 * - @nx/enforce-module-boundaries: depConstraints mit sourceTag und onlyDependOnLibsWithTags.
 */

type Projekt = 'storefront' | 'admin' | 'ui-kit' | 'orders' | 'format';

/* Kanten: Importeur → importiertes Projekt */
const IMPORTS: [Projekt, Projekt][] = [
  ['storefront', 'ui-kit'],
  ['admin', 'ui-kit'],
  ['admin', 'orders'],
  ['ui-kit', 'format'],
  ['orders', 'format'],
];

const ALLE: Projekt[] = ['storefront', 'admin', 'ui-kit', 'orders', 'format'];

/* Alle Projekte, die das geänderte Projekt direkt oder indirekt importieren */
function betroffen(changed: Projekt): Set<Projekt> {
  const hit = new Set<Projekt>([changed]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [from, to] of IMPORTS) {
      if (hit.has(to) && !hit.has(from)) {
        hit.add(from);
        grew = true;
      }
    }
  }
  return hit;
}

/* Lage der Knoten im kleinen Graphen (viewBox 320 × 168) */
const POS: Record<Projekt, { x: number; y: number }> = {
  storefront: { x: 10, y: 8 },
  admin: { x: 180, y: 8 },
  'ui-kit': { x: 10, y: 68 },
  orders: { x: 180, y: 68 },
  format: { x: 95, y: 128 },
};
const W = 130;
const H = 32;

/* ------------------------------------------------------------------------------------------ */
/* 1. Affected                                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Lib = 'ui-kit' | 'orders' | 'format';

export function AffectedPlayground() {
  const [changed, setChanged] = useState<Lib>('ui-kit');
  const hit = betroffen(changed);
  const list = ALLE.filter((p) => hit.has(p));
  const label = `Projektgraph. Geändert: ${changed}. Betroffen: ${list.join(', ')}.`;

  return (
    <div className="ngmr-mini">
      <Playground
        title="Wen erreicht die Änderung?"
        task={<p>Wähl die Library, die sich in deinem Branch ändert.</p>}
        onReset={() => setChanged('ui-kit')}
        controls={
          <div className="ngmr-ctl">
            <Segmented
              label="Geändert"
              value={changed}
              options={[
                { value: 'ui-kit', label: 'ui-kit' },
                { value: 'orders', label: 'orders' },
                { value: 'format', label: 'format' },
              ]}
              onChange={(v) => setChanged(v)}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngmr-stack">
            <code className="ngmr-cmd">nx affected -t build test</code>
            <svg className="ngmr-graph" viewBox="0 0 320 168" role="img" aria-label={label}>
              <defs>
                <marker id="ngmr-pg-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" className="ngmr-arrhead" />
                </marker>
              </defs>
              {IMPORTS.map(([from, to]) => {
                const a = POS[from];
                const b = POS[to];
                const on = hit.has(from) && hit.has(to);
                return (
                  <line
                    key={`${from}-${to}`}
                    x1={a.x + W / 2}
                    y1={a.y + H}
                    x2={b.x + W / 2}
                    y2={b.y - 2}
                    className={on ? 'ngmr-edge is-on' : 'ngmr-edge'}
                    markerEnd="url(#ngmr-pg-arr)"
                  />
                );
              })}
              {ALLE.map((p) => {
                const { x, y } = POS[p];
                const state = p === changed ? 'changed' : hit.has(p) ? 'hit' : 'idle';
                return (
                  <g key={p} className={`ngmr-node is-${state}`}>
                    <rect x={x} y={y} width={W} height={H} rx="7" />
                    <text x={x + W / 2} y={y + 20} textAnchor="middle">
                      {p}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="ngmr-legend">
              <span className="ngmr-key is-changed" aria-hidden="true" /> geändert
              <span className="ngmr-key is-hit" aria-hidden="true" /> betroffen
              <span className="ngmr-key is-idle" aria-hidden="true" /> übersprungen
            </p>
          </div>
        }
        result={
          <p role="status" className="ngmr-result">
            {`Betroffen: ${list.length} von 5 Projekten (${list.join(', ')}). Ohne affected: alle 5.`}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Nx. Pfeil = importiert.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Grenzen mit Tags                                                                         */
/* ------------------------------------------------------------------------------------------ */

type Fall = 'ui-util' | 'ui-data' | 'util-ui' | 'app-data';

interface Import {
  file: string;
  code: string;
  from: string;
  to: string;
  rule: string;
  ok: boolean;
  msg: string;
}

const FAELLE: Record<Fall, Import> = {
  'ui-util': {
    file: 'ui-kit/src/lib/price-tag.ts',
    code: "import { formatPrice } from 'format';",
    from: 'type:ui',
    to: 'type:util',
    rule: "type:ui → ['type:ui', 'type:util']",
    ok: true,
    msg: 'Erlaubt: type:util steht in der Liste von type:ui.',
  },
  'ui-data': {
    file: 'ui-kit/src/lib/price-tag.ts',
    code: "import { OrdersApi } from 'orders';",
    from: 'type:ui',
    to: 'type:data-access',
    rule: "type:ui → ['type:ui', 'type:util']",
    ok: false,
    msg: 'Lint-Fehler: type:data-access fehlt in der Liste von type:ui. Die Anzeige bleibt frei von HTTP.',
  },
  'util-ui': {
    file: 'format/src/lib/price.ts',
    code: "import { PriceTag } from 'ui-kit';",
    from: 'type:util',
    to: 'type:ui',
    rule: "type:util → ['type:util']",
    ok: false,
    msg: 'Lint-Fehler: type:util darf nur type:util importieren. Die unterste Schicht kennt keine UI.',
  },
  'app-data': {
    file: 'admin/src/app/orders/page.ts',
    code: "import { OrdersApi } from 'orders';",
    from: 'type:app',
    to: 'type:data-access',
    rule: "type:app → ['*']",
    ok: true,
    msg: 'Erlaubt: Für type:app gilt *, also jedes Tag.',
  },
};

export function GrenzenPlayground() {
  const [fall, setFall] = useState<Fall>('ui-util');
  const f = FAELLE[fall];

  return (
    <div className="ngmr-mini">
      <Playground
        title="Darf dieser Import sein?"
        task={<p>Wähl einen Import und sieh, welche Regel greift.</p>}
        onReset={() => setFall('ui-util')}
        controls={
          <div className="ngmr-ctl">
            <Select
              label="Import"
              value={fall}
              options={[
                { value: 'ui-util', label: 'ui → util' },
                { value: 'ui-data', label: 'ui → data' },
                { value: 'util-ui', label: 'util → ui' },
                { value: 'app-data', label: 'app → data' },
              ]}
              onChange={(v) => setFall(v)}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngmr-stack">
            <pre className="ngmr-code">
              <code>{`// ${f.file}\n${f.code}`}</code>
            </pre>
            <div className="ngmr-card" data-bad={f.ok ? undefined : true}>
              <p className="ngmr-head">
                <span className="ngmr-tag">{f.from}</span>
                <span aria-hidden="true">→</span>
                <span className="ngmr-tag">{f.to}</span>
                <strong className="ngmr-verdict">{f.ok ? 'erlaubt' : 'Fehler'}</strong>
              </p>
              <p className="ngmr-rule">
                Regel: <code>{f.rule}</code>
              </p>
            </div>
          </div>
        }
        result={
          <p role="status" className="ngmr-result">
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes ESLint.</>}
      />
    </div>
  );
}
