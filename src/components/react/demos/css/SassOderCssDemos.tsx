'use client';

import { useCallback, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Drei kleine Demos zur Lektion „Sass oder modernes CSS?“. Im Browser läuft kein Sass:
// Die Sass-Ausgabe ist fest hinterlegt und selbst berechnet. Farben, Abstände und Regelzahl sind gemessen.

type Rgb = [number, number, number];
type Brand = 'pink' | 'blau' | 'gruen';
const BRANDS: Brand[] = ['pink', 'blau', 'gruen'];
const BRAND_LABEL: Record<Brand, string> = { pink: 'Pink', blau: 'Blau', gruen: 'Grün' };
/* Kanäle durch 4 teilbar: 75 % der Farbe ergeben ganze Zahlen, die feste Sass-Ausgabe ist damit exakt. */
const BRAND_RGB: Record<Brand, Rgb> = { pink: [176, 16, 92], blau: [28, 76, 216], gruen: [12, 116, 108] };

const hex = (c: Rgb) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
/** 75 % der Farbe, Rest Schwarz. So rechnen color.mix($c, black, 75%) und color-mix(in srgb, …) */
const strong = (c: Rgb) => hex(c.map((v) => v * 0.75) as Rgb);

/** Stand der Vorschau, damit keine alten Messwerte zu neuem Code angezeigt werden */
const cssOf = (doc: Document) => doc.getElementById('pg-css')?.textContent ?? '';

/* ---------- 1. Wer folgt dem Theme? ---------- */

const THEME_VISUAL = `body{padding:12px}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.row + .row{margin-top:8px}
.row b{width:44px;font:600 13px/1.2 ui-monospace,monospace}
.chip{padding:6px 12px;border-radius:999px;color:#fff;font:600 14px/1.2 system-ui,sans-serif}`;

const SASS_SOURCE = `@use 'sass:color';

$brand: ${hex(BRAND_RGB.pink)};

.s-btn { background: $brand; }
.s-strong { background: color.mix($brand, black, 75%); }`;

// Schlüssel in Anführungszeichen: Ohne sie ist pink in Sass eine Farbe und kein Text.
const SASS_SOURCE_EACH = `@use 'sass:color';

$themes: (
  'pink': ${hex(BRAND_RGB.pink)},
  'blau': ${hex(BRAND_RGB.blau)},
  'gruen': ${hex(BRAND_RGB.gruen)}
);

@each $name, $brand in $themes {
  .app[data-theme=#{$name}] {
    .s-btn { background: $brand; }
    .s-strong { background: color.mix($brand, black, 75%); }
  }
}`;

function sassOutput(each: boolean) {
  if (!each) return `.s-btn { background: ${hex(BRAND_RGB.pink)}; }\n.s-strong { background: ${strong(BRAND_RGB.pink)}; }`;
  return BRANDS.map(
    (b) => `.app[data-theme=${b}] .s-btn { background: ${hex(BRAND_RGB[b])}; }
.app[data-theme=${b}] .s-strong { background: ${strong(BRAND_RGB[b])}; }`,
  ).join('\n');
}

const NATIVE_CSS = `.app { --brand: ${hex(BRAND_RGB.pink)}; }
.app[data-theme=blau] { --brand: ${hex(BRAND_RGB.blau)}; }
.app[data-theme=gruen] { --brand: ${hex(BRAND_RGB.gruen)}; }

.c-btn { background: var(--brand); }
.c-strong { background: color-mix(in srgb, var(--brand) 75%, black); }`;

export function SassThemeDemo() {
  const [theme, setTheme] = useState<Brand>('pink');
  const [each, setEach] = useState(false);
  const [m, setM] = useState<{ css: string; theme: string; sass: string; native: string; sassRules: number } | null>(null);

  const html = `<div class="app" data-theme="${theme}"><div class="row"><b>Sass</b><span class="chip s-btn">Button</span><span class="chip s-strong">Hover</span></div><div class="row"><b>CSS</b><span class="chip c-btn">Button</span><span class="chip c-strong">Hover</span></div></div>`;
  const out = sassOutput(each);
  const css = `${THEME_VISUAL}\n${out}\n${NATIVE_CSS}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const s = doc.querySelector('.s-btn');
    const c = doc.querySelector('.c-btn');
    if (!win || !s || !c) return;
    const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
    setM({
      css: cssOf(doc),
      theme: doc.querySelector('.app')?.getAttribute('data-theme') ?? '',
      sass: win.getComputedStyle(s).backgroundColor,
      native: win.getComputedStyle(c).backgroundColor,
      sassRules: Array.from(sheet?.cssRules ?? []).filter((r) => (r as CSSStyleRule).selectorText?.includes('.s-')).length,
    });
  }, []);
  const fresh = m && m.css === css && m.theme === theme ? m : null;

  return (
    <MiniPlayground
      title="Wer folgt dem Theme?"
      task="Wechsle das Theme. Schalte danach @each ein und wechsle noch einmal."
      onReset={() => {
        setTheme('pink');
        setEach(false);
      }}
      controls={
        <>
          <Segmented label="data-theme (zur Laufzeit)" value={theme} options={BRANDS.map((b) => ({ value: b, label: BRAND_LABEL[b] }))} onChange={setTheme} />
          <Toggle label="Sass baut alle Themes vorab (@each)" checked={each} onChange={setEach} />
        </>
      }
      result={
        !fresh
          ? 'Die Vorschau wird gemessen …'
          : fresh.sass !== fresh.native
            ? 'Nur die CSS-Zeile folgt dem Theme. In der Sass-Zeile stehen feste Farben aus dem Build.'
            : each
              ? 'Beide Zeilen folgen dem Theme. Sass braucht dafür eigene Regeln für jedes Theme.'
              : 'Beide Zeilen sind gleich. Der Build hat mit derselben Farbe gerechnet.'
      }
      details={[
        {
          label: 'SCSS',
          content: (
            <>
              <MiniCode lang="css" code={each ? SASS_SOURCE_EACH : SASS_SOURCE} label="SCSS vor dem Build" />
              <p>Auf dieser Seite läuft kein Sass. Die Ausgabe ist fest hinterlegt und selbst berechnet.</p>
            </>
          ),
        },
        { label: 'Ausgabe', content: <MiniCode lang="css" code={out} label="Sass-Ausgabe, vereinfacht" /> },
        { label: 'CSS', content: <MiniCode lang="css" code={NATIVE_CSS} label="Natives CSS" /> },
      ]}
    >
      <LivePreview title="Vorschau: Buttons mit Sass-Ausgabe und mit nativem CSS" html={html} css={css} minHeight={90} onRender={onRender} />
      <Facts items={[{ label: 'Regeln für die Sass-Zeile (gezählt)', value: fresh?.sassRules ?? '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. if() ---------- */

type Size = 'klein' | 'gross';
const FALLBACK_PAD = '4px 8px';
const IF_VISUAL = `body{padding:12px}
.badge{display:inline-block;margin:0 8px 0 0;border-radius:6px;background:${hex(BRAND_RGB.pink)};color:#fff;font:600 14px/1.2 system-ui,sans-serif}`;
const IF_HTML = '<span class="badge a">Badge A</span><span class="badge b">Badge B</span>';

export function SassIfDemo() {
  const [size, setSize] = useState<Size>('gross');
  const [old, setOld] = useState(false);
  const [m, setM] = useState<{ css: string; a: string; b: string; kept: boolean } | null>(null);

  const code = `.a { --size: klein; }
.b { --size: ${size}; }

.badge {
  padding: ${FALLBACK_PAD};
${old ? '  /* Zeile mit if() verworfen */' : '  padding: if(style(--size: gross): 12px 20px; else: 4px 8px);'}
}`;
  const css = `${IF_VISUAL}\n${code}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const pad = (sel: string) => {
      const el = doc.querySelector(sel);
      if (!el || !win) return '';
      const cs = win.getComputedStyle(el);
      return `${cs.paddingTop} ${cs.paddingRight}`;
    };
    // Kennt der Browser if() nicht, fehlt die Deklaration schon in der eingelesenen Regel
    const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
    const kept = Array.from(sheet?.cssRules ?? []).some((r) => r.cssText.includes('if('));
    setM({ css: cssOf(doc), a: pad('.a'), b: pad('.b'), kept });
  }, []);
  const fresh = m && m.css === css ? m : null;
  const unsupported = fresh !== null && !old && !fresh.kept;

  return (
    <MiniPlayground
      title="if() wählt den Innenabstand"
      task="Ändere --size von Badge B. Nimm danach dem Browser die Zeile mit if() weg."
      onReset={() => {
        setSize('gross');
        setOld(false);
      }}
      controls={
        <>
          <Segmented
            label="Badge B: --size"
            value={size}
            options={[
              { value: 'klein', label: 'klein' },
              { value: 'gross', label: 'gross' },
            ]}
            onChange={setSize}
          />
          <Toggle label="Browser ohne if() nachstellen" checked={old} onChange={setOld} />
        </>
      }
      result={
        !fresh
          ? 'Die Vorschau wird gemessen …'
          : unsupported
            ? 'Dein Browser kennt if() noch nicht. Er verwirft die Zeile und nimmt den Fallback davor.'
            : old
              ? 'Der Browser verwirft die Zeile mit if(). Für beide Badges gilt der Fallback davor.'
              : size === 'gross'
                ? 'Eine Regel, zwei Ergebnisse. Der Browser prüft --size an jedem Badge einzeln.'
                : 'Beide Badges haben --size: klein. Deshalb gilt bei beiden der else-Teil.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={code} /> }]}
    >
      <LivePreview title="Vorschau: zwei Badges" html={IF_HTML} css={css} minHeight={72} onRender={onRender} />
      <Facts
        items={[
          { label: 'Badge A: padding (gemessen)', value: fresh?.a ?? '…' },
          { label: 'Badge B: padding (gemessen)', value: fresh?.b ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. @function ---------- */

type Amount = 'default' | '10' | '50';
const AMOUNT: Record<Amount, { label: string; arg: string; text: string }> = {
  default: { label: 'weglassen', arg: '', text: 'Ohne zweites Argument gilt der Default von 25 % Schwarz.' },
  '10': { label: '10 %', arg: ', 10%', text: 'Beide Karten mischen 10 % Schwarz dazu.' },
  '50': { label: '50 %', arg: ', 50%', text: 'Beide Karten mischen 50 % Schwarz dazu.' },
};

// Die Flächen haben einen festen dunklen Rand. So sieht man sie auch, wenn der Browser @function nicht kennt.
const FN_VISUAL = `body{padding:12px}
.card{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:8px;font:600 14px/1.2 system-ui,sans-serif}
.card + .card{margin-top:8px}
.marke,.badge{height:30px;border:1px solid #1e1226;border-radius:6px}
.marke{background:var(--brand)}
.kopf{margin-bottom:4px;font-size:12.5px;color:#5b4a63}`;
const FN_HTML = `<div class="card kopf"><span></span><span>--brand</span><span>--shade()</span></div><div class="card"><span>Karte A</span><span class="marke"></span><span class="badge" id="ba"></span></div><div class="card card-b"><span>Karte B</span><span class="marke"></span><span class="badge" id="bb"></span></div>`;

const SASS_FN = `@use 'sass:color';

@function shade($color, $amount: 25%) {
  @return color.mix(black, $color, $amount);
}

/* je Farbe eine eigene Regel */
.card .badge { background: shade(#b0105c); }
.card-b .badge { background: shade(#1c4cd8); }`;

export function SassFunctionDemo() {
  const [brand, setBrand] = useState<Brand>('blau');
  const [amount, setAmount] = useState<Amount>('default');
  const [m, setM] = useState<{ css: string; a: string; b: string } | null>(null);

  const code = `@function --shade(--color <color>, --amount <percentage>: 25%) returns <color> {
  result: color-mix(in srgb, var(--color), black var(--amount));
}

.card { --brand: ${hex(BRAND_RGB.pink)}; }
.card-b { --brand: ${hex(BRAND_RGB[brand])}; }

.badge {
  background: --shade(var(--brand)${AMOUNT[amount].arg});
}`;
  const css = `${FN_VISUAL}\n${code}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const bg = (id: string) => {
      const el = doc.getElementById(id);
      return el && win ? win.getComputedStyle(el).backgroundColor : '';
    };
    setM({ css: cssOf(doc), a: bg('ba'), b: bg('bb') });
  }, []);
  const fresh = m && m.css === css ? m : null;
  // Ohne @function fällt die Deklaration erst bei der Berechnung aus. Der Hintergrund ist dann durchsichtig.
  const unsupported = fresh?.b === 'rgba(0, 0, 0, 0)';

  return (
    <MiniPlayground
      title="Eine Funktion, zwei Farben"
      task="Ändere die Farbe von Karte B und dann das zweite Argument."
      onReset={() => {
        setBrand('blau');
        setAmount('default');
      }}
      controls={
        <>
          <Select label="Karte B: --brand" value={brand} options={BRANDS.map((b) => ({ value: b, label: BRAND_LABEL[b] }))} onChange={setBrand} />
          <Segmented
            label="Zweites Argument: --amount"
            value={amount}
            options={(['default', '10', '50'] as Amount[]).map((a) => ({ value: a, label: AMOUNT[a].label }))}
            onChange={setAmount}
          />
        </>
      }
      result={
        !fresh
          ? 'Die Vorschau wird gemessen …'
          : unsupported
            ? 'Dein Browser kennt @function noch nicht. Die Deklaration fällt aus und die Fläche bleibt leer.'
            : `${AMOUNT[amount].text} Die Regel steht nur einmal im CSS.`
      }
      details={[
        {
          label: 'Messwerte',
          content: (
            <Facts
              items={[
                { label: 'Karte A: Hintergrund', value: fresh?.a ?? '…' },
                { label: 'Karte B: Hintergrund', value: fresh?.b ?? '…' },
              ]}
            />
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={code} /> },
        {
          label: 'In Sass',
          content: (
            <>
              <MiniCode lang="css" code={SASS_FN} label="Dasselbe in Sass (läuft nicht im Browser)" />
              <p>Sass kennt die Farben nur beim Build. Deshalb braucht jede Karte eine eigene Regel.</p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Markenfarbe und abgedunkelte Farbe von zwei Karten" html={FN_HTML} css={css} minHeight={120} onRender={onRender} />
    </MiniPlayground>
  );
}
