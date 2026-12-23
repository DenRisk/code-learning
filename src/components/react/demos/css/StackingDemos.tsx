'use client';

import { useCallback, useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „z-index und Stacking Contexts“.
// Was oben liegt, misst der Browser mit elementsFromPoint() in der Mitte der Überlappung.

/** Welches der beiden Elemente liegt in der Mitte ihrer Überlappung oben? */
function topOf(doc: Document, a: string, b: string): 'a' | 'b' | null {
  const elA = doc.querySelector(a);
  const elB = doc.querySelector(b);
  if (!elA || !elB) return null;
  const ra = elA.getBoundingClientRect();
  const rb = elB.getBoundingClientRect();
  const x = (Math.max(ra.left, rb.left) + Math.min(ra.right, rb.right)) / 2;
  const y = (Math.max(ra.top, rb.top) + Math.min(ra.bottom, rb.bottom)) / 2;
  for (const hit of doc.elementsFromPoint(x, y)) {
    if (elA.contains(hit)) return 'a';
    if (elB.contains(hit)) return 'b';
  }
  return null;
}

/* ---------- 1. Wirkt z-index überhaupt? ---------- */

type BoxPos = 'static' | 'relative';
type ParentDisplay = 'block' | 'flex';

const BOX_BASE = `
* { box-sizing: border-box; }
.a, .b {
  width: 62%;
  height: 56px;
  padding: 6px 8px;
  border-radius: 6px;
  font: 600 14px/1.3 system-ui, sans-serif;
}
.a { color: #5c3700; background: #fde7c8; border: 2px solid #b26a00; }
.b { margin: -28px 0 0 38%; text-align: right; color: #134a1a; background: #c8efdc; border: 2px solid #2e7d32; }`;

export function ZIndexWorksDemo() {
  const [pos, setPos] = useState<BoxPos>('static');
  const [display, setDisplay] = useState<ParentDisplay>('block');
  const [top, setTop] = useState<'a' | 'b' | null>(null);
  const css = `.eltern {
  display: ${display};${display === 'flex' ? '\n  flex-direction: column;' : ''}
}

.a {
  position: ${pos};
  z-index: 1;
}

.b {
  position: relative;
}`;
  const html = `<div class="eltern">
  <div class="a">.a z-index: 1</div>
  <div class="b">.b ohne z-index</div>
</div>`;
  const onRender = useCallback((doc: Document) => setTop(topOf(doc, '.a', '.b')), []);

  return (
    <MiniPlayground
      title="Wirkt z-index überhaupt?"
      task={
        <>
          <code>.a</code> hat <code>z-index: 1</code> und liegt trotzdem unten. Finde zwei Wege, sie nach oben zu holen.
        </>
      }
      onReset={() => {
        setPos('static');
        setDisplay('block');
      }}
      controls={
        <>
          <Segmented
            label=".a { position }"
            value={pos}
            options={[
              { value: 'static', label: 'static' },
              { value: 'relative', label: 'relative' },
            ]}
            onChange={setPos}
          />
          <Segmented
            label="Elternelement { display }"
            value={display}
            options={[
              { value: 'block', label: 'block' },
              { value: 'flex', label: 'flex' },
            ]}
            onChange={setDisplay}
          />
        </>
      }
      result={
        <>
          <strong>Oben liegt {top ? `.${top}` : '…'}.</strong>{' '}
          {pos === 'relative'
            ? '.a ist positioniert, also wirkt ihr z-index.'
            : display === 'flex'
              ? '.a ist ein Flex-Item. Dann wirkt z-index auch ohne position.'
              : '.a ist static und liegt in einem normalen Block. Der Browser ignoriert ihren z-index.'}
        </>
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
      <LivePreview title="Vorschau: zwei Boxen, die sich überlappen" html={html} css={`${css}\n${BOX_BASE}`} minHeight={116} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- Gemeinsame Bühne für die Demos 2 bis 4: Header mit Dropdown, darunter eine Card ---------- */

const STAGE_BASE = `
* { box-sizing: border-box; }
.app { position: relative; font: 600 14px/1.3 system-ui, sans-serif; }
.header { height: 40px; padding: 0 12px; line-height: 40px; color: #fff; background: #2f6fb0; }
.dropdown { top: 32px; left: 12px; width: 56%; height: 78px; padding: 6px 8px; line-height: 1.3; color: #5c3700; background: #fde7c8; border: 2px solid #b26a00; border-radius: 6px; }
.main { padding: 14px 10px 10px; background: #ece4f0; }
.card { width: 62%; height: 70px; margin-left: 38%; padding: 6px 8px; text-align: right; color: #134a1a; background: #c8efdc; border: 2px solid #2e7d32; border-radius: 6px; }`;

const stageHtml = (dropZ: string, cardZ: string) => `<div class="app">
  <header class="header">header
    <div class="dropdown">Dropdown<br>${dropZ}</div>
  </header>
  <main class="main">
    <div class="card">Card<br>${cardZ}</div>
  </main>
</div>`;

const topName = (t: 'a' | 'b' | null) => (t === 'a' ? 'das Dropdown' : t === 'b' ? 'die Card' : '…');

/* ---------- 2. Wer sperrt das Dropdown ein? ---------- */

const TRAPS = [
  { value: 'nichts', label: 'nichts', css: [], sc: false, text: 'Der Header bildet keinen Stacking Context. Die 9999 tritt direkt gegen die 1 der Card an.' },
  {
    value: 'relative',
    label: 'position: relative',
    css: ['position: relative;'],
    sc: false,
    text: 'Ohne z-index bildet position: relative keinen Stacking Context. Die 9999 zählt.',
  },
  {
    value: 'relative0',
    label: 'position: relative + z-index: 0',
    css: ['position: relative;', 'z-index: 0;'],
    sc: true,
    text: 'Schon z-index: 0 bildet einen Stacking Context. Die 9999 gilt nur noch im Header.',
  },
  {
    value: 'sticky',
    label: 'position: sticky',
    css: ['position: sticky;', 'top: 0;'],
    sc: true,
    text: 'sticky bildet immer einen Stacking Context, auch ohne z-index.',
  },
  { value: 'opacity', label: 'opacity: 0.95', css: ['opacity: 0.95;'], sc: true, text: 'Ein kaum sichtbarer Effekt reicht: opacity unter 1 sperrt das Dropdown ein.' },
  {
    value: 'transform',
    label: 'transform: translateX(0)',
    css: ['transform: translateX(0);'],
    sc: true,
    text: 'Es bewegt sich nichts. Der Wert ist aber nicht none, und das genügt.',
  },
  {
    value: 'will-change',
    label: 'will-change: transform',
    css: ['will-change: transform;'],
    sc: true,
    text: 'Schon die Ankündigung einer Änderung bildet einen Stacking Context.',
  },
  { value: 'isolation', label: 'isolation: isolate', css: ['isolation: isolate;'], sc: true, text: 'isolation ist genau dafür da: Es sperrt alle z-index-Werte im Header ein.' },
  {
    value: 'contain',
    label: 'contain: paint',
    css: ['contain: paint;'],
    sc: true,
    text: 'contain: paint sperrt das Dropdown ein und schneidet es außerdem an der Kante des Headers ab.',
  },
] as const;
type TrapId = (typeof TRAPS)[number]['value'];

export function StackingTrapDemo() {
  const [id, setId] = useState<TrapId>('nichts');
  const [top, setTop] = useState<'a' | 'b' | null>(null);
  const trap = TRAPS.find((t) => t.value === id) ?? TRAPS[0];
  const css = `.header {
${trap.css.length ? trap.css.map((l) => `  ${l}`).join('\n') : '  /* nichts Besonderes */'}
}

.dropdown {
  position: absolute;
  z-index: 9999;
}

.card {
  position: relative;
  z-index: 1;
}`;
  const onRender = useCallback((doc: Document) => setTop(topOf(doc, '.dropdown', '.card')), []);

  return (
    <MiniPlayground
      title="Wer sperrt das Dropdown ein?"
      task="Gib dem Header nacheinander diese Eigenschaften. Sag vorher, ob das Dropdown oben bleibt."
      onReset={() => setId('nichts')}
      controls={<Select label="Der Header bekommt" value={id} options={TRAPS} onChange={setId} />}
      result={
        <>
          <strong>Oben liegt {topName(top)}.</strong> {trap.text}
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Header mit Dropdown, darunter eine Card"
        html={stageHtml('z-index: 9999', 'z-index: 1')}
        css={`${css}\n${STAGE_BASE}`}
        minHeight={160}
        onRender={onRender}
      />
      <Facts items={[{ label: 'Header bildet einen Stacking Context', value: trap.sc ? 'ja' : 'nein' }]} />
    </MiniPlayground>
  );
}

/* ---------- 3. 9999 gegen 1 ---------- */

type HeaderZ = 'auto' | '1' | '2';
type DropZ = '1' | '10' | '9999';

const LEVEL_RESULT: Record<HeaderZ, string> = {
  auto: 'Der Browser vergleicht Header (0) mit Card (1). Die Zahl am Dropdown spielt dabei keine Rolle.',
  '1': 'Gleichstand: Header und Card haben beide 1. Dann gewinnt, was später im HTML steht, also die Card.',
  '2': 'Der Header (2) schlägt die Card (1) und nimmt das Dropdown mit nach oben. Dafür reicht am Dropdown schon eine 1.',
};

export function StackingLevelDemo() {
  const [header, setHeader] = useState<HeaderZ>('auto');
  const [drop, setDrop] = useState<DropZ>('9999');
  const [top, setTop] = useState<'a' | 'b' | null>(null);
  const css = `.header {
  position: sticky;
  top: 0;
  z-index: ${header};
}

.dropdown {
  position: absolute;
  z-index: ${drop};
}

.card {
  position: relative;
  z-index: 1;
}`;
  const onRender = useCallback((doc: Document) => setTop(topOf(doc, '.dropdown', '.card')), []);

  return (
    <MiniPlayground
      title="9999 gegen 1"
      task="Hol das Dropdown nach oben. An welchem der beiden Werte liegt es?"
      onReset={() => {
        setHeader('auto');
        setDrop('9999');
      }}
      controls={
        <>
          <Segmented
            label="z-index am Dropdown"
            value={drop}
            options={[
              { value: '1', label: '1' },
              { value: '10', label: '10' },
              { value: '9999', label: '9999' },
            ]}
            onChange={setDrop}
          />
          <Segmented
            label="z-index am Header (sticky)"
            value={header}
            options={[
              { value: 'auto', label: 'auto' },
              { value: '1', label: '1' },
              { value: '2', label: '2' },
            ]}
            onChange={setHeader}
          />
        </>
      }
      result={
        <>
          <strong>Oben liegt {topName(top)}.</strong> {LEVEL_RESULT[header]}
        </>
      }
      details={[
        {
          label: 'Wer wird verglichen?',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Auf der Seite: Header', value: header === 'auto' ? 'auto, also 0' : header },
                  { label: 'Auf der Seite: Card', value: '1' },
                  { label: 'Nur im Header: Dropdown', value: drop },
                ]}
              />
              <p>Das Dropdown steht nicht auf derselben Liste wie die Card. Für die Seite zählt nur sein Header.</p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: Sticky-Header mit Dropdown, darunter eine Card"
        html={stageHtml(`z-index: ${drop}`, 'z-index: 1')}
        css={`${css}\n${STAGE_BASE}`}
        minHeight={160}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Top Layer ---------- */

type MenuKind = 'div' | 'popover';
type CardZ = '1' | '9999';

export function StackingTopLayerDemo() {
  const [kind, setKind] = useState<MenuKind>('div');
  const [cardZ, setCardZ] = useState<CardZ>('1');
  const [top, setTop] = useState<'a' | 'b' | null>(null);
  const isPopover = kind === 'popover';
  const css = `.header {
  transform: translateX(0); /* Stacking Context */
}

${
  isPopover
    ? `.dropdown:popover-open {
  /* Top Layer: kein z-index nötig */
  position: fixed;
  inset: 48px auto auto 28px;
  width: calc(0.56 * (100vw - 32px));
  margin: 0;
}`
    : `.dropdown {
  position: absolute;
  z-index: 9999;
}`
}

.card {
  position: relative;
  z-index: ${cardZ};
}`;
  const html = isPopover
    ? stageHtml('im Top Layer', `z-index: ${cardZ}`).replace('<div class="dropdown">', '<div class="dropdown" popover="manual">')
    : stageHtml('z-index: 9999', `z-index: ${cardZ}`);

  const onRender = useCallback((doc: Document) => {
    // Im iframe läuft kein Skript. Das Popover öffnet deshalb die Lern-Seite.
    const pop = doc.querySelector<HTMLElement>('.dropdown[popover]');
    try {
      if (pop && !pop.matches(':popover-open')) pop.showPopover();
    } catch {
      // Popover API fehlt: Die Messung zeigt dann, was wirklich oben liegt.
    }
    setTop(topOf(doc, '.dropdown', '.card'));
  }, []);

  return (
    <MiniPlayground
      title="Raus aus dem Header: der Top Layer"
      task="Der Header sperrt das Dropdown ein. Mach es zum Popover und erhöhe dann die Card."
      onReset={() => {
        setKind('div');
        setCardZ('1');
      }}
      controls={
        <>
          <Segmented
            label="Das Dropdown ist ein"
            value={kind}
            options={[
              { value: 'div', label: 'normales div' },
              { value: 'popover', label: 'Popover' },
            ]}
            onChange={setKind}
          />
          <Segmented
            label="z-index der Card"
            value={cardZ}
            options={[
              { value: '1', label: '1' },
              { value: '9999', label: '9999' },
            ]}
            onChange={setCardZ}
          />
        </>
      }
      result={
        <>
          <strong>Oben liegt {topName(top)}.</strong>{' '}
          {isPopover
            ? 'Der Top Layer liegt über der ganzen Seite. Da hilft auch 9999 nicht.'
            : 'Das Dropdown ist im Header gefangen, auch mit z-index: 9999.'}
        </>
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <p>
                Im HTML steht {isPopover ? <code>{'<div popover="manual">'}</code> : <code>{'<div>'}</code>}
                {isPopover ? '. Geöffnet wird es mit showPopover().' : ' ohne weitere Attribute.'}
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Dropdown als div oder als Popover" html={html} css={`${STAGE_BASE}\n${css}`} minHeight={160} onRender={onRender} />
    </MiniPlayground>
  );
}
