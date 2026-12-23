'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/schrift.css';

// Vier kleine Demos zur Lektion „Schrift“. Alle Werte misst die Seite live in der Vorschau.
// Welche Schrift gezeichnet wurde, verrät keine API. Die Demos vergleichen deshalb Textbreiten.

const FONT_URL = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/demos/schrift`;
const NORMAL_FILE = `url("${FONT_URL}/montserrat-latin-wght-normal.woff2") format("woff2")`;
const ITALIC_FILE = `url("${FONT_URL}/montserrat-latin-wght-italic.woff2") format("woff2")`;

/** Feste @font-face-Regeln (keine Eingabe). Dateien aus @fontsource-variable, Lizenz OFL 1.1. */
const FONT_FACES = `@font-face{font-family:"Montserrat Demo";src:${NORMAL_FILE};font-weight:100 900;font-style:normal}
@font-face{font-family:"Montserrat Demo";src:${ITALIC_FILE};font-weight:100 900;font-style:italic}
@font-face{font-family:"Nur 400";src:${NORMAL_FILE};font-weight:400;font-style:normal}
@font-face{font-family:"Zwei Schnitte";src:${NORMAL_FILE};font-weight:300}
@font-face{font-family:"Zwei Schnitte";src:${NORMAL_FILE};font-weight:600}`;

const r1 = (n: number) => Math.round(n * 10) / 10;
const fmt = (n: number, d = 1) => n.toLocaleString('de-DE', { maximumFractionDigits: d });

/**
 * onRender für Vorschauen mit Webfonts: setzt die @font-face-Regeln einmal pro Dokument ein und misst nach dem
 * Laden noch einmal. Im css-Prop der Vorschau würden die Schriften bei jeder Änderung neu laden.
 */
function useFontRender(fonts: readonly string[], measure: (doc: Document) => void) {
  const measureRef = useRef(measure);
  measureRef.current = measure;
  return useCallback(
    (doc: Document) => {
      if (!doc.getElementById('sft-fonts')) {
        const st = doc.createElement('style');
        st.id = 'sft-fonts';
        st.textContent = FONT_FACES;
        doc.head.insertBefore(st, doc.getElementById('pg-css'));
        Promise.all(fonts.map((f) => doc.fonts.load(f).catch(() => []))).then(() => measureRef.current(doc));
      }
      measureRef.current(doc);
    },
    [fonts],
  );
}

/** Breite eines Textes in einer bestimmten Schrift, gemessen in der Vorschau */
function widthIn(doc: Document, font: string, text: string) {
  const el = doc.createElement('span');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap';
  el.style.font = font;
  el.textContent = text;
  doc.body.appendChild(el);
  const w = el.getBoundingClientRect().width;
  el.remove();
  return w;
}

/* ---------- 1. Fehlendes Gewicht ---------- */

const WEIGHT_WORD = 'Hamburg';
const WEIGHT_FONTS = ['300 16px "Zwei Schnitte"', '600 16px "Zwei Schnitte"', '16px "Montserrat Demo"'] as const;

function weightReason(w: number, face: number): ReactNode {
  if (w === face) return `Den Schnitt ${w} gibt es. Der Browser nimmt ihn.`;
  if (w < 300) return 'Unter 400 sucht der Browser erst dünner. Dort gibt es nichts, also nimmt er die 300.';
  if (w < 400) return 'Unter 400 sucht der Browser erst dünner. Er findet die 300.';
  if (w <= 500)
    return `Von 400 bis 500 sucht der Browser aufwärts nur bis 500. Dort gibt es nichts, also nimmt er die 300${w === 500 ? ', obwohl 600 näher liegt' : ''}.`;
  if (w < 600) return 'Über 500 sucht der Browser erst dicker. Er findet die 600.';
  return 'Über 500 sucht der Browser erst dicker. Dort gibt es nichts, also nimmt er die 600.';
}

function WeightScale({ wish, face }: { wish: number; face: number | null }) {
  const x = (w: number) => 24 + ((w - 100) / 800) * 272;
  const wx = x(wish);
  const label = Math.min(Math.max(wx, 52), 268);
  return (
    <svg className="sft-scale" viewBox="0 0 320 84" role="img" aria-label={`Gewünscht ist ${wish}. Vorhanden sind 300 und 600. Genommen wird ${face ?? 'noch unbekannt'}.`}>
      <line className="sft-axis" x1={x(100)} x2={x(900)} y1="46" y2="46" />
      {face !== null && face !== wish && <line className="sft-way" x1={wx} x2={x(face)} y1="46" y2="46" />}
      <text x={label} y="16" textAnchor="middle">
        gewünscht {wish}
      </text>
      <path className="sft-wish" d={`M${wx - 7} 22h14l-7 11z`} />
      {[300, 600].map((f) => (
        <g key={f} className={f === face ? 'sft-face sft-face--on' : 'sft-face'}>
          <circle cx={x(f)} cy="46" r="8" />
          <text x={x(f)} y="74" textAnchor="middle">
            {f}
            {f === face ? ' genommen' : ''}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function FontWeightDemo() {
  const [weight, setWeight] = useState(500);
  const [face, setFace] = useState<number | null>(null);
  const css = `.wort {
  margin: 0;
  font-family: "Zwei Schnitte";
  font-weight: ${weight};
  font-size: 40px;
  line-height: 1.2;
}`;
  const onRender = useFontRender(WEIGHT_FONTS, (doc) => {
    const w = widthIn(doc, `${weight} 40px "Zwei Schnitte"`, WEIGHT_WORD);
    setFace([300, 600].find((f) => Math.abs(widthIn(doc, `${f} 40px "Montserrat Demo"`, WEIGHT_WORD) - w) < 0.05) ?? null);
  });
  return (
    <MiniPlayground
      title="Welchen Schnitt nimmt der Browser?"
      task="Die Familie hat nur 300 und 600. Stell erst 500 ein, dann 550."
      onReset={() => setWeight(500)}
      controls={<Slider label="font-weight" value={weight} min={100} max={900} step={50} onChange={setWeight} />}
      result={face === null ? 'Die Schrift lädt noch.' : weightReason(weight, face)}
      details={[
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
        {
          label: 'So wird gemessen',
          content: (
            <p>
              Montserrat wird mit jedem Gewicht breiter. Die Demo vergleicht deshalb die Breite des Wortes mit der Breite in 300 und in 600.
              Beide Schnitte sind mit eigenen <code>@font-face</code>-Regeln eingebunden.
            </p>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: ein Wort im gewählten Gewicht" html={`<p class="wort">${WEIGHT_WORD}</p>`} css={css} minHeight={80} onRender={onRender} />
      <WeightScale wish={weight} face={face} />
    </MiniPlayground>
  );
}

/* ---------- 2. Künstliches Fett und Kursiv ---------- */

type Cut = 'fett' | 'kursiv';
const SYNTH_WORD = 'Hafen & Boot';
const SYNTH_FONTS = ['700 16px "Montserrat Demo"', 'italic 16px "Montserrat Demo"', '16px "Montserrat Demo"', '16px "Nur 400"'] as const;

export function FontSynthesisDemo() {
  const [cut, setCut] = useState<Cut>('fett');
  const [none, setNone] = useState(false);
  const [m, setM] = useState<{ normal: number; real: number; fake: number } | null>(null);
  const decl = cut === 'fett' ? 'font-weight: 700;' : 'font-style: italic;';
  const css = `p {
  margin: 0;
  ${decl}
  font-size: 34px;
  line-height: 1.25;
}
.echt {
  font-family: "Montserrat Demo";
}
.nur400 {
  font-family: "Nur 400";${none ? '\n  font-synthesis: none;' : ''}
}`;
  const html = `<small>alle Schnitte geladen</small>
<p class="echt">${SYNTH_WORD}</p>
<small>nur der normale Schnitt geladen</small>
<p class="nur400">${SYNTH_WORD}</p>`;
  const onRender = useFontRender(SYNTH_FONTS, (doc) => {
    const f = cut === 'fett' ? '700' : 'italic';
    setM({
      normal: widthIn(doc, '34px "Montserrat Demo"', SYNTH_WORD),
      real: widthIn(doc, `${f} 34px "Montserrat Demo"`, SYNTH_WORD),
      fake: widthIn(doc, `${f} 34px "Nur 400"`, SYNTH_WORD),
    });
  });
  return (
    <MiniPlayground
      title="Echter Schnitt oder nachgemacht?"
      task="Vergleiche die beiden Zeilen. Verbiete danach das Nachmachen."
      onReset={() => {
        setCut('fett');
        setNone(false);
      }}
      controls={
        <>
          <Segmented
            label="Schnitt"
            value={cut}
            options={[
              { value: 'fett', label: 'fett' },
              { value: 'kursiv', label: 'kursiv' },
            ]}
            onChange={setCut}
          />
          <Toggle label="font-synthesis: none (untere Zeile)" checked={none} onChange={setNone} />
        </>
      }
      result={
        none
          ? `Unten darf der Browser nichts nachmachen. Die Zeile bleibt ${cut === 'fett' ? 'normal dick' : 'gerade'}.`
          : cut === 'fett'
            ? 'Oben ist der fette Schnitt gezeichnet. Unten malt der Browser die normale Schrift dicker.'
            : 'Unten stellt der Browser die normale Schrift nur schräg. Bei Montserrat ist der Unterschied zum echten Schnitt klein.'
      }
      details={[
        {
          label: 'Messwerte',
          content: m ? (
            <>
              <Facts
                items={[
                  { label: 'Breite normal', value: `${fmt(m.normal)} px` },
                  { label: `Breite ${cut}, echter Schnitt`, value: `${fmt(m.real)} px` },
                  { label: `Breite ${cut}, nur 400 geladen`, value: `${fmt(m.fake)} px` },
                ]}
              />
              <p>Ein echter Schnitt bringt eigene Buchstabenbreiten mit. Nachgemacht bleibt der Text meist so breit wie normal.</p>
            </>
          ) : null,
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview
        title="Vorschau: echter und nachgemachter Schnitt"
        html={html}
        css={`body{padding:12px 14px}small{display:block;color:#5b4a63;font-size:13px}.echt{margin-bottom:8px!important}\n${css}`}
        minHeight={150}
        onRender={onRender}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. line-height wird vererbt ---------- */

type Lh = '1.5' | '1.5em' | '24px';

export function LineHeightInheritDemo() {
  const [lh, setLh] = useState<Lh>('1.5em');
  const [m, setM] = useState<{ text: string; title: string } | null>(null);
  const css = `.card {
  font-size: 16px;
  line-height: ${lh};
}
.card h2 {
  font-size: 32px;
}`;
  const html = `<article class="card">
  <h2><span>Schuhe für jedes Wetter</span></h2>
  <p>Leicht, dicht und bequem.</p>
</article>`;
  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const h2 = doc.querySelector('h2');
    const p = doc.querySelector('p');
    if (!win || !h2 || !p) return;
    setM({ text: win.getComputedStyle(p).lineHeight, title: win.getComputedStyle(h2).lineHeight });
  }, []);
  const number = lh === '1.5';
  return (
    <MiniPlayground
      title="Wann überlappt die Überschrift?"
      task="Wechsle zwischen 1.5em und 1.5. Achte auf die farbigen Flächen."
      onReset={() => setLh('1.5em')}
      controls={
        <Segmented
          label=".card { line-height }"
          value={lh}
          options={[
            { value: '1.5em', label: '1.5em' },
            { value: '24px', label: '24px' },
            { value: '1.5', label: '1.5' },
          ]}
          onChange={setLh}
        />
      }
      result={
        number
          ? 'Vererbt wird die Zahl. Die Überschrift rechnet selbst: 1,5 × 32px = 48px.'
          : 'Vererbt werden fertige 24px. Für 32px große Buchstaben ist das zu wenig, die Zeilen überlappen.'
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
        title="Vorschau: Karte mit zweizeiliger Überschrift"
        html={html}
        css={`.card{max-width:290px}h2,p{margin:0}h2{margin-bottom:10px}h2 span{background:rgba(214,24,111,.18)}\n${css}`}
        minHeight={160}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Zeilenhöhe Text (16px)', value: m?.text ?? '…' },
          { label: 'Zeilenhöhe Überschrift (32px)', value: m?.title ?? '…', tone: number ? 'good' : 'bad' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Was macht eine Zeile höher? ---------- */

type LineLh = 'normal' | '1.5' | '27px';
type Extra = 'nichts' | 'gross' | 'emoji';
const LINE_FONTS = ['16px "Montserrat Demo"'] as const;
const NORMAL_FAMS = ['Georgia', 'Arial', 'system-ui', 'monospace', '"Montserrat Demo"'];

export function LineBoxDemo() {
  const [lh, setLh] = useState<LineLh>('1.5');
  const [extra, setExtra] = useState<Extra>('gross');
  const [m, setM] = useState<{ one: number; two: number; normals: { fam: string; ratio: number }[] } | null>(null);
  const css = `p {
  font-family: Georgia, serif;
  font-size: 18px;
  line-height: ${lh};
}
.gross {
  font-size: 2em;
}`;
  const mid = extra === 'gross' ? 'Ein <span class="gross">großes</span> Wort' : extra === 'emoji' ? 'Ein Emoji \u{1F600} im Text' : 'Nur normaler Text';
  const html = `<p>Erste Zeile</p>
<p>${mid}</p>
<p>Dritte Zeile</p>`;
  const onRender = useFontRender(LINE_FONTS, (doc) => {
    const ps = doc.querySelectorAll('p');
    if (ps.length < 3) return;
    const normals = NORMAL_FAMS.map((fam) => {
      const d = doc.createElement('div');
      d.setAttribute('aria-hidden', 'true');
      d.style.cssText = `position:absolute;visibility:hidden;font:400 100px/normal ${fam};white-space:nowrap`;
      d.textContent = 'Hx';
      doc.body.appendChild(d);
      const ratio = d.getBoundingClientRect().height / 100;
      d.remove();
      return { fam: fam.replace(/"| Demo/g, ''), ratio };
    });
    setM({ one: r1(ps[0].getBoundingClientRect().height), two: r1(ps[1].getBoundingClientRect().height), normals });
  });

  const grows = m ? m.two - m.one > 0.5 : false;
  let text: string;
  if (extra === 'nichts') text = 'Alle Zeilen sind gleich hoch.';
  else if (extra === 'gross')
    text =
      lh === '1.5'
        ? 'Das große Wort erbt die Zahl und rechnet 1,5 × 36px. Die Zeile wächst deutlich.'
        : lh === '27px'
          ? 'Das große Wort erbt 27px. Die Zeile wächst nur wenig, dafür ragt das Wort heraus.'
          : 'Das große Wort bringt seinen eigenen Zeilenabstand mit. Die Zeile wächst.';
  else if (lh !== 'normal') text = 'Die Zeile bleibt gleich hoch. Es zählt nur die erste Schrift der Liste, nicht die des Emojis.';
  else
    text = grows
      ? 'Bei normal zählt auch die Schrift, aus der das Emoji kommt. Sie braucht mehr Platz, die Zeile wächst.'
      : 'Bei normal zählt auch die Schrift des Emojis. Auf deinem Gerät braucht sie nicht mehr Platz.';

  return (
    <MiniPlayground
      title="Was macht eine Zeile höher?"
      task="Jede Zeile hat eine eigene Fläche: ihre Zeilenbox. Tausch die mittlere Zeile aus."
      onReset={() => {
        setLh('1.5');
        setExtra('gross');
      }}
      controls={
        <>
          <Segmented
            label="In der mittleren Zeile"
            value={extra}
            options={[
              { value: 'nichts', label: 'Text' },
              { value: 'gross', label: 'Wort 2em' },
              { value: 'emoji', label: 'Emoji' },
            ]}
            onChange={setExtra}
          />
          <Segmented
            label="line-height"
            value={lh}
            options={[
              { value: '1.5', label: '1.5' },
              { value: '27px', label: '27px' },
              { value: 'normal', label: 'normal' },
            ]}
            onChange={setLh}
          />
        </>
      }
      result={text}
      details={[
        {
          label: 'normal je Schrift',
          content: m ? (
            <>
              <Facts items={m.normals.map((n) => ({ label: n.fam, value: `${fmt(n.ratio, 2)} × font-size` }))} />
              <p>Gemessen auf deinem Gerät. Fehlt eine Schrift, steht dort der Wert der Ersatzschrift.</p>
            </>
          ) : null,
        },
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
        title="Vorschau: drei Zeilen mit sichtbarer Zeilenbox"
        html={html}
        css={`body{padding:8px 12px}p{margin:0;padding:0 6px;background:#ece3f3}p:nth-child(2){background:#fdf1df}.gross{background:rgba(214,24,111,.22)}\n${css}`}
        minHeight={100}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: 'Höhe erste Zeile', value: m ? `${fmt(m.one)} px` : '…' },
          { label: 'Höhe mittlere Zeile', value: m ? `${fmt(m.two)} px` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
