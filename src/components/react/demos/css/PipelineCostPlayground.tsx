'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/rendering-pipeline.css';

// "Was muss der Browser neu machen?"
// Die Vorschau ist ein same-origin-iframe ohne Skripte (LivePreview). HTML und CSS bleiben fest.
// Die Änderungen setzt diese Seite selbst im iframe-DOM (Klasse oder Text), damit sie genau weiß,
// wann die Änderung passiert, und direkt danach messen kann:
// - Zeit für ein erzwungenes Style + Layout: getBoundingClientRect() direkt nach der Änderung (Median aus 9),
// - welche Elemente einen neuen berechneten Stil haben (getComputedStyle vorher/nachher),
// - welche Layout-Boxen sich geändert haben (offsetLeft/Top/Width/Height vorher/nachher),
// - bei content-visibility: auto, welche Abschnitte übersprungen werden (checkVisibility) und die Ereignisse.
// Paint und Composite kann JavaScript nicht messen. Die Spalte "Modell" stammt aus web.dev.

type Change = 'bg' | 'width' | 'transform' | 'theme' | 'bold' | 'dense' | 'text';
type Stage = 'Style' | 'Layout' | 'Paint' | 'Composite';
type StyleScope = 'none' | 'one' | 'many';

const STAGES: Stage[] = ['Style', 'Layout', 'Paint', 'Composite'];
const SECTIONS = 10;
const PER_SECTION = 20;
const RUNS = 9;
/** Eigenschaften für den Vergleich des berechneten Stils */
const PROPS = ['color', 'background-color', 'font-size', 'font-weight', 'line-height', 'width', 'transform'];
const LONG_TEXT =
  'Eintrag 3 mit einem deutlich längeren Text, der in der Liste auf mehrere Zeilen umbricht und alles darunter nach unten schiebt';

interface ChangeInfo {
  label: string;
  /** Kurzbeschreibung, was die Seite im iframe tut */
  action: string;
  /** Regel, die durch die Änderung greift (für die Code-Anzeige) */
  rule: string;
  stages: Stage[];
  style: StyleScope;
  /** Ändert sich laut Modell Geometrie? */
  layout: boolean;
  /** Betrifft die Änderung die Liste? (dann spielen contain und content-visibility eine Rolle) */
  inList: boolean;
  apply: (doc: Document, on: boolean) => void;
  explain: ReactNode;
}

const toggleClass = (sel: string, cls: string) => (doc: Document, on: boolean) => {
  doc.querySelector(sel)?.classList.toggle(cls, on);
};

const CHANGES: Record<Change, ChangeInfo> = {
  bg: {
    label: 'Box: Hintergrundfarbe',
    action: 'Klasse is-alt an der Box',
    rule: '.box.is-alt {\n  background-color: #db2777;\n}',
    stages: ['Style', 'Paint', 'Composite'],
    style: 'one',
    layout: false,
    inList: false,
    apply: toggleClass('#box', 'is-alt'),
    explain: (
      <>
        Eine neue Farbe ändert keine Geometrie. Nach dem Modell von web.dev läuft Style für ein Element, dann Paint und Composite, aber kein Layout. Die
        Messung sieht genau ein Element mit neuem Stil und keine geänderte Layout-Box. Ob wirklich gemalt wurde, zeigt dir Paint flashing in den DevTools.
      </>
    ),
  },
  width: {
    label: 'Box: Breite',
    action: 'Klasse is-wide an der Box (96px → 176px)',
    rule: '.box.is-wide {\n  width: 176px;\n}',
    stages: STAGES,
    style: 'one',
    layout: true,
    inList: false,
    apply: toggleClass('#box', 'is-wide'),
    explain: (
      <>
        <code>width</code> ist Geometrie. Die Box wird breiter, und in der Flex-Zeile rückt der Nachbar um 80px weiter. Ein Element hat einen neuen Stil,
        aber zwei Layout-Boxen ändern sich. Layout wirkt also über das geänderte Element hinaus.
      </>
    ),
  },
  transform: {
    label: 'Box: transform',
    action: 'Klasse is-moved an der Box (translateX 80px)',
    rule: '.box.is-moved {\n  transform: translateX(80px);\n}',
    stages: ['Style', 'Composite'],
    style: 'one',
    layout: false,
    inList: false,
    apply: toggleClass('#box', 'is-moved'),
    explain: (
      <>
        <code>transform</code> verschiebt nur das gezeichnete Bild. Die Layout-Box (<code>offsetLeft</code>) bleibt, der Nachbar bleibt stehen. Nur{' '}
        <code>getBoundingClientRect()</code> der Box meldet die neue Position. Nach web.dev braucht das nur Composite, wenn die Box eine eigene Ebene
        hat. Ohne eigene Ebene kann der Browser trotzdem neu malen. Das siehst du nur mit Paint flashing.
      </>
    ),
  },
  theme: {
    label: 'Klasse auf body: Textfarbe aller Einträge',
    action: 'Klasse theme an <body>',
    rule: 'body.theme li {\n  color: #b00d4a;\n}',
    stages: ['Style', 'Paint', 'Composite'],
    style: 'many',
    layout: false,
    inList: true,
    apply: toggleClass('body', 'theme'),
    explain: (
      <>
        Eine einzige Klasse an <code>body</code> trifft 200 Einträge. <code>color</code> wird vererbt, deshalb bekommen auch die Text-Spans darin einen
        neuen Stil. Die Geometrie bleibt gleich. Teuer ist hier Style, nicht Layout. web.dev rät deshalb, die Zahl der betroffenen Elemente klein zu
        halten.
      </>
    ),
  },
  bold: {
    label: 'Klasse auf body: Fettschrift aller Einträge',
    action: 'Klasse bold an <body>',
    rule: 'body.bold li {\n  font-weight: 700;\n}',
    stages: STAGES,
    style: 'many',
    layout: true,
    inList: true,
    apply: toggleClass('body', 'bold'),
    explain: (
      <>
        Sieht aus wie eine reine Farbänderung, ist aber Geometrie: Fette Schrift ist breiter. Die Breite der Inline-Spans ändert sich, die Messung zählt
        geänderte Layout-Boxen. Deshalb gehört <code>font-weight</code> zu den Layout-Auslösern.
      </>
    ),
  },
  dense: {
    label: 'Klasse auf body: kleinere Schrift aller Einträge',
    action: 'Klasse dense an <body>',
    rule: 'body.dense li {\n  font-size: 12px;\n  line-height: 16px;\n}',
    stages: STAGES,
    style: 'many',
    layout: true,
    inList: true,
    apply: toggleClass('body', 'dense'),
    explain: (
      <>
        Viele Elemente bekommen einen neuen Stil, und fast alle Boxen in der Liste ändern Größe oder Position. Das ist der teuerste Fall: viel Style
        und viel Layout.
      </>
    ),
  },
  text: {
    label: 'Text in Eintrag 3 verlängern',
    action: 'Text von Eintrag 3 ersetzen',
    rule: '/* keine CSS-Regel: nur der Textinhalt ändert sich */',
    stages: ['Layout', 'Paint', 'Composite'],
    style: 'none',
    layout: true,
    inList: true,
    apply: (doc, on) => {
      const t = doc.querySelector('#item-3 .t');
      if (t) t.textContent = on ? LONG_TEXT : 'Eintrag 3';
    },
    explain: (
      <>
        Kein Element bekommt einen neuen Stil, aber der längere Text bricht um. Eintrag 3 wird höher, alles darunter in der Liste rutscht nach unten.
        Layout ohne Stiländerung: Textinhalt ist auch Geometrie.
      </>
    ),
  },
};

const CHANGE_OPTIONS = (Object.keys(CHANGES) as Change[]).map((value) => ({ value, label: CHANGES[value].label }));

const pad = (n: number) => String(n).padStart(3, '0');

const SCENE_HTML = `<div class="row">
  <div class="box" id="box">Box</div>
  <div class="sib" id="sib">Nachbar</div>
</div>
<div class="list" id="list" tabindex="0" role="region" aria-label="Liste mit 200 Einträgen, scrollbar">
${Array.from({ length: SECTIONS }, (_, s) => {
  const items = Array.from({ length: PER_SECTION }, (_, i) => {
    const n = s * PER_SECTION + i + 1;
    return `    <li id="item-${n}"><span class="n">${pad(n)}</span> <span class="t">Eintrag ${n}</span> <small>Detail</small></li>`;
  }).join('\n');
  return `  <section class="sec">\n    <h2>Abschnitt ${s + 1}</h2>\n    <ul>\n${items}\n    </ul>\n  </section>`;
}).join('\n')}
</div>
<p class="after" id="after">Absatz nach der Liste</p>`;

const SCENE_CSS = `.row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.box, .sib {
  flex: none;
  box-sizing: border-box;
  height: 56px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
}
.box {
  width: 96px;
  background-color: #6d28d9;
  color: #fff;
}
.sib {
  width: 88px;
  background: #fde7c8;
  border: 2px dashed #b45309;
  color: #1e1226;
}
.list {
  height: 220px;
  overflow: auto;
  padding: 0 10px;
  border: 1px solid #b9a5c4;
  border-radius: 10px;
}
.list:focus-visible {
  outline: 2px solid #7c3aed;
  outline-offset: 2px;
}
.sec h2 {
  margin: 10px 0 4px;
  font-size: 14px;
}
.sec ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
.sec li {
  padding: 2px 0;
  border-bottom: 1px solid #eee4f2;
  font-size: 14px;
  line-height: 20px;
}
.n {
  font-family: ui-monospace, monospace;
  color: #5b4a63;
}
small {
  color: #6b5a73;
}
.after {
  margin: 12px 0 0;
}
/* Schalter */
.list.contain {
  contain: layout;
}
.list.cv .sec {
  content-visibility: auto;
  contain-intrinsic-size: auto 500px;
}
/* Änderungen */
${(Object.keys(CHANGES) as Change[])
  .filter((c) => c !== 'text')
  .map((c) => CHANGES[c].rule)
  .join('\n')}`;

interface Result {
  change: Change;
  contain: boolean;
  cv: boolean;
  runs: number[];
  idle: number[];
  elements: number;
  styleChanged: number;
  layoutInList: number;
  layoutOutside: number;
  siblingDx: number;
  boxRectDx: number;
  boxOffsetDx: number;
  /** null: checkVisibility mit contentVisibilityAuto nicht unterstützt */
  skipped: number | null;
}

interface CvEvents {
  skipped: number;
  shown: number;
}

interface State {
  change: Change;
  contain: boolean;
  cv: boolean;
}

const INITIAL: State = { change: 'bg', contain: false, cv: false };

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
/** performance.now() ist ohne Cross-Origin-Isolation auf 0,1 ms vergröbert: eine Nachkommastelle reicht */
const ms = (n: number) => (n < 0.05 ? 'unter 0,1 ms' : `${fmt(n, 1)} ms`);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Zählt Abschnitte, deren Inhalt wegen content-visibility: auto gerade übersprungen wird */
function countSkipped(doc: Document): number | null {
  const items = Array.from(doc.querySelectorAll<HTMLElement>('.sec li:first-child'));
  if (!items.length || typeof items[0].checkVisibility !== 'function') return null;
  // Ältere Browser ignorieren unbekannte Optionen. Dann wäre jedes Ergebnis "sichtbar".
  let supported = false;
  const probe = { get contentVisibilityAuto() { supported = true; return true; } };
  items[0].checkVisibility(probe as CheckVisibilityOptions);
  if (!supported) return null;
  return items.filter((li) => !li.checkVisibility({ contentVisibilityAuto: true })).length;
}

function measure(doc: Document, state: State, applied: Change | null): Result | null {
  const win = doc.defaultView;
  const list = doc.getElementById('list');
  const box = doc.getElementById('box');
  const sib = doc.getElementById('sib');
  const probe = doc.getElementById('after');
  if (!win || !list || !box || !sib || !probe) return null;
  const info = CHANGES[state.change];

  // Ausgangszustand herstellen: alte Änderung zurücknehmen, Schalter setzen
  if (applied) CHANGES[applied].apply(doc, false);
  info.apply(doc, false);
  list.classList.toggle('contain', state.contain);
  list.classList.toggle('cv', state.cv);
  // Offene Arbeit in beiden Dokumenten erledigen, damit die Messung nur die Änderung sieht
  document.documentElement.getBoundingClientRect();
  probe.getBoundingClientRect();

  const skipped = state.cv ? countSkipped(doc) : 0;
  const all = Array.from(doc.body.querySelectorAll<HTMLElement>('*'));
  const styleOf = (el: HTMLElement) => {
    const cs = win.getComputedStyle(el);
    return PROPS.map((p) => cs.getPropertyValue(p)).join('|');
  };
  const boxOf = (el: HTMLElement) => `${el.offsetLeft},${el.offsetTop},${el.offsetWidth},${el.offsetHeight}`;
  const styleA = all.map(styleOf);
  const boxA = all.map(boxOf);
  const sibA = sib.getBoundingClientRect().left;
  const rectA = box.getBoundingClientRect().left;
  const offA = box.offsetLeft;

  // Leerlauf: getBoundingClientRect() ohne Änderung
  const idle: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now();
    probe.getBoundingClientRect();
    idle.push(performance.now() - t0);
  }
  // Änderung, dann sofort Layout erzwingen und die Zeit dafür messen
  const runs: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    info.apply(doc, true);
    const t0 = performance.now();
    probe.getBoundingClientRect();
    runs.push(performance.now() - t0);
    if (i < RUNS - 1) {
      info.apply(doc, false);
      probe.getBoundingClientRect();
    }
  }

  // Erst nach der Zeitmessung vergleichen: Das Lesen erzwingt selbst Style und Layout
  const styleB = all.map(styleOf);
  const boxB = all.map(boxOf);
  let styleChanged = 0;
  let layoutInList = 0;
  let layoutOutside = 0;
  all.forEach((el, i) => {
    if (styleA[i] !== styleB[i]) styleChanged++;
    if (boxA[i] !== boxB[i]) {
      if (list.contains(el) && el !== list) layoutInList++;
      else layoutOutside++;
    }
  });

  return {
    change: state.change,
    contain: state.contain,
    cv: state.cv,
    runs,
    idle,
    elements: all.length,
    styleChanged,
    layoutInList,
    layoutOutside,
    siblingDx: sib.getBoundingClientRect().left - sibA,
    boxRectDx: box.getBoundingClientRect().left - rectA,
    boxOffsetDx: box.offsetLeft - offA,
    skipped,
  };
}

export default function PipelineCostPlayground() {
  const [s, setS] = useState<State>(INITIAL);
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [events, setEvents] = useState<CvEvents>({ skipped: 0, shown: 0 });
  const docRef = useRef<Document | null>(null);
  const appliedRef = useRef<Change | null>(null);
  const listenersRef = useRef<Document | null>(null);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    if (doc.getElementById('list')) setReady(true);
  }, []);

  // contentvisibilityautostatechange: Ereignisse der Abschnitte mitzählen (ein Mal pro Dokument anmelden).
  // Ändert sich der Zustand (z.B. weil du die Liste scrollst), kurz danach neu messen.
  const stateRef = useRef<State>(INITIAL);
  const remeasureRef = useRef<() => void>(() => {});
  useEffect(() => {
    const doc = docRef.current;
    if (!ready || !doc || listenersRef.current === doc) return;
    listenersRef.current = doc;
    let timer = 0;
    const onState = (e: Event) => {
      const skipped = (e as Event & { skipped?: boolean }).skipped;
      setEvents((cur) => (skipped ? { ...cur, skipped: cur.skipped + 1 } : { ...cur, shown: cur.shown + 1 }));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => remeasureRef.current(), 200);
    };
    doc.querySelectorAll('.sec').forEach((sec) => sec.addEventListener('contentvisibilityautostatechange', onState));
  }, [ready]);

  // Messen, sobald die Vorschau steht und bei jeder Änderung der Regler
  const run = useCallback(
    (state: State, waitForRender: boolean) => {
      const doc = docRef.current;
      if (!doc) return;
      setMeasuring(true);
      const go = () => {
        const r = measure(doc, state, appliedRef.current);
        appliedRef.current = state.change;
        setResult(r);
        setMeasuring(false);
      };
      if (!waitForRender) {
        go();
        return;
      }
      // content-visibility: Welche Abschnitte übersprungen werden, entscheidet der Browser erst beim
      // Rendern ("update the rendering"). In Chrome wirkt die erste Entscheidung erst ein bis zwei Frames später.
      // Deshalb Schalter setzen, vier Frames warten und danach noch einen Task (für die Ereignisse).
      // Rückfall per Timer, weil requestAnimationFrame in Hintergrund-Tabs pausiert.
      const list = doc.getElementById('list');
      list?.classList.toggle('contain', state.contain);
      list?.classList.toggle('cv', state.cv);
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        go();
      };
      const timer = window.setTimeout(finish, 400);
      let frames = 0;
      const tick = () => {
        if (++frames >= 4) window.setTimeout(finish, 0);
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    [],
  );

  stateRef.current = s;
  remeasureRef.current = () => {
    if (stateRef.current.cv) run(stateRef.current, false);
  };

  const prev = useRef<State | null>(null);
  useEffect(() => {
    if (!ready) return;
    const cvChanged = !prev.current || prev.current.cv !== s.cv;
    prev.current = s;
    run(s, cvChanged);
  }, [ready, s, run]);

  const update = (patch: Partial<State>) => {
    if (patch.cv !== undefined) setEvents({ skipped: 0, shown: 0 });
    setS((cur) => ({ ...cur, ...patch }));
  };

  const reset = () => {
    const list = docRef.current?.getElementById('list');
    if (list) list.scrollTop = 0;
    setEvents({ skipped: 0, shown: 0 });
    setS({ ...INITIAL });
  };

  const info = CHANGES[s.change];
  const r = result && result.change === s.change && result.contain === s.contain && result.cv === s.cv ? result : null;

  // Modell gegen Messung
  type Verdict = 'ok' | 'warn' | 'bad';
  const rows: { stage: Stage; model: ReactNode; measured: ReactNode; verdict: Verdict; flag?: string }[] = [];
  if (r) {
    const styleOk = info.style === 'none' ? r.styleChanged === 0 : info.style === 'one' ? r.styleChanged === 1 : r.styleChanged > 20;
    const geo = r.layoutInList + r.layoutOutside;
    const cvNote = s.cv && info.inList && r.skipped ? `, ${r.skipped} Abschnitte übersprungen` : '';
    rows.push({
      stage: 'Style',
      model: info.stages.includes('Style') ? (
        <span className="rpl-on">{info.style === 'many' ? `läuft, viele Elemente${cvNote}` : 'läuft, 1 Element'}</span>
      ) : (
        <span className="rpl-off">kein neuer Stil</span>
      ),
      measured: `${r.styleChanged} von ${r.elements} Elementen mit neuem berechneten Stil`,
      verdict: styleOk ? 'ok' : 'bad',
      flag: styleOk ? undefined : 'Messung widerspricht dem Modell',
    });
    let layoutVerdict: Verdict = 'ok';
    let layoutFlag: string | undefined;
    if (!info.layout && geo > 0) {
      layoutVerdict = 'bad';
      layoutFlag = 'Messung widerspricht dem Modell';
    } else if (info.layout && geo === 0) {
      layoutVerdict = 'warn';
      layoutFlag = 'Keine Geometrie geändert. Layout kann trotzdem gelaufen sein, die Messung sieht nur das Ergebnis.';
    }
    rows.push({
      stage: 'Layout',
      model: info.layout ? (
        <span className="rpl-on">
          {info.inList && s.contain ? 'läuft, darf auf die Liste begrenzt werden' : info.inList && s.cv ? 'läuft, nur sichtbare Abschnitte' : 'läuft'}
        </span>
      ) : (
        <span className="rpl-off">übersprungen</span>
      ),
      measured: `${geo} Layout-Boxen geändert (${r.layoutInList} in der Liste, ${r.layoutOutside} außerhalb)`,
      verdict: layoutVerdict,
      flag: layoutFlag,
    });
    rows.push({
      stage: 'Paint',
      model: info.stages.includes('Paint') ? <span className="rpl-on">läuft</span> : <span className="rpl-off">übersprungen (eigene Ebene)</span>,
      measured: <span className="rpl-na">nicht messbar, DevTools: Paint flashing</span>,
      verdict: 'ok',
    });
    rows.push({
      stage: 'Composite',
      model: <span className="rpl-on">läuft</span>,
      measured: <span className="rpl-na">nicht messbar, DevTools: Layer borders</span>,
      verdict: 'ok',
    });
  }

  const computed: ComputedValue[] = [];
  if (r) {
    computed.push(
      {
        label: `Erzwungenes Style + Layout (Median aus ${RUNS})`,
        value: ms(median(r.runs)),
        hint: `getBoundingClientRect() direkt nach der Änderung. Spanne ${ms(Math.min(...r.runs))} bis ${ms(Math.max(...r.runs))}, ohne Änderung ${ms(median(r.idle))}. Hauptthread, verrauscht.`,
      },
      {
        label: 'Neuer berechneter Stil (getComputedStyle)',
        value: `${r.styleChanged} ${r.styleChanged === 1 ? 'Element' : 'Elemente'}`,
        hint: `Vergleich vorher/nachher von ${PROPS.join(', ')}`,
      },
      {
        label: 'Geänderte Layout-Boxen (offset…)',
        value: `${r.layoutInList + r.layoutOutside}`,
        hint: `${r.layoutInList} in der Liste, ${r.layoutOutside} außerhalb`,
      },
      {
        label: 'Nachbar der Box (getBoundingClientRect)',
        value: Math.abs(r.siblingDx) > 0.5 ? `um ${fmt(r.siblingDx, 0)}px verschoben` : 'unverändert',
      },
      {
        label: 'Box: Rechteck / Layout-Box',
        value: `${Math.abs(r.boxRectDx) > 0.5 ? `Rechteck +${fmt(r.boxRectDx, 0)}px` : 'Rechteck gleich'}, ${Math.abs(r.boxOffsetDx) > 0.5 ? `offsetLeft +${r.boxOffsetDx}px` : 'offsetLeft gleich'}`,
        hint: 'getBoundingClientRect() enthält transform, offsetLeft nicht',
      },
    );
    if (r.cv) {
      computed.push(
        {
          label: 'Übersprungene Abschnitte (checkVisibility)',
          value: r.skipped === null ? 'nicht unterstützt' : `${r.skipped} von ${SECTIONS}`,
          hint: 'contentVisibilityAuto: true, vor der Änderung gelesen',
        },
        {
          label: 'contentvisibilityautostatechange',
          value: `${events.skipped + events.shown} Ereignisse`,
          hint: `${events.skipped} × übersprungen, ${events.shown} × wieder gerendert, seit dem Einschalten`,
        },
      );
    }
  }

  const mismatch = rows.filter((row) => row.verdict === 'bad');

  const controls = (
    <>
      <Select label="Was ändert sich?" value={s.change} options={CHANGE_OPTIONS} onChange={(change) => update({ change })} />
      <Toggle
        label="contain: layout auf der Liste"
        hint="Die Liste wird für Layout zu einer abgeschlossenen Einheit"
        checked={s.contain}
        onChange={(contain) => update({ contain })}
      />
      <Toggle
        label="content-visibility: auto auf den Abschnitten"
        hint="Mit contain-intrinsic-size: auto 500px. Wechselt ein Abschnitt beim Scrollen seinen Zustand, misst die Seite neu."
        checked={s.cv}
        onChange={(cv) => update({ cv })}
      />
      <div className="rpl-run">
        <button type="button" className="btn btn-primary" onClick={() => run(s, false)} disabled={!ready || measuring}>
          Nochmal messen
        </button>
        <p className="rpl-run-note" aria-live="polite">
          {!ready ? 'Vorschau lädt …' : measuring ? 'Messe …' : r ? `Gemessen: ${info.action}.` : 'Noch keine Messung.'}
        </p>
      </div>
    </>
  );

  const aside = (
    <div className="pg-diagram">
      <p className="rpl-table-title" id="rpl-table-title">
        Modell (web.dev) und Messung
      </p>
      {r ? (
        <div className="rpl-table-wrap" tabIndex={0} role="region" aria-labelledby="rpl-table-title">
          <table className="rpl-table" aria-labelledby="rpl-table-title">
            <thead>
              <tr>
                <th scope="col">Schritt</th>
                <th scope="col">Modell</th>
                <th scope="col">Messung</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.stage} className={row.verdict === 'bad' ? 'rpl-row-bad' : row.verdict === 'warn' ? 'rpl-row-warn' : undefined}>
                  <th scope="row">{row.stage}</th>
                  <td>{row.model}</td>
                  <td>
                    {row.measured}
                    {row.flag && <span className="rpl-flag">{row.flag}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rpl-model-note">Die Messung läuft, sobald die Vorschau geladen ist.</p>
      )}
      <p className="rpl-model-note">
        Die Spalte „Modell“ ist berechnet, nicht gemessen: Sie folgt den drei Wegen aus web.dev („Rendering performance“). Paint und Composite kann
        JavaScript nicht beobachten.
      </p>
    </div>
  );

  const shownCss = [
    `/* ${info.label}: ${info.action} */`,
    info.rule,
    s.contain ? '.list {\n  contain: layout;\n}' : '',
    s.cv ? '.sec {\n  content-visibility: auto;\n  contain-intrinsic-size: auto 500px;\n}' : '',
  ]
    .filter(Boolean)
    .join('\n');

  const resultText = (
    <>
      <p>{info.explain}</p>
      {r && s.contain && info.inList && (
        <p>
          <code>contain: layout</code> erlaubt dem Browser laut Spezifikation, das Layout innerhalb der Liste unabhängig vom Rest zu behandeln. Ob er das
          tut, sieht JavaScript nicht. Die Liste hat hier ohnehin eine feste Höhe, außerhalb verschiebt sich also in beiden Fällen nichts. Unterschiede in
          der Zeit liegen meist im Rauschen.
        </p>
      )}
      {r && s.contain && !info.inList && (
        <p>
          <code>contain: layout</code> sitzt auf der Liste. Diese Änderung betrifft die Box außerhalb, der Schalter spielt hier keine Rolle.
        </p>
      )}
      {r && s.cv && info.inList && (
        <p>
          {r.skipped === null ? (
            <>Dein Browser meldet über <code>checkVisibility()</code> nicht, welche Abschnitte übersprungen werden.</>
          ) : r.skipped === SECTIONS ? (
            <>
              Alle {SECTIONS} Abschnitte werden übersprungen, auch der sichtbare. Das passiert, wenn die Vorschau außerhalb des Fensters liegt oder der Tab
              im Hintergrund ist: Dann ist nichts nah am Viewport. Scroll die Vorschau ins Bild und miss noch einmal.
            </>
          ) : (
            <>
              {r.skipped} von {SECTIONS} Abschnitten liegen außerhalb des sichtbaren Bereichs und werden übersprungen. Für sie rechnet der Browser beim
              erzwungenen Layout weder Style noch Layout. Vergleiche die Zeit mit ausgeschaltetem Schalter. Die Zähler darunter sind trotzdem hoch: Das
              Auslesen nach der Zeitmessung zwingt den Browser, auch die übersprungenen Abschnitte zu berechnen.
            </>
          )}
        </p>
      )}
      {mismatch.length > 0 && (
        <div className="rpl-warn" role="status">
          <strong>Messung weicht vom Modell ab:</strong> {mismatch.map((m) => m.stage).join(' und ')}. Das Modell ist eine Vereinfachung. Schau im
          Performance-Panel nach, was wirklich lief.
        </div>
      )}
    </>
  );

  return (
    <Playground
      title="Was muss der Browser neu machen?"
      task={
        <p>
          Wähle eine Änderung. Die Seite setzt sie in der Vorschau, erzwingt sofort Style und Layout und vergleicht vorher und nachher. Probiere zuerst
          Hintergrundfarbe, Breite und <code>transform</code> der Box. Dann die drei Klassen auf <code>body</code>, einmal ohne und einmal mit{' '}
          <code>content-visibility: auto</code>.
        </p>
      }
      controls={controls}
      preview={<LivePreview title="Vorschau: Box, Nachbar und Liste mit 200 Einträgen" html={SCENE_HTML} css={SCENE_CSS} minHeight={360} onRender={onRender} />}
      aside={aside}
      computed={computed}
      result={resultText}
      code={[{ lang: 'css', code: shownCss, label: 'Relevantes CSS' }]}
      onReset={reset}
      note={
        <>
          Gemessen wird mit <code>performance.now()</code> auf dem Hauptthread. Laut MDN ist die Uhr ohne Cross-Origin-Isolation auf 100 µs vergröbert,
          kleine Werte sind deshalb ungenau. Die Vorschau ist ein iframe derselben Herkunft und teilt sich den Hauptthread mit dieser Seite. Paint und
          Composite misst diese Seite nicht, dafür gibt es Paint flashing und Layer borders im Rendering-Tab der DevTools. Welche Eigenschaft welchen
          Schritt auslöst, steht in <Link href="/css/performante-animationen/">Performante Animationen</Link>.
        </>
      }
    />
  );
}
