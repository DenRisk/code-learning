'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/position.css';

// Vier kleine Demos zur Lektion „position“. Alle Werte misst der Browser in der Vorschau.
// Farben und Beschriftungen stehen in den LOOK-Konstanten und nicht im gezeigten Code.

const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString('de-DE');
const TARGET_LOOK = `box-sizing:border-box;padding:3px 8px;font:700 13px/20px system-ui,sans-serif;color:#fff;background:#c21366;border-radius:4px;white-space:nowrap`;

/* ---------- 1. Bleibt der Platz reserviert? ---------- */

type FlowPos = 'static' | 'relative' | 'absolute';
const FLOW_OPTIONS = [
  { value: 'static' as const, label: 'static' },
  { value: 'relative' as const, label: 'relative' },
  { value: 'absolute' as const, label: 'absolute' },
];
const FLOW_LOOK = `.list{padding:8px;border:2px solid #8f7a9c;background:#faf7fb}
.sib{padding:4px 8px;font:14px/20px system-ui,sans-serif;background:#d8ccdf}
.box{width:72px;${TARGET_LOOK}}`;
const FLOW_RESULT: Record<FlowPos, ReactNode> = {
  static: (
    <>
      <code>top</code> und <code>left</code> wirken nicht. Das Ziel steht an seiner normalen Stelle.
    </>
  ),
  relative: 'Das Ziel ist verschoben. Sein alter Platz bleibt als Lücke stehen.',
  absolute: (
    <>
      Das Ziel braucht keinen Platz mehr, „danach“ rückt hoch. <code>top</code> und <code>left</code> messen ab dem Rand von{' '}
      <code>.list</code>.
    </>
  ),
};

export function PositionFlowDemo() {
  const [pos, setPos] = useState<FlowPos>('static');
  const [gap, setGap] = useState<number | null>(null);
  const css = `.list {
  position: relative;
}

.box {
  position: ${pos};
  top: 12px;
  left: 110px;
}`;
  const html = `<div class="list">
  <div class="sib">davor</div>
  <div class="box">Ziel</div>
  <div class="sib">danach</div>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const [a, b] = Array.from(doc.querySelectorAll('.sib'));
    if (a && b) setGap(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom);
  }, []);

  return (
    <MiniPlayground
      title="Rückt der Nachbar nach?"
      task="top und left sind immer gesetzt. Achte auf den Platz zwischen „davor“ und „danach“."
      onReset={() => setPos('static')}
      controls={<Segmented label="position des Ziels" value={pos} options={FLOW_OPTIONS} onChange={setPos} />}
      result={FLOW_RESULT[pos]}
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
      <LivePreview title="Vorschau: Ziel zwischen zwei Geschwistern" html={html} css={`${FLOW_LOOK}\n${css}`} minHeight={136} onRender={onRender} />
      <Facts items={[{ label: 'Platz zwischen den Geschwistern', value: gap === null ? '…' : `${fmt(gap)} px` }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Worauf beziehen sich Prozentwerte? ---------- */

type PctProp = 'top' | 'left' | 'width';
const PCT_OPTIONS = [
  { value: 'top' as const, label: 'top' },
  { value: 'left' as const, label: 'left' },
  { value: 'width' as const, label: 'width' },
];
const PCT_LOOK = `.card{border:3px solid #c21366;background:#fff3c4}
.box{${TARGET_LOOK}}`;

export function PositionPercentDemo() {
  const [prop, setProp] = useState<PctProp>('top');
  const [w, setW] = useState(220);
  const [h, setH] = useState(120);
  const [m, setM] = useState<{ w: number; h: number; value: string } | null>(null);
  const css = `.card {
  position: relative;
  width: ${w}px;
  height: ${h}px;
}

.box {
  position: absolute;
  ${prop}: 50%;
}`;

  const onRender = useCallback(
    (doc: Document) => {
      const card = doc.querySelector('.card');
      const box = doc.querySelector('.box');
      if (!card || !box || !doc.defaultView) return;
      const px = parseFloat(doc.defaultView.getComputedStyle(box).getPropertyValue(prop));
      setM({ w: card.clientWidth, h: card.clientHeight, value: `${fmt(px)} px` });
    },
    [prop],
  );

  const base = prop === 'top' ? 'Höhe' : 'Breite';
  return (
    <MiniPlayground
      title="50 % wovon?"
      task="Ändere Breite und Höhe der Karte. Worauf reagiert der Wert?"
      onReset={() => {
        setProp('top');
        setW(220);
        setH(120);
      }}
      controls={
        <>
          <Segmented label="Auf 50 % gesetzt" value={prop} options={PCT_OPTIONS} onChange={setProp} />
          <div className="pos-pair">
            <Slider label="Breite" value={w} min={140} max={240} step={10} unit="px" onChange={setW} />
            <Slider label="Höhe" value={h} min={60} max={140} step={10} unit="px" onChange={setH} />
          </div>
        </>
      }
      result={
        <>
          <code>{prop}</code> rechnet mit der {base} der Karte. Die {base === 'Höhe' ? 'Breite' : 'Höhe'} ist egal.
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Ziel in einer Karte"
        html={'<div class="card"><div class="box">Ziel</div></div>'}
        css={`${PCT_LOOK}\n${css}`}
        minHeight={178}
        onRender={onRender}
      />
      <Facts items={[{ label: m ? `50 % von ${prop === 'top' ? m.h : m.w} px ${base}` : `50 % der ${base}`, value: m?.value ?? '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Containing Block finden ---------- */

type FindPos = 'absolute' | 'fixed';
type Flag = 'none' | 'relative' | 'transform' | 'filter' | 'contain' | 'willChange';
const FIND_OPTIONS = [
  { value: 'absolute' as const, label: 'absolute' },
  { value: 'fixed' as const, label: 'fixed' },
];
const FLAG_OPTIONS: { value: Flag; label: string }[] = [
  { value: 'none', label: 'nichts' },
  { value: 'relative', label: 'relative' },
  { value: 'transform', label: 'transform' },
  { value: 'filter', label: 'filter' },
  { value: 'contain', label: 'contain' },
  { value: 'willChange', label: 'will-change' },
];
const FLAG_CSS: Record<Flag, string> = {
  none: '/* nichts gesetzt */',
  relative: 'position: relative;',
  transform: 'transform: translate(0);',
  filter: 'filter: blur(0);',
  contain: 'contain: layout;',
  willChange: 'will-change: transform;',
};
const FIND_LOOK = `body{padding:12px}
.tag{font:700 12px/16px ui-monospace,monospace;color:#5b4a63}
.a{height:150px;padding:8px 10px;border:3px solid #8f7a9c;background:#efe8f3}
.b{height:88px;margin:4px 24px 0 16px;padding:8px 10px;border:3px solid #4f8fcf;background:#fff}
.box{${TARGET_LOOK}}
.vp{display:none;position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 0 3px #c21366}`;
const FIND_HTML = `<div class="a"><div class="tag">A</div>
<div class="b"><div class="tag">B</div>
<div class="box">Ziel</div>
</div></div>
<div class="vp"></div>`;

type Cb = 'a' | 'b' | 'viewport' | 'icb';
const CB_NAME: Record<Cb, string> = { a: 'A', b: 'B', viewport: 'Viewport', icb: 'Initial Containing Block' };

interface Found {
  cb: Cb;
  reason: string;
  offsetParent: string;
  fits: boolean;
  size: string;
}

/** Warum ein Vorfahre den Containing Block bildet. Leer, wenn er es nicht tut. */
function reasonOf(cs: CSSStyleDeclaration, pos: FindPos): string {
  if (pos === 'absolute' && cs.position !== 'static') return `position: ${cs.position}`;
  if (cs.transform !== 'none') return 'transform';
  if (cs.filter !== 'none') return 'filter';
  if (cs.contain !== 'none') return `contain: ${cs.contain}`;
  if (cs.willChange !== 'auto') return `will-change: ${cs.willChange}`;
  return '';
}

/** Bestimmt den Containing Block aus den berechneten Styles und vergleicht ihn mit der gemessenen Position. */
function findCb(doc: Document): Found | null {
  const win = doc.defaultView;
  const box = doc.querySelector<HTMLElement>('.box');
  if (!win || !box) return null;
  const pos = win.getComputedStyle(box).position as FindPos;
  let cb: Cb = pos === 'fixed' ? 'viewport' : 'icb';
  let reason = '';
  let x = 0;
  let y = 0;
  let w = doc.documentElement.clientWidth;
  let h = doc.documentElement.clientHeight;
  for (const name of ['b', 'a'] as const) {
    const el = doc.querySelector(`.${name}`);
    if (!el) return null;
    reason = reasonOf(win.getComputedStyle(el), pos);
    if (!reason) continue;
    cb = name;
    // Padding Box: Border Box ohne Rahmen
    const r = el.getBoundingClientRect();
    x = r.left + el.clientLeft;
    y = r.top + el.clientTop;
    w = el.clientWidth;
    h = el.clientHeight;
    break;
  }
  const t = box.getBoundingClientRect();
  const op = box.offsetParent;
  return {
    cb,
    reason,
    offsetParent: op ? (op.className ? op.className.toUpperCase() : op.localName) : 'null',
    fits: Math.abs(t.top - (y + 6)) <= 1 && Math.abs(t.right - (x + w - 6)) <= 1,
    size: `${fmt(w)} × ${fmt(h)} px`,
  };
}

export function PositionContainingBlockDemo() {
  const [pos, setPos] = useState<FindPos>('absolute');
  const [a, setA] = useState<Flag>('relative');
  const [b, setB] = useState<Flag>('none');
  const [m, setM] = useState<Found | null>(null);
  const css = `.a {
  ${FLAG_CSS[a]}
}

.b {
  ${FLAG_CSS[b]}
}

.box {
  position: ${pos};
  top: 6px;
  right: 6px;
}`;
  let mark = '';
  if (m) mark = m.cb === 'a' || m.cb === 'b' ? `.${m.cb}{background:#fff3c4;border-color:#c21366}` : '.vp{display:block}body{background:#fff3c4}';

  const onRender = useCallback((doc: Document) => setM(findCb(doc)), []);

  let result: ReactNode = '…';
  if (m) {
    const skipped = pos === 'fixed' && [a, b].includes('relative');
    if (m.reason)
      result = (
        <>
          {CB_NAME[m.cb]} fängt das Ziel ein, wegen <code>{m.reason}</code>.
        </>
      );
    else if (skipped)
      result = (
        <>
          <code>position: relative</code> zählt für <code>fixed</code> nicht. Es bleibt der Viewport, also der ganze Vorschau-Kasten.
        </>
      );
    else result = `Weder A noch B fängt das Ziel ein. Es misst ab dem ${pos === 'fixed' ? 'Viewport' : 'Seitenanfang'}, also ab dem Vorschau-Kasten.`;
  }

  return (
    <MiniPlayground
      title="Wer fängt das Ziel ein?"
      task="Das Ziel steckt in B, B steckt in A. Gelb mit rotem Rand ist der Containing Block."
      onReset={() => {
        setPos('absolute');
        setA('relative');
        setB('none');
      }}
      controls={
        <>
          <Segmented label="position des Ziels" value={pos} options={FIND_OPTIONS} onChange={setPos} />
          <div className="pos-pair">
            <Select label="A (außen) hat" value={a} options={FLAG_OPTIONS} onChange={setA} />
            <Select label="B (innen) hat" value={b} options={FLAG_OPTIONS} onChange={setB} />
          </div>
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Containing Block', value: CB_NAME[m.cb] },
                  { label: m.reason ? 'Größe seiner Padding Box' : 'Größe', value: m.size },
                  { label: <code>offsetParent</code>, value: m.offsetParent },
                  { label: 'Gemessene Position passt dazu', value: m.fits ? 'ja' : 'nein', tone: m.fits ? 'good' : 'bad' },
                ]}
              />
              <p>
                Den Containing Block bestimmt die Demo aus den berechneten Styles von A und B. Danach vergleicht sie ihn mit der
                gemessenen Position des Ziels.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Ziel in B, B in A" html={FIND_HTML} css={`${FIND_LOOK}\n${css}\n${mark}`} minHeight={196} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. Aufspannen und zentrieren ---------- */

const STRETCH_LOOK = `.card{height:64px;border:3px solid #c21366;background:#fff3c4}
.dialog{${TARGET_LOOK}}`;

export function PositionStretchDemo() {
  const [right, setRight] = useState(false);
  const [width, setWidth] = useState(false);
  const [auto, setAuto] = useState(false);
  const [m, setM] = useState<{ w: number; ml: string; mr: string } | null>(null);
  const css = `.dialog {
  position: absolute;
  top: 16px;
  left: 0;${right ? '\n  right: 0;' : ''}${width ? '\n  width: 100px;' : ''}${auto ? '\n  margin-inline: auto;' : ''}
}`;

  const onRender = useCallback((doc: Document) => {
    const el = doc.querySelector('.dialog');
    if (!el || !doc.defaultView) return;
    const cs = doc.defaultView.getComputedStyle(el);
    setM({ w: el.getBoundingClientRect().width, ml: fmt(parseFloat(cs.marginLeft)), mr: fmt(parseFloat(cs.marginRight)) });
  }, []);

  let result: string;
  if (right && width && auto) result = 'Der freie Platz geht zu gleichen Teilen an beide Margins. Die Box steht in der Mitte.';
  else if (right && width) result = 'Die Breite steht fest. Die Box bleibt links, rechts ist Platz frei.';
  else if (right && auto) result = 'Die Box füllt schon die ganze Karte. Für die Margins bleibt nichts übrig.';
  else if (right) result = 'left und right stehen fest. Der Browser spannt die Box dazwischen auf.';
  else if (auto) result = 'Ohne right verteilt der Browser keinen Platz. Die Margins bleiben 0.';
  else if (width) result = 'Die Breite steht fest, die Box klebt links.';
  else result = 'Nur left ist gesetzt. Die Box ist so breit wie ihr Text.';

  return (
    <MiniPlayground
      title="Aufspannen oder zentrieren"
      task="left: 0 ist gesetzt. Schalte die drei Werte nacheinander ein."
      onReset={() => {
        setRight(false);
        setWidth(false);
        setAuto(false);
      }}
      controls={
        <>
          <Toggle label="right: 0" checked={right} onChange={setRight} />
          <Toggle label="width: 100px" checked={width} onChange={setWidth} />
          <Toggle label="margin-inline: auto" checked={auto} onChange={setAuto} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Dialog in einer Karte"
        html={'<div class="card"><div class="dialog">Dialog</div></div>'}
        css={`.card{position:relative}\n${STRETCH_LOOK}\n${css}`}
        minHeight={102}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Breite der Box', value: m ? `${fmt(m.w)} px` : '…' },
          { label: 'Margin links / rechts', value: m ? `${m.ml} / ${m.mr} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
