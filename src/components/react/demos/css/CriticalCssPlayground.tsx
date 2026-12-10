'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import Link from 'next/link';
import { Segmented } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/critical-css-devtools.css';

/* ------------------------------------------------------------------------------------------ */
/* Gemeinsame Bausteine                                                                        */
/* ------------------------------------------------------------------------------------------ */

/** Eine Stilregel aus dem CSSOM der Vorschau, mit ihren Treffern */
interface RuleInfo {
  key: string;
  selector: string;
  media: string | null;
  mediaMatches: boolean;
  /** cssText der Regel, so wie der Browser sie serialisiert */
  text: string;
  /** Elemente, die den Selektor jetzt treffen */
  matched: Element[];
  /** Elemente, die den Selektor ohne Zustands-Pseudoklassen treffen (z.B. .btn statt .btn:hover) */
  base: Element[];
  /** Selektor enthält eine Zustands-Pseudoklasse oder ein Pseudo-Element */
  dynamic: boolean;
}

const DYNAMIC = /:(?:hover|focus-visible|focus-within|focus|active|visited|target)\b/g;
const PSEUDO_EL = /::[a-z-]+/g;

function baseSelector(sel: string): string {
  return sel
    .split(',')
    .map((part) => {
      const s = part.replace(DYNAMIC, '').replace(PSEUDO_EL, '').trim();
      // Blieb nur ein Kombinator übrig (".nav > :hover" → ".nav >"), gilt jedes Element
      return s === '' || /[>+~]$/.test(s) ? `${s} *`.trim() : s;
    })
    .join(', ');
}

function qsa(doc: Document, sel: string): Element[] {
  try {
    return Array.from(doc.querySelectorAll(sel));
  } catch {
    return [];
  }
}

/** Liest alle Stilregeln aus <style id="pg-css"> im Vorschau-Dokument (auch in @media) */
function readRules(doc: Document): RuleInfo[] {
  const style = doc.getElementById('pg-css') as HTMLStyleElement | null;
  const sheet = style?.sheet;
  const win = doc.defaultView;
  if (!sheet || !win) return [];
  const out: RuleInfo[] = [];
  const visit = (rules: CSSRuleList, media: string | null, mediaMatches: boolean) => {
    for (const r of Array.from(rules)) {
      // Regeln stammen aus dem iframe (anderer Realm): kein instanceof, sondern Eigenschaften prüfen
      if ('selectorText' in r) {
        const sr = r as CSSStyleRule;
        const selector = sr.selectorText;
        const base = baseSelector(selector);
        out.push({
          key: `${media ?? ''}|${selector}`,
          selector,
          media,
          mediaMatches,
          text: sr.cssText,
          matched: qsa(doc, selector),
          base: base === selector ? [] : qsa(doc, base),
          dynamic: base !== selector,
        });
      } else if ('media' in r && 'cssRules' in r) {
        const mr = r as CSSMediaRule;
        const text = mr.media.mediaText;
        visit(mr.cssRules, text, mediaMatches && win.matchMedia(text).matches);
      }
    }
  };
  visit(sheet.cssRules, null, true);
  return out;
}

/** Verhindert, dass ein Klick auf einen Link die Vorschau selbst navigiert */
const guarded = new WeakSet<Document>();
function guardLinks(doc: Document) {
  if (guarded.has(doc)) return;
  guarded.add(doc);
  doc.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    if (t && t.nodeType === 1 && t.closest('a[href]')) e.preventDefault();
  });
}

/**
 * Zeigt ein iframe in fester Breite und verkleinert es, wenn der Platz nicht reicht.
 * Die Messung im iframe sieht immer die volle Breite.
 */
function ScaledFrame({ width, label, overlay, children }: { width: number; label: string; overlay?: ReactNode; children: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(width);
  const [h, setH] = useState(0);
  useEffect(() => {
    const outer = outerRef.current;
    const box = boxRef.current;
    if (!outer || !box) return;
    const update = () => {
      setAvail(outer.clientWidth || width);
      setH(box.offsetHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(box);
    return () => ro.disconnect();
  }, [width]);
  const scale = Math.min(1, avail / width);
  return (
    <div className="ccss-stage">
      <p className="ccss-scale">
        {label}: iframe {width}px breit{scale < 1 ? `, verkleinert dargestellt (Maßstab ${scale.toFixed(2).replace('.', ',')})` : ''}
      </p>
      <div ref={outerRef} className="ccss-outer" style={{ height: h ? Math.ceil(h * scale) : undefined }}>
        <div ref={boxRef} className="ccss-box" style={{ width, transform: scale < 1 ? `scale(${scale})` : undefined }}>
          {children}
          {overlay}
        </div>
      </div>
    </div>
  );
}

/** Nach einer Breitenänderung selbst neu messen: LivePreview tut das nicht zuverlässig */
function useRemeasure(docRef: RefObject<Document | null>, measure: (doc: Document) => void, deps: unknown[]) {
  const measureRef = useRef(measure);
  measureRef.current = measure;
  useEffect(() => {
    const timers = [60, 300].map((ms) =>
      window.setTimeout(() => {
        if (docRef.current) measureRef.current(docRef.current);
      }, ms),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const fmtPct = (part: number, total: number) => (total ? `${Math.round((part / total) * 100)} %` : '–');

/* ------------------------------------------------------------------------------------------ */
/* 1. Mini-Coverage: Welche Regeln treffen gerade ein Element?                                */
/* ------------------------------------------------------------------------------------------ */

type CovState = 'load' | 'menu' | 'alert';
type CovWidth = '375' | '800';
type Status = 'used' | 'interaction' | 'media' | 'unused';

const COV_CSS = `body { margin: 0; font-family: system-ui, sans-serif; }
.top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; padding: 12px 16px; background: #2a1f33; color: #fff; }
.menu-btn { font: inherit; padding: 6px 10px; }
.menu-btn:focus-visible { outline: 3px solid #f9d3e3; }
.menu-list { display: none; margin: 0; padding: 0; list-style: none; }
.menu.is-open .menu-list { display: block; }
h1 { margin: 16px; font-size: 2rem; }
.lead { margin: 0 16px; }
.btn { display: inline-block; margin: 16px; padding: 10px 16px; border-radius: 8px; background: #c21366; color: #fff; }
.btn:hover { background: #8a1048; }
.alert { margin: 0 16px 16px; padding: 8px 12px; background: #e6f4ea; }
.card { padding: 16px; border: 1px solid #d9cde0; border-radius: 12px; }
@media (min-width: 700px) {
  .menu-btn { display: none; }
  .menu-list { display: flex; gap: 16px; }
  h1 { font-size: 3rem; }
}
@media print {
  .top { display: none; }
}`;

function covHtml(state: CovState): string {
  return `<header class="top">
  <strong>Kaffeerei</strong>
  <nav class="${state === 'menu' ? 'menu is-open' : 'menu'}">
    <button class="menu-btn" type="button">Menü</button>
    <ul class="menu-list"><li>Sorten</li><li>Kontakt</li></ul>
  </nav>
</header>
<main>
  <h1>Frisch geröstet</h1>
  <p class="lead">Bohnen aus kleinen Röstereien, jede Woche neu.</p>
  <a class="btn" href="#bestellen">Jetzt bestellen</a>${state === 'alert' ? '\n  <p class="alert" role="status">Bestellung gespeichert.</p>' : ''}
</main>`;
}

/** Eigene Erwartung je Regel, vor der Messung aufgeschrieben */
function expectStatus(key: string, state: CovState, width: CovWidth): Status {
  const wide = width === '800';
  switch (key) {
    case '|.menu-btn:focus-visible':
    case '|.btn:hover':
      return 'interaction';
    case '|.menu.is-open .menu-list':
      return state === 'menu' ? 'used' : 'unused';
    case '|.alert':
      return state === 'alert' ? 'used' : 'unused';
    case '|.card':
      return 'unused';
    case 'print|.top':
      return 'media';
    default:
      if (key.startsWith('(min-width: 700px)|')) return wide ? 'used' : 'media';
      return 'used';
  }
}

const STATUS_LABEL: Record<Status, string> = {
  used: 'genutzt',
  interaction: 'erst bei Interaktion',
  media: 'Media passt nicht',
  unused: 'kein Element',
};

function statusOf(r: RuleInfo): Status {
  if (!r.mediaMatches) return 'media';
  if (r.matched.length > 0) return 'used';
  if (r.dynamic && r.base.length > 0) return 'interaction';
  return 'unused';
}

interface CovRow {
  key: string;
  label: string;
  status: Status;
  expected: Status;
  chars: number;
}
interface CovResult {
  snap: string;
  rows: CovRow[];
}

const COV_START = { state: 'load' as CovState, width: '375' as CovWidth };

export function CoverageModelPlayground() {
  const [s, setS] = useState(COV_START);
  const [res, setRes] = useState<CovResult | null>(null);
  const docRef = useRef<Document | null>(null);
  const html = covHtml(s.state);
  const snap = `${s.state}|${s.width}`;

  const measure = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      guardLinks(doc);
      const win = doc.defaultView;
      // Erst messen, wenn das iframe die gewählte Breite hat
      if (!win || Math.abs(win.innerWidth - Number(s.width)) > 1) return;
      if (doc.body.innerHTML !== html) return;
      const rows = readRules(doc).map((r) => ({
        key: r.key,
        label: r.media ? `@media ${r.media} { ${r.selector} }` : r.selector,
        status: statusOf(r),
        expected: expectStatus(r.key, s.state, s.width),
        chars: r.text.length,
      }));
      setRes({ snap, rows });
    },
    [html, s.state, s.width, snap],
  );
  useRemeasure(docRef, measure, [snap]);

  const fresh = res && res.snap === snap ? res : null;
  const total = fresh ? fresh.rows.reduce((a, r) => a + r.chars, 0) : 0;
  const used = fresh ? fresh.rows.filter((r) => r.status === 'used').reduce((a, r) => a + r.chars, 0) : 0;
  const later = fresh ? fresh.rows.filter((r) => r.status === 'interaction').reduce((a, r) => a + r.chars, 0) : 0;
  const diff = fresh ? fresh.rows.filter((r) => r.status !== r.expected) : [];
  const count = (st: Status) => (fresh ? fresh.rows.filter((r) => r.status === st).length : 0);

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Regeln im Stylesheet', value: String(fresh.rows.length), hint: 'Stilregeln im CSSOM, auch in @media' },
        { label: 'genutzt (Zeichen)', value: `${used} von ${total} · ${fmtPct(used, total)}`, hint: 'Länge von cssText, ungefähr Bytes' },
        { label: 'erst bei Interaktion', value: `${count('interaction')} Regeln · ${later} Zeichen`, hint: 'Selektor trifft erst mit :hover oder :focus-visible' },
        { label: 'Media passt nicht', value: `${count('media')} Regeln`, hint: 'matchMedia() im iframe' },
        { label: 'kein Element', value: `${count('unused')} Regeln`, hint: 'querySelectorAll() findet nichts' },
      ]
    : [];

  return (
    <Playground
      title="Mini-Coverage: Welche Regeln trifft die Seite?"
      task={
        <p>
          Die Vorschau liest jede Regel aus dem CSSOM und fragt mit <code>querySelectorAll()</code>, ob ein Element sie trifft.
          Schätz vorher: Wie viel Prozent des CSS braucht die Seite nach dem Laden? Öffne dann das Menü, blende die Meldung ein und
          wechsle die Breite.
        </p>
      }
      onReset={() => setS(COV_START)}
      controls={
        <>
          <Segmented
            label="Zustand der Seite"
            value={s.state}
            options={[
              { value: 'load', label: 'nach dem Laden' },
              { value: 'menu', label: 'Menü offen' },
              { value: 'alert', label: 'Meldung da' },
            ]}
            onChange={(v) => setS({ ...s, state: v })}
          />
          <Segmented
            label="Breite der Vorschau"
            value={s.width}
            options={[
              { value: '375', label: '375px' },
              { value: '800', label: '800px' },
            ]}
            onChange={(v) => setS({ ...s, width: v })}
          />
        </>
      }
      preview={
        <ScaledFrame width={Number(s.width)} label="Vorschau">
          <LivePreview title="Vorschau: Seite für die Mini-Coverage" html={html} css={COV_CSS} minHeight={120} onRender={measure} />
        </ScaledFrame>
      }
      aside={
        fresh ? (
          <div className="ccss-cov">
            <div
              className="ccss-bar"
              role="img"
              aria-label={`Modell eines Coverage-Balkens: ${fmtPct(used, total)} genutzt, ${fmtPct(later, total)} erst bei Interaktion, Rest ungenutzt`}
            >
              <span className="ccss-bar-used" style={{ width: `${(used / total) * 100}%` }} />
              <span className="ccss-bar-later" style={{ width: `${(later / total) * 100}%` }} />
            </div>
            <ul className="ccss-rules" aria-label="Regeln und gemessener Status">
              {fresh.rows.map((r) => (
                <li key={r.key} className={`ccss-rule ccss-${r.status}`}>
                  <code>{r.label}</code>
                  <span className="ccss-st">
                    {STATUS_LABEL[r.status]} · {r.chars} Z.
                    {r.status !== r.expected && <strong> (erwartet: {STATUS_LABEL[r.expected]})</strong>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="ccss-wait">Misst …</p>
        )
      }
      computed={computed}
      result={
        fresh ? (
          <>
            <p>
              Gemessen: {fmtPct(used, total)} der Zeichen gehören zu Regeln, die gerade ein Element treffen.{' '}
              {s.state === 'load'
                ? 'Die Regeln für das offene Menü und die Meldung zählen nach dem Laden als ungenutzt, obwohl die Seite sie gleich braucht.'
                : s.state === 'menu'
                  ? 'Die Klasse is-open setzt sonst ein Skript nach einem Klick. Eine Coverage-Aufnahme, die vorher endet, würde diese Regel als ungenutzt melden.'
                  : 'Die Meldung kommt sonst erst nach einer Aktion in den DOM. Vorher findet querySelectorAll() kein Element.'}
            </p>
            <p>
              {s.width === '375'
                ? 'Bei 375px passt (min-width: 700px) nicht: Die drei Regeln darin wirken nicht.'
                : 'Bei 800px passt (min-width: 700px). Der Menü-Button ist versteckt, das Modell zählt .menu-btn:focus-visible trotzdem als „erst bei Interaktion“, weil das Element im DOM steht.'}{' '}
              <code>.card</code> trifft nie etwas: Das wäre echter toter Code.
            </p>
            {diff.length > 0 ? (
              <p className="ccss-warn" role="status">
                {diff.length} Regel(n) weichen von der vorher aufgeschriebenen Erwartung ab.
              </p>
            ) : (
              <p>Alle {fresh.rows.length} Regeln entsprechen der vorher aufgeschriebenen Erwartung.</p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: COV_CSS },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Vereinfachtes Modell, keine echte Coverage. Es prüft nur „trifft der Selektor gerade ein Element?“. Zustände wie{' '}
          <code>:hover</code> entfernt es aus dem Selektor und prüft erneut. Ob ein Element sichtbar ist, prüft es nicht. Das
          Coverage-Panel der Chrome DevTools zeichnet dagegen das Laden und alles auf, was du bis zum Stopp tust. Laut Next.js-Doku
          zählt es Regeln für <code>:hover</code>, <code>:focus</code> oder per JavaScript gesetzte Klassen als ungenutzt, bis du sie
          auslöst. Mehr zum Panel im Abschnitt unten und in{' '}
          <Link href="/performance/devtools-performance/">Das Performance-Panel lesen</Link>.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Above the fold: Welche Regeln braucht der erste Viewport?                               */
/* ------------------------------------------------------------------------------------------ */

type FoldView = 'phone' | 'desktop';
type FoldImg = 'with' | 'without';
const VIEWS: Record<FoldView, { w: number; h: number; label: string }> = {
  phone: { w: 375, h: 667, label: 'Handy 375 × 667' },
  desktop: { w: 1280, h: 720, label: 'Desktop 1280 × 720' },
};

const FOLD_CSS = `body { margin: 0; padding: 0; font: 16px/1.5 system-ui, sans-serif; }
.top { display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #2a1f33; color: #fff; }
.top a { color: #f9d3e3; }
.hero { padding: 24px 16px; }
.hero h1 { margin: 0 0 8px; font-size: 2rem; line-height: 1.15; }
.hero p { margin: 0 0 16px; }
.hero-img { aspect-ratio: 4 / 3; border-radius: 12px; background: linear-gradient(135deg, #f9d3e3, #c21366); }
.cards { display: grid; gap: 16px; padding: 16px; }
.card { padding: 16px; border: 1px solid #d9cde0; border-radius: 12px; }
.card h2 { margin: 0 0 4px; font-size: 1.25rem; }
.quote { margin: 0; padding: 32px 16px; background: #f1edf3; font-size: 1.25rem; }
.foot { padding: 24px 16px; background: #2a1f33; color: #fff; }
.foot a { color: #f9d3e3; }
@media (min-width: 700px) {
  .hero { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: center; padding: 48px 32px; }
  .hero h1 { font-size: 3rem; }
  .cards { grid-template-columns: repeat(3, 1fr); padding: 16px 32px; }
}`;

function foldHtml(img: FoldImg): string {
  const card = (n: number, t: string) =>
    `  <article class="card" data-n="Karte ${n}"><h2>${t}</h2><p>Kräftig, mit wenig Säure. Frisch gemahlen am besten.</p></article>`;
  return `<header class="top" data-n="Header"><strong>Kaffeerei</strong><a href="#konto">Konto</a></header>
<section class="hero" data-n="Hero">
  <div><h1 data-n="h1">Frisch geröstet, jede Woche</h1><p data-n="Text">Bohnen aus kleinen Röstereien. Du wählst Sorte und Mahlgrad, wir rösten und schicken.</p></div>${
    img === 'with' ? '\n  <div class="hero-img" role="img" aria-label="Bild (Platzhalter)" data-n="Bild"></div>' : ''
  }
</section>
<section class="cards">
${card(1, 'Espresso')}
${card(2, 'Filter')}
${card(3, 'Entkoffeiniert')}
</section>
<blockquote class="quote" data-n="Zitat">„Der beste Kaffee im Viertel.“</blockquote>
<footer class="foot" data-n="Footer">Kaffeerei · <a href="#impressum">Impressum</a></footer>`;
}

interface FoldResult {
  snap: string;
  docH: number;
  elements: { name: string; top: number; bottom: number; above: boolean }[];
  rules: { text: string; media: string | null; critical: boolean }[];
}

/** Baut aus den kritischen Regeln einen CSS-Text, Regeln in @media bleiben darin */
function candidateCss(rules: FoldResult['rules']): string {
  const out: string[] = [];
  let open: string | null = null;
  for (const r of rules.filter((x) => x.critical)) {
    if (r.media !== open) {
      if (open) out.push('}');
      if (r.media) out.push(`@media ${r.media} {`);
      open = r.media;
    }
    out.push(r.media ? `  ${r.text}` : r.text);
  }
  if (open) out.push('}');
  return out.join('\n');
}

const FOLD_START = { view: 'phone' as FoldView, img: 'with' as FoldImg };

export function FoldPlayground() {
  const [s, setS] = useState(FOLD_START);
  const [res, setRes] = useState<FoldResult | null>(null);
  const docRef = useRef<Document | null>(null);
  const v = VIEWS[s.view];
  const html = foldHtml(s.img);
  const snap = `${s.view}|${s.img}`;

  const measure = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      guardLinks(doc);
      const win = doc.defaultView;
      if (!win || Math.abs(win.innerWidth - v.w) > 1) return;
      if (doc.body.innerHTML !== html) return;
      // Das iframe wächst mit dem Inhalt. Der „erste Viewport“ ist im Modell der Bereich 0 bis v.h bei Scrollposition 0.
      const isAbove = (el: Element) => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.top < v.h && r.bottom > 0;
      };
      const elements = qsa(doc, '[data-n]').map((el) => {
        const r = el.getBoundingClientRect();
        return { name: el.getAttribute('data-n') ?? '', top: Math.round(r.top), bottom: Math.round(r.bottom), above: isAbove(el) };
      });
      const rules = readRules(doc).map((r) => {
        const hits = r.dynamic ? r.base : r.matched;
        return { text: r.text, media: r.media, critical: r.mediaMatches && hits.some(isAbove) };
      });
      setRes({ snap, docH: Math.ceil(doc.documentElement.offsetHeight), elements, rules });
    },
    [html, snap, v.w, v.h],
  );
  useRemeasure(docRef, measure, [snap]);

  const fresh = res && res.snap === snap ? res : null;
  const crit = fresh ? candidateCss(fresh.rules) : '';
  const total = fresh ? fresh.rules.reduce((a, r) => a + r.text.length, 0) : 0;
  const critChars = fresh ? fresh.rules.filter((r) => r.critical).reduce((a, r) => a + r.text.length, 0) : 0;
  const above = fresh ? fresh.elements.filter((e) => e.above) : [];
  const below = fresh ? fresh.elements.filter((e) => !e.above) : [];
  const cut = fresh ? fresh.elements.filter((e) => e.above && e.bottom > v.h) : [];

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'Regeln im Kandidaten', value: `${fresh.rules.filter((r) => r.critical).length} von ${fresh.rules.length}` },
        { label: 'Zeichen im Kandidaten', value: `${critChars} von ${total} · ${fmtPct(critChars, total)}`, hint: 'Länge von cssText' },
        { label: 'im ersten Viewport', value: above.map((e) => e.name).join(', ') || '–', hint: `getBoundingClientRect: top < ${v.h}px` },
        { label: 'darunter', value: below.map((e) => e.name).join(', ') || '–' },
      ]
    : [];

  return (
    <Playground
      title="Above the fold: ein Kandidat für Critical CSS"
      task={
        <p>
          Die Vorschau misst, welche Elemente bei Scrollposition 0 im ersten Viewport liegen, und sammelt die Regeln, die eines davon
          treffen. Vergleich Handy und Desktop, mit und ohne Bild im Hero. Wie viel vom CSS ist wirklich „kritisch“?
        </p>
      }
      onReset={() => setS(FOLD_START)}
      controls={
        <>
          <Segmented
            label="Viewport (angenommen)"
            value={s.view}
            options={[
              { value: 'phone', label: VIEWS.phone.label },
              { value: 'desktop', label: VIEWS.desktop.label },
            ]}
            onChange={(val) => setS({ ...s, view: val })}
          />
          <Segmented
            label="Hero"
            value={s.img}
            options={[
              { value: 'with', label: 'mit Bild' },
              { value: 'without', label: 'ohne Bild' },
            ]}
            onChange={(val) => setS({ ...s, img: val })}
          />
        </>
      }
      preview={
        <ScaledFrame
          width={v.w}
          label="Vorschau"
          overlay={
            <div className="ccss-fold" style={{ top: v.h }} aria-hidden="true">
              <span>Ende des ersten Viewports ({v.h}px)</span>
            </div>
          }
        >
          <LivePreview title="Vorschau: Seite für das Above-the-fold-Modell" html={html} css={FOLD_CSS} minHeight={120} onRender={measure} />
        </ScaledFrame>
      }
      computed={computed}
      result={
        fresh ? (
          <>
            <p>
              Gemessen bei {v.label}: {above.length} von {fresh.elements.length} markierten Elementen liegen ganz oder teilweise im ersten
              Viewport{cut.length ? `, angeschnitten: ${cut.map((e) => e.name).join(', ')}` : ''}. Der Kandidat enthält{' '}
              {fmtPct(critChars, total)} der Zeichen.
              {fresh.docH <= v.h ? ` Die ganze Seite ist nur ${fresh.docH}px hoch und passt komplett in den ersten Viewport: Fast alles ist „kritisch“.` : ''}
            </p>
            <p>
              {s.view === 'phone'
                ? 'Die Regeln in @media (min-width: 700px) fehlen, weil die Media Query bei 375px nicht passt. Für Desktop bräuchtest du einen zweiten Kandidaten oder die Vereinigung aus beiden.'
                : 'Auf Desktop passt (min-width: 700px). Die Regeln darin stehen im Kandidaten, die Handy-Messung hätte sie nicht gefunden.'}{' '}
              Regeln, die <code>body</code> treffen, sind immer dabei: <code>body</code> beginnt bei 0.
            </p>
          </>
        ) : (
          <p>Misst …</p>
        )
      }
      code={[
        { lang: 'css', code: crit || '/* misst … */', label: 'Kandidat für Critical CSS (Modell)' },
        { lang: 'css', code: FOLD_CSS, label: 'Ganzes Stylesheet' },
      ]}
      note={
        <>
          Vereinfachtes Modell: eine angenommene Viewport-Höhe, Scrollposition 0, eine Breite. Ein Element zählt, wenn es den Bereich
          auch nur anschneidet. Umbrüche hängen von der Schrift deines Geräts ab, die Grenze kann bei dir ein Element früher oder später liegen. Zustände wie <code>:hover</code> nimmt das Modell mit, wenn das Element oben liegt. Echte Werkzeuge
          entscheiden anders: Beasties rendert laut seiner Doku nicht im Browser und nimmt alle Regeln, die im Dokument treffen, nicht
          nur die oben. Das Ergebnis ist ein Kandidat, kein fertiges Critical CSS. Er zeigt <code>cssText</code>, so wie der Browser die Regeln serialisiert (Farben als <code>rgb()</code>). Mehr zu Viewport-Messungen in{' '}
          <Link href="/performance/core-web-vitals/">Core Web Vitals</Link>.
        </>
      }
    />
  );
}
