'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/rendering-pipeline.css';

// Drei kleine Demos zur Lektion „Style, Layout, Paint und Composite“.
// Geometrie und Stile sind gemessen (vorher/nachher). Welche Schritte laufen, folgt dem Modell von web.dev:
// Paint und Composite kann JavaScript nicht beobachten.

const boxOf = (el: HTMLElement) => `${el.offsetLeft},${el.offsetTop},${el.offsetWidth},${el.offsetHeight}`;

/** Zählt, an wie vielen Stellen sich zwei gleich lange Listen unterscheiden */
const countDiff = (a: string[], b: string[]) => a.filter((v, i) => v !== b[i]).length;

/* ---------- 1. Drei Wege durch die Pipeline ---------- */

type BoxChange = 'none' | 'color' | 'width' | 'bold' | 'transform';

const STEPS = ['Style', 'Layout', 'Paint', 'Composite'] as const;

const BOX_CHANGES: Record<BoxChange, { label: string; rule: string; steps: readonly string[] }> = {
  none: { label: 'noch nichts', rule: '', steps: [] },
  color: { label: 'background-color', rule: 'background-color: #0f766e;', steps: ['Style', 'Paint', 'Composite'] },
  width: { label: 'width', rule: 'width: 160px;', steps: STEPS },
  bold: { label: 'font-weight', rule: 'font-weight: 800;', steps: STEPS },
  transform: { label: 'transform', rule: 'transform: translateX(60px);', steps: ['Style', 'Composite'] },
};
const BOX_OPTIONS = (Object.keys(BOX_CHANGES) as BoxChange[]).map((value) => ({ value, label: BOX_CHANGES[value].label }));

const BOX_BASE = `body { padding: 12px; }
.row { display: flex; gap: 8px; }
.box, .sib {
  flex: none;
  box-sizing: border-box;
  padding: 14px 12px;
  border-radius: 10px;
  font-size: 15px;
}
.box { background-color: #6d28d9; color: #fff; }
.sib { background: #fde7c8; color: #1e1226; }`;

const boxResult = (change: BoxChange, moved: number): ReactNode => {
  switch (change) {
    case 'none':
      return 'Es hat sich nichts geändert. Der Browser muss nichts neu berechnen.';
    case 'color':
      return 'Nur die Pixel sind anders. Größe und Position bleiben, Layout entfällt.';
    case 'width':
      return `Die Box wird breiter, und der Nachbar rückt um ${moved} px weiter. Das ist Geometrie.`;
    case 'bold':
      return 'Fette Schrift ist breiter. Deshalb braucht auch font-weight ein neues Layout.';
    default:
      return 'Die Box wird nur woanders gezeichnet. Für das Layout steht sie noch am alten Platz.';
  }
};

export function PipelineStepsDemo() {
  const [change, setChange] = useState<BoxChange>('none');
  const [m, setM] = useState<{ changed: number; moved: number } | null>(null);
  const info = BOX_CHANGES[change];
  const rule = info.rule ? `.box.neu {\n  ${info.rule}\n}` : '';

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    const sib = doc.querySelector<HTMLElement>('.sib');
    if (!box || !sib) return;
    const all = [box, sib];
    box.classList.remove('neu');
    const before = all.map(boxOf);
    const x = sib.getBoundingClientRect().left;
    box.classList.add('neu');
    setM({ changed: countDiff(before, all.map(boxOf)), moved: Math.round(sib.getBoundingClientRect().left - x) });
  }, []);

  return (
    <MiniPlayground
      title="Welche Schritte laufen?"
      task="Sag vorher, ob die Änderung Layout braucht. Wähle sie dann aus."
      onReset={() => setChange('none')}
      controls={<Select label="Das ändert sich an der Box" value={change} options={BOX_OPTIONS} onChange={setChange} />}
      result={boxResult(change, m?.moved ?? 0)}
      details={[
        {
          label: 'Code',
          content: <MiniCode lang="css" code={rule || '/* noch keine Änderung */'} />,
        },
        {
          label: 'Modell oder Messung?',
          content: (
            <>
              <p>
                Die vier Schritte folgen dem Modell von web.dev. Die beiden Werte darunter sind mit <code>offsetLeft</code>,{' '}
                <code>offsetWidth</code> und <code>getBoundingClientRect()</code> gemessen.
              </p>
              <p>
                Paint und Composite kann JavaScript nicht beobachten. Bei <code>transform</code> entfällt Paint nur, wenn die
                Box eine eigene Ebene hat. Das prüfst du mit Paint flashing in den DevTools.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Box mit Nachbar"
        html={'<div class="row">\n  <div class="box neu">Preis: 49 €</div>\n  <div class="sib">Nachbar</div>\n</div>'}
        css={`${BOX_BASE}\n${rule}`}
        minHeight={76}
        onRender={onRender}
      />
      <ol className="rpl-steps" aria-label="Schritte nach dem Modell">
        {STEPS.map((s) => {
          const on = info.steps.includes(s);
          return (
            <li key={s} className="rpl-step" data-on={on}>
              <strong>{s}</strong>
              <span>{on ? 'läuft' : 'entfällt'}</span>
            </li>
          );
        })}
      </ol>
      <Facts
        items={[
          { label: 'Geänderte Layout-Boxen', value: m ? `${m.changed} von 2` : '…' },
          { label: 'Nachbar verschoben', value: m ? `${m.moved} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Wie viele Elemente trifft eine Änderung? ---------- */

type ListChange = 'none' | 'color' | 'bold' | 'text';
const LIST_OPTIONS = [
  { value: 'none' as const, label: 'nichts' },
  { value: 'color' as const, label: 'Farbe' },
  { value: 'bold' as const, label: 'fett' },
  { value: 'text' as const, label: 'Text' },
];
const LIST_CODE: Record<ListChange, string> = {
  none: '/* noch keine Änderung */',
  color: '/* Klasse an <body> */\nbody.farbe li {\n  color: #b00d4a;\n}',
  bold: '/* Klasse an <body> */\nbody.fett li {\n  font-weight: 700;\n}',
  text: '/* Kein CSS: Nur der Text von Eintrag 3 ist neu. */',
};
const ENTRIES = 200;
const LONG_TEXT = 'Eintrag 3 hat jetzt einen viel längeren Text und braucht mehrere Zeilen';
/** Diese Eigenschaften werden vorher und nachher verglichen */
const PROPS = ['color', 'background-color', 'font-size', 'font-weight', 'line-height', 'width', 'transform'];

const LIST_HTML = `<ul class="list">
${Array.from({ length: ENTRIES }, (_, i) => `  <li><span>Eintrag ${i + 1}</span></li>`).join('\n')}
</ul>
<p>… und so weiter bis Eintrag ${ENTRIES}</p>`;
const LIST_CSS = `body { padding: 10px 14px; }
.list {
  height: 130px;
  max-width: 300px;
  margin: 0;
  padding: 0;
  overflow: hidden;
  list-style: none;
}
li {
  border-bottom: 1px solid #e6dcea;
  font-size: 15px;
  line-height: 25px;
}
p { margin: 6px 0 0; font-size: 13px; color: #5b4a63; }
body.farbe li { color: #b00d4a; }
body.fett li { font-weight: 700; }`;

function applyListChange(doc: Document, change: ListChange) {
  doc.body.classList.toggle('farbe', change === 'color');
  doc.body.classList.toggle('fett', change === 'bold');
  const third = doc.querySelector('li:nth-child(3) span');
  if (third) third.textContent = change === 'text' ? LONG_TEXT : 'Eintrag 3';
}

export function PipelineScopeDemo() {
  const [change, setChange] = useState<ListChange>('none');
  const [m, setM] = useState<{ change: ListChange; all: number; style: number; layout: number } | null>(null);
  const docRef = useRef<Document | null>(null);
  const changeRef = useRef(change);
  changeRef.current = change;

  const measure = useCallback((doc: Document) => {
    docRef.current = doc;
    const win = doc.defaultView;
    const all = Array.from(doc.body.querySelectorAll<HTMLElement>('*'));
    if (!win || !all.length) return;
    const styleOf = (el: HTMLElement) => {
      const cs = win.getComputedStyle(el);
      return PROPS.map((p) => cs.getPropertyValue(p)).join('|');
    };
    applyListChange(doc, 'none');
    const styles = all.map(styleOf);
    const boxes = all.map(boxOf);
    applyListChange(doc, changeRef.current);
    setM({
      change: changeRef.current,
      all: all.length,
      style: countDiff(styles, all.map(styleOf)),
      layout: countDiff(boxes, all.map(boxOf)),
    });
  }, []);

  // Die Änderung passiert im DOM der Vorschau, HTML und CSS bleiben gleich. Deshalb selbst neu messen.
  useEffect(() => {
    if (docRef.current) measure(docRef.current);
  }, [change, measure]);

  const r = m && m.change === change ? m : null;
  const result: Record<ListChange, ReactNode> = {
    none: `Die Liste hat ${ENTRIES} Einträge. In jedem steckt ein span mit dem Text.`,
    color: 'Eine Klasse auf body, viele neue Stile: Auch jedes span erbt die Farbe. Verschoben hat sich nichts.',
    bold: 'Genauso viele neue Stile. Dazu wird jeder Text breiter, also ändern sich auch Layout-Boxen.',
    text: 'Kein einziger neuer Stil. Eintrag 3 wird aber höher und schiebt alles darunter weiter.',
  };

  return (
    <MiniPlayground
      title="Kleine Änderung, große Wirkung"
      task="Ändere etwas an der Liste und vergleiche die beiden Zahlen."
      onReset={() => setChange('none')}
      controls={<Segmented label="Das ändert sich" value={change} options={LIST_OPTIONS} onChange={setChange} />}
      result={result[change]}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={LIST_CODE[change]} /> },
        {
          label: 'So wird gezählt',
          content: (
            <p>
              Die Seite liest vor und nach der Änderung alle Elemente aus. Beim Stil vergleicht sie sieben Eigenschaften aus{' '}
              <code>getComputedStyle</code>, bei den Boxen Position und Größe aus <code>offsetLeft</code>, <code>offsetTop</code>,{' '}
              <code>offsetWidth</code> und <code>offsetHeight</code>.
            </p>
          ),
        },
      ]}
    >
      <LivePreview title={`Vorschau: Anfang einer Liste mit ${ENTRIES} Einträgen`} html={LIST_HTML} css={LIST_CSS} minHeight={170} onRender={measure} />
      <Facts
        items={[
          { label: 'Elemente mit neuem Stil', value: r ? `${r.style} von ${r.all}` : '…' },
          { label: 'Geänderte Layout-Boxen', value: r ? `${r.layout} von ${r.all}` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Zeit messen: mit und ohne content-visibility ---------- */

const SECTIONS = 30;
const PER_SECTION = 20;
/** Messungen je Durchgang. Es gibt zwei Durchgänge pro Einstellung. */
const RUNS = 5;

const SKIP_HTML = `<div class="list">
${Array.from(
  { length: SECTIONS },
  (_, s) =>
    `<section><h2>Abschnitt ${s + 1}</h2><ul>${Array.from(
      { length: PER_SECTION },
      (_, i) => `<li><span>Eintrag ${s * PER_SECTION + i + 1}</span></li>`,
    ).join('')}</ul></section>`,
).join('\n')}
</div>
<p id="after">… insgesamt ${SECTIONS} Abschnitte</p>`;
const SKIP_CSS = `body { padding: 10px 14px; }
.list { height: 120px; overflow: hidden; }
h2 { margin: 0; font-size: 15px; line-height: 24px; }
ul { margin: 0 0 8px; padding: 0; list-style: none; }
li { font-size: 14px; line-height: 20px; border-bottom: 1px solid #e6dcea; }
p { margin: 6px 0 0; font-size: 13px; color: #5b4a63; }
.klein li { font-size: 12px; line-height: 16px; }
.cv section {
  content-visibility: auto;
  contain-intrinsic-size: auto 450px;
}`;
const SKIP_CODE = `section {
  content-visibility: auto;
  contain-intrinsic-size: auto 450px;
}

/* Diese Änderung wird gemessen: */
body.klein li {
  font-size: 12px;
  line-height: 16px;
}`;

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
/** performance.now() ist vergröbert (in Chrome auf 0,1 ms): eine Nachkommastelle reicht */
const ms = (n: number) => (n < 0.05 ? 'unter 0,1 ms' : `${n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ms`);

/** Wartet vier Frames und einen Task: Ob übersprungen wird, entscheidet der Browser erst beim Rendern. */
function afterFrames(): Promise<void> {
  return new Promise((resolve) => {
    // Rückfall per Timer, weil requestAnimationFrame in Hintergrund-Tabs pausiert
    const timer = window.setTimeout(resolve, 400);
    let frames = 0;
    const tick = () => {
      if (++frames < 4) {
        requestAnimationFrame(tick);
        return;
      }
      window.clearTimeout(timer);
      window.setTimeout(resolve, 0);
    };
    requestAnimationFrame(tick);
  });
}

/** Zählt übersprungene Abschnitte. null: Der Browser kann es nicht melden. */
function countSkipped(doc: Document): number | null {
  const inner = Array.from(doc.querySelectorAll('section > h2'));
  if (!inner.length || typeof inner[0].checkVisibility !== 'function') return null;
  // Ältere Browser ignorieren unbekannte Optionen. Dann wäre jedes Ergebnis „sichtbar“.
  let supported = false;
  const probe = {
    get contentVisibilityAuto() {
      supported = true;
      return true;
    },
  };
  inner[0].checkVisibility(probe as CheckVisibilityOptions);
  if (!supported) return null;
  return inner.filter((el) => !el.checkVisibility({ contentVisibilityAuto: true })).length;
}

/** Ändert die Schriftgröße aller Einträge und misst, wie lange erzwungenes Style und Layout dauert */
function timeChange(doc: Document): number[] {
  const probe = doc.getElementById('after');
  if (!probe) return [];
  const times: number[] = [];
  // Offene Arbeit beider Dokumente vorher erledigen, damit nur die Änderung gemessen wird
  document.documentElement.getBoundingClientRect();
  for (let i = 0; i < RUNS; i++) {
    doc.body.classList.remove('klein');
    probe.getBoundingClientRect();
    doc.body.classList.add('klein');
    const t0 = performance.now();
    probe.getBoundingClientRect();
    times.push(performance.now() - t0);
  }
  doc.body.classList.remove('klein');
  probe.getBoundingClientRect();
  return times;
}

interface SkipResult {
  off: number[];
  on: number[];
  skipped: number | null;
}

function skipResult(r: SkipResult): ReactNode {
  if (r.skipped === null) return 'Dein Browser meldet nicht, welche Abschnitte er überspringt. Die Zeiten sind trotzdem gemessen.';
  if (r.skipped === SECTIONS) return 'Alle Abschnitte waren übersprungen. Scroll die ganze Vorschau ins Bild und miss noch einmal.';
  if (r.skipped === 0) return 'Der Browser hat nichts übersprungen. Darum gibt es auch keinen echten Unterschied.';
  if (median(r.on) < 0.8 * median(r.off)) return `Der Browser lässt ${r.skipped} Abschnitte aus und ist schneller fertig.`;
  return 'Der Unterschied ist gerade klein. Andere Arbeit auf der Seite stört die Messung. Miss noch einmal.';
}

export function PipelineSkipDemo() {
  const [result, setResult] = useState<SkipResult | null>(null);
  const [running, setRunning] = useState(false);
  const docRef = useRef<Document | null>(null);
  const runId = useRef(0);

  useEffect(() => () => void runId.current++, []);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
  }, []);

  const measure = async () => {
    const doc = docRef.current;
    if (!doc || running) return;
    const id = ++runId.current;
    setRunning(true);
    setResult(null);
    const r: SkipResult = { off: [], on: [], skipped: null };
    // ohne, mit, mit, ohne: So trifft langsame Aufwärmzeit nicht nur eine Seite
    for (const cv of [false, true, true, false]) {
      doc.body.classList.toggle('cv', cv);
      await afterFrames();
      if (runId.current !== id) return;
      if (cv) r.skipped = countSkipped(doc);
      (cv ? r.on : r.off).push(...timeChange(doc));
    }
    setRunning(false);
    setResult(r);
  };

  const off = result ? median(result.off) : 0;
  const on = result ? median(result.on) : 0;
  const top = Math.max(off, on, 0.01);
  const rows = [
    { label: 'ohne content-visibility', value: off },
    { label: 'mit content-visibility: auto', value: on },
  ];
  const span = (xs: number[]) => `${ms(Math.min(...xs))} bis ${ms(Math.max(...xs))}`;

  return (
    <MiniPlayground
      title="Was spart das Überspringen?"
      task="Beim Messen bekommen alle Einträge eine kleinere Schrift, einmal ohne und einmal mit content-visibility."
      onReset={() => {
        runId.current++;
        docRef.current?.body.classList.remove('cv', 'klein');
        setRunning(false);
        setResult(null);
      }}
      controls={
        <button type="button" className="btn btn-primary rpl-run" onClick={measure} aria-disabled={running}>
          {running ? 'Messe …' : 'Messen'}
        </button>
      }
      result={result ? skipResult(result) : running ? 'Die Messung läuft.' : 'Noch nichts gemessen.'}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={SKIP_CODE} /> },
        {
          label: 'So wird gemessen',
          content: (
            <>
              {result && (
                <Facts
                  items={[
                    { label: 'Spanne ohne', value: span(result.off) },
                    { label: 'Spanne mit', value: span(result.on) },
                  ]}
                />
              )}
              <p>
                Direkt nach der Änderung fragt die Seite <code>getBoundingClientRect()</code> ab. Der Browser muss Style und
                Layout dann sofort berechnen, und diese Zeit wird gestoppt. Du siehst den Median aus {2 * RUNS} Messungen.
              </p>
              <p>
                Die Zeiten gelten nur für dein Gerät und schwanken. Ob ein Abschnitt übersprungen ist, sagt{' '}
                <code>checkVisibility()</code>.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title={`Vorschau: Anfang einer Liste mit ${SECTIONS} Abschnitten`} html={SKIP_HTML} css={SKIP_CSS} minHeight={164} onRender={onRender} />
      <div className="rpl-bars">
        {rows.map((row) => (
          <div key={row.label} className="rpl-bar">
            <span>{row.label}</span>
            <strong>{result ? ms(row.value) : '–'}</strong>
            <span className="rpl-track" aria-hidden="true">
              <span style={{ width: result ? `${Math.max(1, (row.value / top) * 100)}%` : 0 }} />
            </span>
          </div>
        ))}
      </div>
      <Facts items={[{ label: 'Abschnitte übersprungen', value: result ? (result.skipped === null ? 'unbekannt' : `${result.skipped} von ${SECTIONS}`) : '–' }]} />
    </MiniPlayground>
  );
}
