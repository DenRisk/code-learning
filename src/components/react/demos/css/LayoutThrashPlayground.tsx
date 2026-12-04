'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Select, Slider } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/layout-thrashing.css';

// "Im Wechsel oder gebündelt?"
// Die Balken liegen direkt auf dieser Seite (kein iframe). Die Schleifen sind fester Code aus dieser Datei.
// Pro Messung laufen beide Muster je dreimal abwechselnd (A B B A A B), jede Runde in einem eigenen Task
// mit einem Frame Abstand. Vor jeder Runde werden die Balken in einem eigenen Task zurückgesetzt.
// Gemessen:
// - Zeit mit performance.now() um die Schleife plus ein abschließendes Layout (in beiden Mustern gleich),
// - mitgezählt im Code: Lesezugriffe, die direkt auf einen Schreibzugriff folgen (stabil, geräteunabhängig),
// - in Chromium: Long Animation Frames (PerformanceObserver), Feld forcedStyleAndLayoutDuration der Skripte,
// - ob beide Muster dasselbe Ergebnis erzeugen (Inline-Stile aller Balken nach der Runde).

type ReadApi = 'offset' | 'rect' | 'computed' | 'state';
type WriteProp = 'width' | 'color';
type Pattern = 'mixed' | 'batched';

const ROUND_ORDER: Pattern[] = ['mixed', 'batched', 'batched', 'mixed', 'mixed', 'batched'];
const ROUNDS_PER_PATTERN = ROUND_ORDER.length / 2;
const MIN_BARS = 10;
const MAX_BARS = 150;
const INITIAL = { count: 60, read: 'offset' as ReadApi, write: 'width' as WriteProp };
type Settings = typeof INITIAL;

const READ_OPTIONS: { value: ReadApi; label: string }[] = [
  { value: 'offset', label: 'el.offsetWidth' },
  { value: 'rect', label: 'el.getBoundingClientRect().width' },
  { value: 'computed', label: 'getComputedStyle(el).width' },
  { value: 'state', label: 'widths[i] (eigener Zustand in JS)' },
];
const WRITE_OPTIONS: { value: WriteProp; label: string }[] = [
  { value: 'width', label: 'el.style.width (Geometrie)' },
  { value: 'color', label: 'el.style.backgroundColor (kein Layout)' },
];
const READ_CODE: Record<ReadApi, string> = {
  offset: 'bars[i].offsetWidth',
  rect: 'bars[i].getBoundingClientRect().width',
  computed: 'parseFloat(getComputedStyle(bars[i]).width)',
  state: 'widths[i]',
};
const PATTERN_LABEL: Record<Pattern, string> = {
  mixed: 'Im Wechsel',
  batched: 'Erst lesen, dann schreiben',
};

/** Startbreite von Balken i: 40 bis 120px, damit auch auf 375px alles passt */
const startWidth = (i: number) => 40 + ((i * 53) % 81);
/** Neue Breite: schmale Balken wachsen um 100px, breite schrumpfen um 100px (Ergebnis 140 bis 220px oder zurück) */
const nextWidth = (w: number) => (w < 130 ? w + 100 : w - 100);
const COLOR_WIDE = '#0f766e';
const COLOR_NARROW = '#c2185b';
const colorFor = (w: number) => (w < 130 ? COLOR_NARROW : COLOR_WIDE);

interface Counts {
  reads: number;
  writes: number;
  /** DOM-Lesezugriffe, vor denen seit dem letzten Lesen geschrieben wurde */
  readsAfterWrite: number;
  /** Davon mit offener Layout-Änderung: Style und Layout müssen sofort berechnet werden */
  forcedLayout: number;
  /** Nur Style offen: Style muss sofort berechnet werden, Layout nicht */
  forcedStyleOnly: number;
}

interface Round {
  pattern: Pattern;
  ms: number;
  t0: number;
  t1: number;
  counts: Counts;
  /** Inline-Stile aller Balken nach der Runde */
  snapshot: string;
}

interface LoafMatch {
  /** Skripte (über 5 ms) dieser Runde, die Chromium in einem langen Frame gemeldet hat */
  scripts: number;
  forced: number;
  /** Mit performance.now() gemessene Zeit derselben Runde */
  roundMs: number;
}

interface Result {
  settings: Settings;
  rounds: Round[];
  /** null: long-animation-frame wird nicht unterstützt */
  loaf: Record<Pattern, LoafMatch[]> | null;
}

type LoafScript = { startTime: number; duration: number; forcedStyleAndLayoutDuration?: number };
type LoafEntry = PerformanceEntry & { scripts?: LoafScript[] };

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
/** performance.now() ist ohne Cross-Origin-Isolation vergröbert (laut MDN auf 100 µs in Chrome) */
const ms = (n: number) => (n < 0.1 ? 'unter 0,1 ms' : `${fmt(n, 1)} ms`);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const loafSupported = () =>
  typeof PerformanceObserver !== 'undefined' && (PerformanceObserver.supportedEntryTypes ?? []).includes('long-animation-frame');

/** fn in einem eigenen Task nach dem nächsten Frame ausführen. Rückfall per Timer, weil rAF in Hintergrund-Tabs pausiert. */
function inNextTask<T>(fn: () => T): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      try {
        resolve(fn());
      } catch (e) {
        reject(e);
      }
    };
    const timer = window.setTimeout(go, 150);
    requestAnimationFrame(() => window.setTimeout(go, 0));
  });
}

/** Balken in den Ausgangszustand bringen und das Layout danach sofort abschließen (nicht gemessen) */
function resetBars(bars: HTMLElement[], widths: number[]) {
  bars.forEach((bar, i) => {
    widths[i] = startWidth(i);
    bar.style.width = `${widths[i]}px`;
    bar.style.backgroundColor = '';
  });
  document.documentElement.getBoundingClientRect();
}

/** Eine gemessene Runde. Fester Code, keine Eingaben des Besuchers. */
function runRound(pattern: Pattern, api: ReadApi, prop: WriteProp, bars: HTMLElement[], widths: number[]): Round {
  const c: Counts = { reads: 0, writes: 0, readsAfterWrite: 0, forcedLayout: 0, forcedStyleOnly: 0 };
  // Was seit dem letzten DOM-Lesezugriff offen ist (Modell, mitgezählt)
  let styleDirty = false;
  let layoutDirty = false;
  const domRead = api !== 'state';

  const read = (i: number): number => {
    c.reads++;
    if (domRead) {
      if (styleDirty || layoutDirty) c.readsAfterWrite++;
      if (layoutDirty) c.forcedLayout++;
      else if (styleDirty) c.forcedStyleOnly++;
      styleDirty = false;
      layoutDirty = false;
    }
    const el = bars[i];
    switch (api) {
      case 'offset':
        return el.offsetWidth;
      case 'rect':
        return Math.round(el.getBoundingClientRect().width);
      case 'computed':
        return Math.round(parseFloat(getComputedStyle(el).width));
      default:
        return widths[i];
    }
  };
  const write = (i: number, w: number) => {
    c.writes++;
    styleDirty = true;
    if (prop === 'width') {
      const next = nextWidth(w);
      bars[i].style.width = `${next}px`;
      widths[i] = next;
      layoutDirty = true;
    } else {
      bars[i].style.backgroundColor = colorFor(w);
    }
  };

  const n = bars.length;
  // Falls seit dem Zurücksetzen anderer Code etwas geändert hat: vorher abschließen, nicht mitmessen
  document.documentElement.getBoundingClientRect();
  const t0 = performance.now();
  if (pattern === 'mixed') {
    for (let i = 0; i < n; i++) write(i, read(i));
  } else {
    const ws = new Array<number>(n);
    for (let i = 0; i < n; i++) ws[i] = read(i);
    for (let i = 0; i < n; i++) write(i, ws[i]);
  }
  // Abschluss in beiden Mustern: Das ausstehende Layout gehört zu den Kosten dazu.
  // Sonst fiele es beim gebündelten Muster erst im nächsten Frame an und wäre nicht in der Zeit.
  if (styleDirty || layoutDirty) {
    c.readsAfterWrite++;
    if (layoutDirty) c.forcedLayout++;
    else c.forcedStyleOnly++;
  }
  document.documentElement.getBoundingClientRect();
  const t1 = performance.now();

  const snapshot = bars.map((b) => `${b.style.width}|${b.style.backgroundColor}`).join(';');
  return { pattern, ms: t1 - t0, t0, t1, counts: c, snapshot };
}

export default function LayoutThrashPlayground() {
  const [s, setS] = useState<Settings>(INITIAL);
  const [result, setResult] = useState<Result | null>(null);
  const [status, setStatus] = useState('Noch keine Messung.');
  const [running, setRunning] = useState(false);
  const barsRef = useRef<HTMLDivElement>(null);
  const widthsRef = useRef<number[]>([]);
  const runIdRef = useRef(0);

  // Balken imperativ anlegen: Die Messschleifen ändern Inline-Stile direkt, React soll sie nicht überschreiben.
  useEffect(() => {
    const host = barsRef.current;
    if (!host) return;
    host.replaceChildren();
    const widths: number[] = [];
    for (let i = 0; i < s.count; i++) {
      const bar = document.createElement('div');
      bar.className = 'ltr-bar';
      widths.push(startWidth(i));
      bar.style.width = `${widths[i]}px`;
      host.appendChild(bar);
    }
    widthsRef.current = widths;
  }, [s.count]);

  const update = (patch: Partial<Settings>) => {
    runIdRef.current++;
    setRunning(false);
    setResult(null);
    setStatus('Einstellungen geändert. Drück auf „Messen“.');
    setS((cur) => ({ ...cur, ...patch }));
  };

  const measure = useCallback(async () => {
    const host = barsRef.current;
    if (!host) return;
    const id = ++runIdRef.current;
    const settings = s;
    const bars = Array.from(host.children) as HTMLElement[];
    const widths = widthsRef.current;
    setRunning(true);
    setResult(null);
    // Nur einmal: Ein Re-Render pro Runde würde zwischen den Runden DOM ändern und die Messung verfälschen
    setStatus(`Messe ${ROUND_ORDER.length} Runden …`);

    const entries: LoafEntry[] = [];
    let observer: PerformanceObserver | null = null;
    if (loafSupported()) {
      observer = new PerformanceObserver((list) => entries.push(...(list.getEntries() as LoafEntry[])));
      observer.observe({ type: 'long-animation-frame', buffered: false });
    }

    const rounds: Round[] = [];
    try {
      for (let r = 0; r < ROUND_ORDER.length; r++) {
        if (runIdRef.current !== id) return;
        await inNextTask(() => resetBars(bars, widths));
        const round = await inNextTask(() => runRound(ROUND_ORDER[r], settings.read, settings.write, bars, widths));
        rounds.push(round);
      }
      // Lange Frames werden erst nach dem Frame gemeldet: noch zwei Frames und etwas Zeit abwarten
      await inNextTask(() => undefined);
      await new Promise((res) => window.setTimeout(res, 200));
    } finally {
      observer?.disconnect();
    }
    if (runIdRef.current !== id) return;

    let loaf: Result['loaf'] = null;
    if (observer) {
      const scripts = entries.flatMap((e) => e.scripts ?? []);
      const match = (round: Round): LoafMatch => {
        const hits = scripts.filter((sc) => sc.startTime <= round.t1 && sc.startTime + sc.duration >= round.t0);
        return {
          scripts: hits.length,
          forced: hits.reduce((sum, sc) => sum + (sc.forcedStyleAndLayoutDuration ?? 0), 0),
          roundMs: round.ms,
        };
      };
      loaf = {
        mixed: rounds.filter((r) => r.pattern === 'mixed').map(match),
        batched: rounds.filter((r) => r.pattern === 'batched').map(match),
      };
    }
    setResult({ settings, rounds, loaf });
    setRunning(false);
    setStatus(`Gemessen: ${settings.count} Balken, je ${ROUNDS_PER_PATTERN} Runden pro Muster.`);
  }, [s]);

  // Laufende Messung abbrechen, wenn die Komponente verschwindet
  useEffect(() => () => void runIdRef.current++, []);

  const reset = () => {
    runIdRef.current++;
    setRunning(false);
    setResult(null);
    setStatus('Noch keine Messung.');
    const host = barsRef.current;
    if (host && s.count === INITIAL.count) resetBars(Array.from(host.children) as HTMLElement[], widthsRef.current);
    setS({ ...INITIAL });
  };

  // Auswertung
  const r = result;
  const byPattern = (p: Pattern) => (r ? r.rounds.filter((x) => x.pattern === p) : []);
  const mixed = byPattern('mixed');
  const batched = byPattern('batched');
  const medMixed = mixed.length ? median(mixed.map((x) => x.ms)) : 0;
  const medBatched = batched.length ? median(batched.map((x) => x.ms)) : 0;
  const cm = mixed[0]?.counts;
  const cb = batched[0]?.counts;
  const sameResult = r ? new Set(r.rounds.map((x) => x.snapshot)).size === 1 : false;
  const comparable = medMixed >= 0.3 && medBatched >= 0.3;
  const ratio = comparable ? medMixed / medBatched : null;
  const modelExpectsGap = !!cm && !!cb && cm.forcedLayout >= 10 * Math.max(1, cb.forcedLayout);
  const mismatch = r && modelExpectsGap && medMixed >= 1 && medMixed < 2 * Math.max(medBatched, 0.1);

  const loafCell = (p: Pattern) => {
    if (!r) return '';
    if (!r.loaf) return 'nicht unterstützt';
    const hits = r.loaf[p].filter((m) => m.scripts > 0);
    if (!hits.length) return 'nicht gemeldet';
    return `${hits.length} von ${ROUNDS_PER_PATTERN} Runden gemeldet: ${ms(median(hits.map((m) => m.forced)))} von ${ms(median(hits.map((m) => m.roundMs)))}`;
  };

  const countCell = (c: Counts | undefined) => {
    if (!c) return '';
    if (r?.settings.read === 'state') return `${c.reads} Lesezugriffe ohne DOM, 1 Layout am Ende`;
    const parts = [`${c.forcedLayout}× Style + Layout`];
    if (c.forcedStyleOnly) parts.push(`${c.forcedStyleOnly}× nur Style`);
    return parts.join(', ');
  };

  const computed: ComputedValue[] = [];
  if (r && cm && cb) {
    computed.push(
      {
        label: `${PATTERN_LABEL.mixed}: Zeit (Median aus ${ROUNDS_PER_PATTERN})`,
        value: ms(medMixed),
        hint: `Auf diesem Gerät gemessen. Spanne ${ms(Math.min(...mixed.map((x) => x.ms)))} bis ${ms(Math.max(...mixed.map((x) => x.ms)))}`,
      },
      {
        label: `${PATTERN_LABEL.batched}: Zeit (Median aus ${ROUNDS_PER_PATTERN})`,
        value: ms(medBatched),
        hint: `Auf diesem Gerät gemessen. Spanne ${ms(Math.min(...batched.map((x) => x.ms)))} bis ${ms(Math.max(...batched.map((x) => x.ms)))}`,
      },
      {
        label: 'Verhältnis',
        value: ratio === null ? 'zu klein zum Vergleichen' : `etwa ${fmt(ratio, ratio < 10 ? 1 : 0)}-mal so lang im Wechsel`,
        hint: ratio === null ? 'Ein Median liegt unter 0,3 ms. Mehr Balken nehmen.' : 'Schwankt von Messung zu Messung. Die Zählung oben schwankt nicht.',
      },
      {
        label: 'Lesen direkt nach Schreiben (gezählt)',
        value: `${cm.readsAfterWrite} gegen ${cb.readsAfterWrite}`,
        hint: 'Im Wechsel gegen gebündelt, jeweils inklusive Abschluss-Layout. Im Code mitgezählt, auf jedem Gerät gleich.',
      },
      ...(() => {
        const hits = r.loaf?.mixed.filter((m) => m.scripts > 0 && m.roundMs > 0) ?? [];
        if (!hits.length) return [];
        const share = median(hits.map((m) => Math.min(1, m.forced / m.roundMs)));
        return [
          {
            label: `${PATTERN_LABEL.mixed}: Anteil erzwungenes Style + Layout`,
            value: `etwa ${Math.round(share * 100)} %`,
            hint: 'Von Chromium gemeldet (Long Animation Frames, forcedStyleAndLayoutDuration) im Verhältnis zur gemessenen Rundenzeit',
          },
        ];
      })(),
      {
        label: 'Gleiches Ergebnis in beiden Mustern?',
        value: sameResult ? 'ja' : 'nein',
        hint: `Inline-Stile aller ${r.settings.count} Balken nach jeder Runde verglichen`,
      },
    );
  }

  const controls = (
    <>
      <Slider label="Anzahl Balken" value={s.count} min={MIN_BARS} max={MAX_BARS} step={10} onChange={(count) => update({ count })} />
      <Select label="Was wird gelesen?" value={s.read} options={READ_OPTIONS} onChange={(read) => update({ read })} />
      <Select label="Was wird geschrieben?" value={s.write} options={WRITE_OPTIONS} onChange={(write) => update({ write })} />
      <div className="ltr-run">
        <button type="button" className="btn btn-primary" onClick={measure} disabled={running}>
          {running ? 'Messe …' : 'Messen'}
        </button>
        <p className="ltr-run-note" aria-live="polite">
          {status}
        </p>
      </div>
    </>
  );

  const readExpr = READ_CODE[s.read];
  const writeExpr =
    s.write === 'width' ? 'bars[i].style.width = `${next(w)}px`' : 'bars[i].style.backgroundColor = colorFor(w)';
  const writeExprCached = writeExpr.replace('(w)', '(ws[i])');
  const code = `// A: im Wechsel
for (let i = 0; i < bars.length; i++) {
  const w = ${readExpr}; // lesen
  ${writeExpr};${s.write === 'width' && s.read === 'state' ? '\n  widths[i] = next(w);' : ''}
}

// B: erst alle lesen, dann alle schreiben
const ws = bars.map((_, i) => ${readExpr});
for (let i = 0; i < bars.length; i++) {
  ${writeExprCached};${s.write === 'width' && s.read === 'state' ? '\n  widths[i] = next(ws[i]);' : ''}
}

// in beiden Fällen gemessen bis einschließlich:
document.documentElement.getBoundingClientRect();`;

  const aside = (
    <div className="ltr-panel">
      <p className="ltr-table-title" id="ltr-table-title">
        Vergleich der beiden Muster
      </p>
      {r && cm && cb ? (
        <div className="ltr-table-wrap" tabIndex={0} role="region" aria-labelledby="ltr-table-title">
          <table className="ltr-table" aria-labelledby="ltr-table-title">
            <thead>
              <tr>
                <th scope="col">Muster</th>
                <th scope="col">Sofort berechnet (gezählt)</th>
                <th scope="col">Zeit, Median (gemessen)</th>
                <th scope="col">Chromium: erzwungenes Style + Layout</th>
              </tr>
            </thead>
            <tbody>
              <tr className={cm.forcedLayout > 1 ? 'ltr-row-bad' : undefined}>
                <th scope="row">{PATTERN_LABEL.mixed}</th>
                <td>{countCell(cm)}</td>
                <td>{ms(medMixed)}</td>
                <td>{loafCell('mixed')}</td>
              </tr>
              <tr>
                <th scope="row">{PATTERN_LABEL.batched}</th>
                <td>{countCell(cb)}</td>
                <td>{ms(medBatched)}</td>
                <td>{loafCell('batched')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="ltr-model-note">{running ? 'Die Messung läuft …' : 'Drück auf „Messen“. Beide Muster laufen dann je dreimal abwechselnd.'}</p>
      )}
      <p className="ltr-model-note">
        „Sofort berechnet“ zählt der Code selbst: jeder DOM-Lesezugriff, vor dem seit dem letzten Lesen etwas geschrieben wurde, plus das eine
        Layout am Ende. Ob dabei Layout oder nur Style nötig ist, folgt aus dem Geschriebenen (Modell, nicht vom Browser gemeldet). Die letzte
        Spalte meldet Chromium über Long Animation Frames: erzwungene Zeit von der gemessenen Rundenzeit, Median der gemeldeten Runden. Gemeldet
        werden nur Frames über 50 ms und Skripte über 5 ms. Auf schnellen Geräten bleibt die Spalte deshalb oft leer, mit CPU-Drosselung in den
        DevTools nicht.
      </p>
    </div>
  );

  const resultText = (
    <>
      {!r && (
        <p>
          Die Balken links gehören zu dieser Seite. Beim Messen bekommt jeder Balken eine neue Breite oder Farbe, die aus seiner aktuellen Breite
          berechnet wird. Beide Muster tun genau dasselbe, nur die Reihenfolge der Zugriffe unterscheidet sich.
        </p>
      )}
      {r && r.settings.read === 'state' && (
        <p>
          Die Schleife liest nur aus einem Array, nie aus dem DOM. Dann gibt es nichts zu erzwingen: Beide Muster brauchen ein einziges Layout am Ende
          und sind etwa gleich schnell. Das ist die Idee hinter „Wert merken statt neu messen“. Der Haken: Das Array muss stimmen. Ändert sich die
          Breite durch etwas anderes (Schrift lädt, Fenster wird schmaler), ist der gemerkte Wert falsch.
        </p>
      )}
      {r && r.settings.read !== 'state' && r.settings.write === 'width' && (
        <p>
          Im Wechsel folgt jeder Lesezugriff auf eine Breitenänderung. Der Browser muss jedes Mal Style und Layout berechnen, bevor er antworten kann:{' '}
          {cm?.forcedLayout}-mal statt einmal. Das ist Layout Thrashing. Gebündelt stammen alle gelesenen Werte aus dem noch gültigen Layout, gerechnet
          wird einmal am Ende.
          {r.settings.read === 'computed' && (
            <>
              {' '}
              <code>getComputedStyle(el).width</code> erzwingt hier genauso Layout: <code>width</code> hängt vom Layout ab, deshalb liefert die Methode
              laut MDN den benutzten Wert.
            </>
          )}
        </p>
      )}
      {r && r.settings.read !== 'state' && r.settings.write === 'color' && (
        <p>
          Eine Hintergrundfarbe ändert keine Geometrie. Im Wechsel muss der Browser vor jedem Lesen zwar den Style neu berechnen, aber kein Layout. Der
          Abstand zwischen den Mustern ist deshalb meist viel kleiner als bei der Breite. Vergleiche beide Einstellungen.
        </p>
      )}
      {r && !sameResult && (
        <div className="ltr-warn" role="status">
          Die Muster haben unterschiedliche Ergebnisse erzeugt. Das sollte nicht passieren. Bitte noch einmal messen.
        </div>
      )}
      {mismatch && (
        <div className="ltr-warn" role="status">
          <strong>Messung und Zählung passen nicht zusammen:</strong> Gezählt sind {cm?.forcedLayout} erzwungene Layouts gegen {cb?.forcedLayout}, gemessen
          ist der Unterschied aber klein. Möglich sind Rauschen (anderer Code auf dem Hauptthread) oder ein Browser, der hier weniger rechnet als das
          Modell annimmt. Schau im Performance-Panel nach.
        </div>
      )}
      {r && r.loaf === null && (
        <p className="ltr-small">
          Dein Browser meldet keine Long Animation Frames (laut MDN-Kompatibilitätsdaten bisher nur Chromium ab Version 123). Die Zeiten und die Zählung
          funktionieren trotzdem.
        </p>
      )}
    </>
  );

  return (
    <Playground
      title="Im Wechsel oder gebündelt?"
      task={
        <p>
          Miss zuerst mit den Standardwerten. Stell dann „Was wird gelesen?“ auf <code>widths[i]</code> und danach „Was wird geschrieben?“ auf die
          Hintergrundfarbe. Erhöhe zum Schluss die Anzahl: Wie wächst die Zeit im Wechsel, wie gebündelt?
        </p>
      }
      controls={controls}
      previewLabel="Balken auf dieser Seite"
      preview={
        <div className="ltr-stage">
          <div
            className="ltr-bars"
            ref={barsRef}
            tabIndex={0}
            role="region"
            aria-label={`${s.count} Balken für die Messung, scrollbar. Ihre Breiten stehen nicht als Text zur Verfügung, die Ergebnisse stehen in der Tabelle.`}
          />
        </div>
      }
      aside={
        <>
          {aside}
          <CodeView code={code} lang="text" label="Aktueller Code (JavaScript, vereinfacht)" />
        </>
      }
      computed={computed}
      result={resultText}
      onReset={reset}
      note={
        <>
          Gemessen wird mit <code>performance.now()</code> auf dem Hauptthread dieser Seite. Die Zeiten gelten nur für dieses Gerät und diesen Moment:
          Laut MDN ist die Uhr ohne Cross-Origin-Isolation vergröbert, und jede andere Arbeit auf der Seite verfälscht sie. Stabil sind die Zählungen.
          Eine einzelne erzwungene Messung über 200 Einträge zeigt der Playground in{' '}
          <Link href="/css/rendering-pipeline/">Style, Layout, Paint und Composite</Link>.
        </>
      }
    />
  );
}
