'use client';

import { useMemo, useState } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/ressourcen-laden.css';

// SIMULATION des Critical Rendering Path. Kein echtes Netzwerk, keine echten Zeiten.
// Die Regeln stehen in der Lektion unter dem Playground, mit Quellen (WHATWG HTML, web.dev).
// Vereinfachungen: Das HTML kommt auf einmal an, Parsen, Style, Layout und Paint kosten 0 ms,
// Downloads teilen sich keine Bandbreite (Prioritäten ändern hier also nichts an den Zeiten).

type LegacyPos = 'off' | 'head-before' | 'head-after' | 'body-end';
type AppMode = 'off' | 'defer' | 'async' | 'defer-render';
type ImgMode = 'off' | 'html' | 'lazy' | 'css-bg' | 'js';
type FontMode = 'off' | 'swap' | 'block' | 'swap-preload';

interface Sim {
  html: number;
  css: boolean;
  cssDur: number;
  imp: boolean;
  impDur: number;
  print: boolean;
  printDur: number;
  legacy: LegacyPos;
  legacyDur: number;
  app: AppMode;
  appDur: number;
  img: ImgMode;
  imgDur: number;
  font: FontMode;
  fontDur: number;
  scanner: boolean;
  exec: number;
}

const BASE: Sim = {
  html: 300,
  css: true,
  cssDur: 400,
  imp: false,
  impDur: 300,
  print: true,
  printDur: 500,
  legacy: 'off',
  legacyDur: 300,
  app: 'defer',
  appDur: 400,
  img: 'html',
  imgDur: 600,
  font: 'swap',
  fontDur: 300,
  scanner: true,
  exec: 50,
};

const PRESETS = [
  { value: 'base', label: 'Ausgangslage', sim: BASE },
  { value: 'import', label: '@import-Kette im CSS', sim: { ...BASE, imp: true } },
  { value: 'sync', label: 'Klassisches Skript im head', sim: { ...BASE, legacy: 'head-after' as const } },
  { value: 'noscan', label: 'Skript vor dem CSS, ohne Preload Scanner', sim: { ...BASE, legacy: 'head-before' as const, scanner: false } },
  { value: 'lateimg', label: 'LCP-Bild per JavaScript eingefügt', sim: { ...BASE, img: 'js' as const } },
  { value: 'render', label: 'defer-Skript mit blocking="render"', sim: { ...BASE, app: 'defer-render' as const } },
  { value: 'font', label: 'Webfont mit font-display: block', sim: { ...BASE, font: 'block' as const, fontDur: 1200 } },
] as const;
type PresetId = (typeof PRESETS)[number]['value'] | 'custom';

type Kind = 'html' | 'css' | 'script' | 'img' | 'font';
type Block = 'render' | 'parser' | 'none';

interface Bar {
  id: string;
  label: string;
  kind: Kind;
  start: number;
  end: number;
  /** Ausführung (nur Skripte) */
  exec?: [number, number];
  block: Block;
  blockText: string;
  priority: string;
  note: string;
}

interface Constraint {
  label: string;
  t: number;
}

interface Result {
  bars: Bar[];
  render: number;
  blockers: Constraint[];
  constraints: Constraint[];
  parseEnd: number;
  dcl: number;
  imgVisible: number | null;
  textVisible: number;
  fontApplied: number | null;
  lcp: number;
  lcpWhat: string;
  disabled: string[];
}

/** Effektive Einstellungen: Optionen, die eine andere Ressource brauchen, fallen weg. */
function effective(s: Sim): { s: Sim; disabled: string[] } {
  const out = { ...s };
  const disabled: string[] = [];
  if (!out.css) {
    if (out.imp) disabled.push('@import braucht app.css');
    out.imp = false;
    if (out.img === 'css-bg') {
      disabled.push('Das Hintergrundbild steht in app.css');
      out.img = 'off';
    }
    if (out.font !== 'off') {
      disabled.push('@font-face steht in app.css');
      out.font = 'off';
    }
  }
  if (out.app === 'off' && out.img === 'js') {
    disabled.push('Das Bild fügt app.js ein');
    out.img = 'off';
  }
  return { s: out, disabled };
}

export function simulate(input: Sim): Result {
  const { s, disabled } = effective(input);
  const T = s.html;
  const bars: Bar[] = [];
  const legacyInHead = s.legacy === 'head-before' || s.legacy === 'head-after';

  bars.push({
    id: 'html',
    label: 'index.html',
    kind: 'html',
    start: 0,
    end: T,
    block: 'none',
    blockText: 'Dokument',
    priority: 'Highest',
    note: 'Im Modell kommt das ganze HTML auf einmal an.',
  });

  // 1. Skript vor dem Stylesheet: wartet auf kein Stylesheet
  let legacyDone = 0;
  let legacyStart = 0;
  let legacyArrive = 0;
  let legacyExecStart = 0;
  if (s.legacy === 'head-before') {
    legacyStart = T;
    legacyArrive = legacyStart + s.legacyDur;
    legacyExecStart = legacyArrive;
    legacyDone = legacyExecStart + s.exec;
  }
  // Wann der Parser eine Stelle nach dem ersten Skript im head erreicht
  const reachAfterHeadBefore = s.legacy === 'head-before' ? legacyDone : T;
  const discover = (reach: number) => (s.scanner ? T : reach);

  // 2. app.css und @import
  let cssArrive = 0;
  let impArrive = 0;
  let cssReady = 0;
  if (s.css) {
    const start = discover(reachAfterHeadBefore);
    cssArrive = start + s.cssDur;
    bars.push({
      id: 'css',
      label: 'app.css',
      kind: 'css',
      start,
      end: cssArrive,
      block: 'render',
      blockText: 'render-blocking (und script-blocking)',
      priority: 'Highest',
      note: 'Stylesheet im head, media passt.',
    });
    cssReady = cssArrive;
    if (s.imp) {
      impArrive = cssArrive + s.impDur;
      cssReady = impArrive;
      bars.push({
        id: 'imp',
        label: 'base.css (@import)',
        kind: 'css',
        start: cssArrive,
        end: impArrive,
        block: 'render',
        blockText: 'render-blocking über app.css',
        priority: 'keine Angabe',
        note: 'Erst entdeckt, wenn app.css da ist. Der Preload Scanner sieht @import nicht.',
      });
    }
  }

  // 3. print.css: vom Preload Scanner nicht geladen, erst wenn der Parser es erreicht
  if (s.print) {
    const start = reachAfterHeadBefore;
    bars.push({
      id: 'print',
      label: 'print.css (media="print")',
      kind: 'css',
      start,
      end: start + s.printDur,
      block: 'none',
      blockText: 'blockiert nicht (media passt nicht)',
      priority: 'Lowest',
      note: 'Wird trotzdem geladen, aber nicht vom Preload Scanner.',
    });
  }

  // 4. Skript nach dem Stylesheet bzw. am Ende des body: wartet auf script-blocking Stylesheets
  if (s.legacy === 'head-after' || s.legacy === 'body-end') {
    legacyStart = T;
    legacyArrive = legacyStart + s.legacyDur;
    legacyExecStart = Math.max(legacyArrive, s.css ? cssReady : 0);
    legacyDone = legacyExecStart + s.exec;
  }
  if (s.legacy !== 'off') {
    const late = s.legacy === 'body-end' && s.img === 'html';
    bars.push({
      id: 'legacy',
      label: 'legacy.js (klassisch)',
      kind: 'script',
      start: legacyStart,
      end: legacyArrive,
      exec: [legacyExecStart, legacyDone],
      block: legacyInHead ? 'render' : 'parser',
      blockText: legacyInHead ? 'parser-blocking im head: kein body, also kein Rendern' : 'parser-blocking, aber der Inhalt davor kann rendern',
      priority: late ? 'Medium' : 'High',
      note:
        legacyExecStart > legacyArrive
          ? 'Geladen, wartet aber vor dem Ausführen auf das Stylesheet davor.'
          : 'Läuft direkt nach dem Laden.',
    });
  }

  const bodyAt = legacyInHead ? legacyDone : T;
  const parseEnd = s.legacy !== 'off' ? legacyDone : T;
  const reachAfterHead = legacyInHead ? legacyDone : T;

  // 5. app.js
  let appDone = 0;
  if (s.app !== 'off') {
    const start = discover(reachAfterHead);
    const arrive = start + s.appDur;
    const execStart = s.app === 'async' ? arrive : Math.max(arrive, parseEnd, s.css ? cssReady : 0);
    appDone = execStart + s.exec;
    bars.push({
      id: 'app',
      label: `app.js (${s.app === 'async' ? 'async' : s.app === 'defer' ? 'defer' : 'defer, blocking="render"'})`,
      kind: 'script',
      start,
      end: arrive,
      exec: [execStart, appDone],
      block: s.app === 'defer-render' ? 'render' : 'none',
      blockText: s.app === 'defer-render' ? 'render-blocking durch blocking="render"' : 'blockiert weder Parser noch Rendern',
      priority: 'Low',
      note:
        s.app === 'async'
          ? 'Läuft, sobald es geladen ist.'
          : 'Läuft nach dem Parsen, nach den Stylesheets davor und in Dokumentreihenfolge.',
    });
  }

  // Erstes Rendern
  const constraints: Constraint[] = [{ label: 'HTML-Antwort', t: T }];
  if (legacyInHead) constraints.push({ label: 'legacy.js im head (body fehlt noch)', t: legacyDone });
  if (s.css) constraints.push({ label: 'app.css', t: cssArrive });
  if (s.imp) constraints.push({ label: 'base.css per @import', t: impArrive });
  if (s.app === 'defer-render') constraints.push({ label: 'app.js mit blocking="render"', t: appDone });
  const render = Math.max(bodyAt, ...constraints.map((c) => c.t));
  const blockers = constraints.filter((c) => c.t === render);

  // Bild
  let imgVisible: number | null = null;
  if (s.img !== 'off') {
    const start =
      s.img === 'html'
        ? discover(bodyAt)
        : s.img === 'lazy'
          ? render
          : s.img === 'css-bg'
            ? cssArrive
            : appDone;
    const arrive = start + s.imgDur;
    imgVisible = Math.max(render, arrive);
    const how: Record<Exclude<ImgMode, 'off'>, string> = {
      html: '<img src> im HTML',
      lazy: '<img loading="lazy">',
      'css-bg': 'Hintergrund aus app.css',
      js: 'von app.js eingefügt',
    };
    const why: Record<Exclude<ImgMode, 'off'>, string> = {
      html: s.scanner ? 'Der Preload Scanner findet es sofort im HTML.' : 'Erst angefordert, wenn der Parser es erreicht.',
      lazy: 'Lazy: Der Browser fordert es erst an, wenn das Layout zeigt, dass es im Viewport ist (Modell: beim ersten Rendern).',
      'css-bg': 'Erst entdeckt, wenn app.css geladen und geparst ist.',
      js: 'Erst angefordert, wenn app.js gelaufen ist. Für den Preload Scanner unsichtbar.',
    };
    bars.push({
      id: 'img',
      label: `hero.jpg (${how[s.img]})`,
      kind: 'img',
      start,
      end: arrive,
      block: 'none',
      blockText: 'blockiert nicht',
      priority: 'Low, im Viewport nach dem Layout High',
      note: why[s.img],
    });
  }

  // Webfont
  let fontApplied: number | null = null;
  let textVisible = render;
  if (s.font !== 'off') {
    const start = s.font === 'swap-preload' ? discover(reachAfterHead) : render;
    const arrive = start + s.fontDur;
    fontApplied = Math.max(render, arrive);
    if (s.font === 'block') textVisible = arrive <= render ? render : Math.min(arrive, render + 3000);
    bars.push({
      id: 'font',
      label: `brand.woff2 (${s.font === 'swap-preload' ? 'swap + preload' : `font-display: ${s.font}`})`,
      kind: 'font',
      start,
      end: arrive,
      block: 'none',
      blockText: s.font === 'block' ? 'blockiert nur den Text, der die Schrift nutzt' : 'blockiert nicht',
      priority: s.font === 'swap-preload' ? 'High' : 'Highest',
      note:
        s.font === 'swap-preload'
          ? 'Per <link rel="preload"> früh entdeckt.'
          : 'Erst angefordert, wenn die render-blocking Ressourcen da sind und das Layout die Schrift braucht.',
    });
  }

  const deferDone = s.app === 'defer' || s.app === 'defer-render' ? appDone : 0;
  const dcl = Math.max(parseEnd, deferDone);
  const lcp = imgVisible ?? textVisible;
  const lcpWhat = imgVisible !== null ? 'Hero-Bild sichtbar' : 'Überschrift sichtbar';
  return { bars, render, blockers, constraints, parseEnd, dcl, imgVisible, textVisible, fontApplied, lcp, lcpWhat, disabled };
}

function buildHtml(input: Sim): { html: string; css: string } {
  const { s } = effective(input);
  const head: string[] = ['  <meta charset="utf-8">', '  <title>Teeladen</title>'];
  if (s.legacy === 'head-before') head.push('  <script src="legacy.js"></script>');
  if (s.css) head.push('  <link rel="stylesheet" href="app.css">');
  if (s.print) head.push('  <link rel="stylesheet" href="print.css" media="print">');
  if (s.legacy === 'head-after') head.push('  <script src="legacy.js"></script>');
  if (s.font === 'swap-preload') head.push('  <link rel="preload" href="brand.woff2" as="font" type="font/woff2" crossorigin>');
  if (s.app === 'defer') head.push('  <script src="app.js" defer></script>');
  if (s.app === 'async') head.push('  <script src="app.js" async></script>');
  if (s.app === 'defer-render') head.push('  <script src="app.js" defer blocking="render"></script>');
  const body: string[] = ['  <h1>Grüner Tee</h1>'];
  if (s.img === 'html') body.push('  <img src="hero.jpg" width="800" height="450" alt="Teeschale">');
  if (s.img === 'lazy') body.push('  <img src="hero.jpg" width="800" height="450" alt="Teeschale" loading="lazy">');
  if (s.img === 'css-bg') body.push('  <div class="hero"></div>');
  if (s.img === 'js') body.push('  <div id="hero-slot"></div>  <!-- app.js fügt das Bild ein -->');
  if (s.legacy === 'body-end') body.push('  <script src="legacy.js"></script>');
  const html = `<!DOCTYPE html>\n<html lang="de">\n<head>\n${head.join('\n')}\n</head>\n<body>\n${body.join('\n')}\n</body>\n</html>`;

  const css: string[] = [];
  if (s.imp) css.push('@import url("base.css");');
  if (s.font !== 'off') {
    css.push(
      `@font-face {\n  font-family: Brand;\n  src: url("brand.woff2") format("woff2");\n  font-display: ${s.font === 'block' ? 'block' : 'swap'};\n}`,
      'h1 { font-family: Brand, sans-serif; }',
    );
  }
  if (s.img === 'css-bg') css.push('.hero { aspect-ratio: 16 / 9; background: url("hero.jpg") center / cover; }');
  if (!css.length) css.push('h1 { color: #0e5c4b; }');
  return { html, css: s.css ? css.join('\n') : '' };
}

const ms = (v: number) => `${Math.round(v).toLocaleString('de-DE')} ms`;

const LEGACY_OPTS = [
  { value: 'off', label: 'nicht vorhanden' },
  { value: 'head-before', label: 'im head, vor app.css' },
  { value: 'head-after', label: 'im head, nach app.css' },
  { value: 'body-end', label: 'am Ende des body' },
] as const;
const APP_OPTS = [
  { value: 'off', label: 'nicht vorhanden' },
  { value: 'defer', label: 'defer' },
  { value: 'async', label: 'async' },
  { value: 'defer-render', label: 'defer + blocking="render"' },
] as const;
const IMG_OPTS = [
  { value: 'off', label: 'kein Bild' },
  { value: 'html', label: '<img> im HTML' },
  { value: 'lazy', label: '<img loading="lazy">' },
  { value: 'css-bg', label: 'CSS-Hintergrund in app.css' },
  { value: 'js', label: 'von app.js eingefügt' },
] as const;
const FONT_OPTS = [
  { value: 'off', label: 'keine Webfont' },
  { value: 'swap', label: 'font-display: swap' },
  { value: 'block', label: 'font-display: block' },
  { value: 'swap-preload', label: 'swap + preload' },
] as const;

export default function CriticalPathSimPlayground() {
  const [sim, setSim] = useState<Sim>(BASE);
  const [preset, setPreset] = useState<PresetId>('base');
  const upd = (patch: Partial<Sim>) => {
    setSim((old) => ({ ...old, ...patch }));
    setPreset('custom');
  };
  const choosePreset = (id: string) => {
    const p = PRESETS.find((x) => x.value === id);
    if (!p) return;
    setSim(p.sim);
    setPreset(p.value);
  };

  const r = useMemo(() => simulate(sim), [sim]);
  const code = useMemo(() => buildHtml(sim), [sim]);
  const max = Math.max(...r.bars.map((b) => Math.max(b.end, b.exec?.[1] ?? 0)), r.lcp, r.textVisible, r.dcl) * 1.04;
  const pct = (v: number) => `${(v / max) * 100}%`;
  const blockerNames = r.blockers.map((b) => b.label).join(' und ');
  const presetOptions = [...PRESETS.map((p) => ({ value: p.value, label: p.label })), { value: 'custom', label: 'eigene Einstellung' }];

  const computed: ComputedValue[] = [
    { label: 'Erstes Rendern (Modell)', value: ms(r.render), hint: `bestimmt von: ${blockerNames}` },
    { label: 'Parser fertig', value: ms(r.parseEnd), hint: 'DOM vollständig' },
    { label: 'DOMContentLoaded', value: ms(r.dcl), hint: 'nach den defer-Skripten' },
    { label: 'Text sichtbar', value: ms(r.textVisible), hint: r.fontApplied !== null ? `Webfont ab ${ms(r.fontApplied)}` : 'Systemschrift' },
    { label: 'Hero-Bild sichtbar', value: r.imgVisible !== null ? ms(r.imgVisible) : '–' },
    { label: 'LCP im Modell', value: ms(r.lcp), hint: `${r.lcpWhat} (Annahme: größtes Element)` },
  ];

  // Spätere Ereignisse auf dem Bildschirm, nach Zeit sortiert
  const later: { t: number; text: string }[] = [];
  if (r.textVisible > r.render) {
    later.push({
      t: r.textVisible,
      text: r.fontApplied !== null && r.fontApplied <= r.textVisible ? 'Überschrift sichtbar, gleich in der Webfont' : 'Überschrift sichtbar, in der Ersatzschrift',
    });
  }
  if (r.fontApplied !== null && r.fontApplied > r.textVisible) later.push({ t: r.fontApplied, text: 'Webfont ersetzt die Ersatzschrift' });
  if (r.imgVisible !== null && r.imgVisible > r.render) later.push({ t: r.imgVisible, text: 'Hero-Bild erscheint' });
  later.sort((a, b) => a.t - b.t);

  const kindClass = (b: Bar) => (b.block === 'render' ? 'rl-bar--block' : b.block === 'parser' ? 'rl-bar--parser' : `rl-bar--${b.kind}`);

  return (
    <Playground
      title="Simulation: Wann rendert die Seite zum ersten Mal?"
      task={
        <p>
          Stell eine kleine Seite zusammen und ändere die Netzwerkzeiten. Das Modell rechnet aus, wann der Browser zum
          ersten Mal rendern darf, und nennt die Ressource, die das verhindert hat. Probier die Ausgangslagen durch und
          dann eigene Kombinationen: Was ändert sich, wenn <code>app.css</code> doppelt so lange braucht wie das Bild?
        </p>
      }
      controls={
        <>
          <Select label="Ausgangslage" value={preset} options={presetOptions} onChange={choosePreset} />
          <Slider label="HTML-Antwort komplett" value={sim.html} min={50} max={1500} step={50} unit=" ms" onChange={(v) => upd({ html: v })} />
          <fieldset className="rl-group">
            <legend>Stylesheets</legend>
            <Segmented
              label="app.css im head"
              value={sim.css ? 'on' : 'off'}
              options={[
                { value: 'on', label: 'ja' },
                { value: 'off', label: 'nein' },
              ]}
              onChange={(v) => upd({ css: v === 'on' })}
            />
            {sim.css && <Slider label="app.css lädt" value={sim.cssDur} min={50} max={2000} step={50} unit=" ms" onChange={(v) => upd({ cssDur: v })} />}
            {sim.css && <Toggle label="@import url(base.css) in app.css" checked={sim.imp} onChange={(v) => upd({ imp: v })} />}
            {sim.css && sim.imp && <Slider label="base.css lädt" value={sim.impDur} min={50} max={2000} step={50} unit=" ms" onChange={(v) => upd({ impDur: v })} />}
            <Toggle label='print.css mit media="print"' checked={sim.print} onChange={(v) => upd({ print: v })} />
            {sim.print && <Slider label="print.css lädt" value={sim.printDur} min={50} max={2000} step={50} unit=" ms" onChange={(v) => upd({ printDur: v })} />}
          </fieldset>
          <fieldset className="rl-group">
            <legend>Skripte</legend>
            <Select label="legacy.js (ohne async/defer)" value={sim.legacy} options={LEGACY_OPTS} onChange={(v) => upd({ legacy: v })} />
            {sim.legacy !== 'off' && <Slider label="legacy.js lädt" value={sim.legacyDur} min={50} max={2000} step={50} unit=" ms" onChange={(v) => upd({ legacyDur: v })} />}
            <Select label="app.js" value={sim.app} options={APP_OPTS} onChange={(v) => upd({ app: v })} />
            {sim.app !== 'off' && <Slider label="app.js lädt" value={sim.appDur} min={50} max={2000} step={50} unit=" ms" onChange={(v) => upd({ appDur: v })} />}
            <Slider label="Ausführung je Skript" value={sim.exec} min={0} max={500} step={10} unit=" ms" onChange={(v) => upd({ exec: v })} />
          </fieldset>
          <fieldset className="rl-group">
            <legend>Bild und Schrift</legend>
            <Select label="Hero-Bild" value={sim.img} options={IMG_OPTS} onChange={(v) => upd({ img: v })} />
            {sim.img !== 'off' && <Slider label="hero.jpg lädt" value={sim.imgDur} min={50} max={2000} step={50} unit=" ms" onChange={(v) => upd({ imgDur: v })} />}
            <Select label="Webfont für h1" value={sim.font} options={FONT_OPTS} onChange={(v) => upd({ font: v })} />
            {sim.font !== 'off' && <Slider label="brand.woff2 lädt" value={sim.fontDur} min={50} max={4000} step={50} unit=" ms" onChange={(v) => upd({ fontDur: v })} />}
          </fieldset>
          <Toggle label="Preload Scanner" hint="liest bei blockiertem Parser voraus" checked={sim.scanner} onChange={(v) => upd({ scanner: v })} />
        </>
      }
      previewLabel="Zeitleiste (Simulation)"
      preview={
        <div className="rl-sim">
          <p className="rl-sim-badge">Simulation: Modellzeiten, kein echtes Netzwerk</p>
          <div className="rl-legend" aria-hidden="true">
            <span><i className="rl-key rl-key--block" /> render-blocking</span>
            <span><i className="rl-key rl-key--parser" /> parser-blocking</span>
            <span><i className="rl-key rl-key--dl" /> blockiert nicht</span>
            <span><i className="rl-key rl-key--exec" /> Ausführung</span>
            <span><i className="rl-key rl-key--fcp" /> erstes Rendern</span>
            <span><i className="rl-key rl-key--lcp" /> LCP (Modell)</span>
          </div>
          <ol className="rl-tl">
            {r.bars.map((b) => (
              <li key={b.id} className="rl-tl-row">
                <div className="rl-tl-text">
                  <code>{b.label}</code>
                  <span className="rl-tl-time">
                    {ms(b.start)} bis {ms(b.end)}
                    {b.exec && `, läuft ${ms(b.exec[0])} bis ${ms(b.exec[1])}`}
                  </span>
                  <span className="rl-why">
                    {b.blockText}. Priorität in Chromium: {b.priority}. {b.note}
                  </span>
                </div>
                <div className="rl-track rl-track--tall" aria-hidden="true">
                  <span className={`rl-bar ${kindClass(b)}`} style={{ left: pct(b.start), width: `max(2px, calc(${pct(b.end)} - ${pct(b.start)}))` }} />
                  {b.exec && (
                    <span
                      className="rl-bar rl-bar--exec"
                      style={{ left: pct(b.exec[0]), width: `max(3px, calc(${pct(b.exec[1])} - ${pct(b.exec[0])}))` }}
                    />
                  )}
                  <span className="rl-mark rl-mark--fcp" style={{ left: pct(r.render) }} />
                  <span className="rl-mark rl-mark--lcp" style={{ left: pct(r.lcp) }} />
                </div>
              </li>
            ))}
          </ol>
          <div className="rl-screen">
            <p className="pg-sub">Was der Besucher sieht (Modell)</p>
            <ol className="rl-film">
              <li>
                <span className="rl-num">0 bis {ms(r.render)}</span> leere Seite
              </li>
              <li>
                <span className="rl-num">{ms(r.render)}</span> erstes Rendern: Layout steht
                {r.textVisible > r.render ? ', Überschrift noch unsichtbar (font-display: block)' : ', Überschrift sichtbar'}
                {r.imgVisible !== null && r.imgVisible > r.render ? ', Bildfläche leer' : ''}
              </li>
              {later.map((e) => (
                <li key={e.text}>
                  <span className="rl-num">{ms(e.t)}</span> {e.text}
                </li>
              ))}
            </ol>
          </div>
        </div>
      }
      computed={computed}
      result={
        <>
          <p>
            Erstes Rendern bei <strong>{ms(r.render)}</strong>. Am längsten gewartet hat der Browser auf{' '}
            <strong>{blockerNames}</strong>.
            {r.blockers.some((b) => b.label === 'HTML-Antwort') &&
              ' Keine Ressource hält das Rendern länger auf als das HTML selbst.'}
          </p>
          {r.constraints.length > 1 && (
            <ul className="rl-constraints">
              {r.constraints.map((c) => (
                <li key={c.label}>
                  {c.label}: {ms(c.t)}
                </li>
              ))}
            </ul>
          )}
          {r.disabled.length > 0 && <p className="rl-small">Abgeschaltet: {r.disabled.join(', ')}.</p>}
        </>
      }
      code={[
        { lang: 'html', code: code.html, label: 'index.html (simuliert)' },
        ...(code.css ? [{ lang: 'css' as const, code: code.css, label: 'app.css (simuliert)' }] : []),
      ]}
      note={
        <>
          Simulation nach den Regeln unter dem Playground. Parsen, Style, Layout und Paint kosten hier 0 ms, Downloads
          teilen sich keine Bandbreite, und das Zeitlimit, nach dem Browser laut Spezifikation trotzdem rendern dürfen,
          fehlt. Die Prioritäten stammen aus der Chromium-Tabelle bei web.dev und ändern im Modell keine Zeiten.
        </>
      }
      onReset={() => choosePreset('base')}
    />
  );
}
