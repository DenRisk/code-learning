'use client';

import Link from 'next/link';
import { useCallback, useId, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/flex-or-grid.css';

type Scenario = 'cards' | 'toolbar' | 'page' | 'form';
type Len = 'short' | 'mixed' | 'long';
type CardFlex = 'basis' | 'auto' | 'pct';

interface State {
  scenario: Scenario;
  width: number;
  count: number;
  len: Len;
  cardFlex: CardFlex;
}

const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: 'cards', label: '1. Kartenliste mit Umbruch' },
  { value: 'toolbar', label: '2. Navigation mit Button rechts' },
  { value: 'page', label: '3. Seitenlayout mit Sidebar' },
  { value: 'form', label: '4. Formular: Label und Feld' },
];

const COUNT: Record<Scenario, { min: number; max: number; def: number; label: string }> = {
  cards: { min: 2, max: 9, def: 5, label: 'Anzahl Karten' },
  toolbar: { min: 3, max: 8, def: 5, label: 'Anzahl Buttons' },
  page: { min: 1, max: 6, def: 3, label: 'Links in der Sidebar' },
  form: { min: 2, max: 6, def: 4, label: 'Formularzeilen' },
};

const START: State = { scenario: 'cards', width: 250, count: COUNT.cards.def, len: 'mixed', cardFlex: 'basis' };

// Inhalte. Keine sehr langen Wörter: Die Demo soll Layout zeigen, nicht die min-content-Falle.
const CARD_TITLES = ['Flexbox', 'Grid', 'Subgrid', 'Gap', 'Spuren', 'Bereiche', 'Linien', 'Ausrichtung', 'Umbruch'];
const CARD_BODY = {
  short: 'Kurzer Text.',
  medium: 'Zwei Sätze. Etwas mehr Inhalt.',
  long: 'Ein längerer Text über mehrere Zeilen, damit die Karte höher wird.',
};
const BAR_SHORT = ['Start', 'Kurse', 'Blog', 'Team', 'Hilfe', 'Shop', 'Jobs'];
const BAR_LONG = ['Startseite', 'Alle Lernpfade', 'Artikel und Blog', 'Unser Team', 'Hilfe und Kontakt', 'Shop', 'Offene Stellen'];
const NAV_SHORT = ['Start', 'Kurse', 'Blog', 'Team', 'Hilfe', 'Kontakt'];
const NAV_LONG = ['Startseite', 'Alle Kurse', 'Artikel', 'Über uns', 'Hilfe und FAQ', 'Kontakt'];
const MAIN_TEXT = {
  short: 'Inhalt.',
  mixed: 'Der Inhaltsbereich mit etwas Text. Seine Höhe hängt vom Text ab.',
  long: 'Der Inhaltsbereich mit viel Text. Er wird höher als die Sidebar, und die Sidebar wächst mit. Kopf- und Fußzeile gehen über die volle Breite.',
};
const LABEL_SHORT = ['Name', 'Mail', 'Ort', 'PLZ', 'Tel', 'Land'];
const LABEL_LONG = ['Vollständiger Name', 'E-Mail-Adresse', 'Wohnort', 'Postleitzahl', 'Telefon tagsüber', 'Land oder Region'];

const pick = (len: Len, i: number, short: string[], long: string[]) =>
  len === 'short' ? short[i] : len === 'long' ? long[i] : i % 2 === 0 ? short[i] : long[i];

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const near = (a: number, b: number, tol = 0.75) => Math.abs(a - b) < tol;
const GAP = { cards: 8, toolbar: 6, page: 6, form: 8 } as const;
const NAV_W = 80;
const CARD_MIN = 90;

interface Variant {
  css: string;
  html: (p: 'f' | 'g') => string;
}

/** CSS und HTML beider Varianten für ein Szenario. Das HTML bekommt ein Präfix für eindeutige ids. */
function build(s: State): { flex: Variant; grid: Variant } {
  const n = s.count;
  switch (s.scenario) {
    case 'cards': {
      const body = (i: number) =>
        s.len === 'short'
          ? CARD_BODY.short
          : s.len === 'long'
            ? CARD_BODY.long
            : [CARD_BODY.long, CARD_BODY.short, CARD_BODY.medium][i % 3];
      const html = () =>
        `<div class="cards">\n${Array.from(
          { length: n },
          (_, i) => `  <article class="card"><strong>${CARD_TITLES[i]}</strong><p>${body(i)}</p></article>`,
        ).join('\n')}\n</div>`;
      const cardRule =
        s.cardFlex === 'basis'
          ? `.card {\n  flex: 1 1 ${CARD_MIN}px; /* wachsen, schrumpfen, Basis ${CARD_MIN}px */\n}`
          : s.cardFlex === 'auto'
            ? '.card {\n  flex: 1 1 auto; /* Basis = Inhaltsbreite */\n}'
            : `.card {\n  /* drei feste Spalten, nicht wachsen */\n  flex: 0 0 calc((100% - 2 * ${GAP.cards}px) / 3);\n}`;
      return {
        flex: { css: `.cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: ${GAP.cards}px;\n}\n${cardRule}`, html },
        grid: {
          css: `.cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(${CARD_MIN}px, 1fr));\n  gap: ${GAP.cards}px;\n}`,
          html,
        },
      };
    }
    case 'toolbar': {
      const labels = Array.from({ length: n - 1 }, (_, i) => pick(s.len, i, BAR_SHORT, BAR_LONG));
      const push = s.len === 'long' ? 'Anmelden' : 'Login';
      const html = () =>
        `<div class="bar">\n${labels.map((l) => `  <button type="button">${l}</button>`).join('\n')}\n  <button type="button" class="push">${push}</button>\n</div>`;
      return {
        flex: {
          css: `.bar {\n  display: flex;\n  flex-wrap: wrap;\n  gap: ${GAP.toolbar}px;\n}\n.push {\n  margin-left: auto; /* schluckt den freien Platz */\n}`,
          html,
        },
        grid: {
          css: `.bar {\n  display: grid;\n  /* ${n - 1} Buttons + 1 Spur für den Rest: hängt an der Anzahl */\n  grid-template-columns: repeat(${n - 1}, auto) 1fr;\n  gap: ${GAP.toolbar}px;\n}\n.push {\n  justify-self: end;\n}`,
          html,
        },
      };
    }
    case 'page': {
      const links = Array.from({ length: n }, (_, i) => pick(s.len, i, NAV_SHORT, NAV_LONG));
      const nav = (p: 'f' | 'g', indent: string) =>
        `${indent}<nav aria-label="Seitenleiste ${p === 'f' ? 'Flexbox' : 'Grid'}">\n${links.map((l) => `${indent}  <a>${l}</a>`).join('\n')}\n${indent}</nav>`;
      const main = MAIN_TEXT[s.len];
      return {
        flex: {
          css: `.page {\n  display: flex;\n  flex-direction: column;\n  gap: ${GAP.page}px;\n}\n.middle {\n  display: flex;\n  gap: ${GAP.page}px;\n}\nnav {\n  flex: 0 0 ${NAV_W}px;\n  display: flex;\n  flex-direction: column;\n}\narticle {\n  flex: 1 1 0;\n  min-width: 0;\n}`,
          html: (p) =>
            `<div class="page">\n  <header>Kopfzeile</header>\n  <div class="middle">\n${nav(p, '    ')}\n    <article>${main}</article>\n  </div>\n  <footer>Fußzeile</footer>\n</div>`,
        },
        grid: {
          css: `.page {\n  display: grid;\n  grid-template-columns: ${NAV_W}px minmax(0, 1fr);\n  grid-template-areas:\n    "head head"\n    "nav  main"\n    "foot foot";\n  gap: ${GAP.page}px;\n}\nheader { grid-area: head; }\nnav {\n  grid-area: nav;\n  display: flex;\n  flex-direction: column;\n}\narticle { grid-area: main; }\nfooter { grid-area: foot; }`,
          html: (p) =>
            `<div class="page">\n  <header>Kopfzeile</header>\n${nav(p, '  ')}\n  <article>${main}</article>\n  <footer>Fußzeile</footer>\n</div>`,
        },
      };
    }
    case 'form': {
      const labels = Array.from({ length: n }, (_, i) => pick(s.len, i, LABEL_SHORT, LABEL_LONG));
      return {
        flex: {
          css: `.form {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n.row {\n  display: flex;\n  align-items: center;\n  gap: ${GAP.form}px;\n}\n.row input {\n  flex: 1 1 0;\n  min-width: 0;\n}`,
          html: (p) =>
            `<form class="form">\n${labels
              .map(
                (l, i) =>
                  `  <div class="row">\n    <label for="${p}-${i + 1}">${l}</label>\n    <input id="${p}-${i + 1}">\n  </div>`,
              )
              .join('\n')}\n</form>`,
        },
        grid: {
          css: `.form {\n  display: grid;\n  grid-template-columns: auto minmax(0, 1fr);\n  align-items: center;\n  gap: 6px ${GAP.form}px;\n}`,
          html: (p) =>
            `<form class="form">\n${labels
              .map((l, i) => `  <label for="${p}-${i + 1}">${l}</label>\n  <input id="${p}-${i + 1}">`)
              .join('\n')}\n</form>`,
        },
      };
    }
  }
}

/** Setzt ein Präfix vor jeden Selektor, damit beide Varianten im selben Dokument getrennt bleiben. */
function scope(css: string, prefix: string) {
  return css
    .split('\n')
    .map((line) =>
      /^[^\s}/@][^{]*\{/.test(line)
        ? line.replace(/^([^{]+)\{/, (_, sel: string) =>
            `${sel
              .split(',')
              .map((x) => `${prefix} ${x.trim()}`)
              .join(', ')} {`,
          )
        : line,
    )
    .join('\n');
}

// Nur zur Darstellung, steht nicht im gezeigten Code. .pair stellt die Varianten nebeneinander,
// solange beide in voller Breite hineinpassen, sonst untereinander (flex-wrap).
const visualCss = (w: number) => `*,*::before,*::after{box-sizing:border-box}
body{padding:8px;font-size:13px;line-height:1.35}
.pair{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}
.variant{flex:none;width:${w}px;max-width:100%;margin:0}
.vlabel{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#5b4a63}
.cards,.bar,.page,.form{outline:2px dashed #b9a5c4;outline-offset:2px}
.card{padding:6px;border-radius:6px;background:#bfe0ff;color:#1e1226}
.card p{margin:2px 0 0}
.card strong{display:block}
button{font:inherit;padding:4px 8px;border:1px solid #8a7a94;border-radius:6px;background:#fff;color:#1e1226}
.push{background:#fde7c8}
header,footer{padding:4px 6px;background:#fde7c8;color:#1e1226}
nav{padding:4px 6px;background:#d7f0dc;color:#1e1226;gap:2px}
article{padding:4px 6px;background:#bfe0ff;color:#1e1226}
label{color:#1e1226}
input{font:inherit;padding:3px 6px;border:1px solid #8a7a94;border-radius:4px;background:#fff}`;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  b: number;
}
interface VM {
  /** Breite des Layout-Containers */
  cont: number;
  items: Box[];
  /** Zeilen als Listen von Item-Indizes (gleiche Oberkante) */
  rows: number[][];
  /** So weit ragen Items rechts aus dem Container */
  overflow: number;
  /** div-Elemente im Markup der Variante */
  divs: number;
  /** Elemente mit display: flex oder grid */
  contexts: number;
  /** Anzahl Spalten-Spuren (nur Grid) */
  tracks: number;
  /** Labels im Formular, sonst leer */
  labels: Box[];
  /** max-content und min-content der Buttons bzw. Labels (Klon-Messung) */
  maxC: number[];
  minC: number[];
}
interface Measured {
  /** Szenario, zu dem die Messung gehört */
  key: Scenario;
  f: VM;
  g: VM;
}

const ITEM_SEL: Record<Scenario, string> = {
  cards: '.card',
  toolbar: 'button',
  page: 'header, nav, article, footer',
  form: 'input',
};

function measureVariant(doc: Document, root: HTMLElement, scenario: Scenario): VM | null {
  const win = doc.defaultView;
  const cont = root.querySelector<HTMLElement>('.cards, .bar, .page, .form');
  if (!win || !cont) return null;
  const c = cont.getBoundingClientRect();
  const box = (el: Element): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height, r: r.right - c.left, b: r.bottom - c.top };
  };
  const els =
    scenario === 'page'
      ? (['header', 'nav', 'article', 'footer'].map((t) => cont.querySelector(t)).filter(Boolean) as Element[])
      : [...cont.querySelectorAll(ITEM_SEL[scenario])];
  const items = els.map(box);
  const rows: number[][] = [];
  items.forEach((it, i) => {
    const last = rows[rows.length - 1];
    if (last && near(items[last[0]].y, it.y, 1)) last.push(i);
    else rows.push([i]);
  });
  const labelEls = scenario === 'form' ? [...cont.querySelectorAll('label')] : [];
  // min-/max-content an unsichtbaren Klonen außerhalb des Layouts messen
  const sizeEls = scenario === 'toolbar' ? els : labelEls;
  const clone = (el: Element, w: string) => {
    const k = el.cloneNode(true) as HTMLElement;
    k.removeAttribute('id');
    k.removeAttribute('for');
    k.setAttribute('aria-hidden', 'true');
    k.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;margin:0;width:${w}`;
    doc.body.appendChild(k);
    const wd = k.getBoundingClientRect().width;
    k.remove();
    return wd;
  };
  const all = [...root.querySelectorAll('*')];
  const contexts = all.filter((el) => /^(inline-)?(flex|grid)$/.test(win.getComputedStyle(el).display)).length;
  const gtc = win.getComputedStyle(cont).gridTemplateColumns;
  return {
    cont: c.width,
    items,
    rows,
    overflow: Math.max(0, ...items.map((it) => it.r - c.width)),
    divs: root.querySelectorAll('div').length,
    contexts,
    tracks: gtc && gtc !== 'none' ? gtc.trim().split(/\s+/).length : 0,
    labels: labelEls.map(box),
    maxC: sizeEls.map((el) => clone(el, 'max-content')),
    minC: sizeEls.map((el) => clone(el, 'min-content')),
  };
}

/** Playground: derselbe Inhalt einmal mit Flexbox, einmal mit Grid. Beide Varianten werden gemessen. */
export default function FlexOrGridPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const tableId = useId();

  const v = build(s);
  const flexHtml = v.flex.html('f');
  const gridHtml = v.grid.html('g');
  const html = `<div class="pair"><section class="variant flex-v" aria-label="Flexbox-Variante"><p class="vlabel">Flexbox</p>${flexHtml}</section><section class="variant grid-v" aria-label="Grid-Variante"><p class="vlabel">Grid</p>${gridHtml}</section></div>`;
  const css = `${visualCss(s.width)}\n${scope(v.flex.css, '.flex-v')}\n${scope(v.grid.css, '.grid-v')}`;

  const scenario = s.scenario;
  const onRender = useCallback(
    (doc: Document) => {
      const fr = doc.querySelector<HTMLElement>('.flex-v');
      const gr = doc.querySelector<HTMLElement>('.grid-v');
      if (!fr || !gr) return;
      const f = measureVariant(doc, fr, scenario);
      const g = measureVariant(doc, gr, scenario);
      if (f && g) setM({ key: scenario, f, g });
    },
    [scenario],
  );

  // Messwerte gehören nur zum aktuellen Szenario (Anzahl der Items prüfen)
  const expectedItems = s.scenario === 'page' ? 4 : s.count;
  const valid =
    m !== null && m.key === s.scenario && m.f.items.length === expectedItems && m.g.items.length === expectedItems;
  const res = valid ? analyse(s, m) : null;

  const set =
    <K extends keyof State>(k: K) =>
    (val: State[K]) =>
      setS((p) => ({ ...p, [k]: val }));
  const cnt = COUNT[s.scenario];

  return (
    <Playground
      title="Gleicher Inhalt, zwei Layouts"
      task={
        <p>
          Wähle ein Szenario. Derselbe Inhalt steht links mit Flexbox und rechts mit Grid (auf schmalen Bildschirmen
          untereinander). Ändere Breite, Anzahl und Textlänge. Achte darauf, ob die Kanten der zweiten Zeile unter
          denen der ersten liegen und was mit der letzten Zeile passiert.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Szenario"
            value={s.scenario}
            options={SCENARIOS}
            onChange={(sc) => setS((p) => ({ ...p, scenario: sc, count: COUNT[sc].def }))}
          />
          <Slider
            label="Breite des Containers"
            value={s.width}
            min={160}
            max={480}
            step={10}
            unit="px"
            onChange={set('width')}
          />
          <Slider label={cnt.label} value={s.count} min={cnt.min} max={cnt.max} onChange={set('count')} />
          <Segmented
            label="Textlänge"
            value={s.len}
            options={[
              { value: 'short', label: 'kurz' },
              { value: 'mixed', label: 'gemischt' },
              { value: 'long', label: 'lang' },
            ]}
            onChange={set('len')}
          />
          {s.scenario === 'cards' && (
            <Segmented
              label="Flexbox-Karten"
              value={s.cardFlex}
              options={[
                { value: 'basis', label: `flex: 1 1 ${CARD_MIN}px` },
                { value: 'auto', label: 'flex: 1 1 auto' },
                { value: 'pct', label: 'feste %' },
              ]}
              onChange={set('cardFlex')}
            />
          )}
        </>
      }
      preview={
        <LivePreview
          title="Vorschau: links Flexbox, rechts Grid"
          html={html}
          css={css}
          minHeight={160}
          onRender={onRender}
        />
      }
      aside={
        res && (
          <div className="fg-aside">
            <h4 className="pg-sub" id={tableId}>
              Gemessen in beiden Vorschauen
            </h4>
            <div className="fg-scroll" role="region" aria-labelledby={tableId} tabIndex={0}>
              <table className="fg-table">
                <thead>
                  <tr>
                    <th scope="col">Messwert</th>
                    <th scope="col">Flexbox</th>
                    <th scope="col">Grid</th>
                  </tr>
                </thead>
                <tbody>
                  {res.rows.map((r) => (
                    <tr key={r.label}>
                      <th scope="row">{r.label}</th>
                      <td data-kind={r.fk}>{r.f}</td>
                      <td data-kind={r.gk}>{r.g}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }
      computed={res?.checks ?? []}
      result={res?.explain ?? null}
      code={[
        { lang: 'css', code: v.flex.css, label: 'Flexbox: CSS' },
        { lang: 'html', code: flexHtml, label: 'Flexbox: HTML' },
        { lang: 'css', code: v.grid.css, label: 'Grid: CSS' },
        { lang: 'html', code: gridHtml, label: 'Grid: HTML' },
      ]}
      note={
        <>
          Alle Werte misst dein Browser live in der Vorschau (<code>getBoundingClientRect()</code>,{' '}
          <code>getComputedStyle()</code>), relativ zur linken Kante des Containers. Inhaltsbreiten (min-/max-content)
          misst er an unsichtbaren Kopien. „Nachgerechnet“ sind eigene Rechnungen, die mit der Messung verglichen
          werden. Farben, Rahmen, <code>box-sizing: border-box</code> und das Nebeneinander der beiden Varianten dienen
          nur der Darstellung und stehen nicht im gezeigten Code. Ist die Vorschau schmaler als die eingestellte
          Breite, wird der Container begrenzt.
        </>
      }
    />
  );
}

type Kind = 'good' | 'bad' | undefined;
interface Row {
  label: string;
  f: string;
  g: string;
  fk?: Kind;
  gk?: Kind;
}

const widths = (vm: VM, idx: number[]) => idx.map((i) => fmt(vm.items[i].w)).join(' · ');

/**
 * Vergleicht linke und rechte Kanten der Items jeder weiteren Zeile mit Zeile 1 (gleicher Index in der Zeile).
 * Gemeldet wird die erste Zeile, die abweicht.
 */
function edges(vm: VM): { text: string; aligned: boolean | null; diff: number } {
  if (vm.rows.length < 2) return { text: 'nur eine Zeile', aligned: null, diff: 0 };
  const r1 = vm.rows[0];
  for (let z = 1; z < vm.rows.length; z++) {
    let diff = 0;
    vm.rows[z].forEach((i, k) => {
      const a = vm.items[r1[k]];
      const b = vm.items[i];
      if (!a) return;
      diff = Math.max(diff, Math.abs(a.x - b.x), Math.abs(a.r - b.r));
    });
    if (diff >= 0.75) return { text: `Zeile ${z + 1} versetzt (bis ${fmt(diff)} px)`, aligned: false, diff };
  }
  return { text: 'alle Zeilen fluchten', aligned: true, diff: 0 };
}

function lastRow(vm: VM): { text: string; stretched: boolean | null } {
  if (vm.rows.length < 2) return { text: '–', stretched: null };
  const first = vm.rows[0];
  const last = vm.rows[vm.rows.length - 1];
  if (last.length === first.length) return { text: `voll (${last.length} ${last.length === 1 ? 'Item' : 'Items'})`, stretched: null };
  const a = vm.items[first[0]].w;
  const b = vm.items[last[0]].w;
  if (b > a + 0.75) return { text: `gestreckt: ${fmt(b)} statt ${fmt(a)} px`, stretched: true };
  if (near(a, b)) return { text: `behält Spaltenbreite (${fmt(b)} px)`, stretched: false };
  return { text: `${fmt(b)} px (Zeile 1: ${fmt(a)} px)`, stretched: false };
}

const contRow = (s: State, m: Measured): Row => ({
  label: 'Containerbreite',
  f: `${fmt(m.f.cont)} px`,
  g: `${fmt(m.g.cont)} px`,
  ...(m.f.cont < s.width - 0.5 ? { fk: 'bad' as const, gk: 'bad' as const } : {}),
});
const wrapperRows = (m: Measured): Row[] => [
  { label: 'div-Wrapper im Markup', f: String(m.f.divs), g: String(m.g.divs) },
  { label: 'Flex-/Grid-Container', f: String(m.f.contexts), g: String(m.g.contexts) },
];

function analyse(s: State, m: Measured): { rows: Row[]; checks: ComputedValue[]; explain: ReactNode } {
  const { f, g } = m;
  const rows: Row[] = [contRow(s, m)];
  const checks: ComputedValue[] = [];
  const parts: ReactNode[] = [];
  if (f.cont < s.width - 0.5) {
    checks.push({
      label: 'Container begrenzt',
      value: `${fmt(f.cont)} px`,
      hint: `eingestellt ${s.width} px, die Vorschau ist schmaler`,
    });
  }

  if (s.scenario === 'cards') {
    const ef = edges(f);
    const eg = edges(g);
    const lf = lastRow(f);
    const lg = lastRow(g);
    rows.push(
      { label: 'Karten pro Zeile', f: f.rows.map((r) => r.length).join(' / '), g: g.rows.map((r) => r.length).join(' / ') },
      {
        label: 'Breiten je Zeile (px)',
        f: f.rows.map((r) => widths(f, r)).join(' | '),
        g: g.rows.map((r) => widths(g, r)).join(' | '),
      },
      {
        label: 'Kanten im Vergleich zu Zeile 1',
        f: ef.text,
        g: eg.text,
        fk: ef.aligned === null ? undefined : ef.aligned ? 'good' : 'bad',
        gk: eg.aligned === null ? undefined : eg.aligned ? 'good' : 'bad',
      },
      {
        label: 'Letzte Zeile',
        f: lf.text,
        g: lg.text,
        fk: lf.stretched ? 'bad' : undefined,
        gk: lg.stretched ? 'bad' : undefined,
      },
      ...wrapperRows(m),
    );

    // Nachrechnung Grid: auto-fill passt so viele Spalten hinein, wie mit Mindestbreite und Gaps Platz haben
    const gap = GAP.cards;
    const nCols = Math.max(1, Math.floor((g.cont + gap) / (CARD_MIN + gap)));
    const col = (g.cont - (nCols - 1) * gap) / nCols;
    const gOk = g.rows[0].length === Math.min(nCols, s.count) && near(g.items[0].w, col);
    checks.push({
      label: 'Grid: Spalten',
      value: `${nCols} × ${fmt(col)} px`,
      hint: gOk
        ? `nachgerechnet: (${fmt(g.cont)} + ${gap}) ÷ (${CARD_MIN} + ${gap}) abgerundet, stimmt mit der Messung`
        : `Hinweis: gemessen ${g.rows[0].length} × ${fmt(g.items[0].w)} px, die Nachrechnung weicht ab`,
    });
    if (s.cardFlex === 'basis') {
      // Jede Flex-Linie teilt ihre Breite gleichmäßig auf (gleiche Basis, gleiches flex-grow)
      const bad = f.rows.some((r) => r.some((i) => !near(f.items[i].w, (f.cont - (r.length - 1) * gap) / r.length)));
      checks.push({
        label: 'Flexbox: Breite pro Linie',
        value: f.rows.map((r) => fmt((f.cont - (r.length - 1) * gap) / r.length)).join(' | '),
        hint: bad
          ? 'Hinweis: Die Messung weicht von der Nachrechnung ab (Inhalt breiter als die Basis?)'
          : 'nachgerechnet: (Linienbreite − Gaps) ÷ Karten in dieser Linie, stimmt mit der Messung',
      });
    } else if (s.cardFlex === 'pct') {
      const exp = (f.cont - 2 * gap) / 3;
      const bad = f.items.some((it) => !near(it.w, exp));
      checks.push({
        label: 'Flexbox: feste Breite',
        value: `${fmt(exp)} px`,
        hint: bad
          ? 'Hinweis: Mindestens eine Karte ist breiter. Die automatische Mindestgröße (min-content) gewinnt.'
          : 'nachgerechnet: (100 % − 2 Gaps) ÷ 3, stimmt mit der Messung',
      });
    }

    const lastLen = g.rows[g.rows.length - 1].length;
    parts.push(
      <p key="g">
        <strong>Grid (layout in):</strong> Der Browser legt zuerst die Spalten fest. <code>auto-fill</code> passt{' '}
        {g.rows[0].length === 1 ? 'eine Spalte' : `${nCols} Spalten`} mit je {fmt(g.items[0].w)} px in{' '}
        {fmt(g.cont)} px. Dann setzt er die Karten der Reihe nach in die Zellen.
        {g.rows.length > 1 && lastLen < g.rows[0].length
          ? ` Die letzte Zeile hat nur ${lastLen === 1 ? 'eine Karte' : `${lastLen} Karten`}, behält aber die Spaltenbreite. Die übrigen Zellen bleiben leer.`
          : ''}
      </p>,
    );
    if (s.cardFlex === 'basis') {
      const fl = f.rows[f.rows.length - 1].length;
      parts.push(
        <p key="f">
          <strong>Flexbox (content out):</strong> Flexbox bricht um, sobald die nächste Karte mit {CARD_MIN} px Basis
          nicht mehr in die Zeile passt. Jede Zeile ist eine eigene Flex-Linie und verteilt ihren freien Platz für sich.{' '}
          {f.rows.length === 1
            ? 'Gerade passen alle Karten in eine Zeile.'
            : lf.stretched
              ? `${fl === 1 ? 'In der letzten Zeile nimmt eine Karte' : `In der letzten Zeile teilen sich ${fl} Karten`} die ganze Breite: ${fmt(f.items[f.rows[f.rows.length - 1][0]].w)} px statt ${fmt(f.items[0].w)} px. Deshalb fluchten die Kanten nicht mehr.`
              : 'Gerade sind alle Zeilen voll. Dann sieht Flexbox aus wie ein Grid. Ändere die Anzahl der Karten, und die letzte Zeile streckt sich.'}
        </p>,
      );
    } else if (s.cardFlex === 'auto') {
      parts.push(
        <p key="f">
          <strong>Flexbox (content out):</strong> Mit <code>flex: 1 1 auto</code> startet jede Karte bei ihrer
          Inhaltsbreite. Wie viele Karten in eine Zeile passen, entscheidet der Text: gerade{' '}
          {f.rows.map((r) => r.length).join(', ')}. Danach verteilt jede Zeile ihren Restplatz für sich. Spalten gibt es
          nicht, nur Zeilen. {ef.aligned === false ? 'Die Kanten fluchten deshalb nicht.' : ''}
        </p>,
      );
    } else {
      const exp = (f.cont - 2 * gap) / 3;
      const bad = f.items.some((it) => !near(it.w, exp));
      parts.push(
        <p key="f">
          <strong>Flexbox mit festen Prozentbreiten:</strong> <code>flex: 0 0 calc(…)</code> imitiert ein Grid mit drei
          Spalten.{' '}
          {bad ? (
            <>
              Trotzdem passen gerade nicht alle Karten in ihre Spalte: Die automatische Mindestgröße (
              <code>min-width: auto</code>) macht mindestens eine Karte breiter als {fmt(exp)} px. Siehe{' '}
              <Link href="/css/flex-min-width/">Automatische Mindestgröße</Link>.
            </>
          ) : (
            <>
              Die Kanten fluchten, aber nur, weil du die Flexibilität abgeschaltet hast. Die Spaltenzahl steckt fest
              im <code>calc()</code>, bei schmalem Container gibt es kein automatisches Umbrechen auf weniger Spalten.
              MDN rät: Wenn du Flex-Items feste Breiten gibst, damit sie mit der Zeile darüber fluchten, ist Grid
              wahrscheinlich die bessere Wahl.
            </>
          )}
        </p>,
      );
    }
  }

  if (s.scenario === 'toolbar') {
    const push = (vm: VM) => vm.items[vm.items.length - 1];
    const narrower = (vm: VM) => vm.items.filter((it, i) => it.w < vm.maxC[i] - 0.75).length;
    const wider = (vm: VM) => vm.items.filter((it, i) => it.w > vm.maxC[i] + 0.75).length;
    const contentText = (vm: VM) => {
      const n = narrower(vm);
      const w = wider(vm);
      if (n === 0 && w === 0) return 'alle = Inhalt';
      return [n > 0 ? `${n} schmaler` : '', w > 0 ? `${w} breiter` : ''].filter(Boolean).join(', ');
    };
    rows.push(
      { label: 'Zeilen', f: String(f.rows.length), g: String(g.rows.length) },
      { label: 'Button-Breiten (px)', f: widths(f, f.items.map((_, i) => i)), g: widths(g, g.items.map((_, i) => i)) },
      {
        label: 'Breite vs. Textbreite',
        f: contentText(f),
        g: contentText(g),
        fk: narrower(f) > 0 ? 'bad' : 'good',
        gk: narrower(g) > 0 ? 'bad' : 'good',
      },
      {
        label: 'Letzter Button rechts',
        f: near(push(f).r, f.cont) ? 'ja' : 'nein',
        g: near(push(g).r, g.cont) ? 'ja' : 'nein',
      },
      {
        label: 'Überlauf',
        f: f.overflow > 0.75 ? `${fmt(f.overflow)} px` : 'keiner',
        g: g.overflow > 0.75 ? `${fmt(g.overflow)} px` : 'keiner',
        fk: f.overflow > 0.75 ? 'bad' : undefined,
        gk: g.overflow > 0.75 ? 'bad' : undefined,
      },
      { label: 'Spalten-Spuren', f: '–', g: String(g.tracks) },
      ...wrapperRows(m),
    );
    checks.push({
      label: 'Grid: Spuren',
      value: `${s.count}`,
      hint:
        g.tracks === s.count
          ? `nachgerechnet: repeat(${s.count - 1}, auto) + 1fr = ${s.count} Spuren, stimmt mit getComputedStyle()`
          : `Hinweis: getComputedStyle() meldet ${g.tracks} Spuren`,
    });
    const fN = narrower(f);
    const gN = narrower(g);
    parts.push(
      <p key="f">
        <strong>Flexbox (content out):</strong> Jeder Button startet bei seiner Inhaltsbreite (
        <code>flex-basis: auto</code>).{' '}
        {fN === 0 ? 'Alle Buttons sind so breit wie ihr Text.' : `${fN} Buttons sind schmaler als ihr Text.`}{' '}
        <code>margin-left: auto</code> am letzten Button schluckt den freien Platz und schiebt ihn nach rechts. Die
        Anzahl der Buttons steht nirgends im CSS.
        {f.rows.length > 1
          ? ` Der Platz reicht nicht für eine Zeile: flex-wrap verteilt die Buttons auf ${f.rows.length} Zeilen, der letzte Button steht rechts in seiner Zeile.`
          : ''}
      </p>,
      <p key="g">
        <strong>Grid (layout in):</strong> Grid braucht vorab eine Spurliste: <code>repeat({s.count - 1}, auto) 1fr</code>
        . Die Zahl hängt an der Anzahl der Buttons. Kommt ein Button dazu, musst du das CSS ändern. Mit{' '}
        <code>grid-auto-flow: column</code> entstehen die Spalten zwar automatisch, dann streckt der Browser aber alle{' '}
        <code>auto</code>-Spalten, und die Buttons werden breiter als ihr Text.
        {g.overflow > 0.75
          ? ` Grid bricht nicht um: Die auto-Spuren schrumpfen bis auf min-content, danach läuft die Leiste ${fmt(g.overflow)} px über.`
          : gN > 0
            ? ` Der Platz wird knapp: ${gN} Spuren sind schmaler als ihr Text, der Text bricht im Button um. In eine neue Zeile wandert nichts.`
            : ''}
      </p>,
    );
  }

  if (s.scenario === 'page') {
    const [fh, fn, fa, ff] = f.items;
    const [gh, gn, ga, gf] = g.items;
    const eqH = (n: Box, a: Box) => near(n.h, a.h) && near(n.y, a.y);
    const full = (vm: VM, h: Box, ft: Box) => near(h.w, vm.cont) && near(ft.w, vm.cont);
    rows.push(
      { label: 'Breite Sidebar | Inhalt', f: `${fmt(fn.w)} | ${fmt(fa.w)}`, g: `${fmt(gn.w)} | ${fmt(ga.w)}` },
      {
        label: 'Sidebar so hoch wie Inhalt',
        f: eqH(fn, fa) ? `ja (${fmt(fa.h)} px)` : `nein (${fmt(fn.h)} | ${fmt(fa.h)})`,
        g: eqH(gn, ga) ? `ja (${fmt(ga.h)} px)` : `nein (${fmt(gn.h)} | ${fmt(ga.h)})`,
      },
      {
        label: 'Kopf/Fuß volle Breite',
        f: full(f, fh, ff) ? 'ja' : 'nein',
        g: full(g, gh, gf) ? 'ja' : 'nein',
      },
      {
        label: 'Kante Inhalt ↔ Kopfzeile rechts',
        f: near(fa.r, fh.r) ? 'fluchten' : `versetzt (${fmt(Math.abs(fa.r - fh.r))} px)`,
        g: near(ga.r, gh.r) ? 'fluchten' : `versetzt (${fmt(Math.abs(ga.r - gh.r))} px)`,
      },
      ...wrapperRows(m),
    );
    const expMain = (vm: VM) => vm.cont - NAV_W - GAP.page;
    const ok = near(fa.w, expMain(f)) && near(ga.w, expMain(g)) && near(fn.w, NAV_W) && near(gn.w, NAV_W);
    checks.push({
      label: 'Breite Inhalt',
      value: `${fmt(expMain(g))} px`,
      hint: ok
        ? `nachgerechnet: ${fmt(g.cont)} − ${NAV_W} (Sidebar) − ${GAP.page} (gap), stimmt in beiden Varianten`
        : `Hinweis: gemessen ${fmt(fa.w)} px (Flexbox) und ${fmt(ga.w)} px (Grid)`,
    });
    parts.push(
      <p key="same">
        <strong>Das Ergebnis ist gleich:</strong> Sidebar {fmt(gn.w)} px, Inhalt {fmt(ga.w)} px.{' '}
        {eqH(fn, fa) && eqH(gn, ga)
          ? `Sidebar und Inhalt sind in beiden Varianten gleich hoch (${fmt(ga.h)} px): Flex-Items werden in der Querachse gestreckt, Grid-Items in ihrer Zeile.`
          : ''}{' '}
        Der Unterschied steckt im Markup und darin, wo das Layout beschrieben ist.
      </p>,
      <p key="f">
        <strong>Flexbox:</strong> Ein Flex-Container ordnet nur in einer Richtung an. Für „Kopf, Mitte, Fuß
        untereinander“ und „Sidebar neben Inhalt“ brauchst du zwei Container, also den zusätzlichen Wrapper{' '}
        <code>.middle</code> ({f.divs} div statt {g.divs}). Soll die Sidebar nach rechts, änderst du die
        Reihenfolge im HTML oder setzt <code>order</code>.
      </p>,
      <p key="g">
        <strong>Grid:</strong> Ein Container beschreibt beide Richtungen. <code>grid-template-areas</code> zeigt das
        Layout fast als Bild. Für eine Sidebar rechts änderst du nur Areas und Spalten. In beiden Varianten ist die
        Sidebar selbst ein Flex-Container: Grid für die Seite, Flexbox für die Komponente.
      </p>,
    );
  }

  if (s.scenario === 'form') {
    const xs = (vm: VM) => vm.items.map((it) => it.x);
    const alignedX = (vm: VM) => xs(vm).every((x) => near(x, xs(vm)[0]));
    rows.push(
      {
        label: 'Linke Kante der Felder (px)',
        f: alignedX(f) ? `fluchten (${fmt(xs(f)[0])})` : `versetzt: ${xs(f).map(fmt).join(' · ')}`,
        g: alignedX(g) ? `fluchten (${fmt(xs(g)[0])})` : `versetzt: ${xs(g).map(fmt).join(' · ')}`,
        fk: alignedX(f) ? 'good' : 'bad',
        gk: alignedX(g) ? 'good' : 'bad',
      },
      {
        label: 'Label-Breiten (px)',
        f: f.labels.map((l) => fmt(l.w)).join(' · '),
        g: g.labels.map((l) => fmt(l.w)).join(' · '),
      },
      {
        label: 'Feld-Breiten (px)',
        f: f.items.map((it) => fmt(it.w)).join(' · '),
        g: g.items.map((it) => fmt(it.w)).join(' · '),
      },
      ...wrapperRows(m),
    );
    // auto-Spur neben minmax(0, 1fr): so breit wie das längste Label (max-content), höchstens der Platz ohne gap,
    // mindestens das breiteste min-content
    const maxMax = Math.max(...g.maxC);
    const maxMin = Math.max(...g.minC);
    const avail = g.cont - GAP.form;
    const expCol = Math.min(maxMax, Math.max(maxMin, avail));
    const colOk = near(g.labels[0].w, expCol, 1);
    checks.push({
      label: 'Grid: Label-Spalte',
      value: `${fmt(expCol)} px`,
      hint: colOk
        ? `nachgerechnet: längstes Label (max-content ${fmt(maxMax)} px)${expCol < maxMax - 0.5 ? ', begrenzt durch den Platz' : ''}, stimmt mit der Messung`
        : `Hinweis: gemessen ${fmt(g.labels[0].w)} px, die Nachrechnung weicht ab`,
    });
    const expF = f.labels.map((_, i) => Math.min(f.maxC[i], Math.max(f.minC[i], f.cont - GAP.form)));
    const fOk = f.labels.every((l, i) => near(l.w, expF[i], 1));
    checks.push({
      label: 'Flexbox: Label-Breiten',
      value: expF.map(fmt).join(' · '),
      hint: fOk
        ? 'nachgerechnet: jedes Label so breit wie sein Text (max-content), stimmt mit der Messung'
        : 'Hinweis: Die Messung weicht von der Nachrechnung ab',
    });
    parts.push(
      <p key="f">
        <strong>Flexbox:</strong> Jede Zeile ist ein eigener Flex-Container und weiß nichts von den anderen. Das Label
        ist so breit wie sein Text, also beginnt jedes Feld woanders
        {alignedX(f) ? '. Gerade sind alle Labels zufällig gleich breit.' : `: bei ${xs(f).map(fmt).join(', ')} px.`}{' '}
        Mit Flexbox allein gleichst du das nur über eine feste Label-Breite aus, also indem du die Flexibilität
        abschaltest.
      </p>,
      <p key="g">
        <strong>Grid:</strong> Alle Labels liegen in derselben Spalte. <code>auto</code> macht sie so breit wie das
        längste Label ({fmt(g.labels[0].w)} px), alle Felder beginnen bei {fmt(xs(g)[0])} px. Dafür müssen Label und
        Feld direkte Kinder des Grids sein: {g.divs === 0 ? 'kein' : g.divs} Zeilen-Wrapper.
        {expCol < maxMax - 0.5
          ? ' Der Platz reicht nicht für das längste Label in einer Zeile: Die auto-Spalte schrumpft, Labels brechen um.'
          : ''}
      </p>,
      <p key="sub">
        Brauchst du die Zeilen-Wrapper trotzdem, etwa für eine Fehlermeldung pro Zeile, hilft{' '}
        <code>grid-template-columns: subgrid</code> an der Zeile: Sie übernimmt die Spalten des Formulars (mehr im
        Abschnitt „Subgrid“ unten).
      </p>,
    );
  }

  return { rows, checks, explain: <>{parts}</> };
}
