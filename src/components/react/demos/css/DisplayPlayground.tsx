'use client';

import Link from 'next/link';
import { useCallback, useState, type ReactNode } from 'react';
import { Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';

type Display = 'inline' | 'block' | 'inline-block' | 'flow-root' | 'flex' | 'inline-flex' | 'none' | 'contents';
type VAlign = 'baseline' | 'middle' | 'top' | 'bottom' | 'text-bottom';

const START = {
  display: 'inline' as Display,
  sized: false,
  width: 120,
  height: 48,
  padBlock: 8,
  marginBlock: 0,
  valign: 'baseline' as VAlign,
  whitespace: true,
};

const DISPLAYS: { value: Display; label: string }[] = [
  { value: 'inline', label: 'inline (Standard)' },
  { value: 'block', label: 'block' },
  { value: 'inline-block', label: 'inline-block' },
  { value: 'flow-root', label: 'flow-root' },
  { value: 'flex', label: 'flex' },
  { value: 'inline-flex', label: 'inline-flex' },
  { value: 'none', label: 'none' },
  { value: 'contents', label: 'contents' },
];

const VALIGNS: { value: VAlign; label: string }[] = [
  { value: 'baseline', label: 'baseline (Standard)' },
  { value: 'middle', label: 'middle' },
  { value: 'top', label: 'top' },
  { value: 'bottom', label: 'bottom' },
  { value: 'text-bottom', label: 'text-bottom' },
];

// Ein kleines Bild als SVG-Daten-URL: echtes <img>, also ein ersetztes Element mit 48 × 48 px Eigengröße
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><rect width="48" height="48" fill="#5b4a63"/><circle cx="34" cy="14" r="6" fill="#fde7c8"/><path d="M0 48 18 22l12 16 6-8 12 18z" fill="#c8efdc"/></svg>',
)}`;

// Farben und Rahmen nur zur Darstellung. Sie stehen nicht im gezeigten Code.
const VISUAL_CSS = `.flow{margin:0 0 14px;max-width:30em;line-height:1.6;color:#5b4a63;outline:1px dashed #b9a5c4;outline-offset:2px}
.s1{background:#bfe0ff;color:#1e1226}
.s2{background:#fbe3ee}
.s3{background:#c8efdc;color:#1e1226}
.cap{margin:0 0 4px;font-size:13px;color:#5b4a63}
.solo{background:#fde7c8;width:max-content;max-width:100%}`;

interface Measured {
  displaySpan: string;
  displayImg: string;
  span: { w: number; h: number; rects: number };
  img: { w: number; h: number };
  linkH: number | null;
  pHeight: number;
  gapH: number | null;
  gapBelow: number | null;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** display-Playground: drei Elemente in einem Absatz (span, img, a) mit verschiedenen display-Werten. */
export default function DisplayPlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof typeof START>(k: K) => (v: (typeof START)[K]) => setS((p) => ({ ...p, [k]: v }));

  const d = s.display;
  const valignApplies = d === 'inline' || d === 'inline-block';

  const css = `.s {
  display: ${d};${s.sized ? `\n  width: ${s.width}px;\n  height: ${s.height}px;` : ''}
  padding-block: ${s.padBlock}px;
  margin-block: ${s.marginBlock}px;${valignApplies ? `\n  vertical-align: ${s.valign};` : ''}
}`;

  const sep = s.whitespace ? '\n  ' : '';
  const htmlShown = `<p>
  Text davor. <span class="s">span</span>${sep}<img class="s" src="bild.svg" alt="Berg">${sep}<a class="s" href="#">Link</a>
  Danach geht der Text weiter …
</p>
<div class="solo">
  <img class="s" src="bild.svg" alt="Berg">
</div>`;

  const ws = s.whitespace ? ' ' : '';
  const img = `<img class="s s2" src="${IMG_SRC}" alt="Berg">`;
  const html = `<p class="flow">Text davor. <span class="s s1">span</span>${ws}${img}${ws}<a class="s s3" href="#ziel">Link</a> Danach geht der Text weiter und bricht in die nächste Zeile um. So siehst du, wie die Elemente im Textfluss sitzen.</p><p class="cap">Container mit nur einem Bild (orange = Container):</p><div class="solo">${img}</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView!;
    const [span, pImg, link] = Array.from(doc.querySelectorAll<HTMLElement>('.flow .s'));
    const soloImg = doc.querySelector<HTMLElement>('.solo img');
    const solo = doc.querySelector<HTMLElement>('.solo');
    const p = doc.querySelector<HTMLElement>('.flow');
    if (!span || !pImg || !link || !soloImg || !solo || !p) return;

    const sr = span.getBoundingClientRect();
    const ir = pImg.getBoundingClientRect();
    const rendered = (r: DOMRect) => r.width > 0 || r.height > 0;

    // Horizontaler Abstand span → Bild, nur wenn beide in derselben Zeile stehen
    let gapH: number | null = null;
    if (rendered(sr) && rendered(ir) && ir.left >= sr.right - 0.5 && sr.bottom > ir.top && ir.bottom > sr.top) {
      gapH = round(ir.left - sr.right);
    }

    // Lücke zwischen Unterkante Bild (inkl. Margin) und Unterkante des Containers
    let gapBelow: number | null = null;
    const sir = soloImg.getBoundingClientRect();
    if (rendered(sir)) {
      const mb = parseFloat(win.getComputedStyle(soloImg).marginBottom) || 0;
      gapBelow = round(solo.getBoundingClientRect().bottom - sir.bottom - mb);
    }

    const lr = link.getBoundingClientRect();
    setM({
      displaySpan: win.getComputedStyle(span).display,
      displayImg: win.getComputedStyle(pImg).display,
      span: { w: span.offsetWidth, h: span.offsetHeight, rects: span.getClientRects().length },
      img: { w: pImg.offsetWidth, h: pImg.offsetHeight },
      linkH: rendered(lr) ? round(lr.height) : null,
      pHeight: p.offsetHeight,
      gapH,
      gapBelow,
    });
  }, []);

  const computed: ComputedValue[] = m
    ? [
        { label: 'display von span / img', value: `${m.displaySpan} / ${m.displayImg}`, hint: 'getComputedStyle(el).display' },
        {
          label: 'span',
          value: `${m.span.w} × ${m.span.h}px`,
          hint: `offsetWidth × offsetHeight, ${m.span.rects} ${m.span.rects === 1 ? 'Box' : 'Boxen'} laut getClientRects()`,
        },
        { label: 'img', value: `${m.img.w} × ${m.img.h}px`, hint: 'offsetWidth × offsetHeight' },
        { label: 'Höhe Link', value: m.linkH === null ? 'keine Box' : `${m.linkH}px`, hint: 'getBoundingClientRect().height' },
        { label: 'Höhe Absatz', value: `${m.pHeight}px`, hint: 'offsetHeight des <p>, wächst mit den Zeilenboxen' },
        {
          label: 'Abstand span → Bild',
          value: m.gapH === null ? '–' : `${m.gapH}px`,
          hint: m.gapH === null ? 'nicht in derselben Zeile' : 'Lücke in der Zeile (getBoundingClientRect)',
        },
        {
          label: 'Lücke unter dem Bild',
          value: m.gapBelow === null ? '–' : `${m.gapBelow}px`,
          hint: 'im Container mit nur einem Bild',
        },
      ]
    : [];

  return (
    <Playground
      title="display: block, inline und mehr"
      task={
        <p>
          Im Absatz stehen ein <code>&lt;span&gt;</code>, ein Bild (<code>&lt;img&gt;</code>) und ein Link. Alle drei haben die
          Klasse <code>.s</code>. Schalte <code>display</code> um und setze Breite, Höhe und Abstände. Achte auf die Lücke zwischen
          den Elementen und unter dem Bild.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="display" value={s.display} options={DISPLAYS} onChange={set('display')} />
          <Toggle label="width und height setzen" checked={s.sized} onChange={set('sized')} />
          {s.sized && (
            <>
              <Slider label="width" value={s.width} min={20} max={240} unit="px" onChange={set('width')} />
              <Slider label="height" value={s.height} min={10} max={120} unit="px" onChange={set('height')} />
            </>
          )}
          <Slider label="padding-block" value={s.padBlock} min={0} max={30} unit="px" onChange={set('padBlock')} />
          <Slider label="margin-block" value={s.marginBlock} min={0} max={30} unit="px" onChange={set('marginBlock')} />
          {valignApplies && <Select label="vertical-align" value={s.valign} options={VALIGNS} onChange={set('valign')} />}
          <Toggle
            label="Leerraum im HTML zwischen den Elementen"
            hint="Zeilenumbruch zwischen span, img und a"
            checked={s.whitespace}
            onChange={set('whitespace')}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: display" html={html} css={`${VISUAL_CSS}\n${css}`} minHeight={220} onRender={onRender} />}
      computed={computed}
      result={<Explanation s={s} m={m} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: htmlShown, label: 'HTML (vereinfacht)' },
      ]}
      note="Alle Werte misst dein Browser live in der Vorschau. Die Hintergrundfarben dienen nur der Darstellung und stehen nicht im Code."
    />
  );
}

function Explanation({ s, m }: { s: typeof START; m: Measured | null }): ReactNode {
  const d = s.display;
  const parts: ReactNode[] = [];

  if (d === 'inline') {
    parts.push(
      <p key="a">
        <code>inline</code> ist für <code>&lt;span&gt;</code>, <code>&lt;img&gt;</code> und <code>&lt;a&gt;</code> der Standard.
        Die Elemente laufen mit dem Text in den Zeilen mit. Passt der <code>span</code> nicht mehr in die Zeile, wird er auf
        mehrere Boxen verteilt.
      </p>,
      <p key="b">
        Für <code>span</code> und Link (nicht ersetzte Inline-Elemente) wirken <code>width</code>, <code>height</code> und{' '}
        <code>margin-block</code> nicht. <code>padding-block</code> wird gezeichnet, macht ihre Zeile aber nicht höher: Für die
        Zeilenhöhe zählt bei ihnen nur <code>line-height</code>. Das Padding ragt nach oben und unten über die Zeile hinaus.
      </p>,
      <p key="c">
        Das Bild ist ein <strong>ersetztes Element</strong>. Bei ihm wirken <code>width</code>, <code>height</code> und vertikale
        Margins auch als <code>inline</code>. Seine Margin Box zählt für die Höhe der Zeilenbox. Wenn die Absatzhöhe mit dem
        Padding wächst, liegt das am Bild.
      </p>,
    );
  } else if (d === 'inline-block') {
    parts.push(
      <p key="a">
        <code>inline-block</code> (zweiwertig: <code>inline flow-root</code>) sitzt außen in der Zeile wie <code>inline</code>,
        ist innen aber ein Block mit eigenem Block Formatting Context. Deshalb wirken jetzt <code>width</code>,{' '}
        <code>height</code>, <code>padding-block</code> und <code>margin-block</code>. Die Zeilenbox wird so hoch, dass die
        ganze Margin Box hineinpasst. Der <code>span</code> wird nicht mehr auf mehrere Zeilen verteilt.
      </p>,
    );
  } else if (d === 'block' || d === 'flow-root') {
    parts.push(
      <p key="a">
        <code>{d}</code> ist außen ein Block: Jedes Element beginnt in einer eigenen Zeile. Ohne <code>width</code> füllen{' '}
        <code>span</code> und Link die Breite des Absatzes. Das Bild bleibt bei seiner Eigengröße, weil es ein ersetztes Element
        ist. Der Text davor und danach landet in anonymen Block-Boxen.
      </p>,
      <p key="b">
        Alle Größen und Abstände wirken. Vertikale Margins zwischen Blöcken, die direkt untereinander liegen, können
        zusammenfallen (Margin Collapsing).
      </p>,
    );
    if (d === 'flow-root') {
      parts.push(
        <p key="c">
          Unterschied zu <code>block</code>: <code>flow-root</code> erzeugt immer einen neuen Block Formatting Context. Darin
          bleiben Floats eingeschlossen, und die Margins der Kinder fallen nicht mit den eigenen zusammen. Hier ohne Floats und
          Kind-Blöcke siehst du deshalb keinen Unterschied.
        </p>,
      );
    }
  } else if (d === 'flex' || d === 'inline-flex') {
    parts.push(
      <p key="a">
        <code>{d}</code> ist zweiwertig <code>{d === 'flex' ? 'block flex' : 'inline flex'}</code>. Außen verhält sich das
        Element wie {d === 'flex' ? <code>block</code> : <code>inline-block</code>}, innen werden die Kinder zu Flex Items.
        Beim <code>span</code> wird der Text darin zu einem anonymen Flex Item.
      </p>,
    );
    if (d === 'inline-flex') {
      parts.push(
        <p key="b">
          Für die Zeile zählt wieder die Margin Box: <code>margin-block</code> und <code>padding-block</code> machen die
          Zeilenbox höher.
        </p>,
      );
    }
  } else if (d === 'none') {
    parts.push(
      <p key="a">
        <code>display: none</code> erzeugt gar keine Box. Das Layout sieht aus, als gäbe es die Elemente nicht, alle Maße sind 0.
        Auch Screenreader lesen sie nicht mehr vor.
      </p>,
      <p key="b">
        Soll der Platz frei bleiben, nimmst du <code>visibility: hidden</code>. Den Vergleich findest du in der Lektion{' '}
        <Link href="/css/verstecken/">display: none, visibility und opacity</Link>.
      </p>,
    );
  } else {
    parts.push(
      <p key="a">
        <code>display: contents</code> entfernt die Box des Elements, aber nicht seine Kinder. Beim <code>span</code> und beim
        Link steht der Text weiter da, als gäbe es das Element nicht: Hintergrund, Padding und Margin verschwinden.
      </p>,
      <p key="b">
        Beim Bild wirkt der Wert wie <code>none</code>. Laut Spezifikation wird <code>contents</code> bei ersetzten Elementen wie{' '}
        <code>&lt;img&gt;</code> zu <code>none</code>.
      </p>,
      <p key="c">
        MDN warnt: Einige Browser-Implementierungen entfernen ein Element mit <code>display: contents</code> aus dem
        Accessibility Tree. Screenreader kündigen es dann nicht mehr an. Laut Spezifikation ist das falsch.
      </p>,
    );
  }

  if (s.sized && d === 'inline') {
    parts.push(
      <p key="sz">
        Vergleiche die Maße: Beim Bild wirken <code>width: {s.width}px</code> und <code>height: {s.height}px</code> (das
        Padding kommt bei <code>content-box</code> dazu). Der <code>span</code> bleibt so groß wie sein Text.
      </p>,
    );
  }

  if (d === 'inline' || d === 'inline-block' || d === 'inline-flex') {
    if (d !== 'inline-flex' && s.valign !== 'baseline') {
      parts.push(
        <p key="va">
          <code>vertical-align: {s.valign}</code> verschiebt die Boxen in der Zeile.{' '}
          {s.valign === 'top' || s.valign === 'bottom'
            ? 'top und bottom richten sich nach der ganzen Zeilenbox.'
            : 'middle und text-bottom richten sich nach der Schrift des Elternelements.'}
        </p>,
      );
    }
    if (m && m.gapH !== null && m.gapH > 0.5) {
      parts.push(
        <p key="ws">
          Zwischen <code>span</code> und Bild sind {m.gapH}px Lücke, ohne dass ein Margin gesetzt ist. Das ist der Leerraum aus dem
          HTML: Zwischen Inline- und Inline-Block-Elementen wird er zu einem normalen Leerzeichen. Schalte den Leerraum aus und
          vergleiche.
        </p>,
      );
    }
    if (m && m.gapBelow !== null && m.gapBelow > 0.5) {
      parts.push(
        <p key="gap">
          Unter dem Bild im Container bleiben {m.gapBelow}px frei. Das Bild hat keine eigene Grundlinie, seine Unterkante sitzt bei{' '}
          <code>baseline</code> auf der Grundlinie des Textes. Darunter hält die Zeile Platz für Unterlängen (wie bei g oder p)
          frei. Abhilfe: <code>display: block</code> oder ein anderes <code>vertical-align</code>.
        </p>,
      );
    }
  }

  return <>{parts}</>;
}
