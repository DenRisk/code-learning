'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/logical-properties.css';

// Drei kleine Demos zur Lektion „Logical Properties“. Die genannten Seiten sind in der Vorschau gemessen.

type Dir = 'ltr' | 'rtl';
type Side = 'top' | 'right' | 'bottom' | 'left';

const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const DE: Record<Side, string> = { top: 'oben', right: 'rechts', bottom: 'unten', left: 'links' };
const DIRS = [
  { value: 'ltr' as const, label: 'ltr' },
  { value: 'rtl' as const, label: 'rtl' },
];

/** Auf welcher Seite ist der Rahmen genau so breit? */
function borderSide(el: Element, width: number): Side | null {
  const st = el.ownerDocument.defaultView?.getComputedStyle(el);
  if (!st) return null;
  return SIDES.find((s) => Math.abs(parseFloat(st.getPropertyValue(`border-${s}-width`)) - width) < 0.5) ?? null;
}

/* ---------- 1. Wo beginnt die Zeile? ---------- */

type WM = 'horizontal-tb' | 'vertical-rl' | 'vertical-lr';
const INLINE_W = 8;
const BLOCK_W = 4;

const FLOW_CSS = (wm: WM) => `.logisch, .physisch {
  writing-mode: ${wm};
}

.logisch {
  /* lila */
  border-inline-start: ${INLINE_W}px solid #7a3e9d;
  /* blau */
  border-block-start: ${BLOCK_W}px solid #1f5f99;
}

.physisch {
  border-left: ${INLINE_W}px solid #7a3e9d;
  border-top: ${BLOCK_W}px solid #1f5f99;
}`;

const FLOW_VISUAL = `body { padding: 8px; }
.paar { display: flex; gap: 14px; justify-content: center; }
.paar b { display: block; margin-bottom: 4px; font-size: 13px; color: #5b4a63; }
.logisch, .physisch { box-sizing: border-box; width: 128px; height: 120px; padding: 6px; background: #f3eef6; font-size: 14px; line-height: 1.35; }
.paar p { margin: 0; margin-block-end: 6px; }`;

export function LogicalFlowDemo() {
  const [dir, setDir] = useState<Dir>('ltr');
  const [wm, setWm] = useState<WM>('horizontal-tb');
  const [m, setM] = useState<{ is: Side | null; bs: Side | null } | null>(null);
  const css = FLOW_CSS(wm);
  const text = '<p>Erster Absatz</p><p>Zweiter</p>';
  const html = `<div class="paar"><div><b>logisch</b><div class="logisch" dir="${dir}">${text}</div></div><div><b>physisch</b><div class="physisch" dir="${dir}">${text}</div></div></div>`;

  const onRender = useCallback((doc: Document) => {
    const l = doc.querySelector('.logisch');
    if (l) setM({ is: borderSide(l, INLINE_W), bs: borderSide(l, BLOCK_W) });
  }, []);

  const same = m?.is === 'left' && m.bs === 'top';
  return (
    <MiniPlayground
      title="Wo beginnt die Zeile?"
      task="Lila ist der Zeilenanfang, Blau die Seite des ersten Absatzes. Dreh die Richtung, dann die Schrift."
      onReset={() => {
        setDir('ltr');
        setWm('horizontal-tb');
      }}
      controls={
        <>
          <Segmented label="dir" value={dir} options={DIRS} onChange={setDir} />
          <Select
            label="writing-mode"
            value={wm}
            options={(['horizontal-tb', 'vertical-rl', 'vertical-lr'] as const).map((v) => ({ value: v, label: v }))}
            onChange={setWm}
          />
        </>
      }
      result={
        m?.is && m.bs ? (
          <>
            <strong>
              inline-start liegt {DE[m.is]}, block-start {DE[m.bs]}.
            </strong>{' '}
            {same ? 'Beide Karten sehen gleich aus.' : 'Die physische Karte behält ihre Striche links und oben.'}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: eine Karte mit logischen und eine mit physischen Rahmen" html={html} css={`${FLOW_VISUAL}\n${css}`} minHeight={162} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. float: left ---------- */

export function LineLeftDemo() {
  const [wm, setWm] = useState<'horizontal-tb' | 'vertical-rl'>('horizontal-tb');
  const [dir, setDir] = useState<Dir>('ltr');
  const [m, setM] = useState<{ float: Side; border: Side | null } | null>(null);
  const css = `.sidebar {
  writing-mode: ${wm};
  border-left: 8px solid #1f5f99;
}

.icon {
  float: left;
}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector('.sidebar');
    const icon = doc.querySelector('.icon');
    if (!box || !icon) return;
    const b = box.getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    // Ein Float rückt entlang der Zeile. Verglichen wird darum nur in dieser Achse.
    const vertical = doc.defaultView?.getComputedStyle(box).writingMode !== 'horizontal-tb';
    const before = vertical ? i.top + i.bottom < b.top + b.bottom : i.left + i.right < b.left + b.right;
    setM({ float: vertical ? (before ? 'top' : 'bottom') : before ? 'left' : 'right', border: borderSide(box, 8) });
  }, []);

  return (
    <MiniPlayground
      title="Wohin geht float: left?"
      task="Stell die Schrift senkrecht. Was wandert, der Kreis oder der blaue Strich?"
      onReset={() => {
        setWm('horizontal-tb');
        setDir('ltr');
      }}
      controls={
        <>
          <Segmented
            label="writing-mode"
            value={wm}
            options={[
              { value: 'horizontal-tb', label: 'horizontal-tb' },
              { value: 'vertical-rl', label: 'vertical-rl' },
            ]}
            onChange={setWm}
          />
          <Segmented label="dir" value={dir} options={DIRS} onChange={setDir} />
        </>
      }
      result={
        m ? (
          <>
            <strong>
              float: left steht {DE[m.float]}, border-left {m.border ? DE[m.border] : 'nirgends'}.
            </strong>{' '}
            {m.float === 'left'
              ? dir === 'rtl'
                ? 'Der Text beginnt rechts, der Kreis bleibt trotzdem links.'
                : 'In waagerechter Schrift ist beides dieselbe Seite.'
              : 'float meint die linke Seite der Zeile, und die Zeile läuft nach unten.'}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Kasten mit gefloatetem Kreis"
        html={`<div class="sidebar" dir="${dir}"><span class="icon"></span>Der Text fließt um den Kreis herum und bricht dann um.</div>`}
        css={`body { padding: 8px; }
.sidebar { box-sizing: border-box; width: 190px; height: 130px; margin: 0 auto; padding: 8px; background: #f3eef6; font-size: 14px; line-height: 1.45; }
.icon { width: 34px; height: 34px; margin: 3px; border-radius: 50%; background: #c21366; }
${css}`}
        minHeight={146}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Kaskade ---------- */

type Order = 'lp' | 'pl' | 'lm' | 'ml';
const ORDERS: Record<Order, { label: string; decls: [string, string] }> = {
  lp: { label: 'margin-inline-start zuletzt', decls: ['margin-left: 20px;', 'margin-inline-start: 60px;'] },
  pl: { label: 'margin-left zuletzt', decls: ['margin-inline-start: 60px;', 'margin-left: 20px;'] },
  lm: { label: 'Kurzform margin: 0 zuletzt', decls: ['margin-inline-start: 60px;', 'margin: 0;'] },
  ml: { label: 'Kurzform margin: 0 zuerst', decls: ['margin: 0;', 'margin-inline-start: 60px;'] },
};

function cascadeWhy(o: Order, dir: Dir): ReactNode {
  if (o === 'lm') return 'margin: 0 setzt alle vier Seiten, auch den Zeilenanfang.';
  if (o === 'ml') return 'Die logische Zeile kommt nach der Kurzform und bleibt stehen.';
  return dir === 'ltr' ? 'Beide Zeilen meinen links. Die spätere gewinnt.' : 'Die Zeilen meinen verschiedene Seiten. Beide wirken.';
}

export function LogicalCascadeDemo() {
  const [order, setOrder] = useState<Order>('lp');
  const [dir, setDir] = useState<Dir>('ltr');
  const [m, setM] = useState<{ l: string; r: string } | null>(null);
  const decls = ORDERS[order].decls;
  const css = `.box {\n  ${decls.join('\n  ')}\n}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector('.box');
    const st = box && doc.defaultView?.getComputedStyle(box);
    if (st) setM({ l: st.marginLeft, r: st.marginRight });
  }, []);

  return (
    <MiniPlayground
      title="Welcher Abstand gewinnt?"
      task="Sag vorher, wie viel Abstand links und rechts bleibt. Wechsle dann zu rtl."
      onReset={() => {
        setOrder('lp');
        setDir('ltr');
      }}
      controls={
        <>
          <Select label="Reihenfolge" value={order} options={(Object.keys(ORDERS) as Order[]).map((k) => ({ value: k, label: ORDERS[k].label }))} onChange={setOrder} />
          <Segmented label="dir" value={dir} options={DIRS} onChange={setDir} />
        </>
      }
      result={
        m ? (
          <>
            <strong>
              Links {m.l}, rechts {m.r}.
            </strong>{' '}
            {cascadeWhy(order, dir)}
          </>
        ) : (
          'Wird gemessen …'
        )
      }
    >
      <pre className="lgp-code">
        <code>{css}</code>
      </pre>
      <LivePreview
        title="Vorschau: Box mit Abstand links oder rechts"
        html={`<div class="wrap" dir="${dir}"><div class="box">Box</div></div>`}
        css={`body { padding: 12px 8px; }
.wrap { display: flow-root; background: #f6d9e5; outline: 1px dashed #8a7894; }
.box { padding: 10px; background: #e3f0ff; box-shadow: inset 0 0 0 2px #1f5f99; }
${css}`}
        minHeight={68}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}
