'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { snapshot, type RGBA } from './snapshot';
import '../../../../styles/demos/filter-clip-path.css';

// Fünf kleine Demos: Filterkette, Treffer bei clip-path und Maske, Nebenwirkungen, Backdrop Root, Interpolation.
// Gemessen: Pixel aus einem Abbild (snapshot), elementFromPoint, getBoundingClientRect und getComputedStyle.

/* ---------- 1. Reihenfolge der Filter ---------- */

type FilterId = 'invert' | 'half' | 'double' | 'gray' | 'sepia' | 'svg';
const FILTERS: Record<FilterId, string> = {
  invert: 'invert(1)',
  half: 'brightness(0.5)',
  double: 'brightness(2)',
  gray: 'grayscale(1)',
  sepia: 'sepia(1)',
  svg: 'url(#grau)',
};
const FILTER_OPTIONS = (Object.keys(FILTERS) as FilterId[]).map((value) => ({ value, label: value === 'svg' ? 'url(#grau), SVG-Filter' : FILTERS[value] }));
const SVG_FILTER = '<filter id="grau"><feColorMatrix type="saturate" values="0"/></filter>';
const START_RGB = 'rgb(200 100 50)';

export function FilterOrderDemo() {
  const [first, setFirst] = useState<FilterId>('invert');
  const [second, setSecond] = useState<FilterId>('half');
  const [m, setM] = useState<{ key: string; px: RGBA[] | null } | null>(null);
  const f1 = FILTERS[first];
  const f2 = `${f1} ${FILTERS[second]}`;

  useEffect(() => {
    let off = false;
    const read = async (filter: string) => {
      const pix = await snapshot(`background:${START_RGB};filter:${filter}`, 20, 20, SVG_FILTER);
      return pix(10, 10);
    };
    Promise.all([read('none'), read(f1), read(f2)])
      .catch(() => null)
      .then((px) => {
        if (!off) setM({ key: f2, px });
      });
    return () => {
      off = true;
    };
  }, [f1, f2]);
  const live = m && m.key === f2 ? m : null;
  const px = live?.px ?? null;
  const clamped = px ? first === 'double' && px[1].slice(0, 3).some((v) => v === 255) : false;

  const css = `body { padding: 10px; }
.reihe { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.reihe div { height: 64px; border-radius: 8px; background: ${START_RGB}; }
.eins { filter: ${f1}; }
.zwei { filter: ${f2}; }
svg { position: absolute; width: 0; height: 0; }`;
  const html = `<svg aria-hidden="true">${SVG_FILTER}</svg><div class="reihe"><div></div><div class="eins"></div><div class="zwei"></div></div>`;
  const val = (i: number) => (px ? px[i].slice(0, 3).join(' ') : live ? 'nicht messbar' : '…');

  let result: ReactNode;
  if (first === second) result = 'Zweimal derselbe Filter. Der zweite rechnet mit dem Ergebnis des ersten weiter.';
  else if (clamped) result = 'brightness(2) kappt Rot bei 255. Was abgeschnitten ist, holt der zweite Filter nicht zurück.';
  else if (first === 'svg') result = 'Gemessen in Chrome 156: Nach einem SVG-Filter rechnet auch die nächste Funktion linear. Vorgesehen ist sRGB.';
  else if (first === 'gray' && second === 'svg') result = 'Die Fläche ist nach grayscale(1) schon grau. Der SVG-Filter ändert daran nichts mehr.';
  else if (second === 'svg') result = 'Der SVG-Filter rechnet in linearRGB. Deshalb macht er ein anderes Grau als grayscale(1).';
  else result = 'Der zweite Filter bekommt das Ergebnis des ersten. Tausch beide und vergleich die letzte Farbe.';

  return (
    <MiniPlayground
      title="Zählt die Reihenfolge der Filter?"
      task="Tausch die beiden Filter und merk dir die letzte Farbe."
      onReset={() => {
        setFirst('invert');
        setSecond('half');
      }}
      controls={
        <>
          <Select label="Erster Filter" value={first} options={FILTER_OPTIONS} onChange={setFirst} />
          <Select label="Zweiter Filter" value={second} options={FILTER_OPTIONS} onChange={setSecond} />
          <button
            type="button"
            className="fcp-btn"
            onClick={() => {
              setFirst(second);
              setSecond(first);
            }}
          >
            Tauschen
          </button>
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={`.bild {\n  background: ${START_RGB};\n  filter: ${f2};\n}`} />
              <p>Die Farben liest die Seite aus einem Abbild: Der Browser zeichnet dieselbe Fläche mit demselben Filter in eine Canvas.</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Farbe ohne Filter, nach dem ersten und nach beiden Filtern" html={html} css={css} minHeight={84} />
      <dl className="fcp-steps">
        {['Start', 'nach dem 1.', 'nach dem 2.'].map((l, i) => (
          <div key={l}>
            <dt>{l}</dt>
            <dd>{val(i)}</dd>
          </div>
        ))}
      </dl>
    </MiniPlayground>
  );
}

/* ---------- 2. Wo trifft ein Klick? ---------- */

type HitId = 'circle' | 'content' | 'star' | 'evenodd' | 'xywh' | 'fade' | 'luminance' | 'opacity';
const STAR = '50% 0%, 79% 90%, 2% 35%, 98% 35%, 21% 90%';
const HITS: Record<HitId, { label: string; css: string; prop: 'clip-path' | 'mask-image' | 'filter'; text: string }> = {
  circle: { label: 'clip-path: circle(50%)', css: 'clip-path: circle(50%);', prop: 'clip-path', text: 'Die Ecken sind abgeschnitten. Ein Klick dort geht an das Element dahinter.' },
  content: {
    label: 'clip-path: circle(50%) content-box',
    css: 'clip-path: circle(50%) content-box;',
    prop: 'clip-path',
    text: 'Der Kreis ist kleiner, weil sich 50 % jetzt auf die kleinere content-box beziehen.',
  },
  star: { label: 'clip-path: Stern', css: `clip-path: polygon(\n    ${STAR}\n  );`, prop: 'clip-path', text: 'Die Linien kreuzen sich. Mit nonzero, dem Standard, bleibt die Mitte gefüllt und klickbar.' },
  evenodd: {
    label: 'clip-path: Stern mit evenodd',
    css: `clip-path: polygon(\n    evenodd,\n    ${STAR}\n  );`,
    prop: 'clip-path',
    text: 'Mit evenodd wird die Mitte zum Loch. Dort trifft auch kein Klick mehr.',
  },
  xywh: {
    label: 'clip-path: xywh(…)',
    css: 'clip-path: xywh(10% 15% 70% 60%);',
    prop: 'clip-path',
    text: 'Ein Rechteck aus Position und Größe. Der Browser rechnet es in ein inset() um, siehe Messwerte.',
  },
  fade: {
    label: 'Maske: nach rechts ausblenden',
    css: 'mask-image: linear-gradient(\n    to right, #000 40%, transparent\n  );',
    prop: 'mask-image',
    text: 'Rechts ist die Box fast unsichtbar. Klicks treffen sie dort trotzdem.',
  },
  luminance: {
    label: 'Maske: Schwarz mit luminance',
    css: 'mask-image: linear-gradient(#000, #000);\n  mask-mode: luminance;',
    prop: 'mask-image',
    text: 'Schwarz hat die Helligkeit 0. Die Box ist ganz unsichtbar, fängt aber weiter Klicks ab.',
  },
  opacity: { label: 'filter: opacity(0)', css: 'filter: opacity(0);', prop: 'filter', text: 'Ein Filter ändert nur die Pixel. Die unsichtbare Box fängt weiter Klicks ab.' },
};
const HIT_OPTIONS = (Object.keys(HITS) as HitId[]).map((value) => ({ value, label: HITS[value].label }));
const COLS = 11;
const ROWS = 6;

interface HitMeasure {
  css: string;
  hits: boolean[];
  points: [number, number][];
  value: string;
  size: string;
  view: [number, number];
}

export function ClipHitDemo() {
  const [id, setId] = useState<HitId>('circle');
  const [m, setM] = useState<HitMeasure | null>(null);
  const h = HITS[id];
  const shown = `.box {
  width: 220px;
  height: 130px;
  padding: 20px;
  box-sizing: border-box;
  ${h.css}
}`;
  const css = `body { padding: 10px; }
.box { margin: 0 auto; background: linear-gradient(135deg, #fbbf24, #38bdf8); }
${shown}`;

  const propRef = useRef(h.prop);
  propRef.current = h.prop;
  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const box = doc.querySelector('.box');
    if (!win || !box) return;
    const r = box.getBoundingClientRect();
    const points: [number, number][] = [];
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) points.push([r.left + ((i + 0.5) * r.width) / COLS, r.top + ((j + 0.5) * r.height) / ROWS]);
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      points,
      hits: points.map(([x, y]) => doc.elementFromPoint(x, y) === box),
      value: win.getComputedStyle(box).getPropertyValue(propRef.current),
      size: `${Math.round(r.width)} × ${Math.round(r.height)} px`,
      view: [doc.documentElement.clientWidth, doc.documentElement.clientHeight],
    });
  }, []);
  const live = m && m.css === css ? m : null;
  const count = live ? live.hits.filter(Boolean).length : 0;

  return (
    <MiniPlayground
      title="Wo trifft ein Klick noch?"
      task="Wechsle den Effekt. Gefüllte Punkte treffen die Box, leere gehen an ihr vorbei."
      onReset={() => setId('circle')}
      controls={<Select label="Effekt an der Box" value={id} options={HIT_OPTIONS} onChange={setId} />}
      result={h.text}
      details={[
        {
          label: 'Messwerte',
          content: live ? (
            <>
              <Facts items={[{ label: 'getBoundingClientRect', value: live.size }]} />
              <MiniCode lang="text" code={live.value} label={`${h.prop}, berechneter Wert`} />
              <p>
                Jeder Punkt ist eine Abfrage mit <code>elementFromPoint</code>. Die Größe der Box ändert kein Effekt.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={shown} /> },
      ]}
    >
      <div className="fcp-hits">
        <LivePreview title="Vorschau: Box mit dem gewählten Effekt" html={'<div class="box"></div>'} css={css} minHeight={150} onRender={onRender} />
        {live && (
          <svg viewBox={`0 0 ${live.view[0]} ${live.view[1]}`} role="img" aria-label={`${count} von ${live.points.length} Prüfpunkten treffen die Box`}>
            {live.points.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={3.5} fill={live.hits[i] ? '#1e1226' : '#fff'} stroke={live.hits[i] ? '#fff' : '#5b4a63'} strokeWidth={1.2} />
            ))}
          </svg>
        )}
      </div>
      <Facts items={[{ label: 'Treffer (gemessen)', value: live ? `${count} von ${live.points.length}` : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Nebenwirkungen: Stacking Context und Containing Block ---------- */

type SideId = 'none' | 'blur0' | 'drop' | 'backdrop' | 'will' | 'clip' | 'mask' | 'opacity';
const SIDES: { value: SideId; label: string }[] = [
  { value: 'none', label: 'filter: none' },
  { value: 'blur0', label: 'filter: blur(0)' },
  { value: 'drop', label: 'filter: drop-shadow(0 4px 6px)' },
  { value: 'backdrop', label: 'backdrop-filter: blur(4px)' },
  { value: 'will', label: 'will-change: filter' },
  { value: 'clip', label: 'clip-path: inset(0)' },
  { value: 'mask', label: 'mask-image: linear-gradient(#000 0 0)' },
  { value: 'opacity', label: 'opacity: 0.99' },
];

interface SideMeasure {
  css: string;
  popover: boolean;
  kidOnTop: boolean;
  fixedInCard: boolean;
  absInCard: boolean;
  fixedHit: boolean;
}

export function FilterSideEffectsDemo() {
  const [id, setId] = useState<SideId>('none');
  const [popover, setPopover] = useState(false);
  const [m, setM] = useState<SideMeasure | null>(null);
  const decl = SIDES.find((s) => s.value === id)!.label;
  const css = `body { padding: 0; }
.buehne { position: relative; height: 168px; font: 600 13px/1.3 system-ui, sans-serif; }
.karte { box-sizing: border-box; width: 200px; height: 104px; margin-left: 14px; border: 3px dashed #5b4a63; background: #f3eef5; }
.buehne::before { content: ""; display: block; height: 14px; }
.kind, .deckel, .abs, .fix { padding: 4px 8px; border-radius: 4px; color: #fff; }
.kind { position: relative; z-index: 10; display: inline-block; margin: 10px; background: #2b7a3b; }
.deckel { position: absolute; left: 76px; top: 42px; z-index: 5; background: #1e1226; }
.abs { position: absolute; left: 0; bottom: 0; background: #6d28d9; }
.fix { position: fixed; right: 0; bottom: 0; background: #b0125b; }
.fix[popover] { inset: auto 0 0 auto; margin: 0; border: 0; overflow: visible; }
.karte { ${decl}; }`;
  const html = `<div class="buehne"><div class="karte"><span class="kind">z-index: 10</span><span class="abs">absolute</span><span class="fix"${popover ? ' popover="manual"' : ''}>fixed</span></div><div class="deckel">z-index: 5</div></div>`;

  const onRender = useCallback((doc: Document) => {
    const q = (s: string) => doc.querySelector<HTMLElement>(s);
    const card = q('.karte');
    const kid = q('.kind');
    const lid = q('.deckel');
    const abs = q('.abs');
    const fix = q('.fix');
    if (!card || !kid || !lid || !abs || !fix) return;
    if (fix.hasAttribute('popover') && fix.isConnected) {
      try {
        if (!fix.matches(':popover-open')) fix.showPopover();
      } catch {
        // Browser ohne Popover API: Das fixe Kind bleibt, wo es ist
      }
    }
    const k = kid.getBoundingClientRect();
    const l = lid.getBoundingClientRect();
    const top = doc.elementFromPoint((Math.max(k.left, l.left) + Math.min(k.right, l.right)) / 2, (Math.max(k.top, l.top) + Math.min(k.bottom, l.bottom)) / 2);
    const c = card.getBoundingClientRect();
    const f = fix.getBoundingClientRect();
    const a = abs.getBoundingClientRect();
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      popover: fix.hasAttribute('popover'),
      kidOnTop: top === kid,
      fixedInCard: f.bottom <= c.bottom,
      absInCard: a.bottom <= c.bottom,
      fixedHit: doc.elementFromPoint((f.left + f.right) / 2, (f.top + f.bottom) / 2) === fix,
    });
  }, []);
  const live = m && m.css === css && m.popover === popover ? m : null;

  let result: ReactNode = 'Es wird gemessen …';
  if (live) {
    if (popover && !live.fixedInCard) result = 'Als Popover liegt das fixe Kind in der obersten Ebene. Dort wirkt kein Effekt der Karte.';
    else if (live.kidOnTop && !live.fixedInCard) result = 'Keine Nebenwirkung: Das grüne Kind liegt oben, fixed klebt am Fenster.';
    else if (live.fixedInCard) result = 'Das grüne Kind rutscht unter z-index: 5. Die Karte fängt absolute und fixed ein.';
    else if (!live.fixedHit) result = 'Das grüne Kind rutscht nach unten. fixed bleibt am Fenster, ist aber unsichtbar abgeschnitten.';
    else result = 'Nur ein Stacking Context: Das grüne Kind rutscht nach unten, fixed bleibt am Fenster.';
  }

  return (
    <MiniPlayground
      title="Was fängt die Karte ein?"
      task="Wechsle von none zu blur(0). Welche Schilder springen?"
      onReset={() => {
        setId('none');
        setPopover(false);
      }}
      controls={
        <>
          <Select label="Effekt an der gestrichelten Karte" value={id} options={SIDES} onChange={setId} />
          <Toggle label="fixed als Popover öffnen" checked={popover} onChange={setPopover} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: live ? (
            <Facts
              items={[
                { label: 'Oben liegt', value: live.kidOnTop ? 'z-index: 10' : 'z-index: 5' },
                { label: 'absolute richtet sich nach', value: live.absInCard ? 'der Karte' : 'der Fläche dahinter' },
                { label: 'fixed richtet sich nach', value: live.fixedInCard ? 'der Karte' : 'dem Fenster' },
                { label: 'fixed ist anklickbar', value: live.fixedHit ? 'ja' : 'nein', tone: live.fixedHit ? 'good' : 'bad' },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={`.karte {\n  /* kein position, kein z-index */\n  ${decl};\n}\n\n.kind { position: relative; z-index: 10; }\n.deckel { position: absolute; z-index: 5; }\n.abs { position: absolute; left: 0; bottom: 0; }\n.fix { position: fixed; right: 0; bottom: 0; }`} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit absolutem und fixem Kind" html={html} css={css} minHeight={168} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. Backdrop Root ---------- */

type RootId = 'none' | 'opacity' | 'filter' | 'clip' | 'transform';
const ROOTS: { value: RootId; label: string }[] = [
  { value: 'none', label: 'opacity: 1' },
  { value: 'opacity', label: 'opacity: 0.98' },
  { value: 'filter', label: 'filter: blur(0)' },
  { value: 'clip', label: 'clip-path: inset(0)' },
  { value: 'transform', label: 'transform: translateX(0)' },
];

export function BackdropRootDemo() {
  const [id, setId] = useState<RootId>('none');
  const decl = ROOTS.find((r) => r.value === id)!.label;
  const css = `body { padding: 0; }
.seite { padding: 16px; background: repeating-linear-gradient(45deg, #0e7490 0 8px, #fde68a 8px 16px); }
.karte { padding: 14px; border: 3px dashed #1e1226; ${decl}; }
.glas { display: grid; place-items: center; height: 84px; border: 1px solid #fff; border-radius: 10px; background: rgb(255 255 255 / 0.3); backdrop-filter: blur(8px); }
.glas span { padding: 2px 8px; border-radius: 6px; background: #fff; font: 600 14px/1.5 system-ui, sans-serif; color: #1e1226; }`;
  const root = id === 'opacity' || id === 'filter' || id === 'clip';

  return (
    <MiniPlayground
      title="Warum bleibt das Glas scharf?"
      task="Gib der Karte um das Glas einen Effekt und achte auf die Streifen."
      onReset={() => setId('none')}
      controls={<Select label="Effekt an der Karte" value={id} options={ROOTS} onChange={setId} />}
      result={
        root
          ? 'Die Karte ist jetzt eine Backdrop Root. Das Glas sieht nur noch ihren Inhalt, die Streifen bleiben scharf.'
          : id === 'transform'
            ? 'transform macht keine Backdrop Root. Das Glas zeichnet die Streifen weiter weich.'
            : 'Das Glas sieht durch die Karte bis zur Seite und zeichnet die Streifen weich.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={`.karte {\n  ${decl};\n}\n\n.karte .glas {\n  background: rgb(255 255 255 / 0.3);\n  backdrop-filter: blur(8px);\n}`} />
              <p>Der Text beschreibt das vorgesehene Verhalten. Messen kann die Seite den Weichzeichner nicht, du siehst ihn nur.</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Glas-Feld in einer Karte vor Streifen" html={'<div class="seite"><div class="karte"><div class="glas"><span>Glas</span></div></div></div>'} css={css} minHeight={150} />
    </MiniPlayground>
  );
}

/* ---------- 5. Welche Formen gehen ineinander über? ---------- */

type Prop = 'clipPath' | 'filter';
type PairId = 'poly34' | 'poly44' | 'kw' | 'pct' | 'types' | 'order' | 'fill';
const PAIRS: Record<PairId, { label: string; prop: Prop; from: string; to: string; why: string }> = {
  poly34: {
    label: 'Dreieck zu Viereck: 3 und 4 Ecken',
    prop: 'clipPath',
    from: 'polygon(50% 0%, 100% 100%, 0% 100%)',
    to: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
    why: 'Die Zahl der Ecken ist verschieden.',
  },
  poly44: {
    label: 'Dreieck zu Viereck: 4 und 4 Ecken',
    prop: 'clipPath',
    from: 'polygon(50% 0%, 50% 0%, 100% 100%, 0% 100%)',
    to: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
    why: 'Die Spitze steht doppelt da. So wandert jede Ecke für sich.',
  },
  kw: { label: 'circle() zu circle(45%)', prop: 'clipPath', from: 'circle()', to: 'circle(45%)', why: 'circle() ohne Radius heißt closest-side. Ein Schlüsselwort hat keinen Zwischenwert.' },
  pct: { label: 'circle(20%) zu circle(45%)', prop: 'clipPath', from: 'circle(20%)', to: 'circle(45%)', why: 'Beide Radien sind Prozentwerte.' },
  types: { label: 'inset(0) zu circle(50%)', prop: 'clipPath', from: 'inset(0px)', to: 'circle(50%)', why: 'Die Formen haben verschiedene Typen.' },
  fill: { label: 'blur(4px) zu blur(0) grayscale(1)', prop: 'filter', from: 'blur(4px)', to: 'blur(0px) grayscale(1)', why: 'Der Browser füllt die kürzere Liste mit grayscale(0) auf.' },
  order: { label: 'grayscale blur zu blur grayscale', prop: 'filter', from: 'grayscale(1) blur(2px)', to: 'blur(2px) grayscale(1)', why: 'Die Filter stehen in anderer Reihenfolge.' },
};
const PAIR_OPTIONS = (Object.keys(PAIRS) as PairId[]).map((value) => ({ value, label: PAIRS[value].label }));

export function ShapeMorphDemo() {
  const [id, setId] = useState<PairId>('poly34');
  const [p, setP] = useState(40);
  const [doc, setDoc] = useState<Document | null>(null);
  const [m, setM] = useState<{ id: PairId; p: number; now: string; jumps: boolean } | null>(null);
  const anim = useRef<Animation | null>(null);
  const pair = PAIRS[id];
  const cssName = pair.prop === 'filter' ? 'filter' : 'clip-path';

  const onRender = useCallback((d: Document) => setDoc((cur) => (cur === d ? cur : d)), []);

  // Eine pausierte Animation, die nur zum gewählten Zeitpunkt springt. Von selbst bewegt sich nichts.
  useEffect(() => {
    const win = doc?.defaultView;
    const el = doc?.querySelector<HTMLElement>('.form');
    if (!win || !el) return;
    anim.current?.cancel();
    const a = el.animate([{ [pair.prop]: pair.from }, { [pair.prop]: pair.to }], { duration: 1000, fill: 'both' });
    a.pause();
    const at = (t: number) => {
      a.currentTime = t;
      return win.getComputedStyle(el)[pair.prop];
    };
    const jumps = at(250) === at(0) && at(750) === at(1000);
    const now = at(p * 10);
    anim.current = a;
    setM({ id, p, now, jumps });
  }, [doc, id, pair, p]);
  useEffect(() => () => anim.current?.cancel(), []);

  const live = m && m.id === id && m.p === p ? m : null;
  const css = `body { padding: 12px; }
.geist { width: 170px; height: 110px; margin: 0 auto; outline: 2px dashed #8a7894; }
.form { height: 100%; background: linear-gradient(135deg, #c2410c 50%, #0e7490 50%); }`;

  return (
    <MiniPlayground
      title="Fließt die Form oder springt sie?"
      task="Schieb den Zeitpunkt langsam über 50 %. Wechsle dann das Paar."
      onReset={() => {
        setId('poly34');
        setP(40);
      }}
      controls={
        <>
          <Select label="Von und nach" value={id} options={PAIR_OPTIONS} onChange={setId} />
          <Slider label="Zeitpunkt der Animation" value={p} min={0} max={100} step={5} unit="%" onChange={setP} />
        </>
      }
      result={
        live ? (
          <>
            <strong>{live.jumps ? 'Sie springt bei 50 %.' : 'Sie fließt.'}</strong> {pair.why}
          </>
        ) : (
          'Es wird gemessen …'
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <MiniCode lang="text" code={live?.now ?? '…'} label={`${cssName} bei ${p} %`} />
              <p>
                „Springt“ heißt: Bei 25 % steht noch der Startwert, bei 75 % schon der Endwert. Gelesen mit <code>getComputedStyle</code> an
                einer pausierten Animation.
              </p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={`@keyframes form {\n  from {\n    ${cssName}: ${pair.from};\n  }\n  to {\n    ${cssName}: ${pair.to};\n  }\n}`} /> },
      ]}
    >
      <LivePreview title="Vorschau: Form zum gewählten Zeitpunkt" html={'<div class="geist"><div class="form"></div></div>'} css={css} minHeight={134} onRender={onRender} />
    </MiniPlayground>
  );
}
