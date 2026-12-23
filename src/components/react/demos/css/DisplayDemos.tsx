'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „display“. Alle Werte misst der Browser in der Vorschau.
// Farben und Hilfsrahmen stehen in den LOOK-Konstanten und nicht im gezeigten Code.

const px = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('de-DE')} px`;

// Ein kleines Bild als SVG-Daten-URL: ein echtes <img>, also ein ersetztes Element mit Eigengröße
const IMG_SRC = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" preserveAspectRatio="none"><rect width="48" height="48" fill="#5b4a63"/><circle cx="34" cy="14" r="6" fill="#fde7c8"/><path d="M0 48 18 22l12 16 6-8 12 18z" fill="#c8efdc"/></svg>',
)}`;

/* ---------- 1. Zeilenhöhe und Padding ---------- */

type LineDisplay = 'inline' | 'inline-block';
const LINE_OPTIONS = [
  { value: 'inline' as const, label: 'inline' },
  { value: 'inline-block' as const, label: 'inline-block' },
];
const LINE_LOOK = `p{margin:0;line-height:1.6;outline:1px dashed #7a5aa6;outline-offset:4px}
.tag{background:rgb(251 191 36 / .55)}`;

export function DisplayLineDemo() {
  const [display, setDisplay] = useState<LineDisplay>('inline');
  const [pad, setPad] = useState(0);
  const [m, setM] = useState<{ p: number; tag: number } | null>(null);
  const css = `.tag {
  display: ${display};
  padding-block: ${pad}px;
}`;
  const html = `<p>Der Versand ist heute für alle Kunden <span class="tag">gratis</span> und dauert nur zwei Tage.</p>`;

  const onRender = useCallback((doc: Document) => {
    const p = doc.querySelector('p');
    const tag = doc.querySelector('.tag');
    if (p && tag) setM({ p: p.getBoundingClientRect().height, tag: tag.getBoundingClientRect().height });
  }, []);

  let result: ReactNode = 'Ohne Padding ist der span so hoch wie sein Text. Zieh den Regler nach rechts.';
  if (pad > 0)
    result =
      display === 'inline'
        ? 'Die gelbe Fläche wächst, der Absatz nicht. Das Padding ragt in die Nachbarzeilen.'
        : 'Jetzt zählt die ganze Box. Die Zeile wird höher und schiebt die anderen Zeilen weg.';

  return (
    <MiniPlayground
      title="Macht Padding die Zeile höher?"
      task="Gib dem gelben span Padding. Wechsle dann zu inline-block."
      onReset={() => {
        setDisplay('inline');
        setPad(0);
      }}
      controls={
        <>
          <Segmented label=".tag { display }" value={display} options={LINE_OPTIONS} onChange={setDisplay} />
          <Slider label="padding-block" value={pad} min={0} max={16} unit="px" onChange={setPad} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Absatz mit gelbem span" html={html} css={`${LINE_LOOK}\n${css}`} minHeight={110} onRender={onRender} />
      <Facts
        items={[
          { label: 'Höhe des Absatzes', value: m ? px(m.p) : '…' },
          { label: 'Höhe der gelben Fläche', value: m ? px(m.tag) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. width und height an span und img ---------- */

type SizeDisplay = 'inline' | 'inline-block' | 'block';
const SIZE_OPTIONS = [
  { value: 'inline' as const, label: 'inline' },
  { value: 'inline-block' as const, label: 'inline-block' },
  { value: 'block' as const, label: 'block' },
];
const SIZE_LOOK = `p{margin:0}
span{background:#bfe0ff}`;

const SIZE_RESULT: Record<SizeDisplay, { auto: string; sized: string }> = {
  inline: {
    auto: 'span und Bild laufen mit dem Text in der Zeile. Setz jetzt eine Größe.',
    sized: 'Beim Bild wirken beide Werte. Der span bleibt so groß wie sein Text.',
  },
  'inline-block': {
    auto: 'Ohne feste Größe sieht es fast aus wie inline. Setz jetzt eine Größe.',
    sized: 'Jetzt wirken beide Werte auch beim span. Er bleibt trotzdem in der Zeile.',
  },
  block: {
    auto: 'Jedes Element hat eine eigene Zeile. Der span füllt die Breite, das Bild behält seine Eigengröße.',
    sized: 'Beide Werte wirken, und jedes Element beginnt eine eigene Zeile.',
  },
};

export function DisplaySizeDemo() {
  const [display, setDisplay] = useState<SizeDisplay>('inline');
  const [sized, setSized] = useState(false);
  const [m, setM] = useState<{ span: string; img: string } | null>(null);
  const css = `span,
img {
  display: ${display};${sized ? '\n  width: 90px;\n  height: 56px;' : ''}
}`;
  const htmlOf = (src: string) => `<p>
  Text <span>span</span>
  <img src="${src}" alt="Berg"> Text
</p>`;

  const onRender = useCallback((doc: Document) => {
    const span = doc.querySelector('span');
    const img = doc.querySelector('img');
    if (span && img)
      setM({ span: `${span.offsetWidth} × ${span.offsetHeight} px`, img: `${img.offsetWidth} × ${img.offsetHeight} px` });
  }, []);

  return (
    <MiniPlayground
      title="Wer hält sich an width und height?"
      task="Setz eine Größe. Vergleiche den blauen span mit dem Bild."
      onReset={() => {
        setDisplay('inline');
        setSized(false);
      }}
      controls={
        <>
          <Segmented label="display für span und img" value={display} options={SIZE_OPTIONS} onChange={setDisplay} />
          <Toggle label="width: 90px; height: 56px" checked={sized} onChange={setSized} />
        </>
      }
      result={SIZE_RESULT[display][sized ? 'sized' : 'auto']}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={htmlOf('berg.svg')} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Text mit span und Bild" html={htmlOf(IMG_SRC)} css={`${SIZE_LOOK}\n${css}`} minHeight={110} onRender={onRender} />
      <Facts
        items={[
          { label: 'Größe des span', value: m?.span ?? '…' },
          { label: 'Größe des Bildes', value: m?.img ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Lücke zwischen inline-blocks ---------- */

type TabsDisplay = 'block' | 'flex';
const TABS_OPTIONS = [
  { value: 'block' as const, label: 'block' },
  { value: 'flex' as const, label: 'flex' },
];
const TABS_LOOK = `.tab{padding:6px 12px;background:#bfe0ff}`;

export function DisplayWhitespaceDemo() {
  const [display, setDisplay] = useState<TabsDisplay>('block');
  const [space, setSpace] = useState(true);
  const [gap, setGap] = useState<number | null>(null);
  const css = `.tabs {
  display: ${display};
}

.tab {
  display: inline-block;
}`;
  const tabs = ['Start', 'Preise', 'Hilfe'].map((t) => `<span class="tab">${t}</span>`);
  const html = `<div class="tabs">
  ${tabs.join(space ? '\n  ' : '')}
</div>`;

  const onRender = useCallback((doc: Document) => {
    const [a, b] = Array.from(doc.querySelectorAll('.tab'));
    if (a && b) setGap(b.getBoundingClientRect().left - a.getBoundingClientRect().right);
  }, []);

  let result = 'Der Zeilenumbruch im HTML wird zu einem Leerzeichen. Ein Margin ist nicht gesetzt.';
  if (display === 'flex') result = 'Flex Items stehen in keiner Textzeile. Der Leerraum im HTML zählt nicht. Abstand setzt du mit gap.';
  else if (!space) result = 'Die Tags stehen direkt hintereinander. Ohne Leerraum gibt es keine Lücke.';

  return (
    <MiniPlayground
      title="Woher kommt die Lücke?"
      task="Nimm den Zeilenumbruch weg. Schalte ihn wieder ein und probier flex."
      onReset={() => {
        setDisplay('block');
        setSpace(true);
      }}
      controls={
        <>
          <Segmented label=".tabs { display }" value={display} options={TABS_OPTIONS} onChange={setDisplay} />
          <Toggle label="Zeilenumbruch zwischen den Tags" checked={space} onChange={setSpace} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="html" code={html} />
              <MiniCode lang="css" code={css} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: drei Tabs" html={html} css={`${TABS_LOOK}\n${css}`} minHeight={70} onRender={onRender} />
      <Facts items={[{ label: 'Lücke zwischen den Tabs', value: gap === null ? '…' : px(gap) }]} />
    </MiniPlayground>
  );
}

/* ---------- 4. Lücke unter Bildern ---------- */

type ImgFix = 'none' | 'middle' | 'bottom' | 'block';
const IMG_OPTIONS = [
  { value: 'none' as const, label: 'nichts gesetzt' },
  { value: 'middle' as const, label: 'vertical-align: middle' },
  { value: 'bottom' as const, label: 'vertical-align: bottom' },
  { value: 'block' as const, label: 'display: block' },
];
const IMG_LOOK = `.card{width:max-content;background:#f5a524}
img{width:150px;height:96px}`;

const IMG_RESULT: Record<ImgFix, string> = {
  none: 'Das Bild steht auf der Grundlinie. Der orange Streifen darunter ist Platz für Unterlängen wie bei g und p.',
  middle: 'Das Bild bleibt in der Zeile, steht aber nicht mehr auf der Grundlinie. Der Streifen ist weg.',
  bottom: 'Das Bild sitzt am unteren Rand der Zeile. Der Streifen ist weg.',
  block: 'Das Bild ist ein Block. Es gibt keine Textzeile und damit keinen Streifen.',
};

export function DisplayImageGapDemo() {
  const [fix, setFix] = useState<ImgFix>('none');
  const [gap, setGap] = useState<number | null>(null);
  const decl = fix === 'none' ? '/* nichts gesetzt */' : `${IMG_OPTIONS.find((o) => o.value === fix)?.label};`;
  const css = `.card img {
  ${decl}
}`;

  const onRender = useCallback((doc: Document) => {
    const card = doc.querySelector('.card');
    const img = doc.querySelector('img');
    if (card && img) setGap(card.getBoundingClientRect().bottom - img.getBoundingClientRect().bottom);
  }, []);

  return (
    <MiniPlayground
      title="Lücke unter dem Bild"
      task="Die Karte ist orange. Welche Werte entfernen den Streifen?"
      onReset={() => setFix('none')}
      controls={<Select label=".card img" value={fix} options={IMG_OPTIONS} onChange={setFix} />}
      result={IMG_RESULT[fix]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Karte mit einem Bild"
        html={`<div class="card"><img src="${IMG_SRC}" alt="Berg"></div>`}
        css={`${IMG_LOOK}\n${css}`}
        minHeight={140}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Lücke unter dem Bild', value: gap === null ? '…' : px(gap) }]} />
    </MiniPlayground>
  );
}
