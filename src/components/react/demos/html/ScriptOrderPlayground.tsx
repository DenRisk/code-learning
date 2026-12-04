'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/script-laden.css';

// Ausführungsreihenfolge-Labor (html/script-laden)
// Sicherheitsregeln dieser Demo:
// - Im iframe laufen nur die festen Skripte unten. Keine Eingabe der Besucher landet im iframe:
//   Die Regler wählen nur zwischen festen Bausteinen (Attribute, Position).
// - Das iframe hat sandbox="allow-scripts" OHNE allow-same-origin. Das srcdoc-Dokument hat damit eine
//   opake Herkunft und kommt weder an diese Seite noch an ihren Speicher.
// - Die Skripte melden ihre Messwerte per postMessage. Die Seite nimmt nur Nachrichten an, deren
//   event.source das contentWindow genau dieses iframes ist.
// - Externe Skripte sind data:-URLs. Sie brauchen keinen Server. Für Module wichtig: data:-URLs gelten
//   beim Laden als „basic“ (kein CORS-Header nötig). Dateien vom eigenen Server bräuchten aus einem
//   opaken Dokument einen Access-Control-Allow-Origin-Header, den der Dev-Server nicht schickt.

export const LABELS = ['A', 'B', 'C', 'D'] as const;
export type Label = (typeof LABELS)[number];

export type Mode =
  'classic' | 'defer' | 'async' | 'asyncdefer' | 'module' | 'moduleasync' | 'nomodule' | 'dynamic' | 'dynamicordered';
type Pos = 'head' | 'body';
type InlineMode = 'none' | 'classic' | 'classicdefer' | 'module' | 'moduleasync';

interface ScriptCfg {
  mode: Mode;
  pos: Pos;
}
interface Cfg {
  count: number;
  scripts: ScriptCfg[];
  inline: InlineMode;
  listener: boolean;
  sameUrl: boolean;
}

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'classic', label: 'klassisch, ohne Attribut' },
  { value: 'defer', label: 'defer' },
  { value: 'async', label: 'async' },
  { value: 'asyncdefer', label: 'async + defer' },
  { value: 'module', label: 'type="module"' },
  { value: 'moduleasync', label: 'type="module" async' },
  { value: 'nomodule', label: 'nomodule (klassisch)' },
  { value: 'dynamic', label: 'per JS eingefügt' },
  { value: 'dynamicordered', label: 'per JS eingefügt, async = false' },
];

const INLINE_OPTIONS: { value: InlineMode; label: string }[] = [
  { value: 'none', label: 'keins' },
  { value: 'classic', label: 'klassisch' },
  { value: 'classicdefer', label: 'klassisch mit defer' },
  { value: 'module', label: 'type="module"' },
  { value: 'moduleasync', label: 'type="module" async' },
];

type PresetId = 'mix' | 'blocking' | 'deferasync' | 'module' | 'dynamic' | 'dup' | 'custom';

const s = (mode: Mode, pos: Pos = 'head'): ScriptCfg => ({ mode, pos });

const PRESETS: Record<Exclude<PresetId, 'custom'>, { label: string; cfg: Cfg }> = {
  mix: {
    label: 'Gemischt: klassisch, defer, async, Modul',
    cfg: {
      count: 4,
      scripts: [s('classic'), s('defer'), s('async'), s('module', 'body')],
      inline: 'none',
      listener: true,
      sameUrl: false,
    },
  },
  blocking: {
    label: 'Klassisch: head, body und inline',
    cfg: {
      count: 2,
      scripts: [s('classic'), s('classic', 'body'), s('defer'), s('defer')],
      inline: 'classic',
      listener: false,
      sameUrl: false,
    },
  },
  deferasync: {
    label: 'defer gegen async',
    cfg: {
      count: 4,
      scripts: [s('defer'), s('async'), s('defer'), s('async')],
      inline: 'none',
      listener: true,
      sameUrl: false,
    },
  },
  module: {
    label: 'Module, auch inline',
    cfg: {
      count: 3,
      scripts: [s('module'), s('moduleasync'), s('defer', 'body'), s('classic')],
      inline: 'module',
      listener: false,
      sameUrl: false,
    },
  },
  dynamic: {
    label: 'Per JS eingefügt',
    cfg: {
      count: 4,
      scripts: [s('dynamic'), s('dynamicordered'), s('dynamicordered'), s('classic', 'body')],
      inline: 'none',
      listener: true,
      sameUrl: false,
    },
  },
  dup: {
    label: 'Gleiche URL zweimal',
    cfg: {
      count: 2,
      scripts: [s('module'), s('module', 'body'), s('defer'), s('defer')],
      inline: 'none',
      listener: false,
      sameUrl: true,
    },
  },
};

const PRESET_OPTIONS: { value: PresetId; label: string }[] = [
  ...(Object.keys(PRESETS) as Exclude<PresetId, 'custom'>[]).map((k) => ({
    value: k as PresetId,
    label: PRESETS[k].label,
  })),
  { value: 'custom', label: 'Eigene Einstellung' },
];

const DEFAULT_PRESET: Exclude<PresetId, 'custom'> = 'mix';
const cloneCfg = (c: Cfg): Cfg => ({ ...c, scripts: c.scripts.map((x) => ({ ...x })) });

const isModuleMode = (m: Mode) => m === 'module' || m === 'moduleasync';

/** Wohin die Spezifikation ein Skript einsortiert („prepare the script element“) */
type Cat = 'blocking' | 'deferred' | 'asap' | 'ordered' | 'never';

interface Item {
  /** Element-Label: A–D oder I (Inline) */
  id: string;
  /** Kurzbeschreibung, z.B. „defer, head“ */
  kind: string;
  cat: Cat;
  module: boolean;
  dynamic: boolean;
  /** Position im Dokument (für die Dokumentreihenfolge) */
  doc: number;
  /** Warum diese Kategorie */
  why: string;
}

const MODE_TEXT: Record<Mode, string> = {
  classic: 'klassisch',
  defer: 'defer',
  async: 'async',
  asyncdefer: 'async + defer',
  module: 'Modul',
  moduleasync: 'Modul async',
  nomodule: 'nomodule',
  dynamic: 'per JS',
  dynamicordered: 'per JS, async = false',
};

const CAT_WHY: Record<Mode, string> = {
  classic: 'Kein async, kein defer: wird „pending parsing-blocking script“. Der Parser wartet auf Laden und Ausführen.',
  defer: 'Liste „execute when the document has finished parsing“: nach dem Parsen, in Dokumentreihenfolge.',
  async: 'Menge „execute as soon as possible“: läuft, sobald es geladen ist. Keine Reihenfolge.',
  asyncdefer: 'async gewinnt. defer ist nur ein Rückfall für sehr alte Browser.',
  module: 'Module ohne async landen in derselben Liste wie defer.',
  moduleasync: 'Modul mit async: läuft, sobald es samt Imports geladen ist.',
  nomodule: 'Klassisches Skript mit nomodule: Ein Browser mit Modul-Unterstützung bricht vor dem Laden ab.',
  dynamic: 'Per JS eingefügt: „force async“ ist an, also wie async.',
  dynamicordered: 'async = false schaltet „force async“ aus: Liste „execute in order as soon as possible“.',
};

function catOfMode(m: Mode): Cat {
  switch (m) {
    case 'classic':
      return 'blocking';
    case 'defer':
    case 'module':
      return 'deferred';
    case 'nomodule':
      return 'never';
    case 'dynamicordered':
      return 'ordered';
    default:
      return 'asap';
  }
}

interface Model {
  items: Item[];
  /** Element, das bei „gleiche URL“ die URL von A lädt */
  last: Label | null;
  /** Beide sind Module mit derselben URL: nur eins wird ausgewertet */
  dupModule: { survivor: string; dropped: string } | null;
  /** Modul-Element, das den Code von A ausführt (A selbst ist klassisch) */
  moduleRunsA: string | null;
}

function buildModel(cfg: Cfg): Model {
  const active = LABELS.slice(0, cfg.count);
  const head = active.filter((l, i) => cfg.scripts[i].pos === 'head');
  const body = active.filter((l, i) => cfg.scripts[i].pos === 'body');
  const order = [...head, ...body];
  const items: Item[] = order.map((l) => {
    const sc = cfg.scripts[LABELS.indexOf(l)];
    return {
      id: l,
      kind: `${MODE_TEXT[sc.mode]}, ${sc.pos}`,
      cat: catOfMode(sc.mode),
      module: isModuleMode(sc.mode),
      dynamic: sc.mode === 'dynamic' || sc.mode === 'dynamicordered',
      doc: 0,
      why: CAT_WHY[sc.mode],
    };
  });
  if (cfg.inline !== 'none') {
    const inl: Record<Exclude<InlineMode, 'none'>, Omit<Item, 'id' | 'doc'>> = {
      classic: {
        kind: 'inline, klassisch',
        cat: 'blocking',
        module: false,
        dynamic: false,
        why: 'Inline-Skript: läuft sofort, wenn der Parser es erreicht.',
      },
      classicdefer: {
        kind: 'inline, klassisch, defer',
        cat: 'blocking',
        module: false,
        dynamic: false,
        why: 'defer wirkt nur mit src. Inline läuft das Skript trotzdem sofort.',
      },
      module: {
        kind: 'inline, Modul',
        cat: 'deferred',
        module: true,
        dynamic: false,
        why: 'Inline-Module sind wie externe Module verzögert: gleiche Liste wie defer.',
      },
      moduleasync: {
        kind: 'inline, Modul async',
        cat: 'asap',
        module: true,
        dynamic: false,
        why: 'Bei Modulen wirkt async auch inline: läuft, sobald die Imports da sind.',
      },
    };
    items.push({ id: 'I', doc: 0, ...inl[cfg.inline] });
  }
  items.forEach((it, i) => (it.doc = i));

  let last: Label | null = null;
  let dupModule: Model['dupModule'] = null;
  let moduleRunsA: string | null = null;
  if (cfg.sameUrl && cfg.count >= 2) {
    last = LABELS[cfg.count - 1];
    const a = items.find((x) => x.id === 'A')!;
    const l = items.find((x) => x.id === last)!;
    if (a.module && l.module) {
      const [first, second] = a.doc < l.doc ? [a, l] : [l, a];
      // Nur eins wird ausgewertet. Sind beide verzögert, ist es das erste in Dokumentreihenfolge.
      // Sonst kann das async-Element zuerst dran sein: dann ist die Zeit offen.
      if (!(first.cat === 'deferred' && second.cat === 'deferred')) first.cat = 'asap';
      first.why = `Gleiche Modul-URL wie ${second.id}. Der Code läuft genau einmal (Module Map).`;
      second.cat = 'never';
      second.why = `Gleiche Modul-URL wie ${first.id}: Das Modul ist schon in der Module Map und wird nicht noch einmal ausgewertet.`;
      dupModule = { survivor: first.id, dropped: second.id };
    } else {
      if (l.module) moduleRunsA = l.id;
      l.why += ' Lädt dieselbe URL wie A und führt deshalb den Code von A aus.';
    }
  }
  return { items, last, dupModule, moduleRunsA };
}

// ---------- Testdokument ----------

/** URL eines externen Testskripts. Keine Leerzeichen, damit sie lesbar bleibt. */
const scriptUrl = (codeId: string) => `data:text/javascript,__log('${codeId}',this)`;

const HELPER = `(function () {
  var PARENT = __PARENT_ORIGIN__;
  var dcl = false;
  var t0 = performance.now(); // Zeiten relativ zum Start dieses Helfers
  function now() { return Math.round((performance.now() - t0) * 10) / 10; }
  function send(m) {
    m.lab = 'sl';
    parent.postMessage(m, PARENT);
  }
  function snap(k, id, self) {
    var cs = document.currentScript;
    send({
      k: k,
      id: id,
      t: now(),
      rs: document.readyState,
      start: !!document.getElementById('start'),
      end: !!document.getElementById('ende'),
      cs: cs ? cs.getAttribute('data-label') : null,
      top: self === undefined ? 'undefined' : self === window ? 'window' : 'anderes',
      dcl: dcl
    });
  }
  // Jedes Testskript ruft __log('A', this) auf
  window.__log = function (id, self) { snap('run', id, self); };
  // Lader für dynamisch eingefügte Skripte
  window.__insert = function (label, codeId, ordered) {
    var s = document.createElement('script');
    s.src = "data:text/javascript,__log('" + codeId + "',this)";
    if (ordered) s.async = false;
    s.setAttribute('data-label', label);
    document.head.appendChild(s);
    snap('insert', label, null);
  };
  window.__listener = function (id) { snap('listener', id, null); };
  // Ladefehler von Skripten (error-Events bubbeln nicht, darum capture)
  window.addEventListener('error', function (e) {
    var el = e.target && e.target.getAttribute ? e.target.getAttribute('data-label') : null;
    send({ k: 'error', id: el || 'Skript', t: now() });
  }, true);
  document.addEventListener('DOMContentLoaded', function () {
    dcl = true;
    snap('dcl', 'DOMContentLoaded', null);
  });
  window.addEventListener('load', function () {
    snap('load', 'load', null);
    setTimeout(function () { send({ k: 'done' }); }, 30);
  });
})();`;

function scriptTag(label: Label, mode: Mode, codeId: string): string {
  const url = scriptUrl(codeId);
  switch (mode) {
    case 'classic':
      return `<script src="${url}" data-label="${label}"></script>`;
    case 'defer':
      return `<script src="${url}" defer data-label="${label}"></script>`;
    case 'async':
      return `<script src="${url}" async data-label="${label}"></script>`;
    case 'asyncdefer':
      return `<script src="${url}" async defer data-label="${label}"></script>`;
    case 'module':
      return `<script type="module" src="${url}" data-label="${label}"></script>`;
    case 'moduleasync':
      return `<script type="module" src="${url}" async data-label="${label}"></script>`;
    case 'nomodule':
      return `<script src="${url}" nomodule data-label="${label}"></script>`;
    case 'dynamic':
      return `<script>__insert('${label}', '${codeId}', false)</script>`;
    case 'dynamicordered':
      return `<script>__insert('${label}', '${codeId}', true)</script>`;
  }
}

function inlineTag(mode: InlineMode): string {
  switch (mode) {
    case 'none':
      return '';
    case 'classic':
      return `<script data-label="I">__log('I', this)</script>`;
    case 'classicdefer':
      return `<script defer data-label="I">__log('I', this)</script>`;
    case 'module':
      return `<script type="module" data-label="I">__log('I', this)</script>`;
    case 'moduleasync':
      return `<script type="module" async data-label="I">__log('I', this)</script>`;
  }
}

/** Markup des Testdokuments. helper = Inhalt des Mess-Skripts (oder ein Kommentar für die Code-Ansicht). */
function buildDoc(cfg: Cfg, model: Model, helper: string): string {
  const active = LABELS.slice(0, cfg.count);
  const codeOf = (l: Label) => (model.last === l ? 'A' : l);
  const tags = (pos: Pos) =>
    active
      .filter((l) => cfg.scripts[LABELS.indexOf(l)].pos === pos)
      .map((l) => '  ' + scriptTag(l, cfg.scripts[LABELS.indexOf(l)].mode, codeOf(l)));
  const lines = [
    '<!doctype html>',
    '<html lang="de">',
    '<head>',
    '  <meta charset="utf-8">',
    `  <script>${helper}</script>`,
    ...(cfg.listener
      ? [`  <script>document.addEventListener('DOMContentLoaded', function () { __listener('L') })</script>`]
      : []),
    ...tags('head'),
    '</head>',
    '<body style="margin:0;padding:10px 14px;font:14px/1.4 system-ui,sans-serif;color:#1e1226;background:#fff">',
    '  <p id="start" style="margin:0 0 4px">#start: Anfang des body</p>',
    ...tags('body'),
    ...(cfg.inline !== 'none' ? ['  ' + inlineTag(cfg.inline)] : []),
    '  <p id="ende" style="margin:0">#ende: letztes Element im body</p>',
    '</body>',
    '</html>',
  ];
  return lines.join('\n');
}

// ---------- Messung ----------

interface Entry {
  k: 'run' | 'dcl' | 'load' | 'insert' | 'listener' | 'error';
  id: string;
  t: number;
  rs: string;
  start: boolean;
  end: boolean;
  cs: string | null;
  top: string;
  dcl: boolean;
}

interface RunResult {
  entries: Entry[];
  complete: boolean;
}

const KINDS = ['run', 'dcl', 'load', 'insert', 'listener', 'error'] as const;

function parseEntry(d: Record<string, unknown>): Entry | null {
  if (typeof d.k !== 'string' || !(KINDS as readonly string[]).includes(d.k)) return null;
  if (typeof d.id !== 'string' || typeof d.t !== 'number') return null;
  return {
    k: d.k as Entry['k'],
    id: d.id.slice(0, 24),
    t: d.t,
    rs: typeof d.rs === 'string' ? d.rs.slice(0, 16) : '',
    start: d.start === true,
    end: d.end === true,
    cs: typeof d.cs === 'string' ? d.cs.slice(0, 8) : null,
    top: typeof d.top === 'string' ? d.top.slice(0, 12) : '',
    dcl: d.dcl === true,
  };
}

/** Zu welchem Element gehört eine run-Meldung? */
function identify(e: Entry, model: Model): string {
  if (e.cs) return e.cs;
  // Module haben kein currentScript. Der Code meldet seine Code-Id.
  if (e.id === 'A' && model.dupModule) return model.dupModule.survivor;
  if (e.id === 'A' && model.moduleRunsA) return model.moduleRunsA;
  return e.id;
}

interface Check {
  key: string;
  text: ReactNode;
  ok: boolean;
  detail?: string;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;
const list = (ids: string[]) => ids.join(' → ');

function evaluate(run: RunResult, model: Model, cfg: Cfg): Check[] {
  const seq = run.entries.filter((e) => e.k === 'run' || e.k === 'dcl' || e.k === 'load' || e.k === 'listener');
  const runs = seq.map((e, i) => ({ e, i, who: e.k === 'run' ? identify(e, model) : null }));
  const idx = (id: string) => runs.filter((r) => r.who === id).map((r) => r.i);
  const dclIdx = seq.findIndex((e) => e.k === 'dcl');
  const loadIdx = seq.findIndex((e) => e.k === 'load');
  const checks: Check[] = [];
  const items = model.items;
  const byCat = (c: Cat) => items.filter((x) => x.cat === c).sort((a, b) => a.doc - b.doc);

  // 1. Wer läuft, wer nicht
  const expectedRun = items.filter((x) => x.cat !== 'never');
  const never = byCat('never');
  const wrongCount = expectedRun.filter((x) => idx(x.id).length !== 1).map((x) => `${x.id} lief ${idx(x.id).length}×`);
  const ranAnyway = never.filter((x) => idx(x.id).length > 0).map((x) => `${x.id} lief trotzdem`);
  checks.push({
    key: 'count',
    text: (
      <>
        Jedes Skript läuft genau einmal{never.length > 0 ? <>, {never.map((x) => x.id).join(', ')} gar nicht</> : null}.
      </>
    ),
    ok: wrongCount.length === 0 && ranAnyway.length === 0,
    detail: [...wrongCount, ...ranAnyway].join(', '),
  });

  // 2. Parser-blockierend und inline klassisch: in Dokumentreihenfolge, während des Parsens
  const parse = byCat('blocking');
  if (parse.length > 0) {
    const pos = parse.map((x) => idx(x.id)[0] ?? -1);
    const ordered = pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1]));
    const states = parse.every((x) => {
      const r = runs.find((q) => q.who === x.id);
      return r && r.e.rs === 'loading' && !r.e.end;
    });
    const beforeDcl = dclIdx < 0 || pos.every((p) => p >= 0 && p < dclIdx);
    checks.push({
      key: 'parse',
      text: (
        <>
          Während des Parsens in Dokumentreihenfolge ({list(parse.map((x) => x.id))}): <C>readyState</C> ist{' '}
          <C>loading</C>, <C>#ende</C> gibt es noch nicht.
        </>
      ),
      ok: ordered && states && beforeDcl,
      detail: !ordered
        ? 'Reihenfolge weicht ab'
        : !states
          ? 'readyState oder #ende passt nicht'
          : !beforeDcl
            ? 'lief nach DOMContentLoaded'
            : undefined,
    });
  }

  // 3. defer und Module: nach dem Parsen, Dokumentreihenfolge, vor DOMContentLoaded
  const deferred = byCat('deferred');
  if (deferred.length > 0) {
    const pos = deferred.map((x) => idx(x.id)[0] ?? -1);
    const ordered = pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1]));
    const states = deferred.every((x) => {
      const r = runs.find((q) => q.who === x.id);
      return r && r.e.rs === 'interactive' && r.e.end && !r.e.dcl;
    });
    const afterParse = parse.every((x) => (idx(x.id)[0] ?? -1) < Math.min(...pos));
    const beforeDcl = dclIdx >= 0 && pos.every((p) => p >= 0 && p < dclIdx);
    checks.push({
      key: 'deferred',
      text: (
        <>
          Nach dem Parsen, in Dokumentreihenfolge ({list(deferred.map((x) => x.id))}), vor <C>DOMContentLoaded</C>:{' '}
          <C>readyState</C> ist <C>interactive</C>.
        </>
      ),
      ok: ordered && states && afterParse && beforeDcl,
      detail: !ordered
        ? 'Reihenfolge weicht ab'
        : !states
          ? 'readyState oder #ende passt nicht'
          : !afterParse
            ? 'lief vor einem parser-blockierenden Skript'
            : !beforeDcl
              ? 'lief nach DOMContentLoaded'
              : undefined,
    });
  }

  // 4. async und dynamisch: irgendwann bis load, nie readyState complete
  const loose = [...byCat('asap'), ...byCat('ordered')];
  if (loose.length > 0) {
    const okAll = loose.every((x) => {
      const r = runs.find((q) => q.who === x.id);
      if (!r) return false;
      if (loadIdx >= 0 && r.i > loadIdx) return false;
      if (r.e.rs === 'complete') return false;
      if (x.dynamic) {
        const ins = run.entries.findIndex((e) => e.k === 'insert' && e.id === x.id);
        const me = run.entries.indexOf(r.e);
        if (ins < 0 || me < ins) return false;
      }
      return true;
    });
    checks.push({
      key: 'loose',
      text: (
        <>
          {list(loose.map((x) => x.id))}: irgendwann vor <C>load</C>, nie mit <C>readyState</C> <C>complete</C>. Vor
          oder nach <C>DOMContentLoaded</C> ist offen.
        </>
      ),
      ok: okAll,
    });
  }

  // 5. async = false: Einfügereihenfolge
  const ord = byCat('ordered');
  if (ord.length > 1) {
    const pos = ord.map((x) => idx(x.id)[0] ?? -1);
    checks.push({
      key: 'ordered',
      text: (
        <>
          <C>async = false</C>: in Einfügereihenfolge ({list(ord.map((x) => x.id))}).
        </>
      ),
      ok: pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1])),
    });
  }

  // 6. currentScript und this
  const ran = runs.filter((r) => r.who && items.some((x) => x.id === r.who && x.cat !== 'never'));
  if (ran.length > 0) {
    const csOk = ran.every((r) => {
      const it = items.find((x) => x.id === r.who)!;
      return it.module ? r.e.cs === null : r.e.cs === it.id;
    });
    const thisOk = ran.every((r) => {
      const it = items.find((x) => x.id === r.who)!;
      return r.e.top === (it.module ? 'undefined' : 'window');
    });
    checks.push({
      key: 'cs',
      text: (
        <>
          <C>document.currentScript</C>: bei klassischen Skripten das eigene Element, bei Modulen <C>null</C>.
        </>
      ),
      ok: csOk,
    });
    checks.push({
      key: 'this',
      text: (
        <>
          <C>this</C> auf oberster Ebene: klassisch <C>window</C>, im Modul <C>undefined</C>.
        </>
      ),
      ok: thisOk,
    });
  }

  // 7. Listener
  if (cfg.listener) {
    const li = seq.findIndex((e) => e.k === 'listener');
    const e = li >= 0 ? seq[li] : null;
    const afterDeferred = deferred.every((x) => (idx(x.id)[0] ?? Infinity) < li);
    checks.push({
      key: 'listener',
      text: (
        <>
          Listener L: nach allen defer- und Modul-Skripten, <C>readyState</C> <C>interactive</C>, <C>currentScript</C>{' '}
          <C>null</C>.
        </>
      ),
      ok: !!e && li > dclIdx && afterDeferred && e.rs === 'interactive' && e.cs === null,
    });
  }

  // 8. Reihenfolge der Events
  checks.push({
    key: 'events',
    text: (
      <>
        <C>DOMContentLoaded</C> vor <C>load</C>.
      </>
    ),
    ok: dclIdx >= 0 && loadIdx > dclIdx,
  });
  return checks;
}

/** Reihenfolge als Text, z.B. „A → B → DCL → C → load“ */
function sequenceOf(run: RunResult, model: Model): string {
  return run.entries
    .filter((e) => e.k === 'run' || e.k === 'dcl' || e.k === 'load' || e.k === 'listener')
    .map((e) => (e.k === 'run' ? identify(e, model) : e.k === 'dcl' ? 'DCL' : e.k === 'listener' ? 'L' : 'load'))
    .join(' → ');
}

const cfgKeyOf = (c: Cfg) =>
  [
    c.count,
    ...c.scripts.slice(0, c.count).map((x) => `${x.mode}.${x.pos}`),
    c.inline,
    c.listener ? 'L' : '',
    c.sameUrl ? 'U' : '',
  ].join('|');

const BATCH = 5;
const TIMEOUT_MS = 4000;

/** Playground: In welcher Reihenfolge laufen Skripte wirklich? */
export default function ScriptOrderPlayground() {
  const [cfg, setCfg] = useState<Cfg>(() => cloneCfg(PRESETS[DEFAULT_PRESET].cfg));
  const [preset, setPreset] = useState<PresetId>(DEFAULT_PRESET);
  const [run, setRun] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [parentOrigin, setParentOrigin] = useState('');
  const [results, setResults] = useState<{ key: string; runs: RunResult[] }>({ key: '', runs: [] });
  const [batchLeft, setBatchLeft] = useState(0);
  const [ignored, setIgnored] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const pending = useRef<{ key: string; entries: Entry[]; done: boolean }>({ key: '', entries: [], done: false });
  const timer = useRef<number | undefined>(undefined);
  const batchRef = useRef(0);
  const setBatch = (n: number) => {
    batchRef.current = n;
    setBatchLeft(n);
  };

  const model = useMemo(() => buildModel(cfg), [cfg]);
  const cfgKey = cfgKeyOf(cfg);
  const frameKey = `${cfgKey}#${run}`;
  const runs = results.key === cfgKey ? results.runs : [];
  const latest = runs.length > 0 ? runs[runs.length - 1] : null;

  useEffect(() => {
    setMounted(true);
    setParentOrigin(window.location.origin);
  }, []);

  /** Einen Lauf abschließen (nach „done“ oder Zeitüberschreitung) */
  const commit = useCallback((key: string, complete: boolean) => {
    const p = pending.current;
    if (p.key !== key || p.done) return;
    p.done = true;
    window.clearTimeout(timer.current);
    const cfgPart = key.slice(0, key.lastIndexOf('#'));
    const result: RunResult = { entries: p.entries.slice(), complete };
    setResults((cur) =>
      cur.key === cfgPart ? { key: cfgPart, runs: [...cur.runs, result].slice(-20) } : { key: cfgPart, runs: [result] },
    );
    if (batchRef.current > 0) {
      // Nächsten Lauf der Serie starten
      batchRef.current -= 1;
      setBatchLeft(batchRef.current);
      setRun((r) => r + 1);
    }
  }, []);

  // Neues iframe: Messung vorbereiten, Zeitlimit setzen
  useEffect(() => {
    pending.current = { key: frameKey, entries: [], done: false };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(frameKey, false), TIMEOUT_MS);
    return () => window.clearTimeout(timer.current);
  }, [frameKey, commit]);

  // Nachrichten nur von genau diesem iframe annehmen
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as Record<string, unknown> | null;
      if (!data || typeof data !== 'object' || data.lab !== 'sl') return;
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) {
        setIgnored((n) => n + 1);
        return;
      }
      const key = frame.dataset.key ?? '';
      if (pending.current.key !== key) return;
      if (data.k === 'done') {
        commit(key, true);
        return;
      }
      const e = parseEntry(data);
      if (e && pending.current.entries.length < 60) pending.current.entries.push(e);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [commit]);

  const edit = (fn: (c: Cfg) => void) => {
    setCfg((c) => {
      const n = cloneCfg(c);
      fn(n);
      return n;
    });
    setPreset('custom');
    setBatch(0);
  };
  const choosePreset = (p: PresetId) => {
    setPreset(p);
    setBatch(0);
    if (p !== 'custom') setCfg(cloneCfg(PRESETS[p].cfg));
  };
  const reset = () => {
    setCfg(cloneCfg(PRESETS[DEFAULT_PRESET].cfg));
    setPreset(DEFAULT_PRESET);
    setBatch(0);
    setResults({ key: '', runs: [] });
    setRun((r) => r + 1);
    setIgnored(0);
  };
  const runBatch = () => {
    setBatch(BATCH - 1);
    setRun((r) => r + 1);
  };

  const checks = latest ? evaluate(latest, model, cfg) : [];
  const failed = checks.filter((c) => !c.ok);
  const allChecks = runs.map((r) => evaluate(r, model, cfg));
  const badRuns = allChecks.filter((cs) => cs.some((c) => !c.ok)).length;

  // Gemessene Reihenfolgen über alle Läufe
  const seqCounts = new Map<string, number>();
  for (const r of runs) {
    const sq = sequenceOf(r, model);
    seqCounts.set(sq, (seqCounts.get(sq) ?? 0) + 1);
  }

  const srcdoc = parentOrigin
    ? buildDoc(cfg, model, HELPER.replace('__PARENT_ORIGIN__', JSON.stringify(parentOrigin)))
    : '';
  const shownDoc = buildDoc(cfg, model, '/* Mess-Helfer, siehe zweiter Code-Block */');

  // Erwartung laut Spezifikation, nach Phasen
  const items = model.items;
  const byCat = (c: Cat) => items.filter((x) => x.cat === c).sort((a, b) => a.doc - b.doc);
  const phase = (title: string, its: Item[], note: string) =>
    its.length > 0 ? (
      <li className="sl-phase">
        <p className="sl-phase-head">
          {title} <span className="sl-phase-note">{note}</span>
        </p>
        <ul className="sl-phase-items">
          {its.map((x) => (
            <li key={x.id}>
              <span className="sl-chip">{x.id}</span> <span className="sl-kind">{x.kind}</span>
              <span className="sl-why">{x.why}</span>
            </li>
          ))}
        </ul>
      </li>
    ) : null;

  const expected = (
    <ol className="sl-phases" aria-label="Erwartung laut Spezifikation">
      {phase('1. Während des Parsens', byCat('blocking'), 'feste Reihenfolge')}
      {phase('2. Nach dem Parsen, vor DOMContentLoaded', byCat('deferred'), 'feste Reihenfolge')}
      <li className="sl-phase sl-phase-event">
        <p className="sl-phase-head">
          3. <C>DOMContentLoaded</C>
          {cfg.listener ? ', danach Listener L' : ''}
        </p>
      </li>
      {phase('Irgendwann vor load, auch schon vor 2. oder 3.', byCat('asap'), 'Reihenfolge offen')}
      {phase('Irgendwann vor load, untereinander geordnet', byCat('ordered'), 'Einfügereihenfolge')}
      <li className="sl-phase sl-phase-event">
        <p className="sl-phase-head">
          4. <C>load</C>
        </p>
      </li>
      {phase('Läuft nicht', byCat('never'), '')}
    </ol>
  );

  const measuredTable = latest ? (
    <div className="sl-scroll" tabIndex={0} role="region" aria-label="Messwerte des letzten Laufs">
      <table className="sl-table">
        <thead>
          <tr>
            <th scope="col">Nr.</th>
            <th scope="col">Was</th>
            <th scope="col">ms seit Start</th>
            <th scope="col">readyState</th>
            <th scope="col">#ende da?</th>
            <th scope="col">currentScript</th>
            <th scope="col">this</th>
          </tr>
        </thead>
        <tbody>
          {latest.entries.map((e, i) => (
            <tr key={i} className={`sl-row-${e.k}`}>
              <td>{i + 1}</td>
              <td>
                {e.k === 'run'
                  ? `Skript ${identify(e, model)}${e.id !== identify(e, model) ? ` (Code von ${e.id})` : ''}`
                  : e.k === 'insert'
                    ? `${e.id} eingefügt`
                    : e.k === 'listener'
                      ? 'Listener L'
                      : e.k === 'error'
                        ? `Fehler: ${e.id}`
                        : e.id}
              </td>
              <td className="sl-num">{e.t.toFixed(1)}</td>
              <td>{e.k === 'error' ? '–' : e.rs}</td>
              <td>{e.k === 'error' ? '–' : e.end ? 'ja' : 'nein'}</td>
              <td>{e.k === 'run' || e.k === 'listener' ? (e.cs === null ? 'null' : `<script> ${e.cs}`) : '–'}</td>
              <td>{e.k === 'run' ? e.top : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="sl-wait">Misst …</p>
  );

  const preview = (
    <div className="sl-stage">
      {mounted && parentOrigin ? (
        <iframe
          key={frameKey}
          ref={frameRef}
          data-key={frameKey}
          className="pg-frame sl-frame"
          title="Testdokument mit festen Skripten"
          sandbox="allow-scripts"
          srcDoc={srcdoc}
        />
      ) : (
        <p className="sl-wait">Labor wird vorbereitet …</p>
      )}
      <div className="sl-buttons">
        <button type="button" className="btn btn-ghost" onClick={() => setRun((r) => r + 1)} disabled={batchLeft > 0}>
          Neu laden und messen
        </button>
        <button type="button" className="btn btn-ghost" onClick={runBatch} disabled={batchLeft > 0}>
          {BATCH}× hintereinander messen
        </button>
      </div>
    </div>
  );

  const aside = (
    <div className="sl-results">
      <div className="sl-cols">
        <section className="sl-col" aria-labelledby="sl-exp-h">
          <h4 id="sl-exp-h" className="pg-sub">
            Laut Spezifikation
          </h4>
          {expected}
        </section>
        <section className="sl-col" aria-labelledby="sl-meas-h">
          <h4 id="sl-meas-h" className="pg-sub">
            Gemessen (letzter Lauf)
          </h4>
          {latest && (
            <p className="sl-seq">
              <strong>Reihenfolge:</strong> {sequenceOf(latest, model)}
            </p>
          )}
          {measuredTable}
          {latest && !latest.complete && (
            <p className="sl-diff">
              Der Lauf kam nicht bis zum Ende (keine Meldung nach {TIMEOUT_MS / 1000} s). Vermutlich wurde ein Skript
              nicht geladen.
            </p>
          )}
        </section>
      </div>
      <section aria-labelledby="sl-check-h">
        <h4 id="sl-check-h" className="pg-sub">
          Vergleich
        </h4>
        <p className="sl-summary" role="status">
          {!latest
            ? 'Misst …'
            : failed.length === 0
              ? `Alle ${checks.length} Prüfungen passen zur Spezifikation.`
              : `${failed.length} von ${checks.length} Prüfungen weichen ab.`}
        </p>
        <ul className="sl-checks">
          {checks.map((c) => (
            <li key={c.key} className={c.ok ? 'is-ok' : 'is-diff'}>
              <span className="sl-mark">{c.ok ? 'passt' : 'weicht ab'}</span>
              <span>
                {c.text}
                {!c.ok && c.detail ? <span className="sl-detail"> ({c.detail})</span> : null}
              </span>
            </li>
          ))}
        </ul>
        {failed.length > 0 && (
          <p className="sl-diff">
            <strong>Hinweis:</strong> Dein Browser weicht hier von der Erwartung ab. Das kann an einer Browser-Eigenheit
            liegen oder an einer Vereinfachung in dieser Demo.
          </p>
        )}
      </section>
      {runs.length > 1 && (
        <section aria-labelledby="sl-runs-h">
          <h4 id="sl-runs-h" className="pg-sub">
            Alle {runs.length} Läufe mit dieser Einstellung
          </h4>
          <ul className="sl-seqs">
            {[...seqCounts.entries()].map(([sq, n]) => (
              <li key={sq}>
                <span className="sl-num">{n}×</span> {sq}
              </li>
            ))}
          </ul>
          <p className="sl-hint">
            {seqCounts.size === 1
              ? 'Immer dieselbe Reihenfolge. Bei async ist das Zufall der Ladezeiten, keine Garantie.'
              : 'Verschiedene Reihenfolgen: Genau das erlaubt die Spezifikation bei async und per JS eingefügten Skripten.'}{' '}
            {badRuns > 0 ? `${badRuns} Lauf/Läufe mit Abweichung.` : 'Kein Lauf verletzt die Spezifikation.'}
          </p>
        </section>
      )}
      {ignored > 0 && (
        <p className="sl-hint">
          {ignored} Meldung(en) im richtigen Format, aber mit falschem <C>event.source</C> ignoriert (z.B. von einem
          alten iframe).
        </p>
      )}
    </div>
  );

  const scriptControls = (
    <fieldset className="pg-field sl-rows">
      <legend className="pg-field-head">Externe Skripte: Art und Position</legend>
      {LABELS.slice(0, cfg.count).map((l, i) => (
        <div key={l} className="sl-row">
          <span className="sl-chip" aria-hidden="true">
            {l}
          </span>
          <select
            className="pg-select"
            aria-label={`Art von Skript ${l}`}
            value={cfg.scripts[i].mode}
            onChange={(e) => {
              const v = e.target.value as Mode;
              edit((c) => (c.scripts[i].mode = v));
            }}
          >
            {MODE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <select
            className="pg-select"
            aria-label={`Position von Skript ${l}`}
            value={cfg.scripts[i].pos}
            onChange={(e) => {
              const v = e.target.value as Pos;
              edit((c) => (c.scripts[i].pos = v));
            }}
          >
            <option value="head">head</option>
            <option value="body">body</option>
          </select>
        </div>
      ))}
    </fieldset>
  );

  return (
    <Playground
      title="Ausführungsreihenfolge messen"
      previewLabel="Testdokument im iframe"
      task={
        <p>
          Wähle ein Szenario oder stelle bis zu vier Skripte selbst ein. Jede Änderung baut ein neues Testdokument.
          Jedes Skript meldet beim Ausführen <C>document.readyState</C>, ob <C>#ende</C> (das letzte Element) schon
          existiert, <C>document.currentScript</C>, <C>this</C> und die Zeit. Links steht, was die Spezifikation
          garantiert, rechts, was dein Browser tut. Bei async lohnt sich „{BATCH}× messen“.
        </p>
      }
      controls={
        <>
          <Select label="Szenario" value={preset} options={PRESET_OPTIONS} onChange={choosePreset} />
          <Segmented
            label="Anzahl externer Skripte"
            value={String(cfg.count) as '2' | '3' | '4'}
            options={[
              { value: '2', label: '2' },
              { value: '3', label: '3' },
              { value: '4', label: '4' },
            ]}
            onChange={(v) => edit((c) => (c.count = Number(v)))}
          />
          {scriptControls}
          <Select
            label="Inline-Skript I im body"
            value={cfg.inline}
            options={INLINE_OPTIONS}
            onChange={(v) => edit((c) => (c.inline = v))}
          />
          <Toggle
            label="DOMContentLoaded-Listener L"
            hint="Inline im head, meldet sich im Event"
            checked={cfg.listener}
            onChange={(v) => edit((c) => (c.listener = v))}
          />
          <Toggle
            label={`${LABELS[cfg.count - 1]} lädt dieselbe URL wie A`}
            hint="Klassisch: läuft zweimal. Modul: einmal."
            checked={cfg.sameUrl}
            onChange={(v) => edit((c) => (c.sameUrl = v))}
          />
        </>
      }
      preview={preview}
      aside={aside}
      code={[
        { lang: 'html', code: shownDoc, label: 'Testdokument (srcdoc)' },
        { lang: 'html', code: `<script>\n${HELPER}\n</script>`, label: 'Mess-Helfer im head (fest)' },
      ]}
      result={
        <p>
          {batchLeft > 0
            ? `Serie läuft, noch ${batchLeft} Lauf/Läufe …`
            : latest
              ? `Gemessen: ${sequenceOf(latest, model)}. DCL steht für DOMContentLoaded. ${
                  byCat('asap').length + byCat('ordered').length > 0
                    ? 'Wo async oder per JS eingefügte Skripte stehen, legt die Spezifikation nicht fest. Hier zählt nur: vor load.'
                    : 'Ohne async ist die Reihenfolge vollständig festgelegt.'
                }`
              : 'Misst …'}
        </p>
      }
      note={
        <>
          Echte Messung in deinem Browser: Das iframe hat <C>sandbox="allow-scripts"</C> ohne <C>allow-same-origin</C>,
          die Skripte sind feste <C>data:</C>-URLs und melden sich per <C>postMessage</C>. Die Zeiten zählen ab dem
          Start des Mess-Helfers im iframe. Die Ladezeiten sind winzig, weil nichts übers Netz geht. Wie sich langsame
          Downloads auswirken, zeigt die Simulation weiter unten.
        </>
      }
      onReset={reset}
    />
  );
}

// ---------- Skripte dieser Seite ----------

interface PageScripts {
  total: number;
  external: number;
  async: number;
  defer: number;
  module: number;
  nomodule: number;
  forceAsync: number;
  inlineClassic: number;
  dataBlocks: number;
  resources: number;
  blocking: number | null;
  nonBlocking: number | null;
}

function readPageScripts(): PageScripts {
  const all = Array.from(document.scripts);
  const jsType = (t: string) =>
    t === '' || /^(text|application)\/(x-)?(java|ecma)script$/i.test(t) || t === 'text/jscript';
  const ext = all.filter((x) => x.hasAttribute('src'));
  const inline = all.filter((x) => !x.hasAttribute('src'));
  const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  const scriptRes = res.filter((r) => r.initiatorType === 'script');
  const hasRbs = scriptRes.some((r) => 'renderBlockingStatus' in r);
  const rbs = (r: PerformanceResourceTiming) =>
    (r as PerformanceResourceTiming & { renderBlockingStatus?: string }).renderBlockingStatus;
  return {
    total: all.length,
    external: ext.length,
    async: ext.filter((x) => x.hasAttribute('async')).length,
    defer: ext.filter((x) => x.hasAttribute('defer') && !x.hasAttribute('async')).length,
    module: all.filter((x) => x.type === 'module').length,
    nomodule: all.filter((x) => x.hasAttribute('nomodule')).length,
    // async-Eigenschaft true ohne async-Attribut: „force async“, also per JS eingefügt
    forceAsync: ext.filter((x) => x.async && !x.hasAttribute('async')).length,
    inlineClassic: inline.filter((x) => jsType(x.type.trim())).length,
    dataBlocks: inline.filter((x) => !jsType(x.type.trim()) && x.type !== 'module').length,
    resources: scriptRes.length,
    blocking: hasRbs ? scriptRes.filter((r) => rbs(r) === 'blocking').length : null,
    nonBlocking: hasRbs ? scriptRes.filter((r) => rbs(r) === 'non-blocking').length : null,
  };
}

/** Liest die script-Elemente und Script-Ressourcen dieser Lektionsseite */
export function PageScriptsInspector() {
  const [data, setData] = useState<PageScripts | null>(null);
  useEffect(() => {
    setData(readPageScripts());
  }, []);
  const rows: { label: ReactNode; value: string; hint: string }[] = data
    ? [
        { label: <C>{'<script>'}-Elemente gesamt</C>, value: String(data.total), hint: 'document.scripts, jetzt' },
        { label: 'davon extern (src)', value: String(data.external), hint: 'hasAttribute("src")' },
        { label: 'mit async-Attribut', value: String(data.async), hint: 'aus dem HTML, parser-inserted' },
        {
          label: <>per JS eingefügt („force async“)</>,
          value: String(data.forceAsync),
          hint: '.async === true ohne Attribut',
        },
        { label: 'defer ohne async', value: String(data.defer), hint: 'hasAttribute("defer")' },
        { label: <C>type="module"</C>, value: String(data.module), hint: '' },
        { label: <C>nomodule</C>, value: String(data.nomodule), hint: 'wird in diesem Browser nicht ausgeführt' },
        {
          label: 'inline, klassisch',
          value: String(data.inlineClassic),
          hint: 'bei Next.js z.B. self.__next_f.push(…)',
        },
        { label: 'Datenblöcke (anderer type)', value: String(data.dataBlocks), hint: 'z.B. application/ld+json' },
        { label: 'Script-Ressourcen (Resource Timing)', value: String(data.resources), hint: 'initiatorType "script"' },
        {
          label: <C>renderBlockingStatus</C>,
          value:
            data.blocking === null
              ? 'nicht unterstützt'
              : `${data.blocking} blocking, ${data.nonBlocking} non-blocking`,
          hint: 'nur für die Script-Ressourcen',
        },
      ]
    : [];
  return (
    <section className="gb sl-page not-prose" aria-labelledby="sl-page-h" data-pagefind-ignore>
      <h3 id="sl-page-h" className="gb-title">
        Gemessen: die Skripte dieser Seite
      </h3>
      <p className="sl-page-intro">
        Diese Werte beschreiben <strong>diese Lektionsseite</strong>, wie Next.js sie gebaut hat. Im Dev-Server (
        <C>npm run dev</C>) sieht das anders aus als im statischen Export.
      </p>
      {data ? (
        <dl className="pg-computed">
          {rows.map((r, i) => (
            <div key={i}>
              <dt>{r.label}</dt>
              <dd>
                <span className="pg-num">{r.value}</span>
                {r.hint && <span className="pg-hint">{r.hint}</span>}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="sl-wait">Liest …</p>
      )}
      <button type="button" className="btn btn-ghost sl-page-btn" onClick={() => setData(readPageScripts())}>
        Neu lesen
      </button>
    </section>
  );
}
