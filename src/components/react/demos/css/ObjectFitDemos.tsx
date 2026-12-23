'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „object-fit, object-position und aspect-ratio“.
// Wo ein Bild in seiner Box gemalt wird, verrät das DOM nicht. Das gestrichelte Rechteck und der blasse Rest
// des Bildes sind deshalb aus Bildgröße, Box und object-fit gerechnet. Größen von Boxen sind gemessen.

const DIR = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/object-fit-aspect-ratio/`;

const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });
const size = (w: number, h: number) => `${fmt(w)} × ${fmt(h)} px`;

/* ---------- Gemeinsame Rechnung ---------- */

type Fit = 'fill' | 'contain' | 'cover' | 'none' | 'scale-down';
type ImgId = 'quer' | 'hoch' | 'klein';

const IMGS: Record<ImgId, { file: string; w: number; h: number; alt: string }> = {
  quer: { file: 'quer.svg', w: 480, h: 320, alt: 'Testbild im Querformat, Gesicht oben rechts' },
  hoch: { file: 'hoch.svg', w: 320, h: 480, alt: 'Testbild im Hochformat, Gesicht oben' },
  klein: { file: 'klein.svg', w: 120, h: 80, alt: 'Kleines Testbild, Gesicht in der Mitte' },
};

interface Painted {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Nur bei scale-down: welcher Wert gerade gilt */
  chosen?: 'none' | 'contain';
}

/** Größe und Lage des gemalten Bildes in der Box. px und py: object-position als Anteil 0 bis 1 */
function paint(fit: Fit, iw: number, ih: number, bw: number, bh: number, px: number, py: number): Painted {
  const contain = Math.min(bw / iw, bh / ih);
  let w = iw;
  let h = ih;
  let chosen: Painted['chosen'];
  if (fit === 'fill') {
    w = bw;
    h = bh;
  } else if (fit !== 'none') {
    let s = contain;
    if (fit === 'cover') s = Math.max(bw / iw, bh / ih);
    if (fit === 'scale-down') {
      s = Math.min(1, contain);
      chosen = contain < 1 ? 'contain' : 'none';
    }
    w = iw * s;
    h = ih * s;
  }
  return { x: (bw - w) * px, y: (bh - h) * py, w, h, chosen };
}

const IMG_VISUAL = `body { padding: 8px; }
.stage { height: 174px; overflow: hidden; display: grid; place-items: center; }
.cell { position: relative; }
.foto { position: relative; z-index: 1; display: block; background: #d5cbdc; outline: 3px solid #3d2f45; }
.rest { position: absolute; max-width: none; opacity: 0.28; }
.linie { position: absolute; z-index: 2; box-sizing: border-box; border: 2px dashed #c21366; }`;

function imgHtml(id: ImgId, p: Painted) {
  const i = IMGS[id];
  const rect = `left:${p.x.toFixed(2)}px;top:${p.y.toFixed(2)}px;width:${p.w.toFixed(2)}px;height:${p.h.toFixed(2)}px`;
  return `<div class="stage"><div class="cell"><img class="rest" src="${DIR}${i.file}" alt="" style="${rect}"><img class="foto" src="${DIR}${i.file}" alt="${i.alt}"><div class="linie" style="${rect}"></div></div></div>`;
}

const PAINT_NOTE = (
  <p>
    Kein Browser verrät, wo er ein Bild in seiner Box malt. Die gestrichelte Linie und der blasse Rest sind deshalb gerechnet.
  </p>
);

/* ---------- 1. object-fit ---------- */

const FIT_BOX = 150;
const FIT_OPTIONS = [
  { value: 'fill' as const, label: 'fill (Startwert)' },
  { value: 'contain' as const, label: 'contain' },
  { value: 'cover' as const, label: 'cover' },
  { value: 'none' as const, label: 'none' },
  { value: 'scale-down' as const, label: 'scale-down' },
];

function fitResult(fit: Fit, id: ImgId, p: Painted): ReactNode {
  const i = IMGS[id];
  const wide = i.w > i.h;
  switch (fit) {
    case 'fill':
      return `Das Bild ist verzerrt: in der Breite auf ${fmt((p.w / i.w) * 100, 0)} % gebracht, in der Höhe auf ${fmt((p.h / i.h) * 100, 0)} %.`;
    case 'contain':
      return `Du siehst das ganze Bild. ${wide ? 'Oben und unten' : 'Links und rechts'} bleibt Fläche frei.`;
    case 'cover':
      return `Die Box ist voll. ${wide ? 'Links und rechts' : 'Oben und unten'} fehlt etwas vom Bild.`;
    case 'none':
      return id === 'klein'
        ? 'Das Bild behält seine eigene Größe. Es passt ganz in die Box.'
        : 'Das Bild behält seine eigene Größe. Du siehst nur die Mitte.';
    default:
      return p.chosen === 'contain'
        ? 'Das Bild ist größer als die Box. Es wird verkleinert wie bei contain.'
        : 'Das Bild passt schon hinein und bleibt, wie es ist. Mit contain wäre es größer.';
  }
}

export function ObjectFitDemo() {
  const [fit, setFit] = useState<Fit>('fill');
  const [img, setImg] = useState<ImgId>('quer');
  const [m, setM] = useState<{ nw: number; nh: number; w: number; h: number } | null>(null);
  const i = IMGS[img];
  const p = paint(fit, i.w, i.h, FIT_BOX, FIT_BOX, 0.5, 0.5);
  const css = `.foto {
  width: ${FIT_BOX}px;
  height: ${FIT_BOX}px;
  object-fit: ${fit};
}`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLImageElement>('.foto');
    if (!el) return;
    const run = () => {
      const r = el.getBoundingClientRect();
      setM({ nw: el.naturalWidth, nh: el.naturalHeight, w: r.width, h: r.height });
    };
    if (el.complete) run();
    else el.addEventListener('load', run, { once: true });
  }, []);

  return (
    <MiniPlayground
      title="Wie kommt das Bild in die Box?"
      task={<>Probier alle Werte. Nimm dann das kleine Bild für <code>contain</code> und <code>scale-down</code>.</>}
      onReset={() => {
        setFit('fill');
        setImg('quer');
      }}
      controls={
        <>
          <Select label="object-fit" value={fit} options={FIT_OPTIONS} onChange={setFit} />
          <Segmented
            label="Bild"
            value={img}
            options={[
              { value: 'quer', label: 'quer' },
              { value: 'hoch', label: 'hoch' },
              { value: 'klein', label: 'klein' },
            ]}
            onChange={setImg}
          />
        </>
      }
      result={fitResult(fit, img, p)}
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Datei (gemessen)', value: m?.nw ? size(m.nw, m.nh) : '…' },
                  { label: 'Box (gemessen)', value: m ? size(m.w, m.h) : '…' },
                  { label: 'Gemaltes Bild (gerechnet)', value: size(p.w, p.h) },
                ]}
              />
              {PAINT_NOTE}
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Bild in einer quadratischen Box" html={imgHtml(img, p)} css={`${IMG_VISUAL}\n${css}`} minHeight={190} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. object-position ---------- */

type Pos = 'mitte' | 'ecke' | 'gesicht';
/** Lage und Radius des Gesichts in quer.svg */
const FACE = { x: 0.72, y: 0.3, r: 35.2 };
const POS: Record<Pos, { css: string; x: number; y: number }> = {
  mitte: { css: '50% 50%', x: 0.5, y: 0.5 },
  ecke: { css: 'left top', x: 0, y: 0 },
  gesicht: { css: '72% 30%', x: FACE.x, y: FACE.y },
};
const POS_H = 140;

export function ObjectPositionDemo() {
  const [pos, setPos] = useState<Pos>('mitte');
  const [w, setW] = useState(80);
  const o = POS[pos];
  const p = paint('cover', IMGS.quer.w, IMGS.quer.h, w, POS_H, o.x, o.y);
  const r = (FACE.r * p.w) / IMGS.quer.w;
  const fx = p.x + FACE.x * p.w;
  const fy = p.y + FACE.y * p.h;
  const all = fx - r >= -0.5 && fx + r <= w + 0.5 && fy - r >= -0.5 && fy + r <= POS_H + 0.5;
  const part = fx + r > 0 && fx - r < w && fy + r > 0 && fy - r < POS_H;
  const css = `.foto {
  width: ${w}px;
  height: ${POS_H}px;
  object-fit: cover;
  object-position: ${o.css};
}`;

  return (
    <MiniPlayground
      title="Bleibt das Gesicht im Bild?"
      task="Mach die Box schmaler und breiter. Mit welchem Wert bleibt das Gesicht immer da?"
      onReset={() => {
        setPos('mitte');
        setW(80);
      }}
      controls={
        <>
          <Segmented
            label="object-position"
            value={pos}
            options={(Object.keys(POS) as Pos[]).map((k) => ({ value: k, label: POS[k].css }))}
            onChange={setPos}
          />
          <Slider label="Breite der Box" value={w} min={60} max={240} step={10} unit="px" onChange={setW} />
        </>
      }
      result={
        <>
          <strong>{all ? 'Das Gesicht ist ganz zu sehen.' : part ? 'Das Gesicht ist angeschnitten.' : 'Das Gesicht ist weg.'}</strong>{' '}
          {pos === 'gesicht'
            ? 'Es liegt in der Box an derselben Stelle wie im Bild.'
            : pos === 'mitte'
              ? 'Die Mitte des Bildes liegt in der Mitte der Box.'
              : 'Die linke obere Ecke des Bildes liegt in der Ecke der Box.'}
        </>
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        { label: 'Was ist gerechnet?', content: PAINT_NOTE },
      ]}
    >
      <LivePreview title="Vorschau: Bildausschnitt mit object-position" html={imgHtml('quer', p)} css={`${IMG_VISUAL}\n${css}`} minHeight={190} />
    </MiniPlayground>
  );
}

/* ---------- Gemeinsam: Karte mit Ziel-Linie ---------- */

interface Rect {
  w: number;
  h: number;
}

/** Misst die Karte (Border-Box) */
function useCard() {
  const [m, setM] = useState<Rect | null>(null);
  const onRender = useCallback((doc: Document) => {
    const r = doc.querySelector('.card')?.getBoundingClientRect();
    if (r) setM({ w: r.width, h: r.height });
  }, []);
  return { m, onRender };
}

/** Die gestrichelte Linie ist ein leeres Element mit derselben Breite und aspect-ratio: 16 / 9 */
const CARD_VISUAL = `body { padding: 8px; }
.stage { position: relative; }
.card { background: #fff3d6; outline: 2px solid #8e5bb5; font: 14px/1.4 system-ui, sans-serif; }
.ziel { position: absolute; top: 0; left: 0; box-sizing: border-box; aspect-ratio: 16 / 9; border: 2px dashed #c21366; pointer-events: none; }`;

const holds = (m: Rect) => Math.abs(m.h - (m.w * 9) / 16) < 1;

/* ---------- 3. Verhältnis gegen Inhalt ---------- */

type Rule = 'keine' | 'minh' | 'overflow' | 'height';
const RULES: Record<Rule, { label: string; css: string; long: string; short: string }> = {
  keine: {
    label: 'keine',
    css: '',
    long: 'Der Text braucht mehr Platz. Die Karte wächst mit, damit nichts herausläuft.',
    short: 'Die Höhe folgt aus der Breite.',
  },
  minh: {
    label: 'min-height: 0',
    css: 'min-height: 0;',
    long: 'Die Karte wächst nicht mehr mit. Dafür läuft der Text unten heraus.',
    short: 'Bei wenig Text ändert die Regel nichts.',
  },
  overflow: {
    label: 'overflow: auto',
    css: 'overflow: auto;',
    long: 'Die Karte wächst nicht mehr mit. Den Text kannst du in ihr scrollen.',
    short: 'Bei wenig Text ändert die Regel nichts.',
  },
  height: {
    label: 'height: 80px',
    css: 'height: 80px;',
    long: 'Breite und Höhe sind fest. Der Browser ignoriert aspect-ratio.',
    short: 'Breite und Höhe sind fest. Der Browser ignoriert aspect-ratio.',
  },
};
const SHORT = 'Kurzer Text.';
const LONG = 'Ein längerer Text für die Karte. Er braucht mehr Zeilen, als in das Verhältnis passen. Was macht der Browser jetzt? Wächst die Karte, oder läuft der Text unten heraus?';

export function AspectRatioTextDemo() {
  const [text, setText] = useState<'kurz' | 'lang'>('kurz');
  const [rule, setRule] = useState<Rule>('keine');
  const { m, onRender } = useCard();
  const r = RULES[rule];
  const css = `.card {
  box-sizing: border-box;
  width: 200px;
  aspect-ratio: 16 / 9;
  padding: 10px;${r.css ? `\n  ${r.css}` : ''}
}`;
  const html = `<div class="stage"><div class="card"${rule === 'overflow' ? ' tabindex="0" role="region" aria-label="Karte"' : ''}>${text === 'kurz' ? SHORT : LONG}</div><div class="ziel"></div></div>`;

  return (
    <MiniPlayground
      title="Bleibt die Karte 16 : 9?"
      task="Gib der Karte viel Text. Rette danach das Verhältnis mit einer Regel."
      onReset={() => {
        setText('kurz');
        setRule('keine');
      }}
      controls={
        <>
          <Segmented
            label="Text"
            value={text}
            options={[
              { value: 'kurz', label: 'wenig' },
              { value: 'lang', label: 'viel' },
            ]}
            onChange={setText}
          />
          <Select label="Zusätzliche Regel" value={rule} options={(Object.keys(RULES) as Rule[]).map((k) => ({ value: k, label: RULES[k].label }))} onChange={setRule} />
        </>
      }
      result={
        m ? (
          <>
            <strong>
              {size(m.w, m.h)}, {holds(m) ? '16 : 9 gilt.' : '16 : 9 gilt nicht.'}
            </strong>{' '}
            {text === 'lang' ? r.long : r.short}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Karte mit aspect-ratio, gestrichelt das Ziel 16 zu 9"
        html={html}
        css={`${CARD_VISUAL}\n.stage { height: 172px; }\n.ziel { width: 200px; }\n${css}`}
        minHeight={188}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Flex streckt, Grid nicht ---------- */

type Layout = 'flex' | 'grid';
type Self = 'normal' | 'start' | 'stretch';

function stretchResult(layout: Layout, self: Self): string {
  if (self === 'start') return 'Mit start wird nichts gestreckt. Die Höhe folgt aus der Breite.';
  if (self === 'stretch') return 'stretch zieht die Karte auf die Höhe der Zeile. Die Breite bleibt gleich.';
  return layout === 'flex'
    ? 'In einer Flex-Zeile wirkt normal wie stretch. Die Karte wird so hoch wie der Nachbar.'
    : 'Im Grid wirkt normal bei einer Karte mit Verhältnis wie start. Sie bleibt, wie sie ist.';
}

export function AspectRatioStretchDemo() {
  const [layout, setLayout] = useState<Layout>('flex');
  const [self, setSelf] = useState<Self>('normal');
  const { m, onRender } = useCard();
  const css = `.row {
  display: ${layout};${layout === 'grid' ? '\n  grid-template-columns: auto auto;\n  justify-content: start;' : ''}
}

.card {
  box-sizing: border-box;
  width: 160px;
  aspect-ratio: 16 / 9;
  align-self: ${self};${self === 'normal' ? ' /* Standard */' : ''}
}

.nachbar {
  height: 140px;
}`;

  return (
    <MiniPlayground
      title="Der hohe Nachbar"
      task="Die Karte soll 16 : 9 bleiben. Vergleich Flex mit Grid. Probier dann die Werte darunter."
      onReset={() => {
        setLayout('flex');
        setSelf('normal');
      }}
      controls={
        <>
          <Segmented
            label="display der Zeile"
            value={layout}
            options={[
              { value: 'flex', label: 'flex' },
              { value: 'grid', label: 'grid' },
            ]}
            onChange={setLayout}
          />
          <Segmented
            label="align-self der Karte"
            value={self}
            options={[
              { value: 'normal', label: 'normal' },
              { value: 'start', label: 'start' },
              { value: 'stretch', label: 'stretch' },
            ]}
            onChange={setSelf}
          />
        </>
      }
      result={
        m ? (
          <>
            <strong>
              {size(m.w, m.h)}, {holds(m) ? '16 : 9 gilt.' : '16 : 9 gilt nicht.'}
            </strong>{' '}
            {stretchResult(layout, self)}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Karte neben einem hohen Nachbarn, gestrichelt das Ziel 16 zu 9"
        html='<div class="stage row"><div class="card">Karte</div><div class="nachbar">Nachbar</div><div class="ziel"></div></div>'
        css={`${CARD_VISUAL}\n.row { gap: 12px; }\n.card { padding: 10px; }\n.nachbar { box-sizing: border-box; width: 84px; padding: 10px; background: #dcecff; outline: 2px solid #4f8fcf; font: 14px/1.4 system-ui, sans-serif; }\n.ziel { width: 160px; }\n${css}`}
        minHeight={156}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
