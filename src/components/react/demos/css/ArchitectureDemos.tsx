'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';
import { compareSpec, formatSpec, specificity } from './specificity';

/*
 * Drei kleine Demos zur Lektion „Architekturentscheidungen begründen“.
 * Jede schickt eine Änderung an ein vereinfachtes App-Modell und misst mit getComputedStyle, was ankommt.
 * CSS Modules und Angular Emulated sind feste Beispielausgaben, kein echter Build.
 */

const LIGHT = { surface: '#ffffff', text: '#1e1226', accent: '#c21366', 'on-accent': '#ffffff' } as const;
type TokenName = keyof typeof LIGHT;
const DARK: Record<TokenName, string> = { surface: '#241a2b', text: '#f4eef7', accent: '#ff8cc6', 'on-accent': '#1e1226' };
const TOKEN_NAMES = Object.keys(LIGHT) as TokenName[];

const LEGACY_TITLE = '#333333';
const LEGACY_CARD = '#f4f4f4';
const VENDOR_ACCENT = '#2f6fde';
const VENDOR_TITLE = '#b00020';
const GREEN = '#17703f';

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

const tokenBlock = (sel: string, values: Record<TokenName, string>) =>
  `${sel} {\n${TOKEN_NAMES.map((k) => `  --${k}: ${values[k]};`).join('\n')}\n}`;

const wrap = (layer: string | null, body: string) => (layer ? `@layer ${layer} {\n${body.replace(/^(?=.)/gm, '  ')}\n}` : body);

/* ---------- Die Karte in fünf Schreibweisen ---------- */

type Scoping = 'global' | 'bem' | 'modules' | 'angular' | 'shadow';
const SCOPING_OPTIONS: { value: Scoping; label: string }[] = [
  { value: 'global', label: 'globale Klassen (.title)' },
  { value: 'bem', label: 'BEM (.card__title)' },
  { value: 'modules', label: 'CSS Modules (Beispiel)' },
  { value: 'angular', label: 'Angular Emulated (Beispiel)' },
  { value: 'shadow', label: 'Shadow DOM' },
];

type Part = 'card' | 'title' | 'button';
const NG = '_ngcontent-ng-c4187';
const PLAIN: Record<Part, string> = { card: 'card', title: 'title', button: 'button' };
const NAMES: Record<Scoping, Record<Part, string>> = {
  global: PLAIN,
  bem: { card: 'card', title: 'card__title', button: 'card__button' },
  // Muster „Hash, Unterstrich, Name“ (Beispielausgabe, vereinfacht)
  modules: { card: 'x7Kq2a_card', title: 'x7Kq2a_title', button: 'x7Kq2a_button' },
  angular: PLAIN,
  shadow: PLAIN,
};
const partSel = (s: Scoping, part: Part) => `.${NAMES[s][part]}${s === 'angular' ? `[${NG}]` : ''}`;

function componentCss(s: Scoping, fixed = false): string {
  const v = (name: TokenName) => (fixed ? LIGHT[name] : `var(--${name})`);
  return `${partSel(s, 'card')} {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid #b79fc4;
  border-radius: 12px;
  background: ${v('surface')};
}
${partSel(s, 'title')} {
  margin: 0;
  font-size: 20px;
  color: ${v('text')};
}
${partSel(s, 'button')} {
  padding: 8px 14px;
  border: 0;
  border-radius: 8px;
  font: inherit;
  background: ${v('accent')};
  color: ${v('on-accent')};
}`;
}

function cardHtml(s: Scoping): string {
  const n = NAMES[s];
  const a = s === 'angular' ? ` ${NG}` : '';
  return `<article${a} class="${n.card}">
  <h3${a} class="${n.title}">Plus</h3>
  <button${a} type="button" class="${n.button}"${s === 'shadow' ? ' part="button"' : ''}>Wählen</button>
</article>`;
}

const cardInPage = (s: Scoping) => (s === 'shadow' ? '<app-card></app-card>' : cardHtml(s));

/** HTML zum Anzeigen: Shadow DOM als Declarative Shadow DOM geschrieben */
const cardShown = (s: Scoping) =>
  s === 'shadow'
    ? `<app-card>\n  <template shadowrootmode="open">\n    <style>/* card.css */</style>\n${cardHtml(s).replace(/^/gm, '    ')}\n  </template>\n</app-card>`
    : cardHtml(s);

/**
 * Sucht Titel und Button der Karte. Die Vorschau setzt HTML per innerHTML ein, dabei entsteht kein Shadow DOM.
 * Deshalb hängt diese Seite den Shadow Root mit festem Inhalt selbst an.
 */
function cardParts(doc: Document, s: Scoping) {
  let root: ParentNode = doc;
  if (s === 'shadow') {
    const host = doc.querySelector('app-card');
    if (!host) return null;
    if (!host.shadowRoot) {
      host.attachShadow({ mode: 'open' }).innerHTML = `<style>:host { display: block; }\n${componentCss('shadow')}</style>${cardHtml('shadow')}`;
    }
    root = host.shadowRoot!;
  }
  const title = root.querySelector(`.${NAMES[s].card} .${NAMES[s].title}`);
  const button = root.querySelector(`.${NAMES[s].button}`);
  return title && button ? { title, button } : null;
}

/* ---------- 1. Dunkles Theme ---------- */

const LEGACY_CSS = `#app h3 {
  color: ${LEGACY_TITLE};
}
.card {
  background: ${LEGACY_CARD};
}
button {
  text-transform: uppercase;
}`;

const THEME_HTML = `<div id="app" data-theme="dark">
${cardHtml('bem').replace(/^/gm, '  ')}
</div>`;

type Colors = 'fixed' | 'custom';
const COLOR_OPTIONS = [
  { value: 'fixed' as const, label: 'feste Werte' },
  { value: 'custom' as const, label: 'Custom Properties' },
];

function themeFact(label: string, value: string | undefined, dark: string): Fact {
  if (!value) return { label, value: '…' };
  if (value === hexToRgb(dark)) return { label, value: 'übernimmt das Theme', tone: 'good' };
  const legacy = value === hexToRgb(LEGACY_CARD) || value === hexToRgb(LEGACY_TITLE);
  return { label, value: legacy ? 'legacy.css gewinnt' : 'bleibt hell', tone: 'bad' };
}

export function ArchThemeDemo() {
  const [colors, setColors] = useState<Colors>('custom');
  const [layers, setLayers] = useState(false);
  const [legacyLast, setLegacyLast] = useState(true);
  const [m, setM] = useState<{ card: string; title: string; button: string } | null>(null);

  const L = (name: string) => (layers ? name : null);
  const legacy = `/* legacy.css */\n${wrap(L('legacy'), LEGACY_CSS)}`;
  const card = `/* card.css */\n${wrap(L('components'), componentCss('bem', colors === 'fixed'))}`;
  const css = [
    ...(layers ? ['@layer legacy, base, components;'] : []),
    `/* tokens.css */\n${wrap(L('base'), `${tokenBlock(':root', LIGHT)}\n${tokenBlock('[data-theme="dark"]', DARK)}`)}`,
    ...(legacyLast ? [card, legacy] : [legacy, card]),
  ].join('\n\n');

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const parts = cardParts(doc, 'bem');
    const box = doc.querySelector('.card');
    if (!win || !parts || !box) return;
    setM({
      card: win.getComputedStyle(box).backgroundColor,
      title: win.getComputedStyle(parts.title).color,
      button: win.getComputedStyle(parts.button).backgroundColor,
    });
  }, []);

  let result: ReactNode;
  if (colors === 'fixed') {
    result = 'Feste Farben erreicht das Theme nicht. Auch Sass-Variablen sind im Browser nur feste Werte.';
  } else if (layers) {
    result = 'legacy.css verliert jeden Konflikt. Die Großbuchstaben im Button bleiben, denn nur legacy.css setzt sie.';
  } else if (legacyLast) {
    result = (
      <>
        <code>.card</code> aus legacy.css steht später und gewinnt. <code>#app h3</code> gewinnt durch die ID.
      </>
    );
  } else {
    result = (
      <>
        Eure <code>.card</code>-Regel steht jetzt später und gewinnt. Gegen die ID in <code>#app h3</code> hilft das nicht.
      </>
    );
  }

  return (
    <MiniPlayground
      title="Kommt das dunkle Theme an?"
      task="Das Theme ist an. Bring alle drei Teile dazu, es zu übernehmen."
      onReset={() => {
        setColors('custom');
        setLayers(false);
        setLegacyLast(true);
      }}
      controls={
        <>
          <Segmented label="Farben in card.css" value={colors} options={COLOR_OPTIONS} onChange={setColors} />
          <Toggle label="Cascade Layers" checked={layers} onChange={setLayers} />
          <Toggle label="legacy.css lädt nach card.css" checked={legacyLast} onChange={setLegacyLast} />
        </>
      }
      result={result}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={css} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={THEME_HTML} /> },
      ]}
    >
      <div data-a11y-demo="bad">
        <LivePreview title="Vorschau: Karte mit dunklem Theme" html={THEME_HTML} css={`body{padding:10px}\n${css}`} minHeight={80} onRender={onRender} />
      </div>
      <Facts
        items={[
          themeFact('Karte', m?.card, DARK.surface),
          themeFact('Titel', m?.title, DARK.text),
          themeFact('Button', m?.button, DARK.accent),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Fremd-CSS ---------- */

const VENDOR_CSS = `:root {
  --accent: ${VENDOR_ACCENT}; /* gleicher Name wie euer Token */
}
.title {
  color: ${VENDOR_TITLE};
  font-style: italic;
}`;

const DP_HTML = `<div class="dp">
  <h3 class="title">Datum wählen</h3>
</div>`;

/** Nur Anordnung. Setzt keine der gemessenen Eigenschaften. */
const FRAME_CSS = `body {
  padding: 10px;
}
h3 {
  margin: 0;
}
.dp {
  margin-top: 10px;
  padding: 8px 12px;
  border: 1px dashed #5b7fc0;
}`;

interface VendorMeasure {
  key: string;
  titleColor: boolean;
  titleItalic: boolean;
  button: boolean;
  widget: boolean;
}

export function ArchVendorDemo() {
  const [scoping, setScoping] = useState<Scoping>('global');
  const [layers, setLayers] = useState(false);
  const [raw, setRaw] = useState<VendorMeasure | null>(null);

  const key = `${scoping}-${layers}`;
  const m = raw?.key === key ? raw : null;
  const L = (name: string) => (layers ? name : null);
  const order = layers ? '@layer vendor, base, components;\n\n' : '';
  const base = wrap(L('base'), tokenBlock(':root', LIGHT));
  const comp = wrap(L('components'), componentCss(scoping));
  const vendor = wrap(L('vendor'), VENDOR_CSS);
  // Die Dateien stehen als einzelne <style>-Elemente in der Vorschau. So lassen sie sich beim Messen abschalten.
  const html = `<style>${order}${base}</style>
${scoping === 'shadow' ? '' : `<style data-file="card">${comp}</style>\n`}<style data-file="vendor">${vendor}</style>
<div data-state="${key}">
${cardInPage(scoping)}
${DP_HTML}
</div>`;
  const shownCss = `${order}/* tokens.css */\n${base}\n\n/* card.css${scoping === 'shadow' ? ', liegt im Shadow Root' : ''} */\n${
    scoping === 'shadow' ? componentCss('shadow') : comp
  }\n\n/* datepicker.css */\n${vendor}`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      if (!win || !doc.querySelector(`[data-state="${key}"]`)) return;
      const parts = cardParts(doc, scoping);
      const widget = doc.querySelector('.dp > h3');
      if (!parts || !widget) return;
      const read = () => {
        const t = win.getComputedStyle(parts.title);
        const w = win.getComputedStyle(widget);
        return { color: t.color, style: t.fontStyle, button: win.getComputedStyle(parts.button).backgroundColor, widget: `${w.color} ${w.fontSize}` };
      };
      /** Misst einmal ohne eine Datei und schaltet sie danach wieder ein */
      const without = (file: string) => {
        const el = doc.querySelector(`style[data-file="${file}"]`);
        el?.setAttribute('media', 'not all');
        const r = read();
        el?.removeAttribute('media');
        return r;
      };
      const now = read();
      const noVendor = without('vendor');
      const noCard = without('card');
      const next: VendorMeasure = {
        key,
        titleColor: now.color !== noVendor.color,
        titleItalic: now.style !== noVendor.style,
        button: now.button !== noVendor.button,
        widget: now.widget !== noCard.widget,
      };
      setRaw((cur) => (JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
    },
    [key, scoping],
  );

  const accent = layers ? (
    <>
      Euer <code>--accent</code> gewinnt durch den Layer.
    </>
  ) : (
    <>
      Das fremde <code>--accent</code> kommt an.
    </>
  );
  const noTitle = (
    <>
      Die Karte hat keine Klasse <code>.title</code>. {accent}
    </>
  );
  const VENDOR_RESULT: Record<Scoping, ReactNode> = {
    global: layers ? (
      'Eure Werte gewinnen. Kursiv setzt nur datepicker.css, deshalb bleibt es.'
    ) : (
      <>
        <code>.title</code> und <code>--accent</code> gibt es in beiden Dateien. Das trifft beide Seiten.
      </>
    ),
    bem: noTitle,
    modules: noTitle,
    angular: (
      <>
        <code>.title</code> steht noch am Element, deshalb wirkt kursiv. {accent}
      </>
    ),
    shadow: <>Fremde Selektoren kommen nicht hinein. {accent}</>,
  };

  const titleText = m && ([m.titleColor && 'rot', m.titleItalic && 'kursiv'].filter(Boolean).join(', ') || 'unverändert');
  const f = (label: string, text: string | null, bad: boolean | undefined): Fact => ({
    label,
    value: text ?? '…',
    tone: bad === undefined ? undefined : bad ? 'bad' : 'good',
  });

  return (
    <MiniPlayground
      title="datepicker.css kommt dazu"
      task="Was ändert das fremde CSS an eurer Karte?"
      onReset={() => {
        setScoping('global');
        setLayers(false);
      }}
      controls={
        <>
          <Select label="Klassen der Karte" value={scoping} options={SCOPING_OPTIONS} onChange={setScoping} />
          <Toggle label="Cascade Layers" checked={layers} onChange={setLayers} />
        </>
      }
      result={
        VENDOR_RESULT[scoping]
      }
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={shownCss} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={`${cardShown(scoping)}\n${DP_HTML}`} /> },
      ]}
    >
      <LivePreview title="Vorschau: eure Karte und darunter der fremde Datepicker" html={html} css={FRAME_CSS} minHeight={120} onRender={onRender} />
      <Facts
        items={[
          f('Titel eurer Karte', titleText, m ? m.titleColor || m.titleItalic : undefined),
          f('Button eurer Karte', m && (m.button ? 'blau statt pink' : 'unverändert'), m?.button),
          f('Titel im Datepicker', m && (m.widget ? 'verändert' : 'unverändert'), m?.widget),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Von außen überschreiben ---------- */

type Way = 'type' | 'public' | 'id' | 'important' | 'token';

/** Öffentlicher Name des Buttons. null: Der Name ist gehasht. */
const PUBLIC_SEL: Record<Scoping, string | null> = {
  global: '.promo .button',
  bem: '.promo .card__button',
  modules: null,
  angular: '.promo .button',
  shadow: '.promo app-card::part(button)',
};

const waySel = (w: Way, s: Scoping): string | null =>
  w === 'public' ? PUBLIC_SEL[s] : w === 'id' ? '#promo button' : w === 'token' ? '.promo' : '.promo button';

export function ArchOverrideDemo() {
  const [scoping, setScoping] = useState<Scoping>('angular');
  const [way, setWay] = useState<Way>('type');
  const [layers, setLayers] = useState(false);
  const [green, setGreen] = useState<boolean | null>(null);

  const shadow = scoping === 'shadow';
  const sel = waySel(way, scoping);
  const decl = way === 'token' ? `--accent: ${GREEN}` : `background: ${GREEN}${way === 'important' ? ' !important' : ''}`;
  const L = (name: string) => (layers ? name : null);
  const order = layers ? '@layer base, components, page;\n\n' : '';
  const base = wrap(L('base'), tokenBlock(':root', LIGHT));
  const comp = wrap(shadow ? null : L('components'), componentCss(scoping));
  const page = sel ? wrap(L('page'), `${sel} {\n  ${decl};\n}`) : '/* nicht schreibbar: Der Klassenname ist gehasht */';
  const css = `${order}${base}\n\n${shadow ? '' : comp}\n\n${page}`;
  const shownCss = `${order}/* tokens.css */\n${base}\n\n/* card.css${shadow ? ', liegt im Shadow Root' : ''} */\n${comp}\n\n/* page.css */\n${page}`;
  const html = `<section id="promo" class="promo">
${cardInPage(scoping)}
</section>`;
  const shownHtml = `<section id="promo" class="promo">\n${cardShown(scoping).replace(/^/gm, '  ')}\n</section>`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const parts = cardParts(doc, scoping);
      if (win && parts) setGreen(win.getComputedStyle(parts.button).backgroundColor === hexToRgb(GREEN));
    },
    [scoping],
  );

  const wayOptions: { value: Way; label: string }[] = [
    { value: 'type', label: '.promo button' },
    { value: 'public', label: PUBLIC_SEL[scoping] ?? 'Klasse des Buttons (gehasht)' },
    { value: 'id', label: '#promo button' },
    { value: 'important', label: '.promo button mit !important' },
    { value: 'token', label: '.promo { --accent: … }' },
  ];

  const compSpec = specificity(partSel(scoping, 'button'));
  const pageSpec = sel ? specificity(sel) : null;
  const cmp = pageSpec ? compareSpec(pageSpec, compSpec) : 0;

  let result: ReactNode;
  if (!sel) result = 'Diese Regel kannst du nicht verlässlich schreiben. Der Klassenname ist gehasht und kann sich mit jedem Build ändern.';
  else if (way === 'token')
    result = (
      <>
        Der Button liest <code>var(--accent)</code>. Der neue Wert wird vererbt, auch in Shadow DOM.
      </>
    );
  else if (shadow)
    result =
      way === 'public'
        ? 'Die Komponente gibt den Button mit part="button" frei. Das ist ihre Schnittstelle nach außen.'
        : 'Der Selektor findet den Button nicht. Er liegt im Shadow Root, auch !important hilft nicht.';
  else if (way === 'important') result = '!important schlägt die normale Regel der Komponente, egal wie spezifisch sie ist.';
  else if (layers) result = 'Der Layer page steht nach components. Er gewinnt, und die Spezifität zählt nicht mehr.';
  else if (cmp < 0) result = 'Der Selektor trifft den Button, ist aber schwächer. Das Attribut von Angular zählt wie eine Klasse.';
  else if (cmp === 0) result = 'Beide Regeln sind gleich stark. page.css steht später und gewinnt.';
  else result = 'Der Selektor der Seite ist spezifischer und gewinnt.';

  const viaCascade = way !== 'token' && !shadow && pageSpec;

  return (
    <MiniPlayground
      title="Färbe den Button von außen grün"
      task="Du darfst nur page.css ändern."
      onReset={() => {
        setScoping('angular');
        setWay('type');
        setLayers(false);
      }}
      controls={
        <>
          <Select label="Klassen der Karte" value={scoping} options={SCOPING_OPTIONS} onChange={setScoping} />
          <Select label="Regel in page.css" value={way} options={wayOptions} onChange={setWay} />
          <Toggle label="Cascade Layers" checked={layers} onChange={setLayers} />
        </>
      }
      result={result}
      details={[
        { label: 'CSS', content: <MiniCode lang="css" code={shownCss} /> },
        { label: 'HTML', content: <MiniCode lang="html" code={shownHtml} /> },
      ]}
    >
      <LivePreview title="Vorschau: Karte im Bereich .promo" html={html} css={`body{padding:10px}\n${css}`} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: 'Button ist grün (gemessen)', value: green === null ? '…' : green ? 'ja' : 'nein', tone: green === null ? undefined : green ? 'good' : 'bad' },
          { label: 'Spezifität (Seite : Karte)', value: viaCascade ? `${formatSpec(pageSpec)} : ${formatSpec(compSpec)}` : 'kein Vergleich' },
        ]}
      />
    </MiniPlayground>
  );
}
