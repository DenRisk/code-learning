'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/flex-size.css';

// Flex-Rechner: rechnet "Resolving Flexible Lengths" (CSS Flexbox 1, §9.7) selbst nach
// und vergleicht das Ergebnis mit den Breiten, die der Browser in der Vorschau misst.

type Key = 'a' | 'b' | 'c';
type Kw = 'custom' | 'initial' | 'auto' | 'none' | '1' | '2';
type Basis = 'auto' | 'content' | '0' | '0%' | '50px' | '100px' | '150px' | '200px' | '300px' | '25%' | '50%';
type Width = 'auto' | '100px' | '200px';
type Text = 'short' | 'long';

interface Item {
  kw: Kw;
  grow: number;
  shrink: number;
  basis: Basis;
  width: Width;
  text: Text;
}

interface State {
  container: number;
  minWidth: 'auto' | '0';
  edit: Key;
  preset: PresetId;
  items: Record<Key, Item>;
}

const KEYS: Key[] = ['a', 'b', 'c'];
const NAMES: Record<Key, string> = { a: 'A', b: 'B', c: 'C' };
const COLORS: Record<Key, string> = { a: '#bfe0ff', b: '#fde7c8', c: '#d4f0cf' };
const TEXTS: Record<Text, string> = {
  short: 'Kurz',
  long: 'Ein langer Text mit Donaudampfschiff',
};

/** Was die Kurzformen laut Spezifikation bedeuten. Bei Zahlen zeigen Browser die Basis als 0%. */
const EXPAND: Record<Exclude<Kw, 'custom'>, Pick<Item, 'grow' | 'shrink' | 'basis'>> = {
  initial: { grow: 0, shrink: 1, basis: 'auto' },
  auto: { grow: 1, shrink: 1, basis: 'auto' },
  none: { grow: 0, shrink: 0, basis: 'auto' },
  '1': { grow: 1, shrink: 1, basis: '0%' },
  '2': { grow: 2, shrink: 1, basis: '0%' },
};

const item = (kw: Exclude<Kw, 'custom'>, text: Text, width: Width = 'auto'): Item => ({ kw, ...EXPAND[kw], width, text });
const custom = (grow: number, shrink: number, basis: Basis, text: Text = 'short', width: Width = 'auto'): Item => ({
  kw: 'custom',
  grow,
  shrink,
  basis,
  width,
  text,
});

type PresetId = 'initial' | 'flex1' | 'flexauto' | 'flexnone' | 'flex1long' | 'ratio' | 'shrink' | 'sumlt1' | 'basiswidth' | 'eigene';

const PRESETS: { value: PresetId; label: string; container: number; minWidth?: 'auto' | '0'; items?: Record<Key, Item> }[] = [
  { value: 'initial', label: 'flex: initial (Standard)', container: 480, items: { a: item('initial', 'short'), b: item('initial', 'long'), c: item('initial', 'short') } },
  { value: 'flex1', label: 'flex: 1 bei allen', container: 480, items: { a: item('1', 'short'), b: item('1', 'long'), c: item('1', 'short') } },
  { value: 'flexauto', label: 'flex: auto, verschiedener Inhalt', container: 480, items: { a: item('auto', 'short'), b: item('auto', 'long'), c: item('auto', 'short') } },
  { value: 'flexnone', label: 'flex: none, Container zu schmal', container: 260, items: { a: item('none', 'short'), b: item('none', 'long'), c: item('none', 'short') } },
  { value: 'flex1long', label: 'flex: 1, aber ein langes Wort', container: 300, items: { a: item('1', 'short'), b: item('1', 'long'), c: item('1', 'short') } },
  { value: 'ratio', label: 'flex: 2 neben flex: 1', container: 480, items: { a: item('2', 'short'), b: item('1', 'short'), c: item('1', 'short') } },
  { value: 'shrink', label: 'Schrumpfen nach Basisgröße', container: 450, items: { a: custom(0, 1, '100px'), b: custom(0, 1, '200px'), c: custom(0, 1, '300px') } },
  { value: 'sumlt1', label: 'Summe flex-grow kleiner als 1', container: 480, items: { a: custom(0.25, 1, '100px'), b: custom(0.25, 1, '100px'), c: custom(0.25, 1, '100px') } },
  { value: 'basiswidth', label: 'flex-basis gegen width', container: 480, items: { a: custom(0, 1, 'auto', 'short', '200px'), b: custom(0, 1, '100px', 'short', '200px'), c: custom(0, 1, 'content', 'short', '200px') } },
  { value: 'eigene', label: 'Eigene Einstellung', container: 480 },
];

const START: State = {
  container: 480,
  minWidth: 'auto',
  edit: 'a',
  preset: 'initial',
  items: PRESETS[0].items!,
};

const BASIS_OPTIONS: { value: Basis; label: string }[] = [
  { value: 'auto', label: 'auto' },
  { value: 'content', label: 'content' },
  { value: '0', label: '0' },
  { value: '0%', label: '0%' },
  { value: '50px', label: '50px' },
  { value: '100px', label: '100px' },
  { value: '150px', label: '150px' },
  { value: '200px', label: '200px' },
  { value: '300px', label: '300px' },
  { value: '25%', label: '25%' },
  { value: '50%', label: '50%' },
];

const num = (n: number) => String(n);
const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const fmt2 = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
const px = (n: number) => `${fmt(n)}px`;
const signed = (n: number) => (Math.abs(n) < 0.05 ? '0px' : `${n > 0 ? '+' : '−'}${fmt(Math.abs(n))}px`);

function flexDecl(it: Item) {
  return it.kw === 'custom' ? `${num(it.grow)} ${num(it.shrink)} ${it.basis}` : it.kw;
}

// Nur zur Darstellung. Beeinflusst keine Größen (Outline und Schatten nehmen keinen Platz ein).
const VISUAL_CSS = `.scroller{overflow-x:auto;padding:4px 2px 8px}
.container{position:relative;max-width:100%;outline:2px dashed #b9a5c4;outline-offset:2px;min-height:44px}
.item{box-shadow:inset 0 0 0 1px #5b4a63;color:#1e1226;font-size:15px;line-height:1.35}
.a{background:${COLORS.a}}.b{background:${COLORS.b}}.c{background:${COLORS.c}}
.item b{font-family:ui-monospace,monospace}`;

/* ---------- Der Algorithmus (CSS Flexbox 1, §9.7) ---------- */

interface AlgoItem {
  base: number;
  min: number;
  grow: number;
  shrink: number;
}

interface Round {
  remaining: number;
  /** Summe der Faktoren der nicht eingefrorenen Items */
  sumFactors: number;
  /** true, wenn die Summe < 1 war und deshalb nur ein Teil verteilt wurde */
  partial: boolean;
  /** Ziel vor dem Begrenzen auf die Mindestgröße */
  targets: number[];
  /** In dieser Runde wegen Mindestgröße eingefroren */
  frozenByMin: number[];
  /** In dieser Runde aktive Items */
  active: number[];
}

interface Result {
  growing: boolean;
  hyp: number[];
  sumHyp: number;
  initialFree: number;
  inflexible: number[];
  rounds: Round[];
  final: number[];
}

/**
 * Löst die flexiblen Längen einer Zeile auf. Items ohne Padding, Border und Margin, ohne max-width:
 * Innen- und Außengröße sind gleich. Mit Begrenzung auf die Mindestgröße und Schleife (Schritt 4d/4e).
 */
function resolve(items: AlgoItem[], inner: number): Result {
  const n = items.length;
  const hyp = items.map((it) => Math.max(it.base, it.min));
  const sumHyp = hyp.reduce((a, b) => a + b, 0);
  const growing = sumHyp < inner;
  const factor = (i: number) => (growing ? items[i].grow : items[i].shrink);

  const target = items.map((it) => it.base);
  const frozen = new Array<boolean>(n).fill(false);
  const inflexible: number[] = [];
  for (let i = 0; i < n; i++) {
    const it = items[i];
    if (factor(i) === 0 || (growing && it.base > hyp[i]) || (!growing && it.base < hyp[i])) {
      frozen[i] = true;
      target[i] = hyp[i];
      inflexible.push(i);
    }
  }
  const used = () => items.reduce((sum, it, i) => sum + (frozen[i] ? target[i] : it.base), 0);
  const initialFree = inner - used();

  const rounds: Round[] = [];
  for (let guard = 0; guard < 10 && frozen.some((f) => !f); guard++) {
    const active = items.map((_, i) => i).filter((i) => !frozen[i]);
    let remaining = inner - used();
    const sumFactors = active.reduce((s, i) => s + factor(i), 0);
    let partial = false;
    if (sumFactors < 1) {
      const scaled = initialFree * sumFactors;
      if (Math.abs(scaled) < Math.abs(remaining)) {
        remaining = scaled;
        partial = true;
      }
    }
    if (remaining !== 0) {
      if (growing) {
        for (const i of active) target[i] = items[i].base + (remaining * items[i].grow) / sumFactors;
      } else {
        // scaled flex shrink factor = flex-shrink × (innere) Basisgröße
        const sumScaled = active.reduce((s, i) => s + items[i].shrink * items[i].base, 0);
        for (const i of active) {
          target[i] = sumScaled > 0 ? items[i].base - (Math.abs(remaining) * items[i].shrink * items[i].base) / sumScaled : items[i].base;
        }
      }
    }
    const before = active.map((i) => target[i]);
    // Begrenzen: Mindestgröße, Content-Box nicht negativ
    let total = 0;
    const viol = new Map<number, number>();
    for (const i of active) {
      const clamped = Math.max(target[i], items[i].min, 0);
      viol.set(i, clamped - target[i]);
      total += clamped - target[i];
      target[i] = clamped;
    }
    const frozenByMin: number[] = [];
    if (Math.abs(total) < 1e-9) {
      for (const i of active) frozen[i] = true;
    } else if (total > 0) {
      for (const i of active)
        if (viol.get(i)! > 0) {
          frozen[i] = true;
          frozenByMin.push(i);
        }
    } else {
      // Kein max-width im Playground: negative Verletzungen kommen nicht vor
      for (const i of active) if (viol.get(i)! < 0) frozen[i] = true;
    }
    rounds.push({ remaining, sumFactors, partial, targets: before, frozenByMin, active });
  }
  return { growing, hyp, sumHyp, initialFree, inflexible, rounds, final: target };
}

/* ---------- Messung ---------- */

interface Measured {
  /** CSS, mit dem gemessen wurde. Passt es nicht zum aktuellen CSS, ist die Messung veraltet. */
  css: string;
  inner: number;
  widths: number[];
  minContent: number[];
  maxContent: number[];
  /** getComputedStyle: flex-grow, flex-shrink, flex-basis */
  computed: string[];
  overflow: number;
}

/** Playground: Flex-Rechner mit drei Items */
export default function FlexSizePlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const cur = s.items[s.edit];
  const setItem = (patch: Partial<Item>) =>
    setS((p) => ({ ...p, preset: 'eigene', items: { ...p.items, [p.edit]: { ...p.items[p.edit], ...patch } } }));

  const applyPreset = (id: PresetId) => {
    const pr = PRESETS.find((x) => x.value === id)!;
    setS((p) => (pr.items ? { ...p, preset: id, container: pr.container, minWidth: pr.minWidth ?? 'auto', items: pr.items } : { ...p, preset: id }));
  };

  const css = `.container {
  display: flex;
  width: ${s.container}px;
}
.item {${s.minWidth === '0' ? '\n  min-width: 0;' : ' /* min-width: auto (Standard) */'}
}
.item span {
  display: block;   /* Innenabstand im Kind: */
  padding: 6px 8px; /* das Item selbst hat kein Padding */
}
${KEYS.map((k) => {
  const it = s.items[k];
  return `.${k} {\n  flex: ${flexDecl(it)};${it.width !== 'auto' ? `\n  width: ${it.width};` : ''}\n}`;
}).join('\n')}`;

  const fullCss = `${VISUAL_CSS}\n${css}`;

  const html = `<div class="scroller" tabindex="0" role="region" aria-label="Flex-Container, waagerecht scrollbar"><div class="container">${KEYS.map(
    (k) => `<div class="item ${k}"><span><b>${NAMES[k]}</b> ${TEXTS[s.items[k].text]}</span></div>`,
  ).join('')}</div></div>`;

  const shownHtml = `<div class="container">\n${KEYS.map((k) => `  <div class="item ${k}"><span>${NAMES[k]} ${TEXTS[s.items[k].text]}</span></div>`).join('\n')}\n</div>`;

  const onRender = useCallback((doc: Document) => {
    const cont = doc.querySelector<HTMLElement>('.container');
    const win = doc.defaultView;
    const style = doc.getElementById('pg-css');
    if (!cont || !win || !style) return;
    const els = KEYS.map((k) => doc.querySelector<HTMLElement>(`.item.${k}`));
    if (els.some((e) => !e)) return;
    const clone = (el: HTMLElement, w: string) => {
      const c = el.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      c.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;flex:none;width:${w};min-width:0;max-width:none`;
      cont.appendChild(c);
      const r = c.getBoundingClientRect().width;
      c.remove();
      return r;
    };
    const crect = cont.getBoundingClientRect();
    const rects = els.map((e) => e!.getBoundingClientRect());
    setM({
      css: style.textContent ?? '',
      inner: crect.width,
      widths: rects.map((r) => r.width),
      minContent: els.map((e) => clone(e!, 'min-content')),
      maxContent: els.map((e) => clone(e!, 'max-content')),
      computed: els.map((e) => {
        const cs = win.getComputedStyle(e!);
        return `${cs.flexGrow} ${cs.flexShrink} ${cs.flexBasis}`;
      }),
      overflow: Math.max(0, rects[rects.length - 1].right - crect.right),
    });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;

  // Eingaben für den Algorithmus aus Einstellungen und gemessenen Inhaltsgrößen
  let algo: { input: AlgoItem[]; res: Result; noMin: Result } | null = null;
  if (fresh) {
    const input = KEYS.map((k, i): AlgoItem => {
      const it = s.items[k];
      const widthPx = it.width === 'auto' ? null : parseFloat(it.width);
      let base: number;
      if (it.basis === 'content' || (it.basis === 'auto' && widthPx === null)) base = fresh.maxContent[i];
      else if (it.basis === 'auto') base = widthPx!;
      else if (it.basis.endsWith('%')) base = (parseFloat(it.basis) / 100) * fresh.inner;
      else base = parseFloat(it.basis);
      // Automatische Mindestgröße (vereinfacht, §4.5): min-content, höchstens eine feste width
      const autoMin = widthPx === null ? fresh.minContent[i] : Math.min(fresh.minContent[i], widthPx);
      return { base, min: s.minWidth === 'auto' ? autoMin : 0, grow: it.grow, shrink: it.shrink };
    });
    algo = {
      input,
      res: resolve(input, fresh.inner),
      noMin: resolve(
        input.map((x) => ({ ...x, min: 0 })),
        fresh.inner,
      ),
    };
  }

  const computed: ComputedValue[] = fresh
    ? [
        {
          label: 'Container (innen)',
          value: px(fresh.inner),
          hint: fresh.inner < s.container - 0.5 ? `von der Vorschau auf ${px(fresh.inner)} begrenzt` : 'getBoundingClientRect()',
        },
        ...KEYS.map((k, i) => ({
          label: `flex von ${NAMES[k]}`,
          value: fresh.computed[i],
          hint: `getComputedStyle: grow shrink basis${s.items[k].kw !== 'custom' ? ` (aus flex: ${s.items[k].kw})` : ''}`,
        })),
        ...(fresh.overflow > 0.5 ? [{ label: 'Überlauf', value: px(fresh.overflow), hint: 'so weit ragen die Items über den Container' }] : []),
      ]
    : [];

  return (
    <Playground
      title="Flex-Rechner"
      task={
        <p>
          Wähle ein Szenario oder stell die drei Items selbst ein. Der Rechner verteilt den freien Platz nach CSS Flexbox §9.7 und
          vergleicht das Ergebnis mit den Breiten, die dein Browser misst. Zieh den Container schmaler, bis die Items schrumpfen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Szenario" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Slider label="Breite des Containers" value={s.container} min={150} max={700} step={10} unit="px" onChange={(v) => setS((p) => ({ ...p, container: v }))} />
          <Segmented
            label="min-width der Items"
            value={s.minWidth}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '0', label: '0' },
            ]}
            onChange={(v) => setS((p) => ({ ...p, preset: 'eigene', minWidth: v }))}
          />
          <Segmented
            label="Item bearbeiten"
            value={s.edit}
            options={KEYS.map((k) => ({ value: k, label: NAMES[k] }))}
            onChange={(v) => setS((p) => ({ ...p, edit: v }))}
          />
          <Select
            label={`flex von ${NAMES[s.edit]} (Kurzform)`}
            value={cur.kw}
            options={[
              { value: 'custom', label: 'drei Werte (Regler unten)' },
              { value: 'initial', label: 'flex: initial' },
              { value: 'auto', label: 'flex: auto' },
              { value: 'none', label: 'flex: none' },
              { value: '1', label: 'flex: 1' },
              { value: '2', label: 'flex: 2' },
            ]}
            onChange={(v) => setItem(v === 'custom' ? { kw: v } : { kw: v, ...EXPAND[v] })}
          />
          <Slider label={`flex-grow von ${NAMES[s.edit]}`} value={cur.grow} min={0} max={3} step={0.25} onChange={(v) => setItem({ kw: 'custom', grow: v })} />
          <Slider label={`flex-shrink von ${NAMES[s.edit]}`} value={cur.shrink} min={0} max={3} step={0.25} onChange={(v) => setItem({ kw: 'custom', shrink: v })} />
          <Select label={`flex-basis von ${NAMES[s.edit]}`} value={cur.basis} options={BASIS_OPTIONS} onChange={(v) => setItem({ kw: 'custom', basis: v })} />
          <Segmented
            label={`width von ${NAMES[s.edit]}`}
            value={cur.width}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '100px', label: '100px' },
              { value: '200px', label: '200px' },
            ]}
            onChange={(v) => setItem({ width: v })}
          />
          <Segmented
            label={`Inhalt von ${NAMES[s.edit]}`}
            value={cur.text}
            options={[
              { value: 'short', label: 'kurz' },
              { value: 'long', label: 'lang' },
            ]}
            onChange={(v) => setItem({ text: v })}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Flex-Container mit drei Items" html={html} css={fullCss} minHeight={110} onRender={onRender} />}
      aside={fresh && algo ? <Steps s={s} m={fresh} input={algo.input} res={algo.res} noMin={algo.noMin} /> : null}
      computed={computed}
      result={fresh && algo ? <Explain s={s} m={fresh} input={algo.input} res={algo.res} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Die Rechnung folgt CSS Flexbox 1, §9.7, mit der Schleife für die Mindestgröße. Vereinfacht: Die Items haben kein Padding,
          keine Border, keinen Margin und kein <code>max-width</code>, der Container hat kein <code>gap</code>. Die automatische
          Mindestgröße (<code>min-width: auto</code>) nimmt der Rechner als min-content, höchstens eine feste <code>width</code>
          (vereinfacht nach §4.5). min-content und max-content misst dein Browser an unsichtbaren Kopien der Items, die Endbreiten
          mit <code>getBoundingClientRect</code>. Farben, Rahmen und die gestrichelte Linie dienen nur der Darstellung.
        </>
      }
    />
  );
}

/* ---------- Rechenschritte als Liste und Tabelle ---------- */

function Steps({ s, m, input, res, noMin }: { s: State; m: Measured; input: AlgoItem[]; res: Result; noMin: Result }) {
  const first = res.rounds[0];
  const factorOf = (i: number) => (res.growing ? input[i].grow : input[i].shrink);
  const mismatch = KEYS.filter((_, i) => Math.abs(res.final[i] - m.widths[i]) > 1);
  const minMatters = KEYS.filter((_, i) => Math.abs(res.final[i] - noMin.final[i]) > 1);
  // Items, die an ihrer Mindestgröße hängen und dadurch größer sind als ohne
  const held = KEYS.map((_, i) => i).filter((i) => input[i].min > 0 && Math.abs(res.final[i] - input[i].min) < 0.5 && res.final[i] > noMin.final[i] + 1);
  const sumScaled = first ? first.active.reduce((a, i) => a + input[i].shrink * input[i].base, 0) : 0;

  return (
    <div className="pg-diagram">
      <ol className="fs-steps">
        <li>
          <strong>Basisgröße und hypothetische Größe:</strong> Summe der hypothetischen Größen {px(res.sumHyp)}, Container innen{' '}
          {px(m.inner)}. {res.growing ? 'Es ist Platz übrig: Die Items wachsen (flex-grow).' : 'Es fehlt Platz oder es passt genau: Die Items schrumpfen (flex-shrink).'}
        </li>
        <li>
          <strong>Freier Platz:</strong> {px(m.inner)} minus Basisgrößen
          {res.inflexible.length > 0 ? <> (eingefrorene Items mit hypothetischer Größe)</> : null} ={' '}
          <strong>
            {signed(res.initialFree)} ({res.initialFree >= 0 ? 'positiv' : 'negativ'})
          </strong>
          .
          {res.inflexible.length > 0 ? (
            <>
              {' '}
              Eingefroren, weil Faktor 0 oder Mindestgröße: {res.inflexible.map((i) => NAMES[KEYS[i]]).join(', ')}.
            </>
          ) : null}
        </li>
        {res.growing ? (
          <li>
            <strong>Wachsen:</strong>{' '}
            {first ? (
              <>
                Summe flex-grow = {fmt2(first.sumFactors)}.{' '}
                {first.partial ? (
                  <>
                    Kleiner als 1: Verteilt wird nur {fmt2(first.sumFactors)} × {px(res.initialFree)} = {px(first.remaining)}.{' '}
                  </>
                ) : null}
                Jedes Item bekommt {px(first.remaining)} × eigener Faktor ÷ {fmt2(first.sumFactors)}.
              </>
            ) : (
              <>Kein Item kann wachsen, der Platz bleibt frei.</>
            )}
          </li>
        ) : (
          <li>
            <strong>Schrumpfen:</strong>{' '}
            {first ? (
              <>
                Faktor = flex-shrink × Basisgröße (scaled flex shrink factor). Summe = {fmt(sumScaled)}. Jedes Item gibt{' '}
                {px(Math.abs(first.remaining))} × eigener Faktor ÷ {fmt(sumScaled)} ab.
              </>
            ) : (
              <>Kein Item kann schrumpfen.</>
            )}
          </li>
        )}
        <li>
          <strong>Endgrößen:</strong>{' '}
          {res.rounds.length > 1 ? (
            <>
              {res.rounds.length} Runden. Nach Runde 1 hat die Mindestgröße gegriffen (
              {res.rounds
                .flatMap((r) => r.frozenByMin)
                .map((i) => NAMES[KEYS[i]])
                .join(', ')}{' '}
              eingefroren), der Rest wurde neu verteilt.
            </>
          ) : res.rounds.length === 1 && res.rounds[0].frozenByMin.length > 0 ? (
            <>
              Die Mindestgröße hat gegriffen ({res.rounds[0].frozenByMin.map((i) => NAMES[KEYS[i]]).join(', ')}), danach war
              nichts mehr zu verteilen.
            </>
          ) : (
            <>Basisgröße plus bzw. minus Anteil, eine Runde genügt.</>
          )}
        </li>
      </ol>
      <div className="fs-table-wrap" tabIndex={0} role="region" aria-label="Rechenschritte als Tabelle, waagerecht scrollbar">
        <table className="fs-table">
          <caption>Rechnung (berechnet) und Messung (Browser) in px</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Basis&shy;größe</th>
              <th scope="col">Mindest&shy;größe</th>
              <th scope="col">Hypothe&shy;tisch</th>
              <th scope="col">{res.growing ? 'flex-grow' : 'shrink × Basis'}</th>
              <th scope="col">Anteil</th>
              <th scope="col">Berechnet</th>
              <th scope="col">Gemessen</th>
            </tr>
          </thead>
          <tbody>
            {KEYS.map((k, i) => {
              const f = factorOf(i);
              const bad = Math.abs(res.final[i] - m.widths[i]) > 1;
              return (
                <tr key={k}>
                  <th scope="row">
                    <span className="fs-swatch" style={{ background: COLORS[k] }} aria-hidden="true" />
                    {NAMES[k]}
                  </th>
                  <td>{fmt(input[i].base)}</td>
                  <td>{s.minWidth === 'auto' ? fmt(input[i].min) : '0'}</td>
                  <td>{fmt(res.hyp[i])}</td>
                  <td>{res.growing ? fmt2(f) : `${fmt2(f)} × ${fmt(input[i].base)} = ${fmt(f * input[i].base)}`}</td>
                  <td>{signed(res.final[i] - input[i].base)}</td>
                  <td>{fmt(res.final[i])}</td>
                  <td className={bad ? 'fs-bad' : undefined}>
                    {fmt(m.widths[i])}
                    {bad ? ' ≠' : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {mismatch.length > 0 && (
        <p className="fs-warn" role="status">
          Rechnung und Messung weichen bei {mismatch.map((k) => NAMES[k]).join(', ')} um mehr als 1px ab. Der Rechner ist vereinfacht
          (siehe Hinweis unten). Häufigster Grund ist die automatische Mindestgröße, mehr in{' '}
          <Link href="/css/flex-min-width/">Automatische Mindestgröße und min-width: 0</Link>.
        </p>
      )}
      {mismatch.length === 0 && minMatters.length > 0 && held.length > 0 && (
        <p className="fs-warn">
          Die automatische Mindestgröße (<code>min-width: auto</code>, hier min-content) hält{' '}
          {held.map((i) => `${NAMES[KEYS[i]]} bei ${px(res.final[i])}`).join(', ')} fest. Der Rest wird unter den anderen Items neu
          verteilt. Ohne Mindestgröße wäre es so: {KEYS.map((k, i) => `${NAMES[k]} ${px(noMin.final[i])}`).join(', ')}. Stell{' '}
          <code>min-width</code> auf 0 und vergleiche. Mehr in{' '}
          <Link href="/css/flex-min-width/">Automatische Mindestgröße und min-width: 0</Link>.
        </p>
      )}
    </div>
  );
}

/** Erklärt das Ergebnis in Worten, aus Rechnung und Messung */
function Explain({ s, m, input, res }: { s: State; m: Measured; input: AlgoItem[]; res: Result }) {
  const parts: ReactNode[] = [];
  const kws = KEYS.map((k) => s.items[k].kw);
  const allSame = kws.every((k) => k === kws[0]) && kws[0] !== 'custom';
  const w = m.widths;
  const equal = Math.max(...w) - Math.min(...w) < 1;

  if (allSame) {
    const kw = kws[0];
    const ex = EXPAND[kw as Exclude<Kw, 'custom'>];
    parts.push(
      <p key="kw">
        <code>flex: {kw}</code> steht für <code>{`${ex.grow} ${ex.shrink} ${kw === '1' || kw === '2' ? '0' : ex.basis}`}</code>
        {kw === '1' || kw === '2' ? (
          <>
            {' '}
            (dein Browser zeigt die Basis als <code>{m.computed[0].split(' ')[2]}</code>)
          </>
        ) : null}
        .{' '}
        {kw === 'initial' && <>Die Items wachsen nicht (grow 0), dürfen aber schrumpfen.{res.growing ? ' Freier Platz bleibt rechts leer.' : ''}</>}
        {kw === 'none' && <>Die Items sind starr: Sie wachsen nicht und schrumpfen nicht. Ist der Container zu schmal, laufen sie über.</>}
        {kw === 'auto' && (
          <>
            Basis ist der Inhalt. Nur der <em>freie</em> Platz wird gleich verteilt, deshalb bleibt das Item mit mehr Inhalt breiter.
          </>
        )}
        {(kw === '1' || kw === '2') && <>Basis 0: Der ganze Platz ist frei und wird nach flex-grow verteilt.</>}
      </p>,
    );
  }

  if (res.growing && res.initialFree > 0.5) {
    const used = res.rounds[0];
    parts.push(
      <p key="g">
        Positiver freier Platz: {px(res.initialFree)}.{' '}
        {!used ? (
          <>Kein Item hat flex-grow über 0, der Platz bleibt ungenutzt.</>
        ) : used.partial ? (
          <>
            Die Summe von flex-grow ist {fmt2(used.sumFactors)}, also kleiner als 1. Laut Spezifikation wird dann nur dieser Anteil
            verteilt: {px(used.remaining)}. Der Rest bleibt frei.
          </>
        ) : (
          <>Er wird im Verhältnis von flex-grow verteilt.</>
        )}
      </p>,
    );
  } else if (!res.growing && res.initialFree < -0.5) {
    parts.push(
      <p key="s">
        Negativer freier Platz: {px(-res.initialFree)} fehlen.{' '}
        {res.rounds.length > 0 ? (
          <>
            Beim Schrumpfen zählt flex-shrink <strong>mal Basisgröße</strong>: Ein großes Item gibt mehr ab als ein kleines, auch bei
            gleichem flex-shrink.
          </>
        ) : (
          <>Kein Item darf schrumpfen (flex-shrink 0 oder schon an der Mindestgröße).</>
        )}
      </p>,
    );
  }

  if (equal && KEYS.some((k) => s.items[k].text !== s.items.a.text)) {
    parts.push(
      <p key="eq">
        Alle drei Items sind gleich breit ({px(w[0])}), obwohl der Inhalt verschieden lang ist. Das klappt, weil die Basis nicht vom
        Inhalt abhängt.
      </p>,
    );
  }

  const basisVsWidth = KEYS.map((k, i) => ({ k, i, it: s.items[k] })).filter(({ it }) => it.width !== 'auto');
  if (basisVsWidth.length > 0) {
    parts.push(
      <p key="bw">
        {basisVsWidth.map(({ k, i, it }) => (
          <span key={k}>
            {NAMES[k]}: <code>width: {it.width}</code>,{' '}
            {it.basis === 'auto' ? (
              <>
                <code>flex-basis: auto</code> übernimmt die width ({px(input[i].base)}).{' '}
              </>
            ) : it.basis === 'content' ? (
              <>
                <code>flex-basis: content</code> ignoriert die width und nimmt max-content ({px(input[i].base)}).{' '}
              </>
            ) : (
              <>
                <code>flex-basis: {it.basis}</code> gewinnt gegen die width (Basis {px(input[i].base)}).{' '}
              </>
            )}
          </span>
        ))}
      </p>,
    );
  }

  if (m.overflow > 0.5) {
    parts.push(
      <p key="o">
        Die Items ragen {px(m.overflow)} über den Container.{' '}
        {s.minWidth === 'auto' && KEYS.some((k, i) => input[i].min > 0 && res.final[i] <= input[i].min + 0.5 && s.items[k].shrink > 0)
          ? 'Sie dürfen nicht unter ihre automatische Mindestgröße schrumpfen.'
          : 'Die Items dürfen nicht weiter schrumpfen (flex-shrink 0 oder Mindestgröße).'}
      </p>,
    );
  }

  if (parts.length === 0) parts.push(<p key="x">Die Items passen genau, es gibt keinen freien Platz zu verteilen.</p>);
  return <>{parts}</>;
}
