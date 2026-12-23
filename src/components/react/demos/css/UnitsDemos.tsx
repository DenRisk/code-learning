'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/units.css';

// Drei kleine Demos zur Lektion „CSS-Einheiten“. Alle Längen misst der Browser in der Vorschau.

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
const WAIT = 'Wird gemessen, sobald die Vorschau geladen ist.';

// Nur zur Darstellung, steht nicht im gezeigten Code. Beschriftungen haben feste px-Größen,
// damit sie lesbar bleiben, egal welche Schriftgröße gerade gilt.
const BAR_CSS = `.lbl{display:block;margin:0 0 2px;font:12px/1.4 ui-monospace,monospace;color:#5b4a63}
.bar{height:14px;margin-bottom:9px;border-radius:4px;background:#d6186f}
.bar:last-child{margin-bottom:0}`;

const fontSize = (el: Element) => parseFloat(el.ownerDocument.defaultView?.getComputedStyle(el).fontSize ?? '0');
const width = (el: Element) => el.getBoundingClientRect().width;

/* ---------- 1. em und rem: welche Schrift zählt? ---------- */

export function UnitsEmRemDemo() {
  const [root, setRoot] = useState(16);
  const [card, setCard] = useState(20);
  const [m, setM] = useState<{ root: number; card: number; own: number; rem: number; em: number; emOwn: number } | null>(null);

  // :root statt html: Der Grundstil der Vorschau setzt seine Schriftgröße ebenfalls an :root und würde sonst gewinnen
  const css = `:root {
  font-size: ${root}px;
}

.card {
  font-size: ${card}px;
}

.a { width: 10rem; }
.b { width: 10em; }
.c {
  font-size: 1.2em;
  width: 10em;
}`;
  const html = `<div class="card">
  <span class="lbl">.a { width: 10rem }</span>
  <div class="bar a"></div>
  <span class="lbl">.b { width: 10em }</span>
  <div class="bar b"></div>
  <span class="lbl">.c { font-size: 1.2em; width: 10em }</span>
  <div class="bar c"></div>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const [box, a, b, c] = ['.card', '.a', '.b', '.c'].map((s) => doc.querySelector(s));
    if (!box || !a || !b || !c) return;
    setM({ root: fontSize(doc.documentElement), card: fontSize(box), own: fontSize(c), rem: width(a), em: width(b), emOwn: width(c) });
  }, []);

  return (
    <MiniPlayground
      title="em oder rem: Welche Schrift zählt?"
      task="Sag vorher, welche Balken länger werden. Dann beweg die Regler."
      onReset={() => {
        setRoot(16);
        setCard(20);
      }}
      controls={
        <>
          <Slider label="font-size von html (:root)" value={root} min={12} max={20} unit="px" onChange={setRoot} />
          <Slider label="font-size von .card (Eltern)" value={card} min={12} max={20} unit="px" onChange={setCard} />
        </>
      }
      result={
        m ? (
          <>
            <code>10rem</code> folgt nur <code>html</code>: {fmt(m.rem)} px. <code>10em</code> folgt der eigenen Schrift: {fmt(m.em)} px
            bei <code>.b</code>, {fmt(m.emOwn)} px bei <code>.c</code>.
          </>
        ) : (
          WAIT
        )
      }
      details={[
        {
          label: 'Rechnung',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: '.a: 10 × Schrift von html', value: `10 × ${fmt(m.root)} = ${fmt(m.rem)} px` },
                  { label: '.b: 10 × geerbte Schrift', value: `10 × ${fmt(m.card)} = ${fmt(m.em)} px` },
                  { label: '.c: 10 × eigene Schrift', value: `10 × ${fmt(m.own)} = ${fmt(m.emOwn)} px` },
                ]}
              />
              <p>
                Bei <code>.c</code> rechnet <code>font-size: 1.2em</code> zuerst mit den Eltern: 1,2 × {fmt(m.card)} = {fmt(m.own)} px.
                Danach nimmt <code>width</code> diese fertige Schrift.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: drei Balken mit rem und em" html={html} css={`${BAR_CSS}\n${css}`} minHeight={140} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 2. Compounding ---------- */

type NestUnit = 'em' | '%' | 'rem';
const NEST_UNITS = [
  { value: 'em' as const, label: 'em' },
  { value: '%' as const, label: '%' },
  { value: 'rem' as const, label: 'rem' },
];
const NEST_CSS = `ul{margin:0;padding-left:18px;line-height:1.3}
body>ul{padding-left:14px}`;
const NEST_HTML = `<ul>
  <li>Ebene 1
    <ul>
      <li>Ebene 2
        <ul>
          <li>Ebene 3</li>
        </ul>
      </li>
    </ul>
  </li>
</ul>`;

export function UnitsCompoundingDemo() {
  const [unit, setUnit] = useState<NestUnit>('em');
  const [factor, setFactor] = useState(1.2);
  const [m, setM] = useState<{ root: number; levels: number[] } | null>(null);
  const value = unit === '%' ? `${Math.round(factor * 100)}%` : `${factor}${unit}`;
  const css = `li {
  font-size: ${value};
}`;

  const onRender = useCallback((doc: Document) => {
    setM({ root: fontSize(doc.documentElement), levels: Array.from(doc.querySelectorAll('li'), fontSize) });
  }, []);

  let result: ReactNode = WAIT;
  if (m)
    result =
      unit === 'rem' ? (
        <>
          Jede Ebene rechnet mit <code>html</code> ({fmt(m.root)} px). Alle drei sind {fmt(m.levels[0])} px groß.
        </>
      ) : (
        <>
          Jede Ebene rechnet mit der Schrift ihrer Eltern: {[m.root, ...m.levels].map(fmt).join(' → ')} px.
        </>
      );

  return (
    <MiniPlayground
      title="Verschachtelte Liste: em schaukelt sich auf"
      task="Achte auf Ebene 3. Wechsle dann zu rem."
      onReset={() => {
        setUnit('em');
        setFactor(1.2);
      }}
      controls={
        <>
          <Segmented label="Einheit von font-size an li" value={unit} options={NEST_UNITS} onChange={setUnit} />
          <Slider
            label="font-size"
            value={unit === '%' ? Math.round(factor * 100) : factor}
            min={unit === '%' ? 70 : 0.7}
            max={unit === '%' ? 140 : 1.4}
            step={unit === '%' ? 10 : 0.1}
            unit={unit}
            onChange={(v) => setFactor(unit === '%' ? v / 100 : v)}
          />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={NEST_HTML} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Liste mit drei Ebenen" html={NEST_HTML} css={`${NEST_CSS}\n${css}`} minHeight={172} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 3. % und vw ---------- */

export function UnitsPercentVwDemo() {
  const [frame, setFrame] = useState(100);
  const [pad, setPad] = useState(20);
  const [m, setM] = useState<{ box: number; vp: number; px: number; pct: number; vw: number } | null>(null);
  const css = `.box {
  padding: 8px ${pad}px;
}

.a { width: 100px; }
.b { width: 50%; }
.c { width: 50vw; }`;
  const html = `<div class="box">
  <span class="lbl">.a: 100px</span>
  <div class="bar a"></div>
  <span class="lbl">.b: 50%</span>
  <div class="bar b"></div>
  <span class="lbl">.c: 50vw</span>
  <div class="bar c"></div>
</div>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const [box, a, b, c] = ['.box', '.a', '.b', '.c'].map((s) => doc.querySelector(s));
    if (!win || !box || !a || !b || !c) return;
    const cs = win.getComputedStyle(box);
    setM({
      box: box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
      vp: win.innerWidth,
      px: width(a),
      pct: width(b),
      vw: width(c),
    });
  }, []);

  return (
    <MiniPlayground
      title="50 % und 50vw sind nicht dasselbe"
      task="Mach die Vorschau schmaler und ändere dann das Padding von .box."
      onReset={() => {
        setFrame(100);
        setPad(20);
      }}
      controls={
        <>
          <Slider label="Breite der Vorschau" value={frame} min={60} max={100} step={5} unit="%" onChange={setFrame} />
          <Slider label="padding links und rechts" value={pad} min={0} max={40} step={5} unit="px" onChange={setPad} />
        </>
      }
      result={
        m ? (
          <>
            <code>50%</code> ist der halbe Platz in <code>.box</code>: {fmt(m.pct)} px. <code>50vw</code> ist die halbe Vorschau:{' '}
            {fmt(m.vw)} px.
          </>
        ) : (
          WAIT
        )
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Platz in .box', value: `${fmt(m.box)} px` },
                  { label: 'Viewport (die Vorschau)', value: `${fmt(m.vp)} px` },
                  { label: '100px', value: `${fmt(m.px)} px` },
                ]}
              />
              <p>
                Die Vorschau ist ein iframe. Für <code>vw</code> ist das iframe der Viewport, nicht dein Browserfenster.
              </p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <div className="un-frame" style={{ width: `${frame}%` }}>
        <LivePreview
          title="Vorschau: drei Balken mit px, Prozent und vw"
          html={html}
          // Der Kommentar sorgt dafür, dass die Vorschau nach jeder Breitenänderung neu misst.
          css={`body{padding:12px}.box{border:2px dashed #7a5aa6;border-radius:8px}\n${BAR_CSS}\n/* Breite: ${frame}% */\n${css}`}
          minHeight={160}
          onRender={onRender}
        />
      </div>
    </MiniPlayground>
  );
}
