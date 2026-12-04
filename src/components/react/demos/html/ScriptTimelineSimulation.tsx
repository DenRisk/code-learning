'use client';

import { useMemo, useState } from 'react';
import { Slider, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/script-laden.css';

// SIMULATION (kein Netzwerk, keine echten Zeiten): Ein vereinfachtes Modell nach der HTML-Spezifikation
// („prepare the script element“, „the end“, „speculative HTML parsing“). Ein statischer Host kann keine
// langsamen Antworten erzeugen, darum rechnet diese Komponente die Zeitleiste selbst aus.

type SimMode = 'classic' | 'defer' | 'async' | 'module' | 'moduleasync' | 'dynamic' | 'dynamicordered';
type Pos = 'head' | 'body';
const IDS = ['A', 'B', 'C'] as const;

const MODE_OPTIONS: { value: SimMode; label: string }[] = [
  { value: 'classic', label: 'klassisch, ohne Attribut' },
  { value: 'defer', label: 'defer' },
  { value: 'async', label: 'async' },
  { value: 'module', label: 'type="module"' },
  { value: 'moduleasync', label: 'type="module" async' },
  { value: 'dynamic', label: 'per JS eingefügt' },
  { value: 'dynamicordered', label: 'per JS eingefügt, async = false' },
];

interface SimScript {
  mode: SimMode;
  pos: Pos;
  dl: number;
}
interface SimCfg {
  scripts: SimScript[];
  parse: number;
  exec: number;
  scanner: boolean;
  css: boolean;
  cssDl: number;
  depth: number;
}

const DEFAULT: SimCfg = {
  scripts: [
    { mode: 'classic', pos: 'head', dl: 600 },
    { mode: 'classic', pos: 'body', dl: 500 },
    { mode: 'async', pos: 'body', dl: 200 },
  ],
  parse: 800,
  exec: 120,
  scanner: true,
  css: true,
  cssDl: 900,
  depth: 1,
};

interface ScriptOut {
  id: string;
  mode: SimMode;
  fetchStart: number | null;
  fetchEnd: number | null;
  execStart: number | null;
  execEnd: number | null;
  /** Zeit, die das fertig geladene Skript auf das Stylesheet gewartet hat */
  cssWait: number;
  speculative: boolean;
}
interface Seg {
  from: number;
  to: number;
  what: string;
}
interface SimOut {
  scripts: ScriptOut[];
  main: Seg[];
  parseEnd: number;
  dcl: number;
  load: number;
  blocked: number;
  cssEnd: number | null;
}

const isModule = (m: SimMode) => m === 'module' || m === 'moduleasync';

/** Das Modell. 1 Schritt = 1 ms. */
function simulate(cfg: SimCfg): SimOut {
  const P = cfg.parse;
  const E = cfg.exec;
  const posOf = (p: Pos) => (p === 'head' ? Math.round(P * 0.05) : Math.round(P * 0.55));
  const els = IDS.map((id, i) => ({ id, i, ...cfg.scripts[i], at: posOf(cfg.scripts[i].pos) })).sort(
    (a, b) => a.at - b.at || a.i - b.i,
  );
  const out: ScriptOut[] = IDS.map((id, i) => ({
    id,
    mode: cfg.scripts[i].mode,
    fetchStart: null,
    fetchEnd: null,
    execStart: null,
    execEnd: null,
    cssWait: 0,
    speculative: false,
  }));
  const dlOf = (i: number) => (isModule(cfg.scripts[i].mode) ? cfg.scripts[i].dl * (1 + cfg.depth) : cfg.scripts[i].dl);
  const startFetch = (i: number, t: number, spec = false) => {
    if (out[i].fetchStart !== null) return;
    out[i].fetchStart = t;
    out[i].fetchEnd = t + dlOf(i);
    out[i].speculative = spec;
  };
  const fetched = (i: number, t: number) => out[i].fetchEnd !== null && (out[i].fetchEnd as number) <= t;
  const cssEnd = cfg.css ? cfg.cssDl : null;
  const cssDone = (t: number) => cssEnd === null || t >= cssEnd;

  let progress = 0;
  let next = 0; // nächstes Element im Markup
  let blockedOn: number | null = null;
  /** Inline-Lader eines dynamischen Skripts wartet auf das Stylesheet (Inline-Skripte sind auch betroffen) */
  let loaderWait: number | null = null;
  let parseEnd = -1;
  let dcl = -1;
  let load = -1;
  let blocked = 0;
  const deferred: number[] = [];
  const asap: number[] = [];
  const ordered: number[] = [];
  const main: Seg[] = [];
  const push = (from: number, to: number, what: string) => {
    const last = main[main.length - 1];
    if (last && last.what === what && last.to === from) last.to = to;
    else main.push({ from, to, what });
  };
  const run = (i: number, t: number) => {
    out[i].execStart = t;
    out[i].execEnd = t + E;
    push(t, t + E, `Skript ${IDS[i]}`);
    return t + E;
  };

  let t = 0;
  const LIMIT = 30000;
  while (t < LIMIT) {
    // 1. async und dynamische Skripte: laufen, sobald sie geladen sind (auch mitten im Parsen)
    const readyAsap = asap
      .filter((i) => fetched(i, t))
      .sort((a, b) => (out[a].fetchEnd as number) - (out[b].fetchEnd as number));
    if (readyAsap.length > 0) {
      const i = readyAsap[0];
      asap.splice(asap.indexOf(i), 1);
      t = run(i, t);
      continue;
    }
    if (ordered.length > 0 && fetched(ordered[0], t)) {
      t = run(ordered.shift() as number, t);
      continue;
    }
    // 2. Parser wartet auf ein parser-blockierendes Skript
    if (blockedOn !== null) {
      if (fetched(blockedOn, t) && cssDone(t)) {
        const i = blockedOn;
        blockedOn = null;
        t = run(i, t);
        continue;
      }
      if (fetched(blockedOn, t)) out[blockedOn].cssWait += 1;
      blocked += 1;
      t += 1;
      continue;
    }
    if (loaderWait !== null) {
      if (cssDone(t)) {
        const i = loaderWait;
        loaderWait = null;
        startFetch(i, t);
        if (cfg.scripts[i].mode === 'dynamic') asap.push(i);
        else ordered.push(i);
        continue;
      }
      out[loaderWait].cssWait += 1;
      blocked += 1;
      t += 1;
      continue;
    }
    // 3. Parser läuft
    if (parseEnd < 0) {
      while (next < els.length && els[next].at <= progress) {
        const el = els[next];
        next += 1;
        const i = el.i;
        const inlineBlocked = (el.mode === 'dynamic' || el.mode === 'dynamicordered') && !cssDone(t);
        if (el.mode === 'classic' || inlineBlocked) {
          if (el.mode === 'classic') {
            startFetch(i, t);
            blockedOn = i;
          } else {
            loaderWait = i;
          }
          // Preload Scanner: liest weiter und lädt spätere Skripte aus dem Markup schon jetzt
          if (cfg.scanner) {
            for (let k = next; k < els.length; k += 1) {
              const m = els[k].mode;
              if (m !== 'dynamic' && m !== 'dynamicordered') startFetch(els[k].i, t, true);
            }
          }
          break;
        }
        if (el.mode === 'defer' || el.mode === 'module') {
          startFetch(i, t);
          deferred.push(i);
        } else if (el.mode === 'async' || el.mode === 'moduleasync') {
          startFetch(i, t);
          asap.push(i);
        } else {
          // Inline-Lader fügt das Skript ein (Modell: kostet keine Zeit)
          startFetch(i, t);
          if (el.mode === 'dynamic') asap.push(i);
          else ordered.push(i);
        }
      }
      if (blockedOn !== null || loaderWait !== null) continue;
      push(t, t + 1, 'Parsen');
      progress += 1;
      t += 1;
      if (progress >= P) parseEnd = t;
      continue;
    }
    // 4. Nach dem Parsen: defer und Module in Reihenfolge, jeweils erst ohne blockierendes Stylesheet
    if (deferred.length > 0) {
      const i = deferred[0];
      if (fetched(i, t) && cssDone(t)) {
        deferred.shift();
        t = run(i, t);
        continue;
      }
      if (fetched(i, t)) out[i].cssWait += 1;
      t += 1;
      continue;
    }
    if (dcl < 0) dcl = t;
    // 5. load: wenn alle Skripte und das Stylesheet fertig sind
    if (asap.length === 0 && ordered.length === 0 && cssDone(t)) {
      load = t;
      break;
    }
    t += 1;
  }
  if (load < 0) load = t;
  if (dcl < 0) dcl = t;
  return { scripts: out, main, parseEnd, dcl, load, blocked, cssEnd };
}

const MODE_SHORT: Record<SimMode, string> = {
  classic: 'klassisch',
  defer: 'defer',
  async: 'async',
  module: 'Modul',
  moduleasync: 'Modul async',
  dynamic: 'per JS',
  dynamicordered: 'per JS, async=false',
};

// Farben auf heller Fläche (wie .box-figure), damit sie in beiden Farbschemata funktionieren
const COL = {
  parse: '#4f8fcf',
  exec: '#7a2a63',
  dl: '#e9b8d3',
  dlSpec: '#f3d7a6',
  css: '#b9a0d6',
  text: '#1e1226',
  soft: '#5b4a63',
  grid: '#e4dbe8',
  dcl: '#c21366',
  load: '#2f6f4f',
};

/** Playground: Zeitleiste von Laden und Ausführen (Simulation) */
export default function ScriptTimelineSimulation() {
  const [cfg, setCfg] = useState<SimCfg>(DEFAULT);
  const sim = useMemo(() => simulate(cfg), [cfg]);
  const setScript = (i: number, patch: Partial<SimScript>) =>
    setCfg((c) => ({ ...c, scripts: c.scripts.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));

  const W = 560;
  const LEFT = 100;
  const RIGHT = 16;
  const ROW = 30;
  const rows = [
    'Hauptthread',
    ...(cfg.css ? ['CSS'] : []),
    ...IDS.map((id, i) => `${id}: ${MODE_SHORT[cfg.scripts[i].mode]}`),
  ];
  const TOP = 26;
  const H = TOP + rows.length * ROW + 34;
  const maxT = Math.max(sim.load, 100);
  const step = maxT > 4000 ? 1000 : maxT > 2000 ? 500 : maxT > 800 ? 200 : 100;
  const x = (ms: number) => LEFT + (ms / maxT) * (W - LEFT - RIGHT);
  const rowY = (r: number) => TOP + r * ROW;
  const ticks: number[] = [];
  for (let v = 0; v <= maxT; v += step) ticks.push(v);
  const scriptRow = (i: number) => 1 + (cfg.css ? 1 : 0) + i;

  const fmt = (v: number | null) => (v === null ? '–' : `${v}`);
  const summary = `Simulierte Zeitleiste: Parser fertig nach ${sim.parseEnd} ms, DOMContentLoaded bei ${sim.dcl} ms, load bei ${sim.load} ms. Der Parser war ${sim.blocked} ms blockiert. ${sim.scripts
    .map(
      (s) =>
        `Skript ${s.id} (${MODE_SHORT[s.mode]}): lädt ${fmt(s.fetchStart)} bis ${fmt(s.fetchEnd)} ms, läuft ${fmt(s.execStart)} bis ${fmt(s.execEnd)} ms.`,
    )
    .join(' ')}`;

  const chart = (
    <figure className="pg-diagram sl-sim">
      <div
        className="sl-sim-scroll"
        tabIndex={0}
        role="region"
        aria-label="Zeitleiste, bei schmalem Bildschirm seitlich scrollbar"
      >
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="sl-sim-title">
          <title id="sl-sim-title">{summary}</title>
          <g fontFamily="system-ui, sans-serif" fontSize="12.5" fill={COL.text}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={x(v)} x2={x(v)} y1={TOP - 4} y2={TOP + rows.length * ROW} stroke={COL.grid} />
                <text x={x(v)} y={TOP + rows.length * ROW + 14} textAnchor="middle" fill={COL.soft} fontSize="11">
                  {v}
                </text>
              </g>
            ))}
            <text x={W - RIGHT} y={TOP + rows.length * ROW + 28} textAnchor="end" fill={COL.soft} fontSize="11">
              ms (simuliert)
            </text>
            {rows.map((r, k) => (
              <text key={r} x={8} y={rowY(k) + ROW / 2 + 4} fontWeight={k === 0 ? 700 : 600}>
                {r}
              </text>
            ))}
            {/* Hauptthread: Parsen und Ausführen */}
            {sim.main.map((s, k) => (
              <rect
                key={k}
                x={x(s.from)}
                y={rowY(0) + 6}
                width={Math.max(x(s.to) - x(s.from), 1)}
                height={ROW - 12}
                fill={s.what === 'Parsen' ? COL.parse : COL.exec}
              />
            ))}
            {sim.main
              .filter((s) => s.what !== 'Parsen' && x(s.to) - x(s.from) > 14)
              .map((s, k) => (
                <text
                  key={`l${k}`}
                  x={(x(s.from) + x(s.to)) / 2}
                  y={rowY(0) + ROW / 2 + 4}
                  textAnchor="middle"
                  fill="#fff"
                  fontSize="11"
                  fontWeight={700}
                >
                  {s.what.replace('Skript ', '')}
                </text>
              ))}
            {cfg.css && sim.cssEnd !== null && (
              <rect
                x={x(0)}
                y={rowY(1) + 9}
                width={Math.max(x(sim.cssEnd) - x(0), 1)}
                height={ROW - 18}
                fill={COL.css}
              />
            )}
            {sim.scripts.map((s, i) => (
              <g key={s.id}>
                {s.fetchStart !== null && s.fetchEnd !== null && (
                  <rect
                    x={x(s.fetchStart)}
                    y={rowY(scriptRow(i)) + 9}
                    width={Math.max(x(s.fetchEnd) - x(s.fetchStart), 1)}
                    height={ROW - 18}
                    fill={s.speculative ? COL.dlSpec : COL.dl}
                  />
                )}
                {s.execStart !== null && s.execEnd !== null && (
                  <rect
                    x={x(s.execStart)}
                    y={rowY(scriptRow(i)) + 5}
                    width={Math.max(x(s.execEnd) - x(s.execStart), 1)}
                    height={ROW - 10}
                    fill={COL.exec}
                  />
                )}
              </g>
            ))}
            {/* Marker */}
            <line
              x1={x(sim.parseEnd)}
              x2={x(sim.parseEnd)}
              y1={TOP - 4}
              y2={TOP + rows.length * ROW}
              stroke={COL.parse}
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <line
              x1={x(sim.dcl)}
              x2={x(sim.dcl)}
              y1={TOP - 4}
              y2={TOP + rows.length * ROW}
              stroke={COL.dcl}
              strokeWidth="2"
            />
            <line
              x1={x(sim.load)}
              x2={x(sim.load)}
              y1={TOP - 4}
              y2={TOP + rows.length * ROW}
              stroke={COL.load}
              strokeWidth="2"
            />
            {x(sim.load) - x(sim.dcl) < 44 ? (
              <text x={W - RIGHT} y={12} textAnchor="end" fill={COL.dcl} fontWeight={700} fontSize="11">
                DCL, load
              </text>
            ) : (
              <>
                <text x={x(sim.dcl)} y={12} textAnchor="middle" fill={COL.dcl} fontWeight={700} fontSize="11">
                  DCL
                </text>
                <text x={W - RIGHT} y={12} textAnchor="end" fill={COL.load} fontWeight={700} fontSize="11">
                  load
                </text>
              </>
            )}
          </g>
        </svg>
      </div>
      <figcaption>
        <span className="sl-legend">
          <span className="sl-sw" style={{ background: COL.parse }} /> Parsen
        </span>
        <span className="sl-legend">
          <span className="sl-sw" style={{ background: COL.exec }} /> Ausführen
        </span>
        <span className="sl-legend">
          <span className="sl-sw" style={{ background: COL.dl }} /> Download
        </span>
        <span className="sl-legend">
          <span className="sl-sw" style={{ background: COL.dlSpec }} /> Download durch Preload Scanner
        </span>
        {cfg.css && (
          <span className="sl-legend">
            <span className="sl-sw" style={{ background: COL.css }} /> Stylesheet
          </span>
        )}
        <span className="sl-legend">
          <span className="sl-sw sl-sw-line" style={{ borderColor: COL.parse }} /> Parser fertig
        </span>
        <span className="sl-legend">
          <span className="sl-sw sl-sw-line" style={{ borderColor: COL.dcl }} /> DOMContentLoaded (DCL)
        </span>
        <span className="sl-legend">
          <span className="sl-sw sl-sw-line" style={{ borderColor: COL.load }} /> load
        </span>
      </figcaption>
    </figure>
  );

  const table = (
    <>
      <dl className="pg-computed sl-sim-facts">
        <div>
          <dt>Parser fertig (interactive)</dt>
          <dd className="pg-num">{sim.parseEnd} ms</dd>
        </div>
        <div>
          <dt>DOMContentLoaded</dt>
          <dd className="pg-num">{sim.dcl} ms</dd>
        </div>
        <div>
          <dt>load</dt>
          <dd className="pg-num">{sim.load} ms</dd>
        </div>
        <div>
          <dt>Parser blockiert</dt>
          <dd className="pg-num">{sim.blocked} ms</dd>
        </div>
      </dl>
      <div className="sl-scroll" tabIndex={0} role="region" aria-label="Simulierte Zeiten je Skript">
        <table className="sl-table">
          <thead>
            <tr>
              <th scope="col">Skript</th>
              <th scope="col">Download (ms)</th>
              <th scope="col">Ausführung (ms)</th>
              <th scope="col">Hinweis</th>
            </tr>
          </thead>
          <tbody>
            {sim.scripts.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.id}: {MODE_SHORT[s.mode]}
                </td>
                <td className="sl-num">
                  {fmt(s.fetchStart)}–{fmt(s.fetchEnd)}
                </td>
                <td className="sl-num">
                  {fmt(s.execStart)}–{fmt(s.execEnd)}
                </td>
                <td>
                  {[
                    s.speculative ? 'früh entdeckt (Preload Scanner)' : '',
                    s.cssWait > 0
                      ? `${s.mode === 'dynamic' || s.mode === 'dynamicordered' ? 'Inline-Lader wartete' : 'wartete'} ${s.cssWait} ms auf das Stylesheet`
                      : '',
                    s.mode === 'classic' && s.fetchStart !== null && s.execStart !== null
                      ? `Parser stand ${s.execEnd! - s.fetchStart} ms`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(', ') || '–'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

  return (
    <Playground
      title="Zeitleiste: Laden und Ausführen (Simulation)"
      previewLabel="Simulierte Zeitleiste, keine Messung"
      task={
        <p>
          Ein statischer Server kann Dateien nicht künstlich verzögern. Darum rechnet dieses Modell die Zeitleiste aus.
          Stell Downloadzeiten, Art und Position von drei Skripten ein. Achte darauf, wann der Hauptthread parst, wann
          er ausführt und wann er nur wartet.
        </p>
      }
      controls={
        <>
          <fieldset className="pg-field sl-rows">
            <legend className="pg-field-head">Skripte: Art und Position</legend>
            {IDS.map((id, i) => (
              <div key={id} className="sl-row">
                <span className="sl-chip" aria-hidden="true">
                  {id}
                </span>
                <select
                  className="pg-select"
                  aria-label={`Art von Skript ${id}`}
                  value={cfg.scripts[i].mode}
                  onChange={(e) => setScript(i, { mode: e.target.value as SimMode })}
                >
                  {MODE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <select
                  className="pg-select"
                  aria-label={`Position von Skript ${id}`}
                  value={cfg.scripts[i].pos}
                  onChange={(e) => setScript(i, { pos: e.target.value as Pos })}
                >
                  <option value="head">head</option>
                  <option value="body">body</option>
                </select>
              </div>
            ))}
          </fieldset>
          {IDS.map((id, i) => (
            <Slider
              key={id}
              label={`Download ${id}`}
              value={cfg.scripts[i].dl}
              min={0}
              max={2000}
              step={50}
              unit=" ms"
              onChange={(v) => setScript(i, { dl: v })}
            />
          ))}
          <Slider
            label="HTML parsen (gesamt)"
            value={cfg.parse}
            min={200}
            max={2000}
            step={50}
            unit=" ms"
            onChange={(v) => setCfg((c) => ({ ...c, parse: v }))}
          />
          <Slider
            label="Ausführen je Skript"
            value={cfg.exec}
            min={20}
            max={400}
            step={10}
            unit=" ms"
            onChange={(v) => setCfg((c) => ({ ...c, exec: v }))}
          />
          <Slider
            label="Import-Ebenen je Modul"
            value={cfg.depth}
            min={0}
            max={2}
            step={1}
            onChange={(v) => setCfg((c) => ({ ...c, depth: v }))}
          />
          <Toggle
            label="Preload Scanner"
            hint="lädt voraus, während der Parser wartet"
            checked={cfg.scanner}
            onChange={(v) => setCfg((c) => ({ ...c, scanner: v }))}
          />
          <Toggle
            label="Stylesheet im head"
            hint="blockiert klassische und verzögerte Skripte"
            checked={cfg.css}
            onChange={(v) => setCfg((c) => ({ ...c, css: v }))}
          />
          {cfg.css && (
            <Slider
              label="Download Stylesheet"
              value={cfg.cssDl}
              min={0}
              max={2000}
              step={50}
              unit=" ms"
              onChange={(v) => setCfg((c) => ({ ...c, cssDl: v }))}
            />
          )}
        </>
      }
      preview={chart}
      aside={table}
      result={<p>{summary}</p>}
      note={
        <>
          <strong>Simulation, keine Messung.</strong> Vereinfachtes Modell: Ein Hauptthread, der entweder parst oder ein
          Skript ausführt. Das HTML ist sofort da, head-Skripte stehen bei 5 % des Dokuments, body-Skripte bei 55 %.
          Module laden pro Import-Ebene noch einmal so lange. Der Preload Scanner springt nur an, wenn der Parser
          wartet. Echte Browser parsen in Häppchen, teilen sich Verbindungen und priorisieren Downloads. Bilder und
          andere Ressourcen fehlen.
        </>
      }
      onReset={() => setCfg(DEFAULT)}
    />
  );
}
