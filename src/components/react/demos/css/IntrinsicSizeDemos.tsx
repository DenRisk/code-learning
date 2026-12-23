'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Intrinsische Größen“. Alle Breiten misst der Browser in der Vorschau.

const px = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })}\u00a0px`;

// Nur zur Darstellung. Steht nicht im gezeigten Code.
const VISUAL_CSS = `body{padding:14px 12px}
.container{position:relative;outline:2px dashed #b9a5c4;outline-offset:2px}
p{margin:0}
.box{background:#bfe0ff;color:#1e1226}`;

const width = (el: Element) => el.getBoundingClientRect().width;

/** min-content und max-content: Kopie der Box außerhalb des Flusses messen und sofort wieder entfernen */
function contentWidth(box: HTMLElement, keyword: 'min-content' | 'max-content'): number {
  const copy = box.cloneNode(true) as HTMLElement;
  copy.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;width:${keyword};min-width:0;max-width:none`;
  box.parentElement!.appendChild(copy);
  const w = width(copy);
  copy.remove();
  return w;
}

/** So weit ragt die Box über den Container hinaus */
const overflowOf = (box: Element, container: Element) =>
  Math.max(0, box.getBoundingClientRect().right - container.getBoundingClientRect().right);

/* ---------- 1. Schlüsselwörter für width ---------- */

type Keyword = 'auto' | 'min-content' | 'max-content' | 'fit-content';
const KEYWORDS = [
  { value: 'fit-content' as const, label: 'fit-content' },
  { value: 'min-content' as const, label: 'min-content' },
  { value: 'max-content' as const, label: 'max-content' },
  { value: 'auto' as const, label: 'auto' },
];

export function IntrinsicKeywordDemo() {
  const [kw, setKw] = useState<Keyword>('fit-content');
  const [container, setContainer] = useState(240);
  const [m, setM] = useState<{ w: number; min: number; max: number; avail: number; over: number } | null>(null);

  const css = `.container {
  width: ${container}px;
}

.box {
  width: ${kw};
}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    const cont = doc.querySelector('.container');
    if (!box || !cont) return;
    setM({
      w: width(box),
      min: contentWidth(box, 'min-content'),
      max: contentWidth(box, 'max-content'),
      avail: width(cont),
      over: overflowOf(box, cont),
    });
  }, []);

  let result: ReactNode = '…';
  if (m) {
    if (kw === 'auto') result = 'Die Box füllt den Container. Der Text spielt für die Breite keine Rolle.';
    else if (kw === 'min-content') result = 'Das längste Wort bestimmt die Breite. Der Container spielt keine Rolle.';
    else if (kw === 'max-content')
      result = m.over > 0.5 ? `Alles steht in einer Zeile. Die Box ragt ${px(m.over)} heraus.` : 'Alles steht in einer Zeile, und der Platz reicht.';
    else
      result =
        m.max <= m.avail + 0.5
          ? 'Der ganze Text passt in eine Zeile. Die Box ist so breit wie max-content.'
          : 'Der Text passt nicht in eine Zeile. Die Box nimmt den ganzen Platz und bricht um.';
  }

  return (
    <MiniPlayground
      title="Wie breit wird die Box?"
      task="Mach den Container schmaler, bis der Text nicht mehr in eine Zeile passt."
      onReset={() => {
        setKw('fit-content');
        setContainer(240);
      }}
      controls={
        <>
          <Select label="width der Box" value={kw} options={KEYWORDS} onChange={setKw} />
          <Slider label="Breite des Containers" value={container} min={120} max={260} step={10} unit="px" onChange={setContainer} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: (
            <Facts
              items={[
                { label: 'Breite der Box', value: m ? px(m.w) : '…' },
                { label: 'min-content', value: m ? px(m.min) : '…' },
                { label: 'max-content', value: m ? px(m.max) : '…' },
                { label: 'Verfügbarer Platz', value: m ? px(m.avail) : '…' },
              ]}
            />
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Box mit Text in einem Container"
        html={'<div class="container"><p class="box">Inhalt bestimmt die Breite</p></div>'}
        css={`${VISUAL_CSS}\n${css}`}
        minHeight={124}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. width, max-width, min-width ---------- */

export function IntrinsicMinMaxDemo() {
  const [w, setW] = useState(240);
  const [max, setMax] = useState(160);
  const [min, setMin] = useState(80);
  const [m, setM] = useState<{ first: number; withMax: number; final: number } | null>(null);

  const css = `.box {
  width: ${w}px;
  max-width: ${max}px;
  min-width: ${min}px;
}`;

  // Dieselbe Box dreimal messen: ohne Grenzen, nur mit max-width, mit beiden.
  // Die Änderungen werden sofort zurückgenommen, bevor der Browser zeichnet.
  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    if (!box) return;
    box.style.minWidth = '0';
    box.style.maxWidth = 'none';
    const first = width(box);
    box.style.maxWidth = '';
    const withMax = width(box);
    box.removeAttribute('style');
    setM({ first, withMax, final: width(box) });
  }, []);

  const maxWorks = !!m && m.withMax < m.first;
  const minWorks = !!m && m.final > m.withMax;
  return (
    <MiniPlayground
      title="Wer gewinnt?"
      task="Mach min-width größer als max-width."
      onReset={() => {
        setW(240);
        setMax(160);
        setMin(80);
      }}
      controls={
        <>
          <Slider label="width" value={w} min={40} max={260} step={10} unit="px" onChange={setW} />
          <Slider label="max-width" value={max} min={40} max={260} step={10} unit="px" onChange={setMax} />
          <Slider label="min-width" value={min} min={0} max={260} step={10} unit="px" onChange={setMin} />
        </>
      }
      result={
        minWorks
          ? min > max
            ? 'min-width gewinnt, auch gegen max-width.'
            : 'min-width gewinnt: width ist zu klein.'
          : maxWorks
            ? 'max-width gewinnt: width ist zu groß.'
            : 'width gilt. Beide Grenzen greifen nicht ein.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Box mit width, max-width und min-width"
        html={'<div class="box">Box</div>'}
        css={`${VISUAL_CSS}\n.box{padding:4px 0;text-align:center}\n${css}`}
        minHeight={60}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: '1. Nur width', value: m ? px(m.first) : '…' },
          { label: '2. Dazu max-width', value: m ? `${px(m.withMax)}${maxWorks ? ' (kleiner)' : ''}` : '…' },
          { label: '3. Dazu min-width', value: m ? `${px(m.final)}${minWorks ? ' (größer)' : ''}` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Automatische Mindestgröße im Flex-Container ---------- */

type Wrap = 'normal' | 'break-word' | 'anywhere';
const WRAP_OPTIONS = [
  { value: 'normal' as const, label: 'normal' },
  { value: 'break-word' as const, label: 'break-word' },
  { value: 'anywhere' as const, label: 'anywhere' },
];

export function IntrinsicFlexDemo() {
  const [zero, setZero] = useState(false);
  const [wrap, setWrap] = useState<Wrap>('normal');
  const [m, setM] = useState<{ min: number; w: number; over: number; textOver: boolean } | null>(null);

  const css = `.container {
  display: flex;
  gap: 8px;
  width: 200px;
}

.icon {
  flex: none;
  width: 40px;
}

.box {
  min-width: ${zero ? '0' : 'auto'};
  overflow-wrap: ${wrap};
}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector<HTMLElement>('.box');
    const cont = doc.querySelector('.container');
    if (!box || !cont) return;
    setM({
      min: contentWidth(box, 'min-content'),
      w: width(box),
      over: overflowOf(box, cont),
      textOver: box.scrollWidth > box.clientWidth + 1,
    });
  }, []);

  let result: ReactNode = '…';
  if (m) {
    if (m.over > 0.5)
      result =
        wrap === 'break-word'
          ? 'Die Zeile ragt weiter heraus. break-word macht min-content nicht kleiner.'
          : 'Die Zeile ragt heraus. Die Box schrumpft nicht unter min-content.';
    else if (m.textOver) result = 'Die Box passt jetzt. Der Text bricht aber nicht um und ragt aus der Box.';
    else if (zero) result = 'Die Box darf schrumpfen, und der Name bricht um.';
    else result = 'anywhere macht min-content klein. Deshalb passt die Box auch ohne min-width: 0.';
  }

  return (
    <MiniPlayground
      title="Langer Name in der Flex-Zeile"
      task="Bring den Dateinamen in den gestrichelten Container. Es gibt mehrere Wege."
      onReset={() => {
        setZero(false);
        setWrap('normal');
      }}
      controls={
        <>
          <Toggle label="min-width: 0" checked={zero} onChange={setZero} />
          <Segmented label="overflow-wrap" value={wrap} options={WRAP_OPTIONS} onChange={setWrap} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Icon und langer Dateiname in einer Zeile"
        html={
          '<div class="container"><span class="icon" aria-hidden="true">PDF</span><p class="box">Jahresabrechnung_2026.pdf</p></div>'
        }
        css={`${VISUAL_CSS}\n.icon{display:grid;place-items:center;height:40px;border-radius:6px;background:#5b4a63;color:#fff;font:700 12px/1 ui-monospace,monospace}\n${css}`}
        minHeight={76}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'min-content', value: m ? px(m.min) : '…' },
          { label: 'Breite der Box', value: m ? px(m.w) : '…' },
          { label: 'Überlauf', value: m ? px(m.over) : '…', tone: m ? (m.over > 0.5 ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Bild: max-width und height: auto ---------- */

// Bild mit fester natürlicher Größe (240 × 120). Als SVG-Data-URL, damit nichts nachgeladen wird.
// preserveAspectRatio="none": Das SVG verzerrt sich wie ein Foto, wenn die Box ein anderes Verhältnis hat.
const IMG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="120" viewBox="0 0 240 120" preserveAspectRatio="none"><rect width="240" height="120" fill="#fde7c8"/><path d="M0 120 80 52l50 42 40-30 70 56z" fill="#d9a35b"/><circle cx="190" cy="36" r="20" fill="#d6186f"/><text x="12" y="26" font-family="monospace" font-size="16" fill="#1e1226">240 × 120</text></svg>`;
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(IMG_SVG)}`;

export function IntrinsicImageDemo() {
  const [maxOn, setMaxOn] = useState(true);
  const [autoOn, setAutoOn] = useState(false);
  const [container, setContainer] = useState(160);
  const [m, setM] = useState<{ w: number; h: number; over: number } | null>(null);

  const decls = [maxOn && 'max-width: 100%;', autoOn && 'height: auto;'].filter(Boolean);
  const css = `.container {
  width: ${container}px;
}

img {
${decls.length ? decls.map((d) => `  ${d}`).join('\n') : '  /* leer */'}
}`;

  const onRender = useCallback((doc: Document) => {
    const img = doc.querySelector('img');
    const cont = doc.querySelector('.container');
    if (!img || !cont) return;
    const r = img.getBoundingClientRect();
    setM({ w: r.width, h: r.height, over: overflowOf(img, cont) });
  }, []);

  const distorted = !!m && Math.abs(m.w / m.h - 2) > 0.02;
  return (
    <MiniPlayground
      title="Warum height: auto?"
      task="Das Bild ist verzerrt. Schalte height: auto ein und ändere die Breite."
      onReset={() => {
        setMaxOn(true);
        setAutoOn(false);
        setContainer(160);
      }}
      controls={
        <>
          <Toggle label="max-width: 100%" checked={maxOn} onChange={setMaxOn} />
          <Toggle label="height: auto" checked={autoOn} onChange={setAutoOn} />
          <Slider label="Breite des Containers" value={container} min={100} max={260} step={10} unit="px" onChange={setContainer} />
        </>
      }
      result={
        !m
          ? '…'
          : distorted
            ? `Das Bild ist verzerrt. Es ist nur noch ${px(m.w)} breit, aber weiter ${px(m.h)} hoch.`
            : m.over > 0.5
              ? `Das Bild bleibt ${px(m.w)} breit und ragt ${px(m.over)} aus dem Container.`
              : `Das Bild passt und hat das richtige Verhältnis: ${px(m.w)} × ${px(m.h)}.`
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={'<div class="container">\n  <img src="bild.svg" alt="…"\n    width="240" height="120">\n</div>'} />
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Bild in einem Container"
        html={`<div class="container"><img src="${IMG_SRC}" width="240" height="120" alt="Beispielbild, natürliche Größe 240 mal 120 Pixel"></div>`}
        css={`${VISUAL_CSS}\nimg{display:block}\n${css}`}
        minHeight={150}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
