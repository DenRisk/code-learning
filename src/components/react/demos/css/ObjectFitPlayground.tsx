'use client';

import Link from 'next/link';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/object-fit-aspect-ratio.css';

// object-fit-Labor: ein echtes <img> (selbst gezeichnetes SVG mit width/height, also mit natürlicher Größe)
// in einer Box. Gemessen werden naturalWidth/naturalHeight, die Inhaltsbox (getBoundingClientRect minus
// Rahmen und Padding aus getComputedStyle) und die berechneten Werte von object-fit/object-position.
// Wo das Bild tatsächlich gemalt wird, verrät das DOM nicht. Dieses Rechteck rechnet die Seite selbst
// nach CSS Images 3 (§4.3 und §4.5) aus und legt es gestrichelt darüber.

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const DIR = `${BASE}/demos/object-fit-aspect-ratio/`;

type ImgId = 'quer' | 'hoch' | 'quadrat' | 'klein';
type Fit = 'fill' | 'contain' | 'cover' | 'none' | 'scale-down';
type PosId = 'center' | 'lt' | 'rb' | 'focus' | 'px' | 'edge';
type PresetId = 'start' | 'avatar' | 'avatar-mitte' | 'card' | 'small' | 'small2' | 'none' | 'bg' | 'eigene';

interface ImgDef {
  file: string;
  w: number;
  h: number;
  /** Lage des Gesichts im Bild (Anteil 0–1) */
  fx: number;
  fy: number;
  label: string;
  alt: string;
}

const IMGS: Record<ImgId, ImgDef> = {
  quer: { file: 'quer.svg', w: 480, h: 320, fx: 0.72, fy: 0.3, label: 'Querformat 3:2 (480 × 320)', alt: 'Testbild Querformat mit Raster und Gesicht oben rechts' },
  hoch: { file: 'hoch.svg', w: 320, h: 480, fx: 0.5, fy: 0.22, label: 'Hochformat 2:3 (320 × 480)', alt: 'Testbild Hochformat mit Raster und Gesicht oben' },
  quadrat: { file: 'quadrat.svg', w: 400, h: 400, fx: 0.35, fy: 0.35, label: 'Quadrat 1:1 (400 × 400)', alt: 'Testbild Quadrat mit Raster und Gesicht oben links' },
  klein: { file: 'klein.svg', w: 120, h: 80, fx: 0.5, fy: 0.4, label: 'Klein 3:2 (120 × 80)', alt: 'Kleines Testbild Querformat mit Gesicht in der Mitte' },
};

/** Eine Achse von object-position: Prozent, px vom Anfang oder px vom Ende */
type Axis = { kind: 'pct'; v: number } | { kind: 'start'; v: number } | { kind: 'end'; v: number };

interface PosDef {
  label: string;
  css: (img: ImgDef) => string;
  x: (img: ImgDef) => Axis;
  y: (img: ImgDef) => Axis;
}

const pctStr = (n: number) => `${Math.round(n * 1000) / 10}%`;

const POS: Record<PosId, PosDef> = {
  center: { label: '50% 50% (Standard)', css: () => '50% 50%', x: () => ({ kind: 'pct', v: 0.5 }), y: () => ({ kind: 'pct', v: 0.5 }) },
  lt: { label: 'left top', css: () => 'left top', x: () => ({ kind: 'pct', v: 0 }), y: () => ({ kind: 'pct', v: 0 }) },
  rb: { label: 'right bottom', css: () => 'right bottom', x: () => ({ kind: 'pct', v: 1 }), y: () => ({ kind: 'pct', v: 1 }) },
  focus: {
    label: 'Prozentwerte des Gesichts',
    css: (i) => `${pctStr(i.fx)} ${pctStr(i.fy)}`,
    x: (i) => ({ kind: 'pct', v: i.fx }),
    y: (i) => ({ kind: 'pct', v: i.fy }),
  },
  px: { label: '20px 10px', css: () => '20px 10px', x: () => ({ kind: 'start', v: 20 }), y: () => ({ kind: 'start', v: 10 }) },
  edge: { label: 'right 10px bottom 10px', css: () => 'right 10px bottom 10px', x: () => ({ kind: 'end', v: 10 }), y: () => ({ kind: 'end', v: 10 }) },
};

interface State {
  preset: PresetId;
  img: ImgId;
  w: number;
  h: number;
  fit: Fit;
  pos: PosId;
  pad: boolean;
  bg: boolean;
  overlay: boolean;
}

const BASE_STATE: Omit<State, 'preset'> = { img: 'quer', w: 240, h: 240, fit: 'fill', pos: 'center', pad: false, bg: false, overlay: true };

const PRESETS: { value: PresetId; label: string; patch?: Partial<State> }[] = [
  { value: 'start', label: 'Startwert fill: Bild wird verzerrt', patch: {} },
  { value: 'avatar', label: 'Avatar: cover, Gesicht über object-position', patch: { img: 'quer', w: 120, h: 120, fit: 'cover', pos: 'focus' } },
  { value: 'avatar-mitte', label: 'Avatar: cover, mittig (Gesicht angeschnitten)', patch: { img: 'quer', w: 120, h: 120, fit: 'cover', pos: 'center' } },
  { value: 'card', label: 'Kartenbild 16:9 mit Hochformat: contain', patch: { img: 'hoch', w: 320, h: 180, fit: 'contain' } },
  { value: 'small', label: 'Großes Bild, kleine Box: scale-down', patch: { img: 'quadrat', w: 200, h: 140, fit: 'scale-down' } },
  { value: 'small2', label: 'Kleines Bild, große Box: scale-down', patch: { img: 'klein', w: 240, h: 200, fit: 'scale-down' } },
  { value: 'none', label: 'none: Originalgröße, Rest abgeschnitten', patch: { img: 'quer', w: 240, h: 200, fit: 'none', pos: 'center' } },
  { value: 'bg', label: 'Vergleich mit background-size: cover', patch: { img: 'hoch', w: 240, h: 160, fit: 'cover', pos: 'focus', bg: true, pad: true } },
  { value: 'eigene', label: 'Eigene Einstellung' },
];

const START: State = { preset: 'start', ...BASE_STATE };

const BORDER = 2;
const PAD = 12;
const TOL = 0.6;

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const px = (n: number, d = 1) => `${fmt(n, d)}px`;

/* ---------- Rechnung nach CSS Images 3 ---------- */

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Concrete extends Rect {
  /** Skalierung gegenüber der natürlichen Größe (x und y, bei fill verschieden) */
  sx: number;
  sy: number;
  /** Was bei scale-down gewählt wurde */
  chosen?: 'none' | 'contain';
}

/** Konkrete Objektgröße (§4.5) und Lage (object-position, §4.6) relativ zur Inhaltsbox */
function concrete(fit: Fit, nw: number, nh: number, cw: number, ch: number, ax: Axis, ay: Axis): Concrete {
  let w = nw;
  let h = nh;
  let chosen: Concrete['chosen'];
  const contain = Math.min(cw / nw, ch / nh);
  const cover = Math.max(cw / nw, ch / nh);
  if (fit === 'fill') {
    w = cw;
    h = ch;
  } else if (fit === 'contain') {
    w = nw * contain;
    h = nh * contain;
  } else if (fit === 'cover') {
    w = nw * cover;
    h = nh * cover;
  } else if (fit === 'scale-down') {
    // „wie none oder contain, je nachdem, was die kleinere konkrete Objektgröße ergibt“
    if (contain < 1) {
      w = nw * contain;
      h = nh * contain;
      chosen = 'contain';
    } else chosen = 'none';
  }
  const place = (a: Axis, free: number) => (a.kind === 'pct' ? free * a.v : a.kind === 'start' ? a.v : free - a.v);
  return { x: place(ax, cw - w), y: place(ay, ch - h), w, h, sx: w / nw, sy: h / nh, chosen };
}

/** background-size, das zum object-fit passt (scale-down hat keine Entsprechung, wird aufgelöst) */
function bgSize(fit: Fit, c: Concrete): string {
  if (fit === 'fill') return '100% 100%';
  if (fit === 'contain' || fit === 'cover') return fit;
  if (fit === 'none') return 'auto';
  return c.chosen === 'contain' ? 'contain' : 'auto';
}

/* ---------- Messung ---------- */

interface Measured {
  nw: number;
  nh: number;
  complete: boolean;
  /** Inhaltsbox relativ zur Zelle */
  content: Rect;
  border: { w: number; h: number };
  fit: string;
  pos: string;
  ratio: string;
  bgPos: string | null;
  bgSize: string | null;
}

function measure(doc: Document): Measured | null {
  const img = doc.querySelector('.ofl-img') as HTMLImageElement | null;
  const cell = doc.querySelector('.ofl-cell');
  const win = doc.defaultView;
  if (!img || !cell || !win) return null;
  const cs = win.getComputedStyle(img);
  const r = img.getBoundingClientRect();
  const c = cell.getBoundingClientRect();
  const n = (v: string) => parseFloat(v) || 0;
  const left = n(cs.borderLeftWidth) + n(cs.paddingLeft);
  const top = n(cs.borderTopWidth) + n(cs.paddingTop);
  const right = n(cs.borderRightWidth) + n(cs.paddingRight);
  const bottom = n(cs.borderBottomWidth) + n(cs.paddingBottom);
  const bg = doc.querySelector('.ofl-bg');
  const bcs = bg ? win.getComputedStyle(bg) : null;
  return {
    nw: img.naturalWidth,
    nh: img.naturalHeight,
    complete: img.complete,
    content: { x: r.left - c.left + left, y: r.top - c.top + top, w: r.width - left - right, h: r.height - top - bottom },
    border: { w: r.width, h: r.height },
    fit: cs.objectFit,
    pos: cs.objectPosition,
    ratio: cs.aspectRatio,
    // nur die Bild-Ebene (erste Ebene) der Vergleichsbox
    bgPos: bcs ? bcs.backgroundPosition.split(',')[0].trim() : null,
    bgSize: bcs ? bcs.backgroundSize.split(',')[0].trim() : null,
  };
}

const same = (a: Measured | null, b: Measured | null) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- Komponente ---------- */

export default function ObjectFitPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const set = (patch: Partial<State>) => setS((cur) => ({ ...cur, ...patch, preset: 'eigene' }));
  const applyPreset = (id: PresetId) => {
    const p = PRESETS.find((x) => x.value === id);
    if (!p?.patch) {
      setS((cur) => ({ ...cur, preset: id }));
      return;
    }
    setS({ ...START, ...p.patch, preset: id });
  };

  const img = IMGS[s.img];
  const pos = POS[s.pos];
  const posCss = pos.css(img);
  const padPx = s.pad ? PAD : 0;

  // Inhaltsbox: gemessen, sonst aus den Reglern
  const setCw = s.w - 2 * BORDER - 2 * padPx;
  const setCh = s.h - 2 * BORDER - 2 * padPx;
  const fresh = m && m.complete && m.nw > 0 && Math.abs(m.border.w - s.w) < TOL && Math.abs(m.border.h - s.h) < TOL;
  const nw = fresh ? m.nw : img.w;
  const nh = fresh ? m.nh : img.h;
  const box: Rect = fresh ? m.content : { x: BORDER + padPx, y: BORDER + padPx, w: setCw, h: setCh };
  const c = concrete(s.fit, nw, nh, box.w, box.h, pos.x(img), pos.y(img));
  const bgs = bgSize(s.fit, c);

  // Sichtbarer Teil (geschnitten mit der Inhaltsbox) und Lage des Gesichts
  const vx0 = Math.max(0, c.x);
  const vy0 = Math.max(0, c.y);
  const vx1 = Math.min(box.w, c.x + c.w);
  const vy1 = Math.min(box.h, c.y + c.h);
  const visW = Math.max(0, vx1 - vx0);
  const visH = Math.max(0, vy1 - vy0);
  const visShare = (visW * visH) / (c.w * c.h);
  const fxp = c.x + img.fx * c.w;
  const fyp = c.y + img.fy * c.h;
  const faceIn = fxp >= 0 && fxp <= box.w && fyp >= 0 && fyp <= box.h;
  const letterbox = c.w < box.w - TOL || c.h < box.h - TOL;

  const src = `${DIR}${img.file}`;
  const imgCss = `.ofl-img {
  display: block;
  box-sizing: border-box;
  width: ${s.w}px;
  height: ${s.h}px;${s.pad ? `\n  padding: ${PAD}px;` : ''}
  border: ${BORDER}px solid #5b4a63;
  background: #ece6f0; /* Fläche der Box, wo kein Bild ist */
  object-fit: ${s.fit};
  object-position: ${posCss};
}`;
  const bgCss = `.ofl-bg {
  box-sizing: border-box;
  width: ${s.w}px;
  height: ${s.h}px;${s.pad ? `\n  padding: ${PAD}px;` : ''}
  border: ${BORDER}px solid #5b4a63;
  /* Ebene 1: das Bild. Ebene 2: Flächenfarbe wie beim img */
  background-image: url("${src}"), linear-gradient(#ece6f0, #ece6f0);
  background-repeat: no-repeat;
  background-size: ${bgs}, auto;
  background-position: ${posCss}, 0 0;
  /* object-fit rechnet mit der Inhaltsbox, background
     standardmäßig mit der Padding-Box */
  background-origin: content-box, padding-box;
  background-clip: content-box, padding-box;
}`;

  const frameCss = `.ofl-row { display: flex; flex-wrap: wrap; gap: 24px 32px; align-items: flex-start; padding: 8px 0 24px; }
.ofl-cell { position: relative; }
.ofl-cap { margin: 6px 0 0; font: 12px/1.4 system-ui, sans-serif; color: #5b4a63; }
.ofl-ov { position: absolute; box-sizing: border-box; border: 2px dashed #c21366; pointer-events: none; }
.ofl-face { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; border: 3px solid #c21366; border-radius: 50%; background: rgb(255 255 255 / 0.4); pointer-events: none; }
.ofl-face.out { border-style: dotted; }`;

  const ovHtml = s.overlay
    ? `\n    <div class="ofl-ov" style="left:${(box.x + c.x).toFixed(2)}px;top:${(box.y + c.y).toFixed(2)}px;width:${c.w.toFixed(2)}px;height:${c.h.toFixed(2)}px"></div>` +
      `\n    <div class="ofl-face${faceIn ? '' : ' out'}" style="left:${(box.x + fxp).toFixed(2)}px;top:${(box.y + fyp).toFixed(2)}px"></div>`
    : '';
  // Platz links/oben, damit das berechnete Rechteck nicht am Rand des iframes verschwindet (höchstens 160px)
  const padL = s.overlay ? Math.round(Math.min(160, Math.max(0, -(box.x + c.x)))) : 0;
  const padT = s.overlay ? Math.round(Math.min(160, Math.max(0, -(box.y + c.y)))) : 0;
  const rowAttr = padL || padT ? ` style="padding-left:${padL}px;padding-top:${8 + padT}px"` : '';
  const html = `<div class="ofl-row"${rowAttr}>
  <div class="ofl-cell">
    <img class="ofl-img" src="${src}" width="${img.w}" height="${img.h}" alt="${img.alt}">${ovHtml}
    <p class="ofl-cap">img mit object-fit</p>
  </div>${
    s.bg
      ? `
  <div class="ofl-cell">
    <div class="ofl-bg" role="img" aria-label="${img.alt}, als Hintergrundbild"></div>
    <p class="ofl-cap">div mit background-image</p>
  </div>`
      : ''
  }
</div>`;

  const css = `${imgCss}${s.bg ? `\n${bgCss}` : ''}\n${frameCss}`;

  const onRender = useCallback((doc: Document) => {
    const run = () => {
      const res = measure(doc);
      setM((cur) => (same(cur, res) ? cur : res));
      return res;
    };
    const res = run();
    // Bild noch nicht geladen: Ladeereignis abwarten, zur Sicherheit auch per Timer nachmessen
    if (res && !res.complete) {
      const el = doc.querySelector('.ofl-img');
      el?.addEventListener('load', () => run(), { once: true });
      window.clearTimeout(timer.current);
      let tries = 0;
      const retry = () => {
        const r2 = run();
        if (r2 && !r2.complete && ++tries < 40) timer.current = window.setTimeout(retry, 500);
      };
      timer.current = window.setTimeout(retry, 500);
    }
  }, []);

  /* ---------- Vergleich: gemessen gegen eingestellt ---------- */
  const checks: { label: string; exp: string; got: string; ok: boolean; src: string }[] = [];
  if (m) {
    checks.push({
      label: 'Natürliche Größe',
      exp: `${img.w} × ${img.h}`,
      got: m.nw ? `${m.nw} × ${m.nh}` : 'noch nicht geladen',
      ok: m.nw === img.w && m.nh === img.h,
      src: 'naturalWidth/-Height',
    });
    checks.push({
      label: 'Inhaltsbox',
      exp: `${fmt(setCw)} × ${fmt(setCh)}`,
      got: `${fmt(m.content.w, 2)} × ${fmt(m.content.h, 2)}`,
      ok: Math.abs(m.content.w - setCw) < TOL && Math.abs(m.content.h - setCh) < TOL,
      src: 'getBoundingClientRect minus Rahmen und Padding',
    });
    checks.push({ label: 'object-fit', exp: s.fit, got: m.fit, ok: m.fit === s.fit, src: 'getComputedStyle' });
    checks.push({
      label: 'aspect-ratio des img',
      exp: `auto ${img.w} / ${img.h}`,
      got: m.ratio,
      ok: m.ratio.replace(/\s+/g, ' ') === `auto ${img.w} / ${img.h}`,
      src: 'getComputedStyle (aus width/height)',
    });
  }
  const bad = checks.filter((x) => !x.ok);

  const computed: ComputedValue[] = [
    {
      label: 'Natürliche Größe (gemessen)',
      value: m && m.nw ? `${m.nw} × ${m.nh}px` : 'lädt …',
      hint: 'img.naturalWidth × naturalHeight. Bei SVG kommt sie aus width/height der Datei.',
    },
    {
      label: 'Inhaltsbox (gemessen)',
      value: m ? `${px(m.content.w, 2)} × ${px(m.content.h, 2)}` : '–',
      hint: 'getBoundingClientRect() minus Rahmen und Padding. Nur hier wird das Bild hineingerechnet und abgeschnitten.',
    },
    { label: 'object-position (getComputedStyle)', value: m ? m.pos : '–', hint: 'So serialisiert dein Browser den Wert.' },
    {
      label: 'Gemaltes Bild (berechnet)',
      value: `${px(c.w)} × ${px(c.h)} bei x ${px(c.x)}, y ${px(c.y)}`,
      hint: `Nach CSS Images 3, relativ zur Inhaltsbox. Skalierung ${fmt(c.sx * 100, 1)} %${Math.abs(c.sx - c.sy) > 0.001 ? ` waagerecht, ${fmt(c.sy * 100, 1)} % senkrecht (verzerrt)` : ''}.`,
    },
    {
      label: 'Sichtbar (berechnet)',
      value: `${fmt(visShare * 100, 1)} % des Bildes`,
      hint: letterbox ? 'Die Box hat freie Fläche (Letterbox).' : visShare < 0.999 ? 'Der Rest wird an der Inhaltsbox abgeschnitten.' : 'Das ganze Bild ist sichtbar.',
    },
    {
      label: 'Gesicht (berechnet)',
      value: faceIn ? `sichtbar bei ${px(fxp)} / ${px(fyp)}` : 'außerhalb der Inhaltsbox',
      hint: `Gesicht liegt im Bild bei ${pctStr(img.fx)} / ${pctStr(img.fy)}.`,
    },
  ];
  if (s.bg && m?.bgSize) {
    computed.push({
      label: 'background-size / -position (getComputedStyle)',
      value: `${m.bgSize} / ${m.bgPos}`,
      hint: 'Erste Ebene der Vergleichsbox.',
    });
  }

  const codeHtml = html.replace(/\n {4}<div class="ofl-(ov|face)[^>]*><\/div>/g, '').replace(rowAttr, '');

  return (
    <Playground
      title="object-fit-Labor"
      task={
        <p>
          Wähle ein Testbild, die Größe der Box, <code>object-fit</code> und <code>object-position</code>. Die gestrichelte Linie zeigt,
          wo das Bild laut Spezifikation liegt, auch der abgeschnittene Teil. Der Kreis markiert das Gesicht im Bild. Probier das
          Beispiel „Avatar“ und ändere dann die Größe der Box: Mit den Prozentwerten des Gesichts als <code>object-position</code> bleibt
          es immer sichtbar.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Beispiel" value={s.preset} options={PRESETS.map(({ value, label }) => ({ value, label }))} onChange={applyPreset} />
          <Select
            label="Testbild"
            value={s.img}
            options={(Object.keys(IMGS) as ImgId[]).map((k) => ({ value: k, label: IMGS[k].label }))}
            onChange={(v) => set({ img: v })}
          />
          <Slider label="Breite der Box (border-box)" value={s.w} min={60} max={360} step={10} unit="px" onChange={(v) => set({ w: v })} />
          <Slider label="Höhe der Box (border-box)" value={s.h} min={60} max={360} step={10} unit="px" onChange={(v) => set({ h: v })} />
          <Select
            label="object-fit"
            value={s.fit}
            options={(['fill', 'contain', 'cover', 'none', 'scale-down'] as Fit[]).map((f) => ({ value: f, label: f === 'fill' ? 'fill (Startwert)' : f }))}
            onChange={(v) => set({ fit: v })}
          />
          <Select
            label="object-position"
            value={s.pos}
            options={(Object.keys(POS) as PosId[]).map((k) => ({
              value: k,
              label: k === 'focus' ? `${POS.focus.css(img)} (Lage des Gesichts)` : POS[k].label,
            }))}
            onChange={(v) => set({ pos: v })}
          />
          <Toggle label={`padding: ${PAD}px`} hint="verkleinert die Inhaltsbox" checked={s.pad} onChange={(v) => set({ pad: v })} />
          <Toggle label="Vergleich mit background-image" checked={s.bg} onChange={(v) => set({ bg: v })} />
          <Segmented
            label="Berechnetes Rechteck einblenden"
            value={s.overlay ? 'an' : 'aus'}
            options={[
              { value: 'an', label: 'an' },
              { value: 'aus', label: 'aus' },
            ]}
            onChange={(v) => set({ overlay: v === 'an' })}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: object-fit-Labor" html={html} css={css} minHeight={260} onRender={onRender} />}
      aside={<Checks checks={checks} bad={bad.length} />}
      computed={computed}
      result={<Explain s={s} c={c} img={img} faceIn={faceIn} letterbox={letterbox} visShare={visShare} bgs={bgs} />}
      code={[
        { lang: 'css', code: `${imgCss}${s.bg ? `\n\n${bgCss}` : ''}` },
        { lang: 'html', code: codeHtml },
      ]}
      note={
        <>
          Gemessen: natürliche Größe, Inhaltsbox und die berechneten Werte (<code>getComputedStyle</code>) im Vorschau-iframe. Berechnet:
          das gestrichelte Rechteck und der Kreis. Das DOM gibt nicht heraus, wo ein ersetztes Element seinen Inhalt malt. Weder{' '}
          <code>getBoundingClientRect()</code> noch eine andere Schnittstelle liefert dieses Rechteck. Für die Lektion haben wir die
          Rechnung deshalb in Chromium über Screenshots geprüft (Pixel ausgewertet, siehe Text). Die Testbilder sind selbst gezeichnete
          SVG-Dateien. Mehr zu <code>width</code>/<code>height</code> am <code>img</code> in{' '}
          <Link href="/html/responsive-bilder/">Responsive Bilder</Link>.
        </>
      }
    />
  );
}

function Checks({ checks, bad }: { checks: { label: string; exp: string; got: string; ok: boolean; src: string }[]; bad: number }) {
  if (checks.length === 0) return null;
  return (
    <div className="pg-diagram">
      <div className="ofar-table-wrap" tabIndex={0} role="region" aria-label="Messung gegen Einstellung, waagerecht scrollbar">
        <table className="ofar-table">
          <caption>Eingestellt bzw. laut Datei gegen gemessen</caption>
          <thead>
            <tr>
              <th scope="col">Wert</th>
              <th scope="col">erwartet</th>
              <th scope="col">gemessen</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((x) => (
              <tr key={x.label}>
                <th scope="row">
                  {x.label}
                  <span className="ofar-src">{x.src}</span>
                </th>
                <td className="ofar-num">{x.exp}</td>
                <td className={x.ok ? 'ofar-num' : 'ofar-num ofar-bad'}>
                  {x.got}
                  {x.ok ? '' : ' (≠)'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {bad > 0 ? (
        <p className="ofar-warn" role="status">
          {bad} Messung{bad === 1 ? '' : 'en'} weich{bad === 1 ? 't' : 'en'} ab. Das Rechteck wird dann mit den gemessenen Werten gerechnet,
          soweit vorhanden.
        </p>
      ) : (
        <p className="ofar-ok">Alle Messungen passen zur Einstellung. Das gestrichelte Rechteck rechnet mit diesen gemessenen Werten.</p>
      )}
    </div>
  );
}

function Explain({
  s,
  c,
  img,
  faceIn,
  letterbox,
  visShare,
  bgs,
}: {
  s: State;
  c: Concrete;
  img: ImgDef;
  faceIn: boolean;
  letterbox: boolean;
  visShare: number;
  bgs: string;
}) {
  const parts: ReactNode[] = [];
  const pos = POS[s.pos];
  if (s.fit === 'fill') {
    const distorted = Math.abs(c.sx - c.sy) > 0.001;
    parts.push(
      <p key="f">
        <code>fill</code> ist der Startwert. Das Bild wird auf die Inhaltsbox gezogen, ohne sein Seitenverhältnis zu beachten.
        {distorted
          ? ` Hier waagerecht auf ${fmt(c.sx * 100)} %, senkrecht auf ${fmt(c.sy * 100)} %: Das Bild ist verzerrt.`
          : ' Box und Bild haben hier dasselbe Seitenverhältnis, deshalb ist nichts verzerrt.'}{' '}
        <code>object-position</code> wirkt nicht sichtbar, weil kein Platz übrig bleibt.
      </p>,
    );
  } else if (s.fit === 'contain' || (s.fit === 'scale-down' && c.chosen === 'contain')) {
    parts.push(
      <p key="c">
        {s.fit === 'scale-down' ? (
          <>
            <code>scale-down</code> wählt hier <code>contain</code>, weil das Bild verkleinert werden muss (Faktor {fmt(c.sx * 100)} %).{' '}
          </>
        ) : null}
        <code>contain</code> nimmt das größte Rechteck mit dem Seitenverhältnis des Bildes, das ganz in die Inhaltsbox passt. Das ganze
        Bild ist sichtbar.{' '}
        {letterbox ? 'Die freie Fläche bleibt leer (Letterbox), dort siehst du den Hintergrund des img.' : 'Box und Bild haben dasselbe Seitenverhältnis.'}{' '}
        {letterbox ? <>Wo das Bild in der freien Fläche sitzt, bestimmt <code>object-position</code>.</> : null}
      </p>,
    );
  } else if (s.fit === 'cover') {
    parts.push(
      <p key="v">
        <code>cover</code> nimmt das kleinste Rechteck mit dem Seitenverhältnis des Bildes, das die Inhaltsbox ganz bedeckt (Faktor{' '}
        {fmt(c.sx * 100)} %). Sichtbar sind {fmt(visShare * 100)} % des Bildes, der Rest wird an der Inhaltsbox abgeschnitten.{' '}
        <code>object-position</code> entscheidet, welcher Teil sichtbar bleibt.
      </p>,
    );
  } else {
    parts.push(
      <p key="n">
        {s.fit === 'scale-down' ? (
          <>
            <code>scale-down</code> wählt hier <code>none</code>: Das Bild passt in Originalgröße hinein, <code>contain</code> würde es
            vergrößern.{' '}
          </>
        ) : (
          <>
            <code>none</code> lässt das Bild in seiner natürlichen Größe ({img.w} × {img.h}px).{' '}
          </>
        )}
        {visShare < 0.999 ? `Nur ${fmt(visShare * 100)} % sind sichtbar, der Rest wird abgeschnitten.` : 'Es passt ganz hinein.'}
      </p>,
    );
  }

  if (s.fit !== 'fill' && (s.pos === 'focus' || s.pos === 'center')) {
    parts.push(
      <p key="p">
        Prozentwerte in <code>object-position</code> funktionieren wie bei <code>background-position</code>: Der Punkt bei X % des
        Bildes landet auf dem Punkt bei X % der Box.{' '}
        {s.pos === 'focus'
          ? 'Weil hier genau die Lage des Gesichts im Bild eingetragen ist, landet das Gesicht immer innerhalb der Box, egal wie groß sie ist.'
          : `Mit 50% 50% ist das die Bildmitte. Das Gesicht liegt bei ${pctStr(img.fx)} / ${pctStr(img.fy)} und ist ${faceIn ? 'hier noch sichtbar' : 'hier abgeschnitten'}.`}
      </p>,
    );
  } else if (s.fit !== 'fill' && (s.pos === 'px' || s.pos === 'edge')) {
    parts.push(
      <p key="p">
        Längen in <code>object-position</code> ({pos.css(img)}) verschieben das Bild um feste Pixel von der jeweiligen Kante der
        Inhaltsbox. Das Gesicht ist {faceIn ? 'sichtbar' : 'außerhalb der Box'}.
      </p>,
    );
  }

  if (s.bg) {
    parts.push(
      <p key="b">
        Rechts dasselbe Bild als Hintergrund mit <code>background-size: {bgs}</code>. Beide Kästen sehen gleich aus, weil{' '}
        <code>background-origin</code> und <code>background-clip</code> auf <code>content-box</code> stehen.
        {s.fit === 'scale-down' ? ' Für scale-down gibt es keinen background-size-Wert, die Seite setzt den Wert ein, den scale-down gerade wählt.' : ''}
        {s.fit === 'fill' ? ' fill entspricht background-size: 100% 100%.' : ''}
        {s.fit === 'none' ? ' none entspricht background-size: auto (natürliche Größe).' : ''}
      </p>,
    );
  }
  if (s.pad) {
    parts.push(
      <p key="pad">
        Mit Padding ist die Inhaltsbox {PAD * 2}px kleiner. <code>object-fit</code> rechnet nur mit der Inhaltsbox, das Padding bleibt
        frei.
      </p>,
    );
  }
  return <>{parts}</>;
}
