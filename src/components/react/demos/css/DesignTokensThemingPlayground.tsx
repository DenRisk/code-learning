'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/design-tokens-theming.css';

/* ------------------------------------------------------------------------------------------ */
/* Gemeinsame Helfer                                                                          */
/* ------------------------------------------------------------------------------------------ */

type Rgb = readonly [number, number, number];

const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Liest rgb()/rgba() aus getComputedStyle. Andere Formate (z.B. oklch) gibt es hier nicht. */
const parseRgb = (s: string): Rgb | null => {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(s);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const sameRgb = (a: Rgb | null, b: Rgb) => !!a && a.every((v, i) => Math.round(v) === b[i]);
/** Relative Leuchtdichte nach WCAG 2.x (Schwelle 0.04045), siehe accessibility/farbe-kontrast */
const luminance = (c: Rgb) =>
  c
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const fmtRatio = (r: number) => `${r.toFixed(2).replace('.', ',')}:1`;
const show = (v: string | undefined) => (v === undefined ? '…' : v.trim() === '' ? '(leer)' : v.trim());

/* ------------------------------------------------------------------------------------------ */
/* 1. Token-Ebenen: Primitive, semantisch, Komponente                                         */
/* ------------------------------------------------------------------------------------------ */

type Brand = 'magenta' | 'blue' | 'green';
type DarkStep = '300' | '600';

const BRANDS: Record<Brand, { label: string; s600: string; s300: string }> = {
  magenta: { label: 'Magenta', s600: '#c21366', s300: '#ff8ab8' },
  blue: { label: 'Blau', s600: '#2f5fb3', s300: '#8fb3ff' },
  green: { label: 'Grün', s600: '#0b7558', s300: '#6ee7c5' },
};
const WHITE = '#ffffff';
const NIGHT = '#1a0f22';
const PLUM_900 = '#1e1226';
const PLUM_50 = '#f6ecf2';

function layerCss(brand: Brand, darkStep: DarkStep, shortcut: boolean) {
  const b = BRANDS[brand];
  return `/* 1. Primitive Tokens: rohe Werte ohne Bedeutung */
:root {
  --white: ${WHITE};
  --night-900: ${NIGHT};
  --plum-900: ${PLUM_900};
  --plum-50: ${PLUM_50};
  --${brand}-600: ${b.s600};
  --${brand}-300: ${b.s300};
}

/* 2. Semantische Tokens: Bedeutung, je Theme */
[data-theme="light"] {
  --color-surface: var(--white);
  --color-text: var(--plum-900);
  --color-accent: var(--${brand}-600);
  --color-on-accent: var(--white);
}
[data-theme="dark"] {
  --color-surface: var(--night-900);
  --color-text: var(--plum-50);
  --color-accent: var(--${brand}-${darkStep});
  --color-on-accent: var(--night-900);
}

/* 3. Komponenten-Tokens */
.button {
${
  shortcut
    ? `  /* Abkürzung: direkt auf Primitive */
  --button-bg: var(--${brand}-600);
  --button-text: var(--white);`
    : `  --button-bg: var(--color-accent);
  --button-text: var(--color-on-accent);`
}
  background: var(--button-bg);
  color: var(--button-text);
}

/* Verwendung */
.card {
  background: var(--color-surface);
  color: var(--color-text);
}
.accent { color: var(--color-accent); }`;
}

const LAYER_VISUAL = `.themes{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.card{padding:12px 14px;border-radius:10px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.card h3{margin:0 0 4px;font-size:15px}.card p{margin:0 0 10px;font-size:14px;line-height:1.4}
.button{border:0;border-radius:8px;padding:6px 12px;font:600 14px system-ui,sans-serif}`;

const card = (theme: 'light' | 'dark', label: string) =>
  `<div class="card" data-theme="${theme}"><h3>${label}</h3><p>Fließtext und <strong class="accent">Akzent-Text</strong></p><button class="button" type="button">Speichern</button></div>`;
const LAYER_HTML = `<div class="themes">${card('light', 'Hell')}${card('dark', 'Dunkel')}</div>`;
const LAYER_SHOWN_HTML = `<div class="themes">
  <div class="card" data-theme="light">
    <h3>Hell</h3>
    <p>Fließtext und <strong class="accent">Akzent-Text</strong></p>
    <button class="button" type="button">Speichern</button>
  </div>
  <div class="card" data-theme="dark">
    <h3>Dunkel</h3>
    …
  </div>
</div>`;

interface ThemeMeasure {
  accentToken: string;
  buttonToken: string;
  surface: Rgb | null;
  text: Rgb | null;
  accent: Rgb | null;
  buttonBg: Rgb | null;
  buttonText: Rgb | null;
}
interface LayerMeasured {
  css: string;
  light: ThemeMeasure;
  dark: ThemeMeasure;
}

function measureTheme(doc: Document, theme: 'light' | 'dark'): ThemeMeasure | null {
  const win = doc.defaultView;
  const c = doc.querySelector(`.card[data-theme="${theme}"]`);
  const a = c?.querySelector('.accent');
  const b = c?.querySelector('.button');
  if (!win || !c || !a || !b) return null;
  const cs = win.getComputedStyle(c);
  const bs = win.getComputedStyle(b);
  return {
    accentToken: cs.getPropertyValue('--color-accent'),
    buttonToken: bs.getPropertyValue('--button-bg'),
    surface: parseRgb(cs.backgroundColor),
    text: parseRgb(cs.color),
    accent: parseRgb(win.getComputedStyle(a).color),
    buttonBg: parseRgb(bs.backgroundColor),
    buttonText: parseRgb(bs.color),
  };
}

const PAIRS = [
  { key: 'text', label: 'Text auf Fläche', fg: 'text', bg: 'surface' },
  { key: 'accent', label: 'Akzent auf Fläche', fg: 'accent', bg: 'surface' },
  { key: 'button', label: 'Button-Text auf Button', fg: 'buttonText', bg: 'buttonBg' },
] as const;

export function TokenLayersPlayground() {
  const [brand, setBrand] = useState<Brand>('magenta');
  const [darkStep, setDarkStep] = useState<DarkStep>('300');
  const [shortcut, setShortcut] = useState(false);
  const [m, setM] = useState<LayerMeasured | null>(null);

  const css = layerCss(brand, darkStep, shortcut);
  const fullCss = `${LAYER_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const light = measureTheme(doc, 'light');
    const dark = measureTheme(doc, 'dark');
    if (!light || !dark) return;
    setM({ css: doc.getElementById('pg-css')?.textContent ?? '', light, dark });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const b = BRANDS[brand];

  // Eigene Erwartung aus den Token-Zuordnungen
  const expected = {
    light: { surface: WHITE, text: PLUM_900, accent: b.s600, buttonBg: b.s600, buttonText: WHITE },
    dark: {
      surface: NIGHT,
      text: PLUM_50,
      accent: darkStep === '300' ? b.s300 : b.s600,
      buttonBg: shortcut ? b.s600 : darkStep === '300' ? b.s300 : b.s600,
      buttonText: shortcut ? WHITE : NIGHT,
    },
  } as const;
  const mismatch =
    fresh &&
    (['light', 'dark'] as const).some((t) =>
      (['surface', 'text', 'accent', 'buttonBg', 'buttonText'] as const).some(
        (k) => !sameRgb(fresh[t][k], hexToRgb(expected[t][k])),
      ),
    );

  const ratios = fresh
    ? PAIRS.map((p) => {
        const r = (t: 'light' | 'dark') => {
          const fg = fresh[t][p.fg];
          const bg = fresh[t][p.bg];
          return fg && bg ? contrast(fg, bg) : null;
        };
        return { ...p, light: r('light'), dark: r('dark') };
      })
    : [];
  const failing = ratios.filter((r) => (r.light ?? 0) < 4.5 || (r.dark ?? 0) < 4.5);

  const computed: ComputedValue[] = fresh
    ? [
        { label: '--color-accent (hell)', value: show(fresh.light.accentToken), hint: 'an .card, var() schon eingesetzt' },
        { label: '--color-accent (dunkel)', value: show(fresh.dark.accentToken) },
        { label: '--button-bg (hell)', value: show(fresh.light.buttonToken), hint: 'am Button' },
        { label: '--button-bg (dunkel)', value: show(fresh.dark.buttonToken) },
      ]
    : [];

  const cell = (r: number | null) =>
    r === null ? (
      '…'
    ) : (
      <span className={r >= 4.5 ? 'dtt-pass' : 'dtt-fail'}>
        {fmtRatio(r)} {r >= 4.5 ? 'erfüllt' : 'zu wenig'}
      </span>
    );

  return (
    <Playground
      title="Token-Ebenen und Kontrast"
      task={
        <p>
          Wechsle die Marke, ändere die Zuordnung des Akzents im Dunkelmodus und probier die Abkürzung, bei der der Button
          Primitive direkt liest. Die Demo misst die aufgelösten Tokens und den Kontrast der Paare in beiden Themes.
        </p>
      }
      onReset={() => {
        setBrand('magenta');
        setDarkStep('300');
        setShortcut(false);
      }}
      controls={
        <>
          <Segmented
            label="Marke (Primitive)"
            value={brand}
            options={(Object.keys(BRANDS) as Brand[]).map((v) => ({ value: v, label: BRANDS[v].label }))}
            onChange={setBrand}
          />
          <Segmented
            label="--color-accent im Dunkelmodus"
            value={darkStep}
            options={[
              { value: '300', label: 'eigene Stufe (300)' },
              { value: '600', label: 'wie hell (600)' },
            ]}
            onChange={setDarkStep}
          />
          <Toggle
            label="Abkürzung: Button liest Primitive"
            hint="--button-bg zeigt direkt auf --…-600"
            checked={shortcut}
            onChange={setShortcut}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Token-Ebenen" html={LAYER_HTML} css={fullCss} minHeight={150} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <table className="dtt-table">
              <caption>Kontrast, aus den gemessenen Farben berechnet (WCAG AA für Text: 4,5:1)</caption>
              <thead>
                <tr>
                  <th scope="col">Paar</th>
                  <th scope="col">Hell</th>
                  <th scope="col">Dunkel</th>
                </tr>
              </thead>
              <tbody>
                {ratios.map((r) => (
                  <tr key={r.key}>
                    <th scope="row">{r.label}</th>
                    <td>{cell(r.light)}</td>
                    <td>{cell(r.dark)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shortcut ? (
              <p>
                <strong>Der Button ignoriert das Theme.</strong> <code>--button-bg</code> ist hell und dunkel gleich, weil
                er an der semantischen Ebene vorbeigeht. Ändert das Team später die Zuordnung von{' '}
                <code>--color-accent</code>, bleibt der Button zurück.
                {darkStep === '600' && ' Der Akzent-Text hat im Dunkelmodus außerdem zu wenig Kontrast.'}
              </p>
            ) : darkStep === '600' ? (
              <p>
                <strong>Gleiche Stufe in beiden Themes.</strong> Auf der dunklen Fläche reicht der Kontrast des Akzents
                nicht. Deshalb bekommt jedes Theme seine eigene Zuordnung in der semantischen Ebene.
              </p>
            ) : (
              <p>
                <strong>Drei Ebenen, eine Stelle pro Entscheidung.</strong> Die Marke wechselst du bei den Primitiven,
                die Bedeutung pro Theme in der semantischen Ebene. Der Button kennt nur seine eigenen Tokens.
              </p>
            )}
            {failing.length > 0 && !shortcut && darkStep === '300' && (
              <p className="dtt-warn" role="status">
                Unerwartet: {failing.map((f) => f.label).join(', ')} unter 4,5:1.
              </p>
            )}
            {mismatch && (
              <p className="dtt-warn" role="status">
                Gemessene Farben weichen von der eigenen Rechnung aus den Token-Zuordnungen ab. Maßgeblich ist, was der
                Browser misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: LAYER_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen in der Vorschau mit <code>getComputedStyle</code>: die Tokens per <code>getPropertyValue()</code>, die
          Farben als <code>color</code> und <code>background-color</code>. Den Kontrast rechnet die Demo daraus mit der
          WCAG-Formel aus <a href="#kontrast-pro-theme">Kontrast pro Theme</a>. Transparenz und Schriftgröße
          berücksichtigt sie nicht.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wer bestimmt das Theme? Media Query, data-theme, color-scheme, light-dark()             */
/* ------------------------------------------------------------------------------------------ */

type Strat = 'media' | 'attr' | 'attrScheme' | 'lightDark';
type Choice = 'system' | 'light' | 'dark';

const STRATS: Record<Strat, { label: string; css: string }> = {
  media: {
    label: 'Nur Media Query',
    css: `.page {
  --bg: #ffffff;
  --text: #1e1226;
}
@media (prefers-color-scheme: dark) {
  .page {
    --bg: #1a0f22;
    --text: #f6ecf2;
  }
}
.page {
  background: var(--bg);
  color: var(--text);
}`,
  },
  attr: {
    label: 'data-theme + Media Query',
    css: `.page {
  --bg: #ffffff;
  --text: #1e1226;
}
@media (prefers-color-scheme: dark) {
  .page:not([data-theme="light"]) {
    --bg: #1a0f22;
    --text: #f6ecf2;
  }
}
.page[data-theme="dark"] {
  --bg: #1a0f22;
  --text: #f6ecf2;
}
.page {
  background: var(--bg);
  color: var(--text);
}`,
  },
  attrScheme: {
    label: 'dazu color-scheme',
    css: `.page {
  color-scheme: light;
  --bg: #ffffff;
  --text: #1e1226;
}
@media (prefers-color-scheme: dark) {
  .page:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #1a0f22;
    --text: #f6ecf2;
  }
}
.page[data-theme="dark"] {
  color-scheme: dark;
  --bg: #1a0f22;
  --text: #f6ecf2;
}
.page {
  background: var(--bg);
  color: var(--text);
}`,
  },
  lightDark: {
    label: 'light-dark() + color-scheme',
    css: `.page {
  color-scheme: light dark;
  --bg: light-dark(#ffffff, #1a0f22);
  --text: light-dark(#1e1226, #f6ecf2);
  background: var(--bg);
  color: var(--text);
}
.page[data-theme="light"] { color-scheme: light; }
.page[data-theme="dark"] { color-scheme: dark; }`,
  },
};

const CHOICES: { value: Choice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
];

const STRAT_VISUAL = `.page{display:grid;gap:8px;padding:12px 14px;border-radius:10px;font-size:14px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.page p{margin:0}.page input[type="text"]{font:inherit;padding:4px 6px;max-width:100%;box-sizing:border-box}`;

const stratHtml = (choice: Choice) =>
  `<div class="page"${choice === 'system' ? '' : ` data-theme="${choice}"`}><p>Text der Seite</p><input type="text" value="Eingabefeld" aria-label="Beispielfeld"><label><input type="checkbox" checked=""> Checkbox</label></div>`;
const stratShownHtml = (choice: Choice) => `<!-- .page steht hier für <html> -->
<div class="page"${choice === 'system' ? '' : ` data-theme="${choice}"`}>
  <p>Text der Seite</p>
  <input type="text" value="Eingabefeld" aria-label="Beispielfeld">
  <label><input type="checkbox" checked=""> Checkbox</label>
</div>`;

interface StratMeasured {
  css: string;
  html: string;
  mqDark: boolean;
  scheme: string;
  bg: string;
  text: string;
  inputBg: string;
}

const isDark = (s: string) => {
  const c = parseRgb(s);
  return c ? luminance(c) < 0.2 : false;
};

export function ThemeStrategyPlayground() {
  const [strat, setStrat] = useState<Strat>('attrScheme');
  const [choice, setChoice] = useState<Choice>('dark');
  const [m, setM] = useState<StratMeasured | null>(null);
  const docRef = useRef<Document | null>(null);

  const css = STRATS[strat].css;
  const fullCss = `${STRAT_VISUAL}\n${css}`;
  const html = stratHtml(choice);

  const measure = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const page = doc.querySelector('.page');
    const input = doc.querySelector('input[type="text"]');
    if (!win || !page || !input) return;
    const ps = win.getComputedStyle(page);
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      html: doc.body.innerHTML,
      mqDark: win.matchMedia('(prefers-color-scheme: dark)').matches,
      scheme: ps.colorScheme,
      bg: ps.backgroundColor,
      text: ps.color,
      inputBg: win.getComputedStyle(input).backgroundColor,
    });
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      setFrameWin(doc.defaultView);
      measure(doc);
    },
    [measure],
  );

  // Ändert sich die Systemeinstellung, neu messen. Gelauscht wird auf der Seite und in der Vorschau selbst,
  // nachgemessen nach 60 und 300 ms, bis auch das iframe die neue Einstellung kennt.
  const [frameWin, setFrameWin] = useState<Window | null>(null);
  useEffect(() => {
    const lists = [window, frameWin].filter((w): w is Window => !!w).map((w) => w.matchMedia('(prefers-color-scheme: dark)'));
    const timers: number[] = [];
    const onChange = () => {
      for (const ms of [60, 300]) timers.push(window.setTimeout(() => docRef.current && measure(docRef.current), ms));
    };
    lists.forEach((mq) => mq.addEventListener('change', onChange));
    return () => {
      lists.forEach((mq) => mq.removeEventListener('change', onChange));
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [measure, frameWin]);

  const fresh = m && m.css === fullCss && m.html === html ? m : null;

  // Eigene Erwartung
  const expPageDark = fresh ? (strat === 'media' ? fresh.mqDark : choice === 'dark' || (choice === 'system' && fresh.mqDark)) : false;
  const expInputDark = strat === 'attrScheme' || strat === 'lightDark' ? expPageDark : false;
  const pageDark = fresh ? isDark(fresh.bg) : false;
  const inputDark = fresh ? isDark(fresh.inputBg) : false;
  const mismatch = fresh && (pageDark !== expPageDark || inputDark !== expInputDark);

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'prefers-color-scheme', value: fresh.mqDark ? 'dark' : 'light', hint: 'matchMedia in der Vorschau' },
        { label: 'color-scheme (.page)', value: fresh.scheme },
        { label: 'background-color (.page)', value: fresh.bg },
        { label: 'background-color (Eingabefeld)', value: fresh.inputBg, hint: 'Standardstil des Browsers' },
      ]
    : [];

  let verdict = '';
  if (fresh) {
    if (strat === 'media' && choice !== 'system')
      verdict = 'Die Wahl auf der Seite wirkt nicht: Das CSS fragt nur die Systemeinstellung ab. data-theme ist da, aber keine Regel liest es.';
    else if (pageDark && !inputDark)
      verdict = 'Die Seite ist dunkel, das Eingabefeld und die Checkbox bleiben hell. Deine Tokens kennt der Browser nicht. Für seine eigenen Teile fragt er color-scheme, und das steht weiter auf light.';
    else if (strat === 'lightDark')
      verdict = 'Eine Zeile pro Token. light-dark() wählt nach dem Farbschema des Elements, data-theme schaltet nur noch color-scheme um. Ohne Attribut entscheidet das System.';
    else if (pageDark)
      verdict = 'Seite und Formularelemente sind dunkel: Tokens und color-scheme zeigen auf dasselbe Schema.';
    else verdict = choice === 'system' ? 'Ohne data-theme gilt die Systemeinstellung, und die meldet gerade hell.' : 'Hell, wie gewählt.';
  }

  return (
    <Playground
      title="Wer bestimmt das Theme?"
      task={
        <p>
          Vier Wege, dasselbe Theme zu bauen. Wähle einen Weg und die Einstellung auf der Seite (<code>data-theme</code>).
          Die Demo misst Hintergrund und Formularfeld. Die Systemeinstellung misst sie nur: Stell dein System auf dunkel,
          um die Fälle mit „System“ zu sehen.
        </p>
      }
      onReset={() => {
        setStrat('attrScheme');
        setChoice('dark');
      }}
      controls={
        <>
          <Select
            label="Weg"
            value={strat}
            options={(Object.keys(STRATS) as Strat[]).map((v) => ({ value: v, label: STRATS[v].label }))}
            onChange={setStrat}
          />
          <Segmented label="Wahl auf der Seite" value={choice} options={CHOICES} onChange={setChoice} />
        </>
      }
      preview={<LivePreview title="Vorschau: Theme-Strategie" html={html} css={fullCss} minHeight={130} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p>
              <strong>
                Seite {pageDark ? 'dunkel' : 'hell'}, Formularfeld {inputDark ? 'dunkel' : 'hell'}.
              </strong>{' '}
              {verdict}
            </p>
            {mismatch && (
              <p className="dtt-warn" role="status">
                Erwartet laut CSS Color Adjust und MQ5: Seite {expPageDark ? 'dunkel' : 'hell'}, Formularfeld{' '}
                {expInputDark ? 'dunkel' : 'hell'}. Dein Browser verhält sich anders.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: stratShownHtml(choice) },
      ]}
      note={
        <>
          „Dunkel“ heißt hier: relative Leuchtdichte des gemessenen <code>background-color</code> unter 0,2. Das Feld
          bekommt seine Farbe aus dem Standardstil des Browsers, der Systemfarben wie <code>Field</code> nutzt. Die
          Vorschau setzt im Grundstil <code>:root {'{'} color-scheme: light {'}'}</code>, wie eine Seite, die sich für
          hell entschieden hat.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wo wird ein Alias aufgelöst?                                                            */
/* ------------------------------------------------------------------------------------------ */

type AliasMode = 'root' | 'direct' | 'rescope';

const ALIAS: Record<AliasMode, { label: string; css: string; darkWorks: boolean }> = {
  root: {
    label: 'Alias nur an :root',
    darkWorks: false,
    css: `:root {
  --surface: #ffffff;
  --text: #1e1226;
  /* Alias, so wie @theme ohne inline */
  --color-surface: var(--surface);
  --color-text: var(--text);
}
.dark-zone {
  --surface: #1a0f22;
  --text: #f6ecf2;
}
.card {
  background: var(--color-surface);
  color: var(--color-text);
}`,
  },
  direct: {
    label: 'Komponente liest die Quelle',
    darkWorks: true,
    css: `:root {
  --surface: #ffffff;
  --text: #1e1226;
  --color-surface: var(--surface);
  --color-text: var(--text);
}
.dark-zone {
  --surface: #1a0f22;
  --text: #f6ecf2;
}
.card {
  /* so wie @theme inline: die Quelle direkt */
  background: var(--surface);
  color: var(--text);
}`,
  },
  rescope: {
    label: 'Alias an jedem Theme-Container',
    darkWorks: true,
    css: `:root {
  --surface: #ffffff;
  --text: #1e1226;
}
.dark-zone {
  --surface: #1a0f22;
  --text: #f6ecf2;
}
/* Alias dort auflösen, wo das Theme wechselt */
:root, .dark-zone {
  --color-surface: var(--surface);
  --color-text: var(--text);
}
.card {
  background: var(--color-surface);
  color: var(--color-text);
}`,
  },
};

const ALIAS_VISUAL = `.card{padding:10px 12px;border-radius:8px;font-size:14px;box-shadow:0 0 0 1px rgba(30,18,38,.25)}
.dark-zone{margin-top:10px;padding:10px;border-radius:10px;background:#3a2148;color:#f6ecf2;font-size:13px}
.dark-zone p{margin:0 0 6px}`;
const ALIAS_HTML = `<div class="card" id="c1">Karte auf der Seite</div><div class="dark-zone"><p>.dark-zone</p><div class="card" id="c2">Karte im dunklen Bereich</div></div>`;
const ALIAS_SHOWN_HTML = `<div class="card">Karte auf der Seite</div>
<div class="dark-zone">
  <p>.dark-zone</p>
  <div class="card">Karte im dunklen Bereich</div>
</div>`;

interface AliasMeasured {
  css: string;
  alias1: string;
  alias2: string;
  bg1: string;
  bg2: string;
}

export function AliasScopePlayground() {
  const [mode, setMode] = useState<AliasMode>('root');
  const [m, setM] = useState<AliasMeasured | null>(null);
  const css = ALIAS[mode].css;
  const fullCss = `${ALIAS_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const c1 = doc.getElementById('c1');
    const c2 = doc.getElementById('c2');
    if (!win || !c1 || !c2) return;
    const s1 = win.getComputedStyle(c1);
    const s2 = win.getComputedStyle(c2);
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      alias1: s1.getPropertyValue('--color-surface'),
      alias2: s2.getPropertyValue('--color-surface'),
      bg1: s1.backgroundColor,
      bg2: s2.backgroundColor,
    });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const darkOk = fresh ? sameRgb(parseRgb(fresh.bg2), hexToRgb(NIGHT)) : false;
  const lightOk = fresh ? sameRgb(parseRgb(fresh.bg1), hexToRgb(WHITE)) : false;
  const mismatch = fresh && (darkOk !== ALIAS[mode].darkWorks || !lightOk);

  const computed: ComputedValue[] = fresh
    ? [
        { label: '--color-surface (Karte 1)', value: show(fresh.alias1) },
        { label: '--color-surface (Karte 2)', value: show(fresh.alias2), hint: 'im dunklen Bereich' },
        { label: 'background-color (Karte 2)', value: fresh.bg2 },
      ]
    : [];

  return (
    <Playground
      title="Wo wird ein Alias aufgelöst?"
      task={
        <p>
          <code>.dark-zone</code> setzt <code>--surface</code> dunkel. Die Karte darin liest aber{' '}
          <code>--color-surface</code>, einen Alias. Vergleiche, wo der Alias definiert ist.
        </p>
      }
      onReset={() => setMode('root')}
      controls={
        <Select
          label="Alias"
          value={mode}
          options={(Object.keys(ALIAS) as AliasMode[]).map((v) => ({ value: v, label: ALIAS[v].label }))}
          onChange={setMode}
        />
      }
      preview={<LivePreview title="Vorschau: Alias und verschachteltes Theme" html={ALIAS_HTML} css={fullCss} minHeight={130} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p>
              <strong>Karte im dunklen Bereich: {darkOk ? 'dunkel' : 'hell'}.</strong>{' '}
              {mode === 'root'
                ? 'Der Alias wird an :root ausgerechnet, mit dem hellen --surface. Vererbt wird dieser fertige Wert, nicht der Verweis. Dass .dark-zone --surface ändert, kommt beim Alias nie an.'
                : mode === 'direct'
                  ? 'Die Karte liest --surface selbst. Das erbt sie von .dark-zone, also gilt der dunkle Wert. Der Alias --color-surface ist an Karte 2 trotzdem noch hell, er wird nur nicht mehr gelesen.'
                  : '.dark-zone rechnet den Alias mit ihrem eigenen --surface neu aus. Kinder erben den dunklen Wert.'}
            </p>
            {mismatch && (
              <p className="dtt-warn" role="status">
                Erwartet laut CSS Variables: Karte 2 {ALIAS[mode].darkWorks ? 'dunkel' : 'hell'}. Dein Browser misst etwas
                anderes.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: ALIAS_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen mit <code>getPropertyValue(&apos;--color-surface&apos;)</code> und <code>background-color</code> in der
          Vorschau. Der Kommentar zu <code>@theme</code> ist eine vereinfachte Entsprechung: So sieht das Prinzip aus, nicht
          die genaue Ausgabe von Tailwind.
        </>
      }
    />
  );
}
