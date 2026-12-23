'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { fmt, useReducedMotion } from './motionDemo';
import '../../../../styles/demos/transforms.css';

// Vier kleine Demos zur Lektion „Transformationen und 3D“. Alle Werte misst der Browser in der Vorschau.

/** Hintergrund mit Raster (20 px), damit man Verschiebungen abzählen kann */
const GRID =
  'background-color:#faf7fb;background-image:linear-gradient(#e6dcea 1px,transparent 1px),linear-gradient(90deg,#e6dcea 1px,transparent 1px);background-size:20px 20px';

const center = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/* ---------- 1. Reihenfolge und Drehpunkt ---------- */

type Order = 'tr' | 'rt';
type Origin = '50% 50%' | '0 0';

const MOVE = 60;

export function TransformOrderDemo() {
  const [order, setOrder] = useState<Order>('tr');
  const [origin, setOrigin] = useState<Origin>('50% 50%');
  const [angle, setAngle] = useState(45);
  const [m, setM] = useState<{ x: number; y: number; matrix: string; origin: string } | null>(null);

  const move = `translate(${MOVE}px, 0)`;
  const turn = `rotate(${angle}deg)`;
  const css = `.box {
  transform: ${order === 'tr' ? `${move} ${turn}` : `${turn} ${move}`};
  transform-origin: ${origin};
}`;
  const [ox, oy] = origin === '0 0' ? ['0', '0'] : ['50%', '50%'];
  const visual = `body{height:150px;box-sizing:border-box;padding:0;${GRID}}
.ghost,.box{position:absolute;left:40px;top:22px;width:60px;height:40px;box-sizing:border-box}
.ghost{border:3px dashed #7b6a85}
.box{border:3px solid #c21366;background:#fbe3eecc}
.dot{position:absolute;left:${ox};top:${oy};width:0;height:0}
.dot::after{content:"";position:absolute;left:-5px;top:-5px;width:10px;height:10px;border-radius:50%;background:#1d5fb8}
${origin === '0 0' ? '.dot{margin:-3px}' : ''}`;

  const onRender = useCallback((doc: Document) => {
    const box = doc.querySelector('.box');
    const [from, to] = [...doc.querySelectorAll('.dot')];
    const cs = box && doc.defaultView?.getComputedStyle(box);
    if (!cs || !from || !to) return;
    const a = center(from);
    const b = center(to);
    setM({ x: b.x - a.x, y: b.y - a.y, matrix: cs.transform, origin: cs.transformOrigin });
  }, []);

  return (
    <MiniPlayground
      title="Die Reihenfolge zählt"
      task="Tausch die Reihenfolge. Der blaue Punkt ist der Drehpunkt."
      onReset={() => {
        setOrder('tr');
        setOrigin('50% 50%');
        setAngle(45);
      }}
      controls={
        <>
          <Segmented
            label="transform"
            value={order}
            options={[
              { value: 'tr', label: 'translate rotate' },
              { value: 'rt', label: 'rotate translate' },
            ]}
            onChange={setOrder}
          />
          <Segmented
            label="transform-origin"
            value={origin}
            options={[
              { value: '50% 50%', label: '50% 50%' },
              { value: '0 0', label: '0 0' },
            ]}
            onChange={setOrigin}
          />
          <Slider label="Winkel" value={angle} min={0} max={90} step={15} unit="°" onChange={setAngle} />
        </>
      }
      result={
        <>
          {angle === 0
            ? 'Ohne Drehung ist die Reihenfolge egal.'
            : order === 'tr'
              ? 'Die Box rutscht gerade nach rechts und ist dort gedreht.'
              : 'Die Drehung kippt die Achse. Die Box rutscht schräg.'}{' '}
          Der Drehpunkt liegt {m ? `${fmt(m.x)}px weiter rechts und ${fmt(m.y)}px tiefer` : '…'}.
        </>
      }
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'Matrix',
          content: (
            <>
              <Facts
                items={[
                  { label: 'transform (berechnet)', value: m?.matrix ?? '…' },
                  { label: 'transform-origin (berechnet)', value: m?.origin ?? '…' },
                ]}
              />
              <p>
                Aus deiner Liste macht <code>getComputedStyle</code> eine einzige Matrix. Der Drehpunkt steckt nicht darin.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview
        title="Vorschau: Box vor und nach der Transformation"
        html={'<div class="ghost"><i class="dot" style="visibility:hidden"></i></div><div class="box"><i class="dot"></i></div>'}
        css={`${visual}\n${css}`}
        minHeight={150}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Das Layout merkt nichts ---------- */

type MoveBy = 'transform' | 'margin';

export function TransformLayoutDemo() {
  const [by, setBy] = useState<MoveBy>('transform');
  const [px, setPx] = useState(40);
  const [m, setM] = useState<{ offset: number; seen: number; next: number } | null>(null);
  const css = `.b {
  ${by === 'transform' ? `transform: translateX(${px}px)` : `margin-left: ${px}px`};
}`;
  const visual = `body{display:flex;gap:8px;padding:12px}
div{flex:none;width:52px;height:44px;box-sizing:border-box;border:3px solid #5b4a63;border-radius:8px;background:#fff;font-weight:700;line-height:38px;text-align:center}
.b{border-color:#c21366;background:#fbe3eecc}`;

  const onRender = useCallback((doc: Document) => {
    const b = doc.querySelector<HTMLElement>('.b');
    const c = doc.querySelector<HTMLElement>('.c');
    if (!b || !c) return;
    setM({ offset: b.offsetLeft, seen: b.getBoundingClientRect().left, next: c.offsetLeft });
  }, []);

  let result: ReactNode;
  if (px === 0) result = 'B steht an seinem normalen Platz.';
  else if (by === 'transform')
    result = (
      <>
        Nur das Bild von B wandert. C rückt nicht nach, und <code>offsetLeft</code> bleibt gleich.
      </>
    );
  else result = 'B bekommt wirklich einen neuen Platz. Der Browser rechnet das Layout neu, und C rückt mit.';

  return (
    <MiniPlayground
      title="Was macht der Nachbar?"
      task="Schieb B nach rechts und achte auf C."
      onReset={() => {
        setBy('transform');
        setPx(40);
      }}
      controls={
        <>
          <Segmented
            label="B verschieben mit"
            value={by}
            options={[
              { value: 'transform', label: 'transform' },
              { value: 'margin', label: 'margin-left' },
            ]}
            onChange={setBy}
          />
          <Slider label="Weg" value={px} min={0} max={80} step={5} unit="px" onChange={setPx} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: drei Boxen nebeneinander"
        html={'<div>A</div><div class="b">B</div><div class="c">C</div>'}
        css={`${visual}\n${css}`}
        minHeight={68}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: <code>B.offsetLeft</code>, value: m ? `${fmt(m.offset)}px` : '…' },
          { label: <code>B.getBoundingClientRect().left</code>, value: m ? `${fmt(m.seen)}px` : '…' },
          { label: <code>C.offsetLeft</code>, value: m ? `${fmt(m.next)}px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. preserve-3d und was es flach drückt ---------- */

type Space = 'flat' | 'preserve' | 'overflow' | 'opacity' | 'filter';

const SPACES: Record<Space, { label: string; extra: string }> = {
  flat: { label: 'flat (Standard)', extra: '' },
  preserve: { label: 'preserve-3d', extra: '' },
  overflow: { label: 'preserve-3d + overflow: hidden', extra: 'overflow: hidden' },
  opacity: { label: 'preserve-3d + opacity: 0.9', extra: 'opacity: 0.9' },
  filter: { label: 'preserve-3d + filter: grayscale(0)', extra: 'filter: grayscale(0)' },
};

export function TransformSpaceDemo() {
  const [space, setSpace] = useState<Space>('preserve');
  const [angle, setAngle] = useState(50);
  const [m, setM] = useState<{ lifted: boolean; style: string } | null>(null);
  const { extra } = SPACES[space];
  const css = `.scene {
  perspective: 500px;
}

.card {
  transform-style: ${space === 'flat' ? 'flat' : 'preserve-3d'};${extra ? `\n  ${extra};` : ''}
  transform: rotateY(${angle}deg);
}

.pin {
  transform: translateZ(50px);
}`;
  const visual = `body{padding:14px 0;background:#faf7fb}
.scene{display:grid;place-items:center}
.card{position:relative;width:150px;height:100px;box-sizing:border-box;border:3px solid #c21366;border-radius:10px;background:#fbe3ee}
.place,.pin{position:absolute;left:52px;top:27px;width:40px;height:40px;box-sizing:border-box;border-radius:50%}
.place{border:2px dashed #5b4a63}
.pin{background:#1d5fb8}`;

  const onRender = useCallback((doc: Document) => {
    const card = doc.querySelector('.card');
    const place = doc.querySelector('.place')?.getBoundingClientRect();
    const pin = doc.querySelector('.pin')?.getBoundingClientRect();
    if (!card || !place || !pin) return;
    // Schwebt der Pin, liegt er woanders als sein Platz in der Karte oder erscheint größer
    setM({
      lifted: Math.abs(pin.left - place.left) > 0.5 || Math.abs(pin.width - place.width) > 0.5,
      style: doc.defaultView?.getComputedStyle(card).transformStyle ?? '',
    });
  }, []);

  let result: ReactNode;
  if (space === 'flat') result = 'Die Karte ist flach. Der Pin wird in ihre Ebene gemalt, seine Tiefe geht verloren.';
  else if (space === 'preserve') result = 'Karte und Pin teilen sich einen Raum. Der Pin schwebt 50px vor der Karte.';
  else
    result = (
      <>
        <code>{extra}</code> drückt den Raum flach, obwohl <code>preserve-3d</code> dasteht.
      </>
    );

  return (
    <MiniPlayground
      title="Schwebt der Pin?"
      task="Der gestrichelte Kreis ist der Platz des Pins in der Karte."
      onReset={() => {
        setSpace('preserve');
        setAngle(50);
      }}
      controls={
        <>
          <Select
            label="transform-style der Karte"
            value={space}
            options={(Object.keys(SPACES) as Space[]).map((v) => ({ value: v, label: SPACES[v].label }))}
            onChange={setSpace}
          />
          <Slider label="Karte drehen" value={angle} min={-70} max={70} step={10} unit="°" onChange={setAngle} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: gedrehte Karte mit Pin"
        html={'<div class="scene"><div class="card"><i class="place"></i><i class="pin"></i></div></div>'}
        css={`${visual}\n${css}`}
        minHeight={128}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'transform-style (berechnet)', value: m?.style ?? '…' },
          { label: 'Pin schwebt (gemessen)', value: m ? (m.lifted ? 'ja' : 'nein') : '…', tone: m ? (m.lifted ? 'good' : 'bad') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Karte umdrehen ---------- */

const FLIP_MS = 700;

export function TransformFlipDemo() {
  const [angle, setAngle] = useState(0);
  const [hidden, setHidden] = useState(true);
  const [top, setTop] = useState<string | null>(null);
  const docRef = useRef<Document | null>(null);
  const reduce = useReducedMotion();
  const css = `.scene {
  perspective: 700px;
}

.card {
  transform-style: preserve-3d;
  transform: rotateY(${angle}deg);
}

.face {
  position: absolute;
  inset: 0;
  backface-visibility: ${hidden ? 'hidden' : 'visible'};
}

.back {
  transform: rotateY(180deg);
}`;
  const visual = `body{padding:14px 0;background:#faf7fb}
.scene{width:170px;height:96px;margin:0 auto}
.card{position:relative;height:100%}
.face{box-sizing:border-box;border:3px solid #c21366;border-radius:12px;background:#fbe3ee;font-weight:700;line-height:90px;text-align:center}
.back{border-color:#1d5fb8;background:#dbeafe}`;

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    const scene = doc.querySelector('.scene');
    if (!scene) return;
    const c = center(scene);
    const hit = doc.elementFromPoint(c.x, c.y);
    setTop(hit?.classList.contains('front') ? 'front' : hit?.classList.contains('back') ? 'back' : 'none');
  }, []);

  const flip = () => {
    const to = angle > 90 ? 0 : 180;
    const card = docRef.current?.querySelector('.card');
    if (card && !reduce) {
      card.getAnimations().forEach((a) => a.cancel());
      const anim = card.animate([{ transform: `rotateY(${angle}deg)` }, { transform: `rotateY(${to}deg)` }], { duration: FLIP_MS, easing: 'ease-in-out' });
      // Erst nach der Drehung steht fest, welche Seite oben liegt
      anim.onfinish = () => docRef.current && onRender(docRef.current);
    }
    setAngle(to);
  };

  const wantsBack = angle > 90;
  let result: ReactNode;
  if (angle === 90) result = 'Die Karte steht genau auf der Kante. Du siehst keine Seite.';
  else if (hidden)
    result = `Du siehst die ${wantsBack ? 'Rückseite' : 'Vorderseite'}. Die andere Seite zeigt nach hinten und ist ausgeblendet.`;
  else
    result = wantsBack
      ? 'Beide Seiten sind da. Die Rückseite liegt oben, deshalb fällt der Fehler jetzt nicht auf.'
      : 'Beide Seiten sind da. Die Rückseite liegt oben, und du liest sie in Spiegelschrift.';

  return (
    <MiniPlayground
      title="Karte umdrehen"
      task={
        <>
          Dreh die Karte um. Schalte danach <code>hidden</code> aus und dreh sie zurück.
        </>
      }
      onReset={() => {
        docRef.current?.querySelector('.card')?.getAnimations().forEach((a) => a.cancel());
        setAngle(0);
        setHidden(true);
      }}
      controls={
        <>
          <Toggle label="backface-visibility: hidden" checked={hidden} onChange={setHidden} />
          <Slider label="Karte drehen" value={angle} min={0} max={180} step={10} unit="°" onChange={setAngle} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview
        title="Vorschau: Karte mit Vorderseite und Rückseite"
        html={'<div class="scene"><div class="card"><div class="face front">Vorne</div><div class="face back">Hinten</div></div></div>'}
        css={`${visual}\n${css}`}
        minHeight={124}
        onRender={onRender}
      />
      <button type="button" className="btn btn-primary tf-go" onClick={flip}>
        Karte umdrehen
      </button>
      <Facts
        items={[
          {
            label: 'Oben liegt (gemessen)',
            value: top === null ? '…' : top === 'front' ? 'Vorderseite' : top === 'back' ? 'Rückseite' : 'keine Seite',
          },
        ]}
      />
    </MiniPlayground>
  );
}
