'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „Text gestalten“. Alle Werte misst die Seite live in der Vorschau.

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 0 });

/** Breite jeder gesetzten Zeile, aus den Rechtecken einer Range. Zählt auch abgeschnittene Zeilen. */
function lineWidths(doc: Document, el: Element): number[] {
  const r = doc.createRange();
  r.selectNodeContents(el);
  const lines: { top: number; left: number; right: number }[] = [];
  for (const x of Array.from(r.getClientRects())) {
    if (x.width === 0) continue;
    const hit = lines.find((l) => Math.abs(l.top - x.top) < 5);
    if (hit) {
      hit.left = Math.min(hit.left, x.left);
      hit.right = Math.max(hit.right, x.right);
    } else lines.push({ top: x.top, left: x.left, right: x.right });
  }
  return lines.sort((a, b) => a.top - b.top).map((l) => Math.round(l.right - l.left));
}

/* ---------- 1. text-transform ---------- */

type Transform = 'none' | 'uppercase' | 'capitalize';
const TRANSFORM_TEXT = 'neue Straßenbahn';

const TRANSFORM_RESULT: Record<Transform, ReactNode> = {
  none: 'Anzeige und Quelltext sind gleich.',
  uppercase: (
    <>
      Aus ß wird SS. Der Quelltext bleibt, nur <code>innerText</code> liefert die Großbuchstaben.
    </>
  ),
  capitalize: (
    <>
      Jedes Wort beginnt groß. Auch das ändert nur die Anzeige und <code>innerText</code>.
    </>
  ),
};

export function TextTransformDemo() {
  const [value, setValue] = useState<Transform>('uppercase');
  const [m, setM] = useState<{ content: string; inner: string } | null>(null);
  const css = `.tab {
  text-transform: ${value};
}`;
  const html = `<p class="tab">${TRANSFORM_TEXT}</p>`;
  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLElement>('.tab');
    if (el) setM({ content: el.textContent ?? '', inner: el.innerText });
  }, []);
  return (
    <MiniPlayground
      title="Was liest JavaScript?"
      task="Im HTML steht „neue Straßenbahn“. Achte auf das ß."
      onReset={() => setValue('uppercase')}
      controls={
        <Segmented
          label="text-transform"
          value={value}
          options={[
            { value: 'none', label: 'none' },
            { value: 'uppercase', label: 'uppercase' },
            { value: 'capitalize', label: 'capitalize' },
          ]}
          onChange={setValue}
        />
      }
      result={TRANSFORM_RESULT[value]}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={html} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Text mit text-transform" html={html} css={`p{margin:0;font-size:24px;font-weight:600}\n${css}`} minHeight={68} onRender={onRender} />
      <Facts
        items={[
          { label: <code>textContent</code>, value: m?.content ?? '…' },
          { label: <code>innerText</code>, value: m?.inner ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. text-wrap ---------- */

type Wrap = 'auto' | 'balance' | 'pretty';
const WRAP_TEXT = 'Sieben Tipps, mit denen dein Text auf jedem Handy gut passt';

export function TextWrapDemo() {
  const [wrap, setWrap] = useState<Wrap>('auto');
  const [width, setWidth] = useState(220);
  const [m, setM] = useState<{ now: number[]; auto: number[]; known: boolean } | null>(null);
  const css = `h2 {
  width: ${width}px;
  text-wrap-style: ${wrap};
}`;
  // .auto ist eine unsichtbare Kopie mit normalem Umbruch, zum Vergleich
  const html = `<h2><span>${WRAP_TEXT}</span></h2><h2 class="auto" aria-hidden="true"><span>${WRAP_TEXT}</span></h2>`;
  const onRender = (doc: Document) => {
    const [a, b] = Array.from(doc.querySelectorAll('h2 span'));
    if (!a || !b) return;
    setM({ now: lineWidths(doc, a), auto: lineWidths(doc, b), known: !!doc.defaultView?.CSS.supports('text-wrap-style', wrap) });
  };
  const changed = m ? m.now.join() !== m.auto.join() : false;
  let result: ReactNode;
  if (wrap === 'auto') result = 'Der Browser füllt jede Zeile so voll, wie es geht. Was übrig bleibt, steht in der letzten.';
  else if (m && !m.known)
    result = (
      <>
        Dein Browser kennt <code>{wrap}</code> nicht und bricht normal um.
      </>
    );
  else if (wrap === 'balance') result = changed ? 'Die Wörter sind gleichmäßiger verteilt. Die Anzahl der Zeilen bleibt gleich.' : 'Bei dieser Breite ändert balance nichts.';
  else result = changed ? 'pretty verlängert die sehr kurze letzte Zeile. Die oberen Zeilen bleiben fast gleich.' : 'Bei dieser Breite hat pretty nichts zu verbessern.';
  return (
    <MiniPlayground
      title="Wie werden die Zeilen verteilt?"
      task="Vergleiche die letzte Zeile. Ändere danach die Breite."
      onReset={() => {
        setWrap('auto');
        setWidth(220);
      }}
      controls={
        <>
          <Segmented
            label="text-wrap-style"
            value={wrap}
            options={[
              { value: 'auto', label: 'auto' },
              { value: 'balance', label: 'balance' },
              { value: 'pretty', label: 'pretty' },
            ]}
            onChange={setWrap}
          />
          <Slider label="Breite der Überschrift" value={width} min={190} max={270} step={5} unit=" px" onChange={setWidth} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <Facts
              items={[
                { label: `Zeilenbreiten mit ${wrap}`, value: `${m.now.join(' · ')} px` },
                { label: 'Zeilenbreiten mit auto', value: `${m.auto.join(' · ')} px` },
              ]}
            />
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Überschrift mit markierten Zeilen"
        html={html}
        css={`h2{margin:0;font-size:22px;line-height:1.35}h2 span{background:#fbd9e8}\n${css}\nh2.auto{position:absolute;top:0;left:0;visibility:hidden;text-wrap-style:auto}`}
        minHeight={152}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Ellipse im Flex-Layout ---------- */

export function EllipsisFlexDemo() {
  const [min, setMin] = useState(false);
  const [width, setWidth] = useState(210);
  const [m, setM] = useState<{ item: number; space: number; cut: boolean } | null>(null);
  const css = `.zeile {
  display: flex;
  gap: 8px;
  width: ${width}px;
}
.item {
  flex: 1;${min ? '\n  min-width: 0;' : ''}
}
.titel {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}`;
  const html = `<div class="zeile">
  <span class="icon"></span>
  <div class="item">
    <p class="titel">Fahrplan für die Weihnachtszeit</p>
  </div>
</div>`;
  const onRender = useCallback((doc: Document) => {
    const row = doc.querySelector('.zeile');
    const icon = doc.querySelector('.icon');
    const item = doc.querySelector('.item');
    const title = doc.querySelector('.titel');
    if (!row || !icon || !item || !title) return;
    setM({ item: item.getBoundingClientRect().width, space: row.clientWidth - icon.getBoundingClientRect().width - 8, cut: title.scrollWidth > title.clientWidth });
  }, []);
  const over = m ? m.item > m.space + 1 : false;
  return (
    <MiniPlayground
      title="Warum fehlt die Ellipse?"
      task="Die drei Regeln für die Ellipse stimmen. Schalte min-width: 0 dazu."
      onReset={() => {
        setMin(false);
        setWidth(210);
      }}
      controls={
        <>
          <Toggle label="min-width: 0 am Flex-Item" checked={min} onChange={setMin} />
          <Slider label="Breite der Zeile" value={width} min={150} max={280} step={5} unit=" px" onChange={setWidth} />
        </>
      }
      result={
        over
          ? 'Das Item wird nicht schmaler als sein Text. Der Text passt also hinein, und es gibt keine Ellipse.'
          : m?.cut
            ? 'Das Item darf jetzt schrumpfen. Der Text passt nicht mehr hinein, die Ellipse erscheint.'
            : 'Der Text passt ganz in die Zeile. Es gibt nichts zu kürzen.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={html} />
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Zeile mit Icon und Titel"
        html={html}
        css={`html{overflow-x:clip}body{padding:16px 12px}.zeile{align-items:center;outline:2px dashed #5b4a63;outline-offset:2px}.icon{flex:none;width:24px;height:24px;border-radius:6px;background:#c21366}.titel{margin:0;background:#fbd9e8}\n${css}`}
        minHeight={56}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Platz für das Item', value: m ? `${fmt(m.space)} px` : '…' },
          { label: 'Breite des Items', value: m ? `${fmt(m.item)} px` : '…', tone: over ? 'bad' : 'good' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. line-clamp ---------- */

const CLAMP_TEXT = 'Barrierefreie Formulare: Warum Labels, Fehlermeldungen und die Reihenfolge beim Fokus wichtiger sind als jede Animation.';

export function LineClampDemo() {
  const [lines, setLines] = useState(2);
  const [m, setM] = useState<{ all: number; shown: number; client: number; scroll: number; chars: number } | null>(null);
  const css = `.teaser {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: ${lines};
  overflow: hidden;
}`;
  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector<HTMLElement>('.teaser');
    if (!el) return;
    const lh = parseFloat(doc.defaultView?.getComputedStyle(el).lineHeight ?? '') || 24;
    setM({ all: lineWidths(doc, el).length, shown: Math.round(el.clientHeight / lh), client: el.clientHeight, scroll: el.scrollHeight, chars: (el.textContent ?? '').length });
  }, []);
  const hidden = m ? m.all - m.shown : 0;
  return (
    <MiniPlayground
      title="Wo ist der gekürzte Text?"
      task="Zieh den Regler, bis nichts mehr gekürzt ist."
      onReset={() => setLines(2)}
      controls={<Slider label="-webkit-line-clamp" value={lines} min={1} max={6} onChange={setLines} />}
      result={
        hidden > 0
          ? `${hidden === 1 ? 'Eine Zeile ist' : `${hidden} Zeilen sind`} abgeschnitten. Im DOM steht der ganze Text, Screenreader lesen ihn vor.`
          : 'Alle Zeilen sind zu sehen. Es gibt nichts zu kürzen.'
      }
      details={[
        {
          label: 'Im Code prüfen',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: <code>clientHeight</code>, value: `${m.client} px` },
                  { label: <code>scrollHeight</code>, value: `${m.scroll} px` },
                ]}
              />
              <p>
                Ist <code>scrollHeight</code> größer als <code>clientHeight</code>, wurde gekürzt.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: gekürzter Teaser"
        html={`<p class="teaser">${CLAMP_TEXT}</p>`}
        css={`body{padding:12px 14px}p{margin:0;max-width:270px;line-height:24px;background:#fbd9e8}\n${css}`}
        minHeight={168}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Zeilen sichtbar', value: m ? `${m.shown} von ${m.all}` : '…' },
          { label: 'Zeichen im DOM', value: m ? `${m.chars} von ${CLAMP_TEXT.length}` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
