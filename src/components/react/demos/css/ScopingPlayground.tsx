'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { compareSpec, formatSpec, specificity, type Spec } from './SpecificityPlayground';
import '../../../../styles/demos/scoping.css';

/*
 * Scoping-Ansätze im Vergleich. Eine Seite mit globalem CSS und eine Komponente "demo-card".
 * Die Komponente gibt es in fünf Varianten: globales CSS, BEM-Namen, CSS Modules (feste Beispielausgabe),
 * Angular Emulated (feste Beispielausgabe) und echter Shadow DOM (Declarative Shadow DOM).
 *
 * Die Vorschau ist ein eigenes iframe mit sandbox="allow-same-origin" ohne allow-scripts.
 * Nicht LivePreview: LivePreview setzt den Body per innerHTML, und innerHTML erzeugt aus
 * <template shadowrootmode> keinen Shadow Root. Hier steht das ganze Dokument im srcdoc und läuft durch den HTML-Parser.
 * Alle Inhalte sind fester Code dieser Datei. Nutzereingaben gibt es nicht.
 */

type Mode = 'global' | 'bem' | 'modules' | 'emulated' | 'shadow';
type PageSel = 'class' | 'desc' | 'id';
type Insert = 'parser' | 'innerHTML' | 'setHTMLUnsafe';

const COLOR = {
  pageTitle: '#b0125b', // magenta, Seiten-Regel für .title
  compTitle: '#1d5fb8', // blau, Komponenten-Regel für den Titel
  accent: '#c2410c', // orange, Custom Property --accent der Seite
  pageHost: '#fff3c4', // gelb, Seiten-Regel für demo-card
  compRoot: '#e6f0fb', // hellblau, Komponenten-Regel für das äußere Element
  text: '#1e1226',
};

/** Beispiel-Hash nach dem Muster von Lightning CSS (Hash + lokaler Name). Echte Werte erzeugt das Build-Tool. */
const HASH = 'x7Kq2a';
/** Beispiel-ID nach dem Muster von Angular (App-ID "ng" + Komponenten-ID). Echte Werte erzeugt Angular. */
const NG = 'ng-c4187';

const PAGE_SEL: Record<PageSel, string> = { class: '.title', desc: '.page .title', id: '#app .title' };

const MODES: { value: Mode; label: string }[] = [
  { value: 'global', label: 'Globales CSS (kein Scoping)' },
  { value: 'bem', label: 'Namenskonvention (BEM)' },
  { value: 'modules', label: 'CSS Modules (Beispielausgabe)' },
  { value: 'emulated', label: 'Angular Emulated (Beispielausgabe)' },
  { value: 'shadow', label: 'Echter Shadow DOM' },
];

interface ModeDef {
  /** Selektor des Titels im Komponenten-CSS, so wie er im Browser ankommt */
  titleSel: string;
  rootSel: string;
  /** Wie du es schreibst */
  authored: { file: string; root: string; title: string };
  /** Trägt der Titel im Light DOM die Klasse "title"? Dann kann die Seiten-Regel ihn treffen. */
  titleHasPageClass: boolean;
}

const DEF: Record<Mode, ModeDef> = {
  global: {
    titleSel: '.title',
    rootSel: '.card',
    authored: { file: 'card.css (global)', root: '.card', title: '.title' },
    titleHasPageClass: true,
  },
  bem: {
    titleSel: '.card__title',
    rootSel: '.card',
    authored: { file: 'card.css (global, BEM-Namen)', root: '.card', title: '.card__title' },
    titleHasPageClass: false,
  },
  modules: {
    titleSel: `.${HASH}_title`,
    rootSel: `.${HASH}_card`,
    authored: { file: 'card.module.css', root: '.card', title: '.title' },
    titleHasPageClass: false,
  },
  emulated: {
    titleSel: `.title[_ngcontent-${NG}]`,
    rootSel: `[_nghost-${NG}]`,
    authored: { file: 'card.component.css', root: ':host', title: '.title' },
    titleHasPageClass: true,
  },
  shadow: {
    titleSel: '.title',
    rootSel: ':host',
    authored: { file: '<style> im Shadow Root', root: ':host', title: '.title' },
    titleHasPageClass: false,
  },
};

const rootBody = (sel: string) => `${sel} {
  display: block;
  padding: 10px 14px;
  border-radius: 10px;
  background: ${COLOR.compRoot};
  border-left: 6px solid var(--accent, #888);
}`;
const titleBody = (sel: string) => `${sel} {
  margin: 0 0 4px;
  font-size: 17px;
  color: ${COLOR.compTitle};
}`;
const compCss = (root: string, title: string) => `${rootBody(root)}\n${titleBody(title)}`;

function pageCss(sel: PageSel) {
  return `/* Globales Stylesheet der Seite */
:root { --accent: ${COLOR.accent}; }
body { font-family: Georgia, serif; color: ${COLOR.text}; }
h3 { text-transform: uppercase; letter-spacing: 0.04em; }
${PAGE_SEL[sel]} { color: ${COLOR.pageTitle}; }
demo-card { background: ${COLOR.pageHost}; }`;
}

// Nur Darstellung, gilt in allen Varianten gleich und setzt nichts, was gemessen wird
const VISUAL_CSS = `body{margin:0;padding:14px;font-size:16px;line-height:1.5}
.page>h3{margin:0 0 10px;font-size:17px}
p{margin:0}`;

function componentHtml(mode: Mode, indent = '  '): string {
  const i = indent;
  switch (mode) {
    case 'global':
      return `${i}<demo-card class="card">\n${i}  <h3 class="title">Titel der Komponente</h3>\n${i}  <p>Text in der Komponente</p>\n${i}</demo-card>`;
    case 'bem':
      return `${i}<demo-card class="card">\n${i}  <h3 class="card__title">Titel der Komponente</h3>\n${i}  <p>Text in der Komponente</p>\n${i}</demo-card>`;
    case 'modules':
      return `${i}<demo-card class="${HASH}_card">\n${i}  <h3 class="${HASH}_title">Titel der Komponente</h3>\n${i}  <p>Text in der Komponente</p>\n${i}</demo-card>`;
    case 'emulated':
      return `${i}<demo-card _nghost-${NG}="">\n${i}  <h3 _ngcontent-${NG}="" class="title">Titel der Komponente</h3>\n${i}  <p _ngcontent-${NG}="">Text in der Komponente</p>\n${i}</demo-card>`;
    case 'shadow': {
      const css = compCss(':host', '.title')
        .split('\n')
        .map((l) => `${i}      ${l}`)
        .join('\n');
      return `${i}<demo-card>\n${i}  <template shadowrootmode="open">\n${i}    <style>\n${css}\n${i}    </style>\n${i}    <h3 class="title">Titel der Komponente</h3>\n${i}    <p>Text in der Komponente</p>\n${i}  </template>\n${i}</demo-card>`;
    }
  }
}

const PAGE_HEADING = `  <h3 class="title">Überschrift der Seite</h3>`;

interface Config {
  mode: Mode;
  pageSel: PageSel;
  pageLast: boolean;
  insert: Insert;
}

const START: Config = { mode: 'emulated', pageSel: 'class', pageLast: false, insert: 'parser' };

const configKey = (c: Config) => `${c.mode}|${c.pageSel}|${c.pageLast ? 1 : 0}|${c.mode === 'shadow' ? c.insert : 'parser'}`;

/** Komponenten-CSS, wie es im Dokument ankommt (bei Shadow DOM steht es im Shadow Root, nicht im head) */
const outputCompCss = (mode: Mode) => (mode === 'shadow' ? '' : compCss(DEF[mode].rootSel, DEF[mode].titleSel));

function buildDoc(c: Config): { srcDoc: string; body: string } {
  const usesMount = c.mode === 'shadow' && c.insert !== 'parser';
  const body = `<main class="page" id="app">\n${PAGE_HEADING}\n${usesMount ? '  <div id="mount"></div>' : componentHtml(c.mode)}\n</main>`;
  const page = `<style id="page-css">${pageCss(c.pageSel)}</style>`;
  const comp = c.mode === 'shadow' ? '' : `<style id="comp-css">${outputCompCss(c.mode)}</style>`;
  const sheets = c.pageLast ? comp + page : page + comp;
  const srcDoc = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="pg-key" content="${configKey(c)}"><style>${VISUAL_CSS}</style>${sheets}</head><body>${body}</body></html>`;
  return { srcDoc, body };
}

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
const RGB = {
  pageTitle: hexToRgb(COLOR.pageTitle),
  compTitle: hexToRgb(COLOR.compTitle),
  accent: hexToRgb(COLOR.accent),
  pageHost: hexToRgb(COLOR.pageHost),
  compRoot: hexToRgb(COLOR.compRoot),
};

interface Measured {
  key: string;
  /** "open", "closed" oder null (kein Shadow Root) */
  shadowRoot: string | null;
  /** Steht noch ein <template> im Komponenten-Element (Shadow Root nicht entstanden)? */
  templateLeft: boolean;
  /** setHTMLUnsafe gibt es in diesem Browser nicht */
  noSetHTMLUnsafe: boolean;
  title: null | { color: string; textTransform: string; fontFamily: string; matchesPageSel: boolean };
  rootBorder: string;
  rootBg: string;
  pageHeadingColor: string;
}

/** Sucht das Komponenten-Element und misst alles mit getComputedStyle des iframes */
function measure(doc: Document, c: Config): Measured {
  const win = doc.defaultView!;
  const cs = (el: Element) => win.getComputedStyle(el);
  let noSetHTMLUnsafe = false;

  // Shadow-DOM-Variante mit innerHTML bzw. setHTMLUnsafe: Die Seite fügt festen Code (aus dieser Datei) ein
  const mount = doc.getElementById('mount');
  if (mount && !mount.firstElementChild) {
    const html = componentHtml('shadow', '');
    if (c.insert === 'innerHTML') mount.innerHTML = html;
    else {
      const m = mount as Element & { setHTMLUnsafe?: (s: string) => void };
      if (typeof m.setHTMLUnsafe === 'function') m.setHTMLUnsafe(html);
      else noSetHTMLUnsafe = true;
    }
  }

  const host = doc.querySelector('demo-card');
  const pageHeading = doc.querySelector('.page > h3')!;
  const root = host?.shadowRoot ?? null;
  // Im Shadow DOM liegt der Titel im Shadow Root, sonst im Light DOM. Bei innerHTML steckt er im inerten template.
  const titleEl = c.mode === 'shadow' ? (root?.querySelector('h3') ?? null) : (host?.querySelector('h3') ?? null);
  let matchesPageSel = false;
  if (titleEl) {
    try {
      matchesPageSel = titleEl.matches(PAGE_SEL[c.pageSel]);
    } catch {
      matchesPageSel = false;
    }
  }
  const t = titleEl ? cs(titleEl) : null;
  const h = host ? cs(host) : null;
  return {
    key: configKey(c),
    shadowRoot: root ? root.mode : null,
    templateLeft: !!host?.querySelector(':scope > template'),
    noSetHTMLUnsafe,
    title: t ? { color: t.color, textTransform: t.textTransform, fontFamily: t.fontFamily, matchesPageSel } : null,
    rootBorder: h?.borderLeftColor ?? '',
    rootBg: h?.backgroundColor ?? '',
    pageHeadingColor: cs(pageHeading).color,
  };
}

/** Eigene Berechnung: Was sollte passieren? Wird mit der Messung verglichen. */
function predict(c: Config) {
  const def = DEF[c.mode];
  const pageSpec = specificity(PAGE_SEL[c.pageSel]);
  // :host hat laut CSS Shadow Module die Spezifität einer Pseudoklasse. Der Rechner kennt :host bewusst nicht.
  const titleSpec: Spec = specificity(def.titleSel);
  const rootSpec: Spec = c.mode === 'shadow' ? [0, 1, 0] : specificity(def.rootSel);
  const hostSpec = specificity('demo-card');
  const titleRendered = !(c.mode === 'shadow' && c.insert === 'innerHTML');

  // Titelfarbe: Erreicht die Seiten-Regel den Titel? Dann Spezifität, dann Reihenfolge.
  let titleWinner: 'page' | 'comp' = 'comp';
  let titleReason: 'nomatch' | 'context' | 'spec' | 'order' = 'nomatch';
  if (c.mode === 'shadow') titleReason = 'context';
  else if (def.titleHasPageClass) {
    const cmp = compareSpec(pageSpec, titleSpec);
    if (cmp !== 0) {
      titleWinner = cmp > 0 ? 'page' : 'comp';
      titleReason = 'spec';
    } else {
      titleWinner = c.pageLast ? 'page' : 'comp';
      titleReason = 'order';
    }
  }

  // Hintergrund des Komponenten-Elements: Seite "demo-card" (0,0,1) gegen die Wurzel-Regel der Komponente
  let bgWinner: 'page' | 'comp';
  if (c.mode === 'shadow') bgWinner = 'page'; // Kontext: bei normalen Regeln gewinnt der äußere Kontext
  else {
    const cmp = compareSpec(hostSpec, rootSpec);
    bgWinner = cmp > 0 ? 'page' : cmp < 0 ? 'comp' : c.pageLast ? 'page' : 'comp';
  }

  // Leck nach außen: Trifft der Titel-Selektor der Komponente die Überschrift der Seite?
  let leaks = false;
  if (c.mode === 'global') {
    const cmp = compareSpec(titleSpec, pageSpec);
    leaks = cmp > 0 || (cmp === 0 && !c.pageLast);
  }

  return {
    pageSpec,
    titleSpec,
    rootSpec,
    hostSpec,
    titleRendered,
    titleWinner,
    titleReason,
    bgWinner,
    leaks,
    typeSelReaches: c.mode !== 'shadow',
  };
}

const yesNo = (v: boolean | null) =>
  v === null ? <span className="sco-no">–</span> : <span className={v ? 'sco-yes' : 'sco-no'}>{v ? 'ja' : 'nein'}</span>;

export default function ScopingPlayground() {
  const [c, setC] = useState<Config>(START);
  const [m, setM] = useState<Measured | null>(null);
  const [height, setHeight] = useState(170);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const key = configKey(c);
  const { srcDoc, body } = buildDoc(c);
  const p = predict(c);
  const cur = m?.key === key ? m : null;

  const run = useCallback(
    (doc: Document) => {
      setM(measure(doc, c));
      setHeight(Math.max(140, Math.ceil(doc.documentElement.offsetHeight)));
    },
    // c ändert sich genau dann, wenn sich key ändert
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  // Das iframe wird pro Einstellung neu eingehängt (key). So entsteht kein Eintrag im Verlauf.
  // Es kann vor der Hydration fertig geladen sein: deshalb nachfassen, bis das richtige Dokument da ist.
  useEffect(() => {
    const ready = () => {
      const d = frameRef.current?.contentDocument;
      if (d && d.readyState === 'complete' && d.querySelector('meta[name="pg-key"]')?.getAttribute('content') === key) {
        run(d);
        return true;
      }
      return false;
    };
    if (ready()) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      if (ready() || ++tries > 200) window.clearInterval(timer);
    }, 50);
    return () => window.clearInterval(timer);
  }, [key, run]);

  // Höhe nachführen, wenn sich die Breite ändert (z.B. Handy drehen)
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const ro = new ResizeObserver(() => {
      const d = frame.contentDocument;
      if (d?.documentElement) setHeight(Math.max(140, Math.ceil(d.documentElement.offsetHeight)));
    });
    ro.observe(frame);
    return () => ro.disconnect();
  }, [key]);

  // ---------- Messung auswerten
  const t = cur?.title ?? null;
  const measuredTitle: 'page' | 'comp' | 'other' | null = t
    ? t.color === RGB.pageTitle
      ? 'page'
      : t.color === RGB.compTitle
        ? 'comp'
        : 'other'
    : null;
  const measuredBg: 'page' | 'comp' | 'other' | null = cur
    ? cur.rootBg === RGB.pageHost
      ? 'page'
      : cur.rootBg === RGB.compRoot
        ? 'comp'
        : 'other'
    : null;
  const pageRuleWins = measuredTitle === null ? null : measuredTitle === 'page';
  const typeReaches = t ? t.textTransform === 'uppercase' : null;
  const fontInherited = t ? /georgia/i.test(t.fontFamily) : null;
  const accentCrosses = cur && (c.mode !== 'shadow' || cur.shadowRoot) ? cur.rootBorder === RGB.accent : null;
  const hostRuleWins = measuredBg === null ? null : measuredBg === 'page';
  const leaksOut = cur ? cur.pageHeadingColor === RGB.compTitle : null;

  const rendered = !!t;
  const mis = (measured: boolean | null, expected: boolean) =>
    cur && rendered && measured !== null && measured !== expected ? (
      <span className="sco-mismatch">Erwartet war „{expected ? 'ja' : 'nein'}“. Rechnung und Browser sind sich nicht einig.</span>
    ) : null;

  const pageSelText = PAGE_SEL[c.pageSel];
  const def = DEF[c.mode];

  const rows: { label: ReactNode; value: boolean | null; expected: boolean }[] = [
    {
      label: (
        <>
          Seiten-Regel <code>{pageSelText}</code> färbt den Titel der Komponente
        </>
      ),
      value: pageRuleWins,
      expected: p.titleWinner === 'page',
    },
    {
      label: (
        <>
          Seiten-Regel <code>h3</code> (Typselektor) erreicht den Titel
        </>
      ),
      value: typeReaches,
      expected: p.typeSelReaches,
    },
    {
      label: (
        <>
          Vererbung: <code>font-family</code> vom <code>body</code> der Seite
        </>
      ),
      value: fontInherited,
      expected: true,
    },
    {
      label: (
        <>
          Custom Property <code>--accent</code> der Seite kommt an
        </>
      ),
      value: accentCrosses,
      expected: true,
    },
    {
      label: (
        <>
          Seiten-Regel <code>demo-card</code> setzt den Hintergrund des Komponenten-Elements
        </>
      ),
      value: hostRuleWins,
      expected: p.bgWinner === 'page',
    },
    {
      label: <>Komponenten-CSS färbt die Überschrift der Seite (Leck nach außen)</>,
      value: leaksOut,
      expected: p.leaks,
    },
  ];

  const computed: ComputedValue[] = cur
    ? [
        ...(c.mode === 'shadow'
          ? [
              {
                label: 'host.shadowRoot',
                value: cur.shadowRoot ? `ShadowRoot (mode: ${cur.shadowRoot})` : 'null',
                hint: cur.templateLeft ? 'das <template> steht noch im DOM' : 'das <template> ist ersetzt',
              },
            ]
          : []),
        { label: 'Titel: color', value: t?.color ?? 'kein Titel gerendert', hint: 'getComputedStyle am h3 der Komponente' },
        { label: 'Titel: text-transform', value: t?.textTransform ?? '–' },
        { label: 'Titel: font-family', value: t?.fontFamily ?? '–', hint: 'geerbt, die Komponente setzt keine Schrift' },
        { label: 'Titel passt zu matches()', value: t ? (t.matchesPageSel ? 'true' : 'false') : '–', hint: `titel.matches('${pageSelText}')` },
        { label: 'demo-card: border-left-color', value: cur.rootBorder, hint: 'aus var(--accent, #888)' },
        { label: 'demo-card: background-color', value: cur.rootBg },
        { label: 'Seiten-Überschrift: color', value: cur.pageHeadingColor },
      ]
    : [];

  const authoredCss = compCss(def.authored.root, def.authored.title);
  const code: { lang: 'css' | 'html'; code: string; label: string }[] = [
    { lang: 'css', code: pageCss(c.pageSel), label: 'Seiten-CSS (global)' },
    { lang: 'css', code: authoredCss, label: `Komponenten-CSS, wie du es schreibst (${def.authored.file})` },
  ];
  if (c.mode === 'modules' || c.mode === 'emulated') {
    code.push({
      lang: 'css',
      code: outputCompCss(c.mode),
      label: 'So kommt es im Browser an (feste Beispielausgabe, vereinfacht)',
    });
  }
  code.push({
    lang: 'html',
    code:
      c.mode === 'shadow' && c.insert !== 'parser'
        ? `${body}\n\n<!-- Danach setzt die Seite per ${c.insert === 'innerHTML' ? 'mount.innerHTML' : 'mount.setHTMLUnsafe()'} diesen Code ein: -->\n${componentHtml('shadow', '')}`
        : body,
    label: c.mode === 'modules' || c.mode === 'emulated' ? 'HTML im Browser (Beispielausgabe, vereinfacht)' : 'HTML im Browser',
  });

  return (
    <Playground
      title="Was hält welcher Scoping-Ansatz ab?"
      task={
        <p>
          Dieselbe Karte mit fünf Ansätzen. Die Seite hat globales CSS: eine Regel für <code>.title</code>, eine für alle{' '}
          <code>h3</code>, eine Schrift am <code>body</code>, eine Custom Property und eine Regel für <code>demo-card</code>. Wechsle
          den Ansatz und miss, was in die Komponente hineinkommt und was aus ihr herausläuft. Mach danach die Seiten-Regel
          spezifischer.
        </p>
      }
      onReset={() => setC(START)}
      controls={
        <>
          <Select label="Ansatz" value={c.mode} options={MODES} onChange={(v) => setC((x) => ({ ...x, mode: v }))} />
          <Select
            label="Selektor der Seiten-Regel für den Titel"
            value={c.pageSel}
            options={[
              { value: 'class', label: '.title (0, 1, 0)' },
              { value: 'desc', label: '.page .title (0, 2, 0)' },
              { value: 'id', label: '#app .title (1, 1, 0)' },
            ]}
            onChange={(v) => setC((x) => ({ ...x, pageSel: v }))}
          />
          <Toggle
            label="Seiten-CSS nach dem Komponenten-CSS laden"
            hint={c.pageLast ? 'Bei Gleichstand gewinnt jetzt die Seite.' : 'Bei Gleichstand gewinnt das Komponenten-CSS.'}
            checked={c.pageLast}
            onChange={(v) => setC((x) => ({ ...x, pageLast: v }))}
          />
          {c.mode === 'shadow' && (
            <Segmented
              label="Shadow Root entsteht durch"
              value={c.insert}
              options={[
                { value: 'parser', label: 'HTML-Parser' },
                { value: 'innerHTML', label: 'innerHTML' },
                { value: 'setHTMLUnsafe', label: 'setHTMLUnsafe()' },
              ]}
              onChange={(v) => setC((x) => ({ ...x, insert: v }))}
            />
          )}
        </>
      }
      preview={
        <iframe
          key={key}
          ref={frameRef}
          title="Vorschau: Seite mit Komponente"
          className="pg-frame"
          sandbox="allow-same-origin"
          srcDoc={srcDoc}
          style={{ height }}
        />
      }
      aside={
        <div className="pg-diagram sco-panel">
          <div className="sco-scroll" tabIndex={0} role="region" aria-label="Prüftabelle: Was kommt durch?">
            <table className="sco-table">
              <caption>Was kommt durch? (im Browser gemessen)</caption>
              <thead>
                <tr>
                  <th scope="col">Prüfung</th>
                  <th scope="col">Gemessen</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <th scope="row">{r.label}</th>
                    <td>
                      {cur && rendered ? yesNo(r.value) : yesNo(null)}
                      {mis(r.value, r.expected)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <SpecLine c={c} p={p} />
        </div>
      }
      computed={computed}
      result={<Explain c={c} p={p} cur={cur} measuredTitle={measuredTitle} />}
      code={code}
      note={
        <>
          Gemessen wird mit <code>getComputedStyle</code> im Vorschau-iframe. Die Ausgaben für CSS Modules und Angular sind feste
          Beispiele dieser Seite nach dem Muster der Werkzeuge, kein echter Build: Hash und Attributnamen erzeugt das Werkzeug.
          In React gäbe es kein eigenes Element wie <code>demo-card</code>, die Komponente würde direkt z.B. ein{' '}
          <code>div</code> rendern. Die Spezifität rechnet der Rechner aus der Lektion{' '}
          <Link href="/css/spezifitaet/">Spezifität</Link>.
        </>
      }
    />
  );
}

function SpecLine({ c, p }: { c: Config; p: ReturnType<typeof predict> }) {
  const def = DEF[c.mode];
  return (
    <div className="sco-spec">
      <p>
        <span className="sco-swatch" style={{ background: COLOR.pageTitle }} aria-hidden="true" />
        Seite: <code>{PAGE_SEL[c.pageSel]}</code> {formatSpec(p.pageSpec)}
      </p>
      <p>
        <span className="sco-swatch" style={{ background: COLOR.compTitle }} aria-hidden="true" />
        Komponente: <code>{def.titleSel}</code> {formatSpec(p.titleSpec)}
        {c.mode === 'emulated' && <> (das Attribut zählt wie eine Klasse)</>}
      </p>
      {c.mode === 'shadow' ? (
        <p>
          Hier zählt die Spezifität nicht: Die Regeln stehen in verschiedenen Bäumen. Für das Element <code>demo-card</code> greift
          der Schritt „Kontext“ der Kaskade vor der Spezifität: <code>:host</code> {formatSpec(p.rootSpec)} verliert gegen{' '}
          <code>demo-card</code> {formatSpec(p.hostSpec)}.
        </p>
      ) : (
        <p>
          Element <code>demo-card</code>: Seite <code>demo-card</code> {formatSpec(p.hostSpec)} gegen Komponente{' '}
          <code>{def.rootSel}</code> {formatSpec(p.rootSpec)}.
        </p>
      )}
    </div>
  );
}

function Explain({
  c,
  p,
  cur,
  measuredTitle,
}: {
  c: Config;
  p: ReturnType<typeof predict>;
  cur: Measured | null;
  measuredTitle: 'page' | 'comp' | 'other' | null;
}) {
  if (!cur) return <p>Die Vorschau wird gemessen …</p>;
  const sel = PAGE_SEL[c.pageSel];

  if (c.mode === 'shadow' && !cur.title) {
    if (cur.noSetHTMLUnsafe) {
      return <p>Dein Browser kennt <code>setHTMLUnsafe()</code> nicht. Deshalb wurde nichts eingefügt.</p>;
    }
    return (
      <>
        <p>
          Kein Shadow Root (<code>host.shadowRoot</code> ist <code>null</code>). <code>innerHTML</code> erzeugt aus{' '}
          <code>&lt;template shadowrootmode&gt;</code> nur ein normales <code>&lt;template&gt;</code>. Sein Inhalt ist inert und wird
          nicht angezeigt. Die Karte bleibt deshalb leer, nur ihr Rahmen aus <code>demo-card</code> ist zu sehen.
        </p>
        <p>
          Declarative Shadow DOM entsteht nur beim Parsen eines Dokuments oder über <code>setHTMLUnsafe()</code> bzw.{' '}
          <code>Document.parseHTMLUnsafe()</code>.
        </p>
      </>
    );
  }

  const parts: ReactNode[] = [];
  switch (c.mode) {
    case 'global':
      parts.push(
        <p key="a">
          Ohne Scoping sind Komponenten-CSS und Seiten-CSS ein Topf. Beide Regeln für <code>.title</code> treffen{' '}
          <strong>beide</strong> Überschriften. Es gewinnt, wer spezifischer ist, bei Gleichstand wer später steht.
        </p>,
        <p key="b">
          {cur.pageHeadingColor === RGB.compTitle
            ? 'Gemessen: Die Überschrift der Seite ist blau. Das Komponenten-CSS läuft nach außen.'
            : 'Gemessen: Die Überschrift der Seite bleibt magenta, und der Titel der Komponente ist es auch. Die Seiten-Regel ist spezifischer oder steht später.'}
        </p>,
      );
      break;
    case 'bem':
      parts.push(
        <p key="a">
          Der Titel heißt jetzt <code>card__title</code>. Die Seiten-Regel <code>{sel}</code> passt nicht mehr. Geschützt ist das
          nur durch die Absprache, Namen nicht doppelt zu vergeben. Typselektoren wie <code>h3</code> treffen weiter.
        </p>,
      );
      break;
    case 'modules':
      parts.push(
        <p key="a">
          Aus <code>.title</code> wurde beim Build <code>.{HASH}_title</code>. Die Seiten-Regel <code>{sel}</code> findet keinen
          Titel mehr, und die Komponenten-Regel trifft die Überschrift der Seite nicht. Alles andere ist normales globales CSS:{' '}
          <code>h3</code>, die geerbte Schrift und <code>--accent</code> kommen an.
        </p>,
      );
      break;
    case 'emulated':
      parts.push(
        <p key="a">
          Angular hängt an jedes Element des Templates ein Attribut und schreibt es in jeden Selektor: <code>.title</code> wird zu{' '}
          <code>.title[_ngcontent-{NG}]</code>. Nach außen ist das dicht. Nach innen nicht: Der Titel hat weiter die Klasse{' '}
          <code>title</code>, die Seiten-Regel <code>{sel}</code> passt.{' '}
          {p.titleReason === 'spec' && p.titleWinner === 'comp' && (
            <>Sie verliert nur, weil das Attribut die Komponenten-Regel spezifischer macht.</>
          )}
          {p.titleReason === 'spec' && p.titleWinner === 'page' && <>Sie ist spezifischer und gewinnt.</>}
          {p.titleReason === 'order' && (
            <>Bei Gleichstand der Spezifität entscheidet die Reihenfolge der Stylesheets: {c.pageLast ? 'die Seite steht später und gewinnt.' : 'das Komponenten-CSS steht später und gewinnt.'}</>
          )}
        </p>,
      );
      break;
    case 'shadow':
      parts.push(
        <p key="a">
          Echter Shadow DOM: Die Regeln der Seite (<code>{sel}</code>, <code>h3</code>) erreichen nichts im Shadow Root, und das{' '}
          <code>&lt;style&gt;</code> im Shadow Root erreicht die Seite nicht. Vererbung und Custom Properties gehen trotzdem durch,
          denn die oberen Elemente im Shadow Tree erben vom Host.
        </p>,
        <p key="b">
          Das Element <code>demo-card</code> selbst gehört zur Seite. Dort entscheidet laut CSS Cascade 5 der Schritt „Kontext“: Bei
          normalen Regeln gewinnt der äußere Kontext. Deshalb ist der Hintergrund gelb, obwohl <code>:host</code> spezifischer ist
          als <code>demo-card</code>.
        </p>,
      );
      if (cur.title?.matchesPageSel) {
        parts.push(
          <p key="c">
            Übrigens: <code>titel.matches(&apos;{sel}&apos;)</code> liefert <code>true</code>. Der Selektor passt also zum Element,
            die Regel wirkt trotzdem nicht. Ein Stylesheet gilt nur für den Baum, in dem es steht.
          </p>,
        );
      } else if (c.pageSel !== 'class') {
        parts.push(
          <p key="c">
            <code>titel.matches(&apos;{sel}&apos;)</code> liefert <code>false</code>: Für Selektoren endet der Shadow Tree am Shadow
            Root, <code>.page</code> ist dort kein Vorfahre.
          </p>,
        );
      }
      if (c.insert === 'setHTMLUnsafe') {
        parts.push(
          <p key="d">
            <code>setHTMLUnsafe()</code> parst Declarative Shadow DOM, anders als <code>innerHTML</code>. Der Shadow Root ist da.
          </p>,
        );
      }
      break;
  }
  if (measuredTitle && measuredTitle !== p.titleWinner) {
    parts.push(
      <p key="x">
        Achtung: Gemessen hat {measuredTitle === 'page' ? 'die Seiten-Regel' : measuredTitle === 'comp' ? 'die Komponenten-Regel' : 'keine der beiden Regeln'}{' '}
        gewonnen, die Rechnung erwartet {p.titleWinner === 'page' ? 'die Seiten-Regel' : 'die Komponenten-Regel'}.
      </p>,
    );
  }
  return <>{parts}</>;
}
