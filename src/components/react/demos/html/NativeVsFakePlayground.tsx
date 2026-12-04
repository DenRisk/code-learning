'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import { getName, getRole } from '@/lib/a11y';
import '../../../../styles/demos/native-statt-js.css';

// Nativ gegen Nachbau (html/native-statt-js).
// Links in der Vorschau steht die native Variante (details/summary, popovertarget, commandfor + dialog).
// Sie funktioniert ohne jedes Skript: Das Vorschau-iframe hat sandbox="allow-same-origin" OHNE allow-scripts.
// Rechts steht ein Nachbau aus div-Elementen. Sein „Skript“ (Klick, ARIA-Zustand, Tastatur) führt die
// Lern-Seite selbst aus: festes Verhalten auf festen Elementen, kein eingegebener Code, kein eval.
// Gemessen werden echte Werte aus dem iframe: details.open, :popover-open, :modal, overlay, tabIndex,
// document.activeElement, elementFromPoint, focus()-Versuche und die Wirkung echter Tastendrücke.
// Nichts verlässt den Browser: kein fetch, kein Speichern.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

type Pattern = 'acc' | 'pop' | 'modal';
type Level = '0' | '1' | '2' | '3';
type Side = 'nat' | 'fake';
type Probe = 'Enter' | 'Space' | 'Escape' | 'outside';

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

const ITEMS: Record<Pattern, number> = { acc: 2, pop: 1, modal: 1 };

/* ------------------------------------------------------------------ */
/* Markup und CSS der Vorschau                                         */
/* ------------------------------------------------------------------ */

function fakeTriggerAttrs(pattern: Pattern, level: Level, n: number): string {
  if (level < '2') return '';
  if (pattern === 'modal') return ' role="button" tabindex="0" aria-haspopup="dialog"';
  return ` role="button" tabindex="0" aria-expanded="false" aria-controls="f${n}-p"`;
}

function fakeCloseAttrs(level: Level): string {
  return level >= '2' ? ' role="button" tabindex="0"' : '';
}

function buildHtml(pattern: Pattern, level: Level, exclusive: boolean): string {
  if (pattern === 'acc') {
    const name = exclusive ? ' name="faq"' : '';
    return `<div class="grid">
<section class="side" aria-labelledby="h-nat">
  <h2 id="h-nat">Nativ</h2>
  <details${name} id="n1-p">
    <summary id="n1-t">Versandkosten</summary>
    <p>Ab 50 Euro Bestellwert versenden wir kostenlos.</p>
  </details>
  <details${name} id="n2-p">
    <summary id="n2-t">Rückgabe</summary>
    <p>Du hast 30 Tage Rückgabefrist.</p>
  </details>
</section>
<section class="side" aria-labelledby="h-fake">
  <h2 id="h-fake">Nachbau</h2>
  <div class="f-item">
    <div class="f-head" id="f1-t"${fakeTriggerAttrs(pattern, level, 1)}>Versandkosten</div>
    <div class="f-panel" id="f1-p" hidden><p>Ab 50 Euro Bestellwert versenden wir kostenlos.</p></div>
  </div>
  <div class="f-item">
    <div class="f-head" id="f2-t"${fakeTriggerAttrs(pattern, level, 2)}>Rückgabe</div>
    <div class="f-panel" id="f2-p" hidden><p>Du hast 30 Tage Rückgabefrist.</p></div>
  </div>
</section>
</div>`;
  }
  if (pattern === 'pop') {
    return `<div class="grid">
<section class="side" aria-labelledby="h-nat">
  <h2 id="h-nat">Nativ</h2>
  <div class="clip">
    <button type="button" id="n1-t" popovertarget="n1-p">Hilfe</button>
    <div popover id="n1-p">
      <p>Pflichtfelder haben ein Sternchen.</p>
      <button type="button" id="n1-x" popovertarget="n1-p" popovertargetaction="hide">Schließen</button>
    </div>
  </div>
</section>
<section class="side" aria-labelledby="h-fake">
  <h2 id="h-fake">Nachbau</h2>
  <div class="clip">
    <div class="f-btn" id="f1-t"${fakeTriggerAttrs(pattern, level, 1)}>Hilfe</div>
    <div class="f-pop" id="f1-p" hidden>
      <p>Pflichtfelder haben ein Sternchen.</p>
      <div class="f-btn" id="f1-x"${fakeCloseAttrs(level)}>Schließen</div>
    </div>
  </div>
</section>
</div>`;
  }
  const dlgAttrs = level >= '2' ? ' role="dialog" aria-modal="true" aria-labelledby="f1-h"' : '';
  return `<div class="grid">
<section class="side" aria-labelledby="h-nat">
  <h2 id="h-nat">Nativ</h2>
  <button type="button" id="n1-t" commandfor="n1-p" command="show-modal">Entwurf löschen</button>
  <dialog id="n1-p" aria-labelledby="n1-h">
    <h3 id="n1-h">Wirklich löschen?</h3>
    <button type="button" id="n1-x" commandfor="n1-p" command="close">Abbrechen</button>
  </dialog>
</section>
<section class="side" aria-labelledby="h-fake">
  <h2 id="h-fake">Nachbau</h2>
  <div class="f-btn" id="f1-t"${fakeTriggerAttrs(pattern, level, 1)}>Entwurf löschen</div>
  <div class="f-overlay" id="f1-p" hidden>
    <div class="f-dlg" id="f1-d"${dlgAttrs}>
      <h3 id="f1-h">Wirklich löschen?</h3>
      <div class="f-btn" id="f1-x"${fakeCloseAttrs(level)}>Abbrechen</div>
    </div>
  </div>
</section>
</div>
<p class="bg"><button type="button" id="bg">Button im Hintergrund</button></p>`;
}

const CSS_BASE = `.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
@media (max-width:480px){.grid{grid-template-columns:1fr}}
.side{border:1px solid #d8cfe0;border-radius:10px;padding:8px 12px 12px;min-width:0}
.side>h2{margin:0 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#5b4a63}
h3{margin:0 0 10px;font-size:16px}
p{margin:6px 0}
button,.f-btn{font:inherit;display:inline-block;padding:4px 12px;border:1px solid #5b4a63;border-radius:6px;background:#f3eef7;color:#1e1226;cursor:pointer}
:focus-visible{outline:3px solid #c21366;outline-offset:2px}`;

const CSS_ACC = `
details,.f-item{margin:0 0 6px}
summary,.f-head{padding:6px 8px;border-radius:6px;background:#f3eef7;font-weight:600;cursor:pointer}
details>p,.f-panel>p{padding:0 8px}
.f-head::before{content:"\\25B8\\00A0"}
.f-head[data-open]::before{content:"\\25BE\\00A0"}`;

const CSS_POP = (clip: boolean) => `
body{padding-bottom:110px}
.clip{position:relative;height:56px;padding:8px;border:1px dashed #8a7895;border-radius:6px;overflow:${clip ? 'hidden' : 'visible'}}
[popover],.f-pop{width:180px;padding:8px 10px;border:1px solid #5b4a63;border-radius:8px;background:#fff;color:#1e1226;box-shadow:0 4px 14px rgb(30 18 38/.2)}
.f-pop{position:absolute;top:46px;left:8px;z-index:10}
/* Nativ: an den Auslöser andocken (implizite Anker-Referenz über popovertarget) */
@supports (position-area: bottom) {
  [popover]{inset:auto;margin:4px 0 0;position-area:bottom span-right}
}`;

const CSS_MODAL = `
.bg{margin:14px 0 0}
dialog,.f-dlg{max-width:240px;padding:14px 16px;border:1px solid #5b4a63;border-radius:10px;background:#fff;color:#1e1226}
dialog::backdrop{background:rgb(30 18 38/.45)}
.f-overlay{position:fixed;inset:0;background:rgb(30 18 38/.45)}
.f-overlay:not([hidden]){display:grid;place-items:center}`;

function buildCss(pattern: Pattern, clip: boolean): string {
  return CSS_BASE + (pattern === 'acc' ? CSS_ACC : pattern === 'pop' ? CSS_POP(clip) : CSS_MODAL);
}

/** Das Skript, das der Nachbau bräuchte. Die Lern-Seite führt genau dieses Verhalten aus. */
function buildJs(pattern: Pattern, level: Level): string {
  if (level === '0') return '// Kein Skript. Der Nachbau sieht aus wie das Original, tut aber nichts.';
  const L: string[] = [];
  const aria = level >= '2';
  const keys = level === '3';
  if (pattern === 'acc') {
    L.push("for (const head of document.querySelectorAll('.f-head')) {");
    L.push('  const panel = head.nextElementSibling;');
    L.push('  const toggle = () => {');
    L.push('    panel.hidden = !panel.hidden;');
    if (aria) L.push("    head.setAttribute('aria-expanded', String(!panel.hidden));");
    L.push('  };');
    L.push("  head.addEventListener('click', toggle);");
    if (keys) {
      L.push("  head.addEventListener('keydown', (e) => {");
      L.push("    if (e.key === 'Enter' || e.key === ' ') {");
      L.push('      e.preventDefault(); // Leertaste würde sonst scrollen');
      L.push('      toggle();');
      L.push('    }');
      L.push('  });');
    }
    L.push('}');
    L.push('// Fehlt weiter: eins öffnen schließt die anderen (name),');
    L.push('// Suche im Browser (Inhalt ist display: none)');
    return L.join('\n');
  }
  L.push("const trigger = document.getElementById('f1-t');");
  L.push("const layer = document.getElementById('f1-p');");
  L.push("const closer = document.getElementById('f1-x');");
  L.push('function setOpen(open) {');
  L.push('  layer.hidden = !open;');
  if (aria && pattern === 'pop') L.push("  trigger.setAttribute('aria-expanded', String(open));");
  if (keys && pattern === 'modal') L.push('  (open ? closer : trigger).focus(); // Fokus hinein und zurück');
  L.push('}');
  L.push("trigger.addEventListener('click', () => setOpen(layer.hidden));");
  L.push("closer.addEventListener('click', () => setOpen(false));");
  if (keys) {
    L.push('for (const el of [trigger, closer]) {');
    L.push("  el.addEventListener('keydown', (e) => {");
    L.push("    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }");
    L.push('  });');
    L.push('}');
    L.push("document.addEventListener('keydown', (e) => {");
    L.push("  if (e.key === 'Escape' && !layer.hidden) {");
    L.push('    setOpen(false);');
    if (pattern === 'pop') L.push('    trigger.focus();');
    L.push('  }');
    L.push('});');
  }
  if (pattern === 'pop') L.push('// Fehlt weiter: Top Layer, Klick daneben schließt');
  else L.push('// Fehlt weiter: Top Layer, Hintergrund sperren (inert), Fokus-Falle');
  return L.join('\n');
}

/* ------------------------------------------------------------------ */
/* Messen                                                              */
/* ------------------------------------------------------------------ */

interface Cell {
  text: string;
  /** true = gut, false = fehlt, null = neutral/noch offen */
  ok: boolean | null;
}
interface Row {
  label: string;
  hint?: string;
  nat: Cell;
  fake: Cell;
}

type ProbeResults = Record<Side, Partial<Record<Probe, boolean>>>;
const EMPTY_PROBES: ProbeResults = { nat: {}, fake: {} };

interface Extra {
  /** Fokus direkt nach dem Öffnen (nur Modal) */
  focusAfterOpen: Record<Side, string | null>;
  /** Ergebnis des focus()-Versuchs auf den Hintergrund-Button, während offen */
  bgFocus: Record<Side, boolean | null>;
  /** Fokuswechsel, während offen: innen / außen */
  focusMoves: Record<Side, { inside: number; outside: number }>;
  /** Auslöser hat Fokus per Tab bekommen */
  tabbed: Record<Side, boolean>;
  /** natives details ohne Klick/Taste geöffnet (vermutlich Suche im Browser) */
  openedBySearch: boolean;
}

const emptyExtra = (): Extra => ({
  focusAfterOpen: { nat: null, fake: null },
  bgFocus: { nat: null, fake: null },
  focusMoves: { nat: { inside: 0, outside: 0 }, fake: { inside: 0, outside: 0 } },
  tabbed: { nat: false, fake: false },
  openedBySearch: false,
});

/** Kurzbeschreibung eines Elements */
function desc(el: El): string {
  if (!el) return 'null';
  const tag = String(el.localName ?? '');
  if (tag === 'body') return 'body';
  const text = String(el.textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (tag === 'dialog') return 'dialog';
  if (tag === 'details') return 'details';
  return text ? `${tag} „${text.slice(0, 26)}“` : tag;
}

const sideOf = (el: El): Side | null => {
  const id: string = el?.id ?? '';
  if (/^n\d/.test(id)) return 'nat';
  if (/^f\d/.test(id)) return 'fake';
  return null;
};

function isOpen(doc: Document, pattern: Pattern, side: Side, n: number): boolean {
  const p: El = doc.getElementById(`${side === 'nat' ? 'n' : 'f'}${n}-p`);
  if (!p) return false;
  if (side === 'fake') return !p.hidden;
  if (pattern === 'acc') return Boolean(p.open);
  if (pattern === 'pop') {
    try {
      return p.matches(':popover-open');
    } catch {
      return false;
    }
  }
  return Boolean(p.open);
}

function openKey(doc: Document, pattern: Pattern, side: Side): string {
  const out: string[] = [];
  for (let n = 1; n <= ITEMS[pattern]; n++) out.push(isOpen(doc, pattern, side, n) ? '1' : '0');
  return out.join('');
}

const yes = (text: string): Cell => ({ text, ok: true });
const no = (text: string): Cell => ({ text, ok: false });
const neutral = (text: string): Cell => ({ text, ok: null });

function roleCell(el: El): Cell {
  if (!el) return neutral('–');
  const role = getRole(el);
  const { name } = getName(el);
  const text = `${role}${name ? `, „${name}“` : ', kein Name'}`;
  return role === 'generic' || !name ? no(text) : yes(text);
}

function probeCell(results: ProbeResults, side: Side, probe: Probe, reachable: boolean): Cell {
  const r = results[side][probe];
  if (r === undefined) return reachable ? neutral('noch nicht getestet') : no('nicht erreichbar');
  return r ? yes('ja (gemessen)') : no('nein (gemessen)');
}

function computeRows(doc: Document, pattern: Pattern, results: ProbeResults, extra: Extra, exclusive: boolean): Row[] {
  const win = doc.defaultView;
  const nt: El = doc.getElementById('n1-t');
  const ft: El = doc.getElementById('f1-t');
  if (!nt || !ft || !win) return [];
  const rows: Row[] = [];

  rows.push({
    label: 'Auslöser',
    nat: neutral(`<${nt.localName}>`),
    fake: neutral(`<${ft.localName}>`),
  });

  const tabCell = (el: El, side: Side): Cell => {
    if (el.tabIndex < 0) return no(`nein (tabIndex ${el.tabIndex})`);
    if (extra.tabbed[side]) return yes(`ja (gemessen, tabIndex ${el.tabIndex})`);
    return neutral(`tabIndex ${el.tabIndex}, Tab noch nicht getestet`);
  };
  rows.push({
    label: 'per Tab erreichbar',
    hint: 'tabIndex-Property, dazu dein echter Tab-Druck',
    nat: tabCell(nt, 'nat'),
    fake: tabCell(ft, 'fake'),
  });
  rows.push({ label: 'Rolle, Name des Auslösers', hint: 'vereinfacht berechnet', nat: roleCell(nt), fake: roleCell(ft) });

  if (pattern === 'acc' || pattern === 'pop') {
    const natOpen = isOpen(doc, pattern, 'nat', 1);
    const fakeOpen = isOpen(doc, pattern, 'fake', 1);
    const natState = natOpen ? 'ausgeklappt' : 'eingeklappt';
    const src = pattern === 'acc' ? 'aus details.open' : 'aus :popover-open';
    const ae = ft.getAttribute('aria-expanded');
    let fakeCell: Cell;
    if (ae === null) fakeCell = no('keiner (kein aria-expanded)');
    else if ((ae === 'true') === fakeOpen) fakeCell = yes(`aria-expanded="${ae}"`);
    else fakeCell = no(`aria-expanded="${ae}", passt nicht`);
    rows.push({
      label: 'Zustand für Hilfstechnik (Element 1)',
      hint: 'nativ laut HTML-AAM abgeleitet, Nachbau aus dem Attribut',
      nat: yes(`${natState} (${src})`),
      fake: fakeCell,
    });
  }

  const reachN = nt.tabIndex >= 0;
  const reachF = ft.tabIndex >= 0;
  rows.push({ label: 'Enter am Auslöser wirkt', nat: probeCell(results, 'nat', 'Enter', reachN), fake: probeCell(results, 'fake', 'Enter', reachF) });
  rows.push({ label: 'Leertaste am Auslöser wirkt', nat: probeCell(results, 'nat', 'Space', reachN), fake: probeCell(results, 'fake', 'Space', reachF) });

  if (pattern === 'acc') {
    const state = (side: Side) =>
      [1, 2].map((n) => `${n}: ${isOpen(doc, pattern, side, n) ? 'offen' : 'zu'}`).join(', ');
    rows.push({
      label: 'offen',
      hint: 'details.open bzw. panel.hidden',
      nat: neutral(state('nat')),
      fake: neutral(state('fake')),
    });
    if (exclusive) {
      const countN = [1, 2].filter((n) => isOpen(doc, pattern, 'nat', n)).length;
      const countF = [1, 2].filter((n) => isOpen(doc, pattern, 'fake', n)).length;
      rows.push({
        label: 'höchstens eins offen',
        hint: 'nativ über name="faq"',
        nat: countN <= 1 ? yes(`ja (${countN} offen)`) : no(`nein (${countN} offen)`),
        fake: countF <= 1 ? neutral(`${countF} offen, öffne beide`) : no(`nein (${countF} offen)`),
      });
    }
    const closedN = [1, 2].find((n) => !isOpen(doc, pattern, 'nat', n));
    const closedF = [1, 2].find((n) => !isOpen(doc, pattern, 'fake', n));
    let natCv = '–';
    if (closedN) {
      try {
        natCv = win.getComputedStyle(doc.getElementById(`n${closedN}-p`) as Element, '::details-content').contentVisibility || '–';
      } catch {
        natCv = '–';
      }
    }
    const fakeDisplay = closedF ? win.getComputedStyle(doc.getElementById(`f${closedF}-p`) as Element).display : '–';
    rows.push({
      label: 'zugeklappter Inhalt',
      hint: 'nativ: ::details-content, Nachbau: das Panel',
      nat: !closedN
        ? neutral('alles offen')
        : natCv === 'hidden'
          ? yes(`content-visibility: hidden${extra.openedBySearch ? ', per Suche geöffnet (gemessen)' : ''}`)
          : neutral(`content-visibility: ${natCv}`),
      fake: !closedF ? neutral('alles offen') : fakeDisplay === 'none' ? no('display: none') : neutral(`display: ${fakeDisplay}`),
    });
  }

  if (pattern === 'pop') {
    const np: El = doc.getElementById('n1-p');
    const fp: El = doc.getElementById('f1-p');
    const natOpen = isOpen(doc, pattern, 'nat', 1);
    const fakeOpen = isOpen(doc, pattern, 'fake', 1);
    rows.push({
      label: "offen (matches(':popover-open'))",
      nat: neutral(String(natOpen)),
      fake: neutral(`${String(fp.matches(':popover-open'))}, hidden: ${String(fp.hidden)}`),
    });
    const ov = (el: El) => win.getComputedStyle(el).getPropertyValue('overlay') || 'nicht unterstützt';
    rows.push({
      label: 'Top Layer (overlay, berechnet)',
      nat: natOpen ? (ov(np) === 'auto' ? yes('auto') : neutral(ov(np))) : neutral(`${ov(np)} (zu)`),
      fake: fakeOpen ? no(ov(fp)) : neutral(`${ov(fp)} (zu)`),
    });
    const clipCell = (open: boolean, pop: El): Cell => {
      if (!open) return neutral('– (zu)');
      const box = pop.parentElement?.closest('.clip') ?? doc.querySelector('.clip');
      const r = pop.getBoundingClientRect();
      const c = box.getBoundingClientRect();
      // Ein Punkt im Popover, aber unterhalb des Containers: Was trifft der Browser dort?
      const y = Math.max(r.top, c.bottom) + Math.min(10, Math.max(1, (r.bottom - Math.max(r.top, c.bottom)) / 2));
      if (y >= r.bottom || r.bottom <= c.bottom) return neutral('liegt ganz im Container');
      const x = r.left + Math.min(12, r.width / 2);
      const hit: El = doc.elementFromPoint(x, y);
      const visible = Boolean(hit && (hit === pop || pop.contains(hit)));
      return visible ? yes('nein, ragt sichtbar heraus') : no('ja (elementFromPoint trifft etwas anderes)');
    };
    rows.push({
      label: 'vom Container abgeschnitten',
      hint: 'Treffertest unterhalb des Containers',
      nat: clipCell(natOpen, np),
      fake: clipCell(fakeOpen, fp),
    });
    rows.push({
      label: 'Esc schließt',
      nat: probeCell(results, 'nat', 'Escape', true),
      fake: probeCell(results, 'fake', 'Escape', true),
    });
    rows.push({
      label: 'Klick daneben schließt',
      nat: probeCell(results, 'nat', 'outside', true),
      fake: probeCell(results, 'fake', 'outside', true),
    });
  }

  if (pattern === 'modal') {
    const nd: El = doc.getElementById('n1-p');
    const fd: El = doc.getElementById('f1-d');
    const fo: El = doc.getElementById('f1-p');
    rows.push({ label: 'Rolle, Name des Dialogs', hint: 'vereinfacht berechnet', nat: roleCell(nd), fake: roleCell(fd) });
    const natModal = nd.matches(':modal');
    rows.push({
      label: "offen / matches(':modal')",
      nat: nd.open ? (natModal ? yes('offen / true') : neutral(`offen / ${natModal}`)) : neutral('zu / false'),
      fake: !fo.hidden ? no(`offen / ${String(fd.matches(':modal'))}`) : neutral(`zu / ${String(fd.matches(':modal'))}`),
    });
    const focusCell = (side: Side): Cell => {
      const v = extra.focusAfterOpen[side];
      if (v === null) return neutral('noch nicht geöffnet');
      const inside = side === 'nat' ? /^button „Abbrechen“$/.test(v) || v === 'dialog' : /„Abbrechen“$/.test(v);
      return inside ? yes(v) : no(v);
    };
    rows.push({ label: 'Fokus nach dem Öffnen', hint: 'document.activeElement', nat: focusCell('nat'), fake: focusCell('fake') });
    const bgCell = (side: Side): Cell => {
      const v = extra.bgFocus[side];
      if (v === null) return neutral('noch nicht geöffnet');
      return v ? no('ja, focus() klappt') : yes('nein (inert)');
    };
    rows.push({
      label: 'Hintergrund-Button per focus() erreichbar',
      hint: 'Versuch während der Dialog offen ist',
      nat: bgCell('nat'),
      fake: bgCell('fake'),
    });
    const movesCell = (side: Side): Cell => {
      const m = extra.focusMoves[side];
      if (m.inside + m.outside === 0) return neutral('noch nicht getestet');
      return m.outside > 0 ? no(`ja (${m.outside}× außerhalb)`) : yes(`nein (${m.inside}× im Dialog)`);
    };
    rows.push({ label: 'Tab verlässt den offenen Dialog', hint: 'echte Fokuswechsel per focusin', nat: movesCell('nat'), fake: movesCell('fake') });
    rows.push({
      label: 'Esc schließt',
      nat: probeCell(results, 'nat', 'Escape', true),
      fake: probeCell(results, 'fake', 'Escape', true),
    });
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Komponente                                                          */
/* ------------------------------------------------------------------ */

interface LogEntry {
  id: number;
  text: string;
}

const PATTERN_LABEL: Record<Pattern, string> = { acc: 'Akkordeon', pop: 'Popover', modal: 'Modaler Dialog' };

export default function NativeVsFakePlayground() {
  const [pattern, setPattern] = useState<Pattern>('acc');
  const [level, setLevel] = useState<Level>('1');
  const [exclusive, setExclusive] = useState(true);
  const [clip, setClip] = useState(true);
  const [rows, setRows] = useState<Row[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);

  const html = buildHtml(pattern, level, exclusive);
  const css = buildCss(pattern, clip);
  const js = buildJs(pattern, level);

  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const cfg = useRef({ pattern, level, exclusive });
  cfg.current = { pattern, level, exclusive };
  const probes = useRef<ProbeResults>(EMPTY_PROBES);
  const extra = useRef<Extra>(emptyExtra());
  const lastInput = useRef(0);
  const lastTab = useRef(0);
  const logId = useRef(0);
  const pending = useRef<{ probe: Probe; side: Side; before: string }[]>([]);
  const outsidePending = useRef<{ side: Side; before: string }[]>([]);
  /** true, solange die Lern-Seite selbst focus() aufruft */
  const testing = useRef(false);

  const add = useCallback((text: string) => {
    logId.current += 1;
    const id = logId.current;
    setLog((l) => [...l, { id, text }].slice(-6));
  }, []);

  const measure = useCallback(() => {
    const doc = docRef.current;
    if (!doc) return;
    const { pattern: p, exclusive: ex } = cfg.current;
    setRows(computeRows(doc, p, probes.current, extra.current, ex));
  }, []);

  /** Versucht, den Hintergrund-Button zu fokussieren, und stellt den Fokus danach wieder her */
  const testBackground = useCallback(
    (side: Side) => {
      const doc = docRef.current;
      if (!doc) return;
      const bg: El = doc.getElementById('bg');
      if (!bg) return;
      const frame = doc.defaultView?.frameElement as HTMLElement | null;
      const outerPrev = document.activeElement as HTMLElement | null;
      const prev: El = doc.activeElement;
      testing.current = true;
      bg.focus({ preventScroll: true });
      const ok = doc.activeElement === bg;
      if (ok) {
        if (prev && prev !== doc.body) prev.focus({ preventScroll: true });
        else {
          // Vorher lag der Fokus auf body (Klick auf ein div). Damit der nächste Tab dort weitergeht,
          // wo geklickt wurde, setzt die Demo den Startpunkt kurz auf den Auslöser und löst ihn wieder.
          const anchor: El = doc.getElementById(side === 'fake' ? 'f1-t' : 'n1-t');
          const had = anchor?.hasAttribute('tabindex');
          if (anchor && !had) anchor.setAttribute('tabindex', '-1');
          anchor?.focus({ preventScroll: true });
          anchor?.blur();
          if (anchor && !had) anchor.removeAttribute('tabindex');
        }
      }
      testing.current = false;
      if (outerPrev && outerPrev !== frame && outerPrev !== document.body) outerPrev.focus({ preventScroll: true });
      extra.current.bgFocus[side] = ok;
    },
    [],
  );

  /** Das simulierte Skript des Nachbaus: öffnen oder schließen */
  const fakeSet = useCallback(
    (n: number, open: boolean, how: string) => {
      const doc = docRef.current;
      if (!doc) return;
      const { pattern: p, level: lv } = cfg.current;
      const panel: El = doc.getElementById(`f${n}-p`);
      const trig: El = doc.getElementById(`f${n}-t`);
      if (!panel || !trig || panel.hidden === !open) return;
      panel.hidden = !open;
      trig.toggleAttribute('data-open', open);
      if (lv >= '2' && p !== 'modal') trig.setAttribute('aria-expanded', String(open));
      if (p === 'modal' && open) {
        extra.current.focusMoves.fake = { inside: 0, outside: 0 };
        if (lv === '3') doc.getElementById('f1-x')?.focus({ preventScroll: true });
        extra.current.focusAfterOpen.fake = desc(doc.activeElement);
        testBackground('fake');
      }
      if (p === 'modal' && !open && lv === '3') trig.focus({ preventScroll: true });
      add(`Nachbau ${n}: ${open ? 'geöffnet' : 'geschlossen'} (${how}, Skript der Lern-Seite)`);
    },
    [add, testBackground],
  );

  const finishProbes = useCallback(() => {
    const doc = docRef.current;
    const list = pending.current;
    pending.current = [];
    if (!doc || list.length === 0) return;
    const p = cfg.current.pattern;
    const next: ProbeResults = { nat: { ...probes.current.nat }, fake: { ...probes.current.fake } };
    for (const pr of list) {
      const after = openKey(doc, p, pr.side);
      const worked = pr.probe === 'Escape' ? pr.before.includes('1') && after !== pr.before : after !== pr.before;
      next[pr.side][pr.probe] = worked;
      const name = pr.probe === 'Space' ? 'Leertaste' : pr.probe === 'Escape' ? 'Esc' : 'Enter';
      add(`${name} → ${pr.side === 'nat' ? 'nativ' : 'Nachbau'}: ${worked ? 'Zustand hat sich geändert' : 'nichts passiert'}`);
    }
    probes.current = next;
    measure();
  }, [add, measure]);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);

        doc.addEventListener(
          'click',
          (e) => {
            if (testing.current) return;
            lastInput.current = performance.now();
            const t: El = e.target;
            const { level: lv } = cfg.current;
            const trig: El = t?.closest?.('[id^="f"][id$="-t"]');
            const closer: El = t?.closest?.('#f1-x');
            if (lv >= '1' && trig) {
              const n = Number(trig.id.slice(1, 2));
              const panel: El = doc.getElementById(`f${n}-p`);
              fakeSet(n, Boolean(panel?.hidden), e.detail === 0 ? 'click ohne Maus' : 'Klick');
            } else if (lv >= '1' && closer) {
              fakeSet(1, false, 'Klick auf Schließen');
            } else if (trig || closer) {
              add('Klick auf den Nachbau: kein Skript, nichts passiert');
            }
            measure();
          },
          true,
        );

        doc.addEventListener(
          'keydown',
          (e) => {
            lastInput.current = performance.now();
            if (e.key === 'Tab') lastTab.current = performance.now();
            const { pattern: p, level: lv } = cfg.current;
            const t: El = e.target;
            const side = sideOf(t);
            const isTrigger = typeof t?.id === 'string' && /-t$/.test(t.id);
            const isFakeBtn = side === 'fake' && (isTrigger || t.id === 'f1-x');
            if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
              if (side && isTrigger) {
                pending.current.push({ probe: e.key === ' ' ? 'Space' : 'Enter', side, before: openKey(doc, p, side) });
              }
              if (isFakeBtn) {
                // Leertaste würde sonst die Seite scrollen
                if (e.key === ' ') e.preventDefault();
                if (lv === '3') {
                  e.preventDefault();
                  if (t.id === 'f1-x') fakeSet(1, false, `${e.key === ' ' ? 'Leertaste' : 'Enter'} auf Schließen`);
                  else {
                    const n = Number(t.id.slice(1, 2));
                    const panel: El = doc.getElementById(`f${n}-p`);
                    fakeSet(n, Boolean(panel?.hidden), e.key === ' ' ? 'Leertaste' : 'Enter');
                  }
                }
              }
            }
            if (e.key === 'Escape' && !e.repeat) {
              for (const s of ['nat', 'fake'] as Side[]) {
                const before = openKey(doc, p, s);
                if (before.includes('1') && p !== 'acc') pending.current.push({ probe: 'Escape', side: s, before });
              }
              if (lv === '3' && p !== 'acc' && isOpen(doc, p, 'fake', 1)) {
                fakeSet(1, false, 'Esc');
                if (p === 'pop') doc.getElementById('f1-t')?.focus({ preventScroll: true });
              }
            }
          },
          true,
        );

        doc.addEventListener(
          'keyup',
          (e) => {
            if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
            // Kurz warten: Leertaste löst erst nach keyup aus, toggle kommt als Task
            window.setTimeout(finishProbes, 120);
          },
          true,
        );

        doc.addEventListener(
          'pointerdown',
          (e) => {
            lastInput.current = performance.now();
            if (cfg.current.pattern !== 'pop') return;
            const t: El = e.target;
            const list: { side: Side; before: string }[] = [];
            for (const s of ['nat', 'fake'] as Side[]) {
              const pre = s === 'nat' ? 'n' : 'f';
              const pop: El = doc.getElementById(`${pre}1-p`);
              const trig: El = doc.getElementById(`${pre}1-t`);
              if (!isOpen(doc, 'pop', s, 1)) continue;
              if (pop?.contains(t) || trig?.contains(t)) continue;
              list.push({ side: s, before: '1' });
            }
            outsidePending.current = list;
          },
          true,
        );

        doc.addEventListener(
          'pointerup',
          () => {
            const list = outsidePending.current;
            outsidePending.current = [];
            if (list.length === 0) return;
            window.setTimeout(() => {
              const next: ProbeResults = { nat: { ...probes.current.nat }, fake: { ...probes.current.fake } };
              for (const it of list) {
                const closed = !isOpen(doc, 'pop', it.side, 1);
                next[it.side].outside = closed;
                add(`Klick daneben → ${it.side === 'nat' ? 'nativ' : 'Nachbau'}: ${closed ? 'geschlossen' : 'bleibt offen'}`);
              }
              probes.current = next;
              measure();
            }, 120);
          },
          true,
        );

        doc.addEventListener(
          'focusin',
          (e) => {
            if (testing.current) return;
            const t: El = e.target;
            const { pattern: p } = cfg.current;
            const side = sideOf(t);
            if (side && /-t$/.test(t.id ?? '') && performance.now() - lastTab.current < 400) {
              extra.current.tabbed[side] = true;
            }
            if (p === 'modal') {
              for (const s of ['nat', 'fake'] as Side[]) {
                if (!isOpen(doc, p, s, 1)) continue;
                const box: El = doc.getElementById(s === 'nat' ? 'n1-p' : 'f1-d');
                if (box?.contains(t)) extra.current.focusMoves[s].inside += 1;
                else {
                  extra.current.focusMoves[s].outside += 1;
                  add(`Fokus liegt hinter dem ${s === 'nat' ? 'nativen Dialog' : 'Nachbau-Overlay'}: ${desc(t)}`);
                }
              }
            }
            measure();
          },
          true,
        );

        // toggle bubbelt nicht, die Capture-Phase am Dokument sieht es trotzdem
        doc.addEventListener(
          'toggle',
          (e) => {
            const t: El = e.target;
            const ev = e as Event & { newState?: string };
            const { pattern: p } = cfg.current;
            const quiet = performance.now() - lastInput.current > 600;
            if (p === 'acc' && ev.newState === 'open' && quiet) {
              extra.current.openedBySearch = true;
              add(`toggle an ${t.id}: geöffnet ohne Klick und ohne Taste, vermutlich durch die Suche im Browser`);
            } else {
              add(`toggle an <${t.localName}> ${t.id}: ${ev.newState ?? (t.open ? 'open' : 'closed')}`);
            }
            if (p === 'modal' && t.id === 'n1-p' && ev.newState === 'open') {
              extra.current.focusMoves.nat = { inside: 0, outside: 0 };
              extra.current.focusAfterOpen.nat = desc(doc.activeElement);
              testBackground('nat');
            }
            measure();
          },
          true,
        );
      }
      measure();
    },
    [add, fakeSet, finishProbes, measure, testBackground],
  );

  // Neues Markup oder neue Stufe: alte Messungen gelten nicht mehr.
  // Stufe 2 und 3 haben dasselbe Markup, deshalb hängt das auch an level und misst selbst neu.
  useEffect(() => {
    probes.current = { nat: {}, fake: {} };
    extra.current = emptyExtra();
    pending.current = [];
    outsidePending.current = [];
    setLog([]);
    const timer = window.setTimeout(measure, 0);
    return () => window.clearTimeout(timer);
  }, [html, level, measure]);

  const reset = () => {
    setPattern('acc');
    setLevel('1');
    setExclusive(true);
    setClip(true);
  };

  const missing = rows.filter((r) => r.nat.ok === true && r.fake.ok === false).map((r) => r.label);
  const fakeOnly = rows.filter((r) => r.nat.ok === null && r.fake.ok === false).map((r) => r.label);
  const open = rows.filter((r) => r.nat.ok === null || r.fake.ok === null).filter((r) => /getestet/.test(r.nat.text + r.fake.text));

  const flag = (c: Cell) => (
    <span className={`nsj-cell ${c.ok === true ? 'nsj-yes' : c.ok === false ? 'nsj-no' : 'nsj-open'}`}>{c.text}</span>
  );

  const task: Record<Pattern, ReactNode> = {
    acc: (
      <p>
        Klick in die Vorschau. Geh mit <kbd>Tab</kbd> durch beide Seiten und drück auf jedem Auslöser <kbd>Enter</kbd> und die{' '}
        <kbd>Leertaste</kbd>. Öffne zwei Einträge. Dann such mit <kbd>Strg</kbd>+<kbd>F</kbd> nach „Rückgabefrist“: Welche
        Seite klappt auf?
      </p>
    ),
    pop: (
      <p>
        Öffne beide Popovers mit Maus und Tastatur. Drück <kbd>Esc</kbd>, klick daneben, schalte den Container auf{' '}
        <C>overflow: visible</C>. Die Tabelle zeigt, was der Browser misst.
      </p>
    ),
    modal: (
      <p>
        Öffne beide Dialoge. Drück danach mehrmals <kbd>Tab</kbd> und <kbd>Esc</kbd>. Die Lern-Seite versucht beim Öffnen,
        den Button im Hintergrund zu fokussieren.
      </p>
    ),
  };

  return (
    <Playground
      title="Nativ gegen Nachbau"
      task={task[pattern]}
      controls={
        <>
          <Segmented
            label="Muster"
            value={pattern}
            options={[
              { value: 'acc', label: 'Akkordeon' },
              { value: 'pop', label: 'Popover' },
              { value: 'modal', label: 'Modal' },
            ]}
            onChange={setPattern}
          />
          <Segmented
            label="Nachbau-Stufe"
            value={level}
            options={[
              { value: '0', label: 'nur div' },
              { value: '1', label: '+ Klick' },
              { value: '2', label: '+ ARIA' },
              { value: '3', label: '+ Tasten' },
            ]}
            onChange={setLevel}
          />
          {pattern === 'acc' && (
            <Toggle label='name="faq" an den details' hint="nur eins offen, ohne Skript" checked={exclusive} onChange={setExclusive} />
          )}
          {pattern === 'pop' && (
            <Toggle label="Container mit overflow: hidden" hint="beide Popovers stecken darin" checked={clip} onChange={setClip} />
          )}
        </>
      }
      preview={<LivePreview title={`Vorschau: ${PATTERN_LABEL[pattern]} nativ und nachgebaut`} html={html} css={css} minHeight={pattern === 'acc' ? 230 : 200} onRender={onRender} />}
      aside={
        <div className="nsj-measure">
          <h4 className="pg-sub" id="nsj-table-h">
            Live aus der Vorschau gelesen
          </h4>
          <div className="nsj-table-wrap" tabIndex={0} role="region" aria-labelledby="nsj-table-h">
            <table className="nsj-table">
              <thead>
                <tr>
                  <th scope="col">Messung</th>
                  <th scope="col">Nativ</th>
                  <th scope="col">Nachbau</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">
                      {r.label}
                      {r.hint && <span className="nsj-hint">{r.hint}</span>}
                    </th>
                    <td>{flag(r.nat)}</td>
                    <td>{flag(r.fake)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="nsj-log" aria-live="polite">
            <h4 className="pg-sub">Protokoll</h4>
            {log.length > 0 ? (
              <ol>
                {log.map((l) => (
                  <li key={l.id}>{l.text}</li>
                ))}
              </ol>
            ) : (
              <p className="nsj-empty">Noch nichts passiert. Klick in die Vorschau oder drück dort Tab.</p>
            )}
          </div>
          <CodeView code={js} lang="text" label="Skript, das der Nachbau auf dieser Stufe braucht" />
        </div>
      }
      result={
        <div className="nsj-result">
          {missing.length > 0 ? (
            <p>
              <strong>Gemessen fehlt dem Nachbau gerade:</strong> {missing.join(', ')}.
            </p>
          ) : (
            fakeOnly.length === 0 && (
              <p>Bisher misst die Tabelle keinen Unterschied, bei dem der Nachbau schlechter ist. Teste die offenen Zeilen.</p>
            )
          )}
          {fakeOnly.length > 0 && (
            <p>
              <strong>Beim Nachbau gemessen, nativ noch nicht geprüft:</strong> {fakeOnly.join(', ')}. Probier dasselbe links.
            </p>
          )}
          {open.length > 0 && (
            <p>
              Noch offen: {open.map((r) => r.label).join(', ')}. Diese Zeilen füllen sich erst durch deine Klicks und
              Tasten.
            </p>
          )}
          {level === '0' && <p>Stufe „nur div“: Der Nachbau sieht aus wie das Original. Ohne Skript tut er nichts.</p>}
          {level === '2' && (
            <p>
              Mit <C>role</C>, <C>tabindex</C> und <C>aria-*</C> stimmen Rolle und Tab-Reihenfolge. <kbd>Enter</kbd> und{' '}
              <kbd>Leertaste</kbd> tun trotzdem nichts: ARIA ändert nur die Semantik, nicht das Verhalten.
            </p>
          )}
          {pattern === 'acc' && (
            <p>
              Geschlossene <C>details</C> verstecken ihren Inhalt laut Spezifikation mit <C>content-visibility: hidden</C>. Die
              Suche im Browser kann ihn finden und klappt auf. Das <C>display: none</C> des Nachbaus findet sie nicht.
            </p>
          )}
          {pattern === 'modal' && (
            <p>
              Mehr zu <C>showModal()</C>, Fokus und <C>inert</C> steht in <Link href="/html/dialog/">dialog und modale Dialoge</Link>.
            </p>
          )}
        </div>
      }
      code={[
        { lang: 'html', code: html, label: 'HTML in der Vorschau' },
        { lang: 'css', code: css, label: 'CSS in der Vorschau' },
      ]}
      note={
        <>
          Die Vorschau hat <C>sandbox=&quot;allow-same-origin&quot;</C> ohne <C>allow-scripts</C>: Die native Seite läuft ohne
          ein einziges Skript. Das Verhalten des Nachbaus (Klick, <C>aria-expanded</C>, Tasten) führt die Lern-Seite als festes
          Skript aus, so wie es im Code-Kasten steht. Gemessen werden echte Werte im iframe. Rolle und Name sind vereinfacht
          berechnet (<C>src/lib/a11y.ts</C>, angelehnt an HTML-AAM). Den Zustand „ausgeklappt“ der nativen Auslöser leitet die
          Demo selbst aus <C>details.open</C> bzw. <C>:popover-open</C> ab, so wie es HTML-AAM beschreibt. „Per Suche
          geöffnet“ ist eine Schätzung: ein <C>toggle</C> ohne Klick oder Taste davor. Das Andocken des nativen Popovers an
          den Button nutzt CSS Anchor Positioning, ohne Support steht es mittig.
        </>
      }
      onReset={reset}
    />
  );
}
