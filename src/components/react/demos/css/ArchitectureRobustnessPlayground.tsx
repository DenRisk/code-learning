'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { compareSpec, formatSpec, specificity, type Spec } from './SpecificityPlayground';
import '../../../../styles/demos/css-architektur.css';

/*
 * Lektion „Architekturentscheidungen begründen“: Wie robust ist eine CSS-Architektur?
 * Ein vereinfachtes Modell einer App (zwei Karten, ein Fremd-Widget, drei Regeln Legacy-CSS).
 * Die Besucherin kombiniert Layer, Scoping, Token-Ansatz und Position des Legacy-CSS.
 * Danach misst der Playground mit getComputedStyle in der Vorschau, was feste Änderungsanfragen bewirken:
 * dunkles Theme, Fremd-CSS, Überschreiben einer Komponente auf einer Seite.
 * Gemessen wird, indem die Seite die <style>-Elemente in der Vorschau einzeln über das media-Attribut
 * ein- und ausschaltet und danach zurücksetzt. Alles CSS stammt aus festen Bausteinen dieser Datei.
 */

type Scoping = 'global' | 'bem' | 'modules' | 'angular' | 'shadow';
type Tokens = 'fixed' | 'sass' | 'custom';
type LegacyPos = 'before' | 'after';
type View = 'draft' | 'base' | 'theme' | 'vendor' | 'override';

interface State {
  layers: boolean;
  scoping: Scoping;
  tokens: Tokens;
  legacyPos: LegacyPos;
  view: View;
}

const START: State = { layers: false, scoping: 'bem', tokens: 'fixed', legacyPos: 'after', view: 'base' };

const LIGHT = {
  page: '#f6f2f8',
  surface: '#ffffff',
  text: '#1e1226',
  muted: '#5b4a63',
  border: '#d9c6e2',
  accent: '#c21366',
  'on-accent': '#ffffff',
} as const;
const DARK: Record<TokenName, string> = {
  page: '#120c16',
  surface: '#241a2b',
  text: '#f4eef7',
  muted: '#c9b8d3',
  border: '#4a3a55',
  accent: '#ff8cc6',
  'on-accent': '#1e1226',
};
type TokenName = keyof typeof LIGHT;

const LEGACY_TITLE = '#333333';
const LEGACY_CARD = '#f4f4f4';
const VENDOR_ACCENT = '#2f6fde';
const VENDOR_TITLE = '#b00020';
const GREEN = '#17703f';

/* ------------------------------------------------------------------ Namen je Scoping */

interface Names {
  card: string;
  title: string;
  text: string;
  button: string;
}

const NG = '_ngcontent-ng-c4187';
const NG_HOST = '_nghost-ng-c4187';

const NAMES: Record<Scoping, Names> = {
  global: { card: 'card', title: 'title', text: 'text', button: 'button' },
  bem: { card: 'card', title: 'card__title', text: 'card__text', button: 'card__button' },
  // Muster „Hash, Unterstrich, Name“ wie bei Lightning CSS (Beispielausgabe, vereinfacht)
  modules: { card: 'x7Kq2a_card', title: 'x7Kq2a_title', text: 'x7Kq2a_text', button: 'x7Kq2a_button' },
  angular: { card: 'card', title: 'title', text: 'text', button: 'button' },
  shadow: { card: 'card', title: 'title', text: 'text', button: 'button' },
};

const SCOPING_OPTIONS: { value: Scoping; label: string }[] = [
  { value: 'global', label: 'Globale Klassen ohne Konvention (.title)' },
  { value: 'bem', label: 'BEM (.card__title)' },
  { value: 'modules', label: 'CSS Modules (Beispielausgabe)' },
  { value: 'angular', label: 'Angular Emulated (Beispielausgabe)' },
  { value: 'shadow', label: 'Shadow DOM' },
];

const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: 'draft', label: 'Entwurf (ohne legacy.css)' },
  { value: 'base', label: 'Ausgangslage (mit legacy.css)' },
  { value: 'theme', label: '+ dunkles Theme' },
  { value: 'vendor', label: '+ datepicker.css' },
  { value: 'override', label: '+ kleinste wirksame Überschreibung' },
];

/** Selektor eines Teils der Karte im Komponenten-CSS (außerhalb des Shadow DOM) */
const partSel = (s: Scoping, part: keyof Names) => (s === 'angular' ? `.${NAMES[s][part]}[${NG}]` : `.${NAMES[s][part]}`);

const val = (t: Tokens, name: TokenName) => (t === 'custom' ? `var(--${name})` : LIGHT[name]);

/* ------------------------------------------------------------------ CSS-Bausteine */

function componentCss(s: State, inShadow: boolean): string {
  const t = s.tokens;
  const S = (p: keyof Names) => (inShadow ? `.${NAMES.shadow[p]}` : partSel(s.scoping, p));
  const rules: string[] = [];
  if (inShadow) rules.push(':host {\n  display: block;\n}');
  if (!inShadow && s.scoping === 'angular') rules.push(`[${NG_HOST}] {\n  display: block;\n}`);
  rules.push(
    `${S('card')} {\n  background: ${val(t, 'surface')};\n  color: ${val(t, 'text')};\n  border: 1px solid ${val(t, 'border')};\n  border-radius: 12px;\n  padding: 14px 16px;\n}`,
    `${S('title')} {\n  margin: 0 0 4px;\n  font-size: 1.125rem;\n  color: ${val(t, 'text')};\n}`,
    `${S('text')} {\n  margin: 0 0 12px;\n  color: ${val(t, 'muted')};\n}`,
    `${S('button')} {\n  min-height: 44px;\n  padding: 8px 16px;\n  border: 0;\n  border-radius: 8px;\n  background: ${val(t, 'accent')};\n  color: ${val(t, 'on-accent')};\n  font: inherit;\n  font-weight: 600;\n}`,
  );
  return rules.join('\n');
}

function baseCss(t: Tokens): string {
  const tokens =
    t === 'custom'
      ? `:root {\n${(Object.keys(LIGHT) as TokenName[]).map((k) => `  --${k}: ${LIGHT[k]};`).join('\n')}\n}\n`
      : '';
  return `${tokens}.app {\n  background: ${val(t, 'page')};\n  color: ${val(t, 'text')};\n}`;
}

const LEGACY_CSS = `#app h3 {\n  color: ${LEGACY_TITLE};\n}\n.card {\n  background: ${LEGACY_CARD};\n}\nbutton {\n  text-transform: uppercase;\n}`;

const VENDOR_CSS = `:root {\n  --accent: ${VENDOR_ACCENT}; /* gleicher Name wie euer Token */\n}\n.dp {\n  max-width: 260px;\n  padding: 8px 10px;\n  border: 1px solid #9fb6e0;\n  border-radius: 4px;\n  background: #eef3fb;\n}\n.title {\n  color: ${VENDOR_TITLE};\n  font-style: italic;\n}\n.dp__day {\n  min-width: 40px;\n  min-height: 40px;\n  border: 1px solid #9fb6e0;\n  background: #ffffff;\n}`;

const THEME_CSS = `[data-theme="dark"] {\n${(Object.keys(DARK) as TokenName[]).map((k) => `  --${k}: ${DARK[k]};`).join('\n')}\n}`;

const wrap = (layer: string | null, body: string) => (layer ? `@layer ${layer} {\n${body.replace(/^(?=.)/gm, '  ')}\n}` : body);

/* ------------------------------------------------------------------ Kandidaten für die Überschreibung */

type CandId = 'token' | 'type' | 'public' | 'id' | 'important';

interface Candidate {
  id: CandId;
  label: string;
  /** null: in diesem Aufbau nicht schreibbar */
  selector: string | null;
  decl: string;
  important: boolean;
  why?: string;
}

function candidates(s: State): Candidate[] {
  const publicSel: Record<Scoping, string | null> = {
    global: '.promo .button',
    bem: '.promo .card__button',
    modules: null,
    angular: '.promo .button',
    shadow: '.promo app-card::part(button)',
  };
  return [
    { id: 'token', label: 'Token im Kontext überschreiben', selector: '.promo', decl: `--accent: ${GREEN}`, important: false },
    { id: 'type', label: 'Typselektor im Kontext', selector: '.promo button', decl: `background: ${GREEN}`, important: false },
    {
      id: 'public',
      label: s.scoping === 'shadow' ? 'Öffentliche Schnittstelle (::part)' : 'Öffentliche Klasse der Komponente',
      selector: publicSel[s.scoping],
      decl: `background: ${GREEN}`,
      important: false,
      why: s.scoping === 'modules' ? 'Der Klassenname ist gehasht und kann sich mit jedem Build ändern.' : undefined,
    },
    { id: 'id', label: 'ID im Selektor', selector: '#promo button', decl: `background: ${GREEN}`, important: false },
    { id: 'important', label: '!important', selector: '.promo button', decl: `background: ${GREEN} !important`, important: true },
  ];
}

/* ------------------------------------------------------------------ Markup */

const CARDS = [
  { id: 'card-basic', title: 'Basis', text: '5 GB, monatlich kündbar', label: 'Basis wählen' },
  { id: 'card-plus', title: 'Plus', text: '50 GB, mit Support', label: 'Plus wählen' },
] as const;
type CardDef = (typeof CARDS)[number];

function cardInner(n: Names, c: CardDef, attr: string, part: boolean, indent: string): string {
  return [
    `${indent}<article${attr} class="${n.card}">`,
    `${indent}  <h3${attr} class="${n.title}">${c.title}</h3>`,
    `${indent}  <p${attr} class="${n.text}">${c.text}</p>`,
    `${indent}  <button${attr} type="button" class="${n.button}"${part ? ' part="button"' : ''}>${c.label}</button>`,
    `${indent}</article>`,
  ].join('\n');
}

function cardMarkup(s: State, c: CardDef, mode: 'preview' | 'display', indent: string): string {
  const n = NAMES[s.scoping];
  if (s.scoping === 'angular') {
    return `${indent}<app-card id="${c.id}" ${NG_HOST}>\n${cardInner(n, c, ` ${NG}`, false, indent + '  ')}\n${indent}</app-card>`;
  }
  if (s.scoping === 'shadow') {
    if (mode === 'preview') return `${indent}<app-card id="${c.id}" data-shadow></app-card>`;
    return `${indent}<app-card id="${c.id}">\n${indent}  <template shadowrootmode="open">\n${indent}    <style>/* Komponenten-CSS, siehe oben */</style>\n${cardInner(n, c, '', true, indent + '    ')}\n${indent}  </template>\n${indent}</app-card>`;
  }
  return cardInner(n, c, '', false, indent).replace(`<article class="${n.card}">`, `<article id="${c.id}" class="${n.card}">`);
}

function pageMarkup(s: State, mode: 'preview' | 'display', stateKey: string): string {
  return `<div id="app" class="app"${s.view === 'theme' ? ' data-theme="dark"' : ''}${mode === 'preview' ? ` data-state="${stateKey}"` : ''}>
  <div class="cards">
${cardMarkup(s, CARDS[0], mode, '    ')}
    <section id="promo" class="promo" aria-label="Angebot">
${cardMarkup(s, CARDS[1], mode, '      ')}
    </section>
  </div>
  <div class="dp" role="group" aria-label="Datepicker (Fremd-Widget)">
    <h3 class="title">Datum wählen</h3>
    <div class="dp__grid">
      <button type="button" class="dp__day">11</button>
      <button type="button" class="dp__day">12</button>
      <button type="button" class="dp__day">13</button>
    </div>
  </div>
</div>`;
}

/* ------------------------------------------------------------------ Aufbau */

function build(s: State) {
  const L = (name: string) => (s.layers ? name : null);
  const stateKey = `${s.layers ? 'L' : 'n'}-${s.scoping}-${s.tokens}-${s.legacyPos}-${s.view}`;
  const cands = candidates(s);
  const shadow = s.scoping === 'shadow';

  const blocks: { arch?: string; cr?: string; on: boolean; css: string; title: string }[] = [];
  if (s.layers) blocks.push({ arch: 'order', on: true, css: '@layer legacy, vendor, base, components, page;', title: 'Reihenfolge der Layer' });
  blocks.push({ arch: 'base', on: true, css: wrap(L('base'), baseCss(s.tokens)), title: s.tokens === 'custom' ? 'tokens.css: Design Tokens und Seite' : 'base.css: Seite' });
  const legacyBlock = {
    arch: 'legacy',
    on: s.view !== 'draft',
    css: wrap(L('legacy'), LEGACY_CSS),
    title: 'legacy.css: alt, global, viele Seiten hängen daran',
  };
  const compTitle: Record<Scoping, string> = {
    global: 'card.css: Komponente',
    bem: 'card.css: Komponente (BEM)',
    modules: 'card.module.css: Ausgabe des Build-Tools (Beispiel, vereinfacht)',
    angular: 'card.component.css: Ausgabe von Angular Emulated (Beispiel, vereinfacht)',
    shadow: 'card.css: liegt im Shadow Root jeder <app-card>, nicht im Dokument',
  };
  const sassNote =
    s.tokens === 'sass'
      ? `/* Quelle in Sass (Auszug):\n   $accent: ${LIGHT.accent};\n   ${partSel(s.scoping === 'shadow' ? 'global' : s.scoping, 'button')} { background: $accent; }\n   Im Browser kommt nur das kompilierte CSS an: */\n`
      : '';
  if (s.legacyPos === 'before') blocks.push(legacyBlock);
  if (!shadow) blocks.push({ arch: 'components', on: true, css: sassNote + wrap(L('components'), componentCss(s, false)), title: compTitle[s.scoping] });
  if (s.legacyPos === 'after') blocks.push(legacyBlock);

  const crBlocks: typeof blocks = [
    { cr: 'theme', on: s.view === 'theme', css: wrap(L('base'), THEME_CSS), title: 'Änderung 1: dunkles Theme (nur Token-Werte)' },
    { cr: 'vendor', on: s.view === 'vendor', css: wrap(L('vendor'), VENDOR_CSS), title: 'Änderung 2: datepicker.css (Fremdbibliothek, später geladen)' },
    ...cands
      .filter((c) => c.selector)
      .map((c) => ({
        cr: `ovr-${c.id}`,
        on: false,
        css: wrap(L('page'), `${c.selector} {\n  ${c.decl};\n}`),
        title: `Änderung 3, Kandidat: ${c.label}`,
      })),
  ];

  const styleTags = [...blocks, ...crBlocks]
    .map((b) => {
      const attr = b.arch ? `data-arch="${b.arch}"` : `data-cr="${b.cr}"`;
      return `<style ${attr}${b.on ? '' : ' media="not all"'}>\n${b.css}\n</style>`;
    })
    .join('\n');

  const previewHtml = `${styleTags}\n${pageMarkup(s, 'preview', stateKey)}`;
  const displayHtml = pageMarkup(s, 'display', stateKey);

  let appCss = blocks.map((b) => `/* ${b.title} */\n${b.css}`).join('\n\n');
  if (shadow) {
    appCss += `\n\n/* ${compTitle.shadow} */\n/* Layer der Seite gelten dort nicht, der Shadow Root ist ein eigener Kontext. */\n${sassNote}${componentCss(s, true)}`;
  }
  const crCss = crBlocks.map((b) => `/* ${b.title} */\n${b.css}`).join('\n\n');
  const shadowCss = componentCss(s, true);

  return { stateKey, cands, previewHtml, displayHtml, appCss, crCss, shadowCss };
}

// Nur Anordnung. Setzt bewusst keine der gemessenen Eigenschaften (Farben, font-style, text-transform).
const VISUAL_CSS = `.app{padding:14px;border-radius:12px}
.cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
.promo{display:grid}
.dp{margin-top:12px}
.dp__grid{display:flex;gap:6px}`;

/* ------------------------------------------------------------------ Messen */

type Vals = Record<ProbeKey, string>;
type ProbeKey = 'cardBg' | 'titleColor' | 'titleStyle' | 'btnBg' | 'btnTransform';
const PROBES: { key: ProbeKey; label: string }[] = [
  { key: 'cardBg', label: 'Karte: background-color' },
  { key: 'titleColor', label: 'Titel: color' },
  { key: 'titleStyle', label: 'Titel: font-style' },
  { key: 'btnBg', label: 'Button: background-color' },
  { key: 'btnTransform', label: 'Button: text-transform' },
];
type WidgetKey = 'wColor' | 'wSize' | 'wMargin';
const WIDGET_PROBES: { key: WidgetKey; label: string }[] = [
  { key: 'wColor', label: 'Widget-Titel: color' },
  { key: 'wSize', label: 'Widget-Titel: font-size' },
  { key: 'wMargin', label: 'Widget-Titel: margin-top' },
];

interface CandResult {
  promoBg: string;
  otherBg: string;
  /** element.matches() am Button der Plus-Karte, null = nicht anwendbar */
  matches: boolean | null;
}

interface Measured {
  key: string;
  draft: Vals;
  base: Vals;
  theme: Vals;
  vendor: Vals;
  widgetVendorOnly: Record<WidgetKey, string>;
  widgetVendorAll: Record<WidgetKey, string>;
  cands: Partial<Record<CandId, CandResult>>;
  shown: Vals;
  shownCand: CandId | null;
}

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};

function cardParts(doc: Document, id: string, scoping: Scoping) {
  const host = doc.getElementById(id);
  if (!host) return null;
  const n = NAMES[scoping];
  const root: ParentNode = host.shadowRoot ?? host;
  const card = host.shadowRoot ? root.querySelector(`.${n.card}`) : host.classList.contains(n.card) ? host : root.querySelector(`.${n.card}`);
  if (!card) return null;
  const title = card.querySelector(`.${n.title}`);
  const button = card.querySelector(`.${n.button}`);
  if (!title || !button) return null;
  return { card, title, button };
}

function measure(doc: Document, s: State, stateKey: string, cands: Candidate[], shadowCss: string): Omit<Measured, 'key'> | null {
  const win = doc.defaultView;
  const app = doc.getElementById('app');
  if (!win || !app || app.getAttribute('data-state') !== stateKey) return null;

  // Shadow DOM: Die Vorschau setzt HTML per innerHTML ein, Declarative Shadow DOM entsteht so nicht.
  // Deshalb hängt diese Seite den Shadow Root mit festem Inhalt per attachShadow() an.
  if (s.scoping === 'shadow') {
    for (const c of CARDS) {
      const host = doc.getElementById(c.id);
      if (host && !host.shadowRoot) {
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = `<style data-arch="components">${shadowCss}</style>${cardInner(NAMES.shadow, c, '', true, '')}`;
      }
    }
  }

  const shadowStyles = CARDS.flatMap((c) => Array.from(doc.getElementById(c.id)?.shadowRoot?.querySelectorAll('style') ?? []));
  const styles = [...Array.from(doc.querySelectorAll('style[data-arch], style[data-cr]')), ...shadowStyles];
  const saved = styles.map((el) => [el, el.getAttribute('media')] as const);
  const savedTheme = app.getAttribute('data-theme');

  const setOn = (el: Element, on: boolean) => (on ? el.removeAttribute('media') : el.setAttribute('media', 'not all'));
  const set = (cfg: { legacy: boolean; components: boolean; theme: boolean; vendor: boolean; ovr: CandId | null }) => {
    for (const el of styles) {
      const arch = el.getAttribute('data-arch');
      const cr = el.getAttribute('data-cr');
      if (arch === 'legacy') setOn(el, cfg.legacy);
      else if (arch === 'components') setOn(el, cfg.components);
      else if (arch) setOn(el, true);
      else if (cr === 'theme') setOn(el, cfg.theme);
      else if (cr === 'vendor') setOn(el, cfg.vendor);
      else if (cr?.startsWith('ovr-')) setOn(el, cr === `ovr-${cfg.ovr}`);
    }
    if (cfg.theme) app.setAttribute('data-theme', 'dark');
    else app.removeAttribute('data-theme');
  };
  const cs = (el: Element) => win.getComputedStyle(el);
  const readCard = (id: string): Vals | null => {
    const p = cardParts(doc, id, s.scoping);
    if (!p) return null;
    const t = cs(p.title);
    const b = cs(p.button);
    return {
      cardBg: cs(p.card).backgroundColor,
      titleColor: t.color,
      titleStyle: t.fontStyle,
      btnBg: b.backgroundColor,
      btnTransform: b.textTransform,
    };
  };
  const widgetTitle = doc.querySelector('.dp > h3');
  const readWidget = (): Record<WidgetKey, string> => {
    const w = widgetTitle ? cs(widgetTitle) : null;
    return { wColor: w?.color ?? '', wSize: w?.fontSize ?? '', wMargin: w?.marginTop ?? '' };
  };
  const OFF = { legacy: true, components: true, theme: false, vendor: false, ovr: null };

  try {
    set({ ...OFF, legacy: false });
    const draft = readCard('card-basic');
    set(OFF);
    const base = readCard('card-basic');
    set({ ...OFF, theme: true });
    const theme = readCard('card-basic');
    set({ ...OFF, vendor: true });
    const vendor = readCard('card-basic');
    const widgetVendorAll = readWidget();
    set({ ...OFF, vendor: true, components: false });
    const widgetVendorOnly = readWidget();

    const results: Measured['cands'] = {};
    const promo = cardParts(doc, 'card-plus', s.scoping);
    for (const c of cands) {
      if (!c.selector) continue;
      set({ ...OFF, ovr: c.id });
      const promoNow = readCard('card-plus');
      const other = readCard('card-basic');
      let matches: boolean | null = null;
      if (c.id !== 'token' && !(s.scoping === 'shadow' && c.id === 'public') && promo) {
        try {
          matches = promo.button.matches(c.selector);
        } catch {
          matches = null;
        }
      }
      if (promoNow && other) results[c.id] = { promoBg: promoNow.btnBg, otherBg: other.btnBg, matches };
    }

    if (!draft || !base || !theme || !vendor) return null;

    // Zurück zum Zustand aus dem HTML (= gewählte Vorschau)
    for (const [el, media] of saved) {
      if (media === null) el.removeAttribute('media');
      else el.setAttribute('media', media);
    }
    if (savedTheme === null) app.removeAttribute('data-theme');
    else app.setAttribute('data-theme', savedTheme);

    // Vorschau „Überschreibung“: den ersten Kandidaten einschalten, der gemessen wirkt
    let shownCand: CandId | null = null;
    if (s.view === 'override') {
      const green = hexToRgb(GREEN);
      shownCand = cands.find((c) => results[c.id]?.promoBg === green)?.id ?? null;
      if (shownCand) {
        const el = styles.find((x) => x.getAttribute('data-cr') === `ovr-${shownCand}`);
        if (el) setOn(el, true);
      }
    }
    const shown = readCard(s.view === 'override' ? 'card-plus' : 'card-basic') ?? base;
    return { draft, base, theme, vendor, widgetVendorOnly, widgetVendorAll, cands: results, shown, shownCand };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ Modell für die Überschreibung */

/** Vorhersage nach CSS Cascade 5 (vereinfacht): Gewinnt der Kandidat gegen die Button-Regel der Komponente? */
function predictCandidate(c: Candidate, s: State, matches: boolean | null): boolean {
  if (c.id === 'token') return s.tokens === 'custom';
  if (s.scoping === 'shadow') return c.id === 'public'; // Kontext: bei normalen Regeln gewinnt der äußere Baum
  if (!matches) return false;
  if (c.important) return true; // Wichtigkeit vor allem anderen
  if (s.layers) return true; // Layer page steht nach components
  // Gleichstand: Der Kandidat steht im Dokument später
  return compareSpec(specificity(c.selector!), specificity(partSel(s.scoping, 'button'))) >= 0;
}

/* ------------------------------------------------------------------ Darstellung von Werten */

const KNOWN: Record<string, string> = {};
for (const k of Object.keys(LIGHT) as TokenName[]) KNOWN[hexToRgb(LIGHT[k])] ??= `hell: --${k}`;
for (const k of Object.keys(DARK) as TokenName[]) KNOWN[hexToRgb(DARK[k])] ??= `dunkel: --${k}`;
KNOWN[hexToRgb(LEGACY_TITLE)] = 'aus legacy.css';
KNOWN[hexToRgb(LEGACY_CARD)] = 'aus legacy.css';
KNOWN[hexToRgb(VENDOR_ACCENT)] = 'aus datepicker.css';
KNOWN[hexToRgb(VENDOR_TITLE)] = 'aus datepicker.css';
KNOWN[hexToRgb(GREEN)] = 'Grün der Überschreibung';

const show = (v: string) => (KNOWN[v] ? `${v} (${KNOWN[v]})` : v);

function diff<K extends string>(a: Record<K, string>, b: Record<K, string>, probes: { key: K; label: string }[]) {
  return probes.filter((p) => a[p.key] !== b[p.key]).map((p) => ({ label: p.label, from: a[p.key], to: b[p.key] }));
}

/* ------------------------------------------------------------------ Komponente */

/** Wie robust ist deine Architektur? Feste Änderungsanfragen an ein vereinfachtes App-Modell, im Browser gemessen. */
export default function ArchitectureRobustnessPlayground() {
  const [s, setS] = useState<State>(START);
  const [raw, setRaw] = useState<Measured | null>(null);
  const { stateKey, cands, previewHtml, displayHtml, appCss, crCss, shadowCss } = useMemo(() => build(s), [s]);
  const m = raw?.key === stateKey ? raw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const r = measure(doc, s, stateKey, cands, shadowCss);
      if (!r) return;
      const next: Measured = { key: stateKey, ...r };
      setRaw((cur) => (cur && JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
    },
    [s, stateKey, cands, shadowCss],
  );

  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  /* ---------- Auswertung, nur aus Messwerten ---------- */
  const legacyDiff = m ? diff(m.draft, m.base, PROBES) : [];
  const themeTargets: { key: ProbeKey; label: string; want: string }[] = [
    { key: 'cardBg', label: 'Karte: background-color', want: hexToRgb(DARK.surface) },
    { key: 'titleColor', label: 'Titel: color', want: hexToRgb(DARK.text) },
    { key: 'btnBg', label: 'Button: background-color', want: hexToRgb(DARK.accent) },
  ];
  const themeOk = m ? themeTargets.filter((t) => m.theme[t.key] === t.want) : [];
  const themeMiss = m ? themeTargets.filter((t) => m.theme[t.key] !== t.want) : [];
  const vendorIn = m ? diff(m.base, m.vendor, PROBES) : [];
  const vendorOut = m ? diff(m.widgetVendorOnly, m.widgetVendorAll, WIDGET_PROBES) : [];
  const green = hexToRgb(GREEN);
  const candRows = cands.map((c) => {
    const r = m?.cands[c.id];
    const works = r ? r.promoBg === green : null;
    const collateral = r && m ? r.otherBg !== m.base.btnBg : false;
    const predicted = r ? predictCandidate(c, s, r.matches) : null;
    let spec: Spec | null = null;
    try {
      spec = c.selector ? specificity(c.selector) : null;
    } catch {
      spec = null;
    }
    return { c, r, works, collateral, predicted, spec };
  });
  const firstWorking = candRows.find((x) => x.works);
  const mismatch = candRows.filter((x) => x.works !== null && x.predicted !== null && x.works !== x.predicted);
  const compSel = s.scoping === 'shadow' ? '.button (im Shadow Root)' : partSel(s.scoping, 'button');
  const compSpec = s.scoping === 'shadow' ? null : specificity(partSel(s.scoping, 'button'));

  const computed: ComputedValue[] = m
    ? [
        { label: s.view === 'override' ? 'Plus-Karte, Button: background-color' : 'Karte: background-color', value: show(s.view === 'override' ? m.shown.btnBg : m.shown.cardBg), hint: 'getComputedStyle in der Vorschau' },
        { label: 'Titel: color', value: show(m.shown.titleColor), hint: s.view === 'override' ? 'Plus-Karte' : 'Basis-Karte' },
        { label: 'Button: text-transform', value: m.shown.btnTransform, hint: 'none ist der Entwurf' },
      ]
    : [];

  const rows = m && (
    <div className="pg-diagram arch-wrap" tabIndex={0} role="region" aria-label="Gemessene Ergebnisse der Änderungsanfragen, waagerecht scrollbar">
      <table className="arch-table">
        <caption>Änderungsanfragen, jede einzeln gemessen (Basis-Karte, außer Änderung 3)</caption>
        <thead>
          <tr>
            <th scope="col">Änderung</th>
            <th scope="col">Ergebnis (gemessen)</th>
            <th scope="col">Was sich geändert hat</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Ausgangslage: legacy.css kommt dazu</th>
            <td className={legacyDiff.length ? 'arch-leak' : 'arch-ok'}>
              {legacyDiff.length ? `verändert ${legacyDiff.length} von ${PROBES.length} Werten` : 'Entwurf bleibt unverändert'}
            </td>
            <td>
              <DiffList items={legacyDiff} empty="Keine der fünf gemessenen Eigenschaften ändert sich." />
            </td>
          </tr>
          <tr>
            <th scope="row">1. Dunkles Theme: nur Token-Werte ergänzt</th>
            <td className={themeMiss.length === 0 ? 'arch-ok' : 'arch-leak'}>
              {themeMiss.length === 0
                ? 'greift vollständig (3 von 3 Werten)'
                : themeOk.length === 0
                  ? 'greift nicht (0 von 3 Werten)'
                  : `greift teilweise (${themeOk.length} von 3 Werten)`}
            </td>
            <td>
              {themeMiss.length === 0 ? (
                'Karte, Titel und Button nehmen die dunklen Werte an, ohne dass Komponenten-CSS geändert wurde.'
              ) : (
                <ul className="arch-list">
                  {themeMiss.map((t) => (
                    <li key={t.key}>
                      {t.label}: bleibt {show(m.theme[t.key])}
                    </li>
                  ))}
                </ul>
              )}
            </td>
          </tr>
          <tr>
            <th scope="row">2. datepicker.css: hinein in die Karte</th>
            <td className={vendorIn.length ? 'arch-leak' : 'arch-ok'}>{vendorIn.length ? `Leck: ${vendorIn.length} Wert(e)` : 'kein Leck gemessen'}</td>
            <td>
              <DiffList items={vendorIn} empty="Die Karte sieht mit und ohne Fremd-CSS gleich aus." />
            </td>
          </tr>
          <tr>
            <th scope="row">2. Euer Komponenten-CSS: hinaus ins Widget</th>
            <td className={vendorOut.length ? 'arch-leak' : 'arch-ok'}>{vendorOut.length ? `Leck: ${vendorOut.length} Wert(e)` : 'kein Leck gemessen'}</td>
            <td>
              <DiffList items={vendorOut} empty="Der Widget-Titel sieht mit und ohne euer Komponenten-CSS gleich aus." />
            </td>
          </tr>
          <tr>
            <th scope="row">3. Button der Plus-Karte grün, nur im Seiten-CSS</th>
            <td className={firstWorking ? 'arch-ok' : 'arch-leak'}>{firstWorking ? 'möglich' : 'mit keinem Kandidaten'}</td>
            <td>
              {firstWorking
                ? `Kleinster wirksamer Eingriff: ${firstWorking.c.label} (${firstWorking.c.selector}). Details in der Tabelle darunter.`
                : 'Keiner der Kandidaten färbt den Button. Details in der Tabelle darunter.'}
            </td>
          </tr>
        </tbody>
      </table>

      <table className="arch-table arch-table--cands">
        <caption>
          Änderung 3 im Detail. Komponentenregel für den Button: <code>{compSel}</code>
          {compSpec ? ` mit ${formatSpec(compSpec)}` : ''}
          {s.layers && s.scoping !== 'shadow' ? ', Layer components' : ''}
        </caption>
        <thead>
          <tr>
            <th scope="col">Kandidat (einzeln eingeschaltet)</th>
            <th scope="col">Spezifität</th>
            <th scope="col">Trifft den Button</th>
            <th scope="col">Wirkt (gemessen)</th>
            <th scope="col">Modell sagt</th>
          </tr>
        </thead>
        <tbody>
          {candRows.map(({ c, r, works, collateral, predicted, spec }) => (
            <tr key={c.id} className={firstWorking?.c.id === c.id ? 'is-first' : undefined}>
              <th scope="row">
                {c.label}
                <code className="arch-sel">{c.selector ? `${c.selector} { ${c.decl} }` : 'nicht schreibbar'}</code>
                {c.why && <span className="arch-why">{c.why}</span>}
              </th>
              <td className="arch-mono">{spec ? formatSpec(spec) : '–'}</td>
              <td>{!r ? '–' : c.id === 'token' ? 'erbt hinein' : r.matches === null ? (c.id === 'public' ? 'über ::part' : '–') : r.matches ? 'ja' : 'nein'}</td>
              <td className={works ? 'arch-ok' : works === false ? 'arch-leak' : undefined}>
                {works === null ? '–' : works ? 'ja' : 'nein'}
                {collateral ? ', ändert auch die Basis-Karte' : ''}
              </td>
              <td>{predicted === null ? '–' : predicted ? 'wirkt' : 'wirkt nicht'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const notes: string[] = [];
  if (!s.layers && s.scoping !== 'shadow' && (s.scoping === 'global' || s.scoping === 'bem')) {
    notes.push(
      `Ohne Layer haben .card aus legacy.css und eure .card-Regel dieselbe Spezifität (0, 1, 0). Dann entscheidet die Ladereihenfolge: legacy.css wird gerade ${s.legacyPos === 'after' ? 'nach' : 'vor'} dem Komponenten-CSS geladen.`,
    );
  }
  if (s.layers && s.scoping !== 'shadow') {
    notes.push('Mit Layern verlieren legacy.css und datepicker.css jeden Konflikt gegen components, egal wie spezifisch und in welcher Reihenfolge. Was sie zusätzlich setzen (z.B. text-transform), wirkt trotzdem: Layer entscheiden Konflikte, sie verhindern keine Treffer.');
  }
  if (s.tokens !== 'custom') {
    notes.push(
      s.tokens === 'sass'
        ? 'Sass-Variablen gibt es im Browser nicht mehr. Das kompilierte CSS ist dasselbe wie mit festen Werten, deshalb misst du hier dasselbe. Ein Theme bräuchte zusätzliche Regeln pro Komponente oder einen zweiten Build.'
        : 'Feste Werte im Komponenten-CSS: Ein Theme oder eine Variante braucht neue Regeln für jede Komponente.',
    );
  } else {
    notes.push('Custom Properties werden vererbt und haben einen globalen Namensraum. datepicker.css setzt ebenfalls --accent. Ob euer Wert gewinnt, entscheidet die Kaskade an :root, nicht das Scoping.');
  }
  if (s.scoping === 'shadow') notes.push('Shadow DOM: Selektoren der Seite erreichen die Karte nicht, auch nicht legacy.css. Vererbte Werte und Custom Properties kommen trotzdem hinein. Von außen anpassen geht nur über Custom Properties und ::part().');
  if (s.scoping === 'angular') notes.push('Angular Emulated: Das Attribut macht jede Komponentenregel um eine Klasse schwerer, z.B. (0, 2, 0). Die Klasse .title bleibt am Element, globale .title-Regeln treffen also weiterhin.');
  if (s.scoping === 'modules') notes.push('CSS Modules: Fremde Klassen wie .title treffen die gehashten Namen nicht. Typselektoren wie button aus legacy.css treffen trotzdem.');

  const result = !m ? (
    <p>Die Vorschau wird gemessen …</p>
  ) : (
    <>
      {notes.map((n) => (
        <p key={n}>{n}</p>
      ))}
      {mismatch.length > 0 && (
        <p className="arch-warn">
          Achtung: Bei {mismatch.map((x) => x.c.label).join(', ')} weicht die Messung vom vereinfachten Modell der Kaskade ab. Die Messung zählt.
        </p>
      )}
      <p>
        Vertiefen: <Link href="/css/cascade-layers/">Cascade Layers</Link>, <Link href="/css/scoping-ansaetze/">Scoping-Ansätze</Link>,{' '}
        <Link href="/css/custom-properties/">Custom Properties</Link>, <Link href="/css/css-antipatterns/">Antipatterns</Link>.
      </p>
    </>
  );

  return (
    <Playground
      title="Wie robust ist deine Architektur?"
      task={
        <p>
          Eine kleine App mit zwei Karten, einem Fremd-Widget und drei Regeln aus einer alten <code>legacy.css</code>. Kombiniere Layer, Scoping,
          Token-Ansatz und die Position des Legacy-CSS. Der Playground schickt danach drei feste Änderungsanfragen an diese App und misst, welche
          ohne Eingriff in anderen Code funktionieren, wo etwas durchsickert und wie stark eine Überschreibung sein muss.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Toggle
            label="Cascade Layers"
            hint="@layer legacy, vendor, base, components, page"
            checked={s.layers}
            onChange={set('layers')}
          />
          <Select label="Scoping der Komponente" value={s.scoping} options={SCOPING_OPTIONS} onChange={set('scoping')} />
          <Segmented
            label="Farben im Komponenten-CSS"
            value={s.tokens}
            options={[
              { value: 'fixed', label: 'feste Werte' },
              { value: 'sass', label: 'Sass-Variablen' },
              { value: 'custom', label: 'Custom Properties' },
            ]}
            onChange={set('tokens')}
          />
          <Segmented
            label="legacy.css wird geladen"
            value={s.legacyPos}
            options={[
              { value: 'before', label: 'vor card.css' },
              { value: 'after', label: 'nach card.css' },
            ]}
            onChange={set('legacyPos')}
          />
          <Select label="Vorschau zeigt" value={s.view} options={VIEW_OPTIONS} onChange={set('view')} />
        </>
      }
      preview={<LivePreview title="Vorschau: vereinfachte App" html={previewHtml} css={VISUAL_CSS} minHeight={300} onRender={onRender} />}
      aside={rows}
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: appCss, label: 'CSS der App (Reihenfolge wie im Dokument)' },
        { lang: 'css', code: crCss, label: 'Änderungsanfragen (beim Messen einzeln eingeschaltet)' },
        { lang: 'html', code: displayHtml, label: 'HTML der App' },
      ]}
      note={
        <>
          Vereinfachtes Modell einer echten App, keine Bewertung deiner Architektur. Gemessen wird mit getComputedStyle in der Vorschau: Die Seite
          schaltet die Stylesheets dort einzeln über ihr media-Attribut ein und aus und stellt danach den gewählten Zustand wieder her. CSS
          Modules und Angular Emulated sind feste Beispielausgaben (vereinfacht), kein echter Build. Den Shadow Root hängt die Seite per
          attachShadow() mit festem Inhalt an, weil die Vorschau HTML per innerHTML einsetzt. Die Spalte „Modell sagt“ rechnet die Seite selbst
          nach CSS Cascade 5 und Selectors Level 4.
        </>
      }
    />
  );
}

function DiffList({ items, empty }: { items: { label: string; from: string; to: string }[]; empty: string }) {
  if (!items.length) return <>{empty}</>;
  return (
    <ul className="arch-list">
      {items.map((d) => (
        <li key={d.label}>
          {d.label}: {show(d.from)} → {show(d.to)}
        </li>
      ))}
    </ul>
  );
}
