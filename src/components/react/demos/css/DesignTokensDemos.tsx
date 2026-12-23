'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';

// Drei kleine Demos zur Lektion „Design Tokens, Theming und Dark Mode“. Farben und Tokens misst der Browser
// in der Vorschau, den Kontrast rechnet die Demo daraus aus.

type Rgb = readonly [number, number, number];
/** Liest rgb()/rgba() aus getComputedStyle. Andere Formate (z.B. oklch) gibt es hier nicht. */
const parseRgb = (s: string): Rgb | null => {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(s);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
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

/* ---------- 1. Wo wird ein Alias aufgelöst? ---------- */

type AliasMode = 'root' | 'direct' | 'rescope';

const ALIAS: Record<AliasMode, { label: string; css: string }> = {
  root: {
    label: 'Alias nur an :root',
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

const ALIAS_RESULT: Record<AliasMode, ReactNode> = {
  root: (
    <>
      Karte 2 bleibt hell. Der Alias ist an <code>:root</code> schon fertig ausgerechnet, die Karte erbt nur das Ergebnis.
    </>
  ),
  direct: (
    <>
      Karte 2 wird dunkel. Sie liest <code>--surface</code> selbst und erbt den Wert von <code>.dark-zone</code>. Der Alias bleibt
      hell, aber niemand liest ihn mehr.
    </>
  ),
  rescope: (
    <>
      Karte 2 wird dunkel. <code>.dark-zone</code> rechnet den Alias mit dem eigenen <code>--surface</code> neu aus.
    </>
  ),
};

const ALIAS_VISUAL = `body{padding:12px;font-size:14px}
.card{padding:8px 12px;border-radius:8px;box-shadow:0 0 0 1px rgba(30,18,38,.25)}
.dark-zone{margin-top:10px;padding:6px 10px 10px;border-radius:10px;background:#3a2148;color:#f6ecf2}
.dark-zone p{margin:0 0 4px;font-size:13px}`;
const ALIAS_HTML = `<div class="card">Karte 1</div>
<div class="dark-zone">
  <p>.dark-zone</p>
  <div class="card">Karte 2</div>
</div>`;

export function AliasScopeDemo() {
  const [mode, setMode] = useState<AliasMode>('root');
  const [m, setM] = useState<{ alias1: string; alias2: string } | null>(null);
  const css = ALIAS[mode].css;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const [c1, c2] = Array.from(doc.querySelectorAll('.card'));
    if (!win || !c1 || !c2) return;
    setM({
      alias1: win.getComputedStyle(c1).getPropertyValue('--color-surface'),
      alias2: win.getComputedStyle(c2).getPropertyValue('--color-surface'),
    });
  }, []);

  return (
    <MiniPlayground
      title="Wo wird ein Alias aufgelöst?"
      task={
        <>
          <code>.dark-zone</code> setzt <code>--surface</code> dunkel. Bei welcher Lösung wird auch Karte 2 dunkel?
        </>
      }
      onReset={() => setMode('root')}
      controls={
        <Select
          label="Lösung"
          value={mode}
          options={(Object.keys(ALIAS) as AliasMode[]).map((v) => ({ value: v, label: ALIAS[v].label }))}
          onChange={setMode}
        />
      }
      result={ALIAS_RESULT[mode]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Karte auf der Seite und Karte im dunklen Bereich" html={ALIAS_HTML} css={`${ALIAS_VISUAL}\n${css}`} minHeight={150} onRender={onRender} />
      <Facts
        items={[
          { label: 'Alias an Karte 1', value: show(m?.alias1) },
          { label: 'Alias an Karte 2', value: show(m?.alias2) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Token-Ebenen und Kontrast ---------- */

type DarkStep = '300' | '600';

const layerCss = (darkStep: DarkStep, shortcut: boolean) => `/* 1. Primitive */
:root {
  --white: #ffffff;
  --night-900: #1a0f22;
  --plum-900: #1e1226;
  --plum-50: #f6ecf2;
  --magenta-600: #c21366;
  --magenta-300: #ff8ab8;
}

/* 2. Semantisch, je Theme */
[data-theme="light"] {
  --color-surface: var(--white);
  --color-text: var(--plum-900);
  --color-accent: var(--magenta-600);
  --color-on-accent: var(--white);
}
[data-theme="dark"] {
  --color-surface: var(--night-900);
  --color-text: var(--plum-50);
  --color-accent: var(--magenta-${darkStep});
  --color-on-accent: var(--night-900);
}

/* 3. Komponente */
.button {
  --button-bg: var(${shortcut ? '--magenta-600' : '--color-accent'});
  --button-text: var(${shortcut ? '--white' : '--color-on-accent'});
  background: var(--button-bg);
  color: var(--button-text);
}

.card {
  background: var(--color-surface);
  color: var(--color-text);
}
.accent {
  color: var(--color-accent);
}`;

const LAYER_VISUAL = `body{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;font-size:14px}
.card{padding:8px 12px;border-radius:10px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.card p{margin:0 0 6px;line-height:1.4}
.button{display:inline-block;padding:4px 10px;border-radius:8px;font-weight:600}`;
const layerCard = (theme: 'light' | 'dark', label: string) => `<div class="card" data-theme="${theme}">
  <p>${label}<br><strong class="accent">Akzent</strong></p>
  <span class="button">Button</span>
</div>`;
const LAYER_HTML = `${layerCard('light', 'Hell')}\n${layerCard('dark', 'Dunkel')}`;

interface ThemeMeasure {
  buttonToken: string;
  text: number;
  accent: number;
  button: number;
}

function measureTheme(doc: Document, theme: 'light' | 'dark'): ThemeMeasure | null {
  const win = doc.defaultView;
  const c = doc.querySelector(`.card[data-theme="${theme}"]`);
  const a = c?.querySelector('.accent');
  const b = c?.querySelector('.button');
  if (!win || !c || !a || !b) return null;
  const cs = win.getComputedStyle(c);
  const bs = win.getComputedStyle(b);
  const surface = parseRgb(cs.backgroundColor);
  const text = parseRgb(cs.color);
  const accent = parseRgb(win.getComputedStyle(a).color);
  const buttonBg = parseRgb(bs.backgroundColor);
  const buttonText = parseRgb(bs.color);
  if (!surface || !text || !accent || !buttonBg || !buttonText) return null;
  return {
    buttonToken: bs.getPropertyValue('--button-bg'),
    text: contrast(text, surface),
    accent: contrast(accent, surface),
    button: contrast(buttonText, buttonBg),
  };
}

const ratioFact = (label: string, r: number | undefined): Fact =>
  r === undefined
    ? { label, value: '…' }
    : { label, value: `${fmtRatio(r)} ${r >= 4.5 ? 'reicht' : 'zu wenig'}`, tone: r >= 4.5 ? 'good' : 'bad' };

export function TokenLayersDemo() {
  const [darkStep, setDarkStep] = useState<DarkStep>('600');
  const [shortcut, setShortcut] = useState(false);
  const [m, setM] = useState<{ light: ThemeMeasure; dark: ThemeMeasure } | null>(null);
  const css = layerCss(darkStep, shortcut);

  const onRender = useCallback((doc: Document) => {
    const light = measureTheme(doc, 'light');
    const dark = measureTheme(doc, 'dark');
    if (light && dark) setM({ light, dark });
  }, []);

  let result: ReactNode;
  if (shortcut)
    result = (
      <>
        Der Button ignoriert das Theme. Ändert sich <code>--color-accent</code>, merkt er nichts davon.
      </>
    );
  else if (darkStep === '600') result = 'Dieselbe Farbe in beiden Themes: Auf dunklem Grund reicht der Kontrast nicht.';
  else result = 'Dunkel hat eine eigene, hellere Stufe. Text und Button sind gut lesbar.';

  return (
    <MiniPlayground
      title="Token-Ebenen und Kontrast"
      task="Finde die passende Akzentfarbe für dunkel. Verbinde danach den Button direkt."
      onReset={() => {
        setDarkStep('600');
        setShortcut(false);
      }}
      controls={
        <>
          <Segmented
            label="--color-accent im dunklen Theme"
            value={darkStep}
            options={[
              { value: '600', label: 'magenta-600' },
              { value: '300', label: 'magenta-300' },
            ]}
            onChange={setDarkStep}
          />
          <Toggle label="Button direkt an --magenta-600" checked={shortcut} onChange={setShortcut} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Messwerte',
          content: (
            <>
              <Facts
                items={[
                  { label: '--button-bg, hell', value: show(m?.light.buttonToken) },
                  { label: '--button-bg, dunkel', value: show(m?.dark.buttonToken) },
                  ratioFact('Text auf Fläche, hell', m?.light.text),
                  ratioFact('Text auf Fläche, dunkel', m?.dark.text),
                  ratioFact('Button-Text, hell', m?.light.button),
                ]}
              />
              <p>Der Kontrast ist aus den gemessenen Farben berechnet. Für Text gilt mindestens 4,5:1.</p>
            </>
          ),
        },
        { label: 'Code', content: <MiniCode lang="css" code={css} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte im hellen und im dunklen Theme" html={LAYER_HTML} css={`${LAYER_VISUAL}\n${css}`} minHeight={100} onRender={onRender} />
      <Facts
        items={[
          ratioFact('Akzent-Text, hell', m?.light.accent),
          ratioFact('Akzent-Text, dunkel', m?.dark.accent),
          ratioFact('Button-Text, dunkel', m?.dark.button),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Wer bestimmt das Theme? ---------- */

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

const STRAT_VISUAL = `body{padding:8px}
.page{display:grid;gap:4px;padding:8px 14px;border-radius:10px;font-size:14px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.page p{margin:0}
.page input[type="text"]{box-sizing:border-box;width:100%;max-width:220px;padding:4px 6px;font:inherit}`;

const stratHtml = (choice: Choice) => `<div class="page"${choice === 'system' ? '' : ` data-theme="${choice}"`}>
  <p>Text der Seite</p>
  <input type="text" value="Eingabefeld" aria-label="Beispielfeld">
  <label><input type="checkbox" checked=""> Checkbox</label>
</div>`;

const isDark = (s: string) => {
  const c = parseRgb(s);
  return c ? luminance(c) < 0.2 : false;
};

interface StratMeasured {
  systemDark: boolean;
  scheme: string;
  pageDark: boolean;
  inputDark: boolean;
}

function stratResult(strat: Strat, choice: Choice, m: StratMeasured): ReactNode {
  if (strat === 'media' && choice !== 'system')
    return (
      <>
        Die Wahl wirkt nicht. Das CSS fragt nur das System, keine Regel liest <code>data-theme</code>.
      </>
    );
  if (m.pageDark && !m.inputDark)
    return (
      <>
        Die Seite ist dunkel, das Feld bleibt hell. Der Browser kennt deine Tokens nicht, er schaut auf <code>color-scheme</code>.
      </>
    );
  if (choice === 'system') return `Ohne Wahl entscheidet das System. Es meldet gerade ${m.systemDark ? 'dunkel' : 'hell'}.`;
  if (strat === 'lightDark')
    return (
      <>
        <code>data-theme</code> schaltet nur <code>color-scheme</code> um. <code>light-dark()</code> wählt dazu die passende Farbe.
      </>
    );
  return m.pageDark ? 'Seite und Feld sind dunkel. Tokens und color-scheme passen zusammen.' : 'Seite und Feld sind hell, wie gewählt.';
}

export function ThemeStrategyDemo() {
  const [strat, setStrat] = useState<Strat>('attr');
  const [choice, setChoice] = useState<Choice>('dark');
  const [m, setM] = useState<StratMeasured | null>(null);
  const [frameWin, setFrameWin] = useState<Window | null>(null);
  const docRef = useRef<Document | null>(null);
  const css = STRATS[strat].css;
  const html = stratHtml(choice);

  const measure = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const page = doc.querySelector('.page');
    const input = doc.querySelector('input[type="text"]');
    if (!win || !page || !input) return;
    const ps = win.getComputedStyle(page);
    setM({
      systemDark: win.matchMedia('(prefers-color-scheme: dark)').matches,
      scheme: ps.colorScheme,
      pageDark: isDark(ps.backgroundColor),
      inputDark: isDark(win.getComputedStyle(input).backgroundColor),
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

  return (
    <MiniPlayground
      title="Wer bestimmt das Theme?"
      task="Gewählt ist „Dunkel“. Bei welchem Weg wird auch das Eingabefeld dunkel?"
      onReset={() => {
        setStrat('attr');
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
          <Segmented
            label="Wahl auf der Seite"
            value={choice}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Hell' },
              { value: 'dark', label: 'Dunkel' },
            ]}
            onChange={setChoice}
          />
        </>
      }
      result={m ? stratResult(strat, choice, m) : 'Wird gemessen, sobald die Vorschau geladen ist.'}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <p>
                In der Vorschau steht <code>.page</code> für <code>&lt;html&gt;</code>. Die Vorschau selbst ist auf <code>color-scheme: light</code>{' '}
                gestellt.
              </p>
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Seite mit Eingabefeld und Checkbox" html={html} css={`${STRAT_VISUAL}\n${css}`} minHeight={110} onRender={onRender} />
      <Facts
        items={[
          { label: 'Das System meldet', value: m ? (m.systemDark ? 'dunkel' : 'hell') : '…' },
          { label: 'color-scheme von .page', value: m?.scheme ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}
