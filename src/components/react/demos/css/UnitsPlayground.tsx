'use client';

import { useCallback, useState } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/units.css';

type ParentUnit = 'px' | '%' | 'em';

const START = {
  root: 16,
  parentUnit: 'em' as ParentUnit,
  parentPx: 20,
  /** Faktor in Prozent: 125 → 125 % bzw. 1.25em */
  parentPct: 125,
  depth: 1,
  compound: false,
  frame: 100,
};

/** Balken mit width: 10<Einheit>. own = setzt zusätzlich eine eigene font-size. */
const WIDTHS = [
  { cls: 'w-px', unit: 'px', css: 'width: 10px;' },
  { cls: 'w-em', unit: 'em', css: 'width: 10em;' },
  { cls: 'w-rem', unit: 'rem', css: 'width: 10rem;' },
  { cls: 'w-pct', unit: '%', css: 'width: 10%;' },
  { cls: 'w-vw', unit: 'vw', css: 'width: 10vw;' },
  { cls: 'w-ch', unit: 'ch', css: 'width: 10ch;' },
  { cls: 'w-em-own', unit: 'em + eigene font-size', css: 'font-size: 1.2em; width: 10em;' },
] as const;

/** Textproben mit font-size: 1.2<Einheit> */
const FONTS = [
  { cls: 'f-em', css: 'font-size: 1.2em;' },
  { cls: 'f-rem', css: 'font-size: 1.2rem;' },
  { cls: 'f-pct', css: 'font-size: 120%;' },
] as const;

// Nur zur Darstellung. Steht nicht im gezeigten Code. Alle Beschriftungen haben feste px-Größen,
// damit sie lesbar bleiben, egal welche Schriftgröße gerade gilt.
const VISUAL_CSS = `.level{margin-top:6px;padding:6px 0 8px 10px;border-left:3px solid #e7a3c3}
.tag{display:block;font:700 12px/1.4 ui-monospace,monospace;color:#8a2a5a}
.rows{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:6px}
.head{margin:6px 0 0;font:700 12px/1.4 system-ui,sans-serif;color:#5b4a63}
.lbl{display:block;margin-bottom:2px;font:12px/1.4 ui-monospace,monospace;color:#5b4a63}
.track{overflow:hidden;border-radius:4px;background:#f3eef5}
.bar{height:16px;border-radius:4px;background:#d6186f}
.sample{margin:0;line-height:1.25;color:#1e1226;overflow-wrap:anywhere}`;

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });

interface Measured {
  root: number;
  levels: number[];
  /** font-size im innersten Element (dort sitzen alle Balken) */
  inner: number;
  /** Breite der Spur = Containing Block der Balken */
  track: number;
  /** Breite des Viewports im iframe */
  vp: number;
  widths: Record<string, number>;
  fonts: Record<string, number>;
  /** eigene font-size des Balkens mit font-size: 1.2em */
  ownFs: number;
}

/** Einheiten-Playground: dieselbe Zahl mit px, em, rem, %, vw und ch. Der Browser misst live. */
export default function UnitsPlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof typeof START>(k: K) => (v: (typeof START)[K]) => setS((p) => ({ ...p, [k]: v }));

  const parentValue =
    s.parentUnit === 'px' ? `${s.parentPx}px` : s.parentUnit === '%' ? `${s.parentPct}%` : `${s.parentPct / 100}em`;
  const levelSelector = s.compound ? '.level' : '.outer';

  const css = `:root {
  font-size: ${s.root}px;
}
${levelSelector} {
  font-size: ${parentValue};${s.compound ? ' /* jede Ebene */' : ' /* nur die äußere Ebene */'}
}
${WIDTHS.map((w) => `.${w.cls} {\n  ${w.css.split('; ').join(';\n  ')}\n}`).join('\n')}
${FONTS.map((f) => `.${f.cls} {\n  ${f.css}\n}`).join('\n')}`;

  const rows =
    `<div class="rows"><p class="head">width: 10 + Einheit</p>` +
    WIDTHS.map(
      (w) => `<div class="row"><span class="lbl">.${w.cls} { ${w.css} }</span><div class="track"><div class="bar ${w.cls}"></div></div></div>`,
    ).join('') +
    `<p class="head">font-size: 1.2 + Einheit</p>` +
    FONTS.map((f) => `<p class="sample ${f.cls}">${f.css.replace('font-size: ', '').replace(';', '')} Text</p>`).join('') +
    `</div>`;
  let html = rows;
  for (let i = s.depth; i >= 1; i--) {
    html = `<div class="level${i === 1 ? ' outer' : ''}"><span class="tag">Ebene ${i}</span>${html}</div>`;
  }

  const shownHtml = `<div class="level outer">
${Array.from({ length: s.depth - 1 }, (_, i) => `${'  '.repeat(i + 1)}<div class="level">`).join('\n')}${s.depth > 1 ? '\n' : ''}${'  '.repeat(s.depth)}<div class="bar w-em"></div>
${'  '.repeat(s.depth)}<!-- … weitere Balken und Texte … -->
${Array.from({ length: s.depth - 1 }, (_, i) => `${'  '.repeat(s.depth - 1 - i)}</div>`).join('\n')}${s.depth > 1 ? '\n' : ''}</div>`;

  // Der Kommentar mit der Breite sorgt dafür, dass die Vorschau nach jeder Breitenänderung neu misst.
  const previewCss = `${VISUAL_CSS}\n/* Vorschau-Breite: ${s.frame}% */\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const fs = (el: Element | null) => (el ? parseFloat(win.getComputedStyle(el).fontSize) : 0);
    const w = (sel: string) => doc.querySelector(sel)?.getBoundingClientRect().width ?? 0;
    const widths: Record<string, number> = {};
    for (const x of WIDTHS) widths[x.cls] = w(`.${x.cls}`);
    const fonts: Record<string, number> = {};
    for (const x of FONTS) fonts[x.cls] = fs(doc.querySelector(`.${x.cls}`));
    setM({
      root: fs(doc.documentElement),
      levels: Array.from(doc.querySelectorAll('.level'), (el) => fs(el)),
      inner: fs(doc.querySelector('.rows')),
      track: w('.track'),
      vp: win.innerWidth,
      widths,
      fonts,
      ownFs: fs(doc.querySelector('.w-em-own')),
    });
  }, []);

  const computed: ComputedValue[] = m
    ? [
        { label: 'font-size :root', value: `${fmt(m.root)}px`, hint: 'Basis für rem' },
        ...m.levels.map((v, i) => ({
          label: `font-size Ebene ${i + 1}`,
          value: `${fmt(v)}px`,
          hint: i === m.levels.length - 1 ? 'Basis für em bei den Balken' : undefined,
        })),
        { label: 'Containing Block', value: `${fmt(m.track)}px`, hint: 'Breite der grauen Spur, Basis für %' },
        { label: 'Viewport (iframe)', value: `${fmt(m.vp)}px`, hint: 'Basis für vw: die Breite des iframes' },
      ]
    : [];

  const explain = (cls: string): string => {
    if (!m) return '';
    const val = m.widths[cls];
    switch (cls) {
      case 'w-px':
        return '10 × 1px. Hängt von nichts ab.';
      case 'w-em':
        return `10 × ${fmt(m.inner)}px, die font-size des Elements selbst (geerbt)`;
      case 'w-rem':
        return `10 × ${fmt(m.root)}px, die font-size von :root`;
      case 'w-pct':
        return `10 % von ${fmt(m.track)}px, der Breite des Containing Blocks`;
      case 'w-vw':
        return `10 % von ${fmt(m.vp)}px, der Breite des Viewports (hier: das iframe)`;
      case 'w-ch':
        return `10 × ${fmt(val / 10)}px, die Breite der Ziffer „0“ in dieser Schrift`;
      case 'w-em-own':
        return `10 × ${fmt(m.ownFs)}px. Die eigene font-size ist schon 1,2 × ${fmt(m.inner)}px.`;
      default:
        return '';
    }
  };
  const explainFont = (cls: string): string => {
    if (!m) return '';
    if (cls === 'f-rem') return `1,2 × ${fmt(m.root)}px (font-size von :root)`;
    return `1,2 × ${fmt(m.inner)}px (font-size der Eltern)`;
  };

  const levelsChain = m ? [m.root, ...m.levels].map((v) => fmt(v)).join(' → ') : '';
  let chainText;
  if (!m) chainText = null;
  else if (s.parentUnit === 'px')
    chainText = (
      <p>
        <code>font-size: {parentValue}</code> ist absolut. Jede Ebene hat {fmt(m.levels[0])}px, egal wie tief sie steckt
        {s.compound ? ', auch wenn die Regel auf jeder Ebene gilt' : ''}. Kette (:root → Ebenen): {levelsChain}px.
      </p>
    );
  else if (s.compound && s.depth > 1)
    chainText = (
      <p>
        <strong>Compounding:</strong> Jede Ebene rechnet <code>{parentValue}</code> von der Schriftgröße ihrer Eltern aus. Die
        Werte multiplizieren sich: {levelsChain}px.
      </p>
    );
  else
    chainText = (
      <p>
        Nur die äußere Ebene setzt <code>font-size: {parentValue}</code>. Innere Ebenen erben den berechneten Wert ({fmt(m.levels[0])}
        px). Es gibt kein Compounding. Kette: {levelsChain}px.
      </p>
    );

  const result = (
    <>
      {chainText}
      <p>
        <code>width: 10em</code> rechnet mit der font-size des Elements <strong>selbst</strong>. <code>font-size: 1.2em</code>{' '}
        rechnet mit der font-size der <strong>Eltern</strong>. Deshalb ist der letzte Balken breiter als der em-Balken.
      </p>
      <p>
        Ändere die Breite der Vorschau: <code>%</code> und <code>vw</code> ändern sich, <code>px</code>, <code>em</code> und{' '}
        <code>rem</code> nicht.
      </p>
    </>
  );

  const aside = m ? (
    <div className="un-list">
      <h4 className="pg-sub">width: 10 + Einheit (gemessen)</h4>
      <ul>
        {WIDTHS.map((w) => (
          <li key={w.cls}>
            <code>{w.css}</code>
            <span className="pg-num">{fmt(m.widths[w.cls])}px</span>
            <span className="un-calc">
              {explain(w.cls)}
              {m.widths[w.cls] > m.track + 0.5 && ' (breiter als die Spur, deshalb abgeschnitten)'}
            </span>
          </li>
        ))}
      </ul>
      <h4 className="pg-sub">font-size: 1.2 + Einheit (gemessen)</h4>
      <ul>
        {FONTS.map((f) => (
          <li key={f.cls}>
            <code>{f.css}</code>
            <span className="pg-num">{fmt(m.fonts[f.cls])}px</span>
            <span className="un-calc">{explainFont(f.cls)}</span>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

  return (
    <Playground
      title="CSS-Einheiten im Vergleich"
      task={
        <p>
          Alle Balken haben <code>width: 10</code> mit verschiedenen Einheiten. Ändere die Schriftgröße von <code>:root</code> und der
          Eltern, die Verschachtelung und die Breite der Vorschau. Beobachte, welche Balken reagieren.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Slider label="font-size von :root (html)" value={s.root} min={10} max={28} unit="px" onChange={set('root')} />
          <Segmented
            label="Einheit der Eltern-Schriftgröße"
            value={s.parentUnit}
            options={[
              { value: 'px', label: 'px' },
              { value: '%', label: '%' },
              { value: 'em', label: 'em' },
            ]}
            onChange={set('parentUnit')}
          />
          {s.parentUnit === 'px' ? (
            <Slider label="font-size der Eltern" value={s.parentPx} min={10} max={32} unit="px" onChange={set('parentPx')} />
          ) : s.parentUnit === '%' ? (
            <Slider label="font-size der Eltern" value={s.parentPct} min={50} max={150} step={5} unit="%" onChange={set('parentPct')} />
          ) : (
            <Slider
              label="font-size der Eltern"
              value={s.parentPct / 100}
              min={0.5}
              max={1.5}
              step={0.05}
              unit="em"
              onChange={(v) => set('parentPct')(Math.round(v * 100))}
            />
          )}
          <Segmented
            label="Verschachtelungstiefe"
            value={String(s.depth) as '1' | '2' | '3'}
            options={[
              { value: '1', label: '1' },
              { value: '2', label: '2' },
              { value: '3', label: '3' },
            ]}
            onChange={(v) => set('depth')(Number(v))}
          />
          <Toggle
            label="Regel auf jeder Ebene (Compounding)"
            hint="Wie li { font-size: 1.2em } in verschachtelten Listen"
            checked={s.compound}
            onChange={set('compound')}
          />
          <Slider label="Breite der Vorschau" value={s.frame} min={50} max={100} step={5} unit="%" onChange={set('frame')} />
        </>
      }
      preview={
        <div className="un-frame" style={{ width: `${s.frame}%` }}>
          <LivePreview title="Vorschau: CSS-Einheiten" html={html} css={previewCss} minHeight={240} onRender={onRender} />
        </div>
      }
      aside={aside}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml, label: 'Aufbau (vereinfacht)' },
      ]}
      note={
        <>
          Alle Werte misst dein Browser live in der Vorschau (<code>getComputedStyle</code> und{' '}
          <code>getBoundingClientRect</code>). Die Vorschau ist ein iframe: Für <code>vw</code> ist der Viewport das iframe, nicht
          dein Browserfenster. Die Breite der Ziffer „0“ für <code>ch</code> hängt von der Schrift ab. Farben, Rahmen und die
          Beschriftungen in der Vorschau dienen nur der Darstellung und stehen nicht im Code.
        </>
      }
    />
  );
}
