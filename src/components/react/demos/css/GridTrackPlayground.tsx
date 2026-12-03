'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Track = 'px' | 'pct' | '1fr' | '2fr' | 'auto' | 'min-content' | 'max-content' | 'mm100' | 'mm0' | 'fit';
type Content = 'short' | 'word' | 'sentence' | 'img';
type Fix = 'none' | 'min0' | 'anywhere';
type Scenario = 'trap' | 'fix' | 'mixed' | 'pct' | 'auto' | 'autoLong' | 'fit' | 'custom';

interface Col {
  track: Track;
  px: number;
  pct: number;
  content: Content;
}
interface State {
  scenario: Scenario;
  cols: [Col, Col, Col];
  width: number;
  gap: number;
  fix: Fix;
}

const TRACKS: { value: Track; label: string }[] = [
  { value: 'px', label: 'fester Wert (px)' },
  { value: 'pct', label: 'Prozent (%)' },
  { value: '1fr', label: '1fr' },
  { value: '2fr', label: '2fr' },
  { value: 'auto', label: 'auto' },
  { value: 'min-content', label: 'min-content' },
  { value: 'max-content', label: 'max-content' },
  { value: 'mm100', label: 'minmax(100px, 1fr)' },
  { value: 'mm0', label: 'minmax(0, 1fr)' },
  { value: 'fit', label: 'fit-content(150px)' },
];

const CONTENTS: { value: Content; label: string }[] = [
  { value: 'short', label: 'Kurzes Wort' },
  { value: 'word', label: 'Langes Wort' },
  { value: 'sentence', label: 'Langer Satz' },
  { value: 'img', label: 'Breites Bild (280px)' },
];

const TEXTS: Record<Exclude<Content, 'img'>, string> = {
  short: 'Kurz',
  word: 'Donaudampfschifffahrtsgesellschaft',
  sentence: 'Ein langer Satz mit vielen kurzen Wörtern, der umbricht, sobald der Platz knapp wird.',
};

const col = (track: Track, content: Content, px = 150, pct = 33): Col => ({ track, px, pct, content });

const SCENARIOS: Record<Exclude<Scenario, 'custom'>, { label: string; cols: [Col, Col, Col]; fix?: Fix }> = {
  trap: { label: 'Falle: 1fr mit langem Wort', cols: [col('1fr', 'short'), col('1fr', 'word'), col('1fr', 'short')] },
  fix: { label: 'Lösung: minmax(0, 1fr)', cols: [col('mm0', 'short'), col('mm0', 'word'), col('mm0', 'short')] },
  mixed: {
    label: '150px 1fr 2fr (Restplatz)',
    cols: [col('px', 'short'), col('1fr', 'sentence'), col('2fr', 'sentence')],
  },
  pct: { label: '33% 33% 33% + gap', cols: [col('pct', 'short'), col('pct', 'sentence'), col('pct', 'short')] },
  auto: { label: 'auto 1fr auto', cols: [col('auto', 'short'), col('1fr', 'sentence'), col('auto', 'short')] },
  autoLong: {
    label: 'auto mit langem Satz neben 1fr',
    cols: [col('auto', 'sentence'), col('1fr', 'short'), col('1fr', 'short')],
  },
  fit: {
    label: 'fit-content(150px) 1fr 1fr',
    cols: [col('fit', 'sentence'), col('1fr', 'short'), col('1fr', 'short')],
  },
};

const START: State = { scenario: 'trap', cols: SCENARIOS.trap.cols, width: 480, gap: 16, fix: 'none' };

// Bild mit fester natürlicher Größe (280 × 80). Als SVG-Data-URL, damit nichts nachgeladen wird.
const IMG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="80" viewBox="0 0 280 80"><rect width="280" height="80" fill="#fde7c8"/><path d="M0 80 90 30l50 34 40-22 100 38z" fill="#d9a35b"/><circle cx="240" cy="24" r="12" fill="#d6186f"/><text x="10" y="22" font-family="monospace" font-size="14" fill="#1e1226">280 × 80</text></svg>`;
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(IMG_SVG)}`;

// Nur zur Darstellung, steht nicht im gezeigten Code. max-width hält den Container in schmalen Vorschauen sichtbar.
const VISUAL_CSS = `.grid{max-width:100%;outline:2px dashed #b9a5c4;outline-offset:2px;background:repeating-linear-gradient(45deg,#f3eef6 0 6px,#fff 6px 12px)}
.item{box-sizing:border-box;color:#1e1226;font-size:15px;line-height:1.4}
.c1{background:#bfe0ff}.c2{background:#fde7c8}.c3{background:#d7f0dc}`;

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number) => Math.abs(a - b) < 1;

function trackValue(c: Col): string {
  switch (c.track) {
    case 'px':
      return `${c.px}px`;
    case 'pct':
      return `${c.pct}%`;
    case 'mm100':
      return 'minmax(100px, 1fr)';
    case 'mm0':
      return 'minmax(0, 1fr)';
    case 'fit':
      return 'fit-content(150px)';
    default:
      return c.track;
  }
}

/** Flex-Faktor einer Spur, 0 = nicht flexibel */
const flexFactor = (t: Track) => (t === '2fr' ? 2 : t === '1fr' || t === 'mm0' || t === 'mm100' ? 1 : 0);

interface Measured {
  /** Breite des Grid-Containers (Inhaltsbreite, kein Padding) */
  cont: number;
  gap: number;
  /** Aufgelöste Spurgrößen aus getComputedStyle().gridTemplateColumns */
  tracks: number[];
  raw: string;
  /** min-content- und max-content-Breite jedes Items (Border Box), gemessen an Klonen */
  minC: number[];
  maxC: number[];
  /** So weit ragt der Inhalt aus dem Item (der Spur) heraus */
  spill: number[];
}

interface FrStep {
  /** Restplatz in dieser Runde */
  leftover: number;
  sumFlex: number;
  fr: number;
  /** Spuren, die in dieser Runde eingefroren werden (Index) */
  frozen: number[];
}
interface FrCalc {
  free: number;
  nonFlex: number;
  steps: FrStep[];
  base: number[];
  /** Erwartete Größe je Spur, nur für flexible Spuren gesetzt */
  expected: (number | null)[];
  frozen: Set<number>;
  fr: number;
}

/**
 * Nachrechnung von „Find the Size of an fr“ (CSS Grid 2, §12.7.1) für einen Container mit fester Breite.
 * Die Größen der nicht flexiblen Spuren kommen aus der Messung. Die Basisgröße der fr-Spuren:
 * - 1fr/2fr = minmax(auto, Nfr): automatische Mindestgröße des Items, hier min-content (oder 0 bei min-width: 0)
 * - minmax(0, 1fr): 0, minmax(100px, 1fr): 100px
 */
function calcFr(s: State, m: Measured): FrCalc | null {
  const flex = s.cols.map((c) => flexFactor(c.track));
  if (flex.every((f) => f === 0)) return null;
  const base = s.cols.map((c, i) => {
    if (c.track === 'mm0') return 0;
    if (c.track === 'mm100') return 100;
    if (flex[i] > 0) return s.fix === 'min0' ? 0 : m.minC[i];
    return m.tracks[i];
  });
  const nonFlex = m.tracks.reduce((sum, t, i) => (flex[i] === 0 ? sum + t : sum), 0);
  const free = m.cont - 2 * m.gap - nonFlex;
  const frozen = new Set<number>();
  const steps: FrStep[] = [];
  let fr = 0;
  for (let round = 0; round < 4; round++) {
    const active = flex.map((f, i) => i).filter((i) => flex[i] > 0 && !frozen.has(i));
    // Alle fr-Spuren eingefroren: Sie behalten ihre Basisgröße, für fr bleibt nichts
    if (active.length === 0) {
      fr = 0;
      break;
    }
    const leftover = free - [...frozen].reduce((sum, i) => sum + base[i], 0);
    // Laut Spezifikation wird die Summe der Flex-Faktoren auf mindestens 1 angehoben
    const sumFlex = Math.max(
      1,
      active.reduce((sum, i) => sum + flex[i], 0),
    );
    fr = leftover / sumFlex;
    const tooSmall = active.filter((i) => fr * flex[i] < base[i]);
    steps.push({ leftover, sumFlex, fr, frozen: tooSmall });
    if (tooSmall.length === 0) break;
    tooSmall.forEach((i) => frozen.add(i));
  }
  const expected = flex.map((f, i) => (f === 0 ? null : frozen.has(i) ? base[i] : fr * f));
  return { free, nonFlex, steps, base, expected, frozen, fr };
}

/** Playground: Spurgrößen in CSS Grid. Der Browser löst die Spuren auf, die Demo misst und rechnet nach. */
export default function GridTrackPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const setTop =
    <K extends 'width' | 'gap' | 'fix'>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v, scenario: 'custom' }));
  const setCol =
    <K extends keyof Col>(i: number, k: K) =>
    (v: Col[K]) =>
      setS((p) => {
        const cols = p.cols.map((c, j) => (j === i ? { ...c, [k]: v } : c)) as State['cols'];
        return { ...p, cols, scenario: 'custom' };
      });

  const values = s.cols.map(trackValue);
  const template = values.every((v) => v === values[0]) ? `repeat(3, ${values[0]})` : values.join(' ');
  const hasImg = s.cols.some((c) => c.content === 'img');

  const itemRule =
    s.fix === 'min0'
      ? '\n  min-width: 0; /* automatische Mindestgröße aus */'
      : s.fix === 'anywhere'
        ? '\n  overflow-wrap: anywhere; /* verkleinert min-content */'
        : '';
  const css = `.grid {
  display: grid;
  grid-template-columns: ${template};
  gap: ${s.gap}px;
  width: ${s.width}px;
}
.item {
  padding: 6px;${itemRule}
}${hasImg ? '\n.item img {\n  display: block; /* kein max-width: das Bild bleibt 280px breit */\n}' : ''}`;

  const inner = (c: Col, shown: boolean) =>
    c.content === 'img'
      ? shown
        ? '<img src="bild.svg" width="280" height="80" alt="…">'
        : `<img src="${IMG_SRC}" width="280" height="80" alt="Beispielbild, 280 mal 80 Pixel">`
      : esc(TEXTS[c.content]);
  const html = `<div class="grid">${s.cols.map((c, i) => `<div class="item c${i + 1}">${inner(c, false)}</div>`).join('')}</div>`;
  const shownHtml = `<div class="grid">\n${s.cols.map((c) => `  <div class="item">${inner(c, true)}</div>`).join('\n')}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const grid = doc.querySelector<HTMLElement>('.grid');
    const win = doc.defaultView;
    if (!grid || !win) return;
    const items = [...doc.querySelectorAll<HTMLElement>('.item')];
    const cs = win.getComputedStyle(grid);
    const raw = cs.gridTemplateColumns;
    const tracks = raw.split(/\s+/).map((v) => parseFloat(v));
    // min-content und max-content: Klon außerhalb des Grids messen (position: absolute)
    const clone = (el: HTMLElement, w: string) => {
      const c = el.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;margin:0;width:${w}`;
      doc.body.appendChild(c);
      const r = c.getBoundingClientRect().width;
      c.remove();
      return r;
    };
    setM({
      cont: grid.getBoundingClientRect().width,
      gap: parseFloat(cs.columnGap) || 0,
      tracks,
      raw,
      minC: items.map((el) => clone(el, 'min-content')),
      maxC: items.map((el) => clone(el, 'max-content')),
      spill: items.map((el) => el.scrollWidth - el.clientWidth),
    });
  }, []);

  const valid = m !== null && m.tracks.length === 3 && m.tracks.every((t) => Number.isFinite(t));
  const calc = valid ? calcFr(s, m) : null;
  const total = valid ? m.tracks.reduce((a, b) => a + b, 0) + 2 * m.gap : 0;

  const computed: ComputedValue[] = valid
    ? [
        { label: 'grid-template-columns', value: m.raw, hint: 'getComputedStyle(): aufgelöste Spurgrößen' },
        {
          label: 'Container',
          value: `${fmt(m.cont)}px`,
          hint: m.cont < s.width - 0.5 ? `von der Vorschau auf ${fmt(m.cont)}px begrenzt` : 'Inhaltsbreite des Grids',
        },
        {
          label: 'Spuren + Gaps',
          value: `${fmt(total)}px`,
          hint: `${m.tracks.map(fmt).join(' + ')} + 2 × ${fmt(m.gap)}`,
        },
        ...(calc
          ? [
              calc.steps.length > 0 && calc.frozen.size < s.cols.filter((c) => flexFactor(c.track) > 0).length
                ? { label: '1fr', value: `${fmt(calc.fr)}px`, hint: 'nachgerechnet: Restplatz ÷ Summe der fr' }
                : { label: '1fr', value: '0px', hint: 'alle fr-Spuren stecken an ihrer Mindestgröße fest' },
            ]
          : []),
        ...(total - m.cont > 0.5
          ? [
              {
                label: 'Überlauf des Grids',
                value: `${fmt(total - m.cont)}px`,
                hint: 'so weit ragen die Spuren über den Container',
              },
            ]
          : []),
      ]
    : [];

  return (
    <Playground
      title="Track-Größen-Rechner"
      task={
        <p>
          Wähle für jede der drei Spalten eine Spurgröße und einen Inhalt. Starte mit dem Beispiel „Falle“: Alle Spalten
          sind <code>1fr</code>. Sind sie gleich breit? Vergleiche dann mit <code>minmax(0, 1fr)</code> und mit
          Prozentwerten plus <code>gap</code>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Beispiel laden"
            value={s.scenario}
            options={[
              ...(Object.keys(SCENARIOS) as Exclude<Scenario, 'custom'>[]).map((k) => ({
                value: k as Scenario,
                label: SCENARIOS[k].label,
              })),
              { value: 'custom', label: 'Eigene Einstellung' },
            ]}
            onChange={(v) => {
              if (v === 'custom') return;
              setS((p) => ({ ...p, scenario: v, cols: SCENARIOS[v].cols, fix: SCENARIOS[v].fix ?? 'none' }));
            }}
          />
          <Slider
            label="Breite des Containers"
            value={s.width}
            min={200}
            max={520}
            step={10}
            unit="px"
            onChange={setTop('width')}
          />
          <Slider label="gap" value={s.gap} min={0} max={48} step={4} unit="px" onChange={setTop('gap')} />
          {/* Die drei Spalten-Gruppen stehen nebeneinander, sobald Platz ist */}
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 16 }}
          >
            {s.cols.map((c, i) => (
              // min-width: 0, weil fieldset sonst min-content als Mindestbreite hat
              <fieldset
                key={i}
                className="pg-field"
                style={{
                  border: 0,
                  padding: 0,
                  margin: 0,
                  minWidth: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <legend className="pg-field-head" style={{ fontWeight: 700, marginBottom: 6 }}>
                  Spalte {i + 1}
                </legend>
                <Select
                  label={`Spurgröße Spalte ${i + 1}`}
                  value={c.track}
                  options={TRACKS}
                  onChange={setCol(i, 'track')}
                />
                {c.track === 'px' && (
                  <Slider
                    label={`Breite Spalte ${i + 1}`}
                    value={c.px}
                    min={40}
                    max={400}
                    step={10}
                    unit="px"
                    onChange={setCol(i, 'px')}
                  />
                )}
                {c.track === 'pct' && (
                  <Slider
                    label={`Prozent Spalte ${i + 1}`}
                    value={c.pct}
                    min={10}
                    max={100}
                    step={1}
                    unit="%"
                    onChange={setCol(i, 'pct')}
                  />
                )}
                <Select
                  label={`Inhalt Spalte ${i + 1}`}
                  value={c.content}
                  options={CONTENTS}
                  onChange={setCol(i, 'content')}
                />
              </fieldset>
            ))}
          </div>
          <Segmented
            label="Am Item"
            value={s.fix}
            options={[
              { value: 'none', label: 'nichts' },
              { value: 'min0', label: 'min-width: 0' },
              { value: 'anywhere', label: 'overflow-wrap: anywhere' },
            ]}
            onChange={setTop('fix')}
          />
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: Grid mit drei Spalten"
          html={html}
          css={`
            ${VISUAL_CSS}\n${css}
          `}
          minHeight={150}
          onRender={onRender}
        />
      }
      computed={computed}
      result={valid ? <Explain s={s} m={m} calc={calc} total={total} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Die Spurgrößen liest dein Browser live aus (<code>getComputedStyle(grid).gridTemplateColumns</code>).
          min-content und max-content der Items misst er an unsichtbaren Kopien. Die fr-Rechnung ist eine Nachrechnung
          von „Find the Size of an fr“ aus der Spezifikation: Die Größen der nicht flexiblen Spuren übernimmt sie aus
          der Messung. Farben, Schraffur (sichtbar in den Gaps) und das <code>max-width</code> des Containers in
          schmalen Vorschauen dienen nur der Darstellung.
        </>
      }
    />
  );
}

/** Erklärt das Ergebnis. Grundlage sind die gemessenen Werte und die eigene fr-Rechnung. */
function Explain({ s, m, calc, total }: { s: State; m: Measured; calc: FrCalc | null; total: number }) {
  const parts: ReactNode[] = [];
  const name = (i: number) => `Spalte ${i + 1}`;
  const autoMinWord = (i: number) =>
    s.cols[i].content === 'img'
      ? 'das Bild'
      : s.cols[i].content === 'word'
        ? 'das lange Wort'
        : s.cols[i].content === 'sentence'
          ? 'das längste Wort im Satz'
          : 'das Wort';

  // 1. fr-Rechnung
  if (calc) {
    const first = calc.steps[0];
    parts.push(
      <p key="free">
        <strong>Restplatz für fr:</strong> Container {fmt(m.cont)}px − 2 Gaps à {fmt(m.gap)}px
        {calc.nonFlex > 0 ? <> − nicht flexible Spuren {fmt(calc.nonFlex)}px</> : null} ={' '}
        <strong>{fmt(calc.free)}px</strong>. Die Gaps zählen dabei wie feste Spuren.
      </p>,
    );
    calc.steps.forEach((st, r) => {
      const frozenText = st.frozen.map((i) => {
        const c = s.cols[i];
        const why =
          c.track === 'mm100' ? (
            <>
              <code>minmax(100px, 1fr)</code> verlangt mindestens 100px
            </>
          ) : s.fix === 'anywhere' ? (
            <>
              <code>{c.track}</code> = <code>minmax(auto, {c.track})</code>, die automatische Mindestgröße ist
              min-content ({fmt(calc.base[i])}px, mit <code>overflow-wrap: anywhere</code> gemessen)
            </>
          ) : (
            <>
              <code>{c.track}</code> = <code>minmax(auto, {c.track})</code>. Ihr Minimum ist die automatische
              Mindestgröße, hier min-content: {autoMinWord(i)} braucht {fmt(calc.base[i])}px
            </>
          );
        return (
          <span key={i}>
            {' '}
            {name(i)} bekäme {st.fr > 0 ? `${fmt(st.fr * flexFactor(c.track))}px` : 'nichts'}, aber {why}. Der Browser
            behandelt sie deshalb als feste Spur mit {fmt(calc.base[i])}px.
          </span>
        );
      });
      parts.push(
        <p key={`r${r}`}>
          {r === 0 ? (
            <>
              Summe der fr = {first.sumFlex}.{' '}
              <strong>
                1fr = {fmt(st.leftover)}px ÷ {st.sumFlex}
              </strong>{' '}
              = <strong>{fmt(st.fr)}px</strong>.
            </>
          ) : (
            <>
              Neue Runde ohne die eingefrorenen Spuren: {fmt(st.leftover)}px ÷ {st.sumFlex} ={' '}
              <strong>{fmt(st.fr)}px</strong> pro fr.
            </>
          )}
          {frozenText}
          {st.leftover < 0 && r === 0 ? ' Der Restplatz ist negativ: Für fr bleibt nichts übrig.' : null}
        </p>,
      );
    });
    if (calc.frozen.size > 0 && calc.frozen.size === s.cols.filter((c) => flexFactor(c.track) > 0).length) {
      parts.push(
        <p key="allfrozen">
          Alle fr-Spuren sind eingefroren. Sie behalten ihre Mindestgröße, für <code>fr</code> bleibt kein Platz übrig.
        </p>,
      );
    }
    const mismatch = calc.expected.some((e, i) => e !== null && !near(e, m.tracks[i]));
    parts.push(
      mismatch ? (
        <p key="cmp">
          <strong>Hinweis:</strong> Die Nachrechnung (
          {calc.expected.map((e, i) => (e === null ? `${fmt(m.tracks[i])}` : fmt(e))).join(' / ')}px) weicht von der
          Messung ({m.tracks.map(fmt).join(' / ')}px) ab. Die Rechnung hier ist vereinfacht, maßgeblich ist der Browser.
        </p>
      ) : (
        <p key="cmp">
          Nachgerechnet:{' '}
          {calc.expected
            .map((e, i) => (e === null ? null : `${name(i)} ${fmt(e)}px`))
            .filter(Boolean)
            .join(', ')}
          . Das stimmt mit der Messung überein.
        </p>
      ),
    );
  }

  // 2. Die anderen Spuren (gleiche Spalten werden zusammengefasst)
  const perCol: { key: string; cols: number[]; text: ReactNode }[] = [];
  s.cols.forEach((c, i) => {
    const t = m.tracks[i];
    let text: ReactNode = null;
    if (c.track === 'px') {
      text = (
        <>
          <code>{c.px}px</code> ist fest: {fmt(t)}px, egal welcher Inhalt drinsteht.
        </>
      );
    } else if (c.track === 'pct') {
      text = (
        <>
          <code>{c.pct}%</code> bezieht sich auf die Breite des Containers: {c.pct}% von {fmt(m.cont)}px = {fmt(t)}px.
          Die Gaps kommen obendrauf.
        </>
      );
    } else if (c.track === 'auto') {
      const atMax = near(t, m.maxC[i]);
      text = calc ? (
        <>
          <code>auto</code> = <code>minmax(auto, auto)</code>: Die Spur wächst bis höchstens max-content (
          {fmt(m.maxC[i])}px), bevor fr den Rest bekommt. Gemessen: {fmt(t)}px
          {atMax
            ? ', also max-content.'
            : '. Der Platz reicht nicht bis max-content: Die auto-Spur bekommt den freien Platz, bevor die fr-Spuren an der Reihe sind.'}{' '}
          Gestreckt wird sie nicht, weil die fr-Spuren den Restplatz nehmen.
        </>
      ) : (
        <>
          <code>auto</code> ohne fr-Spuren daneben: Die Spur wächst bis max-content ({fmt(m.maxC[i])}px). Bleibt dann
          noch Platz, streckt <code>justify-content: normal</code> alle auto-Spuren gleichmäßig. Gemessen: {fmt(t)}px.
        </>
      );
    } else if (c.track === 'min-content') {
      text = (
        <>
          <code>min-content</code>: so schmal wie das längste unteilbare Stück, {fmt(t)}px.
        </>
      );
    } else if (c.track === 'max-content') {
      text = (
        <>
          <code>max-content</code>: Inhalt ohne Umbruch, {fmt(t)}px
          {t > m.cont ? ', breiter als der ganze Container' : ''}.
        </>
      );
    } else if (c.track === 'fit') {
      const autoMin = s.fix === 'min0' ? 0 : m.minC[i];
      const e = Math.max(autoMin, Math.min(150, m.maxC[i]));
      text = (
        <>
          <code>fit-content(150px)</code> = max(auto-Minimum, min(150px, max-content)) = max({fmt(autoMin)}, min(150,{' '}
          {fmt(m.maxC[i])})) = {fmt(e)}px. Gemessen: {fmt(t)}px.
          {t < e - 1 ? ' Der Platz reicht nicht ganz, deshalb bleibt die Spur darunter.' : ''}
        </>
      );
    }
    if (!text) return;
    // auto und fit-content hängen im Text vom Inhalt ab, die anderen nicht
    const key = `${trackValue(c)}|${fmt(t)}|${c.track === 'auto' || c.track === 'fit' ? c.content : ''}`;
    const prev = perCol.find((p) => p.key === key);
    if (prev) prev.cols.push(i);
    else perCol.push({ key, cols: [i], text });
  });
  perCol.forEach((p) =>
    parts.push(
      <p key={p.key}>
        {p.cols.length === 1
          ? name(p.cols[0])
          : `Spalten ${p.cols
              .map((i) => i + 1)
              .join(', ')
              .replace(/, (\d)$/, ' und $1')}`}
        : {p.text}
      </p>,
    ),
  );

  // 3. Gleich breite Spalten?
  const allSameFr = s.cols.every((c) => c.track === s.cols[0].track) && flexFactor(s.cols[0].track) > 0;
  if (allSameFr) {
    const equal = m.tracks.every((t) => near(t, m.tracks[0]));
    parts.push(
      <p key="eq">
        {equal ? (
          <>Alle drei Spalten sind gleich breit ({fmt(m.tracks[0])}px).</>
        ) : (
          <>
            <strong>Obwohl alle Spalten {trackValue(s.cols[0])} sind, sind sie unterschiedlich breit.</strong> Grund:
            Die automatische Mindestgröße einer Spalte ist größer als ihr Anteil. Abhilfe: <code>minmax(0, 1fr)</code>{' '}
            als Spurgröße oder <code>min-width: 0</code> am Item
            {s.cols.some((c) => c.content === 'img') ? (
              <>
                . Beim Bild hilft <code>overflow-wrap</code> nicht.
              </>
            ) : (
              <>
                . Bei Text verkleinert auch <code>overflow-wrap: anywhere</code> die min-content-Größe.
              </>
            )}
          </>
        )}
      </p>,
    );
  }

  // 4. Überlauf
  const spills = m.spill.map((v, i) => (v > 1 ? i : -1)).filter((i) => i >= 0);
  if (spills.length > 0) {
    parts.push(
      <p key="spill">
        {spills.map((i) => `${name(i)}: Der Inhalt ragt ${fmt(m.spill[i])}px aus seiner Spur.`).join(' ')} Die Spur ist
        schmaler als min-content. Das passiert, wenn das Minimum der Spur nicht vom Inhalt abhängt: bei px, %,{' '}
        <code>minmax(0, 1fr)</code>, <code>minmax(100px, 1fr)</code> oder mit <code>min-width: 0</code>. Für Text hilft
        zusätzlich <code>overflow-wrap: anywhere</code>, ein Bild braucht <code>max-width: 100%</code>.
      </p>,
    );
  }
  if (total - m.cont > 0.5) {
    const pctCols = s.cols.filter((c) => c.track === 'pct');
    const pctSum = pctCols.reduce((sum, c) => sum + c.pct, 0);
    parts.push(
      <p key="over">
        <strong>Das Grid läuft {fmt(total - m.cont)}px über.</strong>{' '}
        {pctCols.length > 0 && pctSum <= 100 ? (
          <>
            Die Prozentwerte ergeben zusammen {pctSum}%, die Gaps ({fmt(2 * m.gap)}px) kommen aber dazu. Prozent kennt
            die Gaps nicht. <code>fr</code> verteilt dagegen nur den Platz, der nach den Gaps übrig bleibt.
          </>
        ) : (
          <>Die Spuren und die Gaps brauchen zusammen mehr Platz, als der Container hat.</>
        )}
      </p>,
    );
  }
  return <>{parts}</>;
}
