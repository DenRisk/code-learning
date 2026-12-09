'use client';

import { useCallback, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/sass-oder-css.css';

/* Gemeinsame Helfer ------------------------------------------------------------------------ */

type Rgb = [number, number, number];
type Brand = 'pink' | 'blau' | 'gruen';
const BRANDS: Brand[] = ['pink', 'blau', 'gruen'];
const BRAND_LABEL: Record<Brand, string> = { pink: 'Pink', blau: 'Blau', gruen: 'Grün' };
/* Kanäle durch 4 teilbar: Mischungen mit Schwarz zu 75 % und 50 % ergeben ganze Zahlen,
   die feste Sass-Ausgabe unten ist damit exakt (keine Rundung nötig). */
const BRAND_RGB: Record<Brand, Rgb> = { pink: [176, 16, 92], blau: [28, 76, 216], gruen: [12, 116, 108] };

const hex = (c: Rgb) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
/** Anteil `keep` der Farbe, Rest Schwarz. So rechnen color.mix($c, black, …) und color-mix(in srgb, …) */
const withBlack = (c: Rgb, keep: number): Rgb => c.map((v) => v * keep) as Rgb;

/** Liest rgb(…) und color(srgb …) aus getComputedStyle in 0–255 */
function parseColor(s: string): Rgb | null {
  const rgb = /^rgba?\((\d+(?:\.\d+)?), (\d+(?:\.\d+)?), (\d+(?:\.\d+)?)/.exec(s);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  const srgb = /^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)/.exec(s);
  if (srgb) return [Number(srgb[1]) * 255, Number(srgb[2]) * 255, Number(srgb[3]) * 255];
  return null;
}
const same = (a: Rgb | null, b: Rgb) => !!a && a.every((v, i) => Math.abs(v - b[i]) < 0.6);

/** Stand der Vorschau, damit keine alten Messwerte zu neuem Code angezeigt werden */
interface Snapshot {
  css: string;
  html: string;
}
const snapshot = (doc: Document): Snapshot => ({
  css: doc.getElementById('pg-css')?.textContent ?? '',
  html: doc.body.innerHTML,
});

/* ------------------------------------------------------------------------------------------ */
/* 1. Build oder Browser?                                                                     */
/* ------------------------------------------------------------------------------------------ */

type Share = '75' | '50';
type Chip = 'sBase' | 'sStrong' | 'cBase' | 'cStrong';
const CHIPS: Chip[] = ['sBase', 'sStrong', 'cBase', 'cStrong'];
const CHIP_LABEL: Record<Chip, string> = {
  sBase: 'Sass: .s-btn',
  sStrong: 'Sass: .s-strong',
  cBase: 'CSS: .c-btn',
  cStrong: 'CSS: .c-strong',
};

const B_VISUAL = `.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}
.row b{width:44px;font:600 13px/1.2 ui-monospace,monospace}
.chip{padding:6px 12px;border-radius:999px;color:#fff;font:600 14px/1.2 system-ui,sans-serif}`;

function sassSource(share: Share, each: boolean) {
  const mix = `color.mix($brand, black, ${share}%)`;
  if (!each)
    return `@use 'sass:color';

$brand: ${hex(BRAND_RGB.pink)};

.s-btn { background: $brand; }
.s-strong { background: ${mix}; }`;
  return `@use 'sass:color';

$themes: (pink: ${hex(BRAND_RGB.pink)}, blau: ${hex(BRAND_RGB.blau)}, gruen: ${hex(BRAND_RGB.gruen)});

@each $name, $brand in $themes {
  .app[data-theme=#{$name}] {
    .s-btn { background: $brand; }
    .s-strong { background: ${mix}; }
  }
}`;
}

/** Feste, selbst berechnete Sass-Ausgabe (vereinfacht). Kein Sass-Compiler im Browser. */
function sassOutput(share: Share, each: boolean) {
  const keep = Number(share) / 100;
  if (!each)
    return `.s-btn { background: ${hex(BRAND_RGB.pink)}; }
.s-strong { background: ${hex(withBlack(BRAND_RGB.pink, keep))}; }`;
  return BRANDS.map(
    (b) => `.app[data-theme=${b}] .s-btn { background: ${hex(BRAND_RGB[b])}; }
.app[data-theme=${b}] .s-strong { background: ${hex(withBlack(BRAND_RGB[b], keep))}; }`,
  ).join('\n');
}

function nativeCss(share: Share) {
  return `.app { --brand: ${hex(BRAND_RGB.pink)}; }
.app[data-theme="blau"] { --brand: ${hex(BRAND_RGB.blau)}; }
.app[data-theme="gruen"] { --brand: ${hex(BRAND_RGB.gruen)}; }

.c-btn { background: var(--brand); }
.c-strong { background: color-mix(in srgb, var(--brand) ${share}%, black); }`;
}

export function BuildOrBrowserPlayground() {
  const [theme, setTheme] = useState<Brand>('pink');
  const [share, setShare] = useState<Share>('75');
  const [each, setEach] = useState(false);
  const [m, setM] = useState<(Snapshot & { bg: Record<Chip, string>; sassRules: number; cssRules: number }) | null>(
    null,
  );

  const html = `<div class="app" data-theme="${theme}"><div class="row"><b>Sass</b><span class="chip s-btn" id="sBase">Marke</span><span class="chip s-strong" id="sStrong">${share} %</span></div><div class="row"><b>CSS</b><span class="chip c-btn" id="cBase">Marke</span><span class="chip c-strong" id="cStrong">${share} %</span></div></div>`;
  const shownHtml = `<div class="app" data-theme="${theme}">
  <span class="s-btn">…</span> <span class="s-strong">…</span>
  <span class="c-btn">…</span> <span class="c-strong">…</span>
</div>`;
  const out = sassOutput(share, each);
  const nat = nativeCss(share);
  const fullCss = `${B_VISUAL}\n/* Sass-Ausgabe */\n${out}\n/* natives CSS */\n${nat}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const bg = {} as Record<Chip, string>;
    for (const c of CHIPS) {
      const node = doc.getElementById(c);
      bg[c] = node ? win.getComputedStyle(node).backgroundColor : '';
    }
    // Regeln im CSSOM zählen: Sass-Ausgabe (.s-…) gegen natives CSS (.app / .c-…)
    let sassRules = 0;
    let cssRules = 0;
    const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
    for (const r of Array.from(sheet?.cssRules ?? [])) {
      const sel = (r as CSSStyleRule).selectorText ?? '';
      if (sel.includes('.s-')) sassRules++;
      else if (sel.includes('.c-') || sel.startsWith('.app')) cssRules++;
    }
    setM({ ...snapshot(doc), bg, sassRules, cssRules });
  }, []);

  const fresh = m && m.css === fullCss && m.html === html ? m : null;

  // Eigene Erwartung: Sass kennt nur die Markenfarbe, mit der der Build gerechnet hat
  const keep = Number(share) / 100;
  const sassBrand = each ? BRAND_RGB[theme] : BRAND_RGB.pink;
  const expected: Record<Chip, Rgb> = {
    sBase: sassBrand,
    sStrong: withBlack(sassBrand, keep),
    cBase: BRAND_RGB[theme],
    cStrong: withBlack(BRAND_RGB[theme], keep),
  };
  const expectedRules = { sass: each ? 2 * BRANDS.length : 2, css: 5 };
  const mismatch = fresh ? CHIPS.filter((c) => !same(parseColor(fresh.bg[c]), expected[c])) : [];
  const rulesOff = fresh && (fresh.sassRules !== expectedRules.sass || fresh.cssRules !== expectedRules.css);

  const computed: ComputedValue[] = fresh
    ? [
        ...CHIPS.map((c) => ({
          label: CHIP_LABEL[c],
          value: fresh.bg[c],
          hint: `erwartet ${hex(expected[c].map(Math.round) as Rgb)}`,
        })),
        {
          label: 'Regeln im CSSOM',
          value: `Sass-Ausgabe ${fresh.sassRules}, natives CSS ${fresh.cssRules}`,
          hint: 'document.styleSheets, nur die Regeln dieser Demo',
        },
      ]
    : [];

  const sassFollows = each || theme === 'pink';

  return (
    <Playground
      title="Build oder Browser?"
      task={
        <p>
          Oben steht, was Sass beim Build ausgegeben hätte, unten natives CSS. Schalte das Theme um: Das ist eine
          Änderung <strong>zur Laufzeit</strong>. Der Anteil der Markenfarbe ist eine Änderung <strong>im
          Quelltext</strong>, also ein neuer Build.
        </p>
      }
      onReset={() => {
        setTheme('pink');
        setShare('75');
        setEach(false);
      }}
      controls={
        <>
          <Segmented
            label="Zur Laufzeit: data-theme"
            value={theme}
            options={BRANDS.map((b) => ({ value: b, label: BRAND_LABEL[b] }))}
            onChange={setTheme}
          />
          <Segmented
            label="Im Quelltext: Anteil der Marke"
            value={share}
            options={[
              { value: '75', label: '75 %' },
              { value: '50', label: '50 %' },
            ]}
            onChange={setShare}
          />
          <Toggle
            label="Sass: alle Themes vorab erzeugen (@each)"
            checked={each}
            onChange={setEach}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Sass-Ausgabe und natives CSS" html={html} css={fullCss} minHeight={110} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="sass-verdict">
              <strong>
                {sassFollows
                  ? 'Beide Zeilen zeigen dieselben Farben.'
                  : 'Nur die CSS-Zeile folgt dem Theme.'}
              </strong>{' '}
              {!sassFollows &&
                'Die Sass-Ausgabe enthält feste Hexwerte. Das Attribut data-theme kommt in ihr nicht vor, der Browser hat nichts umzuschalten.'}
              {each &&
                ` Sass folgt hier nur, weil der Build für jedes Theme eigene Regeln geschrieben hat: ${fresh.sassRules} statt 2. Das wächst mit Themes mal Komponenten, natives CSS mit Themes plus Komponenten.`}
              {!each && theme === 'pink' && ' Der Build hat mit derselben Markenfarbe gerechnet wie das Theme.'}
            </p>
            <p className="sass-verdict">
              Den Anteil ({share} %) rechnen beide richtig, aber zu verschiedenen Zeiten: Sass beim Build, einmal pro
              Regel. <code>color-mix()</code> im Browser, für jedes Element mit dessen <code>--brand</code>.
            </p>
            {(mismatch.length > 0 || rulesOff) && (
              <p className="sass-warn" role="status">
                Abweichung von der eigenen Rechnung bei{' '}
                {[...mismatch.map((c) => CHIP_LABEL[c]), ...(rulesOff ? ['Regelzahl'] : [])].join(', ')}. Erwartet:
                Sass {expectedRules.sass}, CSS {expectedRules.css} Regeln.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: sassSource(share, each), label: 'Quelltext (SCSS, läuft nicht im Browser)' },
        { lang: 'css', code: out, label: 'So sieht die Sass-Ausgabe aus, vereinfacht' },
        { lang: 'css', code: nat, label: 'Natives CSS' },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Im Browser läuft kein Sass. Die Sass-Ausgabe ist fest in dieser Demo hinterlegt und selbst berechnet: Bei
          zwei deckenden Farben mischt <code>color.mix()</code> laut Sass-Doku die RGB-Kanäle nach Gewicht. Gemessen
          wird <code>getComputedStyle(el).backgroundColor</code> jedes Chips und die Zahl der Regeln im CSSOM. Die
          Markenfarben sind so gewählt, dass die Mischung ganze Kanalwerte ergibt.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. @function und if() im Browser                                                           */
/* ------------------------------------------------------------------------------------------ */

type Size = 'klein' | 'gross';
type Amount = 'default' | '10' | '50';
const AMOUNT: Record<Amount, { label: string; arg: string; value: number }> = {
  default: { label: 'weglassen (25 %)', arg: '', value: 0.25 },
  '10': { label: '10 %', arg: ', 10%', value: 0.1 },
  '50': { label: '50 %', arg: ', 50%', value: 0.5 },
};
const PAD: Record<Size, string> = { klein: '4px 8px', gross: '12px 20px' };
const FALLBACK_PAD = '2px 4px';

const F_HTML = `<div class="card card-a"><span class="badge" id="ba">Karte A</span></div><div class="card card-b"><span class="badge" id="bb">Karte B</span></div>`;
const F_SHOWN_HTML = `<div class="card card-a"><span class="badge">Karte A</span></div>
<div class="card card-b"><span class="badge">Karte B</span></div>`;
const F_VISUAL = `.card{display:flex;align-items:center;min-height:52px;margin-bottom:8px;padding:6px 10px;border:2px solid var(--brand);border-radius:10px}
.badge{display:inline-block;border-radius:6px;color:#fff;font:600 14px/1.2 system-ui,sans-serif}`;

const SASS_FN = `@use 'sass:color';

@function shade($color, $amount: 25%) {
  @return color.mix(black, $color, $amount);
}

@mixin badge($brand, $size: klein) {
  background: shade($brand);
  @if $size == gross { padding: 12px 20px; }
  @else { padding: 4px 8px; }
}

/* je Kombination eine eigene Regel */
.card-a .badge { @include badge(#b0105c); }
.card-b .badge { @include badge(#1c4cd8, gross); }`;

export function NativeFunctionPlayground() {
  const [brandB, setBrandB] = useState<Brand>('blau');
  const [sizeB, setSizeB] = useState<Size>('gross');
  const [amount, setAmount] = useState<Amount>('default');
  const [m, setM] = useState<(Snapshot & { bg: [string, string]; pad: [string, string] }) | null>(null);

  const css = `@function --shade(--color <color>, --amount <percentage>: 25%) returns <color> {
  result: color-mix(in srgb, var(--color), black var(--amount));
}

.card { --brand: ${hex(BRAND_RGB.pink)}; --size: klein; }
.card-b { --brand: ${hex(BRAND_RGB[brandB])}; --size: ${sizeB}; }

.badge {
  background: --shade(var(--brand)${AMOUNT[amount].arg});
  padding: ${FALLBACK_PAD}; /* Fallback ohne if() */
  padding: if(style(--size: gross): ${PAD.gross}; else: ${PAD.klein});
}`;
  const fullCss = `${F_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const read = (id: string): [string, string] => {
      const node = doc.getElementById(id);
      if (!node) return ['', ''];
      const cs = win.getComputedStyle(node);
      return [cs.backgroundColor, `${cs.paddingTop} ${cs.paddingRight}`];
    };
    const a = read('ba');
    const b = read('bb');
    setM({ ...snapshot(doc), bg: [a[0], b[0]], pad: [a[1], b[1]] });
  }, []);

  const fresh = m && m.css === fullCss && m.html === F_HTML ? m : null;

  // Eigene Erwartung: color-mix(in srgb, C, black p) = C · (1 − p)
  const keep = 1 - AMOUNT[amount].value;
  const exp = {
    bg: [withBlack(BRAND_RGB.pink, keep), withBlack(BRAND_RGB[brandB], keep)] as [Rgb, Rgb],
    pad: [PAD.klein, PAD[sizeB]] as [string, string],
  };
  // Ohne @function: Die Zeile enthält var(), gilt beim Parsen als gültig und fällt erst bei der Berechnung
  // aus (ungültig zur Berechnungszeit). background-color ist dann transparent.
  const fnMissing = fresh
    ? fresh.bg.some((v) => v === 'rgba(0, 0, 0, 0)')
    : false;
  const ifMissing = fresh ? fresh.pad.some((v) => v === FALLBACK_PAD) : false;
  const bgOff = fresh ? [0, 1].filter((i) => !same(parseColor(fresh.bg[i]), exp.bg[i])) : [];
  const padOff = fresh ? [0, 1].filter((i) => fresh.pad[i] !== exp.pad[i]) : [];
  const card = (i: number) => (i === 0 ? 'Karte A' : 'Karte B');

  const computed: ComputedValue[] = fresh
    ? [0, 1].flatMap((i) => [
        {
          label: `${card(i)}: background-color`,
          value: fresh.bg[i],
          hint: `erwartet ${hex(exp.bg[i].map(Math.round) as Rgb)}`,
        },
        { label: `${card(i)}: padding`, value: fresh.pad[i], hint: `erwartet ${exp.pad[i]}` },
      ])
    : [];

  return (
    <Playground
      title="@function und if() im Browser"
      task={
        <p>
          Eine CSS-Funktion <code>--shade()</code> dunkelt die Markenfarbe ab, <code>if()</code> wählt das Padding.
          Ändere Karte B und das Argument. Beide Karten nutzen dieselbe Regel.
        </p>
      }
      onReset={() => {
        setBrandB('blau');
        setSizeB('gross');
        setAmount('default');
      }}
      controls={
        <>
          <Select
            label="Karte B: --brand"
            value={brandB}
            options={BRANDS.map((b) => ({ value: b, label: `${BRAND_LABEL[b]} (${hex(BRAND_RGB[b])})` }))}
            onChange={setBrandB}
          />
          <Segmented
            label="Karte B: --size"
            value={sizeB}
            options={[
              { value: 'klein', label: 'klein' },
              { value: 'gross', label: 'gross' },
            ]}
            onChange={setSizeB}
          />
          <Segmented
            label="Zweites Argument von --shade()"
            value={amount}
            options={(Object.keys(AMOUNT) as Amount[]).map((a) => ({ value: a, label: AMOUNT[a].label }))}
            onChange={setAmount}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: @function und if()" html={F_HTML} css={fullCss} minHeight={140} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            {fnMissing || ifMissing ? (
              <p className="sass-warn" role="status">
                Dein Browser nutzt die Fallbacks: {fnMissing && <code>@function</code>}
                {fnMissing && ifMissing && ' und '}
                {ifMissing && <code>if()</code>} kennt er nicht. Laut MDN-Kompatibilitätsdaten (geprüft Dezember 2026)
                können beides Chrome und Edge (ab 139 bzw. 137) und Safari ab 27.3, Firefox noch nicht.
              </p>
            ) : (
              <p className="sass-verdict">
                <strong>Eine Regel, zwei Ergebnisse.</strong> Der Browser wertet <code>--shade()</code> und{' '}
                <code>if()</code> für jedes Element aus, mit dessen geerbtem <code>--brand</code> und{' '}
                <code>--size</code>. Sass müsste für jede Kombination eine eigene Regel schreiben, weil es die Werte nur
                beim Build kennt.
              </p>
            )}
            {!fnMissing && !ifMissing && (bgOff.length > 0 || padOff.length > 0) && (
              <p className="sass-warn" role="status">
                Abweichung von der eigenen Rechnung bei {[...bgOff.map((i) => `${card(i)} (Farbe)`), ...padOff.map((i) => `${card(i)} (Padding)`)].join(', ')}.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: F_SHOWN_HTML },
        { lang: 'css', code: SASS_FN, label: 'Zum Vergleich in Sass (läuft nicht im Browser)' },
      ]}
      note={
        <>
          Gemessen wird <code>getComputedStyle()</code> beider Badges in der Vorschau. Die Erwartung rechnet die Demo
          selbst: <code>color-mix(in srgb, C, black p)</code> ergibt C mal (1 − p). Vor <code>if()</code> steht ein
          Fallback: Ein Browser ohne Unterstützung verwirft die Zeile beim Parsen und behält den Wert davor. Bei{' '}
          <code>--shade()</code> hilft so ein Fallback nicht: Die Zeile enthält <code>var()</code> und gilt laut
          Spezifikation beim Parsen als gültig. Sie fällt erst bei der Berechnung aus, der Hintergrund wird transparent.
        </>
      }
    />
  );
}
